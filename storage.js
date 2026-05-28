/* ═══════════════════════════════════════════════════════════════
   js/storage.js  –  LocalStorage wrapper (Offline-first saqlash)
   Barcha ma'lumotlar shu modul orqali saqlanadi va o'qiladi.
═══════════════════════════════════════════════════════════════ */

const Storage = (() => {

  /* ─── Kalit nomlari ─── */
  const KEYS = {
    ONBOARDED:       '90kecha_onboarded',
    CHALLENGE:       '90kecha_challenge',
    PRAYER_TIMES:    '90kecha_prayer_times',
    SETTINGS:        '90kecha_settings',
    LAST_CHECK_DATE: '90kecha_last_check',
    QUOTE_INDEX:     '90kecha_quote_idx',
  };

  /* ─── Standart qiymatlar ─── */
  const DEFAULTS = {
    challenge: {
      isActive:       false,
      startDate:      null,
      currentStreak:  0,
      completedNights: [],   /* ['2024-01-15', '2024-01-16', ...] */
      totalResets:    0,
      lastResetDate:  null,
    },
    settings: {
      notificationsEnabled: true,
      silentMode:           false,
      city:                 'Tashkent',
      country:              'Uzbekistan',
      latitude:             41.2995,
      longitude:            69.2401,
      calcMethod:           2,          /* ISNA = 2, MWL = 1 */
      notifMinutesBefore:   30,         /* Tahajjuddan necha minut oldin */
    },
    prayerTimes: {
      date:     null,
      fajr:     '05:00',
      sunrise:  '06:30',
      dhuhr:    '13:00',
      asr:      '16:30',
      maghrib:  '20:00',
      isha:     '21:30',
      tahajjud: '03:00',    /* Hisoblangan tahajjud vaqti */
      isMock:   true,       /* Haqiqiy API dan olindi yoki yo'q */
    },
  };

  /* ─────────────────────────────────────────
     ASOSIY OPERATSIYALAR
  ───────────────────────────────────────── */

  /**
   * Ma'lumotni JSON formatida saqlash
   * @param {string} key
   * @param {*} value
   */
  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error('[Storage] Saqlashda xatolik:', key, err);
      return false;
    }
  }

  /**
   * Ma'lumotni JSON dan o'qish
   * @param {string} key
   * @param {*} fallback - topilmasa qaytariladigan qiymat
   */
  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.error('[Storage] O\'qishda xatolik:', key, err);
      return fallback;
    }
  }

  /**
   * Kalit mavjudligini tekshirish
   */
  function has(key) {
    return localStorage.getItem(key) !== null;
  }

  /**
   * Kalitni o'chirish
   */
  function remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Barcha app ma'lumotlarini tozalash
   */
  function clearAll() {
    Object.values(KEYS).forEach(k => remove(k));
  }

  /* ─────────────────────────────────────────
     ONBOARDING
  ───────────────────────────────────────── */

  function isOnboarded() {
    return get(KEYS.ONBOARDED, false) === true;
  }

  function markOnboarded() {
    return set(KEYS.ONBOARDED, true);
  }

  /* ─────────────────────────────────────────
     CHALLENGE (SAFAR) MA'LUMOTLARI
  ───────────────────────────────────────── */

  function getChallenge() {
    return get(KEYS.CHALLENGE, { ...DEFAULTS.challenge });
  }

  function saveChallenge(challengeData) {
    return set(KEYS.CHALLENGE, challengeData);
  }

  /**
   * Yangi safarni boshlash
   */
  function startChallenge() {
    const challenge = {
      ...DEFAULTS.challenge,
      isActive:  true,
      startDate: getTodayString(),
    };
    saveChallenge(challenge);
    return challenge;
  }

  /**
   * Bugungi kecharni tasdiqlash
   * @returns {object} yangilangan challenge
   */
  function confirmTonight() {
    const challenge = getChallenge();
    const today = getTodayString();

    /* Allaqachon belgilangan bo'lsa, qaytarib ber */
    if (challenge.completedNights.includes(today)) {
      return { success: false, reason: 'already_confirmed', challenge };
    }

    challenge.completedNights.push(today);
    challenge.currentStreak = challenge.completedNights.length;

    saveChallenge(challenge);
    setLastCheckDate(today);

    return { success: true, challenge };
  }

  /**
   * Progressni qayta boshlash (reset)
   * @param {string} reason - 'missed' | 'manual'
   */
  function resetChallenge(reason = 'manual') {
    const oldChallenge = getChallenge();
    const challenge = {
      ...DEFAULTS.challenge,
      isActive:      true,
      startDate:     getTodayString(),
      totalResets:   (oldChallenge.totalResets || 0) + 1,
      lastResetDate: getTodayString(),
    };
    saveChallenge(challenge);
    setLastCheckDate(getTodayString());
    console.log(`[Storage] Challenge reset. Sabab: ${reason}`);
    return challenge;
  }

  /**
   * Bugun kecha bajarilganligini tekshirish
   */
  function isTonightConfirmed() {
    const challenge = getChallenge();
    const today = getTodayString();
    return challenge.completedNights.includes(today);
  }

  /**
   * Kecha bajarilganligini tekshirish (kecha = yesterday)
   */
  function wasLastNightConfirmed() {
    const challenge = getChallenge();
    if (!challenge.isActive || challenge.completedNights.length === 0) return true; /* Yangi boshlangan */
    const yesterday = getYesterdayString();
    return challenge.completedNights.includes(yesterday);
  }

  /* ─────────────────────────────────────────
     NAMOZ VAQTLARI
  ───────────────────────────────────────── */

  function getPrayerTimes() {
    return get(KEYS.PRAYER_TIMES, { ...DEFAULTS.prayerTimes });
  }

  function savePrayerTimes(timesData) {
    return set(KEYS.PRAYER_TIMES, timesData);
  }

  /**
   * Bugungi namoz vaqtlari saqlanganligi
   */
  function hasTodayPrayerTimes() {
    const saved = getPrayerTimes();
    return saved.date === getTodayString() && !saved.isMock;
  }

  /* ─────────────────────────────────────────
     SOZLAMALAR
  ───────────────────────────────────────── */

  function getSettings() {
    const saved = get(KEYS.SETTINGS, {});
    return { ...DEFAULTS.settings, ...saved };
  }

  function saveSettings(settings) {
    return set(KEYS.SETTINGS, settings);
  }

  function updateSetting(key, value) {
    const settings = getSettings();
    settings[key] = value;
    return saveSettings(settings);
  }

  /* ─────────────────────────────────────────
     OXIRGI TEKSHIRUV SANASI
  ───────────────────────────────────────── */

  function getLastCheckDate() {
    return get(KEYS.LAST_CHECK_DATE, null);
  }

  function setLastCheckDate(dateStr) {
    return set(KEYS.LAST_CHECK_DATE, dateStr);
  }

  /* ─────────────────────────────────────────
     IQTIBOS INDEKSI
  ───────────────────────────────────────── */

  function getQuoteIndex() {
    return get(KEYS.QUOTE_INDEX, 0);
  }

  function saveQuoteIndex(idx) {
    return set(KEYS.QUOTE_INDEX, idx);
  }

  /* ─────────────────────────────────────────
     SANA YORDAMCHI FUNKSIYALAR
  ───────────────────────────────────────── */

  /**
   * Bugungi sanani 'YYYY-MM-DD' formatida qaytarish
   */
  function getTodayString() {
    return new Date().toISOString().slice(0, 10);
  }

  /**
   * Kechagi sanani 'YYYY-MM-DD' formatida qaytarish
   */
  function getYesterdayString() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }

  /**
   * Sana stringidan Date object yaratish
   * @param {string} dateStr - 'YYYY-MM-DD'
   */
  function parseDate(dateStr) {
    if (!dateStr) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  /**
   * Ikki sana o'rtasidagi kunlar soni
   */
  function daysBetween(dateStr1, dateStr2) {
    const d1 = parseDate(dateStr1);
    const d2 = parseDate(dateStr2);
    if (!d1 || !d2) return 0;
    const diff = Math.abs(d2 - d1);
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }

  /* ─────────────────────────────────────────
     EXPORT
  ───────────────────────────────────────── */

  return {
    KEYS,
    DEFAULTS,

    /* Asosiy CRUD */
    set, get, has, remove, clearAll,

    /* Onboarding */
    isOnboarded, markOnboarded,

    /* Challenge */
    getChallenge, saveChallenge, startChallenge,
    confirmTonight, resetChallenge,
    isTonightConfirmed, wasLastNightConfirmed,

    /* Namoz vaqtlari */
    getPrayerTimes, savePrayerTimes, hasTodayPrayerTimes,

    /* Sozlamalar */
    getSettings, saveSettings, updateSetting,

    /* Tekshiruv sanasi */
    getLastCheckDate, setLastCheckDate,

    /* Iqtibos */
    getQuoteIndex, saveQuoteIndex,

    /* Sana yordamchilar */
    getTodayString, getYesterdayString, parseDate, daysBetween,
  };

})();

/* Global qilish (boshqa JS fayllar foydalanishi uchun) */
window.Storage = Storage;
