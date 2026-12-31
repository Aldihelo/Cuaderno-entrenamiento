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
    E("S.active='depAna';P=S.profiles.depAna;P.ui.valTab='vald';go('valoraciones')");W(800)
    for csv in [CMJ,IMTP,CMJ2]:
      E(f"valdPreview({json.dumps(csv)})");W(400);h.MB(1)
    W(500);E("P.ui.valdOpen={'dsi':true};render()");W(500)
    ok('Falta la fuerza pico concéntrica' in E("document.querySelector('#valdVal').textContent"),f'[{w}] Sin la fuerza del CMJ, el DSI explica qué falta')
    E("A.valdMan()");W(400)
    ok(E("!!document.querySelector('#vmT')&&!!document.querySelector('#vmK option[value=\"Concentric Peak Force [N]\"]')"),f'[{w}] «+ Valor a mano» ofrece la fuerza pico concéntrica')
    E("document.querySelector('#vmT').value=P.vald.find(x=>x.tipo==='CMJ'&&x.fecha==='2026-12-26').id;document.querySelector('#vmK').value='Concentric Peak Force [N]';document.querySelector('#vmM').value='abc'");h.MB(1);W(300)
    ok('media' in E("document.querySelector('#vmE').textContent"),f'[{w}] Valida la media',E("(document.querySelector('#vmE')||{}).textContent"))
    E("document.querySelector('#vmM').value='2050,0'");h.MB(1);W(700)
    ok(E("!!document.querySelector('#vvDsiBox')"),f'[{w}] Aparece el apartado del DSI')
    t=E("document.querySelector('#vvDsiBox').textContent")
    ok('0,73' in t and 'Equilibrado' in t,f'[{w}] DSI 2050 ÷ 2800 = 0,73, equilibrado',t[:200])
    ok('sin DE' in t,f'[{w}] Avisa de que no tiene DE (falta la del CMJ)')
    ok(E("document.querySelectorAll('#vvDsiBox svg path').length>=3"),f'[{w}] Indicador con 3 franjas')
    ok(E("document.querySelectorAll('#vvDsiBox tbody tr').length")==1,f'[{w}] Una fila (el CMJ de 2027 no tiene IMTP ese día)')
    E("(()=>{const v=document.querySelector('#valdVal');const s=v&&v.closest('.sec.card.fold-col');if(s)s.querySelector('button[data-fold]').click()})()");W(600)  # v7.03: la plataforma sale contraída
    ok(E("document.querySelectorAll('#vvDsi path').length>=2"),f'[{w}] Gráfica de evolución con los cortes')
    E("A.dsiCut()");W(300);E("document.querySelector('#dcL').value='0,8';document.querySelector('#dcH').value='0,7'");h.MB(2);W(300)
    ok(len(E("document.querySelector('#dcE').textContent"))>5,f'[{w}] Valida los cortes')
    E("document.querySelector('#dcL').value='0,5';document.querySelector('#dcH').value='0,7'");h.MB(2);W(600)
    t=E("document.querySelector('#vvDsiBox').textContent")
    ok('casi toda su fuerza' in t and 'fijados para este deportista' in t,f'[{w}] Con cortes propios cambia la franja',t[:160])
    E("A.dsiCut()");W(300);h.MB(1);W(600)
    ok('Equilibrado' in E("document.querySelector('#vvDsiBox').textContent"),f'[{w}] «Por defecto» recupera 0,60 y 0,80')
    ok(E("document.documentElement.scrollWidth<=innerWidth+1") or w>400,f'[{w}] Sin desbordamiento')
    E("XA.viewAs()");W(900)  # v7.01: la copia en solo lectura es la del deportista
    E("P.ui.evoTab='fuerza';P.ui.secOpen=P.ui.secOpen||{};P.ui.secOpen['evo:valdEvo']=true;P.ui.valdOpen={'dsi':true};go('evolucion')");W(800)
    ok(E("!!document.querySelector('#veDsiBox')&&!document.querySelector('#veDsiBox [data-a=\"dsiCut\"]')"),f'[{w}] El deportista ve el DSI sin el botón de cortes')
    E("XA.viewAs()");W(900)
    print('errores js:',errs[:3]);ok(not errs,f'[{w}] Sin errores de JavaScript',errs[:2])
    print(f"{sum(h.res)}/{len(h.res)}")
    b.close()
