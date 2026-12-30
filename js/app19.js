"use strict";
/* ============ ASCENDR · módulo 19: lesiones y tests (readaptación) ============
   Catálogo común (tablas lesiones y tests), en el Repositorio:
     test    = {id, nombre, descripcion, unidad, bilateral, mejor:'mayor'|'menor'}
     lesión  = {id, nombre, descripcion, fases:[{id, nombre, objetivos:[obj], tests:[testId]}]}
     obj     = {id, texto, tipo:'dico'|'grad', meta, unidad, testId, campo:'valor'|'lsi'}
   Al asignar una lesión a un deportista se copia en su perfil: P.les=[{id, lesionId, nombre, lado, fecha, alta,
     fases:[{..., activa, cerrada, cerradaEl, objetivos:[{..., ok, valor}]}]}]  (Programación › Objetivos).
   Tests en el microciclo: d.tests=[{id, testId, nombre, unidad, bilateral, mejor, desc}] → en la sesión registrada
     s.tests con el resultado {v} o {izq, der} que introduce el entrenador. Resultados en Rendimiento › Tests. */

let TESTS=[],LESIONES=[],LDRAFT=null;
const LADOS={'':'Sin lado','izq':'Izquierdo','der':'Derecho'};
async function loadCat(){if(!sb||!ME)return;try{const own=q=>isPro()?q.eq('propietario',ME.id):q;const [t,l]=await Promise.all([own(sb.from('tests').select('*')).order('nombre'),own(sb.from('lesiones').select('*')).order('nombre')]);
  if(t.error)throw t.error;if(l.error)throw l.error;TESTS=(t.data||[]).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));LESIONES=(l.data||[]).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'))}catch(e){console.error(e);TESTS=TESTS||[];LESIONES=LESIONES||[]}}
{const _al=afterLogin;afterLogin=async function(user){await _al(user);await bootDo(loadCat)}}
{const _rf=A.refresh;A.refresh=async(...a)=>{await _rf(...a);await loadCat();render()}}
const testById=id=>TESTS.find(t=>t.id===id)||null;
const lsiOf=(r,lado)=>{const i=N(r?.izq),d=N(r?.der);if(i==null||d==null||!i||!d)return null;if(lado==='izq')return i/d*100;if(lado==='der')return d/i*100;return Math.min(i,d)/Math.max(i,d)*100};

/* ---------- resultados de tests en el registro ---------- */
function testResults(p){p=p||P;const out=[];Object.entries(p.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach(s=>(s.tests||[]).forEach(t=>{const r=t.res||{};if(N(r.v)==null&&N(r.izq)==null&&N(r.der)==null)return;out.push({date,t,r})})));return out.sort((a,b)=>a.date.localeCompare(b.date))}
function ladoFor(testId,p){p=p||P;const l=(p.les||[]).find(x=>!x.alta&&(x.fases||[]).some(f=>(f.tests||[]).includes(testId)))||(p.les||[]).find(x=>!x.alta);return l?l.lado||'':''}
function resVal(t,r,lado){if(t.bilateral){const v=lado==='izq'?N(r.izq):lado==='der'?N(r.der):(N(r.izq)!=null&&N(r.der)!=null?Math.min(N(r.izq),N(r.der)):N(r.izq)??N(r.der));return v}return N(r.v)}
function lastTest(testId,p){const L=testResults(p).filter(x=>x.t.testId===testId);return L.at(-1)||null}
function objVal(o,p){if(o.tipo!=='grad')return null;if(o.testId){const x=lastTest(o.testId,p);if(!x)return null;const lado=ladoFor(o.testId,p);return o.campo==='lsi'?lsiOf(x.r,lado):resVal(x.t,x.r,lado)}return N(o.valor)}
function objPct(o,p){if(o.tipo!=='grad'){return o.ok?100:0}const v=objVal(o,p),m=N(o.meta);if(v==null||!m)return 0;const menor=o.campo!=='lsi'&&o.testId&&testById(o.testId)?.mejor==='menor';return Math.max(0,Math.min(100,menor?(v?m/v*100:0):v/m*100))}
const objOk=(o,p)=>o.tipo==='grad'?objPct(o,p)>=100-1e-9:!!o.ok;
const phaseOk=(f,p)=>(f.objetivos||[]).length>0&&(f.objetivos||[]).every(o=>objOk(o,p));
const fN=v=>N(v)==null?'—':esc(r1(N(v)));
const meter=pct=>`<span class="meter" title="${Math.round(pct)} %"><i style="width:${Math.round(pct)}%"></i></span><b class="small">${Math.round(pct)} %</b>`;

/* ---------- Repositorio: pestañas Ejercicios · Tests · Lesiones ---------- */
{const _rv=V.repositorio;V.repositorio=()=>{const tab=RUI().repoTab||'ej';const adm=isPro();
  const chips=`<div class="sec chips"><button class="chip ${tab==='ej'?'on':''}" data-a="repoTab" data-v="ej">Ejercicios<small>${REPO.length}</small></button><button class="chip ${tab==='tests'?'on':''}" data-a="repoTab" data-v="tests">Tests<small>${TESTS.length}</small></button><button class="chip ${tab==='les'?'on':''}" data-a="repoTab" data-v="les">Lesiones<small>${LESIONES.length}</small></button></div>`;
  if(tab==='ej'){const h=_rv();const k=h.indexOf('</p>');return h.replace('<h1>Repositorio de ejercicios</h1>','<h1>Repositorio</h1>').replace(/^([\s\S]*?<\/p>)/,`$1${chips}`)}
  if(tab==='tests'){const rows=TESTS.map(t=>`<tr><td><b>${esc(t.nombre)}</b>${t.descripcion?`<div class="small muted" style="white-space:pre-wrap;max-width:36em">${esc(t.descripcion.slice(0,220))}</div>`:''}</td><td>${esc(t.unidad||'—')}</td><td>${t.bilateral?'Sí (izq./der. + LSI)':'No'}</td><td>${t.mejor==='menor'?'Menor':'Mayor'}</td><td style="white-space:nowrap">${adm?`<button class="btn sm" data-a="testEdit" data-id="${t.id}">Editar</button><button class="btn sm ghost" data-a="testDel" data-id="${t.id}" aria-label="Eliminar ${esc(t.nombre)}">✕</button>`:''}</td></tr>`).join('');
    return `<h1>Repositorio</h1><p class="lead">Tests de valoración y readaptación: protocolo, unidad y si se mide por lado (con índice de simetría, LSI). Se asocian a las fases de cada lesión y se programan en el microciclo.</p>${chips}
     ${adm?'<div class="sec row"><button class="btn pri" data-a="testEdit">+ Nuevo test</button></div>':''}
     <div class="sec scroll"><table class="t"><thead><tr><th>Test</th><th>Unidad</th><th>Por lado</th><th>Mejor resultado</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="muted" style="padding:16px">Aún no hay tests.</td></tr>'}</tbody></table></div>`}
  if(LDRAFT)return `<h1>Repositorio</h1>${chips}${lesEditor()}`;
  const rows=LESIONES.map(l=>`<tr><td><b>${esc(l.nombre)}</b>${l.descripcion?`<div class="small muted">${esc(l.descripcion.slice(0,200))}</div>`:''}</td><td class="small">${(l.fases||[]).map((f,i)=>`${i+1}. ${esc(f.nombre||'Fase')} <span class="muted">(${(f.objetivos||[]).length} obj. · ${(f.tests||[]).length} tests)</span>`).join('<br>')||'—'}</td><td style="white-space:nowrap">${adm?`<button class="btn sm" data-a="lesEdit" data-id="${l.id}">Editar</button><button class="btn sm ghost" data-a="lesDel" data-id="${l.id}" aria-label="Eliminar ${esc(l.nombre)}">✕</button>`:''}</td></tr>`).join('');
  return `<h1>Repositorio</h1><p class="lead">Lesiones con su protocolo de readaptación: fases, objetivos de cada fase (cumplido/no cumplido o graduales con meta) y tests. Al asignar una lesión a un deportista (Programación › Objetivos) se copia su protocolo.</p>${chips}
   ${adm?'<div class="sec row"><button class="btn pri" data-a="lesEdit">+ Nueva lesión</button></div>':''}
   <div class="sec scroll"><table class="t"><thead><tr><th>Lesión</th><th>Fases</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="3" class="muted" style="padding:16px">Aún no hay lesiones.</td></tr>'}</tbody></table></div>`}}
A.repoTab=d=>{RUI().repoTab=d.v;if(d.v!=='les')LDRAFT=null;uiSave();render()};

/* tests: alta y edición */
A.testEdit=d=>{const t=d.id?testById(d.id):{nombre:'',unidad:'',bilateral:false,mejor:'mayor',descripcion:''};if(!t)return;
  modal(d.id?'Editar test':'Nuevo test',`<label class="f">Nombre<input class="inp" id="tsN" value="${esc(t.nombre)}" placeholder="Hop test simple"></label>
   <div class="row"><label class="f">Unidad<input class="inp" id="tsU" style="width:8em" value="${esc(t.unidad)}" placeholder="cm, s, °, N…"></label>
   <label class="f">Mejor resultado<select class="inp" id="tsM"><option value="mayor" ${t.mejor!=='menor'?'selected':''}>Mayor (más es mejor)</option><option value="menor" ${t.mejor==='menor'?'selected':''}>Menor (menos es mejor)</option></select></label>
   <label class="row" style="gap:6px;font-weight:600;margin-top:18px"><input type="checkbox" class="ck" id="tsB" ${t.bilateral?'checked':''}> Se mide por lado (izq./der., calcula LSI)</label></div>
   <label class="f">Protocolo / descripción<textarea class="inp" id="tsD" style="min-height:90px">${esc(t.descripcion)}</textarea></label><p class="small" id="tsE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Guardar test',pri:true,f:box=>{const row={nombre:box.querySelector('#tsN').value.trim(),unidad:box.querySelector('#tsU').value.trim(),mejor:box.querySelector('#tsM').value,bilateral:box.querySelector('#tsB').checked,descripcion:box.querySelector('#tsD').value.trim(),actualizado:new Date().toISOString()};
     if(!row.nombre){box.querySelector('#tsE').textContent='Pon un nombre.';return false}
     if(TESTS.some(x=>x.id!==d.id&&nk(x.nombre)===nk(row.nombre))){box.querySelector('#tsE').textContent='Ya existe un test con ese nombre.';return false}
     (async()=>{const q=d.id?sb.from('tests').update(row).eq('id',d.id):sb.from('tests').insert({id:newPid(),...row});const {error}=await q;if(error){setTimeout(()=>modal('No se pudo guardar',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]),30);return}await loadCat();setSt('Test guardado');render()})()}}])};
A.testDel=d=>{const t=testById(d.id);if(!t)return;confirmM('Eliminar test',`Se quitará «${t.nombre}» del repositorio. Lo ya programado o registrado en los deportistas no cambia.`,async()=>{const {error}=await sb.from('tests').delete().eq('id',t.id);if(error){setSt('No se pudo eliminar');return}await loadCat();render()},'Eliminar')};

/* lesiones: editor del protocolo (borrador en memoria hasta «Guardar lesión») */
const newObj=()=>({id:uid(),texto:'',tipo:'dico',meta:null,unidad:'',testId:'',campo:'valor'});
const newPhase=n=>({id:uid(),nombre:'Fase '+n,objetivos:[],tests:[]});
function objRowEdit(base,o,oi){const tsel=`<select class="inp" data-ld="${base}.testId"><option value="">— manual —</option>${TESTS.map(t=>`<option value="${t.id}" ${o.testId===t.id?'selected':''}>${esc(t.nombre)}</option>`).join('')}</select>`;
  return `<tr><td><input class="ti w" data-ld="${base}.texto" value="${esc(o.texto)}" placeholder="Flexión de rodilla 90°"></td>
   <td><select class="inp" data-ld="${base}.tipo"><option value="dico" ${o.tipo!=='grad'?'selected':''}>Se cumple / no se cumple</option><option value="grad" ${o.tipo==='grad'?'selected':''}>Gradual (con meta)</option></select></td>
   <td>${o.tipo==='grad'?`<input class="ti nr" style="width:5em" data-ld="${base}.meta" data-t="n" value="${esc(o.meta??'')}" placeholder="90"> <input class="ti" style="width:4em" data-ld="${base}.unidad" value="${esc(o.unidad)}" placeholder="°">`:'<span class="muted small">—</span>'}</td>
   <td>${o.tipo==='grad'?tsel+(o.testId&&testById(o.testId)?.bilateral?` <select class="inp" data-ld="${base}.campo"><option value="valor" ${o.campo!=='lsi'?'selected':''}>Valor del lado afectado</option><option value="lsi" ${o.campo==='lsi'?'selected':''}>LSI (%)</option></select>`:''):'<span class="muted small">—</span>'}</td>
   <td><button class="btn sm ghost" data-a="ldDel" data-p="${base}" aria-label="Quitar objetivo">✕</button></td></tr>`}
function lesEditor(){const L=LDRAFT;return `<div class="sec card"><div class="row sp"><h2>${L.id?'Editar lesión':'Nueva lesión'}</h2><span class="row"><button class="btn ghost" data-a="lesCancel">Cancelar</button><button class="btn pri" data-a="lesSave">Guardar lesión</button></span></div>
  <div class="row" style="margin-top:10px"><label class="f" style="flex:1 1 240px">Nombre<input class="inp" data-ld="nombre" value="${esc(L.nombre)}" placeholder="Rotura fibrilar de isquiotibiales"></label><label class="f" style="flex:2 1 320px">Descripción<input class="inp" data-ld="descripcion" value="${esc(L.descripcion)}"></label></div><p class="small" id="ldE" style="margin:6px 0 0;color:var(--bad)"></p>
  ${(L.fases||[]).map((f,fi)=>{const fb=`fases.${fi}`;return `<div class="blk" style="--bc:var(--gold)"><div class="blkhead"><span class="blktitle">Fase ${fi+1}</span><label class="f" style="flex:1 1 220px">Nombre<input class="inp" data-ld="${fb}.nombre" value="${esc(f.nombre)}"></label><span class="row" style="margin-left:auto"><button class="btn sm" data-a="ldUp" data-i="${fi}" aria-label="Subir fase">↑</button><button class="btn sm ghost" data-a="ldDel" data-p="${fb}">Quitar fase</button></span></div>
    <div class="small" style="font-weight:700;margin:10px 0 4px">Objetivos (hay que cumplirlos todos para cerrar la fase)</div>
    <div class="scroll"><table class="t"><thead><tr><th>Objetivo</th><th>Tipo</th><th>Meta</th><th>Se mide con el test</th><th></th></tr></thead><tbody>${(f.objetivos||[]).map((o,oi)=>objRowEdit(`${fb}.objetivos.${oi}`,o,oi)).join('')||'<tr><td colspan="5" class="muted small" style="padding:10px">Sin objetivos.</td></tr>'}</tbody></table></div>
    <button class="btn sm" style="margin-top:6px" data-a="ldObjAdd" data-i="${fi}">+ Objetivo</button>
    <div class="small" style="font-weight:700;margin:12px 0 4px">Tests de la fase</div><div class="row" style="gap:12px">${TESTS.map(t=>`<label class="row" style="gap:6px;font-weight:600"><input type="checkbox" class="ck" data-a="ldTest" data-i="${fi}" data-id="${t.id}" ${(f.tests||[]).includes(t.id)?'checked':''}> ${esc(t.nombre)}</label>`).join('')||'<span class="small muted">Crea tests en la pestaña «Tests».</span>'}</div></div>`}).join('')}
  <button class="btn" style="margin-top:12px" data-a="ldPhaseAdd">+ Fase</button></div>`}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.ld||!LDRAFT)return;let v=t.value;if(t.dataset.t==='n')v=N(String(v).replace(',','.'));setP(LDRAFT,t.dataset.ld,v);
  if(/\.(tipo|testId)$/.test(t.dataset.ld))render()});
A.lesEdit=d=>{const l=d.id?LESIONES.find(x=>x.id===d.id):null;LDRAFT=l?JSON.parse(JSON.stringify({id:l.id,nombre:l.nombre,descripcion:l.descripcion,fases:l.fases||[]})):{id:null,nombre:'',descripcion:'',fases:[newPhase(1)]};render()};
A.lesCancel=()=>{LDRAFT=null;render()};
A.ldPhaseAdd=()=>{LDRAFT.fases.push(newPhase(LDRAFT.fases.length+1));render()};
A.ldObjAdd=d=>{const f=LDRAFT.fases[+d.i];f.objetivos=f.objetivos||[];f.objetivos.push(newObj());render()};
A.ldUp=d=>{const i=+d.i,F=LDRAFT.fases;if(i>0){[F[i-1],F[i]]=[F[i],F[i-1]];render()}};
A.ldDel=d=>{const parts=d.p.split('.');const idx=+parts.pop();const arr=getP(LDRAFT,parts.join('.'));if(Array.isArray(arr)){arr.splice(idx,1);render()}};
A.ldTest=d=>{const f=LDRAFT.fases[+d.i];f.tests=f.tests||[];const k=f.tests.indexOf(d.id);if(k<0)f.tests.push(d.id);else f.tests.splice(k,1)};
A.lesSave=async()=>{const L=LDRAFT;const err=m=>{const e=$('#ldE');if(e)e.textContent=m};
  if(!String(L.nombre||'').trim()){err('Pon un nombre a la lesión.');return}
  if(LESIONES.some(x=>x.id!==L.id&&nk(x.nombre)===nk(L.nombre))){err('Ya existe una lesión con ese nombre.');return}
  const bad=L.fases.find(f=>(f.objetivos||[]).some(o=>!String(o.texto||'').trim()||(o.tipo==='grad'&&!(N(o.meta)>0))));if(bad){err(`Revisa «${bad.nombre}»: cada objetivo necesita texto y, si es gradual, una meta mayor que 0.`);return}
  const row={nombre:L.nombre.trim(),descripcion:(L.descripcion||'').trim(),fases:L.fases,actualizado:new Date().toISOString()};
  const {error}=L.id?await sb.from('lesiones').update(row).eq('id',L.id):await sb.from('lesiones').insert({id:newPid(),...row});
  if(error){err('No se pudo guardar: '+error.message);return}LDRAFT=null;await loadCat();setSt('Lesión guardada');render()};
A.lesDel=d=>{const l=LESIONES.find(x=>x.id===d.id);if(!l)return;confirmM('Eliminar lesión',`Se quitará «${l.nombre}» del repositorio. Los deportistas que ya la tienen asignada conservan su protocolo.`,async()=>{const {error}=await sb.from('lesiones').delete().eq('id',l.id);if(error){setSt('No se pudo eliminar');return}await loadCat();render()},'Eliminar')};

/* ---------- Programación › Objetivos: lesiones del deportista ---------- */
function lesCard(l,li,ro){const lb=`les.${li}`;const act=(l.fases||[]).filter(f=>f.activa&&!f.cerrada).map(f=>f.nombre);
  const ph=(l.fases||[]).map((f,fi)=>{const fb=`${lb}.fases.${fi}`;const done=phaseOk(f);const n=(f.objetivos||[]).filter(o=>objOk(o)).length,tot=(f.objetivos||[]).length;
    const st=f.cerrada?`<span class="tag st-done">Cerrada${f.cerradaEl?' · '+esc(fmtD(f.cerradaEl)):''}</span>`:f.activa?'<span class="tag act">En esta fase</span>':'<span class="tag">Pendiente</span>';
    const objs=(f.objetivos||[]).map((o,oi)=>{const ob=`${fb}.objetivos.${oi}`;const t=o.testId?testById(o.testId):null;const v=objVal(o);const ok=objOk(o);
      const ctl=o.tipo==='grad'?(o.testId?`<span class="small">${v==null?'<span class="muted">sin resultado del test</span>':`<b>${esc(r1(v))}${o.campo==='lsi'?' %':(o.unidad?' '+esc(o.unidad):'')}</b> <span class="muted">del test ${esc(t?t.nombre:'')}</span>`}</span>`
          :(ro?`<b class="small">${v==null?'—':esc(r1(v))+(o.unidad?' '+esc(o.unidad):'')}</b>`:`<input class="ti nr" style="width:5em" data-b="${ob}.valor" data-t="n" value="${esc(o.valor??'')}" aria-label="Valor alcanzado">`))+` <span class="small muted">/ ${esc(r1(N(o.meta)))}${o.campo==='lsi'?' %':(o.unidad?' '+esc(o.unidad):'')}</span> ${meter(objPct(o))}`
        :(ro?`<span class="small">${o.ok?'✓ Cumplido':'Pendiente'}</span>`:`<label class="row" style="gap:6px"><input type="checkbox" class="ck" data-b="${ob}.ok" data-t="bool" ${o.ok?'checked':''} ${f.cerrada?'disabled':''}> <span class="small">${o.ok?'Cumplido':'No cumplido'}</span></label>`);
      return `<tr class="${ok?'':'undone'}"><td>${ro?esc(o.texto):`<input class="ti w" data-b="${ob}.texto" value="${esc(o.texto)}">`}</td><td>${ctl}</td>${ro?'':`<td><button class="btn sm ghost" data-a="lesObjDel" data-p="${ob}" aria-label="Quitar objetivo">✕</button></td>`}</tr>`}).join('');
    const tests=(f.tests||[]).map(id=>testById(id)?.nombre).filter(Boolean);
    return `<div class="blk" style="--bc:${f.cerrada?'var(--ok)':f.activa?'var(--gold)':'var(--line)'}"><div class="blkhead"><span class="blktitle">${ro?esc(f.nombre):`<input class="ti" style="font-weight:700" data-b="${fb}.nombre" value="${esc(f.nombre)}">`}</span>${st}<span class="small muted">${n}/${tot} objetivos</span>
      ${ro?'':`<span class="row" style="margin-left:auto">${f.cerrada?`<button class="btn sm" data-a="lesReopen" data-p="${fb}">Reabrir</button>`:`<label class="row" style="gap:6px;font-weight:600"><input type="checkbox" class="ck" data-b="${fb}.activa" data-t="bool" ${f.activa?'checked':''}> En esta fase</label><button class="btn sm ${done?'pri':''}" data-a="lesClose" data-p="${fb}" ${done?'':'disabled'} title="${done?'':'Hay que cumplir todos los objetivos'}">Cerrar fase</button>`}<button class="btn sm ghost" data-a="lesPhDel" data-p="${fb}">Quitar</button></span>`}</div>
      <div class="scroll" style="margin-top:6px"><table class="t"><tbody>${objs||`<tr><td class="muted small" style="padding:8px">Sin objetivos.</td></tr>`}</tbody></table></div>
      ${ro?'':`<div class="row" style="margin-top:6px"><button class="btn sm" data-a="lesObjAdd" data-p="${fb}" data-v="dico">+ Objetivo sí/no</button><button class="btn sm" data-a="lesObjAdd" data-p="${fb}" data-v="grad">+ Objetivo gradual</button><button class="btn sm" data-a="lesPhTest" data-p="${fb}">+ Test de la fase</button></div>`}
      ${tests.length?`<div class="small muted" style="margin-top:6px">Tests: ${esc(tests.join(' · '))}</div>`:''}</div>`}).join('');
  return `<div class="card sec" style="${l.alta?'opacity:.7':''}"><div class="row sp"><div><h3 style="margin:0">${ro?esc(l.nombre):`<input class="ti" style="font-weight:800;font-size:17px" data-b="${lb}.nombre" value="${esc(l.nombre)}">`}</h3><div class="small muted">${esc(LADOS[l.lado||'']||'')} · desde ${esc(fmtD(l.fecha))}${l.alta?` · alta el ${esc(fmtD(l.alta))}`:''}${act.length?` · fase actual: ${esc(act.join(' + '))}`:''}</div></div>
    ${ro?'':`<span class="row">${!l.alta?`<select class="inp" data-b="${lb}.lado">${Object.entries(LADOS).map(([k,v])=>`<option value="${k}" ${(l.lado||'')===k?'selected':''}>${v}</option>`).join('')}</select><button class="btn sm" data-a="lesAlta" data-i="${li}">Dar de alta</button>`:`<button class="btn sm" data-a="lesAlta" data-i="${li}">Quitar alta</button>`}<button class="btn sm ghost" data-a="lesQuit" data-i="${li}">Eliminar</button></span>`}</div>
    ${ph}${ro?'':`<button class="btn sm" style="margin-top:10px" data-a="lesPhAdd" data-i="${li}">+ Fase</button>`}</div>`}
function lesSection(ro){const L=P.les||[];if(ro&&!L.length)return '';
  return `<div class="sec card" id="lesSec"><div class="row sp"><div><h2>${ro?'Mi readaptación':'Lesiones y readaptación'}</h2><p class="small muted" style="margin:2px 0 0">${ro?'Fases y objetivos de tu protocolo. Los marca tu entrenador.':'Al asignar una lesión se copian sus fases, objetivos y tests. Se puede estar en varias fases a la vez; una fase se cierra cuando se cumplen todos sus objetivos.'}</p></div>${ro?'':'<button class="btn pri" data-a="lesAssign">+ Asignar lesión</button>'}</div>
   ${L.map((l,li)=>lesCard(l,li,ro)).join('')||'<div class="empty" style="margin-top:10px">Sin lesiones asignadas.</div>'}</div>`}
{const _pg=V.programacion;V.programacion=()=>{const h=_pg();if(P.ui.progView!=='obj')return h;return h+lesSection(false)}}
{const _ob=V.programacion;V.programacion=()=>{const h=_ob();if(P.ui.progView!=='obj')return h;return h.replace('<p class="lead">Objetivos de cada mesociclo: pasados, actuales y futuros.</p>','<p class="lead">Objetivos de cada mesociclo y de la readaptación de lesiones.</p>')}}
{const _in=V.inicio;V.inicio=()=>{const h=_in();if(isAdmin()&&!(typeof ASATH!=='undefined'&&ASATH))return h;return h+lesSection(true)}}
A.lesAssign=()=>{modal('Asignar lesión',`<label class="f">Lesión<select class="inp" id="laL">${LESIONES.map(l=>`<option value="${l.id}">${esc(l.nombre)} (${(l.fases||[]).length} fases)</option>`).join('')}<option value="">Lesión sin protocolo (fases y objetivos a mano)</option></select></label>
   <label class="f" id="laNw">Nombre (si es sin protocolo)<input class="inp" id="laN" placeholder="Esguince de tobillo"></label>
   <div class="row"><label class="f">Lado<select class="inp" id="laS">${Object.entries(LADOS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label class="f">Desde<input class="inp" type="date" id="laD" value="${fd(today())}"></label></div><p class="small" id="laE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Asignar',pri:true,f:box=>{const id=box.querySelector('#laL').value;const cat=LESIONES.find(x=>x.id===id);const nm=cat?cat.nombre:box.querySelector('#laN').value.trim();if(!nm){box.querySelector('#laE').textContent='Elige una lesión o escribe su nombre.';return false}
     const fases=cat?JSON.parse(JSON.stringify(cat.fases||[])).map((f,i)=>({...f,id:uid(),activa:i===0,cerrada:false,objetivos:(f.objetivos||[]).map(o=>({...o,id:uid(),ok:false,valor:null})),tests:f.tests||[]})):[{id:uid(),nombre:'Fase 1',activa:true,cerrada:false,objetivos:[],tests:[]}];
     mut(()=>{P.les=P.les||[];P.les.push({id:uid(),lesionId:cat?cat.id:null,nombre:nm,lado:box.querySelector('#laS').value,fecha:box.querySelector('#laD').value||fd(today()),alta:null,fases})})}}])};
A.lesAlta=d=>{const l=P.les[+d.i];if(l)mut(()=>{l.alta=l.alta?null:fd(today())})};
A.lesQuit=d=>{const l=P.les[+d.i];if(l)confirmM('Eliminar lesión',`Se quitará «${l.nombre}» y su protocolo de este deportista.`,()=>mut(()=>P.les.splice(+d.i,1)),'Eliminar')};
A.lesPhAdd=d=>{const l=P.les[+d.i];if(l)mut(()=>{l.fases.push({id:uid(),nombre:'Fase '+(l.fases.length+1),activa:false,cerrada:false,objetivos:[],tests:[]})})};
A.lesPhDel=d=>{const parts=d.p.split('.');const i=+parts.pop();const arr=getP(P,parts.join('.'));if(Array.isArray(arr))confirmM('Quitar fase',`Se quitará «${arr[i].nombre}» con sus objetivos.`,()=>mut(()=>arr.splice(i,1)),'Quitar')};
A.lesObjAdd=d=>{const f=getP(P,d.p);if(f)mut(()=>{f.objetivos=f.objetivos||[];f.objetivos.push({...newObj(),tipo:d.v,ok:false,valor:null,texto:d.v==='grad'?'Nuevo objetivo gradual':'Nuevo objetivo',meta:d.v==='grad'?100:null})})};
A.lesObjDel=d=>{const parts=d.p.split('.');const i=+parts.pop();const arr=getP(P,parts.join('.'));if(Array.isArray(arr))mut(()=>arr.splice(i,1))};
A.lesClose=d=>{const f=getP(P,d.p);if(!f||!phaseOk(f))return;mut(()=>{f.cerrada=true;f.activa=false;f.cerradaEl=fd(today())})};
A.lesReopen=d=>{const f=getP(P,d.p);if(f)mut(()=>{f.cerrada=false;f.activa=true;delete f.cerradaEl})};
A.lesPhTest=d=>{const f=getP(P,d.p);if(!f)return;if(!TESTS.length){modal('Sin tests','<p>Crea antes los tests en Repositorio › Tests.</p>',[{l:'Vale',pri:true}]);return}
  modal('Test de la fase',`<div style="display:grid;gap:6px">${TESTS.map(t=>`<label class="row" style="gap:8px;font-weight:600"><input type="checkbox" class="ck" data-tid="${t.id}" ${(f.tests||[]).includes(t.id)?'checked':''}> ${esc(t.nombre)}</label>`).join('')}</div>`,
   [{l:'Cancelar'},{l:'Aplicar',pri:true,f:box=>{const sel=[...box.querySelectorAll('[data-tid]')].filter(x=>x.checked).map(x=>x.dataset.tid);mut(()=>{f.tests=sel})}}])};

/* ---------- tests en el microciclo ---------- */
function suggestedTests(){const ids=new Set();(P.les||[]).filter(l=>!l.alta).forEach(l=>(l.fases||[]).filter(f=>f.activa&&!f.cerrada).forEach(f=>(f.tests||[]).forEach(t=>ids.add(t))));return ids}
const testSnap=t=>({id:uid(),testId:t.id,nombre:t.nombre,unidad:t.unidad||'',bilateral:!!t.bilateral,mejor:t.mejor||'mayor',desc:t.descripcion||'',resultado:t.resultado||'num'});
{const _mc=V.microciclo;V.microciclo=()=>{let h=_mc();const m=selMeso();if(!m)return h;const mi=P.mesos.indexOf(m),w=P.ui.week;const days=m.micro[w]?.days||[];const di=days.findIndex(d=>d.id===P.ui.openDay);if(di<0)return h;const d=days[di];
  const box=`<div class="blk" style="--bc:var(--blue)"><div class="blkhead"><span class="blktitle">Tests</span><span class="small muted">Los ve el deportista en su sesión; el resultado lo introduce el entrenador.</span></div>
   ${(d.tests||[]).length?`<div class="scroll" style="margin-top:6px"><table class="t"><tbody>${d.tests.map((t,ti)=>`<tr><td><b>${esc(t.nombre)}</b>${t.bilateral?' <span class="small muted">(izq./der.)</span>':''}</td><td class="small muted">${esc(t.unidad)}</td><td><button class="btn sm ghost" data-a="dayTestDel" data-p="mesos.${mi}.micro.${w}.days.${di}.tests" data-i="${ti}" aria-label="Quitar test">✕</button></td></tr>`).join('')}</tbody></table></div>`:''}
   <button class="btn sm" style="margin-top:8px" data-a="dayTestAdd" data-p="mesos.${mi}.micro.${w}.days.${di}">+ Test</button></div>`;
  const k=h.indexOf(`<div class="row" style="margin-top:14px"><button class="btn sm" data-a="blkAdd" data-d="${di}"`);return k<0?h:h.slice(0,k)+box+h.slice(k)}}
A.dayTestAdd=d=>{const day=getP(P,d.p);if(!day)return;if(!TESTS.length){modal('Sin tests','<p>Crea antes los tests en Repositorio › Tests.</p>',[{l:'Vale',pri:true}]);return}
  const sug=suggestedTests();const L=[...TESTS].sort((a,b)=>(sug.has(b.id)-sug.has(a.id))||a.nombre.localeCompare(b.nombre,'es'));
  modal('Añadir test',`<div class="plist" style="display:grid;gap:6px;max-height:50vh;overflow:auto">${L.map(t=>`<button class="btn" style="justify-content:flex-start;text-align:left" data-tid="${t.id}"><span><b>${esc(t.nombre)}</b>${sug.has(t.id)?' <span class="tag act">fase actual</span>':''}<br><span class="small muted">${esc((t.descripcion||'').slice(0,90))}</span></span></button>`).join('')}</div>`,[{l:'Cerrar'}]);
  $('#modalRoot').querySelectorAll('[data-tid]').forEach(b=>b.addEventListener('click',()=>{const t=testById(b.dataset.tid);$('#modalRoot').innerHTML='';if(t)mut(()=>{day.tests=day.tests||[];day.tests.push(testSnap(t))})}))};
A.dayTestDel=d=>{const arr=getP(P,d.p);if(Array.isArray(arr))mut(()=>arr.splice(+d.i,1))};
{const _sf=sessFromPlan;sessFromPlan=function(pl,status){const s=_sf(pl,status);if(status!=='skipped'&&(pl.d.tests||[]).length)s.tests=pl.d.tests.map(t=>({...t,id:uid(),res:null}));return s}}
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);if(!(s.tests||[]).length)return h;const edit=isAdmin()&&!(typeof ASATH!=='undefined'&&ASATH);const b=`log.${date}.sessions.${si}.tests`;
  const rows=s.tests.map((t,ti)=>{const r=t.res||{};const tb=`${b}.${ti}.res`;const pn=(t.resultado||(testById(t.testId)||{}).resultado)==='posneg';const lsi=t.bilateral&&!pn?lsiOf(r,ladoFor(t.testId)):null;const pnT=v=>N(v)==null?'—':N(v)?'Positivo':'Negativo';const has=N(r.v)!=null||N(r.izq)!=null||N(r.der)!=null;
    const res=edit&&pn?(t.bilateral?`<label class="f">Izq.${pnSel(tb+'.izq',N(r.izq))}</label><label class="f">Der.${pnSel(tb+'.der',N(r.der))}</label>`:`<label class="f">Resultado${pnSel(tb+'.v',N(r.v))}</label>`):!edit&&pn?(has?`<b>${t.bilateral?`Izq. ${pnT(r.izq)} · Der. ${pnT(r.der)}`:pnT(r.v)}</b>`:'<span class="small muted">Pendiente: lo registra tu entrenador</span>'):edit?(t.bilateral?`<label class="f">Izq.<input class="ti nr" style="width:5em" data-b="${tb}.izq" data-t="n" value="${esc(r.izq??'')}"></label><label class="f">Der.<input class="ti nr" style="width:5em" data-b="${tb}.der" data-t="n" value="${esc(r.der??'')}"></label>`:`<label class="f">Resultado<input class="ti nr" style="width:6em" data-b="${tb}.v" data-t="n" value="${esc(r.v??'')}"></label>`)
      :(has?`<b>${t.bilateral?`Izq. ${fN(r.izq)} · Der. ${fN(r.der)}`:esc(r1(N(r.v)))} ${esc(t.unidad)}</b>`:'<span class="small muted">Pendiente: lo registra tu entrenador</span>');
    return `<div class="card" style="margin-top:8px"><div class="row sp"><b>${esc(t.nombre)}</b>${lsi!=null?`<span class="small">LSI <b style="color:${lsi>=90?'var(--ok)':'var(--warn)'}">${r1(lsi)} %</b></span>`:''}</div>${t.desc?`<p class="small muted" style="white-space:pre-wrap;margin:4px 0">${esc(t.desc)}</p>`:''}<div class="row" style="align-items:end">${res}${edit?`<span class="small muted">${esc(t.unidad)}</span>`:''}</div></div>`}).join('');
  const sec=`<div class="blk" style="--bc:var(--blue);margin:10px 14px"><div class="blktitle">Tests</div>${rows}</div>`;
  const k=h.indexOf('<div class="savebar');if(k>=0&&h.lastIndexOf('</div></div>',k)>0){const j=h.lastIndexOf('</div></div>',k);return h.slice(0,j)+sec+h.slice(j)}
  const j=h.lastIndexOf('</div></div>');return j<0?h+sec:h.slice(0,j)+sec+h.slice(j)}}

/* ---------- Rendimiento › Tests ---------- */
{const _ev=V.evolucion;V.evolucion=()=>{const h=_ev();const R=testResults();if(!R.length)return h;const ids=[...new Set(R.map(x=>x.t.testId||x.t.nombre))];
  const sel=ids.includes(P.ui.testSel)?P.ui.testSel:ids[0];const pts=R.filter(x=>(x.t.testId||x.t.nombre)===sel);const t0=pts[0].t;
  AFTER.push(()=>{const el=$('#testChart');if(!el)return;const ser=t0.bilateral?[{name:'Izquierdo',pts:pts.filter(x=>N(x.r.izq)!=null).map(x=>[+pd(x.date),N(x.r.izq)])},{name:'Derecho',pts:pts.filter(x=>N(x.r.der)!=null).map(x=>[+pd(x.date),N(x.r.der)])}]:[{name:t0.nombre,pts:pts.map(x=>[+pd(x.date),N(x.r.v)])}];lineChart(el,ser,{unit:t0.unidad?' '+t0.unidad:''})});
  const hasNota=R.some(x=>filled(x.t.nota));/* v5.07: nota del test */
  const rows=[...R].reverse().map(x=>{const lsi=x.t.bilateral?lsiOf(x.r,ladoFor(x.t.testId)):null;return `<tr><td style="white-space:nowrap">${esc(fmtDY(x.date))}</td><td><b>${esc(x.t.nombre)}</b></td><td class="n">${x.t.bilateral?`${fN(x.r.izq)} / ${fN(x.r.der)}`:fN(x.r.v)} ${esc(x.t.unidad)}</td><td class="n">${lsi!=null?`<b style="color:${lsi>=90?'var(--ok)':'var(--warn)'}">${r1(lsi)} %</b>`:'—'}</td>${hasNota?`<td class="small" style="white-space:pre-wrap;min-width:12em">${esc(x.t.nota||'')}</td>`:''}</tr>`}).join('');
  const sec=`<div class="sec card" id="testsEvo"><div class="row sp"><h2>Tests</h2><label class="f">Test<select class="inp" data-u="testSel">${ids.map(id=>{const x=R.find(y=>(y.t.testId||y.t.nombre)===id);return `<option value="${esc(id)}" ${id===sel?'selected':''}>${esc(x.t.nombre)}</option>`}).join('')}</select></label></div>
   ${pts.length>1?'<div class="fig" style="min-height:200px;margin-top:8px"><svg id="testChart"></svg></div>':''}
   <div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Fecha</th><th>Test</th><th class="n">Resultado${R.some(x=>x.t.bilateral)?' (izq. / der.)':''}</th><th class="n">LSI</th>${hasNota?'<th>Nota</th>':''}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
  return h+sec}}

setTimeout(()=>{const b=$('#repoBtn');if(b)b.textContent='Repositorio (ejercicios, tests, lesiones)';const t=TABS.find(x=>x[0]==='repositorio');if(t)t[1]='Repositorio'},0);
