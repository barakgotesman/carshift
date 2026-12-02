import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon, type IconName } from "./Icon";

/** Visual flavours of the chunky "toy" button. */
export type ToyVariant = "primary" | "accent" | "secondary" | "quiet";
/** Sizes: `tile` is a tall icon-over-label button for control trays. */
export type ToySize = "md" | "lg" | "tile";

const BASE =
  "inline-flex select-none items-center justify-center gap-2 border-2 border-ink font-display font-extrabold leading-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

const VARIANTS: Record<ToyVariant, string> = {
  primary: "toy-press bg-brand text-brand-ink",
  accent: "toy-press bg-escape text-ink",
  secondary: "toy-press bg-surface text-ink",
  quiet: "border-transparent bg-transparent text-ink underline-offset-4 hover:underline",
};

const SIZES: Record<ToySize, string> = {
  md: "min-h-12 rounded-toy px-5 text-base",
  lg: "min-h-14 rounded-toy px-6 text-xl",
  tile: "min-h-14 min-w-12 flex-1 flex-col gap-0.5 rounded-toy px-2 py-1.5 text-xs",
};

/** Props shared by the button and link forms. */
interface ToyCommon {
  variant?: ToyVariant;
  size?: ToySize;
  icon?: IconName;
  /** Marks a toggle-style button as the current choice. */
  pressed?: boolean;
  className?: string;
  children: ReactNode;
}

/** Renders a router link when `to` is given, otherwise a `<button>`. */
export type ToyButtonProps = ToyCommon &
  (
    | ({ to?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ToyCommon>)
    | { to: string; autoFocus?: boolean }
  );

/**
 * Chunky, tactile button with a bottom edge that collapses when pressed.
 * Touch target is at least 48px tall. Use `pressed` for toggle buttons.
 *
 * @param props - See {@link ToyButtonProps}.
 * @returns A button or link element.
 */
export function ToyButton(props: ToyButtonProps) {
  const { variant = "secondary", size = "md", icon, pressed, className = "", children } = props;
  const classes = [
    BASE,
    VARIANTS[variant],
    SIZES[size],
    // A pressed toggle looks "sunk" and brand coloured, not just recoloured.
    pressed ? "!bg-brand !text-brand-ink translate-y-1 !shadow-none" : "",
    className,
  ].join(" ");
  const content = (
    <>
      {icon ? <Icon name={icon} /> : null}
      <span>{children}</span>
    </>
  );

  if (props.to !== undefined) {
    return (
      <Link to={props.to} autoFocus={props.autoFocus} className={classes}>
        {content}
      </Link>
    );
  }
  const {
    variant: _v,
    size: _s,
    icon: _i,
    pressed: _p,
    className: _c,
    children: _ch,
    to: _to,
    ...rest
  } = props;
  void [_v, _s, _i, _p, _c, _ch, _to];
  return (
    <button type="button" aria-pressed={pressed} {...rest} className={classes}>
      {content}
    </button>
  );
}
