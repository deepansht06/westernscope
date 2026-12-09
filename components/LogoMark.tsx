/**
 * The WesternScope mark: a scope crosshair on a Western purple tile.
 * Same drawing as app/icon.svg and docs/brand/logo.svg; change all together.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      <rect width="64" height="64" rx="14" fill="#4f2683" />
      <circle cx="32" cy="32" r="17" fill="none" stroke="#fff" strokeWidth="5" />
      <g stroke="#fff" strokeWidth="5" strokeLinecap="round">
        <line x1="32" y1="8" x2="32" y2="19" />
        <line x1="32" y1="45" x2="32" y2="56" />
        <line x1="8" y1="32" x2="19" y2="32" />
        <line x1="45" y1="32" x2="56" y2="32" />
      </g>
      <circle cx="32" cy="32" r="4.5" fill="#fff" />
    </svg>
  );
}
