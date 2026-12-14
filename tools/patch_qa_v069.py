#!/usr/bin/env python3
"""화면 검사 수정(마을 입구 위치, 던전 벽 여백, 마을 그림 미리 불러오기). 여러 번 돌려도 같은 결과.
사용: python3 tools/patch_qa_v069.py <game 폴더>"""
import sys, io
G = sys.argv[1]
def patch(path, pairs):
    s = io.open(G + '/' + path, encoding='utf-8').read(); o = s
    for old, new in pairs:
        if new in s: continue
        # 이미 들어가 있는 함수를 다른 작업이 고쳐 쓴 경우(v0.90 사고: 함수 안에 한 번 더 끼워 넣어짐) 다시 넣지 않는다
        # v1.12: preloadTown 줄을 다른 작업이 고쳐 쓴 경우(castle/ 추가) 다시 넣지 않는다
        if 'const preloadTown' in new and 'const preloadTown' in s: continue
        if 'function keepOffWalls' in new and 'function keepOffWalls(e, r)' in s and 'function keepDungeonActorsOffWalls()' in s: continue
        if old not in s: raise SystemExit('못 찾음: ' + path + ' :: ' + old[:60])
        s = s.replace(old, new, 1)
    if s != o: io.open(G + '/' + path, 'w', encoding='utf-8').write(s)
    print(path, '바뀜' if s != o else '그대로')

# 1) 마을: 말 거는 자리를 그림의 문 앞으로
patch('js/data.js', [
  ("{ id: 'depot', name: '물약 창고', at: [6.5, 8.5], opens: 'depot' }", "{ id: 'depot', name: '물약 창고', at: [6.6, 7.6], opens: 'depot' }"),
  ("{ id: 'treasury', name: '돈창고', at: [9.5, 5.6], opens: 'treasury' }", "{ id: 'treasury', name: '돈창고', at: [11.6, 3.0], opens: 'treasury' }"),
  ("{ id: 'towerDoor', name: '지역 탑 입구', at: [22.5, 5.6], opens: 'tower' }", "{ id: 'towerDoor', name: '지역 탑 입구', at: [24.5, 5.6], opens: 'tower' }"),
  ("{ id: 'smith', name: '대장장이', at: [21.5, 17.5], opens: 'build', npc: true }", "{ id: 'smith', name: '대장장이', at: [23.4, 19.6], opens: 'build', npc: true }"),
  ("{ id: 'shopFront', name: '물약 본점', at: [18.5, 21.5], opens: 'shop' }", "{ id: 'shopFront', name: '물약 본점', at: [20.5, 23.6], opens: 'shop' }"),
  ("{ id: 'alch', name: '연금술사', at: [21.5, 23.5], opens: 'alchemy', npc: true }", "{ id: 'alch', name: '연금술사', at: [21.4, 24.9], opens: 'alchemy', npc: true }"),
])

# 2) 던전: 몸이 벽 그림에 겹치지 않게 벽에서 한 뼘 띄운다 (판정은 그대로 중심점, 매 프레임 밀어내기만)
patch('js/game.js', [
  ("  const walkable = (x, y) => Number.isFinite(x) && Number.isFinite(y) && walkTile(Math.floor(x), Math.floor(y));\n",
   "  const walkable = (x, y) => Number.isFinite(x) && Number.isFinite(y) && walkTile(Math.floor(x), Math.floor(y));\n"
   "  // v0.69 던전 벽 여백: 서 있는 칸은 그대로 두고, 옆 칸이 벽이면 몸 반지름만큼 안쪽으로 민다.\n"
   "  function keepOffWalls(e, r) {\n"
   "    if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.y)) return;\n"
   "    const i = Math.floor(e.x), j = Math.floor(e.y);\n"
   "    if (!walkTile(i, j)) return;\n"
   "    const fx = e.x - i, fy = e.y - j;\n"
   "    const left = fx < r && !walkTile(i - 1, j), right = fx > 1 - r && !walkTile(i + 1, j);\n"
   "    const up = fy < r && !walkTile(i, j - 1), down = fy > 1 - r && !walkTile(i, j + 1);\n"
   "    if (left) e.x = i + r; else if (right) e.x = i + 1 - r;\n"
   "    if (up) e.y = j + r; else if (down) e.y = j + 1 - r;\n"
   "    if (left || right || up || down) return;\n"
   "    // 모서리만 벽인 경우: 덜 파고든 쪽으로 민다\n"
   "    const sx = fx < r ? -1 : fx > 1 - r ? 1 : 0, sy = fy < r ? -1 : fy > 1 - r ? 1 : 0;\n"
   "    if (!sx || !sy || walkTile(i + sx, j + sy)) return;\n"
   "    const px = sx < 0 ? r - fx : fx - (1 - r), py = sy < 0 ? r - fy : fy - (1 - r);\n"
   "    if (px < py) e.x = sx < 0 ? i + r : i + 1 - r; else e.y = sy < 0 ? j + r : j + 1 - r;\n"
   "  }\n"
   "  function keepDungeonActorsOffWalls() {\n"
   "    const p = S.p;\n"
   "    if (!p.dead) keepOffWalls(p, .34);\n"
   "    for (const s of S.skels) keepOffWalls(s, .3);\n"
   "    const party = escortParty();\n"
   "    if (party) for (const a of guildMembers(party)) keepOffWalls(a, .32);\n"
   "    for (const m of S.mons) if (!m.dead && !m.charging && !m.bossProp) keepOffWalls(m, m.bodySize === 'l' ? .4 : .32);\n"
   "  }\n"),
  ("    if (S.cave) {\n      if (p.dead) exitCave(true);\n      else updateDungeon(dt);\n    }\n",
   "    if (S.cave) {\n      if (p.dead) exitCave(true);\n      else { updateDungeon(dt); if (S.cave && curMapRegion === 'cave') keepDungeonActorsOffWalls(); }\n    }\n"),
])

# 3) 마을 건물 그림을 처음부터 불러 둔다 (처음 볼 때 임시 그림이 잠깐 보이던 것)
patch('js/art_px.js', [
  ("  const materials = ['', 'lv1_stake/', 'lv2_log/', '', 'lv4_fort/', 'lv5_iron/'];\n",
   "  // v0.69: 마을 건물·훈련장 그림은 처음 볼 때 임시 그림이 보이지 않게 미리 불러 둔다.\n"
   "  const preloadTown = () => { for (const key of optional.keys()) if (key.startsWith('town/')) lookup(key); };\n"
   "  if (typeof setTimeout === 'function') setTimeout(preloadTown, 0);\n"
   "  const materials = ['', 'lv1_stake/', 'lv2_log/', '', 'lv4_fort/', 'lv5_iron/'];\n"),
])

# 4) 검사: 벽 모퉁이 시험 자리를 벽 여백 안쪽으로 (여백 때문에 0.23칸 자리에는 아무도 서지 않는다)
patch('tools/v062-fight.js', [
  ("const a=[x+.77,y+(s===1?.77:.23)],b=[x+1.23,y+(s===1?1.23:-.23)];",
   "const a=[x+.6,y+(s===1?.6:.4)],b=[x+1.4,y+(s===1?1.4:-.4)];   // v0.69: 벽 여백(0.34) 안쪽 자리로"),
])
