# render_anim.py에서 불러 씀: 칼·방패를 단순 도형으로 만들어 손·팔뚝 뼈에 붙인다(정점 색 = 팔레트 색).
# 64px 도트용이라 칼날·방패를 실제보다 두껍게(연구노트 25 4-3).
import bpy, bmesh, math, mathutils, os

def _vc(me, col):
    ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
    k = 1.0 / float(os.environ.get('BR', '1.6'))   # 툰 밝기 배율을 미리 나눠 원래 색이 나오게
    c = (col[0] * k, col[1] * k, col[2] * k, 1)
    for i in range(len(ca.data)): ca.data[i].color = c

def _box(bm, cx, cy, cz, sx, sy, sz):
    r = bmesh.ops.create_cube(bm, size=1)['verts']
    for v in r: v.co = mathutils.Vector((cx + v.co.x * sx, cy + v.co.y * sy, cz + v.co.z * sz))

def _obj(name, build, cols):
    """cols: [(색, 빌드함수)] 부분마다 다른 색"""
    parts = []
    for col, fn in cols:
        me = bpy.data.meshes.new(name); bm = bmesh.new(); fn(bm); bm.to_mesh(me); bm.free(); _vc(me, col)
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); parts.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    return parts[0]

def sword():
    # 손잡이 원점, +Z 방향으로 칼날(길이 0.9m 정도), 칼날 폭 0.11·두께 0.04(과장)
    steel = (0.78, 0.84, 0.90, 1); dark = (0.30, 0.24, 0.20, 1); gold = (0.85, 0.66, 0.25, 1)
    return _obj('sword', None, [
        (dark,  lambda bm: _box(bm, 0, 0, 0.0, 0.06, 0.06, 0.18)),            # 손잡이
        (gold,  lambda bm: _box(bm, 0, 0, 0.10, 0.30, 0.08, 0.06)),          # 가드
        (steel, lambda bm: _box(bm, 0, 0, 0.42, 0.17, 0.06, 0.60)),          # 칼날 (SD: 짧고 두껍게)
        (gold,  lambda bm: _box(bm, 0, 0, -0.11, 0.07, 0.07, 0.05)),         # 끝 장식
    ])

def shield():
    # 방패: 앞면이 +Y, 높이 0.62 폭 0.5 두께 0.06 (위 넓고 아래 뾰족한 연 모양)
    wood = (0.62, 0.10, 0.13, 1); rim = (0.42, 0.46, 0.52, 1); boss = (0.85, 0.66, 0.25, 1)
    def heater(bm, w, h, t, y):
        pts = [(-w/2, h/2), (w/2, h/2), (w/2, h*0.05), (0, -h/2), (-w/2, h*0.05)]
        top = [bm.verts.new((x, y + t/2, z)) for x, z in pts]; bot = [bm.verts.new((x, y - t/2, z)) for x, z in pts]
        bm.faces.new(top); bm.faces.new(list(reversed(bot)))
        for i in range(5): bm.faces.new([top[i], top[(i+1) % 5], bot[(i+1) % 5], bot[i]])
    return _obj('shield', None, [
        (rim,  lambda bm: heater(bm, 0.66, 0.80, 0.06, 0.0)),
        (wood, lambda bm: heater(bm, 0.56, 0.70, 0.06, 0.025)),
        (boss, lambda bm: _box(bm, 0, 0.06, 0.10, 0.12, 0.06, 0.12)),
    ])

def _poly(bm, pts, t, y):
    """XZ 평면 다각형을 Y 방향 두께 t로 세운다(앞면 +Y)."""
    n = len(pts)
    top = [bm.verts.new((x, y + t/2, z)) for x, z in pts]; bot = [bm.verts.new((x, y - t/2, z)) for x, z in pts]
    bm.faces.new(top); bm.faces.new(list(reversed(bot)))
    for i in range(n): bm.faces.new([top[i], top[(i+1) % n], bot[(i+1) % n], bot[i]])

def _heater_pts(w, h):
    # 위는 살짝 둥근 모서리, 옆은 곡선으로 좁아져 아래 뾰족
    pts = [(-w*0.42, h/2), (w*0.42, h/2), (w/2, h*0.42)]
    for k in range(1, 7):
        a = k / 7.0
        pts.append((w/2 * (1 - a ** 1.9), h*0.42 - (h*0.92) * a))
    pts.append((0, -h/2))
    right = pts[2:-1]
    pts += [(-x, z) for x, z in reversed(right)]
    return pts

def _disc(bm, r, t, y, cx=0, cz=0, n=10):
    _poly(bm, [(cx + r*math.cos(2*math.pi*i/n), cz + r*math.sin(2*math.pi*i/n)) for i in range(n)], t, y)

def shield2():
    # 새 기사용: 은색 두꺼운 테 + 붉은 바탕 + 금색 십자 띠 + 둥근 금색 돌기 + 테 징
    red = (0.66, 0.11, 0.14, 1); red2 = (0.50, 0.07, 0.10, 1); rim = (0.72, 0.76, 0.84, 1); rim2 = (0.40, 0.43, 0.50, 1)
    gold = (0.90, 0.70, 0.26, 1); gold2 = (0.62, 0.44, 0.14, 1)
    W, H = 0.70, 0.86
    riv = [(-W*0.36, H*0.40), (W*0.36, H*0.40), (-W*0.40, H*0.08), (W*0.40, H*0.08), (0, -H*0.40)]
    return _obj('shield', None, [
        (rim2, lambda bm: _poly(bm, _heater_pts(W, H), 0.05, -0.012)),             # 뒤판(어두운 테 그림자)
        (rim,  lambda bm: _poly(bm, _heater_pts(W*0.97, H*0.97), 0.06, 0.010)),      # 은색 테
        (red2, lambda bm: _poly(bm, _heater_pts(W*0.80, H*0.80), 0.06, 0.022)),      # 바탕 가장자리(어두운 붉은색)
        (red,  lambda bm: _poly(bm, _heater_pts(W*0.72, H*0.72), 0.06, 0.030)),      # 바탕
        (gold, lambda bm: _box(bm, 0, 0.045, H*0.02, 0.085, 0.05, H*0.66)),          # 세로 띠
        (gold, lambda bm: _box(bm, 0, 0.045, H*0.16, W*0.60, 0.05, 0.085)),          # 가로 띠
        (gold2, lambda bm: _disc(bm, 0.105, 0.05, 0.062, 0, H*0.16)),                # 돌기 받침
        (gold, lambda bm: _disc(bm, 0.070, 0.05, 0.085, 0, H*0.16)),                 # 돌기
        (gold2, lambda bm: [_disc(bm, 0.028, 0.03, 0.045, x, z, 6) for x, z in riv]),  # 테 징
    ])

def sword2():
    # 새 기사용: 끝이 뾰족한 넓은 칼날 + 가운데 홈 + 넓은 금색 가드 + 둥근 끝 장식
    steel = (0.86, 0.90, 0.96, 1); steel2 = (0.56, 0.62, 0.72, 1); dark = (0.30, 0.20, 0.16, 1); gold = (0.90, 0.70, 0.26, 1); gold2 = (0.62, 0.44, 0.14, 1)
    bw, bl = 0.20, 0.86
    blade = [(-bw/2, 0.13), (bw/2, 0.13), (bw/2, 0.13 + bl*0.80), (0, 0.13 + bl), (-bw/2, 0.13 + bl*0.80)]
    def lay(bm, pts, t, y):   # 칼은 XZ 다각형, 두께는 Y
        _poly(bm, pts, t, y)
    return _obj('sword', None, [
        (dark,  lambda bm: _box(bm, 0, 0, 0.0, 0.07, 0.07, 0.20)),
        (gold2, lambda bm: _box(bm, 0, 0, 0.115, 0.40, 0.10, 0.075)),
        (gold,  lambda bm: _box(bm, 0, 0, 0.115, 0.34, 0.12, 0.045)),
        (steel, lambda bm: lay(bm, blade, 0.06, 0)),
        (steel2, lambda bm: _box(bm, 0, 0, 0.13 + bl*0.38, 0.045, 0.075, bl*0.62)),   # 가운데 홈
        (gold,  lambda bm: _disc(bm, 0.06, 0.09, 0, 0, -0.13, 8)),
    ])


def attach(rig, obj, bone_suffix, loc, rot_deg, scale=1.0):
    """bone_suffix 뼈의 (월드 기준 크기 1) 좌표계에 loc·rot로 붙인다."""
    pb = next(b for b in rig.pose.bones if b.name.endswith(bone_suffix))
    bm = rig.matrix_world @ pb.matrix
    l, r, s = bm.decompose()
    base = mathutils.Matrix.LocRotScale(l, r, mathutils.Vector((1, 1, 1)))
    rot = mathutils.Euler([math.radians(v) for v in rot_deg]).to_matrix().to_4x4()
    world = base @ mathutils.Matrix.Translation(loc) @ rot @ mathutils.Matrix.Scale(scale, 4)
    obj.parent = rig; obj.parent_type = 'BONE'; obj.parent_bone = pb.name
    bpy.context.view_layer.update()
    obj.matrix_world = world
    return obj

def axe():
    # 큰 도끼: 손잡이 원점, +Z로 자루 1.0m, 위끝에 양날 도끼머리(과장)
    wood = (0.45, 0.30, 0.18, 1); steel = (0.80, 0.84, 0.88, 1); dark = (0.30, 0.24, 0.20, 1)
    return _obj('axe', None, [
        (wood,  lambda bm: _box(bm, 0, 0, 0.35, 0.06, 0.06, 1.10)),
        (steel, lambda bm: _box(bm, 0.16, 0, 0.78, 0.30, 0.05, 0.32)),
        (steel, lambda bm: _box(bm, -0.09, 0, 0.78, 0.14, 0.05, 0.22)),
        (dark,  lambda bm: _box(bm, 0, 0, 0.78, 0.09, 0.09, 0.12)),
    ])

def bow():
    # 활: 손잡이 원점, ±Z로 활대(위아래 0.65m), 앞(+X)으로 살짝 휨, 시위는 얇은 줄
    wood = (0.55, 0.36, 0.20, 1); strg = (0.90, 0.88, 0.80, 1); grip = (0.40, 0.22, 0.14, 1)
    def limb(bm, sgn):
        for i in range(6):
            t = (i + 0.5) / 6; z = sgn * t * 0.65; x = 0.16 * (t ** 1.6)
            _box(bm, x, 0, z, 0.05, 0.045, 0.13)
    return _obj('bow', None, [
        (wood, lambda bm: limb(bm, 1)), (wood, lambda bm: limb(bm, -1)),
        (grip, lambda bm: _box(bm, 0, 0, 0, 0.07, 0.06, 0.16)),
        (strg, lambda bm: _box(bm, 0.16, 0, 0, 0.012, 0.012, 1.30)),
    ])

def axe2():
    # 새 광전사용: 긴 자루 + 양날 초승달 도끼날(윤곽 뚜렷) + 금색 고정쇠 + 끝 촉
    steel = (0.84, 0.88, 0.94, 1); steel2 = (0.50, 0.56, 0.66, 1); wood = (0.42, 0.26, 0.15, 1); gold = (0.88, 0.68, 0.26, 1); dark = (0.24, 0.16, 0.12, 1)
    zc = 0.74
    def blade(sg):
        return [(sg*0.05, zc-0.10), (sg*0.20, zc-0.22), (sg*0.36, zc-0.24), (sg*0.42, zc-0.10), (sg*0.44, zc), (sg*0.42, zc+0.10), (sg*0.36, zc+0.24), (sg*0.20, zc+0.22), (sg*0.05, zc+0.10)]
    def edge(sg):
        return [(sg*0.36, zc-0.24), (sg*0.42, zc-0.10), (sg*0.44, zc), (sg*0.42, zc+0.10), (sg*0.36, zc+0.24), (sg*0.33, zc+0.12), (sg*0.34, zc), (sg*0.33, zc-0.12)]
    R = lambda pts: pts if pts[1][0] > 0 else list(reversed(pts))
    return _obj('axe', None, [
        (wood,  lambda bm: _box(bm, 0, 0, 0.36, 0.07, 0.07, 1.10)),
        (dark,  lambda bm: _box(bm, 0, 0, 0.0, 0.085, 0.085, 0.22)),
        (steel2, lambda bm: _poly(bm, R(blade(1)), 0.06, 0)), (steel2, lambda bm: _poly(bm, R(blade(-1)), 0.06, 0)),
        (steel, lambda bm: _poly(bm, R(edge(1)), 0.075, 0)), (steel, lambda bm: _poly(bm, R(edge(-1)), 0.075, 0)),
        (gold,  lambda bm: _box(bm, 0, 0, zc, 0.13, 0.11, 0.30)),
        (steel, lambda bm: _poly(bm, [(-0.05, 0.91), (0.05, 0.91), (0, 1.06)], 0.05, 0)),
        (gold,  lambda bm: _disc(bm, 0.06, 0.09, 0, 0, -0.20, 8)),
    ])

def bow2():
    # 새 궁수용: 굵은 활대(윤곽 뚜렷) + 금색 끝 장식 + 굵은 시위
    wood = (0.62, 0.40, 0.20, 1); wood2 = (0.40, 0.24, 0.12, 1); strg = (0.95, 0.93, 0.85, 1); gold = (0.88, 0.68, 0.26, 1)
    def limb(bm, sgn):
        for i in range(7):
            t = (i + 0.5) / 7; z = sgn * t * 0.72; x = 0.20 * (t ** 1.7)
            w = 0.10 - 0.04 * t
            _box(bm, x, 0, z, w, 0.07, 0.125)
    def tip(bm, sgn): _box(bm, 0.20, 0, sgn * 0.74, 0.07, 0.08, 0.07)
    return _obj('bow', None, [
        (wood, lambda bm: limb(bm, 1)), (wood, lambda bm: limb(bm, -1)),
        (wood2, lambda bm: _box(bm, 0, 0, 0, 0.11, 0.085, 0.20)),
        (gold, lambda bm: tip(bm, 1)), (gold, lambda bm: tip(bm, -1)),
        (strg, lambda bm: _box(bm, 0.20, 0, 0, 0.022, 0.022, 1.46)),
    ])

def spear():
    # 창: 긴 자루 + 잎 모양 창날 + 금색 고정쇠
    wood = (0.46, 0.30, 0.17, 1); steel = (0.84, 0.88, 0.94, 1); gold = (0.88, 0.68, 0.26, 1)
    return _obj('spear', None, [
        (wood,  lambda bm: _box(bm, 0, 0, 0.30, 0.06, 0.06, 1.70)),
        (gold,  lambda bm: _box(bm, 0, 0, 1.15, 0.10, 0.10, 0.08)),
        (steel, lambda bm: _poly(bm, [(-0.03, 1.18), (0.03, 1.18), (0.11, 1.34), (0, 1.62), (-0.11, 1.34)], 0.06, 0)),
    ])

def club():
    # 몽둥이: 위로 갈수록 굵어지는 나무 + 쇠 징
    wood = (0.50, 0.33, 0.18, 1); wood2 = (0.36, 0.22, 0.12, 1); iron = (0.62, 0.66, 0.72, 1)
    def body(bm):
        for i in range(6):
            t = i / 5; w = 0.08 + 0.16 * t
            _box(bm, 0, 0, 0.10 + 0.17 * i, w, w, 0.18)
    def studs(bm):
        for z in (0.70, 0.90):
            for dx, dy in ((0.13, 0), (-0.13, 0), (0, 0.13), (0, -0.13)): _box(bm, dx, dy, z, 0.07, 0.07, 0.07)
    return _obj('club', None, [(wood, body), (wood2, lambda bm: _box(bm, 0, 0, -0.04, 0.09, 0.09, 0.14)), (iron, studs)])

GEARSETS = {
    # 이름: [(만드는 함수, 뼈 끝이름, 위치, 회전°, 크기)]
    'knight':    [('sword', 'RightHand', (0, 0.08, 0.02), (-90, 0, 0), 1.0), ('shield', 'LeftForeArm', (0, 0.15, 0.08), (0, 0, 0), 1.0)],
    'dual':      [('sword', 'RightHand', (0, 0.08, 0.02), (-90, 0, 0), 0.85), ('sword', 'LeftHand', (0, 0.08, 0.02), (-90, 0, 0), 0.85)],
    'berserker': [('axe', 'RightHand', (0, 0.08, 0.02), (-90, 0, 0), 1.0)],
    'archer':    [('bow', 'LeftHand', (0, 0.08, 0.0), tuple(float(x) for x in os.environ.get('BOW_ROT', '90,0,90').split(',')), 1.0)],
}
_k3 = lambda k, d: tuple(float(x) for x in os.environ.get(k, d).split(','))
GEARSETS['knight3'] = [('sword2', 'RightHand', (0, 0.08, 0.02), (-90, 0, 0), 1.0), ('shield2', 'LeftForeArm', _k3('K3_SH_LOC', '0,0.15,0.08'), _k3('K3_SH_ROT', '0,0,0'), float(os.environ.get('K3_SH_SCALE', '0.82')))]
GEARSETS['dual3'] = [('sword2', 'RightHand', (0, 0.08, 0.02), (-90, 0, 0), 0.8), ('sword2', 'LeftHand', (0, 0.08, 0.02), (-90, 0, 0), 0.8)]
GEARSETS['berserker3'] = [('axe2', 'RightHand', (0, 0.08, 0.02), (-90, 0, 0), float(os.environ.get('AXE_SCALE', '0.95')))]
GEARSETS['archer3'] = [('bow2', 'LeftHand', (0, 0.08, 0.0), tuple(float(x) for x in os.environ.get('BOW_ROT', '90,0,90').split(',')), 1.0)]
_R = lambda fn, sc=1.0: [(fn, 'RightHand', (0, 0.08, 0.02), (-90, 0, 0), sc)]
GEARSETS.update({'orc': _R('axe', 0.9), 'orcSpear': _R('spear', 0.9), 'ogre': _R('club', 0.85), 'gobChief': _R('axe2', 0.8),
                 'skeleton': _R('sword2', 0.9), 'skelSoldier': _R('sword2', 0.95),
                 'skelarcher': [('bow2', 'LeftHand', (0, 0.08, 0.0), (90, 0, 90), 0.95)]})
def build(rig, name, toon):
    made = []
    for fn, bone, loc, rot, sc in GEARSETS[name]:
        g = attach(rig, globals()[fn](), bone, loc, rot, sc * float(os.environ.get('GEARSCALE', '1')))   # 캐릭을 키우면 무기는 줄여 칸 밖으로 안 나가게
        t = toon(g.data); g.data.materials.clear(); g.data.materials.append(t); made.append(g)
    return made

# 비율 시험용 별칭(2026-12-04): 같은 무기로 다른 폴더에 뽑는다
for _k in list(GEARSETS):
    GEARSETS.setdefault(_k + 'SD', GEARSETS[_k])

GEARSETS.setdefault('orc2', GEARSETS['orc'])
