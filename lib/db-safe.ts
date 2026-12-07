import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

/**
 * Request-scoped flag that is flipped on when any read query fails to reach the
 * database (e.g. the Supabase project is paused, over quota, or cold-starting).
 *
 * `cache()` from React gives us exactly one object per server request, so pages
 * can read the flag after awaiting their data to decide whether to show a
 * "data temporarily unavailable" banner instead of crashing with a 500.
 */
const dbStatus = cache(() => ({ degraded: false }));

export function markDbDegraded(): void {
  dbStatus().degraded = true;
}

export function isDbDegraded(): boolean {
  return dbStatus().degraded;
}

/**
 * Runs a read-only database query and, if it throws, logs the error, marks the
 * current request as degraded, and returns `fallback` instead of propagating
 * the error. This keeps a database outage from taking the whole page down:
 * the page renders with empty data and the UI can surface a banner.
 *
 * Only use this for reads. Writes (server actions) should still surface their
 * errors to the caller so the user knows the action did not take effect.
 */
export async function safeRead<T>(
  label: string,
  fallback: T,
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run();
  } catch (err) {
    // Let Next's own control-flow errors (dynamic rendering, redirect,
    // notFound) through; only real failures get the fallback.
    unstable_rethrow(err);
    console.error(`[db] ${label} failed; serving fallback:`, err);
    markDbDegraded();
    return fallback;
  }
}
