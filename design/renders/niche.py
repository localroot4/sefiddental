# The niche (taqcheh) rig: one camera, one arch; every image of the site comes from here.
import sys
from lib import *
W,H,RAD,DEP=5.2,6.5,1.56,2.6        # hole 4:5
MINT=(.36,1.,.86)
def frame(margin=0.,sill=0.,px=800):
    # the image rectangle at the wall plane = the hole plus margins, exactly
    s=bpy.context.scene; w=W+2*margin; h=H+sill; D=15.
    s.render.resolution_x=px; s.render.resolution_y=round(px*h/w)
    c=bpy.data.cameras.new('c'); c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*D/w
    o=bpy.data.objects.new('c',c); ey=.55; o.location=(0,-D,ey); o.rotation_euler=(math.radians(90),0,0)
    # shift keeps verticals vertical while the eye sits a little above the middle
    zc=(H/2-(H/2+sill))/2; c.shift_y=(zc-ey)/w; bpy.context.collection.objects.link(o); s.camera=o
def cut(m,h,above,soft=.0,glow=None):
    # hide the part of a material above (or below) object height h; a hot rim at the cut
    nt=m.node_tree; L=nt.links.new; out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket
    tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'],sx.inputs[0])
    gt=nt.nodes.new('ShaderNodeMath'); gt.operation='GREATER_THAN'; gt.inputs[1].default_value=h; L(sx.outputs[2],gt.inputs[0])
    tr=nt.nodes.new('ShaderNodeBsdfTransparent'); mx=nt.nodes.new('ShaderNodeMixShader'); L(gt.outputs[0],mx.inputs[0])
    if above: L(src,mx.inputs[1]); L(tr.outputs[0],mx.inputs[2])
    else: L(tr.outputs[0],mx.inputs[1]); L(src,mx.inputs[2])
    L(mx.outputs[0],out.inputs[0])
def niche(light=1.,spp=40,px=800,margin=0.,sill=0.,plinth=True,look=.15,shelf=False):
    s=reset((10,10),spp); s.render.film_transparent=True; s.view_settings.exposure=look; s.view_settings.look='AgX - Medium High Contrast'
    bg=s.world.node_tree.nodes['Background']; bg.inputs[0].default_value=(.80,.92,.92,1); bg.inputs[1].default_value=.34*light+.03
    hole=shape(-W/2,W/2,-H/2,H/2,(RAD,RAD,0,0)); outer=[(-14,-12),(14,-12),(14,10),(-14,10)]
    wall=mat('wall',(.9,.9,.9),.9); w=curve('wall',[outer,hole],wall,extrude=.05); w.is_holdout=True; w.location[1]=-.05
    green=mat('green',srgb('#0A5A54'),.62)
    curve('sides',[hole],green,extrude=DEP/2,fill='NONE',y=DEP/2); curve('back',[outer],green,y=DEP)
    slab('floor',-W,W,0,DEP+.2,-H/2-.6,-H/2,(0,0,0,0),green,.002)
    if plinth:
        slab('plinth',-1.42,1.42,.22,2.36,-H/2-.3,-H/2+.72,(1.07,)*4,oak('Z'),.045,seg=60)
    ext=margin*.86 if margin else .3   # without a margin the sill runs past the frame: no gap at the sides
    if sill: slab('sill',-W/2-ext,W/2+ext,-.30,DEP,-H/2-sill*.92,-H/2+.001,(.12,.12,0,0),oak('X'),.035)
    # cove light in the ceiling, key from the room, a cool fill, a warm kicker
    area((0,1.0,H/2-.10),3.4,150*light,(1,.86,.68),target=(0,1.1,-3),size_y=1.5)
    area((4.4,-6.5,4.4),3.2,520*light,(1,.975,.94),target=(0,1.1,0)); area((-5.2,-5.2,1.6),2.2,170*light,(.78,.97,1),target=(0,1.1,0),size_y=4)
    return s
def tooth(z=None,k=1.58,rot=24,tilt=(-13,8),y=1.28,m=None,name='molar'):
    t=molar(name); t.data.materials.append(m or enamel()); t.scale=(k,)*3; t.rotation_euler=(math.radians(tilt[0]),math.radians(tilt[1]),math.radians(rot)); t.location=(0,y,z if z is not None else -H/2+.72+1.44*k+.12); return t
def render(name): bpy.context.scene.render.filepath=R+name; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    px=int(sys.argv[1]); niche(px=px,margin=.34,sill=.42,spp=36 if px<900 else 128); frame(.34,.42,px); tooth(); render('n-hero.png')
