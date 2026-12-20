"use strict";
/* ============ ASCENDR · módulo 44 (v5.08): diagnóstico diferencial ============
   Tabla diferenciales (una fila por cuadro clínico de cada biblioteca; solo profesionales):
     {id, propietario, region, cuadro, lesiones:[lesionId],
      datos:{nota, items:[{lesionId, claves, tests:[{testId, valor, uso:'confirma'|'descarta'|'orienta'}]}],
             fuentes:[{cita, cuartil, tipo, herramienta, calidad}]}}
   Dónde se ve: Repositorio › Diagnóstico diferencial (por región y cuadro, con editor), en la ficha de cada lesión
   («Se confunde con…»), en la de cada test («Útil para diferenciar…») y en Fisioterapia › Diagnóstico, que añade los
   test marcados a la Valoración del paciente. */
let DIFS=[],DDRAFT=null,DDQ='';
const DDREG=['Hombro','Codo','Mano y muñeca','Columna cervical','Columna lumbar y pelvis','Cadera e ingle','Muslo y glúteo','Rodilla','Pierna','Tobillo y pie','Otra'];
const DDUSO={confirma:'Confirma',descarta:'Descarta',orienta:'Orienta'};
const ddNorm=r=>{const d=r.datos&&typeof r.datos==='object'?r.datos:{};
  return {...r,region:r.region||'Otra',cuadro:r.cuadro||'',lesiones:Array.isArray(r.lesiones)?r.lesiones:[],
    datos:{nota:d.nota||'',items:(Array.isArray(d.items)?d.items:[]).map(i=>({lesionId:i.lesionId||'',claves:i.claves||'',tests:(Array.isArray(i.tests)?i.tests:[]).map(t=>({testId:t.testId||'',valor:t.valor||'',uso:DDUSO[t.uso]?t.uso:'orienta'}))})),
      fuentes:(Array.isArray(d.fuentes)?d.fuentes:[]).map(f=>({cita:f.cita||'',cuartil:f.cuartil||'',tipo:f.tipo||'',herramienta:f.herramienta||'',calidad:f.calidad||''}))}}};
const ddOrd=(a,b)=>{const ra=DDREG.indexOf(a.region),rb=DDREG.indexOf(b.region);return (ra<0?99:ra)-(rb<0?99:rb)||a.cuadro.localeCompare(b.cuadro,'es')};
async function loadDifs(){if(!sb||!ME||!isPro()){DIFS=[];return}
  try{const {data,error}=await sb.from('diferenciales').select('*').eq('propietario',ME.id);if(error)throw error;DIFS=(data||[]).map(ddNorm).sort(ddOrd)}
  catch(e){console.warn('diferenciales',e&&e.message);DIFS=[]}}
{const _lc=loadCat;loadCat=async function(...a){await Promise.all([_lc(...a),loadDifs()])}}
const lesById=id=>LESIONES.find(l=>l.id===id)||null;
const ddLesN=id=>(lesById(id)||{}).nombre||'Lesión eliminada';
const ddTestN=id=>(testById(id)||{}).nombre||'Test eliminado';
const ddForLes=id=>DIFS.filter(c=>c.datos.items.some(i=>i.lesionId===id));
const ddForTest=id=>DIFS.filter(c=>c.datos.items.some(i=>i.tests.some(t=>t.testId===id)));

/* ---------- ficha de un cuadro clínico ---------- */
function ddCard(c,o={}){const adm=isPro()&&!o.ro;
  const items=c.datos.items.map(i=>`<div class="ddl"><b>${esc(ddLesN(i.lesionId))}</b>${i.claves?`<p class="small" style="margin:4px 0 6px;white-space:pre-wrap">${esc(i.claves)}</p>`:''}
    ${i.tests.length?`<ul class="ddt">${i.tests.map(t=>`<li>${o.pick&&testById(t.testId)?`<label class="row" style="gap:6px;align-items:flex-start;flex-wrap:nowrap"><input type="checkbox" class="ck" data-ddt="${t.testId}"> <span>`:'<span>'}<span class="dduso u-${t.uso}">${DDUSO[t.uso]}</span> ${esc(ddTestN(t.testId))}${t.valor?` <span class="small muted">· ${esc(t.valor)}</span>`:''}</span>${o.pick&&testById(t.testId)?'</label>':''}</li>`).join('')}</ul>`:'<p class="small muted" style="margin:0">Sin test: se diferencia por la historia clínica.</p>'}</div>`).join('');
  const src=c.datos.fuentes;
  return `<div class="ddc" id="dd_${c.id}"><div class="row sp" style="align-items:flex-start"><div><b>${esc(c.cuadro||'Cuadro clínico')}</b> <span class="tag">${esc(c.region)}</span></div>
    ${adm?`<span class="row" style="flex-wrap:nowrap"><button class="btn sm" data-a="ddEdit" data-id="${c.id}">Editar</button><button class="btn sm ghost" data-a="ddDel" data-id="${c.id}" aria-label="Eliminar el cuadro ${esc(c.cuadro)}">✕</button></span>`:''}</div>
   ${c.datos.nota?`<p class="small" style="margin:6px 0 0;white-space:pre-wrap">${esc(c.datos.nota)}</p>`:''}
   <div class="ddgrid">${items}</div>
   ${src.length?`<details class="ddf"><summary class="small">Fuentes y calidad de la evidencia (${src.length})</summary><div class="scroll"><table class="t small"><thead><tr><th>Fuente</th><th>Cuartil</th><th>Diseño</th><th>Herramienta</th><th>Calidad</th></tr></thead><tbody>${src.map(f=>`<tr><td>${esc(f.cita)}</td><td>${esc(f.cuartil||'—')}</td><td>${esc(f.tipo||'—')}</td><td>${esc(f.herramienta||'—')}</td><td>${esc(f.calidad||'—')}</td></tr>`).join('')}</tbody></table></div></details>`:''}</div>`}
function ddMatch(c,k){if(!k)return true;return nk([c.cuadro,c.region,c.datos.nota,...c.datos.items.flatMap(i=>[ddLesN(i.lesionId),i.claves,...i.tests.map(t=>ddTestN(t.testId))])].join(' ')).includes(k)}
function ddList(){const k=nk(DDQ);const L=DIFS.filter(c=>ddMatch(c,k));if(!DIFS.length)return `<div class="empty">Aún no hay cuadros clínicos.${isPro()?' Crea el primero con «+ Cuadro clínico».':''}</div>`;
  if(!L.length)return '<div class="empty">Ningún cuadro coincide con la búsqueda.</div>';
  const regs=[...new Set(L.map(c=>c.region))];return regs.map(r=>{const C=L.filter(c=>c.region===r);return `<h3 class="ddreg">${esc(r)} <small class="muted">${C.length}</small></h3>${C.map(c=>ddCard(c)).join('')}`}).join('')}

/* ---------- editor ---------- */
const ddBlank=()=>({id:null,region:'Rodilla',cuadro:'',datos:{nota:'',items:[{lesionId:'',claves:'',tests:[]},{lesionId:'',claves:'',tests:[]}],fuentes:[]}});
function ddEditor(){const D=DDRAFT;const inp=(p,v,ph,w)=>`<input class="inp" data-dd="${p}" value="${esc(v||'')}" placeholder="${esc(ph||'')}"${w?` style="width:${w}"`:''}>`;
  const ta=(p,v,ph,r=2)=>`<textarea class="inp" data-dd="${p}" rows="${r}" placeholder="${esc(ph||'')}">${esc(v||'')}</textarea>`;
  const sel=(p,v,opts,lab)=>`<select class="inp" data-dd="${p}"${lab?` aria-label="${esc(lab)}"`:''}>${opts.map(([k,l])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const lesO=[['','— Lesión del repositorio —'],...LESIONES.map(l=>[l.id,l.nombre])],testO=[['','— Test —'],...TESTS.map(t=>[t.id,t.nombre])];
  return `<div class="sec card ddedit"><div class="row sp"><h3>${D.id?'Editar cuadro clínico':'Nuevo cuadro clínico'}</h3><span class="row"><button class="btn" data-a="ddCancel">Cancelar</button><button class="btn pri" data-a="ddSave">Guardar cuadro</button></span></div>
   <div class="row" style="margin-top:8px"><label class="f">Región${sel('region',D.region,DDREG.map(r=>[r,r]))}</label><label class="f" style="flex:1 1 260px">Cuadro clínico (síntoma de consulta)${inp('cuadro',D.cuadro,'Dolor lateral de cadera')}</label></div>
   <label class="f">Nota${ta('datos.nota',D.datos.nota,'Pueden coexistir, signos de alarma, cuándo derivar…')}</label>
   <div class="small" style="font-weight:700;margin-top:10px">Lesiones que se confunden</div>
   ${D.datos.items.map((i,ii)=>`<div class="ddedl"><div class="row" style="align-items:end"><label class="f" style="flex:1 1 260px">Lesión${sel(`datos.items.${ii}.lesionId`,i.lesionId,lesO)}</label><button class="btn sm ghost" data-a="ddLesDel" data-i="${ii}">Quitar lesión</button></div>
     <label class="f">Claves de la historia y la exploración${ta(`datos.items.${ii}.claves`,i.claves,'Dónde duele, qué lo agrava, edad, movilidad…')}</label>
     ${i.tests.map((t,ti)=>`<div class="row" style="align-items:end"><label class="f" style="flex:1 1 200px">Test${sel(`datos.items.${ii}.tests.${ti}.testId`,t.testId,testO)}</label><label class="f" style="flex:1 1 160px">Valor${inp(`datos.items.${ii}.tests.${ti}.valor`,t.valor,'S 80 %, CV+ 12…')}</label><label class="f">Uso${sel(`datos.items.${ii}.tests.${ti}.uso`,t.uso,Object.entries(DDUSO))}</label><button class="btn sm ghost" data-a="ddTestDel" data-i="${ii}" data-j="${ti}" aria-label="Quitar test">✕</button></div>`).join('')}
     <button class="btn sm" data-a="ddTestAdd" data-i="${ii}">+ Test</button></div>`).join('')}
   <button class="btn sm" data-a="ddLesAdd">+ Lesión</button>
   <div class="small" style="font-weight:700;margin-top:12px">Fuentes y calidad de la evidencia</div>
   ${D.datos.fuentes.map((f,fi)=>`<div class="ddedl"><label class="f">Cita${ta(`datos.fuentes.${fi}.cita`,f.cita,'Autor, título, revista y año',1)}</label>
     <div class="row" style="align-items:end"><label class="f">Cuartil${inp(`datos.fuentes.${fi}.cuartil`,f.cuartil,'Q1 · Sport Sciences','12em')}</label><label class="f" style="flex:1 1 160px">Diseño${inp(`datos.fuentes.${fi}.tipo`,f.tipo,'Revisión sistemática')}</label><label class="f">Herramienta${inp(`datos.fuentes.${fi}.herramienta`,f.herramienta,'AMSTAR 2','9em')}</label><button class="btn sm ghost" data-a="ddSrcDel" data-i="${fi}" aria-label="Quitar fuente">✕</button></div>
     <label class="f">Calidad${inp(`datos.fuentes.${fi}.calidad`,f.calidad,'Moderada: …')}</label></div>`).join('')}
   <button class="btn sm" data-a="ddSrcAdd">+ Fuente</button><p class="small" id="ddErr" style="margin:8px 0 0;color:var(--bad)"></p></div>`}
const ddKeepRender=()=>{const y=window.scrollY;render();window.scrollTo(0,y)};
A.ddNew=()=>{DDRAFT=ddBlank();render();window.scrollTo(0,0)};
A.ddEdit=d=>{const c=DIFS.find(x=>x.id===d.id);if(!c)return;DDRAFT=JSON.parse(JSON.stringify(c));RUI().repoTab='dd';$('#modalRoot').innerHTML='';render();window.scrollTo(0,0)};
A.ddCancel=()=>{DDRAFT=null;render()};
A.ddLesAdd=()=>{if(!DDRAFT)return;DDRAFT.datos.items.push({lesionId:'',claves:'',tests:[]});ddKeepRender()};
A.ddLesDel=d=>{if(!DDRAFT)return;DDRAFT.datos.items.splice(+d.i,1);ddKeepRender()};
A.ddTestAdd=d=>{const i=DDRAFT&&DDRAFT.datos.items[+d.i];if(!i)return;i.tests.push({testId:'',valor:'',uso:'orienta'});ddKeepRender()};
A.ddTestDel=d=>{const i=DDRAFT&&DDRAFT.datos.items[+d.i];if(!i)return;i.tests.splice(+d.j,1);ddKeepRender()};
A.ddSrcAdd=()=>{if(!DDRAFT)return;DDRAFT.datos.fuentes.push({cita:'',cuartil:'',tipo:'',herramienta:'',calidad:''});ddKeepRender()};
A.ddSrcDel=d=>{if(!DDRAFT)return;DDRAFT.datos.fuentes.splice(+d.i,1);ddKeepRender()};
document.addEventListener('input',e=>{const el=e.target.closest&&e.target.closest('[data-dd]');if(el&&DDRAFT){setP(DDRAFT,el.dataset.dd,el.value);return}
  if(e.target.id==='ddQ'){DDQ=e.target.value;const b=$('#ddList');if(b)b.innerHTML=ddList()}});
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('[data-dd]');if(el&&DDRAFT)setP(DDRAFT,el.dataset.dd,el.value);
  if(e.target.id==='ddFisSel'){FIS.ddLes=e.target.value;render()}});
A.ddSave=async()=>{const D=DDRAFT;if(!D)return;const err=m=>{const x=$('#ddErr');if(x)x.textContent=m};
  const items=D.datos.items.map(i=>({lesionId:i.lesionId,claves:(i.claves||'').trim(),tests:i.tests.filter(t=>t.testId).map(t=>({testId:t.testId,valor:(t.valor||'').trim(),uso:DDUSO[t.uso]?t.uso:'orienta'}))})).filter(i=>i.lesionId);
  const ids=items.map(i=>i.lesionId);
  if(!(D.cuadro||'').trim())return err('Escribe el cuadro clínico (por ejemplo, «Dolor lateral de cadera»).');
  if(new Set(ids).size<2)return err('Elige al menos dos lesiones distintas que se puedan confundir.');
  if(new Set(ids).size!==ids.length)return err('Hay una lesión repetida.');
  const row={region:D.region,cuadro:D.cuadro.trim(),lesiones:ids,datos:{nota:(D.datos.nota||'').trim(),items,fuentes:D.datos.fuentes.filter(f=>(f.cita||'').trim()).map(f=>({cita:f.cita.trim(),cuartil:(f.cuartil||'').trim(),tipo:(f.tipo||'').trim(),herramienta:(f.herramienta||'').trim(),calidad:(f.calidad||'').trim()}))}};
  setSt('Guardando…');const {error}=D.id?await sb.from('diferenciales').update(row).eq('id',D.id):await sb.from('diferenciales').insert({id:newPid(),...row});
  if(error){setSt('');err(/duplicate|unique/i.test(error.message)?'Ya tienes un cuadro clínico con ese nombre.':'No se pudo guardar: '+error.message);return}
  DDRAFT=null;await loadDifs();setSt('Guardado');render()};
A.ddDel=d=>{const c=DIFS.find(x=>x.id===d.id);if(!c)return;confirmM('Eliminar cuadro clínico',`Se quitará «${esc(c.cuadro)}» de tu diagnóstico diferencial. Las lesiones y los test no cambian.`,async()=>{
  const {error}=await sb.from('diferenciales').delete().eq('id',c.id);if(error){toast('No se pudo eliminar: '+error.message);return}await loadDifs();render()},'Eliminar')};
A.ddShow=d=>{const c=DIFS.find(x=>x.id===d.id);if(!c)return;modal(c.cuadro,ddCard(c,{ro:true}),[{l:'Cerrar'},...(isPro()?[{l:'Editar',f:()=>{A.ddEdit({id:c.id});return false}}]:[])]);const m=$('#modalRoot .modal');if(m)m.classList.add('wide')};

/* ---------- Repositorio: pestaña «Diagnóstico diferencial» ---------- */
function ddView(chips){return `<h1>Repositorio</h1><p class="lead">Diagnóstico diferencial: para cada cuadro clínico (el síntoma con el que llega el paciente), las lesiones que se pueden confundir, las claves para distinguirlas y los test que ayudan a confirmar o descartar cada una, con sus fuentes y la calidad de la evidencia.</p>${chips}
  ${DDRAFT?ddEditor():`<div class="sec row" style="align-items:center">${isPro()?'<button class="btn pri" data-a="ddNew">+ Cuadro clínico</button>':''}<input class="inp" id="ddQ" type="search" style="width:auto;flex:1 1 240px" placeholder="Buscar cuadro, lesión o test" value="${esc(DDQ)}" aria-label="Buscar en el diagnóstico diferencial"></div>
  <div class="sec" id="ddList">${ddList()}</div>`}`}
{const _rv=V.repositorio;V.repositorio=()=>{if(!isPro())return _rv();const ui=RUI();const tab=ui.repoTab||'ej';
  const chip=on=>`<button class="chip ${on?'on':''}" data-a="repoTab" data-v="dd">Diagnóstico diferencial<small>${DIFS.length}</small></button>`;
  const addChip=(h,on)=>h.replace(/(<button class="chip[^"]*" data-a="repoTab" data-v="les">[\s\S]*?<\/button>)/,`$1${chip(on)}`);
  if(tab!=='dd'){if(DDRAFT)DDRAFT=null;return addChip(_rv(),false)}
  ui.repoTab='les';let h;try{h=_rv()}finally{ui.repoTab='dd'}
  const tpl=document.createElement('template');tpl.innerHTML=h;const ch=tpl.content.querySelector('.sec.chips');if(ch)ch.querySelectorAll('.chip.on').forEach(x=>x.classList.remove('on'));
  return ddView(addChip(ch?ch.outerHTML:'',true))}}

/* ---------- ficha de la lesión y del test ---------- */
if(typeof lesDetail==='function'){const _ld=lesDetail;lesDetail=function(l){const h=_ld(l);const C=isPro()?ddForLes(l.id):[];if(!C.length)return h;
  const box=`<div class="lrec ddles"><b>Se confunde con</b>${C.map(c=>`<div class="small" style="margin-top:4px">${esc(c.cuadro)}: ${c.datos.items.filter(i=>i.lesionId!==l.id).map(i=>esc(ddLesN(i.lesionId))).join(', ')} <button class="btn sm ghost" data-a="ddShow" data-id="${c.id}">Ver diagnóstico diferencial</button></div>`).join('')}</div>`;
  return h.replace(/<\/div>\s*$/,box+'</div>')}}
if(typeof testDetail==='function'){const _td=testDetail;testDetail=function(t){const h=_td(t);const C=isPro()?ddForTest(t.id):[];if(!C.length)return h;
  const box=`<div class="lrec ddles"><b>Útil para diferenciar</b>${C.map(c=>{const it=c.datos.items.filter(i=>i.tests.some(x=>x.testId===t.id));return `<div class="small" style="margin-top:4px">${esc(c.cuadro)}: ${it.map(i=>{const x=i.tests.find(y=>y.testId===t.id);return `${DDUSO[x.uso].toLowerCase()} ${esc(ddLesN(i.lesionId))}${x.valor?` (${esc(x.valor)})`:''}`}).join('; ')} <button class="btn sm ghost" data-a="ddShow" data-id="${c.id}">Ver</button></div>`}).join('')}</div>`;
  return h.replace(/<\/div>\s*$/,box+'</div>')}}

/* ---------- Fisioterapia › Diagnóstico ---------- */
if(typeof diagView==='function'){const _dv=diagView;diagView=function(pa,d){const h=_dv(pa,d);if(!isPro())return h;
  const conDd=[...new Set(DIFS.flatMap(c=>c.datos.items.map(i=>i.lesionId)))].filter(id=>lesById(id)).sort((a,b)=>ddLesN(a).localeCompare(ddLesN(b),'es'));
  const def=d.anam&&conDd.includes(d.anam.lesionId)?d.anam.lesionId:'';const lid=FIS.ddLes!=null&&(FIS.ddLes===''||conDd.includes(FIS.ddLes))?FIS.ddLes:def;
  const C=lid?ddForLes(lid):[];
  const body=!DIFS.length?'<p class="small muted" style="margin:6px 0 0">Aún no hay diagnóstico diferencial en tu biblioteca (Repositorio › Diagnóstico diferencial).</p>'
    :`<label class="f" style="margin-top:8px;max-width:32em">Lesión que sospechas<select class="inp" id="ddFisSel"><option value="">— Elige una lesión —</option>${conDd.map(id=>`<option value="${id}" ${id===lid?'selected':''}>${esc(ddLesN(id))}</option>`).join('')}</select></label>
     ${C.map(c=>ddCard(c,{ro:true,pick:true})).join('')}
     ${C.length?'<div class="row" style="margin-top:8px"><button class="btn" data-a="ddFisAdd">Añadir los test marcados a la Valoración</button></div>':''}`;
  return h+`<div class="sec card" id="ddFis"><h3>Diagnóstico diferencial</h3><p class="small muted" style="margin:4px 0 0">Elige la lesión que sospechas para ver con cuáles se puede confundir y qué test ayudan a diferenciarlas. Marca los que quieras hacer y añádelos a la Valoración.</p>${body}</div>`}}
A.ddFisAdd=()=>{const pa=PA();if(!pa)return;const ids=[...new Set([...document.querySelectorAll('#ddFis input[data-ddt]:checked')].map(x=>x.dataset.ddt))];
  if(!ids.length){toast('Marca primero algún test');return}const v=PD(pa).val;const hoy=fd(today());let n=0;
  ids.forEach(id=>{const t=testById(id);if(!t)return;const k=t.tipo==='funcional'?'func':'orto';v[k]=v[k]||[];if(v[k].some(r=>r.testId===id&&r.fecha===hoy))return;
    v[k].push(k==='orto'?{id:uid(),fecha:hoy,testId:id,lado:'',res:'',notas:''}:{id:uid(),fecha:hoy,testId:id,lado:'',valor:null,notas:''});v.on=v.on||{};v.on[k]=true;n++});
  if(n){fSave(pa);render()}toast(n?`Añadido${n>1?'s':''} ${n} test a la Valoración de hoy`:'Esos test ya estaban en la Valoración de hoy')};
