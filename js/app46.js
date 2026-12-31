"use strict";
/* ============ ASCENDR · módulo 46 (v6.01): gráficas de carga y resistencia y plataforma de fuerza (VALD) ============
   - Rendimiento › Carga (pestaña nueva):
     · «Forma, fatiga y estado»: medias móviles exponenciales de la carga sRPE diaria (daySRPE), constantes de 42 y 7 días
       (k = 1 − e^(−1/N), como el PMC de TrainingPeaks); estado = forma − fatiga. Con carga prevista en el microciclo,
       proyección discontinua hasta 4 semanas. Desactivada por defecto: el entrenador la activa por deportista (P.pmcOn).
     · «Planificado frente a realizado»: carga sRPE semanal prevista (RPE previsto × min previstos de cada sesión del
       microciclo: d.rpeP, d.minP) frente a la realizada.
   - Rendimiento › Resistencia, gráficas nuevas: zonas de FC por semana (3 zonas: umbrales VT1/LT1 y VT2/LT2 o, si no,
     82 % y 87 % de la FC máx.), desacoplamiento de los rodajes continuos de ≥ 30 min y mejores velocidades sostenidas
     (1–60 min; últimos 90 días frente a los 9 meses anteriores). Se calculan con los archivos de Garmin.
   - Plataforma de fuerza (VALD): Valoraciones › «Plataforma (VALD)» importa el CSV de VALD Hub (Results Export ›
     ForceDecks; mejor con «Average ± Std Dev») a P.vald = [{id, tipo, fecha, hora, bw, reps, carga, nombre,
     met{columna:{m, sd, u, b, a}}}]; asimetrías con signo (izquierda −, derecha +). Muestra el último test, la evolución
     con ± DE, la comparación entre dos mediciones (umbral = 1,96·√(DE₁²/n₁ + DE₂²/n₂)) y las asimetrías. Evolución ›
     Fuerza muestra lo mismo en solo lectura (clave de visibilidad f.vald).
   - Visibilidad para el deportista: f.vald, r.zon, r.dec, r.best, c.pmc, c.plan. */

/* ---------- utilidades ---------- */
const v46lg=L=>`<div class="legend">${L.map(([c,l,dash])=>`<span><i style="background:${c}${dash?';opacity:.55':''}"></i>${esc(l)}</span>`).join('')}</div>`;
function barsSvg(el,items,o={}){if(!el)return;
  const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;
    if(!items.length||items.every(i=>i.vals.every(v=>!v))){el.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" class="ax">${esc(o.empty||'Sin datos todavía')}</text>`;return}
    const cols=o.colors||COLORS,n=items[0].vals.length;const tot=i=>o.stack?i.vals.reduce((a,b)=>a+(b||0),0):Math.max(...i.vals.map(v=>v||0));
    const mx=Math.max(...items.map(tot),1)*1.12;const L=46,R=8,T=14,B=28,bw=(W-L-R)/items.length,Y=v=>T+(1-v/mx)*(H-T-B);
    let g='';for(let i=0;i<=3;i++){const v=mx*i/3;g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text class="ax" x="${L-6}" y="${Y(v)+4}" text-anchor="end">${esc((o.yfmt||(z=>Math.round(z)))(v))}</text>`}
    const every=Math.ceil(items.length/(W<520?6:12));
    items.forEach((it,i)=>{const x0=L+i*bw+bw*.14,w=bw*.72;
      if(o.stack){let acc=0;it.vals.forEach((v,j)=>{if(!v)return;const y1=Y(acc+v),y0=Y(acc);g+=`<rect x="${x0}" y="${y1}" width="${w}" height="${Math.max(0,y0-y1-1.5)}" fill="${cols[j]}"><title>${esc(it.title||'')}</title></rect>`;acc+=v})}
      else{const sw=w/n;it.vals.forEach((v,j)=>{if(v==null)return;g+=`<rect x="${x0+j*sw}" y="${Y(v)}" width="${Math.max(1,sw-2)}" height="${Math.max(0,Y(0)-Y(v))}" rx="2" fill="${cols[j]}"><title>${esc(it.title||'')}</title></rect>`})}
      if(i%every===0)g+=`<text class="ax" x="${x0+w/2}" y="${H-8}" text-anchor="middle">${esc(it.label)}</text>`});
    el.innerHTML=g};
  const ro=new ResizeObserver(draw);ro.observe(el);ROs.push(ro)}
const v46tile=(v,l,sub)=>`<div class="tile"><b>${v}</b><span>${esc(l)}${sub?`<br><span class="small muted">${esc(sub)}</span>`:''}</span></div>`;
function v46tracks(rows){const miss=rows.filter(o=>o.r.trk&&!TR[o.r.trk]&&!TRL[o.r.trk]);
  if(miss.length){miss.forEach(o=>{TRL[o.r.trk]=1});Promise.all(miss.map(o=>loadTrack(o.r.trk))).then(()=>{if(TAB==='evolucion'||TAB==='rendimiento')render()})}
  return rows.filter(o=>o.r.trk&&!TR[o.r.trk]).length}

/* ---------- carga prevista y realizada ---------- */
const K42=1-Math.exp(-1/42),K7=1-Math.exp(-1/7);
function planLoadMap(){const m={};allPlanDays().forEach(x=>{const r=N(x.d.rpeP),mn=N(x.d.minP);if(r!=null&&mn!=null&&x.date)m[x.date]=(m[x.date]||0)+r*mn});return m}
function pmcSeries(){const ks=[...new Set([...Object.keys(P.log||{}),...(P.ci||[]).map(r=>r.date).filter(Boolean)])].filter(k=>daySRPE(k)!=null).sort();
  if(!ks.length)return null;const pl=planLoadMap();const t=today(),tk=fd(t);const lim=fd(addD(t,28));const fut=Object.keys(pl).filter(k=>k>tk&&k<=lim).sort();
  const end=fut.length?pd(fut.at(-1)):t;let ctl=0,atl=0;const out=[];
  for(let d=pd(ks[0]);d<=end;d=addD(d,1)){const k=fd(d);const f=k>tk;const l=f?(pl[k]||0):(daySRPE(k)||0);ctl+=(l-ctl)*K42;atl+=(l-atl)*K7;out.push({k,t:+pd(k),l,ctl,atl,tsb:ctl-atl,fut:f})}
  return {out,first:ks[0],fut:fut.length>0}}
const hasPlanLoads=()=>Object.keys(planLoadMap()).length>0;
const cargaVis=()=>!!P&&((P.pmcOn&&!evoHid('c.pmc'))||(!evoHid('c.plan')&&hasPlanLoads()));
const v46hid=(k,h)=>{if(!evoHid(k))return h;if(!canEdit())return '';return h.replace(/^<div class="sec card"/,'<div class="sec card hidsec"').replace('</h2>',' <span class="hidtag">Oculto al deportista</span></h2>')};

function pmcCard(){const ed=canEdit();
  if(!P.pmcOn){if(!ed)return '';
    return `<div class="sec card" id="pmcCard"><h2>Forma, fatiga y estado</h2><p class="small muted" style="margin:6px 0 10px">Desactivada para ${esc(P.name)}. Calcula, con la carga sRPE de cada día (RPE × minutos), la <b>forma</b> (media exponencial de 42 días), la <b>fatiga</b> (de 7 días) y el <b>estado</b> (forma − fatiga). Sirve para ver la tendencia y planificar descargas; no predice lesiones.</p><button class="btn sm pri" data-a="pmcSet" data-v="1">Activar para este deportista</button></div>`}
  const S=pmcSeries();const off=ed?`<button class="btn sm ghost" data-a="pmcSet" data-v="0">Desactivar</button>`:'';
  if(!S)return v46hid('c.pmc',`<div class="sec card" id="pmcCard"><div class="row sp"><h2>Forma, fatiga y estado</h2>${off}</div><div class="empty" style="margin-top:10px">Aún no hay carga sRPE registrada (RPE y duración de las sesiones).</div></div>`);
  const RG=[[42,'6 semanas'],[91,'3 meses'],[182,'6 meses'],[365,'1 año']];const R=RG.some(x=>x[0]===+P.ui.pmcR)?+P.ui.pmcR:91;
  const from=fd(addD(today(),-R));const pts=S.out.filter(o=>o.k>=from);const past=pts.filter(o=>!o.fut),futP=pts.filter(o=>o.fut);const lastP=past.at(-1);const fut=lastP&&futP.length?[lastP,...futP]:[];
  const ser=[{name:'Forma',color:'var(--blue)',unit:' UA',noDot:true,pts:past.map(o=>[o.t,o.ctl])},{name:'Fatiga',color:'var(--red)',unit:' UA',noDot:true,pts:past.map(o=>[o.t,o.atl])},{name:'Estado',color:'var(--ok)',unit:' UA',noDot:true,pts:past.map(o=>[o.t,o.tsb])}];
  if(fut.length>1)ser.push({name:'Forma prevista',color:'var(--blue)',dash:true,noDot:true,unit:' UA',pts:fut.map(o=>[o.t,o.ctl])},{name:'Fatiga prevista',color:'var(--red)',dash:true,noDot:true,unit:' UA',pts:fut.map(o=>[o.t,o.atl])},{name:'Estado previsto',color:'var(--ok)',dash:true,noDot:true,unit:' UA',pts:fut.map(o=>[o.t,o.tsb])});
  AFTER.push(()=>lineChart($('#pmcChart'),ser));
  const cur=S.out.filter(o=>!o.fut).at(-1),p7=S.out.find(o=>o.k===fd(addD(pd(cur.k),-7)));const nd=dd(pd(S.first),today());
  const sg=v=>(v>0?'+':'')+Math.round(v);
  return v46hid('c.pmc',`<div class="sec card" id="pmcCard"><div class="row sp"><h2>Forma, fatiga y estado</h2><span class="row"><div class="seg">${RG.map(([d,l])=>`<button class="pend ${R===d?'on':''}" data-a="pmcR" data-v="${d}">${l}</button>`).join('')}</div>${off}</span></div>
    <div class="grid" style="margin-top:10px">${v46tile(Math.round(cur.ctl),'Forma','media de 42 días')}${v46tile(Math.round(cur.atl),'Fatiga','media de 7 días')}${v46tile(sg(cur.tsb),'Estado','forma − fatiga')}${v46tile(p7?sg(cur.ctl-p7.ctl):'—','Cambio de forma en 7 días','')}</div>
    ${nd<42?`<p class="small" style="margin:8px 0 0;color:var(--warn)">Solo hay ${nd+1} día${nd?'s':''} de datos: hasta tener 6 semanas, la forma sale más baja de lo real.</p>`:''}
    <div class="fig" style="min-height:280px;margin-top:8px"><svg id="pmcChart"></svg></div>
    ${v46lg([['var(--blue)','Forma'],['var(--red)','Fatiga'],['var(--ok)','Estado'],...(fut.length>1?[['var(--mut)','Discontinuo: previsto con la carga del microciclo']]:[])])}
    <p class="small muted" style="margin:6px 0 0">Cada día: valor = valor de ayer + (carga del día − valor de ayer) × k, con k = 1 − e^(−1/42) para la forma y 1 − e^(−1/7) para la fatiga. Los días sin sesión cuentan como 0. Estado positivo: llega descansado respecto a su nivel; negativo: acumula más carga reciente de la habitual. Úsalo para ver la tendencia y planificar descargas; no indica riesgo de lesión.</p></div>`)}
A.pmcSet=d=>mut(()=>{P.pmcOn=d.v==='1'});
A.pmcR=d=>{P.ui.pmcR=+d.v;touch();render()};

function planDoneCard(){const pl=planLoadMap();const t=today(),m0=monday(t);const ks=Object.keys(pl);
  if(!ks.length)return v46hid('c.plan',`<div class="sec card" id="planDone"><h2>Planificado frente a realizado</h2><div class="empty" style="margin-top:10px">${canEdit()?'Aún no hay carga prevista. En Programación › Microciclo, rellena el <b>RPE previsto</b> y los <b>minutos previstos</b> de cada sesión: la carga prevista es RPE × minutos.':'Tu entrenador aún no ha puesto la carga prevista de las sesiones.'}</div></div>`);
  const lastK=ks.sort().at(-1);const ahead=Math.max(0,Math.min(4,Math.floor(dd(m0,monday(pd(lastK)))/7)));const W=[];for(let i=-9;i<=ahead;i++)W.push(addD(m0,7*i));
  const rows=W.map(mon=>{const days=[...Array(7).keys()].map(i=>fd(addD(mon,i)));const p=days.reduce((a,k)=>a+(pl[k]||0),0);const done=mon<=t?days.filter(k=>pd(k)<=t).reduce((a,k)=>a+(daySRPE(k)||0),0):null;return {mon,p,done}});
  const items=rows.map(r=>({label:fmtD(r.mon),vals:[r.p||null,r.done||null],title:`Semana del ${fmtD(r.mon)}: prevista ${r.p?Math.round(r.p):'—'} UA · realizada ${r.done!=null?Math.round(r.done):'—'} UA${r.p&&r.done!=null?` (${Math.round(r.done/r.p*100)} %)`:''}`}));
  AFTER.push(()=>barsSvg($('#planDoneChart'),items,{colors:['var(--mut)','var(--blue)']}));
  const tr=rows.filter(r=>r.p||r.done).reverse().map(r=>{const pc=r.p&&r.done!=null?r.done/r.p*100:null;const cur=fd(r.mon)===fd(m0);
    return `<tr><td style="white-space:nowrap">${esc(fmtDY(fd(r.mon)))}${cur?' <span class="small muted">(en curso)</span>':''}</td><td class="n">${r.p?Math.round(r.p):'—'}</td><td class="n">${r.done!=null?Math.round(r.done):'—'}</td><td class="n calc" style="color:${pc==null||cur?'':Math.abs(pc-100)>20?'var(--bad)':Math.abs(pc-100)>10?'var(--warn)':'var(--ok)'}">${pc==null?'—':Math.round(pc)+' %'}</td></tr>`}).join('');
  return v46hid('c.plan',`<div class="sec card" id="planDone"><h2>Planificado frente a realizado</h2><p class="small muted" style="margin:4px 0 0">Carga sRPE por semana (lunes a domingo). Prevista = RPE previsto × minutos previstos de cada sesión del microciclo; realizada = RPE × duración registrados.</p>
    <div class="fig" style="min-height:240px;margin-top:8px"><svg id="planDoneChart"></svg></div>${v46lg([['var(--mut)','Prevista'],['var(--blue)','Realizada']])}
    <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Semana</th><th class="n">Prevista (UA)</th><th class="n">Realizada (UA)</th><th class="n">% realizado</th></tr></thead><tbody>${tr}</tbody></table></div>
    <p class="small muted" style="margin:6px 0 0">En verde, ±10 % de lo previsto; en ámbar, entre el 10 y el 20 %; en rojo, más del 20 %. La semana en curso no se colorea.</p></div>`)}

/* ---------- Rendimiento › Carga ---------- */
const AV0=athVisible;
athVisible=function(){const v=AV0();if(!v.f&&(P.vald||[]).length&&!evoHid('f.vald'))v.f=true;if(!v.f&&!v.r&&!v.t&&cargaVis())v.t=true;return v};
VIS_BASE[0][1].push(['f.vald','Plataforma de fuerza (VALD)','CMJ, IMTP…']);
VIS_BASE[1][1].push(['r.zon','Zonas de FC',''],['r.dec','Desacoplamiento',''],['r.best','Mejores ritmos','']);
Object.assign(RCH,{zon:'r.zon',dec:'r.dec',best:'r.best'});
VIS_ESENCIAL_OFF.push('r.dec');
{const _vk=visKeys;visKeys=function(){return [..._vk(),'c.pmc','c.plan']}}
{const _vp=visPanel;visPanel=function(){const h=_vp();if(!P.ui.visOpen)return h;
  const g=`<div class="vgrp"><div class="row sp" style="margin-bottom:6px"><div class="vgt">Carga</div></div>${vsw(!evoHid('c.pmc'),'visSet','c.pmc','Forma, fatiga y estado',P.pmcOn?'':'desactivada: actívala en Rendimiento › Carga')}${vsw(!evoHid('c.plan'),'visSet','c.plan','Planificado frente a realizado','')}</div>`;
  const k=h.indexOf('<div class="vgrp"><div class="row sp" style="margin-bottom:6px"><div class="vgt">Tests');return k<0?h:h.slice(0,k)+g+h.slice(k)}}
function v46chips(C,on){const ed=canEdit();if(!ed&&!cargaVis())return;let ch=C.querySelector('.sec.chips');
  if(!ch){const v=AV0();const L=[];if(v.f||v.t)L.push(['fuerza','Fuerza']);if(v.r)L.push(['resistencia','Resistencia']);
    ch=document.createElement('div');ch.className='sec chips';ch.innerHTML=L.map(([k,l])=>`<button class="chip" data-a="evoTab" data-v="${k}">${l}</button>`).join('');
    const h1=C.querySelector('h1');const lead=h1&&h1.nextElementSibling&&h1.nextElementSibling.matches('p.lead')?h1.nextElementSibling:h1;if(lead)lead.after(ch);else C.prepend(ch)}
  ch.insertAdjacentHTML('beforeend',`<button class="chip ${on?'on':''}" data-a="evoTab" data-v="carga">Carga</button>`);
  if(on)ch.querySelectorAll('.chip').forEach(c=>{if(c.dataset.v!=='carga')c.classList.remove('on')});
  if(!ed&&ch.querySelectorAll('[data-a="evoTab"]').length<2)ch.remove()}
{const _ev=V.evolucion;V.evolucion=()=>{if(!P)return _ev();const ed=canEdit();let tab=P.ui.evoTab||'fuerza';
  if(!ed){if(tab==='carga'&&!cargaVis()){tab='fuerza';P.ui.evoTab='fuerza'}
    if(tab!=='carga'&&cargaVis()){const v=AV0();const t=testResults().some(x=>!testOculto(testKey(x.t)));if(!v.f&&!v.r&&!t&&!((P.vald||[]).length&&!evoHid('f.vald'))){tab='carga';P.ui.evoTab='carga'}}}
  if(tab!=='carga'){const h=_ev();const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;v46chips(C,false);
    const vs=C.querySelector('#valdEvo');if(vs&&evoHid('f.vald')){if(ed){vs.classList.add('hidsec');const t=vs.querySelector('h2');if(t&&!t.querySelector('.hidtag'))t.insertAdjacentHTML('beforeend',' <span class="hidtag">Oculto al deportista</span>')}else vs.remove()}
    return tpl.innerHTML}
  P.ui.evoTab='fuerza';let h;try{h=_ev()}finally{P.ui.evoTab='carga'}
  const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  [...C.children].forEach(n=>{if(n.tagName==='H1'||n.matches('.sec.chips,#visWrap')||n.querySelector('[data-a="repOpen"]'))return;n.remove()});
  const h1=C.querySelector('h1');if(h1)h1.insertAdjacentHTML('afterend',`<p class="lead">${ed?'Carga de entrenamiento (sRPE): forma, fatiga y estado, y lo planificado frente a lo realizado.':'Tu carga de entrenamiento.'}</p>`);
  v46chips(C,true);
  const body=document.createElement('template');body.innerHTML=collapsify(pmcCard()+planDoneCard(),'evo');C.appendChild(body.content);
  return tpl.innerHTML}}

/* ---------- Rendimiento › Resistencia: zonas, desacoplamiento y mejores ritmos ---------- */
function zonesHR(){const U=(P.umbrales||[]).filter(u=>N(u.hr)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const a=U.find(u=>u.tipo==='VT1'||u.tipo==='LT1'),b=U.find(u=>u.tipo==='VT2'||u.tipo==='LT2');
  if(a&&b&&N(a.hr)<N(b.hr))return {a:N(a.hr),b:N(b.hr),src:`umbrales: ${a.tipo} ${Math.round(N(a.hr))} ppm y ${b.tipo} ${Math.round(N(b.hr))} ppm`};
  const f=fcMax(P);if(f)return {a:f.v*.82,b:f.v*.87,src:`82 % y 87 % de la FC máx. (${Math.round(f.v)} ppm, ${f.src==='manual'?'anotada':'la más alta registrada'}); con umbrales VT1/LT1 y VT2/LT2 en Rendimiento › Resistencia se usan esos`};return null}
function v46rows(){let ft=P.ui.resF||'all';if(!['all','carrera','hiit'].includes(ft))ft='all';const from=P.ui.resFrom||'',to=P.ui.resTo||'';return {rows:resRows(ft).rows.filter(o=>(!from||o.r.date>=from)&&(!to||o.r.date<=to)),from,to}}
const BEST_D=[1,3,5,10,20,30,60];const BESTC={};
function bestOf(id){if(BESTC[id])return BESTC[id];const p=TR[id];if(!p||p.length<2)return null;const res={};
  BEST_D.forEach(m=>{const D=m*60;let j=0,best=0;for(let i=0;i<p.length;i++){if(j<i)j=i;while(j<p.length&&p[j][0]-p[i][0]<D)j++;if(j>=p.length)break;const dt=p[j][0]-p[i][0];if(dt>D*1.15)continue;const v=(p[j][1]-p[i][1])/(dt/3600);if(v>best&&v<30)best=v}res[m]=best||null});
  return BESTC[id]=res}
const RES_NEW={
  zon(){const Z=zonesHR();const {rows,from,to}=v46rows();const t=today();
    if(!Z)return {sub:'Tiempo semanal en cada zona de FC.',extra:`<div class="empty" style="margin-top:8px">Falta la FC máxima o los umbrales. Anótalos en Rendimiento › Resistencia.</div>`,none:true};
    const end=monday(to?pd(to):t);const start=from?monday(pd(from)):addD(end,-7*11);const W=[];for(let d=start;d<=end&&W.length<53;d=addD(d,7))W.push(fd(d));
    const rr=rows.filter(o=>o.r.trk&&o.r.date>=W[0]&&o.r.date<=fd(addD(pd(W.at(-1)),6)));const pend=v46tracks(rr);
    const acc={};W.forEach(k=>acc[k]=[0,0,0]);
    rr.forEach(o=>{const p=TR[o.r.trk];if(!p)return;const k=fd(monday(pd(o.r.date)));if(!acc[k])return;for(let i=1;i<p.length;i++){const dt=p[i][0]-p[i-1][0],h=p[i][2];if(!(dt>0&&dt<=30)||!h)continue;acc[k][h<Z.a?0:h<Z.b?1:2]+=dt/60}});
    const tot=[0,0,0];W.forEach(k=>acc[k].forEach((v,i)=>tot[i]+=v));const T=tot[0]+tot[1]+tot[2];const pc=i=>T?Math.round(tot[i]/T*100)+' %':'—';
    const items=W.map(k=>({label:fmtD(k),vals:acc[k].map(v=>Math.round(v)),title:`Semana del ${fmtD(k)}: Z1 ${Math.round(acc[k][0])} min · Z2 ${Math.round(acc[k][1])} min · Z3 ${Math.round(acc[k][2])} min`}));
    AFTER.push(()=>barsSvg($('#resChart'),items,{stack:true,colors:['#85B7EB','#378ADD','#0C447C'],empty:'Sin actividades de Garmin con FC en el periodo'}));
    return {sub:`Minutos por semana en cada zona de FC (actividades con archivo de Garmin). Zonas según ${Z.src}.`,
      extra:`${v46lg([['#85B7EB',`Z1 · por debajo de ${Math.round(Z.a)} ppm · ${pc(0)}`],['#378ADD',`Z2 · ${Math.round(Z.a)}–${Math.round(Z.b)} ppm · ${pc(1)}`],['#0C447C',`Z3 · desde ${Math.round(Z.b)} ppm · ${pc(2)}`]])}<p class="small muted" style="margin:6px 0 0">Los porcentajes son del total del periodo (${Math.round(T)} min).${pend?` Cargando ${pend} archivo${pend>1?'s':''}…`:''}</p>`}},
  dec(){const {rows}=v46rows();const rr=rows.filter(o=>o.r.trk&&o.r.type==='carrera'&&!['hiit','velocidad'].includes(o.r.model));const pend=v46tracks(rr);
    const S=rr.map(o=>({o,st:trStats(TR[o.r.trk])})).filter(x=>x.st&&x.st.min>=30&&x.st.dec!=null);
    const pts=S.map(x=>[+pd(x.o.r.date),x.st.dec]);const ref=pts.length?[[pts[0][0],5],[pts.at(-1)[0],5]]:[];
    AFTER.push(()=>lineChart($('#resChart'),[{name:'Desacoplamiento',unit:' %',color:'var(--blue)',pts},{name:'Referencia 5 %',unit:' %',color:'var(--mut)',dash:true,noDot:true,pts:ref}]));
    const last=S.slice(-6).reverse();
    return {sub:'Cuánto cae la eficiencia (velocidad ÷ FC) de la 2.ª mitad respecto a la 1.ª en cada rodaje continuo de 30 min o más con archivo de Garmin.',
      extra:`${v46lg([['var(--blue)','Desacoplamiento de cada rodaje'],['var(--mut)','Referencia del 5 %',true]])}${last.length?`<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Sesión</th><th class="n">Tiempo</th><th class="n">Vel. media</th><th class="n">FC media</th><th class="n">Desacople</th></tr></thead><tbody>${last.map(({o,st})=>`<tr><td>${esc(fmtDY(o.r.date))} · ${esc(o.r.name||'')}</td><td class="n">${mmss(st.min)}</td><td class="n">${r1(st.sp)} km/h</td><td class="n">${st.hr?Math.round(st.hr):'—'}</td><td class="n calc" style="color:${st.dec>5?'var(--bad)':'var(--ok)'}">${r1(st.dec)} %</td></tr>`).join('')}</tbody></table></div>`:''}<p class="small muted" style="margin:6px 0 0">Por debajo del 5 % suele indicar buena base aeróbica. Solo es comparable entre rodajes parecidos (ritmo constante, terreno llano, sin calor extremo).${pend?` Cargando ${pend} archivo${pend>1?'s':''}…`:''}</p>`}},
  best(){const all=resRows('all').rows.filter(o=>o.r.trk&&o.r.type==='carrera');const t=today();const k90=fd(addD(t,-90)),k365=fd(addD(t,-365));
    const rr=all.filter(o=>o.r.date>=k365);const pend=v46tracks(rr);
    const cur={},prev={};rr.forEach(o=>{const b=bestOf(o.r.trk);if(!b)return;const tgt=o.r.date>=k90?cur:prev;BEST_D.forEach(m=>{if(b[m]&&(!tgt[m]||b[m]>tgt[m].v))tgt[m]={v:b[m],d:o.r.date}})});
    const pace=v=>v?mmss(60/v)+' /km':'—';
    const items=BEST_D.map(m=>({label:m+' min',vals:[prev[m]?+prev[m].v.toFixed(2):null,cur[m]?+cur[m].v.toFixed(2):null],title:`${m} min: últimos 90 días ${pace(cur[m]&&cur[m].v)} · antes ${pace(prev[m]&&prev[m].v)}`}));
    AFTER.push(()=>barsSvg($('#resChart'),items,{colors:['var(--mut)','var(--blue)'],yfmt:v=>r1(v),empty:'Sin carreras con archivo de Garmin en el último año'}));
    return {sub:'Mejor velocidad media sostenida (km/h) para cada duración, en las carreras con archivo de Garmin.',
      extra:`${v46lg([['var(--mut)','Del día 91 al 365 antes de hoy'],['var(--blue)','Últimos 90 días']])}<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Duración</th><th class="n">Últimos 90 días</th><th class="n">Antes</th><th class="n">Cambio</th></tr></thead><tbody>${BEST_D.map(m=>{const a=cur[m],b=prev[m];const c=a&&b?(a.v-b.v)/b.v*100:null;return `<tr><td>${m} min</td><td class="n">${a?`${pace(a.v)} <span class="small muted">${esc(fmtD(a.d))}</span>`:'—'}</td><td class="n">${b?`${pace(b.v)} <span class="small muted">${esc(fmtD(b.d))}</span>`:'—'}</td><td class="n calc" style="color:${c==null?'':c>=0?'var(--ok)':'var(--bad)'}">${c==null?'—':(c>=0?'+':'')+r1(c)+' %'}</td></tr>`}).join('')}</tbody></table></div><p class="small muted" style="margin:6px 0 0">No depende del filtro de periodo. Los mejores ritmos salen de cualquier tramo de la sesión, no de una prueba: sirven para ver la tendencia.${pend?` Cargando ${pend} archivo${pend>1?'s':''}…`:''}</p>`}}};
{const _vr=V.resistencia;V.resistencia=()=>{const ch=P.ui.resChart||'vel';const mine=Object.keys(RES_NEW).includes(ch);let h=_vr();
  h=h.replace('data-v="cmp">Comparar sesiones</button>',`data-v="cmp">Comparar sesiones</button>${[['zon','Zonas de FC'],['dec','Desacoplamiento'],['best','Mejores ritmos']].map(([k,l])=>`<button class="pend ${ch===k?'on':''}" data-a="resChart" data-v="${k}">${l}</button>`).join('')}`);
  if(!mine)return h;const r=RES_NEW[ch]();
  h=h.replace('<p class="small muted" style="margin:6px 0 0"></p>',`<p class="small muted" style="margin:6px 0 0">${esc(r.sub)}</p>`);
  return h.replace('<svg id="resChart"></svg></div>',`<svg id="resChart"></svg></div>${r.extra||''}`)}}

/* ---------- plataforma de fuerza (VALD) ---------- */
const VALD_ES={'Jump Height (Imp-Mom)':'Altura de salto (imp-mom)','Jump Height (Flight Time)':'Altura de salto (tiempo de vuelo)','RSI-modified':'RSI modificado','Contraction Time':'Tiempo de contracción','Countermovement Depth':'Profundidad del contramovimiento','Peak Power / BM':'Potencia pico / peso','Peak Power':'Potencia pico','Eccentric Deceleration RFD / BM':'RFD de frenado / peso','Eccentric Deceleration RFD':'RFD de frenado','Concentric Impulse %':'Asimetría · impulso concéntrico','Eccentric Deceleration Impulse %':'Asimetría · impulso de frenado','Peak Landing Force %':'Asimetría · fuerza de aterrizaje','Peak Vertical Force':'Fuerza pico','Peak Vertical Force / BM':'Fuerza pico / peso','Peak Vertical Force %':'Asimetría · fuerza pico','Force at 50ms':'Fuerza a 50 ms','Force at 100ms':'Fuerza a 100 ms','Force at 150ms':'Fuerza a 150 ms','Force at 200ms':'Fuerza a 200 ms','Force at 250ms':'Fuerza a 250 ms','RFD - 50ms':'RFD 0–50 ms','RFD - 100ms':'RFD 0–100 ms','RFD - 150ms':'RFD 0–150 ms','RFD - 200ms':'RFD 0–200 ms','RFD - 250ms':'RFD 0–250 ms','Flight Time:Contraction Time':'Tiempo de vuelo : tiempo de contracción','Eccentric Peak Velocity':'Velocidad excéntrica pico','Start Time to 80% Net Peak Force':'Tiempo hasta el 80 % de la fuerza neta pico','Concentric Peak Force':'Fuerza pico concéntrica','Concentric Peak Force / BM':'Fuerza pico concéntrica / peso','Peak Propulsive Force':'Fuerza pico propulsiva'};
const VALD_LOWER=['Contraction Time','Start Time to 80% Net Peak Force'],VALD_NEUTRAL=['Countermovement Depth','Eccentric Peak Velocity'];
DLAB.vald='Plataforma de fuerza (VALD)';DLAB.dsiCut='Cortes del DSI';DLAB.pmcOn='Forma, fatiga y estado';
function csvRows(txt){txt=String(txt).replace(/^\uFEFF/,'');const rows=[];let row=[],f='',q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===','||c===';'){row.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=c}
  if(f!==''||row.length){row.push(f);rows.push(row)}return rows.filter(r=>r.some(x=>String(x).trim()!==''))}
function valdCol(h){h=h.trim();const a=/\(Asym\)/i.test(h);let u='',b=h;const m=b.match(/\s*\[([^\]]+)\]\s*$/);
  if(m){u=m[1];b=b.slice(0,m.index)}else if(a){const m2=b.match(/\s*\(([^()]*)\)\s*$/);if(m2&&!/asym/i.test(m2[1])){u=m2[1];b=b.slice(0,m2.index)}}
  return {key:h,b:b.replace(/\s*\(Asym\)\s*/i,'').trim(),u,a}}
function valdVal(s){s=String(s==null?'':s).trim().replace(/,/g,'.');if(!s)return null;const m=s.match(/^(-?\d+(?:\.\d+)?)\s*([LR])?\s*(?:±\s*(-?\d+(?:\.\d+)?))?$/i);if(!m)return null;
  let v=parseFloat(m[1]);if(!Number.isFinite(v))return null;if(m[2]&&m[2].toUpperCase()==='L')v=-v;const sd=m[3]!=null?Math.abs(parseFloat(m[3])):null;return {m:v,sd:Number.isFinite(sd)?sd:null}}
function valdHora(s){const m=String(s||'').trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?$/i);if(!m)return '';let h=+m[1];if(m[3]){const pm=m[3].toUpperCase()==='PM';if(h===12)h=pm?12:0;else if(pm)h+=12}return String(h).padStart(2,'0')+':'+m[2]}
function valdFecha(s){s=String(s||'').trim();let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return `${m[1]}-${m[2]}-${m[3]}`;m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(!m)return null;let d=+m[1],mo=+m[2];if(mo>12&&d<=12){const x=d;d=mo;mo=x}
  if(d<1||d>31||mo<1||mo>12)return null;return `${m[3]}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function valdParse(txt){const R=csvRows(txt);if(R.length<2)throw new Error('El archivo está vacío o no tiene filas de resultados.');
  const H=R[0].map(h=>String(h).trim());const ix=n=>H.findIndex(h=>h.toLowerCase()===n.toLowerCase());
  const iN=ix('Name'),iT=ix('Test Type'),iD=ix('Date'),iH=ix('Time'),iB=H.findIndex(h=>/^BW\b/i.test(h)),iR=ix('Reps'),iG=ix('Tags'),iL=H.findIndex(h=>/^Additional Load/i.test(h)),iE=ix('ExternalId');
  if(iT<0||iD<0)throw new Error('No parece un CSV de resultados de VALD (faltan las columnas «Test Type» o «Date»).');
  const META=new Set([iN,iE,iT,iD,iH,iB,iR,iG,iL].filter(i=>i>=0));
  return R.slice(1).map(r=>{const met={};H.forEach((h,i)=>{if(META.has(i)||!h)return;const c=valdCol(h);const v=valdVal(r[i]);if(!v)return;met[c.key]={m:v.m,sd:v.sd,u:c.u,b:c.b,a:c.a?1:0}});
    const n=x=>{const v=valdVal(x);return v?v.m:null};
    return {nombre:String(r[iN]||'').trim(),tipo:String(r[iT]||'').trim(),fecha:valdFecha(r[iD]),hora:valdHora(r[iH]),bw:iB>=0?n(r[iB]):null,reps:iR>=0?n(r[iR]):null,carga:iL>=0?n(r[iL]):null,tags:iG>=0?String(r[iG]||'').trim():'',met}}).filter(x=>x.tipo&&x.fecha&&Object.keys(x.met).length)}
const valdTok=s=>nk(s).replace(/[^a-z0-9 ]/g,' ').split(' ').filter(w=>w.length>2);
const valdSame=(a,b)=>{const A=valdTok(a),B=new Set(valdTok(b));return A.filter(w=>B.has(w)).length>=Math.min(2,A.length,B.size)};
const valdK=x=>x.tipo+'|'+x.fecha+'|'+x.hora;
function valdPreview(txt,raws){raws=raws||[];const txts=[].concat(txt==null?[]:txt);let rows=[];const errs=[];
  for(const t of txts){try{rows=rows.concat(valdParse(t))}catch(e){errs.push(e.message||String(e))}}
  const bad=raws.filter(r=>r.err);raws=raws.filter(r=>!r.err);
  if(!rows.length&&!raws.length){const msg=errs.concat(bad.map(b=>`${b.name}: ${b.err}`));modal(errs.length||bad.length?'No se pudo leer el archivo':'Sin resultados',`${msg.length?msg.map(m=>`<p>${esc(m)}</p>`).join(''):'<p>El CSV no tiene filas con tipo de test, fecha y alguna métrica numérica.</p>'}<p class="small muted">Resultados: VALD Hub › Dashboard › Results Export › ForceDecks, con el cálculo «Average ± Std Dev». Curvas: en el test, «Export Raw Data». Súbelos sin abrirlos ni guardarlos en Excel.</p>`,[{l:'Vale',pri:true}]);return}
  const names=[...new Set(rows.map(r=>r.nombre).filter(Boolean))];let warn='';
  if(names.length>1){const mine=rows.filter(r=>valdSame(r.nombre,P.name));if(mine.length){warn=`<p class="small" style="color:var(--warn)">El archivo tiene ${names.length} personas: solo se importan las filas de ${esc(P.name)} (${mine.length} de ${rows.length}).</p>`;rows=mine}
    else warn=`<p class="small" style="color:var(--bad)">El archivo tiene ${names.length} personas (${esc(names.join(', '))}) y ninguna coincide con ${esc(P.name)}. Se importarían todas en este perfil.</p>`}
  else if(names.length===1&&!valdSame(names[0],P.name))warn=`<p class="small" style="color:var(--warn)">El CSV es de «${esc(names[0])}» y estás en el perfil de «${esc(P.name)}». Comprueba que es la misma persona.</p>`;
  const rn=[...new Set(raws.map(r=>r.persona).filter(Boolean))].filter(n=>!valdSame(n,P.name));if(rn.length)warn+=`<p class="small" style="color:var(--warn)">El archivo de curvas parece de «${esc(rn.join(', '))}» y estás en el perfil de «${esc(P.name)}». Comprueba que es la misma persona.</p>`;
  const msg=errs.concat(bad.map(b=>`${b.name}: ${b.err}`));if(msg.length)warn+=msg.map(m=>`<p class="small" style="color:var(--bad)">No se ha podido leer: ${esc(m)}</p>`).join('');
  const ex=new Map((P.vald||[]).map(x=>[valdK(x),x]));const noSd=rows.length&&rows.every(r=>Object.values(r.met).every(m=>m.sd==null));
  const tab=rows.length?`<h3>Resultados (métricas)</h3><div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Hora</th><th>Test</th><th class="n">Rep.</th><th class="n">Métricas</th><th>Estado</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(fmtDY(r.fecha))}</td><td>${esc(r.hora||'—')}</td><td>${esc(r.tipo)}</td><td class="n">${r.reps??'—'}</td><td class="n">${Object.keys(r.met).length}</td><td>${ex.has(valdK(r))?'<span class="tag st-swapped">Actualiza</span>':'<span class="tag st-done">Nuevo</span>'}</td></tr>`).join('')}</tbody></table></div>
   ${noSd?'<p class="small muted">Este CSV no trae la desviación de las repeticiones: se verá la evolución, pero no se podrá decir si un cambio es mayor que la variación normal. Para tenerla, exporta con el cálculo «Average ± Std Dev».</p>':''}<p class="small muted">Si un test ya existe (mismo tipo, fecha y hora), se añaden o actualizan sus métricas.</p>`:'';
  const n=rows.length+raws.length;
  modal('Importar pruebas de VALD',`${warn}${tab}${raws.length?ftPreviewHtml(raws):''}`,
   [{l:'Cancelar'},{l:`Importar ${n}`,pri:true,f:()=>{mut(()=>{P.vald=P.vald||[];rows.forEach(r=>{const o=P.vald.find(x=>valdK(x)===valdK(r));if(o){Object.assign(o.met,r.met);['bw','reps','carga'].forEach(k=>{if(r[k]!=null)o[k]=r[k]});if(r.nombre)o.nombre=r.nombre}else P.vald.push({id:uid(),...r})});if(raws.length)ftIndex(raws)});
     if(raws.length)ftUpload(raws);setSt(`${n} archivo${n>1?'s':''} de VALD importado${n>1?'s':''}`)}}])}
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='valdFile'||!P)return;const fs=[...(t.files||[])];if(!fs.length)return;
  Promise.all(fs.map(f=>new Promise(ok=>{const rd=new FileReader();rd.onload=()=>ok({name:f.name,txt:String(rd.result||'')});rd.onerror=()=>ok({name:f.name,txt:''});rd.readAsText(f)}))).then(L=>{t.value='';
    const raw=L.filter(x=>/^\uFEFF?ForceDecks Raw Data Export/i.test(x.txt)),csv=L.filter(x=>!raw.includes(x)).map(x=>x.txt);
    if(raw.length)setSt('Leyendo las curvas…');setTimeout(()=>valdPreview(csv,raw.map(x=>ftPrep(x.txt,x.name))),20)})});
A.valdDel=d=>{const x=(P.vald||[]).find(v=>v.id===d.id);if(!x)return;confirmM('Eliminar test de VALD',`Se eliminará el ${x.tipo} del ${fmtDY(x.fecha)}${x.hora?' a las '+x.hora:''}.`,()=>mut(()=>{P.vald=P.vald.filter(v=>v.id!==d.id)}))};
const valdLab=m=>VALD_ES[m.b]||m.b;
const valdDec=v=>{const a=Math.abs(v);return a>=100?0:a>=10?1:2};
const valdNum=(v,d)=>v==null?'—':(+v.toFixed(d)).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
function valdDK(R,k){const ms=R.map(x=>x.met[k]).filter(Boolean);if(!ms.length||ms[0].a)return 1;return valdDec(Math.max(...ms.map(m=>Math.abs(m.m))))}
function valdFmt(m,abs,d){if(!m)return '—';if(d==null)d=m.a?1:valdDec(m.m);if(m.a){const s=m.m<0?' I':m.m>0?' D':'';return valdNum(Math.abs(m.m),d)+' %'+s+(m.sd!=null?' ± '+valdNum(m.sd,d):'')}
  return valdNum(m.m,d)+(m.sd!=null?' ± '+valdNum(m.sd,d):'')+(abs||!m.u?'':' '+m.u)}
function valdCmp(A,B,k){const a=A.met[k],b=B.met[k];if(!a||!b)return null;const d=b.m-a.m;const nA=N(A.reps)||3,nB=N(B.reps)||3;
  const thr=a.sd!=null&&b.sd!=null?1.96*Math.sqrt(a.sd**2/nA+b.sd**2/nB):null;let ver='—',cls='nz';
  if(thr!=null){if(Math.abs(d)<=thr){ver='Sin cambio'}else if(a.a){ver=Math.abs(b.m)<Math.abs(a.m)?'Más simétrica':'Más asimétrica';cls=Math.abs(b.m)<Math.abs(a.m)?'ok':'bad'}
    else{const dir=VALD_LOWER.includes(a.b)?-1:VALD_NEUTRAL.includes(a.b)?0:1;if(!dir)ver=d>0?'Sube':'Baja';else{const good=dir*d>0;ver=good?'Mejora':'Empeora';cls=good?'ok':'bad'}}}
  return {a,b,d,pc:!a.a&&a.m?d/Math.abs(a.m)*100:null,thr,ver,cls}}
A.valdTog=d=>{P.ui.valdOpen=P.ui.valdOpen||{};P.ui.valdOpen[d.k]=!P.ui.valdOpen[d.k];touch();render()};
function vfold(key,title,sub,body){const open=!!(P.ui.valdOpen||{})[key];
  return `<div class="vfold" style="border:1px solid var(--line);border-radius:10px;margin-top:10px"><button class="btn ghost" data-a="valdTog" data-k="${esc(key)}" aria-expanded="${open}" style="width:100%;justify-content:space-between;text-align:left;padding:10px 12px;height:auto"><span><b>${esc(title)}</b>${sub?` <span class="small muted">· ${esc(sub)}</span>`:''}</span><span aria-hidden="true">${open?'▾':'▸'}</span></button>${open?`<div class="vfbody" style="padding:0 12px 12px">${body()}</div>`:''}</div>`}
function valdTypeBody(ro,p,tp,ix,R){const last=R.at(-1);const sfx=':'+tp;
  const keys=[...new Set(R.flatMap(x=>Object.keys(x.met)))];const meta=k=>{for(let i=R.length-1;i>=0;i--)if(R[i].met[k])return R[i].met[k]};
  keys.sort((a,b)=>meta(a).a-meta(b).a);const asy=keys.filter(k=>meta(k).a);
  const dk=k=>valdDK(R,k);const tiles=keys.filter(k=>last.met[k]&&!last.met[k].a).map(k=>{const m=last.met[k];const cv=m.sd!=null&&m.m?Math.abs(m.sd/m.m*100):null;return `<div class="tile"><b style="font-size:17px">${esc(valdFmt(m,false,dk(k)))}</b><span>${esc(valdLab(m))}${m.man?' <span class="small muted">(a mano)</span>':''}${cv!=null?`<br><span class="small muted">CV ${r1(cv)} %</span>`:''}</span></div>`}).join('');
  const mk=keys.includes(P.ui['valdMet'+sfx])?P.ui['valdMet'+sfx]:keys[0];const mm=meta(mk);const eid=p+'Evo'+ix,aid=p+'Asym'+ix;
  const pts=R.filter(x=>x.met[mk]).map(x=>[+pd(x.fecha),x.met[mk].m]);const up=R.filter(x=>x.met[mk]&&x.met[mk].sd!=null).map(x=>[+pd(x.fecha),x.met[mk].m+x.met[mk].sd]),dn=R.filter(x=>x.met[mk]&&x.met[mk].sd!=null).map(x=>[+pd(x.fecha),x.met[mk].m-x.met[mk].sd]);
  AFTER.push(()=>lineChart($('#'+eid),[{name:valdLab(mm),unit:mm.u?' '+mm.u:'',color:'var(--blue)',pts},{name:'+1 DE',color:'var(--mut)',dash:true,noDot:true,pts:up},{name:'−1 DE',color:'var(--mut)',dash:true,noDot:true,pts:dn},...(mm.a?[{name:'Simetría',color:'var(--mut)',noDot:true,pts:pts.length?[[pts[0][0],0],[pts.at(-1)[0],0]]:[]}]:[])]));
  const A0=R.find(x=>x.id===P.ui['valdA'+sfx])||R[0],B0=R.find(x=>x.id===P.ui['valdB'+sfx])||last;
  const dOpt=(sel,u,lab)=>`<select class="inp" style="width:auto" data-u="${esc(u+sfx)}" aria-label="${lab}">${R.map(x=>`<option value="${x.id}" ${x.id===sel.id?'selected':''}>${esc(fmtDY(x.fecha))}${x.hora?' '+esc(x.hora):''}</option>`).join('')}</select>`;
  let cmp='';if(R.length<2)cmp=`<div class="empty" style="margin-top:8px">Hace falta otra medición de ${esc(tp)} para comparar.</div>`;
  else{const rows=keys.map(k=>({k,c:valdCmp(A0,B0,k)})).filter(x=>x.c);
    cmp=`<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Métrica</th><th class="n">${esc(fmtDY(A0.fecha))}</th><th class="n">${esc(fmtDY(B0.fecha))}</th><th class="n">Cambio</th><th class="n">Umbral</th><th>¿Cambio real?</th></tr></thead><tbody>${rows.map(({k,c})=>{const d=dk(k);return `<tr><td>${esc(valdLab(c.a))}${c.a.u&&!c.a.a?` <span class="small muted">(${esc(c.a.u)})</span>`:''}</td><td class="n">${esc(valdFmt(c.a,true,d))}</td><td class="n">${esc(valdFmt(c.b,true,d))}</td><td class="n">${(c.d>0?'+':c.d<0?'−':'')+valdNum(Math.abs(c.d),d)}${c.pc!=null?` <span class="small muted">(${c.pc>0?'+':''}${r1(c.pc)} %)</span>`:''}</td><td class="n">${c.thr!=null?valdNum(c.thr,d):'—'}</td><td style="color:${c.cls==='ok'?'var(--ok)':c.cls==='bad'?'var(--bad)':'var(--mut)'};font-weight:600">${esc(c.ver)}</td></tr>`}).join('')}</tbody></table></div>
     <p class="small muted" style="margin:6px 0 0">Umbral = 1,96 × √(DE₁²/n₁ + DE₂²/n₂), con la DE y el número de repeticiones de cada día: el cambio más pequeño que no se explica por la variación entre repeticiones (≈ 95 %). Con solo 3 repeticiones la DE es poco precisa: tómalo como orientación. En las asimetrías, I = izquierda y D = derecha.</p>`}
  const al=asy.filter(k=>last.met[k]);const asym=al.length?`<h3 style="margin-top:14px">Asimetrías · ${esc(fmtDY(last.fecha))}</h3><div class="fig" style="min-height:${al.length*58+30}px"><svg id="${aid}"></svg></div>
     <p class="small muted" style="margin:4px 0 0">Barra: media de las repeticiones (izquierda en azul, a la izquierda del 0; derecha en naranja, a la derecha); línea: ± 1 DE. Si la línea cruza el 0, no hay un lado claramente dominante.</p>`:'';
  if(al.length)AFTER.push(()=>{const el=$('#'+aid);if(!el)return;const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;const x0=10,x1=W-10,cx=(x0+x1)/2,RH=58;
      const mx=Math.max(10,...al.map(k=>Math.abs(last.met[k].m)+(last.met[k].sd||0)))*1.15;const X=v=>cx+v/mx*(x1-cx);let g=`<line x1="${cx}" x2="${cx}" y1="22" y2="${H-24}" stroke="var(--mut)"/><text class="ax" x="${x0}" y="${H-6}">← Izquierda</text><text class="ax" x="${x1}" y="${H-6}" text-anchor="end">Derecha →</text>`;
      al.forEach((k,i)=>{const m=last.met[k],y=i*RH;const c=m.m<0?'#0072B2':'#E69F00';const by=y+24;
        g+=`<text class="ax" x="${x0}" y="${y+14}" style="font-weight:600">${esc(valdLab(m).replace('Asimetría · ',''))}</text><text class="ax" x="${x1}" y="${y+14}" text-anchor="end">${esc(valdFmt(m))}</text>`;
        g+=`<rect x="${Math.min(cx,X(m.m))}" y="${by}" width="${Math.max(2,Math.abs(X(m.m)-cx))}" height="18" rx="3" fill="${c}" fill-opacity=".85"><title>${esc(valdFmt(m))}</title></rect>`;
        if(m.sd!=null)g+=`<line x1="${X(m.m-m.sd)}" x2="${X(m.m+m.sd)}" y1="${by+9}" y2="${by+9}" stroke="var(--ink)" stroke-width="1.5"/><line x1="${X(m.m-m.sd)}" x2="${X(m.m-m.sd)}" y1="${by+3}" y2="${by+15}" stroke="var(--ink)" stroke-width="1.5"/><line x1="${X(m.m+m.sd)}" x2="${X(m.m+m.sd)}" y1="${by+3}" y2="${by+15}" stroke="var(--ink)" stroke-width="1.5"/>`});el.innerHTML=g};const ro2=new ResizeObserver(draw);ro2.observe(el);ROs.push(ro2)});
  return `<p class="small muted" style="margin:4px 0 8px">Última: ${esc(fmtDY(last.fecha))}${last.hora?' · '+esc(last.hora):''} · ${last.reps??'?'} repeticiones${last.bw!=null?' · '+r1(last.bw)+' kg':''}${last.carga?' · carga añadida '+r1(last.carga)+' kg':''}. Media ± DE de las repeticiones; CV = DE ÷ media.</p>
   <div class="grid">${tiles}</div>
   <div class="row sp" style="margin-top:14px"><h3>Evolución</h3><select class="inp" style="width:auto;max-width:100%" data-u="${esc('valdMet'+sfx)}" aria-label="Métrica de ${esc(tp)}">${keys.map(k=>`<option value="${esc(k)}" ${k===mk?'selected':''}>${esc(valdLab(meta(k)))}</option>`).join('')}</select></div>
   <div class="fig" style="min-height:240px"><svg id="${eid}"></svg></div>${v46lg([['var(--blue)','Media del día'],['var(--mut)','± 1 DE de las repeticiones',true]])}${mm.a?'<p class="small muted" style="margin:4px 0 0">Asimetría: positivo = derecha, negativo = izquierda.</p>':''}
   <div class="row sp" style="margin-top:14px"><h3>Comparar mediciones</h3>${R.length>1?`<span class="row">${dOpt(A0,'valdA','Medición de referencia')}<span class="small muted">→</span>${dOpt(B0,'valdB','Medición a comparar')}</span>`:''}</div>${cmp}
   ${asym}`}
function valdView(ro){const L=P.vald||[];const sid=ro?'valdEvo':'valdVal',p=ro?'ve':'vv';
  const imp=ro?'':`<span class="row"><button class="btn sm" data-a="valdMan"${L.length?'':' hidden'}>+ Valor a mano</button><label class="btn sm pri" style="cursor:pointer"><input type="file" id="valdFile" accept=".csv,text/csv" multiple style="position:absolute;opacity:0;width:1px;height:1px">Importar archivos de VALD</label></span>`;
  const FL=P.valdFt||[];if(!L.length&&!FL.length)return `<div class="sec card" id="${sid}"><div class="row sp"><h2>Plataforma de fuerza (VALD)</h2>${imp}</div><div class="empty" style="margin-top:10px">${ro?'Aún no hay pruebas de plataforma de fuerza.':'Importa el CSV de resultados de VALD Hub (Dashboard › Results Export › ForceDecks), con el cálculo «Average ± Std Dev» y siempre las mismas métricas. Para ver las curvas fuerza-tiempo, añade el archivo de datos brutos de cada test («Export Raw Data»). Puedes elegir varios archivos a la vez.'}</div></div>`;
  const types=[...new Set(L.map(x=>x.tipo).concat(FL.map(x=>x.tipo)))].sort((a,b)=>{const o=t=>({CMJ:0,IMTP:1}[t.toUpperCase()]??2);return o(a)-o(b)||a.localeCompare(b)});
  const folds=types.map((tp,ix)=>{const R=L.filter(x=>x.tipo===tp).sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora));
    if(!R.length){const C=FL.filter(x=>x.tipo===tp);return vfold('t:'+tp,tp,`solo curva · ${fmtDY(C.map(x=>x.fecha).sort().at(-1))}`,()=>`<p class="small muted" style="margin:4px 0 0">Falta el CSV de resultados de ${esc(tp)}: de momento solo está la curva.</p>`+ftBlock(ro,p,tp,ix))}
    return vfold('t:'+tp,tp,`${R.length} test · último ${fmtDY(R.at(-1).fecha)}`,()=>valdTypeBody(ro,p,tp,ix,R))}).join('');
  const D=dsiRows();const up=types.map(t=>t.toUpperCase());const showD=D.length||(!ro&&up.includes('CMJ')&&up.includes('IMTP'));
  const dsub=D.length?`${valdNum(D.at(-1).v,2)} · ${dsiZone(D.at(-1).v,dsiCuts()).t.toLowerCase()} · ${fmtDY(D.at(-1).d)}`:'falta la fuerza pico concéntrica del CMJ';
  const dsi=showD?vfold('dsi','Índice de fuerza dinámica (DSI)',dsub,()=>dsiView(ro,p)):'';
  const list=[...L].sort((a,b)=>(b.fecha+b.hora).localeCompare(a.fecha+a.hora));
  const regs=ro?'':vfold('regs','Pruebas importadas',`${L.length+FL.length}`,()=>(L.length?`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Hora</th><th>Test</th><th class="n">Rep.</th><th class="n">Peso</th><th class="n">Métricas</th><th>Curva</th><th></th></tr></thead><tbody>${list.map(x=>`<tr><td>${esc(fmtDY(x.fecha))}</td><td>${esc(x.hora||'—')}</td><td>${esc(x.tipo)}</td><td class="n">${x.reps??'—'}</td><td class="n">${x.bw!=null?r1(x.bw)+' kg':'—'}</td><td class="n">${Object.keys(x.met).length}</td><td>${ftOf(x)?'<span class="tag st-done">Sí</span>':'—'}</td><td><button class="btn sm ghost" data-a="valdDel" data-id="${x.id}" aria-label="Eliminar el ${esc(x.tipo)} del ${esc(fmtDY(x.fecha))}">✕</button></td></tr>`).join('')}</tbody></table></div>`:'')+ftRegs());
  return `<div class="sec card" id="${sid}"><div class="row sp"><h2>Plataforma de fuerza (VALD)</h2>${imp}</div>${folds}${dsi}${regs}</div>`}
/* Rendimiento › Fuerza › Plataforma (VALD) */
VALTABS.push(['vald','Plataforma (VALD)']);
{const _va=V.valoraciones;V.valoraciones=()=>{const off=(P&&P.ui.valOff)||{};const on=!!P&&P.ui.valTab==='vald'&&!off['t:vald'];let h;if(on){P.ui.valTab='vam';try{h=_va()}finally{P.ui.valTab='vald'}}else h=_va();
  const tpl=document.createElement('template');tpl.innerHTML=h;const ch=tpl.content.querySelector('.sec.chips');
  if(ch&&!off['t:vald']){ch.insertAdjacentHTML('beforeend',`<button class="chip ${on?'on':''}" data-a="valTab" data-v="vald">Plataforma (VALD)</button>`);if(on)ch.querySelectorAll('.chip').forEach(c=>{if(c.dataset.v!=='vald')c.classList.remove('on')})}
  if(!on)return tpl.innerHTML;let n=ch?ch.nextSibling:null;while(n){const nx=n.nextSibling;if(!(n.nodeType===1&&n.classList.contains('valsw')))n.remove();n=nx}
  const w=document.createElement('template');w.innerHTML=valdView(false);tpl.content.appendChild(w.content);return tpl.innerHTML}}
/* Rendimiento › Fuerza: la misma vista, en solo lectura */
{const _rl=regLog2;regLog2=function(){const h=_rl();return (P.vald||[]).length?h+valdView(true):h}}

/* ---------- valores a mano y DSI (6.01, revisión) ---------- */
const NC=v=>N(String(v==null?'':v).trim().replace(',','.'));
const VALD_MAN=[['CMJ','Concentric Peak Force [N]'],['CMJ','Jump Height (Imp-Mom) [cm]'],['IMTP','Peak Vertical Force [N]'],['IMTP','Force at 200ms [N]']];
A.valdMan=()=>{const L=[...(P.vald||[])].sort((a,b)=>(b.fecha+b.hora).localeCompare(a.fecha+a.hora));if(!L.length)return;
  const keys=[...new Set(L.flatMap(x=>Object.keys(x.met)).concat(VALD_MAN.map(x=>x[1])))];const lab=k=>{const c=valdCol(k);return (VALD_ES[c.b]||c.b)+(c.u?' ('+c.u+')':'')};
  modal('Añadir un valor a mano',`<p class="small muted" style="margin:0">Para una métrica que no viene en el CSV (por ejemplo, la fuerza pico concéntrica del CMJ para el DSI). Si el test ya la tiene, se sustituye.</p>
   <label class="f">Test<select class="inp" id="vmT">${L.map(x=>`<option value="${x.id}">${esc(x.tipo)} · ${esc(fmtDY(x.fecha))}${x.hora?' '+esc(x.hora):''}</option>`).join('')}</select></label>
   <label class="f">Métrica<select class="inp" id="vmK">${keys.map(k=>`<option value="${esc(k)}">${esc(lab(k))}</option>`).join('')}<option value="">Otra…</option></select></label>
   <div class="row"><label class="f" style="flex:1 1 180px">Si es otra, nombre<input class="inp" id="vmN" placeholder="Nombre de la métrica"></label><label class="f">Unidad<input class="inp" style="width:6em" id="vmU" placeholder="N, cm…"></label></div>
   <div class="row"><label class="f">Media<input class="inp" style="width:8em" inputmode="decimal" id="vmM"></label><label class="f">DE (opcional)<input class="inp" style="width:8em" inputmode="decimal" id="vmS"></label></div>
   <p class="small" id="vmE" style="margin:0;color:var(--bad)" aria-live="polite"></p>`,
   [{l:'Cancelar'},{l:'Guardar',pri:true,f:root=>{const g=id=>root.querySelector('#'+id).value.trim();const err=t=>{root.querySelector('#vmE').textContent=t;return false};
     const x=(P.vald||[]).find(v=>v.id===g('vmT'));if(!x)return err('Elige un test.');let key=g('vmK');
     if(!key){const n=g('vmN');if(!n)return err('Escribe el nombre de la métrica.');const u=g('vmU');key=u?`${n} [${u}]`:n}
     const m=NC(g('vmM'));if(m==null)return err('Escribe la media (un número).');const sdv=g('vmS');const sd=sdv===''?null:NC(sdv);if(sdv!==''&&(sd==null||sd<0))return err('La DE debe ser un número positivo o quedar vacía.');
     const c=valdCol(key);mut(()=>{x.met[key]={m,sd,u:c.u,b:c.b,a:0,man:1}});setSt('Valor guardado')}}])};
const dsiCuts=()=>{const c=P.dsiCut||{};const lo=N(c.lo),hi=N(c.hi);return lo!=null&&hi!=null&&lo<hi?{lo,hi,own:true}:{lo:0.60,hi:0.80,own:false}};
const dsiPick=(x,b)=>{const k=Object.keys(x.met).find(k=>x.met[k].b===b&&/^N$/i.test(x.met[k].u||''));return k?x.met[k]:null};
function dsiRows(){const L=P.vald||[];const byD={};
  L.forEach(x=>{const t=(x.tipo||'').toUpperCase();const f=t==='CMJ'?dsiPick(x,'Concentric Peak Force'):t==='IMTP'?dsiPick(x,'Peak Vertical Force'):null;if(!f)return;const o=byD[x.fecha]=byD[x.fecha]||{};const k=t==='CMJ'?'c':'i';if(!o[k]||(x.hora||'')>(o[k].x.hora||''))o[k]={x,f}});
  return Object.keys(byD).sort().filter(d=>byD[d].c&&byD[d].i).map(d=>{const {c,i}=byD[d];const v=c.f.m/i.f.m;const sd=c.f.sd!=null&&i.f.sd!=null&&c.f.m&&i.f.m?v*Math.sqrt((c.f.sd/c.f.m)**2+(i.f.sd/i.f.m)**2):null;
    return {d,v,sd,n:Math.min(N(c.x.reps)||3,N(i.x.reps)||3),C:c.f,I:i.f}})}
const dsiZone=(v,K)=>v<K.lo?{k:0,t:'Más fuerza máxima que expresión rápida',o:'Orientación habitual: priorizar el trabajo balístico y de fuerza rápida.'}:v<=K.hi?{k:1,t:'Equilibrado',o:'Orientación habitual: combinar fuerza máxima y trabajo balístico.'}:{k:2,t:'Expresa en el salto casi toda su fuerza',o:'Orientación habitual: priorizar la fuerza máxima.'};
const DSI_COL=['#B5D4F4','#378ADD','#0C447C'];
A.dsiCut=()=>{const K=dsiCuts();modal('Cortes del DSI',`<p class="small muted" style="margin:0">Los cortes 0,60 y 0,80 vienen de una propuesta práctica (Sheppard et al., 2011) sin validar, y el DSI cambia con el test isométrico, el salto y el cálculo. Puedes fijar otros para este deportista, por ejemplo los de tu grupo o los de su deporte.</p>
  <div class="row"><label class="f">Corte bajo<input class="inp" style="width:7em" inputmode="decimal" id="dcL" value="${valdNum(K.lo,2)}"></label><label class="f">Corte alto<input class="inp" style="width:7em" inputmode="decimal" id="dcH" value="${valdNum(K.hi,2)}"></label></div><p class="small" id="dcE" style="margin:0;color:var(--bad)" aria-live="polite"></p>`,
  [{l:'Cancelar'},{l:'Por defecto (0,60 y 0,80)',f:()=>{mut(()=>{delete P.dsiCut})}},{l:'Guardar',pri:true,f:root=>{const lo=NC(root.querySelector('#dcL').value),hi=NC(root.querySelector('#dcH').value);if(lo==null||hi==null||lo<=0||hi>=2||lo>=hi){root.querySelector('#dcE').textContent='Escribe dos números con el bajo menor que el alto (entre 0 y 2).';return false}mut(()=>{P.dsiCut={lo,hi}})}}])};
function dsiGauge(v,K){const a0=Math.PI,R=100,cx=130,cy=120,lo=0.4,hi=1.1;const ang=x=>a0-(Math.min(hi,Math.max(lo,x))-lo)/(hi-lo)*Math.PI;const pt=(x,r=R)=>[cx+r*Math.cos(ang(x)),cy-r*Math.sin(ang(x))];
  const arc=(x1,x2,c)=>{const [ax,ay]=pt(x1),[bx,by]=pt(x2);return `<path d="M${ax.toFixed(1)} ${ay.toFixed(1)} A${R} ${R} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="${c}" stroke-width="20"/>`};
  const tk=x=>{const [tx,ty]=pt(x,R+19);return `<text class="ax" x="${tx.toFixed(1)}" y="${(ty+4).toFixed(1)}" text-anchor="middle">${valdNum(x,2)}</text>`};
  const [nx,ny]=pt(v,R-8);
  return `<svg viewBox="-22 -18 304 162" role="img" aria-label="DSI ${valdNum(v,2)}: cortes ${valdNum(K.lo,2)} y ${valdNum(K.hi,2)}" style="width:100%;max-width:300px">${arc(lo,K.lo-0.003,DSI_COL[0])}${arc(K.lo+0.003,K.hi-0.003,DSI_COL[1])}${arc(K.hi+0.003,hi,DSI_COL[2])}${tk(lo)}${tk(K.lo)}${tk(K.hi)}${tk(hi)}
    <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="var(--ink)"/>
    <text x="${cx}" y="${cy-26}" text-anchor="middle" style="font-size:24px;font-weight:600;fill:var(--ink)">${valdNum(v,2)}</text></svg>`}
function dsiView(ro,p){const R=dsiRows();const K=dsiCuts();const ed=!ro&&canEdit();
  const head=ed?`<div class="row" style="justify-content:flex-end"><button class="btn sm ghost" data-a="dsiCut">Cortes: ${valdNum(K.lo,2)} y ${valdNum(K.hi,2)}</button></div>`:'';
  if(!R.length){if(ro)return '';return `<div>${head}<p class="small muted" style="margin:6px 0 0">DSI = fuerza pico concéntrica del CMJ ÷ fuerza pico del IMTP del mismo día. Falta la fuerza pico concéntrica del CMJ («Concentric Peak Force [N]»): añádela al export de VALD Hub o con «+ Valor a mano».</p></div>`}
  const L=R.at(-1);const z=dsiZone(L.v,K);
  const pts=R.map(r=>[+pd(r.d),r.v]),up=R.filter(r=>r.sd!=null).map(r=>[+pd(r.d),r.v+r.sd]),dn=R.filter(r=>r.sd!=null).map(r=>[+pd(r.d),r.v-r.sd]);
  const span=pts.length>1?[pts[0][0],pts.at(-1)[0]]:[pts[0][0]-864e5*7,pts[0][0]+864e5*7];
  AFTER.push(()=>lineChart($('#'+p+'Dsi'),[{name:'DSI',color:'var(--blue)',pts},{name:'+1 DE',color:'var(--mut)',dash:true,noDot:true,pts:up},{name:'−1 DE',color:'var(--mut)',dash:true,noDot:true,pts:dn},{name:'Corte bajo',color:DSI_COL[0],dash:true,noDot:true,pts:span.map(t=>[t,K.lo])},{name:'Corte alto',color:DSI_COL[2],dash:true,noDot:true,pts:span.map(t=>[t,K.hi])}],{yfmt:v=>valdNum(v,2)}));
  const pc=(a,b)=>(b-a)/a*100;
  const rows=R.map((r,i)=>{const q=R[i-1];let why='—';if(q){const dc=pc(q.C.m,r.C.m),di=pc(q.I.m,r.I.m);why=Math.abs(dc)<1&&Math.abs(di)<1?'Las dos fuerzas casi iguales':Math.abs(dc)>=Math.abs(di)?`Sobre todo el CMJ (${dc>0?'+':''}${r1(dc)} %; IMTP ${di>0?'+':''}${r1(di)} %)`:`Sobre todo el IMTP (${di>0?'+':''}${r1(di)} %; CMJ ${dc>0?'+':''}${r1(dc)} %)`;
      const thr=q.sd!=null&&r.sd!=null?1.96*Math.sqrt(q.sd**2/q.n+r.sd**2/r.n):null;if(thr!=null&&Math.abs(r.v-q.v)<=thr)why+=' · dentro del ruido'}
    return `<tr><td>${esc(fmtDY(r.d))}</td><td class="n">${Math.round(r.C.m)}${r.C.sd!=null?' ± '+Math.round(r.C.sd):''}${r.C.man?' <span class="small muted">(a mano)</span>':''}</td><td class="n">${Math.round(r.I.m)}${r.I.sd!=null?' ± '+Math.round(r.I.sd):''}</td><td class="n calc">${valdNum(r.v,2)}${r.sd!=null?' ± '+valdNum(r.sd,2):''}</td><td class="small">${esc(why)}</td></tr>`}).reverse().join('');
  return `<div id="${p}DsiBox">${head}
   <div class="row" style="align-items:center;gap:16px;flex-wrap:wrap;margin-top:6px"><div style="flex:0 1 300px">${dsiGauge(L.v,K)}</div>
    <div style="flex:1 1 220px"><div style="font-weight:600">${esc(z.t)} <span class="small muted">(${z.k===0?'< '+valdNum(K.lo,2):z.k===1?valdNum(K.lo,2)+'–'+valdNum(K.hi,2):'> '+valdNum(K.hi,2)})</span></div><p class="small" style="margin:4px 0 0">${esc(z.o)}</p>
     <p class="small muted" style="margin:6px 0 0">${esc(fmtDY(L.d))}: ${Math.round(L.C.m)} N (CMJ) ÷ ${Math.round(L.I.m)} N (IMTP) = <b>${valdNum(L.v,2)}</b>${L.sd!=null?' ± '+valdNum(L.sd,2):' (sin DE: falta la del CMJ)'}.</p>
     ${v46lg([[DSI_COL[0],'Por debajo del corte bajo'],[DSI_COL[1],'Entre los cortes'],[DSI_COL[2],'Por encima del corte alto']])}</div></div>
   <p class="small muted" style="margin:6px 0 0">${K.own?'Cortes fijados para este deportista.':'Cortes orientativos de una propuesta práctica (Sheppard et al., 2011) que no se ha validado:'} el DSI cambia según el test isométrico, el salto y el cálculo, y un mismo valor puede salir de perfiles muy distintos. Interprétalo junto con las dos fuerzas: lo que importa es que mejoren, no el cociente.</p>
   <div class="fig" style="min-height:220px;margin-top:8px"><svg id="${p}Dsi"></svg></div>${v46lg([['var(--blue)','DSI'],['var(--mut)','± 1 DE',true],[DSI_COL[0],'Corte bajo',true],[DSI_COL[2],'Corte alto',true]])}
   <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Fecha</th><th class="n">CMJ fuerza pico conc. (N)</th><th class="n">IMTP fuerza pico (N)</th><th class="n">DSI</th><th>Por qué cambia</th></tr></thead><tbody>${rows}</tbody></table></div></div>`}

/* ---------- 6.02: el esfuerzo percibido de la sesión sale de sus tareas de resistencia ----------
   Si una sesión realizada solo tiene bloques de resistencia y todas sus tareas tienen RPE y duración,
   la sesión toma carga = Σ RPE × min, duración = Σ min y RPE = carga ÷ duración (s.rpeAuto = true), y al guardar
   ya no se vuelve a pedir. Si el usuario escribe a mano el esfuerzo de la sesión, manda el suyo (se quita rpeAuto). */
function enduAgg(s){let any=false,load=0,dur=0;
  for(const b of (s.blocks||[])){if(b.cat==='resistencia'){for(const e of (b.endu||[])){any=true;const r=N(e.rpe),d=N(e.durMin)!=null?N(e.durMin):taskMin(e);if(r==null||d==null||d<=0)return null;load+=r*d;dur+=d}}
    else if((b.items||[]).length)return null}
  return any&&dur>0?{rpe:Math.round(load/dur*10)/10,dur:Math.round(dur),load}:null}
function enduSync(s){if(!s||!doneSt(s))return false;if(N(s.rpe)!=null&&!s.rpeAuto)return false;const a=enduAgg(s);
  if(!a){if(s.rpeAuto){delete s.rpe;delete s.dur;delete s.rpeAuto;return true}return false}
  if(s.rpe!==a.rpe||s.dur!==a.dur||!s.rpeAuto){s.rpe=a.rpe;s.dur=a.dur;s.rpeAuto=true;return true}return false}
{const _hs=A.holdSave;A.holdSave=d=>{if(P&&(d.v==='log'||d.v==='all'))HOLD.log.forEach(dt=>(P.log?.[dt]?.sessions||[]).forEach(enduSync));return _hs(d)}}
document.addEventListener('change',e=>{const t=e.target;if(!P||!t.dataset||!t.dataset.b)return;
  let m=t.dataset.b.match(/^(log\.\d{4}-\d\d-\d\d\.sessions\.\d+)\.rpe$/);if(m){const s=getP(P,m[1]);if(s&&s.rpeAuto){delete s.rpeAuto;touch()}return}
  m=t.dataset.b.match(/^(log\.\d{4}-\d\d-\d\d\.sessions\.\d+)\.(?:blocks\.\d+\.endu\.\d+\.(?:real\.)?(?:rpe|durMin)|status)$/);if(!m)return;
  setTimeout(()=>{const s=getP(P,m[1]);if(enduSync(s)){touch();render()}},0)});
{const _r=render;render=function(){_r();if(!P)return;document.querySelectorAll('input[data-b$=".rpe"]').forEach(inp=>{const m=inp.dataset.b.match(/^(log\.\d{4}-\d\d-\d\d\.sessions\.\d+)\.rpe$/);if(!m)return;const s=getP(P,m[1]);
  if(s&&s.rpeAuto&&!inp.parentElement.querySelector('.rpeauto')){inp.title='Calculado con el RPE y la duración de las tareas de resistencia. Si escribes otro valor, se usa el tuyo.';inp.insertAdjacentHTML('afterend','<span class="small muted rpeauto" style="display:block;margin-top:2px">De las tareas</span>')}})}}
