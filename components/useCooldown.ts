"use client";

import { useEffect, useState } from "react";

/** Seconds-left countdown, e.g. for "Resend code in 42s". */
export function useCooldown(initialSeconds = 0) {
  const [left, setLeft] = useState(initialSeconds);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  return { left, start: (seconds: number) => setLeft(seconds) };
}

export const RESEND_COOLDOWN_S = 60;
