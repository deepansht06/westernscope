"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { twoFactorOk } from "@/lib/twofa";
import { rateLimit, tooManyAttempts } from "@/lib/rate-limit";

export type ClaimNameState = { error?: string };

/*
 * Usernames are given once, at signup (migration 0009's signup trigger), and
 * can't be changed. This is only a safety net for an account that somehow
 * has no name yet: it assigns one, and does nothing if the user already has
 * a name.
 */
export async function claimIdentity(): Promise<ClaimNameState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };
  if (!(await twoFactorOk())) {
    return { error: "Finish verifying your login first." };
  }

  const wait = await rateLimit([
    { name: "claim-name-user", id: user.id, max: 10, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait) };

  const admin = createAdminClient();
  const { data: profile, error: readError } = await admin
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();
  if (readError) {
    console.error("[profile] claim read failed:", readError.message);
    return { error: "Couldn't get you a name. Try again." };
  }
  if (profile?.username) return {}; // already named: names never change

  const { error } = await admin.rpc("assign_identity", { p_user: user.id });
  if (error) {
    console.error("[profile] claim failed:", error.message);
    return { error: "Couldn't get you a name. Try again." };
  }

  // The name shows in the header and on every review, so refresh everything.
  revalidatePath("/", "layout");
  return {};
}
