import Link from "next/link";
import { codeToSlug } from "@/lib/slug";
import type { MyReview } from "@/lib/reviews";
import { formatReviewDate } from "@/lib/dates";
import { tagLabel } from "@/lib/tags";
import { ReviewRatings } from "@/components/ReviewRatings";
import { ReviewActionsMenu } from "@/components/ReviewActionsMenu";

export function MyReviewCard({ review }: { review: MyReview }) {
  const slug = codeToSlug(review.course.code);
  return (
    <li className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold text-western-600 dark:text-western-300">
            {review.course.code}
          </p>
          <Link
            href={`/courses/${slug}`}
            className="text-base font-semibold text-zinc-900 hover:underline dark:text-zinc-50"
          >
            {review.course.title}
          </Link>
          <time
            className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400"
            dateTime={review.created_at}
          >
            {formatReviewDate(review.created_at)}
          </time>
        </div>
        <div className="shrink-0">
          <ReviewActionsMenu
            courseId={review.course_id}
            courseSlug={slug}
            courseCode={review.course.code}
            editHref={`/courses/${slug}?edit=1#your-review`}
          />
        </div>
      </div>

      <div className="mt-2">
        <ReviewRatings
          liked={review.liked}
          useful={review.useful}
          difficulty={review.difficulty}
        />
      </div>

      {review.text && (
        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-zinc-800 dark:text-zinc-200">
          {review.text}
        </p>
      )}

      {review.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {review.tags.map((t) => (
            <span
              key={t}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {tagLabel(t)}
            </span>
          ))}
        </div>
      )}
    </li>
  );
}
