#!/bin/zsh
# 안티그라비티: 새 성 설계 10부 — 밸런스 첫 표. 2026-12-16 주인: '1번부터 순서대로 시켜줘'(2번).
cd /Volumes/Workspace/게임작업/rpg/붉은물약 || exit 1
rm -f /tmp/_agy_castle10.done
source tools/_agy_common.sh
~/.local/bin/agy --model gemini-4-carbon-high -p "$COMMON

네가 설계한 새 성 1~9부가 승인됐고, 시험판(독립 시뮬레이션)에 침공이 구현돼 있다. 주인은 '시스템 먼저, 밸런스는 나중에 한꺼번에'라는 원칙이지만, 폭탄병 자폭 규칙을 넣은 뒤 5단계가 지나치게 어려워져서 지금 '밸런스 첫 표'를 한 번 잡아 두려 한다. 너는 코드를 볼 수 없으므로 시험판의 실제 수치를 아래에 붙인다(코드에서 그대로 뽑은 줄이라 일부는 설명 없이 이름만 있다).

===== 시험판 실제 수치 =====
[성문·성벽·목책 내구]
wall: { gateHp: [360, 490, 620, 750, 880], keepGateHp: [180, 245, 310, 375, 440], palisadeHp: [0, 0, 220, 380, 540], towerRange: [.10, .15, .20, .20, .30] },
[포탑·방어 자리 종류]
trap: { name: '덫판', unlockLv: 1, slow: .55, dps: 12, bigPct: .04, flowCost: 1.8 },                                // 안 부서짐. 둔화 + 출혈(덩치는 최대 체력 %)
[적 기본 수치]
// 2. 적 역할 6종 정의 (기준: baseHp=40, baseSpd=3.5)
[적 역할]
enemyRoles: {
        swarm:    { hpMul: 1.0,  spdMul: 1.00, slots: 1, flow: 'main',   ai: 'melee',        sprites: { E:'goblin', W:'orc_warrior', N:'skeleton', S:'wolf' } },
        brute:    { hpMul: 10.0, spdMul: 0.63, slots: 2, flow: 'main',   ai: 'melee',        slowRes: 0.5, sprites: { E:'ogre', W:'ogre', N:'ghoul_big', S:'bear' } },
        breacher: { hpMul: 1.5,  spdMul: 1.20, slots: 1, flow: 'breach', ai: 'struct_burst', structMul: 3.5, suicideDmg: 180, sprites: { E:'bomber', W:'siege_crew', N:'bomber', S:'boar' } },
        ranged:   { hpMul: 0.8,  spdMul: 0.86, slots: 1, flow: 'main',   ai: 'stop_shoot',   range: 5.5, fireInterval: 1.4, checkTick: 15, sprites: { E:'sling_goblin', W:'orc_jav', N:'skel_archer', S:'sling_goblin' } },
        raider:   { hpMul: 1.2,  spdMul: 1.40, slots: 1, flow: 'main',   ai: 'looter',       bldgDps: 25, bellPullMul: 1.5, sprites: { E:'wolf_rider', W:'wolf_rider', N:'wraith', S:'wild_dog' } },
        boss:     { hpMul: 40.0, hpMul5: 80.0, spdMul: 0.50, slots: 5,   flow: 'main',       ai: 'gate_slam', knockImmune: true, chargeSec: 1.8, slamR: 1.75, slamDmg: 250, slamDmg5: 400, auraR: 5, auraSpd: 0.15, shockR: 8, shockDmg: 20 }
      },
      
      // 3. 단계별 침공 물결 표 (raids[1..5])
      // gate: 'E'|'N'|'S'|'W' 또는 판 시작 시 N/S 중 대칭 치환되는 'SIDE1'|'SIDE2'
      raids: {
        timing: { burstSec: 3, burstRatio: 0.35, overlapSec: 20, overlapAliveRatio: 0.25, clearRestSec: 5, warnLeadSec: 12, maxActiveEnemies: 260 },
        suicideSides: ['east', 'north'],   // 이 문으로 온 파쇄병은 구조물에 닿으면 자폭(6부: 동 고블린 폭탄병·북 폭탄 해골). 서·남(오크 공성조·멧돼지)은 살아서 계속 부순다 — 주인 12-16 '추천대로'(6부 질문 3)
        1: {
          reward: { tokens: 3, gold: 300, raceMat: 4, scroll: 0, lootCap: 80 },
          waves: [
           
[단계별 물결]
raids: {
        timing: { burstSec: 3, burstRatio: 0.35, overlapSec: 20, overlapAliveRatio: 0.25, clearRestSec: 5, warnLeadSec: 12, maxActiveEnemies: 260 },
        suicideSides: ['east', 'north'],   // 이 문으로 온 파쇄병은 구조물에 닿으면 자폭(6부: 동 고블린 폭탄병·북 폭탄 해골). 서·남(오크 공성조·멧돼지)은 살아서 계속 부순다 — 주인 12-16 '추천대로'(6부 질문 3)
        1: {
          reward: { tokens: 3, gold: 300, raceMat: 4, scroll: 0, lootCap: 80 },
          waves: [
            { dur: 10, groups: [{ gate: 'E', delay: 0, count: 80,  mix: { swarm: 1.00 } }] },
            { dur: 12, groups: [{ gate: 'E', delay: 0, count: 100, mix: { swarm: 0.94, brute: 0.06 } }] }
          ]
        },
        2: {
          reward: { tokens: 5, gold: 600, raceMat: 6, scroll: 0, lootCap: 120 },
          waves: [
            { dur: 10, groups: [{ gate: 'E',     delay: 0, count: 70,  mix: { swarm: 0.86, ranged: 0.14 } }] },
            { dur: 11, groups: [{ gate: 'SIDE1', delay: 0, count: 90,  mix: { swarm: 0.84, brute: 0.06, breacher: 0.10 } }] },
            { dur: 13, groups: [{ gate: 'E',     delay: 0, count: 75,  mix: { swarm: 0.80, brute: 0.08, ranged: 0.12 } },
                                { gate: 'SIDE1', delay: 0, count: 25,  mix: { swarm: 0.80, brute: 0.08, ranged: 0.12 } }] }
          ]
        },
        3: {
          reward: { tokens: 8, gold: 1000, raceMat: 9, scroll: 1, lootCap: 160 },
          waves: [
            { dur: 12, groups: [{ gate: 'E',     delay: 0, count: 100, mix: { swarm: 0.75, breacher: 0.10, ranged: 0.15 } }] },
            { dur: 13, groups: [{ gate: 'N',     delay: 0, count: 60,  mix: { swarm: 0.70, brute: 0.06, ranged: 0.06, raider: 0.18 } },
                                { gate: 'S',     delay: 0, count: 60,  mix: { swarm: 0.70, brute: 0.06, ranged: 0.06, raider: 0.18 } }] },
            { dur: 15, groups: [{ gate: 'E',     delay: 0, count: 100, mix: { swarm: 0.68, brute: 0.08, breacher: 0.10, ranged: 0.14 }, boss: 'mid' },
                                { gate: 'SIDE1', delay: 0, count: 40,  mix: { swarm: 0.68, brute: 0.08, breacher: 0.10, ranged: 0.14 } }] }
          ]
        },
        4: {
          reward: { tokens: 12, gold: 1600, raceMat: 13, scroll: 1, lootCap: 200 },
          waves: [
            { dur: 12, groups: [{ gate: 'E', delay: 0, count: 80,  mix: { swarm: 0.70, brute: 0.05, breacher: 0.10, ranged: 0.15 } },
                                { gate: 'N', delay: 0, count: 30,  mix: { swarm: 0.70, brute: 0.05, breacher: 0.10, ranged: 0.15 } }] },
            { dur: 13, groups: [{ gate: 'S', delay: 0, count: 85,  mix: { swarm: 0.65, brute: 0.05, breacher: 0.10, raider: 0.20 } },
                                { gate: 'W', delay: 0, count: 35,  mix: { swarm: 0.55, breacher: 0.15, raider: 0.30 } }] },
            { dur: 14, groups: [{ gate: 'W', delay: 0, count: 30,  mix: { swarm: 0.60, raider: 0.40 } },
                                { gate: 'E', delay: 4, count: 100, mix: { swarm: 0.62, brute: 0.10, breacher: 0.18, ranged: 0.10 } }] },
            { dur: 16, groups: [{ gate: 'E', delay: 0, count: 80,  mix: { swarm: 0.65, brute: 0.10, ranged: 0.13, raider: 0.12 }, boss: 'mid' },
                                { gate: 'N', delay: 0, count: 40,  mix: { swarm: 0.65, brute: 0.10, ranged: 0.13, raider: 0.12 } },
                                { gate: 'S', delay: 0, count: 40,  mix: { swarm: 0.65, brute: 0.10, ranged: 0.13, raider: 0.12 } }] }
          ]
        },
        5: {
          reward: { tokens: 18, gold: 2500, raceMat: 18, scroll: 2, lootCap: 250 },
          waves: [
            { dur: 13, groups: [{ gate: 'E', delay: 0, count: 100, mix: { swarm: 0.66, brute: 0.08, breacher: 0.12, ranged: 0.14 } },
                                { gate: 'N', delay: 0, count: 50,  mix: { swarm: 0.66, brute: 0.08, breacher: 0.12, ranged: 0.14 } }] },
            { dur: 14, groups: [{ gate: 'S', delay: 0, count: 90,  mix: { swarm: 0.62, brute: 0.08, breacher: 0.10, raider: 0.20 }, boss: 'mid' },   // 주인 12-16(5부 질문 1): 5단계는 중간 물결에도 중형 대장 1기
                                { gate: 'W', delay: 0, count: 80,  mix: { swarm: 0.62, brute: 0.08, breacher: 0.10, raider: 0.20 } }] },
            { dur: 15, groups: [{ gate: 'N', delay: 0, count: 35,  mix: { swarm: 0.60, raider: 0.40 } },
                                { gate: 'S', delay: 0, count: 35,  mix: { swarm: 0.60, raider: 0.40 } },
                                { gate: 'E', delay: 4, count: 110, mix: { swarm: 0.60, brute: 0.12, breacher: 0.18, ranged: 0.10 } }] },
            { dur: 18, groups: [{ gate: 'E', delay: 0, count: 100, mix: { swarm: 0.62, brute: 0.08, breacher: 0.06, ranged: 0.12, raider: 0.12 }, boss: 'high' },
                                { gate: 'N', delay: 0, count: 40,  mix: { swarm: 0.62, brute: 0.08, breacher: 0.06, ranged: 0.12, raider: 0.12 } },
                                { gate: 'S', delay: 0, count: 40,  mix: { swarm: 0.62, brute: 0.08, breacher: 0.06, ranged: 0.12, raider: 0.12 } },
                                { gate: 'W', delay: 0, count: 40,  mix: { swarm: 0.62, brute: 0.08, breacher: 0.06, ranged: 0.12, raider: 0.12 } }] }
          ]
        }
      },   // 본채가 아닌 블록 칸(부속 마당·쪽문 통로·아직 안 세운 터)의 돌담 높이
      // 무기 적재함(3부 보충 나 부): 블록 B 남쪽 끝(병영 앞) 노천 무기고 — 처음엔 대장간과 병영 사이였으나 병영 그림에 가려 자리를 바꿈. 거치대 18칸, 좋은 것부터 북동쪽 줄에. 위 6개만 빛기둥
      weaponDepot: { court: [34, 28, 41, 31], storageCap: 18, zeroWeight: true, maxBeams: 6,
        rackRows: [{ y: 28, cols: [40, 39, 38, 37, 36, 35] }, { y: 30, cols: [40, 39, 38, 37, 36, 35] }, { y: 31, cols: [40, 39, 38, 37, 36, 35] }],
        beamSpecs: [{ minEnh: 4, w: .12, h: 1.2, col: '#B8E8FF' }, { minEnh: 7, w: .24, h: 1.9, col: '#38D4FF' }, { minEnh: 10, w: .36, h: 2.7, col: '#FFD040' }],   // w·h 는 칸 너비의 배수
        specialGlow: '#48F0D8', garrisonArmBonus: { normalBase: .01, specialBase: .02, perEnh: .01, maxTotal: .45 } },
      // 물약 야적장(3부 보충): 내성 안마당 북쪽 = 개인, 남쪽 = 공용. 받침대 32칸에 상자가 0~4단, 뒷줄부터 물결처럼 찬다(96단 = 만재)
      potionDepots: [
        { id: 'priv', name: '개인 물약 야적장', palletRect: [9, 12, 16, 15], dockRect: [17, 12, 18, 15], rowOrder: [12, 13, 14, 15], rowTierCaps: [4, 3, 3, 2], colOrder: [16, 15, 14, 13, 12, 11, 10, 9],
          visualCap: 9600, hardCap: 12000, stageAt: [0, 1, 801, 2401, 4801, 9601], lootTarget: [17, 15], unlockLv: 1 },
        { id: 'pub', name: '공용 물약 야적장', palletRect: [9, 20, 16, 23], dockRect: [17, 20, 18, 23], rowOrder: [21, 22, 23, 20], rowTierCaps: [4, 3, 3, 2], colOrder: [16, 15, 14, 13, 12, 11, 10, 9],
          visualCap: 4800, hardCap: 6000, stageAt: [0, 1, 401, 1201, 2401, 4801], lootTarget: [17, 20], unlockLv: 3 },
      ],
      depotStages: ['빈 마당', '초도 비축', '야적 성황', '군수 집결', '만재 요새', '과적 넘침'],
      rationLink: 1000,   // 두 야적장 합이 이보다 적으면 배급통 공짜 물약이 절반(3병에 1병 → 6병에 1병)
      // 성 안 3걸음: 수비대·기사, 내성 앞 최후 결전, 비상 물약 배급통, 건물 '그을림'(전부 첫 값)
      allies: { guards: [6, 8, 10, 12, 14], guardHp: 140, guardDmg: 10, guardEvery: .8, guardEngage: 3,
        hero: { hp: 420, dmg: 24, every: .45, reach: 1.6, cleave: 6, engage: 8, speed: 4.5, le
[아군]
allies: { guards: [6, 8, 10, 12, 14], guardHp: 140, guardDmg: 10, guardEvery: .8, guardEngage: 3,
        hero: { hp: 420, dmg: 24, every: .45, reach: 1.6, cleave: 6, engage: 8, speed: 4.5, leash: 4.5, potions: 300, heal: 6, sip: 8, home: [23, 16.6] } },   // sip: 초당 마시는 병 수(연타)
      lastStand: { line: 26, need: 15, gatesDown: 2, atkSpeed: .2, dmgReduce: .15, barrel: { at: [21.5, 15.5], radius: 4, freeEvery: 3 } },   // 성 안 x ≤ 26 에 15마리 또는 외성문 2곳 완파
      scorch: { hp: [300, 400, 500, 600, 700], perMob: 1.5, roof
===== 끝 =====

측정 결과(시드 7, 수비대·영웅 있음, 포탑은 단계별 기본 배치):
- 자폭 규칙 넣기 전: 1~5단계 모두 막음. 5단계는 143초에 끝.
- 자폭 규칙(동문·북문으로 온 파쇄병이 구조물에 닿으면 180 피해를 주고 죽음, 1.8칸 안 아군에게 25%) 넣은 뒤: 1~4단계는 59 / 99 / 111 / 175초에 막음. 5단계는 91초에 뚫림(720마리 중 375마리가 나온 시점).
- 한 번에 살아 있는 적 한도는 260마리.

주인이 이미 정한 것(바꾸지 말 것): 몹은 항상 대량 무리(물량 난전), 맞으며 버티고 치고받는 전투, 답답하지 않게 시원시원하게. 졌을 때 야적장 물약의 20%를 약탈당하되 단계별 상한 80~250병. [도발 호출]은 ±1단계(윗단계는 보상 +35%). 3단계부터 마지막 물결에 대장, 5단계는 대장 둘. 자폭은 동문·북문만. 거치대 방어 보너스 +24%(강화 안 한 제작 장비 6개면 최대 +45%).

과제 — '새 성 설계 10부: 밸런스 첫 표'를 써라. 숫자는 위 실제 수치를 기준으로 '지금 값 → 제안 값'으로 적고, 근거 식을 한 줄씩 붙여라.
1. 진단: 5단계가 뚫리는 원인을 위 수치로 계산해 보여라(파쇄병 수 × 자폭 피해 대 성문·목책 내구, 초당 몇 마리가 닿는지 등). 계산에 필요한 값이 위에 없으면 '없음'이라고 쓰고 가정을 밝혀라.
2. 목표 곡선: 단계별로 '기본 장비·기본 포탑인 플레이어가 막을 확률'과 '끝나는 시간', '성문 남은 내구 비율', '물약 소모량'의 목표를 표로.
3. 손잡이 표: 건드릴 수치 10~15개(자폭 피해, 파쇄병 비율, 문·목책 내구, 포탑 피해·사거리, 수비대 수, 대장 체력 등)를 '지금 값 → 제안 값 → 기대 효과'로. 한꺼번에 바꾸지 말고 적용 순서(1차·2차)를 나눠라.
4. 5단계 물결 표 고친 안: 물결별 수·구성·문을 다시 적어라. 총 수는 600~720 사이를 지켜라.
5. 자폭을 막는 플레이어 수단: 이미 있는 방어 자리(목책, 해자, 궁수 탑, 옹성, 바리케이드 등)로 폭탄병을 닿기 전에 잡게 하는 방법 3가지와 각 수치.
6. 보상 대 위험: 단계별 보상(토큰·골드·종족 재료·주문서)과 약탈 상한이 위험에 맞는지 평가하고 고칠 값.
7. 검증 계획: Claude가 시뮬레이션으로 돌려 볼 실험 8개(시드 수, 바꿀 값, 통과 기준). 시드는 최소 10개를 쓰게 하라.
8. 나중으로 미룰 것 5개(지금 정하면 안 되는 이유와 함께).
9. 주인이 정해야 할 질문 3개(각각 추천 답)." < /dev/null > docs/design/설계_새성_10부_밸런스첫표_안티.md 2> /tmp/_agy_castle10.log
echo "DONE $?" > /tmp/_agy_castle10.done
