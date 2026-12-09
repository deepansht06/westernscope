"use client";

import { useState, useTransition } from "react";
import { rerollIdentity } from "@/lib/actions/profile";

/** Swap your random username + picture for a new pair. */
export function RerollButton({ label = "Roll a new name" }: { label?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await rerollIdentity();
            if (res.error) setError(res.error);
          })
        }
        className="inline-flex items-center gap-2 rounded-lg border border-western-600/30 bg-white px-4 py-2 text-sm font-semibold text-western-600 transition-colors hover:bg-western-600 hover:text-white disabled:opacity-60 dark:bg-zinc-900 dark:text-western-300 dark:hover:bg-western-600 dark:hover:text-white"
      >
        <svg
          viewBox="0 0 20 20"
          className={`h-4 w-4 ${pending ? "animate-spin" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden
        >
          <rect x="3" y="3" width="14" height="14" rx="3" />
          <circle cx="7" cy="7" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="13" cy="13" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none" />
        </svg>
        {pending ? "Rolling…" : label}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
