"use client";

import { useState, type ReactNode } from "react";
import { ReviewForm } from "./ReviewForm";
import { ReviewActionsMenu } from "./ReviewActionsMenu";
import { ReviewRatings } from "./ReviewRatings";
import { ReviewVoteButtons } from "./ReviewVoteButtons";
import { formatReviewDate } from "@/lib/dates";
import { tagLabel } from "@/lib/tags";
import type { Review } from "@/lib/reviews";
import type { ReviewVotes } from "@/lib/votes";

type Props = {
  review: Review;
  courseId: string;
  courseSlug: string;
  courseCode: string;
  /** Open straight into edit mode (from "Edit" on My reviews). */
  startEditing?: boolean;
  /** Your picture + username, rendered on the server. */
  identity?: ReactNode;
  /** Your username, shown under "Your review". */
  postedAs?: string;
  /** How others voted on it; left out if votes can't be read. */
  votes?: ReviewVotes;
};

export function AuthorReviewSection({
  review,
  courseId,
  courseSlug,
  courseCode,
  startEditing = false,
  identity,
  postedAs,
  votes,
}: Props) {
  const [editing, setEditing] = useState(startEditing);

  if (editing) {
    return (
      <div className="rounded-lg border border-western-600/40 bg-western-600/5 p-4 dark:border-western-300/40 dark:bg-western-300/5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Edit your review
          </h3>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            Cancel
          </button>
        </div>
        <ReviewForm
          courseId={courseId}
          courseSlug={courseSlug}
          existing={review}
          onSaved={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-western-600/40 bg-western-600/5 p-4 dark:border-western-300/40 dark:bg-western-300/5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {identity}
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-western-600 dark:text-western-300">
              Your review
            </h3>
            {postedAs && (
              <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                Posted as <span className="font-semibold">{postedAs}</span>
              </p>
            )}
            <time
              className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400"
              dateTime={review.updated_at}
            >
              {formatReviewDate(review.updated_at)}
            </time>
          </div>
        </div>
        <div className="shrink-0">
          <ReviewActionsMenu
            courseId={courseId}
            courseSlug={courseSlug}
            courseCode={courseCode}
            onEdit={() => setEditing(true)}
          />
        </div>
      </div>

      <div className="mt-3">
        <ReviewRatings
          liked={review.liked}
          useful={review.useful}
          difficulty={review.difficulty}
        />
      </div>

      {review.text && (
        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-zinc-800 dark:text-zinc-200">
          {review.text}
        </p>
      )}

      {review.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {review.tags.map((t) => (
            <span
              key={t}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {tagLabel(t)}
            </span>
          ))}
        </div>
      )}

      {votes && (
        <ReviewVoteButtons reviewId={review.id} votes={votes} readOnly />
      )}
    </div>
  );
}

