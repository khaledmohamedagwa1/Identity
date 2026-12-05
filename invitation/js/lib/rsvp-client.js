/**
 * ───────── RSVP INTEGRATION POINT ─────────
 * Sends a reply to the backend chosen in config.rsvp. A reply only counts as sent when the
 * backend answers successfully. Every failure is reported to the guest; nothing is faked.
 *
 * Providers
 *   google-apps-script  POST text/plain JSON (a "simple" request: no CORS preflight, which Apps Script
 *                       cannot answer) to the web app /exec URL. Expects {"ok": true}. See backend/.
 *   formspree           POST JSON to https://formspree.io/f/<id> with Accept: application/json.
 *   formsubmit          POST JSON to https://formsubmit.co/ajax/<email>: each reply arrives by email. The first
 *                       reply triggers an activation email that must be confirmed once. Expects {"success": "true"}.
 *   webhook             POST JSON to any endpoint; any 2xx is success; {"ok": false} is a failure.
 */
export const PROVIDERS = ['google-apps-script', 'formspree', 'formsubmit', 'webhook'];

export class RsvpError extends Error {
  constructor(message, { cause, retryable = true } = {}) {
    super(message, { cause });
    this.name = 'RsvpError';
    this.retryable = retryable;
  }
}

export function isRsvpConfigured(rsvp) {
  if (!rsvp?.enabled || !PROVIDERS.includes(rsvp.provider)) return false;
  try {
    const url = new URL(rsvp.endpoint);
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    return url.protocol === 'https:' || (local && url.protocol === 'http:');
  } catch {
    return false;
  }
}

export function buildPayload(form, { invitedAs = '', eventTitle = '', now = new Date() } = {}) {
  return {
    name: String(form.name ?? '').trim().slice(0, 80),
    attending: form.attending === 'yes' ? 'yes' : 'no',
    companions: form.attending === 'yes' ? Math.max(0, Number(form.companions) || 0) : 0,
    message: String(form.message ?? '').trim().slice(0, 500),
    invitedAs: String(invitedAs ?? '').slice(0, 60),
    event: eventTitle,
    submittedAt: now.toISOString(),
  };
}

function requestFor(provider, endpoint, payload) {
  switch (provider) {
    case 'google-apps-script':
      return [endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), redirect: 'follow' }];
    case 'formspree':
      return [
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...payload, _subject: `RSVP: ${payload.name} (${payload.attending})` }),
        },
      ];
    case 'formsubmit':
      return [
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            الاسم: payload.name,
            الحضور: payload.attending === 'yes' ? 'سيحضر' : 'معتذر',
            المرافقون: payload.companions,
            الرسالة: payload.message,
            'مدعو باسم': payload.invitedAs,
            _subject: `تأكيد حضور: ${payload.name} (${payload.attending === 'yes' ? 'سيحضر' : 'معتذر'})`,
            _template: 'table',
            _captcha: 'false',
          }),
        },
      ];
    default:
      return [endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) }];
  }
}

export async function submitRsvp(rsvp, payload, { fetchImpl = globalThis.fetch, timeoutMs = 15000 } = {}) {
  if (!isRsvpConfigured(rsvp)) {
    throw new RsvpError('لم يُضبط استقبال الردود بعد.', { retryable: false });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const [url, init] = requestFor(rsvp.provider, rsvp.endpoint, payload);

  let response;
  try {
    response = await fetchImpl(url, { ...init, signal: controller.signal });
  } catch (cause) {
    throw new RsvpError(
      cause?.name === 'AbortError' ? 'استغرق الإرسال وقتًا أطول من المتوقع. حاول مرة أخرى.' : 'تعذّر الاتصال. تأكد من الإنترنت وحاول مرة أخرى.',
      { cause },
    );
  } finally {
    clearTimeout(timer);
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (/activat/i.test(body?.message ?? '')) {
    // FormSubmit: the receiving email has not confirmed its activation link yet.
    throw new RsvpError('استقبال الردود لم يُفعَّل بعد. حاول مرة أخرى لاحقًا.', { cause: new Error(body.message) });
  }
  if (!response.ok || body?.ok === false || body?.success === false || body?.success === 'false') {
    throw new RsvpError('لم يصل ردّك بسبب خطأ في الخادم. حاول مرة أخرى بعد قليل.', {
      cause: new Error(`HTTP ${response.status}: ${JSON.stringify(body)}`),
    });
  }
  return body ?? { ok: true };
}
