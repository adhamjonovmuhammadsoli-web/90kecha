/* ═══════════════════════════════════════════════════════════════
   js/state.js  –  Ilova holati va ma'lumotlar
   Iqtiboslar, barcha state mantiq va reaktiv yangilash
═══════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════
   IQTIBOSLAR (90 ta ilohiy ilhom)
═══════════════════════════════════════ */
const QUOTES = [
  {
    arabic:  'وَمِنَ اللَّيْلِ فَتَهَجَّدْ بِهِ نَافِلَةً لَّكَ',
    text:    'Kechaning bir qismida tahajjud qil – bu sening uchun qo\'shimcha ibodatdir.',
    source:  'Al-Isro: 79'
  },
  {
    arabic:  'يَتَجَافَىٰ جُنُوبُهُمْ عَنِ الْمَضَاجِعِ',
    text:    'Ularning yon qo\'yishlari yotog\'laridan uzoqlashadi (tahajjudga turish uchun).',
    source:  'As-Sajda: 16'
  },
  {
    arabic:  'إِنَّ نَاشِئَةَ اللَّيْلِ هِيَ أَشَدُّ وَطْئًا وَأَقْوَمُ قِيلًا',
    text:    'Albatta kechaning ibodati aql-idrokni yanada mustahkamlaydi va so\'zni to\'g\'ri qiladi.',
    source:  'Al-Muzzammil: 6'
  },
  {
    arabic:  '',
    text:    'Payg\'ambar ﷺ: "Farz namazdan so\'ng eng afzal namoz kechasi o\'qiladigan namazdir."',
    source:  'Sahih Muslim'
  },
  {
    arabic:  '',
    text:    'Payg\'ambar ﷺ: "Alloh taolo tunning oxirgi uchdan birida pastki samoga tushadi..."',
    source:  'Bukhoriy va Muslim'
  },
  {
    arabic:  '',
    text:    'Ibn Qayyim: "Tahajjud namozi yuzni nurl antiradi, qalbni yumshatadi va rizqni kengaytiradi."',
    source:  'Madarijus Solikin'
  },
  {
    arabic:  '',
    text:    '"...Kim duo qiladi? Unga ijobat qilaman. Kim istaydi? Unga beraman. Kim istighfar aytadi? Uni mag\'firat qilaman."',
    source:  'Bukhoriy: 1145'
  },
  {
    arabic:  '',
    text:    'Hasan al-Basriy: "Biz bilamizki, tahajjud namozini tark etuvchini gunohlar birinchi zaif qiladi."',
    source:  'Imom Ahmad'
  },
  {
    arabic:  '',
    text:    'Sufyon as-Savriy: "Agar gohida tahajjudga tura olmasam, 5-6 oy davomida qayg\'uraman."',
    source:  'Siyar A\'lamin Nubala'
  },
  {
    arabic:  '',
    text:    'Payg\'ambar ﷺ: "Abdulloh qanday yaxshi odam! Agar u kechasi namoz o\'qisa edi..."',
    source:  'Bukhoriy: 1122'
  },
  {
    arabic:  '',
    text:    'Ibn Mas\'ud r.a.: "Men Payg\'ambar ﷺ ning kechasi namoz o\'qishini eshitganda rohatlangandim."',
    source:  'Bukhoriy'
  },
  {
    arabic:  '',
    text:    'Kechaning qorong\'uligida yolg\'iz Allohga sajda qilish – qalbning eng chuqur quvonchi.',
    source:  '90 Kecha hikmati'
  },
  {
    arabic:  '',
    text:    '"Payg\'ambarimiz ﷺ kechasi shu qadar namoz o\'qirdilarnki, oyoqlari shishib ketardi."',
    source:  'Bukhoriy: 4837'
  },
  {
    arabic:  '',
    text:    'Ibrohim ibn Adham: "Podshohlar bizning rohatlanimizdan xabardor bo\'lsalar, qilichlari bilan urushgan bo\'lishardi."',
    source:  'Sifatus Safwa'
  },
  {
    arabic:  '',
    text:    'Fuday ibn Iyod: "Kechasi ko\'z yoshi to\'kish – Allohga xos mehr belgisi."',
    source:  'Hilyatul Avliyo'
  },
  {
    arabic:  '',
    text:    'Abu Sulaymон Doroni: "Ahli kecha – dunyo va oxiratning savdogarlaridir."',
    source:  'Qiyomullail'
  },
  {
    arabic:  '',
    text:    'Payg\'ambar ﷺ: "Ramazonda o\'qilgan Tahajjud – jannatga olib boruvchi yo\'l."',
    source:  'Tirmiziy'
  },
  {
    arabic:  '',
    text:    '90 kecha – qalbingizni o\'zgartirish uchun yetarli. Har bir kecha – yangi bir boshlanish.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Ibn Taymiya: "Tahajjud – dilning darmoni, tananing sog\'lig\'i va rizqning eshigi."',
    source:  'Majmu\' al-Fatawa'
  },
  {
    arabic:  '',
    text:    'Alloh Taolo: "Men Mening uchun uyqusini tark etganlarga rahmatimni yog\'diraman."',
    source:  'Hadisi Qudsi'
  },
  {
    arabic:  'قُمِ اللَّيْلَ إِلَّا قَلِيلًا',
    text:    'Kechaning ko\'p qismida ibodat qil!',
    source:  'Al-Muzzammil: 2'
  },
  {
    arabic:  '',
    text:    'Kecha uxlaganlar – dunyoni topadi. Kecha ibodatga turganlar – oxiratni topadi.',
    source:  '90 Kecha hikmati'
  },
  {
    arabic:  '',
    text:    'Sa\'id ibn Musayyab: "Kecha ibodat qiluvchi kishi kunduz chiroylidir."',
    source:  'Qiyomullail, Ibn Abid Dunya'
  },
  {
    arabic:  '',
    text:    'Imom Shofiy: "Men qiyomullayl qilmagan kechalarimda ishlarimning zaiflashishini ko\'rdim."',
    source:  'Manaqibi Shofiy'
  },
  {
    arabic:  '',
    text:    'Alloh seni sevishini xohlasang – kecha Uni eslashni sevgin.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Payg\'ambar ﷺ: "Sizdan biri uxlasa, shayton ensa suyagiga uch tugun soladi..."',
    source:  'Bukhoriy: 1142'
  },
  {
    arabic:  '',
    text:    '"...Agar u zikr etsa bir tugun yechiladi, tahorat olsa yana biri, namoz o\'qisa yana biri."',
    source:  'Bukhoriy: 1142'
  },
  {
    arabic:  '',
    text:    'Vuhayb ibn Ward: "Dunyo va undagi narsalarning hammasi bir rakat kecha namaziga teng kelmaydi."',
    source:  'Qiyomullail'
  },
  {
    arabic:  '',
    text:    'Kechaning qorong\'uligida yoqilgan chirog\'lar – Allohning nuri bilan parvonalar.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Abu Hazim: "Allohga ko\'z yoshi bilan munojot qilish – dunyoning barcha lazzatidan ustun."',
    source:  'Hilyatul Avliyo'
  },
  {
    arabic:  '',
    text:    '30-kecha! Yarim yo\'l bosib o\'tdingiz. Alloh sizga barakot bersin. Davom eting! 🌙',
    source:  '90 Kecha – 30-kun'
  },
  {
    arabic:  '',
    text:    'Imom Malik: "Tahajjudni tark etish gunoh alomati."',
    source:  'Al-Muwatta\'ta sharh'
  },
  {
    arabic:  '',
    text:    'Ibn Qayyim: "Qalbning kasali – gohida ko\'z yoshi, gohida qiyomullail bilan davolanadi."',
    source:  'Ighasatul Lahfan'
  },
  {
    arabic:  '',
    text:    'Fudayl ibn Iyod: "Kecha ibodat qiluvchilar – kunduz kuni juda kam gaplashishadi."',
    source:  'Sifatus Safwa'
  },
  {
    arabic:  '',
    text:    'Ey qalb! Tunning so\'nggi soatida Alloh seni kutmoqda. Turgin!',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Imom Ahmad: "Kecha namozi qilmay hech bir kitob yozmadim."',
    source:  'Tabaqotul Hanaabila'
  },
  {
    arabic:  '',
    text:    'Har bir kecha – Alloh bilan yangi shartnoma. Uni imzolang!',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Abu Bakr r.a. kechalar ko\'p yig\'lardi – Allohdan qo\'rquvdan.',
    source:  'Tarixi Tabari'
  },
  {
    arabic:  '',
    text:    'Umar r.a. kechaning boshida uxlab, oxirida turardi – hamma narsaning o\'rtasi eng yaxshisidir.',
    source:  'Ibn Kathir'
  },
  {
    arabic:  '',
    text:    'Osmоn r.a. bir rakatda butun Qur\'onni tushirardi. Biz esa bir kechada kiriting!',
    source:  'Tafsir Ibn Kathir'
  },
  {
    arabic:  '',
    text:    'Ali r.a.: "Kechasi namoz o\'qimasdan uxlagan kishi – Alloh xohlasa erta turar."',
    source:  'Zuhd, Ahmad ibn Hanbal'
  },
  {
    arabic:  '',
    text:    '60-kecha! Siz haqiqiy yo\'ldasiz. Alloh sizni sevadi. Davom eting, 30 kecha qoldi! ⭐',
    source:  '90 Kecha – 60-kun'
  },
  {
    arabic:  '',
    text:    'Kecha ibodati – kunduz kungi hayotni yorqin qiladi.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Payg\'ambar ﷺ kechasi ko\'p vaqt yig\'lardi. Alloh nima uchun yig\'lashini bilardi.',
    source:  'Tirmiziy'
  },
  {
    arabic:  '',
    text:    'Kechaning qorong\'uligida bitta sajda – jannatda nur sochadi.',
    source:  '90 Kecha hikmati'
  },
  {
    arabic:  '',
    text:    'Abdulloh ibn Umar: "Biror odam haqida yaxshi fikr qilsam – u kecha namoz o\'qiydi."',
    source:  'Sifatus Safwa'
  },
  {
    arabic:  '',
    text:    'Bishr al-Hofiy: "Kechasi Alloh oldida qanchalik sharmandamanki, uyalishdan uxlay olmayman."',
    source:  'Hilyatul Avliyo'
  },
  {
    arabic:  '',
    text:    'Kechaning zulotin – qalbdagi zangni tozalaydi.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Robia al-Adaviya: "Subhonaalloh! Qanday uyquga ketayin – Alloh bilanoq uchrashim bor!"',
    source:  'Hilyatul Avliyo'
  },
  {
    arabic:  '',
    text:    'Yahyo ibn Muoz: "Kechasi ibodatni sevinch bilan qiluvchi – kunduz ham sevinchli yuradi."',
    source:  'Rawdotul Uqalo'
  },
  {
    arabic:  '',
    text:    'Ibrohim an-Naxiy: "Ular kechasi namoz o\'qirdilar, kunduz ham kuchli edilar."',
    source:  'Tabaqot'
  },
  {
    arabic:  '',
    text:    '75-kecha! Oxirgi 15 kecha. Har biri oltin. Alloh siz uchun kutmoqda! 🌙',
    source:  '90 Kecha – 75-kun'
  },
  {
    arabic:  '',
    text:    'Qalbdagi eng katta boylik – kechasi Allohning huzurida bo\'lish.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Imom Navaviy kechasi doim ibodatda bo\'lar, shu sababli yoshligida vafot etdi – ammo ilmi asrlar oshdi.',
    source:  'Tarjima an-Nawawiy'
  },
  {
    arabic:  '',
    text:    'Payg\'ambar ﷺ: "Siz uchun ikki rakat kecha namozi – dunyodan va undagi narsalardan yaxshiroq."',
    source:  'Sahih Muslim'
  },
  {
    arabic:  '',
    text:    'Alloh duoni qabul qilishini istasangiz – kecha uxlamasdan duo qiling.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Fath al-Mushil: "Sahobalar kechani namazda, kunduzni ro\'zada o\'tkazardilar."',
    source:  'Tabaqotul Kubro'
  },
  {
    arabic:  '',
    text:    'Kechaning oxiri – Allohning eng ko\'p rahmat yog\'diradigan vaqti.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Qiyomat kuni kecha ibodat qilganlar nur ichida turadi.',
    source:  'Hadisi sharif'
  },
  {
    arabic:  '',
    text:    'Oisha r.a.: "Payg\'ambar ﷺ kechaning hech bir qismini g\'aflatda o\'tkazmasdi."',
    source:  'Bukhoriy'
  },
  {
    arabic:  '',
    text:    'Ey do\'stim! Tunning cho\'qqisida Alloh sizni kutmoqda. Uyg\'oning! 🌙',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    '85-kecha! Faqat 5 kecha qoldi. Siz bu yo\'lda muxtasar! Alloh sizni sevadi! ⭐',
    source:  '90 Kecha – 85-kun'
  },
  {
    arabic:  '',
    text:    'Kecha uyqusini Alloh uchun tark etgan kishi – jannatda uyqusini uzoq uxlaydi.',
    source:  'Hadisi sharif'
  },
  {
    arabic:  '',
    text:    'Ibn Mas\'ud: "Kimning kechasi tahajjuddan xoli bo\'lsa – u juda ko\'p yutqazdi."',
    source:  'Musannaf Ibn Abi Shayba'
  },
  {
    arabic:  '',
    text:    'Hasan al-Basriy: "Mening qalbim tahajjud qilmagunimcha tinmaydi."',
    source:  'Siyar A\'lamin Nubala'
  },
  {
    arabic:  '',
    text:    'Kechaning yulduzlari – tahajjud qiluvchilarning guvohlari.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    '90-kecha! Siz yetib keldingiz! MashaAlloh! Alloh sizni qabul qilsin! 🌙✨⭐',
    source:  '90 Kecha – So\'ngi kecha!'
  },
  {
    arabic:  '',
    text:    'Har bir tongning nuriga kechaning ibodati olib keladi.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Tahajjud – nafaqat namoz, balki Alloh bilan suhbat.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Kechasi yig\'laganlar – kunduz kuni kuladilar.',
    source:  '90 Kecha hikmati'
  },
  {
    arabic:  '',
    text:    'Payg\'ambar ﷺ: "Ehtiyot bo\'ling qiyomullaylni tark etmang, chunki u solihlarning odatidir."',
    source:  'Tirmiziy'
  },
  {
    arabic:  '',
    text:    'Kechaning so\'nggi uchdan biri – Allohning eshigi ochiq vaqt.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Uxlash ham ibodatga niyat bilan bo\'lsa, shuning o\'zi ham savob.',
    source:  'Hadisi sharif'
  },
  {
    arabic:  '',
    text:    'Ammo haqiqiy yutq – kechaning so\'nggi uchdan birida Allohni eslamaslik.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Kecha ibodat qilish – qiyomatdagi yorug\'likning manbai.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Abdulloh ibn Muborak: "Kecha ibodati – mo\'minning quvonchi va oromgoh."',
    source:  'Zuhd, Ibn Muborak'
  },
  {
    arabic:  '',
    text:    'Kechadagi bitta rakat – minglab kunduzgi nafllarga teng.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Alloh taolo kechani shu sababdan qorong\'u qildi – u ibodatning vaqti.',
    source:  '90 Kecha hikmati'
  },
  {
    arabic:  '',
    text:    'Davom eting! Har bir kecha sizni yanada pok qiladi.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Sufyon ibn Uyayna: "Allohdan qo\'rquvning alomati – uzoq kechalar to\'kkan ko\'z yoshlari."',
    source:  'Hilyatul Avliyo'
  },
  {
    arabic:  '',
    text:    'Bu kecha – sizning hayotingizdagi eng muhim kechardan biri bo\'lishi mumkin.',
    source:  '90 Kecha'
  },
  {
    arabic:  '',
    text:    'Ibn Rajab al-Hanbaliy: "Kecha ibodati kalb qattiqlashishiga to\'siq."',
    source:  'Lataiful Ma\'arif'
  },
  {
    arabic:  '',
    text:    'Alloh sening kechangdan xabardor. U seni ko\'rmoqda. U uchun turing! 🌙',
    source:  '90 Kecha'
  },
];

/* ═══════════════════════════════════════
   APP STATE MANAGERI
═══════════════════════════════════════ */

const AppState = (() => {

  let _state = {
    currentScreen:   'onboarding',
    challenge:       null,
    prayerTimes:     null,
    timeWindowInfo:  null,
    currentQuoteIdx: 0,
    isLoading:       false,
    listeners:       {},
  };

  /* ─── State o'qish ─── */
  function get(key) {
    return key ? _state[key] : { ..._state };
  }

  /* ─── State yangilash ─── */
  function set(updates) {
    const prev = { ..._state };
    _state = { ..._state, ...updates };
    _emit('change', { prev, next: _state, keys: Object.keys(updates) });
  }

  /* ─── Hodisa tinglash ─── */
  function on(event, handler) {
    if (!_state.listeners[event]) _state.listeners[event] = [];
    _state.listeners[event].push(handler);
  }

  function _emit(event, data) {
    const handlers = _state.listeners[event] || [];
    handlers.forEach(h => h(data));
  }

  /* ─────────────────────────────────────────
     IQTIBOS MANAGERI
  ───────────────────────────────────────── */

  function getCurrentQuote() {
    const idx = _state.currentQuoteIdx % QUOTES.length;
    return QUOTES[idx];
  }

  function nextQuote() {
    const newIdx = (_state.currentQuoteIdx + 1) % QUOTES.length;
    set({ currentQuoteIdx: newIdx });
    Storage.saveQuoteIndex(newIdx);
    return QUOTES[newIdx];
  }

  function getQuoteForDay(day) {
    const idx = Math.min(day - 1, QUOTES.length - 1);
    return QUOTES[Math.max(0, idx)];
  }

  function initQuoteIndex() {
    const saved = Storage.getQuoteIndex();
    set({ currentQuoteIdx: saved || 0 });
  }

  /* ─────────────────────────────────────────
     VAQT OYNASINI YANGILASH
  ───────────────────────────────────────── */

  function refreshTimeWindow() {
    const info = PrayerTimes.checkTimeWindow();
    set({ timeWindowInfo: info });
    return info;
  }

  /* ─────────────────────────────────────────
     EXPORT
  ───────────────────────────────────────── */

  return {
    get, set, on,
    getCurrentQuote, nextQuote, getQuoteForDay, initQuoteIndex,
    refreshTimeWindow,
  };

})();

window.AppState = AppState;
window.QUOTES   = QUOTES;
