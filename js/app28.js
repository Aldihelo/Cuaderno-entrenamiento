"use strict";
/* ============ ASCENDR · módulo 28 ============
   - Batería de alta: fase especial de la lesión (f.altaBat) con criterios; barra de progreso tipo «experiencia» que
     se llena con los criterios cumplidos (graduales en proporción a su meta). Al 100 %: «Listo para el alta».
   - Conexiones: resultado de un test → su sesión; objetivo vinculado a un test → su gráfica en Evolución;
     «FC y recuperación» de una sesión → comparación con las sesiones iguales.
   - Registros manuales: cada valor se puede editar en la tabla.
   - Informe del deportista (vista de impresión / PDF) con el periodo y los apartados elegidos. */

/* ---------- batería de alta ---------- */
const ALTA_DEF=[['LSI de fuerza ≥ 90 %','grad',90,'%'],['LSI de salto ≥ 90 %','grad',90,'%'],['Sin dolor (EVA ≤ 2) en las últimas 2 semanas','dico'],['Sin derrame ni inflamación','dico'],
  ['Confianza para volver (0–10) ≥ 8','grad',8,'/10'],['Carga de entrenamiento ≥ 80 % de la habitual','grad',80,'%']];
const altaPh=l=>(l.fases||[]).find(f=>f.altaBat);
function altaPct(f){const O=f.objetivos||[];if(!O.length)return {pct:0,n:0,tot:0};const v=O.map(o=>objPct(o));return {pct:v.reduce((a,b)=>a+b,0)/O.length,n:O.filter(o=>objOk(o)).length,tot:O.length,v}}
function altaBar(l){const f=altaPh(l);if(!f)return '';const A=altaPct(f);const lvl=A.pct>=100?'Listo para el alta':A.pct>=80?'Casi listo':A.pct>=50?'A mitad de camino':'Empezando';
  const col=A.pct>=100?'var(--ok)':A.pct>=80?'var(--gold)':A.pct>=50?'var(--warn)':'var(--bad)';
  return `<div class="xp" role="group" aria-label="Batería de alta"><div class="row sp"><b>🏁 Batería de alta</b><span class="small"><b style="color:${col}">${Math.round(A.pct)} %</b> · ${A.n}/${A.tot} criterios · ${lvl}</span></div>
   <div class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(A.pct)}" aria-label="Progreso de la batería de alta">${(A.v||[]).map(p=>`<span class="xpseg"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></span>`).join('')}</div></div>`}
A.altaAdd=d=>{const l=(P.les||[])[+d.i];if(!l||altaPh(l))return;mut(()=>{l.fases=l.fases||[];l.fases.push({id:uid(),nombre:'Batería de alta',altaBat:true,activa:false,cerrada:false,objetivos:ALTA_DEF.map(([t,tipo,meta,u])=>({id:uid(),texto:t,tipo,meta:meta??null,unidad:u||'',ok:false,valor:null})),tests:[]})})};
{const _lc=lesCard;lesCard=function(l,li,ro){const h=_lc(l,li,ro);const tpl=document.createElement('template');tpl.innerHTML=h;const root=tpl.content.firstElementChild;if(!root)return h;
  const bar=altaBar(l);const hd=root.querySelector(':scope > .row.sp');if(bar&&hd)hd.insertAdjacentHTML('afterend',bar);
  if(!ro&&!l.alta&&!altaPh(l)){const add=root.querySelector('button[data-a="lesPhAdd"]');if(add)add.insertAdjacentHTML('afterend',` <button class="btn sm" style="margin-top:10px" data-a="altaAdd" data-i="${li}">+ Batería de alta</button>`)}
  root.querySelectorAll('span.muted').forEach(s=>{const m=s.textContent.match(/^del test (.+)$/);if(!m)return;const t=(typeof TESTS!=='undefined'?TESTS:[]).find(x=>x.nombre===m[1]);if(!t)return;
    s.outerHTML=`<button class="btn sm ghost lnk" data-a="goTest" data-k="${esc(t.id)}" title="Ver la evolución de este test">del test ${esc(t.nombre)} 📈</button>`});
  return tpl.innerHTML}}

/* ---------- conexiones ---------- */
A.goTest=d=>{P.ui.testSel=d.k;P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:testsEvo']=true;touch('__meta');go('evolucion');setTimeout(()=>{const e=$('#testsEvo');if(e)e.scrollIntoView({block:'start'})},300)};
{const _ev=V.evolucion;V.evolucion=()=>{const h=_ev();if(h.indexOf('id="testsEvo"')<0)return h;const tpl=document.createElement('template');tpl.innerHTML=h;
  const map={};testResults().forEach(x=>{map[fmtDY(x.date)+'|'+x.t.nombre]=x.date});
  tpl.content.querySelectorAll('#testsEvo tbody tr').forEach(tr=>{const c=tr.children;if(c.length<2)return;const k=c[0].textContent.trim()+'|'+c[1].textContent.trim();const d=map[k];if(!d)return;
    c[0].innerHTML=`<button class="btn sm ghost lnk" data-a="calDay" data-v="${d}" title="Ir a la sesión de ese día">${esc(fmtDY(d))}</button>`});
  return tpl.innerHTML}}
{const _rb=recBox;recBox=function(e,date){const h=_rb(e,date);if(h.indexOf('<details class="rec"')<0)return h;let k=null;try{k=recKey(e).k}catch(_){}
  if(!k||!recGroups().some(g=>g.k===k))return h;const i=h.lastIndexOf('</details>');
  return h.slice(0,i)+`<div style="margin-top:6px"><button class="btn sm" data-a="recCmp" data-k="${esc(k)}">📈 Comparar con sesiones iguales</button></div>`+h.slice(i)}}
A.recCmp=d=>{P.ui.recGrp=d.k;P.ui.evoTab='resistencia';P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:recEvo']=true;touch('__meta');go('evolucion');setTimeout(()=>{const e=$('#recEvo');if(e)e.scrollIntoView({block:'start'})},300)};

/* ---------- registros manuales: editar un valor ---------- */
{const _mc=manRegCard;manRegCard=function(r,ri){const h=_mc(r,ri);if(!(typeof canEdit==='function'&&canEdit()))return h;const tpl=document.createElement('template');tpl.innerHTML=h;
  const tb=tpl.content.querySelector('details table tbody');if(!tb)return h;const byDate={};regEntries(r,null).forEach(({e,i})=>{const k=e.date||'';(byDate[k]=byDate[k]||[]).push({e,i})});
  const dates=Object.keys(byDate).sort((a,b)=>b.localeCompare(a));
  [...tb.children].forEach((tr,k)=>{const L=byDate[dates[k]];if(!L)return;r.conceptos.forEach((c,ci)=>{const td=tr.children[1+ci];const x=L.find(({e})=>r.implicit||e.cid===c.id);if(!td||!x)return;
    td.innerHTML=`<input class="ti nr mrv" inputmode="decimal" data-b="manual.${x.i}.value" data-t="n" value="${esc(N(x.e.value)??'')}" aria-label="${esc(c.nombre)} del ${esc(dates[k]?fmtDY(dates[k]):'registro')}">`})});
  const sm=tpl.content.querySelector('details summary');if(sm&&!/editar/.test(sm.textContent))sm.textContent=sm.textContent.replace(/^Ver los registros/,'Ver y editar los registros');
  return tpl.innerHTML}}

/* ---------- informe del deportista ---------- */
const RSEC=[['res','Resumen del periodo'],['fza','Fuerza'],['resi','Resistencia'],['tests','Tests'],['les','Readaptación']];
A.repOpen=()=>{const to=fd(today()),from=fd(addD(today(),-27));const coach=canEdit();
  modal(`Informe de ${P.name}`,`<div class="row"><label class="f">Desde<input class="inp" type="date" id="rpF" value="${from}"></label><label class="f">Hasta<input class="inp" type="date" id="rpT" value="${to}"></label></div>
   <div style="display:grid;gap:6px">${RSEC.map(([k,l])=>`<label class="row" style="gap:8px"><input type="checkbox" class="ck rpS" value="${k}" checked> ${l}</label>`).join('')}</div>
   ${coach?`<label class="f">Comentario del entrenador<textarea class="inp" id="rpC" rows="3" placeholder="Valoración del periodo, próximos objetivos…"></textarea></label>`:''}
   <p class="small muted" style="margin:0">Se abre la vista de impresión: elige «Guardar como PDF» para descargarlo.</p><p class="small" id="rpE" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Generar informe',pri:true,f:box=>{const f=box.querySelector('#rpF').value,t=box.querySelector('#rpT').value;if(!f||!t||f>t){box.querySelector('#rpE').textContent='Revisa las fechas.';return false}
     const S_=new Set([...box.querySelectorAll('.rpS:checked')].map(x=>x.value));const c=box.querySelector('#rpC');printHtml(reportHtml(f,t,S_,c?c.value.trim():''))}}])};
function printHtml(html){let pa=$('#printArea');if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa)}pa.innerHTML=html;document.body.classList.add('printing');
  const done=()=>{document.body.classList.remove('printing');pa.innerHTML='';window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);setTimeout(()=>window.print(),50)}
function reportHtml(from,to,SEC,com){const days=[];for(let d=pd(from);fd(d)<=to;d=addD(d,1))days.push(fd(d));const inR=d=>d>=from&&d<=to;const out=[];
  const kv=rows=>`<table class="rk"><tbody>${rows.filter(Boolean).map(([k,v])=>`<tr><th>${esc(k)}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
  if(SEC.has('res')){const pl=allPlanDays().filter(x=>inR(x.date));let done=0,skip=0,sims=[];
    days.forEach(d=>(P.log?.[d]?.sessions||[]).forEach(s=>{if(s.status==='skipped')skip++;else done++}));days.forEach(d=>sims.push(...daySims(d)));
    const loads=days.map(d=>daySRPE(d)||0);const tot=loads.reduce((a,b)=>a+b,0);const wk=Math.max(1,days.length/7);const monos=[];for(let mo=monday(pd(from));fd(addD(mo,6))<=to;mo=addD(mo,7)){if(fd(mo)>=from){const M=monoOf(weekLoads(mo));if(M.mono!=null)monos.push(M.mono)}}
    const km=Object.entries(kmByDay()).filter(([d])=>inR(d)).reduce((a,[,v])=>a+v,0);const sc=P.ci.filter(r=>r.date&&inR(r.date)).map(r=>ciScore(r)).filter(v=>v!=null);
    out.push(`<h2>Resumen del periodo</h2>`+kv([['Sesiones planificadas',pl.length||'—'],['Sesiones realizadas',done],['No realizadas',skip||'—'],['Similitud media con lo planificado',sims.length?Math.round(sims.reduce((a,b)=>a+b,0)/sims.length)+' %':'—'],
      ['Carga sRPE total',tot?Math.round(tot)+' UA':'—'],['Carga sRPE media semanal',tot?Math.round(tot/wk)+' UA':'—'],['Monotonía media semanal',monos.length?r2(monos.reduce((a,b)=>a+b,0)/monos.length):'—'],km?['Km de carrera',r1(km)+' km']:null,['Bienestar medio',sc.length?r1(sc.reduce((a,b)=>a+b,0)/sc.length)+' / 10':'—']]))}
  if(SEC.has('fza')){const names=[...new Set(P.mesos.flatMap(m=>(m.main||[]).map(e=>e.name)).filter(Boolean))];
    const rows=names.map(n=>{const a=rmInfo(n,from),b=rmInfo(n,to);if(!b)return null;const ch=a&&a!==b&&a.rm?(b.rm-a.rm)/a.rm*100:null;return [n,`RM estimado ${r1(b.rm)} kg (${esc(fmtDY(b.date))})${ch!=null?` · ${ch>=0?'+':''}${r1(ch)} % en el periodo`:''}`]}).filter(Boolean);
    out.push(`<h2>Fuerza</h2>`+(rows.length?kv(rows):'<p>Sin datos de RM en el periodo.</p>'))}
  if(SEC.has('resi')){const V_=(P.vam||[]).filter(x=>x.date&&x.date<=to&&N(x.kmh)).sort((a,b)=>a.date.localeCompare(b.date));const last=V_.at(-1),prev=V_.filter(x=>x.date<from).at(-1);const f=fcMax(P);
    const u=(P.umbrales||[]).filter(x=>x.date<=to).sort((a,b)=>(a.date||'').localeCompare(b.date||''));const lu={};u.forEach(x=>{lu[x.tipo]=x});
    out.push(`<h2>Resistencia</h2>`+kv([['VAM',last?`${r1(N(last.kmh))} km/h (${esc(fmtDY(last.date))})${prev&&prev!==last?` · antes ${r1(N(prev.kmh))} km/h`:''}`:'—'],['FC máxima',f?f.v+' ppm':'—'],...Object.values(lu).map(x=>[x.tipo,[x.hr!=null?x.hr+' ppm':'',x.speed!=null?x.speed+' km/h':'',x.power!=null?x.power+' W':''].filter(Boolean).join(' · ')||'—'])]))}
  if(SEC.has('tests')){const R=testResults().filter(x=>inR(x.date)&&!(typeof testOculto==='function'&&testOculto(testKey(x.t))));
    out.push(`<h2>Tests</h2>`+(R.length?`<table class="rt"><thead><tr><th>Fecha</th><th>Test</th><th>Resultado</th><th>LSI</th></tr></thead><tbody>${R.map(x=>{const lsi=x.t.bilateral?lsiOf(x.r,ladoFor(x.t.testId)):null;return `<tr><td>${esc(fmtDY(x.date))}</td><td>${esc(x.t.nombre)}</td><td>${x.t.bilateral?`${fN(x.r.izq)} / ${fN(x.r.der)}`:fN(x.r.v)} ${esc(x.t.unidad||'')}</td><td>${lsi!=null?r1(lsi)+' %':'—'}</td></tr>`}).join('')}</tbody></table>`:'<p>Sin tests en el periodo.</p>'))}
  if(SEC.has('les')){const L=(P.les||[]).filter(l=>!l.alta);
    out.push(`<h2>Readaptación</h2>`+(L.length?L.map(l=>{const act=(l.fases||[]).filter(f=>f.activa&&!f.cerrada).map(f=>f.nombre);const O=(l.fases||[]).flatMap(f=>f.objetivos||[]);const ab=altaPh(l);const ev=(l.eva||[]).filter(e=>e.fecha&&e.fecha<=to).sort((a,b)=>a.fecha.localeCompare(b.fecha));
      return `<h3>${esc(l.nombre)}</h3>`+kv([['Desde',esc(fmtDY(l.fecha))],['Fase actual',esc(act.join(' + ')||'—')],['Objetivos cumplidos',`${O.filter(o=>objOk(o)).length} de ${O.length}`],ab?['Batería de alta',Math.round(altaPct(ab).pct)+' %']:null,
        ev.length?['Dolor (EVA)',ev.slice(-4).map(e=>`${esc(fmtD(e.fecha))}: ${e.v}`).join(' · ')]:null,...(l.plazos||[]).map(p=>{const tot=plDays(p);const st=p.desde||l.fecha;const el=st?Math.max(0,Math.round((pd(to)-pd(st))/864e5)):null;return [p.txt||'Plazo',tot&&el!=null?`día ${Math.min(el,tot)} de ${tot}`:'—']})])}).join(''):'<p>Sin lesiones activas.</p>'))}
  if(com)out.push(`<h2>Comentario del entrenador</h2><p style="white-space:pre-wrap">${esc(com)}</p>`);
  return `<header class="phead"><div><b>ASCENDR</b> · Informe de entrenamiento</div><div>${esc(P.name)}</div><div>Del ${esc(fmtDY(from))} al ${esc(fmtDY(to))}</div></header>${out.join('')||'<p>Sin apartados.</p>'}<p class="pfoot">Generado el ${esc(new Date().toLocaleDateString('es-ES'))}</p>`}
{const _ev=V.evolucion;V.evolucion=()=>{const h=_ev();const k=h.indexOf('</h1>');if(k<0)return h;return h.slice(0,k+5)+`<div class="row" style="justify-content:flex-end;margin-top:-8px"><button class="btn sm" data-a="repOpen">📄 Informe</button></div>`+h.slice(k+5)}}
