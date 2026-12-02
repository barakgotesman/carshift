/** Props of {@link ProgressTrack}. */
export interface ProgressTrackProps {
  value: number;
  max: number;
  /** Text shown next to the bar and used as its accessible name. */
  label: string;
}

/**
 * Chunky progress bar. The numeric label is always visible, so progress is
 * not communicated by the fill colour alone.
 *
 * @param props - See {@link ProgressTrackProps}.
 * @returns A progressbar element with a text label.
 */
export function ProgressTrack({ value, max, label }: ProgressTrackProps) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-semibold">{label}</p>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        // Physical left-to-right fill keeps the bar reading like a track in both languages.
        dir="ltr"
        className="h-5 overflow-hidden rounded-full border-2 border-ink bg-cardboard"
      >
        <div className="h-full rounded-full bg-escape" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
