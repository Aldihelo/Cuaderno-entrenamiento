"use strict";
/* ============ roles: administrador (principal), entrenador (gestiona todo salvo roles) y deportista ============ */
let COACH=false;
const isSuper=()=>ROLE==='admin'&&!COACH&&!ASATH;
/* el entrenador usa la app exactamente como el administrador; la base de datos (RLS) le da los mismos permisos salvo cambiar roles */
{const _al3=afterLogin;afterLogin=async function(user){COACH=false;await _al3(user);
  if(ROLE==='entrenador'){ROLE='admin';COACH=true;route();await loadRepo();let ch=false;if(runAutoMicro())ch=true;if(purgeCsv())ch=true;if(ch)flush();render()}}}
{const _lo=A.logout;A.logout=async()=>{COACH=false;await _lo()}}

/* ---------- usuarios y permisos (solo el administrador principal) ---------- */
let USERS=null,USERS_ERR='';
async function loadUsers(){USERS_ERR='';try{const {data,error}=await sb.from('usuarios').select('id,email,nombre,rol,creado');if(error)throw error;USERS=(data||[]).sort((a,b)=>({admin:0,entrenador:1,deportista:2}[a.rol]-{admin:0,entrenador:1,deportista:2}[b.rol])||String(a.nombre||a.email).localeCompare(String(b.nombre||b.email),'es'))}catch(e){console.error(e);USERS=[];USERS_ERR='No se pudieron cargar los usuarios.'}}
TABS.push(['usuarios','Usuarios y permisos']);
document.head.insertAdjacentHTML('beforeend','<style>#tabs a[href="#usuarios"]{display:none}.rolb{display:inline-block;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;color:#fff;white-space:nowrap}</style>');
const ROLB={admin:['Administrador','var(--red)'],entrenador:['Entrenador','var(--blue)'],deportista:['Deportista','var(--mut)']};
V.usuarios=()=>{if(!isSuper())return `<h1>Usuarios y permisos</h1><p class="lead">Solo el administrador puede ver este apartado.</p>`;
  if(USERS===null){loadUsers().then(render);return `<h1>Usuarios y permisos</h1><p class="lead">Cargando usuarios…</p>`}
  const profOf=u=>Object.values(S.profiles).find(p=>p.email&&u.email&&p.email.toLowerCase()===u.email.toLowerCase());
  const rows=USERS.map(u=>{const pr=profOf(u);const b=ROLB[u.rol]||[u.rol,'var(--mut)'];const me=ME&&u.id===ME.id;
    const act=u.rol==='admin'?`<span class="small muted">${me?'Tú':'Administrador'}</span>`:u.rol==='entrenador'?`<button class="btn sm" data-a="setRol" data-id="${u.id}" data-v="deportista">Quitar poderes de entrenador</button>`:`<button class="btn sm pri" data-a="setRol" data-id="${u.id}" data-v="entrenador">Dar poderes de entrenador</button>`;
    return `<tr><td><b>${esc(u.nombre||'—')}</b>${me?' <span class="small muted">(tú)</span>':''}</td><td class="small">${esc(u.email||'')}</td><td><span class="rolb" style="background:${b[1]}">${esc(b[0])}</span></td>
     <td class="small">${pr?`${esc(pr.name)} <button class="btn sm ghost" data-a="openAth" data-id="${pr.id}">Abrir</button>`:'<span class="muted">—</span>'}</td><td class="small muted">${u.creado?fmtDY(fd(new Date(u.creado))):''}</td><td>${act}</td></tr>`}).join('');
  const profs=S.order.map(id=>S.profiles[id]).filter(Boolean);
  const prow=profs.map(p=>{const u=p.email?USERS.find(x=>x.email&&x.email.toLowerCase()===p.email.toLowerCase()):null;
    return `<tr><td><b>${esc(p.name)}</b></td><td class="small">${p.email?esc(p.email):'<span class="muted">sin correo</span>'}</td><td class="small">${p.linked||u?'<span style="color:var(--ok);font-weight:700">Cuenta enlazada</span>':p.email?'Pendiente de que cree su cuenta':'Solo lo gestionáis vosotros'}</td><td class="small">${u?`<span class="rolb" style="background:${(ROLB[u.rol]||ROLB.deportista)[1]}">${esc((ROLB[u.rol]||ROLB.deportista)[0])}</span>`:''}</td><td><button class="btn sm" data-a="openAth" data-id="${p.id}">Abrir</button></td></tr>`}).join('');
  const nC=USERS.filter(u=>u.rol==='entrenador').length;
  return `<h1>Usuarios y permisos</h1><p class="lead">Cuentas registradas y perfiles de deportista. Un <b>entrenador</b> puede hacer todas las gestiones de administrador (perfiles, programación, valoraciones, repositorio…) pero no puede dar ni quitar poderes de entrenador; eso solo lo haces tú.</p>
  ${USERS_ERR?`<div class="alert">${esc(USERS_ERR)}</div>`:''}
  <div class="sec grid"><div class="tile"><b>${USERS.length}</b><span>cuentas registradas</span></div><div class="tile"><b>${nC}</b><span>entrenador${nC===1?'':'es'}</span></div><div class="tile"><b>${profs.length}</b><span>perfiles de deportista</span></div></div>
  <div class="sec card"><div class="row sp"><h3>Cuentas</h3><button class="btn sm" data-a="usersReload">Actualizar lista</button></div>
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Perfil de deportista</th><th>Alta</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="muted" style="padding:14px">No hay cuentas.</td></tr>'}</tbody></table></div>
   <p class="small muted" style="margin:8px 0 0">Para que alguien sea entrenador, primero tiene que crear su cuenta con el enlace de la app; después aparecerá aquí.</p></div>
  <div class="sec card"><h3>Perfiles de deportista</h3><div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Perfil</th><th>Correo</th><th>Cuenta</th><th>Rol de la cuenta</th><th></th></tr></thead><tbody>${prow||'<tr><td colspan="5" class="muted" style="padding:14px">No hay perfiles.</td></tr>'}</tbody></table></div></div>`};
A.usersReload=async()=>{USERS=null;render()};
A.setRol=d=>{if(!isSuper())return;const u=(USERS||[]).find(x=>x.id===d.id);if(!u)return;const give=d.v==='entrenador';
  confirmM(give?'Dar poderes de entrenador':'Quitar poderes de entrenador',give?`${u.nombre||u.email} podrá ver y gestionar todos los perfiles, la programación, las valoraciones y el repositorio, pero no podrá cambiar los roles de nadie.`:`${u.nombre||u.email} volverá a ser deportista: solo verá su propio perfil (si tiene uno enlazado).`,
   async()=>{setSt('Guardando…');const {error}=await sb.rpc('cambiar_rol',{p_id:u.id,p_rol:d.v});if(error){setSt('No se pudo cambiar el rol');modal('No se pudo cambiar el rol',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}u.rol=d.v;setSt('Guardado');render()},give?'Dar poderes':'Quitar poderes')};
/* menú: entrada solo para el administrador principal */
function usersMenuUI(){const m=$('#topMenu');if(!m)return;let b=$('#usersBtn');if(!b){b=document.createElement('button');b.id='usersBtn';b.className='tb';b.dataset.a='go';b.dataset.v='usuarios';b.textContent='Usuarios y permisos';const rp=$('#repoBtn');if(rp)rp.after(b);else m.prepend(b)}b.style.display=ME&&isSuper()?'':'none'}
{const _r3=render;render=function(){_r3();usersMenuUI()}}
{const _go3=A.go;A.go=d=>{if(d.v==='usuarios')USERS=null;_go3(d)}}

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
