"use strict";
/* ============ ASCENDR · módulo 35 (v4.01): repositorio de lesiones y test ampliado ============
   test   += {tipo:''|'ortopedico'|'funcional', evalua, positivo, signos, validez, fiabilidad, referencia,
              resultado:'num'|'posneg', complementarios:[testId], lesiones:[lesionId]}
   lesión += {variantes:[{id, nombre, fases}], fuente}  · con variantes, fases = las de la primera.
   «Test recomendados» de una lesión = los test cuyo campo lesiones la incluye (se edita desde el test o la lesión).
   Resultado positivo/negativo: res.v = 1 (positivo) o 0 (negativo); por lado, res.izq / res.der. */

const TTIPO={'':'Sin tipo',ortopedico:'Ortopédico',funcional:'Funcional'};
const tArr=v=>Array.isArray(v)?v:[];
const recTests=lid=>TESTS.filter(t=>tArr(t.lesiones).includes(lid));
const lesVars=l=>tArr(l&&l.variantes).length?l.variantes:[{id:'',nombre:'',fases:(l&&l.fases)||[]}];
let TFILT='todos',TQ='',LQ='';const TOPEN=new Set(),LOPEN=new Set(),LVAR={};
A.tFilt=d=>{TFILT=d.v;render()};
A.tOpen=d=>{TOPEN.has(d.id)?TOPEN.delete(d.id):TOPEN.add(d.id);render()};
A.lOpen=d=>{LOPEN.has(d.id)?LOPEN.delete(d.id):LOPEN.add(d.id);render()};
A.lVar=d=>{LVAR[d.id]=+d.v;render()};
A.tGo=d=>{P.ui.repoTab='tests';TOPEN.add(d.id);TFILT='todos';TQ='';render();setTimeout(()=>{const el=document.getElementById('tc_'+d.id);if(el)el.scrollIntoView({block:'center'})},30)};
A.lGo=d=>{P.ui.repoTab='les';LDRAFT=null;LOPEN.add(d.id);LQ='';render();setTimeout(()=>{const el=document.getElementById('lc_'+d.id);if(el)el.scrollIntoView({block:'center'})},30)};
document.addEventListener('input',e=>{const t=e.target;if(t.id==='tQ'||t.id==='lQ'){if(t.id==='tQ')TQ=t.value;else LQ=t.value;const pos=t.selectionStart;render();const n=document.getElementById(t.id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}}});

/* ficha de un test */
function testDetail(t){const comp=tArr(t.complementarios).map(id=>testById(id)).filter(Boolean);const les=tArr(t.lesiones).map(id=>LESIONES.find(l=>l.id===id)).filter(Boolean);
  const row=(l,v)=>v?`<div class="tdrow"><span>${l}</span><div>${esc(v)}</div></div>`:'';
  return `<div class="tdet">${row('Qué evalúa',t.evalua)}${row(t.tipo==='funcional'?'Cuándo hay déficit':'Cuándo es positivo',t.positivo)}${row('Signos y hallazgos',t.signos)}${row('Validez',t.validez)}${row('Fiabilidad',t.fiabilidad)}${row('Protocolo',t.descripcion)}${row('Referencia',t.referencia)}
   <div class="tdrow"><span>Resultado</span><div>${t.resultado==='posneg'?'Positivo / negativo':`Valor${t.unidad?' en '+esc(t.unidad):''} · mejor ${t.mejor==='menor'?'menor':'mayor'}`}${t.bilateral?' · por lado (LSI)':''}</div></div>
   ${comp.length?`<div class="tdrow"><span>Test complementarios</span><div class="row" style="gap:6px">${comp.map(c=>`<button class="btn sm ghost tlink" data-a="tGo" data-id="${c.id}">${esc(c.nombre)}</button>`).join('')}</div></div>`:''}
   ${les.length?`<div class="tdrow"><span>Lesiones</span><div class="row" style="gap:6px">${les.map(l=>`<button class="btn sm ghost tlink" data-a="lGo" data-id="${l.id}">${esc(l.nombre)}</button>`).join('')}</div></div>`:''}</div>`}
function testsView(chips,adm){const k=nk(TQ);const L=TESTS.filter(t=>(TFILT==='todos'||(t.tipo||'')===TFILT)&&(!k||nk(t.nombre+' '+(t.evalua||'')+' '+(t.signos||'')).includes(k)));
  const cnt=v=>TESTS.filter(t=>v==='todos'||(t.tipo||'')===v).length;
  return `<h1>Repositorio</h1><p class="lead">Test ortopédicos y funcionales: qué evalúan, cuándo son positivos, qué signos revelan, validez, fiabilidad y test complementarios. Se asocian a las lesiones («Test recomendados») y se programan en el microciclo.</p>${chips}
   <div class="sec row" style="align-items:center">${adm?'<button class="btn pri" data-a="testEdit">+ Nuevo test</button>':''}<div class="seg">${[['todos','Todos'],['ortopedico','Ortopédicos'],['funcional','Funcionales']].map(([v,l])=>`<button class="pend ${TFILT===v?'on':''}" data-a="tFilt" data-v="${v}">${l} <small>${cnt(v)}</small></button>`).join('')}</div>
    <input class="inp" id="tQ" type="search" style="width:auto;flex:1 1 220px" placeholder="Buscar test, lo que evalúa o un signo" value="${esc(TQ)}" aria-label="Buscar test"></div>
   <div class="sec tlist">${L.map(t=>{const op=TOPEN.has(t.id);return `<div class="tcard ${op?'on':''}" id="tc_${t.id}"><div class="row sp" style="align-items:center;flex-wrap:nowrap"><button type="button" class="thead" data-a="tOpen" data-id="${t.id}" aria-expanded="${op}"><span class="chev">${op?'▾':'▸'}</span><span><b>${esc(t.nombre)}</b> ${t.tipo?`<span class="tag ${t.tipo==='ortopedico'?'act':''}">${TTIPO[t.tipo]}</span>`:''}<br><span class="small muted">${esc((t.evalua||t.descripcion||'').slice(0,140))}</span></span></button>
     ${adm?`<span class="row" style="flex-wrap:nowrap"><button class="btn sm" data-a="testEdit" data-id="${t.id}">Editar</button><button class="btn sm ghost" data-a="testDel" data-id="${t.id}" aria-label="Eliminar test">✕</button></span>`:''}</div>${op?testDetail(t):''}</div>`}).join('')||'<div class="empty">No hay test con ese filtro.</div>'}</div>`}

/* ficha de una lesión: variantes, fases con objetivos y test recomendados */
function lesDetail(l){const V=lesVars(l);const vi=Math.min(LVAR[l.id]||0,V.length-1);const F=V[vi].fases||[];const rec=recTests(l.id);
  return `<div class="tdet">${l.descripcion?`<p class="small" style="margin:0 0 8px">${esc(l.descripcion)}</p>`:''}
   ${V.length>1?`<div class="seg" style="margin-bottom:8px">${V.map((v,i)=>`<button class="pend ${i===vi?'on':''}" data-a="lVar" data-id="${l.id}" data-v="${i}">${esc(v.nombre||'Variante '+(i+1))}</button>`).join('')}</div>`:''}
   ${F.length?F.map((f,i)=>`<div class="lphase"><b>Fase ${i+1} · ${esc(f.nombre||'')}</b>${(f.objetivos||[]).length?`<ul>${f.objetivos.map(o=>`<li>${esc(o.texto)}${o.tipo==='grad'?` <span class="muted">(meta ${esc(r1(N(o.meta)))}${o.campo==='lsi'?' % LSI':(o.unidad?' '+esc(o.unidad):'')})</span>`:''}</li>`).join('')}</ul>`:'<div class="small muted">Sin objetivos.</div>'}</div>`).join(''):'<p class="small muted" style="margin:0 0 6px">Sin protocolo de fases en el repositorio.</p>'}
   <div class="lrec"><b>Test recomendados</b>${rec.length?`<p class="small" style="margin:2px 0 6px">Se recomienda realizar estos test para valorar la lesión y su evolución.</p><div class="row" style="gap:6px">${rec.map(t=>`<button class="btn sm ghost tlink" data-a="tGo" data-id="${t.id}">${esc(t.nombre)}${t.tipo?` · ${TTIPO[t.tipo]}`:''}</button>`).join('')}</div>`:'<p class="small muted" style="margin:2px 0 0">Ninguno todavía. Se asocian desde cada test o al editar la lesión.</p>'}</div>
   ${l.fuente?`<p class="small muted" style="margin:8px 0 0">Fuente: ${esc(l.fuente)}</p>`:''}</div>`}
function lesView(chips,adm){const k=nk(LQ);const L=LESIONES.filter(l=>!k||nk(l.nombre+' '+(l.descripcion||'')).includes(k));
  return `<h1>Repositorio</h1><p class="lead">Lesiones con su protocolo (fases y objetivos; algunas con variantes) y los test recomendados. Al asignar una lesión a un deportista (Programación › Objetivos) se copia su protocolo.</p>${chips}
   <div class="sec row" style="align-items:center">${adm?'<button class="btn pri" data-a="lesEdit">+ Nueva lesión</button>':''}<input class="inp" id="lQ" type="search" style="width:auto;flex:1 1 220px" placeholder="Buscar lesión" value="${esc(LQ)}" aria-label="Buscar lesión"></div>
   <div class="sec tlist">${L.map(l=>{const op=LOPEN.has(l.id);const V=lesVars(l);const nf=V[0].fases.length;const nr=recTests(l.id).length;
     return `<div class="tcard ${op?'on':''}" id="lc_${l.id}"><div class="row sp" style="align-items:center;flex-wrap:nowrap"><button type="button" class="thead" data-a="lOpen" data-id="${l.id}" aria-expanded="${op}"><span class="chev">${op?'▾':'▸'}</span><span><b>${esc(l.nombre)}</b><br><span class="small muted">${nf?`${V.length>1?V.length+' variantes · ':''}${nf} fases`:'Sin protocolo'} · ${nr} test recomendado${nr!==1?'s':''}</span></span></button>
      ${adm?`<span class="row" style="flex-wrap:nowrap"><button class="btn sm" data-a="lesEdit" data-id="${l.id}">Editar</button><button class="btn sm ghost" data-a="lesDel" data-id="${l.id}" aria-label="Eliminar lesión">✕</button></span>`:''}</div>${op?lesDetail(l):''}</div>`}).join('')||'<div class="empty">Aún no hay lesiones.</div>'}</div>`}
{const _rv=V.repositorio;V.repositorio=()=>{const h=_rv();const tab=P.ui.repoTab||'ej';if((tab!=='tests'&&tab!=='les')||(tab==='les'&&LDRAFT))return h;
  const tpl=document.createElement('template');tpl.innerHTML=h;const ch=tpl.content.querySelector('.sec.chips');const chips=ch?ch.outerHTML:'';
  return tab==='tests'?testsView(chips,isAdmin()):lesView(chips,isAdmin())}}

/* alta y edición de un test (también se asocia a lesiones y a otros test) */
A.testEdit=d=>{const t0=d.id?testById(d.id):null;if(d.id&&!t0)return;
  const t=t0||{nombre:'',tipo:'',unidad:'',bilateral:false,mejor:'mayor',resultado:'posneg',descripcion:'',evalua:'',positivo:'',signos:'',validez:'',fiabilidad:'',referencia:'',complementarios:[],lesiones:[]};
  const ta=(id,l,v,ph,h=54)=>`<label class="f">${l}<textarea class="inp" id="${id}" style="min-height:${h}px" placeholder="${esc(ph||'')}">${esc(v||'')}</textarea></label>`;
  const chk=(name,list,sel)=>`<div class="tchk">${list.map(x=>`<label><input type="checkbox" class="ck" name="${name}" value="${x.id}" ${tArr(sel).includes(x.id)?'checked':''}> ${esc(x.nombre)}</label>`).join('')||'<span class="small muted">—</span>'}</div>`;
  modal(d.id?'Editar test':'Nuevo test',`<label class="f">Nombre<input class="inp" id="tsN" value="${esc(t.nombre)}" placeholder="Lachman"></label>
   <div class="row"><label class="f">Tipo<select class="inp" id="tsT">${Object.entries(TTIPO).map(([k,l])=>`<option value="${k}" ${(t.tipo||'')===k?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="f">Resultado<select class="inp" id="tsR"><option value="posneg" ${t.resultado==='posneg'?'selected':''}>Positivo / negativo</option><option value="num" ${t.resultado!=='posneg'?'selected':''}>Valor numérico</option></select></label>
    <label class="f">Unidad<input class="inp" id="tsU" style="width:7em" value="${esc(t.unidad||'')}" placeholder="cm, s, N…"></label>
    <label class="f">Mejor resultado<select class="inp" id="tsM"><option value="mayor" ${t.mejor!=='menor'?'selected':''}>Mayor</option><option value="menor" ${t.mejor==='menor'?'selected':''}>Menor</option></select></label>
    <label class="row" style="gap:6px;font-weight:600;margin-top:18px"><input type="checkbox" class="ck" id="tsB" ${t.bilateral?'checked':''}> Por lado (LSI)</label></div>
   ${ta('tsE2','Qué pretende evaluar',t.evalua,'Integridad del LCA')}${ta('tsP','Cuándo es positivo (o cuándo hay déficit)',t.positivo,'Traslación anterior aumentada respecto al lado sano')}
   ${ta('tsS','Signos y hallazgos que puede revelar',t.signos,'Rotura del LCA')}${ta('tsD','Protocolo / cómo se hace',t.descripcion,'',70)}
   <div class="row"><div style="flex:1 1 220px">${ta('tsV','Validez',t.validez,'S 81 %, E 85 %')}</div><div style="flex:1 1 220px">${ta('tsF','Fiabilidad',t.fiabilidad,'ICC 0,90')}</div></div>
   <label class="f">Referencia<input class="inp" id="tsRef" value="${esc(t.referencia||'')}" placeholder="Autor, revista y año"></label>
   <div class="small" style="font-weight:700;margin-top:8px">Test complementarios</div>${chk('tsC',TESTS.filter(x=>x.id!==d.id),t.complementarios)}
   <div class="small" style="font-weight:700;margin-top:8px">Lesiones en las que se recomienda</div>${chk('tsL',LESIONES,t.lesiones)}
   <p class="small" id="tsE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Guardar test',pri:true,f:box=>{const v=id=>box.querySelector('#'+id).value.trim();const sel=n=>[...box.querySelectorAll(`input[name="${n}"]:checked`)].map(x=>x.value);
     const row={nombre:v('tsN'),tipo:box.querySelector('#tsT').value,resultado:box.querySelector('#tsR').value,unidad:v('tsU'),mejor:box.querySelector('#tsM').value,bilateral:box.querySelector('#tsB').checked,
       evalua:v('tsE2'),positivo:v('tsP'),signos:v('tsS'),descripcion:v('tsD'),validez:v('tsV'),fiabilidad:v('tsF'),referencia:v('tsRef'),complementarios:sel('tsC'),lesiones:sel('tsL'),actualizado:new Date().toISOString()};
     if(!row.nombre){box.querySelector('#tsE').textContent='Pon un nombre.';return false}
     if(TESTS.some(x=>x.id!==d.id&&nk(x.nombre)===nk(row.nombre))){box.querySelector('#tsE').textContent='Ya existe un test con ese nombre.';return false}
     (async()=>{const id=d.id||newPid();const {error}=d.id?await sb.from('tests').update(row).eq('id',id):await sb.from('tests').insert({id,...row});
       if(error){setTimeout(()=>modal('No se pudo guardar',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]),30);return}
       await loadCat();TOPEN.add(id);setSt('Test guardado');render()})();return true}}]);
  const box=$('#modalRoot');const r=box&&box.querySelector('#tsR'),u=box&&box.querySelector('#tsU');const sync=()=>{if(u)u.closest('label').style.display=r.value==='num'?'':'none'};if(r){r.addEventListener('change',sync);sync()}};

/* editor de lesión: variantes, fuente y test recomendados */
{const _le=A.lesEdit;A.lesEdit=d=>{_le(d);if(!LDRAFT)return;const l=d.id?LESIONES.find(x=>x.id===d.id):null;
  LDRAFT.fuente=l?l.fuente||'':'';LDRAFT.rec=l?recTests(l.id).map(t=>t.id):[];
  LDRAFT.variantes=l&&tArr(l.variantes).length?JSON.parse(JSON.stringify(l.variantes)):[];LDRAFT._v=0;if(LDRAFT.variantes.length)LDRAFT.fases=LDRAFT.variantes[0].fases;render()}}
A.ldVar=d=>{const L=LDRAFT;L._v=+d.v;L.fases=L.variantes[L._v].fases=L.variantes[L._v].fases||[];render()};
A.ldVarAdd=()=>{const L=LDRAFT;if(!L.variantes.length)L.variantes=[{id:uid(),nombre:'Variante 1',fases:L.fases}];L.variantes.push({id:uid(),nombre:'Variante '+(L.variantes.length+1),fases:[newPhase(1)]});L._v=L.variantes.length-1;L.fases=L.variantes[L._v].fases;render()};
A.ldVarDel=()=>{const L=LDRAFT;if(L.variantes.length<2)return;confirmM('Quitar variante',`Se quitará «${L.variantes[L._v].nombre}» con sus fases.`,()=>{L.variantes.splice(L._v,1);if(L.variantes.length===1){L.fases=L.variantes[0].fases;L.variantes=[]}else{L._v=0;L.fases=L.variantes[0].fases}render()},'Quitar')};
A.ldRec=d=>{const R=LDRAFT.rec=LDRAFT.rec||[];const k=R.indexOf(d.id);if(k<0)R.push(d.id);else R.splice(k,1)};
{const _ed=lesEditor;lesEditor=function(){let h=_ed();const L=LDRAFT;const V=L.variantes||[];
  const vbar=`<div class="sec ldvar"><div class="row" style="align-items:center">${V.length?`<div class="seg">${V.map((v,i)=>`<button class="pend ${i===L._v?'on':''}" data-a="ldVar" data-v="${i}">${esc(v.nombre||'Variante '+(i+1))}</button>`).join('')}</div>
    <label class="f" style="flex:1 1 200px">Nombre de la variante<input class="inp" data-ld="variantes.${L._v}.nombre" value="${esc((V[L._v]||{}).nombre||'')}"></label><button class="btn sm ghost" data-a="ldVarDel">Quitar variante</button>`:'<span class="small muted">Un solo protocolo.</span>'}
    <button class="btn sm" data-a="ldVarAdd">+ Variante</button></div><p class="small muted" style="margin:4px 0 0">Las variantes (por ejemplo, con o sin cirugía) se ven con un botón cada una dentro de la misma lesión. Las fases de abajo son las de la variante elegida.</p></div>`;
  const extra=`<label class="f" style="margin-top:8px">Fuente del protocolo<input class="inp" data-ld="fuente" value="${esc(L.fuente||'')}" placeholder="Guía, consenso o ensayo"></label>
   <div class="small" style="font-weight:700;margin:12px 0 4px">Test recomendados</div><div class="tchk">${TESTS.map(t=>`<label><input type="checkbox" class="ck" data-a="ldRec" data-id="${t.id}" ${(L.rec||[]).includes(t.id)?'checked':''}> ${esc(t.nombre)}</label>`).join('')||'<span class="small muted">Crea test en la pestaña «Tests».</span>'}</div>${vbar}`;
  return h.replace('<p class="small" id="ldE"',extra+'<p class="small" id="ldE"')}}
A.lesSave=async()=>{const L=LDRAFT;const err=m=>{const e=$('#ldE');if(e)e.textContent=m};
  if(!String(L.nombre||'').trim()){err('Pon un nombre a la lesión.');return}
  if(LESIONES.some(x=>x.id!==L.id&&nk(x.nombre)===nk(L.nombre))){err('Ya existe una lesión con ese nombre.');return}
  const V=(L.variantes||[]).map(v=>({id:v.id||uid(),nombre:String(v.nombre||'').trim()||'Variante',fases:v.fases||[]}));const allF=V.length?V.flatMap(v=>v.fases):L.fases;
  const bad=allF.find(f=>(f.objetivos||[]).some(o=>!String(o.texto||'').trim()||(o.tipo==='grad'&&!(N(o.meta)>0))));if(bad){err(`Revisa «${bad.nombre}»: cada objetivo necesita texto y, si es gradual, una meta mayor que 0.`);return}
  const id=L.id||newPid();const row={nombre:L.nombre.trim(),descripcion:(L.descripcion||'').trim(),fases:V.length?V[0].fases:L.fases,variantes:V,fuente:(L.fuente||'').trim(),actualizado:new Date().toISOString()};
  const {error}=L.id?await sb.from('lesiones').update(row).eq('id',id):await sb.from('lesiones').insert({id,...row});if(error){err('No se pudo guardar: '+error.message);return}
  const want=new Set(L.rec||[]);for(const t of TESTS){const has=tArr(t.lesiones).includes(id);if(has===want.has(t.id))continue;
    const les=has?tArr(t.lesiones).filter(x=>x!==id):[...tArr(t.lesiones),id];const r=await sb.from('tests').update({lesiones:les}).eq('id',t.id);if(r.error)console.error(r.error)}
  LDRAFT=null;await loadCat();LOPEN.add(id);setSt('Lesión guardada');render()};

/* asignar una lesión con variantes: se elige la variante */
{const _la=A.lesAssign;A.lesAssign=()=>{_la();const box=$('#modalRoot');const sel=box&&box.querySelector('#laL');if(!sel)return;
  sel.closest('label').insertAdjacentHTML('afterend','<label class="f" id="laVw" style="display:none">Variante<select class="inp" id="laV"></select></label>');
  const sync=()=>{const l=LESIONES.find(x=>x.id===sel.value);const V=l&&tArr(l.variantes).length>1?l.variantes:null;const w=box.querySelector('#laVw');w.style.display=V?'':'none';
    box.querySelector('#laV').innerHTML=V?V.map((v,i)=>`<option value="${i}">${esc(v.nombre)} (${(v.fases||[]).length} fases)</option>`).join(''):''};
  sel.addEventListener('change',sync);sync();
  const ok=[...box.querySelectorAll('button')].find(b=>b.textContent.trim()==='Asignar');if(!ok)return;
  ok.addEventListener('click',()=>{const l=LESIONES.find(x=>x.id===sel.value);if(!l||!(tArr(l.variantes).length>1))return;const v=l.variantes[+box.querySelector('#laV').value||0];if(!v)return;
    const keep={fases:l.fases,nombre:l.nombre};l.fases=v.fases;l.nombre=l.nombre+' · '+v.nombre;setTimeout(()=>{l.fases=keep.fases;l.nombre=keep.nombre},0)},true)}}

/* en la lesión del deportista: test recomendados, con botón para asignarlos */
A.lesRecAsig=d=>{const ids=String(d.v||'').split(',').filter(Boolean);mut(()=>{P.testAsig=[...new Set([...(P.testAsig||[]),...ids])]})};
{const _lc=lesCard;lesCard=function(l,li,ro){const h=_lc(l,li,ro);const cat=l.lesionId?LESIONES.find(x=>x.id===l.lesionId):null;if(!cat||l.alta)return h;const rec=recTests(cat.id);if(!rec.length)return h;
  const asg=new Set(P.testAsig||[]);const falt=rec.filter(t=>!asg.has(t.id)).map(t=>t.id);
  const box=`<div class="lrec" style="margin-top:10px"><b>Test recomendados</b><p class="small" style="margin:2px 0 6px">Se recomienda realizar estos test en esta lesión.</p><div class="small">${rec.map(t=>`${esc(t.nombre)}${asg.has(t.id)?' ✓':''}`).join(' · ')}</div>
   ${!ro&&falt.length?`<button class="btn sm" style="margin-top:6px" data-a="lesRecAsig" data-v="${falt.join(',')}">Asignar al deportista (${falt.length})</button>`:''}</div>`;
  const k=h.lastIndexOf('</div>');return k<0?h+box:h.slice(0,k)+box+h.slice(k)}}

/* resultado positivo / negativo en la sesión */
function pnSel(path,val){return `<select class="inp pnsel" data-b="${path}" data-t="n" aria-label="Resultado"><option value="" ${val==null?'selected':''}>—</option><option value="1" ${val===1?'selected':''}>Positivo</option><option value="0" ${val===0?'selected':''}>Negativo</option></select>`}
