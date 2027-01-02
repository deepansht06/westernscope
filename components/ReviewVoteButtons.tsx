"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { voteOnReview } from "@/lib/actions/votes";
import type { ReviewVotes, Vote } from "@/lib/votes";

/** The totals after changing your vote to `next`. */
function withVote(v: ReviewVotes, next: Vote): ReviewVotes {
  return {
    likes: v.likes - (v.mine === 1 ? 1 : 0) + (next === 1 ? 1 : 0),
    dislikes: v.dislikes - (v.mine === -1 ? 1 : 0) + (next === -1 ? 1 : 0),
    mine: next,
  };
}

/**
 * Like and dislike, each with its count. Pressing your current vote again
 * clears it. The count moves right away and goes back if saving fails.
 * On your own review the counts are shown but can't be pressed.
 */
export function ReviewVoteButtons({
  reviewId,
  votes,
  signInHref,
  readOnly = false,
}: {
  reviewId: string;
  votes: ReviewVotes;
  /** Set when signed out: pressing either button goes here instead. */
  signInHref?: string;
  readOnly?: boolean;
}) {
  const [shown, showVote] = useOptimistic(votes, withVote);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function press(value: 1 | -1) {
    if (pending) return;
    const next: Vote = shown.mine === value ? 0 : value;
    setError(null);
    startTransition(async () => {
      showVote(next);
      try {
        const res = await voteOnReview(reviewId, next);
        if (res.error) setError(res.error);
      } catch {
        setError("Couldn't save your vote. Try again.");
      }
    });
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {([1, -1] as const).map((value) => {
        const label = value === 1 ? "Like" : "Dislike";
        const count = value === 1 ? shown.likes : shown.dislikes;
        const active = shown.mine === value;
        const className = `inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-western-600 ${
          active
            ? "border-western-600 bg-western-600 text-white dark:border-western-400 dark:bg-western-500"
            : `border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300 ${
                readOnly ? "" : "hover:border-western-400 hover:text-western-700"
              }`
        }`;
        const content = (
          <>
            <ThumbIcon down={value === -1} />
            {count.toLocaleString("en-CA")}
          </>
        );
        if (readOnly) {
          return (
            <span
              key={value}
              role="img"
              aria-label={`${count} ${label.toLowerCase()}${count === 1 ? "" : "s"}`}
              className={className}
            >
              {content}
            </span>
          );
        }
        return signInHref ? (
          <Link
            key={value}
            href={signInHref}
            aria-label={`${label} this review (${count}). Sign in to vote.`}
            title={`Sign in to ${label.toLowerCase()}`}
            className={className}
          >
            {content}
          </Link>
        ) : (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            aria-label={`${label} this review (${count})`}
            title={label}
            onClick={() => press(value)}
            className={className}
          >
            {content}
          </button>
        );
      })}
      {error && (
        <span role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}

function ThumbIcon({ down }: { down: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 ${down ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </svg>
  );
}
