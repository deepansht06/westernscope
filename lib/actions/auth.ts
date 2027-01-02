"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendCodeEmail } from "@/lib/email";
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

/*
 * The "-ip" limits below are deliberately loose: many students can share one
 * address on campus or residence Wi-Fi. The tight limits are per email and
 * per account, which is what stops password and code guessing.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SEND_FAILED =
  "We couldn't send the email just now. Please try again in a few minutes.";

/**
 * Supabase makes and checks signup and reset codes, but we email them
 * ourselves (lib/email.ts). generateLink returns the code without sending.
 */
async function emailSignupCode(email: string, code: string): Promise<boolean> {
  try {
    await sendCodeEmail({
      to: email,
      code,
      subject: `${code} is your WesternScope confirmation code`,
      intro: "Welcome! Your confirmation code is:",
      footer:
        "Enter it on WesternScope to finish creating your account. If you didn't sign up for WesternScope, you can ignore this email.",
    });
    return true;
  } catch (err) {
    console.error("[auth] sending signup code failed:", err);
    return false;
  }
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
    { name: "signup-ip", id: await clientIp(), max: 30, windowS: 3600 },
    { name: "signup-email", id: e, max: 5, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  // Creates the unconfirmed account. If one is already waiting for its code,
  // this keeps that account (and its password) and makes a new code.
  const { data, error } = await createAdminClient().auth.admin.generateLink({
    type: "signup",
    email: e,
    password,
  });
  if (error) {
    // Saying so is a deliberate, user-requested tradeoff over strict
    // anti-enumeration.
    if (error.code === "email_exists") {
      return {
        error: "An account with this email already exists. Log in instead.",
      };
    }
    console.error("[auth] signup failed:", error.code, error.message);
    if (error.code === "weak_password" || error.code === "email_address_invalid") {
      return { error: error.message };
    }
    return { error: "Couldn't create your account. Please try again shortly." };
  }

  if (!(await emailSignupCode(e, data.properties.email_otp))) {
    return { error: SEND_FAILED };
  }
  // No session until the user types the emailed code (verifySignupCode).
  return { ok: true, needsVerification: true };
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
    { name: "signupcode-ip", id: await clientIp(), max: 100, windowS: 900 },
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
    { name: "signupresend-ip", id: await clientIp(), max: 20, windowS: 3600 },
    { name: "signupresend-email", id: e, max: 3, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  // Only an existing, unconfirmed account gets a code. Anything else answers
  // the same way without sending, so this reveals nothing.
  const admin = createAdminClient();
  const { data: profile, error: lookupError } = await admin
    .from("profiles")
    .select("id")
    .eq("email", e)
    .limit(1)
    .maybeSingle();
  if (lookupError) {
    console.error("[auth] resend lookup failed:", lookupError.message);
    return { error: SEND_FAILED };
  }
  if (!profile) return { ok: true };

  const { data, error } = await admin.auth.admin.generateLink({
    type: "signup",
    email: e,
    // Required by the API but ignored: the account exists and keeps its own.
    password: randomBytes(24).toString("base64url") + "aA1!",
  });
  if (error) {
    if (error.code === "email_exists") return { ok: true };
    console.error("[auth] resend signup code failed:", error.message);
    return { error: SEND_FAILED };
  }
  if (!(await emailSignupCode(e, data.properties.email_otp))) {
    return { error: SEND_FAILED };
  }
  return { ok: true };
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const e = email.trim().toLowerCase();
  if (!EMAIL_RE.test(e)) return { error: "Enter a valid email address." };

  // Same limits whether or not the address has an account, so this reveals
  // nothing about who's registered.
  const wait = await rateLimit([
    { name: "reset-ip", id: await clientIp(), max: 20, windowS: 3600 },
    { name: "reset-email", id: e, max: 3, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  // A code rather than a link: it still works when the email lands in spam
  // (Gmail disables links there) or is opened on another device.
  const { data, error } = await createAdminClient().auth.admin.generateLink({
    type: "recovery",
    email: e,
  });
  if (error) {
    // Never reveal that the address isn't registered.
    if (error.code === "user_not_found") return { ok: true };
    console.error("[auth] reset code failed:", error.code, error.message);
    return { error: SEND_FAILED };
  }
  const code = data.properties.email_otp;
  try {
    await sendCodeEmail({
      to: e,
      code,
      subject: `${code} is your WesternScope password reset code`,
      intro: "Your password reset code is:",
      footer:
        "Enter it on WesternScope to choose a new password. If you didn't ask for this, you can ignore this email.",
    });
  } catch (err) {
    console.error("[auth] sending reset code failed:", err);
    return { error: SEND_FAILED };
  }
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
    { name: "resetcode-ip", id: await clientIp(), max: 100, windowS: 900 },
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
    return { error: "Your reset session expired. Request a new code." };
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
    { name: "login-ip", id: await clientIp(), max: 150, windowS: 900 },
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
      error: "Couldn't send your verification code. Please try again.",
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
    { name: "2fa-ip", id: await clientIp(), max: 100, windowS: 900 },
  ]);
  if (wait) return { error: tooManyAttempts(wait), retryInS: wait };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Please log in again." };

  const result = await verifyLoginCode(user.id, clean);
  if (!result.ok) {
    const messages: Record<typeof result.reason, string> = {
      invalid: "That code isn't right. Try again.",
      expired: "That code expired. Request a new one.",
      locked: "Too many attempts. Request a new code.",
      none: "No active code. Request a new one.",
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
  if (!user) return { error: "Your session expired. Please log in again." };

  try {
    const res = await issueLoginCode(user.id, user.email ?? "");
    if (!res.sent) {
      return {
        error: `Please wait ${res.retryInS}s before asking for another code.`,
        retryInS: res.retryInS,
      };
    }
  } catch {
    return { error: "Couldn't resend the code. Try again shortly." };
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
