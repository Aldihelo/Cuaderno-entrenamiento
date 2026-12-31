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
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'");out();signup('Laura','laura@x.com');out();signup('Pepe','pepe@x.com');E("__DB.usuarios[2].rol='entrenador'");out()
    login('admin@x.com')
    go('deportistas');E("(async()=>{await loadUsers();A.addUserAth({id:__DB.usuarios.find(u=>u.email==='laura@x.com').id})})()");W(500);MB();W(2500)
    import json,glob,uuid
    D=DATOS+'/repositorio/'
    les=[json.load(open(f)) for f in sorted(glob.glob(D+'les_*.json')) if not f.endswith('les_sin.json')]+json.load(open(D+'les_sin.json'))
    tests=[];[tests.extend(json.load(open(D+f))) for f in ['tests_o1.json','tests_o2.json','tests_o3.json','tests_f1.json','tests_f2.json','tests_f3.json']]
    LID={l['nombre']:str(uuid.uuid4()) for l in les};TID={t['n']:str(uuid.uuid4()) for t in tests}
    def fz(fs):return [{'id':str(uuid.uuid4())[:8],'nombre':f['nombre'],'objetivos':[{'id':str(uuid.uuid4())[:8],'texto':o,'tipo':'dico','meta':None,'unidad':'','testId':'','campo':'valor'} for o in f['objetivos']],'tests':[]} for f in fs]
    LR=[];TR=[]
    for l in les:
        V=[{'id':str(uuid.uuid4())[:8],'nombre':v['nombre'],'fases':fz(v['fases'])} for v in l.get('variantes',[])]
        LR.append({'id':LID[l['nombre']],'nombre':l['nombre'],'descripcion':l.get('descripcion',''),'fases':V[0]['fases'] if V else fz(l.get('fases',[])),'variantes':V,'fuente':l.get('fuente','')})
    for t in tests:
        TR.append({'id':TID[t['n']],'nombre':t['n'],'descripcion':'','unidad':t.get('u',''),'bilateral':bool(t.get('bil')),'mejor':t.get('mejor','mayor'),'tipo':t['tipo'],'evalua':t['ev'],'positivo':t['pos'],'signos':t['sig'],'validez':t['val'],'fiabilidad':t['fia'],'referencia':'','resultado':t['res'],'complementarios':[TID[c] for c in t.get('comp',[]) if c in TID],'lesiones':[LID[c] for c in t.get('les',[]) if c in LID]})
    pg.goto(URL);W(500)
    signup('Alba','admin@x.com');E("__DB.usuarios[0].rol='admin'");out();signup('Laura','laura@x.com');out()
    E("(d)=>{__DB.lesiones=d.l;__DB.tests=d.t}",{'l':LR,'t':TR})
    login('admin@x.com')
    go('deportistas');E("(async()=>{await loadUsers();A.addUserAth({id:__DB.usuarios.find(u=>u.email==='laura@x.com').id})})()");W(500);MB();W(2500)
    ok(E("TESTS.length")==67 and E("LESIONES.length")==24,'Catálogo cargado',(E("TESTS.length"),E("LESIONES.length")))
    go('repositorio');W(400);pg.click('button[data-a="repoTab"][data-v="tests"]');W(500)
    ok(pg.locator('.tcard').count()==67,'Lista de test',pg.locator('.tcard').count())
    pg.click('button[data-a="tFilt"][data-v="funcional"]');W(300);nf=pg.locator('.tcard').count()
    ok(0<nf<67,'Filtro funcionales',nf)
    pg.click('button[data-a="tFilt"][data-v="todos"]');W(300)
    pg.fill('#tQ','lachman');W(400);ok(pg.locator('.tcard').count()==1,'Buscador de test')
    pg.click('.tcard button[data-a="tOpen"]');W(300)
    txt=pg.locator('.tcard .tdet').inner_text()
    ok('Integridad del LCA' in txt and 'Pivot shift' in txt and 'Cuándo es positivo' in txt,'Ficha del test: evalúa, positivo y complementarios',txt[:120])
    pg.click('.tdet button[data-a="lGo"]');W(500)
    ok(E("__app.P.ui.repoTab")=='les' and pg.locator('.tcard.on').count()==1,'Del test a su lesión')
    det=pg.locator('.tcard.on .tdet').inner_text();ok('Test recomendados' in det and 'Se recomienda' in det,'La lesión muestra test recomendados',det[-200:])
    pg.fill('#lQ','menisco');W(400);pg.click('#main .tcard button[data-a="lOpen"]');W(300)
    ok(pg.locator('button[data-a="lVar"]').count()==2,'Variantes de la lesión con botones')
    pg.click('button[data-a="lVar"][data-v="1"]');W(300);ok('Sutura' in pg.locator('.tcard.on .tdet').inner_text(),'Cambiar de variante')
    pg.fill('#lQ','túnel');W(400);pg.click('#main .tcard button[data-a="lOpen"]');W(300)
    d2=pg.locator('.tcard.on .tdet').inner_text();ok('Sin protocolo' in d2 and 'Phalen' in d2,'Lesión sin protocolo con test recomendados')
    # nuevo test manual asociado a una lesión
    pg.click('button[data-a="repoTab"][data-v="tests"]');W(300);pg.fill('#tQ','');W(200)
    pg.click('button[data-a="testEdit"]:not([data-id])');W(400)
    pg.fill('#tsN','Test de prueba manual');pg.select_option('#tsT','ortopedico');pg.fill('#tsE2','Algo');pg.fill('#tsP','Si duele')
    lid=E("LESIONES.find(l=>l.nombre==='Síndrome del túnel carpiano').id");pg.check(f'input[name="tsL"][value="{lid}"]')
    MB(1);W(800)
    ok(E(f"__DB.tests.some(t=>t.nombre==='Test de prueba manual'&&t.lesiones.includes('{lid}')&&t.tipo==='ortopedico'&&t.resultado==='posneg')"),'Test manual guardado y asociado a la lesión')
    # editar lesión: test recomendados y variante nueva
    pg.click('button[data-a="repoTab"][data-v="les"]');W(300);E(f"A.lesEdit({{id:'{lid}'}})");W(400)
    ok(E("LDRAFT.rec.length")>=3,'El editor marca los test recomendados',E("LDRAFT.rec.length"))
    pg.click('button[data-a="ldVarAdd"]');W(300);ok(pg.locator('button[data-a="ldVar"]').count()==2,'Añadir variante en el editor')
    pg.click('button[data-a="lesSave"]');W(900)
    ok(E(f"__DB.lesiones.find(l=>l.id==='{lid}').variantes.length")==2,'Lesión guardada con variantes')
    # asignar lesión con variante
    E("A.openAth({id:Object.values(S.profiles).find(p=>p.name==='Laura').id})");W(800)
    mid=E("LESIONES.find(l=>l.nombre==='Lesión de menisco').id")
    E("A.lesAssign()");W(300);pg.select_option('#laL',mid);W(200)
    ok(pg.locator('#laVw').is_visible(),'Al asignar, se elige la variante')
    pg.select_option('#laV','1');pg.locator('#modalRoot button',has_text='Asignar').click();W(700)
    les0=E("__app.P.les.at(-1)");ok('Sutura' in les0['nombre'] and len(les0['fases'])==3 and 'Protección' in les0['fases'][0]['nombre'],'Se copia la variante elegida',les0['nombre'])
    go('programacion');E("__app.P.ui.progView='obj';render()");W(600)
    print('DBG',E("document.querySelector('#lesSec')?document.querySelector('#lesSec').innerText.slice(0,300):'no lesSec'"),E("JSON.stringify(__app.P.les.map(l=>[l.lesionId,l.alta]))"),E("__app.P.ui.progView"))
    ok(pg.locator('button[data-a="lesRecAsig"]').count()>=1,'Test recomendados en la lesión del deportista')
    pg.locator('button[data-a="lesRecAsig"]').first.click();W(400)
    ok(len(E("__app.P.testAsig||[]"))>=3,'Asignar test recomendados',len(E("__app.P.testAsig||[]")))
    print('PAGEERRS',errs)
    print(f'{sum(res)}/{len(res)}')
    b.close()
