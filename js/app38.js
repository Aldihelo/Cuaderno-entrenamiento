"use strict";
/* ============ ASCENDR · módulo 38 (v5.01): pantalla de inicio y biblioteca propia ============
   1. Pantalla de inicio (quien trabaja en los dos apartados: administrador, readaptador y clientes con perfil de
      entrenamiento y ficha de paciente): dos tarjetas, Entrenamiento y Fisioterapia. Se abre siempre el último apartado
      elegido (PREFS.modo, en la tabla preferencias, y localStorage «ascendr.modo»); el botón de inicio, junto a la campana,
      vuelve a la pantalla de inicio. Sustituye al conmutador de la v4.01.
   2. Biblioteca propia (SQL 20261217_16): ejercicios, test y lesiones con propietario. El profesional sin biblioteca elige al
      entrar «Empezar con la de <administrador>» (copia) o «Empezar en blanco» (rpc iniciar_biblioteca); en el Repositorio,
      «Traer novedades» copia lo que le falte de la del administrador. Usa REALROL, MODO, PACS, FEJE y canSwitch() de app37.js. */
let HOME=false,BIBLIO=null,BASE=null;
const canModo=()=>!!ME&&!GUEST&&(canSwitch()||(REALROL==='deportista'&&Object.keys(S.profiles||{}).length>0&&(PACS||[]).some(p=>p.user_id===ME.id&&!(p.deportista_id&&S.profiles[p.deportista_id])))); /* v5.03: si su ficha está enlazada a su perfil, la terapia va dentro del entrenamiento (app40) */
ICO.home='<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>';
ICO.dumb='<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>';
ICO.cross='<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>';

/* ---------- último apartado: por cuenta (preferencias) y en el dispositivo ---------- */
function modoGuardado(){const p=typeof PREFS!=='undefined'&&PREFS&&PREFS.modo;if(p==='ent'||p==='fis')return p;try{const l=localStorage.getItem('ascendr.modo');if(l==='ent'||l==='fis')return l}catch(e){}return null}
function modoGuardar(m){try{localStorage.setItem('ascendr.modo',m)}catch(e){}if(typeof PREFS!=='undefined'&&PREFS&&PREFS.modo!==m){PREFS.modo=m;if(typeof prefsSave==='function')prefsSave()}}
{const _al=afterLogin;afterLogin=async function(user){HOME=false;BIBLIO=null;BASE=null;await _al(user);
  if(canModo()){const m=modoGuardado();if(m)MODO=m;else HOME=true}
  render();bibliotecaCheck()}}
{const _m=A.modo;A.modo=d=>{HOME=false;const m=d.v==='fis'?'fis':'ent';modoGuardar(m);if(m==='fis'){FTOP='pacientes';FIS.pac=null}return _m(d)}}
{const _lo=A.logout;A.logout=async(...a)=>{HOME=false;BIBLIO=null;BASE=null;return _lo(...a)}}
function irInicio(){HOME=true;const pn=$('#notifPanel');if(pn)pn.hidden=true;render();window.scrollTo(0,0)}
document.addEventListener('click',e=>{if(e.target.closest('#homeBtn')){e.preventDefault();irInicio()}});

/* ---------- pantalla de inicio ---------- */
function homeView(){const dep=REALROL==='deportista';
  const profs=Object.values(S.profiles||{}).filter(p=>!p.archivado);const pacs=(PACS||[]).filter(p=>!p.archivado&&(dep?p.user_id===ME.id:p.user_id!==ME.id));
  const sinVer=(FEJE||[]).filter(e=>!e.visto&&pacs.some(p=>p.id===e.paciente_id)).length;
  const card=(m,icon,t,lines,acc)=>`<button type="button" class="hcard" data-a="modo" data-v="${m}" style="--hc:${acc}"><span class="hico">${ic(icon)}</span><span class="ht">${t}</span><span class="hl">${lines.filter(Boolean).map(esc).join('<br>')}</span><span class="hgo">Entrar ›</span></button>`;
  const ent=dep?['Tu plan, tus sesiones y tu evolución']:[`${profs.length} deportista${profs.length===1?'':'s'}`];
  const fis=dep?['Los ejercicios que te ha pautado tu fisioterapeuta']:[`${pacs.length} paciente${pacs.length===1?'':'s'}`,sinVer?`${sinVer} sesión${sinVer===1?'':'es'} sin revisar`:''];
  return `<h1>¿Dónde quieres trabajar?</h1><p class="lead">Se abrirá siempre el último apartado que elijas. Para volver aquí, pulsa ${ic('home')} junto a la campana.</p>
   <div class="sec hgrid">${card('ent','dumb',dep?'Mi entrenamiento':'Entrenamiento',ent,'var(--gold)')}${card('fis','cross',dep?'Mis ejercicios':'Fisioterapia',fis,'#5cc8b4')}</div>`}
function homeBtnUI(){const show=canModo()&&!HOME;let b=$('#homeBtn');const nw=$('#notifW')||$('.menuw');
  if(!b&&nw){nw.insertAdjacentHTML('beforebegin',`<button class="tb" id="homeBtn" type="button" title="Inicio: elegir Entrenamiento o Fisioterapia" aria-label="Inicio: elegir Entrenamiento o Fisioterapia">${ic('home')}</button>`);b=$('#homeBtn')}
  if(b)b.style.display=show?'':'none'}
{const _r=render;render=function(){
  if(ME&&!GUEST&&HOME&&canModo()){_r();const t=$('#tabs');if(t)t.innerHTML='';['#profSel','#viewBtn'].forEach(q=>{const x=$(q);if(x)x.style.display='none'});const m=$('#main');if(m){AFTER.length=0;m.innerHTML=homeView()}}
  else _r();
  document.querySelectorAll('#tabs .modosw').forEach(x=>x.remove());
  try{homeBtnUI()}catch(e){console.error(e)}}}

/* ---------- biblioteca propia ---------- */
async function bibliotecaCheck(){if(!isPro()||!sb)return;try{const {data,error}=await sb.from('bibliotecas').select('origen').eq('usuario_id',ME.id).maybeSingle();if(error)throw error;BIBLIO=data?data.origen:'';
  if(!BIBLIO&&REALROL!=='admin')bibliotecaElegir()}catch(e){console.warn('biblioteca',e&&e.message);BIBLIO=null}}
async function baseLoad(){if(BASE)return BASE;try{const {data}=await sb.rpc('biblioteca_base');BASE=data||{}}catch(e){BASE={}}return BASE}
async function bibliotecaElegir(){const b=await baseLoad();const quien=b.nombre?`de ${esc(b.nombre)}`:'del administrador';
  const cnt=[b.ejercicios!=null?`${b.ejercicios} ejercicios`:'',b.tests!=null?`${b.tests} test`:'',b.lesiones!=null?`${b.lesiones} lesiones con sus protocolos`:''].filter(Boolean).join(', ');
  modal('Tu biblioteca',`<p>Ejercicios, test y lesiones: cada profesional tiene los suyos y los edita sin cambiar los de nadie. ¿Cómo quieres empezar?</p>
   <div class="hgrid" style="margin-top:6px"><button type="button" class="hcard" data-bib="copia" style="--hc:var(--gold)"><span class="ht">Con la biblioteca ${quien}</span><span class="hl">Una copia para ti${cnt?': '+cnt:''}. Podrás cambiarla y, más adelante, traer lo nuevo que añada.</span></button>
   <button type="button" class="hcard" data-bib="blanco" style="--hc:#a6a7ad"><span class="ht">En blanco</span><span class="hl">Empiezas sin nada y vas creando lo tuyo. Siempre podrás traer lo ${quien}.</span></button></div><p class="small" id="bibX" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Decidir más tarde'}])}
async function bibliotecaIniciar(modo){const {data,error}=await sb.rpc('iniciar_biblioteca',{p_modo:modo});if(error){return error.message||'No se pudo preparar la biblioteca'}
  BIBLIO=modo==='novedades'?(BIBLIO||'copia'):modo;await Promise.all([loadRepo(),loadCat()]);const d=data||{};
  const n=(d.ejercicios||0)+(d.tests||0)+(d.lesiones||0)+(d.diferenciales||0);
  toast(modo==='blanco'?'Biblioteca en blanco: ya puedes crear lo tuyo':n?`Añadido a tu biblioteca: ${d.ejercicios||0} ejercicios, ${d.tests||0} test y ${d.lesiones||0} lesiones${d.diferenciales?` (y ${d.diferenciales} cuadros de diagnóstico diferencial)`:''}`:'Ya tenías todo: no hay novedades');render();return null}
document.addEventListener('click',async e=>{const c=e.target.closest('[data-bib]');if(!c)return;e.preventDefault();const box=c.closest('.modal');box.querySelectorAll('[data-bib]').forEach(x=>x.disabled=true);
  const err=await bibliotecaIniciar(c.dataset.bib);if(err){const x=box.querySelector('#bibX');if(x)x.textContent=err;box.querySelectorAll('[data-bib]').forEach(x=>x.disabled=false);return}
  const root=$('#modalRoot');if(root)root.innerHTML=''});
A.bibNovedades=async()=>{if(!BIBLIO){bibliotecaElegir();return}const b=await baseLoad();confirmM('Traer novedades',`Se copiarán a tu biblioteca los ejercicios, test y lesiones ${b.nombre?'de '+b.nombre:'del administrador'} que aún no tengas (por nombre). Lo tuyo no cambia.`,async()=>{const err=await bibliotecaIniciar('novedades');if(err)toast(err)},'Traer')};
A.bibElegir=()=>bibliotecaElegir();
{const _rv=V.repositorio;V.repositorio=()=>{const h=_rv();if(!isPro()||REALROL==='admin'||(typeof ASATH!=='undefined'&&ASATH))return h;
  const bar=`<div class="sec bibbar"><span class="small">${BIBLIO===''||BIBLIO==null?'Aún no has elegido cómo empezar tu biblioteca.':BIBLIO==='blanco'?'Tu biblioteca: empezaste en blanco.':'Tu biblioteca: empezaste con una copia.'} Lo que cambies aquí solo cambia en la tuya.</span>${BIBLIO?'<button class="btn sm" data-a="bibNovedades">Traer novedades</button>':'<button class="btn sm pri" data-a="bibElegir">Elegir cómo empezar</button>'}</div>`;
  const i=h.indexOf('<div class="sec chips">');return i<0?bar+h:h.slice(0,i)+bar+h.slice(i)}}

/* ---------- repositorio sin perfiles de entrenamiento (p. ej., un entrenador nuevo que prepara su biblioteca) ---------- */
{const _r=render;render=function(){_r();if(ME&&!P&&!GUEST&&!HOME&&MODO!=='fis'&&TAB==='repositorio'&&isPro()){const m=$('#main');if(m){AFTER.length=0;m.innerHTML=V.repositorio();AFTER.forEach(f=>{try{f()}catch(err){console.error(err)}})}}}}
document.addEventListener('click',e=>{if(P||GUEST||!ME||MODO==='fis'||!isPro())return;const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;
  const repoGo=a==='go'&&el.dataset.v==='repositorio';if(!repoGo&&!(TAB==='repositorio'&&el.closest('#main')))return;const f=A[a];if(!f)return;if(el.tagName==='BUTTON')e.preventDefault();f(el.dataset)});

/* ---------- fisioterapia: el repositorio pasa al menú (Ejercicios, Tests y Lesiones de su biblioteca) ---------- */
fisRepo=function(){return V.repositorio()};
{const _g=A.go;A.go=d=>{if(MODO==='fis'&&d.v==='repositorio'){FTOP='repo';FIS.pac=null;render();window.scrollTo(0,0);return}return _g(d)}}
{const _g=A.tGo;A.tGo=d=>{if(MODO!=='fis')return _g(d);FTOP='repo';FIS.pac=null;RUI().repoTab='tests';TOPEN.add(d.id);TFILT='todos';TQ='';render();setTimeout(()=>{const el=document.getElementById('tc_'+d.id);if(el)el.scrollIntoView({block:'center'})},30)}}
{const _g=A.lGo;A.lGo=d=>{if(MODO!=='fis')return _g(d);FTOP='repo';FIS.pac=null;RUI().repoTab='les';LDRAFT=null;LOPEN.add(d.id);LQ='';render();setTimeout(()=>{const el=document.getElementById('lc_'+d.id);if(el)el.scrollIntoView({block:'center'})},30)}}
{const _r=render;render=function(){_r();if(MODO==='fis')document.querySelectorAll('#tabs a[data-a="fTop"][data-v="repo"]').forEach(a=>a.remove())}}
