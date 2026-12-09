"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { twoFactorOk } from "@/lib/twofa";
import { rateLimit, tooManyAttempts } from "@/lib/rate-limit";

export type RerollState = { error?: string };

/** Swap the signed-in user's username + picture for a new random pair. */
export async function rerollIdentity(): Promise<RerollState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };
  if (!(await twoFactorOk())) {
    return { error: "Finish verifying your login first." };
  }

  const wait = await rateLimit([
    { name: "reroll-user", id: user.id, max: 40, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait) };

  const { error } = await createAdminClient().rpc("assign_identity", {
    p_user: user.id,
  });
  if (error) {
    console.error("[profile] reroll failed:", error.message);
    return { error: "Couldn't get a new name. Try again." };
  }

  // The name shows in the header and on every review, so refresh everything.
  revalidatePath("/", "layout");
  return {};
}
