"use strict";
/* ASCENDR 7.01 · Rendimiento: Valoraciones y Evolución en una sola pestaña, ordenada por capacidades
   - La pestaña «rendimiento» sustituye a «evolucion» y «valoraciones» (en TABS, ATH_TABS y TABS_ATH). Los enlaces y los
     go('evolucion'|'valoraciones') que quedan en el código llevan aquí (ALIAS y envoltorio de render).
   - La capacidad es P.ui.evoTab (fuerza | resistencia | bienestar | carga): los botones de capacidad reutilizan A.evoTab.
   - Cada capacidad junta las piezas de las vistas antiguas, que se siguen generando igual (V.evolucion y V.valoraciones),
     sin sus cabeceras ni duplicados:
       Fuerza: resumen + RM (7.03; antes «Por ejercicio»; 7.02: con el perfil carga-velocidad dentro) + Plataforma (VALD, editable) + tests + registros manuales
       Resistencia: resumen + VAM + FC y umbrales + evolución de resistencia
       Bienestar: igual. Carga: igual + «Registro de lo realizado» (antes en Fuerza).
   - Fuera: la copia en solo lectura del VALD (valdView(true)) para quien edita, la tarjeta «Ver la evolución» de VBT y la lista
     de autoevaluaciones de VBT (todo está en el historial por ejercicio).
   - Quien no edita (deportista, «ver como deportista») ve solo lo que antes veía en Evolución, con el VALD en solo lectura.
   - «+ Nueva valoración» abre un panel con lo que se puede registrar, agrupado por capacidad. */
const REND_CAPS=[['fuerza','Fuerza'],['resistencia','Resistencia'],['bienestar','Bienestar'],['carga','Carga']];
let REND_NOVALD=false;
[typeof TABS!=='undefined'?TABS:null,typeof ATH_TABS!=='undefined'?ATH_TABS:null,typeof TABS_ATH!=='undefined'?TABS_ATH:null].forEach(T=>{if(!T)return;
  let i=T.findIndex(t=>t[0]==='evolucion'||t[0]==='valoraciones');if(i<0)return;T.splice(i,1,['rendimiento','Rendimiento']);
  for(let j=T.length-1;j>=0;j--)if(T[j][0]==='evolucion'||T[j][0]==='valoraciones')T.splice(j,1)});
Object.keys(ALIAS).forEach(k=>{if(ALIAS[k][0]==='evolucion'||ALIAS[k][0]==='valoraciones')ALIAS[k][0]='rendimiento'});
ALIAS.evolucion=['rendimiento','rendSrc','evo'];ALIAS.valoraciones=['rendimiento','rendSrc','val'];
{const _r=render;render=function(){if(TAB==='evolucion'||TAB==='valoraciones'){if(P)P.ui.rendSrc=TAB==='evolucion'?'evo':'val';TAB='rendimiento';try{history.replaceState(null,'','#rendimiento')}catch(e){}}_r()}}
{const _vd=valdView;valdView=function(ro){return ro&&REND_NOVALD?'':_vd(ro)}}
{const _vt=A.valTab;A.valTab=d=>{if(TAB==='rendimiento'&&P){P.ui.valTab=d.v;P.ui.evoTab=d.v==='vam'||d.v==='umb'?'resistencia':'fuerza';touch('__meta');render()}else if(_vt)_vt(d)}}

const rendFrag=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content};
/* quita la cabecera de una vista antigua; guarda lo que sirve (botón Informe y paneles de visibilidad) */
function rendStrip(C,keep){let lead=false,past=false;[...C.children].forEach(n=>{if(n.matches('.sec.chips'))past=true;
  if(n.tagName==='H1'){n.remove();return}
  if(n.tagName==='P'&&n.classList.contains('lead')&&!lead&&!past){lead=true;n.remove();return}
  if(n.matches('.sec.chips')){n.remove();return}
  if(n.matches('h2.sub-h')){n.remove();return}
  if(n.querySelector&&n.querySelector('[data-a="repOpen"]')&&!n.classList.contains('sec')){if(!keep.rep)keep.rep=n.outerHTML;n.remove();return}
  if(n.id==='visWrap'){if(!keep.vis)keep.vis=n.outerHTML;n.remove();return}
  if(n.classList&&n.classList.contains('valsw')){if(!keep.valsw)keep.valsw=n.outerHTML;n.remove()}})}
/* una pestaña de Valoraciones; null si está oculta (la vista antigua cambiaría a otra) */
function rendVal(tab,keep){const prev=P.ui.valTab,po=VALSWOPEN;P.ui.valTab=tab;VALSWOPEN=true;const n0=AFTER.length;let h,now;try{h=V.valoraciones();now=P.ui.valTab}finally{P.ui.valTab=prev;VALSWOPEN=po}
  if(now!==tab){AFTER.length=n0;return null}const C=rendFrag(h);
  /* 7.02: los interruptores de Valoraciones pasan al panel «Qué ve…»: se guardan los de pestañas y los de los apartados de esta pestaña */
  const sw=C.querySelector('.valsw');if(sw){keep.valS=keep.valS||[];keep.valS.push([tab,[...sw.querySelectorAll('.vsw')].filter(v=>{const k=(v.querySelector('[data-k]')||{dataset:{}}).dataset.k||'';return k.startsWith('s:'+tab+':')&&(tab!=='vbt'||k==='s:vbt:Nuevo ejercicio')}).map(v=>v.outerHTML)])}
  rendStrip(C,keep);return C}
const REND_VALN={vam:'VAM',vbt:'VBT',umb:'FC y umbrales',vald:'Plataforma (VALD)'};
/* panel único: el de «Qué ve…» con un grupo más para los apartados de valoración (esos se ocultan para todos) */
function rendVis(keep){if(!keep.vis)return '';const off=Object.keys(P.ui.valOff||{}).length;const F=rendFrag(keep.vis);
  const ban=F.querySelector('.vban');const sum=ban?((ban.querySelector('.small.muted')||{}).textContent||''):'';
  if(ban){ban.insertAdjacentHTML('afterend',`<div class="rvhead"><b>Qué ve ${esc(P.name)} en Rendimiento</b><span class="small muted"> · ${esc(sum)}${off?` · ${off} valoraci${off>1?'ones ocultas':'ón oculta'} para todos`:''}</span></div>`);ban.remove()}
  const vo=P.ui.valOff||{};const tabs=VALTABS.map(([k,l])=>{const o=!!vo['t:'+k];return `<div class="vsw"><button type="button" class="tg ${o?'':'on'}" role="switch" aria-checked="${!o}" data-a="valSw" data-k="t:${k}" aria-label="${esc(l)}: ${o?'oculto':'visible'}"><i></i></button><span style="flex:1"><b>${esc(l)}</b></span></div>`}).join('');
  const g=F.querySelector('#visPanel .vgrid');if(g){const secs=(keep.valS||[]).filter(([,L])=>L.length).map(([t,L])=>`<b class="small" style="display:block;margin-top:8px">Apartados de ${esc(REND_VALN[t]||t)}</b>${L.join('')}`).join('');
    g.insertAdjacentHTML('beforeend',`<div class="vgrp rvalgrp"><div class="row sp" style="margin-bottom:6px"><div class="vgt">Valoraciones</div></div><p class="small muted" style="margin:0 0 6px">Estos ocultan el apartado para todos, también para ti (para no ver lo que no usas).</p>${tabs}${secs}</div>`)}
  const t=document.createElement('div');t.appendChild(F);return t.innerHTML}

function rendCard(lab,val,sub,warn){return `<div class="rcard${warn?' rwarn':''}"><div class="small muted">${esc(lab)}</div><div class="rbig">${val}</div>${sub?`<div class="small muted">${esc(sub)}</div>`:''}</div>`}
const RSRC={test:'test o %RM conocido',auto:'autoevaluación',nrm:'test de nRM hasta el fallo',vel:'perfil carga-velocidad'};
function rendResFuerza(hasEj,hasVald){const cards=[],warns=[];const td=fd(today());
  if(hasEj){/* 7.03: un solo RM, el de los ejercicios marcados «RM», y se alterna entre ellos */
    const L=(typeof REPO!=='undefined'?REPO:[]).filter(x=>x.rm).map(x=>({k:nk(x.nombre),nm:x.nombre,r:rmInfo(x.nombre,td)})).filter(x=>x.r).sort((a,b)=>a.nm.localeCompare(b.nm,'es'));
    if(L.length){const cur=L.find(x=>x.k===P.ui.rendRm)||L[0];
      cards.push(`<div class="rcard rrm"><label class="small muted rrmsel">RM vigente${L.length>1?` <select class="inp sm" data-u="rendRm" aria-label="Ejercicio del RM">${L.map(x=>`<option value="${esc(x.k)}" ${x===cur?'selected':''}>${esc(x.nm)}</option>`).join('')}</select>`:' · '+esc(cur.nm)}</label><div class="rbig">${r1(cur.r.rm)} kg</div><div class="small muted">${esc((RSRC[cur.r.src]||cur.r.src)+' · '+fmtDY(cur.r.date))}</div></div>`)}
    const lim=fd(addD(today(),-28));const seen=new Set();
    ehAll().filter(r=>r.src==='ses'&&!r.hid&&r.date>=lim&&rmEjOn(r.k)).sort((a,b)=>b.date.localeCompare(a.date)).forEach(r=>{if(seen.has(r.k))return;const e=realEst({name:r.name},r.date,r.load,r.reps);
      if(e&&e.P!=null&&e.d!=null&&e.d>e.P){seen.add(r.k);warns.push(`<div class="rnote" role="note"><b>${esc(r.name)}: el ${esc(fmtDY(r.date))} hizo ${esc(fmtN(r1(e.d)))} repeticiones con ${esc(fmtN(r1(r.load)))} kg y con su RM eran posibles ${e.P}.</b> Probablemente su RM ha subido: conviene repetir el test.</div>`)}})}
  if(hasVald){const L=P.vald||[];const last=t=>L.filter(x=>(x.tipo||'').toUpperCase()===t).sort((a,b)=>(b.fecha+(b.hora||'')).localeCompare(a.fecha+(a.hora||'')))[0];
    const met=(x,bn,u)=>{const k=Object.keys(x.met||{}).find(k=>x.met[k].b===bn&&String(x.met[k].u||'').toLowerCase()===u);return k?x.met[k]:null};
    const c=last('CMJ'),i=last('IMTP');const jh=c&&met(c,'Jump Height (Imp-Mom)','cm'),pf=i&&met(i,'Peak Vertical Force','n');
    if(jh&&jh.m!=null)cards.push(rendCard('CMJ · altura',`${valdNum(jh.m,1)} cm`,'Plataforma (VALD) · '+fmtDY(c.fecha)));
    if(pf&&pf.m!=null)cards.push(rendCard('IMTP · pico',`${valdNum(pf.m,0)} N`,'Plataforma (VALD) · '+fmtDY(i.fecha)));
    const D=dsiRows().at(-1);if(D){const K=dsiCuts();cards.push(rendCard('DSI',valdNum(D.v,2),`${dsiZone(D.v,K).t} · ${fmtDY(D.d)}`))}}
  if(!cards.length&&!warns.length)return '';
  return `<div class="sec" id="rendRes"><h2 class="rh">Resumen de fuerza</h2>${cards.length?`<div class="rgrid">${cards.join('')}</div>`:''}${warns.join('')}</div>`}
function rendResResist(){const cards=[];const V0=[...(P.vam||[])].filter(x=>N(x.kmh)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
  if(V0)cards.push(rendCard('VAM',`${r1(N(V0.kmh))} km/h`,'Prueba · '+fmtDY(V0.date)));
  const f=fcMax(P);if(f)cards.push(rendCard('FC máxima',`${Math.round(f.v)} ppm`,f.src==='manual'?'Anotada':'La más alta registrada'));
  const U=(P.umbrales||[]).filter(u=>N(u.hr)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));const a=U.find(u=>u.tipo==='VT1'||u.tipo==='LT1'),b=U.find(u=>u.tipo==='VT2'||u.tipo==='LT2');
  if(a||b)cards.push(rendCard('Umbrales'+(a?' · '+a.tipo:'')+(b?' / '+b.tipo:''),`${a?Math.round(N(a.hr)):'—'} / ${b?Math.round(N(b.hr)):'—'}`,'ppm'));
  return cards.length?`<div class="sec" id="rendRes"><h2 class="rh">Resumen de resistencia</h2><div class="rgrid">${cards.join('')}</div></div>`:''}

function rendFuerza(C,ed,keep){const out=document.createDocumentFragment();const take=sel=>{const n=C.querySelector(sel);if(n)n.remove();return n};
  const ej=take('#evoEj'),tests=take('#testsEvo'),man=take('#manRegs');take('#regLog');const ve=take('#valdEvo');
  if(ej)out.appendChild(ej);
  if(ed){const vb=rendVal('vbt',keep);if(vb){[...vb.querySelectorAll('.sec')].forEach(s=>{if(s.querySelector('[data-a="ehGo"]'))s.remove();else{const t=(s.querySelector('h3')||{}).textContent||'';if(/Autoevaluaciones/.test(t))s.remove()}});
      /* 7.02: el perfil carga-velocidad del ejercicio elegido va dentro del apartado RM (antes «Por ejercicio») (los demás, ocultos, para que sus gráficas
         se sigan dibujando sin errores) */
      const cards=[...vb.querySelectorAll('.sec.grid > .card')];const dl=vb.querySelector('datalist');const body=ej&&ej.querySelector('.colbody');
      if(body){const sel=(ej.querySelector('select[data-u="evoEj"]')||{}).value||P.ui.evoEj||'';const box=document.createElement('div');box.className='rvbt';box.id='rendVbt';
        let hit=false;
        cards.forEach(c=>{const h=c.querySelector('h3');const k=nk(h?h.textContent:'');if(k===sel&&!hit){hit=true;if(h)h.remove();box.appendChild(c)}else{c.style.display='none';box.appendChild(c)}});
        box.insertAdjacentHTML('afterbegin','<h3 class="rh3">Perfil carga-velocidad (VBT)</h3>'+(hit?'':'<p class="small muted" style="margin:0 0 8px">Sin registros con velocidad de este ejercicio. Su perfil necesita al menos 2 cargas con su velocidad media el mismo día («+ Añadir registro»).</p>'));
        /* 7.03: sin «Nuevo ejercicio» ni el formulario de añadir del perfil: todo se añade con «+ Añadir registro» */
        box.querySelectorAll('[data-a="vbtAddTo"]').forEach(b=>{const r=b.closest('.row');if(r)r.remove()});if(dl)box.appendChild(dl);body.appendChild(box)}
      else if([...vb.children].some(n=>n.nodeType===1&&n.tagName!=='DATALIST')){const w=document.createElement('div');w.className='sec rgroup';w.id='rendVbt';w.innerHTML='<h2 class="rh">Perfil carga-velocidad (VBT)</h2>';w.appendChild(vb);out.appendChild(w)}}
    const vd=rendVal('vald',keep);if(vd){const vs=vd.querySelector('#valdVal');if(vs&&evoHid('f.vald')){vs.classList.add('hidsec');const t=vs.querySelector('h2');if(t&&!t.querySelector('.hidtag'))t.insertAdjacentHTML('beforeend',' <span class="hidtag">Oculto al deportista</span>')}out.appendChild(vd)}}
  else if(ve)out.appendChild(ve);
  if(tests)out.appendChild(tests);if(man)out.appendChild(man);out.appendChild(C);return out}
function rendResist(C,ed,keep){const out=document.createDocumentFragment();const rec=C.querySelector('#recEvo'),hist=C.querySelector('#resHist');if(rec&&hist)hist.before(rec);
  /* 7.03: el histórico se contrae entero (su tabla está fuera del apartado plegable) */
  if(hist){const hd=hist.firstElementChild;if(hd&&hd.classList.contains('colsec')&&hd.classList.contains('closed'))hist.classList.add('rhclosed')}
  if(ed){['vam','umb'].forEach(t=>{const v=rendVal(t,keep);if(!v)return;
      if(t==='vam'){/* 7.03.1: «Pruebas» y la calculadora salen de los apartados y se abren con sus iconos, junto a las capacidades */
        const grid=v.querySelector('.sec.grid');const calc=v.querySelector('.vamcalc');const tbl=grid&&grid.querySelector('table');const add=grid&&grid.querySelector('button[data-a="vamAdd"]');
        keep.vamPr=`<div class="row sp ricons"><h3 style="margin:0">Pruebas de VAM</h3>${add?`<button type="button" class="btn sm pri icon" data-a="vamAdd" aria-label="Añadir prueba de VAM" title="Añadir prueba">${REND_ICON.plus}</button>`:''}</div>${tbl?`<div class="scroll">${tbl.outerHTML}</div><p class="small muted" style="margin:6px 0 0">La prueba marcada es la que usa la calculadora de ritmos.</p>`:'<p class="small muted">Sin pruebas todavía: añade la primera con «+».</p>'}`;
        if(calc){const h=calc.querySelector('h2,h3');if(h)h.remove();keep.vamCalc=`<h3 style="margin:0 0 6px">Calculadora de ritmos</h3><div class="vamcalc">${calc.innerHTML}</div>`;calc.remove()}
        if(grid)grid.remove()}
      out.appendChild(v)});
    if(C.childNodes.length){const h=document.createElement('h2');h.className='rh';h.style.marginTop='26px';h.textContent='Entrenamiento de resistencia';out.appendChild(h)}}
  out.appendChild(C);return out}

V.rendimiento=()=>{if(!P)return '';const ed=canEdit();
  if(P.ui.rendSrc){if(P.ui.rendSrc==='val'){const v=P.ui.valTab||'vam';P.ui.evoTab=v==='vam'||v==='umb'?'resistencia':'fuerza'}delete P.ui.rendSrc}
  if(!REND_CAPS.some(c=>c[0]===P.ui.evoTab))P.ui.evoTab='fuerza';
  const keep={};let C;REND_NOVALD=ed;try{C=rendFrag(V.evolucion())}finally{REND_NOVALD=false}
  const cap=P.ui.evoTab;const ch=C.querySelector('.sec.chips');const shown=ch?[...ch.querySelectorAll('[data-a="evoTab"]')].map(b=>b.dataset.v):ed?REND_CAPS.map(c=>c[0]):[P.ui.evoTab];
  rendStrip(C,keep);
  let body;if(cap==='fuerza')body=rendFuerza(C,ed,keep);else if(cap==='resistencia')body=rendResist(C,ed,keep);
  else if(cap==='carga'){body=C;let rl='';REND_NOVALD=true;try{rl=collapsify(regLog2(),'evo')}finally{REND_NOVALD=false}if(rl&&!(evoHid('f.reg')&&!ed)){const F=rendFrag(rl);const el=F.querySelector('#regLog');if(el&&evoHid('f.reg')){el.classList.add('hidsec');const t=el.querySelector('h2,h3');if(t)t.insertAdjacentHTML('beforeend',' <span class="hidtag">Oculto al deportista</span>')}body.appendChild(F)}}else body=C;
  const box=document.createElement('div');box.appendChild(body);
  const res=cap==='fuerza'?rendResFuerza(!!box.querySelector('#evoEj'),!!box.querySelector('#valdVal,#valdEvo')):cap==='resistencia'&&ed?rendResResist():'';
  const vp=cap==='resistencia'&&ed?P.ui.vamPan:null;const vbtn=(a,on,lab,ic)=>`<button type="button" class="btn icon${on?' on':''}" data-a="${a}" aria-pressed="${on}" aria-controls="vamPan" aria-label="${lab}" title="${lab}">${ic}</button>`;
  const ricons=cap==='resistencia'&&ed?`<span class="ricons rcapic">${vbtn('vamPrTog',vp==='pr','Pruebas de VAM',REND_ICON.watch)}${keep.vamCalc?vbtn('vamCalcTog',vp==='calc','Calculadora de ritmos',REND_ICON.calc):''}</span>`:'';
  const chips=`<div class="sec chips" role="tablist" aria-label="Capacidad">${REND_CAPS.filter(([k])=>ed||shown.includes(k)||k===cap).map(([k,l])=>`<button class="chip ${k===cap?'on':''}" role="tab" aria-selected="${k===cap}" data-a="evoTab" data-v="${k}">${l}</button>`).join('')}</div>`;const chipRow=ricons?`<div class="rcaprow">${chips}${ricons}</div>`:chips;
  const vpan=vp==='pr'?`<div class="card rpan" id="vamPan">${keep.vamPr||''}</div>`:vp==='calc'&&keep.vamCalc?`<div class="card rpan" id="vamPan">${keep.vamCalc}</div>`:'';
  /* 7.03: Informe y «Qué ve…» como iconos; el panel se abre debajo */
  const vsum=keep.vis?((rendFrag(keep.vis).querySelector('.vban .small.muted')||{}).textContent||'').trim():'';const vOn=!!P.ui.visOpen;
  const eye=ed&&keep.vis?`<button type="button" class="btn icon${vOn?' on':''}" data-a="visTog" aria-expanded="${vOn}" aria-controls="visPanel" aria-label="${esc('Qué ve '+P.name+' en Rendimiento'+(vsum?': '+vsum:''))}" title="${esc('Qué ve '+P.name+(vsum?' · '+vsum:''))}">${REND_ICON.eye}</button>`:'';
  const rep=keep.rep?`<button type="button" class="btn icon" data-a="repOpen" aria-label="Informe" title="Informe">${REND_ICON.doc}</button>`:'';
  const acts=`<span class="row" style="gap:8px">${rep}${eye}${ed?'<button class="btn pri" data-a="rendNew">+ Nueva valoración</button>':''}</span>`;
  const vis=ed&&vOn?rendVis(keep):'';
  box.querySelectorAll('details').forEach(d=>{if(REND_DET.has(rendDetKey(d)))d.setAttribute('open','');else d.removeAttribute('open')});
  return `<div class="row sp" style="align-items:flex-start"><div><h1>Rendimiento</h1><p class="lead">${ed?'Valoraciones y evolución juntas, ordenadas por capacidad.':'Tu evolución, ordenada por capacidad.'}</p></div>${acts}</div>${chipRow}${vpan}${vis}${res}${box.innerHTML}`};

/* «+ Nueva valoración»: qué se puede registrar, por capacidad */
const REND_NEW=[['fuerza','Fuerza',[['rm','Test o registro con %RM conocido','Con o sin velocidad (VBT). Fija el RM.'],['nrm','Test de nRM (hasta el fallo)',`Carga y repeticiones hasta el fallo; estima el RM con ${RM_NRM_MAX} repeticiones o menos.`],['vald','Importar plataforma (VALD)','CSV de VALD Hub y, si quieres, las curvas.'],['man','Registro manual (otros conceptos)','Perímetros, saltos con cinta u otras medidas.']]],
  ['resistencia','Resistencia',[['vam','Prueba de VAM','Calcula la VAM y los ritmos.'],['umb','Umbral (VT1, VT2, LT1, LT2)','Para las zonas de FC.']]]];
A.rendNew=()=>{modal('Nueva valoración',`<p class="small muted" style="margin:0">¿Qué quieres registrar? Se guarda en su capacidad. Las autoevaluaciones y los tests del repositorio se programan en una sesión y aparecen aquí al registrarlos.</p>
  ${REND_NEW.map(([,l,L])=>`<h3 class="rnh">${esc(l)}</h3><div class="rnlist">${L.map(([k,t,s])=>`<button type="button" class="rnopt" data-a="rendNewGo" data-v="${k}"><b>${esc(t)}</b><span class="small muted">${esc(s)}</span></button>`).join('')}</div>`).join('')}`,[{l:'Cancelar'}])};
A.rendNewGo=d=>{$('#modalRoot').innerHTML='';const k=d.v;const goCap=c=>{P.ui.evoTab=c;touch('__meta');if(TAB!=='rendimiento')go('rendimiento');else render()};
  const focus=(sel,fn)=>setTimeout(()=>{const el=$(sel);if(!el)return;el.scrollIntoView({block:'start',behavior:'auto'});if(fn)fn(el)},0);
  if(k==='rm')return A.ehAdd({k:''});if(k==='nrm')return A.ehAdd({fallo:'1'});if(k==='man')return A.mrNew();
  if(k==='vald'){goCap('fuerza');return focus('#valdVal',()=>{const i=$('#valdFile');if(i)i.click()})}
  if(k==='vam'){P.ui.vamPan='pr';goCap('resistencia');A.vamAdd();return focus('[data-a="vamAdd"]')}
  if(k==='umb'){goCap('resistencia');A.umbAdd();return focus('[data-a="umbAdd"]')}};

/* ---------- 7.03: iconos, desplegables contraídos y vuelta a contraer al cambiar de pestaña o capacidad ---------- */
const REND_ICON={
  doc:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/></svg>',
  eye:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  plus:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  watch:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5"/><path d="M10 2.5h4"/><path d="M12 2.5v3.5"/><path d="M18.5 6.5l1.5-1.5"/></svg>',
  calc:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6.5h8"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01"/></svg>'};
/* 7.03.1: un solo panel abierto a la vez (P.ui.vamPan: 'pr' pruebas, 'calc' calculadora) */
A.vamPrTog=()=>{P.ui.vamPan=P.ui.vamPan==='pr'?null:'pr';render()};
A.vamCalcTog=()=>{P.ui.vamPan=P.ui.vamPan==='calc'?null:'calc';render()};
const REND_DET=new Set();
const rendDetKey=d=>{const h=d.closest('[id]');return (h?h.id:'')+'|'+((d.querySelector('summary')||{}).textContent||'').replace(/\(\d+\)/,'').trim()};
document.addEventListener('toggle',e=>{const d=e.target;if(!(d instanceof HTMLDetailsElement)||TAB!=='rendimiento'||!d.closest('#main'))return;const k=rendDetKey(d);if(d.open){if(REND_DET.has(k))return;REND_DET.add(k);/* las gráficas de dentro se dibujan al verse */if(d.querySelector('[id]'))requestAnimationFrame(()=>render())}else REND_DET.delete(k)},true);
/* todo contraído: apartados plegables, tarjetas, plataforma de fuerza, desplegables, calculadora y panel «Qué ve…» */
function rendReset(){if(P&&P.ui){const so=P.ui.secOpen||{};Object.keys(so).forEach(k=>{if(/^(evo|val):/.test(k))delete so[k]});P.ui.valdOpen={};P.ui.visOpen=false;P.ui.vamPan=null;delete P.ui.vamCalcOn}
  REND_DET.clear();if(typeof FOLD!=='undefined'){let ch=false;Object.keys(FOLD).forEach(k=>{if(k.startsWith('s:rendimiento:')){delete FOLD[k];ch=true}});if(ch&&typeof foldSave==='function')foldSave()}}
let REND_PREV=null,REND_PID=null;
{const _r=render;render=function(){const pid=P&&P.id;if(REND_PREV==='rendimiento'&&(TAB!=='rendimiento'||pid!==REND_PID))rendReset();REND_PREV=TAB;REND_PID=pid;_r()}}
{const _et=A.evoTab;A.evoTab=d=>{if(TAB==='rendimiento'&&P&&d.v!==P.ui.evoTab)rendReset();return _et(d)}}

/* ---------- 7.03: marca «RM» en el repositorio de ejercicios (columna ejercicios.rm) ---------- */
{const _rv=V.repositorio;V.repositorio=()=>{const h=_rv();if((RUI().repoTab||'ej')!=='ej'||TAB!=='repositorio')return h;const T=document.createElement('template');T.innerHTML=h;const C=T.content;
  const tb=C.querySelector('#repoBody');if(!tb)return h;const th=[...tb.closest('table').querySelectorAll('thead th')].find(x=>x.textContent.trim()==='Plano');const adm=isPro();
  if(th)th.insertAdjacentHTML('afterend','<th title="Ejercicios cuyo RM se sigue en Rendimiento › Fuerza › RM">RM</th>');
  tb.querySelectorAll('tr[data-rname]').forEach(tr=>{const inp=tr.querySelector('[data-repo]');const r=inp&&REPO.find(x=>x.id===inp.dataset.repo);if(!r)return;const td=th?tr.children[[...th.parentElement.children].indexOf(th)]:null;if(!td)return;
    td.insertAdjacentHTML('afterend',`<td>${adm?`<button type="button" class="pend rmtg ${r.rm?'on':''}" data-a="repoRm" data-id="${esc(r.id)}" aria-pressed="${!!r.rm}" title="${r.rm?'Se sigue su RM (pulsa para quitar)':'Seguir su RM en Rendimiento'}" aria-label="Seguir el RM de ${esc(r.nombre)}">RM</button>`:(r.rm?'RM':'—')}</td>`)});
  const em=tb.querySelector('td[colspan]');if(em)em.colSpan=em.colSpan+1;
  const lead=C.querySelector('p.lead');if(lead)lead.insertAdjacentHTML('beforeend',' Marca <b>RM</b> en los ejercicios cuyo RM quieres seguir: solo esos tienen apartado RM en Rendimiento.');
  return T.innerHTML}}
A.repoRm=async d=>{const r=REPO.find(x=>x.id===d.id);if(!r||!isPro())return;if(await repoUpd(r,{rm:!r.rm}))render()};

/* 7.03: pulsar un botón de un apartado contraído (p. ej. «+ Umbral» o la calculadora) lo abre, para que se vea lo añadido
   (en window y en captura: antes que la delegación de clics, que ya pinta) */
window.addEventListener('click',e=>{if(typeof TAB==='undefined'||TAB!=='rendimiento'||!e.target.closest)return;const b=e.target.closest('button[data-a],input[data-a]');if(!b||b.matches('[data-fold],.coltog,[data-a="valdTog"]'))return;
  const sec=b.closest('.sec.card.fold-col');if(sec){const f=sec.querySelector('button[data-fold]');if(f&&typeof FOLD!=='undefined'){FOLD[f.dataset.fold]=0;foldSave()}}
  const cs=b.closest('.colsec.closed');if(cs&&P){const t=cs.querySelector('.coltog[data-k]');if(t){P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen[t.dataset.k]=true}}},true);
