import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-western-800 text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
          <Link href="/" className="text-xl font-bold tracking-tight">
            <span className="text-western-200">Western</span>
            <span className="text-white">Scope</span>
          </Link>
          <p className="text-xs text-western-200">
            Independent student project. Not affiliated with Western University.
          </p>
        </div>
        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-base font-medium text-western-100">
          <Link href="/about" className="hover:text-white hover:underline underline-offset-4">
            About
          </Link>
          <Link href="/contact" className="hover:text-white hover:underline underline-offset-4">
            Contact
          </Link>
          <Link href="/privacy" className="hover:text-white hover:underline underline-offset-4">
            Privacy
          </Link>
          <Link href="/credits" className="hover:text-white hover:underline underline-offset-4">
            Credits
          </Link>
          <a
            href="https://github.com/deepansht06/westernscope"
            target="_blank"
            rel="noreferrer"
            className="hover:text-white hover:underline underline-offset-4"
          >
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
