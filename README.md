# Rights & Licensing Management Dashboard

A portfolio project modeled on music-industry rights management tooling (e.g.
Spotify's Rights Center). A rightsholder manages territory-level licensing
status for their catalog, scans for unauthorized matches, and resolves
disputes through a multi-step workflow.

## Status

**Stage 1 complete**: project scaffold, shared domain types, and a real
Express REST API backed by deterministic seed data (130 content items, 6
territories, ~25 seeded disputes, 400 scan results). The React app renders
and fetches live data from it. UI features (permissions table, dispute
workflow, scan feed, analytics) come in later stages.

## Monorepo structure

```
packages/
  shared/   # TypeScript domain types shared by server and web — the contract
  server/   # Express mock REST API + in-memory seed data
  web/      # React + Vite + Tailwind frontend
```

This is an npm workspaces monorepo rather than three unrelated projects, for
one reason: `packages/shared` is imported by both `server` and `web`. When
the API changes shape, TypeScript catches every place that breaks — in the
route handler *and* the component that consumes it — before you run
anything. That's the main payoff of TypeScript in a full-stack app, and it
only works if both sides import the same type declarations instead of each
hand-rolling their own.

## Architecture decisions

### Why a real Express API instead of static JSON

Static JSON files can't model state transitions (a dispute moving through
four stages), can't paginate meaningfully, and can't simulate the failure
modes a production frontend has to handle. The `server` package is a small
but real REST layer: it validates dispute state transitions server-side
(you can't submit-for-review before uploading evidence — try it, it 400s),
paginates/filters/sorts the content table in-memory the way a real backend
would, and injects latency and randomized failures so the frontend's
loading and error states are actually exercised in normal dev use, not just
theoretical code paths.

### Why the API layer lives in `web/src/api/`

Every network call goes through `web/src/api/*.ts` (`contentApi`,
`disputeApi`, `scanApi`, `territoryApi`, `analyticsApi`), which all funnel
through a single `httpClient.ts`. Components and the future Zustand stores
never call `fetch` directly and never see a URL. That's what makes "mock
vs. real backend" an implementation detail rather than an architectural
decision baked into every component: pointing `VITE_API_BASE_URL` at a real
backend later — or swapping `contentApi.list()`'s implementation for a
generated SDK call — touches one file, not every component that renders a
content row.

### State management: Zustand, not Context + useReducer

Both were considered. Context + `useReducer` is the "no dependencies"
answer, and it's the right call for state that's genuinely local to one
subtree. It was rejected here for three reasons specific to this app:

1. **Selector-based subscriptions.** The permissions table will hold 100+
   rows with per-territory status; the dispute workflow state changes on
   every keystroke of a multi-step form. With Context, *any* value change
   re-renders every consumer of that Context, full stop — you'd need to
   manually split contexts or memoize aggressively to avoid re-rendering
   the whole table when one dispute's draft text changes. Zustand's
   `useStore(selector)` means a component subscribed to `state.disputes[id]`
   doesn't re-render when `state.content` changes, with no extra
   boilerplate.
2. **State that outlives the component tree.** A dispute workflow that can
   be abandoned and resumed, or a permissions table filter that should
   survive navigating to the dispute view and back, needs to live above
   any single route's component tree. Zustand stores are just modules —
   no Provider wrapping required, no risk of a store being torn down when
   a route unmounts.
3. **Testability.** A Zustand store is a plain function you can import and
   call directly in a Vitest test, with no `renderHook` + Provider
   wrapper needed to exercise reducer logic. For a project meant to
   demonstrate testing practice, that's a real advantage.

The tradeoff is an external dependency and a bit less "obviously built into
React" — worth calling out explicitly in an interview, since the honest
answer to "why not just Context" is "it works fine until you need selective
subscriptions, and this app needs them on day one because of the table
size and the workflow's lifetime."

### Domain model

- **`ContentItem`** — a piece of catalog content (song/album/video/
  composition), owned by a `RightsHolder`, with a `TerritoryLicense[]`
  covering every territory.
- **`TerritoryLicense`** — one territory's status: `licensed` | `blocked` |
  `pending` | `disputed`.
- **`Dispute`** — the multi-step workflow. `currentStage` (`submit_claim` →
  `evidence_upload` → `review_status` → `resolution`) and `status`
  (`draft`/`submitted`/`under_review`/`resolved`/`abandoned`/`rejected`)
  are tracked separately on purpose: a dispute can be abandoned from any
  stage, so status isn't simply derived from stage position. Every
  transition appends a `DisputeHistoryEntry`, giving the workflow a full
  audit trail for free.
- **`ScanResult`** — a simulated content-ID match from an external
  platform, independent of `Dispute` (a scan result can be promoted into a
  dispute claim, but most aren't).

See `packages/shared/src/` for the full type definitions — they're the
single source of truth both the server and the client build against.

### Mock API

All routes are prefixed `/api` (default `http://localhost:4000/api`):

| Route | Notes |
|---|---|
| `GET /content` | paginated, filterable (`status`, `territory`, `contentType`, `search`), sortable |
| `GET /content/:id` | |
| `GET /territories` | |
| `GET /disputes` | optional `?status=` filter |
| `GET /disputes/:id` | |
| `POST /disputes` | creates + submits a claim |
| `POST /disputes/:id/evidence` | |
| `POST /disputes/:id/submit-for-review` | 400s if no evidence uploaded yet |
| `POST /disputes/:id/review-decision` | `upheld` \| `denied` \| `needs_more_evidence` (kicks back to evidence_upload) |
| `POST /disputes/:id/resolve` | only valid after an upheld/denied review decision |
| `POST /disputes/:id/abandon` | valid from any non-resolved state |
| `POST /disputes/:id/resubmit` | valid only from `abandoned` |
| `GET /scan-results` | cursor-paginated; `?simulateFailure=true\|false` overrides the ~12% ambient failure rate |
| `GET /analytics/summary` | status-by-territory, dispute volume (60d), content-type distribution |

The seed data is generated from a fixed PRNG seed, so it's identical across
restarts — useful for writing Playwright assertions against specific rows
later without the data shifting under you.

## Running locally

```bash
npm install
npm run dev          # runs server (:4000) and web (:5173) together
# or individually:
npm run dev:server
npm run dev:web
```

Copy `packages/web/.env.example` to `packages/web/.env.local` if you need
to point the frontend at a different API URL.

## Build order

1. ✅ Project setup, shared types, mock API
2. ⬜ Permissions table (filtering/sorting/pagination)
3. ⬜ Dispute workflow (multi-step state)
4. ⬜ Loading/error states + scanning feed
5. ⬜ Analytics dashboard
6. ⬜ Tests
7. ⬜ Accessibility pass + deployment prep
