"use strict";
/* ---------- semáforo de bienestar (z-score frente a la línea base propia) ---------- */
const BASE_DAYS=28,BASE_MIN=7,SD_MIN=0.5;
const WFIELDS=[['fatigue','Fatiga'],['sleepQty','Sueño cant.'],['sleepQual','Sueño cal.'],['stress','Estrés'],['painPre','Dolor / agujetas']];
const sdOf=v=>{if(v.length<2)return 0;const m=v.reduce((a,b)=>a+b,0)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/(v.length-1))};
const prevCi=(date,days)=>{const d0=fd(addD(pd(date),-days));return P.ci.filter(r=>r.date&&r.date<date&&r.date>=d0)};
function ciBase(date){const v=prevCi(date,BASE_DAYS).map(r=>ciScore(r)).filter(x=>x!=null);if(v.length<BASE_MIN)return {n:v.length};const m=v.reduce((a,b)=>a+b,0)/v.length;return {n:v.length,m,sd:Math.max(sdOf(v),SD_MIN)}}
function ciTL(r){const sc=r?ciScore(r):null;if(sc==null)return {sc:null,col:'var(--line)',txt:'SD',lab:'Faltan datos para la puntuación'};const B=ciBase(r.date);
  if(B.m==null)return {sc,col:scoreColor(sc),txt:'Sin línea base',lab:`Sin línea base todavía (${B.n} de ${BASE_MIN} días en las últimas 4 semanas): se usan umbrales fijos`,fixed:true};
  const z=(sc-B.m)/B.sd;const col=z>=-0.5?'var(--ok)':z>=-1.5?'var(--warn)':'var(--bad)';
  return {sc,z,m:B.m,sd:B.sd,n:B.n,col,txt:z>=-0.5?'Normal':z>=-1.5?'Por debajo de lo habitual':'Muy por debajo de lo habitual',lab:`z = ${z>=0?'+':''}${r2(z)} · habitual ${r2(B.m)} ± ${r2(B.sd)} (${B.n} días)`}}
const itemHab=(k,date)=>{const v=prevCi(date,BASE_DAYS).map(r=>N(r[k])).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
function hrvStatus(date){const ln=r=>N(r.hrv)>0?Math.log(N(r.hrv)):null;
  const wk=P.ci.filter(r=>r.date&&r.date<=date&&r.date>fd(addD(pd(date),-7))).map(ln).filter(x=>x!=null);
  const base=P.ci.filter(r=>r.date&&r.date<=date&&r.date>fd(addD(pd(date),-60))).map(ln).filter(x=>x!=null);
  if(wk.length<3||base.length<10)return {ok:false,n:base.length,txt:`Línea base de HRV en construcción (${base.length}/10 días con HRV)`};
  const m7=wk.reduce((a,b)=>a+b,0)/wk.length,m=base.reduce((a,b)=>a+b,0)/base.length,swc=0.5*sdOf(base);
  const st=m7<m-swc?'low':m7>m+swc?'high':'ok';
  return {ok:true,m7,lo:m-swc,hi:m+swc,st,col:st==='ok'?'var(--ok)':st==='low'?'var(--warn)':'var(--blue)',txt:`HRV media 7 días: ln ${r2(m7)} · normal ${r2(m-swc)}–${r2(m+swc)} → ${st==='ok'?'dentro de lo normal':st==='low'?'por debajo de lo normal':'por encima de lo normal'}`}}
const tlBadge=(t,big)=>`<span class="score" title="${esc(t.lab)}" style="background:${t.col};${t.sc==null?'color:var(--mut)':''}${big?';font-size:20px':''}">${t.sc==null?'SD':r2(t.sc)}</span>`;
function wellness(date){const i=P.ci.findIndex(r=>r.date===date);
  if(i<0)return `<div class="card"><div class="row sp"><div><h3>Bienestar del día</h3><p class="small muted" style="margin:2px 0 0">HRV (opcional), fatiga, sueño, estrés y dolor</p></div><button class="btn pri" data-a="ciAddDate" data-v="${date}">Registrar bienestar</button></div></div>`;
  const r=P.ci[i],b=`ci.${i}`,t=ciTL(r);const hs=N(r.hrv)!=null?hrvStatus(date):null;
  const f=(k,l,ph='SD')=>{const h=k==='hrv'?null:itemHab(k,date);return `<label class="f">${l}<input class="inp" style="width:5.5em" inputmode="decimal" data-b="${b}.${k}" data-t="n" value="${esc(r[k]??'')}" placeholder="${ph}"><span class="small muted" style="font-weight:500">${h!=null?'habitual '+r1(h):'&nbsp;'}</span></label>`};
  return `<div class="card"><div class="row sp"><h3>Bienestar del día</h3><div class="row">${hrvToggle()}${tlBadge(t,true)}<span class="small" style="font-weight:700;color:${t.col==='var(--line)'?'var(--mut)':t.col}">${esc(t.txt)}</span></div></div>
   <p class="small muted" style="margin:4px 0 0">${esc(t.lab)}</p>${hs?`<p class="small" style="margin:2px 0 0;color:${hs.ok?hs.col:'var(--mut)'};font-weight:600">${esc(hs.txt)}</p>`:''}
   <div class="row" style="margin-top:10px;align-items:start">${f('hrv','HRV (rMSSD, opcional)','—')}${WFIELDS.map(([k,l])=>f(k,l)).join('')}<label class="f" style="flex:1 1 220px">Información<input class="inp" data-b="${b}.info" value="${esc(r.info)}"></label></div></div>`}
V.entrenamiento=()=>{
  const sub=P.ui.entTab||'diario';
  const head=`<h1>Entrenamiento</h1><p class="lead">Registro de lo que se hace cada día a partir de la programación: hecho, no hecho, cambiado por otra sesión o cambiado de día, y su parecido con lo planificado.</p>${resAlert()}
   <div class="sec chips"><button class="chip ${sub==='diario'?'on':''}" data-a="entTab" data-v="diario">Diario</button><button class="chip ${sub==='hist'?'on':''}" data-a="entTab" data-v="hist">Resumen semanal y bienestar</button></div>`;
  if(sub==='hist')return head+V.hist();
  const date=P.ui.logDate||fd(today());const mon=monday(pd(date));
  const strip=[...Array(7).keys()].map(i=>{const d=addD(mon,i),k=fd(d);const st=dayStatus(k);return `<button class="wd ${k===date?'on':''} ${k===fd(today())?'td':''}" data-a="calDay" data-v="${k}"><span class="small">${WD[d.getDay()]}</span><b>${d.getDate()}</b><span class="dots">${st.map(x=>`<i class="dot ${x.cls}"></i>`).join('')}</span></button>`}).join('');
  const ws=weekStats(mon);
  const pend=planDaysOn(date).filter(pl=>!logOf(pl.d.id)||logOf(pl.d.id).date!==date);
  const pendHtml=pend.map(pl=>{const lg=logOf(pl.d.id);const ppal=itemsOf(pl.d).filter(x=>x.endu||x.it.role==='ppal').map(x=>x.endu?enduName(x.it):x.it.name);
    if(lg)return `<div class="day"><div class="dayhead" style="cursor:default"><span class="dn">${esc(pl.d.name)}</span><span class="tag st-moved">Cambiada de día</span><span class="small dmeta">se registró el ${esc(fmtD(lg.date))}</span><button class="btn sm" style="margin-left:auto" data-a="calDay" data-v="${lg.date}">Ir a ese día</button></div></div>`;
    return `<div class="day pendc"><div class="dayhead" style="cursor:default"><span class="dn">${esc(pl.d.name)}</span><span class="tag">${pd(date)<today()?'Sin registrar':'Planificada'}</span><span class="small dmeta">${esc(pl.m.name)} · S${esc(pl.m.weeks[pl.w].label)}</span><span class="small dsum">${esc(ppal.join(' · '))}</span></div>
     <div class="daybody row"><button class="btn pri" data-a="logStart" data-id="${pl.d.id}" data-v="done">Hecha · registrar desde el plan</button><button class="btn" data-a="logStart" data-id="${pl.d.id}" data-v="skipped">No realizada</button><button class="btn" data-a="logMove" data-id="${pl.d.id}">Cambiar de día…</button><button class="btn" data-a="logSwap" data-id="${pl.d.id}">Cambiar por otra…</button></div></div>`}).join('');
  const sess=(P.log?.[date]?.sessions||[]).map((s,si)=>sessCard(date,si,s)).join('');
  const names=[...new Set(P.mesos.flatMap(x=>x.main.map(e=>e.name)).concat(allPlanDays().flatMap(x=>itemsOf(x.d).map(i=>i.it.name))).filter(Boolean))];
  const dl=daySRPE(date);
  return head+`<div class="sec row sp"><div class="row"><button class="btn sm" data-a="logNav" data-v="-1" aria-label="Día anterior">◀</button><input class="inp" type="date" style="width:auto" data-u="logDate" value="${date}"><button class="btn sm" data-a="logNav" data-v="1" aria-label="Día siguiente">▶</button><button class="btn sm" data-a="calDay" data-v="${fd(today())}">Hoy</button></div>
   <span class="small muted">Semana: ${ws.done+ws.swap}/${ws.planned} sesiones registradas${ws.skip?` · ${ws.skip} no realizada${ws.skip>1?'s':''}`:''}${ws.sim!=null?` · similitud media <b style="color:${simColor(ws.sim)}">${Math.round(ws.sim)} %</b>`:''}</span></div>
  <div class="wstrip">${strip}</div>
  <h2 class="sec">${esc(pd(date).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</h2>
  <div class="sec" style="margin-top:12px">${wellness(date)}</div>
  <div class="sec"><div class="row sp"><h2>Sesiones</h2><span class="row">${dl!=null?`<span class="small muted">Carga sRPE del día: <b>${Math.round(dl)} UA</b></span>`:''}<button class="btn" data-a="logExtra">+ Sesión no planificada</button></span></div>
   ${pendHtml||sess?pendHtml+sess:'<div class="empty" style="margin-top:12px">No hay sesiones planificadas ni registradas este día.</div>'}</div>
  <datalist id="exList">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
};
V.hist=()=>{
  const {wk}=resRows();const dates=[...P.ci.map(r=>r.date),...Object.keys(P.log||{})].filter(Boolean).sort();
  const end=monday(today());let start=dates.length?monday(pd(dates[0])):end;if(dd(start,end)>7*15)start=addD(end,-7*15);
  const weeks=[];for(let d=end;d>=start;d=addD(d,-7))weeks.push(d);
  const rowsW=weeks.map(mon=>{const s=weekStats(mon);const loads=[...Array(7).keys()].map(i=>daySRPE(fd(addD(mon,i)))||0);const tot=loads.reduce((a,b)=>a+b,0);const mean=tot/7;const sd=Math.sqrt(loads.reduce((a,b)=>a+(b-mean)**2,0)/7);const mono=tot&&sd?mean/sd:null;
    return `<tr><td style="white-space:nowrap">${fmtDY(fd(mon))}</td><td class="n">${s.planned?`${s.done+s.swap}/${s.planned}`:'—'}</td><td class="n">${s.skip||'—'}</td><td class="n">${s.pending||'—'}</td><td class="n calc" style="color:${simColor(s.sim)}">${s.sim==null?'—':Math.round(s.sim)+' %'}</td><td class="n">${tot?Math.round(tot):'—'}</td><td class="n">${mono==null?'—':r2(mono)}</td><td class="n">${mono==null?'—':Math.round(tot*mono)}</td><td class="n">${wk[fd(mon)]?r1(wk[fd(mon)]):'—'}</td></tr>`}).join('');
  const ch=P.ui.ciChart||'score';
  const hrvPts=P.ci.filter(r=>r.date&&N(r.hrv)!=null).map(r=>[+pd(r.date),N(r.hrv)]).sort((a,b)=>a[0]-b[0]);
  const roll=hrvPts.map(p=>{const w=hrvPts.filter(q=>q[0]<=p[0]&&q[0]>p[0]-7*864e5);return [p[0],w.reduce((a,b)=>a+b[1],0)/w.length]});
  const habPts=P.ci.filter(r=>r.date&&ciScore(r)!=null).map(r=>[r,ciBase(r.date)]).filter(x=>x[1].m!=null).map(([r,B])=>[+pd(r.date),B.m]);
  const band=hrvPts.map(p=>{const w=hrvPts.filter(q=>q[0]<=p[0]&&q[0]>p[0]-60*864e5&&q[1]>0).map(q=>Math.log(q[1]));if(w.length<10)return null;const m=w.reduce((a,b)=>a+b,0)/w.length,sw=0.5*sdOf(w);return [p[0],Math.exp(m-sw),Math.exp(m+sw)]}).filter(Boolean);
  AFTER.push(()=>lineChart($('#ciChart'),ch==='score'?[{name:'Puntuación',pts:P.ci.filter(r=>r.date&&ciScore(r)!=null).map(r=>[+pd(r.date),ciScore(r)])},{name:'Habitual (media 4 semanas)',color:'var(--mut)',dash:true,pts:habPts}]:[{name:'HRV',pts:hrvPts},{name:'Media 7 días',color:'var(--red)',pts:roll},{name:'Rango habitual (alto)',color:'var(--mut)',dash:true,noDot:true,pts:band.map(x=>[x[0],x[2]])},{name:'Rango habitual (bajo)',color:'var(--mut)',dash:true,noDot:true,pts:band.map(x=>[x[0],x[1]])}]));
  const rows=[...P.ci].map((r,i)=>({r,i})).sort((a,b)=>(b.r.date||'').localeCompare(a.r.date||''));
  const ns=(i,k)=>`<td><input class="ti nr" style="min-width:4em" inputmode="decimal" data-b="ci.${i}.${k}" data-t="n" value="${esc(P.ci[i][k]??'')}" placeholder="SD"></td>`;
  return `<div class="sec"><h2>Resumen semanal</h2><div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Semana</th><th class="n">Registradas / planif.</th><th class="n">No realizadas</th><th class="n">Sin registrar</th><th class="n">Similitud media</th><th class="n">Carga sRPE (UA)</th><th class="n">Monotonía</th><th class="n">Tensión</th><th class="n">Km carrera</th></tr></thead><tbody>${rowsW}</tbody></table></div>
   <p class="small muted">Carga sRPE = RPE × minutos de cada sesión, sumada por semana. Monotonía = media diaria ÷ desviación estándar de los 7 días; tensión = carga semanal × monotonía (Foster).</p></div>
  <div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
   <div class="card"><div class="row sp"><h3>Bienestar</h3>${hrvToggle()}<div class="seg">${[['score','Puntuación'],['hrv','HRV y media 7 días']].map(([k,l])=>`<button class="pend ${ch===k?'on':''}" data-a="ciChart" data-v="${k}">${l}</button>`).join('')}</div></div><div class="fig"><svg id="ciChart"></svg></div>${ch==='hrv'?`<p class="small muted" style="margin:6px 0 0">Líneas discontinuas grises: rango habitual (media de los últimos 60 días ± 0,5 DE, en escala logarítmica; mínimo 10 días con HRV). Si la media de 7 días sale de la franja, el HRV está por encima o por debajo de lo normal.</p>`:''}</div>
   <div class="card"><h3>Cómo se calcula</h3><p class="small" style="margin:8px 0"><b>Puntuación:</b> ((HRV × 0,12 + sueño total) / 2) − (fatiga + estrés + dolor) / 3,5. Sueño total = (cantidad + calidad) / 2. Sin HRV (o con «Incluir HRV» desmarcado): sueño total − (fatiga + estrés + dolor) / 3,5.</p>
    <p class="small" style="margin:0 0 8px"><b>Semáforo:</b> compara la puntuación del día con lo habitual de este deportista (media y desviación de sus últimas 4 semanas, mínimo ${BASE_MIN} días): z = (puntuación − media) ÷ desviación. <span class="score" style="background:var(--ok)">z ≥ −0,5</span> normal · <span class="score" style="background:var(--warn)">−0,5 a −1,5</span> por debajo · <span class="score" style="background:var(--bad)">&lt; −1,5</span> muy por debajo. Hasta tener línea base se usan umbrales fijos (≥7 / 5,5–7 / &lt;5,5).</p>
    <p class="small muted" style="margin:0"><b>HRV:</b> media de 7 días del ln rMSSD frente a su rango normal (media de 60 días ± 0,5 desviaciones). Se mira la tendencia, no el valor de un día suelto.</p></div></div>
  <div class="sec scroll"><table class="t"><thead><tr><th>Fecha</th><th>Día</th><th class="n">HRV</th><th class="n">Fatiga</th><th class="n">Sueño cant.</th><th class="n">Sueño cal.</th><th class="n">Sueño total</th><th class="n">Estrés</th><th class="n">Dolor / agujetas</th><th class="c">Puntuación</th><th class="n">z</th><th class="n">${useHrv()?'Sin HRV':'Con HRV'}</th><th>Sesiones</th><th class="n">sRPE UA</th><th>Info</th><th></th></tr></thead><tbody>
  ${rows.map(({r,i})=>{const sc=ciScore(r);const t=ciTL(r);const alt=N(r.hrv)!=null?ciScore(r,!useHrv()):null;const st=N(r.sleepQty)!=null&&N(r.sleepQual)!=null?(N(r.sleepQty)+N(r.sleepQual))/2:null;const ds=r.date?dayStatus(r.date):[];const ua=r.date?daySRPE(r.date):null;
   return `<tr><td><input class="ti" type="date" data-b="ci.${i}.date" value="${esc(r.date)}"></td><td class="muted">${r.date?WD[pd(r.date).getDay()]:''}</td><td><input class="ti nr" style="min-width:4em" inputmode="decimal" data-b="ci.${i}.hrv" data-t="n" value="${esc(r.hrv??'')}" placeholder="—"></td>${ns(i,'fatigue')}${ns(i,'sleepQty')}${ns(i,'sleepQual')}<td class="n calc">${r1(st)}</td>${ns(i,'stress')}${ns(i,'painPre')}
   <td class="c">${tlBadge(t)}</td><td class="n calc" style="color:${t.z==null?'':t.col}">${t.z==null?'—':(t.z>=0?'+':'')+r2(t.z)}</td><td class="n muted">${alt==null?'—':r2(alt)}</td><td class="small">${ds.length?ds.map(x=>`<span class="pill ${x.cls}">${esc(x.lab)}</span>`).join(' '):esc([r.done,r.mod].filter(Boolean).join(' · '))}</td><td class="n">${ua==null?'—':Math.round(ua)}</td>
   <td><input class="ti xw" data-b="ci.${i}.info" value="${esc(r.info)}"></td><td><button class="btn sm ghost" data-a="ciDel" data-i="${i}" aria-label="Eliminar">✕</button></td></tr>`}).join('')||'<tr><td colspan="16" class="muted" style="padding:16px">Sin registros.</td></tr>'}
  </tbody></table></div>`;
};

/* ---------- mis deportistas (solo administrador) ---------- */
function athSummary(p){const keep=P;P=p;try{
  const t=today(),mon=monday(t),pmon=addD(mon,-7);const m=p.mesos.length?curMeso():null,w=m?curWeek(m):-1;const ws=weekStats(mon);
  const lastLog=Object.keys(p.log||{}).filter(d=>d<=fd(t)&&(p.log[d].sessions||[]).some(s=>s.status!=='skipped')).sort().at(-1);
  const ci=[...p.ci].filter(r=>r.date&&r.date<=fd(t)&&ciScore(r)!=null).sort((a,b)=>a.date.localeCompare(b.date)).at(-1);const tl=ci?ciTL(ci):null;
  const wl=mo=>[...Array(7).keys()].reduce((a,i)=>a+(daySRPE(fd(addD(mo,i)))||0),0);const l0=wl(mon),l1=wl(pmon);
  const {wk}=resRows();const k0=wk[fd(mon)]||0,k1=wk[fd(pmon)]||0;
  const al=[];if(tl&&tl.col==='var(--bad)')al.push(['bad','Bienestar muy por debajo de lo habitual']);else if(tl&&tl.col==='var(--warn)'&&!tl.fixed)al.push(['warn','Bienestar por debajo de lo habitual']);
  if(k1&&k0>k1*1.1)al.push(['bad',`Carrera +${r1((k0-k1)/k1*100)} % vs semana anterior`]);
  if(ws.pending)al.push(['warn',`${ws.pending} sesión${ws.pending>1?'es':''} sin registrar`]);
  if(!ci)al.push(['warn','Sin registros de bienestar']);else if(dd(pd(ci.date),t)>3)al.push(['warn',`Sin bienestar desde el ${fmtD(ci.date)}`]);
  if(!p.mesos.length)al.push(['warn','Sin programación']);
  return {p,m,w,ws,lastLog,ci,tl,l0,l1,k0,k1,al}}finally{P=keep}}
/* ---------- datos del deportista ---------- */
const BIO=p=>p.bio||{};
function ageOf(b){const m=/^(\d{4})-(\d{2})/.exec(b||'');if(!m)return null;const t=today();let a=t.getFullYear()-+m[1];if(t.getMonth()+1<+m[2])a--;return a>=0&&a<120?a:null}
function bioTxt(p){const b=BIO(p),a=ageOf(b.birth),h=N(b.height),w=N(b.weight);const imc=h&&w?w/((h/100)**2):null;
  return [a!=null?a+' años':'',h?h+' cm':'',w?r1(w)+' kg':'',imc?'IMC '+r1(imc):''].filter(Boolean).join(' · ')}
function bioCard(){const b=BIO(P),a=ageOf(b.birth);
  if(!isAdmin()){const t=bioTxt(P);return t?`<p class="small muted" style="margin:4px 0 0">${esc(t)}${b.wDate?` (peso del ${fmtD(b.wDate)})`:''}</p>`:''}
  return `<div class="sec card"><div class="row" style="align-items:end"><h3 style="margin-right:auto">Datos del deportista</h3>
   <label class="f">Nacimiento (mes y año)<input class="inp" type="month" data-b="bio.birth" value="${esc(b.birth||'')}"></label>
   <label class="f">Estatura (cm)<input class="inp" style="width:6em" inputmode="numeric" data-b="bio.height" data-t="n" value="${esc(b.height??'')}"></label>
   <label class="f">Peso (kg)<input class="inp" style="width:6em" inputmode="decimal" data-b="bio.weight" data-t="n" value="${esc(b.weight??'')}"></label>
   <label class="f">Fecha del peso<input class="inp" type="date" data-b="bio.wDate" value="${esc(b.wDate||'')}"></label>
   <div class="f" style="font-size:13px;color:var(--mut);font-weight:600">Resumen<b style="font-size:16px;color:var(--ink);min-height:40px;display:flex;align-items:center">${esc(bioTxt(P))||'—'}</b></div></div></div>`}
/* ficha de cada deportista en «Mis deportistas»: evaluación y últimas sesiones */
function athDetail(p){const keep=P;P=p;try{const t=fd(today());
  const vam=[...p.vam].filter(x=>x.date&&N(x.kmh)).sort((a,b)=>a.date.localeCompare(b.date));const v1=vam.at(-1),v0=vam.at(-2);
  const rms=[...new Set(p.vbt.map(e=>e.ex).filter(Boolean))].map(x=>{const s=rmSeries(x);return s.length?{x,l:s.at(-1),f:s[0],n:s.length}:null}).filter(Boolean).sort((a,b)=>b.l.date.localeCompare(a.l.date));
  const man={};p.manual.forEach(e=>{const k=nk(e.concept);if(!k||!e.date||N(e.value)==null)return;(man[k]=man[k]||[]).push(e)});
  const mans=Object.values(man).map(a=>{a.sort((x,y)=>x.date.localeCompare(y.date));return {l:a.at(-1),f:a[0],n:a.length}}).sort((a,b)=>b.l.date.localeCompare(a.l.date));
  const ses=[];Object.keys(p.log||{}).filter(d=>d<=t).sort().reverse().forEach(d=>(p.log[d].sessions||[]).forEach(x=>{if(STATUS[x.status])ses.push({d,x})}));
  const chg=(l,f,n,u='')=>n>1&&N(f)?` <span class="muted">(${N(l)>=N(f)?'+':''}${r1((N(l)-N(f))/Math.abs(N(f))*100)} %)</span>`:'';
  const ev=[v1?`<li><b>VAM</b> ${r1(N(v1.kmh))} km/h · ${mmss(60/N(v1.kmh))}/km <span class="muted">${fmtD(v1.date)}</span>${v0?` <span class="muted">(antes ${r1(N(v0.kmh))})</span>`:''}</li>`:'',
    ...rms.slice(0,5).map(r=>`<li><b>${esc(r.x)}</b> RM ${r1(r.l.rm)} kg${r.l.src==='vel'?' (velocidad)':''} <span class="muted">${fmtD(r.l.date)}</span>${chg(r.l.rm,r.f.rm,r.n)}</li>`),
    ...mans.slice(0,5).map(m=>`<li><b>${esc(m.l.concept)}</b> ${r2(N(m.l.value))}${m.l.unit?' '+esc(m.l.unit):''} <span class="muted">${fmtD(m.l.date)}</span>${chg(m.l.value,m.f.value,m.n)}</li>`)].filter(Boolean);
  const sl=ses.slice(0,5).map(({d,x})=>{const ld=N(x.rpe)!=null&&N(x.dur)!=null?N(x.rpe)*N(x.dur):null;return `<tr><td class="small">${fmtD(d)}</td><td class="small">${esc(x.name||DAYTYPES[x.type]||'Sesión')}</td><td class="small"><span class="tag st-${esc(x.status)}">${esc(STATUS[x.status])}</span></td><td class="n small">${N(x.rpe)??'—'}</td><td class="n small">${N(x.dur)!=null?N(x.dur)+"'":'—'}</td><td class="n small">${ld!=null?Math.round(ld)+' UA':'—'}</td></tr>`}).join('');
  return `<div class="card"><div class="row sp"><h3>${esc(p.name)}</h3><button class="btn sm" data-a="openAth" data-id="${p.id}">Abrir</button></div>
   <p class="small muted" style="margin:2px 0 8px">${esc(bioTxt(p))||'Sin datos personales (añádelos en Inicio del perfil)'}</p>
   <div class="small" style="font-weight:700;margin-bottom:4px">Evaluación</div>${ev.length?`<ul class="small" style="margin:0 0 10px;padding-left:18px;display:grid;gap:3px">${ev.join('')}</ul>`:'<p class="small muted" style="margin:0 0 10px">Sin datos de evaluación.</p>'}
   <div class="small" style="font-weight:700;margin-bottom:4px">Últimas sesiones</div>${sl?`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Sesión</th><th>Estado</th><th class="n">RPE</th><th class="n">Dur.</th><th class="n">sRPE</th></tr></thead><tbody>${sl}</tbody></table></div>`:'<p class="small muted" style="margin:0">Sin sesiones registradas.</p>'}</div>`}finally{P=keep}}
/* vista de deportista para el administrador: cambia temporalmente el rol (no se guardan cambios de programación) */
let ASATH=null;
XA.viewAs=()=>{if(ASATH){ROLE=ASATH.role;ASATH=null}else if(ROLE==='admin'&&ME){ASATH={role:ROLE,uid:ME.id};ROLE='deportista'}undoStack=[];route()};
function viewAsUI(){if(ASATH&&(!ME||ME.id!==ASATH.uid||ROLE==='admin'))ASATH=null;const admin=ROLE==='admin'||!!ASATH;
  let vb=$('#viewBtn');const rb=$('#refBtn');if(!vb&&rb){vb=document.createElement('button');vb.id='viewBtn';vb.className='tb';vb.dataset.a='viewAs';vb.title='Ver la app como la ve el deportista del perfil activo';rb.before(vb)}
  if(vb){vb.style.display=ME&&admin&&P?'':'none';vb.textContent=ASATH?'Vista administrador':'Vista deportista'}
  if(ASATH&&P){const ps=$('#profSel');if(ps)ps.style.display='';const m=$('#main');if(m&&!m.querySelector('#asBanner'))m.insertAdjacentHTML('afterbegin',`<div id="asBanner" class="card" style="margin-bottom:14px;border-color:var(--blue);display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Vista de deportista</b><span class="small muted">Así ve ${esc(P.name)} la app. En este modo no se guardan cambios de la programación.</span><button class="btn sm pri" style="margin-left:auto" data-a="viewAs">Volver a administrador</button></div>`)}}
const pct=(a,b)=>b?`${a>=b?'+':''}${r1((a-b)/b*100)} %`:'';
V.deportistas=()=>{
  const L=S.order.map(id=>S.profiles[id]).filter(Boolean).map(athSummary);
  const nAl=L.filter(x=>x.al.some(a=>a[0]==='bad')).length,nLk=L.filter(x=>x.p.linked).length;
  return `<h1>Mis deportistas</h1><p class="lead">Resumen de la semana actual (desde el lunes ${fmtD(monday(today()))}). Pulsa «Abrir» para ir al perfil. Si un deportista acaba de registrar algo, pulsa «Actualizar» arriba.</p>
  <div class="sec grid"><div class="tile"><b>${L.length}</b><span>deportistas · ${nLk} con cuenta enlazada</span></div><div class="tile"><b>${L.reduce((a,x)=>a+x.ws.done+x.ws.swap,0)}/${L.reduce((a,x)=>a+x.ws.planned,0)}</b><span>sesiones registradas esta semana (todos)</span></div><div class="tile"><b style="color:${nAl?'var(--bad)':'var(--ok)'}">${nAl}</b><span>con avisos importantes</span></div></div>
  <div class="sec scroll"><table class="t"><thead><tr><th>Deportista</th><th>Mesociclo</th><th class="n">Sesiones semana</th><th class="n">Similitud</th><th>Último entreno</th><th class="c">Bienestar</th><th class="n">Carga sRPE semana</th><th class="n">Km semana</th><th>Avisos</th><th></th></tr></thead><tbody>
  ${L.map(x=>`<tr><td><b>${esc(x.p.name)}</b>${bioTxt(x.p)?`<div class="small">${esc(bioTxt(x.p))}</div>`:''}<div class="small muted">${x.p.email?esc(x.p.email)+(x.p.linked?' · enlazada':' · sin enlazar'):'sin cuenta'}</div></td>
   <td class="small">${x.m?`${esc(x.m.name)}${x.w>=0?` · S${x.w+1}/${x.m.weeks.length}`:` · ${esc(mLabel(x.m))}`}`:'—'}</td>
   <td class="n">${x.ws.planned?`${x.ws.done+x.ws.swap}/${x.ws.planned}`:'—'}${x.ws.skip?`<div class="small muted">${x.ws.skip} no realizada${x.ws.skip>1?'s':''}</div>`:''}</td>
   <td class="n calc" style="color:${simColor(x.ws.sim)}">${x.ws.sim==null?'—':Math.round(x.ws.sim)+' %'}</td>
   <td class="small">${x.lastLog?`${fmtD(x.lastLog)} <span class="muted">(hace ${dd(pd(x.lastLog),today())} d)</span>`:'—'}</td>
   <td class="c">${x.tl?`${tlBadge(x.tl)}<div class="small muted">${fmtD(x.ci.date)}${x.tl.z!=null?` · z ${x.tl.z>=0?'+':''}${r2(x.tl.z)}`:''}</div>`:'—'}</td>
   <td class="n">${x.l0?Math.round(x.l0)+' UA':'—'}${x.l1?`<div class="small muted">${pct(x.l0,x.l1)} vs ant. (${Math.round(x.l1)})</div>`:''}</td>
   <td class="n">${x.k0?r1(x.k0)+' km':'—'}${x.k1?`<div class="small muted">${pct(x.k0,x.k1)} vs ant.</div>`:''}</td>
   <td class="small">${x.al.map(a=>`<div style="color:var(--${a[0]==='bad'?'bad':'warn'});font-weight:600">● ${esc(a[1])}</div>`).join('')||'<span style="color:var(--ok);font-weight:600">Todo en orden</span>'}</td>
   <td><button class="btn sm" data-a="openAth" data-id="${x.p.id}">Abrir</button></td></tr>`).join('')||'<tr><td colspan="10" class="muted" style="padding:16px">Aún no hay deportistas.</td></tr>'}
  </tbody></table></div>
  <div class="sec"><h2>Ficha del deportista</h2><p class="small muted" style="margin:2px 0 10px">Últimos datos de evaluación (VAM, RM de VBT y registros manuales, con el cambio desde el primero) y las 5 últimas sesiones registradas. Cambia de deportista con las flechas.</p>${fichaNav(L)}</div>
  <p class="small muted">Bienestar: último registro con su color según lo habitual de cada deportista. Carga sRPE = RPE × minutos, sumada de lunes a domingo. Los avisos de carrera usan la regla del 10 %.</p>`;
};
/* v4.01: una sola ficha con flechas para cambiar de deportista */
let FICHA_ID=null;
function fichaNav(L){if(!L.length)return '<div class="empty small">Aún no hay deportistas.</div>';let i=L.findIndex(x=>x.p.id===FICHA_ID);if(i<0)i=0;const x=L[i];
  const nav=`<div class="row fichanav" style="align-items:center;margin-bottom:8px"><button class="btn sm mv" data-a="fichaNav" data-v="${L[(i-1+L.length)%L.length].p.id}" aria-label="Deportista anterior" ${L.length<2?'disabled':''}>◀</button>
   <select class="inp" style="width:auto;max-width:100%" data-a2="fichaSel" aria-label="Elegir deportista">${L.map(y=>`<option value="${esc(y.p.id)}" ${y===x?'selected':''}>${esc(y.p.name)}</option>`).join('')}</select>
   <span class="small muted">${i+1} de ${L.length}</span><button class="btn sm mv" data-a="fichaNav" data-v="${L[(i+1)%L.length].p.id}" aria-label="Deportista siguiente" ${L.length<2?'disabled':''}>▶</button></div>`;
  return nav+athDetail(x.p)}
XA.fichaNav=d=>{FICHA_ID=d.v;render()};
document.addEventListener('change',e=>{const s=e.target.closest('select[data-a2="fichaSel"]');if(s){FICHA_ID=s.value;render()}});
XA.openAth=d=>{if(!S.profiles[d.id])return;S.active=d.id;P=S.profiles[d.id];undoStack=[];touch('__meta');go('inicio')};

function realized(){const out=[];
  Object.entries(P.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach(s=>{if(s.status==='skipped')return;(s.blocks||[]).forEach(b=>(b.items||[]).forEach(it=>{if(!it.done||!it.name)return;const load=N(it.dLoad);
    const rm=rmAt(it.name,date);const pct=N(it.dRm)??(load!=null&&rm&&it.mode!=='ce'?load/rm*100:null);if(load==null&&pct==null&&N(it.dCeE)==null&&N(it.dPv)==null)return;
    out.push({date,s,name:it.name,it,load,pct,auto:N(it.dRm)==null&&pct!=null,pv:N(it.dPv),ceE:N(it.dCeE),ceT:N(it.dCeT)})}))}));
  return out.sort((a,b)=>a.date.localeCompare(b.date))}
V.evolucion=()=>{
  const etab=P.ui.evoTab||'fuerza';const etabs=`<div class="sec chips">${[['fuerza','Fuerza'],['resistencia','Resistencia'],['manual','Manual']].map(([k,l])=>`<button class="chip ${etab===k?'on':''}" data-a="evoTab" data-v="${k}">${l}</button>`).join('')}</div>`;
  if(etab==='resistencia')return `<h1>Evolución</h1>`+etabs+V.resistencia().replace('<h1>Resistencia</h1>','<h2 class="sub-h" style="margin-top:20px">Resistencia</h2>');
  if(etab==='manual')return `<h1>Evolución</h1><p class="lead">Registra cualquier concepto con su valor a mano y sigue su evolución.</p>`+etabs+V.manual();
  const R=realized();const disp={};R.forEach(r=>{disp[nk(r.name)]=disp[nk(r.name)]||r.name});P.vbt.forEach(e=>{if(e.ex)disp[nk(e.ex)]=disp[nk(e.ex)]||e.ex});
  const withPct=[...new Set(R.filter(r=>r.pct!=null).map(r=>nk(r.name)))];
  let pick=(P.ui.evoEx||[]).filter(k=>withPct.includes(k));if(!pick.length)pick=withPct.slice(0,4);
  const allK=Object.keys(disp);const one=allK.includes(P.ui.evoOne)?P.ui.evoOne:(withPct[0]||allK[0]);
  AFTER.push(()=>lineChart($('#evoPct'),pick.map(k=>({name:disp[k],unit:' %RM',pts:R.filter(r=>nk(r.name)===k&&r.pct!=null).map(r=>[+pd(r.date),r.pct])}))));
  const ev=P.vbt.filter(e=>nk(e.ex)===one&&e.date);
  AFTER.push(()=>lineChart($('#evoLoad'),[{name:'Carga realizada',unit:' kg',pts:R.filter(r=>nk(r.name)===one&&r.load!=null).map(r=>[+pd(r.date),r.load])},{name:'Carga en evaluación',unit:' kg',color:'var(--warn)',pts:ev.filter(e=>N(e.load)!=null).map(e=>[+pd(e.date),N(e.load)])},{name:'RM estimado',unit:' kg',color:'var(--red)',dash:true,pts:ev.filter(e=>rmBest(e)!=null).map(e=>[+pd(e.date),rmBest(e)])}]));
  return `<h1>Evolución</h1><p class="lead">Lo realmente hecho (registrado en Entrenamiento), junto a las evaluaciones del mismo ejercicio.</p>${etabs}
  ${R.length?'':`<div class="empty sec">Aún no hay datos realizados. En Entrenamiento, registra una sesión desde el plan y ajusta la carga y la intensidad realizadas. Si solo anotas la carga, el %RM se calcula con el último RM evaluado en Rendimiento › Fuerza.</div>`}
  <div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr))">
   <div class="card"><h3>Intensidad realizada (%RM)</h3><div class="chips" style="margin-top:8px">${withPct.map(k=>`<button class="chip ${pick.includes(k)?'on':''}" data-a="evoPick" data-v="${esc(k)}">${esc(disp[k])}</button>`).join('')||'<span class="small muted">Sin ejercicios con %RM realizado.</span>'}</div><div class="fig"><svg id="evoPct"></svg></div>
    <div class="legend">${pick.map((k,i)=>`<span><i style="background:${COLORS[i%COLORS.length]}"></i>${esc(disp[k])}</span>`).join('')}</div></div>
   <div class="card"><div class="row sp"><h3>Carga realizada y evaluaciones</h3>${allK.length?`<select class="inp" style="width:auto" data-u="evoOne">${allK.map(k=>`<option value="${esc(k)}" ${k===one?'selected':''}>${esc(disp[k])}</option>`).join('')}</select>`:''}</div><div class="fig"><svg id="evoLoad"></svg></div>
    <div class="legend"><span><i style="background:var(--blue)"></i>Carga realizada</span><span><i style="background:var(--warn)"></i>Carga en la evaluación</span><span><i style="background:var(--red)"></i>RM estimado (evaluación)</span></div></div>
  </div>
  ${R.length?`<div class="sec"><h2>Registro de lo realizado</h2><div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Fecha</th><th>Sesión</th><th>Ejercicio</th><th>Planificado</th><th class="n">Carga real</th><th class="n">%RM real</th><th class="n">%PV real</th><th class="n">C.E. real</th></tr></thead><tbody>
  ${[...R].reverse().map(r=>`<tr><td style="white-space:nowrap"><button class="btn sm ghost" style="color:var(--blue)" data-a="calDay" data-v="${r.date}">${fmtDY(r.date)}</button></td><td>${esc(r.s.name)}</td><td><b>${esc(r.name)}</b></td><td class="small muted">${esc(planText(r.it))}</td><td class="n">${r.load==null?'—':r1(r.load)}</td><td class="n calc">${r.pct==null?'—':r1(r.pct)+(r.auto?'*':'')}</td><td class="n">${r.pv==null?'—':r.pv+' %'}</td><td class="n">${r.ceE==null?'—':`${r.ceE}(${r.ceT??'?'})`}</td></tr>`).join('')}
  </tbody></table></div><p class="small muted">* %RM calculado con la carga real y el RM estimado más reciente de ese ejercicio (Rendimiento › Fuerza).</p></div>`:''}`;
};

/* ---------- Garmin (.tcx / .gpx) ---------- */
let TR={},TRL={};
const hav=(a,b)=>{const t=Math.PI/180,dLa=(b[0]-a[0])*t,dLo=(b[1]-a[1])*t;const h=Math.sin(dLa/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dLo/2)**2;return 2*6371*Math.asin(Math.sqrt(h))};
function parseTrack(txt,name){let doc;try{doc=new DOMParser().parseFromString(txt,'application/xml')}catch(e){return null}if(doc.getElementsByTagName('parsererror').length)return null;
  const tag=(el,n)=>el.getElementsByTagNameNS('*',n)[0]?.textContent;const raw=[];const tps=doc.getElementsByTagNameNS('*','Trackpoint');
  if(tps.length){for(const tp of tps){const t=tag(tp,'Time');if(!t)continue;const dm=tag(tp,'DistanceMeters');const hb=tp.getElementsByTagNameNS('*','HeartRateBpm')[0];const hr=hb?tag(hb,'Value'):null;raw.push({t:Date.parse(t),d:dm!=null?+dm/1000:null,hr:hr?+hr:null})}}
  else{let prev=null,acc=0;for(const p of doc.getElementsByTagNameNS('*','trkpt')){const t=tag(p,'time');if(!t)continue;const ll=[+p.getAttribute('lat'),+p.getAttribute('lon')];if(prev)acc+=hav(prev,ll);prev=ll;const hr=tag(p,'hr');raw.push({t:Date.parse(t),d:acc,hr:hr?+hr:null})}}
  const v=raw.filter(x=>isFinite(x.t));if(v.length<2)return null;let ld=0;v.forEach(x=>{if(x.d==null)x.d=ld;else ld=x.d});
  const t0=v[0].t,step=Math.max(1,Math.ceil(v.length/600)),pts=[];for(let i=0;i<v.length;i+=step)pts.push([Math.round((v[i].t-t0)/1000),+v[i].d.toFixed(3),v[i].hr]);
  const L=v.at(-1),hrs=v.map(x=>x.hr).filter(Boolean);return {name,date:fd(new Date(t0)),dist:L.d,time:(L.t-t0)/60000,hr:hrs.length?hrs.reduce((a,b)=>a+b,0)/hrs.length:null,hrMax:hrs.length?Math.max(...hrs):null,pts}}
