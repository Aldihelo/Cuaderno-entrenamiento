import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
from playwright.sync_api import sync_playwright
mock=open(MOCK,encoding='utf-8').read();errs=[];res=[]
URL='http://localhost:8765/index.html'
def ok(c,name,info=''):res.append(bool(c));print(('OK  ' if c else 'FALLA ')+'| '+name+' | '+str(info)[:220])
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME)
    ctx=b.new_context(viewport={'width':1366,'height':900})
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.fulfill(body=mock,content_type='application/javascript'))
    ctx.add_init_script("Object.defineProperty(Navigator.prototype,'onLine',{get(){return sessionStorage.__OFFNAV!=='1'&&!window.__OFFNAV},configurable:true})")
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
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'");out();signup('Laura','laura@x.com');out()
    login('admin@x.com')
    go('deportistas');E("(async()=>{await loadUsers();A.addUserAth({id:__DB.usuarios.find(u=>u.email==='laura@x.com').id})})()");W(500);W(200);MB();W(2500)
    go('programacion');pg.click('button[data-a="newMeso"]');W();pg.fill('#mN','Meso');pg.fill('#mS',E("fd(addD(monday(today()),-21))"));MB();W(800)
    E("""mut(()=>{const m=curMeso();P.ui.meso=m.id;P.ui.week=curWeek(m);const wd=(today().getDay()+6)%7;
      m.micro[P.ui.week]={days:[{id:'dA',name:'Fuerza',wd:wd,type:'fuerza',blocks:[{id:'bA',cat:'fuerza',org:'vertical',name:'',items:[{id:'i1',role:'ppal',name:'Sentadilla',ser:3,reps:'6',load:'100'}],endu:[]}]}]}})""");W(500)
    save()
    out();login('laura@x.com');W(800)
    td=E("fd(today())");d2=E("fd(addD(today(),-1))")
    go('entrenamiento');W(400)
    if pg.locator('#modalRoot .modal').count():MB(0)
    E("""(()=>{const pl=planDaysOn(fd(today()))[0];addLog(fd(today()),sessFromPlan(pl,'done'));P.log[fd(today())].sessions[0].note='base';render()})()""");W(300)
    E("holdSave('all')");W(1500)
    if mtitle():MB(0)
    ok(E(f"__DB.registros.find(r=>r.fecha==='{td}').datos.sessions[0].note")=='base','Sesión guardada con conexión')
    W(1800);ok(E("IDB.get(ckey()).then(c=>!!(c&&c.saved))"),'Copia local de los datos en el dispositivo')
    sw=E("navigator.serviceWorker?navigator.serviceWorker.ready.then(r=>!!r.active).catch(()=>false):false")
    W(1500);ok(sw and E("caches.keys().then(k=>k.some(x=>x.startsWith('ascendr-')))"),'La app queda guardada (service worker y caché de la versión actual)',sw)
    # sin conexión
    E("window.__OFFNAV=true;window.__OFF=true;window.dispatchEvent(new Event('offline'))");W(400)
    ok(vis('#offBan') and 'Sin conexión' in E("$('#offBan').innerText"),'Aviso de «Sin conexión»')
    E(f"(()=>{{P.log['{td}'].sessions[0].note='local';HOLD.pid=P.id;HOLD.log.add('{td}');render()}})()");W(300)
    E("holdSave('log')");W(1500)
    ok(mtitle()!='No se pudo guardar','Guardar sin conexión no da error',mtitle())
    if mtitle():MB(0)
    go('inicio');W(500);pg.click(f'.cd[data-v="{td}"]');W(300);pg.fill('#comTx','Hecho sin cobertura');pg.click('button[data-a="comAdd"]');W(500);MB(0);W(1500)
    ok(E(f"__DB.registros.find(r=>r.fecha==='{td}').datos.sessions[0].note")=='base','Nada sube al servidor sin conexión')
    W(800);pend=E("IDB.get(pkey()).then(p=>p&&Object.keys(p.profiles).length)");ok(pend==1,'Cambios pendientes guardados en el dispositivo',pend)
    ok('dispositivo' in E("$('#offBan').innerText"),'El aviso indica que hay cambios en el dispositivo',E("$('#offBan').innerText"))
    # mientras tanto, en el servidor: el entrenador cambia la misma nota y comenta otro día
    E(f"""(()=>{{const r=__DB.registros.find(x=>x.fecha==='{td}');r.datos=JSON.parse(JSON.stringify(r.datos));r.datos.sessions[0].note='remoto';
      __DB.registros.push({{deportista_id:r.deportista_id,fecha:'{d2}',datos:{{sessions:[],coms:[{{id:'cR',uid:'u1',autor:'Alba',rol:'entrenador',txt:'Bien hecho',ts:new Date().toISOString()}}]}}}})}})()""")
    # recarga sin conexión: abre con la copia local
    E("sessionStorage.__DBSAVE=JSON.stringify(__DB);sessionStorage.__USER=JSON.stringify({id:ME.id,email:ME.email,user_metadata:{}});sessionStorage.__OFF='1';sessionStorage.__OFFNAV='1'")
    pg.reload();W(2500)
    ok(E("!!P")and E("P.name")=='Laura' and E(f"P.log['{td}'].sessions[0].note")=='local' and any(c['txt']=='Hecho sin cobertura' for c in E(f"P.log['{td}'].coms||[]")),'Sin conexión, al recargar abre con los datos y los cambios del dispositivo')
    ok(vis('#offBan'),'Sigue el aviso de sin conexión')
    # vuelve la conexión
    E("sessionStorage.__OFF='0';sessionStorage.__OFFNAV='0';window.__OFFNAV=false;window.__OFF=false;window.dispatchEvent(new Event('online'))");W(2500)
    ok(mtitle()=='Cambios en conflicto','Al volver la conexión pregunta qué prevalece en lo que cambió en los dos lados',mtitle())
    t=E("$('#modalRoot').innerText");ok('Sesiones y notas' in t and 'local' in t and 'remoto' in t,'Muestra mi versión y la del servidor',t[:300])
    ok(E("document.querySelectorAll('#modalRoot fieldset.cfl').length")==1,'Solo un conflicto (lo demás no se pisa)',E("document.querySelectorAll('#modalRoot fieldset.cfl').length"))
    pg.screenshot(path=SALIDA+'/conflicto.png')
    E("document.querySelector('#modalRoot input[name=cf0][value=r]').checked=true");MB(0);W(2500)
    r=E(f"__DB.registros.find(x=>x.fecha==='{td}').datos")
    ok(r['sessions'][0]['note']=='remoto','Prevalece lo elegido (la del servidor)',r['sessions'][0]['note'])
    ok(any(c['txt']=='Hecho sin cobertura' for c in r.get('coms',[])),'Y se guarda la nota hecha sin conexión (no chocaba)')
    ok(any(c['txt']=='Bien hecho' for c in E(f"__DB.registros.find(x=>x.fecha==='{d2}').datos.coms")),'El cambio del servidor en otro día se conserva')
    W(800);ok(not E("IDB.get(pkey()).then(p=>!!p)") and not vis('#offBan'),'Sin pendientes ni aviso al terminar')
    # salir borra la copia local
    E("sessionStorage.clear()");out();W(500);ok(not E("IDB.get('cache:'+__DB.usuarios[1].id).then(c=>!!c)"),'Al salir se borra la copia local')
    errs=[e for e in errs if 'preferencias en el dispositivo' not in e and 'Failed to fetch' not in e]
    ok(not errs,'Sin errores de página',errs[:4])
    print(f'{sum(res)}/{len(res)}')
    b.close()
