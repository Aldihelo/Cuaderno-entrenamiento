"use strict";
/* ============ ASCENDR · módulo 36 (v4.01): Perfiles unificados ============
   Una sola lista con cada persona una vez: su perfil de deportista (si lo tiene), su cuenta (si la tiene) y su ficha de
   paciente (si la tiene). Acciones juntas: abrir, rol (poderes), entrenador, fisioterapeuta, crear perfil, archivar y
   eliminar. «Eliminar» con cuenta lo borra todo (cuenta + perfil a la papelera 30 días + ficha de paciente).
   Archivar: perfil → p.archivado; cuenta sin perfil → usuarios.archivado (migración 20261216_14). */

ROLB.readaptador=['Readaptador','var(--gold)'];ROLB.fisioterapeuta=['Fisioterapeuta','var(--ok)'];
const ROLES_CAMBIABLES=[['deportista','Cliente (deportista o paciente)'],['entrenador','Entrenador'],['readaptador','Readaptador'],['fisioterapeuta','Fisioterapeuta']];
let PACS_ADM=null,PFILT='todos',PQ='';
async function loadPacsAdm(){try{const {data,error}=await sb.from('pacientes').select('id,nombre,email,user_id,fisio_id,deportista_id,archivado');if(error)throw error;PACS_ADM=data||[]}catch(e){console.warn('pacientes',e&&e.message);PACS_ADM=[]}}
const gestEnt=()=>(USERS||[]).filter(u=>['admin','entrenador','readaptador'].includes(u.rol));
const gestFis=()=>(USERS||[]).filter(u=>['admin','fisioterapeuta','readaptador'].includes(u.rol));
function personas(){const rows=[];const usedU=new Set(),usedPa=new Set();
  S.order.map(id=>S.profiles[id]).filter(Boolean).forEach(p=>{const u=userOfProf(p);if(u)usedU.add(u.id);const pa=(PACS_ADM||[]).find(x=>(u&&x.user_id===u.id)||x.deportista_id===p.id||(p.email&&x.email&&lc(x.email)===lc(p.email)));if(pa)usedPa.add(pa.id);rows.push({p,u,pa})});
  (USERS||[]).filter(u=>!usedU.has(u.id)).forEach(u=>{const pa=(PACS_ADM||[]).find(x=>x.user_id===u.id||(x.email&&lc(x.email)===lc(u.email)));if(pa)usedPa.add(pa.id);rows.push({p:null,u,pa})});
  (PACS_ADM||[]).filter(x=>!usedPa.has(x.id)).forEach(pa=>rows.push({p:null,u:null,pa}));
  return rows.map(r=>({...r,nombre:(r.p&&r.p.name)||(r.u&&r.u.nombre)||(r.pa&&r.pa.nombre)||'—',email:(r.p&&r.p.email)||(r.u&&r.u.email)||(r.pa&&r.pa.email)||'',arch:!!((r.p&&r.p.archivado)||(!r.p&&r.u&&r.u.archivado)||(!r.p&&!r.u&&r.pa&&r.pa.archivado))}))
   .sort((a,b)=>a.arch-b.arch||a.nombre.localeCompare(b.nombre,'es'))}
A.pFilt=d=>{PFILT=d.v;render()};
document.addEventListener('input',e=>{if(e.target.id!=='pQ')return;PQ=e.target.value;const pos=e.target.selectionStart;render();const n=$('#pQ');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}});
function personaRow(r){const {p,u,pa}=r;const me=ME&&u&&u.id===ME.id;const sup=isSuper();
  const cuenta=u?`<span style="color:var(--ok);font-weight:700">Con cuenta</span>`:p&&p.email?'<span class="small">Pendiente: aún no ha creado su cuenta</span>':'<span class="muted small">Sin cuenta</span>';
  const marcas=`${p?'<span class="tag">Entrenamiento</span>':''}${pa?' <span class="tag act">Fisioterapia</span>':''}`;
  const rol=u?(u.rol==='admin'||me||!sup?rolBadge(u.rol):`<select class="inp" style="width:auto" data-prol="${u.id}" aria-label="Rol de ${esc(r.nombre)}">${ROLES_CAMBIABLES.map(([k,l])=>`<option value="${k}" ${u.rol===k?'selected':''}>${l}</option>`).join('')}</select>`):'<span class="muted small">—</span>';
  const c=p?coachOf(p.id):null;const ent=p?`<select class="inp" style="width:auto;max-width:13em" data-coach="${p.id}" aria-label="Entrenador de ${esc(r.nombre)}"><option value="">— Sin entrenador —</option>${gestEnt().map(x=>`<option value="${x.id}" ${x.id===c?'selected':''}>${esc(x.nombre||x.email)}${ME&&x.id===ME.id?' (tú)':''}</option>`).join('')}</select>`:'<span class="muted small">—</span>';
  const fis=pa?`<select class="inp" style="width:auto;max-width:13em" data-pfis="${pa.id}" aria-label="Fisioterapeuta de ${esc(r.nombre)}"><option value="">— Sin fisioterapeuta —</option>${gestFis().map(x=>`<option value="${x.id}" ${x.id===pa.fisio_id?'selected':''}>${esc(x.nombre||x.email)}${ME&&x.id===ME.id?' (tú)':''}</option>`).join('')}</select>`:'<span class="muted small">—</span>';
  const nameCell=p?`<input class="ti w" style="font-weight:700" data-pf="${p.id}" data-f="name" value="${esc(p.name)}" aria-label="Nombre del perfil"><input class="ti" style="min-width:13em;margin-top:4px" type="email" data-pf="${p.id}" data-f="email" value="${esc(p.email||'')}" placeholder="correo para enlazar su cuenta" aria-label="Correo de ${esc(r.nombre)}">`
    :`<b>${esc(r.nombre)}</b>${me?' <span class="small muted">(tú)</span>':''}<div class="small muted">${esc(r.email)}</div>`;
  const key=p?'p:'+p.id:u?'u:'+u.id:'pa:'+pa.id;
  const acts=[p?`<button class="btn sm pri" data-a="openAth" data-id="${p.id}">Abrir</button>`:'',
    !p&&u?`<button class="btn sm" data-a="profFromUser" data-id="${u.id}">Crear perfil de entrenamiento</button>`:'',
    !me&&!(u&&u.rol==='admin')?`<button class="btn sm ghost" data-a="perArch" data-k="${esc(key)}">${r.arch?'Desarchivar':'Archivar'}</button>`:'',
    p?`<button class="btn sm ghost" data-a="profDup" data-id="${p.id}">Duplicar</button><button class="btn sm ghost" data-a="profCopy" data-id="${p.id}">Copia</button>`:'',
    !me&&!(u&&u.rol==='admin')?`<button class="btn sm ghost danger" data-a="perDel" data-k="${esc(key)}">Eliminar</button>`:''].join('');
  return `<tr class="${r.arch?'arch':''}" data-q="${esc(nk(r.nombre+' '+r.email))}"><td>${nameCell}${r.arch?' <span class="tag archtag">Archivado</span>':''}<div style="margin-top:4px">${marcas}</div></td><td class="small">${cuenta}</td><td>${rol}</td><td>${ent}</td><td>${fis}</td><td><div class="row" style="gap:4px">${acts}</div></td></tr>`}
function personasSection(){const L=personas();const q=nk(PQ);
  const f=r=>PFILT==='todos'?!r.arch:PFILT==='arch'?r.arch:PFILT==='gest'?!r.arch&&r.u&&r.u.rol!=='deportista':PFILT==='pac'?!r.arch&&!!r.pa:!r.arch&&!!r.p;
  const V=L.filter(f).filter(r=>!q||nk(r.nombre+' '+r.email).includes(q));const n=k=>L.filter(r=>{const o=PFILT;PFILT=k;const x=f(r);PFILT=o;return x}).length;
  return `<div class="sec card" id="personas"><div class="row sp"><h3>Personas</h3><span class="row"><button class="btn sm pri" data-a="profNew">+ Añadir deportista</button><button class="btn sm" data-a="profRestore">Restaurar copia</button><button class="btn sm" data-a="usersReload">Actualizar lista</button></span></div>
   <p class="small muted" style="margin:4px 0 8px">Cada persona aparece una vez: su perfil de entrenamiento, su cuenta y su ficha de fisioterapia. Desde aquí se cambian los poderes (rol), el entrenador y el fisioterapeuta, y se archiva o elimina.</p>
   <div class="row" style="align-items:center"><div class="seg">${[['todos','Activos'],['dep','Deportistas'],['pac','Pacientes'],['gest','Equipo'],['arch','Archivados']].map(([k,l])=>`<button class="pend ${PFILT===k?'on':''}" data-a="pFilt" data-v="${k}">${l} <small>${n(k)}</small></button>`).join('')}</div>
    <input class="inp" id="pQ" type="search" style="width:auto;flex:1 1 200px" placeholder="Buscar por nombre o correo" value="${esc(PQ)}" aria-label="Buscar persona"></div>
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Persona</th><th>Cuenta</th><th>Rol</th><th>Entrenador</th><th>Fisioterapeuta</th><th></th></tr></thead><tbody>${V.map(personaRow).join('')||'<tr><td colspan="6" class="muted" style="padding:14px">Nadie con este filtro.</td></tr>'}</tbody></table></div></div>`}
{const _vu=V.usuarios;V.usuarios=function(){if(!isSuper()||!USERS)return _vu();if(PACS_ADM===null){loadPacsAdm().then(()=>{if(TAB==='usuarios')render()})}
  const nC=USERS.filter(u=>u.rol==='entrenador').length,nR=USERS.filter(u=>u.rol==='readaptador').length,nF=USERS.filter(u=>u.rol==='fisioterapeuta').length;
  const h=`<h1>Perfiles</h1><p class="lead">Un <b>perfil</b> es la ficha de entrenamiento de un deportista; una <b>ficha de paciente</b>, la de fisioterapia; una <b>cuenta</b> es quien entra en la app y se une a sus fichas por el correo. Solo tú cambias los roles.</p>
   ${USERS_ERR?`<div class="alert">${esc(USERS_ERR)}</div>`:''}
   <div class="sec grid"><div class="tile"><b>${Object.keys(S.profiles).length}</b><span>perfiles de entrenamiento</span></div><div class="tile"><b>${(PACS_ADM||[]).length}</b><span>pacientes</span></div><div class="tile"><b>${USERS.length}</b><span>cuentas</span></div><div class="tile"><b>${nC+nR+nF}</b><span>equipo (${nC} entr. · ${nR} readapt. · ${nF} fisio.)</span></div></div>
   ${personasSection()}${typeof papSection==='function'?papSection():''}${typeof audSection==='function'?audSection():''}`;
  return foldCards(h,'perf')}}
/* rol */
const ROLTXT={entrenador:'gestionará el entrenamiento de los deportistas que le asignes (no ve fisioterapia).',readaptador:'gestionará el entrenamiento de sus deportistas y la fisioterapia de sus pacientes, en dos apartados.',fisioterapeuta:'solo verá la parte de fisioterapia de los pacientes que se le asignen (no ve el entrenamiento).',deportista:'será cliente: solo verá su propio entrenamiento o sus ejercicios de fisioterapia.'};
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.prol||!isSuper())return;const u=(USERS||[]).find(x=>x.id===t.dataset.prol);if(!u)return;const v=t.value;if(v===u.rol)return;
  confirmM('Cambiar rol',`${u.nombre||u.email} ${ROLTXT[v]||''} No tendrá poderes sobre los roles de otros.`,async()=>{setSt('Guardando…');const {error}=await sb.rpc('cambiar_rol',{p_id:u.id,p_rol:v});
    if(error){setSt('No se pudo cambiar el rol');modal('No se pudo cambiar el rol',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);render();return}u.rol=v;setSt('Guardado');render()},'Cambiar rol');
  setTimeout(()=>{if(!$('#modalRoot .modal'))render()},50)});
/* fisioterapeuta del paciente */
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||!t.dataset.pfis||!isSuper())return;const pa=(PACS_ADM||[]).find(x=>x.id===t.dataset.pfis);if(!pa)return;
  const v=t.value||null;const {error}=await sb.from('pacientes').update({fisio_id:v}).eq('id',pa.id);if(error){toast('No se pudo asignar el fisioterapeuta');return}pa.fisio_id=v;setSt('Guardado');toast('Fisioterapeuta asignado')});
/* archivar */
A.perArch=d=>{const [k,id]=String(d.k).split(/:(.+)/);const r=personas().find(x=>(k==='p'&&x.p&&x.p.id===id)||(k==='u'&&!x.p&&x.u&&x.u.id===id)||(k==='pa'&&!x.p&&!x.u&&x.pa&&x.pa.id===id));if(!r)return;const on=!r.arch;
  confirmM(on?'Archivar':'Desarchivar',on?`${r.nombre} dejará de aparecer en las listas de trabajo. Sus datos se conservan y aparece en «Archivados».`:`${r.nombre} vuelve a las listas de trabajo.`,async()=>{
    if(r.p){if(on)r.p.archivado=true;else delete r.p.archivado;touch(r.p.id)}
    if(r.u&&!r.p){const {error}=await sb.from('usuarios').update({archivado:on}).eq('id',r.u.id);if(error){toast('No se pudo archivar la cuenta');return}r.u.archivado=on}
    if(r.pa){const {error}=await sb.from('pacientes').update({archivado:on}).eq('id',r.pa.id);if(!error)r.pa.archivado=on}
    render()},on?'Archivar':'Desarchivar')};
/* eliminar: con cuenta, se borra todo */
A.perDel=d=>{if(!isSuper())return;const [k,id]=String(d.k).split(/:(.+)/);const r=personas().find(x=>(k==='p'&&x.p&&x.p.id===id)||(k==='u'&&!x.p&&x.u&&x.u.id===id)||(k==='pa'&&!x.p&&!x.u&&x.pa&&x.pa.id===id));if(!r)return;
  const partes=[r.u?'su cuenta de acceso':'',r.p?'su perfil de entrenamiento (pasa a la papelera 30 días)':'',r.pa?'su ficha de fisioterapia':''].filter(Boolean);
  confirmM('Eliminar a '+r.nombre,`Se eliminará ${partes.join(', ')}.${r.u&&r.u.rol!=='deportista'?' Sus deportistas pasarán a estar asignados a ti.':''} La cuenta no se puede recuperar. Si solo quieres que deje de aparecer, usa «Archivar».`,async()=>{setSt('Eliminando…');
    if(r.u){const {error}=await sb.rpc('eliminar_cuenta',{p_id:r.u.id});if(error){setSt('No se pudo eliminar');modal('No se pudo eliminar la cuenta',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}USERS=null}
    if(r.pa){const {error}=await sb.from('pacientes').delete().eq('id',r.pa.id);if(error)console.error(error);PACS_ADM=null}
    if(r.p){const pid=r.p.id;delete S.profiles[pid];S.order=S.order.filter(x=>x!==pid);if(S.active===pid){S.active=S.order[0]||null;P=S.profiles[S.active]||null}undoStack=[];touch(pid);touch('__meta')}
    setSt('Eliminado');toast('Eliminado');if(typeof loadPapAud==='function')setTimeout(()=>loadPapAud(),2500);render()},'Eliminar')};
{const _ur=A.usersReload;A.usersReload=async(...a)=>{PACS_ADM=null;if(_ur)return _ur(...a);USERS=null;render()}}
/* la lista de Personas aparece desplegada la primera vez */
if(POPEN.perf0===undefined)POPEN.perf0=true;
/* «archivado» de las cuentas (columna nueva; si la migración aún no está aplicada, se ignora) */
{const _lu=loadUsers;loadUsers=async function(...a){const r=await _lu(...a);try{if(USERS&&USERS.length){const {data,error}=await sb.from('usuarios').select('id,archivado');if(!error&&data)data.forEach(x=>{const u=USERS.find(y=>y.id===x.id);if(u)u.archivado=!!x.archivado})}}catch(e){}return r}}
