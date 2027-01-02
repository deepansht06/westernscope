"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ReviewForm } from "./ReviewForm";

const buttonClass =
  "inline-flex h-12 shrink-0 items-center gap-2 rounded-xl px-4 sm:px-6 text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-western-600 focus-visible:ring-offset-2";
const primaryClass = `${buttonClass} bg-western-600 text-white shadow-md hover:bg-western-700`;

/**
 * The "Reviews" heading with a "Write a review" button that opens the form
 * right below it, so nobody has to scroll past every review to add their own.
 */
export function WriteReview({
  courseId,
  courseSlug,
  signedIn,
  startOpen = false,
}: {
  courseId: string;
  courseSlug: string;
  signedIn: boolean;
  /** Open right away (coming back from signing in to write one). */
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  const panelId = useId();
  const signInHref = `/sign-in?next=${encodeURIComponent(
    `/courses/${courseSlug}?write=1#reviews`,
  )}`;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Reviews
        </h2>
        {signedIn ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((o) => !o)}
            className={
              open
                ? `${buttonClass} border border-zinc-300 text-zinc-700 hover:bg-white dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800`
                : primaryClass
            }
          >
            {open ? (
              "Cancel"
            ) : (
              <>
                <PencilIcon />
                Write a review
              </>
            )}
          </button>
        ) : (
          <Link href={signInHref} className={primaryClass}>
            <PencilIcon />
            Write a review
          </Link>
        )}
      </div>

      {signedIn && (
        // Hidden rather than removed, so closing it by accident keeps whatever
        // was filled in.
        <div
          id={panelId}
          hidden={!open}
          className="mt-3 rounded-lg border border-western-600/40 bg-western-600/5 p-4 dark:border-western-300/40 dark:bg-western-300/5"
        >
          <ReviewForm
            courseId={courseId}
            courseSlug={courseSlug}
            existing={null}
          />
        </div>
      )}
    </>
  );
}

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}
