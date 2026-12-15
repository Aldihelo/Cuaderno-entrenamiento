"use strict";
/* ============ ASCENDR · módulo 29: sin conexión ============
   - La app queda guardada en el dispositivo (sw.js) y abre sin cobertura si antes se ha entrado con conexión.
   - Copia local de los datos (IndexedDB «ascendr»): «cache:<usuario>» = última versión del servidor;
     «pend:<usuario>» = cambios hechos sin conexión ({base, local} por perfil, en formato snapOf).
   - Al volver la conexión (o al entrar): se compara lo local con lo que hay ahora en el servidor partiendo de la base
     común. Lo que solo ha cambiado en un lado se guarda; si los dos han cambiado lo mismo, se pregunta qué prevalece.
   - Al salir de la cuenta se borra la copia local. */

/* ---------- almacén local ---------- */
const IDB={db:null,async open(){if(this.db)return this.db;this.db=await new Promise((res,rej)=>{const r=indexedDB.open('ascendr',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return this.db},
  async get(k){try{const db=await this.open();return await new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}catch(e){return null}},
  async set(k,v){try{const db=await this.open();await new Promise((res,rej)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})}catch(e){console.warn('copia local',e&&e.message)}},
  async del(k){try{const db=await this.open();await new Promise(res=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=res;t.onerror=res})}catch(e){}}};
let OFFLINE=false,PENDING=null;
const isNetErr=e=>!!e&&(typeof navigator!=='undefined'&&navigator.onLine===false||/fetch|network|offline|load failed/i.test(String(e.message||e)));
const ckey=()=>'cache:'+(ME?ME.id:''),pkey=()=>'pend:'+(ME?ME.id:'');
/* v3.03 · actualización: sw.js se pide sin caché HTTP; al volver a la app (pestaña o ventana instalada) se busca
   una versión nueva; si llega con la app abierta, aviso «Actualizar» (avisa antes si hay cambios sin guardar) */
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>{
  const hadCtl=!!navigator.serviceWorker.controller;let lastChk=0;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    const chk=()=>{if(Date.now()-lastChk<60e3||(typeof navigator!=='undefined'&&navigator.onLine===false))return;lastChk=Date.now();reg.update().catch(()=>{})};
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chk()});
    window.addEventListener('focus',chk);setInterval(chk,30*60e3)}).catch(e=>console.warn('sw',e&&e.message));
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadCtl)updBan()})});
function updBan(){if($('#updBan'))return;const b=document.createElement('div');b.id='updBan';b.setAttribute('role','status');
  b.innerHTML=`<span>Hay una versión nueva de ASCENDR</span><button type="button" class="btn pri">Actualizar</button><button type="button" class="btn" aria-label="Cerrar aviso">✕</button>`;
  const [go,x]=b.querySelectorAll('button');x.onclick=()=>b.remove();
  go.onclick=()=>{const reload=()=>location.reload();
    if(typeof holdAny==='function'&&holdAny())confirmM('Cambios sin guardar','Tienes cambios sin guardar. Si actualizas ahora se perderán. Pulsa «Cancelar», guárdalos y vuelve a pulsar «Actualizar».',reload,'Actualizar igualmente');
    else reload()};
  document.body.appendChild(b)}

/* lo que se enviaría al servidor: las partes retenidas (sin «Guardar») van con la versión guardada */
function sendSnap(p){const sn=snapOf(p),sv=SAVED[p.id];if(sv&&typeof HOLD!=='undefined'&&HOLD.pid===p.id){if(HOLD.datos)sn.datos=sv.datos;HOLD.log.forEach(d=>{if(sv.log[d]!==undefined)sn.log[d]=sv.log[d];else delete sn.log[d]});HOLD.ci.forEach(k=>{if(sv.ci[k]!==undefined)sn.ci[k]=sv.ci[k];else delete sn.ci[k]})}return sn}
const sameSnap=(a,b)=>!!a&&!!b&&a.datos===b.datos&&a.nombre===b.nombre&&a.email===b.email&&JSON.stringify(a.log)===JSON.stringify(b.log)&&JSON.stringify(a.ci)===JSON.stringify(b.ci);
function profFromSnap(id,sn,keepUi){const p={...blankProfile(sn.nombre),...JSON.parse(sn.datos||'{}'),id,name:sn.nombre,email:sn.email||'',log:{},ci:[],ui:keepUi||{}};
  Object.entries(sn.log||{}).forEach(([d,v])=>{p.log[d]=JSON.parse(v)});Object.entries(sn.ci||{}).forEach(([k,v])=>{p.ci.push({...JSON.parse(v),id:k})});return p}
let CACHET=0;
function cacheSave(){clearTimeout(CACHET);CACHET=setTimeout(async()=>{if(!ME||!S||!S.profiles)return;const saved={};Object.keys(SAVED).forEach(k=>{if(S.profiles[k])saved[k]=SAVED[k]});
  await IDB.set(ckey(),{at:Date.now(),role:ROLE,name:MYNAME,order:S.order,active:S.active,saved,tb:typeof TB!=='undefined'?TB:[],coach:typeof COACHOF!=='undefined'?COACHOF:{}})},1500)}
async function pendSave(){if(!ME||!S||!S.profiles)return;const pr={};Object.values(S.profiles).forEach(p=>{const sv=SAVED[p.id];const loc=sendSnap(p);if(!sv||!sameSnap(loc,sv))pr[p.id]={base:sv||null,local:loc}});
  const prev=PENDING&&PENDING.profiles||{};Object.keys(prev).forEach(id=>{if(pr[id]&&prev[id].base)pr[id].base=prev[id].base});
  PENDING=Object.keys(pr).length?{at:Date.now(),profiles:pr}:null;if(PENDING)await IDB.set(pkey(),PENDING);else await IDB.del(pkey());offBan()}

/* ---------- aviso de estado ---------- */
function offBan(){let b=$('#offBan');const n=PENDING?Object.keys(PENDING.profiles).length:0;if(!OFFLINE&&!n){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='offBan';b.setAttribute('role','status');document.body.appendChild(b)}
  b.className=OFFLINE?'off':'pend';b.innerHTML=OFFLINE?`📴 Sin conexión · ${n?'cambios guardados en este dispositivo; se subirán al volver la conexión':'los cambios se guardarán en este dispositivo'}`:`⏳ Subiendo cambios hechos sin conexión…`}
function goOffline(){if(OFFLINE)return;OFFLINE=true;offBan()}

/* ---------- carga: servidor o copia local ---------- */
{const _la=loadAll;loadAll=async function(){
  if(typeof navigator!=='undefined'&&navigator.onLine===false){if(await loadLocal())return;throw new Error('Sin conexión y sin copia local')}
  try{await _la()}catch(e){if(isNetErr(e)&&await loadLocal())return;throw e}
  OFFLINE=false;PENDING=await IDB.get(pkey());if(PENDING&&PENDING.profiles&&Object.keys(PENDING.profiles).length)await reconcile();else{PENDING=null;offBan()}cacheSave()}}
async function loadLocal(){const c=await IDB.get(ckey());if(!c||!c.saved)return false;PENDING=await IDB.get(pkey());const prof={},u=uiLoad();
  Object.entries(c.saved).forEach(([id,sv])=>{const loc=PENDING&&PENDING.profiles&&PENDING.profiles[id]?PENDING.profiles[id].local:sv;const p=profFromSnap(id,loc,(u&&u.ui&&u.ui[id])||{});migrate(p);prof[id]=p;SAVED[id]=PENDING&&PENDING.profiles&&PENDING.profiles[id]&&PENDING.profiles[id].base||sv});
  S={profiles:prof,order:(c.order||Object.keys(prof)).filter(id=>prof[id]),active:prof[c.active]?c.active:(Object.keys(prof)[0]||null)};P=S.profiles[S.active]||null;undoStack=[];
  if(c.role)ROLE=c.role;if(c.name)MYNAME=c.name;if(typeof COACHOF!=='undefined'&&c.coach){COACHOF=c.coach;COACH_OK=true}if(c.tb&&typeof TB!=='undefined'){TB=c.tb;tbApply()}
  OFFLINE=true;offBan();return true}

/* ---------- guardar: sin conexión, al dispositivo ---------- */
{const _sp=saveProfile;saveProfile=async function(id){if(OFFLINE||(typeof navigator!=='undefined'&&navigator.onLine===false)){goOffline();await pendSave();return}
  try{await _sp(id)}catch(e){if(isNetErr(e)){goOffline();await pendSave();return}throw e}
  if(PENDING&&PENDING.profiles[id]&&S.profiles[id]&&sameSnap(sendSnap(S.profiles[id]),SAVED[id])){delete PENDING.profiles[id];if(!Object.keys(PENDING.profiles).length){PENDING=null;await IDB.del(pkey())}else await IDB.set(pkey(),PENDING);offBan()}
  cacheSave()}}
{const _t=touch;touch=function(id){const r=_t(id);if(OFFLINE){clearTimeout(touch._pt);touch._pt=setTimeout(pendSave,500)}return r}}

/* ---------- volver a tener conexión ---------- */
window.addEventListener('online',()=>{setTimeout(goOnline,800)});
window.addEventListener('offline',()=>goOffline());
async function goOnline(){if(!ME||!OFFLINE)return;try{const {error}=await sb.from('usuarios').select('id').eq('id',ME.id).maybeSingle();if(error)throw error}catch(e){return}
  OFFLINE=false;PENDING=await IDB.get(pkey());offBan();if(PENDING&&PENDING.profiles&&Object.keys(PENDING.profiles).length){await fetchRemoteInto();await reconcile()}else{PENDING=null;offBan()}
  if(typeof syncPull==='function')syncPull(true)}
/* trae del servidor los perfiles con cambios pendientes y deja en SAVED la versión remota */
let REMOTE={};
async function fetchRemoteInto(){REMOTE={};const ids=Object.keys(PENDING.profiles);if(!ids.length)return;
  const {data:deps,error}=await sb.from('deportistas').select('*').in('id',ids);if(error)throw error;const regs=await selAll('registros',ids),bien=await selAll('bienestar',ids);
  (deps||[]).forEach(d=>{const p={...blankProfile(d.nombre),...(d.datos||{}),id:d.id,name:d.nombre,email:d.email||'',log:{},ci:[]};regs.filter(r=>r.deportista_id===d.id).forEach(r=>{p.log[r.fecha]=r.datos});bien.filter(b=>b.deportista_id===d.id).forEach(b=>p.ci.push({...b.datos,id:b.id}));REMOTE[d.id]=snapOf(p)})}

/* ---------- fusión a tres bandas ---------- */
const J=v=>JSON.stringify(v===undefined?null:v);
const DLAB={mesos:'Programación (mesociclos)',goals:'Objetivos',bio:'Datos del deportista',manual:'Registros manuales',manReg:'Registros manuales',vbt:'Valoraciones VBT',vam:'Valoraciones VAM',les:'Lesiones',umbrales:'Umbrales',testOcultos:'Qué ve el deportista',evoOcultos:'Qué ve el deportista',testAsig:'Tests asignados'};
function merge3(b,l,r,label,C,depth=0){if(J(l)===J(b))return r;if(J(r)===J(b))return l;if(J(l)===J(r))return l;
  const idArr=x=>Array.isArray(x)&&x.every(o=>o&&typeof o==='object'&&'id' in o);
  if(depth<4&&idArr(l)&&idArr(r)&&(b==null||idArr(b))){const B=new Map((b||[]).map(o=>[o.id,o])),L=new Map(l.map(o=>[o.id,o])),R=new Map(r.map(o=>[o.id,o]));const out=[];const seen=new Set();
    const one=id=>{if(seen.has(id))return;seen.add(id);const bo=B.get(id),lo=L.get(id),ro=R.get(id);
      if(lo&&ro){out.push(merge3(bo,lo,ro,label,C,depth+1));return}
      if(lo&&!ro){if(bo&&J(lo)===J(bo))return;if(bo){C.push({label,mine:'la modificaste aquí',theirs:'se eliminó en el servidor',apply:v=>{if(v==='r'){const i=out.indexOf(lo);if(i>=0)out.splice(i,1)}}});}out.push(lo);return}
      if(ro&&!lo){if(bo&&J(ro)===J(bo))return;if(bo){C.push({label,mine:'la eliminaste aquí',theirs:'se modificó en el servidor',apply:v=>{if(v==='l'){const i=out.indexOf(ro);if(i>=0)out.splice(i,1)}}});}out.push(ro)}};
    r.forEach(o=>one(o.id));l.forEach(o=>one(o.id));return out}
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  if(depth<4&&obj(l)&&obj(r)){const o={};const ks=new Set([...Object.keys(b||{}),...Object.keys(l),...Object.keys(r)]);ks.forEach(k=>{const v=merge3(obj(b)?b[k]:undefined,l[k],r[k],label,C,depth+1);if(v!==undefined)o[k]=v});return o}
  const box={__box:true,v:l};C.push({label,l,r,apply:v=>{if(v==='r')box.v=r}});return box}
function mergeProfile(id,base,local,remote,C){const C0=C.length;const pj=s=>s==null?undefined:JSON.parse(s);const res={nombre:local.nombre!==(base&&base.nombre)?local.nombre:remote.nombre,email:local.email!==(base&&base.email)?local.email:remote.email,log:{},ci:{},datos:{}};
  const db=pj(base&&base.datos)||{},dl=pj(local.datos)||{},dr=pj(remote.datos)||{};
  new Set([...Object.keys(db),...Object.keys(dl),...Object.keys(dr)]).forEach(k=>{const v=merge3(db[k],dl[k],dr[k],DLAB[k]||'Datos del perfil',C);if(v!==undefined)res.datos[k]=v});
  const keys=o=>Object.keys(o||{});
  new Set([...keys(base&&base.log),...keys(local.log),...keys(remote.log)]).forEach(d=>{const v=merge3(pj(base&&base.log[d]),pj(local.log[d]),pj(remote.log[d]),'Sesiones y notas del '+fmtD(d),C);if(v!=null)res.log[d]=v});
  new Set([...keys(base&&base.ci),...keys(local.ci),...keys(remote.ci)]).forEach(k=>{const bl=pj(base&&base.ci[k]),ll=pj(local.ci[k]),rr=pj(remote.ci[k]);let v;
    if(J(ll)===J(bl))v=rr;else if(J(rr)===J(bl))v=ll;else if(J(ll)===J(rr))v=ll;else{const box={__box:true,v:ll};C.push({label:'Bienestar del '+fmtD((ll||rr||{}).date||''),l:ll,r:rr,apply:x=>{if(x==='r')box.v=rr}});v=box}
    if(v!=null)res.ci[k]=v});
  C.slice(C0).forEach(c=>{c.pid=id});return res}
async function reconcile(){const ids=Object.keys(PENDING.profiles);const C=[];const merged={};
  ids.forEach(id=>{const pe=PENDING.profiles[id];const remote=REMOTE[id]||SAVED[id];if(!remote||!pe.local)return;merged[id]=mergeProfile(id,pe.base,pe.local,remote,C);SAVED[id]=remote});
  const conflicts=C;if(conflicts.length)await askConflicts(conflicts);
  const fin=x=>{if(x&&x.__box)return fin(x.v);if(Array.isArray(x))return x.map(fin);if(x&&typeof x==='object'){const o={};Object.keys(x).forEach(k=>{o[k]=fin(x[k])});return o}return x};
  Object.entries(merged).forEach(([id,m])=>{const sn={datos:JSON.stringify(fin(m.datos)),nombre:m.nombre,email:m.email,log:{},ci:{}};Object.entries(m.log).forEach(([d,v])=>{const f=fin(v);if(f!=null)sn.log[d]=JSON.stringify(f)});Object.entries(m.ci).forEach(([k,v])=>{const f=fin(v);if(f!=null)sn.ci[k]=JSON.stringify(f)});
    const old=S.profiles[id];const p=profFromSnap(id,sn,old?old.ui:{});p.linked=old?old.linked:p.linked;migrate(p);S.profiles[id]=p;if(P&&P.id===id)P=p;dirty.add(id)});
  REMOTE={};offBan();render();clearTimeout(saveT);await flush();
  if(dirty.size===0){PENDING=null;await IDB.del(pkey());offBan();toast(conflicts.length?'Cambios sincronizados (con tu elección en los conflictos)':'Cambios hechos sin conexión guardados')}}
function askConflicts(list){return new Promise(res=>{const nm=id=>(S.profiles[id]||{}).name||'';
  const fmt=v=>{if(v==null)return '<span class="muted">(vacío)</span>';const s=typeof v==='string'?v:JSON.stringify(v);return esc(s.length>140?s.slice(0,140)+'…':s)};
  modal('Cambios en conflicto',`<p class="small" style="margin:0">Mientras estabas sin conexión, lo mismo se cambió también en el servidor. Elige qué prevalece en cada caso; el resto de cambios se guardan los dos.</p>
   <div style="display:grid;gap:10px;max-height:55vh;overflow:auto">${list.map((c,i)=>`<fieldset class="cfl"><legend><b>${esc(c.label)}</b>${nm(c.pid)?` · ${esc(nm(c.pid))}`:''}</legend>
     <label class="row" style="gap:8px;align-items:flex-start"><input type="radio" name="cf${i}" value="l" checked> <span><b>Mi versión</b> (este dispositivo)<br><span class="small muted">${c.mine?esc(c.mine):fmt(c.l)}</span></span></label>
     <label class="row" style="gap:8px;align-items:flex-start"><input type="radio" name="cf${i}" value="r"> <span><b>La del servidor</b><br><span class="small muted">${c.theirs?esc(c.theirs):fmt(c.r)}</span></span></label></fieldset>`).join('')}</div>`,
   [{l:'Guardar mi elección',pri:true,f:box=>{list.forEach((c,i)=>{const v=(box.querySelector(`input[name="cf${i}"]:checked`)||{}).value||'l';c.apply(v)});res()}}])})}

/* ---------- salir: borrar la copia local ---------- */
{const _lo=A.logout;A.logout=async(...a)=>{const k1=ckey(),k2=pkey();const r=await _lo(...a);await IDB.del(k1);if(!PENDING)await IDB.del(k2);OFFLINE=false;offBan();return r}}
