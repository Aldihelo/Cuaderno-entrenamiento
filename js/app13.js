"use strict";
/* ===== Seguridad y privacidad (auditoría 2026-12-08) =====
   - Aviso al copiar una copia de seguridad (punto 9)
   - Papelera de perfiles y registro de actividad (punto 8; tablas papelera y auditoria)
   - Privacidad (RGPD): texto, consentimiento al registrarse o al entrar, descargar mis datos (punto 11; tabla consentimientos)
   - Enlaces de vídeo solo http/https (punto 3) y contraseña mínima de 8 en el formulario (punto 6)
*/
const PRIV_VER='2026-12-17';

/* ---------- Enlaces de vídeo: solo http/https (evita javascript:, data:…) ---------- */
function safeUrl(u){u=String(u||'').trim();if(!u)return '';try{const x=new URL(u);return x.protocol==='https:'||x.protocol==='http:'?x.href:''}catch(e){return ''}}
const isEmbed=u=>!!ytId(u)||/vimeo\.com\/\d+/.test(String(u||''));
{const _vm=videoModal;videoModal=function(r){
  if(r&&r.video&&!isEmbed(r.video)&&!safeUrl(r.video))return modal(r.nombre||'Vídeo','<p class="small muted">El enlace del vídeo no es válido (solo se admiten direcciones que empiezan por http:// o https://).</p>',[{l:'Cerrar',pri:true}]);
  return _vm(r)}}
{const _ri=repoInsert;repoInsert=async function(o){o=Object.assign({},o);const v=String(o.video||'').trim();
  if(v){const su=safeUrl(v);if(!su)return 'El enlace del vídeo debe empezar por http:// o https://.';o.video=su}return _ri(o)}}
/* edición en línea del repositorio: se comprueba antes que el guardado de app10 */
window.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.repo||t.dataset.f!=='video')return;const v=t.value.trim();
  if(v&&!safeUrl(v)){e.stopImmediatePropagation();const r=REPO.find(x=>x.id===t.dataset.repo);t.value=r?(r.video||''):'';setSt('Enlace no válido: usa http:// o https://')}},true);

/* ---------- Contraseñas: mínimo 8 al crearla o cambiarla ---------- */
{const _te=traduceErr;traduceErr=function(e){const m=(e&&e.message)||String(e);
  if(/Password should be|weak/i.test(m))return 'La contraseña es demasiado corta o débil: usa al menos 8 caracteres.';
  if(/pwned|leaked|compromised/i.test(m))return 'Esa contraseña aparece en filtraciones conocidas; elige otra.';return _te(e)}}

/* ---------- Texto de privacidad ---------- */
function privText(){return `<div class="small" style="display:grid;gap:8px;max-height:52vh;overflow:auto;padding-right:4px">
 <p style="margin:0"><b>Responsable.</b> El profesional que gestiona ASCENDR (administrador de la aplicación). Puedes contactar con él directamente para cualquier cuestión sobre tus datos.</p>
 <p style="margin:0"><b>Qué datos guardamos.</b> Tu cuenta (nombre y correo); los datos de tu perfil (mes y año de nacimiento, estatura, peso, deporte, experiencia, lesiones y otras notas); tu programación y los entrenamientos que registras; la readaptación de tus lesiones (fechas e hitos, dolor, fases, objetivos y resultados de los tests); tu bienestar (fatiga, sueño, estrés, dolor, HRV, esfuerzo percibido) y las actividades que importes de Garmin. Si eres paciente de fisioterapia: tus datos de identificación (nombre y apellidos, fecha de nacimiento, sexo, DNI o NIE, teléfono, profesión, deporte y nivel) y tu número de historia clínica; tu historia clínica (anamnesis, valoraciones, diagnóstico, objetivos y tratamiento, evolución) y las sesiones de ejercicios que completes.</p>
 <p style="margin:0"><b>Para qué.</b> Solo para planificar tu entrenamiento o tu tratamiento de fisioterapia y hacer su seguimiento. No se usan para publicidad ni se venden.</p>
 <p style="margin:0"><b>Base legal.</b> Tu consentimiento explícito, también para los datos de salud (art. 6.1.a y 9.2.a del RGPD). Puedes retirarlo cuando quieras pidiendo a tu entrenador que elimine tu perfil.</p>
 <p style="margin:0"><b>Quién los ve.</b> Tú, tu entrenador (el entrenamiento), tu fisioterapeuta (la fisioterapia) y el administrador. El entrenador no ve tu historia clínica ni tus datos de identificación de fisioterapia, y el fisioterapeuta no ve tu entrenamiento, salvo que la misma persona sea tu readaptador. Si entrenas y además eres paciente, tu entrenador ve las sesiones de ejercicios que te pauta tu fisioterapeuta y lo que este decida compartir con él (por ejemplo, el diagnóstico o sus indicaciones), y tu fisioterapeuta ve un resumen de tu entrenamiento y lo que tienes programado. Si tu fisioterapeuta te comparte un enlace, quien lo tenga puede ver tus ejercicios (no tu historia clínica); se puede revocar en cualquier momento. Se guardan en Supabase, con servidores en la Unión Europea (París), que actúa como encargado del tratamiento. La web se sirve desde GitHub Pages, que no guarda tus datos.</p>
 <p style="margin:0"><b>Cuánto tiempo.</b> Mientras entrenes con nosotros. Si se elimina tu perfil, queda 30 días en una papelera (por si fue un error) y después se borra definitivamente. El registro de actividad (altas, bajas y cambios de rol) se guarda un año.</p>
 <p style="margin:0"><b>Tus derechos.</b> Acceso, rectificación, supresión, oposición, limitación y portabilidad. Puedes descargar tus datos desde Menú › Privacidad y mis datos. Para corregir o borrar, pídeselo a tu entrenador. Si crees que no se respetan tus derechos, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
 <p style="margin:0"><b>Seguridad.</b> Conexión cifrada, acceso con contraseña y permisos por rol: cada deportista o paciente solo ve sus propios datos.</p>
 <p class="muted" style="margin:0">Versión ${PRIV_VER}.</p></div>`}

/* ---------- Descargar datos ---------- */
async function exportData(depId){
  setSt('Preparando…');
  try{
    const out={app:'ASCENDR',exportado:new Date().toISOString(),version_privacidad:PRIV_VER};
    const self=!depId||!isAdmin();   // datos propios (deportista o «mis datos» del entrenador)
    if(ME&&self){const u=await sb.from('usuarios').select('email,nombre,rol,creado').eq('id',ME.id).maybeSingle();if(!u.error)out.cuenta=u.data;
      const c=await sb.from('consentimientos').select('version,aceptado_en').eq('user_id',ME.id);if(!c.error)out.consentimientos=c.data}
    if(depId){
      const q=(t,c)=>sb.from(t).select(c||'*').eq(c?'id':'deportista_id',depId);
      const [d,r,b,g,v]=await Promise.all([sb.from('deportistas').select('*').eq('id',depId).maybeSingle(),q('registros'),q('bienestar'),q('garmin'),q('vald_curvas')]);
      for(const x of [d,r,b,g,v])if(x.error)throw x.error;
      Object.assign(out,{perfil:d.data,registros:r.data||[],bienestar:b.data||[],garmin:g.data||[],vald_curvas:v.data||[]})}
    const name=((depId&&S.profiles[depId]&&S.profiles[depId].name)||(ME&&ME.email)||'datos').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase();
    const blob=new Blob([JSON.stringify(out,null,2)],{type:'application/json'});const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=`ascendr-${name}-${new Date().toISOString().slice(0,10)}.json`;document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);setSt('Guardado')
  }catch(e){console.error(e);setSt('No se pudieron descargar los datos')}}

A.privacy=()=>{
  const own=ME&&!isAdmin()?S.active:null;
  const btns=[{l:'Cerrar',pri:true}];
  if(ME)btns.unshift({l:'Descargar mis datos',f:()=>{exportData(own);return false}});
  if(ME&&isAdmin()&&P)btns.unshift({l:`Descargar datos de ${P.name}`,f:()=>{exportData(P.id);return false}});
  modal('Privacidad y mis datos',privText()+(ME?`<p class="small muted" style="margin:8px 0 0">La descarga es un archivo JSON con todos los datos guardados. Contiene datos de salud: guárdalo en un lugar seguro.</p>`:''),btns)};

/* ---------- Consentimiento al crear la cuenta ---------- */
{const _av=authView;authView=function(){let h=_av();
  if(AUTH.mode!=='login')h=h.replace('minlength="6" required>','minlength="8" required><span class="small muted">Mínimo 8 caracteres.</span>');
  if(AUTH.mode==='signup')h=h.replace(/(<button class="btn pri" type="submit")/,`<label class="small" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="auPriv" required style="margin-top:3px"${PRIV_OK?' checked':''}><span>He leído y acepto la <button type="button" class="btn ghost sm" style="min-height:0;padding:0 4px;text-decoration:underline" data-a="privacy">política de privacidad</button>, incluido el tratamiento de mis datos de salud para el seguimiento del entrenamiento.</span></label>$1`);
  return h}}
let PRIV_OK=false;   // se lee antes de que el formulario se vuelva a pintar
window.addEventListener('submit',e=>{if(e.target.id==='authForm')PRIV_OK=!!($('#auPriv')&&$('#auPriv').checked)},true);
document.addEventListener('change',e=>{if(e.target.id==='auPriv')PRIV_OK=e.target.checked});
function privSignUpPatch(){if(!sb||!sb.auth||sb.auth.__privPatch)return;const _su=sb.auth.signUp.bind(sb.auth);
  sb.auth.signUp=o=>{if(PRIV_OK){o=o||{};o.options=o.options||{};o.options.data=Object.assign({},o.options.data,{privacidad:PRIV_VER})}return _su(o)};sb.auth.__privPatch=true}
{let n=0;const t=setInterval(()=>{privSignUpPatch();if((sb&&sb.auth&&sb.auth.__privPatch)||++n>200)clearInterval(t)},50)}

/* ---------- Consentimiento al entrar (cuentas sin consentimiento de esta versión) ---------- */
function askConsent(){return new Promise(res=>{
  const m=$('#main');const tabs=$('#tabs');if(tabs)tabs.innerHTML='';
  m.innerHTML=`<div class="authbox card" style="max-width:640px"><h1 style="font-size:28px">Privacidad</h1><p class="lead">Antes de seguir, lee cómo tratamos tus datos.</p>${privText()}
   <label class="small" style="display:flex;gap:8px;align-items:flex-start;margin-top:12px"><input type="checkbox" id="cnChk" style="margin-top:3px"><span>Acepto la política de privacidad y el tratamiento de mis datos de salud para el seguimiento del entrenamiento.</span></label>
   <div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" id="cnNo">No acepto (salir)</button><button class="btn pri" id="cnYes" disabled>Aceptar y continuar</button></div></div>`;
  $('#cnChk').addEventListener('change',e=>{$('#cnYes').disabled=!e.target.checked});
  $('#cnYes').addEventListener('click',async()=>{$('#cnYes').disabled=true;const {error}=await sb.from('consentimientos').insert({version:PRIV_VER});if(error)console.error(error);res(true)});
  $('#cnNo').addEventListener('click',async()=>{try{await sb.auth.signOut()}catch(e){}ME=null;AUTH={mode:'login',msg:'Para usar ASCENDR tienes que aceptar la política de privacidad.',err:true};render();res(false)})})}
async function privGate(user){
  try{const {data,error}=await sb.from('consentimientos').select('version').eq('user_id',user.id).eq('version',PRIV_VER).maybeSingle();
    if(error){console.error(error);return true}   // sin tabla aún: no bloquea
    if(data)return true;
    const md=user.user_metadata||{};
    if(md.privacidad===PRIV_VER){const {error:e2}=await sb.from('consentimientos').insert({version:PRIV_VER});if(!e2)return true}
    return await askConsent()}catch(e){console.error(e);return true}}
{const _al4=afterLogin;afterLogin=async function(user){if(!(await privGate(user)))return;return _al4(user)}}

/* ---------- Aviso al copiar una copia de seguridad ---------- */
{const _pc=A.profCopy;A.profCopy=d=>{const p=S.profiles[d.id];if(!p)return;
  confirmM('Copia de seguridad',`La copia de «${p.name}» incluye todos sus datos, también los de salud (bienestar, lesiones). Guárdala en un lugar seguro y no la compartas.`,()=>_pc(d),'Copiar')}}

/* ---------- Papelera y registro de actividad ---------- */
let PAPL=null,AUDL=null,PAPBUSY=false,PREVTAB=null;
{const _lo=A.logout;A.logout=async(...a)=>{PAPL=AUDL=null;PREVTAB=null;PRIV_OK=false;return _lo(...a)}}
async function loadPapAud(){if(PAPBUSY||!sb||!ME||!isAdmin())return;PAPBUSY=true;
  try{const [a,b]=await Promise.all([
      sb.from('papelera').select('id,nombre,borrado_en').order('borrado_en',{ascending:false}),
      sb.from('auditoria').select('cuando,quien_email,accion,objeto').order('cuando',{ascending:false}).range(0,49)]);
    PAPL=a.error?false:(a.data||[]);AUDL=b.error?false:(b.data||[])}catch(e){console.error(e);PAPL=AUDL=false}
  PAPBUSY=false;if(ME&&isAdmin()&&(TAB==='usuarios'||!P))render()}
const fmtDT=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleString('es-ES',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})};
function papSection(){
  if(PAPL===false)return '';
  if(PAPL===null)return `<div class="sec card"><h3>Papelera</h3><p class="small muted">Cargando…</p></div>`;
  const rows=PAPL.map(r=>{const left=Math.max(0,30-Math.floor((Date.now()-new Date(r.borrado_en))/864e5));
    return `<tr><td><b>${esc(r.nombre||'(sin nombre)')}</b></td><td class="small">${esc(fmtDT(r.borrado_en))}</td><td class="small">${left} día${left===1?'':'s'}</td>
     <td style="white-space:nowrap"><button class="btn sm pri" data-a="papRestore" data-id="${esc(r.id)}">Restaurar</button><button class="btn sm ghost" data-a="papPurge" data-id="${esc(r.id)}">Eliminar definitivamente</button></td></tr>`}).join('');
  return `<div class="sec card"><div class="row sp"><h3>Papelera</h3><button class="btn sm" data-a="papReload">Actualizar</button></div>
   <p class="small muted" style="margin:0 0 8px">Los perfiles eliminados se guardan aquí 30 días, con sus registros, bienestar y actividades de Garmin. Después se borran solos.</p>
   ${PAPL.length?`<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Perfil</th><th>Eliminado</th><th>Se borra en</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted" style="margin:0">La papelera está vacía.</p>'}</div>`}
function audSection(){
  if(!AUDL||AUDL===false)return '';
  const rows=AUDL.map(r=>`<tr><td class="small" style="white-space:nowrap">${esc(fmtDT(r.cuando))}</td><td class="small">${esc(r.quien_email||'—')}</td><td class="small">${esc(r.accion)}</td><td class="small">${esc(r.objeto||'')}</td></tr>`).join('');
  return `<div class="sec card"><details><summary><b>Registro de actividad</b> <span class="small muted">(últimos ${AUDL.length})</span></summary>
   <p class="small muted">Altas y bajas de perfiles, restauraciones y cambios de rol. Se guarda un año.</p>
   ${AUDL.length?`<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Cuándo</th><th>Quién</th><th>Acción</th><th>Sobre</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted">Sin actividad todavía.</p>'}</details></div>`}
{const _vu=V.usuarios;V.usuarios=function(){const h=_vu();if(!isAdmin())return h;return h+papSection()+audSection()}}
{const _r4=render;render=function(){_r4();
  if(ME&&isAdmin()){if((TAB==='usuarios'&&PREVTAB!=='usuarios')||(!P&&PAPL===null))loadPapAud();
    /* sin ningún perfil (p. ej. tras eliminar el último) la papelera se ve en la pantalla de bienvenida */
    if(!P&&PAPL&&PAPL.length)$('#main').insertAdjacentHTML('beforeend',papSection())}
  PREVTAB=TAB;privMenuUI()}}
A.papReload=()=>loadPapAud();
A.papRestore=d=>{const r=(PAPL||[]).find(x=>x.id===d.id);if(!r)return;
  confirmM('Restaurar perfil',`Se recuperará «${r.nombre||'(sin nombre)'}» con todos sus datos.`,async()=>{setSt('Restaurando…');
    const {error}=await sb.rpc('restaurar_perfil',{p_id:r.id});
    if(error){setSt('No se pudo restaurar');modal('No se pudo restaurar',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}
    await A.refresh();await loadPapAud();setSt('Guardado')},'Restaurar')};
A.papPurge=d=>{const r=(PAPL||[]).find(x=>x.id===d.id);if(!r)return;
  confirmM('Eliminar definitivamente',`«${r.nombre||'(sin nombre)'}» y todos sus datos se borrarán para siempre. No se puede deshacer.`,async()=>{
    const {error}=await sb.from('papelera').delete().eq('id',r.id);if(error){setSt('No se pudo eliminar');return}await loadPapAud()},'Eliminar para siempre')};
/* tras eliminar un perfil, refrescar la papelera */
{const _pd=A.profDel;A.profDel=d=>{_pd(d);setTimeout(()=>{if(ME&&isAdmin()&&(TAB==='usuarios'||!P))loadPapAud()},2500)}}

/* ---------- Acciones disponibles también sin perfil activo (app09 solo deja pasar unas pocas) ---------- */
document.addEventListener('click',e=>{if(P)return;const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;
  if(!['privacy','papRestore','papPurge','papReload'].includes(a)||!A[a])return;if(el.tagName==='BUTTON')e.preventDefault();A[a](el.dataset)});

/* ---------- Menú: Privacidad y mis datos ---------- */
function privMenuUI(){const m=$('#topMenu');if(!m)return;let b=$('#privBtn');
  if(!b){b=document.createElement('button');b.id='privBtn';b.className='tb';b.dataset.a='privacy';b.textContent='Privacidad y mis datos';const ref=$('#refBtn');m.insertBefore(b,ref||null)}
  b.style.display=ME?'':'none'}
