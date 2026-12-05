/** "Our Moments": an editorial collage with a lightweight <dialog> lightbox. */
import { h } from '../lib/dom.js';
import { toArabicDigits } from '../lib/format.js';

/**
 * Editorial rhythm in blocks of four on a two-column grid: one tall print beside two small
 * ones, then a wide print. Photos are cropped to fit (object-fit: cover), so every block
 * closes flush; the last, incomplete block is adjusted so no hole is left.
 */
export function tileShape(i, count) {
  const blockStart = i - (i % 4);
  const inBlock = Math.min(4, count - blockStart);
  const k = i % 4;
  if (inBlock === 1) return 'wide';
  if (inBlock === 2) return 'square';
  return ['tall', 'square', 'square', 'wide'][k];
}

export function createGallery(items) {
  const dialogImg = h('img', { class: 'lightbox-img', alt: '' });
  const dialogCaption = h('p', { class: 'lightbox-caption' });
  const counter = h('span', { class: 'lightbox-count' });
  let index = 0;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const item = items[index];
    dialogImg.src = item.src;
    dialogImg.alt = item.alt ?? '';
    dialogCaption.textContent = item.caption ?? '';
    counter.textContent = `${toArabicDigits(index + 1)} / ${toArabicDigits(items.length)}`;
  };

  const dialog = h(
    'dialog',
    { class: 'lightbox', 'aria-label': 'عرض الصورة' },
    h('button', { class: 'lightbox-close', type: 'button', 'aria-label': 'إغلاق', onclick: () => dialog.close() }, '×'),
    h('figure', { class: 'lightbox-figure' }, dialogImg, dialogCaption),
    items.length > 1
      ? h(
          'div',
          { class: 'lightbox-nav' },
          // RTL: "next" sits on the left.
          h('button', { type: 'button', class: 'lightbox-btn', 'aria-label': 'السابقة', onclick: () => show(index - 1) }, '→'),
          counter,
          h('button', { type: 'button', class: 'lightbox-btn', 'aria-label': 'التالية', onclick: () => show(index + 1) }, '←'),
        )
      : null,
  );
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index + 1);
    if (e.key === 'ArrowRight') show(index - 1);
  });
  // Swipe between photos on touch screens.
  let touchX = null;
  dialog.addEventListener('touchstart', (e) => (touchX = e.touches[0].clientX), { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(index + (dx > 0 ? 1 : -1));
    touchX = null;
  });

  const tiles = items.map((item, i) => {
    const shape = tileShape(i, items.length);
    return h(
      'figure',
      { class: `moment moment--${shape}`, style: `--i:${i}`, 'data-reveal': '' },
      h(
        'button',
        { type: 'button', class: 'moment-btn', 'aria-label': `تكبير: ${item.alt ?? `صورة ${i + 1}`}`, onclick: () => (show(i), dialog.showModal()) },
        h('img', {
          src: item.src,
          srcset: item.srcset,
          sizes: item.srcset ? '(min-width: 700px) 320px, 50vw' : undefined,
          alt: item.alt ?? '',
          width: item.width,
          height: item.height,
          loading: 'lazy',
          decoding: 'async',
        }),
      ),
      item.caption ? h('figcaption', {}, item.caption) : null,
    );
  });

  return h('div', { class: 'moments' }, h('div', { class: 'moments-grid' }, tiles), dialog);
}
