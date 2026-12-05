/**
 * Arabic date, time and number formatting. Pure functions (no DOM), unit-tested in tests/unit.test.mjs.
 * All event times are shown in the VENUE's time zone, so a guest abroad sees the real start time.
 */
const LOCALE = 'ar-EG-u-nu-arab';
const HIJRI_LOCALE = 'ar-SA-u-ca-islamic-umalqura-nu-arab';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const toArabicDigits = (value) => String(value).replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);

/** 'YYYY-MM-DD' alone means the day is known but the time is not announced yet. */
export const isDateOnly = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? '').trim());

export function parseInstant(iso) {
  if (!iso) return null;
  const time = Date.parse(iso);
  return Number.isNaN(time) ? null : new Date(time);
}

const zoneOpt = (timeZone) => (timeZone ? { timeZone } : {});

function part(parts, type) {
  return parts.find((p) => p.type === type)?.value ?? '';
}

/** Everything the date chapter needs, already in Arabic. */
export function describeEventDate(iso, timeZone, { hijri = true } = {}) {
  const dateOnly = isDateOnly(iso);
  // A bare date is read at noon UTC and formatted in UTC, so it is the same calendar day everywhere.
  const date = dateOnly ? new Date(`${iso.trim()}T12:00:00Z`) : parseInstant(iso);
  if (!date) return null;
  const tz = dateOnly ? { timeZone: 'UTC' } : zoneOpt(timeZone);
  const parts = new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...tz,
  }).formatToParts(date);

  const time = dateOnly
    ? ''
    : new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: true, ...tz })
    .format(date)
    .replace(/‏/g, '');

  let hijriText = '';
  if (hijri) {
    try {
      hijriText = new Intl.DateTimeFormat(HIJRI_LOCALE, { day: 'numeric', month: 'long', year: 'numeric', ...tz })
        .format(date)
        .replace(/‏/g, '');
    } catch {
      hijriText = '';
    }
  }

  const weekday = part(parts, 'weekday');
  const day = part(parts, 'day');
  const month = part(parts, 'month');
  const year = part(parts, 'year');
  return {
    weekday,
    day,
    month,
    year,
    time,
    hijri: hijriText,
    full: `${weekday} ${day} ${month} ${year}`,
  };
}

/** '20:15' → '٨:١٥ م' (a wall-clock time from the schedule, no zone conversion). */
export function formatClock(hhmm) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? '').trim());
  if (!match) return String(hhmm ?? '');
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours < 12 ? 'ص' : 'م';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${toArabicDigits(h12)}:${toArabicDigits(minutes)} ${period}`;
}

/** Splits a duration into countdown units. Negative durations clamp to zero. */
export function countdownParts(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/** 'YYYY-MM-DD' of an instant, as the calendar reads in the given zone. */
export function localDateKey(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', ...zoneOpt(timeZone) }).format(
    date,
  );
}

/** The RSVP deadline is inclusive: replies close once the venue's calendar passes that day. */
export function isPastDeadline(deadline, timeZone, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline ?? '')) return false;
  return localDateKey(now, timeZone) > deadline;
}

/** 'YYYY-MM-DD' → '١٥ يناير' style text for the deadline line. */
export function formatDeadline(deadline) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline ?? '')) return '';
  // Noon UTC keeps the same calendar day in every zone.
  const date = new Date(`${deadline}T12:00:00Z`);
  return new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(date);
}
