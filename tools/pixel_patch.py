# v0.38a 귀여운 고퀄 픽셀 그림 연결 (다시 돌려도 안전). 사용: python3 pixel_patch.py <game 폴더>
import sys, os, re, json, shutil
GAME = sys.argv[1]; ROOT = os.path.dirname(os.path.abspath(GAME.rstrip('/')))
J = lambda *a: os.path.join(*a)
SRC = {'직업': J(ROOT, '작업_픽셀_직업'), '몬1': J(ROOT, '작업_픽셀_몬스터1'), '보스': J(ROOT, '작업_픽셀_보스')}
# (키 접두, 폴더, 이름, 칸, [(동작파일, 동작키, 장수, 임팩트(0부터) or None)])
STD = lambda nm: [(nm + '_대기', 'Idle', 4, None), (nm + '_걷기', 'Walk', 6, None), (nm + '_공격', 'Atk', 6, 3), (nm + '_맞기', 'Hit', 2, None), (nm + '_죽기', 'Die', 4, None)]
SETS = [
  ('kn', '직업', 64, [('기사_대기', 'Idle', 4, None), ('기사_걷기', 'Walk', 6, None), ('기사_공격A', 'AtkA', 6, 3), ('기사_공격B', 'AtkB', 6, 3), ('기사_강타', 'Heavy', 6, 3), ('기사_맞기', 'Hit', 2, None), ('기사_죽기', 'Die', 4, None)]),
  ('ar', '직업', 64, [('요정궁수_대기', 'Idle', 4, None), ('요정궁수_걷기', 'Walk', 6, None), ('요정궁수_활쏘기', 'Shot', 6, 3), ('요정궁수_연사', 'Rapid', 6, 2), ('요정궁수_맞기', 'Hit', 2, None), ('요정궁수_죽기', 'Die', 4, None)]),
  ('mg', '직업', 64, [('법사_대기', 'Idle', 4, None), ('법사_걷기', 'Walk', 6, None), ('법사_시전', 'Cast', 6, 3), ('법사_소환', 'Sum', 6, 3), ('법사_맞기', 'Hit', 2, None), ('법사_죽기', 'Die', 4, None)]),
  ('sm', '직업', 64, [('소환해골_대기', 'Idle', 4, None), ('소환해골_걷기', 'Walk', 6, None), ('소환해골_공격', 'Atk', 6, 3), ('소환해골_죽기', 'Die', 4, None)]),
  ('s', '몬1', 64, STD('슬라임')), ('w', '몬1', 64, STD('늑대')), ('pg', '몬1', 64, STD('칼 고블린')), ('pr', '몬1', 64, STD('투석 고블린')),
  ('pb', '몬1', 96, STD('고블린 대장')), ('bo', '몬1', 64, STD('멧돼지')), ('ow', '몬1', 64, STD('오크 전사')), ('os', '몬1', 64, STD('오크 투창병')),
  ('og', '몬1', 96, STD('오우거')), ('ks', '몬1', 64, STD('해골 병사')),
]
BOSS = [('xgk', '고블린 왕'), ('xwk', '은빛 늑대 왕'), ('xoc', '오크 족장'), ('xli', '묘지기 리치'), ('xsk', '늪의 왕 슬라임'), ('xtk', '잿빛 엄니왕')]
for pre, nm in BOSS:
    SETS.append((pre, '보스', 128, [(nm + '_대기', 'Idle', 4, None), (nm + '_걷기', 'Walk', 6, None), (nm + '_공격', 'Atk', 6, 3), (nm + '_특수기', 'Skill', 6, 4), (nm + '_맞기', 'Hit', 2, None), (nm + '_죽기', 'Die', 6, None)]))
ANC = {64: (32, 60), 96: (48, 92), 128: (64, 124)}
atlas = J(GAME, 'art', 'atlas'); os.makedirs(atlas, exist_ok=True)
meta = {}; imp = {}; copied = 0
for pre, src, cell, acts in SETS:
    for fn, act, n, ip in acts:
        f = J(SRC[src], fn + '.png')
        if not os.path.exists(f): print('없음', f); continue
        key = pre + act; shutil.copyfile(f, J(atlas, key + '.png')); copied += 1
        meta[key] = {'n': n, 'ax': ANC[cell][0], 'ay': ANC[cell][1], 'w': cell, 'h': cell, 'cols': n, 'px': 1}
        if ip is not None: imp[key] = ip
for extra, key in [(J(SRC['몬1'], '투석 고블린_돌.png'), 'pxRock'), (J(SRC['몬1'], '오크 투창병_창.png'), 'pxSpear')]:
    if os.path.exists(extra): shutil.copyfile(extra, J(atlas, key + '.png'))
# art_anim.js: meta에 덮어쓰기(같은 키는 교체), impact 병합
p = J(GAME, 'js', 'art_anim.js'); a = open(p).read()
m = re.search(r'meta: (\{.*?\}\}), frames', a, re.S)
M = json.loads(m.group(1)); M.update(meta)
a = a[:m.start(1)] + json.dumps(M, ensure_ascii=False) + a[m.end(1):]
m2 = re.search(r'impact: \{([^}]*)\}', a)
items = dict((k.strip(), int(v)) for k, v in (x.split(':') for x in m2.group(1).split(',') if ':' in x)); items.update(imp)
a = a[:m2.start()] + 'impact: { ' + ', '.join(f'{k}: {v}' for k, v in items.items()) + ' }' + a[m2.end():]
open(p, 'w').write(a)
# game.js 패치
g = open(J(GAME, 'js', 'game.js')).read()
def rep(old, new, must=True):
    global g
    if new.strip() and new in g: return
    if old not in g:
        if must: raise SystemExit('패치 자리 없음: ' + old[:70])
        return
    g = g.replace(old, new, 1)
rep("const BEAST_PRE = { wolf: 'w', slime: 's', boar: 'bo', orc: 'ow', orcSpear: 'os', ogre: 'og', skelSoldier: 'ks' }",
    "const BEAST_PRE = { wolf: 'w', slime: 's', boar: 'bo', orc: 'ow', orcSpear: 'os', ogre: 'og', skelSoldier: 'ks', goblin: 'pg', rockGob: 'pr', gobChief: 'pb' }")
rep("    scl *= BEAST_SCL[P2] * (e.d && e.d.hdScale || 1);",
    "    const PX = !!m.px;   // v0.38a 픽셀 그림: 1칸 = 화면 1px, 흐림 없이\n    scl *= (PX ? 1 : BEAST_SCL[P2]) * (e.d && e.d.hdScale || 1);")
rep("    const k = A.scale * scl; cx.scale(k, k);\n    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';\n    if (e.dungeonBoss",
    "    const k = (PX ? 1 : A.scale) * scl; cx.scale(k, k);\n    cx.imageSmoothingEnabled = !PX; cx.imageSmoothingQuality = 'high';\n    if (e.dungeonBoss")
rep('const [sx, sy] = toScreen(p.x, p.y), k = A.scale * (P2 === "kn" ? 1.35 : 1.3);',
    'const [sx, sy] = toScreen(p.x, p.y), PXH = !!m.px, k = PXH ? 1 : A.scale * (P2 === "kn" ? 1.35 : 1.3);')
# 영웅 그리기 함수 안 흐림 끄기: drawHDHero 의 imageSmoothing 줄
i = g.find('function drawHDHero'); j = g.find("cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';", i)
if i > 0 and j > 0 and 'PXH' in g[i:j]: g = g[:j] + "cx.imageSmoothingEnabled = !PXH; cx.imageSmoothingQuality = 'high';" + g[j + len("cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';"):]
# 고블린: 픽셀이 있으면 고블린 영상 그림보다 먼저 (두 줄 순서 바꾸기)
mm = re.search(r"(        const r = )(\(isGobKind\(e\.kind\) && hdGob\(\) && drawHDGoblin\([^\n]*\) \|\|)\n(          )(\(hdBeast\(e\.kind\) && drawHDBeast\([^\n]*\) \|\|)", g)
if mm: g = g[:mm.start()] + mm.group(1) + mm.group(4) + "\n" + mm.group(3) + mm.group(2) + g[mm.end():]
elif "const r = (hdBeast(e.kind)" not in g: raise SystemExit('고블린 순서 자리 없음')
# 머리 높이(이름표·체력바): 픽셀 크기에 맞춤
rep("  const BEAST_HH = { wolf: 40, slime: 30, boar: 44, orc: 62, orcSpear: 60, ogre: 92, skelSoldier: 58 };",
    "  const BEAST_HH = { wolf: 40, slime: 34, boar: 40, orc: 52, orcSpear: 52, ogre: 80, skelSoldier: 50, goblin: 46, rockGob: 46, gobChief: 74 };")
open(J(GAME, 'js', 'game.js'), 'w').write(g)
print('복사', copied, '메타', len(meta))
