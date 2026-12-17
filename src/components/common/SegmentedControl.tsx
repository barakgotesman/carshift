import { useId } from "react";

/** One choice of a {@link SegmentedControl}. */
export interface Segment<T extends string | number> {
  value: T;
  label: string;
}

/** Props of {@link SegmentedControl}. */
export interface SegmentedControlProps<T extends string | number> {
  /** Name of the whole group, shown above it and read by screen readers. */
  label: string;
  options: readonly Segment<T>[];
  value: T;
  onChange(value: T): void;
  disabled?: boolean;
}

/**
 * A row of equal choices in one recessed strip, where the chosen one is lit. It is built from native
 * radio buttons, so the arrow keys, focus and screen readers work without any extra code. A single row keeps
 * a short list of options (five difficulties, three counts) from wrapping and leaving one alone.
 *
 * @param props - See {@link SegmentedControlProps}.
 * @returns A radio group.
 */
export function SegmentedControl<T extends string | number>({ label, options, value, onChange, disabled }: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-bold">{label}</legend>
      <div className="well grid gap-1 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((option) => (
          <label key={String(option.value)} className="relative block cursor-pointer">
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {/* The lit segment is a shape change (filled) as well as a colour change. */}
            <span className="grid min-h-12 place-items-center rounded-lg px-1 text-center text-sm font-bold leading-tight text-paper transition-colors peer-checked:bg-sun peer-checked:font-black peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
