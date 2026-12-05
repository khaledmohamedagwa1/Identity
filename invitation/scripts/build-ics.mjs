// Writes assets/engagement.ics from config.js. Run after changing the date, time or venue: npm run ics
import { writeFile } from 'node:fs/promises';
import config from '../config.js';
import { configIcs } from '../js/lib/calendar.js';

export const SITE_URL = 'https://khaledmohamedagwa1.github.io/Identity/invitation/';
const ics = configIcs(config, { url: SITE_URL });
if (!ics) {
  console.error('config.js has no event.start: nothing to write');
  process.exit(1);
}
await writeFile(new URL('../assets/engagement.ics', import.meta.url), ics);
console.log('assets/engagement.ics written');
