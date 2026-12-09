"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resendSignupCode, verifySignupCode } from "@/lib/actions/auth";
import { CodeInput, ResendButton } from "@/components/CodeInput";
import { RESEND_COOLDOWN_S, useCooldown } from "@/components/useCooldown";

const CODE_LENGTH = 6;

/**
 * "Confirm your email" step after signup: type the 6-digit code from the
 * email. Works on any device and even when the email lands in spam, unlike a
 * link. `justSent` starts the resend countdown (a code just went out).
 */
export function SignupCodeForm({
  email,
  next,
  justSent,
  onBack,
}: {
  email: string;
  next: string;
  justSent: boolean;
  onBack: () => void;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const cooldown = useCooldown(justSent ? RESEND_COOLDOWN_S : 0);

  function submit(value = code) {
    if (value.length !== CODE_LENGTH || pending || done) return;
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await verifySignupCode(email, value);
      if (res.error) {
        setError(res.error);
        setCode("");
        return;
      }
      setDone(true);
      router.push(next);
      router.refresh();
    });
  }

  function resend() {
    if (cooldown.left > 0) return;
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await resendSignupCode(email);
      if (res.error) {
        setError(res.error);
        return;
      }
      setCode("");
      setNotice("A new code is on its way.");
      cooldown.start(RESEND_COOLDOWN_S);
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="w-full max-w-sm rounded-2xl border border-black/5 bg-white p-6 shadow-2xl shadow-black/25 dark:border-white/10 dark:bg-zinc-900"
    >
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        Confirm your email
      </h2>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        {justSent ? "We sent" : "Enter the"} a {CODE_LENGTH}-digit code{" "}
        {justSent ? "to" : "we emailed to"}{" "}
        <span className="font-medium text-zinc-800 dark:text-zinc-200">
          {email}
        </span>
        {justSent
          ? ". It can take a minute, and check your spam folder too."
          : ", or send a new one."}
      </p>

      <label className="mb-1 mt-4 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
        Code from the email
      </label>
      <CodeInput
        value={code}
        onChange={setCode}
        onComplete={submit}
        length={CODE_LENGTH}
        disabled={pending || done}
        autoFocus
      />

      <button
        type="submit"
        disabled={pending || done || code.length !== CODE_LENGTH}
        className="mt-4 w-full rounded-lg bg-western-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-western-700 focus:outline-none focus:ring-2 focus:ring-western-600/40 disabled:opacity-60"
      >
        {done ? "Signing you in..." : pending ? "Checking..." : "Confirm and sign in"}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-center text-xs text-red-700 dark:bg-red-950/60 dark:text-red-300"
        >
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="mt-4 rounded-lg bg-western-50 px-3 py-2 text-center text-xs text-western-700 dark:bg-western-950 dark:text-western-300">
          {notice}
        </p>
      )}

      <div className="mt-5 flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={onBack}
          disabled={pending || done}
          className="font-medium text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          Back
        </button>
        <ResendButton
          secondsLeft={cooldown.left}
          disabled={pending || done}
          onClick={resend}
        />
      </div>
    </form>
  );
}
