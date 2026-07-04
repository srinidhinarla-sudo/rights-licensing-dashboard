/**
 * Deterministic PRNG (mulberry32) so the seed data — and therefore Playwright
 * e2e assertions written against it — is stable across server restarts.
 * Math.random() would make "row 47 is Disputed in DE" true only sometimes.
 */
export function createRng(seed: number) {
  let state = seed >>> 0;
  return function next(): number {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rng = ReturnType<typeof createRng>;

export function pick<T>(rng: Rng, items: readonly T[]): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) {
    throw new Error("pick() called with an empty array");
  }
  return item;
}

export function pickWeighted<T extends string>(
  rng: Rng,
  weights: Record<T, number>,
): T {
  const entries = Object.entries(weights) as [T, number][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [key, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return key;
  }
  const last = entries[entries.length - 1];
  if (!last) {
    throw new Error("pickWeighted() called with empty weights");
  }
  return last[0];
}

export function randomInt(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function daysAgoIso(rng: Rng, maxDaysAgo: number): string {
  const ms = Date.now() - randomInt(rng, 0, maxDaysAgo) * 24 * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}
