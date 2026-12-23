"""Shared Blender helpers of the niche renders: scene, materials, lights and simple solids."""
import math
import os

import bpy
import numpy as np
from mathutils import Vector

# Every script writes here; the folder is ignored by git.
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', '')
os.makedirs(R, exist_ok=True)

def reset(res=(800,1000),spp=64):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
    s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=8
    s.render.film_transparent=True; s.render.resolution_x,s.render.resolution_y=res; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=.35
    s.render.use_persistent_data=True
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.80,.80,1); w.node_tree.nodes['Background'].inputs[1].default_value=.22
    return s

def molar(name='molar'):
    d=np.load(R+'molar.npz'); me=bpy.data.meshes.new(name); me.from_pydata(d['v'].tolist(),[],d['f'].tolist()); me.update()
    me.shade_smooth()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); m=o.modifiers.new('s','SMOOTH'); m.iterations=4; m.factor=.5
    return o

def enamel(root=True,shade=(.90,.875,.82)):
    m=bpy.data.materials.new('enamel'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value=.22; b.inputs['IOR'].default_value=1.55; b.inputs['Subsurface Weight'].default_value=.55; b.inputs['Subsurface Radius'].default_value=(.55,.42,.30); b.inputs['Subsurface Scale'].default_value=.12
    b.inputs['Coat Weight'].default_value=.6; b.inputs['Coat Roughness'].default_value=.05
    tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'],sx.inputs[0])
    r=nt.nodes.new('ShaderNodeValToRGB'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1.5; mr.inputs[2].default_value=1.0; nt.links.new(sx.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],r.inputs[0])
    e=r.color_ramp.elements; e[0].position=.0; e[0].color=(.80,.66,.47,1); e[1].position=1.; e[1].color=(.93,.93,.92,1)
    for p,c in ((.55,(.84,.73,.56,1)),(.625,(.90,.86,.77,1)),(.78,(*shade,1))):
        x=e.new(p); x.color=c
    nt.links.new(r.outputs[0],b.inputs['Base Color'])
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=9; n.inputs['Detail'].default_value=3; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.05; bu.inputs['Distance'].default_value=.05; nt.links.new(tc.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
    return m

def area(loc,size,power,color=(1,1,1),target=(0,0,-.2),shape='RECTANGLE',size_y=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=color; l.shape=shape; l.size=size; l.size_y=size_y or size
    o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); return o

def mat(name,color,rough=.5,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a].default_value=v
    return m

def brass(): return mat('brass',(.78,.56,.30),.26,Metallic=1.)

def pin(x,y,z0,z1,r=.034):
    # the museum mount: a slim brass rod on a small foot; nothing in the set floats
    b=brass()
    for rad,a,c in ((r,z0,z1),(.15,z0,z0+.035)):
        bpy.ops.mesh.primitive_cylinder_add(radius=rad,depth=c-a,vertices=64,location=(x,y,(a+c)/2)); o=bpy.context.object; o.data.materials.append(b); o.data.shade_smooth()
        m=o.modifiers.new('b','BEVEL'); m.width=min(.012,rad*.3); m.segments=3; m.limit_method='ANGLE'

def srgb(h): 
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)

def oak(axis='Z',tone=('#C99A62','#E2BC88','#EBCB9C')):
    m=bpy.data.materials.new('oak'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; L=nt.links.new
    tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); L(tc.outputs['Object'],mp.inputs[0])
    s={'X':(.55,9,9),'Z':(9,9,.55)}[axis]; mp.inputs['Scale'].default_value=s
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.7; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.62; n.inputs['Distortion'].default_value=.6; L(mp.outputs[0],n.inputs['Vector'])
    n2=nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=11; n2.inputs['Detail'].default_value=4; L(mp.outputs[0],n2.inputs['Vector'])
    r=nt.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.30; e[0].color=(*srgb(tone[0]),1); e[1].position=.72; e[1].color=(*srgb(tone[2]),1); x=e.new(.5); x.color=(*srgb(tone[1]),1)
    mx=nt.nodes.new('ShaderNodeMath'); mx.operation='MULTIPLY_ADD'; mx.inputs[1].default_value=.22; L(n2.outputs[0],mx.inputs[0]); L(n.outputs[0],mx.inputs[2]); su=nt.nodes.new('ShaderNodeMath'); su.operation='SUBTRACT'; su.inputs[1].default_value=.11; L(mx.outputs[0],su.inputs[0]); L(su.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.42; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.12; bu.inputs['Distance'].default_value=.02; L(n2.outputs[0],bu.inputs['Height']); L(bu.outputs[0],b.inputs['Normal']); return m

def slab(name,x0,x1,y0,y1,z0,z1,r,mat_,bev=.03,seg=40):
    # a plan with rounded corners (r: radius of the right-front / right-back / left ... corners), extruded

    pts=[]
    for (cx,cy,a0,rad) in ((x1,y0,-90,r[0]),(x1,y1,0,r[1]),(x0,y1,90,r[2]),(x0,y0,180,r[3])):
        ox=cx-rad if cx==x1 else cx+rad; oy=cy+rad if cy==y0 else cy-rad
        for i in range(seg+1):
            a=math.radians(a0+90*i/seg); pts.append((ox+rad*math.cos(a),oy+rad*math.sin(a)))
            if rad==0: break
    n=len(pts); v=[(x,y,z0) for x,y in pts]+[(x,y,z1) for x,y in pts]
    f=[list(range(n))[::-1],list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.data.materials.append(mat_)
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=5; b.limit_method='ANGLE'; b.angle_limit=math.radians(50)
    me.shade_smooth(); bpy.context.view_layer.objects.active=o; o.select_set(True)
    w=o.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=False
    return o

def shape(x0,x1,z0,z1,r,seg=48,inset=0):
    # rounded rectangle in XZ. r = (tr, tl, bl, br)
    x0+=inset;x1-=inset;z0+=inset;z1-=inset; P=[]
    for cx,cz,a0,rad in ((x1,z1,0,r[0]),(x0,z1,90,r[1]),(x0,z0,180,r[2]),(x1,z0,270,r[3])):
        rad=max(rad-inset,0); ox=cx-rad if cx==x1 else cx+rad; oz=cz-rad if cz==z1 else cz+rad
        for i in range(seg+1):
            a=math.radians(a0+90*i/seg); P.append((ox+rad*math.cos(a),oz+rad*math.sin(a)))
            if rad==0: break
    return P

def curve(name,polys,mat_,extrude=0,bevel=0,fill='BOTH',y=0):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='2D' if fill else '3D'
    if fill: c.fill_mode=fill
    c.extrude=extrude; c.bevel_depth=bevel; c.bevel_resolution=6
    for P in polys:
        s=c.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u=True
        for i,(x,z) in enumerate(P): s.points[i].co=(x,z,0,1)
    o=bpy.data.objects.new(name,c); o.rotation_euler=(math.radians(90),0,0); o.location=(0,y,0); bpy.context.collection.objects.link(o); c.materials.append(mat_); return o

def emit(color,power):
    m=bpy.data.materials.new('led'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*color,1); e.inputs[1].default_value=power; o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0]); return m
