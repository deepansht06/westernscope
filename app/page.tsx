import Link from "next/link";
import { SearchInput } from "@/components/SearchInput";
import { AuthCard } from "@/components/AuthCard";
import { countCourses } from "@/lib/courses";
import { countReviews } from "@/lib/reviews";
import { getCurrentUser } from "@/lib/auth";
import { isDbDegraded } from "@/lib/db-safe";
import { DataUnavailableBanner } from "@/components/DataUnavailableBanner";

export default async function Home() {
  const [total, totalReviews, user] = await Promise.all([
    countCourses(),
    countReviews(),
    getCurrentUser(),
  ]);

  const degraded = isDbDegraded();

  return (
    <>
      {degraded && <DataUnavailableBanner />}
      {/* ---------------------------------------------------------------- Hero */}
      {/* The hero fills the first screen. It pulls itself up by the header's
          height (h-16 on phones, h-20 from sm) so its background also sits behind the homepage's
          transparent header; the stats stay visible and the footer appears on
          scroll. If the "data unavailable" banner is showing, it stays put
          below the header instead. */}
      <section
        className={`relative isolate flex min-h-svh items-center ${
          degraded ? "" : "-mt-16 pt-16 sm:-mt-20 sm:pt-20"
        }`}
      >
        <HeroBackdrop />
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-10 lg:grid-cols-[1.1fr_minmax(0,24rem)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-western-600 dark:text-western-300">
              Course reviews for Western University
            </p>

            <h1 className="mt-6 text-5xl font-bold leading-[1.03] tracking-tight text-zinc-900 sm:text-6xl dark:text-zinc-50">
              Pick your next course
              <br />
              with{" "}
              <span className="text-western-600 dark:text-western-300">confidence</span>.
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-8 text-zinc-600 dark:text-zinc-300">
              Honest reviews written by students who actually took the class.
              Search the full catalogue, see what&rsquo;s worth your time, and
              add your own take.
            </p>

            <div className="mt-7 max-w-xl">
              <SearchInput
                variant="hero"
                placeholder="Course code or title"
              />
              <Link
                href="/courses"
                className="mt-4 inline-flex items-center gap-2 rounded-lg border-2 border-western-600 px-4 py-2 text-sm font-semibold text-western-700 transition-colors hover:bg-western-600 hover:text-white"
              >
                Browse all courses <span aria-hidden>→</span>
              </Link>
            </div>

            {/* Stat strip — vertical dividers, no middots */}
            <dl className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Courses
                </dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                  {total.toLocaleString()}
                </dd>
              </div>
              {totalReviews > 0 && (
                <div className="border-l border-zinc-200 pl-10 dark:border-zinc-800">
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Reviews
                  </dt>
                  <dd className="mt-1 text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                    {totalReviews.toLocaleString()}
                  </dd>
                </div>
              )}
              <div className="self-center border-l border-zinc-200 pl-10 dark:border-zinc-800">
                <dd className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                  Free, open to everyone
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:justify-self-end">
            {user ? <HeroUserPanel email={user.email} /> : <AuthCard />}
          </div>
        </div>
      </section>
    </>
  );
}

/**
 * Simple, static backdrop shared by the homepage header and hero: a soft
 * lavender wash plus a faint dot grid, both fading into the page background
 * toward the bottom. Purely decorative.
 */
function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#e6dff3_0%,#efecf6_45%,var(--color-canvas)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(79_38_131/0.16)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black_0%,black_40%,transparent_90%)]" />
    </div>
  );
}

function HeroUserPanel({ email }: { email: string | undefined }) {
  return (
    <div className="w-full rounded-2xl border border-black/5 bg-white p-8 shadow-2xl shadow-black/20 sm:w-96">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-western-600 text-2xl font-bold text-white">
        {(email?.[0] ?? "?").toUpperCase()}
      </div>
      <p className="mt-5 text-3xl font-bold tracking-tight text-zinc-900">
        Welcome back 👋
      </p>
      <p className="mt-1.5 truncate text-base text-zinc-500">{email}</p>
      <p className="mt-5 text-base leading-relaxed text-zinc-600">
        Took a course this term? Your review helps the next student pick
        theirs.
      </p>
      <div className="mt-6 space-y-3">
        <Link
          href="/courses"
          className="block w-full rounded-lg bg-western-600 px-4 py-3 text-center text-base font-semibold text-white shadow-sm transition-colors hover:bg-western-700"
        >
          Find a course to review
        </Link>
        <Link
          href="/me"
          className="block w-full rounded-lg border-2 border-western-600 bg-white px-4 py-2.5 text-center text-base font-semibold text-western-700 transition-colors hover:bg-western-50"
        >
          My reviews
        </Link>
      </div>
    </div>
  );
}
