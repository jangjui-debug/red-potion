# rig_borrow.py : Mixamo 자동 리깅이 안 되는 모델(해골처럼 가늘고 조각난 것)에
#                 다른 캐릭터의 Mixamo 뼈대를 빌려 맞춰 붙인다.
# 사용: Blender -b -P rig_borrow.py -- <빌릴 idle_skin.fbx> <대상 _for_mixamo.fbx> <저장 idle_skin.fbx>
# 환경변수(대상 모델 키에 대한 비율): HIP(0.50 골반 높이) SHO(0.79 어깨 높이) SHOX(0.10 어깨 관절 좌우)
#          TIPX(0.405 손끝 좌우) DROOP(0.35 팔이 처진 기울기) FINGERS(0 = 손가락 정점은 손 뼈에)
# 방식: 뼈대 관절을 대상 모델의 골반·어깨·손끝 위치에 맞게 구간별로 옮기고,
#       정점마다 가장 가까운 뼈 하나에 통째로 붙인다(뼈 조각이 휘지 않음).
import bpy, sys, os, mathutils
import numpy as np
a = sys.argv[sys.argv.index('--') + 1:]
E = lambda k, d: float(os.environ.get(k, d))
HIP, SHO, SHOX, TIPX, DROOP = E('HIP', '0.50'), E('SHO', '0.79'), E('SHOX', '0.10'), E('TIPX', '0.405'), E('DROOP', '0.35')
bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(p):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=p, use_anim=True)
    return [o for o in bpy.data.objects if o not in before]
don = imp(a[0])
rig = next(o for o in don if o.type == 'ARMATURE')
dmesh = [o for o in don if o.type == 'MESH']
bpy.context.scene.frame_set(0)
def wverts(objs):
    return np.array([o.matrix_world @ v.co for o in objs for v in o.data.vertices])
# 빌려온 쪽 기준점(쉬는 자세 기준이어야 하므로 뼈 위치만 쓴다)
MW = rig.matrix_world.copy(); MWI = MW.inverted()
B = {b.name.split(':')[-1]: b for b in rig.data.bones}
wp = lambda v: MW @ v
hipD = wp(B['Hips'].head_local); shoD = wp(B['LeftArm'].head_local)
topD = wp(B['HeadTop_End'].head_local) if 'HeadTop_End' in B else wp(B['Head'].tail_local)
tips = [wp(b.tail_local) for n, b in B.items() if n.startswith('LeftHand')]
tipD = max(abs(t.x) for t in tips)
footD = min(wp(B[n].head_local).z for n in ('LeftToeBase', 'RightToeBase') if n in B)
cxD = hipD.x
print('DONOR hipZ %.3f shoZ %.3f topZ %.3f shoX %.3f tipX %.3f footZ %.3f' % (hipD.z, shoD.z, topD.z, abs(shoD.x - cxD), tipD, footD))
for o in dmesh: bpy.data.objects.remove(o, do_unlink=True)
# 대상 메시
tg = imp(a[1])
tm = [o for o in tg if o.type == 'MESH']
for o in tg:
    if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in tm: o.select_set(True)
bpy.context.view_layer.objects.active = tm[0]
if len(tm) > 1: bpy.ops.object.join()
mesh = tm[0]
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
V = wverts([mesh])
z0, z1 = V[:, 2].min(), V[:, 2].max(); H = z1 - z0
cx = (V[:, 0].min() + V[:, 0].max()) / 2; cy = np.median(V[:, 1])
print('TARGET H %.3f z0 %.3f cx %.3f cy %.3f spanX %.3f' % (H, z0, cx, cy, V[:, 0].max() - V[:, 0].min()))
hipT, shoT, topT = z0 + HIP * H, z0 + SHO * H, z1
shoXT, tipXT = SHOX * H, TIPX * H
shoXD = abs(shoD.x - cxD)
def seg(v, xs, ys):
    for i in range(len(xs) - 1):
        if v <= xs[i + 1] or i == len(xs) - 2:
            t = (v - xs[i]) / (xs[i + 1] - xs[i]); return ys[i] + t * (ys[i + 1] - ys[i])
ky = (topT - z0) / (topD.z - footD)
def fit(p):
    dx = p.x - cxD; s = 1 if dx >= 0 else -1; ax = abs(dx)
    z = seg(p.z, [footD, hipD.z, shoD.z, topD.z], [z0, hipT, shoT, topT])
    if ax <= shoXD: x = ax * shoXT / shoXD
    else:
        x = seg(ax, [shoXD, tipD], [shoXT, tipXT]); z -= DROOP * (x - shoXT)
    return mathutils.Vector((cx + s * x, cy + (p.y - hipD.y) * ky, z))
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for eb in rig.data.edit_bones: eb.use_connect = False
new = {eb.name: (MWI @ fit(MW @ eb.head), MWI @ fit(MW @ eb.tail), eb.roll) for eb in rig.data.edit_bones}
for eb in rig.data.edit_bones:
    h, t, r = new[eb.name]; eb.head = h; eb.tail = t; eb.roll = r
bpy.ops.object.mode_set(mode='OBJECT')
# 붙이기: 정점마다 가장 가까운 뼈
V = wverts([mesh])
MW = rig.matrix_world.copy()
skipf = os.environ.get('FINGERS', '0') != '1'
bones = []
for b in rig.data.bones:
    n = b.name.split(':')[-1]
    if n.endswith('_End') or n == 'HeadTop_End': continue
    if skipf and ('Hand' in n and n not in ('LeftHand', 'RightHand')): continue
    if 'Toe' in n: continue
    h = np.array(MW @ b.head_local); t = np.array(MW @ b.tail_local)
    if n in ('LeftHand', 'RightHand'): t = h + (t - h) * 3.0     # 손 뼈는 손끝까지 늘려 잰다
    if n == 'Head': t = np.array([h[0], h[1], z1])
    if n in ('LeftFoot', 'RightFoot'): t = np.array([t[0], t[1] - 0.25 * H * 0.3, z0])
    bones.append((b.name, h, t))
best = np.full(len(V), 1e9); who = np.zeros(len(V), int)
for i, (n, h, t) in enumerate(bones):
    d = t - h; L = max(float(d @ d), 1e-9)
    u = np.clip(((V - h) @ d) / L, 0, 1)
    dist = np.linalg.norm(V - (h + u[:, None] * d), axis=1)
    m = dist < best; best[m] = dist[m]; who[m] = i
mesh.vertex_groups.clear()
for i, (n, h, t) in enumerate(bones):
    ids = np.nonzero(who == i)[0].tolist()
    g = mesh.vertex_groups.new(name=n)
    if ids: g.add(ids, 1.0, 'REPLACE')
    print('BIND %-28s %d' % (n.split(':')[-1], len(ids)))
if os.environ.get('AUTO') == '1':
    # AUTO=1: 가장 가까운 뼈 대신 블렌더 자동 가중치(통통한 몸에 시도). 실패하면 가중치가 비어 있다.
    mesh.vertex_groups.clear()
    bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True)
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.0005); bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    nz = sum(1 for v in mesh.data.vertices if v.groups)
    print('AUTOW verts with weights %d / %d' % (nz, len(mesh.data.vertices)))
else:
    mesh.parent = rig; mesh.matrix_parent_inverse = rig.matrix_world.inverted()
    md = mesh.modifiers.new('Armature', 'ARMATURE'); md.object = rig
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.fbx(filepath=a[2], use_selection=True, add_leaf_bones=False, bake_anim=True, bake_anim_use_all_actions=False, bake_anim_use_nla_strips=False, path_mode='COPY', embed_textures=True)
print('RIGSAVED', a[2])
