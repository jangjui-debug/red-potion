#!/bin/zsh
# 안티그라비티: 새 성 설계 13부 — 3·4단계 뒤집힘 분석. 2026-12-16 주인: '안티에게 1번부터 순서대로 시켜'(2번).
cd /Volumes/Workspace/게임작업/rpg/붉은물약 || exit 1
rm -f /tmp/_agy_castle13.done
source tools/_agy_common.sh
~/.local/bin/agy --model gemini-4-carbon-high -p "$COMMON

새 성 시험판에 네가 10부에서 준 밸런스 1차 7개와 2차 5개(덫판 제외)를 넣고 시드 1~10을 돌렸다. 결과: 1~5단계 막은 횟수 10 · 10 · 7 · 10 · 3 / 10. 문제는 3단계(7/10)가 4단계(10/10)보다 잘 뚫린다는 것이다. 네 목표 곡선(3단계 75%, 4단계 60%, 5단계 45%)과 비교하면 3단계는 얼추 맞지만 4단계가 너무 쉽고 5단계는 아직 어렵다. 아래 실제 수치와 시드별 기록으로 원인을 분석하라. 너는 코드를 볼 수 없으므로 필요한 줄을 그대로 붙인다.

===== 시험판 실제 수치 =====
[3·4단계 물결 표]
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

[구조물 내구(1~5단계)]
wall: { gateHp: [360, 490, 650, 820, 1000], keepGateHp: [240, 330, 440, 560, 700], palisadeHp: [0, 0, 240, 440, 660], towerRange: [.10, .15, .22, .28, .35] },
[아군]
allies: { guards: [6, 8, 11, 14, 18], guardHp: 170, guardDmg: 10, guardEvery: .8, guardEngage: 3,
[최후 방어선]
lastStand: { line: 26, need: 15, gatesDown: 2, atkSpeed: .2, dmgReduce: .15, barrel: { at: [21.5, 15.5], radius: 4, freeEvery: 3 } },   // 성 안 x ≤ 26 에 15마리 또는 외성문 2곳 완파
[안쪽 장치]
barricade: { name: '바리케이드', hp: [320, 320, 320, 480, 640], flowCost: 22, reflect: 10, unlockLv: 1 },
chain: { name: '사슬문', hp: [540, 540, 540, 750, 960], flowCost: 35, reflect: 0, unlockLv: 3, toggleCool: [8, 8, 8, 8, 5] },   // 화면 단추로 여닫음(열면 그냥 지나감)
[적 역할]
swarm:    { hpMul: 1.0,  spdMul: 1.00, slots: 1, flow: 'main',   ai: 'melee',        sprites: { E:'goblin', W:'orc_warrior', N:'skeleton', S:'wolf' } },
brute:    { hpMul: 10.0, spdMul: 0.63, slots: 2, flow: 'main',   ai: 'melee',        slowRes: 0.5, sprites: { E:'ogre', W:'ogre', N:'ghoul_big', S:'bear' } },
breacher: { hpMul: 1.5,  spdMul: 1.10, slots: 1, flow: 'breach', ai: 'struct_burst', structMul: 3.5, suicideDmg: 120, sprites: { E:'bomber', W:'siege_crew', N:'bomber', S:'boar' } },
ranged:   { hpMul: 0.8,  spdMul: 0.86, slots: 1, flow: 'main',   ai: 'stop_shoot',   range: 5.5, fireInterval: 1.4, checkTick: 15, sprites: { E:'sling_goblin', W:'orc_jav', N:'skel_archer', S:'sling_goblin' } },
raider:   { hpMul: 1.2,  spdMul: 1.40, slots: 1, flow: 'main',   ai: 'looter',       bldgDps: 25, bellPullMul: 1.5, sprites: { E:'wolf_rider', W:'wolf_rider', N:'wraith', S:'wild_dog' } },
boss:     { hpMul: 40.0, hpMul5: 65.0, spdMul: 0.50, slots: 5,   flow: 'main',       ai: 'gate_slam', knockImmune: true, chargeSec: 1.8, slamR: 1.75, slamDmg: 250, slamDmg5: 320, auraR: 5, auraSpd: 0.15, shockR: 8, shockDmg: 20 }
[물결 타이밍·자폭]
timing: { burstSec: 3, burstRatio: 0.25, overlapSec: 20, overlapAliveRatio: 0.25, clearRestSec: 5, warnLeadSec: 12, maxActiveEnemies: 260 },
suicideSplash: .15, towerFirst: 'breacher',   // 10부 1차(주인 12-16 '추천대로'): 자폭이 옆 아군에게 주는 비율 .25 → .15, 포대는 사거리 안 폭탄병(파쇄병)을 먼저 쏜다(단추 없이 항상)
[시드별 결과 — 지금 값(10부 1차+2차 적용 뒤). gateDown 은 그 문이 부서진 시각(초), lastStand 는 최후 방어선이 발동한 시각, breachHits 는 파쇄병이 구조물을 친 횟수]
lv3 seed1 held 115s kill 360/360 gateDown {'east':18.2} suicides 15 breachHits 15 guardsLost 0 heroDown - lastStand - potions 255
lv3 seed2 breach 94s kill 350/360 gateDown {'north':74.7,'east':74.9,'south':80.8} suicides 16 breachHits 16 guardsLost 0 heroDown - lastStand 75.0 potions 17
lv3 seed3 held 109s kill 360/360 gateDown {'east':64.6,'south':93.3,'north':100.2} suicides 14 breachHits 14 guardsLost 0 heroDown - lastStand 93.3 potions 195
lv3 seed4 held 106s kill 360/360 gateDown {'east':67.6,'south':76.6} suicides 8 breachHits 9 guardsLost 2 heroDown - lastStand 76.6 potions 155
lv3 seed5 held 97s kill 360/360 gateDown {'east':65.2,'north':73.9} suicides 14 breachHits 14 guardsLost 1 heroDown - lastStand 74.0 potions 136
lv3 seed6 breach 88s kill 340/360 gateDown {'east':13.5,'north':74.6} suicides 12 breachHits 12 guardsLost 0 heroDown - lastStand 74.7 potions 13
lv3 seed7 held 102s kill 360/360 gateDown {'east':67.8,'south':75.8,'north':79.5} suicides 13 breachHits 15 guardsLost 3 heroDown - lastStand 75.9 potions 194
lv3 seed8 held 109s kill 360/360 gateDown {'east':72.3,'north':83.5} suicides 13 breachHits 13 guardsLost 2 heroDown - lastStand 83.6 potions 155
lv3 seed9 breach 100s kill 351/360 gateDown {'east':73.0,'south':73.9} suicides 10 breachHits 11 guardsLost 2 heroDown - lastStand 74.0 potions 138
lv3 seed10 held 107s kill 360/360 gateDown {'north':69.4,'east':69.5,'south':80.9} suicides 11 breachHits 11 guardsLost 4 heroDown - lastStand 69.6 potions 161
lv4 seed1 held 156s kill 520/520 gateDown {'east':86.0,'south':133.2,'north':141.2} suicides 21 breachHits 94 guardsLost 1 heroDown - lastStand 133.2 potions 149
lv4 seed2 held 156s kill 520/520 gateDown {'east':84.3,'south':132.0,'north':143.8} suicides 26 breachHits 108 guardsLost 1 heroDown - lastStand 132.0 potions 233
lv4 seed3 held 167s kill 520/520 gateDown {'east':83.3} suicides 20 breachHits 102 guardsLost 0 heroDown - lastStand - potions 245
lv4 seed4 held 155s kill 520/520 gateDown {'east':83.1,'south':108.6,'west':124.0,'north':144.4} suicides 25 breachHits 105 guardsLost 2 heroDown - lastStand 108.7 potions 225
lv4 seed5 held 168s kill 520/520 gateDown {'east':77.6,'north':149.3} suicides 22 breachHits 61 guardsLost 0 heroDown - lastStand 149.3 potions 239
lv4 seed6 held 154s kill 520/520 gateDown {'east':86.2,'west':130.7,'south':130.8,'north':132.5} suicides 26 breachHits 72 guardsLost 2 heroDown - lastStand 130.7 potions 172
lv4 seed7 held 159s kill 520/520 gateDown {'east':84.3,'south':89.2} suicides 21 breachHits 100 guardsLost 3 heroDown - lastStand 89.2 potions 230
lv4 seed8 held 163s kill 520/520 gateDown {'east':79.7} suicides 21 breachHits 32 guardsLost 0 heroDown - lastStand - potions 197
lv4 seed9 held 151s kill 520/520 gateDown {'south':83.6,'east':84.4} suicides 16 breachHits 94 guardsLost 2 heroDown - lastStand 84.4 potions 214
lv4 seed10 held 176s kill 520/520 gateDown {'east':68.4,'north':169.3} suicides 20 breachHits 91 guardsLost 0 heroDown - lastStand 169.4 potions 324
===== 끝 =====

참고 사실:
- '졌다(breach)'의 조건은 안쪽 문(내성문)이 부서지는 것이다. 바깥 문이 부서져도 판은 계속된다.
- 3·4단계 모두 거의 매번 동문이 60~86초쯤에 부서진다. 3단계에서 진 시드(2, 6, 9)는 88~100초에 끝났고, 물약 소모가 13~138병으로 이긴 판(136~255병)보다 적다(영웅이 덜 싸웠거나 다른 곳에 있었다는 뜻일 수 있다).
- 영웅(자동 조작)은 물약 300병을 들고 시작하고, 한 번도 쓰러지지 않았다(heroDown 없음).
- 자폭은 동문·북문으로 온 파쇄병만 한다. 서문·남문 파쇄병은 살아서 계속 친다(그래서 4단계의 breachHits 가 훨씬 많다).
- 포대는 사거리 안 파쇄병을 먼저 쏜다. 한 번에 최대 14개 포대만 쏜다.
- 주인 원칙: 물량 난전, 시원시원하게, 시스템 먼저 밸런스는 나중에 한꺼번에. 지금은 '첫 표'를 다듬는 정도만 한다.

과제 — '새 성 설계 13부: 3단계·4단계 뒤집힘 분석'을 써라.
1. 원인 가설 3~5개: 각 가설을 위 숫자로 뒷받침하라(예: 3단계 마지막 물결의 대장, 3단계 내성문 440 대 4단계 560, 수비대 11 대 14, 목책 240 대 440, 3단계 2물결이 북·남 동시에 약탈병 18%를 보내는 구성, 최후 방어선 발동 조건 등). 가설마다 '맞다면 어떤 기록이 보여야 하는지'를 적어라.
2. 가설을 가르는 실험 6~8개: Claude가 시뮬레이션에서 값 하나만 바꿔 돌릴 실험(바꿀 값, 기대 결과, 판정 기준). 시드 1~10 고정.
3. 권장 조정안 2가지: (안 A) 3단계를 조금 쉽게 + 4단계를 조금 어렵게, (안 B) 4·5단계만 손보기. 각 안의 '지금 값 → 제안 값' 표(손잡이 5개 이하)와 기대 막음 횟수.
4. 5단계(3/10)를 목표 45% 근처로 올릴 추가 손잡이 3개(지금 값 → 제안 값, 근거 식).
5. 시드별 기록에서 더 찍어야 할 통계 5개(원인을 가리는 데 필요한 것 — 예: 내성문이 받은 피해의 출처별 합계).
6. 주인이 정해야 할 질문 2개(각각 추천 답)." < /dev/null > docs/design/설계_새성_13부_뒤집힘분석_안티.md 2> /tmp/_agy_castle13.log
echo "DONE $?" > /tmp/_agy_castle13.done
