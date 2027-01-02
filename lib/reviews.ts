import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeRead } from "@/lib/db-safe";
import { identitiesFor, type Identity } from "@/lib/profile";

/**
 * Who wrote a review is private. The public (anon/authenticated) database
 * roles can't read `reviews.user_id` at all (migration 0007), so public reads
 * never select it, and "my reviews" lookups go through the service-role client
 * with the user id the server got from the verified session. Never pass a user
 * id that came from the browser into these functions.
 *
 * Public reviews show the author's random username + animal picture
 * (migration 0009). The server looks those up and passes on only the name and
 * picture, never the user id.
 */
const PUBLIC_COLUMNS =
  "id, course_id, liked, useful, difficulty, text, tags, created_at, updated_at";

export type Review = {
  id: string;
  course_id: string;
  liked: number | null; // 1-5, 5 = loved it
  useful: number | null; // 1-5, 5 = very useful
  difficulty: number | null; // 1-5, 5 = hardest
  text: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type ReviewSummary = {
  count: number;
  likedAvg: number | null;
  usefulAvg: number | null;
  difficultyAvg: number | null;
};

/** A review as anyone can see it: no user id, just the author's public name. */
export type PublicReview = Review & { author: Identity | null };

export type MyReview = Review & {
  course: { code: string; title: string };
};

export async function listReviewsForCourse(
  courseId: string,
): Promise<PublicReview[]> {
  return safeRead("listReviewsForCourse", [], async () => {
    // Service role so we can see user_id to look up names; it's dropped below
    // and never leaves the server.
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("reviews")
      .select(`${PUBLIC_COLUMNS}, user_id`)
      .eq("course_id", courseId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(`listReviewsForCourse: ${error.message}`);
    const rows = data ?? [];
    const names = await identitiesFor(rows.map((r) => r.user_id as string));
    return rows.map((r) => ({
      id: r.id,
      course_id: r.course_id,
      liked: r.liked,
      useful: r.useful,
      difficulty: r.difficulty,
      text: r.text,
      tags: Array.isArray(r.tags) ? r.tags : [],
      created_at: r.created_at,
      updated_at: r.updated_at,
      author: names.get(r.user_id as string) ?? null,
    }));
  });
}

export async function getMyReviewForCourse(
  courseId: string,
  userId: string,
): Promise<Review | null> {
  return safeRead("getMyReviewForCourse", null, async () => {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("reviews")
      .select(PUBLIC_COLUMNS)
      .eq("course_id", courseId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(`getMyReviewForCourse: ${error.message}`);
    return data;
  });
}

export async function listMyReviews(userId: string): Promise<MyReview[]> {
  return safeRead("listMyReviews", [], async () => {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("reviews")
    .select(`${PUBLIC_COLUMNS}, courses(code, title)`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`listMyReviews: ${error.message}`);
  return (data ?? []).map((r) => {
    const courseRel = r.courses as unknown as
      | { code: string; title: string }
      | { code: string; title: string }[]
      | null;
    const course = Array.isArray(courseRel) ? courseRel[0] : courseRel;
    return {
      id: r.id,
      course_id: r.course_id,
      liked: r.liked,
      useful: r.useful,
      difficulty: r.difficulty,
      text: r.text,
      tags: Array.isArray(r.tags) ? r.tags : [],
      created_at: r.created_at,
      updated_at: r.updated_at,
      course: { code: course?.code ?? "", title: course?.title ?? "" },
    };
  });
  });
}

// Shared by every homepage visit; at most a minute behind.
const cachedReviewCount = unstable_cache(
  async () => {
    const { count, error } = await createPublicClient()
      .from("reviews")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error(`countReviews: ${error.message}`);
    return count ?? 0;
  },
  ["review-count"],
  { revalidate: 60 },
);

export async function countReviews(): Promise<number> {
  return safeRead("countReviews", 0, cachedReviewCount);
}

export type TagCount = { tag: string; count: number };

export function summarizeTags(reviews: Review[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const r of reviews) {
    for (const t of r.tags) {
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}

export function summarizeReviews(reviews: Review[]): ReviewSummary {
  const avg = (key: "liked" | "useful" | "difficulty") => {
    const vals = reviews
      .map((r) => r[key])
      .filter((v): v is number => typeof v === "number");
    if (vals.length === 0) return null;
    return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  };
  return {
    count: reviews.length,
    likedAvg: avg("liked"),
    usefulAvg: avg("useful"),
    difficultyAvg: avg("difficulty"),
  };
}
