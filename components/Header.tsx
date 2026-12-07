import Link from "next/link";
import { AuthControls } from "./AuthControls";
import { HeaderSearchSlot } from "./HeaderSearchSlot";
import { HeaderShell } from "./HeaderShell";

/**
 * Site header (UW Flow-style): site title on the left, global search in the
 * middle, sign in on the right. On the homepage it's transparent, scrolls
 * with the page and has no search (the hero has its own); everywhere else it's
 * fixed to the top. See HeaderShell.
 *
 * The inner row is h-20 (80px). The homepage hero pulls itself up by exactly
 * that much to sit behind the header, so update both together.
 */
export function Header() {
  return (
    <HeaderShell>
      <div className="mx-auto flex h-20 max-w-6xl items-center gap-4 px-6 sm:gap-8">
        <Link
          href="/"
          className="shrink-0 rounded-md text-2xl font-bold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-western-600 focus-visible:ring-offset-4"
          aria-label="WesternScope home"
        >
          <span className="text-western-600">Western</span>
          <span className="text-zinc-900">Scope</span>
        </Link>

        <div className="min-w-0 max-w-2xl flex-1">
          <HeaderSearchSlot />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-6">
          <nav className="hidden text-base font-medium text-zinc-600 sm:block">
            <Link href="/courses" className="hover:text-zinc-900">
              Courses
            </Link>
          </nav>
          <AuthControls />
        </div>
      </div>
    </HeaderShell>
  );
}
