"use strict";
function attachTrack(e,tr){if(e.trk)dropTrack(e.trk);const id=uid();TR[id]=tr.pts;saveTrack(id);e.trk=id;e.tot={dist:+tr.dist.toFixed(2),time:tr.time,speed:tr.time?tr.dist/(tr.time/60):null,hr:tr.hr};if(N(e.rHrMax)==null&&tr.hrMax&&etype(e)==='hiit')e.rHrMax=tr.hrMax;e.done=true}
async function importToTask(path,file){const tr=parseTrack(await file.text(),file.name);if(!tr){garminErr();return}snap();attachTrack(getP(P,path),tr);commit()}
const garminErr=()=>modal('No se pudo importar',`<p>No se ha reconocido el archivo. Desde Garmin Connect (web), abre la actividad › icono de engranaje › «Exportar a TCX» (o GPX).</p>`,[{l:'Vale',pri:true}]);
async function importFiles(files){const got=[];for(const f of files){try{const tr=parseTrack(await f.text(),f.name);if(tr)got.push(tr)}catch(e){console.error(e)}}if(!got.length){garminErr();return}
  snap();got.forEach(tr=>{let target=null;(P.log[tr.date]?.sessions||[]).forEach(s=>{if(s.status==='skipped')return;(s.blocks||[]).forEach(b=>(b.endu||[]).forEach(e=>{if(!target&&!e.trk)target=e}))});
    if(!target){const e=newTask('carrera');addLog(tr.date,{id:uid(),planRef:null,status:'extra',name:'Carrera (Garmin)',type:'resistencia',blocks:[{id:uid(),cat:'resistencia',org:'vertical',name:'',rIn:'',rOut:'',items:[],endu:[e]}],rpe:null,dur:Math.round(tr.time),note:''});target=e}
    attachTrack(target,tr)});
  P.ui.resChart='cmp';P.ui.cmpSel=null;commit()}
function trackCard(){return ''}

V.manual=()=>{
  const disp={},unit={};P.manual.forEach(e=>{const k=nk(e.concept);if(!k)return;disp[k]=disp[k]||e.concept;if(e.unit&&!unit[k])unit[k]=e.unit});const keys=Object.keys(disp);
  const today_=fd(today());
  const cards=keys.map((k,ci)=>{const ents=P.manual.map((e,i)=>({e,i})).filter(x=>nk(x.e.concept)===k).sort((a,b)=>(b.e.date||'').localeCompare(a.e.date||''));
    const num=ents.filter(x=>x.e.date&&N(x.e.value)!=null).map(x=>x.e).sort((a,b)=>a.date.localeCompare(b.date));const u=unit[k]||'';
    const f=num.length?N(num[0].value):null,l=num.length?N(num.at(-1).value):null;
    if(num.length)AFTER.push(()=>lineChart($('#manC'+ci),[{name:disp[k],unit:u?' '+u:'',pts:num.map(e=>[+pd(e.date),N(e.value)])}]));
    return `<div class="card"><div class="row sp"><h3>${esc(disp[k])}${u?` <span class="small muted" style="font-weight:500">(${esc(u)})</span>`:''}</h3><span class="small muted">${num.length} registro${num.length===1?'':'s'}${l!=null?` · último <b style="color:var(--ink)">${r2(l)} ${esc(u)}</b>`:''}${num.length>1&&f?` · ${(l>=f?'+':'')+r1((l-f)/Math.abs(f)*100)} % desde el primero`:''}</span></div>
     ${num.length?`<div class="fig" style="min-height:200px"><svg id="manC${ci}"></svg></div>`:''}
     <div class="row" style="margin-top:8px;align-items:end"><label class="f">Fecha<input class="inp" type="date" id="mqD${ci}" value="${today_}"></label><label class="f">Nuevo valor${u?' ('+esc(u)+')':''}<input class="inp" style="width:7em" id="mqV${ci}" inputmode="decimal"></label><label class="f" style="flex:1 1 160px">Nota<input class="inp" id="mqN${ci}"></label><button class="btn pri" data-a="manAddTo" data-k="${esc(k)}" data-i="${ci}">+ Añadir valor</button></div>
     <details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:600">Ver y editar los registros (${ents.length})</summary><div class="scroll"><table class="t" style="margin-top:6px"><thead><tr><th>Fecha</th><th class="n">Valor</th><th>Nota</th><th></th></tr></thead><tbody>
     ${ents.map(({e,i})=>`<tr><td><input class="ti" type="date" data-b="manual.${i}.date" value="${esc(e.date)}"></td><td><input class="ti nr" inputmode="decimal" data-b="manual.${i}.value" data-t="n" value="${esc(e.value??'')}"></td><td><input class="ti xw" data-b="manual.${i}.note" value="${esc(e.note)}"></td><td><button class="btn sm ghost" data-a="manDel" data-i="${i}" aria-label="Eliminar">✕</button></td></tr>`).join('')}
     </tbody></table></div><p class="small muted" style="margin:6px 0 0">Para cambiar el nombre o la unidad de todo el concepto: <button class="btn sm ghost" data-a="manRename" data-k="${esc(k)}">Renombrar concepto…</button></p></details></div>`}).join('');
  return `<div class="sec card"><h3>Nuevo concepto</h3><p class="small muted" style="margin:2px 0 0">Para añadir más datos a un concepto que ya existe, usa «+ Añadir valor» en su tarjeta.</p><div class="row" style="margin-top:10px;align-items:end">
    <label class="f" style="flex:1 1 200px">Concepto<input class="inp" id="mnC" list="manList" placeholder="Peso corporal, CMJ, dolor…"></label>
    <label class="f">Unidad<input class="inp" style="width:6em" id="mnU" placeholder="kg, cm…"></label>
    <label class="f">Fecha<input class="inp" type="date" id="mnDate" value="${today_}"></label>
    <label class="f">Primer valor<input class="inp" style="width:7em" id="mnV" inputmode="decimal"></label>
    <label class="f" style="flex:1 1 160px">Nota<input class="inp" id="mnN"></label>
    <button class="btn pri" data-a="manAdd">Crear</button></div></div>
  ${keys.length?`<div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr))">${cards}</div>`:'<div class="empty sec">Aún no hay conceptos. Crea el primero arriba.</div>'}
  <datalist id="manList">${Object.values(disp).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
};
XA.manAddTo=d=>{const i=d.i,k=d.k;const v=N(($('#mqV'+i).value||'').replace(',','.'));if(v==null){$('#mqV'+i).focus();return}const ex=P.manual.find(e=>nk(e.concept)===k);if(!ex)return;
  mut(()=>P.manual.push({id:uid(),date:$('#mqD'+i).value||fd(today()),concept:ex.concept,value:v,unit:ex.unit||'',note:$('#mqN'+i).value}))};
XA.manRename=d=>{const ex=P.manual.find(e=>nk(e.concept)===d.k);if(!ex)return;const u=(P.manual.find(e=>nk(e.concept)===d.k&&e.unit)||{}).unit||'';
  modal('Renombrar concepto',`<label class="f">Nombre<input class="inp" id="rnC" value="${esc(ex.concept)}"></label><label class="f">Unidad<input class="inp" id="rnU" value="${esc(u)}"></label>`,[{l:'Cancelar'},{l:'Guardar',pri:true,f:r=>{const c=r.querySelector('#rnC').value.trim(),uu=r.querySelector('#rnU').value.trim();if(!c)return false;mut(()=>P.manual.forEach(e=>{if(nk(e.concept)===d.k){e.concept=c;e.unit=uu}}))}}])};

V.valoraciones=()=>{
  const sub=P.ui.valTab||'vam';
  const head=`<h1>Valoraciones</h1><p class="lead">Pruebas de VAM con su tabla de ritmos y registros VBT con estimación del RM.</p><div class="sec chips"><button class="chip ${sub==='vam'?'on':''}" data-a="valTab" data-v="vam">VAM</button><button class="chip ${sub==='vbt'?'on':''}" data-a="valTab" data-v="vbt">VBT</button></div>`;
  if(sub==='vam'){
    const tests=[...P.vam].map((t,i)=>({t,i})).sort((a,b)=>(b.t.date||'').localeCompare(a.t.date||''));
    const sel=P.vam.find(x=>x.id===P.ui.vamSel)||tests[0]?.t;const k=N(sel?.kmh);
    AFTER.push(()=>{const el=$('#vamChart');if(el)lineChart(el,[{name:'VAM',pts:P.vam.filter(x=>x.date&&N(x.kmh)).map(x=>[+pd(x.date),N(x.kmh)])}],{unit:' km/h'})});
    return head+`<div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))">
     <div class="card"><div class="row sp"><h3>Pruebas</h3><button class="btn sm pri" data-a="vamAdd">+ Prueba</button></div>
      <table class="t" style="margin-top:8px"><thead><tr><th></th><th>Fecha</th><th class="n">VAM km/h</th><th>Prueba / nota</th><th></th></tr></thead><tbody>
      ${tests.map(({t,i})=>`<tr><td><input type="radio" name="vs" style="width:18px;height:18px" data-a="vamSel" data-id="${t.id}" ${sel&&t.id===sel.id?'checked':''} aria-label="Usar esta prueba"></td><td><input class="ti" type="date" data-b="vam.${i}.date" value="${esc(t.date)}"></td><td><input class="ti nr" inputmode="decimal" data-b="vam.${i}.kmh" data-t="n" value="${esc(t.kmh??'')}"></td><td><input class="ti w" data-b="vam.${i}.note" value="${esc(t.note)}"></td><td><button class="btn sm ghost" data-a="vamDel" data-i="${i}">✕</button></td></tr>`).join('')||'<tr><td colspan="5" class="muted" style="padding:12px">Sin pruebas.</td></tr>'}
      </tbody></table>${P.vam.filter(x=>x.date).length>1?'<div class="fig" style="min-height:180px;margin-top:10px"><svg id="vamChart"></svg></div>':''}</div>
     <div class="card"><h3>Prueba seleccionada</h3>${k?`<div class="row" style="margin-top:8px;align-items:baseline;gap:18px"><div><div class="vam-big">${r1(k)}</div><div class="muted">km/h</div></div><div><div class="vam-big">${mmss(60/k)}</div><div class="muted">min/km</div></div></div><p class="small muted">${esc(sel.note||'')} ${sel.date?'· '+fmtDY(sel.date):''}</p>`:'<p class="muted">Introduce una VAM en km/h.</p>'}</div></div>
     ${k?`<div class="sec"><h2>Ritmos por % de VAM</h2><div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>% VAM</th><th class="n">km/h</th><th class="n">min/km</th>${SPLITS.map(s=>`<th class="n">${s} m</th>`).join('')}</tr></thead><tbody>
     ${VAM_PCTS.map(p=>{const v=k*p/100,pace=60/v;return `<tr style="${p===100?'font-weight:700':''}"><td><b>${p} %</b></td><td class="n">${r1(v)}</td><td class="n calc">${mmss(pace)}</td>${SPLITS.map(s=>`<td class="n">${mmss(pace*s/1000)}</td>`).join('')}</tr>`}).join('')}
     </tbody></table></div><p class="small muted">Tiempo de paso = ritmo (min/km) × distancia, igual que en la hoja VAM.</p></div>`:''}`;
  }
  const exs=[...new Set(P.vbt.map(e=>e.ex).filter(Boolean))];
  const pick=(P.ui.vbtEx||[]).filter(x=>exs.includes(x));const shown=pick.length?pick:exs.slice(0,3);
  if(exs.length)AFTER.push(()=>lineChart($('#vbtChart'),shown.map(x=>({name:x,pts:vbtRM(x).map(r=>[+pd(r.date),r.rm])})),{unit:' kg'}));
  const today_=fd(today());
  const lvBlock=(x,ci)=>{const pf=lvLatest(x);const mk=mvtKey(x),mvt=vbtMvt(x);
    const mvtIn=`<label class="f">VMT (velocidad en el RM, m/s)<input class="inp" style="width:6em" inputmode="decimal" data-b="vbtMvt.${mk}" data-t="n" value="${esc(mvt??'')}" placeholder="p. ej. 0,30"></label>`;
    if(!pf)return `<div class="small muted" style="margin-top:8px">Perfil carga-velocidad: registra la velocidad media de al menos 2 cargas distintas el mismo día (a mano o con el CSV del encoder).</div><div class="row" style="margin-top:6px">${mvtIn}</div>`;
    const rmV=mvt!=null?(mvt-pf.a)/pf.b:null;const lo=Math.min(...pf.pts.map(p=>p[0])),hi=Math.max(rmV||0,...pf.pts.map(p=>p[0]));
    AFTER.push(()=>lineChart($('#lvC'+ci),[{name:'Mejor repetición',unit:' m/s',noLine:true,pts:pf.pts},{name:'Recta',unit:' m/s',color:'var(--red)',dash:true,pts:[[lo*0.9,pf.a+pf.b*lo*0.9],[hi,pf.a+pf.b*hi]]}],{xfmt:v=>r1(v)+' kg'}));
    return `<div style="margin-top:10px;padding:10px 12px;background:var(--bg2,#f6f5f2);border-radius:10px"><div class="row sp"><b>Perfil carga-velocidad · ${fmtDY(pf.date)}</b><span class="small muted">${pf.n} cargas · R² ${r2(pf.r2)}${pf.r2<0.9?' <b style="color:var(--warn)">(ajuste flojo)</b>':''}</span></div>
     <p class="small" style="margin:4px 0">v = ${r2(pf.a)} ${pf.b<0?'−':'+'} ${Math.abs(pf.b).toFixed(4).replace('.',',')} × carga · carga a velocidad 0 ≈ ${r1(pf.L0)} kg${rmV?` · <b>RM estimado ≈ ${r1(rmV)} kg</b> (VMT ${r2(mvt)} m/s)`:' · indica la VMT para estimar el RM'}</p>
     <div class="fig" style="min-height:180px"><svg id="lvC${ci}"></svg></div>
     ${rmV?`<p class="small muted" style="margin:4px 0 0">Velocidad esperada: ${[50,60,70,80,90].map(p=>`${p} % → ${r2(pf.a+pf.b*rmV*p/100)} m/s (${r1(rmV*p/100)} kg)`).join(' · ')}</p>`:''}
     <div class="row" style="margin-top:6px">${mvtIn}</div></div>`};
  const cards=exs.map((x,ci)=>{const ents=P.vbt.map((e,i)=>({e,i})).filter(o=>o.e.ex===x).sort((a,b)=>(b.e.date||'').localeCompare(a.e.date||'')||(N(b.e.load)??0)-(N(a.e.load)??0));
    const rms=vbtRM(x);const f=rms[0],l=rms.at(-1),best=rms.length?Math.max(...rms.map(r=>r.rm)):null;
    const qi=(id,l,w,ph='')=>`<label class="f">${l}<input class="inp" style="width:${w}" id="${id}${ci}" inputmode="decimal" placeholder="${ph}"></label>`;
    return `<div class="card"><div class="row sp"><h3>${esc(x)}</h3><span class="small muted">${ents.length} registro${ents.length===1?'':'s'}${l?` · RM actual <b style="color:var(--ink)">${r1(l.rm)} kg</b> (${fmtD(l.date)})`:''}${rms.length>1?` · ${l.rm>=f.rm?'+':''}${r1((l.rm-f.rm)/f.rm*100)} % desde el primero · mejor ${r1(best)}`:''}</span></div>
     ${lvBlock(x,ci)}
     <div class="row" style="margin-top:8px;align-items:end"><label class="f">Fecha<input class="inp" type="date" id="vqD${ci}" value="${today_}"></label>${qi('vqL','Carga kg','5.5em')}${qi('vqV','Vel. media m/s','5.5em')}${qi('vqI','% int.','4.5em')}${qi('vqP','% PV','4.5em')}${qi('vqE','Reps ef.','4.5em')}${qi('vqT','Reps tot.','4.5em')}<button class="btn pri" data-a="vbtAddTo" data-x="${esc(x)}" data-i="${ci}">+ Añadir registro</button></div>
     <details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:600">Ver y editar los registros (${ents.length})</summary><div class="scroll"><table class="t" style="margin-top:6px"><thead><tr><th>Fecha</th><th class="n">Carga kg</th><th class="n">Vel. media</th><th class="n">% int.</th><th class="n">% PV</th><th class="n">Reps ef.</th><th class="n">Reps tot.</th><th class="n">RM (carga/%)</th><th class="n">RM (Epley)</th><th></th></tr></thead><tbody>
     ${ents.map(({e,i})=>{const b=`vbt.${i}`;return `<tr><td><input class="ti" type="date" data-b="${b}.date" value="${esc(e.date)}"></td>${['load','vel','int','pv','repE','repT'].map(k=>`<td><input class="ti nr" inputmode="decimal" data-b="${b}.${k}" data-t="n" value="${esc(e[k]??'')}"></td>`).join('')}<td class="n calc">${r1(rmFromInt(e))}</td><td class="n calc">${r1(rmFromReps(e))}</td><td><button class="btn sm ghost" data-a="vbtDel" data-i="${i}" aria-label="Eliminar">✕</button></td></tr>`}).join('')}
     </tbody></table></div><p class="small muted" style="margin:6px 0 0"><button class="btn sm ghost" data-a="vbtRename" data-x="${esc(x)}">Renombrar ejercicio…</button></p></details></div>`}).join('');
  return head+`<div class="sec card"><div class="row sp"><h3>Nuevo ejercicio</h3><label class="btn" style="cursor:pointer"><input type="file" id="vbtCsv" accept=".csv,.txt" style="position:absolute;opacity:0;width:1px;height:1px">Importar CSV del encoder (ADR u otro)</label></div><p class="small muted" style="margin:2px 0 0">Para añadir datos a un ejercicio que ya existe, usa «+ Añadir registro» en su tarjeta.</p><div class="row" style="margin-top:10px;align-items:end">
   <label class="f">Fecha<input class="inp" type="date" id="nvDate" value="${today_}"></label>
   <label class="f">Ejercicio<input class="inp" style="width:12em" id="nvEx" list="vbtList"></label>
   <label class="f">Carga (kg)<input class="inp" style="width:6em" id="nvLoad" inputmode="decimal"></label>
   <label class="f">Vel. media (m/s)<input class="inp" style="width:6em" id="nvVel" inputmode="decimal"></label>
   <label class="f">% intensidad<input class="inp" style="width:6em" id="nvInt" inputmode="decimal"></label>
   <label class="f">% PV<input class="inp" style="width:5em" id="nvPv" inputmode="decimal"></label>
   <label class="f">Reps efectivas<input class="inp" style="width:6em" id="nvE" inputmode="numeric"></label>
   <label class="f">Reps totales<input class="inp" style="width:6em" id="nvT" inputmode="numeric"></label>
   <button class="btn pri" data-a="vbtAdd">Crear</button></div></div>
  ${exs.length?`<div class="sec card"><h3>RM estimado en el tiempo</h3><div class="chips" style="margin-top:8px">${exs.map(x=>`<button class="chip ${shown.includes(x)?'on':''}" data-a="vbtPick" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div><div class="fig"><svg id="vbtChart"></svg></div>
    <div class="legend">${shown.map((x,i)=>`<span><i style="background:${COLORS[i%COLORS.length]}"></i>${esc(x)}</span>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">RM estimado = carga ÷ % de intensidad; si no hay % de intensidad, Epley: carga × (1 + reps totales / 30); y si hay perfil carga-velocidad y VMT: (VMT − a) ÷ b. Si un día hay varios registros del mismo ejercicio se toma el RM más alto (el test directo tiene prioridad sobre la velocidad). Este RM es el que usa la programación para sugerir cargas.</p></div>
   <div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr))">${cards}</div>`:'<div class="empty sec">Aún no hay ejercicios. Crea el primero o importa un CSV del encoder.</div>'}
  <datalist id="vbtList">${[...new Set([...exs,...P.mesos.flatMap(m=>m.main.map(e=>e.name))].filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
};
/* VBT: RM por día, añadir a un ejercicio existente, renombrar */
/* perfil carga-velocidad: recta v = a + b·carga con la mejor repetición de cada carga del día */
const mvtKey=x=>nk(x).replace(/[^a-z0-9]+/g,'_');
const vbtMvt=x=>N((P.vbtMvt||{})[mvtKey(x)]);
function lvDay(x,date){const k=nk(x),by={};P.vbt.forEach(e=>{if(nk(e.ex)!==k||e.date!==date||N(e.load)==null||N(e.vel)==null)return;const L=N(e.load);if(by[L]==null||N(e.vel)>by[L])by[L]=N(e.vel)});return Object.entries(by).map(([L,v])=>[+L,v]).sort((a,b)=>a[0]-b[0])}
function lvFit(pts){if(pts.length<2)return null;const n=pts.length,mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n;let sxx=0,sxy=0,syy=0;pts.forEach(([x,y])=>{sxx+=(x-mx)**2;sxy+=(x-mx)*(y-my);syy+=(y-my)**2});if(!sxx)return null;const b=sxy/sxx;if(!(b<0))return null;const a=my-b*mx;return {a,b,r2:syy?sxy*sxy/(sxx*syy):1,n,L0:-a/b,pts}}
function lvProfiles(x){const k=nk(x);const ds=[...new Set(P.vbt.filter(e=>nk(e.ex)===k&&e.date&&N(e.vel)!=null&&N(e.load)!=null).map(e=>e.date))].sort();return ds.map(d=>{const f=lvFit(lvDay(x,d));return f?{date:d,...f}:null}).filter(Boolean)}
function lvLatest(x,date){const ps=lvProfiles(x);let r=null;for(const p of ps)if(!date||p.date<=date)r=p;return r}
/* RM por día de un ejercicio: test (carga/% o Epley) y, si hay VMT, estimación por velocidad */
function rmSeries(name){const k=nk(name),by={};P.vbt.forEach(e=>{if(nk(e.ex)!==k||!e.date)return;const r=rmBest(e);if(r!=null&&(!by[e.date]||r>by[e.date].rm))by[e.date]={date:e.date,rm:r,src:'test'}});
  const mvt=vbtMvt(name);if(mvt!=null)lvProfiles(name).forEach(p=>{const rm=(mvt-p.a)/p.b;if(rm>0&&!by[p.date])by[p.date]={date:p.date,rm,src:'vel'}});
  return Object.values(by).sort((a,b)=>a.date.localeCompare(b.date))}
function rmInfo(name,date){const s=rmSeries(name);let r=null;for(const e of s)if(e.date<=date)r=e;return r||s[0]||null}
const vbtRM=x=>rmSeries(x);
XA.useLoad=d=>mut(()=>{getP(P,d.p).load=String(d.v)});
const vbtNum=id=>{const el=$(id);return el?N(String(el.value).replace(',','.')):null};
XA.vbtAdd=()=>{const ex=$('#nvEx').value.trim();if(!ex){$('#nvEx').focus();return}
  mut(()=>P.vbt.push({id:uid(),date:$('#nvDate').value||fd(today()),ex,load:vbtNum('#nvLoad'),vel:vbtNum('#nvVel'),int:vbtNum('#nvInt'),pv:vbtNum('#nvPv'),repE:vbtNum('#nvE'),repT:vbtNum('#nvT')}))};
XA.vbtAddTo=d=>{const i=d.i,g=k=>vbtNum('#'+k+i);const rec={id:uid(),date:$('#vqD'+i).value||fd(today()),ex:d.x,load:g('vqL'),vel:g('vqV'),int:g('vqI'),pv:g('vqP'),repE:g('vqE'),repT:g('vqT')};
  if([rec.load,rec.vel,rec.int,rec.pv,rec.repE,rec.repT].every(v=>v==null)){$('#vqL'+i).focus();return}mut(()=>P.vbt.push(rec))};
XA.vbtRename=d=>modal('Renombrar ejercicio',`<label class="f">Nombre<input class="inp" id="rnX" value="${esc(d.x)}"></label>`,[{l:'Cancelar'},{l:'Guardar',pri:true,f:r=>{const n=r.querySelector('#rnX').value.trim();if(!n)return false;mut(()=>P.vbt.forEach(e=>{if(e.ex===d.x)e.ex=n}))}}]);
/* importación CSV de encoders (ADR, Vitruve, etc.) */
function parseCSV(txt){txt=txt.replace(/^﻿/,'');const first=txt.split(/\r?\n/).find(l=>l.trim())||'';const cnt=c=>(first.match(new RegExp('\\'+c,'g'))||[]).length;
  const sep=[';',',','\t'].sort((a,b)=>cnt(b)-cnt(a))[0];const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<txt.length;i++){const ch=txt[i];if(q){if(ch==='"'){if(txt[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}else if(ch==='"')q=true;else if(ch===sep){row.push(cur);cur=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;row.push(cur);cur='';if(row.some(c=>c.trim()))rows.push(row.map(c=>c.trim()));row=[]}else cur+=ch}
  row.push(cur);if(row.some(c=>c.trim()))rows.push(row.map(c=>c.trim()));return rows}
const csvNum=v=>{v=String(v??'').trim().replace(/\s/g,'');if(!v)return null;if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(v))v=v.replace(/\./g,'');v=v.replace(',','.').replace(/[^\d.\-]/g,'');return v===''||isNaN(+v)?null:+v};
function csvDate(v){v=String(v||'').trim();let m;if((m=v.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/)))return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  if((m=v.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/))){let y=+m[3];if(y<100)y+=2000;return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}const d=new Date(v);return isNaN(d)?null:fd(d)}
const CSVF=[['date','Fecha',/fecha|date|d[ií]a|day|time/i],['ex','Ejercicio',/ejerc|exerc|movim|lift/i],['load','Carga (kg)',/carga|load|peso|weight|kg/i],['vel','Velocidad media (m/s)',/(vel|veloc|speed).*(media|mean|avg|prom)|mean.*vel|^mv$|^v\.?\s?media|mcv|mpv/i],['set','Serie',/serie|^set/i],['rep','Repetición',/^rep|repet/i]];
let CSVDATA=null;
async function vbtCsvOpen(file){const rows=parseCSV(await file.text());if(rows.length<2){modal('No se pudo leer el CSV','<p>El archivo no tiene filas de datos.</p>',[{l:'Vale',pri:true}]);return}
  const hdr=rows[0],data=rows.slice(1);CSVDATA={hdr,data,name:file.name};
  const guess=f=>{const re=CSVF.find(x=>x[0]===f)[2];let i=hdr.findIndex(h=>re.test(h));if(f==='load'&&i>=0&&/vel/i.test(hdr[i]))i=-1;return i};
  const sel=(f,l)=>{const g=guess(f);return `<label class="f">${l}<select class="inp" id="cm_${f}"><option value="-1">— No está en el archivo —</option>${hdr.map((h,i)=>`<option value="${i}" ${i===g?'selected':''}>${esc(h||'Columna '+(i+1))}</option>`).join('')}</select></label>`};
  const prev=`<div class="scroll" style="max-height:180px;overflow:auto"><table class="t"><thead><tr>${hdr.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${data.slice(0,5).map(r=>`<tr>${r.map(c=>`<td class="small">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  modal('Importar CSV del encoder',`<p class="small muted" style="margin:0">${esc(file.name)} · ${data.length} filas. Indica qué columna corresponde a cada dato (las he intentado reconocer solas).</p>${prev}
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">${CSVF.map(([f,l])=>sel(f,l)).join('')}</div>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px"><label class="f">Ejercicio (si no viene en el archivo)<input class="inp" id="cm_exTxt" list="vbtList" placeholder="Sentadilla"></label><label class="f">Fecha (si no viene en el archivo)<input class="inp" type="date" id="cm_dTxt" value="${fd(today())}"></label></div>
   <label class="row small" style="gap:6px;font-weight:600"><input type="checkbox" class="ck" id="cm_best" checked>Guardar solo la mejor repetición (mayor velocidad media) de cada carga y día</label>`,
   [{l:'Cancelar'},{l:'Importar',pri:true,f:r=>vbtCsvImport(r)}])}
function vbtCsvImport(r){const c=f=>+r.querySelector('#cm_'+f).value;const exT=r.querySelector('#cm_exTxt').value.trim(),dT=r.querySelector('#cm_dTxt').value,best=r.querySelector('#cm_best').checked;
  if(c('load')<0&&c('vel')<0){alertTxt(r,'Elige al menos la columna de carga o la de velocidad.');return false}if(c('ex')<0&&!exT){alertTxt(r,'Indica el ejercicio.');return false}
  let recs=CSVDATA.data.map(row=>({date:c('date')>=0?csvDate(row[c('date')]):dT,ex:c('ex')>=0?row[c('ex')]:exT,load:c('load')>=0?csvNum(row[c('load')]):null,vel:c('vel')>=0?csvNum(row[c('vel')]):null})).filter(x=>x.ex&&x.date&&(x.load!=null||x.vel!=null));
  if(best){const by={};recs.forEach(x=>{const k=x.date+'|'+nk(x.ex)+'|'+x.load;if(!by[k]||(x.vel??-1)>(by[k].vel??-1))by[k]=x});recs=Object.values(by)}
  if(!recs.length){alertTxt(r,'No se ha encontrado ninguna fila válida con esas columnas.');return false}
  const names={};P.vbt.forEach(e=>{if(e.ex)names[nk(e.ex)]=e.ex});
  mut(()=>recs.forEach(x=>P.vbt.push({id:uid(),date:x.date,ex:names[nk(x.ex)]||x.ex,load:x.load,vel:x.vel!=null?+x.vel.toFixed(3):null,int:null,pv:null,repE:null,repT:null,src:'csv'})));
  setTimeout(()=>modal('CSV importado',`<p>Se han añadido ${recs.length} registro${recs.length>1?'s':''} a VBT.</p>`,[{l:'Vale',pri:true}]),50)}
function alertTxt(r,t){let p=r.querySelector('#cm_err');if(!p){p=document.createElement('p');p.id='cm_err';p.className='small';p.style.cssText='color:var(--bad);font-weight:700;margin:0';r.querySelector('.box').insertBefore(p,r.querySelector('.box .row:last-child'))}p.textContent=t}
document.addEventListener('change',e=>{if(e.target.id==='vbtCsv'&&P&&e.target.files[0]){vbtCsvOpen(e.target.files[0]);e.target.value=''}});

/* ---------- render ---------- */
function render(){
  ROs.forEach(r=>r.disconnect());ROs=[];AFTER.length=0;
  const logged=!!ME;['#profSel','[data-a="profMenu"]','#undoBtn','#refBtn','#outBtn','#saveSt'].forEach(q=>{const e=$(q);if(e)e.style.display=logged?'':'none'});if(logged&&!isAdmin()){$('#profSel').style.display='none';$('[data-a="profMenu"]').style.display='none'}
  if(!logged){$('#tabs').innerHTML='';$('#main').innerHTML=authView();return}
  $('#profSel').innerHTML=S.order.map(id=>`<option value="${id}" ${id===S.active?'selected':''}>${esc(S.profiles[id].name)}</option>`).join('');
  $('#tabs').innerHTML=tabs().map(([k,l])=>`<a href="#${k}" class="${k===TAB?'on':''}">${l}</a>`).join('');
  $('#undoBtn').disabled=!undoStack.length;$('#undoBtn').style.opacity=undoStack.length?1:.5;
  const sc=[...document.querySelectorAll('main .scroll')].map(e=>e.scrollLeft);
  if(!P){$('#main').innerHTML=isAdmin()?welcome():`<h1>Hola${MYNAME?', '+esc(MYNAME):''}</h1><p class="lead">Tu cuenta aún no está enlazada con un perfil de entrenamiento. Pide a tu entrenador que añada tu correo (<b>${esc(ME.email||'')}</b>) a tu perfil y pulsa «Actualizar».</p>`;return}
  $('#main').innerHTML=(V[TAB]||V.inicio)();
  document.querySelectorAll('main .scroll').forEach((e,i)=>{if(sc[i])e.scrollLeft=sc[i]});
  AFTER.forEach(f=>{try{f()}catch(err){console.error(err)}});
}
const welcome=()=>`<h1>Tu cuaderno está vacío</h1><p class="lead">Crea un perfil para empezar. </p>
<div class="row sec"><button class="btn pri" data-a="newProfile">Crear perfil</button></div><p class="small muted">Crea el perfil de un deportista o restaura tu copia de seguridad desde «Perfiles…» (pega el texto que copiaste en la versión anterior).</p>`;

function migrate(p){let ch=false;if(!p.ui||typeof p.ui!=='object')p.ui={};(p.mesos||[]).forEach(m=>Object.values(m.micro||{}).forEach(c=>(c.days||[]).forEach(d=>(d.blocks||[]).forEach(b=>(b.endu||[]).forEach(e=>{if(ensureModel(e))ch=true})))));Object.values(p.log||{}).forEach(L=>(L.sessions||[]).forEach(x=>(x.blocks||[]).forEach(b=>(b.endu||[]).forEach(e=>{if(ensureModel(e))ch=true;if(ensureReal(e))ch=true}))));if(!p.manual){p.manual=[];ch=true}if((p.res||[]).some(r=>r.src)){p.res=p.res.filter(r=>!r.src);ch=true}(p.res||[]).forEach(r=>{if(!r.type){r.type='carrera';ch=true}if(r.track&&!r.trk){r.trk=r.id;ch=true}});if(!p.log){p.log={};ch=true}(p.res||[]).forEach(r=>{if(!r.id){r.id=uid();ch=true}});(p.mesos||[]).forEach(m=>{const x=/^M(\d+)\s*·/.exec(m.name||'');if(x){m.name='Mesociclo '+x[1];ch=true}(m.weeks||[]).forEach((k,i)=>{if(k.label!==String(i+1)){k.label=String(i+1);ch=true}})});return ch}
/* ---------- persistencia (Supabase) ---------- */
const SB_URL='https://lqmknuqfcrncwlhpevbf.supabase.co',SB_KEY='sb_publishable_G4JhWqvHppzneCmwr8QkvA_IOduqb6d';
let sb=null,ME=null,ROLE=null,MYNAME='',saveT=null,saving=false,dirty=new Set(),AUTH={mode:'login',msg:''};
const isAdmin=()=>ROLE==='admin';
const LS='cuaderno-entreno-sb';
const newPid=()=>(crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16)}));
const setSt=t=>{const e=$('#saveSt');if(e)e.textContent=t};
const SAVED={};
const EXCL=['log','ci','ui','id','name','email','linked'];
function splitProfile(p){const datos={};Object.keys(p).forEach(k=>{if(!EXCL.includes(k))datos[k]=p[k]});return {datos,log:p.log||{},ci:p.ci||[]}}
function snapOf(p){const {datos,log,ci}=splitProfile(p);return {datos:JSON.stringify(datos),nombre:p.name,email:p.email||'',log:Object.fromEntries(Object.entries(log).map(([k,v])=>[k,JSON.stringify(v)])),ci:Object.fromEntries(ci.map(r=>[r.id,JSON.stringify(r)]))}}
function uiSave(){try{const u={};Object.values(S.profiles).forEach(p=>u[p.id]=p.ui);localStorage.setItem(LS+'-ui-'+(ME?ME.id:''),JSON.stringify({ui:u,active:S.active}))}catch(e){}}
function uiLoad(){try{return JSON.parse(localStorage.getItem(LS+'-ui-'+(ME?ME.id:''))||'null')}catch(e){return null}}
function lsSave(){uiSave()}
function touch(id){if(id&&id!=='__meta')dirty.add(id);else if(!id&&S.active)dirty.add(S.active);uiSave();if(dirty.size){setSt('Guardando…');clearTimeout(saveT);saveT=setTimeout(flush,900)}}
async function flush(){if(!sb||!ME)return;if(saving){clearTimeout(saveT);saveT=setTimeout(flush,600);return}
  saving=true;const ids=[...dirty];dirty.clear();
  try{for(const id of ids)await saveProfile(id);setSt(dirty.size?'Guardando…':'Guardado')}
  catch(e){console.error(e);ids.forEach(i=>dirty.add(i));setSt('No se pudo guardar; reintentando…');clearTimeout(saveT);saveT=setTimeout(flush,5000)}
  saving=false}
