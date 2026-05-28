/* ═══════════════════════════════════════════════════════════════
   js/prayer.js  –  Namoz vaqtlari (API + Offline fallback)
   Toshkent uchun namoz vaqtlarini hisoblash va saqlash.
   Tahajjud = tunning oxirgi 1/3 qismi (Isha va Fajr orasida)
═══════════════════════════════════════════════════════════════ */

const PrayerTimes = (() => {

  /* ─── Toshkent uchun taxminiy namoz vaqtlari (oylar bo'yicha)
         Agar internet bo'lmasa shu foydalaniladi.
         Format: [Fajr, Chiqish, Isha] (HH:MM)
  ─── */
  const TASHKENT_FALLBACK = {
    1:  { fajr: '06:20', sunrise: '07:58', dhuhr: '12:57', asr: '15:47', maghrib: '17:55', isha: '19:20' },
    2:  { fajr: '05:55', sunrise: '07:25', dhuhr: '12:53', asr: '16:11', maghrib: '18:20', isha: '19:48' },
    3:  { fajr: '05:15', sunrise: '06:43', dhuhr: '12:45', asr: '16:36', maghrib: '18:47', isha: '20:19' },
    4:  { fajr: '04:27', sunrise: '05:55', dhuhr: '12:36', asr: '17:01', maghrib: '19:16', isha: '20:54' },
    5:  { fajr: '03:44', sunrise: '05:15', dhuhr: '12:28', asr: '17:23', maghrib: '19:42', isha: '21:29' },
    6:  { fajr: '03:13', sunrise: '04:51', dhuhr: '12:26', asr: '17:35', maghrib: '20:01', isha: '21:59' },
    7:  { fajr: '03:23', sunrise: '04:58', dhuhr: '12:29', asr: '17:31', maghrib: '20:00', isha: '21:52' },
    8:  { fajr: '03:59', sunrise: '05:28', dhuhr: '12:29', asr: '17:16', maghrib: '19:29', isha: '21:08' },
    9:  { fajr: '04:41', sunrise: '06:04', dhuhr: '12:24', asr: '16:53', maghrib: '18:43', isha: '20:14' },
    10: { fajr: '05:24', sunrise: '06:42', dhuhr: '12:16', asr: '16:27', maghrib: '17:49', isha: '19:18' },
    11: { fajr: '06:06', sunrise: '07:24', dhuhr: '12:12', asr: '15:57', maghrib: '17:00', isha: '18:25' },
    12: { fajr: '06:35', sunrise: '08:04', dhuhr: '12:12', asr: '15:35', maghrib: '16:57', isha: '18:00' },
  };

  /* ─── Aladhan API URL ─── */
  const API_BASE = 'https://api.aladhan.com/v1/timingsByCity';

  /* ─────────────────────────────────────────
     ASOSIY: Namoz vaqtlarini olish
  ───────────────────────────────────────── */

  /**
   * Namoz vaqtlarini olish (API → Cache → Fallback)
   * @returns {Promise<object>} namoz vaqtlari obyekti
   */
  async function fetchTimes() {
    const today = Storage.getTodayString();

    /* 1. Bugun allaqachon saqlangan bo'lsa, cacheni ishlatamiz */
    if (Storage.hasTodayPrayerTimes()) {
      console.log('[Prayer] Keshdan foydalanildi');
      return Storage.getPrayerTimes();
    }

    /* 2. Internet orqali API dan olishga harakat */
    try {
      const settings = Storage.getSettings();
      const url = buildApiUrl(settings);
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) });

      if (!response.ok) throw new Error(`API xatolik: ${response.status}`);

      const data = await response.json();
      if (data.code !== 200) throw new Error('API noto\'g\'ri javob');

      const times = parseApiResponse(data.data.timings);
      times.date   = today;
      times.isMock = false;

      Storage.savePrayerTimes(times);
      console.log('[Prayer] API dan olindi:', times);
      return times;

    } catch (err) {
      console.warn('[Prayer] API mavjud emas, fallback:', err.message);
      return getFallbackTimes();
    }
  }

  /* ─────────────────────────────────────────
     API URL QURISH
  ───────────────────────────────────────── */

  function buildApiUrl(settings) {
    const params = new URLSearchParams({
      city:    settings.city    || 'Tashkent',
      country: settings.country || 'Uzbekistan',
      method:  settings.calcMethod || 2,
    });
    return `${API_BASE}?${params}`;
  }

  /* ─────────────────────────────────────────
     API JAVOBINI PARSE QILISH
  ───────────────────────────────────────── */

  function parseApiResponse(timings) {
    /* API "05:20 (+05)" formatida qaytaradi – faqat HH:MM kerak */
    const clean = (t) => t ? t.slice(0, 5) : '00:00';

    const fajr    = clean(timings.Fajr);
    const isha    = clean(timings.Isha);
    const tahajjud = calcTahajjud(isha, fajr);

    return {
      fajr,
      sunrise:  clean(timings.Sunrise),
      dhuhr:    clean(timings.Dhuhr),
      asr:      clean(timings.Asr),
      maghrib:  clean(timings.Maghrib),
      isha,
      tahajjud,
    };
  }

  /* ─────────────────────────────────────────
     FALLBACK VAQTLAR (Oflayn)
  ───────────────────────────────────────── */

  function getFallbackTimes() {
    const month = new Date().getMonth() + 1;
    const base  = TASHKENT_FALLBACK[month] || TASHKENT_FALLBACK[6];

    const tahajjud = calcTahajjud(base.isha, base.fajr);

    const times = {
      ...base,
      tahajjud,
      date:   Storage.getTodayString(),
      isMock: true,
    };

    Storage.savePrayerTimes(times);
    console.log('[Prayer] Fallback vaqtlar:', times);
    return times;
  }

  /* ─────────────────────────────────────────
     TAHAJJUD VAQTINI HISOBLASH
     Tunning oxirgi 1/3 qismi = Isha va Fajr orasidagi
     vaqtning so'nggi uchdan biri boshlanishi
  ───────────────────────────────────────── */

  /**
   * @param {string} ishaStr  - 'HH:MM'
   * @param {string} fajrStr  - 'HH:MM'
   * @returns {string} 'HH:MM'
   */
  function calcTahajjud(ishaStr, fajrStr) {
    const ishaMin  = timeToMinutes(ishaStr);
    let   fajrMin  = timeToMinutes(fajrStr);

    /* Fajr ertasi kun – 24 soat qo'shamiz */
    if (fajrMin <= ishaMin) fajrMin += 24 * 60;

    /* Isha dan Fajr gacha bo'lgan daqiqalar */
    const nightDuration = fajrMin - ishaMin;

    /* Oxirgi 1/3 boshlanishi: Fajrdan nightDuration/3 oldin */
    const tahajjudMin = fajrMin - Math.floor(nightDuration / 3);

    return minutesToTime(tahajjudMin % (24 * 60));
  }

  /* ─────────────────────────────────────────
     VAQT OYNASINI TEKSHIRISH
  ───────────────────────────────────────── */

  /**
   * Hozirgi vaqt tahajjud oynasidami?
   * Oyna: Isha dan Fajr gacha
   * @returns {object} { inWindow, timeStatus, minutesToTahajjud }
   */
  function checkTimeWindow() {
    const times = Storage.getPrayerTimes();
    const now   = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();

    const ishaMin  = timeToMinutes(times.isha);
    const fajrMin  = timeToMinutes(times.fajr);
    const tahajMin = timeToMinutes(times.tahajjud);

    /* Tungi vaqt hisoblash (Isha > Fajr bo'lishi mumkin) */
    const fajrAdjusted    = fajrMin <= ishaMin ? fajrMin + 1440 : fajrMin;
    const tahajAdjusted   = tahajMin <= ishaMin ? tahajMin + 1440 : tahajMin;
    const nowAdjusted     = nowMin <= ishaMin && nowMin < fajrMin ? nowMin + 1440 : nowMin;

    const afterIsha  = nowAdjusted >= ishaMin;
    const beforeFajr = nowAdjusted < fajrAdjusted;
    const inWindow   = afterIsha && beforeFajr;

    /* Tahajjud vaqtigacha qolgan daqiqalar */
    let minutesToTahajjud = 0;
    if (nowAdjusted < tahajAdjusted) {
      minutesToTahajjud = tahajAdjusted - nowAdjusted;
    }

    /* Holat matni */
    let timeStatus;
    if (inWindow && nowAdjusted >= tahajAdjusted) {
      timeStatus = 'tahajjud_time';       /* Tahajjud vaqti! */
    } else if (inWindow) {
      timeStatus = 'night_window';        /* Kecha oynasida */
    } else if (nowMin >= fajrMin && nowMin < timeToMinutes('12:00')) {
      timeStatus = 'morning';             /* Ertalab */
    } else if (nowMin >= timeToMinutes('12:00') && nowMin < ishaMin) {
      timeStatus = 'day';                 /* Kunduz */
    } else {
      timeStatus = 'evening';             /* Kechqurun */
    }

    return { inWindow, timeStatus, minutesToTahajjud, times, nowMin };
  }

  /**
   * Hozir Fajr vaqtidanmi?
   * (O'tkazilgan kechani tekshirish uchun)
   */
  function isAfterFajr() {
    const times  = Storage.getPrayerTimes();
    const now    = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const fajrMin = timeToMinutes(times.fajr);
    /* Fajr dan 1 soat o'tgan bo'lsa */
    return nowMin >= fajrMin && nowMin < fajrMin + 60;
  }

  /**
   * Kechani o'tkazib yuborilganligini tekshirish.
   * Agar bugun Fajr o'tdi va kecha bajarilmagan bo'lsa – reset kerak.
   * @returns {boolean}
   */
  function shouldResetForMissedNight() {
    const challenge = Storage.getChallenge();
    if (!challenge.isActive || challenge.currentStreak === 0) return false;

    const today     = Storage.getTodayString();
    const yesterday = Storage.getYesterdayString();
    const lastCheck = Storage.getLastCheckDate();

    /* Bugun allaqachon tekshirilgan */
    if (lastCheck === today) return false;

    const now    = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const times  = Storage.getPrayerTimes();
    const fajrMin = timeToMinutes(times.fajr);

    /* Fajr vaqti o'tgan bo'lsa va kecha bajarilmagan bo'lsa */
    const afterFajr = nowMin >= fajrMin;
    const yesterdayMissed = !challenge.completedNights.includes(yesterday);

    if (afterFajr && yesterdayMissed) {
      Storage.setLastCheckDate(today);
      return true;
    }

    return false;
  }

  /* ─────────────────────────────────────────
     FORMAT YORDAMCHI FUNKSIYALAR
  ───────────────────────────────────────── */

  /** 'HH:MM' → daqiqalar soni */
  function timeToMinutes(timeStr) {
    if (!timeStr || !timeStr.includes(':')) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  }

  /** Daqiqalar → 'HH:MM' */
  function minutesToTime(totalMinutes) {
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  }

  /**
   * Qolgan vaqtni matnda ko'rsatish
   * @param {number} minutes
   * @returns {string}
   */
  function formatMinutesLeft(minutes) {
    if (minutes <= 0) return '';
    if (minutes < 60) return `${minutes} daq`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}s ${m}d` : `${h} soat`;
  }

  /* ─────────────────────────────────────────
     EXPORT
  ───────────────────────────────────────── */

  return {
    fetchTimes,
    getFallbackTimes,
    checkTimeWindow,
    isAfterFajr,
    shouldResetForMissedNight,
    calcTahajjud,
    timeToMinutes,
    minutesToTime,
    formatMinutesLeft,
  };

})();

window.PrayerTimes = PrayerTimes;
