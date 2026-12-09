/**
 * Shown when a page rendered but one or more of its database reads failed
 * (Supabase paused, over quota, or cold-starting). Render it conditionally on
 * `isDbDegraded()` after awaiting a page's data.
 */
export function DataUnavailableBanner() {
  return (
    <div
      role="status"
      className="border-b border-amber-300/60 bg-amber-50 px-6 py-3 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <span aria-hidden>⚠</span>
        <span>
          Some data couldn&rsquo;t be loaded right now. This is usually
          temporary, so please refresh in a minute.
        </span>
      </div>
    </div>
  );
}
