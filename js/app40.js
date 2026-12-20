"use strict";
/* ============ ASCENDR · módulo 40 (v5.03): asignación en Perfiles, terapia dentro del entrenamiento, Vista paciente y dosis ============
   · Perfiles: cada persona tiene dos huecos (Entrenamiento y Fisioterapia). «Asignar»/«Cambiar» abre una ventana con «Lleva las
     dos partes» (admin o readaptador) o un entrenador y un fisio por separado; crea el perfil o la ficha que falte (sin duplicar).
   · Un profesional: si el entrenador del perfil y el fisio de la ficha enlazada son la misma persona (admin o readaptador), no hay
     terapia activa ni Seguimiento: los ejercicios se programan en el microciclo (unProf).
   · Fisio y entrenador distintos: las sesiones de terapia activa «Compartida» salen dentro del entrenamiento del deportista
     (calendario y día de Entrenamiento). El paciente las completa ahí; el entrenador las ve (de fisio_resumen_entrenador.datos.ter)
     y el fisio ve los próximos 7 días de su programación (rpc entrenamiento_resumen → mesos; SQL 20261217_18).
   · Vista paciente: botón en la cabecera dentro de la ficha del paciente; muestra lo que ve el paciente, sin guardar nada.
   · Dosis por paciente (pa.datos.dosis 'sencilla'/'completa' y dosisVars): la completa añade intensidad (%RM o VMP), %PV, C.E. y
     las variables del ejercicio (variante, lado, contracción) como en el microciclo. No toca app37.js. */
let VISTAPAC=null;const RSYNC={};
const DOSVARS=[['int','Intensidad (%RM o VMP)'],['pv','%PV'],['ce','C.E.'],['series','Series'],['reps','Reps'],['carga','Carga'],['tiempo','Tiempo'],['descanso','Descanso'],['notas','Indicaciones']];
const FCONTR=[['','—'],['conc','Concéntrica'],['exc','Excéntrica'],['iso','Isométrica'],['cea','CEA'],['cont','Continua']];
const dosisOf=pa=>PD(pa).dosis==='completa'?'completa':'sencilla';
const dosVars=pa=>{const v=PD(pa).dosisVars;return Array.isArray(v)?v:DOSVARS.map(x=>x[0])};
const uById=id=>(typeof USERS!=='undefined'&&USERS||[]).find(u=>u.id===id);
const rolLab=r=>({admin:'administrador',entrenador:'entrenador',readaptador:'readaptador',fisioterapeuta:'fisioterapeuta'}[r]||'');

/* ---------- ¿lo lleva un solo profesional? ---------- */
function coachDe(depId,pa){if(typeof COACHOF!=='undefined'&&COACHOF&&COACHOF[depId]!==undefined)return COACHOF[depId];const R=pa&&typeof ENTRES!=='undefined'&&ENTRES[pa.id];return R&&R.entrenador_id!==undefined?R.entrenador_id:undefined}
function unProf(pa){if(!pa||!pa.deportista_id||!pa.fisio_id)return false;return coachDe(pa.deportista_id,pa)===pa.fisio_id}

/* ---------- textos de la pauta ---------- */
const intTxt=e=>e.int==='vmp'?(N(e.vmp)!=null?`${e.vmp} m/s`:''):(N(e.rm)!=null?`${e.rm} %RM`:'');
function ceDe(e){if(e.int==='vmp')return null;const P0=repsPos(N(e.rm),{name:e.nombre||''});if(P0==null)return null;let h=N(e.reps);if(N(e.pv)!=null&&typeof pvReps==='function'){try{const x=pvReps(limbOf({name:e.nombre||''}),P0,e.pv);if(x!=null)h=x}catch(_){}}return {h,P0}}
const fCeTxt=e=>{const c=ceDe(e);return c?`C.E. ${c.h!=null?c.h:'?'}(${c.P0})`:''};
const fXvTxt=e=>{const x=e.xv||{};return [x.variante,x.lado?((LADO.find(l=>l[0]===x.lado)||[])[1]||''):'',x.contr?((FCONTR.find(c=>c[0]===x.contr)||[])[1]||''):''].filter(Boolean).join(' · ')};
const extraTxt=e=>[intTxt(e),N(e.pv)!=null?`PV ${e.pv} %`:'',fCeTxt(e),fXvTxt(e)].filter(Boolean).join(' · ');
const pautaTxt=e=>[e.series&&e.reps?`${e.series} × ${e.reps}`:e.series?e.series+' series':e.reps?e.reps+' reps':'',extraTxt(e),e.carga,e.tiempo,e.descanso?'desc. '+e.descanso:'',e.notas].filter(Boolean).join(' · ');
/* el paciente ve la dosis completa en la misma columna «Pauta» */
{const _sf=sessForm;sessForm=function(planes,hechas,guest){const pl=(planes||[]).map(p=>({...p,ejercicios:(p.ejercicios||[]).map(e=>{const x=extraTxt(e);return x?{...e,carga:[x,e.carga].filter(Boolean).join(' · ')}:e})}));return _sf(pl,hechas,guest)}}

/* ---------- terapia de un perfil de entrenamiento ---------- */
function terapiaDe(pid){if(!pid||!ME)return null;
  const own=(PACS||[]).find(x=>x.deportista_id===pid&&!x.archivado);
  if(own){if(unProf(own))return null;const d=PD(own);const act={};Object.entries(d.cal||{}).forEach(([k,c])=>{if(c&&(c.act||[]).length)act[k]=c.act});
    return {planes:(d.planes||[]).filter(p=>p.compartido),act,hechas:(FEJE||[]).filter(e=>e.paciente_id===own.id),ro:!(REALROL==='deportista'&&own.user_id===ME.id),fisio:(uById(own.fisio_id)||{}).nombre||''}}
  const R=typeof FISRES!=='undefined'&&FISRES&&FISRES[pid];const t=R&&R.datos&&R.datos.ter;if(!t)return null;
  if(R.datos.fisio_id&&typeof coachOf==='function'&&coachOf(pid)===R.datos.fisio_id)return null;
  return {planes:t.planes||[],act:t.act||{},hechas:t.hechas||[],ro:true,fisio:R.datos.fisio||''}}
const planesOn=(T,k)=>T.planes.filter(p=>p.fecha===k||(T.act[k]||[]).includes(p.id));
const sinDia=T=>T.planes.filter(p=>!p.fecha&&!Object.values(T.act).some(a=>(a||[]).includes(p.id)));
function terRO(p,hechas){const n=hechas.filter(h=>h.plan_id===p.id).length;
  return `<div class="blk" style="--bc:#5cc8b4"><div class="blkhead"><span class="blktitle">${esc(p.nombre||'Sesión')}</span><span class="small muted" style="margin-left:auto">${n?`Completada ${n} ${n>1?'veces':'vez'}`:'Aún no completada'}</span></div>
   ${p.notas?`<p class="small" style="margin:6px 0">${esc(p.notas)}</p>`:''}<div class="scroll"><table class="t"><thead><tr><th>Ejercicio</th><th>Pauta</th></tr></thead><tbody>${(p.ejercicios||[]).map(e=>`<tr><td><b>${esc(e.nombre||'')}</b></td><td class="small">${esc(pautaTxt(e))}</td></tr>`).join('')}</tbody></table></div></div>`}
function terCard(T,date){const L=planesOn(T,date);const extra=date===fd(today())?sinDia(T).filter(p=>!L.includes(p)):[];const all=[...L,...extra];if(!all.length)return '';
  const head=`<div class="sec card fiscard" id="terCard"><div class="row sp"><h3>Terapia activa</h3><span class="small muted">${T.fisio?'de '+esc(T.fisio):'de tu fisioterapeuta'}</span></div>`;
  if(!T.ro)return head+`<p class="small muted" style="margin:4px 0 8px">Marca lo que hagas y pulsa «Completar sesión»: le llegará a tu fisioterapeuta.</p>${sessForm(all,T.hechas,false)}</div>`;
  return head+`<p class="small muted" style="margin:4px 0 8px">Lo que le ha pautado su fisioterapeuta para este día${extra.length?' (y las sesiones sin día fijo)':''}. Solo lo completa el deportista.</p>${all.map(p=>terRO(p,T.hechas)).join('')}</div>`}
{const _ds=dayStatus;dayStatus=function(date){const out=_ds(date);try{if(P&&MODO!=='fis'){const T=terapiaDe(P.id);if(T&&planesOn(T,date).length)out.push({cls:'ter'+(T.hechas.some(h=>h.fecha===date)?' hecha':''),lab:'Terapia'})}}catch(e){console.warn(e)}return out}}
{const _en=V.entrenamiento;V.entrenamiento=()=>{const h=_en();try{if(!P||(P.ui.entTab||'diario')!=='diario')return h;const T=terapiaDe(P.id);if(!T)return h;return h+terCard(T,P.ui.logDate||fd(today()))}catch(e){console.error(e);return h}}}

/* ---------- el fisio: lo que le manda su entrenador; resumen para el entrenador con la terapia ---------- */
function planProx(mesos){if(!Array.isArray(mesos)||!mesos.length)return [];const old=P;
  try{P=Object.assign({},old||{},{mesos,ui:(old&&old.ui)||{}});const t0=fd(today()),t1=fd(addD(today(),6));
    return allPlanDays().filter(x=>x.date>=t0&&x.date<=t1).sort((a,b)=>a.date.localeCompare(b.date)).map(x=>({date:x.date,name:x.d.name||'Sesión',ej:itemsOf(x.d).map(i=>i.endu?(typeof enduName==='function'?enduName(i.it):'Resistencia'):i.it.name).filter(Boolean)}))}
  catch(e){console.warn('plan',e);return []}finally{P=old}}
function planHtml(pa){const p=S.profiles&&S.profiles[pa.deportista_id];const R=ENTRES[pa.id];const mesos=p?p.mesos:R&&R.mesos;if(!mesos)return '';const L=planProx(mesos);
  return `<div style="margin-top:10px"><b class="small">Lo que tiene programado los próximos 7 días</b>${L.length?`<ul class="small" style="margin:4px 0 0;padding-left:18px">${L.map(x=>`<li><b>${esc(fmtD(x.date))}</b> · ${esc(x.name)}${x.ej.length?`: <span class="muted">${esc(x.ej.join(' · '))}</span>`:''}</li>`).join('')}</ul>`:'<p class="small muted" style="margin:4px 0 0">Nada programado esta semana.</p>'}</div>`}
{const _ec=entCard;entCard=function(pa){const h=_ec(pa);try{if(!pa.deportista_id||!ENTRES[pa.id])return h;const x=planHtml(pa);return x?h.replace(/<\/div>$/,x+'</div>'):h}catch(e){console.error(e);return h}}}
{const _sc=shareCard;shareCard=function(pa,d){return unProf(pa)?'':_sc(pa,d)}}
{const _rd=resumenDe;resumenDe=function(pa){const o=_rd(pa);const d=PD(pa);o.fisio_id=pa.fisio_id||null;
  if(!unProf(pa)){const act={};const lim=fd(addD(today(),-60));Object.entries(d.cal||{}).forEach(([k,c])=>{if(k>=lim&&c&&(c.act||[]).length)act[k]=c.act});
    o.ter={planes:(d.planes||[]).filter(p=>p.compartido),act,hechas:(FEJE||[]).filter(e=>e.paciente_id===pa.id).slice(-200).map(e=>({plan_id:e.plan_id,fecha:e.fecha}))}}
  return o}}

/* ---------- ficha del paciente: un profesional (sin terapia activa) ---------- */
{const _ov=objView;objView=function(pa,d){if(!unProf(pa))return _ov(pa,d);FIS.sub='cal';
  const open=S.profiles&&S.profiles[pa.deportista_id]?`<button class="btn sm pri" data-a="fOpenEnt" data-id="${pa.deportista_id}">Programar en Entrenamiento</button>`:'';
  return `<div class="sec card fiscard"><div class="row sp"><h3>Sus ejercicios van en su entrenamiento</h3>${open}</div><p class="small" style="margin:4px 0 0">Llevas a ${esc(pa.nombre)} en Entrenamiento y en Fisioterapia, así que no hay terapia activa: programa sus ejercicios en el microciclo de su entrenamiento y lo verá todo junto.</p></div>`
    +_ov(pa,d).replace(/<div class="sec chips">[\s\S]*?<\/div>/,'').replace('Crea sesiones en «Terapia activa».','Sus ejercicios se programan en el microciclo de su entrenamiento.')}}

/* ---------- terapia activa con dosis sencilla o completa ---------- */
A.fDosis=d=>{const pa=PA();if(!pa)return;PD(pa).dosis=d.v==='completa'?'completa':'sencilla';fSave(pa);render()};
A.fDosVar=d=>{const pa=PA();if(!pa)return;const v=dosVars(pa).slice();const i=v.indexOf(d.v);if(i>=0)v.splice(i,1);else v.push(d.v);PD(pa).dosisVars=v;fSave(pa);render()};
A.fXv=d=>{const pa=PA();if(!pa)return;const p=PD(pa).planes[+d.p];const e=p&&p.ejercicios[+d.i];if(!e)return;const x=e.xv||{};
  modal('Variables del ejercicio',`<p class="small" style="margin-top:0">${esc(e.nombre||'Ejercicio')}: se muestran al paciente junto a la pauta.</p>
   <label class="f">Variante<input class="inp" id="xvVar" value="${esc(x.variante||'')}" placeholder="Con banda elástica, en escalón…"></label>
   <div class="row"><label class="f">Lado<select class="inp" id="xvLado">${[['','—'],...LADO.filter(l=>l[0])].map(([k,l])=>`<option value="${k}" ${x.lado===k?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
   <label class="f">Contracción<select class="inp" id="xvContr">${FCONTR.map(([k,l])=>`<option value="${k}" ${(x.contr||'')===k?'selected':''}>${l}</option>`).join('')}</select></label></div>`,
   [{l:'Cancelar'},{l:'Guardar',pri:true,f:box=>{const nx={variante:box.querySelector('#xvVar').value.trim(),lado:box.querySelector('#xvLado').value,contr:box.querySelector('#xvContr').value};
     if(nx.variante||nx.lado||nx.contr)e.xv=nx;else delete e.xv;fSave(pa);render();return true}}])};
function actView(pa,d){if(FLINK[pa.id]===undefined)linkOf(pa).then(()=>render());const t=FLINK[pa.id];const names=[...new Set((typeof REPO!=='undefined'?REPO:[]).map(r=>r.nombre))];
  const comp=dosisOf(pa)==='completa';const V_=comp?dosVars(pa):['series','reps','carga','tiempo','descanso','notas'];const on=k=>V_.includes(k);
  const cols=[on('int')&&comp?'<th>Intensidad</th>':'',on('pv')&&comp?'<th>%PV</th>':'',on('ce')&&comp?'<th>C.E.</th>':'',on('series')?'<th>Series</th>':'',on('reps')?'<th>Reps</th>':'',on('carga')?'<th>Carga</th>':'',on('tiempo')?'<th>Tiempo</th>':'',on('descanso')?'<th>Descanso</th>':'',on('notas')?'<th>Indicaciones</th>':''].join('');
  return `<div class="sec card"><div class="row sp"><h3>Terapia activa</h3><span class="row"><button class="btn sm pri" data-a="fShare">${t?'Enlace del paciente':'Compartir'}</button><button class="btn sm" data-a="fPlanAdd">+ Sesión</button></span></div>
    <p class="small muted" style="margin:4px 0 0">Pauta las sesiones de ejercicios. Marca «Compartida» las que debe ver el paciente${pa.deportista_id?' (le saldrán dentro de su entrenamiento, el día que les pongas en el calendario; las que no tengan día, en el de hoy)':'; con «Compartir» obtienes su enlace (sin registro)'}.${t?' <span class="tag act">Enlace activo</span>':''}</p>
    <div class="row" style="align-items:center;margin-top:10px;gap:8px"><b class="small">Dosis de ${esc(pa.nombre)}</b><div class="seg"><button class="pend ${comp?'':'on'}" data-a="fDosis" data-v="sencilla">Sencilla</button><button class="pend ${comp?'on':''}" data-a="fDosis" data-v="completa">Completa (como el entrenador)</button></div></div>
    ${comp?`<div class="tchk" style="margin-top:8px">${DOSVARS.map(([k,l])=>`<label><input type="checkbox" class="ck" data-a="fDosVar" data-v="${k}" ${on(k)?'checked':''}> ${l}</label>`).join('')}</div><p class="small muted" style="margin:4px 0 0">Elige las columnas; con «+» junto a cada ejercicio añades variante, lado o tipo de contracción. El C.E. sale de la intensidad y el %PV, como en el microciclo.</p>`:''}</div>
   ${d.planes.map((p,pi)=>{const pb=`planes.${pi}`;return `<div class="blk" style="--bc:var(--ok)"><div class="blkhead"><span class="blktitle">${esc(p.nombre||'Sesión')}</span><label class="f" style="flex:1 1 180px">Nombre${fIn(pb+'.nombre',p.nombre)}</label><label class="f">Fecha${fDate(pb+'.fecha',p.fecha)}</label>
     <label class="row" style="gap:6px;font-weight:700;align-self:center"><input type="checkbox" class="ck" data-fp="${pb}.compartido" data-r="1" ${p.compartido?'checked':''}> Compartida</label><span class="row" style="margin-left:auto;align-self:center"><button class="btn sm mv" data-a="fPlanMv" data-i="${pi}" data-v="-1" aria-label="Subir sesión">↑</button><button class="btn sm mv" data-a="fPlanMv" data-i="${pi}" data-v="1" aria-label="Bajar sesión">↓</button><button class="btn sm ghost" data-a="fPlanDup" data-v="${p.id}">Duplicar</button><button class="btn sm ghost" data-a="fDel" data-p="planes.${pi}">Quitar</button></span></div>
     <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Ejercicio</th>${cols}<th></th></tr></thead><tbody>${p.ejercicios.map((e,ei)=>{const eb=`${pb}.ejercicios.${ei}`;const r=typeof repoFind==='function'?repoFind(e.nombre):null;const xt=fXvTxt(e);const ce=comp&&on('ce')?ceDe(e):null;
       const cells=[on('int')&&comp?`<td style="white-space:nowrap"><select class="inp" style="width:auto;padding:4px" data-fp="${eb}.int" data-r="1" aria-label="Tipo de intensidad"><option value="rm" ${e.int!=='vmp'?'selected':''}>%RM</option><option value="vmp" ${e.int==='vmp'?'selected':''}>VMP</option></select> ${e.int==='vmp'?fIn(eb+'.vmp',e.vmp,'m/s','4em'):fIn(eb+'.rm',e.rm,'%','3.5em')}</td>`:'',
         on('pv')&&comp?`<td>${fIn(eb+'.pv',e.pv,'%','3.5em')}</td>`:'',on('ce')&&comp?`<td>${ce&&typeof ceBat==='function'?ceBat(ce.h,ce.P0,limbOf({name:e.nombre||''})):'<span class="muted small">—</span>'}</td>`:'',
         on('series')?`<td>${fIn(eb+'.series',e.series,'3','3em')}</td>`:'',on('reps')?`<td>${fIn(eb+'.reps',e.reps,'10','4em')}</td>`:'',on('carga')?`<td>${fIn(eb+'.carga',e.carga,'kg','4em')}</td>`:'',on('tiempo')?`<td>${fIn(eb+'.tiempo',e.tiempo,'30 s','4em')}</td>`:'',on('descanso')?`<td>${fIn(eb+'.descanso',e.descanso,"1'",'4em')}</td>`:'',on('notas')?`<td>${fIn(eb+'.notas',e.notas,'','10em')}</td>`:''].join('');
       return `<tr><td><div class="row" style="flex-wrap:nowrap;gap:4px;align-items:center"><input class="ti xw" list="fExList" data-fp="${eb}.nombre" value="${esc(e.nombre)}" placeholder="Escribe o elige un ejercicio">${comp?`<button class="btn sm ghost" data-a="fXv" data-p="${pi}" data-i="${ei}" aria-label="Variables del ejercicio" title="Variante, lado, contracción">+</button>`:''}</div>${xt&&comp?`<div class="small muted">${esc(xt)}</div>`:''}${r&&typeof vidBtn==='function'?vidBtn(r):''}</td>${cells}
        <td style="white-space:nowrap"><button class="btn sm mv" data-a="fEjMv" data-p="${pi}" data-i="${ei}" data-v="-1" aria-label="Subir">↑</button><button class="btn sm mv" data-a="fEjMv" data-p="${pi}" data-i="${ei}" data-v="1" aria-label="Bajar">↓</button><button class="btn sm ghost" data-a="fDel" data-p="${eb}" aria-label="Quitar ejercicio">✕</button></td></tr>`}).join('')}</tbody></table></div>
     <button class="btn sm" style="margin-top:6px" data-a="fEjAdd" data-v="${p.id}">+ Ejercicio</button><label class="f" style="margin-top:8px">Notas para el paciente${fIn(pb+'.notas',p.notas,'Calienta 5 minutos antes…')}</label></div>`}).join('')||'<div class="empty">Aún no hay sesiones. Pulsa «+ Sesión».</div>'}
   <datalist id="fExList">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`}

/* ---------- Vista paciente ---------- */
function vistaHtml(pa){const d=PD(pa);const planes=(d.planes||[]).filter(p=>p.compartido);const hechas=(FEJE||[]).filter(e=>e.paciente_id===pa.id);
  const ban=`<div id="vpBanner" class="card" style="margin-bottom:14px;border-color:#5cc8b4;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Vista de paciente</b><span class="small muted">Así ve ${esc(pa.nombre)} la app. Aquí no se guarda nada.</span><button class="btn sm" style="margin-left:auto" data-a="vpTog">Salir de la vista</button></div>`;
  if(unProf(pa))return ban+`<h1>${esc(pa.nombre)}</h1><p class="lead">Lo llevas tú en Entrenamiento y en Fisioterapia: no tiene terapia activa. Para ver lo que le sale, abre su perfil en Entrenamiento y usa «Vista deportista».</p>`;
  const body=sessForm(planes,hechas,false).replace(/data-a="pDone"/g,'data-a="vpNo"');
  if(pa.deportista_id)return ban+`<h1>Entrenamiento de ${esc(pa.nombre)}</h1><p class="lead">No tiene «Mis ejercicios» aparte: cada sesión le sale dentro de su Entrenamiento el día que le toca, junto a lo que le programa su entrenador (las que no tienen día, en el de hoy).</p><div class="sec card fiscard"><h3>Terapia activa</h3>${body}</div>`;
  return ban+`<h1>Mis ejercicios</h1><p class="lead">Las sesiones que te ha pautado tu fisioterapeuta. Marca lo que hagas y pulsa «Completar sesión»: le llegará un aviso.</p>${body}`}
A.vpTog=()=>{const pa=PA();VISTAPAC=VISTAPAC||!pa?null:pa.id;render();window.scrollTo(0,0)};
A.vpNo=()=>toast('Vista de paciente: no se guarda nada');
{const _ft=A.fTab;A.fTab=d=>{VISTAPAC=null;return _ft(d)}}
{const _fo=A.fTop;A.fTop=d=>{VISTAPAC=null;return _fo(d)}}
function vpBtnUI(){const show=!!ME&&!GUEST&&MODO==='fis'&&!(typeof HOME!=='undefined'&&HOME)&&isFisRole()&&!!PA();let b=$('#vpBtn');
  if(!b&&show){const ref=$('#homeBtn')||$('#notifW')||$('.menuw');if(!ref)return;b=document.createElement('button');b.id='vpBtn';b.className='tb';b.type='button';b.title='Ver la app como la ve el paciente';ref.before(b)}
  if(b){b.style.display=show?'':'none';b.textContent=VISTAPAC?'Salir de la vista':'Vista paciente'}}
document.addEventListener('click',e=>{if(e.target.closest('#vpBtn')){e.preventDefault();A.vpTog()}});

/* ---------- el cliente que es paciente y deportista entra directo a su entrenamiento ---------- */
const clienteEnlazado=()=>!!ME&&REALROL==='deportista'&&(PACS||[]).some(p=>p.user_id===ME.id)&&(PACS||[]).filter(p=>p.user_id===ME.id).every(p=>p.deportista_id&&S.profiles&&S.profiles[p.deportista_id]);
{const _al=afterLogin;afterLogin=async function(user){VISTAPAC=null;await _al(user);if(clienteEnlazado()&&MODO==='fis'){MODO='ent';if(typeof HOME!=='undefined')HOME=false;render()}}}

{const _r=render;render=function(){const pa=MODO==='fis'&&typeof PA==='function'?PA():null;if(VISTAPAC&&(!pa||pa.id!==VISTAPAC))VISTAPAC=null;
  if(clienteEnlazado()&&MODO==='fis'){MODO='ent';if(typeof HOME!=='undefined')HOME=false}
  _r();try{vpBtnUI();if(VISTAPAC&&pa){const m=$('#main');if(m){m.innerHTML=vistaHtml(pa);if(typeof mvButtons==='function')mvButtons(m)}}
    if(pa&&pa.deportista_id&&!RSYNC[pa.id]&&isFisRole()){RSYNC[pa.id]=1;resumenSync(pa)}}catch(e){console.error(e)}}}

/* ---------- Perfiles: dos huecos y ventana «Asignar» ---------- */
const rowKey=r=>r.p?'p:'+r.p.id:r.u?'u:'+r.u.id:'pa:'+r.pa.id;
const unoDe=r=>{const c=r.p?coachOf(r.p.id):null;const u=c&&uById(c);return !!(r.p&&r.pa&&c&&r.pa.fisio_id===c&&u&&['admin','readaptador'].includes(u.rol))};
const nomU=(id,yo=true)=>{const u=uById(id);return u?(u.nombre||u.email)+(yo&&ME&&u.id===ME.id?' (tú)':''):'—'};
function slots(r){const k=esc(rowKey(r));const c=r.p?coachOf(r.p.id):null;const f=r.pa?r.pa.fisio_id:null;
  if(unoDe(r))return `<td colspan="2"><div class="aslot both"><span class="small muted">Entrenamiento y fisioterapia</span><b>${esc(nomU(c))}</b><span class="small muted">${esc(rolLab((uById(c)||{}).rol))}</span><span class="row" style="gap:4px;margin-top:4px"><button class="btn sm ghost" data-a="asg" data-k="${k}">Cambiar</button><button class="btn sm ghost" data-a="asg" data-k="${k}" data-sep="1">Separar</button></span></div></td>`;
  const one=(has,id,lab,tip)=>has&&id?`<div class="aslot ${tip}"><b>${esc(nomU(id))}</b><button class="btn sm ghost" data-a="asg" data-k="${k}">Cambiar</button></div>`
    :has?`<div class="aslot ${tip}"><span class="small muted">Sin ${lab==='entrenamiento'?'entrenador':'fisioterapeuta'}</span><button class="btn sm" data-a="asg" data-k="${k}">Asignar</button></div>`
    :`<button class="btn sm ghost aadd" data-a="asg" data-k="${k}">+ Asignar ${lab}</button>`;
  return `<td>${one(!!r.p,c,'entrenamiento','ent')}</td><td>${one(!!r.pa,f,'fisioterapia','fis')}</td>`}
function personaRow(r){const {p,u,pa}=r;const me=ME&&u&&u.id===ME.id;const sup=isSuper();
  const cuenta=u?`<span style="color:var(--ok);font-weight:700">Con cuenta</span>`:p&&p.email?'<span class="small">Pendiente: aún no ha creado su cuenta</span>':'<span class="muted small">Sin cuenta</span>';
  const marcas=`${p?'<span class="tag">Entrenamiento</span>':''}${pa?' <span class="tag act">Fisioterapia</span>':''}`;
  const rol=u?(u.rol==='admin'||me||!sup?rolBadge(u.rol):`<select class="inp" style="width:auto" data-prol="${u.id}" aria-label="Rol de ${esc(r.nombre)}">${ROLES_CAMBIABLES.map(([k,l])=>`<option value="${k}" ${u.rol===k?'selected':''}>${l}</option>`).join('')}</select>`):'<span class="muted small">—</span>';
  const nameCell=p?`<input class="ti w" style="font-weight:700" data-pf="${p.id}" data-f="name" value="${esc(p.name)}" aria-label="Nombre del perfil"><input class="ti" style="min-width:13em;margin-top:4px" type="email" data-pf="${p.id}" data-f="email" value="${esc(p.email||'')}" placeholder="correo para enlazar su cuenta" aria-label="Correo de ${esc(r.nombre)}">`
    :`<b>${esc(r.nombre)}</b>${me?' <span class="small muted">(tú)</span>':''}<div class="small muted">${esc(r.email)}</div>`;
  const key=rowKey(r);const equipo=u&&u.rol!=='deportista'&&!p&&!pa;
  const acts=[p?`<button class="btn sm pri" data-a="openAth" data-id="${p.id}">Abrir</button>`:'',
    !me&&!(u&&u.rol==='admin')?`<button class="btn sm ghost" data-a="perArch" data-k="${esc(key)}">${r.arch?'Desarchivar':'Archivar'}</button>`:'',
    p?`<button class="btn sm ghost" data-a="profDup" data-id="${p.id}">Duplicar</button><button class="btn sm ghost" data-a="profCopy" data-id="${p.id}">Copia</button>`:'',
    !me&&!(u&&u.rol==='admin')?`<button class="btn sm ghost danger" data-a="perDel" data-k="${esc(key)}">Eliminar</button>`:''].join('');
  return `<tr class="${r.arch?'arch':''}" data-q="${esc(nk(r.nombre+' '+r.email))}"><td>${nameCell}${r.arch?' <span class="tag archtag">Archivado</span>':''}<div style="margin-top:4px">${marcas}</div></td><td class="small">${cuenta}</td><td>${rol}</td>${equipo?'<td colspan="2" class="small muted">Equipo</td>':slots(r)}<td><div class="row" style="gap:4px">${acts}</div></td></tr>`}
function personasSection(){const L=personas();const q=nk(PQ);
  const f=r=>PFILT==='todos'?!r.arch:PFILT==='arch'?r.arch:PFILT==='gest'?!r.arch&&r.u&&r.u.rol!=='deportista':PFILT==='pac'?!r.arch&&!!r.pa:PFILT==='ambos'?!r.arch&&!!r.p&&!!r.pa:!r.arch&&!!r.p;
  const V=L.filter(f).filter(r=>!q||nk(r.nombre+' '+r.email).includes(q));const n=k=>L.filter(r=>{const o=PFILT;PFILT=k;const x=f(r);PFILT=o;return x}).length;
  return `<div class="sec card" id="personas"><div class="row sp"><h3>Personas</h3><span class="row"><button class="btn sm pri" data-a="profNew">+ Añadir deportista</button><button class="btn sm" data-a="profRestore">Restaurar copia</button><button class="btn sm" data-a="usersReload">Actualizar lista</button></span></div>
   <p class="small muted" style="margin:4px 0 8px">Cada persona aparece una vez, con su entrenamiento y su fisioterapia. Con «Asignar» o «Cambiar» eliges quién la lleva: un readaptador para las dos partes, o un entrenador y un fisioterapeuta. Si falta una parte, se crea con los mismos datos.</p>
   <div class="row" style="align-items:center"><div class="seg">${[['todos','Activos'],['dep','Deportistas'],['pac','Pacientes'],['ambos','Entrena y fisio'],['gest','Equipo'],['arch','Archivados']].map(([k,l])=>`<button class="pend ${PFILT===k?'on':''}" data-a="pFilt" data-v="${k}">${l} <small>${n(k)}</small></button>`).join('')}</div>
    <input class="inp" id="pQ" type="search" style="width:auto;flex:1 1 200px" placeholder="Buscar por nombre o correo" value="${esc(PQ)}" aria-label="Buscar persona"></div>
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Persona</th><th>Cuenta</th><th>Rol</th><th>Entrenamiento</th><th>Fisioterapia</th><th></th></tr></thead><tbody>${V.map(personaRow).join('')||'<tr><td colspan="6" class="muted" style="padding:14px">Nadie con este filtro.</td></tr>'}</tbody></table></div></div>`}

A.asg=d=>{if(!isSuper())return;const r=personas().find(x=>rowKey(x)===d.k);if(!r)return;const c=r.p?coachOf(r.p.id):null;const f=r.pa?r.pa.fisio_id:null;const uno=unoDe(r)&&!d.sep;
  const dos=(USERS||[]).filter(u=>['admin','readaptador'].includes(u.rol)&&!u.archivado);const ent=gestEnt().filter(u=>!u.archivado),fis=gestFis().filter(u=>!u.archivado);
  const opt=(name,u,sel,extra)=>`<label class="aopt"><input type="radio" name="${name}" value="${u?u.id:''}" ${sel?'checked':''}> <span><b>${u?esc(nomU(u.id)):'— Ninguno —'}</b>${u?` <span class="small muted">· ${esc(rolLab(u.rol))}</span>`:''}${extra||''}</span></label>`;
  modal(`Asignar a ${r.nombre}`,`<p class="small" style="margin-top:0">Elige un profesional para las dos partes, o un entrenador y un fisioterapeuta. Si eliges el mismo readaptador en las dos, lo llevará todo él: sin terapia activa, con los ejercicios en el microciclo.</p>
    <div class="agrp"><b class="small">Lleva las dos partes</b>${dos.map(u=>opt('asgOne',u,uno&&c===u.id,' <span class="small muted">· entrenamiento y fisio</span>')).join('')}</div>
    <div class="agrid"><div class="agrp"><b class="small">Entrenamiento</b>${opt('asgEnt',null,!uno&&!c)}${ent.map(u=>opt('asgEnt',u,!uno&&c===u.id)).join('')}</div>
     <div class="agrp"><b class="small">Fisioterapia</b>${opt('asgFis',null,!uno&&!f)}${fis.map(u=>opt('asgFis',u,!uno&&f===u.id)).join('')}</div></div>
    ${!r.p||!r.pa?`<p class="small muted" style="margin:8px 0 0">${!r.p?'No tiene perfil de entrenamiento: si le asignas entrenador, se crea con su nombre y correo. ':''}${!r.pa?'No tiene ficha de paciente: si le asignas fisioterapeuta, se crea y el fisio tendrá que registrar su consentimiento informado.':''}</p>`:''}`,
   [{l:'Cancelar'},{l:'Asignar',pri:true,f:box=>{const g=n=>{const x=box.querySelector(`input[name="${n}"]:checked`);return x?x.value:null};const one=g('asgOne');
     const e=one||g('asgEnt')||null,fi=one||g('asgFis')||null;asgApply(r,e,fi);return true}}])};
document.addEventListener('change',e=>{const t=e.target;if(!t.name||!/^asg(One|Ent|Fis)$/.test(t.name))return;const box=t.closest('#modalRoot')||document;
  if(t.name==='asgOne')box.querySelectorAll('input[name="asgEnt"],input[name="asgFis"]').forEach(x=>{x.checked=false});
  else{box.querySelectorAll('input[name="asgOne"]').forEach(x=>{x.checked=false});['asgEnt','asgFis'].forEach(n=>{if(!box.querySelector(`input[name="${n}"]:checked`)){const z=box.querySelector(`input[name="${n}"][value=""]`);if(z)z.checked=true}})}});
async function asgApply(r,ent,fis){let {p,u,pa}=r;setSt('Guardando…');
  try{
    if(ent){if(!p){if(pa){const {data,error}=await sb.rpc('paciente_a_entrenamiento',{p_paciente:pa.id,p_entrenador:ent});if(error)throw error;pa.deportista_id=data;await A.refresh();p=S.profiles[data]||null;if(p&&coachOf(p.id)!==ent)await setCoach(p.id,ent)}
        else if(u){const np=blankProfile(u.nombre||u.email.split('@')[0]);np.email=lc(u.email);np.linked=false;S.profiles[np.id]=np;S.order.push(np.id);COACHOF[np.id]=ent;touch('__meta');await flushNow(np.id);p=np}}
      else if(coachOf(p.id)!==ent)await setCoach(p.id,ent);
      if(p&&p.pendienteEntrenador){p.pendienteEntrenador=false;touch(p.id)}}
    else if(p&&coachOf(p.id))await setCoach(p.id,'');
    if(fis){if(!pa){if(p){const {data,error}=await sb.rpc('deportista_a_fisioterapia',{p_dep:p.id,p_fisio:fis});if(error)throw error;pa={id:data,fisio_id:fis,deportista_id:p.id}}
        else if(u){const id=crypto.randomUUID();const {error}=await sb.from('pacientes').insert({id,nombre:u.nombre||u.email,email:lc(u.email),user_id:u.id,fisio_id:fis,datos:{}});if(error)throw error;pa={id,fisio_id:fis}}}
      else if(pa.fisio_id!==fis){const {error}=await sb.from('pacientes').update({fisio_id:fis}).eq('id',pa.id);if(error)throw error;pa.fisio_id=fis}}
    else if(pa&&pa.fisio_id){const {error}=await sb.from('pacientes').update({fisio_id:null}).eq('id',pa.id);if(error)throw error;pa.fisio_id=null}
    if(p&&pa&&!pa.deportista_id){const {error}=await sb.from('pacientes').update({deportista_id:p.id}).eq('id',pa.id);if(!error)pa.deportista_id=p.id}
    setSt('Guardado');toast('Asignación guardada')}
  catch(e){console.error(e);setSt('No se pudo guardar');modal('No se pudo asignar',`<p>${esc((e&&e.message)||'Error')}</p>`,[{l:'Vale',pri:true}])}
  await loadPacsAdm();render()}

/* ---------- ficha del paciente: datos personales (pa.datos.ident) y nº de historia clínica (pacientes.num_historia) ---------- */
const SEXO=[['','—'],['mujer','Mujer'],['hombre','Hombre'],['otro','Otro']];
const NIVEL=[['','—'],['ninguno','No hace deporte'],['recreativo','Recreativo'],['amateur','Amateur o federado'],['alto','Alto nivel o profesional']];
const nomCompleto=i=>[i.nombre,i.apellidos].map(x=>String(x||'').trim()).filter(Boolean).join(' ');
const hcTxt=pa=>pa&&pa.num_historia!=null?'HC-'+String(pa.num_historia).padStart(5,'0'):'';
function edadExacta(f){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(f||'');if(!m)return null;const t=today();let a=t.getFullYear()-+m[1];if(t.getMonth()+1<+m[2]||(t.getMonth()+1===+m[2]&&t.getDate()<+m[3]))a--;return a>=0&&a<120?a:null}
function docValido(v){const s=String(v||'').toUpperCase().replace(/[\s-]/g,'');if(!s)return true;const L='TRWAGMYFPDXBNJZSQVHLCKE';
  let m=/^(\d{8})([A-Z])$/.exec(s);if(m)return L[+m[1]%23]===m[2];m=/^([XYZ])(\d{7})([A-Z])$/.exec(s);if(m)return L[+(('XYZ'.indexOf(m[1]))+m[2])%23]===m[3];return false}
function identOf(pa){const d=PD(pa);if(!d.ident||typeof d.ident!=='object')d.ident={nombre:pa.nombre||'',apellidos:''};return d.ident}
const MESES_L=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function datosCard(pa){const i=identOf(pa);const ed=edadExacta(i.nacimiento);const docBad=!docValido(i.doc);const R=ENTRES[pa.id];const bio=R&&R.bio||{};
  const fuera=nomCompleto(i)&&nomCompleto(i)!==pa.nombre;
  const sug=pa.deportista_id&&((!i.nacimiento&&bio.birth)||(!i.deporte&&bio.sport))?`<div class="small" style="margin-top:8px">En su perfil de entrenamiento: ${[bio.birth?`nacido en ${MESES_L[+bio.birth.slice(5,7)-1]||''} de ${bio.birth.slice(0,4)}`:'',bio.sport?esc(bio.sport):''].filter(Boolean).join(' · ')}. <button class="btn sm ghost" data-a="fIdentCopy">Copiar a la ficha</button></div>`:'';
  return `<div class="sec card"><h3>Datos del paciente${hcTxt(pa)?` <span class="small muted" style="font-weight:400">· nº de historia ${hcTxt(pa)}</span>`:''}</h3>
   ${fuera?`<div class="alert small" style="margin-top:8px">El nombre se cambió a «${esc(pa.nombre)}» desde su perfil de entrenamiento. <button class="btn sm" data-a="fIdentName">Usarlo aquí</button></div>`:''}
   <div class="pgrid" style="margin-top:8px">
    <label class="f">Nombre${fIn('ident.nombre',i.nombre)}</label><label class="f">Apellidos${fIn('ident.apellidos',i.apellidos)}</label>
    <label class="f">Fecha de nacimiento<span class="row" style="gap:6px;align-items:center;flex-wrap:nowrap"><input class="ti" type="date" data-fp="ident.nacimiento" data-r="1" value="${esc(i.nacimiento||'')}" style="width:auto">${ed!=null?`<span class="small muted">${ed} años</span>`:''}</span></label>
    <label class="f">Sexo${fSel('ident.sexo',i.sexo||'',SEXO)}</label>
    <label class="f">DNI o NIE<input class="ti" data-fp="ident.doc" data-r="1" value="${esc(i.doc||'')}" placeholder="12345678Z" autocomplete="off" style="${docBad?'border-color:var(--bad)':''}">${docBad?'<span class="small" style="color:var(--bad)">La letra no cuadra: revísalo.</span>':''}</label>
    <label class="f">Teléfono<input class="ti" type="tel" data-fp="ident.telefono" value="${esc(i.telefono||'')}" placeholder="600 000 000" autocomplete="off"></label>
    <label class="f">Correo (para su cuenta)${fIn('@email',pa.email||'','correo@ejemplo.com')}</label>
    <label class="f">Profesión o actividad laboral${fIn('ident.profesion',i.profesion,'Administrativa, albañil, estudiante…')}</label>
    <label class="f">Deporte${fIn('ident.deporte',i.deporte,'Fútbol, carrera, pádel…')}</label><label class="f">Nivel${fSel('ident.nivel',i.nivel||'',NIVEL)}</label>
    <label class="f">Avisarme cuando…${fSel('@notif',pa.notif||'sesion',[['sesion','complete cada sesión'],['todas','complete todas las sesiones'],['no','no avisar']])}</label></div>${sug}
   <p class="small muted" style="margin:8px 0 0">${pa.user_id?'Tiene cuenta enlazada: ve sus ejercicios en la app.':'Sin cuenta. Si se registra con este correo, verá sus ejercicios al entrar.'}${pa.consentimiento?` Consentimiento del ${esc(fmtD(fd(new Date(pa.consentimiento))))}.`:''} Su entrenador no ve estos datos.</p></div>`}
{const _rv=resView;resView=function(pa,d){const h=_rv(pa,d);try{return h.replace(/<div class="sec card"><h3>Datos del paciente<\/h3>[\s\S]*?<\/p><\/div>/,datosCard(pa))}catch(e){console.error(e);return h}}}
{const _fp=fisPatient;fisPatient=function(){const h=_fp();const pa=PA();const t=hcTxt(pa);return t?h.replace('</h1>',` <span class="tag act" style="vertical-align:middle;font-size:13px">${t}</span></h1>`):h}}
document.addEventListener('change',e=>{const t=e.target;const k=t.dataset&&t.dataset.fp;if(k!=='ident.nombre'&&k!=='ident.apellidos')return;const pa=PA();if(!pa)return;const n=nomCompleto(identOf(pa));if(n&&n!==pa.nombre){pa.nombre=n;fSave(pa);render()}});
A.fIdentName=()=>{const pa=PA();if(!pa)return;const i=identOf(pa);i.nombre=pa.nombre;i.apellidos='';fSave(pa);render()};
A.fIdentCopy=()=>{const pa=PA();if(!pa)return;const i=identOf(pa);const b=(ENTRES[pa.id]||{}).bio||{};if(!i.nacimiento&&/^\d{4}-\d{2}$/.test(b.birth||''))i.nacimiento=b.birth+'-01';if(!i.deporte&&b.sport)i.deporte=b.sport;fSave(pa);render();toast(b.birth?'Copiado. Del nacimiento solo sabemos el mes: corrige el día.':'Copiado')};
A.fNew=()=>{modal('Nuevo paciente',`<div class="row"><label class="f" style="flex:1 1 160px">Nombre<input class="inp" id="fnN" autocomplete="off"></label><label class="f" style="flex:1 1 200px">Apellidos<input class="inp" id="fnA" autocomplete="off"></label></div>
   <label class="f">Correo (opcional: para que pueda tener cuenta)<input class="inp" id="fnE" type="email" autocomplete="off"></label>
   <p class="small muted" style="margin:4px 0 0">El número de historia clínica se pone solo. El resto de datos (nacimiento, DNI, teléfono…) se rellenan en su Resumen.</p>
   <label class="row" style="gap:8px;align-items:flex-start;margin-top:8px"><input type="checkbox" class="ck" id="fnC"><span class="small">El paciente ha dado su <b>consentimiento informado</b> para el tratamiento de fisioterapia y de sus datos de salud.</span></label><p class="small" id="fnX" style="margin:0;color:var(--bad)"></p>`,
  [{l:'Cancelar'},{l:'Crear paciente',pri:true,f:box=>{const n=box.querySelector('#fnN').value.trim(),ap=box.querySelector('#fnA').value.trim(),em=box.querySelector('#fnE').value.trim().toLowerCase();const x=box.querySelector('#fnX');
    if(!n){x.textContent='Pon el nombre.';return false}if(!box.querySelector('#fnC').checked){x.textContent='Hace falta el consentimiento del paciente.';return false}
    if(em&&(PACS||[]).some(p=>(p.email||'').toLowerCase()===em)){x.textContent='Ya hay un paciente con ese correo.';return false}
    (async()=>{const row={id:newPid(),nombre:nomCompleto({nombre:n,apellidos:ap}),email:em||null,fisio_id:ME.id,datos:{ident:{nombre:n,apellidos:ap}},consentimiento:new Date().toISOString()};PD(row);const {error}=await sb.from('pacientes').insert(row);
      if(error){modal('No se pudo crear',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}await loadPacs();FIS.pac=row.id;FIS.tab='anam';render()})();return true}}])};
