"use strict";
function wellness(date){const i=P.ci.findIndex(r=>r.date===date);
  if(i<0)return `<div class="card"><div class="row sp"><div><h3>Bienestar del día</h3><p class="small muted" style="margin:2px 0 0">HRV, fatiga, sueño, estrés y dolor (carga interna)</p></div><button class="btn pri" data-a="ciAddDate" data-v="${date}">Registrar bienestar</button></div></div>`;
  const r=P.ci[i],b=`ci.${i}`,sc=ciScore(r);const alt=N(r.hrv)!=null?ciScore(r,!useHrv()):null;const f=(k,l,ph='SD')=>`<label class="f">${l}<input class="inp" style="width:5.5em" inputmode="decimal" data-b="${b}.${k}" data-t="n" value="${esc(r[k]??'')}" placeholder="${ph}"></label>`;
  return `<div class="card"><div class="row sp"><h3>Bienestar del día</h3><div class="row">${hrvToggle()}<span class="score" style="background:${scoreColor(sc)};${sc==null?'color:var(--mut)':''};font-size:20px">${sc==null?'SD':r2(sc)}</span>${alt!=null?`<span class="small muted">${useHrv()?'sin':'con'} HRV: ${r2(alt)}</span>`:''}</div></div>
   <div class="row" style="margin-top:10px;align-items:end">${f('hrv','HRV (opcional)','—')}${f('fatigue','Fatiga')}${f('sleepQty','Sueño cant.')}${f('sleepQual','Sueño cal.')}${f('stress','Estrés')}${f('painPre','Dolor pre')}${f('pain24','Dolor 24 h')}<label class="f" style="flex:1 1 220px">Información<input class="inp" data-b="${b}.info" value="${esc(r.info)}"></label></div></div>`}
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
  AFTER.push(()=>lineChart($('#ciChart'),ch==='score'?[{name:'Puntuación',pts:P.ci.filter(r=>r.date&&ciScore(r)!=null).map(r=>[+pd(r.date),ciScore(r)])},...(useHrv()?[{name:'Sin HRV',color:'var(--mut)',dash:true,pts:P.ci.filter(r=>r.date&&N(r.hrv)!=null&&ciScore(r,false)!=null).map(r=>[+pd(r.date),ciScore(r,false)])}]:[])]:[{name:'HRV',pts:hrvPts},{name:'Media 7 días',color:'var(--red)',pts:roll}]));
  const rows=[...P.ci].map((r,i)=>({r,i})).sort((a,b)=>(b.r.date||'').localeCompare(a.r.date||''));
  const ns=(i,k)=>`<td><input class="ti nr" style="min-width:4em" inputmode="decimal" data-b="ci.${i}.${k}" data-t="n" value="${esc(P.ci[i][k]??'')}" placeholder="SD"></td>`;
  return `<div class="sec"><h2>Resumen semanal</h2><div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Semana</th><th class="n">Registradas / planif.</th><th class="n">No realizadas</th><th class="n">Sin registrar</th><th class="n">Similitud media</th><th class="n">Carga sRPE (UA)</th><th class="n">Monotonía</th><th class="n">Tensión</th><th class="n">Km carrera</th></tr></thead><tbody>${rowsW}</tbody></table></div>
   <p class="small muted">Carga sRPE = RPE × minutos de cada sesión, sumada por semana. Monotonía = media diaria ÷ desviación estándar de los 7 días; tensión = carga semanal × monotonía (Foster).</p></div>
  <div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
   <div class="card"><div class="row sp"><h3>Bienestar</h3>${hrvToggle()}<div class="seg">${[['score','Puntuación'],['hrv','HRV y media 7 días']].map(([k,l])=>`<button class="pend ${ch===k?'on':''}" data-a="ciChart" data-v="${k}">${l}</button>`).join('')}</div></div><div class="fig"><svg id="ciChart"></svg></div></div>
   <div class="card"><h3>Cómo se calcula la puntuación</h3><p class="small" style="margin:8px 0">((HRV × 0,12 + sueño total) / 2) − (fatiga + estrés + dolor pre) / 3,5</p><p class="small muted" style="margin:0">Sueño total = (cantidad + calidad) / 2. La HRV es opcional: si no se indica, o si desmarcas «Incluir HRV», se usa solo el sueño: sueño total − (fatiga + estrés + dolor pre) / 3,5. Si falta el sueño, la fatiga, el estrés o el dolor previo, queda SD. <span class="score" style="background:var(--ok)">≥7</span> <span class="score" style="background:var(--warn)">5,5–7</span> <span class="score" style="background:var(--bad)">&lt;5,5</span></p><p class="small muted">Para la HRV conviene mirar la media de 7 días más que el valor de un día suelto.</p></div></div>
  <div class="sec scroll"><table class="t"><thead><tr><th>Fecha</th><th>Día</th><th class="n">HRV</th><th class="n">Fatiga</th><th class="n">Sueño cant.</th><th class="n">Sueño cal.</th><th class="n">Sueño total</th><th class="n">Estrés</th><th class="n">Dolor pre</th><th class="n">Dolor 24 h</th><th class="c">Puntuación</th><th class="n">${useHrv()?'Sin HRV':'Con HRV'}</th><th>Sesiones</th><th class="n">sRPE UA</th><th>Info</th><th></th></tr></thead><tbody>
  ${rows.map(({r,i})=>{const sc=ciScore(r);const alt=N(r.hrv)!=null?ciScore(r,!useHrv()):null;const st=N(r.sleepQty)!=null&&N(r.sleepQual)!=null?(N(r.sleepQty)+N(r.sleepQual))/2:null;const ds=r.date?dayStatus(r.date):[];const ua=r.date?daySRPE(r.date):null;
   return `<tr><td><input class="ti" type="date" data-b="ci.${i}.date" value="${esc(r.date)}"></td><td class="muted">${r.date?WD[pd(r.date).getDay()]:''}</td><td><input class="ti nr" style="min-width:4em" inputmode="decimal" data-b="ci.${i}.hrv" data-t="n" value="${esc(r.hrv??'')}" placeholder="—"></td>${ns(i,'fatigue')}${ns(i,'sleepQty')}${ns(i,'sleepQual')}<td class="n calc">${r1(st)}</td>${ns(i,'stress')}${ns(i,'painPre')}${ns(i,'pain24')}
   <td class="c"><span class="score" style="background:${scoreColor(sc)};${sc==null?'color:var(--mut)':''}">${sc==null?'SD':r2(sc)}</span></td><td class="n muted">${alt==null?'—':r2(alt)}</td><td class="small">${ds.length?ds.map(x=>`<span class="pill ${x.cls}">${esc(x.lab)}</span>`).join(' '):esc([r.done,r.mod].filter(Boolean).join(' · '))}</td><td class="n">${ua==null?'—':Math.round(ua)}</td>
   <td><input class="ti xw" data-b="ci.${i}.info" value="${esc(r.info)}"></td><td><button class="btn sm ghost" data-a="ciDel" data-i="${i}" aria-label="Eliminar">✕</button></td></tr>`}).join('')||'<tr><td colspan="16" class="muted" style="padding:16px">Sin registros.</td></tr>'}
  </tbody></table></div>`;
};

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
  ${R.length?'':`<div class="empty sec">Aún no hay datos realizados. En Entrenamiento, registra una sesión desde el plan y ajusta la carga y la intensidad realizadas. Si solo anotas la carga, el %RM se calcula con el último RM evaluado en Valoraciones › VBT.</div>`}
  <div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr))">
   <div class="card"><h3>Intensidad realizada (%RM)</h3><div class="chips" style="margin-top:8px">${withPct.map(k=>`<button class="chip ${pick.includes(k)?'on':''}" data-a="evoPick" data-v="${esc(k)}">${esc(disp[k])}</button>`).join('')||'<span class="small muted">Sin ejercicios con %RM realizado.</span>'}</div><div class="fig"><svg id="evoPct"></svg></div>
    <div class="legend">${pick.map((k,i)=>`<span><i style="background:${COLORS[i%COLORS.length]}"></i>${esc(disp[k])}</span>`).join('')}</div></div>
   <div class="card"><div class="row sp"><h3>Carga realizada y evaluaciones</h3>${allK.length?`<select class="inp" style="width:auto" data-u="evoOne">${allK.map(k=>`<option value="${esc(k)}" ${k===one?'selected':''}>${esc(disp[k])}</option>`).join('')}</select>`:''}</div><div class="fig"><svg id="evoLoad"></svg></div>
    <div class="legend"><span><i style="background:var(--blue)"></i>Carga realizada</span><span><i style="background:var(--warn)"></i>Carga en la evaluación</span><span><i style="background:var(--red)"></i>RM estimado (evaluación)</span></div></div>
  </div>
  ${R.length?`<div class="sec"><h2>Registro de lo realizado</h2><div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Fecha</th><th>Sesión</th><th>Ejercicio</th><th>Planificado</th><th class="n">Carga real</th><th class="n">%RM real</th><th class="n">%PV real</th><th class="n">C.E. real</th></tr></thead><tbody>
  ${[...R].reverse().map(r=>`<tr><td style="white-space:nowrap"><button class="btn sm ghost" style="color:var(--blue)" data-a="calDay" data-v="${r.date}">${fmtDY(r.date)}</button></td><td>${esc(r.s.name)}</td><td><b>${esc(r.name)}</b></td><td class="small muted">${esc(planText(r.it))}</td><td class="n">${r.load==null?'—':r1(r.load)}</td><td class="n calc">${r.pct==null?'—':r1(r.pct)+(r.auto?'*':'')}</td><td class="n">${r.pv==null?'—':r.pv+' %'}</td><td class="n">${r.ceE==null?'—':`${r.ceE}(${r.ceT??'?'})`}</td></tr>`).join('')}
  </tbody></table></div><p class="small muted">* %RM calculado con la carga real y el RM estimado más reciente de ese ejercicio (Valoraciones › VBT).</p></div>`:''}`;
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
