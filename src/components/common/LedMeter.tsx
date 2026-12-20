/** Props of {@link LedMeter}. */
export interface LedMeterProps {
  value: number;
  max: number;
  /** Text shown next to the lamps and used as the meter's accessible name. */
  label: string;
  /** Number of lamps (the fill is rounded to whole lamps). */
  lamps?: number;
  /** Optional small caption at the end of the label line (for example where the meter leads). */
  hint?: string;
}

/**
 * Progress meter drawn as a row of square lamps. The numeric label is always
 * visible, so progress is never communicated by the lit colour alone.
 *
 * @param props - See {@link LedMeterProps}.
 * @returns A progressbar element with a text label.
 */
export function LedMeter({ value, max, label, lamps = 20, hint }: LedMeterProps) {
  const lit = max > 0 ? Math.round((Math.min(value, max) / max) * lamps) : 0;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold">{label}</p>
        {hint ? <span className="text-xs font-bold uppercase tracking-wider text-muted">{hint}</span> : null}
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        // Lamps always fill left to right, like a gauge, in both languages.
        dir="ltr"
        className="well flex gap-[3px] p-1.5"
      >
        {Array.from({ length: lamps }, (_, i) => (
          <span
            key={i}
            className="h-3.5 flex-1 rounded-[2px]"
            style={{ background: i < lit ? "rgb(var(--c-sun))" : "rgb(var(--c-paper) / 0.1)" }}
          />
        ))}
      </div>
    </div>
  );
}
