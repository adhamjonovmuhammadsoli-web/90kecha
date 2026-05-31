/* ═══════════════════════════════════════════════════
   PRAYER TIMES — prayer.js
   Shaharlar ro'yxati, fallback vaqtlar,
   namozvaqti.uz dan yuklash, tahajjud hisoblash
═══════════════════════════════════════════════════ */
import { ST, K } from './storage.js';

export const CITIES = [
  {slug:'toshkent',  name:'Toshkent (shahar)', region:'Toshkent shahri'},
  {slug:'angren',    name:'Angren',             region:'Toshkent viloyati'},
  {slug:'bekobod',   name:'Bekobod',            region:'Toshkent viloyati'},
  {slug:'boka',      name:"Bo'ka",              region:'Toshkent viloyati'},
  {slug:'gazalkent', name:"Ga'zalkent",         region:'Toshkent viloyati'},
  {slug:'nurafshon', name:'Nurafshon',          region:'Toshkent viloyati'},
  {slug:'olmaliq',   name:'Olmaliq',            region:'Toshkent viloyati'},
  {slug:'yangiyol',  name:"Yangiyo'l",          region:'Toshkent viloyati'},
  {slug:'andijon',   name:'Andijon',            region:'Andijon viloyati'},
  {slug:'asaka',     name:'Asaka',              region:'Andijon viloyati'},
  {slug:'shahrixon', name:'Shahrixon',          region:'Andijon viloyati'},
  {slug:'fargona',   name:"Farg'ona",           region:"Farg'ona viloyati"},
  {slug:'margilon',  name:"Marg'ilon",          region:"Farg'ona viloyati"},
  {slug:'qoqon',     name:"Qo'qon",            region:"Farg'ona viloyati"},
  {slug:'namangan',  name:'Namangan',           region:'Namangan viloyati'},
  {slug:'chortoq',   name:'Chortoq',            region:'Namangan viloyati'},
  {slug:'chust',     name:'Chust',              region:'Namangan viloyati'},
  {slug:'samarqand', name:'Samarqand',          region:'Samarqand viloyati'},
  {slug:'kattaqorgon',name:"Kattaqo'rg'on",    region:'Samarqand viloyati'},
  {slug:'urgut',     name:'Urgut',              region:'Samarqand viloyati'},
  {slug:'buxoro',    name:'Buxoro',             region:'Buxoro viloyati'},
  {slug:'gijduvon',  name:"G'ijduvon",         region:'Buxoro viloyati'},
  {slug:'navoiy',    name:'Navoiy',             region:'Navoiy viloyati'},
  {slug:'zarafshon', name:'Zarafshon',          region:'Navoiy viloyati'},
  {slug:'qarshi',    name:'Qarshi',             region:'Qashqadaryo viloyati'},
  {slug:'shahrisabz',name:'Shahrisabz',         region:'Qashqadaryo viloyati'},
  {slug:'termiz',    name:'Termiz',             region:'Surxondaryo viloyati'},
  {slug:'denov',     name:'Denov',              region:'Surxondaryo viloyati'},
  {slug:'jizzax',    name:'Jizzax',             region:'Jizzax viloyati'},
  {slug:'guliston',  name:'Guliston',           region:'Sirdaryo viloyati'},
  {slug:'urganch',   name:'Urganch',            region:'Xorazm viloyati'},
  {slug:'xiva',      name:'Xiva',               region:'Xorazm viloyati'},
  {slug:'nukus',     name:'Nukus',              region:"Qoraqalpog'iston"},
];

export const REGIONS = [...new Set(CITIES.map(c => c.region))];

const FALLBACK = {
  1: {fajr:'06:20',sunrise:'07:58',dhuhr:'12:57',asr:'15:47',maghrib:'17:55',isha:'19:20'},
  2: {fajr:'05:55',sunrise:'07:25',dhuhr:'12:53',asr:'16:11',maghrib:'18:20',isha:'19:48'},
  3: {fajr:'05:15',sunrise:'06:43',dhuhr:'12:45',asr:'16:36',maghrib:'18:47',isha:'20:19'},
  4: {fajr:'04:27',sunrise:'05:55',dhuhr:'12:36',asr:'17:01',maghrib:'19:16',isha:'20:54'},
  5: {fajr:'03:44',sunrise:'05:15',dhuhr:'12:28',asr:'17:23',maghrib:'19:42',isha:'21:29'},
  6: {fajr:'03:13',sunrise:'04:51',dhuhr:'12:26',asr:'17:35',maghrib:'20:01',isha:'21:59'},
  7: {fajr:'03:23',sunrise:'04:58',dhuhr:'12:29',asr:'17:31',maghrib:'20:00',isha:'21:52'},
  8: {fajr:'03:59',sunrise:'05:28',dhuhr:'12:29',asr:'17:16',maghrib:'19:29',isha:'21:08'},
  9: {fajr:'04:41',sunrise:'06:04',dhuhr:'12:24',asr:'16:53',maghrib:'18:43',isha:'20:14'},
  10:{fajr:'05:24',sunrise:'06:42',dhuhr:'12:16',asr:'16:27',maghrib:'17:49',isha:'19:18'},
  11:{fajr:'06:06',sunrise:'07:24',dhuhr:'12:12',asr:'15:57',maghrib:'17:00',isha:'18:25'},
  12:{fajr:'06:35',sunrise:'08:04',dhuhr:'12:12',asr:'15:35',maghrib:'16:57',isha:'18:00'},
};

// ─── Helpers ───
export function t2m(t){ if (!t || !t.includes(':')) return 0; const [h,m] = t.split(':').map(Number); return h*60+m }
export function m2t(total){ const h = Math.floor(total/60)%24; const m = total%60; return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}` }

export function calcTahajjud(isha, fajr){
  let fM = t2m(fajr), iM = t2m(isha);
  if (fM <= iM) fM += 1440;
  return m2t((fM - Math.floor((fM - iM) / 3)) % 1440);
}

// ─── Fetch from namozvaqti.uz ───
export async function fetchPrayer(){
  if (ST.hasTodayPrayer()) return ST.getPrayer();
  const s    = ST.getSettings();
  const slug = s.citySlug || 'toshkent';
  try {
    const ctrl  = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const r     = await fetch(`https://namozvaqti.uz/shahar/${slug}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const html = await r.text();
    const doc  = new DOMParser().parseFromString(html, 'text/html');
    const res  = {};
    doc.querySelectorAll('h2').forEach(h2 => {
      const label = h2.textContent.trim().toLowerCase();
      const prev  = h2.previousSibling;
      const m     = (prev ? prev.textContent.trim() : '').match(/\d{2}:\d{2}/);
      if (!m) return;
      const time  = m[0];
      if      (label.includes('bomdod')) res.fajr    = time;
      else if (label.includes('quyosh')) res.sunrise = time;
      else if (label.includes('peshin')) res.dhuhr   = time;
      else if (label.includes('asr'))    res.asr     = time;
      else if (label.includes('shom'))   res.maghrib = time;
      else if (label.includes('xufton')) res.isha    = time;
    });
    if (!res.fajr || !res.isha) throw new Error('parse fail');
    res.tahajjud = calcTahajjud(res.isha, res.fajr);
    res.date     = ST.today();
    res.isMock   = false;
    ST.set(K.PRAYER, res);
    return res;
  } catch(e) {
    console.warn('[Prayer] fallback:', e.message);
    const mo    = new Date().getMonth() + 1;
    const b     = FALLBACK[mo] || FALLBACK[6];
    const times = { ...b, tahajjud: calcTahajjud(b.isha, b.fajr), date: ST.today(), isMock: true };
    ST.set(K.PRAYER, times);
    return times;
  }
}

// ─── Time window check ───
export function checkTimeWindow(){
  const p  = ST.getPrayer();
  const nm = new Date().getHours() * 60 + new Date().getMinutes();
  const WIN_START = 60, WIN_END = 240;        // 01:00 – 04:00
  const inWindow  = nm >= WIN_START && nm < WIN_END;
  const fM = t2m(p.fajr  || '05:00');
  const iM = t2m(p.isha  || '21:00');
  let status;
  if      (inWindow)           status = 'tahajjud';
  else if (nm >= fM && nm < 720)   status = 'morning';
  else if (nm >= 720 && nm < iM)   status = 'day';
  else                         status = 'evening';
  return { inWindow, status, nm, times: p };
}

// ─── Missed-night check ───
export function shouldReset(){
  const c         = ST.getChallenge();
  if (!c.isActive || c.currentStreak === 0) return false;
  const today     = ST.today();
  const yesterday = ST.yesterday();
  const lastCheck = ST.get(K.LAST_CHECK);
  if (lastCheck === today) return false;
  const nm        = new Date().getHours() * 60 + new Date().getMinutes();
  if (!(nm >= 240 && nm < 720)) return false;
  const missed    = !c.completedNights.includes(yesterday);
  ST.set(K.LAST_CHECK, today);
  return missed;
}