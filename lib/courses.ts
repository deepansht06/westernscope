import { unstable_cache } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { safeRead } from "@/lib/db-safe";
import { subjectForAbbreviation, subjectForCode } from "@/lib/subjects";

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
    // "se3310" -> "se 3310", so a compact code still finds its parts.
    .replace(/(\p{L})(\p{N})/gu, "$1 $2")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
}

/**
 * A course-code search: "se3310", "CS 1027", "compsci1027a", "1027A/B" with a
 * subject, or a spelled-out one ("computer science 1027").
 */
const CODE_QUERY = /^(\p{L}+(?:\s+\p{L}+)?)\s*(\d{3,4})([a-z])?(?:\/[a-z])?$/u;

/**
 * The LIKE prefixes to try for a code search, best first. Stored codes look
 * like "SE 3310A" or "COMPSCI 1027A/B". Anchored at the start so "se 3310"
 * does not also match "MSE 3310A". The last one drops the term letter, so
 * "cs 1027b" still finds COMPSCI 1027A/B.
 */
function codePrefixes(q: string | undefined): string[] {
  const m = q?.trim().toLowerCase().match(CODE_QUERY);
  if (!m) return [];
  const base = `${subjectForCode(m[1])} ${m[2]}`;
  return m[3] ? [`${base}${m[3]}`, base] : [base];
}

/**
 * One page of courses matching the filters, plus the total number of matches.
 * A course code ("se3310", "cs 1027") matches the start of the code; anything
 * else needs every term to appear in the code, title or description, so "data
 * structures" works too, and "cs" means COMPSCI courses. Throws on database
 * errors.
 */
export async function queryCourses(
  opts: SearchCoursesOptions,
): Promise<CoursePage> {
  for (const prefix of codePrefixes(opts.q)) {
    const page = await runCourseQuery(opts, { prefix });
    if (page.total > 0) return page;
  }
  // "software 3310" is code-shaped but no subject is called that: fall back
  // to the term search, which finds it by title.
  const terms = searchTerms(opts.q);
  if (terms.some(subjectForAbbreviation)) {
    const page = await runCourseQuery(opts, { terms, abbreviations: true });
    if (page.total > 0) return page;
  }
  return runCourseQuery(opts, { terms });
}

type CourseMatch =
  | { prefix: string }
  | { terms: string[]; abbreviations?: boolean };

async function runCourseQuery(
  opts: SearchCoursesOptions,
  match: CourseMatch,
): Promise<CoursePage> {
  const supabase = await createClient();
  const offset = Math.max(0, Math.floor(opts.offset ?? 0));
  const limit = Math.min(100, Math.max(1, Math.floor(opts.limit ?? COURSES_PAGE_SIZE)));

  let query = supabase
    .from("course_stats")
    .select(STATS_SELECT, { count: "exact" });

  if ("prefix" in match) {
    // Only letters, digits and spaces can reach here (see CODE_QUERY).
    query = query.ilike("code", `${match.prefix}%`);
  } else {
    for (const term of match.terms) {
      const subject = match.abbreviations ? subjectForAbbreviation(term) : null;
      if (subject) {
        query = query.ilike("code", `${subject} %`);
        continue;
      }
      const v = `"%${term}%"`;
      query = query.or(`code.ilike.${v},title.ilike.${v},description.ilike.${v}`);
    }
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

/**
 * Every course code, for the sitemap. Uses the cookie-less public client so
 * the sitemap can be built once and cached, and fetches only the code column
 * (about 200 KB for the whole catalog, versus ~5 MB with descriptions).
 * Throws on error so the caller can decide what to serve.
 */
export async function listCourseCodes(): Promise<string[]> {
  const supabase = createPublicClient();
  // PostgREST returns at most 1000 rows per request, so page through.
  const PAGE = 1000;
  const codes: string[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("courses")
      .select("code")
      .order("code", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`listCourseCodes: ${error.message}`);
    if (!data || data.length === 0) break;
    for (const row of data) codes.push(row.code);
    if (data.length < PAGE) break;
  }
  return codes;
}

const COURSE_SELECT =
  "id, code, title, description, prereqs, antireqs, extra_info, campuses, faculty, credit_weight";

/**
 * The course with this code. "COMPSCI 1027A" also finds "COMPSCI 1027A/B"
 * (they used to be two listings), so check `course.code` and redirect if it
 * differs.
 */
export async function getCourseByCode(code: string): Promise<Course | null> {
  return safeRead("getCourseByCode", null, async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("courses")
      .select(COURSE_SELECT)
      .eq("code", code)
      .maybeSingle();
    if (error) throw new Error(`getCourseByCode: ${error.message}`);
    if (data) return data;

    if (!/^[A-Z]+ \d{4}[A-Z]$/.test(code)) return null;
    const combined = await supabase
      .from("courses")
      .select(COURSE_SELECT)
      .like("code", `${code}/%`)
      .limit(1)
      .maybeSingle();
    if (combined.error) {
      throw new Error(`getCourseByCode: ${combined.error.message}`);
    }
    return combined.data;
  });
}

// The homepage totals are the same for everyone, so visits share one cached
// copy instead of each running a count. Errors throw and are never cached.
const cachedCourseCount = unstable_cache(
  async () => {
    const { count, error } = await createPublicClient()
      .from("courses")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error(`countCourses: ${error.message}`);
    return count ?? 0;
  },
  ["course-count"],
  { revalidate: 3600 },
);

export async function countCourses(): Promise<number> {
  return safeRead("countCourses", 0, cachedCourseCount);
}
