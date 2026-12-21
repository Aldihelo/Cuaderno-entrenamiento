"use strict";
/* ============ ASCENDR · módulo 18: similitud con margen del ±10 %, aviso de riesgo, carga por %RM y bloques complementarios ============ */

/* ---------- similitud: dentro de ±10 % no cuenta como discrepancia ---------- */
const TOL=0.10;
const volOf=(ser,reps)=>{const s=N(ser),r=numLoad(reps);return s!=null&&r!=null?s*r:null};
itemSim=function(p,l,endu,date){const cs=[];const c=(a,b)=>{a=N(a);b=N(b);if(a==null||b==null||a===0)return;const d=Math.abs(b-a)/Math.abs(a);cs.push(d<=TOL+1e-9?1:Math.max(0,1-d))};
  if(endu){const A0=planTot(p,date),B=l.real?planTot({...l.real,model:l.model||p.model},date):taskTot(l,date);c(A0.dist,B.dist);c(A0.time,B.time);c(A0.speed,B.speed);return cs.length?cs.reduce((x,y)=>x+y,0)/cs.length:1}
  const vp=volOf(p.ser,p.reps),vl=volOf(l.dSer,l.dReps);if(vp!=null&&vl!=null)c(vp,vl);else{c(p.ser,l.dSer);c(numLoad(p.reps),numLoad(l.dReps))}
  c(numLoad(p.load),l.dLoad);
  if(p.mode==='vbt'){const rm=N(l.dRm)??(N(l.dLoad)!=null&&rmAt(l.name,date)?N(l.dLoad)/rmAt(l.name,date)*100:null);c(p.rm,rm);c(p.pv,l.dPv)}
  if(p.mode==='ce'){c(p.ceE,l.dCeE);c(p.ceT,l.dCeT)}
  return cs.length?cs.reduce((a,b)=>a+b,0)/cs.length:1};
/* un bloque complementario añadido en Entrenamiento que no estaba en el plan no resta similitud */
similarity=function(s,date){if(s.status==='skipped')return 0;const pl=findPlan(s.planRef);if(!pl)return null;const P0=itemsOf(pl.d);if(!P0.length)return null;
  const inPlan=new Set((pl.d.blocks||[]).map(b=>b.compRef).filter(Boolean));
  const L0=itemsOf({blocks:(s.blocks||[]).filter(b=>!b.compRef||inPlan.has(b.compRef))}).map(x=>({...x,used:false}));let tot=0;
  P0.forEach(p=>{const l=L0.find(x=>!x.used&&x.k===p.k);if(!l)return;l.used=true;if(!l.it.done)return;tot+=itemSim(p.it,l.it,p.endu,date)});
  const extra=L0.filter(x=>!x.used&&x.it.done).length;return tot/(P0.length+extra)*100};

/* ---------- aviso: más de un 10 % por encima de lo planificado ---------- */
function overLoad(s,date){if(s.status==='skipped')return [];const pl=findPlan(s.planRef);if(!pl)return [];const out=[];const L0=itemsOf(s).map(x=>({...x,used:false}));
  const up=(a,b)=>{a=N(a);b=N(b);return a!=null&&b!=null&&a>0&&b>a*(1+TOL)+1e-9?Math.round((b-a)/a*100):null};
  itemsOf(pl.d).forEach(p=>{const l=L0.find(x=>!x.used&&x.k===p.k);if(!l)return;l.used=true;if(!l.it.done)return;const nm=p.endu?enduName(p.it):p.it.name;const why=[];
    if(p.endu){const A0=planTot(p.it,date),B=l.it.real?planTot({...l.it.real,model:l.it.model||p.it.model},date):taskTot(l.it,date);const v=up(A0.dist,B.dist)??up(A0.time,B.time);if(v)why.push(`volumen +${v} %`);const i=up(A0.speed,B.speed);if(i)why.push(`intensidad +${i} %`)}
    else{const v=up(volOf(p.it.ser,p.it.reps),volOf(l.it.dSer,l.it.dReps));if(v)why.push(`volumen +${v} %`);
      let pLoad=numLoad(p.it.load);if(pLoad==null){const sg=loadSug(pl.m,pl.w,p.it,pl.date);if(sg&&sg.kr)pLoad=sg.kr}
      const i=up(pLoad,l.it.dLoad)??(p.it.mode==='vbt'?up(p.it.rm,l.it.dRm):null);if(i)why.push(`intensidad +${i} %`)}
    if(why.length)out.push(`${nm}: ${why.join(', ')}`)});
  return out}
{const _sc=sessCard;sessCard=function(date,si,s){let h=_sc(date,si,s);const ov=overLoad(s,date);
  if(ov.length){const k=h.indexOf('<div class="daybody">');const al=`<div class="alert" style="margin:10px 14px 0"><b>⚠ Aumenta el riesgo de lesión.</b> Se ha hecho más de un 10 % por encima de lo planificado: ${ov.map(esc).join(' · ')}.</div>`;if(k>=0)h=h.slice(0,k)+al+h.slice(k)}
  const cs=compsFor(date,s);if(cs.length&&s.status!=='skipped'){h=h.replace(/(<button class="btn sm" data-a="blkAddLog"[^>]*data-v="fuerza">\+ Bloque<\/button>)/,`$1<button class="btn sm" data-a="compLog" data-date="${date}" data-sid="${s.id}">+ Bloque complementario</button>`)}
  return h}}

/* ---------- carga sugerida: registro explícito del %RM o estimación del RM ---------- */
function pctRec(name,pr,date){const k=nk(name);const L=P.vbt.filter(e=>nk(e.ex)===k&&N(e.int)!=null&&Math.abs(N(e.int)-pr)<1e-6&&N(e.load)!=null).sort((a,b)=>(a.date||'').localeCompare(b.date||''));let r=null;for(const e of L)if(!date||!e.date||e.date<=date)r=e;return r||L.at(-1)||null}
{const _ls=loadSug;loadSug=function(m,w,it,date){if(!it.name)return _ls(m,w,it,date);const me=m.main.find(x=>x.name&&nk(x.name)===nk(it.name));const pr=(it.mode==='vbt'?N(it.rm):null)??(me&&me.mode!=='ce'?N(me.ir?.[w]):null);
  if(pr!=null){const r=pctRec(it.name,pr,date);if(r){const kr=N(r.load);return {kr,pr,exp:true,txt:`${r1(kr)} kg · registrado al ${pr} %RM${r.date?` (${fmtD(r.date)})`:''}${N(r.vel)!=null?` · ${r2(N(r.vel))} m/s`:''}`}}}
  return _ls(m,w,it,date)}}
/* al registrar desde el plan, si el ejercicio no tiene carga escrita, se propone la sugerida */
{const _lb=logBlocks;logBlocks=function(pl){const b=_lb(pl);(b||[]).forEach(bl=>(bl.items||[]).forEach(it=>{if(it.dLoad==null&&bl.cat!=='activacion'&&it.role!=='act'){const sg=loadSug(pl.m,pl.w,it,pl.date);if(sg&&sg.kr){it.dLoad=sg.kr;it.loadSug=true}}}));return b}}
{const _pt=planText;planText=function(it){const t=_pt(it);return it.loadSug&&!it.load?t+' · carga propuesta':t}}

/* ---------- bloques complementarios del microciclo ---------- */
/* m.micro[w].comp=[{cid,name,cat,org,rIn,rOut,items,endu}] · cada día los incluye con d.compRefs=[cid]
   y lleva una copia del bloque (compRef=cid) que se sincroniza sola, salvo en sesiones ya realizadas */
const compCopy=(cp,id)=>({id:id||('cb_'+cp.cid),compRef:cp.cid,cat:cp.cat||'fuerza',org:cp.org||'vertical',name:cp.name||'Bloque complementario',rIn:cp.rIn??"1'",rOut:cp.rOut??"2'",items:JSON.parse(JSON.stringify(cp.items||[])),endu:JSON.parse(JSON.stringify(cp.endu||[]))});
function syncComp(p){if(!p||!p.mesos)return;const keep=P;P=p;try{p.mesos.forEach(m=>Object.values(m.micro||{}).forEach(c=>{const comps=c.comp||[];
  (c.days||[]).forEach(d=>{if(logOf(d.id))return;const want=(d.compRefs||[]).filter(cid=>comps.some(x=>x.cid===cid&&!Array.isArray(x.wds)));/* v5.08: con cp.wds el bloque ya no va dentro de la sesión */if(d.compRefs&&want.length!==d.compRefs.length)d.compRefs=want;
    d.blocks=(d.blocks||[]).filter(b=>!b.compRef||want.includes(b.compRef));
    want.forEach(cid=>{const cp=comps.find(x=>x.cid===cid);const i=d.blocks.findIndex(b=>b.compRef===cid);const cc=compCopy(cp,i>=0?d.blocks[i].id:null);if(i<0)d.blocks.push(cc);else if(JSON.stringify(d.blocks[i])!==JSON.stringify(cc))d.blocks[i]=cc})})}))}finally{P=keep}}
{const _t=touch;touch=function(id){if(TAB==='programacion'&&P)syncComp(P);_t(id)}}
function compsFor(date,s){const pl=s&&findPlan(s.planRef);if(pl)return pl.m.micro[pl.w]?.comp||[];
  for(const m of P.mesos){const i=Math.floor(dd(wkDate(m,0),pd(date))/7);if(i>=0&&i<m.weeks.length)return m.micro[i]?.comp||[]}return []}
{const _mc=V.microciclo;V.microciclo=()=>{let h=_mc();const m=selMeso();if(!m)return h;const mi=P.mesos.indexOf(m),w=P.ui.week,c=m.micro[w];const days=c?.days||[],comps=c?.comp||[];const date=fd(wkDate(m,w));
  const cards=comps.map((cp,ci)=>{const cb=`mesos.${mi}.micro.${w}.comp.${ci}`;
    const wds=compWds(m,w,cp),wk=fd(wkDate(m,w));
    const dayChk=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((l,wd)=>{const on=wds.includes(wd);const done=on&&weekComps(m,w,null,loggedIds()).some(x=>x.d.compRef===cp.cid&&x.d.wd===wd&&logOf(x.d.id));
      return `<label class="row cwd" style="gap:4px;font-weight:600" title="${l}"><input type="checkbox" class="ck" data-a="compWd" data-ci="${ci}" data-wd="${wd}" ${on?'checked':''} aria-label="${l}"> ${l.slice(0,3)}${done?' <span class="small muted">(realizada)</span>':''}</label>`}).join('');
    const body=cp.cat==='resistencia'?`${(cp.endu||[]).map((e,ei)=>enduPlan(`${cb}.endu.${ei}`,e,date)).join('')}<button class="btn sm" style="margin-top:8px" data-a="enduItAdd" data-p="${cb}">+ Tarea de resistencia</button>`
      :`<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Tipología</th><th>Ejercicio</th><th class="n">Series</th><th>Reps</th>${cp.cat==='activacion'?'':'<th>Intensidad</th><th>Carga</th>'}<th></th></tr></thead><tbody>${(cp.items||[]).map((it,ii)=>itemRow(m,w,`${cb}.items.${ii}`,it,date,cp.cat==='activacion')).join('')}</tbody></table></div><button class="btn sm" style="margin-top:8px" data-a="itAdd" data-p="${cb}">+ Ejercicio</button>`;
    return `<div class="blk comp" style="--bc:var(--gold)"><div class="blkhead"><span class="blktitle">Complementario ${ci+1}</span><label class="f" style="flex:1 1 200px">Nombre<input class="inp" data-b="${cb}.name" value="${esc(cp.name)}"></label>
      <label class="f">Tipo de bloque<select class="inp" data-b="${cb}.cat">${Object.entries(CATS).map(([k,l])=>`<option value="${k}" ${cp.cat===k?'selected':''}>${l}</option>`).join('')}</select></label>
      <span class="row" style="margin-left:auto"><button class="btn sm ghost" data-a="compDel" data-ci="${ci}">Eliminar</button></span></div>
      <div class="small" style="margin:8px 0 4px;font-weight:700">Días de la semana:</div><div class="row" style="gap:12px;flex-wrap:wrap">${dayChk}</div>${body}</div>`}).join('');
  const sec=`<div class="sec card" id="compSec"><div class="row sp"><div><h3>Bloques complementarios</h3><p class="small muted" style="margin:2px 0 0">Se crean una vez y se colocan en los días de la semana que quieras, haya o no sesión ese día. Cada día sale en Entrenamiento como una sesión complementaria aparte y, si cambias el bloque, cambia en todos esos días (salvo en las sesiones ya realizadas). También se pueden añadir desde Entrenamiento.</p></div><button class="btn" data-a="compAdd">+ Bloque complementario</button></div>${cards}</div>`;
  const k=h.indexOf('<datalist id="exList">');h=k<0?h+sec:h.slice(0,k)+sec+h.slice(k);
  AFTER.push(()=>{const od=days.find(d=>d.id===P.ui.openDay);if(!od)return;const els=[...document.querySelectorAll('.day.open .daybody > .blk')];
    (od.blocks||[]).forEach((b,bi)=>{const el=els[bi];if(!b.compRef||!el)return;el.classList.add('comp');el.querySelectorAll('input,select,textarea,button').forEach(x=>{x.disabled=true});
      el.insertAdjacentHTML('afterbegin',`<div class="small" style="font-weight:700;color:var(--gold);margin-bottom:6px">Bloque complementario «${esc(b.name)}» · se edita en «Bloques complementarios»${logOf(od.id)?' (sesión realizada: versión conservada)':''}</div>`)})});
  return h}}
A.compAdd=()=>{const {m,w}=curMicroWeek();if(!m)return;mut(()=>{m.micro[w]=m.micro[w]||{days:[]};const c=m.micro[w];c.comp=c.comp||[];c.comp.push({cid:'c'+uid(),name:'Bloque complementario '+(c.comp.length+1),cat:'fuerza',org:'vertical',rIn:"1'",rOut:"2'",items:[],endu:[]})})};
A.compDel=d=>{const {m,w}=curMicroWeek();const cp=m?.micro[w]?.comp?.[+d.ci];if(!cp)return;confirmM('Eliminar bloque complementario',`Se quitará «${cp.name}» de los días de la semana en que está (las sesiones ya realizadas se conservan).`,()=>mut(()=>{m.micro[w].comp.splice(+d.ci,1)}),'Eliminar')};
A.compDay=d=>{const {m,w}=curMicroWeek();const c=m?.micro[w];const cp=c?.comp?.[+d.ci],day=c?.days?.[+d.di];if(!cp||!day)return;
  if(logOf(day.id)){render();modal('Sesión ya realizada',`<p>«${esc(day.name||'Esta sesión')}» ya se registró: conserva la versión con la que se hizo.</p>`,[{l:'Vale',pri:true}]);return}
  mut(()=>{day.compRefs=day.compRefs||[];const i=day.compRefs.indexOf(cp.cid);if(i<0)day.compRefs.push(cp.cid);else day.compRefs.splice(i,1)})};
/* v5.08: marcar o quitar un día de la semana; la primera vez pasa los datos antiguos (d.compRefs) a cp.wds */
A.compWd=d=>{const {m,w}=curMicroWeek();const c=m?.micro[w];const cp=c?.comp?.[+d.ci];const wd=+d.wd;if(!cp||!(wd>=0&&wd<=6))return;
  const cur=compWds(m,w,cp);const on=cur.includes(wd);
  if(on){const v=weekComps(m,w,null,loggedIds()).find(x=>x.d.compRef===cp.cid&&x.d.wd===wd);if(v&&logOf(v.d.id)){render();modal('Sesión ya realizada',`<p>La sesión complementaria de ese día ya se registró: se conserva tal como se hizo.</p>`,[{l:'Vale',pri:true}]);return}}
  mut(()=>{const legacy=!Array.isArray(cp.wds);cp.wds=on?cur.filter(x=>x!==wd):[...cur,wd].sort((a,b)=>a-b);
    if(legacy)(c.days||[]).forEach(day=>{if(logOf(day.id)||!(day.compRefs||[]).includes(cp.cid))return;
      /* la sesión complementaria ya registrada con el id antiguo conserva su vínculo */
      if(logOf(day.id+COMPSEP+cp.cid))return;day.compRefs=day.compRefs.filter(x=>x!==cp.cid);day.blocks=(day.blocks||[]).filter(b=>b.compRef!==cp.cid)})})};
A.compLog=d=>{const L=P.log?.[d.date];const s=L&&(L.sessions||[]).find(x=>x.id===d.sid);if(!s)return;const cs=compsFor(d.date,s);if(!cs.length)return;
  modal('Añadir bloque complementario',`<div style="display:grid;gap:6px">${cs.map((cp,i)=>`<button class="btn" style="justify-content:flex-start;text-align:left" data-cpi="${i}"><span><b>${esc(cp.name)}</b><br><span class="small muted">${esc((cp.items||[]).map(x=>x.name).filter(Boolean).join(' · ')||(cp.endu||[]).map(enduName).join(' · ')||'Sin ejercicios')}</span></span></button>`).join('')}</div>`,[{l:'Cerrar'}]);
  $('#modalRoot').querySelectorAll('[data-cpi]').forEach(b=>b.addEventListener('click',()=>{const cp=cs[+b.dataset.cpi];$('#modalRoot').innerHTML='';
    mut(()=>{const blk=cloneFresh(compCopy(cp));blk.compRef=cp.cid;(blk.items||[]).forEach(it=>{it.done=true;it.dSer=N(it.ser);it.dReps=it.reps;it.dLoad=numLoad(it.load);if(it.mode==='vbt'){it.dRm=N(it.rm);it.dPv=N(it.pv)}if(it.mode==='ce'){it.dCeE=N(it.ceE);it.dCeT=N(it.ceT)}});(blk.endu||[]).forEach(e=>{ensureModel(e);e.done=true;e.real=realFrom(e)});s.blocks=s.blocks||[];s.blocks.push(blk)})}))};
