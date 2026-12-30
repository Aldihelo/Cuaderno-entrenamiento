"use strict";
V.programacion=()=>{const sub=P.ui.progTab||'dist';const sel=selMeso();
  const all=mSorted(),vis=all.filter(m=>!m.archived),arch=all.filter(m=>m.archived),past=vis.filter(m=>mStatus(m)==='past'),show=!!P.ui.showArch;
  const open=sel&&!P.ui.mesoClosed&&(!sel.archived||show)?sel.id:null;
  const card=m=>{const st=mStatus(m),isOpen=m.id===open,mi=P.mesos.indexOf(m);
    const head=`<div class="dayhead" style="cursor:default;padding:0 14px 0 0;gap:8px"><button data-a="mesoOpen" data-id="${m.id}" aria-expanded="${isOpen}" style="flex:1;display:flex;gap:6px 14px;align-items:center;flex-wrap:wrap;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:14px 16px;min-height:56px"><span class="chev" aria-hidden="true">▸</span><span class="dn">${esc(m.name)}</span><span class="tag">${esc(mLabel(m))}</span><span class="small dmeta">${fmtDY(m.start)} – ${fmtDY(fd(addD(mEnd(m),-1)))} · ${m.weeks.length} semanas</span></button>${st==='past'||m.archived?`<button class="btn sm" data-a="archMeso" data-id="${m.id}">${m.archived?'Desarchivar':'Archivar'}</button>`:''}</div>`;
    if(!isOpen)return `<div class="day" style="${m.archived?'opacity:.75':''}">${head}</div>`;
    const f={obj:V.objetivos,dist:V.planificacion,ej:V.ejercicios,micro:V.microciclo}[sub]||V.planificacion;
    const inner=f().replace('<h1>','<h2 class="sub-h">').replace('</h1>','</h2>');
    return `<div class="day open">${head}<div class="daybody">
     <div class="row" style="align-items:end">
      <label class="f" style="flex:1 1 200px">Nombre<input class="inp" style="font-weight:700" data-b="mesos.${mi}.name" value="${esc(m.name)}"></label>
      <label class="f">Inicio (lunes)<input class="inp" type="date" data-b="mesos.${mi}.start" value="${esc(m.start)}"></label>
      <div class="f" style="font-size:13px;color:var(--mut);font-weight:600">Semanas<div class="row"><button class="btn sm" data-a="wkDel" aria-label="Quitar semana">−</button><b>${m.weeks.length}</b><button class="btn sm" data-a="wkAdd" aria-label="Añadir semana">+</button></div></div>
      <span style="margin-left:auto" class="row"><button class="btn sm" data-a="dupMeso">Duplicar</button><button class="btn sm ghost" data-a="delMeso">Eliminar</button></span>
     </div>
     <div class="sec chips">${[['obj','Objetivos'],['dist','Distribución de sesiones'],['ej','Ejercicios principales'],['micro','Microciclo']].map(([k,l])=>`<button class="chip ${sub===k?'on':''}" data-a="progTab" data-v="${k}">${l}</button>`).join('')}</div>
     <div class="sec">${inner}</div></div></div>`};
  return `<h1>Programación del entrenamiento</h1><p class="lead">Cada mesociclo contiene sus objetivos, su distribución de sesiones, sus ejercicios principales y su microciclo. Pulsa un mesociclo para abrirlo.</p>
  <div class="sec row"><button class="btn pri" data-a="newMeso">+ Mesociclo</button>${past.length?`<button class="btn" data-a="archPast">Archivar los pasados (${past.length})</button>`:''}</div>
  ${vis.length?`<div class="sec">${vis.map(card).join('')}</div>`:`<div class="empty sec">${all.length?'Todos los mesociclos están archivados.':'Crea un mesociclo para empezar.'}</div>`}
  ${arch.length?`<div class="sec"><button class="btn sm" data-a="toggleArch">${show?'Ocultar':'Ver'} mesociclos archivados (${arch.length})</button>${show?arch.map(card).join(''):''}</div>`:''}`};
XA.mesoOpen=d=>{if(P.ui.meso===d.id&&!P.ui.mesoClosed)P.ui.mesoClosed=true;else{P.ui.meso=d.id;P.ui.mesoClosed=false;P.ui.week=null}touch();render()};
XA.pickMeso=d=>{P.ui.meso=d.id;P.ui.mesoClosed=false;P.ui.week=null;touch();render()};
XA.archMeso=d=>{const m=d.id?P.mesos.find(x=>x.id===d.id):selMeso();if(!m)return;const arch=!m.archived;mut(()=>{m.archived=arch;if(arch&&P.ui.meso===m.id&&!P.ui.showArch)P.ui.meso=null})};
XA.archPast=()=>{const ps=P.mesos.filter(m=>mStatus(m)==='past'&&!m.archived);if(!ps.length)return;confirmM('Archivar mesociclos pasados',`Se archivarán ${ps.length} mesociclo${ps.length>1?'s':''} pasado${ps.length>1?'s':''}. No se borra nada: podrás verlos y desarchivarlos con «Ver mesociclos archivados».`,()=>mut(()=>{ps.forEach(m=>m.archived=true);if(ps.some(m=>m.id===P.ui.meso))P.ui.meso=null}),'Archivar')};
XA.newMeso=()=>{P.ui.mesoClosed=false;A_newMeso()};
V.planificacion=()=>{
  const m=selMeso();if(!m)return '';
  const mi=P.mesos.indexOf(m),cw=curWeek(m);
  return `<h1>Distribución de sesiones</h1><p class="lead">Semanas de ${esc(m.name)}: número de sesiones y unidades, descargas y evaluaciones.</p>
  <div class="sec card">
  <div class="scroll"><table class="t"><thead><tr><th>Semana</th>${m.weeks.map((k,i)=>`<th class="c" style="${i===cw?'color:var(--red)':''}"><b>S${i+1}</b><div class="small">${fmtD(wkDate(m,i))}</div></th>`).join('')}<th class="n">Promedio</th></tr></thead><tbody>
   <tr><td><b>Descarga</b></td>${m.weeks.map((k,i)=>`<td class="c"><input type="checkbox" style="width:20px;height:20px" data-b="mesos.${mi}.weeks.${i}.deload" data-t="bool" ${k.deload?'checked':''}></td>`).join('')}<td></td></tr>
   <tr><td><b>Evaluación</b></td>${m.weeks.map((k,i)=>`<td class="c"><input type="checkbox" style="width:20px;height:20px" data-b="mesos.${mi}.weeks.${i}.eval" data-t="bool" ${k.eval?'checked':''}></td>`).join('')}<td></td></tr>
   ${P.distRows.map((r,ri)=>`<tr><td><input class="ti" style="min-width:7em;font-weight:600" data-b="distRows.${ri}.l" value="${esc(r.l)}"></td>${m.weeks.map((k,i)=>`<td class="${k.deload?'dl':''}"><input class="ti nr" inputmode="decimal" data-b="mesos.${mi}.weeks.${i}.v.${r.k}" data-t="n" value="${esc(k.v[r.k]??'')}"></td>`).join('')}<td class="n calc">${r1(avg(m.weeks.map(k=>k.v[r.k])))}</td></tr>`).join('')}
   <tr><td><b>Notas</b></td>${m.weeks.map((k,i)=>`<td><input class="ti" style="min-width:6em" data-b="mesos.${mi}.weeks.${i}.note" value="${esc(k.note)}" placeholder="—"></td>`).join('')}<td></td></tr>
  </tbody></table></div>
  <div class="row" style="margin-top:10px"><button class="btn sm" data-a="addDistRow">+ Fila</button><span class="small muted">Las semanas se numeran desde 1 en cada mesociclo. Las filas (Nº SS, Nº UE F…) son comunes a todos los mesociclos del perfil. El promedio ignora las semanas vacías.</span></div></div>`;
};

function goalCard(g){
  const gi=P.goals.indexOf(g);const fut=!g.mesoId||mStatus(P.mesos.find(m=>m.id===g.mesoId)||{})==='fut';
  return `<div class="goal ${g.status}">
   <div class="row" style="align-items:start"><input class="inp" style="flex:1 1 220px;font-weight:600" data-b="goals.${gi}.text" value="${esc(g.text)}" placeholder="Objetivo">
   <div class="seg"><button class="pend ${g.status==='pend'?'on':''}" data-a="gSt" data-i="${gi}" data-v="pend">Pendiente</button><button class="ok ${g.status==='ok'?'on':''}" data-a="gSt" data-i="${gi}" data-v="ok">Cumplido</button><button class="no ${g.status==='no'?'on':''}" data-a="gSt" data-i="${gi}" data-v="no">No cumplido</button></div>
   <button class="btn sm ghost" data-a="gDel" data-i="${gi}" aria-label="Eliminar objetivo">Eliminar</button></div>
   <div class="row">
    <label class="f">Mesociclo<select class="inp" data-b="goals.${gi}.mesoId"><option value="">Sin asignar (futuro)</option>${mSorted().map(m=>`<option value="${m.id}" ${m.id===g.mesoId?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label>
    <label class="f">Semana<input class="inp" style="width:6em" data-b="goals.${gi}.week" value="${esc(g.week)}" placeholder="—"></label>
    <label class="f">Fecha<input class="inp" type="date" data-b="goals.${gi}.date" value="${esc(g.date)}"></label>
   </div>
   ${fut?`<label class="f">Qué es necesario cumplir para llevarlo a cabo<textarea class="inp" data-b="goals.${gi}.req">${esc(g.req)}</textarea></label>`:''}
   <label class="f">Información adicional<textarea class="inp" data-b="goals.${gi}.info" placeholder="Cómo fue, qué se observó…">${esc(g.info)}</textarea></label>
  </div>`;
}
V.objetivos=()=>{
  const m=selMeso();if(!m)return '';const mi=P.mesos.indexOf(m);const g=P.goals.filter(x=>x.mesoId===m.id),un=P.goals.filter(x=>!x.mesoId);const ok=g.filter(x=>x.status==='ok').length;
  return `<h1>Objetivos</h1><p class="lead">Objetivos de ${esc(m.name)}${g.length?` · ${ok}/${g.length} cumplidos`:''}.${mStatus(m)==='fut'?' Al ser un mesociclo futuro, en cada objetivo puedes anotar qué hace falta para alcanzarlo.':''}</p>
  <div class="sec"><div class="row sp"><h2>Objetivos del mesociclo</h2><button class="btn sm pri" data-a="gAdd" data-m="${m.id}">+ Objetivo</button></div><div style="display:grid;gap:10px;margin-top:10px">${g.map(goalCard).join('')||'<div class="empty">Sin objetivos en este mesociclo.</div>'}</div></div>
  <div class="sec grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))"><label class="f">Información adicional del mesociclo<textarea class="inp" data-b="mesos.${mi}.infoAdd">${esc(m.infoAdd)}</textarea></label><label class="f">Información posterior (balance)<textarea class="inp" data-b="mesos.${mi}.infoPost">${esc(m.infoPost)}</textarea></label></div>
  ${un.length?`<div class="sec"><h2>Sin mesociclo asignado</h2><p class="small muted" style="margin:4px 0 0">Asígnalos a un mesociclo con el desplegable «Mesociclo».</p><div style="display:grid;gap:10px;margin-top:10px">${un.map(goalCard).join('')}</div></div>`:''}`;
};

V.ejercicios=()=>{
  const m=selMeso();if(!m)return '';
  const mi=P.mesos.indexOf(m),n=m.weeks.length,W=[...Array(n).keys()],cw=curWeek(m);
  const metric=P.ui.exMetric||'ir',scope=P.ui.exScope||'meso';const byN={};
  (scope==='all'?mSorted():[m]).forEach(x=>x.main.forEach(e=>{const k=nk(e.name);if(!k||(metric==='ir'&&e.mode==='ce'))return;byN[k]=byN[k]||{name:e.name,unit:metric==='ir'?' %RM':' % PV',pts:[]};(e[metric]||[]).forEach((v,i)=>{if(N(v)!=null&&i<x.weeks.length)byN[k].pts.push([+wkDate(x,i),N(v)])})}));
  const exSeries=Object.values(byN).filter(x=>x.pts.length);AFTER.push(()=>lineChart($('#exChart'),exSeries));
  const cell=(path,i,t='n')=>`<td><input class="ti nr" inputmode="decimal" data-b="${path}.${i}" data-t="${t}" value="${esc(getP(m,path.split('.').slice(2).join('.'))?.[i]??'')}"></td>`;
  const rows=m.main.map((e,ei)=>{const b=`mesos.${mi}.main.${ei}`;const vb=e.mode!=='ce',ce=e.mode!=='vbt';
    return `<tr class="grp"><td colspan="${n+2}"><div class="row"><input class="ti w" style="font-weight:700;font-size:17px" data-b="${b}.name" value="${esc(e.name)}" placeholder="Ejercicio">
     <div class="seg">${[['vbt','%RM · vel · %PV'],['ce','Carácter esfuerzo'],['mix','Ambos']].map(([k,l])=>`<button class="pend ${e.mode===k?'on':''}" data-a="exMode" data-i="${ei}" data-v="${k}">${l}</button>`).join('')}</div>
     <button class="btn sm ghost" data-a="exDel" data-i="${ei}" style="margin-left:auto">Quitar</button></div></td></tr>
     ${vb?`<tr><td>I. relativa (%RM)</td>${W.map(i=>cell(b+'.ir',i)).join('')}<td class="n calc">${r1(avg(e.ir||[]))} %</td></tr>
     <tr><td>Vel. objetivo (m/s)</td>${W.map(i=>cell(b+'.vel',i)).join('')}<td class="n calc">${r2(avg(e.vel||[]))}</td></tr>
     <tr><td>% pérdida vel.</td>${W.map(i=>cell(b+'.pv',i)).join('')}<td class="n calc">${r1(avg(e.pv||[]))} %</td></tr>`:''}
     <tr><td>Series</td>${W.map(i=>cell(b+'.ser',i)).join('')}<td class="n calc">${r1(avg(e.ser||[]))}</td></tr>
     ${ce?`<tr><td>C. esfuerzo <span class="small muted">ef.(tot.)</span></td>${W.map(i=>`<td><span class="ce"><input class="ti" inputmode="numeric" data-b="${b}.ceE.${i}" data-t="n" value="${esc(e.ceE?.[i]??'')}">(<input class="ti" inputmode="numeric" data-b="${b}.ceT.${i}" data-t="n" value="${esc(e.ceT?.[i]??'')}">)</span></td>`).join('')}<td></td></tr>`:''}`}).join('');
  const endu=m.endu.map((r,ri)=>`<tr><td><input class="ti w" data-b="mesos.${mi}.endu.${ri}.label" value="${esc(r.label)}"></td>${W.map(i=>`<td><input class="ti" style="min-width:5em" data-b="mesos.${mi}.endu.${ri}.v.${i}" value="${esc(r.v[i]??'')}"></td>`).join('')}<td><button class="btn sm ghost" data-a="enduDel" data-i="${ri}">Quitar</button></td></tr>`).join('');
  return `<h1>Ejercicios principales</h1><p class="lead">Intensidad relativa, velocidad objetivo y % de pérdida de velocidad por semana, o carácter del esfuerzo (repeticiones efectivas y totales) en los ejercicios donde no se puede medir la velocidad.</p>
  <div class="sec scroll"><table class="t"><thead><tr><th>${esc(m.name)}</th>${m.weeks.map((k,i)=>`<th class="n" style="${i===cw?'color:var(--red)':''}">S${i+1}${k.deload?' · D':''}${k.eval?' · E':''}</th>`).join('')}<th class="n">Promedio</th></tr></thead><tbody>
  ${rows||`<tr><td colspan="${n+2}" class="muted" style="padding:16px">Sin ejercicios principales en este mesociclo.</td></tr>`}
  <tr class="grp"><td colspan="${n+2}">Resistencia</td></tr>${endu}</tbody></table></div>
  <div class="row" style="margin-top:12px"><button class="btn pri" data-a="exAdd">+ Ejercicio principal</button><button class="btn" data-a="enduAdd">+ Fila de resistencia</button><button class="btn" data-a="exCopyPrev">Copiar ejercicios del mesociclo anterior</button></div>
  <div class="sec card"><div class="row sp"><h3>Evolución planificada</h3><div class="row"><div class="seg">${[['ir','Intensidad (%RM)'],['pv','% pérdida de velocidad']].map(([k,l])=>`<button class="pend ${metric===k?'on':''}" data-a="exMetric" data-v="${k}">${l}</button>`).join('')}</div><div class="seg">${[['meso','Este mesociclo'],['all','Todos']].map(([k,l])=>`<button class="pend ${scope===k?'on':''}" data-a="exScope" data-v="${k}">${l}</button>`).join('')}</div></div></div>
   <div class="fig" style="margin-top:8px"><svg id="exChart"></svg></div><div class="legend">${exSeries.map((x,i)=>`<span><i style="background:${COLORS[i%COLORS.length]}"></i>${esc(x.name)}</span>`).join('')||'<span>Sin valores para mostrar.</span>'}</div></div>`;
};

function planHint(m,w,name){
  const e=m.main.find(x=>x.name&&name&&nk(x.name)===nk(name));if(!e)return '';
  const p=[];if(N(e.ir?.[w])!=null)p.push(N(e.ir[w])+'%RM');if(N(e.vel?.[w])!=null)p.push(r2(N(e.vel[w]))+' m/s');if(N(e.pv?.[w])!=null)p.push('PV '+N(e.pv[w])+'%');if(N(e.ceE?.[w])!=null)p.push(N(e.ceE[w])+'('+(N(e.ceT?.[w])??'?')+')');if(N(e.ser?.[w])!=null)p.push(N(e.ser[w])+' series');
  return p.length?`<div class="hint">plan: ${esc(p.join(' · '))}</div>`:'';
}
const CATCOL={fuerza:'var(--red)',activacion:'#0e9fb0',resistencia:'var(--blue)',flexibilidad:'#8a5cf6'};
const dwd=(m,w,di,d)=>d.wd!=null?N(d.wd):d.date?dd(wkDate(m,w),pd(d.date)):Math.min(di,6);
const dayDate=(m,w,di,d)=>fd(addD(wkDate(m,w),dwd(m,w,di,d)));
function rmAt(name,date){const r=rmInfo(name,date);return r?r.rm:null}
function loadSug(m,w,it,date){if(!it.name)return null;const me=m.main.find(x=>x.name&&nk(x.name)===nk(it.name));const pr=(it.mode==='vbt'?N(it.rm):null)??(me&&me.mode!=='ce'?N(me.ir?.[w]):null);if(pr==null)return null;
  const inf=rmInfo(it.name,date);if(!inf)return {none:true,pr};const kg=pr/100*inf.rm,kr=Math.round(kg/2.5)*2.5;const pf=lvLatest(it.name,date);const v=pf?pf.a+pf.b*kr:null;
  return {kr,pr,txt:`≈ ${r1(kr)} kg · ${pr} % de RM ${r1(inf.rm)} kg (${fmtD(inf.date)}${inf.src==='vel'?', por velocidad':inf.src==='ce'?', por carácter del esfuerzo':''})${v>0?` · ~${r2(v)} m/s`:''}`}}
function itemRow(m,w,ib,it,date,actBlk){
  const vb=it.mode==='vbt',ce=it.mode==='ce';const noInt=actBlk||it.role==='act';const sg=noInt?null:loadSug(m,w,it,date);
  const rm=vb&&N(it.dLoad)!=null&&N(it.dRm)==null?rmAt(it.name,date):null;const auto=rm?N(it.dLoad)/rm*100:null;
  return `<tr>
   <td><select class="ti" data-b="${ib}.role">${Object.entries(ROLES).map(([k,l])=>`<option value="${k}" ${it.role===k?'selected':''}>${l}</option>`).join('')}</select></td>
   <td><input class="ti xw" list="exList" data-b="${ib}.name" value="${esc(it.name)}">${planHint(m,w,it.name)}</td>
   <td><input class="ti nr" style="min-width:3em" data-b="${ib}.ser" value="${esc(it.ser??'')}"></td>
   <td><input class="ti" style="min-width:4em" data-b="${ib}.reps" value="${esc(it.reps??'')}"></td>
   ${actBlk?'':noInt?'<td class="muted small c">—</td><td class="muted small c">—</td>':`<td><div class="ints"><div class="seg mini"><button class="pend ${ce?'on':''}" data-a="itMode" data-p="${ib}" data-v="ce">C.E.</button><button class="pend ${vb?'on':''}" data-a="itMode" data-p="${ib}" data-v="vbt">%RM · %PV</button></div>
     ${ce?`<span class="ce"><input class="ti" data-b="${ib}.ceE" data-t="n" value="${esc(it.ceE??'')}" aria-label="Reps efectivas">(<input class="ti" data-b="${ib}.ceT" data-t="n" value="${esc(it.ceT??'')}" aria-label="Reps totales">)</span>`:''}
     ${vb?`<span class="ce"><input class="ti" data-b="${ib}.rm" data-t="n" value="${esc(it.rm??'')}" aria-label="%RM">%<span class="muted small" style="margin:0 4px">PV</span><input class="ti" data-b="${ib}.pv" data-t="n" value="${esc(it.pv??'')}" aria-label="%PV">%</span>`:''}</div></td>
   <td><input class="ti" style="min-width:5em" data-b="${ib}.load" value="${esc(it.load??'')}" placeholder="${sg&&!sg.none?esc(r1(sg.kr)):'kg'}">${sg?(sg.none?`<div class="hint">sin RM en Valoraciones › VBT para «${esc(it.name)}»</div>`:`<div class="hint">${esc(sg.txt)}${numLoad(it.load)!==sg.kr?` <button class="btn sm ghost" style="min-height:26px;padding:0 6px" data-a="useLoad" data-p="${ib}" data-v="${sg.kr}">Usar</button>`:''}</div>`):''}</td>`}
   <td style="white-space:nowrap"><button class="btn sm ghost" data-a="itUp" data-p="${ib}" aria-label="Subir">↑</button><button class="btn sm ghost" data-a="itDel" data-p="${ib}" aria-label="Quitar">✕</button></td></tr>`;
}
V.microciclo=()=>{
  const m=selMeso();if(!m)return '';
  const mi=P.mesos.indexOf(m);let w=P.ui.week;if(w==null||w>=m.weeks.length||P.ui.weekMeso!==m.id)w=Math.max(0,curWeek(m));
  P.ui.week=w;P.ui.weekMeso=m.id;
  const days=m.micro[w]?.days||[];const base=`mesos.${mi}.micro.${w}.days`;
  const dayHtml=days.map((d,di)=>{const db=`${base}.${di}`;const open=d.id===P.ui.openDay;const date=dayDate(m,w,di,d);
    const ppal=d.blocks.flatMap(b=>b.cat==='resistencia'?(b.endu||[]).map(e=>enduName(e)):(b.items||[]).filter(i=>i.role==='ppal').map(i=>i.name)).filter(Boolean);
    const head=`<button class="dayhead" data-a="dayToggle" data-id="${d.id}" aria-expanded="${open}"><span class="chev" aria-hidden="true">▸</span><span class="dn">${esc(d.name||'Día '+(di+1))}</span><span class="tag">${esc(DAYTYPES[d.type]||'')}</span><span class="small dmeta">${esc(WD[pd(date).getDay()])} ${esc(fmtD(date))} · ${d.blocks.length} bloque${d.blocks.length===1?'':'s'}${N(d.rpeP)!=null&&N(d.minP)!=null?' · '+Math.round(N(d.rpeP)*N(d.minP))+' UA previstas':''}</span><span class="small dsum">${esc(ppal.join(' · '))}</span></button>`;
    if(!open)return `<div class="day">${head}</div>`;
    return `<div class="day open">${head}<div class="daybody"><div class="row" style="align-items:end">
     <label class="f" style="flex:1 1 200px">Nombre<input class="inp" style="font-weight:700" data-b="${db}.name" value="${esc(d.name)}"></label>
     <label class="f">Clasificación general<select class="inp" data-b="${db}.type">${Object.entries(DAYTYPES).map(([k,l])=>`<option value="${k}" ${d.type===k?'selected':''}>${l}</option>`).join('')}</select></label>
     <label class="f">Día de la semana<select class="inp" data-b="${db}.wd" data-t="n">${['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((l,i)=>`<option value="${i}" ${dwd(m,w,di,d)===i?'selected':''}>${l}</option>`).join('')}</select></label>
     <label class="f">RPE previsto<input class="inp" style="width:5.5em" inputmode="decimal" data-b="${db}.rpeP" data-t="n" value="${esc(d.rpeP??'')}" placeholder="0–10" aria-label="RPE previsto de la sesión"></label><label class="f">Min previstos<input class="inp" style="width:6em" inputmode="numeric" data-b="${db}.minP" data-t="n" value="${esc(d.minP??'')}" placeholder="min" aria-label="Minutos previstos de la sesión"></label>
     <span class="row" style="margin-left:auto"><button class="btn sm" data-a="dayUp" data-i="${di}" aria-label="Subir día">↑</button><button class="btn sm" data-a="dayDup" data-i="${di}">Duplicar día</button><button class="btn sm ghost" data-a="dayDel" data-i="${di}">Eliminar</button></span></div>
     ${d.blocks.map((b,bi)=>{const bb=`${db}.blocks.${bi}`;
      const hd=`<div class="blkhead"><span class="blktitle">Bloque ${bi+1} · ${esc(CATS[b.cat]||'')}</span>
        <label class="f">Tipo de bloque<select class="inp" data-b="${bb}.cat">${Object.entries(CATS).map(([k,l])=>`<option value="${k}" ${b.cat===k?'selected':''}>${l}</option>`).join('')}</select></label>
        ${b.cat!=='resistencia'?`<label class="f">Programación<select class="inp" data-b="${bb}.org"><option value="vertical" ${b.org==='vertical'?'selected':''}>Vertical (agrupados)</option><option value="horizontal" ${b.org==='horizontal'?'selected':''}>Horizontal (uno a uno)</option></select></label>
        <label class="f">${b.org==='vertical'?'Desc. entre ejercicios':'Desc. entre series'}<input class="inp" style="width:7em" data-b="${bb}.rIn" value="${esc(b.rIn)}" placeholder="1'"></label>
        ${b.org==='vertical'?`<label class="f">Desc. entre vueltas<input class="inp" style="width:7em" data-b="${bb}.rOut" value="${esc(b.rOut)}" placeholder="2'"></label>`:''}`:''}
        <span class="row" style="margin-left:auto"><button class="btn sm" data-a="blkUp" data-d="${di}" data-i="${bi}" aria-label="Subir bloque">↑</button><button class="btn sm ghost" data-a="blkDel" data-d="${di}" data-i="${bi}">Quitar bloque</button></span></div>`;
      if(b.cat==='resistencia')return `<div class="blk" style="--bc:${CATCOL[b.cat]}">${hd}${(b.endu||[]).map((e,ei)=>enduPlan(`${bb}.endu.${ei}`,e,date)).join('')}<button class="btn sm" style="margin-top:8px" data-a="enduItAdd" data-p="${bb}">+ Tarea de resistencia</button></div>`;
      return `<div class="blk" style="--bc:${CATCOL[b.cat]||'var(--mut)'}">${hd}<div class="scroll" style="margin-top:8px"><table class="t"><thead><tr><th>Tipología</th><th>Ejercicio</th><th class="n">Series</th><th>Reps</th>${b.cat==='activacion'?'':'<th>Intensidad</th><th>Carga</th>'}<th></th></tr></thead><tbody>
       ${(b.items||[]).map((it,ii)=>itemRow(m,w,`${bb}.items.${ii}`,it,date,b.cat==='activacion')).join('')}
       </tbody></table></div><button class="btn sm" style="margin-top:8px" data-a="itAdd" data-p="${bb}">+ Ejercicio</button></div>`}).join('')}
     <div class="row" style="margin-top:14px"><button class="btn sm" data-a="blkAdd" data-d="${di}" data-v="fuerza">+ Bloque de fuerza</button><button class="btn sm" data-a="blkAdd" data-d="${di}" data-v="activacion">+ Activación / movilidad</button><button class="btn sm" data-a="blkAdd" data-d="${di}" data-v="resistencia">+ Resistencia</button><button class="btn sm" data-a="blkAdd" data-d="${di}" data-v="flexibilidad">+ Flexibilidad</button></div>
    </div></div>`}).join('');
  const names=[...new Set(P.vbt.map(e=>e.ex).concat(P.mesos.flatMap(x=>[...x.main.map(e=>e.name),...Object.values(x.micro).flatMap(c=>(c.days||[]).flatMap(d=>d.blocks.flatMap(b=>(b.items||[]).map(i=>i.name))))])).filter(Boolean))];
  const ms=mSorted();const hasNext=w<m.weeks.length-1||ms[ms.indexOf(m)+1];
  return `<h1>Microciclo</h1><p class="lead">Programación de cada semana: volumen e intensidad de los principales y del resto de ejercicios. Pulsa una sesión para desplegarla. Lo que se hace se registra en Entrenamiento.</p>
  <div class="sec chips">${m.weeks.map((k,i)=>`<button class="chip ${i===w?'on':''}" data-a="pickWeek" data-i="${i}">S${i+1}<small>${fmtD(wkDate(m,i))}${k.deload?' · descarga':''}${k.eval?' · eval.':''}${m.micro[i]?.days?.length?' · '+m.micro[i].days.length+' d':''}</small></button>`).join('')}</div>
  <div class="row" style="margin-top:14px"><button class="btn pri" data-a="dayAdd">+ Sesión</button><button class="btn" data-a="copyNext" ${hasNext&&days.length?'':'disabled'}>Copiar a la semana siguiente</button><button class="btn" data-a="copyTo" ${days.length?'':'disabled'}>Copiar esta semana a…</button><button class="btn" data-a="copyFrom">Traer otra semana…</button>${days.length?'<button class="btn ghost" data-a="clearWeek">Vaciar semana</button>':''}</div>
  ${dayHtml?`<div class="sec">${dayHtml}</div>`:'<div class="empty sec">Sin sesiones en esta semana. Añade una o trae otra semana.</div>'}
  <datalist id="exList">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
};

