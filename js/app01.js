"use strict";
/* ---------- utilidades ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
const pd=s=>{if(!s)return null;const[y,m,d]=String(s).split('-').map(Number);if(!y)return null;return new Date(y,m-1,d)};
const fd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const dd=(a,b)=>Math.round((b-a)/864e5);
const monday=d=>{const x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));x.setHours(0,0,0,0);return x};
const fmtD=s=>{const d=typeof s==='string'?pd(s):s;return d?d.toLocaleDateString('es-ES',{day:'numeric',month:'short'}):'—'};
const fmtDY=s=>{const d=pd(s);return d?d.toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'2-digit'}):'—'};
const nk=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();
const N=v=>v===''||v==null||isNaN(+v)?null:+v;
const r1=v=>v==null?'—':(Math.round(v*10)/10).toLocaleString('es-ES');
const r2=v=>v==null?'—':(Math.round(v*100)/100).toLocaleString('es-ES');
const mmss=min=>{if(min==null||!isFinite(min))return '—';let s=Math.round(min*60);const h=Math.floor(s/3600);s-=h*3600;const m=Math.floor(s/60);s-=m*60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')};
const parseMin=v=>{v=String(v||'').trim().replace(',','.');if(!v)return null;if(v.includes(':')){const p=v.split(':').map(Number);return p.length===3?p[0]*60+p[1]+p[2]/60:p[0]+p[1]/60}return isNaN(+v)?null:+v};
const avg=a=>{const x=a.map(N).filter(v=>v!=null);return x.length?x.reduce((s,v)=>s+v,0)/x.length:null};
const getP=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
const setP=(o,p,v)=>{const ks=p.split('.');let a=o;for(let i=0;i<ks.length-1;i++){if(a[ks[i]]==null)a[ks[i]]=/^\d+$/.test(ks[i+1])?[]:{};a=a[ks[i]]}a[ks.at(-1)]=v};
const COLORS=['var(--blue)','var(--red)','var(--ok)','#8a5cf6','var(--warn)','#0e9fb0'];
const WD=['dom','lun','mar','mié','jue','vie','sáb'];

/* ---------- estado ---------- */
let S={profiles:{},order:[],active:null};
let P=null; // perfil activo
let TAB='inicio';
let undoStack=[];
const DIST_ROWS=[{k:'ss',l:'Nº SS'},{k:'uef',l:'Nº UE F'},{k:'uer',l:'Nº UE R'},{k:'ssos',l:'SS OS'},{k:'ssom',l:'SS OM'}];
const ROLES={ppal:'Principal',sec:'Secundario',acc:'Accesorio',act:'Activación',mov:'Movilidad'};
const CATS={fuerza:'Fuerza',resistencia:'Resistencia',flexibilidad:'Flexibilidad',activacion:'Activación'};
const DAYTYPES={fuerza:'Fuerza',resistencia:'Resistencia',flexibilidad:'Flexibilidad',activacion:'Activación',mixto:'Mixto',descanso:'Descanso'};

const blankWeek=(label)=>({label:String(label),deload:false,eval:false,note:'',v:{}});
const blankMeso=(name,start,n)=>({id:uid(),name,start,infoAdd:'',infoPost:'',weeks:Array.from({length:n},(_,i)=>blankWeek(i+1)),main:[],endu:[{id:uid(),label:'Capacidad oxidativa',v:[]},{id:uid(),label:'Potencia aeróbica',v:[]}],micro:{}});
const blankProfile=name=>({id:newPid(),name,distRows:DIST_ROWS.map(r=>({...r})),mesos:[],goals:[],res:[],ci:[],vam:[],vbt:[],log:{},manual:[],ui:{}});

/* ---------- mesociclos ---------- */
const mEnd=m=>addD(pd(m.start),7*m.weeks.length);
const mStatus=m=>{const t=today(),s=pd(m.start);if(!s)return 'fut';if(t<s)return 'fut';if(t>=mEnd(m))return 'past';return 'act'};
const mSorted=()=>[...P.mesos].sort((a,b)=>(a.start||'').localeCompare(b.start||''));
const curMeso=()=>{const ms=mSorted(),na=ms.filter(m=>!m.archived);return ms.find(m=>mStatus(m)==='act')||na.filter(m=>mStatus(m)==='past').at(-1)||na.find(m=>mStatus(m)==='fut')||ms.at(-1)};
const nextMeso=()=>mSorted().find(m=>mStatus(m)==='fut'&&!m.archived);
const curWeek=m=>m&&mStatus(m)==='act'?Math.floor(dd(pd(m.start),today())/7):-1;
const wkDate=(m,i)=>addD(pd(m.start),7*i);
const selMeso=()=>P.mesos.find(m=>m.id===P.ui.meso)||curMeso();
const ST={past:'Pasado',act:'Actual',fut:'Futuro'};
const stTag=s=>`<span class="tag ${s==='act'?'act':s==='fut'?'fut':''}">${ST[s]}</span>`;
const mLabel=m=>m.archived?'Archivado':m===nextMeso()?'Siguiente':ST[mStatus(m)];
function mesoChips(){
  const cur=selMeso(),all=mSorted(),arch=all.filter(m=>m.archived),show=!!P.ui.showArch;
  const vis=all.filter(m=>!m.archived||show||(cur&&m.id===cur.id));
  return `<div class="chips">${vis.map(m=>`<button class="chip ${cur&&m.id===cur.id?'on':''}" style="${m.archived?'opacity:.65':''}" data-a="pickMeso" data-id="${m.id}">${esc(m.name)}<small>${mLabel(m)} · ${fmtD(m.start)}</small></button>`).join('')}<button class="chip" data-a="newMeso">+ Mesociclo</button>${arch.length?`<button class="chip" style="border-style:dashed" data-a="toggleArch">${show?'Ocultar archivados':`Archivados (${arch.length})`}</button>`:''}</div>`;
}

/* ---------- cálculos ---------- */
const useHrv=()=>P.ui.ciHrv!==false;
function ciScore(r,withHrv){if(withHrv===undefined)withHrv=useHrv();
  const sq=N(r.sleepQty),sl=N(r.sleepQual);if(sq==null||sl==null)return null;
  const sleep=(sq+sl)/2;const hrv=withHrv?N(r.hrv):null;
  const base=hrv!=null?(hrv*0.12+sleep)/2:sleep;
  const f=N(r.fatigue),s=N(r.stress),p=N(r.painPre);if(f==null||s==null||p==null)return null;
  return base-(f+s+p)/3.5;
}
const hrvToggle=()=>`<label class="row small" style="gap:6px;cursor:pointer;font-weight:600"><input type="checkbox" class="ck" data-a="ciHrvT" ${useHrv()?'checked':''}>Incluir HRV en la puntuación</label>`;

const scoreColor=v=>v==null?'var(--line)':v>=7?'var(--ok)':v>=5.5?'var(--warn)':'var(--bad)';
function resAll(){const out=[];
  P.res.forEach((r,i)=>{if(r.src)return;out.push({src:'leg',i,id:r.id,date:r.date,type:r.type||'carrera',dist:N(r.dist),speed0:N(r.speed),hr:N(r.hr),time:N(r.time),mode:r.mode||'',notes:r.notes||'',trk:r.trk||null,name:'Histórico'})});
  Object.entries(P.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach(s=>{if(s.status==='skipped')return;(s.blocks||[]).forEach(b=>(b.endu||[]).forEach(e=>{if(!e.done)return;
    const T=taskTot(e,date);const has=T.dist!=null||T.time!=null||T.hr!=null||T.speed!=null||e.trk||N(e.dSets)!=null;if(!has)return;
    out.push({src:'log',id:e.id,date,type:etype(e),model:e.model,est:T.src==='plan',dist:T.dist,speed0:T.speed,hr:T.hr,hrMax:N(e.dHrMax),time:T.time,mode:enduName(e),notes:s.note||'',trk:e.trk||null,name:s.name,e})}))}));
  return out}
function resRows(type){
  const rows=resAll().filter(r=>r.date&&(!type||type==='all'||r.type===type||r.model===type)).map(r=>({r})).sort((a,b)=>a.r.date.localeCompare(b.r.date));
  const wk={};rows.forEach(o=>{const k=fd(monday(pd(o.r.date)));wk[k]=(wk[k]||0)+(N(o.r.dist)||0);o.wk=k});
  const run={};let prev=null;
  rows.forEach(o=>{const d=pd(o.r.date);const di=N(o.r.dist);
    o.speed=o.r.speed0??(di&&o.r.time?di/(o.r.time/60):null);o.pace=o.speed?60/o.speed:null;
    o.time=o.r.time??(di&&o.speed?di/o.speed*60:null);o.timeAuto=o.r.time==null;
    o.gap=prev?dd(prev,d):null;prev=d;
    run[o.wk]=(run[o.wk]||0)+(di||0);o.acc=run[o.wk];o.wkTot=wk[o.wk];const p=wk[fd(addD(pd(o.wk),-7))]||0;o.inc=p&&o.wkTot?(o.wkTot-p)/p*100:null});
  return {rows,wk};
}
const MODELS={hiit:'HIIT',velocidad:'Velocidad',rodaje:'Rodaje',variable:'Continuo variable'};
const METH=[['continuo','Continuo',['Extensivo','Intensivo','Variable 1','Variable 2']],['interval','Interválico',['Extensivo largo','Extensivo medio','Intensivo corto','Intensivo muy corto']],['series','Series (repeticiones)',['Largas','Medias','Cortas']]];
const MDEF={velocidad:'interval|Intensivo corto',rodaje:'continuo|Extensivo',variable:'continuo|Variable 1',hiit:''};
const OBJS=['Capacidad oxidativa','Capacidad oxidativa / glucolítica','Capacidad glucolítica','Potencia aeróbica','Potencia glucolítica','Capacidad fosfagénica','Potencia fosfagénica'];
const OBJMAP={R0:0,R1:0,R2:0,'R2+':0,R3:1,'R3+':1,R4:2,R5:2,'R5+':3,R6:4,R7:5,R8:6};
const methLabel=mk=>{if(!mk)return '';const [f,s]=mk.split('|');const F=METH.find(x=>x[0]===f);return F?F[1]+(s?' · '+s:''):''};
const objLabel=o=>OBJMAP[o]!=null?OBJS[OBJMAP[o]]:(o||'');
const mkRow=()=>({id:uid(),vam:null,td:'',vel:null});
const newTask=(model='rodaje')=>{if(model==='carrera')model='rodaje';return {id:uid(),model,type:model==='hiit'?'hiit':'carrera',mk:MDEF[model]||'',obj:'',done:true,element:'',work:'',intensity:'',sets:null,rest:'',vam:null,vel:null,reps:null,td:'',repRest:'',setRest:'',dist:null,time:'',zone:'',rows:[mkRow(),mkRow()]}};
const etype=e=>(e.model?e.model==='hiit':e.type==='hiit'||/hiit|tabata/i.test((e.method||'')+' '+(e.element||'')))?'hiit':'carrera';
/* conversión de formatos anteriores */
function ensureTask(e){if(e.ph)return false;const meth=(e.method||'')+' '+(e.element||'');if(!e.type)e.type=etype(e);
  if(!e.sub)e.sub=/veloc/i.test(meth)?'velocidad':/interm|series|miem|fartlek/i.test(meth)?'intermitente':'rodaje';
  e.ph=[{n:'Trabajo',measure:e.measure||'time',value:e.value||'',intensity:e.intensity||'',zone:'',dDist:e.dDist??null,dSpeed:e.dSpeed??null,dHr:e.dHr??null,dTime:e.dTime||''},{n:'Recuperación',value:e.restRep||'',intensity:'',zone:''}];return true}
function oldTot(e){let dist=0,time=0,hD=false,hT=false,hw=0,hs=0,hc=0,hn=0;(e.ph||[]).forEach(p=>{const d=N(p.dDist),t=parseMin(p.dTime),h=N(p.dHr),s=N(p.dSpeed);if(d!=null){dist+=d;hD=true}if(t!=null){time+=t;hT=true}else if(d!=null&&s){time+=d/s*60;hT=true}if(h!=null){if(t){hw+=h*t;hs+=t}else{hc+=h;hn++}}});return {dist:hD?dist:null,time:hT?time:null,hr:hs?hw/hs:hn?hc/hn:null}}
function ensureModel(e){if(e.model){let ch=false;if(e.mk&&e.mk.startsWith('variable|')){e.mk='continuo|'+e.mk.split('|')[1];ch=true}if(e.obj&&OBJMAP[e.obj]!=null){e.obj=OBJS[OBJMAP[e.obj]];ch=true}const [ff,ss]=(e.mk||'').split('|');if(MSUB[e.model]&&(ff!=='continuo'||!MSUB[e.model].includes(ss))){e.mk=MDEF[e.model];ch=true}if(e.model==='velocidad'&&ff!=='interval'&&ff!=='series'){e.mk=MDEF.velocidad;ch=true}return ch}ensureTask(e);const p0=(e.ph||[])[0]||{},p1=(e.ph||[])[1]||{};
  if(e.type==='hiit')Object.assign(e,{model:'hiit',work:p0.value||'',intensity:p0.intensity||'',rest:e.restSet||p1.value||''});
  else if(e.sub==='rodaje')Object.assign(e,{model:'rodaje',mk:'continuo|Extensivo',zone:p0.zone||'',intensity:p0.intensity||''});
  else Object.assign(e,{model:'velocidad',mk:e.sub==='velocidad'?'series|Cortas':'interval|Extensivo medio',td:p0.value||'',repRest:p1.value||'',setRest:e.restSet||''});
  const T=oldTot(e);if(T.dist!=null)e.rDist=+T.dist.toFixed(2);if(T.time!=null)e.rTime=mmss(T.time);if(T.hr!=null)e.rHr=Math.round(T.hr);if(N(p0.dSpeed))e.rSpeed=N(p0.dSpeed);
  if(e.dSets!=null)e.rSets=e.dSets;if(e.dReps!=null)e.rReps=e.dReps;if(e.dHrMax!=null)e.rHrMax=e.dHrMax;
  e.obj=e.obj||'';e.rows=e.rows||[mkRow(),mkRow()];e.type=e.model==='hiit'?'hiit':'carrera';
  ['ph','sub','dSets','dReps','dHrMax','restSet','method','measure','value','restRep','dDist','dSpeed','dHr','dTime'].forEach(k=>delete e[k]);return true}
/* cálculos */
function parseTD(v){v=String(v||'').trim().toLowerCase().replace(',','.');if(!v)return null;
  let m;if((m=v.match(/^([\d.]+)\s*km$/)))return {d:+m[1]};if((m=v.match(/^([\d.]+)\s*m$/)))return {d:+m[1]/1000};
  if((m=v.match(/^(\d+):(\d{1,2})$/)))return {t:+m[1]+ +m[2]/60};
  if(/['"’´s]|min/.test(v)){const mm=v.match(/([\d.]+)\s*(?:'|’|´|min)(?!')/),ss=v.match(/([\d.]+)\s*(?:''|"|s\b|seg)/);const t=(mm?+mm[1]:0)+(ss?+ss[1]/60:0);return t?{t}:null}
  const n=+v;if(isNaN(n))return null;return n>=50?{d:n/1000}:{t:n}}
const vamAt=date=>{const a=P.vam.filter(x=>N(x.kmh)).sort((x,y)=>(x.date||'').localeCompare(y.date||''));let r=null;for(const x of a)if(!x.date||!date||x.date<=date)r=x;return N((r||a.at(-1))?.kmh)};
const spd=(pct,man,date)=>N(man)??(N(pct)&&vamAt(date)?vamAt(date)*N(pct)/100:null);
function legOf(td,sp){const p=parseTD(td);if(!p)return {d:null,t:null};if(p.d!=null)return {d:p.d,t:sp?p.d/sp*60:null};return {t:p.t,d:sp?sp*p.t/60:null}}
function planTot(e,date){const m=e.model;const R=v=>parseTD(v)?.t??parseMin(v);
  if(m==='hiit'){const w=parseTD(e.work),s=N(e.sets)||1,rest=R(e.rest)||0;const t=w&&w.t!=null?w.t*s+rest*Math.max(0,s-1):null;return {dist:w&&w.d!=null?w.d*s:null,time:t,speed:null}}
  if(m==='velocidad'){const sp=spd(e.vam,e.vel,date);const L=legOf(e.td,sp);const r=N(e.reps)||1,s=N(e.sets)||1;const rr=R(e.repRest)||0,sr=R(e.setRest)||0;
    return {dist:L.d!=null?L.d*r*s:null,time:L.t!=null?L.t*r*s+rr*Math.max(0,r-1)*s+sr*Math.max(0,s-1):null,work:L.t!=null?L.t*r*s:null,speed:sp}}
  if(m==='rodaje'){const sp=spd(e.vam,e.vel,date);let d=N(e.dist),t=parseMin(e.time);if(d!=null&&t==null&&sp)t=d/sp*60;if(d==null&&t!=null&&sp)d=sp*t/60;return {dist:d,time:t,speed:sp??(d&&t?d/(t/60):null)}}
  if(m==='variable'){let d=0,t=0,hd=false,ht=false;(e.rows||[]).forEach(r=>{const L=legOf(r.td,spd(r.vam,r.vel,date));if(L.d!=null){d+=L.d;hd=true}if(L.t!=null){t+=L.t;ht=true}});return {dist:hd?d:null,time:ht?t:null,speed:hd&&ht&&t?d/(t/60):null}}
  return {dist:null,time:null,speed:null}}
function taskTot(e,date){const h=N(e.rHr);if(e.tot)return {...e.tot,hr:e.tot.hr??h,src:'garmin'};
  if(e.real){const p=planTot({...e.real,model:e.model},date);return {...p,speed:p.speed??(p.dist&&p.time?p.dist/(p.time/60):null),hr:h,src:'real'}}
  const p=planTot(e,date);return {...p,hr:h,src:'plan'}}
const PFIELDS=["model","mk","element","work","workU","tdU","intensity","sets","rest","vam","vel","reps","td","repRest","setRest","dist","time","zone"];
function realFrom(e){const r={};PFIELDS.forEach(k=>r[k]=e[k]??null);r.rows=(e.rows||[]).map(x=>({...x,id:uid()}));
  if(e.model==='rodaje'){if(N(e.rDist)!=null)r.dist=N(e.rDist);if(e.rTime)r.time=e.rTime;if(N(e.rSpeed)!=null)r.vel=N(e.rSpeed)}return r}
function ensureReal(e){if(e.real)return false;e.real=realFrom(e);return true}
function presc(e,date){const m=e.model;const pace=sp=>sp?`${r1(sp)} km/h · ${mmss(60/sp)}/km`:'';
  if(m==='hiit')return [`${N(e.sets)?e.sets+' × ':''}${fmtTD(e.work)||'?'}`,e.element||'',e.intensity?'@ '+e.intensity:'',e.rest?`(rec. ${e.rest})`:''].filter(Boolean).join(' ');
  if(m==='velocidad'){const sp=spd(e.vam,e.vel,date);const S=N(e.sets),Rp=N(e.reps);const core=`${Rp?Rp+' × ':''}${fmtTD(e.td)||'?'}`;
    return [`${S>1?S+' × (':''}${core}${S>1?')':''}`,N(e.vam)?`@ ${e.vam} % VAM`:'',sp?`(${pace(sp)})`:'',e.repRest?`· r: ${e.repRest}`:'',S>1&&e.setRest?`· R: ${e.setRest}`:''].filter(Boolean).join(' ')}
  if(m==='rodaje'){const T=planTot(e,date);return [T.dist!=null?r2(T.dist)+' km':'',T.time!=null?`(${mmss(T.time)})`:'',N(e.vam)?`@ ${e.vam} % VAM`:'',T.speed?`(${pace(T.speed)})`:'',e.zone?`· ${e.zone}`:''].filter(Boolean).join(' ')||'—'}
  return (e.rows||[]).filter(r=>r.td||r.vam).map(r=>{const sp=spd(r.vam,r.vel,date);return `${fmtTD(r.td)||'?'}${N(r.vam)?` @ ${r.vam} % VAM`:''}${sp?` (${mmss(60/sp)}/km)`:''}`}).join(' + ')||'—'}
const prescFull=(e,date)=>{const sub=((e.mk||'').split('|')[1]||'').toLowerCase();const meth=e.model==='hiit'?'HIIT':e.model==='velocidad'?methLabel(e.mk):'Continuo '+sub;return `${meth}: ${presc(e,date)}${e.obj?' — '+objLabel(e.obj):''}`};

const enduName=e=>{const m=e.model||(etype(e)==='hiit'?'hiit':'rodaje');return m==='hiit'?'HIIT'+(e.element?' · '+e.element:''):(MODELS[m]+(e.mk?' · '+methLabel(e.mk).replace(/^Continuo variable · /,''):''))};
const enduPlanText=(e,date)=>prescFull(e,date);

/* edición */
const zoneIn=(path,v)=>`<input class="ti" style="min-width:7em" list="zoneList" data-b="${path}" value="${esc(v??'')}" placeholder="<R2+ (<65%)">`;
const MSUB={rodaje:['Extensivo','Intensivo'],variable:['Variable 1','Variable 2']};
const methSel=(path,v,model)=>{const [f,sb]=(v||'').split('|');
  if(MSUB[model])return `<select class="ti" style="min-width:9em" data-mk="${path}" data-part="s" data-fam="continuo">${MSUB[model].map(x=>`<option ${x===sb?'selected':''}>${x}</option>`).join('')}</select>`;
  const fams=METH.filter(x=>x[0]==='interval'||x[0]==='series');const F=fams.find(x=>x[0]===f)||fams[0];
  return `<span class="row" style="gap:4px;flex-wrap:nowrap"><select class="ti" style="min-width:9em" data-mk="${path}" data-part="f">${fams.map(([k,l])=>`<option value="${k}" ${F[0]===k?'selected':''}>${l}</option>`).join('')}</select><select class="ti" style="min-width:9em" data-mk="${path}" data-part="s" data-fam="${F[0]}">${F[2].map(x=>`<option ${x===sb?'selected':''}>${x}</option>`).join('')}</select></span>`};
const objSel=(path,v)=>{const cur=objLabel(v);return `<select class="inp" style="width:auto;min-height:36px;padding:4px 8px" data-b="${path}"><option value="">Objetivo…</option>${OBJS.map(o=>`<option ${o===cur?'selected':''}>${o}</option>`).join('')}</select>`};
const cIn=(path,v,w='4.5em',num=true,ph='')=>`<input class="ti ${num?'nr':''}" style="min-width:${w}" ${num?'inputmode="decimal" data-t="n"':''} data-b="${path}" value="${esc(v??'')}" placeholder="${esc(ph)}">`;
const calc=v=>`<td class="n calc">${v}</td>`;
function tdSplit(td){const p=String(td??'').trim();if(!p)return ['time',''];let m;
  if((m=p.match(/^([\d.,]+)\s*km$/i)))return ['km',m[1]];if((m=p.match(/^([\d.,]+)\s*m$/i)))return ['m',m[1]];
  const x=parseTD(p);if(!x)return ['time',p];if(x.d!=null)return x.d>=1&&/km/i.test(p)?['km',String(x.d)]:['m',String(Math.round(x.d*1000))];return ['time',mmss(x.t)]}
function tdJoin(u,v){v=String(v||'').trim().replace(',','.');if(!v)return '';if(u==='km')return (parseFloat(v)||'')+(parseFloat(v)?' km':'');if(u==='m')return (parseFloat(v)||'')+(parseFloat(v)?' m':'');
  if(/^\d+(\.\d+)?$/.test(v))return mmss(+v);const t=parseTD(v);return t&&t.t!=null?mmss(t.t):v}
