# الرسالة السرّية · The Secret Letter

An Arabic-first digital engagement invitation, built mobile-first for guests who open the link from WhatsApp.

Guests first find a sealed ivory envelope addressed to them. They tap the burgundy wax seal: it cracks, the flap lifts, the
letter rises out, and the paper unfolds to fill the screen and becomes the invitation. The letter then reads as a story
in chapters, and ends back in the candle-lit night where the envelope was found.

| Chapter | Content | Shown when |
| --- | --- | --- |
| Envelope | Personal addressee (`?to=`), interactive wax seal, monogram or botanical emblem | always |
| Opening | Basmala, Surat Ar-Rum 21, inked in word by word | always |
| البداية (the beginning) | Names, optional family lines, optional photo in an arch frame, announcement | always |
| الموعد (the date) | Weekday, date, Hijri date, time in the venue's zone, live countdown, add to calendar | date set (otherwise "سيُعلن الموعد قريبًا") |
| المكان (the place) | Venue, address, note, Google Maps directions | always |
| برنامج الأمسية (the evening's programme) | Timeline of the evening | `schedule` not empty |
| لحظاتنا (our moments) | Editorial photo collage with swipeable lightbox | `gallery.items` not empty |
| بطاقة الرد (the reply card) | Name, attendance, companions, message; sealed confirmation | `rsvp.enabled` |
| أسئلة (questions) | Practical FAQ | `faq` not empty |
| Closing | Closing message, prayer, signature seal, share button | always |

Wedding-only sections (zaffa, dinner, accommodation, gift registry) are deliberately absent.

## Edit the invitation

Everything lives in **[`config.js`](config.js)**. Values in `[brackets]` are placeholders. Nothing real has been
invented: names, date, venue and photos are yours to fill in.

Also edit the `<meta property="og:…">` tags in `index.html`: WhatsApp builds the link preview without running JavaScript.
`og:image` should be an absolute `https://` URL once the site is hosted. `assets/og-cover.jpg` is a ready-made envelope image.

### Personal links

```
https://your-site/?to=عائلة%20الأستاذ%20فلان
```

The envelope reads «إلى عائلة الأستاذ فلان», and the RSVP name is pre-filled and stored as `invitedAs`. The share button
always shares the plain link without the name.

### RSVP

Choose a backend in `config.js → rsvp`. Google Sheets via Apps Script is free and takes five minutes: see
[`backend/README.md`](backend/README.md). Until an endpoint is set, the form is shown disabled with «سيُفتح تأكيد الحضور
قريبًا». A reply is confirmed only after the server accepts it; failures show an error and let the guest retry.

### Photos

Put files in `assets/photos/` and list them in `config.js` with their real `width`/`height`. That avoids layout jumps.
Export JPEG/WebP at about 1200 px on the long side (about 150 to 250 KB each). You can also pass a `srcset`. Gallery
photos load lazily.

## Preview and test

No build step. ES modules need to be served over HTTP (not `file://`):

```bash
npm start                      # http://127.0.0.1:8080/  (any static server works too)
# http://127.0.0.1:8080/?preview=sample   ← every chapter with clearly-labelled demo data
npm test                       # unit tests: dates, Hijri, ICS, calendar links, RSVP client, gallery layout
npm install && npm run test:e2e   # full guest journey in Chromium (phone + desktop)
```

## Deploy

Live at **https://khaled-basmala-letter.netlify.app** (Netlify). To publish changes:
`NETLIFY_AUTH_TOKEN=<token> npm run deploy`. The couple's sending page is `/send.html`.

Other static hosts work too:

Upload the folder as-is to any static host (GitHub Pages, Netlify, Cloudflare Pages, Vercel). Exclude `tests/`,
`backend/` and `node_modules/` if you like. Serve over HTTPS.

## Design system

- **Palette** (`css/tokens.css`): ivory paper `#FBF7EE`, burgundy wax `#7A1A2B`, champagne gold `#B8955A`, warm ink
  `#3B2A24`, muted sage botanicals, candle-lit night `#2B1216` for the opening and closing scenes.
- **Type**: Aref Ruqaa (display, names, calligraphic headings), Amiri (body and the verse), El Messiri (UI, numerals).
- **Botanicals** are generated line art (`js/lib/botanical.js`). They draw themselves in as they scroll into view. The
  wax seal is generated too (`js/lib/seal.js`) and pressed with the monogram when one is set.
- **Motion** uses only `transform`, `opacity` and one `clip-path` for smooth playback on mid-range phones. It respects
  `prefers-reduced-motion`. Countdown timers pause in background tabs.

## Structure

```
index.html            page shell and link-preview tags
config.js             ← all invitation content
config.sample.js      demo data for ?preview=sample
css/                  tokens · base · envelope scene · chapters
js/main.js            boot: config → envelope → letter
js/components/        envelope, chapters, countdown, rsvp, gallery, music
js/lib/               dom builder, Arabic formatting, calendar/ICS, RSVP client, botanical & seal art
backend/              Google Apps Script receiver + RSVP integration docs
tests/                unit tests, browser journey, local static server
```

Note: the design brief's reference site (`mithaq-invitation.com`) could not be reached from the build environment, so
the features follow the written brief. No visual design, layout or asset was taken from it.
