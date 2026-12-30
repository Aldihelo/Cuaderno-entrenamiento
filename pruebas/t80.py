import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys;pass
from mobh import *
def st(pg,E):return dict(h1=E("($('#main h1')||{}).textContent||''"),HOME=E("HOME"),MODO=E("MODO"),tabs=E("[...document.querySelectorAll('#tabs a,#tabs button')].map(a=>a.textContent.trim()).join(' / ')"),home=pg.locator('#homeBtn:visible').count(),
  repo=E("[...document.querySelectorAll('#topMenu > *,#tabs a')].filter(x=>/Repositorio/.test(x.textContent)&&getComputedStyle(x).display!=='none').length"))
for (w,hh,mob) in [(1280,900,False),(390,844,True)]:
 for caso in ['mixto','solofis','soloent']:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    ana=h.U('ana@x.com');adm=h.U('admin@x.com')
    if caso!='soloent':E(f"__DB.pacientes=[{{id:'paAna',nombre:'Ana López',email:'ana@x.com',user_id:'{ana}',fisio_id:'{adm}',deportista_id:null,datos:{{}},notif:'sesion',consentimiento:'2026-12-10T10:00:00Z',archivado:false}}]")
    if caso=='solofis':E("__DB.deportistas=__DB.deportistas.filter(d=>d.id!=='depAna')")
    h.login('ana@x.com');W(1300);s=st(pg,E)
    ok(s['h1']!='¿Dónde quieres trabajar?' and not s['HOME'] and s['home']==0,f'[{w}px·{caso}] Entra sin la pantalla de inicio',s)
    ok(s['repo']==0,f'[{w}px·{caso}] Sin repositorio (menú y pestañas)',s)
    if caso=='soloent':ok(s['MODO']=='ent' and 'Entrenamiento' in s['tabs'],f'[{w}px·{caso}] Abre su entrenamiento',s)
    if caso=='solofis':ok(s['MODO']=='fis' and 'Mis ejercicios' in s['h1'],f'[{w}px·{caso}] Abre sus ejercicios de fisioterapia',s)
    if caso=='mixto':
      ok(s['MODO']=='ent' and 'Mi entrenamiento' in s['tabs'] and 'Mis ejercicios' in s['tabs'],f'[{w}px·{caso}] Abre el entrenamiento con el selector Mi entrenamiento | Mis ejercicios',s)
      pg.click('#tabs .modosw button[data-v="fis"]');W(700);s=st(pg,E)
      ok(s['MODO']=='fis' and 'Mis ejercicios' in s['h1'] and 'Mi entrenamiento' in s['tabs'] and s['home']==0,f'[{w}px·{caso}] El selector pasa a sus ejercicios',s)
      pg.click('#tabs .modosw button[data-v="ent"]');W(700);s=st(pg,E)
      ok(s['MODO']=='ent' and s['h1']!='¿Dónde quieres trabajar?',f'[{w}px·{caso}] Y vuelve al entrenamiento',s)
      E("A.modo({v:'fis'})");W(3000);h.out()
      h.login('ana@x.com');W(1300);s=st(pg,E)
      ok(s['MODO']=='fis' and not s['HOME'],f'[{w}px·{caso}] Al volver a entrar abre el último apartado',s)
    E("A.go({v:'repositorio'})");W(400)
    ok(E("TAB")!='repositorio',f'[{w}px·{caso}] No puede abrir el repositorio')
    print('errores js:',errs[:3])
    b.close()
 # admin y entrenador siguen igual
with sync_playwright() as p:
    b,ctx,pg,errs=start(p,1280,900,False);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(1300)
    ok(E("($('#main h1')||{}).textContent")=='¿Dónde quieres trabajar?','El administrador sigue viendo la pantalla de inicio')
    pg.click('button.hcard[data-v="ent"]');W(600)
    ok(pg.locator('#homeBtn:visible').count()==1,'Y su botón de inicio')
    E("S.active='depAna';P=S.profiles.depAna;go('inicio')");W(400);E("XA.viewAs()");W(700)
    ok(pg.locator('#homeBtn:visible').count()==0 and E("[...document.querySelectorAll('#topMenu > *')].filter(x=>/Repositorio/.test(x.textContent)&&getComputedStyle(x).display!=='none').length")==0,'En «Vista deportista» tampoco hay inicio ni repositorio')
    E("XA.viewAs()");W(700)
    ok(pg.locator('#homeBtn:visible').count()==1,'Al salir de la vista vuelve el botón de inicio')
    print('errores js:',errs[:3])
    print(f"{sum(h.res)}/{len(h.res)}")
    b.close()
