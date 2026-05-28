/* ═══════════════════════════════════════════════════════════════
   js/app.js  –  Asosiy ilova logikasi
   Barcha ekranlar, hodisalar va UI yangilanishlar
═══════════════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────
   DOM ELEMENTLAR (kesh)
───────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const EL = {
  /* Ekranlar */
  screenOnboarding:  $('#screen-onboarding'),
  screenHome:        $('#screen-home'),
  screenCalendar:    $('#screen-calendar'),
  screenMotivation:  $('#screen-motivation'),
  screenSettings:    $('#screen-settings'),

  /* Navigatsiya */
  bottomNav:         $('#bottom-nav'),
  navBtns:           $$('.nav-btn'),

  /* Onboarding */
  obSlides:          $$('.ob-slide'),
  obDots:            $$('.ob-dot'),
  btnObNext:         $('#btn-ob-next'),
  btnStart:          $('#btn-start-challenge'),

  /* Home */
  progressCircle:    $('#progress-ring-circle'),
  moonShadow:        $('#moon-shadow'),
  currentDayNum:     $('#current-day-num'),
  streakLabel:       $('#streak-label'),
  timeStatusBar:     $('#time-status-bar'),
  timeStatusIcon:    $('#time-status-icon'),
  timeStatusText:    $('#time-status-text'),
  btnConfirm:        $('#btn-confirm-tahajjud'),
  confirmSubText:    $('#confirm-sub-text'),
  completedBadge:    $('#completed-badge'),
  tahajjudDisplay:   $('#tahajjud-time-display'),
  dailyArabic:       $('#daily-arabic'),
  dailyQuoteText:    $('#daily-quote-text'),
  dailyQuoteSource:  $('#daily-quote-source'),
  ptFajr:            $('#pt-fajr'),
  ptSunrise:         $('#pt-sunrise'),
  ptIsha:            $('#pt-isha'),
  ptTahajjud:        $('#pt-tahajjud'),

  /* Calendar */
  calGrid:           $('#calendar-grid'),
  statCompleted:     $('#stat-completed'),
  statStreak:        $('#stat-streak'),
  statRemaining:     $('#stat-remaining'),

  /* Motivation */
  mhArabic:          $('#mh-arabic-text'),
  mhQuote:           $('#mh-quote-text'),
  mhSource:          $('#mh-source-text'),
  btnNextQuote:      $('#btn-next-quote'),

  /* Settings */
  spcDayText:        $('#spc-day-text'),
  spcProgressFill:   $('#spc-progress-fill'),
  spcStartDate:      $('#spc-start-date'),
  notifToggle:       $('#notif-toggle'),
  silentToggle:      $('#silent-toggle'),
  locationDisplay:   $('#location-display'),
  btnManualReset:    $('#btn-manual-reset'),

  /* Modal */
  modalOverlay:      $('#modal-overlay'),
  modalIcon:         $('#modal-icon'),
  modalTitle:        $('#modal-title'),
  modalBody:         $('#modal-body'),
  modalCancel:       $('#modal-cancel'),
  modalConfirm:      $('#modal-confirm'),

  /* Toast */
  toast:             $('#toast'),

  /* Overlaylar */
  resetOverlay:      $('#reset-overlay'),
  successOverlay:    $('#success-overlay'),
  successMessage:    $('#success-message'),
  successDayBadge:   $('#success-day-badge'),
};

/* ─────────────────────────────────────────
   ILOVA BOSHLASH
───────────────────────────────────────── */

async function initApp() {
  /* 1. Yulduzlar animatsiyasi */
  initStarsCanvas();

  /* 2. Iqtibos indeksini yuklash */
  AppState.initQuoteIndex();

  /* 3. Namoz vaqtlarini yuklash */
  const times = await PrayerTimes.fetchTimes();
  AppState.set({ prayerTimes: times });

  /* 4. Challenge ma'lumotlarini yuklash */
  const challenge = Storage.getChallenge();
  AppState.set({ challenge });

  /* 5. O'tkazilgan kechani tekshirish */
  await checkMissedNight();

  /* 6. Onboarding yoki asosiy ekran */
  if (!Storage.isOnboarded()) {
    showScreen('onboarding');
    initOnboarding();
  } else {
    if (!challenge.isActive) {
      Storage.startChallenge();
    }
    showMainApp();
  }

  /* 7. Bildirishnomalar */
  await setupNotifications();

  /* 8. Vaqt timerini boshlash */
  startTimeChecker();

  /* 9. Hodisalarni ulash */
  bindEvents();
}

/* ─────────────────────────────────────────
   EKRAN NAVIGATSIYASI
───────────────────────────────────────── */

function showScreen(name) {
  /* Barcha ekranlarni yashirish */
  $$('.screen').forEach(s => s.classList.remove('active'));

  /* Tanlangan ekranni ko\'rsatish */
  const target = $(`#screen-${name}`);
  if (target) {
    target.classList.add('active');
    target.scrollTop = 0;
  }

  AppState.set({ currentScreen: name });

  /* Navigatsiya tugmalarini yangilash */
  EL.navBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.screen === name);
  });

  /* Ekran-specific yangilash */
  if (name === 'home')       renderHome();
  if (name === 'calendar')   renderCalendar();
  if (name === 'motivation') renderMotivation();
  if (name === 'settings')   renderSettings();
}

function showMainApp() {
  EL.bottomNav.classList.remove('hidden');
  showScreen('home');
}

/* ─────────────────────────────────────────
   ONBOARDING
───────────────────────────────────────── */

let _obSlide = 0;

function initOnboarding() {
  _obSlide = 0;
  showObSlide(0);
}

function showObSlide(idx) {
  EL.obSlides.forEach((slide, i) => {
    slide.classList.remove('active', 'exit-left');
    if (i < idx) slide.classList.add('exit-left');
    if (i === idx) slide.classList.add('active');
  });

  EL.obDots.forEach((dot, i) => {
    dot.classList.toggle('active', i === idx);
  });

  /* Oxirgi slayd – Next tugmasini yashirish */
  if (EL.btnObNext) {
    EL.btnObNext.style.display = idx === EL.obSlides.length - 1 ? 'none' : 'inline-flex';
  }
}

function nextObSlide() {
  if (_obSlide < EL.obSlides.length - 1) {
    _obSlide++;
    showObSlide(_obSlide);
  }
}

async function startChallenge() {
  Storage.markOnboarded();
  Storage.startChallenge();

  const permission = await Notifications.requestPermission();
  if (permission === 'granted') {
    const times = AppState.get('prayerTimes');
    if (times?.tahajjud) {
      const settings = Storage.getSettings();
      Notifications.scheduleTahajjudReminder(times.tahajjud, settings.notifMinutesBefore);
    }
  }

  showMainApp();
  showToast('🌙 90 Kunlik safar boshlandi! Alloh muvaffaqiyat bersin!', 'gold');
}

/* ─────────────────────────────────────────
   HOME EKRANI RENDER
───────────────────────────────────────── */

function renderHome() {
  const challenge = Storage.getChallenge();
  const streak    = challenge.currentStreak || 0;
  const confirmed = Storage.isTonightConfirmed();

  /* Oy progress */
  updateMoonProgress(streak);

  /* Kun raqami */
  EL.currentDayNum.textContent = streak;

  /* Streak label */
  if (streak === 0) {
    EL.streakLabel.textContent = 'Boshlash vaqti';
  } else if (streak >= 90) {
    EL.streakLabel.textContent = '🏆 Yakunlandi!';
  } else {
    EL.streakLabel.textContent = `${streak}/90 🌙`;
  }

  /* Tasdiqlash tugmasi holati */
  updateConfirmButton(confirmed);

  /* Namoz vaqtlari */
  updatePrayerTimesDisplay();

  /* Kunlik iqtibos */
  updateDailyQuote(streak);

  /* Vaqt oynasi */
  updateTimeStatus();
}

/* ─── Oy progress animatsiyasi ─── */
function updateMoonProgress(streak) {
  const CIRCUMFERENCE = 2 * Math.PI * 110; /* r=110 */
  const progress   = Math.min(streak / 90, 1);
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  if (EL.progressCircle) {
    EL.progressCircle.style.strokeDashoffset = dashOffset;
  }

  /* Oy yuzining to'lishishi: crescent → to'liq oy */
  /* cx: 148 (yangi) → 130 (to'liq) soya harakat */
  const moonShadow = $('#moon-shadow');
  if (moonShadow) {
    const shadowCx = 148 - (progress * 22);   /* 148 → 126 */
    const shadowR  = 50 + (progress * 3);     /* 50 → 53 (to'liq oy soyasi yo'qoladi) */
    const shadowOpacity = Math.max(0, 1 - progress * 1.1);
    moonShadow.setAttribute('cx', shadowCx);
    moonShadow.setAttribute('r',  shadowOpacity > 0 ? shadowR : 0);
    moonShadow.style.opacity = shadowOpacity;
  }

  /* To'liq oy: glow kuchaytirish */
  const moonGlowBg = $('.moon-glow-bg');
  if (moonGlowBg) {
    moonGlowBg.style.opacity = 0.15 + progress * 0.35;
  }
}

/* ─── Tasdiqlash tugmasi ─── */
function updateConfirmButton(confirmed) {
  const info = AppState.refreshTimeWindow();

  if (confirmed) {
    /* Bajarildi holati */
    EL.btnConfirm.classList.add('hidden');
    EL.completedBadge.classList.remove('hidden');
  } else {
    EL.btnConfirm.classList.remove('hidden');
    EL.completedBadge.classList.add('hidden');

    const canConfirm = info.inWindow;
    EL.btnConfirm.disabled = !canConfirm;

    if (canConfirm) {
      EL.confirmSubText.textContent = '✓ Hozir faol – tasdiqlang!';
    } else {
      const times = Storage.getPrayerTimes();
      EL.confirmSubText.textContent = `Faol vaqt: ${times.isha} – ${times.fajr}`;
    }
  }
}

/* ─── Namoz vaqtlari ─── */
function updatePrayerTimesDisplay() {
  const times = Storage.getPrayerTimes();
  if (!times) return;

  EL.ptFajr.textContent      = times.fajr     || '—:——';
  EL.ptSunrise.textContent   = times.sunrise   || '—:——';
  EL.ptIsha.textContent      = times.isha      || '—:——';
  EL.ptTahajjud.textContent  = times.tahajjud  || '—:——';
  EL.tahajjudDisplay.textContent = times.tahajjud || '—:——';
}

/* ─── Kunlik iqtibos ─── */
function updateDailyQuote(streakDay = 0) {
  const quote = AppState.getQuoteForDay(streakDay + 1);
  if (!quote) return;

  if (EL.dailyArabic)      EL.dailyArabic.textContent      = quote.arabic || '';
  if (EL.dailyQuoteText)   EL.dailyQuoteText.textContent   = quote.text   || '';
  if (EL.dailyQuoteSource) EL.dailyQuoteSource.textContent = quote.source || '';
}

/* ─── Vaqt holati ─── */
function updateTimeStatus() {
  const info = AppState.refreshTimeWindow();
  if (!info) return;

  const statusMap = {
    tahajjud_time: { icon: '🌙', text: 'Tahajjud vaqti! Hozir o\'qing!', cls: 'active-window' },
    night_window:  { icon: '🌑', text: `Kecha oynasi ochiq – Tahajjud ${info.times?.tahajjud}`, cls: 'active-window' },
    morning:       { icon: '🌅', text: 'Bomdod vaqti – Yaxshi tong!', cls: 'closed-window' },
    day:           { icon: '☀️',  text: 'Kunduz – Kechagi tahajjud uchun vaqt tayyorlaning', cls: 'closed-window' },
    evening:       { icon: '🌆', text: `Xufton: ${info.times?.isha} – Keyin tahajjud vaqti kiradi`, cls: 'closed-window' },
  };

  const s = statusMap[info.timeStatus] || statusMap['day'];
  EL.timeStatusIcon.textContent = s.icon;
  EL.timeStatusText.textContent = s.text;
  EL.timeStatusBar.className    = `time-status-bar ${s.cls}`;
}

/* ─────────────────────────────────────────
   TAHAJJUD TASDIQLASH
───────────────────────────────────────── */

function handleConfirmTahajjud() {
  const info = AppState.refreshTimeWindow();
  if (!info.inWindow) {
    showToast('⏰ Tasdiqlash faqat Isha dan Fajr gacha mumkin', 'danger');
    return;
  }

  const result = Storage.confirmTonight();
  if (!result.success) {
    showToast('✅ Bugungi Tahajjud allaqachon tasdiqlangan!', 'gold');
    return;
  }

  const challenge = result.challenge;
  AppState.set({ challenge });

  /* Muvaffaqiyat animatsiyasini ko\'rsatish */
  showSuccessOverlay(challenge.currentStreak);

  /* 90 kecha tugaganligini tekshirish */
  if (challenge.currentStreak >= 90) {
    setTimeout(() => showCompletionCelebration(), 3000);
  }
}

function showSuccessOverlay(streak) {
  const message = streak === 90
    ? 'MashaAlloh! 90 kechangizni yakunladingiz! Alloh qabul qilsin!'
    : `${streak}-kecha muvaffaqiyatli bajarildi! Davom eting!`;

  EL.successMessage.textContent = message;
  EL.successDayBadge.textContent = `${streak} / 90 🌙`;

  EL.successOverlay.classList.remove('hidden');

  setTimeout(() => {
    EL.successOverlay.classList.add('hidden');
    renderHome();
    renderCalendar();
    showToast(`🌙 ${streak}-kecha qabul bo\'lsin! Alloh barakot bersin!`, 'gold');
  }, 3000);
}

function showCompletionCelebration() {
  showToast('🏆 MashaAlloh! 90 Kechani yakunladingiz! Alloh qabul qilsin!', 'gold');
}

/* ─────────────────────────────────────────
   RESET LOGIKASI
───────────────────────────────────────── */

async function checkMissedNight() {
  const shouldReset = PrayerTimes.shouldResetForMissedNight();
  if (shouldReset) {
    const challenge = Storage.getChallenge();
    if (challenge.currentStreak > 0) {
      await showResetAnimation('missed');
    }
  }
}

function showResetAnimation(reason) {
  return new Promise(resolve => {
    EL.resetOverlay.classList.remove('hidden');

    setTimeout(() => {
      const challenge = Storage.resetChallenge(reason);
      AppState.set({ challenge });

      setTimeout(() => {
        EL.resetOverlay.classList.add('hidden');
        resolve();
        if (AppState.get('currentScreen') === 'home') renderHome();
        if (AppState.get('currentScreen') === 'calendar') renderCalendar();
      }, 2500);
    }, 500);
  });
}

function promptManualReset() {
  showModal({
    icon:    '⚠️',
    title:   'Progressni Qayta Boshlash',
    body:    'Barcha 90 kunlik progress o\'chiriladi va 0-kechadan boshlanadi. Bu amalni qaytarib bo\'lmaydi.',
    confirmText: '🔄 Ha, qayta boshlash',
    cancelText:  'Bekor qilish',
    onConfirm: async () => {
      await showResetAnimation('manual');
      showToast('🌙 Safar qaytadan boshlandi. Alloh muvaffaqiyat bersin!', 'gold');
    },
  });
}

/* ─────────────────────────────────────────
   KALENDAR EKRANI
───────────────────────────────────────── */

function renderCalendar() {
  const challenge = Storage.getChallenge();
  const streak    = challenge.currentStreak || 0;
  const today     = Storage.getTodayString();

  /* Statistika */
  EL.statCompleted.textContent = challenge.completedNights?.length || 0;
  EL.statStreak.textContent    = streak;
  EL.statRemaining.textContent = Math.max(0, 90 - streak);

  /* Grid */
  EL.calGrid.innerHTML = '';

  for (let day = 1; day <= 90; day++) {
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', `${day}-kun`);

    /* Sanani hisoblash */
    let dateStr = null;
    if (challenge.startDate) {
      const d = Storage.parseDate(challenge.startDate);
      if (d) {
        d.setDate(d.getDate() + day - 1);
        dateStr = d.toISOString().slice(0, 10);
      }
    }

    /* Holat */
    if (dateStr && challenge.completedNights?.includes(dateStr)) {
      cell.classList.add('completed');
      cell.textContent = '✓';
    } else if (dateStr === today) {
      cell.classList.add('today');
      cell.textContent = day;
    } else if (dateStr && dateStr < today && challenge.isActive) {
      /* O'tib ketgan va bajarilmagan */
      if (day <= streak || !challenge.startDate) {
        cell.classList.add('future');
      } else {
        cell.classList.add('missed');
        cell.textContent = '✗';
      }
    } else if (day <= streak) {
      cell.classList.add('completed');
      cell.textContent = '✓';
    } else {
      cell.classList.add('future');
      cell.textContent = day;
    }

    if (!cell.textContent) cell.textContent = day;

    /* Animatsiya kechikishi */
    cell.style.animationDelay = `${day * 10}ms`;

    EL.calGrid.appendChild(cell);
  }
}

/* ─────────────────────────────────────────
   ILHOM EKRANI
───────────────────────────────────────── */

function renderMotivation() {
  updateMotivationHero();
}

function updateMotivationHero(animate = false) {
  const quote = AppState.getCurrentQuote();
  if (!quote) return;

  const hero = $('#motivation-hero');
  if (animate && hero) {
    hero.style.opacity = '0';
    hero.style.transform = 'translateY(10px)';
    setTimeout(() => {
      fillMotivationHero(quote);
      hero.style.transition = 'all 0.5s ease';
      hero.style.opacity = '1';
      hero.style.transform = 'translateY(0)';
    }, 300);
  } else {
    fillMotivationHero(quote);
  }
}

function fillMotivationHero(quote) {
  if (EL.mhArabic)  EL.mhArabic.textContent  = quote.arabic || '';
  if (EL.mhQuote)   EL.mhQuote.textContent   = quote.text   || '';
  if (EL.mhSource)  EL.mhSource.textContent  = quote.source || '';
}

/* ─────────────────────────────────────────
   SOZLAMALAR EKRANI
───────────────────────────────────────── */

function renderSettings() {
  const challenge = Storage.getChallenge();
  const streak    = challenge.currentStreak || 0;
  const settings  = Storage.getSettings();

  /* Profil kartasi */
  EL.spcDayText.textContent  = `${streak} / 90 Kecha`;
  EL.spcProgressFill.style.width = `${(streak / 90) * 100}%`;

  if (challenge.startDate) {
    const d = Storage.parseDate(challenge.startDate);
    if (d) {
      EL.spcStartDate.textContent = `Boshlanish: ${d.toLocaleDateString('uz-UZ')}`;
    }
  } else {
    EL.spcStartDate.textContent = 'Boshlanmagan';
  }

  /* Toggle holatlari */
  if (EL.notifToggle) EL.notifToggle.checked = settings.notificationsEnabled;
  if (EL.silentToggle) EL.silentToggle.checked = settings.silentMode;

  /* Joylashuv */
  if (EL.locationDisplay) {
    EL.locationDisplay.textContent = `${settings.city}, ${settings.country}`;
  }
}

/* ─────────────────────────────────────────
   MODAL
───────────────────────────────────────── */

let _modalCallback = null;

function showModal({ icon, title, body, confirmText, cancelText, onConfirm }) {
  EL.modalIcon.textContent    = icon   || '⚠️';
  EL.modalTitle.textContent   = title  || '';
  EL.modalBody.textContent    = body   || '';
  EL.modalConfirm.textContent = confirmText || 'Tasdiqlash';
  EL.modalCancel.textContent  = cancelText  || 'Bekor qilish';
  _modalCallback = onConfirm || null;
  EL.modalOverlay.classList.remove('hidden');
}

function hideModal() {
  EL.modalOverlay.classList.add('hidden');
  _modalCallback = null;
}

/* ─────────────────────────────────────────
   TOAST
───────────────────────────────────────── */

let _toastTimer = null;

function showToast(message, type = 'default', duration = 3000) {
  if (_toastTimer) clearTimeout(_toastTimer);

  EL.toast.textContent = message;
  EL.toast.className   = `toast toast-${type}`;
  EL.toast.classList.remove('hidden');

  _toastTimer = setTimeout(() => {
    EL.toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => {
      EL.toast.classList.add('hidden');
      EL.toast.style.animation = '';
    }, 300);
  }, duration);
}

/* ─────────────────────────────────────────
   VAQT TEKSHIRUVCHI (har 60 son.)
───────────────────────────────────────── */

let _timeCheckerInterval = null;

function startTimeChecker() {
  /* Darhol bir marta ishga tushurish */
  updateTimeStatus();

  /* Har 60 soniyada */
  _timeCheckerInterval = setInterval(() => {
    updateTimeStatus();

    /* Missed night tekshiruvi */
    const shouldReset = PrayerTimes.shouldResetForMissedNight();
    if (shouldReset) {
      const challenge = Storage.getChallenge();
      if (challenge.currentStreak > 0) {
        checkMissedNight();
      }
    }
  }, 60 * 1000);
}

/* ─────────────────────────────────────────
   BILDIRISHNOMALAR SOZLASH
───────────────────────────────────────── */

async function setupNotifications() {
  const settings = Storage.getSettings();
  if (!settings.notificationsEnabled) return;

  const times = Storage.getPrayerTimes();
  if (times?.tahajjud) {
    Notifications.scheduleTahajjudReminder(
      times.tahajjud,
      settings.notifMinutesBefore || 30
    );
  }
}

/* ─────────────────────────────────────────
   YULDUZLAR KANVASI
───────────────────────────────────────── */

function initStarsCanvas() {
  const canvas = $('#stars-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let stars  = [];
  let W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    createStars();
  }

  function createStars() {
    stars = [];
    const count = Math.floor((W * H) / 4000);
    for (let i = 0; i < count; i++) {
      stars.push({
        x:     Math.random() * W,
        y:     Math.random() * H,
        r:     Math.random() * 1.2 + 0.2,
        alpha: Math.random(),
        speed: Math.random() * 0.005 + 0.002,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function drawStars(ts) {
    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      s.alpha = 0.3 + 0.7 * Math.abs(Math.sin(ts * s.speed + s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240,220,150,${s.alpha * 0.6})`;
      ctx.fill();
    });
    requestAnimationFrame(drawStars);
  }

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(drawStars);
}

/* ─────────────────────────────────────────
   HODISALAR ULASH (Event Binding)
───────────────────────────────────────── */

function bindEvents() {

  /* ─── Onboarding ─── */
  if (EL.btnObNext) {
    EL.btnObNext.addEventListener('click', nextObSlide);
  }

  EL.obDots.forEach(dot => {
    dot.addEventListener('click', () => {
      const idx = parseInt(dot.dataset.index);
      _obSlide = idx;
      showObSlide(idx);
    });
  });

  if (EL.btnStart) {
    EL.btnStart.addEventListener('click', startChallenge);
  }

  /* ─── Navigatsiya ─── */
  EL.navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const screen = btn.dataset.screen;
      if (screen) showScreen(screen);
    });
  });

  /* ─── Tasdiqlash tugmasi ─── */
  if (EL.btnConfirm) {
    EL.btnConfirm.addEventListener('click', handleConfirmTahajjud);
  }

  /* ─── Ilhom ekrani ─── */
  if (EL.btnNextQuote) {
    EL.btnNextQuote.addEventListener('click', () => {
      AppState.nextQuote();
      updateMotivationHero(true);
    });
  }

  /* ─── Sozlamalar ─── */
  if (EL.btnManualReset) {
    EL.btnManualReset.addEventListener('click', promptManualReset);
  }

  if (EL.notifToggle) {
    EL.notifToggle.addEventListener('change', async (e) => {
      const enabled = e.target.checked;
      Storage.updateSetting('notificationsEnabled', enabled);

      if (enabled) {
        const perm = await Notifications.requestPermission();
        if (perm === 'granted') {
          const times = Storage.getPrayerTimes();
          const settings = Storage.getSettings();
          Notifications.scheduleTahajjudReminder(times.tahajjud, settings.notifMinutesBefore);
          Notifications.sendTest();
          showToast('🔔 Bildirishnomalar yoqildi!', 'gold');
        } else {
          EL.notifToggle.checked = false;
          Storage.updateSetting('notificationsEnabled', false);
          showToast('⚠️ Brauzer bildirishnomaga ruxsat bermadi', 'danger');
        }
      } else {
        Notifications.cancelAll();
        showToast('🔕 Bildirishnomalar o\'chirildi', 'default');
      }
    });
  }

  if (EL.silentToggle) {
    EL.silentToggle.addEventListener('change', (e) => {
      Storage.updateSetting('silentMode', e.target.checked);
      showToast(e.target.checked ? '🌙 Sokin rejim yoqildi' : '🔔 Ovozli rejim yoqildi');
    });
  }

  /* ─── Modal ─── */
  if (EL.modalCancel) {
    EL.modalCancel.addEventListener('click', hideModal);
  }

  if (EL.modalConfirm) {
    EL.modalConfirm.addEventListener('click', () => {
      hideModal();
      if (_modalCallback) _modalCallback();
    });
  }

  if (EL.modalOverlay) {
    EL.modalOverlay.addEventListener('click', (e) => {
      if (e.target === EL.modalOverlay) hideModal();
    });
  }

  /* ─── Success overlay – bosib yopish ─── */
  if (EL.successOverlay) {
    EL.successOverlay.addEventListener('click', () => {
      EL.successOverlay.classList.add('hidden');
      renderHome();
    });
  }

  /* ─── Swipe navigatsiyasi (mobile uchun) ─── */
  initSwipeNavigation();

  /* ─── Visibility change – vaqt yangilash ─── */
  document.addEventListener('visibilitychange', async () => {
    if (!document.hidden) {
      /* Ilova qaytib ochilganda */
      const times = await PrayerTimes.fetchTimes();
      AppState.set({ prayerTimes: times });
      updateTimeStatus();
      updatePrayerTimesDisplay();

      /* O'tkazilgan kechani tekshirish */
      await checkMissedNight();

      /* Joriy ekranni qayta render */
      const screen = AppState.get('currentScreen');
      if (screen === 'home') renderHome();
    }
  });
}

/* ─────────────────────────────────────────
   SWIPE NAVIGATSIYA (mobile)
───────────────────────────────────────── */

function initSwipeNavigation() {
  const screens = ['home', 'calendar', 'motivation', 'settings'];
  let touchStartX = 0;
  let touchStartY = 0;

  document.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;

    /* Faqat gorizontal swipe (vertikal scroll emas) */
    if (Math.abs(dx) < 60 || Math.abs(dy) > 80) return;

    const current = AppState.get('currentScreen');
    const idx = screens.indexOf(current);
    if (idx === -1) return;

    if (dx < 0 && idx < screens.length - 1) {
      showScreen(screens[idx + 1]);
    } else if (dx > 0 && idx > 0) {
      showScreen(screens[idx - 1]);
    }
  }, { passive: true });
}

/* ─────────────────────────────────────────
   ILOVANI ISHGA TUSHURISH
───────────────────────────────────────── */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
