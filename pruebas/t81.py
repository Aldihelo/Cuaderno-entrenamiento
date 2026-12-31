import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys,json;pass
from mobh import *
CMJ=open(DATOS+'/vald_cmj.csv',encoding='utf-8').read()
IMTP=open(DATOS+'/vald_imtp.csv',encoding='utf-8').read()
CMJ2='"Name","ExternalId","Test Type","Date","Time","BW [KG]","Reps","Tags","Additional Load [kg]","Jump Height (Imp-Mom) [cm] ","RSI-modified [m/s] ","Contraction Time [ms] ","Countermovement Depth [cm] ","Peak Power / BM [W/kg] ","Eccentric Deceleration RFD / BM [N/s/kg] ","Concentric Impulse % (Asym) (%)","Eccentric Deceleration Impulse % (Asym) (%)"\n"Ana López","","CMJ","20/02/2027","5:30 PM","79.5","3","","0","43.0 ± 1.0","0.60 ± 0.03","668 ± 25","-32.4 ± 1.1","60.1 ± 0.8","108 ± 4","2 R ± 4","3 L ± 3"\n'
SETUP="""(()=>{const t=today();P.res=P.res||[];P.umbrales=[{id:uid(),date:fd(t),tipo:'VT1',hr:150},{id:uid(),date:fd(t),tipo:'VT2',hr:168}];P.bio=P.bio||{};P.bio.fcmax=190;
 for(let i=1;i<=70;i++){const k=fd(addD(t,-i));if(i%7===3)continue;P.log[k]=P.log[k]||{sessions:[]};P.log[k].sessions.push({id:uid(),status:'extra',name:'Libre',type:'fuerza',blocks:[],rpe:5+(i%4),dur:50+(i%3)*10,note:''})}
 {const x=allPlanDays()[0];const m=x.m;m.micro[1]=m.micro[1]||{days:[]};m.micro[1].days=m.micro[1].days||[];m.micro[1].days.push({...JSON.parse(JSON.stringify(x.d)),id:uid()})}
 allPlanDays().forEach(x=>{x.d.rpeP=6;x.d.minP=70});
 for(let r=0;r<6;r++){const id='trk'+r;const pts=[];let d=0;for(let s=0;s<=45*60;s+=5){const sp=11.5+r*0.15+(s>600&&s<780?3:0);d+=sp*5/3600;pts.push([s,+d.toFixed(4),Math.round(138+s/2700*18+(s>600&&s<780?14:0))])}
   TR[id]=pts;P.res.push({id:uid(),date:fd(addD(t,-(5+r*9))),type:'carrera',dist:+d.toFixed(2),time:45,hr:148,trk:id})}
 P.ci=P.ci||[];for(let i=1;i<=40;i++)P.ci.push({id:uid(),date:fd(addD(t,-i)),hrv:55+((i*37)%13),fatigue:2,stress:2,pain:1,sleepQty:4,sleepQual:4});
 commit();render()})()"""
for (w,hh,mob) in [(1280,900,False),(390,844,True)]:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(800)
    if pg.locator('button.hcard[data-v="ent"]').count():pg.click('button.hcard[data-v="ent"]');W(600)
    E("S.active='depAna';P=S.profiles.depAna;go('evolucion')");W(600)
    E(SETUP);W(500)
    # --- Carga ---
    E("P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:pmcCard']=true;P.ui.secOpen['evo:planDone']=true;P.ui.evoTab='carga';render()");W(700)
    ok(E("!!document.querySelector('#main .sec.chips [data-v=\"carga\"].on')"),f'[{w}] Evolución tiene la pestaña Carga')
    ok(E("!!document.querySelector('#pmcCard [data-a=\"pmcSet\"][data-v=\"1\"]')"),f'[{w}] Forma, fatiga y estado sale desactivada con botón para activarla')
    E("A.pmcSet({v:'1'})");W(700)
    ok(E("document.querySelectorAll('#pmcChart path').length>=3"),f'[{w}] Al activarla dibuja forma, fatiga y estado',E("document.querySelectorAll('#pmcChart path').length"))
    ok(E("document.querySelectorAll('#pmcCard .tile').length")==4,f'[{w}] Y sus 4 indicadores')
    ok(E("document.querySelectorAll('#pmcChart path[stroke-dasharray]').length>=3"),f'[{w}] Con la proyección de la carga prevista')
    ok(E("document.querySelectorAll('#planDoneChart rect').length>=5"),f'[{w}] Planificado frente a realizado dibuja barras',E("document.querySelectorAll('#planDoneChart rect').length"))
    ok(E("document.querySelectorAll('#planDone tbody tr').length>=2"),f'[{w}] Y la tabla semanal')
    ok(w>400 or E("document.documentElement.scrollWidth<=innerWidth+1"),f'[{w}] Sin desbordamiento horizontal en Carga',E("[document.documentElement.scrollWidth,innerWidth]"))
    # --- Resistencia ---
    E("P.ui.evoTab='resistencia';P.ui.resChart='zon';render()");W(900)
    ok(E("document.querySelectorAll('#resChart rect').length>=6"),f'[{w}] Zonas de FC: barras apiladas',E("document.querySelectorAll('#resChart rect').length"))
    ok('umbrales' in E("document.querySelector('#resChart').closest('.sec').textContent") and 'Z1' in E("document.querySelector('#resChart').closest('.sec').textContent"),f'[{w}] Con las zonas de los umbrales en la leyenda')
    E("P.ui.resChart='dec';render()");W(900)
    ok(E("document.querySelectorAll('#resChart circle').length")==6,f'[{w}] Desacoplamiento: un punto por rodaje',E("document.querySelectorAll('#resChart circle').length"))
    E("P.ui.resChart='best';render()");W(900)
    ok(E("document.querySelectorAll('#resChart rect').length>=6"),f'[{w}] Mejores ritmos: barras por duración (6: sin carreras de 60 min)',E("document.querySelectorAll('#resChart rect').length"))
    ok('/km' in E("document.querySelector('#resChart').closest('.sec').querySelector('table').textContent"),f'[{w}] Y la tabla con ritmos')
    ok(w>400 or E("document.documentElement.scrollWidth<=innerWidth+1"),f'[{w}] Sin desbordamiento en Resistencia',E("[document.documentElement.scrollWidth,innerWidth]"))
    # --- HRV ---
    E("go('entrenamiento')");W(700);E("P.ui.entTab='hist';P.ui.ciChart='hrv';render()");W(900)
    ok(E("document.querySelectorAll('#ciChart path[stroke-dasharray]').length")>=2,f'[{w}] HRV: franja del rango habitual',E("document.querySelectorAll('#ciChart path').length"))
    # --- Microciclo ---
    E("go('programacion');P.ui.progTab='micro';P.ui.openDay=allPlanDays()[0].d.id;P.ui.week=allPlanDays()[0].w;render()");W(900)
    ok(E("!!document.querySelector('input[data-b$=\".rpeP\"]')&&!!document.querySelector('input[data-b$=\".minP\"]')"),f'[{w}] Microciclo: RPE y minutos previstos')
    ok('420 UA previstas' in E("[...document.querySelectorAll('.day.open .dmeta')].pop().textContent"),f'[{w}] La cabecera del día muestra la carga prevista',E("[...document.querySelectorAll('.day.open .dmeta')].pop().textContent"))
    # --- VALD ---
    E("P.ui.valTab='vald';go('valoraciones')");W(800)
    ok(E("!!document.querySelector('#valdVal #valdFile')"),f'[{w}] Valoraciones › Plataforma (VALD) con «Importar CSV»')
    for csv in [CMJ,IMTP,CMJ2]:
      E(f"valdPreview({json.dumps(csv)})");W(500)
      ok('Nuevo' in E("document.querySelector('#modalRoot').textContent"),f'[{w}] Vista previa del import',E("document.querySelector('#modalRoot').textContent")[:160])
      h.MB(1)
    ok(E("P.vald.length")==3,f'[{w}] Se importan 3 test',E("P.vald.length"))
    E(f"valdPreview({json.dumps(CMJ)})");W(400)
    ok('Actualiza' in E("document.querySelector('#modalRoot').textContent"),f'[{w}] Reimportar el mismo test lo marca como «Actualiza»');h.MB(0)
    ok(E("P.vald.length")==3,f'[{w}] Y no lo duplica')
    ok(E("document.querySelectorAll('#valdVal .vfold').length")==4 and E("document.querySelectorAll('#valdVal .tile').length")==0,f'[{w}] CMJ, IMTP, DSI y pruebas salen contraídos',E("document.querySelectorAll('#valdVal .vfold').length"))
    E("A.valdTog({k:'t:CMJ'})");W(800)
    ok(E("document.querySelectorAll('#valdVal .grid .tile').length")==6,f'[{w}] CMJ: 6 métricas (sin las asimetrías)',E("document.querySelectorAll('#valdVal .grid .tile').length"))
    ok('43,0 ± 1,0 cm' in E("document.querySelector('#valdVal .grid').textContent"),f'[{w}] Muestra la última media ± DE',E("document.querySelector('#valdVal .grid').textContent")[:120])
    tb=E("document.querySelector('#valdVal table').textContent")
    ok('Mejora' in tb and 'Sin cambio' in tb,f'[{w}] La comparación marca mejoras y cambios dentro del ruido',tb[:200])
    ok(E("[...document.querySelectorAll('#valdVal tbody tr')].find(r=>r.textContent.includes('Altura de salto')).textContent.includes('1,5')"),f'[{w}] Umbral de la altura: 1,5 cm')
    E("(()=>{const v=document.querySelector('#valdVal');const s=v&&v.closest('.sec.card.fold-col');if(s)s.querySelector('button[data-fold]').click()})()");W(600)  # v7.03: la plataforma sale contraída
    ok(E("document.querySelectorAll('#vvAsym0 rect').length")==2,f'[{w}] Asimetrías: 2 barras')
    ok(E("document.querySelectorAll('#vvEvo0 path').length>=3"),f'[{w}] Evolución con ± DE')
    ok(w>400 or E("document.documentElement.scrollWidth<=innerWidth+1"),f'[{w}] Sin desbordamiento en Plataforma',E("[document.documentElement.scrollWidth,innerWidth]"))
    E("P.ui.valdOpen={'t:IMTP':true};render()");W(600)
    ok(E("document.querySelectorAll('#valdVal .grid .tile').length")==5 and 'Hace falta otra' in E("document.querySelector('#valdVal').textContent"),f'[{w}] IMTP: 5 métricas y aviso de que falta otra medición')
    # --- Evolución › Fuerza y visibilidad ---
    E("P.ui.evoTab='fuerza';P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:valdEvo']=true;P.ui.valdOpen={'t:CMJ':true};go('evolucion')");W(800)
    ok(E("!!document.querySelector('#valdVal')&&!document.querySelector('#valdEvo')"),f'[{w}] Rendimiento › Fuerza muestra la plataforma de fuerza una sola vez, editable (v7.01)')
    E("P.ui.visOpen=true;render()");W(500)
    ok(E("!!document.querySelector('#visPanel [data-k=\"f.vald\"]')&&!!document.querySelector('#visPanel [data-k=\"c.pmc\"]')&&!!document.querySelector('#visPanel [data-k=\"r.zon\"]')"),f'[{w}] El panel «Qué ve» incluye VALD, carga y las gráficas nuevas')
    E("A.visSet({k:'f.vald'})");W(500)
    ok(E("!!document.querySelector('#valdVal.hidsec .hidtag')"),f'[{w}] Oculto: el entrenador lo ve atenuado')
    E("XA.viewAs()");W(900);E("P.ui.evoTab='fuerza';go('evolucion')");W(700)
    ok(E("!document.querySelector('#valdEvo')"),f'[{w}] Y el deportista no lo ve')
    ok(E("!!document.querySelector('#main .sec.chips [data-v=\"carga\"]')"),f'[{w}] El deportista ve la pestaña Carga (forma activada)')
    E("P.ui.evoTab='carga';render()");W(700)
    ok(E("!!document.querySelector('#pmcChart')&&!document.querySelector('[data-a=\"pmcSet\"]')"),f'[{w}] Ve la forma, sin botones del entrenador')
    E("XA.viewAs()");W(900)
    E("A.visSet({k:'f.vald'});A.visSet({k:'c.pmc'});A.pmcSet({v:'0'})");W(500)
    E("XA.viewAs()");W(900);E("P.ui.evoTab='carga';go('evolucion')");W(700)
    ok(E("!document.querySelector('#pmcCard')&&!!document.querySelector('#planDone')"),f'[{w}] Con la forma desactivada, el deportista solo ve planificado frente a realizado')
    ok(E("!!document.querySelector('#valdEvo')")==False,f'[{w}] (estamos en Carga)')
    E("XA.viewAs()");W(900)
    print('errores js:',errs[:3]);ok(not errs,f'[{w}] Sin errores de JavaScript',errs[:2])
    print(f"{sum(h.res)}/{len(h.res)}")
    b.close()
