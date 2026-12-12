/** Faint ridges and pines behind a page heading. Decorative only. */
const PINES: [number, number, number][] = [
  [470, 118, 26],
  [488, 124, 18],
  [610, 104, 30],
  [632, 112, 20],
  [700, 100, 24],
];

const pine = ([x, base, h]: [number, number, number]) => {
  const w = h * 0.4;
  return [0, 0.32, 0.58]
    .map((k, i) => {
      const top = base - h + h * k;
      const half = w * (0.55 + i * 0.25);
      return `M${x} ${top}L${x + half} ${top + h * 0.46}H${x - half}Z`;
    })
    .join("");
};

const HeadHills = () => (
  <svg
    className="head-hills"
    viewBox="0 0 760 140"
    preserveAspectRatio="xMaxYMax slice"
    aria-hidden="true"
    focusable="false"
  >
    <path
      className="hh-1"
      d="M0 120C80 96 150 64 230 60C300 57 340 92 410 88C480 84 520 30 600 26C670 23 710 60 760 66V140H0Z"
    />
    <path
      className="hh-2"
      d="M200 140C260 118 320 96 390 100C450 104 480 124 540 116C600 108 640 82 700 84C730 85 750 92 760 96V140Z"
    />
    <path className="hh-3" d={PINES.map(pine).join("")} />
  </svg>
);

export default HeadHills;
