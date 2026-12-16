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
    'parts_gate': [('gate_big', 2.9), ('gate_big_broken', 2.9), ('gate_small', 1.75), ('gate_small_broken', 1.75), ('portcullis', 1.0)],
    'parts_barbican': [('barb', 1.25), ('barb_corner', 1.6), ('barb_pillar', .6), ('barb_pillar2', .6), ('barb_crack', 1.25)],
    'parts_outer': [('pal', 1.2), ('pal_broken', 1.2), ('pal_corner', 1.35), ('stake', .8), ('stake_broken', .6), ('outpost', 2.0)],
    # 뒷면 판(성 안쪽에서 본 모습): 북·서벽과 북·서문용. 톱니가 먼 쪽 가장자리에 있다(주인 12-16 '고고', codex9_backwall)
    '../codex9_backwall/parts_back': [('wall_back', 2.0), ('wall_back_crack', 2.0), ('wall_back_ruin', 2.0), ('gate_small_back', 1.75), ('gate_small_back_broken', 1.75)],
    # 뒷면 벽 변형(무쇠 고리 없음): 주인 12-16 '고리가 좀 많아 보인다, 섞자'. 생성 그림이 더 높게 나와 wall_back 높이에 맞춰 옆면을 덜어 낸다
    '../codex10_backwall2/parts_back2': [('wall_back_plain', 2.0), ('wall_back_moss', 2.0), ('wall_back_post', 2.0)],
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

def square_up(im, name, force=None):
    """조각 밑변 두 줄(왼쪽 면·오른쪽 면의 바닥선)의 기울기를 재서 정확히 2:1(±0.5)이 되게 비스듬히 편다.
    세로선은 그대로 세로. 생성 그림은 각도가 조금씩 달라(예: 큰 문 0.42) 칸 선과 어긋나 보였다(주인 12-16 '동문 각도가 살짝 안 맞는다')."""
    a = np.array(im)[..., 3] > 0
    h, w = a.shape
    cols = np.where(a.any(axis=0))[0]
    low = np.array([np.where(a[:, x])[0].max() for x in cols])
    cx = int(np.argmax(low))                      # 앞 모서리(가장 아래)
    def slope(i0, i1):
        n = i1 - i0
        if n < 12: return None
        xs = cols[i0 + n // 8:i1 - n // 8]; ys = low[i0 + n // 8:i1 - n // 8]
        return float(np.polyfit(xs, ys, 1)[0])
    if force: kl, kr = force[0], force[1]   # 부서진 문은 밑변이 끊겨 못 재니 멀쩡한 문의 값을 쓴다
    else:
        kl, kr = slope(0, cx), slope(cx, len(cols))
        if kl is None or kr is None or kl < .2 or -kr < .2: return im, None
        kr = -kr
    d = 1 / (kl + kr); b = (kr - kl) / (2 * (kl + kr))
    # 새 좌표 (x, y') = (x, b*x + d*y) → 거꾸로: y = (y' - b*x) / d
    ys = [b * x + d * y for x in (0, w) for y in (0, h)]
    off = min(ys); nh = int(np.ceil(max(ys) - off)) + 1
    out = im.transform((w, nh), Image.AFFINE, (1, 0, 0, -b / d, 1 / d, off / d), resample=Image.BICUBIC)
    box = out.getbbox(); out = out.crop(box) if box else out
    o = np.array(out)[..., 3] > 40; oc = np.where(o.any(axis=0))[0]; olow = np.array([np.where(o[:, x])[0].max() for x in oc])
    front = force[2] if force else float(np.median(oc[olow >= olow.max() - 1])) / out.width   # 앞 모서리의 가로 위치(0~1)
    return out, (kl, kr, round(front, 3))

def lower_wall(im, keep=.62):
    """높은 벽에서 옆면 가운데 띠를 덜어 내 중간 높이 벽을 만든다(윗부분을 아래로 내려 덮음).
    앞쪽(남·동) 벽용: 주인 12-16 '동남쪽 성벽이 땅 밑으로 들어간 것 같다, 좀 올려줘' — 낮은 앞벽(1/3) 대신 이것(약 6할)."""
    a = np.array(im); al = a[..., 3] > 0
    h, w = al.shape
    face = h - w / 2                                   # 옆면 높이(윗면 마름모 높이를 뺀 것)
    d = int(round(face * (1 - keep))); cut = int(round(face * .72))
    low = np.array([np.where(al[:, x])[0].max() if al[:, x].any() else -1 for x in range(w)])
    out = a.copy()
    for x in range(w):
        if low[x] < 0: continue
        top = low[x] - cut                             # 이 줄 위가 '윗부분'
        if top <= 0: continue
        col = a[:top, x].copy()
        out[:top + d, x] = 0
        out[d:top + d, x] = col
    res = Image.fromarray(out, 'RGBA'); return res.crop(res.getbbox())

SQUARE = ('wall', 'low', 'tower', 'chi', 'gate_', 'outpost', 'mount', 'g_')

# 건물(한 장에 한 채, codex11_buildings): 이름과 정면(남쪽 면) 길이(칸). 그릴 너비는 정면 길이에 맞춰 정하고, 깊이는 그림이 나온 대로 둔다
BUILDINGS = [('b_shop', 8, 'codex12_buildings2'), ('b_forge', 8, 'codex12_buildings2'), ('b_alchemy', 7, 'codex12_buildings2'), ('b_guild', 7, 'codex12_buildings2'),
             ('b_trade', 8, 'codex13_buildings3'), ('b_barracks', 8, 'codex13_buildings3'), ('b_command', 9, 'codex13_buildings3'), ('b_homes', 10, 'codex13_buildings3'),
             ('b_platform', 2, 'codex13_buildings3'), ('b_annex', 5, 'codex13_buildings3')]   # 돌 노대(지붕 포대 받침)와 낮은 덧채는 여러 건물이 같이 쓴다
BSRC = os.path.join(ROOT, 'art-source/astra_knight')   # 틀 그림(guide_*.png, 1칸 144픽셀)에 맞춰 그린 것. codex11 은 밑변이 0.22로 누워 못 씀

def shrink(im, w):
    tw = max(8, round(w * TW)); th = max(4, round(im.height * tw / im.width))
    im = im.resize((tw, th), Image.LANCZOS)
    al = np.array(im); al[..., 3] = np.where(al[..., 3] > 110, 255, 0)   # 반투명 테 없이 또렷하게
    return Image.fromarray(al, 'RGBA')

def main():
    pieces, fits = [], {}
    for sheet, names in SHEETS.items():
        found = cut(os.path.join(SRC, sheet + '.png'))
        if len(found) != len(names): sys.exit(f'{sheet}: 조각 {len(found)}개(기대 {len(names)})')
        for (name, w), im in zip(names, found):
            fit = None
            if name.startswith(SQUARE):
                im, fit = square_up(im, name, fits.get(name.replace('_broken', '')) if name.endswith('_broken') else None)
                if fit: fits[name] = fit; print(f'  {name}: 밑변 기울기 왼 {fit[0]:.3f} · 오 {fit[1]:.3f} → 0.5, 앞 모서리 위치 {fit[2]}')
            im_full = im
            im = shrink(im, w)
            pieces.append((name, w, im, fit[2] if fit else None))
            if name == 'wall': pieces.append(('mid', w, None, fit[2] if fit else None)); mid_src = (im_full, w)
    for name, nx, folder in BUILDINGS:
        im = max(cut(os.path.join(BSRC, folder, name + '.png')), key=lambda i: i.width * i.height)
        im, fit = square_up(im, name)
        if not fit: sys.exit(f'{name}: 밑변을 못 쟀다')
        w = round(nx / (2 * fit[2]), 3)
        print(f'  {name}: 밑변 기울기 왼 {fit[0]:.3f} · 오 {fit[1]:.3f} → 0.5, 앞 모서리 {fit[2]}, 너비 {w}칸, 깊이 {nx * (1 - fit[2]) / fit[2]:.2f}칸')
        pieces.append((name, w, shrink(im, w), fit[2]))
    # 물약 야적장 받침대 0~4단(codex14_yard, 1×1칸 틀 그림에 맞춰 한 장에 5개). 주인 12-16 '추천부터 순서대로 맡겨줘'
    found = cut(os.path.join(BSRC, 'codex14_yard', 'parts_yard.png'))
    if len(found) != 5: sys.exit(f'parts_yard: 조각 {len(found)}개(기대 5)')
    for k, im in enumerate(found):
        im, fit = square_up(im, f'yard{k}')
        if not fit: sys.exit(f'yard{k}: 밑변을 못 쟀다')
        w = round(1 / (2 * fit[2]), 3)
        print(f'  yard{k}: 밑변 기울기 왼 {fit[0]:.3f} · 오 {fit[1]:.3f} → 0.5, 앞 모서리 {fit[2]}, 너비 {w}칸')
        pieces.append((f'yard{k}', w, shrink(im, w), fit[2]))
    # 무기 적재함 거치대 8종(codex15_rack, 1×1칸 받침판 위에 장비). 받침판 밑변으로 각도를 재고 1칸 너비에 맞춘다
    for sheet, names in (('rack1', ['rack_empty', 'rack_greatsword', 'rack_sword', 'rack_shield']), ('rack2', ['rack_spear', 'rack_armor', 'rack_belt', 'rack_desk'])):
        path = os.path.join(BSRC, 'codex15_rack', sheet + '.png')
        if not os.path.exists(path): print('  (없음)', sheet); continue
        found = cut(path)
        if len(found) != len(names): sys.exit(f'{sheet}: 조각 {len(found)}개(기대 {len(names)})')
        for name, im in zip(names, found):
            im, fit = square_up(im, name)
            if not fit: sys.exit(f'{name}: 밑변을 못 쟀다')
            w = round(1 / (2 * fit[2]), 3)
            print(f'  {name}: 밑변 기울기 왼 {fit[0]:.3f} · 오 {fit[1]:.3f} → 0.5, 앞 모서리 {fit[2]}, 너비 {w}칸')
            pieces.append((name, w, shrink(im, w), fit[2]))
    # 우물과 야적장 하역장 꾸밈(codex16_dock): (이름, 왼쪽 아래 변 길이 = x 방향 칸 수)
    for sheet, names in (('dock1', [('b_well', 2), ('dock_awning', 2), ('dock_crane', 2)]), ('dock2', [('dock_desk', 1), ('dock_cart', 1), ('dock_flag', 1)])):
        path = os.path.join(BSRC, 'codex16_dock', sheet + '.png')
        if not os.path.exists(path): print('  (없음)', sheet); continue
        found = cut(path)
        if len(found) != len(names): sys.exit(f'{sheet}: 조각 {len(found)}개(기대 {len(names)})')
        for (name, nx), im in zip(names, found):
            im, fit = square_up(im, name)
            if not fit: sys.exit(f'{name}: 밑변을 못 쟀다')
            w = round(nx / (2 * fit[2]), 3)
            print(f'  {name}: 밑변 기울기 왼 {fit[0]:.3f} · 오 {fit[1]:.3f} → 0.5, 앞 모서리 {fit[2]}, 너비 {w}칸, 깊이 {nx * (1 - fit[2]) / fit[2]:.2f}칸')
            pieces.append((name, w, shrink(im, w), fit[2]))
    pieces = [(n, w, shrink(lower_wall(mid_src[0]), w) if n == 'mid' else im, f) for n, w, im, f in pieces]
    ref_h = next(im.height for n, w, im, f in pieces if n == 'wall_back')
    def match(im):   # 같은 높이가 되게 옆면 가운데 띠를 덜어 낸다
        face = im.height - im.width / 2
        return im if im.height <= ref_h else lower_wall(im, keep=1 - (im.height - ref_h) / face)
    pieces = [(n, w, match(im) if n in ('wall_back_plain', 'wall_back_moss', 'wall_back_post') else im, f) for n, w, im, f in pieces]
    # 선반 채우기(너비 1024)
    W, x, y, rowh, meta = 2048, 0, 0, 0, {}   # 건물이 들어오며 1024로는 세로가 너무 길어져 2048로
    for name, w, im, front in sorted(pieces, key=lambda p: -p[2].height):
        if x + im.width + 2 > W: x, y, rowh = 0, y + rowh + 2, 0
        meta[name] = [x, y, im.width, im.height, w] + ([front] if front is not None else []); x += im.width + 2; rowh = max(rowh, im.height)
    atlas = Image.new('RGBA', (W, y + rowh), (0, 0, 0, 0))
    for name, w, im, front in pieces: atlas.paste(im, tuple(meta[name][:2]))
    atlas = atlas.quantize(colors=255, method=Image.FASTOCTREE, dither=Image.NONE)   # 도트 그림이라 255색이면 충분(1.8MB → 수백 KB)
    atlas.save(OUT_PNG, optimize=True)
    js = open(OUT_JS, encoding='utf-8').read()
    block = '// <castle-parts-meta> tools/castle_parts_build.py 가 쓴다. 조각 이름 → [x, y, 너비, 높이, 그릴 너비(칸 배수), 앞 모서리 가로 위치(덩어리 조각만)]\n' \
        + 'window.CASTLE_PARTS = ' + json.dumps({'file': 'art/px/dir_astra/castle_parts.png', 'tw': TW, 'parts': meta}, ensure_ascii=False, separators=(',', ':')) + ';\n// </castle-parts-meta>'
    if '<castle-parts-meta>' in js: js = re.sub(r'// <castle-parts-meta>.*?// </castle-parts-meta>', lambda m: block, js, flags=re.S)
    else: js = js.rstrip('\n') + '\n' + block + '\n'
    open(OUT_JS, 'w', encoding='utf-8').write(js)
    print('조각', len(meta), '개 ·', atlas.size, '·', os.path.getsize(OUT_PNG) // 1024, 'KB')

if __name__ == '__main__': main()
