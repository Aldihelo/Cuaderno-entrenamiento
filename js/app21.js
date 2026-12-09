"use strict";
/* ============ ASCENDR · módulo 21: Evolución reorganizada, fatiga al terminar la sesión y «Mis clases» ============
   - Fatiga al terminar la sesión: escala visual analógica 1–5 con palabras y caras (s.fatiga en cada sesión).
   - Evolución › Fuerza: evolución por ejercicio (registros VBT + registros manuales de los entrenamientos de los
     ejercicios principales, con %RM por carácter del esfuerzo y RM estimado), registros manuales con nombre y conceptos,
     registro de lo realizado (sesión y similitud) y tests. Evolución › Resistencia: añade la evolución de la VAM.
   - El deportista ve su propia Evolución (solo lectura).
   - «Mis clases» pasa del menú a una pestaña junto a «Mis deportistas» (solo el administrador). */

{const _lc=lineChart;lineChart=function(el,s,o){if(!el)return;return _lc(el,s,o)}}
const canEdit=()=>isAdmin()&&!(typeof ASATH!=='undefined'&&ASATH);

/* ---------- fatiga al terminar la sesión (1–5) ---------- */
const FATIGA=[[1,'😄','Nada cansado','#5cc98f'],[2,'🙂','Poco cansado','#a6cf5f'],[3,'😐','Algo cansado','#e3b04b'],[4,'😣','Muy cansado','#f0883e'],[5,'😫','Agotado','#ef6b55']];
function fatigaBox(date,si,s){const v=N(s.fatiga);
  return `<div class="fatiga"><div class="small" style="font-weight:700;margin-bottom:6px">Fatiga al terminar la sesión</div><div class="fatrow" role="radiogroup" aria-label="Fatiga al terminar la sesión">${FATIGA.map(([n,f,l,c])=>`<button type="button" class="fatb ${v===n?'on':''}" style="--fc:${c}" role="radio" aria-checked="${v===n}" data-a="fatSet" data-d="${date}" data-si="${si}" data-v="${n}"><span class="fe" aria-hidden="true">${f}</span><b>${n}</b><span class="fl">${l}</span></button>`).join('')}</div></div>`}
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);if(s.status==='skipped')return h;const i=h.indexOf('RPE sesión (0–10)');if(i<0)return h;
  const k=h.lastIndexOf('<div class="row" style="margin-top:10px;align-items:end">',i);if(k<0)return h;return h.slice(0,k)+fatigaBox(date,si,s)+h.slice(k)}}
A.fatSet=d=>{const s=P.log?.[d.d]?.sessions?.[+d.si];if(!s)return;const v=+d.v;mut(()=>{s.fatiga=N(s.fatiga)===v?null:v})};
const fatTxt=v=>{const f=FATIGA.find(x=>x[0]===N(v));return f?`${f[1]} ${f[2]}`:'—'};

/* ---------- Evolución › Fuerza: evolución por ejercicio ---------- */
function vbtRecs(k){return (P.vbt||[]).filter(e=>e.date&&nk(e.ex)===k&&N(e.load)!=null).map(e=>{const load=N(e.load),rm=rmBest(e);
  return {date:e.date,src:'vbt',load,rm,pct:N(e.int)??(rm?load/rm*100:null),det:N(e.vel)!=null?`${r2(N(e.vel))} m/s`:''}})}
function manRecs(k,mainSet){if(!mainSet.has(k))return [];const out=[];
  Object.entries(P.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach(s=>{if(s.status==='skipped')return;(s.blocks||[]).forEach(b=>(b.items||[]).forEach(it=>{
    if(!it.name||nk(it.name)!==k||it.done===false||N(it.dLoad)==null)return;const load=N(it.dLoad),pos=N(it.dCeT),pct=pos?aePct(pos):null;
    out.push({date,src:'man',load,pct,rm:pct?load/(pct/100):null,det:[N(it.dSer)!=null||it.dReps?`${N(it.dSer)??'?'}×${esc(it.dReps??'?')}`:'',N(it.dCeE)!=null?`C.E. ${N(it.dCeE)}(${pos??'?'})`:'sin carácter del esfuerzo'].filter(Boolean).join(' · ')})}))}));
  return out}
function evoEjSection(){const C=exCatalog();const mainSet=new Set(C.main);const keys=[...new Set([...(P.vbt||[]).filter(e=>e.ex&&e.date).map(e=>nk(e.ex)),...C.main.filter(k=>manRecs(k,mainSet).length)])].filter(k=>C.disp[k]||true);
  const disp=k=>C.disp[k]||((P.vbt||[]).find(e=>nk(e.ex)===k)||{}).ex||k;
  if(!keys.length)return `<div class="sec card" id="evoEj"><h2>Evolución por ejercicio</h2><div class="empty" style="margin-top:10px">Aún no hay registros. Aparecen aquí los registros VBT (Valoraciones › VBT) y las cargas anotadas en los entrenamientos de los ejercicios principales.</div></div>`;
  const one=keys.includes(P.ui.evoEj)?P.ui.evoEj:keys[0];const V0=vbtRecs(one),M0=manRecs(one,mainSet);const all=[...V0,...M0].sort((a,b)=>b.date.localeCompare(a.date));
  const pts=(L,f)=>L.filter(r=>f(r)!=null).map(r=>[+pd(r.date),f(r)]);
  AFTER.push(()=>{lineChart($('#evoEjKg'),[{name:'Carga · VBT',unit:' kg',color:'var(--blue)',pts:pts(V0,r=>r.load)},{name:'RM estimado · VBT',unit:' kg',color:'var(--blue)',dash:true,pts:pts(V0,r=>r.rm)},{name:'Carga · registro manual',unit:' kg',color:'var(--ok)',pts:pts(M0,r=>r.load)},{name:'RM estimado · registro manual',unit:' kg',color:'var(--ok)',dash:true,pts:pts(M0,r=>r.rm)}]);
    lineChart($('#evoEjPct'),[{name:'%RM · VBT',unit:' %RM',color:'var(--blue)',pts:pts(V0,r=>r.pct)},{name:'%RM · registro manual',unit:' %RM',color:'var(--ok)',pts:pts(M0,r=>r.pct)}])});
  const rows=all.map(r=>`<tr><td style="white-space:nowrap">${esc(fmtDY(r.date))}</td><td>${r.src==='vbt'?'<span class="tag act">VBT</span>':'<span class="tag">Registro manual</span>'}</td><td class="n">${r1(r.load)} kg</td><td class="n">${r.pct!=null?r1(r.pct)+' %':'—'}</td><td class="n">${r.rm!=null?r1(r.rm)+' kg':'—'}</td><td class="small muted">${r.det}</td></tr>`).join('');
  return `<div class="sec card" id="evoEj"><div class="row sp"><h2>Evolución por ejercicio</h2><select class="inp" style="width:auto;max-width:100%" data-u="evoEj" aria-label="Ejercicio">${keys.map(k=>`<option value="${esc(k)}" ${k===one?'selected':''}>${esc(disp(k))}${mainSet.has(k)?' (principal)':''}</option>`).join('')}</select></div>
   <p class="small muted" style="margin:4px 0 0">Registros VBT y, en los ejercicios principales, la carga anotada en los entrenamientos (<b>registro manual</b>): su %RM sale del carácter del esfuerzo (repeticiones posibles: 1 = 100 %, 2 = 95 %, 4 = 90 %…) y el RM estimado = carga ÷ %RM.</p>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));margin-top:10px">
    <div><h3>Carga y RM estimado</h3><div class="fig" style="min-height:220px"><svg id="evoEjKg"></svg></div></div>
    <div><h3>%RM</h3><div class="fig" style="min-height:220px"><svg id="evoEjPct"></svg></div></div></div>
   <div class="legend"><span><i style="background:var(--blue)"></i>VBT</span><span><i style="background:var(--ok)"></i>Registro manual (entrenamiento)</span><span class="muted">Línea discontinua: RM estimado</span></div>
   <details style="margin-top:10px" ${all.length<=8?'open':''}><summary class="small" style="cursor:pointer;font-weight:700">Registros (${all.length})</summary><div class="scroll"><table class="t" style="margin-top:6px"><thead><tr><th>Fecha</th><th>Origen</th><th class="n">Carga</th><th class="n">%RM</th><th class="n">RM estimado</th><th>Detalle</th></tr></thead><tbody>${rows}</tbody></table></div></details></div>`}

/* ---------- registros manuales: nombre + conceptos ---------- */
/* P.manReg=[{id, nombre, conceptos:[{id, nombre, unidad}]}]; los valores siguen en P.manual
   ({id, date, concept, value, unit, note, reg, cid}). Los valores antiguos sin «reg» forman un registro por concepto. */
function manRegs(){const regs=(P.manReg||[]).map(r=>({...r,implicit:false}));const imp={};
  (P.manual||[]).forEach(e=>{if(e.reg&&(P.manReg||[]).some(r=>r.id===e.reg))return;const k=nk(e.concept);if(!k)return;
    if(!imp[k])imp[k]={id:'c:'+k,nombre:e.concept,implicit:true,conceptos:[{id:'c:'+k,nombre:e.concept,unidad:e.unit||''}]};else if(e.unit&&!imp[k].conceptos[0].unidad)imp[k].conceptos[0].unidad=e.unit});
  return [...regs,...Object.values(imp)]}
const regEntries=(r,c)=>(P.manual||[]).map((e,i)=>({e,i})).filter(({e})=>r.implicit?(!e.reg||!(P.manReg||[]).some(x=>x.id===e.reg))&&nk(e.concept)===nk(r.nombre):e.reg===r.id&&(!c||e.cid===c.id));
function manRegCard(r,ri){const ed=canEdit();const today_=fd(today());
  const concs=r.conceptos.map((c,ci)=>{const ents=regEntries(r,r.implicit?null:c).filter(({e})=>e.date&&N(e.value)!=null).map(x=>x.e).sort((a,b)=>a.date.localeCompare(b.date));const u=c.unidad||'';
    const f=ents.length?N(ents[0].value):null,l=ents.length?N(ents.at(-1).value):null;
    if(ents.length>1)AFTER.push(()=>lineChart($(`#mr${ri}_${ci}`),[{name:c.nombre,unit:u?' '+u:'',pts:ents.map(e=>[+pd(e.date),N(e.value)])}]));
    return `<div class="mrc"><div class="row sp"><b>${esc(c.nombre)}${u?` <span class="small muted" style="font-weight:500">(${esc(u)})</span>`:''}</b><span class="small muted">${ents.length} valor${ents.length===1?'':'es'}${l!=null?` · último <b style="color:var(--ink)">${r2(l)} ${esc(u)}</b>`:''}${ents.length>1&&f?` · ${(l>=f?'+':'')+r1((l-f)/Math.abs(f)*100)} % desde el primero`:''}</span></div>${ents.length>1?`<div class="fig" style="min-height:150px"><svg id="mr${ri}_${ci}"></svg></div>`:''}</div>`}).join('');
  const byDate={};regEntries(r,null).forEach(({e,i})=>{const k=e.date||'';(byDate[k]=byDate[k]||[]).push({e,i})});
  const dates=Object.keys(byDate).sort((a,b)=>b.localeCompare(a));
  const table=dates.length?`<details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:700">Ver los registros (${dates.length} fecha${dates.length===1?'':'s'})</summary><div class="scroll"><table class="t" style="margin-top:6px"><thead><tr><th>Fecha</th>${r.conceptos.map(c=>`<th class="n">${esc(c.nombre)}</th>`).join('')}<th>Nota</th>${ed?'<th></th>':''}</tr></thead><tbody>
    ${dates.map(d=>{const L=byDate[d];return `<tr><td style="white-space:nowrap">${esc(d?fmtDY(d):'—')}</td>${r.conceptos.map(c=>{const x=L.find(({e})=>r.implicit||e.cid===c.id);return `<td class="n">${x&&N(x.e.value)!=null?esc(r2(N(x.e.value))):'—'}</td>`}).join('')}<td class="small muted">${esc(L.map(({e})=>e.note).filter(Boolean).join(' · '))}</td>${ed?`<td><button class="btn sm ghost" data-a="mrDelDate" data-r="${esc(r.id)}" data-d="${esc(d)}" aria-label="Eliminar los valores de esa fecha">✕</button></td>`:''}</tr>`}).join('')}</tbody></table></div></details>`:'';
  const form=ed?`<div class="row" style="margin-top:10px;align-items:end"><label class="f">Fecha<input class="inp" type="date" id="mrD${ri}" value="${today_}"></label>${r.conceptos.map((c,ci)=>`<label class="f">${esc(c.nombre)}${c.unidad?' ('+esc(c.unidad)+')':''}<input class="inp" style="width:7em" id="mrV${ri}_${ci}" inputmode="decimal"></label>`).join('')}<label class="f" style="flex:1 1 140px">Nota<input class="inp" id="mrN${ri}"></label><button class="btn pri" data-a="mrAddVals" data-r="${esc(r.id)}" data-i="${ri}">+ Añadir valores</button></div><p class="small" id="mrE${ri}" style="margin:4px 0 0;color:var(--bad)"></p>`:'';
  return `<div class="card"><div class="row sp"><h3 style="margin:0">${esc(r.nombre)}</h3>${ed?`<span class="row"><button class="btn sm" data-a="mrConcAdd" data-r="${esc(r.id)}">+ Concepto</button>${r.implicit?'':`<button class="btn sm ghost" data-a="mrRename" data-r="${esc(r.id)}">Renombrar</button>`}<button class="btn sm ghost" data-a="mrDel" data-r="${esc(r.id)}">Eliminar</button></span>`:''}</div>
   <div class="mrgrid">${concs}</div>${form}${table}</div>`}
function manSection(){const R=manRegs();const ed=canEdit();
  return `<div class="sec" id="manRegs"><div class="row sp"><h2>Registros manuales</h2>${ed?'<button class="btn pri" data-a="mrNew">+ Nuevo registro</button>':''}</div>
   <p class="small muted" style="margin:4px 0 0">Cada registro tiene un nombre y uno o más conceptos (por ejemplo, «Composición corporal»: peso y % graso).</p>
   ${R.length?`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));margin-top:10px">${R.map(manRegCard).join('')}</div>`:`<div class="empty" style="margin-top:10px">Aún no hay registros manuales.${ed?' Crea el primero con «+ Nuevo registro».':''}</div>`}</div>`}
function concRowsHtml(n){return Array.from({length:n},(_,i)=>`<div class="row mrrow"><input class="inp" style="flex:1 1 180px" placeholder="Concepto ${i+1}${i?' (opcional)':''}" data-mc="n"><input class="inp" style="width:7em" placeholder="Unidad" data-mc="u"></div>`).join('')}
A.mrNew=()=>{modal('Nuevo registro manual',`<label class="f">Nombre del registro<input class="inp" id="mrNm" placeholder="Composición corporal, salto vertical…"></label>
   <div class="small" style="font-weight:700">Conceptos (al menos uno)</div><div id="mrRows" style="display:grid;gap:6px">${concRowsHtml(1)}</div>
   <button type="button" class="btn sm" id="mrMore">+ Otro concepto</button><p class="small" id="mrErr" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Crear registro',pri:true,f:box=>{const nm=box.querySelector('#mrNm').value.trim();const cs=[...box.querySelectorAll('.mrrow')].map(r=>({nombre:r.querySelector('[data-mc="n"]').value.trim(),unidad:r.querySelector('[data-mc="u"]').value.trim()})).filter(c=>c.nombre);
     if(!nm){box.querySelector('#mrErr').textContent='Pon un nombre al registro.';return false}if(!cs.length){box.querySelector('#mrErr').textContent='Añade al menos un concepto.';return false}
     mut(()=>{P.manReg=P.manReg||[];P.manReg.push({id:uid(),nombre:nm,conceptos:cs.map(c=>({id:uid(),...c}))})})}}]);
  const b=$('#mrMore');if(b)b.addEventListener('click',()=>{$('#mrRows').insertAdjacentHTML('beforeend',concRowsHtml(1).replace('Concepto 1','Concepto extra (opcional)'))})};
function regById(id){return manRegs().find(r=>r.id===id)}
function explicitOf(r){if(!r.implicit)return (P.manReg||[]).find(x=>x.id===r.id);
  P.manReg=P.manReg||[];const c0={id:uid(),nombre:r.nombre,unidad:r.conceptos[0].unidad||''};const nr={id:uid(),nombre:r.nombre,conceptos:[c0]};
  regEntries(r,null).forEach(({e})=>{e.reg=nr.id;e.cid=c0.id});P.manReg.push(nr);return nr}
A.mrAddVals=d=>{const r=regById(d.r);if(!r)return;const i=d.i;const date=$('#mrD'+i).value||fd(today());const note=$('#mrN'+i).value.trim();
  const vals=r.conceptos.map((c,ci)=>({c,v:N(String($(`#mrV${i}_${ci}`).value||'').replace(',','.'))})).filter(x=>x.v!=null);
  if(!vals.length){const e=$('#mrE'+i);if(e)e.textContent='Escribe al menos un valor.';return}
  mut(()=>{vals.forEach(({c,v},k)=>{const e={id:uid(),date,concept:c.nombre,value:v,unit:c.unidad||'',note:k?'':note};if(!r.implicit){e.reg=r.id;e.cid=c.id}P.manual.push(e)})})};
A.mrConcAdd=d=>{const r=regById(d.r);if(!r)return;modal('Añadir concepto',`<p class="small muted" style="margin:0">Registro «${esc(r.nombre)}».</p><div class="row"><label class="f" style="flex:1 1 200px">Concepto<input class="inp" id="mcN"></label><label class="f">Unidad<input class="inp" style="width:7em" id="mcU"></label></div><p class="small" id="mcE" style="margin:0;color:var(--bad)"></p>`,
  [{l:'Cancelar'},{l:'Añadir',pri:true,f:box=>{const n=box.querySelector('#mcN').value.trim();if(!n){box.querySelector('#mcE').textContent='Escribe el nombre del concepto.';return false}
    mut(()=>{const x=explicitOf(r);x.conceptos.push({id:uid(),nombre:n,unidad:box.querySelector('#mcU').value.trim()})})}}])};
A.mrRename=d=>{const x=(P.manReg||[]).find(r=>r.id===d.r);if(!x)return;modal('Renombrar registro',`<label class="f">Nombre<input class="inp" id="rnN" value="${esc(x.nombre)}"></label>`,[{l:'Cancelar'},{l:'Guardar',pri:true,f:box=>{const n=box.querySelector('#rnN').value.trim();if(!n)return false;mut(()=>{x.nombre=n})}}])};
A.mrDel=d=>{const r=regById(d.r);if(!r)return;const n=regEntries(r,null).length;confirmM('Eliminar registro',`Se eliminará «${r.nombre}» y sus ${n} valor${n===1?'':'es'}.`,()=>mut(()=>{const ids=new Set(regEntries(r,null).map(x=>x.e.id));P.manual=P.manual.filter(e=>!ids.has(e.id));if(!r.implicit)P.manReg=(P.manReg||[]).filter(x=>x.id!==r.id)}),'Eliminar')};
A.mrDelDate=d=>{const r=regById(d.r);if(!r)return;const ids=new Set(regEntries(r,null).filter(({e})=>(e.date||'')===d.d).map(x=>x.e.id));confirmM('Eliminar valores',`Se eliminarán los valores de «${r.nombre}» del ${d.d?fmtD(d.d):'registro sin fecha'}.`,()=>mut(()=>{P.manual=P.manual.filter(e=>!ids.has(e.id))}),'Eliminar')};

/* ---------- registro de lo realizado: sesión y similitud ---------- */
function regLog2(){const n=P.ui.regRange==='30'?30:7;const to=today(),from=addD(to,-(n-1)),f0=fd(from),f1=fd(to);const S=[];let skipped=0;
  Object.entries(P.log||{}).forEach(([date,L])=>{if(date<f0||date>f1)return;(L.sessions||[]).forEach(s=>{if(s.status==='skipped'){skipped++;return}S.push({date,s})})});
  S.sort((a,b)=>b.date.localeCompare(a.date));
  const rows=S.map(({date,s})=>{const sim=similarity(s,date);return `<tr><td style="white-space:nowrap"><button class="btn sm ghost" style="color:var(--blue)" data-a="calDay" data-v="${date}">${fmtDY(date)}</button></td><td><b>${esc(s.name||'Sesión')}</b> <span class="tag st-${esc(s.status)}">${esc(STATUS[s.status]||s.status)}</span></td><td class="n calc" style="color:${simColor(sim)}">${sim==null?'—':Math.round(sim)+' %'}</td></tr>`}).join('');
  return `<div class="sec" id="regLog"><div class="row sp"><h2>Registro de lo realizado</h2><select class="inp" style="width:auto" data-u="regRange" aria-label="Periodo"><option value="7" ${n===7?'selected':''}>Última semana</option><option value="30" ${n===30?'selected':''}>Último mes</option></select></div>
   <p class="small muted" style="margin:4px 0 8px"><b style="color:var(--ink)">${S.length} ${S.length===1?'sesión realizada':'sesiones realizadas'}</b> del ${fmtD(from)} al ${fmtD(to)}${skipped?` · ${skipped} no realizada${skipped>1?'s':''}`:''}</p>
   ${S.length?`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Sesión</th><th class="n">Similitud</th></tr></thead><tbody>${rows}</tbody></table></div>`:`<div class="empty">No hay sesiones realizadas ${n===7?'en la última semana':'en el último mes'}.${n===7?' Prueba con «Último mes».':''}</div>`}</div>`}

/* ---------- VAM (Resistencia) ---------- */
function vamSection(){const L=(P.vam||[]).filter(x=>x.date&&N(x.kmh)).sort((a,b)=>a.date.localeCompare(b.date));if(new Set(L.map(x=>x.date+'|'+N(x.kmh))).size<2)return '';
  AFTER.push(()=>lineChart($('#vamEvo'),[{name:'VAM',unit:' km/h',color:'var(--gold)',pts:L.map(x=>[+pd(x.date),N(x.kmh)])}]));const f=N(L[0].kmh),l=N(L.at(-1).kmh);
  return `<div class="sec card" id="vamEvoCard"><div class="row sp"><h2>Evolución de la VAM</h2><span class="small muted">${L.length} pruebas · de <b style="color:var(--ink)">${r2(f)}</b> a <b style="color:var(--ink)">${r2(l)} km/h</b> (${(l>=f?'+':'')+r1((l-f)/f*100)} %)</span></div><div class="fig" style="min-height:200px;margin-top:8px"><svg id="vamEvo"></svg></div></div>`}

/* ---------- vista de Evolución ---------- */
TABS_ATH.push(['evolucion','Evolución']);
{const _ev=V.evolucion;V.evolucion=()=>{if(P.ui.evoTab==='manual')P.ui.evoTab='fuerza';const etab=P.ui.evoTab||'fuerza';
  let h=_ev().replace(/<button class="chip[^"]*" data-a="evoTab" data-v="manual">Manual<\/button>/,'');
  const cm=h.match(/<div class="sec chips">[\s\S]*?<\/div>/);const chips=cm?cm[0]:'';
  if(etab!=='fuerza'){const vs=vamSection();if(!vs||!cm)return h;const k=h.indexOf(chips)+chips.length;return h.slice(0,k)+vs+h.slice(k)}
  const ti=h.indexOf('<div class="sec card" id="testsEvo">');const tests=ti>=0?h.slice(ti):'';
  return `<h1>Evolución</h1><p class="lead">${canEdit()?'Cargas, %RM y RM estimado de cada ejercicio, registros manuales y sesiones realizadas.':'Tu evolución: cargas, %RM y RM estimado, registros y sesiones realizadas.'}</p>${chips}${evoEjSection()}${manSection()}${regLog2()}${tests}`}}
/* el deportista solo puede ver su Evolución */
{const _r=render;render=function(){_r();if(TAB==='evolucion'&&!canEdit())$('#main').querySelectorAll('[data-b]').forEach(x=>{x.disabled=true})}}

/* ---------- «Mis clases» junto a «Mis deportistas» ---------- */
{const _vc=V.clases;V.clases=()=>_vc().replace('<h1>Clases</h1>','<h1>Mis clases</h1>')}
{const _r=render;render=function(){_r();const b=$('#clasesBtn');if(b)b.style.display='none';
  if(!P&&TAB==='clases'&&ME&&typeof isSuper==='function'&&isSuper())$('#main').innerHTML=V.clases();
  if(!ME||!(typeof isSuper==='function'&&isSuper())||(typeof ASATH!=='undefined'&&ASATH)||!isGestor()||(P&&inAthTab()))return;
  const nav=$('#tabs');if(nav&&!nav.querySelector('a[href="#clases"]'))nav.insertAdjacentHTML('beforeend',`<a href="#clases" class="${TAB==='clases'?'on':''}">Mis clases</a>`)}}

/* ---------- tests: el entrenador elige cuáles ve el deportista ----------
   P.testOcultos = {clave:true} (clave = testId del catálogo o, si no hay, el nombre). Por defecto todos visibles.
   Un test oculto no aparece en Evolución › Tests del deportista y, en la sesión y en «Mi readaptación», ve el
   protocolo y si el objetivo está cumplido, pero no el resultado. */
const testKey=t=>t?(t.testId||t.nombre||''):'';
const testOculto=k=>!!(k&&P&&P.testOcultos&&P.testOcultos[k]);
const verTodo=()=>canEdit();
A.testVis=d=>{const k=d.k;if(!k)return;mut(()=>{P.testOcultos=P.testOcultos||{};if(P.testOcultos[k])delete P.testOcultos[k];else P.testOcultos[k]=true})};
const visChk=(k,nm)=>`<label class="row tvis" style="gap:6px;font-weight:600"><input type="checkbox" class="ck" data-a="testVis" data-k="${esc(k)}" ${testOculto(k)?'':'checked'} aria-label="${esc(nm)}: visible para el deportista"> <span class="small">${testOculto(k)?'Oculto al deportista':'Visible para el deportista'}</span></label>`;
/* Evolución › Tests: el deportista solo ve los visibles; el entrenador elige */
let TVIS=false;
{const _tr=testResults;testResults=function(p){const R=_tr(p);return TVIS?R.filter(x=>!testOculto(testKey(x.t))):R}}
{const _ev=V.evolucion;V.evolucion=()=>{TVIS=!verTodo();let h;try{h=_ev()}finally{TVIS=false}
  if(!verTodo())return h;const R=testResults();if(!R.length)return h;const ks=[...new Map(R.map(x=>[testKey(x.t),x.t.nombre])).entries()];
  const box=`<div class="tvisbox"><div class="small" style="font-weight:700">Qué ve el deportista</div><div class="row" style="margin-top:4px">${ks.map(([k,nm])=>`<span class="tvisi"><b class="small">${esc(nm)}</b>${visChk(k,nm)}</span>`).join('')}</div></div>`;
  const i=h.indexOf('<div class="sec card" id="testsEvo">');if(i<0)return h;const j=h.indexOf('</div>',h.indexOf('data-u="testSel"',i));if(j<0)return h;
  return h.slice(0,j+6)+box+h.slice(j+6)}}
/* sesión: el entrenador marca la visibilidad; el deportista no ve el resultado de los ocultos */
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);const T=s.tests||[];if(!T.length)return h;
  const ed=verTodo();if(!ed&&!T.some(t=>testOculto(testKey(t))))return h;
  const tpl=document.createElement('template');tpl.innerHTML=h;const blk=[...tpl.content.querySelectorAll('.blk')].find(b=>b.querySelector('.blktitle')?.textContent==='Tests');if(!blk)return h;
  const cards=[...blk.children].filter(c=>c.classList.contains('card'));
  T.forEach((t,ti)=>{const c=cards[ti];if(!c)return;const k=testKey(t);
    if(ed){const hd=c.querySelector('.row.sp');if(hd)hd.insertAdjacentHTML('beforeend',visChk(k,t.nombre))}
    else if(testOculto(k)){const sp=c.querySelector('.row.sp');if(sp)[...sp.children].slice(1).forEach(x=>x.remove());const rr=c.querySelector('.row[style*="align-items:end"]');if(rr)rr.innerHTML='<span class="small muted">Tu entrenador ha registrado este test; el resultado no es visible.</span>'}});
  return tpl.innerHTML}}
/* «Mi readaptación»: objetivos vinculados a un test oculto, sin el valor */
{const _lc=lesCard;lesCard=function(l,li,ro){const h=_lc(l,li,ro);if(!ro||verTodo())return h;
  const hid=(l.fases||[]).some(f=>(f.objetivos||[]).some(o=>o.tipo==='grad'&&o.testId&&testOculto(o.testId)));if(!hid)return h;
  const tpl=document.createElement('template');tpl.innerHTML=h;const blks=tpl.content.querySelectorAll('.blk');
  (l.fases||[]).forEach((f,fi)=>{const rows=blks[fi]?blks[fi].querySelectorAll('tbody tr'):[];(f.objetivos||[]).forEach((o,oi)=>{
    if(!(o.tipo==='grad'&&o.testId&&testOculto(o.testId)))return;const td=rows[oi]&&rows[oi].children[1];if(!td)return;
    td.innerHTML=`<span class="small">${objOk(o)?'✓ Cumplido':'Pendiente'}</span> <span class="small muted">· resultado del test no visible</span>`})});
  return tpl.innerHTML}}
