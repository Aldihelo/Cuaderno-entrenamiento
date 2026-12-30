"use strict";
/* ============ ASCENDR · módulo 33 (v3.02) ============
   - Entrenamiento: tabla de fuerza sin «Planificado» ni «Series». Intensidad (%RM o VMP), %PV y C.E. en dorado y de solo
     lectura; el deportista apunta lo que el entrenador elige en cada ejercicio (it.rv: reps, seg, load). Con la carga y
     las repeticiones, si hay RM estimado, la app calcula el %RM, el C.E. y la pérdida de velocidad reales.
   - Contracción junto al nombre; «x lado» junto a las repeticiones (o los segundos).
   - Descansos en filas doradas: vertical, entre ejercicios y al final (entre series); horizontal, entre series dentro
     del despliegue y entre ejercicios. Horizontal: un botón «Series» dorado por bloque despliega todas las series.
   - Programación abre el microciclo actual; eliminar el bienestar del día; carga por semanas del mes o días de la semana;
     Valoraciones con interruptores y calculadora de ritmos de VAM; tipos de bloque de serie editables y eliminables. */

/* ---------- qué apunta el deportista ---------- */
const RV=[['reps','Repeticiones'],['seg','Segundos'],['load','Carga']];
const RVK={reps:'dReps',seg:'dSeg',load:'dLoad'};
function rvOf(it,blk){if(it&&Array.isArray(it.rv)&&it.rv.length)return it.rv;const cat=blk&&blk.cat;const bv=blkVars(cat);const act=cat==='activacion'||(it&&it.role==='act');const o=[];
  if(bv.includes('reps')||act)o.push('reps');if(bv.includes('tiempo')||(it&&it.xv&&filled(it.xv.seg)))o.push('seg');if(!act&&bv.includes('load'))o.push('load');return o.length?o:['reps']}
{const _xl=xvLine;xvLine=function(it,ib,ed){const h=_xl(it,ib,ed);if(!ed||!Array.isArray(it.rv)||!it.rv.length)return h;
  const chip=`<span class="xvc rvc" title="Lo que apunta el deportista">Apunta: ${it.rv.map(k=>({reps:'reps',seg:'seg.',load:'kg'})[k]).join(' · ')}</span>`;
  return h?h.replace(/<\/div>$/,chip+'</div>'):`<div class="xvline">${chip}</div>`}}
/* al registrar desde el plan: los segundos pautados se proponen */
{const _lb=logBlocks;logBlocks=function(pl){const bl=_lb(pl);(bl||[]).forEach(b=>(b.items||[]).forEach(it=>{if(it.xv&&filled(it.xv.seg)&&!filled(it.dSeg))it.dSeg=N(it.xv.seg)}));return bl}}

/* ---------- estimaciones con lo realizado (solo con RM estimado) ---------- */
function pvRaw(limb,P0,pv){const T=PVT[limb]||PVT.inf;const K=[4,6,8,10,12];const f=k=>pvAt(T[k],pv)/k;let fr;
  if(P0<=4)fr=f(4);else if(P0>=12)fr=f(12);else{const lo=K.filter(k=>k<=P0).at(-1),hi=K.find(k=>k>=P0);fr=lo===hi?f(lo):f(lo)+(f(hi)-f(lo))*(P0-lo)/(hi-lo)}return fr*P0}
function pvEstShort(limb,P0,d){if(P0==null||d==null)return '';if(d>=P0)return 'al fallo';const minPv=0;if(d<pvReps(limb,P0,0))return `< 1 rep`;
  for(let pv=0;pv<=70;pv+=0.5){if(pvRaw(limb,P0,pv)>=d-1e-9)return `≈ ${String(Math.max(pv,minPv)).replace('.',',')} %${pv<PVLOW?' (sin datos)':''}`}return '> 60 %'}
function realEst(it,date,load,reps){const RM=it&&it.name?rmAt(it.name,date):null;const l=numLoad(load);if(!RM||l==null||l<=0)return null;
  const pct=l/RM*100;const P0=repsPos(pct,it);const d=numLoad(reps);const limb=limbOf(it);
  return {pct,P:P0,d,pv:P0!=null&&d!=null?pvEstShort(limb,P0,Math.min(d,P0)):''}}

/* ---------- tabla del registro ---------- */
const HSOPEN={};A.hsTog=d=>{HSOPEN[d.id]=!HSOPEN[d.id];render()};
const fmtN=v=>String(v).replace('.',',');
function exCell(it,ib){const x=it.xv||{};
  if(NAMED[ib])return `<input class="ti w" list="exList" data-b="${ib}.name" value="${esc(it.name)}" aria-label="Ejercicio"> <button type="button" class="btn sm ghost" data-a="nameEd" data-p="${ib}">✓ Listo</button>`;
  const vid=xvOn(it,'video')?repoFind(it.name):null;const ch=[];
  if(xvOn(it,'amrap'))ch.push(`<span class="xvc">AMRAP${filled(x.amrap)?' '+esc(x.amrap)+' min':''}</span>`);
  if(xvOn(it,'emom'))ch.push(`<span class="xvc">EMOM${filled(x.emom)?' '+esc(x.emom)+' min':''}</span>`);
  return `<div class="exrow"><b class="exname">${esc(it.name||'—')}</b>${filled(x.variante)?` <span class="small muted">· ${esc(x.variante)}</span>`:''}${x.contr?`<span class="xvc ctr">${esc(contrName(x.contr))}</span>`:''}${isAdmin()||!ASATH?`<button type="button" class="btn sm ghost exed" data-a="nameEd" data-p="${ib}" title="Editar el ejercicio" aria-label="Editar el ejercicio">✎</button>`:''}</div>`+
    (ROLES[it.role]?`<div class="small muted">${esc(ROLES[it.role])}</div>`:'')+(ch.length?`<div class="xvline">${ch.join('')}</div>`:'')+
    (vid?`<button type="button" class="btn sm vidb ${VOPEN[ib]?'on':''}" data-a="vidTog" data-p="${ib}" aria-expanded="${!!VOPEN[ib]}">${VOPEN[ib]?'▾':'▶'} Visualizar</button>`:'')}
const restRow=(ncol,lab,v)=>filled(v)?`<tr class="rrow"><td colspan="${ncol}"><span class="rest"><span aria-hidden="true">⏱</span> Descanso ${lab} · ${esc(v)}</span></td></tr>`:'';
function regTable(date,bb,bl){
  const items=(bl.items||[]).map((it,ii)=>({it,ib:`${bb}.items.${ii}`})).filter(x=>x.it);
  const bv=blkVars(bl.cat);const act=bl.cat==='activacion';const hor=bl.org==='horizontal';const key=bl.id||bb;
  const nOf=it=>Math.max(1,N(it.dSer)||N(it.ser)||1);const noI=it=>act||it.role==='act';
  let nMax=1;items.forEach(({it})=>{nMax=Math.max(nMax,lastOn(it,nOf(it)))});
  let k=hor?null:selSer(bl);if(k!=null&&(k>=nMax||nMax<2)){if(P.ui.serSel)P.ui.serSel[bl.id]=null;k=null}
  const cInt=bv.includes('int')&&items.some(x=>!noI(x.it)),cCtl=bv.includes('ctl')&&items.some(x=>!noI(x.it));
  const rvs=items.map(x=>rvOf(x.it,bl));const has=q=>items.length?rvs.some(r=>r.includes(q)):q!=='seg';
  const cR=has('reps'),cS=has('seg'),cL=has('load')&&!act;
  const ints=new Set(items.filter(x=>!noI(x.it)).map(x=>intOf(x.it)));const iLab=ints.has('vmp')?(ints.size===1?'VMP':'%RM / VMP'):'%RM';
  const nI=(cInt?1:0)+(cCtl?2:0),nV=(cR?1:0)+(cS?1:0);const ncol=2+nI+nV+(cL?1:0)+1;
  const head=`<thead><tr class="grp"><th></th><th></th>${nI?`<th colspan="${nI}">Intensidad</th>`:''}${nV?`<th colspan="${nV}">Volumen</th>`:''}${cL?'<th>Carga</th>':''}<th></th></tr>
    <tr><th class="c">Hecho</th><th>Ejercicio</th>${cInt?`<th class="c">${iLab}</th>`:''}${cCtl?'<th class="c">%PV</th><th class="c" title="Carácter del esfuerzo: repeticiones hechas de las posibles">C.E.</th>':''}${cR?'<th class="c">Reps</th>':''}${cS?'<th class="c">Seg.</th>':''}${cL?'<th class="c">kg</th>':''}<th></th></tr></thead>`;
  const row=(it,ib,kk,sub)=>{const E=E0(it);const ni=noI(it);const rv=rvOf(it,bl);const ds=kk!=null?((it.dsx||[])[kk]||{}):{};
    const realOf=q=>kk!=null&&filled(ds[q])?ds[q]:it[RVK[q]];const est=ni?null:realEst(it,date,realOf('load'),realOf('reps'));
    const vmp=intOf(it)==='vmp';const iv=ni?null:(vmp?sv(it,kk,'vmp',E):sv(it,kk,'rm',E));const pv=ni?null:sv(it,kk,'pv',E);const c=ni?null:ceOf(it,kk,E);
    const gold=(txt,e)=>`<td class="c"><span class="gv">${txt||'—'}</span>${e?`<span class="est">${e}</span>`:''}</td>`;
    const intC=!cInt?'':ni?'<td class="c muted">—</td>':gold(filled(iv)?fmtN(iv)+(vmp?' m/s':' %'):'',est?`≈ ${fmtN(r1(est.pct))} %${vmp?'RM':''}`:'');
    const ctlC=!cCtl?'':ni?'<td class="c muted">—</td><td class="c muted">—</td>':gold(filled(pv)?fmtN(pv)+' %':'',est&&est.pv?est.pv:'')+
      `<td class="c">${c&&c.P!=null?`<span class="gv">${ceBat(c.done,c.P,limbOf(it))}</span>`:'<span class="gv">—</span>'}${est&&est.P!=null&&est.d!=null?(est.d>est.P?`<span class="est rmup" title="Con el RM actual eran posibles ${est.P}: probablemente tu RM ha subido. Conviene repetir el test.">${fmtN(r1(est.d))} hechas &gt; ${est.P} posibles · ¿RM desfasado?</span>`:`<span class="est">hecho ${fmtN(r1(est.d))} de ${est.P}</span>`):''}</td>`;
    const lado=xvOn(it,'lado')?'<span class="xl">x lado</span>':'';const ladoOn=rv.includes('reps')?'reps':'seg';
    const inp=q=>{if(!rv.includes(q))return '<td></td>';const path=kk==null?`${ib}.${RVK[q]}`:`${ib}.dsx.${kk}.${q}`;const val=kk==null?it[RVK[q]]:ds[q];
      const plan=q==='reps'?sv(it,kk,'reps',E):q==='seg'?(it.xv&&it.xv.seg):numLoad(sv(it,kk,'load',E));const ph=kk==null?plan:(plan??it[RVK[q]]);
      const lab={reps:'Repeticiones',seg:'Segundos',load:'Carga (kg)'}[q]+(kk!=null?` de la serie ${kk+1}`:'');
      return `<td class="c"><span class="inw"><input class="ti rc${kk!=null&&filled(val)?' sxset':''}" ${q==='reps'?'':'inputmode="decimal" data-t="n"'} data-b="${path}" value="${esc(val??'')}" placeholder="${esc(ph==null?'':fmtN(ph))}" aria-label="${lab}">${q===ladoOn?lado:''}</span></td>`};
    const vol=(cR?inp('reps'):'')+(cS?inp('seg'):'')+(cL?inp('load'):'');
    if(sub)return `<tr class="hsub"><td></td><td class="small"><b>S${kk+1}</b></td>${intC}${ctlC}${vol}<td></td></tr>`;
    return `<tr class="${it.done?'':'undone'}"><td class="c"><input type="checkbox" class="ck" data-b="${ib}.done" data-t="bool" ${it.done?'checked':''} aria-label="Hecho"></td><td>${exCell(it,ib)}</td>${intC}${ctlC}${vol}<td><button class="btn sm ghost" data-a="itDel" data-p="${ib}" aria-label="Quitar">✕</button></td></tr>`+
      (VOPEN[ib]&&xvOn(it,'video')&&repoFind(it.name)?`<tr class="vidrow"><td colspan="${ncol}">${vidPanel(repoFind(it.name))}</td></tr>`:'')};
  let body='',bar='',after='';
  if(!hor){const vis=items.filter(({it})=>k==null||onSer(it,k,nOf(it)));const out=items.filter(x=>!vis.includes(x)).map(({it})=>it.name||'(sin nombre)');
    vis.forEach(({it,ib},i)=>{body+=row(it,ib,k,false);if(i<vis.length-1)body+=restRow(ncol,'entre ejercicios',bl.rIn)});
    if(vis.length)body+=restRow(ncol,'entre series',bl.rOut);
    if(bl.id)bar=serBar(bl,nMax).replace(/<span class="small muted">(Lo que cambies|Solo la serie)[^<]*<\/span>/,'');if(k!=null&&out.length)after=`<div class="sxout"><span class="small muted">No están en la serie ${k+1}: ${out.map(esc).join(' · ')}</span></div>`}
  else{const open=!!HSOPEN[key];const multi=items.some(({it})=>nOf(it)>1);
    items.forEach(({it,ib},i)=>{body+=row(it,ib,null,false);
      if(open&&nOf(it)>1){const ks=serIdx(it,nOf(it));ks.forEach((kk,j)=>{body+=row(it,ib,kk,true);if(j<ks.length-1)body+=restRow(ncol,'entre series',bl.rIn)})}
      if(i<items.length-1)body+=restRow(ncol,'entre ejercicios',bl.rOut)});
    if(multi)bar=`<div class="hsbar"><button type="button" class="btn sm hsb ${open?'on':''}" data-a="hsTog" data-id="${esc(key)}" aria-expanded="${open}">${open?'▾':'▸'} Series</button></div>`}
  return `${bar}<div class="scroll" style="margin-top:8px"><table class="t regt">${head}<tbody>${body||`<tr><td colspan="${ncol}" class="muted small" style="padding:10px">Sin ejercicios.</td></tr>`}</tbody></table></div>${after}`}
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);if(s.status==='skipped'||!(s.blocks||[]).length)return h;
  const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;if(!C.querySelector('.daybody'))return h;const b=`log.${date}.sessions.${si}`;let ch=false;
  (s.blocks||[]).forEach((bl,bi)=>{if(!bl||bl.cat==='resistencia'||bl.cat==='autoeval')return;const bb=`${b}.blocks.${bi}`;
    const anchor=C.querySelector(`[data-a="itAddLog"][data-p="${bb}"]`);const blk=anchor&&anchor.closest('.blk');if(!blk)return;
    [...blk.children].forEach(x=>{if(x.matches('.scroll,.sersel,.sxout,.hsbar'))x.remove()});
    anchor.insertAdjacentHTML('beforebegin',regTable(date,bb,bl));ch=true});
  return ch?tpl.innerHTML:h}}

/* ---------- Programación: se abre en el microciclo actual ---------- */
let PROGK='';
{const _r=render;render=function(){if(P&&TAB==='programacion'){if(PROGK!==P.id){PROGK=P.id;const m=typeof curMeso==='function'?curMeso():null;if(m){P.ui.meso=m.id;P.ui.mesoClosed=false;P.ui.week=null;P.ui.progTab='micro';P.ui.progView='meso'}}}else PROGK='';
  _r();hideTypeOpts()}}

/* ---------- bienestar: eliminar el del día ---------- */
{const _w=wellness;wellness=function(date){const h=_w(date);const r=P.ci.find(x=>x.date===date);if(!r)return h;
  const btn=`<button type="button" class="btn sm ghost del" data-a="ciDelDay" data-v="${esc(date)}">Eliminar bienestar</button>`;const k=h.lastIndexOf('</div>');return k<0?h+btn:h.slice(0,k)+`<div class="row" style="justify-content:flex-end;margin-top:8px">${btn}</div>`+h.slice(k)}}
A.ciDelDay=d=>{const r=P.ci.find(x=>x.date===d.v);if(!r)return;
  confirmM('Eliminar bienestar',`Se eliminará el registro de bienestar del ${fmtD(d.v)}. Para registrar una sesión de ese día se volverá a pedir.`,()=>{mut(()=>{P.ci=P.ci.filter(x=>x!==r)});setTimeout(()=>A.holdSave({v:'ci'}),60)},'Eliminar')};

/* ---------- carga, uniformidad y exigencia: semanas del mes o días de la semana ---------- */
let LDMODE='mes',LDREF=null;
A.ldMode=d=>{LDMODE=d.v;render()};
A.ldNav=d=>{const ref=LDREF||today();if(d.v==='0')LDREF=null;else LDREF=LDMODE==='mes'?new Date(ref.getFullYear(),ref.getMonth()+(+d.v),1):addD(ref,7*(+d.v));render()};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DSEM=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const trendOf=tr=>{if(tr.length<2)return [];const n=tr.length,mx=tr.reduce((a,p)=>a+p[0],0)/n,my=tr.reduce((a,p)=>a+p[1],0)/n;const b=tr.reduce((a,p)=>a+(p[0]-mx)*(p[1]-my),0)/(tr.reduce((a,p)=>a+(p[0]-mx)**2,0)||1);return tr.map(p=>[p[0],my+b*(p[0]-mx)])};
loadSection=function(){const ref=LDREF||today();const open=LDOPEN.v;let inner='';
  if(open&&LDMODE==='mes'){const m0=new Date(ref.getFullYear(),ref.getMonth(),1),m1=new Date(ref.getFullYear(),ref.getMonth()+1,0);const W=[];for(let mon=monday(m0);mon<=m1;mon=addD(mon,7))W.push(wkMetrics(mon));
    const rows=W.map(w=>{const al=exiAlert(P,w.mon);return `<tr><td style="white-space:nowrap">${esc(fmtD(fd(w.mon)))} – ${esc(fmtD(fd(addD(w.mon,6))))}</td><td class="n">${w.tot?Math.round(w.tot):'—'}</td><td class="n" style="${al&&al.mono?'color:var(--bad);font-weight:700':''}">${w.mono==null?'—':r2(w.mono)}</td><td class="n" style="${al&&al.ten?'color:var(--bad);font-weight:700':''}">${w.ten==null?'—':Math.round(w.ten)}</td><td class="n">${w.days||'—'}</td></tr>`}).join('');
    AFTER.push(()=>{const el=$('#ldChart');if(!el)return;const tr=W.filter(w=>w.tot).map(w=>[+w.mon,w.tot]);lineChart(el,[{name:'Carga de la semana',unit:' puntos',color:'var(--gold)',pts:tr},{name:'Tendencia',unit:' puntos',color:'var(--blue)',dash:true,pts:trendOf(tr)}])});
    inner=`<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Semana</th><th class="n">Carga de la semana ${infoBtn('srpe')}</th><th class="n">Uniformidad ${infoBtn('mono')}</th><th class="n">Exigencia ${infoBtn('ten')}</th><th class="n">Días con carga</th></tr></thead><tbody>${rows}</tbody></table></div>`}
  else if(open){const mon=monday(ref);const w=wkMetrics(mon);const al=exiAlert(P,mon);const L=weekLoads(mon);
    const rows=L.map((v,i)=>{const dt=fd(addD(mon,i));const ss=(P.log?.[dt]?.sessions||[]).filter(s=>s.status!=='skipped');return `<tr><td style="white-space:nowrap">${DSEM[i]} ${esc(fmtD(dt))}</td><td class="n">${v?Math.round(v):'—'}</td><td>${ss.length?ss.map(s=>esc(s.name||'Sesión')).join(' · '):'<span class="muted">—</span>'}</td></tr>`}).join('');
    AFTER.push(()=>{const el=$('#ldChart');if(el)barChart(el,L.map((v,i)=>({v:v||0,label:DSEM[i],top:v?String(Math.round(v)):'',title:`${DSEM[i]}: ${Math.round(v||0)} puntos`})))});
    inner=`<div class="row" style="gap:18px;margin-top:8px;flex-wrap:wrap"><span><span class="small muted">Carga de la semana ${infoBtn('srpe')}</span> <b>${w.tot?Math.round(w.tot)+' puntos':'—'}</b></span><span style="${al&&al.mono?'color:var(--bad)':''}"><span class="small muted">Uniformidad ${infoBtn('mono')}</span> <b>${w.mono==null?'—':r2(w.mono)}</b></span><span style="${al&&al.ten?'color:var(--bad)':''}"><span class="small muted">Exigencia ${infoBtn('ten')}</span> <b>${w.ten==null?'—':Math.round(w.ten)}</b></span></div>
     <div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Día</th><th class="n">Carga del día</th><th>Sesiones</th></tr></thead><tbody>${rows}</tbody></table></div>`}
  const per=LDMODE==='mes'?`${MESES[ref.getMonth()]} de ${ref.getFullYear()}`:`semana del ${fmtD(fd(monday(ref)))}`;
  return `<div class="sec card loadsec"><button type="button" class="foldh" data-a="ldTog" aria-expanded="${open}"><span>${open?'▾':'▸'}</span><h3>Carga, uniformidad y exigencia</h3><span class="small muted">solo lo ves tú</span></button>
   ${open?`<div class="row sp" style="margin-top:8px;flex-wrap:wrap;gap:8px"><div class="seg mini" role="group" aria-label="Vista"><button class="pend ${LDMODE==='mes'?'on':''}" data-a="ldMode" data-v="mes" aria-pressed="${LDMODE==='mes'}">Mes</button><button class="pend ${LDMODE==='semana'?'on':''}" data-a="ldMode" data-v="semana" aria-pressed="${LDMODE==='semana'}">Semana</button></div>
     <span class="row"><button class="btn sm" data-a="ldNav" data-v="-1" aria-label="Anterior">‹</button><span class="small" style="min-width:11em;text-align:center">${esc(per)}</span><button class="btn sm" data-a="ldNav" data-v="0">Hoy</button><button class="btn sm" data-a="ldNav" data-v="1" aria-label="Siguiente">›</button></span></div>
   ${inner}${P.ui.resInfo&&INFO[P.ui.resInfo]?`<p class="small muted" style="margin:6px 0 0">${esc(INFO[P.ui.resInfo])}</p>`:''}
   <div class="fig" style="min-height:200px;margin-top:8px"><svg id="ldChart"></svg></div>
   <p class="small muted" style="margin:6px 0 0">${LDMODE==='mes'?'Las semanas del mes, con la línea de tendencia de la carga.':'Los días de la semana.'} En rojo: uniformidad por encima de 2, o exigencia por encima de la media + 1 desviación típica de sus 4 semanas anteriores (con al menos 3 semanas registradas).</p>`:''}</div>`};
{const _ng=A.notifGo;A.notifGo=d=>{const k=String(d.k||'');const m=k.match(/^(uni|exi):[^:]+:(\d{4}-\d\d-\d\d)$/);if(m){LDMODE='semana';LDREF=pd(m[2])}return _ng(d)}}

/* ---------- Valoraciones: interruptores y calculadora de ritmos de VAM ---------- */
const VALTABS=[['vam','VAM'],['vbt','VBT'],['umb','FC y umbrales']];
let VALSWOPEN=false;A.valSwOpen=()=>{VALSWOPEN=!VALSWOPEN;render()};
A.valSw=d=>{P.ui.valOff=P.ui.valOff||{};if(P.ui.valOff[d.k])delete P.ui.valOff[d.k];else P.ui.valOff[d.k]=true;touch('__meta');render()};
function vamCalc(k){const pc=P.ui.vamPct!=null&&P.ui.vamPct!==''?String(P.ui.vamPct):'100',mt=P.ui.vamM!=null?String(P.ui.vamM):'400';
  const okP=/^\d+$/.test(pc)&&+pc>=1&&+pc<=200,okM=/^\d+$/.test(mt)&&+mt>=0&&+mt<=1000;const v=okP?k*(+pc)/100:null;
  const res=okP&&okM?`<div class="row" style="gap:22px;margin-top:10px;align-items:baseline;flex-wrap:wrap"><div><div class="vam-big">${r1(v)}</div><div class="muted small">km/h</div></div><div><div class="vam-big">${mmss(60/v)}</div><div class="muted small">min/km</div></div><div><div class="vam-big">${+mt?mmss(60/v*(+mt)/1000):'0:00'}</div><div class="muted small">para ${esc(mt)} m</div></div></div>`:'';
  return `<div class="sec card vamcalc"><h2>Calculadora de ritmos</h2><p class="small muted" style="margin:4px 0 0">Con la VAM de la prueba seleccionada (${r1(k)} km/h).</p>
   <div class="row" style="margin-top:8px;align-items:end"><label class="f">% VAM<input class="inp rc" style="width:6em" inputmode="numeric" data-u="vamPct" value="${esc(pc)}" aria-label="Porcentaje de la VAM"></label><label class="f">Metros (0–1000)<input class="inp rc" style="width:7em" inputmode="numeric" data-u="vamM" value="${esc(mt)}" aria-label="Metros"></label></div>
   ${!okP?'<p class="small" style="margin:6px 0 0;color:var(--bad)">El % de VAM tiene que ser un número entero entre 1 y 200.</p>':''}${!okM?'<p class="small" style="margin:6px 0 0;color:var(--bad)">Los metros tienen que ser un número entero entre 0 y 1000.</p>':''}${res}</div>`}
{const _vv=V.valoraciones;V.valoraciones=()=>{const off=P.ui.valOff||{};let cur=P.ui.valTab||'vam';
  if(off['t:'+cur]){const f=VALTABS.find(([k])=>!off['t:'+k]);if(f){P.ui.valTab=f[0];cur=f[0]}}
  const h=_vv();const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  if(cur==='vam'){const hd=[...C.querySelectorAll('h2')].find(x=>/Ritmos por/.test(x.textContent));const sec=hd&&(hd.closest('.sec')||hd.parentElement);
    const sel=P.vam.find(x=>x.id===P.ui.vamSel)||[...P.vam].sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];const k=N(sel&&sel.kmh);
    if(sec&&k){const w=document.createElement('template');w.innerHTML=vamCalc(k);sec.replaceWith(w.content)}else if(sec)sec.remove()}
  const chips=C.querySelector('.sec.chips');if(chips)chips.querySelectorAll('[data-a="valTab"]').forEach(c=>{if(off['t:'+c.dataset.v])c.remove()});
  const allOff=VALTABS.every(([k])=>off['t:'+k]);
  const conts=[];C.querySelectorAll('h2,h3').forEach(hh=>{const c=hh.closest('.card')||hh.closest('.sec');if(!c||c.classList.contains('chips')||conts.some(x=>x.c===c))return;const t=hh.textContent.replace(/\s+/g,' ').trim();if(t)conts.push({c,t})});
  const sw=(k,l,sub)=>`<div class="vsw"><button type="button" class="tg ${off[k]?'':'on'}" role="switch" aria-checked="${!off[k]}" data-a="valSw" data-k="${esc(k)}" aria-label="${esc(l)}: ${off[k]?'oculto':'visible'}"><i></i></button><span style="flex:1"><b>${esc(l)}</b>${sub?`<span class="small muted"> · ${esc(sub)}</span>`:''}</span></div>`;
  const panel=`<div class="sec card valsw"><button type="button" class="foldh" data-a="valSwOpen" aria-expanded="${VALSWOPEN}"><span>${VALSWOPEN?'▾':'▸'}</span><h3>Mostrar u ocultar apartados</h3>${Object.keys(off).length?`<span class="small muted">${Object.keys(off).length} oculto${Object.keys(off).length>1?'s':''}</span>`:''}</button>
    ${VALSWOPEN?`<div style="margin-top:6px"><b class="small">Pestañas</b>${VALTABS.map(([k,l])=>sw('t:'+k,l)).join('')}${!allOff&&conts.length?`<b class="small" style="display:block;margin-top:8px">Apartados de ${esc((VALTABS.find(x=>x[0]===cur)||[])[1]||'')}</b>${conts.map(({t})=>sw('s:'+cur+':'+t,t)).join('')}`:''}</div>`:''}</div>`;
  conts.forEach(({c,t})=>{if(off['s:'+cur+':'+t])c.remove()});
  if(allOff){let n=chips?chips.nextSibling:null;while(n){const nx=n.nextSibling;n.remove();n=nx}C.appendChild(document.createRange().createContextualFragment('<p class="muted sec">Todos los apartados están ocultos. Actívalos en «Mostrar u ocultar apartados».</p>'))}
  const pw=document.createElement('template');pw.innerHTML=panel;if(chips)chips.after(pw.content);else C.prepend(pw.content);
  return tpl.innerHTML}}

/* ---------- tipos de bloque: también los de serie (variables y eliminar) ---------- */
const TB_VARBASE=['fuerza','activacion','flexibilidad'];
const tbHid=k=>!!(TB.find(t=>t.id===k)||{}).oculto;
{const _ta=tbApply;tbApply=function(){_ta();TB_VARBASE.forEach(k=>{const t=TB.find(x=>x.id===k);if(t&&Array.isArray(t.variables)&&t.variables.length)TBV[k]=t.variables;else delete TBV[k]})}}
const ROLHID=()=>new Set(ROLES_FIX.filter(k=>baseHid('rol',k)));
function hideTypeOpts(){const cats=new Set([...Object.keys(TB_BUILTIN),...TB.map(t=>t.id)].filter(tbHid)),rol=ROLHID();if(!cats.size&&!rol.size)return;
  document.querySelectorAll('select[data-b$=".cat"] option').forEach(o=>{if(cats.has(o.value)&&!o.selected)o.remove()});
  document.querySelectorAll('select[data-b$=".role"] option').forEach(o=>{if(rol.has(o.value)&&!o.selected)o.remove()})}
A.tbOpen=()=>{if(!isSuper())return;const all=[...Object.keys(TB_BUILTIN).map(k=>{const t=TB.find(x=>x.id===k)||{};return {id:k,nombre:CATS[k]||TB_NAMES[k],color:colorHex(k),variables:Array.isArray(t.variables)&&t.variables.length?t.variables:blkVars(k),builtin:true,vars:TB_VARBASE.includes(k),oculto:!!t.oculto}}),
    ...tbCustom().map(t=>({...t,builtin:false,vars:true}))];
  const vbox=t=>t.vars?`<div class="tbvars">${TB_VARS.map(([k,l])=>`<label class="row" style="gap:4px"><input type="checkbox" class="ck" value="${k}" ${(t.variables||[]).includes(k)?'checked':''}> <span class="small">${l}</span></label>`).join('')}</div>`:'';
  const row=t=>`<div class="tbrow${t.oculto?' tbhid':''}" data-id="${esc(t.id)}" data-oc="${t.oculto?1:0}"><input type="color" class="tbcol" value="${esc(t.color)}" aria-label="Color de ${esc(t.nombre)}"><input class="inp tbname" value="${esc(t.nombre)}" aria-label="Nombre del tipo">
    <span class="small muted tbst">${t.oculto?'eliminado':''}</span><button type="button" class="btn sm ghost" data-tbdel="${esc(t.id)}" aria-label="${t.oculto?'Recuperar':'Eliminar'} tipo">${t.oculto?'Recuperar':'✕'}</button>${vbox(t)}</div>`;
  modal('Tipos de bloque',`<p class="small muted" style="margin:0">Todos se pueden renombrar, cambiar de color y eliminar. En los que se pautan por ejercicios eliges qué variables se ven. Un bloque de un tipo eliminado conserva su nombre, pero el tipo deja de ofrecerse.</p>
   <div id="tbList" style="display:grid;gap:8px">${all.map(row).join('')}</div>
   <div class="tbrow tbnew"><input type="color" class="tbcol" value="#5fd4d6" aria-label="Color del nuevo tipo"><input class="inp tbname" placeholder="Nuevo tipo (p. ej. Pliometría)" aria-label="Nombre del nuevo tipo">
    <div class="tbvars">${TB_VARS.map(([k,l])=>`<label class="row" style="gap:4px"><input type="checkbox" class="ck" value="${k}" ${['ser','reps'].includes(k)?'checked':''}> <span class="small">${l}</span></label>`).join('')}</div></div>
   <p class="small" id="tbErr" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Guardar',pri:true,f:box=>{tbSave2(box);return false}}]);
  const box=$('#modalRoot .box');box.addEventListener('click',e=>{const b=e.target.closest('[data-tbdel]');if(!b)return;const r=b.closest('.tbrow');const id=b.dataset.tbdel;
    if(TB_BUILTIN[id]){const oc=r.dataset.oc==='1';r.dataset.oc=oc?'0':'1';r.classList.toggle('tbhid',!oc);b.textContent=oc?'✕':'Recuperar';r.querySelector('.tbst').textContent=oc?'':'eliminado';return}
    const used=usesCat(id);if(used&&!confirm(`Hay ${used} bloque${used>1?'s':''} de este tipo. Se mostrarán como «Bloque» sin tipo. ¿Eliminarlo?`))return;r.classList.add('tbgone');r.hidden=true})};
async function tbSave2(box){const err=box.querySelector('#tbErr');const up=[],del=[];
  box.querySelectorAll('#tbList .tbrow').forEach((r,i)=>{const id=r.dataset.id;if(r.classList.contains('tbgone')){del.push(id);return}const nombre=(r.querySelector('.tbname').value.trim()||CATS[id]||id).slice(0,60);const color=r.querySelector('.tbcol').value;
    const vb=r.querySelector('.tbvars');const vars=vb?[...vb.querySelectorAll('input:checked')].map(x=>x.value):[];
    if(vb&&!vars.length){err.textContent=`Elige al menos una variable para «${nombre}».`;throw 0}
    up.push({id,nombre,color,variables:vars,orden:i,oculto:r.dataset.oc==='1'})});
  const nw=box.querySelector('.tbnew');const nn=nw.querySelector('.tbname').value.trim();
  if(nn){const vars=[...nw.querySelectorAll('.tbvars input:checked')].map(x=>x.value);if(!vars.length){err.textContent='Elige al menos una variable para el nuevo tipo.';return}
    let id='tb-'+slug(nn);while(CATS[id]||up.some(x=>x.id===id))id+='-'+Math.random().toString(36).slice(2,4);up.push({id,nombre:nn.slice(0,60),color:nw.querySelector('.tbcol').value,variables:vars,orden:100+up.length,oculto:false})}
  try{if(up.length){const {error}=await sb.from('tipos_bloque').upsert(up);if(error)throw error}if(del.length){const {error}=await sb.from('tipos_bloque').delete().in('id',del);if(error)throw error}}
  catch(e){err.textContent='No se pudo guardar: '+(e.message||e);return}
  del.forEach(id=>{delete CATS[id];delete CATCOL[id];delete TBV[id]});$('#modalRoot').innerHTML='';await tbLoad();render();toast('Tipos de bloque guardados')}
{const _f=tbSave2;tbSave2=async box=>{try{await _f(box)}catch(e){if(e!==0)throw e}}}
