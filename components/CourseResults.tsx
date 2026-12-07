"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CourseCard } from "./CourseCard";
import { CourseCardSkeletonGrid } from "./CourseCardSkeleton";
import {
  loadMoreCourses,
  type CourseFiltersInput,
} from "@/lib/actions/courses";
import type { CourseWithStats } from "@/lib/courses";

/**
 * Course grid with infinite scroll. The server renders the first page; the
 * next page is fetched when the user gets near the bottom. Give this a `key`
 * that changes with the filters so a new search starts fresh.
 */
export function CourseResults({
  initial,
  total,
  filters,
}: {
  initial: CourseWithStats[];
  total: number;
  filters: CourseFiltersInput;
}) {
  const [courses, setCourses] = useState(initial);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [exhausted, setExhausted] = useState(false);
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const done = exhausted || courses.length >= total;

  const loadMore = useCallback(async () => {
    if (loadingRef.current || done) return;
    loadingRef.current = true;
    setStatus("loading");
    const res = await loadMoreCourses(filters, courses.length);
    loadingRef.current = false;
    if (!res.ok) {
      setStatus("error");
      return;
    }
    if (res.courses.length === 0) setExhausted(true);
    setCourses((prev) => {
      const seen = new Set(prev.map((c) => c.id));
      return [...prev, ...res.courses.filter((c) => !seen.has(c.id))];
    });
    setStatus("idle");
  }, [courses.length, done, filters]);

  // Start loading a bit before the user actually reaches the bottom. The
  // observer is re-created after each page, so a tall screen keeps filling.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || done || status !== "idle") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, done, status]);

  return (
    <>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>

      <div ref={sentinelRef} aria-hidden className="h-px" />

      {status === "loading" && (
        <div className="mt-3">
          <CourseCardSkeletonGrid count={4} />
        </div>
      )}

      {status === "error" && (
        <div className="mt-6 text-center text-sm text-zinc-600">
          Couldn&rsquo;t load more courses.{" "}
          <button
            type="button"
            onClick={() => {
              setStatus("idle");
              void loadMore();
            }}
            className="font-semibold text-western-600 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {done && courses.length > 0 && (
        <p className="mt-8 text-center text-sm text-zinc-500">
          That&rsquo;s all {courses.length.toLocaleString()}{" "}
          {courses.length === 1 ? "course" : "courses"}.
        </p>
      )}
    </>
  );
}
