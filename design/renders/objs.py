# The five service still lifes and the three restoration levels.
import os,sys
from niche import *
import tooth as T
from skimage.measure import marching_cubes
def fmesh(fn,b,n=170,name='o'):
    (x0,x1),(y0,y1),(z0,z1)=b; h=(z1-z0)/n
    xs,ys,zs=[np.arange(a,c+h,h) for a,c in b]; X,Y,Z=np.meshgrid(xs.astype(np.float32),ys.astype(np.float32),zs.astype(np.float32),indexing='ij')
    v,f,_,_=marching_cubes(fn(X,Y,Z),0.,spacing=(h,)*3); v+=np.array([x0,y0,z0]); me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],f[:,::-1].tolist()); me.update(); me.shade_smooth()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); m=o.modifiers.new('s','SMOOTH'); m.iterations=6; return o
smin,smax=T.smin,T.smax
def incisor(X,Y,Z,w=.43,h=1.0,root=1.15,off=0.):
    # crown z 0..h, edge up; root down. y is thickness (front = -y)
    t=np.clip(Z/h,0,1); hw=w*(.74+.26*np.clip(t*1.5,0,1)**.8); hw=hw*(1-.10*np.clip((t-.86)/.14,0,1)**2)
    fr=.27*(1-.30*t-.52*t**2.2)+.028; bow=.085*np.sin(np.pi*np.clip(t,0,1))
    n=2.7; rr=(np.abs(X/hw)**n+np.abs((Y+bow)/fr)**n)**(1/n)
    lob=.010*np.cos(X/w*7.5)*np.clip((t-.3)*1.4,0,1)
    d=(rr-1)*np.minimum(hw,fr)*.8+lob*(Y<0)
    d=smax(d,Z-h+.03*(X/w)**2,.07); d=smax(d,-Z-.05,.10)
    tr=np.clip(-Z/root,0,1); r=.29*(1-tr**1.7)**.6+.02; rt=np.sqrt((X/1.02)**2+(Y/.92)**2)-r; rt=smax(rt*.8,-Z-root,.10); rt=smax(rt,Z-.12,.1)
    d=smin(d,rt,.10); d=d+.007*np.exp(-((Z-.02-.10*(X/w)**2)/.02)**2)
    return d-off
IB=((-.6,.6),(-.5,.5),(-1.3,1.12))
def veneer(X,Y,Z):
    shell=smax(incisor(X,Y,Z,off=.045),-incisor(X,Y,Z,off=.006),.012)
    return smax(smax(shell,Y+.055,.02),-(Z-.10),.03)
def metal(c,r=.22): return mat('metal',c,r,Metallic=1.)
def rev(profile,m,seg=96,name='rev'):
    v=[];f=[]; n=len(profile)
    for i in range(seg):
        a=2*math.pi*i/seg; v+=[(r*math.cos(a),r*math.sin(a),z) for r,z in profile]
    for i in range(seg):
        for j in range(n-1): a=i*n+j; b=((i+1)%seg)*n+j; f.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); me.shade_smooth(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
FL=-H/2
def cosmetic():
    # one front tooth and the thin shell that goes over it, each on its mount
    m=enamel(shade=(.90,.865,.78)); k=1.95; z=TOP+1.15*k+.34; R3=(math.radians(-4),0,math.radians(-26))
    o=fmesh(incisor,IB,230); o.data.materials.append(m); o.scale=(k,)*3; o.location=(.62,1.62,z); o.rotation_euler=R3; pin(.62,1.62,TOP,z-1.0*k)
    v=fmesh(veneer,((-.6,.6),(-.5,.2),(-.1,1.15)),240); mm=mat('ven',(.95,.955,.95),.12,**{'Coat Weight':1.,'Subsurface Weight':.45,'Subsurface Scale':.05,'Transmission Weight':.12}); v.data.materials.append(mm); v.scale=(k,)*3
    v.location=(-.56,.72,z+.02); v.rotation_euler=(math.radians(-4),0,math.radians(-30)); pin(-.70,.50,TOP,z+.16*k)
def implant_parts(n=150):
    # the titanium screw, the brass-toned post and the ceramic crown, each with its own origin
    ti=metal((.62,.65,.67),.26); L=1.9; P=[(0,-L)]
    for i in range(0,1100):
        t=i/1099; z=-L+t*L; core=.20+.17*min(1,t*1.35)**.7
        P.append((core,z))
    # a real helix: radius depends on angle and height
    seg=140; nz=520; v=[];f=[]
    for j in range(nz):
        t=j/(nz-1); z=-L+L*t; core=.17+.19*min(1,t*1.3)**.7; th=.095*min(1,t*6)*min(1,(1-t)*9)
        for i in range(seg):
            a=2*math.pi*i/seg; ph=((z/.205)-a/(2*math.pi))%1.; tri=max(0,1-abs(ph-.5)/.30)**.8; r=core+th*tri; v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(nz-1):
        for i in range(seg): a=j*seg+i; b=j*seg+(i+1)%seg; f.append((a,b,b+seg,a+seg))
    f.append(tuple(range(seg))[::-1]); f.append(tuple((nz-1)*seg+i for i in range(seg)))
    me=bpy.data.meshes.new('imp'); me.from_pydata(v,[],f); me.update(); me.shade_smooth(); o=bpy.data.objects.new('imp',me); bpy.context.collection.objects.link(o); o.data.materials.append(ti)
    ab=rev([(0,0),(.27,0),(.30,.05),(.36,.20),(.37,.26),(.30,.31),(.235,.36),(.205,.86),(.19,.90),(0,.90)],metal((.86,.68,.42),.24))
    cr=fmesh(lambda X,Y,Z: smax(T.field(X,Y,Z),-(Z-.02),.03),((-.8,.8),(-.75,.75),(-.12,1.1)),n); cr.data.materials.append(enamel(shade=(.94,.93,.90)))
    return o,ab,cr
def implant():
    o,ab,cr=implant_parts()
    k=1.12; tl=(0,0,0)
    for ob,z in ((o,TOP+.34+1.9*1.12),(ab,TOP+.34+1.9*1.12+.24)): ob.scale=(k,)*3; ob.rotation_euler=tl; ob.location=(0,1.25,z)
    zc=TOP+.34+1.9*1.12+.24+.9*1.12+.30; cr.scale=(1.22,)*3; cr.rotation_euler=(math.radians(-7),0,math.radians(24)); cr.location=(0,1.25,zc); pin(0,1.25,TOP,zc+.2)
def onlay():
    # the molar with a ceramic onlay lifted off its seat
    def seat(X,Y,Z):
        r=np.sqrt((X-.14)**2/.23+(Y+.02)**2/.17)-1
        return smax(r*.36,-(Z-.50-.02*np.cos(6*X)),.06)
    b=((-.72,.72),(-.66,.66),(-1.55,1.12))
    a=fmesh(lambda X,Y,Z: smax(T.field(X,Y,Z),-seat(X,Y,Z),.02),b,250); a.data.materials.append(enamel())
    c=fmesh(lambda X,Y,Z: smax(T.field(X,Y,Z),seat(X,Y,Z)+.010,.02),((-.72,.72),(-.66,.66),(.3,1.12)),120); c.data.materials.append(enamel(shade=(.96,.95,.93)))
    k=1.46; R3=(math.radians(-24),math.radians(2),math.radians(28))
    z=TOP+1.52*k+.06; pin(0,1.35,TOP,z-.1*k)
    from mathutils import Euler; up=Euler(R3).to_matrix()@Vector((.0,.0,.78))
    for o,d in ((a,Vector((0,0,0))),(c,up)): o.scale=(k,)*3; o.rotation_euler=R3; o.location=Vector((0,1.35,z))+d
def arch(m,base,K=1.13,Rr=2.02,Y0=2.55,Z=0.,n=3,depth=1.09,wall=.36,braces=None,gap=0.,roots=True):
    # front teeth in a base that follows their arc: a stone model, a gum line or a denture
    A=[.21,.60,.92,1.20,1.46][:n]; Wd=[.43,.33,.37,.38,.40][:n]; Hh=[1.,.92,1.,.88,.84][:n]
    T_=[(s*(a+gap/Rr/2),w,h) for a,w,h in zip(A,Wd,Hh) for s in(-1,1)]; end=A[-1]+.24
    def pos(a,dz=0,dr=0): return (math.sin(a)*(Rr+dr),Y0-math.cos(a)*(Rr+dr),dz)
    def body(X,Yy,Zz):
        r=np.sqrt(X**2+(Yy-Y0)**2); a=np.arctan2(X,Y0-Yy); g=np.full_like(X,9.)
        for t,_,_ in T_: g=np.minimum(g,np.abs(a-t))
        top=.10+.20*np.clip(g/.2,0,1)**1.6          # the gum line rises between the teeth
        d=smax(np.abs(r-Rr)-(wall-.09*np.clip((Zz+.3)/.6,0,1)),(np.abs(a)-end)*Rr,.12); d=smax(d,(Zz-top)*.8,.13)
        return smax(d,-(Zz+depth),.04 if depth>.8 else .16)
    s=fmesh(body,((-2.5,2.5),(.0,2.75),(-depth-.1,.5)),max(90,int(100*(depth+.6)))); s.data.materials.append(base); s.location=(0,0,Z); P=[s]
    for a,w,h in T_:
        o=fmesh(lambda X,Yy,Zz,w=w,h=h: incisor(X,Yy,Zz,w=w,h=h) if roots else smax(incisor(X,Yy,Zz,w=w,h=h),-(Zz+.12),.05),IB,150); o.data.materials.append(m); o.scale=(K,)*3; o.rotation_euler=(0,0,a); o.location=pos(a,Z); P.append(o)
        if braces:
            p=pos(a,Z+.54,.365); br=slab('br',-.13,.13,-.05,.06,-.12,.12,(.03,)*4,braces,.02,8); br.location=p; br.rotation_euler=(0,0,a); br.scale=(1.18,)*3
            for dz in (-.085,.085):
                w2=slab('w',-.15,.15,-.095,-.04,dz-.028,dz+.028,(.02,)*4,braces,.012,6); w2.location=p; w2.rotation_euler=(0,0,a); w2.scale=(1.18,)*3
    if braces:
        c=bpy.data.curves.new('wire','CURVE'); c.dimensions='3D'; c.bevel_depth=.022; c.bevel_resolution=5; q=[-1.04+i*2.08/40 for i in range(41)]; s=c.splines.new('NURBS'); s.points.add(40)
        for i,a in enumerate(q): s.points[i].co=(*pos(a,Z+.54,.44),1)
        s.use_endpoint_u=True; s.order_u=4; o=bpy.data.objects.new('wire',c); c.materials.append(braces); bpy.context.collection.objects.link(o)
    return P
def block():
    # the oak block a model stands on, as deep as the round plinth
    slab('block',-2.08,2.08,.18,2.2,-H/2-.3,FL+.62,(.9,.9,.3,.3),oak('X'),.045,seg=48); return FL+.62
def stone(): return mat('stone',(.74,.60,.42),.72)
def gums(): return mat('gum',(.80,.36,.33),.34,**{'Subsurface Weight':.5,'Subsurface Scale':.08,'Subsurface Radius':(1.,.35,.25),'Coat Weight':.35})
def ortho(): arch(enamel(shade=(.93,.905,.85)),stone(),Z=block()+1.10,braces=metal((.74,.77,.79),.2))
def smile(): arch(enamel(shade=(.95,.94,.92)),stone(),Z=block()+1.10)
def diastema(): arch(enamel(shade=(.95,.94,.92)),stone(),Z=block()+1.10,gap=.34)
def gum(): arch(enamel(shade=(.94,.92,.88)),gums(),Z=block()+1.10)
def denture():
    # a full arch above the two implants that hold it
    Z=TOP+1.75; arch(enamel(shade=(.95,.935,.90)),gums(),Z=Z,n=5,depth=.42,wall=.40,Rr=1.72,Y0=2.45,K=.97,roots=False)
    ti=metal((.62,.65,.67),.26)
    for x in(-.78,.78):
        o=rev([(0,0),(.17,0)]+[(.17+.05*(i%2),.06+i*.055) for i in range(14)]+[(.22,.86),(.22,.98),(.13,1.02),(.13,1.12)]+[(.17*math.cos(a),1.24+.17*math.sin(a)) for a in np.linspace(-.7,math.pi/2,20)],ti); o.location=(x,1.0,TOP); pin(x,1.0,TOP,Z-.1)
def shade():
    # one tooth in three shades, from the one that came in to the one that goes out
    for i,(c,e) in enumerate((((.72,.54,.27),(.72,.57,.33,1)),((.86,.77,.57),(.85,.77,.61,1)),((.965,.96,.95),None))):
        m=enamel(shade=c); r=next(n for n in m.node_tree.nodes if n.type=='VALTORGB').color_ramp
        if e:
            for x in r.elements:
                if x.position>.9: x.color=e
        k=1.42; x=(i-1)*1.18; z=TOP+.42; o=fmesh(lambda X,Y,Z: smax(incisor(X,Y,Z),-(Z-.0),.05),((-.6,.6),(-.5,.5),(-.1,1.12)),170); o.data.materials.append(m); o.scale=(k,)*3; o.location=(x*.86,1.1+.18*(i==1),z+i*.34); o.rotation_euler=(math.radians(-4),0,math.radians(-14)); pin(x*.86,1.1+.18*(i==1),TOP,z+i*.34+.3)
def wisdom():
    # the last molar leaning on its neighbour
    k=1.12; m=enamel()
    a=fmesh(T.field,((-.72,.72),(-.66,.66),(-1.55,1.12)),230); a.data.materials.append(m); a.scale=(k,)*3; a.location=(-.62,1.3,TOP+1.5*k+.1); a.rotation_euler=(math.radians(-10),0,math.radians(18)); pin(-.62,1.3,TOP,TOP+1.45*k)
    b=fmesh(T.field,((-.72,.72),(-.66,.66),(-1.55,1.12)),230); b.data.materials.append(m); b.scale=(k*.94,)*3; b.location=(1.02,1.3,TOP+1.24); b.rotation_euler=(math.radians(-8),math.radians(-52),math.radians(6)); pin(.86,1.3,TOP,TOP+1.0)
def crown():
    # the prepared tooth and the crown that covers it
    def prep(X,Y,Z): return smax(T.field(X,Y,Z)+.13*np.clip((Z-.02)/.10,0,1),Z-.70,.10)
    b=((-.72,.72),(-.66,.66),(-1.55,1.12)); k=1.36; R3=(math.radians(-10),math.radians(4),math.radians(26)); z=TOP+1.5*k+.08
    a=fmesh(prep,b,240); a.data.materials.append(enamel(shade=(.86,.77,.60))); c=fmesh(lambda X,Y,Z: smax(smax(T.field(X,Y,Z)-.004,-(prep(X,Y,Z)-.02),.015),-(Z-.06),.03),((-.72,.72),(-.66,.66),(-.1,1.15)),190); c.data.materials.append(enamel(shade=(.955,.95,.93)))
    from mathutils import Euler; up=Euler(R3).to_matrix()@Vector((0,0,.98))
    for o,d in ((a,Vector((0,0,0))),(c,up)): o.scale=(k,)*3; o.rotation_euler=R3; o.location=Vector((0,1.3,z))+d
    pin(0,1.3,TOP,z-.1*k)
def canal():
    # a molar cut open: enamel, dentine and the canals the treatment cleans and fills
    F=T.field; sm=lambda a,b,t: (lambda u: u*u*(3-2*u))(np.clip((t-a)/(b-a),0,1))
    def tube(X,Y,Z,p0,p1,p2):
        # the canal follows its root's own curve (tooth.py) down to the tip
        q=np.full_like(X,9.)
        for t in np.linspace(0,.93,60):
            p=(1-t)**2*np.array(p0)+2*t*(1-t)*np.array(p1)+t*t*np.array(p2); q=np.minimum(q,np.sqrt((X-p[0])**2+(Y-p[1])**2+(Z-p[2])**2)-(.066*(1-t)+.012))
        return q
    def pulp(X,Y,Z):
        room=(np.sqrt((X/.27)**2+(Y/.22)**2+((Z-.24-.35*X*X)/.15)**2)-1)*.15
        return smin(room,np.minimum(tube(X,Y,Z,(-.20,0,.14),(-.44,.0,-.75),(-.24,.0,-1.42)),tube(X,Y,Z,(.20,0,.14),(.38,0,-.70),(.36,0,-1.28))),.06)
    cap=lambda X,Y,Z: smax(F(X,Y,Z)+.085,-9*np.ones_like(X),.01)
    cutf=lambda X,Y,Z: -(Y+.02)
    b=((-.72,.72),(-.10,.66),(-1.55,1.12)); k=1.62; R3=(math.radians(-4),math.radians(3),math.radians(14)); z=TOP+1.5*k+.10
    dent=mat('dentine',(.86,.70,.46),.5,**{'Subsurface Weight':.3,'Subsurface Scale':.05}); red=mat('pulp',(.78,.22,.16),.35,**{'Coat Weight':.5})
    shell=lambda X,Y,Z: smax(smax(F(X,Y,Z),-cap(X,Y,Z),.004),-(Z-.02),.02)
    for fn,m,e in ((lambda X,Y,Z: smax(smax(shell(X,Y,Z),cutf(X,Y,Z),.004),-9*np.ones_like(X),.001),enamel(shade=(.94,.93,.90)),0),
                 (lambda X,Y,Z: smax(smax(np.where(Z>.02,cap(X,Y,Z)+.002,F(X,Y,Z)),-pulp(X,Y,Z),.004),cutf(X,Y,Z)+.004,.004),dent,0),
                 (lambda X,Y,Z: smax(pulp(X,Y,Z)+.006,cutf(X,Y,Z)+.02,.012),red,0)):
        o=fmesh(fn,b,300); o.data.materials.append(m); o.scale=(k,)*3; o.rotation_euler=R3; o.location=(0,1.3,z)
    pin(0,1.45,TOP,z-.2*k)
def scaling():
    # a molar with deposits at its neck and the hand scaler that takes them off
    m=enamel(); nt=m.node_tree; b=nt.nodes['Principled BSDF']; k=1.46; z=TOP+1.5*k+.10
    o=tooth(z=z,k=k,m=m,y=1.35); o.location[0]=-.45
    for q in [q for q in bpy.data.objects if q.name.startswith('Cylinder')]: q.location[0]-=.45
    def tar(X,Y,Z):
        w=.045*np.sin(11*X+3*Y)+.03*np.sin(23*X-7*Y); n_=.014*np.sin(31*X)*np.sin(29*Y+5*Z)*np.sin(27*Z)
        return smax(T.field(X,Y,Z)-.030-n_,np.abs(Z-.06-w)-.085-.05*np.sin(7*np.arctan2(Y,X)),.05)
    t=fmesh(tar,((-.75,.75),(-.7,.7),(-.35,.5)),150); t.data.materials.append(mat('tartar',(.72,.55,.27),.62)); t.scale=o.scale; t.rotation_euler=o.rotation_euler; t.location=o.location
    st=metal((.74,.77,.79),.2); y=.30
    h=rev([(0,0),(.05,.02),(.075,.10),(.15,.30)]+[(.15+.010*(i%2),.34+i*.034) for i in range(40)]+[(.15,1.74),(.13,1.85),(.13,2.9),(.10,3.0),(0,3.02)],st); T0=Vector((1.0,y,-.78)); D=Vector((.36,-.05,-1)).normalized(); h.rotation_euler=D.to_track_quat('Z','Y').to_euler(); h.location=T0
    c=bpy.data.curves.new('tip','CURVE'); c.dimensions='3D'; c.bevel_depth=.052; c.bevel_resolution=8; s=c.splines.new('NURBS'); pts=[(T0+D*.08,1.),(T0-D*.30,1.),(T0-D*.62+Vector((.10,0,0)),.85),(T0-D*.86+Vector((-.06,.05,0)),.6),(T0-D*.92+Vector((-.36,.12,-.02)),.36),(T0-D*.86+Vector((-.56,.16,-.06)),.10)]; s.points.add(len(pts)-1)
    for i,(p,r) in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=r
    s.use_endpoint_u=True; s.order_u=4; q=bpy.data.objects.new('tip',c); c.materials.append(st); bpy.context.collection.objects.link(q)
def child():
    # a round milk molar beside a small wooden stacking toy
    def milk(X,Y,Z): return T.field(X,Y,Z)-.055
    o=fmesh(lambda X,Y,Z: milk(X*1.0,Y,Z*1.0-np.clip(-Z,0,2)*.62),((-.8,.8),(-.75,.75),(-1.05,1.16)),190); o.data.materials.append(enamel(shade=(.96,.95,.93)))
    k=1.42; o.scale=(k,)*3; o.rotation_euler=(math.radians(-10),math.radians(-3),math.radians(20)); o.location=(-.3,1.35,TOP+.98*k+.10); pin(-.3,1.35,TOP,TOP+.9*k)
    def ring(r,h,z,c): 
        q=rev([(.0,-h)]+[(r-h+h*math.cos(a),h*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,24)]+[(0,h)],mat('p',srgb(c),.38,**{'Coat Weight':.35})); q.location=(1.62,.55,z); return q
    z=FL
    for r,c in ((.56,'#0E7F76'),(.47,'#E8AF76'),(.38,'#F3F1EA'),(.29,'#0E7F76')): ring(r,.15,z+.15,c); z+=.30
    b=rev([(.22*math.sin(a),-.22*math.cos(a)) for a in np.linspace(0.001,math.pi-.001,40)],oak('Z')); b.location=(1.62,.55,z+.20)
def stained(m,depth=.95):
    # brown in the fissures, a cool translucent tip, a warm neck: the shades of a natural tooth
    nt=m.node_tree; b=nt.nodes['Principled BSDF']; L=nt.links.new; base=b.inputs['Base Color'].links[0].from_socket
    def ramp(src,lo,hi):
        q=nt.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value=lo; q.inputs[2].default_value=hi; L(src,q.inputs[0]); return q.outputs[0]
    def over(f,a,c,w):
        k=nt.nodes.new('ShaderNodeMath'); k.operation='MULTIPLY'; L(f,k.inputs[0]); k.inputs[1].default_value=w
        q=nt.nodes.new('ShaderNodeMix'); q.data_type='RGBA'; L(k.outputs[0],q.inputs[0]); L(a,q.inputs[6]); q.inputs[7].default_value=(*c,1); return q.outputs[2]
    tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'],sx.inputs[0]); z=sx.outputs[2]
    geo=nt.nodes.new('ShaderNodeNewGeometry')
    c=over(ramp(geo.outputs['Pointiness'],.499,.482),base,(.30,.14,.05),depth); c=over(ramp(z,.74,1.0),c,(.58,.70,.80),.6); L(over(ramp(z,.36,-.05),c,(.80,.55,.27),.7),b.inputs['Base Color']); return m
def level(n):
    # one back tooth at three levels of care: a plain flat filling; a sculpted ceramic one; and one
    # with its fissures and shades painted to match the tooth beside it
    b=((-.72,.72),(-.66,.66),(-1.55,1.12)); tone=(.70,.585,.40)
    def natural():
        m=enamel(shade=tone)
        for e in next(q for q in m.node_tree.nodes if q.type=='VALTORGB').color_ramp.elements:
            if e.position>.9: e.color=(.76,.68,.53,1)
        m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.25; return m
    def seat(X,Y,Z):
        r=np.sqrt((X-.02)**2/.17+(Y-.01)**2/.125)-1+.06*np.cos(3*np.arctan2(Y,X))
        return smax(r*.34,-(Z-.42),.05)
    def put(o,k,x,y,z,rx,rz): o.scale=(k,)*3; o.rotation_euler=(math.radians(rx),math.radians(3),math.radians(rz)); o.location=(x,y,z); return o
    if n==3:
        k=1.42; z=TOP+1.30*k+.10
        for x,rz in ((-.89,-10),(.89,-14)):
            o=fmesh(T.field,b,260); o.data.materials.append(stained(natural())); put(o,k,x,1.55,z,38,rz); pin(x,1.5,TOP,z-.1*k)
        return
    k=1.92; z=TOP+1.22*k+.10; at=(k,0,1.45,z,40,-18)
    a=fmesh(lambda X,Y,Z: smax(T.field(X,Y,Z),-seat(X,Y,Z),.015),b,270); a.data.materials.append(natural()); put(a,*at)
    def flat(X,Y,Z): return smax(seat(X,Y,Z)+.008,Z-.70-.28*(X**2+Y**2),.03)
    def carved(X,Y,Z): return smax(T.field(X,Y,Z)-.006,seat(X,Y,Z)+.010,.02)
    m=mat('filling',(.93,.935,.94),.42,**{'Subsurface Weight':.2,'Subsurface Scale':.05}) if n==1 else mat('ceramic',(.955,.945,.92),.08,**{'Coat Weight':1.,'Subsurface Weight':.4,'Subsurface Scale':.05})
    c=fmesh(flat if n==1 else carved,((-.62,.62),(-.56,.56),(.3,1.12)),190); c.data.materials.append(m); put(c,*at)
    pin(0,1.4,TOP,z-.1*k)
SET=dict(diastema=diastema,cosmetic=cosmetic,implant=implant,care=onlay,ortho=ortho,child=child,smile=smile,gum=gum,denture=denture,shade=shade,wisdom=wisdom,crown=crown,canal=canal,scaling=scaling,level1=lambda:level(1),level2=lambda:level(2),level3=lambda:level(3))
if __name__=='__main__':
    px,spp=int(sys.argv[1]),int(sys.argv[2])
    for n in sys.argv[3].split(','):
        niche(px=px,spp=spp,sill=.42,plinth=n not in('ortho','smile','gum','diastema')); frame(0,0,px); SET[n](); render(f'o-{n}{"" if px<700 else "-big"}.png')
