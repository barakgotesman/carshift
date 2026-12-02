/** One toy car drawn in SVG units: outline, body, glass window and tail light. */
function ToyCar(props: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  stripes?: boolean;
  /** Horizontal drift distance (px) and duration (s) for the idle shuffle. */
  slide?: { dist: number; dur: number };
}) {
  const { x, y, w, h, color, stripes, slide } = props;
  return (
    <g
      className={slide ? "hero-slide" : undefined}
      style={
        slide
          ? ({ "--dist": `${slide.dist}px`, "--dur": `${slide.dur}s`, transformBox: "fill-box" } as React.CSSProperties)
          : undefined
      }
    >
      <rect x={x - 1} y={y - 1} width={w + 2} height={h + 2} rx="12" fill="#2b2118" />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx="10" fill={color} />
      <rect x={x + w * 0.3} y={y + 8} width={w * 0.34} height={h - 16} rx="6" fill="#cfe8f2" stroke="#2b2118" strokeWidth="2.5" />
      <rect x={x + w * 0.38} y={y + 12} width={w * 0.18} height={h - 24} rx="4" fill={color} opacity="0.85" />
      {stripes ? (
        <>
          <rect x={x + 8} y={y + h * 0.28} width={w - 16} height="3.5" rx="2" fill="#fff5e0" />
          <rect x={x + 8} y={y + h * 0.66} width={w - 16} height="3.5" rx="2" fill="#fff5e0" />
        </>
      ) : null}
      <rect x={x + w - 8} y={y + 7} width="4" height="7" rx="2" fill="#fff5e0" />
      <rect x={x + w - 8} y={y + h - 14} width="4" height="7" rx="2" fill="#fff5e0" />
    </g>
  );
}

/**
 * Decorative mini board for the home screen: a felt mat in a wooden frame
 * with a few toy cars that gently shuffle (CSS only; frozen under reduced
 * motion by the global rule). Purely decorative, so hidden from assistive tech.
 *
 * @returns An inline SVG illustration.
 */
export function HeroDiorama() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 360 230"
      className="mx-auto w-full max-w-md"
    >
      {/* wooden frame + felt */}
      <rect x="6" y="10" width="316" height="214" rx="26" fill="#2b2118" />
      <rect x="10" y="12" width="308" height="206" rx="24" fill="#c99b5e" />
      <rect x="24" y="26" width="280" height="178" rx="16" fill="#3e7d5c" />
      {/* exit road */}
      <rect x="296" y="96" width="60" height="44" rx="6" fill="#3a3530" />
      <path d="M312 106l10 12-10 12M328 106l10 12-10 12" fill="none" stroke="#fff5e0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {/* felt cells */}
      {Array.from({ length: 6 * 4 }, (_, i) => {
        const col = i % 6;
        const row = Math.floor(i / 6);
        return (
          <rect
            key={i}
            x={32 + col * 45}
            y={34 + row * 42}
            width="41"
            height="38"
            rx="7"
            fill={(row + col) % 2 === 0 ? "#4a916b" : "#468a66"}
          />
        );
      })}
      {/* cars: tomato escape car, blockers */}
      <ToyCar x={34} y={98} w={84} h={36} color="#e8452c" stripes slide={{ dist: 20, dur: 5 }} />
      <ToyCar x={172} y={38} w={34} h={84} color="#4a9fe0" />
      <ToyCar x={214} y={130} w={84} h={36} color="#f2b632" slide={{ dist: -22, dur: 6.5 }} />
      <ToyCar x={36} y={168} w={84} h={30} color="#8a6fd1" slide={{ dist: 26, dur: 7 }} />
    </svg>
  );
}
