/** Live countdown to the start of the celebration (days, hours, minutes, seconds). */
import { h } from '../lib/dom.js';
import { countdownParts, toArabicDigits } from '../lib/format.js';

const UNITS = [
  ['days', 'يوم', 'أيام'],
  ['hours', 'ساعة', 'ساعات'],
  ['minutes', 'دقيقة', 'دقائق'],
  ['seconds', 'ثانية', 'ثوانٍ'],
];

/** Arabic counted-noun form: 1 and 11+ take the singular, 3 to 10 the plural, 2 the dual. */
export function unitLabel(n, singular, plural, key) {
  if (n === 2) return { days: 'يومان', hours: 'ساعتان', minutes: 'دقيقتان', seconds: 'ثانيتان' }[key];
  return n >= 3 && n <= 10 ? plural : singular;
}

export function createCountdown({ start, end }) {
  const cells = {};
  const grid = h(
    'div',
    { class: 'countdown', role: 'timer', 'aria-live': 'off' },
    UNITS.map(([key]) => {
      const value = h('span', { class: 'cd-value' }, '٠');
      const label = h('span', { class: 'cd-label' });
      cells[key] = { value, label, last: -1 };
      return h('div', { class: `cd-unit cd-unit--${key}` }, value, label);
    }),
  );
  const status = h('p', { class: 'countdown-status', hidden: true });
  const root = h('div', { class: 'countdown-wrap' }, grid, status);

  let timer = 0;

  function render() {
    const now = Date.now();
    if (now >= start.getTime()) {
      grid.hidden = true;
      status.hidden = false;
      status.textContent = now < end.getTime() ? 'بدأ الاحتفال الآن… أهلًا بكم' : 'شكرًا لأنكم كنتم جزءًا من فرحتنا';
      stop();
      return;
    }
    const parts = countdownParts(start.getTime() - now);
    for (const [key, singular, plural] of UNITS) {
      const cell = cells[key];
      const n = parts[key];
      if (n === cell.last) continue;
      cell.last = n;
      cell.value.textContent = toArabicDigits(key === 'days' ? n : String(n).padStart(2, '0'));
      cell.label.textContent = unitLabel(n, singular, plural, key);
      cell.value.classList.remove('tick');
      void cell.value.offsetWidth; // restart the tick animation
      cell.value.classList.add('tick');
    }
  }

  function tick() {
    render();
    // Align to the next whole second so every unit flips together.
    timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  }
  function stop() {
    window.clearTimeout(timer);
    timer = 0;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (!timer && Date.now() < start.getTime()) tick();
  });

  tick();
  return root;
}
