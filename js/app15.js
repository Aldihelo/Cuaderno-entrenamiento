"use strict";
/* ===== Rendimiento › Fuerza =====
   - «Registro de lo realizado»: sesiones realizadas de la última semana (desplegable: último mes),
     con sus ejercicios, similitud con el plan y carga sRPE.
   - «Carga realizada y evaluaciones»: se puede elegir cualquier ejercicio principal o secundario programado.
*/
/* Catálogo de ejercicios del deportista: principales (ejercicios principales de los mesociclos) y secundarios (el resto) */
function exCatalog(){const disp={},main=new Set(),all=new Set();
  const add=(n,isMain)=>{n=String(n||'').trim();if(!n)return;const k=nk(n);if(!disp[k])disp[k]=n;all.add(k);if(isMain)main.add(k)};
  (P.mesos||[]).forEach(m=>{(m.main||[]).forEach(e=>add(e.name,true));
    Object.values(m.micro||{}).forEach(c=>(c.days||[]).forEach(d=>(d.blocks||[]).forEach(b=>(b.items||[]).forEach(it=>add(it.name)))))});
  Object.values(P.log||{}).forEach(L=>(L.sessions||[]).forEach(s=>(s.blocks||[]).forEach(b=>(b.items||[]).forEach(it=>add(it.name)))));
  (P.vbt||[]).forEach(e=>add(e.ex));realized().forEach(r=>add(r.name));
  const srt=ks=>[...ks].sort((a,b)=>disp[a].localeCompare(disp[b],'es'));
  return {disp,main:srt(main),sec:srt([...all].filter(k=>!main.has(k)))}}

{const _ve=V.evolucion;V.evolucion=function(){
  let h=_ve();if((P.ui.evoTab||'fuerza')!=='fuerza')return h;
  const R=realized(),C=exCatalog();const allK=[...C.main,...C.sec];
  /* ---- selector con todos los ejercicios ---- */
  const one=allK.includes(P.ui.evoOne)?P.ui.evoOne:(R.find(r=>r.pct!=null)?nk(R.find(r=>r.pct!=null).name):allK[0]);
  const opt=k=>`<option value="${esc(k)}" ${k===one?'selected':''}>${esc(C.disp[k])}</option>`;
  const sel=allK.length?`<select class="inp" style="width:auto;max-width:100%" data-u="evoOne" aria-label="Ejercicio">${C.main.length?`<optgroup label="Ejercicios principales">${C.main.map(opt).join('')}</optgroup>`:''}${C.sec.length?`<optgroup label="Ejercicios secundarios">${C.sec.map(opt).join('')}</optgroup>`:''}</select>`:'';
  h=h.replace(/<h3>Carga realizada y evaluaciones<\/h3>(<select[\s\S]*?<\/select>)?/,`<h3>Carga realizada y evaluaciones</h3>${sel}`);
  /* la gráfica de carga se dibuja con el ejercicio elegido (aunque aún no tenga datos realizados) */
  const ev=(P.vbt||[]).filter(e=>nk(e.ex)===one&&e.date);
  const ptsL=R.filter(r=>nk(r.name)===one&&r.load!=null).map(r=>[+pd(r.date),r.load]);
  const ptsE=ev.filter(e=>N(e.load)!=null).map(e=>[+pd(e.date),N(e.load)]),ptsR=ev.filter(e=>rmBest(e)!=null).map(e=>[+pd(e.date),rmBest(e)]);
  if(AFTER.length)AFTER.pop();   // la última gráfica que añade la vista original es la de carga
  AFTER.push(()=>lineChart($('#evoLoad'),[{name:'Carga realizada',unit:' kg',pts:ptsL},{name:'Carga en evaluación',unit:' kg',color:'var(--warn)',pts:ptsE},{name:'RM estimado',unit:' kg',color:'var(--red)',dash:true,pts:ptsR}]));
  if(one&&!ptsL.length&&!ptsE.length)h=h.replace('<div class="fig"><svg id="evoLoad"></svg></div>',`<div class="fig"><svg id="evoLoad"></svg></div><p class="small muted" style="margin:4px 0 0">Aún no hay cargas registradas de ${esc(C.disp[one])}.</p>`);
  /* ---- registro de lo realizado: por sesiones ---- */
  const i=h.indexOf('<div class="sec"><h2>Registro de lo realizado</h2>');
  if(i>=0){const j=h.indexOf('</p></div>',i);h=h.slice(0,i)+(j>=0?h.slice(j+10):'')}
  return h+regLog(R)}}

function regLog(R){
  const n=P.ui.regRange==='30'?30:7;const to=today(),from=addD(to,-(n-1)),f0=fd(from),f1=fd(to);
  const S=[];let skipped=0;
  Object.entries(P.log||{}).forEach(([date,L])=>{if(date<f0||date>f1)return;(L.sessions||[]).forEach(s=>{if(s.status==='skipped'){skipped++;return}S.push({date,s})})});
  S.sort((a,b)=>b.date.localeCompare(a.date));
  const totL=S.reduce((a,{s})=>a+(N(s.rpe)!=null&&N(s.dur)!=null?N(s.rpe)*N(s.dur):0),0);
  const itemTxt=(it,date,sname)=>{const r=R.find(x=>x.date===date&&nk(x.name)===nk(it.name)&&(!x.s||!x.s.name||x.s.name===sname))||R.find(x=>x.date===date&&nk(x.name)===nk(it.name));
    const parts=[];if(N(it.dSer)!=null||it.dReps)parts.push(`${N(it.dSer)??'?'}×${esc(it.dReps??'?')}`);
    const load=r?r.load:N(it.dLoad);if(load!=null)parts.push(`${r1(load)} kg`);
    if(r&&r.pct!=null)parts.push(`${r1(r.pct)} %RM${r.auto?'*':''}`);if(N(it.dPv)!=null)parts.push(`PV ${N(it.dPv)} %`);
    if(N(it.dCeE)!=null)parts.push(`CE ${N(it.dCeE)}(${N(it.dCeT)??'?'})`);
    if(Array.isArray(it.tries)&&it.tries.length)parts.push(`${it.tries.length} intento${it.tries.length>1?'s':''}`);
    return `<div><b>${esc(it.name)}</b>${parts.length?` <span class="small muted">${parts.join(' · ')}</span>`:''}</div>`};
  const rows=S.map(({date,s})=>{
    const ex=(s.blocks||[]).flatMap(b=>[...(b.items||[]).filter(it=>it.name&&it.done!==false).map(it=>itemTxt(it,date,s.name)),
      ...(b.endu||[]).filter(e=>e.done!==false).map(e=>`<div><b>${esc(enduName(e))}</b> <span class="small muted">resistencia</span></div>`)]).join('');
    const sim=similarity(s,date);const ld=N(s.rpe)!=null&&N(s.dur)!=null?N(s.rpe)*N(s.dur):null;
    return `<tr><td style="white-space:nowrap;vertical-align:top"><button class="btn sm ghost" style="color:var(--blue)" data-a="calDay" data-v="${date}">${fmtDY(date)}</button></td>
     <td style="vertical-align:top"><b>${esc(s.name||'Sesión')}</b><div><span class="tag st-${esc(s.status)}">${esc(STATUS[s.status]||s.status)}</span></div></td>
     <td style="vertical-align:top">${ex||'<span class="small muted">Sin ejercicios marcados</span>'}</td>
     <td class="n calc" style="vertical-align:top;color:${simColor(sim)}">${sim==null?'—':Math.round(sim)+' %'}</td>
     <td class="n" style="vertical-align:top">${N(s.rpe)??'—'}${N(s.dur)!=null?` · ${N(s.dur)} min`:''}</td>
     <td class="n" style="vertical-align:top">${ld==null?'—':Math.round(ld)+' UA'}</td></tr>`}).join('');
  return `<div class="sec" id="regLog"><div class="row sp"><h2>Registro de lo realizado</h2>
    <select class="inp" style="width:auto" data-u="regRange" aria-label="Periodo"><option value="7" ${n===7?'selected':''}>Última semana</option><option value="30" ${n===30?'selected':''}>Último mes</option></select></div>
   <p class="small muted" style="margin:4px 0 8px"><b style="color:var(--ink)">${S.length} ${S.length===1?'sesión realizada':'sesiones realizadas'}</b> del ${fmtD(from)} al ${fmtD(to)}${skipped?` · ${skipped} no realizada${skipped>1?'s':''}`:''}${totL?` · carga sRPE ${Math.round(totL)} UA`:''}</p>
   ${S.length?`<div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Sesión</th><th>Ejercicios realizados</th><th class="n">Similitud</th><th class="n">RPE · duración</th><th class="n">sRPE</th></tr></thead><tbody>${rows}</tbody></table></div>
   <p class="small muted">* %RM calculado con la carga real y el RM estimado más reciente de ese ejercicio. Pulsa la fecha para ir a ese día en Entrenamiento.</p>`
   :`<div class="empty">No hay sesiones realizadas ${n===7?'en la última semana':'en el último mes'}.${n===7?' Prueba con «Último mes».':''}</div>`}</div>`}
