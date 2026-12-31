import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
from playwright.sync_api import sync_playwright
import re,glob
RAIZ=os.path.dirname(BASE);VER=re.search(r"const VERSION='([^']+)'",open(os.path.join(RAIZ,'sw.js'),encoding='utf-8').read()).group(1);NJS=len(glob.glob(os.path.join(RAIZ,'js','app*.js')))  # versión y nº de archivos actuales
mock=open(MOCK,encoding='utf-8').read();errs=[]
URL=os.environ.get('ASCENDR_URL','http://localhost:8765/index.html')
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME)
    ctx=b.new_context(viewport={'width':1280,'height':900},device_scale_factor=1)
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.fulfill(body=mock,content_type='application/javascript'))
    ctx.add_init_script("window.__HOMETEST=true;window.__BIBTEST=true;");ctx.add_init_script("""document.addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const h=document.querySelector('#modalRoot h2');if(h&&h.textContent==='Falta el esfuerzo percibido'&&!window.__keepRpe){const b=document.querySelector('#modalRoot button[data-mb="0"]');if(b)b.click()}if(!window.__keepMin){const m=document.querySelector('.day.sessmin .dayhead');if(m)setTimeout(()=>m.click(),0)}}).observe(document.body,{childList:true,subtree:true}))""")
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
    pg.goto(URL);W(800)
    E("navigator.serviceWorker.ready");W(1500);pg.reload();W(1500)
    ok(E("!!navigator.serviceWorker.controller"),'El service worker controla la página')
    ks=E("caches.keys()");ok('ascendr-'+VER in ks,f'Copia de la versión {VER}',ks)
    n=E("caches.open('ascendr-"+VER+"').then(c=>c.keys()).then(k=>k.filter(r=>/\\/js\\/app\\d+\\.js$/.test(r.url)).length)")
    ok(n==NJS,f'Los {NJS} archivos js descargados juntos',n)
    hits=[];pg.on('response',lambda r: hits.append((r.url,r.from_service_worker)))
    pg.reload();W(1500)
    js=[h for h in hits if '/js/app' in h[0]]
    ok(len(js)==NJS and all(h[1] for h in js),'Al recargar, la app sale de la copia (sin esperar a la red)',(len(js),sum(1 for h in js if h[1])))
    ctx.set_offline(True);pg.reload();W(1500)
    ok(pg.locator('#authForm').count()==1 and E("typeof APP_VER")=='string','Sin conexión también abre')
    ctx.set_offline(False);pg.reload();W(1200)
    E("caches.open('ascendr-5.06')");W(200)
    ctx.route('**/js/app31.js?vchk=*',lambda r:r.fulfill(body="const APP_VER='9.99';",content_type='application/javascript'))
    E("VCHK=false;versionCheck()");W(1500)
    ks=E("caches.keys()")
    ok(pg.locator('#updBan').count()==1 and 'ascendr-5.06' not in ks and 'ascendr-'+VER not in ks,'Si el servidor tiene otra versión: aviso «Actualizar» y borra las copias viejas',ks)
    errs2=[e for e in errs if 'favicon' not in e]
    ok(not errs2,'Sin errores de JavaScript',errs2[:3])
    print(f"{sum(res)}/{len(res)}")
    b.close()
