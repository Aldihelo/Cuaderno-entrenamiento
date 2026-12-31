import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
from mobh import *
# v7.03: iconos (Informe, «Qué ve…», +, calculadora), un solo RM en el resumen, apartado «RM» solo con los ejercicios
# marcados en el repositorio, sin «Nuevo ejercicio con velocidad», «+ Añadir registro» sin series, desplegables
# contraídos que se vuelven a contraer al cambiar de capacidad o de pestaña, y la recuperación de la FC (hasta 4 sesiones)
D=DATOS+'/'
for (w,hh,mob) in [(1280,900,False),(390,844,True)]:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(800)
    if pg.locator('button.hcard[data-v="ent"]').count():pg.click('button.hcard[data-v="ent"]');W(600)
    E("S.active='depAna';P=S.profiles.depAna;P.ui.evoTab='fuerza';go('rendimiento')");W(900)
    # ---- cabecera con iconos
    ok(pg.locator('button.icon[data-a="repOpen"]').count()==1 and E("$('button[data-a=\"repOpen\"]').textContent.trim()")=='',f'[{w}] «Informe» es un icono (sin palabra)')
    ok(pg.locator('button.icon[data-a="visTog"]').count()==1 and pg.locator('#visPanel').count()==0,f'[{w}] «Qué ve…» es un ojo junto a Informe, cerrado por defecto')
    ok(E("(()=>{const a=$('button[data-a=\"repOpen\"]'),b=$('button[data-a=\"visTog\"]');return a.parentElement===b.parentElement})()"),f'[{w}] Ojo e Informe, juntos')
    pg.click('button[data-a="visTog"]');W(400)
    ok(pg.locator('#visPanel').count()==1 and 'Qué ve' in E("$('#visWrap .rvhead').innerText"),f'[{w}] Al pulsar el ojo se abre el panel con su título')
    ok('RM' in E("$('#visPanel').innerText") and 'Por ejercicio' not in E("$('#visPanel').innerText"),f'[{w}] El interruptor se llama «RM»')
    # ---- todo contraído por defecto
    E("P.ui.evoTab='resistencia';render()");W(400);E("P.ui.evoTab='fuerza';render()");W(400)
    pg.set_input_files('#valdFile',[D+'vald_cmj.csv',D+'vald_imtp.csv']);W(1500);h.MB(1);W(900)
    E("A.evoTab({v:'resistencia'})");W(300);E("A.evoTab({v:'fuerza'})");W(500)
    ok(pg.locator('#visPanel').count()==0,f'[{w}] Al cambiar de capacidad se cierra «Qué ve…»')
    op=E("[...document.querySelectorAll('#main .colsec')].filter(s=>!s.classList.contains('closed')).map(s=>s.id)")
    ok(len(op)==0 and E("document.querySelectorAll('#main details[open]').length")==0,f'[{w}] Todos los desplegables, contraídos por defecto',op)
    ok(E("document.querySelectorAll('#main .vfold .vfbody').length")==0,f'[{w}] VALD: apartados y subapartados contraídos')
    # se abre uno y se vuelve a contraer al cambiar de capacidad
    E("P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:evoEj']=true;P.ui.valdOpen=P.ui.valdOpen||{};P.ui.valdOpen[Object.keys(P.ui.valdOpen)[0]||'x']=true;render()");W(400)
    ok(E("!$('#evoEj').classList.contains('closed')"),f'[{w}] Se puede abrir «RM»')
    E("A.evoTab({v:'resistencia'})");W(300);E("A.evoTab({v:'fuerza'})");W(500)
    ok(E("$('#evoEj').classList.contains('closed')") and not E("Object.keys(P.ui.valdOpen||{}).length"),f'[{w}] Al cambiar de capacidad vuelve a estar contraído')
    E("P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:evoEj']=true;render()");W(300);E("go('programacion')");W(400);E("go('rendimiento')");W(500)
    ok(E("$('#evoEj').classList.contains('closed')"),f'[{w}] Y también al cambiar de pestaña')
    # ---- resumen: un solo RM, alternable
    n=E("document.querySelectorAll('#rendRes .rcard.rrm').length")
    ok(n==1,f'[{w}] Resumen: una sola tarjeta de RM',n)
    o=E("[...document.querySelectorAll('select[data-u=\"rendRm\"] option')].map(x=>x.value)")
    if len(o)>1:
      pg.select_option('select[data-u="rendRm"]',o[1]);W(500)
      ok(E("P.ui.rendRm")==o[1] and E("$('select[data-u=\"rendRm\"]').value")==o[1],f'[{w}] Se alterna entre los RM vigentes',o)
    else: ok(len(o)<=1,f'[{w}] Con un solo RM no hace falta el selector',o)
    fl=E("REPO.filter(r=>r.rm).map(r=>nk(r.nombre))")
    ok(all(v in fl for v in o),f'[{w}] El resumen solo muestra ejercicios marcados «RM»',[o,fl])
    # ---- apartado «RM»
    E("P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:evoEj']=true;render()");W(400)
    ok(E("$('#evoEj h2').textContent.replace(/[▸▾]/g,'').trim()").startswith('RM'),f'[{w}] «Por ejercicio» se llama «RM»')
    ks=E("[...document.querySelectorAll('#evoEj select option')].map(x=>x.value)")
    ok(len(ks)>0 and all(k in fl for k in ks),f'[{w}] Solo los ejercicios marcados «RM» en el repositorio',[ks,fl])
    ok(not E("!!document.querySelector('[data-a=\"vbtAddTo\"],[data-a=\"vbtAdd\"],#nvEx')"),f'[{w}] Sin «Nuevo ejercicio con velocidad» ni el formulario del perfil carga-velocidad')
    E("A.ehAdd({k:'press banca'})");W(500)
    ok(pg.locator('#ehS0').count()==0 and pg.locator('#ehD0').count()==1,f'[{w}] «+ Añadir registro» sin el campo de series')
    g=E("(()=>{const c=$('#ehF0'),l=c.closest('label');const r1=c.getBoundingClientRect(),r2=l.querySelector('span').getBoundingClientRect();return [l.classList.contains('ehchk'),Math.round(r2.left-r1.right),Math.abs(Math.round(r1.top-r2.top))]})()")
    ok(g[0] and 0<=g[1]<=16 and g[2]<=12,f'[{w}] La casilla «Hasta el fallo» está pegada a su texto',g)
    h.MB(0);W(300)
    # ---- Resistencia
    E("mut(()=>{P.vam=[{id:'v1',date:fd(today()),kmh:18,note:''}]});A.evoTab({v:'resistencia'})");W(600)
    ok(pg.locator('button.icon[data-a="vamAdd"]').count()==1 and pg.locator('button.icon[data-a="vamCalcTog"]').count()==1,f'[{w}] VAM: «+» y calculadora como iconos')
    E("""(()=>{const L=[];for(let i=0;i<6;i++)L.push({date:fd(addD(today(),-30+i*5)),e:{trk:'tk'+i}});
      window.recGroups=()=>[{k:'gx',lab:'HIIT prueba',L}];for(let i=0;i<6;i++)TR['tk'+i]=[1];
      window.hrRecovery=()=>({reps:[{excl:false,d1:30,d2:40,d3:50},{excl:false,d1:28,d2:38,d3:48}]});P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:recEvo']=true;render()})()""");W(600)
    ok(E("[...document.querySelectorAll('#resHist > :not(:first-child)')].every(x=>!x.offsetParent)"),f'[{w}] El histórico contraído oculta también su tabla')
    ids=E("[...document.querySelectorAll('#main [id]')].map(x=>x.id).filter(i=>i==='recEvo'||i==='resHist')")
    ok(ids==['recEvo','resHist'],f'[{w}] La recuperación de la FC va antes del histórico',ids)
    ck=E("[...document.querySelectorAll('#recEvo input[data-a=\"recPick\"]')].map(c=>[c.checked,c.disabled])")
    ok(len(ck)==6 and sum(c[0] for c in ck)==4 and sum(c[1] for c in ck)==2,f'[{w}] Seis sesiones: se comparan 4 (las más recientes) y las demás no se pueden marcar',ck)
    pg.locator('#recEvo input[data-a="recPick"]').first.click();W(400)
    ck=E("[...document.querySelectorAll('#recEvo input[data-a=\"recPick\"]')].map(c=>[c.checked,c.disabled])")
    ok(sum(c[0] for c in ck)==3 and sum(c[1] for c in ck)==0,f'[{w}] Al quitar una se puede elegir otra',ck)
    pg.locator('#recEvo input[data-a="recPick"]').last.click();W(400)
    ck=E("[...document.querySelectorAll('#recEvo input[data-a=\"recPick\"]')].map(c=>c.checked)")
    ok(sum(ck)==4 and ck[-1],f'[{w}] Se compara con la sesión más antigua (máximo 4)',ck)
    E("A.recPick({k:'gx',v:fd(addD(today(),-25))})");W(300)
    ok(sum(E("[...document.querySelectorAll('#recEvo input[data-a=\"recPick\"]')].map(c=>c.checked)"))==4,f'[{w}] No pasa de 4')
    pg.screenshot(path=SALIDA+f'/v703_res_{w}.png')
    # ---- repositorio: marca «RM»
    E("go('repositorio')");W(700)
    ok(pg.locator('button[data-a="repoRm"]').count()==E("REPO.length") and pg.locator('th',has_text='RM').count()>=1,f'[{w}] Repositorio: columna «RM» con un botón por ejercicio')
    rid=E("REPO.find(r=>nk(r.nombre)==='remo con barra').id")
    pg.click(f'button[data-a="repoRm"][data-id="{rid}"]');W(800)
    ok(E(f"REPO.find(r=>r.id==='{rid}').rm")==False and E(f"__DB.ejercicios.find(r=>r.id==='{rid}').rm")==False,f'[{w}] Se desmarca y se guarda en la base de datos')
    ok(E(f"$('button[data-a=\"repoRm\"][data-id=\"{rid}\"]').getAttribute('aria-pressed')")=='false',f'[{w}] El botón refleja el estado')
    pg.click(f'button[data-a="repoRm"][data-id="{rid}"]');W(800)
    ok(E(f"__DB.ejercicios.find(r=>r.id==='{rid}').rm")==True,f'[{w}] Y se vuelve a marcar')
    ok(not errs,f'[{w}] Sin errores de página',errs[:3])
    b.close()
print(f"{sum(h.res)}/{len(h.res)}")
