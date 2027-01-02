/* ============================================================
   طبقة الاتصال بـSupabase (مشروع تطبيق العربيات لوحده)
   - مفيش مفاتيح هنا: كلها في config.js
   - المكتبة نفسها محلية (supabase.js) مش من CDN
   - كل طلب عليه timeout، وكل خطأ بيطلع برسالة واضحة
   - لو مفيش إعدادات أو مفيش جلسة أو الجداول لسه مش موجودة:
     التطبيق يفضل شغال على بيانات الموبايل، من غير شاشة بيضا ولا تعليق
   ============================================================ */
(function(){
'use strict';
const cfg = window.FLEET_CONFIG || {};
const hasCfg = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
let sb = null, user = null, mode = 'local', reason = hasCfg ? 'not-started' : 'no-config';
const listeners = [];
const PUSHED_KEY = 'fleet.pushed.v1';
function loadPushed(){ try{ const r = localStorage.getItem(PUSHED_KEY); if(r){ const o = JSON.parse(r); if(o && typeof o === 'object') return o; } }catch(e){} return {}; }
function savePushed(){ try{ localStorage.setItem(PUSHED_KEY, JSON.stringify(pushed)); }catch(e){} }
let pushed = loadPushed(), pushTimer = null, subbed = false, auditCols = true;
/* دور المستخدم: manager | member | driver (عمود role في fleet_members).
   لو العمود لسه ما اتعملش أو القيمة مش معروفة، بنعتبره مدير — عشان مفيش شغل يقف. */
let myRole = 'manager';
let lastPushError = '';
function confirmed(table, id){ return !!pushed[table + ':' + id]; }
function pendingRows(S){
  try{
    const all = rowsOf(S); let n = 0;
    for(const t of Object.keys(all)){
      all[t].forEach(r => { if(isUuid(r.id) && pushed[t + ':' + r.id] === undefined) n++; });
    }
    return n;
  }catch(e){ return 0; }
}
function reportFail(t, msg){
  lastPushError = String(msg || '');
  try{ if(window.FleetCloud && window.FleetCloud.onPushFail) window.FleetCloud.onPushFail(t, lastPushError); }catch(e){}
}
const OPTIONAL = ['fleet_maintenance', 'fleet_fuel', 'fleet_documents', 'fleet_handovers', 'fleet_violations', 'fleet_bookings'];

const T_LIB = 8000;        /* تحميل المكتبة */
const T_AUTH = 15000;      /* تسجيل الدخول */
const T_DATA = 20000;      /* قراءة/كتابة البيانات */

const p2 = v => String(v).padStart(2,'0');
/* الأوقات كلها بتوقيت القاهرة (توقيت الشركة) — مش توقيت الجهاز.
   كده تليفون بمنطقة غلط ما يزوّدش ساعات، ونفس اللحظة تتعرض زي ما هي على أي جهاز. */
const CAIRO_TZ = 'Africa/Cairo';
const _cf = new Intl.DateTimeFormat('en-GB', {timeZone: CAIRO_TZ, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false});
function cairoParts(d){
  const o = {}; for(const p of _cf.formatToParts(d)) o[p.type] = p.value;
  if(o.hour === '24') o.hour = '00';
  return o;
}
function cairoOffsetMin(d){
  const p = cairoParts(d);
  const asUTC = Date.UTC(+p.year, +p.month-1, +p.day, +p.hour, +p.minute, 0);
  return Math.round((asUTC - d.getTime()) / 60000);
}
/* عرض الوقت:
   - توقيت بمنطقة (Z أو +hh:mm) → بنعرضه بتوقيت القاهرة.
   - وقت نضيف من غير منطقة → بناخده زي ما هو (معناه إنه ساعة حيطة أصلاً). */
const hm = ts => {
  if(!ts) return null;
  const s = String(ts).trim();
  const naive = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(s);
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(s);
  if(naive && !hasZone) return naive[4] + ':' + naive[5];
  const d = new Date(s);
  if(isNaN(d.getTime())) return null;
  const p = cairoParts(d);
  return p.hour + ':' + p.minute;
};
/* كتابة الوقت: بنحوّل ساعة الحيطة (توقيت القاهرة) للحظة مطلقة مع منطقة صريحة،
   فالسيرفر يخزّن اللحظة الصح مهما كان توقيت قاعدة البيانات أو الجهاز. */
const iso = (date, t) => {
  if(!date || !t) return null;
  const a = String(t).split(':');
  const y = Number(date.slice(0,4)), mo = Number(date.slice(5,7)), da = Number(date.slice(8,10));
  const hh = Number(a[0] || 0), mi = Number(a[1] || 0);
  const wall = Date.UTC(y, mo - 1, da, hh, mi, 0);
  if(isNaN(wall)) return null;
  let off = cairoOffsetMin(new Date(wall));
  let inst = wall - off * 60000;
  const off2 = cairoOffsetMin(new Date(inst));
  if(off2 !== off){ off = off2; inst = wall - off * 60000; }
  const sg = off >= 0 ? '+' : '-';
  const oh = p2(Math.floor(Math.abs(off)/60)), om = p2(Math.abs(off)%60);
  return date + 'T' + p2(hh) + ':' + p2(mi) + ':00' + sg + oh + ':' + om;
};
const arr = v => Array.isArray(v) ? v : [];

/* ---------- timeout + safe client ---------- */
function withTimeout(p, ms, label){
  return new Promise((res, rej) => {
    let done = false;
    const t = setTimeout(() => { if(!done){ done = true; rej(new Error('timeout:' + label)); } }, ms);
    Promise.resolve(p).then(
      v => { if(!done){ done = true; clearTimeout(t); res(v); } },
      e => { if(!done){ done = true; clearTimeout(t); rej(e); } }
    );
  });
}
function hasStoredSession(){
  try{
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i) || '';
      if(/^sb-.*-auth-token$/.test(k)) return true;
    }
  }catch(e){}
  return false;
}

function libReady(){ return !!(window.supabase && window.supabase.createClient); }

function loadLib(timeout){
  timeout = timeout || T_LIB;
  if(libReady()) return Promise.resolve(true);
  /* supabase.js محلي في index.html. ده احتياطي لو الملف مش موجود */
  return new Promise(res => {
    let done = false;
    const fin = v => { if(!done){ done = true; res(v); } };
    const sc = document.createElement('script');
    /* المكتبة محلية وبتتحمّل أول ما نحتاج السيرفر بس — مش مع فتح التطبيق */
    sc.src = 'supabase.js';
    sc.async = true;
    sc.onload = () => fin(libReady());
    sc.onerror = () => {
      const c = document.createElement('script');
      c.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      c.async = true;
      c.onload = () => fin(libReady());
      c.onerror = () => fin(false);
      document.head.appendChild(c);
    };
    setTimeout(() => fin(libReady()), timeout);
    document.head.appendChild(sc);
  });
}

function client(){
  if(sb) return sb;
  if(!libReady()) return null;
  try{
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY,
      {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:false}});
  }catch(e){ sb = null; }
  return sb;
}

function info(){ return {mode, reason, hasCfg, lib: libReady(), role: myRole, user: user ? {email:user.email, id:user.id} : null}; }

/* ---------- reads ---------- */
async function sel(table, order){
  const q = sb.from(table).select('*');
  const r = order ? await q.order(order, {ascending:false}) : await q;
  if(r.error){
    const c = String(r.error.code || '');
    if(c === '42P01' || c === 'PGRST205' || /does not exist|Could not find the table/i.test(r.error.message || '')) return {error:'no-tables'};
    if(c === '42501' || /permission denied/i.test(r.error.message || '')) return {error:'denied'};
    return {error:'read-failed'};
  }
  return {rows: r.data || []};
}

async function pull(){
  if(!sb || !user) return {error:'no-session'};
  const me = await sel('fleet_members');
  if(me.error) return {error: me.error};
  if(!me.rows.length) return {error:'not-member'};
  try{ const mr = me.rows[0] || {}; myRole = (mr.role === 'member' || mr.role === 'driver') ? mr.role : 'manager'; }
  catch(e){ myRole = 'manager'; }
  const out = {};
  for(const t of ['fleet_cars','fleet_drivers','fleet_sites','fleet_trips','fleet_overtime']){
    const r = await sel(t, t === 'fleet_trips' ? 'trip_date' : null);
    if(r.error) return {error: r.error};
    out[t] = r.rows;
  }
  /* جداول الميزات الجديدة: لو لسه مش متعملة، التطبيق يشتغل من غيرها بدل ما يقف */
  for(const t of OPTIONAL){
    const r = await sel(t);
    out[t] = r.error ? [] : r.rows;
  }
  return {data: out};
}

/* ---------- mapping ---------- */
function mapAll(d){
  const drivers = d.fleet_drivers.map(r => ({id:r.id, name:r.name || '—', phone:r.phone || ''}));
  const sites = d.fleet_sites.map(r => ({id:r.id, name:r.name}));
  const cars = d.fleet_cars.map(r => ({id:r.id, name:r.name, model:r.model || '', plate:r.plate,
    status: r.status === 'في الجراج' ? 'في SB' : r.status,
    driverId:r.driver_id, site: ((r.last_site === 'الجراج' || r.last_site === 'SB') ? 'Sigma Base' : (r.last_site || '—')), last:r.last_seen ? hm(r.last_seen) : '—'}));
  const siteByName = n => { const s = sites.find(x => x.name === n); if(s) return s.id; return null; };
  const trips = d.fleet_trips.map(r => ({
    id:r.id, carId:r.car_id, driverId:r.driver_id,
    siteId:r.site_id || siteByName(r.site_name) || null,
    siteName:r.site_name || '', date:r.trip_date,
    start:hm(r.started_at) || '00:00', end:hm(r.ended_at),
    status:r.status, km:Number(r.km||0), equip:arr(r.equip), notes:r.notes || '',
    docRef: r.doc_id ? {doc_no:r.doc_no, doc_type:r.doc_type} : null, needsCar: !!r.needs_car,
    vehicleNo: r.vehicle_no || '', driverName: r.driver_name || ''
  }));
  const overtime = d.fleet_overtime.map(r => ({id:r.id, driverId:r.driver_id, date:r.ot_date,
    exit:String(r.exit_time||'23:00').slice(0,5), manual: r.manual ? Number(r.hours) : null, note:r.note || '',
    manualBy: r.manual_by || null, manualAt: r.manual_at || null}));
  const maint = arr(d.fleet_maintenance).map(r => ({
    id:r.id, carId:r.car_id, kind:r.kind || 'تاني', title:r.title || '',
    doneOn:String(r.done_on || '').slice(0,10), odo:Number(r.odometer || 0), cost:Number(r.cost || 0),
    workshop:r.workshop || '', notes:r.notes || '', nextKm:Number(r.next_km || 0),
    nextOn:r.next_on ? String(r.next_on).slice(0,10) : '', invoice:r.invoice_url || '', at:r.created_at || ''
  }));
  const fuel = arr(d.fleet_fuel).map(r => ({
    id:r.id, carId:r.car_id, date:String(r.fill_date || '').slice(0,10), odo:Number(r.odometer || 0),
    liters:Number(r.liters || 0), price:Number(r.price || 0), total:Number(r.total || 0),
    station:r.station || '', invoice:r.invoice_url || '', at:r.created_at || ''
  }));
  const docs = arr(d.fleet_documents).map(r => ({
    id:r.id, kind:r.kind || 'رخصة عربية', ownerType:r.owner_type || 'car', ownerId:r.owner_id,
    expiry:String(r.expiry || '').slice(0,10), note:r.note || '', photo:r.photo_url || '', at:r.created_at || ''
  }));
  const handover = arr(d.fleet_handovers).map(r => ({
    id:r.id, carId:r.car_id, kind:r.kind || 'استلام', date:String(r.handover_date || '').slice(0,10),
    time:r.handover_time || '', odo:Number(r.odometer || 0), fuel:r.fuel || '',
    photos:arr(r.photos).filter(p => String(p).indexOf('data:') === 0),
    photoPaths:arr(r.photos).filter(p => String(p).indexOf('data:') !== 0),
    cond:arr(r.condition_tags), note:r.note || '', at:r.created_at || ''
  }));
  const viol = arr(d.fleet_violations).map(r => ({
    id:r.id, carId:r.car_id, date:String(r.violation_date || '').slice(0,10), type:r.kind || 'تاني',
    amount:Number(r.amount || 0), place:r.place || '', no:r.violation_no || '', note:r.note || '',
    paid:!!r.paid, paidOn:r.paid_on ? String(r.paid_on).slice(0,10) : '', at:r.created_at || ''
  }));
  const book = arr(d.fleet_bookings).map(r => ({
    id:r.id, carId:r.car_id || '', driverId:r.driver_id, date:String(r.book_date || '').slice(0,10),
    from:r.time_from || '', to:r.time_to || '', siteName:r.site_name || '', reason:r.reason || '',
    pax:r.pax || '', equip:arr(r.equip), status:r.status || 'مستنية', by:r.decided_by || '', at:r.created_at || ''
  }));
  return {cars, drivers, sites, trips, overtime, maint, fuel, docs, handover, viol, book, settings:null};
}

/* ---------- push (diff) ---------- */
function rowsOf(S){
  const out = {fleet_cars:[], fleet_drivers:[], fleet_sites:[], fleet_trips:[], fleet_overtime:[], fleet_maintenance:[], fleet_fuel:[], fleet_documents:[], fleet_handovers:[], fleet_violations:[], fleet_bookings:[]};
  S.drivers.forEach(d => out.fleet_drivers.push({id:d.id, name:d.name, phone:d.phone || null}));
  S.sites.forEach(s => out.fleet_sites.push({id:s.id, name:s.name}));
  S.cars.forEach(c => out.fleet_cars.push({id:c.id, name:c.name, model:c.model || null, plate:c.plate,
    status:c.status, driver_id:c.driverId || null, last_site:c.site || null}));
  S.trips.forEach(t => out.fleet_trips.push({id:t.id, car_id:t.carId || null, driver_id:t.driverId || null,
    site_id:t.siteId || null, site_name:t.siteName || null, trip_date:t.date, started_at:iso(t.date, t.start),
    ended_at:iso(t.date, t.end), status:t.status, km:Number(t.km||0), equip:t.equip || [], notes:t.notes || null}));
  (S.maint||[]).forEach(m => out.fleet_maintenance.push({id:m.id, car_id:m.carId || null, kind:m.kind || null,
    title:m.title || null, done_on:m.doneOn || null, odometer:Number(m.odo||0) || null, cost:Number(m.cost||0) || null,
    workshop:m.workshop || null, notes:m.notes || null, next_km:Number(m.nextKm||0) || null,
    next_on:m.nextOn || null, invoice_url:m.invoice || null}));
  (S.fuel||[]).forEach(f => out.fleet_fuel.push({id:f.id, car_id:f.carId || null, fill_date:f.date || null,
    odometer:Number(f.odo||0) || null, liters:Number(f.liters||0) || null, price:Number(f.price||0) || null,
    total:Number(f.total||0) || null, station:f.station || null, invoice_url:f.invoice || null}));
  (S.docs||[]).forEach(d => out.fleet_documents.push({id:d.id, kind:d.kind || null, owner_type:d.ownerType || null,
    owner_id:d.ownerId || null, expiry:d.expiry || null, note:d.note || null, photo_url:d.photo || null}));
  (S.handover||[]).forEach(h => out.fleet_handovers.push({id:h.id, car_id:h.carId || null, kind:h.kind || null,
    handover_date:h.date || null, handover_time:h.time || null, odometer:Number(h.odo||0) || null, fuel:h.fuel || null,
    photos:(h.photoPaths || []).filter(Boolean), condition_tags:h.cond || [], note:h.note || null}));
  (S.viol||[]).forEach(v => out.fleet_violations.push({id:v.id, car_id:v.carId || null, violation_date:v.date || null,
    kind:v.type || null, amount:Number(v.amount||0) || null, place:v.place || null, violation_no:v.no || null,
    note:v.note || null, paid:!!v.paid, paid_on:v.paidOn || null}));
  (S.book||[]).forEach(b => out.fleet_bookings.push({id:b.id, car_id:b.carId || null, driver_id:b.driverId || null,
    book_date:b.date || null, time_from:b.from || null, time_to:b.to || null, site_name:b.siteName || null,
    reason:b.reason || null, pax:b.pax || null, equip:b.equip || [], status:b.status || null, decided_by:b.by || null}));
  S.overtime.forEach(o => out.fleet_overtime.push({id:o.id, driver_id:o.driverId, ot_date:o.date,
    exit_time:o.exit, hours: o.manual != null ? Number(o.manual) : null, manual: o.manual != null, note:o.note || null,
    manual_by: o.manualBy || null, manual_at: o.manualAt || null}));
  return out;
}
function isUuid(v){ return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v); }

async function push(S){
  if(mode !== 'cloud' || !sb) return false;
  const all = rowsOf(S);
  let allOk = true;
  for(const t of Object.keys(all)){
    const rows = all[t].filter(r => isUuid(r.id));
    const now = {};
    rows.forEach(r => { now[r.id] = JSON.stringify(r); });
    const up = rows.filter(r => pushed[t + ':' + r.id] !== now[r.id]);
    const gone = Object.keys(pushed).filter(k => k.indexOf(t + ':') === 0 && !now[k.slice(t.length+1)]);
    try{
      if(up.length){
        let r = await withTimeout(sb.from(t).upsert(up), T_DATA, 'push');
        /* لو أعمدة التعديل اليدوي (manual_by/manual_at) لسه مش متضافة في قاعدة البيانات،
           بنبعت من غيرها بدل ما الحفظ يفشل، وبنفتكر إنها مش موجودة. */
        if(r.error && auditCols && /manual_by|manual_at/.test(String(r.error.message || '') + String(r.error.details || ''))){
          auditCols = false;
          const stripped = up.map(x => { const y = Object.assign({}, x); delete y.manual_by; delete y.manual_at; return y; });
          r = await withTimeout(sb.from(t).upsert(stripped), T_DATA, 'push');
        }
        if(r.error){ allOk = false; reportFail(t, (r.error && (r.error.message || r.error.details)) || 'رفض من السيرفر'); continue; }
        up.forEach(r0 => { pushed[t + ':' + r0.id] = now[r0.id]; });
        savePushed();
      }
      if(gone.length){
        /* نفس الحماية: بنمسح بس اللي كان اترفع فعلًا (موجود في pushed) وبمعرّفات صحيحة */
        const ids = gone.map(k => k.slice(t.length+1)).filter(isUuid);
        if(ids.length){
          const r = await withTimeout(sb.from(t).delete().in('id', ids), T_DATA, 'push');
          if(!r.error) ids.forEach(id => { delete pushed[t + ':' + id]; });
        }
      }
    }catch(e){ allOk = false; reportFail(t, 'الشبكة قطعت: ' + ((e && e.message) || e)); }
  }
  return allOk;
}

/* ---------- صور الاستلام والتسليم على Supabase Storage ---------- */
const BUCKET = 'fleet-handover';
const signed = {};
let upBusy = false;

async function uploadOne(rec, i){
  const dataUrl = (rec.photos || [])[i];
  if(!dataUrl || String(dataUrl).indexOf('data:') !== 0) return false;
  try{
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const path = rec.carId + '/' + rec.id + '/' + i + '.jpg';
    const up = await withTimeout(sb.storage.from(BUCKET).upload(path, blob, {contentType:'image/jpeg', upsert:true}), T_DATA, 'upload');
    if(up.error) return false;
    rec.photoPaths = rec.photoPaths || [];
    rec.photoPaths[i] = path;
    return true;
  }catch(e){ return false; }
}

/* بترفع أي صورة لسه على الجهاز. بترجع عدد اللي اترفع. */
async function uploadPhotos(S){
  if(mode !== 'cloud' || !sb || upBusy) return 0;
  const list = (S && S.handover) || [];
  const todo = [];
  list.forEach(h => (h.photos || []).forEach((p, i) => {
    if(p && String(p).indexOf('data:') === 0 && !(h.photoPaths && h.photoPaths[i])) todo.push({h, i});
  }));
  if(!todo.length) return 0;
  upBusy = true;
  let done = 0, stop = false;
  const queue = todo.slice();
  const worker = async () => {
    while(!stop){
      const x = queue.shift();
      if(!x) return;
      const ok = await uploadOne(x.h, x.i);
      if(ok) done++;
      else { stop = true; return; }   /* أول فشل يوقّف اللي بعده زي الأول */
    }
  };
  try{
    const n = Math.min(3, queue.length);
    await Promise.all(Array.from({length: n}, worker));
  } finally { upBusy = false; }
  if(done){
    try{ window.FleetCloud.onPhotos && window.FleetCloud.onPhotos(); }catch(e){}
    queuePush(S);
  }
  return done;
}

/* روابط موقّعة لكل الصور المطلوبة في طلب واحد بدل طلب لكل صورة.
   لو الدالة الجماعية مش موجودة أو رجّعت خطأ، بنرجع للطلب الفردي. */
async function signPhotos(paths){
  const out = {};
  const need = [];
  (paths || []).forEach(p => {
    if(!p) return;
    if(signed[p] && signed[p].exp > Date.now() + 60000) out[p] = signed[p].url;
    else if(need.indexOf(p) < 0) need.push(p);
  });
  if(!need.length) return out;
  if(mode !== 'cloud' || !sb) return out;
  const remember = (path, url) => { if(path && url){ signed[path] = {url: url, exp: Date.now() + 3600 * 1000}; out[path] = url; } };
  try{
    const st = sb.storage.from(BUCKET);
    if(typeof st.createSignedUrls === 'function'){
      const r = await withTimeout(st.createSignedUrls(need, 3600), T_DATA, 'sign');
      const list = (r && !r.error && r.data) || null;
      if(list && list.length){
        list.forEach(x => { if(x && x.signedUrl) remember(x.path, x.signedUrl); });
      }
    }
  }catch(e){ /* بنكمل بالفردي تحت */ }
  for(const p of need){
    if(out[p]) continue;
    const u = await signPhoto(p);
    if(u) out[p] = u;
  }
  return out;
}

async function signPhoto(path){
  if(!path) return null;
  if(signed[path] && signed[path].exp > Date.now() + 60000) return signed[path].url;
  if(mode !== 'cloud' || !sb) return null;
  try{
    const r = await withTimeout(sb.storage.from(BUCKET).createSignedUrl(path, 3600), T_DATA, 'sign');
    if(r.error || !r.data || !r.data.signedUrl) return null;
    signed[path] = {url:r.data.signedUrl, exp: Date.now() + 3600 * 1000};
    return r.data.signedUrl;
  }catch(e){ return null; }
}

let pushBusy = false, pushAgain = false, curS = null, retryN = 0, retryTimer = null;
const BACKOFF = [2000, 5000, 15000, 60000, 180000, 300000];
function queuePush(S){
  curS = S;
  if(mode !== 'cloud') return;
  if(pushBusy){ pushAgain = true; return; }   /* دمج التعديلات اللي بتحصل أثناء الرفع */
  pushNow(S);
}
function pushNow(S){
  if(S) curS = S;
  if(mode !== 'cloud' || !sb) return Promise.resolve(false);
  if(pushBusy){ pushAgain = true; return Promise.resolve(false); }
  pushBusy = true; pushAgain = false;
  return push(curS).then(ok => {
    pushBusy = false;
    if(ok){ retryN = 0; clearTimeout(retryTimer); try{ localStorage.removeItem('fleet.retry'); }catch(e){} 
      try{ if(window.FleetCloud && window.FleetCloud.onPushOk) window.FleetCloud.onPushOk(); }catch(e){}
    } else { scheduleRetry(); }
    if(pushAgain){ pushAgain = false; return pushNow(curS); }
    return ok;
  }).catch(() => { pushBusy = false; scheduleRetry(); return false; });
}
function scheduleRetry(){
  retryN = Math.min(retryN + 1, 6);
  const d = BACKOFF[retryN - 1] || 300000;
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => { try{ if(mode === 'cloud') pushNow(curS); }catch(e){} }, d);
  try{ localStorage.setItem('fleet.retry', JSON.stringify({n:retryN, at:Date.now() + d})); }catch(e){}
}

/* ---------- auth ---------- */
async function signIn(email, password){
  if(!hasCfg) return {ok:false, code:'no-config', msg:'مفيش إعدادات السيرفر (config.js)'};
  try{
    if(!libReady()){
      const ok = await loadLib(T_LIB);
      if(!ok) return {ok:false, code:'no-lib', msg:'مكتبة الاتصال مش محمّلة — اتأكد من النت وجرّب تاني'};
    }
    const c = client();
    if(!c) return {ok:false, code:'no-lib', msg:'مكتبة الاتصال مش محمّلة — جرّب تعمل تحديث للصفحة'};

    let r;
    try{
      r = await withTimeout(c.auth.signInWithPassword({email:email, password:password}), T_AUTH, 'signin');
    }catch(e){
      const m = String((e && e.message) || e);
      if(m.indexOf('timeout:') === 0) return {ok:false, code:'timeout', msg:'السيرفر مش رادّ — استنيت ١٥ ثانية. جرّب تاني'};
      return {ok:false, code:'network', msg:'مش قادر أوصل للسيرفر: ' + m};
    }

    if(r && r.error){
      const st = Number(r.error.status || 0);
      const em = String(r.error.message || '');
      if(st === 400 || /invalid|credential|Invalid login/i.test(em)) return {ok:false, code:'bad-credentials', msg:'الإيميل أو الباسورد مش مظبوط'};
      if(st === 0 || /fetch|network|Failed to fetch|Load failed/i.test(em)) return {ok:false, code:'network', msg:'مش قادر أوصل للسيرفر: ' + (em || 'الشبكة')};
      return {ok:false, code:'auth', msg:'السيرفر رفض الدخول (' + (st || '؟') + '): ' + (em || 'سبب غير معروف')};
    }

    user = r && r.data && r.data.user;
    let p;
    try{
      p = await withTimeout(pull(), T_DATA, 'pull');
    }catch(e){
      mode = 'local'; reason = 'read-timeout';
      return {ok:false, code:'read-timeout', msg:'دخلت، بس قراءة البيانات خدت وقت طويل — جرّب تاني'};
    }
    if(p.error === 'not-member'){ mode='local'; reason='not-member'; return {ok:false, code:'not-member', msg:'الحساب ده مش مضاف في أعضاء التطبيق'}; }
    if(p.error){ mode='local'; reason=p.error; return {ok:false, code:'read-' + p.error, msg:'دخلت، بس الجداول مش جاهزة (' + p.error + ')'}; }
    mode='cloud'; reason='';
    return {ok:true, data:p.data, role: myRole};
  }catch(e){
    return {ok:false, code:'exception', msg:'خطأ غير متوقع: ' + ((e && e.message) || e)};
  }
}

async function signOut(){
  try{ if(sb) await withTimeout(sb.auth.signOut(), T_AUTH, 'signout'); }catch(e){}
  user = null; mode='local'; reason='no-session'; pushed = {}; myRole = 'manager';
}

/* ---------- realtime ---------- */
function subscribe(cb){
  if(mode !== 'cloud' || !sb || subbed) return;
  subbed = true;
  let t = null;
  try{
    sb.channel('fleet-sync')
      .on('postgres_changes', {event:'*', schema:'public', table:'fleet_trips'}, () => {
        clearTimeout(t); t = setTimeout(async () => { const p = await pull(); if(p.data) cb(mapAll(p.data)); }, 700);
      })
      .on('postgres_changes', {event:'*', schema:'public', table:'fleet_cars'}, () => {
        clearTimeout(t); t = setTimeout(async () => { const p = await pull(); if(p.data) cb(mapAll(p.data)); }, 700);
      })
      .subscribe();
  }catch(e){ subbed = false; }
}

window.FleetCloud = {
  init: async function(){
    if(!hasCfg){ mode='local'; reason='no-config'; return info(); }
    /* مفيش جلسة محفوظة = مفيش داعي نحمّل مكتبة السيرفر (٥٦ كيلو) مع الفتح */
    if(!libReady() && !hasStoredSession()){ mode='local'; reason='no-session'; return info(); }
    if(!libReady()){
      const ok = await loadLib(T_LIB);
      if(!ok){ mode='local'; reason='no-lib'; return info(); }
    }
    const c = client();
    if(!c){ mode='local'; reason='no-lib'; return info(); }
    try{
      let sess = null;
      try{
        const g = await withTimeout(c.auth.getSession(), T_AUTH, 'session');
        sess = g && g.data && g.data.session;
      }catch(e){ mode='local'; reason='session-timeout'; return info(); }
      user = (sess && sess.user) || null;
      if(!user){ mode='local'; reason='no-session'; return info(); }
      let p;
      try{ p = await withTimeout(pull(), T_DATA, 'pull'); }
      catch(e){ mode='local'; reason='read-timeout'; return info(); }
      if(p.error){ mode='local'; reason=p.error; return info(); }
      mode = 'cloud'; reason = '';
      const mapped = mapAll(p.data);
      subscribe(fresh => { window.FleetCloud.onRemote && window.FleetCloud.onRemote(fresh || mapped); });
      return Object.assign(info(), {data: mapped});
    }catch(e){ mode='local'; reason='connect-failed'; return info(); }
  },
  info, pull, signIn, signOut, queuePush, pushNow, pendingRows, confirmed, mapAll, isUuid, libReady, hm, iso,
  uploadPhotos, signPhoto, signPhotos, bucket: BUCKET, onPhotos: null, hasSession: hasStoredSession,
  onRemote: null, onPushFail: null, onPushOk: null
};
})();
