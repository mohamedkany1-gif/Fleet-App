/* ============================================================
   طبقة الاتصال بـSupabase (مشروع تطبيق العربيات لوحده)
   - مفيش مفاتيح هنا: كلها في config.js
   - لو مفيش إعدادات أو مفيش جلسة أو الجداول لسه مش موجودة:
     التطبيق يفضل شغال على بيانات الموبايل، من غير أي شاشة بيضا ولا خطأ.
   ============================================================ */
(function(){
'use strict';
const cfg = window.FLEET_CONFIG || {};
const hasCfg = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
let sb = null, user = null, mode = 'local', reason = hasCfg ? 'not-started' : 'no-config';
const listeners = [];
let pushed = {}, pushTimer = null, subbed = false;

const hm = ts => { if(!ts) return null; const d = new Date(ts); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };
const iso = (date, t) => (date && t) ? (date + 'T' + t + ':00') : null;
const arr = v => Array.isArray(v) ? v : [];

/* مكتبة الاتصال بتتحمّل بعد ما الشاشة تظهر — عشان مفيش شاشة بيضا لو النت بطيء */
function loadLib(timeout){
  timeout = timeout || 5000;
  return new Promise(res => {
    if(window.supabase && window.supabase.createClient) return res(true);
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    sc.async = true;
    let done = false;
    const fin = v => { if(!done){ done = true; res(v); } };
    sc.onload = () => fin(!!(window.supabase && window.supabase.createClient));
    sc.onerror = () => fin(false);
    setTimeout(() => fin(!!(window.supabase && window.supabase.createClient)), timeout);
    document.head.appendChild(sc);
  });
}


function info(){ return {mode, reason, hasCfg, user: user ? {email:user.email, id:user.id} : null}; }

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
  const out = {};
  for(const t of ['fleet_cars','fleet_drivers','fleet_sites','fleet_trips','fleet_overtime']){
    const r = await sel(t, t === 'fleet_trips' ? 'trip_date' : null);
    if(r.error) return {error: r.error};
    out[t] = r.rows;
  }
  return {data: out};
}

/* ---------- mapping ---------- */
function mapAll(d){
  const drivers = d.fleet_drivers.map(r => ({id:r.id, name:r.name || '—', phone:r.phone || ''}));
  const sites = d.fleet_sites.map(r => ({id:r.id, name:r.name}));
  const cars = d.fleet_cars.map(r => ({id:r.id, name:r.name, model:r.model || '', plate:r.plate, status:r.status,
    driverId:r.driver_id, site:r.last_site || '—', last:r.last_seen ? hm(r.last_seen) : '—'}));
  const siteByName = n => { const s = sites.find(x => x.name === n); if(s) return s.id; return null; };
  const trips = d.fleet_trips.map(r => ({
    id:r.id, carId:r.car_id, driverId:r.driver_id,
    siteId:r.site_id || siteByName(r.site_name) || null,
    siteName:r.site_name || '', date:r.trip_date,
    start:hm(r.started_at) || '00:00', end:hm(r.ended_at),
    status:r.status, km:Number(r.km||0), equip:arr(r.equip), notes:r.notes || '',
    docRef: r.doc_id ? {doc_no:r.doc_no, doc_type:r.doc_type} : null, needsCar: !!r.needs_car
  }));
  const overtime = d.fleet_overtime.map(r => ({id:r.id, driverId:r.driver_id, date:r.ot_date,
    exit:String(r.exit_time||'23:00').slice(0,5), manual: r.manual ? Number(r.hours) : null, note:r.note || ''}));
  return {cars, drivers, sites, trips, overtime, settings:null};
}

/* ---------- push (diff) ---------- */
function rowsOf(S){
  const out = {fleet_cars:[], fleet_drivers:[], fleet_sites:[], fleet_trips:[], fleet_overtime:[]};
  S.drivers.forEach(d => out.fleet_drivers.push({id:d.id, name:d.name, phone:d.phone || null}));
  S.sites.forEach(s => out.fleet_sites.push({id:s.id, name:s.name}));
  S.cars.forEach(c => out.fleet_cars.push({id:c.id, name:c.name, model:c.model || null, plate:c.plate,
    status:c.status, driver_id:c.driverId || null, last_site:c.site || null}));
  S.trips.forEach(t => out.fleet_trips.push({id:t.id, car_id:t.carId || null, driver_id:t.driverId || null,
    site_id:t.siteId || null, site_name:t.siteName || null, trip_date:t.date, started_at:iso(t.date, t.start),
    ended_at:iso(t.date, t.end), status:t.status, km:Number(t.km||0), equip:t.equip || [], notes:t.notes || null}));
  S.overtime.forEach(o => out.fleet_overtime.push({id:o.id, driver_id:o.driverId, ot_date:o.date,
    exit_time:o.exit, hours: o.manual != null ? Number(o.manual) : null, manual: o.manual != null, note:o.note || null}));
  return out;
}
function isUuid(v){ return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v); }

async function push(S){
  if(mode !== 'cloud' || !sb) return;
  const all = rowsOf(S);
  for(const t of Object.keys(all)){
    const rows = all[t].filter(r => isUuid(r.id));
    const now = {};
    rows.forEach(r => { now[r.id] = JSON.stringify(r); });
    const up = rows.filter(r => pushed[t + ':' + r.id] !== now[r.id]);
    const gone = Object.keys(pushed).filter(k => k.indexOf(t + ':') === 0 && !now[k.slice(t.length+1)]);
    try{
      if(up.length){ const r = await sb.from(t).upsert(up); if(r.error) return; up.forEach(r0 => { pushed[t + ':' + r0.id] = now[r0.id]; }); }
      for(const k of gone){ const id = k.slice(t.length+1); await sb.from(t).delete().eq('id', id); delete pushed[k]; }
    }catch(e){ /* الشباك بيقطع — المحلي بيفضل صح */ }
  }
}

function queuePush(S){
  if(mode !== 'cloud') return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { push(S); }, 700);
}

/* ---------- auth ---------- */
async function signIn(email, password){
  if(!sb){
    if(!hasCfg) return {ok:false, msg:'مفيش إعدادات السيرفر'};
    if(!(await loadLib())) return {ok:false, msg:'مكتبة الاتصال مش محمّلة'};
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:false}});
  }
  const r = await sb.auth.signInWithPassword({email, password});
  if(r.error) return {ok:false, msg:'الإيميل أو الباسورد مش مظبوط'};
  user = r.data.user;
  const p = await pull();
  if(p.error === 'not-member'){ mode='local'; reason='not-member'; return {ok:false, msg:'الحساب ده مش مضاف في أعضاء التطبيق'}; }
  if(p.error){ mode='local'; reason=p.error; return {ok:false, msg:'دخلت، بس الجداول لسه مش جاهزة'}; }
  mode='cloud'; reason='';
  return {ok:true, data:p.data};
}
async function signOut(){
  try{ if(sb) await sb.auth.signOut(); }catch(e){}
  user = null; mode='local'; reason='no-session'; pushed = {};
}

/* ---------- realtime ---------- */
function subscribe(cb){
  if(mode !== 'cloud' || !sb || subbed) return;
  subbed = true;
  let t = null;
  sb.channel('fleet-sync')
    .on('postgres_changes', {event:'*', schema:'public', table:'fleet_trips'}, () => {
      clearTimeout(t); t = setTimeout(async () => { const p = await pull(); if(p.data) cb(mapAll(p.data)); }, 700);
    })
    .on('postgres_changes', {event:'*', schema:'public', table:'fleet_cars'}, () => {
      clearTimeout(t); t = setTimeout(async () => { const p = await pull(); if(p.data) cb(mapAll(p.data)); }, 700);
    })
    .subscribe();
}

window.FleetCloud = {
  init: async function(){
    if(!hasCfg){ mode='local'; reason='no-config'; return info(); }
    if(!(await loadLib())){ mode='local'; reason='no-lib'; return info(); }
    try{
      sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:false}});
      const { data } = await sb.auth.getSession();
      user = (data && data.session && data.session.user) || null;
      if(!user){ mode='local'; reason='no-session'; return info(); }
      const p = await pull();
      if(p.error){ mode='local'; reason=p.error; return info(); }
      mode = 'cloud'; reason = '';
      const mapped = mapAll(p.data);
      subscribe(data2 => { window.FleetCloud.onRemote && window.FleetCloud.onRemote(data2); });
      return Object.assign(info(), {data: mapped});
    }catch(e){ mode='local'; reason='connect-failed'; return info(); }
  },
  info, pull, signIn, signOut, queuePush, mapAll, isUuid,
  onRemote: null
};
})();
