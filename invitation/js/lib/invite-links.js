/** Personal invitation links and WhatsApp messages. Pure functions, unit-tested. */

/** https://site/  +  'عائلة فلان'  →  https://site/?to=عائلة+فلان (encoded) */
export function guestLink(base, name) {
  const url = new URL(base);
  url.search = '';
  url.hash = '';
  const clean = String(name ?? '').trim();
  if (clean) url.searchParams.set('to', clean);
  return url.href;
}

/**
 * Digits for wa.me in international form, or '' when it cannot be a full number.
 * Egyptian mobile numbers written locally (01xxxxxxxxx) get the 20 country code.
 */
export function normalisePhone(value) {
  let digits = String(value ?? '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (/^01[0125]\d{8}$/.test(digits)) digits = `2${digits}`;
  return digits.length >= 10 && digits.length <= 15 && !digits.startsWith('0') ? digits : '';
}

export function whatsappUrl(text, phone = '') {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function fillTemplate(template, { name, link }) {
  return String(template)
    .replaceAll('{الاسم}', name || 'ضيفنا العزيز')
    .replaceAll('{الرابط}', link);
}

/** One guest per line, optionally followed by a comma (Arabic or Latin) and a phone number. */
export function parseGuestList(text) {
  return String(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = /^(.*?)[،,]\s*([+\d٠-٩][\d٠-٩\s\-()+]{6,})$/.exec(line);
      return m ? { name: m[1].trim(), phone: m[2].trim() } : { name: line, phone: '' };
    });
}
