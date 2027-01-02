import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getCourseByCode } from "@/lib/courses";
import { isDbDegraded } from "@/lib/db-safe";
import { DataUnavailableBanner } from "@/components/DataUnavailableBanner";
import { codeToSlug, slugToCode } from "@/lib/slug";
import { SITE_NAME } from "@/lib/site";
import { getCurrentUser } from "@/lib/auth";
import { getMyReviewForCourse } from "@/lib/reviews";
import { getMyIdentity } from "@/lib/profile";
import { votesForReviews } from "@/lib/votes";
import { Avatar } from "@/components/Avatar";
import { ReviewList } from "@/components/ReviewList";
import { ReviewForm } from "@/components/ReviewForm";
import { AuthorReviewSection } from "@/components/AuthorReviewSection";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ edit?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const code = slugToCode(slug);
  if (!code) return { title: "Course not found" };
  const course = await getCourseByCode(code);
  if (!course) return { title: "Course not found" };

  const title = `${course.code} - ${course.title}`;
  const description =
    course.description?.slice(0, 160) ??
    `Read student reviews for ${course.code} (${course.title}) at Western University on ${SITE_NAME}.`;
  const url = `/courses/${codeToSlug(course.code)}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      url,
      locale: "en_CA",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
    },
  };
}

export default async function CoursePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { edit } = await searchParams;
  const code = slugToCode(slug);
  if (!code) notFound();

  const course = await getCourseByCode(code);
  if (!course) {
    // Distinguish a genuine 404 from a database outage: if the read failed,
    // show a "temporarily unavailable" state instead of a misleading 404.
    if (isDbDegraded()) {
      return (
        <>
          <DataUnavailableBanner />
          <div className="mx-auto max-w-3xl px-6 py-20 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              This course couldn&rsquo;t load right now
            </h1>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              We&rsquo;re having trouble reaching the database. Please try again
              in a minute.
            </p>
            <Link
              href="/courses"
              className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-western-600 hover:underline dark:text-western-300"
            >
              <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4"><path fillRule="evenodd" d="M12.8 4.2a.75.75 0 0 1 0 1.06L8.06 10l4.74 4.74a.75.75 0 1 1-1.06 1.06l-5.27-5.27a.75.75 0 0 1 0-1.06l5.27-5.27a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" /></svg>
              All courses
            </Link>
          </div>
        </>
      );
    }
    notFound();
  }

  // Old "1027A" links go to the combined "1027A/B" listing.
  if (course.code !== code) {
    permanentRedirect(
      `/courses/${codeToSlug(course.code)}${edit === "1" ? "?edit=1" : ""}`,
    );
  }

  const user = await getCurrentUser();
  const canReview = !!user;
  const myReview = canReview
    ? await getMyReviewForCourse(course.id, user!.id)
    : null;
  const [me, myReviewVotes] = myReview
    ? await Promise.all([
        getMyIdentity(user!.id),
        votesForReviews([myReview.id], null),
      ])
    : [null, null];

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link
        href="/courses"
        className="inline-flex items-center gap-1 text-sm font-medium text-western-600 hover:underline dark:text-western-300"
      >
        <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4"><path fillRule="evenodd" d="M12.8 4.2a.75.75 0 0 1 0 1.06L8.06 10l4.74 4.74a.75.75 0 1 1-1.06 1.06l-5.27-5.27a.75.75 0 0 1 0-1.06l5.27-5.27a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" /></svg>
        All courses
      </Link>

      <header className="mt-4">
        <p className="font-mono text-sm font-semibold text-western-600 dark:text-western-300">
          {course.code}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {course.title}
        </h1>
        {(() => {
          const meta = [
            course.credit_weight !== null
              ? `${course.credit_weight.toFixed(2)} credit`
              : null,
            course.faculty,
            course.campuses?.length ? course.campuses.join(", ") : null,
          ].filter(Boolean);
          return meta.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {meta.map((m) => (
                <li
                  key={m}
                  className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  {m}
                </li>
              ))}
            </ul>
          ) : null;
        })()}
      </header>

      {course.description && (
        <section className="mt-8">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Description
          </h2>
          <p className="mt-2 whitespace-pre-line text-base leading-7 text-zinc-800 dark:text-zinc-200">
            {course.description}
          </p>
        </section>
      )}

      {course.prereqs && (
        <section className="mt-8">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Prerequisites
          </h2>
          <p className="mt-2 text-base leading-7 text-zinc-800 dark:text-zinc-200">
            {course.prereqs}
          </p>
        </section>
      )}

      {course.antireqs && (
        <section className="mt-8">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Antirequisites
          </h2>
          <p className="mt-2 text-base leading-7 text-zinc-800 dark:text-zinc-200">
            {course.antireqs}
          </p>
        </section>
      )}

      {course.extra_info && (
        <section className="mt-8">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Extra information
          </h2>
          <p className="mt-2 text-base leading-7 text-zinc-800 dark:text-zinc-200">
            {course.extra_info}
          </p>
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
          Reviews
        </h2>
        <div className="mt-3">
          <ReviewList
            courseId={course.id}
            courseSlug={slug}
            viewerId={user?.id ?? null}
            excludeReviewId={myReview?.id}
          />
        </div>
      </section>

      {myReview && (
        <section id="your-review" className="mt-8 scroll-mt-24">
          <AuthorReviewSection
            review={myReview}
            courseId={course.id}
            courseSlug={slug}
            courseCode={course.code}
            startEditing={edit === "1"}
            identity={me && <Avatar avatar={me.avatar} size={36} />}
            postedAs={me?.username}
            votes={myReviewVotes?.get(myReview.id)}
          />
        </section>
      )}

      {!myReview && (
        <section className="mt-10">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Write a review
          </h2>
          <div className="mt-3">
            {!user && (
              <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                <Link
                  href={`/sign-in?next=/courses/${slug}`}
                  className="font-medium text-western-600 hover:underline dark:text-western-300"
                >
                  Sign in
                </Link>{" "}
                to post a review. It&apos;s free and takes a second.
              </div>
            )}
            {canReview && (
              <ReviewForm
                courseId={course.id}
                courseSlug={slug}
                existing={null}
              />
            )}
          </div>
        </section>
      )}
    </div>
  );
}
