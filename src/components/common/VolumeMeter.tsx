/** Props of {@link VolumeMeter}. */
export interface VolumeMeterProps {
  /** 0-100. */
  value: number;
  onChange(next: number): void;
  disabled?: boolean;
  /** Visible label; also the accessible name. */
  label: string;
}

const LAMPS = 10;

/**
 * Volume control drawn as ten lamps. A real range input is laid invisibly over
 * the lamps, so dragging, tapping, arrow keys and screen readers all work
 * natively while the picture stays custom.
 *
 * @param props - See {@link VolumeMeterProps}.
 * @returns A labelled slider.
 */
export function VolumeMeter({ value, onChange, disabled, label }: VolumeMeterProps) {
  const lit = Math.round((value / 100) * LAMPS);
  return (
    <label className="flex flex-col gap-2 font-semibold">
      <span className="flex items-baseline justify-between">
        {label}
        <span className="font-display text-sm tabular-nums text-muted">{value}%</span>
      </span>
      <span className={`relative block ${disabled ? "opacity-45" : ""}`} dir="ltr">
        <input
          type="range"
          min={0}
          max={100}
          step={10}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(Number(event.target.value))}
          className="meter-input absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
        <span aria-hidden="true" className="meter-focus well flex h-12 gap-1 p-1.5">
          {Array.from({ length: LAMPS }, (_, i) => (
            <span
              key={i}
              className="flex-1 rounded-[3px]"
              // Lamps also grow taller toward the loud end, so the level reads by shape as well as lit colour.
              style={{
                background: i < lit ? "rgb(var(--c-sun))" : "rgb(var(--c-paper) / 0.1)",
                marginTop: `${(LAMPS - 1 - i) * 2.2}px`,
              }}
            />
          ))}
        </span>
      </span>
    </label>
  );
}
