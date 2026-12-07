import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { markDbDegraded } from "@/lib/db-safe";

export const getCurrentUser = cache(async () => {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch (err) {
    // Next's control-flow errors (e.g. "this route is dynamic" during build)
    // must propagate, or the page could be wrongly cached as signed out.
    unstable_rethrow(err);
    // Auth service unreachable (DB paused / over quota / network). Treat as
    // logged-out so pages still render instead of 500ing, and flag the request
    // as degraded for the banner.
    console.error("[auth] getCurrentUser failed; treating as signed out:", err);
    markDbDegraded();
    return null;
  }
});
