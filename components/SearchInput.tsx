"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

/**
 * Course search box, used in the homepage hero ("hero") and in the sticky
 * header on every other page ("header").
 *
 * Searches only when the user presses Enter or clicks the Search button, never
 * while typing. Results open on /courses; when already there, the other
 * filters (year, sort, reviewed) are kept.
 */
export function SearchInput({
  variant = "hero",
  placeholder = "Search courses by code or title",
}: {
  variant?: "hero" | "header";
  placeholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const onCourses = pathname === "/courses";
  const urlQ = onCourses ? (params.get("q") ?? "") : "";

  const [value, setValue] = useState(urlQ);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  // Show the current query when the URL changes elsewhere (back/forward,
  // "Clear filters", leaving /courses), but never while the user is typing.
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setValue(urlQ);
  }, [urlQ]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    const search = new URLSearchParams(onCourses ? params.toString() : "");
    if (q) search.set("q", q);
    else search.delete("q");
    const qs = search.toString();
    const url = qs ? `/courses?${qs}` : "/courses";
    inputRef.current?.blur(); // closes the keyboard on phones
    startTransition(() => {
      if (onCourses) router.replace(url);
      else router.push(url);
    });
  }

  const hero = variant === "hero";

  return (
    <form role="search" onSubmit={submit} className="relative">
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        fill="none"
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-zinc-400 ${
          hero ? "left-4 h-5 w-5" : "left-3.5 h-5 w-5"
        }`}
      >
        <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2" />
        <path d="m14 14 3.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>

      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") inputRef.current?.blur();
        }}
        placeholder={placeholder}
        aria-label="Search courses"
        className={
          hero
            ? "h-14 w-full rounded-xl border border-zinc-300 bg-white pl-12 pr-32 text-base text-zinc-900 shadow-sm placeholder:text-zinc-400 focus:border-western-600 focus:outline-none focus:ring-4 focus:ring-western-600/15"
            : "h-12 w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-11 pr-28 text-base text-zinc-900 placeholder:text-zinc-500 focus:border-western-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-western-600/20"
        }
      />

      <button
        type="submit"
        disabled={isPending}
        className={`absolute font-semibold text-white transition-colors bg-western-600 hover:bg-western-700 disabled:opacity-70 ${
          hero
            ? "bottom-2 right-2 top-2 rounded-lg px-6 text-sm"
            : "bottom-1.5 right-1.5 top-1.5 rounded-md px-4 text-sm"
        }`}
      >
        {isPending ? "Searching…" : "Search"}
      </button>
    </form>
  );
}
