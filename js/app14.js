"use strict";
/* ===== Navegación por deportista (entrenador y administrador) =====
   - Fuera de un deportista solo se ve «Mis deportistas» (y el menú).
   - Programación, Entrenamiento, Evolución, Valoraciones y su Resumen se abren pulsando en un deportista
     y muestran solo los datos de ese deportista.
   - En «Mis deportistas» se puede añadir como deportista a cualquier usuario registrado.
*/
const ATH_TABS=[['inicio','Resumen'],['programacion','Programación'],['entrenamiento','Entrenamiento'],['evolucion','Evolución'],['valoraciones','Valoraciones']];
const inAthTab=()=>ATH_TABS.some(t=>t[0]===TAB);
const isGestor=()=>!!ME&&isAdmin()&&!ASATH;
let KEEPTAB=null,USQ='';

/* Al cambiar de deportista con el selector dentro de su ficha, se queda en la misma pestaña */
document.addEventListener('change',e=>{if(e.target.id==='profSel'&&isGestor()&&inAthTab())KEEPTAB=TAB},true);
{const _op=openProg;openProg=function(id){const keep=KEEPTAB;KEEPTAB=null;_op(id);if(keep&&keep!=='programacion')go(keep)}}

/* Barra de pestañas según dónde se esté */
function athNav(){const nav=$('#tabs');if(!nav)return;
  const ps=$('#profSel'),ub=$('#undoBtn'),vb=$('#viewBtn');
  if(P&&inAthTab()){
    nav.innerHTML=`<a href="#deportistas" class="athback" title="Volver a la lista de deportistas">← Mis deportistas</a><span class="athname" title="Deportista abierto">${esc(P.name)}</span>`+
      ATH_TABS.map(([k,l])=>`<a href="#${k}" class="${k===TAB?'on':''}">${l}</a>`).join('');
    if(ps){ps.style.display='';ps.title='Cambiar de deportista'}
  }else{
    nav.innerHTML=`<a href="#deportistas" class="${TAB==='deportistas'?'on':''}">Mis deportistas</a>`;
    if(ps)ps.style.display='none';if(ub)ub.style.display='none';if(vb)vb.style.display='none';
  }}
{const _r5=render;render=function(){
  if(isGestor()){const h=location.hash.slice(1);
    /* al entrar (sin pestaña elegida) se empieza en «Mis deportistas» */
    if(TAB==='inicio'&&h!=='inicio'){TAB='deportistas';try{history.replaceState(null,'','#deportistas')}catch(e){}}
    if(TAB==='deportistas'&&ME&&USERS===null&&!USLOAD){USLOAD=true;loadUsers().then(()=>{USLOAD=false;if(TAB==='deportistas')render()})}}
  _r5();
  if(isGestor()){athNav();
    /* sin ningún perfil todavía: la lista de usuarios registrados aparece en la pantalla de bienvenida */
    if(!P){if(USERS===null&&!USLOAD){USLOAD=true;loadUsers().then(()=>{USLOAD=false;render()})}$('#main').insertAdjacentHTML('beforeend',regUsersSection())}}}}
let USLOAD=false;

/* ---------- Mis deportistas: añadir cualquier usuario registrado ---------- */
function regUsersSection(){
  if(USERS===null)return `<div class="sec card"><h2>Usuarios registrados</h2><p class="small muted">Cargando…</p></div>`;
  if(USERS_ERR)return `<div class="sec card"><h2>Usuarios registrados</h2><p class="small" style="color:var(--bad)">${esc(USERS_ERR)}</p></div>`;
  const q=nk(USQ);const L=USERS.filter(u=>!q||nk((u.nombre||'')+' '+u.email).includes(q));
  const free=USERS.filter(u=>!profOfUser(u)).length;
  const rows=L.map(u=>{const p=profOfUser(u);const me=ME&&u.id===ME.id;
    return `<tr><td><b>${esc(u.nombre||u.email.split('@')[0])}</b>${me?' <span class="small muted">(tú)</span>':''}</td><td class="small">${esc(u.email)}</td><td>${rolBadge(u.rol)}</td>
     <td style="white-space:nowrap">${p?`<span class="small muted" style="margin-right:6px">Ya es deportista</span><button class="btn sm" data-a="openAth" data-id="${p.id}">Abrir</button>`
       :`<button class="btn sm pri" data-a="addUserAth" data-id="${esc(u.id)}">+ Añadir como deportista</button>`}</td></tr>`}).join('');
  return `<div class="sec card" id="regUsers"><h2>Usuarios registrados</h2>
   <div class="row" style="margin-top:8px"><input class="inp" id="usQ" type="search" placeholder="Buscar por nombre o correo" value="${esc(USQ)}" style="width:min(320px,100%)"><button class="btn sm" data-a="usersReload">Actualizar lista</button></div>
   <p class="small muted" style="margin:8px 0">Todas las cuentas creadas en Forja (${USERS.length}; ${free} aún sin ficha de deportista). Pulsa «Añadir como deportista» para crear su ficha enlazada a su cuenta: tendrá su propia programación, entrenamiento, evolución y valoraciones.</p>
   <div class="scroll"><table class="t"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="4" class="muted" style="padding:12px">Ningún usuario coincide con la búsqueda.</td></tr>'}</tbody></table></div></div>`}
A.addUserAth=d=>{const u=(USERS||[]).find(x=>x.id===d.id);if(!u||profOfUser(u))return;
  confirmM('Añadir como deportista',`Se creará la ficha de ${u.nombre||u.email} (${u.email}) y se abrirá su programación.`,()=>newProfileFor(u.nombre||u.email.split('@')[0],u.email),'Añadir')};
document.addEventListener('input',e=>{if(e.target.id!=='usQ')return;USQ=e.target.value;const pos=e.target.selectionStart;render();const i=$('#usQ');if(i){i.focus();try{i.setSelectionRange(pos,pos)}catch(_){}}});
{const _vd=V.deportistas;V.deportistas=function(){let h=_vd();
  h=h.replace('Pulsa «Abrir» para ir al perfil.','Pulsa en un deportista para abrir su programación, entrenamiento, evolución y valoraciones.');
  /* la lista de usuarios registrados va después de la tabla semanal */
  const k=h.indexOf('<div class="sec"><h2>Ficha de cada deportista');
  return k<0?h+regUsersSection():h.slice(0,k)+regUsersSection()+h.slice(k)}}
/* sin ningún perfil, app09 no deja pasar estas acciones: se atienden aquí */
document.addEventListener('click',e=>{if(P)return;const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;
  if(!['addUserAth','usersReload'].includes(a)||!A[a])return;if(el.tagName==='BUTTON')e.preventDefault();A[a](el.dataset)});
/* toda la fila de un deportista abre su ficha */
document.addEventListener('click',e=>{if(TAB!=='deportistas'||e.target.closest('button,a,input,select,textarea,summary'))return;
  const tr=e.target.closest('main table.t tbody tr');if(!tr)return;const b=tr.querySelector('[data-a="openAth"]');if(b&&!tr.closest('#regUsers'))b.click()});

document.head.insertAdjacentHTML('beforeend',`<style>
#tabs .athback{opacity:1;font-weight:700;background:rgba(255,255,255,.14);margin-right:6px}
#tabs .athname{flex:none;align-self:center;font-weight:800;color:#fff;padding:0 12px 4px 4px;white-space:nowrap;max-width:40vw;overflow:hidden;text-overflow:ellipsis}
main table.t tbody tr:has([data-a="openAth"]){cursor:pointer}
main table.t tbody tr:has([data-a="openAth"]):hover td{background:var(--soft)}
</style>`);
