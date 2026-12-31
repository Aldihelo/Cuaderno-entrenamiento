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
    ok(E("getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()")=='#25262b','Fondo gris pizarra #25262b')
    tabs=E("[...document.querySelectorAll('#tabs a')].map(a=>a.textContent)");ok('Mis clases' in tabs and tabs.index('Mis clases')==tabs.index('Mis deportistas')+2 and tabs.index('Mi entrenamiento')==tabs.index('Mis deportistas')+1,'«Mis clases» junto a «Mis deportistas»',tabs)
    pg.click('#menuBtn');ok(not pg.locator('#clasesBtn').is_visible(),'Ya no está en el menú');pg.click('#menuBtn')
    pg.click('#tabs a[href="#clases"]');W(800);ok(E("TAB")=='clases' and main().startswith('Mis clases'),'Abre «Mis clases»')
    go('deportistas');E("(async()=>{await loadUsers();A.addUserAth({id:__DB.usuarios.find(u=>u.email==='laura@x.com').id})})()");W(500);W(200);MB();W(2500)
    go('programacion');pg.click('button[data-a="newMeso"]');W();pg.fill('#mN','Meso');pg.fill('#mS',E("fd(monday(today()))"));MB();W(800)
    E("""mut(()=>{const m=curMeso();P.ui.meso=m.id;P.ui.week=curWeek(m);P.ui.progTab='micro';m.main.push({id:uid(),name:'Sentadilla',mode:'ce',ir:[],vel:[],pv:[],ser:[],ceE:[],ceT:[]});const wd=(today().getDay()+6)%7;
      m.micro[P.ui.week]={days:[{id:'dA',name:'Fuerza',wd:wd,type:'fuerza',blocks:[{id:uid(),cat:'fuerza',org:'vertical',name:'',items:[{id:uid(),name:'Sentadilla',role:'ppal',ser:3,reps:'6',load:'100',mode:'ce',ceE:6,ceT:8}],endu:[]}]}]};
      P.vbt.push({id:uid(),date:fd(addD(today(),-20)),ex:'Sentadilla',load:90,vel:0.7,int:70},{id:uid(),date:fd(addD(today(),-6)),ex:'Sentadilla',load:100,vel:0.6,int:76},{id:uid(),date:fd(addD(today(),-6)),ex:'Press banca',load:60,vel:0.8,int:65});
      P.vam.push({id:uid(),date:fd(addD(today(),-40)),kmh:16},{id:uid(),date:fd(addD(today(),-5)),kmh:17});
      P.manual.push({id:uid(),date:fd(addD(today(),-10)),concept:'CMJ',value:32,unit:'cm',note:''},{id:uid(),date:fd(addD(today(),-2)),concept:'CMJ',value:34,unit:'cm',note:''})})""");W(600)
    save()
    go('entrenamiento');pg.click('button[data-a="ciAddDate"]');W(300)
    for k,v in [('fatigue','3'),('sleepQty','8'),('sleepQual','7'),('stress','2'),('painPre','1')]:pg.fill('#wg_'+k,v)
    MB(1);W(1300);MB(0)
    pg.click('button[data-a="logStart"][data-id="dA"][data-v="done"]');W(1200)
    ok(pg.locator('.fatb').count()==5 and 'Fatiga al terminar la sesión' in main(),'Fatiga al terminar: escala 1–5 con caras y palabras')
    ok(all(w in main() for w in ['Nada cansado','Poco cansado','Algo cansado','Muy cansado','Agotado']),'Las cinco palabras')
    pg.locator('.fatb[data-v="4"]').click();W(400)
    ok(E("P.log[fd(today())].sessions[0].fatiga")==4 and pg.locator('.fatb.on[data-v="4"]').count()==1,'Marcar 4 «Muy cansado»')
    save('log');ok(E("__DB.registros[0].datos.sessions[0].fatiga")==4,'Guardado con el entrenamiento')
    # evolución
    go('evolucion');E("A.evoTab({v:'fuerza'})");E("P.ui.secOpen=Object.assign(P.ui.secOpen||{},{'evo:evoEj':true,'evo:regLog':true,'evo:manRegs':true});render()");W(500)  # v7.03: cambiar de capacidad contrae
    t=main();ok('Manual' not in E("[...document.querySelectorAll('[data-a=evoTab]')].map(b=>b.textContent).join()") ,'Sin pestaña «Manual» (los registros están en Fuerza)')
    ok('Intensidad realizada' not in t and 'Carga realizada y evaluaciones' not in t,'Quitadas las gráficas antiguas')
    E("[...ehNames().values()].forEach(n=>{const r={id:'rm_'+nk(n),nombre:n,rm:true,propietario:ME.id};REPO.push(r);(window.__DB&&__DB.ejercicios||[]).push(r)});render()");W(400)  # v7.03: solo los ejercicios marcados «RM»
    ok(pg.locator('#evoEj').count()==1,'Evolución por ejercicio')
    pg.select_option('select[data-u="evoEj"]',E("nk('Sentadilla')"));W(500)
    E("document.querySelectorAll('#evoEj details').forEach(d=>d.open=true)");W(600)  # v7.03: el historial sale contraído
    t=E("$('#evoEj').innerText")
    ok('Sesión' in t and 'VBT' in t,'Mezcla registros VBT y lo anotado en el entrenamiento (historial único, v6.03)',t[:300])
    ok('6(8)' in t and '125 kg' not in t,'Sesión con C.E. 6(8): se ve, pero desde la v6.04 no estima el RM (antes daba 125 kg)',t[:400])
    ok('70 %' in t and '128,6 kg' in t.replace('.',','),'VBT: carga, %RM y RM estimado',t)
    opts=E("[...document.querySelectorAll('select[data-u=evoEj] option')].map(o=>o.textContent)");ok(any('Press banca' in o for o in opts),'Se puede alternar entre ejercicios',opts)
    ok(E("!!document.querySelector('#evoEjKg path, #evoEjKg polyline, #evoEjKg circle')"),'Gráficas dibujadas')
    E("A.evoTab({v:'carga'})");W(400)  # v7.01: en Rendimiento › Carga
    t=E("$('#regLog').innerText");ok('Similitud' in t and 'Ejercicios realizados' not in t and 'Fuerza' in t,'Registro de lo realizado: sesión y similitud',t[:200])
    # registros manuales
    E("A.evoTab({v:'fuerza'})");W(400)
    ok('CMJ' in E("$('#manRegs').innerText"),'Los registros antiguos se conservan (CMJ)')
    pg.click('button[data-a="mrNew"]');W(300);MB(1);ok('nombre' in E("$('#mrErr').textContent"),'Exige nombre')
    E("REPO.push({id:'rc',nombre:'Composición corporal',planos:[]})");pg.fill('#mrNm','Composición corporal');MB(1);ok('concepto' in E("$('#mrErr').textContent"),'Exige al menos un concepto')
    pg.locator('.mrrow [data-mc="n"]').first.fill('Peso');pg.locator('.mrrow [data-mc="u"]').first.fill('kg')
    pg.click('#mrMore');W(200);pg.locator('.mrrow [data-mc="n"]').nth(1).fill('% graso');pg.locator('.mrrow [data-mc="u"]').nth(1).fill('%');MB(1);W(600)
    ok(E("P.manReg.length")==1 and E("P.manReg[0].conceptos.length")==2,'Registro con nombre y dos conceptos')
    ri=E("manRegs().findIndex(r=>r.nombre==='Composición corporal')")
    pg.fill(f'#mrD{ri}',E("fd(addD(today(),-14))"));pg.fill(f'#mrV{ri}_0','72');pg.fill(f'#mrV{ri}_1','14');pg.click(f'button[data-a="mrAddVals"][data-i="{ri}"]');W(600)
    ri=E("manRegs().findIndex(r=>r.nombre==='Composición corporal')")
    pg.fill(f'#mrV{ri}_0','71');pg.click(f'button[data-a="mrAddVals"][data-i="{ri}"]');W(600)
    ok(E("P.manual.filter(e=>e.reg===P.manReg[0].id).length")==3,'Valores añadidos (también con un solo concepto)')
    t=E("$('#manRegs').innerText");ok('Composición corporal' in t and 'último 71 kg' in t,'Tarjeta del registro con su evolución',t[:300])
    ci=E("manRegs().findIndex(r=>r.nombre==='CMJ')");pg.locator('button[data-a="mrConcAdd"]').nth(ci).click();W(300);pg.fill('#mcN','SJ');pg.fill('#mcU','cm');MB(1);W(500)
    ok(E("P.manReg.some(r=>r.nombre==='CMJ'&&r.conceptos.length===2)") and E("P.manual.filter(e=>e.concept==='CMJ').every(e=>e.reg)"),'Concepto extra en un registro antiguo')
    W(1500);ok(E("(__DB.deportistas.find(d=>d.nombre==='Laura')||{}).datos.manReg.length")==2,'Registros manuales guardados')
    # resistencia
    E("A.evoTab({v:'resistencia'})");W(500);ok(pg.locator('#vamEvoCard').count()==1 and 'de 16 a 17 km/h' in E("$('#vamEvoCard').innerText"),'Resistencia: evolución de la VAM (2 pruebas)')
    E("P.vam.splice(0,1)");E("render()");W(300);ok(pg.locator('#vamEvoCard').count()==0,'Con una sola prueba no se muestra')
    E("A.evoTab({v:'fuerza'})");W(300);pg.screenshot(path=SALIDA+'/evo_fuerza.png',full_page=True)
    go('entrenamiento');W(300)
    if pg.locator('.day.sessmin .dayhead').count():pg.locator('.day.sessmin .dayhead').first.click();W(400)
    pg.locator('.fatiga').first.screenshot(path=SALIDA+'/fatiga.png')
    out()
    login('laura@x.com')
    tabs=E("[...document.querySelectorAll('#tabs a')].map(a=>a.textContent)");ok('Rendimiento' in tabs,'Deportista: pestaña Rendimiento (antes Evolución)',tabs)
    go('evolucion');t=main();ok('RM' in t and 'Composición corporal' in t and not pg.locator('button[data-a="mrNew"]').count() and not pg.locator('button[data-a="mrAddVals"]').count(),'Ve su evolución y registros, sin poder añadir')
    ok('Mis clases' not in tabs,'Sin «Mis clases»')
    go('entrenamiento');ok(pg.locator('.fatb.on[data-v="4"]').count()==1,'Ve su fatiga registrada');out()
    login('pepe@x.com');ok('Mis clases' not in E("[...document.querySelectorAll('#tabs a')].map(a=>a.textContent).join()"),'Entrenador: sin «Mis clases»')
    print('ERRORES:',errs[:8]);print(f'{sum(res)}/{len(res)}')
    b.close()
