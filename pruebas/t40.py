import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
from playwright.sync_api import sync_playwright
mock=open(MOCK,encoding='utf-8').read();errs=[];res=[]
URL=os.environ.get('ASCENDR_URL','http://localhost:8765/index.html')
def ok(c,name,info=''):res.append(bool(c));print(('OK  ' if c else 'FALLA ')+'| '+name+' | '+str(info)[:220])
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME)
    ctx=b.new_context(viewport={'width':1366,'height':900})
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.fulfill(body=mock,content_type='application/javascript'))
    ctx.add_init_script("""document.addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const h=document.querySelector('#modalRoot h2');if(h&&h.textContent==='Falta el esfuerzo percibido'&&!window.__keepRpe){const b=document.querySelector('#modalRoot button[data-mb="0"]');if(b)b.click()}if(!window.__keepMin){const m=document.querySelector('.day.sessmin .dayhead');if(m)setTimeout(()=>m.click(),0)}}).observe(document.body,{childList:true,subtree:true}))""")
    pg=ctx.new_page();pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
    E=pg.evaluate;W=lambda ms=300:pg.wait_for_timeout(ms)
    def MB(i=1):pg.locator(f'#modalRoot button[data-mb="{i}"]').click();W(600)
    mtitle=lambda:(pg.locator('#modalRoot h2').all_inner_texts() or [''])[0]
    def out(): pg.click('#menuBtn');pg.click('#outBtn');W()
    def signup(n,e):
        pg.click('button[data-a="auMode"][data-v="signup"]');pg.fill('#auName',n);pg.fill('#auEmail',e);pg.fill('#auPw','secreto1');pg.check('#auPriv');pg.click('#authForm button[type=submit]');W(900)
    def login(e):pg.fill('#auEmail',e);pg.fill('#auPw','secreto1');pg.click('#authForm button[type=submit]');W(1500)
    def go(h):E(f"location.hash='{h}'");W(600)
    def save(part='datos'):
        pg.click(f'.savebar[data-part="{part}"] button[data-a="holdSave"]');W(1300)
        if mtitle():MB(0)
    main=lambda:E("$('#main').innerText")
    pg.goto(URL);W(500)
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'");out();signup('Laura','laura@x.com');out();signup('Pepe','pepe@x.com');E("__DB.usuarios[2].rol='entrenador'");out()
    login('admin@x.com')
    go('deportistas');E("(async()=>{await loadUsers();A.addUserAth({id:__DB.usuarios.find(u=>u.email==='laura@x.com').id})})()");W(500);W(200);MB();W(2500)
    go('programacion');pg.click('button[data-a="newMeso"]');W();pg.fill('#mN','Meso');pg.fill('#mS',E("fd(addD(monday(today()),-21))"));MB();W(800)
    E("""mut(()=>{const m=curMeso();P.ui.meso=m.id;P.ui.week=curWeek(m);const wd=(today().getDay()+6)%7;
      m.micro[P.ui.week]={days:[{id:'dA',name:'Fuerza',wd:wd,type:'fuerza',blocks:[{id:uid(),cat:'activacion',org:'vertical',name:'',items:[{id:uid(),name:'Puente de glúteo',ser:2,reps:'10'},{id:uid(),name:'Plancha',ser:2,reps:'30 s'}],endu:[]},{id:uid(),cat:'fuerza',org:'vertical',name:'',items:[{id:uid(),name:'Sentadilla',ser:3,reps:'6',load:'100'}],endu:[]}]}]}})""");W(600)
    save()
    # sesión de hoy: activación sin hacer, fuerza hecha
    go('entrenamiento');pg.click('button[data-a="ciAddDate"]');W(300)
    for k,v in [('fatigue','3'),('sleepQty','8'),('sleepQual','7'),('stress','2'),('painPre','1')]:pg.fill('#wg_'+k,v)
    MB(1);W(1300);MB(0)
    pg.click('button[data-a="logStart"][data-id="dA"][data-v="done"]');W(1200)
    E("(()=>{const s=P.log[fd(today())].sessions[0];s.blocks[0].items.forEach(it=>it.done=false);render()})()");W(300)
    sim=E("similarity(P.log[fd(today())].sessions[0],fd(today()))")
    ok(abs(sim-90)<0.01,'Similitud: la activación vale un 10 % (activación sin hacer y fuerza completa = 90 %, regla actual de app32)',sim)
    E("(()=>{const s=P.log[fd(today())].sessions[0];s.blocks[1].items[0].dSer=1;render()})()");W(300)
    ok(E("Math.round(similarity(P.log[fd(today())].sessions[0],fd(today())))")<100,'La fuerza sí cuenta',E("similarity(P.log[fd(today())].sessions[0],fd(today()))"))
    # final de la sesión
    info=E("""(()=>{const b=document.querySelector('.day.lg .daybody');const k=[...b.children];const fin=b.querySelector('.fin');const blks=[...b.querySelectorAll('.blk')];
      return {fin:!!fin,last:fin&&k.indexOf(fin)===k.length-1,after:fin&&blks.every(x=>x.compareDocumentPosition(fin)&Node.DOCUMENT_POSITION_FOLLOWING),
       rpe:!!fin.querySelector('input[data-b$=".rpe"]'),fat:!!fin.querySelector('.fatiga'),com:!!fin.querySelector('textarea[data-b$=".note"]'),order:[...fin.children].map(x=>x.className||x.tagName)}})()""")
    ok(info['fin'] and info['after'] and info['rpe'] and info['fat'] and info['com'],'RPE, escala de fatiga y comentarios al final de la sesión',info)
    pg.fill('.fin textarea[data-b$=".note"]','Buenas sensaciones');pg.locator('.fin textarea').dispatch_event('change');W(300)
    pg.fill('.fin input[data-b$=".rpe"]','7');pg.locator('.fin input[data-b$=".rpe"]').dispatch_event('change');W(300)
    ok(E("P.log[fd(today())].sessions[0].note")=='Buenas sensaciones' and E("P.log[fd(today())].sessions[0].rpe")==7,'Comentarios y RPE se guardan en la sesión')
    pg.screenshot(path=SALIDA+'/fin_sesion.png',full_page=True)
    save('log')
    # FC: dos HIIT que coinciden (formato nuevo y antiguo) y uno distinto
    E("""window.mkHR=(reps,pkB,seed)=>{const pts=[];let t=0;const add=(hr)=>{pts.push([t,0,Math.round(hr+((t*seed)%7-3)*0.6)]);t+=2};
      for(;t<300;)add(110+15*t/300);let hr=125;
      for(let r=0;r<reps;r++){const ws=t,pk=pkB+r;for(;t<ws+240;)add(125+(pk-125)*(1-Math.exp(-(t-ws)/40)));const we=t,he=125+(pk-125)*(1-Math.exp(-240/40));const dur=r<reps-1?150:420;for(;t<we+dur;)add(100+(he-100)*Math.exp(-(t-we)/70))}
      return pts};
      TR.trkA=mkHR(4,176,3);TR.trkB=mkHR(3,178,5);TR.trkC=mkHR(2,170,2);
      const d1=fd(addD(today(),-9)),d2=fd(addD(today(),-2)),d3=fd(addD(today(),-4));
      const S=(name,e)=>({id:uid(),planRef:null,status:'extra',name,type:'resistencia',blocks:[{id:uid(),cat:'resistencia',org:'vertical',name:'',items:[],endu:[e]}],rpe:8,dur:40,note:''});
      mut(()=>{addLog(d1,S('HIIT',Object.assign(newTask('hiit'),{element:'Airbike',td:"4'",setRest:'2:30',sets:4,trk:'trkA',done:true})));
        addLog(d2,S('Resistencia',Object.assign(newTask('hiit'),{element:'Airbike',work:'4:00',rest:'2:30',intensity:'90',sets:3,trk:'trkB',done:true})));
        addLog(d3,S('Remo',Object.assign(newTask('hiit'),{element:'Remo',work:'4:00',rest:'2:30',sets:2,trk:'trkC',done:true})))})})()""" if False else """(()=>{window.mkHR=(reps,pkB,seed)=>{const pts=[];let t=0;const add=(hr)=>{pts.push([t,0,Math.round(hr+((t*seed)%7-3)*0.6)]);t+=2};
      for(;t<300;)add(110+15*t/300);
      for(let r=0;r<reps;r++){const ws=t,pk=pkB+r;for(;t<ws+240;)add(125+(pk-125)*(1-Math.exp(-(t-ws)/40)));const we=t,he=125+(pk-125)*(1-Math.exp(-240/40));const dur=r<reps-1?150:420;for(;t<we+dur;)add(100+(he-100)*Math.exp(-(t-we)/70))}
      return pts};
      TR.trkA=mkHR(4,176,3);TR.trkB=mkHR(3,178,5);TR.trkC=mkHR(2,170,2);
      const d1=fd(addD(today(),-9)),d2=fd(addD(today(),-2)),d3=fd(addD(today(),-4));
      const S=(name,e)=>({id:uid(),planRef:null,status:'extra',name,type:'resistencia',blocks:[{id:uid(),cat:'resistencia',org:'vertical',name:'',items:[],endu:[e]}],rpe:8,dur:40,note:''});
      mut(()=>{addLog(d1,S('HIIT',Object.assign(newTask('hiit'),{element:'Airbike',td:"4'",setRest:'2:30',sets:4,trk:'trkA',done:true})));
        addLog(d2,S('Resistencia',Object.assign(newTask('hiit'),{element:'Airbike',work:'4:00',rest:'2:30',intensity:'90',sets:3,trk:'trkB',done:true})));
        addLog(d3,S('Remo',Object.assign(newTask('hiit'),{element:'Remo',work:'4:00',rest:'2:30',sets:2,trk:'trkC',done:true})))})})()""")
    W(800);E("holdSave('log')");W(1200)
    R=E("(()=>{const r=hrRecovery(TR.trkB,3);return {max:r.max,reps:r.reps.map(p=>[p.peak,p.hr1,p.hr3,p.t130,p.st130,p.max])}})()")
    print('REC',R)
    reps=R['reps'];ok(len(reps)==3,'Detecta las 3 repeticiones',reps)
    ok(all(170<=p[5]<=185 for p in reps) and R['max']==max(p[5] for p in reps) and all(p[0]<=p[5] for p in reps),'FC máx. por repetición y de la sesión (la FC al empezar a bajar no la supera)',[R['max'],[(p[0],p[5]) for p in reps]])
    ok(all(p[1] is not None and 122<=p[1]<=142 for p in reps),'FC al minuto de empezar a bajar (≈132)',[p[1] for p in reps])
    ok(reps[0][2] is None and reps[1][2] is None and reps[2][2] is not None and reps[2][2]<115,'A los 3 min: se omite si empieza otra repetición antes (recuperación 2:30); en la última sí',[p[2] for p in reps])
    ok(all(p[3] is not None and 50<=p[3]<=85 for p in reps),'Tiempo hasta 130 ppm (≈65 s)',[p[3] for p in reps])
    E("P.ui.logDate=fd(addD(today(),-2));P.ui.entTab='diario';render()");W(600)
    t=E("($('details.rec')||{}).innerText||''")
    ok('FC máx. de la sesión' in t and 'Hasta 130 ppm' in t and pg.locator('details.rec tbody tr').count()==3,'En la tarea: gráfica y tabla de recuperación',t[:200])
    ok(pg.locator('details.rec svg circle').count()>=7,'Gráfica con marcas (pico, 1 min, 3 min)')
    pg.locator('details.rec').first.screenshot(path=SALIDA+'/fc_rec.png')
    go('evolucion');E("A.evoTab({v:'resistencia'})");W(800)
    E(r"""(()=>{const rows=[
      {date:'2026-11-12',t:[134,128,141,152]},
      {date:'2026-11-26',t:[121,119,130,138,147]},
      {date:'2026-12-01',t:[112,111,127,130]},
      {date:'2026-12-10',t:[98,104,112,118,126]}];
      const COL=['#7d8590','var(--blue)','var(--ok)','var(--gold)'];
      const W=960,H=300,l=70,r=40,t=18,b=34;const n=Math.max(...rows.map(x=>x.t.length));const all=rows.flatMap(x=>x.t);
      const lo=Math.floor((Math.min(...all)-10)/15)*15,hi=Math.ceil((Math.max(...all)+10)/15)*15;
      const X=i=>l+i/(n-1)*(W-l-r),Y=v=>t+(hi-v)/(hi-lo)*(H-t-b);const ty=[];for(let v=lo;v<=hi;v+=15)ty.push(v);
      const svg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
        ${ty.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end" class="ax">${ss2(v)}</text>`).join('')}
        ${[...Array(n).keys()].map(i=>`<text x="${X(i)}" y="${H-10}" text-anchor="middle" class="ax">Rep. ${i+1}</text>`).join('')}
        ${rows.map((x,ri)=>{const c=COL[ri];const last=ri===rows.length-1;return `<polyline points="${x.t.map((v,i)=>`${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${last?3:2}" ${last?'':'opacity=".85"'}/>`+x.t.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="${last?5:4}" fill="${c}"/>${last?`<text x="${X(i)}" y="${Y(v)+20}" text-anchor="middle" class="ax" style="fill:var(--ink);font-weight:700">${ss2(v)}</text>`:''}`).join('')}).join('')}
        </svg>`;
      const leg=`<div class="legend">${rows.map((x,ri)=>`<span><i style="background:${COL[ri]}"></i>${esc(fmtDY(x.date))} · ${x.t.length} reps</span>`).join('')}</div>`;
      const avg=a=>a.reduce((p,q)=>p+q,0)/a.length;
      const tab=`<div class="scroll"><table class="t" style="margin-top:10px"><thead><tr><th>Sesión</th>${[...Array(n).keys()].map(i=>`<th class="n">Rep. ${i+1}</th>`).join('')}<th class="n">Media</th></tr></thead><tbody>
        ${rows.slice().reverse().map((x)=>{const ri=rows.indexOf(x);return `<tr><td style="white-space:nowrap"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${COL[ri]};margin-right:6px"></i><span style="color:var(--blue)">${esc(fmtDY(x.date))}</span></td>${[...Array(n).keys()].map(i=>`<td class="n">${x.t[i]!=null?ss2(x.t[i]):'—'}</td>`).join('')}<td class="n"><b>${ss2(avg(x.t))}</b></td></tr>`}).join('')}</tbody></table></div>`;
      const html=`<div class="sec card" id="recEvo"><div class="row sp"><h2>Recuperación de la FC</h2><select class="inp" style="width:auto"><option>HIIT · Airbike · 4' · rec. 3' (4 sesiones)</option></select></div>
        <p class="small muted" style="margin:4px 0 0">Sesiones con archivo de Garmin que coinciden en tipo, material, trabajo y recuperación (el número de repeticiones puede cambiar).</p>
        <h3 style="margin-top:14px">Tiempo desde la FC pico hasta 130 ppm, por repetición</h3><p class="small muted" style="margin:2px 0 6px">Menos tiempo = recuperación más rápida. Cada línea es una sesión; la más reciente, más gruesa y con sus tiempos.</p>
        <div class="fig rec-fig">${svg}</div>${leg}${tab}</div>`;
      const el=$('#recEvo');el.outerHTML=html})()""")
    W(400);pg.locator('#recEvo').screenshot(path=SALIDA+'/propuesta_rec.png')
    print('OK proto')
