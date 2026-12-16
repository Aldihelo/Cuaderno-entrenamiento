"use strict";
/* ============ ASCENDR · módulo 17: guardado explícito, avisos de cambios sin guardar, bienestar con recomendación,
   sesión del día y alta en el repertorio solo desde Programación ============
   - Programación (datos del perfil), sesiones (tabla registros) y bienestar se guardan con su botón «Guardar».
     Mientras hay cambios sin guardar («retenidos» en HOLD) no se envían a Supabase; el resto de la app sigue
     guardándose sola como antes.
   - Al cambiar de apartado, de deportista, actualizar, salir o cerrar la página con cambios retenidos, aviso. */

let HOLD={pid:null,datos:false,log:new Set(),ci:new Set()},AUTOF=0,KEEPDATE=false;
const holdAny=()=>!!(HOLD.datos||HOLD.log.size||HOLD.ci.size);
const holdClear=()=>{HOLD={pid:null,datos:false,log:new Set(),ci:new Set()}};
const holdSec=()=>TAB==='programacion'?'prog':TAB==='entrenamiento'?'ent':null;

/* ¿Qué ha cambiado respecto a lo guardado? Solo se retiene lo editado en Programación o Entrenamiento */
function holdScan(id){if(AUTOF||!ME)return;const p=S.profiles[id],sv=SAVED[id];if(!p||!sv)return;if(HOLD.pid&&HOLD.pid!==id)return;
  const sec=holdSec();if(!sec)return;(p.ci||[]).forEach(r=>{if(!r.id)r.id=uid()});const sn=snapOf(p);
  if(sec==='prog'&&isAdmin()&&!(typeof ASATH!=='undefined'&&ASATH)&&sn.datos!==sv.datos)HOLD.datos=true;
  if(sec==='ent'){new Set([...Object.keys(sn.log),...Object.keys(sv.log||{})]).forEach(d=>{if(sn.log[d]!==(sv.log||{})[d])HOLD.log.add(d)});
    new Set([...Object.keys(sn.ci),...Object.keys(sv.ci||{})]).forEach(k=>{if(sn.ci[k]!==(sv.ci||{})[k])HOLD.ci.add(k)})}
  if(holdAny())HOLD.pid=id}
{const _t=touch;touch=function(id){const pid=id&&id!=='__meta'?id:(!id?S.active:null);if(pid)holdScan(pid);_t(id);holdUI()}}
{const _ram=runAutoMicro;runAutoMicro=function(){AUTOF++;try{return _ram()}finally{AUTOF--}}}

/* Vista del perfil con lo retenido sustituido por lo último guardado */
function heldView(p){const sv=SAVED[p.id];if(!sv||HOLD.pid!==p.id||!holdAny())return p;const v={...p};
  if(HOLD.datos){const d=JSON.parse(sv.datos);Object.keys(v).forEach(k=>{if(!EXCL.includes(k))delete v[k]});Object.assign(v,d)}
  if(HOLD.log.size){const L={...(p.log||{})};HOLD.log.forEach(dt=>{if(sv.log[dt]!=null)L[dt]=JSON.parse(sv.log[dt]);else delete L[dt]});v.log=L}
  if(HOLD.ci.size){const keep=(p.ci||[]).filter(r=>!HOLD.ci.has(r.id));HOLD.ci.forEach(k=>{if(sv.ci[k]!=null)keep.push(JSON.parse(sv.ci[k]))});v.ci=keep}
  return v}
{const _sp=saveProfile;saveProfile=async function(id){const p0=S.profiles[id];if(!p0||HOLD.pid!==id||!holdAny())return _sp(id);
  (p0.ci||[]).forEach(r=>{if(!r.id)r.id=uid()});const v=heldView(p0);S.profiles[id]=v;
  try{return await _sp(id)}finally{if(S.profiles[id]===v)S.profiles[id]=p0}}}
{const _f=flush;flush=async function(){await _f();holdUI()}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function flushNow(pid){clearTimeout(saveT);for(let i=0;i<100&&saving;i++)await sleep(80);dirty.add(pid);await flush();for(let i=0;i<100&&saving;i++)await sleep(80);return !dirty.has(pid)}

/* ---------- guardar / descartar ---------- */
const PARTLAB={datos:'la programación',log:'el entrenamiento',ci:'el bienestar'};
async function holdSave(part){const pid=HOLD.pid||S.active;if(!pid)return true;let fresh=[];
  if((part==='datos'||part==='all')&&HOLD.datos){fresh=newExercises(pid);HOLD.datos=false}
  if(part==='log'||part==='all')HOLD.log.clear();
  if(part==='ci'||part==='all')HOLD.ci.clear();
  if(!holdAny())HOLD.pid=null;
  setSt('Guardando…');const ok=await flushNow(pid);
  if(!ok){modal('No se pudo guardar','<p>No se ha podido guardar en este momento (¿sin conexión?). La app lo reintentará sola en unos segundos; no cierres la página hasta que ponga «Guardado».</p>',[{l:'Vale',pri:true}]);render();return false}
  render();if(fresh.length)await repoAsk(fresh);return true}
function holdDiscard(part){const pid=HOLD.pid;const p=S.profiles[pid],sv=SAVED[pid];if(!p||!sv){holdClear();render();return}
  if((part==='datos'||part==='all')&&HOLD.datos){Object.keys(p).forEach(k=>{if(!EXCL.includes(k))delete p[k]});Object.assign(p,JSON.parse(sv.datos));HOLD.datos=false}
  if(part==='log'||part==='all'){HOLD.log.forEach(d=>{if(sv.log[d]!=null)p.log[d]=JSON.parse(sv.log[d]);else delete p.log[d]});HOLD.log.clear()}
  if(part==='ci'||part==='all'){const ids=HOLD.ci;p.ci=(p.ci||[]).filter(r=>!ids.has(r.id));ids.forEach(k=>{if(sv.ci[k]!=null)p.ci.push(JSON.parse(sv.ci[k]))});HOLD.ci.clear()}
  if(!holdAny())HOLD.pid=null;undoStack=[];render()}
function guard(next){if(!holdAny()){next();return}
  const what=[HOLD.datos&&PARTLAB.datos,HOLD.log.size&&PARTLAB.log,HOLD.ci.size&&PARTLAB.ci].filter(Boolean).join(' y ');
  modal('Cambios sin guardar',`<p>No has guardado los cambios de ${esc(what)}. Si sales sin guardar, se perderán.</p>`,
    [{l:'Seguir editando'},{l:'Descartar cambios',f:()=>{holdDiscard('all');setTimeout(next,30)}},{l:'Guardar y continuar',pri:true,f:()=>{setTimeout(()=>holdSave('all').then(ok=>{if(ok)next()}),30)}}])}

/* ---------- avisos al salir o cambiar ---------- */
window.addEventListener('hashchange',e=>{
  let h=location.hash.slice(1);if(typeof ALIAS!=='undefined'&&ALIAS[h])h=ALIAS[h][0];
  if(holdAny()&&h!==TAB){e.stopImmediatePropagation();const target=location.hash;try{history.replaceState(null,'',e.oldURL)}catch(_){}guard(()=>{location.hash=target});return}
  if(h==='entrenamiento'&&TAB!=='entrenamiento'&&P){if(!KEEPDATE){P.ui.logDate=fd(today());P.ui.entTab='diario'}}KEEPDATE=false});
window.addEventListener('click',e=>{if(!holdAny())return;const el=e.target.closest('[data-a]');if(!el||el.closest('#modalRoot'))return;
  if(!['logout','refresh','viewAs','privacy','profMenu','newProfile'].includes(el.dataset.a))return;e.stopPropagation();e.preventDefault();const ds={...el.dataset};guard(()=>A[ds.a]&&A[ds.a](ds))},true);
window.addEventListener('change',e=>{if(e.target.id!=='profSel'||!holdAny())return;e.stopPropagation();const v=e.target.value;e.target.value=S.active;
  guard(()=>{const s=$('#profSel');if(!s)return;s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))})},true);
window.addEventListener('beforeunload',e=>{if(holdAny()){e.preventDefault();e.returnValue=''}});
{const _la=loadAll;loadAll=async function(){holdClear();await _la();Object.values(S.profiles||{}).forEach(p=>{if(p.ui)delete p.ui.logDate})}}

/* ---------- barras de guardado ---------- */
function holdBar(part,key,lbl){const on=part==='datos'?HOLD.datos:part==='log'?HOLD.log.has(key):HOLD.ci.has(key);
  return `<div class="savebar ${on?'dirty':''}" data-part="${part}"><span class="sbst">${on?'● Cambios sin guardar':'✓ Guardado'}</span><span class="row">${on?`<button class="btn sm ghost" data-a="holdDiscard" data-v="${part}">Descartar</button>`:''}<button class="btn sm pri" data-a="holdSave" data-v="${part}" ${on?'':'disabled'}>${esc(lbl)}</button></span></div>`}
function holdUI(){if(holdAny())setSt('Cambios sin guardar')}
{const _pg=V.programacion;V.programacion=()=>{const h=_pg();const bar=holdBar('datos',null,'Guardar programación');const k=h.indexOf('</h1>');return k<0?bar+h:h.slice(0,k+5)+bar+h.slice(k+5)}}
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);const last=(P.log?.[date]?.sessions||[]).length-1;return si===last?h+holdBar('log',date,'Guardar entrenamiento'):h}}
A.holdSave=d=>{const part=d.v;holdSave(part).then(ok=>{if(ok&&part==='ci'){const r=P.ci.find(x=>x.date===(P.ui.logDate||fd(today())));if(r)wellResult(r.date)}})};
A.holdDiscard=d=>{const part=d.v;confirmM('Descartar cambios',`Se perderán los cambios sin guardar de ${PARTLAB[part]}.`,()=>holdDiscard(part),'Descartar')};

/* ---------- bienestar: guardar con su botón, nota y recomendación ---------- */
const RECO=[
  'Puedes entrenar según lo planificado.',
  'Entrena, pero mantén la intensidad y reduce el volumen (por ejemplo, una serie menos por ejercicio) si las sensaciones no mejoran tras el calentamiento.',
  'Prioriza la recuperación: sesión suave o regenerativa, o descanso. Coméntalo con tu entrenador antes de una sesión exigente.'];
{const _rd=readiness;readiness=function(date){const R=_rd(date);if(R)R.txt=RECO[R.lv];return R}}
function wellResult(date,go){const R=readiness(date);
  const body=R?`<div style="display:flex;gap:16px;align-items:center;margin-bottom:10px"><span class="score" style="background:${R.col};font-size:28px;min-width:2.6em;text-align:center">${R.sc==null?'—':r2(R.sc)}</span><div><b style="font-size:18px">${esc(R.lab)}</b><div class="small muted">Puntuación de bienestar</div></div></div>${readyBox(R,true)}`:'<p>No se ha podido calcular la puntuación: faltan respuestas.</p>';
  modal('Bienestar guardado',body,go?[{l:'Cancelar'},{l:'Continuar con la sesión',pri:true,f:()=>{setTimeout(go,30)}}]:[{l:'Vale',pri:true}])}
function wellForm(date,go){const r=P.ci.find(x=>x.date===date)||{};
  modal('Bienestar del día',`<p class="small muted" style="margin:0">${go?'Para registrar la sesión, contesta cómo estás hoy':'Contesta cómo estás'} (${esc(fmtDY(date))}). Al guardar verás tu puntuación y una recomendación.</p>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">${WREQ.map(([k,l,h])=>`<label class="f">${l}<input class="inp" id="wg_${k}" inputmode="decimal" value="${esc(r[k]??'')}" placeholder="0–10"><span class="small muted" style="font-weight:500">${h}</span></label>`).join('')}
   <label class="f">HRV (rMSSD, opcional)<input class="inp" id="wg_hrv" inputmode="decimal" value="${esc(r.hrv??'')}" placeholder="—"><span class="small muted" style="font-weight:500">si lo mides al despertar</span></label></div><p class="small" id="wgE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Guardar bienestar',pri:true,f:box=>{const val={};let bad=null;
     for(const [k,l] of WREQ){const v=N(String(box.querySelector('#wg_'+k).value).replace(',','.'));if(v==null||v<0||v>10){bad=l;break}val[k]=v}
     if(bad){box.querySelector('#wgE').textContent=`Falta «${bad}» o no está entre 0 y 10.`;return false}
     const h=N(String(box.querySelector('#wg_hrv').value).replace(',','.'));val.hrv=h!=null&&h>0?h:null;
     mut(()=>{let rec=P.ci.find(x=>x.date===date);if(!rec){rec={id:uid(),date,type:'',hrv:null,fatigue:null,sleepQty:null,sleepQual:null,stress:null,painPre:null,pain24:null,done:'',mod:'',info:''};P.ci.push(rec)}Object.assign(rec,val)});
     setTimeout(()=>holdSave('ci').then(ok=>{if(ok)wellResult(date,go)}),30)}}])}
wellGate=function(date,go){const R0=readiness(date);const rec=P.ci.find(x=>x.date===date);if(R0&&!(rec&&HOLD.ci.has(rec.id))){go();return}
  if(R0){modal('Bienestar sin guardar','<p>Guarda primero el bienestar del día.</p>',[{l:'Vale',pri:true}]);return}wellForm(date,go)};
{const _w=wellness;wellness=function(date){const h=_w(date);const r=P.ci.find(x=>x.date===date);if(!r)return h;const k=h.lastIndexOf('</div>');return k<0?h:h.slice(0,k)+holdBar('ci',r.id,'Guardar bienestar')+h.slice(k)}}

/* ---------- repertorio: solo desde Programación, al guardar ---------- */
function exNames(d){const out=new Map();const add=n=>{n=String(n||'').trim();if(n&&!out.has(nk(n)))out.set(nk(n),n)};
  (d.mesos||[]).forEach(m=>{(m.main||[]).forEach(e=>add(e.name));Object.values(m.micro||{}).forEach(c=>(c.days||[]).forEach(dy=>(dy.blocks||[]).forEach(b=>(b.items||[]).forEach(it=>add(it.name)))));Object.values(m.micro||{}).forEach(c=>(c.comp||[]).forEach(b=>(b.items||[]).forEach(it=>add(it.name))))});return out}
function newExercises(pid){const p=S.profiles[pid],sv=SAVED[pid];if(!p||!sv)return [];let old;try{old=exNames(JSON.parse(sv.datos))}catch(e){old=new Map()}
  return [...exNames(p).entries()].filter(([k])=>!old.has(k)&&!repoFind(k)).map(x=>x[1])}
function repoAsk(names){return new Promise(res=>{
  modal('¿Añadir al repertorio?',`<p class="small" style="margin:0">Estos ejercicios de la programación guardada no están en el repertorio. Marca los que quieras añadir:</p>
   <div style="display:grid;gap:6px;max-height:45vh;overflow:auto">${names.map((n,i)=>`<label class="row" style="gap:8px;font-weight:600"><input type="checkbox" class="ck" id="ra_${i}" checked> ${esc(n)}</label>`).join('')}</div>`,
   [{l:'No añadir',f:()=>{res()}},{l:'Añadir seleccionados',pri:true,f:box=>{const sel=names.filter((n,i)=>box.querySelector('#ra_'+i).checked);
     (async()=>{const errs=[];for(const n of sel){const e=await repoInsert({nombre:n});if(e)errs.push(`${n}: ${e}`)}render();
       if(errs.length)setTimeout(()=>modal('Algunos no se añadieron',`<p class="small">${errs.map(esc).join('<br>')}</p>`,[{l:'Vale',pri:true}]),30);else if(sel.length)setSt(`Añadido${sel.length>1?'s':''} al repertorio`);res()})()}}])})}
nameExtras=function(html,admin){return html.replace(/(<input class="ti (?:xw|w)" list="exList" data-b="([^"]+)\.name" value="([^"]*)">)/,(all,inp,path,val)=>{const nm=unesc(val).trim();const pick=`<button class="btn sm ghost" style="min-height:24px;padding:0 6px" data-a="repoPick" data-p="${path}" title="Buscar en el repositorio">🔍 buscar</button>`;
  if(!nm)return all+(admin?' '+pick:'');const r=repoFind(nm);if(r)return all+(admin?' '+pick:'')+vidBtn(r);
  return all+(admin?`<div class="hint">No está en el repertorio · se te propondrá añadirlo al guardar · ${pick}</div>`:'')})};

/* ---------- acciones que se sustituyen cuando ya están todas cargadas ---------- */
setTimeout(()=>{
  A.ciAddDate=d=>wellForm(d.v);
  {const _cd=A.calDay;A.calDay=d=>{KEEPDATE=TAB!=='entrenamiento';_cd(d)}}
  {const _ne=A.newEndu;if(_ne)A.newEndu=d=>{KEEPDATE=TAB!=='entrenamiento';_ne(d)}}
  window.__hold=()=>({pid:HOLD.pid,datos:HOLD.datos,log:[...HOLD.log],ci:[...HOLD.ci]});
},0);
