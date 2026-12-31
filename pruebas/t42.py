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
    go('evolucion');E("A.evoTab({v:'fuerza'})");W(800)
    E(r"""(()=>{window.__mk=(open)=>{const sw=(on,lab,sub,extra)=>`<div class="vsw"><span class="tg ${on?'on':''}"><i></i></span><span style="flex:1"><b>${lab}</b>${sub?`<span class="small muted"> · ${sub}</span>`:''}</span>${extra||''}</div>`;
      const grp=(t,items,btn)=>`<div class="vgrp"><div class="row sp" style="margin-bottom:6px"><div class="vgt">${t}</div>${btn||''}</div>${items.join('')}</div>`;
      const css=`<style>.vban{display:flex;align-items:center;gap:12px;width:100%;border:1px solid var(--gold);border-radius:12px;padding:12px 16px;background:var(--card);margin-top:14px;cursor:pointer;color:var(--ink);font:inherit;text-align:left}
       .vban .ttl{font-weight:800;color:var(--gold-hi);font-size:17px}.vban .chev{margin-left:auto;font-size:14px;color:var(--gold-hi)}
       .vpanel{border:1px solid var(--gold);border-top:0;border-radius:0 0 12px 12px;padding:4px 16px 14px;background:var(--card)}.vban.op{border-radius:12px 12px 0 0}
       .vgrid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));margin-top:10px}.vgt{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--gold-hi)}
       .vsw{display:flex;gap:10px;align-items:center;padding:5px 0}.tg{flex:none;width:38px;height:22px;border-radius:99px;background:#4a4b52;position:relative}.tg i{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#cfcfcf}
       .tg.on{background:var(--ok)}.tg.on i{left:19px;background:#fff}.vsub{margin-left:48px;border-left:2px solid var(--line);padding-left:10px}.orig{font-size:11px;font-weight:700;border-radius:99px;padding:1px 8px;white-space:nowrap}
       .o-les{background:#3b2a2f;color:#f0a3b0}.o-asg{background:#22324a;color:var(--blue)}</style>`;
      const ban=`<button class="vban ${open?'op':''}"><span style="font-size:20px">👁</span><span><span class="ttl">Qué ve Laura en Evolución</span><br><span class="small muted">10 de 15 apartados visibles · plantilla «Lo esencial» con cambios</span></span><span class="chev">${open?'Ocultar opciones ▴':'Mostrar opciones ▾'}</span></button>`;
      const tests=[sw(true,'Hop test simple','',`<span class="orig o-les">Lesión · fase 2</span>`),sw(false,'Fuerza isométrica de cuádriceps','',`<span class="orig o-les">Lesión · fase 2</span>`),sw(true,'Y-Balance','',`<span class="orig o-asg">Asignado</span><button class="btn sm ghost" title="Quitar asignación">✕</button>`)];
      const panel=open?`<div class="vpanel"><div class="row sp" style="margin-top:8px"><p class="small muted" style="margin:0">Solo cambia lo que ve la deportista; tú lo sigues viendo todo (lo oculto, atenuado y con «Oculto al deportista»).</p><div class="row"><span class="small muted">Plantillas:</span><button class="btn sm">Todo</button><button class="btn sm pri">Lo esencial</button><button class="btn sm">Nada</button><button class="btn sm">Vista deportista</button></div></div>
        <div class="vgrid">
        ${grp('Fuerza',[sw(true,'Evolución por ejercicio','carga, %RM y RM estimado'),sw(true,'Registros manuales'),`<div class="vsub">${sw(true,'Composición corporal')}${sw(false,'CMJ')}</div>`,sw(false,'Registro de lo realizado','sesiones y similitud')])}
        ${grp('Resistencia',[sw(true,'Velocidad y FC'),sw(false,'Eficiencia'),sw(true,'Km por día y por semana'),sw(false,'Comparar actividades de Garmin'),sw(false,'Histórico'),sw(true,'Evolución de la VAM'),sw(true,'Recuperación de la FC','tiempo hasta 130 ppm')])}
        ${grp('Tests de readaptación',tests.concat([`<p class="small muted" style="margin:8px 0 0">Solo los tests de su lesión y los que le asignes.</p>`]),'<button class="btn sm pri">+ Asignar test</button>')}
        </div></div>`:'';
      const old=document.querySelector('#vwrap');if(old)old.remove();
      document.querySelector('#main .sec.chips').insertAdjacentHTML('afterend',`<div id="vwrap">${css}${ban}${panel}</div>`)};
    window.__modal=()=>{modal('Asignar test a Laura',`<p class="small muted" style="margin:0">Elige del catálogo (Repositorio › Tests). Los tests de su lesión ya están incluidos.</p>
      <input class="inp" placeholder="Buscar test…">
      <div style="display:grid;gap:4px">${[['Counter Movement Jump (CMJ)',false,''],['Hop test simple',true,'De su lesión'],['Hop test triple',false,''],['Fuerza isométrica de cuádriceps',true,'De su lesión'],['Fuerza isométrica de isquiosurales',false,''],['Single leg squat',false,''],['Y-Balance',true,'Asignado']].map(([n,c,t])=>`<label class="row" style="gap:10px;padding:6px 4px;border-bottom:1px solid var(--line)"><input type="checkbox" class="ck" ${c?'checked':''} ${t==='De su lesión'?'disabled':''}><span style="flex:1">${n}</span>${t?`<span class="small muted">${t}</span>`:''}</label>`).join('')}</div>
      <label class="row" style="gap:8px"><input type="checkbox" class="ck" checked> <span class="small">Visible para la deportista en Evolución</span></label>`,[{l:'Cancelar'},{l:'Asignar (1)',pri:true}])}})()""")
    E("__mk(false)");W(300);pg.screenshot(path=SALIDA+'/vis_1_cerrado.png',clip={'x':0,'y':120,'width':1366,'height':330})
    E("__mk(true)");W(300);b=pg.locator('#vwrap').bounding_box();pg.screenshot(path=SALIDA+'/vis_2_abierto.png',clip={'x':0,'y':b['y']-20,'width':1366,'height':b['height']+40})
    E("__modal()");W(300);pg.locator('#modalRoot .box').screenshot(path=SALIDA+'/vis_3_asignar.png')
    print('OK proto')
