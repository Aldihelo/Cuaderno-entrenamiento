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
    import json
    D1=open('/tmp/rv/d1.json').read()
    E("TR.trkR="+D1)
    E("""(()=>{const S=(name,e)=>({id:uid(),planRef:null,status:'extra',name,type:'resistencia',blocks:[{id:uid(),cat:'resistencia',org:'vertical',name:'',items:[],endu:[e]}],rpe:8,dur:40,note:''});
      mut(()=>{addLog(fd(addD(today(),-6)),S('HIIT real',Object.assign(newTask('hiit'),{id:'eR1',element:'Remo',work:'4:00',rest:'3',sets:4,trk:'trkR',done:true})));
        addLog(fd(addD(today(),-13)),S('HIIT real 2',Object.assign(newTask('hiit'),{id:'eR2',element:'Remo',work:'4:00',rest:'3',sets:5,trk:'trkR',done:true})))})})()""")
    E("holdSave('log')");W(1000)
    R=E("(()=>{const r=hrRecovery(TR.trkR,4);return r.reps.map(p=>[p.tp,p.h0,p.hr1,p.d1,p.hr3])})()")
    print('REAL',R)
    ok(len(R)==5,'Sesión real: detecta los 5 esfuerzos (antes faltaba el tercero)',R)
    ok(R[1][0]>=820 and R[1][1]==176,'Rep. 2: la recuperación empieza al final de la meseta (176 ppm), no en el primer pico (181)',R[1])
    ok(all(p[3] is not None and 20<=p[3]<=35 for p in R),'Recuperación en 1′ (ΔFC) en todas',[p[3] for p in R])
    ok(E("hrClean(TR.trkR).length")<len(json.loads(D1)),'Se quitan las caídas imposibles del sensor')
    E("P.ui.logDate=fd(addD(today(),-6));P.ui.entTab='diario';render()");W(700)
    t=E("($('details.rec')||{}).innerText||''")
    ok('Se han detectado 5 esfuerzos' in t and 'Recuperación en 1′' in t,'Aviso: 5 esfuerzos y 4 series registradas',t[:300])
    pg.locator('details.rec input[data-a="recExcl"]').nth(2).click();W(500)
    ok(E("JSON.stringify(P.log[fd(addD(today(),-6))].sessions[0].blocks[0].endu[0].recExcl)")!='undefined' and 'Se han detectado' not in E("$('details.rec').innerText"),'Desmarcar «Contar» excluye un esfuerzo y quita el aviso')
    pg.locator('details.rec').first.screenshot(path=SALIDA+'/rec_v2.png')
    E("holdSave('log')");W(800)
    go('evolucion');E("A.evoTab({v:'resistencia'})");W(800)
    t=E("($('#recEvo')||{}).innerText||''")
    ok('Recuperación en 1′ por repetición' in t and 'Más ppm' in t,'Evolución: recuperación en 1′ por repetición',t[:200])
    ok(E("[...document.querySelectorAll('#recEvo tbody tr')].map(r=>r.cells.length)")[0]>=5,'Tabla con ΔFC por repetición y media')
    pg.locator('#recEvo').screenshot(path=SALIDA+'/rec_v2_evo.png')
    # registros manuales: renombrar y eliminar conceptos
    E("""mut(()=>{P.manReg=[{id:'MR1',nombre:'Composición corporal',conceptos:[{id:'c1',nombre:'Peso',unidad:'kg'},{id:'c2',nombre:'Grasa',unidad:'%'}]},{id:'MR2',nombre:'Saltos',conceptos:[{id:'c3',nombre:'CMJ',unidad:'cm'}]}];
      P.manual.push({id:uid(),date:fd(addD(today(),-3)),concept:'Peso',value:70,unit:'kg',reg:'MR1',cid:'c1'},{id:uid(),date:fd(addD(today(),-3)),concept:'Grasa',value:12,unit:'%',reg:'MR1',cid:'c2'})})""")
    E("A.evoTab({v:'fuerza'})");W(600)
    ok(pg.locator('#manRegs button[data-a="mcRen"]').count()==3 and pg.locator('#manRegs button[data-a="mcDel"]').count()==3,'Cada concepto tiene «Renombrar» y ✕')
    pg.locator('#manRegs button[data-a="mcRen"]').first.click();W(300);pg.fill('#mcN','Peso corporal');MB(1);W(400)
    ok(E("P.manReg[0].conceptos[0].nombre")=='Peso corporal' and E("P.manual.find(e=>e.cid==='c1').concept")=='Peso corporal','Renombrar un concepto (también en sus valores)')
    pg.locator('#manRegs button[data-a="mcDel"]').nth(1).click();W(300);MB(1);W(400)
    ok(E("P.manReg[0].conceptos.length")==1 and not E("P.manual.some(e=>e.cid==='c2')"),'Eliminar un concepto y sus valores')
    pg.locator('#manRegs button[data-a="mcDel"]').nth(1).click();W(300);ok('único concepto' in E("$('#modalRoot').innerText"),'Si es el único concepto, ofrece eliminar el registro');MB(0);W(200)
    # lesión: dolor 24 h y plazos biológicos
    E("""mut(()=>{P.les=[{id:'L1',lesionId:null,nombre:'LCA',lado:'der',fecha:fd(addD(today(),-30)),hitos:[],eva:[],fases:[{id:'F1',nombre:'Fase 2',activa:true,cerrada:false,objetivos:[],tests:[]}]}]})""")
    go('programacion');E("A.progView({v:'obj'})");W(500)
    pg.click('input[data-a="les24"]');W(300);ok(E("P.les[0].dolor24")==True,'Activar «Pedir el dolor a las 24 h»')
    pg.click('button[data-a="plAdd"]');W(300)
    pg.fill('input[data-b="les.0.plazos.0.txt"]','Injerto de plastia');pg.locator('input[data-b="les.0.plazos.0.txt"]').dispatch_event('change')
    pg.fill('input[data-b="les.0.plazos.0.n"]','12');pg.locator('input[data-b="les.0.plazos.0.n"]').dispatch_event('change');W(400)
    t=E("$('.plrow').innerText");ok('Día 30 de 84' in t and 'faltan 54' in t,'Plazo biológico: barra «Día 30 de 84 · faltan 54 días»',t)
    pg.locator('.lesx').first.screenshot(path=SALIDA+'/plazo.png')
    save()
    # el plan: guardar dos veces (la primera fija la referencia) y cambiar un día futuro
    go('programacion');E("A.progView({v:'meso'})");W(300)
    ok(E("!!P.planSig"),'Al guardar la programación se guarda la referencia del plan')
    E("mut(()=>{const m=curMeso();const w=curWeek(m);m.micro[w].days[0].blocks[1].items[0].reps='5'})");W(300);save()
    tk=E("fd(today())");ok(E(f"!!(P.avisos||{{}})['{tk}']"),'Cambiar un día del plan marca un aviso en esa fecha')
    # comentario del entrenador ayer
    yd=E("fd(addD(today(),-1))")
    go('inicio');W(500);pg.click(f'.cd[data-v="{yd}"]');W(300);pg.fill('#comTx','¿Qué tal la rodilla?');pg.click('button[data-a="comAdd"]');W(500);MB(0);W(1500)
    # sesión de ayer hecha para el aviso de dolor
    E(f"mut(()=>addLog('{yd}',{{id:uid(),planRef:null,status:'extra',name:'Fuerza ayer',type:'fuerza',blocks:[],rpe:6,dur:50,note:''}}))");W(300);E("holdSave('log')");W(1500)
    out();login('laura@x.com');go('inicio');W(800)
    ok(pg.locator('.d24ban').count()==1 and 'Fuerza ayer' in E("$('.d24ban').innerText"),'Deportista: aviso para el dolor a las 24 h en cualquier pantalla')
    pg.screenshot(path=SALIDA+'/d24_aviso.png',clip={'x':0,'y':80,'width':1366,'height':260})
    ok(pg.locator(f'.cd[data-v="{yd}"] .bell').count()==1 and pg.locator(f'.cd[data-v="{tk}"] .bell').count()==1,'🔔 en el día con comentario nuevo y en el día con el plan cambiado')
    pg.locator('.d24ban button[data-v="3"]').click();W(1500)
    ok(E(f"P.log['{yd}'].sessions[0].dolor24")==3 and pg.locator('.d24ban').count()==0,'Contestar el dolor quita el aviso')
    ok(E(f"JSON.stringify(__DB.registros.find(r=>r.fecha==='{yd}').datos)").find('"dolor24":3')>=0,'Dolor 24 h guardado')
    pg.click(f'.cd[data-v="{tk}"]');W(400);t=E("$('#modalRoot').innerText");ok('ha cambiado el plan' in t,'Al abrir el día: «Tu entrenador ha cambiado el plan»')
    MB(0);W(1200);ok(pg.locator(f'.cd[data-v="{tk}"] .bell').count()==0,'Una vez visto, el 🔔 desaparece')
    pg.click(f'.cd[data-v="{yd}"]');W(400);ok('Nuevo' in E("$('#comBox').innerText"),'El comentario nuevo aparece marcado «Nuevo»');MB(0);W(1200)
    ok(pg.locator(f'.cd[data-v="{yd}"] .bell').count()==0,'Comentario visto: sin 🔔')
    ok(E(f"JSON.stringify(__DB.registros.find(r=>r.fecha==='{tk}').datos.visto||{{}})").find('deportista')>=0,'Lo visto se guarda en la base de datos')
    t=E("($('#lesSec')||$('#main')).innerText");ok('Injerto de plastia' in t and 'Día 30 de 84' in t,'Deportista: ve el plazo biológico en «Mi readaptación»')
    # PDF
    go('entrenamiento');W(600);E("(()=>{window.print=()=>{const a=document.querySelector('#printArea');window.__printed=a?a.innerText:'(sin printArea)';window.__cls=document.body.className};return 1})()")
    pg.click('button[data-a="planPdf"]');W(500);t=E("window.__printed||''")
    ok('Plan de entrenamiento' in t and 'Fuerza' in t and 'Sentadilla' in t,'Plan de la semana en PDF',t[:200])
    ok(not [e for e in errs if 'PAGEERR' in e],'Sin errores de página',[e for e in errs if 'PAGEERR' in e][:3])
    print(f'{sum(res)}/{len(res)}')
