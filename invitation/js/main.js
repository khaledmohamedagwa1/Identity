/**
 * The Secret Letter: entry point.
 * Loads the configuration, seals the envelope and writes the letter underneath it.
 */
import { h, prefersReducedMotion } from './lib/dom.js';
import { readGuest, isSamplePreview } from './lib/url.js';
import { mountEnvelope } from './components/envelope.js';
import { createMusic } from './components/music.js';
import * as C from './components/chapters.js';

async function loadConfig() {
  const path = isSamplePreview() ? '../config.sample.js' : '../config.js';
  return (await import(path)).default;
}

function writeLetter(main, config, guest) {
  C.resetChapters();
  const calendarActions = C.calendarActionsFactory(config);
  const parts = [
    config.preview ? h('p', { class: 'preview-ribbon' }, 'معاينة ببيانات توضيحية') : null,
    C.opening(config),
    h(
      'div',
      { class: 'chapters' },
      C.beginning(config),
      C.theDate(config, calendarActions),
      C.thePlace(config),
      C.schedule(config),
      C.moments(config),
      C.reply(config, guest, calendarActions),
      C.questions(config),
    ),
    C.closing(config),
  ];
  main.replaceChildren(...parts.filter(Boolean));
}

/** Reveal-on-scroll: elements marked [data-reveal] ink in once they enter the view. */
function watchReveals(root) {
  const items = root.querySelectorAll('[data-reveal], .chapter-head, .opening, .closing, .sprig');
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  items.forEach((el) => io.observe(el));
}

/** A thin gold thread at the top that fills as the letter is read. */
function watchProgress() {
  const bar = document.querySelector('#progress-thread span');
  if (!bar) return;
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  update();
}

function setTitle(config) {
  const { groom, bride } = config.couple;
  const real = (n) => n && !/^\[.*\]$/.test(n.trim());
  if (real(groom.name) && real(bride.name)) document.title = `${config.event.title} · ${groom.name} و ${bride.name}`;
}

async function start() {
  const config = await loadConfig();
  const guest = readGuest();
  const scene = document.getElementById('envelope-scene');
  const main = document.getElementById('letter');
  setTitle(config);

  // Write the letter now (hidden) so it is ready the moment the envelope opens.
  writeLetter(main, config, guest);

  const music = config.music?.src ? createMusic(config.music) : null;
  if (music) document.body.append(music.element);

  const reveal = () => {
    document.body.classList.remove('is-sealed');
    document.body.classList.add('is-open');
    main.hidden = false;
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      watchReveals(main);
      watchProgress();
    });
  };

  const envelope = mountEnvelope(scene, config, guest, {
    onOpenStart: () => music?.start(),
    onReveal: reveal,
  });

  document.querySelector('.skip-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    envelope.open({ instant: true });
  });
}

start().catch((err) => {
  console.error('[invitation] failed to start', err);
  document.body.classList.remove('is-sealed');
  const main = document.getElementById('letter');
  main.hidden = false;
  main.replaceChildren(h('p', { class: 'noscript' }, 'تعذّر تحميل الدعوة. يرجى تحديث الصفحة.'));
});
