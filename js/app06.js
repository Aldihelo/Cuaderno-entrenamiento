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
  const ents=[...P.vbt].map((e,i)=>({e,i})).sort((a,b)=>(b.e.date||'').localeCompare(a.e.date||''));
  const exs=[...new Set(P.vbt.map(e=>e.ex).filter(Boolean))];
  const pick=(P.ui.vbtEx||[]).filter(x=>exs.includes(x));const shown=pick.length?pick:exs.slice(0,3);
  AFTER.push(()=>lineChart($('#vbtChart'),shown.map(x=>({name:x,pts:P.vbt.filter(e=>e.ex===x&&e.date&&rmBest(e)!=null).map(e=>[+pd(e.date),rmBest(e)])})),{unit:' kg'}));
  const cmp=exs.map(x=>{const a=P.vbt.filter(e=>e.ex===x&&e.date&&rmBest(e)!=null).sort((p,q)=>p.date.localeCompare(q.date));if(!a.length)return null;const f=rmBest(a[0]),l=rmBest(a.at(-1)),b=Math.max(...a.map(rmBest));return {x,n:a.length,f,l,b,fd:a[0].date,ld:a.at(-1).date}}).filter(Boolean);
  return head+`<div class="sec card"><h3>Nuevo registro</h3><div class="row" style="margin-top:10px;align-items:end">
   <label class="f">Fecha<input class="inp" type="date" id="nvDate" value="${fd(today())}"></label>
   <label class="f">Ejercicio<input class="inp" style="width:12em" id="nvEx" list="vbtList"></label>
   <label class="f">% intensidad<input class="inp" style="width:6em" id="nvInt" inputmode="decimal"></label>
   <label class="f">Carga (kg)<input class="inp" style="width:6em" id="nvLoad" inputmode="decimal"></label>
   <label class="f">% PV<input class="inp" style="width:5em" id="nvPv" inputmode="decimal"></label>
   <label class="f">Reps efectivas<input class="inp" style="width:6em" id="nvE" inputmode="numeric"></label>
   <label class="f">Reps totales<input class="inp" style="width:6em" id="nvT" inputmode="numeric"></label>
   <button class="btn pri" data-a="vbtAdd">Añadir</button></div></div>
  <div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
   <div class="card"><h3>RM estimado en el tiempo</h3><div class="chips" style="margin-top:8px">${exs.map(x=>`<button class="chip ${shown.includes(x)?'on':''}" data-a="vbtPick" data-v="${esc(x)}">${esc(x)}</button>`).join('')||'<span class="muted small">Añade registros para ver la evolución.</span>'}</div><div class="fig"><svg id="vbtChart"></svg></div>
    <div class="legend">${shown.map((x,i)=>`<span><i style="background:${COLORS[i%COLORS.length]}"></i>${esc(x)}</span>`).join('')}</div></div>
   <div class="card"><h3>Comparativa</h3>${cmp.length?`<div class="scroll"><table class="t" style="margin-top:8px"><thead><tr><th>Ejercicio</th><th class="n">Registros</th><th class="n">Primer RM</th><th class="n">Último RM</th><th class="n">Cambio</th><th class="n">Mejor</th></tr></thead><tbody>${cmp.map(c=>`<tr><td><b>${esc(c.x)}</b></td><td class="n">${c.n}</td><td class="n">${r1(c.f)} <span class="small muted">${fmtD(c.fd)}</span></td><td class="n">${r1(c.l)} <span class="small muted">${fmtD(c.ld)}</span></td><td class="n calc" style="color:${c.l>=c.f?'var(--ok)':'var(--bad)'}">${c.l>=c.f?'+':''}${r1((c.l-c.f)/c.f*100)} %</td><td class="n">${r1(c.b)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Sin datos para comparar.</p>'}
   <p class="small muted">RM estimado = carga ÷ % de intensidad. Si no hay % de intensidad, se usa la fórmula de Epley con las repeticiones totales posibles: carga × (1 + reps totales / 30).</p></div></div>
  <div class="sec scroll"><table class="t"><thead><tr><th>Fecha</th><th>Ejercicio</th><th class="n">% int.</th><th class="n">Carga kg</th><th class="n">% PV</th><th class="n">Reps ef.</th><th class="n">Reps tot.</th><th class="n">RM (carga/%)</th><th class="n">RM (Epley)</th><th></th></tr></thead><tbody>
  ${ents.map(({e,i})=>{const b=`vbt.${i}`;return `<tr><td><input class="ti" type="date" data-b="${b}.date" value="${esc(e.date)}"></td><td><input class="ti w" list="vbtList" data-b="${b}.ex" value="${esc(e.ex)}"></td>${['int','load','pv','repE','repT'].map(k=>`<td><input class="ti nr" inputmode="decimal" data-b="${b}.${k}" data-t="n" value="${esc(e[k]??'')}"></td>`).join('')}<td class="n calc">${r1(rmFromInt(e))}</td><td class="n calc">${r1(rmFromReps(e))}</td><td><button class="btn sm ghost" data-a="vbtDel" data-i="${i}">✕</button></td></tr>`}).join('')||'<tr><td colspan="10" class="muted" style="padding:16px">Sin registros VBT.</td></tr>'}
  </tbody></table></div><datalist id="vbtList">${[...new Set([...exs,...P.mesos.flatMap(m=>m.main.map(e=>e.name))].filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
};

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
