import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys;pass
from mobh import *
CHK="""(sel)=>{const bs=[...document.querySelectorAll(sel)].filter(b=>!b.hidden&&b.offsetParent);let bad=[];for(let i=0;i<bs.length;i++){const b=bs[i],r=b.getBoundingClientRect(),c=b.firstElementChild?b.firstElementChild.getBoundingClientRect():r;if(c.top<r.top-1||c.bottom>r.bottom+1)bad.push('desborda:'+b.textContent.slice(0,20));if(i&&r.top<bs[i-1].getBoundingClientRect().bottom-1)bad.push('solapa:'+b.textContent.slice(0,20))}return {n:bs.length,bad:bad.slice(0,5)}}"""
for (w,hh,mob) in [(1280,900,False),(390,844,True)]:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    nico=h.U('nico@x.com')
    E(f"""__DB.tests=__DB.tests||[];for(let i=0;i<95;i++)__DB.tests.push({{id:'tt'+i,nombre:'Test número '+i+(i%3?'':' con un nombre bastante largo para ocupar dos líneas'),tipo:'ortopedico',resultado:'posneg',lesiones:[],complementarios:[],unidad:'',bilateral:false,mejor:'mayor',descripcion:i%4?'Se coloca al paciente en decúbito supino al borde de la camilla, dejando la rodilla por fuera y flexionando la otra':'',propietario:'{nico}'}});
      for(let i=0;i<95;i++)__DB.ejercicios.push({{id:'ee'+i,nombre:'Ejercicio '+i,descripcion:i%2?'Descripción larga del ejercicio para que ocupe al menos dos líneas en el buscador del repositorio':'',video:'',propietario:'{nico}',miembro:'inf'}})""")
    h.login('nico@x.com');W(500)
    h.go('programacion');E("S.active='depAna';P=S.profiles.depAna;P.ui.meso=P.mesos[0].id;P.ui.mesoClosed=false;P.ui.progTab='micro';P.ui.progView='meso';P.ui.week=0;P.ui.openDay=P.mesos[0].micro[0].days[0].id;render()");W(600)
    pg.locator('button[data-a="dayTestAdd"]').first.click();W(400)
    r=E(f"({CHK})('#modalRoot [data-tid]')")
    ok(r['n']>=90 and not r['bad'],f'[{w}px] «+ Test»: ningún test montado sobre otro',r)
    pg.evaluate("document.querySelector('#modalRoot [data-tid]').parentElement.scrollTop=99999");W(200)
    r=E(f"({CHK})('#modalRoot [data-tid]')")
    ok(not r['bad'],f'[{w}px] «+ Test» al final de la lista tampoco',r)
    h.MB(0) if pg.locator('#modalRoot button[data-mb="0"]').count() else None
    E("document.getElementById('modalRoot').innerHTML=''")
    # buscador del repositorio (crear/buscar ejercicio)
    if True:
      pth=E("(()=>{const ds=P.mesos[0].micro[0].days;for(let di=0;di<ds.length;di++)for(let bi=0;bi<(ds[di].blocks||[]).length;bi++)if((ds[di].blocks[bi].items||[]).length)return 'mesos.0.micro.0.days.'+di+'.blocks.'+bi+'.items.0';return null})()");print('path',pth)
      E(f"A.repoPick({{p:'{pth}'}})");W(400);pg.fill('#modalRoot input[type=search]','Ejercicio');W(300)
      r=E(f"({CHK})('#modalRoot [data-pick]')")
      ok(r['n']>=30 and not r['bad'],f'[{w}px] Buscador de ejercicios sin solapes',r)
    print('errores js:',errs[:3])
    print(f"{sum(h.res)}/{len(h.res)}")
    b.close()
