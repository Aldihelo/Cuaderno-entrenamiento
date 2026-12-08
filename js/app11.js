"use strict";
/* ============ instrucciones 8-dic: autoevaluación, objetivos fuera del mesociclo, distribución de sesiones ============ */
document.head.insertAdjacentHTML('beforeend',`<style>.t td.dlc,.t th.dlc{background:light-dark(#efefef,#262829)!important}.aebox{font-size:13px;color:var(--mut);margin:6px 0 0;flex-basis:100%}</style>`);

/* ---------- autoevaluación (repeticiones realizadas → %RM estimado) ---------- */
CATS.autoeval='Autoevaluación';CATCOL.autoeval='#c2410c';
/* 1 rep = 100 %; desde 2 reps, −2,5 % por repetición (2 = 95 %, 4 = 90 %, … 18 = 55 %, 24 = 40 %) */
function aePct(reps){const r=Math.round(N(reps));if(!r||r<1)return null;if(r===1)return 100;const v=95-(r-2)*2.5;return v>=40?v:null}
const AE_TABLE=[1,2,4,6,8,10,12,14,16,18,20,22,24].map(r=>`${r} rep${r>1?'s':''} → ${aePct(r)} %`).join(' · ');
const AE_HOW='Calienta y haz 2–3 series de aproximación. Con una carga que estimes cercana al % de RM objetivo, haz el máximo de repeticiones posibles con buena técnica (para cuando se rompa la técnica o la velocidad caiga mucho). Anota la carga y las repeticiones realizadas: la app estima el %RM de esa carga y tu RM.';
const aeTries=it=>Array.isArray(it.tries)&&it.tries.length?it.tries:(N(it.dLoad)!=null||it.dReps?[{load:it.dLoad,reps:it.dReps}]:[]);
/* repeticiones propuestas para un % de RM (inversa de la tabla) */
function aeReps(pct){const p=N(pct);if(p==null||p<40)return null;if(p>=97.5)return 1;return Math.max(2,Math.round(2+(95-p)/2.5))}
function autoEvals(){const out=[];Object.entries(P.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach(s=>{if(s.status==='skipped')return;(s.blocks||[]).forEach(b=>{if(b.cat!=='autoeval')return;(b.items||[]).forEach(it=>{if(!it.name)return;aeTries(it).forEach(t=>{const load=N(t.load),pct=aePct(t.reps);if(!load||!pct)return;out.push({date,ex:it.name,load,reps:Math.round(N(t.reps)),pct,rm:load/(pct/100),sess:s.name,target:N(it.rm)})})})})}));return out.sort((a,b)=>a.date.localeCompare(b.date))}
{const _rs=rmSeries;rmSeries=function(name){const s=_rs(name);const by={};s.forEach(e=>{by[e.date]=e});
  autoEvals().filter(a=>nk(a.ex)===nk(name)).forEach(a=>{const cur=by[a.date];if(!cur||cur.src==='vel'||(cur.src==='auto'&&a.rm>cur.rm))by[a.date]={date:a.date,rm:a.rm,src:'auto'}});
  return Object.values(by).sort((a,b)=>a.date.localeCompare(b.date))}}
{const _lb=logBlocks;logBlocks=function(pl){const b=_lb(pl);b.forEach(bl=>{if(bl.cat==='autoeval')(bl.items||[]).forEach(it=>{it.dReps='';it.dLoad=null;it.dRm=null;it.dPv=null;it.tries=[{load:null,reps:null}]})});return b}}
{const _sc2=sessCard;sessCard=function(date,si,s){const ae=[];(s.blocks||[]).forEach((bl,bi)=>{if(bl.cat==='autoeval'){ae.push(bi);bl.cat='__ae'+bi;CATS['__ae'+bi]='@@AE'+bi+'@@'}});
  if(!ae.length)return _sc2(date,si,s);let h;try{h=_sc2(date,si,s)}finally{ae.forEach(bi=>{s.blocks[bi].cat='autoeval';delete CATS['__ae'+bi]})}
  return h.replace(/<div class="blk" style="--bc:[^"]*"><div class="blktitle">Bloque \d+ · @@AE(\d+)@@<\/div>[\s\S]*?data-a="itAddLog" data-p="([^"]+)">\+ Ejercicio no planificado<\/button><\/div>/g,(a,bi,bb)=>aeLogBlock(bb,s.blocks[+bi],+bi,date))}}
function aeLogBlock(bb,bl,bi,date){const prev=fd(addD(pd(date),-1));
  const items=(bl.items||[]).map((it,ii)=>{const ib=`${bb}.items.${ii}`;const tp=N(it.rm),pr=aeReps(tp);const inf=it.name?rmInfo(it.name,prev):null;const sg=inf&&tp?Math.round(inf.rm*tp/100/2.5)*2.5:null;
    const tries=aeTries(it);const T=tries.length?tries:[{load:null,reps:null}];const r=repoFind(it.name);
    const rows=T.map((t,ti)=>{const load=N(t.load),pct=aePct(t.reps),rm=load&&pct?load/(pct/100):null;const over=N(t.reps)>24;
      return `<tr><td class="muted">${ti+1}</td><td><input class="ti nr" style="min-width:5em" inputmode="decimal" data-b="${ib}.tries.${ti}.load" data-t="n" value="${esc(t.load??'')}" placeholder="${sg?esc(r1(sg)):'kg'}" aria-label="Carga intento ${ti+1}"></td>
       <td><input class="ti nr" style="min-width:4em" inputmode="numeric" data-b="${ib}.tries.${ti}.reps" data-t="n" value="${esc(t.reps??'')}" placeholder="${pr?pr:'reps'}" aria-label="Repeticiones intento ${ti+1}"></td>
       <td class="n calc">${pct!=null?r1(pct)+' %':over?'<span class="small">&lt;40 %</span>':'—'}</td><td class="n calc">${rm?r1(rm)+' kg':'—'}</td>
       <td>${T.length>1?`<button class="btn sm ghost" data-a="aeTryDel" data-p="${ib}" data-i="${ti}" aria-label="Quitar fila ${ti+1}">✕</button>`:''}</td></tr>`}).join('');
    return `<div class="aeit"><div class="row sp" style="margin-top:10px"><b style="font-size:16px">${esc(it.name||'Ejercicio')}</b><span class="small"><b>Objetivo:</b> ${tp!=null?tp+' % RM':'—'} · ${pr?pr+' rep'+(pr>1?'s':''):'máx. reps'}${sg?` · ≈ ${r1(sg)} kg`:''} ${vidBtn(r)}</span></div>
     <div class="scroll"><table class="t" style="margin-top:4px"><thead><tr><th>#</th><th class="n">Carga kg</th><th class="n">Repeticiones</th><th class="n">%RM estimado</th><th class="n">RM estimado</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
     <button class="btn sm" style="margin-top:6px" data-a="aeTry" data-p="${ib}">+ Otra fila</button></div>`}).join('');
  return `<div class="blk" style="--bc:${CATCOL.autoeval}"><div class="blktitle">Bloque ${bi+1} · Autoevaluación</div><p class="aebox">Calienta y haz 2–3 series de aproximación. Elige una carga y haz el máximo de repeticiones con buena técnica. Anota la carga y las repeticiones; si con esa carga no llegas a lo propuesto (o te sobran muchas), añade otra fila con otra carga.</p>${items||'<p class="small muted">Sin ejercicios.</p>'}
   <details class="small muted" style="margin-top:8px"><summary style="cursor:pointer">Tabla repeticiones → %RM</summary><p style="margin:4px 0 0">${AE_TABLE}. Las repeticiones impares se interpolan; más de 24 repeticiones queda por debajo del 40 % y no se estima.</p></details></div>`}
A.aeTry=d=>mut(()=>{const it=getP(P,d.p);if(!it)return;it.tries=aeTries(it).map(t=>({...t}));if(!it.tries.length)it.tries.push({load:null,reps:null});it.tries.push({load:null,reps:null})});
A.aeTryDel=d=>mut(()=>{const it=getP(P,d.p);if(!it)return;it.tries=aeTries(it).map(t=>({...t}));it.tries.splice(+d.i,1)});
{const _re=realized;realized=function(){const out=_re();autoEvals().forEach(a=>out.push({date:a.date,s:{name:a.sess||'Autoevaluación'},name:a.ex,it:{ser:1,reps:String(a.reps),mode:'vbt',rm:a.target,load:a.load+' kg (autoevaluación)'},load:a.load,pct:a.pct,auto:false,pv:null,ceE:null,ceT:null}));return out.sort((x,y)=>x.date.localeCompare(y.date))}}
{const _mc2=V.microciclo;V.microciclo=()=>{let h=_mc2();
  h=h.replace(/(<button class="btn sm" data-a="blkAdd" data-d="(\d+)" data-v="flexibilidad">\+ Flexibilidad<\/button>)/g,(a,b,d)=>`${b}<button class="btn sm" data-a="blkAdd" data-d="${d}" data-v="autoeval">+ Autoevaluación</button>`);
  return h}}
function aePlanBlock(m,x,bb){const d=m.micro[x.w].days[x.di];const date=dayDate(m,x.w,x.di,d);const b=x.b;
  const rows=(b.items||[]).map((it,ii)=>{const ib=`${bb}.items.${ii}`;const tp=N(it.rm),pr=aeReps(tp);const inf=it.name?rmInfo(it.name,date):null;const kg=inf&&tp?Math.round(inf.rm*tp/100/2.5)*2.5:null;
    return `<tr><td>${nameExtras(`<input class="ti xw" list="exList" data-b="${ib}.name" value="${esc(it.name)}">`,true)}</td>
     <td><span class="ce"><input class="ti" data-b="${ib}.rm" data-t="n" inputmode="decimal" value="${esc(it.rm??'')}" aria-label="RM objetivo">%</span></td>
     <td class="calc">${pr?pr+' rep'+(pr>1?'s':''):(tp!=null?'<span class="small muted">&lt;40 %</span>':'—')}${kg?`<div class="hint">≈ ${r1(kg)} kg (RM ${r1(inf.rm)} kg)</div>`:''}</td>
     <td><button class="btn sm ghost" data-a="itDel" data-p="${ib}" aria-label="Quitar">✕</button></td></tr>`}).join('');
  return `<div class="blk" style="--bc:${CATCOL.autoeval}"><div class="row sp"><span class="blktitle">Bloque ${x.bi+1} · Autoevaluación</span><span class="row"><button class="btn sm" data-a="blkUp" data-d="${x.di}" data-i="${x.bi}" aria-label="Subir bloque">↑</button><button class="btn sm ghost" data-a="blkDel" data-d="${x.di}" data-i="${x.bi}">Quitar bloque</button></span></div>
   <p class="aebox">Indica el ejercicio y el % de RM objetivo; las repeticiones propuestas salen de la tabla (1 = 100 %, 2 = 95 %, 4 = 90 %… −2,5 % por repetición hasta el 40 %). El deportista anotará la carga y las repeticiones que haga y la app calculará su %RM.</p>
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Ejercicio</th><th>RM objetivo</th><th>Repeticiones propuestas</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
   <button class="btn sm" style="margin-top:8px" data-a="itAdd" data-p="${bb}">+ Ejercicio</button></div>`}
{const _mc3=V.microciclo;V.microciclo=()=>{const m=selMeso();const marks=[];
  if(m)Object.entries(m.micro).forEach(([w,c])=>(c.days||[]).forEach((d,di)=>(d.blocks||[]).forEach((b,bi)=>{if(b.cat==='autoeval'){const key='__ae'+marks.length;marks.push({b,w:+w,di,bi,key});b.cat=key;CATS[key]='@@AE'+(marks.length-1)+'@@';CATCOL[key]=CATCOL.autoeval}})));
  let h;try{h=_mc3()}finally{marks.forEach(x=>{x.b.cat='autoeval';delete CATS[x.key];delete CATCOL[x.key]})}
  if(!marks.length)return h;
  h=h.replace(/<option value="__ae\d+"[^>]*>@@AE\d+@@<\/option>/g,'');
  return h.replace(/<div class="blk" style="--bc:[^"]*"><div class="blkhead"><span class="blktitle">Bloque \d+ · @@AE(\d+)@@<\/span>[\s\S]*?data-a="itAdd" data-p="([^"]+)">\+ Ejercicio<\/button><\/div>/g,(a,k,bb)=>aePlanBlock(m,marks[+k],bb))}}
{const _it=A.itAdd;A.itAdd=d=>{_it(d);const b=getP(P,d.p);if(b&&b.cat==='autoeval'){const it=b.items.at(-1);if(it){Object.assign(it,{mode:'vbt',role:'ppal',ser:1,rm:it.rm??null});touch();render()}}}}
{const _va=V.valoraciones;V.valoraciones=()=>{const h=_va();if((P.ui.valTab||'vam')!=='vbt')return h;const ae=autoEvals().reverse();
  const card=`<div class="sec card"><h3>Autoevaluaciones (registradas en Entrenamiento)</h3><p class="small muted" style="margin:2px 0 8px">%RM estimado según las repeticiones realizadas (1 = 100 %, 2 = 95 %, 4 = 90 %… −2,5 % por repetición hasta el 40 %). El RM estimado se usa igual que el de VBT para sugerir cargas en la programación.</p>
   ${ae.length?`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Ejercicio</th><th class="n">Carga</th><th class="n">Reps</th><th class="n">%RM estimado</th><th class="n">RM estimado</th><th>Sesión</th></tr></thead><tbody>${ae.map(a=>`<tr><td>${fmtDY(a.date)}</td><td><b>${esc(a.ex)}</b></td><td class="n">${r1(a.load)} kg</td><td class="n">${a.reps}</td><td class="n calc">${r1(a.pct)} %</td><td class="n calc">${r1(a.rm)} kg</td><td class="small muted">${esc(a.sess||'')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted" style="margin:0">Aún no hay autoevaluaciones. Añade un bloque «Autoevaluación» en el microciclo.</p>'}</div>`;
  const k=h.indexOf('<datalist id="vbtList">');return k<0?h+card:h.slice(0,k)+card+h.slice(k)}}

/* ---------- objetivos fuera del mesociclo: pasados / actuales / futuros ---------- */
const gStat=g=>{const m=P.mesos.find(x=>x.id===g.mesoId);if(!m)return 'fut';const s=mStatus(m);return s==='past'?'past':s==='act'?'act':'fut'};
function goalsSection(){const f=['past','act','fut'].includes(P.ui.goalF)?P.ui.goalF:'act';const L={past:'Pasados',act:'Actuales',fut:'Futuros'};
  const cnt=k=>P.goals.filter(g=>gStat(g)===k).length;
  const ms=mSorted().filter(m=>{const s=mStatus(m);return f==='past'?s==='past':f==='act'?s==='act':s==='fut'});
  const grp=ms.map(m=>{const mi=P.mesos.indexOf(m);const g=P.goals.filter(x=>x.mesoId===m.id).sort((a,b)=>(a.status==='ok')-(b.status==='ok'));const ok=g.filter(x=>x.status==='ok').length;
    return `<div class="sec"><div class="row sp"><h3>${esc(m.name)} <span class="small muted" style="font-weight:500">${fmtD(m.start)} – ${fmtD(addD(mEnd(m),-1))}${g.length?` · ${ok}/${g.length} cumplidos`:''}</span></h3><button class="btn sm pri" data-a="gAdd" data-m="${m.id}">+ Objetivo</button></div>
     <div style="display:grid;gap:10px;margin-top:10px">${g.map(goalCard).join('')||'<div class="empty">Sin objetivos en este mesociclo.</div>'}</div>
     <div class="grid" style="margin-top:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))"><label class="f">Información adicional del mesociclo<textarea class="inp" data-b="mesos.${mi}.infoAdd">${esc(m.infoAdd)}</textarea></label><label class="f">Información posterior (balance)<textarea class="inp" data-b="mesos.${mi}.infoPost">${esc(m.infoPost)}</textarea></label></div></div>`}).join('');
  const un=f==='fut'?P.goals.filter(g=>!P.mesos.some(m=>m.id===g.mesoId)):[];
  return `<div class="sec card" id="goalsSec"><div class="row sp"><h2>Objetivos</h2><div class="chips">${['past','act','fut'].map(k=>`<button class="chip ${f===k?'on':''}" data-a="goalF" data-v="${k}">${L[k]}<small>${cnt(k)}</small></button>`).join('')}</div></div>
   <p class="small muted" style="margin:4px 0 0">Elige pasados, actuales o futuros. En los futuros puedes anotar en cada objetivo qué hace falta para cumplirlo; el mesociclo de cada objetivo se cambia con su desplegable.</p>
   ${grp||(f!=='fut'?`<div class="empty sec">No hay mesociclos ${f==='past'?'pasados':'actuales'}.</div>`:'')}
   ${f==='fut'?`<div class="sec"><div class="row sp"><h3>Sin mesociclo asignado</h3><button class="btn sm" data-a="gAdd" data-m="">+ Objetivo sin mesociclo</button></div><div style="display:grid;gap:10px;margin-top:10px">${un.sort((a,b)=>(a.status==='ok')-(b.status==='ok')).map(goalCard).join('')||'<div class="empty">Ninguno.</div>'}</div></div>`:''}</div>`}
A.goalF=d=>{P.ui.goalF=d.v;touch();render()};
{const _pg=V.programacion;V.programacion=()=>{if(P.ui.progTab==='obj'){P.ui.progTab='dist';P.ui.progView='obj'}const view=P.ui.progView==='obj'?'obj':'meso';
  const chips=`<div class="sec chips"><button class="chip ${view==='meso'?'on':''}" data-a="progView" data-v="meso">Mesociclos</button><button class="chip ${view==='obj'?'on':''}" data-a="progView" data-v="obj">Objetivos<small>${P.goals.filter(g=>g.status!=='ok').length} pendientes</small></button></div>`;
  if(view==='obj')return `<h1>Programación del entrenamiento</h1><p class="lead">Objetivos de cada mesociclo: pasados, actuales y futuros.</p>${chips}${goalsSection()}`;
  let h=_pg();h=h.replace(/<button class="chip[^"]*" data-a="progTab" data-v="obj">Objetivos<\/button>/,'').replace('Cada mesociclo contiene sus objetivos, su distribución de sesiones, sus ejercicios principales y su microciclo.','Cada mesociclo contiene su distribución de sesiones, sus ejercicios principales y su microciclo.');
  const k=h.indexOf('</p>');return k<0?chips+h:h.slice(0,k+4)+chips+h.slice(k+4)}}
A.progView=d=>{P.ui.progView=d.v;touch();render()};
{const _go=A.goPlan;if(_go)A.goPlan=d=>{if(P.ui.progTab==='obj')P.ui.progTab='dist';P.ui.progView='meso';_go(d)}}

/* ---------- distribución de sesiones: evaluación/autoevaluación, descarga en gris, filas opcionales, sin notas ---------- */
const distOn=r=>r.k==='ss'||r.on===true||(r.on===undefined&&P.mesos.some(m=>m.weeks.some(k=>N(k.v?.[r.k])!=null)));
const evT=k=>k.evalT||(k.eval?'eval':'');
V.planificacion=()=>{const m=selMeso();if(!m)return '';const mi=P.mesos.indexOf(m),cw=curWeek(m);const dl=k=>k.deload?' dlc':'';
  const shown=P.distRows.map((r,ri)=>({r,ri})).filter(x=>distOn(x.r)),hid=P.distRows.map((r,ri)=>({r,ri})).filter(x=>!distOn(x.r));
  return `<h1>Distribución de sesiones</h1><p class="lead">Semanas de ${esc(m.name)}: número de sesiones, descargas y evaluaciones.</p>
  <div class="sec card"><div class="scroll"><table class="t"><thead><tr><th>Semana</th>${m.weeks.map((k,i)=>`<th class="c${dl(k)}" style="${i===cw?'color:var(--red)':''}"><b>S${i+1}</b><div class="small">${fmtD(wkDate(m,i))}</div></th>`).join('')}<th class="n">Promedio</th></tr></thead><tbody>
   <tr><td><b>Descarga</b></td>${m.weeks.map((k,i)=>`<td class="c${dl(k)}"><input type="checkbox" style="width:20px;height:20px" data-b="mesos.${mi}.weeks.${i}.deload" data-t="bool" ${k.deload?'checked':''} aria-label="Descarga S${i+1}"></td>`).join('')}<td></td></tr>
   <tr><td><b>Evaluación</b></td>${m.weeks.map((k,i)=>`<td class="c${dl(k)}"><select class="ti" style="min-width:7.5em" data-evt="${mi}.${i}" aria-label="Evaluación S${i+1}"><option value="">—</option><option value="eval" ${evT(k)==='eval'?'selected':''}>Evaluación</option><option value="auto" ${evT(k)==='auto'?'selected':''}>Autoevaluación</option></select></td>`).join('')}<td></td></tr>
   ${shown.map(({r,ri})=>`<tr><td style="white-space:nowrap"><input class="ti" style="min-width:7em;font-weight:600;width:auto" data-b="distRows.${ri}.l" value="${esc(r.l)}">${r.k==='ss'?'':`<button class="btn sm ghost" data-a="distHide" data-i="${ri}" aria-label="Quitar fila ${esc(r.l)}" title="Quitar fila (los datos se conservan)">✕</button>`}</td>${m.weeks.map((k,i)=>`<td class="${dl(k).trim()}"><input class="ti nr" inputmode="decimal" data-b="mesos.${mi}.weeks.${i}.v.${r.k}" data-t="n" value="${esc(k.v[r.k]??'')}"></td>`).join('')}<td class="n calc">${r1(avg(m.weeks.map(k=>k.v[r.k])))}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="row" style="margin-top:10px;align-items:end"><label class="f">Añadir fila<select class="inp" style="width:auto" id="distAddSel">${hid.map(({r,ri})=>`<option value="${ri}">${esc(r.l)}</option>`).join('')}<option value="new">Fila nueva (personalizada)</option></select></label><button class="btn sm" data-a="distShow">+ Añadir</button>
   <span class="small muted">Las semanas se numeran desde 1. Las filas son comunes a todos los mesociclos del perfil; al quitar una, sus datos se conservan. Las semanas de descarga se muestran en gris.</span></div></div>`};
A.distHide=d=>mut(()=>{P.distRows[+d.i].on=false});
A.distShow=()=>{const v=$('#distAddSel')?.value;if(v==null)return;mut(()=>{if(v==='new')P.distRows.push({k:'r'+uid(),l:'Nueva fila',on:true});else P.distRows[+v].on=true})};
A.addDistRow=()=>mut(()=>P.distRows.push({k:'r'+uid(),l:'Nueva fila',on:true}));
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.evt==null||!P)return;const [mi,i]=t.dataset.evt.split('.').map(Number);const k=P.mesos[mi]?.weeks[i];if(!k)return;mut(()=>{k.evalT=t.value;k.eval=!!t.value})});

/* ---------- VBT solo con registro manual: sin importación CSV y sin los datos importados ---------- */
{const _va2=V.valoraciones;V.valoraciones=()=>{let h=_va2();
  h=h.replace(/<label class="btn" style="cursor:pointer"><input type="file" id="vbtCsv"[^>]*>Importar CSV del encoder \(ADR u otro\)<\/label>/,'')
   .replace(' (a mano o con el CSV del encoder)','').replace('Crea el primero o importa un CSV del encoder.','Crea el primero arriba.');
  return h}}
function purgeCsv(){if(ROLE!=='admin')return false;let any=false;Object.values(S.profiles||{}).forEach(p=>{const n=(p.vbt||[]).length;if(!n)return;p.vbt=p.vbt.filter(e=>e.src!=='csv');if(p.vbt.length!==n){touch(p.id);any=true}});return any}
{const _al2=afterLogin;afterLogin=async function(user){await _al2(user);if(purgeCsv()){flush();render()}}}
{const _rf2=A.refresh;A.refresh=async()=>{await _rf2();if(purgeCsv()){flush();render()}}}

/* ---------- objetivos compactos: mesociclo + semana (S1, S2…); los cumplidos abajo y plegados ---------- */
goalCard=function(g){const gi=P.goals.indexOf(g);const m=P.mesos.find(x=>x.id===g.mesoId);const fut=!m||mStatus(m)==='fut';const wk=String(g.week??'').replace(/^S/i,'');
  if(g.status==='ok'&&P.ui.goalOpen!==g.id)return `<div class="goal ok" style="padding:8px 12px"><div class="row" style="gap:8px"><span style="color:var(--ok);font-weight:800" aria-hidden="true">✓</span><span style="flex:1 1 200px">${esc(g.text||'(sin texto)')}</span><span class="small muted">${m?esc(m.name):'Sin mesociclo'}${wk?' · S'+esc(wk):''}</span><button class="btn sm ghost" data-a="goalOpen" data-id="${g.id}">Editar</button></div></div>`;
  const wkOpts=m?m.weeks.map((k,i)=>`<option value="${i+1}" ${wk===String(i+1)?'selected':''}>S${i+1}</option>`).join(''):'';
  const more=(fut?`<label class="f">Qué es necesario cumplir para llevarlo a cabo<textarea class="inp" style="min-height:48px" data-b="goals.${gi}.req">${esc(g.req)}</textarea></label>`:'')+`<label class="f">Información adicional<textarea class="inp" style="min-height:48px" data-b="goals.${gi}.info" placeholder="Cómo fue, qué se observó…">${esc(g.info)}</textarea></label>`;
  return `<div class="goal ${g.status}" style="padding:8px 12px;gap:6px"><div class="row" style="gap:8px">
   <input class="inp" style="flex:1 1 220px;min-height:36px;font-weight:600" data-b="goals.${gi}.text" value="${esc(g.text)}" placeholder="Objetivo">
   <select class="inp" style="width:auto;min-height:36px" data-b="goals.${gi}.mesoId" aria-label="Mesociclo"><option value="">Sin mesociclo</option>${mSorted().map(x=>`<option value="${x.id}" ${x.id===g.mesoId?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
   <select class="inp" style="width:auto;min-height:36px" data-b="goals.${gi}.week" aria-label="Semana" ${m?'':'disabled'}><option value="">Semana</option>${wkOpts}</select>
   <div class="seg"><button class="pend ${g.status==='pend'?'on':''}" data-a="gSt" data-i="${gi}" data-v="pend">Pendiente</button><button class="ok ${g.status==='ok'?'on':''}" data-a="gSt" data-i="${gi}" data-v="ok">Cumplido</button><button class="no ${g.status==='no'?'on':''}" data-a="gSt" data-i="${gi}" data-v="no">No cumplido</button></div>
   ${g.status==='ok'?'<button class="btn sm" data-a="goalOpen" data-id="">Plegar</button>':''}<button class="btn sm ghost" data-a="gDel" data-i="${gi}" aria-label="Eliminar objetivo">✕</button></div>
   <details ${g.req||g.info?'':''}><summary class="small muted" style="cursor:pointer">Detalles${g.req||g.info?' ·  con notas':''}</summary><div style="display:grid;gap:8px;margin-top:6px">${more}</div></details></div>`};
A.goalOpen=d=>{P.ui.goalOpen=d.id||'';touch();render()};
{const _gs=A.gSt;A.gSt=d=>{if(d.v==='ok')P.ui.goalOpen='';_gs(d)}}

/* ---------- entrenamiento: sesión libre u otra del microciclo (aunque sea de otro día) ---------- */
function sessionPicker(){const date=P.ui.logDate||fd(today());const wk0=fd(monday(pd(date)));
  const opts=allPlanDays().filter(x=>fd(monday(pd(x.date)))===wk0).sort((a,b)=>a.date.localeCompare(b.date));
  modal('Registrar sesión',`<p class="small muted" style="margin:0">Para el ${esc(fmtDY(date))}.</p>
   <label class="row" style="gap:8px;font-weight:600"><input type="radio" name="spK" value="free" checked> Sesión libre</label>
   <label class="f" style="margin-left:26px">Nombre<input class="inp" id="spN" value="Sesión libre"></label>
   <label class="row" style="gap:8px;font-weight:600"><input type="radio" name="spK" value="plan" ${opts.length?'':'disabled'}> Otra sesión del microciclo</label>
   <label class="f" style="margin-left:26px">Sesión de esta semana<select class="inp" id="spP" ${opts.length?'':'disabled'}>${opts.map((x,i)=>{const lg=logOf(x.d.id);return `<option value="${i}">${esc(WD[pd(x.date).getDay()])} ${esc(fmtD(x.date))} · ${esc(x.d.name)}${lg?(lg.s.status==='skipped'?' (marcada no realizada)':' (ya registrada)'):''}</option>`}).join('')||'<option>No hay sesiones programadas esta semana</option>'}</select></label>
   <p class="small muted" style="margin:0 0 0 26px">Si la sesión era de otro día y aún no está registrada, se registra como hecha hoy (cambiada de día). Si ya estaba registrada, se añade una copia como sesión no planificada.</p>`,
   [{l:'Cancelar'},{l:'Registrar',pri:true,f:r=>{const kind=r.querySelector('input[name="spK"]:checked')?.value||'free';
     if(kind==='plan'&&opts.length){const pl=opts[+r.querySelector('#spP').value];if(!pl)return false;const lg=logOf(pl.d.id);
       mut(()=>{if(!lg)addLog(date,sessFromPlan(pl,'done'));else addLog(date,{id:uid(),planRef:null,status:'extra',name:pl.d.name,type:pl.d.type,blocks:logBlocks(pl),rpe:null,dur:null,note:''})});return}
     const nm=r.querySelector('#spN').value.trim()||'Sesión libre';
     mut(()=>addLog(date,{id:uid(),planRef:null,status:'extra',name:nm,type:'fuerza',blocks:[{id:uid(),cat:'fuerza',org:'vertical',name:'',rIn:'',rOut:'',items:[],endu:[]}],rpe:null,dur:null,note:''}))}}]);
  const box=$('#modalRoot');box.querySelector('#spP')?.addEventListener('change',()=>{const x=box.querySelector('input[value="plan"]');if(x&&!x.disabled)x.checked=true});box.querySelector('#spN')?.addEventListener('input',()=>{box.querySelector('input[value="free"]').checked=true})}
A.logExtra=()=>wellGate(P.ui.logDate||fd(today()),sessionPicker);
{const _en=V.entrenamiento;V.entrenamiento=()=>_en().replace('>+ Sesión no planificada</button>','>+ Registrar sesión (libre o del microciclo)</button>')}
