import { useEffect, useState } from "react";
import { contentApi, ApiError } from "./api";
import type { PaginatedResponse, ContentItem } from "@rld/shared";

type ConnectionState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; totalItems: number; sample: ContentItem };

/**
 * Stage 1 placeholder: proves the React app can reach the mock Express API
 * through the api/ layer end-to-end. The permissions table, dispute
 * workflow, scan feed and analytics views replace this in later stages.
 */
function App() {
  const [state, setState] = useState<ConnectionState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    contentApi
      .list({ page: 1, pageSize: 1 })
      .then((res: PaginatedResponse<ContentItem>) => {
        if (cancelled) return;
        const [sample] = res.data;
        if (!sample) throw new Error("Mock API returned no content");
        setState({ status: "ready", totalItems: res.totalItems, sample });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          status: "error",
          message: err instanceof ApiError ? err.message : "Failed to reach the mock API",
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-start gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">
        Rights &amp; Licensing Management Dashboard
      </h1>
      <p className="text-slate-600 dark:text-slate-400">
        Stage 1: project scaffold, shared types, and mock API are wired up.
      </p>

      <div
        className="w-full rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        role="status"
        aria-live="polite"
      >
        {state.status === "loading" && <p>Connecting to mock API&hellip;</p>}
        {state.status === "error" && (
          <p className="text-red-600 dark:text-red-400">
            Could not reach the mock API: {state.message}. Is <code>npm run dev:server</code> running?
          </p>
        )}
        {state.status === "ready" && (
          <div className="space-y-1">
            <p className="text-green-700 dark:text-green-400">
              Connected. {state.totalItems} content items loaded from the mock API.
            </p>
            <p className="text-sm text-slate-500">
              Sample row: <strong>{state.sample.title}</strong> by {state.sample.artist} (
              {state.sample.contentType})
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

export default App;
