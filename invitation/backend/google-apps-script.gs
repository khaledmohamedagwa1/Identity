/**
 * RSVP receiver for The Secret Letter, as a Google Apps Script web app writing to a Google Sheet.
 *
 * Setup (about 5 minutes, free):
 *  1. Create a Google Sheet. Extensions → Apps Script. Replace the code with this file. Save.
 *  2. Deploy → New deployment → type "Web app".
 *       Execute as: Me          Who has access: Anyone
 *  3. Copy the web app URL (ends in /exec) into config.js:
 *       rsvp: { enabled: true, provider: 'google-apps-script', endpoint: '<the /exec URL>', … }
 *  4. Open the invitation and send a test reply: a row appears in the "RSVP" sheet.
 *
 * After editing this script, publish a NEW VERSION of the deployment (Deploy → Manage deployments
 * → edit → Version: New) so the same URL serves the new code.
 */
const SHEET_NAME = 'RSVP';
const HEADERS = ['Received at', 'Name', 'Attending', 'Companions', 'Message', 'Invited as (?to=)', 'Event', 'Sent at (guest clock)'];

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const name = clean(data.name, 80);
    if (name.length < 2) return json({ ok: false, error: 'name_required' });
    const attending = data.attending === 'yes' ? 'yes' : 'no';
    const companions = attending === 'yes' ? Math.max(0, Math.min(20, parseInt(data.companions, 10) || 0)) : 0;

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet().appendRow([
        new Date(),
        name,
        attending === 'yes' ? 'سيحضر' : 'معتذر',
        companions,
        clean(data.message, 500),
        clean(data.invitedAs, 60),
        clean(data.event, 80),
        clean(data.submittedAt, 40),
      ]);
    } finally {
      lock.releaseLock();
    }
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: 'server_error' });
  }
}

/** Lets you open the /exec URL in a browser to check the deployment is live. */
function doGet() {
  return json({ ok: true, service: 'secret-letter-rsvp' });
}

function sheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let s = book.getSheetByName(SHEET_NAME);
  if (!s) {
    s = book.insertSheet(SHEET_NAME);
    s.appendRow(HEADERS);
    s.setFrozenRows(1);
    s.setRightToLeft(true);
  }
  return s;
}

/** Strips control characters and a leading = + - @ so a reply can never become a spreadsheet formula. */
function clean(value, max) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/^[=+\-@\s]+/, '')
    .trim()
    .slice(0, max);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
