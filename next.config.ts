import type { NextConfig } from "next";

/**
 * Security headers on every response.
 * - frame-ancestors / X-Frame-Options: no other site may embed this one in a
 *   frame (stops "clickjacking": tricking people into clicking hidden buttons).
 * - nosniff: browsers must trust the declared file type.
 * - Referrer-Policy: other sites see only "westernscope.com", never full URLs.
 * - Permissions-Policy: the site never needs camera, mic or location.
 * A full script CSP is left out on purpose: Next's inline scripts would need
 * per-request nonces, which make every page dynamic.
 */
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework in an X-Powered-By header.
  poweredByHeader: false,
  logging: {
    // Dev-only, but it prints server action arguments (passwords, codes)
    // to the terminal in plain text. Keep it off.
    serverFunctions: false,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
