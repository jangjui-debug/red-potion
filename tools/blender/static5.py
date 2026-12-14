# 사용: Blender -b -P static5.py -- <model.fbx|glb> <out_dir> [ortho=2.35] [pitch=36]
# 연구노트 25 세팅으로 정지 모델 5방향(S,SW,W,NW,N) 256px 렌더. 툰 3단·그림자 끔·뒷면 법선 반전·방사 법선.
import bpy, sys, math, os, mathutils
a = sys.argv[sys.argv.index('--') + 1:]
src, out = a[0], a[1]
ortho = float(a[2]) if len(a) > 2 else 2.35
pitch = float(a[3]) if len(a) > 3 else 36
os.makedirs(out, exist_ok=True)
BR = float(os.environ.get('BR', '1.5'))   # 정점 색이 어두워서 밝기 배율
bpy.ops.wm.read_factory_settings(use_empty=True)
if src.lower().endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=src)
else: bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
sc = bpy.context.scene
# 재질: 정점색 × 툰(3단) → 방출
def src_image(me):
    for mt in me.materials:
        if mt and mt.use_nodes:
            for nd in mt.node_tree.nodes:
                if nd.type == 'TEX_IMAGE' and nd.image: return nd.image
    return None
def toon(me):
    m = bpy.data.materials.new('toon'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    outn = nt.nodes.new('ShaderNodeOutputMaterial')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    flip = nt.nodes.new('ShaderNodeMath'); flip.operation = 'MULTIPLY_ADD'
    flip.inputs[1].default_value = -2.0; flip.inputs[2].default_value = 1.0
    L(geo.outputs['Backfacing'], flip.inputs[0])
    nrm = nt.nodes.new('ShaderNodeVectorMath'); nrm.operation = 'SCALE'
    L(geo.outputs['Normal'], nrm.inputs[0]); L(flip.outputs[0], nrm.inputs['Scale'])
    dif = nt.nodes.new('ShaderNodeBsdfDiffuse'); dif.inputs['Color'].default_value = (1, 1, 1, 1)
    L(nrm.outputs[0], dif.inputs['Normal'])
    s2r = nt.nodes.new('ShaderNodeShaderToRGB'); L(dif.outputs[0], s2r.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.interpolation = 'CONSTANT'
    e = ramp.color_ramp.elements
    e[0].position = 0.0; e[0].color = (0.62*BR, 0.62*BR, 0.66*BR, 1)
    e[1].position = 0.35; e[1].color = (1.0*BR, 1.0*BR, 1.0*BR, 1)
    e3 = e.new(0.72); e3.color = (1.3*BR, 1.3*BR, 1.25*BR, 1)
    L(s2r.outputs['Color'], ramp.inputs['Fac'])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    img = src_image(me)
    if img:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; tx.interpolation = 'Closest'
        L(tx.outputs['Color'], mix.inputs['A'])
    elif me.color_attributes:
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = me.color_attributes[0].name
        L(vc.outputs['Color'], mix.inputs['A'])
    L(ramp.outputs['Color'], mix.inputs['B'])
    em = nt.nodes.new('ShaderNodeEmission'); L(mix.outputs['Result'], em.inputs['Color'])
    L(em.outputs[0], outn.inputs['Surface'])
    return m
emp = bpy.data.objects.new('nc', None); sc.collection.objects.link(emp)
mn = mathutils.Vector((1e9,)*3); mx = mathutils.Vector((-1e9,)*3)
for o in meshes:
    for v in o.bound_box:
        w = o.matrix_world @ mathutils.Vector(v); mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
ground = mn.z; emp.location = ((mn.x+mx.x)/2, (mn.y+mx.y)/2, ground + (mx.z-mn.z)*0.55)
for o in meshes:
    _t = toon(o.data); o.data.materials.clear(); o.data.materials.append(_t)
    md = o.modifiers.new('ne', 'NORMAL_EDIT'); md.mode = 'RADIAL'; md.target = emp; md.mix_factor = 0.65
sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.render.resolution_x = sc.render.resolution_y = 256
sc.render.film_transparent = True; sc.render.filter_size = 0.01
try: sc.eevee.taa_render_samples = 1
except Exception: pass
sc.view_settings.view_transform = 'Standard'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = ortho
cx, cy = (mn.x+mx.x)/2, (mn.y+mx.y)/2
# 화면에서 원점(발 중심)이 (32,56)/64 = (0.5, 0.875)에 오도록 카메라 이동
for name, az in [('S', 0), ('SW', 45), ('W', 90), ('NW', 135), ('N', 180)]:
    t = math.radians(az); p = math.radians(pitch); d = 10
    fwd = mathutils.Vector((-math.sin(t) * math.cos(p), math.cos(t) * math.cos(p), -math.sin(p)))  # 카메라가 보는 방향
    target = mathutils.Vector((cx, cy, ground))
    cam.rotation_euler = fwd.to_track_quat('-Z', 'Y').to_euler()
    up = cam.rotation_euler.to_matrix() @ mathutils.Vector((0, 1, 0))
    shift = up * (ortho * (0.875 - 0.5))   # 원점을 화면 아래쪽으로
    cam.location = target - fwd * d + shift
    sc.render.filepath = os.path.join(out, name + '.png')
    bpy.ops.render.render(write_still=True)
print('DONE')
