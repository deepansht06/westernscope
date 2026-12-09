import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Supabase client with the public (publishable) key and no cookies, for
 * public data on pages that should be built once and cached, like the
 * sitemap. It sees only what row-level security lets anyone see.
 *
 * The cookie-based client in ./server.ts reads the request's cookies, which
 * makes Next render the page on every request.
 */
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase public client: URL or publishable key missing");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
