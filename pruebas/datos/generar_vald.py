"""Genera archivos de VALD INVENTADOS para las pruebas (no son de ninguna persona real).
- vald_cmj.csv y vald_imtp.csv: exportación de resultados («Average ± Std Dev»).
- Ana_Lopez-Countermovement_Jump-….csv y Ana_Lopez-Isometric_Mid-Thigh_Pull-….csv: «ForceDecks Raw Data Export» a 500 Hz.
Uso: python3 generar_vald.py  (escribe los archivos en esta carpeta; el resultado es siempre el mismo)."""
import math,os,random
D=os.path.dirname(os.path.abspath(__file__));HZ=500;G=9.81;random.seed(7)
def fmt(v):return '"%s"'%('%.2f'%v).replace('.',',')
def raw(path,peso,fecha,L,R):
    with open(path,'w',encoding='utf-8',newline='\n') as f:
        f.write('ForceDecks Raw Data Export,1.0\n');f.write('Weight,"%s"\n'%('%.2f'%peso).replace('.',','));f.write('Frequency,%d\n'%HZ)
        f.write('Recording Date,%s\n'%fecha);f.write('Recording Info,ForceDecks.iOS;3.5.0\n');f.write('Data Source,PRUEBA\n');f.write('Analysis Date,%s\n'%fecha);f.write('AthleteId,00000000-0000-0000-0000-000000000000\n\n')
        f.write('Time,Left,Right\n')
        for i,(l,r) in enumerate(zip(L,R)):f.write('%s,%s,%s\n'%(fmt(i/HZ),fmt(max(0,l)),fmt(max(0,r))))
def ruido(s=3):return random.gauss(0,s)
def cmj(peso=75.0):
    BW=peso*G;F=[]
    def quiet(t):F.extend(BW+ruido() for _ in range(int(t*HZ)))
    quiet(3)
    for prop in (1.00,1.02,1.08):
        # descarga, frenado y propulsión: la altura sale del impulso, y el vuelo es coherente con ella
        seg=[]
        for i in range(int(.30*HZ)):x=i/(.30*HZ);seg.append(BW-(BW*.75)*math.sin(math.pi*x))   # descarga
        for i in range(int(.42*HZ)):x=i/(.42*HZ);seg.append(BW+(1350*prop)*math.sin(math.pi*min(1,x*1.15)) if x<.87 else BW*(1-(x-.87)/.13))  # frenado y propulsión
        v=0;m=BW/G
        for y in seg:v+=(y-BW)/m/HZ
        F.extend(y+ruido(2) for y in seg)
        tf=max(.2,2*v/G)
        F.extend(ruido(1)*0+abs(ruido(2)) for _ in range(int(tf*HZ)))                  # vuelo
        for i in range(int(.5*HZ)):x=i/HZ;F.append(BW+2600*math.exp(-x/0.05)*(1 if x>0.004 else x/0.004)+ruido())  # aterrizaje
        quiet(3.2)
    F.extend(abs(ruido(2)) for _ in range(int(1.5*HZ)))                                  # se baja de la plataforma
    L=[f*0.49+ruido(1) for f in F];R=[f-l for f,l in zip(F,L)];return L,R
def imtp(peso=75.0):
    BW=peso*G;F=[]
    def hold(v,t,s=3):F.extend(v+ruido(s) for _ in range(int(t*HZ)))
    hold(BW,2.5);hold(BW*.6,3,15)   # pesaje y colocación
    for pk,dur in ((2650,4.0),(2450,1.0),(2800,4.0),(2950,4.0)):
        pre=BW+250;hold(pre,1.5,6)
        for i in range(int(.35*HZ)):x=i/(.35*HZ);F.append(pre+(pk*.93-pre)*(1-math.exp(-4*x))/(1-math.exp(-4))+ruido())
        n=int((dur-.35)*HZ)
        for i in range(n):x=i/max(1,n);F.append(pk*.93+pk*.07*math.sin(math.pi*min(1,x*1.6))+ruido(8))
        for i in range(int(.4*HZ)):x=i/(.4*HZ);F.append(pk*.93-(pk*.93-BW*.6)*x+ruido())
        hold(BW*.6,4,15)
    L=[f*0.48+ruido(1) for f in F];R=[f-l for f,l in zip(F,L)];return L,R
if __name__=='__main__':
    L,R=cmj();raw(os.path.join(D,'Ana_Lopez-Countermovement_Jump-2026.12.26-10.46.04.csv'),75.0,'2026-12-26T10:46:04',L,R)
    L,R=imtp();raw(os.path.join(D,'Ana_Lopez-Isometric_Mid-Thigh_Pull-2026.12.26-10.54.44.csv'),75.0,'2026-12-26T10:54:44',L,R)
    H='"Name","ExternalId","Test Type","Date","Time","BW [KG]","Reps","Tags","Additional Load [kg]","Jump Height (Imp-Mom) [cm] ","RSI-modified [m/s] ","Contraction Time [ms] ","Countermovement Depth [cm] ","Peak Power / BM [W/kg] ","Eccentric Deceleration RFD / BM [N/s/kg] ","Concentric Impulse % (Asym) (%)","Eccentric Deceleration Impulse % (Asym) (%)"'
    row='"Ana López","","CMJ","26/12/2026","10:46 AM","75.00","3","","0","40.8 ± 0.9","0.58 ± 0.02","695 ± 20","-31.0 ± 1.2","58.0 ± 0.7","99 ± 5","0.3 R ± 6.8","1.8 L ± 4.2"'
    open(os.path.join(D,'vald_cmj.csv'),'w',encoding='utf-8-sig',newline='\n').write(H+'\n'+row+'\n')
    H='"Name","ExternalId","Test Type","Date","Time","BW [KG]","Reps","Tags","Peak Vertical Force [N] ","Peak Vertical Force / BM [N/kg] ","Force at 100ms [N] ","RFD - 200ms [N/s] ","Force at 200ms [N] ","Peak Vertical Force % (Asym) (%)"'
    row='"Ana López","","IMTP","26/12/2026","10:54 AM","75.00","3","","2800 ± 120","37.33 ± 1.60","1200 ± 110","2700 ± 400","1600 ± 70","4 R ± 6"'
    open(os.path.join(D,'vald_imtp.csv'),'w',encoding='utf-8-sig',newline='\n').write(H+'\n'+row+'\n')
    print('hecho')
