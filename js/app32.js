"use strict";
/* ============ ASCENDR · módulo 32 (v3.01) ============
   - Repositorio: clasificación (movilidad, activación, estiramiento, fuerza y propias), miembro (MI/MS) y planos de
     movimiento; aviso si se añade un ejercicio muy parecido a otro; pestaña «Configuración» (solo el administrador).
   - Tipos propios con «Otro…»: tipología de ejercicio en la pauta (tabla tipos, clase 'rol') y de bloque (tipos_bloque).
   - Pauta: variables opcionales por ejercicio con [+] (it.xv: variante, por lado, contracción, segundos, AMRAP, EMOM,
     vídeo); modalidad del bloque (AMRAP / EMOM).
   - Registro: nombre del ejercicio con lápiz, «Visualizar» el vídeo dentro de la sesión, bienestar también al cambiar
     por otra sesión, aviso si falta el esfuerzo percibido, duración propuesta y sesión completada plegada.
   - VBT sin %PV ni repeticiones; VBT y registros manuales solo con ejercicios del repositorio.
   - Clases: repeticiones y tipo de contracción junto al tiempo.
   - Ficha del deportista en modo lectura (✎ Editar); escalas EVA compactas.
   - Perfiles (antes «Deportistas y usuarios»): apartados plegados, archivar deportistas y eliminar cuentas.
   - Mis deportistas: buscador y «+ Añadir deportista»; Mi entrenamiento abre su Resumen.
   - Índices de carga con nombres nuevos, solo para el entrenador (Resumen del deportista, 4 semanas y tendencia) y
     avisos de uniformidad y exigencia.
   - Similitud: por bloques y ejercicios (100 / 50 / 0) y semanal (cambiada de día = la mitad). */

/* ---------- tipos propios ---------- */
let TIPOS=[];
const EJT_FIX=[['fuerza','Fuerza'],['movilidad','Movilidad'],['activacion','Activación'],['estiramiento','Estiramiento']];
const ROLES_FIX=Object.keys(ROLES);
/* los tipos de serie se renombran o se eliminan con una fila en «tipos» con id base-ej-<clave> o base-rol-<clave> (oculto = eliminado) */
const EJT_DEF=Object.fromEntries(EJT_FIX),ROLES_DEF={...ROLES};
const isBase=t=>/^base-(ej|rol)-/.test(t.id);
const baseOv=(cl,k)=>TIPOS.find(t=>t.id===`base-${cl}-${k}`);
const baseHid=(cl,k)=>!!(baseOv(cl,k)||{}).oculto;
const ejTipos=()=>[...EJT_FIX.filter(([k])=>!baseHid('ej',k)),...TIPOS.filter(t=>t.clase==='ejercicio'&&!isBase(t)).map(t=>[t.id,t.nombre])];
const ejTipoName=id=>([...EJT_FIX,...TIPOS.filter(t=>t.clase==='ejercicio'&&!isBase(t)).map(t=>[t.id,t.nombre])].find(t=>t[0]===id)||[])[1]||'';
function tiposApply(){Object.keys(ROLES).forEach(k=>{if(!ROLES_FIX.includes(k))delete ROLES[k]});
  ROLES_FIX.forEach(k=>{ROLES[k]=(baseOv('rol',k)||{}).nombre||ROLES_DEF[k]});EJT_FIX.forEach(t=>{t[1]=(baseOv('ej',t[0])||{}).nombre||EJT_DEF[t[0]]});
  TIPOS.filter(t=>t.clase==='rol'&&!isBase(t)).forEach(t=>{ROLES[t.id]=t.nombre})}
async function tiposLoad(){if(!sb||!ME)return;try{const {data,error}=await sb.from('tipos').select('*').order('orden');if(error)throw error;TIPOS=data||[]}catch(e){console.warn('tipos',e&&e.message);TIPOS=[]}tiposApply()}
{const _al=afterLogin;afterLogin=async function(user){await _al(user);await bootDo(tiposLoad)}}
{const _rf=A.refresh;if(_rf)A.refresh=async()=>{await _rf();await tiposLoad();render()}}
const askName=(title,label,ph)=>new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};
  modal(title,`<label class="f">${esc(label)}<input class="inp" id="anN" maxlength="60" placeholder="${esc(ph||'')}" autocomplete="off"></label><p class="small" id="anE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar',f:()=>fin(null)},{l:'Guardar',pri:true,f:box=>{const v=box.querySelector('#anN').value.trim();if(!v){box.querySelector('#anE').textContent='Escribe un nombre.';return false}fin(v)}}]);
  setTimeout(()=>{const i=$('#anN');if(i)i.focus()},30);
  const root=$('#modalRoot');const obs=new MutationObserver(()=>{if(!root.querySelector('#anN')){obs.disconnect();fin(null)}});obs.observe(root,{childList:true,subtree:true})});
const confirmP=(title,html,ok)=>new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};
  modal(title,html,[{l:'Cancelar',f:()=>fin(false)},{l:ok||'Continuar',pri:true,f:()=>fin(true)}]);
  const root=$('#modalRoot');const obs=new MutationObserver(()=>{if(!root.children.length){obs.disconnect();fin(false)}});obs.observe(root,{childList:true})});
async function tipoNew(clase,nombre){const own=TIPOS.find(t=>t.clase===clase&&!isBase(t)&&nk(t.nombre)===nk(nombre));if(own)return own;
  if(clase==='rol'&&Object.values(ROLES).some(l=>nk(l)===nk(nombre)))return {id:Object.keys(ROLES).find(k=>nk(ROLES[k])===nk(nombre)),nombre};
  if(clase==='ejercicio'){const f=EJT_FIX.find(t=>nk(t[1])===nk(nombre));if(f)return {id:f[0],nombre:f[1]}}
  const row={id:newPid(),clase,nombre:nombre.slice(0,60),orden:100+TIPOS.length};const {error}=await sb.from('tipos').insert(row);
  if(error){modal('No se pudo crear',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return null}TIPOS.push(row);tiposApply();return row}

/* ---------- «Otro…» en el tipo de ejercicio y en el tipo de bloque (microciclo) ---------- */
document.addEventListener('change',async e=>{const t=e.target;if(!t||t.tagName!=='SELECT'||t.value!=='__otro'||!t.dataset||!t.dataset.b)return;
  e.stopImmediatePropagation();const path=t.dataset.b;const isCat=/\.cat$/.test(path);const prev=getP(P,path);t.value=prev||'';
  const nm=await askName(isCat?'Nuevo tipo de bloque':'Nueva tipología de ejercicio','Nombre',isCat?'Pliometría':'Complementario');if(!nm)return;
  if(isCat){const ex=Object.entries(CATS).find(([k,l])=>nk(l)===nk(nm));let id=ex&&ex[0];
    if(!id){id='tb-'+slug(nm);while(CATS[id])id+='-'+Math.random().toString(36).slice(2,4);const row={id,nombre:nm.slice(0,60),color:'#5fd4d6',variables:['int','ctl','ser','reps','load'],orden:100+tbCustom().length};
      const {error}=await sb.from('tipos_bloque').insert(row);if(error){modal('No se pudo crear',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}await tbLoad()}
    mut(()=>setP(P,path,id))}
  else{const r=await tipoNew('rol',nm);if(r)mut(()=>setP(P,path,r.id))}},true);

/* ---------- repositorio: clasificación, miembro y planos ---------- */
const PLANOS=[['sagital','Sagital'],['frontal','Frontal'],['transversal','Transversal']];
const ejTipoSel=(attrs,val,withAll)=>`<select class="inp" ${attrs}>${withAll?'<option value="*">Todas las clasificaciones</option>':''}<option value="" ${!val?'selected':''}>${withAll?'Sin clasificar':'—'}</option>${ejTipos().map(([k,l])=>`<option value="${esc(k)}" ${val===k?'selected':''}>${esc(l)}</option>`).join('')}${isAdmin()&&!withAll?'<option value="__otro">Otro…</option>':''}</select>`;
const limbBtns=(r,act)=>`<div class="seg mini">${[['inf','MI','Miembro inferior'],['sup','MS','Miembro superior'],['mix','MX','Mixto: inferior y superior (tabla de MS)']].map(([k,l,t])=>`<button type="button" class="pend ${r.miembro===k?'on':''}" ${act}="${k}" title="${t}" aria-pressed="${r.miembro===k}">${l}</button>`).join('')}</div>`;
const planBtns=(r,act)=>`<div class="seg mini planos">${PLANOS.map(([k,l])=>`<button type="button" class="pend ${(r.planos||[]).includes(k)?'on':''}" ${act}="${k}" title="Plano ${l.toLowerCase()}" aria-pressed="${(r.planos||[]).includes(k)}">${l[0]}</button>`).join('')}</div>`;
async function repoUpd(r,up){setSt('Guardando…');const {error}=await sb.from('ejercicios').update({...up,actualizado:new Date().toISOString()}).eq('id',r.id);if(error){setSt('No se pudo guardar');modal('No se pudo guardar',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return false}Object.assign(r,up);setSt('Guardado');return true}
A.repoLimb=async d=>{const r=REPO.find(x=>x.id===d.id);if(!r||!isPro())return;if(await repoUpd(r,{miembro:r.miembro===d.v?null:d.v}))render()};
A.repoPlano=async d=>{const r=REPO.find(x=>x.id===d.id);if(!r||!isPro())return;const s=new Set(r.planos||[]);s.has(d.v)?s.delete(d.v):s.add(d.v);if(await repoUpd(r,{planos:PLANOS.map(p=>p[0]).filter(k=>s.has(k))}))render()};
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||!t.dataset.rtipo)return;const r=REPO.find(x=>x.id===t.dataset.rtipo);if(!r)return;let v=t.value;
  if(v==='__otro'){t.value=r.tipo||'';const nm=await askName('Nueva clasificación','Nombre','Pliometría');if(!nm)return;const n=await tipoNew('ejercicio',nm);if(!n)return;v=n.id}
  if(await repoUpd(r,{tipo:v||null}))render()});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='repoTipoF'){RUI().repoTipo=t.value;uiSave();render()}});
/* nombres muy parecidos: mismas palabras en otro orden, uno dentro del otro o 1–2 letras de diferencia */
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=m[0];m[0]=i;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=Math.min(m[j]+1,m[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return m[b.length]}
function similarEx(name){const k=nk(name||'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();if(k.length<3)return null;const ws=k.split(' ').sort().join(' ');
  return REPO.find(r=>{const q=nk(r.nombre).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();if(q===k)return false;if(q.split(' ').sort().join(' ')===ws)return true;
    if((q.includes(k)||k.includes(q))&&Math.min(q.length,k.length)>=5&&Math.abs(q.length-k.length)<=4)return true;return k.length>=5&&lev(q,k)<=(k.length>=10?2:1)})||null}
{const _ri=repoInsert;repoInsert=async function(o){const nm=String(o.nombre||'').trim();
  if(nm&&!repoFind(nm)&&!o._ok){const s=similarEx(nm);if(s){const ok=await confirmP('Ya hay un ejercicio parecido',`<p>En el repositorio ya está <b>«${esc(s.nombre)}»</b>, que se parece mucho a «${esc(nm)}». ¿Quieres añadirlo igualmente?</p>`,'Añadir igualmente');if(!ok)return `No se ha añadido: ya existe «${s.nombre}».`}}
  const err=await _ri(o);if(err)return err;const r=repoFind(nm);
  if(r&&(o.tipo||o.miembro||(o.planos||[]).length))await repoUpd(r,{tipo:o.tipo||null,miembro:o.miembro||null,planos:o.planos||[]});return null}}
A.repoAdd=async()=>{const sel=$('#rpT');const o={nombre:$('#rpN').value,descripcion:$('#rpD').value,video:$('#rpV').value,tipo:sel&&sel.value!=='__otro'?sel.value:'',miembro:(document.querySelector('#rpM .on')||{}).dataset?.v||'',planos:[...document.querySelectorAll('#rpPl .on')].map(b=>b.dataset.v)};
  const err=await repoInsert(o);if(err){$('#rpMsg').textContent=err;return}render()};
document.addEventListener('click',e=>{const b=e.target.closest('#rpM button,#rpPl button');if(!b)return;e.preventDefault();if(b.closest('#rpM'))b.parentElement.querySelectorAll('button').forEach(x=>{if(x!==b)x.classList.remove('on')});b.classList.toggle('on')});
document.addEventListener('change',async e=>{const t=e.target;if(t.id!=='rpT'||t.value!=='__otro')return;const nm=await askName('Nueva clasificación','Nombre','Pliometría');const n=nm&&await tipoNew('ejercicio',nm);
  const s=$('#rpT');if(!s)return;if(n){if(![...s.options].some(o=>o.value===n.id))s.insertAdjacentHTML('afterbegin',`<option value="${esc(n.id)}">${esc(n.nombre)}</option>`);s.value=n.id}else s.value=''});
{const _rv=V.repositorio;V.repositorio=()=>{const tab=RUI().repoTab||'ej';
  if(tab==='cfg'){if(!isSuper()){RUI().repoTab='ej';return V.repositorio()}return cfgView()}
  let h=_rv();if(isSuper())h=h.replace(/(<button class="chip [^"]*" data-a="repoTab" data-v="les">[\s\S]*?<\/button>)/,`$1<button class="chip" data-a="repoTab" data-v="cfg">Configuración</button>`);
  if(tab!=='ej')return h;const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;const adm=isPro();
  const th=C.querySelector('#repoBody')&&C.querySelector('#repoBody').closest('table').querySelector('thead tr');
  if(th){th.children[0].insertAdjacentHTML('afterend','<th>Clasificación</th><th>Miembro</th><th>Plano</th>')}
  const fT=RUI().repoTipo||'*';
  C.querySelectorAll('#repoBody tr[data-rname]').forEach(tr=>{const inp=tr.querySelector('[data-repo]');const r=inp&&REPO.find(x=>x.id===inp.dataset.repo);if(!r)return;
    tr.children[0].insertAdjacentHTML('afterend',`<td>${adm?ejTipoSel(`data-rtipo="${esc(r.id)}" style="min-width:9em" aria-label="Clasificación de ${esc(r.nombre)}"`,r.tipo):esc(ejTipoName(r.tipo)||'—')}</td>
      <td>${adm?limbBtns(r,`data-a="repoLimb" data-id="${esc(r.id)}" data-v`):(r.miembro==='inf'?'MI':r.miembro==='sup'?'MS':r.miembro==='mix'?'MX':'—')}</td><td>${adm?planBtns(r,`data-a="repoPlano" data-id="${esc(r.id)}" data-v`):esc((r.planos||[]).join(', ')||'—')}</td>`);
    if(fT!=='*'&&(r.tipo||'')!==fT)tr.style.display='none'});
  const empty=C.querySelector('#repoBody td[colspan="4"]');if(empty)empty.colSpan=7;
  const add=C.querySelector('button[data-a="repoAdd"]');if(add)add.insertAdjacentHTML('beforebegin',`<label class="f" style="flex:0 1 170px">Clasificación${ejTipoSel('id="rpT"','')}</label>
     <div class="f">Miembro<div class="seg mini" id="rpM"><button type="button" class="pend" data-v="inf" title="Miembro inferior">MI</button><button type="button" class="pend" data-v="sup" title="Miembro superior">MS</button><button type="button" class="pend" data-v="mix" title="Mixto: inferior y superior (tabla de MS)">MX</button></div></div>
     <div class="f">Plano<div class="seg mini planos" id="rpPl">${PLANOS.map(([k,l])=>`<button type="button" class="pend" data-v="${k}" title="Plano ${l.toLowerCase()}">${l[0]}</button>`).join('')}</div></div>`);
  const q=C.querySelector('#repoQ');if(q)q.closest('label').insertAdjacentHTML('afterend',`<label class="f" style="flex:0 1 220px">Clasificación${ejTipoSel('id="repoTipoF"',fT==='*'?'*':fT,true).replace(`value="*"`,`value="*" ${fT==='*'?'selected':''}`)}</label>`);
  const lead=C.querySelector('p.lead');if(lead)lead.insertAdjacentHTML('beforeend',' Clasifica cada ejercicio, indica si es de miembro inferior (MI), superior (MS) o mixto (MX, usa la tabla de MS) —con ello se elige la tabla de pérdida de velocidad— y sus planos de movimiento (S, F, T).');
  return tpl.innerHTML}}

/* ---------- Repositorio › Configuración (solo el administrador) ---------- */
function cfgView(){const sec=(clase,tit,txt)=>{const cl=clase==='rol'?'rol':'ej';const L=TIPOS.filter(t=>t.clase===clase&&!isBase(t));
    const B=(clase==='rol'?ROLES_FIX.map(k=>[k,ROLES[k]]):EJT_FIX.map(t=>[t[0],t[1]])).map(([k,l])=>{const hid=baseHid(cl,k);
      return `<div class="row${hid?' tgone':''}"><input class="inp" style="flex:1 1 220px" data-baseed="${cl}:${esc(k)}" value="${esc(l)}" aria-label="Nombre" ${hid?'disabled':''}>${hid?'<span class="small muted">eliminado</span>':''}<button class="btn sm ghost" data-a="baseDel" data-k="${cl}:${esc(k)}" aria-label="${hid?'Recuperar':'Eliminar'} ${esc(l)}">${hid?'Recuperar':'Eliminar'}</button></div>`}).join('');
    return `<div class="sec card"><h3>${tit}</h3><p class="small muted" style="margin:4px 0 8px">${txt}</p><div class="row" style="margin-bottom:8px"><input class="inp" style="flex:1 1 220px" id="cfgNew_${cl}" placeholder="${clase==='rol'?'Nueva tipología (p. ej., Complementario)':'Nueva clasificación (p. ej., Pliometría)'}" aria-label="${clase==='rol'?'Nueva tipología de ejercicio':'Nueva clasificación de ejercicios'}" maxlength="60"><button class="btn sm" data-a="cfgTipoAdd" data-cl="${cl}">Añadir</button></div><div style="display:grid;gap:6px">${B}${L.map(t=>`<div class="row"><input class="inp" style="flex:1 1 220px" data-tipoed="${esc(t.id)}" value="${esc(t.nombre)}" aria-label="Nombre"><button class="btn sm ghost" data-a="tipoDel" data-id="${esc(t.id)}" aria-label="Eliminar ${esc(t.nombre)}">Eliminar</button></div>`).join('')}</div></div>`};
  const tb=TB.filter(t=>!t.oculto).map(t=>t.nombre);
  return `<h1>Repositorio</h1><p class="lead">Configuración: clasificaciones, tipologías y tipos de bloque. Los entrenadores pueden crearlos con «Otro…»; aquí puedes añadirlos, cambiarles el nombre o eliminarlos.</p>
   <div class="sec chips"><button class="chip" data-a="repoTab" data-v="ej">Ejercicios<small>${REPO.length}</small></button><button class="chip" data-a="repoTab" data-v="tests">Tests<small>${TESTS.length}</small></button><button class="chip" data-a="repoTab" data-v="les">Lesiones<small>${LESIONES.length}</small></button><button class="chip on" data-a="repoTab" data-v="cfg">Configuración</button></div>
   ${sec('ejercicio','Clasificaciones de ejercicios','Etiqueta fija de cada ejercicio del repositorio (sirve para ordenar y filtrar). Todas se pueden renombrar o eliminar. Un ejercicio con una clasificación eliminada la conserva, pero ya no se ofrece.')}
   ${sec('rol','Tipologías de ejercicio','Papel de cada ejercicio en la sesión (en la pauta). Todas se pueden renombrar o eliminar. Para la similitud, el principal vale el doble y las demás cuentan como un ejercicio; la activación no lleva intensidad ni carga.')}
   <div class="sec card"><div class="row sp"><h3>Tipos de bloque</h3><button class="btn" data-a="tbOpen">Editar tipos de bloque…</button></div><p class="small muted" style="margin:4px 0 0">Nombre, color y variables de todos los tipos, y eliminarlos.${tb.length?' Cambiados: '+tb.map(esc).join(' · '):''}</p></div>`}
/* v5.10 · añadir clasificaciones y tipologías desde Configuración */
A.cfgTipoAdd=async d=>{if(!isSuper())return;const cl=d.cl==='rol'?'rol':'ej';const inp=$('#cfgNew_'+cl);const nm=(inp&&inp.value||'').trim();if(!nm){setSt('Escribe un nombre');return}
  const fix=cl==='rol'?ROLES_FIX.map(k=>[k,ROLES_DEF[k],baseOv('rol',k)]):EJT_FIX.map(([k,l])=>[k,l,baseOv('ej',k)]);
  const b=fix.find(([k,l,o])=>nk((o&&o.nombre)||l)===nk(nm));
  if(b){if(baseHid(cl,b[0])){if(await baseSet(cl,b[0],{oculto:false})){setSt('Recuperado');render()}}else setSt('Ya existe');return}
  if(TIPOS.some(t=>t.clase===(cl==='rol'?'rol':'ejercicio')&&!isBase(t)&&nk(t.nombre)===nk(nm))){setSt('Ya existe');return}
  const r=await tipoNew(cl==='rol'?'rol':'ejercicio',nm);if(r){setSt('Añadido');render()}};
/* tipos que vienen con la app: renombrar o eliminar (fila base-… en «tipos») */
async function baseSet(cl,k,patch){const id=`base-${cl}-${k}`;const cur=baseOv(cl,k);const def=cl==='rol'?ROLES_DEF[k]:EJT_DEF[k];
  const row={id,clase:cl==='rol'?'rol':'ejercicio',nombre:(patch.nombre??(cur&&cur.nombre)??def),oculto:patch.oculto??!!(cur&&cur.oculto),orden:0};
  const {error}=await sb.from('tipos').upsert(row);if(error){setSt('No se pudo guardar');return false}
  if(cur)Object.assign(cur,row);else TIPOS.push(row);tiposApply();return true}
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||!t.dataset.baseed||!isSuper())return;const [cl,k]=t.dataset.baseed.split(':');const v=t.value.trim();
  const names=cl==='rol'?Object.entries(ROLES).filter(([x])=>x!==k).map(([,l])=>l):ejTipos().filter(([x])=>x!==k).map(([,l])=>l);
  if(!v||names.some(l=>nk(l)===nk(v))){t.value=cl==='rol'?ROLES[k]:EJT_FIX.find(x=>x[0]===k)[1];setSt(v?'Ese nombre ya existe':'El nombre no puede quedar vacío');return}
  if(await baseSet(cl,k,{nombre:v})){setSt('Guardado');render()}});
A.baseDel=d=>{if(!isSuper())return;const [cl,k]=String(d.k).split(':');const hid=baseHid(cl,k);const nm=cl==='rol'?ROLES[k]:(EJT_FIX.find(x=>x[0]===k)||[])[1];
  if(hid){baseSet(cl,k,{oculto:false}).then(ok=>ok&&render());return}
  confirmM('Eliminar tipo',`Se eliminará «${nm}». Lo que ya lo usa lo conserva, pero dejará de ofrecerse. Puedes recuperarlo aquí mismo.`,async()=>{if(await baseSet(cl,k,{oculto:true}))render()},'Eliminar')};
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||!t.dataset.tipoed||!isSuper())return;const r=TIPOS.find(x=>x.id===t.dataset.tipoed);if(!r)return;const v=t.value.trim();
  if(!v||TIPOS.some(x=>x!==r&&x.clase===r.clase&&nk(x.nombre)===nk(v))){t.value=r.nombre;setSt(v?'Ese nombre ya existe':'El nombre no puede quedar vacío');return}
  const {error}=await sb.from('tipos').update({nombre:v}).eq('id',r.id);if(error){t.value=r.nombre;setSt('No se pudo guardar');return}r.nombre=v;tiposApply();setSt('Guardado');render()});
A.tipoDel=d=>{const r=TIPOS.find(x=>x.id===d.id);if(!r||!isSuper())return;
  confirmM('Eliminar tipo',`Se eliminará «${esc(r.nombre)}». ${r.clase==='rol'?'Los ejercicios con este tipo se quedarán sin tipo.':'Los ejercicios con esta clasificación se quedarán sin clasificar.'}`,async()=>{const {error}=await sb.from('tipos').delete().eq('id',r.id);if(error){setSt('No se pudo eliminar');return}TIPOS=TIPOS.filter(x=>x!==r);tiposApply();render()},'Eliminar')};
{const _tb=A.tbOpen;A.tbOpen=d=>{if(!isSuper())return;return _tb(d)}}

/* ---------- pauta: variables opcionales por ejercicio ([+]) y modalidad del bloque ---------- */
const XV=[['variante','Variante','Al lado del nombre del ejercicio'],['lado','x lado','Las repeticiones o los segundos son de cada lado'],['contr','Tipo de contracción','Concéntrica, excéntrica, isométrica, CEA o continua'],['seg','Segundos','Duración de cada serie o repetición'],['amrap','AMRAP','Tantas repeticiones como sea posible en un tiempo'],['emom','EMOM','Cada minuto, durante un tiempo'],['video','Vídeo del repositorio','El deportista lo verá al registrar la sesión']];
const CONTR=[['conc','Concéntrica'],['exc','Excéntrica'],['iso','Isométrica'],['cea','CEA'],['cont','Continua']];
const contrName=k=>(CONTR.find(c=>c[0]===k)||[])[1]||'';
const hasVid=it=>{const r=repoFind(it.name);return !!(r&&r.video)};
const xvOn=(it,k)=>k==='video'?hasVid(it)&&!(it.xv&&it.xv.video===false):!!(it.xv&&k in it.xv&&it.xv[k]!==false);
A.xvAdd=d=>{const it=getP(P,d.p);if(!it)return;const vid=hasVid(it);
  modal('Variables del ejercicio',`<p class="small muted" style="margin:0">Elige qué más quieres pautar en «${esc(it.name||'este ejercicio')}». Solo aparecen las que marques.</p>
   <div style="display:grid;gap:6px;margin-top:6px">${XV.map(([k,l,t])=>`<label class="row" style="gap:8px;align-items:flex-start"><input type="checkbox" class="ck xvk" value="${k}" ${xvOn(it,k)?'checked':''} ${k==='video'&&!vid?'disabled':''}><span><b class="small">${l}</b><br><span class="small muted">${k==='video'&&!vid?'Este ejercicio no tiene vídeo en el repositorio':t}</span></span></label>`).join('')}</div>
   <h4 style="margin:10px 0 0">Qué apunta el deportista</h4><p class="small muted" style="margin:0">Solo le aparecen estas casillas en Entrenamiento.</p>
   <div class="row" style="gap:14px;margin-top:4px">${RV.map(([k,l])=>`<label class="row" style="gap:6px"><input type="checkbox" class="ck rvk" value="${k}" ${rvOf(it,getP(P,d.p.replace(/\.items\.\d+$/,''))).includes(k)?'checked':''}> <span class="small">${l}</span></label>`).join('')}</div>
   <p class="small" id="rvE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Aplicar',pri:true,f:box=>{const on=new Set([...box.querySelectorAll('input.xvk:checked')].map(x=>x.value));const rv=[...box.querySelectorAll('input.rvk:checked')].map(x=>x.value);
     if(!rv.length){box.querySelector('#rvE').textContent='Elige al menos una casilla para el deportista.';return false}
     mut(()=>{it.rv=rv;const o=it.xv||{};XV.forEach(([k])=>{if(k==='video'){if(vid){if(on.has(k))delete o.video;else o.video=false}return}
       if(on.has(k)){if(!(k in o)||o[k]===false)o[k]=k==='lado'?true:''}else delete o[k]});if(Object.keys(o).length)it.xv=o;else delete it.xv})}}])};
A.xvDel=d=>mut(()=>{const it=getP(P,d.p);if(!it||!it.xv)return;if(d.k==='video')it.xv.video=false;else delete it.xv[d.k];if(!Object.keys(it.xv).length)delete it.xv});
function xvLine(it,ib,ed){const x=it.xv||{};const out=[];const del=k=>ed?`<button type="button" class="xvx" data-a="xvDel" data-p="${ib}" data-k="${k}" aria-label="Quitar">✕</button>`:'';
  if(xvOn(it,'lado'))out.push(`<span class="xvc">x lado${del('lado')}</span>`);
  if(xvOn(it,'contr'))out.push(ed?`<span class="xvc"><select class="ti" data-b="${ib}.xv.contr" aria-label="Tipo de contracción"><option value="">Contracción…</option>${CONTR.map(([k,l])=>`<option value="${k}" ${x.contr===k?'selected':''}>${l}</option>`).join('')}</select>${del('contr')}</span>`:(x.contr?`<span class="xvc">${esc(contrName(x.contr))}</span>`:''));
  if(xvOn(it,'seg'))out.push(ed?`<span class="xvc"><input class="ti" style="width:3.2em" inputmode="numeric" data-b="${ib}.xv.seg" value="${esc(x.seg??'')}" aria-label="Segundos"> s${del('seg')}</span>`:(filled(x.seg)?`<span class="xvc">${esc(x.seg)} s</span>`:''));
  if(xvOn(it,'amrap'))out.push(ed?`<span class="xvc">AMRAP <input class="ti" style="width:3em" inputmode="decimal" data-b="${ib}.xv.amrap" value="${esc(x.amrap??'')}" aria-label="Minutos de AMRAP"> min${del('amrap')}</span>`:`<span class="xvc">AMRAP${filled(x.amrap)?' '+esc(x.amrap)+' min':''}</span>`);
  if(xvOn(it,'emom'))out.push(ed?`<span class="xvc">EMOM <input class="ti" style="width:3em" inputmode="decimal" data-b="${ib}.xv.emom" value="${esc(x.emom??'')}" aria-label="Minutos de EMOM"> min${del('emom')}</span>`:`<span class="xvc">EMOM${filled(x.emom)?' '+esc(x.emom)+' min':''}</span>`);
  if(ed&&xvOn(it,'video'))out.push(`<span class="xvc" title="El deportista podrá verlo al registrar la sesión">Vídeo para el deportista${del('video')}</span>`);
  return out.length?`<div class="xvline">${out.join('')}</div>`:''}
const xvTxt=it=>{const x=it.xv||{};return [filled(x.variante)?x.variante:'',xvOn(it,'lado')?'x lado':'',x.contr?contrName(x.contr).toLowerCase():'',filled(x.seg)?x.seg+' s':'',xvOn(it,'amrap')?'AMRAP'+(filled(x.amrap)?' '+x.amrap+' min':''):'',xvOn(it,'emom')?'EMOM'+(filled(x.emom)?' '+x.emom+' min':''):''].filter(Boolean).join(' · ')};
{const _ir=itemRow;itemRow=function(m,w,ib,it,date,actBlk){let h=_ir(m,w,ib,it,date,actBlk);if(!h)return h;const tpl=document.createElement('template');tpl.innerHTML=`<table><tbody>${h}</tbody></table>`;
  const tr=tpl.content.querySelector('tr');if(!tr)return h;
  const rs=tr.querySelector('select[data-b$=".role"]');if(rs&&isAdmin()){if(it.role&&!ROLES[it.role])rs.insertAdjacentHTML('beforeend',`<option value="${esc(it.role)}" selected>(tipo eliminado)</option>`);rs.insertAdjacentHTML('beforeend','<option value="__otro">Otro…</option>')}
  const nm=tr.querySelector('input[data-b$=".name"]');
  if(nm){const x=it.xv||{};if(xvOn(it,'variante'))nm.insertAdjacentHTML('afterend',`<input class="ti xvvar" data-b="${ib}.xv.variante" value="${esc(x.variante??'')}" placeholder="Variante" aria-label="Variante">`);
    const td=nm.closest('td');const ln=xvLine(it,ib,true);if(td&&ln)td.insertAdjacentHTML('beforeend',ln)}
  const act=tr.lastElementChild;if(act&&isAdmin())act.insertAdjacentHTML('afterbegin',`<button class="btn sm ghost xvadd" data-a="xvAdd" data-p="${ib}" title="Añadir variables (variante, por lado, contracción, segundos, AMRAP, EMOM, vídeo)" aria-label="Añadir variables">+</button>`);
  return [...tpl.content.querySelector('tbody').children].map(x=>x.outerHTML).join('')}}
const modTxt=b=>b&&b.mod?`${b.mod==='amrap'?'AMRAP':'EMOM'}${N(b.modMin)!=null?' '+String(N(b.modMin)).replace('.',',')+' min':''}`:'';
{const _mc=V.microciclo;V.microciclo=()=>{let h=_mc();const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  C.querySelectorAll('select[data-b$=".cat"]').forEach(s=>{const bb=s.dataset.b.replace(/\.cat$/,'');const b=getP(P,bb);if(!b)return;
    if(isAdmin())s.insertAdjacentHTML('beforeend','<option value="__otro">Otro…</option>');
    const org=s.closest('.blkhead')&&s.closest('.blkhead').querySelector(`select[data-b="${bb}.org"]`);const anchor=org?org.closest('label'):s.closest('label');
    if(anchor&&b.cat!=='resistencia'&&b.cat!=='autoeval')anchor.insertAdjacentHTML('afterend',`<label class="f">Modalidad<select class="inp" data-b="${bb}.mod"><option value="" ${!b.mod?'selected':''}>Normal</option><option value="amrap" ${b.mod==='amrap'?'selected':''}>AMRAP</option><option value="emom" ${b.mod==='emom'?'selected':''}>EMOM</option></select></label>${b.mod?`<label class="f">Minutos<input class="inp" style="width:5em" inputmode="decimal" data-b="${bb}.modMin" data-t="n" value="${esc(b.modMin??'')}"></label>`:''}`)});
  if(!isSuper())C.querySelectorAll('button[data-a="tbOpen"]').forEach(b=>b.remove());
  return tpl.innerHTML}}
{const _pt=planText;planText=function(it){const t=_pt(it);const x=xvTxt(it);return x?(t==='—'?x:t+' · '+x):t}}

/* ---------- vídeo dentro de la sesión ---------- */
const VOPEN={};
A.vidTog=d=>{VOPEN[d.p]=!VOPEN[d.p];render()};
function vidPanel(r){const id=ytId(r.video);const vm=String(r.video||'').match(/vimeo\.com\/(\d+)/);
  const fr=id?`<iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}" title="${esc(r.nombre)}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`:vm?`<iframe src="https://player.vimeo.com/video/${esc(vm[1])}" title="${esc(r.nombre)}" allowfullscreen></iframe>`:'';
  const ext=id?`https://youtu.be/${esc(id)}`:esc(r.video);
  return `<div class="vidbox">${fr?`<div class="vidfr">${fr}</div>`:''}<p class="small" style="margin:6px 0 0">${fr?'Si no se reproduce aquí, ':''}<a href="${ext}" target="_blank" rel="noopener">${id?'ábrelo en YouTube':'abre el vídeo'}</a>${r.descripcion?` · <span class="muted">${esc(r.descripcion.slice(0,160))}</span>`:''}</p></div>`}

/* ---------- registro de la sesión ---------- */
const NAMED={};A.nameEd=d=>{NAMED[d.p]=!NAMED[d.p];render()};
const SOPEN={};A.sessOpen=d=>{SOPEN[d.k]=!SOPEN[d.k];render()};
const doneSt=s=>['done','swapped','extra'].includes(s.status);
{const _sc=sessCard;sessCard=function(date,si,s){
  if(doneSt(s)&&date===fd(today())&&!s.t0&&N(s.rpe)==null&&N(s.dur)==null&&HOLD.log.has(date))s.t0=Date.now();
  let h=_sc(date,si,s);const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;const ed=isAdmin()&&!ASATH;
  C.querySelectorAll(`table input[list="exList"][data-b^="log.${date}.sessions.${si}."][data-b$=".name"]`).forEach(inp=>{const ib=inp.dataset.b.replace(/\.name$/,'');const it=getP(P,ib);const td=inp.closest('td');if(!it||!td)return;
    const role=[...td.querySelectorAll('div.small.muted')].find(x=>x.textContent&&Object.values(ROLES).includes(x.textContent.trim()));const tr=td.closest('tr');const vid=xvOn(it,'video')?repoFind(it.name):null;
    if(!NAMED[ib]){const x=it.xv||{};td.innerHTML=`<div class="exrow"><b class="exname">${esc(it.name||'—')}</b>${filled(x.variante)?` <span class="small muted">· ${esc(x.variante)}</span>`:''}${ed||!ASATH?`<button type="button" class="btn sm ghost exed" data-a="nameEd" data-p="${ib}" title="Editar el ejercicio" aria-label="Editar el ejercicio">✎</button>`:''}</div>${role?role.outerHTML:''}${xvLine(it,ib,false)}${vid?`<button type="button" class="btn sm vidb ${VOPEN[ib]?'on':''}" data-a="vidTog" data-p="${ib}" aria-expanded="${!!VOPEN[ib]}">${VOPEN[ib]?'▾':'▶'} Visualizar</button>`:''}`}
    else{td.querySelectorAll('[data-a="repoVideo"]').forEach(b=>b.remove());td.insertAdjacentHTML('beforeend',`<button type="button" class="btn sm ghost" data-a="nameEd" data-p="${ib}">✓ Listo</button>`)}
    if(vid&&VOPEN[ib]&&tr){const n=tr.children.length;tr.insertAdjacentHTML('afterend',`<tr class="vidrow"><td colspan="${n}">${vidPanel(vid)}</td></tr>`)}});
  (s.blocks||[]).forEach((bl,bi)=>{const t=modTxt(bl);if(!t)return;const tt=[...C.querySelectorAll('.blktitle')][bi];if(tt)tt.insertAdjacentHTML('beforeend',` <span class="tag">${esc(t)}</span>`)});
  const key=date+'|'+si;const root=C.querySelector('.day.lg');
  if(root&&doneSt(s)&&s.fin&&!HOLD.log.has(date)){const body=root.querySelector('.daybody');const hd=root.querySelector('.dayhead');
    if(!SOPEN[key]){root.classList.remove('open');root.classList.add('sessmin');if(body)body.remove();
      if(hd){hd.setAttribute('data-a','sessOpen');hd.setAttribute('data-k',key);hd.setAttribute('role','button');hd.setAttribute('tabindex','0');hd.setAttribute('aria-expanded','false');hd.style.cursor='pointer';
        hd.insertAdjacentHTML('afterbegin','<span class="okmark" aria-hidden="true">✓</span>');hd.insertAdjacentHTML('beforeend',`<span class="small dmeta sessinfo">Completada${N(s.rpe)!=null?' · esfuerzo '+r1(N(s.rpe)):''}${N(s.dur)!=null?' · '+N(s.dur)+' min':''} · pulsa para abrir</span>`)}}
    else{root.classList.add('sessok');if(hd)hd.insertAdjacentHTML('beforeend',`<button type="button" class="btn sm ghost" data-a="sessOpen" data-k="${key}" style="margin-left:8px">Minimizar</button>`)}}
  return relabel(tpl.innerHTML)}}
/* bienestar también al cambiar por otra sesión */
{const _sw=A.logSwap;if(_sw)A.logSwap=d=>wellGate(P.ui.logDate||fd(today()),()=>_sw(d))}
/* duración propuesta: desde que se empieza a registrar hasta que se pone el esfuerzo percibido */
const durProp=s=>s&&s.t0?Math.max(1,Math.min(300,Math.round((Date.now()-s.t0)/60000))):null;
document.addEventListener('change',e=>{const t=e.target;if(!P||!t.dataset||!t.dataset.b)return;const m=t.dataset.b.match(/^(log\.\d{4}-\d\d-\d\d\.sessions\.\d+)\.rpe$/);if(!m)return;const s=getP(P,m[1]);if(s&&N(s.dur)==null){const v=durProp(s);if(v)s.dur=v}});
/* al guardar: aviso si falta el esfuerzo percibido o la duración */
const finMark=()=>HOLD.log.forEach(dt=>(P.log?.[dt]?.sessions||[]).forEach(s=>{if(doneSt(s))s.fin=true}));
{const _hs0=A.holdSave;const _hs=d=>{if(d.v==='log'||d.v==='all')finMark();return _hs0(d)};A.holdSave=d=>{if(d.v!=='log'||d.force)return _hs(d);const miss=[];HOLD.log.forEach(dt=>(P.log?.[dt]?.sessions||[]).forEach((s,si)=>{if(doneSt(s)&&(N(s.rpe)==null||N(s.dur)==null))miss.push({dt,si,s})}));
  if(!miss.length)return _hs(d);
  modal('Falta el esfuerzo percibido',`<p class="small muted" style="margin:0">Indica cuánto te ha costado la sesión (0 = nada, 10 = máximo) y cuánto ha durado. Con ello se calcula la carga.</p>
   ${miss.map(({dt,si,s},i)=>`<div class="card" style="padding:10px 12px"><b class="small">${esc(s.name||'Sesión')} · ${esc(fmtD(dt))}</b><div class="row" style="margin-top:6px;align-items:end"><label class="f">Esfuerzo percibido (0–10)<input class="inp" style="width:6em" inputmode="decimal" id="mr${i}" value="${esc(s.rpe??'')}"></label><label class="f">Duración (min)<input class="inp" style="width:6em" inputmode="numeric" id="md${i}" value="${esc(s.dur??durProp(s)??'')}"></label></div></div>`).join('')}
   <p class="small" id="mrE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Guardar sin él',f:()=>{setTimeout(()=>_hs(d),30)}},{l:'Guardar',pri:true,f:box=>{const vals=miss.map((_,i)=>({r:N(box.querySelector('#mr'+i).value.replace(',','.')),u:N(box.querySelector('#md'+i).value)}));
     if(vals.some(v=>v.r==null||v.r<0||v.r>10)){box.querySelector('#mrE').textContent='El esfuerzo percibido va de 0 a 10.';return false}
     mut(()=>miss.forEach(({s},i)=>{s.rpe=vals[i].r;if(vals[i].u!=null)s.dur=vals[i].u}));setTimeout(()=>_hs(d),60)}}])}}

/* ---------- VBT: sin %PV ni repeticiones, % de intensidad tras la carga, solo ejercicios del repositorio ---------- */
{const _vv=V.valoraciones;V.valoraciones=()=>{const h=_vv();if(!/id="nvEx"|vqL\d/.test(h))return h;const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  ['#nvPv','#nvE','#nvT','[id^="vqP"]','[id^="vqE"]','[id^="vqT"]'].forEach(q=>C.querySelectorAll(q).forEach(x=>{const l=x.closest('label');if(l)l.remove()}));
  const mv=(a,b)=>{const A0=C.querySelector(a),B0=C.querySelector(b);if(A0&&B0)A0.closest('label').after(B0.closest('label'))};mv('#nvLoad','#nvInt');
  C.querySelectorAll('[id^="vqL"]').forEach(x=>{const i=x.id.slice(3);const I=C.querySelector('#vqI'+i);if(I)x.closest('label').after(I.closest('label'))});
  const ex=C.querySelector('#nvEx');if(ex){ex.setAttribute('list','exList');ex.setAttribute('placeholder','Del repositorio')}
  C.querySelectorAll('table').forEach(tb=>{const th=tb.querySelector('thead tr');if(!th||!/Reps ef\./.test(th.textContent))return;
    [th,...tb.querySelectorAll('tbody tr')].forEach(tr=>{const c=[...tr.children];if(c.length<10)return;[8,6,5,4].forEach(i=>c[i].remove());tr.insertBefore(c[3],c[2])})});
  return tpl.innerHTML}}
{const _va=XA.vbtAdd;XA.vbtAdd=()=>{const i=$('#nvEx');const ex=i?i.value.trim():'';if(ex){const r=repoFind(ex);if(!r){modal('Elige un ejercicio del repositorio',`<p>«${esc(ex)}» no está en el repositorio. Los registros VBT solo se hacen con ejercicios del repositorio: elige uno de la lista o añádelo antes en Repositorio.</p>`,[{l:'Vale',pri:true}]);return}i.value=r.nombre}return _va()}}
/* registros manuales: con un ejercicio del repositorio */
{const _mr=A.mrNew;A.mrNew=d=>{_mr(d);const box=$('#modalRoot');const nm=box&&box.querySelector('#mrNm');if(!nm)return;nm.setAttribute('list','exList');nm.setAttribute('placeholder','Ejercicio del repositorio');
  nm.closest('label').firstChild.textContent='Ejercicio';const ok=box.querySelector('button[data-mb="1"]');
  if(ok)ok.addEventListener('click',e=>{if(!nm.value.trim())return;const r=repoFind(nm.value.trim());if(!r){e.stopImmediatePropagation();e.preventDefault();const er=box.querySelector('#mrErr');if(er)er.textContent='Elige un ejercicio del repositorio (o añádelo antes en Repositorio).';return}nm.value=r.nombre},true)}}

/* ---------- Clases: repeticiones y tipo de contracción junto al tiempo ---------- */
{const _ce=claseEdit;claseEdit=function(c0){const h=_ce(c0);const c=clCur(c0),id=c0.id;const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  C.querySelectorAll('table.t thead tr').forEach(tr=>{const th=[...tr.children].find(x=>/Tiempo de ejecución/.test(x.textContent));if(th)th.insertAdjacentHTML('afterend','<th>Repeticiones</th><th>Contracción</th>')});
  C.querySelectorAll('input[data-cl$=".tiempo"]').forEach(inp=>{const pre=inp.dataset.cl.replace(/\.tiempo$/,'');const path=pre.split('|')[1];const e=getP(c,path)||{};
    inp.closest('td').insertAdjacentHTML('afterend',`<td><input class="ti" style="min-width:5em" data-cl="${pre}.reps" value="${esc(e.reps||'')}" placeholder="8–12" aria-label="Repeticiones"></td><td><select class="ti" data-cl="${pre}.contr" aria-label="Tipo de contracción"><option value="">—</option>${CONTR.map(([k,l])=>`<option value="${k}" ${e.contr===k?'selected':''}>${l}</option>`).join('')}</select></td>`)});
  return tpl.innerHTML}}
{const _cv=claseView;claseView=function(c){const h=_cv(c);const tpl=document.createElement('template');tpl.innerHTML=h;const tbs=[...tpl.content.querySelectorAll('table.t')];
  (c.bloques||[]).forEach((b,bi)=>{const tb=tbs[bi];if(!tb)return;const E=(b.ejercicios||[]).filter(e=>e.nombre);[...tb.querySelectorAll('tbody tr')].forEach((tr,i)=>{const e=E[i];if(!e)return;const td=tr.querySelector('td.n');if(!td)return;
    const extra=[e.reps?e.reps+' reps':'',e.contr?contrName(e.contr).toLowerCase():''].filter(Boolean).join(' · ');if(extra)td.insertAdjacentHTML('beforeend',`<div class="small muted">${esc(extra)}</div>`)})});
  return tpl.innerHTML}}

/* ---------- ficha del deportista: lectura con ✎ Editar; EVA compacta ---------- */
let BIOED=null;A.bioEdit=()=>{BIOED=BIOED===P.id?null:P.id;render()};
const bioHas=b=>['birth','height','weight','sport','exp','notes','injurySel','fcmax'].some(k=>filled(b[k]));
{const _bc=bioCard;bioCard=function(){const h=_bc();if(!isAdmin()||ASATH)return h;const b=BIO(P);if(!bioHas(b))BIOED=P.id;
  if(BIOED===P.id||!bioHas(b))return h.replace('<h3 style="margin-right:auto">Datos del deportista</h3>',`<h3 style="margin-right:auto">Datos del deportista</h3><button class="btn sm pri" data-a="bioEdit">✓ Hecho</button>`);
  const a=ageOf(b.birth),ht=N(b.height),wt=N(b.weight),imc=ht&&wt?wt/((ht/100)**2):null;const sel=typeof injSel==='function'?injSel(b):'';const L=typeof lesCat==='function'?lesCat():[];
  const les=sel==='no'?'Ninguna':sel==='otra'?'Otra':sel&&sel.startsWith('L:')?((L.find(l=>'L:'+l.id===sel)||{}).nombre||'Lesión'):'';const fm=typeof fcMax==='function'?fcMax(P):N(b.fcmax);
  const n=mesosDone(P),tot=(P.mesos||[]).length;const eva=N(b.injuryEva);
  const it=(l,v)=>`<div class="bioi"><span>${l}</span><b>${v||'<span class="muted">—</span>'}</b></div>`;
  return `<div class="sec card biocard"><div class="row sp"><h3>Datos del deportista</h3><button class="btn sm" data-a="bioEdit">✎ Editar</button></div>
   <div class="biogrid">
    ${it('Edad',a!=null?`${a} años <span class="small muted">(${esc(b.birth)})</span>`:'')}${it('Estatura',ht?ht+' cm':'')}${it('Peso',wt?`${r1(wt)} kg${b.wDate?` <span class="small muted">(${esc(fmtD(b.wDate))})</span>`:''}`:'')}${it('IMC',imc?r1(imc):'')}
    ${it('Deporte',esc(b.sport||''))}${it('Experiencia',esc(b.exp||''))}${it('FC máx.',fm?(typeof fm==='object'?`${fm.v} ppm <span class="small muted">(${fm.src==='manual'?'indicada por el entrenador':'máxima registrada en resistencia'})</span>`:fm+' ppm'):'')}${it('Mesociclos completados',`${n}${tot?` <span class="small muted">de ${tot}</span>`:''}`)}
    ${it('Lesión',esc(les)+(filled(b.injuryOtros)?` <span class="small muted">· ${esc(b.injuryOtros)}</span>`:''))}${sel&&sel!=='no'?it('Dolor (EVA)',eva!=null?`<span style="color:${evaCol(eva)}">${eva}</span> / 10`:''):''}
   </div>${filled(b.notes)?`<p class="small" style="margin:10px 0 0;white-space:pre-wrap"><span class="muted">Otra información:</span> ${esc(b.notes)}</p>`:''}</div>`}}
/* EVA y escalas 0–10: al elegir un número se queda solo ese (pulsarlo vuelve a mostrar la escala) */
const D24OPEN=new Set();
document.addEventListener('click',e=>{const b=e.target.closest('.d24row.solo button.on');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const r=b.closest('.d24row');D24OPEN.add(r.getAttribute('aria-label')||'');r.classList.remove('solo')},true);
document.addEventListener('click',e=>{const b=e.target.closest('.d24row button');if(!b)return;const r=b.closest('.d24row');D24OPEN.delete(r.getAttribute('aria-label')||'')});
function d24Compact(){document.querySelectorAll('#main .d24row').forEach(r=>{if(r.querySelector('button.on')&&!D24OPEN.has(r.getAttribute('aria-label')||'')){r.classList.add('solo');const on=r.querySelector('button.on');on.title='Pulsa para cambiarlo'}})}

/* ---------- Perfiles: nombre, apartados plegados, archivar y eliminar cuentas ---------- */
{const t=TABS.find(x=>x[0]==='usuarios');if(t)t[1]='Perfiles'}
const POPEN={};document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.pk)POPEN[d.dataset.pk]=d.open},true);
function foldCards(h,pref){const tpl=document.createElement('template');tpl.innerHTML=h;let i=0;
  [...tpl.content.children].filter(x=>x.classList&&x.classList.contains('sec')).forEach(sec=>{const h3=sec.querySelector('h3,h2');if(!h3||sec.matches('.grid'))return;const k=pref+(i++);
    const det=document.createElement('details');det.className=sec.className+' fold';if(sec.id)det.id=sec.id;det.dataset.pk=k;if(POPEN[k])det.open=true;const sum=document.createElement('summary');
    const head=h3.closest('.row.sp')&&h3.closest('.row.sp').parentElement===sec?h3.closest('.row.sp'):h3;sum.appendChild(head.cloneNode(true));head.remove();det.appendChild(sum);
    while(sec.firstChild)det.appendChild(sec.firstChild);sec.replaceWith(det)});return tpl.innerHTML}
{const _vu=V.usuarios;V.usuarios=function(){let h=_vu();h=h.replace(/Deportistas y usuarios/g,'Perfiles');if(!isSuper()||!USERS)return h;
  const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  C.querySelectorAll('button[data-a="openAth"]').forEach(b=>{const p=S.profiles[b.dataset.id];if(!p)return;const tr=b.closest('tr');
    b.insertAdjacentHTML('afterend',`<button class="btn sm ghost" data-a="profArch" data-id="${esc(p.id)}">${p.archivado?'Desarchivar':'Archivar'}</button>`);
    if(p.archivado&&tr){tr.classList.add('arch');const nm=tr.querySelector('td');if(nm)nm.insertAdjacentHTML('beforeend',' <span class="tag archtag">Archivado</span>')}
    const u=userOfProf(p);if(u&&u.rol!=='admin'&&!(ME&&u.id===ME.id))b.parentElement.insertAdjacentHTML('beforeend',`<button class="btn sm ghost danger" data-a="accDel" data-id="${esc(u.id)}">Eliminar cuenta</button>`)});
  C.querySelectorAll('button[data-a="profFromUser"]').forEach(b=>{const u=(USERS||[]).find(x=>x.id===b.dataset.id);if(u&&u.rol!=='admin'&&!(ME&&u.id===ME.id))b.parentElement.insertAdjacentHTML('beforeend',` <button class="btn sm ghost danger" data-a="accDel" data-id="${esc(u.id)}">Eliminar cuenta</button>`)});
  return foldCards(tpl.innerHTML,'perf')}}
A.profArch=d=>{const p=S.profiles[d.id];if(!p)return;const on=!p.archivado;
  confirmM(on?'Archivar deportista':'Desarchivar deportista',on?`${p.name} dejará de aparecer en Inicio y en Mis deportistas. Sus datos se conservan y aparece como «Archivado» en Perfiles.`:`${p.name} volverá a aparecer en Inicio y en Mis deportistas.`,()=>{if(on)p.archivado=true;else delete p.archivado;touch(p.id);render()},on?'Archivar':'Desarchivar')};
A.accDel=d=>{const u=(USERS||[]).find(x=>x.id===d.id);if(!u||!isSuper())return;
  confirmM('Eliminar cuenta',`Se eliminará la cuenta de acceso de ${u.nombre||u.email} (${u.email}). No podrá volver a entrar con ella.${u.rol==='entrenador'?' Sus deportistas pasarán a estar asignados a ti.':''} Su perfil de deportista, si lo tiene, se conserva sin cuenta. Esto no se puede deshacer.`,
   async()=>{setSt('Eliminando…');const {error}=await sb.rpc('eliminar_cuenta',{p_id:u.id});if(error){setSt('No se pudo eliminar');modal('No se pudo eliminar la cuenta',`<p>${esc(error.message)}</p>`,[{l:'Vale',pri:true}]);return}
     USERS=null;Object.values(S.profiles).forEach(p=>{if(COACHOF[p.id]===u.id)COACHOF[p.id]=ME.id});setSt('Cuenta eliminada');toast('Cuenta eliminada');render()},'Eliminar cuenta')};

/* ---------- Inicio y Mis deportistas: sin archivados; buscador y «+ Añadir deportista» ---------- */
function noArch(f){const all=S.order;S.order=all.filter(id=>!(S.profiles[id]||{}).archivado);try{return f()}finally{S.order=all}}
{const _vg=V.general;V.general=()=>noArch(()=>relabel(_vg()))}
{const _vd=V.deportistas;V.deportistas=()=>noArch(()=>{const rus=regUsersSection;regUsersSection=()=>'';let h;try{h=_vd()}finally{regUsersSection=rus}h=h.replace(/Deportistas y usuarios/g,'Perfiles');const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  const add=C.querySelector('button[data-a="profNew"]');const row=add?add.closest('.sec.row'):null;const tb=C.querySelector('table.t');
  const srch=`<div class="sec row athsearch"><label class="f" style="flex:1 1 260px">Buscar deportista<input class="inp" id="athQ" type="search" value="${esc(P&&P.ui?P.ui.athQ||'':'')}" placeholder="Nombre o correo" autocomplete="off"></label>${isSuper()?'<button class="btn pri" data-a="profNew" title="Para alguien que aún no tiene cuenta, o una cuenta registrada sin perfil">+ Añadir deportista</button>':''}</div>`;
  if(row)row.outerHTML=srch;else if(tb)(tb.closest('.scroll')||tb).insertAdjacentHTML('beforebegin',srch);
  const q=nk((P&&P.ui&&P.ui.athQ)||'');C.querySelectorAll('table.t tbody tr').forEach(tr=>{const b=tr.querySelector('button[data-a="openAth"]');if(!b)return;const p=S.profiles[b.dataset.id];if(!p)return;tr.dataset.q=nk(p.name+' '+(p.email||''));if(q&&!tr.dataset.q.includes(q))tr.style.display='none';
    b.insertAdjacentHTML('afterend',` <button class="btn sm ghost" data-a="profArch" data-id="${esc(p.id)}" title="Deja de aparecer en tus listas; sus datos se conservan">Archivar</button>`)});
  let out=tpl.innerHTML.replace(/Aún no hay deportistas\. Añade uno de los usuarios registrados\./,'Aún no hay deportistas.');
  if(!isSuper()){const A0=Object.values(S.profiles).filter(p=>p.archivado&&(!COACH_OK||isMineAth(p)));if(A0.length)out+=`<details class="sec fold"><summary class="small">Archivados (${A0.length})</summary><div style="display:grid;gap:6px;margin-top:8px">${A0.map(p=>`<div class="row sp"><span>${esc(p.name)}</span><button class="btn sm" data-a="profArch" data-id="${esc(p.id)}">Desarchivar</button></div>`).join('')}</div></details>`}
  return out})}
document.addEventListener('input',e=>{if(e.target.id!=='athQ')return;P.ui.athQ=e.target.value;const q=nk(e.target.value);document.querySelectorAll('#main table.t tbody tr[data-q]').forEach(tr=>{tr.style.display=!q||tr.dataset.q.includes(q)?'':'none'})});

/* ---------- Mi entrenamiento: abre directamente su Resumen ---------- */
{const _vm=V.mio;V.mio=()=>{const o=ownProfile();if(o&&!ASATH){setTimeout(()=>A.mioGo({v:'inicio'}),0);return '<h1>Mi entrenamiento</h1><p class="lead">Abriendo tu resumen…</p>'}return _vm()}}

/* ---------- índices de carga: nombres nuevos y solo para el entrenador ---------- */
Object.assign(INFO,{srpe:'Carga percibida (técnicamente, sRPE de Foster) = esfuerzo percibido de la sesión (0–10) × minutos. Se expresa en puntos (unidades arbitrarias, UA). La carga del día es la suma de sus sesiones y la de la semana, la de sus 7 días.',
  mono:'Uniformidad de la semana (técnicamente, monotonía de Foster) = carga media diaria ÷ su desviación típica (los días sin entreno cuentan 0). Por encima de ≈ 2 la semana es muy uniforme: conviene alternar días duros y suaves.',
  ten:'Exigencia semanal (técnicamente, tensión o strain de Foster) = carga de la semana × uniformidad. Sube con más carga y con días más parecidos; se compara con las semanas habituales del deportista.'});
function relabel(h){return h.replace(/RPE sesión \(0–10\)/g,'Esfuerzo percibido (0–10)').replace(/RPE de la sesión \(0–10\)/g,'Esfuerzo percibido (0–10)').replace(/RPE de la tarea \(0–10\)/g,'Esfuerzo percibido de la tarea (0–10)')
  .replace(/Carga sRPE del mes \(UA\)/g,'Carga del mes (puntos)').replace(/Carga sRPE \(UA\)/g,'Carga de la semana (puntos)').replace(/sRPE semana/g,'Carga de la semana').replace(/sRPE del día/g,'Carga del día')
  .replace(/Carga sRPE/g,'Carga percibida').replace(/sRPE \(UA\)/g,'Carga (puntos)').replace(/sRPE UA/g,'Carga (puntos)').replace(/>sRPE</g,'>Carga<').replace(/(\d) UA\b/g,'$1 puntos').replace(/\(UA\)/g,'(puntos)')
  .replace(/Monotonía/g,'Uniformidad').replace(/Tensión/g,'Exigencia')}
const LOADCOL=/Carga|Uniformidad|Exigencia/;
function hideLoad(h){const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  C.querySelectorAll('.tile').forEach(t=>{if(LOADCOL.test(t.textContent)&&!/Similitud/.test(t.textContent))t.remove()});
  C.querySelectorAll('table.t').forEach(tb=>{const th=tb.querySelector('thead tr');if(!th)return;const idx=[...th.children].map((c,i)=>LOADCOL.test(c.textContent)?i:-1).filter(i=>i>=0).reverse();if(!idx.length)return;
    tb.querySelectorAll('tr').forEach(tr=>{const c=[...tr.children];if(c.length!==th.children.length)return;idx.forEach(i=>c[i]&&c[i].remove())})});
  C.querySelectorAll('.ibtn').forEach(b=>b.remove());return tpl.innerHTML}
const athView=()=>!isAdmin()||ASATH;
{const _ve=V.entrenamiento;V.entrenamiento=()=>{const h=relabel(_ve());return athView()?hideLoad(h):h}}
{const _vi=V.inicio;V.inicio=()=>{let h=relabel(_vi());if(athView())return hideLoad(h);if(isGestor()&&inAthTab())h+=loadSection();return h}}
{const _ev=V.evolucion;V.evolucion=()=>{const h=relabel(_ev());return athView()?hideLoad(h):h}}
/* Resumen del deportista (entrenador): 4 semanas, otras con ‹ ›, línea de tendencia */
let LDOFF=0;const LDOPEN={v:false};A.ldNav=d=>{LDOFF=d.v==='0'?0:LDOFF+(+d.v);render()};A.ldTog=()=>{LDOPEN.v=!LDOPEN.v;render()};
const wkMetrics=mon=>{const L=weekLoads(mon);const M=monoOf(L);return {mon,...M,days:L.filter(x=>x>0).length}};
function exiAlert(p,mon){const keep=P;P=p;try{const cur=wkMetrics(mon);if(!cur.tot)return null;const prev=[1,2,3,4].map(i=>wkMetrics(addD(mon,-7*i))).filter(x=>x.tot>0&&x.ten!=null);
    const out={mono:cur.mono!=null&&cur.mono>2?cur.mono:null,ten:null,cur};if(prev.length>=3&&cur.ten!=null){const m=prev.reduce((a,x)=>a+x.ten,0)/prev.length;const sd=Math.sqrt(prev.reduce((a,x)=>a+(x.ten-m)**2,0)/prev.length);if(cur.ten>m+sd)out.ten={v:cur.ten,ref:m+sd}}
    return out}finally{P=keep}}
function loadSection(){const mon0=addD(monday(today()),7*LDOFF);const W=[3,2,1,0].map(i=>wkMetrics(addD(mon0,-7*i)));
  const rows=W.map(w=>{const al=exiAlert(P,w.mon);return `<tr><td style="white-space:nowrap">${esc(fmtDY(fd(w.mon)))}</td><td class="n">${w.tot?Math.round(w.tot):'—'}</td><td class="n" style="${al&&al.mono?'color:var(--bad);font-weight:700':''}">${w.mono==null?'—':r2(w.mono)}</td><td class="n" style="${al&&al.ten?'color:var(--bad);font-weight:700':''}">${w.ten==null?'—':Math.round(w.ten)}</td><td class="n">${w.days||'—'}</td></tr>`}).join('');
  if(LDOPEN.v)AFTER.push(()=>{const el=$('#ldChart');if(!el)return;const pts=k=>W.filter(w=>w[k]!=null&&w.tot).map(w=>[+w.mon,w[k]]);const tr=pts('tot');let trend=[];
    if(tr.length>=2){const n=tr.length,mx=tr.reduce((a,p)=>a+p[0],0)/n,my=tr.reduce((a,p)=>a+p[1],0)/n;const b=tr.reduce((a,p)=>a+(p[0]-mx)*(p[1]-my),0)/(tr.reduce((a,p)=>a+(p[0]-mx)**2,0)||1);trend=tr.map(p=>[p[0],my+b*(p[0]-mx)])}
    lineChart(el,[{name:'Carga de la semana',unit:' puntos',color:'var(--gold)',pts:tr},{name:'Tendencia',unit:' puntos',color:'var(--blue)',dash:true,pts:trend}])});
  return `<div class="sec card loadsec"><button type="button" class="foldh" data-a="ldTog" aria-expanded="${LDOPEN.v}"><span>${LDOPEN.v?'▾':'▸'}</span><h3>Carga, uniformidad y exigencia</h3><span class="small muted">solo lo ves tú</span></button>
   ${LDOPEN.v?`<div class="row sp" style="margin-top:8px"><span class="small muted">${esc(fmtDY(fd(W[0].mon)))} – ${esc(fmtDY(fd(addD(W[3].mon,6))))}</span><span class="row"><button class="btn sm" data-a="ldNav" data-v="-4" aria-label="4 semanas antes">‹</button><button class="btn sm" data-a="ldNav" data-v="0">Hoy</button><button class="btn sm" data-a="ldNav" data-v="4" aria-label="4 semanas después">›</button></span></div>
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Semana</th><th class="n">Carga de la semana ${infoBtn('srpe')}</th><th class="n">Uniformidad ${infoBtn('mono')}</th><th class="n">Exigencia ${infoBtn('ten')}</th><th class="n">Días con carga</th></tr></thead><tbody>${rows}</tbody></table></div>
   ${P.ui.resInfo&&INFO[P.ui.resInfo]?`<p class="small muted" style="margin:6px 0 0">${esc(INFO[P.ui.resInfo])}</p>`:''}
   <div class="fig" style="min-height:200px;margin-top:8px"><svg id="ldChart"></svg></div>
   <p class="small muted" style="margin:6px 0 0">En rojo: uniformidad por encima de 2, o exigencia por encima de la media + 1 desviación típica de sus 4 semanas anteriores (con al menos 3 semanas registradas).</p>`:''}</div>`}
/* avisos al entrenador (también por su propio entrenamiento) */
{const _nl=notifList;notifList=function(){const out=_nl();if(!isAdmin()||ASATH)return out;const L=(PREFS&&PREFS.leidas)||{},desde=PREFS?PREFS.desde:0;const td=today();
  Object.values(S.profiles||{}).forEach(p=>{if(p.archivado)return;if(!(ownProf(p)||!COACH_OK||isMineAth(p)))return;
    [1,2,3,4].forEach(i=>{const mon=addD(monday(td),-7*i);const end=addD(mon,7);const ts=+end;if(Date.now()-ts>30*864e5)return;const al=exiAlert(p,mon);if(!al)return;const nm=ownProf(p)?'Tu entrenamiento':p.name;
      if(al.mono){const k='uni:'+p.id+':'+fd(mon);out.push({k,ts,pid:p.id,d:fd(mon),ic:'⚠',t:`${nm}: semana muy uniforme (${r2(al.mono)})`,s:`Semana del ${fmtD(fd(mon))}: conviene alternar días duros y suaves`,go:'carga',nueva:!L[k]&&ts>=desde})}
      if(al.ten){const k='exi:'+p.id+':'+fd(mon);out.push({k,ts,pid:p.id,d:fd(mon),ic:'⚠',t:`${nm}: exigencia semanal alta (${Math.round(al.ten.v)} puntos)`,s:`Por encima de lo habitual (${Math.round(al.ten.ref)}) la semana del ${fmtD(fd(mon))}`,go:'carga',nueva:!L[k]&&ts>=desde})}})});
  return out.sort((a,b)=>b.ts-a.ts).slice(0,60)}}
{const _ng=A.notifGo;A.notifGo=d=>{const k=String(d.k||'');if(!/^(uni|exi):/.test(k))return _ng(d);const n=notifList().find(x=>x.k===k);if(!n)return;markRead([k]);const pn=$('#notifPanel');if(pn)pn.hidden=true;
  const p=S.profiles[n.pid];if(!p)return;S.active=p.id;P=p;undoStack=[];LDOPEN.v=true;const wk=Math.round((+pd(n.d)-+monday(today()))/(7*864e5));LDOFF=wk>-4?0:wk+3;touch('__meta');go('inicio')}}

/* ---------- similitud ---------- */
const ROLEW=r=>r==='ppal'?2:1;
function exScore(p,l,endu,date){if(!l||!l.done)return 0;const d=[];const c=(a,b)=>{a=N(a);b=N(b);if(a==null||b==null||a===0)return;d.push(Math.abs(b-a)/Math.abs(a))};
  if(endu){const A0=planTot(p,date),B=l.real?planTot({...l.real,model:l.model||p.model},date):taskTot(l,date);c(A0.dist,B.dist);c(A0.time,B.time);c(A0.speed,B.speed)}
  else{const ap=aggPlan(p),al=aggReal(l);const vp=volOf(ap.ser,ap.reps),vl=volOf(al.dSer,al.dReps);if(vp!=null&&vl!=null)c(vp,vl);else{c(ap.ser,al.dSer);c(numLoad(ap.reps),numLoad(al.dReps))}c(numLoad(ap.load),al.dLoad)}
  if(!d.length)return 1;const mx=Math.max(...d);return mx<=1e-9?1:mx<=0.10+1e-9?0.5:0}
const blkItems=b=>[...(b.items||[]).filter(i=>i.name).map(it=>({k:nk(it.name),it,w:ROLEW(it.role)})),...(b.endu||[]).map(e=>({k:nk(enduName(e)),it:e,endu:true,w:1})).filter(x=>x.k)];
similarity=function(s,date){if(s.status==='skipped')return 0;const pl=findPlan(s.planRef);if(!pl)return null;
  const PB=(pl.d.blocks||[]).map((b,bi)=>({b,bi,its:blkItems(b)})).filter(x=>x.its.length);if(!PB.length)return null;
  const act=PB.filter(x=>x.b.cat==='activacion'),oth=PB.filter(x=>x.b.cat!=='activacion');const wAct=act.length?(oth.length?0.10:1):0;
  act.forEach(x=>x.sh=wAct/act.length);oth.forEach(x=>x.sh=(1-wAct)/oth.length);
  const inPlan=new Set((pl.d.blocks||[]).map(b=>b.compRef).filter(Boolean));
  const L0=(s.blocks||[]).flatMap((b,bi)=>!b.compRef||inPlan.has(b.compRef)?blkItems(b).map(x=>({...x,bi,cat:b.cat,used:false})):[]);
  let tot=0;PB.forEach(x=>{const W=x.its.reduce((a,i)=>a+i.w,0);x.W=W;x.miss=0;x.its.forEach(p=>{const l=L0.find(y=>!y.used&&y.k===p.k&&y.bi===x.bi)||L0.find(y=>!y.used&&y.k===p.k);if(l)l.used=true;else x.miss++;
    const sc=x.b.cat==='activacion'?(l&&l.it.done?1:0):exScore(p.it,l&&l.it,p.endu,date);tot+=x.sh*p.w/W*sc})});
  const big=oth.slice().sort((a,b)=>b.sh/b.W-a.sh/a.W)[0];
  /* un ejercicio cambiado por otro (en el lugar de uno planificado que falta) vale 0; uno de más resta lo de un principal */
  L0.filter(y=>!y.used&&y.it.done&&y.cat!=='activacion').forEach(y=>{const own=PB.find(o=>o.bi===y.bi);if(own&&own.miss>0){own.miss--;return}const x=(own&&own.b.cat!=='activacion'?own:null)||big;if(x)tot-=x.sh*2/x.W});
  return Math.max(0,Math.min(1,tot))*100};
{const _ws=weekStats;weekStats=function(mon){const o=_ws(mon);const sims=[];const pds=allPlanDays();const td=fd(today());
  for(let i=0;i<7;i++){const k=fd(addD(mon,i));pds.filter(x=>x.date===k).forEach(pl=>{const lg=logOf(pl.d.id);
    if(!lg){if(k<td)sims.push(0);return}if(lg.s.status==='skipped'){sims.push(0);return}const v=similarity(lg.s,lg.date);if(v==null)return;sims.push(lg.date!==k?v*0.5:v)})}
  o.sims=sims;o.sim=sims.length?sims.reduce((a,b)=>a+b,0)/sims.length:null;return o}}

/* ---------- después de pintar ---------- */
{const _r=render;render=function(){_r();const ub=$('#usersBtn');if(ub&&/Deportistas y usuarios/.test(ub.textContent))ub.textContent=ub.textContent.replace('Deportistas y usuarios','Perfiles');
  const o=typeof ownProfile==='function'?ownProfile():null;const bk=document.querySelector('.athback[href="#mio"]');if(bk&&o&&P&&P.id===o.id){bk.setAttribute('href','#general');bk.textContent='← Inicio';bk.title='Volver a Inicio'}
  d24Compact()}}
