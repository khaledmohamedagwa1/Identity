/**
 * Drawn placeholder photos (SVG data URIs) for the ?preview=sample demo only.
 * Clearly labelled, so they can never be mistaken for real photographs.
 */
import { sprig } from './botanical.js';

const TONES = [
  ['#EADFCB', '#D9C7A6'],
  ['#E8D6CC', '#CFAE9F'],
  ['#E4DED0', '#C9C0A6'],
  ['#EFE3D3', '#D8BFA0'],
  ['#E6D9D2', '#C8A9A3'],
  ['#ECE4D6', '#D2C2A3'],
];

export function placeholderPhoto(label, width, height, tone = 0) {
  const [a, b] = TONES[tone % TONES.length];
  const art = sprig({ width: 220, height: 80, leaves: 9, seed: 11 + tone })
    .replace('<svg', `<svg x="${width * 0.2}" y="${height * 0.36}" width="${width * 0.6}" height="${width * 0.22}"`)
    .replace(/class="[^"]*"/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <g fill="none" stroke="#9C7C4C" stroke-width="1.4" opacity=".55">${art}</g>
    <text x="50%" y="${height * 0.66}" text-anchor="middle" font-family="serif" font-size="${width * 0.06}" fill="#7A5E3A" opacity=".75">صورة توضيحية ${label}</text>
  </svg>`;
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    alt: `صورة توضيحية ${label}`,
    width,
    height,
  };
}
