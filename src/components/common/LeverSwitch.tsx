import { useId } from "react";

/** Props of {@link LeverSwitch}. */
export interface LeverSwitchProps {
  checked: boolean;
  onChange(next: boolean): void;
  /** Visible label; also the accessible name. */
  label: string;
}

/**
 * Panel toggle (`role="switch"`) drawn as a square slot with a sliding cap.
 * State is shown by the cap position, a lamp square and an I / O mark on the
 * cap, never by colour alone.
 *
 * @param props - See {@link LeverSwitchProps}.
 * @returns A labelled switch row.
 */
export function LeverSwitch({ checked, onChange, label }: LeverSwitchProps) {
  const labelId = useId();
  return (
    <div className="flex min-h-12 items-center justify-between gap-4">
      <span id={labelId} className="font-semibold">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        onClick={() => onChange(!checked)}
        className="well relative h-11 w-[4.5rem] shrink-0 rounded-xl p-1"
      >
        {/* The cap uses physical positions on purpose: ON is always at the right, like a real panel switch. */}
        <span
          aria-hidden="true"
          className={`key-face absolute top-1 grid h-9 w-9 place-items-center rounded-lg font-display text-base font-black transition-[left] duration-150 ease-out ${
            checked ? "plate-sun left-[calc(100%-2.5rem)]" : "plate-night left-1"
          }`}
          // The off cap is a pale steel grey; the on cap is the sun-yellow lamp colour.
          style={
            checked
              ? undefined
              : ({ "--p-hi": "150 158 186", "--p": "120 128 160", "--p-lo": "86 94 124", "--p-ink": "12 17 36" } as React.CSSProperties)
          }
        >
          {checked ? "I" : "O"}
        </span>
      </button>
    </div>
  );
}
