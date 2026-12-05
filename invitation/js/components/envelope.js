/**
 * Scene 1: the sealed envelope.
 * Tap the wax seal → the seal cracks → the flap lifts → the letter rises → the paper
 * unfolds to fill the screen and becomes the invitation underneath.
 */
import { h, svg, wait, prefersReducedMotion } from '../lib/dom.js';
import { sealSvg } from '../lib/seal.js';
import { sprig } from '../lib/botanical.js';

const POCKET = `
<svg class="env-pocket" viewBox="0 0 300 200" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="pk-side" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#F3EAD8"/><stop offset="1" stop-color="#E9DCC3"/>
    </linearGradient>
    <linearGradient id="pk-side-r" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stop-color="#F3EAD8"/><stop offset="1" stop-color="#E9DCC3"/>
    </linearGradient>
    <linearGradient id="pk-bottom" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#FBF6EC"/><stop offset="1" stop-color="#F1E6D1"/>
    </linearGradient>
  </defs>
  <path d="M0 0L146 108Q150 111 154 108L300 0V200H0Z" fill="url(#pk-side)"/>
  <path d="M300 0L154 108Q150 111 146 108L300 0V200Z" fill="url(#pk-side-r)" opacity=".9"/>
  <path d="M0 200L140 96Q150 89 160 96L300 200Z" fill="url(#pk-bottom)"/>
  <path d="M0 200L140 96Q150 89 160 96L300 200" fill="none" stroke="#C9A96E" stroke-opacity=".55" stroke-width=".8"/>
  <path d="M0 0L146 108M300 0L154 108" fill="none" stroke="#B89A66" stroke-opacity=".25" stroke-width=".6"/>
</svg>`;

const FLAP_FRONT = `
<svg viewBox="0 0 300 124" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="fl-front" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#EFE4CF"/><stop offset="1" stop-color="#F8F1E3"/>
    </linearGradient>
  </defs>
  <path d="M0 0H300L162 114Q150 123 138 114Z" fill="url(#fl-front)"/>
  <path d="M0 0L138 114Q150 123 162 114L300 0" fill="none" stroke="#C9A96E" stroke-opacity=".7" stroke-width="1"/>
  <path d="M10 0L141 108Q150 115 159 108L290 0" fill="none" stroke="#C9A96E" stroke-opacity=".35" stroke-width=".6"/>
</svg>`;

const FLAP_BACK = `
<svg viewBox="0 0 300 124" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <defs>
    <pattern id="liner" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="14" height="14" fill="#5A1020"/>
      <circle cx="7" cy="7" r="1.1" fill="#C9A96E" opacity=".55"/>
    </pattern>
  </defs>
  <!-- Mirrored: this face is seen after the flap swings up over its hinge, so its wide edge must meet the hinge. -->
  <g transform="translate(0 124) scale(1 -1)">
    <path d="M0 0H300L162 114Q150 123 138 114Z" fill="#EFE4CF"/>
    <path d="M10 0H290L159 104Q150 112 141 104Z" fill="url(#liner)"/>
  </g>
</svg>`;

function dust(count = 14) {
  return Array.from({ length: count }, (_, i) =>
    h('span', {
      class: 'dust',
      style: `--x:${(i * 37) % 100}%;--y:${(i * 53) % 100}%;--d:${7 + ((i * 13) % 9)}s;--delay:${-((i * 7) % 11)}s;--s:${1 + (i % 3)}px`,
    }),
  );
}

/**
 * @param {HTMLElement} root   #envelope-scene
 * @param {object} config
 * @param {{name: string}} guest
 * @param {{onReveal: () => void, onOpenStart?: () => void}} hooks
 */
export function mountEnvelope(root, config, guest, hooks) {
  const { couple, copy } = config;
  const addressee = guest.name || copy.defaultAddressee;

  const sealButton = h(
    'button',
    { class: 'seal', type: 'button', 'aria-label': 'افتح الرسالة' },
    h('span', { class: 'seal-half seal-half--a' }, svg(sealSvg({ monogram: couple.monogram, id: 'sa' }))),
    h('span', { class: 'seal-half seal-half--b' }, svg(sealSvg({ monogram: couple.monogram, id: 'sb' }))),
    h('span', { class: 'seal-ripple', 'aria-hidden': 'true' }),
  );

  const letterPreview = h(
    'div',
    { class: 'env-letter', 'aria-hidden': 'true' },
    svg(sprig({ width: 200, height: 60, leaves: 9, seed: 21, className: 'sprig env-letter-sprig' })),
    h('p', { class: 'env-letter-kicker' }, 'دعوة'),
    h('p', { class: 'env-letter-title' }, config.event.title),
    h('p', { class: 'env-letter-names' }, couple.groom.name, h('span', { class: 'amp' }, ' و '), couple.bride.name),
  );

  const envelope = h(
    'div',
    { class: 'envelope', 'data-state': 'sealed' },
    h('div', { class: 'env-back' }, h('div', { class: 'env-liner' })),
    letterPreview,
    svg(POCKET),
    h(
      'div',
      { class: 'env-address' },
      h('span', { class: 'env-address-to' }, 'إلى'),
      h('span', { class: 'env-address-name' }, addressee),
    ),
    h(
      'div',
      { class: 'env-flap' },
      h('div', { class: 'flap-face flap-front' }, svg(FLAP_FRONT)),
      h('div', { class: 'flap-face flap-back' }, svg(FLAP_BACK)),
    ),
    sealButton,
  );

  const hint = h('p', { class: 'scene-hint' }, h('span', { class: 'hint-dot', 'aria-hidden': 'true' }), 'اضغط على الختم لفتح الرسالة');

  root.replaceChildren(
    h('div', { class: 'scene-backdrop', 'aria-hidden': 'true' }, h('div', { class: 'scene-glow' }), ...dust()),
    h(
      'div',
      { class: 'scene-inner' },
      h('p', { class: 'scene-tagline' }, copy.envelopeTagline),
      h('div', { class: 'envelope-stage' }, envelope),
      hint,
    ),
  );

  let opening = false;

  async function open({ instant = false } = {}) {
    if (opening) return;
    opening = true;
    hooks.onOpenStart?.();
    sealButton.disabled = true;
    root.classList.add('is-opening');

    if (instant || prefersReducedMotion()) {
      hooks.onReveal();
      root.classList.add('is-gone');
      await wait(instant ? 0 : 450);
      root.remove();
      return;
    }

    navigator.vibrate?.(12);
    envelope.dataset.state = 'breaking';
    await wait(620);
    envelope.dataset.state = 'opening';
    await wait(460);
    envelope.classList.add('flap-behind');
    await wait(520);
    envelope.dataset.state = 'rising';
    await wait(1150 + 900); // let the risen letter be read for a moment

    // Unfold: a sheet of paper grows from the letter's exact position to the whole screen.
    const r = letterPreview.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sheet = h('div', { class: 'unfold-sheet' });
    sheet.style.clipPath = `inset(${r.top}px ${vw - r.right}px ${vh - r.bottom}px ${r.left}px round 6px)`;
    root.append(sheet);
    sheet.getBoundingClientRect(); // commit the starting clip before transitioning
    sheet.classList.add('is-unfolding');
    await wait(950);

    hooks.onReveal();
    root.classList.add('is-gone');
    await wait(700);
    root.remove();
  }

  sealButton.addEventListener('click', () => open());
  return { open };
}
