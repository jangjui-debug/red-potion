#!/usr/bin/env python3
"""붙은 몬스터 자동 공격: 한 번 싸움을 시작한 뒤(최근 rejoin초 안)에는, 이동을 멈췄을 때
사거리 안에 붙어 있는 몬스터를 다시 누르지 않아도 친다. 연속 사냥이 꺼져 있으면 안 한다. 여러 번 돌려도 안전."""
import sys, pathlib
root = pathlib.Path(sys.argv[1])
def sub(path, old, new, label):
    f = root / path; s = f.read_text()
    if new in s: print('already:', label); return
    if old not in s: print('못 찾음:', label); return
    f.write_text(s.replace(old, new, 1)); print('OK:', label)
sub('js/data.js', "const CHAIN = { range: 4 };", "const CHAIN = { range: 4, rejoin: 6, reach: .35 };", 'chain data')
OLD = """      if (p.haul) {
        if (p.tech.barrel) rollBarrel(p,dt);"""
NEW = """      // 붙은 몬스터 자동 공격: 싸우던 중이면 멈춰 섰을 때 사거리 안 몬스터를 이어서 친다
      if (p.target && !p.target.dead) p.fightT = S.t;
      else if (!p.target && !p.moving && !p.moveTo && !p.talkTo && !sequence && p.chain !== false && !p.dead && p.castT <= 0 &&
          p.fightT != null && S.t - p.fightT < D.CHAIN.rejoin && !safeTown(p))
        p.target = nearestMon(p, playerRange(p) + D.CHAIN.reach, m => !m.dead && (!inTown(m.x, m.y) || m.outerIntruder || m.intruder) && !m.asleep) || null;
""" + OLD
# v1.94부터 코덱스가 이 덩어리를 두 단추 모드 조건과 함께 본체에 넣었다. 이미 있으면 다시 넣지 않는다(중복 삽입 방지).
if 'p.fightT' in (root/'js/game.js').read_text(): print('already: auto melee (본체 포함)')
else: sub('js/game.js', OLD, NEW, 'auto melee')
