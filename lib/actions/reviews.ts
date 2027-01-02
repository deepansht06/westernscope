"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { twoFactorOk } from "@/lib/twofa";
import { isReviewTag } from "@/lib/tags";
import { hasBlockedLanguage } from "@/lib/language-filter";
import { isReviewTooLong, MAX_REVIEW_WORDS } from "@/lib/review-text";
import { rateLimit, tooManyAttempts } from "@/lib/rate-limit";

/*
 * Review writes go ONLY through these server actions. The database gives the
 * public roles no insert/update/delete on `reviews` (migration 0007), so a
 * stolen password alone can't post or delete through Supabase's API: every
 * write here first checks the session AND the emailed 2FA step, then writes
 * with the service-role client, always using the user id from the verified
 * session (never one from the form).
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[A-Za-z0-9_-]{1,60}$/; // see lib/slug.ts

export type ReviewFormState = {
  ok?: boolean;
  error?: string;
  /** Set when a required rating was skipped, so the form can point at it. */
  missingRatings?: boolean;
};

function parseRating(v: FormDataEntryValue | null): number | null {
  if (typeof v !== "string") return null;
  const n = Number.parseInt(v, 10);
  return n >= 1 && n <= 5 ? n : null;
}

export async function submitReview(
  _prev: ReviewFormState | undefined,
  formData: FormData,
): Promise<ReviewFormState> {
  const courseId = formData.get("course_id");
  const courseSlug = formData.get("course_slug");
  if (
    typeof courseId !== "string" ||
    !UUID_RE.test(courseId) ||
    typeof courseSlug !== "string" ||
    !SLUG_RE.test(courseSlug)
  ) {
    return { error: "Missing course." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to sign in to post a review." };
  if (!(await twoFactorOk())) {
    return { error: "Finish verifying your login before posting a review." };
  }
  const wait = await rateLimit([
    { name: "review-user", id: user.id, max: 30, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait) };

  const rawText = formData.get("text");
  // Browsers submit line breaks as \r\n; store and count them as one character.
  const text = (typeof rawText === "string" ? rawText : "")
    .replace(/\r\n/g, "\n")
    .trim();
  const liked = parseRating(formData.get("liked"));
  const useful = parseRating(formData.get("useful"));
  const difficulty = parseRating(formData.get("difficulty"));
  const tags = Array.from(
    new Set(
      formData
        .getAll("tags")
        .filter((v): v is string => typeof v === "string")
        .filter(isReviewTag),
    ),
  );

  // Ratings are required so every review adds to the course's averages. Tags
  // and text stay optional.
  if (liked === null || useful === null || difficulty === null) {
    return {
      error: "Pick a number for all three ratings first.",
      missingRatings: true,
    };
  }
  if (isReviewTooLong(text)) {
    return {
      error: `Review is too long. Keep it to ${MAX_REVIEW_WORDS} words or less.`,
    };
  }
  if (hasBlockedLanguage(text)) {
    return {
      error:
        "Slurs, strong swearing and sexual content aren't allowed. Take that part out and post it again.",
    };
  }

  const { error } = await createAdminClient().from("reviews").upsert(
    {
      user_id: user.id,
      course_id: courseId,
      text: text || null,
      liked,
      useful,
      difficulty,
      tags,
    },
    { onConflict: "user_id,course_id" },
  );

  if (error) {
    console.error("[reviews] submitReview failed:", error.message);
    return { error: "Couldn't save your review. Try again." };
  }

  revalidatePath(`/courses/${courseSlug}`);
  revalidatePath("/me");
  return { ok: true };
}

export async function deleteReview(formData: FormData): Promise<void> {
  const courseId = formData.get("course_id");
  if (typeof courseId !== "string" || !UUID_RE.test(courseId)) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  if (!(await twoFactorOk())) return;

  const { error } = await createAdminClient()
    .from("reviews")
    .delete()
    .eq("user_id", user.id)
    .eq("course_id", courseId);
  if (error) throw new Error(`deleteReview: ${error.message}`);

  revalidatePath("/me");
  const courseSlug = formData.get("course_slug");
  if (typeof courseSlug === "string" && SLUG_RE.test(courseSlug)) {
    revalidatePath(`/courses/${courseSlug}`);
  }
}
