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
    res=[]
    def ok(c,name,info=''):res.append(bool(c));print(('OK  ' if c else 'FALLA ')+'| '+name+' | '+str(info)[:220])
    def save(part='datos'):
        pg.click(f'.savebar[data-part="{part}"] button[data-a="holdSave"]');W(1300)
        if (pg.locator('#modalRoot h2').all_inner_texts() or [''])[0]:MB(0)
    pg.goto(URL);W(500)
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'");out();signup('Laura','laura@x.com');out();signup('Pepe','pepe@x.com');E("__DB.usuarios[2].rol='entrenador'");out()
    login('admin@x.com')
    go('deportistas');E("(async()=>{await loadUsers();A.addUserAth({id:__DB.usuarios.find(u=>u.email==='laura@x.com').id})})()");W(500);W(200);MB();W(2500)
    go('programacion');pg.click('button[data-a="newMeso"]');W();pg.fill('#mN','Meso');pg.fill('#mS',E("fd(addD(monday(today()),-21))"));MB();W(800)
    E("""mut(()=>{const m=curMeso();const w=curWeek(m);P.ui.meso=m.id;P.ui.week=w;const wd=(today().getDay()+6)%7;
      m.micro[w]={days:[{id:'dA',name:'Fuerza',wd:wd,type:'fuerza',blocks:[{id:'bA',cat:'fuerza',org:'vertical',name:'',rIn:"30''",rOut:"2'",items:[
        {id:'i1',role:'ppal',name:'Sentadilla',ser:4,reps:'6',load:'100',rm:80},
        {id:'i2',role:'sec',name:'Press banca',ser:3,reps:'8',load:'60',rm:60},
        {id:'i3',role:'sec',name:'Remo con barra',ser:3,reps:'10',load:'50',rm:65}],endu:[]}]}]};P.ui.openDay='dA'})""");W(600)
    E("P.ui.progTab='micro';render()");W(500)
    if pg.locator('button[data-a="progTab"][data-v="micro"]').count():pg.click('button[data-a="progTab"][data-v="micro"]');W(500)
    pg.add_style_tag(content='.savebar{position:static!important}')
    IT="curMeso().micro[curWeek(curMeso())].days[0].blocks[0].items"
    b0=lambda:pg.locator('.blk').first
    rows=lambda:E("[...document.querySelectorAll('.blk')[0].querySelectorAll('table.t tbody tr')].map(t=>(t.querySelector('input[data-b$=\".name\"]')||{}).value).filter(Boolean)")
    ok(b0().locator('.sersel button').count()==5,'4 series en total: Global, 1, 2, 3, 4')
    b0().locator('.sersel button[data-v="3"]').click();W(500)
    ok(rows()==['Sentadilla'],'Serie 4: solo aparece la sentadilla',rows())
    t=b0().locator('.sxout').inner_text() if b0().locator('.sxout').count() else ''
    ok('Press banca' in t and 'Remo con barra' in t and 'Sin serie' not in b0().inner_text(),'Los demás se indican aparte, sin filas «Sin serie»',t)
    pg.locator('.blk').first.screenshot(path=SALIDA+'/s4.png')
    # quitar el press banca solo de la serie 2
    b0().locator('.sersel button[data-v="1"]').click();W(500)
    ok(rows()==['Sentadilla','Press banca','Remo con barra'],'Serie 2: los tres ejercicios',rows())
    b0().locator('button[data-a="sxOff"][data-p$=".items.1"]').click();W(500)
    ok(E(IT+".length")==3 and E(IT+"[1].sx[1].off")==True and E(IT+"[1].ser")==3,'✕ en la serie 2 lo quita solo de esa serie (el ejercicio sigue)')
    ok(rows()==['Sentadilla','Remo con barra'] and 'Press banca' in b0().locator('.sxout').inner_text(),'Serie 2 sin el press banca, que queda como «No están en la serie 2»',rows())
    pg.locator('.blk').first.screenshot(path=SALIDA+'/s2quit.png')
    b0().locator('.sersel button[data-v="0"]').click();W(400);ok('Press banca' in rows(),'Serie 1: el press banca sigue')
    b0().locator('.sersel button[data-v="2"]').click();W(400);ok('Press banca' in rows(),'Serie 3: el press banca sigue')
    b0().locator('.sersel button[data-v=""]').click();W(400)
    ok('sin S2' in E("document.querySelectorAll('.blk')[0].querySelectorAll('table.t tbody tr')[1].innerText"),'Vista global: el press banca indica «sin S2»')
    b0().locator('button[data-a="seqTog"]').click();W(400)
    sq=E("[...document.querySelectorAll('.blk')[0].querySelectorAll('.seq summary')].map(s=>s.innerText)")
    ok(len(sq)==4 and '2 ejercicios' in sq[1] and '1 ejercicio' in sq[3],'Secuencia: serie 2 con 2 ejercicios y serie 4 con 1',sq)
    pt=E("planText("+IT+"[1])");ok('2×8 (sin S2)' in pt,'Texto del plan: 2×8 (sin S2)',pt)
    ok(E("aggPlan("+IT+"[1]).ser")=='2','La similitud cuenta 2 series del press banca')
    # volver a ponerlo
    b0().locator('.sersel button[data-v="1"]').click();W(400)
    b0().locator('.sxout button[data-a="sxOn"][data-p$=".items.1"]').click();W(500)
    ok(not E(IT+"[1].sx[1].off") and 'Press banca' in rows(),'«+ Añadir a esta serie» lo vuelve a poner')
    # añadir el remo a la serie 4 y quitarlo
    b0().locator('.sersel button[data-v="3"]').click();W(400)
    b0().locator('.sxout button[data-a="sxOn"][data-p$=".items.2"]').click();W(500)
    ok(str(E(IT+"[2].ser"))=='4' and rows()==['Sentadilla','Remo con barra'],'Remo añadido a la serie 4 (pasa a 4 series)',[E(IT+"[2].ser"),rows()])
    b0().locator('button[data-a="sxOff"][data-p$=".items.2"]').click();W(500)
    ok(str(E(IT+"[2].ser"))=='3','Quitarlo de su última serie lo deja en 3',E(IT+"[2].ser"))
    # añadir el press banca a la serie 4 con huecos: ya tiene 3 → 4
    # quitar la sentadilla de la serie 4: la serie 4 desaparece
    b0().locator('button[data-a="sxOff"][data-p$=".items.0"]').click();W(500)
    ok(str(E(IT+"[0].ser"))=='3' and b0().locator('.sersel button').count()==4 and b0().locator('.sersel button.on').inner_text()=='Global','Sin nadie en la serie 4, desaparece y vuelve a Global')
    # quitar press banca de S2 otra vez para el registro
    b0().locator('.sersel button[data-v="1"]').click();W(400);b0().locator('button[data-a="sxOff"][data-p$=".items.1"]').click();W(500)
    # serie 4 sólo con un ejercicio añadido con huecos: remo en S5? (comprobar series intermedias)
    E("(()=>{const it="+IT+"[2];})()")
    save()
    out();login('laura@x.com');go('entrenamiento');W(600)
    if pg.locator('#modalRoot .modal').count():MB(0)
    E("""(()=>{const pl=planDaysOn(fd(today()))[0];addLog(fd(today()),sessFromPlan(pl,'done'));render()})()""");W(600)
    if pg.locator('#modalRoot .modal').count():MB(0)
    pg.add_style_tag(content='.savebar{position:static!important}')
    blk=pg.locator('.blk').first
    blk.locator('.sersel button[data-v="1"]').click();W(500);blk=pg.locator('.blk').first
    rr=E("[...document.querySelectorAll('.blk')[0].querySelectorAll('table.t tbody tr')].map(t=>t.innerText.split('\\n')[0]+'|'+t.innerText.slice(0,60))")
    ok(blk.locator('input[data-b$=".items.1.dSer"]').count()==0 and 'Press banca' in blk.locator('.sxout').inner_text(),'Registro, serie 2: sin el press banca y con el aviso',rr)
    pg.locator('.blk').first.screenshot(path=SALIDA+'/reg_s2.png')
    sim=E("similarity(P.log[fd(today())].sessions[0],fd(today()))")
    ok(sim==100,'Sin tocar nada, similitud 100 %',sim)
    print(f'{sum(res)}/{len(res)}');print(errs)
