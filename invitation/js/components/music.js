/**
 * Background music with a small floating toggle.
 *
 * Browsers never allow sound before the visitor's first touch, so the music starts on the tap
 * that breaks the wax seal: the very first moment it is allowed.
 *
 *   config.music.src set  → that audio file (mp3), looped, faded in.
 *   config.music.src ''   → a built-in original melody: a soft music box with a gentle echo,
 *                           synthesised in the browser (Web Audio), so there is no file to download.
 */
import { h } from '../lib/dom.js';

// ── Built-in melody ──────────────────────────────────────────────────────────
// An original 16-bar lullaby in A minor (Am F C G | Am F G E), in six-eight time.
const NOTE = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI → Hz
const CHORDS = [
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [48, 52, 55], // C
  [55, 59, 62], // G
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [55, 59, 62], // G
  [52, 56, 59], // E
];
// One melody note per half bar (two per chord), an octave above the arpeggio. 0 = rest.
const MELODY = [
  [76, 74], [72, 0], [72, 74], [76, 79], [76, 74], [72, 69], [71, 74], [71, 0],
  [76, 77], [79, 77], [76, 74], [72, 76], [74, 72], [69, 72], [71, 74], [68, 0],
];

function createSynth() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  // A soft feedback echo gives the music box a sense of room.
  const delay = ctx.createDelay(1);
  delay.delayTime.value = 0.34;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.32;
  const wet = ctx.createGain();
  wet.gain.value = 0.28;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 3200;
  delay.connect(feedback).connect(delay);
  delay.connect(wet).connect(tone);
  master.connect(tone);
  master.connect(delay);
  tone.connect(ctx.destination);

  const bell = (freq, at, length, level) => {
    // Fundamental plus a bright, fast-fading overtone: a music-box tine.
    for (const [mult, amp, decay] of [[1, level, length], [4.02, level * 0.18, length * 0.25]]) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(amp, at + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      osc.connect(env).connect(master);
      osc.start(at);
      osc.stop(at + decay + 0.05);
    }
  };

  const beat = 60 / 66 / 2; // one eighth note: slow and calm (a bar of six lasts about 2.7 s)
  let step = 0;
  let next = 0;
  let timer = 0;

  function schedule() {
    while (next < ctx.currentTime + 0.4) {
      const barNo = Math.floor(step / 6) % 16;
      const i = step % 6;
      const chord = CHORDS[barNo % 8];
      // Arpeggio: root, fifth, octave, tenth, octave, fifth
      const arp = [chord[0], chord[2], chord[0] + 12, chord[1] + 12, chord[0] + 12, chord[2]];
      bell(NOTE(arp[i]), next, 1.6, 0.055);
      if (i === 0) bell(NOTE(chord[0] - 12), next, 2.6, 0.05);
      if (i === 0 || i === 3) {
        const m = MELODY[barNo][i === 0 ? 0 : 1];
        if (m) bell(NOTE(m), next, 2.2, 0.09);
      }
      step++;
      next += beat;
    }
  }

  return {
    async play() {
      await ctx.resume();
      if (!timer) {
        next = ctx.currentTime + 0.1;
        timer = window.setInterval(schedule, 100);
        schedule();
      }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.8);
    },
    pause() {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      window.setTimeout(() => {
        window.clearInterval(timer);
        timer = 0;
        ctx.suspend();
      }, 900);
    },
    get playing() {
      return Boolean(timer) && ctx.state === 'running';
    },
  };
}

// ── Audio file ───────────────────────────────────────────────────────────────
function createFilePlayer(src) {
  const audio = new Audio();
  audio.src = src;
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0;
  let fade = 0;
  const fadeTo = (target, done) => {
    cancelAnimationFrame(fade);
    const from = audio.volume;
    const t0 = performance.now();
    const stepFn = (t) => {
      const k = Math.min(1, (t - t0) / 1500);
      audio.volume = from + (target - from) * k;
      if (k < 1) fade = requestAnimationFrame(stepFn);
      else done?.();
    };
    fade = requestAnimationFrame(stepFn);
  };
  return {
    async play() {
      await audio.play();
      fadeTo(0.6);
    },
    pause() {
      fadeTo(0, () => audio.pause());
    },
    get playing() {
      return !audio.paused;
    },
  };
}

export function createMusic(music) {
  const player = music.src ? createFilePlayer(music.src) : createSynth();
  if (!player) return null;

  const button = h(
    'button',
    { type: 'button', class: 'music-toggle', 'aria-pressed': 'false', 'aria-label': 'تشغيل الموسيقى', hidden: true },
    h('span', { class: 'music-bars', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')),
  );

  let wanted = false;
  const sync = (on) => {
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى');
    button.classList.toggle('is-playing', on);
  };
  const play = async () => {
    wanted = true;
    try {
      await player.play();
      sync(true);
    } catch (err) {
      console.warn('[invitation] music could not start', err);
      sync(false);
    }
  };
  const pause = () => {
    wanted = false;
    player.pause();
    sync(false);
  };

  button.addEventListener('click', () => (player.playing && wanted ? pause() : play()));
  // Quiet when the guest leaves the tab or locks the phone; resume when they come back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && player.playing) player.pause();
    else if (!document.hidden && wanted) play();
  });

  return {
    element: button,
    /** Call inside the seal tap so the browser allows sound. */
    start() {
      button.hidden = false;
      play();
    },
  };
}
