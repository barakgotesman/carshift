/** Lamp colours a counter can be lit in. */
export type SegmentTone = "sun" | "paper" | "green" | "orange";

const LIT: Record<SegmentTone, string> = {
  sun: "rgb(var(--c-sun))",
  paper: "rgb(var(--c-paper))",
  green: "rgb(var(--c-green))",
  orange: "rgb(var(--c-orange))",
};

/** Segment letters lit for each digit, in the usual a-g order (a top, g middle). */
const DIGITS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abdeg",
  "3": "abcdg",
  "4": "bcfg",
  "5": "acdfg",
  "6": "acdefg",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
};

/** Digit cell size and bar thickness, in SVG units. */
const W = 20;
const H = 34;
const T = 4.4;

/**
 * Hexagonal bar between two points on one axis, with mitred 45-degree ends.
 *
 * @param x - Start x (or fixed x for a vertical bar).
 * @param y - Start y (or fixed y for a horizontal bar).
 * @param length - Bar length.
 * @param vertical - Run the bar downward instead of rightward.
 * @returns SVG polygon points.
 */
function bar(x: number, y: number, length: number, vertical: boolean): string {
  const h = T / 2;
  const pts = vertical
    ? [
        [x, y],
        [x + h, y + h],
        [x + h, y + length - h],
        [x, y + length],
        [x - h, y + length - h],
        [x - h, y + h],
      ]
    : [
        [x, y],
        [x + h, y - h],
        [x + length - h, y - h],
        [x + length, y],
        [x + length - h, y + h],
        [x + h, y + h],
      ];
  return pts.map(([px, py]) => `${px},${py}`).join(" ");
}

/** The seven bars of one digit cell, keyed by segment letter. */
const SEGMENTS: Record<string, string> = {
  a: bar(2.4, 2.2, 15.2, false),
  g: bar(2.4, 17, 15.2, false),
  d: bar(2.4, 31.8, 15.2, false),
  f: bar(2.2, 3.4, 12.2, true),
  b: bar(17.8, 3.4, 12.2, true),
  e: bar(2.2, 18.2, 12.2, true),
  c: bar(17.8, 18.2, 12.2, true),
};

/**
 * One seven-segment digit cell. Every bar is drawn; unlit ones stay as dark ghosts.
 *
 * @param props - The character to show ("" for a blank cell), its x offset and lamp tone.
 * @returns An SVG group.
 */
function DigitCell({ char, x, tone }: { char: string; x: number; tone: SegmentTone }) {
  const lit = DIGITS[char] ?? "";
  return (
    // A slight forward lean, as on real clock faces, makes the digits feel fast.
    <g transform={`translate(${x} 0) skewX(-5)`}>
      {Object.entries(SEGMENTS).map(([letter, points]) => (
        <polygon
          key={letter}
          points={points}
          fill={lit.includes(letter) ? LIT[tone] : "rgb(var(--c-paper) / 0.09)"}
        />
      ))}
    </g>
  );
}

/** Props of {@link SegmentDisplay}. */
export interface SegmentDisplayProps {
  /** Number to show; it is clamped to what the digit count can hold. */
  value: number;
  /** Number of digit cells; unused leading cells stay dark. */
  digits: number;
  tone?: SegmentTone;
  /** Digit height in px. */
  height?: number;
  className?: string;
}

/**
 * Seven-segment counter. Every cell draws all seven bars, and the unlit ones
 * stay visible as dark ghosts, so the display reads as a physical part and a
 * change is a swap of lit bars, never a slide. Decorative: the parent supplies
 * the accessible text.
 *
 * @param props - See {@link SegmentDisplayProps}.
 * @returns An inline SVG.
 */
export function SegmentDisplay({ value, digits, tone = "sun", height = 36, className }: SegmentDisplayProps) {
  const max = 10 ** digits - 1;
  const text = String(Math.max(0, Math.min(max, Math.round(value))));
  // Right-align the number; the cells to its left are blank, not zero.
  const cells = Array.from({ length: digits }, (_, i) => text[i - (digits - text.length)] ?? "");
  const gap = 5;
  const width = digits * W + (digits - 1) * gap;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      // Digits never mirror: a number reads left to right in every language.
      direction="ltr"
      viewBox={`-2 0 ${width + 4} ${H}`}
      height={height}
      width={(height * (width + 4)) / H}
      className={className}
    >
      {cells.map((char, index) => (
        <DigitCell key={index} char={char} x={index * (W + gap)} tone={tone} />
      ))}
    </svg>
  );
}

/** Props of {@link SegmentClock}. */
export interface SegmentClockProps {
  /** Elapsed time in milliseconds. Shown as M:SS up to 99:59, then held at 99:59. */
  ms: number;
  tone?: SegmentTone;
  /** Digit height in px. */
  height?: number;
  className?: string;
}

/**
 * Seven-segment clock (`MM:SS`) in the same style as {@link SegmentDisplay}.
 * Unused leading minute cells stay dark, like the move counter's leading
 * cells. The colon is steady, never blinking. Decorative: the parent supplies
 * the accessible text.
 *
 * @param props - See {@link SegmentClockProps}.
 * @returns An inline SVG.
 */
export function SegmentClock({ ms, tone = "paper", height = 36, className }: SegmentClockProps) {
  const total = Math.min(99 * 60 + 59, Math.max(0, Math.floor(ms / 1000)));
  const minutes = String(Math.floor(total / 60));
  const seconds = String(total % 60).padStart(2, "0");
  const gap = 5;
  // Cells: minute tens (blank when zero), minute units, colon gap, second tens, second units.
  const colonGap = 14;
  const x0 = 0;
  const x1 = W + gap;
  const colonX = x1 + W + (colonGap - 4.4) / 2;
  const x2 = x1 + W + colonGap;
  const x3 = x2 + W + gap;
  const width = x3 + W;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      // Digits never mirror: a time reads left to right in every language.
      direction="ltr"
      viewBox={`-2 0 ${width + 4} ${H}`}
      height={height}
      width={(height * (width + 4)) / H}
      className={className}
    >
      <DigitCell char={minutes.length > 1 ? (minutes[0] ?? "") : ""} x={x0} tone={tone} />
      <DigitCell char={minutes[minutes.length - 1] ?? "0"} x={x1} tone={tone} />
      {[11, 23].map((y) => (
        <rect key={y} x={colonX} y={y} width={4.4} height={4.4} fill={LIT[tone]} />
      ))}
      <DigitCell char={seconds[0] ?? "0"} x={x2} tone={tone} />
      <DigitCell char={seconds[1] ?? "0"} x={x3} tone={tone} />
    </svg>
  );
}
