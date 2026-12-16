"use strict";
/* ============ ASCENDR · módulo 20: Clases (solo el administrador) ============
   Clases programadas como una sesión pero sin deportista: tabla «clases» (RLS: solo admin).
   clase = {id, nombre, tipo:'A'|'B'|'C'|'D'|'Libre', notas, bloques:[{id, nombre, ejercicios:[{id, nombre, tiempo}]}]}
   Solo ejercicio y tiempo de ejecución (sin volumen ni intensidad). Modo visualización / modo edición.
   Los cambios de cada clase se editan en un borrador (CDRAFT) y se guardan con «Guardar clase». */

const CTIPOS=[['A','Sesión A'],['B','Sesión B'],['C','Sesión C'],['D','Sesión D'],['Libre','Libre']];
let CLASES=null,CDRAFT={},CEDIT=new Set(),CMODE='ver',CFILT='todas';
try{CMODE=localStorage.getItem('forja.clasesModo')==='editar'?'editar':'ver'}catch(e){}
const clDirty=()=>Object.keys(CDRAFT).length>0;
async function loadClases(){if(!sb||!ME||!(typeof isSuper==='function'&&isSuper())){CLASES=null;return}
  try{const {data,error}=await sb.from('clases').select('*').order('creado');if(error)throw error;CLASES=data||[]}catch(e){console.error(e);CLASES=false}}
{const _al=afterLogin;afterLogin=async function(user){await _al(user);await loadClases();if(TAB==='clases')render()}}
{const _rf=A.refresh;A.refresh=async(...a)=>{await _rf(...a);CDRAFT={};CEDIT.clear();await loadClases();render()}}
TABS.push(['clases','Clases']);

/* tiempo: «45 s», «45"», «3 min», «3'», «1:30» → segundos */
function secOf(t){t=String(t||'').trim().toLowerCase().replace(',','.');if(!t)return null;let m;
  if((m=t.match(/^(\d+):(\d{1,2})$/)))return +m[1]*60+ +m[2];
  if((m=t.match(/^(\d+(?:\.\d+)?)\s*(s|seg|segundos?|")$/)))return +m[1];
  if((m=t.match(/^(\d+(?:\.\d+)?)\s*(m|min|minutos?|')$/)))return +m[1]*60;
  if((m=t.match(/^(\d+(?:\.\d+)?)$/)))return +m[1];return null}
const fmtSec=s=>{if(!s)return '—';const m=Math.floor(s/60),r=Math.round(s%60);return m?(r?`${m} min ${r} s`:`${m} min`):`${r} s`};
const clTotal=c=>(c.bloques||[]).flatMap(b=>b.ejercicios||[]).reduce((a,e)=>a+(secOf(e.tiempo)||0),0);
const clCur=c=>CDRAFT[c.id]||c;
const newBloque=n=>({id:uid(),nombre:n||'Bloque',ejercicios:[{id:uid(),nombre:'',tiempo:''}]});

function claseView(c){const T=clTotal(c);
  return `<div class="card clase"><div class="row sp"><div><h3 style="margin:0">${esc(c.nombre||'Sin nombre')}</h3><div class="small muted"><span class="tag act">${esc((CTIPOS.find(t=>t[0]===c.tipo)||CTIPOS[4])[1])}</span> · ${fmtSec(T)}</div></div>
   <span class="row"><button class="btn sm" data-a="clCopy" data-id="${c.id}">Copiar</button><button class="btn sm" data-a="clEdit" data-id="${c.id}">Editar</button></span></div>
   ${c.notas?`<p class="small muted" style="white-space:pre-wrap;margin:8px 0 0">${esc(c.notas)}</p>`:''}
   ${(c.bloques||[]).map(b=>`<div style="margin-top:10px"><div class="small" style="font-weight:800;color:var(--gold-hi)">${esc(b.nombre||'Bloque')} <span class="muted" style="font-weight:500">· ${fmtSec((b.ejercicios||[]).reduce((a,e)=>a+(secOf(e.tiempo)||0),0))}</span></div>
     <table class="t"><tbody>${(b.ejercicios||[]).filter(e=>e.nombre).map(e=>{const r=repoFind(e.nombre);return `<tr><td>${esc(e.nombre)} ${r?vidBtn(r):''}</td><td class="n" style="white-space:nowrap">${esc(e.tiempo||'—')}</td></tr>`}).join('')||'<tr><td class="muted small">Sin ejercicios</td></tr>'}</tbody></table></div>`).join('')}</div>`}
function claseEdit(c0){const c=clCur(c0),id=c0.id,dirty=!!CDRAFT[id],nuevo=!!c0._new;
  const f=(path,val,ph,st)=>`<input class="ti${st?' '+st:''}" data-cl="${id}|${path}" value="${esc(val??'')}" placeholder="${esc(ph||'')}">`;
  return `<div class="card clase ${dirty?'dirty':''}" id="cl_${id}"><div class="row" style="align-items:end">
    <label class="f" style="flex:1 1 220px">Nombre<input class="inp" data-cl="${id}|nombre" value="${esc(c.nombre||'')}" placeholder="Circuito funcional"></label>
    <label class="f">Tipo<select class="inp" data-cl="${id}|tipo">${CTIPOS.map(([k,l])=>`<option value="${k}" ${c.tipo===k?'selected':''}>${l}</option>`).join('')}</select></label>
    <span class="small muted" style="margin-bottom:10px">Total: <b>${fmtSec(clTotal(c))}</b></span></div>
   <label class="f" style="margin-top:8px">Notas<textarea class="inp" data-cl="${id}|notas" style="min-height:44px">${esc(c.notas||'')}</textarea></label>
   ${(c.bloques||[]).map((b,bi)=>`<div class="blk" style="--bc:var(--gold)"><div class="blkhead"><label class="f" style="flex:1 1 200px">Bloque<input class="inp" data-cl="${id}|bloques.${bi}.nombre" value="${esc(b.nombre||'')}" placeholder="Calentamiento"></label>
     <span class="row" style="margin-left:auto"><button class="btn sm" data-a="clBlkUp" data-id="${id}" data-i="${bi}" aria-label="Subir bloque">↑</button><button class="btn sm ghost" data-a="clBlkDel" data-id="${id}" data-i="${bi}">Quitar bloque</button></span></div>
     <div class="scroll" style="margin-top:6px"><table class="t"><thead><tr><th>Ejercicio</th><th>Tiempo de ejecución</th><th></th></tr></thead><tbody>
     ${(b.ejercicios||[]).map((e,ei)=>`<tr><td><input class="ti w" list="exList" data-cl="${id}|bloques.${bi}.ejercicios.${ei}.nombre" value="${esc(e.nombre||'')}" placeholder="Ejercicio"></td><td>${f(`bloques.${bi}.ejercicios.${ei}.tiempo`,e.tiempo,'45 s · 3 min · 1:30')}</td>
       <td style="white-space:nowrap"><button class="btn sm ghost" data-a="clExUp" data-id="${id}" data-b="${bi}" data-i="${ei}" aria-label="Subir">↑</button><button class="btn sm ghost" data-a="clExDel" data-id="${id}" data-b="${bi}" data-i="${ei}" aria-label="Quitar">✕</button></td></tr>`).join('')}
     </tbody></table></div><button class="btn sm" style="margin-top:6px" data-a="clExAdd" data-id="${id}" data-b="${bi}">+ Ejercicio</button></div>`).join('')}
   <div class="row" style="margin-top:12px"><button class="btn sm" data-a="clBlkAdd" data-id="${id}">+ Bloque</button><span style="flex:1"></span>
    ${nuevo?'':`<button class="btn sm ghost" data-a="clDel" data-id="${id}">Eliminar</button><button class="btn sm" data-a="clCopy" data-id="${id}">Copiar</button>`}
    <button class="btn sm ghost" data-a="clDiscard" data-id="${id}" ${dirty||CEDIT.has(id)?'':'disabled'}>${nuevo?'Descartar':dirty?'Deshacer cambios':'Cerrar'}</button><button class="btn sm pri" data-a="clSave" data-id="${id}" ${dirty?'':'disabled'}>Guardar clase</button></div></div>`}

/* v4.01: ninguna clase abierta al entrar; cada tipo es una lista plegada */
const CL_TOP=new Set(),CL_SHOW=new Set();
A.clGrp=d=>{CL_TOP.has(d.v)?CL_TOP.delete(d.v):CL_TOP.add(d.v);render()};
A.clShow=d=>{CL_SHOW.has(d.id)?CL_SHOW.delete(d.id):CL_SHOW.add(d.id);render()};
V.clases=()=>{if(!(typeof isSuper==='function'&&isSuper()))return '<h1>Clases</h1><p class="lead">Este apartado solo lo ve el administrador.</p>';
  if(CLASES===null){loadClases().then(()=>{if(TAB==='clases')render()});return '<h1>Clases</h1><p class="muted">Cargando…</p>'}
  if(CLASES===false)return '<h1>Clases</h1><p class="lead">No se han podido cargar las clases.</p>';
  const nuevos=Object.values(CDRAFT).filter(c=>c._new).map(c=>({...c}));const all=[...nuevos,...CLASES];
  const cnt=k=>all.filter(c=>k==='todas'||c.tipo===k).length;const L=all.filter(c=>CFILT==='todas'||c.tipo===CFILT||c._new);
  const names=[...new Set(REPO.map(r=>r.nombre))];
  return `<h1>Clases</h1><p class="lead">Clases para grupos, sin asignar a ningún deportista: ejercicios y tiempo de ejecución. Solo las ves tú.</p>
   <div class="sec row sp"><div class="seg"><button class="pend ${CMODE==='ver'?'on':''}" data-a="clMode" data-v="ver">Modo visualización</button><button class="pend ${CMODE==='editar'?'on':''}" data-a="clMode" data-v="editar">Modo edición</button></div>
    <button class="btn pri" data-a="clNew">+ Nueva clase</button></div>
   ${clDirty()?`<div class="savebar dirty"><span class="sbst">● ${Object.keys(CDRAFT).length} clase${Object.keys(CDRAFT).length>1?'s':''} con cambios sin guardar</span><span class="row"><button class="btn sm pri" data-a="clSaveAll">Guardar todo</button></span></div>`:''}
   ${CTIPOS.map(([k,l])=>{const G=all.filter(c=>(c.tipo||'Libre')===k||(k==='Libre'&&!CTIPOS.some(t=>t[0]===c.tipo)));const forced=G.filter(c=>CDRAFT[c.id]||CEDIT.has(c.id));const op=CL_TOP.has(k)||forced.length>0;
     return `<div class="sec card clgrp"><button type="button" class="clgh" data-a="clGrp" data-v="${k}" aria-expanded="${op}"><span>${op?'▾':'▸'}</span><b>${l}</b><small class="muted">${G.length} clase${G.length!==1?'s':''}</small></button>
      ${op?(G.length?`<div class="cllist">${G.map(c=>{const sh=CL_SHOW.has(c.id)||CDRAFT[c.id]||CEDIT.has(c.id);return `<div class="clitem"><button type="button" class="clrow ${sh?'on':''}" data-a="clShow" data-id="${c.id}" aria-expanded="${!!sh}"><span>${sh?'▾':'▸'}</span><span class="clnm">${esc(c.nombre||'Sin nombre')}</span><span class="small muted">${fmtSec(clTotal(clCur(c)))}</span></button>${sh?(CMODE==='editar'||CDRAFT[c.id]||CEDIT.has(c.id)?claseEdit(c):claseView(c)):''}</div>`}).join('')}</div>`:'<div class="empty small" style="margin-top:8px">No hay clases de este tipo. Pulsa «+ Nueva clase».</div>'):''}</div>`}).join('')}
   <datalist id="exList">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`};

/* edición sobre el borrador */
const clBase=id=>CLASES.find(c=>c.id===id)||(CDRAFT[id]&&CDRAFT[id]._new?CDRAFT[id]:null);
function clDraft(id){if(!CDRAFT[id]){const b=clBase(id);if(!b)return null;CDRAFT[id]=JSON.parse(JSON.stringify(b))}return CDRAFT[id]}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.cl)return;const [id,path]=t.dataset.cl.split('|');const d=clDraft(id);if(!d)return;setP(d,path,t.value);render()});
const clMut=(id,fn)=>{const d=clDraft(id);if(d){fn(d);render()}};
A.clMode=d=>{CMODE=d.v;try{localStorage.setItem('forja.clasesModo',CMODE)}catch(e){}render()};
A.clFilt=d=>{CFILT=d.v;render()};
A.clNew=()=>{const id=newPid();CDRAFT[id]={id,_new:true,nombre:'',tipo:CFILT!=='todas'?CFILT:'A',notas:'',bloques:[newBloque('Calentamiento'),newBloque('Parte principal'),newBloque('Vuelta a la calma')]};render();setTimeout(()=>{const el=$('#cl_'+id);if(el){el.scrollIntoView({block:'start'});const i=el.querySelector('input');if(i)i.focus()}},30)};
A.clCopy=d=>{const src=clCur(clBase(d.id)||{});if(!src.id)return;const id=newPid();const c=JSON.parse(JSON.stringify(src));c.id=id;c._new=true;c.nombre=(src.nombre||'Clase')+' (copia)';(c.bloques||[]).forEach(b=>{b.id=uid();(b.ejercicios||[]).forEach(e=>e.id=uid())});CDRAFT[id]=c;render();setTimeout(()=>{const el=$('#cl_'+id);if(el)el.scrollIntoView({block:'start'})},30)};
A.clEdit=d=>{CEDIT.add(d.id);render();setTimeout(()=>{const el=$('#cl_'+d.id);if(el)el.scrollIntoView({block:'start'})},30)};
A.clBlkAdd=d=>clMut(d.id,c=>{c.bloques=c.bloques||[];c.bloques.push(newBloque('Bloque '+(c.bloques.length+1)))});
A.clBlkDel=d=>clMut(d.id,c=>c.bloques.splice(+d.i,1));
A.clBlkUp=d=>clMut(d.id,c=>{const i=+d.i,B=c.bloques;if(i>0)[B[i-1],B[i]]=[B[i],B[i-1]]});
A.clExAdd=d=>clMut(d.id,c=>{const b=c.bloques[+d.b];b.ejercicios=b.ejercicios||[];b.ejercicios.push({id:uid(),nombre:'',tiempo:b.ejercicios.at(-1)?.tiempo||''})});
A.clExDel=d=>clMut(d.id,c=>c.bloques[+d.b].ejercicios.splice(+d.i,1));
A.clExUp=d=>clMut(d.id,c=>{const E=c.bloques[+d.b].ejercicios,i=+d.i;if(i>0)[E[i-1],E[i]]=[E[i],E[i-1]]});
A.clDiscard=d=>{delete CDRAFT[d.id];CEDIT.delete(d.id);render()};
async function clSaveOne(id){const c=CDRAFT[id];if(!c)return true;if(!String(c.nombre||'').trim()){modal('Falta el nombre','<p>Pon un nombre a la clase antes de guardarla.</p>',[{l:'Vale',pri:true}]);return false}
  const bloques=(c.bloques||[]).map(b=>({...b,ejercicios:(b.ejercicios||[]).filter(e=>String(e.nombre||'').trim()||String(e.tiempo||'').trim())}));
  const row={nombre:c.nombre.trim(),tipo:c.tipo||'Libre',notas:(c.notas||'').trim(),bloques,actualizado:new Date().toISOString()};
  const {error}=c._new?await sb.from('clases').insert({id,...row}):await sb.from('clases').update(row).eq('id',id);
  if(error){modal('No se pudo guardar',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return false}
  delete CDRAFT[id];CEDIT.delete(id);if(c._new)CLASES.push({id,...row,creado:new Date().toISOString()});else{const i=CLASES.findIndex(x=>x.id===id);if(i>=0)CLASES[i]={...CLASES[i],...row}}return true}
A.clSave=async d=>{setSt('Guardando…');if(await clSaveOne(d.id))setSt('Clase guardada');render()};
async function clSaveAll(){for(const id of Object.keys(CDRAFT)){if(!(await clSaveOne(id))){render();return false}}setSt('Clases guardadas');render();return true}
A.clSaveAll=()=>clSaveAll();
A.clDel=d=>{const c=CLASES.find(x=>x.id===d.id);if(!c)return;confirmM('Eliminar clase',`Se eliminará «${c.nombre}».`,async()=>{const {error}=await sb.from('clases').delete().eq('id',c.id);if(error){setSt('No se pudo eliminar');return}CLASES=CLASES.filter(x=>x.id!==c.id);delete CDRAFT[c.id];render()},'Eliminar')};

/* aviso de clases sin guardar al salir del apartado */
function clGuard(next){modal('Clases sin guardar',`<p>Hay ${Object.keys(CDRAFT).length} clase(s) con cambios sin guardar.</p>`,[{l:'Seguir editando'},{l:'Descartar cambios',f:()=>{CDRAFT={};setTimeout(next,30)}},{l:'Guardar y continuar',pri:true,f:()=>{setTimeout(()=>clSaveAll().then(ok=>{if(ok)next()}),30)}}])}
window.addEventListener('hashchange',e=>{if(!clDirty()||TAB!=='clases')return;const h=location.hash.slice(1);if(h==='clases')return;e.stopImmediatePropagation();const target=location.hash;try{history.replaceState(null,'',e.oldURL)}catch(_){}clGuard(()=>{location.hash=target})});
window.addEventListener('click',e=>{if(!clDirty()||TAB!=='clases')return;const el=e.target.closest('[data-a]');if(!el||el.closest('#modalRoot'))return;if(!['logout','refresh','viewAs','privacy','profMenu'].includes(el.dataset.a))return;e.stopPropagation();e.preventDefault();const ds={...el.dataset};clGuard(()=>A[ds.a]&&A[ds.a](ds))},true);
window.addEventListener('beforeunload',e=>{if(clDirty()){e.preventDefault();e.returnValue=''}});
{const _lo=A.logout;A.logout=async(...a)=>{CLASES=null;CDRAFT={};return _lo(...a)}}

/* menú: «Clases», solo para el administrador */
{const _r=render;render=function(){_r();const m=$('#topMenu');if(!m)return;let b=$('#clasesBtn');
  if(!b){b=document.createElement('button');b.id='clasesBtn';b.className='tb';b.dataset.a='go';b.dataset.v='clases';b.textContent='Clases';const ref=$('#repoBtn');if(ref&&ref.nextSibling)m.insertBefore(b,ref.nextSibling);else m.appendChild(b)}
  b.style.display=ME&&typeof isSuper==='function'&&isSuper()?'':'none'}}


/* ============ Lesiones: fecha de la lesión, hitos y dolor (EVA) · leyenda de la gráfica de tests ============
   Se añade a la tarjeta de cada lesión (lesCard de app19): l.hitos=[{id,tipo,fecha}], l.eva=[{id,fecha,v,nota}] */
const HITOS=['Operación','Alta médica','Inicio de la readaptación','Vuelta al entrenamiento','Vuelta a la competición','Recaída'];
const diasDesde=(a,b)=>{try{return dd(pd(a),pd(b))}catch(e){return null}};
const evaCol=v=>v<=3?'var(--ok)':v<=6?'var(--warn)':'var(--bad)';
function evaSpark(L){if(L.length<2)return '';const W=160,H=36,xs=L.map(x=>+pd(x.fecha));const x0=Math.min(...xs),x1=Math.max(...xs)||x0+1;const X=t=>4+(x1===x0?0:(t-x0)/(x1-x0))*(W-8),Y=v=>H-4-(v/10)*(H-8);
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="vertical-align:middle"><polyline fill="none" stroke="var(--gold)" stroke-width="2" points="${L.map(x=>X(+pd(x.fecha)).toFixed(1)+','+Y(N(x.v)).toFixed(1)).join(' ')}"/>${L.map(x=>`<circle cx="${X(+pd(x.fecha)).toFixed(1)}" cy="${Y(N(x.v)).toFixed(1)}" r="3" fill="${evaCol(N(x.v))}"/>`).join('')}</svg>`}
function lesExtra(l,li,ro){const lb=`les.${li}`;const H=[...(l.hitos||[])].map((h,i)=>({...h,i})).sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||''));const E=[...(l.eva||[])].map((x,i)=>({...x,i})).sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||''));
  const chip=(lab,f,del)=>`<span class="tag" style="display:inline-flex;gap:6px;align-items:center;padding:4px 10px;font-size:13px"><b>${esc(lab)}</b> ${esc(fmtD(f))}${f&&l.fecha&&f!==l.fecha?` <span class="muted">· día ${diasDesde(l.fecha,f)}</span>`:''}${del||''}</span>`;
  const hitos=`<div class="row" style="gap:6px;margin-top:8px;align-items:center"><span class="small" style="font-weight:700">Hitos:</span>${chip('Lesión',l.fecha)}${H.map(h=>chip(h.tipo,h.fecha,ro?'':`<button class="btn sm ghost" style="min-height:0;padding:0 4px" data-a="lesHitoDel" data-p="${lb}.hitos" data-i="${h.i}" aria-label="Quitar hito">✕</button>`)).join('')}${ro?'':`<button class="btn sm" data-a="lesHitoAdd" data-i="${li}">+ Hito</button>`}</div>`;
  const last=E.at(-1),first=E[0];
  const evaRows=E.map(x=>`<tr><td class="small" style="white-space:nowrap">${esc(fmtDY(x.fecha))}</td><td><span class="meter" style="width:120px"><i style="width:${N(x.v)*10}%;background:${evaCol(N(x.v))}"></i></span><b>${esc(r1(N(x.v)))}</b>/10</td><td class="small muted">${esc(x.nota||'')}</td>${ro?'':`<td><button class="btn sm ghost" data-a="lesEvaDel" data-p="${lb}.eva" data-i="${x.i}" aria-label="Quitar registro">✕</button></td>`}</tr>`).join('');
  const eva=`<div style="margin-top:10px"><div class="row sp"><span class="small" style="font-weight:700">Dolor (escala EVA 0–10)${E.length>1?` · de <b style="color:${evaCol(N(first.v))}">${esc(r1(N(first.v)))}</b> a <b style="color:${evaCol(N(last.v))}">${esc(r1(N(last.v)))}</b> ${evaSpark(E)}`:''}</span>${ro?'':`<button class="btn sm" data-a="lesEvaAdd" data-i="${li}">${E.length?'+ Nuevo registro EVA':'+ Registrar dolor (EVA)'}</button>`}</div>
   ${E.length?`<div class="scroll"><table class="t"><tbody>${evaRows}</tbody></table></div>`:'<p class="small muted" style="margin:4px 0 0">Sin registros de dolor.</p>'}</div>`;
  const fecha=ro?'':`<div class="row" style="margin-top:8px"><label class="f">Fecha de la lesión<input class="inp" type="date" style="width:auto" data-b="${lb}.fecha" value="${esc(l.fecha||'')}"></label></div>`;
  return fecha+hitos+eva}
A.lesHitoAdd=d=>{const l=P.les[+d.i];if(!l)return;
  modal('Añadir hito',`<label class="f">Hito<select class="inp" id="hiT">${HITOS.map(h=>`<option>${esc(h)}</option>`).join('')}<option value="">Otro…</option></select></label><label class="f">Si es otro, cuál<input class="inp" id="hiO" placeholder="Prueba de imagen, revisión…"></label><label class="f">Fecha<input class="inp" type="date" id="hiF" value="${fd(today())}"></label><p class="small" id="hiE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Añadir',pri:true,f:box=>{const t=box.querySelector('#hiT').value||box.querySelector('#hiO').value.trim();const f=box.querySelector('#hiF').value;if(!t||!f){box.querySelector('#hiE').textContent='Indica el hito y la fecha.';return false}
     mut(()=>{l.hitos=l.hitos||[];l.hitos.push({id:uid(),tipo:t,fecha:f})})}}])};
A.lesHitoDel=d=>{const arr=getP(P,d.p);if(Array.isArray(arr))mut(()=>arr.splice(+d.i,1))};
A.lesEvaAdd=d=>{const l=P.les[+d.i];if(!l)return;const prev=(l.eva||[]).length?[...l.eva].sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')).at(-1):null;
  modal('Dolor · escala EVA',`<p class="small muted" style="margin:0">0 = sin dolor · 10 = el peor dolor imaginable.${prev?` Último registro: <b>${esc(r1(N(prev.v)))}</b> el ${esc(fmtD(prev.fecha))}.`:''}</p>
   <label class="f">EVA <b id="evOut">${prev?esc(r1(N(prev.v))):'5'}</b><input type="range" id="evV" min="0" max="10" step="0.5" value="${prev?N(prev.v):5}"></label>
   <div class="row"><label class="f">Fecha<input class="inp" type="date" id="evF" value="${fd(today())}"></label><label class="f" style="flex:1 1 200px">Nota (opcional)<input class="inp" id="evN" placeholder="Al bajar escaleras, en reposo…"></label></div>`,
   [{l:'Cancelar'},{l:'Guardar registro',pri:true,f:box=>{const v=N(box.querySelector('#evV').value),f=box.querySelector('#evF').value||fd(today());mut(()=>{l.eva=l.eva||[];l.eva.push({id:uid(),fecha:f,v,nota:box.querySelector('#evN').value.trim()})})}}]);
  const r=$('#evV');if(r)r.addEventListener('input',()=>{$('#evOut').textContent=r1(N(r.value))})};
A.lesEvaDel=d=>{const arr=getP(P,d.p);if(Array.isArray(arr))mut(()=>arr.splice(+d.i,1))};
{const _lc=lesCard;lesCard=function(l,li,ro){let h=_lc(l,li,ro).replace(' · desde ',' · lesión el ');const ins=lesExtra(l,li,ro);
  let k=h.indexOf('<div class="blk"');if(k<0)k=h.indexOf('<button class="btn sm" style="margin-top:10px" data-a="lesPhAdd"');if(k<0)k=h.lastIndexOf('</div>');return h.slice(0,k)+ins+h.slice(k)}}
{const _la=A.lesAssign;A.lesAssign=()=>{_la();const lab=$('#laD')&&$('#laD').closest('label');if(lab&&lab.firstChild&&lab.firstChild.nodeType===3)lab.firstChild.textContent='Fecha de la lesión'}}
{const _ev=V.evolucion;V.evolucion=()=>{const h=_ev();const k=h.indexOf('<svg id="testChart"></svg></div>');if(k<0)return h;const R=testResults();const ids=[...new Set(R.map(x=>x.t.testId||x.t.nombre))];const sel=ids.includes(P.ui.testSel)?P.ui.testSel:ids[0];const t0=(R.find(x=>(x.t.testId||x.t.nombre)===sel)||{}).t;
  if(!t0||!t0.bilateral)return h;const j=k+'<svg id="testChart"></svg></div>'.length;return h.slice(0,j)+`<div class="legend"><span><i style="background:${COLORS[0]}"></i>Izquierdo</span><span><i style="background:${COLORS[1]}"></i>Derecho</span></div>`+h.slice(j)}}
