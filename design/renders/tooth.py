# Sculpts the molar as a signed distance field and meshes it.
import numpy as np
from skimage.measure import marching_cubes
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def field(X,Y,Z):
    # z up. crown between z=0 (neck) and z=1.0; roots to z=-1.55
    # crown: superellipse section whose half-widths follow a profile over z
    zc=np.clip(Z,-.2,1.05)
    # height of contour near z=.45: wide belly, tucked neck, converging occlusal
    prof=.80+.23*np.exp(-((zc-.50)/.42)**2)-.07*np.clip((zc-.78)/.27,0,1)**2
    prof=prof-.10*np.clip((.12-zc)/.32,0,1)
    a=.62*prof*1.02; b=.565*prof
    ang=np.arctan2(Y,X)
    # soft developmental depressions on buccal/lingual and slight mesial flats
    dep=1-.035*np.exp(-((np.abs(np.abs(ang)-np.pi/2))/.20)**2)-.018*np.exp(-((np.minimum(np.abs(ang),np.pi-np.abs(ang)))/.3)**2)
    n=2.75
    rr=(np.abs(X/a)**n+np.abs(Y/b)**n)**(1/n)/dep
    side=(rr-1)*.55
    # occlusal surface: height field from cusps, ridges and fissures
    cus=[(-.285,-.235,.20,.21),(.265,-.245,.185,.20),(-.275,.245,.175,.21),(.285,.225,.165,.205),(.40,.0,.05,.15)]
    H=np.full_like(X,.80)
    for cx,cy,h,s in cus:
        d=np.sqrt((X-cx)**2+(Y-cy)**2+.006)
        H=H+h*.9*np.exp(-(d/s)**1.9)
        # triangular ridge running from the cusp toward the centre
        L=np.hypot(cx,cy)+1e-6; ux,uy=-cx/L,-cy/L; t=np.clip((X-cx)*ux+(Y-cy)*uy,0,L*.72); q=np.hypot(X-cx-t*ux,Y-cy-t*uy)
        H=H+.055*np.exp(-(q/.075)**2)*np.exp(-t/.28)
    R=np.sqrt((X/.36)**2+(Y/.32)**2)
    H=H-.17*np.exp(-R**2/.62)
    wob=.018*np.sin(9*X+1.2)+.012*np.sin(17*X)
    H=H-.085*np.exp(-((Y-wob)/.034)**2)*np.exp(-(X/.36)**6)
    wx=.016*np.sin(8*Y+.6)
    H=H-.062*np.exp(-((X+.02-wx)/.031)**2)*np.exp(-(Y/.40)**6)
    H=H-.05*np.exp(-((X-.05-.5*np.abs(Y))/.032)**2)*np.exp(-((Y-.12)/.16)**2)
    # marginal ridges close the table at both ends
    H=H+.05*np.exp(-((np.abs(X)-.45)/.07)**2)*np.exp(-(Y/.24)**2)
    H=H-.16*np.clip(rr-.62,0,1)**2*2.2
    top=(Z-H)*.80
    crown=smax(side,top,.17)
    crown=smax(crown,-(Z+.10)*.9,.10)
    d=crown
    # roots: curved tapered cones
    def root(p0,p1,p2,r0,r1,sq=1.0):
        best=np.full_like(X,9.)
        N=70
        for i in range(N+1):
            t=i/N; p=(1-t)**2*np.array(p0)+2*t*(1-t)*np.array(p1)+t*t*np.array(p2); r=r0*(1-t)**.62*(1-.0*t)+r1
            best=np.minimum(best,np.sqrt(((X-p[0])/1.0)**2+((Y-p[1])/sq)**2+(Z-p[2])**2)-r)
        return best
    r1=root((-.27,.0,.0),(-.47,.02,-.75),(-.24,.03,-1.42),.245,.045,1.42)
    r2=root((.27,.0,.0),(.40,-.02,-.70),(.36,-.02,-1.28),.235,.042,1.36)
    roots=smin(r1,r2,.10)
    # grooves down the roots
    g=.028*np.exp(-(Y/.075)**2)*np.clip(-Z/.3,0,1)
    roots=roots+g
    trunk=np.sqrt((X/.50)**2+(Y/.42)**2)-1; trunk=smax(trunk*.43,np.abs(Z+.03)-.20,.12)
    d=smin(d,smin(roots,trunk,.13),.075)
    # neck line: a shallow scalloped step where enamel meets root
    cej=-.02+.07*np.cos(2*ang)
    d=d+.010*np.exp(-((Z-cej)/.022)**2)
    return d
def mesh(n=250):
    xs=np.linspace(-.85,.85,n); ys=np.linspace(-.8,.8,int(n*.94)); zs=np.linspace(-1.65,1.12,int(n*1.63))
    X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij'); D=field(X.astype(np.float32),Y.astype(np.float32),Z.astype(np.float32))
    v,f,_,_=marching_cubes(D,0.,spacing=(xs[1]-xs[0],ys[1]-ys[0],zs[1]-zs[0])); v+=np.array([xs[0],ys[0],zs[0]])
    return v,f[:, ::-1]
if __name__=='__main__':
    import os, sys; os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'), exist_ok=True); v,f=mesh(int(sys.argv[1]) if len(sys.argv)>1 else 220); np.savez(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'molar.npz'),v=v,f=f); print(v.shape,f.shape,v.min(0),v.max(0))
