/**
 * The letter's chapters. Each one returns a <section> or null when its content is absent,
 * so optional parts (photo, schedule, gallery, RSVP, FAQ) simply do not appear.
 */
import { h, svg, isBlank } from '../lib/dom.js';
import { sprig, ornament } from '../lib/botanical.js';
import { sealSvg } from '../lib/seal.js';
import { describeEventDate, formatClock } from '../lib/format.js';
import { eventWindow, googleCalendarUrl, buildIcs, mapsUrl } from '../lib/calendar.js';
import { createCountdown } from './countdown.js';
import { createGallery } from './gallery.js';
import { createRsvp } from './rsvp.js';

const ORDINALS = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
const VERSE =
  '﴿وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنْفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً﴾';

let chapterNo = 0;

function chapter(id, title, ...content) {
  const kicker = `الفصل ${ORDINALS[chapterNo++] ?? ''}`;
  return h(
    'section',
    { class: `chapter chapter--${id}`, id, 'aria-labelledby': `${id}-title` },
    h(
      'header',
      { class: 'chapter-head', 'data-reveal': '' },
      h('p', { class: 'chapter-kicker' }, kicker),
      h('h2', { class: 'chapter-title', id: `${id}-title` }, title),
      svg(ornament({ seed: 3 + chapterNo })),
    ),
    ...content,
  );
}

const coupleLine = (c) => `${c.groom.name} و ${c.bride.name}`;

// ── Opening: basmala and the verse ─────────────────────────────────────────
export function opening() {
  // Spaces live between the spans: trailing spaces inside inline-blocks would collapse.
  const words = VERSE.split(' ').flatMap((w, i) => [i ? ' ' : null, h('span', { class: 'ink-word', style: `--i:${i}` }, w)]);
  return h(
    'section',
    { class: 'opening', 'aria-label': 'بسم الله الرحمن الرحيم' },
    svg(sprig({ width: 220, height: 80, leaves: 11, seed: 5, className: 'sprig corner corner--top' })),
    h('p', { class: 'basmala' }, 'بسم الله الرحمن الرحيم'),
    h(
      'figure',
      { class: 'verse' },
      h('blockquote', { class: 'verse-text', lang: 'ar' }, words),
      h('figcaption', { class: 'verse-ref' }, 'سورة الروم – الآية ٢١'),
    ),
    svg(sprig({ width: 220, height: 80, leaves: 11, seed: 9, className: 'sprig corner corner--bottom' })),
    h('a', { class: 'scroll-cue', href: '#beginning', 'aria-label': 'تابع القراءة' }, h('span', { class: 'scroll-cue-line' }), 'تابع القراءة'),
  );
}

// ── Chapter: the beginning (couple) ────────────────────────────────────────
export function beginning(config) {
  const { couple, copy } = config;
  const photo = couple.photo?.src
    ? h(
        'figure',
        { class: 'portrait', 'data-reveal': '' },
        h(
          'div',
          { class: 'portrait-arch' },
          h('img', {
            src: couple.photo.src,
            srcset: couple.photo.srcset,
            sizes: couple.photo.srcset ? '(min-width: 700px) 360px, 72vw' : undefined,
            alt: couple.photo.alt ?? coupleLine(couple),
            width: couple.photo.width,
            height: couple.photo.height,
            loading: 'lazy',
            decoding: 'async',
          }),
        ),
        svg(sprig({ width: 220, height: 80, leaves: 11, seed: 31, className: 'sprig portrait-sprig' })),
      )
    : null;

  const person = (p, role) =>
    h(
      'div',
      { class: `person person--${role}`, 'data-reveal': '' },
      h('p', { class: 'person-name' }, p.name),
      isBlank(p.family) ? null : h('p', { class: 'person-family' }, p.family),
    );

  return chapter(
    'beginning',
    'البداية',
    h('p', { class: 'lead', 'data-reveal': '' }, copy.announcementLead),
    photo,
    h(
      'div',
      { class: 'names' },
      person(couple.groom, 'groom'),
      h('div', { class: 'names-and', 'data-reveal': '', 'aria-hidden': 'true' }, h('span', { class: 'and-line' }), h('span', { class: 'and-glyph' }, 'و'), h('span', { class: 'and-line' })),
      person(couple.bride, 'bride'),
    ),
    h('p', { class: 'announcement', 'data-reveal': '' }, copy.announcement),
  );
}

// ── Calendar actions (shared by the date chapter and the RSVP confirmation) ──
export function calendarActionsFactory(config) {
  const win = eventWindow(config.event);
  if (!win || !config.calendar?.enabled) return null;
  const { venue, event, couple, calendar } = config;
  const title = `${event.title}: ${coupleLine(couple)}`;
  const location = [venue.name, venue.address].filter((v) => !isBlank(v)).join('، ');
  const pageUrl = window.location.origin + window.location.pathname;
  const details = `${config.copy.announcement}\n${mapsUrl(venue)}`.trim();
  const google = googleCalendarUrl({ title, start: win.start, end: win.end, day: win.day, details, location, timeZone: event.timeZone });

  const icsHref = () => {
    if (calendar.icsUrl) return calendar.icsUrl;
    const ics = buildIcs({
      uid: `${win.day ?? win.start.getTime()}-engagement@secret-letter`,
      day: win.day,
      title,
      start: win.start,
      end: win.end,
      details,
      location,
      url: pageUrl,
      reminderMinutes: calendar.reminderMinutes,
    });
    // A data: URL (rather than a blob:) is what iOS Safari hands to the Calendar app.
    return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
  };

  return () =>
    h(
      'details',
      { class: 'cal-menu' },
      h('summary', { class: 'btn btn--ghost' }, h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, '◷'), 'أضف إلى التقويم'),
      h(
        'div',
        { class: 'cal-options' },
        h('a', { class: 'cal-option', href: google, target: '_blank', rel: 'noopener' }, 'تقويم Google'),
        h('a', { class: 'cal-option', href: icsHref(), download: 'engagement.ics' }, 'تقويم Apple أو Outlook'),
      ),
    );
}

// ── Chapter: the date and countdown ────────────────────────────────────────
export function theDate(config, calendarActions) {
  const { event } = config;
  const info = describeEventDate(event.start, event.timeZone, { hijri: event.showHijri });
  const win = eventWindow(event);

  if (!info || !win) {
    return chapter('date', 'الموعد', h('div', { class: 'date-card date-card--tba', 'data-reveal': '' }, h('p', { class: 'tba' }, 'سيُعلن الموعد قريبًا')));
  }

  const card = h(
    'div',
    { class: 'date-card', 'data-reveal': '' },
    h('p', { class: 'date-weekday' }, info.weekday),
    h(
      'div',
      { class: 'date-row' },
      h('span', { class: 'date-side' }, info.month),
      h('span', { class: 'date-day' }, info.day),
      h('span', { class: 'date-side' }, info.year),
    ),
    info.hijri ? h('p', { class: 'date-hijri' }, info.hijri) : null,
    info.time
      ? h('p', { class: 'date-time' }, h('span', { class: 'date-time-label' }, 'تبدأ الأمسية'), h('span', { class: 'date-time-value' }, info.time))
      : h('p', { class: 'date-time' }, h('span', { class: 'date-time-label' }, 'موعد بدء الأمسية'), h('span', { class: 'date-time-value date-time-value--tba' }, 'يُعلن قريبًا')),
    h('time', { class: 'sr-only', datetime: win.day ?? win.start.toISOString() }, info.full),
  );

  return chapter(
    'date',
    'الموعد',
    card,
    h('p', { class: 'countdown-lead', 'data-reveal': '' }, 'يفصلنا عن اللقاء'),
    h('div', { 'data-reveal': '' }, createCountdown(win)),
    calendarActions ? h('div', { class: 'actions', 'data-reveal': '' }, calendarActions()) : null,
  );
}

// ── Chapter: the venue ─────────────────────────────────────────────────────
export function thePlace(config) {
  const { venue } = config;
  const url = mapsUrl(venue);
  return chapter(
    'place',
    'المكان',
    h(
      'div',
      { class: 'venue', 'data-reveal': '' },
      svg(`<svg class="venue-arch" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
        <path d="M10 150V60a50 50 0 0 1 100 0v90" />
        <path d="M22 150V62a38 38 0 0 1 76 0v88" />
        <path d="M60 52c-9 0-16 7-16 16 0 12 16 30 16 30s16-18 16-30c0-9-7-16-16-16z" class="venue-pin"/>
        <circle cx="60" cy="68" r="5" class="venue-pin-dot"/>
      </svg>`),
      h('h3', { class: 'venue-name' }, venue.name),
      isBlank(venue.address) ? null : h('p', { class: 'venue-address' }, venue.address),
      isBlank(venue.note) ? null : h('p', { class: 'venue-note' }, venue.note),
    ),
    url
      ? h(
          'div',
          { class: 'actions', 'data-reveal': '' },
          h('a', { class: 'btn btn--primary', href: url, target: '_blank', rel: 'noopener' }, h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, '⌖'), 'الاتجاهات على الخريطة'),
        )
      : null,
  );
}

// ── Chapter: schedule ──────────────────────────────────────────────────────
export function schedule(config) {
  const items = (config.schedule ?? []).filter((s) => !isBlank(s?.title));
  if (!items.length) return null;
  return chapter(
    'schedule',
    'برنامج الأمسية',
    h(
      'ol',
      { class: 'timeline' },
      items.map((item, i) =>
        h(
          'li',
          { class: 'timeline-item', style: `--i:${i}`, 'data-reveal': '' },
          h('span', { class: 'timeline-time' }, formatClock(item.time)),
          h('span', { class: 'timeline-dot', 'aria-hidden': 'true' }),
          h('div', { class: 'timeline-body' }, h('h3', {}, item.title), isBlank(item.description) ? null : h('p', {}, item.description)),
        ),
      ),
    ),
  );
}

// ── Chapter: our moments ───────────────────────────────────────────────────
export function moments(config) {
  const items = (config.gallery?.items ?? []).filter((i) => i?.src);
  if (!items.length) return null;
  return chapter('moments', config.gallery.title || 'لحظاتنا', createGallery(items));
}

// ── Chapter: RSVP ──────────────────────────────────────────────────────────
export function reply(config, guest, calendarActions) {
  if (!config.rsvp?.enabled) return null;
  return chapter('rsvp', 'بطاقة الرد', h('div', { 'data-reveal': '' }, createRsvp(config, guest, { calendarActions })));
}

// ── Chapter: FAQ ───────────────────────────────────────────────────────────
export function questions(config) {
  const items = (config.faq ?? []).filter((q) => !isBlank(q?.question) && !isBlank(q?.answer));
  if (!items.length) return null;
  return chapter(
    'faq',
    'أسئلة قد تخطر لكم',
    h(
      'div',
      { class: 'faq' },
      items.map((q) =>
        h(
          'details',
          { class: 'faq-item', 'data-reveal': '' },
          h('summary', {}, h('span', { class: 'faq-q' }, q.question), h('span', { class: 'faq-icon', 'aria-hidden': 'true' })),
          h('div', { class: 'faq-a' }, h('p', {}, q.answer)),
        ),
      ),
    ),
  );
}

// ── Closing ────────────────────────────────────────────────────────────────
export function closing(config) {
  const { copy, couple, share } = config;
  let shareButton = null;
  if (share?.enabled) {
    const status = h('span', { class: 'share-status', role: 'status' });
    shareButton = h(
      'div',
      { class: 'share', 'data-reveal': '' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--ghost',
          onclick: async () => {
            // Share the invitation without the guest's personal ?to= name.
            const url = window.location.origin + window.location.pathname;
            try {
              if (navigator.share) await navigator.share({ title: document.title, text: share.text, url });
              else {
                await navigator.clipboard.writeText(url);
                status.textContent = 'نُسخ الرابط';
              }
            } catch (err) {
              if (err?.name !== 'AbortError') status.textContent = 'تعذّرت المشاركة';
            }
          },
        },
        'شارك الدعوة',
      ),
      status,
    );
  }

  return h(
    'footer',
    { class: 'closing', id: 'closing' },
    svg(sprig({ width: 220, height: 80, leaves: 11, seed: 41, className: 'sprig corner corner--top' })),
    h('p', { class: 'closing-message', 'data-reveal': '' }, copy.closingMessage),
    h('p', { class: 'prayer', 'data-reveal': '' }, copy.prayer),
    h(
      'div',
      { class: 'signature', 'data-reveal': '' },
      h('div', { class: 'signature-seal', 'aria-hidden': 'true' }, svg(sealSvg({ monogram: couple.monogram, id: 'sig' }))),
      h('p', { class: 'signature-names' }, couple.groom.name, h('span', { class: 'amp' }, ' و '), couple.bride.name),
    ),
    shareButton,
  );
}

export function resetChapters() {
  chapterNo = 0;
}
