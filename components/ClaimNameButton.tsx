"use client";

import { useState, useTransition } from "react";
import { claimIdentity } from "@/lib/actions/profile";

/** Shown only to an account with no username yet; gets it one, once. */
export function ClaimNameButton() {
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
            const res = await claimIdentity();
            if (res.error) setError(res.error);
          })
        }
        className="inline-flex items-center rounded-lg bg-western-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-western-700 disabled:opacity-60"
      >
        {pending ? "Getting your name…" : "Get my name"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
