#!/usr/bin/env python3
"""늪·설림의 길(plank_road, ice_road): 민무늬 황토 띠 → 들판 흙길 조각(바퀴 자국·흙길·자갈길·마른 흙)과 가장자리 섞기(맵 점검 2026-12-08).
여러 번 돌려도 안전. usage: patch_region_roads.py <game dir>"""
import sys, pathlib
f = pathlib.Path(sys.argv[1]) / 'js/game.js'; s = f.read_text()
if "raw==='plank_road' || raw==='ice_road'" in s: print('already: region roads'); sys.exit(0)
A = "        const kind = raw === 'rocky2' ? 'gravel_grass' : PX_FLOOR[raw] || raw;\n"
if A not in s: print('못 찾음: region roads'); sys.exit(0)
B = A + ("        if (patchy && (raw==='plank_road' || raw==='ice_road')) {   // 길도 타일 시트의 흙길 줄로\n"
         "          const road=FIELD_PATCHES.road;\n"
         "          return {kind:road[Math.min(road.length-1,Math.floor(patchNoise(i,j,509)*road.length))],family:'road'};\n"
         "        }\n")
f.write_text(s.replace(A, B, 1)); print('OK: region roads')
