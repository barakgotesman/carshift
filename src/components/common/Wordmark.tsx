/**
 * "CarShift" wordmark: a tiny toy-car glyph plus the name in Baloo 2.
 * Always left-to-right, even inside the Hebrew UI.
 *
 * @param props - Optional size class for the text.
 * @returns An inline wordmark.
 */
export function Wordmark({ className = "text-2xl" }: { className?: string }) {
  return (
    <span dir="ltr" className={`inline-flex items-center gap-2 font-display font-extrabold ${className}`}>
      <svg aria-hidden="true" width="1.5em" height="1em" viewBox="0 0 36 24" focusable="false">
        <rect x="2" y="5" width="26" height="15" rx="6" fill="rgb(var(--c-escape))" stroke="rgb(var(--c-ink))" strokeWidth="2.5" />
        <rect x="8" y="9" width="9" height="7" rx="2" fill="#cfe8f2" stroke="rgb(var(--c-ink))" strokeWidth="1.8" />
        <rect x="19" y="9" width="2" height="7" rx="1" fill="#fff5e0" />
        <path d="M30 8l5 4-5 4" fill="none" stroke="rgb(var(--c-ink))" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>CarShift</span>
    </span>
  );
}
