import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys;pass
from mobh import *
with sync_playwright() as p:
    b,ctx,pg,errs=start(p,1200,900,False);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    src=lambda:E("document.querySelector('.brand-logo').getAttribute('src')")
    fav=lambda:E("document.querySelector('link[rel=icon]').getAttribute('href')")
    E("__DB.usuarios.find(u=>u.email==='nico@x.com').rol='fisioterapeuta'")
    h.login('nico@x.com');W(500)
    ok(E("document.body.classList.contains('modo-fis')"),'El fisioterapeuta entra en Fisioterapia')
    ok(src()=='icon-fis.svg' and fav()=='icon-fis.svg','Logo e icono de la pestaña en azul verdoso',(src(),fav()))
    ok(E("document.querySelector('.brand-logo').complete&&document.querySelector('.brand-logo').naturalWidth>0"),'El logo verdoso se carga')
    h.out();ok(src()=='icon.svg' and fav()=='icon.svg','Al salir vuelve el dorado',(src(),fav()))
    h.login('admin@x.com');W(500)
    ok(src()=='icon.svg','En la pantalla de inicio, dorado',src())
    pg.locator('[data-a="modo"][data-v="fis"]').first.click();W(700)
    ok(E("document.body.classList.contains('modo-fis')") and src()=='icon-fis.svg','Al entrar en Fisioterapia, verdoso',src())
    pg.locator('#homeBtn').click();W(500)
    ok(src()=='icon.svg','Al volver al inicio, dorado',src())
    pg.locator('[data-a="modo"][data-v="ent"]').first.click();W(700)
    ok(src()=='icon.svg' and not E("document.body.classList.contains('modo-fis')"),'En Entrenamiento, dorado',src())
    ok(not errs,'Sin errores de JavaScript',errs)
    print(f'{sum(h.res)}/{len(h.res)}')
