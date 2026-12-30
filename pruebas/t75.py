import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys;pass
from mobh import *
with sync_playwright() as p:
    b,ctx,pg,errs=start(p,1280,900,False);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    E("""const m=__DB.deportistas.find(d=>d.id==='depAna').datos.mesos[0];m.micro['0'].comp=[{cid:'cX',name:'Core',cat:'fuerza',org:'vertical',rIn:"30''",rOut:"1'",items:[{id:'k1',role:'sec',name:'Plancha',ser:3,reps:'30',load:'',int:'rm',ctl:'',mode:'ce'}],endu:[]}];m.micro['0'].days[0].compRefs=['cX']""")
    # deportista: registra solo la complementaria (datos antiguos, id dA~cX)
    h.login('ana@x.com');logToday(h)
    print('SES',E("P.log[fd(today())].sessions.map(s=>s.planRef&&s.planRef.dayId)"))
    pg.click('button[data-a="logStart"][data-id="dA~cX"][data-v="done"]');W(900)
    pg.click('.savebar[data-part="log"] button[data-a="holdSave"]');W(1300)
    if pg.locator('#modalRoot h2').count():h.MB(0)
    h.out();h.login('nico@x.com');W(300)
    E("S.active='depAna';P=S.profiles.depAna;location.hash='programacion'");W(600)
    E("mut(()=>{const m=P.mesos[0];P.ui.meso=m.id;P.ui.week=0;P.ui.progTab='micro'})");W(500)
    wd=E("(today().getDay()+6)%7");wx=(wd+2)%7
    txt=E("$('#compSec').innerText")
    ok('Incluido en' not in txt and 'Días de la semana' in txt,'Ya no sale «Incluido en»: se eligen días de la semana')
    ok(E(f"$('#compSec input[data-a=\"compWd\"][data-wd=\"{wd}\"]').checked") and '(realizada)' in txt,'Los datos antiguos se ven como su día de la semana, marcado como realizado')
    pg.locator(f'#compSec input[data-a="compWd"][data-wd="{wx}"]').click();W(500)
    ok(E("P.mesos[0].micro[0].comp[0].wds")==sorted([wd,wx]),'Se añade otro día de la semana',E("P.mesos[0].micro[0].comp[0].wds"))
    ids=E("allPlanDays().filter(x=>x.d.compRef).map(x=>[x.d.id,x.date])")
    ok(len(ids)==2 and ids[[i[1] for i in ids].index(E('fd(today())'))][0]=='dA~cX','La complementaria ya registrada conserva su vínculo',ids)
    other=[i for i in ids if i[0]!='dA~cX'][0]
    ok(other[0].startswith('cw~') and other[1]==E(f"fd(addD(monday(today()),{wx}))"),'El nuevo día es una sesión complementaria propia en su fecha',other)
    pg.locator(f'#compSec input[data-a="compWd"][data-wd="{wd}"]').click();W(500)
    ok(pg.locator('#modalRoot h2').inner_text()=='Sesión ya realizada' and E("P.mesos[0].micro[0].comp[0].wds")==sorted([wd,wx]),'No se puede quitar un día ya realizado')
    h.MB(0)
    pg.click('.savebar[data-part="datos"] button[data-a="holdSave"]');W(1300)
    if pg.locator('#modalRoot h2').count():h.MB(0)
    # el día sin sesión principal aparece en Entrenamiento
    ok(E(f"planDaysOn('{other[1]}').map(x=>x.d.name)")==['Core · complementaria'],'Ese día solo tiene la complementaria',E(f"planDaysOn('{other[1]}').map(x=>x.d.name)"))
    ok(E("weekStats(monday(today())).planned")==1,'La similitud semanal sigue contando solo la principal',E("weekStats(monday(today())).planned"))
    ok(not errs,'Sin errores de JavaScript',errs)
    print(f'{sum(h.res)}/{len(h.res)}')
