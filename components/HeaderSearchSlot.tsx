"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { SearchInput } from "./SearchInput";

/**
 * Where the header search goes. The homepage has its own big search in the
 * hero, so the header leaves this slot empty there; every other page gets the
 * fixed header search.
 */
export function HeaderSearchSlot() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    // useSearchParams (inside SearchInput) needs a Suspense boundary in the
    // root layout.
    <Suspense fallback={<div className="h-12 rounded-lg bg-zinc-100" />}>
      {/* Short placeholder so it isn't cut off on phones. */}
      <SearchInput variant="header" placeholder="Course code or title" />
    </Suspense>
  );
}
