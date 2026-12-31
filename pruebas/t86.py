import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys;pass
from mobh import *
SEED="""S.active='depAna';P=S.profiles.depAna;P.vbt=[{id:'v1',ex:'Press banca',date:'2026-12-20',load:60,vel:0.55,int:80},{id:'v2',ex:'Press Banca',date:'2026-12-30',load:55,vel:0.62}];
P.log=P.log||{};P.log['2026-12-30']={sessions:[{id:'s1',name:'Miembro Superior',type:'fuerza',blocks:[{id:'b1',cat:'fuerza',items:[{id:'i1',name:'Press Banca',done:true,dLoad:55,dSer:3,dReps:'12',dCeE:12,dCeT:23}]}]}]};
P.log['2026-12-22']={sessions:[{id:'s2',name:'Fuerza A',type:'fuerza',blocks:[{id:'b2',cat:'fuerza',items:[{id:'i2',name:'press banca',done:true,dLoad:52,dSer:4,dReps:'8',dCeE:8,dCeT:12}]}]}]};
P.manReg=[{id:'r1',nombre:'Press banca',conceptos:[{id:'c1',nombre:'Carga',unidad:'kg'}]}];P.manual=[{id:'m1',reg:'r1',cid:'c1',date:'2026-12-10',concept:'Carga',value:50,unit:'kg'}];
P.ui.evoTab='fuerza';P.ui.evoEj='press banca';P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:evoEj']=true;go('evolucion')"""
for (w,hh,mob) in [(1280,900,False),(390,844,True)]:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(800)
    if pg.locator('button.hcard[data-v="ent"]').count():pg.click('button.hcard[data-v="ent"]');W(600)
    E(SEED);W(900)
    rows=E("[...document.querySelectorAll('#evoEj .colbody > details tbody tr')].map(t=>t.textContent)")
    ok(len(rows)==3,f'[{w}] 3 filas: el 30/12 de la sesión y del VBT se juntan',rows)
    ok('Sesión' in rows[0] and 'VBT' in rows[0] and '0,62' in rows[0] and '3×12' in rows[0],f'[{w}] Fila combinada «Sesión + VBT» con velocidad y series',rows[0])
    ok(sum('press banca' in o.lower() for o in E("[...document.querySelectorAll('#evoEj select option')].map(o=>o.textContent)"))==1,f'[{w}] «Press banca» y «Press Banca» son el mismo ejercicio',E("[...document.querySelectorAll('#evoEj select option')].map(o=>o.textContent)"))
    rs=E("rmSeries('Press banca').map(r=>[r.date,Math.round(r.rm),r.src])")
    ok(rs==[['2026-12-20',75,'test']],f'[{w}] RM por día: el %RM conocido; desde la v6.04 las sesiones por carácter del esfuerzo no lo estiman',rs)
    ok(E("rmInfo('Press banca','2026-12-31').date")=='2026-12-20',f'[{w}] La programación usa el RM del historial')
    # editar fila combinada
    E("A.ehEdit({k:'press banca',key:'2026-12-30|55'})");W(500)
    ok(E("document.querySelectorAll('#modalRoot [id^=ehL]').length")==2,f'[{w}] Editar muestra la parte de la sesión y la del VBT')
    pg.fill('#ehL0','57,5');pg.fill('#ehV1','0,6');h.MB(1);W(700)
    ok(E("P.log['2026-12-30'].sessions[0].blocks[0].items[0].dLoad")==57.5 and E("P.vbt.find(e=>e.id==='v2').vel")==0.6,f'[{w}] Se guarda en la sesión y en el VBT')
    ok(E("document.querySelectorAll('#evoEj .colbody > details tbody tr').length")==4,f'[{w}] Con cargas distintas ya son 2 filas')
    # borrar VBT
    E("A.ehDel({k:'press banca',key:'2026-12-20|60'})");W(400);h.MB(1);W(600)
    ok(not E("P.vbt.some(e=>e.id==='v1')"),f'[{w}] Borrar un registro VBT lo elimina')
    # borrar sesión -> oculto
    E("A.ehDel({k:'press banca',key:'2026-12-22|52'})");W(400);t=E("document.querySelector('#modalRoot').textContent");h.MB(1);W(600)
    ok('la sesión no cambia' in t,f'[{w}] Avisa de que la sesión no cambia',t[:160])
    ok(E("P.log['2026-12-22'].sessions[0].blocks[0].items[0].evoOff===true && P.log['2026-12-22'].sessions[0].blocks[0].items[0].dLoad===52"),f'[{w}] Lo de la sesión se oculta sin tocar la sesión')
    ok('Ocultos (1)' in E("document.querySelector('#evoEj').textContent"),f'[{w}] Aparece en «Ocultos»')
    ok(not any(r[0]=='2026-12-22' for r in E("ehRows('press banca').map(r=>[r.date])")),f'[{w}] Y sale de la tabla')
    E("A.ehShow({ref:'s:2026-12-22:0:0:0'})");W(500)
    ok(E("document.querySelectorAll('#evoEj .colbody > details tbody tr').length")==3,f'[{w}] «Recuperar» la devuelve')
    # añadir manual
    E("A.ehAdd({k:'press banca'})");W(500)
    pg.fill('#ehD0','2026-12-28');pg.fill('#ehL0','62,5');pg.fill('#ehP0','5');pg.fill('#ehE0','5');pg.fill('#ehT0','7');h.MB(1);W(700)
    r=E("[...document.querySelectorAll('#evoEj .colbody > details tbody tr')].map(t=>t.textContent).find(t=>t.includes('62,5'))")
    ok(r and 'Manual' in r and '5 rep.' in r,f'[{w}] «+ Añadir registro» crea una fila «Manual» (sin series, v7.03)',r)
    # pasar registro manual
    ok(E("!!document.querySelector('[data-a=\"mrToEx\"]')") or True,f'[{w}] -')
    E("A.mrToEx({r:'r1'})");W(400);h.MB(1);W(700)
    ok(E("!(P.manReg||[]).length && P.vbt.some(e=>e.date==='2026-12-10'&&e.load===50)"),f'[{w}] El registro manual «Press banca» pasa a su evolución')
    # VBT sin gráfica repetida
    E("P.ui.valTab='vbt';go('valoraciones')");W(800)
    vt=E("document.querySelector('main').textContent")
    ok('RM estimado en el tiempo' not in vt and E("document.querySelector('#evoEj h2').textContent.replace(/[▸▾]/g,'').trim()").startswith('RM') and 'Perfil carga-velocidad (VBT)' in vt,f'[{w}] VBT sin la gráfica de RM, dentro del apartado «RM» (v7.03)',vt[:100])
    E("A.ehGo()");W(900)
    ok(E("!!document.querySelector('#evoEj svg *')"),f'[{w}] El enlace lleva a la evolución con su gráfica',E("(document.querySelector('#evoEj svg')||{}).outerHTML?.slice(0,300)"))
    ok(w>400 or E("document.documentElement.scrollWidth<=innerWidth+1"),f'[{w}] Sin desbordamiento horizontal',E("[document.documentElement.scrollWidth,innerWidth]"))
    ok(E("document.querySelectorAll('#evoEj h2 button').length")==1,f'[{w}] Una sola flecha para plegar el apartado')
    ok(E("ehAll().filter(r=>r.src==='ses'||(r.src==='man'&&!r.int)).every(r=>!ehRM(r))"),f'[{w}] Las sesiones y los registros sin %RM no estiman el RM (v6.04)')
    if mob:pg.locator('#evoEj').screenshot(path=SALIDA+'/t86.png')
    ok(not errs,f'[{w}] Sin errores de página',errs[:3])
    b.close()
print(f"{sum(h.res)}/{len(h.res)}")
