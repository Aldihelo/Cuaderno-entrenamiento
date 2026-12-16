"use strict";
/* ============ ASCENDR · módulo 37 (v4.01): modalidad de fisioterapia ============
   Roles: fisioterapeuta (solo fisioterapia, sus pacientes), readaptador (entrenamiento + fisioterapia, con un conmutador),
   admin (todo). Tabla pacientes (migración 20261216_14): {id, nombre, email, user_id, fisio_id, deportista_id, datos, notif,
   consentimiento, archivado}. pa.datos:
     anam  {secs:[{id,t,txt}], lesionId, lado}
     val   {on:{rom,orto,func,dan,dina,ej}, rom:[{id,fecha,art,mov,tipo,lado,grados,notas}], orto:[{id,fecha,testId,lado,res,notas}],
            func:[{id,fecha,testId,lado,valor,notas}], dan:[{id,fecha,musc,lado,grado}], dina:[{id,fecha,art,pos,mov,lado,fuerza,unidad}],
            ej:[{id,fecha,nombre,info}]}
     diag  {txt, fecha}
     cal   {fecha: {obj:[{id,txt,ok}], pas:[{id,txt}], act:[planId], estado, eva}}
     planes [{id,nombre,fecha,notas,compartido,ejercicios:[{id,nombre,series,reps,carga,tiempo,descanso,notas}]}]
   Ejecuciones del paciente: tabla fisio_ejecuciones {paciente_id, plan_id, fecha, datos:{ej:[{id,hecho,series,reps}], eva, nota}, via, visto}.
   Enlace de invitado: ?p=<token> (fisio_compartidos), sin registrarse; RPC plan_invitado y plan_invitado_guardar. */

let REALROL=null,MODO='ent',PACS=null,FEJE=[],FIS={pac:null,tab:'resumen',sub:'cal',day:null,month:null},FTOP='pacientes',GUEST=null,FSAVE={t:null,ids:new Set()};
const FTABS=[['resumen','Resumen'],['anam','Anamnesis'],['val','Valoración'],['diag','Diagnóstico'],['obj','Objetivos y tratamiento'],['evo','Evolución']];
const ANAM_DEF=['Motivo de consulta','Historia actual (inicio, mecanismo, evolución)','Localización y tipo de dolor','Intensidad del dolor (EVA) e irritabilidad','Factores que agravan y que alivian','Comportamiento en 24 horas','Antecedentes médicos y quirúrgicos','Medicación','Pruebas complementarias','Banderas rojas','Banderas amarillas','Actividad laboral y deportiva','Objetivos del paciente'];
const VBLK=[['rom','ROM (rango de movimiento)'],['orto','Test ortopédicos'],['func','Test funcionales'],['dan','Escala de Daniels'],['dina','Dinamometría'],['ej','Ejercicio']];
const isFisRole=()=>['fisioterapeuta','readaptador','admin'].includes(REALROL);
const fisOnly=()=>REALROL==='fisioterapeuta';
const canSwitch=()=>REALROL==='readaptador'||REALROL==='admin';
const pacById=id=>(PACS||[]).find(p=>p.id===id)||null;
const PA=()=>pacById(FIS.pac);
const PD=pa=>{pa.datos=pa.datos||{};const d=pa.datos;d.anam=d.anam||{secs:ANAM_DEF.map(t=>({id:uid(),t,txt:''})),lesionId:'',lado:''};d.val=d.val||{};d.val.on=d.val.on||{rom:true,orto:true,func:true,dan:true,dina:true,ej:true};
  VBLK.forEach(([k])=>{d.val[k]=d.val[k]||[]});d.diag=d.diag||{txt:'',fecha:''};d.cal=d.cal||{};d.planes=d.planes||[];return d};
try{MODO=localStorage.getItem('ascendr.modo')==='fis'?'fis':'ent'}catch(e){}

/* ---------- carga y guardado ---------- */
async function loadPacs(){if(!sb||!ME)return;try{const {data,error}=await sb.from('pacientes').select('*').order('nombre');if(error)throw error;PACS=data||[];PACS.forEach(PD)}catch(e){console.warn('pacientes',e&&e.message);PACS=[]}
  try{const {data,error}=await sb.from('fisio_ejecuciones').select('*').order('creado',{ascending:false}).range(0,499);if(!error)FEJE=data||[]}catch(e){}}
function fSave(pa,now){if(!pa)return;FSAVE.ids.add(pa.id);clearTimeout(FSAVE.t);setSt('Guardando…');FSAVE.t=setTimeout(fFlush,now?0:700)}
async function fFlush(){const ids=[...FSAVE.ids];FSAVE.ids.clear();let ok=true;for(const id of ids){const pa=pacById(id);if(!pa)continue;
  const {error}=await sb.from('pacientes').update({nombre:pa.nombre,email:pa.email||null,datos:pa.datos,notif:pa.notif||'sesion',deportista_id:pa.deportista_id||null,actualizado:new Date().toISOString()}).eq('id',id);if(error){ok=false;console.error(error)}}
  setSt(ok?'Guardado':'Error al guardar');if(!ok)toast('No se pudo guardar la ficha del paciente')}
window.addEventListener('beforeunload',e=>{if(FSAVE.ids.size){fFlush();e.preventDefault();e.returnValue=''}});
{const _al=afterLogin;afterLogin=async function(user){REALROL=null;PACS=null;FEJE=[];
  try{const {data}=await sb.from('usuarios').select('rol').eq('id',user.id).maybeSingle();REALROL=data?data.rol:'deportista'}catch(e){REALROL='deportista'}
  await _al(user);
  if(REALROL==='readaptador'){ROLE='admin';COACH=true;try{await loadRepo()}catch(e){}if(typeof runAutoMicro==='function'&&runAutoMicro())flush()}
  if(REALROL==='fisioterapeuta'){ROLE='fisio';MODO='fis'}
  await loadPacs();
  if(REALROL==='deportista'){const mine=(PACS||[]).filter(p=>p.user_id===ME.id);if(mine.length&&!Object.keys(S.profiles||{}).length)MODO='fis';else if(!mine.length)MODO='ent'}
  if(!isFisRole()&&REALROL!=='deportista')MODO='ent';
  render()}}
{const _lo=A.logout;A.logout=async(...a)=>{REALROL=null;PACS=null;FIS.pac=null;return _lo(...a)}}
{const _rf=A.refresh;A.refresh=async(...a)=>{if(_rf)await _rf(...a);if(ME){await loadPacs();render()}}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ME&&isFisRole()&&!FSAVE.ids.size)loadPacs().then(()=>{if(MODO==='fis')render()})});
A.modo=d=>{MODO=d.v==='fis'?'fis':'ent';try{localStorage.setItem('ascendr.modo',MODO)}catch(e){}if(MODO==='ent'&&REALROL!=='deportista')go(P?'inicio':'general');else render()};

/* ---------- navegación ---------- */
A.fTop=d=>{FTOP=d.v;FIS.pac=null;render();window.scrollTo(0,0)};
A.fOpen=d=>{FIS.pac=d.id;FIS.tab=d.v||'resumen';FTOP='pacientes';render();window.scrollTo(0,0)};
A.fTab=d=>{FIS.tab=d.v;render();window.scrollTo(0,0)};
function fisNav(){const pa=PA();const sw=canSwitch()||(REALROL==='deportista'&&Object.keys(S.profiles||{}).length&&(PACS||[]).some(p=>p.user_id===ME.id))?
    `<span class="modosw"><button class="${MODO==='ent'?'on':''}" data-a="modo" data-v="ent">Entrenamiento</button><button class="${MODO==='fis'?'on':''}" data-a="modo" data-v="fis">Fisioterapia</button></span>`:'';
  if(REALROL==='deportista')return sw;
  if(pa)return sw+`<a href="#" class="athback" data-a="fTop" data-v="pacientes">← Mis pacientes</a><span class="athname">${esc(pa.nombre)}</span>`+FTABS.map(([k,l])=>`<a href="#" class="${FIS.tab===k?'on':''}" data-a="fTab" data-v="${k}">${l}</a>`).join('');
  return sw+[['pacientes','Mis pacientes'],['repo','Repositorio']].map(([k,l])=>`<a href="#" class="${FTOP===k?'on':''}" data-a="fTop" data-v="${k}">${l}</a>`).join('')}
document.addEventListener('click',e=>{const a=e.target.closest('#tabs a[data-a]');if(a)e.preventDefault()},true);
{const _r=render;render=function(){
  if(GUEST){guestRender();return}
  _r();if(!ME)return;
  const tabs=$('#tabs');
  if(MODO!=='fis'||!(isFisRole()||REALROL==='deportista')){if(tabs&&(canSwitch()||(REALROL==='deportista'&&(PACS||[]).some(p=>p.user_id===ME.id)&&Object.keys(S.profiles||{}).length))&&!tabs.querySelector('.modosw'))tabs.insertAdjacentHTML('afterbegin',fisNav().match(/<span class="modosw">[\s\S]*?<\/span>/)[0]);return}
  ['#profSel','#viewBtn'].forEach(q=>{const x=$(q);if(x)x.style.display='none'});
  if(tabs)tabs.innerHTML=fisNav();const m=$('#main');if(!m)return;AFTER.length=0;
  m.innerHTML=REALROL==='deportista'?patientView():PACS===null?'<h1>Fisioterapia</h1><p class="muted">Cargando…</p>':FTOP==='repo'&&!PA()?fisRepo():PA()?fisPatient():fisList();
  AFTER.forEach(f=>{try{f()}catch(err){console.error(err)}});if(typeof mvButtons==='function')mvButtons(m);if(typeof foldSections==='function')foldSections(m)}}

/* ---------- Mis pacientes ---------- */
const lastCal=pa=>Object.keys(PD(pa).cal).filter(d=>d<=fd(today())&&((pa.datos.cal[d].pas||[]).length||(pa.datos.cal[d].act||[]).length)).sort().at(-1)||null;
const ejeOf=pid=>FEJE.filter(e=>e.paciente_id===pid);
function fisList(){const L=(PACS||[]).filter(p=>!p.archivado&&p.user_id!==ME.id||REALROL==='admin'&&!p.archivado);const q=nk(FIS.q||'');const V=L.filter(p=>!q||nk(p.nombre+' '+(p.email||'')).includes(q));
  const rows=V.map(pa=>{const d=PD(pa);const les=d.anam.lesionId?(LESIONES.find(l=>l.id===d.anam.lesionId)||{}).nombre:'';const lc=lastCal(pa);const E=ejeOf(pa.id);const w=E.filter(e=>e.creado>=new Date(Date.now()-7*864e5).toISOString()).length;const nv=E.filter(e=>!e.visto).length;
    const evaL=Object.keys(d.cal).sort().reverse().map(k=>N(d.cal[k].eva)).find(v=>v!=null);
    return `<tr><td><button class="btn sm ghost tlink" data-a="fOpen" data-id="${pa.id}"><b>${esc(pa.nombre)}</b></button>${pa.email?`<div class="small muted">${esc(pa.email)}${pa.user_id?' · con cuenta':''}</div>`:''}</td><td class="small">${esc(les||'—')}${d.diag.txt?`<div class="muted">${esc(d.diag.txt.slice(0,70))}</div>`:''}</td>
     <td class="small">${lc?esc(fmtD(lc)):'—'}</td><td class="n">${evaL!=null?evaL+'/10':'—'}</td><td class="n">${w}${nv?` <span class="tag act">${nv} sin ver</span>`:''}</td><td><button class="btn sm pri" data-a="fOpen" data-id="${pa.id}">Abrir</button></td></tr>`}).join('');
  return `<h1>Mis pacientes</h1><p class="lead">Resumen de tus pacientes de fisioterapia: lesión y diagnóstico, último tratamiento, dolor y sesiones de ejercicios que han completado.</p>
   <div class="sec row" style="align-items:center"><button class="btn pri" data-a="fNew">+ Nuevo paciente</button><input class="inp" id="fQ" type="search" style="width:auto;flex:1 1 220px" placeholder="Buscar paciente" value="${esc(FIS.q||'')}" aria-label="Buscar paciente"></div>
   <div class="sec grid"><div class="tile"><b>${L.length}</b><span>pacientes</span></div><div class="tile"><b>${FEJE.filter(e=>e.creado>=new Date(Date.now()-7*864e5).toISOString()).length}</b><span>sesiones completadas por tus pacientes en 7 días</span></div><div class="tile"><b>${FEJE.filter(e=>!e.visto).length}</b><span>sin revisar</span></div></div>
   <div class="sec scroll"><table class="t"><thead><tr><th>Paciente</th><th>Lesión y diagnóstico</th><th>Último tratamiento</th><th class="n">Dolor (EVA)</th><th class="n">Sesiones 7 días</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="muted" style="padding:16px">Aún no tienes pacientes. Pulsa «+ Nuevo paciente».</td></tr>'}</tbody></table></div>`}
document.addEventListener('input',e=>{if(e.target.id!=='fQ')return;FIS.q=e.target.value;const pos=e.target.selectionStart;render();const n=$('#fQ');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}});
A.fNew=()=>{modal('Nuevo paciente',`<label class="f">Nombre y apellidos<input class="inp" id="fnN" autocomplete="off"></label><label class="f">Correo (opcional: para que pueda tener cuenta)<input class="inp" id="fnE" type="email" autocomplete="off"></label>
   <label class="row" style="gap:8px;align-items:flex-start;margin-top:8px"><input type="checkbox" class="ck" id="fnC"><span class="small">El paciente ha dado su <b>consentimiento informado</b> para el tratamiento de fisioterapia y de sus datos de salud.</span></label><p class="small" id="fnX" style="margin:0;color:var(--bad)"></p>`,
  [{l:'Cancelar'},{l:'Crear paciente',pri:true,f:box=>{const n=box.querySelector('#fnN').value.trim(),em=box.querySelector('#fnE').value.trim().toLowerCase();const x=box.querySelector('#fnX');
    if(!n){x.textContent='Pon el nombre.';return false}if(!box.querySelector('#fnC').checked){x.textContent='Hace falta el consentimiento del paciente.';return false}
    if(em&&(PACS||[]).some(p=>(p.email||'').toLowerCase()===em)){x.textContent='Ya hay un paciente con ese correo.';return false}
    (async()=>{const row={id:newPid(),nombre:n,email:em||null,fisio_id:ME.id,datos:{},consentimiento:new Date().toISOString()};PD(row);const {error}=await sb.from('pacientes').insert(row);
      if(error){modal('No se pudo crear',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}await loadPacs();FIS.pac=row.id;FIS.tab='anam';render()})();return true}}])};

/* ---------- ficha del paciente ---------- */
function fisPatient(){const pa=PA();const d=PD(pa);const t=FIS.tab;
  const head=`<h1>${esc(pa.nombre)}</h1>`;
  if(t==='anam')return head+anamView(pa,d);if(t==='val')return head+valView(pa,d);if(t==='diag')return head+diagView(pa,d);if(t==='obj')return head+objView(pa,d);if(t==='evo')return head+evoView(pa,d);return head+resView(pa,d)}
/* edición genérica: data-fp="ruta" sobre pa.datos (o «@campo» sobre la fila) */
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.fp==null)return;const pa=GUEST?null:PA();if(!pa)return;let v=t.type==='checkbox'?t.checked:t.value;if(t.dataset.t==='n')v=N(String(v).replace(',','.'));
  const k=t.dataset.fp;if(k.startsWith('@'))pa[k.slice(1)]=v;else setP(PD(pa),k,v);fSave(pa);if(t.dataset.r==='1')render()});
const fIn=(path,v,ph,w)=>`<input class="ti" data-fp="${path}" value="${esc(v??'')}" placeholder="${esc(ph||'')}" style="${w?'min-width:'+w:''}">`;
const fNum=(path,v,ph,w)=>`<input class="ti nr" inputmode="decimal" data-t="n" data-fp="${path}" value="${esc(v??'')}" placeholder="${esc(ph||'')}" style="width:${w||'5em'}">`;
const fDate=(path,v)=>`<input class="ti" type="date" data-fp="${path}" value="${esc(v||'')}" style="width:auto">`;
const fSel=(path,v,opts,r)=>`<select class="inp" style="width:auto" data-fp="${path}" ${r?'data-r="1"':''}>${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(v??'')===String(k)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const LADO=[['','—'],['izq','Izq.'],['der','Der.'],['bil','Bilateral']];
A.fDel=d=>{const pa=PA();if(!pa)return;const parts=d.p.split('.');const i=+parts.pop();const arr=getP(PD(pa),parts.join('.'));if(Array.isArray(arr)){arr.splice(i,1);fSave(pa);render()}};

/* Resumen */
function resView(pa,d){const les=d.anam.lesionId?LESIONES.find(l=>l.id===d.anam.lesionId):null;const td=fd(today());
  const prox=Object.keys(d.cal).filter(k=>k>=td).sort().slice(0,3);const E=ejeOf(pa.id);const lastV=VBLK.map(([k,l])=>{const a=d.val[k]||[];const f=a.map(x=>x.fecha).filter(Boolean).sort().at(-1);return f?[l,f]:null}).filter(Boolean);
  const evas=Object.keys(d.cal).sort().map(k=>[k,N(d.cal[k].eva)]).filter(x=>x[1]!=null);if(evas.length>1)AFTER.push(()=>{const el=$('#fEvaR');if(el)lineChart(el,[{name:'Dolor (EVA)',unit:'/10',color:'var(--red)',pts:evas.map(([k,v])=>[+pd(k),v])}])});
  return `<div class="sec grid"><div class="tile"><b>${esc(les?les.nombre:'—')}</b><span>lesión${d.anam.lado?' · '+esc((LADO.find(x=>x[0]===d.anam.lado)||[])[1]||''):''}</span></div><div class="tile"><b>${evas.length?evas.at(-1)[1]+'/10':'—'}</b><span>último dolor (EVA)</span></div><div class="tile"><b>${E.length}</b><span>sesiones completadas por el paciente</span></div><div class="tile"><b>${d.planes.filter(p=>p.compartido).length}/${d.planes.length}</b><span>sesiones de ejercicios compartidas</span></div></div>
   <div class="sec card"><h3>Datos del paciente</h3><div class="row" style="margin-top:8px;align-items:end"><label class="f" style="flex:1 1 220px">Nombre${fIn('@nombre',pa.nombre)}</label><label class="f" style="flex:1 1 220px">Correo (para su cuenta)${fIn('@email',pa.email||'','correo@ejemplo.com')}</label>
    <label class="f">Avisarme cuando…${fSel('@notif',pa.notif||'sesion',[['sesion','complete cada sesión'],['todas','complete todas las sesiones'],['no','no avisar']])}</label></div>
    <p class="small muted" style="margin:6px 0 0">${pa.user_id?'Tiene cuenta enlazada: ve sus ejercicios en la app.':'Sin cuenta. Si se registra con este correo, verá sus ejercicios al entrar.'}${pa.consentimiento?` Consentimiento del ${esc(fmtD(fd(new Date(pa.consentimiento))))}.`:''}</p></div>
   <div class="sec card"><h3>Diagnóstico</h3><p style="white-space:pre-wrap;margin:6px 0 0">${esc(d.diag.txt||'Sin diagnóstico todavía.')}</p></div>
   <div class="sec card"><h3>Próximos días</h3>${prox.length?`<ul class="small" style="margin:6px 0 0;padding-left:18px">${prox.map(k=>{const c=d.cal[k];return `<li><b>${esc(fmtD(k))}</b>: ${[(c.obj||[]).length?(c.obj.length+' objetivo'+(c.obj.length>1?'s':'')):'',(c.pas||[]).length?'tratamiento pasivo':'',(c.act||[]).length?'terapia activa':''].filter(Boolean).join(' · ')||'—'}</li>`}).join('')}</ul>`:'<p class="small muted" style="margin:6px 0 0">Nada programado en el calendario.</p>'}</div>
   <div class="sec card"><h3>Últimas valoraciones</h3>${lastV.length?`<p class="small" style="margin:6px 0 0">${lastV.map(([l,f])=>`${esc(l)}: ${esc(fmtD(f))}`).join(' · ')}</p>`:'<p class="small muted" style="margin:6px 0 0">Sin valoraciones.</p>'}${evas.length>1?'<div class="fig" style="min-height:180px;margin-top:8px"><svg id="fEvaR"></svg></div>':''}</div>`}

/* Anamnesis */
A.fAnamAdd=()=>{const pa=PA();PD(pa).anam.secs.push({id:uid(),t:'Nuevo apartado',txt:''});fSave(pa);render()};
A.fAnamRe=()=>{const pa=PA();const d=PD(pa);const have=new Set(d.anam.secs.map(s=>s.t));ANAM_DEF.forEach(t=>{if(!have.has(t))d.anam.secs.push({id:uid(),t,txt:''})});fSave(pa);render()};
function anamView(pa,d){const les=d.anam.lesionId?LESIONES.find(l=>l.id===d.anam.lesionId):null;const rec=les&&typeof recTests==='function'?recTests(les.id):[];
  return `<div class="sec card"><h3>Lesión</h3><div class="row" style="margin-top:8px;align-items:end"><label class="f" style="flex:1 1 260px">Lesión del repositorio${fSel('anam.lesionId',d.anam.lesionId,[['','— Ninguna —'],...LESIONES.map(l=>[l.id,l.nombre])],true)}</label><label class="f">Lado${fSel('anam.lado',d.anam.lado,LADO)}</label></div>
    ${rec.length?`<div class="lrec"><b>Test recomendados</b><p class="small" style="margin:2px 0 4px">Se recomienda realizar estos test (los tienes en Valoración).</p><div class="small">${rec.map(t=>esc(t.nombre)).join(' · ')}</div></div>`:''}</div>
   <div class="sec card"><div class="row sp"><h3>Anamnesis</h3><span class="row"><button class="btn sm" data-a="fAnamAdd">+ Apartado</button><button class="btn sm ghost" data-a="fAnamRe">Recuperar apartados habituales</button></span></div>
    ${d.anam.secs.map((s,i)=>`<div class="anams"><div class="row" style="align-items:center"><input class="ti" style="font-weight:700;flex:1" data-fp="anam.secs.${i}.t" value="${esc(s.t)}" aria-label="Título del apartado"><button class="btn sm mv" data-a="fAnamMv" data-i="${i}" data-v="-1" aria-label="Subir apartado">↑</button><button class="btn sm mv" data-a="fAnamMv" data-i="${i}" data-v="1" aria-label="Bajar apartado">↓</button><button class="btn sm ghost" data-a="fDel" data-p="anam.secs.${i}" aria-label="Quitar apartado">✕</button></div>
     <textarea class="inp" data-fp="anam.secs.${i}.txt" rows="2" style="margin-top:4px">${esc(s.txt||'')}</textarea></div>`).join('')||'<p class="small muted">Sin apartados.</p>'}</div>`}
A.fAnamMv=d=>{const pa=PA();const a=PD(pa).anam.secs;const i=+d.i,j=i+(+d.v);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];fSave(pa);render()};

/* Valoración: bloques habilitables y mediciones con fecha */
A.fValAdd=d=>{const pa=PA();const v=PD(pa).val;const r={id:uid(),fecha:fd(today())};if(d.v==='rom')Object.assign(r,{art:'',mov:'',tipo:'activa',lado:'',grados:null,notas:''});if(d.v==='orto')Object.assign(r,{testId:'',lado:'',res:'',notas:''});if(d.v==='func')Object.assign(r,{testId:'',lado:'',valor:null,notas:''});
  if(d.v==='dan')Object.assign(r,{musc:'',lado:'',grado:''});if(d.v==='dina')Object.assign(r,{art:'',pos:'',mov:'',lado:'',fuerza:null,unidad:'kg'});if(d.v==='ej')Object.assign(r,{nombre:'',info:''});
  if(d.copy){const src=(v[d.v]||[]).find(x=>x.id===d.copy);if(src)Object.assign(r,JSON.parse(JSON.stringify(src)),{id:uid(),fecha:fd(today())});if('grados' in r)r.grados=null;if('valor' in r)r.valor=null;if('fuerza' in r)r.fuerza=null;if('res' in r)r.res='';if('grado' in r)r.grado=''}
  v[d.v].push(r);fSave(pa);render()};
function valTable(k,rows,cols,head){const base=`val.${k}`;return `<div class="scroll"><table class="t"><thead><tr><th>Fecha</th>${head}<th></th></tr></thead><tbody>${rows.map(({r,i})=>`<tr><td>${fDate(`${base}.${i}.fecha`,r.fecha)}</td>${cols(r,`${base}.${i}`)}<td style="white-space:nowrap"><button class="btn sm ghost" data-a="fValAdd" data-v="${k}" data-copy="${r.id}" title="Repetir esta medición hoy">Repetir</button><button class="btn sm ghost" data-a="fDel" data-p="${base}.${i}" aria-label="Quitar">✕</button></td></tr>`).join('')||`<tr><td colspan="9" class="muted small" style="padding:8px">Sin mediciones.</td></tr>`}</tbody></table></div>`}
function valView(pa,d){const v=d.val;const on=v.on;const tests=tipo=>TESTS.filter(t=>!tipo||(t.tipo||'')===tipo||(!t.tipo));const srt=k=>(v[k]||[]).map((r,i)=>({r,i})).sort((a,b)=>String(b.r.fecha||'').localeCompare(String(a.r.fecha||'')));
  const tsel=(p,val,tipo)=>`<select class="inp" style="width:auto;max-width:16em" data-fp="${p}" data-r="1"><option value="">— Test —</option>${tests(tipo).map(t=>`<option value="${t.id}" ${t.id===val?'selected':''}>${esc(t.nombre)}</option>`).join('')}</select>`;
  const les=d.anam.lesionId;const rec=les&&typeof recTests==='function'?new Set(recTests(les).map(t=>t.id)):new Set();
  const blocks={
    rom:()=>valTable('rom',srt('rom'),(r,b)=>`<td>${fIn(b+'.art',r.art,'Rodilla','7em')}</td><td>${fIn(b+'.mov',r.mov,'Flexión','7em')}</td><td>${fSel(b+'.tipo',r.tipo,[['activa','Activa'],['pasiva','Pasiva']])}</td><td>${fSel(b+'.lado',r.lado,LADO)}</td><td>${fNum(b+'.grados',r.grados,'°')}</td><td>${fIn(b+'.notas',r.notas,'','8em')}</td>`,'<th>Articulación</th><th>Movimiento</th><th>Movilidad</th><th>Lado</th><th>Grados</th><th>Indicaciones</th>'),
    orto:()=>valTable('orto',srt('orto'),(r,b)=>{const t=testById(r.testId);return `<td>${tsel(b+'.testId',r.testId,'ortopedico')}${t&&t.positivo?`<div class="hint">Positivo si: ${esc(t.positivo.slice(0,90))}</div>`:''}</td><td>${fSel(b+'.lado',r.lado,LADO)}</td><td>${t&&t.resultado==='num'?fNum(b+'.res',r.res,t.unidad||''):fSel(b+'.res',r.res,[['','—'],['pos','Positivo'],['neg','Negativo']])}</td><td>${fIn(b+'.notas',r.notas,'','10em')}</td>`},'<th>Test</th><th>Lado</th><th>Resultado</th><th>Hallazgos</th>'),
    func:()=>valTable('func',srt('func'),(r,b)=>{const t=testById(r.testId);return `<td>${tsel(b+'.testId',r.testId,'funcional')}</td><td>${fSel(b+'.lado',r.lado,LADO)}</td><td>${t&&t.resultado==='posneg'?fSel(b+'.valor',r.valor,[['','—'],['pos','Positivo'],['neg','Negativo']]):fNum(b+'.valor',r.valor,t?t.unidad||'':'')} <span class="small muted">${esc(t&&t.resultado!=='posneg'?t.unidad||'':'')}</span></td><td>${fIn(b+'.notas',r.notas,'','10em')}</td>`},'<th>Test</th><th>Lado</th><th>Resultado</th><th>Notas</th>'),
    dan:()=>valTable('dan',srt('dan'),(r,b)=>`<td>${fIn(b+'.musc',r.musc,'Glúteo medio / abducción de cadera','14em')}</td><td>${fSel(b+'.lado',r.lado,LADO)}</td><td>${fSel(b+'.grado',r.grado,[['','—'],['0','0 · sin contracción'],['1','1 · contracción sin movimiento'],['2','2 · movimiento sin gravedad'],['3','3 · contra la gravedad'],['4','4 · contra resistencia moderada'],['5','5 · normal']])}</td>`,'<th>Músculo o movimiento</th><th>Lado</th><th>Grado (0–5)</th>'),
    dina:()=>valTable('dina',srt('dina'),(r,b)=>`<td>${fIn(b+'.art',r.art,'Cadera','7em')}</td><td>${fIn(b+'.pos',r.pos,'Decúbito supino, 0°','9em')}</td><td>${fIn(b+'.mov',r.mov,'Abducción','7em')}</td><td>${fSel(b+'.lado',r.lado,LADO)}</td><td>${fNum(b+'.fuerza',r.fuerza,'')} ${fSel(b+'.unidad',r.unidad,[['kg','kg'],['N','N'],['lb','lb']])}</td>`,'<th>Articulación</th><th>Posición articular</th><th>Movimiento</th><th>Lado</th><th>Fuerza</th>'),
    ej:()=>valTable('ej',srt('ej'),(r,b)=>`<td>${fIn(b+'.nombre',r.nombre,'Sentadilla a una pierna','12em')}</td><td><textarea class="inp" rows="1" data-fp="${b}.info" placeholder="Repeticiones, carga, dolor, calidad del movimiento…">${esc(r.info||'')}</textarea></td>`,'<th>Ejercicio</th><th>Información</th>')};
  return `<div class="sec card"><h3>Bloques de la valoración</h3><p class="small muted" style="margin:4px 0 8px">Habilita solo los que vayas a usar con este paciente. Cada medición lleva su fecha: repítela para ver la evolución.</p><div class="tchk">${VBLK.map(([k,l])=>`<label><input type="checkbox" class="ck" data-fp="val.on.${k}" data-r="1" ${on[k]?'checked':''}> ${l}</label>`).join('')}</div>
    ${rec.size?`<p class="small" style="margin:8px 0 0">Test recomendados para su lesión: ${[...rec].map(id=>esc((testById(id)||{}).nombre||'')).join(' · ')}</p>`:''}</div>
   ${VBLK.filter(([k])=>on[k]).map(([k,l])=>`<div class="sec card"><div class="row sp"><h3>${l}</h3><button class="btn sm" data-a="fValAdd" data-v="${k}">+ Medición</button></div>${blocks[k]()}</div>`).join('')}`}

/* Diagnóstico */
function diagView(pa,d){return `<div class="sec card"><h3>Diagnóstico de fisioterapia</h3><div class="row" style="margin-top:8px"><label class="f">Fecha${fDate('diag.fecha',d.diag.fecha)}</label></div><textarea class="inp" data-fp="diag.txt" rows="6" style="margin-top:8px" placeholder="Diagnóstico, estructuras implicadas, estadio, pronóstico…">${esc(d.diag.txt||'')}</textarea></div>`}

/* Objetivos y tratamiento: calendario, terapia activa y seguimiento */
A.fSub=d=>{FIS.sub=d.v;render()};
A.fDay=d=>{FIS.day=d.v;render()};
A.fMon=d=>{const r=FIS.month?pd(FIS.month):today();const n=+d.v===0?today():new Date(r.getFullYear(),r.getMonth()+(+d.v),1);FIS.month=fd(n);render()};
const calOf=(pa,k)=>{const c=PD(pa).cal;c[k]=c[k]||{obj:[],pas:[],act:[],estado:'',eva:null};['obj','pas','act'].forEach(x=>{c[k][x]=c[k][x]||[]});return c[k]};
A.fObjAdd=d=>{const pa=PA();calOf(pa,d.v).obj.push({id:uid(),txt:'',ok:false});fSave(pa);render()};
A.fPasAdd=d=>{const pa=PA();calOf(pa,d.v).pas.push({id:uid(),txt:''});fSave(pa);render()};
A.fActTog=d=>{const pa=PA();const c=calOf(pa,d.k);const i=c.act.indexOf(d.v);if(i<0)c.act.push(d.v);else c.act.splice(i,1);fSave(pa);render()};
A.fCopyDay=d=>{const pa=PA();const src=calOf(pa,d.k);modal('Copiar el día',`<label class="f">Copiar a la fecha<input class="inp" type="date" id="fcpD" value="${fd(addD(pd(d.k),7))}"></label>`,[{l:'Cancelar'},{l:'Copiar',pri:true,f:box=>{const t=box.querySelector('#fcpD').value;if(!t)return false;const c=calOf(pa,t);
  src.obj.forEach(o=>c.obj.push({id:uid(),txt:o.txt,ok:false}));src.pas.forEach(o=>c.pas.push({id:uid(),txt:o.txt}));src.act.forEach(a=>{if(!c.act.includes(a))c.act.push(a)});FIS.day=t;fSave(pa);render();return true}}])};
function calView(pa,d){const ref=FIS.month?pd(FIS.month):today();const m0=new Date(ref.getFullYear(),ref.getMonth(),1),m1=new Date(ref.getFullYear(),ref.getMonth()+1,0);const st=monday(m0);const td=fd(today());const sel=FIS.day||td;
  let cells='';for(let x=st;x<=m1||x.getDay()!==1;x=addD(x,1)){const k=fd(x);const c=d.cal[k];const inM=x.getMonth()===m0.getMonth();const nO=c?(c.obj||[]).length:0,nOk=c?(c.obj||[]).filter(o=>o.ok).length:0,nP=c?(c.pas||[]).length:0,nA=c?(c.act||[]).length:0;const done=ejeOf(pa.id).some(e=>e.fecha===k);
    cells+=`<button type="button" class="fcd ${inM?'':'out'} ${k===td?'hoy':''} ${k===sel?'sel':''}" data-a="fDay" data-v="${k}" aria-label="${esc(fmtD(k))}"><span class="n">${x.getDate()}</span>${nO?`<i class="o" title="Objetivos">${nOk}/${nO}</i>`:''}${nP?'<i class="p" title="Tratamiento pasivo">P</i>':''}${nA?'<i class="a" title="Terapia activa">A</i>':''}${done?'<i class="d" title="El paciente completó una sesión">✓</i>':''}</button>`;if(x>m1&&x.getDay()===0)break}
  const c=calOf(pa,sel);const k=sel;const cb=`cal.${k}`;
  return `<div class="sec card"><div class="row sp"><h3>Calendario</h3><span class="row"><button class="btn sm" data-a="fMon" data-v="-1" aria-label="Mes anterior">‹</button><b class="cap" style="min-width:9em;text-align:center">${esc(MESES[ref.getMonth()])} ${ref.getFullYear()}</b><button class="btn sm" data-a="fMon" data-v="1" aria-label="Mes siguiente">›</button><button class="btn sm ghost" data-a="fMon" data-v="0">Hoy</button></span></div>
    <div class="fcal">${['L','M','X','J','V','S','D'].map(x=>`<span class="h">${x}</span>`).join('')}${cells}</div>
    <p class="small muted" style="margin:6px 0 0">O = objetivos cumplidos/marcados · P = tratamiento pasivo · A = terapia activa · ✓ = el paciente completó una sesión.</p></div>
   <div class="sec card"><div class="row sp"><h3>${esc(fmtDY(k))}</h3><button class="btn sm ghost" data-a="fCopyDay" data-k="${k}">Copiar el día a otra fecha</button></div>
    <div class="small" style="font-weight:700;margin:10px 0 4px">Objetivos</div>${c.obj.map((o,i)=>`<div class="row" style="align-items:center;flex-wrap:nowrap"><input type="checkbox" class="ck" data-fp="${cb}.obj.${i}.ok" data-r="1" ${o.ok?'checked':''} aria-label="Cumplido"><input class="ti" style="flex:1" data-fp="${cb}.obj.${i}.txt" value="${esc(o.txt)}" placeholder="Flexión de rodilla 110° sin dolor"><button class="btn sm ghost" data-a="fDel" data-p="${cb}.obj.${i}" aria-label="Quitar objetivo">✕</button></div>`).join('')}<button class="btn sm" data-a="fObjAdd" data-v="${k}">+ Objetivo</button>
    <div class="small" style="font-weight:700;margin:14px 0 4px">Tratamiento pasivo</div>${c.pas.map((o,i)=>`<div class="row" style="align-items:center;flex-wrap:nowrap"><input class="ti" style="flex:1" data-fp="${cb}.pas.${i}.txt" value="${esc(o.txt)}" placeholder="Terapia manual, punción seca, electroterapia…"><button class="btn sm ghost" data-a="fDel" data-p="${cb}.pas.${i}" aria-label="Quitar">✕</button></div>`).join('')}<button class="btn sm" data-a="fPasAdd" data-v="${k}">+ Tratamiento pasivo</button>
    <div class="small" style="font-weight:700;margin:14px 0 4px">Tratamiento activo (sesiones de terapia activa de este día)</div>${d.planes.length?`<div class="tchk">${d.planes.map(p=>`<label><input type="checkbox" class="ck" data-a="fActTog" data-k="${k}" data-v="${p.id}" ${c.act.includes(p.id)?'checked':''}> ${esc(p.nombre||'Sesión')}</label>`).join('')}</div>`:'<p class="small muted" style="margin:0">Crea sesiones en «Terapia activa».</p>'}
    <div class="row" style="margin-top:14px;align-items:end"><label class="f">Dolor del día (EVA 0–10)${fNum(cb+'.eva',c.eva,'0–10')}</label><label class="f" style="flex:1 1 260px">Estado del paciente tras el tratamiento<input class="inp" data-fp="${cb}.estado" value="${esc(c.estado||'')}" placeholder="Mejor movilidad, menos dolor al bajar escaleras…"></label></div></div>`}
A.fPlanAdd=()=>{const pa=PA();PD(pa).planes.push({id:uid(),nombre:'Sesión '+(PD(pa).planes.length+1),fecha:'',notas:'',compartido:false,ejercicios:[{id:uid(),nombre:'',series:'',reps:'',carga:'',tiempo:'',descanso:'',notas:''}]});fSave(pa);render()};
A.fEjAdd=d=>{const pa=PA();const p=PD(pa).planes.find(x=>x.id===d.v);if(!p)return;p.ejercicios.push({id:uid(),nombre:'',series:'',reps:'',carga:'',tiempo:'',descanso:'',notas:''});fSave(pa);render()};
A.fPlanDup=d=>{const pa=PA();const P_=PD(pa).planes;const p=P_.find(x=>x.id===d.v);if(!p)return;const c=JSON.parse(JSON.stringify(p));c.id=uid();c.nombre=p.nombre+' (copia)';c.compartido=false;c.ejercicios.forEach(e=>e.id=uid());P_.push(c);fSave(pa);render()};
A.fPlanMv=d=>{const pa=PA();const a=PD(pa).planes;const i=+d.i,j=i+(+d.v);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];fSave(pa);render()};
A.fEjMv=d=>{const pa=PA();const p=PD(pa).planes[+d.p];const a=p.ejercicios;const i=+d.i,j=i+(+d.v);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];fSave(pa);render()};
let FLINK={};
async function linkOf(pa){if(FLINK[pa.id]!==undefined)return FLINK[pa.id];try{const {data}=await sb.from('fisio_compartidos').select('token,revocado').eq('paciente_id',pa.id);const t=(data||[]).find(x=>!x.revocado);FLINK[pa.id]=t?t.token:null}catch(e){FLINK[pa.id]=null}return FLINK[pa.id]}
const linkUrl=t=>location.origin+location.pathname+'?p='+t;
const newToken=()=>{const a=new Uint8Array(24);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
A.fShare=async()=>{const pa=PA();if(!pa)return;await fFlush();let t=await linkOf(pa);if(!t){t=newToken();const {error}=await sb.from('fisio_compartidos').insert({token:t,paciente_id:pa.id});if(error){toast('No se pudo crear el enlace');return}FLINK[pa.id]=t}
  const url=linkUrl(t);modal('Compartir con el paciente',`<p class="small">Con este enlace, ${esc(pa.nombre)} ve las sesiones marcadas como «Compartida» y puede completarlas sin registrarse. No ve su historia clínica.</p><input class="inp" id="fLink" readonly value="${esc(url)}">
   <p class="small muted">Vale hasta que lo revoques. Si el paciente se crea una cuenta con su correo (${esc(pa.email||'añádelo en Resumen')}), también verá sus ejercicios al entrar.</p>`,[{l:'Revocar enlace',f:()=>{fRevoke(pa);return true}},{l:'Copiar enlace',pri:true,f:()=>{try{navigator.clipboard.writeText(url)}catch(e){}toast('Enlace copiado');return true}}]);
  const i=$('#fLink');if(i)i.select()};
async function fRevoke(pa){const {error}=await sb.from('fisio_compartidos').update({revocado:true}).eq('paciente_id',pa.id);if(error){toast('No se pudo revocar');return}FLINK[pa.id]=null;toast('Enlace revocado');render()}
function actView(pa,d){if(FLINK[pa.id]===undefined)linkOf(pa).then(()=>render());const t=FLINK[pa.id];const names=[...new Set((typeof REPO!=='undefined'?REPO:[]).map(r=>r.nombre))];
  return `<div class="sec card"><div class="row sp"><h3>Terapia activa</h3><span class="row"><button class="btn sm pri" data-a="fShare">${t?'Enlace del paciente':'Compartir'}</button><button class="btn sm" data-a="fPlanAdd">+ Sesión</button></span></div>
    <p class="small muted" style="margin:4px 0 0">Pauta las sesiones de ejercicios como en el microciclo. Marca «Compartida» las que debe ver el paciente; con «Compartir» obtienes su enlace (sin registro).${t?' <span class="tag act">Enlace activo</span>':''}</p></div>
   ${d.planes.map((p,pi)=>{const pb=`planes.${pi}`;return `<div class="blk" style="--bc:var(--ok)"><div class="blkhead"><span class="blktitle">${esc(p.nombre||'Sesión')}</span><label class="f" style="flex:1 1 180px">Nombre${fIn(pb+'.nombre',p.nombre)}</label><label class="f">Fecha${fDate(pb+'.fecha',p.fecha)}</label>
     <label class="row" style="gap:6px;font-weight:700;align-self:center"><input type="checkbox" class="ck" data-fp="${pb}.compartido" data-r="1" ${p.compartido?'checked':''}> Compartida</label><span class="row" style="margin-left:auto;align-self:center"><button class="btn sm mv" data-a="fPlanMv" data-i="${pi}" data-v="-1" aria-label="Subir sesión">↑</button><button class="btn sm mv" data-a="fPlanMv" data-i="${pi}" data-v="1" aria-label="Bajar sesión">↓</button><button class="btn sm ghost" data-a="fPlanDup" data-v="${p.id}">Duplicar</button><button class="btn sm ghost" data-a="fDel" data-p="planes.${pi}">Quitar</button></span></div>
     <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Ejercicio</th><th>Series</th><th>Reps</th><th>Carga</th><th>Tiempo</th><th>Descanso</th><th>Indicaciones</th><th></th></tr></thead><tbody>${p.ejercicios.map((e,ei)=>{const eb=`${pb}.ejercicios.${ei}`;const r=typeof repoFind==='function'?repoFind(e.nombre):null;
       return `<tr><td><input class="ti xw" list="fExList" data-fp="${eb}.nombre" value="${esc(e.nombre)}" placeholder="Escribe o elige un ejercicio">${r&&typeof vidBtn==='function'?vidBtn(r):''}</td><td>${fIn(eb+'.series',e.series,'3','3em')}</td><td>${fIn(eb+'.reps',e.reps,'10','4em')}</td><td>${fIn(eb+'.carga',e.carga,'kg','4em')}</td><td>${fIn(eb+'.tiempo',e.tiempo,"30 s",'4em')}</td><td>${fIn(eb+'.descanso',e.descanso,"1'",'4em')}</td><td>${fIn(eb+'.notas',e.notas,'','10em')}</td>
        <td style="white-space:nowrap"><button class="btn sm mv" data-a="fEjMv" data-p="${pi}" data-i="${ei}" data-v="-1" aria-label="Subir">↑</button><button class="btn sm mv" data-a="fEjMv" data-p="${pi}" data-i="${ei}" data-v="1" aria-label="Bajar">↓</button><button class="btn sm ghost" data-a="fDel" data-p="${eb}" aria-label="Quitar ejercicio">✕</button></td></tr>`}).join('')}</tbody></table></div>
     <button class="btn sm" style="margin-top:6px" data-a="fEjAdd" data-v="${p.id}">+ Ejercicio</button><label class="f" style="margin-top:8px">Notas para el paciente${fIn(pb+'.notas',p.notas,'Calienta 5 minutos antes…')}</label></div>`}).join('')||'<div class="empty">Aún no hay sesiones. Pulsa «+ Sesión».</div>'}
   <datalist id="fExList">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`}
A.fSeen=async d=>{const ids=FEJE.filter(e=>e.paciente_id===d.v&&!e.visto).map(e=>e.id);if(!ids.length)return;for(const id of ids){await sb.from('fisio_ejecuciones').update({visto:true}).eq('id',id)}FEJE.forEach(e=>{if(ids.includes(e.id))e.visto=true});if(typeof markRead==='function')markRead(ids.map(i=>'fis:'+i));render()};
function segView(pa,d){const E=ejeOf(pa.id);const nv=E.filter(e=>!e.visto).length;
  return `<div class="sec card"><div class="row sp"><h3>Seguimiento</h3>${nv?`<button class="btn sm pri" data-a="fSeen" data-v="${pa.id}">Marcar ${nv} como revisada${nv>1?'s':''}</button>`:''}</div><p class="small muted" style="margin:4px 0 8px">Sesiones que el paciente ha completado (con su cuenta o con el enlace).</p>
   ${E.length?`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Sesión</th><th>Ejercicios hechos</th><th class="n">Dolor</th><th>Comentario</th><th></th></tr></thead><tbody>${E.map(e=>{const p=d.planes.find(x=>x.id===e.plan_id);const D=e.datos||{};const ej=D.ej||[];const h=ej.filter(x=>x.hecho).length;
     return `<tr class="${e.visto?'':'nuevo'}"><td style="white-space:nowrap">${esc(fmtDY(e.fecha||fd(new Date(e.creado))))}</td><td>${esc(p?p.nombre:'Sesión')}${e.via==='enlace'?' <span class="small muted">(enlace)</span>':''}</td><td class="small">${h}/${ej.length||(p?p.ejercicios.length:0)}${ej.filter(x=>x.hecho&&(x.series||x.reps)).length?`<div class="muted">${ej.filter(x=>x.hecho).map(x=>{const pe=p&&p.ejercicios.find(y=>y.id===x.id);return esc((pe?pe.nombre:'')+(x.series||x.reps?` ${x.series||'?'}×${x.reps||'?'}`:''))}).join(' · ')}</div>`:''}</td><td class="n">${N(D.eva)!=null?N(D.eva)+'/10':'—'}</td><td class="small">${esc(D.nota||'')}</td><td>${e.visto?'':'<span class="tag act">Nueva</span>'}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty small">El paciente aún no ha completado ninguna sesión.</div>'}</div>`}
function objView(pa,d){const sub=FIS.sub||'cal';const nv=ejeOf(pa.id).filter(e=>!e.visto).length;
  return `<div class="sec chips">${[['cal','Calendario'],['act','Terapia activa'],['seg','Seguimiento']].map(([k,l])=>`<button class="chip ${sub===k?'on':''}" data-a="fSub" data-v="${k}">${l}${k==='seg'&&nv?`<small>${nv}</small>`:''}</button>`).join('')}</div>${sub==='act'?actView(pa,d):sub==='seg'?segView(pa,d):calView(pa,d)}`}

/* Evolución: comparación de valoraciones y estado del paciente con cada tratamiento */
function evoView(pa,d){const v=d.val;const lad=x=>x?' · '+((LADO.find(y=>y[0]===x)||[])[1]||''):'';const groups=[];
  const add=(k,lab,key,val,unit)=>{const G={};(v[k]||[]).forEach(r=>{const kk=key(r);const vv=val(r);if(!kk||vv==null||!r.fecha)return;(G[kk]=G[kk]||{lab:lab(r),unit:unit(r),pts:[]}).pts.push([r.fecha,vv])});Object.values(G).forEach(g=>{g.pts.sort((a,b)=>a[0].localeCompare(b[0]));groups.push({blk:k,...g})})};
  if(v.on.rom)add('rom',r=>`ROM ${r.art} · ${r.mov} (${r.tipo})${lad(r.lado)}`,r=>[r.art,r.mov,r.tipo,r.lado].map(nk).join('|'),r=>N(r.grados),()=>'°');
  if(v.on.dina)add('dina',r=>`Dinamometría ${r.art} · ${r.mov}${r.pos?' ('+r.pos+')':''}${lad(r.lado)}`,r=>[r.art,r.mov,r.pos,r.lado].map(nk).join('|'),r=>N(r.fuerza),r=>' '+(r.unidad||''));
  if(v.on.dan)add('dan',r=>`Daniels ${r.musc}${lad(r.lado)}`,r=>[r.musc,r.lado].map(nk).join('|'),r=>N(r.grado),()=>'/5');
  if(v.on.func)add('func',r=>`${(testById(r.testId)||{}).nombre||'Test'}${lad(r.lado)}`,r=>r.testId?[r.testId,r.lado].join('|'):null,r=>N(r.valor),r=>' '+((testById(r.testId)||{}).unidad||''));
  const orto=v.on.orto?(v.orto||[]).filter(r=>r.testId&&r.fecha):[];const oG={};orto.forEach(r=>{const k=r.testId+'|'+r.lado;(oG[k]=oG[k]||[]).push(r)});
  const rows=groups.map((g,i)=>{const f=g.pts[0],l=g.pts.at(-1);const ch=g.pts.length>1&&f[1]?((l[1]-f[1])/Math.abs(f[1])*100):null;if(g.pts.length>1)AFTER.push(()=>{const el=$('#fEv'+i);if(el)lineChart(el,[{name:g.lab,unit:g.unit,color:'var(--gold)',pts:g.pts.map(([k,x])=>[+pd(k),x])}])});
    return `<div class="card"><div class="row sp"><b>${esc(g.lab)}</b><span class="small">${esc(fmtD(f[0]))}: <b>${f[1]}${esc(g.unit)}</b>${g.pts.length>1?` → ${esc(fmtD(l[0]))}: <b>${l[1]}${esc(g.unit)}</b>${ch!=null?` <span style="color:${ch>=0?'var(--ok)':'var(--bad)'}">(${ch>=0?'+':''}${r1(ch)} %)</span>`:''}`:''}</span></div>${g.pts.length>1?`<div class="fig" style="min-height:140px"><svg id="fEv${i}"></svg></div>`:''}</div>`}).join('');
  const orows=Object.values(oG).map(a=>{a.sort((x,y)=>x.fecha.localeCompare(y.fecha));const t=testById(a[0].testId);const fm=r=>r.res==='pos'?'Positivo':r.res==='neg'?'Negativo':(r.res||'—');return `<tr><td>${esc(t?t.nombre:'Test')}${esc(lad(a[0].lado))}</td><td class="small">${a.map(r=>`${esc(fmtD(r.fecha))}: <b>${esc(fm(r))}</b>`).join(' → ')}</td></tr>`}).join('');
  const days=Object.keys(d.cal).filter(k=>{const c=d.cal[k];return (c.pas||[]).length||(c.act||[]).length||c.estado||N(c.eva)!=null}).sort().reverse();
  const evas=Object.keys(d.cal).sort().map(k=>[k,N(d.cal[k].eva)]).filter(x=>x[1]!=null);if(evas.length>1)AFTER.push(()=>{const el=$('#fEvaE');if(el)lineChart(el,[{name:'Dolor (EVA)',unit:'/10',color:'var(--red)',pts:evas.map(([k,x])=>[+pd(k),x])}])});
  return `<div class="sec card"><h3>Comparación de las valoraciones</h3><p class="small muted" style="margin:4px 0 8px">Primera y última medición de cada prueba (mismo movimiento, posición y lado) y su cambio.</p><div style="display:grid;gap:8px">${rows||'<div class="empty small">Repite alguna medición en Valoración para comparar.</div>'}</div>
    ${orows?`<div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Test ortopédico</th><th>Resultados</th></tr></thead><tbody>${orows}</tbody></table></div>`:''}</div>
   <div class="sec card"><h3>Estado del paciente con cada tratamiento</h3>${evas.length>1?'<div class="fig" style="min-height:180px"><svg id="fEvaE"></svg></div>':''}
    ${days.length?`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Tratamiento</th><th class="n">Dolor</th><th>Estado del paciente</th></tr></thead><tbody>${days.map(k=>{const c=d.cal[k];return `<tr><td style="white-space:nowrap"><button class="btn sm ghost tlink" data-a="fGoDay" data-v="${k}">${esc(fmtDY(k))}</button></td><td class="small">${[...(c.pas||[]).map(x=>x.txt).filter(Boolean),...(c.act||[]).map(id=>(d.planes.find(p=>p.id===id)||{}).nombre).filter(Boolean).map(n=>'Terapia activa: '+n)].map(esc).join(' · ')||'—'}</td><td class="n">${N(c.eva)!=null?N(c.eva)+'/10':'—'}</td><td class="small">${esc(c.estado||'')}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty small">Anota el estado del paciente en el día del calendario (Objetivos y tratamiento).</div>'}</div>`}
A.fGoDay=d=>{FIS.tab='obj';FIS.sub='cal';FIS.day=d.v;FIS.month=d.v;render()};

/* ---------- repositorio para el fisioterapeuta (lectura; puede añadir test) ---------- */
let FREPO='tests';A.fRepo=d=>{FREPO=d.v;render()};
function fisRepo(){const chips=`<div class="sec chips"><button class="chip ${FREPO==='tests'?'on':''}" data-a="fRepo" data-v="tests">Tests<small>${TESTS.length}</small></button><button class="chip ${FREPO==='les'?'on':''}" data-a="fRepo" data-v="les">Lesiones<small>${LESIONES.length}</small></button></div>`;
  if(FREPO==='les')return lesView(chips,false);let h=testsView(chips,false);return h.replace('<div class="sec row" style="align-items:center">','<div class="sec row" style="align-items:center"><button class="btn pri" data-a="testEdit">+ Nuevo test</button>')}
{const _g=A.tGo;A.tGo=d=>{if(MODO==='fis'&&!P){FREPO='tests';TOPEN.add(d.id);render();return}return _g(d)}}
{const _g=A.lGo;A.lGo=d=>{if(MODO==='fis'&&!P){FREPO='les';LOPEN.add(d.id);render();return}return _g(d)}}

/* ---------- paciente: «Mis ejercicios» (con cuenta o con el enlace de invitado) ---------- */
let PDRAFT={};
function sessForm(planes,hechas,guest){const td=fd(today());
  return planes.map(p=>{const dr=PDRAFT[p.id]=PDRAFT[p.id]||{ej:(p.ejercicios||[]).map(e=>({id:e.id,hecho:false,series:'',reps:''})),eva:null,nota:''};const done=hechas.filter(h=>h.plan_id===p.id);const hoy=done.some(h=>(h.fecha||'')===td);
    return `<div class="blk" style="--bc:${hoy?'var(--ok)':'var(--gold)'}"><div class="blkhead"><span class="blktitle">${esc(p.nombre||'Sesión')}</span>${p.fecha?`<span class="small muted">${esc(fmtD(p.fecha))}</span>`:''}<span class="small muted" style="margin-left:auto">${done.length?`Completada ${done.length} ${done.length>1?'veces':'vez'}${hoy?' (hoy)':''}`:'Aún no completada'}</span></div>
     ${p.notas?`<p class="small" style="margin:6px 0">${esc(p.notas)}</p>`:''}
     <div class="scroll"><table class="t"><thead><tr><th>Hecho</th><th>Ejercicio</th><th>Pauta</th><th>Series hechas</th><th>Reps</th></tr></thead><tbody>${(p.ejercicios||[]).map((e,i)=>{const x=dr.ej[i]||(dr.ej[i]={id:e.id,hecho:false,series:'',reps:''});const r=!guest&&typeof repoFind==='function'?repoFind(e.nombre):null;
       return `<tr><td class="c"><input type="checkbox" class="ck" data-pe="${p.id}|${i}|hecho" ${x.hecho?'checked':''} aria-label="Hecho"></td><td><b>${esc(e.nombre||'')}</b>${r&&typeof vidBtn==='function'?vidBtn(r):''}</td><td class="small">${esc([e.series&&e.reps?`${e.series} × ${e.reps}`:e.series?e.series+' series':e.reps?e.reps+' reps':'',e.carga,e.tiempo,e.descanso?'desc. '+e.descanso:'',e.notas].filter(Boolean).join(' · '))}</td>
        <td><input class="ti nr" style="width:4em" inputmode="numeric" data-pe="${p.id}|${i}|series" value="${esc(x.series)}" aria-label="Series hechas"></td><td><input class="ti nr" style="width:4em" data-pe="${p.id}|${i}|reps" value="${esc(x.reps)}" aria-label="Repeticiones"></td></tr>`}).join('')}</tbody></table></div>
     <div class="row" style="margin-top:8px;align-items:end"><label class="f">Dolor al terminar (0–10)<input class="ti nr" style="width:5em" inputmode="numeric" data-pe="${p.id}|eva" value="${esc(dr.eva??'')}"></label><label class="f" style="flex:1 1 240px">Comentario para tu fisioterapeuta<input class="inp" data-pe="${p.id}|nota" value="${esc(dr.nota||'')}"></label><button class="btn pri" data-a="pDone" data-v="${p.id}">Completar sesión</button></div></div>`}).join('')||'<div class="empty">Tu fisioterapeuta aún no te ha compartido ninguna sesión.</div>'}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.pe)return;const [pid,a,b]=t.dataset.pe.split('|');const dr=PDRAFT[pid];if(!dr)return;
  if(a==='eva'){dr.eva=N(t.value);return}if(a==='nota'){dr.nota=t.value;return}const x=dr.ej[+a];if(!x)return;if(b==='hecho')x.hecho=t.checked;else x[b]=t.value});
A.pDone=async d=>{const dr=PDRAFT[d.v];if(!dr)return;if(!dr.ej.some(x=>x.hecho)){toast('Marca al menos un ejercicio hecho');return}const datos={ej:dr.ej,eva:dr.eva,nota:dr.nota||''};
  if(GUEST){const {error}=await sb.rpc('plan_invitado_guardar',{p_token:GUEST.token,p_plan:d.v,p_datos:datos});if(error){toast(error.message||'No se pudo guardar');return}delete PDRAFT[d.v];await guestLoad();toast('¡Sesión completada! Tu fisioterapeuta lo verá.');return}
  const pa=(PACS||[]).find(p=>p.user_id===ME.id&&(PD(p).planes||[]).some(x=>x.id===d.v));if(!pa)return;
  const {error}=await sb.from('fisio_ejecuciones').insert({id:newPid(),paciente_id:pa.id,plan_id:d.v,fecha:fd(today()),datos,via:'cuenta'});if(error){toast('No se pudo guardar');return}
  delete PDRAFT[d.v];await loadPacs();toast('¡Sesión completada! Tu fisioterapeuta lo verá.');render()};
function patientView(){const mine=(PACS||[]).filter(p=>p.user_id===ME.id);const planes=mine.flatMap(p=>PD(p).planes.filter(x=>x.compartido));const hechas=FEJE.filter(e=>mine.some(p=>p.id===e.paciente_id));
  return `<h1>Mis ejercicios</h1><p class="lead">Las sesiones que te ha pautado tu fisioterapeuta. Marca lo que hagas y pulsa «Completar sesión»: le llegará un aviso.</p>${sessForm(planes,hechas,false)}`}
/* invitado: ?p=<token> */
const gTok=(()=>{try{const u=new URL(location.href);const t=u.searchParams.get('p')||(location.hash.match(/^#p=([0-9a-f]{32,})/)||[])[1];return t&&/^[0-9a-f]{32,128}$/.test(t)?t:null}catch(e){return null}})();
async function guestLoad(){const {data,error}=await sb.rpc('plan_invitado',{p_token:GUEST.token});GUEST.data=error?null:data;GUEST.err=error?error.message:(!data?'Este enlace no es válido o se ha revocado. Pide uno nuevo a tu fisioterapeuta.':'');render()}
function guestRender(){const tabs=$('#tabs');if(tabs)tabs.innerHTML='';['#profSel','#undoBtn','#refBtn','#outBtn','#saveSt','#viewBtn','#menuBtn','[data-a="profMenu"]'].forEach(q=>{const e=$(q);if(e)e.style.display='none'});const m=$('#main');if(!m)return;const G=GUEST;
  if(!G.data){m.innerHTML=G.err?`<h1>Mis ejercicios</h1><p class="lead">${esc(G.err)}</p>`:'<h1>Mis ejercicios</h1><p class="muted">Cargando…</p>';return}
  m.innerHTML=`<h1>Hola, ${esc(G.data.nombre||'')}</h1><p class="lead">Estas son las sesiones que te ha pautado tu fisioterapeuta. Marca lo que hagas y pulsa «Completar sesión»: le llegará un aviso.</p>${sessForm(G.data.planes||[],G.data.hechas||[],true)}
   <div class="sec card"><h3>¿Quieres una cuenta?</h3><p class="small" style="margin:4px 0 0">Si te registras con el correo que tiene tu fisioterapeuta, verás tus ejercicios al entrar en la app sin necesidad de este enlace. <a href="${esc(location.origin+location.pathname)}">Crear cuenta o entrar</a></p></div>`}
{const _b=boot;boot=async function(){if(!gTok)return _b();if(!window.supabase){$('#main').innerHTML='<p>No se pudo cargar la conexión. Recarga la página.</p>';return}
  sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});GUEST={token:gTok,data:null,err:''};render();await guestLoad()}}

/* ---------- avisos al fisioterapeuta (campana): por sesión o al completar todas ---------- */
{const _nl=notifList;notifList=function(){const out=typeof _nl==='function'?_nl():[];if(!ME||!isFisRole()||!PACS)return out;const L=(typeof PREFS!=='undefined'&&PREFS&&PREFS.leidas)||{};
  PACS.forEach(pa=>{if(pa.notif==='no'||(pa.fisio_id!==ME.id&&REALROL!=='admin'))return;const E=ejeOf(pa.id).filter(e=>!e.visto);if(!E.length)return;
    if(pa.notif==='todas'){const sh=PD(pa).planes.filter(p=>p.compartido).map(p=>p.id);if(!sh.length||!sh.every(id=>E.some(e=>e.plan_id===id)))return;const last=E[0];const k='fis:all:'+pa.id+':'+last.id;
      out.push({k,ts:+new Date(last.creado),pid:null,d:last.fecha,ic:'✓',t:`${pa.nombre} ha completado todas sus sesiones`,s:`${sh.length} sesión${sh.length>1?'es':''} de terapia activa`,nueva:!L[k],fis:pa.id});return}
    E.forEach(e=>{const p=PD(pa).planes.find(x=>x.id===e.plan_id);const k='fis:'+e.id;out.push({k,ts:+new Date(e.creado),pid:null,d:e.fecha,ic:'✓',t:`${pa.nombre} ha completado «${p?p.nombre:'una sesión'}»`,s:`${fmtD(e.fecha||fd(new Date(e.creado)))}${N((e.datos||{}).eva)!=null?' · dolor '+N(e.datos.eva)+'/10':''}`,nueva:!L[k],fis:pa.id})})});
  return out.sort((a,b)=>b.ts-a.ts)}}
{const _ng=A.notifGo;A.notifGo=d=>{const k=String(d.k||'');if(!k.startsWith('fis:'))return _ng(d);const n=notifList().find(x=>x.k===k);if(typeof markRead==='function')markRead([k]);const pn=$('#notifPanel');if(pn)pn.hidden=true;
  if(n&&n.fis){MODO='fis';FIS.pac=n.fis;FIS.tab='obj';FIS.sub='seg';render()}}}
/* sin perfil de entrenamiento (fisioterapeuta, paciente o invitado), app09 no deja pasar las acciones: se atienden aquí */
document.addEventListener('click',e=>{if(P)return;const el=e.target.closest('[data-a]');if(!el||el.closest('#modalRoot .modal')&&!el.dataset.a)return;const a=el.dataset.a;
  if(['seedProfile','newProfile','profMenu','auMode','logout','refresh'].includes(a))return;
  if(!(GUEST||(ME&&(MODO==='fis'||a==='modo'))))return;const f=A[a];if(!f)return;if(el.tagName==='BUTTON')e.preventDefault();f(el.dataset)});
