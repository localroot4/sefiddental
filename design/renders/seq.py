import os,sys
from niche import *
ZT,ZB=1.0,-1.45; N=64
def ss(a,b,t): t=min(max((t-a)/(b-a),0),1); return t*t*(3-2*t)
def lowpoly():
    # an even triangle mesh for the design stage
    o=molar('low'); o.modifiers.clear(); bpy.context.view_layer.objects.active=o; o.select_set(True)
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.05; bpy.ops.object.modifier_apply(modifier='r')
    m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,1500/len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    m=o.modifiers.new('w','WIREFRAME'); m.thickness=.011; m.use_even_offset=False; return o
def emission(name,color,p):
    m=emit(color,p); m.name=name; return m
def shot(i,px,spp,out):
    t=i/(N-1); rot=24+200*t
    scan=1-ss(-.09,.21,t); wire=ss(.27,.47,t); solid=ss(.52,.74,t); fin=ss(.76,.92,t); 
    lig=.34+.66*fin
    niche(light=lig,spp=spp,px=px,look=.15,sill=.42); frame(0,0,px)
    k=1.58; z=TOP+1.50*k+.12; q=dict(rot=rot,k=k,mount=False); pin(0,1.28,TOP,z-.1*k)
    hz=lambda f: ZB-.02+(ZT-ZB+.04)*f
    if t<.50:   # the scan: points from the top down, then gone where the mesh has grown
        d=np.load(R+'molar.npz'); v=d['v']; rs=np.random.RandomState(4); idx=[]; 
        c=rs.permutation(len(v))[:60000]; g=.036; seen=set()
        for j in c:
            a=tuple((v[j]/g).astype(int))
            if a not in seen: seen.add(a); idx.append(j)
        P=v[idx]; lo=hz(scan); hi=hz(wire); P=P[(P[:,2]>lo)&(P[:,2]>hi)]
        if len(P):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.0085); ball=bpy.context.object; ball.data.materials.append(emission('pt',MINT,3.4)); 
            me=bpy.data.meshes.new('p'); me.from_pydata(P.tolist(),[],[]); po=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(po); ball.parent=po; po.instance_type='VERTS'
            po.scale=(k,)*3; po.rotation_euler=(math.radians(-11),math.radians(5),math.radians(rot)); po.location=(0,1.28,z)
    def ring(h,p,col=MINT):
        # a thin light line where the plane meets the tooth
        r=molar('ring'); m=emission('ring',col,p); r.data.materials.append(m); cut(m,h-.012,False); 
        nt=m.node_tree; cut(m,h+.012,True); r.scale=(k*1.004,)*3; r.rotation_euler=(math.radians(-11),math.radians(5),math.radians(rot)); r.location=(0,1.28,z); r.visible_shadow=False
    if t<.21: ring(hz(scan),9)
    if t>.27 and solid<1:
        w=lowpoly(); m=emission('w',MINT,1.5); w.data.materials.append(m); 
        if wire<1: cut(m,hz(wire),True)
        w.scale=(k*1.002,)*3; w.rotation_euler=(math.radians(-11),math.radians(5),math.radians(rot)); w.location=(0,1.28,z); w.visible_shadow=False
        if solid>0:cut(m,hz(solid),False)
    if solid>0:
        e=enamel(); 
        if solid<1: cut(e,hz(solid),True); ring(hz(solid),10,(1,.80,.52))
        b=e.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value=.6*fin; b.inputs['Roughness'].default_value=.42-.25*fin
        tooth(m=e,**q)
    render(out)
if __name__=='__main__':
    px,spp=int(sys.argv[1]),int(sys.argv[2]); ids=eval(sys.argv[3]); d=sys.argv[4]
    os.makedirs(R+d,exist_ok=True)
    for i in ids:
        if not os.path.exists(R+f'{d}/{i:03d}.png'): shot(i,px,spp,f'{d}/{i:03d}.png')
