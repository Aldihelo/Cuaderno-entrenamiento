"use strict";
/* ============ ASCENDR · módulo 24 ============
   - Dolor a las 24 h (si una lesión lo tiene activado): campo en «Al terminar la sesión» y aviso al deportista en
     cualquier pantalla para rellenarlo sin volver a la sesión (s.dolor24, 0–10).
   - Plazos biológicos en cada lesión: texto, duración (días o semanas), fecha de inicio y barra de progreso (l.plazos).
   - Avisos en el calendario: 🔔 cuando hay comentarios nuevos del otro o (para el deportista) el entrenador ha cambiado
     el plan de ese día. Al abrir el día se marca como visto (log[fecha].visto). P.planSig/P.avisos guardan los cambios.
   - Registros manuales: renombrar y eliminar conceptos.
   - Plan de la semana en PDF (vista de impresión). */

const dayKey=()=>comRol();
/* guardar un cambio del día al momento, también si ese día tiene cambios de sesión sin guardar */
async function persistDay(date,fn){P.log=P.log||{};P.log[date]=P.log[date]||{sessions:[]};fn(P.log[date]);
  const held=typeof HOLD!=='undefined'&&HOLD.pid===P.id&&HOLD.log.has(date);
  if(!held){touch(P.id);return}
  const sv=SAVED[P.id];if(!sv||!sb)return;const base=sv.log&&sv.log[date]!=null?JSON.parse(sv.log[date]):{sessions:[]};fn(base);
  try{const {error}=await sb.from('registros').upsert({deportista_id:P.id,fecha:date,datos:base});if(error)throw error;sv.log[date]=JSON.stringify(base)}catch(e){console.error(e)}}

/* ---------- dolor a las 24 h ---------- */
const d24Les=()=>(P&&P.les||[]).filter(l=>!l.alta&&l.dolor24);
const d24On=()=>d24Les().length>0;
const d24Desde=()=>d24Les().map(l=>l.dolor24Desde||'').filter(Boolean).sort()[0]||'';
function d24Pend(){if(!d24On())return [];const td=fd(today()),min=fd(addD(today(),-7)),d0=d24Desde(),desde=d0?fd(addD(pd(d0),-1)):'';const out=[];
  Object.entries(P.log||{}).forEach(([d,L])=>{if(d>=td||d<min||(desde&&d<desde))return;(L.sessions||[]).forEach((s,si)=>{if(['done','swapped','extra'].includes(s.status)&&s.dolor24==null)out.push({d,si,s})})});
  return out.sort((a,b)=>b.d.localeCompare(a.d))}
const d24Btns=(d,si,v)=>`<div class="d24row" role="radiogroup" aria-label="Dolor a las 24 horas, de 0 a 10">${[...Array(11).keys()].map(n=>`<button type="button" class="d24b ${v===n?'on':''}" role="radio" aria-checked="${v===n}" data-a="d24Set" data-d="${d}" data-si="${si}" data-v="${n}">${n}</button>`).join('')}</div>`;
A.d24Set=d=>{const v=+d.v,si=+d.si;persistDay(d.d,L=>{const s=(L.sessions||[])[si];if(s)s.dolor24=v});render()};
const D24HIDE=new Set();
A.d24Later=d=>{D24HIDE.add(d.d+'|'+d.si);render()};
A.les24=d=>{const l=(P.les||[])[+d.i];if(!l)return;mut(()=>{l.dolor24=!l.dolor24;if(l.dolor24&&!l.dolor24Desde)l.dolor24Desde=fd(today())})};
/* en «Al terminar la sesión» */
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);if(s.status==='skipped'||!d24On())return h;
  const tpl=document.createElement('template');tpl.innerHTML=h;const fin=tpl.content.querySelector('.fin');if(!fin)return h;
  const v=N(s.dolor24);fin.insertAdjacentHTML('beforeend',`<div class="d24" style="margin-top:12px"><div class="small" style="font-weight:700;margin-bottom:6px">Dolor a las 24 h (0 = nada, 10 = máximo)</div>${date<fd(today())?d24Btns(date,si,v):'<p class="small muted" style="margin:0">Se rellena mañana; te saldrá un aviso.</p>'}</div>`);
  return tpl.innerHTML}}
/* aviso en cualquier pantalla (solo el deportista) */
{const _r=render;render=function(){_r();if(!P||!ME||comRol()!=='deportista'||(typeof canEdit==='function'&&canEdit()))return;
  const p=d24Pend().filter(x=>!D24HIDE.has(x.d+'|'+x.si));const m=$('#main');if(!p.length||!m)return;const x=p[0];
  m.insertAdjacentHTML('afterbegin',`<div class="d24ban" role="region" aria-label="Dolor a las 24 horas"><div><b>¿Cuánto dolor tienes hoy, 24 h después de «${esc(x.s.name||'tu sesión')}» del ${esc(fmtDY(x.d))}?</b>${p.length>1?`<span class="small muted"> · ${p.length} pendientes</span>`:''}</div>${d24Btns(x.d,x.si,null)}<button class="btn sm ghost" data-a="d24Later" data-d="${x.d}" data-si="${x.si}">Ahora no</button></div>`)}}

/* ---------- plazos biológicos y dolor 24 h en la tarjeta de la lesión ---------- */
const plDays=p=>(N(p.n)||0)*(p.u==='s'?7:1);
function plBar(p,l){const tot=plDays(p);const st=p.desde||l.fecha;if(!tot||!st)return '<span class="small muted">Indica la duración y la fecha de inicio.</span>';
  const el=Math.max(0,Math.round((today()-pd(st))/864e5));const pc=Math.min(100,el/tot*100);const left=tot-el;
  return `<div class="plbar" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${Math.min(el,tot)}" aria-label="${esc(p.txt||'Plazo')}"><i style="width:${pc}%"></i></div><span class="small ${left<=0?'':'muted'}" style="${left<=0?'color:var(--ok);font-weight:700':''}">${left<=0?'✓ Plazo cumplido':`Día ${el} de ${tot} · faltan ${left} día${left===1?'':'s'}`}</span>`}
A.plAdd=d=>{const l=(P.les||[])[+d.i];if(!l)return;mut(()=>{(l.plazos=l.plazos||[]).push({id:uid(),txt:'',n:'',u:'s',desde:l.fecha||fd(today())})})};
A.plDel=d=>{const l=(P.les||[])[+d.i];if(!l)return;const p=(l.plazos||[]).find(x=>x.id===d.id);confirmM('Eliminar plazo',`Se eliminará «${p&&p.txt||'este plazo'}».`,()=>mut(()=>{l.plazos=(l.plazos||[]).filter(x=>x.id!==d.id)}),'Eliminar')};
{const _lc=lesCard;lesCard=function(l,li,ro){const h=_lc(l,li,ro);const tpl=document.createElement('template');tpl.innerHTML=h;const root=tpl.content.firstElementChild;if(!root)return h;
  const ed=!ro&&(typeof canEdit!=='function'||canEdit());const lb=`les.${li}`;const P_=l.plazos||[];
  const pl=ed?`<div class="lesx"><div class="row sp"><b>Plazos biológicos</b><button class="btn sm" data-a="plAdd" data-i="${li}">+ Plazo</button></div>
    ${P_.length?P_.map((p,j)=>`<div class="plrow"><div class="row" style="align-items:end"><label class="f" style="flex:2 1 180px">Qué<input class="inp" data-b="${lb}.plazos.${j}.txt" value="${esc(p.txt||'')}" placeholder="Injerto de plastia, consolidación…"></label>
      <label class="f" style="flex:0 1 90px">Tiempo<input class="inp" inputmode="numeric" data-b="${lb}.plazos.${j}.n" data-t="n" value="${esc(p.n??'')}"></label>
      <label class="f" style="flex:0 1 120px">Unidad<select class="inp" data-b="${lb}.plazos.${j}.u"><option value="d" ${p.u==='d'?'selected':''}>días</option><option value="s" ${p.u!=='d'?'selected':''}>semanas</option></select></label>
      <label class="f" style="flex:0 1 160px">Desde<input class="inp" type="date" data-b="${lb}.plazos.${j}.desde" value="${esc(p.desde||l.fecha||'')}"></label>
      <button class="btn sm ghost" data-a="plDel" data-i="${li}" data-id="${p.id}" aria-label="Eliminar plazo">✕</button></div>${plBar(p,l)}</div>`).join(''):'<p class="small muted" style="margin:4px 0 0">Tiempos de recuperación de tejidos (por ejemplo, «Injerto de plastia · 12 semanas»), con una barra que avanza con los días.</p>'}</div>`
    :P_.length?`<div class="lesx"><b>Plazos biológicos</b>${P_.map(p=>`<div class="plrow"><div class="small" style="font-weight:600">${esc(p.txt||'Plazo')} · ${esc(p.n||'?')} ${p.u==='d'?'días':'semanas'}</div>${plBar(p,l)}</div>`).join('')}</div>`:'';
  const vals=[];Object.entries(P.log||{}).forEach(([d,L])=>(L.sessions||[]).forEach(s=>{if(N(s.dolor24)!=null)vals.push([d,N(s.dolor24)])}));vals.sort((a,b)=>a[0].localeCompare(b[0]));
  const d24=(ed?`<label class="row" style="gap:8px;margin-top:4px"><input type="checkbox" class="ck" data-a="les24" data-i="${li}" ${l.dolor24?'checked':''}> <span class="small"><b>Pedir el dolor a las 24 h</b> de cada sesión (al deportista le saldrá un aviso)</span></label>`:'')+
    (l.dolor24&&vals.length?`<div class="small" style="margin-top:6px"><b>Dolor a las 24 h:</b> ${vals.slice(-8).map(([d,v])=>`<span class="d24v" style="--c:${v<=2?'var(--ok)':v<=5?'var(--warn)':'var(--bad)'}" title="${esc(fmtD(d))}">${esc(fmtD(d).replace(/\s\d{2,4}$/,''))} · <b>${v}</b></span>`).join(' ')}</div>`:'');
  root.insertAdjacentHTML('beforeend',pl+(d24?`<div class="lesx">${d24}</div>`:''));return tpl.innerHTML}}

/* ---------- avisos en el calendario ---------- */
const hashStr=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h};
function planHashes(){const td=fd(today()),to=fd(addD(today(),60));const m={};allPlanDays().forEach(x=>{if(x.date<td||x.date>to)return;const d=x.d;m[x.date]=hashStr((m[x.date]||'')+JSON.stringify({n:d.name,t:d.type,b:d.blocks,ts:d.tests,c:d.compRefs}))});return m}
{const _hs=holdSave;holdSave=async function(part){try{if((part==='datos'||part==='all')&&HOLD.datos&&P&&(HOLD.pid||S.active)===P.id&&isAdmin()){
  const nw=planHashes(),old=P.planSig;const now=Date.now();P.avisos=P.avisos||{};
  if(old){const td=fd(today());new Set([...Object.keys(nw),...Object.keys(old)]).forEach(d=>{if(d>=td&&nw[d]!==old[d])P.avisos[d]=now})}
  const lim=fd(addD(today(),-30));Object.keys(P.avisos).forEach(d=>{if(d<lim)delete P.avisos[d]});P.planSig=nw}}catch(e){console.error(e)}
  return _hs(part)}}
const seenOf=(d,r)=>(((P.log||{})[d]||{}).visto||{})[r]||0;
function dayAlert(d){if(!P)return null;const r=dayKey();const seen=seenOf(d,r);const other=r==='deportista'?'entrenador':'deportista';
  const nc=comsOf(d).filter(c=>c.rol===other&&Date.parse(c.ts)>seen).length;const plan=r==='deportista'&&(P.avisos||{})[d]>seen;
  return nc||plan?{nc,plan}:null}
{const _cal=calendar;calendar=function(){const h=_cal();if(!P)return h;const tpl=document.createElement('template');tpl.innerHTML=h;
  tpl.content.querySelectorAll('.cd[data-v]').forEach(c=>{const a=dayAlert(c.dataset.v);if(!a)return;const cn=c.querySelector('.cn');
    const t=[a.plan?'plan cambiado':'',a.nc?`${a.nc} comentario${a.nc>1?'s':''} nuevo${a.nc>1?'s':''}`:''].filter(Boolean).join(' y ');
    if(cn)cn.insertAdjacentHTML('beforeend',` <span class="bell" title="${t}">🔔</span>`);c.setAttribute('aria-label',(c.getAttribute('aria-label')||'')+' · aviso: '+t)});return tpl.innerHTML}}
{const _co=A.calOpen;A.calOpen=d=>{const date=d.v;const a=dayAlert(date);const r=dayKey();const seen=seenOf(date,r);_co(d);if(!a)return;
  const box=$('#modalRoot .box');if(box){const other=r==='deportista'?'entrenador':'deportista';
    if(a.plan){const h=box.querySelector('h2,h3');const note=`<div class="alert" style="margin:0;border-color:var(--gold);background:var(--soft)">🔔 Tu entrenador ha cambiado el plan de este día. Pulsa «Ir al entrenamiento» para verlo.</div>`;if(h)h.insertAdjacentHTML('afterend',note);else box.insertAdjacentHTML('afterbegin',note)}
    const cs=[...box.querySelectorAll('#comBox .com')];comsOf(date).forEach((c,i)=>{if(c.rol===other&&Date.parse(c.ts)>seen&&cs[i])cs[i].querySelector('.small')?.insertAdjacentHTML('beforeend',' <span class="tag act">Nuevo</span>')})}
  persistDay(date,L=>{L.visto=Object.assign({},L.visto,{[r]:Date.now()})});render()}}

/* ---------- registros manuales: renombrar y eliminar conceptos ---------- */
{const _mc=manRegCard;manRegCard=function(r,ri){const h=_mc(r,ri);if(!(typeof canEdit==='function'&&canEdit()))return h;const tpl=document.createElement('template');tpl.innerHTML=h;
  [...tpl.content.querySelectorAll('.mrc')].forEach((el,ci)=>{const hd=el.querySelector('.row.sp');if(hd)hd.insertAdjacentHTML('beforeend',`<span class="row" style="gap:2px"><button class="btn sm ghost" data-a="mcRen" data-r="${esc(r.id)}" data-c="${ci}" aria-label="Renombrar el concepto">Renombrar</button><button class="btn sm ghost" data-a="mcDel" data-r="${esc(r.id)}" data-c="${ci}" aria-label="Eliminar el concepto">✕</button></span>`)});return tpl.innerHTML}}
A.mcRen=d=>{const r=regById(d.r);if(!r)return;const c0=r.conceptos[+d.c];if(!c0)return;
  modal('Renombrar concepto',`<label class="f">Concepto<input class="inp" id="mcN" value="${esc(c0.nombre)}"></label><label class="f">Unidad<input class="inp" id="mcU" value="${esc(c0.unidad||'')}"></label><p class="small" id="mcE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Guardar',pri:true,f:box=>{const n=box.querySelector('#mcN').value.trim(),u=box.querySelector('#mcU').value.trim();if(!n){box.querySelector('#mcE').textContent='Escribe el nombre.';return false}
     mut(()=>{const x=explicitOf(r);const c=x.conceptos[+d.c];if(!c)return;c.nombre=n;c.unidad=u;(P.manual||[]).forEach(e=>{if(e.reg===x.id&&e.cid===c.id){e.concept=n;e.unit=u}})})}}])};
A.mcDel=d=>{const r=regById(d.r);if(!r)return;const c0=r.conceptos[+d.c];if(!c0)return;
  if(r.conceptos.length<2){confirmM('Eliminar concepto',`«${c0.nombre}» es el único concepto de «${r.nombre}»: un registro necesita al menos uno. ¿Eliminar el registro entero con todos sus valores?`,()=>A.mrDel({r:r.id}),'Eliminar el registro');return}
  const n=regEntries(r,r.implicit?null:c0).length;confirmM('Eliminar concepto',`Se eliminará «${c0.nombre}» de «${r.nombre}» con sus ${n} valor${n===1?'':'es'}.`,()=>mut(()=>{const x=explicitOf(r);const c=x.conceptos[+d.c];if(!c)return;
    P.manual=(P.manual||[]).filter(e=>!(e.reg===x.id&&e.cid===c.id));x.conceptos=x.conceptos.filter(y=>y.id!==c.id)}),'Eliminar')};

/* ---------- plan de la semana en PDF ---------- */
function planWeekHtml(){const ref=pd(P.ui.logDate||fd(today()));const mo=monday(ref);const days=[...Array(7).keys()].map(i=>fd(addD(mo,i)));
  const pl=allPlanDays().filter(x=>days.includes(x.date));const meso=pl[0]?pl[0].m.name:'';
  const blk=(b,date)=>{const it=(b.items||[]).map(i=>`<li><b>${esc(i.name||'')}</b>${planText(i)?' · '+esc(planText(i)):''}${i.note?` <i>(${esc(i.note)})</i>`:''}</li>`).join('');
    const en=(b.endu||[]).map(e=>`<li><b>${esc(enduName(e))}</b> · ${esc(prescFull(e,date))}</li>`).join('');return (it||en)?`<div class="pb"><div class="pbt">${esc(b.name||CATS[b.cat]||b.cat||'')}</div><ul>${it}${en}</ul></div>`:''};
  const body=days.map(d=>{const L=pl.filter(x=>x.date===d);if(!L.length)return '';
    return `<section class="pday"><h2>${esc(fmtDY(d))}</h2>${L.map(x=>`<h3>${esc(x.d.name||'Sesión')}</h3>${(x.d.blocks||[]).map(b=>blk(b,x.date)).join('')}${(x.d.tests||[]).length?`<div class="pb"><div class="pbt">Tests</div><ul>${x.d.tests.map(t=>`<li>${esc(t.nombre)}</li>`).join('')}</ul></div>`:''}`).join('')}</section>`}).join('');
  return `<header class="phead"><div><b>ASCENDR</b> · Plan de entrenamiento</div><div>${esc(P.name)}${meso?' · '+esc(meso):''}</div><div>Semana del ${esc(fmtD(days[0]))} al ${esc(fmtD(days[6]))}</div></header>${body||'<p>No hay sesiones planificadas esta semana.</p>'}<p class="pfoot">Generado el ${esc(new Date().toLocaleDateString('es-ES'))}</p>`}
A.planPdf=()=>{let pa=$('#printArea');if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa)}pa.innerHTML=planWeekHtml();
  document.body.classList.add('printing');const done=()=>{document.body.classList.remove('printing');pa.innerHTML='';window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);window.print()};
{const _en=V.entrenamiento;V.entrenamiento=()=>{const h=_en();const k=h.indexOf('<div class="wstrip">');if(k<0)return h;
  return h.slice(0,k)+`<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn sm" data-a="planPdf">📄 Plan de la semana en PDF</button></div>`+h.slice(k)}}
