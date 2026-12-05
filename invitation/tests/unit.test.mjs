// Unit tests for the pure modules. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toArabicDigits, describeEventDate, formatClock, countdownParts, isPastDeadline, formatDeadline } from '../js/lib/format.js';
import { eventWindow, icsStamp, googleCalendarUrl, buildIcs, foldIcsLine, escapeIcsText, mapsUrl } from '../js/lib/calendar.js';
import { isRsvpConfigured, buildPayload, submitRsvp, RsvpError } from '../js/lib/rsvp-client.js';
import { tileShape } from '../js/components/gallery.js';
import { unitLabel } from '../js/components/countdown.js';
import { companionsPhrase } from '../js/components/rsvp.js';
import { guestLink, normalisePhone, whatsappUrl, fillTemplate, parseGuestList } from '../js/lib/invite-links.js';
import { configIcs } from '../js/lib/calendar.js';
import { readGuest } from '../js/lib/url.js';
import { readFileSync } from 'node:fs';
import config from '../config.js';

test('Arabic digits', () => {
  assert.equal(toArabicDigits('2027-01:09'), '٢٠٢٧-٠١:٠٩');
});

test('event date is shown in the venue time zone', () => {
  // 2027-01-15T23:30+03:00 is Friday 15 Jan in Riyadh but already Saturday 16 Jan in Tokyo.
  const iso = '2027-01-15T23:30:00+03:00';
  const riyadh = describeEventDate(iso, 'Asia/Riyadh');
  assert.equal(riyadh.weekday, 'الجمعة');
  assert.equal(riyadh.day, '١٥');
  assert.match(riyadh.month, /يناير/);
  assert.equal(riyadh.year, '٢٠٢٧');
  assert.match(riyadh.time, /١١:٣٠/);
  assert.match(riyadh.hijri, /١٤٤٨/);
  assert.equal(describeEventDate(iso, 'Asia/Tokyo').weekday, 'السبت');
  assert.equal(describeEventDate('', 'Asia/Riyadh'), null);
  assert.equal(describeEventDate('not a date'), null);
});

test('a bare date is an all-day event on the same day everywhere', () => {
  const info = describeEventDate('2026-12-26', 'Pacific/Kiritimati');
  assert.equal(info.weekday, 'السبت');
  assert.equal(info.day, '٢٦');
  assert.equal(info.time, '');
  const w = eventWindow({ start: '2026-12-26' });
  assert.equal(w.allDay, true);
  assert.equal(w.start.getDate(), 26);
  const ics = buildIcs({ uid: 'u', title: 't', ...w, now: new Date(0) });
  assert.match(ics, /DTSTART;VALUE=DATE:20261226\r\nDTEND;VALUE=DATE:20261227/);
  const url = new URL(googleCalendarUrl({ title: 't', ...w }));
  assert.equal(url.searchParams.get('dates'), '20261226/20261227');
});

test('schedule clock', () => {
  assert.equal(formatClock('19:30'), '٧:٣٠ م');
  assert.equal(formatClock('00:05'), '١٢:٠٥ ص');
  assert.equal(formatClock('12:00'), '١٢:٠٠ م');
});

test('countdown parts', () => {
  assert.deepEqual(countdownParts(((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000 + 999), { days: 2, hours: 3, minutes: 4, seconds: 5 });
  assert.deepEqual(countdownParts(-5000), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test('Arabic counted nouns', () => {
  assert.equal(unitLabel(1, 'يوم', 'أيام', 'days'), 'يوم');
  assert.equal(unitLabel(2, 'يوم', 'أيام', 'days'), 'يومان');
  assert.equal(unitLabel(5, 'يوم', 'أيام', 'days'), 'أيام');
  assert.equal(unitLabel(25, 'يوم', 'أيام', 'days'), 'يوم');
  assert.equal(companionsPhrase(2), 'مرافقان');
  assert.equal(companionsPhrase(3), '٣ مرافقين');
});

test('RSVP deadline is inclusive, in venue time', () => {
  const late = new Date('2027-01-10T20:30:00Z'); // 23:30 on the 10th in Riyadh
  assert.equal(isPastDeadline('2027-01-10', 'Asia/Riyadh', late), false);
  assert.equal(isPastDeadline('2027-01-10', 'Asia/Riyadh', new Date('2027-01-10T21:30:00Z')), true);
  assert.equal(isPastDeadline('', 'Asia/Riyadh'), false);
  assert.match(formatDeadline('2027-01-10'), /١٠ يناير/);
});

test('calendar window defaults to three hours', () => {
  const w = eventWindow({ start: '2027-01-15T19:00:00+03:00' });
  assert.equal(icsStamp(w.start), '20270115T160000Z');
  assert.equal(icsStamp(w.end), '20270115T190000Z');
  assert.equal(eventWindow({ start: '' }), null);
});

test('Google Calendar link', () => {
  const w = eventWindow({ start: '2027-01-15T19:00:00+03:00', end: '2027-01-15T23:00:00+03:00' });
  const url = new URL(googleCalendarUrl({ title: 'حفل خطوبة', ...w, location: 'قاعة', timeZone: 'Asia/Riyadh' }));
  assert.equal(url.searchParams.get('dates'), '20270115T160000Z/20270115T200000Z');
  assert.equal(url.searchParams.get('text'), 'حفل خطوبة');
  assert.equal(url.searchParams.get('ctz'), 'Asia/Riyadh');
});

test('ICS is valid: CRLF, escaped, folded at 75 octets without splitting characters', () => {
  const w = eventWindow({ start: '2027-01-15T19:00:00+03:00' });
  const ics = buildIcs({ uid: 'x@y', title: 'حفل; خطوبة, سعيدة', ...w, details: 'سطر\nثانٍ '.repeat(20), location: 'قاعة', reminderMinutes: 60, now: new Date(0) });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.match(ics, /SUMMARY:حفل\; خطوبة\\, سعيدة/);
  assert.match(ics, /TRIGGER:-PT60M/);
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.equal(escapeIcsText('a\\b'), 'a\\\\b');
  const folded = foldIcsLine('ع'.repeat(100));
  assert.equal(folded.split('\r\n ').join('').replace(/^ /, ''), 'ع'.repeat(100));
});

test('maps link', () => {
  assert.equal(mapsUrl({ mapsUrl: 'https://maps.app.goo.gl/x' }), 'https://maps.app.goo.gl/x');
  assert.equal(mapsUrl({ coordinates: { lat: 24.7, lng: 46.6 } }), 'https://www.google.com/maps/dir/?api=1&destination=24.7,46.6');
  assert.match(mapsUrl({ name: 'قاعة', address: 'الرياض' }), /query=/);
  assert.equal(mapsUrl({}), '');
});

test('RSVP configuration', () => {
  assert.equal(isRsvpConfigured({ enabled: true, provider: '', endpoint: '' }), false);
  assert.equal(isRsvpConfigured({ enabled: true, provider: 'webhook', endpoint: 'http://evil.example' }), false);
  assert.equal(isRsvpConfigured({ enabled: true, provider: 'webhook', endpoint: 'https://api.example/rsvp' }), true);
  assert.equal(isRsvpConfigured({ enabled: false, provider: 'webhook', endpoint: 'https://api.example/rsvp' }), false);
});

test('RSVP payload drops companions when declining', () => {
  const p = buildPayload({ name: '  سارة ', attending: 'no', companions: '3', message: '' }, { now: new Date(0) });
  assert.deepEqual(p, { name: 'سارة', attending: 'no', companions: 0, message: '', invitedAs: '', event: '', submittedAt: '1970-01-01T00:00:00.000Z' });
});

const rsvp = { enabled: true, provider: 'google-apps-script', endpoint: 'https://script.google.com/macros/s/x/exec' };
const ok = (body, status = 200) => async () => new Response(JSON.stringify(body), { status });

test('RSVP succeeds only on a successful answer', async () => {
  let seen;
  await submitRsvp(rsvp, { name: 'x' }, { fetchImpl: async (url, init) => ((seen = init), new Response('{"ok":true}')) });
  assert.equal(seen.headers['Content-Type'], 'text/plain;charset=utf-8');
  await assert.rejects(submitRsvp(rsvp, {}, { fetchImpl: ok({ ok: false }) }), RsvpError);
  await assert.rejects(submitRsvp(rsvp, {}, { fetchImpl: ok({}, 500) }), RsvpError);
  await assert.rejects(submitRsvp(rsvp, {}, { fetchImpl: async () => { throw new TypeError('offline'); } }), RsvpError);
  await assert.rejects(submitRsvp({ enabled: true }, {}, { fetchImpl: ok({ ok: true }) }), (e) => e.retryable === false);
});

test('gallery tiles always close the grid', () => {
  const cells = (n) => Array.from({ length: n }, (_, i) => ({ tall: 2, square: 1, wide: 2 })[tileShape(i, n)]).reduce((a, b) => a + b, 0);
  for (let n = 1; n <= 13; n++) assert.equal(cells(n) % 2, 0, `n=${n}`);
});

test('personal links carry the guest name and survive a round trip', () => {
  const link = guestLink('https://example.com/Identity/invitation/?x=1#a', 'عائلة الأستاذ فلان');
  assert.equal(new URL(link).pathname, '/Identity/invitation/');
  assert.equal(readGuest(new URL(link).search).name, 'عائلة الأستاذ فلان');
  assert.equal(readGuest('?name=سارة').name, 'سارة');
  assert.equal(guestLink('https://example.com/', ''), 'https://example.com/');
});

test('WhatsApp numbers and messages', () => {
  assert.equal(normalisePhone('010 1234 5678'), '201012345678');
  assert.equal(normalisePhone('+20 101 234 5678'), '201012345678');
  assert.equal(normalisePhone('٠١٠١٢٣٤٥٦٧٨'), '201012345678');
  assert.equal(normalisePhone('00966501234567'), '966501234567');
  assert.equal(normalisePhone('12345'), '');
  assert.equal(whatsappUrl('أهلًا', '201012345678'), 'https://wa.me/201012345678?text=%D8%A3%D9%87%D9%84%D9%8B%D8%A7');
  assert.equal(fillTemplate('{الاسم}: {الرابط}', { name: 'سارة', link: 'L' }), 'سارة: L');
  assert.deepEqual(parseGuestList('عائلة فلان، 01012345678\n\n  سارة  '), [
    { name: 'عائلة فلان', phone: '01012345678' },
    { name: 'سارة', phone: '' },
  ]);
});

test('assets/engagement.ics matches config.js (run npm run ics after changing the event)', () => {
  const strip = (t) => t.replace(/DTSTAMP:\S+/, '');
  const onDisk = readFileSync(new URL('../assets/engagement.ics', import.meta.url), 'utf8');
  assert.equal(strip(onDisk), strip(configIcs(config, { url: 'https://khaledmohamedagwa1.github.io/Identity/invitation/' })));
});
