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
  out:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H15"/><path d="M18 12H9.5"/><path d="m15.5 8.5 3.5 3.5-3.5 3.5"/></svg>',
  file:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6.5 3.5h7L18 8v12.5H6.5z"/><path d="M13.5 3.5V8H18"/></svg>',
  dots:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  filter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 8h16M7 12h10M10 16h4"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.9 12.2h8.6L17.2 7"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>'
};

/* ================= store ================= */
const IS_TEST = location.search.indexOf('selftest') >= 0;
const KEY = IS_TEST ? 'fleet.selftest' : 'fleet.v2';
/* علامة إنه خرج بنفسه: بعد كده شاشة الدخول هي أول حاجة يشوفها، مش التطبيق */
const LOGOUT_KEY = 'fleet.loggedOut';
let S = null;

function emptyState(){
  return {cars:[], drivers:[], sites:[], trips:[], overtime:[], pins:{sb:null, sites:{}},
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
const V = {carFilter:'الكل', q:'', tripFilter:'today', otFilter:'today', carTab:'trips', track:'c1'};

function parseHash(){
  const h = (location.hash || '#/home').replace(/^#\/?/, '');
  const p = h.split('/').filter(Boolean);
  if(!p.length) return {name:'home'};
  if(p[0] === 'car') return {name:'car', id:p[1]};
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
  app.innerHTML = html;
  const isLogin = r.name === 'login';
  document.body.classList.toggle('login-mode', isLogin);
  app.classList.toggle('login-mode', isLogin);
  document.body.classList.toggle('has-savebar', r.name === 'new');
  app.classList.remove('fade'); void app.offsetWidth; app.classList.add('fade');
  renderDock(tab);
  window.scrollTo(0, 0);
  if(r.name === 'map') setTimeout(() => drawTripMap(r.id), 40);
  if(r.name === 'pin') setTimeout(() => drawPinMap(r.id), 40);
  if(r.name === 'map' || r.name === 'pin') setTimeout(bindMapSheet, 60);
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
function scrTrack(){
  const head = `<div class="hdr"><div><h1>التتبع</h1><div class="sub">آخر مكان ووقت مسجّل لكل عربية</div></div></div>`;
  const note = `<div class="note" style="margin-bottom:12px">${I.pin}<div>التتبع اللحظي بالـGPS هيتوصل بأجهزة الشركة المركّبة في العربيات. اللي تحت هو آخر مكان ووقت مسجّل من المشاوير والأذون.</div></div>`;
  if(!S.cars.length){
    return head + note + `<div class="card"><div class="empty">مفيش عربيات — ضيفها من تبويب العربيات</div></div>`;
  }
  const stamp = t => (t.date || '') + ' ' + (t.start || '');
  const cardOf = c => {
    const d = drv(c.driverId);
    const lastT = S.trips.filter(t => t.carId === c.id).sort((a,b) => (stamp(a) < stamp(b) ? 1 : -1))[0];
    const place = lastT ? siteNameOf(lastT) : ((c.site && c.site !== '—') ? c.site : null);
    const when = lastT ? {d:lastT.date, t:lastT.start} : ((c.last && c.last !== '—') ? {d:null, t:c.last} : null);
    const whenTxt = when
      ? 'آخر تحديث ' + t12(when.t) + (when.d && when.d !== dkey() ? ' · ' + shortDate(when.d) : '')
      : 'مفيش تحديث مسجّل';
    return `<div class="card">
      <div class="ot-row">
        <div class="av" style="background:var(--teal-soft);color:var(--teal-ink)">${I.car}</div>
        <div class="ot-main">
          <div class="ot-nm">${esc(c.name)} · ${esc(c.plate)}</div>
          <div class="ot-sub">${esc(d.name)}${place ? ' · آخر مكان: ' + esc(place) : ' · مفيش مكان مسجّل'}</div>
          <div class="ot-sub">${esc(whenTxt)}</div>
        </div>
        <span class="st ${statusCls(c.status)}">${esc(stLabel(c.status))}</span>
      </div>
    </div>`;
  };
  const onRoad = S.cars.filter(c => c.status === 'شغالة');
  const rest = S.cars.filter(c => c.status !== 'شغالة');
  let html = head + note;
  if(onRoad.length) html += `<div class="sec"><h2>على الطريق</h2><span class="hint">${onRoad.length}</span></div>` + onRoad.map(cardOf).join('');
  if(rest.length) html += `<div class="sec"><h2>باقي العربيات</h2><span class="hint">${rest.length}</span></div>` + rest.map(cardOf).join('');
  return html + '<div style="height:8px"></div>';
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
      <div class="lg-note">بياناتك على سيرفر الشركة</div>
    </div>
    <div class="lg-foot">مش عندك حساب؟ <b>كلّم مسؤول الشركة</b></div>
  </div>`;
}

/* ================= account ================= */
function scrMe(){
  const me = S.settings.me;
  const rows1 = [
    ['العربيات والسواقين', `${S.cars.length} عربيات · ${S.drivers.length} سواقين`, 'car', "A.go('#/cars')"],
    ['المواقع', `${S.sites.length} مواقع مسجلة`, 'pin', "A.sitesSheet()"],
    ['الاتصال بالسيرفر', CLOUD.mode === 'cloud' ? ('متصل · ' + (CLOUD.email || '')) : CLOUD_MSG, 'wifi', "A.cloudSheet()", CLOUD.mode === 'cloud' ? 'متصل' : 'محلي'],
    ['ربط أجهزة التتبع', 'بيانات الشركة لسه مش متسجلة', 'wifi', "A.trackInfo()", 'هيتربط'],
    ['إعدادات السهر والوقت الإضافي', `بداية الوقت الإضافي ${t12(S.settings.otStart)}`, 'clock', "A.otSettings()"],
    ['التنبيهات', 'مشاوير · سهر · صيانة', 'bell', "A.notify()"]
  ];
  const rows2 = [
    ['النسخ الاحتياطي', 'نسخة على الموبايل', 'file', "A.backup()"],
    ['عن البرنامج', `الإصدار ${S.settings.version}`, 'dots', "A.about()"]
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
  search(v){ V.q = v; render(); const el = $('#q'); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(e){} } },
  carFilter(f){ V.carFilter = f; render(); },
  tripFilter(f){ V.tripFilter = f; render(); },
  otFilter(f){ V.otFilter = f; render(); },
  carTab(t){ V.carTab = t; render(); },
  pickTrack(id){ V.track = id; render(); },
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
    const idle = () => setBtn('استخدم مكاني الحالي', false);
    if(!navigator.geolocation){ idle(); return msg('الموبايل ده مش بيدعم تحديد الموقع — حدد المكان بإيدك من الخريطة.', 'warn'); }
    const blocked = 'اللوكيشن مقفول للتطبيق. افتح إعدادات الموبايل ← التطبيقات ← Fleet ← الأذونات ← الموقع، واسمح له، وبعدها جرّب تاني. وتقدر تحدد المكان بإيدك من غير لوكيشن.';
    if(navigator.permissions && navigator.permissions.query){
      navigator.permissions.query({name:'geolocation'}).then(st => {
        if(st && st.state === 'denied'){ idle(); msg(blocked, 'warn'); }
      }).catch(() => {});
    }
    /* حارس وقت: لو الموبايل ما ناداش أي callback خالص (بيحصل في WebView)،
       الزرار ميفضلش واقف على «بحدد مكانك…» للأبد — لازم تطلع رسالة في الآخر. */
    let settled = false, guard = null;
    const finish = () => { settled = true; if(guard) clearTimeout(guard); idle(); };
    guard = setTimeout(() => {
      if(settled) return;
      settled = true;
      idle();
      msg('الموبايل ما ردّش على طلب الموقع. اتأكد إن اللوكيشن مفتوح من الشريط العلوي للموبايل، وجرّب تاني — أو حدد المكان بإيدك من الخريطة.', 'warn');
    }, 30000);

    const ok = pos => {
      if(settled) return;
      finish();
      const lat = pos.coords.latitude, lng = pos.coords.longitude;
      const acc = Math.round(pos.coords.accuracy || 0);
      pinFix = {lat, lng};
      if(activeMap){
        const L = window.L;
        centerOnFix(activeMap, lat, lng, 17);
        if(!myDot){ myDot = L.circleMarker([lat, lng], {radius:7, color:'#fff', weight:3, fillColor:'#1D7AF3', fillOpacity:1, interactive:false}).addTo(activeMap); }
        else { myDot.setLatLng([lat, lng]); }
      }
      /* رسالة قصيرة سطر واحد: لو طالت بتدفع الشيت لفوق ويغطي العلامة اللي في النص */
      msg('تم تحديد مكانك' + (acc ? ' (دقة ' + acc + ' متر)' : '') + ' — دوس «تأكيد المكان».', 'ok');
      if(!activeMap) return;
      setTimeout(() => {
        if(!activeMap) return;
        activeMap.invalidateSize({pan:false});
        centerOnFix(activeMap, lat, lng, 17);
      }, 60);
    };
    /* خطوتين: الأول دقة عالية ومهلة قصيرة (زي ما الموبايل بيطلب)، ولو فشلت
       بنجرّب دقة عادية بمهلة أطول — دي اللي بتنجح جوه المباني وفي الأماكن المغطاة. */
    const second = err => {
      if(settled) return;
      if(err && err.code === 1){ finish(); return msg(blocked, 'warn'); }
      msg('بندوّر على مكانك بطريقة تانية… استنى شوية.', '');
      navigator.geolocation.getCurrentPosition(ok, e2 => {
        if(settled) return;
        finish();
        if(e2 && e2.code === 1) msg(blocked, 'warn');
        else if(e2 && e2.code === 2) msg('مش قادر أوصل للوكيشن — اتأكد إن اللوكيشن مفتوح من الشريط العلوي للموبايل، وجرّب تاني. أو حدد المكان بإيدك.', 'warn');
        else msg('الموبايل خد وقت أطول من المسموح في تحديد المكان. جرّب تاني، أو حدد المكان بإيدك من الخريطة.', 'warn');
      }, {enableHighAccuracy:false, timeout:15000, maximumAge:60000});
    };
    setBtn('بحدد مكانك…', true);
    msg('بندوّر على مكانك… لو الموبايل سألك عن الإذن اضغط «سماح».', '');
    navigator.geolocation.getCurrentPosition(ok, second, {enableHighAccuracy:true, timeout:9000, maximumAge:0});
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
    const blob = new Blob([JSON.stringify(S, null, 1)], {type:'application/json'});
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
      CLOUD.mode = 'cloud'; CLOUD.reason = ''; CLOUD.email = email; CLOUD_MSG = 'متصل بالسيرفر';
      S = Object.assign({}, S, FleetCloud.mapAll(r.data));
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
    CLOUD.mode = 'cloud'; CLOUD.reason = ''; CLOUD.email = LG.email; CLOUD_MSG = 'متصل بالسيرفر';
    S = Object.assign({}, S, FleetCloud.mapAll(r.data));
    if(!S.settings) S.settings = load().settings;
    try{ localStorage.removeItem(LOGOUT_KEY); }catch(e){}
    LG.email = ''; LG.pass = ''; LG.err = ''; LG.kind = '';
    FleetCloud.onRemote = data => { S = Object.assign({}, S, data); render(); };
    location.hash = '#/home'; render(); toast('متصل — البيانات بقت من السيرفر');
  },
  async cloudOut(){
    await FleetCloud.signOut();
    CLOUD.mode = 'local'; CLOUD.reason = 'no-session'; CLOUD.email = ''; CLOUD_MSG = cloudMsg('no-session');
    try{ localStorage.setItem(LOGOUT_KEY, '1'); }catch(e){}
    LG.email = ''; LG.pass = ''; LG.err = ''; LG.kind = '';
    closeSheet(); location.hash = '#/login'; render();
  },
  logout(){
    confirmSheet('تسجيل خروج', 'هتخرج من حساب الشركة على الجهاز ده. بيانات الموبايل مش هتتمسح، وتقدر تدخل تاني بنفس الحساب في أي وقت.', async () => {
      try{ if(window.FleetCloud) await FleetCloud.signOut(); }catch(e){}
      CLOUD.mode = 'local'; CLOUD.reason = 'no-session'; CLOUD.email = ''; CLOUD_MSG = cloudMsg('no-session');
      try{ localStorage.setItem(LOGOUT_KEY, '1'); }catch(e){}
      LG.email = ''; LG.pass = ''; LG.err = ''; LG.kind = '';
      location.hash = '#/login'; render();
    });
  }
};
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
let _ml = null;
/* الخريطة الداكنة بتترسم بملفات vector من OpenFreeMap (مجاني ومن غير مفتاح) عن طريق
   maplibre — بنحمّله من CDN بنسخة مثبّتة عشان مفيش ملف كبير يتنسخ باليد.
   لو مش راضي يتحمل، بنكمل ببلاطات Esri الداكنة. */
const ML_VER = '4.7.1';
const ML_JS = 'https://cdn.jsdelivr.net/npm/maplibre-gl@' + ML_VER + '/dist/maplibre-gl.js';
const ML_CSS = 'https://cdn.jsdelivr.net/npm/maplibre-gl@' + ML_VER + '/dist/maplibre-gl.css';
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
  return key.slice(2) || 'الموقع';
}
function distKm(a, b){
  const R = 6371, t = x => x * Math.PI / 180;
  const dLa = t(b.lat - a.lat), dLo = t(b.lng - a.lng);
  const h = Math.sin(dLa/2)**2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLo/2)**2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/* بلاطات الخريطة: صور جوية Esri + أسماء الشوارع والأماكن فوقها (D2) — مجانية ومن غير مفتاح.
   MAP_MIN = أقل تكبير مسموح (لازم يفضل ١١ عشان المسافات الطويلة تبان كاملة).
   الخريطة بتفتح على ١٣ — تحت كده الصورة الجوية في الدلتا بتبقى بلوكات كبيرة باهتة
   وبتشبه خريطة شوارع، وده كان سبب إن الخريطة تطلع «مش صور جوية». */
const MAP_MIN = 11;
const MAP_HOME = [30.0444, 31.2357];
/* خريطة داكنة زي أوبر: Esri Canvas/Dark Gray — مجانية ومن غير مفتاح.
   أسماء الأماكن والشوارع مش من بلاطات الخريطة (البلاطات بتحط خطها العربي التخين
   وبتحط أيقونات مواصلات)، بنرسمها إحنا من بيانات OpenStreetMap بخط إنجليزي رفيع. */
const MAP_BASE = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const MAP_ATTR = '© OpenStreetMap contributors · OpenFreeMap';
function box(map){ return map.getContainer(); }
const MAP_ATTR_ESRI = 'Tiles © Esri — © OpenStreetMap contributors';
function mapTiles(map){
  const L = window.L;
  try{ map.attributionControl.setPrefix(false); }catch(e){}
  const el = box(map);
  /* بنفتح الخريطة فورًا ببلاطات Esri الداكنة (خطة بديلة دائمة)،
     ولما خريطة الـvector تتحمل بنستبدلها في نفس المكان. لو الـCDN مش متاح
     على تليفونه، الخريطة بتفضل شغالة بالبلاطات دي. */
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
function mapLabels(map){
  const box = map.getContainer();
  /* لو الخريطة اتعملت تاني على نفس العنصر، نشيل طبقة الأسماء القديمة الأول */
  box.querySelectorAll('.maplbl-pane').forEach(n => n.remove());
  const pane = document.createElement('div');
  pane.className = 'maplbl-pane';
  box.appendChild(pane);
  try{ map.on('unload', () => { try{ pane.remove(); }catch(e){} }); }catch(e){}
  const draw = () => {
    const W = box.clientWidth, H = box.clientHeight;
    if(!W || !H) return;
    pane.innerHTML = '';
    const rows = window.MAP_LABELS || [];
    if(!rows.length) return;
    const z = map.getZoom();
    const boxRect = box.getBoundingClientRect();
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
      return true;
    };
    let total = 0;
    for(const row of rows){
      if(total >= 30) break;
      if(/^parcel\b/i.test(row[2])) continue;
      const k = row[3];
      if(k === 0){ if(add(row, 'c', minCity[0], minCity[1])) total++; }
      else if(k === 1){ if(add(row, 'd', minDist[0], minDist[1])) total++; }
      else { if(stCount < maxSt && add(row, 's', minSt[0], minSt[1])){ stCount++; total++; } }
    }
  };
  map.on('moveend zoomend resize', draw);
  draw();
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
  loadLeaflet().then(ok => loadMaplibre().then(() => ok)).then(ok => {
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
        map.setView(pts[0], 14);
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
  loadLeaflet().then(ok => loadMaplibre().then(() => ok)).then(ok => {
    if(seq !== mapSeq || !document.body.contains(el)) return;
    if(!ok){ el.innerHTML = '<div class="map-null">الخريطة مش محمّلة — اتأكد من النت</div>'; return; }
    const L = window.L;
    const cur = pinFor(key);
    const start = cur ? [cur.lat, cur.lng] : [30.0444, 31.2357];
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
const CLOUD = {mode:'local', reason:'not-started', email:''};
let CLOUD_MSG = 'البيانات على الموبايل';
function cloudMsg(reason){
  return ({'no-config':'مفيش إعدادات سيرفر', 'no-lib':'مكتبة الاتصال مش محمّلة', 'no-session':'مش مسجّل دخول',
    'no-tables':'الجداول لسه مش متعملة', 'not-member':'الحساب مش مضاف كعضو', 'denied':'الصلاحيات مش مظبوطة',
    'read-failed':'مش قادر يقرأ من السيرفر', 'connect-failed':'مش قادر يوصل للسيرفر'}[reason]) || 'البيانات على الموبايل';
}
async function bootCloud(){
  if(!window.FleetCloud) return;
  let r = null;
  try { r = await FleetCloud.init(); } catch(e){ r = {mode:'local', reason:'connect-failed'}; }
  CLOUD.mode = r.mode || 'local'; CLOUD.reason = r.reason || ''; CLOUD.email = (r.user && r.user.email) || '';
  CLOUD_MSG = CLOUD.mode === 'cloud' ? 'متصل بالسيرفر' : cloudMsg(CLOUD.reason);
  if(CLOUD.mode === 'cloud'){
    try{ localStorage.removeItem(LOGOUT_KEY); }catch(e){}
    if(parseHash().name === 'login'){ location.hash = '#/home'; return; }
  }
  if(CLOUD.mode === 'cloud' && r.data){
    S = Object.assign({}, S, r.data);
    if(!S.settings) S.settings = load().settings;
  }
  FleetCloud.onRemote = data => { S = Object.assign({}, S, data); render(); };
  render();
}
function cloudSheet(){
  const on = CLOUD.mode === 'cloud';
  sheet(`<div class="grab"></div><button class="close" onclick="A.close()">${I.x}</button><h3>الاتصال بالسيرفر</h3>
    <div class="pick" style="margin-bottom:12px"><div class="ic">${I.wifi}</div>
      <div style="flex:1"><div class="t1">${on ? 'متصل' : 'مش متصل'}</div><div class="t2s">${esc(on ? (CLOUD.email || '') : CLOUD_MSG)}</div></div></div>
    ${on ? `<button class="btn ghost" onclick="A.cloudOut()">تسجيل خروج من السيرفر</button>`
      : `<div class="field"><label>الإيميل</label><input id="c_email" type="email" inputmode="email" placeholder="name@example.com" style="direction:ltr;text-align:left"></div>
         <div class="field"><label>الباسورد</label><input id="c_pass" type="password" style="direction:ltr;text-align:left"></div>
         <button class="btn primary" id="c_go" onclick="A.cloudIn()">${I.check} تسجيل الدخول</button>
         <div id="c_err" style="display:none;margin-top:10px;font-size:12.5px;font-weight:800;line-height:1.7;color:#C0392B;background:#FDECEA;border-radius:12px;padding:10px 12px"></div>
         <div class="hint" style="font-size:11.5px;color:var(--muted2);font-weight:600;margin-top:10px">${esc(CLOUD_MSG)} — لحد ما تدخل، التطبيق شغال على بيانات الموبايل.</div>`}`);
}

/* ================= init ================= */
S = load();
window.addEventListener('hashchange', render);
try{ if(localStorage.getItem(LOGOUT_KEY) === '1') history.replaceState(null, '', '#/login'); }catch(e){}
if(!location.hash) history.replaceState(null, '', '#/home');
render();
setTimeout(bootCloud, 30);
})();
