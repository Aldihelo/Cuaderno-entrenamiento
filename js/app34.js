"use strict";
/* ============ ASCENDR · módulo 34 (v4.01): subir y bajar en todas las listas, apartados y bloques plegables
   recordados en este dispositivo, bloque complementario plegado de inicio ============ */

/* ---------- subir y bajar: cada ↑ tiene su ↓, ambos con el formato dorado ---------- */
const MV_DN={itUp:'itDn',dayUp:'dayDn',ldUp:'ldDn',clBlkUp:'clBlkDn',clExUp:'clExDn'};
const swapDn=(arr,i)=>{if(Array.isArray(arr)&&i>=0&&i<arr.length-1)[arr[i],arr[i+1]]=[arr[i+1],arr[i]]};
A.itDn=d=>{mut(()=>{const k=d.p.split('.');const i=+k.pop();swapDn(getP(P,k.join('.')),i)})};
A.dayDn=d=>{const {m,w}=curMicroWeek();mut(()=>swapDn(m.micro[w].days,+d.i))};
A.ldDn=d=>{const F=LDRAFT&&LDRAFT.fases;if(F){swapDn(F,+d.i);render()}};
A.clBlkDn=d=>clMut(d.id,c=>swapDn(c.bloques,+d.i));
A.clExDn=d=>clMut(d.id,c=>swapDn(c.bloques[+d.b].ejercicios,+d.i));
function mvButtons(C){
  C.querySelectorAll('button[data-a]').forEach(b=>{const a=b.dataset.a;const dn=MV_DN[a];
    if(/Up$|Dn$|Down$/.test(a))b.classList.add('mv');
    if(!dn)return;const nx=b.nextElementSibling;if(nx&&nx.dataset&&nx.dataset.a===dn)return;
    const c=b.cloneNode(true);c.dataset.a=dn;c.textContent='↓';c.setAttribute('aria-label',(b.getAttribute('aria-label')||'Subir').replace(/^Subir/,'Bajar'));
    b.insertAdjacentElement('afterend',c)})}

/* ---------- plegar apartados y bloques (estado guardado en este dispositivo) ---------- */
const FOLD_KEY='ascendr.plegados';let FOLD={};try{FOLD=JSON.parse(localStorage.getItem(FOLD_KEY)||'{}')||{}}catch(e){FOLD={}}
const foldSave=()=>{try{localStorage.setItem(FOLD_KEY,JSON.stringify(FOLD))}catch(e){}};
const foldBtn=(k,col)=>`<button type="button" class="btn sm ghost foldb" data-fold="${esc(k)}" aria-expanded="${!col}" title="${col?'Desplegar':'Plegar'}" aria-label="${col?'Desplegar':'Plegar'}">${col?'▸':'▾'}</button>`;
function blkPath(blk){const el=blk.querySelector('[data-p*=".blocks."],[data-b*=".blocks."]');if(!el)return '';const s=el.dataset.p||el.dataset.b||'';const m=s.match(/^(.*?\.blocks\.\d+)/);return m?m[1]:''}
function foldBlocks(C){
  C.querySelectorAll('.blk').forEach(blk=>{if(blk.closest('#compSec'))return;const path=blkPath(blk);if(!path)return;
    const title=blk.querySelector('.blktitle');if(!title)return;let hd=title;while(hd.parentElement&&hd.parentElement!==blk)hd=hd.parentElement;if(hd.parentElement!==blk)return;
    const key='b:'+(P?P.id:'')+':'+path;const b=getP(P,path)||{};const def=!!(b.compRef||blk.classList.contains('comp'));
    const col=FOLD[key]!=null?!!FOLD[key]:def;hd.classList.add('fold-hd');blk.classList.toggle('fold-col',col);
    title.insertAdjacentHTML('afterbegin',foldBtn(key,col))})}
function foldSections(C){
  C.querySelectorAll('.sec.card').forEach((sec,i)=>{const h=sec.querySelector('h2,h3');if(!h||sec.classList.contains('clgrp')||sec.classList.contains('colsec')||h.closest('.card')!==sec||h.closest('.blk')||h.closest('details'))return;let hd=h;while(hd.parentElement&&hd.parentElement!==sec)hd=hd.parentElement;if(hd.parentElement!==sec)return;
    if(sec.children.length<2)return;const key='s:'+TAB+':'+(sec.id||h.textContent.trim().slice(0,60));const col=TAB==='rendimiento'?FOLD[key]!==0:!!FOLD[key];/* 7.03: en Rendimiento, contraídas mientras no se abran */
    hd.classList.add('fold-hd');sec.classList.toggle('fold-col',col);h.insertAdjacentHTML('afterbegin',foldBtn(key,col))})}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-fold]');if(!b)return;e.preventDefault();e.stopPropagation();
  const k=b.dataset.fold;const box=b.closest('.blk,.sec.card');if(!box)return;const col=!box.classList.contains('fold-col');
  FOLD[k]=col?1:0;foldSave();box.classList.toggle('fold-col',col);b.textContent=col?'▸':'▾';b.setAttribute('aria-expanded',String(!col));b.title=col?'Desplegar':'Plegar';b.setAttribute('aria-label',b.title)},true);

{const _r=render;render=function(){_r();const C=$('#main');if(!C)return;mvButtons(C);foldBlocks(C);foldSections(C);const M=$('#modalRoot');if(M)mvButtons(M)}}

/* ---------- Rendimiento › Bienestar: por semana o por mes, con periodos anteriores y posteriores ---------- */
A.evbMode=d=>{P.ui.evbMode=d.v;touch('__meta');render()};
function bienEvoSection(){const mode=P.ui.evbMode==='mes'?'mes':'semana';const ref=pd(P.ui.evbDate||fd(today()))||today();
  const range=(r,m)=>m==='mes'?[fd(new Date(r.getFullYear(),r.getMonth(),1)),fd(new Date(r.getFullYear(),r.getMonth()+1,0))]:[fd(monday(r)),fd(addD(monday(r),6))];
  const [from,to]=range(ref,mode);const prevRef=mode==='mes'?new Date(ref.getFullYear(),ref.getMonth()-1,1):addD(ref,-7);const [pf,pt]=range(prevRef,mode);
  const all=(P.ci||[]).filter(r=>r.date);const L=all.filter(r=>r.date>=from&&r.date<=to).sort((a,b)=>a.date.localeCompare(b.date));
  const avg=a=>{const v=a.map(r=>ciScore(r)).filter(x=>x!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null};
  const m0=avg(L),m1=avg(all.filter(r=>r.date>=pf&&r.date<=pt));
  const seg=`<div class="seg">${[['semana','Semana'],['mes','Mes']].map(([k,l])=>`<button class="pend ${mode===k?'on':''}" data-a="evbMode" data-v="${k}">${l}</button>`).join('')}</div>`;
  const pts=L.map(r=>[+pd(r.date),ciScore(r)]).filter(x=>x[1]!=null);
  if(pts.length)AFTER.push(()=>{const el=$('#evbChart');if(el)lineChart(el,[{name:'Puntuación de bienestar',unit:'',color:'var(--gold)',pts}])});
  const rows=L.slice().reverse().map(r=>{const t=ciTL(r);return `<tr><td style="white-space:nowrap"><button class="btn sm ghost" style="color:var(--blue);padding:0 4px;min-height:0" data-a="calDay" data-v="${r.date}">${esc(fmtDY(r.date))}</button></td><td class="c">${tlBadge(t)}</td>${WFIELDS.map(([k])=>`<td class="n">${N(r[k])!=null?N(r[k]):'—'}</td>`).join('')}<td class="n">${N(r.hrv)!=null?N(r.hrv):'—'}</td><td class="small">${esc(r.note||r.nota||'')}</td></tr>`}).join('');
  return `<div class="sec card" id="evoBien"><div class="row sp"><h2>Bienestar</h2>${seg}</div>
   <div class="row" style="margin-top:10px">${periodNav('evb',ref,mode)}</div>
   <div class="grid" style="margin-top:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="tile"><b>${L.length}</b><span>registros en ${mode==='mes'?'el mes':'la semana'}</span></div>
    <div class="tile"><b>${m0!=null?r2(m0):'—'}</b><span>puntuación media</span></div><div class="tile"><b>${m0!=null&&m1!=null?(m0-m1>=0?'+':'')+r2(m0-m1):'—'}</b><span>frente ${mode==='mes'?'al mes':'a la semana'} anterior${m1!=null?` (${r2(m1)})`:''}</span></div></div>
   ${pts.length>1?'<div class="fig" style="min-height:220px;margin-top:10px"><svg id="evbChart"></svg></div>':''}
   ${L.length?`<div class="scroll"><table class="t" style="margin-top:10px"><thead><tr><th>Fecha</th><th class="c">Puntuación</th>${WFIELDS.map(([,l])=>`<th class="n">${l}</th>`).join('')}<th class="n">HRV</th><th>Nota</th></tr></thead><tbody>${rows}</tbody></table></div>`:`<div class="empty small" style="margin-top:10px">Sin registros de bienestar en este periodo.</div>`}
   <p class="small muted" style="margin:6px 0 0">Puntuación: la misma que al registrar el bienestar (sueño menos fatiga, estrés y dolor; con HRV si está activado). Color según lo habitual del deportista.</p></div>`}
{const _ev=V.evolucion;V.evolucion=()=>{const bien=P.ui.evoTab==='bienestar';if(bien)P.ui.evoTab='fuerza';let h;try{h=_ev()}finally{if(bien)P.ui.evoTab='bienestar'}
  const chip=`<button class="chip ${bien?'on':''}" data-a="evoTab" data-v="bienestar">Bienestar</button>`;
  const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;const ch=C.querySelector('.sec.chips');
  if(ch){if(bien)ch.querySelectorAll('.chip.on').forEach(x=>x.classList.remove('on'));ch.insertAdjacentHTML('beforeend',chip)}
  if(!bien)return tpl.innerHTML;
  const head=[...C.children].filter(x=>x.tagName==='H1'||x.matches('.sec.chips'));return head.map(x=>x.outerHTML).join('')+bienEvoSection()}}

/* ---------- carga, uniformidad y exigencia: el entrenador decide si las ve el deportista (P.cargaVisible) ---------- */
A.cargaVis=()=>mut(()=>{P.cargaVisible=!P.cargaVisible});
{const _hl=hideLoad;hideLoad=h=>P&&P.cargaVisible?h:_hl(h)}
{const _ls=loadSection;loadSection=function(){let h=_ls();
  if(athView())return h.replace('<span class="small muted">solo lo ves tú</span>','');
  const on=!!P.cargaVisible;
  return h.replace('<span class="small muted">solo lo ves tú</span>','<span class="small muted">'+(on?'también la ve el deportista':'solo lo ves tú')+'</span>')
   .replace('</h3>','</h3>').replace(/(<button type="button" class="foldh"[\s\S]*?<\/button>)/,`$1<div class="row" style="margin-top:6px"><button type="button" class="btn sm ${on?'pri':''}" data-a="cargaVis" aria-pressed="${on}">${on?'✓ Visible para el deportista':'Mostrar al deportista'}</button></div>`)}}
{const _vi=V.inicio;V.inicio=()=>{const h=_vi();if(P&&athView()&&P.cargaVisible&&!/class="sec card loadsec"/.test(h))return h+loadSection();return h}}
