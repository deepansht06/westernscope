import { timingSafeEqual } from "node:crypto";
import { createPublicClient } from "@/lib/supabase/public";

/*
 * Daily keep-alive, called by Vercel Cron (vercel.json). Supabase's free plan
 * pauses a project after about a week without activity, which takes the whole
 * site down, so this makes one tiny database request every day.
 *
 * Vercel sends "Authorization: Bearer <CRON_SECRET>" when the CRON_SECRET
 * environment variable is set; anyone else gets a 401.
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(request.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  // A count with no rows returned: real database work, almost no data sent.
  const { count, error } = await createPublicClient()
    .from("courses")
    .select("id", { count: "exact", head: true });

  if (error) {
    console.error("[keep-alive] database request failed:", error.message);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true, courses: count });
}
