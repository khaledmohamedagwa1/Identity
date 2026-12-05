// Full guest journey in a real browser (phone + desktop). Run: npm run test:e2e
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { serve } from './serve.mjs';

let server, browser, base;
before(async () => {
  server = await serve();
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function openEnvelope(page) {
  await page.locator('.seal').click({ force: true }); // the envelope floats, so it is never "stable"
  await page.locator('#letter').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('#envelope-scene').waitFor({ state: 'detached', timeout: 10000 });
}

/** Points the RSVP at a test endpoint by rewriting config.js as it is served. */
async function connectRsvp(page, handler) {
  await page.route('**/config.js', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace(/provider: '[^']*',/, "provider: 'webhook',").replace(/endpoint: '[^']*',/, "endpoint: 'https://rsvp.test/hook',");
    await route.fulfill({ response: res, body });
  });
  await page.route('https://rsvp.test/**', handler);
}

test('phone: envelope → letter → RSVP (failure, then success) → saved reply', async () => {
  const ctx = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let calls = 0;
  let payload;
  await connectRsvp(page, (r) => {
    calls++;
    payload = JSON.parse(r.request().postData());
    return calls === 1 ? r.fulfill({ status: 500, body: '{"ok":false}' }) : r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });

  await page.goto(`${base}?preview=sample&to=${encodeURIComponent('سارة')}`);
  assert.equal(await page.locator('.env-address-name').textContent(), 'سارة');
  await openEnvelope(page);

  const ids = await page.$$eval('section[id]', (s) => s.map((x) => x.id));
  assert.deepEqual(ids, ['beginning', 'date', 'place', 'schedule', 'moments', 'rsvp', 'faq']);
  assert.match(await page.locator('.verse-text').textContent(), /قُلُوبِهِمْ/);
  assert.equal(await page.locator('.cd-unit').count(), 4);
  const [scrollW, innerW] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(scrollW <= innerW, 'no horizontal scroll');

  await page.locator('#rsvp').scrollIntoViewIfNeeded();
  await page.fill('#rsvp-name', '');
  await page.click('.btn--seal');
  assert.equal(await page.locator('.field-error:not([hidden])').count(), 2);
  assert.equal(calls, 0, 'invalid form is not sent');

  await page.fill('#rsvp-name', 'سارة أحمد');
  await page.click('.choice--yes');
  await page.click('.stepper-btn[aria-label="زيادة"]');
  await page.click('.btn--seal');
  await page.locator('.form-error:not([hidden])').waitFor();
  assert.equal(await page.locator('.reply-card--done').count(), 0, 'a failed send never shows the confirmation');

  await page.click('.btn--seal');
  await page.locator('.reply-card--done').waitFor();
  assert.equal(payload.name, 'سارة أحمد');
  assert.equal(payload.attending, 'yes');
  assert.equal(payload.companions, 1);
  assert.equal(payload.invitedAs, 'سارة');

  await page.reload();
  await page.locator('.skip-link').focus();
  await page.keyboard.press('Enter');
  await page.locator('.reply-card--done .done-kicker').waitFor();
  assert.match(await page.locator('.done-kicker').textContent(), /محفوظ/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('live config: date without a time, optional chapters hidden, RSVP sent to FormSubmit', async () => {
  const page = await browser.newPage({ ...devices['iPhone 13'] });
  let sent;
  await page.route('https://formsubmit.co/**', (r) => {
    sent = { url: r.request().url(), body: JSON.parse(r.request().postData()) };
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":"true"}' });
  });
  await page.goto(base);
  await openEnvelope(page);
  const ids = await page.$$eval('section[id]', (s) => s.map((x) => x.id));
  assert.deepEqual(ids, ['beginning', 'date', 'place', 'rsvp']);
  assert.equal(await page.locator('.date-day').textContent(), '٢٦');
  assert.match(await page.locator('.date-time-value--tba').textContent(), /قريبًا/);
  await page.locator('#date .cal-menu summary').click();
  const icsHref = await page.locator('#date .cal-option:not([target])').getAttribute('href');
  assert.equal(icsHref, 'assets/engagement.ics');
  const ics = await (await page.request.get(base + icsHref)).text();
  assert.match(ics, /DTSTART;VALUE=DATE:20261226\r\nDTEND;VALUE=DATE:20261227/);
  await page.fill('#rsvp-name', 'ضيف تجريبي');
  await page.click('.choice--no');
  await page.click('.btn--seal');
  await page.locator('.reply-card--done').waitFor();
  assert.equal(sent.url, 'https://formsubmit.co/ajax/khaledagwa88@gmail.com');
  assert.equal(sent.body['الحضور'], 'معتذر');
  await page.close();
});

test('desktop: calendar links carry the event in UTC', async () => {
  const page = await browser.newPage({ viewport: { width: 1366, height: 860 } });
  await page.goto(`${base}?preview=sample`);
  await openEnvelope(page);
  await page.locator('#date .cal-menu summary').click();
  const google = new URL(await page.locator('#date .cal-option[target]').getAttribute('href'));
  assert.match(google.searchParams.get('dates'), /^\d{8}T163000Z\/\d{8}T193000Z$/);
  const ics = decodeURIComponent((await page.locator('#date .cal-option[download]').getAttribute('href')).split(',')[1]);
  assert.match(ics, /BEGIN:VEVENT[\s\S]*DTSTART:\d{8}T163000Z/);
  await page.close();
});
