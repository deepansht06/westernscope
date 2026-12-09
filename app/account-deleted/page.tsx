import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Account deleted",
  robots: { index: false },
};

export default function AccountDeletedPage() {
  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        Your account has been deleted
      </h1>
      <p className="mt-4 text-base leading-7 text-zinc-600 dark:text-zinc-400">
        Your account, username and reviews are gone, and you&apos;ve been
        signed out. Thanks for using WesternScope.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-lg bg-western-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-western-700"
      >
        Back to WesternScope
      </Link>
    </div>
  );
}
