"use strict";
/* ============ ASCENDR · módulo 27: microciclo ============
   - Tipos de bloque (tabla tipos_bloque): los de serie se pueden renombrar y recolorear; los nuevos tienen además
     sus variables y se pueden eliminar. Un color por tipo: cambiarlo cambia todos los bloques de ese tipo.
   - Bloques: subir y bajar; «Vertical» / «Horizontal» sin descripción; descansos entre ejercicios y entre series.
   - Pauta de cada ejercicio, en este orden: intensidad (%RM o VMP; por defecto lo de «Ejercicios principales»),
     control (%PV o C.E.), series, repeticiones, carga y, con C.E., repeticiones posibles según el %RM (60 % → 16).
   - Series: cada ejercicio puede desplegar sus series para cambiar carga, %RM… en alguna (it.sx[k]); el bloque
     muestra su secuencia (vertical: por series; horizontal: ejercicio a ejercicio) con los descansos.
   - Entrenamiento: el deportista ve la intensidad, el control y luego series, reps y carga; no puede cambiar el modo. */

/* ---------- tipos de bloque ---------- */
const TB_BUILTIN={fuerza:'#e3b04b',activacion:'#0e9fb0',resistencia:'#80a7ff',flexibilidad:'#8a5cf6',autoeval:'#c2410c'};
const TB_NAMES={fuerza:'Fuerza',activacion:'Activación',resistencia:'Resistencia',flexibilidad:'Flexibilidad',autoeval:'Autoevaluación'};
const TB_VARS=[['int','Intensidad (%RM / VMP)'],['ctl','Control (%PV / C.E.)'],['ser','Series'],['reps','Repeticiones'],['load','Carga'],['tiempo','Tiempo'],['dist','Distancia'],['desc','Descanso'],['nota','Notas']];
let TB=[];const TBV={};
function tbApply(){Object.keys(TB_BUILTIN).forEach(k=>{CATS[k]=TB_NAMES[k];CATCOL[k]=k==='fuerza'?'var(--red)':k==='resistencia'?'var(--blue)':TB_BUILTIN[k]});
  TB.forEach(t=>{CATS[t.id]=t.nombre;CATCOL[t.id]=t.color;if(!TB_BUILTIN[t.id])TBV[t.id]=Array.isArray(t.variables)?t.variables:[]})}
async function tbLoad(){try{const {data,error}=await sb.from('tipos_bloque').select('*').order('orden');if(error)throw error;TB=data||[]}catch(e){console.warn('tipos de bloque',e&&e.message);TB=[]}tbApply()}
{const _al=afterLogin;afterLogin=async function(user){await _al(user);await bootDo(tbLoad)}}
const tbCustom=()=>TB.filter(t=>!TB_BUILTIN[t.id]);
function blkVars(cat){if(TBV[cat])return TBV[cat];if(cat==='activacion')return ['ser','reps'];return ['int','ctl','ser','reps','load']}
const colorHex=k=>(TB.find(t=>t.id===k)||{}).color||TB_BUILTIN[k]||'#9aa0a6';
A.tbOpen=()=>{if(!isAdmin())return;const rows=[...Object.keys(TB_BUILTIN).filter(k=>k!=='autoeval').map(k=>({id:k,nombre:CATS[k]||TB_NAMES[k],color:colorHex(k),builtin:true})),...tbCustom().map(t=>({...t,builtin:false}))];
  const row=(t,i)=>`<div class="tbrow" data-id="${esc(t.id)}"><input type="color" class="tbcol" value="${esc(t.color)}" aria-label="Color de ${esc(t.nombre)}"><input class="inp tbname" value="${esc(t.nombre)}" aria-label="Nombre del tipo">
    ${t.builtin?'<span></span>':`<button class="btn sm ghost" data-tbdel="${esc(t.id)}" aria-label="Eliminar tipo">✕</button>`}
    ${t.builtin?'':`<div class="tbvars">${TB_VARS.map(([k,l])=>`<label class="row" style="gap:4px"><input type="checkbox" class="ck" value="${k}" ${(t.variables||[]).includes(k)?'checked':''}> <span class="small">${l}</span></label>`).join('')}</div>`}</div>`;
  modal('Tipos de bloque',`<p class="small muted" style="margin:0">Cada tipo tiene un color: si lo cambias, cambia en todos los bloques de ese tipo. En los tipos nuevos eliges qué variables se pautan.</p>
   <div id="tbList" style="display:grid;gap:8px">${rows.map(row).join('')}</div>
   <div class="tbrow tbnew"><input type="color" class="tbcol" value="#5fd4d6" aria-label="Color del nuevo tipo"><input class="inp tbname" placeholder="Nuevo tipo (p. ej. Pliometría)" aria-label="Nombre del nuevo tipo">
    <div class="tbvars">${TB_VARS.map(([k,l])=>`<label class="row" style="gap:4px"><input type="checkbox" class="ck" value="${k}" ${['ser','reps'].includes(k)?'checked':''}> <span class="small">${l}</span></label>`).join('')}</div></div>
   <p class="small" id="tbErr" style="margin:0;color:var(--bad)"></p>`,
   [{l:'Cancelar'},{l:'Guardar',pri:true,f:box=>{tbSave(box);return false}}]);
  const box=$('#modalRoot .box');box.addEventListener('click',e=>{const b=e.target.closest('[data-tbdel]');if(!b)return;const id=b.dataset.tbdel;const used=usesCat(id);
    if(used&&!confirm(`Hay ${used} bloque${used>1?'s':''} de este tipo. Se mostrarán como «Bloque» sin tipo. ¿Eliminarlo?`))return;b.closest('.tbrow').classList.add('tbgone');b.closest('.tbrow').hidden=true})};
function usesCat(id){let n=0;(Object.values(S.profiles||{})).forEach(p=>(p.mesos||[]).forEach(m=>Object.values(m.micro||{}).forEach(c=>(c.days||[]).forEach(d=>(d.blocks||[]).forEach(b=>{if(b.cat===id)n++})))));return n}
const slug=s=>nk(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'tipo';
async function tbSave(box){const err=box.querySelector('#tbErr');const up=[],del=[];
  box.querySelectorAll('#tbList .tbrow').forEach((r,i)=>{const id=r.dataset.id;if(r.classList.contains('tbgone')){del.push(id);return}const nombre=r.querySelector('.tbname').value.trim()||CATS[id]||id;const color=r.querySelector('.tbcol').value;
    const vars=TB_BUILTIN[id]?[]:[...r.querySelectorAll('.tbvars input:checked')].map(x=>x.value);up.push({id,nombre,color,variables:vars,orden:i})});
  const nw=box.querySelector('.tbnew');const nn=nw.querySelector('.tbname').value.trim();
  if(nn){const vars=[...nw.querySelectorAll('.tbvars input:checked')].map(x=>x.value);if(!vars.length){err.textContent='Elige al menos una variable para el nuevo tipo.';return}
    let id='tb-'+slug(nn);while(CATS[id]||up.some(x=>x.id===id))id+='-'+Math.random().toString(36).slice(2,4);up.push({id,nombre:nn.slice(0,60),color:nw.querySelector('.tbcol').value,variables:vars,orden:100+up.length})}
  try{if(up.length){const {error}=await sb.from('tipos_bloque').upsert(up);if(error)throw error}if(del.length){const {error}=await sb.from('tipos_bloque').delete().in('id',del);if(error)throw error}}
  catch(e){err.textContent='No se pudo guardar: '+(e.message||e);return}
  del.forEach(id=>{delete CATS[id];delete CATCOL[id];delete TBV[id]});$('#modalRoot').innerHTML='';await tbLoad();render();toast('Tipos de bloque guardados')}

/* ---------- pauta de cada ejercicio ---------- */
const mainOf=(m,name)=>name&&m&&(m.main||[]).find(x=>x.name&&nk(x.name)===nk(name));
const intOf=it=>it.int||'rm';
const ctlOf=it=>it.ctl!=null?it.ctl:(it.mode==='ce'?'ce':it.mode==='vbt'?'pv':'');
function effInt(m,w,it){const me=mainOf(m,it.name);
  return {rm:N(it.rm)!=null?N(it.rm):(me?N(me.ir&&me.ir[w]):null),vmp:N(it.vmp)!=null?N(it.vmp):(me?N(me.vel&&me.vel[w]):null),pv:N(it.pv)!=null?N(it.pv):(me?N(me.pv&&me.pv[w]):null),me}}
/* v5.07 · repeticiones posibles del C.E. según el %RM: Nuzzo et al. 2024 (Sports Med 54:303-321), tablas por ejercicio
   del material suplementario (osf.io/s94gf, «exercise table»). Miembro superior → press banca; prensa → prensa;
   el resto (inferior y mixto) → modelo general, como recomiendan los autores. Interpolación lineal cada 5 %;
   por debajo del 40 %RM no se estima (sin C.E.). La autoevaluación sigue con aePct/aeReps (app11). */
const NZ={gen:[[40,35.80],[45,30.42],[50,26.03],[55,22.46],[60,19.56],[65,17.13],[70,14.82],[75,12.38],[80,9.76],[85,7.16],[90,4.94],[95,3.28],[100,1]],
  bp:[[40,40.80],[45,33.30],[50,27.48],[55,22.97],[60,19.47],[65,16.67],[70,14.12],[75,11.52],[80,8.83],[85,6.24],[90,4.12],[95,2.61],[100,1]],
  lp:[[40,50.00],[45,43.09],[50,36.99],[55,31.59],[60,26.85],[65,22.69],[70,19.04],[75,15.85],[80,13.08],[85,10.70],[90,8.68],[95,7.01],[100,1]]};
const isPrensa=nm=>/prensa|leg press/i.test(nm||'');
function nzTab(it){const nm=(it&&(it.name||it.nombre))||'';if(isPrensa(nm))return NZ.lp;const r=typeof repoFind==='function'?repoFind(nm):null;const l=(r&&r.miembro)||(it&&it.limb)||limbGuess(nm);return l==='sup'?NZ.bp:NZ.gen}
function posReps(pct,it){const p=N(pct);if(p==null||p<40)return null;if(p>=97.5)return 1;const T=nzTab(it);
  for(let i=1;i<T.length;i++)if(p<=T[i][0]){const [a,x]=T[i-1],[b,y]=T[i];return Math.max(1,Math.round(x+(y-x)*(p-a)/(b-a)))}return 1}
const repsPos=(rm,it)=>rm==null?null:posReps(rm,it);
/* %PV → repeticiones hechas según las posibles (tabla de carácter del esfuerzo).
   «Sentadilla» = cualquier ejercicio de miembro inferior; «Press banca» = de miembro superior. */
const LIMB_INF=/sentadilla|squat|peso muerto|deadlift|zancada|lunge|b[uú]lgara|hip thrust|gl[uú]te|prensa|leg press|salto|jump|cmj|gemelo|s[oó]leo|cu[aá]driceps|isquio|femoral|n[oó]rdic|step|pierna|rodilla|tobillo|cadera|aductor|abductor|good morning|swing|cargada|clean|arrancada|snatch|trap bar/i;
const LIMB_SUP=/press|banca|bench|remo|row|dominada|pull|jal[oó]n|curl|b[ií]ceps|tr[ií]ceps|fondos|dips|hombro|militar|pecho|flexiones|push|pullover|elevaci[oó]n lateral/i;
const limbGuess=n=>LIMB_INF.test(n||'')?'inf':LIMB_SUP.test(n||'')?'sup':'inf';
/* mixto (MX): miembro inferior y superior a la vez; el carácter del esfuerzo usa la tabla de miembro superior */
const limbOf=it=>{const r=typeof repoFind==='function'?repoFind(it.name):null;const l=(r&&r.miembro)||it.limb||limbGuess(it.name);return l==='mix'?'sup':l};
/* v5.07: por debajo del primer dato de la tabla se añaden el 10 y el 15 % de PV (y en superior el 20 %, y el 25 % con 10 posibles)
   con la media del % de repeticiones completadas de Rodríguez-Rosell et al. 2020 (J Strength Cond Res 34:2537-2547):
   sentadilla 30,4 % y 39,0 %; press banca 24,4 %, 32,1 %, 39,9 % y 46,9 %. Por debajo del 10 % no hay datos: se va
   en línea recta hacia 1 repetición con 0 % (PVLOW avisa de que es una estimación fuera de lo estudiado). */
const PVLOW=10;
const PVT={inf:{12:[[0,1],[10,3.6],[15,4.7],[20,6],[30,8],[40,10],[45,12]],10:[[0,1],[10,3.0],[15,3.9],[20,6],[30,8],[45,10]],8:[[0,1],[10,2.4],[15,3.1],[20,4],[30,6],[40,8]],6:[[0,1],[10,1.8],[15,2.3],[20,3],[30,4],[40,6]],4:[[0,1],[10,1.2],[15,1.6],[20,2],[30,4]]},
  sup:{12:[[0,1],[10,2.9],[15,3.9],[20,4.8],[25,6],[40,8],[47.5,10],[60,12]],10:[[0,1],[10,2.4],[15,3.2],[20,4.0],[25,4.7],[30,6],[47.5,8],[60,10]],8:[[0,1],[10,2.0],[15,2.6],[20,3.2],[25,4],[40,6],[55,8]],6:[[0,1],[10,1.5],[15,1.9],[20,2.4],[25,3],[30,4],[55,6]],4:[[0,1],[10,1.0],[15,1.3],[20,1.6],[25,2],[47.5,4]]}};
function pvAt(rows,pv){if(pv<=rows[0][0])return rows[0][1];for(let i=1;i<rows.length;i++)if(pv<=rows[i][0]){const [a,x]=rows[i-1],[b,y]=rows[i];return x+(y-x)*(pv-a)/(b-a)}return rows.at(-1)[1]}
function pvReps(limb,P0,pv){P0=N(P0);pv=N(pv);if(P0==null||pv==null||P0<1)return null;const T=PVT[limb]||PVT.inf;const K=[4,6,8,10,12];const f=k=>pvAt(T[k],pv)/k;let fr;
  if(P0<=4)fr=f(4);else if(P0>=12)fr=f(12);else{const lo=K.filter(k=>k<=P0).at(-1),hi=K.find(k=>k>=P0);fr=lo===hi?f(lo):f(lo)+(f(hi)-f(lo))*(P0-lo)/(hi-lo)}
  return Math.max(1,Math.min(P0,Math.round(fr*P0)))}
/* valor efectivo de una serie (k) o el general (k=null) */
const filled=v=>v!=null&&v!=='';
function sv(it,k,key,E){if(k!=null){const s=(it.sx||[])[k];if(s&&filled(s[key]))return s[key]}if(key==='rm')return E.rm;if(key==='vmp')return E.vmp;if(key==='pv')return E.pv;return it[key]}
/* series en las que está el ejercicio: it.ser = n.º de huecos (S1…Sn); it.sx[k].off = quitado solo de esa serie */
const sxOff=(it,k)=>!!(((it&&it.sx)||[])[k]||{}).off;
const serN=(it,n)=>Math.max(1,n??(N(it.ser)||1));
const onSer=(it,k,n)=>k<serN(it,n)&&!sxOff(it,k);
const serIdx=(it,n)=>[...Array(serN(it,n)).keys()].filter(k=>!sxOff(it,k));
const lastOn=(it,n)=>{const a=serIdx(it,n);return a.length?a.at(-1)+1:0};
const offTxt=(it,n)=>{const o=[...Array(serN(it,n)).keys()].filter(k=>sxOff(it,k));return o.length?'sin '+o.map(k=>'S'+(k+1)).join(', '):''};
/* carácter del esfuerzo: hechas (posibles). Posibles = por el %RM; hechas = por el %PV (tabla) o las repeticiones escritas */
function ceOf(it,k,E){const Pp=repsPos(N(sv(it,k,'rm',E)),it)??(k==null||!filled(((it.sx||[])[k]||{}).rm)?N(it.ceT):null);const pv=N(sv(it,k,'pv',E));const auto=pv!=null&&Pp!=null?pvReps(limbOf(it),Pp,pv):null;const reps=numLoad(sv(it,k,'reps',E));return {P:Pp,auto,done:reps!=null?reps:auto,pv}}
/* el %PV fija las repeticiones (salvo que se hayan escrito a mano) y el modo se deduce: con %PV, VBT; sin él, C.E. */
function syncItem(it,m,w){if(!it||it.role==='act')return;const E=effInt(m,w,it);const c=ceOf(it,null,E);
  if(c.auto!=null&&(!filled(it.reps)||String(it.reps)===String(it.repsAuto))){it.reps=String(c.auto);it.repsAuto=c.auto}
  (it.sx||[]).forEach((s,k)=>{if(!s)return;const own=filled(s.pv)||filled(s.rm);const ck=ceOf(it,k,E);
    if(own&&ck.auto!=null&&(!filled(s.reps)||String(s.reps)===String(s.repsAuto))){s.reps=String(ck.auto);s.repsAuto=ck.auto}});
  it.ctl=E.pv!=null?'pv':'ce';it.mode=it.ctl==='ce'?'ce':'vbt';it.ceE=numLoad(it.reps);if(c.P!=null)it.ceT=c.P}
const ctxOf=path=>{const mm=String(path).match(/^mesos\.(\d+)\.micro\.(\d+)\./);return mm?{m:P.mesos[+mm[1]],w:+mm[2]}:null};
const syncPath=p=>{const c=ctxOf(p);const it=getP(P,p);if(c&&it)syncItem(it,c.m,c.w)};
document.addEventListener('change',e=>{const t=e.target;if(!P||!t.dataset||!t.dataset.b)return;const mm=t.dataset.b.match(/^(mesos\.\d+\.micro\.\d+\..*?\.items\.\d+)\./);if(mm)syncPath(mm[1]);
  const ml=t.dataset.b.match(/^(log\..*?\.items\.\d+)\.(dReps|dSer|dsx\.\d+\.reps)$/);if(ml){const it=getP(P,ml[1]);if(it&&typeof aggReal==='function'){const a=aggReal(it);if(a.dCeE!=null)it.dCeE=a.dCeE}}});
A.itInt=d=>mut(()=>{const it=getP(P,d.p);it.int=d.v;syncPath(d.p)});
A.itLimb=d=>mut(()=>{const it=getP(P,d.p);it.limb=d.v;syncPath(d.p)});
A.sxTog=d=>{P.ui.sxOpen=P.ui.sxOpen||{};P.ui.sxOpen[d.id]=!P.ui.sxOpen[d.id];touch('__meta');render()};
A.sxClear=d=>mut(()=>{const it=getP(P,d.p);const keep=(it.sx||[]).map(s=>s&&s.off?{off:true}:null);if(keep.some(Boolean))it.sx=keep;else delete it.sx});
const serSet=(it,n)=>{it.ser=typeof it.ser==='number'?n:String(n)};
/* quitar el ejercicio solo de una serie (vertical); si era su última serie, se acorta */
A.sxOff=d=>mut(()=>{const it=getP(P,d.p);if(!it)return;const k=+d.k;it.sx=it.sx||[];it.sx[k]={...(it.sx[k]||{}),off:true};
  let n=serN(it);while(n>1&&sxOff(it,n-1)){n--;it.sx.length=Math.min(it.sx.length,n)}serSet(it,n);syncPath(d.p)});
/* volver a poner (o añadir) el ejercicio en una serie; las series intermedias que no tenía quedan quitadas */
A.sxOn=d=>mut(()=>{const it=getP(P,d.p);if(!it)return;const k=+d.k;const n=serN(it);it.sx=it.sx||[];
  if(k>=n){for(let j=n;j<k;j++)it.sx[j]={...(it.sx[j]||{}),off:true};serSet(it,k+1)}
  const s={...(it.sx[k]||{})};delete s.off;it.sx[k]=s;syncPath(d.p)});
A.seqTog=d=>{P.ui.seqOpen=P.ui.seqOpen||{};P.ui.seqOpen[d.id]=!P.ui.seqOpen[d.id];touch('__meta');render()};
/* vertical: qué serie se ve y se edita (null = global, todas) */
const selSer=b=>b&&b.org!=='horizontal'&&b.id&&P.ui.serSel&&P.ui.serSel[b.id]!=null?+P.ui.serSel[b.id]:null;
A.serSel=d=>{P.ui.serSel=P.ui.serSel||{};P.ui.serSel[d.id]=d.v===''?null:+d.v;touch('__meta');render()};
function serBar(b,n){const k=selSer(b);if(n<2)return '';
  return `<div class="sersel" role="group" aria-label="Serie que se ve"><span class="small muted">Series</span><div class="seg mini"><button class="pend ${k==null?'on':''}" data-a="serSel" data-id="${esc(b.id)}" data-v="" aria-pressed="${k==null}">Global</button>${[...Array(n).keys()].map(i=>`<button class="pend ${k===i?'on':''}" data-a="serSel" data-id="${esc(b.id)}" data-v="${i}" aria-pressed="${k===i}" aria-label="Serie ${i+1}">${i+1}</button>`).join('')}</div>
   <span class="small muted">${k==null?'Lo que cambies se aplica a todas las series':`Solo la serie ${k+1}: lo que dejes en blanco sigue lo global`}</span></div>`}
const segB=(act,p,v,on,l,title)=>`<button class="pend ${on?'on':''}" data-a="${act}" data-p="${p}" data-v="${v}" aria-pressed="${on}"${title?` title="${title}"`:''}>${l}</button>`;
function rowCols(vars,act){const c=['Tipología','Ejercicio'];if(!act){if(vars.includes('int'))c.push('Intensidad');if(vars.includes('ctl')){c.push('%PV');c.push('C.E.')}}
  if(vars.includes('ser'))c.push('Series');if(vars.includes('reps'))c.push('Reps');if(!act&&vars.includes('load'))c.push('Carga');
  if(vars.includes('tiempo'))c.push('Tiempo');if(vars.includes('dist'))c.push('Distancia');if(vars.includes('desc'))c.push('Descanso');if(vars.includes('nota'))c.push('Notas');c.push('');return c}
const NUMC=new Set(['Series','C.E.']);
function theadFor(vars,act){return `<thead><tr>${rowCols(vars,act).map(c=>`<th${NUMC.has(c)?' class="n"':''}${c==='C.E.'?' title="Carácter del esfuerzo: repeticiones hechas (posibles)"':''}>${c}</th>`).join('')}</tr></thead>`}
const ceTxt=c=>c.P!=null?`${c.done!=null?r1(c.done):'?'} de ${c.P}`:'';
/* C.E. como batería: se llena con las repeticiones hechas sobre las posibles; al pulsarla, la pérdida de velocidad estimada */
function pvEstTxt(limb,P0,d){P0=N(P0);d=N(d);const ml=limb==='sup'?'miembro superior':'miembro inferior';if(P0==null||d==null)return '';
  if(d>=P0)return `Al fallo: pérdida de velocidad máxima (${ml})`;const minPv=0;const first=pvReps(limb,P0,0);
  if(d<first)return `Pérdida de velocidad estimada: menos del ${minPv} % (${ml})`;
  const raw=pv=>{const T=PVT[limb]||PVT.inf;const K=[4,6,8,10,12];const f=k=>pvAt(T[k],pv)/k;let fr;if(P0<=4)fr=f(4);else if(P0>=12)fr=f(12);else{const lo=K.filter(k=>k<=P0).at(-1),hi=K.find(k=>k>=P0);fr=lo===hi?f(lo):f(lo)+(f(hi)-f(lo))*(P0-lo)/(hi-lo)}return fr*P0};
  for(let pv=0;pv<=70;pv+=0.5){if(raw(pv)>=d-1e-9)return `Pérdida de velocidad estimada: ≈ ${String(Math.max(pv,minPv)).replace('.',',')} % (${ml})${pv<PVLOW?' · por debajo del 10 % no hay datos: estimación fuera de lo estudiado':''}`}
  return `Pérdida de velocidad estimada: más del 60 % (${ml})`}
function ceBat(done,P0,limb){P0=N(P0);if(P0==null)return '';const d=N(done)!=null?Math.max(0,Math.min(P0,N(done))):null;const f=d!=null?d/P0:0;const e=pvEstTxt(limb,P0,d);
  return `<button type="button" class="bat${f>=0.85?' hi':''}" data-a="batInfo" data-t="${esc(e)}" title="${esc(e)}" aria-label="${d!=null?r1(d):'?'} de ${P0} repeticiones posibles. ${esc(e)}"><span class="batb"><span style="width:${Math.round(f*100)}%"></span></span><span class="batn"><b>${d!=null?r1(d):'?'}</b> de ${P0}</span></button>`}
A.batInfo=d=>{if(d.t)toast(d.t)};
const ph=v=>v==null||v===''?'':esc(String(v).replace('.',','));
itemRow=function(m,w,ib,it,date,actBlk){
  const bp=ib.replace(/\.items\.\d+$/,'');const blk=getP(P,bp)||{};const vars=actBlk?['ser','reps']:blkVars(blk.cat);const noInt=actBlk||it.role==='act';
  const E=effInt(m,w,it);const int=intOf(it);const cols=rowCols(vars,actBlk);const ncol=cols.length;const hor=blk.org==='horizontal';
  const nS=Math.max(1,N(it.ser)||1);const k=hor?null:selSer(blk);const off=k!=null&&!onSer(it,k);if(off)return '';const base=k==null?ib:`${ib}.sx.${k}`;const sx=k!=null?((it.sx||[])[k]||{}):{};
  const setc=key=>k!=null&&filled(sx[key])?' sxset':'';const val=key=>k==null?(it[key]??''):(sx[key]??'');
  const phV=key=>{if(k==null){const me=E.me;if(key==='rm')return me?N(me.ir&&me.ir[w]):null;if(key==='vmp')return me?N(me.vel&&me.vel[w]):null;if(key==='pv')return me?N(me.pv&&me.pv[w]):null;return null}return sv(it,null,key,E)};
  const dash='<td class="muted small c">—</td>';const c=ceOf(it,k,E);
  const sg=noInt||!vars.includes('load')?null:loadSug(m,w,{...it,mode:'vbt',rm:int==='rm'?N(sv(it,k,'rm',E)):null},date);
  let h=`<tr class="${off?'sxoff':''}"><td><select class="ti" data-b="${ib}.role">${Object.entries(ROLES).map(([kk,l])=>`<option value="${kk}" ${it.role===kk?'selected':''}>${l}</option>`).join('')}</select></td>
   <td><input class="ti xw" list="exList" data-b="${ib}.name" value="${esc(it.name)}">${planHint(m,w,it.name)}</td>`;
  if(!actBlk&&vars.includes('int'))h+=noInt?dash:`<td><div class="ints">${k==null?`<div class="seg mini">${segB('itInt',ib,'rm',int==='rm','%RM')}${segB('itInt',ib,'vmp',int==='vmp','VMP','Velocidad media propulsiva')}</div>`:`<span class="small muted">${int==='vmp'?'VMP':'%RM'}</span>`}
     ${int==='vmp'?`<span class="ce"><input class="ti${setc('vmp')}" inputmode="decimal" data-b="${base}.vmp" data-t="n" value="${esc(val('vmp'))}" placeholder="${ph(phV('vmp'))}" aria-label="VMP (m/s)"><span class="muted small">m/s</span></span>`
       :`<span class="ce"><input class="ti${setc('rm')}" inputmode="decimal" data-b="${base}.rm" data-t="n" value="${esc(val('rm'))}" placeholder="${ph(phV('rm'))}" aria-label="%RM">%</span>`}</div></td>`;
  if(!actBlk&&vars.includes('ctl')){if(noInt)h+=dash+dash;else{const pvE=N(sv(it,k,'pv',E));const lb=limbOf(it);
    h+=`<td><span class="ce"><input class="ti${setc('pv')}" inputmode="decimal" data-b="${base}.pv" data-t="n" value="${esc(val('pv'))}" placeholder="${ph(phV('pv'))}" aria-label="%PV">%</span></td>
      <td class="n calc" title="${c.P!=null?(c.auto!=null?'Repeticiones según el %PV (posibles con ese %RM)':'Repeticiones hechas (posibles con ese %RM)'):'Pon el %RM para ver las repeticiones posibles'}">${c.P!=null?ceBat(c.done,c.P,limbOf(it)):'<span class="small muted">—</span>'}</td>`}}
  if(vars.includes('ser')){const ot=offTxt(it);h+=k==null?`<td><input class="ti nr" style="min-width:3em" data-b="${ib}.ser" value="${esc(it.ser??'')}" aria-label="Series">${ot?`<div class="hint" title="Quitado de esas series en la vista por series">${esc(ot)}</div>`:''}</td>`:`<td class="n small">S${k+1}/${nS}</td>`}
  if(vars.includes('reps'))h+=`<td><input class="ti${setc('reps')}" style="min-width:4em" data-b="${base}.reps" value="${esc(val('reps'))}" placeholder="${ph(k==null?c.auto:sv(it,null,'reps',E))}" aria-label="Repeticiones"${c.auto!=null?' title="Calculadas con el %PV (puedes cambiarlas)"':''}></td>`;
  if(!actBlk&&vars.includes('load'))h+=noInt?dash:`<td><input class="ti${setc('load')}" style="min-width:5em" data-b="${base}.load" value="${esc(val('load'))}" placeholder="${k!=null&&filled(it.load)?ph(it.load):sg&&!sg.none?esc(r1(sg.kr)):'kg'}" aria-label="Carga">${sg?(sg.none?`<div class="hint">sin RM de «${esc(it.name)}»: haz un test (Rendimiento › Fuerza) o una autoevaluación</div>`:`<div class="hint">${esc(sg.txt)}${numLoad(val('load'))!==sg.kr?` <button class="btn sm ghost" style="min-height:26px;padding:0 6px" data-a="useLoad" data-p="${base}" data-v="${sg.kr}">Usar</button>`:''}</div>`):''}</td>`;
  [['tiempo','Tiempo','45 s'],['dist','Distancia','m'],['desc','Descanso',"1'"],['nota','Notas','']].forEach(([kk,l,p])=>{if(vars.includes(kk))h+=`<td><input class="ti" style="min-width:${kk==='nota'?'10em':'4.5em'}" data-b="${ib}.${kk}" value="${esc(it[kk]??'')}" placeholder="${p}" aria-label="${l}"></td>`});
  const canSx=k==null&&!noInt&&vars.includes('ser')&&nS>1;const sxOn=!!(P.ui.sxOpen&&P.ui.sxOpen[it.id]);const sxN=(it.sx||[]).filter(x=>x&&Object.entries(x).some(([kk,v])=>kk!=='repsAuto'&&filled(v))).length;
  if(canSx)h=h.replace('<td><input class="ti xw" list="exList"',`<td><button class="btn sm sxb ${sxN?'on':''}" data-a="sxTog" data-id="${esc(it.id)}" aria-expanded="${sxOn}" title="Ver y cambiar solo las series de este ejercicio${sxN?' · '+sxN+' con cambios':''}">${sxOn?'▾':'▸'} Series · ${nS}</button><input class="ti xw" list="exList"`);
  h+=`<td style="white-space:nowrap"><button class="btn sm ghost" data-a="itUp" data-p="${ib}" aria-label="Subir">↑</button>${k==null?`<button class="btn sm ghost" data-a="itDel" data-p="${ib}" aria-label="Quitar de todas las series" title="Quitar de todas las series">✕</button>`:`<button class="btn sm ghost" data-a="sxOff" data-p="${ib}" data-k="${k}" aria-label="Quitar solo de la serie ${k+1}" title="Quitar solo de la serie ${k+1}">✕</button>`}</td></tr>`;
  if(canSx&&sxOn){const ctl=vars.includes('ctl');
    h+=`<tr class="sxrow"><td colspan="${ncol}"><div class="sxbox"><div class="row sp"><b class="small">Series de «${esc(it.name||'ejercicio')}» · deja en blanco lo que no cambie</b>${sxN?`<button class="btn sm ghost" data-a="sxClear" data-p="${ib}">Quitar cambios por serie</button>`:''}</div>
     <table class="t sxt"><thead><tr><th>Serie</th><th>${int==='vmp'?'VMP (m/s)':'%RM'}</th>${ctl?'<th>%PV</th><th class="n">C.E.</th>':''}<th>Reps</th><th>Carga</th></tr></thead><tbody>
     ${[...Array(Math.min(20,nS)).keys()].map(kk=>{const s=(it.sx||[])[kk]||{};if(s.off)return `<tr class="sxoff"><td class="small"><b>S${kk+1}</b></td><td colspan="${ctl?5:3}" class="small muted">No se hace <button class="btn sm ghost" data-a="sxOn" data-p="${ib}" data-k="${kk}">Volver a poner</button></td></tr>`;const ck=ceOf(it,kk,E);const f=(key,w2,num)=>`<td><input class="ti${filled(s[key])?' sxset':''}" style="min-width:${w2}" data-b="${ib}.sx.${kk}.${key}" ${num?'data-t="n" inputmode="decimal"':''} value="${esc(s[key]??'')}" placeholder="${ph(sv(it,null,key,E))}"></td>`;
       return `<tr><td class="small"><b>S${kk+1}</b></td>${int==='vmp'?f('vmp','4em',1):f('rm','4em',1)}${ctl?f('pv','4em',1)+`<td class="n calc">${ck.P!=null?ceBat(ck.done,ck.P,limbOf(it)):'—'}</td>`:''}${f('reps','3.5em')}${f('load','5em')}</tr>`}).join('')}</tbody></table></div></td></tr>`}
  return nameExtras(h,isAdmin())};

/* ---------- secuencia del bloque ---------- */
const sxv=(it,k,key,E)=>{const s=(it.sx||[])[k]||{};if(s[key]!=null&&s[key]!=='')return s[key];return key==='rm'?E.rm:key==='vmp'?E.vmp:key==='pv'?E.pv:it[key]};
function serTxt(it,k,E){const int=intOf(it),ctl=ctlOf(it);const p=[];const r=sxv(it,k,'reps',E);if(r)p.push(r+' reps');const l=sxv(it,k,'load',E);if(l)p.push(/kg/i.test(l)?l:l+' kg');
  const iv=int==='vmp'?sxv(it,k,'vmp',E):sxv(it,k,'rm',E);if(iv!=null&&iv!=='')p.push(int==='vmp'?String(iv).replace('.',',')+' m/s':iv+' %RM');
  if(ctl==='pv'){const pv=sxv(it,k,'pv',E);if(pv!=null&&pv!=='')p.push('PV '+pv+' %')}if(ctl==='ce'&&E.rm!=null){const rp=repsPos(N(sxv(it,k,'rm',E)),it);if(rp)p.push(`C.E. ${r||'?'} de ${rp}`)}
  const sx=((it.sx||[])[k]||{});return {t:p.join(' · ')||'—',ch:Object.values(sx).some(v=>v!=null&&v!=='')}}
function seqHtml(b,m,w){const its=(b.items||[]).filter(i=>i.name);if(!its.length)return '';const rin=b.rIn||'',rout=b.rOut||'';const num=i=>'①②③④⑤⑥⑦⑧⑨⑩⑪⑫'[i]||(i+1)+'.';
  const R=(t,big)=>t?`<span class="rst ${big?'big':''}">⏱ ${esc(t)}${big?' <span class="small muted">'+(b.org==='horizontal'?'antes del siguiente ejercicio':'entre series')+'</span>':''}</span>`:'';
  if(b.org==='horizontal')return its.map((it,i)=>{const E=effInt(m,w,it);const ks=serIdx(it);const n=ks.length;
    return `<details class="seq" ${i===0?'open':''}><summary>${num(i)} <b>${esc(it.name)}</b> <span class="small muted">· ${n} serie${n!==1?'s':''}</span></summary><div class="seqline">${ks.map((k,j)=>{const s=serTxt(it,k,E);return `<span class="sq ${s.ch?'ch':''}"><b>S${k+1}</b> ${esc(s.t)}</span>${j<n-1?R(rin):''}`}).join('')}${i<its.length-1?R(rout,true):''}</div></details>`}).join('');
  const nS=Math.max(1,...its.map(it=>lastOn(it)));
  return [...Array(nS).keys()].map(k=>{const row=its.filter(it=>onSer(it,k));if(!row.length)return '';
    return `<details class="seq" ${k===0?'open':''}><summary><b>Serie ${k+1}</b> <span class="small muted">· ${row.length} ejercicio${row.length>1?'s':''}</span></summary><div class="seqline">${row.map((it,i)=>{const E=effInt(m,w,it);const s=serTxt(it,k,E);return `<span class="sq ${s.ch?'ch':''}">${num(its.indexOf(it))} <b>${esc(it.name)}</b> ${esc(s.t)}</span>${i<row.length-1?R(rin):''}`}).join('')}${k<nS-1?R(rout,true):''}</div></details>`}).join('')}

/* ---------- microciclo: cabeceras, mover bloques, tipos propios, secuencia ---------- */
A.blkDown=d=>{const {m,w}=curMicroWeek();mut(()=>{const a=m.micro[w].days[+d.d].blocks;const i=+d.i;if(i<a.length-1)[a[i],a[i+1]]=[a[i+1],a[i]]})};
{const _mc=V.microciclo;V.microciclo=()=>{let h=_mc();const m=selMeso();if(!m)return h;const w=P.ui.week;
  const tpl=document.createElement('template');tpl.innerHTML=h;const C=tpl.content;
  C.querySelectorAll('select[data-b$=".org"]').forEach(s=>{s.querySelectorAll('option').forEach(o=>{o.textContent=o.value==='vertical'?'Vertical':'Horizontal'});
    const bb=s.dataset.b.replace(/\.org$/,'');const b=getP(P,bb);const hd=s.closest('.blkhead');if(!b||!hd)return;
    const lin=hd.querySelector(`input[data-b="${bb}.rIn"]`);if(lin)lin.closest('label').firstChild.textContent=b.org==='horizontal'?'Desc. entre series':'Desc. entre ejercicios';
    const lout=hd.querySelector(`input[data-b="${bb}.rOut"]`);if(lout)lout.closest('label').firstChild.textContent=b.org==='horizontal'?'Desc. entre ejercicios':'Desc. entre series';
    if(b.org==='horizontal'&&!lout&&lin)lin.closest('label').insertAdjacentHTML('afterend',`<label class="f">Desc. entre ejercicios<input class="inp" style="width:7em" data-b="${bb}.rOut" value="${esc(b.rOut||'')}" placeholder="3'"></label>`)});
  C.querySelectorAll('button[data-a="blkUp"]').forEach(b=>{if(!b.nextElementSibling||b.nextElementSibling.dataset.a!=='blkDown')b.insertAdjacentHTML('afterend',`<button class="btn sm" data-a="blkDown" data-d="${b.dataset.d}" data-i="${b.dataset.i}" aria-label="Bajar bloque">↓</button>`)});
  C.querySelectorAll('.blk').forEach(blk=>{const add=blk.querySelector(':scope > button[data-a="itAdd"]');if(!add)return;const bb=add.dataset.p;const b=getP(P,bb);if(!b||b.cat==='autoeval')return;
    const tb=blk.querySelector('table.t');if(tb&&b.org!=='horizontal'&&b.id){const its=b.items||[];const nM=Math.max(1,...its.map(x=>lastOn(x)));if(selSer(b)!=null&&(selSer(b)>=nM||nM<2))P.ui.serSel[b.id]=null;
      const sc=tb.closest('.scroll')||tb;const bar=serBar(b,nM);if(bar)sc.insertAdjacentHTML('beforebegin',bar);const k=selSer(b);
      if(k!=null){const out=its.map((x,i)=>({x,i})).filter(o=>!onSer(o.x,k));
        if(out.length)sc.insertAdjacentHTML('afterend',`<div class="sxout"><span class="small muted">No están en la serie ${k+1}:</span>${out.map(o=>`<span class="sxo"><b class="small">${esc(o.x.name||'(sin nombre)')}</b><button class="btn sm ghost" data-a="sxOn" data-p="${bb}.items.${o.i}" data-k="${k}">+ Añadir a esta serie</button></span>`).join('')}</div>`)}}
    if(tb){const th=tb.querySelector('thead');if(th){const w2=document.createElement('template');w2.innerHTML=`<table>${theadFor(b.cat==='activacion'?['ser','reps']:blkVars(b.cat),b.cat==='activacion')}</table>`;th.replaceWith(w2.content.querySelector('thead'))}}
    if((b.items||[]).filter(i=>i.name).length&&b.cat!=='resistencia'&&b.id){const on=!!(P.ui.seqOpen&&P.ui.seqOpen[b.id]);
      add.insertAdjacentHTML('beforebegin',`<div class="seqwrap"><button class="btn sm ghost seqb" data-a="seqTog" data-id="${esc(b.id)}" aria-expanded="${on}">${on?'▾':'▸'} Ver la secuencia ${b.org==='horizontal'?'ejercicio a ejercicio':'por series'}</button>${on?`<div class="seqbox">${seqHtml(b,m,w)}</div>`:''}</div>`)}
    const tt=blk.querySelector('.blktitle');if(tt&&!CATS[b.cat])tt.textContent=tt.textContent.replace(/·\s*$/,'· Bloque')});
  const cust=tbCustom();if(cust.length)C.querySelectorAll('button[data-a="blkAdd"][data-v="flexibilidad"]').forEach(b=>{const row=b.parentElement;const last=[...row.querySelectorAll('button[data-a="blkAdd"]')].at(-1);
    last.insertAdjacentHTML('afterend',cust.map(t=>`<button class="btn sm tbadd" style="--tc:${esc(t.color)}" data-a="blkAdd" data-d="${b.dataset.d}" data-v="${esc(t.id)}">+ ${esc(t.nombre)}</button>`).join(''))});
  const tools=C.querySelector('button[data-a="copyFrom"]');if(tools&&isAdmin())tools.insertAdjacentHTML('afterend','<button class="btn" data-a="tbOpen">Tipos de bloque…</button>');
  return tpl.innerHTML}}

/* ---------- del plan al registro ---------- */
{const _lb=logBlocks;logBlocks=function(pl){const bl=_lb(pl);const m=pl.m,w=pl.w;
  bl.forEach(b=>(b.items||[]).forEach(it=>{if(it.role!=='act')syncItem(it,m,w);const E=effInt(m,w,it);const int=intOf(it);
    if(int==='rm'&&N(it.rm)==null&&E.rm!=null)it.rm=E.rm;if(int==='vmp'&&N(it.vmp)==null&&E.vmp!=null)it.vmp=E.vmp;if(N(it.pv)==null&&E.pv!=null)it.pv=E.pv;
    it.dReps=it.reps;const pp=repsPos(N(it.rm),it);if(pp!=null)it.ceT=pp;it.ceE=numLoad(it.reps);
    it.dRm=int==='rm'?N(it.rm):null;it.dVmp=int==='vmp'?N(it.vmp):null;it.dPv=N(it.pv);it.dCeE=N(it.ceE);it.dCeT=N(it.ceT)}));return bl}}
const sxTxt=s=>[filled(s.reps)?s.reps+' reps':'',filled(s.load)?s.load+' kg':'',filled(s.rm)?s.rm+' %RM':'',filled(s.vmp)?s.vmp+' m/s':'',filled(s.pv)?'PV '+s.pv+' %':''].filter(Boolean).join(' ');
const E0=it=>({rm:N(it.rm),vmp:N(it.vmp),pv:N(it.pv)});
planText=function(it){const p=[];const int=intOf(it);
  if(int==='vmp'&&N(it.vmp)!=null)p.push(String(N(it.vmp)).replace('.',',')+' m/s');else if(N(it.rm)!=null)p.push(N(it.rm)+' %RM');
  if(N(it.pv)!=null)p.push('PV '+N(it.pv)+' %');
  const ot=offTxt(it);if(filled(it.ser)){const ns=ot?serIdx(it).length:it.ser;p.push(ns+(it.reps?'×'+it.reps:' series')+(ot?` (${ot})`:''))}else if(it.reps)p.push(it.reps);
  if(it.load)p.push(/kg/i.test(it.load)?it.load:it.load+' kg');const c=ceOf(it,null,E0(it));if(c.P!=null&&it.role!=='act')p.push('C.E. '+ceTxt(c));
  ['tiempo','dist','desc'].forEach(k=>{if(it[k])p.push(it[k])});
  const sx=(it.sx||[]).map((s,k)=>s&&!s.off&&sxTxt(s)?`S${k+1}: ${sxTxt(s)}`:'').filter(Boolean);
  if(sx.length)p.push('('+sx.join('; ')+')');if(it.nota)p.push(it.nota);return p.join(' · ')||'—'};
/* lo planificado para una serie concreta */
function serPlan(it,k){if(sxOff(it,k))return 'No se hace en esta serie';const E=E0(it);const int=intOf(it);const p=[];const r=sv(it,k,'reps',E),l=sv(it,k,'load',E);
  const iv=int==='vmp'?sv(it,k,'vmp',E):sv(it,k,'rm',E);if(filled(iv))p.push(int==='vmp'?String(iv).replace('.',',')+' m/s':iv+' %RM');const pv=sv(it,k,'pv',E);if(filled(pv))p.push('PV '+pv+' %');
  if(filled(r))p.push(r+' reps');if(filled(l))p.push(/kg/i.test(l)?l:l+' kg');const c=ceOf(it,k,E);if(c.P!=null)p.push('C.E. '+ceTxt(c));return p.join(' · ')||'—'}

/* similitud: si hay series distintas (en el plan o en lo realizado), se compara el total */
const hasSx=A0=>(A0||[]).some(x=>x&&Object.entries(x).some(([k,v])=>k!=='repsAuto'&&filled(v)));
const hasOff=it=>(it.sx||[]).some(x=>x&&x.off);
function aggPlan(p){const n=N(p.ser);if(!n||!hasSx(p.sx))return p;const ks=serIdx(p,n);if(!ks.length)return {...p,ser:'0'};let rs=0,ls=0,lc=0;for(const k of ks){const s=(p.sx||[])[k]||{};const r=numLoad(filled(s.reps)?s.reps:p.reps);if(r==null)return hasOff(p)?{...p,ser:String(ks.length)}:p;rs+=r;const l=numLoad(filled(s.load)?s.load:p.load);if(l!=null){ls+=l;lc++}}
  const q=ks.length;return {...p,ser:String(q),reps:String(rs/q),load:lc?String(ls/lc):p.load,ceE:rs/q}}
function aggReal(l){const n=N(l.dSer);const r0=numLoad(l.dReps);if(!n||(!hasSx(l.dsx)&&!hasOff(l)))return r0!=null?{...l,dCeE:r0}:l;const ks=serIdx(l,n);if(!ks.length)return {...l,dSer:0};let rs=0,ls=0,lc=0;
  for(const k of ks){const s=(l.dsx||[])[k]||{};rs+=numLoad(filled(s.reps)?s.reps:l.dReps)||0;const d=N(filled(s.load)?s.load:l.dLoad);if(d!=null){ls+=d;lc++}}
  const q=ks.length;return {...l,dSer:q,dReps:String(rs/q),dLoad:lc?ls/lc:l.dLoad,dCeE:rs/q}}
{const _is=itemSim;itemSim=function(p,l,endu,date){return endu?_is(p,l,endu,date):_is(aggPlan(p),aggReal(l),endu,date)}}

/* ---------- registro: el plan fija %RM y C.E.; se apuntan repeticiones y carga (por serie si se quiere) ---------- */
A.dsxTog=d=>{P.ui.dsxOpen=P.ui.dsxOpen||{};P.ui.dsxOpen[d.id]=!P.ui.dsxOpen[d.id];touch('__meta');render()};
const coachEd=()=>typeof canEdit==='function'?canEdit():isAdmin();
{const _sc=sessCard;sessCard=function(date,si,s){const h=_sc(date,si,s);if(s.status==='skipped')return h;const tpl=document.createElement('template');tpl.innerHTML=h;let ch=false;
  tpl.content.querySelectorAll('table.t').forEach(tb=>{const th=tb.querySelector('thead');if(!th||!/Intensidad realizada/.test(th.textContent))return;
    const first=tb.querySelector('input[data-b$=".dSer"]');if(!first)return;const bb=first.dataset.b.replace(/\.items\.\d+\.dSer$/,'');const blk=getP(P,bb)||{};ch=true;
    const bv=blkVars(blk.cat);const hor=blk.org==='horizontal';let k=hor?null:selSer(blk);const ctlCol=bv.includes('ctl');const ncol=ctlCol?10:9;
    const nOf=it=>Math.max(1,N(it.dSer)||N(it.ser)||1);let nMax=1;const outL=[];
    tb.querySelectorAll('tbody tr input[data-b$=".dSer"]').forEach(x=>{const it=getP(P,x.dataset.b.replace(/\.dSer$/,''));if(it)nMax=Math.max(nMax,lastOn(it,nOf(it)))});
    if(k!=null&&(k>=nMax||nMax<2)){P.ui.serSel[blk.id]=null;k=null}
    th.innerHTML=`<tr><th class="c">Hecho</th><th>Ejercicio</th><th>Planificado${k!=null?` · serie ${k+1}`:''}</th><th>Intensidad</th>${ctlCol?'<th>%PV</th><th class="n" title="Carácter del esfuerzo: repeticiones hechas (posibles)">C.E.</th>':'<th></th>'}<th class="n">Series</th><th>Reps</th><th class="n">Carga kg</th><th></th></tr>`;
    tb.querySelectorAll('tbody tr').forEach(tr=>{const ser=tr.querySelector('input[data-b$=".dSer"]');if(!ser)return;const ib=ser.dataset.b.replace(/\.dSer$/,'');const it=getP(P,ib);if(!it)return;
      const tds=[...tr.children];if(tds.length<8)return;const [tH,tE,tP,tS,tR,tL,tI,tA]=tds;const noInt=it.role==='act';const int=bv.includes('int')?intOf(it):'';
      const n=nOf(it);const E=E0(it);const off=k!=null&&!onSer(it,k,n);if(off){outL.push(it.name||'(sin nombre)');tr.remove();return}const ds=k!=null?((it.dsx||[])[k]||{}):{};
      const realReps=k==null?it.dReps:(filled(ds.reps)?ds.reps:it.dReps);const P0=repsPos(N(it.dRm)??N(sv(it,k,'rm',E)),it)??N(it.dCeT);
      tP.textContent=k==null?planText(it):serPlan(it,k);
      const ti=document.createElement('td'),tp=document.createElement('td'),tc=document.createElement('td');
      if(noInt||off||(!int&&!ctlCol)){[ti,tp,tc].forEach(x=>{x.className='muted small c';x.textContent='—'})}
      else{const iv=int==='vmp'?sv(it,k,'vmp',E):sv(it,k,'rm',E);const ed=coachEd()&&k==null;
        ti.innerHTML=!int?'<span class="muted">—</span>':ed?(int==='vmp'?`<span class="ce"><input class="ti" inputmode="decimal" data-b="${ib}.dVmp" data-t="n" value="${esc(it.dVmp??'')}" placeholder="${esc(it.vmp??'')}" aria-label="VMP realizada (m/s)"><span class="muted small">m/s</span></span>`
            :`<span class="ce"><input class="ti" inputmode="decimal" data-b="${ib}.dRm" data-t="n" value="${esc(it.dRm??'')}" placeholder="${esc(it.rm??'')}" aria-label="%RM realizado">%</span>`)
          :`<span class="fixv" title="Lo fija tu entrenador">${filled(iv)?(int==='vmp'?esc(String(iv).replace('.',','))+' m/s':esc(iv)+' %RM'):'—'}</span>`;
        if(ctlCol){const pvp=sv(it,k,'pv',E);const pb=k==null?`${ib}.dPv`:`${ib}.dsx.${k}.pv`;const pvv=k==null?it.dPv:ds.pv;
          tp.innerHTML=`<span class="ce"><input class="ti" inputmode="decimal" data-b="${pb}" data-t="n" value="${esc(pvv??'')}" placeholder="${esc(pvp??'')}" aria-label="%PV realizada">%</span>`;
          tc.className='n calc';tc.innerHTML=P0!=null?ceBat(filled(realReps)?numLoad(realReps):null,P0,limbOf(it)):'—'}}
      if(k==null){const ot=offTxt(it,n);if(ot)tS.insertAdjacentHTML('beforeend',`<div class="hint">${esc(ot)}</div>`)}
      if(k!=null){tS.className='n small';tS.textContent=`S${k+1}/${n}`;
        tR.innerHTML=`<input class="ti${filled(ds.reps)?' sxset':''}" style="min-width:4em" data-b="${ib}.dsx.${k}.reps" value="${esc(ds.reps??'')}" placeholder="${esc(sv(it,k,'reps',E)??it.dReps??'')}" aria-label="Repeticiones de la serie ${k+1}">`;
        if(!noInt)tL.innerHTML=`<input class="ti nr${filled(ds.load)?' sxset':''}" inputmode="decimal" data-b="${ib}.dsx.${k}.load" data-t="n" value="${esc(ds.load??'')}" placeholder="${esc(numLoad(sv(it,k,'load',E))??it.dLoad??'')}" aria-label="Carga de la serie ${k+1}">`}
      const canSx=hor&&!noInt&&n>1;const open=!!(P.ui.dsxOpen&&P.ui.dsxOpen[it.id]);
      if(canSx)tA.insertAdjacentHTML('afterbegin',`<button class="btn sm ghost sxb ${hasSx(it.dsx)?'on':''}" data-a="dsxTog" data-id="${esc(it.id)}" aria-expanded="${open}" title="Ver y apuntar cada serie">${open?'▾':'▸'} series</button>`);
      tI.remove();tr.innerHTML='';[tH,tE,tP,ti].concat(ctlCol?[tp,tc]:[tp]).concat([tS,tR,tL,tA]).forEach(x=>tr.appendChild(x));
      if(canSx&&open){const rows=[...Array(Math.min(20,n)).keys()].map(kk=>{if(sxOff(it,kk))return `<tr class="sxoff"><td class="small"><b>S${kk+1}</b></td><td colspan="${ctlCol?5:3}" class="small muted">No se hace en esta serie</td></tr>`;const d=(it.dsx||[])[kk]||{};const rr=filled(d.reps)?d.reps:it.dReps;
          return `<tr><td class="small"><b>S${kk+1}</b></td><td class="small muted">${esc(serPlan(it,kk))}</td>${ctlCol?`<td><span class="ce"><input class="ti" inputmode="decimal" data-b="${ib}.dsx.${kk}.pv" data-t="n" value="${esc(d.pv??'')}" placeholder="${esc(sv(it,kk,'pv',E)??'')}" aria-label="%PV serie ${kk+1}">%</span></td><td class="n calc">${repsPos(N(sv(it,kk,'rm',E)),it)!=null?ceBat(filled(rr)?numLoad(rr):null,repsPos(N(sv(it,kk,'rm',E)),it),limbOf(it)):'—'}</td>`:''}
            <td><input class="ti${filled(d.reps)?' sxset':''}" style="min-width:3.5em" data-b="${ib}.dsx.${kk}.reps" value="${esc(d.reps??'')}" placeholder="${esc(sv(it,kk,'reps',E)??it.dReps??'')}" aria-label="Repeticiones serie ${kk+1}"></td>
            <td><input class="ti nr${filled(d.load)?' sxset':''}" inputmode="decimal" data-b="${ib}.dsx.${kk}.load" data-t="n" value="${esc(d.load??'')}" placeholder="${esc(numLoad(sv(it,kk,'load',E))??it.dLoad??'')}" aria-label="Carga serie ${kk+1}"></td></tr>`}).join('');
        tr.insertAdjacentHTML('afterend',`<tr class="sxrow"><td colspan="${ncol}"><div class="sxbox"><b class="small">Series de «${esc(it.name||'ejercicio')}» · lo que dejes en blanco es lo general</b><table class="t sxt"><thead><tr><th>Serie</th><th>Planificado</th>${ctlCol?'<th>%PV</th><th class="n">C.E.</th>':''}<th>Reps</th><th>Carga kg</th></tr></thead><tbody>${rows}</tbody></table></div></td></tr>`)}});
    if(!hor&&blk.id){const sc=tb.closest('.scroll')||tb;const bar=serBar(blk,nMax);if(bar)sc.insertAdjacentHTML('beforebegin',bar);
      if(k!=null&&outL.length)sc.insertAdjacentHTML('afterend',`<div class="sxout"><span class="small muted">No están en la serie ${k+1}: ${outL.map(esc).join(' · ')}</span></div>`)}});
  return ch?tpl.innerHTML:h}}
