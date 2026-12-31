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
    def mtitle():return E("($('#modalRoot h2')||{}).textContent||''")
    pg.goto(URL);W(500)
    import json
    seed=json.load(open(DATOS+'/ddseed.json'))
    pg.goto(URL);W(500)
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'")
    aid=E("__DB.usuarios[0].id")
    for x in seed['les']+seed['tests']+seed['difs']:x['propietario']=aid
    E("s=>{__DB.lesiones=s.les;__DB.tests=s.tests;__DB.diferenciales=s.difs}",seed)
    out();login('admin@x.com');W(500)
    go('repositorio');pg.click('button.chip[data-v="dd"]');W(600)
    ok(pg.locator('.ddc').count()==13,'Los 13 cuadros clínicos',pg.locator('.ddc').count())
    regs=E("[...document.querySelectorAll('.ddreg')].map(x=>x.firstChild.textContent.trim())")
    ok(regs==['Hombro','Codo','Mano y muñeca','Columna lumbar y pelvis','Cadera e ingle','Muslo y glúteo','Rodilla','Tobillo y pie'],'Ordenados por región',regs)
    ok('Test eliminado' not in pg.locator('#ddList').inner_text() and 'Lesión eliminada' not in pg.locator('#ddList').inner_text(),'Todas las lesiones y test enlazados')
    pg.locator('#dd_D0 details summary').click();W(200);pg.screenshot(path='/tmp/dd4.png',full_page=False)
    ok(not [e for e in errs if 'PAGEERR' in e],'Sin errores de JavaScript',errs[:3])
    print(f'{sum(res)}/{len(res)}')
