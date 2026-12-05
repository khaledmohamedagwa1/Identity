/**
 * The wax seal: an irregular poured-wax disc with a pressed ring and either a monogram
 * or a botanical emblem. Returns trusted SVG markup; the monogram is escaped.
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function blobPath(cx, cy, r, points = 28) {
  const pts = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    // Layered sines give the uneven spill of poured wax without randomness.
    const k = 1 + 0.045 * Math.sin(a * 3 + 0.6) + 0.03 * Math.sin(a * 7 + 1.3) + 0.02 * Math.sin(a * 11);
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]);
  }
  // Closed Catmull-Rom → cubic Bézier
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < points; i++) {
    const p0 = pts[(i - 1 + points) % points];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % points];
    const p3 = pts[(i + 2) % points];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

const EMBLEM_PATHS = `
    <path d="M0 22C-2 8 -1 -6 0 -22" />
    <path d="M0 -4C-6 -8 -14 -8 -18 -3C-12 0 -5 0 0 -4Z" />
    <path d="M0 -4C6 -8 14 -8 18 -3C12 0 5 0 0 -4Z" />
    <path d="M0 8C-7 4 -15 5 -19 10C-12 13 -5 12 0 8Z" />
    <path d="M0 8C7 4 15 5 19 10C12 13 5 12 0 8Z" />
    <path d="M0 -16C-4 -19 -9 -19 -12 -16C-8 -14 -4 -14 0 -16Z" />
    <path d="M0 -16C4 -19 9 -19 12 -16C8 -14 4 -14 0 -16Z" />
    <circle cx="0" cy="-24" r="2.2" />`;

/** Pressed into wax: a light rim offset up-left, a dark rim down-right, and the face itself. */
const EMBLEM = `
  <g transform="translate(59.3 59.3)" fill="none" stroke="#C76A7B" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round">${EMBLEM_PATHS}</g>
  <g transform="translate(60.7 60.7)" fill="none" stroke="#2E0610" stroke-opacity=".7" stroke-width="1.1" stroke-linecap="round">${EMBLEM_PATHS}</g>
  <g transform="translate(60 60)" fill="#8E2639" stroke="#5E1220" stroke-width=".6" stroke-linecap="round">${EMBLEM_PATHS}</g>`;

export function sealSvg({ monogram = '', id = 'seal' } = {}) {
  const mark = String(monogram ?? '').trim().slice(0, 3);
  const emblem = mark
    ? ['#C76A7B', '#2E0610', '#8E2639']
        .map(
          (fill, i) =>
            `<text x="${[59.3, 60.7, 60][i]}" y="${[61.3, 62.7, 62][i]}" text-anchor="middle" dominant-baseline="middle" font-family="Aref Ruqaa, Amiri, serif" font-size="${mark.length > 2 ? 22 : 30}" fill="${fill}" fill-opacity="${i === 2 ? 1 : 0.6}">${esc(mark)}</text>`,
        )
        .join('')
    : EMBLEM;
  return `<svg class="seal-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="${id}-wax" cx="38%" cy="32%" r="75%">
        <stop offset="0" stop-color="#A43A4E"/>
        <stop offset="0.45" stop-color="#7A1A2B"/>
        <stop offset="1" stop-color="#3F0A15"/>
      </radialGradient>
      <radialGradient id="${id}-press" cx="50%" cy="50%" r="50%">
        <stop offset="0.7" stop-color="#5E1220"/>
        <stop offset="1" stop-color="#8B2639"/>
      </radialGradient>
      <filter id="${id}-soft" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="0.6"/>
      </filter>
    </defs>
    <path class="seal-wax" d="${blobPath(60, 60, 54)}" fill="url(#${id}-wax)"/>
    <path d="${blobPath(60, 60, 54)}" fill="none" stroke="#2E0610" stroke-opacity=".35" stroke-width="1.2"/>
    <circle cx="60" cy="60" r="38" fill="url(#${id}-press)"/>
    <circle cx="60" cy="60" r="38" fill="none" stroke="#2E0610" stroke-opacity=".55" stroke-width="2.2" filter="url(#${id}-soft)"/>
    <circle cx="60.6" cy="61" r="38" fill="none" stroke="#C25A6C" stroke-opacity=".35" stroke-width="1"/>
    <circle cx="60" cy="60" r="33" fill="none" stroke="#C9A96E" stroke-opacity=".45" stroke-width=".7" stroke-dasharray="1.5 2.5"/>
    ${emblem}
    <ellipse cx="44" cy="34" rx="14" ry="6" fill="#fff" opacity=".12" transform="rotate(-28 44 34)"/>
  </svg>`;
}
