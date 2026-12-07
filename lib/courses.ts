import { createClient } from "@/lib/supabase/server";
import { safeRead } from "@/lib/db-safe";

export type Course = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  prereqs: string | null;
  antireqs: string | null;
  extra_info: string | null;
  campuses: string[] | null;
  faculty: string | null;
  credit_weight: number | null;
};

export type CourseWithStats = Course & {
  review_count: number;
  liked_avg: number | null;
  useful_avg: number | null;
  difficulty_avg: number | null;
};

export type CourseSort = "code" | "popular" | "liked";
export type YearLevel = "1" | "2" | "3" | "4";

export type ListCoursesOptions = {
  q?: string;
  yearLevel?: YearLevel;
  sort?: CourseSort;
  hasReviews?: boolean;
  limit?: number;
};

export function parseYearLevel(v: unknown): YearLevel | undefined {
  return v === "1" || v === "2" || v === "3" || v === "4" ? v : undefined;
}

export function parseCourseSort(v: unknown): CourseSort | undefined {
  return v === "code" || v === "popular" || v === "liked" ? v : undefined;
}

// ---------------------------------------------------------------------------
// Paged search (used by /courses with infinite scroll).
//
// Filtering, sorting and paging all happen in the database, so a page load
// fetches one small page instead of the entire ~6.7k-row catalogue.
// ---------------------------------------------------------------------------

export const COURSES_PAGE_SIZE = 24;

const STATS_SELECT =
  "id, code, title, description, prereqs, antireqs, extra_info, campuses, faculty, credit_weight, review_count, liked_avg, useful_avg, difficulty_avg";

export type SearchCoursesOptions = {
  q?: string;
  yearLevel?: YearLevel;
  sort?: CourseSort;
  hasReviews?: boolean;
  offset?: number;
  limit?: number;
};

export type CoursePage = { courses: CourseWithStats[]; total: number };

type StatsRow = Omit<CourseWithStats, "review_count"> & {
  review_count: number | null;
};

function toCourseWithStats(c: StatsRow): CourseWithStats {
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    description: c.description,
    prereqs: c.prereqs,
    antireqs: c.antireqs,
    extra_info: c.extra_info,
    campuses: c.campuses,
    faculty: c.faculty,
    credit_weight: c.credit_weight,
    review_count: c.review_count ?? 0,
    liked_avg: c.liked_avg ?? null,
    useful_avg: c.useful_avg ?? null,
    difficulty_avg: c.difficulty_avg ?? null,
  };
}

/**
 * Splits a search into terms. Only letters, digits and a few characters that
 * appear in course codes/titles survive; everything else (including PostgREST
 * filter syntax and LIKE wildcards) is treated as a separator, so user input
 * can never change the shape of the query.
 */
function searchTerms(q: string | undefined): string[] {
  if (!q) return [];
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}/&'.-]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
}

/**
 * One page of courses matching the filters, plus the total number of matches.
 * Every search term must appear in the code, title or description, so both
 * "data structures" and "compsci 1027" work. Throws on database errors.
 */
export async function queryCourses(
  opts: SearchCoursesOptions,
): Promise<CoursePage> {
  const supabase = await createClient();
  const offset = Math.max(0, Math.floor(opts.offset ?? 0));
  const limit = Math.min(100, Math.max(1, Math.floor(opts.limit ?? COURSES_PAGE_SIZE)));

  let query = supabase
    .from("course_stats")
    .select(STATS_SELECT, { count: "exact" });

  for (const term of searchTerms(opts.q)) {
    const v = `"%${term}%"`;
    query = query.or(`code.ilike.${v},title.ilike.${v},description.ilike.${v}`);
  }
  // Year level = first digit of the course number, e.g. "COMPSCI 2210A".
  if (opts.yearLevel) query = query.ilike("code", `% ${opts.yearLevel}%`);
  if (opts.hasReviews) query = query.gt("review_count", 0);

  const sort = opts.sort ?? "code";
  if (sort === "popular") {
    query = query
      .order("review_count", { ascending: false, nullsFirst: false })
      .order("code", { ascending: true });
  } else if (sort === "liked") {
    query = query
      .order("liked_avg", { ascending: false, nullsFirst: false })
      .order("review_count", { ascending: false, nullsFirst: false })
      .order("code", { ascending: true });
  } else {
    query = query.order("code", { ascending: true });
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);
  if (error) throw new Error(`queryCourses: ${error.message}`);
  return {
    courses: ((data ?? []) as unknown as StatsRow[]).map(toCourseWithStats),
    total: count ?? 0,
  };
}

/** Like queryCourses, but serves an empty page instead of throwing. */
export async function searchCourses(
  opts: SearchCoursesOptions,
): Promise<CoursePage> {
  return safeRead("searchCourses", { courses: [], total: 0 }, () =>
    queryCourses(opts),
  );
}

export async function listCourses(
  opts: ListCoursesOptions = {},
): Promise<CourseWithStats[]> {
  return safeRead("listCourses", [], async () => {
  const supabase = await createClient();

  // Stats are pre-aggregated by the `course_stats` view (see
  // supabase/migrations/0003_course_stats_view.sql) so we fetch one row per
  // course instead of scanning the entire reviews table on every request.
  //
  // Search/sort/filter happen in JS below, so we need the *whole* catalog in
  // hand. PostgREST caps a single response at 1000 rows, and with ~6.7k courses
  // that silently hid most of them (and broke search for anything past the
  // first page), so we page through with explicit ranges until exhausted.
  const PAGE = 1000;
  const select =
    "id, code, title, description, prereqs, antireqs, extra_info, campuses, faculty, credit_weight, review_count, liked_avg, useful_avg, difficulty_avg";
  type StatsRow = CourseWithStats & { review_count: number | null };
  const data: StatsRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data: page, error } = await supabase
      .from("course_stats")
      .select(select)
      .order("code", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) {
      throw new Error(`listCourses: ${error.message}`);
    }
    if (!page || page.length === 0) break;
    data.push(...(page as unknown as StatsRow[]));
    if (page.length < PAGE) break;
  }

  let rows: CourseWithStats[] = data.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    description: c.description,
    prereqs: c.prereqs,
    antireqs: c.antireqs,
    extra_info: c.extra_info,
    campuses: c.campuses,
    faculty: c.faculty,
    credit_weight: c.credit_weight,
    review_count: c.review_count ?? 0,
    liked_avg: c.liked_avg ?? null,
    useful_avg: c.useful_avg ?? null,
    difficulty_avg: c.difficulty_avg ?? null,
  }));

  if (opts.q) {
    // Split into terms so "data structures" and "cs 2210" both work, and
    // require every term to appear somewhere in code/title/description.
    const terms = opts.q
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (terms.length > 0) {
      rows = rows.filter((c) => {
        const haystack = `${c.code} ${c.title} ${c.description ?? ""}`.toLowerCase();
        return terms.every((t) => haystack.includes(t));
      });
    }
  }

  if (opts.yearLevel) {
    rows = rows.filter((c) => {
      const m = c.code.match(/\s(\d)/);
      return !!m && m[1] === opts.yearLevel;
    });
  }

  if (opts.hasReviews) {
    rows = rows.filter((c) => c.review_count > 0);
  }

  const sort: CourseSort = opts.sort ?? "code";
  if (sort === "code") {
    rows.sort((a, b) => a.code.localeCompare(b.code));
  } else if (sort === "popular") {
    rows.sort(
      (a, b) =>
        b.review_count - a.review_count || a.code.localeCompare(b.code),
    );
  } else if (sort === "liked") {
    rows.sort(
      (a, b) =>
        (b.liked_avg ?? -1) - (a.liked_avg ?? -1) ||
        b.review_count - a.review_count ||
        a.code.localeCompare(b.code),
    );
  }

  if (opts.limit) rows = rows.slice(0, opts.limit);

  return rows;
  });
}

export async function getCourseByCode(code: string): Promise<Course | null> {
  return safeRead("getCourseByCode", null, async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("courses")
      .select(
        "id, code, title, description, prereqs, antireqs, extra_info, campuses, faculty, credit_weight",
      )
      .eq("code", code)
      .maybeSingle();
    if (error) throw new Error(`getCourseByCode: ${error.message}`);
    return data;
  });
}

export async function countCourses(): Promise<number> {
  return safeRead("countCourses", 0, async () => {
    const supabase = await createClient();
    const { count, error } = await supabase
      .from("courses")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error(`countCourses: ${error.message}`);
    return count ?? 0;
  });
}
