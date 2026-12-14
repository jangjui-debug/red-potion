#!/usr/bin/env python3
"""내성(안쪽 성벽)의 민무늬 띠와 정면만 보는 아치를 돌 성벽·돌 성문 그림으로(맵 점검 2026-12-08).
먼저 make_inner_wall.py 가 그림을 만든다. 여러 번 돌려도 안전. usage: patch_inner_wall.py <game dir>"""
import sys, pathlib, subprocess
root = pathlib.Path(sys.argv[1]); here = pathlib.Path(__file__).parent
subprocess.run([sys.executable, str(here/'make_inner_wall.py'), str(root), '26', '22'], check=True)
def sub(path, old, new, label, mark):
    f = root / path; s = f.read_text()
    if mark in s: print('already:', label); return
    if old not in s: print('못 찾음:', label); return
    f.write_text(s.replace(old, new, 1)); print('OK:', label)
sub('js/art_px.js', "  optional.set('castle/inner_arch',[64,88]);",
    "  optional.set('castle/inner_arch',[64,88]);\n  optional.set('castle/inner_wall_ne',[31,82]);\n  optional.set('castle/inner_wall_nw',[32,82]);\n"
    "  for (const side of ['east','south','west','north']) optional.set('castle/inner_gate_'+side,[72,124]);", 'anchors', "castle/inner_wall_ne")
OLD = "    if (drawPocketJoint(it,x,y,h,slope)) {cx.restore();return;}\n"
NEW = """    // 맵 점검 2026-12-08: 민무늬 띠 대신 낮은 돌 성벽 그림. 문 탑이 덮는 칸은 그리지 않는다.
    const wallKey='castle/inner_wall_'+(it.vertical ? 'ne' : 'nw');
    if (PX.has(wallKey)) {
      const underGate=it.pillar || it.corner && !it.brazierCorner && it.along===12;
      cx.restore();
      if (!(underGate && PX.has('castle/inner_gate_'+it.side) && wallOf().innerGates[it.side].hp)) PX.draw(cx,wallKey,x,y,alpha);
      return;
    }
""" + OLD
sub('js/game.js', OLD, NEW, 'inner wall sprite', "const wallKey='castle/inner_wall_'")
sub('js/game.js', "      PX.draw(cx,arch ? 'castle/inner_arch' : 'castle/inner_brazier_pillar_lit',x,y,alpha,face);",
    "      const gateKey=arch && PX.has('castle/inner_gate_'+it.side) ? 'castle/inner_gate_'+it.side : null;   // 벽과 같은 방향의 돌 문\n"
    "      if (gateKey) {   // 바깥 성문과 같은 규칙: 동·남은 좌우 뒤집고, 벽 기울기에 맞춰 살짝 기울인다\n        const backSide=it.side==='north' || it.side==='west', lean=it.side==='east' || it.side==='west' ? -1 : 1;\n        cx.save(); cx.translate(x,y); if (!PX.preciseGateSlope) cx.transform(1,lean*(.5-34/96),0,1,0,0);\n        PX.draw(cx,gateKey,0,0,alpha,backSide ? 1 : -1); cx.restore();\n      } else PX.draw(cx,arch ? 'castle/inner_arch' : 'castle/inner_brazier_pillar_lit',x,y,alpha,face);", 'inner gate sprite', "const gateKey=arch")

# 먼저 넣었던 한 줄짜리(방향 규칙 없음)를 새 규칙으로 바꾼다
sub('js/game.js', "      PX.draw(cx,gateKey || (arch ? 'castle/inner_arch' : 'castle/inner_brazier_pillar_lit'),x,y,alpha,gateKey ? 1 : face);",
    "      if (gateKey) {   // 바깥 성문과 같은 규칙: 동·남은 좌우 뒤집고, 벽 기울기에 맞춰 살짝 기울인다\n        const backSide=it.side==='north' || it.side==='west', lean=it.side==='east' || it.side==='west' ? -1 : 1;\n        cx.save(); cx.translate(x,y); if (!PX.preciseGateSlope) cx.transform(1,lean*(.5-34/96),0,1,0,0);\n        PX.draw(cx,gateKey,0,0,alpha,backSide ? 1 : -1); cx.restore();\n      } else PX.draw(cx,arch ? 'castle/inner_arch' : 'castle/inner_brazier_pillar_lit',x,y,alpha,face);", 'inner gate direction', "const backSide=it.side")
