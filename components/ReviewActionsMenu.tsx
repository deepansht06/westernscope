"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteReview } from "@/lib/actions/reviews";

type Props = {
  courseId: string;
  courseSlug: string;
  /** Course code, used in the delete confirmation ("Delete your review of …"). */
  courseCode: string;
  /** Edit in place (course page) ... */
  onEdit?: () => void;
  /** ... or go to a page to edit (My reviews). */
  editHref?: string;
};

/**
 * The "⋯" menu on your own review: Edit and Delete in one place. Delete never
 * happens straight away; it opens a dialog that asks you to confirm first.
 */
export function ReviewActionsMenu({
  courseId,
  courseSlug,
  courseCode,
  onEdit,
  editHref,
}: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const menuId = useId();
  const titleId = useId();

  // Close the menu on an outside click or Escape.
  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function askDelete() {
    setOpen(false);
    setError(null);
    dialogRef.current?.showModal();
  }

  function confirmDelete() {
    const fd = new FormData();
    fd.set("course_id", courseId);
    fd.set("course_slug", courseSlug);
    startDelete(async () => {
      try {
        await deleteReview(fd);
        dialogRef.current?.close();
      } catch {
        setError("Couldn't delete your review. Try again.");
      }
    });
  }

  const itemClass =
    "block w-full px-4 py-2 text-left text-sm hover:bg-zinc-100 focus:bg-zinc-100 focus:outline-none dark:hover:bg-zinc-800 dark:focus:bg-zinc-800";

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Review options"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-900/5 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-western-600 dark:hover:bg-white/10 dark:hover:text-zinc-50"
      >
        <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor" aria-hidden>
          <circle cx="4" cy="10" r="1.75" />
          <circle cx="10" cy="10" r="1.75" />
          <circle cx="16" cy="10" r="1.75" />
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          {editHref ? (
            <Link
              href={editHref}
              role="menuitem"
              className={`${itemClass} text-zinc-800 dark:text-zinc-100`}
            >
              Edit
            </Link>
          ) : (
            <button
              type="button"
              role="menuitem"
              autoFocus
              onClick={() => {
                setOpen(false);
                onEdit?.();
              }}
              className={`${itemClass} text-zinc-800 dark:text-zinc-100`}
            >
              Edit
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={askDelete}
            className={`${itemClass} font-medium text-red-600 dark:text-red-400`}
          >
            Delete
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(e) => {
          if (deleting) e.preventDefault();
        }}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-zinc-200 bg-white p-6 text-left shadow-2xl backdrop:bg-black/40 dark:border-zinc-700 dark:bg-zinc-900"
      >
        <h2
          id={titleId}
          className="text-lg font-bold text-zinc-900 dark:text-zinc-50"
        >
          Delete your review?
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
          Your review of <span className="font-semibold">{courseCode}</span>{" "}
          will be removed for good. You can&apos;t undo this.
        </p>
        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            disabled={deleting}
            onClick={() => dialogRef.current?.close()}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Keep it
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={confirmDelete}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? "Deleting…" : "Delete review"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
