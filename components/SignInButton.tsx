"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SignInButton() {
  const pathname = usePathname();
  const next = encodeURIComponent(pathname || "/");

  return (
    <Link
      href={`/sign-in?next=${next}`}
      className="inline-flex items-center rounded-lg bg-western-600 px-5 py-2.5 text-base font-semibold text-white shadow-sm hover:bg-western-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-western-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
    >
      Sign in
    </Link>
  );
}
