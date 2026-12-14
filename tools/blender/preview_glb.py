# 사용: Blender -b -P preview_glb.py -- <in.glb> <out_dir>
# GLB(정점 색)를 불러와 앞·3/4·옆·뒤 4장 미리보기를 그린다.
import bpy, sys, math, os
argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
# 정점 색을 쓰는 재질
for o in objs:
    me = o.data
    if not me.color_attributes: continue   # 텍스처 재질은 그대로
    mat = bpy.data.materials.new('vc'); mat.use_nodes = True
    nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF')
    if me.color_attributes:
        ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = me.color_attributes[0].name
        nt.links.new(ca.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.7
    me.materials.clear(); me.materials.append(mat)
# 크기·중심
import mathutils
mn = mathutils.Vector((1e9,)*3); mx = mathutils.Vector((-1e9,)*3)
for o in objs:
    for v in o.bound_box:
        w = o.matrix_world @ mathutils.Vector(v)
        mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
c = (mn + mx) / 2; size = max(mx - mn)
print('BBOX', tuple(round(x,3) for x in mn), tuple(round(x,3) for x in mx))
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
sc.render.resolution_x = sc.render.resolution_y = 768
sc.render.film_transparent = True
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[1].default_value = 1.2
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = size * 1.15
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
# glTF는 Y-up → Blender Z-up 로 들어옴. 앞(-Y)에서 본다.
up = 2
for name, ang in [('front', 0), ('q34', 45), ('side', 90), ('back', 180)]:
    a = math.radians(ang); d = size * 2
    cam.location = (c.x + d * math.sin(a), c.y - d * math.cos(a), c.z + d * 0.25)
    direction = c - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(out, name + '.png')
    bpy.ops.render.render(write_still=True)
print('DONE')
