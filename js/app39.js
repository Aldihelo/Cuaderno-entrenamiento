"use strict";
/* ============ ASCENDR · módulo 39 (v5.02): una persona en Entrenamiento y en Fisioterapia ============
   La ficha de paciente se enlaza con el perfil de entrenamiento (pacientes.deportista_id; SQL 20261217_17). Nombre y correo
   son los mismos en las dos (disparadores). Desde la ficha del paciente, «Añadir a Entrenamiento» (rpc paciente_a_entrenamiento:
   «Yo», el administrador lo asigna después o un entrenador de la lista); desde el Resumen del deportista, «Añadir a Fisioterapia»
   (rpc deportista_a_fisioterapia). El fisio marca qué comparte con el entrenador (pa.datos.compartir); al guardar se escribe en
   fisio_resumen_entrenador, que es lo único de la parte clínica que lee el entrenador. El fisio ve un resumen del entrenamiento
   (rpc entrenamiento_resumen). Usa PACS, PA, PD, fSave, FSAVE, REALROL, MODO, FIS de app37.js. */
let FISRES=null,ENTRES={},PROFS=null;
const COMP=[['diag','Diagnóstico'],['les','Lesión y lado'],['eva','Dolor (EVA) de cada día'],['tests','Resultados de los test de la valoración'],['obj','Objetivos del calendario']];

/* ---------- carga ---------- */
async function loadFisRes(){if(!sb||!ME||!isPro()){FISRES={};return}try{const {data,error}=await sb.from('fisio_resumen_entrenador').select('*');if(error)throw error;FISRES={};(data||[]).forEach(r=>{FISRES[r.deportista_id]=r})}catch(e){console.warn('resumen fisio',e&&e.message);FISRES={}}}
async function profsLoad(){if(PROFS)return PROFS;try{const {data,error}=await sb.rpc('profesionales_lista');if(error)throw error;PROFS=data||[]}catch(e){PROFS=[]}return PROFS}
{const _al=afterLogin;afterLogin=async function(user){FISRES=null;ENTRES={};PROFS=null;await _al(user);if(ME)await bootDo(loadFisRes)}}
{const _rf=A.refresh;A.refresh=async(...a)=>{if(_rf)await _rf(...a);if(ME){ENTRES={};await loadFisRes();render()}}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ME&&isPro())loadFisRes().then(()=>{if(P&&TAB==='inicio')render()})});

/* ---------- lo que el fisio comparte: se calcula y se guarda con cada guardado de la ficha ---------- */
function resumenDe(pa){const d=PD(pa);const c=d.compartir||{};const out={fisio:MYNAME||'',actualizado:new Date().toISOString()};
  if(c.diag&&d.diag.txt)out.diag={txt:d.diag.txt,fecha:d.diag.fecha||''};
  if(c.les&&d.anam.lesionId){const l=LESIONES.find(x=>x.id===d.anam.lesionId);if(l)out.les={nombre:l.nombre,lado:d.anam.lado||''}}
  if(c.eva)out.eva=Object.keys(d.cal).sort().map(k=>[k,N(d.cal[k].eva)]).filter(x=>x[1]!=null).slice(-30);
  if(c.obj)out.obj=Object.keys(d.cal).sort().slice(-21).flatMap(k=>(d.cal[k].obj||[]).filter(o=>o.txt).map(o=>({fecha:k,txt:o.txt,ok:!!o.ok})));
  if(c.tests){const t=[];(d.val.orto||[]).forEach(r=>{const x=testById(r.testId);if(x&&r.fecha&&r.res!==''&&r.res!=null)t.push({fecha:r.fecha,nombre:x.nombre,lado:r.lado||'',res:r.res==='pos'?'Positivo':r.res==='neg'?'Negativo':String(r.res)+(x.unidad?' '+x.unidad:'')})});
    (d.val.func||[]).forEach(r=>{const x=testById(r.testId);if(x&&r.fecha&&r.valor!=null&&r.valor!=='')t.push({fecha:r.fecha,nombre:x.nombre,lado:r.lado||'',res:r.valor==='pos'?'Positivo':r.valor==='neg'?'Negativo':String(r.valor)+(x.unidad?' '+x.unidad:'')})});
    out.tests=t.sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,30)}
  if((c.nota||'').trim())out.nota=c.nota.trim();return out}
async function resumenSync(pa){if(!pa||!pa.deportista_id)return;try{const {error}=await sb.from('fisio_resumen_entrenador').upsert({paciente_id:pa.id,deportista_id:pa.deportista_id,datos:resumenDe(pa),actualizado:new Date().toISOString()});if(error)throw error}catch(e){console.warn('resumen para el entrenador',e&&e.message)}}
{const _ff=fFlush;fFlush=async function(){const ids=[...FSAVE.ids];await _ff();for(const id of ids){const pa=pacById(id);if(pa&&pa.deportista_id)await resumenSync(pa)}}}

/* ---------- ficha del paciente (Resumen): entrenamiento, compartir y consentimiento ---------- */
function entCard(pa){if(!pa.deportista_id)return `<div class="sec card"><h3>Entrenamiento</h3><p class="small" style="margin:4px 0 10px">${esc(pa.nombre)} no está en Entrenamiento. Añádelo y tendrá su perfil de entrenamiento con sus mismos datos (nombre, correo y cuenta), sin volver a escribirlos.</p><button class="btn pri" data-a="fAddEnt">Añadir a Entrenamiento</button></div>`;
  const R=ENTRES[pa.id];if(R===undefined){ENTRES[pa.id]=null;sb.rpc('entrenamiento_resumen',{p_paciente:pa.id}).then(({data})=>{ENTRES[pa.id]=data||{};render()})}
  const open=S.profiles&&S.profiles[pa.deportista_id]?`<button class="btn sm" data-a="fOpenEnt" data-id="${pa.deportista_id}">Abrir en Entrenamiento</button>`:'';
  if(!R)return `<div class="sec card"><div class="row sp"><h3>Entrenamiento</h3>${open}</div><p class="small muted">Cargando…</p></div>`;
  const wk=[0,1,2,3].map(i=>{const end=addD(today(),-7*i),st=addD(end,-6);const xs=(R.sesiones||[]).filter(s=>{const f=pd(s.fecha);return f>=st&&f<=end});return {l:i===0?'Últimos 7 días':`Hace ${i} semana${i>1?'s':''}`,n:xs.reduce((a,s)=>a+(s.n||0),0),c:xs.reduce((a,s)=>a+(N(s.carga)||0),0)}});
  const B=(R.bienestar||[])[0];let bs='';if(B){let sc=null;try{sc=ciScore(B)}catch(e){}bs=`Último bienestar: ${esc(fmtD(B.date||''))}${sc!=null?` · puntuación ${r1(sc)}`:''}${N(B.pain)!=null?` · dolor ${N(B.pain)}/10`:''}`}
  return `<div class="sec card"><div class="row sp"><h3>Entrenamiento</h3>${open}</div><p class="small" style="margin:4px 0 8px">${R.pendiente?'El administrador le asignará entrenador.':`Entrenador: <b>${esc(R.entrenador||'—')}</b>`}</p>
   <div class="scroll"><table class="t"><thead><tr><th>Semana</th><th class="n">Sesiones</th><th class="n">Carga (puntos)</th></tr></thead><tbody>${wk.map(w=>`<tr><td>${w.l}</td><td class="n">${w.n}</td><td class="n">${w.c?Math.round(w.c):'—'}</td></tr>`).join('')}</tbody></table></div>
   <p class="small muted" style="margin:6px 0 0">${bs||'Sin registros de bienestar en las dos últimas semanas.'}</p></div>`}
function shareCard(pa,d){if(!pa.deportista_id)return '';const c=d.compartir||{};
  return `<div class="sec card"><h3>Compartir con el entrenador</h3><p class="small muted" style="margin:4px 0 8px">El entrenador solo ve lo que marques aquí (en el Resumen de ${esc(pa.nombre)}). La anamnesis y el resto de la historia clínica nunca se comparten.</p>
   <div class="tchk">${COMP.map(([k,l])=>`<label><input type="checkbox" class="ck" data-fp="compartir.${k}" ${c[k]?'checked':''}> ${l}</label>`).join('')}</div>
   <label class="f" style="margin-top:10px">Indicaciones para el entrenador (restricciones, ejercicios a evitar…)<textarea class="inp" rows="2" data-fp="compartir.nota" placeholder="Evitar saltos y cambios de dirección hasta la semana 6…">${esc(c.nota||'')}</textarea></label></div>`}
function consentCard(pa){if(pa.consentimiento)return '';return `<div class="sec alert">Falta registrar el <b>consentimiento informado</b> de ${esc(pa.nombre)} (llegó desde Entrenamiento). <button class="btn sm pri" data-a="fConsent">El paciente ha dado su consentimiento</button></div>`}
{const _rv=resView;resView=function(pa,d){return consentCard(pa)+_rv(pa,d)+entCard(pa)+shareCard(pa,d)}}
A.fConsent=async()=>{const pa=PA();if(!pa)return;confirmM('Consentimiento informado',`Confirma que ${pa.nombre} ha dado su consentimiento informado para el tratamiento de fisioterapia y de sus datos de salud.`,async()=>{const ts=new Date().toISOString();const {error}=await sb.from('pacientes').update({consentimiento:ts}).eq('id',pa.id);if(error){toast('No se pudo guardar');return}pa.consentimiento=ts;render()},'Confirmar')};
A.fOpenEnt=d=>{if(!S.profiles[d.id])return;A.modo({v:'ent'});S.active=d.id;P=S.profiles[d.id];touch('__meta');go('inicio')};
A.dOpenFis=d=>{A.modo({v:'fis'});A.fOpen({id:d.id,v:'resumen'})};

/* modal de elección: «Yo» (si puede serlo), el administrador lo asigna después (solo para quien no es admin) o uno de la lista */
async function elegirProfesional({titulo,intro,roles,yo,admin,ok}){const L=(await profsLoad()).filter(p=>roles.includes(p.rol)&&p.id!==ME.id);
  const opts=[];if(yo)opts.push(['yo','Yo','Seré quien lo lleve.']);if(admin)opts.push(['admin','Que el administrador le asigne uno','Le llegará un aviso para hacerlo.']);if(L.length)opts.push(['lista','Elegir de la lista','']);
  if(!opts.length){toast('No hay profesionales a quien asignarlo');return}
  modal(titulo,`<p class="small" style="margin-top:0">${intro}</p><div class="elg">${opts.map(([k,l,s],i)=>`<label class="row" style="gap:8px;align-items:flex-start;margin:6px 0"><input type="radio" name="elg" value="${k}" ${i===0?'checked':''}><span><b>${esc(l)}</b>${s?`<br><span class="small muted">${esc(s)}</span>`:''}</span></label>`).join('')}</div>
   ${L.length?`<select class="inp" id="elgSel" style="margin-top:4px" aria-label="Profesional">${L.map(p=>`<option value="${p.id}">${esc(p.nombre)} (${esc(p.rol)})</option>`).join('')}</select>`:''}<p class="small" id="elgX" style="margin:6px 0 0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Añadir',pri:true,f:box=>{const v=(box.querySelector('input[name="elg"]:checked')||{}).value;const id=v==='yo'?ME.id:v==='admin'?null:(box.querySelector('#elgSel')||{}).value;if(v==='lista'&&!id)return false;ok(id);return true}}])}
A.fAddEnt=()=>{const pa=PA();if(!pa)return;const yo=['readaptador','admin'].includes(REALROL);
  elegirProfesional({titulo:'Añadir a Entrenamiento',intro:`${esc(pa.nombre)} tendrá su perfil de entrenamiento con su nombre, correo y cuenta. ¿Quién será su entrenador?`,roles:['admin','entrenador','readaptador'],yo,admin:REALROL!=='admin',
    ok:async id=>{await fFlush();const {data,error}=await sb.rpc('paciente_a_entrenamiento',{p_paciente:pa.id,p_entrenador:id});if(error){toast(error.message||'No se pudo añadir');return}
      pa.deportista_id=data;ENTRES[pa.id]=undefined;toast(`${pa.nombre} ya está en Entrenamiento`);if(id===ME.id&&typeof A.refresh==='function')await A.refresh();await resumenSync(pa);render()}})};
A.dAddFis=()=>{if(!P)return;const p=P;const yo=['readaptador','admin'].includes(REALROL);
  elegirProfesional({titulo:'Añadir a Fisioterapia',intro:`${esc(p.name)} tendrá su ficha de paciente con su nombre, correo y cuenta. ¿Quién será su fisioterapeuta? Tendrá que registrar su consentimiento informado.`,roles:['admin','fisioterapeuta','readaptador'],yo,admin:false,
    ok:async id=>{const {error}=await sb.rpc('deportista_a_fisioterapia',{p_dep:p.id,p_fisio:id});if(error){toast(error.message||'No se pudo añadir');return}
      toast(`${p.name} ya está en Fisioterapia`);FISRES[p.id]=FISRES[p.id]||{deportista_id:p.id,datos:{},pend:true};if(id===ME.id)await loadPacs();render()}})};

/* ---------- Resumen del deportista (entrenador): lo que comparte el fisio ---------- */
function fisCard(){if(!P||!isGestor()||FISRES===null)return '';const R=FISRES[P.id];const pac=(PACS||[]).find(x=>x.deportista_id===P.id&&x.user_id!==ME.id);
  const open=pac?`<button class="btn sm" data-a="dOpenFis" data-id="${pac.id}">Abrir en Fisioterapia</button>`:'';
  if(!R&&!pac)return `<div class="sec card fiscard"><h3>Fisioterapia</h3><p class="small" style="margin:4px 0 10px">${esc(P.name)} no está en Fisioterapia. Añádelo y tendrá su ficha de paciente con sus mismos datos.</p><button class="btn" data-a="dAddFis">Añadir a Fisioterapia</button></div>`;
  const D=(R&&R.datos)||{};const parts=[];
  if(D.diag)parts.push(`<div><b>Diagnóstico</b>${D.diag.fecha?` <span class="small muted">(${esc(fmtD(D.diag.fecha))})</span>`:''}<p style="white-space:pre-wrap;margin:4px 0 0">${esc(D.diag.txt)}</p></div>`);
  if(D.les)parts.push(`<div><b>Lesión</b>: ${esc(D.les.nombre)}${D.les.lado?' · '+esc((LADO.find(x=>x[0]===D.les.lado)||[])[1]||''):''}</div>`);
  if(D.nota)parts.push(`<div class="lrec"><b>Indicaciones del fisioterapeuta</b><p style="white-space:pre-wrap;margin:4px 0 0">${esc(D.nota)}</p></div>`);
  if(D.eva&&D.eva.length){const last=D.eva[D.eva.length-1];parts.push(`<div><b>Dolor (EVA)</b>: ${last[1]}/10 el ${esc(fmtD(last[0]))}${D.eva.length>1?'<div class="fig" style="min-height:150px"><svg id="fisEvaEnt"></svg></div>':''}</div>`);
    if(D.eva.length>1)AFTER.push(()=>{const el=$('#fisEvaEnt');if(el)lineChart(el,[{name:'Dolor (EVA)',unit:'/10',color:'var(--red)',pts:D.eva.map(([k,v])=>[+pd(k),v])}])})}
  if(D.obj&&D.obj.length)parts.push(`<div><b>Objetivos de fisioterapia</b><ul class="small" style="margin:4px 0 0;padding-left:18px">${D.obj.slice(-8).map(o=>`<li>${o.ok?'✓ ':''}${esc(o.txt)} <span class="muted">(${esc(fmtD(o.fecha))})</span></li>`).join('')}</ul></div>`);
  if(D.tests&&D.tests.length)parts.push(`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Test</th><th>Lado</th><th>Resultado</th></tr></thead><tbody>${D.tests.slice(0,12).map(t=>`<tr><td>${esc(fmtD(t.fecha))}</td><td>${esc(t.nombre)}</td><td>${esc((LADO.find(x=>x[0]===t.lado)||[])[1]||'')}</td><td>${esc(t.res)}</td></tr>`).join('')}</tbody></table></div>`);
  return `<div class="sec card fiscard"><div class="row sp"><h3>Fisioterapia</h3>${open}</div><p class="small muted" style="margin:4px 0 8px">Lo que comparte su fisioterapeuta${D.fisio?` (${esc(D.fisio)})`:''}${R&&R.actualizado?` · actualizado el ${esc(fmtD(fd(new Date(R.actualizado))))}`:''}.</p>
   ${parts.length?`<div style="display:grid;gap:10px">${parts.join('')}</div>`:'<p class="small muted" style="margin:0">Su fisioterapeuta aún no ha compartido nada.</p>'}</div>`}
{const _vi=V.inicio;V.inicio=()=>{const h=_vi();try{return h+fisCard()}catch(e){console.error(e);return h}}}

/* ---------- aviso al administrador: deportistas llegados de Fisioterapia sin entrenador ---------- */
{const _nl=notifList;notifList=function(){const out=_nl();if(!ME||typeof isSuper!=='function'||!isSuper()||!S||!S.profiles)return out;const L=(typeof PREFS!=='undefined'&&PREFS&&PREFS.leidas)||{};
  Object.values(S.profiles).forEach(p=>{if(!p.pendienteEntrenador)return;const k='pend:'+p.id;out.push({k,ts:Date.now(),pid:null,d:fd(today()),ic:'👤',t:`${p.name} viene de Fisioterapia: asígnale entrenador`,s:'Perfiles › Entrenador',nueva:!L[k]})});
  return out.sort((a,b)=>b.ts-a.ts)}}
{const _ng=A.notifGo;A.notifGo=d=>{const k=String(d.k||'');if(!k.startsWith('pend:'))return _ng(d);if(typeof markRead==='function')markRead([k]);const pn=$('#notifPanel');if(pn)pn.hidden=true;A.modo({v:'ent'});go('usuarios')}}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.coach)return;const p=S.profiles&&S.profiles[t.dataset.coach];if(p&&p.pendienteEntrenador){p.pendienteEntrenador=false;touch(p.id);flush()}});

/* ---------- color: todo el apartado de Fisioterapia en azul verdoso (css/v4.css, body.modo-fis) ---------- */
const enFis=()=>!!(typeof GUEST!=='undefined'&&GUEST)||(!!ME&&MODO==='fis'&&!(typeof HOME!=='undefined'&&HOME)&&(isFisRole()||REALROL==='deportista'));
/* v5.06: el logo y el icono de la pestaña también, con icon-fis.svg (mismo dibujo en azul verdoso) */
function logoFis(on){const src=on?'icon-fis.svg':'icon.svg';document.querySelectorAll('.brand-logo').forEach(i=>{if(i.getAttribute('src')!==src)i.setAttribute('src',src)});
  const f=document.querySelector('link[rel="icon"]');if(f&&f.getAttribute('href')!==src)f.setAttribute('href',src)}
{const _r=render;render=function(){_r();try{const on=enFis();document.body.classList.toggle('modo-fis',on);logoFis(on)}catch(e){}
  document.querySelectorAll('#main .tile b').forEach(b=>{b.classList.toggle('largo',b.textContent.trim().length>12)})}}
