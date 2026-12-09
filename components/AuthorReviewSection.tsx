"use client";

import { useState, type ReactNode } from "react";
import { ReviewForm } from "./ReviewForm";
import { ReviewActionsMenu } from "./ReviewActionsMenu";
import { ReviewRatings } from "./ReviewRatings";
import { tagLabel } from "@/lib/tags";
import type { Review } from "@/lib/reviews";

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
};

export function AuthorReviewSection({
  review,
  courseId,
  courseSlug,
  courseCode,
  startEditing = false,
  identity,
  postedAs,
}: Props) {
  const [editing, setEditing] = useState(startEditing);

  if (editing) {
    return (
      <div className="rounded-lg border border-[#4F2683]/40 bg-[#4F2683]/5 p-4 dark:border-[#A78BFA]/40 dark:bg-[#A78BFA]/5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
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
    <div className="rounded-lg border border-[#4F2683]/40 bg-[#4F2683]/5 p-4 dark:border-[#A78BFA]/40 dark:bg-[#A78BFA]/5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {identity}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[#4F2683] dark:text-[#A78BFA]">
              Your review
            </h3>
            {postedAs && (
              <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                Posted as <span className="font-semibold">{postedAs}</span>
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <time
            className="text-xs text-zinc-500 dark:text-zinc-400"
            dateTime={review.updated_at}
          >
            {new Date(review.updated_at).toLocaleDateString("en-CA")}
          </time>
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
    </div>
  );
}

