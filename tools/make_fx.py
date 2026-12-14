#!/usr/bin/env python3
"""make_fx.py <game dir> [<game dir2> ...] : 기술 효과 원본(art-source/새그림판/비축_1208/기술효과)에서 고른 장을 256×256으로 줄여
art/px/fx/<이름>.png 로 넣는다. 검은 바탕 위의 빛 그림(게임에서 '밝게 더하기'로 그림).
- 바탕의 남색 기운을 0으로 눌러 네모 자국이 남지 않게 한다.
- 빨강·주황 기운(색상 0~38°, 330~360°)은 황금색 쪽으로 옮긴다(빨강은 주인공·물약 전용)."""
import sys, os, re, subprocess, pathlib
import numpy as np
FF = os.path.expanduser('~/.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
SRC = pathlib.Path(__file__).resolve().parent.parent / 'art-source/새그림판/비축_1208/기술효과'
PICK = {'arcane_flare': 7, 'arcane_nova': 19, 'arrow_rain': 7, 'aura_gold': 19, 'aura_violet': 31, 'blast_yellow': 31, 'bolt_fan': 19,
        'bolt_pierce': 31, 'chain_arc': 19, 'dash_streak': 19, 'frost_aura': 31, 'frost_nova': 31, 'hit_spark': 19, 'lightning_strike': 31,
        'mana_ward': 31, 'pulse_ring': 7, 'ring_green': 31, 'ring_silver': 7, 'ring_violet': 7, 'rune_circle': 31, 'shock_ring': 31,
        'slash_arc': 31, 'slash_ring': 7, 'slash_vortex': 7, 'ward_cyan': 19,
        # 2026-12-09 v1.97 평타용
        'sword_wave': 7, 'bolt_single': 19, 'bolt_pop': 31, 'orb_shot': 19, 'frost_patch': 19}
def load(p, n=256):
    raw = subprocess.run([FF, '-v', 'error', '-i', str(p), '-vf', f'scale={n}:{n}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(n, n, 3).astype(np.float32) / 255
def save(a, p):
    h, w = a.shape[:2]; b = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    subprocess.run([FF, '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-i', '-', str(p)], input=b.tobytes(), check=True)
def hsv(a):
    mx = a.max(2); mn = a.min(2); d = mx - mn; h = np.zeros_like(mx)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = d > 1e-6
    i = m & (mx == r); h[i] = ((g - b)[i] / d[i]) % 6
    i = m & (mx == g) & (mx != r); h[i] = (b - r)[i] / d[i] + 2
    i = m & (mx == b) & (mx != r) & (mx != g); h[i] = (r - g)[i] / d[i] + 4
    return h * 60, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx
def rgb(h, s, v):
    c = v * s; x = c * (1 - np.abs((h / 60) % 2 - 1)); m = v - c; z = np.zeros_like(h)
    k = (h // 60).astype(int) % 6
    out = np.select([k[..., None] == i for i in range(6)],
                    [np.stack(t, -1) for t in ((c, x, z), (x, c, z), (z, c, x), (z, x, c), (x, z, c), (c, z, x))])
    return out + m[..., None]
def fix(a):
    h, s, v = hsv(a)
    warm = (h < 38) | (h >= 330)                         # 빨강·주황 → 황금(44~52°)
    h = np.where(warm, 44 + np.where(h < 38, h, h - 360) / 38 * 8, h)
    s = np.where(warm, s * .88, s)
    edge = np.concatenate([v[0], v[-1], v[:, 0], v[:, -1]]); floor = max(.06, float(np.percentile(edge, 90)) + .03)
    v = np.clip((v - floor) / (1 - floor), 0, 1) ** .9   # 바탕 남색을 0으로
    return rgb(h, s, v)
for g in sys.argv[1:]:
    out = pathlib.Path(g) / 'art/px/fx'; out.mkdir(parents=True, exist_ok=True)
    for name, seed in PICK.items(): save(fix(load(SRC / f'{name}_s{seed}.png')), out / f'{name}.png')
    print('fx', len(PICK), '→', out)
