import bpy, math
from mathutils import Vector
from pathlib import Path
BASE=Path('/Users/lauanefariascarneiro/workspace/Celo/next-creative-starter')
scene=bpy.data.scenes.new('Oddcelo — Creation Hands')
bpy.context.window.scene=scene
mat=bpy.data.materials.new('Warm ivory • sculpted limestone');mat.use_nodes=True
nodes=mat.node_tree.nodes
bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
bsdf.inputs['Base Color'].default_value=(.64,.43,.25,1)
bsdf.inputs['Roughness'].default_value=.48
bsdf.inputs['Subsurface Weight'].default_value=.07
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=95
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12;bump.inputs['Distance'].default_value=.025
mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);mat.node_tree.links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])

def ellipsoid(name,loc,scale):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=loc)
    o=bpy.context.object;o.name=name;o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return o

def tube(name, points, radii, flatten=1):
    # Catmull-Rom centerline with softly tapered elliptical cross-sections.
    ps=[Vector(p) for p in points]; centers=[];rs=[]
    for k in range(len(ps)-1):
        a=ps[max(0,k-1)];b=ps[k];c=ps[k+1];d=ps[min(len(ps)-1,k+2)]
        for j in range(9):
            t=j/9
            centers.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
            rs.append(radii[k]*(1-t)+radii[k+1]*t)
    centers.append(ps[-1]);rs.append(radii[-1]);vs=[];fs=[];n=20
    for k,p in enumerate(centers):
        tangent=(centers[min(k+1,len(centers)-1)]-centers[max(k-1,0)]).normalized()
        side=tangent.cross(Vector((0,0,1))).normalized();up=side.cross(tangent).normalized()
        for j in range(n):
            angle=2*math.pi*j/n;v=p+rs[k]*(side*math.cos(angle)+up*math.sin(angle)*flatten);vs.append(v)
    for k in range(len(centers)-1):
        for j in range(n):fs.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
    fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple((len(centers)-1)*n+j for j in range(n)))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o)
    end=ellipsoid(name+' tip',points[-1],(radii[-1],)*3)
    return [o,end]

def hand(name,mirror=False):
    def P(x,y,z=0): return (-x,y+.1,z) if mirror else (x,y,z)
    parts=[]
    parts+=tube(name+' forearm',[P(-7,-.65),P(-5.1,-.4),P(-3.8,.22),P(-3.05,.48)],[.73,.65,.44,.37],.8)
    parts.append(ellipsoid(name+' palm',P(-2.65,.48),(.83,.48,.29)))
    if not mirror:
        fingers=[
          ([(-2.22,.77,.02),(-1.55,.52,.01),(-.84,.02,-.04),(-.45,-.36,-.08)],[.19,.17,.135,.105]),
          ([(-2.03,.48,-.02),(-1.35,.17,-.04),(-1.16,-.5,-.08),(-1.05,-.74,-.03)],[.19,.17,.13,.105]),
          ([(-2.05,.19,-.07),(-1.65,-.08,-.11),(-1.58,-.66,-.13),(-1.48,-.8,-.06)],[.175,.15,.12,.095]),
          ([(-2.32,-.02,-.08),(-2.02,-.29,-.13),(-1.95,-.65,-.11),(-1.87,-.68,-.02)],[.145,.13,.1,.08]),
          ([(-3.02,.22,.16),(-2.57,-.12,.22),(-2.2,-.43,.19),(-2.03,-.53,.1)],[.24,.21,.17,.13])]
    else:
        fingers=[
          ([(-2.18,.72,.06),(-1.58,.49,.06),(-.93,.03,.02),(-.15,-.31,.02)],[.20,.17,.135,.10]),
          ([(-2.02,.35,0),(-1.55,.02,-.04),(-1.64,-.64,-.1),(-1.71,-.88,-.04)],[.20,.17,.13,.105]),
          ([(-2.2,.08,-.07),(-1.99,-.26,-.13),(-2.04,-.82,-.14),(-2.12,-.99,-.04)],[.18,.15,.12,.10]),
          ([(-2.55,.02,-.12),(-2.47,-.35,-.2),(-2.57,-.75,-.17),(-2.62,-.82,-.06)],[.15,.13,.1,.085]),
          ([(-3,.22,.17),(-2.49,-.15,.28),(-1.9,-.37,.25),(-1.58,-.49,.15)],[.24,.21,.16,.12])]
    for i,(pts,rad) in enumerate(fingers):parts+=tube(name+' digit '+str(i+1),[P(*p) for p in pts],rad,.88)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();o=bpy.context.object;o.name=name
    rem=o.modifiers.new('Unified sculpt','REMESH');rem.mode='VOXEL';rem.voxel_size=.035
    bpy.ops.object.modifier_apply(modifier=rem.name)
    smooth=o.modifiers.new('Sculpt polish','SMOOTH');smooth.factor=1.2;smooth.iterations=7
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    sub=o.modifiers.new('Surface finish','SUBSURF');sub.levels=1;sub.render_levels=1
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(mat)
    return o
left=hand('Adam — relaxed left hand');right=hand('Creation — reaching right hand',True)
bpy.ops.object.camera_add(location=(0,0,18));cam=bpy.context.object;cam.name='Footer orthographic camera';cam.data.type='ORTHO';cam.data.ortho_scale=13;scene.camera=cam

def light(name,loc,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
light('Large softbox',(-3,4,7),1100,7,(1,.87,.7))
light('Cool fill',(4,-1,5),650,6,(.68,.79,1))
light('Rim',(1,4,-1),900,4,(1,.55,.25))
scene.world=bpy.data.worlds.new('Soft studio');scene.world.use_nodes=True
next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.15,.18,.24,1)
try:scene.render.engine='CYCLES'
except TypeError as e:print(e)
scene.cycles.samples=32;scene.cycles.use_denoising=True
scene.render.film_transparent=True;scene.render.resolution_x=1600;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=str(BASE/'public/images/footer/hands-preview.png')
bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'assets/blender/creation-hands.blend'))
print('Created sculpted hands in a separate scene. Original scene preserved.')
