"use strict";
/* ============ roles: administrador (principal), entrenador (gestiona todo salvo roles) y deportista ============ */
let COACH=false;
const isSuper=()=>ROLE==='admin'&&!COACH&&!ASATH;
/* el entrenador usa la app exactamente como el administrador; la base de datos (RLS) le da los mismos permisos salvo cambiar roles */
{const _al3=afterLogin;afterLogin=async function(user){COACH=false;await _al3(user);
  if(ROLE==='entrenador'){ROLE='admin';COACH=true;route();await bootDo(async()=>{await loadRepo();let ch=false;if(runAutoMicro())ch=true;if(purgeCsv())ch=true;if(ch)flush()})}}}
{const _lo=A.logout;A.logout=async()=>{COACH=false;await _lo()}}

/* ---------- deportistas y usuarios (administrador y entrenadores; los roles solo el administrador) ---------- */
let USERS=null,USERS_ERR='';
async function loadUsers(){USERS_ERR='';try{const {data,error}=await sb.from('usuarios').select('id,email,nombre,rol,creado');if(error)throw error;USERS=(data||[]).sort((a,b)=>({admin:0,entrenador:1,deportista:2}[a.rol]-{admin:0,entrenador:1,deportista:2}[b.rol])||String(a.nombre||a.email).localeCompare(String(b.nombre||b.email),'es'))}catch(e){console.error(e);USERS=[];USERS_ERR='No se pudieron cargar las cuentas.'}}
TABS.push(['usuarios','Deportistas y usuarios']);
document.head.insertAdjacentHTML('beforeend','<style>#tabs a[href="#usuarios"]{display:none}#topMenu [data-a="profMenu"]{display:none!important}.rolb{display:inline-block;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;color:#fff;white-space:nowrap}</style>');
const ROLB={admin:['Administrador','var(--red)'],entrenador:['Entrenador','var(--blue)'],deportista:['Deportista','var(--mut)']};
const rolBadge=r=>{const b=ROLB[r]||[r,'var(--mut)'];return `<span class="rolb" style="background:${b[1]}">${esc(b[0])}</span>`};
const lc=x=>String(x||'').trim().toLowerCase();
const userOfProf=p=>p.email&&USERS?USERS.find(u=>lc(u.email)===lc(p.email)):null;
const profOfUser=u=>Object.values(S.profiles).find(p=>p.email&&lc(p.email)===lc(u.email));
/* abrir un deportista: directamente a su programación */
function openProg(id){if(!S.profiles[id])return;S.active=id;P=S.profiles[id];undoStack=[];P.ui.progView='meso';const m=P.mesos.length?curMeso():null;if(m){P.ui.meso=m.id;P.ui.mesoClosed=false}touch('__meta');go('programacion')}
A.openAth=d=>openProg(d.id);XA.openAth=A.openAth;
document.addEventListener('change',e=>{if(e.target.id==='profSel'&&P&&isAdmin())setTimeout(()=>openProg(S.active),0)});
function newProfileFor(name,email){const p=blankProfile(name||'Nuevo deportista');if(email){p.email=lc(email);p.linked=false}S.profiles[p.id]=p;S.order.push(p.id);touch(p.id);touch('__meta');if(email)setTimeout(()=>A.refresh(),1800);openProg(p.id)}
/* alta de un deportista: cualquier cuenta registrada (sin perfil todavía) o un perfil sin cuenta */
A.profNew=async()=>{if(!isAdmin())return;if(USERS===null)await loadUsers();const free=(USERS||[]).filter(u=>!profOfUser(u));
  modal('Añadir deportista',`<label class="row" style="gap:8px;font-weight:600"><input type="radio" name="npK" value="user" ${free.length?'checked':'disabled'}> Una cuenta registrada</label>
   <label class="f" style="margin-left:26px">Cuenta<select class="inp" id="npU" ${free.length?'':'disabled'}>${free.map(u=>`<option value="${u.id}">${esc(u.nombre||u.email)} · ${esc(u.email)} (${esc((ROLB[u.rol]||[u.rol])[0])})</option>`).join('')||'<option>Todas las cuentas ya tienen perfil</option>'}</select></label>
   <label class="row" style="gap:8px;font-weight:600"><input type="radio" name="npK" value="free" ${free.length?'':'checked'}> Un perfil sin cuenta (lo gestionáis vosotros)</label>
   <label class="f" style="margin-left:26px">Nombre<input class="inp" id="npN" placeholder="Nombre del deportista"></label>
   <p class="small muted" style="margin:0">Más adelante puedes ponerle un correo para que el deportista entre con su cuenta.</p>`,
   [{l:'Cancelar'},{l:'Crear y abrir',pri:true,f:r=>{const k=r.querySelector('input[name="npK"]:checked')?.value;
     if(k==='user'){const u=free.find(x=>x.id===r.querySelector('#npU').value);if(!u)return false;newProfileFor(u.nombre||u.email.split('@')[0],u.email);return}
     newProfileFor(r.querySelector('#npN').value.trim()||'Nuevo deportista','')}}]);
  const box=$('#modalRoot');box.querySelector('#npN')?.addEventListener('input',()=>{box.querySelector('input[value="free"]').checked=true})};
A.profFromUser=d=>{const u=(USERS||[]).find(x=>x.id===d.id);if(u&&!profOfUser(u))newProfileFor(u.nombre||u.email.split('@')[0],u.email)};
A.profDup=d=>{const p=S.profiles[d.id];if(!p)return;const c=JSON.parse(JSON.stringify(p));c.id=newPid();c.email='';c.linked=false;c.log={};c.ci=[];c.ui={};c.name+=' (copia)';S.profiles[c.id]=c;S.order.push(c.id);touch(c.id);touch('__meta');render()};
A.profCopy=d=>{const p=S.profiles[d.id];if(!p)return;const txt=JSON.stringify({...p,ui:undefined});
  navigator.clipboard.writeText(txt).then(()=>modal('Copia de seguridad',`<p>Copia de «${esc(p.name)}» copiada al portapapeles. Guárdala en una nota o en un archivo.</p>`,[{l:'Vale',pri:true}])).catch(()=>modal('Copia de seguridad',`<p class="small">No se pudo copiar solo. Selecciona y copia este texto:</p><textarea class="inp" style="min-height:160px" readonly>${esc(txt)}</textarea>`,[{l:'Cerrar',pri:true}]))};
A.profRestore=()=>modal('Restaurar copia de seguridad',`<label class="f">Pega el texto de la copia<textarea class="inp" id="rsT" style="min-height:140px" placeholder="{…}"></textarea></label><p class="small" id="rsE" style="margin:0;color:var(--bad)"></p>`,
  [{l:'Cancelar'},{l:'Restaurar',pri:true,f:r=>{try{const o=JSON.parse(r.querySelector('#rsT').value.trim());if(!o||!o.mesos)throw 0;migrate(o);o.id=newPid();o.email='';o.linked=false;o.name=(o.name||'Perfil restaurado');(o.ci||[]).forEach(x=>{if(!x.id)x.id=uid()});S.profiles[o.id]=o;S.order.push(o.id);touch(o.id);touch('__meta');setTimeout(()=>openProg(o.id),0)}catch(e){r.querySelector('#rsE').textContent='El texto pegado no es una copia de seguridad válida.';return false}}}]);
A.profDel=d=>{const p=S.profiles[d.id];if(!p)return;confirmM('Eliminar perfil',`Se eliminará «${p.name}» y todos sus datos (programación, sesiones, bienestar, valoraciones). Esto no se puede deshacer. La cuenta de usuario, si la tiene, no se borra.`,()=>{const id=p.id;delete S.profiles[id];S.order=S.order.filter(x=>x!==id);if(S.active===id){S.active=S.order[0]||null;P=S.profiles[S.active]||null}undoStack=[];touch(id);touch('__meta');render()})};
/* edición en línea del nombre y del correo de cualquier perfil */
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.pf||!isAdmin())return;const p=S.profiles[t.dataset.pf];if(!p)return;const f=t.dataset.f,v=t.value.trim();
  if(f==='name'){if(!v){t.value=p.name;return}p.name=v;touch(p.id);touch('__meta');render();return}
  if(f==='email'){const em=lc(v);if(em&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){modal('Correo no válido',`<p>Revisa el correo «${esc(v)}».</p>`,[{l:'Vale',pri:true}]);t.value=p.email||'';return}
    const other=em&&Object.values(S.profiles).find(x=>x!==p&&lc(x.email)===em);if(other){modal('Correo repetido',`<p>Ese correo ya está en el perfil «${esc(other.name)}». Cada cuenta solo puede enlazarse a un perfil.</p>`,[{l:'Vale',pri:true}]);t.value=p.email||'';return}
    p.email=em;p.linked=false;touch(p.id);setSt('Guardando…');setTimeout(()=>A.refresh(),1800);render()}});
V.usuarios=()=>{if(!isAdmin())return `<h1>Deportistas y usuarios</h1><p class="lead">No tienes acceso a este apartado.</p>`;
  if(USERS===null){loadUsers().then(render);return `<h1>Deportistas y usuarios</h1><p class="lead">Cargando…</p>`}
  const sup=isSuper();const profs=S.order.map(id=>S.profiles[id]).filter(Boolean);
  const prow=profs.map(p=>{const u=userOfProf(p);
    return `<tr><td><input class="ti w" style="font-weight:700" data-pf="${p.id}" data-f="name" value="${esc(p.name)}" aria-label="Nombre del perfil"></td>
     <td><input class="ti" style="min-width:14em" type="email" data-pf="${p.id}" data-f="email" value="${esc(p.email||'')}" placeholder="correo para enlazar su cuenta" aria-label="Correo de ${esc(p.name)}"></td>
     <td class="small">${p.linked||u?'<span style="color:var(--ok);font-weight:700">Enlazada</span>':p.email?'Pendiente: aún no ha creado su cuenta':'<span class="muted">Sin cuenta</span>'}</td>
     <td>${u?rolBadge(u.rol):''}${u&&sup&&u.rol!=='admin'?` <button class="btn sm ${u.rol==='entrenador'?'':'pri'}" data-a="setRol" data-id="${u.id}" data-v="${u.rol==='entrenador'?'deportista':'entrenador'}">${u.rol==='entrenador'?'Quitar poderes de entrenador':'Dar poderes de entrenador'}</button>`:''}</td>
     <td style="white-space:nowrap"><button class="btn sm pri" data-a="openAth" data-id="${p.id}">Abrir</button><button class="btn sm ghost" data-a="profDup" data-id="${p.id}">Duplicar</button><button class="btn sm ghost" data-a="profCopy" data-id="${p.id}">Copia</button><button class="btn sm ghost" data-a="profDel" data-id="${p.id}" aria-label="Eliminar perfil ${esc(p.name)}">Eliminar</button></td></tr>`}).join('');
  const noProf=USERS.filter(u=>!profOfUser(u));
  const urow=noProf.map(u=>{const me=ME&&u.id===ME.id;
    return `<tr><td><b>${esc(u.nombre||'—')}</b>${me?' <span class="small muted">(tú)</span>':''}</td><td class="small">${esc(u.email||'')}</td><td>${rolBadge(u.rol)}</td><td class="small muted">${u.creado?fmtDY(fd(new Date(u.creado))):''}</td>
     <td style="white-space:nowrap"><button class="btn sm" data-a="profFromUser" data-id="${u.id}">Crear su perfil de deportista</button>${sup&&u.rol!=='admin'?` <button class="btn sm ${u.rol==='entrenador'?'':'pri'}" data-a="setRol" data-id="${u.id}" data-v="${u.rol==='entrenador'?'deportista':'entrenador'}">${u.rol==='entrenador'?'Quitar poderes de entrenador':'Dar poderes de entrenador'}</button>`:''}</td></tr>`}).join('');
  const nC=USERS.filter(u=>u.rol==='entrenador').length;
  return `<h1>Deportistas y usuarios</h1><p class="lead">Un <b>perfil</b> es la ficha de un deportista (su programación y registros). Una <b>cuenta</b> es quien entra en la app; se une a su perfil por el correo. ${sup?'Solo tú puedes dar o quitar poderes de entrenador.':'Los roles solo los cambia el administrador.'}</p>
  ${USERS_ERR?`<div class="alert">${esc(USERS_ERR)}</div>`:''}
  <div class="sec grid"><div class="tile"><b>${profs.length}</b><span>perfiles de deportista</span></div><div class="tile"><b>${USERS.length}</b><span>cuentas registradas</span></div><div class="tile"><b>${nC}</b><span>entrenador${nC===1?'':'es'}</span></div></div>
  <div class="sec card"><div class="row sp"><h3>Perfiles de deportista</h3><span class="row"><button class="btn sm pri" data-a="profNew">+ Añadir deportista</button><button class="btn sm" data-a="profRestore">Restaurar copia</button></span></div>
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Perfil</th><th>Correo</th><th>Cuenta</th><th>Rol</th><th></th></tr></thead><tbody>${prow||'<tr><td colspan="5" class="muted" style="padding:14px">Aún no hay perfiles.</td></tr>'}</tbody></table></div>
   <p class="small muted" style="margin:8px 0 0">El nombre y el correo se editan en la propia fila. «Copia» copia una copia de seguridad del perfil al portapapeles.</p></div>
  <div class="sec card"><div class="row sp"><h3>Cuentas sin perfil de deportista</h3><button class="btn sm" data-a="usersReload">Actualizar lista</button></div>
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Alta</th><th></th></tr></thead><tbody>${urow||'<tr><td colspan="5" class="muted" style="padding:14px">Todas las cuentas tienen perfil.</td></tr>'}</tbody></table></div>
   <p class="small muted" style="margin:8px 0 0">Para que alguien tenga cuenta, tiene que registrarse con el enlace de la app; después aparece aquí.</p></div>`};
A.usersReload=async()=>{USERS=null;render()};
A.setRol=d=>{if(!isSuper())return;const u=(USERS||[]).find(x=>x.id===d.id);if(!u)return;const give=d.v==='entrenador';
  confirmM(give?'Dar poderes de entrenador':'Quitar poderes de entrenador',give?`${u.nombre||u.email} podrá ver y gestionar todos los perfiles, la programación, las valoraciones y el repositorio, pero no podrá cambiar los roles de nadie.`:`${u.nombre||u.email} volverá a ser deportista: solo verá su propio perfil (si tiene uno enlazado).`,
   async()=>{setSt('Guardando…');const {error}=await sb.rpc('cambiar_rol',{p_id:u.id,p_rol:d.v});if(error){setSt('No se pudo cambiar el rol');modal('No se pudo cambiar el rol',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}u.rol=d.v;setSt('Guardado');render()},give?'Dar poderes':'Quitar poderes')};
/* menú: «Deportistas y usuarios» sustituye a «Perfiles…» (administrador y entrenadores) */
function usersMenuUI(){const m=$('#topMenu');if(!m)return;let b=$('#usersBtn');if(!b){b=document.createElement('button');b.id='usersBtn';b.className='tb';b.dataset.a='go';b.dataset.v='usuarios';m.prepend(b)}b.textContent='Deportistas y usuarios';b.style.display=ME&&isAdmin()?'':'none'}
{const _r3=render;render=function(){_r3();usersMenuUI()}}
{const _go3=A.go;A.go=d=>{if(d.v==='usuarios')USERS=null;_go3(d)}}
/* «Mis deportistas»: añadir cualquier cuenta registrada como deportista */
{const _dp=V.deportistas;V.deportistas=()=>{const h=_dp();const k=h.indexOf('</p>');const bar=`<div class="sec row"><button class="btn pri" data-a="profNew">+ Añadir deportista</button><span class="small muted">Puedes añadir cualquier cuenta registrada o crear un perfil sin cuenta. Pulsa «Abrir» para ir a su programación.</span></div>`;return k<0?bar+h:h.slice(0,k+4)+bar+h.slice(k+4)}}

/* ---------- ficha del deportista: deporte, experiencia, lesión, otra información y mesociclos completados ---------- */
const mesosDone=p=>(p.mesos||[]).filter(m=>mStatus(m)==='past').length;
function bioExtraTxt(p,full){const b=BIO(p),n=mesosDone(p);const out=[];if(b.sport)out.push(b.sport);if(b.exp)out.push('experiencia: '+b.exp);
  if(full&&b.injury==='si')out.push('lesión: sí'+(b.injuryTxt?' ('+b.injuryTxt+')':''));else if(full&&b.injury==='no')out.push('sin lesión');
  out.push(n+' mesociclo'+(n===1?'':'s')+' completado'+(n===1?'':'s'));return out.join(' · ')}
{const _bc=bioCard;bioCard=function(){if(!isAdmin()){const t=[bioTxt(P),bioExtraTxt(P,false)].filter(Boolean).join(' · ');return t?`<p class="small muted" style="margin:4px 0 0">${esc(t)}</p>`:''}
  const b=BIO(P),n=mesosDone(P);const tot=(P.mesos||[]).length;
  const extra=`<div class="row" style="margin-top:12px;align-items:end">
   <label class="f" style="flex:1 1 180px">Deporte practicado<input class="inp" data-b="bio.sport" value="${esc(b.sport||'')}" placeholder="Atletismo, fútbol, CrossFit…"></label>
   <label class="f" style="flex:1 1 160px">Experiencia<input class="inp" data-b="bio.exp" value="${esc(b.exp||'')}" placeholder="p. ej. 5 años, 2 en fuerza"></label>
   <label class="f">¿Lesión?<select class="inp" style="width:auto" data-b="bio.injury"><option value="" ${!b.injury?'selected':''}>—</option><option value="no" ${b.injury==='no'?'selected':''}>No</option><option value="si" ${b.injury==='si'?'selected':''}>Sí</option></select></label>
   ${b.injury==='si'?`<label class="f" style="flex:2 1 240px">Lesión: cuál, desde cuándo, limitaciones<input class="inp" data-b="bio.injuryTxt" value="${esc(b.injuryTxt||'')}"></label>`:''}
   <div class="f" style="font-size:13px;color:var(--mut);font-weight:600">Mesociclos completados<b style="font-size:20px;color:var(--ink);min-height:40px;display:flex;align-items:center">${n}${tot?` <span class="small muted" style="font-weight:500;margin-left:6px">de ${tot}</span>`:''}</b></div></div>
   <label class="f" style="margin-top:10px">Otra información<textarea class="inp" style="min-height:56px" data-b="bio.notes" placeholder="Objetivos personales, disponibilidad, material, observaciones…">${esc(b.notes||'')}</textarea></label>`;
  const h=_bc();const k=h.lastIndexOf('</div>');return k<0?h+extra:h.slice(0,k)+extra+h.slice(k)}}
{const _ad2=athDetail;athDetail=function(p){const h=_ad2(p);const b=BIO(p);const line=`<p class="small" style="margin:0 0 6px">${esc(bioExtraTxt(p,false))}${b.injury==='si'?` · <b style="color:var(--bad)">Lesión${b.injuryTxt?': '+esc(b.injuryTxt):''}</b>`:''}</p>${b.notes?`<p class="small muted" style="margin:0 0 8px;white-space:pre-wrap">${esc(b.notes)}</p>`:''}`;
  const h2=(b.sport||b.exp||b.injury||b.notes)?h.replace('Sin datos personales (añádelos en Inicio del perfil)','Sin edad, estatura ni peso'):h;const k=h2.indexOf('<div class="small" style="font-weight:700;margin-bottom:4px">Evaluación</div>');return k<0?h2:h2.slice(0,k)+line+h2.slice(k)}}

/* ---------- una sola cuenta por correo ---------- */
/* Supabase ya impide duplicados, pero si el correo existe devuelve un «éxito» simulado (identities vacío) para no revelar cuentas: lo convertimos en un aviso claro */
function guardSignUp(){if(!sb||!sb.auth||sb.auth.__dupGuard)return !!(sb&&sb.auth&&sb.auth.__dupGuard);try{const _su=sb.auth.signUp.bind(sb.auth);
  sb.auth.signUp=async o=>{const r=await _su(o);const u=r&&r.data&&r.data.user;if(!r.error&&u&&Array.isArray(u.identities)&&u.identities.length===0)return {data:{user:null,session:null},error:{message:'User already registered'}};return r};sb.auth.__dupGuard=true}catch(e){console.error(e)}return true}
{let n=0;const t=setInterval(()=>{if(guardSignUp()||++n>200)clearInterval(t)},50)}
/* «Crear perfil» (pantalla de bienvenida) usa el mismo alta que «Añadir deportista» */
A.newProfile=()=>A.profNew();
