"use strict";
/* ============ ASCENDR · módulo 22 ============
   - Similitud: el bloque de activación no cuenta (ni en lo planificado ni en lo realizado).
   - FC y recuperación en cada tarea de resistencia con archivo de Garmin: en cada esfuerzo, FC máx., FC al empezar a
     bajar (final del esfuerzo), FC a 1′ y 3′ (se omiten si empieza otra repetición antes), recuperación en 1′ y tiempo
     hasta 130 ppm. Gráfica con las marcas; el entrenador elige qué esfuerzos contar.
   - Rendimiento › Resistencia: recuperación en 1′ por repetición entre sesiones que coinciden (mismo tipo, material,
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
const HR130=130,HRD=20;
/* artefactos del sensor: caídas imposibles (≥15 ppm en ≤4 s) que se recuperan en ≤30 s */
function hrClean(pts){const a=(pts||[]).filter(p=>p&&p[2]).map(p=>[p[0],p[2]]);
  for(let i=1;i<a.length;i++){if(a[i][1]-a[i-1][1]<=-15&&a[i][0]-a[i-1][0]<=4){const base=a[i-1][1];let j=i+1;
    while(j<a.length&&a[j][0]-a[i][0]<=30){if(a[j][1]-a[j-1][1]>=15&&a[j][0]-a[j-1][0]<=4&&a[j][1]>=base-15)break;j++}
    if(j<a.length&&a[j][0]-a[i][0]<=30){a.splice(i,j-i);i--}}}
  return a}
/* media móvil de ±5 s: [t (s), FC suavizada, FC] */
function hrSmooth(pts){const a=hrClean(pts);const out=[];let j=0,k=0,sum=0;
  for(let i=0;i<a.length;i++){const t=a[i][0];while(k<a.length&&a[k][0]<=t+5){sum+=a[k][1];k++}while(a[j][0]<t-5){sum-=a[j][1];j++}out.push([t,sum/(k-j),a[i][1]])}return out}
function hrAt(S,t){if(!S.length||t<S[0][0]||t>S.at(-1)[0])return null;let i=1;while(i<S.length&&S[i][0]<t)i++;if(i>=S.length)return S.at(-1)[1];
  const a=S[i-1],b=S[i];return b[0]===a[0]?b[1]:a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}
/* repeticiones registradas: HIIT = series realizadas; intervalos = reps × series; continuo = 1 (solo para avisar si no coincide) */
function repsOf(e){const R=e.real||e;const m=e.model||(etype(e)==='hiit'?'hiit':'rodaje');
  if(m==='hiit')return N(R.sets)||N(e.sets)||null;if(m==='velocidad'){const r=N(R.reps)||N(e.reps),s=N(R.sets)||N(e.sets)||1;return r?r*s:null}return 1}
/* esfuerzos: picos y valles con histéresis de 20 ppm (las pequeñas bajadas dentro del trabajo no cortan la repetición).
   Inicio de la bajada: se busca la mayor caída en 30 s cerca de lo alto del esfuerzo y se retrocede mientras 10 s antes
   la FC sea ≥ 2 ppm más alta; el punto más alto de esos 10 s es donde empieza el descenso brusco. */
function hrRecovery(pts,n,excl){const S=hrSmooth(pts);if(S.length<5)return null;const ext=[];let up=true,mi=0;
  for(let i=1;i<S.length;i++){const v=S[i][1];if(up){if(v>S[mi][1])mi=i;else if(S[mi][1]-v>=HRD){ext.push({P:true,i:mi});up=false;mi=i}}
    else{if(v<S[mi][1])mi=i;else if(v-S[mi][1]>=HRD){ext.push({P:false,i:mi});up=true;mi=i}}}
  if(up&&mi>0&&ext.length&&!ext.at(-1).P)ext.push({P:true,i:mi});if(!ext.some(x=>x.P))ext.push({P:true,i:S.reduce((b,x,i)=>x[1]>S[b][1]?i:b,0)});
  const max=Math.max(...S.map(x=>x[2]));let reps=[];
  ext.forEach((x,k)=>{if(!x.P)return;const pT=ext.slice(0,k).reverse().find(y=>!y.P),nT=ext.slice(k+1).find(y=>!y.P);const a=pT?pT.i:0,b=nT?nT.i:S.length-1;
    let mx=0;for(let i=a;i<=b;i++)mx=Math.max(mx,S[i][2]);
    let m=x.i,best=-1;for(let i=x.i;i<b;i++){if(S[i][1]<S[x.i][1]-12)break;const t=S[i][0];const d=S[i][1]-(hrAt(S,Math.min(t+30,S[b][0]))??S[b][1]);if(d>best){best=d;m=i}}
    let i=m;while(i>a){const p=hrAt(S,S[i][0]-10);if(p==null||p-S[i][1]<2)break;i--}
    let on=i;for(let j=i;j>=a&&S[j][0]>=S[i][0]-10;j--)if(S[j][1]>S[on][1])on=j;
    const tp=S[on][0],tEnd=S[b][0],h0=Math.round(S[on][1]);const v1=tp+60<=tEnd?hrAt(S,tp+60):null,v2=tp+120<=tEnd?hrAt(S,tp+120):null,v3=tp+180<=tEnd?hrAt(S,tp+180):null;
    let t130=null,st130='';if(mx<=HR130)st130='na';else{for(let j=on;j<=b;j++)if(S[j][1]<=HR130){t130=S[j][0]-tp;break}if(t130==null)st130='no'}
    const hr1=v1!=null?Math.round(v1):null,hr2=v2!=null?Math.round(v2):null,hr3=v3!=null?Math.round(v3):null;
    reps.push({tp,tEnd,max:mx,peak:h0,h0,hr1,d1:hr1!=null?h0-hr1:null,hr2,d2:hr2!=null?h0-hr2:null,hr3,d3:hr3!=null?h0-hr3:null,t130,st130})});
  reps=reps.filter(r=>r.max>=max-25);const ex=new Set((excl||[]).map(Number));reps.forEach(r=>{r.excl=ex.has(Math.round(r.tp))});
  return {max,reps,S,n,all:reps.length}}
const recUse=R=>R?R.reps.filter(r=>!r.excl):[];
const ss2=s=>s==null?'—':`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`;
const t130Txt=r=>r.st130==='na'?'<span class="muted">máx. ≤ 130</span>':r.st130==='no'?'<span class="muted">no baja de 130</span>':`${ss2(r.t130)}`;
const hrDrop=(v,d)=>v==null?'<span class="muted" title="Se omite: la FC vuelve a subir antes (empieza otra repetición) o termina el registro">—</span>':`${v} <span class="small muted">(−${d})</span>`;
/* gráfica: FC (suavizada y sin artefactos), 130 ppm, inicio de la bajada (dorado), 1 min (azul) y 3 min (verde) */
function recSvg(R){const S=R.S;const W=640,H=210,l=40,r=10,t=14,b=26;const x0=S[0][0],x1=S.at(-1)[0]||1;const lo=Math.min(HR130,...S.map(x=>x[1]))-5,hi=Math.max(...S.map(x=>x[2]))+8;
  const X=s=>l+(s-x0)/(x1-x0||1)*(W-l-r),Y=v=>t+(hi-v)/(hi-lo||1)*(H-t-b);const line=S.map(p=>`${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  const ty=[];for(let v=Math.ceil(lo/20)*20;v<=hi;v+=20)ty.push(v);const span=(x1-x0)/60,stp=span>60?10:span>20?5:span>8?2:1;const tx=[];for(let m=0;m<=span;m+=stp)tx.push(m);
  let n=0;const dots=R.reps.map(p=>{if(p.excl)return `<circle cx="${X(p.tp)}" cy="${Y(p.h0)}" r="4" fill="none" stroke="var(--mut)" stroke-dasharray="2 2"><title>Excluida</title></circle>`;n++;
    return `<circle cx="${X(p.tp)}" cy="${Y(p.h0)}" r="4.5" fill="var(--gold)"><title>Rep. ${n}: empieza a bajar a ${p.h0} ppm</title></circle><text x="${X(p.tp)}" y="${Y(p.h0)-8}" text-anchor="middle" class="ax">${n}</text>`+
    (p.hr1!=null?`<circle cx="${X(p.tp+60)}" cy="${Y(p.hr1)}" r="3.5" fill="var(--blue)"><title>Rep. ${n}: ${p.hr1} ppm al minuto (−${p.d1})</title></circle>`:'')+
    (p.hr3!=null?`<circle cx="${X(p.tp+180)}" cy="${Y(p.hr3)}" r="3.5" fill="var(--ok)"><title>Rep. ${n}: ${p.hr3} ppm a los 3 min (−${p.d3})</title></circle>`:'')}).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Frecuencia cardiaca de la sesión">
   ${ty.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end" class="ax">${v}</text>`).join('')}
   ${tx.map(m=>`<text x="${X(x0+m*60)}" y="${H-8}" text-anchor="middle" class="ax">${m}′</text>`).join('')}
   <line x1="${l}" x2="${W-r}" y1="${Y(HR130)}" y2="${Y(HR130)}" stroke="var(--bad)" stroke-dasharray="5 4"/><text x="${W-r}" y="${Y(HR130)-4}" text-anchor="end" class="ax" style="fill:var(--bad)">130 ppm</text>
   <polyline points="${line}" fill="none" stroke="var(--bad)" stroke-width="1.8" opacity=".85"/>${dots}</svg>`}
function recTable(R,ed,date,e){let n=0;const rows=R.reps.filter(p=>ed||!p.excl).map(p=>{const k=p.excl?'':++n;
  return `<tr class="${p.excl?'undone':''}"><td>${p.excl?'—':k}</td><td class="n">${p.max}</td><td class="n"><b>${p.h0}</b></td><td class="n">${hrDrop(p.hr1,p.d1)}</td><td class="n"><b>${p.d1!=null?p.d1:'—'}</b></td><td class="n">${hrDrop(p.hr2,p.d2)}</td><td class="n">${hrDrop(p.hr3,p.d3)}</td><td class="n">${t130Txt(p)}</td>${ed?`<td class="c"><input type="checkbox" class="ck" data-a="recExcl" data-d="${date}" data-id="${esc(e.id||'')}" data-t="${Math.round(p.tp)}" ${p.excl?'':'checked'} aria-label="Contar esta repetición"></td>`:''}</tr>`}).join('');
  return `<div class="scroll"><table class="t" style="margin-top:6px"><thead><tr><th>Rep.</th><th class="n">FC máx.</th><th class="n">FC al empezar a bajar</th><th class="n">FC a 1′</th><th class="n">Recuperación en 1′</th><th class="n">FC a 2′</th><th class="n">FC a 3′</th><th class="n">Hasta 130 ppm</th>${ed?'<th class="c">Contar</th>':''}</tr></thead><tbody>${rows}</tbody></table></div>`}
const TRQ=new Set();
function trNeed(id){if(TR[id]||TRQ.has(id))return;TRQ.add(id);Promise.resolve(loadTrack(id)).then(()=>{if(TR[id])render()})}
function recBox(e,date){const id=e.trk;if(!id)return '';const pts=TR[id];if(!pts){trNeed(id);return `<div class="rec small muted" style="margin-top:8px">Cargando la frecuencia cardiaca…</div>`}
  const R=hrRecovery(pts,repsOf(e),e.recExcl);if(!R||!R.reps.length)return `<div class="rec small muted" style="margin-top:8px">El archivo no tiene frecuencia cardiaca.</div>`;
  const ed=typeof canEdit==='function'?canEdit():isAdmin();const used=recUse(R).length;
  const warn=ed&&R.n&&used!==R.n?`<p class="small" style="margin:6px 0 0;color:var(--warn)">Se han detectado ${R.reps.length} esfuerzos${R.reps.length!==used?` (${used} contados)`:''} y hay ${R.n} ${R.n===1?'serie registrada':'series registradas'}. Desmarca en «Contar» los que no sean repeticiones (calentamiento, pruebas…) o corrige las series.</p>`:'';
  return `<details class="rec" open><summary>FC y recuperación · <span class="muted" style="font-weight:500">FC máx. de la sesión</span> ${R.max} ppm</summary>
   <div class="fig rec-fig">${recSvg(R)}</div>
   <div class="legend"><span><i style="background:var(--gold)"></i>Empieza a bajar</span><span><i style="background:var(--blue)"></i>1 min después</span><span><i style="background:var(--ok)"></i>3 min después</span><span><i style="background:var(--bad)"></i>130 ppm</span></div>
   ${warn}${recTable(R,ed,date,e)}<p class="small muted" style="margin:4px 0 0">La recuperación se cuenta desde el punto en que la FC empieza a bajar de forma brusca (final del esfuerzo). Recuperación en 1′ = FC al empezar a bajar − FC al minuto. Si la FC vuelve a subir antes (empieza otra repetición), esa marca no se muestra. Se eliminan las caídas imposibles del sensor.</p></details>`}
A.recExcl=d=>{const L=P.log&&P.log[d.d];if(!L)return;let e=null;(L.sessions||[]).forEach(s=>(s.blocks||[]).forEach(b=>(b.endu||[]).forEach(x=>{if(x.id===d.id)e=x})));if(!e)return;
  const t=+d.t;mut(()=>{const s=new Set((e.recExcl||[]).map(Number));if(s.has(t))s.delete(t);else s.add(t);e.recExcl=[...s]})};
{const _el=enduLog;enduLog=function(eb,e,date){const h=_el(eb,e,date);if(!e.trk)return h;const k=h.lastIndexOf('</div>');return k<0?h:h.slice(0,k)+recBox(e,date)+h.slice(k)}}

/* ---------- Rendimiento › Resistencia: sesiones que coinciden ---------- */
function recKey(e){const R=e.real||e;const m=e.model||(etype(e)==='hiit'?'hiit':'rodaje');const nt=v=>{const p=parseTD(v);return p?(p.d!=null?'d'+r2(p.d):'t'+r2(p.t)):''};
  const el=nk(R.element||e.element||'');
  if(m==='hiit'){const w=R.work||e.work||R.td||e.td,r=R.rest||e.rest||R.setRest||e.setRest;return {k:['hiit',el,nt(w),nt(r)].join('|'),lab:['HIIT',R.element||e.element,w?fmtTD(w)||w:'',r?'rec. '+(fmtTD(r)||r):''].filter(Boolean).join(' · ')}}
  const w=R.td||e.td||R.work||e.work||'';return {k:[m,e.mk||'',el,nt(w)].join('|'),lab:[enduName(e),R.element&&!enduName(e).includes(R.element)?R.element:'',w?fmtTD(w)||w:''].filter(Boolean).join(' · ')}}
function recGroups(){const G={};Object.entries(P.log||{}).forEach(([date,L])=>(L.sessions||[]).forEach(s=>{if(s.status==='skipped')return;(s.blocks||[]).forEach(b=>(b.endu||[]).forEach(e=>{if(!e.trk||e.done===false)return;
  const {k,lab}=recKey(e);(G[k]=G[k]||{k,lab,L:[]}).L.push({date,e,s})}))}));
  return Object.values(G).filter(g=>new Set(g.L.map(x=>x.date)).size>=2).map(g=>({...g,L:g.L.sort((a,b)=>a.date.localeCompare(b.date))})).sort((a,b)=>b.L.at(-1).date.localeCompare(a.L.at(-1).date))}
const avgN=a=>{a=a.filter(v=>v!=null);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null};
/* comparación entre sesiones: recuperación en 1′ en cada repetición (una línea por sesión; la más reciente, destacada) */
const RCOL=['#7d8590','var(--blue)','var(--ok)','#c58af9','#5fd4d6','var(--warn)'];
function recColors(n){return Array.from({length:n},(_,i)=>i===n-1?'var(--gold)':RCOL[i%RCOL.length])}
function repChart(rows,mn){mn=mn||1;const W=960,H=300,l=70,r=40,t=18,b=34;const n=Math.max(...rows.map(x=>x.t.length));const all=rows.flatMap(x=>x.t).filter(v=>v!=null);
  if(!all.length)return '<div class="empty small">Ninguna repetición tiene completo ese tiempo de recuperación.</div>';
  const lo=Math.max(0,Math.floor((Math.min(...all)-5)/5)*5),hi=Math.ceil((Math.max(...all)+5)/5)*5;const st=hi-lo>60?20:hi-lo>25?10:5;
  const X=i=>l+(n<2?0.5:i/(n-1))*(W-l-r),Y=v=>t+(hi-v)/(hi-lo||1)*(H-t-b);const ty=[];for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st)ty.push(v);const C=recColors(rows.length);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Recuperación en ${mn} minuto${mn>1?'s':''} en cada repetición, por sesión">
   ${ty.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end" class="ax">${v}</text>`).join('')}
   ${[...Array(n).keys()].map(i=>`<text x="${X(i)}" y="${H-10}" text-anchor="middle" class="ax">Rep. ${i+1}</text>`).join('')}
   ${rows.map((x,ri)=>{const c=C[ri],last=ri===rows.length-1;const p=x.t.map((v,i)=>[i,v]).filter(q=>q[1]!=null);
     return `<polyline points="${p.map(q=>`${X(q[0])},${Y(q[1])}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${last?3:2}" ${last?'':'opacity=".85"'}/>`+p.map(q=>`<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="${last?5:4}" fill="${c}"><title>${esc(fmtDY(x.date))} · Rep. ${q[0]+1}: −${q[1]} ppm en ${mn}′</title></circle>${last?`<text x="${X(q[0])}" y="${Y(q[1])-10}" text-anchor="middle" class="ax" style="fill:var(--ink);font-weight:700">${q[1]}</text>`:''}`).join('')}).join('')}</svg>
   <div class="legend">${rows.map((x,ri)=>`<span><i style="background:${C[ri]}"></i>${esc(fmtDY(x.date))} · ${x.n} reps</span>`).join('')}</div>`}
A.recMin=d=>{P.ui.recMin=+d.v;render()};
function recEvoSection(){const G=recGroups();if(!G.length)return '';const g=G.find(x=>x.k===P.ui.recGrp)||G[0];
  const miss=g.L.filter(x=>!TR[x.e.trk]);miss.forEach(x=>trNeed(x.e.trk));
  const sel=`<select class="inp" style="width:auto;max-width:100%" data-u="recGrp" aria-label="Sesiones que se comparan">${G.map(x=>`<option value="${esc(x.k)}" ${x===g?'selected':''}>${esc(x.lab)} (${new Set(x.L.map(y=>y.date)).size} sesiones)</option>`).join('')}</select>`;
  const head=`<div class="row sp"><h2>Recuperación de la FC</h2>${sel}</div><p class="small muted" style="margin:4px 0 0">Sesiones con archivo de Garmin que coinciden en tipo, material, trabajo y recuperación (el número de repeticiones puede cambiar).</p>`;
  if(miss.length)return `<div class="sec card" id="recEvo">${head}<div class="empty small" style="margin-top:10px">Cargando la frecuencia cardiaca…</div></div>`;
  const mn=[1,2,3].includes(+P.ui.recMin)?+P.ui.recMin:1;let rows=g.L.map(x=>{const R=hrRecovery(TR[x.e.trk],repsOf(x.e),x.e.recExcl);const U=recUse(R);return U.length?{date:x.date,n:U.length,t:U.map(p=>p['d'+mn])}:null}).filter(Boolean);
  if(rows.length<2)return `<div class="sec card" id="recEvo">${head}<div class="empty small" style="margin-top:10px">Hace falta frecuencia cardiaca en al menos dos de estas sesiones.</div></div>`;
  /* 7.03: se comparan las sesiones elegidas (hasta 4; por defecto, las 4 más recientes) */
  P.ui.recSel=P.ui.recSel||{};const ok=new Set(rows.map(x=>x.date));let pick=(P.ui.recSel[g.k]||[]).filter(d=>ok.has(d));if(!pick.length)pick=rows.slice(-REC_MAX).map(x=>x.date);
  const shown=rows.filter(x=>pick.includes(x.date)).slice(-REC_MAX);const n=Math.max(...rows.map(x=>x.t.length));const C=recColors(shown.length);
  const tab=`<div class="scroll"><table class="t" style="margin-top:10px"><thead><tr><th>Comparar</th><th>Sesión</th>${[...Array(n).keys()].map(i=>`<th class="n">Rep. ${i+1}</th>`).join('')}<th class="n">Media</th></tr></thead><tbody>
   ${rows.slice().reverse().map(x=>{const ci=shown.indexOf(x);const m=avgN(x.t);const on=ci>=0;return `<tr><td><input type="checkbox" class="ck" data-a="recPick" data-k="${esc(g.k)}" data-v="${x.date}" ${on?'checked':''} ${!on&&shown.length>=REC_MAX?'disabled':''} aria-label="Comparar la sesión del ${esc(fmtDY(x.date))}"></td><td style="white-space:nowrap">${ci>=0?`<i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C[ci]};margin-right:6px"></i>`:''}<button class="btn sm ghost" style="color:var(--blue);padding:0 4px;min-height:0" data-a="calDay" data-v="${x.date}">${esc(fmtDY(x.date))}</button></td>${[...Array(n).keys()].map(i=>`<td class="n">${x.t[i]!=null?x.t[i]:'—'}</td>`).join('')}<td class="n"><b>${m!=null?Math.round(m):'—'}</b></td></tr>`}).join('')}</tbody></table></div>`;
  return `<div class="sec card" id="recEvo">${head}
   <div class="row sp" style="margin-top:14px"><h3>Recuperación en ${mn}′ por repetición (ppm)</h3><div class="seg">${[1,2,3].map(k=>`<button class="pend ${mn===k?'on':''}" data-a="recMin" data-v="${k}">${k}′</button>`).join('')}</div></div><p class="small muted" style="margin:2px 0 6px">Lo que baja la FC en ${mn===1?'el primer minuto':'los '+mn+' primeros minutos'} desde que empieza a bajar. Más ppm = recuperación más rápida. Cada línea es una sesión; la más reciente, más gruesa y con sus valores. Marca en «Comparar» las sesiones que quieres ver (hasta ${REC_MAX}). «—»: la siguiente repetición empezó antes de ${mn===1?'1 minuto':mn+' minutos'}.</p>
   <div class="fig rec-fig">${repChart(shown,mn)}</div>${tab}</div>`}
{const _ev=V.evolucion;V.evolucion=()=>{const h=_ev();if((P.ui.evoTab||'fuerza')!=='resistencia')return h;const sec=recEvoSection();if(!sec)return h;
  const i=h.indexOf('<div class="sec card" id="testsEvo">');return i<0?h+sec:h.slice(0,i)+sec+h.slice(i)}}  /* en Rendimiento, app49 la pone antes del histórico */
const REC_MAX=4;
A.recPick=d=>{P.ui.recSel=P.ui.recSel||{};const G=recGroups();const g=G.find(x=>x.k===d.k);if(!g)return;
  const cur=new Set((P.ui.recSel[d.k]||[]).length?P.ui.recSel[d.k]:[...document.querySelectorAll('#recEvo input[data-a="recPick"]')].filter(x=>x.defaultChecked).map(x=>x.dataset.v));
  if(cur.has(d.v))cur.delete(d.v);else{if(cur.size>=REC_MAX){setSt(`Como mucho ${REC_MAX} sesiones a la vez`);return}cur.add(d.v)}
  P.ui.recSel[d.k]=[...cur];touch('__meta');render()};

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
