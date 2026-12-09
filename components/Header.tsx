import Link from "next/link";
import { AuthControls } from "./AuthControls";
import { HeaderSearchSlot } from "./HeaderSearchSlot";
import { HeaderShell } from "./HeaderShell";
import { LogoMark } from "./LogoMark";

/**
 * Site header (UW Flow-style): site title on the left, global search in the
 * middle, sign in on the right. On the homepage it's transparent, scrolls
 * with the page and has no search (the hero has its own); everywhere else it's
 * fixed to the top. See HeaderShell.
 *
 * On phones the search drops to its own row under the title, so the title and
 * sign in keep the top row to themselves. From sm up it's one row.
 *
 * The top row is h-16 on phones and h-20 (80px) from sm up. The homepage hero
 * pulls itself up by exactly that much to sit behind the header, so update
 * both together.
 */
export function Header() {
  return (
    <HeaderShell>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 px-4 sm:h-20 sm:flex-nowrap sm:gap-x-8 sm:px-6">
        <Link
          href="/"
          className="flex h-16 shrink-0 items-center gap-2 rounded-md text-xl font-bold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-western-600 focus-visible:ring-offset-4 sm:h-auto sm:text-2xl"
          aria-label="WesternScope home"
        >
          <LogoMark className="h-7 w-7 sm:h-8 sm:w-8" />
          <span>
            <span className="text-western-600">Western</span>
            <span className="text-zinc-900">Scope</span>
          </span>
        </Link>

        {/* Empty on the homepage, so the phone layout stays one row there. */}
        <div className="order-last w-full min-w-0 empty:hidden max-sm:pb-3 sm:order-none sm:w-auto sm:max-w-2xl sm:flex-1">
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
