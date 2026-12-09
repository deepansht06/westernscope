/**
 * Make a `?next=` redirect target safe: only a path on this site, otherwise
 * "/". Blocks other sites ("https://x", "//x") and the "/\x" trick, which
 * browsers read as "//x". Safe to use in both server and client code.
 */
export function safePath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  // Backslashes and control characters can be read as "//" by browsers.
  if (/[\\\x00-\x1f\x7f]/.test(next)) return "/";
  try {
    const base = "http://local.invalid";
    const url = new URL(next, base);
    if (url.origin !== base) return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}
