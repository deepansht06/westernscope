"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import type { CourseSort, YearLevel } from "@/lib/courses";

const YEAR_OPTIONS: { value: "" | YearLevel; label: string }[] = [
  { value: "", label: "All" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
];

const SORT_OPTIONS: { value: CourseSort; label: string }[] = [
  { value: "code", label: "Course code" },
  { value: "popular", label: "Most reviewed" },
  { value: "liked", label: "Highest rated" },
];

export function CourseFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentYear = (params.get("year") as YearLevel | null) ?? "";
  const currentSort = (params.get("sort") as CourseSort | null) ?? "code";
  const hasReviews = params.get("reviewed") === "1";

  function update(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    startTransition(() => {
      router.replace(qs ? `/courses?${qs}` : "/courses");
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-base">
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Year
        </span>
        <div className="flex flex-wrap gap-1.5">
          {YEAR_OPTIONS.map((opt) => {
            const active = currentYear === opt.value;
            return (
              <button
                key={opt.value || "all"}
                type="button"
                onClick={() => update("year", opt.value || null)}
                className={
                  active
                    ? "min-w-11 rounded-lg border border-western-600 bg-western-600 px-3.5 py-2 text-sm font-semibold text-white"
                    : "min-w-11 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 hover:border-western-600 hover:text-western-700"
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex items-center gap-3">
        <span className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Sort
        </span>
        <select
          value={currentSort}
          onChange={(e) => update("sort", e.target.value === "code" ? null : e.target.value)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 focus:border-western-600 focus:outline-none focus:ring-2 focus:ring-western-600/20"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={hasReviews}
          onChange={(e) => update("reviewed", e.target.checked ? "1" : null)}
          className="h-5 w-5 cursor-pointer rounded border-zinc-300 accent-western-600"
        />
        <span className="text-zinc-700">Has reviews</span>
      </label>

      {isPending && (
        <span className="text-sm text-zinc-400">Updating…</span>
      )}
    </div>
  );
}
