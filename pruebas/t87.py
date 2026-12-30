import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from rutas import *
import sys;pass
from mobh import *
D=DATOS+'/'
for (w,hh,mob) in [(1280,900,False),(390,844,True),(320,700,True)]:
  with sync_playwright() as p:
    b,ctx,pg,errs=start(p,w,hh,mob);h=H(pg);h.seed();E=pg.evaluate;ok=h.ok;W=h.W
    h.login('admin@x.com');W(800)
    if pg.locator('button.hcard[data-v="ent"]').count():pg.click('button.hcard[data-v="ent"]');W(600)
    E("S.active='depAna';P=S.profiles.depAna;P.ui.valTab='vald';go('valoraciones')");W(900)
    pg.set_input_files('#valdFile',[D+'vald_cmj.csv',D+'vald_imtp.csv']);W(1500);h.MB(1);W(800)
    for tp,ix in [('CMJ',0),('IMTP',1)]:
      E(f"P.ui.valdOpen={{'t:{tp}':true}};render()");W(900)
      n=E(f"document.querySelectorAll('#vvAsym{ix} rect').length")
      if not n:continue
      ov=E(f"""(()=>{{const s=document.querySelector('#vvAsym{ix}');const R=s.getBoundingClientRect();const T=[...s.querySelectorAll('text')].map(t=>t.getBoundingClientRect());let o=0,out=0;
        T.forEach((a,i)=>{{if(a.left<R.left-1||a.right>R.right+1)out++;T.forEach((c,j)=>{{if(j>i&&a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom)o++}})}});return [o,out,T.length]}})()""")
      ok(ov[0]==0 and ov[1]==0,f'[{w}] {tp}: textos de las asimetrías sin solaparse ni salirse',ov)
      if w==390:pg.locator(f'#vvAsym{ix}').scroll_into_view_if_needed();pg.locator(f'#vvAsym{ix}').screenshot(path=SALIDA+f'/t87_{tp}.png')
    ok(not errs,f'[{w}] Sin errores de página',errs[:3])
    b.close()
print(f"{sum(h.res)}/{len(h.res)}")
