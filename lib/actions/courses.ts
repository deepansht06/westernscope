"use server";

import {
  COURSES_PAGE_SIZE,
  parseCourseSort,
  parseYearLevel,
  queryCourses,
  type CourseWithStats,
} from "@/lib/courses";

export type CourseFiltersInput = {
  q?: string;
  year?: string;
  sort?: string;
  reviewed?: boolean;
};

export type MoreCoursesResult =
  | { ok: true; courses: CourseWithStats[] }
  | { ok: false };

/** Next page of /courses results, fetched as the user scrolls. */
export async function loadMoreCourses(
  filters: CourseFiltersInput,
  offset: number,
): Promise<MoreCoursesResult> {
  // Server actions are public endpoints: validate everything.
  if (!Number.isFinite(offset) || offset < 0 || offset > 20_000) {
    return { ok: false };
  }
  const q = typeof filters?.q === "string" ? filters.q.slice(0, 200) : undefined;

  try {
    const { courses } = await queryCourses({
      q,
      yearLevel: parseYearLevel(filters?.year),
      sort: parseCourseSort(filters?.sort),
      hasReviews: filters?.reviewed === true,
      offset,
      limit: COURSES_PAGE_SIZE,
    });
    return { ok: true, courses };
  } catch (err) {
    console.error("[db] loadMoreCourses failed:", err);
    return { ok: false };
  }
}
