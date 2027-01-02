import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** A like, a dislike, or no vote. */
export type Vote = 1 | -1 | 0;

/** Totals for one review, plus the viewer's own vote. Never who voted. */
export type ReviewVotes = { likes: number; dislikes: number; mine: Vote };

/**
 * Votes for these reviews (migration 0012). `viewerId` must come from the
 * verified session. Returns null if they can't be read, for example before
 * the migration has been run; the page then shows reviews without votes.
 */
export async function votesForReviews(
  reviewIds: string[],
  viewerId: string | null,
): Promise<Map<string, ReviewVotes> | null> {
  const out = new Map<string, ReviewVotes>(
    reviewIds.map((id) => [id, { likes: 0, dislikes: 0, mine: 0 }]),
  );
  if (reviewIds.length === 0) return out;

  try {
    const admin = createAdminClient();
    const [totals, mine] = await Promise.all([
      admin
        .from("review_vote_totals")
        .select("review_id, likes, dislikes")
        .in("review_id", reviewIds),
      viewerId
        ? admin
            .from("review_votes")
            .select("review_id, value")
            .eq("user_id", viewerId)
            .in("review_id", reviewIds)
        : null,
    ]);
    const error = totals.error ?? mine?.error;
    if (error) throw new Error(error.message);

    for (const t of totals.data ?? []) {
      const v = out.get(t.review_id);
      if (v) Object.assign(v, { likes: t.likes, dislikes: t.dislikes });
    }
    for (const m of mine?.data ?? []) {
      const v = out.get(m.review_id);
      if (v) v.mine = m.value === 1 ? 1 : -1;
    }
    return out;
  } catch (err) {
    console.error("[votes] lookup failed; hiding votes:", err);
    return null;
  }
}
