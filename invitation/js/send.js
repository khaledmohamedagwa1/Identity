/** The couple's sending desk: personal links (?to=<name>) and WhatsApp messages. */
import config from '../config.js';
import { h } from './lib/dom.js';
import { guestLink, normalisePhone, whatsappUrl, fillTemplate, parseGuestList } from './lib/invite-links.js';

const { groom, bride } = config.couple;
const DEFAULT_TEMPLATE = `السلام عليكم ورحمة الله
{الاسم}، يسعدنا ويشرّفنا دعوتكم لحفل خطوبة ${groom.name} و${bride.name}.
رسالتكم الخاصة بانتظاركم هنا:
{الرابط}`;
const KEY = 'secret-letter:send-template';
const base = new URL('./', window.location.href).href;

const $ = (id) => document.getElementById(id);
const guest = $('guest');
const phone = $('phone');
const template = $('template');
const list = $('list');

const store = {
  get: () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set: (v) => {
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* private mode */
    }
  },
};
template.value = store.get() || DEFAULT_TEMPLATE;

function message(name) {
  return fillTemplate(template.value, { name, link: guestLink(base, name) });
}

function renderOne() {
  const name = guest.value.trim();
  const link = guestLink(base, name);
  $('link').textContent = decodeURIComponent(link.replace(/\+/g, ' ')); // readable; the real link stays encoded
  $('open').href = link;
  const num = normalisePhone(phone.value);
  $('phone-hint').textContent = phone.value.trim() && !num ? 'اكتب الرقم كاملًا، مثل 01012345678 أو 9665xxxxxxxx' : num ? `سيُفتح: \u2066+${num}\u2069` : '';
  $('wa').href = whatsappUrl(message(name), num);
}

function renderList() {
  const rows = parseGuestList(list.value).map(({ name, phone: p }) => {
    const num = normalisePhone(p);
    const item = h(
      'li',
      {},
      h('span', { class: 'who' }, name, num ? h('small', { dir: 'ltr' }, `+${num}`) : null),
      h('a', { class: 'btn btn--primary', href: whatsappUrl(message(name), num), target: '_blank', rel: 'noopener' }, 'واتساب'),
    );
    item.querySelector('a').addEventListener('click', () => item.classList.add('is-sent'));
    return item;
  });
  $('rows').replaceChildren(...rows);
}

guest.addEventListener('input', renderOne);
phone.addEventListener('input', renderOne);
template.addEventListener('input', () => {
  store.set(template.value);
  renderOne();
  renderList();
});
list.addEventListener('input', renderList);
$('reset').addEventListener('click', () => {
  template.value = DEFAULT_TEMPLATE;
  store.set('');
  renderOne();
  renderList();
});
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(guestLink(base, guest.value.trim()));
    $('status').textContent = 'نُسخ الرابط';
  } catch {
    $('status').textContent = 'انسخ الرابط من المربع أعلاه';
  }
});

renderOne();
renderList();
