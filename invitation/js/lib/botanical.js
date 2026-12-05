/**
 * Generative botanical line art: a curved stem with almond leaves placed along a cubic Bézier.
 * Deterministic (seeded), so every visit draws the same branch. Returns trusted SVG markup.
 */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const cubic = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};
const cubicD = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return 3 * u * u * (p1 - p0) + 6 * u * t * (p2 - p1) + 3 * t * t * (p3 - p2);
};
const r1 = (n) => Math.round(n * 10) / 10;

/** Almond leaf pointing along +x from the origin, length l, width w. */
const leafPath = (l, w) => `M0 0C${r1(l * 0.3)} ${r1(-w)} ${r1(l * 0.75)} ${r1(-w * 0.8)} ${r1(l)} 0C${r1(l * 0.75)} ${r1(w * 0.8)} ${r1(l * 0.3)} ${r1(w)} 0 0Z`;

/**
 * @param {object} o
 * @param {number} [o.width] viewBox width
 * @param {number} [o.height]
 * @param {number} [o.leaves] number of leaves
 * @param {number} [o.seed]
 * @param {boolean} [o.berries]
 * @param {string} [o.className]
 */
export function sprig({ width = 220, height = 80, leaves = 11, seed = 7, berries = true, className = 'sprig' } = {}) {
  const rand = rng(seed);
  // Stem from right-bottom to left, gently arching (reads naturally in RTL).
  const P = [
    [width - 6, height * 0.7],
    [width * 0.7, height * 0.15],
    [width * 0.35, height * 0.95],
    [8, height * 0.35],
  ];
  const stemPath = `M${r1(P[0][0])} ${r1(P[0][1])}C${r1(P[1][0])} ${r1(P[1][1])} ${r1(P[2][0])} ${r1(P[2][1])} ${r1(P[3][0])} ${r1(P[3][1])}`;

  let leafMarkup = '';
  for (let i = 0; i < leaves; i++) {
    const t = 0.1 + (0.86 * i) / (leaves - 1);
    const x = cubic(P[0][0], P[1][0], P[2][0], P[3][0], t);
    const y = cubic(P[0][1], P[1][1], P[2][1], P[3][1], t);
    const dx = cubicD(P[0][0], P[1][0], P[2][0], P[3][0], t);
    const dy = cubicD(P[0][1], P[1][1], P[2][1], P[3][1], t);
    const tangent = (Math.atan2(dy, dx) * 180) / Math.PI;
    const side = i % 2 === 0 ? 1 : -1;
    const angle = tangent + side * (38 + rand() * 18);
    const scale = 1 - t * 0.45;
    const l = (height * 0.42 + rand() * height * 0.08) * scale;
    const w = l * (0.28 + rand() * 0.06);
    leafMarkup += `<path class="leaf" pathLength="1" style="--i:${i}" d="${leafPath(l, w)}" transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(angle)})"/>`;
    // Midrib
    leafMarkup += `<path class="vein" pathLength="1" style="--i:${i}" d="M0 0L${r1(l * 0.85)} 0" transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(angle)})"/>`;
  }
  // Terminal leaf at the tip
  const tipAngle = (Math.atan2(P[3][1] - P[2][1], P[3][0] - P[2][0]) * 180) / Math.PI;
  leafMarkup += `<path class="leaf" pathLength="1" style="--i:${leaves}" d="${leafPath(height * 0.3, height * 0.08)}" transform="translate(${r1(P[3][0])} ${r1(P[3][1])}) rotate(${r1(tipAngle)})"/>`;

  let berryMarkup = '';
  if (berries) {
    for (let i = 0; i < 4; i++) {
      const t = 0.2 + i * 0.2 + rand() * 0.05;
      const x = cubic(P[0][0], P[1][0], P[2][0], P[3][0], t);
      const y = cubic(P[0][1], P[1][1], P[2][1], P[3][1], t);
      const off = (i % 2 ? -1 : 1) * (6 + rand() * 4);
      berryMarkup += `<circle class="berry" style="--i:${i * 3}" cx="${r1(x + off * 0.4)}" cy="${r1(y + off)}" r="${r1(1.6 + rand() * 1.1)}"/>`;
    }
  }

  return `<svg class="${className}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">
    <path class="stem" pathLength="1" d="${stemPath}"/>
    ${leafMarkup}${berryMarkup}
  </svg>`;
}

/** Thin ornamental divider: two mirrored sprigs around a small diamond. */
export function ornament({ seed = 3 } = {}) {
  return `<div class="ornament" aria-hidden="true">
    ${sprig({ width: 120, height: 36, leaves: 7, seed, berries: false, className: 'sprig sprig--orn' })}
    <svg class="ornament-gem" viewBox="0 0 20 20"><path d="M10 1L14 10L10 19L6 10Z"/><circle cx="10" cy="10" r="1.6"/></svg>
    ${sprig({ width: 120, height: 36, leaves: 7, seed, berries: false, className: 'sprig sprig--orn sprig--mirror' })}
  </div>`;
}
