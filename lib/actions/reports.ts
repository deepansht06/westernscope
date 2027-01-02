"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendAdminEmail } from "@/lib/email";
import { clientIp, rateLimit, tooManyAttempts } from "@/lib/rate-limit";
import { MAX_REPORT_DETAILS, reportReasonLabel } from "@/lib/report-reasons";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";
import { codeToSlug } from "@/lib/slug";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY_S = 86_400;

export type ReportState = { ok?: boolean; error?: string };

/**
 * Report someone's review. Open to everyone, signed in or not, because the
 * person a review is about may not have an account. A report only emails the
 * site's inbox: nothing is hidden or removed until a person has looked, so
 * reports can't be used to take down reviews someone dislikes.
 */
export async function reportReview(
  _prev: ReportState | undefined,
  formData: FormData,
): Promise<ReportState> {
  const reviewId = formData.get("review_id");
  const reason = reportReasonLabel(formData.get("reason"));
  const rawDetails = formData.get("details");
  const details = (typeof rawDetails === "string" ? rawDetails : "")
    .trim()
    .slice(0, MAX_REPORT_DETAILS);

  if (typeof reviewId !== "string" || !UUID_RE.test(reviewId)) {
    return { error: "Couldn't find that review. Refresh the page and try again." };
  }
  if (!reason) return { error: "Pick a reason first." };

  const wait = await rateLimit([
    { name: "report-ip", id: await clientIp(), max: 10, windowS: 3600 },
  ]);
  if (wait) return { error: tooManyAttempts(wait) };

  const failed = {
    error: `Couldn't send your report. Try again, or email ${CONTACT_EMAIL}.`,
  };

  const { data: review, error } = await createAdminClient()
    .from("reviews")
    .select("id, text, liked, useful, difficulty, courses(code)")
    .eq("id", reviewId)
    .maybeSingle();
  if (error) {
    console.error("[reports] review lookup failed:", error.message);
    return failed;
  }
  if (!review) return { ok: true }; // Already removed: nothing left to report.

  // A few emails about one review are enough; later reports are just thanked.
  const enough = await rateLimit([
    { name: "report-review", id: reviewId, max: 3, windowS: DAY_S },
  ]);
  if (enough) return { ok: true };

  // Reports share the daily email allowance with signup codes, so a flood of
  // them must not be able to use it up.
  const flooded = await rateLimit([
    { name: "report-all", id: "all", max: 20, windowS: DAY_S },
  ]);
  if (flooded) {
    console.error("[reports] daily report email cap reached");
    return failed;
  }

  const rel = review.courses as unknown as
    | { code: string }
    | { code: string }[]
    | null;
  const code = (Array.isArray(rel) ? rel[0] : rel)?.code ?? "Unknown course";

  try {
    await sendAdminEmail({
      to: CONTACT_EMAIL,
      subject: `Review reported: ${code} (${reason})`,
      text: [
        `Someone reported a review of ${code}.`,
        `Reason: ${reason}`,
        `Details: ${details || "(none given)"}`,
        "",
        "The review:",
        review.text || "(ratings only, no text)",
        `Liked ${review.liked ?? "-"}/5, useful ${review.useful ?? "-"}/5, difficulty ${review.difficulty ?? "-"}/5`,
        "",
        `Course page: ${SITE_URL}/courses/${codeToSlug(code)}`,
        "",
        "It's still up. To remove it, open Supabase, go to Table Editor, reviews, filter id by the value below and delete that row.",
        review.id,
      ].join("\n"),
    });
  } catch (err) {
    console.error("[reports] sending report failed:", err);
    return failed;
  }
  return { ok: true };
}
