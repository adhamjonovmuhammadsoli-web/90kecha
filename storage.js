/* ═══════════════════════════════════════════════════
   STORAGE — storage.js
   LocalStorage keys va utility metodlar
═══════════════════════════════════════════════════ */

export const K = {
  ONBOARDED:   '90k_onboarded',
  CHALLENGE:   '90k_challenge',
  PRAYER:      '90k_prayer',
  SETTINGS:    '90k_settings',
  LAST_CHECK:  '90k_lastcheck',
  QUOTE_IDX:   '90k_qidx',
  CITY_CHOSEN: '90k_city_chosen',
};

export const ST = {
  set(k, v)  { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch(e) { return false } },
  get(k, fb=null) { try { const r = localStorage.getItem(k); return r === null ? fb : JSON.parse(r) } catch(e) { return fb } },
  has(k)     { return localStorage.getItem(k) !== null },
  rm(k)      { try { localStorage.removeItem(k) } catch(e) {} },
  clear()    { Object.values(K).forEach(k => ST.rm(k)) },

  // ─── Date helpers ───
  today()    { return new Date().toISOString().slice(0, 10) },
  yesterday(){ const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10) },
  parseDate(s){ if (!s) return null; const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d) },
  daysBetween(s1, s2){ const d1 = ST.parseDate(s1), d2 = ST.parseDate(s2); if (!d1||!d2) return 0; return Math.floor(Math.abs(d2-d1)/86400000) },

  // ─── Challenge ───
  getChallenge(){
    return ST.get(K.CHALLENGE, { isActive:false, startDate:null, currentStreak:0, completedNights:[], totalResets:0 });
  },
  saveChallenge(c){ return ST.set(K.CHALLENGE, c) },
  startChallenge(){
    const c = { isActive:true, startDate:ST.today(), currentStreak:0, completedNights:[], totalResets:0 };
    ST.saveChallenge(c);
    return c;
  },
  resetChallenge(reason='manual'){
    const o = ST.getChallenge();
    const c = { isActive:true, startDate:ST.today(), currentStreak:0, completedNights:[], totalResets:(o.totalResets||0)+1 };
    ST.saveChallenge(c);
    ST.set(K.LAST_CHECK, ST.today());
    return c;
  },
  confirmTonight(){
    const c = ST.getChallenge();
    const t = ST.today();
    if (c.completedNights.includes(t)) return { success:false, reason:'already', challenge:c };
    c.completedNights.push(t);
    c.currentStreak = c.completedNights.length;
    ST.saveChallenge(c);
    ST.set(K.LAST_CHECK, t);
    return { success:true, challenge:c };
  },
  isTonightDone(){ const c = ST.getChallenge(); return c.completedNights.includes(ST.today()) },

  // ─── Prayer ───
  getPrayer(){
    return ST.get(K.PRAYER, { date:null, fajr:'05:00', sunrise:'06:30', dhuhr:'13:00', asr:'16:30', maghrib:'20:00', isha:'21:30', tahajjud:'03:00', isMock:true });
  },
  hasTodayPrayer(){ const p = ST.getPrayer(); return p.date === ST.today() && !p.isMock },

  // ─── Settings ───
  getSettings(){
    return ST.get(K.SETTINGS, { notif:true, silent:false, citySlug:'toshkent', cityName:'Toshkent (shahar)', cityRegion:'Toshkent shahri', notifMin:30 });
  },
  saveSetting(k, v){ const s = ST.getSettings(); s[k] = v; ST.set(K.SETTINGS, s) },

  // ─── Quote index ───
  getQIdx()  { return ST.get(K.QUOTE_IDX, 0) },
  saveQIdx(i){ ST.set(K.QUOTE_IDX, i) },
};