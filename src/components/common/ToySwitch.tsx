import { useId } from "react";

/** Props of {@link ToySwitch}. */
export interface ToySwitchProps {
  checked: boolean;
  onChange(next: boolean): void;
  /** Visible label; also the accessible name. */
  label: string;
}

/**
 * Chunky on/off switch (`role="switch"`). State is shown by the knob
 * position AND an on/off glyph, never by colour alone.
 *
 * @param props - See {@link ToySwitchProps}.
 * @returns A labelled switch row.
 */
export function ToySwitch({ checked, onChange, label }: ToySwitchProps) {
  const labelId = useId();
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <span id={labelId} className="font-semibold">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        onClick={() => onChange(!checked)}
        className={`relative h-9 w-16 shrink-0 rounded-full border-2 border-ink transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
          checked ? "bg-brand" : "bg-cardboard"
        }`}
      >
        <span
          aria-hidden="true"
          // The knob uses physical positions on purpose: ON is always to the right, like a real toggle.
          className={`absolute top-0.5 grid h-7 w-7 place-items-center rounded-full border-2 border-ink bg-surface text-xs font-extrabold shadow-[0_2px_0_rgb(var(--c-ink))] transition-all ${
            checked ? "left-8" : "left-0.5"
          }`}
        >
          {checked ? "✓" : ""}
        </span>
      </button>
    </div>
  );
}
