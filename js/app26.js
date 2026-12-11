"use strict";
/* ============ ASCENDR · módulo 26 ============
   - «Mi entrenamiento» (entrenador y administrador): pestaña junto a «Mis deportistas» con su propio perfil
     (el que tiene su correo). Ese perfil no aparece en Inicio ni en Mis deportistas.
   - Datos del deportista: lesión con desplegable del Repositorio (o «Ninguna» / «Otra»), campo «Otros» y escala
     EVA si hay lesión; FC máx. manual o, si no, la máxima registrada en resistencia.
   - Valoraciones › FC y umbrales: umbrales de pruebas específicas (VT1, VT2, LT1, LT2…), con FC, velocidad,
     potencia, %VO₂máx y lactato.
   - Resistencia: RPE y duración de cada tarea, con su carga (sRPE de la tarea). */

/* ---------- Mi entrenamiento ---------- */
const ownProfile=()=>S&&S.profiles?Object.values(S.profiles).find(p=>ownProf(p)):null;
TABS.push(['mio','Mi entrenamiento']);
function withoutOwn(f){const o=ownProfile();if(!o)return f();const all=S.order;S.order=all.filter(id=>id!==o.id);try{return f()}finally{S.order=all}}
{const _vg=V.general;V.general=()=>withoutOwn(_vg)}
{const _vd=V.deportistas;V.deportistas=()=>withoutOwn(_vd)}
V.mio=()=>{const o=ownProfile();
  if(o)return `<h1>Mi entrenamiento</h1><p class="lead">Tu propio perfil: lo programas y lo registras como el de cualquier deportista, pero aparte de ellos.</p>
   <div class="sec card"><div class="row sp"><div><b style="font-size:18px">${esc(o.name)}</b><div class="small muted">${esc(o.email)}${o.mesos&&o.mesos.length?' · '+o.mesos.length+' mesociclo'+(o.mesos.length>1?'s':''):' · sin mesociclos'}</div></div>
   <div class="row"><button class="btn" data-a="mioGo" data-v="inicio">Resumen</button><button class="btn pri" data-a="mioGo" data-v="programacion">Programación</button><button class="btn" data-a="mioGo" data-v="entrenamiento">Entrenamiento</button><button class="btn" data-a="mioGo" data-v="evolucion">Evolución</button></div></div></div>`;
  return `<h1>Mi entrenamiento</h1><p class="lead">Aquí puedes programar y registrar tu propio entrenamiento, separado de tus deportistas.</p>
   <div class="sec card">${isSuper()?`<p style="margin-top:0">Aún no tienes perfil de entrenamiento propio. Se creará con tu nombre y tu correo (${esc(ME.email)}).</p><button class="btn pri" data-a="mioNew">Crear mi perfil de entrenamiento</button>`
     :`<p style="margin:0">Aún no tienes perfil de entrenamiento propio. Pídele al administrador que te añada como deportista desde «Mis deportistas › Usuarios registrados» y que te asigne a ti como entrenador.</p>`}</div>`};
A.mioGo=d=>{const o=ownProfile();if(!o)return;S.active=o.id;P=o;undoStack=[];touch('__meta');go(d.v)};
A.mioNew=()=>{if(!isSuper()||ownProfile())return;const p={...blankProfile(MYNAME||ME.email),id:uid(),email:ME.email,log:{},ci:[],ui:{}};addProfile(p);setTimeout(()=>go('programacion'),50)};
{const _r=render;render=function(){if(TAB==='mio'&&!isGestor()){TAB='inicio'}_r();
  if(!ME||!isGestor())return;const nav=$('#tabs');if(!nav)return;const o=ownProfile();
  if(P&&inAthTab()&&o&&P.id===o.id){const bk=nav.querySelector('.athback');if(bk){bk.setAttribute('href','#mio');bk.textContent='← Mi entrenamiento';bk.title='Volver a Mi entrenamiento'}const nm=nav.querySelector('.athname');if(nm)nm.textContent='Yo';return}
  if(P&&inAthTab())return;
  if(!nav.querySelector('a[href="#mio"]')){const dp=nav.querySelector('a[href="#deportistas"]');const a=`<a href="#mio" class="${TAB==='mio'?'on':''}">Mi entrenamiento</a>`;if(dp)dp.insertAdjacentHTML('afterend',a);else nav.insertAdjacentHTML('beforeend',a)}
  if(TAB==='mio'){const m=$('#main');if(m)m.innerHTML=V.mio()}}}

/* ---------- datos del deportista: lesión, EVA y FC máx. ---------- */
const lesCat=()=>typeof LESIONES!=='undefined'&&Array.isArray(LESIONES)?LESIONES:[];
function hrMaxReg(p){let mx=null;const up=v=>{v=N(v);if(v!=null&&v>60&&v<250&&(mx==null||v>mx))mx=v};
  Object.values(p.log||{}).forEach(L=>(L.sessions||[]).forEach(s=>(s.blocks||[]).forEach(b=>(b.endu||[]).forEach(e=>{up(e.dHrMax);up(e.rHrMax);up(e.tot&&e.tot.hrMax);if(e.real){up(e.real.dHrMax);up(e.real.rHrMax)}}))));
  (p.res||[]).forEach(r=>up(r.hrMax));return mx}
const fcMax=p=>{const b=BIO(p);return N(b.fcmax)!=null?{v:N(b.fcmax),src:'manual'}:(hrMaxReg(p)!=null?{v:hrMaxReg(p),src:'registrada'}:null)};
{const _at=attachTrack;attachTrack=function(e,tr){_at(e,tr);if(e.tot&&tr.hrMax)e.tot.hrMax=tr.hrMax}}
const injSel=b=>b.injurySel||(b.injury==='no'?'no':b.injury==='si'?'otra':'');
{const _bc=bioCard;bioCard=function(){const h=_bc();if(!isAdmin())return h;const b=BIO(P);const sel=injSel(b);const tpl=document.createElement('template');tpl.innerHTML=h;
  const old=tpl.content.querySelector('select[data-b="bio.injury"]');if(!old)return h;const lab=old.closest('label');const txt=tpl.content.querySelector('input[data-b="bio.injuryTxt"]');if(txt)txt.closest('label').remove();
  const cat=lesCat();const hasLes=sel&&sel!=='no';const fm=fcMax(P),reg=hrMaxReg(P);
  const w=document.createElement('template');w.innerHTML=`<label class="f" style="flex:1 1 200px">Lesión<select class="inp" data-b="bio.injurySel" aria-label="Lesión"><option value="" ${!sel?'selected':''}>—</option><option value="no" ${sel==='no'?'selected':''}>Ninguna</option>
     ${cat.length?`<optgroup label="Repositorio">${cat.map(l=>`<option value="L:${esc(l.id)}" ${sel==='L:'+l.id?'selected':''}>${esc(l.nombre)}</option>`).join('')}</optgroup>`:''}<option value="otra" ${sel==='otra'?'selected':''}>Otra</option></select></label>
    <label class="f" style="flex:2 1 220px">Otros<input class="inp" data-b="bio.injuryOtros" value="${esc(b.injuryOtros!=null?b.injuryOtros:(sel==='otra'?b.injuryTxt||'':''))}" placeholder="Cualquier información: cuál, desde cuándo, limitaciones…"></label>
    <label class="f" style="flex:0 1 130px">FC máx. (ppm)<input class="inp" inputmode="numeric" data-b="bio.fcmax" data-t="n" value="${esc(b.fcmax??'')}" placeholder="${reg?reg+' (registrada)':'—'}" title="${reg?'Máxima registrada en resistencia: '+reg+' ppm':'Sin FC registrada'}"></label>
    ${hasLes?`<div class="f evaw" style="flex:1 1 100%"><span>Dolor de la lesión (EVA 0–10)${N(b.injuryEva)!=null?` · <b style="color:${evaCol(N(b.injuryEva))}">${N(b.injuryEva)}</b>`:''}</span><div class="d24row" role="radiogroup" aria-label="Dolor de la lesión, escala EVA de 0 a 10">${[...Array(11).keys()].map(n=>`<button type="button" class="d24b ${N(b.injuryEva)===n?'on':''}" role="radio" aria-checked="${N(b.injuryEva)===n}" data-a="bioEva" data-v="${n}">${n}</button>`).join('')}</div></div>`:''}`;
  lab.replaceWith(w.content);return tpl.innerHTML}}
A.bioEva=d=>mut(()=>{P.bio=P.bio||{};const v=+d.v;P.bio.injuryEva=P.bio.injuryEva===v?null:v;P.bio.injuryEvaFecha=fd(today())});
document.addEventListener('change',e=>{const t=e.target;if(!P||!t.dataset)return;const k=t.dataset.b;if(k!=='bio.injurySel'&&k!=='bio.injuryOtros')return;
  P.bio=P.bio||{};const b=P.bio;const sel=k==='bio.injurySel'?t.value:injSel(b);const ot=k==='bio.injuryOtros'?t.value:(b.injuryOtros||'');
  b.injury=sel==='no'?'no':sel?'si':'';const l=sel&&sel.startsWith('L:')?lesCat().find(x=>'L:'+x.id===sel):null;b.injuryTxt=[l?l.nombre:'',ot].filter(Boolean).join(' · ')});
{const _bt=bioExtraTxt;bioExtraTxt=function(p,full){let t=_bt(p,full);const f=fcMax(p);if(f)t+=` · FC máx. ${f.v} ppm${f.src==='registrada'?' (registrada)':''}`;return t}}

/* ---------- Valoraciones › FC y umbrales ---------- */
const UMB_T=[['VT1','VT1 (1.er umbral ventilatorio)'],['VT2','VT2 (2.º umbral ventilatorio)'],['LT1','LT1 (1.er umbral de lactato)'],['LT2','LT2 (2.º umbral de lactato)'],['FTP','FTP / potencia umbral'],['Otro','Otro']];
function umbView(){const L=(P.umbrales||[]).map((u,i)=>({u,i})).sort((a,b)=>(b.u.date||'').localeCompare(a.u.date||''));const f=fcMax(P),reg=hrMaxReg(P);
  const last={};[...(P.umbrales||[])].sort((a,b)=>(a.date||'').localeCompare(b.date||'')).forEach(u=>{if(u.tipo)last[u.tipo]=u});
  const cell=(i,k,w,ph='',t='n')=>`<td><input class="ti${t==='n'?' nr':''}" style="min-width:${w}" ${t==='n'?'inputmode="decimal" data-t="n"':''} data-b="umbrales.${i}.${k}" value="${esc(P.umbrales[i][k]??'')}" placeholder="${ph}"></td>`;
  return `<div class="sec card"><h2>FC máxima</h2><div class="row" style="margin-top:10px;align-items:end"><label class="f" style="max-width:180px">FC máx. (ppm)<input class="inp" inputmode="numeric" data-b="bio.fcmax" data-t="n" value="${esc(BIO(P).fcmax??'')}" placeholder="${reg?reg+' (registrada)':'—'}"></label>
    <p class="small muted" style="margin:0;flex:1 1 260px">${f?`Se usa <b style="color:var(--ink)">${f.v} ppm</b> (${f.src==='manual'?'valor manual':'máxima registrada en las sesiones de resistencia'}).`:'Sin dato: escríbela o importa sesiones de Garmin con FC.'}${reg&&f&&f.src==='manual'?` Máxima registrada: ${reg} ppm.`:''}</p></div></div>
   <div class="sec card"><div class="row sp"><h2>Umbrales</h2><button class="btn pri" data-a="umbAdd">+ Umbral</button></div>
    <p class="small muted" style="margin:6px 0 0">Resultados de pruebas específicas (ergoespirometría, lactato, test de campo…). Se muestra el último de cada tipo.</p>
    ${Object.keys(last).length?`<div class="grid tiles" style="margin-top:12px">${Object.values(last).map(u=>`<div class="tile"><b>${u.hr!=null?esc(u.hr)+' ppm':u.speed!=null?esc(u.speed)+' km/h':u.power!=null?esc(u.power)+' W':'—'}</b><span>${esc(u.tipo)}${u.speed!=null&&u.hr!=null?' · '+esc(u.speed)+' km/h':''}${f&&u.hr!=null?' · '+Math.round(u.hr/f.v*100)+' % FC máx.':''}<br>${esc(fmtDY(u.date))}</span></div>`).join('')}</div>`:''}
    <div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Fecha</th><th>Tipo</th><th>Prueba</th><th class="n">FC (ppm)</th><th class="n">Velocidad (km/h)</th><th class="n">Potencia (W)</th><th class="n">% VO₂máx</th><th class="n">Lactato (mmol/L)</th><th>Notas</th><th></th></tr></thead><tbody>
    ${L.map(({u,i})=>`<tr><td><input class="ti" type="date" data-b="umbrales.${i}.date" value="${esc(u.date||'')}"></td><td><select class="ti" data-b="umbrales.${i}.tipo">${UMB_T.map(([k,l])=>`<option value="${k}" ${u.tipo===k?'selected':''}>${l}</option>`).join('')}</select></td>
      ${cell(i,'prueba','10em','Ergoespirometría…','t')}${cell(i,'hr','4em')}${cell(i,'speed','4em')}${cell(i,'power','4em')}${cell(i,'vo2','4em')}${cell(i,'lac','4em')}${cell(i,'notas','12em','','t')}
      <td><button class="btn sm ghost" data-a="umbDel" data-i="${i}" aria-label="Eliminar umbral">✕</button></td></tr>`).join('')||'<tr><td colspan="10" class="muted" style="padding:16px">Sin umbrales registrados.</td></tr>'}</tbody></table></div></div>`}
A.umbAdd=()=>mut(()=>{(P.umbrales=P.umbrales||[]).push({id:uid(),date:fd(today()),tipo:'VT1',prueba:'',hr:null,speed:null,power:null,vo2:null,lac:null,notas:''})});
A.umbDel=d=>{const u=(P.umbrales||[])[+d.i];if(!u)return;confirmM('Eliminar umbral',`Se eliminará el ${u.tipo||'umbral'} del ${fmtDY(u.date)}.`,()=>mut(()=>{P.umbrales.splice(+d.i,1)}))};
{const _va=V.valoraciones;V.valoraciones=()=>{const umb=P&&P.ui.valTab==='umb';let h;if(umb){P.ui.valTab='vam';try{h=_va()}finally{P.ui.valTab='umb'}}else h=_va();
  const tpl=document.createElement('template');tpl.innerHTML=h;const ch=tpl.content.querySelector('.sec.chips');
  if(ch){ch.insertAdjacentHTML('beforeend',`<button class="chip ${umb?'on':''}" data-a="valTab" data-v="umb">FC y umbrales</button>`);if(umb)ch.querySelectorAll('.chip').forEach(c=>{if(c.dataset.v!=='umb')c.classList.remove('on')})}
  if(!umb)return tpl.innerHTML;let n=ch?ch.nextSibling:null;while(n){const nx=n.nextSibling;n.remove();n=nx}
  const w=document.createElement('template');w.innerHTML=umbView();tpl.content.appendChild(w.content);return tpl.innerHTML}}

/* ---------- RPE de cada tarea de resistencia ---------- */
const taskMin=e=>{const t=e.tot&&N(e.tot.time);if(t)return Math.round(t);const R=e.real||e;const p=parseTD(R.time||e.time||R.td||'');return p&&p.t?Math.round(p.t/60):null};
{const _el=enduLog;enduLog=function(eb,e,date){const h=_el(eb,e,date);const dm=N(e.durMin)!=null?N(e.durMin):null,auto=taskMin(e);const d=dm??auto;const rp=N(e.rpe);
  const row=`<div class="row trpe" style="margin-top:8px;align-items:end"><label class="f">RPE de la tarea (0–10)<input class="inp" style="width:6em" inputmode="decimal" data-b="${eb}.rpe" data-t="n" value="${esc(e.rpe??'')}"></label>
   <label class="f">Duración (min)<input class="inp" style="width:6em" inputmode="numeric" data-b="${eb}.durMin" data-t="n" value="${esc(e.durMin??'')}" placeholder="${auto??''}"></label>
   <div class="f" style="font-size:13px;color:var(--mut);font-weight:600">Carga de la tarea (sRPE)<b style="font-size:18px;color:var(--ink);min-height:40px;display:flex;align-items:center">${rp!=null&&d!=null?Math.round(rp*d)+' UA':'—'}</b></div></div>`;
  const k=h.lastIndexOf('</div>');return k<0?h+row:h.slice(0,k)+row+h.slice(k)}}
