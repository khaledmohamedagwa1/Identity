/**
 * "Add to calendar": a Google Calendar template link and an RFC 5545 .ics file.
 * Pure functions, unit-tested in tests/unit.test.mjs.
 */
import { parseInstant } from './format.js';

const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000;

export function eventWindow(event) {
  const start = parseInstant(event?.start);
  if (!start) return null;
  const parsedEnd = parseInstant(event.end);
  const end = parsedEnd && parsedEnd > start ? parsedEnd : new Date(start.getTime() + DEFAULT_DURATION_MS);
  return { start, end };
}

/** 2027-01-15T16:30:00.000Z → 20270115T163000Z */
export const icsStamp = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function googleCalendarUrl({ title, start, end, details, location, timeZone }) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${icsStamp(start)}/${icsStamp(end)}`,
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

export function buildIcs({ uid, title, start, end, details, location, url, reminderMinutes = 0, now = new Date() }) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Secret Letter//Engagement Invitation//AR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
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
