"use strict";
/* ============ ASCENDR · módulo 30 ============
   - Ejercicio de cada fila: casilla visible para escribir (con sugerencias del repositorio) y botón «Buscar».
     En el buscador, si no existe, «Crear …»: se añade al repositorio y se usa (o solo se usa en esta sesión).
     v4.01: la búsqueda es solo una lupa junto al ejercicio; si no está en el repositorio, se propone al guardar.
   - Iconos de línea (SVG) en lugar de emojis: buscar, notificaciones (campana) y los avisos del calendario. */

/* ---------- iconos ---------- */
const ICO={
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  msg:'<path d="M21 12a8 8 0 0 1-11.8 7L4 20.5l1.5-5A8 8 0 1 1 21 12Z"/>',
  down:'<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
  cal:'<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>'};
const ic=(k,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;
const EMO={'🔔':'bell','🔍':'search','💬':'msg','📉':'down'};
/* cambia los emojis de buscar y avisos por iconos en lo que se pinta (vista, ventanas y cabecera) */
function iconify(root){if(!root)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>/[🔔🔍💬📉]/u.test(n.nodeValue)&&!n.parentElement.closest('textarea,input,select,option,.coms,.com')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  const L=[];while(w.nextNode())L.push(w.currentNode);
  L.forEach(n=>{const parts=n.nodeValue.split(/([🔔🔍💬📉])/u);if(parts.length<2)return;const f=document.createDocumentFragment();
    parts.forEach(p=>{if(EMO[p]){const s=document.createElement('span');s.className='icw';s.innerHTML=ic(EMO[p]);f.appendChild(s)}else if(p)f.appendChild(document.createTextNode(p))});n.replaceWith(f)})}
let ICT=0;const icObs=new MutationObserver(()=>{if(ICT)return;ICT=requestAnimationFrame(()=>{ICT=0;['#main','#modalRoot','header.top'].forEach(s=>iconify($(s)));document.querySelectorAll('.nic').forEach(n=>{if(n.textContent.trim()==='📅')n.innerHTML=ic('cal')})})});
icObs.observe(document.body,{childList:true,subtree:true,characterData:true});

/* ---------- ejercicio: escribir, buscar o crear ---------- */
{const _ne=nameExtras;nameExtras=function(html,admin){
  const m=html.match(/<input class="ti (?:xw|w)" list="exList" data-b="([^"]+)\.name" value="([^"]*)">/);if(!m)return _ne(html,admin);
  const path=m[1],nm=unesc(m[2]).trim();let h=_ne(html,admin);
  h=h.replace(m[0],m[0].replace('class="ti ','class="ti exn ').replace(/>$/,` placeholder="Escribe o busca un ejercicio" autocomplete="off" aria-label="Ejercicio">`));
  h=h.replace(/<button class="btn sm ghost" style="min-height:2[46]px;padding:0 6px" data-a="repoPick" data-p="([^"]+)"[^>]*>🔍 buscar<\/button>/g,(a,p)=>`<button class="btn sm ghost exsb" data-a="repoPick" data-p="${p}" title="Buscar en el repositorio" aria-label="Buscar en el repositorio">${ic('search')}</button>`);
  /* v4.01: sin «Añadir ahora»; al guardar se propone añadirlo al repositorio */
  if(nm&&!repoFind(nm))h=h.replace('No está en el repertorio · se te propondrá añadirlo al guardar · ','<span>No está en el repositorio · se propondrá añadirlo al guardar</span> ');
  return h}}
A.repoPick=d=>{const it=getP(P,d.p);if(!it)return;const can=isAdmin();
  const list=q=>{const k=nk(q||'');const L=REPO.filter(r=>!k||nk(r.nombre+' '+r.descripcion).includes(k)).slice(0,60);const exact=k&&REPO.some(r=>nk(r.nombre)===k);
    const make=q.trim()&&!exact?`<div class="exnew"><div class="small muted">«${esc(q.trim())}» no está en el repositorio</div><div class="row" style="gap:6px">
      ${can?`<button class="btn sm pri" data-new="repo">${ic('plus')} Crear y añadir al repositorio</button>`:''}<button class="btn sm" data-new="only">Usar solo aquí</button></div></div>`:'';
    return make+(L.map(r=>`<button class="btn" style="justify-content:flex-start;text-align:left;width:100%" data-pick="${r.id}"><span><b>${esc(r.nombre)}</b>${r.video?' <span class="small muted">▶</span>':''}${r.descripcion?`<br><span class="small muted">${esc(r.descripcion.slice(0,90))}</span>`:''}</span></button>`).join('')||(make?'':'<p class="small muted" style="margin:0">El repositorio está vacío. Escribe el nombre para crear el ejercicio.</p>'))};
  modal('Buscar o crear un ejercicio',`<input class="inp" id="pkQ" type="search" placeholder="Escribe el nombre del ejercicio" autocomplete="off" value="${esc(it.name||'')}"><p class="small" id="pkE" style="margin:0;color:var(--bad)"></p><div class="plist" id="pkL" style="display:grid;gap:6px;max-height:50vh;overflow:auto">${list(it.name||'')}</div>`,[{l:'Cerrar'}]);
  const box=$('#modalRoot');const q=box.querySelector('#pkQ');q.focus();q.select();q.addEventListener('input',()=>{box.querySelector('#pkL').innerHTML=list(q.value);box.querySelector('#pkE').textContent=''});
  const use=n=>{box.innerHTML='';mut(()=>{getP(P,d.p).name=n})};
  q.addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const v=q.value.trim();if(!v)return;const r=repoFind(v);if(r)use(r.nombre);else box.querySelector('[data-new]')?.click()});
  box.querySelector('#pkL').addEventListener('click',async ev=>{const b=ev.target.closest('[data-pick],[data-new]');if(!b)return;
    if(b.dataset.pick){const r=REPO.find(x=>x.id===b.dataset.pick);if(r)use(r.nombre);return}
    const v=q.value.trim();if(!v)return;if(b.dataset.new==='only'){use(v);return}
    b.disabled=true;const err=await repoInsert({nombre:v});if(err){b.disabled=false;box.querySelector('#pkE').textContent=err;return}const r=repoFind(v);use(r?r.nombre:v)})};
