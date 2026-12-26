"use strict";
const fmtTD=td=>{const x=parseTD(td);if(!x)return td||'';if(x.d!=null)return x.d<1?Math.round(x.d*1000)+' m':r2(x.d)+' km';const sec=Math.round(x.t*60),mm=Math.floor(sec/60),ss=sec%60;return ss?`${mm}'${String(ss).padStart(2,'0')}''`:`${mm}'`};
const tdIn=(path,td,uS)=>{let [u,v]=tdSplit(td);if(!String(td??'').trim()&&uS)u=uS;return `<span class="row" style="gap:4px;flex-wrap:nowrap"><select class="ti" style="min-width:6.5em" data-td="${path}" data-tdpart="u"><option value="time" ${u==='time'?'selected':''}>mm:ss</option><option value="m" ${u==='m'?'selected':''}>m</option><option value="km" ${u==='km'?'selected':''}>km</option></select><input class="ti" style="min-width:4.5em" data-td="${path}" data-tdpart="v" value="${esc(v)}" placeholder="${u==='time'?'4:00':u==='m'?'400':'1.5'}"></span>`};
const XA={};
const paceCell=(sp,td)=>{if(!sp)return calc('—');const L=legOf(td,sp),p=parseTD(td);let sub='';if(p&&p.d!=null&&L.t!=null)sub=`${mmss(L.t)} cada ${fmtTD(td)}`;else if(p&&p.t!=null&&L.d!=null)sub=`${Math.round(L.d*1000)} m en ${fmtTD(td)}`;return `<td class="n calc">${mmss(60/sp)}/km${sub?`<div class="small" style="font-weight:700;color:var(--blue);white-space:nowrap">${sub}</div>`:''}</td>`};
function modelTable(eb,e,date){const m=e.model;const vamNow=vamAt(date);
  if(m==='hiit'){const T=planTot(e,date);return `<table class="t"><thead><tr><th>Elemento</th><th>T. trabajo</th><th>Intensidad</th><th class="n">Series</th><th>Rest</th><th class="n">Tiempo total</th></tr></thead><tbody><tr>
   <td>${cIn(eb+'.element',e.element,'9em',false,'Airbike')}</td><td>${tdIn(eb+'.work',e.work,e.workU)}</td><td>${cIn(eb+'.intensity',e.intensity,'6em',false,'90%')}</td><td>${cIn(eb+'.sets',e.sets,'3.5em')}</td><td>${cIn(eb+'.rest',e.rest,'5em',false,"3'")}</td>${calc(T.time!=null?mmss(T.time):'—')}</tr></tbody></table>`}
  if(m==='velocidad'){const T=planTot(e,date);const sp=T.speed;const ser=isSerM(e);
   const tail=`<td>${cIn(eb+'.vel',e.vel,'4em',true,sp&&N(e.vel)==null?r1(sp):'km/h')}</td>${paceCell(sp,e.td)}${calc(T.time!=null?mmss(T.time):'—')}${calc(T.dist!=null?r2(T.dist)+' km':'—')}`;
   if(ser)return `<table class="t"><thead><tr><th>Método</th><th class="n">%VAM</th><th class="n">Nº</th><th>Tiempo / distancia</th><th>Descanso</th><th class="n">Velocidad</th><th class="n">Ritmo</th><th class="n">Tiempo total</th><th class="n">Distancia total</th></tr></thead><tbody><tr>
   <td>${methSel(eb+'.mk',e.mk,m)}</td><td>${cIn(eb+'.vam',e.vam,'3.5em')}</td><td>${cIn(eb+'.reps',e.reps,'3em')}</td><td>${tdIn(eb+'.td',e.td,e.tdU)}</td><td>${cIn(eb+'.repRest',e.repRest,'4.5em',false,"1'")}</td>${tail}</tr></tbody></table>`;
   return `<table class="t"><thead><tr><th rowspan="2">Método</th><th rowspan="2" class="n">%VAM</th><th colspan="3" class="grph">Repeticiones</th><th colspan="2" class="grph">Series</th><th rowspan="2" class="n">Velocidad</th><th rowspan="2" class="n">Ritmo</th><th rowspan="2" class="n">Tiempo total</th><th rowspan="2" class="n">Distancia total</th></tr><tr><th class="n">Nº</th><th>Tiempo / distancia</th><th>Descanso</th><th class="n">Nº</th><th>Descanso</th></tr></thead><tbody><tr>
   <td>${methSel(eb+'.mk',e.mk,m)}</td><td>${cIn(eb+'.vam',e.vam,'3.5em')}</td><td>${cIn(eb+'.reps',e.reps,'3em')}</td><td>${tdIn(eb+'.td',e.td,e.tdU)}</td><td>${cIn(eb+'.repRest',e.repRest,'4.5em',false,"1'")}</td><td>${cIn(eb+'.sets',e.sets,'3em')}</td><td>${cIn(eb+'.setRest',e.setRest,'4.5em',false,"3'")}</td>${tail}</tr></tbody></table>`}
  if(m==='rodaje'){const T=planTot(e,date);const sp=T.speed;return `<table class="t"><thead><tr><th>Tipo de continuo</th><th class="n">%VAM</th><th class="n">Velocidad</th><th class="n">Ritmo</th><th class="n">Distancia km</th><th>Tiempo total</th><th>Zona objetivo</th></tr></thead><tbody><tr>
   <td>${methSel(eb+'.mk',e.mk,m)}</td><td>${cIn(eb+'.vam',e.vam,'3.5em')}</td><td>${cIn(eb+'.vel',e.vel,'4em',true,sp&&N(e.vel)==null?r1(sp):'km/h')}</td>${calc(sp?mmss(60/sp):'—')}<td>${cIn(eb+'.dist',e.dist,'4em',true,T.dist!=null&&N(e.dist)==null?r1(T.dist):'')}</td><td>${cIn(eb+'.time',e.time,'5em',false,T.time!=null&&!parseMin(e.time)?mmss(T.time):'mm:ss')}</td><td>${zoneIn(eb+'.zone',e.zone)}</td></tr></tbody></table>`}
  const T=planTot(e,date);
  return `<table class="t"><thead><tr><th>Tipo</th><th class="n">Bloque</th><th class="n">%VAM</th><th>Tiempo / distancia</th><th class="n">Velocidad</th><th class="n">Ritmo</th><th class="n">Tiempo total</th><th class="n">Distancia total</th><th></th></tr></thead><tbody>
   ${(e.rows||[]).map((r,ri)=>{const rb=`${eb}.rows.${ri}`;const sp=spd(r.vam,r.vel,date);const L=legOf(r.td,sp);return `<tr><td>${ri===0?methSel(eb+'.mk',e.mk,m):''}</td><td class="n"><b>${ri+1}</b></td><td>${cIn(rb+'.vam',r.vam,'3.5em')}</td><td>${tdIn(rb+'.td',r.td,r.tdU)}</td><td>${cIn(rb+'.vel',r.vel,'4em',true,sp&&N(r.vel)==null?r1(sp):'km/h')}</td>${paceCell(sp,r.td)}${calc(L.t!=null?mmss(L.t):'—')}${calc(L.d!=null?r2(L.d)+' km':'—')}<td><button class="btn sm ghost" data-a="itDel" data-p="${rb}" aria-label="Quitar bloque">✕</button></td></tr>`}).join('')}
   <tr class="grp"><td colspan="6"><div class="row" style="align-items:center"><button class="btn sm" data-a="rowAdd" data-p="${eb}">+ Bloque</button><label class="row small" style="gap:6px;font-weight:600">Repeticiones de la secuencia ${cIn(eb+'.vreps',e.vreps,'3em')}</label></div></td>${calc(T.time!=null?mmss(T.time):'—')}${calc(T.dist!=null?r2(T.dist)+' km':'—')}<td></td></tr></tbody></table>`}
function taskHead(eb,e,log){
  return `${log?`<input type="checkbox" class="ck" data-b="${eb}.done" data-t="bool" ${e.done?'checked':''} aria-label="Hecha">`:''}<div class="seg mini">${Object.entries(MODELS).map(([k,l])=>`<button class="pend ${e.model===k?'on':''}" data-a="eModel" data-p="${eb}" data-v="${k}">${l}</button>`).join('')}</div>${objSel(eb+'.obj',e.obj)}`}
function enduPlan(eb,e,date){const v=vamAt(date);
  return `<div class="et"><div class="row" style="align-items:center">${taskHead(eb,e,false)}<span class="small muted">${v?'Ritmos calculados con VAM '+r1(v)+' km/h':'Sin VAM registrada en Valoraciones: escribe la velocidad'}</span><button class="btn sm ghost" style="margin-left:auto" data-a="itDel" data-p="${eb}" aria-label="Quitar">✕</button></div>
   <div class="scroll" style="margin-top:6px">${modelTable(eb,e,date)}</div><p class="presc">${esc(prescFull(e,date))}</p></div>`}

function enduLog(eb,e,date){const T=taskTot(e,date);const m=e.model;const R=e.real||e;const rb=e.real?eb+'.real':eb;const Rm={...R,model:m};
  const f=(k,l,w)=>`<label class="f">${l}<input class="inp" style="width:${w}" inputmode="decimal" data-t="n" data-b="${eb}.${k}" value="${esc(e[k]??'')}"></label>`;
  return `<div class="et ${e.done?'':'undone'}"><div class="row" style="align-items:center">${taskHead(eb,e,true)}
   <span class="row" style="margin-left:auto">${e.trk?`<span class="tag st-done">Garmin</span><button class="btn sm" data-a="trOpen" data-id="${e.trk}">Gráfica</button><button class="btn sm ghost" data-a="trDel" data-p="${eb}">Quitar archivo</button>`:''}<label class="btn sm" style="cursor:pointer">${e.trk?'Cambiar archivo':'Importar Garmin'}<input type="file" class="trIn" data-p="${eb}" accept=".tcx,.gpx" style="position:absolute;opacity:0;width:1px;height:1px"></label><button class="btn sm ghost" data-a="itDel" data-p="${eb}" aria-label="Quitar">✕</button></span></div>
   <p class="presc"><span class="muted">Planificado · </span>${esc(prescFull(e,date))}</p>
   <div class="small" style="margin:10px 0 4px;color:var(--blue);font-weight:700">Realizado <span class="muted" style="font-weight:500">(parte de lo planificado: cambia lo que no se cumplió)</span></div>
   <div class="scroll">${modelTable(rb,Rm,date)}</div>
   <div class="row" style="margin-top:8px;align-items:end">${f('rHr','FC media','5.5em')}${m==='hiit'?f('rHrMax','FC máx','5.5em'):''}
    <div class="f" style="display:grid;gap:4px;font-size:13px;color:var(--mut);font-weight:600">Resumen<b style="font-size:16px;color:var(--ink);min-height:40px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">${[T.dist!=null?r2(T.dist)+' km':'',T.time!=null?mmss(T.time):'',T.speed?mmss(60/T.speed)+'/km':''].filter(Boolean).join(' · ')||'—'}${T.src==='garmin'?' <span class="tag st-done">Garmin</span>':''}</b></div></div>
   <p class="presc" style="margin-top:6px"><span class="muted">Realizado · </span>${esc(presc(Rm,date))}</p></div>`}

function trSeries(pts){const sp=[],hr=[];let j=0;pts.forEach((p,i)=>{while(j<i&&p[0]-pts[j][0]>30)j++;const k=Math.max(0,Math.min(j,i-1));const dt=p[0]-pts[k][0];if(i&&dt>0){const v=(p[1]-pts[k][1])/(dt/3600);if(v>0&&v<35)sp.push([p[0]/60,v,p[1]])}if(p[2])hr.push([p[0]/60,p[2],p[1]])});return {sp,hr}}
function trStats(pts){if(!pts||pts.length<2)return null;const L=pts.at(-1);const min=L[0]/60,dist=L[1];const hrs=pts.map(p=>p[2]).filter(Boolean);const hr=hrs.length?hrs.reduce((a,b)=>a+b,0)/hrs.length:null;const sp=min?dist/(min/60):0;
  const half=L[0]/2;const efOf=a=>{if(a.length<2)return null;const d=a.at(-1)[1]-a[0][1],t=(a.at(-1)[0]-a[0][0])/60;const h=a.map(p=>p[2]).filter(Boolean);if(!t||!h.length)return null;return (d*1000/t)/(h.reduce((x,y)=>x+y,0)/h.length)};
  const e1=efOf(pts.filter(p=>p[0]<=half)),e2=efOf(pts.filter(p=>p[0]>=half));return {min,dist,hr,sp,ef:hr?sp*1000/60/hr:null,dec:e1&&e2?(e1-e2)/e1*100:null}}
const rmFromInt=e=>N(e.load)!=null&&N(e.int)?N(e.load)/(N(e.int)/100):null;
const rmFromReps=e=>N(e.load)!=null&&N(e.repT)?N(e.load)*(1+N(e.repT)/30):null;
const rmBest=e=>rmFromInt(e)??rmFromReps(e);
const VAM_PCTS=[60,70,75,80,85,90,95,100,105,110];
const SPLITS=[100,200,300,400,500,600,700,800,900,1000];

/* ---------- gráficos ---------- */
let ROs=[];
function lineChart(el,series,o={}){
  const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;
    series=series.filter(s=>s.pts.length);const all=series.flatMap(s=>s.pts);
    if(!all.length){el.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" class="ax">Sin datos todavía</text>`;return}
    let x0=Math.min(...all.map(p=>p[0])),x1=Math.max(...all.map(p=>p[0]));if(x0===x1){x0-=3*864e5;x1+=3*864e5}
    const rng=(ss,fix)=>{const ys=ss.flatMap(s=>s.pts.map(p=>p[1]));if(!ys.length)return null;let a=Math.min(...ys),b=Math.max(...ys);
      if(fix)return [Math.min(fix[0],Math.floor(a)),Math.max(fix[1],Math.ceil(b))];const pad=(b-a)*.12||Math.max(1,Math.abs(b)*.05);return [a-pad,b+pad]};
    const lS=series.filter(s=>!s.r),rS=series.filter(s=>s.r);const ly=rng(lS,o.fix)||rng(rS),ry=rng(rS);
    const L=46,R=ry?46:14,T=14,B=28,X=v=>L+(v-x0)/(x1-x0)*(W-L-R),Yf=r=>v=>T+(1-(v-r[0])/(r[1]-r[0]))*(H-T-B);const Y=Yf(ly),YR=ry?Yf(ry):null;
    let g='';for(let i=0;i<=4;i++){const v=ly[0]+(ly[1]-ly[0])*i/4;g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text class="ax" x="${L-6}" y="${Y(v)+4}" text-anchor="end">${esc((o.yfmt||r1)(v))}</text>`;
      if(ry){const u=ry[0]+(ry[1]-ry[0])*i/4;g+=`<text class="ax" x="${W-R+6}" y="${YR(u)+4}" text-anchor="start" style="fill:var(--red)">${Math.round(u)}</text>`}}
    const nx=W<520?3:6;for(let i=0;i<nx;i++){const v=x0+(x1-x0)*i/(nx-1);g+=`<text class="ax" x="${X(v)}" y="${H-8}" text-anchor="${i===0?'start':i===nx-1?'end':'middle'}">${esc((o.xfmt||(z=>fmtD(new Date(z))))(v))}</text>`}
    series.forEach((s,si)=>{const c=s.color||COLORS[si%COLORS.length];const yy=s.r?YR:Y;const pts=[...s.pts].sort((a,b)=>a[0]-b[0]);
      if(!s.noLine)g+=`<path d="${pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+yy(p[1]).toFixed(1)).join('')}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" ${s.dash?'stroke-dasharray="6 5"':''}/>`;
      if(!s.noDot)g+=pts.map(p=>`<circle cx="${X(p[0])}" cy="${yy(p[1])}" r="${pts.length>40?2.5:4}" fill="${c}"><title>${esc((s.name?s.name+' · ':'')+(o.xfmt||(z=>fmtD(new Date(z))))(p[0])+': '+r1(p[1])+(s.unit||o.unit||''))}</title></circle>`).join('')});
    el.innerHTML=g};
  const ro=new ResizeObserver(draw);ro.observe(el);ROs.push(ro);
}
function barChart(el,items,o={}){
  const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;
    if(!items.length){el.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" class="ax">Sin datos todavía</text>`;return}
    const L=40,R=8,T=22,B=28,mx=Math.max(...items.map(i=>i.v),1)*1.1,bw=(W-L-R)/items.length,Y=v=>T+(1-v/mx)*(H-T-B);
    let g='';for(let i=0;i<=3;i++){const v=mx*i/3;g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text class="ax" x="${L-6}" y="${Y(v)+4}" text-anchor="end">${Math.round(v)}</text>`}
    const every=Math.ceil(items.length/(W<520?5:10));
    items.forEach((it,i)=>{const x=L+i*bw+bw*.15,w=bw*.7;g+=`<rect x="${x}" y="${Y(it.v)}" width="${w}" height="${Math.max(0,Y(0)-Y(it.v))}" rx="3" fill="${it.hl?'var(--red)':'var(--blue)'}"><title>${esc(it.title||'')}</title></rect>`;
      if(it.top&&bw>34)g+=`<text class="ax" x="${x+w/2}" y="${Y(it.v)-5}" text-anchor="middle">${esc(it.top)}</text>`;
      if(i%every===0)g+=`<text class="ax" x="${x+w/2}" y="${H-8}" text-anchor="middle">${esc(it.label)}</text>`});
    el.innerHTML=g};
  const ro=new ResizeObserver(draw);ro.observe(el);ROs.push(ro);
}

/* ---------- vistas ---------- */
const TABS=[['inicio','Inicio'],['deportistas','Mis deportistas'],['programacion','Programación'],['entrenamiento','Entrenamiento'],['evolucion','Evolución'],['valoraciones','Valoraciones']];
const TABS_ATH=[['inicio','Inicio'],['entrenamiento','Entrenamiento']];
const tabs=()=>isAdmin()?TABS:TABS_ATH;
const ALIAS={planificacion:['programacion','progTab','dist'],ejercicios:['programacion','progTab','ej'],microciclo:['programacion','progTab','micro'],carga:['entrenamiento','entTab','hist'],objetivos:['programacion','progTab','obj'],resistencia:['evolucion','evoTab','resistencia'],manual:['evolucion','evoTab','manual']};
const V={};const AFTER=[];

function calendar(){
  const ym=P.ui.calMonth||fd(today()).slice(0,7);const [y,mo]=ym.split('-').map(Number);const first=new Date(y,mo-1,1),last=new Date(y,mo,0);
  const {rows}=resRows();const km={};rows.forEach(o=>{if(o.r.date)km[o.r.date]=(km[o.r.date]||0)+(N(o.r.dist)||0)});
  const cells=[];for(let x=monday(first);x<=last||cells.length%7;x=addD(x,1))cells.push(x);
  const tk=fd(today());
  return `<div class="row sp"><h2>${esc((t=>t[0].toUpperCase()+t.slice(1))(first.toLocaleDateString('es-ES',{month:'long',year:'numeric'})))}</h2><div class="row"><button class="btn sm" data-a="calNav" data-v="-1" aria-label="Mes anterior">◀</button><button class="btn sm" data-a="calNav" data-v="0">Hoy</button><button class="btn sm" data-a="calNav" data-v="1" aria-label="Mes siguiente">▶</button></div></div>
  <div class="cal"><div class="cal-h">${['lun','mar','mié','jue','vie','sáb','dom'].map(d=>`<span>${d}</span>`).join('')}</div><div class="cal-g">
  ${cells.map(x=>{const k=fd(x);const it=dayStatus(k);return `<button class="cd ${x.getMonth()!==mo-1?'om':''} ${k===tk?'td':''}" data-a="calDay" data-v="${k}" aria-label="${esc(fmtDY(k))}"><span class="cn">${x.getDate()}</span>${it.slice(0,3).map(i=>`<span class="pill ${i.cls}">${esc(i.lab)}</span>`).join('')}${it.length>3?`<span class="small muted">+${it.length-3}</span>`:''}<span class="dots">${it.map(i=>`<i class="dot ${i.cls}"></i>`).join('')}</span>${km[k]?`<span class="km">${r1(km[k])} km</span>`:''}</button>`}).join('')}
  </div></div>
  <div class="legend"><span><i class="dot done"></i>Realizada</span><span><i class="dot swap"></i>Cambiada por otra</span><span><i class="dot moved"></i>Cambiada de día</span><span><i class="dot skip"></i>No realizada</span><span><i class="dot miss"></i>Sin registrar</span><span><i class="dot plan"></i>Planificada</span><span><i class="dot extra"></i>No planificada</span><span><b style="color:var(--blue)">km</b> carrera</span></div>`;
}
V.inicio=()=>{
  if(!P.mesos.length)return `<h1>${esc(P.name)}</h1><p class="lead">${isAdmin()?'Este perfil está vacío. Empieza creando un mesociclo.':'Tu entrenador aún no ha programado tu entrenamiento.'}</p>${isAdmin()?'<div class="sec"><button class="btn pri" data-a="newMeso">Crear el primer mesociclo</button></div>':''}`;
  const m=curMeso(),w=curWeek(m);const {rows,wk}=resRows();
  const last=rows.filter(o=>o.r.date&&pd(o.r.date)<=today()).at(-1);
  const tk=fd(monday(today())),pk=fd(addD(monday(today()),-7));const kmW=wk[tk]||0,kmP=wk[pk]||0;
  const lastCi=[...P.ci].filter(r=>ciScore(r)!=null).sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
  const g=P.goals.filter(x=>x.mesoId===m.id);const ws=weekStats(monday(today()));
  const mx=Math.max(1,...P.mesos.flatMap(x=>x.weeks.map(k=>N(k.v.ss)||0)));
  const tl=mSorted().map(x=>{const st=mStatus(x),cw=curWeek(x);return `<button class="tlm ${st==='past'?'past':''}" data-a="goPlan" data-id="${x.id}"><span class="nm">${esc(x.name)}</span><span class="tlw">${x.weeks.map((k,i)=>`<span class="wk ${k.deload?'deload':''} ${k.eval?'ev':''} ${i===cw?'now':''}" title="${esc('Semana '+k.label+' · '+fmtD(wkDate(x,i)))}">${N(k.v.ss)!=null&&!k.deload?`<span class="bar" style="height:${N(k.v.ss)/mx*34}px"></span>`:''}${esc(k.label)}</span>`).join('')}</span><span class="dt">${fmtD(x.start)} – ${fmtD(addD(mEnd(x),-1))}</span></button>`}).join('');
  return `<h1>${esc(m.name)}${w>=0?` · semana ${w+1} de ${m.weeks.length}`:''}</h1>
  <p class="lead">${esc(P.name)} · ${fmtDY(m.start)} – ${fmtDY(fd(addD(mEnd(m),-1)))}${w>=0&&m.weeks[w].deload?' · <b>semana de descarga</b>':''}${w>=0&&m.weeks[w].eval?' · <b>semana de evaluación</b>':''}</p>
  ${resAlert()}
  <div class="sec card">${calendar()}</div>
  <div class="sec grid">
   <div class="tile"><b>${ws.planned?`${ws.done+ws.swap}/${ws.planned}`:'—'}</b><span>sesiones registradas esta semana${ws.sim!=null?` · similitud ${Math.round(ws.sim)} %`:''}</span></div>
   <div class="tile"><b>${last?dd(pd(last.r.date),today())+' d':'—'}</b><span>desde el último entreno de resistencia</span></div>
   <div class="tile"><b>${r1(kmW)} km</b><span>esta semana${kmP?` · ${kmW>=kmP?'+':''}${r1((kmW-kmP)/kmP*100)} % vs anterior (${r1(kmP)} km)`:''}</span></div>
   <div class="tile"><b style="color:${lastCi&&ciTL(lastCi).col!=='var(--line)'?ciTL(lastCi).col:'inherit'}">${lastCi?r1(ciScore(lastCi)):'—'}</b><span>último bienestar${lastCi?' · '+fmtD(lastCi.date)+' · '+esc(ciTL(lastCi).txt.toLowerCase()):''}</span></div>
   <div class="tile"><b>${g.filter(x=>x.status==='ok').length}/${g.length}</b><span>objetivos del mesociclo cumplidos</span></div>
  </div>
  <div class="sec card"><h3>Mesociclos</h3><div class="tl" style="margin-top:8px">${tl}</div>
  <div class="legend"><span><i style="background:var(--blue)"></i>Nº sesiones (altura)</span><span><i class="wk deload" style="width:12px;height:12px;display:inline-block"></i>Descarga</span><span><i style="background:var(--red);border-radius:50%"></i>Evaluación</span><span><i style="outline:2px solid var(--red)"></i>Semana actual</span></div></div>
  <div class="sec"><h2>Objetivos actuales</h2>${g.length?`<ul>${g.map(x=>`<li>${esc(x.text)} <span class="tag">${x.status==='ok'?'Cumplido':x.status==='no'?'No cumplido':'Pendiente'}</span></li>`).join('')}</ul>`:'<p class="muted">Sin objetivos para este mesociclo.</p>'}</div>`;
};
