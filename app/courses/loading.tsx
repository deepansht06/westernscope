import { CourseCardSkeletonGrid } from "@/components/CourseCardSkeleton";

export default function CoursesLoading() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="h-10 w-44 animate-pulse rounded bg-zinc-200" />
      <div className="mt-3 h-5 w-56 animate-pulse rounded bg-zinc-200" />

      {/* Filters row (search now lives in the header) */}
      <div className="mt-6 flex gap-3">
        <div className="h-10 w-72 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-10 w-48 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-10 w-32 animate-pulse rounded-lg bg-zinc-200" />
      </div>

      <div className="mt-6">
        <CourseCardSkeletonGrid count={8} />
      </div>
    </div>
  );
}
