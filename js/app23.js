"use strict";
/* ============ ASCENDR · módulo 23: qué ve el deportista en Evolución y tests asignados ============
   - P.evoOcultos = {clave:true}: apartados de Evolución que el deportista no ve (por defecto, todos visibles).
     Claves: f.ej, f.man, f.reg, r.vel, r.ef, r.km, r.cmp, r.hist, r.vam, r.rec y «mr:<id>» por registro manual.
     Los tests usan P.testOcultos (módulo 21).
   - El entrenador ve un banner plegable «Qué ve <nombre> en Evolución» con interruptores y plantillas (Todo,
     Lo esencial, Nada). Lo oculto le aparece atenuado con «Oculto al deportista»; el deportista no lo ve.
   - P.testAsig = [testId]: tests asignados a mano. La lista de tests del panel = los de su lesión + asignados +
     los que ya tienen resultados. «+ Asignar test» abre el catálogo; ✕ o desmarcar quita la asignación.
     Los asignados se sugieren primero en «+ Test» del microciclo. */

const VIS_BASE=[['Fuerza',[['f.ej','RM','RM estimado de los ejercicios marcados «RM», historial y perfil carga-velocidad'],['f.man','Registros manuales',''],['f.reg','Registro de lo realizado','sesiones y similitud']]],
  ['Resistencia',[['r.vel','Velocidad y FC',''],['r.ef','Eficiencia',''],['r.km','Km por día y por semana',''],['r.cmp','Comparar sesiones de Garmin',''],['r.hist','Histórico',''],['r.vam','Evolución de la VAM',''],['r.rec','Recuperación de la FC','tiempo hasta 130 ppm']]]];
const VIS_ESENCIAL_OFF=['f.reg','r.ef','r.cmp','r.hist'];
const RCH={vel:'r.vel',ef:'r.ef',day:'r.km',week:'r.km',cmp:'r.cmp'};
const evoHid=k=>!!(P&&P.evoOcultos&&P.evoOcultos[k]);
/* ---------- tests del deportista ---------- */
const testName=id=>((typeof TESTS!=='undefined'?TESTS:[]).find(t=>t.id===id)||{}).nombre;
function athTests(){const M=new Map();const add=(k,nm,orig)=>{if(!k)return;if(!M.has(k))M.set(k,{k,nm:nm||testName(k)||k,orig})};
  (P.les||[]).filter(l=>!l.alta).forEach(l=>(l.fases||[]).forEach(f=>(f.tests||[]).forEach(id=>add(id,testName(id),'Lesión · '+(f.nombre||'fase')))));
  (P.testAsig||[]).forEach(id=>add(id,testName(id),'Asignado'));
  testResults().forEach(x=>add(testKey(x.t),x.t.nombre,'Con resultados'));
  return [...M.values()]}
const lesTestIds=()=>new Set((P.les||[]).filter(l=>!l.alta).flatMap(l=>(l.fases||[]).flatMap(f=>f.tests||[])));
{const _st=suggestedTests;suggestedTests=function(){const s=_st();(P.testAsig||[]).forEach(id=>s.add(id));return s}}
A.testAsigOpen=()=>{if(!TESTS.length){modal('Sin tests','<p>Crea antes los tests en Repositorio › Tests.</p>',[{l:'Vale',pri:true}]);return}
  const les=lesTestIds(),asg=new Set(P.testAsig||[]);
  modal(`Asignar test a ${P.name}`,`<p class="small muted" style="margin:0">Elige del catálogo (Repositorio › Tests). Los de su lesión ya están incluidos; para quitarlos, edita la fase de la lesión.</p>
   <input class="inp" id="taQ" placeholder="Buscar test…" aria-label="Buscar test">
   <div id="taL" style="display:grid;gap:2px;max-height:45vh;overflow:auto">${TESTS.map(t=>{const l=les.has(t.id);return `<label class="row tarow" data-n="${esc(nk(t.nombre))}" style="gap:10px;padding:6px 4px;border-bottom:1px solid var(--line)"><input type="checkbox" class="ck" data-id="${esc(t.id)}" ${l||asg.has(t.id)?'checked':''} ${l?'disabled':''}><span style="flex:1">${esc(t.nombre)}${t.bilateral?' <span class="small muted">(por lado)</span>':''}</span>${l?'<span class="small muted">De su lesión</span>':asg.has(t.id)?'<span class="small muted">Asignado</span>':''}</label>`}).join('')}</div>
   <label class="row" style="gap:8px"><input type="checkbox" class="ck" id="taVis" checked> <span class="small">Los nuevos, visibles para el deportista en Rendimiento</span></label>`,
   [{l:'Cancelar'},{l:'Guardar',pri:true,f:box=>{const sel=[...box.querySelectorAll('#taL input[data-id]:not([disabled])')].filter(x=>x.checked).map(x=>x.dataset.id);const vis=box.querySelector('#taVis').checked;
     const nuevos=sel.filter(id=>!asg.has(id));mut(()=>{P.testAsig=sel;if(!vis){P.testOcultos=P.testOcultos||{};nuevos.forEach(id=>{P.testOcultos[id]=true})}})}}]);
  const q=$('#taQ');if(q)q.addEventListener('input',()=>{const v=nk(q.value);document.querySelectorAll('#taL .tarow').forEach(r=>{r.style.display=!v||r.dataset.n.includes(v)?'':'none'})})};
A.testAsigDel=d=>{const id=d.k;confirmM('Quitar test asignado',`Se quitará «${testName(id)||id}» de los tests asignados a ${P.name}. Sus resultados ya registrados se conservan.`,()=>mut(()=>{P.testAsig=(P.testAsig||[]).filter(x=>x!==id)}),'Quitar')};

/* ---------- panel del entrenador ---------- */
function visKeys(){const k=VIS_BASE.flatMap(g=>g[1].map(x=>x[0]));manRegs().forEach(r=>k.push('mr:'+r.id));return k}
function visState(){const keys=visKeys(),tests=athTests();const hk=keys.filter(evoHid),ht=tests.filter(t=>testOculto(t.k));const tot=keys.length+tests.length,vis=tot-hk.length-ht.length;
  let plant='personalizada';if(!hk.length&&!ht.length)plant='Todo';else if(vis===0)plant='Nada';else if(!ht.length&&hk.length===VIS_ESENCIAL_OFF.length&&VIS_ESENCIAL_OFF.every(evoHid))plant='Lo esencial';return {tot,vis,plant}}
A.visTog=()=>{P.ui.visOpen=!P.ui.visOpen;touch('__meta');render()};
A.visSet=d=>{const k=d.k;mut(()=>{P.evoOcultos=P.evoOcultos||{};if(P.evoOcultos[k])delete P.evoOcultos[k];else P.evoOcultos[k]=true})};
A.visPreset=d=>{mut(()=>{const o={};P.testOcultos=P.testOcultos||{};const tests=athTests();
  if(d.v==='nada'){visKeys().forEach(k=>o[k]=true);tests.forEach(t=>{P.testOcultos[t.k]=true})}
  else{tests.forEach(t=>{delete P.testOcultos[t.k]});if(d.v==='esencial')VIS_ESENCIAL_OFF.forEach(k=>o[k]=true)}P.evoOcultos=o})};
const vsw=(on,act,k,lab,sub,extra)=>`<div class="vsw"><button type="button" class="tg ${on?'on':''}" role="switch" aria-checked="${on}" data-a="${act}" data-k="${esc(k)}" aria-label="${esc(lab)}: ${on?'visible':'oculto'} para el deportista"><i></i></button><span style="flex:1"><b>${esc(lab)}</b>${sub?`<span class="small muted"> · ${esc(sub)}</span>`:''}</span>${extra||''}</div>`;
function visPanel(){const st=visState();const open=!!P.ui.visOpen;
  const ban=`<button type="button" class="vban ${open?'op':''}" data-a="visTog" aria-expanded="${open}" aria-controls="visPanel"><span aria-hidden="true" style="font-size:20px">👁</span><span><span class="ttl">Qué ve ${esc(P.name)} en Rendimiento</span><br><span class="small muted">${st.vis} de ${st.tot} apartados visibles · ${st.plant==='personalizada'?'selección personalizada':'plantilla «'+st.plant+'»'}</span></span><span class="chev">${open?'Ocultar opciones ▴':'Mostrar opciones ▾'}</span></button>`;
  if(!open)return `<div id="visWrap">${ban}</div>`;
  const regs=manRegs();const tests=athTests();
  const grp=(t,items,btn)=>`<div class="vgrp"><div class="row sp" style="margin-bottom:6px"><div class="vgt">${t}</div>${btn||''}</div>${items.join('')}</div>`;
  const fz=VIS_BASE[0][1].map(([k,l,s])=>vsw(!evoHid(k),'visSet',k,l,s)+(k==='f.man'&&regs.length?`<div class="vsub">${regs.map(r=>vsw(!evoHid('mr:'+r.id),'visSet','mr:'+r.id,r.nombre,'')).join('')}</div>`:''));
  const rs=VIS_BASE[1][1].map(([k,l,s])=>vsw(!evoHid(k),'visSet',k,l,s));
  const ts=tests.length?tests.map(t=>vsw(!testOculto(t.k),'testVis',t.k,t.nm,'',`<span class="orig ${t.orig==='Asignado'?'o-asg':t.orig.startsWith('Lesión')?'o-les':'o-res'}">${esc(t.orig)}</span>${t.orig==='Asignado'?`<button class="btn sm ghost" data-a="testAsigDel" data-k="${esc(t.k)}" aria-label="Quitar ${esc(t.nm)} de los tests asignados">✕</button>`:''}`)):[`<p class="small muted" style="margin:0">Sin tests todavía.</p>`];
  return `<div id="visWrap">${ban}<div class="vpanel" id="visPanel"><div class="row sp" style="margin-top:8px"><p class="small muted" style="margin:0">Solo cambia lo que ve el deportista; tú lo sigues viendo todo (lo oculto, atenuado y con «Oculto al deportista»).</p>
   <div class="row"><span class="small muted">Plantillas:</span><button class="btn sm ${st.plant==='Todo'?'pri':''}" data-a="visPreset" data-v="todo">Todo</button><button class="btn sm ${st.plant==='Lo esencial'?'pri':''}" data-a="visPreset" data-v="esencial">Lo esencial</button><button class="btn sm ${st.plant==='Nada'?'pri':''}" data-a="visPreset" data-v="nada">Nada</button><button class="btn sm" data-a="viewAs">Vista deportista</button></div></div>
   <div class="vgrid">${grp('Fuerza',fz)}${grp('Resistencia',rs)}${grp('Tests de readaptación',ts.concat([`<p class="small muted" style="margin:8px 0 0">Los de su lesión, los asignados y los que ya tienen resultados.</p>`]),'<button class="btn sm pri" data-a="testAsigOpen">+ Asignar test</button>')}</div></div></div>`}

/* ---------- aplicar la visibilidad a Evolución ---------- */
function athVisible(){const regs=manRegs();const f=!evoHid('f.ej')||!evoHid('f.reg')||(!evoHid('f.man')&&(!regs.length||regs.some(r=>!evoHid('mr:'+r.id))));
  const r=VIS_BASE[1][1].some(([k])=>!evoHid(k));const t=testResults().some(x=>!testOculto(testKey(x.t)));return {f,r,t}}
{const _ev=V.evolucion;V.evolucion=()=>{const ed=canEdit();
  if(!ed){const v=athVisible();if(!v.f&&v.r&&(P.ui.evoTab||'fuerza')==='fuerza')P.ui.evoTab='resistencia';if(!v.r&&v.f&&P.ui.evoTab==='resistencia')P.ui.evoTab='fuerza';
    const ok=Object.keys(RCH).filter(m=>!evoHid(RCH[m]));if(ok.length&&!ok.includes(P.ui.resChart||'vel'))P.ui.resChart=ok[0]}
  const h=_ev();const tpl=document.createElement('template');tpl.innerHTML=h;const c=tpl.content;
  c.querySelectorAll('.tvisbox').forEach(x=>x.remove());
  /* agrupar el histórico de resistencia */
  const hh=[...c.querySelectorAll('h2')].find(x=>x.textContent.trim()==='Histórico');
  if(hh){const top=hh.closest('.sec');if(top&&top.parentNode){const w=document.createElement('div');w.id='resHist';top.parentNode.insertBefore(w,top);let n=top.nextElementSibling;w.appendChild(top);
    while(n&&!n.classList.contains('sec')){const nx=n.nextElementSibling;w.appendChild(n);n=nx}}}
  const chartCard=c.querySelector('#resChart')?c.querySelector('#resChart').closest('.sec.card'):null;
  const S=[['f.ej','#evoEj'],['f.man','#manRegs'],['f.reg','#regLog'],['r.hist','#resHist'],['r.vam','#vamEvoCard'],['r.rec','#recEvo']];
  const mark=(el,k)=>{if(!el)return;if(ed){el.classList.add('hidsec');const t=el.querySelector('h2,h3');if(t)t.insertAdjacentHTML('beforeend',' <span class="hidtag">Oculto al deportista</span>')}else el.remove()};
  S.forEach(([k,sel])=>{if(evoHid(k))mark(c.querySelector(sel),k)});
  /* registros manuales uno a uno (tarjetas en el orden de manRegs) */
  const mr=c.querySelector('#manRegs');if(mr){const cards=[...mr.querySelectorAll(':scope > .grid > .card')];manRegs().forEach((r,i)=>{if(evoHid('mr:'+r.id))mark(cards[i])})}
  /* gráficas de resistencia */
  if(chartCard){const bs=[...chartCard.querySelectorAll('[data-a="resChart"]')];let left=0;bs.forEach(b=>{const k=RCH[b.dataset.v];if(k&&evoHid(k)){if(ed){b.classList.add('hidopt');b.title='Oculto al deportista'}else b.remove()}else left++});if(!ed&&!left)chartCard.remove()}
  if(!ed){const v=athVisible();const ch=c.querySelector('.sec.chips');if(ch){if(!v.f)ch.querySelector('[data-v="fuerza"]')?.remove();if(!v.r)ch.querySelector('[data-v="resistencia"]')?.remove();if(ch.querySelectorAll('[data-a="evoTab"]').length<2)ch.remove()}
    if(!v.f&&!v.r&&!v.t)return `<h1>Evolución</h1><div class="empty" style="margin-top:14px">Tu entrenador aún no ha activado nada que ver aquí.</div>`;
    return tpl.innerHTML}
  const ch=c.querySelector('.sec.chips');const html=visPanel();if(ch)ch.insertAdjacentHTML('afterend',html);else{const h1=c.querySelector('h1');if(h1)h1.insertAdjacentHTML('afterend',html)}
  return tpl.innerHTML}}
/* el deportista no ve la pestaña si no tiene nada visible */
{const _r=render;render=function(){_r();if(!P||canEdit()||!ME)return;const v=athVisible();if(v.f||v.r||v.t)return;document.querySelectorAll('#tabs a[href="#evolucion"],#tabs a[href="#rendimiento"]').forEach(a=>a.remove())}}
