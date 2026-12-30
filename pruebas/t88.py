import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
from mobh import *
# v6.04: el RM sale solo de tests, %RM, autoevaluación y perfil carga-velocidad; las sesiones por C.E. no lo estiman
SEED="""S.active='depAna';P=S.profiles.depAna;P.vbt=[{id:'v1',ex:'Press banca',date:'2026-12-20',load:60,vel:0.55,int:80}];
P.log=P.log||{};P.log['2026-12-22']={sessions:[{id:'s2',name:'Fuerza A',type:'fuerza',blocks:[{id:'b2',cat:'fuerza',items:[{id:'i2',name:'press banca',mode:'ce',done:true,dLoad:70,dSer:3,dReps:'8',dCeE:8,dCeT:12}]}]}]};
P.mesos=P.mesos||[];P.mesos.push({id:'mT',name:'Test 6.04',start:'2026-12-21',weeks:1,main:[{id:'mx',name:'Remo con barra',mode:'ce',ir:[],vel:[],pv:[],ser:[],ceE:[],ceT:[]}],micro:{}});
P.log['2026-12-24']={sessions:[{id:'s3',name:'Test',type:'fuerza',blocks:[{id:'b3',cat:'autoeval',items:[{id:'i3',name:'Sentadilla',done:true,tries:[{load:100,reps:5}]}]}]}]};"""
with sync_playwright() as p:
    b,ctx,pg,errs=start(p,1280,900,False);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(800)
    if pg.locator('button.hcard[data-v="ent"]').count():pg.click('button.hcard[data-v="ent"]');W(600)
    E(SEED);W(500)
    rs=E("rmSeries('Press banca').map(r=>[r.date,Math.round(r.rm),r.src])")
    ok(rs==[['2026-12-20',75,'test']],'El RM sale del %RM conocido; la sesión 8(12) con 70 kg no lo cambia',rs)
    ok(E("rmInfo('Press banca','2026-12-31').rm")==75,'La programación usa el RM del test (75 kg), no uno inflado por la sesión')
    ok(E("ehAll().filter(r=>r.src==='ses').every(r=>!ehRM(r))"),'Ninguna fila de sesión aporta RM')
    au=E("rmSeries('Sentadilla').map(r=>[r.date,r.src])")
    ok(au==[['2026-12-24','auto']],'La autoevaluación hasta el fallo sí estima el RM',au)
    # la carga de la sesión, comparada con el RM vigente
    e=E("realEst({name:'Press banca'},'2026-12-22',60,'6')")
    ok(e and round(e['pct'])==80 and e['P'] and e['d']<=e['P'],'60 kg con RM 75 = 80 %RM y repeticiones posibles con Nuzzo',e)
    r=E("pautaOf({name:'Press banca',dLoad:60,dReps:'6'},{cat:'fuerza'},null,'2026-12-22').r")
    ok(any('hecho 6 de' in x for x in r),'Con menos repeticiones de las posibles: «hecho X de Y»',r)
    r=E("pautaOf({name:'Press banca',dLoad:60,dReps:'20'},{cat:'fuerza'},null,'2026-12-22').r")
    ok(any('más que las' in x and 'conviene repetir el test' in x for x in r),'Con más de las posibles avisa de que el RM probablemente ha subido',r)
    ok(E("rmInfo('Press banca','2026-12-31').rm")==75,'El aviso no cambia el RM')
    # sin RM: no se inventa
    ok('remo con barra' in E("exCatalog().main") and not E("rmInfo('Remo con barra','2026-12-22')"),'«Remo con barra» es principal y no tiene RM')
    if True:
      r=E("pautaOf({name:'Remo con barra',dLoad:50,dReps:'8'},{cat:'fuerza'},null,'2026-12-22').r")
      ok(any('Sin RM' in x for x in r) and not any('%RM' in x and '≈' in x for x in r),'Sin RM no estima %RM ni C.E. y propone un test',r)
    r=E("pautaOf({name:'Ejercicio sin catálogo',dLoad:50,dReps:'8'},{cat:'fuerza'},null,'2026-12-22').r")
    ok(r==[],'En ejercicios que no son principales, sin aviso',r)
    sg=E("loadSug(curMeso(),0,{name:'Remo inventado',mode:'vbt',rm:70},'2026-12-22')")
    ok(sg and sg.get('none'),'Sin RM, la carga sugerida no se calcula',sg)
    E("P.ui.evoTab='fuerza';P.ui.evoEj='press banca';P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:evoEj']=true;go('evolucion')");W(900)
    t=E("document.querySelector('#evoEj').textContent")
    ok('Las sesiones no cambian el RM' in t and 'carácter del esfuerzo (repeticiones posibles' not in t,'La evolución explica de dónde sale el RM',t[-400:])
    ok(not errs,'Sin errores de página',errs[:3])
    b.close()
print(f"{sum(h.res)}/{len(h.res)}")
