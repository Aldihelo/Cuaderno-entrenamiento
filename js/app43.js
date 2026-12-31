"use strict";
/* ============ ASCENDR · módulo 43 (v5.07) ============
   1. Test añadido al plan después de registrar la sesión: aviso y «+ Añadir a la sesión» (solo quien introduce resultados).
   2. Sesiones complementarias: el bloque complementario incluido en un día del microciclo sale en Entrenamiento como una
      sesión aparte ese día (día virtual «<día>~<cid>»), con su registro, RPE, duración y similitud propios. La sesión
      principal ya no lo incluye. La similitud semanal no cuenta las complementarias; la carga (RPE × duración) sí.
      «+ Sesión complementaria» en una sesión registrada crea una sesión aparte (status 'extra', compDe = id de la principal).
   3. Cambiar un ejercicio en el registro (✎): buscador del repositorio; el deportista solo elige ejercicios del repositorio.
   4. Buscador en las ventanas de elegir test (microciclo y fases de una lesión). */

/* ---------- 2 · sesiones complementarias ---------- */
let PLANRAW=false,NOCOMP=false;
const COMPSEP='~';
const isCompId=id=>String(id||'').includes(COMPSEP);
const MAINV=new WeakMap(),VIRT=new Map();
/* el día principal sin sus bloques complementarios (misma referencia mientras no cambien sus bloques) */
function mainView(d){if(!d||!(d.blocks||[]).some(b=>b.compRef))return d;const c=MAINV.get(d);if(c&&c._src===d.blocks)return c.v;
  const v={...d,blocks:d.blocks.filter(b=>!b.compRef)};MAINV.set(d,{_src:d.blocks,v});return v}
/* índice de una pasada: id del día del plan → bloques complementarios que su sesión registrada ya lleva dentro (registros anteriores a v5.07) */
let OCI=null;
function oldCompIdx(){const now=performance.now();if(OCI&&OCI.P===P&&now-OCI.t<40)return OCI.o;const o={};OCI={P,t:now,o};Object.values(P.log||{}).forEach(L=>(L.sessions||[]).forEach(s=>{const id=s.planRef&&s.planRef.dayId;if(!id)return;(s.blocks||[]).forEach(b=>{if(b.compRef)(o[id]=o[id]||new Set()).add(b.compRef)})}));return o}
/* v5.08: el bloque complementario se coloca en días de la semana (cp.wds, 0 = lunes … 6 = domingo), haya o no sesión.
   Antes de la v5.08 se incluía en sesiones (d.compRefs): si cp.wds no existe, sus días son los de esas sesiones. */
function compWds(m,w,cp){if(Array.isArray(cp.wds))return cp.wds;const c=m.micro[w]||{};const o=new Set();
  (c.days||[]).forEach((d,di)=>{if((d.compRefs||[]).includes(cp.cid))o.add(dwd(m,+w,di,d))});return [...o].sort((x,y)=>x-y)}
/* ids de día del plan que ya tienen una sesión registrada (una pasada, 40 ms de caché) */
let LGI=null;
function loggedIds(){const now=performance.now();if(LGI&&LGI.P===P&&now-LGI.t<40)return LGI.o;const o=new Set();LGI={P,t:now,o};
  Object.values(P.log||{}).forEach(L=>(L.sessions||[]).forEach(s=>{if(s.planRef&&s.planRef.dayId)o.add(s.planRef.dayId)}));return o}
/* id de la sesión complementaria de un día: «<día principal>~<cid>» si viene de antes de la v5.08 (incluida en esa sesión
   o ya registrada con ese id); si no, «cw~<meso>~<semana>~<cid>~<día de la semana>» */
function compDayId(m,w,cp,wd,mains,lg){const leg=mains.find(x=>(x.d.compRefs||[]).includes(cp.cid));if(leg)return leg.d.id+COMPSEP+cp.cid;
  const done=mains.find(x=>lg.has(x.d.id+COMPSEP+cp.cid));return done?done.d.id+COMPSEP+cp.cid:['cw',m.id,w,cp.cid,wd].join(COMPSEP)}
function weekComps(m,w,idx,lg){const c=m.micro[w]||{};const days=c.days||[];const out=[];
  (c.comp||[]).forEach(cp=>compWds(m,w,cp).forEach(wd=>{wd=+wd;if(!(wd>=0&&wd<=6))return;
    const mains=days.map((d,di)=>({d,di})).filter(x=>dwd(m,+w,x.di,x.d)===wd);
    if(idx&&mains.some(x=>idx[x.d.id]&&idx[x.d.id].has(cp.cid)))return; /* registro anterior a la v5.07 que lo lleva dentro */
    const id=compDayId(m,w,cp,wd,mains,lg);const leg=mains.find(x=>id===x.d.id+COMPSEP+cp.cid);
    /* la copia que dejó syncComp en la sesión (datos anteriores a la v5.08) o el bloque de la semana */
    const b=(leg&&(leg.d.blocks||[]).find(x=>x.compRef===cp.cid))||compCopy(cp);const main=(leg||mains[0]||{}).d;
    let v=VIRT.get(id);if(!v){v={};VIRT.set(id,v)}
    Object.assign(v,{id,name:`${cp.name||b.name||'Complementaria'} · complementaria`,compDe:main?main.id:null,compDeName:main?(main.name||''):'',compRef:cp.cid,
      type:cp.cat==='resistencia'?'resistencia':'fuerza',wd,blocks:[b],tests:[]});
    out.push({m,w:+w,di:-1,d:v,date:fd(addD(wkDate(m,+w),wd)),comp:true})}));return out}
{const _apd=allPlanDays;allPlanDays=function(){const r=_apd();if(!P)return r;if(NOCOMP)return r.map(pl=>({...pl,d:mainView(pl.d)}));
  const idx=PLANRAW?null:oldCompIdx(),lg=loggedIds();const by=new Map();r.forEach(pl=>{const k=pl.m.id+'|'+pl.w;if(!by.has(k))by.set(k,[]);by.get(k).push(PLANRAW?pl:{...pl,d:mainView(pl.d)})});
  const out=[];mSorted().forEach(m=>Object.keys(m.micro||{}).forEach(w=>{if(+w>=m.weeks.length)return;out.push(...(by.get(m.id+'|'+(+w))||[]),...weekComps(m,+w,idx,lg))}));return out}}
{const _fp=findPlan;findPlan=function(ref){const r=_fp(ref);if(!r||PLANRAW)return r;return isCompId(r.d.id)?r:{...r,d:mainView(r.d)}}}
/* la similitud semanal (y el informe) solo miran las sesiones principales; las avisos del plan, el plan tal cual */
{const _ws=weekStats;weekStats=function(mon){const k=NOCOMP;NOCOMP=true;try{return _ws(mon)}finally{NOCOMP=k}}}
if(typeof reportHtml==='function'){const _rh=reportHtml;reportHtml=function(...a){const k=NOCOMP;NOCOMP=true;try{return _rh(...a)}finally{NOCOMP=k}}}
if(typeof planHashes==='function'){const _ph=planHashes;planHashes=function(){const k=PLANRAW;PLANRAW=true;try{return _ph()}finally{PLANRAW=k}}}
/* «+ Bloque complementario» de una sesión registrada → «+ Sesión complementaria» (sesión aparte el mismo día) */
A.compLog=d=>{const L=P.log?.[d.date];const s=L&&(L.sessions||[]).find(x=>x.id===d.sid);if(!s)return;const cs=compsFor(d.date,s);if(!cs.length)return;
  modal('Añadir sesión complementaria',`<p class="small muted" style="margin:0 0 8px">Se registra como una sesión aparte, el mismo día, que complementa a «${esc(s.name||'esta sesión')}».</p><div style="display:grid;gap:6px">${cs.map((cp,i)=>`<button class="btn" style="justify-content:flex-start;text-align:left" data-cpi="${i}"><span><b>${esc(cp.name)}</b><br><span class="small muted">${esc((cp.items||[]).map(x=>x.name).filter(Boolean).join(' · ')||(cp.endu||[]).map(enduName).join(' · ')||'Sin ejercicios')}</span></span></button>`).join('')}</div>`,[{l:'Cerrar'}]);
  $('#modalRoot').querySelectorAll('[data-cpi]').forEach(b=>b.addEventListener('click',()=>{const cp=cs[+b.dataset.cpi];$('#modalRoot').innerHTML='';
    mut(()=>{const blk=cloneFresh(compCopy(cp));blk.compRef=cp.cid;(blk.items||[]).forEach(it=>{it.done=true;it.dSer=N(it.ser);it.dReps=it.reps;it.dLoad=numLoad(it.load);if(it.mode==='vbt'){it.dRm=N(it.rm);it.dPv=N(it.pv)}if(it.mode==='ce'){it.dCeE=N(it.ceE);it.dCeT=N(it.ceT)}});(blk.endu||[]).forEach(e=>{ensureModel(e);e.done=true;e.real=realFrom(e)});
      addLog(d.date,{id:uid(),planRef:null,status:'extra',compDe:s.id,name:`${cp.name||'Complementaria'} · complementaria`,type:cp.cat==='resistencia'?'resistencia':'fuerza',blocks:[blk],rpe:null,dur:null,note:''})})}))};
{const _sc=sessCard;sessCard=function(date,si,s){let h=_sc(date,si,s);
  h=h.replace(/(<button class="btn sm" data-a="compLog"[^>]*>)\+ Bloque complementario(<\/button>)/,'$1+ Sesión complementaria$2');
  /* de qué sesión es complementaria */
  let de='',isc=false;if(s.planRef&&isCompId(s.planRef.dayId)){isc=true;const pl=findPlan(s.planRef);de=pl&&pl.d.compDeName}else if(s.compDe){isc=true;const f=findSess(s.compDe);de=f&&f.s.name}
  if(isc){const k=h.indexOf('<div class="daybody">');if(k>=0)h=h.slice(0,k)+`<div class="small muted compde" style="margin:8px 14px 0">${de?`Complementa a «${esc(de)}»`:'Sesión complementaria'} · su similitud no cuenta en la de la semana</div>`+h.slice(k)}
  /* 1 · test programado después de registrar */
  const late=lateTests(s);if(late.length&&isAdmin()&&!ASATH){const k=h.indexOf('<div class="daybody">');
    const al=`<div class="alert" style="margin:10px 14px 0"><b>Test programado después de registrar la sesión:</b> ${late.map(t=>esc(t.nombre)).join(', ')}. <button type="button" class="btn sm" data-a="testLate" data-date="${date}" data-sid="${s.id}">+ Añadir a la sesión</button></div>`;
    if(k>=0)h=h.slice(0,k)+al+h.slice(k)}
  return h}}

/* ---------- 1 · test añadido al plan después de registrar ---------- */
function lateTests(s){if(!s||s.status==='skipped'||!s.planRef)return [];const pl=findPlan(s.planRef);if(!pl)return [];
  const have=s.tests||[];return (pl.d.tests||[]).filter(t=>!have.some(x=>(x.testId&&x.testId===t.testId)||(!x.testId&&x.nombre===t.nombre)))}
A.testLate=d=>{const L=P.log?.[d.date];const s=L&&(L.sessions||[]).find(x=>x.id===d.sid);if(!s)return;const late=lateTests(s);if(!late.length)return;
  mut(()=>{s.tests=s.tests||[];late.forEach(t=>s.tests.push({...JSON.parse(JSON.stringify(t)),id:uid(),res:null}))})};

/* ---------- 3 · cambiar el ejercicio del registro con el buscador del repositorio ---------- */
{const _ne=A.nameEd;A.nameEd=d=>{if(!/^log\./.test(String(d.p||''))||NAMED[d.p])return _ne(d);A.regPick(d)}}
A.regPick=d=>{const it=getP(P,d.p);if(!it)return;const pro=isAdmin()&&!ASATH;
  const list=q=>{const k=nk(q||'');const L=REPO.filter(r=>!k||nk(r.nombre+' '+(r.descripcion||'')).includes(k)).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')).slice(0,80);
    const exact=k&&REPO.some(r=>nk(r.nombre)===k);
    const only=pro&&q.trim()&&!exact?`<button class="btn" style="justify-content:flex-start" data-only="1">Usar «${esc(q.trim())}» solo en esta sesión</button>`:'';
    return (L.map(r=>`<button class="btn" style="justify-content:flex-start;text-align:left;width:100%" data-pick="${r.id}" ${nk(r.nombre)===nk(it.name||'')?'aria-current="true"':''}><span><b>${esc(r.nombre)}</b>${nk(r.nombre)===nk(it.name||'')?' <span class="small muted">(actual)</span>':''}${r.descripcion?`<br><span class="small muted">${esc(r.descripcion.slice(0,90))}</span>`:''}</span></button>`).join('')||`<p class="small muted" style="margin:0">${REPO.length?'Ningún ejercicio del repositorio coincide.':'El repositorio está vacío.'}</p>`)+only};
  modal('Cambiar ejercicio',`<p class="small muted" style="margin:0">Ahora: <b>${esc(it.name||'—')}</b>. ${pro?'Elige otro del repositorio o escribe uno nuevo.':'Elige otro ejercicio del repositorio.'}</p>
    <input class="inp" id="rpQ" type="search" placeholder="Buscar en el repositorio" autocomplete="off" aria-label="Buscar ejercicio"><div class="plist" id="rpL" style="display:grid;gap:6px;max-height:50vh;overflow:auto">${list('')}</div>`,[{l:'Cancelar'}]);
  const box=$('#modalRoot');const q=box.querySelector('#rpQ');q.focus();q.addEventListener('input',()=>{box.querySelector('#rpL').innerHTML=list(q.value)});
  const use=n=>{box.innerHTML='';if(nk(n)===nk(it.name||''))return;mut(()=>{const x=getP(P,d.p);x.name=n})};
  q.addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const f=box.querySelector('#rpL [data-pick]');if(f)f.click();else if(pro&&q.value.trim())use(q.value.trim())});
  box.querySelector('#rpL').addEventListener('click',ev=>{const b=ev.target.closest('[data-pick],[data-only]');if(!b)return;
    if(b.dataset.only){use(q.value.trim());return}const r=REPO.find(x=>x.id===b.dataset.pick);if(r)use(r.nombre)})};

/* ---------- 4 · buscador al elegir un test ---------- */
function testFilter(sel){const box=$('#modalRoot');const items=[...box.querySelectorAll(sel)];if(items.length<2)return;
  const host=items[0].parentElement;const inp=document.createElement('input');inp.className='inp';inp.type='search';inp.placeholder='Buscar test';inp.setAttribute('aria-label','Buscar test');inp.autocomplete='off';inp.style.marginBottom='8px';
  host.parentElement.insertBefore(inp,host);const none=document.createElement('p');none.className='small muted';none.style.margin='0';none.textContent='Ningún test coincide.';none.hidden=true;host.appendChild(none);
  inp.addEventListener('input',()=>{const k=nk(inp.value);let n=0;items.forEach(el=>{const t=TESTS.find(x=>x.id===(el.dataset.tid||el.querySelector('[data-tid]')?.dataset.tid));
      const ok=!k||nk(el.textContent+' '+(t?[t.evalua,t.tipo,t.signos].filter(Boolean).join(' '):'')).includes(k);el.hidden=!ok;if(ok)n++});none.hidden=n>0});
  setTimeout(()=>inp.focus(),0)}
{const _dt=A.dayTestAdd;A.dayTestAdd=d=>{_dt(d);testFilter('[data-tid]')}}
{const _lt=A.lesPhTest;A.lesPhTest=d=>{_lt(d);const box=$('#modalRoot');const g=box.querySelector('[data-tid]')?.closest('div');if(g){g.style.maxHeight='50vh';g.style.overflow='auto'}testFilter('label:has(>[data-tid])')}}
/* textos del microciclo: el bloque complementario se registra como sesión aparte */
{const _mc=V.microciclo;V.microciclo=()=>_mc().replace('(salvo en las sesiones ya realizadas). También se pueden añadir desde Entrenamiento.','(salvo en las sesiones ya realizadas). En Entrenamiento salen como una sesión aparte ese día, que complementa a la principal; también se pueden añadir desde allí.')}
{const _r=render;render=function(){_r();try{if(TAB==='programacion'||TAB==='mio')document.querySelectorAll('#main .blk .small').forEach(e=>{if(/^Bloque complementario «/.test(e.textContent)&&!e.dataset.sep){e.dataset.sep='1';e.insertAdjacentText('beforeend',' · en Entrenamiento es una sesión aparte')}})}catch(e){console.error(e)}}}
/* %PV por debajo del 10 % en el microciclo: aviso de que la estimación del C.E. está fuera de lo estudiado */
{const _r=render;render=function(){_r();try{if(TAB!=='programacion'&&TAB!=='mio')return;document.querySelectorAll('#main input[data-b$=".pv"]').forEach(i=>{const v=N(String(i.value).replace(',','.'));const low=v!=null&&v>0&&v<PVLOW;
  i.classList.toggle('pvlow',low);i.title=low?'Por debajo del 10 % de PV no hay datos: las repeticiones hechas son una estimación fuera de lo estudiado':''})}catch(e){console.error(e)}}}

/* ---------- v5.07 (sw 5.07.1) · nota de cada test realizado (t.nota en la sesión) ----------
   La escribe quien introduce los resultados; el deportista la ve debajo del resultado, salvo si el test está oculto.
   En Rendimiento › Tests sale la columna «Nota» (app19.js). */
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);const T=s.tests||[];if(!T.length||s.status==='skipped')return h;
  const tpl=document.createElement('template');tpl.innerHTML=h;const blk=[...tpl.content.querySelectorAll('.blk')].find(b=>b.querySelector('.blktitle')?.textContent==='Tests');if(!blk)return h;
  const cards=[...blk.children].filter(c=>c.classList.contains('card'));const ed=isAdmin()&&!ASATH;
  T.forEach((t,ti)=>{const c=cards[ti];if(!c)return;
    if(ed)c.insertAdjacentHTML('beforeend',`<label class="f tnota" style="margin-top:8px">Nota<textarea class="inp" rows="2" data-b="log.${date}.sessions.${si}.tests.${ti}.nota" placeholder="Observaciones: dolor, compensaciones, sensaciones…" aria-label="Nota del test ${esc(t.nombre)}">${esc(t.nota||'')}</textarea></label>`);
    else if(filled(t.nota)&&!(typeof testOculto==='function'&&testOculto(testKey(t))))c.insertAdjacentHTML('beforeend',`<p class="small tnota" style="margin:8px 0 0;white-space:pre-wrap"><b>Nota:</b> ${esc(t.nota)}</p>`)});
  return tpl.innerHTML}}
