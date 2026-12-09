"use client";

import { useActionState, useId, useRef, useState } from "react";
import { deleteAccount } from "@/lib/actions/account";

/**
 * "Delete my account" with a confirmation dialog: the user has to type their
 * username (or DELETE) before the final button works.
 */
export function DeleteAccountButton({
  confirmWord,
  reviewCount,
}: {
  confirmWord: string;
  reviewCount: number;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const [state, formAction, pending] = useActionState(deleteAccount, undefined);
  const titleId = useId();
  const inputId = useId();
  const matches = typed.trim().toLowerCase() === confirmWord.toLowerCase();

  const reviewsText =
    reviewCount === 0
      ? "your username"
      : reviewCount === 1
        ? "your username and your review"
        : `your username and all ${reviewCount} of your reviews`;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTyped("");
          dialogRef.current?.showModal();
        }}
        className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white dark:border-red-800 dark:text-red-400 dark:hover:bg-red-700 dark:hover:text-white"
      >
        Delete my account
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-zinc-200 bg-white p-6 text-left shadow-2xl backdrop:bg-black/40 dark:border-zinc-700 dark:bg-zinc-900"
      >
        <form action={formAction}>
          <h2
            id={titleId}
            className="text-lg font-bold text-zinc-900 dark:text-zinc-50"
          >
            Delete your account?
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
            This permanently deletes your account, {reviewsText}. You
            can&apos;t undo this, and your username can&apos;t be recovered.
          </p>

          <label
            htmlFor={inputId}
            className="mt-5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            Type <span className="font-bold">{confirmWord}</span> to confirm
          </label>
          <input
            id={inputId}
            name="confirm"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={pending}
            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/30 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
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
              autoFocus
              disabled={pending}
              onClick={() => dialogRef.current?.close()}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Keep my account
            </button>
            <button
              type="submit"
              disabled={!matches || pending}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "Deleting…" : "Delete forever"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
