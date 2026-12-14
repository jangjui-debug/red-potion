#!/usr/bin/env python3
"""두툼한 성벽(작업_픽셀_성벽두툼) 넣기: 그림 복사 + 단계별 기준점 + 단계별 높이. 여러 번 돌려도 안전.
쓰기: patch_walls_v2.py <game 폴더>   (형 2026-12-03 "성벽 ok")"""
import sys, os, shutil, re
g = sys.argv[1]; root = os.path.dirname(os.path.abspath(__file__)) + '/..'
for lv in ('lv1_stake', 'lv2_log', 'lv4_fort', 'lv5_iron'):
    src = f'{root}/작업_픽셀_성벽두툼/{lv}'; dst = f'{g}/art/px/castle/{lv}'
    os.makedirs(dst, exist_ok=True)
    for f in os.listdir(src):
        if f.endswith('.png'): shutil.copy(f'{src}/{f}', f'{dst}/{f}')
p = f'{g}/js/art_px.js'; s = open(p).read()
if 'levelAnchors' not in s:
    a = "      for (const folder of materials.filter(Boolean)) optional.set('castle/' + folder + name + state, anchor);"
    assert s.count(a) == 1
    b = """      // v2 두툼한 성벽(Claude): 단계마다 캔버스가 위로 커지므로 기준점도 단계별(작업_픽셀_성벽두툼/기준점.md).
      for (const folder of materials.filter(Boolean)) {
        const grow = levelAnchors[folder] || 0, kind = name.startsWith('wall_') ? 'wall' : name.startsWith('gate_') ? 'gate' : name;
        const base = {wall: [32, 58], gate: [72, 100], corner_turret: [48, 86]}[kind];
        const add2 = kind === 'gate' ? grow * 2 : kind === 'corner_turret' ? grow * 2 : grow;
        optional.set('castle/' + folder + name + state, base ? [base[0], base[1] + add2] : anchor);
      }"""
    s = s.replace(a, b)
    a = "  const castleAnchors = {"
    assert s.count(a) == 1
    s = s.replace(a, "  const levelAnchors = {'lv4_fort/': 24, 'lv5_iron/': 40};   // 성벽 조각이 위로 커진 픽셀(성문·망루는 2배 = 48·96 아님 → 아래 표)\n" + a)
    # 성문 +24/+48, 망루 +24/+48, 성벽 +24/+40 (기준점.md)
    s = s.replace("const add2 = kind === 'gate' ? grow * 2 : kind === 'corner_turret' ? grow * 2 : grow;",
                  "const add2 = kind === 'wall' ? grow : (grow === 40 ? 48 : grow);")
    open(p, 'w').write(s); print('art_px.js 기준점 넣음')
p = f'{g}/js/data.js'; s = open(p).read()
H = {'stake': (22, 20), 'log': (38, 27), 'stone': (37, 26), 'fort': (58, 38), 'crest': (76, 48)}
n = 0
for k, (b, f) in H.items():
    s2 = re.sub(r"(\{ id: '%s',\s*backH: )\d+(, frontH: )\d+" % k, r"\g<1>%d\g<2>%d" % (b, f), s)
    n += s2 != s; s = s2
open(p, 'w').write(s); print('data.js 높이', n, '줄 바꿈')
