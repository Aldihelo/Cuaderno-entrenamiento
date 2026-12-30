import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys,json;pass
from mobh import *
for (w,hh,mob) in [(1280,900,False),(390,844,True)]:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(800)
    if pg.locator('button.hcard[data-v="ent"]').count():pg.click('button.hcard[data-v="ent"]');W(600)
    E("window.__keepRpe=true;S.active='depAna';P=S.profiles.depAna;go('entrenamiento')");W(700)
    # sesión solo de resistencia con dos tareas
    E("""(()=>{const k=fd(today());P.log[k]=P.log[k]||{sessions:[]};const t1=newTask('carrera'),t2=newTask('carrera');t1.rpe=4;t1.durMin=15;t2.rpe=8;t2.durMin=30;
      P.log[k].sessions.push({id:uid(),status:'extra',name:'Series',type:'resistencia',blocks:[{cat:'resistencia',endu:[t1,t2]}],note:''});
      P.log[k].sessions.push({id:uid(),status:'extra',name:'Mixta',type:'fuerza',blocks:[{cat:'resistencia',endu:[JSON.parse(JSON.stringify(t1))]},{cat:'principal',items:[{name:'Sentadilla',sets:3,reps:5}]}],note:''});
      HOLD.log.add(k);window.__k=k;render()})()""");W(600)
    E("A.holdSave({v:'log'})");W(800)
    t=E("(document.querySelector('#modalRoot')||{}).textContent||''")
    ok('Falta el esfuerzo' in t and 'Mixta' in t and 'Series' not in t,f'[{w}] Al guardar solo pide el esfuerzo de la sesión mixta',t[:160])
    s=E("P.log[__k].sessions.find(x=>x.name==='Series')")
    ok(s['rpe']==6.7 and s['dur']==45 and s.get('rpeAuto'),f'[{w}] La sesión de resistencia toma RPE 6,7 y 45 min de sus tareas (4×15 + 8×30 = 300 UA)',[s.get('rpe'),s.get('dur')])
    h.MB(0);W(800)
    ok(abs(E("daySRPE(__k)")-300)<=2,f'[{w}] La carga del día incluye esas 300 UA',E("daySRPE(__k)"))
    # cambio de una tarea: se recalcula
    E("const s=P.log[__k].sessions.find(x=>x.name==='Series');s.blocks[0].endu[1].rpe=9;enduSync(s)");
    ok(E("P.log[__k].sessions.find(x=>x.name==='Series').rpe")==7.3,f'[{w}] Si cambia una tarea, se recalcula (7,3)',E("P.log[__k].sessions.find(x=>x.name==='Series').rpe"))
    # el valor a mano manda
    E("""(()=>{const i=P.log[__k].sessions.findIndex(x=>x.name==='Series');const s=P.log[__k].sessions[i];s.rpe=5;delete s.rpeAuto;s.blocks[0].endu[1].rpe=10;enduSync(s)})()""")
    ok(E("P.log[__k].sessions.find(x=>x.name==='Series').rpe")==5,f'[{w}] Si el esfuerzo de la sesión se escribe a mano, se respeta')
    # tarea sin RPE: no se calcula
    E("""(()=>{const k=__k;const t=newTask('carrera');t.durMin=20;P.log[k].sessions.push({id:uid(),status:'extra',name:'Rodaje',type:'resistencia',blocks:[{cat:'resistencia',endu:[t]}],note:''});HOLD.log.add(k);render()})()""");W(400)
    E("A.holdSave({v:'log'})");W(700)
    t=E("(document.querySelector('#modalRoot')||{}).textContent||''")
    ok('Rodaje' in t,f'[{w}] Si una tarea no tiene RPE, sí pregunta',t[:120]);
    if 'Rodaje' in t: h.MB(0);W(500)
    print('errores js:',errs[:3]);ok(not errs,f'[{w}] Sin errores de JavaScript',errs[:2])
    print(f"{sum(h.res)}/{len(h.res)}")
    b.close()
