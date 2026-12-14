#!/usr/bin/env python3
"""잠긴 들판 경계 울타리: 가로대를 칸마다 수평으로 그려 계단처럼 보이던 것을 울타리 방향대로 비스듬히 잇는다(맵 점검 2026-12-08).
여러 번 돌려도 안전. usage: patch_boundary_fence.py <game dir>"""
import sys, pathlib
f = pathlib.Path(sys.argv[1]) / 'js/game.js'; s = f.read_text()
if 'railDir' in s: print('already: boundary fence'); sys.exit(0)
A = "      for (const [x, y] of [[hi, t], [t, hi], [lo, t], [t, lo]]) {\n        const [sx, sy] = toScreen(x, y);\n        if (sx < -24 || sy < -36 || sx > VW + 24 || sy > VH + 24) continue;"
B = "      for (const [x, y, railDir] of [[hi, t, -1], [t, hi, 1], [lo, t, -1], [t, lo, 1]]) {\n        const [sx, sy] = toScreen(x, y);\n        if (sx < -24 || sy < -36 || sx > VW + 24 || sy > VH + 24) continue;"
C = """        if (t % 1 === 0 && postH > 3) {
          cx.fillStyle = P.woodSh || P.woodDk; cx.fillRect(sx - 16 + tilt, Math.round(sy - 7 + drop), 32, 2);
          cx.fillStyle = P.wood; cx.fillRect(sx - 16 + tilt, Math.round(sy - 7 + drop), 32, 1);
          cx.fillStyle = P.woodSh || P.woodDk; cx.fillRect(sx - 16 + tilt, Math.round(sy - 4 + drop), 32, 1);
        }"""
D = """        if (postH > 3 && t + .5 < hi) {   // 다음 기둥까지 울타리 방향대로 비스듬한 가로대 두 줄
          for (let k = 0; k < 16; k += 4) {
            const rx = sx + (railDir < 0 ? -k - 4 : k) + tilt, ry = Math.round(sy + k / 2 + drop);
            cx.fillStyle = P.woodSh || P.woodDk; cx.fillRect(rx, ry - 7, 4, 2); cx.fillRect(rx, ry - 4, 4, 1);
            cx.fillStyle = P.wood; cx.fillRect(rx, ry - 7, 4, 1);
          }
        }"""
if A not in s or C not in s: print('못 찾음: boundary fence'); sys.exit(0)
f.write_text(s.replace(A, B, 1).replace(C, D, 1)); print('OK: boundary fence')
