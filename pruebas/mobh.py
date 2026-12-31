from rutas import *
from playwright.sync_api import sync_playwright
import json
mock=open(MOCK,encoding='utf-8').read()
URL=os.environ.get('ASCENDR_URL','http://localhost:8765/index.html')
def start(p,w=390,h=844,mobile=True):
    b=p.chromium.launch(**CHROME)
    kw=dict(viewport={'width':w,'height':h},device_scale_factor=2 if mobile else 1)
    if mobile:kw.update(is_mobile=True,has_touch=True)
    ctx=b.new_context(**kw)
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.fulfill(body=mock,content_type='application/javascript'))
    ctx.add_init_script("window.__HOMETEST=true;window.__BIBTEST=true;")
    ctx.add_init_script("""document.addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const h=document.querySelector('#modalRoot h2');if(h&&h.textContent==='Falta el esfuerzo percibido'&&!window.__keepRpe){const b=document.querySelector('#modalRoot button[data-mb="0"]');if(b)b.click()}if(!window.__keepMin){const m=document.querySelector('.day.sessmin .dayhead');if(m)setTimeout(()=>m.click(),0)}}).observe(document.body,{childList:true,subtree:true}))""")
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    return b,ctx,pg,errs
class H:
    def __init__(s,pg):
        s.pg=pg;s.E=pg.evaluate;s.res=[]
    def W(s,ms=300):s.pg.wait_for_timeout(ms)
    def MB(s,i=1):s.pg.locator(f'#modalRoot button[data-mb="{i}"]').click();s.W(600)
    def out(s):s.E("document.querySelector('#outBtn').click()");s.W(900)
    def signup(s,n,e):
        pg=s.pg;pg.click('button[data-a="auMode"][data-v="signup"]');pg.fill('#auName',n);pg.fill('#auEmail',e);pg.fill('#auPw','secreto1');pg.check('#auPriv');pg.click('#authForm button[type=submit]');s.W(900)
    def login(s,e):s.pg.fill('#auEmail',e);s.pg.fill('#auPw','secreto1');s.pg.click('#authForm button[type=submit]');s.W(1800)
    def go(s,h):s.E(f"location.hash='{h}'");s.W(600)
    def ok(s,c,name,info=''):s.res.append(bool(c));print(('OK  ' if c else 'FALLA ')+'| '+name+' | '+str(info)[:220])
    def U(s,e):return s.E(f"__DB.usuarios.find(u=>u.email==='{e}').id")
    def seed(s):
        s.pg.goto(URL);s.W(500)
        for n,e in [('Alba','admin@x.com'),('Nico','nico@x.com'),('Ana López','ana@x.com')]:
            s.signup(n,e);s.out()
        s.E("__DB.usuarios[0].rol='admin';__DB.usuarios.find(u=>u.email==='nico@x.com').rol='entrenador';__DB.bibliotecas=__DB.bibliotecas||[];__DB.usuarios.forEach(u=>__DB.bibliotecas.push({usuario_id:u.id,origen:'copia'}));__DB.usuarios.filter(u=>u.rol==='admin'||u.rol==='entrenador').forEach(u=>__DB.ejercicios.push(...['Sentadilla trasera con barra','Press banca','Remo con barra','Peso muerto'].map((n,i)=>({id:'exrm'+u.id+i,nombre:n,descripcion:'',video:'',rm:true,propietario:u.id}))))")  # v7.03: ejercicios marcados «RM» en el repositorio
        nico,ana=s.U('nico@x.com'),s.U('ana@x.com')
        mon=s.E("fd(monday(today()))");wd=s.E("(new Date().getDay()+6)%7")
        items=[{'id':'i1','role':'ppal','name':'Sentadilla trasera con barra','ser':3,'reps':'8','load':'100','rm':75,'int':'rm','ctl':'pv','pv':20,'mode':'vbt','xv':{'contr':'exc'}},
          {'id':'i2','role':'sec','name':'Press banca','ser':3,'reps':'8','load':'60','rm':60,'int':'rm','ctl':'ce','mode':'ce','ceE':8,'ceT':16,'sx':[None,{'load':'65'}]},
          {'id':'i3','role':'sec','name':'Remo con barra','ser':2,'reps':'10','load':'50','rm':65,'int':'rm','ctl':'','mode':'vbt'}]
        items2=[{'id':'j1','role':'sec','name':'Peso muerto rumano','ser':3,'reps':'10','load':'70','rm':65,'int':'rm','ctl':'pv','pv':20,'mode':'vbt'},
          {'id':'j2','role':'sec','name':'Dominadas','ser':3,'reps':'6','load':'','rm':None,'int':'rm','ctl':'','mode':'ce'}]
        meso={'id':'m1','name':'Meso 1','start':mon,'infoAdd':'','infoPost':'','weeks':[{'label':'1','v':{}},{'label':'2','v':{}}],'main':[],'endu':[],
          'micro':{'0':{'days':[{'id':'dA','name':'Fuerza A','wd':wd,'blocks':[{'id':'bA','cat':'fuerza','org':'vertical','rIn':"30''",'rOut':"2'",'items':items,'endu':[]},{'id':'bB','cat':'fuerza','org':'horizontal','rIn':"90''",'rOut':"2'",'items':items2,'endu':[]}]}],'comp':[]}}}
        vbt=[{'id':'v1','date':mon,'ex':'Sentadilla trasera con barra','load':100,'vel':0.6,'int':75},{'id':'v2','date':mon,'ex':'Press banca','load':60,'vel':0.6,'int':70}]
        s.E(f"__DB.deportistas.push({{id:'depAna',nombre:'Ana López',email:'ana@x.com',user_id:'{ana}',entrenador_id:'{nico}',datos:{{bio:{{birth:'1995-03',sport:'Triatlón'}},mesos:[{json.dumps(meso)}],vbt:{json.dumps(vbt)}}},creado:'2026-12-01T00:00:00Z'}},{{id:'depDani',nombre:'Dani Sanz',email:'dani@x.com',user_id:null,entrenador_id:'{nico}',datos:{{}},creado:'2026-12-01T00:00:00Z'}})")
    def regSession(s):
        """registra la sesión de hoy desde el plan (bienestar incluido)"""
        pg=s.pg;s.go('entrenamiento');s.W(400)
        return pg.locator('#main').inner_text()[:400]
def logToday(h):
    pg=h.pg;h.go('entrenamiento')
    pg.click('button[data-a="ciAddDate"]');h.W(300)
    for k,v in [('fatigue','3'),('sleepQty','8'),('sleepQual','7'),('stress','2'),('painPre','1')]:pg.fill('#wg_'+k,v)
    h.MB(1);h.W(1300);h.MB(0)
    pg.click('button[data-a="logStart"][data-id="dA"][data-v="done"]');h.W(1200)
