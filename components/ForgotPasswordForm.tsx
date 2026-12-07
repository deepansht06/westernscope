"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  requestPasswordReset,
  updatePassword,
  verifyResetCode,
} from "@/lib/actions/auth";
import { CodeInput, ResendButton } from "@/components/CodeInput";
import { PasswordRules } from "@/components/PasswordRules";
import { passwordProblem } from "@/lib/password";
import { RESEND_COOLDOWN_S, useCooldown } from "@/components/useCooldown";

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-western-600 focus:outline-none focus:ring-2 focus:ring-western-600/20";

const cardClass =
  "w-full max-w-sm rounded-2xl border border-black/5 bg-white p-6 shadow-xl shadow-black/10";

const buttonClass =
  "w-full rounded-lg bg-western-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-western-700 focus:outline-none focus:ring-2 focus:ring-western-600/40 disabled:opacity-60";

const labelClass = "mb-1 block text-xs font-medium text-zinc-600";

const CODE_LENGTH = 6;

/**
 * Password reset in three steps on one page:
 *  1. email      -> we email a one-time code
 *  2. code       -> checked on its own, which signs the user in
 *  3. password   -> set the new one (a rejected password doesn't burn the code)
 * No link to click, so it works even if the email lands in spam.
 */
export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code" | "password" | "done">(
    "email",
  );
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const cooldown = useCooldown();

  function clearMessages() {
    setError(null);
    setNotice(null);
  }

  function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (cooldown.left > 0) return;
    clearMessages();
    startTransition(async () => {
      const res = await requestPasswordReset(email);
      if (res.error) {
        setError(res.error);
        return;
      }
      if (step === "code") {
        setCode("");
        setNotice("A new code is on its way.");
      }
      cooldown.start(RESEND_COOLDOWN_S);
      setStep("code");
    });
  }

  function submitCode(value = code) {
    if (value.length !== CODE_LENGTH || pending) return;
    clearMessages();
    startTransition(async () => {
      const res = await verifyResetCode(email, value);
      if (res.error) {
        setError(res.error);
        setCode("");
        return;
      }
      setStep("password");
    });
  }

  function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    startTransition(async () => {
      const res = await updatePassword(password);
      if (res.error) {
        setError(res.error);
        return;
      }
      setStep("done");
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1200);
    });
  }

  const messages = (
    <>
      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-center text-xs text-red-700">
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="mt-4 rounded-lg bg-western-50 px-3 py-2 text-center text-xs text-western-700">
          {notice}
        </p>
      )}
    </>
  );

  if (step === "done") {
    return (
      <div className={`${cardClass} text-center`}>
        <p className="text-lg font-semibold text-zinc-900">Password updated</p>
        <p className="mt-2 text-sm text-zinc-600">
          You&apos;re logged in. Taking you back to WesternScope...
        </p>
      </div>
    );
  }

  if (step === "password") {
    return (
      <form onSubmit={submitPassword} className={cardClass}>
        <p className="text-sm text-zinc-600">
          Code accepted. Choose a new password for{" "}
          <span className="font-medium text-zinc-900">{email.trim()}</span>.
        </p>

        <label className={`${labelClass} mt-4`}>New password</label>
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            required
            autoFocus
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
            className={`${inputClass} pr-14`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-zinc-700"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
        <PasswordRules password={password} />

        <label className={`${labelClass} mt-3`}>Confirm new password</label>
        <input
          type="password"
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter password"
          className={inputClass}
        />

        <button type="submit" disabled={pending} className={`${buttonClass} mt-4`}>
          {pending ? "Saving..." : "Set new password"}
        </button>
        {messages}
      </form>
    );
  }

  if (step === "code") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitCode();
        }}
        className={cardClass}
      >
        <p className="text-sm text-zinc-600">
          If an account exists for{" "}
          <span className="font-medium text-zinc-900">{email.trim()}</span>,
          we sent it a {CODE_LENGTH}-digit code. It can take a minute, and check
          your spam folder too.
        </p>

        <label className={`${labelClass} mt-4`}>Code from the email</label>
        <CodeInput
          value={code}
          onChange={setCode}
          onComplete={submitCode}
          length={CODE_LENGTH}
          disabled={pending}
          autoFocus
        />

        <button
          type="submit"
          disabled={pending || code.length !== CODE_LENGTH}
          className={`${buttonClass} mt-4`}
        >
          {pending ? "Checking..." : "Continue"}
        </button>
        {messages}

        <div className="mt-5 flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setCode("");
              clearMessages();
            }}
            className="font-medium text-zinc-500 hover:text-zinc-800"
          >
            Use a different email
          </button>
          <ResendButton
            secondsLeft={cooldown.left}
            disabled={pending}
            onClick={() => sendCode()}
          />
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={sendCode} className={cardClass}>
      <label className={labelClass}>Email</label>
      <input
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className={inputClass}
      />
      <button
        type="submit"
        disabled={pending || cooldown.left > 0}
        className={`${buttonClass} mt-4`}
      >
        {pending
          ? "Sending..."
          : cooldown.left > 0
            ? `Send again in ${cooldown.left}s`
            : "Send reset code"}
      </button>
      {messages}
      <p className="mt-5 text-center text-sm text-zinc-500">
        Remembered it?{" "}
        <Link
          href="/sign-in"
          className="font-semibold text-western-600 hover:underline"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
