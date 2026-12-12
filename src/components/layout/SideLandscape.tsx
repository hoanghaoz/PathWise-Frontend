import { useId } from "react";

import type { Theme } from "../../shared/theme";

/** A pine: three stacked triangles and a short trunk, base at (x, base). */
const pine = (x: number, base: number, h: number): string => {
  const w = h * 0.42;
  const tiers = [0, 0.3, 0.56]
    .map((k, i) => {
      const top = base - h + h * k;
      const half = w * (0.55 + i * 0.25);
      const bottom = top + h * 0.48;
      return `M${x} ${top}L${x + half} ${bottom}H${x - half}Z`;
    })
    .join("");
  return `${tiers}M${x - 1.2} ${base - h * 0.1}h2.4v${h * 0.1 + 2}h-2.4z`;
};

type Trees = [x: number, base: number, h: number][];

const FAR: Trees = [
  [92, 176, 20],
  [104, 180, 15],
  [118, 174, 18],
  [196, 150, 19],
  [210, 156, 15],
  [226, 154, 21],
];
const MID: Trees = [
  [34, 214, 26],
  [50, 210, 22],
  [64, 214, 17],
  [238, 214, 24],
  [254, 210, 30],
  [272, 206, 22],
];
const NEAR: Trees = [
  [16, 262, 62],
  [40, 270, 46],
  [0, 276, 40],
  [272, 252, 70],
  [292, 262, 52],
  [252, 272, 40],
];
const FRONT: Trees = [
  [64, 282, 30],
  [230, 286, 28],
];

const forest = (trees: Trees) => trees.map((t) => pine(...t)).join("");

// Sun and moon sit behind the far ridge.
const SKY_X = 214;
const SKY_Y = 80;

/** Long and short rays around the sun, as line segments from its centre. */
const RAYS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i * Math.PI * 2) / 16;
  const near = 22;
  const far = i % 2 === 0 ? 40 : 32;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return `M${(c * near).toFixed(2)} ${(s * near).toFixed(2)}L${(c * far).toFixed(2)} ${(s * far).toFixed(2)}`;
}).join("");

const STARS: [number, number, number][] = [
  [30, 22, 1.4],
  [64, 46, 1],
  [104, 18, 1.2],
  [150, 40, 1],
  [172, 14, 1.5],
  [262, 30, 1.2],
  [284, 62, 1],
  [248, 8, 1],
  [12, 70, 1],
  [126, 66, 0.9],
];

/**
 * Misty hills, pines and a winding path at the foot of the sidebar: the
 * "path" of PathWise. The sun is a button: it rises in the day and sets into
 * the moon at night (the whole app follows). Colours come from the --ls-*
 * variables in dashboard.css, so the same drawing serves both themes.
 */
const SideLandscape = ({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) => {
  const id = useId();
  const sky = `${id}-sky`;
  const fog = `${id}-fog`;
  const road = `${id}-road`;
  const glow = `${id}-glow`;
  const moonGlow = `${id}-mglow`;
  const bite = `${id}-bite`;
  const night = theme === "dark";

  return (
    <svg
      className="dsh-land"
      data-theme={theme}
      viewBox="0 0 300 300"
      preserveAspectRatio="xMidYMax slice"
      focusable="false"
    >
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="ls-sky0" />
          <stop offset=".45" className="ls-sky1" />
          <stop offset="1" className="ls-sky2" />
        </linearGradient>
        <linearGradient id={fog} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="ls-fog0" />
          <stop offset=".5" className="ls-fog1" />
          <stop offset="1" className="ls-fog0" />
        </linearGradient>
        <linearGradient id={road} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="ls-road0" />
          <stop offset="1" className="ls-road1" />
        </linearGradient>
        <radialGradient id={glow}>
          <stop offset="0" className="ls-glow-in" />
          <stop offset=".45" className="ls-glow-mid" />
          <stop offset="1" className="ls-glow-out" />
        </radialGradient>
        <radialGradient id={moonGlow}>
          <stop offset="0" className="ls-mglow-in" />
          <stop offset="1" className="ls-mglow-out" />
        </radialGradient>
        {/* The crescent: a disc with a bite taken out of it. */}
        <mask id={bite}>
          <rect x="-40" y="-40" width="80" height="80" fill="#fff" />
          <circle cx="7" cy="-4" r="12" fill="#000" />
        </mask>
      </defs>

      <rect width="300" height="300" fill={`url(#${sky})`} />

      <g className="ls-stars" aria-hidden="true">
        {STARS.map(([x, y, r], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            style={{ animationDelay: `${(i % 5) * 0.7}s` }}
          />
        ))}
      </g>

      {/* Sun and moon: the one that is not shown sinks out of sight. */}
      <g
        className="ls-body"
        transform={`translate(${SKY_X} ${SKY_Y})`}
        role="button"
        tabIndex={0}
        aria-pressed={night}
        aria-label={
          night ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"
        }
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        <title>{night ? "Bật chế độ sáng" : "Bật chế độ tối"}</title>
        <circle className="ls-hit" r="46" />
        <g className="ls-sun">
          <circle className="ls-sun-glow" r="64" fill={`url(#${glow})`} />
          <g className="ls-rays">
            <path className="ls-ray" d={RAYS} />
          </g>
          <circle className="ls-sun-halo" r="19" />
          <circle className="ls-sun-core" r="14" />
        </g>
        <g className="ls-moon">
          <circle className="ls-moon-glow" r="38" fill={`url(#${moonGlow})`} />
          <g mask={`url(#${bite})`}>
            <circle className="ls-moon-disc" r="15" />
          </g>
        </g>
      </g>

      <path
        className="ls-h1"
        d="M0 150C18 138 30 116 50 110C66 105 76 122 92 118C110 112 122 78 142 74C160 71 172 102 190 106C206 110 216 92 232 88C252 84 270 108 300 114V300H0Z"
      />
      <rect y="104" width="300" height="56" fill={`url(#${fog})`} />
      <path
        className="ls-h2"
        d="M0 182C26 166 48 140 76 140C98 140 110 164 134 160C160 155 178 126 206 128C234 130 254 156 300 150V300H0Z"
      />
      <path className="ls-t-far" d={forest(FAR)} />
      <rect
        y="138"
        width="300"
        height="50"
        fill={`url(#${fog})`}
        opacity=".8"
      />
      <path
        className="ls-h3"
        d="M0 214C36 200 70 192 112 200C150 208 172 228 212 224C250 220 272 204 300 202V300H0Z"
      />
      <path className="ls-t-mid" d={forest(MID)} />
      <path
        className="ls-h4"
        d="M0 252C48 238 92 240 132 252C174 264 230 250 300 242V300H0Z"
      />
      <path
        fill={`url(#${road})`}
        d="M104 300C128 282 176 270 178 252C180 238 150 236 154 224C158 214 182 210 196 205L201 206C190 212 172 218 172 226C172 236 200 240 198 256C196 276 160 288 172 300Z"
      />
      <path className="ls-t-near" d={forest(NEAR)} />
      <path className="ls-t-front" d={forest(FRONT)} />
      <path className="ls-floor" d="M0 294C80 290 200 292 300 288V300H0Z" />
    </svg>
  );
};

export default SideLandscape;
