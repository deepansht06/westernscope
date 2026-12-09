"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/site";
import { passwordProblem } from "@/lib/password";
import {
  clientIp,
  rateLimit,
  recordHit,
  tooManyAttempts,
  type Limit,
} from "@/lib/rate-limit";
import {
  issueLoginCode,
  verifyLoginCode,
  deviceTrustedFor,
  trustThisDevice,
  setTwoFactorPassed,
  clearTwoFactorPassed,
  sessionIdFromAccessToken,
  twoFactorOk,
  forgetAllDevices,
} from "@/lib/twofa";

export type AuthResult = {
  ok?: boolean;
  error?: string;
  needsVerification?: boolean;
  needs2fa?: boolean;
  /** Seconds until another code may be sent. */
  retryInS?: number;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Origin for links in emails. Production always uses the real domain: request
 * headers (Origin / Host) can be spoofed, so they're only trusted in dev,
 * where the site runs on localhost.
 */
async function siteOrigin(): Promise<string> {
  if (process.env.NODE_ENV === "production") return SITE_URL;
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("host");
  if (host) return `http://${host}`;
  return SITE_URL;
}

export async function signUpWithPassword(
  email: string,
  password: string,
): Promise<AuthResult> {
  const e = email.trim().toLowerCase();
  if (!EMAIL_RE.test(e)) return { error: "Enter a valid email address." };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  // Each signup can send an email, so cap them per visitor.
  const wait = await rateLimit([
    { name: "signup-ip", id: await clientIp(), max: 5, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: e,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback?next=/` },
  });
  if (error) return { error: error.message };

  // Supabase obfuscates "already registered" to prevent enumeration: for an
  // existing address it returns a user with an EMPTY identities array and no
  // session. We surface that as a clear "already exists" message (a deliberate,
  // user-requested tradeoff over strict anti-enumeration).
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return {
      error: "An account with this email already exists - log in instead.",
    };
  }

  // With "Confirm email" enabled, a new signup has no session until the user
  // types the emailed code (verifySignupCode) or clicks the link.
  if (!data.session) return { ok: true, needsVerification: true };
  return { ok: true };
}

/**
 * Step 2 of signup: check the code from the "Confirm signup" email. A correct
 * code confirms the address and signs the user in. Typing it proves they
 * control the inbox, so it also counts as the emailed 2FA step.
 */
export async function verifySignupCode(
  email: string,
  code: string,
): Promise<AuthResult> {
  const e = email.trim().toLowerCase();
  const token = code.replace(/\D/g, "");
  if (!EMAIL_RE.test(e)) return { error: "Enter a valid email address." };
  if (token.length < 6 || token.length > 10) {
    return { error: "Enter the code from the email." };
  }

  // Stops guessing signup codes.
  const wait = await rateLimit([
    { name: "signupcode-ip", id: await clientIp(), max: 20, windowS: 900 },
    { name: "signupcode-email", id: e, max: 10, windowS: 900 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: e,
    token,
    type: "email",
  });
  if (error || !data.session) {
    return {
      error: "That code is wrong or has expired. Check it or send a new one.",
    };
  }

  const sid = sessionIdFromAccessToken(data.session.access_token);
  if (data.user && sid) await setTwoFactorPassed(data.user.id, sid);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Send a fresh "Confirm signup" email (new code) to an unconfirmed address. */
export async function resendSignupCode(email: string): Promise<AuthResult> {
  const e = email.trim().toLowerCase();
  if (!EMAIL_RE.test(e)) return { error: "Enter a valid email address." };

  // Same limits whether or not the address has an account.
  const wait = await rateLimit([
    { name: "signupresend-ip", id: await clientIp(), max: 5, windowS: 3600 },
    { name: "signupresend-email", id: e, max: 3, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: e,
    options: { emailRedirectTo: `${origin}/auth/callback?next=/` },
  });
  if (error) {
    // Supabase's own per-address cooldown (about a minute).
    if (error.status === 429 || /seconds|rate/i.test(error.message)) {
      return { error: "Please wait a minute before asking for another code." };
    }
    console.error("[auth] resend signup code failed:", error.message);
    return { error: "Couldn't send a new code. Try again shortly." };
  }
  return { ok: true };
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const e = email.trim().toLowerCase();
  if (!EMAIL_RE.test(e)) return { error: "Enter a valid email address." };

  // Same limits whether or not the address has an account, so this reveals
  // nothing about who's registered.
  const wait = await rateLimit([
    { name: "reset-ip", id: await clientIp(), max: 5, windowS: 3600 },
    { name: "reset-email", id: e, max: 3, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  const supabase = await createClient();
  const origin = await siteOrigin();
  // The "Reset Password" email template shows a one-time code ({{ .Token }}),
  // which the user types into /forgot-password. A code still works when the
  // email lands in spam (Gmail disables links there) or is opened on another
  // device. redirectTo is kept so any older link-style emails still work.
  await supabase.auth.resetPasswordForEmail(e, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });
  // Always report success - never reveal whether the address is registered.
  return { ok: true };
}

/**
 * Step 2 of a reset: check the emailed code. A correct code signs the user in
 * (a recovery session), after which updatePassword() sets the new password.
 * Kept separate so a rejected password never burns the one-time code.
 */
export async function verifyResetCode(
  email: string,
  code: string,
): Promise<AuthResult> {
  const e = email.trim().toLowerCase();
  const token = code.replace(/\D/g, "");
  if (!EMAIL_RE.test(e)) return { error: "Enter a valid email address." };
  if (token.length < 6 || token.length > 10) {
    return { error: "Enter the code from the email." };
  }

  // Stops guessing reset codes.
  const wait = await rateLimit([
    { name: "resetcode-ip", id: await clientIp(), max: 20, windowS: 900 },
    { name: "resetcode-email", id: e, max: 10, windowS: 900 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: e,
    token,
    type: "recovery",
  });
  if (error || !data.session) {
    return {
      error: "That code is wrong or has expired. Check it or send a new one.",
    };
  }

  // Typing the emailed code proves control of the inbox, same as the 2FA step.
  const sid = sessionIdFromAccessToken(data.session.access_token);
  if (data.user && sid) await setTwoFactorPassed(data.user.id, sid);
  return { ok: true };
}

export async function updatePassword(newPassword: string): Promise<AuthResult> {
  const problem = passwordProblem(newPassword);
  if (problem) return { error: problem };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Your reset session expired - request a new code." };
  }
  // A password alone must never be enough to change the password: the session
  // has to have passed an emailed code (the reset code counts, see
  // verifyResetCode) or come from a trusted device.
  if (!(await twoFactorOk())) {
    return { error: "Verify with the emailed code first, then try again." };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    if (error.message.toLowerCase().includes("different from the old")) {
      return { error: "Pick a different password from your old one." };
    }
    return { error: error.message };
  }

  // Lock out anyone else who had access: end every other session and forget
  // all remembered devices. This browser stays signed in.
  await supabase.auth.signOut({ scope: "others" });
  try {
    await forgetAllDevices(user.id);
  } catch (err) {
    console.error("[auth] forgetAllDevices failed after password change:", err);
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<AuthResult> {
  const e = email.trim().toLowerCase();
  if (!EMAIL_RE.test(e) || !password) {
    return { error: "Enter your email and password." };
  }

  // Every attempt counts per visitor; only FAILED attempts count per account
  // (checked here, recorded below), so a correct password always gets in
  // unless the account is under attack.
  const failedForEmail: Limit = {
    name: "login-fail-email",
    id: e,
    max: 10,
    windowS: 900,
  };
  const wait = await rateLimit([
    { name: "login-ip", id: await clientIp(), max: 30, windowS: 900 },
    { ...failedForEmail, peek: true },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: e,
    password,
  });
  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("invalid login")) await recordHit(failedForEmail);
    if (msg.includes("not confirmed")) {
      return {
        error: "Confirm your email first with the code we sent you.",
        needsVerification: true,
      };
    }
    if (msg.includes("invalid login")) {
      return { error: "That email or password doesn't match." };
    }
    return { error: error.message };
  }

  // Password is correct (AAL1). Step up with emailed 2FA unless this device is
  // already trusted.
  const user = data.user;
  if (!user) return { ok: true };
  const sessionId = sessionIdFromAccessToken(data.session?.access_token);

  if (await deviceTrustedFor(user.id)) {
    if (sessionId) await setTwoFactorPassed(user.id, sessionId);
    return { ok: true };
  }

  try {
    // If a code went out under a minute ago this sends nothing; that earlier
    // code is still valid, so the user just enters it.
    await issueLoginCode(user.id, user.email ?? e);
  } catch {
    return {
      error: "Couldn't send your verification code - please try again.",
    };
  }
  return { needs2fa: true };
}

export async function verifyTwoFactor(
  code: string,
  remember: boolean,
): Promise<AuthResult> {
  const clean = code.replace(/\D/g, "");
  if (clean.length !== 6) return { error: "Enter the 6-digit code." };

  // Each code also locks after 5 wrong tries (lib/twofa.ts); this caps
  // guessing across codes and accounts from one visitor.
  const wait = await rateLimit([
    { name: "2fa-ip", id: await clientIp(), max: 30, windowS: 900 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired - please log in again." };

  const result = await verifyLoginCode(user.id, clean);
  if (!result.ok) {
    const messages: Record<typeof result.reason, string> = {
      invalid: "That code isn't right. Try again.",
      expired: "That code expired - request a new one.",
      locked: "Too many attempts - request a new code.",
      none: "No active code - request a new one.",
    };
    return { error: messages[result.reason] };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const sessionId = sessionIdFromAccessToken(session?.access_token);
  if (sessionId) await setTwoFactorPassed(user.id, sessionId);
  if (remember) await trustThisDevice(user.id);

  return { ok: true };
}

export async function resendTwoFactorCode(): Promise<AuthResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired - please log in again." };

  try {
    const res = await issueLoginCode(user.id, user.email ?? "");
    if (!res.sent) {
      return {
        error: `Please wait ${res.retryInS}s before asking for another code.`,
        retryInS: res.retryInS,
      };
    }
  } catch {
    return { error: "Couldn't resend the code - try again shortly." };
  }
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await clearTwoFactorPassed();
  revalidatePath("/", "layout");
  redirect("/");
}
