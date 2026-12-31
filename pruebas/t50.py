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
    vis=lambda s:E(f"(()=>{{const e=document.querySelector('{s}');return !!e&&getComputedStyle(e).display!=='none'}})()")
    pg.goto(URL);W(500)
    E("window.print=()=>{window.__printed=(window.__printed||0)+1}")
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'");out();signup('Laura','laura@x.com');out()
    E("__DB.tests.push({id:'t1',nombre:'Salto',unidad:'cm',bilateral:true,mejor:'mayor',protocolo:''})")
    login('admin@x.com')
    go('deportistas');E("(async()=>{await loadUsers();A.addUserAth({id:__DB.usuarios.find(u=>u.email==='laura@x.com').id})})()");W(500);W(200);MB();W(2500)
    d3=E("fd(addD(today(),-3))")
    E(f"""mut(()=>{{P.les=[{{id:'L1',lesionId:'',nombre:'Rotura LCA',lado:'izq',fecha:fd(addD(today(),-90)),fases:[{{id:'F1',nombre:'Fase 1',activa:true,objetivos:[{{id:'o1',texto:'LSI salto',tipo:'grad',testId:'t1',campo:'lsi',meta:90}}],tests:['t1']}}]}}];
      addLog('{d3}',{{id:uid(),planRef:null,status:'extra',name:'Tests',type:'fuerza',blocks:[],tests:[{{id:uid(),testId:'t1',nombre:'Salto',unidad:'cm',bilateral:true,mejor:'mayor',res:{{izq:30,der:33}}}}],rpe:5,dur:30,note:''}});
      P.manReg=[{{id:'r1',nombre:'Peso',conceptos:[{{id:'c1',nombre:'Peso',unidad:'kg'}}]}}];P.manual=[{{id:'m1',date:fd(addD(today(),-5)),concept:'Peso',value:70,unit:'kg',reg:'r1',cid:'c1'}}]}})""");W(400)
    E("holdSave('all')");W(1500)
    if mtitle():MB(0)
    go('programacion');E("A.progView({v:'obj'})");W(500)
    ok(pg.locator('button[data-a="altaAdd"]').count()==1,'Botón «+ Batería de alta» en la lesión')
    pg.click('button[data-a="altaAdd"]');W(500)
    ok(pg.locator('.xp').count()==1 and pg.locator('.xpseg').count()==6 and '0 %' in E("$('.xp').innerText"),'Barra de la batería con 6 criterios',E("$('.xp')&&$('.xp').innerText"))
    E("mut(()=>{const f=P.les[0].fases.find(x=>x.altaBat);f.objetivos[2].ok=true;f.objetivos[3].ok=true;f.objetivos[4].valor=8})");W(400)
    t=E("$('.xp').innerText");ok('50 %' in t and '3/6' in t,'Se llena con los criterios cumplidos',t)
    pg.screenshot(path=SALIDA+'/bateria.png',full_page=True)
    save()
    ok(pg.locator('button[data-a="goTest"]').count()>=1,'El objetivo vinculado enlaza con la gráfica del test')
    pg.locator('button[data-a="goTest"]').first.click();W(900)
    ok(E("location.hash")=='#evolucion' and E("P.ui.testSel")=='t1' and E("!$('#testsEvo').classList.contains('closed')"),'Abre Evolución › Tests con ese test desplegado')
    ok(pg.locator('#testsEvo button[data-a="calDay"]').count()==1,'La fecha del resultado enlaza con su sesión')
    pg.locator('#testsEvo button[data-a="calDay"]').click();W(900)
    ok(E("location.hash")=='#entrenamiento' and E("P.ui.logDate")==d3,'Lleva a la sesión del test')
    # editar valor de registro manual
    go('evolucion');E("A.evoTab({v:'fuerza'})");W(400)
    E("document.querySelectorAll('#main button.coltog[aria-expanded=\"false\"]').forEach(b=>b.click())");W(300)
    E("document.querySelectorAll('#manRegs details').forEach(d=>d.open=true)");W(200)
    ok(pg.locator('input.mrv').count()==1,'Los valores del registro manual se pueden editar')
    i=pg.locator('input.mrv').first;i.fill('71,5');i.dispatch_event('change');W(500)
    ok(E("P.manual[0].value")==71.5,'Valor editado',E("P.manual[0].value"))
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
    E("""(()=>{const d1=fd(addD(today(),-9)),d2=fd(addD(today(),-2));const S=(name,e)=>({id:uid(),planRef:null,status:'extra',name,type:'resistencia',blocks:[{id:uid(),cat:'resistencia',org:'vertical',name:'',items:[],endu:[e]}],rpe:8,dur:40,note:''});
      mut(()=>{addLog(d1,S('HIIT',Object.assign(newTask('hiit'),{element:'Airbike',work:"4'",rest:'2:30',sets:4,trk:'trkA',done:true})));addLog(d2,S('HIIT',Object.assign(newTask('hiit'),{element:'Airbike',work:"4'",rest:'2:30',sets:3,trk:'trkB',done:true})))})})()""");W(500)
    E("holdSave('all')");W(1500)
    if mtitle():MB(0)
    go('entrenamiento');E("A.calDay({v:fd(addD(today(),-2))})");W(900)
    ok(pg.locator('button[data-a="recCmp"]').count()>=1,'«FC y recuperación» enlaza con la comparación')
    pg.locator('button[data-a="recCmp"]').first.click();W(1200)
    ok(E("location.hash")=='#evolucion' and E("P.ui.evoTab")=='resistencia' and pg.locator('#recEvo').count()==1 and E("!$('#recEvo').classList.contains('closed')"),'Abre Evolución › Resistencia con la comparación desplegada')
    # informe
    pg.click('button[data-a="repOpen"]');W(400);pg.fill('#rpC','Buen mes, seguimos.');MB(1);W(600)
    t=E("($('#printArea')||{}).innerText||''")
    ok((E("window.__printed") or 0)>=1 and all(x in t for x in ['Informe de entrenamiento','Resumen del periodo','Fuerza','Resistencia','Tests','Readaptación','Batería de alta','Buen mes, seguimos.']),'Informe con todos los apartados y el comentario',[x for x in ['Informe de entrenamiento','Resumen del periodo','Fuerza','Resistencia','Tests','Readaptación','Batería de alta','Buen mes, seguimos.'] if x not in t])
    E("window.dispatchEvent(new Event('afterprint'))");W(200)
    out();login('laura@x.com');W(800);go('evolucion');W(500)
    ok(pg.locator('button[data-a="repOpen"]').count()==1,'El deportista también puede sacar su informe')
    errs=[e for e in errs if 'preferencias en el dispositivo' not in e]
    ok(not errs,'Sin errores de página',errs[:4])
    print(f'{sum(res)}/{len(res)}')
    b.close()
