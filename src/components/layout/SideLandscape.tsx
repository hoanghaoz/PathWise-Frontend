import { useId } from "react";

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

/**
 * Misty hills, pines and a winding path at the foot of the sidebar: the
 * "path" of PathWise. Decorative only.
 */
const SideLandscape = () => {
  const id = useId();
  const sky = `${id}-sky`;
  const fog = `${id}-fog`;
  const road = `${id}-road`;
  return (
    <svg
      className="dsh-land"
      viewBox="0 0 300 300"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfaf6" stopOpacity="0" />
          <stop offset=".45" stopColor="#eef0e8" />
          <stop offset="1" stopColor="#e4e8dc" />
        </linearGradient>
        <linearGradient id={fog} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfaf6" stopOpacity="0" />
          <stop offset=".5" stopColor="#fbfaf6" stopOpacity=".85" />
          <stop offset="1" stopColor="#fbfaf6" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={road} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9e4d6" />
          <stop offset="1" stopColor="#f6f3ea" />
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill={`url(#${sky})`} />
      <circle cx="214" cy="70" r="16" fill="#fbfaf6" opacity=".9" />
      <path
        fill="#d6dccd"
        d="M0 150C18 138 30 116 50 110C66 105 76 122 92 118C110 112 122 78 142 74C160 71 172 102 190 106C206 110 216 92 232 88C252 84 270 108 300 114V300H0Z"
      />
      <rect y="104" width="300" height="56" fill={`url(#${fog})`} />
      <path
        fill="#bcc7b5"
        d="M0 182C26 166 48 140 76 140C98 140 110 164 134 160C160 155 178 126 206 128C234 130 254 156 300 150V300H0Z"
      />
      <path fill="#9fae98" d={forest(FAR)} />
      <rect
        y="138"
        width="300"
        height="50"
        fill={`url(#${fog})`}
        opacity=".8"
      />
      <path
        fill="#a3b39d"
        d="M0 214C36 200 70 192 112 200C150 208 172 228 212 224C250 220 272 204 300 202V300H0Z"
      />
      <path fill="#6f8a6c" d={forest(MID)} />
      <path
        fill="#8ea488"
        d="M0 252C48 238 92 240 132 252C174 264 230 250 300 242V300H0Z"
      />
      <path
        fill={`url(#${road})`}
        d="M104 300C128 282 176 270 178 252C180 238 150 236 154 224C158 214 182 210 196 205L201 206C190 212 172 218 172 226C172 236 200 240 198 256C196 276 160 288 172 300Z"
      />
      <path fill="#2e5a42" d={forest(NEAR)} />
      <path fill="#3f6b50" d={forest(FRONT)} />
      <path fill="#24402f" d="M0 294C80 290 200 292 300 288V300H0Z" />
    </svg>
  );
};

export default SideLandscape;
