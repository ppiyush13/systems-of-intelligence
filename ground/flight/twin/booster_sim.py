# Local twin of the booster_landing regime (PHYSICS_SPEC 4.1-4.3): polar 2D RK-ish (semi-implicit, dt 0.5 s), Cd 1.15 drag.
import math, sys, importlib.util
spec = importlib.util.spec_from_file_location("b", sys.argv[1]); b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)
MU=3.986004418e14; R=6371000.0; LAT=math.radians(45.965); AZ=math.radians(63.4)
VROT=465.1*math.cos(LAT)*math.sin(AZ)
DRY=31.627; NE=9; FVAC=890.0; EPS=16.0
ISPV=378.0*(0.91+0.13*math.log(EPS/8)/math.log(15))
AREF=min(28.0,max(7.0,6.5+0.045*410)); CD=1.15
def atm(h):
    h=max(0,h)+90
    if h>=110000: return 0.0,0.0
    H=8400*(1.04 if h<12000 else 0.90); tau=min(1,max(0,(110000-h)/6000))
    return 1.225*math.exp(-h/H)*tau, 101325*math.exp(-h/H)*tau
def run(alt,dr,vr,vt_rel,fuel,verbose=False):
    r=R+alt; th=dr/R; vt=vt_rel+VROT*(r/R); mem={}; t=0; maxq=0; maxg=0
    while t<1500:
        rho,p=atm(r-R); vrel=vt-VROT*(r/R); va=math.hypot(vr,vrel); q=0.5*rho*va*va
        eta=max(0.2,1-min(0.72,(p/101325)*(0.045+0.0072*EPS)))
        m=DRY+fuel; g=MU/r/r
        tel={"alt_m":r-R,"v_radial_ms":vr,"v_rel_tangential_ms":vrel,"stage_fuel_t":fuel,"mass_t":m,"local_g_ms2":g,
             "single_engine_thrust_kn":FVAC*eta,"max_thrust_kn":NE*FVAC*eta,"dyn_pressure_pa":q,"downrange_m":th*R}
        c=b.step(tel,mem); thr=c.get("throttle",0); n=c.get("active_engines",NE); pit=math.radians(c.get("pitch_deg",90))
        F=0
        if thr>0 and fuel>0:
            F=FVAC*eta*min(1,max(0.32,thr))*n*1000; fuel=max(0,fuel-F/(ISPV*eta*9.80665)*0.5/1000)
        D=q*CD*AREF; Dr=-D*vr/va if va>0 else 0; Dt=-D*vrel/va if va>0 else 0
        ar=(F*math.sin(pit)+Dr)/(m*1000)-g+vt*vt/r; at=(F*math.cos(pit)+Dt)/(m*1000)-vr*vt/r
        gl=math.hypot(F*math.sin(pit)+Dr,F*math.cos(pit)+Dt)/(m*1000)/9.80665
        maxq=max(maxq,q); maxg=max(maxg,gl)
        vr+=ar*0.5; vt+=at*0.5; r+=vr*0.5; th+=(vt/r-VROT/R)*0.5; t+=0.5
        if verbose and int(t*2)%40==0: print(f"t{t:6.1f} alt {r-R:8.0f} vr {vr:7.1f} vt {vt-VROT*(r/R):7.1f} fuel {fuel:5.1f} q {q/1000:5.1f} ph {mem.get('ph')} thr {thr:.2f}")
        if r<=R:
            vs=math.hypot(vr,vt-VROT)
            return dict(ok=vs<=3.5 and maxq<=72000 and maxg<=14.5 and 20000<=th*R<=680000,td=round(vs,2),dr_km=round(th*R/1000),maxq=round(maxq/1000,1),maxg=round(maxg,1),fuel=round(fuel,2),t=t)
    return dict(ok=False,td=None)
if __name__=="__main__":
    for st in [(62000,95000,380,1550,30),(62000,95000,380,1550,45),(78000,110000,950,2050,40),(82000,120000,1000,2200,45),(75000,100000,850,1900,35)]:
        print(st, run(*st))
