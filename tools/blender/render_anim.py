# 사용: Blender -b -P render_anim.py -- <skin.fbx> <motion.fbx|-> <out_dir> <장수|프레임,목록> [loop=1]
# 환경변수: TEX(바꿔 쓸 텍스처 PNG) FRONT(정면 방위 보정°) ORTHO(2.35) PITCH(36) BR(1.6) HEAD(1.0, SD는 1.35) LEG(1.0, SD는 0.88)
#          VCOL=<원본 .blend>  (Mixamo가 정점 색을 지웠으면 이 파일의 메시에서 색을 옮김)
#          GROUND=<숫자> (발바닥 높이 고정값; 없으면 첫 프레임 최저점)
# 같은 Mixamo 캐릭터에서 받은 동작은 뼈 이름이 같으므로 액션을 그대로 갈아 끼운다.
import bpy, sys, os, math, mathutils
a = sys.argv[sys.argv.index('--') + 1:]
skin, motion, out, fr = a[0], a[1], a[2], a[3]
loop = (a[4] if len(a) > 4 else '1') == '1'
E = os.environ.get
ORTHO = float(E('ORTHO', '2.35')); PITCH = float(E('PITCH', '36')); BR = float(E('BR', '1.6'))
HEAD = float(E('HEAD', '1.0')); LEG = float(E('LEG', '1.0')); FRONT = float(E('FRONT', '0'))
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def imp(p):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=p, use_anim=True)
    return [o for o in bpy.data.objects if o not in before]
body = imp(skin)
rig = next(o for o in body if o.type == 'ARMATURE')
meshes = [o for o in body if o.type == 'MESH']
if motion != '-':
    mo = imp(motion)
    src = next(o for o in mo if o.type == 'ARMATURE')
    act = src.animation_data.action
    rig.animation_data_create(); rig.animation_data.action = act
    if hasattr(rig.animation_data, 'action_slot') and src.animation_data.action_slot:
        try: rig.animation_data.action_slot = src.animation_data.action_slot
        except Exception: pass
    for o in mo: bpy.data.objects.remove(o, do_unlink=True)
act = rig.animation_data.action
f0, f1 = [int(round(x)) for x in act.frame_range]
# HEADFIX=1: 머리가 큰 캐릭터는 Mixamo가 볼·턱을 팔 뼈에 묶어 얼굴이 늘어난다 → 목 위·머리 폭 안의 정점은 머리 뼈에만 붙인다.
if E('HEADFIX', '1') == '1':
    _hb = next((b for b in rig.data.bones if b.name.endswith('Head')), None)
    _nb = next((b for b in rig.data.bones if b.name.endswith('Neck')), None)
    if _hb and _nb:
        _hw = rig.matrix_world @ _hb.head_local; _nw = rig.matrix_world @ _nb.head_local
        _up = max(range(3), key=lambda i: abs((rig.matrix_world @ _hb.tail_local)[i] - _nw[i]))   # 위쪽 축
        _side = [i for i in range(3) if i != _up]
        for m in meshes:
            W = [m.matrix_world @ v.co for v in m.data.vertices]
            top = max(w[_up] for w in W)
            cut = _hw[_up] + 0.45 * (top - _hw[_up])
            upper = [w for w in W if w[_up] > cut]
            if not upper: continue
            rad = max(math.hypot(w[_side[0]] - _hw[_side[0]], w[_side[1]] - _hw[_side[1]]) for w in upper) * float(E('HEADRAD', '1.04'))
            zmin = _nw[_up] + float(E('HEADCUT', '0.25')) * (_hw[_up] - _nw[_up])
            hg = m.vertex_groups.get(_hb.name) or m.vertex_groups.new(name=_hb.name)
            ids = [i for i, w in enumerate(W) if w[_up] > zmin and math.hypot(w[_side[0]] - _hw[_side[0]], w[_side[1]] - _hw[_side[1]]) < rad]
            for g in m.vertex_groups:
                if g.index != hg.index: g.remove(ids)
            hg.add(ids, 1.0, 'REPLACE')
            print('HEADFIX', m.name, len(ids), 'of', len(W))
# 정점 색 복구
vsrc = E('VCOL')
for m in meshes:
    if not m.data.color_attributes and vsrc:
        with bpy.data.libraries.load(vsrc) as (df, dt): dt.objects = [n for n in df.objects]
        ref = next(o for o in dt.objects if o and o.type == 'MESH')
        sc.collection.objects.link(ref); ref.hide_render = True
        # 크기·위치를 대략 맞추고 가장 가까운 면에서 색을 가져옴
        m.data.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        dtm = m.modifiers.new('vc', 'DATA_TRANSFER'); dtm.object = ref
        dtm.use_loop_data = True; dtm.data_types_loops = {'COLOR_CORNER'}; dtm.loop_mapping = 'POLYINTERP_NEAREST'
        dtm.layers_vcol_loop_select_src = 'ALL'; dtm.layers_vcol_loop_select_dst = 'NAME'
        dtm.use_object_transform = True
        bpy.context.view_layer.objects.active = m
        sc.frame_set(f0)
        bpy.ops.object.modifier_apply(modifier='vc')
# 정점 색 다듬기: 얼룩(검은 점) 줄이기 — 이웃 평균 N회, 아주 어두운 점은 이웃 색으로
def smooth_colors(me, it=int(E('VSMOOTH', '2'))):
    if not me.color_attributes or it <= 0: return
    import numpy as np
    ca = me.color_attributes[0]; nv = len(me.vertices)
    if ca.domain == 'CORNER':
        lv = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', lv)
        lc = np.zeros(len(me.loops) * 4); ca.data.foreach_get('color', lc); lc = lc.reshape(-1, 4)
        vc = np.zeros((nv, 4)); cnt = np.zeros(nv); np.add.at(vc, lv, lc); np.add.at(cnt, lv, 1); vc /= np.maximum(cnt, 1)[:, None]
    else:
        vc = np.zeros(nv * 4); ca.data.foreach_get('color', vc); vc = vc.reshape(-1, 4)
    ed = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2)
    for _ in range(it):
        acc = vc.copy(); c = np.ones(nv)
        np.add.at(acc, ed[:, 0], vc[ed[:, 1]]); np.add.at(acc, ed[:, 1], vc[ed[:, 0]])
        np.add.at(c, ed[:, 0], 1); np.add.at(c, ed[:, 1], 1)
        avg = acc / c[:, None]
        dark = vc[:, :3].sum(1) < 0.25
        vc = np.where(dark[:, None], avg, vc * 0.5 + avg * 0.5)
    if ca.domain == 'CORNER': ca.data.foreach_set('color', vc[lv].ravel())
    else: ca.data.foreach_set('color', vc.ravel())
for m in meshes: smooth_colors(m.data)
# SD 비율: 머리 키우기·다리 줄이기 (액션의 크기 키는 지움)
def strip_scale(names):
    try: curves = act.fcurves
    except AttributeError: curves = [c for l in act.layers for s in l.strips for b in s.channelbags for c in b.fcurves]
    for c in list(curves):
        if c.data_path.endswith('.scale') and any(f'"{n}"' in c.data_path for n in names):
            try: curves.remove(c)
            except Exception: pass
pb = {b.name.split(':')[-1]: b for b in rig.pose.bones}
tweak = {}
if HEAD != 1.0:
    for n in [x for x in E('HEADBONES', 'Neck').split(',') if x in pb]: tweak[n] = HEAD
if LEG != 1.0:
    for n in ('LeftUpLeg', 'RightUpLeg'):
        if n in pb: tweak[n] = LEG
if tweak: strip_scale([pb[n].name for n in tweak])
def apply_tweak():
    for n, s in tweak.items():
        pb[n].scale = (s, s, s); pb[n].keyframe_insert('scale', frame=sc.frame_current)
# 툰 재질 (static5와 같음)
def src_image(me):
    for mt in me.materials:
        if mt and mt.use_nodes:
            for nd in mt.node_tree.nodes:
                if nd.type == 'TEX_IMAGE' and nd.image: return nd.image
    return None
_TEXOV = None
def toon(me):
    m = bpy.data.materials.new('toon'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    o = nt.nodes.new('ShaderNodeOutputMaterial'); geo = nt.nodes.new('ShaderNodeNewGeometry')
    fl = nt.nodes.new('ShaderNodeMath'); fl.operation = 'MULTIPLY_ADD'; fl.inputs[1].default_value = -2; fl.inputs[2].default_value = 1
    L(geo.outputs['Backfacing'], fl.inputs[0])
    nv = nt.nodes.new('ShaderNodeVectorMath'); nv.operation = 'SCALE'; L(geo.outputs['Normal'], nv.inputs[0]); L(fl.outputs[0], nv.inputs['Scale'])
    d = nt.nodes.new('ShaderNodeBsdfDiffuse'); L(nv.outputs[0], d.inputs['Normal'])
    s2 = nt.nodes.new('ShaderNodeShaderToRGB'); L(d.outputs[0], s2.inputs[0])
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements
    e[0].position = 0; e[0].color = (0.62*BR, 0.62*BR, 0.66*BR, 1); e[1].position = 0.35; e[1].color = (BR, BR, BR, 1)
    e3 = e.new(0.72); e3.color = (1.3*BR, 1.3*BR, 1.25*BR, 1)
    L(s2.outputs['Color'], r.inputs['Fac'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
    img = src_image(me)
    if img:
        global _TEXOV
        if E('TEX') and _TEXOV is None: _TEXOV = bpy.data.images.load(E('TEX'))
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = _TEXOV or img; tx.interpolation = 'Closest'
        L(tx.outputs['Color'], mx.inputs['A'])
    elif me.color_attributes:
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = me.color_attributes[0].name; L(vc.outputs['Color'], mx.inputs['A'])
    L(r.outputs['Color'], mx.inputs['B'])
    em = nt.nodes.new('ShaderNodeEmission'); L(mx.outputs['Result'], em.inputs['Color']); L(em.outputs[0], o.inputs['Surface'])
    return m
chest = rig.pose.bones.get(next((b.name for b in rig.pose.bones if b.name.endswith('Spine2')), rig.pose.bones[0].name))
emp = bpy.data.objects.new('nc', None); sc.collection.objects.link(emp)
emp.parent = rig; emp.parent_type = 'BONE'; emp.parent_bone = chest.name
for m in meshes:
    _t = toon(m.data); m.data.materials.clear(); m.data.materials.append(_t)
    md = m.modifiers.new('ne', 'NORMAL_EDIT'); md.mode = 'RADIAL'; md.target = emp; md.mix_factor = 0.65
sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [x.identifier for x in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.render.resolution_x = sc.render.resolution_y = int(E('RES', '256'))
if E('LINE'):   # 윤곽선(Freestyle): 실루엣·겹치는 경계에 진한 선, 굵기 px
    sc.render.use_freestyle = True; sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 1.0
    _vl = bpy.context.view_layer; _vl.use_freestyle = True
    _fs = _vl.freestyle_settings
    _ls = _fs.linesets[0] if len(_fs.linesets) else _fs.linesets.new('outline')
    _ls.select_silhouette = True; _ls.select_border = True; _ls.select_crease = False
    for _k in ('select_external_contour', 'select_contour'):
        if hasattr(_ls, _k): setattr(_ls, _k, True)
    if _ls.linestyle is None: _ls.linestyle = bpy.data.linestyles.new('outline')
    _ls.linestyle.color = (0.10, 0.07, 0.09); _ls.linestyle.thickness = float(E('LINE'))
sc.render.film_transparent = True; sc.render.filter_size = 0.01; sc.view_settings.view_transform = 'Standard'
try: sc.eevee.taa_render_samples = 1
except Exception: pass
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = ORTHO
def lowest():
    dg = bpy.context.evaluated_depsgraph_get(); z = 1e9; xs = ys = 0; n = 0
    for m in meshes:
        ev = m.evaluated_get(dg); me = ev.to_mesh()
        for v in me.vertices:
            w = ev.matrix_world @ v.co; z = min(z, w.z)
        ev.to_mesh_clear()
    return z
sc.frame_set(f0); apply_tweak(); bpy.context.view_layer.update()
if E('GEAR', '1') == '1':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import gear
    gs = E('GEARSET', 'knight')
    if gs == 'knight' and (E('SW_ROT') or E('SW_LOC') or E('SH_LOC')):   # 예전 환경변수 호환
        v = lambda k, d: tuple(float(x) for x in E(k, d).split(','))
        gear.GEARSETS['knight'] = [('sword', 'RightHand', v('SW_LOC', '0,0.08,0.02'), v('SW_ROT', '-90,0,0'), 1.0), ('shield', 'LeftForeArm', v('SH_LOC', '0,0.15,0.08'), v('SH_ROT', '0,0,0'), 1.0)]
    gear.build(rig, gs, toon)
ground = float(E('GROUND')) if E('GROUND') else lowest()
print('GROUND', round(ground, 4), 'FRAMES', f0, f1)
def impact_frame():
    hb = next(b for b in rig.pose.bones if b.name.endswith('RightHand')); prev = None; best = (0, f0)
    for f in range(f0, f1 + 1):
        sc.frame_set(f); bpy.context.view_layer.update()
        hp = rig.matrix_world @ hb.head
        if prev is not None:
            sp = (hp - prev).length
            if sp > best[0]: best = (sp, f)
        prev = hp
    return best[1]
if fr.startswith('atk'):
    n = int(fr[3:] or 8); imp = impact_frame(); print('IMPACT', imp)
    pre = [f0 + round(i * (imp - f0) / 3) for i in range(3)]
    post = [imp + round((i + 1) * (f1 - imp) / (n - 4)) for i in range(n - 4)]
    frames = pre + [imp] + post
elif ',' in fr or not fr.isdigit(): frames = [int(x) for x in fr.split(',')]
else:
    n = int(fr); span = f1 - f0
    frames = [f0 + round(i * span / n) for i in range(n)] if loop else [f0 + round(i * span / max(1, n - 1)) for i in range(n)]
for k, f in enumerate(frames):
    sc.frame_set(f); apply_tweak(); bpy.context.view_layer.update()
    hipb = next(b for b in rig.pose.bones if b.name.endswith('Hips'))
    hw = rig.matrix_world @ hipb.head
    if k == 0 or E('FOLLOW', '1') == '1': hx, hy = (hw.x, hw.y) if E('FOLLOW', '1') == '1' else (0, 0)
    if k == 0: hz0 = hw.z
    zoff = max(0.0, hw.z - hz0) * float(E('ZFOLLOW', '0'))   # 점프는 일부만 카메라가 따라 올라감(칸 밖 잘림 방지)
    for name, az in [('S', 0), ('SW', 45), ('W', 90), ('NW', 135), ('N', 180)]:
        t = math.radians(az + FRONT); p = math.radians(PITCH)
        fwd = mathutils.Vector((-math.sin(t) * math.cos(p), math.cos(t) * math.cos(p), -math.sin(p)))
        cam.rotation_euler = fwd.to_track_quat('-Z', 'Y').to_euler()
        up = cam.rotation_euler.to_matrix() @ mathutils.Vector((0, 1, 0))
        cam.location = mathutils.Vector((hx, hy, ground + zoff)) - fwd * 10 + up * (ORTHO * 0.375)
        sc.render.filepath = os.path.join(out, f'{name}_{k:02d}.png')
        bpy.ops.render.render(write_still=True)
print('DONE', len(frames))
