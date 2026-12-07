"use client";

import { usePathname } from "next/navigation";

/**
 * The <header> element, styled per page:
 * - Homepage: transparent and NOT fixed. It sits on the hero's background and
 *   scrolls away with the page. (The hero pulls itself up behind it; see
 *   app/page.tsx.)
 * - Every other page: fixed to the top, white, with the purple bar underneath.
 */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const isHome = usePathname() === "/";
  return (
    <header
      className={
        isHome
          ? "relative z-20"
          : "sticky top-0 z-50 border-b-[6px] border-western-600 bg-white/95 backdrop-blur"
      }
    >
      {children}
    </header>
  );
}
