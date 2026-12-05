/**
 * "Add to calendar": a Google Calendar template link and an RFC 5545 .ics file.
 * Pure functions, unit-tested in tests/unit.test.mjs.
 */
import { parseInstant, isDateOnly } from './format.js';

const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000;

export function eventWindow(event) {
  if (isDateOnly(event?.start)) {
    // Time not announced: an all-day event. The countdown runs to the start of that day on the guest's clock.
    const [y, m, d] = event.start.trim().split('-').map(Number);
    const start = new Date(y, m - 1, d);
    return { start, end: new Date(y, m - 1, d + 1), allDay: true, day: event.start.trim() };
  }
  const start = parseInstant(event?.start);
  if (!start) return null;
  const parsedEnd = parseInstant(event.end);
  const end = parsedEnd && parsedEnd > start ? parsedEnd : new Date(start.getTime() + DEFAULT_DURATION_MS);
  return { start, end };
}

/** 2027-01-15T16:30:00.000Z → 20270115T163000Z */
export const icsStamp = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** 'YYYY-MM-DD' → { this: 'YYYYMMDD', next: 'YYYYMMDD' } for all-day events. */
export function dayStamps(day) {
  const d = new Date(`${day}T00:00:00Z`);
  const next = new Date(d.getTime() + 864e5);
  return { first: day.replace(/-/g, ''), next: next.toISOString().slice(0, 10).replace(/-/g, '') };
}

export function googleCalendarUrl({ title, start, end, details, location, timeZone, day }) {
  const all = day ? dayStamps(day) : null;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: all ? `${all.first}/${all.next}` : `${icsStamp(start)}/${icsStamp(end)}`,
    details: details ?? '',
    location: location ?? '',
  });
  if (timeZone) params.set('ctz', timeZone);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Escapes TEXT values (RFC 5545 §3.3.11). */
export const escapeIcsText = (value) =>
  String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

/** Folds a content line at 75 octets without splitting a UTF-8 character (RFC 5545 §3.1). */
export function foldIcsLine(line) {
  const encoder = new TextEncoder();
  const out = [];
  let current = '';
  let bytes = 0;
  let limit = 75;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > limit) {
      out.push(current);
      current = ' ';
      bytes = 1;
      limit = 75;
    }
    current += char;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n');
}

export function buildIcs({ uid, title, start, end, day, details, location, url, reminderMinutes = 0, now = new Date() }) {
  const all = day ? dayStamps(day) : null;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Secret Letter//Engagement Invitation//AR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${icsStamp(now)}`,
    all ? `DTSTART;VALUE=DATE:${all.first}` : `DTSTART:${icsStamp(start)}`,
    all ? `DTEND;VALUE=DATE:${all.next}` : `DTEND:${icsStamp(end)}`,
    `SUMMARY:${escapeIcsText(title)}`,
  ];
  if (details) lines.push(`DESCRIPTION:${escapeIcsText(details)}`);
  if (location) lines.push(`LOCATION:${escapeIcsText(location)}`);
  if (url) lines.push(`URL:${url}`);
  if (reminderMinutes > 0) {
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeIcsText(title)}`, `TRIGGER:-PT${Math.round(reminderMinutes)}M`, 'END:VALARM');
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.map(foldIcsLine).join('\r\n') + '\r\n';
}

export function mapsUrl(venue) {
  if (venue?.mapsUrl) return venue.mapsUrl;
  const c = venue?.coordinates;
  if (c && Number.isFinite(c.lat) && Number.isFinite(c.lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`;
  }
  const query = [venue?.name, venue?.address].filter(Boolean).join('، ');
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : '';
}

/** Title, place and description of the event as calendars show it, from config.js. */
export function calendarEvent(config) {
  const win = eventWindow(config.event);
  if (!win) return null;
  const { venue, event, couple, copy } = config;
  const filled = (v) => v && String(v).trim();
  return {
    ...win,
    title: `${event.title}: ${couple.groom.name} و ${couple.bride.name}`,
    location: [venue.name, venue.address].filter(filled).join('، '),
    details: `${copy.announcement}\n${mapsUrl(venue)}`.trim(),
    timeZone: event.timeZone,
  };
}

/** The .ics text for config.js. `url` is the invitation's address. */
export function configIcs(config, { url = '', now = new Date() } = {}) {
  const ev = calendarEvent(config);
  if (!ev) return '';
  return buildIcs({
    uid: `${ev.day ?? ev.start.getTime()}-engagement@secret-letter`,
    ...ev,
    url,
    reminderMinutes: config.calendar?.reminderMinutes ?? 0,
    now,
  });
}
