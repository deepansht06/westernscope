"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

/** "Resend code" link that shows a countdown while it's cooling down. */
export function ResendButton({
  secondsLeft,
  disabled,
  onClick,
}: {
  secondsLeft: number;
  disabled?: boolean;
  onClick: () => void;
}) {
  if (secondsLeft > 0) {
    return (
      <span className="font-medium tabular-nums text-zinc-400">
        Resend in {secondsLeft}s
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="font-semibold text-western-600 hover:underline disabled:opacity-60"
    >
      Resend code
    </button>
  );
}

/**
 * One box per digit. Typing moves forward, Backspace moves back, arrows move,
 * and pasting a whole code (or the phone's one-time-code autofill) fills
 * every box. Calls onComplete once all boxes are filled.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  autoFocus = false,
}: {
  value: string;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");
  // Focus moves happen before React re-renders with the new value, so
  // handlers read the latest value from here, not from the stale prop.
  const latest = useRef(value);
  useLayoutEffect(() => {
    latest.current = value;
  }, [value]);

  // The HTML autoFocus attribute is skipped if the boxes mount disabled (e.g.
  // while the code is still sending), and after a wrong code is cleared the
  // user should land back in the first box. Focus whenever they're enabled.
  useEffect(() => {
    if (autoFocus && !disabled) {
      refs.current[Math.min(value.length, length - 1)]?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus, disabled]);

  function focus(i: number) {
    const el = refs.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  }

  function commit(next: string) {
    const clean = next.replace(/\D/g, "").slice(0, length);
    latest.current = clean;
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  }

  function handleInput(i: number, raw: string) {
    const value = latest.current;
    let typed = raw.replace(/\D/g, "");
    // Typing into a filled box whose text wasn't selected gives "old+new".
    if (value[i] && typed.length === 2) typed = typed.replace(value[i], "");
    if (!typed) return;
    if (typed.length === 1) {
      // Single digit: replace this box, keep the rest.
      commit(value.slice(0, i) + typed + value.slice(i + 1));
      focus(i + 1);
      return;
    }
    // Several digits at once is a paste or OS autofill: spread from box i.
    const next = (value.slice(0, i) + typed).slice(0, length);
    commit(next);
    focus(Math.min(next.length, length - 1));
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    const value = latest.current;
    if (e.key === "Backspace") {
      e.preventDefault();
      if (value[i]) {
        commit(value.slice(0, i) + value.slice(i + 1));
      } else if (i > 0) {
        commit(value.slice(0, i - 1) + value.slice(i));
        focus(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focus(i + 1);
    }
  }

  return (
    <div
      className="flex justify-between gap-2"
      role="group"
      aria-label={`${length}-digit code`}
    >
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          value={d}
          // Clicking any box lands on the first empty one, so digits stay in order.
          onFocus={(e) => {
            if (i > latest.current.length) focus(latest.current.length);
            else e.currentTarget.select();
          }}
          onChange={(e) => handleInput(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
            if (!pasted) return;
            commit(pasted);
            focus(Math.min(pasted.length, length - 1));
          }}
          className="h-14 w-full min-w-0 rounded-lg border border-zinc-300 bg-white text-center font-mono text-2xl font-semibold text-zinc-900 caret-western-600 transition-colors focus:border-western-600 focus:outline-none focus:ring-2 focus:ring-western-600/20 disabled:opacity-60"
        />
      ))}
    </div>
  );
}
