import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon, type IconName } from "./Icon";

/** Enamel colours a push-key can be made in. */
export type KeyTone = "orange" | "blue" | "paper" | "night" | "sun" | "green";
/** `sm` is a compact text key (filter chips); `tile` is an icon over a label (control deck); `icon` shows only the pictogram. */
export type KeySize = "sm" | "md" | "lg" | "tile" | "icon";

const TONES: Record<KeyTone, string> = {
  orange: "plate-orange",
  blue: "plate-blue",
  paper: "plate-paper",
  night: "plate-night",
  sun: "plate-sun",
  green: "plate-green",
};

const SIZES: Record<KeySize, string> = {
  sm: "min-h-12 px-3 text-sm",
  md: "min-h-14 px-4 text-base",
  lg: "min-h-16 px-7 text-2xl",
  tile: "min-h-[3.75rem] min-w-[2.75rem] flex-1 flex-col gap-1 px-0.5 py-1.5 text-[0.7rem] tall:min-h-[4.5rem] tall:text-xs",
  icon: "min-h-12 min-w-12 px-0",
};

/** Props shared by the button and link forms. */
interface KeyCommon {
  tone?: KeyTone;
  size?: KeySize;
  icon?: IconName;
  /** Marks a toggle as the current choice (sinks the cap and lights a lamp). */
  pressed?: boolean;
  /** Accessible name, required for the icon-only size. */
  label?: string;
  className?: string;
  children?: ReactNode;
}

/** Renders a router link when `to` is given, otherwise a `<button>`. */
export type PlateKeyProps = KeyCommon &
  (
    | ({ to?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof KeyCommon>)
    | { to: string; autoFocus?: boolean; onClick?: MouseEventHandler<HTMLAnchorElement> }
  );

/**
 * Tactile push-key: an enamel cap in a recessed well that sinks when pressed.
 * Every size has a touch target of at least 48px. Use `pressed` for toggles.
 *
 * @param props - See {@link PlateKeyProps}.
 * @returns A button or link element.
 */
export function PlateKey(props: PlateKeyProps) {
  const { tone = "paper", size = "md", icon, pressed, label, className = "", children } = props;
  // Short labels (tiles, big actions) are wide caps; sentence-length labels stay readable.
  const plain = size === "md" || size === "sm";
  const caps = plain ? "normal-case" : size === "tile" ? "uppercase tracking-normal" : "uppercase tracking-wide";
  const stretch = plain ? "100%" : "112%";
  const grow = size === "tile" ? "flex-1 min-w-0" : "";
  const wellClass = `key ${TONES[tone]} ${grow} font-display font-black leading-tight ${caps} ${className}`;
  const faceClass = `key-face ${SIZES[size]}`;
  const face = (
    <span className={faceClass} style={{ fontStretch: stretch }}>
      {icon ? <Icon name={icon} size={size === "lg" ? 28 : 24} /> : null}
      {children ? <span>{children}</span> : null}
    </span>
  );

  if (props.to !== undefined) {
    return (
      <Link to={props.to} autoFocus={props.autoFocus} onClick={props.onClick} aria-label={label} className={wellClass}>
        {face}
      </Link>
    );
  }
  const {
    tone: _t,
    size: _s,
    icon: _i,
    pressed: _p,
    label: _l,
    className: _c,
    children: _ch,
    to: _to,
    ...rest
  } = props;
  void [_t, _s, _i, _p, _l, _c, _ch, _to];
  return (
    <button type="button" aria-pressed={pressed} aria-label={label} {...rest} className={wellClass}>
      {face}
    </button>
  );
}
