/** The reply card: attendance form → sending → sealed confirmation. */
import { h, svg } from '../lib/dom.js';
import { sealSvg } from '../lib/seal.js';
import { toArabicDigits, isPastDeadline, formatDeadline } from '../lib/format.js';
import { buildPayload, isRsvpConfigured, submitRsvp } from '../lib/rsvp-client.js';

function storageKey(config) {
  const id = `${config.event.start}|${config.couple.groom.name}|${config.couple.bride.name}`;
  let hash = 0;
  for (const ch of id) hash = (Math.imul(31, hash) + ch.codePointAt(0)) | 0;
  return `secret-letter:rsvp:${(hash >>> 0).toString(36)}`;
}

/** 1 → 'مرافق', 2 → 'مرافقان', 3–10 → '٣ مرافقين', 11+ → '١١ مرافقًا'. */
export function companionsPhrase(n) {
  if (n === 1) return 'مرافق';
  if (n === 2) return 'مرافقان';
  return `${toArabicDigits(n)} ${n <= 10 ? 'مرافقين' : 'مرافقًا'}`;
}

function readSaved(key) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function choice(value, title, subtitle, icon) {
  return h(
    'label',
    { class: `choice choice--${value}` },
    h('input', { type: 'radio', name: 'attending', value, required: true }),
    h(
      'span',
      { class: 'choice-body' },
      h('span', { class: 'choice-icon', 'aria-hidden': 'true' }, icon),
      h('span', { class: 'choice-title' }, title),
      h('span', { class: 'choice-sub' }, subtitle),
    ),
  );
}

/**
 * @param {object} config
 * @param {{name: string}} guest
 * @param {{calendarActions?: () => HTMLElement | null}} opts
 */
export function createRsvp(config, guest, { calendarActions } = {}) {
  const { rsvp, event } = config;
  const key = storageKey(config);
  const root = h('div', { class: 'rsvp' });
  const configured = isRsvpConfigured(rsvp);
  const closed = isPastDeadline(rsvp.deadline, event.timeZone);

  if (!configured) {
    console.warn(
      '[invitation] RSVP is enabled but not connected. Set rsvp.provider and rsvp.endpoint in config.js ' +
        '(see backend/README.md). The form is shown disabled until then.',
    );
  }

  // ── Form ────────────────────────────────────────────────────────────────
  const nameInput = h('input', {
    id: 'rsvp-name',
    name: 'name',
    type: 'text',
    autocomplete: 'name',
    maxlength: 80,
    required: true,
    value: guest.name || '',
    'aria-describedby': 'rsvp-name-error',
  });
  const nameError = h('p', { id: 'rsvp-name-error', class: 'field-error', hidden: true });

  const attendance = h(
    'fieldset',
    { class: 'field choices', 'aria-describedby': 'rsvp-att-error' },
    h('legend', {}, 'هل ستشاركوننا الفرحة؟'),
    h(
      'div',
      { class: 'choices-row' },
      choice('yes', 'سأحضر بإذن الله', 'بكل سرور', '✦'),
      choice('no', 'أعتذر عن الحضور', 'مع خالص الدعاء', '❀'),
    ),
    h('p', { id: 'rsvp-att-error', class: 'field-error', hidden: true }),
  );
  const attendanceError = attendance.querySelector('.field-error');

  const max = Math.max(0, Math.floor(Number(rsvp.maxCompanions) || 0));
  const companionsInput = h('input', {
    id: 'rsvp-companions',
    name: 'companions',
    type: 'number',
    inputmode: 'numeric',
    min: 0,
    max,
    value: 0,
    'aria-label': 'عدد المرافقين',
  });
  const step = (delta) => () => {
    const next = Math.min(max, Math.max(0, (Number(companionsInput.value) || 0) + delta));
    companionsInput.value = String(next);
    companionsOut.textContent = toArabicDigits(next);
  };
  const companionsOut = h('output', { class: 'stepper-value', for: 'rsvp-companions', 'aria-hidden': 'true' }, '٠');
  companionsInput.addEventListener('input', () => {
    companionsOut.textContent = toArabicDigits(Math.min(max, Math.max(0, Number(companionsInput.value) || 0)));
  });
  const companions =
    max > 0
      ? h(
          'div',
          { class: 'field field--companions', hidden: true },
          h('label', { for: 'rsvp-companions' }, 'عدد المرافقين'),
          h(
            'div',
            { class: 'stepper' },
            h('button', { type: 'button', class: 'stepper-btn', 'aria-label': 'زيادة', onclick: step(1) }, '+'),
            companionsOut,
            companionsInput,
            h('button', { type: 'button', class: 'stepper-btn', 'aria-label': 'إنقاص', onclick: step(-1) }, '−'),
          ),
          h('p', { class: 'field-hint' }, `حتى ${toArabicDigits(max)} ${max === 1 ? 'مرافق' : max === 2 ? 'مرافقَين' : 'مرافقين'}`),
        )
      : null;

  const messageInput = h('textarea', { id: 'rsvp-message', name: 'message', rows: 3, maxlength: 500, placeholder: 'كلمة تهنئة أو دعاء…' });
  const counter = h('span', { class: 'field-hint counter' }, '٠ / ٥٠٠');
  messageInput.addEventListener('input', () => {
    counter.textContent = `${toArabicDigits(messageInput.value.length)} / ٥٠٠`;
  });

  const formError = h('p', { class: 'form-error', role: 'alert', hidden: true });
  const submit = h('button', { type: 'submit', class: 'btn btn--seal' }, h('span', { class: 'btn-label' }, 'أرسل الرد'));

  const notices = [];
  if (closed) notices.push(h('p', { class: 'rsvp-notice' }, 'انتهت مهلة تأكيد الحضور. يسعدنا تواصلكم معنا مباشرة.'));
  else if (!configured)
    notices.push(
      h(
        'p',
        { class: 'rsvp-notice' },
        'سيُفتح تأكيد الحضور قريبًا.',
        config.preview ? h('small', {}, ' (معاينة: اضبط rsvp.provider و rsvp.endpoint في config.js)') : null,
      ),
    );
  else if (rsvp.deadline) notices.push(h('p', { class: 'rsvp-deadline' }, `نرجو التكرم بالرد قبل ${formatDeadline(rsvp.deadline)}`));

  const fields = h(
    'fieldset',
    { class: 'form-body', disabled: closed || !configured },
    h('div', { class: 'field' }, h('label', { for: 'rsvp-name' }, 'الاسم الكريم'), nameInput, nameError),
    attendance,
    companions,
    h('div', { class: 'field' }, h('label', { for: 'rsvp-message' }, 'رسالة للخطيبين', h('small', {}, ' (اختياري)')), messageInput, counter),
    // Honeypot: invisible to people, tempting to bots.
    h('div', { class: 'hp', 'aria-hidden': 'true' }, h('label', {}, 'Website', h('input', { name: 'website', tabindex: -1, autocomplete: 'off' }))),
    formError,
    submit,
  );

  const form = h('form', { class: 'reply-card', novalidate: true }, h('p', { class: 'reply-intro' }, 'يسعدنا أن نعرف إن كنتم ستشاركوننا'), notices, fields);

  form.addEventListener('change', (e) => {
    if (e.target.name === 'attending') {
      attendanceError.hidden = true;
      if (companions) companions.hidden = e.target.value !== 'yes';
    }
  });
  nameInput.addEventListener('input', () => (nameError.hidden = true));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.hidden = true;
    const data = new FormData(form);
    if (data.get('website')) return; // bot

    let valid = true;
    if (String(data.get('name') ?? '').trim().length < 2) {
      nameError.textContent = 'نرجو كتابة الاسم.';
      nameError.hidden = false;
      nameInput.setAttribute('aria-invalid', 'true');
      valid = false;
    } else nameInput.removeAttribute('aria-invalid');
    if (!data.get('attending')) {
      attendanceError.textContent = 'نرجو اختيار الحضور أو الاعتذار.';
      attendanceError.hidden = false;
      valid = false;
    }
    if (!valid) {
      form.querySelector('[aria-invalid="true"], .field-error:not([hidden])')?.closest('.field')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }

    const payload = buildPayload(
      { name: data.get('name'), attending: data.get('attending'), companions: data.get('companions'), message: data.get('message') },
      { invitedAs: guest.name, eventTitle: event.title },
    );

    fields.disabled = true;
    submit.classList.add('is-loading');
    submit.querySelector('.btn-label').textContent = 'جارٍ الإرسال…';
    try {
      await submitRsvp(rsvp, payload);
      const saved = { name: payload.name, attending: payload.attending, companions: payload.companions, at: payload.submittedAt };
      try {
        localStorage.setItem(key, JSON.stringify(saved));
      } catch {
        /* private mode: confirmation still shows */
      }
      showConfirmation(saved, { fresh: true });
    } catch (err) {
      console.error('[invitation] RSVP failed', err, err.cause);
      formError.textContent = err.message;
      formError.hidden = false;
    } finally {
      fields.disabled = false;
      submit.classList.remove('is-loading');
      submit.querySelector('.btn-label').textContent = 'أرسل الرد';
    }
  });

  // ── Confirmation ───────────────────────────────────────────────────────
  function showConfirmation(saved, { fresh = false } = {}) {
    const attending = saved.attending === 'yes';
    const first = saved.name.split(' ')[0];
    const card = h(
      'div',
      { class: `reply-card reply-card--done${fresh ? ' is-fresh' : ''}`, tabindex: -1 },
      h('div', { class: 'stamp', 'aria-hidden': 'true' }, svg(sealSvg({ monogram: config.couple.monogram, id: 'stamp' }))),
      h('p', { class: 'done-kicker' }, fresh ? 'وصلنا ردّك' : 'ردّك محفوظ لدينا'),
      h('h3', { class: 'done-title' }, attending ? `ننتظرك بشوق يا ${first}` : `شكرًا للطفك يا ${first}`),
      h(
        'p',
        { class: 'done-text' },
        attending
          ? saved.companions > 0
            ? `سعداء بحضورك ومعك ${companionsPhrase(saved.companions)}. ستكتمل فرحتنا بكم.`
            : 'سيكتمل بحضورك جمال هذه الليلة.'
          : 'سنفتقد حضورك، وتبقى دعواتك أجمل هدية لنا.',
      ),
      attending && calendarActions ? calendarActions() : null,
      h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => showForm(saved) }, 'تعديل الرد'),
    );
    root.replaceChildren(card);
    if (fresh) card.focus({ preventScroll: true });
  }

  function showForm(saved) {
    if (saved) {
      nameInput.value = saved.name;
      const radio = form.querySelector(`input[name="attending"][value="${saved.attending}"]`);
      if (radio) radio.checked = true;
      if (companions) {
        companions.hidden = saved.attending !== 'yes';
        companionsInput.value = String(saved.companions);
        companionsOut.textContent = toArabicDigits(saved.companions);
      }
    }
    root.replaceChildren(form);
  }

  const saved = configured ? readSaved(key) : null;
  if (saved && !closed) showConfirmation(saved);
  else root.append(form);
  return root;
}
