import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys;pass
from mobh import *
D=DATOS+'/'
FILES=[D+'vald_cmj.csv',D+'vald_imtp.csv',D+'Ana_Lopez-Countermovement_Jump-2026.12.26-10.46.04.csv',D+'Ana_Lopez-Isometric_Mid-Thigh_Pull-2026.12.26-10.54.44.csv']
for (w,hh,mob) in [(1280,900,False),(390,844,True)]:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(800)
    if pg.locator('button.hcard[data-v="ent"]').count():pg.click('button.hcard[data-v="ent"]');W(600)
    E("S.active='depAna';P=S.profiles.depAna;P.ui.valTab='vald';go('valoraciones')");W(900)
    pg.set_input_files('#valdFile',FILES);W(2500);h.MB(1);W(800)
    E("P.ui.valdOpen={'t:IMTP':true,'ft:IMTP':true};P.ui['ftCh:IMTP']='lr';render()");W(900)
    cols=E("[...document.querySelectorAll('#vvFt1 polyline')].map(p=>p.getAttribute('stroke'))")
    ok(cols==['#0072B2','#E69F00'],f'[{w}] Izquierda azul y derecha naranja',cols)
    sv=pg.locator('#vvFt1');bb=sv.bounding_box();sv.scroll_into_view_if_needed();bb=sv.bounding_box()
    cx,cy=bb['x']+bb['width']*0.45,bb['y']+bb['height']*0.5
    if mob:pg.touchscreen.tap(cx,cy)
    else:pg.mouse.click(cx,cy)
    W(400)
    t=E("(document.querySelector('#vvFt1 .ftread')||{}).textContent||''")
    ok(' s' in t and 'Izquierda:' in t and 'Derecha:' in t and ' N' in t,f'[{w}] Al pulsar un punto muestra tiempo y newtons de cada lado',t)
    if mob:pg.touchscreen.tap(cx,cy)
    else:pg.mouse.click(cx,cy)
    W(400)
    ok(not E("!!document.querySelector('#vvFt1 .ftread')"),f'[{w}] Volver a pulsarlo lo quita')
    if not mob:
      x0=E("document.querySelector('#vvFt1 polyline').getAttribute('points').split(' ').length")
      pg.mouse.move(bb['x']+bb['width']*0.12,bb['y']+bb['height']*0.5);pg.mouse.down();pg.mouse.move(bb['x']+bb['width']*0.3,bb['y']+bb['height']*0.55,steps=6);pg.mouse.up();W(500)
      ax=E("[...document.querySelectorAll('#vvFt1 text.ax')].map(t=>t.textContent)")
      ok(E("document.querySelector('#vvFt1').parentNode.querySelector('.ftzr').style.display")=='',f'[{w}] Al seleccionar una zona amplía y aparece «Quitar zoom»',ax[:12])
      z=E("Object.values(FTZ)[0]");ok(z and z['x'][1]-z['x'][0]<1.2 and z['y'] is None,f'[{w}] Arrastrar en horizontal amplía solo el tiempo',z)
      pg.click('#valdVal .ftzr');W(400)
      ok(E("document.querySelector('#vvFt1').parentNode.querySelector('.ftzr').style.display")=='none',f'[{w}] «Quitar zoom» vuelve a la vista completa')
      pg.mouse.move(bb['x']+bb['width']*0.12,bb['y']+bb['height']*0.2);pg.mouse.down();pg.mouse.move(bb['x']+bb['width']*0.3,bb['y']+bb['height']*0.6,steps=6);pg.mouse.up();W(500)
      ok(E("FTZ[Object.keys(FTZ)[0]].y!=null"),f'[{w}] Con un recuadro también amplía la fuerza')
      sv.dblclick();W(400)
      ok(E("Object.keys(FTZ).length")==0,f'[{w}] Doble clic quita el zoom')
    E("P.ui.valdOpen={'t:CMJ':true,'ft:CMJ':true};P.ui['ftMode:CMJ']='all';render()");W(900)
    cols=E("[...document.querySelectorAll('#vvFt0 polyline')].map(p=>p.getAttribute('stroke'))")
    ok(cols==['#0072B2','#E69F00','#009E73'],f'[{w}] «Todas»: azul, naranja y verde',cols)
    ok(E("document.querySelector('#vvFt0').closest('.vfbody').textContent.includes('Rep. 3')"),f'[{w}] Con leyenda de cada repetición')
    if mob:pg.locator('#vvFt0').scroll_into_view_if_needed();pg.locator('#vvFt0').screenshot(path=SALIDA+'/ft85_all.png')
    else:
      E("P.ui.valdOpen={'t:IMTP':true,'ft:IMTP':true};render()");W(800);sv=pg.locator('#vvFt1');sv.scroll_into_view_if_needed();bb=sv.bounding_box();pg.mouse.click(bb['x']+bb['width']*0.4,bb['y']+bb['height']*0.5);W(300);sv.screenshot(path=SALIDA+'/ft85_lr.png')
    ok(not errs,f'[{w}] Sin errores de página',errs[:3])
    b.close()
