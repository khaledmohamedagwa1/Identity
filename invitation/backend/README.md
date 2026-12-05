# RSVP backend

The reply card sends each answer to the endpoint set in `config.js → rsvp`. The guest sees the
sealed confirmation **only after the endpoint answers successfully**. A failure shows an error
and keeps the form, so nothing is faked. With no endpoint set, the form is shown disabled with
"سيُفتح تأكيد الحضور قريبًا".

Code: `js/lib/rsvp-client.js` (the integration point).

## Option A: Google Sheets (recommended, free)

See the steps at the top of [`google-apps-script.gs`](google-apps-script.gs). Then:

```js
rsvp: { enabled: true, provider: 'google-apps-script', endpoint: 'https://script.google.com/macros/s/…/exec', maxCompanions: 2 }
```

The request is sent as `text/plain` JSON, a "simple" CORS request that Apps Script can answer.

## Option B: Formspree

Create a form at formspree.io, then:

```js
rsvp: { enabled: true, provider: 'formspree', endpoint: 'https://formspree.io/f/<id>' }
```

## Option C: your own endpoint

```js
rsvp: { enabled: true, provider: 'webhook', endpoint: 'https://api.example.com/rsvp' }
```

Your endpoint receives `POST` with `Content-Type: application/json`. It must allow CORS from the
invitation's origin (including the `OPTIONS` preflight) and answer any `2xx`. A JSON body with
`"ok": false` counts as a failure.

## Payload

```json
{
  "name": "…",
  "attending": "yes",          // or "no"
  "companions": 2,             // always 0 when attending is "no"
  "message": "…",              // optional, up to 500 characters
  "invitedAs": "…",            // the ?to= name from the link, if any
  "event": "حفل خطوبة",
  "submittedAt": "2027-01-01T18:00:00.000Z"
}
```

The browser remembers a successful reply (localStorage), so guests who come back see "ردّك محفوظ
لدينا" and can change their answer. A changed answer is sent as a new row; the latest row per
name is the current one.
