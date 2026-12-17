import type { ReactNode } from "react";
import { useI18n } from "../../hooks/useI18n";
import { Icon } from "./Icon";

/** Props of {@link CountStepper}. */
export interface CountStepperProps {
  /** Name of the thing counted ("Rocks"); it names the group and the two keys. */
  label: string;
  /** A small picture of the thing, drawn before its name. */
  picture: ReactNode;
  value: number;
  min: number;
  max: number;
  onChange(value: number): void;
  disabled?: boolean;
}

/**
 * A small "how many" control: a picture and a name, then minus, the number and plus. Easier on a phone
 * than a row of number keys, and the picture says what is being counted without reading.
 *
 * @param props - See {@link CountStepperProps}.
 * @returns A group with two keys and the current number.
 */
export function CountStepper({ label, picture, value, min, max, onChange, disabled }: CountStepperProps) {
  const { t } = useI18n();
  const key = "grid h-12 w-12 place-items-center rounded-lg bg-paper/10 text-paper hover:bg-paper/20 disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1";
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <span aria-hidden="true" className="grid h-12 w-14 shrink-0 place-items-center">
        {picture}
      </span>
      <span className="min-w-0 flex-1 text-sm font-bold">{label}</span>
      <div className="well flex items-center gap-1 p-1">
        <button
          type="button"
          className={key}
          disabled={disabled || value <= min}
          aria-label={t("gen.fewer", { thing: label })}
          onClick={() => onChange(value - 1)}
        >
          <Icon name="minus" size={20} />
        </button>
        {/* The number is read out when it changes, so a screen reader hears the result of each press. */}
        <output aria-live="polite" className="w-8 text-center font-display text-xl font-black tabular-nums">
          {value}
        </output>
        <button
          type="button"
          className={key}
          disabled={disabled || value >= max}
          aria-label={t("gen.more", { thing: label })}
          onClick={() => onChange(value + 1)}
        >
          <Icon name="plus" size={20} />
        </button>
      </div>
    </div>
  );
}
