import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
from playwright.sync_api import sync_playwright
mock=open(MOCK,encoding='utf-8').read();errs=[]
URL=os.environ.get('ASCENDR_URL','http://localhost:8765/index.html')
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME)
    ctx=b.new_context(viewport={'width':1280,'height':900},device_scale_factor=1)
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.fulfill(body=mock,content_type='application/javascript'))
    ctx.add_init_script("""document.addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const h=document.querySelector('#modalRoot h2');if(h&&h.textContent==='Falta el esfuerzo percibido'&&!window.__keepRpe){const b=document.querySelector('#modalRoot button[data-mb="0"]');if(b)b.click()}if(!window.__keepMin){const m=document.querySelector('.day.sessmin .dayhead');if(m)setTimeout(()=>m.click(),0)}}).observe(document.body,{childList:true,subtree:true}))""")
    pg=ctx.new_page();pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    E=pg.evaluate;W=lambda ms=300:pg.wait_for_timeout(ms)
    def MB(i=1):pg.locator(f'#modalRoot button[data-mb="{i}"]').click();W(600)
    def out(): pg.click('#menuBtn');pg.click('#outBtn');W()
    def signup(n,e):
        pg.click('button[data-a="auMode"][data-v="signup"]');pg.fill('#auName',n);pg.fill('#auEmail',e);pg.fill('#auPw','secreto1');pg.check('#auPriv');pg.click('#authForm button[type=submit]');W(900)
    def login(e):pg.fill('#auEmail',e);pg.fill('#auPw','secreto1');pg.click('#authForm button[type=submit]');W(1500)
    def go(h):E(f"location.hash='{h}'");W(600)
    pg.goto(URL);W(500)
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'");out();signup('Laura','laura@x.com');out()
    login('admin@x.com')
    go('deportistas');E("(async()=>{await loadUsers();A.addUserAth({id:__DB.usuarios.find(u=>u.email==='laura@x.com').id})})()");W(500);W(200);MB();W(2500)
    go('programacion');pg.click('button[data-a="newMeso"]');W();pg.fill('#mN','Meso');pg.fill('#mS',E("fd(addD(monday(today()),-21))"));MB();W(800)
    E("""mut(()=>{const m=curMeso();const w=curWeek(m);P.ui.meso=m.id;P.ui.week=w;const wd=(today().getDay()+6)%7;
      m.main=[{id:uid(),name:'Sentadilla',mode:'vbt',ir:[],vel:[],pv:[],ser:[],ceE:[],ceT:[]}];m.main[0].ir[w]=75;m.main[0].vel[w]=0.8;m.main[0].pv[w]=20;
      m.micro[w]={days:[{id:'dA',name:'Fuerza',wd:wd,type:'fuerza',blocks:[{id:'bA',cat:'fuerza',org:'vertical',name:'',rIn:"30''",rOut:"2'",items:[
        {id:'i1',role:'ppal',name:'Sentadilla',ser:3,reps:'8',load:'100',rm:75,int:'rm',ctl:'pv',pv:20,mode:'vbt'},
        {id:'i2',role:'sec',name:'Press banca',ser:3,reps:'8',load:'60',rm:60,int:'rm',ctl:'ce',mode:'ce',ceE:8,ceT:16,sx:[null,{load:'65'}]},
        {id:'i3',role:'sec',name:'Remo con barra',ser:2,reps:'10',load:'50',rm:65,int:'rm',ctl:'',mode:'vbt'}],endu:[]}]}]};P.ui.openDay='dA';P.ui.seqOpen={bA:true}})""");W(600)
    res=[]
    def ok(c,name,info=''):res.append(bool(c));print(('OK  ' if c else 'FALLA ')+'| '+name+' | '+str(info)[:200])
    E("P.ui.progTab='micro';render()");W(500)
    if pg.locator('button[data-a="progTab"][data-v="micro"]').count():pg.click('button[data-a="progTab"][data-v="micro"]');W(500)
    pg.add_style_tag(content='.savebar{position:static!important}')
    blk=pg.locator('.blk').first
    blk.locator('button[data-a="itAdd"]').click();W(500)
    inp=blk.locator('input[data-b$=".name"]').last
    ok(inp.get_attribute('placeholder')=='Escribe o busca un ejercicio' and 'exn' in inp.get_attribute('class'),'Casilla del ejercicio visible con indicación')
    ok(blk.locator('button.exsb[data-a="repoPick"] svg').count()>=1 and '🔍' not in E("$('#main').innerText"),'Botón «Buscar» con icono, sin emoji')
    # buscar y crear
    blk.locator('button.exsb[data-a="repoPick"]').last.click();W(400)
    pg.fill('#pkQ','Hip thrust');W(300)
    ok(pg.locator('#pkL [data-new="repo"]').count()==1 and pg.locator('#pkL [data-new="only"]').count()==1,'Si no existe: crear y añadir, o usar solo aquí')
    pg.click('#pkL [data-new="repo"]');W(1200)
    names=E("curMeso().micro[curWeek(curMeso())].days[0].blocks[0].items.map(i=>i.name)")
    ok(names[-1]=='Hip thrust','El ejercicio creado se pone en la fila',names)
    ok(any(r['nombre']=='Hip thrust' for r in E("__DB.ejercicios")),'Y queda en el repositorio')
    ok(pg.locator('#modalRoot .modal').count()==0,'Se cierra el buscador')
    # usar solo aquí
    blk.locator('button[data-a="itAdd"]').click();W(400);blk.locator('button.exsb[data-a="repoPick"]').last.click();W(300)
    pg.fill('#pkQ','Zancada búlgara');W(200);pg.click('#pkL [data-new="only"]');W(800)
    names=E("curMeso().micro[curWeek(curMeso())].days[0].blocks[0].items.map(i=>i.name)")
    ok(names[-1]=='Zancada búlgara' and not any(r['nombre']=='Zancada búlgara' for r in E("__DB.ejercicios")),'Usar solo aquí: sin tocar el repositorio',names)
    # Enter elige uno existente
    blk.locator('button[data-a="itAdd"]').click();W(400);blk.locator('button.exsb[data-a="repoPick"]').last.click();W(300)
    pg.fill('#pkQ','hip THRUST');pg.press('#pkQ','Enter');W(800)
    names=E("curMeso().micro[curWeek(curMeso())].days[0].blocks[0].items.map(i=>i.name)")
    ok(names[-1]=='Hip thrust' and sum(1 for r in E("__DB.ejercicios") if r['nombre']=='Hip thrust')==1,'Intro con un nombre existente lo usa (sin duplicar)',names)
    # escribir directamente y añadir ahora
    blk.locator('button[data-a="itAdd"]').click();W(400);i=blk.locator('input[data-b$=".name"]').last;i.click();pg.keyboard.type('Peso muerto rumano');pg.keyboard.press('Tab');W(800)
    ok(blk.locator('button[data-a="repoAddName"]').count()==0 and 'se propondrá añadirlo al guardar' in blk.inner_text(),'Escrito a mano: aviso «se propondrá añadirlo al guardar» (sin «Añadir ahora», quitado en la v4.01)')
    pg.click('.savebar[data-part="datos"] button[data-a="holdSave"]');W(1500)
    ok('Peso muerto rumano' in E("$('#modalRoot').innerText"),'Al guardar, propone añadirlo al repositorio')
    MB(1);W(1200)
    ok(any(r['nombre']=='Peso muerto rumano' for r in E("__DB.ejercicios")),'Y al aceptarlo queda en el repositorio')
    blk.screenshot(path=SALIDA+'/ex_nuevo.png')
    blk.locator('button[data-a="itAdd"]').click();W(400);blk.locator('button.exsb[data-a="repoPick"]').last.click();W(300);pg.fill('#pkQ','Press militar');W(300)
    pg.locator('#modalRoot .box').screenshot(path=SALIDA+'/ex_buscar.png');MB(0)
    # iconos de notificaciones
    ok(E("!!document.querySelector('#notifBtn svg.ic')") and '🔔' not in E("document.querySelector('header').innerText"),'Campana con icono de línea')
    E("P.avisos=P.avisos||{};P.log=P.log||{};render()");W(300)
    pg.locator('header.top').screenshot(path=SALIDA+'/cabecera.png')
    pg.click('#notifBtn');W(400);ok(E("!document.querySelector('#notifPanel').hidden"),'El panel se abre')
    print(f'{sum(res)}/{len(res)}');print(errs)
