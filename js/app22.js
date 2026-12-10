"use strict";
/* ============ ASCENDR · módulo 22 ============
   - Similitud: el bloque de activación no cuenta (ni en lo planificado ni en lo realizado).
   - FC y recuperación en cada tarea de resistencia con archivo de Garmin: FC pico de la sesión y, en cada
     repetición, FC pico, FC al minuto y a los 3 minutos de empezar a bajar (se omite si la FC vuelve a subir
     antes porque empieza otra repetición) y tiempo hasta bajar a 130 ppm. Gráfica con las marcas.
   - Evolución › Resistencia: evolución de esas métricas entre sesiones que coinciden (mismo tipo, material,
     trabajo y recuperación; el número de repeticiones y la intensidad pueden cambiar).
   - Final de la sesión: RPE, duración y sRPE, escala de fatiga y comentarios, al final de la tarjeta.
   - Calendario: al pulsar un día, ventana con sus sesiones y comentarios (deportista y entrenador). */

/* ---------- similitud sin el bloque de activación ---------- */
similarity=function(s,date){if(s.status==='skipped')return 0;const pl=findPlan(s.planRef);if(!pl)return null;
  const noAct=bs=>(bs||[]).filter(b=>b.cat!=='activacion');const P0=itemsOf({blocks:noAct(pl.d.blocks)});if(!P0.length)return null;
  const inPlan=new Set((pl.d.blocks||[]).map(b=>b.compRef).filter(Boolean));
  const L0=itemsOf({blocks:noAct(s.blocks).filter(b=>!b.compRef||inPlan.has(b.compRef))}).map(x=>({...x,used:false}));let tot=0;
  P0.forEach(p=>{const l=L0.find(x=>!x.used&&x.k===p.k);if(!l)return;l.used=true;if(!l.it.done)return;tot+=itemSim(p.it,l.it,p.endu,date)});
  const extra=L0.filter(x=>!x.used&&x.it.done).length;return tot/(P0.length+extra)*100};

/* ---------- FC y recuperación ---------- */
const HR130=130,HRD=8;
/* media móvil de ±5 s: [t (s), FC suavizada, FC] */
function hrSmooth(pts){const a=(pts||[]).filter(p=>p&&p[2]).map(p=>[p[0],p[2]]);const out=[];let j=0,k=0,sum=0;
  for(let i=0;i<a.length;i++){const t=a[i][0];while(k<a.length&&a[k][0]<=t+5){sum+=a[k][1];k++}while(a[j][0]<t-5){sum-=a[j][1];j++}out.push([t,sum/(k-j),a[i][1]])}return out}
function hrAt(S,t){if(!S.length||t<S[0][0]||t>S.at(-1)[0])return null;let i=1;while(i<S.length&&S[i][0]<t)i++;if(i>=S.length)return S.at(-1)[1];
  const a=S[i-1],b=S[i];return b[0]===a[0]?b[1]:a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}
/* repeticiones esperadas: HIIT = series realizadas; intervalos = reps × series; continuo = 1 */
function repsOf(e){const R=e.real||e;const m=e.model||(etype(e)==='hiit'?'hiit':'rodaje');
  if(m==='hiit')return N(R.sets)||N(e.sets)||null;if(m==='velocidad'){const r=N(R.reps)||N(e.reps),s=N(R.sets)||N(e.sets)||1;return r?r*s:null}return 1}
/* picos y valles con histéresis de 8 ppm; cada repetición va de su pico al siguiente valle (cuando la FC vuelve a subir) */
function hrRecovery(pts,n){const S=hrSmooth(pts);if(S.length<5)return null;const ext=[];let up=true,mi=0;
  for(let i=1;i<S.length;i++){const v=S[i][1];if(up){if(v>S[mi][1])mi=i;else if(S[mi][1]-v>=HRD){ext.push({P:true,i:mi});up=false;mi=i}}
    else{if(v<S[mi][1])mi=i;else if(v-S[mi][1]>=HRD){ext.push({P:false,i:mi});up=true;mi=i}}}
  if(up&&mi>0&&ext.length&&!ext.at(-1).P)ext.push({P:true,i:mi,last:true});if(!ext.some(x=>x.P))ext.push({P:true,i:S.reduce((b,x,i)=>x[1]>S[b][1]?i:b,0),last:true});
  const max=Math.max(...S.map(x=>x[2]));let reps=[];
  ext.forEach((x,k)=>{if(!x.P)return;const prevT=ext.slice(0,k).reverse().find(y=>!y.P),nextT=ext.slice(k+1).find(y=>!y.P);
    const a=prevT?prevT.i:0,b=nextT?nextT.i:S.length-1;let pk=0;for(let i=a;i<=b;i++)pk=Math.max(pk,S[i][2]);
    /* empieza a bajar: último punto que sigue a ≤ 2 ppm del pico antes de la caída (la FC suele hacer meseta al final del trabajo) */
    let id=x.i;for(let i=x.i;i<b;i++)if(S[i][1]>=S[x.i][1]-2)id=i;else if(S[x.i][1]-S[i][1]>4)break;const tp=S[id][0],tEnd=S[b][0];const v1=tp+60<=tEnd?hrAt(S,tp+60):null,v3=tp+180<=tEnd?hrAt(S,tp+180):null;
    let t130=null,st130='';if(pk<=HR130)st130='na';else{for(let i=id;i<=b;i++)if(S[i][1]<=HR130){t130=S[i][0]-tp;break}if(t130==null)st130='no'}
    reps.push({tp,tEnd,peak:pk,hr1:v1!=null?Math.round(v1):null,hr3:v3!=null?Math.round(v3):null,t130,st130})});
  if(n&&reps.length>n)reps=reps.map((r,i)=>({r,i})).sort((p,q)=>q.r.peak-p.r.peak||p.i-q.i).slice(0,n).sort((p,q)=>p.i-q.i).map(x=>x.r);
  else if(!n)reps=reps.filter(r=>r.peak>=max-20);
  return {max,reps,S}}
const ss2=s=>s==null?'—':`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`;
const t130Txt=r=>r.st130==='na'?'<span class="muted">pico ≤ 130</span>':r.st130==='no'?'<span class="muted">no baja de 130</span>':`<b>${ss2(r.t130)}</b>`;
const hrDrop=(v,pk)=>v==null?'<span class="muted" title="Se omite: la FC vuelve a subir antes (empieza otra repetición) o termina el registro">—</span>':`${v} <span class="small muted">(−${pk-v})</span>`;
/* gráfica: FC (suavizada), línea de 130 ppm, pico (dorado), 1 min (azul) y 3 min (verde) */
function recSvg(R){const S=R.S;const W=640,H=210,l=40,r=10,t=14,b=26;const x0=S[0][0],x1=S.at(-1)[0]||1;const lo=Math.min(HR130,...S.map(x=>x[1]))-5,hi=Math.max(...S.map(x=>x[2]))+8;
  const X=s=>l+(s-x0)/(x1-x0||1)*(W-l-r),Y=v=>t+(hi-v)/(hi-lo||1)*(H-t-b);const line=S.map(p=>`${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  const ty=[];for(let v=Math.ceil(lo/20)*20;v<=hi;v+=20)ty.push(v);const span=(x1-x0)/60,stp=span>60?10:span>20?5:span>8?2:1;const tx=[];for(let m=0;m<=span;m+=stp)tx.push(m);
  const dots=R.reps.map((p,i)=>`<circle cx="${X(p.tp)}" cy="${Y(p.peak)}" r="4.5" fill="var(--gold)"><title>Rep. ${i+1}: pico ${p.peak} ppm</title></circle><text x="${X(p.tp)}" y="${Y(p.peak)-8}" text-anchor="middle" class="ax">${i+1}</text>`+
    (p.hr1!=null?`<circle cx="${X(p.tp+60)}" cy="${Y(p.hr1)}" r="3.5" fill="var(--blue)"><title>Rep. ${i+1}: ${p.hr1} ppm al minuto</title></circle>`:'')+
    (p.hr3!=null?`<circle cx="${X(p.tp+180)}" cy="${Y(p.hr3)}" r="3.5" fill="var(--ok)"><title>Rep. ${i+1}: ${p.hr3} ppm a los 3 min</title></circle>`:'')).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Frecuencia cardiaca de la sesión">
   ${ty.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end" class="ax">${v}</text>`).join('')}
   ${tx.map(m=>`<text x="${X(x0+m*60)}" y="${H-8}" text-anchor="middle" class="ax">${m}′</text>`).join('')}
   <line x1="${l}" x2="${W-r}" y1="${Y(HR130)}" y2="${Y(HR130)}" stroke="var(--bad)" stroke-dasharray="5 4"/><text x="${W-r}" y="${Y(HR130)-4}" text-anchor="end" class="ax" style="fill:var(--bad)">130 ppm</text>
   <polyline points="${line}" fill="none" stroke="var(--bad)" stroke-width="1.8" opacity=".85"/>${dots}</svg>`}
function recTable(R){return `<div class="scroll"><table class="t" style="margin-top:6px"><thead><tr><th>Rep.</th><th class="n">FC pico</th><th class="n">FC a 1 min</th><th class="n">FC a 3 min</th><th class="n">Hasta 130 ppm</th></tr></thead><tbody>
  ${R.reps.map((p,i)=>`<tr><td>${i+1}</td><td class="n"><b>${p.peak}</b></td><td class="n">${hrDrop(p.hr1,p.peak)}</td><td class="n">${hrDrop(p.hr3,p.peak)}</td><td class="n">${t130Txt(p)}</td></tr>`).join('')}</tbody></table></div>`}
const TRQ=new Set();
function trNeed(id){if(TR[id]||TRQ.has(id))return;TRQ.add(id);Promise.resolve(loadTrack(id)).then(()=>{if(TR[id])render()})}
function recBox(e){const id=e.trk;if(!id)return '';const pts=TR[id];if(!pts){trNeed(id);return `<div class="rec small muted" style="margin-top:8px">Cargando la frecuencia cardiaca…</div>`}
  const R=hrRecovery(pts,repsOf(e));if(!R||!R.reps.length)return `<div class="rec small muted" style="margin-top:8px">El archivo no tiene frecuencia cardiaca.</div>`;
  return `<details class="rec" open><summary>FC y recuperación · <span class="muted" style="font-weight:500">FC pico de la sesión</span> ${R.max} ppm</summary>
   <div class="fig rec-fig">${recSvg(R)}</div>
   <div class="legend"><span><i style="background:var(--gold)"></i>Pico de cada repetición</span><span><i style="background:var(--blue)"></i>1 min después</span><span><i style="background:var(--ok)"></i>3 min después</span><span><i style="background:var(--bad)"></i>130 ppm</span></div>
   ${recTable(R)}<p class="small muted" style="margin:4px 0 0">Los minutos se cuentan desde que la FC empieza a bajar. Si vuelve a subir antes (empieza otra repetición), esa marca no se muestra.</p></details>`}
{const _el=enduLog;enduLog=function(eb,e,date){const h=_el(eb,e,date);if(!e.trk)return h;const k=h.lastIndexOf('</div>');return k<0?h:h.slice(0,k)+recBox(e)+h.slice(k)}}

/* ---------- Evolución › Resistencia: sesiones que coinciden ---------- */
function recKey(e){const R=e.real||e;const m=e.model||(etype(e)==='hiit'?'hiit':'rodaje');const nt=v=>{const p=parseTD(v);return p?(p.d!=null?'d'+r2(p.d):'t'+r2(p.t)):''};
  const el=nk(R.element||e.element||'');
  if(m==='hiit'){const w=R.work||e.work||R.td||e.td,r=R.rest||e.rest||R.setRest||e.setRest;return {k:['hiit',el,nt(w),nt(r)].join('|'),lab:['HIIT',R.element||e.element,w?fmtTD(w)||w:'',r?'rec. '+(fmtTD(r)||r):''].filter(Boolean).join(' · ')}}
  const w=R.td||e.td||R.work||e.work||'';return {k:[m,e.mk||'',el,nt(w)].join('|'),lab:[enduName(e),R.element&&!enduName(e).includes(R.element)?R.element:'',w?fmtTD(w)||w:''].filter(Boolean).join(' · ')}}
function recGroups(){const G={};Object.entries(P.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach(s=>{if(s.status==='skipped')return;(s.blocks||[]).forEach(b=>(b.endu||[]).forEach(e=>{if(!e.trk||e.done===false)return;
  const {k,lab}=recKey(e);(G[k]=G[k]||{k,lab,L:[]}).L.push({date,e,s})}))}));
  return Object.values(G).filter(g=>new Set(g.L.map(x=>x.date)).size>=2).map(g=>({...g,L:g.L.sort((a,b)=>a.date.localeCompare(b.date))})).sort((a,b)=>b.L.at(-1).date.localeCompare(a.L.at(-1).date))}
const avgN=a=>{a=a.filter(v=>v!=null);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null};
function repChart(rows,f,unit){const W=960,H=220,l=40,r=10,t=12,b=24;const n=Math.max(...rows.map(x=>x.R.reps.length));const vals=rows.flatMap(x=>x.R.reps.map(f)).filter(v=>v!=null);if(!vals.length||n<1)return '<div class="empty small">Sin datos para esta métrica.</div>';
  const lo=Math.max(0,Math.min(...vals)*0.9),hi=Math.max(...vals)*1.08||1;const X=i=>l+(n<2?0.5:(i)/(n-1))*(W-l-r),Y=v=>t+(hi-v)/(hi-lo||1)*(H-t-b);const COL=['var(--gold)','var(--blue)','var(--ok)','var(--warn)','#c58af9','#5fd4d6'];
  const ty=[lo,(lo+hi)/2,hi];
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Comparación por repetición">${ty.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end" class="ax">${unit==='s'?ss2(v):Math.round(v)}</text>`).join('')}
   ${[...Array(n).keys()].map(i=>`<text x="${X(i)}" y="${H-6}" text-anchor="middle" class="ax">R${i+1}</text>`).join('')}
   ${rows.map((x,ri)=>{const c=COL[ri%COL.length];const p=x.R.reps.map((q,i)=>[i,f(q)]).filter(q=>q[1]!=null);return `<polyline points="${p.map(q=>`${X(q[0])},${Y(q[1])}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2"/>${p.map(q=>`<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="3.5" fill="${c}"><title>${esc(fmtD(x.date))} · R${q[0]+1}: ${unit==='s'?ss2(q[1]):Math.round(q[1])+' ppm'}</title></circle>`).join('')}`}).join('')}</svg>
   <div class="legend">${rows.map((x,ri)=>`<span><i style="background:${COL[ri%COL.length]}"></i>${esc(fmtDY(x.date))}</span>`).join('')}</div>`}
const RECM={t130:['Tiempo hasta 130 ppm',p=>p.t130,'s'],hr1:['FC a 1 min',p=>p.hr1,'ppm'],hr3:['FC a 3 min',p=>p.hr3,'ppm'],peak:['FC pico',p=>p.peak,'ppm']};
function recEvoSection(){const G=recGroups();if(!G.length)return '';const g=G.find(x=>x.k===P.ui.recGrp)||G[0];
  const miss=g.L.filter(x=>!TR[x.e.trk]);miss.forEach(x=>trNeed(x.e.trk));
  const sel=`<select class="inp" style="width:auto;max-width:100%" data-u="recGrp" aria-label="Sesión">${G.map(x=>`<option value="${esc(x.k)}" ${x===g?'selected':''}>${esc(x.lab)} (${new Set(x.L.map(y=>y.date)).size} sesiones)</option>`).join('')}</select>`;
  const head=`<div class="row sp"><h2>Recuperación de la FC</h2>${sel}</div><p class="small muted" style="margin:4px 0 0">Sesiones con archivo de Garmin que coinciden en tipo, material, trabajo y recuperación (el número de repeticiones puede cambiar).</p>`;
  if(miss.length)return `<div class="sec card" id="recEvo">${head}<div class="empty small" style="margin-top:10px">Cargando la frecuencia cardiaca…</div></div>`;
  const rows=g.L.map(x=>({date:x.date,R:hrRecovery(TR[x.e.trk],repsOf(x.e))})).filter(x=>x.R&&x.R.reps.length);
  if(rows.length<2)return `<div class="sec card" id="recEvo">${head}<div class="empty small" style="margin-top:10px">Hace falta frecuencia cardiaca en al menos dos de estas sesiones.</div></div>`;
  const pts=f=>rows.map(x=>[+pd(x.date),f(x)]).filter(p=>p[1]!=null);
  AFTER.push(()=>{lineChart($('#recEvoHr'),[{name:'FC pico',unit:' ppm',color:'var(--gold)',pts:pts(x=>x.R.max)},{name:'FC a 1 min (media)',unit:' ppm',color:'var(--blue)',pts:pts(x=>avgN(x.R.reps.map(p=>p.hr1)))},{name:'FC a 3 min (media)',unit:' ppm',color:'var(--ok)',pts:pts(x=>avgN(x.R.reps.map(p=>p.hr3)))}]);
    lineChart($('#recEvo130'),[{name:'Tiempo medio hasta 130 ppm',unit:' s',color:'var(--bad)',pts:pts(x=>avgN(x.R.reps.map(p=>p.t130)))}])});
  const mk=RECM[P.ui.recMet]?P.ui.recMet:'t130';const M=RECM[mk];
  return `<div class="sec card" id="recEvo">${head}
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));margin-top:10px">
    <div><h3>FC pico y recuperación</h3><div class="fig" style="min-height:220px"><svg id="recEvoHr"></svg></div></div>
    <div><h3>Tiempo medio hasta 130 ppm (s)</h3><div class="fig" style="min-height:220px"><svg id="recEvo130"></svg></div></div></div>
   <div class="row sp" style="margin-top:12px"><h3>Por repetición</h3><select class="inp" style="width:auto" data-u="recMet" aria-label="Métrica">${Object.entries(RECM).map(([k,v])=>`<option value="${k}" ${k===mk?'selected':''}>${v[0]}</option>`).join('')}</select></div>
   <div class="fig rec-fig">${repChart(rows,M[1],M[2])}</div>
   <div class="scroll"><table class="t" style="margin-top:8px"><thead><tr><th>Fecha</th><th class="n">Reps</th><th class="n">FC pico</th><th class="n">FC a 1 min (media)</th><th class="n">FC a 3 min (media)</th><th class="n">Hasta 130 ppm (media)</th></tr></thead><tbody>
    ${rows.slice().reverse().map(x=>{const a1=avgN(x.R.reps.map(p=>p.hr1)),a3=avgN(x.R.reps.map(p=>p.hr3)),at=avgN(x.R.reps.map(p=>p.t130));return `<tr><td style="white-space:nowrap"><button class="btn sm ghost" style="color:var(--blue)" data-a="calDay" data-v="${x.date}">${fmtDY(x.date)}</button></td><td class="n">${x.R.reps.length}</td><td class="n"><b>${x.R.max}</b></td><td class="n">${a1!=null?Math.round(a1):'—'}</td><td class="n">${a3!=null?Math.round(a3):'—'}</td><td class="n">${at!=null?ss2(at):'—'}</td></tr>`}).join('')}</tbody></table></div></div>`}
{const _ev=V.evolucion;V.evolucion=()=>{const h=_ev();if((P.ui.evoTab||'fuerza')!=='resistencia')return h;const sec=recEvoSection();if(!sec)return h;
  const i=h.indexOf('<div class="sec card" id="testsEvo">');return i<0?h+sec:h.slice(0,i)+sec+h.slice(i)}}

/* ---------- final de la sesión: RPE, fatiga y comentarios ---------- */
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);if(s.status==='skipped')return h;
  const tpl=document.createElement('template');tpl.innerHTML=h;const c=tpl.content;const body=c.querySelector('.daybody');const rpe=c.querySelector('input[data-b$=".rpe"]');if(!body||!rpe)return h;
  const row=rpe.closest('.row');const fat=c.querySelector('.fatiga');const fin=document.createElement('div');fin.className='fin';fin.innerHTML='<h3>Al terminar la sesión</h3>';
  const nt=row.querySelector('input[data-b$=".note"]');let com=null;
  if(nt){const lab=nt.closest('label');com=document.createElement('label');com.className='f';com.style.marginTop='12px';com.innerHTML=`Comentarios<textarea class="inp" rows="3" data-b="${esc(nt.dataset.b)}" placeholder="Sensaciones, molestias, cambios…">${esc(nt.value||'')}</textarea>`;if(lab)lab.remove()}
  row.style.marginTop='6px';fin.appendChild(row);if(fat)fin.appendChild(fat);if(com)fin.appendChild(com);body.appendChild(fin);return tpl.innerHTML}}

/* ---------- comentarios del calendario ---------- */
/* P.log[fecha].coms = [{id, uid, autor, rol, txt, ts}] (tabla registros: el deportista y su entrenador pueden escribir) */
let COMSNAP={pid:null,map:{}};
const comsOf=d=>((P&&P.log&&P.log[d])||{}).coms||[];
const comRol=()=>{const me=(ME&&ME.email||'').toLowerCase();if(P&&me&&(P.email||'').toLowerCase()===me)return 'deportista';return isAdmin()||(typeof ASATH!=='undefined'&&ASATH)?'entrenador':'deportista'};
{const _r=render;render=function(){_r();if(P){const m={};Object.entries(P.log||{}).forEach(([d,L])=>{if(L&&L.coms&&L.coms.length)m[d]=L.coms});COMSNAP={pid:P.id,map:m}}}}
/* si se elimina la última sesión de un día, sus comentarios se conservan */
{const _t=touch;touch=function(id){if(P&&COMSNAP.pid===P.id&&(!id||id===P.id)){P.log=P.log||{};Object.entries(COMSNAP.map).forEach(([d,c])=>{if(!P.log[d])P.log[d]={sessions:[],coms:c};else if(!P.log[d].coms)P.log[d].coms=c})}return _t(id)}}
{const _cal=calendar;calendar=function(){return _cal().replace(/data-a="calDay" data-v="(\d{4}-\d{2}-\d{2})" aria-label="([^"]*)"><span class="cn">(\d+)<\/span>/g,(m0,d,al,n)=>{const c=comsOf(d).length;
  return `data-a="calOpen" data-v="${d}" aria-label="${al}${c?` · ${c} comentario${c>1?'s':''}`:''}"><span class="cn">${n}${c?` <span class="cmk" aria-hidden="true">💬${c>1?c:''}</span>`:''}</span>`})}}
function comHtml(d){const L=comsOf(d);const me=ME&&ME.id;
  return L.length?`<div class="coms">${L.map(c=>`<div class="com ${c.rol==='entrenador'?'coach':''}"><div class="row sp"><span class="small"><b>${esc(c.autor||'')}</b> <span class="tag">${c.rol==='entrenador'?'Entrenador':'Deportista'}</span> <span class="muted">${esc(new Date(c.ts).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</span></span>${c.uid&&c.uid===me?`<button class="btn sm ghost" data-a="comDel" data-d="${d}" data-c="${esc(c.id)}" aria-label="Eliminar comentario">✕</button>`:''}</div><div style="white-space:pre-wrap;margin-top:2px">${esc(c.txt)}</div></div>`).join('')}</div>`:'<p class="small muted" style="margin:0">Aún no hay comentarios en este día.</p>'}
A.calOpen=d=>{const date=d.v;const it=dayStatus(date);
  modal(fmtDY(date)[0].toUpperCase()+fmtDY(date).slice(1),`<div>${it.length?it.map(i=>`<span class="pill ${i.cls}" style="display:inline-block;margin:0 4px 4px 0;font-size:13px">${esc(i.lab)}</span>`).join(''):'<span class="small muted">Sin sesiones.</span>'}</div>
   <div><div class="small" style="font-weight:700;margin-bottom:6px">Comentarios</div><div id="comBox">${comHtml(date)}</div></div>
   <label class="f">Nuevo comentario<textarea class="inp" id="comTx" rows="3" placeholder="Escribe un comentario para este día"></textarea></label><p class="small" id="comErr" style="margin:0;color:var(--bad)"></p>
   <div><button class="btn pri" data-a="comAdd" data-d="${date}">Comentar</button></div>`,
   [{l:'Cerrar'},{l:'Ir al entrenamiento',f:()=>{A.calDay({v:date})}}]);const f=$('#comTx');if(f)f.focus()};
async function comPersistHeld(date){/* si ese día tiene cambios de sesión sin guardar, el comentario se guarda ya sobre la última versión guardada */
  if(!(typeof HOLD!=='undefined'&&HOLD.pid===P.id&&HOLD.log.has(date))||!sb)return;const sv=SAVED[P.id];if(!sv)return;
  const base=sv.log&&sv.log[date]!=null?JSON.parse(sv.log[date]):{sessions:[]};base.coms=JSON.parse(JSON.stringify(comsOf(date)));
  try{const {error}=await sb.from('registros').upsert({deportista_id:P.id,fecha:date,datos:base});if(error)throw error;sv.log[date]=JSON.stringify(base)}catch(e){console.error(e)}}
A.comAdd=d=>{const date=d.d;const tx=$('#comTx');const v=(tx&&tx.value||'').trim();if(!v){const e=$('#comErr');if(e)e.textContent='Escribe el comentario.';return}
  const c={id:uid(),uid:ME?ME.id:null,autor:MYNAME||'',rol:comRol(),txt:v.slice(0,2000),ts:new Date().toISOString()};
  mut(()=>{P.log=P.log||{};P.log[date]=P.log[date]||{sessions:[]};(P.log[date].coms=P.log[date].coms||[]).push(c);COMSNAP.map[date]=P.log[date].coms});
  comPersistHeld(date);const box=$('#comBox');if(box)box.innerHTML=comHtml(date);if(tx){tx.value='';tx.focus()}};
A.comDel=d=>{const date=d.d;const L=comsOf(date);const c=L.find(x=>x.id===d.c);if(!c||!ME||c.uid!==ME.id)return;
  mut(()=>{const n=L.filter(x=>x.id!==d.c);if(n.length){P.log[date].coms=n;COMSNAP.map[date]=n}else{delete P.log[date].coms;delete COMSNAP.map[date];if(!(P.log[date].sessions||[]).length)delete P.log[date]}});
  comPersistHeld(date);const box=$('#comBox');if(box)box.innerHTML=comHtml(date)};
