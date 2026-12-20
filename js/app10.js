"use strict";
/* ============ Forja · módulo 10: menú, repositorio de ejercicios, microciclo automático, resistencia del mesociclo, readiness ============ */

/* ---------- menú desplegable de la cabecera ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('#menuBtn'),m=$('#topMenu');if(!m)return;
  if(b){const open=m.hidden;m.hidden=!open;b.setAttribute('aria-expanded',String(open));return}
  if(!e.target.closest('#topMenu')||e.target.closest('button')){if(!m.hidden){m.hidden=true;$('#menuBtn')?.setAttribute('aria-expanded','false')}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const m=$('#topMenu');if(m&&!m.hidden){m.hidden=true;$('#menuBtn')?.focus()}}});
/* v5.01: cada profesional tiene su biblioteca (ejercicios, test y lesiones con propietario); el estado de la vista del repositorio
   vive en RUI() para que funcione también sin perfil de entrenamiento (fisioterapeutas) */
const isPro=()=>!!ME&&['admin','entrenador','readaptador','fisioterapeuta'].includes(typeof REALROL==='undefined'?'':REALROL);
let FUI={};const RUI=()=>P&&P.ui?P.ui:FUI;
function menuUI(){const mb=$('#menuBtn');if(mb)mb.style.display=ME?'':'none';const rp=$('#repoBtn');if(rp)rp.style.display=ME&&(isAdmin()||isPro())&&!(typeof ASATH!=='undefined'&&ASATH)?'':'none'}

/* ---------- repositorio de ejercicios (tabla «ejercicios»; solo el administrador edita) ---------- */
let REPO=[];
async function loadRepo(){if(!sb||!ME)return;try{let q=sb.from('ejercicios').select('*');if(isPro())q=q.eq('propietario',ME.id);const {data,error}=await q.order('nombre');if(error)throw error;REPO=(data||[]).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'))}catch(e){console.error(e);REPO=[]}}
const repoFind=name=>{const k=nk(name||'');return k?REPO.find(r=>nk(r.nombre)===k):null};
function ytId(u){u=String(u||'').trim();let m=u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);return m?m[1]:null}
function videoModal(r){const id=ytId(r.video);const vm=String(r.video||'').match(/vimeo\.com\/(\d+)/);
  const body=id?`<div style="position:relative;padding-top:56.25%"><iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}" title="${esc(r.nombre)}" style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:10px" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
   :vm?`<div style="position:relative;padding-top:56.25%"><iframe src="https://player.vimeo.com/video/${esc(vm[1])}" title="${esc(r.nombre)}" style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:10px" allowfullscreen></iframe></div>`
   :`<p><a href="${esc(r.video)}" target="_blank" rel="noopener">Abrir el vídeo en otra pestaña</a></p>`;
  modal(r.nombre,`${body}${r.descripcion?`<p class="small" style="white-space:pre-wrap;margin:0">${esc(r.descripcion)}</p>`:''}`,[{l:'Cerrar',pri:true}])}
const vidBtn=r=>r&&r.video?`<button class="btn sm ghost" style="min-height:26px;padding:0 6px" data-a="repoVideo" data-id="${r.id}" title="Ver vídeo" aria-label="Ver vídeo de ${esc(r.nombre)}">▶ vídeo</button>`:'';
A.go=d=>{if(d.v)go(d.v)};
A.repoVideo=d=>{const r=REPO.find(x=>x.id===d.id);if(r)videoModal(r)};

TABS.push(['repositorio','Repositorio de ejercicios']);
V.repositorio=()=>{const q=RUI().repoQ||'';
  const rows=REPO.map(r=>`<tr data-rname="${esc(nk(r.nombre+' '+r.descripcion))}"><td><input class="ti w" style="font-weight:700" data-repo="${r.id}" data-f="nombre" value="${esc(r.nombre)}"></td>
   <td><textarea class="ti" style="min-width:16em;min-height:40px" data-repo="${r.id}" data-f="descripcion" placeholder="Técnica, claves, variantes…">${esc(r.descripcion)}</textarea></td>
   <td><input class="ti" style="min-width:14em" type="url" data-repo="${r.id}" data-f="video" value="${esc(r.video)}" placeholder="https://youtu.be/…"></td>
   <td style="white-space:nowrap">${vidBtn(r)}<button class="btn sm ghost" data-a="repoDel" data-id="${r.id}" aria-label="Eliminar ${esc(r.nombre)}">✕</button></td></tr>`).join('');
  return `<h1>Repositorio de ejercicios</h1><p class="lead">Tu biblioteca de ejercicios: nombre, descripción y vídeo (YouTube, Vimeo u otro enlace). Es tuya: en el microciclo puedes buscarlos y tus deportistas y pacientes verán el vídeo.</p>
  <div class="sec card"><h3>Nuevo ejercicio</h3><div class="row" style="margin-top:10px;align-items:end">
   <label class="f" style="flex:1 1 200px">Nombre<input class="inp" id="rpN" placeholder="Press banca"></label>
   <label class="f" style="flex:2 1 260px">Descripción<input class="inp" id="rpD" placeholder="Opcional"></label>
   <label class="f" style="flex:1 1 220px">URL del vídeo<input class="inp" id="rpV" type="url" placeholder="Opcional"></label>
   <button class="btn pri" data-a="repoAdd">Añadir</button></div><p class="small" id="rpMsg" style="margin:6px 0 0;color:var(--bad)"></p></div>
  <div class="sec row sp"><label class="f" style="flex:1 1 260px">Buscar<input class="inp" id="repoQ" type="search" value="${esc(q)}" placeholder="Nombre o descripción…"></label><span class="small muted">${REPO.length} ejercicio${REPO.length===1?'':'s'}</span></div>
  <div class="sec scroll"><table class="t"><thead><tr><th>Nombre</th><th>Descripción</th><th>Vídeo</th><th></th></tr></thead><tbody id="repoBody">${rows||'<tr><td colspan="4" class="muted" style="padding:16px">Aún no hay ejercicios. Añade el primero arriba o desde el microciclo.</td></tr>'}</tbody></table></div>`};
function repoFilter(q){const k=nk(q||'');document.querySelectorAll('#repoBody tr[data-rname]').forEach(tr=>{tr.style.display=!k||tr.dataset.rname.includes(k)?'':'none'})}
document.addEventListener('input',e=>{if(e.target.id==='repoQ'){RUI().repoQ=e.target.value;repoFilter(e.target.value)}});
async function repoInsert(o){const row={id:newPid(),nombre:o.nombre.trim(),descripcion:(o.descripcion||'').trim(),video:(o.video||'').trim()};
  if(!row.nombre)return 'Escribe el nombre.';if(repoFind(row.nombre))return 'Ya existe un ejercicio con ese nombre.';
  const {error}=await sb.from('ejercicios').insert(row);if(error)return /duplicate|unique/i.test(error.message)?'Ya existe un ejercicio con ese nombre.':'No se pudo guardar: '+error.message;
  REPO.push(row);REPO.sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));return null}
A.repoAdd=async()=>{const err=await repoInsert({nombre:$('#rpN').value,descripcion:$('#rpD').value,video:$('#rpV').value});if(err){$('#rpMsg').textContent=err;return}render()};
A.repoDel=d=>{const r=REPO.find(x=>x.id===d.id);if(!r)return;confirmM('Eliminar ejercicio',`Se quitará «${esc(r.nombre)}» del repositorio. Las sesiones ya programadas no cambian.`,async()=>{const {error}=await sb.from('ejercicios').delete().eq('id',r.id);if(error){setSt('No se pudo eliminar');return}REPO=REPO.filter(x=>x.id!==r.id);render()},'Eliminar')};
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||!t.dataset.repo)return;const r=REPO.find(x=>x.id===t.dataset.repo);if(!r)return;const f=t.dataset.f,v=t.value.trim();
  if(f==='nombre'&&(!v||REPO.some(x=>x!==r&&nk(x.nombre)===nk(v)))){t.value=r.nombre;setSt(v?'Ese nombre ya existe':'El nombre no puede quedar vacío');return}
  setSt('Guardando…');const {error}=await sb.from('ejercicios').update({[f]:v,actualizado:new Date().toISOString()}).eq('id',r.id);if(error){setSt('No se pudo guardar');t.value=r[f];return}r[f]=v;setSt('Guardado');if(f==='video')render()});

/* buscador del repositorio desde el microciclo y alta de ejercicios nuevos */
A.repoPick=d=>{const list=q=>{const k=nk(q||'');const L=REPO.filter(r=>!k||nk(r.nombre+' '+r.descripcion).includes(k)).slice(0,60);
    return L.map(r=>`<button class="btn" style="justify-content:flex-start;text-align:left;width:100%" data-pick="${r.id}"><span><b>${esc(r.nombre)}</b>${r.video?' <span class="small muted">▶</span>':''}${r.descripcion?`<br><span class="small muted">${esc(r.descripcion.slice(0,90))}</span>`:''}</span></button>`).join('')||'<p class="small muted" style="margin:0">Sin resultados. Escribe el nombre en la casilla del ejercicio para añadir uno nuevo.</p>'};
  modal('Buscar en el repositorio',`<input class="inp" id="pkQ" type="search" placeholder="Escribe para buscar…" autocomplete="off"><div class="plist" id="pkL" style="display:grid;gap:6px;max-height:50vh;overflow:auto">${list('')}</div>`,[{l:'Cerrar'}]);
  const box=$('#modalRoot');const q=box.querySelector('#pkQ');q.focus();q.addEventListener('input',()=>{box.querySelector('#pkL').innerHTML=list(q.value)});
  box.querySelector('#pkL').addEventListener('click',ev=>{const b=ev.target.closest('[data-pick]');if(!b)return;const r=REPO.find(x=>x.id===b.dataset.pick);box.innerHTML='';if(r)mut(()=>{getP(P,d.p).name=r.nombre})})};
A.repoAddName=d=>{const it=getP(P,d.p);if(!it||!it.name)return;
  modal('Añadir al repositorio',`<label class="f">Nombre<input class="inp" id="ranN" value="${esc(it.name)}"></label><label class="f">Descripción (opcional)<textarea class="inp" id="ranD"></textarea></label><label class="f">URL del vídeo (opcional)<input class="inp" id="ranV" type="url" placeholder="https://youtu.be/…"></label><p class="small" id="ranE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'No añadir'},{l:'Añadir',pri:true,f:r=>{const o={nombre:r.querySelector('#ranN').value,descripcion:r.querySelector('#ranD').value,video:r.querySelector('#ranV').value};repoInsert(o).then(err=>{if(err){modal('No se pudo añadir',`<p>${esc(err)}</p>`,[{l:'Vale',pri:true}]);return}const nn=REPO.find(x=>nk(x.nombre)===nk(o.nombre));if(nn&&nn.nombre!==it.name)mut(()=>{it.name=nn.nombre});else render()})}}])};
const unesc=s=>String(s).replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
function nameExtras(html,admin){return html.replace(/(<input class="ti (?:xw|w)" list="exList" data-b="([^"]+)\.name" value="([^"]*)">)/,(all,inp,path,val)=>{const nm=unesc(val).trim();if(!nm)return all+(admin?` <button class="btn sm ghost" style="min-height:26px;padding:0 6px" data-a="repoPick" data-p="${path}" title="Buscar en el repositorio">🔍 buscar</button>`:'');
  const r=repoFind(nm);if(r)return all+vidBtn(r);return all+(admin?`<div class="hint">No está en el repositorio · <button class="btn sm ghost" style="min-height:24px;padding:0 6px" data-a="repoAddName" data-p="${path}">Añadir</button> <button class="btn sm ghost" style="min-height:24px;padding:0 6px" data-a="repoPick" data-p="${path}">🔍 buscar</button></div>`:'')})}
{const _ir=itemRow;itemRow=function(m,w,ib,it,date,actBlk){return nameExtras(_ir(m,w,ib,it,date,actBlk),isAdmin())}}
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);let out='',rest=h,guard=0;while(guard++<200){const k=rest.search(/<input class="ti (?:xw|w)" list="exList" data-b="[^"]+\.name" value="[^"]*">/);if(k<0)break;const seg=rest.slice(0,k);const m=rest.slice(k).match(/^<input class="ti (?:xw|w)" list="exList" data-b="[^"]+\.name" value="[^"]*">/)[0];out+=seg+nameExtras(m,false);rest=rest.slice(k+m.length)}return out+rest}}
{const _mc=V.microciclo;V.microciclo=()=>{let h=_mc();const m=selMeso();if(!m)return h;
  const names=[...new Set([...REPO.map(r=>r.nombre),...((h.match(/<datalist id="exList">([\s\S]*?)<\/datalist>/)||[])[1]||'').match(/value="[^"]*"/g)?.map(v=>unesc(v.slice(7,-1)))||[]])].filter(Boolean);
  h=h.replace(/<datalist id="exList">[\s\S]*?<\/datalist>/,`<datalist id="exList">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`);
  const w=P.ui.week,a=m.micro[w]?.auto;if(a)h=h.replace('</p>',`</p><div class="sec card" style="border-color:var(--blue)"><b>Semana copiada automáticamente</b> <span class="small muted">El ${fmtD(a.at)} no había microciclo para esta semana: se ha copiado ${esc(a.from)} con las cargas e intensidades realizadas (o las planificadas si no se registró). Donde «Ejercicios principales» marca otro valor para esta semana, manda ese. Revisa y ajusta.</span> <button class="btn sm ghost" data-a="autoOk">Entendido</button></div>`);
  return h}}
A.autoOk=()=>{const m=selMeso();const w=P.ui.week;if(m&&m.micro[w]&&m.micro[w].auto)mut(()=>{delete m.micro[w].auto})};

/* ---------- microciclo automático: si empieza la semana sin microciclo, se copia el anterior ---------- */
function autoMicro(p){const keep=P;P=p;try{if(!p.mesos.length)return false;const m=curMeso();if(!m)return false;const w=curWeek(m);if(w<0)return false;
  m.autoDone=m.autoDone||[];if(m.autoDone.includes(w)||(m.micro[w]?.days||[]).length)return false;
  let sm=m,sw=w-1;if(w===0){const ms=mSorted(),i=ms.indexOf(m),pm=ms[i-1];if(!pm||fd(mEnd(pm))!==fd(pd(m.start)))return false;sm=pm;sw=pm.weeks.length-1}
  const src=sm.micro[sw];if(!src||!(src.days||[]).length)return false;
  const days=cloneFresh(src.days);
  days.forEach((d,di)=>{const lg=logOf(src.days[di].id);const L=lg&&lg.s.status!=='skipped'?lg.s:null;
    const pool=L?(L.blocks||[]).flatMap(b=>b.items||[]).filter(x=>x.done&&x.name):[];const used=new Set();
    const epool=L?(L.blocks||[]).flatMap(b=>b.endu||[]).filter(x=>x.done):[];let ei=0;
    d.blocks.forEach(b=>{(b.items||[]).forEach(it=>{const li=pool.find(x=>!used.has(x)&&nk(x.name)===nk(it.name));
        if(li){used.add(li);if(N(li.dSer)!=null)it.ser=N(li.dSer);if(li.dReps!=null&&li.dReps!=='')it.reps=li.dReps;if(N(li.dLoad)!=null)it.load=String(N(li.dLoad));
          if(it.mode==='vbt'){if(N(li.dRm)!=null)it.rm=N(li.dRm);if(N(li.dPv)!=null)it.pv=N(li.dPv)}if(it.mode==='ce'){if(N(li.dCeE)!=null)it.ceE=N(li.dCeE);if(N(li.dCeT)!=null)it.ceT=N(li.dCeT)}}
        const me=m.main.find(x=>x.name&&nk(x.name)===nk(it.name));if(me){let ch=false;
          if(me.mode!=='ce'&&N(me.ir?.[w])!=null){it.mode='vbt';it.rm=N(me.ir[w]);ch=true}
          if(me.mode!=='ce'&&N(me.pv?.[w])!=null){it.pv=N(me.pv[w]);ch=true}
          if(me.mode!=='vbt'&&N(me.ceE?.[w])!=null){if(me.mode==='ce')it.mode='ce';it.ceE=N(me.ceE[w]);it.ceT=N(me.ceT?.[w])??it.ceT;ch=true}
          if(N(me.ser?.[w])!=null)it.ser=N(me.ser[w]);if(ch&&it.mode==='vbt')it.load=''}});
      (b.endu||[]).forEach(e=>{const le=epool[ei++];if(le&&le.real){Object.entries(le.real).forEach(([k,v])=>{if(!['id','done','trk','tot','real','model','obj','mk'].includes(k)&&v!=null&&v!=='')e[k]=JSON.parse(JSON.stringify(v))});(e.rows||[]).forEach(r=>{r.id=uid()})}})})});
  m.micro[w]={...(m.micro[w]||{}),days,auto:{from:(sm===m?'':sm.name+' · ')+'S'+(sw+1),at:fd(today())}};m.autoDone.push(w);return true}catch(e){console.error(e);return false}finally{P=keep}}
function runAutoMicro(){if(ROLE!=='admin')return;let any=false;Object.values(S.profiles||{}).forEach(p=>{if(autoMicro(p)){touch(p.id);any=true}});return any}

/* ---------- resistencia del mesociclo: capacidad / potencia y método ---------- */
const methOpts=v=>`<option value="">Método…</option>${METH.map(([k,l,subs])=>`<optgroup label="${esc(l)}">${subs.map(s=>{const val=k+'|'+s;return `<option value="${esc(val)}" ${v===val?'selected':''}>${esc(l+' · '+s)}</option>`}).join('')}</optgroup>`).join('')}<option value="hiit|" ${v==='hiit|'?'selected':''}>HIIT</option>`;
{const _ej=V.ejercicios;V.ejercicios=()=>{const m=selMeso();if(!m)return _ej();const keep=m.endu;m.endu=[];let h;try{h=_ej()}finally{m.endu=keep}
  const mi=P.mesos.indexOf(m),n=m.weeks.length;
  h=h.replace(`<tr class="grp"><td colspan="${n+2}">Resistencia</td></tr>`,'').replace('<button class="btn" data-a="enduAdd">+ Fila de resistencia</button>','');
  const rows=(m.endu||[]).map((r,ri)=>{const b=`mesos.${mi}.endu.${ri}`;const ob=r.obj||(OBJS.includes(r.label)?r.label:'');
    return `<tr><td><select class="inp" style="width:auto" data-b="${b}.obj"><option value="">Capacidad / potencia…</option>${OBJS.map(o=>`<option ${o===ob?'selected':''}>${esc(o)}</option>`).join('')}</select>${!ob&&r.label&&r.label!=='Resistencia'?`<div class="small muted">antes: ${esc(r.label)}</div>`:''}</td>
     <td><select class="inp" style="width:auto" data-b="${b}.mk">${methOpts(r.mk||'')}</select></td>
     <td><input class="ti xw" data-b="${b}.note" value="${esc(r.note||'')}" placeholder="Notas (opcional)"></td>
     <td><button class="btn sm ghost" data-a="enduDel" data-i="${ri}" aria-label="Quitar">✕</button></td></tr>`}).join('');
  const card=`<div class="sec card"><div class="row sp"><h3>Resistencia del mesociclo</h3><button class="btn sm pri" data-a="enduAdd">+ Capacidad / potencia</button></div>
   <p class="small muted" style="margin:2px 0 8px">Para todo ${esc(m.name)}: elige la capacidad o potencia a desarrollar y, a continuación, el método de entrenamiento. Las sesiones concretas se programan en el microciclo.</p>
   <div class="scroll"><table class="t"><thead><tr><th>Capacidad / potencia</th><th>Método</th><th>Notas</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="4" class="muted" style="padding:12px">Sin objetivos de resistencia en este mesociclo.</td></tr>'}</tbody></table></div></div>`;
  const k=h.indexOf('<div class="sec card"><div class="row sp"><h3>Evolución planificada');return k<0?h+card:h.slice(0,k)+card+h.slice(k)}}
A.enduAdd=()=>{const m=selMeso();if(m)mut(()=>m.endu.push({id:uid(),label:'',obj:'',mk:'',note:'',v:[]}))};

/* ---------- readiness: bienestar obligatorio antes de registrar una sesión ---------- */
const WREQ=[['fatigue','Fatiga','0 = nada · 10 = máxima'],['sleepQty','Sueño: cantidad','0 = nada · 10 = excelente'],['sleepQual','Sueño: calidad','0 = muy mala · 10 = excelente'],['stress','Estrés','0 = nada · 10 = máximo'],['painPre','Dolor / agujetas','0 = nada · 10 = máximo']];
function readiness(date){const r=P.ci.find(x=>x.date===date);if(!r||ciScore(r)==null)return null;const t=ciTL(r);const hs=N(r.hrv)!=null?hrvStatus(date):null;
  let lv=t.col==='var(--bad)'?2:t.col==='var(--warn)'?1:0;const why=[t.fixed?`puntuación ${r2(t.sc)} (umbrales fijos hasta tener 7 días de línea base)`:`bienestar ${r2(t.sc)}: ${t.txt.toLowerCase()} (z ${t.z>=0?'+':''}${r2(t.z)})`];
  if(hs&&hs.ok){if(hs.st==='low'){lv=Math.min(2,lv+1);why.push('HRV de 7 días por debajo de lo normal')}else why.push(hs.st==='high'?'HRV por encima de lo normal':'HRV dentro de lo normal')}
  const L=[['Preparado','var(--ok)','Entrena según lo planificado.'],['Precaución','var(--warn)','Puedes entrenar, pero vigila las sensaciones; si la sesión es exigente, valora bajar algo el volumen o la intensidad.'],['Baja disposición','var(--bad)','Valora una sesión suave o de recuperación, o ajustar la carga del día, y coméntalo con tu entrenador.']][lv];
  return {lv,lab:L[0],col:L[1],txt:L[2],why:why.join(' · '),sc:t.sc}}
const readyBox=(R,big)=>`<div style="display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:12px;border:2px solid ${R.col};background:color-mix(in srgb,${R.col} 10%,transparent)"><span style="width:${big?18:14}px;height:${big?18:14}px;border-radius:50%;background:${R.col};flex:none"></span><div><b style="font-size:${big?20:16}px">Readiness: ${esc(R.lab)}</b><div class="small" style="margin-top:2px">${esc(R.txt)}</div><div class="small muted" style="margin-top:2px">${esc(R.why)}</div></div></div>`;
{const _w=wellness;wellness=function(date){const R=readiness(date);return (R?`<div style="margin-bottom:10px">${readyBox(R)}</div>`:'')+_w(date)}}
function wellGate(date,go){const R0=readiness(date);if(R0){go();return}
  const r=P.ci.find(x=>x.date===date)||{};
  modal('Bienestar antes de entrenar',`<p class="small muted" style="margin:0">Para registrar la sesión, contesta cómo estás hoy (${esc(fmtDY(date))}). Con ello se calcula tu readiness.</p>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">${WREQ.map(([k,l,h])=>`<label class="f">${l}<input class="inp" id="wg_${k}" inputmode="decimal" value="${esc(r[k]??'')}" placeholder="0–10"><span class="small muted" style="font-weight:500">${h}</span></label>`).join('')}
   <label class="f">HRV (rMSSD, opcional)<input class="inp" id="wg_hrv" inputmode="decimal" value="${esc(r.hrv??'')}" placeholder="—"><span class="small muted" style="font-weight:500">si lo mides al despertar</span></label></div><p class="small" id="wgE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Guardar y ver readiness',pri:true,f:box=>{const val={};let bad=null;
     for(const [k,l] of WREQ){const v=N(String(box.querySelector('#wg_'+k).value).replace(',','.'));if(v==null||v<0||v>10){bad=l;break}val[k]=v}
     if(bad){box.querySelector('#wgE').textContent=`Falta «${bad}» o no está entre 0 y 10.`;return false}
     const h=N(String(box.querySelector('#wg_hrv').value).replace(',','.'));val.hrv=h!=null&&h>0?h:null;
     mut(()=>{let rec=P.ci.find(x=>x.date===date);if(!rec){rec={id:uid(),date,type:'',hrv:null,fatigue:null,sleepQty:null,sleepQual:null,stress:null,painPre:null,pain24:null,done:'',mod:'',info:''};P.ci.push(rec)}Object.assign(rec,val)});
     setTimeout(()=>{const R=readiness(date);modal('Tu readiness de hoy',R?readyBox(R,true):'<p>No se pudo calcular.</p>',[{l:'Cancelar'},{l:'Continuar con la sesión',pri:true,f:()=>{setTimeout(go,30)}}])},60)}}])}
{const _ls=A.logStart;A.logStart=d=>{if(d.v==='skipped'){_ls(d);return}const pl=findPlanById(d.id);wellGate(P.ui.logDate||(pl?pl.date:fd(today())),()=>_ls(d))}}
{const _le=A.logExtra;A.logExtra=d=>wellGate(P.ui.logDate||fd(today()),()=>_le(d))}
{const _ne=A.newEndu;if(_ne)A.newEndu=d=>wellGate(fd(today()),()=>_ne(d))}
{const _ad=athDetail;athDetail=function(p){const h=_ad(p);const keep=P;P=p;let R=null;try{R=readiness(fd(today()))}finally{P=keep}
  const tag=R?`<p class="small" style="margin:0 0 8px"><span class="score" style="background:${R.col}">${esc(R.lab)}</span> <span class="muted">readiness de hoy</span></p>`:'<p class="small muted" style="margin:0 0 8px">Sin bienestar hoy (readiness pendiente)</p>';
  const k=h.indexOf('<div class="small" style="font-weight:700;margin-bottom:4px">Evaluación</div>');return k<0?h:h.slice(0,k)+tag+h.slice(k)}}

/* ---------- enganches con la carga de datos y el render ---------- */
{const _al=afterLogin;afterLogin=async function(user){await _al(user);await bootDo(async()=>{await loadRepo();if(runAutoMicro())flush()})}}
{const _rf=A.refresh;A.refresh=async()=>{await _rf();await loadRepo();if(runAutoMicro())flush();render()}}
{const _r=render;render=function(){_r();menuUI()}}
setTimeout(()=>{if(window.__app)window.__app.repo=()=>REPO},0);
