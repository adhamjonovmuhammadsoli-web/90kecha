/* ═══════════════════════════════════════════════════════════════
   js/notifications.js  –  Web Notifications API
   Kunlik Tahajjud eslatmalari uchun
═══════════════════════════════════════════════════════════════ */

const Notifications = (() => {

  let _permission = 'default';
  let _scheduledTimers = [];

  /* ─────────────────────────────────────────
     RUXSAT SO'RASH
  ───────────────────────────────────────── */

  /**
   * Bildirishnoma ruxsatini so'rash
   * @returns {Promise<string>} 'granted' | 'denied' | 'default'
   */
  async function requestPermission() {
    if (!('Notification' in window)) {
      console.warn('[Notif] Bu brauzer bildirishnomani qo\'llamaydi');
      return 'unsupported';
    }

    if (Notification.permission === 'granted') {
      _permission = 'granted';
      return 'granted';
    }

    if (Notification.permission === 'denied') {
      _permission = 'denied';
      return 'denied';
    }

    try {
      const result = await Notification.requestPermission();
      _permission = result;
      return result;
    } catch (err) {
      console.error('[Notif] Ruxsat so\'rashda xatolik:', err);
      return 'error';
    }
  }

  /**
   * Ruxsat bor-yo'qligini tekshirish
   */
  function hasPermission() {
    return 'Notification' in window && Notification.permission === 'granted';
  }

  /* ─────────────────────────────────────────
     BILDIRISHNOMA YUBORISH
  ───────────────────────────────────────── */

  /**
   * Darhol bildirishnoma yuborish
   * @param {string} title
   * @param {object} options
   */
  function sendNow(title, options = {}) {
    if (!hasPermission()) {
      console.warn('[Notif] Ruxsat yo\'q');
      return null;
    }

    const settings = Storage.getSettings();
    const defaultOpts = {
      body:    '🌙 Tahajjud vaqti yaqinlashmoqda',
      icon:    'data:image/svg+xml,' + encodeURIComponent(getMoonSvgIcon()),
      badge:   'data:image/svg+xml,' + encodeURIComponent(getMoonSvgIcon()),
      tag:     '90kecha-tahajjud',
      silent:  settings.silentMode || false,
      requireInteraction: false,
    };

    const finalOpts = { ...defaultOpts, ...options };

    try {
      const notif = new Notification(title, finalOpts);
      notif.onclick = () => { window.focus(); notif.close(); };
      return notif;
    } catch (err) {
      console.error('[Notif] Yuborishda xatolik:', err);
      return null;
    }
  }

  /* ─────────────────────────────────────────
     KUNLIK ESLATMANI REJALASHTIRISH
  ───────────────────────────────────────── */

  /**
   * Tahajjud eslatmasini vaqtida yuborish uchun rejalashtirish.
   * Web brauzerlar ServiceWorker bo'lmasdan push qila olmaydi,
   * shuning uchun setTimeout ishlatamiz (ilova ochiq bo'lganda).
   *
   * @param {string} tahajjudTime - 'HH:MM'
   * @param {number} minutesBefore - necha daqiqa oldin (default: 30)
   */
  function scheduleTahajjudReminder(tahajjudTime, minutesBefore = 30) {
    if (!hasPermission()) return;

    /* Eski timerlarni bekor qilish */
    cancelAll();

    const settings = Storage.getSettings();
    if (!settings.notificationsEnabled) return;

    const now = new Date();
    const [h, m] = tahajjudTime.split(':').map(Number);

    /* Eslatma vaqti = Tahajjud - minutesBefore daqiqa */
    let notifDate = new Date();
    notifDate.setHours(h, m - minutesBefore, 0, 0);

    /* Agar vaqt o'tib ketgan bo'lsa – ertangi kunda */
    if (notifDate <= now) {
      notifDate.setDate(notifDate.getDate() + 1);
    }

    const msLeft = notifDate.getTime() - now.getTime();

    console.log(`[Notif] Tahajjud eslatmasi ${Math.round(msLeft/60000)} daqiqadan so'ng yuboriladi`);

    const timerId = setTimeout(() => {
      sendTahajjudReminder(tahajjudTime);
    }, msLeft);

    _scheduledTimers.push(timerId);

    /* Fajr eslatmasi ham qo'yish */
    scheduleFajrWarning();
  }

  /**
   * Fajr kelishidan 15 daqiqa oldin ogohlantirish
   */
  function scheduleFajrWarning() {
    const times = Storage.getPrayerTimes();
    if (!times.fajr) return;

    const [h, m] = times.fajr.split(':').map(Number);
    const now = new Date();
    let warnDate = new Date();
    warnDate.setHours(h, m - 15, 0, 0);

    if (warnDate <= now) {
      warnDate.setDate(warnDate.getDate() + 1);
    }

    const msLeft = warnDate.getTime() - now.getTime();

    const timerId = setTimeout(() => {
      const challenge = Storage.getChallenge();
      if (challenge.isActive && !Storage.isTonightConfirmed()) {
        sendNow('⚠️ 90 Kecha – Fajr yaqin!', {
          body: 'Bomdod namozi 15 daqiqadan so\'ng. Ulgurganmisiz? 🌅',
          tag:  '90kecha-fajr-warning',
        });
      }
    }, msLeft);

    _scheduledTimers.push(timerId);
  }

  /**
   * Tahajjud eslatma xabari
   */
  function sendTahajjudReminder(tahajjudTime) {
    const challenge = Storage.getChallenge();

    /* Allaqachon bajarilgan bo'lsa – eslatma shart emas */
    if (Storage.isTonightConfirmed()) return;

    const night = (challenge.currentStreak || 0) + 1;
    const messages = [
      `${night}-kecha sizni kutmoqda! Alloh bilan gaplashing. 🤲`,
      `Kechaning eng muborak soati keldi. Tahajjudni o'qing! 🌙`,
      `"Rabb'ingiz tunning oxirgi uchdan birida pastki samoga tushadi..." ✨`,
      `${90 - night + 1} kecha qoldi. Har biri oltin. 🏆`,
      `Siz uxlayotganda malaykalar duo qiladi. Turing! 🌟`,
    ];

    const randomMsg = messages[Math.floor(Math.random() * messages.length)];

    sendNow('🌙 90 Kecha – Tahajjud Vaqti!', {
      body: randomMsg,
      tag:  '90kecha-tahajjud',
    });
  }

  /**
   * Barcha rejalashtirilgan timerlarni bekor qilish
   */
  function cancelAll() {
    _scheduledTimers.forEach(id => clearTimeout(id));
    _scheduledTimers = [];
  }

  /* ─────────────────────────────────────────
     TEST BILDIRISHNOMASI
  ───────────────────────────────────────── */

  function sendTest() {
    return sendNow('🌙 90 Kecha – Test', {
      body: 'Bildirishnomalar muvaffaqiyatli sozlandi! ✨',
      tag:  '90kecha-test',
    });
  }

  /* ─────────────────────────────────────────
     OY SVG ICON
  ───────────────────────────────────────── */

  function getMoonSvgIcon() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="30" fill="#d4a853"/>
      <circle cx="42" cy="28" r="24" fill="#070b18"/>
    </svg>`;
  }

  /* ─────────────────────────────────────────
     EXPORT
  ───────────────────────────────────────── */

  return {
    requestPermission,
    hasPermission,
    sendNow,
    scheduleTahajjudReminder,
    scheduleFajrWarning,
    sendTahajjudReminder,
    cancelAll,
    sendTest,
  };

})();

window.Notifications = Notifications;
