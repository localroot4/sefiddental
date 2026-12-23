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
    m=enamel(shade=(.90,.87,.79)); m2=enamel(shade=(.95,.945,.93)); 
    for x,rz in ((-.80,3),(.80,-3)):
        o=fmesh(incisor,IB,150); o.data.materials.append(m2 if x<0 else m); o.scale=(1.78,)*3; o.location=(x,1.35,-.35); o.rotation_euler=(math.radians(4),0,math.radians(rz))
    v=fmesh(veneer,((-.6,.6),(-.5,.2),(-.1,1.15)),190); mm=mat('ven',(.96,.965,.96),.10,**{'Coat Weight':1.,'Subsurface Weight':.4,'Subsurface Scale':.06}); v.data.materials.append(mm); v.scale=(1.56,)*3; v.location=(1.06,.42,-.02); v.rotation_euler=(math.radians(6),math.radians(6),math.radians(-30))
def implant():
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
    cr=fmesh(lambda X,Y,Z: smax(T.field(X,Y,Z),-(Z-.02),.03),((-.8,.8),(-.75,.75),(-.12,1.1)),150); cr.data.materials.append(enamel(shade=(.94,.93,.90)))
    k=1.30; tl=(math.radians(-5),math.radians(12),0)
    for ob,z in ((o,-.72),(ab,-.38)): ob.scale=(k,)*3; ob.rotation_euler=tl; ob.location=(math.sin(tl[1])*z,1.25,z)
    cr.scale=(1.36,)*3; cr.rotation_euler=(math.radians(-9),tl[1],math.radians(24)); cr.location=(math.sin(tl[1])*1.02,1.25,1.02)
def onlay():
    # the molar with a ceramic onlay lifted off its seat
    def seat(X,Y,Z):
        r=np.sqrt((X-.14)**2/.23+(Y+.02)**2/.17)-1
        return smax(r*.36,-(Z-.50-.02*np.cos(6*X)),.06)
    b=((-.72,.72),(-.66,.66),(-1.55,1.12))
    a=fmesh(lambda X,Y,Z: smax(T.field(X,Y,Z),-seat(X,Y,Z),.02),b,250); a.data.materials.append(enamel())
    c=fmesh(lambda X,Y,Z: smax(T.field(X,Y,Z),seat(X,Y,Z)+.010,.02),((-.72,.72),(-.66,.66),(.3,1.12)),120); c.data.materials.append(enamel(shade=(.96,.95,.93)))
    k=1.36; R3=(math.radians(-20),math.radians(6),math.radians(30))
    z=FL+.72+1.44*k+.02
    from mathutils import Euler; up=Euler(R3).to_matrix()@Vector((.05,-.05,.80))
    for o,d in ((a,Vector((0,0,0))),(c,up)): o.scale=(k,)*3; o.rotation_euler=R3; o.location=Vector((0,1.35,z-.12))+d
def ortho():
    m=enamel(shade=(.94,.92,.87)); st=metal((.72,.75,.77),.2); Rr=2.55; n=5
    def pos(a,dz=0,dr=0): return (math.sin(a)*(Rr+dr),1.0+Rr-math.cos(a)*(Rr+dr)-.75,dz)
    ws=[.36,.35,.43,.43,.35]; ang=[-.86,-.50,-.165,.165,.50]; ang=[-.70,-.36,0,.36,.70]; ws=[.37,.36,.42,.36,.37]
    for a,w in zip(ang,ws):
        o=fmesh(lambda X,Y,Z,w=w: incisor(X,Y,Z,w=w),IB,130); o.data.materials.append(m); k=1.02 if abs(a)>.5 else (1.02 if abs(a)>.2 else 1.08); k*=1.22; o.scale=(k,)*3; o.rotation_euler=(0,0,a); o.location=pos(a,-.35)
        br=slab('br',-.13,.13,-.05,.06,-.12,.12,(.03,)*4,st,.02,8); p=pos(a,.24,.40); br.location=p; br.rotation_euler=(0,0,a); br.scale=(1.55,)*3
        for dz in (-.085,.085):
            w2=slab('w',-.15,.15,-.095,-.04,dz-.028,dz+.028,(.02,)*4,st,.012,6); w2.location=p; w2.rotation_euler=(0,0,a); w2.scale=(1.55,)*3
    c=bpy.data.curves.new('wire','CURVE'); c.dimensions='3D'; c.bevel_depth=.026; c.bevel_resolution=5; s=c.splines.new('NURBS'); q=[-.80+i*1.60/40 for i in range(41)]; s.points.add(40)
    for i,a in enumerate(q): s.points[i].co=(*pos(a,.24,.475),1)
    s.use_endpoint_u=True; s.order_u=4; o=bpy.data.objects.new('wire',c); c.materials.append(st); bpy.context.collection.objects.link(o)
def child():
    # a round milk molar beside a small wooden stacking toy
    def milk(X,Y,Z): return T.field(X,Y,Z)-.055
    o=fmesh(lambda X,Y,Z: milk(X*1.0,Y,Z*1.0-np.clip(-Z,0,2)*.62),((-.8,.8),(-.75,.75),(-1.05,1.16)),190); o.data.materials.append(enamel(shade=(.96,.95,.93)))
    k=1.42; o.scale=(k,)*3; o.rotation_euler=(math.radians(-10),math.radians(-7),math.radians(20)); o.location=(-.42,1.35,FL+.72+.88*k+.06)
    def ring(r,h,z,c): 
        q=rev([(.0,-h)]+[(r-h+h*math.cos(a),h*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,24)]+[(0,h)],mat('p',srgb(c),.38,**{'Coat Weight':.35})); q.location=(1.62,.55,z); return q
    z=FL
    for r,c in ((.56,'#0E7F76'),(.47,'#E8AF76'),(.38,'#F3F1EA'),(.29,'#0E7F76')): ring(r,.15,z+.15,c); z+=.30
    b=rev([(.22*math.sin(a),-.22*math.cos(a)) for a in np.linspace(0.001,math.pi-.001,40)],oak('Z')); b.location=(1.62,.55,z+.20)
def level(n):
    # macro view of one crown at three levels of care
    k=2.72; o=fmesh(T.field,((-.72,.72),(-.66,.66),(-.9,1.12)),260); m=enamel(shade=(.80,.735,.61)); nt=m.node_tree; [setattr(e,'color',(.84,.79,.69,1)) for e in next(n for n in nt.nodes if n.type=='VALTORGB').color_ramp.elements if e.position>.9]; b=nt.nodes['Principled BSDF']; L=nt.links.new
    b.inputs['Subsurface Weight'].default_value=.12; tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'],sx.inputs[0]); base=b.inputs['Base Color'].links[0].from_socket
    def math_(op,a,c,clamp=False):
        q=nt.nodes.new('ShaderNodeMath'); q.operation=op; q.use_clamp=clamp
        for i,x in enumerate((a,c)):
            if isinstance(x,(int,float)): q.inputs[i].default_value=x
            else: L(x,q.inputs[i])
        return q.outputs[0]
    def mixc(f,a,c):
        q=nt.nodes.new('ShaderNodeMix'); q.data_type='RGBA'; 
        if isinstance(f,(int,float)): q.inputs[0].default_value=f
        else: L(f,q.inputs[0])
        L(a,q.inputs[6]); 
        if isinstance(c,tuple): q.inputs[7].default_value=(*c,1)
        else: L(c,q.inputs[7])
        return q.outputs[2]
    x,y,z=sx.outputs; r2=math_('ADD',math_('POWER',math_('DIVIDE',math_('SUBTRACT',x,.03),.30),2),math_('POWER',math_('DIVIDE',y,.24),2)); inn=math_('MULTIPLY',math_('LESS_THAN',r2,1.),math_('GREATER_THAN',z,.45))
    if n==1: L(mixc(inn,base,(.90,.905,.91)),b.inputs['Base Color']); L(math_('ADD',.17,math_('MULTIPLY',inn,.34)),b.inputs['Roughness'])
    if n==3:
        geo=nt.nodes.new('ShaderNodeNewGeometry'); po=math_('MULTIPLY',math_('SUBTRACT',.4995,geo.outputs['Pointiness']),95,True); c1=mixc(math_('MULTIPLY',po,.8),base,(.40,.22,.09)); tip=math_('MULTIPLY',math_('SUBTRACT',z,.74),4.2,True); c2=mixc(math_('MULTIPLY',tip,.8),c1,(.55,.68,.80)); nk=math_('MULTIPLY',math_('SUBTRACT',.36,z),1.9,True); L(mixc(math_('MULTIPLY',nk,.75),c2,(.80,.55,.27)),b.inputs['Base Color'])
    o.data.materials.append(m); o.scale=(k,)*3; o.rotation_euler=(math.radians(58),0,math.radians(-16)); o.location=(0,1.75,-.62)
SET=dict(cosmetic=cosmetic,implant=implant,care=onlay,ortho=ortho,child=child,level1=lambda:level(1),level2=lambda:level(2),level3=lambda:level(3))
if __name__=='__main__':
    px,spp=int(sys.argv[1]),int(sys.argv[2])
    for n in sys.argv[3].split(','):
        niche(px=px,spp=spp,sill=.42,plinth=n in('care','child')); frame(0,0,px); SET[n](); render(f'o-{n}{"" if px<700 else "-big"}.png')
