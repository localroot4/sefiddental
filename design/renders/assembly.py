"""The implant put together in a cut jaw model, 48 frames on a clear ground (scroll scene).
   python assembly.py <px> <samples> <frames expression> [folder]"""
from objs import *
N=48; GUM=.30
ease=lambda a,b,t: (lambda u: u*u*u*(u*(6*u-15)+10))(min(max((t-a)/(b-a),0),1))
def notch(X,Y,Z,w,r):
    # the window in the model: a round socket for the screw, open to the front
    c=np.sqrt(X**2+(Y-.02)**2)-r
    return np.minimum(c,np.maximum(np.abs(X)-w,Y-.02))
def bone(X,Y,Z):
    d=smax(np.abs(X)-2.12,np.abs(Y-.05)-.68,.16)
    top=.02-.05*np.cos(4.4*X)
    d=smax(smax(d,Z-top,.14),-(Z+2.05),.05)
    return smax(d,-smax(notch(X,Y,Z,.43,.40),-(Z+1.86),.05),.03)
def gum(X,Y,Z):
    # rises between the teeth, dips at each neck
    g=np.minimum(np.abs(X-1.36),np.minimum(np.abs(X+1.36),np.abs(X)))
    top=GUM-.10+.20*np.clip((g-.34)/.34,0,1)**1.5*np.exp(-((Y-.02)/.55)**2)
    d=smax(np.abs(X)-2.17,np.abs(Y-.05)-.73-.06*np.cos(4.62*X),.22)
    d=smax(smax(d,Z-top,.16),-(Z-.0+.10),.10)
    return smax(d,-notch(X,Y,Z,.47,.44),.05)
def bone_mat():
    m=mat('bone',srgb('#E6D3B4'),.62,**{'Subsurface Weight':.25,'Subsurface Scale':.05}); nt=m.node_tree; L=nt.links.new; b=nt.nodes['Principled BSDF']
    tc=nt.nodes.new('ShaderNodeTexCoord'); v=nt.nodes.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=15
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; mx=nt.nodes.new('ShaderNodeVectorMath'); mx.operation='MULTIPLY_ADD'; mx.inputs[1].default_value=(.22,)*3
    L(tc.outputs['Object'],n.inputs['Vector']); L(n.outputs['Color'],mx.inputs[0]); L(tc.outputs['Object'],mx.inputs[2]); L(mx.outputs[0],v.inputs['Vector'])
    r=nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.03; r.inputs[2].default_value=.20; r.inputs[3].default_value=0; r.inputs[4].default_value=1; L(v.outputs['Distance'],r.inputs[0])
    # spongy inside, a dense smooth rind at the crest
    sx=nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'],sx.inputs[0]); k=nt.nodes.new('ShaderNodeMapRange'); k.inputs[1].default_value=-.16; k.inputs[2].default_value=-.30; L(sx.outputs[2],k.inputs[0])
    p=nt.nodes.new('ShaderNodeMath'); p.operation='MULTIPLY'; L(r.outputs[0],p.inputs[0]); L(k.outputs[0],p.inputs[1])
    q=nt.nodes.new('ShaderNodeMix'); q.data_type='RGBA'; L(p.outputs[0],q.inputs[0]); q.inputs[6].default_value=(*srgb('#EBDCC2'),1); q.inputs[7].default_value=(*srgb('#C6A075'),1); L(q.outputs[2],b.inputs['Base Color'])
    bu=nt.nodes.new('ShaderNodeBump'); bu.invert=True; bu.inputs['Strength'].default_value=.55; bu.inputs['Distance'].default_value=.05; L(p.outputs[0],bu.inputs['Height']); L(bu.outputs[0],b.inputs['Normal']); return m
def build(px,spp,q=1.):
    s=reset((px,round(px*1.25)),spp); s.view_settings.exposure=.05
    bg=s.world.node_tree.nodes['Background']; bg.inputs[0].default_value=(.86,.94,.94,1); bg.inputs[1].default_value=.55
    o,ab,cr=implant_parts(int(150*q)); o.scale=(.92,.92,.92); ab.scale=(.86,.86,.92); cr.scale=(1.05,)*3
    b=fmesh(bone,((-2.3,2.3),(-.95,1.0),(-2.2,.2)),int(150*q)); b.data.materials.append(bone_mat())
    g=fmesh(gum,((-2.35,2.35),(-1.05,1.1),(-.25,.62)),int(80*q)); g.data.materials.append(gums())
    e=enamel()
    for x,r in ((-1.36,8),(1.36,184)):
        n=molar('n'); n.data.materials.append(e); n.scale=(1.02,)*3; n.location=(x,.04,GUM+.02); n.rotation_euler=(0,0,math.radians(r))
    area((3.8,-6.4,5.2),4.2,620,(1,.975,.94),target=(0,0,.4),shape='DISK'); area((-5.4,-4.6,1.8),2.6,230,(.80,.97,1),target=(0,0,.2),size_y=4.8,shape='ELLIPSE'); area((0,4.6,4.6),4,420,(.86,1,.97),target=(0,0,.6),size_y=1.4)
    c=bpy.data.cameras.new('c'); c.sensor_fit='HORIZONTAL'; c.sensor_width=36; cam=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(cam); s.camera=cam
    return o,ab,cr,cam
def pose(P,i):
    o,ab,cr,cam=P; t=i/(N-1); a=ease(.10,.44,t); b=ease(.42,.66,t); d=ease(.64,.88,t); z=ease(.30,.95,t)
    # the screw turns by its own pitch: down 2.6, about three turns
    o.location=(0,.02,2.36*(1-a)-.10); o.rotation_euler=(0,0,math.radians(-1080*(1-a)+20))
    ab.location=(0,.02,2.62*(1-b)-.10+(1-a)*.05); ab.rotation_euler=(0,0,math.radians(120*(1-b)))
    cr.location=(0,.04,GUM-.09+3.40*(1-d)); cr.rotation_euler=(math.radians(-5*(1-d)),0,math.radians(8+70*(1-d)))
    az=math.radians(-24+38*t); el=math.radians(15-4*t); D=17.; at=Vector((0,0,1.30*(1-z)-.36*z)); w=6.0*(1-z)+4.72*z
    cam.location=at+Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))*D; cam.rotation_euler=(at-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.lens=36*D/w
if __name__=='__main__':
    px,spp=int(sys.argv[1]),int(sys.argv[2]); out=sys.argv[4] if len(sys.argv)>4 else 'assembly'; os.makedirs(R+out,exist_ok=True); P=build(px,spp)
    for i in eval(sys.argv[3]):
        if not os.path.exists(R+f'{out}/{i:03d}.png'): pose(P,i); render(f'{out}/{i:03d}.png')
