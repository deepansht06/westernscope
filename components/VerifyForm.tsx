"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resendTwoFactorCode, verifyTwoFactor } from "@/lib/actions/auth";
import { CodeInput, ResendButton } from "@/components/CodeInput";
import { RESEND_COOLDOWN_S, useCooldown } from "@/components/useCooldown";
import { safePath } from "@/lib/safe-path";

export function VerifyForm({ next }: { next: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // A code was just sent to get here, so start cooling down right away.
  const cooldown = useCooldown(RESEND_COOLDOWN_S);

  function submit(value = code) {
    if (value.length !== 6 || pending) return;
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await verifyTwoFactor(value, remember);
      if (res.error) {
        setError(res.error);
        setCode("");
        return;
      }
      router.push(safePath(next));
      router.refresh();
    });
  }

  function handleResend() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await resendTwoFactorCode();
      if (res.retryInS) cooldown.start(res.retryInS);
      if (res.error) {
        setError(res.error);
        return;
      }
      setCode("");
      setNotice("A fresh code is on its way.");
      cooldown.start(RESEND_COOLDOWN_S);
    });
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-black/5 bg-white p-6 shadow-xl shadow-black/10">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-4"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600">
            6-digit code
          </label>
          <CodeInput
            value={code}
            onChange={setCode}
            onComplete={submit}
            disabled={pending}
            autoFocus
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-zinc-200 p-3">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-western-600"
          />
          <span>
            <span className="block text-sm font-medium text-zinc-800">
              Remember this device
            </span>
            <span className="block text-xs text-zinc-500">
              Skip codes on this browser from now on. Leave unchecked on a
              shared computer.
            </span>
          </span>
        </label>

        <button
          type="submit"
          disabled={pending || code.length !== 6}
          className="w-full rounded-lg bg-western-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-western-700 focus:outline-none focus:ring-2 focus:ring-western-600/40 disabled:opacity-60"
        >
          {pending ? "Verifying…" : "Verify and continue"}
        </button>
      </form>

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

      <p className="mt-5 text-center text-sm text-zinc-500">
        Didn&apos;t get it?{" "}
        <ResendButton
          secondsLeft={cooldown.left}
          disabled={pending}
          onClick={handleResend}
        />
      </p>
    </div>
  );
}
