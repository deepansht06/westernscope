import type { Metadata } from "next";
import Link from "next/link";
import { CourseFilters } from "@/components/CourseFilters";
import { CourseResults } from "@/components/CourseResults";
import {
  COURSES_PAGE_SIZE,
  parseCourseSort,
  parseYearLevel,
  searchCourses,
} from "@/lib/courses";
import { isDbDegraded } from "@/lib/db-safe";
import { DataUnavailableBanner } from "@/components/DataUnavailableBanner";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Browse and search every Western University course on WesternScope. Filter by year level and sort by most reviewed or most liked.",
  alternates: { canonical: "/courses" },
};

type SearchParams = {
  q?: string;
  year?: string;
  sort?: string;
  reviewed?: string;
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() || undefined;
  const year = parseYearLevel(params.year);
  const sort = parseCourseSort(params.sort);
  const reviewed = params.reviewed === "1";

  // Only the first page is fetched here; CourseResults loads the rest on scroll.
  const { courses, total } = await searchCourses({
    q,
    yearLevel: year,
    sort,
    hasReviews: reviewed,
    offset: 0,
    limit: COURSES_PAGE_SIZE,
  });

  const filters = { q, year, sort, reviewed };
  const hasActiveFilters = !!q || !!year || reviewed;
  const degraded = isDbDegraded();

  return (
    <>
      {degraded && <DataUnavailableBanner />}
      <div className="mx-auto max-w-5xl px-6 py-12">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900">
          Courses
        </h1>
        <p className="mt-2 text-base text-zinc-600">
          Showing {total.toLocaleString()} {total === 1 ? "course" : "courses"}
          {q ? ` matching “${q}”` : ""}.
        </p>

        <div className="mt-6">
          <CourseFilters />
        </div>

        {courses.length === 0 ? (
          <div className="mt-10 rounded-lg border border-dashed border-zinc-300 bg-white p-10 text-center">
            {hasActiveFilters ? (
              <>
                <p className="text-zinc-600">
                  No courses match
                  {q ? (
                    <>
                      {" "}
                      “<span className="font-medium">{q}</span>”
                    </>
                  ) : (
                    " these filters"
                  )}
                  .
                </p>
                <Link
                  href="/courses"
                  className="mt-3 inline-block text-sm font-semibold text-western-600 hover:underline"
                >
                  Clear filters
                </Link>
              </>
            ) : (
              <p className="text-zinc-600">No courses yet. Check back soon.</p>
            )}
          </div>
        ) : (
          <CourseResults
            key={JSON.stringify(filters)}
            initial={courses}
            total={total}
            filters={filters}
          />
        )}
      </div>
    </>
  );
}
