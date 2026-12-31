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
    ctx.add_init_script("new MutationObserver(()=>{document.querySelectorAll('#main .colsec.closed').forEach(s=>s.classList.remove('closed'))}).observe(document,{childList:true,subtree:true})")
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
    ok(abs(sim-90)<0.01,'Similitud: la activación vale un 10 % (activación sin hacer, fuerza completa = 90 %)',sim)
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
    R=E("(()=>{const r=hrRecovery(TR.trkB,3);return {max:r.max,reps:r.reps.map(p=>[p.peak,p.hr1,p.hr3,p.t130,p.st130])}})()")
    print('REC',R)
    reps=R['reps'];ok(len(reps)==3,'Detecta las 3 repeticiones',reps)
    ok(all(170<=p[0]<=185 for p in reps) and R['max']>=max(p[0] for p in reps),'FC al empezar a bajar por repetición y FC máx. de la sesión',R['max'])
    ok(all(p[1] is not None and 122<=p[1]<=142 for p in reps),'FC al minuto de empezar a bajar (≈132)',[p[1] for p in reps])
    ok(reps[0][2] is None and reps[1][2] is None and reps[2][2] is not None and reps[2][2]<115,'A los 3 min: se omite si empieza otra repetición antes (recuperación 2:30); en la última sí',[p[2] for p in reps])
    ok(all(p[3] is not None and 50<=p[3]<=85 for p in reps),'Tiempo hasta 130 ppm (≈65 s)',[p[3] for p in reps])
    E("P.ui.logDate=fd(addD(today(),-2));P.ui.entTab='diario';render()");W(600)
    t=E("($('details.rec')||{}).innerText||''")
    ok('FC máx. de la sesión' in t and 'Recuperación en 1′' in t and pg.locator('details.rec tbody tr').count()==3,'En la tarea: gráfica y tabla de recuperación',t[:200])
    ok(pg.locator('details.rec svg circle').count()>=7,'Gráfica con marcas (pico, 1 min, 3 min)')
    pg.locator('details.rec').first.screenshot(path=SALIDA+'/fc_rec.png')
    # catálogo de tests, lesión con un test y registros manuales
    E("""__DB.tests.push({id:'tHop',nombre:'Hop test simple',protocolo:'',unidad:'cm',bilateral:true,mejor:'mayor'},{id:'tIso',nombre:'Fuerza isométrica de cuádriceps',protocolo:'',unidad:'N',bilateral:true,mejor:'mayor'},{id:'tYB',nombre:'Y-Balance',protocolo:'',unidad:'%',bilateral:true,mejor:'mayor'},{id:'tCMJ',nombre:'Counter Movement Jump',protocolo:'',unidad:'cm',bilateral:false,mejor:'mayor'})""")
    E("loadCat().then(render)");W(600)
    E("""mut(()=>{P.les=[{id:'L1',lesionId:null,nombre:'LCA',lado:'der',fecha:fd(addD(today(),-60)),hitos:[],eva:[],fases:[{id:'F1',nombre:'Fase 2',activa:true,cerrada:false,objetivos:[],tests:['tHop']}]}];
      P.manReg=[{id:'MR1',nombre:'Composición corporal',conceptos:[{id:'c1',nombre:'Peso',unidad:'kg'}]},{id:'MR2',nombre:'Saltos',conceptos:[{id:'c2',nombre:'CMJ',unidad:'cm'}]}];
      P.manual.push({id:uid(),date:fd(addD(today(),-3)),concept:'Peso',value:70,unit:'kg',reg:'MR1',cid:'c1'},{id:uid(),date:fd(addD(today(),-3)),concept:'CMJ',value:30,unit:'cm',reg:'MR2',cid:'c2'});
      const d=fd(addD(today(),-5));addLog(d,{id:uid(),planRef:null,status:'extra',name:'Test',type:'fuerza',blocks:[],tests:[{id:uid(),testId:'tCMJ',nombre:'Counter Movement Jump',unidad:'cm',bilateral:false,res:{v:35}}],rpe:null,dur:null,note:''})})""");W(400)
    E("holdSave('log')");W(1200)
    go('evolucion');E("A.evoTab({v:'fuerza'})");W(700)
    ok(pg.locator('button.icon[data-a="visTog"]').count()==1 and pg.locator('#visPanel').count()==0,'«Qué ve …»: icono de ojo, cerrado por defecto (v7.03)')
    t=E("$('button[data-a=\"visTog\"]').getAttribute('aria-label')");ok('Qué ve Laura en Rendimiento' in t and 'apartados visibles' in t and 'Todo' in t,'Resumen en la etiqueta del ojo',t)
    pg.click('button[data-a="visTog"]');W(400);ok(pg.locator('#visPanel').count()==1,'Al pulsar se despliegan las opciones')
    t=E("$('#visPanel').innerText");ok(all(x in t for x in ['RM','Registros manuales','Composición corporal','Saltos','Registro de lo realizado','Velocidad y FC','Recuperación de la FC']),'Interruptores por apartado y por registro manual')
    ok('Hop test simple' in t and 'Counter Movement Jump' in t and 'Y-Balance' not in t and 'Fuerza isométrica' not in t,'Tests: solo los de su lesión y los que tienen resultados (no todo el catálogo)',t[-300:])
    ok('Lesión · Fase 2' in t and 'Con resultados' in t,'Origen de cada test')
    pg.click('#visPanel button[data-a="visSet"][data-k="f.reg"]');W(400);E("A.evoTab({v:'carga'})");W(400)  # v7.01: está en Carga
    ok(E("P.evoOcultos['f.reg']")==True and pg.locator('#regLog.hidsec .hidtag').count()==1,'Ocultar «Registro de lo realizado»: el entrenador lo ve atenuado con «Oculto al deportista»')
    E("A.evoTab({v:'fuerza'})");W(400)
    if pg.locator('#visPanel').count()==0:pg.click('button[data-a="visTog"]');W(300)  # v7.03: al cambiar de capacidad se cierra
    pg.click('#visPanel button[data-a="visSet"][data-k="mr:MR2"]');W(400)
    ok(pg.locator('#manRegs .card.hidsec').count()==1,'Ocultar un registro manual concreto')
    pg.click('#visPanel button[data-a="visPreset"][data-v="esencial"]');W(400)
    ok(E("Object.keys(P.evoOcultos).sort().join()")=='f.reg,r.cmp,r.dec,r.ef,r.hist' and 'plantilla «Lo esencial»' in E("$('#visWrap .rvhead').innerText"),'Plantilla «Lo esencial» (desde la v6.01 también oculta el desacoplamiento)')
    pg.click('#visPanel button[data-a="visPreset"][data-v="nada"]');W(400);ok('0 de' in E("$('#visWrap .rvhead').innerText") and E("P.testOcultos.tHop")==True,'Plantilla «Nada» (también los tests)')
    pg.click('#visPanel button[data-a="visPreset"][data-v="todo"]');W(400);ok(E("Object.keys(P.evoOcultos).length")==0 and not E("P.testOcultos.tHop"),'Plantilla «Todo»')
    # asignar test
    pg.click('#visPanel button[data-a="testAsigOpen"]');W(400)
    ok(pg.locator('#taL .tarow').count()==4 and E("document.querySelector('#taL input[data-id=tHop]').disabled"),'Asignar test: catálogo completo; los de la lesión, marcados y bloqueados')
    pg.fill('#taQ','balance');W(200);ok(E("[...document.querySelectorAll('#taL .tarow')].filter(r=>r.style.display!=='none').length")==1,'Buscador')
    pg.check('#taL input[data-id="tYB"]');pg.uncheck('#taVis');MB(1);W(500)
    ok(E("JSON.stringify(P.testAsig)")=='["tYB"]' and E("P.testOcultos.tYB")==True,'Test asignado (y oculto al deportista si se desmarca «visibles»)')
    t=E("$('#visPanel').innerText");ok('Y-Balance' in t and 'Asignado' in t and pg.locator('#visPanel button[data-a="testAsigDel"]').count()==1,'Aparece en el panel con ✕ para quitarlo')
    ok(E("suggestedTests().has('tYB')"),'Los asignados se sugieren en «+ Test» del microciclo')
    pg.click('#visPanel button[data-a="testAsigOpen"]');W(300);pg.uncheck('#taL input[data-id="tYB"]');MB(1);W(400)
    ok(E("(P.testAsig||[]).length")==0,'Desmarcar en «Asignar test» lo quita')
    pg.click('#visPanel button[data-a="testAsigOpen"]');W(300);pg.check('#taL input[data-id="tIso"]');MB(1);W(400)
    pg.click('#visPanel button[data-a="testAsigDel"]');W(300);ok('Quitar test asignado' in mtitle(),'✕ pide confirmación');MB(1);W(400)
    ok(E("(P.testAsig||[]).length")==0,'✕ quita el test asignado')
    # resistencia
    E("A.evoTab({v:'resistencia'})");W(700)
    if pg.locator('#visPanel').count()==0:pg.click('button[data-a="visTog"]');W(300)
    pg.click('#visPanel button[data-a="visSet"][data-k="r.ef"]');W(300);pg.click('#visPanel button[data-a="visSet"][data-k="r.hist"]');W(400)
    ok(pg.locator('button.hidopt[data-a="resChart"][data-v="ef"]').count()==1 and pg.locator('#resHist.hidsec').count()==1,'Resistencia: gráfica e histórico ocultos (atenuados para el entrenador)')
    t=E("($('#recEvo')||{}).innerText||''")
    ok('Recuperación en 1′ por repetición' in t and 'Media' in t and pg.locator('#recEvoHr,#recEvo130,select[data-u=recMet]').count()==0,'Recuperación: solo la comparación por repetición y la tabla',t[:200])
    ok(pg.locator('#recEvo tbody tr').count()==2 and pg.locator('#recEvo svg polyline').count()==2,'Una línea y una fila por sesión')
    pg.locator('#recEvo').screenshot(path=SALIDA+'/rec_final.png')
    W(1500);ok(E("JSON.stringify(__DB.deportistas.find(d=>d.nombre==='Laura').datos.evoOcultos)").find('r.hist')>=0,'Guardado en el perfil')
    E("A.evoTab({v:'fuerza'})");W(300)
    if pg.locator('#visPanel').count()==0:pg.click('button[data-a="visTog"]');W(300)
    pg.click('#visPanel button[data-a="visSet"][data-k="f.reg"]');W(300);pg.click('#visPanel button[data-a="testVis"][data-k="tCMJ"]');W(300)
    pg.screenshot(path=SALIDA+'/vis_real.png',full_page=False)
    W(1500);out()
    login('laura@x.com');go('evolucion');W(600)
    ok(pg.locator('#visWrap').count()==0,'Deportista: no ve el panel')
    ok(pg.locator('#regLog').count()==0 and pg.locator('#evoEj').count()==1,'Deportista: no ve lo oculto (registro de lo realizado) y sí lo visible')
    ok('Counter Movement Jump' not in E("$('#main').innerText"),'Deportista: el test oculto no aparece')
    E("A.evoTab({v:'resistencia'})");W(600)
    ok(pg.locator('[data-a="resChart"][data-v="ef"]').count()==0 and pg.locator('#resHist').count()==0 and pg.locator('[data-a="resChart"][data-v="vel"]').count()==1,'Deportista: sin «Eficiencia» ni histórico')
    ok(pg.locator('#recEvo').count()==1,'Deportista: ve la recuperación de la FC')
    out();login('admin@x.com');go('deportistas');W(300);pg.locator('tr',has_text='Laura').first.click();W(800);go('evolucion');W(500)
    if pg.locator('#visPanel').count()==0:pg.click('button[data-a="visTog"]');W(300)
    pg.click('#visPanel button[data-a="visPreset"][data-v="nada"]');W(1800);out()
    login('laura@x.com');go('inicio');W(500)
    ok(pg.locator('#tabs a[href="#evolucion"],#tabs a[href="#rendimiento"]').count()==0,'Con «Nada», el deportista no tiene la pestaña Rendimiento')
    ok(not [e for e in errs if 'PAGEERR' in e],'Sin errores de página',[e for e in errs if 'PAGEERR' in e][:3])
    print(f'{sum(res)}/{len(res)}')
