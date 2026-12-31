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
    def MB(i=1):pg.locator(f'#modalRoot button[data-mb="{i}"]').click();W(500)
    mtitle=lambda:(pg.locator('#modalRoot h2').all_inner_texts() or [''])[0]
    def out(): pg.click('#menuBtn');pg.click('#outBtn');W()
    def signup(n,e):
        pg.click('button[data-a="auMode"][data-v="signup"]');pg.fill('#auName',n);pg.fill('#auEmail',e);pg.fill('#auPw','secreto1');pg.check('#auPriv');pg.click('#authForm button[type=submit]');W(900)
    def login(e):pg.fill('#auEmail',e);pg.fill('#auPw','secreto1');pg.click('#authForm button[type=submit]');W(1500)
    def go(h):E(f"location.hash='{h}'");W(500)
    def save(part='datos'):
        pg.click(f'.savebar[data-part="{part}"] button[data-a="holdSave"]');W(1300)
        if mtitle()=='¿Añadir al repertorio?':MB(0)
    pg.goto(URL);W(500)
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'");out();login('admin@x.com')
    E("A.profNew()");W(300);pg.fill('#npN','Ana');MB();W(1800)
    go('programacion');pg.click('button[data-a="newMeso"]');W();pg.fill('#mN','Meso 1');pg.fill('#mS',E("fd(monday(today()))"));MB();W(800)
    E("""mut(()=>{const m=curMeso();P.ui.meso=m.id;P.ui.week=curWeek(m);P.ui.progTab='micro';const w=P.ui.week;const td=today(),wd=(td.getDay()+6)%7,wd2=Math.min(6,wd+1);
      m.micro[w]={days:[{id:'dA',name:'Sesión A',wd:wd,type:'fuerza',blocks:[{id:uid(),cat:'fuerza',org:'vertical',name:'',items:[
        {id:uid(),name:'Sentadilla',role:'ppal',ser:3,reps:'8',load:'100',mode:'ce',ceE:null,ceT:null},
        {id:uid(),name:'Press',role:'ppal',ser:4,reps:'6',load:'',mode:'vbt',rm:60,pv:null}],endu:[]}]},
        {id:'dB',name:'Sesión B',wd:wd2,type:'fuerza',blocks:[]}]};P.ui.openDay='dA';
      P.vbt.push({id:uid(),date:fd(addD(today(),-1)),ex:'Press',load:85,vel:0.8,int:60,pv:null,repE:null,repT:null});
      P.vbt.push({id:uid(),date:fd(today()),ex:'Press',load:100,vel:0.6,int:80,pv:null,repE:null,repT:null});})""");W(600)
    sg=E("loadSug(curMeso(),P.ui.week,{name:'Press',mode:'vbt',rm:60},fd(today()))")
    ok(sg and sg['kr']==85 and sg.get('exp'),'60 %RM con registro explícito (85 kg a 0,8 m/s): propone 85 kg',sg and sg['txt'])
    sg2=E("loadSug(curMeso(),P.ui.week,{name:'Press',mode:'vbt',rm:65},fd(today()))");rm=E("rmInfo('Press',fd(today())).rm")
    ok(sg2 and sg2['kr']==(int(rm*0.65/2.5+0.5))*2.5 and not sg2.get('exp'),'65 %RM sin registro explícito: estima con el RM',[sg2 and sg2['txt'],rm])
    ok('registrado al 60 %RM' in E("$('#main').innerText"),'La programación muestra la carga del registro explícito')
    # bloque complementario
    pg.click('button[data-a="compAdd"]');W(500)
    ok(pg.locator('#compSec .blk.comp').count()==1,'Crear un bloque complementario en el microciclo')
    pg.locator('#compSec input[data-b$=".name"]').first.fill('Core');pg.keyboard.press('Tab');W(400)
    pg.click('#compSec button[data-a="itAdd"]');W(400)
    pg.locator('#compSec input[data-b$=".items.0.name"]').fill('Plancha');pg.keyboard.press('Tab');W(400)
    pg.locator('#compSec input[data-b$=".items.0.reps"]').fill('30');pg.keyboard.press('Tab');W(400)
    wd=E("(today().getDay()+6)%7");wd3=(wd+3)%7
    pg.locator(f'#compSec input[data-a="compWd"][data-wd="{wd}"]').click();W(500);pg.locator(f'#compSec input[data-a="compWd"][data-wd="{wd3}"]').click();W(500)
    cp=E("curMeso().micro[P.ui.week].comp[0].wds")
    ok(cp==sorted([wd,wd3]),'Colocado en dos días de la semana, uno sin sesión',cp)
    ok(E("curMeso().micro[P.ui.week].days.every(d=>!d.blocks.some(b=>b.compRef))"),'La sesión no lleva el bloque dentro')
    pg.locator('#compSec input[data-b$=".items.0.reps"]').fill('40');pg.keyboard.press('Tab');W(500)
    cp=E("allPlanDays().filter(x=>x.d.compRef).map(x=>x.d.blocks[0].items[0].reps)")
    ok(cp==['40','40'],'Editarlo cambia en todos los días',cp)
    save();ok(not E("__hold().datos"),'Programación guardada')
    # entrenamiento
    go('entrenamiento');pg.click('button[data-a="ciAddDate"]');W(400)
    for k,v in [('fatigue','3'),('sleepQty','8'),('sleepQual','7'),('stress','2'),('painPre','1')]:pg.fill('#wg_'+k,v)
    MB(1);W(1300);MB(0)
    pg.click('button[data-a="logStart"][data-id="dA"][data-v="done"]');W(1200)
    s=E("P.log[fd(today())].sessions[0]")
    press=[it for bl in s['blocks'] for it in bl['items'] if it['name']=='Press'][0]
    ok(press['dLoad']==85,'Entrenamiento propone la carga del %RM (85 kg)',press['dLoad'])
    ok(not any(bl.get('compRef') for bl in s['blocks']),'La sesión registrada no incluye el bloque complementario (va aparte)')
    sim=lambda:E("similarity(P.log[fd(today())].sessions[0],fd(today()))")
    ok(round(sim())==100,'Igual que lo planificado: 100 %',sim())
    idx=E("P.log[fd(today())].sessions[0].blocks[0].items.findIndex(i=>i.name==='Sentadilla')")
    E(f"mut(()=>{{P.log[fd(today())].sessions[0].blocks[0].items[{idx}].dLoad=108}})");W(400)
    ok('Aumenta el riesgo' not in E("$('#main').innerText"),'Carga +8 %: no avisa de riesgo',sim())
    E(f"mut(()=>{{P.log[fd(today())].sessions[0].blocks[0].items[{idx}].dLoad=115}})");W(400)
    t=E("$('#main').innerText")
    ok(sim()<100 and 'Aumenta el riesgo de lesión' in t and 'Sentadilla: intensidad +15 %' in t,'Carga +15 %: baja la similitud y avisa del riesgo de lesión',sim())
    E(f"mut(()=>{{const it=P.log[fd(today())].sessions[0].blocks[0].items[{idx}];it.dLoad=100;it.dSer=2}})");W(400)
    t=E("$('#main').innerText");ok(sim()<100 and 'Aumenta el riesgo' not in t,'Volumen −33 %: baja la similitud, sin aviso de riesgo',sim())
    E(f"mut(()=>{{const it=P.log[fd(today())].sessions[0].blocks[0].items[{idx}];it.dSer=3;it.dReps='10'}})");W(400)
    t=E("$('#main').innerText");ok('volumen +25 %' in t,'Volumen +25 % (series × reps): avisa',sim())
    ok(pg.locator('button[data-a="compLog"]').count()>=1,'En Entrenamiento se puede añadir un bloque complementario')
    n0=E("P.log[fd(today())].sessions.length");pg.locator('button[data-a="compLog"]').first.click();W(400);pg.locator('#modalRoot [data-cpi="0"]').click();W(500)
    ok(E("P.log[fd(today())].sessions.length")==n0+1,'Seleccionado: se añade como sesión complementaria aparte')
    save('log');ok(len(E("__DB.registros"))==1,'Sesión guardada')
    # registrar la complementaria de hoy y cambiar el bloque después
    vid=E("allPlanDays().find(x=>x.d.compRef&&x.date===fd(today())).d.id")
    pg.click(f'button[data-a="logStart"][data-id="{vid}"][data-v="done"]');W(900);save('log')
    go('programacion');pg.locator('#compSec input[data-b$=".items.0.reps"]').fill('50');pg.keyboard.press('Tab');W(500)
    lg=E(f"(()=>{{for(const L of Object.values(P.log))for(const s of L.sessions)if(s.planRef&&s.planRef.dayId==='{vid}')return s.blocks[0].items[0].reps}})()")
    pl=E(f"allPlanDays().filter(x=>x.d.compRef&&x.d.id!=='{vid}').map(x=>x.d.blocks[0].items[0].reps)")
    ok(lg=='40' and pl==['50'],'Tras realizar la complementaria de hoy, el cambio solo afecta al otro día',[lg,pl])
    ok('(realizada)' in E("$('#compSec').innerText"),'Lo indica en el bloque')
    save()
    pg.screenshot(path=SALIDA+'/pr2_micro.png',full_page=True)
    go('entrenamiento');pg.screenshot(path=SALIDA+'/pr2_ent.png',full_page=True)
    print('ERRORES:',errs[:8]);print(f'{sum(res)}/{len(res)}')
    b.close()
