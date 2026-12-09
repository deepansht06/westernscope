"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { clearTwoFactorPassed, forgetAllDevices, twoFactorOk } from "@/lib/twofa";
import { rateLimit, tooManyAttempts } from "@/lib/rate-limit";

export type DeleteAccountState = { error?: string };

/** What the user must type to confirm: their username, or DELETE if none. */
async function confirmWordFor(userId: string): Promise<string> {
  const { data } = await createAdminClient()
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .maybeSingle();
  return data?.username ?? "DELETE";
}

/*
 * Permanently delete the signed-in user's account. Deleting the auth user
 * cascades (migrations 0001 / 0005) to their profile, reviews, sign-in codes
 * and remembered devices, so nothing linked to them is left behind.
 *
 * Needs a verified session (password/Google + the emailed 2FA step) and the
 * user typing their username, so a stray click or a stolen password alone
 * can't do it.
 */
export async function deleteAccount(
  _prev: DeleteAccountState | undefined,
  formData: FormData,
): Promise<DeleteAccountState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };
  if (!(await twoFactorOk())) {
    return { error: "Verify with the emailed code first, then try again." };
  }

  const wait = await rateLimit([
    { name: "delete-account-user", id: user.id, max: 5, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait) };

  const typed = formData.get("confirm");
  const expected = await confirmWordFor(user.id);
  if (
    typeof typed !== "string" ||
    typed.trim().toLowerCase() !== expected.toLowerCase()
  ) {
    return { error: `Type ${expected} exactly to confirm.` };
  }

  // Forget this browser's remembered-device cookie while we still can.
  try {
    await forgetAllDevices(user.id);
  } catch (err) {
    console.error("[account] forgetAllDevices failed (continuing):", err);
  }

  const { error } = await createAdminClient().auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account] deleteUser failed:", error.message);
    return {
      error: "Couldn't delete your account. Try again, or email us and we'll do it.",
    };
  }

  // The account is gone; clear this browser's session and 2FA cookies.
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch (err) {
    console.error("[account] local sign-out after delete failed:", err);
  }
  await clearTwoFactorPassed();

  // Their reviews disappeared from course pages and stats.
  revalidatePath("/", "layout");
  redirect("/account-deleted");
}
