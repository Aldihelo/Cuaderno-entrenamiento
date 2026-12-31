import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys,json;pass
from mobh import *
D=DATOS+'/'
FILES=[D+'vald_cmj.csv',D+'vald_imtp.csv',D+'Ana_Lopez-Countermovement_Jump-2026.12.26-10.46.04.csv',D+'Ana_Lopez-Isometric_Mid-Thigh_Pull-2026.12.26-10.54.44.csv']
for (w,hh,mob) in [(1280,900,False),(390,844,True)]:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(800)
    if pg.locator('button.hcard[data-v="ent"]').count():pg.click('button.hcard[data-v="ent"]');W(600)
    E("S.active='depAna';P=S.profiles.depAna;P.ui.valTab='vald';go('valoraciones')");W(900)
    E("(()=>{const v=document.querySelector('#valdVal');const s=v&&v.closest('.sec.card.fold-col');if(s)s.querySelector('button[data-fold]').click()})()");W(400)  # v7.03: la plataforma sale contraída
    ok(E("document.querySelector('#valdFile').multiple"),f'[{w}] El botón admite varios archivos')
    pg.set_input_files('#valdFile',FILES);W(2500)
    t=E("document.querySelector('#modalRoot').textContent")
    ok('Resultados (métricas)' in t and 'Curvas fuerza-tiempo' in t,f'[{w}] Una sola vista previa con métricas y curvas',t[:200])
    ok(E("document.querySelectorAll('#modalRoot table')[1].querySelectorAll('tbody tr').length")==2,f'[{w}] Dos curvas: CMJ e IMTP')
    ok('3 de 4' in E("document.querySelectorAll('#modalRoot table')[1].textContent") and 'tirón corto o abortado' in t,f'[{w}] IMTP: 3 válidas de 4 y avisa del tirón abortado',E("document.querySelectorAll('#modalRoot table')[1].textContent"))
    ok('parece de' not in t,f'[{w}] No avisa de otra persona (el nombre del archivo coincide)')
    ok('Importar 4' in E("document.querySelector('#modalRoot').textContent"),f'[{w}] Importa los 4 archivos')
    h.MB(1);W(800)
    ok(E("P.vald.length")==2 and E("P.valdFt.length")==2,f'[{w}] 2 test y 2 curvas',E("[P.vald.length,(P.valdFt||[]).length]"))
    ok(E("__DB.vald_curvas&&__DB.vald_curvas.length")==2,f'[{w}] Las curvas van a la tabla aparte',E("__DB.vald_curvas&&__DB.vald_curvas.length"))
    ok(E("__DB.vald_curvas.every(r=>r.vald_id&&r.deportista_id==='depAna'&&r.reps.length>=3&&r.hz===500)"),f'[{w}] Enlazadas al test, con su perfil, frecuencia y repeticiones')
    ok(E("!JSON.stringify(P).includes('\"l\":[')"),f'[{w}] El perfil solo guarda el índice, no las curvas')
    # CMJ
    E("P.ui.valdOpen={'t:CMJ':true,'ft:CMJ':true};render()");W(900)
    ok(E("document.querySelectorAll('#vvFt0 polyline').length")==1,f'[{w}] CMJ: curva representativa',E("document.querySelectorAll('#vvFt0 polyline').length"))
    ok(E("document.querySelectorAll('#vvFt0 rect title').length")==5 and 'Propulsión' in E("document.querySelector('#vvFt0').textContent"),f'[{w}] Con las 5 fases',E("document.querySelector('#vvFt0').textContent")[:120])
    reps=E("[...document.querySelectorAll('#valdVal [data-a=\"ftOk\"]')].map(b=>b.textContent)")
    ok(len(reps)==3 and sum('representativa' in r for r in reps)==1 and sum('mejor' in r for r in reps)==1,f'[{w}] 3 repeticiones con representativa y mejor marcadas',reps)
    ok(any('42,1 cm' in r and 'mejor' in r for r in reps),f'[{w}] La mejor es el salto de 42,1 cm',reps)
    pos=E("(()=>{const t=document.querySelector('#valdVal .vfold .vfbody').innerHTML;return [t.indexOf('vvFt0'),t.indexOf('<h3>Evolución</h3>'),t.indexOf('<h3 style=\"margin-top:14px\">Notas</h3>')]})()")
    ok(0<pos[0]<pos[1]<pos[2],f'[{w}] Orden: métricas, curva, evolución… y notas al final',pos)
    E("A.ftMode({k:'CMJ',v:'all'})");W(700)
    ok(E("document.querySelectorAll('#vvFt0 polyline').length")==3,f'[{w}] «Todas» superpone las 3',E("document.querySelectorAll('#vvFt0 polyline').length"))
    E("A.ftMode({k:'CMJ',v:'best'});A.ftCh({k:'CMJ',v:'lr'})");W(700)
    ok(E("document.querySelectorAll('#vvFt0 polyline').length")==2,f'[{w}] Izquierda y derecha: 2 líneas')
    # IMTP
    E("P.ui.valdOpen={'t:IMTP':true,'ft:IMTP':true};render()");W(900)
    ok(E("document.querySelectorAll('#vvFt1 circle').length")==3 and '200 ms' in E("document.querySelector('#vvFt1').textContent"),f'[{w}] IMTP: marcas de 100 y 200 ms y pico',E("document.querySelector('#vvFt1').textContent")[:120])
    ok(__import__('re').search(r'Pico 28(1[5-9]|2[01]) N',E("document.querySelector('#vvFt1').textContent")) is not None,f'[{w}] La representativa es el tirón de ≈ 2818 N (el más cercano a la media de los válidos)',E("document.querySelector('#vvFt1').textContent")[-60:])
    off=E("[...document.querySelectorAll('#valdVal [data-a=\"ftOk\"]')].filter(b=>b.getAttribute('aria-pressed')==='false').map(b=>b.textContent)")
    ok(len(off)==1 and '2466' in off[0],f'[{w}] El tirón abortado sale como «no se cuenta»',off)
    fid=E("P.valdFt.find(x=>x.tipo==='IMTP').id")
    E(f"A.ftOk({{id:'{fid}',i:'1'}})");W(600)
    ok(E(f"P.valdFt.find(x=>x.id==='{fid}').ok[1]")==True,f'[{w}] Se puede contar con un clic')
    E(f"A.ftOk({{id:'{fid}',i:'1'}})");W(600)
    # recarga desde el servidor
    E(f"delete FTC['{fid}'];FTQ.clear();render()");W(1200)
    ok(E("document.querySelectorAll('#vvFt1 polyline').length")==1,f'[{w}] Sin la curva en memoria, la carga de la tabla y la dibuja')
    # notas
    vid=E("P.vald.find(x=>x.tipo==='IMTP').id")
    E(f"A.valdNota({{id:'{vid}'}})");W(500)
    pg.fill('#vnTxt','Agarre con straps. El 2.º tirón se abortó por mala posición.');h.MB(1);W(600)
    ok(E(f"P.vald.find(x=>x.id==='{vid}').nota")=='Agarre con straps. El 2.º tirón se abortó por mala posición.',f'[{w}] Se guarda la nota del test')
    ok('Agarre con straps' in E("document.querySelector('#valdVal').textContent"),f'[{w}] Y se ve en Valoraciones')
    # pruebas importadas
    E("P.ui.valdOpen={'regs':true};render()");W(600)
    t=E("[...document.querySelectorAll('#valdVal .vfold')].pop().textContent")
    ok(t.count('Enlazada')==2 and 'Curvas fuerza-tiempo' in t,f'[{w}] Pruebas importadas lista las curvas enlazadas',t[-200:])
    # deportista / solo lectura (v7.01: «Vista deportista»)
    E("XA.viewAs()");W(900)
    E("P.ui.evoTab='fuerza';P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:valdEvo']=true;go('evolucion')");W(700)
    E("P.ui.valdOpen={'t:IMTP':true,'ft:IMTP':true};render()");W(900)
    ok(E("!!document.querySelector('#valdEvo svg[id^=\"veFt\"] polyline')"),f'[{w}] El deportista ve la curva')
    ok(E("!document.querySelector('#valdEvo [data-a=\"ftOk\"],#valdEvo [data-a=\"valdNota\"]')"),f'[{w}] Sin botones de edición en solo lectura')
    ok('Agarre con straps' in E("document.querySelector('#valdEvo').textContent"),f'[{w}] La nota la ve también el deportista')
    E("XA.viewAs()");W(900)
    ok(w>400 or E("document.documentElement.scrollWidth<=innerWidth+1"),f'[{w}] Sin desbordamiento horizontal',E("[document.documentElement.scrollWidth,innerWidth]"))
    if mob:pg.screenshot(path=SALIDA+'/ft_imtp.png',full_page=False)
    # solo curva
    E("go('valoraciones')");W(500)
    E("P._v=P.vald;P.vald=[];P.ui.valdOpen={};render()");W(600)
    ok('solo curva' in E("document.querySelector('#valdVal').textContent"),f'[{w}] Una curva sin CSV sale como «solo curva»')
    E("P.vald=P._v;delete P._v;render()");W(500)
    # borrar
    cid=E("P.valdFt.find(x=>x.tipo==='CMJ').id")
    E(f"A.ftDel({{id:'{cid}'}})");W(400);h.MB(1);W(800)
    ok(E("P.valdFt.length")==1 and E("__DB.vald_curvas.length")==1 and E("P.vald.length")==2,f'[{w}] Borrar una curva no toca las métricas',E("[P.valdFt.length,__DB.vald_curvas.length,P.vald.length]"))
    # reimportar el mismo archivo no duplica
    pg.set_input_files('#valdFile',[FILES[3]]);W(2500)
    ok('Actualiza' in E("document.querySelector('#modalRoot').textContent"),f'[{w}] Reimportar la curva la marca como «Actualiza»');h.MB(1);W(800)
    ok(E("P.valdFt.length")==1 and E("__DB.vald_curvas.length")==1,f'[{w}] Y no la duplica')
    ok(not errs,f'[{w}] Sin errores de página',errs[:3])
    b.close()
print(f"{sum(h.res)}/{len(h.res)}")
