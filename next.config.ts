import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  logging: {
    // Dev-only, but it prints server action arguments (passwords, codes)
    // to the terminal in plain text. Keep it off.
    serverFunctions: false,
  },
};

export default nextConfig;
