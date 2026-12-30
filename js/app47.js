/* ASCENDR 6.02 · curvas fuerza-tiempo de VALD (archivo de datos brutos de ForceDecks) y notas de cada prueba */
/*FT-PURE-START*/
const FT_G=9.81;
/* lee el «ForceDecks Raw Data Export»: cabecera clave,valor; una línea en blanco; Time,Left,Right con coma decimal */
function ftParse(txt,fname){txt=String(txt||'').replace(/^\uFEFF/,'');
  if(!/^ForceDecks Raw Data Export/i.test(txt))throw new Error('No es un archivo de datos brutos de ForceDecks.');
  const lines=txt.split(/\r?\n/);const H={};let i=1;
  const num=s=>{const v=parseFloat(String(s).replace(/"/g,'').trim().replace(',','.'));return Number.isFinite(v)?v:null};
  for(;i<lines.length;i++){const ln=lines[i];if(/^Time\s*,/i.test(ln))break;if(!ln.trim())continue;const k=ln.indexOf(',');if(k>0)H[ln.slice(0,k).trim().toLowerCase()]=ln.slice(k+1).trim()}
  if(i>=lines.length)throw new Error('El archivo no tiene la tabla Time, Left, Right.');
  const hz=num(H.frequency)||500,peso=num(H.weight);
  const rd=String(H['recording date']||'').replace(/"/g,'').match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  const L=[],R=[];
  for(i++;i<lines.length;i++){const ln=lines[i];if(!ln)continue;const c=ln.replace(/"(-?\d+),(\d+)"/g,'$1.$2').split(',');if(c.length<3)continue;const l=parseFloat(c[1]),r=parseFloat(c[2]);if(!Number.isFinite(l)||!Number.isFinite(r))continue;L.push(l);R.push(r)}
  if(L.length<hz)throw new Error('El registro es demasiado corto.');
  const fn=String(fname||'');const tipo=/counter.?movement|\bcmj\b/i.test(fn)?'CMJ':/mid.?thigh|\bimtp\b/i.test(fn)?'IMTP':null;
  return {hz,peso,fecha:rd?rd[1]:null,hora:rd?rd[2]+':'+rd[3]:'',reg:rd?`${rd[1]}T${rd[2]}:${rd[3]}:${rd[4]||'00'}`:null,tipo,L,R}}
const ftMed=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
const ftSd=a=>{if(a.length<2)return 0;const m=a.reduce((s,x)=>s+x,0)/a.length;return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1))};
/* tramos donde cond(i) se cumple, uniendo huecos cortos */
function ftRuns(n,cond,gap){const out=[];let s=-1;for(let i=0;i<n;i++){if(cond(i)){if(s<0)s=i}else if(s>=0){out.push([s,i-1]);s=-1}}if(s>=0)out.push([s,n-1]);
  const m=[];for(const r of out){const p=m.at(-1);if(p&&r[0]-p[1]<=gap)p[1]=r[1];else m.push([...r])}return m}
/* peso corporal (N) y su ruido: tramo de 1 s más estable con carga */
function ftQuiet(F,hz,from,to){let best=null;const w=hz;for(let s=Math.max(0,from);s+w<=Math.min(F.length,to);s+=hz>>2){const seg=F.slice(s,s+w);const m=seg.reduce((a,x)=>a+x,0)/w;if(m<200)continue;const sd=ftSd(seg);if(!best||sd<best.sd)best={m,sd,s}}return best}
function ftCrop(L,R,a,b){a=Math.max(0,a);b=Math.min(L.length-1,b);return {a,l:L.slice(a,b+1).map(Math.round),r:R.slice(a,b+1).map(Math.round)}}
/* CMJ: un salto = despegue (fuerza < 30 N durante 0,15–1,2 s) seguido de aterrizaje; se descarta bajarse de la plataforma */
function ftCMJ(d){const {L,R,hz}=d;const F=L.map((x,i)=>x+R[i]);const n=F.length;const W=d.peso?d.peso*FT_G:null;
  const fl=ftRuns(n,i=>F[i]<30,Math.round(.01*hz)).filter(([s,e])=>{const t=(e-s+1)/hz;return t>=.15&&t<=1.2&&s>hz*.5&&e<n-1&&Math.max(...F.slice(e+1,Math.min(n,e+1+Math.round(.3*hz))))>F[s-Math.round(.5*hz)]*1.2});
  const reps=[];let prevEnd=0;
  fl.forEach(([to,ld0])=>{const ld=ld0+1;
    const q=ftQuiet(F,hz,prevEnd,to-Math.round(1.2*hz))||ftQuiet(F,hz,0,to);if(!q&&!W)return;const bw=W||q.m,thr=Math.max(5*(q?q.sd:4),20);
    const w0=Math.max(prevEnd,to-Math.round(1.5*hz));let mn=w0;for(let i=w0;i<to-Math.round(.05*hz);i++)if(F[i]<F[mn])mn=i;
    let on=mn;while(on>prevEnd&&F[on]<bw-thr)on--;on=Math.max(prevEnd,on-Math.round(.03*hz));
    const m=bw/FT_G;let v=0,ub=-1,pr=-1;for(let i=on;i<to;i++){v+=(F[i]-bw)/m/hz;if(ub<0&&i>mn&&F[i]>=bw)ub=i;if(ub>=0&&pr<0&&v>=0)pr=i}
    const tf=(ld-to)/hz,hft=FT_G*tf*tf/8,h=v>0?v*v/2/FT_G:null;
    const c=ftCrop(L,R,on-Math.round(.5*hz),ld+hz);
    reps.push({n:reps.length+1,t0:+(c.a/hz).toFixed(3),bw:Math.round(bw),on:on-c.a,ub:ub<0?null:ub-c.a,pr:pr<0?null:pr-c.a,to:to-c.a,ld:ld-c.a,h:h==null?null:+h.toFixed(4),hft:+hft.toFixed(4),ct:+((to-on)/hz).toFixed(3),pk:Math.round(Math.max(...F.slice(on,to))),ok:true,l:c.l,r:c.r});prevEnd=ld+Math.round(.5*hz)});
  return reps}
/* IMTP: un tirón = fuerza > 1,8 × peso durante ≥ 0,3 s; el inicio, cuando sale de la pretensión previa (su media + 5 DE del pesaje, mín. 20 N);
   menos de 1,5 s por encima de la pretensión = tirón corto o abortado (no válido; se puede cambiar) */
function ftIMTP(d){const {L,R,hz}=d;const F=L.map((x,i)=>x+R[i]);const n=F.length;
  const q0=ftQuiet(F,hz,0,n);const W=d.peso?d.peso*FT_G:q0?q0.m:null;if(!W)return [];
  const segs=ftRuns(n,i=>F[i]>1.8*W,Math.round(.2*hz)).filter(([s,e])=>(e-s+1)/hz>=.3);const reps=[];let prevEnd=0;
  const thr=Math.max(5*(q0?q0.sd:4),20);
  segs.forEach(([s,e])=>{const wa=Math.max(prevEnd,s-Math.round(.7*hz)),wb=Math.max(wa+1,s-Math.round(.4*hz));const base=F.slice(wa,wb);
    const bm=base.reduce((a,x)=>a+x,0)/base.length;let on=s;while(on>wa&&F[on-1]>bm+thr)on--;
    let en=e;while(en<n-1&&F[en]>bm+thr)en++;
    let pk=on;for(let i=on;i<=en;i++)if(F[i]>F[pk])pk=i;const at=ms=>{const j=on+Math.round(ms/1000*hz);return j<=en?Math.round(F[j]):null};
    const c=ftCrop(L,R,on-Math.round(.5*hz),Math.min(en+Math.round(.5*hz),on+Math.round(7*hz)));
    reps.push({n:reps.length+1,t0:+(c.a/hz).toFixed(3),bw:Math.round(W),pre:Math.round(bm),on:on-c.a,pki:pk-c.a,fin:Math.min(en,c.a+c.l.length-1)-c.a,dur:+((e-s)/hz).toFixed(2),pk:Math.round(F[pk]),f100:at(100),f200:at(200),ok:(e-s)/hz>=1.5,l:c.l,r:c.r});prevEnd=en});
  return reps}
function ftDetect(d){let tipo=d.tipo;let reps=tipo==='IMTP'?ftIMTP(d):tipo==='CMJ'?ftCMJ(d):null;
  if(!reps){const c=ftCMJ(d);if(c.length){tipo='CMJ';reps=c}else{tipo='IMTP';reps=ftIMTP(d)}}
  return {tipo,reps}}
/* la representativa es la válida más cercana a la media del día; la mejor, la de más altura o fuerza */
function ftPick(tipo,reps,ok){const val=x=>tipo==='CMJ'?x.h:x.pk;const v=reps.map((x,i)=>({i,v:val(x),ok:ok?ok[i]!==false:x.ok})).filter(x=>x.ok&&x.v!=null);
  if(!v.length)return {rep:null,best:null};const m=v.reduce((s,x)=>s+x.v,0)/v.length;
  return {rep:v.reduce((a,b)=>Math.abs(b.v-m)<Math.abs(a.v-m)?b:a).i,best:v.reduce((a,b)=>b.v>a.v?b:a).i}}
/*FT-PURE-END*/
/* ---------- importación: archivo bruto → repeticiones recortadas ---------- */
const FTC={},FTQ=new Set();DLAB.valdFt='Curvas de VALD';
function ftPrep(txt,name){try{const f=ftParse(txt,name);const d=ftDetect(f);if(!d.reps.length)throw new Error(d.tipo==='CMJ'?'no se ha encontrado ningún salto completo.':'no se ha encontrado ningún tirón.');
    const persona=String(name||'').replace(/\.[a-z]+$/i,'').split('-')[0].replace(/_/g,' ').trim();
    return {name,persona,tipo:d.tipo,hz:f.hz,peso:f.peso,fecha:f.fecha,hora:f.hora,reg:f.reg,reps:d.reps}}
  catch(e){return {name,err:e.message||String(e)}}}
const ftSum=(tp,r)=>tp==='CMJ'?{h:r.h,ct:r.ct}:{pk:r.pk,dur:r.dur};
function ftRepLab(tp,s){return tp==='CMJ'?(s.h!=null?valdNum(s.h*100,1)+' cm':'—'):valdNum(s.pk,0)+' N'}
function ftPreviewHtml(raws){const ex=new Set((P.valdFt||[]).map(x=>x.tipo+'|'+x.reg));
  return `<h3 style="margin-top:12px">Curvas fuerza-tiempo</h3><div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Hora</th><th>Test</th><th class="n">Repeticiones</th><th>Estado</th></tr></thead><tbody>${raws.map(r=>{const v=r.reps.filter(x=>x.ok).length;return `<tr><td>${esc(fmtDY(r.fecha))}</td><td>${esc(r.hora||'—')}</td><td>${esc(r.tipo)}</td><td class="n">${v}${v!==r.reps.length?` de ${r.reps.length}`:''}</td><td>${ex.has(r.tipo+'|'+r.reg)?'<span class="tag st-swapped">Actualiza</span>':'<span class="tag st-done">Nueva</span>'}</td></tr>`}).join('')}</tbody></table></div>
   ${raws.map(r=>{const d=r.reps.filter(x=>!x.ok);return d.length?`<p class="small" style="margin:6px 0 0;color:var(--warn)">${esc(r.tipo)} ${esc(fmtDY(r.fecha))}: ${d.map(x=>`la repetición ${x.n} dura ${valdNum(x.dur,1)} s por encima de 1,8 × peso y no se cuenta (tirón corto o abortado)`).join('; ')}. Puedes contarla después.</p>`:''}).join('')}
   <p class="small muted">Se guardan todas las repeticiones detectadas${raws.some(r=>r.tipo==='CMJ')?' (en el CMJ se descarta bajarse de la plataforma)':''}. Cada curva se enlaza con el test del mismo tipo, día y hora (± 3 min) cuando su CSV de resultados está importado.</p>`}
function ftIndex(raws){P.valdFt=P.valdFt||[];raws.forEach(r=>{const o=P.valdFt.find(x=>x.tipo===r.tipo&&x.reg===r.reg);const id=o?o.id:uid();r.id=id;
  const e={id,tipo:r.tipo,fecha:r.fecha,hora:r.hora,reg:r.reg,hz:r.hz,n:r.reps.length,ok:r.reps.map(x=>x.ok),s:r.reps.map(x=>ftSum(r.tipo,x))};
  if(o)Object.assign(o,e);else P.valdFt.push(e);FTC[id]=r.reps})}
async function ftUpload(raws){if(!sb)return;for(const r of raws){try{const v=ftRecOf({tipo:r.tipo,fecha:r.fecha,hora:r.hora});
    const {error}=await sb.from('vald_curvas').upsert({id:r.id,deportista_id:S.active,vald_id:v?v.id:null,tipo:r.tipo,registrado:new Date(r.reg).toISOString(),hz:r.hz,peso:r.peso,reps:r.reps});if(error)throw error}
  catch(e){console.error(e);setSt('No se pudo guardar la curva del '+r.tipo+' en el servidor')}}}
async function ftLoad(id){if(FTC[id]||!sb)return;try{const {data,error}=await sb.from('vald_curvas').select('reps').eq('id',id).maybeSingle();if(error)throw error;if(data)FTC[id]=data.reps}catch(e){console.error(e)}}
function ftNeed(id){if(FTC[id]||FTQ.has(id))return;FTQ.add(id);Promise.resolve(ftLoad(id)).then(()=>{if(FTC[id])render()})}
const ftMin=h=>{const m=String(h||'').match(/^(\d{1,2}):(\d{2})/);return m?+m[1]*60+ +m[2]:null};
const ftSame=(a,b)=>String(a.tipo).toUpperCase()===String(b.tipo).toUpperCase()&&a.fecha===b.fecha&&(ftMin(a.hora)==null||ftMin(b.hora)==null||Math.abs(ftMin(a.hora)-ftMin(b.hora))<=3);
function ftOf(rec){return (P.valdFt||[]).find(c=>ftSame(c,rec))||null}
function ftRecOf(c){return (P.vald||[]).find(v=>ftSame(c,v))||null}
A.ftDel=d=>{const x=(P.valdFt||[]).find(c=>c.id===d.id);if(!x)return;confirmM('Eliminar curva de VALD',`Se eliminará la curva del ${x.tipo} del ${fmtDY(x.fecha)}${x.hora?' a las '+x.hora:''}. Las métricas del CSV no se tocan.`,()=>{mut(()=>{P.valdFt=P.valdFt.filter(c=>c.id!==d.id)});delete FTC[d.id];if(sb)sb.from('vald_curvas').delete().eq('id',d.id).then(({error})=>{if(error){console.error(error);setSt('No se pudo borrar la curva del servidor')}})})};
A.ftMode=d=>{P.ui['ftMode:'+d.k]=d.v;touch();render()};
A.ftCh=d=>{P.ui['ftCh:'+d.k]=d.v;touch();render()};
A.ftZoom=d=>{P.ui['ftZoom:'+d.k]=d.v;Object.keys(FTZ).forEach(k=>delete FTZ[k]);touch();render()};
A.ftOk=d=>{const x=(P.valdFt||[]).find(c=>c.id===d.id);const i=+d.i;if(!x||!(i>=0&&i<x.n))return;mut(()=>{x.ok[i]=x.ok[i]===false})};
function ftRegs(){const FL=[...(P.valdFt||[])].sort((a,b)=>String(b.reg).localeCompare(String(a.reg)));if(!FL.length)return '';
  return `<h3 style="margin-top:12px">Curvas fuerza-tiempo</h3><div class="scroll"><table class="t"><thead><tr><th>Fecha</th><th>Hora</th><th>Test</th><th class="n">Rep. válidas</th><th>CSV</th><th></th></tr></thead><tbody>${FL.map(x=>`<tr><td>${esc(fmtDY(x.fecha))}</td><td>${esc(x.hora||'—')}</td><td>${esc(x.tipo)}</td><td class="n">${x.ok.filter(v=>v!==false).length} de ${x.n}</td><td>${ftRecOf(x)?'<span class="tag st-done">Enlazada</span>':'<span class="small muted">Falta</span>'}</td><td><button class="btn sm ghost" data-a="ftDel" data-id="${x.id}" aria-label="Eliminar la curva del ${esc(x.tipo)} del ${esc(fmtDY(x.fecha))}">✕</button></td></tr>`).join('')}</tbody></table></div>`}
/* ---------- gráfica ---------- */
const FT_COL=['#0072B2','#E69F00','#009E73','#CC79A7','#56B4E9','#D55E00'],FT_L='#0072B2',FT_R='#E69F00';
function ftBucket(ys,x0,step,W){const n=ys.length,per=Math.max(1,Math.floor(n/Math.max(50,W)));const out=[];
  for(let i=0;i<n;i+=per){let a=i,b=i;for(let j=i;j<Math.min(n,i+per);j++){if(ys[j]<ys[a])a=j;if(ys[j]>ys[b])b=j}for(const k of a<b?[a,b]:a>b?[b,a]:[a])out.push([x0+k*step,ys[k]])}return out}
function ftNice(mx){const raw=mx/5,p=10**Math.floor(Math.log10(raw)),m=raw/p;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p}
/* gráfica con zoom: arrastra para seleccionar una zona (tiempo y, si el recuadro tiene altura, fuerza); doble clic o «Quitar zoom» vuelve */
const FTZ={},FTP={};
function ftDraw(el,cfg){let G=null;const fig=el.parentNode,rb=fig&&fig.querySelector('.ftzr');
  /* lectura en un instante: línea vertical, punto y N de cada serie (fija al tocar o hacer clic; con ratón, también al pasar el cursor) */
  const rd=tp_=>{if(!G||tp_==null||tp_<G.xs[0]||tp_>G.xs[1])return '';const {W,H,t,b,r,X,Y}=G;const px=X(tp_);const rows=[`${valdNum(tp_,3)} s`];let g=`<line x1="${px}" x2="${px}" y1="${t}" y2="${H-b}" stroke="var(--ink)" stroke-width="1"/>`;
      cfg.series.forEach(s=>{const i=Math.max(0,Math.min(s.y.length-1,Math.round((tp_-s.x0)/s.dt)));const v=s.y[i];if(tp_<s.x0||tp_>s.x0+(s.y.length-1)*s.dt)return;g+=`<circle cx="${px}" cy="${Y(v)}" r="3.5" fill="${s.c}" stroke="var(--bg)" stroke-width="1"/>`;rows.push([s.c,`${s.n}: ${valdNum(v,0)} N`])});
      const bw=Math.max(...rows.map(r=>(typeof r==='string'?r:r[1]).length))*6.6+18,bh=rows.length*15+8,bx=px+8+bw>W-r?px-8-bw:px+8,by=t+4;
      return g+`<g class="ftread"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="var(--card,var(--bg))" stroke="var(--line)"/>${rows.map((r,k)=>typeof r==='string'?`<text x="${bx+8}" y="${by+15}" font-size="12" font-weight="600" fill="var(--ink)">${esc(r)}</text>`:`<circle cx="${bx+11}" cy="${by+11+k*15}" r="4" fill="${r[0]}"/><text x="${bx+19}" y="${by+15+k*15}" font-size="12" fill="var(--ink)">${esc(r[1])}</text>`).join('')}</g>`};
  const draw=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;const l=52,r=12,t=22,b=30;const z=FTZ[cfg.key];
    const xs=z?z.x:cfg.x;let y0=0,y1;if(z&&z.y){[y0,y1]=z.y}else{let mx=0;cfg.series.forEach(s=>{const i0=Math.max(0,Math.floor((xs[0]-s.x0)/s.dt)),i1=Math.min(s.y.length-1,Math.ceil((xs[1]-s.x0)/s.dt));for(let i=i0;i<=i1;i++)if(s.y[i]>mx)mx=s.y[i]});y1=(mx||cfg.ymax)*1.08}
    const X=v=>l+(v-xs[0])/(xs[1]-xs[0])*(W-l-r),Y=v=>H-b-(v-y0)/(y1-y0)*(H-t-b);G={W,H,l,r,t,b,xs,y0,y1,X,Y};
    let g=`<defs><clipPath id="${el.id}C"><rect x="${l}" y="${t}" width="${W-l-r}" height="${H-t-b}"/></clipPath></defs>`;const ys=ftNice(y1-y0);
    for(let v=Math.ceil(y0/ys)*ys;v<=y1;v+=ys)g+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text class="ax" x="${l-6}" y="${Y(v)+4}" text-anchor="end">${valdNum(v,0)}</text>`;
    const xr=xs[1]-xs[0],xstep=xr>4?1:xr>1.6?.5:xr>.8?.25:xr>.3?.1:xr>.12?.05:.01;for(let v=Math.ceil(xs[0]/xstep)*xstep;v<=xs[1]+1e-9;v+=xstep)g+=`<text class="ax" x="${X(v)}" y="${H-b+16}" text-anchor="middle">${valdNum(v,xstep<.05?2:xstep<1?2:0)}</text>`;
    g+=`<text class="ax" x="${W-r}" y="${H-2}" text-anchor="end">s</text><text class="ax" x="4" y="12">N</text><g clip-path="url(#${el.id}C)">`;
    (cfg.bands||[]).forEach((bd,k)=>{const a=X(Math.max(xs[0],bd[0])),zz=X(Math.min(xs[1],bd[1]));if(zz<=a)return;g+=`<rect x="${a}" y="${t}" width="${zz-a}" height="${H-t-b}" fill="var(--blue)" fill-opacity="${k%2?.05:.12}"><title>${esc(bd[2])}: ${valdNum(bd[1]-bd[0],2)} s</title></rect>`;if(zz-a>bd[2].length*6.2)g+=`<text class="ax" x="${(a+zz)/2}" y="${t+12}" text-anchor="middle">${esc(bd[2])}</text>`});
    if(cfg.bw&&cfg.bw>y0&&cfg.bw<y1)g+=`<line x1="${l}" x2="${W-r}" y1="${Y(cfg.bw)}" y2="${Y(cfg.bw)}" stroke="var(--mut)" stroke-dasharray="4 4"/><text class="ax" x="${W-r-2}" y="${Y(cfg.bw)-4}" text-anchor="end">Peso</text>`;
    (cfg.vl||[]).forEach((v,k)=>{if(v.x<xs[0]||v.x>xs[1])return;g+=`<line x1="${X(v.x)}" x2="${X(v.x)}" y1="${t}" y2="${H-b}" stroke="var(--mut)" stroke-dasharray="2 3"/><text class="ax" x="${X(v.x)+3}" y="${t+10+k*13}">${esc(v.l)}</text>`});
    cfg.series.forEach(s=>{const i0=Math.max(0,Math.floor((xs[0]-s.x0)/s.dt)-1),i1=Math.min(s.y.length-1,Math.ceil((xs[1]-s.x0)/s.dt)+1);const pts=ftBucket(s.y.slice(i0,i1+1),s.x0+i0*s.dt,s.dt,W-l-r);
      g+=`<polyline points="${pts.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="${s.c}" stroke-width="${s.w||1.8}" stroke-linejoin="round"${s.dash?` stroke-dasharray="${s.dash}"`:''}><title>${esc(s.n)}</title></polyline>`});
    (cfg.dots||[]).forEach(d=>{if(d.x<xs[0]||d.x>xs[1]||d.y<y0||d.y>y1)return;g+=`<circle cx="${X(d.x)}" cy="${Y(d.y)}" r="4" fill="${d.c||'var(--ink)'}"><title>${esc(d.l)}</title></circle>${d.lab?`<text class="ax" x="${X(d.x)+(X(d.x)>W-90?-6:6)}" y="${Y(d.y)-6}" text-anchor="${X(d.x)>W-90?'end':'start'}">${esc(d.lab)}</text>`:''}`});
    g+=`<g class="ftpin" pointer-events="none">${rd(FTP[cfg.key])}</g><g class="fthov" pointer-events="none"></g>`;
    el.innerHTML=g+`</g><rect class="ftsel" x="0" y="0" width="0" height="0" fill="var(--blue)" fill-opacity=".15" stroke="var(--blue)" stroke-dasharray="3 3" style="display:none"/>`;
    if(rb)rb.style.display=z?'':'none'};
  const pt=e=>{const q=el.getBoundingClientRect();return [e.clientX-q.left,e.clientY-q.top]};const inv=([px,py])=>[G.xs[0]+(px-G.l)/(G.W-G.l-G.r)*(G.xs[1]-G.xs[0]),G.y0+(G.H-G.b-py)/(G.H-G.t-G.b)*(G.y1-G.y0)];
  let st=null;el.style.touchAction='pan-y';el.style.cursor='crosshair';el.style.userSelect=el.style.webkitUserSelect='none';['selectstart','dragstart'].forEach(t=>el.addEventListener(t,e=>e.preventDefault()));
  el.addEventListener('pointerdown',e=>{if(!G||e.button>0)return;const p=pt(e);if(p[0]<G.l||p[0]>G.W-G.r||p[1]<G.t||p[1]>G.H-G.b)return;hov(null);st={p,e:p};try{el.setPointerCapture(e.pointerId)}catch(_){}});
  let hq=null,hraf=0;const hov=tt=>{hq=tt;if(hraf)return;hraf=requestAnimationFrame(()=>{hraf=0;const h=el.querySelector('.fthov'),pn=el.querySelector('.ftpin');if(!h)return;const s_=hq!=null?rd(hq):'';h.innerHTML=s_;if(pn)pn.style.display=s_?'none':''})};
  el.addEventListener('pointerleave',()=>hov(null));
  el.addEventListener('pointermove',e=>{if(!st){if(e.pointerType!=='mouse'||!G)return;const p=pt(e);hov(p[0]>=G.l&&p[0]<=G.W-G.r&&p[1]>=G.t&&p[1]<=G.H-G.b?inv(p)[0]:null);return}st.e=pt(e);const sr=el.querySelector('.ftsel');if(!sr)return;const c=(v,a,b)=>Math.max(a,Math.min(b,v));
    const x0=c(Math.min(st.p[0],st.e[0]),G.l,G.W-G.r),x1=c(Math.max(st.p[0],st.e[0]),G.l,G.W-G.r);let y0=c(Math.min(st.p[1],st.e[1]),G.t,G.H-G.b),y1=c(Math.max(st.p[1],st.e[1]),G.t,G.H-G.b);if(y1-y0<30){y0=G.t;y1=G.H-G.b}
    Object.assign(sr.style,{display:''});sr.setAttribute('x',x0);sr.setAttribute('width',x1-x0);sr.setAttribute('y',y0);sr.setAttribute('height',y1-y0)});
  let lt=null;const end=()=>{if(!st)return;const a=st.p,b=st.e;st=null;if(Math.abs(b[0]-a[0])<8&&Math.abs(b[1]-a[1])<30){const now=Date.now();
    if(lt&&now-lt.t<400&&Math.hypot(a[0]-lt.p[0],a[1]-lt.p[1])<14){delete FTZ[cfg.key];if(lt.pin==null)delete FTP[cfg.key];else FTP[cfg.key]=lt.pin;lt=null;draw();return}
    lt={t:now,p:a,pin:FTP[cfg.key]};const tt=inv(a)[0],cur=FTP[cfg.key];const tol=6/(G.W-G.l-G.r)*(G.xs[1]-G.xs[0]);if(cur!=null&&Math.abs(cur-tt)<=tol)delete FTP[cfg.key];else FTP[cfg.key]=tt;draw();return}
    const c=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));const pa=inv([c(Math.min(a[0],b[0]),G.l,G.W-G.r),c(Math.max(a[1],b[1]),G.t,G.H-G.b)]),pb=inv([c(Math.max(a[0],b[0]),G.l,G.W-G.r),c(Math.min(a[1],b[1]),G.t,G.H-G.b)]);
    FTZ[cfg.key]={x:[pa[0],pb[0]],y:Math.abs(b[1]-a[1])>=30?[Math.max(0,pa[1]),pb[1]]:null};draw()};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',()=>{st=null;draw()});
  if(rb)rb.onclick=()=>{delete FTZ[cfg.key];draw()};
  const ro=new ResizeObserver(draw);ro.observe(el);ROs.push(ro)}
function ftCfg(tp,c,reps,mode,ch,pick,zoom){const dt=1/(c.hz||500);const okv=i=>c.ok[i]!==false;
  const idx=mode==='all'?reps.map((_,i)=>i).filter(okv):[mode==='best'?pick.best:pick.rep].filter(i=>i!=null);if(!idx.length)return null;
  const tot=r=>r.l.map((v,i)=>v+r.r[i]);const series=[];let ymax=0,xmax=0;
  idx.forEach((i,k)=>{const r=reps[i];const x0=-r.on*dt;xmax=Math.max(xmax,(r.l.length-1-r.on)*dt);
    if(mode!=='all'&&ch==='lr'){series.push({n:'Izquierda',y:r.l,x0,dt,c:FT_L},{n:'Derecha',y:r.r,x0,dt,c:FT_R});ymax=Math.max(ymax,...r.l,...r.r)}
    else{const y=tot(r);series.push({n:mode==='all'?`Rep. ${i+1}`:'Total',y,x0,dt,c:mode==='all'?FT_COL[i%FT_COL.length]:FT_L,w:mode==='all'&&i!==pick.rep?1.5:2.4});ymax=Math.max(ymax,...y)}});
  const r=reps[idx[0]];const cfg={series,ymax,bw:r.bw,x:[-0.3,tp==='CMJ'?Math.min(xmax,(r.ld-r.on)*dt+.6):Math.min(xmax,(r.fin-r.on)*dt+.3)]};
  if(tp!=='CMJ'&&zoom==='ini')cfg.x=[-0.1,.5];
  if(mode!=='all'){const T=k=>(k-r.on)*dt;const sv=v=>valdNum(v,2)+' s';
    if(tp==='CMJ'&&r.ub!=null&&r.pr!=null){cfg.bands=[[0,T(r.ub),'Descarga'],[T(r.ub),T(r.pr),'Frenado'],[T(r.pr),T(r.to),'Propulsión'],[T(r.to),T(r.ld),'Vuelo'],[T(r.ld),Math.min(T(r.ld)+.5,cfg.x[1]),'Aterrizaje']];
      cfg.info=`Repetición ${idx[0]+1}: descarga ${sv(T(r.ub))} · frenado ${sv(T(r.pr)-T(r.ub))} · propulsión ${sv(T(r.to)-T(r.pr))} · vuelo ${sv(T(r.ld)-T(r.to))} · tiempo de contracción ${sv(T(r.to))} · altura ${valdNum(r.h*100,1)} cm (franjas de la gráfica, de izquierda a derecha).`}
    if(tp!=='CMJ'){const y=tot(r);cfg.vl=[{x:.1,l:'100 ms'},{x:.2,l:'200 ms'}];
      {const at=s=>y[r.on+Math.round(s/dt)];cfg.dots=ch==='lr'?[]:[{x:.1,y:at(.1),l:`Fuerza a 100 ms: ${valdNum(at(.1),0)} N`},{x:.2,y:at(.2),l:`Fuerza a 200 ms: ${valdNum(at(.2),0)} N`}];if(ch!=='lr'&&T(r.pki)<=cfg.x[1])cfg.dots.push({x:T(r.pki),y:y[r.pki],l:`Fuerza pico: ${valdNum(y[r.pki],0)} N`,lab:`Pico ${valdNum(y[r.pki],0)} N`});
        cfg.info=`Repetición ${idx[0]+1}: fuerza a 100 ms ${valdNum(at(.1),0)} N · a 200 ms ${valdNum(at(.2),0)} N · pico ${valdNum(y[r.pki],0)} N a los ${valdNum(T(r.pki),2)} s · pretensión antes del tirón ${valdNum(r.pre,0)} N.`}}}
  return cfg}
function ftBody(ro,p,tp,ix,C){const sel=C.find(x=>x.id===P.ui['ftSel:'+tp])||C.at(-1);const mode=P.ui['ftMode:'+tp]||'rep',ch=P.ui['ftCh:'+tp]||'tot',zoom=P.ui['ftZoom:'+tp]||'full';
  const pick=ftPick(tp,sel.s.map((x,i)=>({...x,ok:sel.ok[i]!==false})),sel.ok);const reps=FTC[sel.id];const sid=p+'Ft'+ix;
  const dsel=C.length>1?`<select class="inp" style="width:auto" data-u="${esc('ftSel:'+tp)}" aria-label="Fecha de la curva de ${esc(tp)}">${C.map(x=>`<option value="${x.id}" ${x.id===sel.id?'selected':''}>${esc(fmtDY(x.fecha))}${x.hora?' '+esc(x.hora):''}</option>`).join('')}</select>`:`<span class="small muted">${esc(fmtDY(sel.fecha))}${sel.hora?' · '+esc(sel.hora):''}</span>`;
  const chip=(a,v,cur,l)=>`<button class="chip ${v===cur?'on':''}" data-a="${a}" data-k="${esc(tp)}" data-v="${v}" aria-pressed="${v===cur}">${l}</button>`;
  let fig;if(!reps){ftNeed(sel.id);fig=`<div class="empty" style="margin-top:8px">${sb?'Cargando la curva…':'La curva no está disponible sin conexión.'}</div>`}
  else{const cfg=ftCfg(tp,sel,reps,mode,ch,pick,zoom);if(cfg)cfg.key=[sid,sel.id,mode,ch,zoom].join('|');if(!cfg)fig=`<div class="empty" style="margin-top:8px">No hay repeticiones válidas en esta medición.</div>`;
    else{AFTER.push(()=>{const el=$('#'+sid);if(el)ftDraw(el,cfg)});fig=`<div class="fig" style="min-height:280px;margin-top:8px;position:relative"><svg id="${sid}" role="img" aria-label="Curva fuerza-tiempo del ${esc(tp)}"></svg><button class="btn sm ftzr" style="position:absolute;top:2px;right:4px;display:none">Quitar zoom</button></div><p class="small muted" style="margin:2px 0 0">Pulsa un punto para ver el tiempo y los newtons de cada línea (vuelve a pulsarlo para quitarlo). Para ampliar, arrastra sobre la gráfica y marca la zona (en horizontal, solo el tiempo; con un recuadro, también la fuerza). Doble toque (o doble clic) o «Quitar zoom» para volver.</p>${cfg.info?`<p class="small" style="margin:4px 0 0">${esc(cfg.info)}</p>`:''}`}}
  const leg=mode==='all'?v46lg(sel.s.map((_,i)=>i).filter(i=>sel.ok[i]!==false).map(i=>[FT_COL[i%FT_COL.length],`Rep. ${i+1}${i===pick.rep?' (representativa, más gruesa)':''}`]).concat([['var(--mut)','Peso corporal',true]])):ch==='lr'?v46lg([[FT_L,'Izquierda'],[FT_R,'Derecha'],['var(--mut)','Peso corporal',true]]):v46lg([[FT_L,'Fuerza total (izquierda + derecha)'],['var(--mut)','Peso corporal',true]]);
  const repl=sel.s.map((s,i)=>{const ok=sel.ok[i]!==false;const tag=[i===pick.rep?'representativa':'',i===pick.best?'mejor':''].filter(Boolean).join(' y ');const l=`Rep. ${i+1} · ${ftRepLab(tp,s)}${tag?' · '+tag:''}${ok?'':' · no se cuenta'}`;
    return ro?`<span class="chip" style="cursor:default;${ok?'':'text-decoration:line-through;opacity:.6'}">${esc(l)}</span>`:`<button class="chip ${ok?'on':''}" data-a="ftOk" data-id="${sel.id}" data-i="${i}" aria-pressed="${ok}" title="${ok?'Pulsa para no contarla':'Pulsa para contarla'}">${esc(l)}</button>`}).join('');
  const txt=tp==='CMJ'?'Tiempo 0 = inicio del contramovimiento. Las fases (descarga, frenado, propulsión, vuelo y aterrizaje) y la altura de cada repetición (impulso-momento) las calcula la app a partir de la curva; los valores de referencia son los de las métricas de VALD.'
    :'Tiempo 0 = inicio del tirón. Las marcas de 100 y 200 ms y el pico las calcula la app a partir de la curva: pueden diferir algo de VALD porque cada uno detecta el inicio a su manera; los valores de referencia son los de las métricas.';
  return `<div class="row sp" style="margin-top:6px">${dsel}<span class="row">${chip('ftMode','rep',mode,'Representativa')}${chip('ftMode','best',mode,'Mejor')}${chip('ftMode','all',mode,'Todas')}</span></div>
   <div class="row" style="margin-top:6px;flex-wrap:wrap">${mode==='all'?'':chip('ftCh','tot',ch,'Total')+chip('ftCh','lr',ch,'Izquierda y derecha')}${tp==='CMJ'?'':chip('ftZoom','full',zoom,'Completa')+chip('ftZoom','ini',zoom,'Primeros 0,5 s')}</div>${fig}${leg}
   <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px">${repl}</div>
   <p class="small muted" style="margin:6px 0 0">Representativa = la repetición válida más cercana a la media del día (${tp==='CMJ'?'altura':'fuerza pico'}); es la que conviene comparar entre fechas. Mejor = la de ${tp==='CMJ'?'más altura':'más fuerza'}. ${ro?'':'Pulsa una repetición para contarla o no. '}${txt}</p>`}
function ftBlock(ro,p,tp,ix){const C=(P.valdFt||[]).filter(x=>x.tipo===tp).sort((a,b)=>String(a.reg).localeCompare(String(b.reg)));
  if(!C.length)return ro?'':`<div class="small muted" style="margin-top:12px">Para ver la curva fuerza-tiempo, importa también el archivo de datos brutos del ${esc(tp)} (en VALD Hub, dentro del test: «Export Raw Data»).</div>`;
  const last=C.at(-1);return vfold('ft:'+tp,'Curva fuerza-tiempo',`${C.length} medición${C.length>1?'es':''} · última ${fmtDY(last.fecha)}`,()=>ftBody(ro,p,tp,ix,C))}
/* ---------- notas cualitativas de cada test (las ve también el deportista) ---------- */
A.valdNota=d=>{const x=(P.vald||[]).find(v=>v.id===d.id);if(!x)return;
  modal(`Nota del ${x.tipo} · ${fmtDY(x.fecha)}${x.hora?' '+x.hora:''}`,`<label class="f">Cómo se ha hecho la prueba<textarea class="inp" id="vnTxt" rows="5" maxlength="2000" placeholder="Calentamiento, técnica, molestias, condiciones, repeticiones descartadas…">${esc(x.nota||'')}</textarea></label><p class="small muted">La ve también el deportista en Rendimiento.</p>`,
    [{l:'Cancelar'},{l:'Guardar',pri:true,f:root=>{const v=root.querySelector('#vnTxt').value.trim();mut(()=>{if(v)x.nota=v;else delete x.nota})}}]);setTimeout(()=>{const t=$('#vnTxt');if(t)t.focus()},50)};
function valdNotes(ro,tp,R){const L=[...R].reverse();const W=L.filter(x=>x.nota);if(ro&&!W.length)return '';
  return `<h3 style="margin-top:14px">Notas</h3><div style="display:grid;gap:6px;margin-top:6px">${(ro?W:L).map(x=>`<div class="row sp" style="align-items:flex-start;gap:8px;border-top:1px solid var(--line);padding-top:6px"><div style="min-width:0"><b class="small">${esc(fmtDY(x.fecha))}${x.hora?' · '+esc(x.hora):''}</b><div class="small" style="white-space:pre-wrap;${x.nota?'':'color:var(--mut)'}">${x.nota?esc(x.nota):'Sin nota'}</div></div>${ro?'':`<button class="btn sm ghost" data-a="valdNota" data-id="${x.id}" aria-label="${x.nota?'Editar':'Añadir'} la nota del ${esc(tp)} del ${esc(fmtDY(x.fecha))}">${x.nota?'Editar':'+ Nota'}</button>`}</div>`).join('')}</div>`}
{const _tb=valdTypeBody;valdTypeBody=function(ro,p,tp,ix,R){const h=_tb(ro,p,tp,ix,R);const k='<div class="row sp" style="margin-top:14px"><h3>Evolución</h3>';const fb=ftBlock(ro,p,tp,ix);
  return (h.includes(k)?h.replace(k,fb+k):h+fb)+valdNotes(ro,tp,R)}}
