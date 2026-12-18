"use strict";
/* ============ ASCENDR · módulo 41 (v5.04): arranque más rápido ============
   Envoltorio exterior de afterLogin: mientras se cargan los datos (BOOTING) muestra «Cargando…», no repinta la pantalla
   (render() solo anota que hay que pintar) y espera a que terminen a la vez todas las cargas lanzadas con bootJob/bootDo
   (repositorio, test y lesiones, clases, tipos de bloque, tipos, resumen del fisio). Al acabar pinta una sola vez.
   Va justo antes de app09.js (arranque) para ser el envoltorio más externo. */
let BOOTPEND=false;
function bootSplash(){const m=$('#main'),t=$('#tabs');if(t)t.innerHTML='';if(m)m.innerHTML='<div class="bootsplash" role="status" aria-live="polite"><span class="bootspin" aria-hidden="true"></span><span>Cargando tus datos…</span></div>'}
{const _r=render;render=function(){if(BOOTING){BOOTPEND=true;return}return _r()}}
/* Consultas que el inicio hace siempre, una detrás de otra en módulos distintos: se piden todas a la vez al empezar y,
   cuando cada módulo hace la misma consulta (misma tabla y mismos filtros), recibe la respuesta ya pedida. Solo durante
   el arranque; el resto de consultas (y cualquier escritura) van al servidor como siempre. */
const BOOTMEMO=new Map();let SBFROM=null;
function qRec(t,real){const calls=[];let done=null;
  const run=()=>{if(done)return done;const key=t+JSON.stringify(calls);const hit=BOOTMEMO.get(key);if(hit){BOOTMEMO.delete(key);return done=hit}
    let b=real(t);for(const [m,a] of calls)b=b[m](...a);return done=new Promise((res,rej)=>b.then(res,rej))};
  const px=new Proxy(function(){},{get(_,k){if(k==='then')return (a,b)=>run().then(a,b);if(k==='catch'||k==='finally')return (...a)=>run()[k](...a);
    if(k==='__calls')return calls;return (...a)=>{calls.push([k,a]);return px}}});return px}
function bootPrefetch(uid){if(!sb||!SBFROM)return;
  const L=[['usuarios',q=>q.select('rol').eq('id',uid).maybeSingle()],['preferencias',q=>q.select('datos').eq('user_id',uid).maybeSingle()],
    ['consentimientos',q=>q.select('version').eq('user_id',uid).eq('version',PRIV_VER).maybeSingle()],['usuarios',q=>q.select('rol,nombre,email').eq('id',uid).maybeSingle()],
    ['deportistas',q=>q.select('*').order('creado')],['deportistas',q=>q.select('id,entrenador_id')],['pacientes',q=>q.select('*').order('nombre')],
    ['fisio_ejecuciones',q=>q.select('*').order('creado',{ascending:false}).range(0,499)],['bibliotecas',q=>q.select('origen').eq('usuario_id',uid).maybeSingle()]];
  L.forEach(([t,f])=>{const calls=[];const rec=new Proxy({},{get(_,k){return (...a)=>{calls.push([k,a]);return rec}}});f(rec);const key=t+JSON.stringify(calls);
    let b=SBFROM(t);for(const [m,a] of calls)b=b[m](...a);BOOTMEMO.set(key,new Promise((res,rej)=>b.then(res,rej)))})}
{const _al=afterLogin;afterLogin=async function(user){BOOTING=true;BOOTPEND=false;BOOTJOBS.length=0;bootSplash();
  BOOTMEMO.clear();if(sb&&user&&user.id){SBFROM=sb.from.bind(sb);try{bootPrefetch(user.id);sb.from=t=>qRec(t,SBFROM)}catch(e){console.warn('precarga',e);sb.from=SBFROM}}
  try{await _al(user);await Promise.all(BOOTJOBS.splice(0))}catch(e){console.error(e)}
  finally{BOOTING=false;if(SBFROM){sb.from=SBFROM;SBFROM=null}BOOTMEMO.clear()}
  render()}}

/* Red de seguridad: si la versión publicada (APP_VER de js/app31.js en el servidor) no es la que está abierta y el service
   worker no lo ha detectado (por ejemplo, si al publicar no se cambió VERSION en sw.js), se borran las copias de otras
   versiones y sale el aviso «Actualizar», que recarga la app desde la red. Una vez por sesión, unos segundos después de entrar. */
let VCHK=false;
async function versionCheck(){if(VCHK||!('caches' in window)||location.protocol==='file:'||(typeof navigator!=='undefined'&&navigator.onLine===false))return;VCHK=true;
  try{const r=await fetch('js/app31.js?vchk='+Date.now(),{cache:'no-store'});if(!r.ok)return;const m=/const APP_VER='([^']+)'/.exec(await r.text());if(!m||m[1]===APP_VER)return;
    const ks=await caches.keys();await Promise.all(ks.filter(k=>k.startsWith('ascendr-')&&k!=='ascendr-'+m[1]).map(k=>caches.delete(k)));if(typeof updBan==='function')updBan()}catch(e){console.warn('versión',e&&e.message)}}
{const _al=afterLogin;afterLogin=async function(user){await _al(user);setTimeout(versionCheck,8000)}}
