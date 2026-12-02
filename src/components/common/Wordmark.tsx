/**
 * "CarShift" wordmark: a small blue plate carrying the escape-car pictogram,
 * then the name in wide, heavy caps. Always left-to-right, even inside the
 * Hebrew UI.
 *
 * @param props - Optional text size class.
 * @returns An inline wordmark.
 */
export function Wordmark({ className = "text-xl" }: { className?: string }) {
  return (
    <span dir="ltr" className={`inline-flex items-center gap-2.5 font-display font-black uppercase tracking-wide ${className}`}>
      <svg aria-hidden="true" focusable="false" width="2.1em" height="1.5em" viewBox="0 0 42 30">
        <rect width="42" height="30" rx="7" fill="rgb(var(--c-blue))" />
        <rect x="1" y="1" width="40" height="28" rx="6" fill="none" stroke="rgb(255 255 255 / 0.28)" strokeWidth="1.2" />
        <rect x="5" y="9" width="21" height="12" rx="4" fill="rgb(var(--c-orange))" />
        <rect x="9" y="11.5" width="6.5" height="7" rx="1.4" fill="#e9f2ff" />
        <polygon points="29,8 38,15 29,22" fill="#f3f0e6" />
      </svg>
      <span style={{ fontStretch: "125%" }}>CarShift</span>
    </span>
  );
}
