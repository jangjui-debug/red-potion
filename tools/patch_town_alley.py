#!/usr/bin/env python3
"""마을 서쪽 골목 바닥(talley): 민무늬 황토 면 → 들판 흙길 조각(마른 흙·자갈길)을 섞어 굽는다(맵 점검 2026-12-08).
여러 번 돌려도 안전. usage: patch_town_alley.py <game dir>"""
import sys, pathlib
f = pathlib.Path(sys.argv[1]) / 'js/game.js'; s = f.read_text()
if "k === 'talley' && PX.fieldTile" in s: print('already: town alley'); sys.exit(0)
A = "    if (k === 'ttraining' && PX.fieldTile(g, 'trampled', fieldVariant(i,j), sx + 32, sy + 16)) return;\n"
if A not in s: print('못 찾음: town alley'); sys.exit(0)
B = A + "    if (k === 'talley' && PX.fieldTile(g, patchNoise(i, j, 563) < .55 ? 'dry_mud' : 'gravel_road', fieldVariant(i,j), sx + 32, sy + 16)) return;\n"
f.write_text(s.replace(A, B, 1)); print('OK: town alley')
