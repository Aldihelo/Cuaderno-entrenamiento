"use strict";
V.resistencia=()=>{
  let ft=P.ui.resF||'all';if(!['all','carrera','hiit'].includes(ft))ft='all';const {rows,wk}=resRows(ft);const t=today();
  const from=P.ui.resFrom||'',to=P.ui.resTo||'';const inR=d=>(!from||d>=from)&&(!to||d<=to);const rowsR=rows.filter(o=>inR(o.r.date));const kmR=rowsR.reduce((a,o)=>a+(N(o.r.dist)||0),0);
  const last=rows.filter(o=>pd(o.r.date)<=t).at(-1);
  const tk=fd(monday(t)),pk=fd(addD(monday(t),-7));const kmW=wk[tk]||0,kmP=wk[pk]||0;
  const ch=P.ui.resChart||'vel';
  const lastD=rowsR.at(-1)?.r.date;const endD=to?pd(to):(!from&&lastD&&dd(pd(lastD),t)>28?pd(lastD):t);
  const byDay={};rows.forEach(o=>{byDay[o.r.date]=(byDay[o.r.date]||0)+(N(o.r.dist)||0)});
  const withTrk=[...rowsR].reverse().filter(o=>o.r.trk);
  let sub='',extra='';
  if(ch==='vel'){sub='Velocidad (7–17 km/h, izquierda) y FC media (derecha) de cada sesión';
    AFTER.push(()=>lineChart($('#resChart'),[{name:'Velocidad',unit:' km/h',pts:rowsR.filter(o=>o.speed).map(o=>[+pd(o.r.date),o.speed])},{name:'FC media',unit:' ppm',r:true,color:'var(--red)',pts:rowsR.filter(o=>N(o.r.hr)).map(o=>[+pd(o.r.date),N(o.r.hr)])}],{fix:[7,17]}));
    extra='<div class="legend"><span><i style="background:var(--blue)"></i>Velocidad (km/h)</span><span><i style="background:var(--red)"></i>FC media (ppm)</span></div>'}
  if(ch==='ef'){sub='Eficiencia aeróbica = velocidad (m/min) ÷ FC media. Si sube con el tiempo, corres más rápido con el mismo pulso';
    AFTER.push(()=>lineChart($('#resChart'),[{name:'Eficiencia',unit:' m/min/ppm',pts:rowsR.filter(o=>o.speed&&N(o.r.hr)).map(o=>[+pd(o.r.date),o.speed*1000/60/N(o.r.hr)])}]))}
  if(ch==='day'){const items=[];const nD=from?Math.max(0,Math.min(400,dd(pd(from),endD))):55;for(let i=nD;i>=0;i--){const d=addD(endD,-i),k=fd(d);items.push({label:fmtD(d),v:byDay[k]||0,hl:k===fd(t),top:byDay[k]?r1(byDay[k]):'',title:`${WD[d.getDay()]} ${fmtD(d)}: ${r1(byDay[k]||0)} km`})}
    sub=from?`Km por día · del ${fmtDY(from)} al ${fmtDY(fd(endD))}`:`Km por día · 8 semanas hasta el ${fmtDY(fd(endD))}`;AFTER.push(()=>barChart($('#resChart'),items))}
  if(ch==='week'){const items=[];const e=monday(endD);const nW=from?Math.max(0,Math.min(104,Math.floor(dd(monday(pd(from)),e)/7))):19;for(let i=nW;i>=0;i--){const k=fd(addD(e,-7*i));const v=wk[k]||0,p=wk[fd(addD(pd(k),-7))]||0;items.push({label:fmtD(k),v,hl:k===tk,top:v?r1(v):'',title:`Semana del ${fmtD(k)}: ${r1(v)} km${p?` (${v>=p?'+':''}${r1((v-p)/p*100)} %)`:''}`})}
    sub=from?`Km por semana (lunes a domingo) · del ${fmtDY(fd(monday(pd(from))))} a la semana del ${fmtDY(fd(e))}`:`Km por semana (lunes a domingo) · 20 semanas hasta la del ${fmtDY(fd(e))}`;AFTER.push(()=>barChart($('#resChart'),items))}
  if(ch==='cmp'){
    let sel=(P.ui.cmpSel||[]).filter(id=>withTrk.some(o=>o.r.trk===id));if(!sel.length)sel=withTrk.slice(0,2).map(o=>o.r.trk);
    const miss=sel.filter(id=>!TR[id]&&!TRL[id]);miss.forEach(id=>{TRL[id]=1;loadTrack(id).then(()=>{if(TAB==='evolucion'||TAB==='rendimiento')render()})});
    const m=P.ui.cmpM||'sp',xm=P.ui.cmpX||'t';
    const ser=sel.map(id=>{const o=withTrk.find(x=>x.r.trk===id);const pts=TR[id]||[];const s=trSeries(pts);return {name:fmtD(o.r.date)+' · '+(o.r.type==='hiit'?'HIIT':'Carrera'),unit:m==='sp'?' km/h':' ppm',pts:(m==='sp'?s.sp:s.hr).map(p=>[xm==='t'?p[0]:p[2],p[1]])}});
    AFTER.push(()=>lineChart($('#resChart'),ser,{fix:m==='sp'?[7,17]:null,xfmt:xm==='t'?(v=>mmss(v)):(v=>r1(v)+' km')}));
    sub='Superpone las actividades importadas de Garmin';
    extra=`<div class="row" style="margin-top:8px"><div class="seg">${[['sp','Velocidad'],['hr','FC']].map(([k,l])=>`<button class="pend ${m===k?'on':''}" data-a="cmpM" data-v="${k}">${l}</button>`).join('')}</div><div class="seg">${[['t','Por tiempo'],['d','Por distancia']].map(([k,l])=>`<button class="pend ${xm===k?'on':''}" data-a="cmpX" data-v="${k}">${l}</button>`).join('')}</div></div>
     <div class="chips" style="margin-top:8px">${withTrk.map(o=>`<button class="chip ${sel.includes(o.r.trk)?'on':''}" data-a="cmpPick" data-v="${o.r.trk}">${esc(fmtDY(o.r.date))}<small>${o.r.type==='hiit'?'HIIT':'Carrera'} · ${r1(N(o.r.dist))} km</small></button>`).join('')||'<span class="small muted">Aún no hay actividades con archivo de Garmin. Impórtalas desde la tarea de resistencia en Entrenamiento.</span>'}</div>
     <div class="legend">${ser.map((x,i)=>`<span><i style="background:${COLORS[i%COLORS.length]}"></i>${esc(x.name)}</span>`).join('')}</div>
     ${sel.length?`<div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Sesión</th><th class="n">Distancia</th><th class="n">Tiempo</th><th class="n">Vel. media</th><th class="n">FC media</th><th class="n">Eficiencia</th><th class="n">Desacople FC</th></tr></thead><tbody>${sel.map(id=>{const o=withTrk.find(x=>x.r.trk===id);const st=trStats(TR[id]||[]);return `<tr><td>${esc(fmtDY(o.r.date))} · ${esc(o.r.name||'')}</td><td class="n">${st?r2(st.dist)+' km':'—'}</td><td class="n">${st?mmss(st.min):'—'}</td><td class="n">${st?r1(st.sp)+' km/h':'—'}</td><td class="n">${st&&st.hr?Math.round(st.hr):'—'}</td><td class="n">${st&&st.ef?r2(st.ef):'—'}</td><td class="n calc" style="color:${st&&st.dec!=null?(st.dec>5?'var(--bad)':'var(--ok)'):''}">${st&&st.dec!=null?r1(st.dec)+' %':'—'}</td></tr>`}).join('')}</tbody></table></div><p class="small muted">Eficiencia = velocidad (m/min) ÷ FC. Desacople = cuánto cae la eficiencia de la 2.ª mitad respecto a la 1.ª; por debajo del 5 % suele indicar buena base aeróbica en rodajes continuos.</p>`:''}`}
  const all=[...rowsR].reverse(),pgN=[5,10,20].includes(+P.ui.resN)?+P.ui.resN:5,pgs=Math.max(1,Math.ceil(all.length/pgN)),pg=Math.min(Math.max(0,P.ui.resPg||0),pgs-1),off=pg*pgN,list=all.slice(off,off+pgN);
  const pager=`<div class="sec row sp" style="align-items:center"><h2 style="margin:0">Histórico</h2><span class="row" style="align-items:center"><label class="row small" style="gap:6px;font-weight:600">Mostrar<select class="inp" style="width:auto" data-u="resN">${[5,10,20].map(v=>`<option value="${v}" ${v===pgN?'selected':''}>${v}</option>`).join('')}</select>sesiones</label>${pgs>1?`<button class="btn sm" data-a="resPg" data-v="${pg-1}" ${pg?'':'disabled'} aria-label="Más recientes">◀</button><span class="small">Página ${pg+1} de ${pgs} · ${off+1}–${off+list.length} de ${all.length}</span><button class="btn sm" data-a="resPg" data-v="${pg+1}" ${pg<pgs-1?'':'disabled'} aria-label="Más antiguas">▶</button>`:`<span class="small muted">${all.length} en total</span>`}</span></div>`;
  const FL=[['all','Todas'],['carrera','Carrera'],['hiit','HIIT']];const n={};FL.forEach(([k])=>n[k]=resRows(k).rows.filter(o=>inR(o.r.date)).length);
  const RG=[[28,'4 semanas'],[91,'3 meses'],[182,'6 meses'],[365,'1 año'],[0,'Todo']];
  return `<h1>Resistencia</h1><p class="lead">Se alimenta de las tareas de resistencia registradas en Entrenamiento (y del histórico del Excel). Ritmo, días entre sesiones, km semanales e incremento se calculan solos.</p>${resAlert()}
  <div class="sec row sp"><div class="chips">${FL.map(([k,l])=>`<button class="chip ${ft===k?'on':''}" data-a="resF" data-v="${k}">${l}<small>${n[k]}</small></button>`).join('')}</div>
   <span class="row"><span class="small muted">Registrar hoy:</span>${Object.entries(MODELS).map(([k,l])=>`<button class="btn sm" data-a="newEndu" data-v="${k}">+ ${l}</button>`).join('')}<label class="btn" style="cursor:pointer"><input type="file" id="trFile" accept=".tcx,.gpx" multiple style="position:absolute;opacity:0;width:1px;height:1px">Importar Garmin</label></span></div>
  <div class="sec card row" style="align-items:end"><b style="align-self:center">Periodo</b><label class="f">Desde<input class="inp" type="date" style="width:auto" data-u="resFrom" value="${esc(from)}"></label><label class="f">Hasta<input class="inp" type="date" style="width:auto" data-u="resTo" value="${esc(to)}"></label><div class="seg">${RG.map(([d,l])=>`<button class="pend ${(d?from===fd(addD(t,-d))&&!to:!from&&!to)?'on':''}" data-a="resRange" data-v="${d}">${l}</button>`).join('')}</div><span class="small muted" style="align-self:center">${rowsR.length} sesiones · ${r1(kmR)} km en el periodo. Afecta a las gráficas y al histórico.</span></div>
  <div class="sec grid">
   <div class="tile"><b>${last?dd(pd(last.r.date),t)+' días':'—'}</b><span>desde la última sesión${ft!=='all'?' · '+(FL.find(x=>x[0]===ft)||[])[1]:''}${last?' ('+fmtD(last.r.date)+')':''}</span></div>
   <div class="tile"><b>${r1(kmW)} km</b><span>acumulados esta semana</span></div>
   <div class="tile"><b>${kmP?(kmW>=kmP?'+':'')+r1((kmW-kmP)/kmP*100)+' %':'—'}</b><span>vs semana anterior (${r1(kmP)} km)</span></div>
   <div class="tile"><b>${rowsR.length}</b><span>sesiones · ${r1(kmR)} km ${from||to?'en el periodo':'en total'}</span></div>
  </div>
  <div class="sec card"><div class="row sp"><div class="seg">${[['vel','Velocidad y FC'],['ef','Eficiencia'],['day','Km por día'],['week','Km por semana'],['cmp','Comparar sesiones']].map(([k,l])=>`<button class="pend ${ch===k?'on':''}" data-a="resChart" data-v="${k}">${l}</button>`).join('')}</div></div>
   <p class="small muted" style="margin:6px 0 0">${esc(sub)}</p><div class="fig" style="min-height:320px;margin-top:6px"><svg id="resChart"></svg></div>${extra}</div>
  ${pager}<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>#</th><th>Fecha</th><th>Tipo</th><th>Sesión</th><th class="n">Distancia km</th><th class="n">Velocidad km/h</th><th class="n">Ritmo min/km</th><th class="n">FC media</th><th class="n">Tiempo</th><th class="n">Días desde anterior</th><th class="n">Km semana</th><th class="n">% vs sem. ant.</th><th>Notas</th><th></th></tr></thead><tbody>
  ${list.map((o,j)=>{const r=o.r;const leg=r.src==='leg';const b=leg?`res.${r.i}`:'';
    const cell=(k,v,fmt)=>leg?`<td><input class="ti nr" inputmode="decimal" data-b="${b}.${k}" data-t="${k==='time'?'min':'n'}" value="${esc(k==='time'?(o.timeAuto?'':mmss(o.time)):(v??''))}" placeholder="${k==='time'&&o.timeAuto?esc(mmss(o.time)):''}"></td>`:`<td class="n">${fmt}</td>`;
    const det=r.e?[r.e.model!=='hiit'?methLabel(r.e.mk):'',r.e.obj?objLabel(r.e.obj):'',r.est?'según plan':''].filter(Boolean).join(' · '):'';
    return `<tr class="${r.est?'est':''}"><td class="muted">${rowsR.length-off-j}</td><td style="white-space:nowrap">${leg?`<input class="ti" type="date" data-b="${b}.date" value="${esc(r.date)}">`:esc(fmtDY(r.date))}</td>
     <td>${leg?`<select class="ti" style="min-width:6.5em" data-b="${b}.type"><option value="carrera" ${r.type==='carrera'?'selected':''}>Carrera</option><option value="hiit" ${r.type==='hiit'?'selected':''}>HIIT</option></select>`:`<span class="tag ${r.type==='hiit'?'st-swapped':'st-done'}">${r.model?MODELS[r.model]:(r.type==='hiit'?'HIIT':'Carrera')}</span>`}</td>
     <td class="small">${leg?'<span class="muted">Histórico</span>'+(r.mode?' · '+esc(r.mode):''):esc(r.name||'')}${det?`<div class="muted">${esc(det)}</div>`:''}</td>
     ${cell('dist',r.dist,r.dist==null?'—':r2(r.dist))}${cell('speed',r.speed0,o.speed?r2(o.speed):'—')}<td class="n calc">${mmss(o.pace)}</td>${cell('hr',r.hr,r.hr==null?'—':Math.round(r.hr)+(r.hrMax?` <span class="small muted">/ ${r.hrMax}</span>`:''))}${cell('time',null,mmss(o.time))}
     <td class="n calc">${o.gap??'—'}</td><td class="n calc">${o.acc?r1(o.acc):'—'}${o.acc&&o.acc!==o.wkTot?`<span class="muted small"> / ${r1(o.wkTot)}</span>`:''}</td><td class="n calc" style="color:${o.inc==null?'':o.inc>10?'var(--bad)':o.inc<0?'var(--blue)':'var(--ok)'}">${o.inc==null?'—':(o.inc>=0?'+':'')+r1(o.inc)+' %'}</td>
     <td>${leg?`<input class="ti xw" data-b="${b}.notes" value="${esc(r.notes)}">`:`<span class="small">${esc(r.notes)}</span>`}</td>
     <td style="white-space:nowrap">${r.trk?`<button class="btn sm" data-a="trOpen" data-id="${r.trk}">Gráfica</button>`:''}${leg?`<button class="btn sm ghost" data-a="resDel" data-i="${r.i}" aria-label="Eliminar">✕</button>`:`<button class="btn sm ghost" data-a="calDay" data-v="${r.date}">Editar</button>`}</td></tr>`}).join('')||`<tr><td colspan="14" class="muted" style="padding:16px">Sin sesiones${ft!=='all'?' de este tipo':''}${from||to?' en este periodo':''}. Regístralas en Entrenamiento.</td></tr>`}
  </tbody></table></div>
  <p class="small muted">Las filas de Entrenamiento se editan en su día (botón «Editar»); las del histórico del Excel se editan aquí. Km semana: acumulado hasta esa sesión / total de la semana. En rojo, incrementos superiores al 10 %.</p>`;
};

XA.resPg=d=>{P.ui.resPg=Math.max(0,+d.v||0);touch();render()};
XA.resRange=d=>{P.ui.resPg=0;const n=+d.v;P.ui.resFrom=n?fd(addD(today(),-n)):'';P.ui.resTo='';touch();render()};
/* ---------- entrenamiento (registro diario) ---------- */
const numLoad=x=>{if(x==null||x==='')return null;const v=parseFloat(String(x).replace(',','.'));return isNaN(v)?null:v};
const STATUS={done:'Realizada',swapped:'Cambiada por otra',skipped:'No realizada',extra:'No planificada'};
function allPlanDays(){const out=[];mSorted().forEach(m=>Object.entries(m.micro).forEach(([w,c])=>{if(+w>=m.weeks.length)return;(c.days||[]).forEach((d,di)=>out.push({m,w:+w,di,d,date:dayDate(m,+w,di,d)}))}));return out}
const planDaysOn=date=>allPlanDays().filter(x=>x.date===date);
const findPlanById=id=>allPlanDays().find(x=>x.d.id===id)||null;
function findPlan(ref){if(!ref)return null;const m=P.mesos.find(x=>x.id===ref.mesoId);const c=m&&m.micro[ref.w];const di=(c?.days||[]).findIndex(d=>d.id===ref.dayId);if(di<0)return findPlanById(ref.dayId);return {m,w:+ref.w,di,d:c.days[di],date:dayDate(m,+ref.w,di,c.days[di])}}
function logOf(dayId){for(const [date,L] of Object.entries(P.log||{}))for(const s of L.sessions||[])if(s.planRef&&s.planRef.dayId===dayId)return {date,s};return null}
function findSess(sid){for(const [date,L] of Object.entries(P.log||{})){const i=(L.sessions||[]).findIndex(s=>s.id===sid);if(i>=0)return {date,i,s:L.sessions[i]}}return null}
function addLog(date,s){P.log[date]=P.log[date]||{sessions:[]};P.log[date].sessions.push(s)}
function logBlocks(pl){const b=cloneFresh(pl.d.blocks);b.forEach(bl=>{(bl.items||[]).forEach(it=>{['dLoad','dRm','dPv','dCeE','dCeT','note'].forEach(k=>delete it[k]);it.done=true;it.dSer=N(it.ser);it.dReps=it.reps;it.dLoad=numLoad(it.load);if(it.mode==='vbt'){it.dRm=N(it.rm);it.dPv=N(it.pv)}if(it.mode==='ce'){it.dCeE=N(it.ceE);it.dCeT=N(it.ceT)}});(bl.endu||[]).forEach(e=>{ensureModel(e);e.done=true;['rReps','rSets','rDist','rSpeed','rHr','rHrMax','rTime'].forEach(k=>delete e[k]);e.trk=null;delete e.tot;e.real=realFrom(e)})});return b}
function sessFromPlan(pl,status){return {id:uid(),planRef:{mesoId:pl.m.id,w:pl.w,dayId:pl.d.id},status,name:pl.d.name,type:pl.d.type,blocks:status==='skipped'?[]:logBlocks(pl),rpe:null,dur:null,note:''}}
const itemsOf=d=>(d.blocks||[]).flatMap(b=>[...(b.items||[]).map(it=>({k:nk(it.name),it})),...(b.endu||[]).map(e=>({k:nk(enduName(e)),it:e,endu:true}))]).filter(x=>x.k);
function itemSim(p,l,endu,date){const cs=[];const c=(a,b)=>{a=N(a);b=N(b);if(a==null||b==null||a===0)return;cs.push(Math.max(0,1-Math.abs(b-a)/Math.abs(a)))};if(endu){const A=planTot(p,date),B=l.real?planTot({...l.real,model:l.model||p.model},date):taskTot(l,date);c(A.dist,B.dist);c(A.time,B.time);c(A.speed,B.speed);return cs.length?cs.reduce((x,y)=>x+y,0)/cs.length:1}
  c(p.ser,l.dSer);c(numLoad(p.reps),numLoad(l.dReps));c(numLoad(p.load),l.dLoad);
  if(p.mode==='vbt'){const rm=N(l.dRm)??(N(l.dLoad)!=null&&rmAt(l.name,date)?N(l.dLoad)/rmAt(l.name,date)*100:null);c(p.rm,rm);c(p.pv,l.dPv)}
  if(p.mode==='ce'){c(p.ceE,l.dCeE);c(p.ceT,l.dCeT)}
  return cs.length?cs.reduce((a,b)=>a+b,0)/cs.length:1}
function similarity(s,date){if(s.status==='skipped')return 0;const pl=findPlan(s.planRef);if(!pl)return null;const P0=itemsOf(pl.d);if(!P0.length)return null;
  const L0=itemsOf(s).map(x=>({...x,used:false}));let tot=0;
  P0.forEach(p=>{const l=L0.find(x=>!x.used&&x.k===p.k);if(!l)return;l.used=true;if(!l.it.done)return;tot+=itemSim(p.it,l.it,p.endu,date)});
  const extra=L0.filter(x=>!x.used&&x.it.done).length;return tot/(P0.length+extra)*100}
const simColor=v=>v==null?'var(--mut)':v>=85?'var(--ok)':v>=60?'var(--warn)':'var(--bad)';
function syncRes(){}
function weekStats(mon){const o={planned:0,done:0,skip:0,swap:0,pending:0,sims:[]};
  const pds=allPlanDays();for(let i=0;i<7;i++){const k=fd(addD(mon,i));pds.filter(x=>x.date===k).forEach(pl=>{o.planned++;const lg=logOf(pl.d.id);if(!lg){if(pd(k)<=today())o.pending++;return}
    const st=lg.s.status;if(st==='skipped')o.skip++;else if(st==='swapped')o.swap++;else o.done++;const s=similarity(lg.s,lg.date);if(s!=null)o.sims.push(s)})}
  o.sim=o.sims.length?o.sims.reduce((a,b)=>a+b,0)/o.sims.length:null;return o}
function dayStatus(date){const out=[];
  planDaysOn(date).forEach(pl=>{const lg=logOf(pl.d.id);let cls='plan',lab=pl.d.name||'Sesión';
    if(lg){if(lg.date!==date){cls='moved';lab+=' → '+fmtD(lg.date)}else cls=lg.s.status==='skipped'?'skip':lg.s.status==='swapped'?'swap':'done'}else if(pd(date)<today())cls='miss';out.push({lab,cls})});
  (P.log?.[date]?.sessions||[]).forEach(s=>{const pl=findPlan(s.planRef);if(pl&&pl.date===date)return;out.push({lab:(s.name||'Sesión')+(pl?' ('+fmtD(pl.date)+')':''),cls:s.status==='skipped'?'skip':s.status==='swapped'?'swap':pl?'done':'extra'})});
  return out}
function resAlert(){const {wk}=resRows();const t=monday(today());const a=wk[fd(t)]||0,b=wk[fd(addD(t,-7))]||0;
  return b&&a>b*1.1?`<div class="alert"><b>Aviso de volumen de carrera:</b> llevas ${r1(a)} km esta semana, un ${r1((a-b)/b*100)} % más que la semana anterior (${r1(b)} km). Supera el 10 %.</div>`:''}
const daySRPE=date=>{let v=0,has=false;(P.log?.[date]?.sessions||[]).forEach(s=>{if(N(s.rpe)!=null&&N(s.dur)!=null){v+=N(s.rpe)*N(s.dur);has=true}});P.ci.filter(r=>r.date===date).forEach(r=>{if(N(r.rpe)!=null&&N(r.dur)!=null){v+=N(r.rpe)*N(r.dur);has=true}});return has?v:null};

function planText(it){const p=[];if(it.ser!=null&&it.ser!=='')p.push(it.ser+(it.reps?'×'+it.reps:' series'));else if(it.reps)p.push(it.reps);if(it.mode==='vbt'){if(N(it.rm)!=null)p.push(N(it.rm)+'%RM');if(N(it.pv)!=null)p.push('PV '+N(it.pv)+'%')}if(it.mode==='ce'&&N(it.ceE)!=null)p.push(`${N(it.ceE)}(${N(it.ceT)??'?'})`);if(it.load)p.push(it.load);return p.join(' · ')||'—'}
function sessCard(date,si,s){
  const b=`log.${date}.sessions.${si}`;const pl=findPlan(s.planRef);const sim=similarity(s,date);const moved=pl&&pl.date!==date;
  const st=Object.entries(STATUS).filter(([k])=>pl?k!=='extra':k==='extra'||k==='skipped');
  let body='';
  if(s.status==='skipped')body=`<label class="f" style="margin-top:10px">Motivo / notas<textarea class="inp" data-b="${b}.note">${esc(s.note)}</textarea></label>`;
  else body=`<div class="row" style="margin-top:10px;align-items:end"><label class="f">RPE sesión (0–10)<input class="inp" style="width:6em" inputmode="decimal" data-b="${b}.rpe" data-t="n" value="${esc(s.rpe??'')}"></label><label class="f">Duración (min)<input class="inp" style="width:6em" inputmode="numeric" data-b="${b}.dur" data-t="n" value="${esc(s.dur??'')}"></label><div class="f" style="display:grid;gap:4px;font-size:13px;color:var(--mut);font-weight:600">Carga sRPE<b style="font-size:20px;color:var(--ink);min-height:40px;display:flex;align-items:center">${N(s.rpe)!=null&&N(s.dur)!=null?Math.round(N(s.rpe)*N(s.dur))+' UA':'—'}</b></div><label class="f" style="flex:1 1 240px">Notas<input class="inp" data-b="${b}.note" value="${esc(s.note)}"></label></div>`+
  (s.blocks||[]).map((bl,bi)=>{const bb=`${b}.blocks.${bi}`;
    if(bl.cat==='resistencia')return `<div class="blk" style="--bc:${CATCOL.resistencia}"><div class="blktitle">Bloque ${bi+1} · Resistencia</div>${(bl.endu||[]).map((e,ei)=>enduLog(`${bb}.endu.${ei}`,e,date)).join('')}<button class="btn sm" style="margin-top:10px" data-a="enduItAdd" data-p="${bb}">+ Tarea</button></div>`;
    return `<div class="blk" style="--bc:${CATCOL[bl.cat]||'var(--mut)'}"><div class="blktitle">Bloque ${bi+1} · ${esc(CATS[bl.cat]||'')}</div><div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th class="c">Hecho</th><th>Ejercicio</th><th>Planificado</th><th class="n">Series</th><th>Reps</th>${bl.cat==='activacion'?'':'<th class="n">Carga kg</th><th>Intensidad realizada</th>'}<th></th></tr></thead><tbody>
      ${(bl.items||[]).map((it,ii)=>{const ib=`${bb}.items.${ii}`;const vb=it.mode==='vbt',ce=it.mode==='ce';const actBlk=bl.cat==='activacion',noInt=actBlk||it.role==='act';const rm=vb&&N(it.dRm)==null&&N(it.dLoad)!=null?rmAt(it.name,date):null;const auto=rm?N(it.dLoad)/rm*100:null;
       return `<tr class="${it.done?'':'undone'}"><td class="c"><input type="checkbox" class="ck" data-b="${ib}.done" data-t="bool" ${it.done?'checked':''} aria-label="Hecho"></td><td><input class="ti w" list="exList" data-b="${ib}.name" value="${esc(it.name)}"><div class="small muted" style="padding:0 6px">${esc(ROLES[it.role]||'')}</div></td><td class="small muted" style="min-width:9em">${esc(planText(it))}</td>
        <td><input class="ti nr" style="min-width:3em" data-b="${ib}.dSer" data-t="n" value="${esc(it.dSer??'')}"></td><td><input class="ti" style="min-width:4em" data-b="${ib}.dReps" value="${esc(it.dReps??'')}"></td>${actBlk?'':noInt?'<td class="muted small c">—</td><td class="muted small c">—</td>':`<td><input class="ti nr" inputmode="decimal" data-b="${ib}.dLoad" data-t="n" value="${esc(it.dLoad??'')}"></td>
        <td><div class="ints"><div class="seg mini"><button class="pend ${ce?'on':''}" data-a="itMode" data-p="${ib}" data-v="ce">C.E.</button><button class="pend ${vb?'on':''}" data-a="itMode" data-p="${ib}" data-v="vbt">%RM · %PV</button></div>
         ${ce?`<span class="ce"><input class="ti" data-b="${ib}.dCeE" data-t="n" value="${esc(it.dCeE??'')}" aria-label="Reps efectivas">(<input class="ti" data-b="${ib}.dCeT" data-t="n" value="${esc(it.dCeT??'')}" aria-label="Reps totales">)</span>`:''}
         ${vb?`<span class="ce"><input class="ti" data-b="${ib}.dRm" data-t="n" value="${esc(it.dRm??'')}" placeholder="${auto?esc(r1(auto)):''}" title="${auto?'Calculado con la carga y el último RM evaluado':''}" aria-label="%RM">%<span class="muted small" style="margin:0 4px">PV</span><input class="ti" data-b="${ib}.dPv" data-t="n" value="${esc(it.dPv??'')}" aria-label="%PV">%</span>`:''}</div></td>`}
        <td><button class="btn sm ghost" data-a="itDel" data-p="${ib}" aria-label="Quitar">✕</button></td></tr>`}).join('')}
      </tbody></table></div><button class="btn sm" style="margin-top:8px" data-a="itAddLog" data-p="${bb}">+ Ejercicio no planificado</button></div>`}).join('')+
   `<div class="row" style="margin-top:12px"><button class="btn sm" data-a="blkAddLog" data-p="${b}" data-v="fuerza">+ Bloque</button><button class="btn sm" data-a="blkAddLog" data-p="${b}" data-v="resistencia">+ Bloque de resistencia</button></div>`;
  return `<div class="day open lg"><div class="dayhead" style="cursor:default"><span class="dn">${esc(s.name||'Sesión')}</span><span class="tag st-${s.status}">${STATUS[s.status]}</span>${moved?`<span class="tag st-moved">Cambiada de día · prevista el ${esc(fmtD(pl.date))}</span>`:''}${s.swapName?`<span class="small dmeta">por «${esc(s.swapName)}»</span>`:''}
    <span style="margin-left:auto" class="simb" title="Similitud con lo planificado">${sim==null?'':`<b style="color:${simColor(sim)}">${Math.round(sim)} %</b> similitud`}</span></div>
   <div class="daybody"><div class="row" style="align-items:end"><label class="f">Estado<select class="inp" data-b="${b}.status">${st.map(([k,l])=>`<option value="${k}" ${s.status===k?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="f" style="flex:1 1 180px">Nombre<input class="inp" data-b="${b}.name" value="${esc(s.name)}"></label>
    <span class="row" style="margin-left:auto"><button class="btn sm" data-a="logMove" data-sid="${s.id}">Cambiar de día…</button>${pl?`<button class="btn sm" data-a="logSwap" data-sid="${s.id}">Cambiar por otra…</button>`:''}<button class="btn sm del" data-a="logDel" data-sid="${s.id}">Eliminar sesión</button></span></div>${body}</div></div>`;
}
