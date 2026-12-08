"use strict";
/* ===== Entrenador asignado =====
   - Cada deportista tiene un entrenador (deportistas.entrenador_id). La base de datos (RLS) solo deja a ese
     entrenador ver y modificar su programación y registros; el administrador ve y gestiona a todos.
   - «Deportistas y usuarios» (solo administrador): todos los perfiles, permisos y asignación de entrenador.
   - «Inicio» y «Mis deportistas»: los deportistas asignados a la cuenta. El administrador puede ver «Todos».
*/
let COACHOF={},COACH_OK=false,VIEWALL=false;
try{VIEWALL=localStorage.getItem('forja.verTodos')==='1'}catch(e){}
const coachOf=id=>COACHOF[id]||null;
/* un perfil recién creado (aún sin guardar) cuenta como del administrador que lo crea */
const isMineAth=p=>!!p&&!!ME&&(coachOf(p.id)===ME.id||(COACHOF[p.id]===undefined&&isSuper()));
/* sin la columna en la base de datos (migración sin aplicar) se comporta como antes: todos visibles */
const canOpenAth=p=>!!p&&(!COACH_OK||isSuper()||isMineAth(p));
const listedAth=p=>!!p&&(!COACH_OK||(isSuper()&&VIEWALL)||isMineAth(p));
const coachUsers=()=>(USERS||[]).filter(u=>u.rol==='admin'||u.rol==='entrenador');

async function loadCoaches(){COACHOF={};
  try{const {data,error}=await sb.from('deportistas').select('id,entrenador_id');if(error)throw error;(data||[]).forEach(d=>{COACHOF[d.id]=d.entrenador_id||null});COACH_OK=true}
  catch(e){console.error(e);COACH_OK=false}}
{const _la=loadAll;loadAll=async function(){await _la();await loadCoaches()}}

/* un perfil nuevo creado por el administrador queda asignado a él (o al que se haya elegido) */
{const _sp=saveProfile;saveProfile=async function(id){const isNew=!SAVED[id]&&!!S.profiles[id];await _sp(id);
  if(isNew&&COACH_OK&&isSuper()&&ME){const c=COACHOF[id]!==undefined?COACHOF[id]:ME.id;COACHOF[id]=c;
    const {error}=await sb.from('deportistas').update({entrenador_id:c}).eq('id',id);if(error)console.error(error)}}}

async function setCoach(pid,uid){const p=S.profiles[pid];if(!p)return;const prev=coachOf(pid);COACHOF[pid]=uid||null;setSt('Guardando…');
  const {error}=await sb.from('deportistas').update({entrenador_id:uid||null}).eq('id',pid);
  if(error){COACHOF[pid]=prev;setSt('No se pudo guardar');modal('No se pudo asignar el entrenador',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}])}else setSt('Guardado');render()}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.coach||!isSuper())return;setCoach(t.dataset.coach,t.value)});
A.viewAll=d=>{VIEWALL=d.v==='1';try{localStorage.setItem('forja.verTodos',VIEWALL?'1':'0')}catch(e){}render()};

/* ---------- Inicio y Mis deportistas: solo los asignados (el administrador puede ver todos) ---------- */
function withListed(f){const all=S.order;S.order=all.filter(id=>listedAth(S.profiles[id]));try{return f(S.order.length)}finally{S.order=all}}
function viewAllBar(){if(!isSuper()||!COACH_OK)return '';
  return `<div class="sec seg" role="group" aria-label="Qué deportistas ver"><button class="${VIEWALL?'':'on pend'}" data-a="viewAll" data-v="0">Asignados a mí</button><button class="${VIEWALL?'on pend':''}" data-a="viewAll" data-v="1">Todos los deportistas</button></div>`}
const noAthMsg=()=>`<div class="empty sec">${isSuper()?'No tienes deportistas asignados. Pulsa «Todos los deportistas» o asígnatelos en Menú › Deportistas y usuarios.':'Aún no tienes deportistas asignados. El administrador te los asigna desde «Deportistas y usuarios».'}</div>`;
function afterLead(h,ins){const k=h.indexOf('</p>');return k<0?ins+h:h.slice(0,k+4)+ins+h.slice(k+4)}
{const _vg=V.general;V.general=function(){return withListed(n=>{let h=_vg();h=afterLead(h,viewAllBar()+(n?'':noAthMsg()));return h})}}
{const _vd=V.deportistas;V.deportistas=function(){return withListed(n=>{let h=_vd();
  if(!isSuper()){h=h.replace(/<div class="sec row"><button class="btn pri" data-a="profNew">[\s\S]*?<\/div>/,'');
    h=h.replace('Pulsa en un deportista para entrar','Estos son los deportistas que tienes asignados. Pulsa en uno para entrar')}
  else h=h.replace('Pulsa en un deportista para entrar','Los deportistas asignados a ti (o todos). Pulsa en uno para entrar');
  return afterLead(h,viewAllBar()+(n?'':noAthMsg()))})}}
/* «Usuarios registrados» y crear perfiles: solo el administrador */
{const _rus=regUsersSection;regUsersSection=function(){return isSuper()?_rus():''}}
{const _pn=A.profNew;A.profNew=d=>{if(!isSuper())return;return _pn(d)}}
A.newProfile=()=>A.profNew();

/* ---------- Deportistas y usuarios: solo el administrador; asignación de entrenador ---------- */
function coachSection(){if(!COACH_OK)return `<div class="sec alert">Para asignar entrenadores hay que aplicar la migración «20261208_04_entrenador_asignado» en Supabase.</div>`;
  const profs=Object.values(S.profiles).sort((a,b)=>a.name.localeCompare(b.name,'es'));const C=coachUsers();
  const rows=profs.map(p=>{const c=coachOf(p.id);const cu=(USERS||[]).find(u=>u.id===c);const lost=c&&cu&&cu.rol==='deportista';
    return `<tr><td><b>${esc(p.name)}</b><div class="small muted">${p.email?esc(p.email):'sin cuenta'}</div></td>
     <td><select class="inp" style="width:auto;min-width:14em" data-coach="${p.id}" aria-label="Entrenador de ${esc(p.name)}"><option value="" ${c?'':'selected'}>— Sin asignar —</option>${C.map(u=>`<option value="${u.id}" ${u.id===c?'selected':''}>${esc(u.nombre||u.email)}${u.id===ME.id?' (tú)':''} · ${esc((ROLB[u.rol]||[u.rol])[0])}</option>`).join('')}${c&&!C.some(u=>u.id===c)?`<option value="${esc(c)}" selected>${cu?esc(cu.nombre||cu.email):'Cuenta desconocida'} (sin permisos)</option>`:''}</select>
      ${lost?'<div class="small" style="color:var(--bad)">Esa cuenta ya no es entrenadora: no puede ver este perfil.</div>':''}${c?'':'<div class="small" style="color:var(--warn)">Solo lo ve el administrador.</div>'}</td>
     <td><button class="btn sm" data-a="openAth" data-id="${p.id}">Abrir</button></td></tr>`}).join('');
  return `<div class="sec card" id="coachAssign"><h3>Entrenador de cada deportista</h3>
   <p class="small muted" style="margin:4px 0 8px">Cada entrenador solo ve y modifica la programación, el entrenamiento, la evolución y las valoraciones de sus deportistas. Tú (administrador) ves todos. Para que alguien pueda ser entrenador, dale primero poderes de entrenador más abajo.</p>
   <div class="scroll"><table class="t"><thead><tr><th>Deportista</th><th>Entrenador</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="3" class="muted" style="padding:12px">Aún no hay perfiles.</td></tr>'}</tbody></table></div></div>`}
{const _vu=V.usuarios;V.usuarios=function(){if(!isSuper())return `<h1>Deportistas y usuarios</h1><p class="lead">Este apartado es solo para el administrador.</p>`;
  const h=_vu();if(USERS===null)return h;
  const k=h.indexOf('<div class="sec card"><div class="row sp"><h3>Perfiles de deportista</h3>');
  return k<0?h+coachSection():h.slice(0,k)+coachSection()+h.slice(k)}}
/* textos de los poderes de entrenador, acordes con la asignación */
A.setRol=d=>{if(!isSuper())return;const u=(USERS||[]).find(x=>x.id===d.id);if(!u)return;const give=d.v==='entrenador';
  const n=Object.keys(COACHOF).filter(k=>COACHOF[k]===u.id).length;
  confirmM(give?'Dar poderes de entrenador':'Quitar poderes de entrenador',
    give?`${u.nombre||u.email} podrá gestionar la programación, el entrenamiento, la evolución y las valoraciones de los deportistas que le asignes, y el repositorio de ejercicios. No podrá ver al resto ni cambiar roles.`
        :`${u.nombre||u.email} volverá a ser deportista: solo verá su propio perfil (si tiene uno enlazado).${n?` Tiene ${n} deportista${n>1?'s':''} asignado${n>1?'s':''}: dejará de verlos hasta que se los reasignes a otro entrenador.`:''}`,
    async()=>{setSt('Guardando…');const {error}=await sb.rpc('cambiar_rol',{p_id:u.id,p_rol:d.v});if(error){setSt('No se pudo cambiar el rol');modal('No se pudo cambiar el rol',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}u.rol=d.v;setSt('Guardado');render()},give?'Dar poderes':'Quitar poderes')};

/* ---------- navegación: un entrenador solo entra en sus deportistas ---------- */
{const _op=openProg;openProg=function(id){if(!canOpenAth(S.profiles[id]))return;return _op(id)}}
{const _r6=render;render=function(){
  if(isGestor()&&COACH_OK){
    if(P&&!canOpenAth(P)){const f=S.order.find(id=>canOpenAth(S.profiles[id]));if(f){S.active=f;P=S.profiles[f]}}
    if(inAthTab()&&(!P||!canOpenAth(P))){TAB='general';try{history.replaceState(null,'','#general')}catch(e){}}}
  _r6();
  if(!ME)return;
  const ub=$('#usersBtn');if(ub)ub.style.display=isSuper()?'':'none';
  if(isGestor()&&COACH_OK){
    /* el selector de deportista dentro de la ficha: el entrenador solo ve a los suyos */
    const ps=$('#profSel');if(ps&&!isSuper())[...ps.options].forEach(o=>{if(!canOpenAth(S.profiles[o.value]))o.remove()});
    if(!isSuper()&&!S.order.some(id=>canOpenAth(S.profiles[id]))&&!P){const m=$('#main');if(m)m.innerHTML=`<h1>Inicio</h1>${noAthMsg()}`}}}}
