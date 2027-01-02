/* Fleet — v1 */
(function(){
'use strict';

/* ================= helpers ================= */
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2,'0');
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = p => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ((p||'x') + Math.random().toString(36).slice(2,10));
/* كل الأوقات والتواريخ بتوقيت القاهرة (توقيت الشركة) — عشان تليفون بمنطقة غلط
   ما يزوّدش ساعات، ولأن يوم الشغل في مصر بيتقفل بتوقيت مصر. */
const CAIRO_TZ = 'Africa/Cairo';
const _cf = new Intl.DateTimeFormat('en-GB', {timeZone: CAIRO_TZ, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false});
function cairoParts(d){
  const o = {}; for(const p of _cf.formatToParts(d||new Date())) o[p.type] = p.value;
  if(o.hour === '24') o.hour = '00';
  return o;
}
const dkey = d => { const p = cairoParts(d); return p.year+'-'+p.month+'-'+p.day; };
const shift = n => { const p = cairoParts(); const t = new Date(Date.UTC(+p.year, +p.month-1, +p.day)); t.setUTCDate(t.getUTCDate()+n); return t.toISOString().slice(0,10); };
const ARD = ['الأحد','الاتنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const ARM = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const arDate = d => { const p = cairoParts(d); const wd = new Date(Date.UTC(+p.year, +p.month-1, +p.day)).getUTCDay(); return ARD[wd]+' '+Number(p.day)+' '+ARM[Number(p.month)-1]; };
const t12 = t => { if(!t) return '—'; const a = String(t).split(':'); let h = Number(a[0]), m = Number(a[1]||0); const ap = h < 12 ? 'ص' : 'م'; let hh = h % 12; if(hh === 0) hh = 12; return hh+':'+pad(m)+' '+ap; };
const nowT = () => { const p = cairoParts(); return p.hour+':'+p.minute; };
const mins = t => { const a = String(t||'0:0').split(':'); return Number(a[0])*60 + Number(a[1]||0); };
const half = h => Math.round(h*2)/2;
const shortDate = d => { const t = String(d||''); if(t.length < 10) return t; return Number(t.slice(8,10)) + ' ' + ARM[Number(t.slice(5,7))-1]; };
const initial = n => { const c = String(n||'؟').trim().charAt(0) || '؟'; return ('أإآٱ').indexOf(c) >= 0 ? 'ا' : c; };

/* ================= icons ================= */
const I = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/></svg>',
  trips:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="5" width="18" height="5" rx="2"/><rect x="3" y="14" width="18" height="5" rx="2"/><circle cx="7" cy="7.5" r=".9" fill="currentColor"/><circle cx="7" cy="16.5" r=".9" fill="currentColor"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  car:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16.5v-3.2c0-.5.1-.9.4-1.3l1.5-2.4A2 2 0 0 1 7.6 8.6h8.8a2 2 0 0 1 1.7 1l1.5 2.4c.3.4.4.8.4 1.3v3.2"/><path d="M3.5 16.5h17"/><circle cx="7.4" cy="17.6" r="1.6"/><circle cx="16.6" cy="17.6" r="1.6"/><path d="M6 12.6h12"/></svg>',
  user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c.9-3.4 3.7-5.2 7.2-5.2s6.3 1.8 7.2 5.2"/></svg>',
  bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6.5 10a5.5 5.5 0 1 1 11 0c0 3.3 1 4.6 1.8 5.4H4.7C5.5 14.6 6.5 13.3 6.5 10z"/><path d="M10 18.5a2.2 2.2 0 0 0 4 0"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4 4"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.2 3.8h3l1.4 3.6-2 1.4a11 11 0 0 0 5.6 5.6l1.4-2 3.6 1.4v3a2 2 0 0 1-2.2 2A16.4 16.4 0 0 1 4.2 6a2 2 0 0 1 2-2.2z"/></svg>',
  pencil:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 20 4.2-1 10-10a2.2 2.2 0 0 0-3.1-3.1l-10 10z"/></svg>',
  chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3 1.8"/></svg>',
  cube:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.6 20 8v8l-8 4.4L4 16V8z"/><path d="m4 8 8 4.4L20 8"/><path d="M12 12.4v8"/></svg>',
  wifi:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4.5 9.5a12 12 0 0 1 15 0"/><path d="M7.5 12.8a8 8 0 0 1 9 0"/><path d="M10.3 16a4 4 0 0 1 3.4 0"/><circle cx="12" cy="19" r=".9" fill="currentColor" stroke="none"/></svg>',
  tracker:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="10" width="11" height="8" rx="2.6"/><path d="M9.6 6.6a4 4 0 0 1 4.8 0"/><path d="M7.6 4.3a7 7 0 0 1 8.8 0"/><circle cx="12" cy="14" r="1.1" fill="currentColor" stroke="none"/></svg>',
  warn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.2 21 19.5H3z"/><path d="M12 9.6v4.2"/><circle cx="12" cy="16.6" r=".95" fill="currentColor" stroke="none"/></svg>',
  filetext:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h6.4L18.5 8.6v11.9h-11.5z"/><path d="M13.4 3.5v5.1h5.1"/><path d="M9.4 12.6h6.2M9.4 16h6.2"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 19 6v6c0 4.2-3 7.1-7 8.6-4-1.5-7-4.4-7-8.6V6z"/><path d="M8.9 11.9l2.2 2.2 4.1-4.3"/></svg>',
  people:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.2" cy="8.4" r="2.9"/><path d="M3.8 19.6c0-3 2.4-5.4 5.4-5.4s5.4 2.4 5.4 5.4"/><path d="M15.9 5.9a2.9 2.9 0 0 1 0 5.4"/><path d="M17.3 14.5c1.8.8 3 2.6 3 5.1"/></svg>',
  zone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 2.3"><path d="M4.6 8.3 11.2 4.6l8.2 3.3v7.5l-7.4 4.1-7.4-4z"/></svg>',
  map2:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4.6 3.6 6.9v12.5L9 17.1l6 2.3 5.4-2.3V4.6L15 6.9z"/><path d="M9 4.6v12.5M15 6.9v12.5"/><circle cx="12" cy="11" r="1.2" fill="currentColor" stroke="none"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.4 18.5a4.2 4.2 0 0 0 .3-8.4 6 6 0 0 0-11.4 1.6A3.6 3.6 0 0 0 7 18.5z"/></svg>',
  out:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H15"/><path d="M18 12H9.5"/><path d="m15.5 8.5 3.5 3.5-3.5 3.5"/></svg>',
  file:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6.5 3.5h7L18 8v12.5H6.5z"/><path d="M13.5 3.5V8H18"/></svg>',
  dots:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  filter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 8h16M7 12h10M10 16h4"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.9 12.2h8.6L17.2 7"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
  wrench:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14.5 3.5a5.5 5.5 0 0 0-4.9 8L4 17.1a2 2 0 0 0 2.9 2.9l5.6-5.6a5.5 5.5 0 0 0 8-4.9l-3 3-2.9-.6-.6-2.9z"/></svg>',
  fuel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 20V5.5A1.5 1.5 0 0 1 6.5 4h5A1.5 1.5 0 0 1 13 5.5V20"/><path d="M3.5 20h11"/><path d="M13 9h3.5a2 2 0 0 1 2 2v5.5a1.5 1.5 0 0 0 3 0V11l-2-2"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.5 19 6v6c0 4.3-3 7-7 8.5C8 19 5 16.3 5 12V6z"/><path d="m9 12 2 2 4-4"/></svg>',
  key:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="8" r="3.6"/><path d="m10.6 10.6 7.4 7.4M15 15l2-2M17.5 17.5 19 16"/></svg>',
  camera:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8.5h3l1.4-2h7.2l1.4 2h3v10H4z"/><circle cx="12" cy="13" r="3.2"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/></svg>',
  target:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="6.4"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6"/></svg>',
  qr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="3.5" width="6" height="6" rx="1.5"/><rect x="14.5" y="3.5" width="6" height="6" rx="1.5"/><rect x="3.5" y="14.5" width="6" height="6" rx="1.5"/><path d="M14.5 14.5h2.5v2.5h-2.5zM19.5 19.5H21M19.5 14.5H21v2"/></svg>'
};

/* ================= store ================= */
const IS_TEST = location.search.indexOf('selftest') >= 0;
const KEY = IS_TEST ? 'fleet.selftest' : 'fleet.v2';
/* علامة إنه خرج بنفسه: بعد كده شاشة الدخول هي أول حاجة يشوفها، مش التطبيق */
const LOGOUT_KEY = 'fleet.loggedOut';
let S = null;

function emptyState(){
  return {cars:[], drivers:[], sites:[], trips:[], overtime:[], maint:[], fuel:[], docs:[], handover:[], viol:[], book:[], zones:[], pins:{sb:null, sites:{}},
    settings:{otStart:'21:00', org:'', version:'1.0', me:{name:'', role:'', phone:''}}};
}
function demoData(){
  const drivers = [
    {id:'d1', name:'محمود سيد',   phone:'0100 123 4567'},
    {id:'d2', name:'أحمد فتحي',   phone:'0100 123 4568'},
    {id:'d3', name:'سيد إبراهيم', phone:'0100 123 4569'},
    {id:'d4', name:'مصطفى حسن',   phone:'0100 123 4570'},
    {id:'d5', name:'كريم عبد الله',phone:'0100 123 4571'},
    {id:'d6', name:'رمضان علي',   phone:'0100 123 4572'}
  ];
  const sites = [
    {id:'s1', name:'نسر 1'}, {id:'s2', name:'نسر 2'}, {id:'s3', name:'نسر 3'},
    {id:'s4', name:'صقر'},  {id:'s5', name:'كينيا'}
  ];
  const cars = [
    {id:'c1', name:'تويوتا هايس',     model:'2022', plate:'أ ب ج 4821', status:'شغالة',   driverId:'d1', site:'نسر 2',  last:'9:12 ص'},
    {id:'c2', name:'هيونداي H1',      model:'2021', plate:'رن ب 7314', status:'شغالة',   driverId:'d2', site:'كينيا',  last:'9:05 ص'},
    {id:'c3', name:'ميتسوبيشي L300',  model:'2020', plate:'س ط ع 2290', status:'في SB', driverId:'d3', site:SB_NAME, last:'8:20 ص'},
    {id:'c4', name:'تويوتا كوستر',    model:'2019', plate:'ن ص ر 1058', status:'صيانة',   driverId:'d4', site:'الورشة', last:'امبارح'},
    {id:'c5', name:'تويوتا هايس',     model:'2022', plate:'ط ق ل 5567', status:'شغالة',   driverId:'d5', site:'صقر',    last:'8:15 ص'},
    {id:'c6', name:'تويوتا هايس',     model:'2023', plate:'ب و م 9021', status:'شغالة',   driverId:'d6', site:'نسر 3',  last:'7:30 ص'}
  ];
  const T = (id, carId, driverId, siteId, date, start, end, status, km, equip, notes) =>
    ({id, carId, driverId, siteId, date, start, end, status, km:km||0, equip:equip||[], notes:notes||'', docRef:null});
  const trips = [
    T('t1','c6','d6','s3', dkey(), '07:30','09:00','خلص',     31, [{n:'صمام بوابة',q:2}]),
    T('t2','c5','d5','s4', dkey(), '08:15','09:30','خلص',     18, [{n:'طلمبة حقن',q:1}]),
    T('t3','c1','d1','s2', dkey(), '08:40', null,  'في الطريق',24, [{n:'صمام بوابة',q:1},{n:'طلمبة حقن',q:1}], 'تحميل المعدات من المخزن قبل الانطلاق'),
    T('t4','c2','d2','s5', dkey(), '09:05', null,  'في الموقع',12, [{n:'صمام بوابة',q:2}]),
    T('t5','c1','d1','s1', dkey(), '07:00','07:50','خلص',      9, []),
    T('t6','c6','d6','s2', dkey(), '10:20', null,  'في الطريق',14, [{n:'فلتر وقود',q:4}]),
    T('t7','c1','d1','s3', shift(-1),'08:10','10:00','خلص',   27, []),
    T('t8','c2','d2','s4', shift(-1),'09:20','11:15','خلص',   22, []),
    T('t9','c5','d5','s5', shift(-1),'07:45','09:10','خلص',   16, []),
    T('t10','c6','d6','s1',shift(-1),'11:00','12:30','خلص',   13, []),
    T('t11','c3','d3','s2',shift(-1),'13:00','14:20','خلص',   19, []),
    T('t12','c1','d1','s2', shift(-2),'08:00','09:40','خلص',  25, []),
    T('t13','c5','d5','s3', shift(-2),'09:30','11:00','خلص',  20, []),
    T('t14','c2','d2','s1', shift(-3),'07:20','09:00','خلص',  18, []),
    T('t15','c6','d6','s4', shift(-3),'10:00','12:10','خلص',  33, []),
    T('t16','c1','d1','s5', shift(-4),'08:30','10:20','خلص',  28, []),
    T('t17','c3','d3','s1', shift(-5),'07:50','09:15','خلص',  15, []),
    T('t18','c5','d5','s2', shift(-6),'09:00','10:30','خلص',  21, [])
  ];
  const O = (driverId, date, exit, manual, note) => ({id:uid('o'), driverId, date, exit, manual: manual==null?null:manual, note:note||''});
  const overtime = [
    O('d1', dkey(),     '00:30'), O('d2', dkey(),     '00:45'), O('d6', dkey(), '23:20'),
    O('d1', shift(-1),  '23:00'), O('d2', shift(-1),  '00:00'), O('d3', shift(-1), '22:30'),
    O('d5', shift(-1),  '01:00'), O('d6', shift(-1),  '23:45'),
    O('d1', shift(-2),  '23:30'), O('d3', shift(-2),  '00:20'), O('d5', shift(-2), '22:15'),
    O('d2', shift(-3),  '23:10'), O('d4', shift(-3),  '00:40'),
    O('d6', shift(-4),  '23:50'), O('d1', shift(-5),  '00:10')
  ];
  return {cars, drivers, sites, trips, overtime,
    settings:{otStart:'21:00', org:'', version:'1.0', me:{name:'محمد كني', role:'مدير الحركة', phone:'0100 000 0000'}}};
}
/* نقطة الانطلاق: الاسم اللي بيتعرض للمستخدم. القيمة المخزنة للحالة تفضل «في SB»
   عشان الصفوف القديمة في الداتابيز متبوظش. */
const SB_NAME = 'Sigma Base';
const ST_SB = 'في SB';
const stLabel = s => (s === ST_SB || s === 'في الجراج') ? ('في ' + SB_NAME) : s;

function normalizeState(o){
  const fix = v => (typeof v === 'string') ? v.replace(/في الجراج/g, ST_SB).replace(/الجراج/g, SB_NAME).replace(/^SB$/, SB_NAME) : v;
  (o.cars||[]).forEach(c => { c.status = fix(c.status); c.site = fix(c.site); });
  (o.trips||[]).forEach(t => { t.siteName = fix(t.siteName); t.status = fix(t.status); });
  (o.sites||[]).forEach(x => { x.name = fix(x.name); });
  return o;
}
function load(){
  try { const raw = localStorage.getItem(KEY); if(raw){ const o = JSON.parse(raw); if(o && o.cars){ if(!o.pins) o.pins = {sb:null, sites:{}}; if(!o.pins.sites) o.pins.sites = {}; return normalizeState(o); } } } catch(e){}
  const s = emptyState();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch(e){}
  return s;
}
function save(){
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){ toast('مش قادر أحفظ على الموبايل'); }
  try { if(window.FleetCloud) FleetCloud.queuePush(S); } catch(e){}
}
const car = id => S.cars.find(c => c.id === id) || {name:'—', plate:'', status:''};
const drv = id => S.drivers.find(d => d.id === id) || {name:'—', phone:''};
const site = id => S.sites.find(s => s.id === id) || {name:'—'};
const siteNameOf = t => (t && (t.siteName || (S.sites.find(s => s.id === t.siteId)||{}).name)) || '—';
const tripsOn = d => S.trips.filter(t => t.date === d);
const otOn = d => S.overtime.filter(o => o.date === d);
function otHours(o){
  if(o.manual != null) return Number(o.manual);
  /* حساب بس على ساعة الحيطة المخزّنة (مفيش أي منطقة زمنية هنا):
     بداية السهر من الإعدادات، والخروج من الصف. لو الخروج قبل بداية السهر
     بكتير (قبل نص الليل) يبقى خرج بعد نص الليل، ولو خرج قبل البداية أصلاً = صفر. */
  const st = mins(S.settings.otStart);
  let e = mins(o.exit);
  if(e < st){
    if(e < 12*60) e += 24*60;
    else return 0;
  }
  return Math.min(16, half(Math.max(0, e - st) / 60));
}
const tripMin = t => {
  if(t.end) return Math.max(0, mins(t.end) - mins(t.start));
  if(t.date === dkey()){ const n = mins(nowT()); return Math.max(0, n - mins(t.start)); }
  return 0;
};
const statusCls = s => s === 'شغالة' ? 'go' : (s === 'في SB' || s === 'في الجراج') ? 'garage' : s === 'صيانة' ? 'maint' : s === 'خلص' ? 'done' : 'go';

/* ================= toast / sheet ================= */
let toastT = null;
function toast(msg){
  const el = $('#toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2600);
}
function sheet(html){
  $('#sheet').innerHTML = html;
  $('#sheet-wrap').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeSheet(){ $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; document.body.style.overflow = ''; }

/* ================= dock / router ================= */
const DOCK = [
  {k:'home', h:'#/home',  t:'الرئيسية', i:'home'},
  {k:'trips',h:'#/trips', t:'المشاوير', i:'trips'},
  {k:'track',h:'#/track', t:'التتبع',   i:'pin'},
  {k:'cars', h:'#/cars',  t:'العربيات', i:'car'},
  {k:'me',   h:'#/me',    t:'حسابي',    i:'user'}
];
function renderDock(active){
  $('#dock').innerHTML = '<div class="dock">' + DOCK.map(d =>
    `<a href="${d.h}" class="${d.k===active?'on':''}">${I[d.i]}<span>${d.t}</span></a>`).join('') + '</div>';
}
const V = {carFilter:'الكل', q:'', tripFilter:'today', otFilter:'today', carTab:'trips', track:'c1', trackFocus:null, trackFilter:'all', maintKind:'الكل', docFilter:'الكل', hoKind:'استلام', violFilter:'الكل', reportCar:'', bookFilter:'مستنية', sq:'', drvFilter:'الكل', zoneFilter:'الكل'};

function parseHash(){
  const h = (location.hash || '#/home').replace(/^#\/?/, '');
  const p = h.split('/').filter(Boolean);
  if(!p.length) return {name:'home'};
  if(p[0] === 'car') return {name:'car', id:p[1]};
  if(p[0] === 'maint') return {name:'maint', id:p[1], sub:p[2] || ''};
  if(p[0] === 'fuel') return {name:'fuel', id:p[1], sub:p[2] || ''};
  if(p[0] === 'docs') return {name:'docs', id:p[1], sub:p[2] || ''};
  if(p[0] === 'handover') return {name:'handover', id:p[1], sub:p[2] || ''};
  if(p[0] === 'viol') return {name:'viol', id:p[1], sub:p[2] || ''};
  if(p[0] === 'report') return {name:'report', id:p[1]};
  if(p[0] === 'book') return {name:'book', id:p[1], sub:p[2] || ''};
  if(p[0] === 'equip') return {name:'equip', id:p[1]};
  if(p[0] === 'search') return {name:'search', id:p[1]};
  if(p[0] === 'scan') return {name:'scan', id:p[1]};
  if(p[0] === 'drivers') return {name:'drivers', id:p[1]};
  if(p[0] === 'driver') return {name:'driver', id:p[1]};
  if(p[0] === 'behaviour') return {name:'behaviour', id:p[1]};
  if(p[0] === 'zones') return {name:'zones', id:p[1]};
  if(p[0] === 'zonealerts') return {name:'zonealerts', id:p[1]};
  if(p[0] === 'map') return {name:'map', id:p[1]};
  if(p[0] === 'pin') return {name:'pin', id:decodeURIComponent(p[1] || '')};
  return {name:p[0]};
}
function render(){
  killMap();
  const r = parseHash();
  let html = '', tab = 'home';
  if(r.name === 'home'){ html = scrHome(); tab = 'home'; }
  else if(r.name === 'trips'){ html = scrTrips(); tab = 'trips'; }
  else if(r.name === 'cars'){ html = scrCars(); tab = 'cars'; }
  else if(r.name === 'car'){ html = scrCarDetail(r.id); tab = 'cars'; }
  else if(r.name === 'maint'){ html = r.sub === 'new' ? scrMaintForm(r.id) : scrMaint(r.id); tab = 'cars'; }
  else if(r.name === 'fuel'){ html = r.sub === 'new' ? scrFuelForm(r.id) : scrFuel(r.id); tab = 'cars'; }
  else if(r.name === 'docs'){ html = (r.sub === 'new' || r.id === 'new') ? scrDocForm() : scrDocs(); tab = 'cars'; }
  else if(r.name === 'handover'){ html = r.sub === 'new' ? scrHandoverForm(r.id) : scrHandover(r.id); tab = 'cars'; }
  else if(r.name === 'viol'){ html = (r.sub === 'new' || r.id === 'new') ? scrViolForm() : scrViol(); tab = 'cars'; }
  else if(r.name === 'report'){ html = scrMonthReport(); tab = 'home'; }
  else if(r.name === 'book'){ html = (r.sub === 'new' || r.id === 'new') ? scrBookForm() : scrBooks(); tab = 'trips'; }
  else if(r.name === 'equip'){ html = scrEquip(r.id); tab = 'cars'; }
  else if(r.name === 'search'){ html = scrSearch(); tab = 'home'; }
  else if(r.name === 'scan'){ html = scrScan(); tab = 'home'; }
  else if(r.name === 'drivers'){ html = scrDrivers(); tab = 'me'; }
  else if(r.name === 'driver'){ html = scrDriver(r.id); tab = 'me'; }
  else if(r.name === 'behaviour'){ html = scrBehaviour(); tab = 'me'; }
  else if(r.name === 'zones'){ html = (r.id === 'new') ? scrZoneForm() : scrZones(); tab = 'home'; }
  else if(r.name === 'zonealerts'){ html = scrZoneAlerts(); tab = 'home'; }
  else if(r.name === 'new'){ html = scrNewTrip(r.id); tab = 'trips'; }
  else if(r.name === 'track'){ html = scrTrack(); tab = 'track'; }
  else if(r.name === 'overtime'){ html = scrOvertime(); tab = 'home'; }
  else if(r.name === 'me'){ html = scrMe(); tab = 'me'; }
  else if(r.name === 'reports'){ html = scrReports(); tab = 'home'; }
  else if(r.name === 'map'){ html = scrMap(r.id); tab = 'trips'; }
  else if(r.name === 'pin'){ html = scrPin(r.id); tab = 'trips'; }
  else if(r.name === 'login'){ html = scrLogin(); tab = ''; }
  else { html = scrHome(); tab = 'home'; }
  const app = $('#app');
  app.innerHTML = html + '';
  try{ const strip = statusStrip(); if(strip) app.insertAdjacentHTML('afterbegin', strip); }catch(e){}
  const isLogin = r.name === 'login';
  document.body.classList.toggle('login-mode', isLogin);
  app.classList.toggle('login-mode', isLogin);
  document.body.classList.toggle('has-savebar', r.name === 'new' || (r.name === 'maint' && r.sub === 'new') || (r.name === 'fuel' && r.sub === 'new') || (r.name === 'docs' && (r.sub === 'new' || r.id === 'new')) || (r.name === 'handover' && r.sub === 'new') || (r.name === 'viol' && (r.sub === 'new' || r.id === 'new')) || (r.name === 'book' && (r.sub === 'new' || r.id === 'new')) || (r.name === 'zones' && r.id === 'new'));
  app.classList.remove('fade'); void app.offsetWidth; app.classList.add('fade');
  try{ const N = nativeBridge(); if(N && N.setStatusBar){ const dark = (r.name === 'map' || r.name === 'pin' || r.name === 'track'); try{ N.setStatusBar(dark ? 'light' : 'dark', dark ? '#0B1B33' : '#F4F6FA'); }catch(e){ N.setStatusBar(dark ? 'light' : 'dark'); } } }catch(e){}
  renderDock(tab);
  window.scrollTo(0, 0);
  if(r.name === 'scan') setTimeout(() => scanStart(), 60);
  if(r.name !== 'scan') scanStop();
  if(r.name === 'map') setTimeout(() => drawTripMap(r.id), 40);
  if(r.name === 'track') setTimeout(drawTrackMap, 40);
  if(r.name === 'pin') setTimeout(() => drawPinMap(r.id), 40);
  if(r.name === 'map' || r.name === 'pin' || r.name === 'track') setTimeout(bindMapSheet, 60);
}

/* ================= shared bits ================= */
function statusChip(s){ return `<span class="st ${statusCls(s)}">${esc(stLabel(s))}</span>`; }
function tripCardHome(t){
  const c = car(t.carId), d = drv(t.driverId);
  const cName = t.carId ? (c.name + ' · ' + c.plate) : (t.vehicleNo ? ('عربية ' + t.vehicleNo) : 'عربية مش متسجلة');
  const dName = t.driverId ? d.name : (t.driverName || 'سواق مش متسجل');
  return `<div class="card tap" onclick="A.go('#/map/${t.id}')">
    <div class="trip-top">
      <div class="trip-main"><div class="trip-title">${esc(siteNameOf(t))}</div><div class="trip-sub">${esc(cName)}</div></div>
      <div class="trip-side"><span class="st ${statusCls(t.status)}">${esc(stLabel(t.status))}</span><div class="trip-time">${t12(t.start)}</div>${t.date !== dkey() ? `<div style="font-size:10px;font-weight:700;color:var(--muted2);margin-top:2px">${shortDate(t.date)}</div>` : ''}</div>
      <div class="trip-ico">${I.car}</div>
    </div>
    <div class="trip-foot">
      <span class="who"><i class="av">${esc(initial(dName))}</i>${esc(dName)}</span>
      <span class="from">${I.chev} من ${SB_NAME}</span>
    </div>
  </div>`;
}
function tripCardTL(t){
  const c = car(t.carId), d = drv(t.driverId), s = siteNameOf(t);
  const cName = t.carId ? (c.name + ' ' + c.plate) : (t.vehicleNo ? ('عربية ' + t.vehicleNo) : 'عربية مش متسجلة');
  const dName = t.driverId ? d.name : (t.driverName || 'سواق مش متسجل');
  return `<div class="tl-row">
    <div class="tl-dot ${t.status==='خلص'?'done':'live'}"></div>
    <div class="card tap" onclick="A.tripSheet('${t.id}')">
      <div class="t2-top">
        <div class="t2-title-row"><span class="st ${statusCls(t.status)}">${esc(stLabel(t.status))}</span><b>${esc(s)}</b></div>
        <span class="t2-time">${t12(t.start)}${t.date !== dkey() ? `<br><span style="font-size:10px;font-weight:700;color:var(--muted2)">${shortDate(t.date)}</span>` : ''}</span>
      </div>
      <div class="t2-sub">${SB_NAME} ← ${esc(s)}</div>
      <div class="t2-drv">${esc(dName)} · ${esc(cName)}</div>
    </div>
  </div>`;
}

/* ================= home ================= */
function scrHome(){
  const today = dkey();
  const tt = tripsOn(today);
  /* أي مشوار لسه مفتوح (في الطريق / في الموقع) بيفضل شغال مهما كان تاريخه */
  const active = S.trips.filter(t => t.status !== 'خلص')
    .sort((a,b) => (a.date === b.date ? mins(a.start)-mins(b.start) : (a.date < b.date ? 1 : -1)));
  const openCars = new Set(active.map(t => t.carId).filter(Boolean));
  const onRoad = S.cars.filter(c => openCars.has(c.id) || c.status === 'شغالة').length;
  const total = S.cars.length;
  const garage = S.cars.filter(c => c.status === 'في SB' || c.status === 'في الجراج').length;
  const otT = otOn(today), otY = otOn(shift(-1));
  const otH = otT.reduce((a,o) => a + otHours(o), 0);
  const lastTrip = tt.concat(active).sort((a,b) => ((a.date+' '+a.start) < (b.date+' '+b.start) ? 1 : -1))[0];
  const last = lastTrip ? lastTrip.start : null;
  const pct = total ? Math.round(onRoad/total*100) : 0;
  return `
  <div class="hdr">
    <div><h1>أهلاً كني</h1><div class="sub">${arDate()} · ${t12(nowT())}</div></div>
    <div class="hdr-actions">
      <button class="icon-btn" onclick="A.notify()">${I.bell}</button>
    </div>
  </div>
  <div class="hero">
    <div class="hero-top"><span class="hero-chip">${I.pin} مباشر</span><span class="hero-lbl">عربيات على الطريق دلوقتي</span></div>
    <div class="hero-num"><b>${onRoad}</b><span class="sl">/</span><span style="font-size:19px;font-weight:700;color:#DCE7F2">${total}</span><em>عربيات</em></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="hero-foot"><span>${active.length} مشاوير شغالة · ${garage} في ${SB_NAME}</span><span>آخر تحديث ${last?t12(last):'—'}</span></div>
  </div>
  <div class="stats">
    <div class="stat tap" onclick="A.go('#/reports')"><div class="lbl">مشاوير النهاردة</div><div class="val">${tt.length}<small>مشوار</small></div></div>
    <div class="stat amber tap" onclick="A.go('#/overtime')"><div class="lbl">سهر النهاردة</div><div class="val">${otT.length}<small>موظفين · ${otH} ساعة</small></div></div>
  </div>
  <div class="sec"><h2>مشاوير شغالة</h2><a class="more" href="#/trips">الكل</a></div>
  ${active.length ? active.map(tripCardHome).join('') : `<div class="card"><div class="empty">مفيش مشاوير شغالة دلوقتي</div></div>`}
  <div class="sec" style="margin-top:6px"><h2>السهر والوقت الإضافي</h2><span class="hint">تعديل</span></div>
  <div class="card tap" onclick="A.go('#/overtime')">
    <div class="ot-row">
      <div class="av" style="background:var(--amber-soft);color:var(--amber)">${I.clock}</div>
      <div class="ot-main"><div class="ot-nm">السهر والوقت الإضافي</div><div class="ot-sub">${otY.length} سهادة امبارح · ${otT.length} النهاردة</div></div>
      <span class="ot-val">${otH} ساعة</span>
    </div>
  </div>`;
}

/* ================= trips ================= */
function scrTrips(){
  const today = dkey();
  const f = V.tripFilter;
  let list = S.trips.slice();
  if(f === 'today') list = list.filter(t => t.date === today);
  else if(f === 'yesterday') list = list.filter(t => t.date === shift(-1));
  else if(f === 'week') list = list.filter(t => t.date >= shift(-6));
  /* أي مشوار مفتوح بيظهر في أي تبويب حتى لو تاريخه برّه الفلتر */
  const inList = new Set(list.map(t => t.id));
  S.trips.filter(t => t.status !== 'خلص' && !inList.has(t.id)).forEach(t => list.push(t));
  list.sort((a,b) => (a.date === b.date ? mins(b.start)-mins(a.start) : (a.date < b.date ? 1 : -1)));
  const todayTrips = tripsOn(today);
  const km = todayTrips.reduce((a,t) => a + (Number(t.km)||0), 0);
  const otH = otOn(today).reduce((a,o) => a + otHours(o), 0);
  const eq = {};
  todayTrips.forEach(t => (t.equip||[]).forEach(e => { eq[e.n] = (eq[e.n]||0) + Number(e.q||0); }));
  const eqN = Object.values(eq).reduce((a,b) => a+b, 0);
  const chips = [['today','النهاردة'],['yesterday','امبارح'],['week','الأسبوع'],['all','كل المشاوير']];
  return `
  <div class="hdr">
    <div><h1>المشاوير</h1><div class="sub">${todayTrips.length} مشوار النهاردة · ${S.trips.filter(t=>t.status!=='خلص').length} شغالة</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.go('#/new')">${I.plus}</button></div>
  </div>
  <div class="chips">${chips.map(c => `<button class="chip ${f===c[0]?'on':''}" onclick="A.tripFilter('${c[0]}')">${c[1]}</button>`).join('')}</div>
  ${list.length ? `<div class="tl">${list.map(tripCardTL).join('')}</div>` : `<div class="card"><div class="empty">مفيش مشاوير في الفترة دي</div></div>`}
  ${eqN ? `<div class="card tap" onclick="A.equipSheet()">
    <div class="ot-row">
      <div class="av" style="background:var(--teal-soft);color:var(--teal-ink)">${I.cube}</div>
      <div class="ot-main"><div class="ot-nm">معدات خارجة النهاردة</div><div class="ot-sub">${eqN} قطعة على ${todayTrips.filter(t=>(t.equip||[]).length).length} مشاوير</div></div>
      <span class="pill">تفاصيل</span>
    </div>
  </div>` : ''}
  <div class="stats" style="margin-top:2px">
    <div class="stat"><div class="lbl">مسافة النهاردة</div><div class="val">${km}<small>كم</small></div></div>
    <div class="stat amber"><div class="lbl">وقت إضافي</div><div class="val">${otH}<small>ساعة</small></div></div>
  </div>`;
}

/* ================= cars ================= */
function scrCars(){
  const chips = ['الكل','شغالة',ST_SB,'صيانة'];
  const q = V.q.trim();
  let list = S.cars.slice();
  if(V.carFilter !== 'الكل') list = list.filter(c => c.status === V.carFilter);
  if(q) list = list.filter(c => (c.name + ' ' + c.plate + ' ' + drv(c.driverId).name).indexOf(q) >= 0);
  const onRoad = S.cars.filter(c => c.status === 'شغالة').length;
  return `
  <div class="hdr">
    <div><h1>العربيات</h1><div class="sub">${S.cars.length} عربيات · ${onRoad} على الطريق</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.carForm()">${I.plus}</button></div>
  </div>
  <div class="search">${I.search}<input id="q" value="${esc(q)}" placeholder="دوّر باسم العربية أو السواق أو اللوحة" oninput="A.search(this.value)"></div>
  <div class="chips">${chips.map(c => `<button class="chip ${V.carFilter===c?'on':''}" onclick="A.carFilter('${c}')">${esc(stLabel(c))}</button>`).join('')}</div>
  ${list.length ? list.map(c => {
    const d = drv(c.driverId);
    return `<div class="card tap" onclick="A.go('#/car/${c.id}')">
      <div class="car-top">
        <div class="trip-ico">${I.car}</div>
        <div class="car-main"><div class="car-name">${esc(c.name)}</div><div class="car-plate">${esc(c.plate)}</div></div>
        ${statusChip(c.status)}
      </div>
      <div class="car-foot">
        <span class="who"><i class="av">${esc(initial(d.name))}</i>${esc(d.name)}</span>
        <span class="car-site">${esc(c.site||'—')} · ${esc(c.last||'—')}</span>
      </div>
    </div>`;
  }).join('') : `<div class="card"><div class="empty">مفيش عربيات بالفلتر ده</div></div>`}`;
}

/* ================= car detail ================= */
function carTools(c){
  const t = [];
  t.push(['صيانة', I.wrench, `A.go('#/maint/${c.id}')`, (S.maint||[]).filter(m => m.carId === c.id).length]);
  t.push(['وقود', I.fuel, `A.go('#/fuel/${c.id}')`, 0]);
  t.push(['استلام', I.check, `A.go('#/handover/${c.id}')`, 0]);
  t.push(['معدات', I.cube, `A.go('#/equip/${c.id}')`, 0]);
  return `<div class="tools">${t.map(([label, ic, act, n]) => `<button class="tool" onclick="${act}">${ic}<span>${esc(label)}</span>${n ? `<i>${n}</i>` : ''}</button>`).join('')}</div>`;
}
function scrCarDetail(id){
  const c = S.cars.find(x => x.id === id) || S.cars[0];
  if(!c) return '<div class="card"><div class="empty">العربية مش موجودة</div></div>';
  const d = drv(c.driverId);
  const month = dkey().slice(0,7);
  const cTrips = S.trips.filter(t => t.carId === c.id && t.date.slice(0,7) === month).sort((a,b)=> a.date<b.date?1:-1);
  const km = cTrips.reduce((a,t) => a + (Number(t.km)||0), 0);
  const todayKm = S.trips.filter(t => t.carId === c.id && t.date === dkey()).reduce((a,t) => a + (Number(t.km)||0), 0);
  const otH = S.overtime.filter(o => o.driverId === c.driverId && o.date.slice(0,7) === month).reduce((a,o) => a + otHours(o), 0);
  const tab = V.carTab;
  const equip = {};
  cTrips.forEach(t => (t.equip||[]).forEach(e => { equip[e.n] = (equip[e.n]||0) + Number(e.q||0); }));
  let body = '';
  if(tab === 'trips'){
    body = cTrips.length ? `<div class="tl">${cTrips.slice(0,8).map(tripCardTL).join('')}</div>` : `<div class="card"><div class="empty">مفيش مشاوير الشهر ده</div></div>`;
  } else if(tab === 'equip'){
    const keys = Object.keys(equip);
    body = keys.length ? `<div class="card">${keys.map(k => `<div class="ot-row" style="margin-bottom:10px"><div class="av" style="background:var(--teal-soft);color:var(--teal-ink)">${I.cube}</div><div class="ot-main"><div class="ot-nm">${esc(k)}</div><div class="ot-sub">خرجت ${equip[k]} قطعة الشهر ده</div></div></div>`).join('')}</div>`
      : `<div class="card"><div class="empty">مفيش معدات مسجلة على العربية دي</div></div>`;
  } else {
    body = `<div class="card">
      <div class="field"><label>الموديل</label><input value="${esc(c.model||'')}" onchange="A.setCar('${c.id}','model',this.value)"></div>
      <div class="field"><label>اللوحة</label><input value="${esc(c.plate)}" onchange="A.setCar('${c.id}','plate',this.value)"></div>
      <div class="field" style="margin-bottom:0"><label>الحالة</label>
        <select onchange="A.setCar('${c.id}','status',this.value)">
          ${['شغالة',ST_SB,'صيانة'].map(s => `<option value="${s}" ${(s===c.status||(s===ST_SB&&c.status==='في الجراج'))?'selected':''}>${esc(stLabel(s))}</option>`).join('')}
        </select></div>
    </div>`;
  }
  return `
  <div class="hdr">
    <div><h1>تفاصيل العربية</h1><div class="sub">${esc(c.name)} ${esc(c.plate)}</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.carForm('${c.id}')">${I.dots}</button><a class="icon-btn" href="#/cars">${I.back}</a></div>
  </div>
  <div class="hero">
    <div class="hero-top"><span class="hero-chip" style="background:rgba(47,191,168,.2);color:#8FE3D4">${esc(stLabel(c.status))} دلوقتي</span><span class="hero-lbl" style="display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.1);border-radius:11px;padding:5px 10px;color:#DCE7F2;font-weight:700">${I.car.replace('<svg','<svg style="width:14px;height:14px"')} ${esc(String(c.name).split(' ').slice(-1)[0])}</span></div>
    <div style="display:flex;align-items:center;gap:12px;margin-top:14px">
      <div style="width:56px;height:56px;border-radius:18px;background:rgba(255,255,255,.1);display:grid;place-items:center;flex:0 0 auto">${I.car}</div>
      <div style="flex:1"><div style="font-size:20px;font-weight:800">${esc(c.name)} ${esc(c.model||'')}</div><div style="font-size:12.5px;color:#9FB4C9;font-weight:600;margin-top:4px">${esc(c.plate)}</div></div>
    </div>
    <div style="display:flex;justify-content:space-between;margin-top:16px;padding-top:13px;border-top:1px solid rgba(255,255,255,.12)">
      <div><div style="font-size:11.5px;color:#9FB4C9;font-weight:600">آخر موقع</div><div style="font-size:13.5px;font-weight:800;margin-top:3px">${esc(c.site||'—')} · ${esc(c.last||'—')}</div></div>
      <div style="text-align:left"><div style="font-size:11.5px;color:#9FB4C9;font-weight:600">المسافة النهاردة</div><div style="font-size:13.5px;font-weight:800;margin-top:3px">${todayKm} كم</div></div>
    </div>
  </div>
  <div class="card">
    <div class="drv">
      <div class="av">${esc(initial(d.name))}</div>
      <div style="flex:1"><div class="nm">${esc(d.name)}</div><div class="ph">${esc(d.phone||'')} · السواق المسؤول</div></div>
      <a class="drv-call" href="tel:${esc(String(d.phone||'').replace(/\s/g,''))}">${I.phone}</a>
    </div>
  </div>
  ${carTools(c)}
  <div class="stats" style="grid-template-columns:1fr 1fr 1fr">
    <div class="stat"><div class="lbl">مشاوير الشهر</div><div class="val">${cTrips.length}</div></div>
    <div class="stat"><div class="lbl">كم</div><div class="val">${km}</div></div>
    <div class="stat amber"><div class="lbl">سهر</div><div class="val">${otH}<small>س</small></div></div>
  </div>
  <div class="tabs">
    ${[['trips','المشاوير'],['equip','المعدات'],['data','البيانات']].map(t => `<button class="chip ${tab===t[0]?'on':''}" onclick="A.carTab('${t[0]}')">${t[1]}</button>`).join('')}
  </div>
  ${body}
  <div class="btn-row" style="margin-bottom:14px">
    <button class="btn ghost" onclick="A.go('#/track')">${I.pin} التتبع</button>
    <button class="btn primary" onclick="A.go('#/new/${c.id}')">${I.plus} مشوار جديد</button>
  </div>`;
}

/* ================= new trip ================= */
let F = null;
function initF(carId){
  if(!S.cars.length) return;
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  F = {sig: carId || '', carId: c.id, driverId: c.driverId, siteId: S.sites[0].id, equip: [], start: nowT(), end: '', notes: '', km: ''};
}
function scrNewTrip(carId){
  if(!S.cars.length) return `<div class="hdr"><div><h1>مشوار جديد</h1><div class="sub">العربية والسواق والموقع والمعدات</div></div><div class="hdr-actions"><a class="icon-btn" href="#/trips">${I.back}</a></div></div>
    <div class="card"><div class="empty">لازم تضيف عربية الأول<br><button class="btn primary sm" style="margin-top:12px;width:auto;padding:0 18px" onclick="A.carForm()">+ ضيف عربية</button></div></div>`;
  if(!F || F.sig !== (carId || '')) initF(carId);
  if(!F) return '<div class="card"><div class="empty">مفيش عربيات</div></div>';
  const c = car(F.carId), d = drv(F.driverId);
  return `
  <div class="hdr">
    <div><h1>مشوار جديد</h1><div class="sub">العربية والسواق والموقع والمعدات</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/trips">${I.back}</a></div>
  </div>
  <div class="card tap" onclick="A.pickCar()">
    <div class="pick" style="border:0;padding:0">
      <div class="ic">${I.car}</div>
      <div style="flex:1"><div class="t2s">العربية</div><div class="t1">${esc(c.name)} · ${esc(c.plate)}</div></div>
      <div class="chev">${I.chev}</div>
    </div>
  </div>
  <div class="card tap" onclick="A.pickDriver()">
    <div class="pick" style="border:0;padding:0">
      <div class="ic" style="background:var(--ink);color:#fff;font-weight:800">${esc(initial(d.name))}</div>
      <div style="flex:1"><div class="t2s">السواق</div><div class="t1">${esc(d.name)}</div></div>
      <div class="chev">${I.chev}</div>
    </div>
  </div>
  <div class="sec"><h2>الموقع</h2><button class="more" onclick="A.siteForm()">+ موقع جديد</button></div>
  <div class="chips" style="padding-bottom:12px">
    ${S.sites.map(s => `<button class="chip ${F.siteId===s.id?'on':''}" onclick="A.pickSite('${s.id}')">${esc(s.name)}</button>`).join('')}
  </div>
  <div class="sec"><h2>المعدات مع المشوار</h2><span class="hint">${F.equip.reduce((a,e)=>a+Number(e.q||0),0)} قطعة</span></div>
  <div class="eq-chips" style="margin-bottom:14px">
    ${F.equip.map((e,i) => `<span class="eq" onclick="A.delEquip(${i})">${esc(e.n)} ×${e.q} ${I.x}</span>`).join('')}
    <button class="eq add" onclick="A.equipForm()">+ إضافة معدة</button>
  </div>
  <div class="two" style="margin-bottom:12px">
    <div class="field" style="margin:0"><label>الانطلاق</label><input type="time" value="${F.start}" onchange="A.setF('start',this.value)"></div>
    <div class="field" style="margin:0"><label>العودة المتوقعة</label><input type="time" value="${F.end}" onchange="A.setF('end',this.value)"></div>
  </div>
  <div class="field"><label>المسافة (كم) — اختياري</label><input type="number" inputmode="numeric" value="${F.km}" placeholder="0" onchange="A.setF('km',this.value)"></div>
  <div class="field"><label>ملاحظات</label><textarea placeholder="تحميل المعدات من المخزن قبل الانطلاق، والتسليم لمسؤول الموقع مع إذن الصرف..." onchange="A.setF('notes',this.value)">${esc(F.notes)}</textarea></div>
  <div class="savebar"><button class="btn primary" onclick="A.saveTrip()">${I.check} حفظ المشوار</button></div>`;
}

/* ================= tracking ================= */
/* ================= التتبع: خريطة واحدة فيها كل العربيات ================= */
/* الفلتر بيفلتر العربيات اللي بتظهر على الخريطة والشريط — الإجماليات فوق بتفضل لكل العربيات. */
const TRACK_FILTERS = [
  {k:'all',  label:'الكل'},
  {k:'road', label:'على الطريق'},
  {k:'base', label:'في ' + SB_NAME},
  {k:'ws',   label:'في الورشة'}
];
function trackBucket(c){
  if(c.status === 'شغالة') return 'road';
  if(c.status === ST_SB || c.status === 'في الجراج') return 'base';
  if(c.status === 'صيانة') return 'ws';
  return '';
}
function trackDot(c){
  const b = trackBucket(c);
  return b === 'road' ? '#38CDBE' : b === 'ws' ? '#E8B75E' : '#9AA4B2';
}
/* رقم العربية اللي جوه الدبوس: أرقام اللوحة بس (الدبوس 34px) */
function trackNo(c){
  const d = String(c.plate || '').match(/\d+/g);
  if(d && d.length) return d.join('');
  return String(c.plate || '').replace(/\s+/g, '') || '—';
}
function trackStamp(t){ return String(t.date || '') + ' ' + String(t.start || ''); }
function trackLastTrip(c){
  let best = null;
  S.trips.forEach(t => { if(t.carId !== c.id) return; if(!best || trackStamp(t) > trackStamp(best)) best = t; });
  return best;
}
/* آخر مكان معروف للعربية: القاعدة لو واقفة فيها، وإلا مكان آخر مشوار مسجّل. */
function trackPlace(c){
  if(c.status === ST_SB || c.status === 'في الجراج') return {key:'sb', name:SB_NAME, trip:null, open:false};
  const t = trackLastTrip(c);
  if(!t) return {key:'sb', name:SB_NAME, trip:null, open:false};
  const k = tripPinKey(t);
  return {key:k, name:pinTitle(k), trip:t, open: !t.end && t.date === dkey()};
}
/* الموقع اللحظي: بيتقرأ من قراءة الـGPS لو موجودة (c.gps = {lat,lng,speed,ts}).
   لحد ما مزوّد التتبع يوصّل البيانات، مفيش قراءة — والشاشة بتعرض آخر مكان مسجّل
   من المشاوير، والسرعة وآخر إشارة بيظهروا لوحدهم أول ما القراءة توصل. */
function trackLive(c){
  const g = c && (c.gps || c.loc);
  if(!g) return null;
  const lat = Number(g.lat), lng = Number(g.lng);
  if(!isFinite(lat) || !isFinite(lng) || (lat === 0 && lng === 0)) return null;
  const sp = (g.speed == null || g.speed === '') ? null : Number(g.speed);
  return {lat:lat, lng:lng, speed: isFinite(sp) ? sp : null, ts: g.ts || g.at || null};
}
function trackAgo(ts){
  if(!ts) return '';
  const t = typeof ts === 'number' ? ts : Date.parse(ts);
  if(!isFinite(t)) return '';
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if(s < 60) return 'قبل ' + s + ' ث';
  if(s < 3600) return 'قبل ' + Math.round(s / 60) + ' د';
  if(s < 86400) return 'قبل ' + Math.round(s / 3600) + ' س';
  return 'قبل ' + Math.round(s / 86400) + ' يوم';
}
function trackItems(){
  return S.cars.map(c => {
    const p = trackPlace(c), live = trackLive(c);
    return {c:c, d:drv(c.driverId), place:p, live:live, pos: live ? {lat:live.lat, lng:live.lng} : pinFor(p.key)};
  });
}
function trackSelected(items){
  const id = V.track;
  return items.find(x => x.c.id === id) || items[0] || null;
}
function trackCounts(){
  const n = {road:0, base:0, ws:0};
  S.cars.forEach(c => { const b = trackBucket(c); if(b === 'road') n.road++; else if(b === 'base') n.base++; else if(b === 'ws') n.ws++; });
  return n;
}
function scrTrack(){
  const items = trackItems();
  const f = V.trackFilter || 'all';
  const shown = f === 'all' ? items : items.filter(x => trackBucket(x.c) === f);
  const sel = trackSelected(items);
  const n = trackCounts();
  const liveN = items.filter(x => x.live).length;
  const lastStart = S.trips.filter(t => t.date === dkey() && t.start).map(t => t.start).sort().pop();
  const liveTxt = liveN ? 'مباشر' : (lastStart ? 'آخر تحديث ' + t12(lastStart) : 'مفيش تحديث');

  const chips = shown.length ? shown.map(x => {
    const on = sel && x.c.id === sel.c.id;
    return `<button class="allchip ${on ? 'on' : ''}" onclick="A.trackSel('${x.c.id}')">
      <span class="ci">${I.car}</span>
      <span class="ct"><b>${esc(trackNo(x.c))}<i style="background:${trackDot(x.c)}"></i></b><em>${esc(x.d.name)}</em></span>
    </button>`;
  }).join('') : ('<div class="allchip none">' + (S.cars.length ? 'مفيش عربيات في الفلتر ده' : 'مفيش عربيات — ضيفها من تبويب العربيات') + '</div>');

  let upd = 'مفيش تحديث مسجّل';
  if(sel){
    if(sel.live){
      const ago = trackAgo(sel.live.ts);
      upd = ago ? 'آخر إشارة ' + ago : 'بيتبعت لحظيًا';
    } else if(sel.place.trip){
      const t = sel.place.trip;
      upd = 'آخر تحديث ' + t12(t.start) + (t.date && t.date !== dkey() ? ' · ' + shortDate(t.date) : '');
    } else if(sel.c.last && sel.c.last !== '—'){
      upd = 'آخر تحديث ' + esc(sel.c.last);
    }
  }

  const sb = pinFor('sb');
  const selPos = sel ? sel.pos : null;
  const km = (sb && selPos) ? distKm(sb, selPos) : null;
  const selKey = sel ? sel.place.key : 'sb';
  const missingSb = !sb;
  const missingPlace = !!(sel && selKey !== 'sb' && !pinFor(selKey));

  const card = sel ? `<div class="ot-row" style="margin-top:2px">
      <div class="av" style="background:var(--teal-soft);color:var(--teal-ink)">${I.car}</div>
      <div class="ot-main">
        <div class="ot-nm">${esc(sel.c.name)} · ${esc(trackNo(sel.c))}</div>
        <div class="ot-sub">${esc(sel.d.name)} · ${esc(sel.place.name)}</div>
        <div class="ot-sub">${upd}</div>
      </div>
      ${statusChip(sel.c.status)}
    </div>
    ${(sb && selPos) ? `<div class="route-row">
      <div><i class="dot navy"></i><span>من</span><b>${SB_NAME}</b></div>
      <div class="rline"></div>
      <div><i class="dot teal"></i><span>إلى</span><b>${esc(sel.place.name)}</b></div>
    </div>
    <div class="map-meta"><div><b>${km.toFixed(1)} كم</b><span>مسافة مباشرة</span></div><div><b>${sel.live && sel.live.speed != null ? Math.round(sel.live.speed) + ' كم/س' : (sel.place.trip ? t12(sel.place.trip.start) : '—')}</b><span>${sel.live && sel.live.speed != null ? 'السرعة الحالية' : 'وقت الانطلاق'}</span></div></div>` : ''}
    ${(missingSb || missingPlace) ? `<div class="map-warn">${missingSb ? 'مكان ' + SB_NAME + ' لسه مش متسجل على الخريطة.' : ''}${missingSb && missingPlace ? ' ' : ''}${missingPlace ? 'مكان «' + esc(sel.place.name) + '» لسه مش متسجل — حدده مرة واحدة وهيظهر بعد كده.' : ''}</div>
      <button class="btn primary" style="margin-top:9px" onclick="A.pinForm('${encodeURIComponent(missingSb ? 'sb' : selKey)}')">حدد مكان ${missingSb ? SB_NAME : esc(sel.place.name)}</button>` : ''}`
    : `<div class="empty">مفيش عربيات — ضيفها من تبويب العربيات</div>`;

  return `<div class="mapscreen allmap">
    <div id="fmap"></div>
    <div class="map-top">
      <button class="mib" onclick="A.trackFilterSheet()">${I.filter}</button>
      <div class="mtitle"><b>كل العربيات</b><span>${S.cars.length} عربيات · ${n.road} على الطريق</span></div>
      <div class="mlive ${liveN ? '' : 'slow'}"><i></i><b>${liveTxt}</b></div>
    </div>
    <div class="allstrip">${chips}</div>
    <button class="mfbtn" onclick="A.trackFitAll()">${I.target}</button>
    <div class="map-sheet allsheet">
      <div class="grab"></div>
      <div class="allstats">
        <div class="ast"><b>${n.road}</b><span>على الطريق</span></div>
        <i class="sep"></i>
        <div class="ast"><b>${n.base}</b><span>في ${SB_NAME}</span></div>
        <i class="sep"></i>
        <div class="ast ${n.ws ? 'warn' : ''}"><b>${n.ws}</b><span>في الورشة</span></div>
      </div>
      ${card}
    </div>
  </div>`;
}
function drawTrackMap(){
  const el = document.getElementById('fmap');
  if(!el) return;
  killMap();
  const seq = mapSeq;
  loadLeaflet().then(ok => loadMaplibre().then(() => ok)).then(ok => loadMapAssets().then(() => ok)).then(ok => {
    if(seq !== mapSeq || !document.body.contains(el)) return;
    if(!ok){ el.innerHTML = '<div class="map-null">الخريطة مش محمّلة — اتأكد من النت</div>'; return; }
    const L = window.L;
    const items = trackItems();
    const f = V.trackFilter || 'all';
    const shown = f === 'all' ? items : items.filter(x => trackBucket(x.c) === f);
    const sel = trackSelected(items);
    const map = L.map(el, {zoomControl:false, zoomAnimation:false, fadeAnimation:false, attributionControl:true, minZoom:MAP_MIN}).setView(MAP_HOME, 12);
    activeMap = map;
    mapTiles(map);
    const pts = [];
    const sb = pinFor('sb');
    if(sb){
      L.marker([sb.lat, sb.lng], {icon: mapPinIcon('navy', '<i class="ring"></i>', SB_NAME)}).addTo(map);
      pts.push([sb.lat, sb.lng]);
    }
    if(sel && sel.pos && sb && sel.place.key !== 'sb'){
      L.polyline([[sb.lat, sb.lng], [sel.pos.lat, sel.pos.lng]], {color:'#FFFFFF', weight:7, opacity:1, lineCap:'round', lineJoin:'round'}).addTo(map);
    }
    shown.forEach(x => {
      if(!x.pos) return;
      /* العربيات اللي واقفة في القاعدة بتظهر في الشريط والشيت، مش دبابيس فوق بعض */
      if(x.place.key === 'sb' && !x.live) return;
      const isSel = sel && x.c.id === sel.c.id;
      const cls = x.live ? 'teal live' : (isSel ? 'teal' : 'navy');
      const no = trackNo(x.c);
      const g = '<b style="font-size:' + (no.length > 3 ? '9.5px' : '11px') + '">' + esc(no) + '</b>';
      const cap = (x.live && x.live.speed != null) ? (Math.round(x.live.speed) + ' كم/س') : null;
      L.marker([x.pos.lat, x.pos.lng], {icon: mapPinIcon(cls, g, cap), zIndexOffset: x.live ? 600 : (isSel ? 400 : 0)}).addTo(map);
      pts.push([x.pos.lat, x.pos.lng]);
    });
    const settle = () => {
      if(seq !== mapSeq || !activeMap) return;
      map.invalidateSize({pan:false});
      const sheetEl = document.querySelector('.mapscreen .map-sheet');
      const padB = (sheetEl ? sheetEl.offsetHeight : 330) + 26;
      const focus = V.trackFocus ? shown.find(x => x.c.id === V.trackFocus) : null;
      if(focus && focus.pos){
        /* مختارة: بنجيب القاعدة والعربية مع بعض، ولو هي في القاعدة بنزوّم عليها */
        if(sb && focus.place.key !== 'sb') map.fitBounds([[sb.lat, sb.lng], [focus.pos.lat, focus.pos.lng]], {paddingTopLeft:[45,205], paddingBottomRight:[45,padB], maxZoom:15, animate:false});
        else map.setView([focus.pos.lat, focus.pos.lng], 15, {animate:false});
        return;
      }
      if(pts.length > 1) map.fitBounds(pts, {paddingTopLeft:[45,205], paddingBottomRight:[45,padB], maxZoom:15, animate:false});
      else if(pts.length === 1) map.setView(pts[0], 13, {animate:false});
      else map.setView(MAP_HOME, 12, {animate:false});
    };
    setTimeout(settle, 260);
    setTimeout(settle, 760);
  });
}

/* ================= overtime ================= */
function scrOvertime(){
  const today = dkey(), f = V.otFilter;
  const chips = [['today','النهاردة'],['yesterday','امبارح'],['week','الأسبوع']];
  const listFor = f === 'today' ? today : f === 'yesterday' ? shift(-1) : null;
  const rows = S.overtime.filter(o => listFor ? o.date === listFor : o.date >= shift(-6));
  const total = rows.reduce((a,o) => a + otHours(o), 0);
  const tH = otOn(today).reduce((a,o)=>a+otHours(o),0), yH = otOn(shift(-1)).reduce((a,o)=>a+otHours(o),0);
  const month = dkey().slice(0,7);
  const mRows = S.overtime.filter(o => o.date.slice(0,7) === month);
  const mH = mRows.reduce((a,o)=>a+otHours(o),0);
  const mPeople = new Set(mRows.map(o => o.driverId)).size;
  const cap = Math.max(12, Math.ceil(total/4)*4);
  return `
  <div class="hdr">
    <div><h1>السهر والوقت الإضافي</h1><div class="sub">${arDate()} · الإضافي بعد ${t12(S.settings.otStart)}</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.otForm()">${I.plus}</button></div>
  </div>
  <div class="chips">${chips.map(c => `<button class="chip ${f===c[0]?'on':''}" onclick="A.otFilter('${c[0]}')">${c[1]}</button>`).join('')}</div>
  <div class="amber-card">
    <div class="row1">
      <div><div class="k">${f==='yesterday'?'سهر امبارح':'سهر النهاردة'}</div><div class="v">${rows.length}<small>موظفين</small></div></div>
      <div style="text-align:left"><div class="k">وقت إضافي</div><div class="v">${total}<small>ساعة</small></div></div>
    </div>
    <div class="bar2"><i style="width:${Math.min(100, Math.round(total/cap*100))}%"></i></div>
    <div class="foot">امبارح: ${otOn(shift(-1)).length} موظفين · ${yH} ساعة</div>
  </div>
  <div class="sec"><h2>${f==='yesterday'?'اللي سهر امبارح':'اللي سهر النهاردة'}</h2><span class="hint">تعديل يدوي</span></div>
  ${rows.length ? rows.map(o => {
    const d = drv(o.driverId);
    const h = otHours(o);
    return `<div class="card">
      <div class="ot-row">
        <div class="av">${esc(initial(d.name))}</div>
        <div class="ot-main"><div class="ot-nm">${esc(d.name)}</div><div class="ot-sub">خروج ${t12(o.exit)}${o.manual!=null?' · تعديل يدوي':''}${o.manual!=null&&o.manualBy?' · '+esc(o.manualBy):''}${o.manual!=null&&o.manualAt?' · '+t12((window.FleetCloud&&FleetCloud.hm)?FleetCloud.hm(o.manualAt):''):''}</div></div>
        <span class="ot-val">+${h} س</span>
        <button class="ot-edit" onclick="A.otForm('${o.id}')">${I.pencil}</button>
      </div>
    </div>`;
  }).join('') : `<div class="card"><div class="empty">محدش سهر في الفترة دي</div></div>`}
  <button class="btn ghost" onclick="A.otForm()" style="margin-bottom:12px">${I.plus} إضافة سهر يدوي</button>
  <div class="card tap" onclick="A.go('#/reports')">
    <div class="ot-row">
      <div class="av" style="background:#EEF2F8;color:#1B3A5B">${I.file}</div>
      <div class="ot-main"><div class="ot-nm">كشف السهر — ${ARM[Number(month.slice(5,7))-1]}</div><div class="ot-sub">${mH} ساعة إضافي على ${mPeople} موظفين</div></div>
      <div class="chev" style="color:#C2CEDC">${I.chev}</div>
    </div>
  </div>`;
}

/* ================= login ================= */
const LGI = {
  car:'<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="M2.4 15.8 V12.6 C2.4 11.4 3.0 10.5 4.2 10.4 L5.4 10.2 L7.8 5.2 L14.6 5.2 L18.0 9.9 L20.4 10.4 C21.2 10.6 21.6 11.2 21.6 12.1 V15.8 H19.65 A2.85 2.85 0 0 0 13.95 15.8 H10.05 A2.85 2.85 0 0 0 4.35 15.8 H2.4 Z M16.8 13.5 A2.3 2.3 0 1 0 16.8 18.1 A2.3 2.3 0 1 0 16.8 13.5 Z M7.2 13.5 A2.3 2.3 0 1 0 7.2 18.1 A2.3 2.3 0 1 0 7.2 13.5 Z M8.7 6.7 H13.9 L15.4 9.2 H7.5 Z"/></svg>',
  mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="3"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg>',
  eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.2"/></svg>',
  wifioff:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M8.5 15.5a5 5 0 0 1 7 0"/><path d="M5 12a10 10 0 0 1 3.2-2.1"/><path d="M15.8 9.9A10 10 0 0 1 19 12"/><circle cx="12" cy="19" r="1"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h13M11 6l6 6-6 6"/></svg>'
};
const LG = {email:'', pass:'', err:'', kind:''};
function scrLogin(){
  const bad = LG.kind === 'bad' || LG.kind === 'empty';
  return `
  <div class="lg">
    <div class="lg-hero">
      <div class="brandrow"><div class="mark">${LGI.car}</div><div class="bn">Fleet App</div></div>
      <div class="lg-pill"><i></i>دخول بحساب الشركة</div>
      <h2>تسجيل الدخول</h2>
      <div class="lg-hsub">اكتب بيانات حسابك عشان تكمل</div>
    </div>
    <div class="lg-card">
      <h3>بيانات الحساب</h3>
      <div class="lg-fld"><label>الإيميل</label>
        <div class="lginp${bad?' bad':''}">${LGI.mail}<input id="lg_email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" dir="ltr" placeholder="name@example.com" value="${esc(LG.email)}" oninput="A.lgType()"></div></div>
      <div class="lg-fld"><label>الباسورد</label>
        <div class="lginp${bad?' bad':''}">${LGI.lock}<input id="lg_pass" type="password" autocomplete="current-password" dir="ltr" placeholder="••••••••" value="${esc(LG.pass)}" oninput="A.lgType()"><button class="eye" type="button" onclick="A.lgEye()">${LGI.eye}</button></div></div>
      ${LG.err ? `<div class="lg-err ${LG.kind==='net'?'net':'bad'}">${LG.kind==='net'?LGI.wifioff:LGI.alert}<div>${esc(LG.err)}</div></div>` : ''}
      <button class="btn primary${(LG.email && LG.pass) || LG.kind==='net' ? '' : ' off'}" id="lg_go" onclick="A.login()">${LGI.arrow}${LG.kind==='net'?'جرّب تاني':'تسجيل الدخول'}</button>
      ${(() => { try{
        const was = localStorage.getItem('fleet.wasCloud');
        const n = (S.cars||[]).length, m = (S.trips||[]).length;
        if(!was || (!n && !m)) return '<div class="lg-note">بياناتك على سيرفر الشركة</div>';
        return '<div class="lg-note" style="color:#B8791F;font-weight:800">الجلسة انتهت — بياناتك محفوظة على الموبايل (' + n + ' عربية · ' + m + ' مشوار) وهتتزامن أول ما تدخل</div>';
      }catch(e){ return '<div class="lg-note">بياناتك على سيرفر الشركة</div>'; } })()}
    </div>
    <div class="lg-foot">مش عندك حساب؟ <b>كلّم مسؤول الشركة</b></div>
  </div>`;
}

/* ================= account ================= */
function scrMe(){
  const me = S.settings.me || {};
  const rows1 = [
    ['العربيات والسواقين', `${S.cars.length} عربيات · ${S.drivers.length} سواقين`, 'car', "A.go('#/cars')"],
    ['المواقع', `${S.sites.length} مواقع مسجلة`, 'map2', "A.sitesSheet()"],
    ['الاتصال بالسيرفر', CLOUD.mode === 'cloud' ? ('متصل · ' + (CLOUD.email || '')) : CLOUD_MSG, 'wifi', "A.cloudSheet()", CLOUD.mode === 'cloud' ? 'متصل' : 'محلي'],
    ['ربط أجهزة التتبع', 'بيانات الشركة لسه مش متسجلة', 'tracker', "A.trackInfo()", 'هيتربط'],
    ['إعدادات السهر والوقت الإضافي', `بداية الوقت الإضافي ${t12(S.settings.otStart)}`, 'clock', "A.otSettings()"],
    ['التنبيهات', 'مشاوير · سهر · صيانة', 'bell', "A.notify()"],
    ['الوقود والاستهلاك', `${(S.fuel||[]).length} تعبئة · ${S.cars.length} عربيات`, 'fuel', "A.go('#/fuel')"],
    ['الورق والتنبيهات', `${(S.docs||[]).length} مستند · ${(S.docs||[]).filter(d => docDays(d) <= 14).length} محتاج تصرف`, 'filetext', "A.go('#/docs')"],
    ['المخالفات', `${(S.viol||[]).filter(v => !v.paid).length} غير مسددة · ${fmt((S.viol||[]).filter(v => !v.paid).reduce((a,v) => a + Number(v.amount||0), 0))} ج`, 'warn', "A.go('#/viol')"],
    ['تقرير الشهر', `${monthTrips(null).length} مشوار · ${fmt(monthKm(null))} كم`, 'chart', "A.go('#/report')"],
    ['حجز عربية', `${(S.book||[]).filter(b => b.status === 'مستنية').length} طلب مستني الموافقة`, 'cal', "A.go('#/book')"],
    ['بحث بالاسم أو الكاميرا', 'مواقع · عربيات · مشاوير', 'search', "A.go('#/search')"],
    ['السواقين', `${S.drivers.length} سواقين · ${S.drivers.filter(d => drvOpenTrip(d.id)).length} على مشوار`, 'people', "A.go('#/drivers')"],
    ['المناطق والتنبيهات', `${(S.zones||[]).length} مناطق · تنبيه دخول وخروج`, 'zone', "A.go('#/zones')"]
  ];
  const rows2 = [
    ['النسخ الاحتياطي', 'نسخة على الموبايل', 'shield', "A.backup()"],
    ['عن البرنامج', `الإصدار ${S.settings.version || '1.0'}`, 'dots', "A.about()"]
  ];
  const rowHtml = r => `<div class="row-i" onclick="${r[3]}">
      <div class="ic">${I[r[2]]}</div>
      <div class="tx"><div class="t1">${esc(r[0])}</div><div class="t2s">${esc(r[1])}</div></div>
      ${r[4] ? `<span class="pill">${esc(r[4])}</span>` : ''}
      <div class="chev">${I.chev}</div>
    </div>`;
  return `
  <div class="hdr"><div><h1>حسابي</h1><div class="sub">الإعدادات وربط أجهزة التتبع</div></div></div>
  <div class="card">
    <div class="me">
      <div class="av">${esc(initial(me.name) || '؟')}<span class="dot"></span></div>
      <div><div class="nm">${esc(me.name || 'المستخدم')}</div><div class="rl">${esc([me.role, me.phone].filter(Boolean).join(' · ') || (CLOUD.email || 'مفيش بيانات حساب'))}</div></div>
      <span class="on-chip" onclick="A.cloudSheet()">${CLOUD.mode === 'cloud' ? 'متصل' : 'على الموبايل'}</span>
    </div>
  </div>
  <div class="rows">${rows1.map(rowHtml).join('')}</div>
  <div class="rows">${rows2.map(rowHtml).join('')}</div>
  <button class="logout" onclick="A.logout()">${I.out} تسجيل خروج</button>
  <div style="height:14px"></div>`;
}

/* ================= reports (4) ================= */
function scrReports(){
  const today = dkey();
  const tt = tripsOn(today);

  // 1) trips today by hour
  const hours = []; for(let h = 6; h <= 17; h++) hours.push(h);
  const byHour = hours.map(h => tt.filter(t => Number(String(t.start).split(':')[0]) === h).length);
  const maxH = Math.max(1, ...byHour);

  // 2) hours per driver today
  const perDrv = S.drivers.map(d => ({
    d, m: tt.filter(t => t.driverId === d.id).reduce((a,t) => a + tripMin(t), 0)
  })).filter(x => x.m > 0).sort((a,b) => b.m - a.m);
  const maxDrv = Math.max(1, ...perDrv.map(x => x.m));

  // 3) overtime last 7 days
  const days = []; for(let i = 6; i >= 0; i--) days.push(shift(-i));
  const otDay = days.map(k => otOn(k).reduce((a,o) => a + otHours(o), 0));
  const maxOt = Math.max(1, ...otDay);
  const otTotal = otDay.reduce((a,b) => a+b, 0);

  // 4) car utilization last 7 days (hours on trips / 10h a day)
  const util = S.cars.map(c => {
    const m = S.trips.filter(t => t.carId === c.id && t.date >= shift(-6)).reduce((a,t) => a + tripMin(t), 0);
    return {c, pct: Math.min(100, Math.round(m / 60 / (7*10) * 100))};
  }).sort((a,b) => b.pct - a.pct);
  const avg = util.length ? Math.round(util.reduce((a,x) => a+x.pct, 0) / util.length) : 0;

  const barChart = (vals, labels, hiIdx, sub) => `
    <div class="chart">
      ${vals.map((v,i) => `<div class="col"><em>${v||''}</em><i class="${i===hiIdx?'hi':''}" style="height:${Math.max(3, Math.round(v/Math.max(1,...vals)*100))}%"></i><b>${labels[i]}</b></div>`).join('')}
    </div>
    ${sub ? `<div class="total">${sub}</div>` : ''}`;

  const maxIdx = byHour.indexOf(Math.max(...byHour));
  return `
  <div class="hdr">
    <div><h1>التقارير</h1><div class="sub">كل الأرقام محسوبة من المشاوير والسهر المسجّل</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/home">${I.back}</a></div>
  </div>
  <div class="card">
    <div class="sec" style="margin:0 0 2px"><h2>مشاوير اليوم على الساعات</h2><span class="hint">${tt.length} مشوار</span></div>
    ${barChart(byHour, hours.map(h => h), maxIdx, `أعلى ساعة: ${hours[maxIdx]}:00 · ${byHour[maxIdx]} مشوار`)}
  </div>
  <div class="card">
    <div class="sec" style="margin:0 0 2px"><h2>ساعات كل سواق النهاردة</h2><span class="hint">${(perDrv.reduce((a,x)=>a+x.m,0)/60).toFixed(1)} ساعة</span></div>
    ${perDrv.length ? `<div class="hbars">${perDrv.map(x => `
      <div class="hb"><span class="nm">${esc(x.d.name.split(' ')[0])}</span>
        <span class="track"><i style="width:${Math.round(x.m/maxDrv*100)}%"></i></span>
        <span class="vv">${(x.m/60).toFixed(1)} س</span></div>`).join('')}</div>`
      : `<div class="empty">مفيش مشاوير النهاردة</div>`}
  </div>
  <div class="card">
    <div class="sec" style="margin:0 0 2px"><h2>السهر آخر أسبوع</h2><span class="hint">${otTotal} ساعة</span></div>
    ${barChart(otDay, days.map(k => k.slice(8)), 6, `امبارح ${otDay[5]} ساعة · النهاردة ${otDay[6]} ساعة`)}
  </div>
  <div class="card">
    <div class="sec" style="margin:0 0 2px"><h2>استخدام العربيات آخر أسبوع</h2><span class="hint">متوسط ${avg}%</span></div>
    <div class="hbars">${util.map(x => `
      <div class="hb"><span class="nm">${esc(x.c.name.split(' ').slice(-1)[0])} ${esc(x.c.plate.split(' ').pop())}</span>
        <span class="track"><i style="width:${x.pct}%"></i></span>
        <span class="vv">${x.pct}%</span></div>`).join('')}</div>
  </div>
  <div class="note" style="margin-bottom:16px">${I.chart}<div>الاستخدام = ساعات المشاوير ÷ ١٠ ساعات شغل × ٧ أيام. الأرقام دي من البيانات اللي في التطبيق دلوقتي.</div></div>`;
}

/* ================= sheets ================= */
function carForm(id){
  const c = id ? S.cars.find(x => x.id === id) : null;
  const d = c ? drv(c.driverId) : {name:'', phone:''};
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button>
    <h3>${c ? 'تعديل العربية' : 'عربية جديدة'}</h3>
    <div class="field"><label>اسم العربية</label><input id="f_name" value="${esc(c?c.name:'')}" placeholder="تويوتا هايس"></div>
    <div class="two">
      <div class="field"><label>الموديل</label><input id="f_model" value="${esc(c?c.model||'':'')}" placeholder="2022"></div>
      <div class="field"><label>اللوحة</label><input id="f_plate" value="${esc(c?c.plate:'')}" placeholder="أ ب ج 4821"></div>
    </div>
    <div class="field"><label>الحالة</label><select id="f_status">
      ${['شغالة',ST_SB,'صيانة'].map(s => `<option value="${s}" ${c&&(s===c.status||(s===ST_SB&&c.status==='في الجراج'))?'selected':''}>${esc(stLabel(s))}</option>`).join('')}
    </select></div>
    <div class="two">
      <div class="field"><label>السواق</label><input id="f_drv" value="${esc(d.name)}" placeholder="محمود سيد"></div>
      <div class="field"><label>تليفون السواق</label><input id="f_phone" value="${esc(d.phone||'')}" placeholder="0100 000 0000"></div>
    </div>
    <button class="btn primary" onclick="A.saveCar('${id||''}')">${I.check} حفظ</button>
    ${c ? `<button class="danger-link" onclick="A.delCar('${id}')">حذف العربية</button>` : ''}`);
}
function pickCar(){
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>اختار العربية</h3>
    <div class="list-pick">${S.cars.map(c => `<button class="pick" onclick="A.setCarPick('${c.id}')">
      <div class="ic">${I.car}</div><div style="flex:1"><div class="t1">${esc(c.name)} · ${esc(c.plate)}</div><div class="t2s">${esc(stLabel(c.status))}</div></div>
      <div class="chev">${I.chev}</div></button>`).join('')}</div>`);
}
function pickDriver(){
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>اختار السواق</h3>
    <div class="list-pick">${S.drivers.map(d => `<button class="pick" onclick="A.setDriverPick('${d.id}')">
      <div class="ic" style="background:var(--ink);color:#fff;font-weight:800">${esc(initial(d.name))}</div>
      <div style="flex:1"><div class="t1">${esc(d.name)}</div><div class="t2s">${esc(d.phone||'')}</div></div>
      <div class="chev">${I.chev}</div></button>`).join('')}</div>`);
}
function equipForm(){
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>إضافة معدة</h3>
    <div class="field"><label>اسم المعدة</label><input id="f_eq" placeholder="صمام بوابة"></div>
    <div class="field"><label>العدد</label><input id="f_qty" type="number" inputmode="numeric" value="1"></div>
    <button class="btn primary" onclick="A.addEquip()">${I.plus} إضافة</button>`);
}
function siteForm(){
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>موقع جديد</h3>
    <div class="field"><label>اسم الموقع</label><input id="f_site" placeholder="نسر 4"></div>
    <button class="btn primary" onclick="A.addSite()">${I.check} إضافة الموقع</button>`);
}
function sitesSheet(){
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>المواقع</h3>
    <div class="list-pick">${S.sites.map(s => `<div class="pick"><div class="ic">${I.pin}</div>
      <div style="flex:1"><div class="t1">${esc(s.name)}</div><div class="t2s">${pinFor('s:'+s.id) ? 'مكانها متسجل على الخريطة' : 'مكانها لسه مش متسجل'}</div></div>
      <button class="ot-edit" onclick="A.pinForm('s:${s.id}')">${I.pin}</button>
      <button class="ot-edit" onclick="A.delSite('${s.id}')">${I.trash}</button></div>`).join('')}</div>
    <button class="btn ghost" style="margin-bottom:9px" onclick="A.pinForm('sb')">${I.pin} حدد مكان ${SB_NAME} (نقطة الانطلاق)</button>
    <button class="btn ghost" onclick="A.siteForm()">${I.plus} موقع جديد</button>`);
}
function equipSheet(){
  const eq = {};
  tripsOn(dkey()).forEach(t => (t.equip||[]).forEach(e => { eq[e.n] = (eq[e.n]||0) + Number(e.q||0); }));
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>معدات خارجة النهاردة</h3>
    ${Object.keys(eq).map(k => `<div class="ot-row" style="margin-bottom:10px"><div class="av" style="background:var(--teal-soft);color:var(--teal-ink)">${I.cube}</div>
      <div class="ot-main"><div class="ot-nm">${esc(k)}</div></div><span class="ot-val">${eq[k]} قطعة</span></div>`).join('') || '<div class="empty">مفيش معدات خارجة</div>'}`);
}
function tripSheet(id){
  const t = S.trips.find(x => x.id === id); if(!t) return;
  const c = car(t.carId), d = drv(t.driverId);
  const src = t.docRef ? `إذن مخزني ${esc(t.docRef.doc_no||'')} · ${esc(t.docRef.doc_type||'')}` : 'مشوار مسجّل يدوي';
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button>
    <h3>${esc(site(t.siteId).name)}</h3>
    <div class="ot-row" style="margin-bottom:12px">
      <div class="av">${I.car}</div>
      <div class="ot-main"><div class="ot-nm">${esc(c.name)}</div><div class="ot-sub">${esc(c.plate)} · ${esc(d.name)}</div></div>
      ${statusChip(t.status)}
    </div>
    <div class="two" style="margin-bottom:12px">
      <div class="stat" style="box-shadow:none;background:#F5F7FB"><div class="lbl">الانطلاق</div><div class="val" style="font-size:16px">${t12(t.start)}</div></div>
      <div class="stat" style="box-shadow:none;background:#F5F7FB"><div class="lbl">${t.end?'الوصول':'المدة'}</div><div class="val" style="font-size:16px">${t.end?t12(t.end):(tripMin(t)/60).toFixed(1)+' س'}</div></div>
    </div>
    <div class="field"><label>المصدر</label><div class="pick" style="border:0;padding:0"><div class="ic">${I.file}</div><div style="flex:1"><div class="t1" style="font-size:13px">${src}</div></div></div></div>
    ${t.notes ? `<div class="field"><label>ملاحظات</label><div class="note">${esc(t.notes)}</div></div>` : ''}
    <button class="btn ghost" style="margin-bottom:9px" onclick="A.go('#/map/${t.id}')">${I.pin} عرض على الخريطة</button>
    <div class="btn-row" style="margin-bottom:8px">
      <button class="btn ghost sm" onclick="A.tripStatus('${t.id}','في الموقع')">في الموقع</button>
      <button class="btn primary sm" onclick="A.tripStatus('${t.id}','خلص')">${I.check} خلص</button>
    </div>
    <button class="danger-link" onclick="A.delTrip('${t.id}')">حذف المشوار</button>`);
}
function otForm(id){
  const o = id ? S.overtime.find(x => x.id === id) : null;
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button>
    <h3>${o ? 'تعديل سهر' : 'إضافة سهر يدوي'}</h3>
    <div class="field"><label>السواق</label><select id="f_drv">${S.drivers.map(d => `<option value="${d.id}" ${o&&o.driverId===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select></div>
    <div class="field"><label>التاريخ</label><input id="f_date" type="date" value="${o?o.date:dkey()}"></div>
    <div class="two">
      <div class="field"><label>وقت الخروج</label><input id="f_exit" type="time" value="${o?o.exit:'23:00'}"></div>
      <div class="field"><label>ساعات يدوي (اختياري)</label><input id="f_manual" type="number" step="0.5" value="${o&&o.manual!=null?o.manual:''}" placeholder="تلقائي"></div>
    </div>
    <div class="field"><label>ملاحظة</label><input id="f_note" value="${esc(o?o.note:'')}" placeholder="شغل زيادة على الموقع"></div>
    <button class="btn primary" onclick="A.saveOt('${id||''}')">${I.check} حفظ</button>
    ${o ? `<button class="danger-link" onclick="A.delOt('${id}')">حذف السهر</button>` : ''}`);
}
function otSettings(){
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>إعدادات السهر</h3>
    <div class="field"><label>بداية الوقت الإضافي</label><input id="f_otstart" type="time" value="${S.settings.otStart}"></div>
    <div class="field"><div class="hint">كل ساعة بعد الوقت ده بتتحسب إضافي، وتقدر تعدّلها يدوي من شاشة السهر.</div></div>
    <button class="btn primary" onclick="A.saveOtSettings()">${I.check} حفظ</button>`);
}
function trackInfo(){
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>ربط أجهزة التتبع</h3>
    <div class="note" style="margin-bottom:12px">${I.wifi}<div>التتبع اللحظي في التطبيق ده هيتوصل بأجهزة الشركة المركّبة في العربيات (GPS من مزوّد الشركة). لحد ما بيانات المزوّد والـAPI تتسجل، الخريطة بتعرض آخر موقع مسجّل لكل عربية من المشاوير.</div></div>
    <div class="field"><label>مزوّد الأجهزة</label><input placeholder="لسه مش متسجل" disabled></div>
    <div class="field"><label>API / الحساب</label><input placeholder="لسه مش متسجل" disabled></div>
    <div class="hint" style="font-size:11.5px;color:var(--muted2);font-weight:600">مفيش تتبع من موبايل السواق — الأجهزة هي المصدر.</div>`);
}
function backup(){
  const data = JSON.stringify(S, null, 1);
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>النسخ الاحتياطي</h3>
    <div class="pick" style="margin-bottom:10px"><div class="ic">${I.car}</div><div style="flex:1"><div class="t1">${S.cars.length} عربيات · ${S.drivers.length} سواقين</div><div class="t2s">${S.trips.length} مشوار · ${S.overtime.length} سهر</div></div></div>
    <button class="btn primary" onclick="A.download()">${I.file} نزّل نسخة على الموبايل</button>`);
}
function about(){
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>عن البرنامج</h3>
    <div class="pick" style="margin-bottom:10px"><div class="ic">${I.car}</div><div style="flex:1"><div class="t1">Fleet</div><div class="t2s">الإصدار ${S.settings.version} · معاينة</div></div></div>
    <div class="note">${I.file}<div>التطبيق شغال على بيانات الموبايل. لما تسجّل الدخول من «الاتصال بالسيرفر» بيقرا ويكتب على قاعدة بيانات الشركة.</div></div>
    <div style="font-size:11.5px;color:var(--muted2);font-weight:600;margin-top:10px">كل الأوقات بتوقيت: ${tzOff()}</div>`);
}
function tzOff(){
  const off = -new Date().getTimezoneOffset();
  return 'القاهرة (جهازك UTC' + (off >= 0 ? '+' : '-') + pad(Math.floor(Math.abs(off)/60)) + ':' + pad(Math.abs(off)%60) + ')';
}

/* ================= actions ================= */
let pending = null;
function confirmSheet(title, text, fn){
  pending = fn;
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button>
    <h3>${esc(title)}</h3><div style="font-size:13px;color:var(--muted);font-weight:600;margin-bottom:16px;line-height:1.6">${esc(text)}</div>
    <button class="btn danger" onclick="A.doConfirm()">تأكيد</button>
    <button class="btn ghost" style="margin-top:9px" onclick="A.close()">إلغاء</button>`);
}
const A = {
  go(h){ if(location.hash === h) render(); else location.hash = h; },
  close(){ closeSheet(); },
  doConfirm(){ const f = pending; pending = null; closeSheet(); if(f) f(); },
  notify(){ toast('مفيش تنبيهات جديدة'); },
  retryPush(){
    const n = pendingOnPhone();
    if(!n) return toast('كله متأكد على السيرفر');
    toast('بيحاول يرفع ' + n + ' عنصر…');
    try{ FleetCloud.pushNow(S).then(() => render()).catch(() => {}); }catch(e){}
  },
  search(v){ V.q = v; render(); const el = $('#q'); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(e){} } },
  carFilter(f){ V.carFilter = f; render(); },
  tripFilter(f){ V.tripFilter = f; render(); },
  otFilter(f){ V.otFilter = f; render(); },
  carTab(t){ V.carTab = t; render(); },
  pickTrack(id){ V.track = id; render(); },
  trackSel(id){ V.track = id; V.trackFocus = id; render(); },
  trackFitAll(){ V.trackFocus = null; render(); },
  trackFilter(k){ V.trackFilter = k; closeSheet(); render(); },
  trackFilterSheet(){
    const f = V.trackFilter || 'all';
    sheet('<h3>فلتر العربيات</h3><div class="eq-chips">' + TRACK_FILTERS.map(x =>
      '<span class="eq" style="' + (f === x.k ? 'background:var(--ink);color:#fff' : '') + '" onclick="A.trackFilter(\'' + x.k + '\')">' + esc(x.label) + '</span>'
    ).join('') + '</div>');
  },
  pinForm(key){ A.go('#/pin/' + encodeURIComponent(key)); },
  savePin(key){
    const m = activeMap;
    if(!m) return toast('الخريطة مش محملة');
    /* بنحفظ النقطة اللي تحت رأس الدبوس بالظبط، مش وسط الشاشة */
    const t = crossPoint(m);
    const c = m.containerPointToLatLng([t.x, t.y]);
    setPin(decodeURIComponent(key), {lat: Math.round(c.lat*1e6)/1e6, lng: Math.round(c.lng*1e6)/1e6});
    toast('اتحفظ مكان «' + pinTitle(decodeURIComponent(key)) + '»');
    history.back();
  },
  useMyLocation(key){
    const msg = (t, cls) => { const el = $('#gpsMsg'); if(!el) return; el.textContent = t; el.className = 'gps-msg ' + (cls||''); el.style.display = 'block'; };
    const btn = $('#gpsBtn');
    const setBtn = (txt, off) => { if(btn){ btn.textContent = txt; btn.disabled = !!off; } };
    if(!navigator.geolocation){ setBtn('استخدم مكاني الحالي', false); return msg('الموبايل ده مش بيدعم تحديد الموقع — حدد المكان بإيدك من الخريطة.', 'warn'); }
    const blocked = 'اللوكيشن مقفول للتطبيق. افتح إعدادات الموبايل ← التطبيقات ← Fleet ← الأذونات ← الموقع، واسمح له، وبعدها جرّب تاني. وتقدر تحدد المكان بإيدك من غير لوكيشن.';
    if(navigator.permissions && navigator.permissions.query){
      navigator.permissions.query({name:'geolocation'}).then(st => {
        if(st && st.state === 'denied'){ setBtn('استخدم مكاني الحالي', false); msg(blocked, 'warn'); }
      }).catch(() => {});
    }
    setBtn('بحدد مكانك…', true);
    msg('بندوّر على مكانك… لو الموبايل سألك عن الإذن اضغط «سماح».', '');
    navigator.geolocation.getCurrentPosition(pos => {
      setBtn('استخدم مكاني الحالي', false);
      if(!activeMap){ return msg('الخريطة لسه بتحمّل — استنى ثانية وجرّب تاني.', 'warn'); }
      const lat = pos.coords.latitude, lng = pos.coords.longitude;
      const fx = pinFix = {lat, lng};
      centerOnFix(activeMap, lat, lng, 17);
      const L = window.L;
      if(!myDot){ myDot = L.circleMarker([lat, lng], {radius:7, color:'#fff', weight:3, fillColor:'#1D7AF3', fillOpacity:1, interactive:false}).addTo(activeMap); }
      else { myDot.setLatLng([lat, lng]); }
      const acc = Math.round(pos.coords.accuracy || 0);
      /* رسالة قصيرة سطر واحد: لو طالت بتدفع الشيت لفوق ويغطي العلامة اللي في النص */
      msg('تم تحديد مكانك' + (acc ? ' (دقة ' + acc + ' متر)' : '') + ' — دوس «تأكيد المكان».', 'ok');
      setTimeout(() => {
        if(!activeMap || pinFix !== fx) return;
        activeMap.invalidateSize({pan:false});
        centerOnFix(activeMap, lat, lng, 17);
      }, 60);
    }, err => {
      setBtn('استخدم مكاني الحالي', false);
      if(err && err.code === 1) msg(blocked, 'warn');
      else if(err && err.code === 2) msg('مش قادر أوصل للوكيشن — اتأكد إن اللوكيشن مفتوح من الشريط العلوي للموبايل، وجرّب تاني. أو حدد المكان بإيدك.', 'warn');
      else msg('خد وقت أطول من المسموح. جرّب تاني، أو حدد المكان بإيدك من الخريطة.', 'warn');
    }, {enableHighAccuracy:true, timeout:12000, maximumAge:0});
  },
  back(){ history.back(); },

  carForm(id){ carForm(id); },
  saveCar(id){
    const name = $('#f_name').value.trim(), plate = $('#f_plate').value.trim();
    const model = $('#f_model').value.trim(), status = $('#f_status').value;
    const dname = $('#f_drv').value.trim(), dphone = $('#f_phone').value.trim();
    if(!name || !plate) return toast('اسم العربية واللوحة مطلوبين');
    let d = S.drivers.find(x => x.name === dname);
    if(!d && dname){ d = {id:uid('d'), name:dname, phone:dphone}; S.drivers.push(d); }
    if(d && dphone) d.phone = dphone;
    if(id){
      const c = S.cars.find(x => x.id === id);
      Object.assign(c, {name, plate, model, status, driverId: d ? d.id : c.driverId});
      toast('اتعدلت العربية');
    } else {
      S.cars.push({id:uid('c'), name, plate, model, status, driverId: d?d.id:S.drivers[0].id, site:SB_NAME, last:t12(nowT())});
      toast('اتضافت العربية');
    }
    save(); closeSheet(); render();
  },
  delCar(id){
    const c = S.cars.find(x => x.id === id);
    confirmSheet('حذف العربية', `هتتشال ${c.name} ${c.plate} من القائمة. مشاويرها القديمة هتفضل في السجل.`, () => {
      S.cars = S.cars.filter(x => x.id !== id); save(); toast('اتشالت'); location.hash = '#/cars'; render();
    });
  },
  setCar(id, field, val){
    const c = S.cars.find(x => x.id === id); if(!c) return;
    c[field] = val; save(); render(); toast('اتحفظ');
  },

  pickCar(){ pickCar(); },
  setCarPick(id){ F.carId = id; const c = car(id); F.driverId = c.driverId; closeSheet(); render(); },
  pickDriver(){ pickDriver(); },
  setDriverPick(id){ F.driverId = id; closeSheet(); render(); },
  pickSite(id){ F.siteId = id; render(); },

  equipForm(){ equipForm(); },
  addEquip(){
    const n = $('#f_eq').value.trim(), q = Number($('#f_qty').value) || 1;
    if(!n) return toast('اكتب اسم المعدة');
    F.equip.push({n, q}); closeSheet(); render();
  },
  delEquip(i){ F.equip.splice(i,1); render(); },
  equipSheet(){ equipSheet(); },

  siteForm(){ siteForm(); },
  addSite(){
    const n = $('#f_site').value.trim(); if(!n) return toast('اكتب اسم الموقع');
    const s = {id:uid('s'), name:n}; S.sites.push(s); if(F) F.siteId = s.id; save(); closeSheet(); render(); toast('اتضاف الموقع');
  },
  sitesSheet(){ sitesSheet(); },
  delSite(id){ S.sites = S.sites.filter(s => s.id !== id); save(); render(); sitesSheet(); toast('اتشال'); },

  setF(k, v){ F[k] = v; },
  saveTrip(){
    if(!F) return;
    const t = {id:uid('t'), carId:F.carId, driverId:F.driverId, siteId:F.siteId, date:dkey(),
      start:F.start || nowT(), end:null, status:'في الطريق', km:Number(F.km)||0,
      equip:F.equip.slice(), notes:F.notes||'', docRef:null};
    S.trips.push(t);
    const c = S.cars.find(x => x.id === F.carId);
    if(c){ c.status = 'شغالة'; c.site = site(F.siteId).name; c.last = t12(t.start); }
    save(); F = null; toast('اتحفظ المشوار'); location.hash = '#/trips'; render();
  },
  tripSheet(id){ tripSheet(id); },
  tripStatus(id, st){
    const t = S.trips.find(x => x.id === id); if(!t) return;
    t.status = st;
    if(st === 'خلص'){ t.end = nowT(); const c = S.cars.find(x => x.id === t.carId); if(c){ c.status = ST_SB; c.site = SB_NAME; c.last = t12(t.end); } }
    if(st === 'في الموقع'){ const c = S.cars.find(x => x.id === t.carId); if(c){ c.site = site(t.siteId).name; c.last = t12(nowT()); } }
    save(); closeSheet(); render(); toast('اتحدّث المشوار');
  },
  delTrip(id){
    confirmSheet('حذف المشوار', 'المشوار هيتشال من السجل نهائي.', () => {
      S.trips = S.trips.filter(x => x.id !== id); save(); toast('اتشال'); render();
    });
  },

  otForm(id){ otForm(id); },
  saveOt(id){
    const driverId = $('#f_drv').value, date = $('#f_date').value || dkey();
    const exit = $('#f_exit').value || '23:00';
    const man = $('#f_manual').value.trim();
    const note = $('#f_note').value.trim();
    const mv = man === '' ? null : Number(man);
    const audit = mv == null
      ? {manualBy:null, manualAt:null}
      : {manualBy:(CLOUD.email || 'الجهاز'), manualAt:new Date().toISOString()};
    if(id){
      const o = S.overtime.find(x => x.id === id);
      Object.assign(o, {driverId, date, exit, manual:mv, note}, audit);
      toast('اتعدل السهر');
    } else {
      S.overtime.push(Object.assign({id:uid('o'), driverId, date, exit, manual:mv, note}, audit));
      toast('اتضاف السهر');
    }
    save(); closeSheet(); render();
  },
  delOt(id){
    confirmSheet('حذف السهر', 'السهر هيتشال من الكشف.', () => {
      S.overtime = S.overtime.filter(x => x.id !== id); save(); closeSheet(); render(); toast('اتشال');
    });
  },
  otSettings(){ otSettings(); },
  saveOtSettings(){
    S.settings.otStart = $('#f_otstart').value || '21:00'; save(); closeSheet(); render(); toast('اتحفظ');
  },
  trackInfo(){ trackInfo(); },
  backup(){ backup(); },
  download(){
    const name = 'fleet-backup-' + dkey() + '.json';
    const txt = JSON.stringify(S, null, 1);
    const N = nativeBridge();
    if(N && N.saveFile){
      try{
        const r = N.saveFile(name, b64utf8(txt));
        if(String(r).indexOf('ok') === 0) return toast('نزلت النسخة في مجلد التنزيلات');
        return toast('مش قادر أحفظ الملف: ' + String(r).replace('err:',''));
      }catch(e){ return toast('مش قادر أحفظ الملف'); }
    }
    const blob = new Blob([txt], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fleet-backup-' + dkey() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('نزلت النسخة');
  },
  about(){ about(); },
  cloudSheet(){ cloudSheet(); },
  async cloudIn(){
    const em = $('#c_email'), pw = $('#c_pass'), btn = $('#c_go'), box = $('#c_err');
    const email = em ? (em.value || '').trim() : '', pass = pw ? (pw.value || '') : '';
    const say = m => {
      if(box){ box.style.display = 'block'; box.textContent = m; }
      toast(m);
    };
    if(!email || !pass) return say('اكتب الإيميل والباسورد');
    if(box){ box.style.display = 'none'; box.textContent = ''; }
    if(btn){ btn.disabled = true; btn.style.opacity = '.6'; btn.textContent = 'بيدخل...'; }
    try{
      if(!window.FleetCloud) return say('طبقة الاتصال مش محمّلة — اعمل تحديث للصفحة');
      const r = await FleetCloud.signIn(email, pass);
      if(!r || !r.ok) return say((r && r.msg) || 'مش قادر أدخل');
      CLOUD.mode = 'cloud'; CLOUD.reason = ''; CLOUD.email = email; CLOUD_MSG = 'متصل بالسيرفر'; CLOUD.role = r.role || 'manager';
      applyRemote(FleetCloud.mapAll(r.data));
      if(!S.settings) S.settings = load().settings;
      closeSheet(); render(); toast('متصل — البيانات بقت من السيرفر');
    }catch(e){
      say('خطأ غير متوقع: ' + ((e && e.message) || e));
    }finally{
      if(btn && btn.parentNode){ btn.disabled = false; btn.style.opacity = ''; btn.innerHTML = I.check + ' تسجيل الدخول'; }
    }
  },
  lgType(){
    const em = $('#lg_email'), pw = $('#lg_pass'), b = $('#lg_go');
    if(b) b.classList.toggle('off', !((em && em.value.trim()) && (pw && pw.value)));
  },
  lgEye(){
    const pw = $('#lg_pass'); if(!pw) return;
    pw.type = pw.type === 'password' ? 'text' : 'password';
  },
  async login(){
    const em = $('#lg_email'), pw = $('#lg_pass'), btn = $('#lg_go');
    LG.email = em ? em.value.trim() : '';
    LG.pass = pw ? pw.value : '';
    LG.err = ''; LG.kind = '';
    if(!LG.email || !LG.pass){ LG.kind = 'empty'; LG.err = 'اكتب الإيميل والباسورد'; render(); return; }
    if(navigator.onLine === false){ LG.kind = 'net'; LG.err = 'مفيش نت — التطبيق محتاج اتصال عشان تسجّل الدخول. جرّب تاني أول ما الشبكة ترجع'; render(); return; }
    if(btn){ btn.disabled = true; btn.classList.remove('off'); btn.textContent = 'بيدخل...'; }
    let r = null;
    try{ r = await FleetCloud.signIn(LG.email, LG.pass); }
    catch(e){ r = {ok:false, code:'exception', msg:'خطأ غير متوقع: ' + ((e && e.message) || e)}; }
    if(!r || !r.ok){
      const c = (r && r.code) || '';
      LG.kind = (c === 'network' || c === 'timeout' || c === 'no-lib' || c === 'exception') ? 'net' : 'bad';
      LG.err = LG.kind === 'net'
        ? 'مفيش نت — التطبيق محتاج اتصال عشان تسجّل الدخول. جرّب تاني أول ما الشبكة ترجع'
        : ((r && r.msg) || 'مش قادر أدخل');
      render(); return;
    }
    CLOUD.mode = 'cloud'; CLOUD.reason = ''; CLOUD.email = LG.email; CLOUD_MSG = 'متصل بالسيرفر'; CLOUD.role = r.role || 'manager';
    applyRemote(FleetCloud.mapAll(r.data));
    if(!S.settings) S.settings = load().settings;
    try{ localStorage.removeItem(LOGOUT_KEY); }catch(e){}
    LG.email = ''; LG.pass = ''; LG.err = ''; LG.kind = '';
    FleetCloud.onRemote = data => { applyRemote(data); render(); };
    location.hash = '#/home'; render(); toast('متصل — البيانات بقت من السيرفر');
  },
  async cloudOut(){
    await FleetCloud.signOut();
    CLOUD.mode = 'local'; CLOUD.reason = 'no-session'; CLOUD.email = ''; CLOUD_MSG = cloudMsg('no-session'); CLOUD.role = 'manager';
    try{ localStorage.setItem(LOGOUT_KEY, '1'); }catch(e){}
    LG.email = ''; LG.pass = ''; LG.err = ''; LG.kind = '';
    closeSheet(); location.hash = '#/login'; render();
  },
  logout(){
    confirmSheet('تسجيل خروج', 'هتخرج من حساب الشركة على الجهاز ده. بيانات الموبايل مش هتتمسح، وتقدر تدخل تاني بنفس الحساب في أي وقت.', async () => {
      try{ if(window.FleetCloud) await FleetCloud.signOut(); }catch(e){}
      CLOUD.mode = 'local'; CLOUD.reason = 'no-session'; CLOUD.email = ''; CLOUD_MSG = cloudMsg('no-session'); CLOUD.role = 'manager';
      try{ localStorage.setItem(LOGOUT_KEY, '1'); }catch(e){}
      LG.email = ''; LG.pass = ''; LG.err = ''; LG.kind = '';
      location.hash = '#/login'; render();
    });
  }
};

/* ===== v2 actions · صيانة ===== */
let M = null;
const fmt = n => (n == null || n === '' || isNaN(Number(n))) ? '0' : Number(n).toLocaleString('en-US');
function readImg(file, max, q){
  return new Promise(res => {
    try{
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          const sc = Math.min(1, max / Math.max(im.width, im.height));
          const cv = document.createElement('canvas');
          cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          try{ res(cv.toDataURL('image/jpeg', q || 0.6)); }catch(e){ res(''); }
        };
        im.onerror = () => res('');
        im.src = r.result;
      };
      r.onerror = () => res('');
      r.readAsDataURL(file);
    }catch(e){ res(''); }
  });
}
Object.assign(A, {
  maintKind(k){ V.maintKind = k; render(); },
  maintSet(k, v){ if(!M) return; M[k] = v; if(k === 'kind') render(); },
  maintPhoto(input){
    const f = input && input.files && input.files[0];
    if(!f) return;
    readImg(f, 640, 0.55).then(d => { if(M){ M.invoice = d || ''; render(); toast(d ? 'الصورة اتجهزت' : 'مش قادر أقرا الصورة'); } });
  },
  maintSave(){
    if(!M) return toast('افتح الشاشة من جديد');
    if(!M.doneOn) return toast('التاريخ مطلوب');
    const rec = {id:uid('m'), carId:M.carId, kind:M.kind || 'تاني', title:(M.title||'').trim() || (M.kind || 'صيانة'),
      doneOn:M.doneOn, odo:Number(M.odo) || 0, cost:Number(M.cost) || 0, workshop:(M.workshop||'').trim(),
      notes:(M.notes||'').trim(), nextKm:Number(M.nextKm) || 0, nextOn:M.nextOn || '', invoice:M.invoice || '', at:new Date().toISOString()};
    S.maint = S.maint || []; S.maint.push(rec);
    const c = S.cars.find(x => x.id === rec.carId);
    if(c && rec.odo > 0) c.last = c.last || '—';
    const car = rec.carId;
    save(); M = null; toast('اتسجلت الصيانة'); location.hash = '#/maint/' + car; render();
  },
  maintDel(id){
    const m = (S.maint||[]).find(x => x.id === id); if(!m) return;
    confirmSheet('حذف صيانة', `هيتشال سجل «${m.title || m.kind}» بتاريخ ${shortD(m.doneOn)}.`, () => {
      S.maint = S.maint.filter(x => x.id !== id); save(); toast('اتشال'); render();
    });
  },
  fuelSet(k, v){
    if(!FU) return; FU[k] = v;
    const c = fuelCalc();
    const t = document.getElementById('fTotal'), cs = document.getElementById('fCons');
    if(t) t.textContent = fmt(c.total) + ' ج';
    if(cs) cs.textContent = c.cons != null ? c.cons.toFixed(1) + ' لتر / 100 كم' : 'محتاج قراءة العداد';
  },
  fuelPick(){
    sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>اختار العربية</h3>
      <div class="list-pick">${S.cars.map(c => `<div class="pick" onclick="A.fuelPickSet('${c.id}')"><div class="ic">${I.car}</div>
        <div style="flex:1"><div class="t1">${esc(c.name)} · ${esc(c.plate)}</div><div class="t2s">${lastFuelOdo(c.id) ? 'آخر قراءة ' + fmt(lastFuelOdo(c.id)) + ' كم' : 'مفيش قراءة مسجلة'}</div></div></div>`).join('')}</div>`);
  },
  fuelPickSet(id){
    if(!FU) return;
    FU.carId = id; FU.odo = '';
    closeSheet();
    const h = '#/fuel/' + id + '/new';
    if(location.hash === h) render(); else location.hash = h;
  },
  fuelPhoto(input){
    const f = input && input.files && input.files[0];
    if(!f) return;
    readImg(f, 640, 0.55).then(d => { if(FU){ FU.invoice = d || ''; render(); toast(d ? 'الصورة اتجهزت' : 'مش قادر أقرا الصورة'); } });
  },
  fuelSave(){
    if(!FU) return toast('افتح الشاشة من جديد');
    if(!FU.date) return toast('التاريخ مطلوب');
    const l = Number(FU.liters), pr = Number(FU.price), odo = Number(FU.odo);
    if(!(l > 0)) return toast('اكتب اللترات');
    const rec = {id:uid('f'), carId:FU.carId, date:FU.date, odo: odo || 0, liters:l, price: pr || 0,
      total: Math.round(l * (pr || 0)), station:(FU.station||'').trim(), invoice:FU.invoice || '', at:new Date().toISOString()};
    S.fuel = S.fuel || []; S.fuel.push(rec);
    const car = rec.carId;
    save(); FU = null; toast('اتسجلت التعبئة'); location.hash = '#/fuel/' + car; render();
  },
  fuelDel(id){
    const f = (S.fuel||[]).find(x => x.id === id); if(!f) return;
    confirmSheet('حذف تعبئة', `هتتشال تعبئة ${fmt(f.liters)} لتر بتاريخ ${shortD(f.date)}.`, () => {
      S.fuel = S.fuel.filter(x => x.id !== id); save(); toast('اتشالت'); render();
    });
  },
  docFilter(k){ V.docFilter = k; render(); },
  docSet(k, v){
    if(!DC) return;
    DC[k] = v;
    if(k === 'kind'){
      DC.ownerType = v === 'رخصة سواق' ? 'driver' : 'car';
      DC.ownerId = v === 'رخصة سواق' ? ((S.drivers[0]||{}).id) : ((S.cars[0]||{}).id);
      render(); return;
    }
    if(k === 'ownerId'){ render(); return; }
  },
  docPick(){
    if(!DC) return;
    const list = DC.ownerType === 'driver' ? S.drivers : S.cars;
    sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>${DC.ownerType === 'driver' ? 'اختار السواق' : 'اختار العربية'}</h3>
      <div class="list-pick">${list.map(x => `<div class="pick" onclick="A.docPickSet('${x.id}')"><div class="ic">${DC.ownerType === 'driver' ? I.user : I.car}</div>
        <div style="flex:1"><div class="t1">${esc(x.name)}</div><div class="t2s">${DC.ownerType === 'driver' ? esc(x.phone || '') : esc(x.plate || '')}</div></div></div>`).join('')}</div>`);
  },
  docPickSet(id){ if(!DC) return; DC.ownerId = id; closeSheet(); render(); },
  docPhoto(input){
    const f = input && input.files && input.files[0];
    if(!f) return;
    readImg(f, 900, 0.6).then(d => { if(DC){ DC.photo = d || ''; render(); toast(d ? 'الصورة اتجهزت' : 'مش قادر أقرا الصورة'); } });
  },
  docSave(){
    if(!DC) return toast('افتح الشاشة من جديد');
    if(!DC.expiry) return toast('تاريخ الانتهاء مطلوب');
    if(!DC.ownerId) return toast('اختار صاحب المستند');
    const rec = {id:uid('d'), kind:DC.kind, ownerType:DC.ownerType, ownerId:DC.ownerId,
      expiry:DC.expiry, note:(DC.note||'').trim(), photo:DC.photo || '', at:new Date().toISOString()};
    S.docs = S.docs || []; S.docs.push(rec);
    save(); DC = null; toast('اتحفظ المستند'); location.hash = '#/docs'; render();
  },
  docDel(id){
    const d = (S.docs||[]).find(x => x.id === id); if(!d) return;
    confirmSheet('حذف مستند', `هيتشال «${d.kind}» بتاريخ ${shortD(d.expiry)}.`, () => {
      S.docs = S.docs.filter(x => x.id !== id); save(); toast('اتشال'); render();
    });
  },
  hoKindSet(k){ if(!HO) return; HO.kind = k; render(); },
  hoSet(k, v){ if(!HO) return; HO[k] = v; },
  hoFuel(v){ if(!HO) return; HO.fuel = v; render(); },
  hoCond(tag){
    if(!HO) return;
    const i = HO.cond.indexOf(tag);
    if(i >= 0) HO.cond.splice(i, 1); else HO.cond.push(tag);
    render();
  },
  hoPhoto(i, input){
    const f = input && input.files && input.files[0];
    if(!f) return;
    readImg(f, 480, 0.45).then(d => { if(HO){ HO.photos[i] = d || null; render(); toast(d ? 'الصورة اتجهزت' : 'مش قادر أقرا الصورة'); } });
  },
  hoSave(){
    if(!HO) return toast('افتح الشاشة من جديد');
    const odo = Number(HO.odo);
    if(!(odo > 0)) return toast('قراءة العداد مطلوبة');
    if(HO.photos.filter(Boolean).length < 4) return toast('صوّر العربية من الأربع جهات الأول');
    const rec = {id:uid('h'), carId:HO.carId, kind:HO.kind, date:HO.date, time:HO.time || nowT(),
      odo, fuel:HO.fuel, photos:HO.photos.slice(), cond:HO.cond.slice(), note:(HO.note||'').trim(), at:new Date().toISOString()};
    S.handover = S.handover || []; S.handover.push(rec);
    const car = rec.carId;
    save();
    try{ if(window.FleetCloud && FleetCloud.uploadPhotos) FleetCloud.uploadPhotos(S); }catch(e){}
    HO = null; toast(rec.kind === 'استلام' ? 'اتسجل الاستلام' : 'اتسجل التسليم');
    location.hash = '#/handover/' + car; render();
  },
  hoDel(id){
    const h = (S.handover||[]).find(x => x.id === id); if(!h) return;
    confirmSheet('حذف سجل', `هيتشال سجل «${h.kind}» بتاريخ ${shortD(h.date)}.`, () => {
      S.handover = S.handover.filter(x => x.id !== id); save(); toast('اتشال'); render();
    });
  },
  hoPdf(carId){ handoverPdf(carId); },
  hoPhotos(id){ const h = (S.handover||[]).find(x => x.id === id); if(h) loadPhotos(h); },
  reportPick(carId){ V.reportCar = carId; render(); },
  reportPrint(carId){ monthReportPdf(carId); },
  reportShare(carId){ monthReportPdf(carId, true); },
  bookFilter(k){ V.bookFilter = k; render(); },
  bookSet(k, v){ if(!BK) return; BK[k] = v; },
  bookEq(n){
    if(!BK) return;
    const i = BK.equip.indexOf(n);
    if(i >= 0) BK.equip.splice(i, 1); else BK.equip.push(n);
    render();
  },
  bookPick(){
    if(!BK) return;
    sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>اختار العربية</h3>
      <div class="list-pick"><div class="pick" onclick="A.bookPickSet('')"><div class="ic">${I.car}</div>
        <div style="flex:1"><div class="t1">أي عربية فاضية</div><div class="t2s">${freeCars(BK.date, BK.from, BK.to).length} عربيات متاحة في الميعاد ده</div></div></div>
      ${S.cars.map(c => `<div class="pick" onclick="A.bookPickSet('${c.id}')"><div class="ic">${I.car}</div>
        <div style="flex:1"><div class="t1">${esc(c.name)} · ${esc(c.plate)}</div><div class="t2s">${esc(drv(c.driverId).name)}</div></div></div>`).join('')}</div>`);
  },
  bookPickSet(id){ if(!BK) return; BK.carId = id || ''; closeSheet(); render(); },
  bookSave(){
    if(!BK) return toast('افتح الشاشة من جديد');
    if(!BK.date) return toast('اختار اليوم');
    if(!BK.reason.trim()) return toast('اكتب سبب المشوار');
    const rec = {id:uid('b'), carId:BK.carId || '', driverId:BK.driverId, date:BK.date, from:BK.from, to:BK.to,
      siteName:(BK.site||'').trim(), reason:BK.reason.trim(), pax:(BK.pax||'').trim(), equip:BK.equip.slice(),
      status:'مستنية', by:'', at:new Date().toISOString()};
    S.book = S.book || []; S.book.push(rec);
    save(); BK = null; V.bookFilter = 'مستنية'; toast('الطلب اتبعت للمدير'); location.hash = '#/book'; render();
  },
  bookApprove(id){
    if(!isMgr()) return toast('الموافقة على الحجز من المدير بس');
    const b = (S.book||[]).find(x => x.id === id); if(!b) return;
    b.status = 'مقبولة'; b.by = 'المدير'; save(); toast('الطلب اتقبل'); render();
  },
  bookReject(id){
    if(!isMgr()) return toast('رفض الحجز من المدير بس');
    const b = (S.book||[]).find(x => x.id === id); if(!b) return;
    confirmSheet('رفض الطلب', `هيترفض طلب ${drv(b.driverId).name} لـ«${b.reason}».`, () => {
      b.status = 'مرفوضة'; b.by = 'المدير'; save(); toast('الطلب اترفض'); render();
    });
  },
  sqSet(v){ V.sq = v; render(); const el = document.getElementById('sq'); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } },
  scanOpen(){ A.go('#/scan'); },
  drvFilter(k){ V.drvFilter = k; render(); },
  zoneFilter(k){ V.zoneFilter = k; render(); },
  zoneSet(k, v){ if(!ZN) return; ZN[k] = v; render(); },
  zoneRadius(v){ if(!ZN) return; ZN.radius = Number(v) || 300; render(); },
  zoneToggle(k){ if(!ZN) return; ZN[k] = !ZN[k]; render(); },
  zoneCars(){
    if(!ZN) return;
    sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>العربيات اللي عليها التنبيه</h3>
      <div class="list-pick">${S.cars.map(c => `<div class="pick" onclick="A.zoneCar('${c.id}')"><div class="ic">${I.car}</div>
        <div style="flex:1"><div class="t1">${esc(c.name)} · ${esc(c.plate)}</div><div class="t2s">${(ZN.carIds||[]).indexOf(c.id) >= 0 ? 'مضاف' : 'مش مضاف'}</div></div></div>`).join('')}</div>`);
  },
  zoneCar(id){
    if(!ZN) return;
    ZN.carIds = ZN.carIds || [];
    const i = ZN.carIds.indexOf(id);
    if(i >= 0) ZN.carIds.splice(i, 1); else ZN.carIds.push(id);
    closeSheet(); render();
  },
  zoneSave(){
    if(!ZN) return toast('افتح الشاشة من جديد');
    if(!ZN.name.trim()) return toast('اكتب اسم المنطقة');
    const rec = {id:uid('z'), name:ZN.name.trim(), type:ZN.type, radius:Number(ZN.radius) || 300,
      scope:ZN.scope, carIds:ZN.carIds || [], enter:!!ZN.enter, exit:!!ZN.exit, active:true, at:new Date().toISOString()};
    S.zones = S.zones || []; S.zones.push(rec);
    save(); ZN = null; toast('المنطقة اتضافت'); location.hash = '#/zones'; render();
  },
  zoneDel(id){
    const z = (S.zones||[]).find(x => x.id === id); if(!z) return;
    confirmSheet('حذف منطقة', `هتتشال «${z.name}» وكل تنبيهاتها.`, () => {
      S.zones = (S.zones||[]).filter(x => x.id !== id); save(); toast('اتشالت'); render();
    });
  },
  zoneCenter(id){ A.go('#/pin/' + encodeURIComponent('z:' + id)); },
  brakeSet(carId){
    const c = S.cars.find(x => x.id === carId); if(!c) return;
    const cur = Number(c.brake || 12);
    sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>حد الفرملة العنيفة — ${esc(c.plate)}</h3>
      <div style="font-size:12.5px;color:var(--muted);font-weight:600;line-height:1.7;margin-bottom:12px">الفرملة بتتحسب لما السرعة تنزل بالرقم ده أو أكتر في ثانية واحدة. الافتراضي ١٢ كم/س في الثانية.</div>
      <div class="field"><label>الحد (كم/س في الثانية)</label><input id="brakeV" type="number" inputmode="decimal" value="${cur}"></div>
      <button class="btn primary" onclick="A.brakeSave('${c.id}')">${I.check} احفظ الحد</button>`);
  },
  brakeSave(carId){
    const c = S.cars.find(x => x.id === carId); if(!c) return;
    const el = document.getElementById('brakeV');
    const v = Number(el && el.value);
    if(!(v > 0)) return toast('اكتب رقم أكبر من صفر');
    c.brake = v; save(); closeSheet(); toast('الحد اتظبط على ' + v); render();
  },
  scanPlate(v){
    const t = String(v || '').replace(/[^0-9]/g, '');
    if(!t) return toast('اكتب أرقام اللوحة');
    const c = S.cars.find(x => String(x.plate).replace(/[^0-9]/g, '').indexOf(t) >= 0);
    if(!c) return toast('مفيش عربية باللوحة دي');
    toast('لقيناها: ' + c.plate);
    A.go('#/car/' + c.id);
  },
  eqState(carId, idx, st){
    const t = equipTrip(carId); if(!t || !t.equip || !t.equip[idx]) return;
    t.equip[idx].st = st; t.equip[idx].at = new Date().toISOString();
    save(); toast(st === 'delivered' ? 'اتسجلت إنها اتسلّمت' : st === 'missing' ? 'اتسجلت ناقصة' : 'رجعت العربية');
    render();
  },
  eqAll(carId){
    const t = equipTrip(carId);
    if(!t) return toast('مفيش مشوار مسجل للعربية دي — سجّل مشوار الأول');
    if(!t.equip || !t.equip.length) return toast('المشوار ده مخرجش معاه أي معدات');
    t.equip.forEach(e => { e.st = 'delivered'; e.at = new Date().toISOString(); });
    save(); toast('كل المعدات اتسجلت مسلّمة'); render();
  },
  eqDoc(carId){
    const t = equipTrip(carId);
    if(!t) return toast('مفيش مشوار مسجل للعربية دي — سجّل مشوار الأول');
    const d = t.docRef;
    sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>إذن الصرف</h3>
      ${d ? `<div class="pick" style="margin-bottom:9px"><div class="ic">${I.file}</div><div style="flex:1"><div class="t1">${esc(d.doc_type || 'إذن')} ${esc(d.doc_no || '')}</div><div class="t2s">مربوط بمشوار ${shortD(t.date)}</div></div></div>`
      : `<div class="card"><div class="empty">المشوار ده مش مربوط بإذن صرف من مخزني</div></div>`}
      <div style="font-size:12px;color:var(--muted);font-weight:600;line-height:1.7">الإذن والأرقام بتيجي من مخزني لما الربط يتشغّل. اللي هنا متسجل من التطبيق نفسه.</div>`);
  },
  bookDel(id){
    confirmSheet('حذف طلب', 'الطلب هيتشال من القائمة.', () => {
      S.book = (S.book||[]).filter(x => x.id !== id); save(); toast('اتشال'); render();
    });
  },
  violFilter(k){ V.violFilter = k; render(); },
  violSet(k, v){
    if(!VI) return;
    VI[k] = v;
    if(k === 'carId'){
      const c = S.cars.find(x => x.id === v);
      VI.driverName = c ? drv(c.driverId).name : '';
    }
    render();
  },
  violPick(){
    if(!VI) return;
    sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>اختار العربية</h3>
      <div class="list-pick">${S.cars.map(c => `<div class="pick" onclick="A.violPickSet('${c.id}')"><div class="ic">${I.car}</div>
        <div style="flex:1"><div class="t1">${esc(c.name)} · ${esc(c.plate)}</div><div class="t2s">${esc(drv(c.driverId).name)}</div></div></div>`).join('')}</div>`);
  },
  violPickSet(id){ if(!VI) return; VI.carId = id; const c = S.cars.find(x => x.id === id); VI.driverName = c ? drv(c.driverId).name : ''; closeSheet(); render(); },
  violSave(){
    if(!VI) return toast('افتح الشاشة من جديد');
    const amount = Number(VI.amount);
    if(!(amount > 0)) return toast('اكتب مبلغ المخالفة');
    if(!VI.date) return toast('التاريخ مطلوب');
    const rec = {id:uid('v'), carId:VI.carId, date:VI.date, type:VI.type || 'تاني', amount,
      place:(VI.place||'').trim(), no:(VI.no||'').trim(), note:(VI.note||'').trim(), paid:false, paidOn:'', at:new Date().toISOString()};
    S.viol = S.viol || []; S.viol.push(rec);
    save(); VI = null; toast('اتسجلت المخالفة'); location.hash = '#/viol'; render();
  },
  violPay(id){
    if(!isMgr()) return toast('تعليم المخالفة مسددة من المدير بس');
    const v = (S.viol||[]).find(x => x.id === id); if(!v) return;
    confirmSheet('تأكيد السداد', `هنعلّم مخالفة «${v.type}» بمبلغ ${fmt(v.amount)} ج إنها اتسددت النهاردة.`, () => {
      v.paid = true; v.paidOn = dkey(); save(); toast('اتعلمت مسددة'); render();
    });
  },
  violDel(id){
    const v = (S.viol||[]).find(x => x.id === id); if(!v) return;
    confirmSheet('حذف مخالفة', `هتتشال مخالفة «${v.type}» بتاريخ ${shortD(v.date)}.`, () => {
      S.viol = S.viol.filter(x => x.id !== id); save(); toast('اتشالت'); render();
    });
  }
});
window.A = A;
/* خطاف اختبار (مش مستخدم في الواجهة): بيحقن صفوف جاية من السيرفر للتأكد من عرض الوقت */
window.__fleetInject = rows => { try { const m = FleetCloud.mapAll(rows); if(!m.settings) m.settings = S.settings; S = Object.assign({}, S, m); render(); } catch(e){ console.error(e); } };

/* ===== ربط مخزني (بيتفتح في نسخة GitHub) =====
   المعاينة دي: مفيش اتصال ومفيش مفاتيح.
   النسخة المربوطة: Supabase URL + publishable key + تسجيل دخول، وبعدها
   قراءة documents (vehicle_no و driver مش فاضيين، deleted_at فاضي)
   + اشتراك postgres_changes على جدول documents، والمشوار يتسجل في fleet_trips بـ doc_id.
   من غير أي كتابة على جداول مخزني.
================================================ */



/* ================= maps ================= */
let _leaf = null, _map = null;
function loadLeaflet(){
  if(window.L) return Promise.resolve(true);
  if(_leaf) return _leaf;
  _leaf = new Promise(res => {
    /* مكتبة الخرايط ملف واحد جنب التطبيق (leaflet.js)، وستايلها مدمج في styles.css */
    const sc = document.createElement('script');
    sc.src = 'leaflet.js?v=20261229e'; sc.async = true;
    let done = false;
    const fin = v => { if(!done){ done = true; res(v); } };
    sc.onload = () => fin(!!window.L);
    sc.onerror = () => fin(false);
    setTimeout(() => fin(!!window.L), 8000);
    document.head.appendChild(sc);
  });
  return _leaf;
}
/* ===== تحميل عند الحاجة: ملفات الخريطة والقارئ مش بتتحمّل مع فتح التطبيق ===== */
let _mass = null, _scan = null;
function loadMapAssets(){
  if(_mass) return _mass;
  const one = (src, ok) => new Promise(res => {
    if(ok()) return res(true);
    const sc = document.createElement('script');
    sc.src = src; sc.async = true;
    let done = false;
    const fin = v => { if(!done){ done = true; res(v); } };
    sc.onload = () => fin(ok());
    sc.onerror = () => fin(false);
    setTimeout(() => fin(ok()), 8000);
    document.head.appendChild(sc);
  });
  _mass = one('mapstyle.js', () => !!window.MAP_STYLE)
    .then(() => one('maplabels.js', () => !!window.MAP_LABELS));
  return _mass;
}
function loadScanner(){
  if(_scan) return _scan;
  _scan = new Promise(res => {
    if(window.jsQR) return res(true);
    const sc = document.createElement('script');
    sc.src = 'jsqr.min.js'; sc.async = true;
    let done = false;
    const fin = v => { if(!done){ done = true; res(v); } };
    sc.onload = () => fin(!!window.jsQR);
    sc.onerror = () => fin(false);
    setTimeout(() => fin(!!window.jsQR), 8000);
    document.head.appendChild(sc);
  });
  return _scan;
}

function pinsOf(){
  if(!S.pins) S.pins = {sb:null, sites:{}};
  if(!S.pins.sites) S.pins.sites = {};
  return S.pins;
}
function pinFor(key){ const p = pinsOf(); return key === 'sb' ? (p.sb || null) : (p.sites[key] || null); }
function setPin(key, ll){
  const p = pinsOf();
  if(key === 'sb') p.sb = ll; else p.sites[key] = ll;
  save();
}
function tripPinKey(t){
  if(t.siteId) return 's:' + t.siteId;
  const byName = S.sites.find(x => x.name === (t.siteName || siteNameOf(t)));
  return byName ? ('s:' + byName.id) : ('n:' + String(t.siteName || siteNameOf(t)).trim());
}
function pinTitle(key){
  if(key === 'sb') return SB_NAME;
  if(key.indexOf('s:') === 0){ const x = S.sites.find(y => y.id === key.slice(2)); return x ? x.name : 'الموقع'; }
  if(key.indexOf('z:') === 0){ const z = (S.zones||[]).find(y => y.id === key.slice(2)); return z ? z.name : 'المنطقة'; }
  return key.slice(2) || 'الموقع';
}
function distKm(a, b){
  const R = 6371, t = x => x * Math.PI / 180;
  const dLa = t(b.lat - a.lat), dLo = t(b.lng - a.lng);
  const h = Math.sin(dLa/2)**2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLo/2)**2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/* الخريطة الغامقة زي أوبر: أساس vector من OpenFreeMap (مجاني ومن غير مفتاح) عن طريق
   maplibre من CDN بنسخة مثبتة، ومفيش أي طبقة أسماء جوه البلاطات — الأسماء بتترسم هنا
   بالإنجليزي. لو الـCDN مش متاح بيفضل شغال على بلاطات Esri الداكنة (خطة بديلة). */
const MAP_MIN = 11;
const MAP_HOME = [30.0444, 31.2357];
const MAP_BASE = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const MAP_ATTR = '© OpenStreetMap contributors · OpenFreeMap';
const MAP_ATTR_ESRI = 'Tiles © Esri — © OpenStreetMap contributors';
const ML_VER = '4.7.1';
const ML_JS = 'https://cdn.jsdelivr.net/npm/maplibre-gl@' + ML_VER + '/dist/maplibre-gl.js';
const ML_CSS = 'https://cdn.jsdelivr.net/npm/maplibre-gl@' + ML_VER + '/dist/maplibre-gl.css';
let _ml = null;
function loadMaplibre(){
  if(window.maplibregl) return Promise.resolve(true);
  if(_ml) return _ml;
  _ml = new Promise(res => {
    let done = false;
    const fin = v => { if(!done){ done = true; res(v); } };
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = ML_CSS;
    document.head.appendChild(css);
    const sc = document.createElement('script');
    sc.src = ML_JS; sc.async = true;
    sc.onload = () => fin(!!window.maplibregl);
    sc.onerror = () => fin(false);
    setTimeout(() => fin(!!window.maplibregl), 8000);
    document.head.appendChild(sc);
  });
  return _ml;
}
function box(map){ return map.getContainer(); }
function mapTiles(map){
  const L = window.L;
  try{ map.attributionControl.setPrefix(false); }catch(e){}
  const el = box(map);
  /* بنفتح الخريطة فورًا ببلاطات Esri الداكنة، ولما الـvector تتحمل بنستبدلها. */
  el.classList.add('mapraster');
  const tile = L.tileLayer(MAP_BASE, {minZoom: MAP_MIN, maxZoom: 19, maxNativeZoom: 14, attribution: MAP_ATTR_ESRI}).addTo(map);
  mapLabels(map);
  loadMaplibre().then(ok => {
    if(!ok || !window.MAP_STYLE || !el.isConnected) return;
    try{
      if(el.querySelector('.gmap-layer')) return;
      const g = document.createElement('div');
      g.className = 'gmap-layer';
      el.insertBefore(g, el.firstChild);
      const c = map.getCenter();
      const gl = new maplibregl.Map({container: g, style: window.MAP_STYLE,
        center: [c.lng, c.lat], zoom: map.getZoom() - 1, interactive: false,
        attributionControl: false, preserveDrawingBuffer: true});
      window.__glm = gl;
      el.classList.add('has-gl');
      el.classList.remove('mapraster');
      try{ map.removeLayer(tile); }catch(e){}
      try{ map.attributionControl.removeAttribution(MAP_ATTR_ESRI); map.attributionControl.addAttribution(MAP_ATTR); }catch(e){}
      const sync = () => { try{
        const cc = map.getCenter();
        gl.jumpTo({center: [cc.lng, cc.lat], zoom: map.getZoom() - 1});
      }catch(e){} };
      map.on('move zoom moveend zoomend resize', sync);
      const rs = () => { try{ gl.resize(); }catch(e){} };
      setTimeout(rs, 250); setTimeout(rs, 900); setTimeout(rs, 1800);
    }catch(e){}
  });
}
/* ===== أسماء الخريطة: إنجليزي، خط رفيع، المقاطعات CAPS ومسافات بين الحروف ===== */
let routePts = [];
const LBL_ABBR = [[/\s+Street\b/g,' St'],[/\s+Road\b/g,' Rd'],[/\s+Avenue\b/g,' Ave'],
                  [/\s+Boulevard\b/g,' Blvd'],[/\s+Square\b/g,' Sq'],[/\s+Bridge\b/g,' Br']];
function lblAbbr(n){ let s = n; for(const [re,to] of LBL_ABBR) s = s.replace(re, to); return s; }
let _lblPrev = {};
function mapLabels(map){
  const boxEl = map.getContainer();
  boxEl.querySelectorAll('.maplbl-pane').forEach(n => n.remove());
  const pane = document.createElement('div');
  pane.className = 'maplbl-pane';
  boxEl.appendChild(pane);
  try{ map.on('unload', () => { try{ pane.remove(); }catch(e){} }); }catch(e){}
  const draw = () => {
    const W = boxEl.clientWidth, H = boxEl.clientHeight;
    if(!W || !H) return;
    pane.innerHTML = '';
    const rows = window.MAP_LABELS || [];
    if(!rows.length) return;
    const z = map.getZoom();
    const boxRect = boxEl.getBoundingClientRect();
    const obst = [];
    document.querySelectorAll('.mapscreen .map-top, .mapscreen .map-sheet, .mapscreen .pin-cross, .mapscreen .map-chips .mchip')
      .forEach(el => { const r = el.getBoundingClientRect(); if(r.width && r.height) obst.push([r.left, r.top, r.right, r.bottom]); });
    const seg = (routePts.length === 2) ? routePts.map(p => map.latLngToContainerPoint(p)) : null;
    const distSeg = (x, y) => {
      if(!seg) return 999;
      const A = seg[0], B = seg[1], vx = B.x - A.x, vy = B.y - A.y, wx = x - A.x, wy = y - A.y;
      const LL = vx * vx + vy * vy, t = LL ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / LL)) : 0;
      return Math.hypot(x - (A.x + t * vx), y - (A.y + t * vy));
    };
    const minCity = z < 12 ? [150, 46] : [130, 40];
    const minDist = z < 12 ? [150, 44] : [104, 32];
    const minSt = z >= 16 ? [104, 22] : [118, 26];
    const maxSt = z >= 16 ? 18 : (z >= 14 ? 10 : 0);
    const bounds = map.getBounds().pad(0.02);
    const placed = [];
    let stCount = 0;
    const fits = (x, y, dx, dy) => {
      for(const q of placed){ if(Math.abs(q[0] - x) < dx && Math.abs(q[1] - y) < dy) return false; }
      return true;
    };
    const blocked = (x, y) => {
      for(const o of obst){
        const ox = x + boxRect.left, oy = y + boxRect.top;
        if(ox > o[0] - 10 && ox < o[2] + 10 && oy > o[1] - 8 && oy < o[3] + 8) return true;
      }
      return false;
    };
    const add = (row, cls, dx, dy) => {
      if(!bounds.contains([row[0], row[1]])) return false;
      const p = map.latLngToContainerPoint([row[0], row[1]]);
      if(p.x < 22 || p.x > W - 22 || p.y < 16 || p.y > H - 14) return false;
      if(distSeg(p.x, p.y) < 22) return false;
      if(blocked(p.x, p.y)) return false;
      if(!fits(p.x, p.y, dx, dy)) return false;
      const d = document.createElement('div');
      d.className = 'maplbl ' + cls;
      d.textContent = (cls === 's') ? lblAbbr(row[2]) : row[2].toUpperCase();
      d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
      pane.appendChild(d);
      const r = d.getBoundingClientRect();
      const rel = { l: r.left - boxRect.left, t: r.top - boxRect.top, r: r.right - boxRect.left, b: r.bottom - boxRect.top };
      if(rel.l < 6 || rel.r > W - 6){ d.remove(); return false; }
      for(const o of obst){
        const ol = o[0] - boxRect.left, ot = o[1] - boxRect.top, orr = o[2] - boxRect.left, ob = o[3] - boxRect.top;
        if(rel.r > ol - 6 && rel.l < orr + 6 && rel.b > ot - 4 && rel.t < ob + 4){ d.remove(); return false; }
      }
      placed.push([p.x, p.y]);
      _lblPrev[row[2]] = 1;
      return true;
    };
    let total = 0;
    const _prev = _lblPrev; _lblPrev = {};
    const _order = rows.slice().sort((a, b) => (_prev[a[2]] ? 0 : 1) - (_prev[b[2]] ? 0 : 1));
    for(const row of _order){
      if(total >= 30) break;
      if(/^parcel\b/i.test(row[2])) continue;
      const k = row[3];
      if(k === 0){ if(add(row, 'c', minCity[0], minCity[1])) total++; }
      else if(k === 1){ if(add(row, 'd', minDist[0], minDist[1])) total++; }
      else { if(stCount < maxSt && add(row, 's', minSt[0], minSt[1])){ stCount++; total++; } }
    }
  };
  /* الرسم على moveend/zoomend بس، مع throttle — مش على كل move */
  let _pend = false, _t = null;
  const schedule = () => {
    if(_pend) return;
    _pend = true;
    requestAnimationFrame(() => { clearTimeout(_t); _t = setTimeout(() => { _pend = false; draw(); }, 110); });
  };
  /* أثناء السحب: الطبقة كلها بتتحرك مع الخريطة بترانسفورم — مفيش إعادة حساب */
  let _ancLL = null, _ancPt = null;
  const follow = () => {
    if(!_ancLL || !_ancPt) return;
    try{
      const p2 = map.latLngToContainerPoint(_ancLL);
      pane.style.transform = 'translate3d(' + Math.round(p2.x - _ancPt.x) + 'px,' + Math.round(p2.y - _ancPt.y) + 'px,0)';
    }catch(e){}
  };
  const settle = () => { pane.style.transform = ''; schedule(); };
  map.on('move', follow);
  map.on('moveend zoomend resize', settle);
  map.on('zoomstart', () => { pane.style.transform = ''; });
  const _draw0 = draw;
  map.on('moveend zoomend resize', () => { try{ _ancLL = map.getCenter(); _ancPt = map.latLngToContainerPoint(_ancLL); }catch(e){} });
  draw();
  try{ _ancLL = map.getCenter(); _ancPt = map.latLngToContainerPoint(_ancLL); }catch(e){}
}
function mapPinIcon(cls, glyph, cap){
  /* الدبوس 34×34 — مش هيشيل اسم زي «Sigma Base»، فبنحط رمز صغير جوه الدبوس
     والاسم في كبسولة واضحة تحته. */
  const w = cap ? 120 : 34;
  return window.L.divIcon({className:'', iconSize:[w, cap ? 60 : 34], iconAnchor:[w/2, 32],
    html:'<div class="mp-wrap"><div class="mp-pin ' + cls + '"><span>' + glyph + '</span></div>'
       + (cap ? '<div class="mp-cap">' + cap + '</div>' : '') + '</div>'});
}
function scrMap(tripId){
  const t = S.trips.find(x => x.id === tripId);
  const back = `<div class="map-top"><button class="mib" onclick="A.back()">${I.chev}</button><div class="mtitle"><b>خريطة المشوار</b><span>${SB_NAME} ← ${t ? esc(siteNameOf(t)) : '—'}</span></div></div>`;
  if(!t) return `<div class="mapscreen"><div id="fmap"></div>${back}<div class="map-sheet"><div class="grab"></div><div class="empty">المشوار مش موجود</div></div></div>`;
  const c = car(t.carId), d = drv(t.driverId);
  const cName = t.carId ? (c.name + ' · ' + c.plate) : (t.vehicleNo ? ('عربية ' + t.vehicleNo) : 'عربية مش متسجلة');
  const dName = t.driverId ? d.name : (t.driverName || 'سواق مش متسجل');
  const key = tripPinKey(t);
  const a = pinFor('sb'), b = pinFor(key);
  const ready = !!(a && b);
  const km = ready ? distKm(a, b) : null;
  const missingA = !a, missingB = !b;
  let warn = '';
  if(missingA && missingB) warn = 'مكان ' + SB_NAME + ' ومكان «' + esc(pinTitle(key)) + '» لسه مش متسجلين على الخريطة.';
  else if(missingA) warn = 'مكان ' + SB_NAME + ' لسه مش متسجل على الخريطة.';
  else if(missingB) warn = 'مكان «' + esc(pinTitle(key)) + '» لسه مش متسجل على الخريطة — حدده مرة واحدة وكل مشواره هيظهر بعد كده.';
  return `<div class="mapscreen">
    <div id="fmap"></div>
    ${back}
    ${ready ? `<div class="map-chips">
      <div class="mchip dest" onclick="A.tripSheet('${t.id}')"><div class="c-min"><b>${km.toFixed(1)}</b>كم</div><div class="c-txt">${esc(pinTitle(key))}</div><i class="c-chev">›</i></div>
      <div class="mchip orig"><div class="c-txt">${SB_NAME}</div></div>
    </div>` : ''}
    <div class="map-sheet">
      <div class="grab"></div>
      <div class="ot-row">
        <div class="av" style="background:var(--teal-soft);color:var(--teal-ink)">${I.car}</div>
        <div class="ot-main"><div class="ot-nm">${esc(cName)}</div><div class="ot-sub">${esc(dName)} · خروج ${t12(t.start)}${t.date !== dkey() ? ' · ' + shortDate(t.date) : ''}</div></div>
        ${statusChip(t.status)}
      </div>
      <div class="route-row">
        <div><i class="dot navy"></i><span>من</span><b>${SB_NAME}</b></div>
        <div class="rline"></div>
        <div><i class="dot teal"></i><span>إلى</span><b>${esc(pinTitle(key))}</b></div>
      </div>
      ${ready
        ? `<div class="map-meta"><div><b>${km.toFixed(1)} كم</b><span>مسافة مباشرة</span></div><div><b>${t12(t.start)}</b><span>وقت الانطلاق</span></div></div>`
        : `<div class="map-warn">${warn}</div>
           <button class="btn primary" style="margin-top:10px" onclick="A.pinForm('${encodeURIComponent(missingA ? 'sb' : key)}')">حدد مكان ${missingA ? SB_NAME : esc(pinTitle(key))}</button>`}
      <button class="btn ghost" style="margin-top:9px" onclick="A.tripSheet('${t.id}')">تفاصيل المشوار</button>
    </div>
  </div>`;
}
function scrPin(key){
  const title = pinTitle(key);
  return `<div class="mapscreen">
    <div id="fmap"></div>
    <div class="map-top"><button class="mib" onclick="A.back()">${I.chev}</button><div class="mtitle"><b>مكان «${esc(title)}»</b><span>حرّك الخريطة والعلامة في النص</span></div></div>
    <div class="pin-cross"><div class="head">${I.pin}</div><div class="sh"></div></div>
    <div class="map-sheet">
      <div class="grab"></div>
      <h3 style="font-size:16px">حدد مكان «${esc(title)}» على الخريطة</h3>
      <div class="hint" style="margin-top:6px;line-height:1.8">حرّك الخريطة لحد ما العلامة تبقى على المكان بالظبط، وبعدها اضغط «تأكيد المكان». النقطة بتتحفظ مرة واحدة وبتتستخدم بعدها في كل مشوار.</div>
      <button class="btn ghost" id="gpsBtn" style="margin-top:12px" onclick="A.useMyLocation('${encodeURIComponent(key)}')">استخدم مكاني الحالي</button>
      <div class="gps-msg" id="gpsMsg" style="display:none"></div>
      <button class="btn primary" style="margin-top:12px" onclick="A.savePin('${encodeURIComponent(key)}')">تأكيد المكان</button>
      <button class="btn ghost" style="margin-top:9px" onclick="A.back()">إلغاء</button>
    </div>
  </div>`;
}
let mapSeq = 0, activeMap = null, myDot = null, mapRefit = null, pinFix = null;
/* نقطة العلامة في النص (وسط الدايرة) بإحداثيات الخريطة — التحديد والحفظ الاتنين بيقيسوا عليها */
function crossPoint(map){
  const box = map.getContainer().getBoundingClientRect();
  const head = document.querySelector('.mapscreen .pin-cross .head');
  if(!head) return {x: box.width/2, y: box.height/2};
  const h = head.getBoundingClientRect();
  return {x: h.left + h.width/2 - box.left, y: h.top + h.height/2 - box.top};
}
/* بيوسّط الخريطة بحيث نقطة اللوكيشن تيجي بالظبط تحت رأس الدبوس (مش وسط الشاشة) */
function centerOnFix(map, lat, lng, zoom){
  const size = map.getSize(), t = crossPoint(map);
  const p = map.project([lat, lng], zoom);
  const c = map.unproject(p.subtract([t.x, t.y]).add([size.x/2, size.y/2]), zoom);
  map.setView(c, zoom, {animate:false});
  return c;
}
function killMap(){
  mapSeq++;
  if(activeMap){ try{ activeMap.remove(); }catch(e){} activeMap = null; }
  myDot = null; mapRefit = null; pinFix = null; routePts = [];
}
/* ============ الشيت اللي بيتسحب (الخريطة الكاملة) ============ */
let sheetDrag = null, attrResizeHooked = false, attrRO = null;
/* سطر حقوق الخريطة بيقعد فوق الشيت بالظبط — بيتحدّث مع السحب والطي */
function syncAttrPos(){
  const sheet = document.querySelector('.mapscreen .map-sheet');
  const screen = document.querySelector('.mapscreen');
  if(!sheet || !screen) return;
  const top = sheet.getBoundingClientRect().top;
  screen.style.setProperty('--attr-b', Math.max(6, Math.round(window.innerHeight - top + 6)) + 'px');
}
if(!attrResizeHooked){
  attrResizeHooked = true;
  window.addEventListener('resize', () => { if(document.querySelector('.mapscreen')) syncAttrPos(); });
}
function bindMapSheet(){
  const el = document.querySelector('.mapscreen .map-sheet');
  if(!el) return;
  const grab = el.querySelector('.grab');
  if(!grab) return;
  const measure = () => {
    /* في الوضع المطوي بنسيب الهاندل + أول سطر/صف كامل بس، ومفيش أي نص مقطوع */
    const kids = Array.prototype.filter.call(el.children, k => k.offsetHeight > 0);
    const first = kids[1] || kids[0];
    /* نفس الهامش السفلي بتاع الشيت المفتوح (16 + منطقة النظام) عشان السطر ميقعش تحت شريط الموبايل */
    const sabRaw = getComputedStyle(el).getPropertyValue('--sab').trim();
    const sab = parseFloat(sabRaw) || 0;
    const visible = first ? Math.min(el.offsetHeight, first.offsetTop + first.offsetHeight + 16 + sab) : 70 + sab;
    el.style.setProperty('--mc', Math.max(0, el.offsetHeight - visible) + 'px');
    syncAttrPos();
  };
  measure();
  setTimeout(measure, 120);
  /* لو الشيت طول أو قصر (رسالة اللوكيشن مثلاً) سطر الحقوق يتحرك معاه */
  if(window.ResizeObserver){
    if(attrRO){ try { attrRO.disconnect(); } catch(e){} }
    attrRO = new ResizeObserver(() => syncAttrPos());
    attrRO.observe(el);
  }
  const apply = () => {
    el.classList.toggle('collapsed', sheetDrag.collapsed);
    el.style.transform = '';
    el.parentElement.classList.remove('dragging-sheet');
    syncAttrPos();
    setTimeout(() => { if(activeMap) activeMap.invalidateSize({pan:false}); if(mapRefit) mapRefit(); }, 300);
  };
  const down = e => {
    if(sheetDrag) return;
    sheetDrag = {y0: e.clientY, dy: 0, collapsed: el.classList.contains('collapsed'), moved: false};
    el.classList.add('dragging');
    el.parentElement.classList.add('dragging-sheet');
    grab.setPointerCapture && grab.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if(!sheetDrag) return;
    let dy = e.clientY - sheetDrag.y0;
    const maxDown = parseFloat(getComputedStyle(el).getPropertyValue('--mc')) || 0;
    if(sheetDrag.collapsed) dy = Math.min(0, Math.max(-maxDown, dy - maxDown)) + maxDown;
    dy = Math.max(0, Math.min(maxDown, dy));
    if(Math.abs(e.clientY - sheetDrag.y0) > 4) sheetDrag.moved = true;
    sheetDrag.dy = dy;
    el.style.transform = 'translateY(' + dy + 'px)';
    syncAttrPos();
  };
  const up = e => {
    if(!sheetDrag) return;
    const d = sheetDrag; sheetDrag = null;
    el.classList.remove('dragging');
    const maxDown = parseFloat(getComputedStyle(el).getPropertyValue('--mc')) || 0;
    if(!d.moved){ d.collapsed = !d.collapsed; }
    else if(d.collapsed){ d.collapsed = (d.dy > maxDown - 70); }
    else { d.collapsed = (d.dy > 70); }
    sheetDrag = d; apply(); sheetDrag = null;
  };
  grab.addEventListener('pointerdown', down);
  grab.addEventListener('pointermove', move);
  grab.addEventListener('pointerup', up);
  grab.addEventListener('pointercancel', up);
  el.addEventListener('transitionend', () => { syncAttrPos(); if(activeMap) activeMap.invalidateSize({pan:false}); if(mapRefit) mapRefit(); });
}
function drawTripMap(tripId){
  const t = S.trips.find(x => x.id === tripId);
  const el = document.getElementById('fmap');
  if(!t || !el) return;
  killMap();
  const seq = mapSeq;
  loadLeaflet().then(ok => loadMaplibre().then(() => ok)).then(ok => loadMapAssets().then(() => ok)).then(ok => {
    if(seq !== mapSeq || !document.body.contains(el)) return;
    if(!ok){ el.innerHTML = '<div class="map-null">الخريطة مش محمّلة — اتأكد من النت</div>'; return; }
    const L = window.L;
    const key = tripPinKey(t), a = pinFor('sb'), b = pinFor(key);
    const map = L.map(el, {zoomControl:false, zoomAnimation:false, fadeAnimation:false, attributionControl:true, minZoom: MAP_MIN}).setView(MAP_HOME, 13);
    activeMap = map; mapTiles(map);
    const pts = [];
    if(a){ L.marker([a.lat, a.lng], {icon: mapPinIcon('navy','<i class="ring"></i>', SB_NAME)}).addTo(map); pts.push([a.lat,a.lng]); }
    if(b){ L.marker([b.lat, b.lng], {icon: mapPinIcon('teal', '<i class="dotw"></i>')}).addTo(map); pts.push([b.lat,b.lng]); }
    if(pts.length === 2){
      routePts = pts;
      L.polyline(pts, {color:'#FFFFFF', weight:7, opacity:1, lineCap:'round', lineJoin:'round'}).addTo(map);
    }
    const fit = () => {
      if(seq !== mapSeq || !activeMap) return;
      const sheet = document.querySelector('.mapscreen .map-sheet');
      const padB = (sheet && sheet.classList.contains('collapsed')) ? 120 : 330;
      if(pts.length === 2){
        activeMap.fitBounds(pts, {paddingTopLeft:[45,130], paddingBottomRight:[45,padB], maxZoom:15, animate:false});
      }
    };
    mapRefit = fit;
    const settle = () => {
      if(seq !== mapSeq) return;
      map.invalidateSize({pan:false});
      if(pts.length === 2){
        map.fitBounds(pts, {paddingTopLeft:[45,130], paddingBottomRight:[45,330], maxZoom:15, animate:false});
      } else if(pts.length === 1){
        map.setView(pts[0], 13);
      } else {
        map.setView(MAP_HOME, 13);
      }
    };
    setTimeout(settle, 260);
    setTimeout(settle, 760);
  });
}
function drawPinMap(key){
  const el = document.getElementById('fmap');
  if(!el) return;
  killMap();
  const seq = mapSeq;
  loadLeaflet().then(ok => loadMaplibre().then(() => ok)).then(ok => loadMapAssets().then(() => ok)).then(ok => {
    if(seq !== mapSeq || !document.body.contains(el)) return;
    if(!ok){ el.innerHTML = '<div class="map-null">الخريطة مش محمّلة — اتأكد من النت</div>'; return; }
    const L = window.L;
    const cur = pinFor(key);
    const start = cur ? [cur.lat, cur.lng] : MAP_HOME;
    const map = L.map(el, {zoomControl:false, zoomAnimation:false, fadeAnimation:false, minZoom: MAP_MIN}).setView(start, cur ? 15 : 13);
    activeMap = map;
    mapTiles(map);
    const settlePin = () => {
      if(seq !== mapSeq) return;
      map.invalidateSize({pan:false});
      if(pinFix) centerOnFix(map, pinFix.lat, pinFix.lng, 17);
      else map.setView(start, cur ? 15 : 13, {animate:false});
    };
    setTimeout(settlePin, 260);
    setTimeout(settlePin, 760);
  });
}

/* ================= self test (?selftest=1) ================= */
function selfTest(){
  try { localStorage.removeItem(KEY); } catch(e){}
  S = demoData();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){}
  const out = [];
  const t = (name, fn) => { try { const r = fn(); out.push((r === true ? 'OK   ' : 'FAIL ') + name + (r === true ? '' : ' :: ' + r)); } catch(e){ out.push('ERR  ' + name + ' :: ' + e.message); } };
  t('routes render', () => { ['#/home','#/trips','#/cars','#/car/c1','#/new','#/track','#/overtime','#/me','#/reports'].forEach(h => { location.hash = h; render(); if(!document.querySelector('#app').innerHTML.length) throw new Error('empty ' + h); }); return true; });
  t('cars seeded = 6', () => S.cars.length === 6 || S.cars.length);
  t('add car', () => { const n = S.cars.length; carForm(); document.querySelector('#f_name').value = 'تست عربية'; document.querySelector('#f_plate').value = 'ت س ت 0001'; document.querySelector('#f_drv').value = 'سواق تست'; document.querySelector('#f_phone').value = '0100'; A.saveCar(''); return S.cars.length === n+1 || S.cars.length; });
  t('new car has driver', () => { const c = S.cars[S.cars.length-1]; const d = S.drivers.find(x => x.id === c.driverId); return d && d.name === 'سواق تست' || (d && d.name); });
  t('edit car status', () => { const c = S.cars[S.cars.length-1]; A.setCar(c.id, 'status', 'صيانة'); return S.cars[S.cars.length-1].status === 'صيانة' || S.cars[S.cars.length-1].status; });
  t('delete car', () => { const c = S.cars[S.cars.length-1]; const n = S.cars.length; A.delCar(c.id); A.doConfirm(); return S.cars.length === n-1 || S.cars.length; });
  t('create trip', () => { const n = S.trips.length; location.hash = '#/new'; render(); F.siteId = 's3'; F.equip = [{n:'صمام بوابة', q:2}]; F.start = '11:30'; A.saveTrip(); return S.trips.length === n+1 || S.trips.length; });
  t('trip sets car live', () => { const tr = S.trips[S.trips.length-1]; const c = car(tr.carId); return (c.status === 'شغالة' && c.site === site(tr.siteId).name) || c.status + '/' + c.site; });
  t('trip status done', () => { const tr = S.trips[S.trips.length-1]; A.tripStatus(tr.id, 'خلص'); const x = S.trips.find(y => y.id === tr.id); return (x.status === 'خلص' && !!x.end) || x.status; });
  t('overtime calc', () => { const o = {driverId:'d1', date:dkey(), exit:'23:30', manual:null}; return otHours(o) === 2.5 || otHours(o); });
  t('overtime manual', () => { const o = {driverId:'d1', date:dkey(), exit:'23:30', manual:4}; return otHours(o) === 4 || otHours(o); });
  t('add overtime', () => { const n = S.overtime.length; otForm(); document.querySelector('#f_exit').value = '00:00'; A.saveOt(''); return S.overtime.length === n+1 || S.overtime.length; });
  t('reports numbers', () => { location.hash = '#/reports'; render(); const html = document.querySelector('#app').innerHTML; return html.indexOf('مشاوير اليوم على الساعات') > 0 || 'no chart'; });
  t('persist roundtrip', () => { const raw = localStorage.getItem(KEY); return (raw && JSON.parse(raw).cars.length === S.cars.length) || 'no storage'; });
  t('reload keeps data', () => { const n = S.cars.length; const back = load(); return back.cars.length === n || back.cars.length; });
  t('sites add', () => { const n = S.sites.length; siteForm(); document.querySelector('#f_site').value = 'موقع تست'; A.addSite(); return S.sites.length === n+1 || S.sites.length; });
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = out.join('\n');
  document.body.appendChild(pre);
  document.title = out.filter(l => l.indexOf('OK') !== 0).length + ' failures';
}
if(location.search.indexOf('selftest') >= 0){ setTimeout(selfTest, 60); }

/* ================= cloud state ================= */
const CLOUD = {mode:'connecting', reason:'starting', email:'', role:'manager'};
/* الصلاحيات: المدير بس يوافق على حجز، ويعلّم مخالفة مدفوعة، ويغيّر مبلغ أو تكلفة أو سعر.
   لو الدور مش معروف (عمود role لسه ما اتعملش، أو الحساب مالوش صف) بنعتبره مدير، فمفيش شغل بيقف. */
function isMgr(){ return !(CLOUD.role === 'member' || CLOUD.role === 'driver'); }
let CLOUD_MSG = 'بنتصل بالسيرفر…';
function cloudMsg(reason){
  return ({'no-config':'مفيش إعدادات سيرفر', 'no-lib':'مكتبة الاتصال مش محمّلة', 'no-session':'مش مسجّل دخول',
    'no-tables':'الجداول لسه مش متعملة', 'not-member':'الحساب مش مضاف كعضو', 'denied':'الصلاحيات مش مظبوطة',
    'read-failed':'مش قادر يقرأ من السيرفر', 'connect-failed':'مش قادر يوصل للسيرفر'}[reason]) || 'البيانات على الموبايل';
}
/* ===== دمج بيانات السيرفر مع اللي على الموبايل — مش استبدال =====
   أي عنصر محلي لسه ما اتأكدش إنه وصل للسيرفر بيفضل ظاهر.
   الفراغ أو النقص في رد السيرفر مش حقيقة. */
const REMOTE_KEYS = {cars:'fleet_cars', drivers:'fleet_drivers', sites:'fleet_sites', trips:'fleet_trips',
  overtime:'fleet_overtime', maint:'fleet_maintenance', fuel:'fleet_fuel', docs:'fleet_documents',
  handover:'fleet_handovers', viol:'fleet_violations', book:'fleet_bookings'};
function applyRemote(data){
  if(!data) return;
  const out = Object.assign({}, S);
  Object.keys(REMOTE_KEYS).forEach(k => {
    const t = REMOTE_KEYS[k];
    if(!Array.isArray(data[k])) return;
    const remote = data[k];
    const local = Array.isArray(S[k]) ? S[k] : [];
    const rIds = {};
    remote.forEach(x => { if(x && x.id) rIds[x.id] = 1; });
    /* الفراغ مش حقيقة: رد سيرفر فاضي والموبايل فيه بيانات = بنسيب اللي على الموبايل */
    if(!remote.length && local.length){ out[k] = local; return; }
    let keep = [];
    try{ keep = local.filter(x => x && x.id && !rIds[x.id] && !FleetCloud.confirmed(t, x.id)); }catch(e){ keep = []; }
    out[k] = keep.length ? remote.concat(keep) : remote;
  });
  Object.keys(data).forEach(k => { if(!REMOTE_KEYS[k]) out[k] = data[k]; });
  S = out;
}
function pendingOnPhone(){ try{ return FleetCloud.pendingRows(S) || 0; }catch(e){ return 0; } }
/* شريط ثابت بيقول الحقيقة: إيه اللي على السيرفر وإيه اللي على الموبايل بس */
function statusStrip(){
  try{
    if(parseHash().name === 'login') return '';
    /* لسه بنتصل أول مرة؟ مفيش حكم لسه — الشريط بيظهر بس بعد ما المحاولة تخلص وتفشل */
    if(CLOUD.mode === 'connecting') return '';
    const p = pendingOnPhone();
    /* المؤشر معناه حاجة واحدة بس: فيه سيرفر متصل وعنصر لسه ما وصلوش. من غير اتصال مفيش «مستني» */
    if(p && CLOUD.mode === 'cloud') return `<div class="note" style="margin:10px 0 0;cursor:pointer" onclick="A.retryPush()">${I.cloud}`
      + `<span><b>${p} حاجة على الموبايل بس</b> — لسه ما اتأكدتش على السيرفر. اضغط للمحاولة تاني.</span></div>`;
    let was = '';
    try{ was = localStorage.getItem('fleet.wasCloud') || ''; }catch(e){}
    if(was && CLOUD.mode !== 'cloud') return `<div class="note" style="margin:10px 0 0;cursor:pointer" onclick="A.go('#/me')">${I.cloud}`
      + `<span><b>مش متصل بالسيرفر</b> — كل اللي على الموبايل موجود، بس مش بيتزامن. ادخل من «حسابي».</span></div>`;
  }catch(e){}
  return '';
}
async function bootCloud(){
  /* الحالة «بنتصل» بتفضل لحد ما init يخلص. أي فشل حقيقي بعد كده بيحوّلها local،
     وساعتها بس الشريط بيقول «مش متصل». مؤقت أمان ٣٠ ثانية عشان ما نعلقش في «بنتصل» للأبد. */
  CLOUD.mode = 'connecting'; CLOUD.reason = 'starting'; CLOUD_MSG = 'بنتصل بالسيرفر…';
  const guard = setTimeout(() => {
    if(CLOUD.mode === 'connecting'){
      CLOUD.mode = 'local'; CLOUD.reason = 'connect-failed'; CLOUD_MSG = cloudMsg('connect-failed');
      try{ render(); }catch(e){}
    }
  }, 30000);
  if(!window.FleetCloud){
    clearTimeout(guard);
    CLOUD.mode = 'local'; CLOUD.reason = 'no-lib'; CLOUD_MSG = cloudMsg('no-lib');
    try{ render(); }catch(e){}
    return;
  }
  let r = null;
  try { r = await FleetCloud.init(); } catch(e){ r = {mode:'local', reason:'connect-failed'}; }
  clearTimeout(guard);
  CLOUD.mode = r.mode || 'local'; CLOUD.reason = r.reason || ''; CLOUD.email = (r.user && r.user.email) || ''; CLOUD.role = r.role || 'manager';
  CLOUD_MSG = CLOUD.mode === 'cloud' ? 'متصل بالسيرفر' : cloudMsg(CLOUD.reason);
  if(CLOUD.mode === 'cloud'){
    try{ localStorage.removeItem(LOGOUT_KEY); localStorage.setItem('fleet.wasCloud','1'); }catch(e){}
    if(parseHash().name === 'login'){ location.hash = '#/home'; return; }
  }
  if(CLOUD.mode === 'cloud' && r.data){
    applyRemote(r.data);
    if(!S.settings) S.settings = load().settings;
  }
  if(CLOUD.mode === 'cloud'){
    try{ const p = pendingOnPhone(); if(p) FleetCloud.pushNow(S); }catch(e){}
  }
  FleetCloud.onRemote = data => { applyRemote(data); render(); };
  FleetCloud.onPhotos = () => { save(); render(); };
  FleetCloud.onPushOk = () => { try{ render(); }catch(e){} };
  FleetCloud.onPushFail = (t, msg) => {
    const n = pendingOnPhone();
    toast('الرفع للسيرفر فشل — البيانات محفوظة على الموبايل' + (n ? ' (' + n + ' عنصر مستني)' : ''));
  };
  if(CLOUD.mode === 'cloud') FleetCloud.uploadPhotos(S);
  window.addEventListener('online', () => { if(CLOUD.mode === 'cloud') FleetCloud.uploadPhotos(S); });
  render();
}
function cloudSheet(){
  const on = CLOUD.mode === 'cloud';
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>الاتصال بالسيرفر</h3>
    <div class="pick" style="margin-bottom:12px"><div class="ic">${I.wifi}</div>
      <div style="flex:1"><div class="t1">${on ? 'متصل' : 'مش متصل'}</div><div class="t2s">${esc(on ? (CLOUD.email || '') : CLOUD_MSG)}</div></div></div>
    <div class="note" style="margin-bottom:12px">${I.cloud}<span>${pendingOnPhone() ? ('<b>' + pendingOnPhone() + ' حاجة على الموبايل بس</b> — مستنية الرفع') : '<b>كل حاجة متأكدة على السيرفر</b>'}</span></div>
    ${on ? `<button class="btn ghost" onclick="A.cloudOut()">تسجيل خروج من السيرفر</button>`
      : `<div class="field"><label>الإيميل</label><input id="c_email" type="email" inputmode="email" placeholder="name@example.com" style="direction:ltr;text-align:left"></div>
         <div class="field"><label>الباسورد</label><input id="c_pass" type="password" style="direction:ltr;text-align:left"></div>
         <button class="btn primary" id="c_go" onclick="A.cloudIn()">${I.check} تسجيل الدخول</button>
         <div id="c_err" style="display:none;margin-top:10px;font-size:12.5px;font-weight:800;line-height:1.7;color:#C0392B;background:#FDECEA;border-radius:12px;padding:10px 12px"></div>
         <div class="hint" style="font-size:11.5px;color:var(--muted2);font-weight:600;margin-top:10px">${esc(CLOUD_MSG)} — لحد ما تدخل، التطبيق شغال على بيانات الموبايل.</div>`}`);
}


/* ================= v2 · صيانة العربية ================= */
const MKINDS = ['زيت','كاوتش','فحص','فرامل','تكييف','تاني'];
const mCls = k => k === 'زيت' ? 'maint' : k === 'كاوتش' ? 'garage' : k === 'فرامل' ? 'warn' : 'done';
function maintOf(carId){ return (S.maint||[]).filter(m => m.carId === carId).sort((a,b) => (a.doneOn < b.doneOn ? 1 : a.doneOn > b.doneOn ? -1 : 0)); }
function maintNext(carId){
  const list = maintOf(carId);
  const withNext = list.filter(m => m.nextKm || m.nextOn)[0];
  if(!withNext) return null;
  const base = withNext.odo || 0;
  const remainKm = withNext.nextKm ? Math.max(0, withNext.nextKm - base) : null;
  const span = withNext.nextKm ? Math.max(1, withNext.nextKm - base) : null;
  return {rec: withNext, remainKm, span, on: withNext.nextOn || null};
}
function shortD(d){ return d ? shortDate(d) : '—'; }
function scrMaint(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  if(!c) return `<div class="card"><div class="empty">العربية مش موجودة</div></div>`;
  const list = maintOf(c.id);
  const kind = V.maintKind || 'الكل';
  const shown = kind === 'الكل' ? list : list.filter(m => m.kind === kind);
  const year = (dkey() || '').slice(0,4);
  const yearCost = list.filter(m => String(m.doneOn||'').slice(0,4) === year).reduce((a,m) => a + (Number(m.cost)||0), 0);
  const nxt = maintNext(c.id);
  const odo = list[0] && list[0].odo ? Number(list[0].odo) : null;
  let hero;
  if(nxt){
    const remain = nxt.remainKm != null ? nxt.remainKm : null;
    const pct = (nxt.span && remain != null) ? Math.max(2, Math.min(100, Math.round((1 - remain/nxt.span) * 100))) : 60;
    hero = `<div class="hero">
      <div class="hero-top"><span class="hero-chip" style="background:rgba(224,169,60,.22);color:#F3CE8B">الصيانة الجاية</span><span class="hero-lbl">آخر صيانة ${shortD(nxt.rec.doneOn)}</span></div>
      <div class="hero-num"><b>${remain != null ? fmt(remain) : shortD(nxt.on)}</b><span>${remain != null ? 'كم' : ''}</span><em>${remain != null ? 'باقية' : 'الميعاد'}</em></div>
      <div class="bar"><i style="width:${pct >= 6 ? pct : 0}%"></i></div>
      <div class="hero-foot"><span>${odo != null ? 'العداد ' + fmt(odo) + ' كم' : 'العداد —'}</span><span>${nxt.on ? 'متوقعة ' + shortD(nxt.on) : (nxt.rec.nextKm ? 'عند ' + fmt(nxt.rec.nextKm) + ' كم' : '')}</span></div>
    </div>`;
  } else {
    hero = `<div class="card" style="background:linear-gradient(155deg,#1B3A5B 0%,#122842 55%,#0E2237 100%);box-shadow:0 14px 30px rgba(14,34,55,.22)">
      <div style="color:#fff"><div style="font-size:13px;color:#C7D5E4;font-weight:700">الصيانة الجاية</div>
      <div style="font-size:16px;font-weight:800;margin-top:6px">${list.length ? 'مفيش ميعاد محدد للصيانة الجاية' : 'مفيش صيانة مسجلة للعربية دي'}</div>
      <div style="font-size:12px;color:#9FB4C9;font-weight:600;margin-top:6px">سجّل صيانة وحدد الميعاد الجاي، وهنعرضه هنا.</div></div></div>`;
  }
  return `
  <div class="hdr"><div><h1>سجل الصيانة</h1><div class="sub">${esc(c.name)} · ${esc(c.plate)} · ${list.length} صيانات</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.go('#/maint/${c.id}/new')">${I.plus}</button><a class="icon-btn" href="#/car/${c.id}">${I.back}</a></div></div>
  ${hero}
  <div class="stats" style="grid-template-columns:1fr 1fr 1fr">
    <div class="stat"><div class="lbl">تكلفة السنة</div><div class="val">${fmt(yearCost)}<small>ج</small></div></div>
    <div class="stat"><div class="lbl">صيانات</div><div class="val">${list.length}</div></div>
    <div class="stat teal"><div class="lbl">كل</div><div class="val">${avgKm(list)}<small>كم</small></div></div>
  </div>
  <div class="chips">${['الكل'].concat(MKINDS).map(k => `<button class="chip ${k===kind?'on':''}" onclick="A.maintKind('${k}')">${esc(k)}</button>`).join('')}</div>
  ${shown.length ? `<div class="tl">${shown.map(m => `<div class="tl-row"><div class="tl-dot ${m.doneOn === list[0].doneOn ? 'live' : 'done'}"></div>
    <div class="card" style="padding:12px 13px">
      <div class="split"><div style="display:flex;align-items:center;gap:7px;min-width:0;flex:1"><span class="st ${mCls(m.kind)}">${esc(m.kind)}</span><b style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.title || m.kind)}</b></div><span class="money">${m.cost ? fmt(m.cost) + ' ج' : ''}</span></div>
      <div style="font-size:11.5px;color:var(--muted);font-weight:600;margin-top:5px">${shortD(m.doneOn)}${m.odo ? ' · ' + fmt(m.odo) + ' كم' : ''}${m.workshop ? ' · ' + esc(m.workshop) : ''}</div>
      ${m.notes ? `<div style="font-size:11.5px;color:var(--muted2);font-weight:600;margin-top:4px;line-height:1.6">${esc(m.notes)}</div>` : ''}
      <div class="split" style="margin-top:8px"><span class="mini">${m.nextKm ? 'الجاية عند ' + fmt(m.nextKm) + ' كم' : (m.nextOn ? 'الجاية ' + shortD(m.nextOn) : '')}</span><button class="del-link" onclick="A.maintDel('${m.id}')">حذف</button></div>
    </div></div>`).join('')}</div>`
  : `<div class="card"><div class="empty">${list.length ? 'مفيش صيانات بالنوع ده' : 'مفيش صيانة مسجلة للعربية دي'}</div></div>`}
  <button class="btn primary" style="margin-bottom:14px" onclick="A.go('#/maint/${c.id}/new')">${I.plus} سجّل صيانة</button>`;
}
function avgKm(list){
  const withOdo = list.filter(m => Number(m.odo) > 0);
  if(withOdo.length < 2) return '—';
  let sum = 0, n = 0;
  for(let i = 1; i < withOdo.length; i++){ const d = Number(withOdo[i-1].odo) - Number(withOdo[i].odo); if(d > 0){ sum += d; n++; } }
  return n ? fmt(Math.round(sum/n)) : '—';
}
function initM(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  const last = lastMaintOdo(c.id);
  M = {carId: c.id, kind: 'زيت', title: '', doneOn: dkey(), odo: last ? String(last) : '', cost: '', workshop: '', notes: '', nextKm: '', nextOn: '', invoice: ''};
}
function lastMaintOdo(carId){ const l = maintOf(carId).filter(m => Number(m.odo) > 0)[0]; return l ? Number(l.odo) : null; }
function scrMaintForm(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  if(!c) return `<div class="card"><div class="empty">العربية مش موجودة</div></div>`;
  if(!M || M.carId !== c.id) initM(c.id);
  return `
  <div class="hdr"><div><h1>تسجيل صيانة</h1><div class="sub">${esc(c.name)} · ${esc(c.plate)}</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/maint/${c.id}">${I.back}</a></div></div>
  <div class="card">
    <div class="field"><label>نوع الصيانة</label>
      <div class="eq-chips">${MKINDS.map(k => `<span class="eq" style="${M.kind===k?'background:var(--ink);color:#fff':''}" onclick="A.maintSet('kind','${k}')">${esc(k)}</span>`).join('')}</div>
    </div>
    <div class="field"><label>البيان</label><input value="${esc(M.title)}" placeholder="زيت موتور + فلتر" onchange="A.maintSet('title',this.value)"></div>
    <div class="two">
      <div class="field"><label>التاريخ</label><input type="date" value="${M.doneOn}" onchange="A.maintSet('doneOn',this.value)"></div>
      <div class="field"><label>قراءة العداد</label><input type="number" inputmode="numeric" value="${M.odo}" placeholder="كم" onchange="A.maintSet('odo',this.value)"></div>
    </div>
    <div class="two">
      <div class="field"><label>التكلفة</label><input type="number" inputmode="decimal" value="${M.cost}" placeholder="ج" ${isMgr()?'':'readonly'} onchange="A.maintSet('cost',this.value)">${isMgr()?'':'<div class="mini" style="color:var(--muted);font-size:11px;margin-top:4px">التكلفة بتتسجل من المدير</div>'}</div>
      <div class="field"><label>الورشة</label><input value="${esc(M.workshop)}" placeholder="ورشة النور" onchange="A.maintSet('workshop',this.value)"></div>
    </div>
    <div class="field" style="margin-bottom:0"><label>الملاحظات</label><textarea placeholder="الزيت والفلتر، وأي حاجة محتاجة متابعة" onchange="A.maintSet('notes',this.value)">${esc(M.notes)}</textarea></div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14px">الصيانة الجاية</b><span class="mini">اختياري</span></div>
    <div class="two">
      <div class="field" style="margin-bottom:0"><label>بعد كم</label><input type="number" inputmode="numeric" value="${M.nextKm}" placeholder="5000" onchange="A.maintSet('nextKm',this.value)"></div>
      <div class="field" style="margin-bottom:0"><label>أو تاريخ</label><input type="date" value="${M.nextOn}" onchange="A.maintSet('nextOn',this.value)"></div>
    </div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:9px"><b style="font-size:14px">صورة الفاتورة</b><span class="mini">اختياري</span></div>
    <div class="tile">
      <button class="ph" onclick="document.getElementById('f_inv').click()">${I.file}<span>${M.invoice ? 'صورة محفوظة — غيّرها' : 'صوّر الفاتورة'}</span></button>
      <div class="ph ${M.invoice ? 'on' : ''}" style="border:0;background:#F4F7FB">${M.invoice ? `<img src="${M.invoice}" style="width:100%;height:100%;object-fit:cover;border-radius:14px">` : `<span style="font-size:11px">مفيش صورة</span>`}</div>
    </div>
    <input id="f_inv" type="file" accept="image/*" style="display:none" onchange="A.maintPhoto(this)">
  </div>
  <div class="savebar"><button class="btn primary" onclick="A.maintSave()">${I.check} حفظ الصيانة</button></div>
  <div style="height:80px"></div>`;
}

/* ================= الوقود (2) ================= */
const FUEL_REF = 15, FUEL_HIGH = 12, FUEL_MID = 10;
let FU = null;

function fuelOf(carId){ return (S.fuel||[]).filter(f => f.carId === carId).sort((a,b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)); }
function fuelAll(){ return (S.fuel||[]).slice().sort((a,b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)); }
function fuelSegments(carId){
  const list = fuelOf(carId).slice().reverse();
  const segs = [];
  for(let i = 1; i < list.length; i++){
    const km = Number(list[i].odo) - Number(list[i-1].odo);
    const l = Number(list[i].liters) || 0;
    if(km > 0 && l > 0) segs.push({km, liters:l, l100: l / km * 100, date:String(list[i].date || '')});
  }
  return segs;
}
function fuelAvg(carId){
  const segs = fuelSegments(carId);
  if(!segs.length) return null;
  const km = segs.reduce((a,s) => a + s.km, 0), l = segs.reduce((a,s) => a + s.liters, 0);
  return km > 0 ? l / km * 100 : null;
}
function fuelPrevOdo(carId, odo){
  const list = fuelOf(carId).filter(f => Number(f.odo) > 0 && Number(f.odo) < Number(odo));
  return list.length ? Number(list[0].odo) : null;
}
function lastFuelOdo(carId){ const l = fuelOf(carId).filter(f => Number(f.odo) > 0)[0]; return l ? Number(l.odo) : null; }
function fuelAgg(list){
  return {liters: list.reduce((a,f) => a + Number(f.liters||0), 0),
          cost: list.reduce((a,f) => a + Number(f.total||0), 0)};
}
function fuelColor(v){ return v >= FUEL_HIGH ? 'linear-gradient(90deg,#E06A5C,#C0392B)' : v >= FUEL_MID ? 'linear-gradient(90deg,#E0A93C,#B8791F)' : ''; }
function plateOf(carId){ const c = S.cars.find(x => x.id === carId); return c ? c.plate : '—'; }
function fuelCalc(){
  if(!FU) return {total:0, km:0, cons:null};
  const l = Number(FU.liters) || 0, p = Number(FU.price) || 0;
  const prev = fuelPrevOdo(FU.carId, FU.odo);
  const km = (prev != null && Number(FU.odo) > 0) ? Number(FU.odo) - prev : 0;
  const cons = (km > 0 && l > 0) ? l / km * 100 : null;
  return {total: l * p, km, cons};
}
function initF(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  FU = {carId: c.id, date: dkey(), odo:'', liters:'', price:'15', station:'', invoice:''};
}

function scrFuel(carId){
  const c0 = carId ? S.cars.find(c => c.id === carId) : null;
  const mKey = dkey().slice(0,7);
  const monthAll = fuelAll().filter(f => String(f.date || '').slice(0,7) === mKey);
  const monthSel = c0 ? monthAll.filter(f => f.carId === c0.id) : monthAll;
  const tot = fuelAgg(monthSel);
  const carsWith = S.cars.filter(c => fuelOf(c.id).length > 0);
  let segsMonth = [], segsAll = [];
  (c0 ? [c0] : S.cars).forEach(c => {
    const s = fuelSegments(c.id);
    segsAll = segsAll.concat(s);
    segsMonth = segsMonth.concat(s.filter(x => x.date.slice(0,7) === mKey));
  });
  const use = segsMonth.length ? segsMonth : segsAll;
  let avg = null;
  if(use.length){ const km = use.reduce((a,s) => a + s.km, 0), l = use.reduce((a,s) => a + s.liters, 0); avg = km > 0 ? l / km * 100 : null; }
  const kmMonth = segsMonth.reduce((a,s) => a + s.km, 0);
  const pct = avg ? Math.max(3, Math.min(100, Math.round(avg / FUEL_REF * 100))) : 0;
  const rows = S.cars.map(c => ({c, v: fuelAvg(c.id)})).filter(x => x.v != null).sort((a,b) => b.v - a.v).slice(0,6);
  const fleetAvg = rows.length ? rows.reduce((a,x) => a + x.v, 0) / rows.length : null;
  const worst = (rows.length && rows[0].v >= FUEL_HIGH) ? rows[0] : null;
  const recent = (c0 ? fuelOf(c0.id) : fuelAll()).slice(0,6);
  const monthName = ARM[Number(mKey.slice(5,7)) - 1] || '';
  const anyCar = c0 ? c0.id : ((S.cars[0] || {}).id || '');
  const newHref = anyCar ? '#/fuel/' + anyCar + '/new' : '#/cars';

  if(!(S.fuel||[]).length){
    return `
    <div class="hdr"><div><h1>الوقود</h1><div class="sub">${esc(monthName)} · مفيش تعبئات لسه</div></div>
      <div class="hdr-actions"><button class="icon-btn" onclick="A.go('${newHref}')">${I.plus}</button></div></div>
    <div class="card"><div class="empty">سجّل أول تعبئة وهنحسب لك الاستهلاك لكل عربية لوحده.</div></div>
    <button class="btn primary" style="margin-bottom:14px" onclick="A.go('${newHref}')">${I.fuel} سجّل تعبئة</button>`;
  }

  return `
  <div class="hdr"><div><h1>الوقود</h1><div class="sub">${esc(monthName)} · ${(c0 ? 1 : carsWith.length) === 1 ? 'عربية واحدة' : (c0 ? 1 : carsWith.length) + ' عربيات'} · ${fmt(Math.round(tot.liters))} لتر</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.go('${newHref}')">${I.plus}</button></div></div>
  <div class="chips">${['الكل'].concat(S.cars.map(c => c.plate)).map(pl => `<button class="chip ${pl === (c0 ? c0.plate : 'الكل') ? 'on' : ''}" onclick="A.go('${pl === 'الكل' ? '#/fuel' : "#/fuel/" + (S.cars.find(x => x.plate === pl) || {}).id}')">${esc(pl)}</button>`).join('')}</div>
  <div class="hero">
    <div class="hero-top"><span class="hero-chip" style="background:rgba(47,191,168,.22);color:#8FE3D4">متوسط الاستهلاك</span><span class="hero-lbl">${c0 ? esc(c0.plate) : 'الشهر ده'}</span></div>
    <div class="hero-num"><b>${avg != null ? avg.toFixed(1) : '—'}</b><span>لتر / 100 كم</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="hero-foot"><span>${fmt(Math.round(tot.liters))} لتر · ${fmt(Math.round(tot.cost))} ج</span><span>${fmt(kmMonth)} كم</span></div>
  </div>
  ${rows.length ? `<div class="card">
    <div class="split" style="margin-bottom:11px"><b style="font-size:14.5px">استهلاك كل عربية</b><span class="mini">لتر / 100 كم</span></div>
    <div class="hbars">${rows.map(x => `<div class="hb"><div class="nm">${esc(x.c.plate)}</div><div class="track"><i style="width:${Math.min(100, Math.round(x.v / FUEL_REF * 100))}%;${fuelColor(x.v) ? 'background:' + fuelColor(x.v) : ''}"></i></div><div class="vv">${x.v.toFixed(1)}</div></div>`).join('')}</div>
    ${worst && fleetAvg ? `<div class="total">${esc(worst.c.plate)} أعلى من المتوسط بـ ${(worst.v - fleetAvg).toFixed(1)} لتر — يستاهل فحص</div>` : ''}
  </div>` : ''}
  <div class="sec"><h2>آخر التعبئات</h2><span class="more">${recent.length} تعبئة</span></div>
  ${recent.length ? `<div class="card">${recent.map((f,i) => {
    const prev = fuelPrevOdo(f.carId, f.odo);
    const cons = (prev != null && Number(f.odo) > prev && Number(f.liters) > 0) ? Number(f.liters) / (Number(f.odo) - prev) * 100 : null;
    return `${i ? '<div class="hr"></div>' : ''}<div class="mrow"><div class="when">${shortD(f.date)}</div><div class="body">
      <div class="split"><div class="h">${fmt(f.liters)} لتر · ${fmt(f.total)} ج</div><span class="pill-soft">${esc(plateOf(f.carId))}</span></div>
      <div class="s">${f.odo ? fmt(f.odo) + ' كم · ' : ''}${esc(f.station || 'من غير محطة')}${f.price ? ' · ' + Number(f.price).toFixed(2) + ' ج/لتر' : ''}</div>
      <div class="split" style="margin-top:6px"><span class="mini">${cons != null ? cons.toFixed(1) + ' لتر / 100 كم' : ''}</span><button class="del-link" onclick="A.fuelDel('${f.id}')">حذف</button></div>
    </div></div>`;
  }).join('')}</div>` : `<div class="card"><div class="empty">مفيش تعبئات للعربية دي</div></div>`}
  <button class="btn primary" style="margin-bottom:14px" onclick="A.go('${newHref}')">${I.fuel} سجّل تعبئة</button>`;
}

function scrFuelForm(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  if(!c) return `<div class="card"><div class="empty">العربية مش موجودة</div></div>`;
  if(!FU || FU.carId !== c.id) initF(c.id);
  const k = fuelCalc();
  const lastOdo = lastFuelOdo(c.id);
  const d = drv(c.driverId);
  return `
  <div class="hdr"><div><h1>تسجيل تعبئة</h1><div class="sub">${esc(c.plate)} · ${esc(d.name)}</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/fuel/${c.id}">${I.back}</a></div></div>
  <div class="card">
    <button class="pick" style="margin-bottom:12px" onclick="A.fuelPick()">
      <div class="ic">${I.car}</div>
      <div style="flex:1"><div class="t1">${esc(c.name)} · ${esc(c.plate)}</div><div class="t2s">${lastOdo ? 'آخر قراءة ' + fmt(lastOdo) + ' كم' : 'مفيش قراءة مسجلة'}</div></div>
      <div class="chev">${I.back}</div>
    </button>
    <div class="two">
      <div class="field"><label>التاريخ</label><input type="date" value="${FU.date}" onchange="A.fuelSet('date',this.value)"></div>
      <div class="field"><label>قراءة العداد</label><input type="number" inputmode="numeric" value="${FU.odo}" placeholder="${lastOdo ? fmt(lastOdo) : 'كم'}" oninput="A.fuelSet('odo',this.value)"></div>
    </div>
    <div class="two">
      <div class="field"><label>اللترات</label><input type="number" inputmode="decimal" value="${FU.liters}" placeholder="45" oninput="A.fuelSet('liters',this.value)"></div>
      <div class="field"><label>سعر اللتر</label><input type="number" inputmode="decimal" value="${FU.price}" placeholder="15.00" ${isMgr()?'':'readonly'} oninput="A.fuelSet('price',this.value)">${isMgr()?'':'<div class="mini" style="color:var(--muted);font-size:11px;margin-top:4px">سعر اللتر بيتسجل من المدير</div>'}</div>
    </div>
    <div class="field" style="margin-bottom:0"><label>المحطة</label><input value="${esc(FU.station)}" placeholder="محطة توتال — نسر 2" oninput="A.fuelSet('station',this.value)"></div>
  </div>
  <div class="card" style="background:linear-gradient(160deg,#E4F3F0,#D8EDE9);box-shadow:none">
    <div class="split"><span style="font-size:12.5px;font-weight:700;color:#0B7F72">الإجمالي</span><b id="fTotal" style="font-size:20px;color:var(--teal-ink)">${fmt(k.total)} ج</b></div>
    <div class="hr" style="background:rgba(11,127,114,.15)"></div>
    <div class="split"><span style="font-size:12px;font-weight:700;color:#3E8B80">الاستهلاك المحسوب</span><b id="fCons" style="font-size:13px;color:#0B7F72">${k.cons != null ? k.cons.toFixed(1) + ' لتر / 100 كم' : 'محتاج قراءة العداد'}</b></div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:9px"><b style="font-size:14px">صورة الفاتورة</b><span class="mini">اختياري</span></div>
    <div class="tile">
      <button class="ph" onclick="document.getElementById('f_finv').click()">${I.camera}<span>${FU.invoice ? 'صورة محفوظة — غيّرها' : 'صوّر الفاتورة'}</span></button>
      <div class="ph ${FU.invoice ? 'on' : ''}" style="border:0;background:#F4F7FB">${FU.invoice ? `<img src="${FU.invoice}" style="width:100%;height:100%;object-fit:cover;border-radius:14px">` : `<span style="font-size:11px">من غير صورة</span>`}</div>
    </div>
    <input id="f_finv" type="file" accept="image/*" style="display:none" onchange="A.fuelPhoto(this)">
  </div>
  <div class="savebar"><button class="btn primary" onclick="A.fuelSave()">${I.check} حفظ التعبئة</button></div>
  <div style="height:80px"></div>`;
}

/* ================= الورق والتنبيهات (3) ================= */
const DOC_KINDS = ['رخصة عربية', 'تأمين', 'رخصة سواق', 'فحص دوري'];
let DC = null;

function docKindIcon(k){ return k === 'تأمين' ? I.shield : k === 'رخصة سواق' ? I.key : I.file; }
function docDays(d){
  const t = new Date(dkey() + 'T00:00:00');
  const e = new Date(String(d.expiry) + 'T00:00:00');
  return Math.round((e - t) / 86400000);
}
function docTone(days){ return days <= 7 ? 'red' : days <= 30 ? 'amber' : 'teal'; }
function docPlural(n){ return n === 1 ? 'يوم' : (n <= 10 ? 'أيام' : 'يوم'); }
function docLabel(days){
  if(days < 0) return 'منتهية ' + Math.abs(days) + ' ' + docPlural(Math.abs(days));
  if(days === 0) return 'بتخلص النهاردة';
  return 'باقي ' + days + ' ' + docPlural(days);
}
function docOwner(d){
  if(d.ownerType === 'driver'){ const x = S.drivers.find(y => y.id === d.ownerId); return {name: x ? x.name : 'سواق مش موجود', sub: ''}; }
  const c = S.cars.find(y => y.id === d.ownerId);
  const short = c ? c.name.replace('تويوتا ', '').replace('هيونداي ', '').replace('ميتسوبيشي ', '') : '';
  return {name: c ? short : 'عربية مش موجودة', sub: c ? c.plate : ''};
}
function docWhen(days, d){ return (days < 0 ? 'انتهت ' : 'تنتهي ') + shortD(d.expiry); }
function docCls(tone){ return tone === 'red' ? 'warn' : tone === 'amber' ? 'maint' : 'go'; }
function docVar(tone){ return tone === 'red' ? 'var(--red)' : tone === 'amber' ? 'var(--amber)' : 'var(--teal)'; }
function docSoft(tone){ return tone === 'red' ? 'var(--red-soft)' : tone === 'amber' ? 'var(--amber-soft)' : 'var(--teal-soft)'; }
function docInk(tone){ return tone === 'red' ? 'var(--red)' : tone === 'amber' ? 'var(--amber)' : 'var(--teal-ink)'; }

function scrDocs(){
  const all = (S.docs||[]).slice().sort((a,b) => (a.expiry < b.expiry ? -1 : a.expiry > b.expiry ? 1 : 0));
  const f = V.docFilter || 'الكل';
  const shown = all.filter(d => f === 'الكل' ? true
    : f === 'العربيات' ? d.ownerType === 'car'
    : f === 'السواقين' ? d.ownerType === 'driver'
    : d.kind === 'تأمين');
  const expired = all.filter(d => docDays(d) < 0).length;
  const soon = all.filter(d => { const x = docDays(d); return x >= 0 && x <= 14; }).length;
  const ok = all.length - expired - soon;
  return `
  <div class="hdr"><div><h1>الورق والتنبيهات</h1><div class="sub">${all.length} مستند${all.length === 1 ? '' : 'ات'} · ${expired + soon} محتاجين تصرف</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.go('#/docs/new')">${I.plus}</button></div></div>
  <div class="stats" style="grid-template-columns:1fr 1fr 1fr">
    <div class="stat" style="background:var(--red-soft);box-shadow:none"><div class="lbl" style="color:#9C4A3E">منتهي</div><div class="val" style="color:var(--red)">${expired}</div></div>
    <div class="stat" style="background:var(--amber-soft);box-shadow:none"><div class="lbl" style="color:#9A7A34">آخر أسبوعين</div><div class="val" style="color:var(--amber)">${soon}</div></div>
    <div class="stat" style="background:var(--teal-soft);box-shadow:none"><div class="lbl" style="color:#3E8B80">سليم</div><div class="val" style="color:var(--teal-ink)">${ok}</div></div>
  </div>
  <div class="chips">${['الكل','العربيات','السواقين','التأمين'].map(k => `<button class="chip ${k === f ? 'on' : ''}" onclick="A.docFilter('${k}')">${esc(k)}</button>`).join('')}</div>
  ${shown.length ? shown.map(d => {
    const days = docDays(d), tone = docTone(days), o = docOwner(d);
    return `<div class="card" style="border-right:4px solid ${docVar(tone)}">
      <div class="doc"><div class="ic2" style="background:${docSoft(tone)};color:${docInk(tone)}">${docKindIcon(d.kind)}</div>
        <div class="tx2"><div class="n1">${esc(d.kind)} — ${esc(o.name)}</div><div class="n2">${esc(o.sub)}${o.sub ? ' · ' : ''}${docWhen(days, d)}</div></div>
        <span class="st ${docCls(tone)}">${docLabel(days)}</span></div>
      <div class="split" style="margin-top:9px"><span class="mini">${d.note ? esc(d.note) : (d.photo ? 'فيه صورة للمستند' : '')}</span><button class="del-link" onclick="A.docDel('${d.id}')">حذف</button></div>
    </div>`;
  }).join('') : `<div class="card"><div class="empty">${all.length ? 'مفيش مستندات بالفلتر ده' : 'مفيش مستندات مسجلة لسه'}</div></div>`}
  <div class="note">${I.bell}<span>التنبيه بيوصلك قبل الانتهاء بـ 14 يوم، وكل يوم في آخر أسبوع.</span></div>
  <button class="btn primary" style="margin:14px 0" onclick="A.go('#/docs/new')">${I.plus} ضيف مستند</button>`;
}

function initDC(){
  DC = {kind:'رخصة عربية', ownerType:'car', ownerId:(S.cars[0]||{}).id, expiry:'', note:'', photo:''};
}
function scrDocForm(){
  if(!DC) initDC();
  const list = DC.ownerType === 'driver' ? S.drivers : S.cars;
  const owner = list.find(x => x.id === DC.ownerId) || list[0] || {name:'—'};
  return `
  <div class="hdr"><div><h1>مستند جديد</h1><div class="sub">رخصة · تأمين · فحص</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/docs">${I.back}</a></div></div>
  <div class="card">
    <div class="field"><label>نوع المستند</label>
      <div class="eq-chips">${DOC_KINDS.map(k => `<span class="eq" style="${DC.kind === k ? 'background:var(--ink);color:#fff' : ''}" onclick="A.docSet('kind','${esc(k)}')">${esc(k)}</span>`).join('')}</div>
    </div>
    <button class="pick" style="margin-bottom:12px" onclick="A.docPick()">
      <div class="ic">${DC.ownerType === 'driver' ? I.user : I.car}</div>
      <div style="flex:1"><div class="t1">${esc(owner.name || '—')}</div><div class="t2s">${DC.ownerType === 'driver' ? 'سواق' : esc(owner.plate || 'عربية')}</div></div>
      <div class="chev">${I.back}</div>
    </button>
    <div class="field" style="margin-bottom:0"><label>تاريخ الانتهاء</label><input type="date" value="${DC.expiry}" onchange="A.docSet('expiry',this.value)"></div>
  </div>
  <div class="card">
    <div class="field" style="margin-bottom:0"><label>ملاحظة</label><input value="${esc(DC.note)}" placeholder="رقم الرخصة أو اسم شركة التأمين" onchange="A.docSet('note',this.value)"></div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:9px"><b style="font-size:14px">صورة المستند</b><span class="mini">اختياري</span></div>
    <div class="tile">
      <button class="ph" onclick="document.getElementById('f_doc').click()">${I.camera}<span>${DC.photo ? 'صورة محفوظة — غيّرها' : 'صوّر المستند'}</span></button>
      <div class="ph ${DC.photo ? 'on' : ''}" style="border:0;background:#F4F7FB">${DC.photo ? `<img src="${DC.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:14px">` : `<span style="font-size:11px">من غير صورة</span>`}</div>
    </div>
    <input id="f_doc" type="file" accept="image/*" style="display:none" onchange="A.docPhoto(this)">
  </div>
  <div class="savebar"><button class="btn primary" onclick="A.docSave()">${I.check} حفظ المستند</button></div>
  <div style="height:80px"></div>`;
}


/* ================= استلام وتسليم (4) ================= */
const HO_SLOTS = ['أمامي', 'خلفي', 'يمين', 'شمال'];
const HO_FUEL = ['فاضي', 'ربع', 'نص', '3 أرباع', 'فل'];
const HO_COND = ['نظيفة', 'خدش جديد', 'كاوتش سليم', 'مرايا سليمة', 'استبن موجود'];
let HO = null;

const PHOTO_URLS = {};
function photoSrc(h, i){
  const p = (h.photos || [])[i];
  if(p && String(p).indexOf('data:') === 0) return p;
  const path = (h.photoPaths || [])[i];
  if(path && PHOTO_URLS[path]) return PHOTO_URLS[path];
  return '';
}
function photosPending(h){ return ((h.photoPaths || []).filter(Boolean).length) > ((h.photos || []).filter(p => p && String(p).indexOf('data:') === 0).length); }
async function loadPhotos(h){
  const paths = (h.photoPaths || []).filter(Boolean).filter(p => !PHOTO_URLS[p]);
  let got = 0;
  if(!paths.length) return;
  try{
    /* طلب واحد لكل الصور بدل طلب لكل صورة */
    const map = await FleetCloud.signPhotos(paths);
    for(const p of paths){ if(map && map[p]){ PHOTO_URLS[p] = map[p]; got++; } }
  }catch(e){
    for(const p of paths){ const u = await FleetCloud.signPhoto(p); if(u){ PHOTO_URLS[p] = u; got++; } }
  }
  if(got) render();
  else toast('مش قادر أجيب الصور دلوقتي — جرّب وانت متصل');
}
function hoOf(carId){ return (S.handover||[]).filter(h => h.carId === carId).sort((a,b) => ((a.date + ' ' + (a.time||'00:00')) < (b.date + ' ' + (b.time||'00:00')) ? 1 : -1)); }
function hoLast(carId, kind){ const l = hoOf(carId).filter(h => !kind || h.kind === kind); return l.length ? l[0] : null; }
function hoHasDamage(h){ return (h.cond || []).indexOf('خدش جديد') >= 0 || /خدش|ضرر|كسر|بويا/.test(h.note || ''); }
function hoDamageDays(carId){
  const d = hoOf(carId).filter(hoHasDamage);
  if(!d.length) return null;
  const t = new Date(dkey() + 'T00:00:00'), x = new Date(String(d[0].date) + 'T00:00:00');
  return Math.max(0, Math.round((t - x) / 86400000));
}
function initHO(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  const lastKind = hoLast(c.id);
  HO = {carId:c.id, kind: lastKind && lastKind.kind === 'استلام' ? 'تسليم' : 'استلام',
    date: dkey(), time: nowT(), odo:'', fuel:'نص', photos:[null,null,null,null], cond:[], note:''};
}
function scrHandoverForm(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  if(!c) return `<div class="card"><div class="empty">العربية مش موجودة</div></div>`;
  if(!HO || HO.carId !== c.id) initHO(c.id);
  const d = drv(c.driverId);
  const last = hoLast(c.id, 'تسليم');
  const lastOdo = last ? last.odo : (lastFuelOdo(c.id) || null);
  const ready = HO.photos.filter(Boolean).length;
  return `
  <div class="hdr"><div><h1>استلام وتسليم</h1><div class="sub">${esc(c.plate)} · ${esc(d.name)}</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/handover/${c.id}">${I.back}</a></div></div>
  <div class="hero">
    <div class="hero-top">
      <span class="hero-chip" style="background:${HO.kind === 'استلام' ? 'rgba(47,191,168,.22)' : 'rgba(224,169,60,.22)'};color:${HO.kind === 'استلام' ? '#8FE3D4' : '#F3CE8B'}" onclick="A.hoKindSet('${HO.kind === 'استلام' ? 'تسليم' : 'استلام'}')">${HO.kind === 'استلام' ? I.check : I.out} ${HO.kind}</span>
      <span class="hero-lbl">${last ? 'آخر تسليم ' + shortD(last.date) : 'مفيش تسليم مسجل'}</span>
    </div>
    <div style="display:flex;align-items:center;gap:12px;margin-top:13px">
      <div style="width:54px;height:54px;border-radius:18px;background:rgba(255,255,255,.1);display:grid;place-items:center;flex:0 0 auto;color:#fff">${I.car}</div>
      <div style="flex:1"><div style="font-size:19px;font-weight:800">${esc(c.name)}</div><div style="font-size:12.5px;color:#9FB4C9;font-weight:600;margin-top:4px">${esc(d.name)} · ${shortD(HO.date)}</div></div>
    </div>
    <div style="display:flex;justify-content:space-between;margin-top:15px;padding-top:12px;border-top:1px solid rgba(255,255,255,.12)">
      <div><div style="font-size:11.5px;color:#9FB4C9;font-weight:600">قراءة العداد</div>
        <input class="hero-in" type="number" inputmode="numeric" value="${HO.odo}" placeholder="${lastOdo ? fmt(lastOdo) : 'كم'}" oninput="A.hoSet('odo',this.value)" style="width:110px;margin-top:3px"></div>
      <div style="text-align:left"><div style="font-size:11.5px;color:#9FB4C9;font-weight:600">آخر قراءة</div><div style="font-size:15px;font-weight:800;margin-top:3px;direction:ltr">${lastOdo ? fmt(lastOdo) + ' كم' : '—'}</div></div>
    </div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14px">مستوى الوقود</b><span class="mini">زي اللي شايفه</span></div>
    <div class="eq-chips">${HO_FUEL.map(k => `<span class="eq" style="${HO.fuel === k ? 'background:var(--ink);color:#fff' : ''}" onclick="A.hoFuel('${k}')">${esc(k)}</span>`).join('')}</div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14px">صور العربية</b><span class="mini">${ready}/4 — إجباري</span></div>
    <div class="tile">${HO_SLOTS.map((label, i) => `<button class="ph ${HO.photos[i] ? 'on' : ''}" onclick="document.getElementById('f_ho${i}').click()">${HO.photos[i] ? `<img src="${HO.photos[i]}" style="width:100%;height:100%;object-fit:cover;border-radius:14px;position:absolute;inset:0">` : I.camera}<span style="${HO.photos[i] ? 'position:relative;background:rgba(14,34,55,.6);color:#fff;padding:2px 7px;border-radius:8px' : ''}">${label}${HO.photos[i] ? ' ✓' : ''}</span></button>`).join('')}</div>
    ${HO_SLOTS.map((label, i) => `<input id="f_ho${i}" type="file" accept="image/*" style="display:none" onchange="A.hoPhoto(${i},this)">`).join('')}
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14px">الحالة</b><span class="mini">دوس على اللي فيه</span></div>
    <div class="eq-chips">${HO_COND.map(tag => {
      const on = HO.cond.indexOf(tag) >= 0;
      const bad = tag === 'خدش جديد';
      const st = on ? (bad ? 'background:var(--red-soft);color:var(--red)' : 'background:var(--teal-soft);color:var(--teal-ink)') : '';
      return `<span class="eq" style="${st}" onclick="A.hoCond('${esc(tag)}')">${on ? (bad ? I.x : I.check) : ''} ${esc(tag)}</span>`;
    }).join('')}</div>
    <div class="field" style="margin:12px 0 0"><label>ملاحظة</label><input value="${esc(HO.note)}" placeholder="خدش في الرفرف اليمين" onchange="A.hoSet('note',this.value)"></div>
  </div>
  <div class="note">${I.bell}<span>أي ضرر بيتسجل هنا بيتحسب على السواق اللي معاه العربية.</span></div>
  <div class="savebar"><button class="btn primary" onclick="A.hoSave()">${I.check} ${HO.kind === 'استلام' ? 'تم الاستلام' : 'تم التسليم'}</button></div>
  <div style="height:80px"></div>`;
}

function scrHandover(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  if(!c) return `<div class="card"><div class="empty">العربية مش موجودة</div></div>`;
  const d = drv(c.driverId);
  const list = hoOf(c.id);
  const today = list.filter(h => h.date === dkey());
  const kmToday = S.trips.filter(t => t.carId === c.id && t.date === dkey()).reduce((a,t) => a + (Number(t.km) || 0), 0);
  const dmg = hoDamageDays(c.id);
  const holding = list.length && list[0].kind === 'استلام';
  return `
  <div class="hdr"><div><h1>الاستلام والتسليم</h1><div class="sub">${esc(c.name)} · ${esc(c.plate)}</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.go('#/handover/${c.id}/new')">${I.plus}</button></div></div>
  <div class="card">
    <div class="drv"><div class="av">${esc(initial(d.name))}</div>
      <div style="flex:1"><div class="nm">${esc(d.name)}</div><div class="ph">${esc(d.phone || '')}${d.phone ? ' · ' : ''}السواق المسؤول</div></div>
      <span class="st ${holding ? 'go' : 'maint'}">${holding ? 'معاه العربية' : 'مسلّمة'}</span></div>
  </div>
  <div class="stats">
    <div class="stat"><div class="lbl">كم النهاردة</div><div class="val">${fmt(kmToday)}<small>كم</small></div></div>
    <div class="stat teal"><div class="lbl">أيام من غير ضرر</div><div class="val">${dmg == null ? '—' : dmg}</div></div>
  </div>
  <div class="sec"><h2>السجل</h2><span class="hint">${list.length} سجل</span></div>
  ${list.length ? `<div class="tl">${list.map(h => {
    const bad = hoHasDamage(h);
    const tone = bad ? 'warn' : h.kind === 'استلام' ? 'go' : 'done';
    return `<div class="tl-row"><div class="tl-dot ${h === list[0] ? 'live' : 'done'}"></div>
      <div class="card" style="padding:12px 13px;${bad ? 'border-right:4px solid var(--red)' : ''}">
        <div class="split"><div style="display:flex;align-items:center;gap:7px"><span class="st ${tone}">${bad ? 'ضرر' : h.kind}</span><b style="font-size:14px">${shortD(h.date)} ${h.time ? t12(h.time) : ''}</b></div><span class="money">${fmt(h.odo)}</span></div>
        <div class="split" style="margin-top:7px"><span class="s" style="font-size:11.5px;color:var(--muted);font-weight:600">${esc(d.name)} · وقود ${esc(h.fuel || '—')}${(h.photos||[]).filter(Boolean).length ? ' · ' + h.photos.filter(Boolean).length + ' صور' : ''}</span><button class="del-link" onclick="A.hoDel('${h.id}')">حذف</button></div>
        ${h.note ? `<div class="s" style="font-size:11.5px;color:${bad ? '#9C4A3E' : 'var(--muted)'};font-weight:700;margin-top:5px">${esc(h.note)}</div>` : ''}
        ${(() => {
          const idx = [...Array(Math.max((h.photos||[]).length, (h.photoPaths||[]).length)).keys()].filter(i => photoSrc(h, i));
          return idx.length ? `<div class="thumbs" style="margin-top:9px">${idx.map(i => `<i><img src="${photoSrc(h, i)}" style="width:100%;height:100%;object-fit:cover"></i>`).join('')}</div>` : '';
        })()}
        ${photosPending(h) ? `<button class="link" style="margin-top:7px" onclick="A.hoPhotos('${h.id}')">حمّل صور السجل من السيرفر</button>` : ''}
      </div></div>`;
  }).join('')}</div>` : `<div class="card"><div class="empty">مفيش استلام أو تسليم مسجل للعربية دي</div></div>`}
  <button class="btn ghost" style="margin:14px 0" onclick="A.hoPdf('${c.id}')">${I.file} نزّل السجل PDF</button>
  <button class="btn primary" style="margin-bottom:14px" onclick="A.go('#/handover/${c.id}/new')">${I.check} استلام / تسليم جديد</button>`;
}

function handoverPdf(carId){
  const c = S.cars.find(x => x.id === carId); if(!c) return;
  const d = drv(c.driverId);
  const list = hoOf(c.id);
  const rows = list.map(h => `<tr><td>${esc(h.date)} ${esc(h.time || '')}</td><td>${esc(h.kind)}</td><td>${esc(h.odo)}</td><td>${esc(h.fuel || '')}</td><td>${esc((h.cond||[]).join(' · '))}</td><td>${esc(h.note||'')}</td></tr>`).join('');
  const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>سجل الاستلام والتسليم — ${esc(c.plate)}</title>
  <style>body{font-family:Cairo,system-ui,sans-serif;padding:24px;color:#0E2237}h1{font-size:18px;margin:0 0 4px}p{color:#64758C;font-size:12px;margin:0 0 16px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #DCE4EE;padding:7px 8px;text-align:right}th{background:#F4F7FB}</style></head>
  <body><h1>سجل الاستلام والتسليم — ${esc(c.name)} · ${esc(c.plate)}</h1><p>${esc(d.name)} · ${list.length} سجل · اتنزل ${dkey()}</p>
  <table><thead><tr><th>التاريخ</th><th>النوع</th><th>العداد</th><th>الوقود</th><th>الحالة</th><th>ملاحظة</th></tr></thead><tbody>${rows}</tbody></table>
  <script>window.onload=function(){window.print();}<\/script></body></html>`;
  if(share && shareOut('fleet-report-' + c.plate + '-' + monthKey() + '.html', html)) return;
  if(printOut(html)) return;
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
  document.body.appendChild(f);
  f.srcdoc = html;
  setTimeout(() => { try{ f.remove(); }catch(e){} }, 60000);
}


/* ================= المخالفات (5) ================= */
const VIOL_TYPES = ['تجاوز سرعة', 'ركن في ممنوع', 'إشارة مرور', 'حزام أمان', 'تاني'];
let VI = null;

function violAll(){ return (S.viol||[]).slice().sort((a,b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)); }
function violCarName(carId){ const c = S.cars.find(x => x.id === carId); return c ? c.plate : '—'; }
function violDriverName(carId){ const c = S.cars.find(x => x.id === carId); return c ? drv(c.driverId).name : '—'; }
function initVI(){
  const c = S.cars[0] || {};
  VI = {carId:c.id, driverName: c.id ? drv(c.driverId).name : '', date:dkey(), type:'تجاوز سرعة', amount:'', place:'', no:'', note:''};
}
function scrViol(){
  const all = violAll();
  const f = V.violFilter || 'الكل';
  const unpaid = all.filter(v => !v.paid);
  const paid = all.filter(v => v.paid);
  const shown = f === 'غير مسددة' ? unpaid : f === 'مسددة' ? paid : all;
  const sum = l => l.reduce((a,v) => a + Number(v.amount || 0), 0);
  return `
  <div class="hdr"><div><h1>المخالفات</h1><div class="sub">${all.length} مخالفات · ${unpaid.length} لسه ما ادفعوش</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.go('#/viol/new')">${I.plus}</button></div></div>
  <div class="stats">
    <div class="stat" style="background:var(--red-soft);box-shadow:none"><div class="lbl" style="color:#9C4A3E">غير مسددة</div><div class="val" style="color:var(--red)">${unpaid.length}<small style="color:#9C4A3E">· ${fmt(sum(unpaid))} ج</small></div></div>
    <div class="stat"><div class="lbl">مسددة</div><div class="val">${paid.length}<small>· ${fmt(sum(paid))} ج</small></div></div>
  </div>
  <div class="chips">${['الكل','غير مسددة','مسددة'].map(k => `<button class="chip ${k === f ? 'on' : ''}" onclick="A.violFilter('${esc(k)}')">${esc(k)}</button>`).join('')}</div>
  ${shown.length ? shown.map(v => `
    <div class="card" ${v.paid ? '' : 'style="border-right:4px solid var(--red)"'}>
      <div class="split"><div style="display:flex;align-items:center;gap:7px"><span class="st ${v.paid ? 'done' : 'warn'}">${v.paid ? 'مسددة' : 'غير مسددة'}</span><b style="font-size:14.5px">${esc(v.type)}</b></div>
        <span class="money" ${v.paid ? 'style="color:var(--muted)"' : ''}>${fmt(v.amount)} ج</span></div>
      <div class="s" style="font-size:11.5px;color:var(--muted);font-weight:600;margin-top:6px">${esc(violCarName(v.carId))} · ${esc(violDriverName(v.carId))} · ${shortD(v.date)}${v.place ? ' · ' + esc(v.place) : ''}${v.paid && v.paidOn ? ' · اتسددت ' + shortD(v.paidOn) : ''}</div>
      <div class="split" style="margin-top:9px">
        <span class="pill-soft">${v.no ? 'مخالفة ' + esc(v.no) : (v.note ? esc(v.note) : '')}</span>
        <span style="display:flex;gap:12px">
          ${(v.paid || !isMgr()) ? '' : `<button class="link" onclick="A.violPay('${v.id}')">علّمها مسددة</button>`}
          <button class="del-link" onclick="A.violDel('${v.id}')">حذف</button>
        </span>
      </div>
    </div>`).join('') : `<div class="card"><div class="empty">${all.length ? 'مفيش مخالفات بالفلتر ده' : 'مفيش مخالفات مسجلة'}</div></div>`}
  <button class="btn primary" style="margin-bottom:14px" onclick="A.go('#/viol/new')">${I.plus} سجّل مخالفة</button>`;
}

function scrViolForm(){
  if(!VI) initVI();
  const c = S.cars.find(x => x.id === VI.carId) || S.cars[0] || {name:'—'};
  return `
  <div class="hdr"><div><h1>مخالفة جديدة</h1><div class="sub">${esc(c.plate || '')} · ${esc(VI.driverName || '')}</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/viol">${I.back}</a></div></div>
  <div class="card">
    <button class="pick" style="margin-bottom:12px" onclick="A.violPick()">
      <div class="ic">${I.car}</div>
      <div style="flex:1"><div class="t1">${esc(c.name)} · ${esc(c.plate || '')}</div><div class="t2s">${esc(VI.driverName || '')}</div></div>
      <div class="chev">${I.back}</div>
    </button>
    <div class="field"><label>نوع المخالفة</label>
      <div class="eq-chips">${VIOL_TYPES.map(k => `<span class="eq" style="${VI.type === k ? 'background:var(--ink);color:#fff' : ''}" onclick="A.violSet('type','${esc(k)}')">${esc(k)}</span>`).join('')}</div>
    </div>
    <div class="two">
      <div class="field"><label>المبلغ</label><input type="number" inputmode="decimal" value="${VI.amount}" placeholder="300" ${isMgr()?'':'readonly'} oninput="A.violSet('amount',this.value)">${isMgr()?'':'<div class="mini" style="color:var(--muted);font-size:11px;margin-top:4px">المبلغ بيتسجل من المدير</div>'}</div>
      <div class="field"><label>التاريخ</label><input type="date" value="${VI.date}" onchange="A.violSet('date',this.value)"></div>
    </div>
    <div class="two">
      <div class="field"><label>رقم المخالفة</label><input value="${esc(VI.no)}" placeholder="4402" onchange="A.violSet('no',this.value)"></div>
      <div class="field"><label>المكان</label><input value="${esc(VI.place)}" placeholder="طريق الإسكندرية الصحراوي" onchange="A.violSet('place',this.value)"></div>
    </div>
    <div class="field" style="margin-bottom:0"><label>ملاحظة</label><input value="${esc(VI.note)}" placeholder="اختياري" onchange="A.violSet('note',this.value)"></div>
  </div>
  <div class="savebar"><button class="btn primary" onclick="A.violSave()">${I.check} حفظ المخالفة</button></div>
  <div style="height:80px"></div>`;
}


/* ================= التقرير الشهري (6) ================= */
function monthKey(){ return dkey().slice(0,7); }
function monthName(){ return ARM[Number(monthKey().slice(5,7)) - 1] || ''; }
function monthTrips(carId){
  const m = monthKey();
  return S.trips.filter(t => String(t.date||'').slice(0,7) === m && (!carId || t.carId === carId));
}
function monthKm(carId){ return monthTrips(carId).reduce((a,t) => a + (Number(t.km) || 0), 0); }
function monthOt(carId){
  const m = monthKey();
  return S.overtime.filter(o => String(o.date||'').slice(0,7) === m && (!carId || o.driverId === (S.cars.find(c => c.id === carId) || {}).driverId))
    .reduce((a,o) => a + otHours(o), 0);
}
function monthFuel(carId){
  const m = monthKey();
  const l = (S.fuel||[]).filter(f => String(f.date||'').slice(0,7) === m && (!carId || f.carId === carId));
  return {liters: l.reduce((a,f) => a + Number(f.liters||0), 0), cost: l.reduce((a,f) => a + Number(f.total||0), 0)};
}
function monthMaint(carId){
  const m = monthKey();
  return (S.maint||[]).filter(x => String(x.doneOn||'').slice(0,7) === m && (!carId || x.carId === carId))
    .reduce((a,x) => a + Number(x.cost||0), 0);
}
function scrMonthReport(){
  const trips = monthTrips(null);
  const km = monthKm(null);
  const ot = monthOt(null);
  const fuel = monthFuel(null);
  const perCar = S.cars.map(c => ({c, n: monthTrips(c.id).length, km: monthKm(c.id), ot: monthOt(c.id), fuel: monthFuel(c.id).liters}))
    .sort((a,b) => b.km - a.km);
  const top = V.reportCar ? (S.cars.find(c => c.id === V.reportCar) || perCar[0].c) : (perCar[0] || {}).c;
  const tc = top ? {
    n: monthTrips(top.id).length, km: monthKm(top.id), ot: monthOt(top.id),
    fuel: monthFuel(top.id), maint: monthMaint(top.id)
  } : null;
  const maxKm = Math.max(1, ...perCar.map(x => x.km));
  return `
  <div class="hdr"><div><h1>تقرير الشهر</h1><div class="sub">${esc(monthName())} ${monthKey().slice(0,4)} · كل العربيات</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/reports">${I.chart}</a></div></div>
  <div class="hero">
    <div class="hero-top"><span class="hero-chip" style="background:rgba(255,255,255,.16)">${I.cal} ${esc(monthName())} ${monthKey().slice(0,4)}</span><span class="hero-lbl">${S.cars.length} عربيات</span></div>
    <div class="hero-num"><b>${trips.length}</b><span>مشوار</span><em style="margin:0 6px">·</em><b style="font-size:26px">${fmt(km)}</b><span>كم</span></div>
    <div class="bar"><i style="width:${Math.max(6, Math.min(100, Math.round(km / maxKm * 74)))}%"></i></div>
    <div class="hero-foot"><span>${ot.toFixed(1)} ساعة إضافي</span><span>${fmt(Math.round(fuel.liters))} لتر وقود</span></div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:11px"><b style="font-size:14.5px">تفصيل كل عربية</b><span class="mini">${esc(monthName())}</span></div>
    <table class="tbl">
      <tr><th>العربية</th><th>مشاوير</th><th>كم</th><th>إضافي</th><th>وقود</th></tr>
      ${perCar.map(x => `<tr onclick="A.reportPick('${x.c.id}')" style="${top && top.id === x.c.id ? 'background:#F4F7FB' : ''}">
        <td class="n">${esc((x.c.plate.match(/\d+/) || [x.c.plate])[0])} · ${esc(x.c.name.replace('تويوتا ','').replace('هيونداي ','').replace('ميتسوبيشي ',''))}</td>
        <td>${x.n}</td><td>${fmt(x.km)}</td><td>${x.ot ? x.ot.toFixed(1) + ' س' : '—'}</td><td class="mut">${x.fuel ? fmt(Math.round(x.fuel)) + ' ل' : '—'}</td></tr>`).join('')}
    </table>
  </div>
  ${top && tc ? `<div class="card">
    <div class="split"><div style="display:flex;align-items:center;gap:9px"><div class="ic2" style="width:40px;height:40px;border-radius:13px;background:#EEF2F8;display:grid;place-items:center;color:var(--ink2)">${I.file}</div><div><div style="font-size:14px;font-weight:800">تقرير عربية ${esc(top.plate)}</div><div class="mini">PDF من طباعة المتصفح · صفحة واحدة</div></div></div><span class="st go">جاهز</span></div>
    <div class="hr"></div>
    <div class="split"><span class="k">المشاوير</span><span class="v">${tc.n} مشوار · ${fmt(tc.km)} كم</span></div>
    <div class="split" style="margin-top:9px"><span class="k">الوقت الإضافي</span><span class="v">${tc.ot.toFixed(1)} ساعة</span></div>
    <div class="split" style="margin-top:9px"><span class="k">الوقود</span><span class="v">${fmt(Math.round(tc.fuel.liters))} لتر · ${fmt(Math.round(tc.fuel.cost))} ج</span></div>
    <div class="split" style="margin-top:9px"><span class="k">الصيانة</span><span class="v">${fmt(tc.maint)} ج</span></div>
  </div>
  <div class="btn-row" style="margin-bottom:14px"><button class="btn ghost" onclick="A.reportPrint('${top.id}')">${I.file} معاينة</button><button class="btn primary" onclick="A.reportShare('${top.id}')">${I.out} مشاركة PDF</button></div>` : ''}`;
}

/* ===== إخراج الملفات: جسر أندرويد لو موجود، وإلا المتصفح ===== */
function nativeBridge(){ try{ return (window.FleetNative && typeof window.FleetNative.saveFile === 'function') ? window.FleetNative : null; }catch(e){ return null; } }
function b64utf8(str){
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const CH = 0x8000;
  for(let i = 0; i < bytes.length; i += CH){ bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); }
  return btoa(bin);
}
function printOut(html){
  const N = nativeBridge();
  if(N && N.printHtml){ try{ N.printHtml(html); toast('بيفتح معاينة الطباعة…'); return true; }catch(e){} }
  return false;
}
function shareOut(name, html){
  const N = nativeBridge();
  if(N && N.shareFile){ try{ const r = N.shareFile(name, b64utf8(html), 'text/html'); if(String(r).indexOf('ok') === 0){ toast('بيجهز المشاركة…'); return true; } }catch(e){} }
  return false;
}

function monthReportPdf(carId, share){
  const c = S.cars.find(x => x.id === carId) || S.cars[0]; if(!c) return;
  const d = drv(c.driverId);
  const trips = monthTrips(c.id).slice().sort((a,b) => a.date < b.date ? -1 : 1);
  const rows = trips.map(t => `<tr><td>${esc(t.date)}</td><td>${esc(t.start || '')}${t.end ? ' - ' + esc(t.end) : ''}</td><td>${esc((S.sites.find(s => s.id === t.siteId) || {}).name || t.siteName || '')}</td><td>${esc(t.km || 0)}</td><td>${esc((t.equip||[]).map(e => e.n + '×' + e.q).join(' · '))}</td></tr>`).join('');
  const fuel = monthFuel(c.id), maint = monthMaint(c.id), ot = monthOt(c.id);
  const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>تقرير ${monthName()} — ${esc(c.plate)}</title>
  <style>body{font-family:Cairo,system-ui,sans-serif;padding:24px;color:#0E2237}h1{font-size:18px;margin:0 0 4px}p.sub{color:#64758C;font-size:12px;margin:0 0 16px}
  .k{display:flex;gap:10px;margin:0 0 16px}.k div{flex:1;background:#F4F7FB;border-radius:10px;padding:9px 11px}.k b{display:block;font-size:15px}.k span{font-size:11px;color:#64758C}
  table{width:100%;border-collapse:collapse;font-size:11.5px}th,td{border:1px solid #DCE4EE;padding:6px 7px;text-align:right}th{background:#F4F7FB}</style></head>
  <body><h1>تقرير ${monthName()} ${monthKey().slice(0,4)} — ${esc(c.name)} · ${esc(c.plate)}</h1><p class="sub">${esc(d.name)} · اتنزل ${dkey()}</p>
  <div class="k"><div><b>${trips.length}</b><span>مشوار</span></div><div><b>${fmt(monthKm(c.id))}</b><span>كم</span></div><div><b>${ot.toFixed(1)}</b><span>ساعة إضافي</span></div><div><b>${fmt(Math.round(fuel.liters))}</b><span>لتر وقود</span></div><div><b>${fmt(maint)}</b><span>ج صيانة</span></div></div>
  <table><thead><tr><th>التاريخ</th><th>الوقت</th><th>الموقع</th><th>كم</th><th>معدات</th></tr></thead><tbody>${rows || '<tr><td colspan="5">مفيش مشاوير الشهر ده</td></tr>'}</tbody></table>
  <script>window.onload=function(){window.print();}<\/script></body></html>`;
  if(printOut(html)) return;
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
  document.body.appendChild(f);
  f.srcdoc = html;
  setTimeout(() => { try{ f.remove(); }catch(e){} }, 60000);
}


/* ================= حجز عربية (7) ================= */
const BOOK_EQ = ['صمام بوابة', 'طلمبة حقن', 'فلتر وقود'];
let BK = null;

function bookAll(){ return (S.book||[]).slice().sort((a,b) => (a.at < b.at ? 1 : -1)); }
function freeCars(date, from, to){
  const busy = (S.book||[]).filter(b => b.status === 'مقبولة' && b.date === date && b.carId && !(b.to <= from || b.from >= to)).map(b => b.carId);
  return S.cars.filter(c => busy.indexOf(c.id) < 0 && c.status !== 'صيانة');
}
function bookCarLabel(b){
  if(b.carId){ const c = S.cars.find(x => x.id === b.carId); return c ? c.plate : '—'; }
  return 'أي عربية فاضية';
}
function initBK(){
  const d = S.drivers[0] || {};
  BK = {driverId:d.id, carId:'', date:dkey(), from:'08:00', to:'13:00', site:'', reason:'', pax:'', equip:[]};
}
function scrBooks(){
  const all = bookAll();
  const f = V.bookFilter || 'مستنية';
  const pending = all.filter(b => b.status === 'مستنية');
  const shown = all.filter(b => b.status === f);
  return `
  <div class="hdr"><div><h1>طلبات الحجز</h1><div class="sub">${pending.length ? pending.length + ' طلبات مستنية موافقتك' : 'مفيش طلبات مستنية'}</div></div>
    <div class="hdr-actions"><button class="icon-btn" onclick="A.go('#/book/new')">${I.plus}</button></div></div>
  <div class="chips">${['مستنية','مقبولة','مرفوضة'].map(k => `<button class="chip ${k === f ? 'on' : ''}" onclick="A.bookFilter('${esc(k)}')">${esc(k)}${k === 'مستنية' && pending.length ? ' ' + pending.length : ''}</button>`).join('')}</div>
  ${shown.length ? shown.map(b => `
    <div class="card" ${b.status === 'مستنية' ? 'style="border-right:4px solid var(--amber)"' : ''}>
      <div class="split"><div style="display:flex;align-items:center;gap:7px"><span class="st ${b.status === 'مستنية' ? 'maint' : b.status === 'مقبولة' ? 'go' : 'warn'}">${esc(b.status)}</span><b style="font-size:14.5px">${esc(b.siteName || 'من غير موقع')}</b></div><span class="mini">${esc(bookCarLabel(b))}</span></div>
      <div class="s" style="font-size:11.5px;color:var(--muted);font-weight:600;margin-top:6px">${esc(drv(b.driverId).name)} · ${shortD(b.date)} · ${t12(b.from)} → ${t12(b.to)}</div>
      <div class="s" style="font-size:11.5px;color:var(--muted);font-weight:600;margin-top:3px">${esc(b.reason)}${b.pax ? ' · ' + esc(b.pax) : ''}${(b.equip||[]).length ? ' · ' + b.equip.map(e => esc(e)).join(' · ') : ''}</div>
      ${(b.status === 'مستنية' && isMgr()) ? `<div class="two-btn"><button class="btn danger sm" onclick="A.bookReject('${b.id}')">${I.x} رفض</button><button class="btn teal sm" onclick="A.bookApprove('${b.id}')">${I.check} قبول</button></div>` : `<div class="split" style="margin-top:9px"><span class="mini">${b.by ? 'بواسطة ' + esc(b.by) : ''}</span><button class="del-link" onclick="A.bookDel('${b.id}')">حذف</button></div>`}
    </div>`).join('') : `<div class="card"><div class="empty">مفيش طلبات في القسم ده</div></div>`}
  <button class="btn primary" style="margin-bottom:14px" onclick="A.go('#/book/new')">${I.plus} اطلب عربية</button>`;
}

function scrBookForm(){
  if(!BK) initBK();
  const d = drv(BK.driverId);
  const free = freeCars(BK.date, BK.from, BK.to);
  const car = BK.carId ? S.cars.find(c => c.id === BK.carId) : null;
  return `
  <div class="hdr"><div><h1>حجز عربية</h1><div class="sub">طلب جديد · ${esc(d.name)}</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/book">${I.back}</a></div></div>
  <div class="card">
    <div class="field">
      <label>العربية</label>
      <button class="pick" onclick="A.bookPick()"><div class="ic">${I.car}</div>
        <div style="flex:1"><div class="t1">${car ? esc(car.name) + ' · ' + esc(car.plate) : 'أي عربية فاضية'}</div>
        <div class="t2s">${free.length} عربيات متاحة في الميعاد ده</div></div>
        <div class="chev">${I.back}</div></button>
    </div>
    <div class="two">
      <div class="field"><label>اليوم</label><input type="date" value="${BK.date}" onchange="A.bookSet('date',this.value)"></div>
      <div class="field"><label>الموقع</label><input value="${esc(BK.site)}" placeholder="نسر 3" onchange="A.bookSet('site',this.value)"></div>
    </div>
    <div class="two">
      <div class="field"><label>من</label><input type="time" value="${BK.from}" onchange="A.bookSet('from',this.value)"></div>
      <div class="field"><label>إلى</label><input type="time" value="${BK.to}" onchange="A.bookSet('to',this.value)"></div>
    </div>
    <div class="field"><label>سبب المشوار</label><input value="${esc(BK.reason)}" placeholder="نقل صمامات بوابة للموقع" onchange="A.bookSet('reason',this.value)"></div>
    <div class="field" style="margin-bottom:0"><label>ركاب</label><input value="${esc(BK.pax)}" placeholder="2 موظفين" onchange="A.bookSet('pax',this.value)"></div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:9px"><b style="font-size:14px">معدات هتخرج معاك</b><span class="mini">اختياري</span></div>
    <div class="eq-chips">${BOOK_EQ.map(n => {
      const on = BK.equip.indexOf(n) >= 0;
      return `<span class="eq" style="${on ? 'background:var(--teal-soft);color:var(--teal-ink)' : ''}" onclick="A.bookEq('${esc(n)}')">${on ? I.check : I.cube} ${esc(n)}</span>`;
    }).join('')}</div>
  </div>
  <div class="card" style="background:var(--amber-soft);box-shadow:none">
    <div class="split"><div style="display:flex;align-items:center;gap:8px"><div class="av" style="width:34px;height:34px;border-radius:11px;background:var(--ink);color:#fff;display:grid;place-items:center;font-size:12px;font-weight:800">م</div>
      <div><div style="font-size:13px;font-weight:800;color:#8A6420">الطلب بيروح للمدير يوافق عليه</div><div style="font-size:11px;color:#9A7A34;font-weight:600">بيظهر في «طلبات الحجز» على طول</div></div></div></div>
  </div>
  <div class="savebar"><button class="btn primary" onclick="A.bookSave()">${I.check} ابعت الطلب</button></div>
  <div style="height:80px"></div>`;
}


/* ================= المعدات مع العربية (8) ================= */
function equipTrip(carId){
  const list = (S.trips||[]).filter(t => t.carId === carId).sort((a,b) => ((a.date + ' ' + (a.start||'')) < (b.date + ' ' + (b.start||'')) ? 1 : -1));
  const today = list.filter(t => t.date === dkey());
  const withEq = today.filter(t => (t.equip||[]).length);
  if(withEq.length) return withEq[0];
  if(today.length) return today[0];
  const any = list.filter(t => (t.equip||[]).length);
  return any.length ? any[0] : (list[0] || null);
}
function eqLabel(e){
  if(e.st === 'delivered') return {cls:'done', txt:'اتسلّم في الموقع'};
  if(e.st === 'missing') return {cls:'warn', txt:'ناقصة'};
  return {cls:'go', txt:'معاه في العربية'};
}
function scrEquip(carId){
  const c = S.cars.find(x => x.id === carId) || S.cars[0];
  if(!c) return `<div class="card"><div class="empty">العربية مش موجودة</div></div>`;
  const t = equipTrip(c.id);
  const d = drv(c.driverId);
  const eq = (t && t.equip) || [];
  const missing = eq.filter(e => e.st === 'missing').length;
  const done = eq.filter(e => e.st === 'delivered').length;
  return `
  <div class="hdr"><div><h1>معدات المشوار</h1><div class="sub">${t ? shortD(t.date) + (t.siteName ? ' · ' + esc(t.siteName) : '') + ' · ' + esc(t.status || '') : 'مفيش مشوار للعربية دي'}</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/car/${c.id}">${I.back}</a></div></div>
  <div class="card">
    <div class="split"><div style="display:flex;align-items:center;gap:9px"><div class="ic2" style="width:40px;height:40px;border-radius:13px;background:#EEF2F8;display:grid;place-items:center;color:var(--ink2)">${I.car}</div>
      <div><div style="font-size:14.5px;font-weight:800">${esc(c.plate)} · ${esc(c.name.replace('تويوتا ','').replace('هيونداي ','').replace('ميتسوبيشي ',''))}</div>
      <div class="mini">${esc(d.name)}${t && t.start ? ' · خرجت ' + t12(t.start) + ' من Sigma Base' : ''}</div></div></div></div>
  </div>
  <div class="sec"><h2>معدات خرجت معاه</h2><span class="hint">${eq.length} أصناف${done ? ' · ' + done + ' اتسلّمت' : ''}${missing ? ' · ' + missing + ' ناقصة' : ''}</span></div>
  ${eq.length ? `<div class="card">${eq.map((e, i) => {
    const st = eqLabel(e);
    return `${i ? '<div class="hr"></div>' : ''}<div class="mrow">
      <div class="ic2" style="width:40px;height:40px;border-radius:13px;background:${e.st === 'delivered' ? '#EEF1F6' : 'var(--teal-soft)'};color:${e.st === 'delivered' ? '#64758C' : 'var(--teal-ink)'};display:grid;place-items:center;flex:0 0 auto">${I.cube}</div>
      <div class="body">
        <div class="split"><div class="h">${esc(e.n)} ×${esc(String(e.q || 1))}</div><span class="st ${st.cls}">${st.txt}</span></div>
        <div class="s">${t && t.docRef ? esc(t.docRef.doc_type || 'إذن صرف') + ' ' + esc(t.docRef.doc_no || '') : 'مش مربوط بإذن صرف'}${t && t.start ? ' · خرج ' + t12(t.start) : ''}</div>
        <div class="split" style="margin-top:7px">
          <span class="pill-soft">${esc(t && t.siteName ? t.siteName : (c.site || 'Sigma Base'))}</span>
          <span style="display:flex;gap:10px">
            ${e.st === 'delivered' ? `<button class="link" onclick="A.eqState('${c.id}',${i},'')">رجّعها للعربية</button>`
              : e.st === 'missing' ? `<button class="link" onclick="A.eqState('${c.id}',${i},'')">لقيتها</button>`
              : `<button class="link" onclick="A.eqState('${c.id}',${i},'delivered')">سلّمها</button>
                 <button class="del-link" onclick="A.eqState('${c.id}',${i},'missing')">ناقصة</button>`}
          </span>
        </div>
      </div></div>`;
  }).join('')}</div>` : `<div class="card"><div class="empty">${t ? 'المشوار ده مخرجش معاه أي معدات' : 'مفيش مشوار مسجل للعربية دي'}</div></div>`}
  <div class="note">${I.bell}<span>لو قطعة ما رجعتش، بتظهر هنا «ناقصة» وعلى مين.</span></div>
  <div class="btn-row" style="margin-bottom:14px">
    <button class="btn ghost${t ? '' : ' off'}" style="${t ? '' : 'opacity:.45'}" onclick="A.eqDoc('${c.id}')">${I.file} الإذن</button>
    <button class="btn primary${t && eq.length ? '' : ' off'}" style="${t && eq.length ? '' : 'opacity:.45'}" onclick="A.eqAll('${c.id}')">${I.check} تأكيد التسليم</button>
    ${t && eq.length ? '' : `<div class="mini" style="width:100%;text-align:center;color:var(--muted);font-weight:700;font-size:11.5px">مقفولين لحد ما يبقى للعربية مشوار بمعدات</div>`}
  </div>`;
}


/* ================= البحث + الكاميرا (9) ================= */
let _scanStream = null, _scanTimer = null;

function searchHits(q){
  const s = q.trim().toLowerCase();
  if(!s) return {sites:[], cars:[], trips:[]};
  const sites = S.sites.filter(x => String(x.name).toLowerCase().indexOf(s) >= 0);
  const cars = S.cars.filter(c => (String(c.name) + ' ' + String(c.plate) + ' ' + drv(c.driverId).name).toLowerCase().indexOf(s) >= 0);
  const trips = S.trips.filter(t => {
    const c = S.cars.find(x => x.id === t.carId) || {};
    const site = S.sites.find(x => x.id === t.siteId) || {};
    return (String(t.siteName || site.name || '') + ' ' + String(c.plate || '') + ' ' + String(c.name || '')).toLowerCase().indexOf(s) >= 0;
  }).sort((a,b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  return {sites, cars, trips};
}

function scrSearch(){
  const q = V.sq || '';
  const r = searchHits(q);
  const n = r.sites.length + r.cars.length + r.trips.length;
  return `
  <div class="hdr"><div><h1>بحث</h1><div class="sub">اكتب اسم المكان أو العربية أو المشوار</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/home">${I.back}</a></div></div>
  <div style="display:flex;gap:8px;margin-bottom:12px">
    <div class="search" style="flex:1;margin-bottom:0">${I.search}<input id="sq" value="${esc(q)}" placeholder="اكتب الاسم" oninput="A.sqSet(this.value)"></div>
    <button class="icon-btn" style="background:var(--ink);color:#fff;width:46px;height:46px;border-radius:16px" onclick="A.scanOpen()">${I.camera}</button>
  </div>
  ${!q ? `<div class="card"><div class="empty">اكتب حرفين وهنوريك المواقع والعربيات والمشاوير، أو دوس الكاميرا ووجّهها على لوحة العربية.</div></div>` : n === 0 ? `<div class="card"><div class="empty">مفيش نتايج لـ«${esc(q)}»</div></div>` : ''}
  ${r.sites.length ? `<div class="sec"><h2>المواقع</h2><span class="hint">${r.sites.length}</span></div>
    <div class="card" style="padding:0">${r.sites.map(x => {
      const today = S.trips.filter(t => (t.siteId === x.id || t.siteName === x.name) && t.date === dkey());
      const cars = {}; today.forEach(t => { cars[t.carId] = 1; });
      return `<div class="row-i" onclick="A.go('#/trips')"><div class="ic">${I.pin}</div><div class="tx"><div class="t1">${esc(x.name)}</div>
        <div class="t2s">${today.length} مشوار النهاردة · ${Object.keys(cars).length} عربيات</div></div><span class="chev">${I.back}</span></div>`;
    }).join('')}</div>` : ''}
  ${r.cars.length ? `<div class="sec"><h2>عربيات</h2><span class="hint">${r.cars.length}</span></div>
    ${r.cars.map(c => `<div class="card" style="padding:12px 13px" onclick="A.go('#/car/${c.id}')">
      <div class="car-top"><div class="trip-ico">${I.car}</div><div class="car-main"><div class="car-name">${esc(c.name)} · ${esc(c.plate)}</div>
      <div class="car-plate">${esc(drv(c.driverId).name)}${c.site ? ' · ' + esc(c.site) : ''}</div></div>${statusChip(c.status)}</div>
    </div>`).join('')}` : ''}
  ${r.trips.length ? `<div class="sec"><h2>مشاوير</h2><span class="hint">${r.trips.length}</span></div>
    ${r.trips.map(t => {
      const c = S.cars.find(x => x.id === t.carId) || {};
      const site = S.sites.find(x => x.id === t.siteId) || {};
      return `<div class="card" style="padding:12px 13px" onclick="A.go('#/car/${t.carId}')">
        <div class="split"><div style="display:flex;align-items:center;gap:7px">${statusChip(t.status)}<b style="font-size:14px">${esc(t.siteName || site.name || '—')}</b></div><span class="mini">${shortD(t.date)}</span></div>
        <div class="s" style="font-size:11.5px;color:var(--muted);font-weight:600;margin-top:5px">${esc(c.plate || '')} · ${esc(drv(t.driverId).name)} · ${t12(t.start)}${t.end ? ' ← ' + t12(t.end) : ''}</div>
      </div>`;
    }).join('')}` : ''}`;
}

function scrScan(){
  return `
  <div class="hdr"><div><h1>بحث بالكاميرا</h1><div class="sub">وجّه الكاميرا على لوحة العربية أو QR</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/search">${I.x}</a></div></div>
  <div style="position:relative;height:280px;border-radius:26px;background:linear-gradient(160deg,#12263C,#0B1B2B);overflow:hidden;margin-bottom:14px">
    <video id="scanVid" playsinline muted style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.9"></video>
    <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:250px;height:110px;border-radius:14px;border:2px solid rgba(47,191,168,.9);background:rgba(47,191,168,.06)"></div>
    <div id="scanMsg" style="position:absolute;left:0;right:0;bottom:14px;text-align:center;font-size:12px;font-weight:800;color:#8FE3D4">بندوّر على كاميرا…</div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14px">أو اكتب رقم اللوحة</b><span class="mini">لو الكاميرا مش متاحة</span></div>
    <div style="display:flex;gap:8px">
      <input id="plateIn" inputmode="numeric" placeholder="4821" style="flex:1;border:1px solid #E7ECF3;border-radius:14px;padding:11px 12px;font-family:inherit;font-size:15px;font-weight:800;text-align:center">
      <button class="btn primary" style="width:auto;padding:0 18px" onclick="A.scanPlate(document.getElementById('plateIn').value)">دوّر</button>
    </div>
  </div>
  <div class="sec"><h2>أو اختار من العربيات</h2><span class="hint">${S.cars.length}</span></div>
  <div class="card" style="padding:0">${S.cars.map(c => `<div class="row-i" onclick="A.go('#/car/${c.id}')"><div class="ic">${I.car}</div>
    <div class="tx"><div class="t1">${esc(c.name)} · ${esc(c.plate)}</div><div class="t2s">${esc(drv(c.driverId).name)} · ${esc(c.site || '')}</div></div><span class="chev">${I.back}</span></div>`).join('')}</div>`;
}

async function scanStart(){
  const v = document.getElementById('scanVid');
  const msg = document.getElementById('scanMsg');
  if(!v) return;
  const say = t => { if(msg) msg.textContent = t; };
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    say('المتصفح ده مش بيفتح الكاميرا — اكتب رقم اللوحة تحت');
    return;
  }
  try{
    _scanStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false});
  }catch(e){
    const n = (e && e.name) || '';
    if(n === 'NotAllowedError' || n === 'SecurityError')
      say('الكاميرا مرفوضة — اسمح بالكاميرا للتطبيق من إعدادات الموبايل، أو اكتب رقم اللوحة تحت');
    else if(n === 'NotFoundError' || n === 'OverconstrainedError')
      say('مفيش كاميرا على الجهاز ده — اكتب رقم اللوحة تحت');
    else if(n === 'NotReadableError' || n === 'AbortError')
      say('الكاميرا مشغولة بتطبيق تاني — اقفله وجرّب تاني');
    else
      say('الكاميرا مش متاحة — اكتب رقم اللوحة أو اختار العربية');
    return;
  }
  try{
    v.setAttribute('playsinline', '');
    v.muted = true;
    v.srcObject = _scanStream;
    await v.play().catch(() => {});
  }catch(e){}
  say('وجّه الكاميرا على كود الـQR');
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d', {willReadFrequently: true});
  const hit = val => {
    const digits = String(val == null ? '' : val).replace(/[^0-9]/g, '');
    if(!digits) return false;
    const c = S.cars.find(x => {
      const p = String(x.plate || '').replace(/[^0-9]/g, '');
      return p && digits.indexOf(p) >= 0;
    });
    if(c){ scanStop(); toast('لقيناها: ' + c.plate); A.go('#/car/' + c.id); return true; }
    return false;
  };
  /* ١) BarcodeDetector لو المتصفح فيه (كروم على أندرويد) */
  if('BarcodeDetector' in window){
    try{
      const det = new window.BarcodeDetector({formats: ['qr_code', 'code_128']});
      _scanTimer = setInterval(async () => {
        try{
          const codes = await det.detect(v);
          if(codes && codes.length && codes[0].rawValue) hit(codes[0].rawValue);
        }catch(e){}
      }, 600);
      return;
    }catch(e){}
  }
  /* ٢) قارئ QR جوه التطبيق (jsQR) — بيشتغل في WebView وسفاري كمان */
  if(!window.jsQR){
    say('بنجهّز قارئ الـQR…');
    await loadScanner();
  }
  if(!window.jsQR){
    say('قارئ الـQR مش محمّل — اقفل التطبيق وافتحه تاني، أو اكتب رقم اللوحة تحت');
    return;
  }
  const tick = () => {
    if(!_scanStream) return;
    try{
      if(v.readyState >= 2 && v.videoWidth){
        const w = Math.min(v.videoWidth, 480);
        const h = Math.max(1, Math.round(v.videoHeight * (w / v.videoWidth)));
        if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
        ctx.drawImage(v, 0, 0, w, h);
        const img = ctx.getImageData(0, 0, w, h);
        const res = window.jsQR(img.data, w, h, {inversionAttempts: 'dontInvert'});
        if(res && res.data && hit(res.data)) return;
      }
    }catch(e){}
    _scanTimer = setTimeout(tick, 160);
  };
  tick();
}
function scanStop(){
  if(_scanTimer){ clearInterval(_scanTimer); clearTimeout(_scanTimer); _scanTimer = null; }
  if(_scanStream){ try{ _scanStream.getTracks().forEach(t => t.stop()); }catch(e){} _scanStream = null; }
}


/* ================= السواقين (10) ================= */
function drvCar(driverId){ return S.cars.find(c => c.driverId === driverId) || null; }
function drvOpenTrip(driverId){ return (S.trips||[]).find(t => t.driverId === driverId && !t.end) || null; }
function drvTodayTrips(driverId){ return (S.trips||[]).filter(t => t.driverId === driverId && t.date === dkey()); }
function drvState(d){
  const t = drvOpenTrip(d.id);
  if(t) return {cls:'go', txt:'على مشوار', trip:t};
  const c = drvCar(d.id);
  if(c && c.status === 'صيانة') return {cls:'done', txt:'مش شغال', trip:null};
  return {cls:'maint', txt:'واقف', trip:null};
}
function drvKmToday(driverId){ return drvTodayTrips(driverId).reduce((a,t) => a + (Number(t.km) || 0), 0); }
function drvHoursToday(driverId){
  return drvTodayTrips(driverId).reduce((a,t) => a + (t.start && t.end ? Math.max(0, (Number(t.end.split(':')[0]) * 60 + Number(t.end.split(':')[1])) - (Number(t.start.split(':')[0]) * 60 + Number(t.start.split(':')[1]))) / 60 : 0), 0);
}
function drvMonth(driverId){
  const m = monthKey();
  const list = (S.trips||[]).filter(t => t.driverId === driverId && String(t.date||'').slice(0,7) === m);
  return {n: list.length, km: list.reduce((a,t) => a + (Number(t.km)||0), 0)};
}

function scrDrivers(){
  const f = V.drvFilter || 'الكل';
  const rows = S.drivers.map(d => ({d, st: drvState(d), car: drvCar(d.id)}));
  const onTrip = rows.filter(x => x.st.trip).length;
  const shown = f === 'الكل' ? rows : f === 'على مشوار' ? rows.filter(x => x.st.trip) : f === 'واقف' ? rows.filter(x => !x.st.trip && x.st.txt === 'واقف') : rows.filter(x => x.st.txt === 'مش شغال');
  return `
  <div class="hdr"><div><h1>السواقين</h1><div class="sub">${S.drivers.length} سواقين · ${onTrip} على مشاوير</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/behaviour">${I.chart}</a></div></div>
  <div class="chips">${['الكل','على مشوار','واقف','مش شغال'].map(k => `<button class="chip ${k === f ? 'on' : ''}" onclick="A.drvFilter('${esc(k)}')">${esc(k)}</button>`).join('')}</div>
  ${shown.length ? shown.map(({d, st, car}) => `
    <div class="card" onclick="A.go('#/driver/${d.id}')">
      <div class="split"><div class="drv" style="flex:1;gap:10px"><div class="av">${esc(initial(d.name))}</div><div><div class="nm">${esc(d.name)}</div><div class="ph">${esc(d.phone || '')}</div></div></div><span class="st ${st.cls}">${st.txt}</span></div>
      <div class="hr"></div>
      <div class="split"><span class="k">${car ? esc(car.plate) + ' · ' + esc(car.site || '—') : 'مفيش عربية مربوطة'}</span>
        <span class="v" style="font-size:12.5px">${st.trip ? 'من ' + t12(st.trip.start) : 'مفيش مشوار مفتوح'}</span></div>
    </div>`).join('') : `<div class="card"><div class="empty">مفيش سواقين بالفلتر ده</div></div>`}
  <div class="note">${I.pin}<span>الحالة والوقت من مشوار مفتوح على موبايل السواق — لو التطبيق مقفول مفيش تحديث.</span></div>`;
}

function scrDriver(driverId){
  const d = S.drivers.find(x => x.id === driverId) || S.drivers[0];
  if(!d) return `<div class="card"><div class="empty">السواق مش موجود</div></div>`;
  const car = drvCar(d.id);
  const st = drvState(d);
  const trips = drvTodayTrips(d.id);
  const km = drvKmToday(d.id);
  const hrs = drvHoursToday(d.id);
  const mo = drvMonth(d.id);
  const brake = Number((car && car.brake) || 12);
  return `
  <div class="hdr"><div><h1>${esc(d.name)}</h1><div class="sub">${car ? esc(car.plate) + ' · ' + esc(st.txt) : esc(st.txt)}</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/drivers">${I.back}</a></div></div>
  <div class="hero">
    <div class="hero-top"><span class="hero-chip" style="background:rgba(47,191,168,.22);color:#8FE3D4">${I.check} ${esc(st.txt)}</span><span class="hero-lbl">${st.trip ? 'بدأ ' + t12(st.trip.start) : 'مفيش مشوار مفتوح'}</span></div>
    <div style="display:flex;align-items:center;gap:12px;margin-top:13px">
      <div style="width:54px;height:54px;border-radius:18px;background:rgba(255,255,255,.1);display:grid;place-items:center;flex:0 0 auto;font-size:19px;font-weight:800">${esc(initial(d.name))}</div>
      <div style="flex:1"><div style="font-size:19px;font-weight:800">${esc(d.name)}</div><div style="font-size:12.5px;color:#9FB4C9;font-weight:600;margin-top:4px">${car ? esc(car.name) + ' · ' + esc(car.plate) : 'مفيش عربية'}</div></div>
    </div>
    <div style="display:flex;justify-content:space-between;margin-top:15px;padding-top:12px;border-top:1px solid rgba(255,255,255,.12)">
      <div><div style="font-size:11.5px;color:#9FB4C9;font-weight:600">الموقع الحالي</div><div style="font-size:14px;font-weight:800;margin-top:3px">${esc(car ? (car.site || '—') : '—')}</div></div>
      <div style="text-align:left"><div style="font-size:11.5px;color:#9FB4C9;font-weight:600">آخر تحديث</div><div style="font-size:14px;font-weight:800;margin-top:3px">${esc(car ? (car.last || '—') : '—')}</div></div>
    </div>
  </div>
  <div class="stats" style="grid-template-columns:1fr 1fr 1fr">
    <div class="stat"><div class="lbl">مشاوير النهاردة</div><div class="val">${trips.length}</div></div>
    <div class="stat"><div class="lbl">كم</div><div class="val">${fmt(km)}</div></div>
    <div class="stat teal"><div class="lbl">ساعات</div><div class="val">${hrs.toFixed(1)}<small>س</small></div></div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14.5px">السلوك النهاردة</b><span class="mini">من موبايل السواق</span></div>
    <div class="empty" style="padding:14px 0">مفيش قراءات سرعة أو فرملة لسه. الأحداث دي بتيجي من تتبع GPS وحساس الموبايل جوه مشوار مفتوح — والتتبع لسه مش متشغّل.</div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14.5px">حد الفرملة العنيفة</b><button class="link" onclick="A.brakeSet('${car ? car.id : ''}')">تعديل</button></div>
    <div class="split"><span class="k">الحد</span><span class="v">${brake} كم/س في الثانية</span></div>
    <div class="hr"></div>
    <div class="split"><span class="k">بيتطبق على</span><span class="v" style="font-size:12.5px">${car ? esc(car.plate) + ' · ' + esc(car.name) : '—'}</span></div>
    <div class="hr"></div>
    <div class="split"><span class="k">القياس الممكن دلوقتي</span><span class="v" style="font-size:12.5px">سرعة GPS كل ثانية</span></div>
    <div class="hr"></div>
    <div class="split"><span class="k">الحساس (أدق)</span><span class="pill-soft">مع بناء APK</span></div>
    <div class="mini" style="margin-top:9px">الحد بيتظبط لكل عربية لوحدها. الموبايل لازم يبقى متثبت — أي نقلة أو وقوع يتحسب فرملة بالغلط.</div>
  </div>
  <div class="sec"><h2>مشاوير النهاردة</h2><span class="hint">${trips.length}</span></div>
  ${trips.length ? `<div class="tl">${trips.map(t => {
    const site = S.sites.find(x => x.id === t.siteId) || {};
    return `<div class="tl-row"><div class="tl-dot ${t === trips[0] ? 'live' : 'done'}"></div>
      <div class="card" style="padding:12px 13px"><div class="split"><div style="display:flex;align-items:center;gap:7px">${statusChip(t.status)}<b style="font-size:14px">${esc(t.siteName || site.name || '—')}</b></div><span class="money">${fmt(t.km || 0)}</span></div>
      <div class="split" style="margin-top:7px"><span class="s" style="font-size:11.5px;color:var(--muted);font-weight:600">${t12(t.start)}${t.end ? ' ← ' + t12(t.end) : ' · مفتوح'}</span><span class="mini">${shortD(t.date)}</span></div></div></div>`;
  }).join('')}</div>` : `<div class="card"><div class="empty">مفيش مشاوير النهاردة</div></div>`}
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14.5px">الشهر</b><span class="mini">${esc(monthName())}</span></div>
    <div class="split"><span class="k">المشاوير والمسافة</span><span class="v">${mo.n} مشوار · ${fmt(mo.km)} كم</span></div>
  </div>
  <div class="note">${I.bell}<span>السرعة والوقوف من GPS الموبايل، والفرملة من حساس الموبايل — التلاتة والتطبيق مفتوح في المشوار. «المحرك داير» مش مقروء: إحنا بس عارفين إن المشوار مفتوح.</span></div>`;
}

function scrBehaviour(){
  const m = monthKey();
  const rows = S.drivers.map(d => {
    const mo = drvMonth(d.id);
    return {d, km: mo.km, n: mo.n, car: drvCar(d.id)};
  }).sort((a,b) => b.km - a.km);
  const maxKm = Math.max(1, ...rows.map(x => x.km));
  const totalKm = rows.reduce((a,x) => a + x.km, 0);
  return `
  <div class="hdr"><div><h1>سلوك السواقة</h1><div class="sub">${esc(monthName())} · ${S.drivers.length} سواقين</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/drivers">${I.back}</a></div></div>
  <div class="hero">
    <div class="hero-top"><span class="hero-chip" style="background:rgba(255,255,255,.16)">${I.cal} ${esc(monthName())} ${monthKey().slice(0,4)}</span><span class="hero-lbl">${S.drivers.length} سواقين</span></div>
    <div class="hero-num"><b>${fmt(totalKm)}</b><span>كم الشهر</span></div>
    <div class="bar"><i style="width:${totalKm ? 74 : 0}%"></i></div>
    <div class="hero-foot"><span>مفيش قراءات فرملة لسه</span><span>${S.trips.filter(t => String(t.date||'').slice(0,7) === m).length} مشوار</span></div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:11px"><b style="font-size:14.5px">المسافة لكل سواق</b><span class="mini">${esc(monthName())}</span></div>
    <div class="hbars">${rows.map(x => `<div class="hb"><div class="nm">${esc(x.d.name)}</div><div class="track"><i style="width:${Math.max(3, Math.round(x.km / maxKm * 100))}%"></i></div><div class="vv">${fmt(x.km)}</div></div>`).join('')}</div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14.5px">حد الفرملة العنيفة</b><span class="mini">لكل عربية</span></div>
    ${S.cars.map(c => `<div class="split" style="margin-bottom:9px"><span class="k">${esc(c.plate)} ${esc(c.name.replace('تويوتا ','').replace('هيونداي ','').replace('ميتسوبيشي ',''))}</span>
      <span class="v" style="font-size:12.5px">${Number(c.brake || 12)} كم/س/ث</span></div>`).join('')}
    <div class="hr"></div>
    <div class="split"><span class="k">القياس دلوقتي</span><span class="v" style="font-size:12.5px">سرعة GPS كل ثانية</span></div>
    <div class="mini" style="margin-top:9px">الحساس أدق وبيتفعّل مع بناء APK. الموبايل لازم يبقى متثبت، وإلا أي نقلة تتحسب فرملة.</div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:11px"><b style="font-size:14.5px">التفصيل</b><span class="mini">${esc(monthName())}</span></div>
    <table class="tbl">
      <tr><th>السواق</th><th>مشاوير</th><th>كم</th><th>سرعة</th><th>فرملة</th><th>تقييم</th></tr>
      ${rows.map(x => `<tr><td class="n">${esc(x.d.name)}</td><td>${x.n}</td><td>${fmt(x.km)}</td><td class="mut">—</td><td class="mut">—</td>
        <td><span class="st ${x.km >= 200 ? 'maint' : 'go'}" style="height:22px;font-size:11px">${x.km >= 200 ? 'مسافات طويلة' : 'هادي'}</span></td></tr>`).join('')}
    </table>
  </div>
  <div class="note">${I.bell}<span>كل أرقام السرعة والفرملة بتيجي من موبايل السواق في مشوار مفتوح، ولسه مش متشغّلة. اللي فوق مسافات ومشاوير من سجل التطبيق.</span></div>`;
}


/* ================= المناطق (11) ================= */
const ZONE_TYPES = ['مخزن', 'موقع عمل', 'منطقة ممنوعة'];
let ZN = null;

function zoneTypeCls(t){ return t === 'منطقة ممنوعة' ? 'red' : t === 'مخزن' ? 'ink' : 'ink'; }
function zoneScopeText(z){
  if(z.scope === 'cars' && (z.carIds||[]).length){
    const names = z.carIds.map(id => { const c = S.cars.find(x => x.id === id); return c ? c.plate : ''; }).filter(Boolean);
    return names.length === 1 ? 'عربية واحدة · ' + names[0] : names.length + ' عربيات · ' + names.slice(0,2).join('، ');
  }
  return 'كل العربيات';
}
function initZN(){
  ZN = {name:'', type:'موقع عمل', radius:600, scope:'all', carIds:[], enter:true, exit:true};
}
function scrZones(){
  const all = S.zones || [];
  const f = V.zoneFilter || 'الكل';
  const shown = f === 'الكل' ? all : all.filter(z => z.type === f);
  return `
  <div class="hdr"><div><h1>المناطق</h1><div class="sub">${all.length} مناطق · ${all.filter(z => z.enter || z.exit).length} عليها تنبيه</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/zones/new">${I.plus}</a></div></div>
  <div class="chips">${['الكل'].concat(ZONE_TYPES).map(k => `<button class="chip ${k === f ? 'on' : ''}" onclick="A.zoneFilter('${esc(k)}')">${esc(k)}</button>`).join('')}</div>
  ${shown.length ? shown.map(z => {
    const bad = z.type === 'منطقة ممنوعة';
    const pin = pinFor('z:' + z.id);
    return `<div class="card" ${bad ? 'style="border-right:4px solid var(--red)"' : ''}>
      <div class="split"><div style="display:flex;align-items:center;gap:9px">
        <div class="ic2" style="width:38px;height:38px;border-radius:12px;background:${bad ? 'var(--red-soft)' : '#EEF2F8'};color:${bad ? 'var(--red)' : 'var(--ink2)'};display:grid;place-items:center">${I.pin}</div>
        <div><div style="font-size:14.5px;font-weight:800">${esc(z.name)}</div><div class="mini">${esc(z.type)} · ${esc(zoneScopeText(z))} · ${fmt(z.radius)} م</div></div></div>
        <span class="st ${bad ? 'warn' : 'go'}">${bad ? 'ممنوعة' : 'شغالة'}</span></div>
      <div class="hr"></div>
      <div class="split"><span class="k">تنبيه الدخول</span><span class="pill-soft" style="${z.enter ? 'background:var(--teal-soft);color:var(--teal-ink)' : ''}">${z.enter ? 'مفتوح' : 'مقفول'}</span></div>
      <div class="split" style="margin-top:8px"><span class="k">تنبيه الخروج</span><span class="pill-soft" style="${z.exit ? 'background:var(--teal-soft);color:var(--teal-ink)' : ''}">${z.exit ? 'مفتوح' : 'مقفول'}</span></div>
      <div class="split" style="margin-top:9px"><span class="mini">${pin ? 'المركز متحدد على الخريطة' : 'المركز لسه مش متحدد'}</span>
        <span style="display:flex;gap:12px">${pin ? '' : `<button class="link" onclick="A.zoneCenter('${z.id}')">حدد المركز</button>`}<button class="del-link" onclick="A.zoneDel('${z.id}')">حذف</button></span></div>
    </div>`;
  }).join('') : `<div class="card"><div class="empty">مفيش مناطق بالفلتر ده</div></div>`}
  <div class="note">${I.bell}<span>التنبيه بيوصل لما موبايل السواق يبعت موقعه وهو في مشوار مفتوح. لو التطبيق مقفول، مفيش موقع بيتبعت ومفيش تنبيه.</span></div>
  <button class="btn ghost" style="margin-bottom:14px" onclick="A.go('#/zonealerts')">${I.bell} تنبيهات المناطق</button>
  <button class="btn primary" style="margin-bottom:14px" onclick="A.go('#/zones/new')">${I.plus} أضف منطقة</button>`;
}

function scrZoneForm(){
  if(!ZN) initZN();
  return `
  <div class="hdr"><div><h1>منطقة جديدة</h1><div class="sub">المركز ونصف القطر والعربيات</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/zones">${I.x}</a></div></div>
  <div class="card">
    <div class="field"><label>اسم المنطقة</label><input value="${esc(ZN.name)}" placeholder="نسر 2" onchange="A.zoneSet('name',this.value)"></div>
    <div class="field"><label>نوعها</label>
      <div class="eq-chips">${ZONE_TYPES.map(k => {
        const on = ZN.type === k;
        const st = on ? (k === 'منطقة ممنوعة' ? 'background:var(--red-soft);color:var(--red)' : 'background:var(--ink);color:#fff') : '';
        return `<span class="eq" style="${st}" onclick="A.zoneSet('type','${esc(k)}')">${esc(k)}</span>`;
      }).join('')}</div>
    </div>
    <div class="field"><label>نصف القطر</label>
      <div class="eq-chips">${[300, 600, 800, 1500].map(r => `<span class="eq" style="${Number(ZN.radius) === r ? 'background:var(--ink);color:#fff' : ''}" onclick="A.zoneRadius(${r})">${fmt(r)} م</span>`).join('')}</div>
      <input type="number" inputmode="numeric" value="${ZN.radius}" placeholder="بالمتر" onchange="A.zoneSet('radius',this.value)" style="margin-top:9px">
    </div>
    <div class="field"><label>تنطبق على</label>
      <div class="eq-chips">
        <span class="eq" style="${ZN.scope === 'all' ? 'background:var(--ink);color:#fff' : ''}" onclick="A.zoneSet('scope','all')">كل العربيات</span>
        <span class="eq" style="${ZN.scope === 'cars' ? 'background:var(--ink);color:#fff' : ''}" onclick="A.zoneSet('scope','cars')">عربيات مختارة</span>
      </div>
      ${ZN.scope === 'cars' ? `<button class="pick" style="margin-top:9px" onclick="A.zoneCars()"><div class="ic">${I.car}</div>
        <div style="flex:1"><div class="t1">${(ZN.carIds||[]).length ? ZN.carIds.length + ' عربيات مختارة' : 'اختار العربيات'}</div><div class="t2s">اضغط لتعديل الاختيار</div></div><div class="chev">${I.back}</div></button>` : ''}
    </div>
  </div>
  <div class="card">
    <div class="split" style="margin-bottom:10px"><b style="font-size:14px">التنبيهات</b><span class="mini">لما العربية تدخل أو تخرج</span></div>
    <div class="split"><span class="k">تنبيه الدخول</span><span class="pill-soft" style="${ZN.enter ? 'background:var(--teal-soft);color:var(--teal-ink)' : ''}" onclick="A.zoneToggle('enter')">${ZN.enter ? 'مفتوح' : 'مقفول'}</span></div>
    <div class="split" style="margin-top:10px"><span class="k">تنبيه الخروج</span><span class="pill-soft" style="${ZN.exit ? 'background:var(--teal-soft);color:var(--teal-ink)' : ''}" onclick="A.zoneToggle('exit')">${ZN.exit ? 'مفتوح' : 'مقفول'}</span></div>
  </div>
  <div class="note">${I.bell}<span>التنبيه بيتبعت لما موبايل السواق يبعت موقعه في مشوار مفتوح. المركز بيتحدد على الخريطة بعد الحفظ.</span></div>
  <div class="savebar"><button class="btn primary" onclick="A.zoneSave()">${I.check} حفظ المنطقة</button></div>
  <div style="height:80px"></div>`;
}

function scrZoneAlerts(){
  return `
  <div class="hdr"><div><h1>تنبيهات المناطق</h1><div class="sub">النهاردة · مفيش تنبيهات</div></div>
    <div class="hdr-actions"><a class="icon-btn" href="#/zones">${I.back}</a></div></div>
  <div class="card"><div class="empty">مفيش تنبيهات دخول أو خروج لسه. التنبيهات دي بتتولد من موقع موبايل السواق جوه مشوار مفتوح — والتتبع لسه مش متشغّل، فمفيش قراءات موقع تتحسب عليها.</div></div>
  <div class="note">${I.bell}<span>التنبيه بيتبعت في نفس اللحظة اللي الموقع بيوصل فيها. لو الموبايل أو التطبيق مقفول، مفيش تنبيه — والسجل بيبان فيه آخر موقع معروف بدل الوقت.</span></div>`;
}

/* ================= init ================= */
S = load();
window.addEventListener('hashchange', render);
/* أول فتح: مفيش جلسة محفوظة → شاشة الدخول. بعد كده بيفتح على الرئيسية على طول. */
let _hasSess = false;
try{ _hasSess = !!(window.FleetCloud && FleetCloud.hasSession && FleetCloud.hasSession()); }catch(e){}
let _loggedOut = false;
try{ _loggedOut = localStorage.getItem(LOGOUT_KEY) === '1'; }catch(e){}
if(_loggedOut || !_hasSess) history.replaceState(null, '', '#/login');
else if(!location.hash) history.replaceState(null, '', '#/home');
render();
window.addEventListener('error', e => {
  try{ if(e && e.message) toast('خطأ: ' + String(e.message).slice(0, 90)); }catch(_){}
});
window.addEventListener('unhandledrejection', e => {
  try{ const m = (e && e.reason && (e.reason.message || e.reason)) || ''; if(m) toast('خطأ: ' + String(m).slice(0, 90)); }catch(_){}
});
setTimeout(bootCloud, 30);
})();
