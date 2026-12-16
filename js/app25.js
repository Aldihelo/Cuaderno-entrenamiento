"use strict";
/* ============ ASCENDR · módulo 25 ============
   - Cabecera: deshacer con icono; sin aviso de guardado (los errores salen en un aviso flotante), sin selector
     de perfil y sin «Actualizar» (los datos se refrescan solos: syncPull cada minuto y al volver a la app).
   - Notificaciones (campana junto al menú). Deportista: cambios del plan y notas del entrenador en el calendario.
     Entrenador: notas de sus deportistas y sesiones con similitud < 80 %. Lo leído se guarda en la cuenta
     (tabla preferencias; sin ella, en el dispositivo).
   - Apartados plegables: Evolución (todos, plegados de inicio) y los ritmos de la VAM.
   - Entrenamiento › Resumen semanal y bienestar: resumen plegable por semana o por mes con calendario; ⓘ de sRPE,
     monotonía y tensión; km de carrera solo si hay carrera. Registros de bienestar plegables, por semana. */

/* ---------- aviso flotante ---------- */
function toast(msg,kind){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.appendChild(t)}
  t.className='toast '+(kind||'');t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>{t.hidden=true},kind==='bad'?6000:3000)}
/* setSt es constante: se vigila el texto de #saveSt (oculto) */
{const st=$('#saveSt');if(st)new MutationObserver(()=>{const t=st.textContent||'';if(/no se pudo|error/i.test(t))toast(t,'bad')}).observe(st,{childList:true,characterData:true,subtree:true})}

/* ---------- apartados plegables ---------- */
const secKey=(sc,box,h)=>sc+':'+(box.id||[...h.childNodes].filter(n=>!(n.classList&&n.classList.contains('hidtag'))).map(n=>n.textContent).join('').trim().slice(0,60));
function collapsify(html,scope,filter){const tpl=document.createElement('template');tpl.innerHTML=html;const open=(P&&P.ui&&P.ui.secOpen)||{};const done=new Set();
  tpl.content.querySelectorAll('h2').forEach(h=>{const box=h.closest('.sec,.card');if(!box||done.has(box)||[...done].some(d=>d.contains(box)))return;if(filter&&!filter(h,box))return;
    let head=h;while(head.parentElement&&head.parentElement!==box)head=head.parentElement;if(head.parentElement!==box)return;done.add(box);
    const k=secKey(scope,box,h);const on=!!open[k];const body=document.createElement('div');body.className='colbody';
    let n=head.nextSibling;while(n){const nx=n.nextSibling;body.appendChild(n);n=nx}box.appendChild(body);
    box.classList.add('colsec');if(!on)box.classList.add('closed');head.classList.add('colhead');
    const b=document.createElement('button');b.type='button';b.className='coltog';b.dataset.a='secTog';b.dataset.k=k;b.setAttribute('aria-expanded',on?'true':'false');
    b.innerHTML='<span class="chev" aria-hidden="true">▸</span>';while(h.firstChild)b.appendChild(h.firstChild);h.appendChild(b)});
  return tpl.innerHTML}
A.secTog=d=>{const k=d.k;P.ui.secOpen=P.ui.secOpen||{};const on=!P.ui.secOpen[k];if(on)P.ui.secOpen[k]=true;else delete P.ui.secOpen[k];touch('__meta');
  document.querySelectorAll('button.coltog').forEach(b=>{if(b.dataset.k!==k)return;b.setAttribute('aria-expanded',on?'true':'false');const box=b.closest('.colsec');if(box)box.classList.toggle('closed',!on)});
  window.dispatchEvent(new Event('resize'))};
{const _ev=V.evolucion;V.evolucion=()=>collapsify(_ev(),'evo')}
{const _va=V.valoraciones;V.valoraciones=()=>collapsify(_va(),'val',h=>/^Ritmos/.test(h.textContent.trim()))}

/* ---------- Resumen semanal y bienestar ---------- */
const INFO={srpe:'Carga de entrenamiento percibida (sRPE) = RPE de la sesión (0–10) × duración en minutos, en unidades arbitrarias (UA). Se suman todas las sesiones del día o de la semana.',
  mono:'Monotonía = media de la carga diaria de la semana ÷ su desviación típica (los días sin entreno cuentan como 0). Indica lo poco que varía la carga de un día a otro: por encima de ≈ 2 la semana es muy uniforme, con poco contraste entre días duros y suaves (Foster).',
  ten:'Tensión = carga semanal × monotonía. Sube cuando hay mucha carga y poca variación entre días: dos semanas con la misma carga pueden tener tensiones muy distintas (Foster).'};
const infoBtn=k=>`<button type="button" class="ibtn" data-a="resInfo" data-v="${k}" aria-label="Qué es" aria-expanded="${P.ui.resInfo===k}">ⓘ</button>`;
A.resInfo=d=>{P.ui.resInfo=P.ui.resInfo===d.v?null:d.v;render()};
const weekLoads=mon=>[...Array(7).keys()].map(i=>daySRPE(fd(addD(mon,i)))||0);
function monoOf(loads){const tot=loads.reduce((a,b)=>a+b,0);const m=tot/7;const sd=Math.sqrt(loads.reduce((a,b)=>a+(b-m)**2,0)/7);const mo=tot&&sd?m/sd:null;return {tot,mono:mo,ten:mo==null?null:tot*mo}}
function kmByDay(){const o={};resRows('carrera').rows.forEach(x=>{const d=x.r.date;o[d]=(o[d]||0)+(N(x.r.dist)||0)});return o}
const daySims=date=>(P.log?.[date]?.sessions||[]).filter(s=>s.status!=='skipped').map(s=>similarity(s,date)).filter(v=>v!=null);
function periodNav(kind,ref,mode){const lab=mode==='mes'?ref.toLocaleDateString('es-ES',{month:'long',year:'numeric'}):`${fmtD(monday(ref))} – ${fmtDY(fd(addD(monday(ref),6)))}`;
  return `<div class="pnav" role="group" aria-label="Periodo"><button class="btn sm" data-a="pNav" data-k="${kind}" data-v="-1" aria-label="Anterior">‹</button><b class="plab${mode==='mes'?' cap':''}">${esc(lab)}</b><button class="btn sm" data-a="pNav" data-k="${kind}" data-v="1" aria-label="Siguiente">›</button>
   <span class="calpick"><button type="button" class="btn sm" data-a="calPick" data-k="${kind}" aria-label="Elegir fecha en el calendario">📅</button><input type="date" class="inp" id="cp_${kind}" data-u="${kind}Date" value="${fd(ref)}" aria-label="Fecha"></span>
   <button class="btn sm ghost" data-a="pNav" data-k="${kind}" data-v="0">Hoy</button></div>`}
A.pNav=d=>{const k=d.k;const mode=k==='res'?(P.ui.resMode||'semana'):k==='evb'?(P.ui.evbMode||'semana'):'semana';const ref=pd(P.ui[k+'Date']||fd(today()))||today();
  let n;if(+d.v===0)n=today();else if(mode==='mes'){n=new Date(ref.getFullYear(),ref.getMonth()+(+d.v),1)}else n=addD(ref,7*(+d.v));P.ui[k+'Date']=fd(n);touch('__meta');render()};
A.calPick=d=>{const i=$('#cp_'+d.k);if(!i)return;try{i.showPicker()}catch(e){i.focus();i.click()}};
A.resMode=d=>{P.ui.resMode=d.v;touch('__meta');render()};
A.resTog=d=>{const k=d.v;P.ui[k]=!P.ui[k];if(P.ui[k]&&k==='resOpen'&&!P.ui.resDate)P.ui.resDate=fd(today());touch('__meta');render()};
const tile=(v,l,extra='')=>`<div class="tile"><b>${v}</b><span>${l}${extra}</span></div>`;
function resumenSec(){const open=!!P.ui.resOpen;const mode=P.ui.resMode||'semana';const ref=pd(P.ui.resDate||fd(today()))||today();const km=kmByDay();
  const head=`<button type="button" class="colhead2" data-a="resTog" data-v="resOpen" aria-expanded="${open}"><span class="chev" aria-hidden="true">${open?'▾':'▸'}</span><h2>Resumen semanal</h2></button>`;
  if(!open)return `<div class="sec card colsec2" id="resSem">${head}</div>`;
  const tog=`<div class="seg" role="group" aria-label="Ver por">${[['semana','Semana'],['mes','Mes']].map(([k,l])=>`<button class="pend ${mode===k?'on':''}" data-a="resMode" data-v="${k}" aria-pressed="${mode===k}">${l}</button>`).join('')}</div>`;
  let body='';
  if(mode==='semana'){const mon=monday(ref);const days=[...Array(7).keys()].map(i=>fd(addD(mon,i)));const s=weekStats(mon);const M=monoOf(weekLoads(mon));const kms=days.map(d=>km[d]||0);const kt=kms.reduce((a,b)=>a+b,0);
    body=`<div class="grid tiles" style="margin-top:12px">${tile(s.planned?`${s.done+s.swap}/${s.planned}`:'—','Registradas / planificadas')}${tile(s.sim==null?'—':Math.round(s.sim)+' %','Similitud media')}${tile(M.tot?Math.round(M.tot):'—','Carga sRPE (UA) ',infoBtn('srpe'))}${tile(M.mono==null?'—':r2(M.mono),'Monotonía ',infoBtn('mono'))}${tile(M.ten==null?'—':Math.round(M.ten),'Tensión ',infoBtn('ten'))}${kt?tile(r1(kt),'Km de carrera'):''}</div>
     ${P.ui.resInfo?`<p class="infobox small">${esc(INFO[P.ui.resInfo])}</p>`:''}
     <div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Día</th><th>Sesiones</th><th class="n">Similitud</th><th class="n">sRPE (UA)</th>${kt?'<th class="n">Km carrera</th>':''}</tr></thead><tbody>
     ${days.map((d,i)=>{const ds=dayStatus(d);const sm=daySims(d);const sv=sm.length?sm.reduce((a,b)=>a+b,0)/sm.length:null;const ua=daySRPE(d);
       return `<tr class="${d===fd(today())?'hoy':''}"><td style="white-space:nowrap"><button class="btn sm ghost lnk" data-a="calDay" data-v="${d}">${WD[pd(d).getDay()]} ${esc(fmtD(d))}</button></td><td class="small">${ds.length?ds.map(x=>`<span class="pill ${x.cls}" style="display:inline-block;margin:1px 3px 1px 0">${esc(x.lab)}</span>`).join(''):'<span class="muted">—</span>'}</td><td class="n calc" style="color:${simColor(sv)}">${sv==null?'—':Math.round(sv)+' %'}</td><td class="n">${ua==null?'—':Math.round(ua)}</td>${kt?`<td class="n">${kms[i]?r1(kms[i]):'—'}</td>`:''}</tr>`}).join('')}</tbody></table></div>`}
  else{const y=ref.getFullYear(),mo=ref.getMonth();const first=new Date(y,mo,1),last=new Date(y,mo+1,0);const weeks=[];for(let d=monday(first);d<=last;d=addD(d,7))weeks.push(d);
    const inM=d=>{const x=pd(d);return x.getMonth()===mo&&x.getFullYear()===y};const kmM=Object.entries(km).filter(([d])=>inM(d)).reduce((a,[,v])=>a+v,0);
    const rows=weeks.map(mon=>{const s=weekStats(mon);const M=monoOf(weekLoads(mon));const kw=[...Array(7).keys()].reduce((a,i)=>a+(km[fd(addD(mon,i))]||0),0);return {mon,s,M,kw}});
    const kmCol=rows.some(r=>r.kw>0);let loadM=0;for(let d=new Date(first);d<=last;d=addD(d,1))loadM+=daySRPE(fd(d))||0;
    const sims=[];for(let d=new Date(first);d<=last;d=addD(d,1))sims.push(...daySims(fd(d)));const simM=sims.length?sims.reduce((a,b)=>a+b,0)/sims.length:null;
    let nS=0;for(let d=new Date(first);d<=last;d=addD(d,1))nS+=(P.log?.[fd(d)]?.sessions||[]).filter(s=>s.status!=='skipped').length;
    body=`<div class="grid tiles" style="margin-top:12px">${tile(nS||'—','Sesiones realizadas')}${tile(simM==null?'—':Math.round(simM)+' %','Similitud media')}${tile(loadM?Math.round(loadM):'—','Carga sRPE del mes (UA) ',infoBtn('srpe'))}${kmM?tile(r1(kmM),'Km de carrera'):''}</div>
     ${P.ui.resInfo?`<p class="infobox small">${esc(INFO[P.ui.resInfo])}</p>`:''}
     <div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Semana</th><th class="n">Registradas / planif.</th><th class="n">No realizadas</th><th class="n">Sin registrar</th><th class="n">Similitud media</th><th class="n">Carga sRPE (UA) ${infoBtn('srpe')}</th><th class="n">Monotonía ${infoBtn('mono')}</th><th class="n">Tensión ${infoBtn('ten')}</th>${kmCol?'<th class="n">Km carrera</th>':''}</tr></thead><tbody>
     ${rows.map(({mon,s,M,kw})=>`<tr><td style="white-space:nowrap"><button class="btn sm ghost lnk" data-a="resWeek" data-v="${fd(mon)}">${esc(fmtDY(fd(mon)))}</button></td><td class="n">${s.planned?`${s.done+s.swap}/${s.planned}`:'—'}</td><td class="n">${s.skip||'—'}</td><td class="n">${s.pending||'—'}</td><td class="n calc" style="color:${simColor(s.sim)}">${s.sim==null?'—':Math.round(s.sim)+' %'}</td><td class="n">${M.tot?Math.round(M.tot):'—'}</td><td class="n">${M.mono==null?'—':r2(M.mono)}</td><td class="n">${M.ten==null?'—':Math.round(M.ten)}</td>${kmCol?`<td class="n">${kw?r1(kw):'—'}</td>`:''}</tr>`).join('')}</tbody></table></div>`}
  return `<div class="sec card colsec2" id="resSem">${head}<div class="row sp" style="margin-top:10px">${tog}${periodNav('res',ref,mode)}</div>${body}</div>`}
A.resWeek=d=>{P.ui.resMode='semana';P.ui.resDate=d.v;touch('__meta');render()};
{const _h=V.hist;V.hist=()=>{const h=_h();const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  const secs=[...C.children].filter(x=>x.classList.contains('sec'));
  const res=secs.find(x=>x.querySelector('h2')&&/Resumen semanal/.test(x.querySelector('h2').textContent));
  if(res){const w=document.createElement('template');w.innerHTML=resumenSec();res.replaceWith(w.content)}
  const ciSec=[...C.children].filter(x=>x.classList.contains('sec')&&x.querySelector('input[data-b^="ci."],td[colspan="16"]')).at(-1);
  if(ciSec){const open=!!P.ui.ciOpen;const ref=pd(P.ui.ciDate||fd(today()))||today();const mon=fd(monday(ref)),sun=fd(addD(monday(ref),6));
    const box=document.createElement('div');box.className='sec card colsec2';box.id='ciRegs';
    box.innerHTML=`<button type="button" class="colhead2" data-a="resTog" data-v="ciOpen" aria-expanded="${open}"><span class="chev" aria-hidden="true">${open?'▾':'▸'}</span><h2>Registros de bienestar</h2></button>`;
    if(open){box.insertAdjacentHTML('beforeend',`<div class="row" style="margin-top:10px">${periodNav('ci',ref,'semana')}</div>`);
      let vis=0;ciSec.querySelectorAll('tbody tr').forEach(tr=>{const di=tr.querySelector('input[data-b$=".date"]');if(!di){tr.remove();return}const v=di.getAttribute('value')||'';if(v&&(v<mon||v>sun))tr.remove();else vis++});
      if(!vis){const tb=ciSec.querySelector('tbody');if(tb)tb.innerHTML='<tr><td colspan="16" class="muted" style="padding:16px">Sin registros de bienestar esta semana.</td></tr>'}
      ciSec.classList.remove('sec');ciSec.style.marginTop='10px';box.appendChild(ciSec)}else ciSec.remove();
    C.appendChild(box)}
  return tpl.innerHTML}}

/* ---------- notificaciones ---------- */
let PREFS=null,PREFT=0,PREFLOCAL=false;const PREF_LS=()=>LS+'-prefs-'+(ME?ME.id:'');
async function prefsLoad(){PREFS=null;PREFLOCAL=false;let d=null;
  try{const {data,error}=await sb.from('preferencias').select('datos').eq('user_id',ME.id).maybeSingle();if(error)throw error;d=data?data.datos:null;if(!data){d={leidas:{},desde:Date.now()-7*864e5};await sb.from('preferencias').upsert({user_id:ME.id,datos:d})}}
  catch(e){console.warn('preferencias en el dispositivo',e&&e.message);PREFLOCAL=true;try{d=JSON.parse(localStorage.getItem(PREF_LS())||'null')}catch(_){d=null}if(!d)d={leidas:{},desde:Date.now()-7*864e5}}
  PREFS=Object.assign({leidas:{},desde:Date.now()},d)}
function prefsSave(){if(!PREFS||!ME)return;const lim=Date.now()-60*864e5;Object.keys(PREFS.leidas).forEach(k=>{if(PREFS.leidas[k]<lim)delete PREFS.leidas[k]});
  clearTimeout(PREFT);PREFT=setTimeout(async()=>{if(PREFLOCAL){try{localStorage.setItem(PREF_LS(),JSON.stringify(PREFS))}catch(e){}return}
    try{const {error}=await sb.from('preferencias').upsert({user_id:ME.id,datos:PREFS});if(error)throw error}catch(e){console.error(e)}},600)}
const myEmail=()=>(ME&&ME.email||'').toLowerCase();
const ownProf=p=>!!p&&!!myEmail()&&(p.email||'').toLowerCase()===myEmail();
function notifList(){if(!ME||!S||!S.profiles)return [];const out=[],now=Date.now(),lim=now-30*864e5,td=fd(today());
  const coach=isAdmin();
  Object.values(S.profiles).forEach(p=>{
    if(coach){if(ownProf(p)||!(typeof isMineAth==='function'?(!COACH_OK||isMineAth(p)):true))return;
      Object.entries(p.log||{}).forEach(([d,L])=>{(L.coms||[]).forEach(c=>{const ts=Date.parse(c.ts);if(c.rol==='deportista'&&ts>lim)out.push({k:'com:'+c.id,ts,pid:p.id,d,ic:'💬',t:`${p.name} ha escrito una nota el ${fmtD(d)}`,s:c.txt,go:'com'})});
        if(d>td||pd(d)<new Date(lim))return;const keep=P;P=p;try{(L.sessions||[]).forEach(s=>{if(!['done','swapped','extra'].includes(s.status))return;const v=similarity(s,d);if(v!=null&&v<80)out.push({k:'sim:'+p.id+':'+d+':'+s.id,ts:Date.parse(d+'T22:00:00'),pid:p.id,d,ic:'📉',t:`${p.name}: similitud del ${Math.round(v)} % el ${fmtD(d)}`,s:s.name||'Sesión',go:'day'})})}finally{P=keep}})}
    else{if(myEmail()&&p.email&&!ownProf(p))return;
      Object.entries(p.avisos||{}).forEach(([d,ts])=>{if(ts>lim)out.push({k:'plan:'+p.id+':'+d+':'+ts,ts,pid:p.id,d,ic:'📅',t:`Tu entrenador ha cambiado el plan del ${fmtDY(d)}`,s:'',go:'day'})});
      Object.entries(p.log||{}).forEach(([d,L])=>(L.coms||[]).forEach(c=>{const ts=Date.parse(c.ts);if(c.rol==='entrenador'&&ts>lim)out.push({k:'com:'+c.id,ts,pid:p.id,d,ic:'💬',t:`Nota de ${c.autor||'tu entrenador'} el ${fmtD(d)}`,s:c.txt,go:'com'})}))}});
  const L=PREFS?PREFS.leidas:{},desde=PREFS?PREFS.desde:now;out.forEach(n=>{n.nueva=!L[n.k]&&n.ts>=desde});
  return out.sort((a,b)=>b.ts-a.ts).slice(0,60)}
function bellUI(){if(!ME){const b=$('#notifBtn');if(b)b.style.display='none';return}
  let b=$('#notifBtn');const mw=$('.menuw');if(!b&&mw){mw.insertAdjacentHTML('beforebegin',`<div class="menuw" id="notifW"><button class="tb" id="notifBtn" data-a="notifOpen" aria-haspopup="true" aria-expanded="false" aria-controls="notifPanel"><span aria-hidden="true">🔔</span><span class="nbadge" id="notifN" hidden></span></button><div class="menu npanel" id="notifPanel" hidden></div></div>`);b=$('#notifBtn')}
  if(!b)return;b.style.display='';const n=PREFS?notifList().filter(x=>x.nueva).length:0;const bd=$('#notifN');b.classList.toggle('hot',n>0);
  b.setAttribute('aria-label',n?`Notificaciones: ${n} nueva${n>1?'s':''}`:'Notificaciones');b.title=b.getAttribute('aria-label');if(bd){bd.hidden=!n;bd.textContent=n>9?'9+':n}
  const pn=$('#notifPanel');if(pn&&!pn.hidden)notifPanel()}
function notifPanel(){const pn=$('#notifPanel');if(!pn)return;const L=notifList();const nn=L.filter(x=>x.nueva).length;
  pn.innerHTML=`<div class="row sp" style="padding:4px 6px 6px"><b>Notificaciones</b>${nn?`<button class="btn sm ghost" data-a="notifAll">Marcar todo como leído</button>`:''}</div>`+
   (L.length?L.map(x=>`<button class="tb nitem ${x.nueva?'new':''}" data-a="notifGo" data-k="${esc(x.k)}"><span class="nic" aria-hidden="true">${x.ic}</span><span class="ntx"><span>${esc(x.t)}</span>${x.s?`<span class="small muted">${esc(x.s.length>90?x.s.slice(0,90)+'…':x.s)}</span>`:''}</span>${x.nueva?'<span class="ndot" aria-label="Nueva"></span>':''}</button>`).join(''):'<p class="small muted" style="margin:6px 8px 10px">No hay notificaciones de los últimos 30 días.</p>')}
A.notifOpen=()=>{const pn=$('#notifPanel'),b=$('#notifBtn');if(!pn)return;const show=pn.hidden;const m=$('#topMenu');if(m)m.hidden=true;pn.hidden=!show;if(b)b.setAttribute('aria-expanded',show?'true':'false');if(show)notifPanel()};
document.addEventListener('click',e=>{const pn=$('#notifPanel');if(!pn||pn.hidden)return;if(e.target.closest('#notifW'))return;pn.hidden=true;$('#notifBtn')?.setAttribute('aria-expanded','false')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const pn=$('#notifPanel');if(pn&&!pn.hidden){pn.hidden=true;$('#notifBtn')?.focus()}}});
const markRead=keys=>{if(!PREFS)return;const t=Date.now();keys.forEach(k=>{PREFS.leidas[k]=t});prefsSave();bellUI()};
A.notifAll=()=>{markRead(notifList().filter(x=>x.nueva).map(x=>x.k));notifPanel()};
A.notifGo=d=>{const n=notifList().find(x=>x.k===d.k);if(!n)return;markRead([n.k]);const pn=$('#notifPanel');if(pn)pn.hidden=true;
  const doGo=()=>{if(!S.profiles[n.pid])return;if(S.active!==n.pid){S.active=n.pid;P=S.profiles[n.pid];undoStack=[];touch('__meta')}
    if(n.go==='day')A.calDay({v:n.d});else{go('inicio');setTimeout(()=>{if(A.calOpen)A.calOpen({v:n.d})},250)}};
  if(typeof guard==='function'&&typeof holdAny==='function'&&holdAny())guard(doGo);else doGo()};
{const _r=render;render=function(){_r();try{bellUI()}catch(e){console.error(e)}}}
{const _al=afterLogin;afterLogin=async function(user){ME=user;try{await prefsLoad()}catch(e){console.error(e)}LASTSYNC=new Date(Date.now()-5*60e3).toISOString();return _al(user)}}

/* ---------- refresco automático (sustituye a «Actualizar») ---------- */
let LASTSYNC=null,SYNCING=false,SYNCAT=0;
const typing=()=>{const a=document.activeElement;return !!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||!!$('#modalRoot .modal')};
async function syncPull(force){if(!sb||!ME||!S||!S.profiles||SYNCING||!LASTSYNC)return;if(!force&&Date.now()-SYNCAT<10e3)return;if(typeof navigator!=='undefined'&&navigator.onLine===false)return;
  SYNCING=true;SYNCAT=Date.now();let changed=false,maxT=LASTSYNC;const ids=Object.keys(S.profiles);
  try{if(!ids.length)return;
    const held=(pid,part,key)=>typeof HOLD!=='undefined'&&HOLD.pid===pid&&(part==='datos'?HOLD.datos:HOLD[part].has(key));
    const {data:deps,error:e1}=await sb.from('deportistas').select('*').in('id',ids).gt('actualizado',LASTSYNC);if(e1)throw e1;
    (deps||[]).forEach(r=>{if(r.actualizado>maxT)maxT=r.actualizado;const p=S.profiles[r.id],sv=SAVED[r.id];if(!p||!sv)return;if(typeof COACHOF!=='undefined'&&r.entrenador_id!==undefined)COACHOF[r.id]=r.entrenador_id;
      if(dirty.has(r.id)||held(r.id,'datos')||snapOf(p).datos!==sv.datos)return;const nd=JSON.stringify(r.datos||{});const cur=JSON.parse(sv.datos);if(JSON.stringify(cur)===nd&&p.name===r.nombre)return;
      const np={...blankProfile(r.nombre),...(r.datos||{}),id:r.id,name:r.nombre,email:r.email||'',linked:!!r.user_id,log:p.log,ci:p.ci,ui:p.ui};migrate(np);S.profiles[r.id]=np;if(P&&P.id===r.id)P=np;
      const sn=snapOf(np);sv.datos=sn.datos;sv.nombre=sn.nombre;sv.email=sn.email;changed=true});
    const regs=[];for(let f=0;;f+=1000){const {data,error}=await sb.from('registros').select('*').in('deportista_id',ids).gt('actualizado',LASTSYNC).range(f,f+999);if(error)throw error;regs.push(...data);if(data.length<1000)break}
    regs.forEach(r=>{if(r.actualizado>maxT)maxT=r.actualizado;const p=S.profiles[r.deportista_id],sv=SAVED[r.deportista_id];if(!p||!sv)return;const d=r.fecha;
      const loc=p.log[d]!=null?JSON.stringify(p.log[d]):undefined;if(loc!==sv.log[d]||held(p.id,'log',d))return;const nv=JSON.stringify(r.datos);if(nv===loc)return;
      p.log[d]=r.datos;sv.log[d]=nv;changed=true});
    const {data:bien,error:e3}=await sb.from('bienestar').select('*').in('deportista_id',ids).gt('actualizado',LASTSYNC);if(e3)throw e3;
    (bien||[]).forEach(b=>{if(b.actualizado>maxT)maxT=b.actualizado;const p=S.profiles[b.deportista_id],sv=SAVED[b.deportista_id];if(!p||!sv)return;const i=p.ci.findIndex(x=>x.id===b.id);
      const loc=i>=0?JSON.stringify(p.ci[i]):undefined;if(loc!==sv.ci[b.id]||held(p.id,'ci',b.id))return;const row={...b.datos,id:b.id};const nv=JSON.stringify(row);if(nv===loc)return;
      if(i>=0)p.ci[i]=row;else p.ci.push(row);sv.ci[b.id]=nv;changed=true});
    LASTSYNC=maxT}
  catch(e){console.warn('refresco',e&&e.message)}
  finally{SYNCING=false}
  if(changed){if(typing())bellUI();else render()}}
setInterval(()=>{if(document.visibilityState==='visible')syncPull()},60e3);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncPull()});
window.addEventListener('focus',()=>syncPull());
