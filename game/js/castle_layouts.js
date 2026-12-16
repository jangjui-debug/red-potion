// 새 성 설계 1부(외곽): docs/design/설계_새성_1부_외곽_안티.md 의 표를 데이터로 옮긴 것(2026-12-16).
// 좌표는 성벽 북서 바깥 모서리 칸이 (0,0)인 로컬 칸. x가 커지면 동쪽, y가 커지면 남쪽. rect = [x0, y0, x1, y1](끝 칸 포함).
// 지금 본성(38×38)은 건드리지 않는다. 이 표는 시험판(js/castle_lab.js)이 읽고, 나중에 본편이 같은 표를 읽게 한다.
(() => {
  'use strict';
  const slot = (id, name, rect, kind, unlockLv) => ({ id, name, rect, kind, unlockLv });
  window.CASTLE_LAYOUTS = {
    rect46x36: {
      name: '직사각형 46×36',
      // 내성은 서쪽 뒤로 물려 동문~내성 깊이 24칸(설계 질문 1의 추천 답). 한가운데로 바꾸려면 keep.x 만 16으로.
      bounds: { w: 46, h: 36, wallThick: 2, outerMargin: 8, keep: { x: 7, y: 11, w: 14, h: 14, gate: [20, 17, 20, 18] } },
      // 성벽 단계 1~5: 문·내성문 내구도, 목책·말뚝 내구도(0 = 아직 없음)
      wall: { gateHp: [360, 490, 650, 820, 1000], keepGateHp: [240, 330, 440, 500, 850], palisadeHp: [0, 0, 240, 440, 660], towerRange: [.10, .15, .22, .28, .35] },
      gates: [
        { id: 'east', name: '동문', rect: [44, 16, 45, 19], hpMul: 1, portcullis: true,
          // 옹성: 2단계에 생김. 안마당에 가두고 동문이 받는 피해 -25%. 입구는 정면 2칸.
          barbican: { unlockLv: 2, rect: [46, 13, 49, 22], yard: [46, 15, 48, 20], mouth: [49, 17, 49, 18], dmgReduce: .25 } },
        { id: 'north', name: '북문', rect: [22, 0, 23, 1], hpMul: 1, portcullis: true },
        { id: 'south', name: '남문', rect: [22, 34, 23, 35], hpMul: 1, portcullis: true },
        { id: 'west', name: '서문', rect: [0, 17, 1, 18], hpMul: 1.35, portcullis: false },   // 통철갑 뒷문: 내리닫이 대신 내구도 +35%
      ],
      // 바깥으로 1칸 튀어나온 탑: 모서리 망루 4(3×3), 치 16(2×2 — 문 양옆 주포대 포함)
      bastions: [
        { type: 'corner', rect: [-1, -1, 1, 1] }, { type: 'corner', rect: [44, -1, 46, 1] }, { type: 'corner', rect: [44, 34, 46, 36] }, { type: 'corner', rect: [-1, 34, 1, 36] },
        ...[8, 15, 29, 36].flatMap(x => [{ type: 'chi', rect: [x, -1, x + 1, 0] }, { type: 'chi', rect: [x, 35, x + 1, 36] }]),
        ...[7, 14, 20, 27].flatMap(y => [{ type: 'chi', rect: [45, y, 46, y + 1] }, { type: 'chi', rect: [-1, y, 0, y + 1] }]),
      ],
      // 바깥 3겹(성벽에서의 거리, 칸). 동문 옹성 앞은 2칸 불룩하게 밀려 나간다(bulge).
      outerLayers: [
        { layer: 1, type: 'stakes', dist: [7, 8], unlockLv: 2, slow: .30, dotPct: .03, gap: { east: [15, 20], north: [21, 24], south: [21, 24], west: [16, 19] } },
        { layer: 2, type: 'moat', dist: [4, 6], unlockLv: 1, cost: 6 /* 길찾기 비용: 설계서 2.8로는 절반이 도랑으로 건너서 올림 */, slow: .50, vuln: .20, bridge: { east: [16, 19], north: [22, 23], south: [22, 23], west: [17, 18] } },
        { layer: 3, type: 'palisade', dist: [3, 3], unlockLv: 3 },
      ],
      bulge: [46, 12, 47, 23],
      // 무리가 뭉쳐 터지는 자리(표시·측정용)
      killZones: [
        { id: 1, name: '동문 다리·목책 앞', rect: [50, 16, 53, 19] }, { id: 2, name: '동문 옹성 안마당', rect: [46, 15, 48, 20] },
        { id: 3, name: '북문 다리', rect: [22, -6, 23, -3] }, { id: 4, name: '남문 다리', rect: [22, 38, 23, 41] }, { id: 5, name: '서문 다리', rect: [-6, 17, -3, 18] },
      ],
      // 방어 자리 30곳. kind: tower(모서리 망루) · munru(문루) · wall_heavy(주포대·옹성) · wall_chi(돌출 치) · outer_ground(바깥 보루)
      // 27·28은 설계서 좌표(49..50)가 옹성 앞벽과 겹쳐 목책 선(50..51)으로 한 칸 옮겼다.
      slotKinds: {
        tower: { name: '탑 위', allow: ['catapult', 'ballista', 'archer', 'magic'], note: '사거리 +10~30%' },
        munru: { name: '문루', allow: ['oil', 'herb', 'magic', 'archer'], note: '피해·회복 +25%, 장판 +0.6칸' },
        wall_heavy: { name: '주포대·옹성', allow: ['archer', 'ballista', 'saw', 'magic', 'catapult', 'oil'], note: '덩치·병기 +15%' },
        wall_chi: { name: '돌출 치', allow: ['archer', 'ballista', 'saw', 'magic', 'catapult'], note: '관통 +3, 사다리 적 +20%' },
        outer_ground: { name: '바깥 보루', allow: ['oil', 'herb', 'saw', 'archer', 'magic'], note: '공속 +20%, 맞으면 멈춤' },
      },
      defenseSlots: [
        slot(1, '북동 대망루', [44, -1, 46, 1], 'tower', 1), slot(2, '남동 대망루', [44, 34, 46, 36], 'tower', 1),
        slot(3, '북서 망루', [-1, -1, 1, 1], 'tower', 1), slot(4, '남서 망루', [-1, 34, 1, 36], 'tower', 1),
        slot(5, '동문 대문루', [44, 17, 45, 18], 'munru', 1), slot(6, '북문 소문루', [22, 0, 23, 1], 'munru', 1),
        slot(7, '남문 소문루', [22, 34, 23, 35], 'munru', 1), slot(8, '서문 암문루', [0, 17, 1, 18], 'munru', 1),
        slot(9, '동문 북측 주포대', [45, 14, 46, 15], 'wall_heavy', 1), slot(10, '동문 남측 주포대', [45, 20, 46, 21], 'wall_heavy', 1),
        slot(11, '동문 옹성 북포대', [48, 13, 49, 14], 'wall_heavy', 2), slot(12, '동문 옹성 남포대', [48, 21, 49, 22], 'wall_heavy', 2),
        slot(13, '서문 북측 주포대', [-1, 14, 0, 15], 'wall_heavy', 2), slot(14, '서문 남측 주포대', [-1, 20, 0, 21], 'wall_heavy', 2),
        slot(15, '동북 돌출 치', [45, 7, 46, 8], 'wall_chi', 2), slot(16, '동남 돌출 치', [45, 27, 46, 28], 'wall_chi', 2),
        slot(17, '북서 외곽 치', [8, -1, 9, 0], 'wall_chi', 4), slot(18, '북동 외곽 치', [36, -1, 37, 0], 'wall_chi', 4),
        slot(19, '북문 서측 치', [15, -1, 16, 0], 'wall_chi', 3), slot(20, '북문 동측 치', [29, -1, 30, 0], 'wall_chi', 3),
        slot(21, '남서 외곽 치', [8, 35, 9, 36], 'wall_chi', 4), slot(22, '남동 외곽 치', [36, 35, 37, 36], 'wall_chi', 4),
        slot(23, '남문 서측 치', [15, 35, 16, 36], 'wall_chi', 3), slot(24, '남문 동측 치', [29, 35, 30, 36], 'wall_chi', 3),
        slot(25, '서북 돌출 치', [-1, 7, 0, 8], 'wall_chi', 5), slot(26, '서남 돌출 치', [-1, 27, 0, 28], 'wall_chi', 5),
        slot(27, '동문 다리 북보루', [50, 14, 51, 15], 'outer_ground', 1), slot(28, '동문 다리 남보루', [50, 20, 51, 21], 'outer_ground', 1),
        slot(29, '북문 다리 전초보루', [24, -3, 25, -2], 'outer_ground', 3), slot(30, '남문 다리 전초보루', [24, 37, 25, 38], 'outer_ground', 3),
      ],
      maxActiveTowers: 14,   // 폰 성능: 동시에 쏘는 포대 상한
      // ── 2부(성 안쪽 방어): docs/design/설계_새성_2부_성안_안티.md ──
      // 건물이 들어갈 블록 A~F(3부 전에는 가건물 상자)와 고정 돌 받침. 전부 못 지나가는 칸. cut = 블록에서 파낸 마당·막다른 주머니.
      innerBlocks: [
        { id: 'A', type: 'block', rect: [34, 4, 41, 15], cut: [[39, 14, 41, 15], [35, 13, 36, 15]] },
        { id: 'B', type: 'block', rect: [34, 20, 41, 31], cut: [[39, 20, 41, 21], [35, 20, 36, 22]] },
        { id: 'C', type: 'block', rect: [25, 4, 31, 15] }, { id: 'D', type: 'block', rect: [25, 20, 31, 31] },
        { id: 'E', type: 'block', rect: [7, 4, 20, 7] }, { id: 'F', type: 'block', rect: [7, 28, 20, 31] },
        { id: 'chicane_e', type: 'stone', rect: [37, 16, 38, 17] }, { id: 'chicane_w', type: 'stone', rect: [28, 18, 29, 19] },   // 중앙 대로를 4칸 → 2칸 S자로
        { id: 'cross_n', type: 'stone', rect: [23, 6, 24, 7] }, { id: 'cross_s', type: 'stone', rect: [23, 28, 24, 29] },         // 횡단 대로 받침(설계서에 좌표가 없어 길목 34·35 옆으로 잡음)
        { id: 'plinth_n', type: 'stone', rect: [23, 13, 24, 14] }, { id: 'plinth_s', type: 'stone', rect: [23, 21, 24, 22] },     // 내성 광장 양날개 석대(자리 47·48)
        { id: 'baffle_w', type: 'stone', rect: [4, 15, 5, 20] },                                                                   // 서문 안쪽 격벽
      ],
      // 길목에 놓는 것: 살아 있는 동안 길찾기에 flowCost 칸만큼 돌아가는 값으로 더해진다(무한 벽이 아님 → 다 막아도 가장 약한 곳을 부수러 간다)
      // walls = 본채에 붙은 한 줄 돌담(유인 포켓 옆) — 낮은 덧벽 조각으로 그린다. extras = 본채 그림이 덮지 않는 칸에 놓는 조각(지붕 포대 받침 돌 노대, 낮은 처마 덧채)
      // art = 그림 조각 이름, artRect = 그 그림이 덮는 바닥(정면 = 남쪽 면). 그림이 없는 건물과 artRect 밖 칸은 색 상자로 그린다
      // 건물 11기(3부 + 보충). rect = 본채 바닥, unlockLv = 그 성벽 단계부터 세워짐(그 전에는 돌담 안 생활 마당), h = 높이(칸), roof = 지붕 색(빨강 금지)
      buildings: [
        { id: 'shop', name: '물약 상점', block: 'A', rect: [34, 10, 41, 15], door: [40, 13], unlockLv: 1, h: 1.25, roof: '#3f7f7a', roofSlot: 49, art: 'b_shop', artRect: [34, 10, 41, 12], walls: [[34, 13, 34, 15]], extras: [{ art: 'b_annex', rect: [37, 13, 41, 13] }, { art: 'b_platform', rect: [37, 14, 38, 15] }] },
        { id: 'trade', name: '종족 교역소', block: 'A', rect: [34, 4, 41, 8], door: [41, 6], unlockLv: 3, h: 1.3, roof: '#5d6a78', lot: '좌판 마당', art: 'b_trade', artRect: [34, 4, 41, 8] },
        { id: 'forge', name: '대장간', block: 'B', rect: [34, 20, 41, 24], door: [40, 22], unlockLv: 1, h: 1.1, roof: '#4a4f58', roofSlot: 50, art: 'b_forge', artRect: [34, 22, 41, 24], walls: [[34, 20, 34, 21]], extras: [{ art: 'b_platform', rect: [37, 20, 38, 21] }] },   // 새 대장간 그림(동쪽 정면, codex17)은 깊이 2.8칸이라 y22 줄까지 덮는다(거기 있던 덧채는 뺌)
        { id: 'barracks', name: '수비대 병영', block: 'B', rect: [34, 25, 41, 27], door: [41, 26], unlockLv: 2, h: 1.25, roof: '#566270', lot: '연병장', art: 'b_barracks', artRect: [34, 25, 41, 27] },   // 주인 12-16: 병영 그림이 적재함을 가려서 둘의 자리를 바꿈(병영이 대장간 바로 남쪽, 적재함이 블록 남쪽 끝)
        { id: 'guild', name: '길드 본부', block: 'C', rect: [25, 10, 31, 15], door: [31, 15], unlockLv: 1, h: 1.5, roof: '#2f4266', roofSlot: 51, art: 'b_guild', artRect: [25, 10, 31, 15] },
        { id: 'alchemy', name: '연금술 가마방', block: 'D', rect: [25, 20, 31, 25], door: [31, 20], unlockLv: 1, h: 1.15, roof: '#4d7f6a', roofSlot: 52, art: 'b_alchemy', artRect: [25, 22, 31, 25], extras: [{ art: 'b_platform', rect: [25, 20, 26, 21] }, { art: 'b_annex', rect: [27, 20, 31, 20] }, { art: 'b_annex', rect: [27, 21, 31, 21] }] },
        { id: 'command', name: '방어 지휘소', block: 'E', rect: [12, 4, 20, 7], door: [19, 7], unlockLv: 1, h: 1.5, roof: '#59606b', art: 'b_command', artRect: [12, 4, 20, 7] },
        { id: 'homes', name: '구출 주민 숙소', block: 'F', rect: [11, 28, 20, 31], door: [19, 28], unlockLv: 2, h: 1.25, roof: '#6a7280', lot: '텃밭', art: 'b_homes', artRect: [11, 28, 20, 31] },
        { id: 'well', name: '생명의 우물', block: 'keep', rect: [13, 17, 14, 18], unlockLv: 1, h: .5, roof: '#3f8f8a', art: 'b_well', artRect: [13, 17, 14, 18] },
        { id: 'depot_priv', name: '개인 물약 야적장', block: 'keep', rect: [9, 12, 18, 15], unlockLv: 1, yard: true },
        { id: 'depot_pub', name: '공용 물약 야적장', block: 'keep', rect: [9, 20, 18, 23], unlockLv: 3, yard: true },
        { id: 'armory', name: '무기 적재함', block: 'B', rect: [34, 28, 41, 31], door: [41, 30], unlockLv: 1, yard: true },
      ],
      yardH: .45,
      // ── 침공 물결(4부, 안티 설계 그대로 · 전부 첫 값). 주인 12-16 '추천대로': 돌아와서 [방어전 시작]을 눌러야 시작, 도발 호출은 ±1단계, 약탈 20%·상한, 3단계부터 대장, 던전 과포화도 같은 위협도 게이지에.
      // 시험판 1걸음은 raids 의 물결·방향·마릿수와 거구 비율만 쓴다(파쇄·원거리·약탈·대장은 아직 무리로 나옴)
      // 1. 흐름장 가중치 프로필 (딱 2개만 유지)
      flowProfiles: {
        main:   { road: 1.0, trap: 1.8, barricade: 22.0, chainLocked: 35.0, gateMul: 1.0 },
        breach: { road: 1.0, trap: 1.4, barricade:  4.0, chainLocked:  6.0, gateMul: 0.5 }
      },
      
      // 2. 적 역할 6종 정의 (기준: baseHp=40, baseSpd=3.5)
      enemyRoles: {
        swarm:    { hpMul: 1.0,  spdMul: 1.00, slots: 1, flow: 'main',   ai: 'melee',        sprites: { E:'goblin', W:'orc_warrior', N:'skeleton', S:'wolf' } },
        brute:    { hpMul: 10.0, spdMul: 0.63, slots: 2, flow: 'main',   ai: 'melee',        slowRes: 0.5, sprites: { E:'ogre', W:'ogre', N:'ghoul_big', S:'bear' } },
        breacher: { hpMul: 1.5,  spdMul: 1.10, slots: 1, flow: 'breach', ai: 'struct_burst', structMul: 3.5, suicideDmg: 120, sprites: { E:'bomber', W:'siege_crew', N:'bomber', S:'boar' } },
        ranged:   { hpMul: 0.8,  spdMul: 0.86, slots: 1, flow: 'main',   ai: 'stop_shoot',   range: 5.5, fireInterval: 1.4, checkTick: 15, sprites: { E:'sling_goblin', W:'orc_jav', N:'skel_archer', S:'sling_goblin' } },
        raider:   { hpMul: 1.2,  spdMul: 1.40, slots: 1, flow: 'main',   ai: 'looter',       bldgDps: 25, bellPullMul: 1.5, sprites: { E:'wolf_rider', W:'wolf_rider', N:'wraith', S:'wild_dog' } },
        boss:     { hpMul: 40.0, hpMul5: 52.0, spdMul: 0.50, slots: 5,   flow: 'main',       ai: 'gate_slam', knockImmune: true, chargeSec: 1.8, slamR: 1.75, slamDmg: 250, slamDmg5: 320, auraR: 5, auraSpd: 0.15, shockR: 8, shockDmg: 20 }
      },
      
      // 3. 단계별 침공 물결 표 (raids[1..5])
      // gate: 'E'|'N'|'S'|'W' 또는 판 시작 시 N/S 중 대칭 치환되는 'SIDE1'|'SIDE2'
      raids: {
        timing: { burstSec: 3, burstRatio: 0.25, overlapSec: 20, overlapAliveRatio: 0.25, clearRestSec: 5, warnLeadSec: 12, maxActiveEnemies: 260 },
        suicideSplash: .15, towerFirst: 'breacher',   // 10부 1차(주인 12-16 '추천대로'): 자폭이 옆 아군에게 주는 비율 .25 → .15, 포대는 사거리 안 폭탄병(파쇄병)을 먼저 쏜다(단추 없이 항상)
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
                                { gate: 'N', delay: 0, count: 35,  mix: { swarm: 0.55, breacher: 0.15, raider: 0.30 } }] },   // 13부 안 B: 서문 → 북문(자폭이 되는 문)
            { dur: 14, groups: [{ gate: 'W', delay: 0, count: 30,  mix: { swarm: 0.60, raider: 0.40 } },
                                { gate: 'E', delay: 4, count: 100, mix: { swarm: 0.62, brute: 0.10, breacher: 0.18, ranged: 0.10 } }] },
            { dur: 16, groups: [{ gate: 'E', delay: 0, count: 80,  mix: { swarm: 0.51, brute: 0.10, breacher: 0.14, ranged: 0.13, raider: 0.12 }, boss: 'mid' },   // 13부 안 B(주인 12-16): 마지막 물결은 대장 + 자폭병이 같이 온다
                                { gate: 'N', delay: 0, count: 40,  mix: { swarm: 0.65, brute: 0.10, ranged: 0.13, raider: 0.12 } },
                                { gate: 'S', delay: 0, count: 40,  mix: { swarm: 0.65, brute: 0.10, ranged: 0.13, raider: 0.12 } }] }
          ]
        },
        5: {
          reward: { tokens: 18, gold: 2500, raceMat: 18, scroll: 2, lootCap: 250 },
          waves: [
            { dur: 13, groups: [{ gate: 'E', delay: 0, count: 100, mix: { swarm: 0.68, brute: 0.08, breacher: 0.10, ranged: 0.14 } },
                                { gate: 'N', delay: 0, count: 50,  mix: { swarm: 0.70, brute: 0.08, breacher: 0.08, ranged: 0.14 } }] },
            { dur: 14, groups: [{ gate: 'S', delay: 0, count: 90,  mix: { swarm: 0.62, brute: 0.08, breacher: 0.10, raider: 0.20 }, boss: 'mid' },   // 주인 12-16(5부 질문 1): 5단계는 중간 물결에도 중형 대장 1기
                                { gate: 'W', delay: 0, count: 80,  mix: { swarm: 0.62, brute: 0.08, breacher: 0.10, raider: 0.20 } }] },
            { dur: 15, groups: [{ gate: 'N', delay: 0, count: 35,  mix: { swarm: 0.60, raider: 0.40 } },
                                { gate: 'S', delay: 0, count: 35,  mix: { swarm: 0.60, raider: 0.40 } },
                                { gate: 'E', delay: 4, count: 110, mix: { swarm: 0.68, brute: 0.12, breacher: 0.10, ranged: 0.10 } }] },
            { dur: 18, groups: [{ gate: 'E', delay: 0, count: 100, mix: { swarm: 0.56, brute: 0.08, breacher: 0.12, ranged: 0.12, raider: 0.12 }, boss: 'high' },   // 13부 질문 2(주인 12-16): 마지막 물결 동문 자폭병 10~14%
                                { gate: 'N', delay: 0, count: 40,  mix: { swarm: 0.63, brute: 0.08, breacher: 0.05, ranged: 0.12, raider: 0.12 } },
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
      allies: { guards: [6, 8, 11, 14, 18], guardHp: 170, guardDmg: 10, guardEvery: .8, guardEngage: 3,
        hero: { hp: 420, dmg: 24, every: .45, reach: 1.6, cleave: 6, engage: 8, speed: 4.5, leash: 4.5, potions: 300, heal: 6, sip: 8, home: [23, 16.6] } },   // sip: 초당 마시는 병 수(연타)
      lastStand: { line: 26, need: 15, gatesDown: 2, atkSpeed: .2, dmgReduce: .15, barrel: { at: [21.5, 15.5], radius: 4, freeEvery: 3 } },   // 성 안 x ≤ 26 에 15마리 또는 외성문 2곳 완파
      scorch: { hp: [300, 400, 500, 600, 700], perMob: 1.5, roofSlow: .3 },   // 블록 옆을 지나는 몹 1마리당 초당 1.5. 0이 되면 그 판 동안 지붕 자리 공격 속도 -30%
      backDoor: [7, 17, 7, 18],   // 내성 서쪽 아군 전용 뒷문(자리만 — 아군 이동은 다음에)
      innerDevices: {
        barricade: { name: '바리케이드', hp: [320, 320, 320, 480, 640], flowCost: 22, reflect: 10, unlockLv: 1 },
        chain: { name: '사슬문', hp: [540, 540, 540, 750, 960], flowCost: 35, reflect: 0, unlockLv: 3, toggleCool: [8, 8, 8, 8, 5] },   // 화면 단추로 여닫음(열면 그냥 지나감)
        trap: { name: '덫판', unlockLv: 1, slow: .55, dps: 12, bigPct: .04, flowCost: 1.8 },                                // 안 부서짐. 둔화 + 출혈(덩치는 최대 체력 %)
        bell: { name: '미끼 종', unlockLv: 2, radius: 6, ring: 12, cool: 12, need: 5, blast: 2.5, blastDmg: 25, stun: 1.2 },   // 가까운 무리를 종 쪽으로 끌어들인 뒤 충격파
      },
      innerKinds: {
        choke: { name: '대로 길목', allow: ['barricade', 'chain'], note: '길을 막아 무리를 돌린다' },
        alley_trap: { name: '골목 바닥', allow: ['trap', 'bell'], note: '덫판(둔화·출혈) · 미끼 종(끌어들임)' },
        plaza_plinth: { name: '시가지 석대', allow: ['ballista', 'archer', 'magic', 'oil'], note: '눈높이 직사' },
        roof_perch: { name: '건물 지붕', allow: ['archer', 'magic'], note: '안전한 고지대' },
        keep_wall: { name: '내성 담장', allow: ['archer', 'ballista', 'magic', 'oil'], note: '최후 보루' },
      },
      // 성 안 자리 26곳(31~56). 49·50은 설계서 좌표(34..35)가 막다른 주머니와 겹쳐 37..38로 옮겼다.
      innerSlots: [
        slot(31, '동문 안마당 차단목', [37, 18, 38, 19], 'choke', 1), slot(32, '중앙 대로 서단목', [28, 16, 29, 17], 'choke', 1),
        slot(33, '내성문 정면 방패목', [21, 17, 22, 18], 'choke', 1), slot(34, '북문 횡단로 차단목', [21, 6, 22, 7], 'choke', 2),
        slot(35, '남문 횡단로 차단목', [21, 28, 22, 29], 'choke', 2), slot(36, '동문 남순찰 차단목', [42, 22, 43, 23], 'choke', 3),
        slot(37, '북순찰 사잇길 유도목', [30, 2, 31, 3], 'choke', 3), slot(38, '서문 북협로 차단목', [4, 13, 5, 14], 'choke', 4),
        slot(39, '동문 안마당 덫자리', [40, 17, 41, 18], 'alley_trap', 1), slot(40, '북측 막다른 유인포켓', [35, 13, 36, 14], 'alley_trap', 2),
        slot(41, '남측 막다른 유인포켓', [35, 21, 36, 22], 'alley_trap', 2), slot(42, '북측 사잇길 함정판', [32, 9, 33, 10], 'alley_trap', 3),
        slot(43, '남측 사잇길 함정판', [32, 25, 33, 26], 'alley_trap', 3), slot(44, '내성 남순환로 함정판', [13, 25, 14, 26], 'alley_trap', 4),
        slot(45, '대로 동측 시케인 석대', [37, 16, 38, 17], 'plaza_plinth', 1), slot(46, '대로 서측 시케인 석대', [28, 18, 29, 19], 'plaza_plinth', 2),
        slot(47, '내성 광장 북익 석대', [23, 13, 24, 14], 'plaza_plinth', 3), slot(48, '내성 광장 남익 석대', [23, 21, 24, 22], 'plaza_plinth', 3),
        slot(49, '동북 앞블록 지붕', [37, 14, 38, 15], 'roof_perch', 2), slot(50, '동남 앞블록 지붕', [37, 20, 38, 21], 'roof_perch', 2),
        slot(51, '동북 뒷블록 지붕', [25, 14, 26, 15], 'roof_perch', 4), slot(52, '동남 뒷블록 지붕', [25, 20, 26, 21], 'roof_perch', 4),
        slot(53, '내성 동북 견갑 포대', [19, 11, 20, 12], 'keep_wall', 1), slot(54, '내성 동남 견갑 포대', [19, 23, 20, 24], 'keep_wall', 1),
        slot(55, '내성 서북 후방 망대', [7, 11, 8, 12], 'keep_wall', 5), slot(56, '내성 서남 후방 망대', [7, 23, 8, 24], 'keep_wall', 5),
      ],
    },
  };
})();
// <castle-parts-meta> tools/castle_parts_build.py 가 쓴다. 조각 이름 → [x, y, 너비, 높이, 그릴 너비(칸 배수), 앞 모서리 가로 위치(덩어리 조각만)]
window.CASTLE_PARTS = {"file":"art/px/dir_astra/castle_parts.png","tw":96,"parts":{"b_trade":[0,0,593,520,6.182,0.647],"b_homes":[595,0,668,492,6.954,0.719],"b_command":[1265,0,614,473,6.401,0.703],"b_guild":[0,522,567,450,5.902,0.593],"b_alchemy":[569,522,514,435,5.352,0.654],"b_forge":[1085,522,518,415,5.398,0.741],"b_barracks":[0,974,515,406,5.369,0.745],"tower":[517,974,259,403,2.7,0.501],"tower_crack":[778,974,259,402,2.7,0.501],"b_shop":[1039,974,536,399,5.587,0.716],"gate_big_broken":[1577,974,278,362,2.9,0.733],"gate_big":[0,1382,278,361,2.9,0.733],"gate_small":[280,1382,168,261,1.75,0.71],"gate_small_broken":[450,1382,168,261,1.75,0.71],"chi":[620,1382,192,249,2.0,0.497],"chi_crack":[814,1382,192,247,2.0,0.497],"wall_back_crack":[1008,1382,192,239,2.0,0.575],"wall_back":[1202,1382,192,236,2.0,0.583],"wall_back_plain":[1396,1382,192,236,2.0,0.583],"wall_back_moss":[1590,1382,192,236,2.0,0.582],"wall_back_post":[1784,1382,192,236,2.0,0.584],"b_well":[0,1745,191,231,1.992,0.502],"b_annex":[193,1745,285,223,2.973,0.841],"dock_awning":[480,1745,192,223,2.0,0.5],"gate_small_back":[674,1745,168,212,1.75,0.576],"gate_small_back_broken":[844,1745,168,211,1.75,0.576],"wall_back_ruin":[1014,1745,192,210,2.0,0.562],"dock_flag":[1208,1745,100,210,1.04,0.481],"dock_crane":[1310,1745,144,200,1.499,0.667],"wall":[1456,1745,192,194,2.0,0.509],"wall_crack":[1650,1745,192,194,2.0,0.508],"b_platform":[1844,1745,192,194,2.0,0.5],"portcullis":[0,1978,96,180,1.0],"wall_ruin":[98,1978,192,174,2.0,0.509],"rack_spear":[292,1978,96,174,1.0,0.5],"rack_greatsword":[390,1978,97,170,1.006,0.497],"outpost":[489,1978,192,163,2.0,0.498],"mid":[683,1978,192,156,2.0,0.509],"rack_desk":[877,1978,97,156,1.006,0.497],"dock_desk":[976,1978,97,149,1.006,0.497],"rack_armor":[1075,1978,96,148,1.0,0.5],"rack_shield":[1173,1978,97,125,1.006,0.497],"low":[1272,1978,192,115,2.0,0.51],"low_crack":[1466,1978,192,115,2.0,0.508],"pal":[1660,1978,115,112,1.2],"pal_broken":[1777,1978,115,111,1.2],"low_ruin":[0,2160,192,109,2.0,0.507],"yard4":[194,2160,87,100,0.906,0.552],"rack_sword":[283,2160,97,96,1.006,0.497],"pal_corner":[382,2160,130,95,1.35],"rack_empty":[514,2160,97,93,1.012,0.494],"barb_crack":[613,2160,120,92,1.25],"barb":[735,2160,120,91,1.25],"yard3":[857,2160,89,91,0.926,0.54],"dock_cart":[948,2160,106,91,1.106,0.452],"yard2":[1056,2160,94,86,0.975,0.513],"barb_pillar":[1152,2160,58,82,0.6],"barb_pillar2":[1212,2160,58,82,0.6],"rack_belt":[1272,2160,96,82,1.0,0.5],"barb_corner":[1370,2160,154,79,1.6],"mount":[1526,2160,96,68,1.0,0.494],"yard1":[1624,2160,93,68,0.969,0.516],"stake":[1719,2160,77,63,0.8],"yard0":[1798,2160,97,56,1.006,0.497],"g_moat":[1897,2160,96,49,1.0,0.502],"g_moat_edge":[0,2271,96,49,1.0,0.503],"g_bridge":[98,2271,96,49,1.0,0.502],"g_floor":[196,2271,96,49,1.0,0.503],"g_road":[294,2271,96,49,1.0,0.503],"g_stake":[392,2271,96,49,1.0,0.5],"stake_broken":[490,2271,58,42,0.6]}};
// </castle-parts-meta>
