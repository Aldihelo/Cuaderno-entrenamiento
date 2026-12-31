"use strict";
/* 7.03 · solo los ejercicios marcados «RM» en el repositorio (columna ejercicios.rm) tienen apartado RM y salen en el resumen;
   la programación sigue estimando el RM de cualquier ejercicio */
const rmEjOn=k=>{const L=typeof REPO!=='undefined'?REPO:[];const n=nk(k||'');return L.some(r=>r.rm&&nk(r.nombre)===n)};
/* ASCENDR 6.03 · historial único por ejercicio (Rendimiento › Fuerza)
   Junta en una sola lista lo anotado en las sesiones (cualquier ejercicio con carga y los tests de autoevaluación),
   los registros VBT y los añadidos a mano (P.vbt sin velocidad). Mismo día y misma carga = una fila.
   Cada fila se edita y se borra: VBT y manual se borran; lo de una sesión se oculta de la evolución (evoOff) sin tocar la sesión.
   El RM por día que usa la programación (rmSeries) sale de aquí: test directo, %RM o autoevaluación hasta el fallo > perfil carga-velocidad.
   6.04: el carácter del esfuerzo de una sesión ya no estima el RM (sin saber cuántas repeticiones quedaban no se puede);
   la carga de la sesión se compara con el RM vigente (realEst: ≈ %RM y repeticiones posibles con Nuzzo 2024). */
const EH_SRC={ses:'Sesión',vbt:'VBT',man:'Manual',test:'Test'};
function ehAll(){const out=[];
  (P.vbt||[]).forEach((e,i)=>{if(!e.ex||!e.date||N(e.load)==null)return;
    out.push({k:nk(e.ex),name:e.ex,date:e.date,load:N(e.load),src:N(e.vel)!=null?'vbt':'man',ref:'v:'+(e.id||'#'+i),ser:N(e.ser),reps:e.reps??'',ceE:N(e.repE),ceT:N(e.repT),vel:N(e.vel),int:N(e.int),fallo:!!e.fallo,note:e.note||''})});
  Object.entries(P.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach((s,si)=>{if(s.status==='skipped')return;(s.blocks||[]).forEach((b,bi)=>(b.items||[]).forEach((it,ii)=>{if(!it.name||it.done===false)return;
    if(b.cat==='autoeval'){aeTries(it).forEach((t,ti)=>{const load=N(t.load);if(load==null)return;out.push({k:nk(it.name),name:it.name,date,load,src:'test',ref:`a:${date}:${si}:${bi}:${ii}:${ti}`,ser:1,reps:t.reps??'',ceE:null,ceT:N(t.reps),sess:s.name,hid:!!t.evoOff})});return}
    if(N(it.dLoad)==null)return;out.push({k:nk(it.name),name:it.name,date,load:N(it.dLoad),src:'ses',ref:`s:${date}:${si}:${bi}:${ii}`,ser:N(it.dSer),reps:it.dReps??'',ceE:N(it.dCeE),ceT:N(it.dCeT),sess:s.name,hid:!!it.evoOff})}))}));
  return out}
/* 6.04.1 · repeticiones hasta el fallo (autoevaluación o registro a mano marcado «hasta el fallo»): estiman el RM solo con
   RM_NRM_MAX repeticiones o menos; con más, la estimación pierde fiabilidad (Reynolds et al., 2006; Mayhew et al., 2008) */
const RM_NRM_MAX=10;const ehRepsN=v=>{const m=String(v??'').match(/\d+(?:[.,]\d+)?/);return m?NC(m[0]):null};
const ehNrm=r=>r.src==='test'?N(r.ceT):r.fallo?ehRepsN(r.reps):null;
function ehRM(r){if(r.int)return {rm:r.load/(r.int/100),src:'test',rank:3};
  const n=ehNrm(r);if(n==null)return null;if(!(n>=1&&n<=RM_NRM_MAX))return null;const p=aePct(n);return p?{rm:r.load/(p/100),src:r.src==='test'?'auto':'nrm',rank:3}:null}
const ehKey=r=>r.date+'|'+Math.round(r.load*2)/2;
function ehRows(k){const by=new Map();ehAll().filter(r=>r.k===k&&!r.hid).forEach(r=>{const key=ehKey(r);if(!by.has(key))by.set(key,{key,date:r.date,load:r.load,m:[]});by.get(key).m.push(r)});
  return [...by.values()].map(g=>{const f=(prop,pref)=>{for(const s of pref)for(const x of g.m)if(x.src===s&&x[prop]!=null&&x[prop]!=='')return x[prop];return null};
    const S=['ses','test','man','vbt'];g.m.sort((a,b)=>S.indexOf(a.src)-S.indexOf(b.src));const srcs=[...new Set(g.m.map(x=>x.src))].sort((a,b)=>S.indexOf(a)-S.indexOf(b));let best=null;g.m.forEach(x=>{const r=ehRM(x);if(r&&(!best||r.rank>best.rank||(r.rank===best.rank&&r.rm>best.rm)))best=r});
    return {...g,srcs,ser:f('ser',S),reps:f('reps',S),ceE:f('ceE',S),ceT:f('ceT',S),vel:f('vel',['vbt']),int:f('int',['vbt','man']),rm:best,sess:f('sess',['ses','test'])}}).sort((a,b)=>b.date.localeCompare(a.date)||b.load-a.load)}
function ehNames(){const m=new Map();ehAll().forEach(r=>{if(!m.has(r.k))m.set(r.k,r.name)});const C=exCatalog();Object.keys(C.disp||{}).forEach(k=>{if(m.has(k))m.set(k,C.disp[k])});return m}
/* RM por día para la programación: test, %RM o autoevaluación (3) > perfil carga-velocidad (2) */
rmSeries=function(name){const k=nk(name),by={};const put=(date,rm,src,rank)=>{if(!(rm>0)||!isFinite(rm))return;const c=by[date];if(!c||rank>c.rank||(rank===c.rank&&rm>c.rm))by[date]={date,rm,src,rank}};
  ehAll().forEach(r=>{if(r.k!==k||r.hid)return;const x=ehRM(r);if(x)put(r.date,x.rm,x.src,x.rank)});
  const mvt=vbtMvt(name);if(mvt!=null)lvProfiles(name).forEach(p=>put(p.date,(mvt-p.a)/p.b,'vel',2));
  return Object.values(by).sort((a,b)=>a.date.localeCompare(b.date))};
const EH_RMSRC={test:'test o %RM',auto:'test de autoevaluación',vel:'perfil carga-velocidad',nrm:'test de nRM hasta el fallo'};
/* referencias: v:<id> (P.vbt), s:<fecha>:<si>:<bi>:<ii> (ejercicio de una sesión), a:…:<ti> (intento de autoevaluación) */
function ehObj(ref){const p=ref.split(':');if(p[0]==='v'){const id=p.slice(1).join(':');return id[0]==='#'?(P.vbt||[])[+id.slice(1)]:(P.vbt||[]).find(e=>e.id===id)}
  const it=P.log?.[p[1]]?.sessions?.[+p[2]]?.blocks?.[+p[3]]?.items?.[+p[4]];if(!it)return null;if(p[0]==='s')return it;
  if(!Array.isArray(it.tries))it.tries=aeTries(it).map(t=>({...t}));return it.tries[+p[5]]||null}
function ehLab(r){return r.src==='ses'?`Sesión «${(r.sess||'').trim()}»`:r.src==='test'?`Autoevaluación en «${(r.sess||'').trim()}»`:r.src==='vbt'?'Registro VBT':'Registro manual'}
const ehNum=v=>v==null||v===''?'':String(v).replace('.',',');
function ehFields(r,j){const f=(id,l,v,w='6em',im='decimal')=>`<label class="f">${l}<input class="inp" style="width:${w}" id="eh${id}${j}" inputmode="${im}" value="${esc(ehNum(v))}"></label>`;
  if(r.src==='test')return `<div class="row" style="align-items:end">${f('L','Carga kg',r.load)}${f('R','Reps hasta el fallo',r.ceT,'7em','numeric')}</div>`;
  const base=`${f('L','Carga kg',r.load)}${r.src==='ses'?f('S','Series',r.ser,'4.5em','numeric'):''}<label class="f">Reps<input class="inp" style="width:5em" id="ehP${j}" value="${esc(r.reps||'')}"></label>${f('E','C.E. hechas',r.ceE,'5em','numeric')}${f('T','C.E. posibles',r.ceT,'5em','numeric')}`;
  if(r.src==='ses')return `<div class="row" style="align-items:end">${base}</div>`;
  return `<div class="row" style="align-items:end"><label class="f">Fecha<input class="inp" type="date" id="ehD${j}" value="${esc(r.date)}"></label>${base}${f('I','%RM',r.int,'5em')}${f('V','Vel. media m/s',r.vel)}</div><label class="ehchk"><input type="checkbox" id="ehF${j}" ${r.fallo?'checked':''}><span><b>Hasta el fallo</b> (test de nRM): las repeticiones estiman el RM si son ${RM_NRM_MAX} o menos</span></label>`}
function ehRead(box,j,src){const g=id=>{const el=box.querySelector('#eh'+id+j);return el?el.value.trim():''};const n=id=>{const v=g(id);return v===''?null:NC(v)};
  const o={load:n('L')};if(src==='test')return {load:o.load,reps:n('R')};
  Object.assign(o,{ser:box.querySelector('#ehS'+j)?n('S'):undefined,reps:g('P'),ceE:n('E'),ceT:n('T')});if(src==='ses')return o;const fb=box.querySelector('#ehF'+j);return {...o,date:g('D'),int:n('I'),vel:n('V'),fallo:!!(fb&&fb.checked)}}
function ehSave(r,v){const o=ehObj(r.ref);if(!o)return;
  if(r.src==='test'){o.load=v.load;o.reps=v.reps}
  else if(r.src==='ses'){o.dLoad=v.load;o.dSer=v.ser;o.dReps=v.reps;o.dCeE=v.ceE;o.dCeT=v.ceT}
  else{if(v.date)o.date=v.date;o.load=v.load;if(v.ser!==undefined)o.ser=v.ser;o.reps=v.reps;o.repE=v.ceE;o.repT=v.ceT;o.int=v.int;o.vel=v.vel;if(v.fallo)o.fallo=true;else delete o.fallo}}
function ehGroup(k,key){return ehRows(k).find(g=>g.key===key)}
A.ehEdit=d=>{const g=ehGroup(d.k,d.key);if(!g)return;const nm=ehNames().get(d.k)||d.k;
  modal(`Editar · ${nm} · ${fmtDY(g.date)}`,`${g.m.map((r,j)=>`<div style="border-top:${j?'1px solid var(--line)':'0'};padding-top:${j?'10px':'0'}"><b class="small">${esc(ehLab(r))}</b>${r.src==='ses'||r.src==='test'?'<span class="small muted"> · se cambia también en la sesión</span>':''}${ehFields(r,j)}</div>`).join('')}<p class="small" id="ehErr" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Guardar',pri:true,f:box=>{const vals=g.m.map((r,j)=>ehRead(box,j,r.src));if(vals.some(v=>v.load==null||!(v.load>=0))){box.querySelector('#ehErr').textContent='La carga es obligatoria.';return false}
     if(vals.some((v,j)=>g.m[j].src!=='ses'&&g.m[j].src!=='test'&&!v.date)){box.querySelector('#ehErr').textContent='Pon la fecha.';return false}
     mut(()=>g.m.forEach((r,j)=>ehSave(r,vals[j])))}}])};
A.ehDel=d=>{const g=ehGroup(d.k,d.key);if(!g)return;const del=g.m.filter(r=>r.src==='vbt'||r.src==='man'),hid=g.m.filter(r=>r.src==='ses'||r.src==='test');
  modal('Eliminar registro',`${del.length?`<p>Se ${del.length>1?'borrarán':'borrará'} ${del.map(r=>esc(ehLab(r).toLowerCase())).join(' y ')} del ${esc(fmtDY(g.date))} (${esc(r1(g.load))} kg).</p>`:''}${hid.length?`<p>${hid.map(r=>esc(ehLab(r))).join(' y ')}: deja de contar en la evolución y en el RM, pero la sesión no cambia. Se puede recuperar en «Ocultos».</p>`:''}`,
    [{l:'Cancelar'},{l:'Eliminar',pri:true,f:()=>mut(()=>{hid.forEach(r=>{const o=ehObj(r.ref);if(o)o.evoOff=true});const ids=new Set(del.map(r=>ehObj(r.ref)));P.vbt=(P.vbt||[]).filter(e=>!ids.has(e))})}])};
A.ehShow=d=>{const o=ehObj(d.ref);if(o)mut(()=>{delete o.evoOff})};
A.ehAdd=d=>{const nm=d.k?(ehNames().get(d.k)||''):'';const r={src:'man',date:fd(today()),load:null,ser:d.fallo?1:null,reps:'',ceE:null,ceT:null,int:null,vel:null,fallo:!!d.fallo};
  modal('Añadir registro',`<label class="f">Ejercicio<input class="inp" id="ehX" list="ehXl" value="${esc(nm)}"></label><datalist id="ehXl">${[...ehNames().values()].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>${ehFields(r,0)}
   <p class="small muted" style="margin:0">Con velocidad cuenta como registro VBT. Estiman el RM: el %RM de esa carga, si lo conoces, o las repeticiones de un test hasta el fallo (${RM_NRM_MAX} o menos). Unas repeticiones cualesquiera no (no se sabe cuántas quedaban).</p><p class="small" id="ehErr" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Añadir',pri:true,f:box=>{const ex=box.querySelector('#ehX').value.trim();const v=ehRead(box,0,'man');const err=box.querySelector('#ehErr');
     if(!ex){err.textContent='Escribe el ejercicio.';return false}if(!v.date){err.textContent='Pon la fecha.';return false}if(v.load==null){err.textContent='La carga es obligatoria.';return false}
     P.ui.evoEj=nk(ex);mut(()=>{P.vbt=P.vbt||[];P.vbt.push({id:uid(),ex,date:v.date,load:v.load,ser:v.ser??null,reps:v.reps,repE:v.ceE,repT:v.ceT,int:v.int,vel:v.vel,...(v.fallo?{fallo:true}:{})})})}}])};
function evoEjSection(){const names=ehNames();(typeof REPO!=='undefined'?REPO:[]).forEach(r=>{if(r.rm&&!names.has(nk(r.nombre)))names.set(nk(r.nombre),r.nombre)});
  const keys=[...names.keys()].filter(rmEjOn).sort((a,b)=>names.get(a).localeCompare(names.get(b),'es'));const ed=canEdit();
  const add=ed?'<button class="btn pri sm" data-a="ehAdd" data-k="'+esc(P.ui.evoEj||'')+'">+ Añadir registro</button>':'';
  if(!keys.length)return `<div class="sec card" id="evoEj"><div class="row sp"><h2>RM</h2>${add}</div><div class="empty" style="margin-top:10px">${isPro()?'Marca con el botón <b>RM</b>, en el Repositorio de ejercicios, los ejercicios cuyo RM quieres seguir (por ejemplo, press banca y peso muerto).':'Tu entrenador todavía no ha elegido de qué ejercicios seguir el RM.'}</div></div>`;
  const one=keys.includes(P.ui.evoEj)?P.ui.evoEj:keys[0];const G=ehRows(one);const rs=rmSeries(names.get(one));const hidden=ehAll().filter(r=>r.k===one&&r.hid);
  AFTER.push(()=>lineChart($('#evoEjKg'),[{name:'Carga',unit:' kg',color:'var(--blue)',pts:[...G].reverse().map(g=>[+pd(g.date),g.load])},{name:'RM estimado (el que usa la programación)',unit:' kg',color:'var(--ok)',dash:true,pts:rs.map(r=>[+pd(r.date),r.rm])}],{unit:' kg'}));
  const tag=s=>`<span class="tag${s==='vbt'?' act':''}">${EH_SRC[s]}</span>`;
  const rows=G.map(g=>`<tr><td style="white-space:nowrap">${esc(fmtDY(g.date))}</td><td style="white-space:nowrap" title="${esc(g.m.map(ehLab).join(' · '))}">${g.srcs.map(tag).join(' ')}${g.m.some(x=>x.fallo)?' <span class="tag">Hasta el fallo</span>':''}</td><td class="n">${r1(g.load)} kg</td><td class="n">${g.ser!=null?`${g.ser}×${esc(g.reps||'?')}`:g.reps?`${esc(g.reps)} rep.`:'—'}</td><td class="n">${g.ceT!=null?(g.ceE!=null?`${g.ceE}(${g.ceT})`:`(${g.ceT})`):'—'}</td><td class="n">${g.vel!=null?r2(g.vel)+' m/s':'—'}</td><td class="n">${g.rm?r1(g.load/g.rm.rm*100)+' %':'—'}</td><td class="n" title="${g.rm?esc('Por '+EH_RMSRC[g.rm.src]):g.m.some(x=>ehNrm(x)>RM_NRM_MAX)?esc(`Hasta el fallo con más de ${RM_NRM_MAX} repeticiones: la estimación no es fiable y no se usa`):''}">${g.rm?r1(g.rm.rm)+' kg':g.m.some(x=>ehNrm(x)>RM_NRM_MAX)?`— <span class="small muted">(&gt; ${RM_NRM_MAX} rep.)</span>`:'—'}</td>${ed?`<td style="white-space:nowrap"><button class="btn sm ghost" data-a="ehEdit" data-k="${esc(one)}" data-key="${esc(g.key)}" aria-label="Editar el registro del ${esc(fmtDY(g.date))}">✎</button><button class="btn sm ghost" data-a="ehDel" data-k="${esc(one)}" data-key="${esc(g.key)}" aria-label="Eliminar el registro del ${esc(fmtDY(g.date))}">✕</button></td>`:''}</tr>`).join('');
  const last=rs.at(-1);
  return `<div class="sec card" id="evoEj"><div class="row sp"><h2>RM</h2><span class="row"><select class="inp" style="width:auto;max-width:100%" data-u="evoEj" aria-label="Ejercicio">${keys.map(k=>`<option value="${esc(k)}" ${k===one?'selected':''}>${esc(names.get(k))}</option>`).join('')}</select>${ed?`<button class="btn pri sm" data-a="ehAdd" data-k="${esc(one)}">+ Añadir registro</button>`:''}</span></div>
   <p class="small muted" style="margin:4px 0 0">RM de los ejercicios marcados «RM» en el repositorio, con todos sus registros: cargas de los entrenamientos, registros VBT y los añadidos a mano (el mismo día y la misma carga, en una fila).${last?` RM actual: <b style="color:var(--ink)">${r1(last.rm)} kg</b> (${fmtD(last.date)}, por ${EH_RMSRC[last.src]}).`:''}</p>
   <div class="fig" style="min-height:220px;margin-top:8px"><svg id="evoEjKg"></svg></div>
   <div class="legend"><span><i style="background:var(--blue)"></i>Carga</span><span><i style="background:var(--ok)"></i>RM estimado, el que usa la programación (línea discontinua)</span></div>
   <details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:700">Registros (${G.length})</summary><div class="scroll"><table class="t" style="margin-top:6px"><thead><tr><th>Fecha</th><th>Origen</th><th class="n">Carga</th><th class="n">Series×reps</th><th class="n">C.E.</th><th class="n">Vel.</th><th class="n">%RM</th><th class="n">RM est.</th>${ed?'<th></th>':''}</tr></thead><tbody>${rows}</tbody></table></div>
   <p class="small muted" style="margin:6px 0 0">RM estimado de cada día, por prioridad: test, %RM conocido o repeticiones hasta el fallo (autoevaluación o registro marcado; ${RM_NRM_MAX} o menos, porque con más la estimación pierde fiabilidad); si no, perfil carga-velocidad (con VMT). Las sesiones no cambian el RM: su carga se compara con él (≈ %RM y repeticiones posibles). ${ed?'✎ edita (lo de una sesión se cambia también en la sesión) y ✕ borra; lo que viene de una sesión solo se quita de la evolución.':''}</p></details>
   ${hidden.length&&ed?`<details style="margin-top:8px"><summary class="small" style="cursor:pointer">Ocultos (${hidden.length})</summary><div style="display:grid;gap:4px;margin-top:6px">${hidden.map(r=>`<div class="row sp small"><span>${esc(fmtDY(r.date))} · ${esc(ehLab(r))} · ${r1(r.load)} kg</span><button class="btn sm" data-a="ehShow" data-ref="${esc(r.ref)}">Recuperar</button></div>`).join('')}</div></details>`:''}</div>`}
/* Rendimiento › Fuerza: sin la gráfica de RM repetida; enlace al historial */
{const _va=V.valoraciones;V.valoraciones=()=>{let h=_va();const a=h.indexOf('<div class="sec card"><h3>RM estimado en el tiempo</h3>');if(a<0)return h;const b=h.indexOf('<div class="sec grid"',a);if(b<0)return h;
  return h.slice(0,a)+`<div class="sec card"><div class="row sp"><p class="small muted" style="margin:0;flex:1 1 260px">El RM estimado y todos los registros de cada ejercicio (VBT, sesiones y manuales) están en <b>Rendimiento › Fuerza › Evolución por ejercicio</b>.</p><button class="btn sm" data-a="ehGo">Ver la evolución</button></div></div>`+h.slice(b)}}
A.ehGo=()=>{P.ui.evoTab='fuerza';P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:evoEj']=true;touch('__meta');go('evolucion');setTimeout(()=>{const e=$('#evoEj');if(e)e.scrollIntoView({block:'start'})},80)};
/* Registros manuales con el nombre de un ejercicio: proponer pasarlos a su historial */
{const _mc=manRegCard;manRegCard=function(r,ri){const h=_mc(r,ri);if(!canEdit())return h;const k=nk(r.nombre);if(!ehNames().has(k)&&!exCatalog().disp?.[k])return h;
  const c=r.conceptos.length===1?r.conceptos[0]:r.conceptos.find(x=>nk(x.unidad)==='kg');if(!c)return h;
  return h.replace('<div class="mrgrid">',`<p class="small" style="margin:6px 0 0;color:var(--warn)">«${esc(r.nombre)}» es también un ejercicio: para no tenerlo por duplicado, pasa sus valores (${esc(c.nombre)}) a su evolución. <button class="btn sm" data-a="mrToEx" data-r="${esc(r.id)}">Pasar a su evolución</button></p><div class="mrgrid">`)}}
A.mrToEx=d=>{const r=regById(d.r);if(!r)return;const c=r.conceptos.length===1?r.conceptos[0]:r.conceptos.find(x=>nk(x.unidad)==='kg');if(!c)return;
  const ents=regEntries(r,r.implicit?null:c).filter(({e})=>e.date&&N(e.value)!=null);
  confirmM('Pasar a la evolución del ejercicio',`Se añadirán ${ents.length} registro${ents.length===1?'':'s'} de «${c.nombre}» como carga de «${r.nombre}» en Rendimiento › Fuerza y se eliminará el registro manual «${r.nombre}»${r.conceptos.length>1?' con sus demás conceptos':''}.`,
    ()=>mut(()=>{P.vbt=P.vbt||[];ents.forEach(({e})=>P.vbt.push({id:uid(),ex:r.nombre,date:e.date,load:N(e.value),note:e.note||''}));const ids=new Set(regEntries(r,null).map(x=>x.e.id));
      P.manual=(P.manual||[]).filter(e=>!ids.has(e.id));if(!r.implicit)P.manReg=(P.manReg||[]).filter(x=>x.id!==r.id);P.ui.evoEj=nk(r.nombre)}),'Pasar')};
