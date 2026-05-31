/* ═══════════════════════════════════════════════════
   APP — app.js
   Asosiy mantig', ekranlar, stars canvas, swipe
═══════════════════════════════════════════════════ */
import { K, ST }                                   from './storage.js';
import { fetchPrayer, checkTimeWindow, shouldReset, CITIES, REGIONS } from './prayer.js';
import { Notif }                                   from './notifications.js';
import { QUOTES }                                  from './state.js';

/* ═══════════════════════════════════════════════════
   STARS CANVAS
═══════════════════════════════════════════════════ */
function initStars(){
  const c = document.getElementById('stars-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let stars = [], W, H;
  function resize(){
    W = c.width = innerWidth; H = c.height = innerHeight;
    stars = [];
    const n = Math.floor(W * H / 4200);
    for (let i = 0; i < n; i++)
      stars.push({ x:Math.random()*W, y:Math.random()*H, r:Math.random()*1.1+.2, a:Math.random(), sp:Math.random()*.005+.002, ph:Math.random()*Math.PI*2 });
  }
  function draw(ts){
    ctx.clearRect(0,0,W,H);
    stars.forEach(s => {
      s.a = .3 + .7*Math.abs(Math.sin(ts*.001*s.sp*100+s.ph));
      ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
      ctx.fillStyle = `rgba(240,220,150,${s.a*.55})`; ctx.fill();
    });
    requestAnimationFrame(draw);
  }
  resize(); addEventListener('resize', resize); requestAnimationFrame(draw);
}

/* ═══════════════════════════════════════════════════
   DOM HELPERS
═══════════════════════════════════════════════════ */
const $ = s => document.getElementById(s);
let _modalCb = null, _toastTimer = null;

function showToast(msg, type='', dur=3000){
  if (_toastTimer) clearTimeout(_toastTimer);
  const t = $('toast');
  t.textContent = msg; t.className = 'toast-' + type; t.classList.remove('hidden');
  _toastTimer = setTimeout(() => {
    t.classList.add('toast-out');
    setTimeout(() => { t.classList.add('hidden'); t.classList.remove('toast-out'); }, 300);
  }, dur);
}

function showModal({ ico, ttl, body, ok='Confirm', cancel='Cancel', onOk }){
  $('modal-ico').textContent = ico || '⚠️';
  $('modal-ttl').textContent = ttl  || '';
  $('modal-bod').textContent = body || '';
  $('modal-confirm').textContent = ok;
  $('modal-cancel').textContent  = cancel;
  _modalCb = onOk || null;
  $('modal-ov').classList.remove('hidden');
}
function hideModal(){ $('modal-ov').classList.add('hidden'); _modalCb = null; }

/* ═══════════════════════════════════════════════════
   SCREENS
═══════════════════════════════════════════════════ */
let curScreen = '';
function showScreen(name){
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const t = $('screen-' + name);
  if (t) { t.classList.add('active'); t.scrollTop = 0; }
  curScreen = name;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.screen === name));
  if (name === 'home')       renderHome();
  if (name === 'calendar')   renderCalendar();
  if (name === 'motivation') renderMotivation();
  if (name === 'settings')   renderSettings();
}

/* ═══════════════════════════════════════════════════
   CITY PICKER (first launch)
═══════════════════════════════════════════════════ */
function initCityPicker(){
  const ov = $('city-picker-overlay');
  if (ST.get(K.CITY_CHOSEN)) { ov.classList.add('hidden'); return; }
  const rSel = $('cp-region'), cSel = $('cp-city'), btn = $('cp-confirm');
  REGIONS.forEach(r => { const o = document.createElement('option'); o.value = r; o.textContent = r; rSel.appendChild(o); });
  rSel.addEventListener('change', () => {
    const reg = rSel.value;
    cSel.innerHTML = '<option value="">— Shahar tanlang —</option>';
    cSel.disabled = !reg; btn.disabled = true;
    if (!reg) return;
    CITIES.filter(c => c.region === reg).forEach(c => {
      const o = document.createElement('option');
      o.value = c.slug; o.dataset.name = c.name; o.dataset.region = c.region; o.textContent = c.name;
      cSel.appendChild(o);
    });
    cSel.disabled = false;
  });
  cSel.addEventListener('change', () => { btn.disabled = !cSel.value; });
  btn.addEventListener('click', () => {
    const slug = cSel.value; if (!slug) return;
    const name   = cSel.selectedOptions[0]?.dataset.name || slug;
    const region = rSel.value;
    ST.set(K.SETTINGS, { ...ST.getSettings(), citySlug: slug, cityName: name, cityRegion: region });
    ST.rm(K.PRAYER);
    ST.set(K.CITY_CHOSEN, true);
    ov.classList.add('hidden');
  });
  $('cp-skip').addEventListener('click', () => { ST.set(K.CITY_CHOSEN, true); ov.classList.add('hidden'); });
}

/* ═══════════════════════════════════════════════════
   ONBOARDING
═══════════════════════════════════════════════════ */
let obIdx = 0;
function initOnboarding(){
  obIdx = 0; showOb(0);
  const ob = $('screen-onboarding');
  let tx = 0;
  ob.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive:true });
  ob.addEventListener('touchend',   e => {
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) < 50) return;
    if (dx < 0 && obIdx < 2) { obIdx++; showOb(obIdx); }
    else if (dx > 0 && obIdx > 0) { obIdx--; showOb(obIdx); }
  }, { passive:true });
}
function showOb(idx){
  document.querySelectorAll('.ob-slide').forEach((s,i) => {
    s.classList.remove('active','exit-left');
    if (i < idx)  s.classList.add('exit-left');
    if (i === idx) s.classList.add('active');
  });
  document.querySelectorAll('.ob-dot').forEach((d,i) => d.classList.toggle('active', i === idx));
  const btn = $('btn-ob-next');
  if (btn) btn.classList.toggle('hidden', idx === 2);
}

async function startChallenge(){
  ST.set(K.ONBOARDED, true);
  if (!ST.getChallenge().isActive) ST.startChallenge();
  const perm = await Notif.req();
  if (perm === 'granted'){
    const p = ST.getPrayer(); const s = ST.getSettings();
    if (p.tahajjud) Notif.schedule(p.tahajjud, s.notifMin);
  }
  $('bottom-nav').classList.remove('hidden');
  showScreen('home');
  showToast('🌙 90 Kunlik safar boshlandi! Alloh muvaffaqiyat bersin!', 'toast-g');
}

/* ═══════════════════════════════════════════════════
   HOME
═══════════════════════════════════════════════════ */
function renderHome(){
  const c = ST.getChallenge(); const streak = c.currentStreak || 0;
  const done = ST.isTonightDone();
  updateMoon(streak);
  $('day-num').textContent = streak;
  if      (streak === 0)  $('streak-lbl').textContent = 'Ready to begin';
  else if (streak >= 90)  $('streak-lbl').textContent = '🏆 Completed!';
  else                    $('streak-lbl').textContent = `${streak}/90 🌙`;
  updateConfirmBtn(done);
  updatePrayerDisplay();
  updateDailyQuote(streak);
  updateTimeBar();
}

function updateMoon(streak){
  const CIRC = 2 * Math.PI * 96; // 603.19
  const prog = Math.min(streak / 90, 1);
  const offset = CIRC * (1 - prog);
  const pc = $('prog-circle'); if (pc) pc.style.strokeDashoffset = offset;
  const pcg = $('prog-circle-glow'); if (pcg) pcg.style.strokeDashoffset = offset;
  // Move the mask cut-circle leftward as progress grows → crescent opens into full moon
  const cc = $('crescent-cut');
  if (cc) cc.setAttribute('cx', 124 - prog * 22);
  // Ambient glow intensifies with progress
  const gb = $('moon-glow-bg'); if (gb) gb.style.opacity = .18 + prog * .32;
}

function updateConfirmBtn(done){
  const info = checkTimeWindow();
  const btn  = $('btn-confirm'); const badge = $('done-badge');
  if (done){
    btn.classList.add('hidden'); badge.classList.remove('hidden'); badge.classList.add('show');
  } else {
    btn.classList.remove('hidden'); badge.classList.remove('show'); badge.classList.add('hidden');
    const can = info.inWindow; btn.disabled = !can;
    const sub = $('bc-sub');
    if (can) sub.textContent = '✓ Active now – tap to confirm! (01:00–04:00)';
    else {
      const h = new Date().getHours();
      sub.textContent = h >= 4 && h < 22
        ? 'Active window: 01:00 – 04:00 nightly'
        : 'Active window approaching: 01:00 – 04:00';
    }
  }
}

function updatePrayerDisplay(){
  const p = ST.getPrayer();
  $('pt-fajr').textContent    = p.fajr    || '—:——';
  $('pt-sunrise').textContent = p.sunrise || '—:——';
  $('pt-isha').textContent    = p.isha    || '—:——';
  $('pt-tahajjud').textContent= p.tahajjud|| '—:——';
  $('htb-time').textContent   = p.tahajjud|| '—:——';
}

function updateDailyQuote(streakDay = 0){
  const q = QUOTES[Math.min(streakDay, QUOTES.length - 1)];
  if (!q) return;
  $('q-arabic').textContent = q.arabic || '';
  $('q-text').textContent   = q.text   || '';
  $('q-source').textContent = q.source || '';
}

function updateTimeBar(){
  const info   = checkTimeWindow();
  const bar    = $('time-bar');
  const icons  = { tahajjud:'🌙', morning:'🌅', day:'☀️', evening:'🌆' };
  const texts  = {
    tahajjud: 'Tahajjud time active! 01:00–04:00 – confirm now',
    morning:  'Morning – wait for tonight\'s Tahajjud window',
    day:      'Daytime – Tahajjud window opens at 01:00',
    evening:  `Isha: ${info.times?.isha} – Tahajjud window at 01:00`,
  };
  $('tb-icon').textContent = icons[info.status] || '🌑';
  $('tb-text').textContent = texts[info.status] || 'Determining time...';
  bar.className = 'time-bar' + (info.inWindow ? ' active-w' : '');
}

function handleConfirm(){
  const info = checkTimeWindow();
  if (!info.inWindow){
    const h = new Date().getHours();
    showToast('⏰ Confirmation only available 01:00 – 04:00' + (h >= 22 || h < 1 ? ' (coming soon!)' : ''), 'toast-err');
    return;
  }
  const r = ST.confirmTonight();
  if (!r.success){ showToast('✅ Tonight\'s Tahajjud already confirmed!', 'toast-g'); return; }
  showSuccessOverlay(r.challenge.currentStreak);
  if (r.challenge.currentStreak >= 90)
    setTimeout(() => showToast('🏆 MashaAlloh! 90 Nights complete! Alloh qabul qilsin!', 'toast-g'), 3000);
}

function showSuccessOverlay(streak){
  const msg = streak === 90
    ? 'MashaAlloh! 90 kechangizni yakunladingiz! Alloh qabul qilsin!'
    : `${streak}-kecha muvaffaqiyatli bajarildi! Davom eting!`;
  $('so-msg').textContent   = msg;
  $('so-badge').textContent = `${streak} / 90 🌙`;
  $('success-ov').classList.remove('hidden');
  setTimeout(() => {
    $('success-ov').classList.add('hidden');
    renderHome(); renderCalendar();
    showToast(`🌙 ${streak}-kecha qabul bo'lsin! Alloh barakot bersin!`, 'toast-g');
  }, 3500);
}

/* ═══════════════════════════════════════════════════
   CALENDAR
═══════════════════════════════════════════════════ */
function renderCalendar(){
  const c     = ST.getChallenge(); const streak = c.currentStreak || 0;
  const today = ST.today();
  $('st-done').textContent   = c.completedNights?.length || 0;
  $('st-streak').textContent = streak;
  $('st-rem').textContent    = Math.max(0, 90 - streak);
  const grid  = $('cal-grid'); grid.innerHTML = '';
  const startDate = (c.isActive && c.startDate) ? ST.parseDate(c.startDate) : null;
  for (let day = 1; day <= 90; day++){
    const cell    = document.createElement('div'); cell.className = 'cal-day';
    let dateStr   = null;
    if (startDate){ const d = new Date(startDate); d.setDate(d.getDate() + day - 1); dateStr = d.toISOString().slice(0,10); }
    if (dateStr && c.completedNights?.includes(dateStr)){ cell.classList.add('done');   cell.textContent = '✓'; }
    else if (dateStr === today)                          { cell.classList.add('today');  cell.textContent = day; }
    else if (dateStr && dateStr < today && c.isActive)  { cell.classList.add('missed'); cell.textContent = '✗'; }
    else                                                 { cell.classList.add('future'); cell.textContent = day; }
    cell.style.setProperty('--dd', `${(day-1)*7}ms`);
    grid.appendChild(cell);
  }
}

/* ═══════════════════════════════════════════════════
   MOTIVATION
═══════════════════════════════════════════════════ */
let qIdx = 0;
function renderMotivation(){ fillMotHero(QUOTES[qIdx % QUOTES.length]); }
function fillMotHero(q){
  $('mh-ar').textContent  = q.arabic || '';
  $('mh-q').textContent   = q.text   || '';
  $('mh-src').textContent = q.source || '';
}

/* ═══════════════════════════════════════════════════
   SETTINGS
═══════════════════════════════════════════════════ */
function renderSettings(){
  const c = ST.getChallenge(); const streak = c.currentStreak || 0; const s = ST.getSettings();
  $('sp-day').textContent  = `${streak} / 90 Nights`;
  $('sp-prog').style.setProperty('--fill-pct', `${Math.round((streak/90)*100)}%`);
  if (c.startDate){
    const d = ST.parseDate(c.startDate);
    if (d) $('sp-start').textContent = `Started: ${d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}`;
  } else { $('sp-start').textContent = 'Not started yet'; }
  const notifT = $('notif-tog'); if (notifT) notifT.checked = s.notif;
  const silT   = $('silent-tog'); if (silT)  silT.checked   = s.silent;
  $('loc-display').textContent = s.cityName || 'Tashkent';
  initSettingsLocation();
}

function initSettingsLocation(){
  const rSel = $('s-region'), cSel = $('s-city'), btn = $('s-save-loc');
  if (!rSel || rSel.dataset.init) return;
  rSel.dataset.init = '1';
  const curS = ST.getSettings();
  REGIONS.forEach(r => { const o = document.createElement('option'); o.value = r; o.textContent = r; rSel.appendChild(o); });
  if (curS.cityRegion) rSel.value = curS.cityRegion;
  function populateCities(){
    const reg = rSel.value;
    cSel.innerHTML = '<option value="">— Select city —</option>'; cSel.disabled = !reg; btn.disabled = true;
    if (!reg) return;
    CITIES.filter(c => c.region === reg).forEach(c => {
      const o = document.createElement('option'); o.value = c.slug; o.dataset.name = c.name; o.textContent = c.name;
      cSel.appendChild(o);
    });
    cSel.disabled = false;
    if (curS.citySlug){ cSel.value = curS.citySlug; if (cSel.value) btn.disabled = false; }
  }
  rSel.addEventListener('change', populateCities);
  cSel.addEventListener('change', () => { btn.disabled = !cSel.value; });
  if (curS.cityRegion) populateCities();
  btn.addEventListener('click', async () => {
    const slug = cSel.value; if (!slug) return;
    const name   = cSel.selectedOptions[0]?.dataset.name || slug;
    const region = rSel.value;
    ST.set(K.SETTINGS, { ...ST.getSettings(), citySlug:slug, cityName:name, cityRegion:region });
    ST.rm(K.PRAYER);
    $('loc-display').textContent = name;
    showToast(`📍 ${name} selected. Updating times...`, 'toast-g');
    await fetchPrayer();
    updatePrayerDisplay();
    showToast(`✅ Prayer times loaded for ${name}`, 'toast-ok');
  });
}

/* ═══════════════════════════════════════════════════
   RESET
═══════════════════════════════════════════════════ */
async function checkMissedNight(){
  if (shouldReset()){
    const c = ST.getChallenge();
    if (c.currentStreak > 0) await doReset('missed');
  }
}

function doReset(reason = 'manual'){
  return new Promise(res => {
    const ov = $('reset-ov'); ov.classList.remove('hidden');
    setTimeout(() => {
      ST.resetChallenge(reason);
      setTimeout(() => {
        ov.classList.add('hidden'); res();
        if (curScreen === 'home')     renderHome();
        if (curScreen === 'calendar') renderCalendar();
      }, 2500);
    }, 500);
  });
}

function promptReset(){
  showModal({
    ico:'⚠️', ttl:'Reset Progress',
    body:"All 90-night progress will be erased and you'll restart from night 0. This cannot be undone.",
    ok:'🔄 Yes, Reset', cancel:'Cancel',
    onOk: async () => { await doReset('manual'); showToast('🌙 Journey restarted. Alloh muvaffaqiyat bersin!', 'toast-g'); },
  });
}

/* ═══════════════════════════════════════════════════
   SWIPE NAVIGATION
═══════════════════════════════════════════════════ */
function initSwipe(){
  const screens = ['home','calendar','motivation','settings'];
  let sx = 0, sy = 0;
  document.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive:true });
  document.addEventListener('touchend',   e => {
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 60 || Math.abs(dy) > 80) return;
    const idx = screens.indexOf(curScreen); if (idx === -1) return;
    if (dx < 0 && idx < screens.length-1) showScreen(screens[idx+1]);
    else if (dx > 0 && idx > 0)           showScreen(screens[idx-1]);
  }, { passive:true });
}

/* ═══════════════════════════════════════════════════
   MAIN INIT
═══════════════════════════════════════════════════ */
async function init(){
  initStars();
  qIdx = ST.getQIdx();
  initCityPicker();

  // Shahar tanlanishini kutish
  const waitCityPicked = () => new Promise(res => {
    if (ST.get(K.CITY_CHOSEN)) return res();
    const iv = setInterval(() => { if (ST.get(K.CITY_CHOSEN)){ clearInterval(iv); res(); } }, 200);
  });
  await waitCityPicked();

  const times = await fetchPrayer();
  const c     = ST.getChallenge();
  if (c.isActive && c.currentStreak > 0) await checkMissedNight();

  if (!ST.get(K.ONBOARDED)){ showScreen('onboarding'); initOnboarding(); }
  else { $('bottom-nav').classList.remove('hidden'); showScreen('home'); }

  // Bildirishnomalar
  const s = ST.getSettings();
  if (s.notif && times.tahajjud) Notif.schedule(times.tahajjud, s.notifMin);

  // Daqiqalik tekshiruv
  setInterval(() => {
    updateTimeBar();
    if (curScreen === 'home') updateConfirmBtn(ST.isTonightDone());
    if (shouldReset()){ const cc = ST.getChallenge(); if (cc.currentStreak > 0) checkMissedNight(); }
  }, 60000);

  // ─── Events ───
  $('btn-ob-next')?.addEventListener('click', () => { if (obIdx < 2){ obIdx++; showOb(obIdx); } });
  document.querySelectorAll('.ob-dot').forEach(d =>
    d.addEventListener('click', () => { obIdx = parseInt(d.dataset.i); showOb(obIdx); })
  );
  $('btn-start')?.addEventListener('click', startChallenge);
  document.querySelectorAll('.nav-btn').forEach(b =>
    b.addEventListener('click', () => { const sc = b.dataset.screen; if (sc) showScreen(sc); })
  );
  $('btn-confirm')?.addEventListener('click', handleConfirm);
  $('btn-next-q')?.addEventListener('click', () => {
    qIdx = (qIdx + 1) % QUOTES.length; ST.saveQIdx(qIdx);
    const hero = $('mot-hero');
    hero.classList.add('mhero--fade');
    setTimeout(() => {
      fillMotHero(QUOTES[qIdx]);
      hero.classList.remove('mhero--fade');
    }, 250);
  });
  $('btn-reset')?.addEventListener('click', promptReset);
  $('modal-cancel')?.addEventListener('click', hideModal);
  $('modal-confirm')?.addEventListener('click', () => { hideModal(); if (_modalCb) _modalCb(); });
  $('modal-ov')?.addEventListener('click', e => { if (e.target === $('modal-ov')) hideModal(); });
  $('success-ov')?.addEventListener('click', () => { $('success-ov').classList.add('hidden'); renderHome(); });
  $('notif-tog')?.addEventListener('change', async e => {
    const on = e.target.checked; ST.saveSetting('notif', on);
    if (on){
      const p = await Notif.req();
      if (p === 'granted'){
        const t = ST.getPrayer(); const s = ST.getSettings();
        Notif.schedule(t.tahajjud, s.notifMin); Notif.test();
        showToast('🔔 Notifications enabled!', 'toast-g');
      } else { e.target.checked = false; ST.saveSetting('notif', false); showToast('⚠️ Browser denied notification permission','toast-err'); }
    } else { Notif.cancelAll(); showToast('🔕 Notifications disabled'); }
  });
  $('silent-tog')?.addEventListener('change', e => {
    ST.saveSetting('silent', e.target.checked);
    showToast(e.target.checked ? '🌙 Silent mode on' : '🔔 Sound mode on');
  });
  document.addEventListener('visibilitychange', async () => {
    if (!document.hidden){
      const t = await fetchPrayer();
      updatePrayerDisplay(); updateTimeBar(); await checkMissedNight();
      if (curScreen === 'home') renderHome();
    }
  });
  initSwipe();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();