# 사용: Blender -b -P prep_mixamo.py -- <in.glb> <out.fbx> [면수=30000]
# TRELLIS GLB → Mixamo용 FBX: 작은 떨어진 조각 지우기, 면 줄이기, 발바닥을 바닥(0)에, 키 1.8m, 정면 -Y.
# 정점 색은 FBX에 같이 넣고, 나중에 리깅된 몸에 다시 옮길 수 있게 .blend도 남긴다.
import bpy, bmesh, sys, os, mathutils
argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
faces = int(argv[2]) if len(argv) > 2 else 30000
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
if len(objs) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# 텍스처 조각마다 끊어진 정점 이어 붙이기(Mixamo 자동 뼈대가 한 덩어리로 보게)
bm0 = bmesh.new(); bm0.from_mesh(ob.data); bmesh.ops.remove_doubles(bm0, verts=bm0.verts, dist=0.0008); bm0.to_mesh(ob.data); bm0.free()
# 떨어진 작은 조각 제거(가장 큰 덩어리의 0.5% 미만)
bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
seen = set(); groups = []
for v in bm.verts:
    if v.index in seen: continue
    stack = [v]; g = []; seen.add(v.index)
    while stack:
        x = stack.pop(); g.append(x)
        for e in x.link_edges:
            y = e.other_vert(x)
            if y.index not in seen: seen.add(y.index); stack.append(y)
    groups.append(g)
big = max(len(g) for g in groups)
kill = [v for g in groups if len(g) < big * 0.005 for v in g]
bmesh.ops.delete(bm, geom=kill, context='VERTS')
bm.to_mesh(ob.data); bm.free()
print('PIECES', len(groups), 'REMOVED_VERTS', len(kill))
# 면 줄이기
nf = len(ob.data.polygons)
if nf > faces:
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = faces / nf
    bpy.ops.object.modifier_apply(modifier='dec')
print('FACES', nf, '->', len(ob.data.polygons))
# 크기·위치: 키 1.8, 발바닥 z=0, 가운데 x=y=0
ws = [v.co for v in ob.data.vertices]
mn = mathutils.Vector([min(w[i] for w in ws) for i in range(3)]); mx = mathutils.Vector([max(w[i] for w in ws) for i in range(3)])
s = 1.8 / (mx.z - mn.z)
for v in ob.data.vertices:
    v.co = mathutils.Vector(((v.co.x - (mn.x + mx.x) / 2) * s, (v.co.y - (mn.y + mx.y) / 2) * s, (v.co.z - mn.z) * s))
ob.name = 'knight'
bpy.ops.object.shade_smooth()
os.makedirs(os.path.dirname(out), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.splitext(out)[0] + '.blend')
bpy.ops.export_scene.fbx(filepath=out, use_selection=False, axis_forward='-Z', axis_up='Y', apply_unit_scale=True, colors_type='SRGB', path_mode='COPY', embed_textures=True)
print('SAVED', out)
