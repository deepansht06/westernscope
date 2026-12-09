import "server-only";
import { createHmac } from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Rate limiting for public endpoints (login, signup, reset, 2FA, reviews).
 *
 * Counts live in Supabase (`rate_limits`, migration 0008) in fixed windows,
 * keyed by an HMAC of the visitor's IP / email / user id, so raw IPs and
 * emails are never stored. Supabase's own per-IP limits can't do this job:
 * it sees our Vercel server's IP, not the visitor's.
 *
 * Fails OPEN: if the database call errors (e.g. migration not applied yet),
 * the request is allowed and the error is logged, so a limiter problem can't
 * lock everyone out.
 */

export type Limit = {
  /** What's being limited, e.g. "login-ip". Part of the stored bucket key. */
  name: string;
  /** Who: an IP, email or user id. Hashed before storing. */
  id: string;
  /** Allowed attempts per window. */
  max: number;
  /** Window length in seconds. */
  windowS: number;
  /** Only check, don't count this attempt (count it later with recordHit). */
  peek?: boolean;
};

/**
 * The visitor's IP. On Vercel, x-real-ip / x-forwarded-for are set by Vercel's
 * edge (client values are overwritten), so they can't be spoofed there.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

function bucketKey(name: string, id: string): string {
  const secret = process.env.TWOFA_SECRET;
  if (!secret) throw new Error("TWOFA_SECRET is not set");
  const digest = createHmac("sha256", secret)
    .update(`${name}:${id.trim().toLowerCase()}`)
    .digest("hex")
    .slice(0, 32);
  return `${name}:${digest}`;
}

async function hit(limit: Limit, increment: boolean): Promise<number> {
  try {
    const { data, error } = await createAdminClient().rpc("rate_limit_hit", {
      p_bucket: bucketKey(limit.name, limit.id),
      p_window_s: limit.windowS,
      p_max: limit.max,
      p_increment: increment,
    });
    if (error) throw new Error(error.message);
    return typeof data === "number" ? data : 0;
  } catch (err) {
    console.error(`[rate-limit] ${limit.name} check failed, allowing:`, err);
    return 0;
  }
}

/**
 * Count this attempt against every limit given. Returns 0 if allowed,
 * otherwise how many seconds until the caller may try again.
 */
export async function rateLimit(limits: Limit[]): Promise<number> {
  const waits = await Promise.all(limits.map((l) => hit(l, !l.peek)));
  return Math.max(0, ...waits);
}

/** Count an attempt that was only peeked at before (e.g. a failed login). */
export async function recordHit(limit: Limit): Promise<void> {
  await hit(limit, true);
}

export function tooManyAttempts(retryS: number): string {
  const mins = Math.max(1, Math.ceil(retryS / 60));
  return `Too many attempts. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`;
}
