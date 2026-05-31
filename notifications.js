/* ═══════════════════════════════════════════════════
   NOTIFICATIONS — notifications.js
   Browser Push Notification scheduler
═══════════════════════════════════════════════════ */
import { ST } from './storage.js';

const MOON_ICON = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
  '<circle cx="32" cy="32" r="30" fill="#c9943a"/>' +
  '<circle cx="42" cy="28" r="24" fill="#05080f"/></svg>'
);

export const Notif = {
  async req(){
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied')  return 'denied';
    try { return await Notification.requestPermission() } catch(e) { return 'error' }
  },

  ok(){ return 'Notification' in window && Notification.permission === 'granted' },

  send(title, opts = {}){
    if (!this.ok()) return;
    try {
      const n = new Notification(title, { icon: MOON_ICON, tag: '90k-tahajjud', ...opts });
      n.onclick = () => { window.focus(); n.close(); };
    } catch(e) {}
  },

  _timers: [],
  cancelAll(){ this._timers.forEach(clearTimeout); this._timers = []; },

  schedule(tahTime, minBefore = 30){
    if (!this.ok()) return;
    this.cancelAll();
    const s = ST.getSettings();
    if (!s.notif) return;
    const now = new Date();
    const [h, m] = tahTime.split(':').map(Number);
    let d = new Date();
    d.setHours(h, m - minBefore, 0, 0);
    if (d <= now) d.setDate(d.getDate() + 1);
    const ms = d - now;
    this._timers.push(setTimeout(() => {
      if (!ST.isTonightDone()){
        const c    = ST.getChallenge();
        const n    = (c.currentStreak || 0) + 1;
        const msgs = [
          `${n}-kecha sizni kutmoqda! 🤲`,
          `Kechaning eng muborak soati keldi. 🌙`,
          '"Rabb\'ingiz tunning oxirgi uchdan birida pastki samoga tushadi..." ✨',
          `${90 - n + 1} kecha qoldi. Har biri oltin. 🏆`,
        ];
        this.send('🌙 90 Kecha – Tahajjud Vaqti!', { body: msgs[Math.floor(Math.random() * msgs.length)] });
      }
    }, ms));
  },

  test(){ this.send('🌙 90 Kecha – Test', { body: 'Bildirishnomalar muvaffaqiyatli sozlandi! ✨' }); },
};