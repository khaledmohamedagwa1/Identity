/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  THE SECRET LETTER: invitation configuration
 * ─────────────────────────────────────────────────────────────────────────────
 *  Every name, date, place and photo in the invitation comes from this file.
 *  Values in [square brackets] are placeholders: replace them before sharing.
 *
 *  Optional chapters disappear on their own when left empty:
 *    couple.photo, schedule, gallery.items, faq, music, rsvp (enabled: false).
 *
 *  Personal links: add ?to=<guest name> to the URL to address the envelope to
 *  one guest and prefill their RSVP, e.g.  https://example.com/?to=عائلة%20فلان
 *
 *  To preview every chapter with demo data, open  index.html?preview=sample
 * ─────────────────────────────────────────────────────────────────────────────
 */
export default {
  couple: {
    groom: {
      name: 'خالد',
      /** Optional line under the name, e.g. 'نجل السيد/ … حفظه الله'. Leave '' to hide. */
      family: '',
    },
    bride: {
      name: 'بسملة',
      family: '',
    },
    /** Pressed into the wax seal, e.g. two initials 'م ن' (1 to 3 letters). Empty shows a botanical emblem. */
    monogram: 'خ ب',
    /**
     * Optional couple photograph, shown inside an arch frame.
     * { src: 'assets/photos/couple.jpg', alt: '…', width: 1200, height: 1500 }
     * Give the real pixel size so the page does not jump while the photo loads.
     */
    photo: null,
  },

  /** The verse that opens the letter, with its reference. */
  verse: {
    text: '﴿وَأَلَّفَ بَيْنَ قُلُوبِهِمْ﴾',
    reference: 'سورة الأنفال – من الآية ٦٣',
  },

  event: {
    title: 'حفل خطوبة',
    /**
     * Start of the celebration as ISO 8601 WITH the venue's UTC offset, e.g. '2026-12-26T19:30:00+02:00'.
     * A bare date ('2026-12-26') means the time is not announced yet: the time line reads "يُعلن قريبًا",
     * the countdown runs to the start of that day and calendars get an all-day event.
     * Empty shows "سيُعلن الموعد قريبًا" and hides countdown and calendar.
     */
    start: '2026-12-26', // TODO: add the start time and UTC offset once known
    /** Optional end time (same format). Defaults to start + 3 hours for calendars. */
    end: '',
    /** IANA time zone of the venue, e.g. 'Asia/Riyadh', 'Africa/Cairo', 'Asia/Dubai'. Guests abroad still see venue time. */
    timeZone: 'Africa/Cairo',
    /** Also show the Hijri (Umm al-Qura) date under the Gregorian one. */
    showHijri: true,
  },

  venue: {
    name: 'قاعة سيليا',
    address: 'الجربي، رأس البر، دمياط',
    /** Paste the "Share → Copy link" URL from Google Maps. If empty, a search link is built from name + address. */
    mapsUrl: '',
    /** Optional coordinates for precise directions, e.g. { lat: 24.7136, lng: 46.6753 } */
    coordinates: null,
    /** Optional practical note shown under the address, e.g. parking or entrance. */
    note: '',
  },

  calendar: {
    enabled: true,
    /**
     * Optional URL of a hosted .ics file. Some in-app browsers (WhatsApp, Instagram) block generated
     * downloads; a real file served with Content-Type: text/calendar works everywhere.
     */
    icsUrl: 'assets/engagement.ics', // rebuilt from this file by: npm run ics
    /** Reminder before the event, in minutes (0 for none). */
    reminderMinutes: 24 * 60,
  },

  /**
   * Optional schedule for the evening. Hidden when empty.
   * [{ time: '19:30', title: 'استقبال الضيوف', description: '' }, …]
   * time is 24-hour HH:MM in the venue's time zone; it is displayed in Arabic.
   */
  schedule: [],

  /**
   * Optional "Our Moments" gallery. Hidden when empty.
   * items: [{ src: 'assets/photos/1.jpg', alt: '…', caption: '', width: 1200, height: 1600 }, …]
   * Optionally add srcset: 'assets/photos/1-600.jpg 600w, assets/photos/1-1200.jpg 1200w'
   */
  gallery: {
    title: 'لحظاتنا',
    items: [],
  },

  rsvp: {
    enabled: true,
    /**
     * ───────── RSVP INTEGRATION POINT ─────────
     * provider: 'google-apps-script' | 'formsubmit' | 'formspree' | 'webhook'
     * endpoint: the URL that receives the reply.
     *   google-apps-script → the /exec URL of backend/google-apps-script.gs deployed as a web app (replies in a Google Sheet)
     *   formsubmit         → https://formsubmit.co/ajax/<your email> (replies by email; confirm the activation email once)
     *   formspree          → https://formspree.io/f/<form id>
     *   webhook            → any HTTPS endpoint that accepts a JSON POST and answers 2xx
     * Until an endpoint is set, the form explains that replies are not open yet. Nothing is faked.
     */
    provider: 'formsubmit',
    endpoint: 'https://formsubmit.co/ajax/khaledagwa88@gmail.com',
    /** Optional last day to reply, ISO date 'YYYY-MM-DD' (venue time). After it the form closes. */
    deadline: '',
    /** How many companions a guest may bring. 0 hides the companions field. */
    maxCompanions: 0,
  },

  /**
   * Optional practical questions. Hidden when empty.
   * [{ question: 'هل يمكن اصطحاب الأطفال؟', answer: '…' }, …]
   */
  faq: [],

  /**
   * Background music. Browsers allow sound only after the guest's first touch, so it starts on the
   * tap that breaks the seal, the very first moment it is allowed. Guests can pause it with the round button.
   *   src: ''                    → the built-in original music-box melody (no file needed)
   *   src: 'assets/music.mp3'    → your own song: put the mp3 in assets/ (use a track you have the rights to)
   * Set music: null for silence.
   */
  music: { src: '' },

  copy: {
    /** Small line above the envelope. */
    envelopeTagline: 'رسالة خاصة',
    /** Line on the envelope when no ?to= name is given. */
    defaultAddressee: 'ضيفنا العزيز',
    announcementLead: 'بقلوبٍ يغمرها الفرح، وبمباركة أهلنا الكرام',
    announcement: 'نتشرّف بدعوتكم لمشاركتنا فرحة خطوبتنا، فحضوركم يكمل بهجتنا ويزيدها نورًا.',
    closingMessage:
      'وجودكم بيننا هو أجمل ما في هذه البداية. ننتظركم لتكونوا جزءًا من حكايتنا، وشهودًا على أول سطورها.',
    prayer: 'بارك الله لنا وبارك علينا وجمع بيننا في خير.',
  },

  share: {
    enabled: true,
    text: 'رسالة خاصة بانتظارك… افتحها لتقرأ الدعوة.',
  },
};
