import "server-only";
import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * A user's public identity: a random username ("SneakyAxolotl482") and the
 * matching animal photo (migration 0009). It's shown on their reviews; their
 * email and account id never are.
 *
 * Reads use the service-role client because who wrote which review is private
 * (migration 0007): only the server may connect a review to its author, and
 * it hands the browser the username, never the user id.
 *
 * Failures return "no identity" instead of marking the page degraded, so a
 * missing migration or a hiccup here just shows reviews without names.
 */
export type Identity = { username: string; avatar: string | null };

export const getMyIdentity = cache(
  async (userId: string): Promise<Identity | null> => {
    const found = await identitiesFor([userId]);
    return found.get(userId) ?? null;
  },
);

export async function identitiesFor(
  userIds: string[],
): Promise<Map<string, Identity>> {
  const ids = [...new Set(userIds)];
  const out = new Map<string, Identity>();
  if (ids.length === 0) return out;
  try {
    const { data, error } = await createAdminClient()
      .from("profiles")
      .select("id, username, avatar")
      .in("id", ids);
    if (error) throw new Error(error.message);
    for (const p of data ?? []) {
      if (p.username) out.set(p.id, { username: p.username, avatar: p.avatar });
    }
  } catch (err) {
    unstable_rethrow(err);
    console.error("[profile] identity lookup failed:", err);
  }
  return out;
}
