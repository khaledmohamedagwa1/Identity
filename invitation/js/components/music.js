/** Optional background music with a small floating toggle. Starts only after the envelope tap. */
import { h } from '../lib/dom.js';

export function createMusic(music) {
  const audio = new Audio();
  audio.src = music.src;
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0;

  const button = h(
    'button',
    { type: 'button', class: 'music-toggle', 'aria-pressed': 'false', 'aria-label': 'تشغيل الموسيقى', hidden: true },
    h('span', { class: 'music-bars', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')),
  );

  let fade = 0;
  const fadeTo = (target, done) => {
    cancelAnimationFrame(fade);
    const from = audio.volume;
    const t0 = performance.now();
    const stepFn = (t) => {
      const k = Math.min(1, (t - t0) / 1200);
      audio.volume = from + (target - from) * k;
      if (k < 1) fade = requestAnimationFrame(stepFn);
      else done?.();
    };
    fade = requestAnimationFrame(stepFn);
  };

  const sync = () => {
    const playing = !audio.paused;
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى');
    button.classList.toggle('is-playing', playing);
  };

  const play = async () => {
    try {
      await audio.play();
      fadeTo(0.55);
    } catch (err) {
      console.warn('[invitation] music could not start', err);
    }
    sync();
  };
  const pause = () => fadeTo(0, () => (audio.pause(), sync()));

  button.addEventListener('click', () => (audio.paused ? play() : pause()));
  audio.addEventListener('pause', sync);
  audio.addEventListener('play', sync);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !audio.paused) audio.pause();
  });

  return {
    element: button,
    /** Call inside the envelope tap so the browser allows playback. */
    start() {
      button.hidden = false;
      play();
    },
  };
}
