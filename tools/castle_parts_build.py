#!/usr/bin/env python3
"""새 성 그림 조각 묶기: 코덱스가 마젠타 배경에 그린 조각 시트(art-source/astra_knight/codex8_wallparts/parts_*.png)를
잘라 한 장(game/art/px/dir_astra/castle_parts.png)으로 묶고, 조각 정보는 game/js/castle_layouts.js 의 표시 줄 사이에 써 넣는다.
(웹 묶음 파일 수 한도 512 때문에 그림 1장 + 기존 js 안에 정보.)  사용: python3 tools/castle_parts_build.py
조각 너비 w 는 '칸 너비(tw)의 몇 배로 그릴지'. 발 기준점은 그림 아래 가운데."""
import json, os, re, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-source/astra_knight/codex8_wallparts')
OUT_PNG = os.path.join(ROOT, 'game/art/px/dir_astra/castle_parts.png')
OUT_JS = os.path.join(ROOT, 'game/js/castle_layouts.js')
TW = 96   # 묶음 안에서 1칸 너비(픽셀)

# 시트별 조각 이름(왼쪽부터)과 그릴 너비(tw 배수)
SHEETS = {
    'parts_wall': [('wall', 2.0), ('wall_crack', 2.0), ('wall_ruin', 2.0), ('low', 2.0), ('low_crack', 2.0), ('low_ruin', 2.0)],
    'parts_tower': [('tower', 2.7), ('tower_crack', 2.7), ('chi', 2.0), ('chi_crack', 2.0), ('mount', 1.0)],
    'parts_gate': [('gate_big', 3.1), ('gate_big_broken', 3.1), ('gate_small', 2.0), ('gate_small_broken', 2.0), ('portcullis', 1.0)],
    'parts_barbican': [('barb', 1.25), ('barb_corner', 1.6), ('barb_pillar', .6), ('barb_pillar2', .6), ('barb_crack', 1.25)],
    'parts_outer': [('pal', 1.2), ('pal_broken', 1.2), ('pal_corner', 1.35), ('stake', .8), ('stake_broken', .6), ('outpost', 2.0)],
    'parts_ground': [('g_moat', 1.0), ('g_moat_edge', 1.0), ('g_bridge', 1.0), ('g_floor', 1.0), ('g_road', 1.0), ('g_stake', 1.0)],
}

def cut(path):
    a = np.array(Image.open(path).convert('RGBA')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (r > 170) & (b > 170) & (g < 120)
    for _ in range(2):   # 가장자리에 남은 분홍 테를 두 겹 벗긴다
        near = np.zeros_like(bg)
        near[1:, :] |= bg[:-1, :]; near[:-1, :] |= bg[1:, :]; near[:, 1:] |= bg[:, :-1]; near[:, :-1] |= bg[:, 1:]
        bg |= near & ((np.minimum(r, b) - g) > 45)
    a[..., 3] = np.where(bg, 0, 255)
    cols = (~bg).sum(axis=0) > 0
    runs, start, gap = [], None, 0
    for x, on in enumerate(cols):
        if on:
            if start is None: start = x
            gap = 0
        elif start is not None:
            gap += 1
            if gap >= 18: runs.append((start, x - gap + 1)); start = None
    if start is not None: runs.append((start, len(cols)))
    out = []
    for x0, x1 in runs:
        if x1 - x0 < 24: continue
        rows = np.where((~bg[:, x0:x1]).sum(axis=1) > 0)[0]
        out.append(Image.fromarray(a[rows[0]:rows[-1] + 1, x0:x1].astype(np.uint8), 'RGBA'))
    return out

def main():
    pieces = []
    for sheet, names in SHEETS.items():
        found = cut(os.path.join(SRC, sheet + '.png'))
        if len(found) != len(names): sys.exit(f'{sheet}: 조각 {len(found)}개(기대 {len(names)})')
        for (name, w), im in zip(names, found):
            tw = max(8, round(w * TW)); th = max(4, round(im.height * tw / im.width))
            im = im.resize((tw, th), Image.LANCZOS)
            al = np.array(im); al[..., 3] = np.where(al[..., 3] > 110, 255, 0); im = Image.fromarray(al, 'RGBA')   # 반투명 테 없이 또렷하게
            pieces.append((name, w, im))
    # 선반 채우기(너비 1024)
    W, x, y, rowh, meta = 1024, 0, 0, 0, {}
    for name, w, im in sorted(pieces, key=lambda p: -p[2].height):
        if x + im.width + 2 > W: x, y, rowh = 0, y + rowh + 2, 0
        meta[name] = [x, y, im.width, im.height, w]; x += im.width + 2; rowh = max(rowh, im.height)
    atlas = Image.new('RGBA', (W, y + rowh), (0, 0, 0, 0))
    for name, w, im in pieces: atlas.paste(im, tuple(meta[name][:2]))
    atlas = atlas.quantize(colors=255, method=Image.FASTOCTREE, dither=Image.NONE)   # 도트 그림이라 255색이면 충분(1.8MB → 수백 KB)
    atlas.save(OUT_PNG, optimize=True)
    js = open(OUT_JS, encoding='utf-8').read()
    block = '// <castle-parts-meta> tools/castle_parts_build.py 가 쓴다. 조각 이름 → [x, y, 너비, 높이, 그릴 너비(칸 배수)]\n' \
        + 'window.CASTLE_PARTS = ' + json.dumps({'file': 'art/px/dir_astra/castle_parts.png', 'tw': TW, 'parts': meta}, ensure_ascii=False, separators=(',', ':')) + ';\n// </castle-parts-meta>'
    if '<castle-parts-meta>' in js: js = re.sub(r'// <castle-parts-meta>.*?// </castle-parts-meta>', lambda m: block, js, flags=re.S)
    else: js = js.rstrip('\n') + '\n' + block + '\n'
    open(OUT_JS, 'w', encoding='utf-8').write(js)
    print('조각', len(meta), '개 ·', atlas.size, '·', os.path.getsize(OUT_PNG) // 1024, 'KB')

if __name__ == '__main__': main()
