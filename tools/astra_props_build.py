#!/usr/bin/env python3
# v2.40a 새 화풍 들판 소품(나무·덤불·꽃·바위): 코덱스 원본 시트(art-source/astra_knight/codex70_nature)를 잘라
# game/art/px/props_astra/<이름>.png 과 game/js/art_props_astra_meta.js 를 만든다.
# 사용: python3 tools/astra_props_build.py   (저장소 루트에서)
import os, json
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-source', 'astra_knight', 'codex70_nature')
OUT = os.path.join(ROOT, 'game', 'art', 'px', 'props_astra')
KNIGHT = 108   # 게임 화면에서 기사의 선 키(소품 그림 화소 기준)
# 시트 → (가장 큰 조각의 목표 키(기사 키의 배수), 조각 이름들: 왼쪽부터)
SHEETS = {
    'nature_broadleaf.png': (2.0, ['broadleaf', 'broadleaf_v1', 'broadleaf_v2', 'broadleaf_v3']),
    'nature_pine.png': (2.3, ['pine', 'pine_v1', 'pine_v2', 'pine_v3']),
    'nature_trees2.png': (2.4, ['birch', 'birch_v1', 'poplar', 'old_oak']),
    'nature_dead.png': (1.8, ['dead_tree', 'dead_tree_v1', 'swamp_willow_0', 'swamp_willow_1']),
    'nature_low.png': (0.62, ['bush_0', 'bush_1', 'reeds', 'rock_0', 'rock_1', 'rock_2']),
    'nature_flowers.png': (0.24, ['flower_0', 'flower_2', 'flower_1', 'flower_3']),
}
def clean(im):
    im = im.convert('RGBA'); a = im.split()[3].point(lambda v: 255 if v >= 200 else 0)
    a = a.filter(ImageFilter.MinFilter(3))          # 가장자리 한 겹(색이 번진 테두리)을 깎는다
    im.putalpha(a); return im
def pieces(im, n):
    a = im.split()[3]; w, h = im.size
    cols = [a.crop((x, 0, x + 1, h)).getbbox() is not None for x in range(w)]
    runs, start = [], None
    for x, on in enumerate(cols + [False]):
        if on and start is None: start = x
        if not on and start is not None: runs.append([start, x]); start = None
    merged = []
    for r in runs:   # 좁은 틈(가지 사이)은 한 조각으로
        if merged and r[0] - merged[-1][1] < 10: merged[-1][1] = r[1]
        else: merged.append(r)
    merged = [r for r in merged if r[1] - r[0] >= 24]
    while len(merged) < n:   # 서로 닿은 두 조각: 가장 넓은 덩어리를 가운데 부근에서 불투명 화소가 가장 적은 세로줄로 가른다
        r = max(merged, key=lambda r: r[1] - r[0]); x0, x1 = r; lo, hi = x0 + (x1 - x0) * 3 // 10, x0 + (x1 - x0) * 7 // 10
        cut = min(range(lo, hi), key=lambda x: sum(1 for v in a.crop((x, 0, x + 1, h)).getdata() if v))
        i = merged.index(r); merged[i:i + 1] = [[x0, cut], [cut + 1, x1]]
    if len(merged) != n: raise SystemExit('조각 수가 다르다: %d != %d %s' % (len(merged), n, merged))
    out = []
    for x0, x1 in merged:
        box = im.crop((x0, 0, x1, h)); bb = box.getbbox(); out.append(box.crop(bb))
    return out
os.makedirs(OUT, exist_ok=True)
meta = {}
for sheet, (k, names) in SHEETS.items():
    im = clean(Image.open(os.path.join(SRC, sheet)))
    ps = pieces(im, len(names)); f = k * KNIGHT / max(p.size[1] for p in ps)
    for name, p in zip(names, ps):
        w, h = max(1, round(p.size[0] * f)), max(1, round(p.size[1] * f))
        q = p.resize((w, h), Image.LANCZOS); a = q.split()[3].point(lambda v: 255 if v >= 128 else 0); q.putalpha(a)
        # 밑동 기준점: 맨 아래 6% 줄에서 불투명한 화소의 가운데
        base = a.crop((0, h - max(2, h // 16), w, h)).getbbox(); ax = (base[0] + base[2]) // 2 if base else w // 2
        pad = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0)); pad.paste(q, (1, 1))
        pad.save(os.path.join(OUT, name + '.png'), optimize=True)
        meta[name] = [ax + 1, h - 1, max(ax, w - ax) + 2, h + 2]   # 기준점 x·y, 화면 걸러내기용 반폭·높이
        print(name, (w, h), 'ax', ax)
with open(os.path.join(ROOT, 'game', 'js', 'art_props_astra_meta.js'), 'w') as fp:
    fp.write('// tools/astra_props_build.py 가 만든다. 이름: [기준점 x, 기준점 y, 반폭, 높이]\nwindow.PROPS_ASTRA = ' + json.dumps(meta, separators=(',', ':')) + ';\n')
