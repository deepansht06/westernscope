import Link from "next/link";
import { codeToSlug } from "@/lib/slug";
import type { CourseWithStats } from "@/lib/courses";

export function CourseCard({ course }: { course: CourseWithStats }) {
  return (
    <Link
      href={`/courses/${codeToSlug(course.code)}`}
      className="block rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-western-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-western-300 dark:hover:bg-zinc-900"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-mono text-sm font-semibold text-western-600 dark:text-western-300">
          {course.code}
        </span>
        {course.credit_weight !== null && (
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {course.credit_weight.toFixed(2)} credit
          </span>
        )}
      </div>
      <h3 className="mt-1 text-base font-medium text-zinc-900 dark:text-zinc-50">
        {course.title}
      </h3>
      {course.description && (
        <p className="mt-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
          {course.description}
        </p>
      )}
      <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
        <span>
          {course.review_count === 0
            ? "No reviews"
            : `${course.review_count} ${course.review_count === 1 ? "review" : "reviews"}`}
        </span>
        {course.liked_avg !== null && (
          <span className="rounded-full bg-western-100 px-2 py-0.5 font-medium text-western-700 dark:bg-western-950 dark:text-western-300">
            ★ {course.liked_avg.toFixed(1)} liked
          </span>
        )}
      </div>
    </Link>
  );
}
