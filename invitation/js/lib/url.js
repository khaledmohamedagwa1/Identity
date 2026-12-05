/** Reads the personalisation parameters of the invitation link. */
export function readGuest(search = window.location.search) {
  const params = new URLSearchParams(search);
  const raw = params.get('to') ?? params.get('guest') ?? params.get('name') ?? params.get('g') ?? '';
  // Collapse whitespace, strip control characters and keep it short: it is printed on the envelope.
  const name = raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return { name };
}

export function isSamplePreview(search = window.location.search) {
  return new URLSearchParams(search).get('preview') === 'sample';
}
