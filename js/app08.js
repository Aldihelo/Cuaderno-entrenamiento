"use strict";
/* ---------- edición ---------- */
function snap(){undoStack.push(JSON.stringify(P));if(undoStack.length>40)undoStack.shift()}
function commit(){try{Object.values(P.log||{}).forEach(L=>(L.sessions||[]).forEach(x=>(x.blocks||[]).forEach(b=>(b.endu||[]).forEach(e=>{ensureModel(e);ensureReal(e)}))))}catch(e){console.error(e)}touch(P.id);const a=document.activeElement;const key=a&&a.dataset&&a.dataset.b?`[data-b="${a.dataset.b}"]`:null;render();if(key){const el=document.querySelector(key);if(el)el.focus()}}
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='profSel'){S.active=t.value;P=S.profiles[S.active];undoStack=[];touch('__meta');render();return}
  if(t.classList&&t.classList.contains('trIn')&&P){if(t.files[0])importToTask(t.dataset.p,t.files[0]);return}
  if(t.id==='trFile'&&P){if(t.files.length)importFiles([...t.files]);return}
  if(t.dataset.td&&P){snap();const els=document.querySelectorAll(`[data-td="${t.dataset.td}"]`);let u='time',v='';els.forEach(x=>{if(x.dataset.tdpart==='u')u=x.value;else v=x.value});if(t.dataset.tdpart==='u'){const old=tdSplit(getP(P,t.dataset.td));if(old[0]==='time'&&u!=='time')v='';if(old[0]!=='time'&&u==='time')v=''}setP(P,t.dataset.td,tdJoin(u,v));setP(P,t.dataset.td+'U',u);setTimeout(commit,0);return}
  if(t.dataset.mk&&P){snap();const e=getP(P,t.dataset.mk.replace(/\.mk$/,''));let [f,sb]=(e.mk||'').split('|');if(t.dataset.part==='f'){f=t.value;sb=(METH.find(x=>x[0]===f)||METH[0])[2][0]}else{sb=t.value;f=t.dataset.fam||f}e.mk=f+'|'+sb;setTimeout(commit,0);return}
  if(t.dataset.u&&P){P.ui[t.dataset.u]=t.value;touch();render();return}
  if(!t.dataset.b||!P)return;
  snap();let v=t.value;const ty=t.dataset.t;
  if(ty==='n')v=N(String(v).replace(',','.'));else if(ty==='bool')v=t.checked;else if(ty==='min')v=parseMin(v);
  setP(P,t.dataset.b,v);setTimeout(commit,0);
});
const go=t=>{if(location.hash==='#'+t){TAB=t;render();window.scrollTo(0,0)}else location.hash=t};
function modal(title,body,btns){
  const root=$('#modalRoot');root.innerHTML=`<div class="modal"><div class="box" role="dialog" aria-modal="true"><h2>${esc(title)}</h2>${body}<div class="row" style="justify-content:flex-end">${btns.map((b,i)=>`<button class="btn ${b.pri?'pri':''}" data-mb="${i}">${esc(b.l)}</button>`).join('')}</div></div></div>`;
  root.querySelector('.modal').addEventListener('click',ev=>{if(ev.target.classList.contains('modal'))root.innerHTML='';const i=ev.target.dataset.mb;if(i==null)return;const f=btns[i].f;if(!f||f(root)!==false)root.innerHTML=''});
  const f=root.querySelector('input,textarea');if(f)f.focus();
}
const confirmM=(title,txt,ok,lbl='Eliminar')=>modal(title,`<p>${esc(txt)}</p>`,[{l:'Cancelar'},{l:lbl,pri:true,f:ok}]);
const mut=fn=>{snap();fn();commit()};
const curMicroWeek=()=>{const m=selMeso();return {m,w:P.ui.week??0}};
const cloneFresh=o=>{const c=JSON.parse(JSON.stringify(o));(function walk(x){if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){if('id' in x)x.id=uid();Object.values(x).forEach(walk)}})(c);return c};
function weekOpts(excl,onlyFull){return mSorted().map(x=>`<optgroup label="${esc(x.name)}">${x.weeks.map((k,i)=>{const v=x.id+'|'+i;const n=x.micro[i]?.days?.length||0;if(v===excl||(onlyFull&&!n))return '';return `<option value="${v}">S${esc(k.label)} · ${fmtD(wkDate(x,i))}${n?' · '+n+' sesiones':' · vacía'}</option>`}).join('')}</optgroup>`).join('')}
function doCopy(sm,sw,tm,tw){const src=sm.micro[sw];if(!src||!src.days||!src.days.length)return;
  const run=()=>mut(()=>{const c=cloneFresh(src);const sh=dd(wkDate(sm,sw),wkDate(tm,tw));c.days.forEach(d=>{if(d.date)d.date=fd(addD(pd(d.date),sh));d.blocks.forEach(b=>(b.items||[]).forEach(it=>{['dLoad','dRm','dPv','dCeE','dCeT'].forEach(k=>delete it[k])}))});tm.micro[tw]=c;P.ui.meso=tm.id;P.ui.week=tw;P.ui.weekMeso=tm.id;P.ui.openDay=null});
  if(tm.micro[tw]?.days?.length)confirmM('Sobrescribir semana',`${tm.name} · S${tm.weeks[tw].label} ya tiene sesiones. Se reemplazarán.`,run,'Reemplazar');else run()}
const swap=(arr,i)=>{if(i>0)[arr[i-1],arr[i]]=[arr[i],arr[i-1]]};

const A={
  undo(){if(!undoStack.length)return;const prev=JSON.parse(undoStack.pop());S.profiles[prev.id]=prev;P=prev;touch(P.id);render()},
  pickMeso(d){P.ui.meso=d.id;P.ui.week=null;touch();render()},
  goPlan(d){P.ui.meso=d.id;P.ui.progTab='dist';go('programacion')},
  goMicro(){P.ui.meso=curMeso()?.id;P.ui.week=null},
  newMeso(){const last=mSorted().at(-1);const st=last?fd(mEnd(last)):fd(monday(today()));
    modal('Nuevo mesociclo',`<label class="f">Nombre<input class="inp" id="mN" value="Mesociclo ${P.mesos.length+1}"></label><div class="row"><label class="f">Inicio<input class="inp" type="date" id="mS" value="${st}"></label><label class="f">Semanas<input class="inp" id="mW" inputmode="numeric" value="4" style="width:6em"></label></div>`,
    [{l:'Cancelar'},{l:'Crear',pri:true,f:r=>{const n=Math.max(1,Math.min(30,parseInt(r.querySelector('#mW').value)||4));snap();const m=blankMeso(r.querySelector('#mN').value||'Mesociclo',r.querySelector('#mS').value||st,n);P.mesos.push(m);P.ui.meso=m.id;commit()}}])},
  dupMeso(){const m=selMeso();mut(()=>{const c=cloneFresh(m);c.archived=false;c.name=m.name+' (copia)';c.start=fd(mEnd(mSorted().at(-1)));P.mesos.push(c);P.ui.meso=c.id})},
  delMeso(){const m=selMeso();confirmM('Eliminar mesociclo',`Se eliminará «${m.name}» con sus semanas, ejercicios y microciclos. Sus objetivos pasan a «sin asignar». Puedes deshacerlo con Deshacer.`,()=>mut(()=>{P.goals.forEach(g=>{if(g.mesoId===m.id)g.mesoId=''});P.mesos=P.mesos.filter(x=>x!==m);P.ui.meso=null}))},
  wkAdd(){const m=selMeso();mut(()=>m.weeks.push(blankWeek(m.weeks.length+1)))},
  archMeso(){const m=selMeso();if(!m)return;const arch=!m.archived;mut(()=>{m.archived=arch;if(arch&&!P.ui.showArch){P.ui.meso=null;P.ui.week=null}})},
  toggleArch(){P.ui.showArch=!P.ui.showArch;touch();render()},
  wkDel(){const m=selMeso();if(m.weeks.length>1)mut(()=>{m.weeks.pop();delete m.micro[m.weeks.length]})},
  addDistRow(){mut(()=>P.distRows.push({k:'r'+uid(),l:'Nueva fila'}))},
  gTab(d){P.ui.goalTab=d.v;touch();render()},
  gAdd(d){mut(()=>P.goals.push({id:uid(),mesoId:d.m||'',week:'',date:'',text:'',status:'pend',info:'',req:''}))},
  gSt(d){mut(()=>{P.goals[d.i].status=d.v})},
  gDel(d){mut(()=>P.goals.splice(+d.i,1))},
  exMode(d){const m=selMeso();mut(()=>{m.main[d.i].mode=d.v})},
  exAdd(){const m=selMeso();mut(()=>m.main.push({id:uid(),name:'',mode:'vbt',ir:[],vel:[],pv:[],ser:[],ceE:[],ceT:[]}))},
  exDel(d){const m=selMeso();confirmM('Quitar ejercicio',`Se quitará «${m.main[d.i].name||'ejercicio'}» de este mesociclo.`,()=>mut(()=>m.main.splice(+d.i,1)),'Quitar')},
  exCopyPrev(){const m=selMeso();const ms=mSorted();const prev=ms[ms.indexOf(m)-1];if(!prev||!prev.main.length){modal('Nada que copiar',`<p>El mesociclo anterior no tiene ejercicios principales.</p>`,[{l:'Vale',pri:true}]);return}
    mut(()=>prev.main.forEach(e=>{const c=cloneFresh(e);m.main.push(c)}))},
  enduAdd(){const m=selMeso();mut(()=>m.endu.push({id:uid(),label:'Resistencia',v:[]}))},
  enduDel(d){const m=selMeso();mut(()=>m.endu.splice(+d.i,1))},
  pickWeek(d){P.ui.week=+d.i;touch();render()},
  dayAdd(){const {m,w}=curMicroWeek();mut(()=>{m.micro[w]=m.micro[w]||{days:[]};const n=m.micro[w].days.length+1;const nid=uid();P.ui.openDay=nid;m.micro[w].days.push({id:nid,name:'Sesión '+n,type:'fuerza',wd:Math.min(6,n-1),blocks:[{id:uid(),cat:'fuerza',org:'vertical',name:'',rIn:"1'",rOut:"2'",items:[],endu:[]}]})})},
  dayDup(d){const {m,w}=curMicroWeek();mut(()=>{const c=cloneFresh(m.micro[w].days[d.i]);c.name+=' (copia)';m.micro[w].days.splice(+d.i+1,0,c)})},
  dayDel(d){const {m,w}=curMicroWeek();confirmM('Eliminar día',`Se eliminará «${m.micro[w].days[d.i].name}».`,()=>mut(()=>m.micro[w].days.splice(+d.i,1)))},
  dayUp(d){const {m,w}=curMicroWeek();mut(()=>swap(m.micro[w].days,+d.i))},
  blkAdd(d){const {m,w}=curMicroWeek();mut(()=>m.micro[w].days[d.d].blocks.push({id:uid(),cat:d.v,org:d.v==='activacion'?'vertical':'vertical',name:d.v==='activacion'?'Circuito':'',rIn:d.v==='resistencia'?'':"1'",rOut:d.v==='resistencia'?'':"2'",items:[],endu:d.v==='resistencia'?[newTask('carrera')]:[]}))},
  blkDel(d){const {m,w}=curMicroWeek();mut(()=>m.micro[w].days[d.d].blocks.splice(+d.i,1))},
  blkUp(d){const {m,w}=curMicroWeek();mut(()=>swap(m.micro[w].days[d.d].blocks,+d.i))},
  itAdd(d){mut(()=>{const b=getP(P,d.p);b.items=b.items||[];const last=b.items.at(-1);b.items.push({id:uid(),role:last?.role||'ppal',name:'',ser:last?.ser??3,reps:'',mode:'ce',ceE:null,ceT:null,rm:null,pv:null,load:'',note:''})})},
  enduItAdd(d){mut(()=>{const b=getP(P,d.p);b.endu=b.endu||[];b.endu.push(newTask('carrera'))})},
  itDel(d){mut(()=>{const k=d.p.split('.');const i=+k.pop();getP(P,k.join('.')).splice(i,1)})},
  itUp(d){mut(()=>{const k=d.p.split('.');const i=+k.pop();swap(getP(P,k.join('.')),i)})},
  copyNext(){const {m,w}=curMicroWeek();let tm=m,tw=w+1;if(tw>=m.weeks.length){const ms=mSorted();tm=ms[ms.indexOf(m)+1];tw=0}if(tm)doCopy(m,w,tm,tw)},
  copyTo(){const {m,w}=curMicroWeek();modal('Copiar semana',`<p style="margin:0">Copiar <b>${esc(m.name)} · S${esc(m.weeks[w].label)}</b> a:</p><select class="inp" id="cpSel">${weekOpts(m.id+'|'+w)}</select><p class="small muted" style="margin:0">Se copian las sesiones planificadas; lo realizado no se copia.</p>`,[{l:'Cancelar'},{l:'Copiar',pri:true,f:r=>{const [id,i]=r.querySelector('#cpSel').value.split('|');const tm=P.mesos.find(x=>x.id===id);if(tm)setTimeout(()=>doCopy(m,w,tm,+i),0)}}])},
  copyFrom(){const {m,w}=curMicroWeek();modal('Traer otra semana',`<p style="margin:0">Copiar a <b>${esc(m.name)} · S${esc(m.weeks[w].label)}</b> las sesiones de:</p><select class="inp" id="cpSel">${weekOpts(m.id+'|'+w,true)}</select>`,[{l:'Cancelar'},{l:'Traer',pri:true,f:r=>{const [id,i]=r.querySelector('#cpSel').value.split('|');const sm=P.mesos.find(x=>x.id===id);if(sm)setTimeout(()=>doCopy(sm,+i,m,w),0)}}])},
  dayToggle(d){P.ui.openDay=P.ui.openDay===d.id?null:d.id;touch();render()},
  itMode(d){mut(()=>{const it=getP(P,d.p);it.mode=it.mode===d.v?'none':d.v})},
  evoPick(d){const ks=[...new Set(realized().filter(r=>r.pct!=null).map(r=>nk(r.name)))];let cur=(P.ui.evoEx||[]).filter(k=>ks.includes(k));if(!cur.length)cur=ks.slice(0,4);cur=cur.includes(d.v)?cur.filter(x=>x!==d.v):[...cur,d.v];P.ui.evoEx=cur;touch();render()},
  resChart(d){P.ui.resChart=d.v;touch();render()},
  progTab(d){P.ui.progTab=d.v;touch();render()},
  entTab(d){P.ui.entTab=d.v;touch();render()},
  ciChart(d){P.ui.ciChart=d.v;touch();render()},
  ciHrvT(){P.ui.ciHrv=!useHrv();touch();render()},
  calNav(d){const v=+d.v;if(!v){P.ui.calMonth=null}else{const [y,m]=(P.ui.calMonth||fd(today()).slice(0,7)).split('-').map(Number);const x=new Date(y,m-1+v,1);P.ui.calMonth=fd(x).slice(0,7)}touch();render()},
  calDay(d){P.ui.logDate=d.v;P.ui.entTab='diario';touch();go('entrenamiento')},
  logNav(d){P.ui.logDate=fd(addD(pd(P.ui.logDate||fd(today())),+d.v));touch();render()},
  logStart(d){const pl=findPlanById(d.id);if(!pl)return;mut(()=>addLog(P.ui.logDate||pl.date,sessFromPlan(pl,d.v)))},
  logDel(d){const f=findSess(d.sid);if(!f)return;confirmM('Eliminar sesión',`Se eliminará «${f.s.name}» de este día${f.s.planRef?'; la sesión vuelve a quedar pendiente en su día programado (la programación no se toca)':''}. Puedes recuperarla con Deshacer.`,()=>mut(()=>{P.log[f.date].sessions.splice(f.i,1);if(!P.log[f.date].sessions.length)delete P.log[f.date]}),'Eliminar')},
  logMove(d){const f=d.sid?findSess(d.sid):null;const pl=f?null:findPlanById(d.id);const cur=f?f.date:(pl?pl.date:fd(today()));
    modal('Cambiar de día',`<label class="f">Nueva fecha<input class="inp" type="date" id="mvD" value="${cur}"></label>`,[{l:'Cancelar'},{l:'Mover',pri:true,f:r=>{const nd=r.querySelector('#mvD').value;if(!nd||nd===cur)return;snap();
      if(f){P.log[f.date].sessions.splice(f.i,1);if(!P.log[f.date].sessions.length)delete P.log[f.date];addLog(nd,f.s)}else if(pl)addLog(nd,sessFromPlan(pl,'done'));P.ui.logDate=nd;commit()}}])},
  logSwap(d){const f=d.sid?findSess(d.sid):null;const orig=f?findPlan(f.s.planRef):findPlanById(d.id);if(!orig)return;const opts=allPlanDays().filter(x=>x.d.id!==orig.d.id&&x.m.id===orig.m.id&&x.w===orig.w);if(!opts.length){modal('Sin otras sesiones',`<p>No hay otras sesiones programadas en la semana de «${esc(orig.d.name)}» (${esc(orig.m.name)} · S${esc(orig.m.weeks[orig.w].label)}). Añádelas en Programación › Microciclo.</p>`,[{l:'Vale',pri:true}]);return}
    modal('Cambiar por otra sesión',`<p style="margin:0">La sesión planificada <b>${esc(orig.d.name)}</b> se sustituye por otra de la misma semana:</p><select class="inp" id="swS">${opts.map((x,i)=>`<option value="${i}" ${x.m.id===orig.m.id&&x.w===orig.w?'':''}>${esc(x.m.name)} · S${esc(x.m.weeks[x.w].label)} · ${esc(x.d.name)} (${fmtD(x.date)})</option>`).join('')}</select><p class="small muted" style="margin:0">La similitud se sigue calculando respecto a la sesión planificada original.</p>`,
    [{l:'Cancelar'},{l:'Cambiar',pri:true,f:r=>{const o=opts[+r.querySelector('#swS').value];if(!o)return;snap();const blocks=logBlocks(o);
      if(f){f.s.blocks=blocks;f.s.status='swapped';f.s.swapName=o.d.name}else{const s=sessFromPlan(orig,'swapped');s.blocks=blocks;s.swapName=o.d.name;addLog(P.ui.logDate||orig.date,s)}commit()}}])},
  logExtra(){const wk0=fd(monday(pd(P.ui.logDate||fd(today()))));const opts=allPlanDays().filter(x=>fd(monday(pd(x.date)))===wk0);modal('Sesión no planificada',`<label class="f">Nombre<input class="inp" id="exN" value="Sesión libre"></label><label class="f">Partir de (sesiones programadas esta semana)<select class="inp" id="exT"><option value="">Sesión vacía</option>${opts.map((x,i)=>`<option value="${i}">${esc(x.m.name)} · S${esc(x.m.weeks[x.w].label)} · ${esc(x.d.name)}</option>`).join('')}</select></label>`,
    [{l:'Cancelar'},{l:'Crear',pri:true,f:r=>{const t=r.querySelector('#exT').value;const o=t===''?null:opts[+t];snap();addLog(P.ui.logDate||fd(today()),{id:uid(),planRef:null,status:'extra',name:r.querySelector('#exN').value||'Sesión libre',type:o?o.d.type:'fuerza',blocks:o?logBlocks(o):[{id:uid(),cat:'fuerza',org:'vertical',name:'',rIn:'',rOut:'',items:[],endu:[]}],rpe:null,dur:null,note:''});commit()}}])},
  itAddLog(d){mut(()=>{const b=getP(P,d.p);b.items=b.items||[];b.items.push({id:uid(),role:'acc',name:'',ser:null,reps:'',mode:'none',load:'',done:true,dSer:null,dReps:'',dLoad:null})})},
  blkAddLog(d){mut(()=>{const s=getP(P,d.p);s.blocks=s.blocks||[];s.blocks.push({id:uid(),cat:d.v,org:'vertical',name:'',rIn:'',rOut:'',items:[],endu:d.v==='resistencia'?[newTask('carrera')]:[]})})},
  ciAddDate(d){mut(()=>P.ci.push({date:d.v,type:'',hrv:null,fatigue:null,sleepQty:null,sleepQual:null,stress:null,painPre:null,pain24:null,done:'',mod:'',info:''}))},
  trOpen(d){P.ui.resChart='cmp';P.ui.cmpSel=[d.id];P.ui.resF='all';P.ui.evoTab='resistencia';touch();go('evolucion')},
  trClose(){P.ui.resTrack=null;touch();render()},
  eModel(d){mut(()=>{const e=getP(P,d.p);if(e.real){e.real.model=d.v;if(!e.real.rows||!e.real.rows.length)e.real.rows=[mkRow(),mkRow()];const ok2={velocidad:['interval','series'],rodaje:['continuo'],variable:['continuo']}[d.v];const [f2,s2]=(e.real.mk||'').split('|');if((ok2&&!ok2.includes(f2))||(MSUB[d.v]&&!MSUB[d.v].includes(s2)))e.real.mk=MDEF[d.v]}e.model=d.v;e.type=d.v==='hiit'?'hiit':'carrera';const fam=(e.mk||'').split('|')[0];const sub=(e.mk||'').split('|')[1];const ok={velocidad:['interval','series'],rodaje:['continuo'],variable:['continuo']}[d.v];if((ok&&!ok.includes(fam))||(MSUB[d.v]&&!MSUB[d.v].includes(sub)))e.mk=MDEF[d.v];if(!e.rows||!e.rows.length)e.rows=[mkRow(),mkRow()]})},
  rowAdd(d){mut(()=>{const e=getP(P,d.p);e.rows=e.rows||[];e.rows.push(mkRow())})},
  trDel(d){const e=getP(P,d.p);if(e.trk)dropTrack(e.trk);mut(()=>{e.trk=null;delete e.tot})},
  eSub(d){mut(()=>{getP(P,d.p).sub=d.v})},
  resF(d){P.ui.resF=d.v;touch();render()},
  cmpPick(d){const cur=(P.ui.cmpSel||[]).slice();const i=cur.indexOf(d.v);if(i>=0)cur.splice(i,1);else cur.push(d.v);P.ui.cmpSel=cur.length?cur:null;touch();render()},
  cmpM(d){P.ui.cmpM=d.v;touch();render()},
  cmpX(d){P.ui.cmpX=d.v;touch();render()},
  newEndu(d){const date=fd(today());const hiit=d.v==='hiit';mut(()=>addLog(date,{id:uid(),planRef:null,status:'extra',name:MODELS[d.v]||'Resistencia',type:'resistencia',blocks:[{id:uid(),cat:'resistencia',org:'vertical',name:'',rIn:'',rOut:'',items:[],endu:[newTask(d.v)]}],rpe:null,dur:null,note:''}));P.ui.logDate=date;P.ui.entTab='diario';go('entrenamiento')},
  evoTab(d){P.ui.evoTab=d.v;touch();render()},
  manAdd(){const c=$('#mnC').value.trim(),v=N($('#mnV').value.replace(',','.'));if(!c){$('#mnC').focus();return}if(v==null){$('#mnV').focus();return}mut(()=>{P.manual.push({id:uid(),date:$('#mnDate').value,concept:c,value:v,unit:$('#mnU').value.trim(),note:$('#mnN').value});const k=nk(c);const cur=(P.ui.manEx||[]);if(!cur.includes(k))P.ui.manEx=[...cur,k]})},
  manDel(d){mut(()=>P.manual.splice(+d.i,1))},
  manPick(d){const keys=[...new Set(P.manual.map(e=>nk(e.concept)).filter(Boolean))];let cur=(P.ui.manEx||[]).filter(k=>keys.includes(k));if(!cur.length)cur=keys.slice(0,1);cur=cur.includes(d.v)?cur.filter(x=>x!==d.v):[...cur,d.v];P.ui.manEx=cur;touch();render()},
  exMetric(d){P.ui.exMetric=d.v;touch();render()},
  exScope(d){P.ui.exScope=d.v;touch();render()},
  clearWeek(){const {m,w}=curMicroWeek();confirmM('Vaciar semana','Se eliminarán todas las sesiones de esta semana.',()=>mut(()=>{delete m.micro[w]}),'Vaciar')},
  resAdd(){const g=id=>$(id).value;const dist=N(g('#nrDist').replace(',','.')),sp=N(g('#nrSpeed').replace(',','.'));if(!g('#nrDate')||dist==null){$('#nrDist').focus();return}
    mut(()=>P.res.push({id:uid(),date:g('#nrDate'),dist,speed:sp,hr:N(g('#nrHr')),time:parseMin(g('#nrTime')),mode:g('#nrMode'),notes:''}))},
  resDel(d){const r=P.res[+d.i];if(r&&r.track&&r.id)dropTrack(r.id);mut(()=>P.res.splice(+d.i,1))},
  ciAdd(){mut(()=>P.ci.push({date:fd(today()),type:'fuerza',hrv:null,fatigue:null,sleepQty:null,sleepQual:null,stress:null,painPre:null,pain24:null,done:'',mod:'',info:'',rpe:null,dur:null}))},
  ciDel(d){mut(()=>P.ci.splice(+d.i,1))},
  valTab(d){P.ui.valTab=d.v;touch();render()},
  vamAdd(){mut(()=>{const t={id:uid(),date:fd(today()),kmh:null,note:''};P.vam.push(t);P.ui.vamSel=t.id})},
  vamDel(d){mut(()=>P.vam.splice(+d.i,1))},
  vamSel(d){P.ui.vamSel=d.id;touch();render()},
  vbtAdd(){const g=id=>N($(id).value.replace(',','.'));const ex=$('#nvEx').value.trim();if(!ex){$('#nvEx').focus();return}
    mut(()=>P.vbt.push({id:uid(),date:$('#nvDate').value,ex,int:g('#nvInt'),load:g('#nvLoad'),pv:g('#nvPv'),repE:g('#nvE'),repT:g('#nvT')}))},
  vbtDel(d){mut(()=>P.vbt.splice(+d.i,1))},
  vbtPick(d){const exs=[...new Set(P.vbt.map(e=>e.ex).filter(Boolean))];let cur=(P.ui.vbtEx||[]).filter(x=>exs.includes(x));if(!cur.length)cur=exs.slice(0,3);cur=cur.includes(d.v)?cur.filter(x=>x!==d.v):[...cur,d.v];P.ui.vbtEx=cur;touch();render()},
  profMenu(){modal('Perfiles',`<p class="muted" style="margin:0">Perfil activo: <b>${esc(P?.name||'ninguno')}</b></p>
    ${P?`<label class="f">Nombre del perfil<input class="inp" id="pName" value="${esc(P.name)}"></label><label class="f">Correo del deportista (para que entre con su cuenta)<input class="inp" id="pEmail" type="email" value="${esc(P.email||'')}" placeholder="deportista@correo.com"></label><p class="small muted" style="margin:0">${P.email?(P.linked?'Cuenta enlazada: el deportista ya puede entrar y ver su plan.':'Aún sin enlazar: se enlazará cuando el deportista cree su cuenta con ese correo.'):'Sin correo: solo tú ves este perfil.'}</p>`:''}
    <div class="row"><button class="btn" data-mb2="new">Nuevo perfil vacío</button>${P?'<button class="btn" data-mb2="dup">Duplicar</button><button class="btn" data-mb2="copy">Copiar copia de seguridad</button><button class="btn ghost" data-mb2="del">Eliminar perfil</button>':''}</div>
    <label class="f">Restaurar copia de seguridad (pega el texto copiado)<textarea class="inp" id="pImp" placeholder="{…}"></textarea></label><p class="small muted" id="pMsg" style="margin:0"></p>`,
    [{l:'Cerrar'},{l:'Guardar',pri:true,f:r=>{const imp=r.querySelector('#pImp').value.trim();if(imp){try{const o=JSON.parse(imp);if(!o||!o.mesos)throw 0;migrate(o);o.id=newPid();o.email='';o.linked=false;o.name=(o.name||'Perfil').replace(/ \(restaurado\)$/,'');(o.ci||[]).forEach(r=>{if(!r.id)r.id=uid()});S.profiles[o.id]=o;S.order.push(o.id);S.active=o.id;P=o;touch(o.id);touch('__meta')}catch(e){r.querySelector('#pMsg').textContent='El texto pegado no es una copia de seguridad válida.';return false}}
      const nm=r.querySelector('#pName');if(nm&&P&&nm.value.trim()&&nm.value!==P.name){P.name=nm.value.trim();touch(P.id)}const em=r.querySelector('#pEmail');if(em&&P&&em.value.trim().toLowerCase()!==(P.email||'')){P.email=em.value.trim().toLowerCase();P.linked=false;touch(P.id);setTimeout(()=>A.refresh(),1500)}render()}}]);
    $('#modalRoot').querySelector('.box').addEventListener('click',ev=>{const k=ev.target.dataset.mb2;if(!k)return;
      if(k==='new'){$('#modalRoot').innerHTML='';A.newProfile()}
      if(k==='dup'){const c=JSON.parse(JSON.stringify(P));c.id=newPid();c.email='';c.linked=false;c.log={};c.ci=[];c.name+=' (copia)';addProfile(c);$('#modalRoot').innerHTML=''}
      if(k==='copy'){navigator.clipboard.writeText(JSON.stringify(splitProfile(P).datos&&{...P,ui:undefined})).then(()=>{$('#pMsg').textContent='Copiado al portapapeles. Guárdalo en una nota o archivo.'}).catch(()=>{$('#pImp').value=JSON.stringify(P);$('#pImp').select();$('#pMsg').textContent='No se pudo copiar automáticamente: el texto está en el cuadro, cópialo a mano (y bórralo antes de guardar).'})}
      if(k==='del'){const id=P.id,nm=P.name;$('#modalRoot').innerHTML='';confirmM('Eliminar perfil',`Se eliminará «${nm}» y todos sus datos. Esto no se puede deshacer.`,()=>{delete S.profiles[id];S.order=S.order.filter(x=>x!==id);S.active=S.order[0]||null;P=S.profiles[S.active]||null;undoStack=[];touch(id);touch('__meta');render()})}
    })},
  auMode(d){AUTH={mode:d.v,msg:'',email:AUTH.email};render()},
  async logout(){await flush();await sb.auth.signOut();ME=null;ROLE=null;S={profiles:{},order:[],active:null};P=null;AUTH={mode:'login',msg:''};render()},
  async refresh(){await flush();setSt('Cargando…');try{await loadAll();setSt('Actualizado')}catch(e){console.error(e);setSt('Error al cargar')}render()},
  newProfile(){modal('Nuevo perfil',`<label class="f">Nombre<input class="inp" id="npN" placeholder="Nombre del deportista"></label>`,[{l:'Cancelar'},{l:'Crear',pri:true,f:r=>{addProfile(blankProfile(r.querySelector('#npN').value.trim()||'Nuevo perfil'))}}])},
};
