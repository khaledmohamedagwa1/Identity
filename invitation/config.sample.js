/**
 * DEMO DATA, used only by  index.html?preview=sample  to show every chapter.
 * Names stay as placeholders on purpose. The date is always 30 days from today and the
 * photos are drawn placeholders, so none of this can be mistaken for the real event.
 * The live invitation reads config.js, never this file.
 */
import base from './config.js';
import { placeholderPhoto } from './js/lib/placeholder.js';

function demoStart() {
  // 30 days from now at 19:30, written with a fixed +03:00 offset.
  const d = new Date(Date.now() + 30 * 864e5);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T19:30:00+03:00`;
}

function demoDeadline() {
  const d = new Date(Date.now() + 20 * 864e5);
  return d.toISOString().slice(0, 10);
}

const start = demoStart();

export default {
  ...base,
  preview: true,
  couple: {
    ...base.couple,
    groom: { name: '[اسم العريس]', family: '[سطر العائلة، اختياري]' },
    bride: { name: '[اسم العروس]', family: '[سطر العائلة، اختياري]' },
    monogram: '',
    photo: { ...placeholderPhoto('صورة الخطيبين', 1200, 1500, 0), alt: 'مكان صورة الخطيبين' },
  },
  event: { ...base.event, start, end: '', timeZone: 'Asia/Riyadh' },
  venue: {
    name: '[اسم القاعة]',
    address: '[الحي، الشارع، المدينة]',
    mapsUrl: '',
    coordinates: null,
    note: '[ملاحظة اختيارية: المواقف أو المدخل]',
  },
  schedule: [
    { time: '19:30', title: 'استقبال الضيوف', description: '[وصف اختياري]' },
    { time: '20:15', title: 'قراءة الفاتحة', description: '' },
    { time: '20:45', title: 'تلبيس الشبكة', description: '[وصف اختياري]' },
    { time: '21:30', title: 'الضيافة والتهاني', description: '' },
  ],
  gallery: {
    title: 'لحظاتنا',
    items: [
      { ...placeholderPhoto('١', 1200, 1600, 1), caption: '[تعليق اختياري]' },
      { ...placeholderPhoto('٢', 1200, 900, 2) },
      { ...placeholderPhoto('٣', 1200, 1500, 3), caption: '[تعليق اختياري]' },
      { ...placeholderPhoto('٤', 1200, 1200, 4) },
      { ...placeholderPhoto('٥', 1200, 900, 5) },
    ],
  },
  calendar: { ...base.calendar, icsUrl: '' }, // demo date changes daily: generate the file in the page
  rsvp: { ...base.rsvp, enabled: true, deadline: demoDeadline(), maxCompanions: 3 },
  faq: [
    { question: 'هل يمكن اصطحاب الأطفال؟', answer: '[اكتب الإجابة في config.js]' },
    { question: 'ما اللباس المناسب للحفل؟', answer: '[اكتب الإجابة في config.js]' },
    { question: 'هل تتوفر مواقف للسيارات؟', answer: '[اكتب الإجابة في config.js]' },
  ],
};
