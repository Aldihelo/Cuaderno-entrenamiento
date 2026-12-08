"use strict";
/* ============ instrucciones 8-dic: autoevaluación, objetivos fuera del mesociclo, distribución de sesiones ============ */
document.head.insertAdjacentHTML('beforeend',`<style>.t td.dlc,.t th.dlc{background:light-dark(#efefef,#262829)!important}.aebox{font-size:13px;color:var(--mut);margin:6px 0 0;flex-basis:100%}</style>`);

/* ---------- autoevaluación (repeticiones realizadas → %RM estimado) ---------- */
CATS.autoeval='Autoevaluación';CATCOL.autoeval='#c2410c';
/* 1 rep = 100 %; desde 2 reps, −2,5 % por repetición (2 = 95 %, 4 = 90 %, … 18 = 55 %, 24 = 40 %) */
function aePct(reps){const r=Math.round(N(reps));if(!r||r<1)return null;if(r===1)return 100;const v=95-(r-2)*2.5;return v>=40?v:null}
const AE_TABLE=[1,2,4,6,8,10,12,14,16,18,20,22,24].map(r=>`${r} rep${r>1?'s':''} → ${aePct(r)} %`).join(' · ');
const AE_HOW='Calienta y haz 2–3 series de aproximación. Con una carga que estimes cercana al % de RM objetivo, haz el máximo de repeticiones posibles con buena técnica (para cuando se rompa la técnica o la velocidad caiga mucho). Anota la carga y las repeticiones realizadas: la app estima el %RM de esa carga y tu RM.';
function autoEvals(){const out=[];Object.entries(P.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach(s=>{if(s.status==='skipped')return;(s.blocks||[]).forEach(b=>{if(b.cat!=='autoeval')return;(b.items||[]).forEach(it=>{const load=N(it.dLoad),pct=aePct(it.dReps);if(!it.done||!it.name||!load||!pct)return;out.push({date,ex:it.name,load,reps:Math.round(N(it.dReps)),pct,rm:load/(pct/100),sess:s.name})})})}));return out.sort((a,b)=>a.date.localeCompare(b.date))}
{const _rs=rmSeries;rmSeries=function(name){const s=_rs(name);const by={};s.forEach(e=>{by[e.date]=e});
  autoEvals().filter(a=>nk(a.ex)===nk(name)).forEach(a=>{const cur=by[a.date];if(!cur||cur.src==='vel'||(cur.src==='auto'&&a.rm>cur.rm))by[a.date]={date:a.date,rm:a.rm,src:'auto'}});
  return Object.values(by).sort((a,b)=>a.date.localeCompare(b.date))}}
{const _lb=logBlocks;logBlocks=function(pl){const b=_lb(pl);b.forEach(bl=>{if(bl.cat==='autoeval')(bl.items||[]).forEach(it=>{it.dReps='';it.dLoad=null;it.dRm=null;it.dPv=null})});return b}}
{const _sc2=sessCard;sessCard=function(date,si,s){const ae=[];(s.blocks||[]).forEach((bl,bi)=>{if(bl.cat==='autoeval'){ae.push(bi);bl.cat='__ae'+bi;CATS['__ae'+bi]='@@AE'+bi+'@@'}});
  if(!ae.length)return _sc2(date,si,s);let h;try{h=_sc2(date,si,s)}finally{ae.forEach(bi=>{s.blocks[bi].cat='autoeval';delete CATS['__ae'+bi]})}
  return h.replace(/<div class="blk" style="--bc:[^"]*"><div class="blktitle">Bloque \d+ · @@AE(\d+)@@<\/div>[\s\S]*?data-a="itAddLog" data-p="([^"]+)">\+ Ejercicio no planificado<\/button><\/div>/g,(a,bi,bb)=>aeLogBlock(bb,s.blocks[+bi],+bi,date))}}
function aeLogBlock(bb,bl,bi,date){const prev=fd(addD(pd(date),-1));
  const rows=(bl.items||[]).map((it,ii)=>{const ib=`${bb}.items.${ii}`;const tp=N(it.rm);const inf=it.name?rmInfo(it.name,prev):null;const sg=inf&&tp?Math.round(inf.rm*tp/100/2.5)*2.5:null;
    const load=N(it.dLoad),pct=aePct(it.dReps),rm=load&&pct?load/(pct/100):null;const over=N(it.dReps)>24;
    return `<tr class="${it.done?'':'undone'}"><td class="c"><input type="checkbox" class="ck" data-b="${ib}.done" data-t="bool" ${it.done?'checked':''} aria-label="Hecho"></td>
     <td><input class="ti w" list="exList" data-b="${ib}.name" value="${esc(it.name)}"></td>
     <td class="small"><b>${tp!=null?tp+' % RM':'—'}</b> · ${it.reps?esc(it.reps)+' reps':'máx. reps'}${sg?`<div class="hint">≈ ${r1(sg)} kg (RM ${r1(inf.rm)} kg)</div>`:''}</td>
     <td><input class="ti nr" style="min-width:4.5em" inputmode="decimal" data-b="${ib}.dLoad" data-t="n" value="${esc(it.dLoad??'')}" placeholder="${sg?esc(r1(sg)):'kg'}"></td>
     <td><input class="ti nr" style="min-width:4em" inputmode="numeric" data-b="${ib}.dReps" value="${esc(it.dReps??'')}" placeholder="reps"></td>
     <td class="n calc">${pct!=null?r1(pct)+' %':over?'<span class="small">&lt;40 %</span>':'—'}</td><td class="n calc">${rm?r1(rm)+' kg':'—'}</td>
     <td><button class="btn sm ghost" data-a="itDel" data-p="${ib}" aria-label="Quitar">✕</button></td></tr>`}).join('');
  return `<div class="blk" style="--bc:${CATCOL.autoeval}"><div class="blktitle">Bloque ${bi+1} · Autoevaluación</div><p class="aebox">${esc(AE_HOW)}</p>
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th class="c">Hecho</th><th>Ejercicio</th><th>Objetivo</th><th class="n">Carga kg</th><th class="n">Reps realizadas</th><th class="n">%RM estimado</th><th class="n">RM estimado</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
   <details class="small muted" style="margin-top:6px"><summary style="cursor:pointer">Tabla repeticiones → %RM</summary><p style="margin:4px 0 0">${AE_TABLE}. Las repeticiones impares se interpolan; más de 24 repeticiones queda por debajo del 40 % y no se estima.</p></details></div>`}
{const _mc2=V.microciclo;V.microciclo=()=>{let h=_mc2();
  h=h.replace(/(<button class="btn sm" data-a="blkAdd" data-d="(\d+)" data-v="flexibilidad">\+ Flexibilidad<\/button>)/g,(a,b,d)=>`${b}<button class="btn sm" data-a="blkAdd" data-d="${d}" data-v="autoeval">+ Autoevaluación</button>`);
  h=h.replace(/(<span class="blktitle">Bloque \d+ · Autoevaluación<\/span>)/g,`$1<span class="aebox">${esc(AE_HOW)} En «Intensidad» pon el % de RM objetivo y en «Reps» el nº de repeticiones orientativo.</span>`);
  return h}}
{const _it=A.itAdd;A.itAdd=d=>{_it(d);const b=getP(P,d.p);if(b&&b.cat==='autoeval'){const it=b.items.at(-1);if(it){Object.assign(it,{mode:'vbt',role:'ppal',ser:1});touch();render()}}}}
{const _va=V.valoraciones;V.valoraciones=()=>{const h=_va();if((P.ui.valTab||'vam')!=='vbt')return h;const ae=autoEvals().reverse();
  const card=`<div class="sec card"><h3>Autoevaluaciones (registradas en Entrenamiento)</h3><p class="small muted" style="margin:2px 0 8px">%RM estimado según las repeticiones realizadas (1 = 100 %, 2 = 95 %, 4 = 90 %… −2,5 % por repetición hasta el 40 %). El RM estimado se usa igual que el de VBT para sugerir cargas en la programación.</p>
   ${ae.length?`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Ejercicio</th><th class="n">Carga</th><th class="n">Reps</th><th class="n">%RM estimado</th><th class="n">RM estimado</th><th>Sesión</th></tr></thead><tbody>${ae.map(a=>`<tr><td>${fmtDY(a.date)}</td><td><b>${esc(a.ex)}</b></td><td class="n">${r1(a.load)} kg</td><td class="n">${a.reps}</td><td class="n calc">${r1(a.pct)} %</td><td class="n calc">${r1(a.rm)} kg</td><td class="small muted">${esc(a.sess||'')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted" style="margin:0">Aún no hay autoevaluaciones. Añade un bloque «Autoevaluación» en el microciclo.</p>'}</div>`;
  const k=h.indexOf('<datalist id="vbtList">');return k<0?h+card:h.slice(0,k)+card+h.slice(k)}}

/* ---------- objetivos fuera del mesociclo: pasados / actuales / futuros ---------- */
const gStat=g=>{const m=P.mesos.find(x=>x.id===g.mesoId);if(!m)return 'fut';const s=mStatus(m);return s==='past'?'past':s==='act'?'act':'fut'};
function goalsSection(){const f=['past','act','fut'].includes(P.ui.goalF)?P.ui.goalF:'act';const L={past:'Pasados',act:'Actuales',fut:'Futuros'};
  const cnt=k=>P.goals.filter(g=>gStat(g)===k).length;
  const ms=mSorted().filter(m=>{const s=mStatus(m);return f==='past'?s==='past':f==='act'?s==='act':s==='fut'});
  const grp=ms.map(m=>{const mi=P.mesos.indexOf(m);const g=P.goals.filter(x=>x.mesoId===m.id);const ok=g.filter(x=>x.status==='ok').length;
    return `<div class="sec"><div class="row sp"><h3>${esc(m.name)} <span class="small muted" style="font-weight:500">${fmtD(m.start)} – ${fmtD(addD(mEnd(m),-1))}${g.length?` · ${ok}/${g.length} cumplidos`:''}</span></h3><button class="btn sm pri" data-a="gAdd" data-m="${m.id}">+ Objetivo</button></div>
     <div style="display:grid;gap:10px;margin-top:10px">${g.map(goalCard).join('')||'<div class="empty">Sin objetivos en este mesociclo.</div>'}</div>
     <div class="grid" style="margin-top:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))"><label class="f">Información adicional del mesociclo<textarea class="inp" data-b="mesos.${mi}.infoAdd">${esc(m.infoAdd)}</textarea></label><label class="f">Información posterior (balance)<textarea class="inp" data-b="mesos.${mi}.infoPost">${esc(m.infoPost)}</textarea></label></div></div>`}).join('');
  const un=f==='fut'?P.goals.filter(g=>!P.mesos.some(m=>m.id===g.mesoId)):[];
  return `<div class="sec card" id="goalsSec"><div class="row sp"><h2>Objetivos</h2><div class="chips">${['past','act','fut'].map(k=>`<button class="chip ${f===k?'on':''}" data-a="goalF" data-v="${k}">${L[k]}<small>${cnt(k)}</small></button>`).join('')}</div></div>
   <p class="small muted" style="margin:4px 0 0">Elige pasados, actuales o futuros. En los futuros puedes anotar en cada objetivo qué hace falta para cumplirlo; el mesociclo de cada objetivo se cambia con su desplegable.</p>
   ${grp||(f!=='fut'?`<div class="empty sec">No hay mesociclos ${f==='past'?'pasados':'actuales'}.</div>`:'')}
   ${f==='fut'?`<div class="sec"><div class="row sp"><h3>Sin mesociclo asignado</h3><button class="btn sm" data-a="gAdd" data-m="">+ Objetivo sin mesociclo</button></div><div style="display:grid;gap:10px;margin-top:10px">${un.map(goalCard).join('')||'<div class="empty">Ninguno.</div>'}</div></div>`:''}</div>`}
A.goalF=d=>{P.ui.goalF=d.v;touch();render()};
{const _pg=V.programacion;V.programacion=()=>{if(P.ui.progTab==='obj')P.ui.progTab='dist';let h=_pg();
  h=h.replace(/<button class="chip[^"]*" data-a="progTab" data-v="obj">Objetivos<\/button>/,'').replace('Cada mesociclo contiene sus objetivos, su distribución de sesiones, sus ejercicios principales y su microciclo.','Cada mesociclo contiene su distribución de sesiones, sus ejercicios principales y su microciclo. Los objetivos están en su propio apartado, más abajo.');
  return h+goalsSection()}}
{const _go=A.goPlan;if(_go)A.goPlan=d=>{if(P.ui.progTab==='obj')P.ui.progTab='dist';_go(d)}}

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
