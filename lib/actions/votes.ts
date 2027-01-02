"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { twoFactorOk } from "@/lib/twofa";
import { rateLimit, tooManyAttempts } from "@/lib/rate-limit";
import { codeToSlug } from "@/lib/slug";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Like (1), dislike (-1) or clear (0) your vote on someone else's review.
 * Like review writes, the user id always comes from the verified session.
 */
export async function voteOnReview(
  reviewId: string,
  value: number,
): Promise<{ error?: string }> {
  // Server actions are public endpoints: validate everything.
  if (typeof reviewId !== "string" || !UUID_RE.test(reviewId)) {
    return { error: "Couldn't find that review." };
  }
  if (value !== 1 && value !== -1 && value !== 0) {
    return { error: "Couldn't save your vote." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to vote." };
  if (!(await twoFactorOk())) {
    return { error: "Finish verifying your login to vote." };
  }
  const wait = await rateLimit([
    { name: "vote-user", id: user.id, max: 200, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait) };

  const admin = createAdminClient();
  const { data: review, error: readError } = await admin
    .from("reviews")
    .select("user_id, courses(code)")
    .eq("id", reviewId)
    .maybeSingle();
  if (readError) {
    console.error("[votes] review lookup failed:", readError.message);
    return { error: "Couldn't save your vote. Try again." };
  }
  if (!review) return { error: "That review was removed." };
  if (review.user_id === user.id) {
    return { error: "You can't vote on your own review." };
  }

  const { error } =
    value === 0
      ? await admin
          .from("review_votes")
          .delete()
          .eq("review_id", reviewId)
          .eq("user_id", user.id)
      : await admin
          .from("review_votes")
          .upsert(
            { review_id: reviewId, user_id: user.id, value },
            { onConflict: "review_id,user_id" },
          );
  if (error) {
    console.error("[votes] save failed:", error.message);
    return { error: "Couldn't save your vote. Try again." };
  }

  const rel = review.courses as unknown as
    | { code: string }
    | { code: string }[]
    | null;
  const code = (Array.isArray(rel) ? rel[0] : rel)?.code;
  if (code) revalidatePath(`/courses/${codeToSlug(code)}`);
  return {};
}
