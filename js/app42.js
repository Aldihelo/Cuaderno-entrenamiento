"use strict";
/* ============ ASCENDR · módulo 42 (v5.05) · móvil ============
   Solo en pantallas estrechas (MOB(): ≤ 640 px); en ordenador todo sigue igual.
   - B · registro compacto: la tabla de fuerza de Entrenamiento deja una columna con el ejercicio (pauta en dorado debajo
     del nombre y lo real estimado en gris) y solo las casillas que apunta el deportista (reps, seg., kg).
   - H · panel inferior: al pulsar un ejercicio se abre #exSheet (fuera de #main y antes que él en el DOM, para que commit()
     devuelva el foco a sus casillas) con casillas grandes y botones − / +, series, vídeo, ✎, quitar y ‹ Anterior / Siguiente ›.
   - El resto de ajustes de pantalla están en css/v5.css. */

const MOBQ=window.matchMedia('(max-width:640px)');
const MOB=()=>MOBQ.matches;
MOBQ.addEventListener('change',()=>{const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;if(ME)render()});

/* ---------- casillas de lo que se apunta (las mismas rutas que la tabla de escritorio) ---------- */
function rvField(it,ib,kk,q,E){const ds=kk!=null?((it.dsx||[])[kk]||{}):{};const path=kk==null?`${ib}.${RVK[q]}`:`${ib}.dsx.${kk}.${q}`;const val=kk==null?it[RVK[q]]:ds[q];
  const plan=q==='reps'?sv(it,kk,'reps',E):q==='seg'?(it.xv&&it.xv.seg):numLoad(sv(it,kk,'load',E));const ph=kk==null?plan:(plan??it[RVK[q]]);
  return {path,val,ph:ph==null||ph===''?'':fmtN(ph),set:kk!=null&&filled(val),lab:{reps:'Repeticiones',seg:'Segundos',load:'Carga (kg)'}[q]+(kk!=null?` de la serie ${kk+1}`:'')}}
const rvInput=(f,q,cls)=>`<input class="ti rc${f.set?' sxset':''}${cls?' '+cls:''}" inputmode="decimal" ${q==='reps'?'':'data-t="n"'} data-b="${f.path}" value="${esc(f.val??'')}" placeholder="${esc(f.ph)}" aria-label="${f.lab}">`;
/* pauta (dorado) y lo real (gris) de un ejercicio */
function pautaOf(it,bl,kk,date){const act=bl.cat==='activacion'||it.role==='act';if(act)return {g:[],r:[]};const E=E0(it);const vmp=intOf(it)==='vmp';
  const iv=vmp?sv(it,kk,'vmp',E):sv(it,kk,'rm',E);const pv=sv(it,kk,'pv',E);const c=ceOf(it,kk,E);const ds=kk!=null?((it.dsx||[])[kk]||{}):{};
  const realOf=q=>kk!=null&&filled(ds[q])?ds[q]:it[RVK[q]];const est=realEst(it,date,realOf('load'),realOf('reps'));const g=[],r=[];
  if(filled(iv))g.push({k:vmp?'VMP':'%RM',v:fmtN(iv)+(vmp?' m/s':' %')});if(filled(pv))g.push({k:'%PV',v:fmtN(pv)+' %'});if(c&&c.P!=null)g.push({k:'C.E.',v:ceBat(c.done,c.P,limbOf(it)),html:true,t:`${c.done!=null?fmtN(r1(Math.max(0,Math.min(c.P,c.done)))):'?'} de ${c.P}`});
  if(est){r.push(`≈ ${fmtN(r1(est.pct))} %RM`);if(est.P!=null&&est.d!=null)r.push(est.d>est.P?`${fmtN(r1(est.d))} hechas, más que las ${est.P} posibles con el RM actual: probablemente ha subido; conviene repetir el test`:`hecho ${fmtN(r1(est.d))} de ${est.P}`);if(est.pv)r.push(`PV ${est.pv}`)}
  else if(it.name&&numLoad(realOf('load'))>0&&exCatalog().main.includes(nk(it.name)))r.push('Sin RM: haz un test para ver el %RM y el carácter del esfuerzo')
  return {g,r}}
/* en la tabla la batería no es botón: pulsar en cualquier parte del ejercicio abre el panel (allí sí se puede pulsar) */
const batSpan=h=>String(h).replace(/^<button type="button" class="bat/,'<span class="bat').replace(/ data-a="batInfo"/,'').replace(/<\/button>$/,'</span>');
const pautaLine=p=>p.g.length?`<div class="mpau">${p.g.map(x=>`<span>${x.k==='%RM'||x.k==='VMP'?'':`<small>${esc(x.k==='%PV'?'PV':x.k)}</small> `}${x.html?batSpan(x.v):esc(x.v)}</span>`).join('<i>·</i>')}</div>`:'';
const realLine=p=>p.r.length?`<div class="mreal">${p.r.map(esc).join(' · ')}</div>`:'';

/* ---------- B · tabla compacta ---------- */
function regTableM(date,bb,bl){
  const items=(bl.items||[]).map((it,ii)=>({it,ib:`${bb}.items.${ii}`})).filter(x=>x.it);
  const act=bl.cat==='activacion';const hor=bl.org==='horizontal';const key=bl.id||bb;
  const nOf=it=>Math.max(1,N(it.dSer)||N(it.ser)||1);
  let nMax=1;items.forEach(({it})=>{nMax=Math.max(nMax,lastOn(it,nOf(it)))});
  let k=hor?null:selSer(bl);if(k!=null&&(k>=nMax||nMax<2)){if(P.ui.serSel)P.ui.serSel[bl.id]=null;k=null}
  const rvs=items.map(x=>rvOf(x.it,bl));const has=q=>items.length?rvs.some(r=>r.includes(q)):q!=='seg';
  const cols=['reps','seg','load'].filter(q=>has(q)&&!(q==='load'&&act));const ncol=2+cols.length;
  const head=`<thead><tr><th class="c"><span class="sr">Hecho</span>✓</th><th>Ejercicio</th>${cols.map(q=>`<th class="c">${{reps:'Reps',seg:'Seg.',load:'kg'}[q]}</th>`).join('')}</tr></thead>`;
  const row=(it,ib,kk,sub)=>{const E=E0(it);const rv=rvOf(it,bl);const p=pautaOf(it,bl,kk,date);const x=it.xv||{};
    const lado=xvOn(it,'lado')?'<span class="xl">x lado</span>':'';
    const vol=cols.map(q=>rv.includes(q)?`<td class="c">${rvInput(rvField(it,ib,kk,q,E),q)}</td>`:'<td></td>').join('');
    const open=`data-a="exPan" data-p="${ib}" data-k="${kk==null?'':kk}"`;
    if(sub)return `<tr class="hsub"><td></td><td class="mex" ${open}><b>S${kk+1}</b>${pautaLine(p)}${realLine(p)}</td>${vol}</tr>`;
    return `<tr class="mrow${it.done?'':' undone'}"><td class="c"><input type="checkbox" class="ck" data-b="${ib}.done" data-t="bool" ${it.done?'checked':''} aria-label="Hecho"></td>`+
      `<td class="mex" ${open} role="button" tabindex="0" aria-label="Abrir ${esc(it.name||'el ejercicio')}"><div class="mname"><b class="exname">${esc(it.name||'—')}</b>${filled(x.variante)?` <span class="small muted">· ${esc(x.variante)}</span>`:''}${x.contr?` <span class="xvc ctr">${esc(contrName(x.contr))}</span>`:''}${lado}<span class="mgo" aria-hidden="true">›</span></div>${pautaLine(p)}${realLine(p)}</td>${vol}</tr>`};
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
  return `${bar}<div class="scroll" style="margin-top:8px"><table class="t regt regm">${head}<tbody>${body||`<tr><td colspan="${ncol}" class="muted small" style="padding:10px">Sin ejercicios.</td></tr>`}</tbody></table></div>${after}<p class="small muted mhint">Pulsa un ejercicio para verlo entero y apuntar con botones grandes.</p>`}
{const _rt=regTable;regTable=function(date,bb,bl){return MOB()?regTableM(date,bb,bl):_rt(date,bb,bl)}}

/* ---------- H · panel inferior ---------- */
let EXP=null;
const EXRE=/^log\.(\d{4}-\d{2}-\d{2})\.sessions\.(\d+)\.blocks\.(\d+)\.items\.(\d+)$/;
const regBlk=bl=>bl&&!['resistencia','autoeval'].includes(bl.cat)&&!String(bl.cat||'').startsWith('__ae');
/* ejercicios de la sesión, en orden, para ‹ Anterior / Siguiente › */
function exList(date,si){const s=P&&P.log&&P.log[date]&&P.log[date].sessions[si];const L=[];if(!s)return L;
  (s.blocks||[]).forEach((bl,bi)=>{if(regBlk(bl))(bl.items||[]).forEach((it,ii)=>{if(it)L.push({bi,ii})})});return L}
function expCur(){if(!EXP||!P||TAB!=='entrenamiento'||!MOB())return null;const s=P.log&&P.log[EXP.date]&&P.log[EXP.date].sessions[EXP.si];const bl=s&&s.blocks&&s.blocks[EXP.bi];const it=bl&&bl.items&&bl.items[EXP.ii];
  if(!it||!regBlk(bl)||s.status==='skipped')return null;return {s,bl,it,bb:`log.${EXP.date}.sessions.${EXP.si}.blocks.${EXP.bi}`,ib:`log.${EXP.date}.sessions.${EXP.si}.blocks.${EXP.bi}.items.${EXP.ii}`}}
const STEP={reps:1,seg:5,load:2.5};
function sheetHtml(){const c=expCur();if(!c)return '';const {bl,it,ib}=c;const kk=EXP.k;const E=E0(it);const x=it.xv||{};const rv=rvOf(it,bl);const act=bl.cat==='activacion'||it.role==='act';
  const n=Math.max(1,N(it.dSer)||N(it.ser)||1);const ks=n>1?serIdx(it,n):[];const p=pautaOf(it,bl,kk,EXP.date);
  const L=exList(EXP.date,EXP.si);const pos=L.findIndex(z=>z.bi===EXP.bi&&z.ii===EXP.ii);
  const ser=ks.length?`<div class="xsser seg mini" role="group" aria-label="Serie"><button class="pend ${kk==null?'on':''}" data-a="exK" data-v="" aria-pressed="${kk==null}">Todas</button>${ks.map(i=>`<button class="pend ${kk===i?'on':''}" data-a="exK" data-v="${i}" aria-pressed="${kk===i}" aria-label="Serie ${i+1}">S${i+1}</button>`).join('')}</div>`:'';
  const gold=p.g.length?`<div class="xspau">${p.g.map(g=>`<div><span>${esc(g.k)}</span><b class="gv">${g.html?g.v:esc(g.v)}</b></div>`).join('')}</div>`:'';
  const plan=[];const sr=n>1?`${ks.length||n} series`:'';if(sr&&kk==null)plan.push(sr);const pr=sv(it,kk,'reps',E),pl=numLoad(sv(it,kk,'load',E));if(filled(pr))plan.push(`${fmtN(pr)} reps`);if(x.seg)plan.push(`${fmtN(x.seg)} s`);if(pl!=null&&!act)plan.push(`${fmtN(pl)} kg`);
  const fields=['reps','seg','load'].filter(q=>rv.includes(q)&&!(q==='load'&&act)).map(q=>{const f=rvField(it,ib,kk,q,E);
    return `<div class="xsf"><span class="xsl">${{reps:'Repeticiones',seg:'Segundos',load:'Carga (kg)'}[q]}${xvOn(it,'lado')&&q===(rv.includes('reps')?'reps':'seg')?' <small>x lado</small>':''}</span>
      <div class="xsst"><button type="button" class="btn" data-a="exStep" data-p="${f.path}" data-q="${q}" data-v="-1" aria-label="Menos">−</button>${rvInput(f,q,'xsi')}<button type="button" class="btn" data-a="exStep" data-p="${f.path}" data-q="${q}" data-v="1" aria-label="Más">+</button></div></div>`}).join('');
  const vid=xvOn(it,'video')?repoFind(it.name):null;const ed=isAdmin()||!ASATH;
  const name=NAMED[ib]?`<div class="row" style="gap:6px;margin-top:6px"><input class="ti w" list="exList" data-b="${ib}.name" value="${esc(it.name)}" aria-label="Ejercicio"><button type="button" class="btn sm" data-a="nameEd" data-p="${ib}">✓ Listo</button></div>`:'';
  return `<div class="xsback" data-a="exClose"></div><div class="xsheet" role="dialog" aria-modal="true" aria-label="${esc(it.name||'Ejercicio')}"><div class="xsgrip" aria-hidden="true"></div>
   <div class="xshead"><label class="xsck"><input type="checkbox" class="ck" data-b="${ib}.done" data-t="bool" ${it.done?'checked':''}> Hecho</label>
    <div class="xsname"><b>${esc(it.name||'—')}</b>${filled(x.variante)?` <span class="small muted">· ${esc(x.variante)}</span>`:''}${x.contr?` <span class="xvc ctr">${esc(contrName(x.contr))}</span>`:''}${ROLES[it.role]?`<div class="small muted">${esc(ROLES[it.role])}</div>`:''}</div>
    <button type="button" class="btn sm ghost" data-a="exClose" aria-label="Cerrar">✕</button></div>${name}
   ${ser}${gold}${realLine(p)}${plan.length?`<div class="small muted xsplan">Plan${kk!=null?` de la serie ${kk+1}`:''}: ${plan.map(esc).join(' · ')}</div>`:''}
   <div class="xsfs">${fields}</div>
   <div class="row xsx">${vid?`<button type="button" class="btn sm vidb ${VOPEN[ib]?'on':''}" data-a="vidTog" data-p="${ib}" aria-expanded="${!!VOPEN[ib]}">${VOPEN[ib]?'▾':'▶'} Vídeo</button>`:''}${ed?`<button type="button" class="btn sm ghost" data-a="nameEd" data-p="${ib}">✎ Cambiar ejercicio</button>`:''}<button type="button" class="btn sm ghost del" data-a="exDel">Quitar</button></div>
   ${vid&&VOPEN[ib]?vidPanel(vid):''}
   <div class="xsnav"><button type="button" class="btn" data-a="exNav" data-v="-1" ${pos<=0?'disabled':''}>‹ Anterior</button><span class="small muted">${pos+1} de ${L.length}</span><button type="button" class="btn ${pos>=L.length-1?'':'pri'}" data-a="exNav" data-v="1">${pos>=L.length-1?'Cerrar':'Siguiente ›'}</button></div></div>`}
function sheetUI(){let el=$('#exSheet');const h=sheetHtml();if(!h){if(el){el.remove();document.body.classList.remove('xsopen')}if(EXP&&!expCur())EXP=null;return}
  if(!el){el=document.createElement('div');el.id='exSheet';document.body.insertBefore(el,document.body.firstChild)}
  const a=document.activeElement;const keep=a&&el.contains(a)&&a.dataset&&a.dataset.b?a.dataset.b:null;const sc=el.querySelector('.xsheet')?.scrollTop||0;
  el.innerHTML=h;document.body.classList.add('xsopen');const sh=el.querySelector('.xsheet');if(sh)sh.scrollTop=sc;
  if(keep){const i=el.querySelector(`[data-b="${keep}"]`);if(i)i.focus({preventScroll:true})}}
{const _r=render;render=function(){_r();try{sheetUI()}catch(e){console.error(e)}}}
A.exPan=d=>{const m=String(d.p||'').match(EXRE);if(!m)return;EXP={date:m[1],si:+m[2],bi:+m[3],ii:+m[4],k:d.k===''||d.k==null?null:+d.k};sheetUI();
  const f=$('#exSheet .xsheet');if(f)f.focus?.()};
A.exClose=()=>{const a=document.activeElement;if(a&&a.closest&&a.closest('#exSheet'))a.blur();EXP=null;sheetUI()};
A.exK=d=>{if(!EXP)return;EXP.k=d.v===''?null:+d.v;sheetUI()};
A.exNav=d=>{if(!EXP)return;const a=document.activeElement;if(a&&a.closest&&a.closest('#exSheet')&&a.matches('input'))a.dispatchEvent(new Event('change',{bubbles:true}));
  setTimeout(()=>{if(!EXP)return;const L=exList(EXP.date,EXP.si);const i=L.findIndex(z=>z.bi===EXP.bi&&z.ii===EXP.ii)+(+d.v);if(i<0)return;if(i>=L.length){A.exClose();return}
    EXP.bi=L[i].bi;EXP.ii=L[i].ii;EXP.k=null;const sh=$('#exSheet .xsheet');if(sh)sh.scrollTop=0;sheetUI()},0)};
A.exStep=d=>{const el=document.querySelector(`#exSheet [data-b="${d.p}"]`);const cur=N(String(getP(P,d.p)??'').replace(',','.'));const ph=el?N(String(el.placeholder||'').replace(',','.')):null;
  const st=STEP[d.q]||1;const base=cur??ph??0;const v=Math.max(0,Math.round((base+(+d.v)*st)*100)/100);
  mut(()=>setP(P,d.p,d.q==='reps'?String(v):v))};
A.exDel=()=>{const c=expCur();if(!c)return;const ib=c.ib;const nm=c.it.name||'este ejercicio';
  confirmM('Quitar ejercicio',`Se quitará «${nm}» de esta sesión.`,()=>{EXP=null;sheetUI();A.itDel({p:ib})},'Quitar')};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&EXP&&!$('#modalRoot .modal')){A.exClose()}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('td.mex[data-a]')){e.preventDefault();A.exPan(e.target.dataset)}});

/* ---------- bienestar ya guardado: una línea (se abre al pulsar) ---------- */
const WOPEN={};
{const _w=wellness;wellness=function(date){const r=P.ci.find(x=>x.date===date);
  if(!MOB()||!r||(typeof HOLD!=='undefined'&&HOLD.ci.has(r.id)))return _w(date);
  if(WOPEN[date])return `<div class="row" style="justify-content:flex-end;margin-bottom:6px"><button type="button" class="btn sm ghost" data-a="wOpen" data-v="${esc(date)}" aria-expanded="true">▴ Plegar el bienestar</button></div>`+_w(date);
  const R=readiness(date);const t=ciTL(r);const col=R?R.col:(t.col==='var(--line)'?'var(--mut)':t.col);
  return `<div class="card wmin" style="border-color:${col}"><button type="button" class="wminb" data-a="wOpen" data-v="${esc(date)}" aria-expanded="false"><span class="wdot" style="background:${col}"></span>
    <span class="wtx"><span><b>Bienestar</b> ${tlBadge(t,true)} <b style="color:${col}">${esc(R?R.lab:t.txt)}</b></span>${R?`<span class="small muted">${esc(R.txt)}</span>`:''}</span><span class="mgo" aria-hidden="true">›</span></button></div>`}}
A.wOpen=d=>{WOPEN[d.v]=!WOPEN[d.v];render()};

/* ---------- pestañas: la activa, a la vista; marcas de pantalla para el CSS ---------- */
let TABSEEN='';
const LEADOFF=['entrenamiento','programacion','evolucion','valoraciones','rendimiento','inicio','general','deportistas','mio','clases','repositorio'];
{const _r=render;render=function(){_r();try{const b=document.body;b.classList.toggle('hl',!!(ME&&P&&LEADOFF.includes(TAB)));
  const t=$('#tabs');const on=t&&t.querySelector('a.on');const key=TAB+'|'+(P?P.id:'');if(on&&MOB()&&key!==TABSEEN){TABSEEN=key;t.scrollLeft=Math.max(0,on.offsetLeft-(t.clientWidth-on.offsetWidth)/2)}}catch(e){console.error(e)}}}

/* ---------- tablas en el móvil ----------
   - Inicio (resumen de todos) y Mis deportistas: cada fila es una tarjeta (.tcards; data-l = título de su columna).
     En Mis deportistas la cuenta es un icono (enlazada / sin enlazar), con el correo en el título.
   - Microciclo (Programación): cada ejercicio en dos o tres filas de casillas con su título (.tgrid).
   - El resto de tablas anchas dentro de .scroll: la primera columna queda fija al desplazar (solo CSS). */
const thTxt=th=>{const n=[...th.childNodes].find(x=>x.nodeType===3&&x.textContent.trim())||th;return (n.textContent||'').trim()};
const LINKSVG='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.2-1.2"/></svg>';
function mobTables(){const M=$('#main');if(!M||!MOB())return;
  if(TAB==='general'||TAB==='deportistas')M.querySelectorAll('table.t').forEach(t=>{const hs=[...t.querySelectorAll('thead tr:last-child th')].map(thTxt);if(hs[0]!=='Deportista')return;
    t.classList.add('tcards');const ci=TAB==='deportistas'?hs.indexOf('Cuenta'):-1;
    t.querySelectorAll('tbody tr').forEach(tr=>{const tds=[...tr.children];if(tds.length<2)return;tds.forEach((td,i)=>{if(i>0&&hs[i])td.dataset.l=hs[i].replace(/^(\S+)\s+\1\b/i,'$1');if(i===tds.length-1&&!hs[i])td.classList.add('tcact')});
      const c=ci>0&&tds[ci];if(c){const txt=c.textContent.replace(/\s+/g,' ').trim();const ok=/enlazada/.test(txt)&&!/sin enlazar/.test(txt);
        c.innerHTML=`<span class="acct${ok?' ok':''}" title="${esc(txt)}">${LINKSVG}<span>${ok?'Enlazada':'Sin cuenta'}</span></span>`;c.classList.add('tcacct');delete c.dataset.l}})});
  if(TAB==='programacion'||TAB==='mio')M.querySelectorAll('.blk table.t').forEach(t=>{const hs=[...t.querySelectorAll('thead tr:last-child th')].map(thTxt);if(!/^Tipo(logía)?$/.test(hs[0])||hs[1]!=='Ejercicio')return;
    t.classList.add('tgrid');t.querySelectorAll('tbody tr').forEach(tr=>{const tds=[...tr.children];if(tds.length<hs.length-1)return;
      tds.forEach((td,i)=>{if(hs[i])td.dataset.l=hs[i];td.classList.add(i===0?'g1':i===1?'g2':!hs[i]&&i===tds.length-1?'gact':['Intensidad','Notas','Carga'].includes(hs[i])?'g4':'g2c')})})})}
{const _r=render;render=function(){_r();try{mobTables()}catch(e){console.error(e)}}}
