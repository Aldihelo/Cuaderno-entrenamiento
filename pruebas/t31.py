import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
from playwright.sync_api import sync_playwright
mock=open(MOCK,encoding='utf-8').read();errs=[]
URL=os.environ.get('ASCENDR_URL','http://localhost:8765/index.html')
def ok(c,name,info=''):print(('OK  ' if c else 'FALLA ')+'| '+name+' | '+str(info)[:180])
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME)
    ctx=b.new_context(viewport={'width':1366,'height':900})
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.fulfill(body=mock,content_type='application/javascript'))
    ctx.add_init_script("""document.addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const h=document.querySelector('#modalRoot h2');if(h&&h.textContent==='Falta el esfuerzo percibido'&&!window.__keepRpe){const b=document.querySelector('#modalRoot button[data-mb="0"]');if(b)b.click()}if(!window.__keepMin){const m=document.querySelector('.day.sessmin .dayhead');if(m)setTimeout(()=>m.click(),0)}}).observe(document.body,{childList:true,subtree:true}))""")
    pg=ctx.new_page();pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
    E=pg.evaluate;W=lambda ms=300:pg.wait_for_timeout(ms)
    pg.goto(URL);W(500)
    pg.click('button[data-a="auMode"][data-v="signup"]');pg.fill('#auName','A');pg.fill('#auEmail','admin@x.com');pg.fill('#auPw','secreto1');pg.check('#auPriv');pg.click('#authForm button[type=submit]');W(900)
    E("__DB.usuarios[0].rol='admin'");pg.click('#menuBtn');pg.click('#outBtn');W()
    pg.fill('#auEmail','admin@x.com');pg.fill('#auPw','secreto1');pg.click('#authForm button[type=submit]');W(1300)
    E("addProfile(blankProfile('Ana'))");W(400)
    E("""(()=>{const m=blankMeso('Meso 1',fd(addD(today(),-21)),6);m.main.push({id:uid(),name:'Sentadilla',mode:'vbt',v:[]},{id:uid(),name:'Press banca',mode:'vbt',v:[]});
      m.micro={0:{days:[{id:uid(),name:'Fuerza A',blocks:[{cat:'fuerza',items:[{name:'Sentadilla'},{name:'Zancada'},{name:'Plancha'}]}]}]}};P.mesos.push(m);
      const L=(n,o)=>{const d=fd(addD(today(),-n));P.log[d]=P.log[d]||{sessions:[]};P.log[d].sessions.push(o)};
      L(1,{id:uid(),status:'done',name:'Fuerza A',rpe:7,dur:60,blocks:[{cat:'fuerza',items:[{name:'Sentadilla',done:true,dSer:4,dReps:'6',dLoad:80,mode:'vbt'},{name:'Zancada',done:true,dSer:3,dReps:'10',dLoad:20},{name:'Plancha',done:false}]}]});
      L(3,{id:uid(),status:'extra',name:'Sesión libre',rpe:5,dur:40,blocks:[{cat:'fuerza',items:[{name:'Remo',done:true,dSer:3,dReps:'12',dLoad:40}]}]});
      L(4,{id:uid(),status:'skipped',name:'Fuerza B',blocks:[]});
      L(20,{id:uid(),status:'done',name:'Fuerza A',rpe:8,dur:70,blocks:[{cat:'fuerza',items:[{name:'Sentadilla',done:true,dSer:5,dReps:'5',dLoad:75,mode:'vbt'}]}]});
      touch(P.id);})()""")
    E("openProg(S.order[0])");W(500);E("P.ui.secOpen=Object.assign(P.ui.secOpen||{},{'evo:regLog':true,'evo:evoEj':true})");pg.click('#tabs a[href="#rendimiento"]');W(700)
    E("P.ui.evoTab='carga';render()");W(500)  # v7.01: «Registro de lo realizado» está en Rendimiento › Carga
    t=pg.locator('#regLog').inner_text()
    rows=pg.locator('#regLog tbody tr').all_inner_texts()
    ok(len(rows)==2 and '2 sesiones realizadas' in t and '1 no realizada' in t,'Última semana: 2 sesiones realizadas (la no realizada aparte)',[l for l in t.split(chr(10)) if 'realizada' in l])
    ok('Fuerza A' in rows[0] and 'Realizada' in rows[0] and len(rows[0].split(chr(9)))==3,'Cada sesión con fecha, estado y similitud (diseño desde la v2; sin plan enlazado, «—»)',rows[0].replace('\n',' | ')[:170])
    ok('Sesión libre' in rows[1] and 'No planificada' in rows[1],'Sesiones no planificadas también aparecen',rows[1].replace('\n',' | ')[:120])
    pg.select_option('select[data-u="regRange"]','30');W(500)
    rows=pg.locator('#regLog tbody tr').all_inner_texts()
    ok(len(rows)==3,'Último mes: aparece también la de hace 20 días',len(rows))
    E("P.ui.evoTab='fuerza';render()");W(500)
    E("[...ehNames().values()].forEach(n=>{const r={id:'rm_'+nk(n),nombre:n,rm:true,propietario:ME.id};REPO.push(r);(window.__DB&&__DB.ejercicios||[]).push(r)});render()");W(400)  # v7.03: solo los ejercicios marcados «RM»
    opts=E("[...document.querySelectorAll('#evoEj select[data-u=\"evoEj\"] option')].map(o=>o.textContent)")
    ok(all(any(x in o for o in opts) for x in ['Sentadilla','Zancada','Remo']) and not any('Plancha' in o for o in opts),'Evolución por ejercicio: todos los ejercicios con carga (v6.03), no los que no se hicieron',opts)
    pg.select_option('select[data-u="evoEj"]',label='Sentadilla');W(500)
    E("document.querySelectorAll('#evoEj details').forEach(d=>d.open=true)");W(600)  # v7.03: el historial sale contraído
    tr=pg.locator('#evoEj .colbody > details tbody tr').all_inner_texts()
    ok(len(tr)==2 and '80 kg' in tr[0] and '75 kg' in tr[1],'Sentadilla: sus dos sesiones con la carga',[t.replace(chr(10),' ')[:80] for t in tr])
    b.close()
print('ERRORS',errs)
