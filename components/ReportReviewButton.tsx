"use client";

import { useActionState, useId, useRef, useState } from "react";
import { reportReview } from "@/lib/actions/reports";
import { MAX_REPORT_DETAILS, REPORT_REASONS } from "@/lib/report-reasons";

/** The flag on someone else's review: opens a short report form. */
export function ReportReviewButton({ reviewId }: { reviewId: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(reportReview, undefined);
  // Held in state so a failed send keeps what was filled in.
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const titleId = useId();
  const detailsId = useId();
  const sent = state?.ok === true;

  return (
    <>
      <button
        type="button"
        aria-label={sent ? "Review reported" : "Report this review"}
        title={sent ? "Reported" : "Report"}
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className={`flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full transition-colors hover:bg-zinc-900/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-western-600 dark:hover:bg-white/10 ${
          sent
            ? "text-western-600 dark:text-western-300"
            : "text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
        }`}
      >
        <svg
          viewBox="0 0 20 20"
          className="h-4 w-4"
          fill={sent ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M4.5 17.5v-15" />
          <path d="M4.5 3.5h11l-2.5 4 2.5 4h-11" />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
        className={`m-auto rounded-2xl border border-zinc-200 bg-white text-left shadow-2xl backdrop:bg-black/40 dark:border-zinc-700 dark:bg-zinc-900 ${
          sent
            ? "w-fit max-w-[calc(100vw-2rem)] p-5"
            : "w-[min(26rem,calc(100vw-2rem))] p-6"
        }`}
      >
        {sent ? (
          <div role="status">
            <h2
              id={titleId}
              className="text-lg font-bold text-zinc-900 dark:text-zinc-50"
            >
              Thanks for the report
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
              We&apos;ll read it and take it down if needed.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded-lg bg-western-600 px-4 py-2 text-sm font-semibold text-white hover:bg-western-700"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form action={formAction}>
            <input type="hidden" name="review_id" value={reviewId} />
            <input type="hidden" name="reason" value={reason} />
            <h2
              id={titleId}
              className="text-lg font-bold text-zinc-900 dark:text-zinc-50"
            >
              Report this review
            </h2>
            <div
              role="radiogroup"
              aria-labelledby={titleId}
              className="mt-4 space-y-2"
            >
              {REPORT_REASONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  role="radio"
                  aria-checked={reason === r.value}
                  onClick={() => setReason(r.value)}
                  className={`block w-full rounded-lg border px-3 py-2 text-left text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-western-600/40 ${
                    reason === r.value
                      ? "border-western-600 bg-western-600/10 text-western-700 dark:border-western-300 dark:text-western-200"
                      : "border-zinc-300 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <label
              htmlFor={detailsId}
              className="mt-4 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Anything to add? (optional)
            </label>
            <textarea
              id={detailsId}
              name="details"
              value={details}
              maxLength={MAX_REPORT_DETAILS}
              onChange={(e) => setDetails(e.target.value)}
              className="mt-1 block h-20 w-full resize-none rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-western-600 focus:outline-none focus:ring-1 focus:ring-western-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />

            {state?.error && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300"
              >
                {state.error}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={pending}
                onClick={() => dialogRef.current?.close()}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pending || !reason}
                className="rounded-lg bg-western-600 px-4 py-2 text-sm font-semibold text-white hover:bg-western-700 disabled:opacity-50"
              >
                {pending ? "Sending…" : "Send report"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
