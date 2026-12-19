// 붉은 물약 — 수치 데이터 (밸런스/밸런스_v1_코덱스.md 기준)
window.DATA = (() => {
  'use strict';

  // 주인공 생성 화면에 쓰는 계열과 무기. 키는 저장에 쓰는 기존 직업 ID다.
  const WEAPON_LINES = {
    '근거리': { knight: '한손검·방패', dual: '쌍검', berserker: '양손검', lancer: '창', peddler: '절구공이·수레' },
    '원거리': { archer: '활', crossbow: '석궁', thrower: '투검' },
    '법사': { mage: '소환서', wizard: '원소서' },
  };

  // 직업: Lv1 값 + 레벨당 증가
  const TARGETS = { periodicExtra: 3, periodicShare: .5, skillExtra: 5 };
  const CLASSES = {
    knight: {
      name: '기사', sprite: 'knight',
      desc: '물약을 연타하며 버티는 근접 전사. 체력이 낮을수록 강해진다(분노).',
      base: { hp: 122, mp: 24, atk: 14, def: 5 }, grow: { hp: 15, mp: 3, atk: 2, def: 1 },
      spd: 3.35, aspd: 1.18, range: 1.75,
      // v0.12 사장님: 성장할수록 단계별로 빨라지는 공속 [이 레벨부터, 초당 공격]
      speedTiers: [[1, 1.18], [3, 1.40], [5, 1.65], [7, 1.95], [9, 2.30]],
      // 5·6타만 주변을 친다. 횡베기는 정면 반원이다.
      cleave: { heavy: 1.75, horiz: 1.9 },
      swingPattern: ['over', 'over', 'diag', 'over', 'heavy', 'horiz'],
      // v0.26 아이디어노트 08 (사장님 핵심 손맛): 말뚝 — 한 자리에 박고 때리고·맞고·물약 빨수록 게이지가 차고, 단계마다 공속이 오른다. 걸으면 식는다.
      stance: { plantT: 0.5, stepGrace: 0.6, max: 40, hit: 1, cleaveEach: 0.25, cleaveMax: 1, hurt: 0.5, hurtCap: 1.5, pot: 0.5, potCap: 1, fuelWin: 0.6,
                stages: [[10, 1.15], [20, 1.30], [32, 1.45]], moveDrain: 8, idleAfter: 1.5, idleDrain: 6 },
      skill: { name: '분노', key: 'Q', passive: true, text: '상시: 체력 75% 아래부터 공격력 최대 +28%' },
      kit: { red: 100, orange: 15, blue: 0, arrows: 0 },
    },
    archer: {
      name: '장궁수', sprite: 'archer',
      desc: '멀리서 빠르게 쏘는 장궁수. 일곱 번째 속사가 관통한다. 바람 세 줄기로 화살 3발을 몰아친다.',
      base: { hp: 88, mp: 38, atk: 13, def: 9 }, grow: { hp: 11, mp: 4, atk: 2, def: 0.875 },
      spd: 3.75, aspd: 1.25, range: 6.5,
      speedTiers: [[1, 1.25], [3, 1.45], [5, 1.70], [7, 2.00], [9, 2.35]],
      // v0.13: 그냥 몇 번 쏘다가 손 바꿔 쏘기·빠른 속사 자세 (연출만, 피해 같음)
      shotPattern: ['normal', 'normal', 'normal', 'switch', 'normal', 'normal', 'quick'],
      skill: { name: '바람 세 줄기', key: 'Q', cd: 6, stamina: 18, arrows: 3, mult: 1.08, gaps: [0, 0.13, 0.26], lock: .28, slow: { t: 1.2, mul: 0.75 } },   // v3: 잠금 0.8→0.4, 맞은 적 1.2초 25% 감속
      kit: { red: 60, orange: 10, blue: 0, arrows: 360 },
    },
    mage: {
      name: '소환 법사', sprite: 'mage',
      desc: '해골 병사를 불러 싸우게 하는 법사. 본체는 약하지만 군단이 강하다.',
      base: { hp: 76, mp: 64, atk: 7, def: 9 }, grow: { hp: 10, mp: 7, atk: 1, def: 0.9375 },
      spd: 3.5, aspd: 0.9, range: 5.5,
      speedTiers: [[1, 0.90], [3, 1.05], [5, 1.25], [7, 1.50], [9, 1.80]],   // 기본 마법 시전 속도
      skill: { name: '무덤 군단', key: 'Q', cd: 6, mp: 18,   // v4: 24→18
                boltBonusToLv: 5,                                    // v4: Lv5까지 기본 마법 +1 피해
                cast: 0.8, count: 2, life: 40 },
      kit: { red: 30, orange: 5, blue: 20, arrows: 0 },
    },
  };

  // [ID, 이름, HP/성장, 공격, 방어, 공속, 사거리, 이동, 시작 회복병, 연료색, 고유 효과, Q, 방어 성장(기본 1)]
  for (const [id, name, hp, growth, atk, def, speeds, range, spd, red, orange, fuel, desc, skillName, skillText, defGrowth = 1] of [
    ['dual', '쌍검사', 104, 12, 12, 6, [1.45, 1.67, 1.90, 2.15, 2.45], 1.1, 3.55, 100, 15, '#53e2ce', '연격 10타로 회전 베기. 물약으로 연격 +2와 붉은 잔상.', '회오리', '주변 1.6칸을 즉시 벤다.'],
    ['berserker', '양손검 전사', 132, 16, 14, 8, [1.08, 1.28, 1.50, 1.74, 2.02], 1.55, 3.3, 120, 20, '#e92c50', '피격으로 혈기와 공속이 오른다. 물약으로 2.5초간 최대 혈기.', '피의 역류', '혈기가 자동으로 발동한다.'],
    ['lancer', '창기사', 116, 14, 14, 9, [1.16, 1.38, 1.62, 1.88, 2.24], 1.8, 3.55, 85, 12, '#82d9ff', '창끝으로 적을 저지한다. 집중 3중첩에서 뒤의 적 셋까지 절반 피해로 관통한다.', '파성 관통격', '즉시 3칸 직선을 관통하고 성문 돌진을 끊는다.'],
    ['crossbow', '석궁수', 96, 11, 15, 8, [1.38, 1.60, 1.83, 2.08, 2.35], 5, 3.6, 60, 10, '#e3b15c', '6번째 볼트가 관통한다. 장전 중 물약으로 즉시 장전하고 첫 발을 두 번 쏜다.', '일제 사격', '볼트 6발을 연속으로 쏜다.'],
    ['thrower', '투척 도적', 86, 10, 13, 8, [1.42, 1.65, 1.88, 2.12, 2.40], 4, 3.8, 75, 12, '#c793ff', '칼집 다섯 칸을 채우면 단검이 적 사이를 튕긴다. 물약으로 튕길 때 붉은 폭발.', '부채꼴 비수', '전방에 비수 5자루를 던진다.', 0.875],
  ]) {
    CLASSES[id] = {
      name, sprite: range >= 4 ? 'archer' : 'knight', pixel: true, fuel, desc,
      base: { hp, mp: 24, atk, def }, grow: { hp: growth, mp: 3, atk: 2, def: defGrowth },
      spd, aspd: speeds[0], range, speedTiers: speeds.map((speed, i) => [1 + i * 2, speed]),
      skill: { name: skillName, text: skillText, key: 'Q', ...(id === 'berserker' ? { passive: true } : { cd: 7, stamina: 18 }) },
      kit: { red, orange, blue: 0, arrows: 0 },
    };
  }

  CLASSES.thrower.grow.atk = 2.15;
  CLASSES.lancer.skill.cd = 5.5;
  CLASSES.crossbow.skill.cd = 8.5;

  CLASSES.wizard = {
    name: '마법사', sprite: 'mage',
    desc: '마법 화살을 쏜다. 네 번째는 넘치는 마력이 터져 가까운 적 셋까지 절반 피해를 받는다.',
    base: { hp: 78, mp: 64, atk: 15, def: 8 }, grow: { hp: 11, mp: 7, atk: 2, def: 1 },
    spd: 3.5, aspd: 1.20, range: 5,
    speedTiers: [[1, 1.20], [3, 1.45], [5, 1.65], [7, 1.90], [9, 2.20]],
    overflow: { every: 4, radius: 1.2 }, potionMana: 3,
    skill: { name: '불덩이', key: 'Q', cd: 8, mp: 16, cast: .35, radius: 2, mult: 3,
      text: '대상 위치에 불덩이를 떨어뜨린다. 대상이 없으면 발밑에서 터진다.' },
    kit: { red: 60, orange: 10, blue: 10, arrows: 0 },
  };

  const BOSS_BREW = { steamPerBottle: 4, limit: 24 };
  CLASSES.peddler = {
    name: '약장수', sprite: 'knight', pixel: true, fuel: '#ef9473',
    desc: '절구공이로 두 번 치고 수레를 휘두른다. 달인 물약을 마시면 붉은 김이 퍼진다.',
    base: { hp: 110, mp: 24, atk: 16, def: 6 }, grow: { hp: 13, mp: 3, atk: 2, def: 1 },
    spd: 3.45, aspd: 1.3, range: 1.3,
    speedTiers: [[1,1.3],[3,1.52],[5,1.75],[7,1.98],[9,2.26]],
    sweep: { mult: 1.18, radius: 1.6, stop: .085, duration: .32 },
    skill: { name: '달이기', key: 'Q', cd: 20, bottles: 20, radius: 1.4, mult: .30,
      text: '다음 20병 동안 전투 중 회복병을 마시면 붉은 김이 주변 적을 지진다.' },
    kit: { red: 100, orange: 15, blue: 0, arrows: 0 },
  };

  // 밸런스 v2: 봇 실측 Lv5 ≈ 5분(목표 13분, 사람은 봇보다 느림) → 요구 경험치 ×1.6 (v1: 120,180,240,300,420,560,730,930,1160)
  // 밸런스 v3(코덱스, 사장님 OK 2026-11-22): 47마리 들판에서 봇 Lv5 4.7분 → 사람 약 13분 목표 (v2: 192,288,384,480,672,896,1168,1488,1856)
  const XP_NEXT = [350, 520, 690, 860, 1200, 1610, 2100, 2680, 3340, 4100, 4950, 5900, 6950, 8100, 9350, 10700, 12150, 13700, 15350, 17100, 18950, 20900, 22950, 25150, 27500, 30000, 32700, 35600, 38700]; // Lv1→2 … Lv29→30
  // v2.35d 새 땅(Lv38~54): 상한 30 → 54. v2.41m 마왕성 1단계: 54 → 60(같은 식을 이어 붙임). Lv30부터는 DATA.STATS.xpNext50과 같은 이차식(38700 + 3300·n + 180·n²)
  for (let lv = 30; lv < 65; lv++) XP_NEXT.push(38700 + 3300 * (lv - 29) + 180 * (lv - 29) ** 2);
  const MAX_LV = 65;   // v2.47a 마왕성 5단계(35부 7-1): 60 → 65(같은 식). v2.41m 54 → 60

  // 사장님 결정(2026-11-22, A안): 물약은 싸고 가볍게, 잔뜩 들고 줄줄이 빨기. (v2: 빨강 9골드/0.35, 주황 25/0.60, 파랑 30/0.45)
  const POTIONS = {
    red:    { name: '빨간 물약', hp: 6, minGap: .20, hold: .26, price: 2,  w: 0.10, key: '1' },   // v0.43b 쭉쭉: 연타 2배 빠르게, 1병은 절반
    orange: { name: '주황 물약', hp: 20, minGap: .32, hold: .40, hotShare: .25, hotTicks: 3, hotEvery: .20, price: 8, w: 0.22, key: '2' },
    blue:   { name: '파란 물약', mp: 32, price: 18, w: 0.25, key: '3' },
    // v0.37 사장님 "공속 1단 가속 2단 가속": 초록 = 1단(공속 ×1.33 + 이동 ×1.25), 질풍 = 2단(공속 ×1.30 더, 1단과 겹침). 5분
    green:  { name: '초록 물약', haste: 1, dur: 300, aspd: 1.33, move: 1.25, price: 30, w: 0.25, key: '4' },
    brave:  { name: '질풍 물약', haste: 2, dur: 300, aspd: 1.30, price: 60, w: 0.25, key: '5' },
  };
  const LOOT = {
    jelly: { name: '점액', price: 2, w: 0.25 },
    fang:  { name: '송곳니', price: 4, w: 0.40 },
  };
  const ARROW = { w: 0.02, per5: 1 };

  const MONSTERS = {
    slime: { name: '슬라임', hp: 58, atk: 13, def: 2, spd: 2.1, aspd: 0.65, range: 1.0, wind: 0.35,
             xp: 12, gold: 8, loot: 'jelly', lootP: 0.65, aggro: 0, sprite: 'slime' },
    wolf:  { name: '늑대', hp: 86, atk: 17, def: 4, spd: 3.4, aspd: 0.80, range: 1.2, wind: 0.30,
             xp: 18, gold: 12, loot: 'fang', lootP: 0.55, aggro: 4, sprite: 'wolf',
             charge: { after: 2, cd: 6, tell: 0.65, dist: 3.5, mult: 1.6, speed: 12 } },
    // v0.16 지역 2 새 몬스터 (그림은 안티그라비티가 'boar' 키로 그릴 때까지 늑대 그림을 빌려 씀)
    // 새 잿빛 고원에서도 재사용한다. 현재 무너진 감시탑 범람에서도 출현한다.
    boar:  { name: '잿빛 멧돼지', hp: 150, atk: 22, def: 6, spd: 2.7, aspd: 0.65, range: 1.2, wind: 0.40,
             xp: 30, gold: 20, loot: 'fang', lootP: 0.6, aggro: 4.5, sprite: 'wolf', art: 'boar',
             charge: { after: 1.5, cd: 5, tell: 0.8, dist: 4.5, mult: 2.0, speed: 13 } },
  };

  // v0.70까지의 고블린. 파생 종은 이 정의에서 복사한다.
  MONSTERS.goblin = Object.assign({}, MONSTERS.slime, { name: '고블린', sprite: 'slime' });
  // v0.24d 사장님 "중간 보스 격 고블린": 고블린 대장 = 1지역 중간 보스(5판). 능력치는 예전 중간 보스(우두머리 늑대)와 똑같이 = 늑대 기반 (돌진 포함)
  MONSTERS.gobChief = Object.assign({}, MONSTERS.wolf, { name: '고블린 대장', sprite: 'wolf' });
  // v0.24c 사장님 "돌던지는 원거리 고블린": 투석 고블린. 멀리서(4칸) 돌을 던짐 — 체력 낮고 느린 공격 (Claude 초안 → 코덱스 검토)
  MONSTERS.rockGob = Object.assign({}, MONSTERS.slime, { name: '투석 고블린', hp: 44, atk: 11, def: 1, spd: 2.0, aspd: 0.5, range: 4.0, wind: 0.6,
    xp: 12, gold: 8, aggro: 4.5, sprite: 'slime' });   // 코덱스 검토(밸런스/투석고블린_검토_코덱스.md): 사거리 4.5→4.0, 어그로 5→4.5

  // v0.35 사장님 아이디어노트 09: 서쪽 오크 부족 · 북쪽 언데드 (코덱스 표 바탕, 첫 시험값). 그림 = 코덱스 고퀄 2차
  MONSTERS.orc = { name: '오크 전사', hp: 120, atk: 20, def: 5, spd: 2.3, aspd: 0.6, range: 1.25, wind: 0.45, xp: 26, gold: 16, loot: 'fang', lootP: 0.5, aggro: 4, sprite: 'wolf' };
  MONSTERS.orcSpear = { name: '오크 투창병', hp: 85, atk: 17, def: 3, spd: 2.2, aspd: 0.5, range: 4.5, wind: 0.7, xp: 24, gold: 15, loot: 'fang', lootP: 0.45, aggro: 5, sprite: 'slime' };
  MONSTERS.ogre = { name: '오우거', hp: 260, atk: 32, def: 7, spd: 1.6, aspd: 0.42, range: 1.7, wind: 0.8, xp: 60, gold: 40, loot: 'fang', lootP: 0.8, aggro: 4, sprite: 'wolf' };
  MONSTERS.skelSoldier = { name: '해골 병사', hp: 115, atk: 21, def: 7, spd: 1.9, aspd: 0.65, range: 1.2, wind: 0.45, xp: 28, gold: 18, loot: 'jelly', lootP: 0.5, aggro: 4.5, sprite: 'slime' };
  for (const [id, fallback, name, hp, atk, def, spd, hue, size, range] of [
    ['wolfrider', 'wolf', '늑대 탄 고블린', 78, 16, 3, 3.5, 65, 64],
    ['bomber', 'goblin', '폭탄 고블린', 48, 10, 1, 2.5, 315, 64],
    ['wilddog', 'wolf', '들개', 44, 11, 2, 3.8, 25, 64],
    ['bigbear', 'boar', '큰곰', 205, 26, 7, 1.8, 345, 96],
    ['orcrider', 'orc', '오크 늑대기병', 108, 19, 4, 3.4, 65, 64],
    ['ramcrew', 'ogre', '공성 망치조', 172, 22, 6, 1.7, 30, 96],
    ['ghoul', 'skelSoldier', '구울', 92, 18, 4, 3.2, 85, 64],
    ['skelarcher', 'skelSoldier', '해골 궁수', 82, 19, 4, 2.1, 200, 64, 4.8],
  ]) {
    MONSTERS[id] = { ...MONSTERS[fallback], name, hp, atk, def, spd, charge: null,
      pixel: { fallback, hue, size }, ...(range ? { range, aggro: 5.5 } : {}) };
  }
  // v0.52b 그림·능력치 복사가 끝난 뒤 종별 타격 재질·몸집·자세력을 확정한다.
  for (const [kind, material, bodySize, poiseMax] of [
    ['slime', 'slime', 's', 0], ['goblin', 'flesh', 's', 0], ['rockGob', 'flesh', 's', 0],
    ['bomber', 'flesh', 's', 0], ['wilddog', 'flesh', 's', 0], ['wolf', 'flesh', 'm', 0],
    ['wolfrider', 'flesh', 'm', 0], ['orcrider', 'armor', 'm', 0], ['orcSpear', 'flesh', 'm', 0],
    ['orc', 'armor', 'm', 24], ['skelSoldier', 'bone', 'm', 24], ['skelarcher', 'bone', 'm', 0],
    ['ghoul', 'flesh', 'm', 0], ['boar', 'flesh', 'l', 0], ['bigbear', 'flesh', 'l', 0],
    ['ogre', 'flesh', 'l', 40], ['ramcrew', 'armor', 'l', 40], ['gobChief', 'flesh', 'l', 0],
  ]) Object.assign(MONSTERS[kind], { material, bodySize, poiseMax });

  // 복사 종과 예전 전투가 쓰는 정의를 보존한 뒤 일반 고블린만 바꾼다.
  const legacyGoblin = MONSTERS.goblin;
  MONSTERS.goblin = { ...legacyGoblin, hp: 46, atk: 10, spd: 2.7, aspd: .90, assistRange: 4 };

  // 분지 분대와 물량 굴이 공유하는 병종.
  MONSTERS.quillboar = {...MONSTERS.boar, name:'가시 멧도치', hp:48, hordeHp:1.10, atk:11, def:2, spd:1.9, hordeSpd:0.95, aspd:0.52, range:4.2, wind:0.55,
    material:'flesh', bodySize:'m', poiseMax:0, xp:14, gold:9, loot:'fang', lootP:0.55, aggro:4.5, pixel:{fallback:'boar', hue:0, size:64},
    sprite:'wolf', charge:null, shotColor:'#73edce', deathQuills:{count:3, arcDeg:60, range:3.8, warn:0.35, flight:0.28, mult:0.65}};
  MONSTERS.wraithCaster = {name:'망령 술사', hp:110, hordeHp:1.35, atk:22, def:4, spd:2.2, hordeSpd:1.05, aspd:0.55, range:4.6, wind:0.65,
    material:'bone', bodySize:'m', poiseMax:0, xp:30, gold:19, loot:'jelly', lootP:0.55, aggro:5.5, pixel:{fallback:'skelarcher', hue:0, size:64},
    sprite:'slime', charge:null, shotColor:'#c793ff', chant:{every:4.0, castSec:0.45, radius:3.5, dur:3.5, boost:0.20, color:'#c793ff', breakRadius:4.5, breakStun:1.5, breakVuln:0.35}};
  MONSTERS.gobDrummer = {...MONSTERS.goblin, name:'고블린 북잡이', hp:64, hordeHp:1.40, atk:6, def:2, spd:2.5, hordeSpd:0.95, aspd:0.70, range:1.1, wind:0.40,
    material:'flesh', bodySize:'s', poiseMax:0, xp:16, gold:11, loot:'jelly', lootP:0.50, aggro:4.5, pixel:{fallback:'goblin', hue:0, size:64},
    sprite:'slime', charge:null, chant:{every:4.0, castSec:0.50, radius:4.0, dur:3.5, boost:0.20, color:'#ffd266', breakRadius:4.5, breakStun:1.5, breakVuln:0.35}};
  MONSTERS.orcShield = {name:'무쇠방패 오크', hp:174, hordeHp:1.45, atk:17, def:8, spd:1.85, hordeSpd:0.80, aspd:0.55, range:1.25, wind:0.50,
    material:'armor', bodySize:'m', poiseMax:32, xp:30, gold:18, loot:'fang', lootP:0.55, aggro:4.0, pixel:{fallback:'orc', hue:0, size:64},
    sprite:'wolf', charge:null, shield:true, frontReduce:0.30, shieldBash:{cd:5.0, tell:0.45, range:1.35, push:0.6, color:'#ff9b38'}, shieldBreak:{pushBack:1.0, vulnDur:2.0, vuln:0.25}};
  MONSTERS.graveGiant = {name:'무덤 거구', hp:483, hordeHp:4.20, atk:44, def:9, spd:1.45, hordeSpd:0.75, aspd:0.40, range:1.75, wind:0.85,
    material:'bone', bodySize:'l', poiseMax:48, xp:68, gold:44, loot:'jelly', lootP:0.85, aggro:4.5, pixel:{fallback:'ogre', hue:0, size:96},
    sprite:'wolf', charge:null, scale:1.15, tombSlam:{cd:5.5, tell:0.85, radius:2.2, mult:1.8, color:'#73edce'}, deathSplit:{kind:'skeleton', count:3, radius:0.8, hpMult:0.75, color:'#73edce'}};
  MONSTERS.soulJar = {name:'영혼항아리 해골', hp:39, hordeHp:0.85, atk:22, def:1, spd:3.1, hordeSpd:1.20, aspd:0.70, range:1.2, wind:0.40,
    material:'bone', bodySize:'s', poiseMax:0, xp:18, gold:12, loot:'jelly', lootP:0.50, aggro:4.5, pixel:{fallback:'bomber', hue:0, size:64},
    sprite:'slime', charge:null, volatile:{triggerRange:1.35, fuseSec:1.0, selfRadius:2.0, selfMult:2.2, backfireDelay:0.25, backfireRadius:2.4, backfireHpShare:1.80, push:0.8, color:'#73edce'}};
  MONSTERS.orcHorn = {name:'오크 뿔피리병', hp:162, hordeHp:1.35, atk:16, def:5, spd:2.3, hordeSpd:1.00, aspd:0.60, range:1.25, wind:0.45,
    material:'armor', bodySize:'m', poiseMax:24, xp:30, gold:19, loot:'fang', lootP:0.55, aggro:4.5, pixel:{fallback:'orc', hue:0, size:64},
    sprite:'wolf', charge:null, chant:{every:4.5, castSec:0.80, radius:4.0, dur:3.5, boost:0.20, color:'#ffd266', breakRadius:4.5, breakStun:1.5, breakVuln:0.35}, hornCall:{afterSec:3.0, mix:[['orc',4],['orcrider',2]], spawnDist:14, maxActive:165}};
  MONSTERS.skeleton = {...MONSTERS.skelSoldier,name:'해골 졸개',hp:74,atk:15,def:3,spd:2.5,aspd:.75,xp:16,gold:10,material:'bone',bodySize:'s',poiseMax:0,hordeHp:.75,hordeSpd:1.08,pixel:{fallback:'skelSoldier',hue:0,size:64}};
  MONSTERS.venomSlime = {...MONSTERS.slime,name:'맹독 폭발 슬라임',hp:52,atk:18,scale:1.20,hordeHp:.90,hordeSpd:1.12,volatile:{...MONSTERS.soulJar.volatile,color:'#a8f05a'}};
  MONSTERS.silverWolf = {...MONSTERS.wolf,name:'은빛 우두머리 늑대',hp:125,atk:20,scale:1.25,hordeHp:1.45,hordeSpd:1.05,chant:{...MONSTERS.gobDrummer.chant,color:'#8be8ff'}};
  MONSTERS.scrapGob = {...MONSTERS.goblin,name:'고철방패 고블린',hp:60,def:4,material:'armor',scale:1.10,hordeHp:1.30,hordeSpd:.85,shield:true,frontReduce:.25,shieldBreak:MONSTERS.orcShield.shieldBreak};
  MONSTERS.paleGhoul = {...MONSTERS.ghoul,name:'창백한 질주 구울',hp:88,spd:4.1,scale:1.15,hordeHp:.95,hordeSpd:1.30};
  // 지역 전용 종.
  const STEPPE_MONSTERS = {
    bison: { ...MONSTERS.boar, name: '초원 들소', hp: 255, atk: 48, def: 7, aspd: .30, xp: 48, gold: 6, aggro: 8,
      charge: { passThrough: true, tell: .9, dist: 10, past: 3, speed: 13, mult: 1.45, cd: 9 } },
    raider: { ...MONSTERS.wolfrider, name: '기마 약탈자', hp: 194, atk: 36, aspd: .26, def: 6, range: 1.05, xp: 44, gold: 6, aggro: 7,
      charge: { passThrough: true, tell: .7, dist: 7, past: 2, speed: 12, mult: 1.25, cd: 8 } },
    hound: { ...MONSTERS.wilddog, name: '초원 사냥개', hp: 138, atk: 39, def: 4, range: .9, xp: 38, gold: 4,
      aspd: .29, aggro: 6.5, assistRange: 6 },
    raiderSpear: { ...MONSTERS.orcSpear, name: '투창 약탈자', hp: 185, atk: 41, def: 6, aspd: .27, range: 6.1, xp: 42, gold: 5, aggro: 7 },
  };

  const WASTE_MONSTERS = {
    ironOrc:{...MONSTERS.orc,name:'무쇠갑옷 오크',material:'armor',bodySize:'m',poiseMax:28,hp:275,atk:49,def:8,spd:2.3,aspd:.31,xp:36,gold:8,loot:'fang'},
    chainRider:{...MONSTERS.orcrider,name:'사슬 늑대기병',material:'armor',bodySize:'m',poiseMax:0,hp:225,atk:45,def:6,spd:3.3,aspd:.29,xp:35,gold:8,loot:'fang',
      charge:{passThrough:true,tell:.8,dist:7.5,past:2,speed:12.5,mult:1.30,cd:8.5}},
    ironShielder:{...MONSTERS.ramcrew,name:'강철 방패잡이',material:'armor',bodySize:'l',poiseMax:48,shield:true,frontReduce:.30,hp:390,atk:56,def:10,spd:1.8,aspd:.28,range:1.5,wind:.78,xp:52,gold:12,loot:'fang'},
    powderRunner:{...MONSTERS.bomber,name:'화약통 돌격병',material:'armor',bodySize:'s',poiseMax:0,hp:198,atk:47,def:5,spd:2.8,aspd:.32,xp:34,gold:8,loot:'fang',
      blast:{tell:1.1,r:2,mult:1.35,cd:8,cap:.12,backfirePoise:15}}
  };
  const wastePattern=(id,type,spec)=>({id,rest:.8,parts:[{type,cap:.12,...spec}]});
  const ironRing=wastePattern('속 빈 충격 고리','ring',{inner:1.65,radius:5,warn:.95,power:84});
  const ironSweep=wastePattern('대족장 내려찍기','sweep',{radius:2.8,warn:.85,power:80,parryable:true});
  const WASTE_WARLORD={
    name:'무쇠 대족장',kind:'ironWarlord',level:21,gate:[49.5,31.5],arena:[45.5,31.5],allowParry:true,hp:8600,atk:58,def:7,
    armor:{reserve:190,perSecond:80,pass:.22},scale:1.95,first:2,interval:3.6,basicPower:60,basicDelay:.78,basicWarn:.55,reach:1.35,cap:.12,
    addScale:.91,adds:[['ironOrc','ironOrc']],clearAddsOnPhase3:true,phases:[
      {patterns:[ironRing,ironSweep]},
      {summon:0,prop:{kind:'flag',name:'대부족 전쟁 군기',hp:165,life:12,atkBonus:6},supplyCart:{offset:[2.8,2.2],hp:150,red:15,orange:2},
        patterns:[ironRing,wastePattern('무쇠 어깨 돌진','charge',{warn:1,length:6.5,speed:13.5,width:.90,power:82})]},
      {patterns:[wastePattern('쇠망치 4연속 회전타','flurry',{warn:.9,radius:3.2,beats:[0,.44,.88,1.32],power:158}),ironSweep]}],
    reward:{gold:260,xp:1450,blackIron:5,repeatIron:2,scrolls:3},repeat:.5
  };
  const SMELTER_BOSS={kind:'ironShielder',name:'용광로 감독관 강철손',hp:4200,atk:54,def:8,basicPower:54,cap:.12,first:2,interval:4,
    phases:[0,1,2].map(()=>({patterns:[ironSweep,ironRing]})),halfProp:{kind:'ore',name:'슬래그 기둥',hp:110,life:6,radius:3,power:64,cap:.12}};
  // v2.16 황금 대사막 종(Lv12~16, 대초원과 비슷한 세기). 그림은 우선 옛 종을 모래색으로 물들여 쓴다(art_dir.js steppeColors).
  // 찾기 표는 바깥 땅 종을 함께 쓰는 WASTE_MONSTERS에 합친다(생성·물들이기·둥지 배율이 그 표를 본다).
  const DESERT_MONSTERS = {
    duneJackal: { ...MONSTERS.wilddog, name: '모래 자칼', hp: 140, atk: 38, def: 4, range: .9, xp: 36, gold: 4, aggro: 7, loot: 'fang' },
    desertScorpion: { ...MONSTERS.quillboar, name: '사막 전갈', material: 'armor', bodySize: 'm', hp: 215, atk: 40, def: 8, spd: 2.0, aspd: .3, range: 4.6, xp: 44, gold: 6, aggro: 7, loot: 'fang' },
    sandBandit: { ...MONSTERS.orc, name: '모래 도적', hp: 205, atk: 42, def: 6, spd: 2.5, aspd: .3, xp: 42, gold: 7, aggro: 7, loot: 'fang' },
    mummy: { ...MONSTERS.ghoul, name: '미라', material: 'flesh', bodySize: 'm', hp: 265, atk: 45, def: 6, spd: 1.7, aspd: .28, xp: 48, gold: 7, aggro: 6.5, loot: 'fang' },
  };
  Object.assign(WASTE_MONSTERS, DESERT_MONSTERS);
  // v2.16 붉은 협곡 종(Lv21~25, 안티 설계 `설계/설계_협곡_화산_안티.md`). 그림은 우선 옛 종을 물들여 쓴다.
  const CANYON_MONSTERS = {
    canyonBoar: { ...MONSTERS.boar, name: '단층 칼날멧돼지', hp: 210, atk: 45, def: 6, xp: 40, gold: 6, aggro: 7, loot: 'fang' },
    cliffQuill: { ...MONSTERS.quillboar, name: '벼랑 가시멧도치', material: 'armor', bodySize: 'm', hp: 180, atk: 54, def: 6, spd: 2.0, aspd: .3, range: 4.8, xp: 44, gold: 7, aggro: 7.5, loot: 'fang' },
    canyonRider: { ...MONSTERS.wolfrider, name: '협곡 늑대기수', hp: 300, atk: 52, def: 8, xp: 52, gold: 8, aggro: 8, loot: 'fang' },
    faultGiant: { ...MONSTERS.ogre, name: '단층 바위거인', material: 'stone', hp: 640, atk: 64, def: 11, spd: 1.7, xp: 96, gold: 14, aggro: 6.5, loot: 'fang' },
  };
  Object.assign(WASTE_MONSTERS, CANYON_MONSTERS);
  // v2.17 불씨 화산지대 종(Lv25~29, 안티 설계 `설계/설계_협곡_화산_안티.md`). 불은 흰·금·청록·보라(빨강 금지).
  const VOLCANO_MONSTERS = {
    emberGhoul: { ...MONSTERS.ghoul, name: '잿불 망자', material: 'flesh', bodySize: 'm', hp: 235, atk: 58, def: 6, spd: 3.0, aspd: .34, xp: 46, gold: 7, aggro: 7.5, loot: 'fang' },
    sulfurBomber: { ...MONSTERS.bomber, name: '유황 불씨벌레', material: 'flesh', bodySize: 's', poiseMax: 0, hp: 170, atk: 96, def: 4, spd: 2.9, aspd: .3, xp: 42, gold: 7, aggro: 7, loot: 'fang',
      volatile: { ...MONSTERS.soulJar.volatile, selfMult: 1.6, color: '#73edce' } },
    obsidianShield: { ...MONSTERS.orcShield, name: '흑요석 방패지기', material: 'stone', hp: 640, atk: 62, def: 12, xp: 90, gold: 13, aggro: 6.5, loot: 'fang',
      shieldBash: { ...MONSTERS.orcShield.shieldBash, color: '#b9a3ff' } },
    cinderGiant: { ...MONSTERS.ogre, name: '백열의 불씨거인', material: 'stone', hp: 900, atk: 70, def: 12, xp: 120, gold: 16, aggro: 6.5, loot: 'fang' },   // 보스 전용(둥지에 안 나옴)
    cinderCaster: { ...MONSTERS.wraithCaster, name: '청염 화산술사', hp: 245, atk: 76, def: 6, xp: 58, gold: 9, aggro: 8.5, loot: 'fang' },
  };
  Object.assign(WASTE_MONSTERS, VOLCANO_MONSTERS);
  // v2.19 만년 빙원(안티 설계): 느려짐·얼어붙음 없이 맞붙는 얼음 땅. 체력·공격은 잿불 망자(235/58) 기준 비율, 전부 임시값.
  const ICE_MONSTERS = {
    iceSlime: { ...MONSTERS.slime, name: '살얼음 응집체', material: 'ice', bodySize: 'm', poiseMax: 0, hp: 260, atk: 66, def: 7, spd: 2.6, aspd: .5, xp: 50, gold: 8, aggro: 7, loot: 'jelly',
      deathSplit: { kind: 'iceShard', count: 2, radius: .7, hpMult: 1, color: '#9ff0e0' } },
    iceShard: { ...MONSTERS.slime, name: '살얼음 조각', material: 'ice', bodySize: 's', poiseMax: 0, hp: 90, atk: 35, def: 3, spd: 3.0, aspd: .5, xp: 8, gold: 1, aggro: 8, loot: 'jelly' },
    frostArcher: { ...MONSTERS.skelarcher, name: '빙골 궁수', hp: 235, atk: 81, def: 6, xp: 56, gold: 9, aggro: 8.5, loot: 'fang' },
    frostRider: { ...CANYON_MONSTERS.canyonRider, name: '청빙 돌격기수', hp: 315, atk: 75, def: 9, xp: 62, gold: 10, aggro: 8.5, loot: 'fang' },
    permafrostShield: { ...MONSTERS.orcShield, name: '영구동토 방패병', material: 'stone', hp: 400, atk: 70, def: 13, xp: 80, gold: 12, aggro: 6.5, loot: 'fang',
      shieldBash: { ...MONSTERS.orcShield.shieldBash, color: '#d8f4ff' } },
    glacierColossus: { ...MONSTERS.graveGiant, name: '청빙 거신', material: 'ice', deathSplit: null, tombSlam: null, hp: 1000, atk: 76, def: 13, xp: 130, gold: 18, aggro: 6.5, loot: 'fang' },   // 보스 전용
  };
  Object.assign(WASTE_MONSTERS, ICE_MONSTERS);
  // v2.20 깊은 밀림(Lv34~37). 새 그림이 오기 전까지 옛 종을 밀림빛으로 물들여 쓴다(art_dir.js). 숫자는 전부 임시값.
  const JUNGLE_MONSTERS = {
    vineSlime: { ...MONSTERS.slime, name: '덩굴 점액괴', material: 'flesh', bodySize: 'm', poiseMax: 0, hp: 290, atk: 70, def: 7, spd: 2.7, aspd: .5, xp: 54, gold: 9, aggro: 7, loot: 'jelly',
      deathSplit: { kind: 'vineSprout', count: 2, radius: .7, hpMult: 1, color: '#9be37a' } },
    vineSprout: { ...MONSTERS.slime, name: '덩굴 새싹', material: 'flesh', bodySize: 's', poiseMax: 0, hp: 100, atk: 38, def: 3, spd: 3.1, aspd: .5, xp: 9, gold: 1, aggro: 8, loot: 'jelly' },
    jungleStalker: { ...MONSTERS.wilddog, name: '밀림 표범', hp: 270, atk: 84, def: 7, spd: 4.0, xp: 58, gold: 9, aggro: 9, loot: 'fang' },
    blowgunner: { ...MONSTERS.skelarcher, name: '독침 사냥꾼', hp: 240, atk: 86, def: 6, xp: 60, gold: 10, aggro: 8.5, loot: 'fang', shotColor: '#b48cff' },
    thornBrute: { ...MONSTERS.ogre, name: '가시 덩치', material: 'flesh', hp: 520, atk: 80, def: 12, xp: 90, gold: 14, aggro: 6.5, loot: 'fang' },
    barkShield: { ...MONSTERS.orcShield, name: '나무껍질 방패병', material: 'wood', hp: 430, atk: 74, def: 14, xp: 84, gold: 13, aggro: 6.5, loot: 'fang',
      shieldBash: { ...MONSTERS.orcShield.shieldBash, color: '#b9f0a8' } },
    ancientTreant: { ...MONSTERS.graveGiant, name: '고목 수호자', material: 'wood', deathSplit: null, tombSlam: null, hp: 1100, atk: 82, def: 14, xp: 140, gold: 20, aggro: 6.5, loot: 'fang' },   // 보스 전용
  };
  Object.assign(WASTE_MONSTERS, JUNGLE_MONSTERS);
  // v2.35d 백염 소금벌(Lv38~43, 안티 설계서 1-2절 ①). 새 그림 전까지 밀림·화산 종을 흰 소금·청록으로 물들여 쓴다(art_dir.js). 체급은 밀림의 ×1.2 안팎, 처음 값
  const SALT_MONSTERS = {
    brineCrab: { ...MONSTERS.orcShield, name: '소금껍질 집게', material: 'stone', hp: 520, atk: 90, def: 16, xp: 98, gold: 15, aggro: 6.5, loot: 'fang',
      shieldBash: { ...MONSTERS.orcShield.shieldBash, color: '#73edce' } },
    saltHarpooner: { ...MONSTERS.skelarcher, name: '갯벌 작살꾼', material: 'flesh', hp: 290, atk: 100, def: 8, xp: 70, gold: 12, aggro: 8.5, loot: 'fang', shotColor: '#73edce' },
    brineHound: { ...MONSTERS.wilddog, name: '염수 아귀개', hp: 320, atk: 96, def: 8, spd: 4.0, xp: 68, gold: 11, aggro: 9, loot: 'fang' },
    crystalCaller: { ...JUNGLE_MONSTERS.blowgunner, ...MONSTERS.wraithCaster, name: '소금기둥 술사', hp: 290, atk: 92, def: 7, xp: 72, gold: 12, aggro: 8.5, loot: 'fang' },
    wreckBrute: { ...MONSTERS.ogre, name: '난파선 철갑거구', material: 'stone', hp: 640, atk: 96, def: 15, xp: 110, gold: 17, aggro: 6.5, loot: 'fang' },
    saltKingCrab: { ...MONSTERS.graveGiant, name: '백염 거대 집게왕', material: 'stone', deathSplit: null, tombSlam: null, hp: 1300, atk: 98, def: 16, xp: 170, gold: 24, aggro: 6.5, loot: 'fang' },   // 보스 전용
  };
  Object.assign(WASTE_MONSTERS, SALT_MONSTERS);
  // v2.35f 별빛 거석원(Lv43~48, 안티 설계서 `설계_거석원구름마루_필드레이드2차_안티.md` 1-1). 소금벌의 ×1.15 안팎, 기존 종 물들임. 처음 값
  const MONOLITH_MONSTERS = {
    bronzeSentinel: { ...MONSTERS.orcShield, name: '청동 태엽파수', material: 'armor', poiseMax: 42, hp: 600, atk: 104, def: 18, spd: 1.9, xp: 112, gold: 17, aggro: 6.5, loot: 'fang',
      shieldBash: { ...MONSTERS.orcShield.shieldBash, color: '#73edce' } },
    prismCaster: { ...MONSTERS.skelarcher, name: '성좌 투광기', material: 'stone', hp: 335, atk: 115, def: 9, range: 5.2, xp: 80, gold: 14, aggro: 8.5, loot: 'fang', shotColor: '#c77dff' },
    ruinPanther: { ...MONSTERS.wilddog, name: '풍화석 수렵표범', bodySize: 'm', hp: 370, atk: 110, def: 9, spd: 4.1, xp: 78, gold: 13, aggro: 9, loot: 'fang' },
    lodestoneOrb: { ...MONSTERS.bomber, name: '자력 파편구', material: 'stone', bodySize: 's', poiseMax: 0, hp: 260, atk: 118, def: 8, spd: 3.0, aspd: .3, xp: 82, gold: 14, aggro: 7.5, loot: 'fang',
      volatile: { ...MONSTERS.soulJar.volatile, selfMult: 1.65, color: '#73edce' } },
    monolithGolem: { ...MONSTERS.ogre, name: '거석 수호거신', material: 'stone', poiseMax: 60, hp: 740, atk: 110, def: 17, spd: 1.65, xp: 126, gold: 20, aggro: 6.5, loot: 'fang',
      tombSlam: { ...MONSTERS.graveGiant.tombSlam, radius: 2.3, mult: 1.75, color: '#ffd166' },
      deathSplit: { kind: 'lodestoneOrb', count: 2, radius: .8, hpMult: .45, color: '#73edce' } },
    starColossus: { ...MONSTERS.graveGiant, name: '천문대장 성좌거신', material: 'stone', deathSplit: null, tombSlam: null, hp: 1500, atk: 113, def: 18, xp: 196, gold: 28, aggro: 6.5, loot: 'fang' },   // 보스 전용
  };
  Object.assign(WASTE_MONSTERS, MONOLITH_MONSTERS);
  // v2.35g 구름마루 바람단구(Lv49~54, 안티 설계서 1-1). 소금벌의 ×1.32 안팎, 기존 종 물들임. 처음 값
  const SKYRIDGE_MONSTERS = {
    cragIbex: { ...MONSTERS.boar, name: '절벽 뿔산양', material: 'flesh', bodySize: 'm', poiseMax: 0, hp: 425, atk: 126, def: 11, spd: 3.5, xp: 90, gold: 15, aggro: 8, loot: 'fang',
      charge: { after: 1.5, cd: 6, tell: .75, dist: 5.5, mult: 1.4, speed: 13.5 } },
    galeRider: { ...MONSTERS.orcrider, name: '칼바람 매기수', material: 'armor', hp: 485, atk: 128, def: 13, spd: 3.8, xp: 102, gold: 16, aggro: 8.5, loot: 'fang',
      charge: { passThrough: true, tell: .75, dist: 8.5, past: 2, speed: 14, mult: 1.35, cd: 8.5 } },
    stormJavelineer: { ...MONSTERS.orcSpear, name: '벼락깃 투창병', material: 'flesh', hp: 385, atk: 132, def: 11, spd: 2.3, range: 5.4, xp: 94, gold: 16, aggro: 8.5, loot: 'fang', shotColor: '#ffd166' },
    bastionWard: { ...MONSTERS.ramcrew, name: '풍차 방패지기', material: 'armor', bodySize: 'l', poiseMax: 58, shield: true, frontReduce: .30, shieldBreak: MONSTERS.orcShield.shieldBreak,
      hp: 685, atk: 120, def: 21, spd: 1.8, range: 1.5, wind: .78, xp: 130, gold: 20, aggro: 6.5, loot: 'fang',
      chant: { ...MONSTERS.gobDrummer.chant, every: 4.5, color: '#8be9fd' } },
    tempestRoc: { ...MONSTERS.bigbear, name: '폭풍바위 거조', material: 'flesh', bodySize: 'l', poiseMax: 52, charge: null, hp: 845, atk: 128, def: 19, spd: 1.9, xp: 145, gold: 22, aggro: 7, loot: 'fang',
      tombSlam: { ...MONSTERS.graveGiant.tombSlam, tell: .9, radius: 2.3, mult: 1.8, color: '#9be37a' } },
    skyridgeLord: { ...MONSTERS.graveGiant, name: '구름마루 폭풍군주', material: 'armor', deathSplit: null, tombSlam: null, hp: 1720, atk: 130, def: 21, spd: 1.5, xp: 225, gold: 32, aggro: 6.5, loot: 'fang' },   // 보스 전용
  };
  Object.assign(WASTE_MONSTERS, SKYRIDGE_MONSTERS);
  // v2.41p 재의 철벽령(Lv56~58, 안티 28부 3·4·5절): 마왕군 5종(코덱스 110·111·115·118·119 새 그림). 구름마루의 ×1.12 안팎. 처음 값(밸런스는 나중)
  const IRON_RIDGE_MONSTERS = {
    obsidianGuard: { ...MONSTERS.orcShield, name: '흑철 친위병', material: 'armor', bodySize: 'l', poiseMax: 60, shield: true, frontReduce: .35, hp: 760, atk: 136, def: 23, spd: 1.9, xp: 150, gold: 22, aggro: 6.5, loot: 'fang',
      shieldBash: { ...MONSTERS.orcShield.shieldBash, color: '#48e5e0' } },
    chainEnforcer: { ...MONSTERS.ogre, name: '사슬 집행자', material: 'armor', bodySize: 'l', poiseMax: 56, hp: 700, atk: 142, def: 19, spd: 2.0, xp: 140, gold: 21, aggro: 7, loot: 'fang',
      tombSlam: { ...MONSTERS.graveGiant.tombSlam, radius: 2.2, mult: 1.6, color: '#48e5e0' }, deathSplit: null },
    abyssMage: { ...MONSTERS.skelarcher, name: '심연 마도사', material: 'flesh', bodySize: 'm', hp: 420, atk: 146, def: 11, spd: 2.2, range: 5.8, xp: 110, gold: 18, aggro: 8.5, loot: 'fang', shotColor: '#8c52ff' },
    hexBellringer: { ...MONSTERS.orcHorn, name: '흑마력 종지기', material: 'flesh', bodySize: 'l', poiseMax: 40, hp: 620, atk: 128, def: 16, spd: 1.9, xp: 160, gold: 24, aggro: 7, loot: 'fang',
      chant: { every: 4.2, castSec: .75, radius: 4.8, dur: 4.0, boost: .25, color: '#48e5e0', breakRadius: 5.0, breakStun: 1.6, breakVuln: .35 },
      hornCall: { afterSec: 1.5, mix: [['obsidianGuard', 2], ['abyssMage', 2]], spawnDist: 5.5, maxActive: 110 } },   // 무리 110 넘게 깨어 있으면 증원 안 부름(증원은 무리 수에 안 잡혀 본거지에서 170까지 불었다)
    ironBreaker: { ...MONSTERS.graveGiant, name: '강철 파성장', material: 'armor', deathSplit: null, tombSlam: null, hp: 1900, atk: 142, def: 23, spd: 1.6, xp: 250, gold: 36, aggro: 6.5, loot: 'fang' },   // 수문장 전용
  };
  // v2.48b 36부 4-2: 본성 보복 역침공 전용(종지기는 부하를 부르지 않음 — 침공 집계 밖 몹이 생기지 않게). 대장 2기. 처음 값
  IRON_RIDGE_MONSTERS.retalBellringer = { ...IRON_RIDGE_MONSTERS.hexBellringer, name: '보복 주술 종지기', hornCall: null };
  IRON_RIDGE_MONSTERS.retalCaptainBlade = { ...IRON_RIDGE_MONSTERS.obsidianGuard, name: '심연 추격단장', tier: 'elite', bodySize: 'l', poiseMax: 120, hp: 18000, atk: 170, def: 24, xp: 2400, gold: 300, retalCaptain: true };
  IRON_RIDGE_MONSTERS.retalCaptainBreaker = { ...IRON_RIDGE_MONSTERS.chainEnforcer, name: '흑철 파성집행관', tier: 'elite', bodySize: 'l', poiseMax: 120, hp: 20000, atk: 176, def: 26, xp: 2600, gold: 320, gateMul: 2.5, retalCaptain: true };
  Object.assign(WASTE_MONSTERS, IRON_RIDGE_MONSTERS);
  // v2.41u 얼어붙은 해골 해협(28부 9절 2번 틀): 백골 대공이 해골병을 불러 세우는 불사 군단 + 철벽령 마왕군 일부. 청백 색, 빨강 없음. 처음 값(철벽령 ×1.05 안팎)
  const SKULL_STRAIT_MONSTERS = {
    strandSkeleton: { ...MONSTERS.skelSoldier, name: '유빙 해골병', material: 'bone', bodySize: 'm', poiseMax: 30, hp: 540, atk: 140, def: 17, spd: 2.3, xp: 100, gold: 15, aggro: 7, loot: 'fang' },
    strandArcher: { ...MONSTERS.skelarcher, name: '난파 해골 궁수', material: 'bone', bodySize: 'm', hp: 410, atk: 148, def: 10, spd: 2.2, range: 5.6, xp: 104, gold: 16, aggro: 8.5, loot: 'fang', shotColor: '#9fd8ff' },
    boneArchduke: { ...MONSTERS.orcHorn, name: '백골 대공', material: 'bone', bodySize: 'l', poiseMax: 50, hp: 980, atk: 140, def: 19, spd: 1.9, xp: 210, gold: 30, aggro: 7, loot: 'fang',
      chant: { every: 5.0, castSec: .8, radius: 5.0, dur: 4.0, boost: .2, color: '#9fd8ff', breakRadius: 5.0, breakStun: 1.6, breakVuln: .35 },
      hornCall: { afterSec: 2.0, mix: [['strandSkeleton', 3], ['strandArcher', 2]], spawnDist: 5.0, maxActive: 110 } },   // 분신 지휘: 해골병을 불러 세운다
  };
  Object.assign(WASTE_MONSTERS, SKULL_STRAIT_MONSTERS);
  // v2.41v 검은 파도 초소(28부 9절 3번 틀): 역병 짐승 고속 떼거리 + 종지기 가속 + 마왕군. 독초록·보라, 빨강 없음. 처음 값(해골 해협 ×1.05 안팎)
  const BLACK_TIDE_MONSTERS = {
    blightBeast: { ...MONSTERS.bigbear, name: '변이 역병수', material: 'flesh', bodySize: 'l', poiseMax: 44, hp: 740, atk: 152, def: 15, spd: 2.9, aspd: .34, range: 1.4, aggro: 8, xp: 160, gold: 23, loot: 'fang',
      charge: { passThrough: false, tell: .7, dist: 5.0, speed: 12.0, mult: 1.2, cd: 7.0 } },
  };
  Object.assign(WASTE_MONSTERS, BLACK_TIDE_MONSTERS);
  const TAIGA_MONSTERS = {
    snowWolf: {
      ...MONSTERS.wolf, name: '눈늑대', material: 'flesh', bodySize: 'm', poiseMax: 0,
      hp: 295, atk: 50, def: 9, spd: 3.5, aspd: .33, range: 1.15, aggro: 7.5, assistRange: 6,
      xp: 44, gold: 10, loot: 'fang',
      charge: { passThrough: false, tell: .75, dist: 5.5, speed: 13.0, mult: 1.25, cd: 8.0 },
    },
    frostBear: {
      ...MONSTERS.bigbear, name: '설원 큰곰', material: 'flesh', bodySize: 'l', poiseMax: 42,
      frostHit: 1, charge: null,
      hp: 455, atk: 57, def: 12, spd: 1.9, aspd: .28, range: 1.45, wind: .72, aggro: 8,
      xp: 62, gold: 14, loot: 'fang',
    },
    frostTroll: {
      ...MONSTERS.ogre, name: '서리 숲트롤', material: 'ice', bodySize: 'l', poiseMax: 52,
      frostHit: 1, charge: null,
      hp: 490, atk: 59, def: 13, spd: 1.75, aspd: .27, range: 1.60, wind: .82, aggro: 8,
      xp: 68, gold: 15, loot: 'jelly',
      coldSlam: { tell: 1.05, r: 2.1, mult: 1.28, cd: 8.5, cap: .12, frostHit: 1 },
      iceShell: { atHp: .50, dur: 3.0, reduce: .35 },
    },
    iceStag: {
      ...MONSTERS.boar, name: '얼음뿔 큰사슴', material: 'ice', bodySize: 'l', poiseMax: 0,
      frostHit: 1,
      hp: 340, atk: 53, def: 10, spd: 2.9, aspd: .30, range: 5.2, wind: .65, aggro: 8,
      xp: 56, gold: 13, loot: 'fang',
      charge: { passThrough: true, tell: .85, dist: 7.5, past: 2, speed: 13.0, mult: 1.28, cd: 9.0 },
    },
  };

  // 달터에서 세 단계의 패턴을 순서대로 예고한다.
  const frostBreath = warn => ({
    type: 'lines', angles: [-32, -16, 0, 16, 32], aimed: true, width: .55,
    warn, power: 86, cap: .12, frostHit: 1,
  });
  const SWAMP_MONSTERS = {
    giantMireSlime: {
      ...MONSTERS.slime, name: '거대 늪슬라임', material: 'slime', bodySize: 'm', poiseMax: 0,
      hp: 320, atk: 62, def: 10, spd: 2.35, aspd: .30, range: 1.15, aggro: 7.5, assistRange: 6,
      xp: 52, gold: 12, loot: 'jelly',
      mirePop: { r: 1.5, tell: .95, dot: 3, dur: 3 },
    },
    marshJavelineer: {
      ...MONSTERS.orcSpear, name: '습지 투창병', material: 'flesh', bodySize: 'm', poiseMax: 0,
      hp: 295, atk: 65, def: 10, spd: 2.40, aspd: .28, range: 5.2, wind: .68, aggro: 7.5,
      xp: 55, gold: 13, loot: 'fang',
    },
    shellGuard: {
      ...MONSTERS.ramcrew, name: '등껍질 방패병', material: 'chitin', bodySize: 'l', poiseMax: 54,
      shield: true, frontReduce: .28, charge: null,
      hp: 475, atk: 68, def: 14, spd: 1.80, aspd: .27, range: 1.50, wind: .80, aggro: 8,
      xp: 74, gold: 16, loot: 'fang',
    },
    carapaceCrab: {
      ...MONSTERS.bigbear, name: '갑각 늪게', material: 'chitin', bodySize: 'l', poiseMax: 44,
      charge: null,
      hp: 445, atk: 66, def: 13, spd: 2.05, aspd: .27, range: 1.45, wind: .78, aggro: 8,
      xp: 70, gold: 15, loot: 'jelly',
      foamSlam: { tell: 1.05, r: 2.0, mult: 1.22, cd: 9.0, cap: .12, mireDur: 3, mireDot: 3 },
      foamShell: { atHp: .50, dur: 3.0, reduce: .30 },
    },
    // 보스·문지기 전용 저위력 분열체 (v1.50의 영구 4졸개 피크 압박 폭발 방지용)
    marshSpawn: {
      ...MONSTERS.slime, name: '작은 늪슬라임', material: 'slime', bodySize: 's', poiseMax: 0,
      hp: 190, atk: 42, def: 6, spd: 2.20, aspd: .24, range: 1.05, aggro: 8,
      xp: 0, gold: 0, lootP: 0, summonLife: 14,
    },
  };

  // 3) 지역 보스 '고대 늪아귀' (Lv28 · 3단계 패턴 · 황동/비취 예고 · 처치 66~82초 & 4초 피크 ≤140% 기준)
  const SWAMP_MAW = {
    swamp:true,
    name: '고대 늪아귀', kind: 'carapaceCrab', mount: 'swampMaw', level: 28,
    gate: [49.5, 31.5], arena: [45.5, 31.5], allowParry: true, deferDamageCap: true, cap: .12,
    addGap: .60, clearAddsOnPhase3: true,
    telegraphPalette: { line: '#e8c252', fill: '#58c4b844', ring: '#58c4b8' },
    hp: 9600, atk: 68, def: 8, armor: { reserve: 210, perSecond: 98, pass: .22 }, scale: 1.95,
    first: 2.0, interval: 4.2, basicPower: 72, basicDelay: .95, basicWarn: .55, reach: 1.40,
    phases: [
      { patterns: [
        { id: '긴 혀 당기기와 턱 찍기', rest: .65, parts: [
          { type: 'lines', angles: [0], aimed: true, muzzle: .4, range: 7.5, width: .70, warn: .85, power: 78, cap: .12, pullTo: 1.75 },
          { type: 'sweep', radius: 2.75, warn: .82, power: 92, cap: .12, parryable: true, mireDur: 3, mireDot: 3 },
        ]},
        { id: '속 빈 수렁 고리', rest: .60, parts: [
          { type: 'ring', inner: 1.65, radius: 5.0, warn: .92, power: 88, cap: .12 },
        ]},
      ]},
      { first: .5, summon: 0,
        purifyPot: { offset: [2.8, 2.2], hp: 165, red: 16, orange: 2, dur: 12 },
        patterns: [
          { id: '진흙 물기둥 3연발', rest: .70, parts: [
            { type: 'impact', count: 3, radius: 1.65, warn: .95, power: 90, cap: .12, linger: 3.0, tickPower: 3 },
          ]},
          { id: '거대 턱 내려찍기', rest: .60, parts: [
            { type: 'sweep', radius: 2.75, warn: .82, power: 92, cap: .12, parryable: true, mireDur: 3, mireDot: 3 },
          ]},
        ]},
      { first: .5, patterns: [
        { id: '등비늘 독안개 파동', rest: .35, parts: [
          { type: 'flurry', warn: .95, radius: 5.8, beats: [0, .52, 1.04, 1.56], power: 216, cap: .12, mireDur: 3, mireDot: 3 },
        ]},
        { id: '거대 턱 내려찍기', rest: .65, parts: [
          { type: 'sweep', radius: 2.75, warn: .80, power: 92, cap: .12, parryable: true },
        ]},
      ]},
    ],
    adds: [['marshSpawn', 'marshSpawn']], // 시한부 약체 분열체 2마리만 시차 투입
    reward: { gold: 380, xp: 2250, mireAmber: 5, repeatAmber: 2, scrolls: 3 }, repeat: .5,
  };

  // 2층 미로 '수몰된 고대 수문' 문지기 (Lv27)
  const SUNKEN_BOSS = {
    swamp:true,
    kind: 'carapaceCrab', name: '수문지기 고대 갑각거수', deferDamageCap: true, allowParry: true,
    scale: 1.72, hp: 5800, atk: 66, def: 11, basicPower: 68, cap: .12, first: 2.0, interval: 4.0,
    halfAdds: ['marshSpawn', 'marshSpawn'], addScale: .75,
    phases: [0, 1, 2].map(() => ({ patterns: [
      { id: '집게발 수면 휩쓸기', rest: .75, parts: [{ type: 'sweep', warn: .85, radius: 2.9, power: 82, cap: .12, parryable: true }] },
      { id: '부패 수압 3줄기', rest: .75, parts: [{ type: 'lines', angles: [-24, 0, 24], aimed: true, width: .55, warn: .82, power: 78, cap: .12, mireDur: 3, mireDot: 3 }] },
    ]})),
    halfProp: { kind: 'ore', name: '부패 진흙 독주머니', hp: 175, life: 4.0, radius: 2.9, power: 86, cap: .12, mireDur: 3, mireDot: 3 },
  };

  const TAIGA_ALPHA = {
    name: '서리갈기 우두머리', kind: 'snowWolf', mount: 'frostAlpha', level: 25, frostHit:0, addGap:1.65, addScale:.94, deferDamageCap:true, cap:.12,
    gate: [49.5, 31.5], arena: [45.5, 31.5], allowParry: true,
    telegraphPalette: { line: '#e8c252', fill: '#6ad8e644', ring: '#c9dce8' },
    hp: 9100, atk: 66, def: 8, armor: { reserve: 195, perSecond: 90, pass: .22 }, scale: 1.90,
    first: 2.0, interval: 4.1, basicPower: 74, basicDelay: .84, basicWarn: .55, reach: 1.35,
    phases: [
      { patterns: [
        { id: '냉기 할퀴기', rest: .35, parts: [
          { type: 'sweep', radius: 2.7, warn: .82, power: 84, cap: .12, frostHit: 1, parryable: true },
        ]},
        { id: '서리 급습', rest: .45, parts: [
          { type: 'return', warn: .92, turnWarn: .50, length: 8.0, speed: 14.5, width: .85, power: 92, cap: .12, frostHit: 1 },
        ]},
      ]},
      { first: .5, summon: 0,
        warmPot: { offset: [2.8, 2.2], hp: 160, red: 16, orange: 2, dur: 12 },
        patterns: [
          { id: '속 빈 서리 소용돌이', rest: .40, parts: [
            { type: 'ring', inner: 1.60, radius: 5.0, warn: .90, power: 88, cap: .12, frostHit: 1 },
          ]},
          { id: '냉기 할퀴기', rest: .40, parts: [
            { type: 'sweep', radius: 2.7, warn: .82, power: 84, cap: .12, frostHit: 1, parryable: true },
          ]},
        ]},
      { first: .4, patterns: [
        { id: '혹한의 숨결 3연타', rest: .50, parts: [
          frostBreath(.85), frostBreath(.65), frostBreath(.95),
        ]},
        { id: '서리 급습', rest: .40, parts: [
          { type: 'return', warn: .85, turnWarn: .48, length: 8.0, speed: 14.5, width: .85, power: 92, cap: .12, frostHit: 1 },
        ]},
      ]},
    ],
    adds: [['snowWolf', 'snowWolf', 'snowWolf', 'snowWolf']], clearAddsOnPhase3: true,
    reward: { gold: 320, xp: 1850, frostResin: 5, repeatResin: 2, scrolls: 3 }, repeat: .5,
  };
  const FROSTROOT_BOSS={
    kind:'frostTroll',name:'뿌리파수 고대 트롤',deferDamageCap:true,halfAdds:['snowWolf','snowWolf'],allowParry:true,scale:1.7,hp:5400,atk:64,def:10,basicPower:66,cap:.12,first:2,interval:4,addScale:.7,
    phases:[0,1,2].map(()=>({patterns:[
      wastePattern('거목 곤봉 휩쓸기','sweep',{warn:.85,radius:2.9,power:78,parryable:true}),
      wastePattern('서리 줄기 3갈래','lines',{angles:[-25,0,25],aimed:true,width:.55,warn:.8,power:74,frostHit:1})]})),
    halfProp:{kind:'ore',name:'얼음 지맥 기둥',hp:165,life:3.8,radius:2.8,power:82,cap:.12,frostHit:2}
  };
  const ASH_MONSTERS = {
    ashBoar:{...STEPPE_MONSTERS.bison,name:'잿빛 멧돼지',hp:242,atk:50,aspd:.31},
    ashSlinger:{...MONSTERS.rockGob,name:'고원 투석꾼',charge:null,hp:176,atk:50,def:5,range:5.4,aspd:.32,aggro:7,xp:46,gold:7},
    stoneSpirit:{...MONSTERS.ogre,name:'바위 정령',material:'stone',charge:null,hp:338,atk:56,def:8,spd:1.9,aspd:.29,range:1.45,wind:.75,aggro:8,xp:60,gold:10},
    shellToad:{...STEPPE_MONSTERS.raider,name:'갑각 바위두꺼비',material:'stone',hp:232,atk:48,def:8,aspd:.29}
  };

  // 던전 변종은 기존 피해 계산에 쓰는 기반 종을 유지한다.
  const DUNGEON_ADD_BASE = {
    plainBoar: { material: 'flesh', bodySize: 'l', poiseMax: 0, kind: 'boar', name: '평원 멧돼지', hp: 142, atk: 21, def: 6, aspd: 0.6 },
    skelarcher: { material: 'bone', bodySize: 'm', poiseMax: 0, kind: 'skelSoldier', name: '해골 궁수', hp: 82, atk: 19, def: 4, spd: 2.1, aspd: 0.55, range: 4.8, wind: 0.85 },
    wraith: { material: 'flesh', bodySize: 'm', poiseMax: 0, kind: 'skelSoldier', name: '망령', hp: 132, atk: 24, def: 5, spd: 2.7, aspd: 0.6, range: 1.4 },
  };

  // 공격 그림에 붙는 화면 전용 값. 시간은 ms, 거리는 화면의 논리 픽셀.
  function impact(stopMs, shakePx, axis, shakeMs, whiteMs, pushPx, fxScale) {
    return {stopMs, shakePx, axis, shakeMs, whiteMs, pushPx, fxScale};
  }
  const HIT_FEEL = {
    maxStopMs: 110, quietStopMs: 12, accent: 1.25, bossShake: 1.18,
    attacks: {
      atkA:    impact(60, 3.6, 'down',    105, 62, 3,   1.25),
      atkB:    impact(38, 2.8, 'side',     85, 45, 5,   1.00),
      atkC:    impact(18, 1.6, 'forward',  48, 26, 2,    .70),
      atkD:    impact(43, 2.9, 'up',       92, 48, 5.5, 1.10),
      atkH:    impact(78, 4.8, 'down',    128, 72, 4,   1.45),
      slam:    impact(88, 5.2, 'down',    145, 80, 5,   1.60),
      counter: impact(46, 3.3, 'side',     95, 52, 6,   1.15),
      earth:   impact(72, 4.5, 'side',    125, 68, 7,   1.50),
      archer:  impact(12,  .45,'forward',  36, 30, 1.5,  .70),
      crossbow:impact(17,  .75,'forward',  45, 36, 2,    .82),
      thrower: impact( 9,  .35,'forward',  32, 24, 1,    .62),
      magic:   impact(20,  .55,'up',       52, 40, 1.5,  .90),
      fireball:impact(90,  .80,'up',       65, 50, 2,   1.15),
      dual: impact(22, 1.9, 'side', 58, 34, 3, .85),
      dualSpin: impact(50, 3.4, 'side', 92, 54, 5.5, 1.25),
      berserker: impact(56, 3.8, 'down', 105, 58, 4.5, 1.22),
      berserkerWide: impact(74, 4.6, 'side', 125, 68, 6.5, 1.42),
      lancer: impact(28, 2.3, 'forward', 65, 38, 4, .95),
      lancerPierce: impact(62, 3.9, 'forward', 105, 60, 6.5, 1.35),
      peddler: impact(36, 2.6, 'down', 80, 44, 3.5, 1.00),
      peddlerSweep: impact(68, 4.2, 'side', 118, 64, 6, 1.35),
      crossbowLast: impact(48, 2.8, 'forward', 85, 52, 5, 1.20),
    },
  };

  // 화면 좌표 크기의 프레임 도장. 공격 판정과 HIT_FEEL 시계에서는 읽지 않는다.
  const SKILL_FX_LIMIT = 24;
  const fxLayer = (prim, pass, w, h, options={}) => ({prim,pass,w,h,...options});
  const over = (prim,w,h,options) => fxLayer(prim,'over',w,h,options);
  const groundFx = (prim,w,h,options) => fxLayer(prim,'ground',w,h,options);
  const under = (prim,w,h,options) => fxLayer(prim,'under',w,h,options);
  const pointLight = (color,radius,ms,alpha=.23) => ({color,radius,ms,alpha});
  const effect = (main,feel,ms,frames,layers,light) => ({
    palette:{main,core:'#FFFFFF',heat:'#FF9144'},feel,ms,frames,layers,light
  });
  const steel='#B8D0E8', jade='#53E2CE', frost='#52B8FF', blood='#E92C50',
    sky='#82D9FF', brass='#E3B15C', violet='#C793FF', apricot='#EF9473';
  const SKILL_FX = {
    'knight.stance': effect(steel,'atkA',380,4,[groundFx('shield',50,26)]),
    'knight.rage': effect('#D92438','atkA',360,4,[under('haze',42,44,{z:28})]),
    'dual.cut': effect(jade,'atkC',140,3,[over('blades',48,32,{z:24})]),
    'dual.spin': effect(jade,'atkB',260,4,[over('disc',98,42,{z:18})]),
    'dual.echo': effect('#ffd452','atkC',160,3,[over('blades',50,34,{z:22,opacity:.65,echo:true})]),
    'lancer.tip': effect(sky,'atkC',180,3,[over('wedge',40,16,{z:26,aim:true,at:'target'})]),
    'lancer.pierce': effect(sky,'atkD',260,4,[over('needle',104,20,{z:26,line:true})],
      {mode:'lane',color:'sky',ms:150}),
    'lancer.charge': effect(sky,'atkC',360,4,[under('coils',32,20,{z:25,offset:19})]),
    'lancer.thrust': effect(sky,'atkC',220,4,[over('spiral',56,16,{z:26,line:true})]),
    'peddler.pestle': effect(apricot,'atkB',180,3,[over('thump',34,30,{z:21})]),
    'peddler.cart': effect(apricot,'slam',360,5,[groundFx('skid',100,48),over('bottles',88,42,{z:18})]),
    'peddler.ignite': effect('#FF9144','magic',260,4,[under('hearth',36,32,{z:16})]),
    'peddler.steam': effect('#FF3654','magic',340,5,[groundFx('steam',106,62,{opacity:.70})],pointLight('red',34,220,.13)),
    'berserker.reflux': effect(blood,'atkA',320,4,[under('reflux',48,52,{z:26})]),
    'berserker.axe': effect(steel,'atkA',180,3,[over('teeth',54,32,{z:23})]),
    'berserker.heat': effect(blood,'atkA',240,4,[over('teeth',72,42,{z:20})]),
    'berserker.sweep': effect('#AB8867','atkH',250,4,[groundFx('teeth',108,50)]),
    'berserker.button1': effect(steel,'slam',560,6,[over('axeDrop',48,76,{z:32,ms:200}),
      groundFx('cracks',94,54,{at:'target'}),over('debris',92,60,{at:'target',z:16,ms:520})],{...pointLight('flame',52,220),at:'target'}),
    'wizard.ice': effect(frost,'magic',180,4,[over('ice',30,16,{aim:true})],pointLight('sky',24,180)),
    'wizard.fire': effect('#FF9144','magic',180,4,[over('fire',30,16,{aim:true})],pointLight('flame',24,180)),
    'wizard.fusion': effect(frost,'magic',300,5,[groundFx('emberRing',76,42),over('crystals',80,50,{z:12})],pointLight('flame',48,190)),
    'wizard.catalyst': effect('#FF3654','magic',480,6,[over('orbit',32,20,{z:27,offset:13})]),
    'wizard.catalystHit': effect('#8ceeff','magic',380,5,[over('catalystRim',66,36,{z:14,opacity:.68})]),
    'crossbow.muzzle': effect(brass,'crossbow',48,2,[over('muzzle',34,18,{z:24,aim:true,offset:19})]),
    'crossbow.last': effect(brass,'crossbow',220,3,[over('bolt',54,16,{z:24,line:true})]),
    'crossbow.reload': effect(brass,'crossbow',220,3,[over('gear',24,24,{z:42})]),
    'thrower.knife': effect(violet,'thrower',140,4,[over('knife',30,20,{z:22,aim:true})]),
    'thrower.fan': effect(violet,'thrower',170,4,[over('knifeFan',54,24,{z:19,offset:14})]),
    'thrower.bounce': effect(violet,'thrower',190,3,[over('ricochet',48,18,{z:22,line:true})]),
    'thrower.blast': effect('#ff9e36','thrower',220,4,[over('shatter',42,42,{z:20})]),
    'archer.release': effect('#68D89B','archer',160,3,[over('feather',38,16,{z:25,aim:true,offset:14})]),
    'mage.cast': effect('#D8CEFA','magic',180,4,[over('seal',28,28,{z:26,offset:15})])
  };

  // 공속 상한, 스침·약·중·강·버팀·붕괴·처치·화살 (ms). 스침은 최종 결정에 따라 0.
  const HIT_STOP = [
    [1.25, 0, 33, 50, 67, 17, 83, 67, 20], [1.50, 0, 33, 50, 60, 17, 75, 60, 20],
    [1.80, 0, 28, 42, 55, 16, 67, 55, 17], [2.15, 0, 24, 36, 48, 14, 58, 48, 15],
    [3.00, 0, 20, 33, 43, 12, 50, 43, 12], [4.00, 0, 16, 25, 33, 10, 42, 33, 10],
    [Infinity, 0, 8, 16, 24, 8, 32, 24, 8],
  ];
  const HIT_BODY = {
    s: { vib: [1,1,2,3], push: [2,5,8,11], brace: 1, wind: .065, charge: 0 },
    m: { vib: [0,1,2,2], push: [1,4,7,9], brace: 1, wind: .080, charge: .100 },
    l: { vib: [0,1,1,2], push: [1,2,4,6], brace: 0, wind: .100, charge: .120 },
    boss: { vib: [0,0,1,1], push: [0,1,2,3], brace: 0, wind: 0, charge: 0 },
  };
  // 새 땅 무리 (월드 좌표, 넓은 들판이 열리면 나옴). far = 성에서 멀수록 체력·공격 배율
  const NEWLANDS = {
    west: { name: '오크 부족 땅', zones: [
      { at: [-34, 0], mix: { orc: 2, orcSpear: 1, orcrider: 1 } }, { at: [-40, -10], balanceAt: [-36, -10], mix: { orc: 3 } }, { at: [-38, 10], mix: { orc: 2, orcSpear: 1 } },
      { at: [-52, 0], mix: { orc: 2, ogre: 1, ramcrew: 1 } }, { at: [-64, -12], mix: { orc: 3, orcSpear: 1 } }, { at: [-66, 12], mix: { ogre: 1, orc: 2 } } ] },
    north: { name: '잿빛 묘지', zones: [
      { at: [0, -34], mix: { skelSoldier: 3, ghoul: 1 } }, { at: [-12, -40], balanceAt: [-12, -36], mix: { skelSoldier: 3, skelarcher: 1 } }, { at: [12, -38], mix: { skelSoldier: 3 } },
      { at: [0, -52], mix: { skelSoldier: 4 } }, { at: [-14, -64], mix: { skelSoldier: 4 } }, { at: [14, -66], mix: { skelSoldier: 4 } } ] },
    far: [[0, 1, 1], [40, 1.12, 1.06], [60, 1.25, 1.12]],   // [성 중심 거리 이상, 체력, 공격]
  };
  const SKELETON_BOSS_PIERCE = 5;   // v5: 해골은 보스 방어 5 무시 (엄니왕 법사 185초 → 목표 145~155초, 공속은 그대로)
  const skeletonCap = lv => lv >= 6 ? 3 : 2;
  const SKELETON = (L) => ({ hp: 38 + 5 * (L - 1), atk: 11 + 1.22 * (L - 1), def: 2 + Math.floor((L - 1) / 2), spd: 4.35, aspd: 1.08, range: 1.25 });

  // 들판 배치 (밸런스 v2, 코덱스 제안 · 사장님 OK 2026-11-22)
  // 사냥 구역 6곳 × (슬라임 1 + 늑대 1). 마을 입구 쪽에서 슬라임을 먼저 만난다.
  // v0.8 사장님: "몬스터도 대량으로 좋지" → 구역마다 무리(슬라임 3 + 늑대 2) + 떼 둥지 2곳.
  // 하나를 때리면 근처 무리가 같이 달려든다(assist). 물약 빨며 몸빵하는 맛을 살리려는 배치.
  const FIELD = {
    mult: { hp: 1.05, atk: 1.50, xp: 1, gold: 1.22 },
    respawn: 30,          // 처치 후 재생성(초). 플레이어가 출현점 6타일 안이면 대기
    pack: { slime: 3, wolf: 2 },   // 구역 하나에 나오는 마릿수
    ranged: { kind: 'rockGob', perZone: 1 },   // v0.24c 무리(3마리) 중 1마리 = 투석 고블린
    weak: 'goblin',       // v0.23k 사냥 구역 6곳의 약한 몬스터 = 고블린 (슬라임 늪 둥지는 슬라임 그대로)
    assist: 3.5,          // 맞은 몬스터 반경(타일) 안의 쉬던 몬스터도 같이 달려듦
    nests: [
      { name: '슬라임 늪', at: [36, 9],  slime: 9, wolf: 0 },
      { name: '늑대 굴',   at: [34, 34], slime: 2, wolf: 6 },
    ],
    zones: [
      { name: '동쪽 길',   slime: [35, 5.5],  wolf: [38, 12.5] },
      { name: '남쪽 길',   slime: [8, 32], wolf: [12, 34] },
      { name: '들판 한가운데', slime: [32, 15], wolf: [31, 21] },
      { name: '연못 아래', slime: [35, 15.5], wolf: [36, 20.5] },
      { name: '서남 풀밭', slime: [4, 31],  wolf: [5, 36] },
      { name: '남동 언덕', slime: [26, 32], wolf: [30.5, 33.5] },
    ],
  };

  // 습격(디펜스) — 밸런스 v3 (코덱스 웨이브표, 사장님 OK 2026-11-22). R키/습격 버튼.
  // 웨이브마다 [슬라임, 늑대, 체력%, 공격%, 격퇴 골드, 격퇴 경험치]. 체력·공격은 들판 몬스터 대비.
  // 졸개 개별 처치는 골드·경험치 없음(격퇴 보상에 합침). 점액·송곳니 드롭은 그대로.
  const RAID = {
    table: [
      [8, 0, 50, 55, 20, 20],    // 1  권장 Lv1
      [11, 1, 52, 55, 25, 25],   // 2  Lv1~2
      [14, 2, 55, 60, 35, 35],   // 3  Lv2
      [16, 4, 60, 65, 45, 45],   // 4  Lv3
      [18, 6, 65, 70, 60, 55],   // 5  Lv3
      [20, 8, 70, 75, 75, 65],   // 6  Lv4
      [22, 10, 75, 80, 90, 75],  // 7  Lv4
      [24, 12, 80, 85, 110, 85], // 8  Lv5
      [27, 15, 88, 92, 140, 95], // 9  Lv5
      [30, 18, 95, 98, 200, 120],// 10 Lv5
    ],
    rec: [1, 1, 2, 3, 3, 4, 4, 5, 5, 5],   // 권장 레벨 (안내용)
    // 두 묶음으로 나눠 들어옴: [마지막 웨이브, 첫 묶음 비율, 두 묶음 간격(초)]
    groups: [[3, 0.5, 4], [7, 0.6, 3], [10, 0.7, 2]],
    dirs: [[3, 2], [7, 3], [10, 4]],       // 출현 방향 수: 1~3웨이브 2곳 … 8~10웨이브 4곳
    warn: 1,                               // 출현 1초 전 방향 표시
    ring: [9, 13],                         // 플레이어 기준 출현 거리(타일)
    pause: 6,                              // 웨이브 사이 쉬는 시간(초)
    wolfCharge: [[7, 1], [10, 2]],         // 동시에 돌진(예고 포함)하는 늑대 최대 수
  };

  // v0.9 연금술 작업대 (아이디어노트 01 · 코덱스 수치 · 사장님 OK 2026-11-22)
  // cost[i] = i+1단계로 올리는 비용. 효과 배열은 [0단계, 1, 2, 3]
  const ALCHEMY = {
    conc:  { name: '농도', icon: '🧪', desc: '물약 한 병의 회복량',
             redPct: [.010, .013, .016, .020], red: [POTIONS.red.hp, 7, 8, 10], orange: [POTIONS.orange.hp, 24, 28, 32],
             cost: [{ gold: 45, jelly: 4 }, { gold: 100, jelly: 6, fang: 2 }, { gold: 180, jelly: 8, fang: 4 }] },
    combo: { name: '연타 콤보', icon: '🔥', desc: '0.9초 간격 안에 4병 이어 마시면 4번째 병 추가 회복',
             bonus: [0, 4, 6, 8], window: 0.9, need: 4, rest: 3.5,
             cost: [{ gold: 55, jelly: 5 }, { gold: 120, jelly: 7, fang: 2 }, { gold: 210, jelly: 9, fang: 4 }] },
    bag:   { name: '가방', icon: '🎒', desc: '더 많이 들고, 빨간 물약 더 싸게',
             slow: [24, 25, 26, 27], max: [32, 34, 36, 38], redPack: [100, 100, 95, 90],
             cost: [{ gold: 40, fang: 2 }, { gold: 95, fang: 4 }, { gold: 170, fang: 6 }] },
  };

  // v0.11 단계(아이디어노트 01): 같은 들판이 울타리가 걷히며 넓어지고, 카메라가 한 단계 물러난다.
  // 2단계 조건: 습격 5웨이브 격퇴(코덱스 제안). 새 땅 몬스터는 더 세고 보상도 큼.
  const STAGES = [
    { name: '마을 들판', size: 34 },
    // v4: Lv5 + 습격 5웨이브 격퇴 둘 다 (순서 무관). 사장님 B안: 공속은 그대로 쭉 빨라지고, 넓은 들판 몬스터를 더 단단하게(체력 1.35→1.6, 공격 1.25→1.3)
    { name: '넓은 들판', size: 64, unlockWave: 5, unlockLv: 5,
      mult: { hp: 1.45, atk: 1.3, xp: 1.5, gold: 1.5 },
      pack: { slime: 2, wolf: 2 },
      zones: [
        { name: '동쪽 벌판', shiftX: 6, slime: [46, 6],  wolf: [52, 11] },
        { name: '바위 언덕', shiftX: 6, slime: [58, 18], wolf: [64, 25] },
        { name: '남쪽 벌판', slime: [8, 40],  wolf: [13, 47] },
        { name: '깊은 풀밭', slime: [22, 52], wolf: [28, 58] },
        { name: '연못 서쪽', slime: [37, 38], wolf: [36, 47] },
        { name: '먼 남동',   slime: [55, 55], wolf: [60, 60] },
      ],
      nests: [
        { name: '큰 슬라임 늪', at: [44, 27], slime: 8, wolf: 0 },
        { name: '늑대 왕굴',   at: [18, 59], slime: 1, wolf: 5 },
      ] },
  ];

  // v4 넓은 들판 전용 대규모 습격 (코덱스, 사장님 OK). 체력·공격%는 넓은 들판 몬스터 기준.
  // [슬라임, 늑대, 체력%, 공격%, 격퇴 골드, 격퇴 경험치, 묶음 수, 방향 수, 동시 교전 상한, 돌진 상한]
  const RAID2 = {
    table: [
      [18, 6, 65, 70, 200, 240, 3, 2, 12, 1],
      [20, 12, 70, 75, 280, 320, 4, 2, 12, 1],
      [28, 16, 75, 80, 380, 440, 4, 3, 15, 1],
      [36, 24, 80, 85, 520, 600, 5, 3, 16, 2],
      [48, 32, 85, 90, 700, 800, 8, 4, 18, 2],
    ],
    rec: [5, 5, 6, 7, 8],
    warn: 1, gap: 3, ring: [10, 15], pause: 10,
  };

  // v0.14 지역 1 진행 (아이디어노트 02 · 코덱스/안티그라비티 의견 · 사장님 OK 2026-11-22)
  // 스테이지 = 습격 웨이브 한 판. 1~5는 마을 들판(RAID 1~5), 6~10은 넓은 들판(RAID2 1~5).
  // 첫 클리어만 들판 증표 + 보상 전부, 다시 하면 골드·경험치 50%·증표 0.
  const REGION1 = {
    id: 1, fieldName: '마을 들판', hardMode: true, gateSides: ['east', 'south', 'west', 'north'],
    name: '마을 들판 지역',
    stages: [
      { src: 'RAID', wave: 1, tokens: 2 }, { src: 'RAID', wave: 2, tokens: 2 }, { src: 'RAID', wave: 3, tokens: 3 },
      { src: 'RAID', wave: 4, tokens: 3 }, { src: 'RAID', wave: 5, tokens: 4, elite: true },   // 5판: 중간 보스 '우두머리 늑대'
      { src: 'RAID2', wave: 1, tokens: 4 }, { src: 'RAID2', wave: 2, tokens: 5 }, { src: 'RAID2', wave: 3, tokens: 5 },
      { src: 'RAID2', wave: 4, tokens: 6 }, { src: 'RAID2', wave: 5, tokens: 8 },
    ],
    repeat: 0.5,
    elite: { name: '고블린 대장', kind: 'gobChief', hp: 6, atk: 1.3 },   // 그 판 늑대 대비 배율 (v0.24d 우두머리 늑대 → 고블린 대장, 숫자 그대로)
    boss: { name: '늪의 왕 슬라임', needStage: 10, needBld: { bench: 2, shop: 2 } },   // v0.15에서 전투 구현
  };
  // v0.15 지역 1 보스 '늪의 왕 슬라임' (코덱스 아이디어노트 02 수치 · 안티그라비티 디자인)
  // 피해는 '최종 피해' (방어 무시)이고 최대 체력 비율 상한으로 억울한 즉사 방지
  const BOSS1 = {
    name: '늪의 왕 슬라임', arena: [52.5, 33.5], enter: [52.5, 39.5], clearR: 14,
    hp: 7300, def: 4, spd: 2.0, range: 1.5, every: 1.85, wind: 0.55, atk: 40,
    slam:  { first: 5, warn: 1.0, r: 2.8, dmg: 30, cap: .12, stun: 1.2 },
    pulse: { warn: .95, r: 3.5, hits: 4, gap: 0.35, dmg: 28, cap: .12, rest: .90 },
    gapAfter: 6,                              // 특수 공격 끝 → 다음 예고까지 최소
    splits: [[0.65, 3], [0.30, 4]],           // 체력 비율, 분열체 수
    minion: { hp: 60, def: 2, atk: 16, wind: 0.6, spd: 2.4, aspd: 0.7 },
    skelCap: 0.2,                             // 해골은 특수 공격 한 타에 최대 체력 20%까지만
    reward: { gold: 500, xp: 500 }, repeat: 0.5,
  };
  BOSS1.order = ['slam', 'pulse'];
  BOSS1.slam.type = 'slam'; BOSS1.pulse.type = 'pulse';
  BOSS1.minion.kind = 'slime'; BOSS1.minion.name = '늪 분열체';
  BOSS1.warnText = { slam: '⚠ 늪의 왕이 몸을 웅크린다! (내려찍기)', pulse: '⚠ 늪이 끓어오른다! (파동 4연타)' };
  BOSS1.kind = 'slime'; BOSS1.id = 1;
  REGION1.boss.def = BOSS1;

  // 지역 번호 2와 증표·건물 장부는 이전 저장과 공유한다.
  const ashCharge = {type:'charge', warn:1.2, length:10, speed:13, width:.85, power:70, cap:.12};
  const BOSS2 = {
    name:'잿빛 엄니왕', kind:'ashBoar', mount:'tuskKing', level:17, gate:[49.5,32.5], arena:[45.5,31.5],
    hp:6300, atk:40, def:5, armor:{reserve:160,perSecond:70,pass:.23}, scale:1.9,
    first:2, interval:4.4, basicPower:60, basicDelay:1.00, basicWarn:.5, reach:1.2,
    phases:[
      // v2.19 옛 보스 개편: 단계마다 무늬 하나 더, 반피에 보급 수레, 주문서 보상.
      {patterns:[{id:'바위 기둥 돌진',rest:1.2,parts:[{...ashCharge,pillar:true}]}, wastePattern('엄니 휩쓸기','sweep',{warn:.85,radius:2.8,power:66,parryable:true})]},
      {first:0,summon:0,supplyCart:{offset:[2.8,2.2],hp:130,red:12,orange:2},patterns:[{id:'앞발 지진',rest:1.1,parts:[
        {type:'flurry',warn:.9,radius:3.3,beats:[0,.45,.9],power:148,cap:.12,aftershock:true}]}, wastePattern('잿더미 고리','ring',{warn:.95,radius:3.4,power:70})]},
      {first:0,patterns:[{id:'여진 왕복 돌진',rest:1.2,parts:[
        {...ashCharge,type:'return',warn:.8,turnWarn:.68,trail:true}]}, wastePattern('엄니 세 갈래 돌격','lines',{angles:[-25,0,25],aimed:true,width:.6,warn:.85,power:72})]}
    ],
    adds:[['ashBoar','ashBoar','ashBoar']], reward:{gold:190,xp:1100,scrolls:2}, repeat:.5,
    // 옛 탑·그림 시연에서 읽는 예고 모양.
    charge:{warn:1.2,dist:9,speed:14,w:1.1}, quake:{warn:1.3,r:3.2,hits:3,gap:.4}
  };
  BOSS2.enter=BOSS2.gate;
  const REGION2 = {
    id:2,name:'잿빛 고원',fieldName:'잿빛 고원',token:'고원 증표',spawn:[5.5,10.5],
    town:{x0:1,y0:1,x1:12,y1:12}, gateSides:['east','south'], ponds:[], stages:[],
    boss:{name:BOSS2.name,def:BOSS2}
  };
  // v0.18 지역 탑 (아이디어노트 03 · 코덱스 수치). 마을 완성(건물 4채 2단계) 시 열림.
  // 층: [슬라임, 늑대(고원은 멧돼지 섞음), 체력×, 공격×, 첫 클리어 재화, 반복 재화, 골드, 경험치]
  // 일반 적 기준 = 그 지역 강화 몬스터(들판: 넓은 들판 ×1.6/×1.3, 고원: ×2.0/×1.5). 개별 처치 보상 없음.
  const TOWERS = {
    1: { name: '늪 정수의 탑', res: 'essence', resName: '늪 정수', rec: 8, base: { hp: 1.6, atk: 1.3 },
         floors: [
           [8, 2, 0.98, 0.91, 3, 1, 47, 40], [10, 4, 0.97, 0.90, 4, 1, 85, 50], [10, 6, 1.00, 0.86, 5, 2, 55, 65],
           [12, 8, 1.08, 0.90, 6, 2, 85, 80], [2, 2, 1.08, 0.90, 10, 4, 130, 110],
         ],
         boss: { name: '정수 왕관 슬라임', kind: 'slime', hp: 1650, atk: 33, def: 3, special: 'slam', dmg: 48, cap: 0.28, warn: 1.1, r: 2.6, rest: 2, addsAt: 0.5, adds: 4 } },
    2: { name: '잿빛 광석의 탑', res: 'ore', resName: '잿빛 광석', rec: 10, base: { hp: 2.0, atk: 1.5 }, boarSwap: 2,
         floors: [   // v5: 공격 계수 0.78~0.90 → 0.70~0.80, 보스 atk 34→29·돌진 58→52 (물약 70병 → 목표 30~55)
           [8, 2, 0.95, 0.70, 3, 1, 35, 40], [10, 4, 0.97, 0.73, 4, 1, 38, 50], [10, 6, 1.00, 0.76, 5, 2, 67, 65],
           [12, 8, 1.08, 0.79, 6, 2, 80, 80], [2, 2, 1.08, 0.80, 10, 4, 125, 110],
         ],
         boss: { name: '광석 엄니 멧돼지', kind: 'boar', hp: 2200, atk: 35, def: 6, special: 'charge', dmg: 52, cap: 0.28, warn: 1.1, dist: 8, speed: 13, w: 1.1, rest: 2, addsAt: 0.5, adds: 4 } },
    room: { size: 18, perGroup: 6, alive: 8, charge: 1 },
  };
  // v0.19 사이 필드 '바람 고개' (두 마을 모두 완성 시). 32×20 별도 맵, 가운데 안전 통로, 남쪽 공터에서 선택 전투 1판.
  const PASS = {
    name: '바람 고개', rect: { x0: 16, y0: 22, w: 32, h: 20 }, pathY: 29,          // 통로 가운데 줄
    clearing: { x0: 22, y0: 33, x1: 42, y1: 41 },                                 // 남쪽 공터(전투 장소)
    battle: { groups: [{ slime: 4, wolf: 2, boar: 2 }, { slime: 4, wolf: 2, boar: 2 }], gap: 4,
              r1: { hp: 1.6, atk: 1.3 }, r2: { hp: 2.0, atk: 1.5 },               // 들판 몹은 넓은 들판, 멧돼지는 고원 기준
              first: { essence: 2, ore: 2 }, repeat: { essence: 1, ore: 1 }, gold: 60, xp: 70,
              repeatCooldown: 20 },                                          // v5: 승리 후 다음 전투까지 20초 (실제 시간, 재입장·재시작으로 우회 불가)
  };

  // v0.22b 붉은샘 대륙 첫 이음 땅: 마을 들판(64×64) 동쪽 끝에서 이어지는 '바람 고개 길목'
  // 들판 좌표 그대로 x 64~103 (넓은 들판이 열려야 걸어 들어갈 수 있음). 길 끝 관문 = 바람 고개 입구.
  const FIELDLINK = {
    name: '바람 고개 길목', x0: 64, x1: 104, h: 30,
    gate: [101.5, 5.5], gateR: 1.2, back: [98.5, 5.5],        // 관문 위치·반경, 고개에서 돌아오면 서는 자리
    funnel: 92,                                                // 이 x부터 길이 좁아져 관문으로 모임
    ponds: [[79, 17, 3.2, 2.2]],
    zones: [                                                   // 넓은 들판 배율 그대로 (STAGES[1])
      { name: '길목 초입', slime: [70, 13], wolf: [74, 19] },
      { name: '고개 아래 풀숲', slime: [86, 12], wolf: [88, 20] },
    ],
    nests: [ { name: '길목 늑대 무리', at: [94, 9], slime: 1, wolf: 4 } ],
  };
  // v0.25b 사장님 아이디어노트 07 ②: 마을 들판을 128×128로. 동쪽 큰길 갈림길(36,6) → 남동쪽 고블린 굴, 남쪽 길 → 남쪽 평원(무너진 감시탑 자리)
  // 성문(9.5,5)에서 굴까지 길 따라 약 80칸 (코덱스 75~80칸). 넓은 들판(2단계)이 열려야 들어갈 수 있음
  const FIELDBIG = {
    size: 128,
    caveRoad: [[36, 5.5], [44, 12], [54, 19], [63, 27], [70, 33], [78.5, 40]],
    cave: [78.5, 41.2], caveName: '고블린 굴',
    southRoadTo: 78, tower: [6.5, 80.5], towerName: '무너진 감시탑',
    watchRoad: [[7.2, 15], [6.2, 24], [4.4, 36], [5.8, 48], [4.6, 60], [5.4, 70], [6.2, 78]],
    ponds: [[96, 50, 3.4, 2.4], [30, 92, 4.2, 3.0], [52, 70, 2.6, 2.0]],
    zones: [                                                   // 넓은 들판 배율 그대로 (STAGES[1])
      { name: '굴 가는 길', shiftX: 6, slime: [61, 24], wolf: [66, 31] },
      { name: '굴 앞 풀밭', slime: [72, 45], wolf: [86, 38] },
      { name: '남쪽 평원', slime: [11, 70], wolf: [20, 78] },
      { name: '남쪽 호숫가', slime: [36, 86], wolf: [24, 98] },
    ],
    nests: [],
    signs: [ { at: [37.5, 8.6], text: '↘ 고블린 굴 · → 바람 고개' }, { at: [7.6, 66.5], text: '↓ 무너진 감시탑' } ],
  };

  // 확장 들판 사냥 무리의 체력·공격·출현 주기.
  const HUNT = {
    wide: { hp: .90, atk: 1.28, gold: 1.36, wolves: 1, respawn: 13 },
    link: { hp: 1.06, atk: 1.42, gold: 1.32, wolves: 1, respawn: 16 },
    big: { hp: 1.08, atk: 1.43, gold: 1.34, wolves: 1, respawn: 16 },
    highland: { hp: 1.75, atk: 1.23, gold: 0.85, wolves: 2, respawn: 16 },
    west: { hp: 1.55, atk: 1.38, gold: .42, respawn: 4 },
    north: { hp: 2.05, atk: 1.84, gold: .38, respawn: 3 },
  };

  const CAVE = { minLv: 5, march: 1.5, stoneP: 0.2 };
  const FRONT = {
    threat: [
      { hp:1, damage:1, extra:0, gate:1, gold:100, scrolls:[1,2], reward:1 },
      { hp:1.05, damage:1.06, extra:4, gate:1.01, gold:160, scrolls:[2,2], reward:1.20 },
      { hp:1.12, damage:1.24, extra:9, gate:1.05, gold:240, scrolls:[2,3], reward:1.45 },
      { hp:1.22, damage:1.34, extra:16, gate:1.10, gold:350, scrolls:[3,4], reward:1.75 },
    ],
    initial: 20, gain: 0.30, maximum: 100, minimumGap: 8,
    pressureDivisor: 50, party: [2, 3, 4, 5], firstGap: [0.4, 1], retry: 2,
    strengths: [0.5, 1, 1.5, 2], thirdNestGap: 1.5,
    globalCap: 250, sideCap: 140, reserve: 5,
    rallyDistance: 10, rallyCount: 8, rallyWait: 20,
    phaseAt: 75, phaseGain: 0.5, dungeonRate: 0.35, lastStand: 0.15, returnGrace: 25,
    entranceRange: 8, relief: [1, 2, 3], roadRelief: 2, bossPeace: 300,
    floodWarning: 10, floodInterval: 20, floodSpawnTime: 2.5, floodHeadroom: 100,
    fleeSpeed: 1.8, fleeLife: 4, gateBadges: true,
    // 새 범람 전용. opening은 공성 돌격조의 첫 문 타격까지 걸리는 초, 나머지 속도·피해 값은 고정 배율.
    formation: {
      east:  { scout: 'wolfrider', special: 'bomber', guard: 'goblin',
        attack: .76, rushers: .46, rallyDistance: 10, gateCycle: .322, gateStrike: 1.35, marchPace: 1, opening: 2.12, guardStrike: .38 },
      south: { scout: 'wilddog', special: 'boar', guard: 'bigbear',
        attack: .68, rallyDistance: 12, captainPace: .65, captainPaceByThreat: {1: .60}, gateCycle: .65, gateStrike: .76, marchPace: 1.005, opening: .47, guardStrike: .36 },
      west:  { scout: 'orcrider', special: 'orcSpear', guard: 'ogre',
        attack: .88, rallyDistance: 14, rallyLane: -1.5, captainPace: .85, gateCycle: .933, gateStrike: 1.04, marchPace: 1, opening: .37, guardStrike: .42 },
      north: { scout: 'ghoul', special: 'skelarcher', guard: 'skelSoldier',
        attack: .93, groundDepth: 2.4, groundSpread: 1, gateCycle: .576, gateStrike: 1.15, marchPace: 1.02, opening: .42, guardStrike: .30 },
    },
    floodRallyDistance: 12, floodRallyShare: .70, floodRallyWait: 8,
    floodGruntHp: .39, floodGruntAtk: { east: .82, south: .78, west: .80, north: .75 },
    floodGruntReward: { east: .40, south: .40, west: .40, north: .45 },
    floodGruntGold: { east: .49, south: .49, west: .49, north: .53 },
    floodGruntRecovery: { east: 1.5, south: 5, west: 1.4, north: 1.9 },
    floodGruntStagger: { east: 2.2, south: 5, west: .8, north: 1.1 },
    floodGuardStrike: { east: .62, south: .10, west: .37, north: .15 }, floodLootTime: 40,
    floodBossPush: 115,
    floodGateCycle: { east: 12, south: 12, west: 11, north: 13 },
    floodGruntGateCycle: { east: 16, south: 14, west: 13, north: 11 },
    floodCaptainReach: { east: 2.45, south: 2.75, west: 2.45, north: 4.1 },
    floodCaptainStrike: { east: 112, south: 138, west: 108, north: 132 },
    floodStrike: { east: 24, south: 27, west: 20, north: 26 },
    floodGruntStrike: { east: 26, south: 21, west: 16, north: 27 },
    gearFollow: .65,
    floodBench: {
      east:{lv:5, atk:22, def:9, heal:6}, south:{lv:8, atk:28, def:12, heal:7},
      west:{lv:12, atk:36, def:16, heal:8}, north:{lv:15, atk:42, def:19, heal:10},
    },
    floodHeroAtk: { east: .71, south: .715, west: .81, north: .82 },
    townHitGap: { east: 1.45, south: 1.9, west: 1.72, north: 1.85 },
    townHit: { east: 22, south: 22, west: 23, north: 25 },
    floodArchers: { east:'rockGob', south:'rockGob', west:'orcSpear', north:'skelarcher' },
    floodBosses: { east:'wolfrider', south:'bigbear', west:'ogre', north:'skelSoldier' },
    floodSize: { east: 90, south: 110, west: 130, north: 160 }, rebuildPressure: 20, rebuildTime: 180,
    specials: { east: ['wolfrider', 'bomber'], south: ['wilddog', 'bigbear'],
      west: ['orcrider', 'ramcrew'], north: ['ghoul', 'skelarcher'] },
    obsessed: ['boar', 'ogre', 'captain', 'bomber', 'ramcrew'], rusherShare: 0.3,
    // v0.41b 방위별 난이도 (사장님: 초기 맵이니 방위마다 전혀 다르게) — 동 입문 · 남 보통 · 서 어려움 · 북 매우 어려움
    sideTier: {
      east: { name: '입문', hp: 1.05, atk: 2.55, guardAtk: 0.7, structureAtk: 0.7, party: 0, reward: 1, gold: 0.95 },
      south: { name: '보통', hp: 1, atk: 2.02, guardAtk: 0.73, structureAtk: 1, party: 0, reward: 1.1, gold: 0.46, rushers: 0.39 },
      west: { name: '어려움', hp: 1.55, atk: 1.80, guardAtk: 1.4, structureAtk: 1.4, party: 1, reward: 1.5, gold: 0.85 },
      north: { name: '매우 어려움', hp: 1.95, atk: 2.02, guardAtk: 1.6, structureAtk: 1.8, party: 1, reward: 1.85, gold: 0.48, rushers: 0.42 },
    },
    facilityDown: 25, facilityRestart: 0.5, repairRange: 4.5, repairPerGold: 12,
    guard: { count: 2, hp: 65, damage: 13, every: 1.65, range: 2.8, respawn: 40 },
    // v2.08a 풀아머 성문 문지기 2명 (넓은 들판 basinDefense 전용 임시값 · 레거시 공성 시험판은 위 guard 유지)
    // knightS_c 원본이 황동빛이고 HERO_LOOK.metal[0]은 물들이지 않으므로, 남문 은철은 HERO_LOOK.metal 중 유일한 무채색 강철 계열인
    // metal:3(흑철 [92,104,128] → dyeSheet ×1.3 명도 보정 시 #8690ab 은회색 강철)에 하늘 망토(cloth:3)·은백 고리(#dce4ef)를 조합한다.
    heavyGuard: {
      count: 2, hp: 140, damage: 8, every: 1.7, range: 2.2,
      block: 2, armorMul: 0.75, respawn: 18, scale: 1.08,
      gates: {
        east:  { label: '청동', armorName: '청동 중갑', cloth: 0, metal: 1, ring: '#d99b52', ringHi: '#ffe0a3' },
        west:  { label: '흑철', armorName: '흑철 중갑', cloth: 5, metal: 3, ring: '#7d8da8', ringHi: '#b9c6dc' },
        south: { label: '은철', armorName: '은철 중갑', cloth: 3, metal: 3, ring: '#dce4ef', ringHi: '#ffffff' },
        north: { label: '청옥', armorName: '청옥 중갑', cloth: 2, metal: 4, ring: '#72efdd', ringHi: '#c8fff6' },
      },
    },
    // 구조물 첫 타격과 후속 타격을 분리해, 합류한 방어자와 방치된 성문을 함께 조율한다.
    gateCycle: { east: 6.3, south: 14.5, west: 36, north: 63 },
    wallCycle: 3, wallAttackers: 2,
    firstGateCycle: { east: 0.3, south: 1.75, west: 1.65, north: 1.45 },
    raidCooldown: 60, retreat: 30, renownEvery: 300, buildLock: 10,
    alert: 0.65, alarm: 0.30, alertTime: 8,
  };
  const CHAIN = { range: 4, rejoin: 6, reach: .35 };   // v0.30 연속 사냥 범위(칸)
  // 망루/포대 슬롯에 배치하는 성 방어 시설.
  const DEFENSE = {
    hp0: 50,
    hp: [60, 90, 130],
    // Each new flood distributes hero-facing troops across its marching lanes.
    screen: { east: { share: .56 }, south: { share: .65, attack: .54 }, north: { share: .68, attack: .85, reach: 2.1 } },
    // v2.34d 디펜스 D-1(설계_찐디펜스 2·9장): 거점 인구 비율 = 압력. 65% 징후 · 85% 확정 · 100% 넘침(출발).
    //   정찰 눈금: 전초 망루 또는 그 문 수비 인원 → 1단, 둘 다 → 2단. 70%부터 지휘소 '북 울려 바로 부르기'(callDelay초 뒤 출발, 골드·종족 재료 +15%)
    // v2.34g 디펜스 D-2(설계_공성AI4_디펜스D2_수치표 2장): 포대 × 적 병과 피해 배율. 첫 값, 밸런스는 나중.
    //   포대 → 줄: 궁수·성탑·노포 = bow, 마법 = magic, 투석 = stone, 톱날·가시 = blade, 기름 = oil
    //   (안티 표에서 파쇄병만 불리 포대가 없어 화살→파쇄 1.00을 .85로 — 오우거·충차조 같은 덩치는 화살이 덜 먹힌다)
    //   적 → 칸: 방패(오크·해골병) · 사수(해골궁수·돌고블린·오크창) · 돌격(고블린·늑대·멧돼지) · 파쇄(폭탄·충차조·오우거·대장) + 특수병
    matchup: {
      on: true,
      rows: { archer: 'bow', tower: 'bow', ballista: 'bow', magic: 'magic', catapult: 'stone', saw: 'blade', spike: 'blade', oil: 'oil' },
      cls: { orc: 'shield', skelSoldier: 'shield', skelarcher: 'archer', rockGob: 'archer', orcSpear: 'archer',
        goblin: 'rush', wolf: 'rush', boar: 'rush', bomber: 'breaker', ramcrew: 'breaker', ogre: 'breaker', captain: 'breaker' },
      bow:   { shield: .65, banner: .65, archer: 1.35, rush: 1.25, breaker: .85, ram: .50, ladder: 1.45, tunnel: .40, catapult: .75 },
      magic: { shield: 1.45, banner: 1.40, archer: 1.05, rush: .85, breaker: 1.25, ram: 1.15, ladder: 1.00, tunnel: .90, catapult: .80 },
      stone: { shield: 1.15, banner: 1.15, archer: 1.30, rush: .65, breaker: 1.10, ram: 1.60, ladder: .75, tunnel: .80, catapult: 1.65 },
      blade: { shield: .95, banner: .95, archer: .50, rush: 1.40, breaker: 1.35, ram: .85, ladder: 1.70, tunnel: 1.30, catapult: .30 },
      oil:   { shield: 1.30, banner: 1.25, archer: .40, rush: .95, breaker: 1.20, ram: 1.75, ladder: 1.35, tunnel: 1.60, catapult: .25 },
      oilStrip: 5,          // 불붙은 기름에 맞으면 5초 동안 방패 감쇄(방패 칸 1 미만·깃발 -45%) 해제
      cornerRange: 1.5,     // 모서리 망루 자리(top 80) 포대 사거리 +1.5칸
      strong: 1.3, weak: .85,   // 지휘소 판독 기준
    },
    // v2.34l 디펜스 D-3 1부(설계_디펜스D3_공성AI5 1-1·1-3절): 정찰 3단 = 2단 + 그 문 수비 2명 이상 → 65%부터 정확한 마릿수·특수병 종류·2파 확률.
    //   철벽 연승: 문 70%↑·구멍·침입 없이 이기면 +1(최대 5), 30~69% 유지, 30% 미만·구멍 -1, 결사항전 승리 절반, 내성 함락 0. 상자 골드·재료 +4%/단.
    //   벌은 연승 감소뿐(물약·장비·포대 손실 없음). 경제 페널티·회복 경로는 D-3 2부.
    // v2.34n 주인 결정("없애버려"): 공성 때 창고·가마솥 물약 약탈 없음. 함락 벌은 후유증(aftermath)·응급 복구비로만.
    noPotionLoot: true,
    scout3: { guards: 2 },
    // v2.34n 디펜스 D-3 2부(설계_디펜스D3_공성AI5 1-3절 ②): 패배 계단 후유증. 물약·장비·포대 손실 없음, 기다리거나 바로 수습.
    //   1 고전(문 30% 미만·구멍): 그 문 문지기 부활 +6초 60초 — 밀린 수리 맡기면 해제.
    //   2 외성 함락(결사항전 승리): 우물 양수 -25% 90초 — 일괄 수리·수습 60G·그 방면 거점 토벌로 해제.
    //   3 내성 함락: 응급 복구비 180G(보유 금화 15%·상한 200까지 바로, 나머지는 성벽 외상) + 우물 -40% 180초 — 수습 90G·거점 토벌로 해제.
    aftermath: {
      1: { name: '고전', dur: 60, respawnAdd: 6, well: 1, fee: 0 },
      2: { name: '외성 함락', dur: 90, respawnAdd: 0, well: .75, fee: 60 },
      3: { name: '내성 함락', dur: 180, respawnAdd: 0, well: .60, fee: 90, emergency: 180, payShare: .15, payCap: 200 },
    },
    streak: { max: 5, ironAt: .70, holdAt: .30, chestPer: .04 },
    scout: { stage1At: .65, stage2At: .85, earlyCallAt: .70, earlyBonus: .15, callDelay: 2, bigAt: 70, midAt: 40 },
    types: ['archer', 'catapult', 'oil', 'ballista', 'herb', 'saw'],
    allTypes: ['archer', 'ballista', 'saw', 'magic', 'catapult', 'oil', 'herb'],
    // v2.08a 두 갈래 정리 및 4문 주포대(4..11) 기본 타워 자동 배치 + 보조 포대(성벽 3단계~)
    auxUnlockWallLv: 3,
    gateSlots: { east: [4, 5], south: [6, 7], west: [8, 9], north: [10, 11] },
    auxSlots: [0, 1, 2, 3, 12, 13, 14, 15],
    auxBySide: { east: [0, 12], south: [2, 13], west: [1, 14], north: [3, 15] },
    branches: {
      bolt: ['archer', 'ballista', 'saw'],
      magic: ['magic', 'catapult', 'oil', 'herb'],
    },
    branchMeta: {
      bolt: { id: 'bolt', name: '석궁 갈래', base: 'archer', icon: '🏹', desc: '물리 · 정밀 · 관통 기계' },
      magic: { id: 'magic', name: '마법 갈래', base: 'magic', icon: '🔮', desc: '광역 · 장판 · 연금 지원' },
    },
    baseLv0: {
      archer: { name: '석궁 타워', icon: '🏹', hp: 50, dmg: 5, every: 1.25, range: 7.5, rangedBonus: 2.5, text: '빠른 단일 연사 · 적 원거리 사수 우선 저격' },
      magic:  { name: '마법 타워', icon: '🔮', hp: 50, dmg: 7, every: 2.80, range: 7.5, splash: 1.35, limit: 4, fly: 0.32, impactLife: 0.32, text: '뭉친 적 중심에 청록·보라 비전 범위 폭발' },
    },
    oil: { name: '기름 가마', short: '기름 가마', icon: '♨', cost: [120, 260, 510], dmg: [5, 8, 11], every: 14,
      range: 1.6, lip: .5, warn: .5, duration: 3, tick: 1, fireDuration: 5, fireMult: 2, text: '문턱에 기름을 붓는다' },
    ballista: { name: '쇠뇌 포대', short: '쇠뇌 포대', icon: '➶', cost: [130, 280, 560], dmg: [14, 22, 32], every: 3,
      range: 8, width: .8, limit: 3, largeMult: 1.5, text: '큰 적에게 강한 관통 사격' },
    herb: { name: '약초 솥', short: '약초 솥', icon: '♧', cost: [90, 200, 400], bonus: [.10, .15, .20], every: 4,
      range: 3, reserve: 50, text: '직접 마신 회복 물약 증폭' },
    saw: { name: '태엽 톱날', short: '태엽 톱날', icon: '⚙', cost: [160, 340, 680], dmg: [8, 12, 17], every: 22,
      trigger: 6, count: 30, range: 10, speed: 4, radius: 1.2, tick: .3, limit: 3, blast: 1.6, text: '밀집한 병력 사이로 톱날 발사' },
    slots: ['북동 망루', '남서 망루', '남동 망루', '북서 망루', '동벽 북쪽 포대', '동벽 남쪽 포대', '남벽 서쪽 포대', '남벽 동쪽 포대', '서벽 북쪽 포대', '서벽 남쪽 포대', '북벽 서쪽 포대', '북벽 동쪽 포대', '동벽 보조포대', '남벽 보조포대', '서벽 보조포대', '북벽 보조포대'],   // v0.32 성벽 위 포대 4곳 추가
    archer:   { name: '궁수탑', baseName: '석궁 타워', short: '석궁 타워', icon: '🏹', cost: [60, 150, 320], hp0: 50, dmg0: 5, dmg: [8, 12, 18], every0: 1.25, every: 1.1, range: 7.5, text: '빠르게 한 마리씩 · 원거리 사수 우선' },
    magic:    { name: '마법 타워', baseName: '마법 타워', short: '마법 타워', icon: '🔮', cost: [80, 180, 360], hp0: 50, dmg0: 7, dmg: [12, 19, 28], every0: 2.80, every: 2.5, range: 7.5, splash0: 1.35, splash: [1.45, 1.55, 1.70], limit0: 4, limit: [4, 5, 6], fly: 0.32, impactLife: 0.32, text: '뭉친 적에게 청록·보라 범위 폭발' },
    catapult: { name: '투석기', short: '투석기', icon: '🪨', cost: [140, 300, 600], dmg: [20, 32, 46], every: 3.2, range: 9.5, splash: 1.4, fly: 0.5, text: '느리지만 무리에 범위 피해' },
    // v2.08b 타워·문지기 강화(+1~+7) — 설계_성방어_v208 5장 임시값. 배열 칸 번호 = 강화 단계(+0~+7).
    // 실패해도 부서지지 않고 단계도 내려가지 않는다(재료·골드만 소모). 3번 연속 실패하면 4번째는 확정 성공.
    plus: {
      max: 7,
      rate: [1, .85, .70, .55, .45, .35, .25],          // 목표 단계 +1~+7 성공률 (칸 번호 = 목표-1)
      pity: 3,                                         // 연속 실패 3번 → 다음 시도 확정
      // 목표 단계별 비용. race = 그 문 방위의 들판 종족 재료(동 누더기 깃 조각 · 서 무쇠 조각 · 남 질긴 힘줄 · 북 묵은 뼛조각)
      cost: [
        { gold: 60,  jelly: 4 },
        { gold: 110, race: 4 },
        { gold: 170, race: 6 },
        { gold: 280, fortStone: 2 },
        { gold: 380, fortStone: 3 },
        { gold: 500, fortStone: 4, race: 8 },
        { gold: 700, fortStone: 6 },
      ],
      fortStone: { name: '수성 쐐기돌', short: '쐐기돌', icon: '◈',
        camp: { outpost: 1, village: 2, hq: 3 },       // 들판 거점 함락(기여자 전원)
        chestBase: 1, chestMax: 3 },                   // 성문 방어 승리 상자: 1 + 위협 단계(최대 3)
      grades: [
        { tier: 1, name: '나무', icon: '',   color: '#d6b48a', from: 0 },
        { tier: 2, name: '돌',   icon: '🌟', color: '#dce4ef', from: 4 },
        { tier: 3, name: '강철', icon: '⚡', color: '#72efdd', accent: '#ffe066', from: 7 },
      ],
      archer: { dmg: [5, 7, 9, 12, 16, 19, 23, 30], every: [1.25, 1.25, 1.25, 1.15, 1.10, 1.10, 1.05, 1.00],
        range: [7.5, 7.5, 7.5, 7.5, 8, 8, 8, 8.5], fireFrom: 4 },
      magic: { dmg: [7, 9, 12, 15, 21, 25, 30, 38], every: [2.8, 2.8, 2.8, 2.7, 2.6, 2.6, 2.5, 2.4],
        range: [7.5, 7.5, 7.5, 7.5, 8, 8, 8, 8.5], splash: [1.35, 1.35, 1.35, 1.45, 1.55, 1.55, 1.55, 1.70], limit: [4, 4, 4, 4, 5, 5, 5, 6] },
      // 특화 형태(쇠뇌·톱날·투석·가마)는 1단 수치 × 배율. 투석 범위·상한과 쇠뇌 관통 수도 마디마다 오른다.
      formMul: [1, 1.15, 1.3, 1.5, 1.8, 2.05, 2.35, 2.8],
      catapult: { splash: [1.4, 1.4, 1.4, 1.4, 1.5, 1.5, 1.5, 1.6], limit: [4, 4, 4, 4, 5, 5, 5, 6] },
      ballista: { limit: [3, 3, 3, 3, 4, 4, 4, 5] },
      herb: { bonus: [.10, .12, .14, .16, .19, .21, .23, .26] },
      hp: [50, 60, 75, 90, 110, 130, 155, 180],        // 고장 내구(고장 25초 뒤 자동 재가동 규칙은 그대로)
      guard: { hp: [140, 165, 195, 230, 285, 325, 370, 440], damage: [8, 9, 10, 11, 13, 14, 15, 17],
        block: [2, 2, 2, 2, 3, 3, 3, 3], respawn: [18, 18, 18, 18, 15, 15, 15, 12] },
      legacyLv: [0, 1, 2, 4],                          // 옛 1·2·3단 시설 → 자리 +1·+2·+4 (옛 저장 1회 환산)
      // 주인공 주연 안전장치(설계 7장): 대규모 침공(연합 침공 · 70기 이상 넘침)에서 주인공이 그 문 12칸 안에 없으면
      // 타워·문지기는 +4(돌)까지만 힘을 낸다. 넓은 들판 침공군에는 공성 대장(마무리 금지 대상)이 없어서 따로 둔다.
      hero: { bigCount: 70, range: 12, awayCap: 4 },
      // v2.08c 각성 자리 예약(지금은 고를 수 없음)
      awaken: {
        bolt:  ['관통 강철살', '세 갈래 속사', '서리 쐐기살'],
        magic: ['서리 빙결진', '비전 연쇄뢰', '인력의 소용돌이'],
        guard: ['방패 충격파'],
      },
    },
  };
  // v2.34b 공성 AI 2회차(설계_공성몬스터AI_안티그라비티 1장): 분대 작전. 분대가 every초마다 후보 목표에 점수를 매겨 고르고 lock초 동안 고집.
  // 점수 = 병과 기본(w) + hurt×(1−남은 비율) − def×수비 인원 − hero×주인공 − tower×살아 있는 포대 − fort×목책·개조 + keep(지금 작전) − travel(우회)
  const SIEGE_PLANS = {
    failedPlanPenalty: 22,
    commander: {
      engageDist: 10.0,
      everySec: 12.0,
      commandRadius: 7.0,
      forceLockSec: 8.0,
      weakSegThreshold: 0.45,
      fortifiedGuardsAt: 2,
      defaultPlan: 'GATE_RUSH',
      rangedSupportPlan: 'TURRET_SNIPE'
    },
    retreat: {
      pursuitRatio: .5,
      shatterRatio: 0.25,
      rallyDist: 11.5,
      rallyRadius: 2.5,
      retreatMaxSec: 4.5,
      retreatSpeedMul: 1.35,
      rallyWaitSec: 5.0,
      minRegroupCount: 8,
      maxRegroupsPerSiege: 1,
      chargeSpeedMul: 1.20,
      chargeDurSec: 4.0,
      fleeLifeSec: 3.5,
      routReturnPopRatio: 0.10,
      routReturnPopCap: 4
    },
    every: 3, lock: 9, keep: 18, size: 10, maxFlanks: 1, commit: .5,
    score: { hurt: 35, def: 12, hero: 25, tower: 8, fort: 15, travel: 10, slots: 6, breaker: 12, contact: 20 },   // contact: 근접 분대 절반 이상이 이미 그 목표 3칸 안이면(붙어 있으면) 더 고집
    fast: ['wolf', 'boar', 'goblin'],
    w: {
      heavy:  { GATE_RUSH: 20, WALL_BREAKER: 8 },
      fast:   { GATE_RUSH: 20, WEAK_FLANK: 26 },
      ranged: { GATE_RUSH: 10, TURRET_SNIPE: 18, WALL_BREAKER: 12, SCORCH_CHOKE: 6 },
    },
    names: { GATE_RUSH: '정문 돌격', WALL_BREAKER: '성벽 파쇄', TURRET_SNIPE: '포대 저격', WEAK_FLANK: '약한 문 우회', SCORCH_CHOKE: '문 앞 독안개', LADDER_SCALE: '사다리 강습', SAPPER_TUNNEL: '땅굴 침투', DECOY_FEINT: '양동 미끼' },
  };
  // v2.34e 공성 AI 3회차(설계_공성몬스터AI 4장): 특수병·병기 5종(새 그림 없이 기존 몹 + 코드 도형) + 독안개·양동 미끼.
  //   침공(분지 거점 출격) 첫 무리에 minCount 이상이면 섞인다. 색은 빨강·진한 주황 금지.
  const SIEGE_UNITS = {
    boss: {
      spawnAtCount: 40,
      heroFinishAt: 70,
      kindBySide: { east: 'gobChief', south: 'silverWolf', west: 'ogre', north: 'graveGiant' },
      hpMulUnder70: 2.4,
      aura: {
        radius: 4.5,
        cycleMul: 0.80,
        moveMul: 1.15,
        rangedTakenMul: 0.80,
        minCycleMul: 0.72,
        minTakenMul: 0.45
      },
      collapse: {
        shockRadius: 6.0,
        shockStunSec: 1.2,
        nearRadius: 8.0,
        hurtHpRatio: 0.60,
        retreatShare: 0.65,
        fullRoutBelowRatio: 0.30
      }
    },
    alerts: {
      BOSS_APPEAR:    { text: '적군 대장이 나타나 공성군을 독려합니다', color: '#E6D26A' },
      BOSS_DECREE:    { text: '대장이 군기를 흔들어 총돌격을 명합니다', color: '#A674FF' },
      BOSS_ROUT:      { text: '대장이 쓰러지자 적군 대열이 무너집니다', color: '#4ED4C6' },
      ENEMY_RETREAT:  { text: '밀려난 적군 잔당이 큰길로 물러납니다',   color: '#B8DCF8' },
      ENEMY_REGROUP:  { text: '흩어진 적군이 후속대와 합쳐 밀려옵니다', color: '#98E05C' },
    },
    mix: true,
    minCount: { banner: 20, ladder: 20, sapper: 24, ram: 30, catapult: 40 },
    ram:      { hp: 3.2, rangedTaken: .5, gate: 2 },
    banner:   { hp: 1.5, radius: 1.8, taken: .55, hasteR: 2.2, haste: .15 },
    ladder:   { setup: 1.5, hp: 140, climbGap: .83, climbTime: 1.6, cap: 8, pick: 6, hitEvery: 1.2, towerDps: 10, heroDps: 45, heroR: 1.6, fallStun: 1 },
    sapper:   { out: 6.5, dig: 4.5, move: 3, segDmg: 35, escorts: 3, popStun: 1, digTaken: 3 },
    catapult: { hp: 260, spd: .45, range: 7.2, every: 5.5, warn: 1.5, segDmg: 45 },
    choke:    { radius: 2.2, life: 7, warn: 1.3, every: 16, guards: 2, gateTaken: 1.25, allyDps: 6 },
    decoy:    { minCount: 40, chance: .35, size: 6, speed: 1.5 },
    colors:   { bossRingOuter: '#A674FF', bossRingInner: '#E6D26A', retreatFlag: '#B8DCF8', regroupPulse: '#98E05C', ladder: '#b8dcf8', tunnel: '#a674ff', catapult: '#f2b84b', choke: '#98e05c', banner: '#7c9ab8', flag: '#e0aaff', ram: '#8a6a40' },
  };
  const SIEGE_ROLE = {
    bomber: { gate: 1, wall: 1, cooldown: 1, range: 1 },
    ramcrew: { gate: 2, wall: 1, cooldown: 1.5, range: 1.25 },
    skelarcher: { gate: 1, wall: 1, cooldown: 3.5, range: 4.8, facility: 6 },
    goblin: { gate: 0.75, wall: 0.75, cooldown: 1.5, range: 1 },
    rockGob: { gate: 0.75, wall: 0.75, cooldown: 3.4, range: 4, facility: 6 },
    wolf: { gate: 0.75, wall: 0.5, cooldown: 1.2, range: 1.2 },
    boar: { gate: 1.5, wall: 1, cooldown: 1.8, range: 1.2 },
    orc: { gate: 1, wall: 1, cooldown: 1.5, range: 1.25 },
    orcSpear: { gate: 1, wall: 1, cooldown: 3.0, range: 4.5, facility: 9 },
    ogre: { gate: 2.25, wall: 1.25, cooldown: 2.4, range: 1.7 },
    skelSoldier: { gate: 1, wall: 1, cooldown: 1.6, range: 1.2 },
    captain: { gate: 1.75, wall: 1.25, cooldown: 2, range: 1.7 },
  };
  // v2.34i 공성 AI 4회차(설계_공성AI4_디펜스D2_수치표 1장): 방면 × 위협 ★0~3 편성. 첫 값, 밸런스는 나중.
  //   ★ = 침공 첫 무리 수(threatAt 24·40·60 이상이면 ★1·★2·★3). min 미만이면 특수병 없음. 땅굴(tunnel)은 sapper 키.
  //   bias = 분대 작전 점수 가산(±18 이내, 주인공 -25를 혼자 뒤집지 못함). 안티 표의 DECOY_FEINT는 미끼 확률(decoy)로만 반영.
  //   wave2: 확률 · 지연 초 · 비율(그 비율만큼 첫 무리에서 떼어 지연 뒤 같은 문으로 2파).
  const SIEGE_MIX = {
    threatAt: [24, 40, 60],
    east: [
      { min: 20, specials: { ladder: 2 }, bias: { GATE_RUSH: -6, WEAK_FLANK: 6 }, decoy: 0.15, wave2: { chance: 0.1, delay: 18, ratio: 0.4 } },
      { min: 24, specials: { ladder: 2, sapper: 1 }, bias: { GATE_RUSH: -8, WALL_BREAKER: 2, TURRET_SNIPE: 4, WEAK_FLANK: 10 }, decoy: 0.3, wave2: { chance: 0.25, delay: 17, ratio: 0.45 } },
      { min: 30, specials: { ladder: 3, sapper: 2, banner: 1 }, bias: { GATE_RUSH: -10, WALL_BREAKER: 4, TURRET_SNIPE: 6, WEAK_FLANK: 14, SCORCH_CHOKE: 4 }, decoy: 0.48, wave2: { chance: 0.45, delay: 16, ratio: 0.5 } },
      { min: 40, specials: { ladder: 4, sapper: 3, banner: 1, catapult: 1 }, bias: { GATE_RUSH: -10, WALL_BREAKER: 6, TURRET_SNIPE: 8, WEAK_FLANK: 16, SCORCH_CHOKE: 6 }, decoy: 0.65, wave2: { chance: 0.65, delay: 15, ratio: 0.55 } },
    ],
    west: [
      { min: 20, specials: { ram: 1 }, bias: { GATE_RUSH: 8, WALL_BREAKER: 6, WEAK_FLANK: -6 }, decoy: 0, wave2: { chance: 0.1, delay: 22, ratio: 0.45 } },
      { min: 24, specials: { ram: 1, banner: 1 }, bias: { GATE_RUSH: 12, WALL_BREAKER: 10, TURRET_SNIPE: 2, WEAK_FLANK: -8 }, decoy: 0.05, wave2: { chance: 0.25, delay: 20, ratio: 0.5 } },
      { min: 30, specials: { ram: 2, banner: 2, catapult: 1 }, bias: { GATE_RUSH: 15, WALL_BREAKER: 14, TURRET_SNIPE: 4, WEAK_FLANK: -10, SCORCH_CHOKE: 4 }, decoy: 0.1, wave2: { chance: 0.45, delay: 19, ratio: 0.55 } },
      { min: 40, specials: { ram: 2, banner: 3, sapper: 1, catapult: 2 }, bias: { GATE_RUSH: 18, WALL_BREAKER: 16, TURRET_SNIPE: 6, WEAK_FLANK: -10, SCORCH_CHOKE: 6 }, decoy: 0.15, wave2: { chance: 0.6, delay: 18, ratio: 0.65 } },
    ],
    south: [
      { min: 20, specials: { ladder: 2 }, bias: { GATE_RUSH: -4, WALL_BREAKER: 2, TURRET_SNIPE: 4, WEAK_FLANK: 8 }, decoy: 0.1, wave2: { chance: 0.15, delay: 15, ratio: 0.45 } },
      { min: 24, specials: { ladder: 3, sapper: 1 }, bias: { GATE_RUSH: -4, WALL_BREAKER: 6, TURRET_SNIPE: 4, WEAK_FLANK: 12 }, decoy: 0.22, wave2: { chance: 0.35, delay: 14, ratio: 0.5 } },
      { min: 30, specials: { ladder: 4, sapper: 2, banner: 1 }, bias: { GATE_RUSH: -2, WALL_BREAKER: 10, TURRET_SNIPE: 6, WEAK_FLANK: 15, SCORCH_CHOKE: 2 }, decoy: 0.35, wave2: { chance: 0.55, delay: 13, ratio: 0.55 } },
      { min: 40, specials: { ladder: 5, sapper: 3, banner: 1, ram: 1 }, bias: { GATE_RUSH: 2, WALL_BREAKER: 12, TURRET_SNIPE: 8, WEAK_FLANK: 18, SCORCH_CHOKE: 4 }, decoy: 0.45, wave2: { chance: 0.75, delay: 12, ratio: 0.6 } },
    ],
    north: [
      { min: 20, specials: { banner: 1 }, bias: { WALL_BREAKER: 4, TURRET_SNIPE: 6, WEAK_FLANK: -4, SCORCH_CHOKE: 6 }, decoy: 0.05, wave2: { chance: 0.15, delay: 20, ratio: 0.45 } },
      { min: 24, specials: { banner: 1, catapult: 1 }, bias: { GATE_RUSH: 2, WALL_BREAKER: 6, TURRET_SNIPE: 10, WEAK_FLANK: -4, SCORCH_CHOKE: 10 }, decoy: 0.15, wave2: { chance: 0.3, delay: 19, ratio: 0.5 } },
      { min: 30, specials: { banner: 2, sapper: 1, catapult: 2 }, bias: { GATE_RUSH: 4, WALL_BREAKER: 10, TURRET_SNIPE: 14, WEAK_FLANK: -2, SCORCH_CHOKE: 14 }, decoy: 0.25, wave2: { chance: 0.5, delay: 18, ratio: 0.6 } },
      { min: 40, specials: { ram: 1, banner: 2, sapper: 2, catapult: 3 }, bias: { GATE_RUSH: 6, WALL_BREAKER: 12, TURRET_SNIPE: 16, SCORCH_CHOKE: 18 }, decoy: 0.35, wave2: { chance: 0.7, delay: 16, ratio: 0.65 } },
    ],
  };
  const NESTS = {
    cave:    { name: '고블린 굴', icon: '👹', gap: 36, legacyMax: 14, main: 'goblin', side: 'east', captain: 'gobChief' },
    lookout: { name: '고블린 망루', icon: '👹', gap: 41, legacyMax: 14, main: 'goblin', special: 'rockGob', side: 'east', captain: 'gobChief' },
    den:     { name: '늑대 굴', icon: '🐺', gap: 40, legacyMax: 15, main: 'wolf', side: 'south', captain: 'wolf' },
    watch:   { name: '무너진 감시탑', icon: '🐺', gap: 46, legacyMax: 15, main: 'wolf', special: 'boar', specialAt: 50, side: 'south', captain: 'wolf' },
    mine:    { name: '오크 광산', icon: '🪓', gap: 52, legacyMax: 15, main: 'orc', special: 'ogre', specialAt: 75, side: 'west', captain: 'ogre', needs: 'watch' },
    fort:    { name: '오크 요새', icon: '🪓', gap: 58, legacyMax: 15, main: 'orc', special: 'orcSpear', side: 'west', captain: 'orc', needs: 'watch' },
    crypt:   { name: '잠든 지하 묘지', icon: '💀', gap: 50, legacyMax: 16, main: 'skelSoldier', side: 'north', captain: 'skelSoldier', needs: 'fort' },
    spire:   { name: '해골 첨탑', icon: '💀', gap: 55, legacyMax: 16, main: 'skelSoldier', side: 'north', captain: 'skelSoldier', needs: 'fort' },
  };

  // v0.22b 멀리 있는 몬스터 잠재우기 (계산 절약). 잠든 몬스터는 제자리에 멈춤.
  const SLEEP = { wake: 24, sleep: 32, calm: 5 };
  // v0.22c 무료 마을 귀환 (H): 제자리에서 잠깐 집중 → 마을 안으로. 움직이거나 맞으면 취소. 전투(습격·보스·탑·고개 전투) 중엔 불가
  const RECALL = { cast: 1.5 };

  // 지역 재화 교차 사용 (마을 완성 후 선택 강화, 1회씩)
  const CROSS = [
    { id: 'conc4', where: 1, name: '농도 4단계', cost: { essence: 8 }, need: 'conc3', text: '빨강 11 · 주황 36 회복' },
    { id: 'conc5', where: 1, name: '농도 5단계', cost: { essence: 14 }, need: 'conc4', text: '빨강 12 · 주황 40 회복' },
    { id: 'smithy3r2', where: 2, name: '고원 대장간 3단계', cost: { essence: 6 }, text: '고원에서 공격력 +3' },
    { id: 'tower3r2', where: 2, name: '고원 망루 3단계', cost: { ore: 12 }, text: '고원 습격 예고 2.5초' },
    { id: 'smithy3r1', where: 1, name: '들판 대장간 3단계', cost: { ore: 16 }, text: '들판에서 공격력 +3' },
  ];

  // 떠난 지역 어려움 모드 (코덱스 첫 시험값): 적 체력 ×1.25, 공격 ×1.10, 골드·경험치 ×1.15, 증표 없음
  // v0.21 마을 맵 (아이디어노트 04 — 셋 합의: 성문으로 들어가는 별도 마을 맵, 성문 안 3초 보급, NPC 말 걸기)
  // 본성은 38×38이며 네 성문이 중심 십자대로에서 만난다.
  // 화면: x+y 작을수록 위, x>y 오른쪽, x<y 왼쪽.
  const INNER_SANCTUM = { x0: 12, y0: 12, x1: 25, y1: 25, pocket: { x0: 9, y0: 9, x1: 17, y1: 17 }, arch: [18, 19], backH: 14, frontH: 10 };
  const TOWNMAP = {
    rect: { x0: 19, y0: 19, n: 38 },
    speed: 1.3,                       // 마을 안 걷기 속도 배율
    talkR: 1.8,                       // NPC·게시판 말 걸기 거리
    // NPC는 지나갈 수 있음 (막히면 길이 꼬여서 — 그림만 서 있음)
    spawn: [23.2, 22.2],  // 분지의 성 광장 시작 위치(마을 안 좌표)
    fieldGate: [1.7, 1.7], fieldGateR: 0.9, fieldOut: [3.4, 3.4],
    plaza: { c: [21.5, 21.5], rect: [13, 13, 12, 12] }, road: [17, 18, 19, 20],
    blocks: {
      inn: [13, 3, 3, 3],
      depot: [10, 11, 6, 5], well: [20, 20, 3, 3], treasury: [4, 5, 3, 3],
      tower: [21, 3, 3, 3], regionalTower: [31, 2, 4, 4], guild: [3, 22, 3, 3],
      melee1: [4, 29, 1, 1], melee2: [4, 32, 1, 1],
      target1: [8, 29, 1, 1], target2: [8, 32, 1, 1],
      stall: [29, 21, 2, 2], cart: [21, 29, 2, 2], smithy: [33, 12, 3, 3],
      shop: [28, 14, 3, 3], bench: [13, 29, 3, 3],
    },
    training: { yard: [4, 29, 5, 4], targets: ['melee1', 'melee2', 'target1', 'target2'],
      feet: [[5.5, 29.5], [5.5, 32.5], [5.5, 30.5], [5.5, 31.5]] },
    passage: { id: 'passGate', name: '바람 고개 관문', at: [3.5, 16.4], opens: 'pass' },
    spots: [
      { id: 'depot', name: '물약 창고', at: [14.5, 16.8], opens: 'depot' },
      { id: 'spareChest', name: '예비 장비 금고함', at: [32.5, 16.2], opens: 'vault' },
      { id: 'treasury', name: '개인 창고 · 금고', at: [7.6, 6.5], opens: 'treasury' },
      { id: 'guard', name: '경비대장', at: [23.7, 7.7], opens: 'build', npc: true },
      { id: 'towerDoor', name: '지역 탑 입구', at: [33, 6.6], opens: 'tower' },
      { id: 'guild', name: '모험가 길드', at: [6.6, 23.5], opens: 'guild' },
      { id: 'training', name: '훈련장', at: [6.5, 33.6], opens: 'guild' },
      { id: 'board', name: '의뢰 게시판', at: [8.2, 16.3], opens: 'stages' },
      { id: 'potion', name: '물약 상인', at: [31.3, 25.8], opens: 'shop', npc: true },
      { id: 'coach', name: '마부', at: [21.1, 32.1], opens: 'travel', npc: true },
      { id: 'smith', name: '대장장이', at: [35.1, 16.6], opens: 'build', npc: true },
      { id: 'shopFront', name: '물약 본점', at: [29.5, 17.4], opens: 'shop' },
      { id: 'alch', name: '연금술사', at: [18.2, 31.6], opens: 'alchemy', npc: true },
      { id: 'eastWellTap', name: '동문 약수 급수전', at: [26.6, 17.4], opens: 'depot' },
      { id: 'inn', name: '모험가 여관', at: [16.6, 4.5], opens: 'inn' },
    ],
  };
  TOWNMAP.aliases = {vault: 'treasury'};
  const INNER_POSTS = {east:{x:24.5,y:12.5},south:{x:24.5,y:24.5},west:{x:12.5,y:24.5},north:{x:16.5,y:10.5}};
  const WALL_POSTS = [17.25, 20.75].flatMap((offset, index) =>
    [['north', offset, 0], ['east', 38, offset], ['south', offset, 38], ['west', 0, offset]]
      .map(([side, x, y]) => ({ side, index, x, y })));
  const ESCORT_158 = {
    escortCart: {capacities:[120,180,240], refillRange:2, refillEvery:1, refillBatch:6, refillTriggerRatio:.70,
      hitRadius:.85, hitCd:1.5, hitLoss:2, heavyLoss:4, maxLossRatio:.15},
    formations: {
      order:['auto','column','wedge','line'], auto:{name:'자동',short:'자동'},
      column:{name:'종대',short:'종대⠇',heroTaken:1,splashRatio:.25,dpsMul:.95,cartShield:0},
      wedge:{name:'쐐기',short:'쐐기▲',heroTaken:.94,splashRatio:.50,dpsMul:1,cartShield:.5,shoulderRange:2.2},
      line:{name:'횡대',short:'횡대⋯',heroTaken:1.05,splashRatio:.52,dpsMul:1.08,cartShield:0},
      hysteresis:{combatHold:2.5,autoSwitchGap:2,narrowWidth:3,wideWidth:8,wideFoes:4}
    }
  };
  const FIELD_ESCORT = {
    range:18, respawn:.6, reinforcementStrength:.65, allyTaken:.65,
    pairTaken:.50, heroTaken:.65, columnTaken:.66, columnOutput:.96, lineSplash:.32
  };
  const GUILD = {
    classes: Object.fromEntries([
      ['knight',30,5,1.25,2.6,2,'앞줄','가로막기','🛡'],
      ['lancer',25,5,1.35,3.1,1,'앞줄','돌진 끊기','🔱'],
      ['berserker',24,6,1.40,2.2,1,'앞줄','회전 베기','🪓'],
      ['dual',21,4,1.00,1.6,1,'앞줄','연속 베기','⚔'],
      ['archer',21,5,1.25,6,1,'뒷줄','세 줄기 관통','🏹'],
      ['crossbow',20,7,1.80,6.4,1,'뒷줄','큰 적 저격','🎯'],
      ['thrower',19,4,1.15,4.8,1,'뒷줄','폭탄 비수','🗡'],
      ['mage',17,3,1.65,5.2,1,'지원','가시 뼈 지대','🦴'],
      ['wizard',17,5,1.45,5,1,'뒷줄','불덩이','☄'],
      ['peddler',20,3,1.45,1.9,1,'앞줄','수레 휘두르기','⚗'],
    ].map(([cls,hp,attack,every,range,block,line,skill,icon]) =>
      [cls,{cls,name:cls === 'peddler' ? '약장수' : CLASSES[cls].name,hp,attack,every,range,block,line,skill,icon,wall:line !== '앞줄'}])),
    grades: {
      normal: {name:'일반', stars:'', hp:1, attack:1, hire:1, pay:1},
      elite: {name:'정예', stars:'★', hp:1.15, attack:1.05, hire:1.35, pay:1.10},
      hero: {name:'영웅', stars:'★★', hp:1.15, attack:1.05, hire:1.80, pay:1.25},
    },
    limits: [null, {roster:4,posts:2,nests:1,elite:10,hero:0},
      {roster:6,posts:4,nests:2,elite:20,hero:2}, {roster:8,posts:8,nests:3,elite:30,hero:5}],
    escortCart: {...ESCORT_158.escortCart, capacities:[60,90,120],hitRadius:1.05},
    formations: {
      ...ESCORT_158.formations,
      wedge:{...ESCORT_158.formations.wedge,heroTaken:.92,splashRatio:.38},
      line:{...ESCORT_158.formations.line,heroTaken:1.06,splashRatio:.44},
      dungeon:{wideFoes:4,wedge:{...ESCORT_158.formations.wedge,splashRatio:.38},
        line:{...ESCORT_158.formations.line,splashRatio:.44}},
      hysteresis:{...ESCORT_158.formations.hysteresis,wideFoes:3}
    },
    cart: { capacities:[300,450,600], sharpen:.08, swingRadius:2.1 },
    escort: { caps:[0,.20,.32,.36], pocket:14, orange:2, leash:8, tint:'grayscale(.55) sepia(.35) hue-rotate(150deg) saturate(1.25) brightness(.84)' },   // v0.59b 동행: 청록빛 길드 망토 톤으로 주인공과 확실히 구분
    dispatch: {
      scout:{name:'얕은 정찰',seconds:90,damage:.70}, boss:{name:'보스방 도전',seconds:180,damage:1},
    },
    recommend: {cave:'앞줄 한 명이 길을 열어요', watch:'마법사와 장궁수처럼 뒷줄 둘이면 일찍 돌아와요',
      lookout:'소환 법사를 곁에 두고 보급을 아끼세요', den:'앞줄과 장궁수로 길을 살피세요',
      mine:'단단한 앞줄을 세워 보세요', spire:'원거리 둘과 소환 법사를 추천해요',
      fort:'앞줄 둘이 깊은 길에 유리해요', crypt:'소환 법사와 앞줄을 함께 보내세요'},
    quotes: {
      peddler:['약병을 세어 봤어.','공이도 손질했어.'],
      wizard:['불씨가 남았어.','다음 주문도 준비됐어.'],
      knight:['방패가 버텼어.','모두 내 뒤로!'], lancer:['돌진을 끊었어.','창끝에 길이 있어.'],
      berserker:['한 판 더 갈까?','도끼날은 멀쩡해.'], dual:['틈이 보였어.','두 칼이면 충분해.'],
      archer:['발자국을 읽었어.','다음 길도 알아.'], crossbow:['한 발이면 돼.','조준 끝.'],
      thrower:['단검은 챙겼지.','손이 더 빨랐어.'], mage:['뼈들이 길을 찾았어.','다들 잘 버텼어.'],
    },
    gateDamage:.75, postDamage:.30, postRange:1.25, specialtyCd:12, tint:'saturate(.73)',
  };
  const WELL = {
    levels: [null,
      {name:'나무 손펌프', redPerMin:3, orangePerMin:0, offlineHrs:8, workers:1, cost:null},
      {name:'통나무 홈통 펌프', redPerMin:5, orangePerMin:0, offlineHrs:9, workers:1, cost:{gold:300,jelly:6}},
      {name:'무쇠 쌍펌프', redPerMin:8, orangePerMin:.5, offlineHrs:10, workers:2, stage:2, cost:{gold:850,fang:10}},
      {name:'청동 연금 펌프탑', redPerMin:12, orangePerMin:1, offlineHrs:11, workers:2, boss1:true, cost:{gold:2000,essence:8}},
      {name:'대형 수차 펌프장', redPerMin:16, orangePerMin:1.5, offlineHrs:12, workers:3, boss1:true, cost:{gold:4500,essence:12,ore:12}}
    ],
    publicDrain: {basePerMin:.8, perRosterPerMin:.3}
  };
  const DEPOT = { cap: 99999, pts: { red: 1, orange: 2 }, steps: [0, 1, 60, 180, 360, 600, 2000, 6000, 20000, 60000],
    publicFloor: 50, raidLoss: { pct: .015, redMin: 2, redMax: 60, orangeMin: 1, orangeMax: 15, siegeCapPct: .12, siegeCapPts: 600 } };
  const VAULT_STEPS = [0, 1, 100, 220, 440, 850];

  const HARD = { hp: 1.25, atk: 1.10, reward: 1.15,
    trophy: { 1: '험지의 늪 깃발' } };   // v5: 어려움 보스 첫 승 기념 장식 (마을에 깃발)

  // 마을 건물 (안티그라비티 의견: 4개, 훈련장 효과는 대장간 2단계에 합침). cost = 들판 증표
  const BUILDINGS = {
    bench: { name: '연금술 작업대', icon: '⚗', need: true, cost: [3, 5], goldX:[320,680],
             text: ['물약 강화 불가', '물약 강화 1단계까지', '물약 강화 3단계까지','돌가죽 물약 제조','가시 물약 제조'], alcCap: [0, 1, 3, 3, 3] },
    // v0.24b 상점 업그레이드 (코덱스 아이디어노트_06): 3·4단계는 그 지역 보스 첫 승리 후 골드로 (goldX)
    shop:  { name: '물약 상점', icon: '🏪', need: true, cost: [3, 5], goldX: [320, 680],
             text: ['기본 가격', '빨강×50 95 · 주황×10 38골드', '빨강×50 90 · ×100 180 · 주황×10 35골드', '빨강×100 175골드', '빨강×200 340골드'],
             red50: [100, 95, 90, 90, 90], orange10: [80, 76, 70, 70, 70], red100: [0, 0, 180, 175, 175], red200: [0, 0, 0, 0, 340] },
    smithy: { name: '대장간', icon: '⚒', cost: [3, 5], gold: [120, 280], goldX: [520, 1000],
             text: ['강화 +3까지', '공격력 +1 · 강화 +4까지', '공격력 +2 · 공속 단계 1레벨 일찍(Lv5→4, 7→6, 9→8) · 강화 +5까지', '강화 +6까지', '연마석 10% 할인'],
             atk: [0, 1, 2, 2, 2], earlyTier: [false, false, true, true, true], stoneMul: [1, 1, 1, 1, 0.9] },
    tower: { name: '망루', icon: '🗼', cost: [2, 4],
             text: ['습격 방향 예고 1초', '예고 1.5초', '예고 2초 · 늑대 돌진 예고 +0.3초'], warn: [1, 1.5, 2], chargeTell: [0, 0, 0.3] },
  };

  // v0.24a 장비 + 대장간 파괴 강화 (사장님 아이디어노트 06 · 숫자 = 코덱스 의견 아이디어노트_06_코덱스의견.md, 사장님이 "확률·시스템은 맡길게")
  // 안전 구간(+0→+3)은 100%. 그 뒤 실패하면 장비가 부서져 사라짐 → 대장간에서 기본 장비를 다시 삼.
  // 첫 출시: 양쪽 +3 = 보급 목표, +4~+6 = 선택 투자. +7 이상은 보스 재측정·연마석 공급 정한 뒤 개방.
  // v0.42a 강화 개편 (사장님: "노강화템은 기능 거의없다가 몇강 이상에서 발현되는걸로 그냥 1부터 날라가게 하고 강화 확률은 희박하게 강화 주문서는 던전 또는 타워 사냥에서 먹을수 있게")
  //  - 안전 강화 없음: +0→+1 부터 실패하면 장비가 부서짐
  //  - 강화 주문서는 상점에서 못 삼. 던전·탑(지하 던전·탑 층) 사냥에서만 드랍
  //  - 노강화는 거의 0. +4 '발현', +7 '각성'에서 능력치가 크게 뛴다
  const GEAR = {
    weapon: { label: '무기', names: { knight: '녹슨 양손검', archer: '낡은 단궁', mage: '마른 나무 지팡이', dual: '낡은 쌍검', berserker: '녹슨 도끼', lancer: '낡은 창', crossbow: '낡은 석궁', thrower: '무딘 투척 비수', wizard: '낡은 마법 지팡이', peddler: '나무 절구공이' }, base: 0, price: 30 },
    armor:  { label: '갑옷', names: { knight: '낡은 가죽 갑옷', archer: '낡은 가죽 갑옷', mage: '낡은 가죽 갑옷', dual: '낡은 가죽 갑옷', berserker: '낡은 가죽 갑옷', lancer: '낡은 가죽 갑옷', crossbow: '낡은 가죽 갑옷', thrower: '낡은 가죽 갑옷', wizard: '푸른 천 로브', peddler: '두툼한 가죽 앞치마' }, base: 0, price: 24 },
    stone:  { weapon: { name: '무기 강화 주문서' }, armor: { name: '방어구 강화 주문서' } },
    safe: 0,
    // v2.06a: 전 직업 단일 성공 확률 (+0→+12). 안전 구간 없음, +0~+5 성공 시 20% 두 계단 도약
    rate: [0.75, 0.62, 0.48, 0.38, 0.25, 0.15, 0.10, 0.035, 0.02, 0.012, 0.007, 0.004],
    max: 12,
    cap: [12, 12, 12, 12, 12],   // 대장간 단계와 상관없이 +12까지 (확률이 상한 역할)
    // v2.06a: 매 단계(+1~+12) 반드시 +1 이상 상승 (빈 단계 0개). +4 발현 · +7 각성 도약
    weaponTable: [0, 1, 2, 3, 5, 6, 8, 14, 16, 19, 23, 27, 32],
    armorTable:  [0, 1, 2, 3, 4, 5, 6, 9, 10, 12, 14, 16, 19],
    shieldTable: [0, 1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 13, 15],
    beltTable:   [0, 1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 13, 15],
    awaken: { 4: '발현', 7: '각성' },
    drop: { mob: 0.05, elite: 0.35, boss: 3, regionTower: 0.5 },   // 주문서 드랍 (boss = 확정 개수, regionTower = 층 클리어당 확률)
    weaponBonus: (n) => GEAR.weaponTable[Math.max(0, Math.min(n | 0, 12))],
    armorBonus:  (n) => GEAR.armorTable[Math.max(0, Math.min(n | 0, 12))],
    shieldBonus: (n) => GEAR.shieldTable[Math.max(0, Math.min(n | 0, 12))],
    beltBonus:   (n) => GEAR.beltTable[Math.max(0, Math.min(n | 0, 12))],
    slotBonus:   (slot, n) => slot === 'weapon' ? GEAR.weaponBonus(n) : slot === 'shield' ? GEAR.shieldBonus(n) : slot === 'belt' ? GEAR.beltBonus(n) : GEAR.armorBonus(n),
  };


  const GEAR_BENCH = {
    5:  { poor: { w: 0, a: 0, smithy: 0, conc: 0, combo: 0, mastery: 0 }, normal: { w: 0, a: 0, smithy: 1, conc: 1, combo: 1, mastery: 0 }, best: { w: 2, a: 3, smithy: 1, conc: 2, combo: 2, mastery: 0 } },
    8:  { poor: { w: 1, a: 1, smithy: 0, conc: 1, combo: 0, mastery: 0 }, normal: { w: 2, a: 1, smithy: 1, conc: 2, combo: 1, mastery: 0 }, best: { w: 2, a: 3, smithy: 2, conc: 3, combo: 2, mastery: 0 } },
    10: { poor: { w: 1, a: 1, smithy: 1, conc: 2, combo: 1, mastery: 0 }, normal: { w: 2, a: 2, smithy: 2, conc: 2, combo: 2, mastery: 0 }, best: { w: 4, a: 2, smithy: 2, conc: 3, combo: 3, mastery: 0 } },
    12: { poor: { w: 2, a: 1, smithy: 1, conc: 2, combo: 1, mastery: 0 }, normal: { w: 4, a: 1, smithy: 2, conc: 3, combo: 2, mastery: 0 }, best: { w: 4, a: 3, smithy: 3, conc: 4, combo: 3, mastery: 0 } },
    15: { poor: { w: 2, a: 1, smithy: 2, conc: 3, combo: 2, mastery: 0 }, normal: { w: 4, a: 3, smithy: 3, conc: 4, combo: 3, mastery: 0 }, best: { w: 5, a: 4, smithy: 3, conc: 5, combo: 3, mastery: 0 } },
    18: { poor: { w: 4, a: 2, smithy: 2, conc: 3, combo: 2, mastery: 0 }, normal: { w: 4, a: 3, smithy: 3, conc: 5, combo: 3, mastery: 0 }, best: { w: 5, a: 4, smithy: 3, conc: 5, combo: 3, mastery: 0 } },
    30: { poor:{w:5,a:4,smithy:3,conc:5,combo:3,mastery:3}, normal:{w:6,a:5,smithy:3,conc:5,combo:3,mastery:3}, best:{w:7,a:6,smithy:3,conc:5,combo:3,mastery:4} },
    27: { poor:{w:5,a:3,smithy:3,conc:4,combo:3,mastery:2}, normal:{w:6,a:4,smithy:3,conc:5,combo:3,mastery:2}, best:{w:7,a:5,smithy:3,conc:5,combo:3,mastery:3} },
    24: { poor:{w:4,a:3,smithy:2,conc:4,combo:2,mastery:1}, normal:{w:5,a:4,smithy:3,conc:5,combo:3,mastery:2}, best:{w:6,a:5,smithy:3,conc:5,combo:3,mastery:2} },
    22: { poor: { w: 4, a: 2, smithy: 2, conc: 3, combo: 2, mastery: 1 }, normal: { w: 5, a: 3, smithy: 3, conc: 5, combo: 3, mastery: 1 }, best: { w: 6, a: 4, smithy: 3, conc: 5, combo: 3, mastery: 1 } },
  };

  // 포대는 문 양옆, 모서리 순서. 사수는 첫 자리 궁수, 둘째 자리 석궁수.
  const CASTLE_BENCH = {
    east: { lv: 5,
      poor:   {wallLv:1, defs:[], shooters:[]},
      normal: {wallLv:1, defs:[['archer',2],['catapult',1]], shooters:['normal']},
      best:   {wallLv:2, defs:[['catapult',2],['archer',2],['archer',1]], shooters:['elite','elite'], wedge:false, mod:'bar'},
    },
    south: { lv: 8,
      poor:   {wallLv:1, defs:[['archer',1],['catapult',1]], shooters:[]},
      normal: {wallLv:2, defs:[['catapult',2],['archer',2]], shooters:['normal','normal']},
      best:   {wallLv:3, defs:[['oil',2],['catapult',3],['archer',3]], shooters:['elite','elite']},
    },
    west: { lv: 12,
      poor:   {wallLv:2, defs:[['catapult',2],['archer',2]], shooters:[]},
      normal: {wallLv:3, defs:[['oil',1],['ballista',1],['catapult',1]], shooters:['normal']},
      best:   {wallLv:4, defs:[['catapult',2],['ballista',3],['archer',3]], shooters:['hero','elite'], mod:'bar'},
    },
    north: { lv: 15,
      poor:   {wallLv:3, defs:[['catapult',2],['archer',2]], shooters:['normal','normal']},
      normal: {wallLv:4, defs:[['archer',2],['catapult',1],['ballista',1]], shooters:['normal']},
      best:   {wallLv:5, defs:[['archer',3],['catapult',3],['ballista',3]], shooters:['hero','elite']},
    },
  };

  // v0.25a 성벽 관리소 (아이디어노트 06·07 코덱스 의견). 지역마다 성벽 1개. 레벨 1~5
  const WALL = {
    // v2.34a 공성 AI 1회차(설계_공성몬스터AI_안티그라비티 2장): 성벽을 문 양옆 8구간으로. 구간 최대 = 성벽 최대 × ratio.
    // L = 문에서 좌표가 작은 쪽(동·서벽은 북쪽, 남·북벽은 서쪽), R = 큰 쪽. 무너진 구간 위 포대는 멈췄다가 수리되면 다시 쏜다.
    seg: { ratio: .35, keys: ['east_L','east_R','south_L','south_R','west_L','west_R','north_L','north_R'], open: 4,
      breakers: { ogre: 1, bomber: 3 },          // 문 앞이 붐비면 성벽 구간으로 돌아가 부수는 병종 · 구간 피해 배율
      crowd: 2, minFrac: .02 },
    hp:     [720, 920, 1160, 1440, 1760],
    def:    [2, 3, 4, 5, 6],
    repair: [10, 12, 14, 16, 18],
    up: [
      { gold: 100, tokens: 2, loot: { jelly: 6, fang: 4 } },
      { gold: 220, tokens: 4, loot: { fang: 8 } },
      { gold: 440, boss: true, res: { essence: 6, ore: 6 } },
      { gold: 850, boss: true, res: { essence: 10, ore: 12 } },
    ],
    tower:  [null, null, null, { every: 2, dmg: 10, range: 8 }, { every: 2, dmg: 14, range: 8 }],
    innerWallHp: [360,460,580,720,880],
    innerGateHp: [180,230,290,360,440],
    innerGateDef: [1,1,2,3,4],
    gateHp: [360, 460, 580, 720, 880],
    gateDef:[1, 2, 3, 4, 5],
    siegeAtk: 8,
    loot: { pct: 0.05, max: 40 }, debtTo: 0.25,
    text: [
      '나무 말뚝 울타리',
      '통나무 목책 성벽 · 내구 920 · 방어 3',
      '다듬은 돌성벽 · 내구 1,160 · 방어 4',
      '철테 강화 석벽 · 내구 1,440 · 망루 쇠뇌(10)',
      '붉은샘 각인 성채벽 · 내구 1,760 · 망루 쇠뇌(14)',
    ],
    visuals: [
      { id: 'stake', backH: 22, frontH: 20, main: '#af804e', dark: '#543b2b', hi: '#d0a16a', trim: '#d0b084', post: '#bc9160' },
      { id: 'log',   backH: 38, frontH: 27, main: '#7d5333', dark: '#4a2f1b', hi: '#b58352', trim: '#3d4047', post: '#9c6b43', berm: '#6b583e' },
      { id: 'stone', backH: 37, frontH: 26, main: '#9a948a', dark: '#6f685e', hi: '#c8c0b0', trim: '#4a4640', post: '#8e887e' },
      { id: 'fort',  backH: 58, frontH: 38, main: '#6d7684', dark: '#48505c', hi: '#9ba5b4', trim: '#2b3038', rivet: '#c5d0de', post: '#5b6472' },
      { id: 'crest', backH: 76, frontH: 48, main: '#454954', dark: '#2b2e38', hi: '#787e8c', trim: '#d9a74a', crest: '#e6b85c', post: '#3d424d' },
    ],
  };

  const FORTIFY = {
    pilotSides: ['east','south','west','north'],
    roadSlots: {},
    roadPosts: {
      barricade:{name:'길목 바리케이드',short:'바리케이드',icon:'🚧',cost:130,hp:480,art:'maze/lookout/barricade'},
      tar:{name:'타르 함정',short:'타르 함정',icon:'🛢',cost:140,hp:360,art:'maze/common/oil_jar'},
      watchpost:{name:'전초 망루',short:'전초 망루',icon:'🏹',cost:160,hp:320,art:'castle/artillery_platform'}
    },
    telegraph: {
      parryRing: '#e8c252', parryOverlap: '#ff922e',
      captainWarn: '#ffd266', bombWarn: '#4ed4c6', bombBlast: '#8cebd4',   // v2.34a 적 예고는 빨강·주황 금지
      arrowDanger: '#c77dff', arrowSoon: '#f2b84b', arrowCalm: '#ffe08a',
    },
    outworks: {
      wedge: {
        id: 'wedge', name: '쐐기 목책', short: '목책', cost: 110,
        hp: 360, repairPerGold: 12,
        out: 2.6, lateral: 2.25, radius: 0.85,
        funnelRange: [0.9, 4.8], throatHalf: 0.55, slope: 0.38, slideSpeed: 6.8,
        touchDmg: 2, touchCd: 1.4,
        gateShare: 0.20,
        hint: '정면 몰이·성문 피해 20% 분담',
      },
    },
    gateMods: {
      spike: {
        id: 'spike', name: '가시 철문', short: '가시', cost: 140,
        hpMult: 1.0, defBonus: 1,
        reflectPct: 0.55, reflectMin: 10, reflectCap: 34,
        spikeAuraRange: 1.75, spikeTickDmg: 16, spikeTickCd: 1.2,
        hint: '근접 적에게 가시 반격·방어+1',
      },
      bar: {
        id: 'bar', name: '무거운 빗장문', short: '빗장', cost: 150,
        hpMult: 1.45, defBonus: 2, heavyHalve: 0.5, barScale: .72,
        hint: '내구+45%·대장 강타 반감·일반 타격 경감',
      },
    },
  };
  const COMMANDER = {
    poolByWallLv: [6,6,8,8,10], guestCountByWallLv: [2,2,3,3,3],
    maxPerGate: 4, urgentMaxPerGate: 6, urgentBatch: 2, hornMaxPerGate: 6,
    evalEvery: 2.0, orderCooldown: 8.0, lockAfterArrive: 6.0, runSpeed: 4.6,
    hornSpeedMult: 1.15, hornDuration: 25, hornGrace: 3, hornCooldown: 40, leash: 2.4,
    gateCoveragePerUnit: 0.15, gateCoverageCap: 0.45,
    weights: { grunt: 1, ranged: 1.35, special: 2.5, subBoss: 4.5, captain: 8, outbreakWarn: 12 },
    danger: { urgentAt: 58, donorMax: 25, minDiff: 25, breachedFloor: 75, crowdScale: 8,
      crowdRatio: 2.5, crowdCap: 28, dpsWindow: 3, dpsScale: 0.8, dpsCap: 24,
      rangedPerUnit: 1.5, rangedCap: 15, unguardedRangedBonus: 6, subBossBonus: 6,
      captainBonus: 14, v113Cap: 32, heroRange: 5, heroRelief: 8 },
    targetPriority: { wallPostRangedBonus: 4.5, archerTowerRangedBonus: 2 },
    guard: { hp: [82,94,106,118,130], damage: [12,14,17,19,22], every: 1.6, range: 2.4, block: 1, respawn: 45 },
    guest: { hp: [70,82,94,106,118], damage: [11,13,15,18,20], every: 1.45, range: 2.6, block: 1, respawn: 45 },
    colors: { calm: '#9ec7be', warn: '#f2b84b', danger: '#c77dff', move: '#ffe08a', alert: '#ffd266', horn: '#8ceeff' },
  };


  const CARRY = { max: 32, slow: 24, slowMul: 0.85 };
  // v0.42b 사장님: "힘 수치에 따라 들고 다닐수 있는 물약이 많게는 수백개로" / "물약 빠는 버튼 누르고 있으면 쭉쭉 빨리는"
  // 들 수 있는 무게 = base + 힘 × perStr + 가방 강화 보너스. 빨간 물약 0.12 → 기사 Lv1 약 380병, Lv30 약 860병 · 궁수 Lv1 약 280 · 법사 약 230
  const STR = { dual: [13, 0.7], berserker: [20, 1.1], lancer: [16, 0.9], crossbow: [12, 0.6], thrower: [11, 0.55], knight: [18, 1.0], archer: [12, 0.6], mage: [9, 0.4], wizard: [9, 0.4], peddler: [15, 0.8], base: 33.2, perStr: 0.8, slowAt: 0.9,
    hold: { every: POTIONS.red.hold, other: .275, sharedGap: POTIONS.red.minGap } };   // every는 기존 측정 도구가 참조하는 빨강 홀드 주기
  const MP_REGEN = 0.25;
  // v0.27 손맛 조절 도구 (연구노트 01): 타격감 숫자를 한곳에. 기본값 = v0.26 느낌 그대로. 게임 안 🎚 패널에서 바꾸면 브라우저에 저장됨
  const BURST = { on: true, minFoes: 6, crowdRadius: 3, need: 14, red: 1, orange: 2,
    coolDelay: 3, coolRate: 2, radius: 2.6, mult: 1.6, poise: 12, push: .6, pushTime: .35,
    flight: .28, debrisLife: 2, freeze: .065 };
  const BANNER = { on: true, gateRange: 4, drift: 2, prepare: 6, hitGap: 1.6, duration: 8,
    cooldown: 45, radius: 3, push: .8, pushTime: .14, reach: 1.5, ranged: 1.25, allySpeed: 1.2 };
  const PARRY = { on: true, window: .22, fuelWindow: .6, stagger: .8, radius: 2.2, mult: 1,
    cooldown: 6, gateCooldown: 3, gateRange: 4, duck: .08 };
  const FEEL = {
    burst: BURST, banner: BANNER, parry: PARRY,
    front: { strength: 1 },
    anim: { dir8: true, hdHero: true, paintGround: true, legacyEnvironment: false, hdBeast: true, clean: true, cleanArt: true, segmented: true, windupMin: 0.36, recoverMin: 0.48, hold: 0 },   // v0.28 기본 켬 (안티그라비티 전체분석 01)
      // 구간별 압축(예비·회수 따로), 임팩트 장 유지(초)
    hitstop: { scale: 1, stageScale: 1, low: 0.036, lowHeavy: 0.055, high: 0.020, highHeavy: 0.036 },
    shake: { scale: 1, directional: true },
    ghost: { s2: 1, s3: 2 },                                                 // 말뚝 2단·3단 칼 잔상 수
    sfx: { jitter: 0.055, layers: true, materialMix: 1, polyMax: 24, envMix: 1, uiMix: 1 },                                   // v0.28c 음정 변주 ±5.5% + 살점·저음 겹소리
    bow: { sync: true, speed: 17, hitstop: 1, thunk: true },                 // v0.36b 활 손맛 (발사 박자·화살 속도·꽂힘 멈춤·소리)
    react: { on: true, vib: 1, launch: 1, stop: 1, cap: .18, fastCap: .15, fastAt: 3,
      guard: true, counter: true, poiseScale: 1, counterWindowScale: 1, recoil: 1, sparkMax: 12, dim: .25,
      breakDmg: 1.25, breakStun: .5, breakWindow: 1.2, counterDelay: 0 },   // v0.52c 붕괴 보상 켬 (사장님 2026-11-27): 무너진 뒤 1.2초 동안 받는 피해 ×1.25, 0.5초 행동 불능. counterDelay는 아직 예약
    hit: { white: true, stun: 1, knock: 1, lunge: 1, kick: 1 },               // v0.28c 순백 번쩍임·피격 경직·스프링 밀림·기사 내딛기·카메라 킥 (안티그라비티 타격감UI02)
                                                         // 칼 소리 음정 랜덤 변주 (0.05 = ±5%)
  };
  const STAMINA = { max: 40, regen: 4 };
  const AUTO_POT = { at: 0.38, every: 0.65 };
  // v2.21 자동 사냥: 사냥만 풀자동(줍기 → 귀환 → 창고에 맡기기 → 물약 채우기 → 다시 출발, 죽으면 깨어나 다시). 강화·파티·장비는 사람이.
  //   reward: 자동일 때 경험치·골드 배율(형: 50%). homeRed: 빨간 물약이 이만큼 남으면 귀환(고를 수 있음). full: 짐 무게 비율 넘으면 귀환.
  // v2.22 형: 몹이 너무 금방 죽는다 → 들판 무리 체력 확(×2.5)·공격 조금(×1.2). 옛 결정적 검사는 1·1로 돌린다(headless-engine).
  // v2.22o 형 결정: 물기에 레벨 차이 반영 — 내가 몹(땅) 레벨보다 높으면 1레벨마다 -5%(최소 40%), 낮으면 +8%(최대 160%)
  const FIELD_FEEL = { hp: 2.5, atk: 1.2, bite: .022, gapDown: .05, gapMin: .4, gapUp: .08, gapMax: 1.6,
    outer: {hp: 2, atk: 1.12, gapUp: .06, gapMax: 1.45},
    autoDeathXpLoss: .005, autoDeathCapMobs: 20 };
  // v2.22 길드 파티 경험치: 레벨 비율로 나눔, 1명당 +10%, 파티장과 5레벨 넘게 차이 나면 1레벨마다 -10%(최소 10%)
  const GUILD_PARTY_XP = { bonus: .1, freeGap: 5, perGap: .1, min: .1, keep: .6, near: 16 };   // v2.26g keep·near: 자동 사냥 파티(같은 세계) 처치 경험치 나누기(처음 값)
  // v2.22v 채널 몹 채우기(안티 설계_채널균형): 배경 채널에서 '화면 밖' 거리(칸). 첫 값, 밸런스 나중
  const CHANNEL_SHARE = { unseenR: 8 };
  const AUTO_HUNT = {
    basinGateR: 1,
    reward: .5, homeRed: [5, 10, 20, 3], stock: 150, full: 1, think: .25,
    followR: 10, followFight: 9, rangedStand: 4.5, mageStand: 3.8 /* v2.43b 30부 */, rangedFollow: 6,   // v2.34n 원거리 파티원: 적에게서 3칸 앞에서 멈춤, 파티장과 6칸까지는 따라 걷지 않음
   
    offline: { rate: .5, capH: 8, minMin: 3, tau: 5, itemTau: 30, itemMinM: 5 },   // v2.22r 꺼 둔 동안: 최근 사냥 속도(5분 평균)의 50%로 최대 8시간, 3분 넘게 비웠을 때만. v2.22t 재료·주문서·장비도(30분 평균, 5분은 돌아야)
    crowdR: 8, crowdCost: 14,   // v2.22o 채널 나눠 쓰기: 다른 모험가(내 파티 아님)가 8칸 안에 있는 무리는 1명당 14칸 더 먼 것처럼   // v2.22m 파티원: 파티장에게서 10칸 넘게 떨어지면 따라가고, 9칸 안 몹만 친다
    topUp: .85, fightPot: .7, flee: 0, fleeFor: 2.5, eliteFull: .95,   // v2.22j 전투 머리: 싸움 사이 85%까지 채움, 싸움 중 70% 아래면 물약, 정예 무리는 95%로 출발. 물러나기(flee)는 길 막힌 자리에 끼어 꺼 둠(0)
    leash: 16, holdRadius: 14, engage: 6, stall: 12, caveStall: 5, lowHp: .45, avoidR: 8, lootR: 7, lootGiveUp: 3, keepGold: 300, safe: 5, bossAvoid: 12, stuck: 4, skip: 30, deadWait: 3, townWait: 1, recallGiveUp: 20, recallFight: 8,
    routes: {
      here: { name: '제자리 둘레', hint: '켠 자리 16칸 안만' },
      outpost: { name: '전초 돌기', hint: '가까운 전초 세 곳', tier: 'outpost' },
      village: { name: '마을 돌기', hint: '가운데 마을 세 곳', tier: 'village' },
      hq: { name: '본거지 돌기', hint: '먼 본거지 세 곳', tier: 'hq' },
      sweep: { name: '땅 전체 훑기', hint: '가까운 무리부터 차례로' },
      cave1: { name: '던전 1층까지', hint: '1층을 깨고 나와 다시', floors: 1 },
      cave2: { name: '던전 2층까지', hint: '2층까지 깨고 나와 다시', floors: 2 },
      cave3: { name: '던전 끝까지', hint: '3층 보스까지', floors: 3 },
    },
    // v2.22f 목적(형 요청). 2026-12-13 측정(기사·권장 레벨·보통 장비·10분): 들판 땅 전체 경험치 분당 115~150(던전 0),
    //   분지 던전 3층 골드 분당 ~400(들판 120~140)·장비 8분에 11~13개(들판은 분지 밖 거의 0), 주문서 드랍은 들판 최고 분당 0.4
    //   → 주문서는 던전 골드로 대장간에서 사는(150G)·연성(80G+점액10+송곳니5) 쪽이 분당 2장 넘게 빠르다.
    aims: {
      xp: { name: '레벨업', hint: '들판 땅 전체 훑기 · 경험치 최고' },
      gold: { ops: 1, name: '돈 벌기', hint: '분지 던전 끝까지 · 골드 약 3배 · 안 쓰는 장비는 팔기', cave: true, sell: true },
      rare: { ops: 2, name: '희귀템', hint: '분지 던전 끝까지 · 좋은 장비는 창고에 모으기', cave: true, elite: 2.5 },
      scroll: { ops: 2, name: '강화 주문서', hint: '던전 골드로 대장간 주문서 연성·구매', cave: true, sell: true, scrolls: true, elite: 2.5 },
      deep: { ops: 2, name: '심층 원정', hint: '분지 지하 묘지 10층 · 3·6층 문지기를 깨면 다음부터 4·7층에서 바로 · 깊을수록 몹·보상 ↑', cave: true, deep: 'crypt', sell: true, elite: 2.5 },   // v2.26d D1
      wide: { ops: 2, name: '광역 소탕', hint: '대초원·고원 넓은 대군락 순환 토벌(게이지 100%면 보스문) · 잿가루·땅 재료·주문서', cave: true, wide: true, sell: true, elite: 2.5 },   // v2.27c D2
      mats: { ops: 1, name: '재료 모으기', hint: '분지 들판 · 가장 모자란 방향 재료 무리만(정예 먼저) · 점액·송곳니도', basin: true, elite: 2.5 },
      hq: { ops: 1, name: '본거지·보스 재료', hint: '바깥 땅 본거지 세 곳을 제압해 정예 호위대 사냥(보스 재료·주문서)', forceRoute: 'hq', elite: 2.5, guardBonus: 4 },
      boss: { ops: 3, name: '정예·보스', hint: '정예 위주 · 분지는 권장 레벨과 도전 조건 충족 시, 다른 땅은 보스보다 3레벨 이상이거나 만렙이면 도전', eliteOnly: true, elite: 3, bossLv: 3, bossCool: 90, bossLoseCool: 600 },
      defend: { name: '성 방어', hint: '분지 · 쳐들어오는 무리부터 · 꽉 찬 거점 정리', basin: true },
      raid: { ops: 2, name: '레이드', hint: '용광로·칼데라·밀림 제단 8~12인 · 사방봉인 환초 8~16인 · 한 번 돌고 원래 일로', cave: true, raid: true, sell: true, elite: 2.5 },   // v2.30a D4a (본부 레이드 소집 전용)
    },
    scrollKeep: 600,   // 주문서 살 때 남길 골드(물약 값)
    safety: { deaths: 3, window: 600 },   // v2.22g 안전 장치: 10분에 3번 쓰러지면 한 단계 쉽게(돌기→땅 전체, 던전 층↓, 더 쉬운 땅, 귀환 물약↑)
    defend: { castleR: 60, campRatio: .9, siegeR: 80, campR: 90 },
  };

  function dmg(atk, mult, rage, def) {
    return Math.max(1, Math.floor(atk * mult * rage) - def);
  }
  function rage(h) { return 1 + Math.min(0.28, 0.56 * Math.max(0, 0.75 - h)); }

  const FIELD1 = {size:512};   // v2.16 384 → 512 (형: 작은 MMO라 기본 땅이 넓어야)
  FIELD1.center = FIELD1.size / 2;
  const FIELD_OFFSET = FIELD1.center - 7;
  const fieldPoint = (x,y) => [FIELD1.center+x, FIELD1.center+y];
  // Temporary population and geography rules. Distances scale with the basin.
  const basinRules = {
    seed:212, bands:[35/96,125/192,15/16].map(r=>Math.round(FIELD1.center*r)),
    ring:Math.round(FIELD1.center*25/48), spacing:19, coverage:25, animalStep:19, minCampGap:18, roadClearance:6, animalCount:4, mixedCount:5,
    directions:{east:[1,0],west:[-1,0],north:[0,-1],south:[0,1]},
    // Existing camp numbers are permanent (dungeon and invasion references).
    sites:[
      {band:0, depth:.61, lateral:-.28, grade:0},
      {band:0, depth:.82, lateral:.32, grade:0},
      {band:1, depth:.85, lateral:-.31, grade:2},
      {band:2, depth:.86, lateral:.10, grade:3},
      {band:1, depth:.64, lateral:.22, grade:1},
      {band:1, depth:.90, lateral:.36, grade:2}
    ],
    ranks:[1,4,8], overrides:{east:{},west:{},north:{},south:{}}
  };
  FIELD1.rules=basinRules;
  function sectorPoint(id,forward,lateral=0) {
    const [dx,dy]=basinRules.directions[id];
    return fieldPoint(Math.round(dx*forward-dy*lateral)+.5,Math.round(dy*forward+dx*lateral)+.5);
  }
  function basinLayout(seed) {
    let state=seed>>>0;
    const jitter=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%5-2;};
    const occupied=[];
    return Object.fromEntries(Object.keys(basinRules.directions).map(id=>[id,basinRules.sites.map(({band,depth,lateral},index)=>{
      const radius=basinRules.bands[band];
      const override=basinRules.overrides[id][index+1];
      for(let attempt=0;attempt<80;attempt++){
        const at=override || sectorPoint(id,radius*depth+jitter(),radius*lateral+jitter()).map(Math.floor);
        if(occupied.every(([x,y])=>Math.hypot(x-at[0],y-at[1])>=basinRules.minCampGap)){
          occupied.push(at);return at;
        }
        if(override)break;
      }
      throw Error('거점 간격 부족 '+id+' '+(index+1));
    })]));
  }
  FIELD1.layout=basinLayout;
  FIELD1.stones=Object.fromEntries(Object.keys(basinRules.directions).map(id=>[id,sectorPoint(id,basinRules.ring)]));
  FIELD1.exits={east:sectorPoint('east',FIELD1.center-4),west:sectorPoint('west',FIELD1.center-4),
    north:sectorPoint('north',basinRules.bands[2]+1),south:sectorPoint('south',FIELD1.center-4),
    plateau:sectorPoint('north',FIELD1.center*.70,FIELD1.center*.70)};
  for(const land of [NEWLANDS.west,NEWLANDS.north])for(const zone of land.zones){
    for(const key of ['at','balanceAt'])if(zone[key])zone[key]=fieldPoint(...zone[key]);
  }
  for(const side of Object.keys(basinRules.directions)){
    const [x,y]=sectorPoint(side,29);FORTIFY.roadSlots[side]={x,y};
  }
  function offsetFieldPoint([x, y, ...rest]) {
    return [x + FIELD_OFFSET, y + FIELD_OFFSET, ...rest];
  }
  function offsetFieldSpawns(field) {
    return {
      ...field,
      zones: field.zones.map(z => ({ ...z, slime: offsetFieldPoint(z.slime), wolf: offsetFieldPoint(z.wolf) })),
      nests: field.nests.map(n => ({ ...n, at: offsetFieldPoint(n.at) })),
    };
  }
  const castleOrigin = FIELD1.center - Math.floor(TOWNMAP.rect.n/2);
  const castleLast = castleOrigin + TOWNMAP.rect.n - 1;
  Object.assign(FIELD1, {
    town: { x0: castleOrigin, y0: castleOrigin, x1: castleLast, y1: castleLast },
    halfStage1: 34, // 예전 1단계 사냥터(로컬 0~33)를 포함하는 성 중심 반경
    spawn: TOWNMAP.spawn.map(v => castleOrigin + v),
    entrances:Object.entries({east:['lookout','cave'],west:['fort','mine'],north:['spire','crypt'],south:['watch','den']}).flatMap(([side,keys])=>keys.map((key,i)=>{
      const depth=Math.round(basinRules.bands[2]*(i?.92:.74)), at=sectorPoint(side,depth,i?26:-24);
      return {key,at,approach:[at[0]+1,at[1]+1],join:sectorPoint(side,depth)};
    })),
    localPonds: [[33, 10.5, 4.2, 3.2], [12, 31, 2.4, 2.0], [48, 44, 5.0, 3.5]],
    field: offsetFieldSpawns(FIELD),
    wide: offsetFieldSpawns(STAGES[1]),
    link: {
      ...offsetFieldSpawns(FIELDLINK),
      x0: FIELDLINK.x0 + FIELD_OFFSET, x1: FIELDLINK.x1 + FIELD_OFFSET,
      gate: offsetFieldPoint(FIELDLINK.gate), back: offsetFieldPoint(FIELDLINK.back),
      ponds: FIELDLINK.ponds.map(offsetFieldPoint),
      funnel: FIELDLINK.funnel + FIELD_OFFSET,
    },
    big: {
      ...offsetFieldSpawns(FIELDBIG),
      caveRoad: FIELDBIG.caveRoad.slice(0, -1).map(offsetFieldPoint), watchRoad: FIELDBIG.watchRoad.map(offsetFieldPoint).filter(([, y]) => y > castleLast + 3),
      ponds: FIELDBIG.ponds.map(offsetFieldPoint),
      signs: FIELDBIG.signs.map(s => ({ ...s, at: offsetFieldPoint(s.at) })),
    },
  });
  FIELD1.link.gate=FIELD1.exits.plateau;
  FIELD1.plateauJoin=sectorPoint('north',basinRules.bands[1]+3);
  const passLength=Math.hypot(...FIELD1.link.gate.map((v,i)=>FIELD1.plateauJoin[i]-v));
  FIELD1.link.back=FIELD1.link.gate.map((v,i)=>v+3*(FIELD1.plateauJoin[i]-v)/passLength);
  FIELD1.big.cave = FIELD1.entrances.find(e => e.key === 'cave').at;
  FIELD1.big.tower = FIELD1.entrances.find(e => e.key === 'watch').at;
  BOSS1.arena = offsetFieldPoint(BOSS1.arena);
  BOSS1.enter = offsetFieldPoint(BOSS1.enter);

  REGION1.spawn = FIELD1.spawn;
  REGION1.town = FIELD1.town;
  // 세계지도 초안의 이름·순서·좌표·권장 레벨은 안이다. 전투 수치와 독립적이다.
  // 미구현 길목과 야영지는 좌표가 정해질 때까지 비워 둔다.
  const WORLD_REGIONS = {};
  function region(id, name, description, at, col, glyph, entry, boss, options = {}) {
    WORLD_REGIONS[id] = {
      id, name, description, at, col, glyph, levels: { entry, boss },
      bundle: id, links: [], camp: null, condition: '안쪽 지역 보스 처치 후 길목 개방(안)', ...options,
    };
  }
  region('basin', '붉은샘 분지', '붉은샘 성과 여덟 던전이 있는 들판', [800,480], [112,168,82], 'none', 1, 12, {
    legacy: REGION1, camp: FIELD1.spawn,
    horde:{level:1,entry:sectorPoint('east',22),groups:[
      [31.5,-3,'goblin',36],[28,-25,'wolf',30],[27,28,'slime',34],
      [-24,-22,'rockGob',30],[-5,28,'wolf',32],[-26,5,'goblin',32]
    ].map(([x,y,...rest])=>[...fieldPoint(x,y),...rest]),xp:1.4,gold:1.1,loot:.038,
      wakeRadius:24, loop:{killGold:1.4,low:15,quietRadius:12,protectRadius:8,squadRed:1,squadGold:1}},   // v2.48j 38부: 1단계 분지도 두 단추(잠든 무리·깨우기 24칸) — 처음 값
    wideHorde:{version:200,level:STAGES[1].unlockLv,wakeRadius:30,xp:4.45,gold:2.3,loot:.19,
      tune:{hp:2,shooterHp:1.8,eliteHp:2.5,bite:.55}, // 2안(절충) 2026-12-07
      loop:{killGold:3.4,low:22,quietRadius:12,protectRadius:8,campWait:180,squadRed:1,squadGold:1,campRed:2,campGold:4},
      // Rows carry permanent local IDs, tile x/y and a grade or an explicit species mix.
      // Camps may override the elite species. Independent squads may replace one front fighter.
      ranks:basinRules.ranks,
      sectors:[
        {id:'east',
          leaders:['gobChief', 'gobChief', 'gobChief', 'gobChief'],
          companies:[
            [['standard',{goblin:10,rockGob:4}],
              ['firing_line',{scrapGob:5,rockGob:9}],
              ['ambush_ring',{goblin:12,rockGob:2}]],
            [['blast_breach',{goblin:9,bomber:3,rockGob:2}],
              ['warband_chanter',{goblin:9,gobDrummer:2,rockGob:3}],
              ['wave_pack',{goblin:8,scrapGob:4,rockGob:2}]],
            [['shield_wall',{scrapGob:9,rockGob:6}],
              ['warband_chanter',{goblin:10,gobDrummer:2,rockGob:3}],
              ['blast_breach',{goblin:10,bomber:3,rockGob:2}],
              ['flank_cavalry',{wolfrider:6,goblin:6,rockGob:3}],
              ['wave_pack',{goblin:10,wolfrider:4,gobDrummer:1,rockGob:3}]],
            [['shield_wall',{scrapGob:10,rockGob:6}],
              ['warband_chanter',{goblin:11,gobDrummer:2,rockGob:3}],
              ['blast_breach',{scrapGob:6,goblin:4,bomber:4,rockGob:2}],
              ['wave_pack',{goblin:10,wolfrider:4,rockGob:2}],
              ['wedge_rush',{goblin:15,scrapGob:6,gobDrummer:1,bomber:3}],
              ['wave_pack',{goblin:13,wolfrider:6,bomber:2,rockGob:4}]]],
          patrolMix:[['column',{goblin:5,scrapGob:2,gobDrummer:1}],
              ['flank_cavalry',{wolfrider:6,goblin:4}]],
          huntMix:[['standard',{goblin:7,rockGob:2}],
              ['ambush_ring',{goblin:9,rockGob:2}],
              ['blast_breach',{scrapGob:6,bomber:3,rockGob:3}],
              ['giant_retinue',{gobChief:1,goblin:8,gobDrummer:1,rockGob:4}]],
          name:'동',front:'goblin',shooter:'rockGob',
          entrances:["lookout", "cave"],
          rider:'wolfrider'},
        {id:'west',
          leaders:['orc', 'orcrider', 'orcShield', 'ogre'],
          companies:[
            [['standard',{orc:10,orcSpear:4}],
              ['shield_wall',{orcShield:8,orcSpear:6}],
              ['flank_cavalry',{orcrider:6,orc:5,orcSpear:3}]],
            [['shield_wall',{orcShield:8,orcSpear:6}],
              ['warband_chanter',{orc:9,orcHorn:2,orcSpear:3}],
              ['blast_breach',{orc:9,ramcrew:3,orcSpear:2}]],
            [['shield_wall',{orcShield:9,orcSpear:6}],
              ['warband_chanter',{orc:10,orcHorn:2,orcSpear:3}],
              ['blast_breach',{orc:10,ramcrew:3,orcSpear:2}],
              ['giant_retinue',{ogre:1,orc:10,orcSpear:4}],
              ['wedge_rush',{orcrider:6,orcShield:4,orc:7,orcHorn:1}]],
            [['shield_wall',{orcShield:10,orcSpear:6}],
              ['warband_chanter',{orc:11,orcHorn:2,orcSpear:3}],
              ['giant_retinue',{ogre:1,orcShield:4,orc:7,orcSpear:4}],
              ['blast_breach',{orc:10,ramcrew:4,orcSpear:2}],
              ['shield_wall',{orcShield:12,orc:6,orcHorn:1,orcSpear:6}],
              ['wedge_rush',{orcrider:8,ramcrew:3,orc:14}]]],
          patrolMix:[['column',{orcShield:3,orc:4,orcHorn:1}],
              ['flank_cavalry',{orcrider:6,orc:4}]],
          huntMix:[['standard',{orc:7,orcSpear:2}],
              ['shield_wall',{orcShield:5,orcSpear:4}],
              ['ambush_ring',{orc:8,ramcrew:2,orcSpear:2}],
              ['giant_retinue',{ogre:1,orc:7,orcHorn:1,orcSpear:3}]],
          name:'서',front:'orc',shooter:'orcSpear',
          entrances:["fort", "mine"],
          rider:'orcrider'},
        {id:'north',
          leaders:['skelSoldier', 'wraithCaster', 'wraithCaster', 'graveGiant'],
          companies:[
            [['standard',{skelSoldier:10,skelarcher:4}],
              ['firing_line',{skelSoldier:5,skelarcher:9}],
              ['ambush_ring',{ghoul:8,paleGhoul:4,skelarcher:2}]],
            [['shield_wall',{skelSoldier:8,skelarcher:6}],
              ['warband_chanter',{skelSoldier:9,wraithCaster:2,skelarcher:3}],
              ['blast_breach',{skeleton:9,soulJar:3,skelarcher:2}]],
            [['firing_line',{skelSoldier:6,skelarcher:9}],
              ['warband_chanter',{skelSoldier:10,wraithCaster:2,skelarcher:3}],
              ['blast_breach',{skeleton:10,soulJar:3,skelarcher:2}],
              ['flank_cavalry',{paleGhoul:6,ghoul:6,skelarcher:3}],
              ['wave_pack',{skeleton:10,paleGhoul:4,wraithCaster:1,skelarcher:3}]],
            [['giant_retinue',{graveGiant:1,skelSoldier:11,skelarcher:4}],
              ['warband_chanter',{skelSoldier:11,wraithCaster:2,skelarcher:3}],
              ['blast_breach',{skeleton:10,soulJar:4,skelarcher:2}],
              ['wave_pack',{ghoul:10,paleGhoul:4,skelarcher:2}],
              ['wave_pack',{skeleton:13,skelSoldier:6,soulJar:3,wraithCaster:1,skelarcher:2}],
              ['wedge_rush',{paleGhoul:8,ghoul:10,graveGiant:1,skelarcher:6}]]],
          patrolMix:[['column',{ghoul:4,skelSoldier:3,wraithCaster:1}],
              ['flank_cavalry',{paleGhoul:6,skelSoldier:4}]],
          huntMix:[['standard',{skelSoldier:6,skelarcher:3}],
              ['ambush_ring',{ghoul:5,paleGhoul:4}],
              ['blast_breach',{skeleton:7,soulJar:3,skelarcher:2}],
              ['giant_retinue',{graveGiant:1,skeleton:7,wraithCaster:1,skelarcher:3}]],
          name:'북',front:'skelSoldier',shooter:'skelarcher',
          entrances:["spire", "crypt"],
          rider:'ghoul'},
        {id:'south',
          leaders:['silverWolf', 'boar', 'bigbear', 'bigbear'],
          companies:[
            [['standard',{wolf:6,boar:4,quillboar:4}],
              ['firing_line',{boar:5,quillboar:9}],
              ['flank_cavalry',{wolf:6,wilddog:5,quillboar:3}]],
            [['blast_breach',{slime:9,venomSlime:3,quillboar:2}],
              ['wedge_rush',{boar:6,wilddog:8}],
              ['wave_pack',{wilddog:8,wolf:4,quillboar:2}]],
            [['warband_chanter',{wolf:10,silverWolf:2,quillboar:3}],
              ['blast_breach',{slime:10,venomSlime:3,quillboar:2}],
              ['firing_line',{boar:6,quillboar:9}],
              ['wedge_rush',{boar:7,wilddog:8}],
              ['wave_pack',{wilddog:10,boar:4,silverWolf:1,quillboar:3}]],
            [['giant_retinue',{bigbear:1,wolf:11,quillboar:4}],
              ['warband_chanter',{boar:5,wolf:6,silverWolf:2,quillboar:3}],
              ['blast_breach',{slime:10,venomSlime:4,quillboar:2}],
              ['wave_pack',{wilddog:10,boar:4,quillboar:2}],
              ['wave_pack',{wilddog:13,wolf:6,venomSlime:3,silverWolf:1,quillboar:2}],
              ['wedge_rush',{boar:10,wolf:8,bigbear:1,quillboar:6}]]],
          patrolMix:[['column',{wilddog:5,wolf:2,silverWolf:1}],
              ['flank_cavalry',{boar:6,wilddog:4}]],
          huntMix:[['ambush_ring',{wolf:5,wilddog:4}],
              ['firing_line',{boar:4,quillboar:7}],
              ['blast_breach',{slime:7,venomSlime:3,quillboar:2}],
              ['giant_retinue',{bigbear:1,wolf:6,wilddog:3,silverWolf:1,quillboar:3}]],
          name:'남',front:'boar',shooter:'quillboar',
          entrances:["watch", "den"],
          rider:'wilddog'}
      ]}, condition: '여정의 출발지',
  });
  const layout=basinLayout(basinRules.seed);
  const basin=WORLD_REGIONS.basin;
  for(const sector of basin.wideHorde.sectors){
    sector.strongholds=layout[sector.id];
    sector.animals=[];
    for(let r=30;r<basinRules.bands[2];r+=basinRules.animalStep)
      sector.animals.push(sectorPoint(sector.id,r,2).map(Math.floor));
    const easy=['standard','wave_pack','ambush_ring'].map((formation,i)=>
      [formation,{[sector.front]:10+i,[sector.shooter]:4-i}]);
    sector.bands=[
      {rank:basinRules.ranks[0],plans:sector.huntMix.slice(0,1),outpost:easy},
      {rank:basinRules.ranks[1],plans:sector.huntMix.slice(1,3),outpost:sector.companies[1],village:sector.companies[2]},
      {rank:basinRules.ranks[2],plans:sector.huntMix.slice(2),hq:sector.companies[3]}
    ];
  }
  const segDistance = (x, y, [ax, ay], [bx, by]) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  };
  // v2.16 바깥 땅 크기: 분지(512칸)와 같은 넓이. 땅마다의 설정은 아래 WIDE_LANDS, 만드는 규칙은 buildWideLand().
  const LAND_SIZE = 512;
  const WIDE_LANDS = {
    // 옛 56칸이 없는 새 땅(old 0): 땅 전체를 규칙으로 만든다. 대초원은 옛 앞쪽 둥지 셋을 같은 자리·같은 순서로 맨 앞에 둔다.
    steppe: { old: 0, prefix: '약탈자', base: 'grass', rim: 'forestEdge', rim2: 'rockEdge', road: 'dirt', hold: 'dirt2', water: 'water',
      lead: [[1, 10], [13, 10], [30, 18]], levels: [12, 14, 16],
      plans: [
        [{ hound: 4 }, { bison: 3 }, { hound: 3, bison: 1 }],
        [{ raider: 2, raiderSpear: 1, hound: 2 }, { bison: 4 }, { hound: 5 }, { raider: 2, hound: 3 }],
        [{ raider: 3, raiderSpear: 2 }, { bison: 5 }, { raider: 2, raiderSpear: 2, hound: 2 }, { hound: 6, bison: 1 }],
      ],
      classic: [
        { name: '북녘 들소 터', at: [29, 9], mix: { bison: 4 } },
        { name: '남쪽 사냥개 풀밭', at: [12, 30], mix: { hound: 6 } },
        { name: '흙길 약탈자', at: [31, 28], mix: { raider: 2, raiderSpear: 1, hound: 2 } },
      ],
      holdMix: [{ raider: 3, raiderSpear: 2, hound: 3 }, { raider: 4, raiderSpear: 3, hound: 3, bison: 2 }, { raider: 5, raiderSpear: 4, hound: 4, bison: 2 }],
      chief: { gate: [472.5, 200.5], arena: [467.5, 199.5] },
      south: { at: [160.5, 508.5], arrival: [160.5, 505.5] } },
    desert: { old: 0, prefix: '모래 도적', base: 'sand', rim: 'rockEdge', road: 'dirt2', hold: 'cobble', water: 'water', shore: 'grass', shoreBand: 1.45,   // v2.19 맵 점검: 오아시스 풀밭 띠를 좁게
      lead: [[1, 10], [13, 10], [30, 18]], levels: [12, 14, 16],
      chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },   // v2.16 사막 보스 터(동남쪽 끝)
      plans: [
        [{ duneJackal: 4 }, { desertScorpion: 3 }, { duneJackal: 3, sandBandit: 1 }],
        [{ sandBandit: 3, duneJackal: 2 }, { desertScorpion: 4 }, { mummy: 3 }, { sandBandit: 2, desertScorpion: 2 }],
        [{ mummy: 4, desertScorpion: 1 }, { sandBandit: 4, duneJackal: 2 }, { mummy: 2, sandBandit: 2, desertScorpion: 2 }],
      ],
      holdMix: [{ sandBandit: 4, duneJackal: 3 }, { sandBandit: 5, desertScorpion: 3, duneJackal: 2 }, { sandBandit: 5, mummy: 4, desertScorpion: 3 }],
      east: { at: [508.5, 120.5], arrival: [505.5, 120.5] } },   // v2.20 해안 항로 나루(동쪽 마을에서 동쪽 끝으로)
    // 옛 56칸을 그대로 두는 땅(old 56): 보스·입구·수레·길목 좌표가 그대로다.
    plateau: { old: 56, prefix: '돌산', base: 'grass', rim: 'rockEdge', road: 'dirt', hold: 'cobble', water: 'water',
      east: { at: [508.5, 120.5], arrival: [505.5, 120.5] } },   // v2.35g 구름계단 산길(구름마루로)
    waste: { old: 56, prefix: '대부족', base: 'orcland', rim: 'rockEdge', road: 'dirt', hold: 'fort_floor', water: null,
      south: { at: [200.5, 508.5], arrival: [200.5, 505.5] } },   // v2.16 협곡 길목
    canyon: { old: 0, prefix: '단층', base: 'sand', fallingPillars: true, rim: 'rockEdge', road: 'dirt2', hold: 'cobble', water: 'water', shore: 'rocky2',
      lead: [[1, 10], [13, 10], [30, 18]], levels: [21, 23, 25],
      chief: { gate: [330.5, 470.5], arena: [329.5, 465.5] },   // v2.16 협곡 보스 터(남동쪽 아래)
      plans: [
        [{ canyonBoar: 4 }, { canyonBoar: 3, cliffQuill: 1 }, { canyonBoar: 3, canyonRider: 1 }, { cliffQuill: 3, canyonBoar: 1 }],
        [{ canyonBoar: 4, cliffQuill: 2 }, { canyonRider: 3, canyonBoar: 2 }, { faultGiant: 1, cliffQuill: 3, canyonBoar: 2 }, { canyonRider: 2, cliffQuill: 2, canyonBoar: 2 }],
        [{ canyonBoar: 5, canyonRider: 3 }, { faultGiant: 1, canyonRider: 3, cliffQuill: 3 }, { faultGiant: 2, cliffQuill: 3, canyonBoar: 3 }, { canyonRider: 4, cliffQuill: 3, faultGiant: 1 }],
      ],
      holdMix: [{ canyonBoar: 5, cliffQuill: 3, canyonRider: 2 }, { canyonBoar: 6, cliffQuill: 4, canyonRider: 3, faultGiant: 1 }, { canyonBoar: 7, cliffQuill: 5, canyonRider: 4, faultGiant: 2 }],
      south: { at: [200.5, 508.5], arrival: [200.5, 505.5] } },   // v2.17 화산 길목
    volcano: { old: 0, prefix: '잿불', base: 'ash', heatVents: true, rim: 'rockEdge', road: 'dirt', hold: 'cobble', water: 'water', shore: 'rocky2', pondScale: .55,   // 물 자리는 백열 용암으로 그린다(물가는 식은 재)
      lead: [[1, 10], [13, 10], [30, 18]], levels: [25, 27, 29],
      chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },   // v2.17 화산 보스 터(동남쪽)
      plans: [
        [{ emberGhoul: 5 }, { emberGhoul: 4, sulfurBomber: 1 }, { emberGhoul: 3, cinderCaster: 1 }, { obsidianShield: 1, emberGhoul: 3, cinderCaster: 1 }],
        [{ emberGhoul: 4, sulfurBomber: 2 }, { obsidianShield: 1, emberGhoul: 3, cinderCaster: 2 }, { sulfurBomber: 2, cinderCaster: 2, emberGhoul: 3 }, { obsidianShield: 2, sulfurBomber: 1, emberGhoul: 4 }],
        [{ emberGhoul: 6, sulfurBomber: 3 }, { obsidianShield: 2, cinderCaster: 3, emberGhoul: 3 }, { obsidianShield: 2, sulfurBomber: 2, cinderCaster: 2, emberGhoul: 3 }, { sulfurBomber: 3, cinderCaster: 2, obsidianShield: 2 }],
      ],
      holdMix: [{ emberGhoul: 7, sulfurBomber: 2, obsidianShield: 2, cinderCaster: 2 }, { emberGhoul: 9, sulfurBomber: 3, obsidianShield: 3, cinderCaster: 4 }, { emberGhoul: 12, sulfurBomber: 5, obsidianShield: 5, cinderCaster: 6 }],
      east: { at: [508.5, 120.5], arrival: [505.5, 120.5] } },   // v2.41q 검은 재 관문길(동쪽 마을에서 동쪽 끝 → 재의 철벽령)
    taiga: { old: 56, prefix: '서리', base: 'snow', rim: 'snow_forest_edge', road: 'ice_road', hold: 'cobble', water: 'water',
      east: { at: [508.5, 120.5], arrival: [505.5, 120.5] } },   // v2.19 빙원 길목(동쪽 마을에서 동쪽 끝으로)
    ice: { old: 0, prefix: '청빙', base: 'snow', rim: 'snow_forest_edge', road: 'ice_road', hold: 'cobble', water: 'water', shore: 'ice_road', pondScale: .6, iceCrystals: true,
      lead: [[1, 10], [13, 10], [30, 18]], levels: [30, 31, 32],
      chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },   // v2.19 빙원 보스 터(동남쪽)
      plans: [
        [{ iceSlime: 3, frostArcher: 2 }, { iceSlime: 3, frostRider: 1 }, { iceSlime: 4 }, { iceSlime: 2, frostArcher: 2 }],
        [{ iceSlime: 3, frostArcher: 2, frostRider: 1 }, { permafrostShield: 2, iceSlime: 3, frostArcher: 2 }, { frostRider: 2, iceSlime: 3 }, { permafrostShield: 1, frostArcher: 3, iceSlime: 2 }],
        [{ frostRider: 3, iceSlime: 4, frostArcher: 2 }, { permafrostShield: 3, frostRider: 2, frostArcher: 3 }, { permafrostShield: 2, iceSlime: 4, frostArcher: 2 }, { frostRider: 3, permafrostShield: 2, iceSlime: 3 }],
      ],
      holdMix: [{ permafrostShield: 1, iceSlime: 3, frostArcher: 2 }, { permafrostShield: 2, frostRider: 2, frostArcher: 2, iceSlime: 2 }, { permafrostShield: 3, frostRider: 2, frostArcher: 3, iceSlime: 1 }].map(m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v * 2]))) },
    swamp: { old: 56, prefix: '늪지', base: 'swamp_mud', rim: 'swamp_reed_edge', road: 'plank_road', hold: 'sand', water: 'water' },
    // v2.20 깊은 밀림: 짙은 이끼 풀, 진흙 길, 웅덩이가 많다. 독포자 꽃을 깨면 독구름이 몹을 갉아 먹는다.
    jungle: { old: 0, prefix: '밀림', base: 'grass', rim: 'forestEdge', road: 'dirt', hold: 'cobble', water: 'water', shore: 'tallgrass', pondScale: .9, jungleBlooms: true,
      lead: [[1, 10], [13, 10], [30, 18]], levels: [34, 35, 36],
      chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },
      plans: [
        [{ vineSlime: 3, jungleStalker: 2 }, { vineSlime: 3, blowgunner: 1 }, { jungleStalker: 4 }, { vineSlime: 2, blowgunner: 2 }],
        [{ vineSlime: 3, blowgunner: 2, jungleStalker: 1 }, { barkShield: 2, vineSlime: 3, blowgunner: 2 }, { thornBrute: 1, jungleStalker: 3 }, { barkShield: 1, blowgunner: 3, vineSlime: 2 }],
        [{ thornBrute: 2, vineSlime: 4, blowgunner: 2 }, { barkShield: 3, jungleStalker: 2, blowgunner: 3 }, { thornBrute: 2, barkShield: 2, vineSlime: 3 }, { jungleStalker: 4, barkShield: 2, blowgunner: 2 }],
      ],
      holdMix: [{ barkShield: 1, vineSlime: 3, blowgunner: 2 }, { barkShield: 2, thornBrute: 1, blowgunner: 2, jungleStalker: 2 }, { barkShield: 3, thornBrute: 2, blowgunner: 3, jungleStalker: 3 }],
      east: { at: [508.5, 240.5], arrival: [505.5, 240.5] } },   // v2.35d 밀림 갯벌 물길(백염 소금벌로)
    // v2.35d 백염 소금벌: 하얀 염전(모래 바닥 재사용) + 소금 결정 기둥(빙원 쇄빙 수정 기물 재사용)
    saltflat: { old: 0, prefix: '염전', base: 'sand', rim: 'rockEdge', road: 'dirt2', hold: 'cobble', water: 'water', shore: 'sand', pondScale: 1.1, iceCrystals: true,
      lead: [[1, 10], [13, 10], [30, 18]], levels: [38, 40, 42],
      chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },
      plans: [
        [{ brineHound: 3, saltHarpooner: 2 }, { brineHound: 4 }, { saltHarpooner: 3, brineCrab: 1 }, { brineHound: 2, crystalCaller: 1, saltHarpooner: 1 }],
        [{ brineCrab: 2, saltHarpooner: 2, brineHound: 2 }, { wreckBrute: 1, brineHound: 3 }, { crystalCaller: 1, brineCrab: 2, saltHarpooner: 2 }, { brineHound: 4, saltHarpooner: 2 }],
        [{ wreckBrute: 2, brineCrab: 2, saltHarpooner: 3 }, { crystalCaller: 2, brineHound: 4, brineCrab: 2 }, { wreckBrute: 2, saltHarpooner: 3, brineHound: 2 }, { brineCrab: 3, crystalCaller: 2, saltHarpooner: 2 }],
      ],
      holdMix: [{ brineCrab: 1, brineHound: 3, saltHarpooner: 2 }, { brineCrab: 2, wreckBrute: 1, saltHarpooner: 2, crystalCaller: 1 }, { brineCrab: 3, wreckBrute: 2, saltHarpooner: 3, crystalCaller: 2, brineHound: 2 }],
      south: { at: [200.5, 508.5], arrival: [200.5, 505.5] } },   // v2.35f 고대 해안 석교(별빛 거석원으로)
    // v2.35f 별빛 거석원: 청회색 판석·이끼 석판 바닥 + 성좌 기둥(협곡 낙석 기둥 기물 재사용)
    monolith: { old: 0, prefix: '성좌', base: 'grass', rim: 'rockEdge', road: 'dirt2', hold: 'cobble', water: 'water', shore: 'rocky2', pondScale: .75, fallingPillars: true,
      lead: [[1, 10], [13, 10], [30, 18]], levels: [43, 45, 47],
      chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },
      plans: [
        [{ ruinPanther: 3, prismCaster: 2 }, { ruinPanther: 4 }, { prismCaster: 3, bronzeSentinel: 1 }, { ruinPanther: 2, lodestoneOrb: 1, prismCaster: 1 }],
        [{ bronzeSentinel: 2, prismCaster: 2, ruinPanther: 2 }, { monolithGolem: 1, ruinPanther: 3 }, { lodestoneOrb: 2, bronzeSentinel: 2, prismCaster: 2 }, { ruinPanther: 4, prismCaster: 2 }],
        [{ monolithGolem: 2, bronzeSentinel: 2, prismCaster: 3 }, { lodestoneOrb: 2, ruinPanther: 4, bronzeSentinel: 2 }, { monolithGolem: 2, prismCaster: 3, lodestoneOrb: 2 }, { bronzeSentinel: 3, lodestoneOrb: 2, prismCaster: 3 }],
      ],
      holdMix: [{ bronzeSentinel: 1, ruinPanther: 3, prismCaster: 2 }, { bronzeSentinel: 2, monolithGolem: 1, prismCaster: 2, lodestoneOrb: 2 }, { bronzeSentinel: 3, monolithGolem: 2, prismCaster: 3, lodestoneOrb: 2, ruinPanther: 2 }],
      south: { at: [200.5, 508.5], arrival: [200.5, 505.5] } },
    // v2.35g 구름마루 바람단구: 석회 자갈길·구름서리 풀결 + 상승기류 바람구멍(화산 열기 분출구 기물 재사용)
    skyridge: { old: 0, prefix: '단구', base: 'grass', rim: 'rockEdge', road: 'dirt2', hold: 'cobble', water: 'water', shore: 'rocky2', pondScale: .65, heatVents: true,
      lead: [[1, 10], [13, 10], [30, 18]], levels: [49, 51, 53],
      chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },
      plans: [
        [{ cragIbex: 3, stormJavelineer: 2 }, { cragIbex: 4 }, { stormJavelineer: 3, galeRider: 1 }, { cragIbex: 3, galeRider: 2 }],
        [{ galeRider: 2, stormJavelineer: 2, cragIbex: 2 }, { bastionWard: 1, cragIbex: 3, stormJavelineer: 2 }, { tempestRoc: 1, galeRider: 2, cragIbex: 2 }, { bastionWard: 1, galeRider: 2, stormJavelineer: 3 }],
        [{ tempestRoc: 2, bastionWard: 1, stormJavelineer: 3 }, { bastionWard: 2, galeRider: 3, stormJavelineer: 2 }, { tempestRoc: 2, galeRider: 3, cragIbex: 3 }, { bastionWard: 2, tempestRoc: 1, stormJavelineer: 3, galeRider: 2 }],
      ],
      holdMix: [{ cragIbex: 3, galeRider: 2, stormJavelineer: 2 }, { bastionWard: 2, tempestRoc: 1, galeRider: 2, stormJavelineer: 2 }, { bastionWard: 2, tempestRoc: 2, galeRider: 3, stormJavelineer: 3, cragIbex: 3 }] },
    // v2.41q 재의 철벽령(Lv56~58, 안티 28부): 검은 재·청회색 자갈 군용 대로·흑철 판석, 마왕군 + 묶음4. 빨강 금지라 용암 웅덩이(water)와 열기 분출구는 빼고 현무암 낙석 기둥만.
    // 성벽 잔해 띠 두 줄·숨은 구석 4곳(28부 2.3~2.4, 주인 결정 ②)은 다음 조각. 무리 수는 OUTER_HORDE.scale(×3)로 불어난다. 처음 값
    iron_ridge: { old: 0, prefix: '철벽', base: 'ash', rim: 'rockEdge', road: 'dirt', hold: 'cobble', shore: 'rocky2', fallingPillars: true,
      lead: [[1, 10], [13, 10], [30, 18]], levels: [56, 57, 58],
      chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },
      plans: [
        [{ bronzeSentinel: 3, lodestoneOrb: 2 }, { bronzeSentinel: 3, chainEnforcer: 2, abyssMage: 1 }, { bronzeSentinel: 3, galeRider: 2, lodestoneOrb: 1 }, { bronzeSentinel: 2, chainEnforcer: 2, lodestoneOrb: 2 }],
        [{ obsidianGuard: 2, chainEnforcer: 2, abyssMage: 2 }, { bronzeSentinel: 3, galeRider: 2, abyssMage: 2 }, { obsidianGuard: 2, galeRider: 2, abyssMage: 2 }, { bronzeSentinel: 2, chainEnforcer: 2, abyssMage: 2, lodestoneOrb: 1 }],
        [{ obsidianGuard: 3, chainEnforcer: 2, abyssMage: 2 }, { obsidianGuard: 2, chainEnforcer: 2, abyssMage: 2, hexBellringer: 1 }, { obsidianGuard: 3, galeRider: 2, abyssMage: 2 }, { obsidianGuard: 2, chainEnforcer: 2, lodestoneOrb: 3 }],
      ],
      holdMix: [{ bronzeSentinel: 3, chainEnforcer: 2, abyssMage: 2 }, { obsidianGuard: 3, chainEnforcer: 3, abyssMage: 3, hexBellringer: 1 }, { obsidianGuard: 5, chainEnforcer: 4, abyssMage: 4, hexBellringer: 1 }],
      // v2.41r 성벽 잔해 띠(28부 2.3, 결정 ②): [x0, x1, y0, y1] 통짜 현무암. 길 3.5칸 안은 늘 뚫린다(대로가 곧 대문).
      barriers: [
        [132, 143, 0, 33], [132, 143, 50, 121], [54, 120, 136, 147], [0, 37, 136, 147],
        [334, 345, 0, 87], [334, 345, 104, 165], [334, 345, 180, 226], [252, 318, 240, 251], [186, 226, 346, 357], [112, 171, 346, 357], [0, 95, 346, 357],
        [440, 449, 282, 318], [440, 449, 342, 378]],
      // 숨은 구석 4곳(28부 2.4): 성벽 뒤 막다른 분지의 센 무리. 처음 값
      pockets: [
        // v2.41t elites: 종 → 정해진 정예 접두사(ELITE_AFFIX, 28부의 강철·날랜·가시는 있는 단단한·광폭한·번개 두른으로), cart: 보급 수레(때려 부수면 물약)
        { name: '북동 단층 병기고', at: [362.5, 24.5], mix: { obsidianGuard: 6, chainEnforcer: 3, abyssMage: 3 }, elites: { obsidianGuard: 'hard' }, cart: { at: [367.5, 29.5], hp: 300, red: 25, orange: 3 } },
        { name: '보루 뒤 종탑 터', at: [284.5, 224.5], mix: { hexBellringer: 2, obsidianGuard: 5, abyssMage: 5, chainEnforcer: 2 }, elites: { hexBellringer: 'rally' } },
        { name: '서남 잿더미 파편 구덩이', at: [36.5, 472.5], mix: { chainEnforcer: 2, lodestoneOrb: 10 }, elites: { chainEnforcer: 'frenzy' } },
        { name: '남동 심연 용광로 터', at: [482.5, 482.5], mix: { obsidianGuard: 6, abyssMage: 5, chainEnforcer: 3, hexBellringer: 1 }, elites: { obsidianGuard: 'storm', abyssMage: 'rally' }, cart: { at: [477.5, 487.5], hp: 360, red: 30, orange: 4 } }],
      east: { at: [508.5, 240.5], arrival: [505.5, 240.5] } },   // v2.41s 철벽 돌파로(수문장 첫 처치 뒤 합동 공성 야영지로)
  };
  // v2.41u 얼어붙은 해골 해협(Lv57~59): 철벽령과 같은 틀(성벽 띠·숨은 구석 자리 공용, 28부 결정 ②) — 바닥·무리·수문장만 갈아 끼운다
  WIDE_LANDS.skull_strait = { old: 0, prefix: '백골', base: 'snow', rim: 'snow_forest_edge', road: 'ice_road', hold: 'cobble', water: 'water', shore: 'ice_road', pondScale: .6, iceCrystals: true,
    lead: [[1, 10], [13, 10], [30, 18]], levels: [57, 58, 59],
    chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },
    plans: [
      [{ strandSkeleton: 3, strandArcher: 2 }, { strandSkeleton: 3, lodestoneOrb: 2 }, { strandSkeleton: 4, abyssMage: 1 }, { strandArcher: 3, strandSkeleton: 2 }],
      [{ strandSkeleton: 3, strandArcher: 2, chainEnforcer: 1 }, { strandSkeleton: 3, abyssMage: 2, lodestoneOrb: 1 }, { chainEnforcer: 2, strandArcher: 3 }, { boneArchduke: 1, strandSkeleton: 3, strandArcher: 2 }],
      [{ boneArchduke: 1, strandSkeleton: 4, strandArcher: 2 }, { chainEnforcer: 2, abyssMage: 2, strandSkeleton: 3 }, { obsidianGuard: 2, strandArcher: 3, abyssMage: 1 }, { boneArchduke: 1, chainEnforcer: 2, lodestoneOrb: 2 }],
    ],
    holdMix: [{ strandSkeleton: 3, strandArcher: 2, abyssMage: 1 }, { boneArchduke: 1, strandSkeleton: 4, strandArcher: 3, chainEnforcer: 2 }, { boneArchduke: 1, strandSkeleton: 5, strandArcher: 4, chainEnforcer: 3, abyssMage: 2 }],
    barriers: WIDE_LANDS.iron_ridge.barriers,
    pockets: [
      { name: '난파선 선창', at: [362.5, 24.5], mix: { chainEnforcer: 4, strandSkeleton: 6, strandArcher: 3 }, elites: { chainEnforcer: 'hard' }, cart: { at: [367.5, 29.5], hp: 300, red: 25, orange: 3 } },
      { name: '백골 제단', at: [284.5, 224.5], mix: { boneArchduke: 2, strandSkeleton: 6, strandArcher: 4 }, elites: { boneArchduke: 'rally' } },
      { name: '언 해안 동굴 어귀', at: [36.5, 472.5], mix: { strandArcher: 4, lodestoneOrb: 8 }, elites: { strandArcher: 'storm' } },
      { name: '유빙 묘지', at: [482.5, 482.5], mix: { boneArchduke: 2, chainEnforcer: 4, strandSkeleton: 6, abyssMage: 3 }, elites: { boneArchduke: 'frenzy', chainEnforcer: 'hard' }, cart: { at: [477.5, 487.5], hp: 360, red: 30, orange: 4 } }],
    east: { at: [508.5, 240.5], arrival: [505.5, 240.5] } };   // 백골 언덕길(수문장 첫 처치 뒤 합동 공성 야영지로)
  WIDE_LANDS.ice.west = { at: [2.5, 300.5], arrival: [5.5, 300.5] };   // v2.41u 빙원 서쪽 흑빙 해협길
  // v2.41v 검은 파도 초소(Lv59~60): 같은 틀, 늪 바닥표(검은 갯벌·널빤지 길), 보라 독포자 꽃
  WIDE_LANDS.black_tide = { old: 0, prefix: '흑조', base: 'swamp_mud', rim: 'swamp_reed_edge', road: 'plank_road', hold: 'sand', water: 'water', shore: 'swamp_mud', pondScale: .85, jungleBlooms: true,
    lead: [[1, 10], [13, 10], [30, 18]], levels: [59, 60, 60],
    chief: { gate: [470.5, 330.5], arena: [465.5, 329.5] },
    plans: [
      [{ blightBeast: 2, abyssMage: 2 }, { blightBeast: 3, galeRider: 1 }, { obsidianGuard: 2, abyssMage: 2 }, { blightBeast: 2, obsidianGuard: 2 }],
      [{ blightBeast: 3, abyssMage: 2, obsidianGuard: 1 }, { hexBellringer: 1, blightBeast: 3, abyssMage: 2 }, { galeRider: 2, blightBeast: 2, abyssMage: 2 }, { obsidianGuard: 3, abyssMage: 2 }],
      [{ hexBellringer: 1, blightBeast: 4, abyssMage: 2 }, { obsidianGuard: 3, blightBeast: 3, abyssMage: 2 }, { hexBellringer: 1, galeRider: 2, blightBeast: 3 }, { blightBeast: 4, obsidianGuard: 2, abyssMage: 2 }],
    ],
    holdMix: [{ obsidianGuard: 2, blightBeast: 2, abyssMage: 2 }, { hexBellringer: 1, obsidianGuard: 3, blightBeast: 3, abyssMage: 2 }, { hexBellringer: 1, obsidianGuard: 4, blightBeast: 4, abyssMage: 3, galeRider: 2 }],
    barriers: WIDE_LANDS.iron_ridge.barriers,
    pockets: [
      { name: '침수 무기고', at: [362.5, 24.5], mix: { obsidianGuard: 5, abyssMage: 4, blightBeast: 2 }, elites: { obsidianGuard: 'hard' }, cart: { at: [367.5, 29.5], hp: 300, red: 25, orange: 3 } },
      { name: '검은 등대 터', at: [284.5, 224.5], mix: { hexBellringer: 2, obsidianGuard: 4, abyssMage: 5 }, elites: { hexBellringer: 'rally' } },
      { name: '역병 웅덩이', at: [36.5, 472.5], mix: { blightBeast: 8, abyssMage: 2 }, elites: { blightBeast: 'split' } },
      { name: '심연 부두 끝', at: [482.5, 482.5], mix: { blightBeast: 5, obsidianGuard: 4, abyssMage: 3, hexBellringer: 1 }, elites: { blightBeast: 'frenzy', obsidianGuard: 'storm' }, cart: { at: [477.5, 487.5], hp: 360, red: 30, orange: 4 } }],
    east: { at: [508.5, 240.5], arrival: [505.5, 240.5] } };   // 서해 상륙 비탈길(수문장 첫 처치 뒤 합동 공성 야영지로)
  region('steppe', '바람 대초원', '흙길을 따라 야영지를 지나면 들소 떼와 기마 약탈자가 기다린다.', [1085,505], [190,192,100], 'grass', 12, null, {
    more: [[1260,520]], camp: [13.5,10.5],
    wideCamp: { name: '검은갈기 약탈 야영굴', dungeon: 'steppe_camp', at: [22.5,14.5], approach: [20.5,14.5] },   // v2.27b D2 광역 던전 입구
    meadow: { size: 56, entry: [5.5,10.5], maxLevel: 15, campRadius: 3.2, fire: [13,11.8], nests: [] },
    condition: '고블린 굴과 고블린 망루의 보스를 모두 처치한 뒤 동쪽 길목으로 진입',
  });
  region('desert', '황금 대사막', '전갈·모래 도적·미라의 땅', [770,690], [230,198,124], 'dune', 12, 16, {
    camp: [12.5, 10.5], campName: '모래바람 야영지',   // v2.16 새로 연 땅. 보스는 아직 없음
    dungeonSite: { name: '파묻힌 태양 피라미드', dungeon: 'desert_pyramid', label: '심층 10층', color: '#ffd166', prop: 'props/grave_arch', at: [22.5,14.5], approach: [20.5,14.5] },   // v2.29a D3a 던전 입구(처음 자리)
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 16, campRadius: 3.2, fire: [12, 11.8], nests: [] },
    condition: '고블린 굴과 고블린 망루의 보스를 모두 처치한 뒤 분지 남쪽 길목으로 진입' });
  region('plateau', '잿빛 고원', '엄니 멧돼지와 바위 거인의 고원', [1010,315], [150,138,118], 'mesa', 12, 17, {
    legacy: REGION2, camp:[12.5,10.5], campName:'돌담 야영지',
    pillars:[[52,31],[38,31],[45,38],[45,24]],
    partyHunt:{id:'shieldRidge',name:'돌방패 능선',at:[46,8],level:16,party:3,
      mix:{stoneSpirit:3,ashSlinger:3},hp:1.8,atk:.99,gold:2.9,materials:3},
    quarry:{name:'옛 난쟁이 채석장',at:[29.5,34.5],approach:[27.5,34.5]},
    meadow:{size:56,entry:REGION2.spawn,maxLevel:16,campRadius:3.2,fire:[12,11.8],nests:[
      {name:'재바람 비탈',at:[25,9],level:12,atk:1.04,mix:{ashBoar:2,ashSlinger:2}},
      {name:'마른 돌개울',at:[13,25],level:13,mix:{shellToad:2,ashSlinger:2}},
      {name:'무너진 돌계단',at:[33,21],level:15,atk:1.14,mix:{stoneSpirit:2,ashSlinger:2}},
      {name:'깊은 바위턱',at:[42,44],level:16,mix:{stoneSpirit:2,shellToad:2}}
    ]}, condition: '늪의 왕 슬라임 처치 후 바람 고개를 걸어서 통과',
  });
  region('waste', '무쇠 황무지', '오크 대부족의 본토', [530,465], [146,118,90], 'rock', 14, 21, {
    more:[[400,570]],condition:'오크 광산과 오크 요새 제압',camp:[12.5,10.5],campName:'무쇠바위 야영지',boss:{name:WASTE_WARLORD.name,def:WASTE_WARLORD},
    roads:[[[2,10],[25,10],[46,9]],[[12,10],[14,27],[28,36],[41,44],[49,31]],[[25,10],[32,22],[45,31]]],
    smelter:{name:'무쇠 용광로',at:[28.5,36.5],approach:[26.5,36.5]},pillars:[[38,31],[52,31],[45,24],[45,38]],
    partyHunt:{id:'slagBattery',name:'붉은슬래그 포대터',at:[46,9],level:20,party:3,mix:{ironShielder:3,chainRider:3},hp:1.8,atk:1.25,gold:2.8,materials:3,resKey:'blackIron'},
    meadow:{size:56,entry:[5.5,10.5],maxLevel:20,campRadius:3.2,fire:[12,12.5],nests:[
      {name:'녹슨 수레길',at:[25,10],level:14,mix:{ironOrc:2,chainRider:2},mult:{hp:1,atk:1},cart:[27.2,9.5,200]},
      {name:'가시 목책 초소',at:[14,27],level:16,mix:{ironOrc:3,powderRunner:2},mult:{hp:1.35,atk:1.33},cart:[12.2,28.4,220]},
      {name:'검은연기 병참터',at:[32,22],level:18,mix:{ironShielder:2,ironOrc:2,powderRunner:1},mult:{hp:1.24,atk:1.28},cart:[34.5,21.5,250]},
      {name:'강철방패 진지',at:[41,44],level:20,mix:{ironShielder:2,chainRider:1,powderRunner:2},mult:{hp:1.36,atk:1.24},cart:[43.5,45,280,24,3]}]}
  });
  region('taiga', '서리 침엽수림', '눈늑대와 숲 트롤의 숲', [770, 285], [62, 108, 84], 'pine', 22, 25, {
    pillars:[[38,31],[52,31],[45,24],[45,38]],
    roads:[[[2,10],[25,10],[30,4],[50,4],[46,9]],[[12,10],[14,27],[28,36],[41,44],[49,31]],[[25,10],[32,22],[45,31]]],
    camp: [12.5, 10.5], campName: '설송 야영지',
    boss: { name: TAIGA_ALPHA.name, def: TAIGA_ALPHA },
    frostroot: { name: '얼어붙은 뿌리 동굴', at: [28.5, 36.5], approach: [26.5, 36.5] },
    partyHunt: {
      id: 'frostRidge', name: '얼음바람 능선', at: [46, 9], level: 24, party: 3,
      mix: { frostTroll: 2, frostBear: 2, iceStag: 2 },
      hp: 1.80, atk: 1.18, gold: 2.9, materials: 3, resKey: 'frostResin',
    },
    meadow: {
      size: 56, entry: [5.5, 10.5], maxLevel: 25, campRadius: 3.2, fire: [12, 12.5],
      nests: [
        { name: '은솔 바람길',     at: [25, 10], level: 22, mix: { snowWolf: 3, iceStag: 1 },                  mult: { hp: 1.00, atk: 1.00 }, pot: [27.0, 9.5, 180, 14, 1] },
        { name: '얼음뿔 숲턱',     at: [14, 27], level: 23, mix: { frostBear: 1, snowWolf: 2, iceStag: 1 },    mult: { hp: 1.08, atk: 1.05 }, pot: [12.4, 28.2, 200, 14, 1] },
        { name: '서리이끼 공터',   at: [32, 22], level: 24, mix: { frostTroll: 1, frostBear: 1, snowWolf: 2 }, mult: { hp: 1.16, atk: 1.10 }, pot: [34.2, 21.6, 220, 14, 1] },
        { name: '혹한의 거목림',   at: [41, 44], level: 25, mix: { frostTroll: 2, iceStag: 1, snowWolf: 1 },   mult: { hp: 1.24, atk: 1.24 }, pot: [43.4, 45.0, 240, 20, 2] },
      ],
    },
    condition: '잠든 지하 묘지·해골 첨탑 보스 처치 및 돌담 야영지 발견',
  });
  region('swamp', '안개 늪', '도마뱀 부족과 큰 슬라임의 습지', [1010, 665], [84, 122, 104], 'reed', 25, 28, {
    pillars: [[38, 31], [52, 31], [45, 24], [45, 38]],
    canals: [[37, 6, 38, 13], [37, 24, 38, 29], [37, 34, 38, 40]],
    roads: [[[2, 10], [25, 10], [30, 4], [50, 4], [46, 9]], [[12, 10], [14, 27], [28, 36], [41, 44], [49, 31]], [[25, 10], [32, 22], [45, 31]]],
    camp: [12.5, 10.5], campName: '장대 야영지',
    boss: { name: SWAMP_MAW.name, def: SWAMP_MAW },
    sunken: { name: '수몰된 고대 수문', at: [28.5, 36.5], approach: [26.5, 36.5] },
    partyHunt: {
      id: 'willowIsle', name: '안개버들 장대섬', at: [46, 9], level: 27, party: 3,
      mix: { shellGuard: 2, carapaceCrab: 2, marshJavelineer: 2 },
      hp: 1.75, atk: 1.12, gold: 3.0, materials: 3, resKey: 'mireAmber',
    },
    meadow: {
      size: 56, entry: [5.5, 10.5], maxLevel: 28, campRadius: 3.2, fire: [12, 11.8],
      nests: [
        { name: '갈대 안개 물목', at: [25, 10], level: 25, mix: { giantMireSlime: 2, marshJavelineer: 2 },                       mult: { hp: 1.00, atk: 1.00 }, sluice: [27.0, 9.5, 190, 15, 1] },
        { name: '버들뿌리 수렁',  at: [14, 27], level: 26, mix: { carapaceCrab: 1, giantMireSlime: 2, marshJavelineer: 1 },     mult: { hp: 1.06, atk: 1.04 }, sluice: [12.4, 28.2, 210, 15, 1] },
        { name: '거북등 방죽터',  at: [32, 22], level: 27, mix: { shellGuard: 1, carapaceCrab: 1, giantMireSlime: 2 },          mult: { hp: 1.12, atk: 1.07 }, sluice: [34.2, 21.6, 230, 15, 1] },
        { name: '심연 수문 어귀', at: [41, 44], level: 28, mix: { shellGuard: 1, carapaceCrab: 1, marshJavelineer: 1, giantMireSlime: 1 }, mult: { hp: 1.18, atk: 1.10 }, sluice: [43.4, 45.0, 250, 20, 2] },
      ],
    },
    condition: '늑대 굴·무너진 감시탑 보스 및 늪의 왕 슬라임 처치',
  });
  region('canyon', '붉은 협곡', '칼날멧돼지 떼와 늑대기수가 들이받는 대협곡', [560,650], [196,108,74], 'mesa', 21, 26, {
    camp: [12.5, 10.5], campName: '단층 야영지',   // v2.16
    dungeonSite: { name: '단층 바람회랑', dungeon: 'canyon_gorge', label: '돌파 4층', color: '#c77dff', prop: 'props/beast_totem_gate', at: [22.5,14.5], approach: [20.5,14.5] },   // v2.29a D3a 던전 입구(처음 자리)
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 25, campRadius: 3.2, fire: [12, 11.8], nests: [] },
    condition: '무쇠 대족장 처치 후 무쇠 황무지 남쪽 길목으로 진입' });
  region('volcano', '불씨 화산지대', '잿불 망자 떼와 유황 불씨벌레가 터지는 분화구', [415,305], [92,70,68], 'volcano', 25, 30, {
    camp: [12.5, 10.5], campName: '잿불 야영지',   // v2.17
    raidSite: { name: '화산 칼데라', dungeon: 'volcano_caldera', label: '레이드 8~12인', color: '#c77dff', prop: 'props/grave_arch', at: [22.5,14.5], approach: [20.5,14.5] },   // v2.30b D4b 레이드 입구(본부 소집 전용)
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 29, campRadius: 3.2, fire: [12, 11.8], nests: [] },
    condition: '벼랑의 철갑기수 처치 후 붉은 협곡 남쪽 길목으로 진입' });
  region('ice', '만년 빙원', '살얼음 응집체와 청빙 돌격기수가 몰려드는 얼음 벌판', [760,130], [232,240,247], 'ice', 30, 33, {
    more: [[610,105],[1080,105]], camp: [12.5, 10.5], campName: '청빙 야영지',   // v2.41a 서쪽 씨앗을 470→610: 그 자리는 얼어붙은 해골 해협이 된다   // v2.19
    dungeonSite: { name: '만년빙 거울 성채', dungeon: 'ice_citadel', label: '심층 10층', color: '#8be9fd', prop: 'props/elf_frost_arch', at: [22.5,14.5], approach: [20.5,14.5] },   // v2.29a D3a 던전 입구(처음 자리)
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 30, campRadius: 3.2, fire: [12, 11.8], nests: [] },
    condition: '불씨 화산지대 보스 처치 후 서리 침엽수림 동쪽 끝 길목으로 진입' });
  region('jungle', '깊은 밀림', '덩굴 점액괴와 독침 사냥꾼이 숨어 있는 짙은 밀림', [1010,900], [38,118,66], 'palm', 34, 37, {
    more: [[800,900],[1220,900]], camp: [12.5, 10.5], campName: '덩굴 야영지',   // v2.20
    dungeonSite: { name: '고대 밀림 지하 사원', dungeon: 'jungle_temple', label: '광역 2층', color: '#9be37a', prop: 'props/beast_totem_gate', at: [22.5,14.5], approach: [20.5,14.5] },   // v2.29a D3a 던전 입구(처음 자리)
    raidSite: { name: '밀림 제단', dungeon: 'jungle_altar', label: '레이드 8~12인', color: '#9be37a', prop: 'props/grave_arch', at: [36.5,24.5], approach: [34.5,24.5] },   // v2.30b D4b 레이드 입구(본부 소집 전용)
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 36, campRadius: 3.2, fire: [12, 11.8], nests: [] },
    condition: '만년 빙원 보스 처치 후 황금 대사막 동쪽 끝 해안 항로로 진입' });
  region('saltflat', '백염 소금벌', '하얗게 갈라진 염전과 청록 소금물 웅덩이, 난파선 뼈대가 꽂힌 해안', [1255,695], [214,210,190], 'dune', 38, 43, {
    camp: [12.5, 10.5], campName: '소금꽃 야영지',   // v2.35d 새 땅 1
    dungeonSite: { name: '침수된 소금 광갱', dungeon: 'saltflat_mine', label: '돌파 4층', color: '#73edce', prop: 'props/beast_totem_gate', at: [22.5,14.5], approach: [20.5,14.5] },
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 40, campRadius: 3.2, fire: [12, 11.8], nests: [] },
    condition: '깊은 밀림 보스(고목 수호자) 처치 후 밀림 동쪽 갯벌 물길로 진입' });
  region('monolith', '별빛 거석원', '이끼 낀 고대 환상열석과 황동 천구의 파편이 늘어선 해안 유적', [565,845], [118,132,152], 'rock', 43, 48, {
    camp: [12.5, 10.5], campName: '성좌석 야영지',   // v2.35f 새 땅 2
    dungeonSite: { name: '파묻힌 천문 회랑', dungeon: 'monolith_vault', label: '심층 10층', color: '#c77dff', prop: 'props/grave_arch', at: [22.5,14.5], approach: [20.5,14.5] },
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 45, campRadius: 3.2, fire: [12, 11.8], nests: [] },
    condition: '백염 소금벌 보스(백염 거대 집게왕) 처치 후 소금벌 남쪽 고대 해안 석교로 진입' });
  region('skyridge', '구름마루 바람단구', '상승기류가 치솟는 석회암 계단 절벽과 옛 풍차 요새의 고산 초원', [1240,245], [156,184,198], 'mesa', 49, 54, {
    camp: [12.5, 10.5], campName: '구름돛 야영지',   // v2.35g 새 땅 3
    dungeonSite: { name: '구름마루 풍차 요새', dungeon: 'skyridge_bastion', label: '광역 2층', color: '#8be9fd', prop: 'props/dwarf_gate_arch', at: [22.5,14.5], approach: [20.5,14.5] },
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 51, campRadius: 3.2, fire: [12, 11.8], nests: [] },
    condition: '별빛 거석원 보스(천문대장 성좌거신) 처치 후 잿빛 고원 동쪽 구름계단 산길로 진입' });
  region('coral', '산호 군도', '해골 해적과 바다뱀의 섬들', [1440,560], [118,184,126], 'palm', 54, 56,
    { condition: '구름마루 보스 처치 후 대초원 해안 항로 개방 예정' });
  region('dragon', '용의 둥지 섬', '마왕군과 서해 패권을 다투는 고룡과 비룡 무리의 화산섬', [175,560], [118,78,96], 'volcano', 59, 60,
    { condition: '산호 군도 돌파 후 대양 항로 개방 예정 · 북쪽 검은 파도 초소와 연결' });
  region('lost', '사방봉인 환초', '동·서·북·남 네 수호자의 성소와 태초의 거신이 봉인된 고대 환초', [330, 770], [112, 146, 144], 'rock', 48, 50, {
    camp: [12.5, 10.5], campName: '봉인 나루 야영지',
    hiddenName: '???', raidOnly: true,
    altarSite: { name: '네 수호자의 제단', dungeon: 'four_altar', label: '필드 레이드 8~16인', color: '#73edce', prop: 'props/grave_arch', at: [22.5, 14.5], approach: [20.5, 14.5] },
    meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 48, campRadius: 3.5, fire: [12, 11.8], nests: [] },
    condition: '별빛 거석원 보스(천문대장 성좌거신) 처치 후 남서쪽 봉인 해협 항로 개방' });

  // v2.41a 마왕성(1차 엔드 컨텐츠) 1단계 작업 1 — 북서 심연 반도의 다섯 땅. 안티 25·26부, 주인 결정 텔레그램 5538.
  // 지금은 세계지도에만 있다(사냥터·야영지 맵은 26부 작업 4·5). 빨강을 쓰지 않는다(col 은 R < B).
  region('iron_ridge', '재의 철벽령', '화산의 열기와 심연의 한기가 부딪혀 굳은 칠흑 현무암 협곡과 무쇠 저지선', [330,255], [54,48,72], 'rock', 56, 58,
    { siege: 1, camp: [12.5, 10.5], campName: '검은재 야영지',   // v2.41q 사냥터 개통(28부)
      meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 57, campRadius: 3.2, fire: [12, 11.8], nests: [] },
      condition: '제1공성로 — 불씨 화산지대·구름마루 바람단구 보스 처치 후 세계지도에서 관문 개방, 화산 동쪽 검은 재 관문길로 진입' });
  region('skull_strait', '얼어붙은 해골 해협', '검은 유빙과 난파선 뼈대가 엉겨 붙은 북쪽 해협, 불사 군단의 진격로', [465,120], [64,86,112], 'ice', 57, 59,
    { siege: 2, hiddenName: '???', camp: [12.5, 10.5], campName: '흑빙 야영지',   // v2.41u 사냥터 개통
      meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 58, campRadius: 3.2, fire: [12, 11.8], nests: [] },
      condition: '제2공성로 — 만년 빙원·구름마루 바람단구 보스 처치 후 세계지도에서 관문 개방, 빙원 서쪽 흑빙 해협길로 진입' });
  region('black_tide', '검은 파도 초소', '현무암 암초와 쇠사슬 부교로 묶인 마왕군 서해 보급 초소', [155,390], [46,68,88], 'rock', 60, 61,
    { siege: 3, hiddenName: '???', camp: [12.5, 10.5], campName: '흑조 야영지',   // v2.41v 사냥터 개통
      meadow: { size: 56, entry: [5.5, 10.5], maxLevel: 60, campRadius: 3.2, fire: [12, 11.8], nests: [] },
      condition: '제3공성로 — 네 수호자의 제단 제압 뒤 세계지도에서 관문 개방, 사방봉인 환초 동쪽 끝 봉인 해류 수송로로 진입' });
  region('siege_camp', '합동 공성 야영지', '마왕성 턱밑 언덕에 세운 길드 전진 보급 진지. 본성 창고와 물약 수레가 닿는다', [250,215], [44,54,74], 'none', 56, null,
    { hiddenName: '???', camp: [24.5, 24.5], campName: '합동 공성 야영지',   // v2.41s 26부 6절: 몹 없는 56칸 안전 야영지, 넓은 야영 반경
      meadow: { size: 56, entry: [49.5, 40.5], maxLevel: 60, campRadius: 9, fire: [24, 25.8], nests: [] },
      dungeonSite: { name: '마왕성 외성 정문', dungeon: 'demon_outer', label: '역공성 · Lv60', color: '#48e5e0', prop: 'props/grave_arch', at: [14.5, 14.5], approach: [16.5, 16.5] },   // v2.42a 29부 1-2(문 아치는 야영지 소품이 그림)
      condition: '세 갈래 전초 지대 중 한 곳의 수문장을 쓰러뜨리면 세워진다(지금은 재의 철벽령 동쪽 끝)' });
  region('demon_castle', '심연 마왕성', '네 군단을 거느린 마왕의 다층 흑요석 거성', [185,170], [28,26,44], 'rock', 60, 65,
    { more: [[125,120],[215,115]], condition: '합동 공성 야영지를 세운 뒤 외성 정문으로 역공성(준비 중)' });

  // v2.41o 마왕성 1단계 작업 3: 세 갈래 공성로 개방 조건(26부 4-2표, 주인 결정 ②: 증표 10개 대신 그 길 출발 땅 보스 상위 재료 5개).
  // mats = 종족 재료(p.inv), tokens = 분지 들판 증표, alt/altN = 증표 대신 낼 상위 재료(p.res), seal = 네 수호자의 제단 제압. 숫자는 첫 값(밸런스는 나중).
  const DEMON_SIEGE_ROUTES = {
    southEast: { name: '제1공성로', target: 'iron_ridge', bosses: ['volcano', 'skyridge'], mats: { west: 40 }, tokens: 10, alt: 'whiteSulfur', altN: 5 },
    northEast: { name: '제2공성로', target: 'skull_strait', bosses: ['ice', 'skyridge'], mats: { north: 40 }, tokens: 10, alt: 'iceCrystal', altN: 5 },
    westSea: { name: '제3공성로', target: 'black_tide', bosses: ['skyridge'], seal: true, mats: { east: 30, south: 30 } },
  };
  // v2.44a 31부: 마왕성 네 날개(3단계). sideRoute = 외성 정문 전에도 기습 진입 가능한 전초(결정 ③, 봉인 기둥 -50%). 처음 값
  const DEMON_WINGS = {
    north: { name: '북쪽 백골 사령탑', short: '북·백골탑', icon: '💀', boss: 'wingBoneLord', bossName: '백골 대공', sideRoute: 'skull_strait', sideName: '암문' },
    west: { name: '서쪽 무쇠 병기창', short: '서·병기창', icon: '⚒', boss: 'wingIronLord', bossName: '병기창 총감 강철 파성장' },
    east: { name: '동쪽 흑마력 종탑', short: '동·종탑', icon: '🔔', boss: 'wingBellLord', bossName: '흑마력 대종지기' },
    south: { name: '남쪽 맹독 사육장', short: '남·사육장', icon: '🐾', boss: 'abyssDevourer', bossName: '심연 포식수', sideRoute: 'black_tide', sideName: '수문' },
  };
  const DEMON_WING_RULES = { focusMul: 1.35, focusScroll: 10, scroll: 5, seal: 2, sealFirstWeek: 2, shard: 6, ambushPillar: .5, shortcutHits: .5, militiaGold: 500 };
  const DEMON_WING_BONUS = { legionSeal: 4, scroll: 8, gold: 2500 };   // 회차 4날개 완주 보너스
  const SIEGE_MAT_NAMES = { east: '누더기 깃', west: '무쇠', north: '묵은 뼈', south: '질긴 힘줄', whiteSulfur: '백열 유황', iceCrystal: '청빙 결정', tokens: '증표' };

  // 양방향 연결표. 좌표가 없는 길목·항로는 다음 버전용 배치안이다.
  function connect(a, b, name, from = {}, back = {}) {
    WORLD_REGIONS[a].links.push({ to: b, name, ...from });
    WORLD_REGIONS[b].links.push({ to: a, name, ...back });
  }
  connect('basin', 'steppe', '바람 대초원 길목',
    { at: FIELD1.exits.east, arrival:sectorPoint('east',FIELD1.center-7) },
    { at: [2.5,10.5], arrival: WORLD_REGIONS.steppe.meadow.entry });
  connect('basin', 'plateau', '바람 고개', { at: FIELD1.link.gate }, { at:[2.5,10.5] });
  connect('basin', 'desert', '남쪽 길목',{at:FIELD1.exits.south,arrival:sectorPoint('south',FIELD1.center-7)},{at:[2.5,10.5],arrival:[5.5,10.5]});   // v2.16 사막 열기
  connect('basin', 'waste', '서쪽 길목',{at:FIELD1.exits.west,arrival:sectorPoint('west',FIELD1.center-7)},{at:[2.5,10.5],arrival:[5.5,10.5]});
  connect('plateau', 'taiga', '북쪽 산길',
  { at: [15.5, 2.5], arrival: [15.5, 4.5] },
  { at: [2.5, 10.5], arrival: [5.5, 10.5] });
  connect('steppe', 'swamp', '늪지 길목',
    WIDE_LANDS.steppe.south,   // v2.16 넓힌 대초원의 남쪽 끝
    { at: [2.5, 10.5], arrival: [5.5, 10.5] });
  connect('waste', 'canyon', '협곡 길목', WIDE_LANDS.waste.south, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.16
  connect('canyon', 'volcano', '화산 길목', WIDE_LANDS.canyon.south, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.17
  connect('taiga', 'ice', '빙원 길목', WIDE_LANDS.taiga.east, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.19
  connect('desert', 'jungle', '사막 해안 항로', WIDE_LANDS.desert.east, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.20
  connect('jungle', 'saltflat', '밀림 갯벌 물길', WIDE_LANDS.jungle.east, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.35d
  connect('saltflat', 'monolith', '고대 해안 석교', WIDE_LANDS.saltflat.south, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.35f
  connect('monolith', 'lost', '봉인 해협 항로', WIDE_LANDS.monolith.south, { at: [2.5, 10.5], arrival: [5.5, 10.5] });
  connect('plateau', 'skyridge', '구름계단 산길', WIDE_LANDS.plateau.east, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.35g
  connect('steppe', 'coral', '대초원 해안 항로');
  connect('coral', 'dragon', '군도 바깥 항로');
  // v2.41a 마왕성으로 가는 세 갈래 공성로(이름만 — 좌표는 사냥터 맵이 생길 때)
  connect('volcano', 'iron_ridge', '검은 재 관문길', WIDE_LANDS.volcano.east, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.41q
  connect('iron_ridge', 'siege_camp', '철벽 돌파로', WIDE_LANDS.iron_ridge.east, { at: [52.5, 40.5], arrival: [49.5, 40.5] });   // v2.41s
  connect('siege_camp', 'demon_castle', '마왕성 외성 정문');
  connect('ice', 'skull_strait', '흑빙 해협길', WIDE_LANDS.ice.west, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.41u
  connect('skull_strait', 'siege_camp', '백골 언덕길', WIDE_LANDS.skull_strait.east, { at: [30.5, 3.5], arrival: [30.5, 6.5] });   // v2.41u 야영지 북쪽 끝
  connect('dragon', 'black_tide', '서해 암초 항로');
  connect('lost', 'black_tide', '봉인 해류 수송로', { at: [52.5, 40.5], arrival: [49.5, 40.5] }, { at: [2.5, 10.5], arrival: [5.5, 10.5] });   // v2.41v 환초 동쪽 끝
  connect('black_tide', 'siege_camp', '서해 상륙 비탈길', WIDE_LANDS.black_tide.east, { at: [24.5, 52.5], arrival: [24.5, 49.5] });   // v2.41v 야영지 남쪽 끝
  // v2.13 바깥 땅 물량 난전(두 단추): 각 땅의 둥지 표에서 무리를 만든다. 숫자는 전부 임시값(밸런스는 나중).
  // 파티 둥지는 옛 방식 그대로 둔다(수문 보급 마차는 그대로 두고 몬스터만 무리로 바꾼다). 무리 수는 둥지 마릿수 × scale(최소 minCount).
  // v2.16 넓은 바깥 땅 만들기. 거점 9곳(전초·마을·본거지 × 동·가운데·남 세 갈래), 거점을 잇는 길, 연못, 띠 둥지.
  // 둥지 띠는 야영지에서의 거리로 정하고, 띠마다 레벨이 오른다. 숫자는 전부 임시값.
  function buildWideLand(id, W) {
    const R = WORLD_REGIONS[id], M = R.meadow, n = LAND_SIZE, old = W.old, camp = R.camp;
    const unit = (i, j, k) => {
      let h = Math.imul(i * 374761393 + j * 668265263 + k * 2147483647, 1274126177) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 1103515245) >>> 0;
      return (h % 10000) / 10000;
    };
    const plain = M.nests.filter(nest => !nest.party);
    const top = M.maxLevel;
    W.levels ||= [top, top + 1, top + 2];
    const species = {};
    for (const nest of plain) for (const [kind, count] of Object.entries(nest.mix)) species[kind] = Math.max(species[kind] || 0, count);
    W.holdMix ||= [0, 1, 2].map(add => Object.fromEntries(Object.entries(species).map(([kind, count]) => [kind, count + add])));
    const clamp = v => Math.max(16, Math.min(n - 18, Math.round(v)));
    // v2.41r 성벽 잔해 띠: 칸이 띠 안이면 true(pad 칸만큼 넓혀 본다). 길 3.5칸 안은 늘 열려 있다
    W.inBarrier = (x, y, pad = 0) => !!W.barriers && W.barriers.some(([x0, x1, y0, y1]) => x >= x0 - pad && x <= x1 + 1 + pad && y >= y0 - pad && y <= y1 + 1 + pad);
    W.isWall = (x, y) => W.inBarrier(x, y) && W.roadDistance(x + .5, y + .5) > 3.5;
    const ways = [['동쪽', 15, 1], ['가운데', 45, 1.3], ['남쪽', 75, 1]], tiers = ['outpost', 'village', 'hq'], tierName = { outpost: '전초', village: '마을', hq: '본거지' };
    W.holds = [];
    for (const [way, deg, far] of ways) tiers.forEach((tier, t) => {
      const d = [.32, .58, .85][t] * n * far, a = deg * Math.PI / 180;
      W.holds.push({ name: W.prefix + ' ' + way + ' ' + tierName[tier], tier, way, at: [clamp(camp[0] + d * Math.cos(a)), clamp(camp[1] + d * Math.sin(a))],
        level: W.levels[t] + (t === 2 ? 1 : 0), mix: W.holdMix[t], mult: { hp: 1.1 + .1 * t, atk: 1.05 + .05 * t } });
    });
    const start = old ? [old - 4, 30] : [30, 18];
    W.roads = [
      ...(W.lead ? [W.lead] : []),
      ...ways.map(([way]) => [start, ...W.holds.filter(h => h.way === way).map(h => h.at)]),
      W.holds.filter(h => h.tier === 'village').map(h => h.at),
      ...(W.south ? [[W.holds.find(h => h.way === '남쪽' && h.tier === 'village').at, W.south.at]] : []),
      ...(W.east ? [[W.holds.find(h => h.way === '동쪽' && h.tier === 'village').at, W.east.at]] : []),
      ...(W.west ? [[W.holds.find(h => h.way === '남쪽' && h.tier === 'village').at, W.west.at]] : []),   // v2.41u 서쪽 출구(빙원 → 해골 해협)
      ...(W.chief ? [[W.holds.find(h => h.way === '동쪽' && h.tier === 'village').at, W.chief.gate]] : []),
    ];
    // v2.19 성능: 바닥 만들 때 칸마다(26만 번) 불려서, 배열을 새로 만들지 않고 길 조각을 한 번에 돈다(같은 값).
    W.roadDistance = (x, y) => {
      let best = Infinity;
      for (const road of W.roads) for (let i = 1; i < road.length; i++) { const d = segDistance(x, y, road[i - 1], road[i]); if (d < best) best = d; }
      return best;
    };
    // 바닥 칸이 길인지(칸 가운데가 길에서 1.4칸 안): 길 조각 둘레만 한 번 칠해 둔 표로 본다(같은 결과, 칸마다 길 전체를 재지 않음).
    W.onRoad = (x, y) => {
      const n = W.size;
      if (!W.roadMask) {
        const m = new Uint8Array(n * n);
        for (const road of W.roads) for (let k = 1; k < road.length; k++) {
          const a = road[k - 1], b = road[k];
          const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - 2)), x1 = Math.min(n - 1, Math.ceil(Math.max(a[0], b[0]) + 2));
          const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - 2)), y1 = Math.min(n - 1, Math.ceil(Math.max(a[1], b[1]) + 2));
          for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (!m[j * n + i] && segDistance(i + .5, j + .5, a, b) < 1.4) m[j * n + i] = 1;
        }
        Object.defineProperty(W, 'roadMask', { value: m, enumerable: false, writable: true });
      }
      return x >= 0 && y >= 0 && x < n && y < n && W.roadMask[y * n + x] === 1;
    };
    // v2.16 표석: 갈래마다 마을·본거지로 가는 길 위, 거점 12칸 앞. 밟으면 열리고, 야영지와 오간다.
    const wayKey = { '동쪽': 'east', '가운데': 'mid', '남쪽': 'south' };
    W.stones = W.holds.filter(h => h.tier !== 'outpost').map(h => {
      const prev = W.holds.find(o => o.way === h.way && o.tier === (h.tier === 'hq' ? 'village' : 'outpost')).at;
      const dx = h.at[0] - prev[0], dy = h.at[1] - prev[1], len = Math.hypot(dx, dy);
      return { id: wayKey[h.way] + '-' + h.tier, name: h.way + ' ' + tierName[h.tier] + ' 표석',
        at: [Math.round(h.at[0] - dx * 12 / len) + .5, Math.round(h.at[1] - dy * 12 / len) + .5] };
    });
    W.ponds = [];
    if (W.water) for (const [u, v, rx, ry] of [[.22, .62, 12, 7], [.55, .1, 9, 6], [.76, .46, 10, 12], [.44, .8, 14, 7], [.86, .84, 9, 9], [.3, .34, 8, 5], [.62, .64, 11, 8], [.12, .9, 7, 10]]) {
      const x = Math.round(u * n), y = Math.round(v * n);
      if (old && x < old + 16 && y < old + 16) continue;
      if (W.holds.some(h => Math.hypot(x - h.at[0], y - h.at[1]) < 26) || W.roadDistance(x, y) < Math.max(rx, ry) + 5) continue;
      if (W.inBarrier(x, y, Math.max(rx, ry) + 10)) continue;   // v2.41r 연못이 성벽 대문을 막지 않게
      if (W.chief && Math.hypot(x - W.chief.arena[0], y - W.chief.arena[1]) < Math.max(rx, ry) + 14) continue;
      const k = W.pondScale || 1;   // v2.18 화산 용암 웅덩이는 호수보다 작게
      W.ponds.push([x, y, Math.max(3, Math.round(rx * k)), Math.max(3, Math.round(ry * k))]);
    }
    W.size = n; W.camp = camp;
    W.tiers = { outpost: { reward: 3, respawn: 120 }, village: { reward: 5, respawn: 180 }, hq: { reward: 8, respawn: 300 } };
    W.bands = [n * .29, n * .6];
    const made = [], counts = [0, 0, 0], step = Math.round(n / 17.5), names = ['가까운', '먼', '끝자락'];
    const avoid = [...(W.classic || []).map(c => c.at), ...(W.chief ? [W.chief.arena] : [])];
    for (let j = 10; j < n - 6; j += step) for (let i = 10; i < n - 6; i += step) {
      const x = Math.round(i + (unit(i, j, 3) - .5) * 9), y = Math.round(j + (unit(i, j, 4) - .5) * 9);
      if (old ? x < old + 6 && y < old + 6 : Math.hypot(x - camp[0], y - camp[1]) < 16) continue;
      if (Math.min(x, y, n - 1 - x, n - 1 - y) < 8) continue;
      if (W.holds.some(h => Math.hypot(x - h.at[0], y - h.at[1]) < 14) || avoid.some(([a, b]) => Math.hypot(x - a, y - b) < 14)) continue;
      if (W.roadDistance(x, y) < 3.5 || W.ponds.some(([a, b, rx, ry]) => Math.hypot(x - a, y - b) < Math.max(rx, ry) + 5)) continue;
      if (W.inBarrier(x, y, 5) || W.pockets?.some(p => Math.hypot(x - p.at[0], y - p.at[1]) < 14)) continue;   // v2.41r 성벽 위·숨은 구석 자리는 건너뜀
      const d = Math.hypot(x - camp[0], y - camp[1]), band = d < W.bands[0] ? 0 : d < W.bands[1] ? 1 : 2;
      if (W.plans) {
        const plans = W.plans[band];
        made.push({ name: names[band] + ' ' + R.name.split(' ').pop() + ' ' + (++counts[band]), at: [x, y], level: W.levels[band], band, quiet: true,
          mix: plans[(i * 7 + j * 3) % plans.length], mult: { hp: 1 + .08 * band, atk: 1 + .05 * band } });
      } else {
        const pick = plain[(i * 7 + j * 3) % plain.length], boost = [1, 1.08, 1.16][band];
        made.push({ name: names[band] + ' ' + pick.name + ' ' + (++counts[band]), at: [x, y], level: W.levels[band], band, quiet: true,
          mix: { ...pick.mix }, mult: { hp: (pick.mult?.hp ?? pick.hp ?? 1) * boost, atk: (pick.mult?.atk ?? pick.atk ?? 1) * boost } });
      }
    }
    // v2.19 빙원 쇄빙 수정 자리: 거점마다 둘, 둥지 다섯에 하나. 길·연못은 피한다.
    if (W.iceCrystals) W.crystals = [
      ...W.holds.flatMap(h => [[h.at[0] - 5.5, h.at[1] + 4.5], [h.at[0] + 5.5, h.at[1] - 4.5]]),
      ...made.filter((m, i) => i % 5 === 2).map(m => [m.at[0] + 3.5, m.at[1] - 2.5]),
    ].filter(([x, y]) => W.roadDistance(x, y) > 1.8 && !W.ponds.some(([a, b, rx, ry]) => ((x - a) / (rx + 2.5)) ** 2 + ((y - b) / (ry + 2.5)) ** 2 < 1)
      && Math.min(x, y, n - 1 - x, n - 1 - y) > 4 && !(W.chief && Math.hypot(x - W.chief.arena[0], y - W.chief.arena[1]) < 10));
    // v2.20 밀림 독포자 꽃 자리: 쇄빙 수정과 같은 규칙(거점마다 둘, 둥지 다섯에 하나).
    if (W.jungleBlooms) W.blooms = [
      ...W.holds.flatMap(h => [[h.at[0] - 5.5, h.at[1] + 4.5], [h.at[0] + 5.5, h.at[1] - 4.5]]),
      ...made.filter((m, i) => i % 5 === 2).map(m => [m.at[0] + 3.5, m.at[1] - 2.5]),
    ].filter(([x, y]) => W.roadDistance(x, y) > 1.8 && !W.ponds.some(([a, b, rx, ry]) => ((x - a) / (rx + 2.5)) ** 2 + ((y - b) / (ry + 2.5)) ** 2 < 1)
      && Math.min(x, y, n - 1 - x, n - 1 - y) > 4 && !(W.chief && Math.hypot(x - W.chief.arena[0], y - W.chief.arena[1]) < 10));
    // v2.16 협곡 석회 낙석 기둥 자리: 거점마다 하나, 먼 띠·끝자락 둥지 여섯에 하나. 길·연못은 피한다.
    if (W.fallingPillars) W.pillars = [
      ...W.holds.map(h => [h.at[0] - 5.5, h.at[1] + 4.5]),
      ...made.filter((m, i) => m.band > 0 && i % 6 === 0).map(m => [m.at[0] + 3.5, m.at[1] - 2.5]),
    ].filter(([x, y]) => W.roadDistance(x, y) > 1.8 && !W.ponds.some(([a, b, rx, ry]) => ((x - a) / (rx + 1.5)) ** 2 + ((y - b) / (ry + 1.5)) ** 2 < 1)
      && Math.min(x, y, n - 1 - x, n - 1 - y) > 4);
    // v2.17 화산 백열 열기 분출구: 둥지 열다섯에 하나 꼴(약 19개), 보스 터는 피한다.
    if (W.heatVents) W.vents = made.filter((m, i) => i % 15 === 7).map((m, i) => ({ id: 'vent' + i, at: [m.at[0] - 3.5, m.at[1] + 3.5] }))
      .filter(v => W.roadDistance(...v.at) > 1.5 && Math.min(v.at[0], v.at[1], n - 1 - v.at[0], n - 1 - v.at[1]) > 5
        && !(W.chief && Math.hypot(v.at[0] - W.chief.arena[0], v.at[1] - W.chief.arena[1]) < 16)
        && !W.ponds.some(([a, b, rx, ry]) => ((v.at[0] - a) / (rx + 3)) ** 2 + ((v.at[1] - b) / (ry + 3)) ** 2 < 1));
    if (W.barriers && W.pillars) W.pillars = W.pillars.filter(([x, y]) => !W.inBarrier(x, y, 2));
    // v2.41r 숨은 구석: 끝자락보다 한 단계 센 무리(레벨 +1, 체력 ×1.3)
    for (const p of W.pockets || []) made.push({ name: p.name, at: p.at, level: W.levels[2] + 1, band: 2, quiet: true, pocket: true, mix: p.mix, elites: p.elites, mult: { hp: 1.3, atk: 1.12 } });
    W.carts = (W.pockets || []).filter(p => p.cart).map(p => p.cart);   // v2.41t
    const lead = (W.classic || []).map(c => ({ ...c, level: W.levels[0], band: 0 }));
    M.nests = [...lead, ...M.nests, ...W.holds.map(h => ({ ...h, band: 2 })), ...made];
    Object.assign(M, { size: n, chunked: true, wakeRadius: 30 });
    R.wide = W;
  }
  for (const [id, W] of Object.entries(WIDE_LANDS)) buildWideLand(id, W);
  const OUTER_HORDE = { regions: ['steppe', 'plateau', 'waste', 'taiga', 'swamp', 'desert', 'canyon', 'volcano', 'ice', 'jungle', 'saltflat', 'monolith', 'skyridge', 'iron_ridge', 'skull_strait', 'black_tide'], scale: 3, minCount: 6, spread: 1.6 };
  // 후반 땅 마리당 경험치·처치 골드(첫 값, 코덱스 밸런스 측정 6장): 공통 4.45·3.4로는 Lv38→54 자동 사냥이 약 200시간
  const LATE_FIELD_REWARD = { saltflat: { xp: 6.7, killGold: 4.0 }, monolith: { xp: 8.9, killGold: 4.6 }, skyridge: { xp: 11.1, killGold: 5.4 }, iron_ridge: { xp: 12.4, killGold: 6.0 }, skull_strait: { xp: 13.7, killGold: 6.6 }, black_tide: { xp: 15.1, killGold: 7.2 } };   // v2.41v 검은 파도 = 해골 해협 ×1.1   // v2.41u 해골 해협 = 철벽령 ×1.1   // v2.41q 철벽령 = 구름마루 ×1.12
  for (const id of OUTER_HORDE.regions) {
    const r = WORLD_REGIONS[id], nests = r?.meadow?.nests;
    if (!nests) continue;
    const groups = [];
    nests.forEach((n, i) => {
      if (n.party) return;
      const tier = n.tier && r.wide?.tiers?.[n.tier];
      Object.entries(n.mix).forEach(([kind, count], k) => groups.push({
        id: id + '-' + i + '-' + kind, x: n.at[0] + .5 + k * OUTER_HORDE.spread, y: n.at[1] + .5, kind,
        count: Math.max(OUTER_HORDE.minCount, Math.round(count * OUTER_HORDE.scale)), nest: n.name, noElite: k > 0 && !n.elites?.[kind],
        ...(n.elites?.[kind] && { affix: n.elites[kind] }),   // v2.41t 숨은 구석 정예는 접두사가 정해져 있다
        ...(n.tier === 'hq' && { holdId: id + '-hq-' + i, holdX: n.at[0] + .5, holdY: n.at[1] + .5, holdWay: n.way }),
        ...(n.level && { level: n.level }), ...(tier && { tier: n.tier, rewardMul: tier.reward, respawnWait: tier.respawn }),
      }));
    });
    const wide = WORLD_REGIONS.basin.wideHorde, late = LATE_FIELD_REWARD[id];   // v2.35i 코덱스 측정: 후반 땅 마리당 보상을 땅별로(loop는 복사해서 다른 땅에 안 번지게)
    r.outerHorde = { outer: true, region: id, level: r.levels.entry, groups, ...(r.meadow.wakeRadius && { wakeRadius: r.meadow.wakeRadius }),
      xp: late?.xp ?? wide.xp, gold: wide.gold, loot: wide.loot, tune: { ...wide.tune, eliteHp: 1.35 }, loop: late ? { ...wide.loop, killGold: late.killGold } : wide.loop };
  }

  const legacyWorld = Object.fromEntries(Object.values(WORLD_REGIONS).filter(r => r.legacy).map(r => [r.legacy.id, r]));
  const worldRegion = key => WORLD_REGIONS[key] || legacyWorld[key];
  const REGIONS = Object.fromEntries(Object.values(legacyWorld).map(r => [r.legacy.id, r.legacy]));
  const REGION_BUNDLES = Object.fromEntries(Object.values(WORLD_REGIONS).map(r => [r.bundle, []]));
  const guildSkills={
    peddler:['쉼터 보급 · 손질','절구공이로 싸우며 대상 주변을 한 번 넓게 친다'],
    knight:['받는 피해 25% 감소','1.5초 동안 받는 피해 55% 감소'],
    lancer:['표적 뒤 한 명도 찌른다','일반 적의 돌진 준비를 끊는다'],
    berserker:['표적 주변 두 명도 벤다','주변 세 명을 더 벤다'],
    dual:['한 방을 두 번으로 나눠 벤다','한 방을 세 번으로 나눠 벤다'],
    archer:['지상 수비 때 시설을 노리는 적을 우선한다','같은 방향의 최대 세 적에게 피해를 나눈다'],
    crossbow:['같은 거리면 최대 체력이 큰 적을 노린다','사거리 안에서 최대 체력이 큰 적을 노린다'],
    thrower:['표적 근처 한 명도 맞힌다','가까운 세 적에게 피해를 나눈다'],
    wizard:['마법 화살로 적 한 명을 맞힌다','0.25초 뒤 예고한 자리에 불덩이가 터진다'],
    mage:['성문 수비 시 같은 지상조 또는 사수 한 명을 6초마다 8 회복','3초 동안 가시 뼈 지대로 적을 늦춘다']
  };

  // Slots describe hero actions. Guild entries describe the actual member at each grade.
  const skillOrder=['passive1','passive2','button1','button2','ultimate'];
  const skillLevels={passive1:3,passive2:12,button1:1,button2:7,ultimate:18};
  function slot(name, text, tags, level=1, rules={}) {
    return {name,text,tags,level,implemented:true,...rules};
  }
  function button(cls,text,tags) {
    const action=CLASSES[cls].skill;
    return slot(action.name,text,tags,1,{cd:action.cd,...(action.mp ? {mp:action.mp} : {})});
  }
  function job(cls,passive1,passive2,button1,button2,ultimate) {
    const cells=[passive1,passive2,button1,button2,ultimate];
    const slots=Object.fromEntries(skillOrder.map((key,i)=>[key,cells[i] ||
      {name:'준비 중',text:'아직 준비 중인 기술',tags:['미구현'],level:skillLevels[key],implemented:false}]));
    const [basic,heroText]=guildSkills[cls];
    return {slots,member:{basic,heroName:GUILD.classes[cls].skill,heroText}};
  }
  const skills={
    knight:job('knight',slot('말뚝','제자리에서 공속이 오른다',['평타','누적']),
      slot('분노',CLASSES.knight.skill.text,['평타','체력']),
      slot('내려찍기','대상과 바로 옆을 내려친다',['근접','광역'],1,{cd:8,mult:1.1,radius:.95}),
      slot('되베기','최근 2초간 맞은 만큼 갚는다',['근접','피격'],7,{cd:10,mult:1,bonus:.22,cap:.8}),
      slot('대지 가르기','피격을 모아 앞줄을 가른다',['직선','강화'],18,{need:18,chargeUnit:'피격',range:6,width:.65,mult:1.5})),
    wizard:job('wizard',slot('넘치는 마력','네 번째 화살이 터진다',['평타','광역']),
      slot('붉은 촉매','전투 중 회복하면 다음 주문 강화',['물약','한 번'],12,{bonus:.15}),
      button('wizard','겨눈 자리에 불덩이가 터진다',['마나','광역']),
      slot('번개 창','번개로 한 적을 꿰뚫는다',['마나','단일'],7,{cd:10,mp:14,mult:1.35,eliteMult:2.65}),
      slot('마력 폭주','주문을 모아 네 적까지 튄다',['연쇄','강화'],18,{need:4,chargeUnit:'주문',jumps:4,range:2.5,mult:.5})),
    archer:job('archer',slot('가까운 화살','근접 사격 강화. 일곱 번째 속사는 근접 관통과 준비한 갈래살을 쏜다',['미로','평타'],3),
      slot('등 뒤의 화살통','교전 중 물약으로 체력을 채우면 다음 속사 두 번이 뒤의 적까지 꿰뚫는다',['물약','관통'],12,
        {shots:2,range:2.5}),
      button('archer','화살 세 발을 몰아 쏜다',['연사']),
      slot('맞받아 쏘기','6초 동안 맞을 때마다 공격자에게 화살을 되쏜다. 최대 여덟 번',['피격','반격'],7,
        {cd:14,stamina:12,duration:6,shots:8,mult:.55,botRange:2}),
      slot('화살비','되쏜 화살 32발을 모으면 다음 자세에서 세 갈래로 되쏜다',['갈래살','강화'],18,
        {need:32,chargeUnit:'반격 화살',angle:.32,range:3,mult:.30})),
    mage:job('mage',slot('해골 지휘','해골이 주인의 적을 노린다',['소환']),
      slot('주인의 피','맞으면 해골의 다음 타격 강화',['미로','피격'],3),
      button('mage','해골 병사 둘을 부른다',['마나','소환']),
      slot('뼈 가시','적 발밑의 뼈 가시가 주변을 한 번 찌른다',['마나','광역'],7,
        {cd:10,mp:8,mult:1.65,radius:1.8}),
      slot('일제 내려치기','해골 명중을 모으면 살아 있는 해골이 표적을 한 번씩 내려친다',['해골','강화'],18,
        {need:24,chargeUnit:'해골 명중',mult:1.6})),
    dual:job('dual',slot('연격','열 번째 타격에 회전한다',['평타']),
      slot('붉은 잔상','물약으로 연격 두 칸을 채운다',['물약']),button('dual','주위 적을 둥글게 벤다',['광역']),
      slot('난무','제자리에서 한 적을 여덟 번 벤다. 명중마다 연격이 쌓인다',['연타','연격'],7,
        {cd:10,hits:8,gap:.13,mult:.08}),
      slot('교차 베기','연격 회전 여덟 번을 모으면 다음 난무 끝에 사방을 크게 벤다',['연격','광역'],18,
        {need:8,chargeUnit:'연격 회전',radius:2.4,mult:1.15})),
    lancer:job('lancer',slot('집중','세 번 모아 길게 꿰뚫는다',['평타','관통']),
      slot('강화 찌르기','물약 뒤 세 번 찌르기 강화',['물약']),button('lancer','전방 세 칸을 관통한다',['직선']),
      slot('연속 찌르기','제자리에서 다섯 번 찌른다. 마지막 창은 뒤까지 닿는다',['연타','관통'],7,
        {cd:10,mult:.44,hits:5,gap:.12,range:3.8,width:.45}),
      slot('전열 꿰기','찌르기 30회 명중 후 다음 다섯 창이 앞줄 여섯 적까지 꿰뚫는다',['직선','강화'],18,
        {need:30,chargeUnit:'찌르기',range:6,width:.60})),
    berserker:job('berserker',slot('피의 역류','맞으면 혈기와 공속이 오른다',['평타','피격']),
      slot('혈기 폭발','달아오르면 체력을 써서 친다',['평타']),
      slot('도끼 내려찍기','대상과 그 주변을 크게 내려친다',['근접','광역'],1,{cd:8,mult:1.10,radius:1.5}),
      slot('피의 회전','제자리에서 세 번 벤다. 저체력일수록 세고 실피해의 2.5%를 되찾는다',['광역','회복'],7,
        {cd:12,mult:.92,lowBonus:1.5,radius:1.75,hits:3,gap:.55,drain:.025,healCap:12}),
      slot('끓는 피','피해 140을 받으면 다음 회전이 여섯 번 돌고 실피해의 8%를 되찾는다',['피격','강화'],18,
        {need:140,chargeUnit:'받은 피해',hits:6,gap:.6,drain:.08,healCap:18})),
    crossbow:job('crossbow',slot('끝탄 관통','여섯째 볼트 관통·물약 장전',['평타','물약']),
      slot('무거운 끝탄','탄창 끝탄이 맞으면 주변 적에게 충격을 준다',['평타','광역'],12,{radius:1.35,stop:.10}),
      button('crossbow','볼트 여섯 발을 몰아 쏜다',['연사']),
      slot('저격','0.6초 겨냥해 한 발 쏜다. 큰 적에게 더 세다',['겨냥','단일'],7,{cd:12,aim:.6,castRange:6,mult:1.8,largeMult:2.3}),
      slot('공성 볼트','탄창 끝탄 네 발을 모으면 다음 저격이 긴 줄을 꿰뚫는다',['끝탄','관통'],18,
        {need:4,chargeUnit:'끝탄',range:9,width:.48})),
    thrower:job('thrower',slot('칼집','칼집 다섯 칸을 채우면 비수가 튕긴다',['평타','도탄']),
      slot('도탄 폭발','물약 뒤 튕긴 비수가 터진다',['물약']),button('thrower','비수 다섯을 펼쳐 던진다',['부채꼴']),
      slot('폭탄 비수','적에게 꽂거나 발밑에 놓아 반 초 뒤 터뜨린다',['지연','광역'],7,
        {cd:10,fuse:.5,radius:1.5,mult:1.45}),
      slot('연쇄 기폭','도탄을 모으면 폭탄이 주변 세 적에게 한 번씩 옮겨 붙는다',['도탄','연쇄'],18,
        {need:12,chargeUnit:'도탄',targets:3,range:2.4,radius:.85,mult:.55})),
    peddler:job('peddler',slot('수레 휘두르기','세 번째 평타로 수레를 휘두른다',['평타','광역']),
      slot('끓는 솥','제자리 교전 3초마다 가까운 적에게 약초 불똥이 튄다',['말뚝','평타'],12,
        {every:3,mult:.38,range:2.5}),
      button('peddler','회복병 스무 병에 붉은 김',['물약','광역']),
      slot('약통 굴리기','약통을 앞으로 굴려 처음 닿은 적 주변에서 터뜨린다',['원거리','광역'],7,
        {cd:12,castRange:6.5,speed:7,width:.4,radius:1.15,mult:.75}),
      slot('맞불','붉은 김을 모으면 약통 명중 때 최근 3초간 맞은 만큼 내 주위에 갚는다',['피격','광역'],18,
        {need:6,chargeUnit:'붉은 김',window:3,radius:1.5,share:1}))
  };
  function skillOpen(cls,key,level) {
    const s=skills[cls].slots[key];
    return s.implemented && level>=s.level;
  }

  const chiefCharge = {type:'return', warn:.95, turnWarn:.50, speed:15, length:10, width:.8, power:64, cap:.12};
  const chiefPattern = (id, herd) => ({id, rest:.25, parts:[{...chiefCharge, herd}]});
  const STEPPE_CHIEF = {
    name:'대초원의 족장', mount:'chiefBison', level:15, gate:WIDE_LANDS.steppe.chief.gate, arena:WIDE_LANDS.steppe.chief.arena, // v2.16 넓힌 대초원의 동쪽 끝
    hp:4900, armor:{reserve:150,perSecond:60,pass:.16}, atk:35, def:2, scale:1.85, first:2, interval:4.8,
    basicPower:56, basicDelay:.78, basicWarn:.5, reach:1.0,
    phases:[
      // v2.19 옛 보스 개편: 단계마다 무늬 하나 더(휩쓸기·고리·연타), 반피에 보급 수레, 주문서 보상.
      {patterns:[chiefPattern('왕복 돌진',0), wastePattern('뿔 휩쓸기','sweep',{warn:.85,radius:2.6,power:62,parryable:true})]},
      {first:0, supplyCart:{offset:[2.8,2.2],hp:120,red:12,orange:2}, patterns:[chiefPattern('뿔피리',3), wastePattern('발굽 구르기','ring',{warn:.9,radius:3.2,power:66})]},
      {first:0, patterns:[chiefPattern('쌍돌진',4), wastePattern('들소 짓밟기 3연타','flurry',{warn:.9,radius:3,beats:[0,.45,.9],power:120})]}
    ],
    reward:{gold:150,xp:980,scrolls:2}, repeat:.5
  };

  // v2.16 황금 대사막 보스: 모래폭풍 전갈왕. 꼬리 내리찍기·집게 휩쓸기·모래 돌진, 반피에 모래 도적 호위와 보급 수레, 끝에 독침 연타.
  const DESERT_KING = {
    name:'모래폭풍 전갈왕', kind:'desertScorpion', level:18, gate:WIDE_LANDS.desert.chief.gate, arena:WIDE_LANDS.desert.chief.arena, allowParry:true,
    hp:6400, atk:44, def:4, armor:{reserve:160,perSecond:66,pass:.18}, scale:2.1, first:2, interval:4.2,
    basicPower:58, basicDelay:.8, basicWarn:.55, reach:1.3, cap:.12, addScale:.9,
    phases:[
      {patterns:[
        wastePattern('집게 휩쓸기','sweep',{warn:.85,radius:2.8,power:70,parryable:true}),
        wastePattern('꼬리 내리찍기','ring',{warn:.9,radius:3.4,power:76})]},
      {summon:0, supplyCart:{offset:[2.8,2.2],hp:140,red:14,orange:2}, patterns:[
        wastePattern('모래 돌진','charge',{warn:1,length:7,speed:13,width:.9,power:78}),
        wastePattern('독침 세 갈래','lines',{angles:[-25,0,25],aimed:true,width:.55,warn:.8,power:70})]},
      {patterns:[
        wastePattern('독침 4연타','flurry',{warn:.9,radius:3,beats:[0,.42,.84,1.26],power:140}),
        wastePattern('집게 휩쓸기','sweep',{warn:.8,radius:2.8,power:74,parryable:true})]}],
    adds:[['sandBandit','sandBandit','duneJackal']], clearAddsOnPhase3:true,
    reward:{gold:200,xp:1200,scrolls:2,stormGlass:5,repeatGlass:2}, repeat:.5
  };
  WORLD_REGIONS.desert.boss = { name: DESERT_KING.name, def: DESERT_KING };
  // v2.16 붉은 협곡 보스: 벼랑의 철갑기수. 안티 설계를 폰 화면 크기에 맞춰 범위를 줄였다.
  const CANYON_RIDER = {
    name:'벼랑의 철갑기수', kind:'canyonRider', level:26, gate:WIDE_LANDS.canyon.chief.gate, arena:WIDE_LANDS.canyon.chief.arena, allowParry:true,
    hp:9400, atk:62, def:8, armor:{reserve:195,perSecond:85,pass:.2}, scale:2.0, first:2, interval:3.9,
    basicPower:66, basicDelay:.78, basicWarn:.55, reach:1.4, cap:.12, addScale:.92,
    phases:[
      {patterns:[
        wastePattern('반달 철창 베기','sweep',{warn:.85,radius:3,power:82,parryable:true}),
        wastePattern('단층 돌파','charge',{warn:.9,length:8,speed:14,width:.9,power:86}),
        wastePattern('발굽 지진고리','ring',{warn:1,inner:1.6,radius:5,power:84})]},
      {summon:0, prop:{kind:'flag',name:'메아리 북',hp:170,life:12,atkBonus:6}, supplyCart:{offset:[2.8,2.2],hp:160,red:16,orange:2}, patterns:[
        wastePattern('협곡 왕복 유린','return',{warn:.8,turnWarn:.5,length:8,speed:14.5,width:.9,power:90}),
        wastePattern('석회 파편 갈래','lines',{angles:[-40,-20,0,20,40],aimed:true,width:.55,warn:.9,power:80})]},
      {patterns:[
        wastePattern('폭풍 발굽 연타','flurry',{warn:.9,radius:3.2,beats:[0,.3,.6,1.1],power:150}),
        wastePattern('반달 철창 베기','sweep',{warn:.8,radius:3,power:84,parryable:true})]}],
    adds:[['canyonRider','canyonRider','cliffQuill','cliffQuill']], clearAddsOnPhase3:true,
    reward:{gold:300,xp:1700,scrolls:3,faultTopaz:5,repeatTopaz:2}, repeat:.5
  };
  WORLD_REGIONS.canyon.boss = { name: CANYON_RIDER.name, def: CANYON_RIDER };
  // v2.17 불씨 화산지대 보스: 백열의 불씨거인(안티 `설계/설계_화산보스_유황_안티.md`). 범위는 폰 화면에 맞춰 줄였다.
  const VOLCANO_GIANT = {
    name:'백열의 불씨거인', kind:'cinderGiant', level:29, gate:WIDE_LANDS.volcano.chief.gate, arena:WIDE_LANDS.volcano.chief.arena, allowParry:true,
    hp:12800, atk:70, def:10, armor:{reserve:230,perSecond:95,pass:.2}, scale:2.3, first:2.2, interval:4.1,
    basicPower:74, basicDelay:.85, basicWarn:.6, reach:1.6, cap:.12, addScale:.9,
    phases:[
      {patterns:[
        wastePattern('흑요석 내려베기','sweep',{warn:1,radius:3.4,power:88,parryable:true}),
        wastePattern('백열 지각 균열','lines',{angles:[0,60,120,180,240,300],width:.6,warn:1.1,power:84}),
        wastePattern('유황 화염고리','ring',{warn:1,inner:0,radius:3.2,power:80}),
        wastePattern('유황 바깥 화염고리','ring',{warn:.9,inner:3.2,radius:6,power:84})]},
      {summon:0, prop:{kind:'flag',name:'거대 백열 유황핵',hp:190,life:16,atkBonus:8}, supplyCart:{offset:[3,2.4],hp:180,red:18,orange:2}, patterns:[
        wastePattern('용암 거인의 돌진','charge',{warn:1.1,length:9,speed:13,width:1.1,power:94}),
        wastePattern('여덟 갈래 유황파','lines',{angles:[0,45,90,135,180,225,270,315],width:.55,warn:1,power:86}),
        wastePattern('바깥 열풍 고리','ring',{warn:1,inner:3.2,radius:6.5,power:88})]},
      {patterns:[
        wastePattern('분화구 대연타','flurry',{warn:.9,radius:3.4,beats:[0,.45,.9,1.25,1.6],power:150}),
        wastePattern('팔방 백열파','lines',{angles:[22.5,67.5,112.5,157.5,202.5,247.5,292.5,337.5],width:.65,warn:.9,power:90}),
        wastePattern('최후의 내려베기','sweep',{warn:.85,radius:3.8,power:96,parryable:true})]}],
    adds:[['emberGhoul','emberGhoul','emberGhoul','emberGhoul','sulfurBomber','sulfurBomber']], clearAddsOnPhase3:true,
    reward:{gold:400,xp:2400,scrolls:3,whiteSulfur:5,repeatSulfur:2}, repeat:.5
  };
  WORLD_REGIONS.volcano.boss = { name: VOLCANO_GIANT.name, def: VOLCANO_GIANT };
  // v2.19 만년 빙원 보스(안티 설계): 세 단계, 2단계에 호위·만년빙 공명주·물약 수레. 장판 없음, 예고는 청록·청백·남보라.
  const ICE_COLOSSUS = {
    name:'청빙 거신', kind:'glacierColossus', level:33, gate:WIDE_LANDS.ice.chief.gate, arena:WIDE_LANDS.ice.chief.arena, allowParry:true,
    hp:17200, atk:78, def:11, armor:{reserve:260,perSecond:100,pass:.2}, scale:2.3, first:2.2, interval:4.0,
    basicPower:80, basicDelay:.85, basicWarn:.6, reach:1.7, cap:.12, addScale:.9,
    phases:[
      {patterns:[
        wastePattern('서리 기둥 휘두르기','sweep',{warn:.8,radius:3.5,power:92,parryable:true}),
        wastePattern('빙하 충격파','ring',{warn:1,inner:2.5,radius:5,power:88}),
        wastePattern('빙판 돌진','charge',{warn:.7,length:5.5,speed:13,width:1,power:96})]},
      {summon:0, prop:{kind:'flag',name:'만년빙 공명주',hp:210,life:18,atkBonus:9}, supplyCart:{offset:[3,2.4],hp:190,red:20,orange:2}, patterns:[
        wastePattern('여섯 갈래 냉기','lines',{angles:[0,60,120,180,240,300],width:.6,warn:.9,power:90}),
        wastePattern('얼음 내려찍기 연타','flurry',{warn:.6,radius:3,beats:[0,.25,.5,.75],power:140}),
        wastePattern('넓은 서리 휘두르기','sweep',{warn:.7,radius:4,power:96,parryable:true})]},
      {patterns:[
        wastePattern('빙하 왕복 돌진','return',{warn:.6,turnWarn:.3,length:6,speed:14.5,width:1.1,power:96}),
        wastePattern('얼음 폭발','ring',{warn:.9,inner:0,radius:3,power:88}),
        wastePattern('바깥 얼음 폭발','ring',{warn:.5,inner:3,radius:5.5,power:92}),
        wastePattern('팔방 냉기','lines',{angles:[0,45,90,135,180,225,270,315],width:.6,warn:.8,power:92}),
        wastePattern('거신의 대연타','flurry',{warn:.8,radius:3.5,beats:[0,.4,.8,1.15,1.5],power:155})]}],
    adds:[['permafrostShield','permafrostShield','frostArcher','frostArcher','frostRider']], clearAddsOnPhase3:true,
    reward:{gold:450,xp:2800,scrolls:3,iceCrystal:5,repeatIce:2}, repeat:.5
  };
  WORLD_REGIONS.ice.boss = { name: ICE_COLOSSUS.name, def: ICE_COLOSSUS };
  // v2.20 깊은 밀림 보스: 세 단계, 2단계에 호위·포자 둥지·물약 수레. 예고는 연두·연보라(빨강 없음).
  const JUNGLE_TREANT = {
    name:'고목 수호자', kind:'ancientTreant', level:37, gate:WIDE_LANDS.jungle.chief.gate, arena:WIDE_LANDS.jungle.chief.arena, allowParry:true,
    hp:19400, atk:84, def:12, armor:{reserve:280,perSecond:108,pass:.2}, scale:2.4, first:2.2, interval:4.0,
    basicPower:84, basicDelay:.85, basicWarn:.6, reach:1.8, cap:.12, addScale:.9,
    telegraphPalette: { line: '#b48cff', fill: '#9be37a44', ring: '#9be37a' },
    phases:[
      {patterns:[
        wastePattern('가지 휩쓸기','sweep',{warn:.8,radius:3.6,power:96,parryable:true}),
        wastePattern('뿌리 솟구침','ring',{warn:1,inner:2.5,radius:5,power:92}),
        wastePattern('덩굴 채찍 세 갈래','lines',{angles:[-30,0,30],aimed:true,width:.6,warn:.85,power:94})]},
      {summon:0, prop:{kind:'flag',name:'포자 둥지',hp:230,life:18,atkBonus:9}, supplyCart:{offset:[3,2.4],hp:200,red:20,orange:2}, patterns:[
        wastePattern('여섯 갈래 덩굴','lines',{angles:[0,60,120,180,240,300],width:.6,warn:.9,power:94}),
        wastePattern('나무망치 연타','flurry',{warn:.6,radius:3,beats:[0,.25,.5,.75],power:146}),
        wastePattern('고목 돌진','charge',{warn:.7,length:5.5,speed:12.5,width:1.1,power:100})]},
      {patterns:[
        wastePattern('뿌리 왕복 돌진','return',{warn:.6,turnWarn:.3,length:6,speed:14,width:1.1,power:100}),
        wastePattern('포자 폭발','ring',{warn:.9,inner:0,radius:3,power:92}),
        wastePattern('바깥 뿌리 솟구침','ring',{warn:.5,inner:3,radius:5.5,power:96}),
        wastePattern('팔방 덩굴','lines',{angles:[0,45,90,135,180,225,270,315],width:.6,warn:.8,power:96}),
        wastePattern('고목의 대연타','flurry',{warn:.8,radius:3.5,beats:[0,.4,.8,1.15,1.5],power:160})]}],
    adds:[['barkShield','barkShield','blowgunner','blowgunner','jungleStalker']], clearAddsOnPhase3:true,
    reward:{gold:500,xp:3200,scrolls:3,venomSap:5,repeatSap:2}, repeat:.5
  };
  WORLD_REGIONS.jungle.boss = { name: JUNGLE_TREANT.name, def: JUNGLE_TREANT };
  // v2.35d 백염 거대 집게왕(Lv43, 설계: 비취 거품 도넛 + 양집게 3연타 + 패링 가능 내려찍기). 고목 수호자의 ×1.2 안팎, 처음 값
  const SALT_BOSS = {
    name:'백염 거대 집게왕', kind:'saltKingCrab', level:43, gate:WIDE_LANDS.saltflat.chief.gate, arena:WIDE_LANDS.saltflat.chief.arena, allowParry:true,
    hp:23500, party4Hp:29000, atk:98, def:14, armor:{reserve:320,perSecond:120,pass:.2}, scale:2.4, first:2.2, interval:3.9,
    basicPower:98, basicDelay:.85, basicWarn:.6, reach:1.9, cap:.12, addScale:.9,
    telegraphPalette: { line: '#73edce', fill: '#73edce44', ring: '#ffd166' },
    phases:[
      {patterns:[
        wastePattern('집게 내려찍기','sweep',{warn:.8,radius:3.6,power:112,parryable:true}),
        wastePattern('비취 거품 도넛','ring',{warn:1.1,inner:2.4,radius:5.2,power:106}),
        wastePattern('양집게 3연타','flurry',{warn:.65,radius:3,beats:[0,.3,.6],power:150})]},
      {summon:0, prop:{kind:'flag',name:'소금 결정탑',hp:270,life:18,atkBonus:10}, supplyCart:{offset:[3,2.4],hp:230,red:22,orange:2}, patterns:[
        wastePattern('소금 파편 여섯 갈래','lines',{angles:[0,60,120,180,240,300],width:.6,warn:.9,power:108}),
        wastePattern('갯벌 돌진','charge',{warn:.7,length:6,speed:13,width:1.1,power:114}),
        wastePattern('집게 내려찍기','sweep',{warn:.75,radius:3.6,power:114,parryable:true})]},
      {patterns:[
        wastePattern('갯벌 왕복 돌진','return',{warn:.6,turnWarn:.3,length:6.5,speed:14,width:1.1,power:114}),
        wastePattern('바깥 거품 도넛','ring',{warn:.55,inner:3,radius:5.8,power:110}),
        wastePattern('소금 팔방 파편','lines',{angles:[0,45,90,135,180,225,270,315],width:.6,warn:.8,power:110}),
        wastePattern('집게왕의 대연타','flurry',{warn:.8,radius:3.5,beats:[0,.35,.7,1.05,1.4],power:170})]}],
    adds:[['brineCrab','brineCrab','saltHarpooner','saltHarpooner','brineHound']], clearAddsOnPhase3:true,
    reward:{gold:600,xp:4200,scrolls:3,saltBloom:5,repeatSalt:2}, repeat:.5
  };
  WORLD_REGIONS.saltflat.boss = { name: SALT_BOSS.name, def: SALT_BOSS };
  // v2.35f 별빛 거석원 들판 보스(Lv48): 십자·엇십자·팔방 광선 + 중력 고리, 군기 황동 천구의 핵. 처음 값
  const MONOLITH_BOSS = {
    name:'천문대장 성좌거신', kind:'starColossus', level:48, gate:WIDE_LANDS.monolith.chief.gate, arena:WIDE_LANDS.monolith.chief.arena, allowParry:true,
    hp:29500, party4Hp:35500, atk:113, def:16, armor:{reserve:370,perSecond:138,pass:.2}, scale:2.45, first:2.2, interval:3.85,
    basicPower:113, basicDelay:.85, basicWarn:.6, reach:1.95, cap:.12, addScale:.9,
    telegraphPalette: { line: '#c77dff', fill: '#c77dff44', ring: '#73edce' },
    phases:[
      {patterns:[
        wastePattern('거석 내려찍기','sweep',{warn:.8,radius:3.6,power:128,parryable:true}),
        wastePattern('성좌 십자 광선','lines',{angles:[0,90,180,270],width:.65,warn:.95,power:124}),
        wastePattern('중력 도넛 고리','ring',{warn:1.05,inner:2.4,radius:5.4,power:122})]},
      {summon:0, prop:{kind:'flag',name:'황동 천구의 핵',hp:310,life:18,atkBonus:11}, supplyCart:{offset:[3,2.4],hp:260,red:24,orange:2}, patterns:[
        wastePattern('성좌 엇십자 광선','lines',{angles:[45,135,225,315],width:.65,warn:.9,power:126}),
        wastePattern('운석 파쇄 돌진','charge',{warn:.75,length:6.2,speed:13.5,width:1.1,power:130}),
        wastePattern('천구의 4연타','flurry',{warn:.65,radius:3.1,beats:[0,.28,.56,.84],power:174})]},
      {patterns:[
        wastePattern('성좌 팔방 광선','lines',{angles:[0,45,90,135,180,225,270,315],width:.6,warn:.85,power:128}),
        wastePattern('안쪽 중력 붕괴','ring',{warn:.85,inner:0,radius:3.0,power:124}),
        wastePattern('바깥 중력 고리','ring',{warn:.55,inner:3.0,radius:5.8,power:128}),
        wastePattern('성좌거신의 대연타','flurry',{warn:.8,radius:3.6,beats:[0,.35,.7,1.05,1.4],power:196}),
        wastePattern('최후의 거석 내려찍기','sweep',{warn:.75,radius:3.8,power:134,parryable:true})]}],
    adds:[['bronzeSentinel','bronzeSentinel','prismCaster','prismCaster','lodestoneOrb']], clearAddsOnPhase3:true,
    reward:{gold:720,xp:5200,scrolls:3,starIron:5,repeatStar:2}, repeat:.5
  };
  WORLD_REGIONS.monolith.boss = { name: MONOLITH_BOSS.name, def: MONOLITH_BOSS };
  // v2.35g 구름마루 들판 보스(Lv54): 벼락선·질풍 왕복 돌진·폭풍 고리, 군기 폭풍 풍차 기둥. 처음 값
  const SKYRIDGE_BOSS = {
    name:'구름마루 폭풍군주', kind:'skyridgeLord', level:54, gate:WIDE_LANDS.skyridge.chief.gate, arena:WIDE_LANDS.skyridge.chief.arena, allowParry:true,
    hp:36000, party4Hp:40000, atk:130, def:18, armor:{reserve:430,perSecond:160,pass:.2}, scale:2.5, first:2.1, interval:3.75,
    basicPower:130, basicDelay:.82, basicWarn:.58, reach:2.0, cap:.12, addScale:.9,
    telegraphPalette: { line: '#8be9fd', fill: '#8be9fd44', ring: '#ffd166' },
    phases:[
      {patterns:[
        wastePattern('창공 내려베기','sweep',{warn:.8,radius:3.7,power:146,parryable:true}),
        wastePattern('벼락 세 갈래','lines',{angles:[-28,0,28],aimed:true,width:.65,warn:.85,power:142}),
        wastePattern('상승기류 도넛','ring',{warn:1.0,inner:2.3,radius:5.5,power:140})]},
      {summon:0, prop:{kind:'flag',name:'폭풍 풍차 기둥',hp:360,life:18,atkBonus:13}, supplyCart:{offset:[3,2.4],hp:300,red:26,orange:3}, patterns:[
        wastePattern('왕복 질풍 돌진','return',{warn:.7,turnWarn:.35,length:7.0,speed:15,width:1.1,power:148}),
        wastePattern('여섯 갈래 벼락선','lines',{angles:[0,60,120,180,240,300],width:.6,warn:.9,power:144}),
        wastePattern('칼바람 회전 4연타','flurry',{warn:.65,radius:3.2,beats:[0,.26,.52,.78],power:198})]},
      {patterns:[
        wastePattern('창공 왕복 유린','return',{warn:.6,turnWarn:.3,length:7.5,speed:15.5,width:1.15,power:152}),
        wastePattern('팔방 벼락선','lines',{angles:[0,45,90,135,180,225,270,315],width:.65,warn:.8,power:148}),
        wastePattern('바깥 폭풍 고리','ring',{warn:.55,inner:2.8,radius:6.0,power:146}),
        wastePattern('폭풍군주의 대연타','flurry',{warn:.8,radius:3.6,beats:[0,.32,.64,.96,1.28],power:224}),
        wastePattern('심판의 창공 베기','sweep',{warn:.75,radius:3.9,power:154,parryable:true})]}],
    adds:[['bastionWard','galeRider','galeRider','stormJavelineer','stormJavelineer']], clearAddsOnPhase3:true,
    reward:{gold:860,xp:6400,scrolls:4,skyPlume:5,repeatPlume:2}, repeat:.5
  };
  WORLD_REGIONS.skyridge.boss = { name: SKYRIDGE_BOSS.name, def: SKYRIDGE_BOSS };
  // v2.41q 철벽령 수문장 강철 파성장(Lv58, 28부 5절): 쌍철퇴 파성격(받아치기)·청록 지맥 균열·용광로 도넛 → 2단계 친위 증원·용광로 기둥·보급 수레 → 3단계 안팎 이중 폭발. 구름마루 ×1.12 안팎, 처음 값
  const IRON_RIDGE_BOSS = {
    name:'강철 파성장', kind:'ironBreaker', level:58, gate:WIDE_LANDS.iron_ridge.chief.gate, arena:WIDE_LANDS.iron_ridge.chief.arena, allowParry:true,
    hp:36000, atk:140, def:20, armor:{reserve:480,perSecond:175,pass:.2}, scale:2.5, first:2.1, interval:3.7,
    basicPower:140, basicDelay:.82, basicWarn:.58, reach:2.0, cap:.12, addScale:.9,
    telegraphPalette: { line: '#48e5e0', fill: '#8c52ff44', ring: '#cdd6f4' },
    phases:[
      {patterns:[
        wastePattern('쌍철퇴 파성격','sweep',{warn:.85,radius:3.8,power:156,parryable:true}),
        wastePattern('청록 지맥 균열','lines',{angles:[-24,0,24],aimed:true,width:.65,warn:.8,power:150}),
        wastePattern('용광로 외곽 폭발','ring',{warn:.95,inner:2.3,radius:5.8,power:150})]},
      {summon:0, prop:{kind:'flag',name:'흑철 용광로 기둥',hp:400,life:18,atkBonus:14}, supplyCart:{offset:[3,2.4],hp:320,red:30,orange:4}, patterns:[
        wastePattern('왕복 파성 돌진','return',{warn:.72,turnWarn:.35,length:7.2,speed:15,width:1.2,power:158}),
        wastePattern('쌍철퇴 4연타','flurry',{warn:.55,radius:2.8,beats:[0,.26,.52,.78],power:212}),
        wastePattern('용광로 외곽 폭발','ring',{warn:.9,inner:2.3,radius:5.8,power:152})]},
      {patterns:[
        wastePattern('용광로 심장 폭발','ring',{warn:.8,inner:0,radius:3.1,power:156}),
        wastePattern('바깥 용광로 고리','ring',{warn:.75,inner:3.1,radius:6.2,power:156}),
        wastePattern('심판의 파성격','sweep',{warn:.72,radius:4.3,power:166,parryable:true}),
        wastePattern('흑철 왕복 유린','return',{warn:.6,turnWarn:.3,length:7.5,speed:15.5,width:1.2,power:162}),
        wastePattern('파성장의 대연타','flurry',{warn:.8,radius:3.4,beats:[0,.32,.64,.96,1.28],power:238})]}],
    adds:[['obsidianGuard','obsidianGuard','abyssMage','abyssMage','lodestoneOrb']], clearAddsOnPhase3:true,
    reward:{gold:960,xp:7200,scrolls:4,obsidianShard:5,repeatShard:2}, repeat:.5
  };
  WORLD_REGIONS.iron_ridge.boss = { name: IRON_RIDGE_BOSS.name, def: IRON_RIDGE_BOSS };
  // v2.41u 해골 해협 수문장 백골 대공(Lv59, 28부 9절 8번): 청백 원혼 고리·백골 창 부채꼴·해골 친위 소환. 철벽령 ×1.06 안팎, 처음 값
  const SKULL_STRAIT_BOSS = {
    name:'백골 대공', kind:'boneArchduke', level:59, gate:WIDE_LANDS.skull_strait.chief.gate, arena:WIDE_LANDS.skull_strait.chief.arena, allowParry:true,
    hp:38000, atk:146, def:20, armor:{reserve:480,perSecond:175,pass:.2}, scale:2.4, first:2.1, interval:3.6,
    basicPower:146, basicDelay:.82, basicWarn:.58, reach:2.0, cap:.12, addScale:.9,
    telegraphPalette: { line: '#9fd8ff', fill: '#cfe8ff44', ring: '#e6f4ff' },
    phases:[
      {patterns:[
        wastePattern('백골 창 부채꼴','lines',{angles:[-30,-10,10,30],aimed:true,width:.6,warn:.8,power:152}),
        wastePattern('청백 원혼 고리','ring',{warn:.95,inner:2.2,radius:5.6,power:150}),
        wastePattern('대공의 횡베기','sweep',{warn:.85,radius:3.6,power:156,parryable:true})]},
      {summon:0, prop:{kind:'flag',name:'백골 군기',hp:400,life:18,atkBonus:14}, supplyCart:{offset:[3,2.4],hp:320,red:30,orange:4}, patterns:[
        wastePattern('백골 창 부채꼴','lines',{angles:[-36,-18,0,18,36],aimed:true,width:.6,warn:.75,power:156}),
        wastePattern('원혼 돌진','return',{warn:.72,turnWarn:.35,length:7,speed:15,width:1.2,power:158}),
        wastePattern('청백 원혼 고리','ring',{warn:.9,inner:2.2,radius:5.8,power:152})]},
      {patterns:[
        wastePattern('원혼 심장 폭발','ring',{warn:.8,inner:0,radius:3.1,power:158}),
        wastePattern('바깥 원혼 고리','ring',{warn:.75,inner:3.1,radius:6.2,power:158}),
        wastePattern('대공의 4연 베기','flurry',{warn:.6,radius:2.9,beats:[0,.28,.56,.84],power:220}),
        wastePattern('심판의 횡베기','sweep',{warn:.72,radius:4.2,power:168,parryable:true})]}],
    adds:[['strandSkeleton','strandSkeleton','strandArcher','strandArcher','chainEnforcer']], clearAddsOnPhase3:true,
    reward:{gold:1010,xp:7600,scrolls:4,obsidianShard:5,repeatShard:2}, repeat:.5   // 새 재료는 아직(28부 결정 ③) — 흑요석 파편
  };
  WORLD_REGIONS.skull_strait.boss = { name: SKULL_STRAIT_BOSS.name, def: SKULL_STRAIT_BOSS };
  // v2.41v 검은 파도 수문장 해일 종지기(Lv60, 28부 9절 8번: 종지기 거대 각성체): 파도 충격파·저주 종 연쇄 고리·심연 마탄. 처음 값
  const BLACK_TIDE_BOSS = {
    name:'해일 종지기', kind:'hexBellringer', level:60, gate:WIDE_LANDS.black_tide.chief.gate, arena:WIDE_LANDS.black_tide.chief.arena, allowParry:true,
    hp:40000, atk:150, def:20, armor:{reserve:500,perSecond:180,pass:.2}, scale:2.7, first:2.1, interval:3.5,
    basicPower:150, basicDelay:.82, basicWarn:.58, reach:2.1, cap:.12, addScale:.9,
    telegraphPalette: { line: '#b4ff6a', fill: '#8c52ff44', ring: '#e6f4ff' },
    phases:[
      {patterns:[
        wastePattern('파도 충격파','ring',{warn:.95,inner:2.0,radius:5.8,power:154}),
        wastePattern('심연 마탄 부채','lines',{angles:[-28,-9,9,28],aimed:true,width:.6,warn:.8,power:156}),
        wastePattern('종메 휘두르기','sweep',{warn:.85,radius:3.8,power:160,parryable:true})]},
      {summon:0, prop:{kind:'flag',name:'저주 종탑',hp:420,life:18,atkBonus:15}, supplyCart:{offset:[3,2.4],hp:340,red:30,orange:4}, patterns:[
        wastePattern('저주 종 연쇄 고리','ring',{warn:.85,inner:1.4,radius:4.2,power:156}),
        wastePattern('해일 돌진','return',{warn:.72,turnWarn:.35,length:7.4,speed:15,width:1.3,power:162}),
        wastePattern('파도 충격파','ring',{warn:.9,inner:2.6,radius:6.2,power:156})]},
      {patterns:[
        wastePattern('종 심장 폭발','ring',{warn:.8,inner:0,radius:3.2,power:160}),
        wastePattern('바깥 해일 고리','ring',{warn:.75,inner:3.2,radius:6.4,power:160}),
        wastePattern('종메 5연타','flurry',{warn:.75,radius:3.2,beats:[0,.3,.6,.9,1.2],power:236}),
        wastePattern('심판의 종메','sweep',{warn:.72,radius:4.4,power:170,parryable:true})]}],
    adds:[['blightBeast','blightBeast','obsidianGuard','abyssMage','abyssMage']], clearAddsOnPhase3:true,
    reward:{gold:1060,xp:8000,scrolls:4,obsidianShard:5,repeatShard:2}, repeat:.5   // 새 재료는 아직(28부 결정 ③)
  };
  WORLD_REGIONS.black_tide.boss = { name: BLACK_TIDE_BOSS.name, def: BLACK_TIDE_BOSS };
  // v2.16 석회 낙석 기둥: 세 번 치면 무너져 둘레 몬스터에게만 큰 피해와 경직. 주인공은 다치지 않는다.
  // v2.17 새 땅 재료(보스 첫 처치 5, 다시 잡으면 2)와 대장간 각인(장비 칸마다 하나, 다른 각인을 새기면 갈아끼움).
  const LAND_MATS = {
    sealCore: { name: '봉인핵' },
    stormGlass: { name: '폭풍유리', repeat: 'repeatGlass' },
    faultTopaz: { name: '단층 황옥', repeat: 'repeatTopaz' },
    whiteSulfur: { name: '백열 유황', repeat: 'repeatSulfur' },
    iceCrystal: { name: '청빙 결정', repeat: 'repeatIce' },
    venomSap: { name: '독포자 수액', repeat: 'repeatSap' },   // v2.20 깊은 밀림
    saltBloom: { name: '결정 소금꽃', repeat: 'repeatSalt' },   // v2.35d 백염 소금벌
    starIron: { name: '별빛 운석철', repeat: 'repeatStar' },   // v2.35f 별빛 거석원
    skyPlume: { name: '창공 깃털석', repeat: 'repeatPlume' },   // v2.35g 구름마루
    obsidianShard: { name: '흑요석 파편', repeat: 'repeatShard' },
    siegeWedge: { name: '흑철 공성 쐐기', repeat: 'repeatWedge' },
    royalCrest: { name: '친위 휘장', repeat: 'repeatCrest' },
    abyssCore: { name: '심연 핵', repeat: 'repeatCore' },   // v2.47a 35부 결정 ②: 칠흑의 마왕 재료(무게 0)   // v2.46a 33부 결정 ③: 내성 친위 기사단장 재료(무게 0)
    legionSeal: { name: '심연 군단 인장', repeat: 'repeatSeal' },   // v2.44a 31부 7-1: 네 날개 군단장 공통 재료   // v2.42a 외성 문지기 군단장 재료(29부 결정 ③)   // v2.41q 재의 철벽령(28부 결정 ③: 1단계 새 재료는 이것 하나)
  };
  const ENGRAVINGS = {
    sandwind: { name: '모래바람 각인', res: 'stormGlass',
      weapon: { count: 5, gold: 350, bonus: { speed: 10, range: 15 }, text: '공격 속도 +10% · 베기 범위 +15%' },
      armor: { count: 5, gold: 300, bonus: { move: 10 }, text: '이동 속도 +10%' } },
    quake: { name: '지진파 각인', res: 'faultTopaz',
      weapon: { count: 9, gold: 800, every: 6, radius: 3.5, mult: 1.4, pillarHits: 2, text: '여섯 번째 공격마다 둘레 충격파(공격력 140%) · 낙석 기둥 두 번에 무너짐' },
      armor: { count: 9, gold: 700, bonus: { cut: 8 }, every: 8, radius: 3, stagger: 1, push: 1, text: '받는 피해 -8% · 여덟 번 맞을 때마다 둘레 3칸 몹 1초 경직' } },
    // v2.19 한기 각인(빙원): 몹을 느리게 할 뿐, 주인공은 느려지지 않는다. 몹 공속 늦추기는 아직 장치가 없어 이동만.
    chill: { name: '한기 각인', res: 'iceCrystal',
      weapon: { count: 4, gold: 1150, extra: 16, slow: 2, slowMul: .85, text: '때릴 때마다 냉기 피해 +16% · 2초 몹 이동 -15%' },
      armor: { count: 4, gold: 1000, bonus: { cut: 8 }, counter: { radius: 3, mult: .3, cd: 1.5, slow: 2, slowMul: .85 }, text: '받는 피해 -8% · 맞으면 둘레 3칸 냉기 반격(공격력 30%) · 1.5초마다' } },
    // v2.20 독포자 각인: 숫자만 올리는 각인(새 효과 없음).
    venom: { name: '독포자 각인', res: 'venomSap',
      weapon: { count: 4, gold: 1300, bonus: { atk: 4, speed: 4 }, text: '공격 +4 · 공속 +4%' },
      armor: { count: 4, gold: 1150, bonus: { def: 3, cut: 6 }, text: '방어 +3 · 받는 피해 -6%' } },
  };
  // v2.17 가벼운 유리 약병(연금 작업대·한 번): 빨간 물약 15병만큼 더 든다.
  const GLASS_VIAL = { res: 'stormGlass', count: 6, gold: 450, weight: 1.5, text: '빨간 물약 15병 더 들기' };
  // v2.17 백열 열기 분출구(안티 조정 수치): 밟으면 둘레 4칸 몹을 2.5칸 밀치고 0.6초 경직, 6초 이동·공속 +20%.
  // v2.18 백열 유황(화산 보스): 4단계 단조와 과열 증류기(안티 `설계/설계_화산보스_유황_안티.md`).
  const SULFUR_FORGE = { res: 'whiteSulfur', count: 14, gold: { weapon: 1500, armor: 1250 }, atk: 3, def: 2 };
  // v2.19 청빙 결정 쓰임새(안티 재료 사다리 확정안). 5단계 극한 단조는 백열 유황 단조 다음.
  // v2.19 백열 연마 주문서: 불씨 화산지대 보스를 다시 잡으면 30%로 떨어지고 바로 읽힌다(3분 공+3·이동+10%, 다시 얻으면 시간만 새로).
  //   따로 쓰는 단추를 두지 않는 것은 시원시원 원칙(주문서 보관·사용 단계를 늘리지 않는다).
  // v2.19 정예 접두사: 넓은 바깥 땅 무리의 우두머리(정예) 중 일부가 접두사를 달고 나온다. 둥지 자리로 정해져 매번 같다(여럿이 해도 같음).
  //   접두사 정예는 골드·경험치 ×3, 쓰러뜨리면 주문서 1장. 색은 빨강·진주황을 쓰지 않는다.
  const ELITE_AFFIX = {
    chance: .3,
    reward: { gold: 3, xp: 3, scrolls: 1 },
    list: {
      frenzy: { name: '광폭한', color: '#ffd166', speed: 1.35, dmg: 1.25 },
      hard:   { name: '단단한', color: '#c9d6e2', hp: 1.9, speed: .9 },
      storm:  { name: '번개 두른', color: '#9fd8ff', hp: 1.2, pulse: { every: 4.5, wind: .9, radius: 2.6, dmg: .08 } },
      split:  { name: '갈라지는', color: '#b9f0a8', hp: 1.1, split: { count: 3, hpMult: .35 } },
      rally:  { name: '호령하는', color: '#e6c4ff', hp: 1.3, aura: { radius: 5, speed: 1.2 } },
    },
  };
  const HQ_GUARD = {
    cooldown: 300,          // 호위대 전멸 뒤 그 본거지에 다시 호위대가 나오기까지(초, W.tiers.hq.respawn과 같음)
    claimRadius: 18,        // 교전·기여 인정 반경(칸, AUTO_HUNT.holdRadius 14보다 조금 넓게)
    contributorMaxR: 28,    // 직접 때린 기여자가 물약 마시러 살짝 물러났을 때까지 인정하는 최대 반경(칸)
    spawnRadius: 5.5,       // 본거지 중심에서 호위대 3개 조가 포위하듯 나타나는 반경(칸)
    leaderHpMul: 1.35,      // 호위대장 추가 체력 배율 (정예 기본 × 접두사 배율 위에 곱함)
    subCount: 2,            // 부관 정예 수 (대장 1 + 부관 2 + 일반 호위병 12 = 총 15마리 물량 난전)
    troopCount: 12,         // 일반 호위병 수
    redBonus: 8,            // 호위대 전멸 시 자격자 물약 보급(병)
    scrolls: 1,             // 호위대 전멸 시 확정 주문서(장)
    noMatScrollBonus: 1,    // 보스 재료 없는 땅(대초원·고원) 추가 주문서(장)
    polishChance: .15,      // 화산 호위대 전멸 시 백열 연마 주문서 즉시 발동 확률(보스 30%의 절반)
    // 빨강·진한 주황 금지 팔레트
    palette: { ring: '#73edce', accent: '#ffd166', sub: '#e6c4ff', mapActive: '#73edce', mapCool: '#5f7370' },
    matByRegion: {
      desert:  { key: 'stormGlass',  name: '폭풍유리' },
      waste:   { key: 'blackIron',   name: '그을린 흑철' },
      canyon:  { key: 'faultTopaz',  name: '단층 황옥' },
      taiga:   { key: 'frostResin',  name: '서리 송진 결정' },
      swamp:   { key: 'mireAmber',   name: '연꽃 호박' },
      volcano: { key: 'whiteSulfur', name: '백열 유황' },
      ice:     { key: 'iceCrystal',  name: '청빙 결정' },
      jungle:  { key: 'venomSap',    name: '독포자 수액' },
      saltflat:{ key: 'saltBloom',   name: '결정 소금꽃' },
      monolith:{ key: 'starIron',    name: '별빛 운석철' },
      skyridge:{ key: 'skyPlume',    name: '창공 깃털석' },
      iron_ridge:{ key: 'obsidianShard', name: '흑요석 파편' },
      skull_strait:{ key: 'obsidianShard', name: '흑요석 파편' },   // v2.41u 새 재료 전까지
      black_tide:{ key: 'obsidianShard', name: '흑요석 파편' },
    },
    // 땅별 호위대 몹 종류 (모두 data.js에 이미 등록된 들판 종만 사용 — 보스 전용 종 제외)
    roster: {
      steppe:  { leader: 'bison',            subs: ['raider', 'raider'],                 troops: [['raider', 4], ['raiderSpear', 4], ['hound', 4]] },
      desert:  { leader: 'mummy',            subs: ['desertScorpion', 'sandBandit'],     troops: [['sandBandit', 6], ['duneJackal', 4], ['desertScorpion', 2]] },
      plateau: { leader: 'stoneSpirit',      subs: ['ashBoar', 'ashBoar'],               troops: [['shellToad', 6], ['ashSlinger', 6]] },
      waste:   { leader: 'ironShielder',     subs: ['chainRider', 'chainRider'],         troops: [['ironOrc', 6], ['powderRunner', 3], ['chainRider', 3]] },
      canyon:  { leader: 'faultGiant',       subs: ['canyonRider', 'canyonRider'],       troops: [['canyonBoar', 6], ['cliffQuill', 4], ['canyonRider', 2]] },
      taiga:   { leader: 'frostTroll',       subs: ['frostBear', 'iceStag'],             troops: [['snowWolf', 8], ['iceStag', 4]] },
      swamp:   { leader: 'shellGuard',       subs: ['carapaceCrab', 'carapaceCrab'],     troops: [['giantMireSlime', 6], ['marshJavelineer', 6]] },
      volcano: { leader: 'obsidianShield',   subs: ['cinderCaster', 'cinderCaster'],     troops: [['emberGhoul', 7], ['sulfurBomber', 3], ['cinderCaster', 2]] },
      ice:     { leader: 'permafrostShield', subs: ['frostRider', 'frostRider'],         troops: [['iceSlime', 6], ['frostArcher', 4], ['frostRider', 2]] },
      jungle:  { leader: 'thornBrute',       subs: ['barkShield', 'jungleStalker'],      troops: [['jungleStalker', 5], ['vineSlime', 4], ['blowgunner', 3]] },
      saltflat:{ leader: 'wreckBrute',       subs: ['brineCrab', 'crystalCaller'],       troops: [['brineHound', 5], ['saltHarpooner', 4], ['brineCrab', 3]] },
      monolith:{ leader: 'monolithGolem',    subs: ['bronzeSentinel', 'lodestoneOrb'],   troops: [['ruinPanther', 5], ['prismCaster', 4], ['bronzeSentinel', 3]] },
      skyridge:{ leader: 'tempestRoc',       subs: ['bastionWard', 'galeRider'],         troops: [['cragIbex', 5], ['stormJavelineer', 4], ['galeRider', 3]] },
      iron_ridge:{ leader: 'obsidianGuard',  subs: ['hexBellringer', 'chainEnforcer'],  troops: [['obsidianGuard', 5], ['abyssMage', 4], ['chainEnforcer', 3]] },   // v2.41q 28부 M32
      skull_strait:{ leader: 'boneArchduke', subs: ['chainEnforcer', 'abyssMage'],     troops: [['strandSkeleton', 5], ['strandArcher', 4], ['chainEnforcer', 3]] },   // v2.41u
      black_tide:{ leader: 'hexBellringer',  subs: ['obsidianGuard', 'blightBeast'],    troops: [['blightBeast', 5], ['abyssMage', 4], ['obsidianGuard', 3]] },   // v2.41v
    },
  };
  const WHITE_POLISH = { name:'백열 연마 주문서', chance:.3, dur:180, buff:{atk:3, move:10} };
  // v2.20 독포자 꽃(밀림): 두 번 치면 터져 3.5칸 독구름 6초(1초마다 둘레 몹 70 피해), 깬 사람은 최대 체력 12% 회복.
  const JUNGLE_BLOOM = { name: '독포자 꽃', hits: 2, radius: 3.5, damage: 70, ticks: 6, heal: 12, respawn: 20 };
  // v2.20 밀림 수액 단조(청빙 단조 다음): 무기 공격 +5·공속 +5, 갑옷 방어 +4·최대 체력 +8%.
  const JUNGLE_FORGE = { res: 'venomSap', count: 7, gold: { weapon: 2300, armor: 1900 }, atk: 5, speed: 5, def: 4, hpPct: 8 };
  const ICE_FORGE = { res: 'iceCrystal', count: 7, gold: { weapon: 1900, armor: 1550 }, atk: 5, speed: 5, def: 4, hpPct: 10 };
  const COOLING_STILL = { res: 'iceCrystal', count: 5, extra: { frostResin: 3 }, gold: 2200, heal: 15, cut: 8, dur: 3, cooldown: 10,
    text: '빨간 물약 회복 +15% · 물약 마시면 3초 받는 피해 -8% (10초마다)' };
  const OVERHEAT_STILL = { res: 'whiteSulfur', count: 10, gold: 1400, damage: 85, radius: 3.5, atk: 4, dur: 6, cooldown: 14,
    text: '물약 마시면 둘레 3.5칸 열풍(85) · 6초 공격 +4 · 14초마다' };
  const HEAT_VENT = { radius: 4, push: 2.5, stagger: .6, buff: { move: 20, speed: 20 }, dur: 6, cooldown: 25, step: 1.1 };
  // v2.19 빙원 쇄빙 수정(안티 설계): 두 번 치면 깨져 둘레 4.5칸 240 피해, 4초 '살얼음 금'. 금 간 몹이 죽으면 2.5칸 120 피해로 이어 터진다. 깬 사람 5초 이동 +20%.
  const ICE_CRYSTAL = { name: '쇄빙 수정', hits: 2, radius: 4.5, damage: 240, mark: 4, chainRadius: 2.5, chainDamage: 120, buff: { move: 20 }, dur: 5, respawn: 20 };
  const CANYON_PILLAR = { name: '석회 낙석 기둥', hits: 3, radius: 6, damage: 120, share: .35, stagger: 1.6, respawn: 90 };

  const RACES = {
    human: {id:'human', name:'인간', description:'붉은 물약을 챙겨 길을 나서는 모험가.',
      active:true, mark:{shape:'drop',color:'#dc616b'}, skin:null, meet:{region:'basin',condition:'시작'}, unlock:{region:'basin',condition:'시작'},
      strength:{name:'넉넉한 주머니',pocket:18,weight:4,get text(){return '동행 주머니 '+this.pocket+'병 · 주인공 무게 한도 +'+this.weight+'.';}},
      weakness:{name:'없음',text:'추가로 받는 피해가 없다.'},
      skill:{name:'약기운',bottles:5,hits:1,bonus:.08,get text(){return '싸움 중 회복한 '+this.bottles+'병째마다 다음 평타 한 번 +'+Math.round(100*this.bonus)+'%.';}}},
    dwarf:{id:'dwarf',name:'난쟁이',description:'돌산에서 두 발을 단단히 딛고 싸우는 장인.',active:true,
      mark:{shape:'anvil',color:'#9DB4C8'},skin:null,meet:{region:'plateau',flag:'campFound'},
      unlock:{region:'plateau',flag:'bossFirst',condition:'잿빛 엄니왕 첫 처치'},visitorChance:.15,unlockedChance:.25,
      strength:{name:'모루 버팀',delay:1.2,bonus:.07,text:'1.2초 제자리에서 평타 피해 +7%, 졸개 밀침 절반.'},
      weakness:{name:'무거운 발걸음',delay:.4,extra:.22,wounded:.04,text:'이동 중과 멈춘 뒤 0.4초 동안 받는 피해 +22%. 체력 절반 이하면 +4%.'},
      skill:{name:'바위 울림',bottles:4,radius:1.8,share:.28,cooldown:3.5,text:'교전 중 네 번째 회복병마다 1.8칸 안에 평타의 28% 피해. 재발동 3.5초.'}},
    orc:{id:'orc',name:'오크',active:true,description:'얻어맞은 아픔을 무기에 실어 되갚는 황무지의 자유 투사.',
      mark:{shape:'fangs',color:'#78B856'},skin:null,meet:{region:'waste',flag:'campFound',dungeon:'mine'},
      unlock:{region:'waste',flag:'bossFirst',condition:'무쇠 황무지의 무쇠 대족장 처치'},visitorChance:.15,unlockedChance:.25,
      strength:{name:'맞불 투지',hits:4,bonus:.24,poiseMul:1.35,text:'적에게 네 번 맞을 때마다 다음 평타 피해 +24% · 자세력 타격 1.35배.'},
      weakness:{name:'거친 호흡',highThreshold:.65,extra:.18,wounded:.03,text:'체력 65% 초과일 때 받는 피해 +18%. 체력 65% 이하면 +3%.'},
      skill:{name:'전장의 포효',hpLimit:.60,radius:2.0,share:.35,cooldown:4.5,text:'체력 60% 이하에서 교전 중 회복병을 마시면 2.0칸 안에 평타의 35% 피해. 재발동 4.5초.'}},
    scalefolk:{id:'scalefolk',name:'비늘족',active:true,description:'붉은 약기운으로 피를 데우고 맹독을 터뜨리는 안개 늪의 사냥꾼.',
      mark:{shape:'scale',color:'#9E7BF0'},skin:null,meet:{region:'swamp',flag:'campFound',dungeon:'den',needBoss1:true},
      unlock:{region:'swamp',flag:'open',condition:'늑대 굴·무너진 감시탑 보스 및 늪의 왕 슬라임 처치'},visitorChance:.15,unlockedChance:.25,
      strength:{name:'독니 바르기',stacks:5,duration:3,dot:2,burstShare:.32,text:'평타마다 늪독 1중첩(초당 2). 5중첩에 평타의 32% 독 폭발.'},
      weakness:{name:'식어가는 피',step:.06,maxStacks:4,threshold:.50,wounded:.06,cleanse:2,text:'맞을 때마다 받는 피해 +6%(최대 +24%, 체력 절반 이하면 최대 +6%). 회복병마다 2칸 세척.'},
      skill:{name:'맹독 분출',hits:2,stacksPerHit:2,spreadRange:1.5,spreadStacks:2,cooldown:4,text:'교전 중 회복병을 마시면 다음 평타 2회에 독 2중첩 · 폭발 시 1.5칸 전이. 재발동 4초.'}},
    beastfolk: {id:'beastfolk', name:'수인', description:'같은 적을 물고 늘어지는 초원의 사냥꾼.',
      active:true, mark:{shape:'claw',color:'#edba58'}, skin:null, meet:{region:'steppe',flag:'campFound'},
      unlock:{region:'steppe',flag:'bossFirst',condition:'대초원의 족장 첫 처치'}, visitorChance:.15, unlockedChance:.25,
      strength:{name:'물고 늘어지기',step:.035,cap:.11,
        get text(){return '같은 적에게 연속 평타마다 +'+Number((this.step*100).toFixed(1))+'%, 최대 +'+Math.round(this.cap*100)+'%.';}},
      weakness:{name:'앞선 발',first:.26,threshold:.55,wounded:.03,
        get text(){return '적마다 첫 피해 +'+Math.round(this.first*100)+'%. 체력 '+Math.round(this.threshold*100)+'% 이하면 +'+Math.round(this.wounded*100)+'%.';}},
      skill:{name:'두 번 할퀴기',hits:2,share:.16,cooldown:4,
        get text(){return '교전 중 회복병을 마시면 다음 평타 '+this.hits+'회에 '+Math.round(this.share*100)+'% 덧타. 재발동 '+this.cooldown+'초.';}}},
    elf:{id:'elf',name:'요정',active:true,description:'공격 끝에 찬 바람 줄기를 실어 뒷줄까지 꿰뚫는 설림의 파수꾼.',
      mark:{shape:'feather',color:'#5AD2D6'},skin:null,meet:{region:'taiga',flag:'campFound',dungeon:'crypt',needPlateauCamp:true},
      unlock:{region:'taiga',flag:'open',condition:'잠든 지하 묘지·해골 첨탑 보스 처치 및 돌담 야영지 발견'},visitorChance:.15,unlockedChance:.25,
      strength:{name:'바람 가르기',range:2.2,width:.75,share:.18,text:'평타가 맞을 때마다 표적 뒤 직선 2.2칸 안 다른 적 하나에게 평타의 18% 바람 피해.'},
      weakness:{name:'가벼운 뼈대',closeRange:1.6,extra:.20,threshold:.50,wounded:.04,text:'1.6칸 안쪽 근접 적에게 맞으면 받는 피해 +20%. 체력 절반 이하면 +4%.'},
      skill:{name:'갈래 바람',hits:2,share:.14,seekRange:6.5,cooldown:4,text:'교전 중 회복병을 마시면 다음 평타 2회에 14% 유도 바람 화살 발사. 재발동 4초.'}},
  };

  const HUB_TYPES = {capital:'본성', homeland:'고향', camp:'야영지'};
  for (const [race,town] of Object.entries({human:'spring_hollow', dwarf:'anvil_ledge', beastfolk:'wind_tents',
    orc:'slag_forge', elf:'frost_bough', scalefolk:'reed_stilt'})) RACES[race].homeTown=town;
  const HOMELANDS = {
    redspring:{id:'redspring',race:'human',name:'붉은샘 성',parentRegion:'basin',hubType:'capital',mode:'capital'},
    wind_tents:{
      id:'wind_tents',race:'beastfolk',name:'바람천막 마을',parentRegion:'steppe',hubType:'homeland',mode:'subzone',
      size:36,xpCapLv:7,camp:[8.5,18],spawn:[9.2,18],campRadius:4.2,fire:[8.5,19.2],
      terrain:{wild:'grass',village:'sand',road:'dirt',edge:'forestEdge'},initialDepot:{red:80,orange:6},
      introText:'약수 수레가 털리고 들소 떼가 사나워졌다. 앞마당부터 정리해 다오.',
      goalText:{cull:'앞마당 마물',levelPlace:'교역로에서',trial:'동쪽 목책문 시련 격파',depart:'역마차로 붉은샘 성 출발'},
      parentLink:{parentAt:[10.5,7.2],homeAt:[10.5,5.5],parentArt:'props/wind_trail_post',homeArt:'props/wind_trail_post',
        parentLabel:'바람천막 마을 오솔길',homeLabel:'대초원 언덕길',lockedText:'대초원 언덕길은 전초 야영지를 발견한 뒤 열린다.'},
      npcs:{elder:{name:'늙은 사냥꾼 바람발톱',at:[8.5,16.4],art:'npc/beast_hunter_idle'},
        supply:{name:'약초 보급원 들꽃',at:[5.8,19.4],art:'npc/beast_villager_f_idle'},
        coach:{name:'수레꾼 빠른발',at:[11.4,19.6],art:'npc/beast_villager_m_idle'}},
      // 화덕을 가운데 두고 천막이 둥글게 둘러선 마을. 길은 바퀴살처럼 퍼진다. 동쪽(사냥터 쪽)은 열어 둔다.
      layout:{plaza:(x,y)=>Math.hypot(x-8.5,y-18)<5.6,roadW:.95,
        tbld:[[8.6,13.6],[5.2,15.2],[4.4,18.6],[5.4,21.8],[8.8,23],[12,15]],
        roads:[[[8.5,18],[17,18],[29.5,18]],[[8.5,18],[10.5,5.5]],[[8.5,18],[14.5,14.5],[22,12]],[[8.5,18],[14.5,21.5],[23,24]]]},
      props:[['town/beast_chieftain_tent',8.6,13.6],['town/beast_yurt',5.2,15.2],['town/beast_yurt',5.4,21.8],['town/beast_yurt',8.8,23],['town/beast_yurt',12,15],
        ['town/beast_herb_stall',4.4,18.6],['town/cart_lv1',12.6,17.2],['town/cart_lv1',24.8,25.2],
        ['props/pine',2.6,13],['props/bush_0',2.8,17],['props/bush_1',3,23.4],['props/spear_heap',23.8,26]],
      gateArt:'props/beast_totem_gate',
      monsters:{
        grassHound:{...STEPPE_MONSTERS.hound,base:'hound',name:'들풀 사냥개',hp:42,atk:12,def:1,spd:3.1,aspd:.46,xp:19,gold:8,loot:'fang',scale:.82},
        youngBison:{...STEPPE_MONSTERS.bison,base:'bison',name:'어린 초원 들소',hp:64,atk:13,def:2,spd:2.3,aspd:.46,xp:24,gold:10,loot:'fang',scale:.78,
          charge:{...STEPPE_MONSTERS.bison.charge,passThrough:false,tell:.95,dist:3.4,past:0,speed:10,mult:1.30,cd:7.0}},
        steppeScout:{...STEPPE_MONSTERS.raiderSpear,base:'raiderSpear',name:'초원 약탈 척후',hp:48,atk:15,def:1,range:4.3,aspd:.44,xp:24,gold:10,scale:.88}
      },
      nests:[
        {name:'바람풀 개울가',at:[17,18],mix:{grassHound:2,youngBison:2},impact:.76,party:1,respawn:4,mult:{hp:1,atk:1}},
        {name:'들소 여물터',at:[22,12],mix:{youngBison:3,steppeScout:1},impact:.60,party:1,respawn:4,mult:{hp:1.14,atk:1.11}},
        {name:'약탈당한 교역로',at:[23,24],mix:{grassHound:3,youngBison:1,steppeScout:2},impact:.43,party:1,respawn:4,mult:{hp:1.26,atk:1.20}}
      ],
      cull:{count:12,gold:60,xp:180,red:30},
      trial:{base:'orcrider',name:'검은갈기 몰이꾼',level:4,gate:[29.5,18],arena:[31.5,18],scale:1.35,bodySize:'l',
        bodyFilter:'sepia(.42) saturate(1.2) brightness(.92)',hp:760,atk:21,def:3,tell:1.5,r:2.0,cap:.12,add:'grassHound',gold:120,xp:650,
        clearText:'안장 속 급보 · 붉은샘 우물이 포위됐다. 약수 교역길을 지킬 사냥꾼을 보내 주시오!'},
      join:{minLv:5,unlockStage:2,grantTokens:14,meetSelfRace:true,earlyBrew:'steppeHerb',milestones:[{lv:8,stoneW:1},{lv:12,stoneA:1}]}
    },
    slag_forge:{
      id:'slag_forge',race:'orc',name:'무쇠화로 부락',parentRegion:'waste',hubType:'homeland',mode:'subzone',
      size:36,xpCapLv:7,camp:[8.5,18],spawn:[9.2,18],campRadius:4.2,fire:[8.5,19.2],
      terrain:{wild:'orcland',village:'fort_floor',road:'dirt',edge:'rockEdge'},initialDepot:{red:80,orange:6},
      introText:'대부족의 추격대가 화로 앞까지 내려왔다. 목책 밖의 길을 열어 다오.',
      goalText:{cull:'추격대 졸개',levelPlace:'공성 수레터에서',trial:'동쪽 철문에서 추격 백부장 격파',depart:'역마차로 붉은샘 성 출발'},
      parentLink:{parentAt:[10.5,13.5],basinAt:sectorPoint('west',basinRules.bands[2]-4,-8),homeAt:[10.5,5.5],parentArt:'props/orc_skull_banner',
        homeArt:'props/stairs_up',parentLabel:'무쇠화로 부락 협곡길',homeLabel:'서쪽 변경 오르막',lockedText:'서쪽 변경 오르막은 오크 광산과 오크 요새를 제압한 뒤 열린다.'},
      npcs:{elder:{name:'늙은 화로지기 무쇠엄니',at:[8.5,16.4],art:'npc/orc_elder_idle'},
        supply:{name:'약통지기 붉은김',at:[5.8,20.4],art:'npc/orc_villager_f_idle'},
        coach:{name:'철바퀴 돌격수',at:[11.4,19.6],art:'npc/orc_villager_m_idle'}},
      // 목책(바위 둘레)으로 네모나게 둘러친 요새형 부락. 문은 동쪽 하나와 북쪽 샛문.
      layout:{plaza:(x,y)=>x>=3 && x<=15 && y>=13 && y<=24,roadW:.95,
        ring:(x,y)=>((x===2 || x===15) && y>=12 && y<=24) || ((y===12 || y===24) && x>=2 && x<=15) ? 'rockEdge' : null,
        tbld:[[8.6,14.2],[4.8,15.4],[4.8,22.6],[12.6,22.6],[4.6,19.2]],
        roads:[[[8.5,18],[17,18],[29.5,18]],[[8.5,18],[10.5,13],[10.5,5.5]],[[17,18],[22,12]],[[17,18],[23,24]]]},
      props:[['town/orc_hearth_hall',8.6,14.2],['props/hide_tent',4.8,15.4],['props/hide_tent',4.8,22.6],['props/hide_tent',12.6,22.6],['town/orc_brew_rack',4.6,19.2],
        ['town/cart_lv1',12.6,17.2],['props/orc_palisade',22,10],['props/spear_heap',23.8,26],['town/cart_lv1',25,25]],
      gateArt:'props/orc_iron_gate',
      monsters:{
        scrapHound:{...MONSTERS.orcrider,base:'orcrider',bodyFilter:'sepia(1) hue-rotate(32deg)',name:'고철 사냥개',hp:42,atk:11,def:1,spd:3,aspd:.46,xp:19,gold:8,scale:.78},
        clanConscript:{...MONSTERS.orc,base:'orc',bodyFilter:'sepia(1) hue-rotate(32deg)',name:'대부족 징집병',hp:56,atk:12,def:2,poiseMax:14,aspd:.46,xp:24,gold:10,scale:.85},
        scrapJavelin:{...MONSTERS.orcSpear,base:'orcSpear',bodyFilter:'sepia(1) hue-rotate(32deg)',name:'고철 투창병',hp:48,atk:14,def:1,range:4.2,aspd:.44,xp:24,gold:10,scale:.88}
      },
      nests:[
        {name:'모루 바위터',at:[17,18],mix:{scrapHound:2,clanConscript:2},impact:.75,party:1,respawn:4,mult:{hp:1,atk:1}},
        {name:'가시 목책 비탈',at:[22,12],mix:{clanConscript:3,scrapJavelin:1},impact:.60,party:1,respawn:4,mult:{hp:1.14,atk:1.11}},
        {name:'부서진 공성 수레터',at:[23,24],mix:{scrapHound:3,clanConscript:1,scrapJavelin:2},impact:.46,party:1,respawn:4,mult:{hp:1.26,atk:1.20}}
      ],
      cull:{count:12,gold:60,xp:180,red:30},
      trial:{base:'ramcrew',name:'대부족 추격 백부장',level:4,gate:[29.5,18],arena:[31.5,18],scale:1.3,bodySize:'l',
        bodyFilter:'sepia(1) hue-rotate(5deg)',hp:800,atk:19,def:4,tell:1.5,r:2.1,cap:.12,add:'clanConscript',gold:120,xp:650,
        totem:{name:'대부족 군기',hp:85,atkMul:1.15,art:'props/orc_skull_banner',offset:[1.1,-1.2]},
        clearText:'추격대가 물러났다. 붉은샘 성에 약수 수레를 보낼 때다!'},
      join:{minLv:5,unlockStage:2,grantTokens:14,meetSelfRace:true,earlyBrew:'ironEmber',milestones:[{lv:8,stoneW:1},{lv:12,stoneA:1}]}
    },
    frost_bough:{
      id:'frost_bough',race:'elf',name:'서리솔 마을',parentRegion:'taiga',hubType:'homeland',mode:'subzone',
      size:36,xpCapLv:7,camp:[8.5,18],spawn:[9.2,18],campRadius:4.2,fire:[8.5,19.2],
      terrain:{wild:'ash',village:'cobble',road:'dirt',edge:'forestEdge'},initialDepot:{red:80,orange:6},
      introText:'밀렵꾼들이 약수터를 차지했구나. 눈길을 따라가 숲의 길을 열어 다오.',
      goalText:{cull:'설림 앞마당 마물',levelPlace:'약수터에서',trial:'동쪽 결계에서 얼음발 밀렵 우두머리 격파',depart:'역마차로 붉은샘 성 출발'},
      parentLink:{parentAt:[10.5,13.5],viaRegion:'plateau',viaAt:[15.5,6.5],homeAt:[10.5,5.5],parentArt:'props/frost_pine_post',
        homeArt:'props/frost_pine_post',parentLabel:'서리솔 마을 산길',homeLabel:'설송 야영지 산길',lockedText:'북쪽 산길은 잠든 지하 묘지·해골 첨탑 보스를 잡고 돌담 야영지를 연 뒤 통한다.'},
      npcs:{elder:{name:'숲파수 장로 은솔잎',at:[8.5,16.4],art:'npc/elf_warden_idle'},
        supply:{name:'온기약사 달이슬',at:[5.8,20.8],art:'npc/elf_villager_f_idle'},
        coach:{name:'설원수레꾼 흰바람',at:[11.4,19.6],art:'npc/elf_villager_m_idle'}},
      // 숲속 빈터에 흩어진 마을. 광장은 작고, 굽은 오솔길이 집과 집을 잇는다. 사이사이 나무가 선다.
      layout:{plaza:(x,y)=>Math.hypot((x-8.5)/1.45,y-18)<2.7,roadW:.85,
        tbld:[[4.6,14.2],[12.4,15],[6.2,25.2],[12,23],[4.4,20.6]],
        roads:[[[8.5,18],[12,17],[15,19],[17,18],[23,17],[29.5,18]],[[8.5,18],[7.4,13],[9.4,9],[10.5,5.5]],[[17,18],[19,14],[22,12]],[[15,19],[19,23],[23,24]],
          [[8.5,18],[6.4,21.5],[6.6,24]],[[8.5,18],[5.4,15.4]],[[12,17],[12.6,16]],[[15,19],[12.6,21.8]]]},
      props:[['town/elf_pine_sanctum',4.6,14.2],['town/elf_bough_house',12.4,15],['town/elf_bough_house',6.2,25.2],['town/elf_bough_house',12,23],['town/elf_warm_stall',4.4,20.6],
        ['town/cart_lv1',12.6,17.2],['props/snow_pine_0',2.6,17],['props/snow_pine_1',9.6,14.6],['props/pine',14.6,13],['props/snow_pine_0',10,25.6],['props/snow_pine_1',3,23.4],['props/pine',15,24.6],['props/snow_pine_0',8.6,22.4],['props/pine',2.4,11.6],['props/snow_pine_1',13,10.4],['props/pine',3,12],['props/pine',14,9],['props/pine',26,27],['props/frost_pine_post',22,10],['props/frost_pine_post',23.8,26]],
      gateArt:'props/elf_frost_arch',
      monsters:{
        frostPup:{...MONSTERS.wolf,base:'wolf',bodyFilter:'grayscale(1)',name:'서리 늑대 새끼',hp:42,atk:11,def:1,aspd:.46,xp:19,gold:8,scale:.78},
        pineWisp:{...MONSTERS.slime,base:'slime',bodyFilter:'grayscale(1)',name:'솔바람 정령',frostHit:1,hp:50,atk:12,def:2,aspd:.46,xp:24,gold:10,scale:.8},
        taigaPoacher:{...MONSTERS.skelarcher,base:'skelarcher',bodyFilter:'grayscale(1)',name:'설림 밀렵꾼',hp:48,atk:14,def:1,range:4.2,aspd:.44,xp:24,gold:10,scale:.88}
      },
      nests:[
        {name:'은솔 눈길터',at:[17,18],mix:{frostPup:3,pineWisp:1},impact:.76,party:1,respawn:4,mult:{hp:1,atk:1}},
        {name:'솔바람 좁은목',at:[22,12],mix:{pineWisp:3,taigaPoacher:1},impact:.61,party:1,respawn:4,mult:{hp:1.17,atk:1.11}},
        {name:'얼어붙은 약수터',at:[23,24],mix:{frostPup:3,pineWisp:1,taigaPoacher:2},impact:.47,party:1,respawn:4,mult:{hp:1.26,atk:1.20}}
      ],
      cull:{count:12,gold:60,xp:180,red:30},
      trial:{base:'ogre',name:'얼음발 밀렵 우두머리',level:4,gate:[29.5,18],arena:[31.5,18],scale:1.3,bodySize:'l',
        bodyFilter:'grayscale(1)',hp:760,atk:19,def:3,range:1.7,tell:1.5,r:2.0,cap:.12,frostHit:2,add:'frostPup',gold:120,xp:650,
        clearText:'약수터를 되찾았다. 온기 물약을 싣고 붉은샘 성으로 가자!'},
      join:{minLv:5,unlockStage:2,grantTokens:14,meetSelfRace:true,earlyBrew:'warmCone',milestones:[{lv:8,stoneW:1},{lv:12,stoneA:1}]}
    },
    reed_stilt:{
      id:'reed_stilt',race:'scalefolk',name:'갈대장대 마을',parentRegion:'swamp',hubType:'homeland',mode:'subzone',
      size:36,xpCapLv:7,camp:[8.5,18],spawn:[9.2,18],campRadius:4.2,fire:[8.5,19.2],
      terrain:{wild:'grass_dark',village:'sand',road:'dirt',edge:'water'},canals:[[13,8,15,10],[27,9,28,15],[27,21,28,27]],initialDepot:{red:80,orange:6},
      introText:'약수 나루터가 진흙에 잠겼구나. 장대다리 건너 물길을 열어 다오.',
      goalText:{cull:'앞마당 마물',levelPlace:'약수 나루터에서',trial:'동쪽 수문에서 붉은진흙 아귀 격파',depart:'역마차로 붉은샘 성 출발'},
      parentLink:{parentAt:[10.5,13.5],viaRegion:'steppe',viaAt:[128.5,500.5],homeAt:[10.5,5.5],parentArt:'props/marsh_reed_post',
        homeArt:'props/marsh_reed_post',parentLabel:'갈대장대 마을 물길',viaHomeLabel:'대초원 남단 나루터',homeLabel:'장대 야영지 물길',lockedText:'북쪽 물길은 남쪽 두 던전과 늪의 왕을 제압하고 전초 야영지를 연 뒤 통한다.'},
      npcs:{elder:{name:'약초 장로 푸른비늘',at:[8.5,16.4],art:'npc/scale_elder_idle'},
        supply:{name:'연꽃지기 물비늘',at:[5.8,15.8],art:'npc/scale_villager_f_idle'},
        coach:{name:'장대사공 물결손',at:[11.4,19.6],art:'npc/scale_villager_m_idle'}},
      // 물가를 따라 선 부두 마을. 남쪽은 늪물이고 장대집은 물 위에, 나무다리(길)가 집과 뭍을 잇는다.
      layout:{plaza:(x,y)=>x>=3.5 && x<=14.5 && y>=15 && y<=20,roadW:.8,
        ring:(x,y)=>y>=21 && x>=2 && x<=15 ? 'water' : null,
        tbld:[[5.6,25],[9.2,26],[12.8,25],[4.6,14.4]],
        roads:[[[8.5,18],[17,18],[29.5,18]],[[8.5,18],[10.5,15],[10.5,5.5]],[[17,18],[22,12]],[[17,18],[21,21],[23,24]],
          [[5.1,20],[5.1,23.4]],[[8.7,20],[8.7,24.4]],[[12.3,20],[12.3,23.4]],
          [[25,16.6],[30.5,16.6]],[[25,19.9],[30.5,19.9]]]},   // 동쪽 수로 사이 장대다리는 넓게(5칸)
      props:[['town/scale_stilt_hall',9.2,26],['town/scale_reed_hut',5.6,25],['town/scale_reed_hut',12.8,25],['town/scale_lotus_stall',4.6,14.4],
        ['town/cart_lv1',12.6,17.2],['props/reeds',22,10],['props/marsh_reed_post',23.8,26],['town/cart_lv1',25,25]],
      gateArt:'props/scale_water_gate',
      monsters:{
        mireSlime:{...MONSTERS.slime,base:'slime',mirePop:{r:1.3,tell:.8,dot:2},bodyFilter:'sepia(1) hue-rotate(120deg)',name:'진흙방울 슬라임',hp:42,atk:11,def:1,spd:3,aspd:.46,xp:19,gold:8,scale:.78},
        reedShell:{...ASH_MONSTERS.shellToad,base:'shellToad',charge:null,bodyFilter:'sepia(1) hue-rotate(120deg)',name:'갈대등 두꺼비',hp:56,atk:12,def:3,poiseMax:14,aspd:.46,xp:24,gold:10,scale:.85},
        marshJavelin:{...MONSTERS.orcSpear,base:'orcSpear',bodyFilter:'sepia(1) hue-rotate(120deg)',name:'늪지 투창병',hp:48,atk:14,def:1,range:4.2,aspd:.44,xp:24,gold:10,scale:.88}
      },
      nests:[
        {name:'갈대 모래톱',at:[17,18],mix:{mireSlime:2,reedShell:2},impact:.98,party:1,respawn:4,mult:{hp:1,atk:1}},
        {name:'버들뿌리 물웅덩이',at:[22,12],mix:{reedShell:3,marshJavelin:1},impact:.70,party:1,respawn:4,mult:{hp:1.14,atk:1.11}},
        {name:'탁해진 약수 나루터',at:[23,24],mix:{mireSlime:3,reedShell:1,marshJavelin:2},impact:.46,party:1,respawn:4,mult:{hp:1.26,atk:1.20}}
      ],
      cull:{count:12,gold:60,xp:180,red:30},
      trial:{base:'bigbear',name:'붉은진흙 아귀',level:4,gate:[29.5,18],arena:[31.5,18],scale:1.3,bodySize:'l',
        bodyFilter:'sepia(1) hue-rotate(120deg)',hp:770,atk:21,def:4,tell:1.5,r:2.0,cap:.12,add:'mireSlime',gold:120,xp:650,
        mirePool:{r:1.8,dur:3.0,dot:2},
        clearText:'약수가 다시 맑아졌다. 붉은샘 성에 약수 수레를 보낼 때다!'},
      join:{minLv:5,unlockStage:2,grantTokens:14,meetSelfRace:true,earlyBrew:'lotusSeed',milestones:[{lv:8,stoneW:1},{lv:12,stoneA:1}]}
    },
    anvil_ledge:{
      id:'anvil_ledge',race:'dwarf',name:'모루턱 마을',parentRegion:'plateau',hubType:'homeland',mode:'subzone',
      size:36,xpCapLv:7,camp:[8.5,18],spawn:[9.2,18],campRadius:4.2,fire:[8.5,19.2],
      terrain:{wild:'ash',village:'cobble',road:'dirt',edge:'rockEdge'},initialDepot:{red:80,orange:6},
      parentLink:{parentAt:[8.5,14.5],homeAt:[10.5,5.5]},
      npcs:{smith:{name:'늙은 대장장이 바위손',at:[8.5,16.4],art:'npc/dwarf_smith_idle'},
        supply:{name:'약술 보급대',at:[6.6,21.4],art:'npc/dwarf_villager_f_idle'},
        coach:{name:'수레꾼 무쇠바퀴',at:[11.4,19.6],art:'npc/dwarf_villager_m_idle'}},
      // 절벽 턱을 따라 길게 뻗은 마을. 북쪽이 바위벽이고 집은 벽에 붙여 한 줄로 선다. 광장은 길쭉한 돌 테라스.
      layout:{plaza:(x,y)=>x>=2.5 && x<=16 && y>=15 && y<=20.5,roadW:.95,
        ring:(x,y)=>y<=12 && y>=1 && x<19 ? 'rockEdge' : null,
        tbld:[[4,14.4],[7,14.4],[13,14.4],[15.6,14.4],[5.2,22.4]],
        roads:[[[8.5,18],[17,18],[29.5,18]],[[8.5,18],[10.5,15],[10.5,5.5]],[[17,18],[19,15],[22,12]],[[17,18],[20,21],[23,24]]]},
      props:[['town/dwarf_house',4,14.4],['town/dwarf_forge',7,14.4],['town/dwarf_house',13,14.4],['town/dwarf_house',15.6,14.4],
        ['town/dwarf_depot_stall',5.2,22.4],['town/cart_lv1',12.6,17.2],['props/rock_1',2.6,21.6],
        ['props/rock_2',3,23.4],['props/rock_1',14.6,22],['maze/mine/mine_cart',25,25],['maze/mine/ore_pile',24,26]],
      gateArt:'props/dwarf_gate_arch',
      monsters:{
        pebbleToad:{...ASH_MONSTERS.shellToad,base:'shellToad',name:'돌개울 두꺼비',hp:46,atk:12,def:2,spd:2.1,aspd:.48,xp:20,gold:8,loot:'jelly',charge:null,scale:.82},
        youngAshBoar:{...ASH_MONSTERS.ashBoar,base:'ashBoar',name:'새끼 재멧돼지',hp:52,atk:13,def:2,spd:2.6,aspd:.5,xp:22,gold:9,loot:'fang',scale:.80,
          charge:{...ASH_MONSTERS.ashBoar.charge,tell:.9,dist:3.2,mult:1.35,cd:6.5}},
        ashLootGob:{...ASH_MONSTERS.ashSlinger,base:'ashSlinger',name:'약탈 투석 고블린',hp:48,atk:15,def:1,range:4.2,aspd:.45,xp:24,gold:10,scale:.90}
      },
      nests:[
        {name:'화로 앞 돌마당',at:[17,18],mix:{pebbleToad:3,youngAshBoar:1},impact:.85,party:1,respawn:4,mult:{hp:1,atk:1}},
        {name:'숫돌 비탈',at:[22,12],mix:{youngAshBoar:3,ashLootGob:1},impact:.61,party:1,respawn:4,mult:{hp:1.15,atk:1.12}},
        {name:'무너진 광석 수레터',at:[23,24],mix:{pebbleToad:3,youngAshBoar:2,ashLootGob:1},impact:.45,party:1,respawn:4,mult:{hp:1.28,atk:1.22}}
      ],
      cull:{count:12,gold:60,xp:180,red:30},
      trial:{base:'ogre',name:'약탈자 무쇠어깨',level:4,gate:[29.5,18],arena:[31.5,18],scale:1.25,bodySize:'l',
        hp:780,atk:21,def:4,tell:1.5,r:2.1,cap:.12,add:'ashLootGob',gold:120,xp:650},
      join:{minLv:5,unlockStage:2,grantTokens:14,meetSelfRace:true,earlyBrew:'ashPowder',milestones:[{lv:8,stoneW:1},{lv:12,stoneA:1}]}
    }
  };
  const pasture = HOMELANDS.wind_tents;
  HOMELANDS.spring_hollow = {
    ...pasture, id:'spring_hollow', race:'human', name:'샘골 마을', parentRegion:'basin',
    introText:'옛 돌길이 성까지 이어져요.', gateArt:'props/stairs_up',
    parentLink:{parentAt:sectorPoint('east',25),homeAt:[10.5,5.5],parentArt:'props/stairs_up',
      homeArt:'props/stairs_up',parentLabel:'샘골 마을 돌길',homeLabel:'붉은샘 성 들판'},
    npcs:{elder:{name:'늙은 대장장이 솔무',at:[8.5,16.4],art:'npc/smith_idle'},
      supply:{name:'약장수 새봄',at:[6.8,19.2],art:'npc/merchant_idle'},
      coach:{name:'수레꾼 돌이',at:[11.4,19.6],art:'npc/coachman_idle'}},
    // 네모난 우물 광장 하나에 집이 큰길 양쪽으로 선 길거리 마을.
    layout:{plaza:(x,y)=>Math.abs(x-8.5)<3.6 && Math.abs(y-18)<3.6,roadW:1.0,
      tbld:[[6,13.8],[6,23.6],[12.6,13.8]],
      roads:[[[8.5,18],[17,18],[29.5,18]],[[8.5,18],[9.6,11],[10.5,5.5]],[[17,18],[22,12]],[[17,18],[23,24]],[[3,18],[8.5,18]]]},
    props:[['town/blacksmith_lv1',6,13.8],['town/potion_shop_lv1',6,23.6],['town/stall_lv1',12.6,13.8],
      ['town/cart_lv1',12.6,17.2],['props/broadleaf',2.6,14.4],['props/broadleaf',13.4,23.4],['props/bush_0',3,21.6],['props/flower_0',11.6,22.4],['props/rock_1',21,13]],
    join:{...pasture.join,earlyBrew:null,meetSelfRace:false}
  };
  for (const h of Object.values(HOMELANDS)) if (h.mode==='subzone') {
    h.lotArt={shop:null,forge:null,vault:null};
    h.buildingArt=Array.from({length:5},()=>({well:null,shop:null,forge:null,vault:null}));
    h.ruinArt={hall:null,house:null,stall:null,well:null};
    // 재건 건물은 새로 세우지 않고 그 마을의 폐허 건물이 되살아난다(2026-12-05).
    //   가게 = 약 가판대, 대장간 = 대장간 또는 가장 큰 건물, 창고 = 남은 집. 일꾼은 그 건물 앞, 광장 안쪽에 선다.
    const built=h.props.map((q,i)=>[q,i]).filter(([q])=>q[0].startsWith('town/') && !q[0].includes('cart') || q[0]==='props/hide_tent');
    const pick=(test,used)=>(built.find(([q,i])=>test(q[0]) && !used.includes(i)) || built.find(([,i])=>!used.includes(i)) || built[0])[1];
    const shop=pick(a=>a.includes('potion'),[]),shop2=h.props[shop][0].includes('potion') ? shop : pick(a=>/stall|rack/.test(a),[]);
    const forge=pick(a=>/forge|blacksmith/.test(a),[shop2]),forge2=/forge|blacksmith/.test(h.props[forge][0]) ? forge : pick(()=>true,[shop2]);
    const vault=pick(a=>!/stall|rack/.test(a),[shop2,forge2]);
    h.lotProp={shop:shop2,forge:forge2,vault};
    h.lotAt={};
    for (const [id,i] of Object.entries(h.lotProp)) {
      let x=h.props[i][1]+1.3,y=h.props[i][2]+1.3;
      const far=Math.hypot(x-h.camp[0],y-h.camp[1]),limit=h.campRadius-.6;
      if (far>limit) {x=h.camp[0]+(x-h.camp[0])*limit/far;y=h.camp[1]+(y-h.camp[1])*limit/far;}
      h.lotAt[id]=[Math.round(x*10)/10,Math.round(y*10)/10];
    }
  }
  // 두 작업장은 같은 한 칸짜리 다리 양쪽에 선다. 각각 화면에서 선택할 수 있다.
  Object.assign(HOMELANDS.reed_stilt.lotAt,{forge:[8.9,21.5],vault:[8.1,21.5]});
  const GUIDE = {
    steps: ['gate','redHold','orangeRebound','parryCaptain','returnDepot','introFlood','done'],
    comboZeroHeal: 2, reboundWindow: .9, parryWindow: .35, initialDepotRed: 120,
    introFlood: {side:'east', waves:[[14,2,0],[12,1,1]], atkMul:.65, depotLootCap:20, rewardGold:100, rewardScroll:'weapon'}
  };
  const DEMO = {
    enabled:false, saveKey:'red-potion-demo-save-v1', maxLv:12, maxWellLv:3,
    maxGuildLv:1, maxAlchemyLv:2, maxEnhanceLv:5,
    allowedClasses:['knight','peddler','archer','mage'], allowedDungeons:['cave','den','mine'],
    finaleDungeon:'mine', platform:'steam', wishlistUrl:''
  };
  // [추측] 금고 증축 비용·수납량과 공용 창고 점수는 설계 밸런스 값이다.
  const VAULT_BOX = {
    levels:[null,{slots:16,cost:null},{slots:24,cost:{gold:500,jelly:10,fang:6}},
      {slots:36,cost:{gold:1500,ore:8,essence:6}},{slots:48,cost:{gold:4000,blackIron:4,essence:12}},
      {slots:72,cost:{gold:1200,faultTopaz:10}}],   // v2.17 황옥 금고: 협곡 보스 재료로 +24칸
    stackCap:9999, storableItems:['red','orange','blue','green','brave','jelly','fang','arrows','matWeapon','matArmor','essence','ore','blackIron','frostResin','mireAmber','stormGlass','faultTopaz','whiteSulfur','iceCrystal','venomSap','saltBloom','starIron','skyPlume','obsidianShard','siegeWedge','sealCore','legionSeal','royalCrest','abyssCore']
  };
  const PUBLIC_DEPOT_BOX = {
    slotsByGuildLv:[12,12,18,24], stackCap:999, logCap:30, maxGearLv:3,
    allowedItems:['red','orange','blue','green','jelly','fang','ore','arrows'],
    itemPts:{red:1,orange:2,blue:2,green:3,jelly:1,fang:2,ore:4,arrows:.05,gearBase:15,gearPerLv:10},
    simDaySecs:1800,dailyFreePts:5000,mmoDailyFreePts:300,extraGoldPerPt:1,
    renownPerPts:50,dailyRenownCap:5,npcDonateEvery:90
  };
  const TOWN_LIFE = {walkerCap:14, queueWait:[1.8,3.5], insideWait:[3,7]};
  const QUEUE_SLOTS = {
    well:{face:[21.5,21.5],lines:[[[23.6,21.2],[24.2,20.7]],[[21.2,23.6],[20.7,24.2]]]},
    depot:{face:[14.5,15.8],slots:[[13.6,17.1],[12.8,16.8],[15.4,17.1]]},
    shopFront:{face:[29.5,16.8],slots:[[30.3,17.5],[31.1,17.5],[31.9,17.5]]},
    smith:{face:[34.5,15],slots:[[35.3,16.1],[35.8,16.8]]},
    potion:{face:[30,22.8],slots:[[29.6,24.3],[28.8,24.7]]},
    alch:{face:[16,30.5],slots:[[16.7,31.4],[16.7,32.2]]},
    guild:{face:[6,23.5],slots:[[7.3,23.9],[8.1,24.3]]},
    treasury:{face:[7,6.5],slots:[[7.7,7.3],[8.4,7.6]]},
    inn:{face:[16,4.5],slots:[[16.7,5.4],[16.7,6.2]]},
    board:{face:[8.5,16.4],slots:[[7.8,17],[8.5,17.2],[7.8,15.8]]}
  };
  // 원본 픽셀의 바닥 접점과 방 안에서의 그림 배율.
  const furnitureArt={
    alch_table:{foot:[83,112],scale:0.5},
    anvil_set:{foot:[77.5,141],scale:0.5},
    barrels:{foot:[79.5,105],scale:0.51},
    bookshelf:{foot:[50,174],scale:0.5},
    cauldron:{foot:[53,124],scale:0.52},
    depot_rack:{foot:[86,136],scale:0.56},
    donation_chest:{foot:[61.5,123],scale:0.52},
    forge_in:{foot:[93.5,167],scale:0.57},
    guild_desk:{foot:[73,121],scale:0.5},
    guild_table:{foot:[69,103],scale:0.52},
    inn_bar:{foot:[85.5,136],scale:0.5},
    inn_bed:{foot:[85.5,145],scale:0.55},
    inn_fireplace:{foot:[72,167],scale:0.55},
    potion_shelf:{foot:[49,164],scale:0.5},
    quest_board:{foot:[42.5,172],scale:0.5},
    rug:{foot:[75.5,78],scale:0.68},
    shop_counter:{foot:[86,110],scale:0.52},
    stairs_in:{foot:[48,113],scale:0.6},
    tea_stand:{foot:[79.5,106],scale:0.52},
    vault_chest:{foot:[80.5,116],scale:0.51},
    vault_lockers:{foot:[92,131],scale:0.55},
    weapon_rack:{foot:[57.5,172],scale:0.5},
  };
  function prop(kind,x,y,action,page) {
    return {asset:'props/in_'+kind,x,y,...furnitureArt[kind],floor:kind==='rug',action,page};
  }
  function room(name,w,h,doorTrigger,returnAt,entryY,npc,npcX,counter,tab,theme,props,blocks=[]) {
    const mid=w/2-1;
    return {name,w,h,doorTrigger,returnAt,entry:[mid+.5,entryY],exitMat:[mid,mid+1,h-1],
      npc,npcX,counter,tab,theme,props,blocks:[counter,...blocks,
        ...props.filter(p=>!p.floor).map(p=>[Math.floor(p.x),Math.floor(p.y),1,1])],interiorTalkR:2.4};
  }
  const INTERIORS={
    shop:room('물약 본점',8,8,[29.5,17.15],[29.5,17.6],5.9,'merchant',3.5,[2,2,4,1],'shop','tower',[
      prop('shop_counter',4,2.6),
      prop('potion_shelf',6,2.4,'shop'),
      prop('potion_shelf',1.5,2),
      prop('barrels',1.5,5.7),
      prop('rug',5.6,5)
    ]),
    bench:room('연금술 공방',8,8,[16.15,30.5],[16.7,30.5],5.9,'alchemist',3.5,[2,2,4,1],'alchemy','tower',[
      prop('alch_table',4,2.6),
      prop('cauldron',6,2.5,'alchemy'),
      prop('bookshelf',1.5,2.2),
      prop('potion_shelf',1.5,5.5)
    ]),
    smithy:room('대장간',10,8,[34.5,15.15],[34.5,15.7],5.9,'smith',5,[3,2,4,1],'forge','fort',[
      prop('forge_in',1.7,2),
      prop('anvil_set',5.2,2.6),
      prop('weapon_rack',8,2.4,'build'),
      prop('weapon_rack',1.6,5.2,'vault'),
      prop('barrels',8.4,5.7)
    ]),
    guild:room('모험가 길드',12,10,[6.15,23.5],[6.7,23.5],7.8,'guildmaster',5.5,[4,2,4,1],'guild','fort',[
      prop('guild_desk',6,2.6),
      prop('quest_board',1.6,3.5,'stages'),
      prop('guild_table',3,5.5),
      prop('guild_table',9,5.5),
      prop('weapon_rack',9,1.5),
      prop('rug',5.8,5.6)
    ],[[2,5,2,1],[8,5,2,1]]),
    treasury:room('개인 금고',8,8,[7.15,6.5],[7.7,6.5],5.9,'guildmaster',3.5,[2,2,4,1],'vault','tower',[
      prop('guild_desk',4,2.6),
      prop('vault_chest',6,2.6,'ledger'),
      prop('vault_lockers',1.5,2.2),
      prop('vault_lockers',1.6,5.6)
    ]),
    depot:room('공용 물약 대창고',10,9,[14.5,16.25],[14.5,16.9],6.8,'coachman',4.5,[2,2,3,1],'depot','fort',[
      prop('donation_chest',6.8,2.5,'depot','shared'),
      prop('depot_rack',1.5,2.5),
      prop('depot_rack',3.25,2.55),
      prop('barrels',8,5.5),
      prop('barrels',1.5,6.2)
    ]),
    inn:room('모험가 여관',12,10,[16.15,4.5],[16.7,4.5],7.8,'merchant',5.5,[3,2,5,1],'inn','fort',[
      prop('inn_bar',5.35,2.8),
      prop('inn_fireplace',1.6,4.5),
      prop('guild_table',3,6.5),
      prop('guild_table',9,5.5),
      prop('tea_stand',8.4,1.6),
      prop('inn_bed',10.4,8.2),
      prop('rug',6,5.7),
      prop('stairs_in',1.6,1.6)
    ],[[2,6,2,1],[8,5,2,1]]),
  };
  const HORDE_BOMBER = {...MONSTERS.bomber, volatile:{...MONSTERS.soulJar.volatile,selfMult:2,color:'#ff9b38'}};
  return { SAVE_PILES: { after: 300, recentChests: 32 }, IRON_RIDGE_MONSTERS, IRON_RIDGE_BOSS, SKULL_STRAIT_MONSTERS, SKULL_STRAIT_BOSS, BLACK_TIDE_MONSTERS, BLACK_TIDE_BOSS, DEMON_SIEGE_ROUTES, DEMON_WINGS, DEMON_WING_RULES, DEMON_WING_BONUS, SIEGE_MAT_NAMES, SALT_MONSTERS, SALT_BOSS, MONOLITH_MONSTERS, MONOLITH_BOSS, SKYRIDGE_MONSTERS, SKYRIDGE_BOSS, GUILD_PARTY_XP, FIELD_FEEL, AUTO_HUNT, CHANNEL_SHARE, ICE_MONSTERS, ICE_COLOSSUS, VOLCANO_MONSTERS, VOLCANO_GIANT, DESERT_MONSTERS, DESERT_KING, CANYON_MONSTERS, CANYON_RIDER, CANYON_PILLAR, ICE_CRYSTAL, ICE_FORGE, WHITE_POLISH, ELITE_AFFIX, HQ_GUARD, JUNGLE_MONSTERS, JUNGLE_TREANT, JUNGLE_BLOOM, JUNGLE_FORGE, COOLING_STILL, LAND_MATS, ENGRAVINGS, GLASS_VIAL, HEAT_VENT, SULFUR_FORGE, OVERHEAT_STILL, HORDE_BOMBER, FIELD_ESCORT, ESCORT_158, FURNITURE:furnitureArt, INTERIORS, QUEUE_SLOTS, TOWN_LIFE, VAULT_BOX, PUBLIC_DEPOT_BOX, INNER_POSTS, INNER_SANCTUM, DEMO, HUB_TYPES, HOMELANDS, GUIDE, TARGETS, SWAMP_MONSTERS, SWAMP_MAW, SUNKEN_BOSS, TAIGA_MONSTERS, TAIGA_ALPHA, FROSTROOT_BOSS, WASTE_MONSTERS, WASTE_WARLORD, SMELTER_BOSS, ASH_MONSTERS, BOSS_BREW, SKILL_FX, SKILL_FX_LIMIT, WEAPON_LINES, STEPPE_CHIEF, RACES, STEPPE_MONSTERS, skills,skillOrder,skillOpen, WORLD_REGIONS, worldRegion, REGION_BUNDLES, REGIONS, GUILD, WALL_POSTS, VAULT_STEPS, BURST, BANNER, PARRY, STR, HUNT, WELL, DEPOT, NEWLANDS, FIELD1, FIELD_OFFSET, offsetFieldPoint, DUNGEON_ADD_BASE, HIT_STOP, HIT_BODY, HIT_FEEL, FEEL, DEFENSE, SIEGE_ROLE, SIEGE_PLANS, SIEGE_UNITS, SIEGE_MIX, CHAIN, FRONT, NESTS, CAVE, FIELDBIG, FORTIFY, COMMANDER, WALL, GEAR, GEAR_BENCH, CASTLE_BENCH, FIELDLINK, SLEEP, RECALL, TOWNMAP, PASS, TOWERS, CROSS, BOSS2, REGION2, HARD, BOSS1, REGION1, BUILDINGS, RAID2, STAGES, ALCHEMY, RAID, FIELD, CLASSES, XP_NEXT, MAX_LV, POTIONS, LOOT, ARROW, MONSTERS, legacyGoblin, SKELETON, skeletonCap, SKELETON_BOSS_PIERCE, CARRY, MP_REGEN, STAMINA, AUTO_POT, dmg, rage };
})();

// 아이디어노트 29(2026-12-01): 사냥터 권장 총인원(주인공 포함, 사람이든 길드 대원이든). 칸이 없는 사냥터는 1(혼자).
// 파티 선택 사냥터를 만들 때 zone에 party: 3 처럼 적는다. 인원이 모자라도 입장은 막지 않는다.
const ZONE_PARTY_DEFAULT = 1;
function zoneParty(zone){ return (zone && zone.party) || ZONE_PARTY_DEFAULT; }

// 기사의 개인 장비. 전투·화면에서 같은 목록을 읽는다.
DATA.CAULDRON = {
  tiers:[{cap:120,kills:4},{cap:200,kills:3.5},{cap:300,kills:3},{cap:400,kills:2.5},{cap:500,kills:2}],
  yields:[1,1.25,1.5,1.75,2], weightPerPoint:.25, residentBonus:.03, maxBonus:.30,
  healBonusScale:{red:1,orange:2.5,stoneSkin:0,thorn:0,green:0,brave:0,gale:0,blue:0},
  drink:{crisisHpRatio:.4,crisisDmgMult:2,orangeAutoWasteGuard:.8,bagOrangeMaxShare:.3,bagOrangeMaxQty:20},
  regionMult:{basin:1,steppe:1.15,plateau:1.30,swamp:1.45,taiga:1.60,waste:1.75},
  cart:{maxRedEquiv:240,specialCapEach:10},
  special:{keys:['stoneSkin','thorn'],minRedToBrew:100,normalShare:.30,normalBatchCap:4,orangeOverflowAt:60,
    autoRangeTiles:3.5,autoMobMin:10,autoHitWindowSec:1,autoBossHpRatio:.65,staggerSec:2,maxTotalDrCap:.50,minKills:5,
    stoneSkin:{name:'돌가죽 물약',unlockTier:3,ptCost:5,redBaseCost:2,overflowPtCost:7,baseKills:20,weight:.15,bagCap:10,storageCap:50,durationSec:12,dmgMult:.8,knockbackImmune:true,color:'#f5c542'},
    thorn:{name:'가시 물약',unlockTier:4,ptCost:6.4,redBaseCost:2,overflowPtCost:8.4,baseKills:25,weight:.15,bagCap:10,storageCap:50,durationSec:10,icdSec:.5,radiusTiles:2.2,baseDmg:3,lvScale:.8,reflectRatio:.35,atkCapMult:1.2,boilingRadiusMult:1.25,boilingAtkCapMult:1.5,color:'#b57edc'}},
  raid:{pauseInDungeon:true,winInstantRatio:.5,winMinRedEquiv:15,winSpecialRatio:.5,overflowCapMult:1.2,baseLossRate:.25,towerLossStep:.04,minLossRate:.05,safeFloorRedEquiv:50,maxLossRedEquiv:120},
  concentrateRed:100, orangeCost:3, devFuel:60, devKills:100
};
DATA.KNIGHT_GEAR = {
  scrollPrices:{weapon:150,armor:150}, scrollCraft:{gold:80,jelly:10,fang:5}, capacity:8, shieldScale:.5, callDuration:1.5,bareDamage:.25, calloutGap:3, hungerKills:3, frostSpeed:[.75,.6], boilCooldown:6, callTaken:[.9,.8], dealerElite:1,
  // v2.06a: 전 직업 단일 강화 성공률(+0→+12). DATA.GEAR.rate와 동일하게 통일
  rate:[.75,.62,.48,.38,.25,.15,.10], rateOf:lv=>DATA.KNIGHT_GEAR.rate[lv] ?? DATA.GEAR.rate[lv],
  weaponKinds:['greatsword','spear','sword'],
  // 가방 속 여분 장비의 무게(착용한 것은 0). 노트 39
  bagWeights:{greatsword:3,spear:2.5,sword:1.5,shield:1.5,armor:3,belt:.5}, tidyRed:{base:50,step:10,min:10,max:300},
  names:{greatsword:'기본 양손검',sword:'기본 한손검',spear:'기본 창',shield:'기본 방패',armor:'가죽 갑옷',belt:'가죽 띠'},
  prices:{greatsword:30,sword:30,spear:30,shield:24,armor:24,belt:20},saleRate:.5,
  materials:{east:'누더기 깃 조각',west:'무쇠 조각',north:'묵은 뼛조각',south:'질긴 힘줄'},
  materialCount:{elite:1,camp:2,squad:1},squadChance:.25,
  recipes:{
    wide:['넓은 날 양손검','greatsword',{east:16},400,[.5,1],'2타마다 평타 대상 +1 / 항상 +1'],
    hunger:['굶주린 양손검','greatsword',{south:16},400,[.03,.06],'한 번에 3마리 처치 시 체력 3% / 6% 회복'],
    pierce:['꿰는 창','spear',{north:16},400,[1,2],'평타 직선 관통 +1 / +2'],
    hook:['갈고리 창','spear',{east:8,south:8},400,[.5,1],'찌른 졸개를 0.5 / 1칸 더 밀침'],
    frost:['서리 날 한손검','sword',{north:8,west:8},400,[2.5,3.5],'마무리 일격에 맞은 졸개 2.5초 75% / 3.5초 60%로 느려짐'],
    galeScatter:['바람깃 산탄궁','scatter',{east:16},400,[1,2],'산탄 발수 +1 / +2 · 격발 후 바람걸음 이속 +12% / +20%'],
    stakeBow:['무쇠심 중석궁','heavybow',{west:16},400,[2,3],'관통 대상 +2 / +3 · 명중 적 밀침 · 각성 시 끝단 충격파 65%'],
    frostBow:['서리뼈 손석궁','handbow',{north:16},400,[2,3],'사격 명중 적 2초 75% / 3초 60% 서리 둔화 · 각성 시 서리 처치 화약 +4'],
    boneStaff:['묵은뼈 파동장','waveStaff',{north:16},400,[.2,.35],'파동 반경 +20% / +35% · 명중 적 서리 둔화 및 바깥 밀침'],
    featherWand:['깃털 벼락봉','stormWand',{east:16},400,[2,3],'낙뢰진 밖 연쇄 번개 +2 / +3마리 · 각성 시 3회마다 추가 벼락 80%'],
    sinewBook:['질긴가죽 마법서','vortexBook',{south:16},400,[2,3],'적 끌어당기는 잔류 소용돌이 2회 / 3회 · 각성 시 3처치마다 체력·마나 +3'],
    call:['부르는 방패','shield',{west:16},400,[1,2],'도발 반경 +1 / +2칸 · 도발 중 받는 피해 −10% / −20% · 각성 시 지속 +1.5초'],
    ring:['울리는 방패','shield',{west:8,north:8},400,[.6,1.2],'방패 밀치기 기절 +0.6 / +1.2초'],
    thick:['두꺼운 갑옷','armor',{west:12,south:12},600,[3,5],'동시에 무는 수 −3 / −5'],
    roomy:['넉넉한 띠','belt',{south:20},500,[8],'들 수 있는 무게 +8'],
    boil:['끓는 띠','belt',{east:20},500,[1.5],'음용 후 1.5초간 평타 대상 +1 (6초마다)'],
    dealer:['약장수의 띠','belt',{north:20},500,[3],'군락 정리 시 물약 +3 · 정예 처치 시 +1'],
    // v2.45d 32부 작업 4: 행상 특화 무기(처음 값)
    brewClub:['약탕기 곤봉','herbClub',{east:8,south:8},400,[2,4],'음용 약기운 폭발 대상 +2 / +4 · 마실 때 약재 눈금 +1'],
    ironPestle:['무쇠테 대공이','giantPestle',{west:16},400,[.18,.30],'약병 투척·장판 피해 +18% / +30%'],
    jadeCenser:['비취 향로봉','censerFlail',{north:8,south:8},400,[.12,.20],'장판 위 적 둔화 12% / 20% · 향기 보급 회복 +4']
  },
  kindLabels:{
    greatsword:'양손검',sword:'한손검·방패',spear:'창',
    scatter:'산탄 석궁',heavybow:'중석궁',handbow:'손석궁·방패',
    waveStaff:'파동 지팡이',stormWand:'벼락봉·방패',vortexBook:'소용돌이 서',
    shield:'방패',armor:'갑옷',belt:'허리띠',
    herbClub:'약절구 곤봉·방패',giantPestle:'떡메 대공이',censerFlail:'백단 향로봉'
  },
  sectorColors:{east:'#72EFDD',west:'#FFD54F',north:'#8BE9FD',south:'#C77DFF'},
  specialCombat:{
    galeScatter:{move:[1.12,1.20],dur:[.9,1.2],arcBonus:[10,20],color:'#72EFDD'},
    stakeBow:{push:[.55,.75],shockRadius:1.6,shockDamage:.65,color:'#FFD54F'},
    frostBow:{slow:[.75,.60],killPowder:4,ringRadius:.95,color:'#8BE9FD'},
    boneStaff:{dur:[2.0,2.8],slow:[.75,.65],push:[.45,.70],color:'#72EFDD'},
    featherWand:{jump:3.4,reach:4.8,chainShare:.65,boltEvery:3,boltDamage:.80,boltStun:.5,color:'#FFE066'},
    sinewBook:{pull:.45,tickPull:.30,tickEvery:.45,tickDamage:.35,slow:.75,awakenScale:1.2,zoneCap:2,killsPerHeal:3,healHp:3,healMp:3,color:'#C77DFF'}
  }
};
// v2.26e 보스 지원(헬프): 같은 던전 보스에서 연달아 쓰러지면 같은 땅 다른 파티가 와서 한 방에 같이 들어간다(처음 값)
DATA.HELP_RAID = { fails: 2, open: 180, wait: 60, join: 600, parties: 2, near: 3, minRed: 10 };
// v2.29a D3a 장비 티어(던전 설정 tier). 1티어는 예전과 똑같다(필드 없음·난수 그대로). 처음 값 — 밸런스는 나중에.
DATA.GEAR_TIER_TABLE = {
  1:{prefix:'',baseBonus:0,optMul:1,saleMul:1,ashBonus:0},
  2:{prefix:'단련 ',baseBonus:3,optMul:1.25,saleMul:1.6,ashBonus:1},
  3:{prefix:'흑철 ',baseBonus:6,optMul:1.55,saleMul:2.5,ashBonus:2},
  4:{prefix:'고대 ',baseBonus:10,optMul:1.9,saleMul:4,ashBonus:4},
  5:{prefix:'백금 ',baseBonus:15,optMul:2.3,saleMul:6,ashBonus:6},   // v2.35d 새 땅(Lv41~54) 던전 · 안티 설계 처음 값
  6:{prefix:'흑요석 ',baseBonus:21,optMul:2.75,saleMul:8.5,ashBonus:9},   // v2.47a 쉼표
  7:{prefix:'심연 ',baseBonus:28,optMul:3.25,saleMul:11.5,ashBonus:13}   // v2.47a 칠흑의 마왕(35부 7-2 · 결정 ②) 처음 값
  // v2.42a 마왕성 외성(Lv55~60, 29부 7-1 · 주인 결정 ③) 처음 값
};
// v2.29c D3b(안티 지시서 2장) 던전 보스 특화 완제품: 마지막 층 보스가 [벼]·[빛]을 떨굴 때 일정 확률로 대장간 특수 효과가 붙는다.
// 풀은 대장간 레시피 키만 쓴다(새 효과 0). 던전마다 기사·석궁·마법사 무기 하나 이상 + 공용 갑옷/띠 하나 이상. 3~4티어 다섯 곳 합집합 = 17종 전부.
// 분지 1티어(cave·den·mine·crypt) 풀은 토벌 인장(D3b 나머지) 때 쓴다 — 지금은 2티어 이상만 굴린다(분지 난수 그대로). 처음 값
DATA.DUNGEON_SPECIAL = {
  minTier:2, minRank:2, score:24,
  chance:{boss:.18,caveBoss:.18,riskBoss:.30,raidBoss:.45,raidBossHi:.5,raidBossTop:.6},   // v2.30b 칼데라 50%·제단 60%   // v2.30a D4 레이드 보스 45%
  sealBonus:.15, sealTier1:.35,   // 토벌 인장 판: 2티어 이상은 +15%p, 분지 1티어는 인장 판에서만 35%
  pools:{
    cave:['wide','galeScatter','featherWand','boil'],
    den:['hunger','hook','galeScatter','sinewBook','roomy'],
    mine:['call','stakeBow','boneStaff','thick'],
    crypt:['pierce','frostBow','boneStaff','dealer'],
    steppe_camp:['wide','hook','galeScatter','featherWand','roomy','brewClub'],   // v2.45d 행상 특화 한 칸씩
    plateau_quarry:['call','ring','stakeBow','sinewBook','thick','ironPestle'],
    desert_pyramid:['hunger','pierce','galeScatter','featherWand','boil','brewClub'],
    canyon_gorge:['hook','pierce','stakeBow','sinewBook','roomy','ironPestle'],
    taiga_frostroot:['frost','wide','frostBow','boneStaff','thick','jadeCenser'],
    swamp_sunken:['hunger','call','stakeBow','sinewBook','dealer','jadeCenser'],
    ice_citadel:['frost','ring','frostBow','boneStaff','thick','jadeCenser'],
    jungle_temple:['wide','hunger','galeScatter','featherWand','boil','dealer','brewClub'],
    waste_smelter:['hook','call','stakeBow','galeScatter','boneStaff','thick','dealer','ironPestle'],   // v2.30a D4a 레이드
    volcano_caldera:['pierce','ring','stakeBow','sinewBook','boil','thick','roomy','ironPestle'],   // v2.30b D4b 레이드
    jungle_altar:['wide','hunger','frostBow','featherWand','boneStaff','dealer','boil','jadeCenser'],
    four_altar:['wide','hunger','frostBow','featherWand','boneStaff','dealer','boil','brewClub'],
    saltflat_mine:['wide','hunger','frostBow','featherWand','boneStaff','dealer','boil','jadeCenser'],
    monolith_vault:['pierce','ring','stakeBow','frostBow','boneStaff','sinewBook','thick','ironPestle'],   // v2.35f 천문 회랑
    skyridge_bastion:['wide','call','hook','galeScatter','featherWand','dealer','roomy','brewClub'],   // v2.35g 풍차 요새
    demon_outer:['wide','hunger','call','ring','stakeBow','boneStaff','thick','boil','jadeCenser'],   // v2.42a 마왕성 외성(29부 7-1)
    demon_throne:['pierce','ring','hunger','frostBow','sinewBook','boneStaff','thick','roomy','ironPestle']   // v2.47a 심연 왕좌(35부 7-2) 처음 값
  }
};
// v2.30a D4a 레이드(안티 D4 지시서, 주인 '추천대로' 12-15): 8~12명이 한 방. 백그라운드 작업자에서만(보기 화면은 혼자 쓰는 장면이라 못 들어감).
// 인장은 안 씀. 성공 10분·전멸 5분 쿨다운. 끝나면 원래 하던 일로. 레이드 장비는 ★(그 티어보다 조금 위). 처음 값
DATA.raidRules = key => ({...DATA.RAID_RULES, ...(window.CaveRooms?.config?.[key]?.raidRules || {})});   // v2.35b 레이드마다 덮어쓰는 규칙(필드 레이드 16명 등)
DATA.RAID_RULES = {minPlayers:8, maxPlayers:12, gatherSec:90, giveUpSec:1200, clearCd:600, wipeCd:300, hpPerExtra:.12, enrageSec:300, enrageMul:2, bossHpMul:30};   // v2.30b 10명이 보스를 4~7초에 녹여서(시험) 보스 체력 ×30 — 권장 레벨 10명 기준 2~3분 목표
DATA.RAID_GEAR_BONUS = {prefix:'★', baseBonus:4, optMul:1.15, saleMul:1.5, ashBonus:2};
// v2.31a D5a 본부 공방(안티 D5 제안서 4장, 주인 '추천대로' 12-15): 잿가루·레이드 재료를 본부 자재함(st.hqRes)에 모아 물약·주문서·장비로 빚는다. 처음 값
//   납품: 레이드 성공 때 본부 몫(모험가 개인 보상은 그대로) · 분해: 길드 창고 장비 → 잿가루(★는 재료 1 더)
//   제작 결과는 길드 창고로(보는 모험가는 마을 창고에서 꺼내 씀). 장비는 무기/방어구 중 고르고, 무기는 고른 직업 것
DATA.HQ_WORKSHOP = {
  cap:{ash:9999, mat:999},
  temper:{precisionAsh:{rough:4, forged:8, radiant:15}, precisionMat:1},   // v2.31c 정밀 재련(일반은 GEAR_TEMPER.costAsh 그대로)
  mats:{blackIron:'흑철', whiteSulfur:'유황', venomSap:'수액', starIron:'운석철', sealCore:DATA.LAND_MATS.sealCore.name, obsidianShard:'흑요석', siegeWedge:'공성쐐기', legionSeal:'군단인장', royalCrest:'친위휘장', abyssCore:'심연핵'},
  raidDeliver:{waste_smelter:{ash:10, blackIron:4}, volcano_caldera:{ash:14, whiteSulfur:4}, jungle_altar:{ash:18, venomSap:4}, four_altar:{ash:26, sealCore:5}, demon_outer:{ash:20, siegeWedge:2}, demon_wing_east:{ash:24, legionSeal:2}, demon_inner:{ash:26, royalCrest:2}, demon_throne:{ash:30, abyssCore:2}},   // v2.47a 35부 7-2 마왕성 납품
  salvage:{tier:[0,2,4,7,10,14,19,25], raid:2, perLevel:1, raidMat:1},
  recipes:[
    {id:'potions', name:'물약 50병', cost:{ash:6}, give:{item:'red', n:50}},
    {id:'scrolls', name:'주문서 5장', cost:{ash:12}, give:{scroll:5}},
    {id:'tier2', name:'2티어 장비', cost:{ash:18}, gear:{tier:2, table:'caveBoss'}},
    {id:'tier3', name:'3티어 장비', cost:{ash:30, blackIron:4}, gear:{tier:3, table:'caveBoss', special:.2, pool:'canyon_gorge'}, unlock:{raid:'waste_smelter', land:'waste'}},
    {id:'tier4', name:'4티어 장비', cost:{ash:45, whiteSulfur:4}, gear:{tier:4, table:'caveBoss', special:.25, pool:'ice_citadel'}, unlock:{raid:'volcano_caldera', land:'volcano'}},
    {id:'tier5', name:'5티어 장비', cost:{ash:65, starIron:4}, gear:{tier:5, table:'caveBoss', special:.28, pool:'monolith_vault'}, unlock:{land:'monolith'}},
    {id:'tier7', name:'7티어 심연 장비', cost:{ash:130, obsidianShard:16, abyssCore:2}, gear:{tier:7, table:'riskBoss', special:.45, pool:'demon_throne'}, unlock:{raid:'demon_throne', label:'칠흑의 마왕 1회 처치'}},   // v2.47a 35부 7-2 처음 값
    {id:'tier6', name:'6티어 흑요석 장비', cost:{ash:85, obsidianShard:8}, gear:{tier:6, table:'caveBoss', special:.3, pool:'demon_outer'}, unlock:{land:'iron_ridge'}},   // v2.42a 29부 7-1 처음 값
    {id:'raid_smelter', name:'용광로 ★ 장비', cost:{ash:40, blackIron:8}, gear:{tier:3, raid:'waste_smelter', table:'raidBoss', special:.4}, unlock:{raid:'waste_smelter'}},
    {id:'raid_caldera', name:'칼데라 ★ 장비', cost:{ash:55, whiteSulfur:8}, gear:{tier:4, raid:'volcano_caldera', table:'raidBossHi', special:.5}, unlock:{raid:'volcano_caldera'}},
    {id:'raid_altar', name:'제단 ★ 장비', cost:{ash:75, venomSap:8}, gear:{tier:4, raid:'jungle_altar', table:'raidBossTop', special:.6}, unlock:{raid:'jungle_altar'}},
    {id:'raid_four_altar', name:'사방 ★ 장비', cost:{ash:95, sealCore:8}, gear:{tier:5, raid:'four_altar', table:'raidBossTop', special:.65}, unlock:{raid:'four_altar'}},
    {id:'raid_demon_outer', name:'외성 ★ 장비', cost:{ash:110, obsidianShard:8, siegeWedge:4}, gear:{tier:6, raid:'demon_outer', table:'raidBossHi', special:.55}, unlock:{raid:'demon_outer'}},   // v2.42a 외성 문지기 군단장 1회 처치 뒤
    {id:'raid_demon_wing', name:'군단장 ★ 6티어 장비', cost:{ash:120, legionSeal:8, obsidianShard:12, siegeWedge:4}, gear:{tier:6, raid:'demon_wing_east', table:'raidBossTop', special:1}, unlock:{raid:'demon_wing_east', raids:['demon_wing_north','demon_wing_west','demon_wing_east','demon_wing_south'], label:'마왕성 날개 군단장 1회 처치'}},
    {id:'raid_demon_inner', name:'내성 친위 ★ 6티어 장비', cost:{ash:140, royalCrest:6, legionSeal:4, obsidianShard:16}, gear:{tier:6, raid:'demon_inner', table:'raidBossTop', special:1}, unlock:{raid:'demon_inner', label:'마왕성 내성 친위 기사단장 1회 처치'}},
    {id:'raid_demon_throne', name:'칠흑 마왕 ★ 7티어 장비', cost:{ash:180, abyssCore:5, royalCrest:4, legionSeal:4}, gear:{tier:7, raid:'demon_throne', table:'raidBossTop', special:1}, unlock:{raid:'demon_throne', label:'칠흑의 마왕 1회 처치'}}   // v2.47a 35부 7-2 처음 값
    // v2.46a 33부 7-1·결정 ③ 처음 값(공방은 금 대신 잿가루)   // v2.44a 31부 7-1 처음 값
  ]
};
// v2.30b D4b 레이드 보스 기믹(안티 지시서 2-3절 표). 기존 보스 부품(boss_parts.js)만 엮었다. 처음 값
//   용광로: 슬래그 고리(무작위 3곳 장판 폭발) · 호위 방패(맞을수록 깨지는 피해 반감 방패 → 풀리면 충격 고리)
//   칼데라: 균열 십자(보스 중심 4방향 직선) · 분출 기둥(3곳 터진 뒤 불씨 웅덩이)
//   제단: 포자 파동(보스 곁 안전 원만 빼고 넓게) · 제단 뿌리(3곳 지속 피해 장판, 이속 저하 없음)
(()=>{
  const P=(id,rest,...parts)=>({id,rest,parts:parts.map(x=>({cap:.12,...x}))});
  const slagRing=P('슬래그 고리',.8,{type:'impact',count:3,radius:1.7,warn:1.8,power:84});
  const slagPool=P('슬래그 웅덩이',.8,{type:'impact',count:3,radius:1.7,warn:1.6,power:80,linger:3,tickPower:3});
  const shieldAdds=P('용광로 방패',.6,{type:'shield',warn:12,hits:14,pass:.5,down:3,release:{type:'ring',inner:1.65,radius:5,warn:.9,power:92,cap:.12}});
  const smash=P('군주 내려찍기',.8,{type:'sweep',radius:2.9,warn:.85,power:86,parryable:true});
  const fissure=P('균열 십자',.8,{type:'lines',angles:[0,90,180,270],width:.85,warn:1.6,power:98});
  const fissureX=P('균열 엇십자',.8,{type:'lines',angles:[45,135,225,315],width:.85,warn:1.4,power:98});
  const vents=P('분출 기둥',.8,{type:'impact',count:3,radius:1.8,warn:1.4,power:92,linger:4,tickPower:4});
  const quake=P('흑요 짓밟기',.7,{type:'flurry',radius:3.2,warn:.9,beats:[0,.45,.9],power:150});
  const spore=P('포자 파동',.7,{type:'ring',inner:2.4,radius:9,warn:2,power:112});
  const roots=P('제단 뿌리',.8,{type:'impact',count:3,radius:1.6,warn:1.2,power:96,linger:5,tickPower:5});
  const thorns=P('가시 세 줄기',.8,{type:'lines',angles:[-25,0,25],aimed:true,width:.6,warn:.9,power:104});
  const sweep=P('가시왕 휩쓸기',.7,{type:'sweep',radius:3,warn:.85,power:100,parryable:true});
  // v2.42d 마왕성 외성 수문장 철갑 집행관(29부 6-2, 처음 값). 바닥 예고는 보라·청록만
  const gateSweep=P('집행의 사슬 반월추',.8,{type:'sweep',radius:4,warn:.85,power:168,cap:.16,parryable:true});
  const gateCross=P('교차 형틀 사슬선',.8,{type:'lines',angles:[0,90,180,270],width:.8,warn:.95,power:162,cap:.15},{type:'lines',angles:[45,135,225,315],width:.8,warn:.8,power:166,cap:.15});
  const gateWard=P('흑철 형장 결계',.9,{type:'shield',warn:9,hits:18,pass:.45,down:3,release:{type:'ring',inner:2.2,radius:7.5,warn:.9,power:188,cap:.2}});
  const gateFlurry=P('처형인의 지진추',.9,{type:'flurry',radius:3.3,warn:.75,beats:[0,.3,.6,.9],power:245,cap:.22},{type:'impact',count:3,radius:1.8,warn:1.1,power:158,linger:4,tickPower:12,cap:.15});
  DATA.MONSTERS.outerGateLord={...DATA.MONSTERS.chainEnforcer,name:'수문장 철갑 집행관',scale:.7};   // 무리 보스 배율 1.65에 곱한다 → 보통 집행자(.64)의 약 2배(29부 6-1)
  DATA.OUTER_GATE_PHASES=[{patterns:[gateSweep,gateCross]},{patterns:[gateWard,gateSweep,gateCross]},{patterns:[gateFlurry,gateWard,gateSweep]}];
  // v2.44c 31부 6절: 날개 군단장. 바닥 예고는 보라·청록만. 위력은 외성 수문장 눈금(31부 표의 62~82는 옛 눈금이라 수문장 비율로 옮김). 처음 값
  const boneLine=P('청백 검기',.8,{type:'lines',angles:[0],aimed:true,width:1.3,warn:1.3,power:170,cap:.15});
  const boneRing=P('뼈창 도넛진',.9,{type:'ring',inner:3.5,radius:8,warn:1.5,power:185,cap:.16});
  const boneCross=P('보라 단두 십자',.9,{type:'lines',angles:[0,90,180,270],width:1.3,warn:1.5,power:200,cap:.18});
  const bellRing=P('종소리 고리',.8,{type:'ring',inner:4.5,radius:8.5,warn:1.4,power:175,cap:.15});
  const bellLine=P('공명파',.8,{type:'lines',angles:[0],aimed:true,width:1.2,warn:1.2,power:165,cap:.14});
  const bellBurst=P('안팎 교차 파동',.9,{type:'ring',inner:0,radius:4.2,warn:1.5,power:185,cap:.16},{type:'ring',inner:4.5,radius:9,warn:1.5,power:185,cap:.16});
  const bellCross=P('흑마력 대십자',.9,{type:'lines',angles:[0,90,180,270],width:1.4,warn:1.3,power:205,cap:.18},{type:'impact',count:4,radius:1.8,warn:1.4,power:150,cap:.12});
  const ironRam=P('파성추 일격',.8,{type:'sweep',radius:6.5,warn:1.4,power:180,cap:.16,parryable:true},{type:'lines',angles:[0],aimed:true,width:1.5,warn:1.2,power:170,cap:.15});
  const ironQuake=P('청백 지진파',.9,{type:'ring',inner:0,radius:6,warn:1.6,power:190,cap:.17});
  const ironCross=P('지진 십자',.9,{type:'lines',angles:[0,90,180,270],width:1.3,warn:1.2,power:200,cap:.18},{type:'ring',inner:2,radius:7,warn:2.4,power:185,cap:.16});
  const clawSweep=P('발톱 휩쓸기',.8,{type:'sweep',radius:6,warn:1.25,power:175,cap:.15,parryable:true},{type:'lines',angles:[0],aimed:true,width:1.6,warn:1.1,power:180,cap:.16});
  const shardCross=P('보라 결정 산탄',.9,{type:'lines',angles:[0,90,180,270],width:1.1,warn:1.45,power:190,cap:.16},{type:'lines',angles:[45,135,225,315],width:1.1,warn:1.2,power:190,cap:.16});
  const shardNova=P('결정 대폭발',.9,{type:'ring',inner:0,radius:6.2,warn:1.65,power:215,cap:.2});
  DATA.MONSTERS.wingIronLord={...DATA.MONSTERS.ironBreaker,name:'병기창 총감 강철 파성장',scale:.8};   // v2.44d
  DATA.MONSTERS.abyssDevourer={...DATA.MONSTERS.blightBeast,name:'심연 포식수',scale:.95};   // v2.44d 코덱스 120 시트(31부 결정 ②: 256칸을 화면에서 키움)
  DATA.MONSTERS.wingBoneLord={...DATA.MONSTERS.boneArchduke,name:'백골 대공',scale:.78};
  DATA.MONSTERS.wingBellLord={...DATA.MONSTERS.hexBellringer,name:'흑마력 대종지기',scale:.8};
  DATA.DEMON_WING_PHASES={
    north:[{patterns:[boneLine,gateSweep]},{patterns:[boneRing,boneLine]},{patterns:[boneCross,boneRing,boneLine]}],
    east:[{patterns:[bellRing,bellLine]},{patterns:[bellBurst,bellLine]},{patterns:[bellCross,bellBurst,bellRing]}],
    west:[{patterns:[ironRam]},{patterns:[ironQuake,ironRam]},{patterns:[ironCross,ironQuake,ironRam]}],
    south:[{patterns:[clawSweep]},{patterns:[shardCross,clawSweep]},{patterns:[shardNova,shardCross,clawSweep]}],
  };
  // v2.46a 마왕성 4단계(33부, 주인 '추천대로' 12-18): 내성 회랑·친위 광장. 숫자는 처음 값(밸런스 나중)
  const OG=DATA.IRON_RIDGE_MONSTERS?.obsidianGuard || DATA.WASTE_MONSTERS?.obsidianGuard;   // 흑철 친위병(27부: 1.3배 + 물들이기, 새 시트 0장)
  DATA.MONSTERS.innerCaptainBlade={...OG,name:'검성 발카르',scale:(OG.scale||.64)*1.3/1.65,spd:2.1};
  DATA.MONSTERS.innerCaptainWard={...OG,name:'방패장 모르가',scale:(OG.scale||.64)*1.3/1.65,spd:1.75};
  // v2.47b 35부 6-1 칠흑의 마왕 1·2형태(코덱스 121·122 → field32, 256칸). 2형태는 같은 몹이 제자리에서 kind만 바뀜. 처음 값
  const IB=DATA.IRON_RIDGE_MONSTERS?.ironBreaker || DATA.MONSTERS.graveGiant;
  DATA.MONSTERS.demonKing={...IB,name:'칠흑의 마왕',material:'armor',deathSplit:null,tombSlam:null,scale:.58,spd:2.05,atk:92,def:32,bodySize:'l'};
  DATA.MONSTERS.demonKingP2={...DATA.MONSTERS.demonKing,name:'칠흑의 마왕 · 각성',scale:.62,spd:2.35,atk:104,def:26};
  DATA.DEMON_INNER={
    name:'마왕성 내성 회랑', level:63, w:52, h:48, cap:135,
    missing:{hp:.25,cut:.10,scrollFirst:2,scrollRepeat:1},   // 33부 결정 ①: 안 깬 날개 1곳마다
    hp:42000, solo:4, perExtra:.15, cutMax:.6,
    hits:{wheel:28,chain:20,core:16,turret:16,cart:10,ward:18}, resonance:45, regrow:.5,
    first:{royalCrest:3,legionSeal:2,shard:12,scroll:6,gold:1800,gear:2},
    repeat:{royalCrest:1,legionSeal:1,sealExtra:.5,shard:6,scroll:3,gold:950,gear:1,gearExtra:.4},
    midDrop:{orange:15,shard:2}, cart:{red:35,orange:12,southMul:1.5}, rage:.85, wardCut:.5,
    first36:36, wave:{every:7,n:10}, guards:46, addWave:28, adds:[.75,.5,.25],
    revive:{chance:.3,hp:.6,delay:6}, bolt:{every:9,n:4,r:2.4,warn:1.6,power:110,cap:.06}, poison:{every:1,power:12,cap:.025},
    shell:{every:5,warn:1.3,r:2,power:140,cap:.09,range:20},
    blade:[{kind:'lane',w:2.6,len:11,warn:1.35,cd:7.5,power:115},{kind:'circle',r:4.8,warn:1.3,cd:7,power:128},{kind:'donut',inner:2.8,r:7.2,warn:1.65,cd:8,power:145}],
    ward:[{kind:'circle',r:4.2,warn:1.5,cd:8.5,power:105,slow:.75},{kind:'cross',w:2.2,len:14,warn:1.6,cd:9.5,power:120},{kind:'donut',inner:2.8,r:7.2,warn:1.65,cd:8.5,power:145}],
    phaseAt:[.65,.30], hitCap:.16, militiaGold:500
  };
  // v2.47a 35부(마왕성 5단계, 주인 결정 2026-12-18 '추천대로'): 심연 왕좌의 방 · 칠흑의 마왕 2형태. 처음 값
  DATA.DEMON_THRONE={
    name:'심연 왕좌의 방', level:65, w:44, h:44, cap:120,
    missing:{hp:.25,cut:.10,scrollFirst:3,scrollRepeat:1},   // 안 깬 날개 1곳마다(감쇄 최대 40%)
    hp:110000, solo:4, perExtra:.15, cutMax:.4, morphAt:.45, morphSec:1.2, morphCut:.7, p2Taken:1.25, overheat:{sec:2.5,mul:1.5},
    phaseAt:[.75,.45,.15], hitCap:.18,
    hits:{core:12,cart:10}, cart:{red:40,orange:14,southMul:1.5},
    first:{abyssCore:3,royalCrest:3,legionSeal:3,shard:18,ash:25,scroll:10,gold:3200,xp:32000,gear:2},
    repeat:{abyssCore:1,coreExtra:.35,royalCrest:1,legionSeal:1,shard:10,ash:16,scroll:5,gold:1600,xp:18000,gear:1,gearExtra:.45},
    coreGold:300, carry:10,   // 결정 ③: 첫 토벌 영구 들 수 있는 무게 +10
    open:32, wave:{every:9,n:12}, last:44, militiaGold:500
  };
  // v2.49a 37부(마왕 이후 상위 난이도, 주인 결정 2026-12-18 '추천대로'): 심연 1~5단 · 주간 변주 · 7티어 다듬기. 전부 처음 값
  DATA.DEMON_ABYSS_TIER={
    max:5, retalStep:.15, hitCap:.42,   // 보복 역침공은 1+(단-1)×0.15만(결정 ③), 마왕성 보스·정예 단발 피해 상한 = 최대 체력 42%
    tiers:[null,
      {name:'심연 1단',hp:1.00,atk:1.00,pack:1.00,elite:0,  bless:1,curse:0,blessMul:1,  curseMul:1,   loot:1.00,gear7:0,   light:.65,star:.25},
      {name:'심연 2단',hp:1.35,atk:1.18,pack:1.15,elite:.03,bless:1,curse:1,blessMul:1,  curseMul:1,   loot:1.25,gear7:0,   light:.71,star:.40},
      {name:'심연 3단',hp:1.80,atk:1.38,pack:1.30,elite:.06,bless:1,curse:1,blessMul:1,  curseMul:1.25,loot:1.55,gear7:.20, light:.77,star:.60},
      {name:'심연 4단',hp:2.40,atk:1.62,pack:1.45,elite:.10,bless:1,curse:2,blessMul:1,  curseMul:1,   loot:1.90,gear7:.45, light:.83,star:.80},
      {name:'심연 5단',hp:3.20,atk:1.90,pack:1.60,elite:.15,bless:1,curse:2,blessMul:1.30,curseMul:1.25,loot:2.30,gear7:.75, light:.90,star:1.00}],
    // 왕좌 주간 첫 대보상 · 같은 주 반복 · 보복 수성(4-2절 표)
    throneFirst:[null,{gold:5000,scroll:8,core:3,gear:1},{gold:6500,scroll:10,core:4,gear:1},{gold:8200,scroll:12,core:6,gear:1},{gold:10200,scroll:15,core:8,gear:1,star:1},{gold:12500,scroll:18,core:11,gear:2,star:1,special:1}],
    throneRepeat:[null,{gold:1800,scroll:3,core:1},{gold:2300,scroll:4,core:1,coreExtra:.5},{gold:2900,scroll:5,core:2},{gold:3600,scroll:6,core:2,coreExtra:.5},{gold:4500,scroll:8,core:3}],
    retalReward:[null,{gold:1200,scroll:3,core:1},{gold:1500,scroll:4,core:1},{gold:1900,scroll:4,core:2},{gold:2400,scroll:5,core:2},{gold:3000,scroll:6,core:3}],
    autoStepWipes:2,   // v2.49e 자동 사냥: 마왕성에서 이만큼 잇달아 전멸하면 한 단 내림
    stageCore:{outer:[0,0,0,0,0,2],wing:[0,0,0,0,1,1],inner:[0,0,0,1,1,2]},   // 외성·날개·내성 주간 첫 보상에 더 얹는 심연 핵(단 1~5, 4-2절)
    unlockMsg:'👑 칠흑의 마왕 첫 토벌! 심연 2단과 주간 변주가 열렸다'
  };
  // 주간 변주: 마왕성 성안 6개 던전에만(본성 보복 역침공에는 안 건다). 색은 청록·보라·백금·황금만
  // v2.50a 39부 마왕 되기(주인 12-19 "추천대로"): 남는 사천왕 자리는 옛 친위 기사단장 NPC, 도전자는 떠돌이 용사단, 통치 중에도 바깥은 그대로(내 마왕성만 못 침)
DATA.DEMON_REIGN={
  title:'칠흑의 마왕', seats:['북천왕','서천왕','동천왕','남천왕'], npcName:'옛 친위 기사단장', challenger:'떠돌이 용사단',
  ascendMsg:'👑 왕좌에 앉았다 — 이번 주의 칠흑의 마왕', abdicateMsg:'왕관을 내려놓았다. 마왕성이 다시 공략 대상이 된다',
  blockMsg:'통치 중에는 내 마왕성을 칠 수 없다(퇴위하면 다시 열림)',
  // v2.50c ② 왕좌 지키기. 숫자는 처음 값(밸런스 나중 목록)
  defend:{ everySec:600, playerHp:3, playerAtk:1.5, openSec:3, heroHp:9000, heroAtk:70,
    heroes:[{kind:'knightWander',name:'떠돌이 용사단 · 방패기사',hp:1.3,atk:.9},{kind:'lancerWander',name:'떠돌이 용사단 · 창기사',hp:1.0,atk:1.1},{kind:'archerWander',name:'떠돌이 용사단 · 궁수',hp:.8,atk:1.15},{kind:'wizardWander',name:'떠돌이 용사단 · 마법사',hp:.75,atk:1.25}],
    squire:{kind:'knightSquire',name:'떠돌이 견습 용사',hp:.04,atk:.45,open:24,wave:10,every:12},
    npc:{rate:1.1,splash:3,ratio:.10},
    tribute:{gold:3000,abyssCore:1,legionSeal:2,perStreak:.10,streakCap:.5,tierMul:.25},
    winMsg:'떠돌이 용사단을 막아 냈다! 왕좌는 여전히 내 것',loseMsg:'떠돌이 용사단에게 왕좌를 빼앗겼다 — 퇴위' }
};
{ const OG2=DATA.IRON_RIDGE_MONSTERS?.obsidianGuard || DATA.WASTE_MONSTERS?.obsidianGuard || DATA.MONSTERS.graveGiant;   // v2.50c 떠돌이 용사단: 몹 이름이 knight·lancer·archer·wizard로 시작하면 영웅 그림을 쓴다
  for(const H of [...DATA.DEMON_REIGN.defend.heroes,DATA.DEMON_REIGN.defend.squire])DATA.MONSTERS[H.kind]={...OG2,name:H.name,deathSplit:null,tombSlam:null,material:'armor',spd:H.kind==='knightSquire'?2.0:2.3,bodySize:'m'}; }
// v2.51a 39부 ③ 침공 지휘(주인 12-19 "추천대로": 본성 모양 복사 · 마왕군 연출형 · 하루 1번). 처음 값
DATA.HUMAN_KEEP={ name:'인간 왕국 성', cap:130, gates:['east','north'], hits:{gate:36,keepGate:28,flag:20,turret:12},
  army:{n:136,every:1.5,hit:1,loss:2}, garrison:{yard:34,wave:10,every:14}, captains:2, captainHp:1.2, squireHp:1.0,
  reward:{gateGold:150,turretGold:60,gold:2800,legionSeal:3,royalCrest:1,shard:12,perStreak:.1,streakCap:.5},
  // v2.51b 성벽 위 포대(본성 주포대·문루 자리) · 노획 설비 반영: 포대 +2 · 가마솥 내성문 +20% · 기념비 용사 대장 +1
  // v2.51e 실전 마왕군: 내 편 무리 14(한 명이 군세 10), 체력 = 내 최대 체력 ×0.3, 공격 = 내 공격 ×0.45, 성문엔 한 번에 0.15타
  legion:{on:true,n:14,per:10,hpMul:.3,atkMul:.45,every:1.1,range:1.3,spd:3.1,sight:7,leash:9,rallyR:2.2,spacing:.9,gateReach:3.2,gateHit:.15},
  turrets:{n:2,trophyExtra:2,at:[[45,14],[45,21],[44,6],[44,28]],every:3.2,warn:1.1,r:2.2,frac:.05,range:13}, trophy:{furnaceGate:1.2} };
DATA.DEMON_REIGN.looks={knightWander:'knight',lancerWander:'lancer',archerWander:'archer',wizardWander:'wizard',knightSquire:'knight'};   // 영웅 그림을 빌려 씀
DATA.DEMON_WEEKLY_MODS={
    blessings:[
      {key:'boiling_blood',  name:'끓는 약기운',short:'✦끓는약',radius:2.6,targets:8,atk:.75,color:'#48e5e0'},
      {key:'chain_shatter',  name:'사슬 파쇄',  short:'✦파쇄파',radius:3.5,maxHp:.25,stun:.6,color:'#d8dce8'},
      {key:'haste_draught',  name:'질풍 진군',  short:'✦질풍군',move:.18,speed:.16},
      {key:'soul_harvest',   name:'혼백 수확',  short:'✦혼수확',every:12,heal:.10,blue:2,special:.15},
      {key:'breaker_might',  name:'공성 강타',  short:'✦공성타',bossDmg:.25,crit:.10},
      {key:'vanguard_chorus',name:'선봉 합창',  short:'✦선봉가',allyAtk:.30,allyTaken:.20}],
    curses:[
      {key:'endless_vanguard', group:'A',name:'검은 증원',short:'☠검은증원',reserve:.24,bossAddCut:.16},
      {key:'obsidian_captains',group:'A',name:'흑요석 친위',short:'☠친위대',elite:.08,blastRadius:2.2,blastWarn:1.1,blastHp:.14,color:'#8c52ff'},
      {key:'abyss_barrage',    group:'B',name:'심연 탄막',short:'☠심연탄',extraShots:1,reload:.15},
      {key:'echo_shock',       group:'B',name:'공명 여진',short:'☠여진파',radius:2.8,warn:1.2,dmg:.55,color:'#48e5e0'},
      {key:'frenzy_march',     group:'C',name:'광란 돌격',short:'☠광란군',move:.20,lowHp:.40,lowSpeed:.20},
      {key:'iron_oath',        group:'C',name:'강철 맹약',short:'☠강철막',shield:.14,breakRadius:2.5,breakStun:.5,color:'#d8dce8'}]
  };
  // 7티어 다듬기(파괴 강화는 그대로): 심연 정밀 뽑기 · 심연 극한 연마
  DATA.ABYSS_POLISH={
    roll:{ash:15,abyssCore:1}, polish:{ash:25,abyssCore:3,gold:1500}, topThirdAtTier:4, topThird:.65
  };
  // v2.48a 36부(마왕성 6단계, 주인 결정 2026-12-18 '추천으로'): 마왕군 보복 역침공 · 본성 노획 설비. 처음 값
  DATA.DEMON_RETALIATION={
    max:3, add:{wing:1,inner:1,throneFirst:2,throneRepeat:1},   // 날개·내성·왕좌를 깰 때 쌓는 칸(외성은 0)
    warn:12, perGate:68, captains:2, weakShare:.70,              // 예고 12초 · 문당 68마리 ×2문 + 대장 2 · 정복한 날개 방면 평시 침공 -30%
    skipLimit:3, skipPotionCap:40, losePotionCap:60, safeFloor:50, skipShare:.05, supplyCut:.5,   // 결정 ①: 무시 3판 → 자동 해소(가벼운 대가)
    reward:{abyssCore:1,legionSeal:2,shard:14,ash:18,tokens:12,scroll:6,gold:2400,streak:.1,gear:1},
    allWingsGates:['west','north'],
    mix:[['obsidianGuard',17],['abyssMage',10],['chainEnforcer',7],['retalBellringer',4]], vanguard:30, captainKinds:['retalCaptainBlade','retalCaptainBreaker']   // 문당 선봉(그 문 종족) 30 + 마왕군 38                               // 네 날개를 다 깬 뒤엔 마왕성을 마주 보는 서·북문
  };
  DATA.DEMON_TROPHIES={
    turret:{name:'노획 흑철 포대',unlock:'west',cost:{siegeWedge:8,legionSeal:4,obsidianShard:24,gold:2500},mul:1.25},
    furnace:{name:'심연 화로 가마솥',unlock:'south',cost:{legionSeal:6,royalCrest:3,obsidianShard:20,gold:2800},mul:1.20},
    monument:{name:'부러진 흑요석 왕관 기념비',unlock:'throne',cost:{abyssCore:4,royalCrest:4,legionSeal:4,tokens:15,gold:4000},guardMul:1.15,parties:1,hall:4,workers:1}
  };
  DATA.RAID_BOSS_PHASES={
    waste_smelter:[{patterns:[slagRing,smash]},{patterns:[shieldAdds,slagRing,smash]},{patterns:[slagPool,shieldAdds,smash]}],
    volcano_caldera:[{patterns:[fissure,quake]},{patterns:[vents,fissureX,quake]},{patterns:[fissure,vents,fissureX]}],
    jungle_altar:[{patterns:[spore,thorns]},{patterns:[roots,spore,sweep]},{patterns:[spore,roots,thorns,sweep]}],
  };
  // 필드 레이드 2차 첫 값. 성좌거신 처치 뒤 환초 개방.
  DATA.FIELD_RAID = {
    locked:'별빛 거석원 보스 천문대장 성좌거신 처치 뒤 열려요',
    needCamp:'별빛 거석원이나 사방봉인 환초 야영지를 찾은 파티만',
    opened:'거석원 남쪽 봉인 해협 항로와 잿빛 고원 동쪽 구름계단 산길이 열렸다. 사방봉인 환초와 구름마루 바람단구로 갈 수 있다.',
    drop:{normal:{gold:5.8,scroll:.085},elite:{gold:68,scroll:.6,material:.75,ash:1},room:{gold:0},chest:{gold:110,scroll:.75,ash:2},boss:{gold:1800,scroll:16,material:6,ash:18}},
    level:48,tier:5,bossHp:5.6,damage:[1.75,1.55,1.65],cap:.18,heavyCap:.22,wardFloor:.5,
    // 구름마루 몹이 없어도 동·서 수호자의 기병·방벽 그림을 쓸 수 있게 한다.
    looks:{galeRider:'orcrider',bastionWard:'ramcrew'},
    raidRules:{maxPlayers:16,clearCd:900},flashRadius:4,
    arena:{size:88,outer:38,ring:26,seal:11,camp:[-22,22],cap:160},
    sides:{
      east:{name:'질풍각 비류',kind:'galeRider',color:'#73edce',at:[1,0],escort:{fast:6,melee:10},scale:1.5,
        blessing:{name:'청풍의 축복',moveMul:.10,aspdMul:.10},reclaim:{name:'질풍 가속',intervalMul:.75,dmgMul:1.15}},
      west:{name:'철벽성 현무갑',kind:'bastionWard',color:'#ffd166',at:[-1,0],escort:{armor:10,bomb:6},scale:1.45,
        blessing:{name:'강철의 축복',defAdd:10,cutPct:8,shieldExtraHit:1},reclaim:{name:'강철 외피',wardMul:.65}},
      north:{name:'성좌안 천경',kind:'prismCaster',color:'#c77dff',at:[0,-1],escort:{shot:10,armor:6},scale:1.5,
        blessing:{name:'성좌의 축복',critAdd:10,rangeMul:.12},reclaim:{name:'성좌 과충전',dmgMul:1.25,capAdd:.05}},
      south:{name:'만생근 수풀어미',kind:'thornBrute',color:'#9be37a',at:[0,1],escort:{slime:12,giant:6},scale:1.4,brood:{every:11,n:5},
        blessing:{name:'만생의 축복',potMul:.20,killHealAdd:3},reclaim:{name:'만생 재생',regenPct:.006,regenCap:.25,extraAdds:{every:12,n:8}}},
    },
    order:['east','west','north','south'],
    guardHp:46, guardHpPerExtra:.05, halfAt:.5, halfAdds:12, leash:13, aggro:16,
    ward:.12, bossDamageMul:2.0, deferDamageCap:true,
    reviveSec:165, reviveHp:.5, reviveAdds:10,
    downGold:250, downRed:12, downOrange:2,
    remnant:{atHp:.35,count:2,stopRange:1.2,coreHp:8,coreHpPerExtra:.10,limitSec:35,breakRed:6,breakStun:1.5},
    boss:{name:'사방의 거신 태초왕',kind:'starColossus',scale:1.95,adds:24,secondAt:.70},
  };
  const RP=(id,rest,...parts)=>({id,rest,parts:parts.map(x=>({cap:DATA.FIELD_RAID.cap,...x}))});
  const gale=RP('청풍 왕복 유린',.8,{type:'return',warn:1.1,turnWarn:.35,length:11,width:1.1,speed:16,power:195});
  const whirl=RP('소용돌이 칼바람',.8,{type:'ring',inner:2,radius:7.5,warn:1.3,power:185});
  const bastion=RP('황금 철옹성',.6,{type:'shield',warn:10,hits:24,pass:.35,down:3.5,release:{type:'ring',inner:1.2,radius:6.5,warn:.9,power:215,cap:DATA.FIELD_RAID.heavyCap}});
  const anvil=RP('모루 3연속 대지진',.7,{type:'flurry',radius:3.4,warn:.95,beats:[0,.42,.84],power:265,cap:DATA.FIELD_RAID.heavyCap});
  const star8=RP('성좌 팔방 광선',.8,{type:'lines',angles:[0,45,90,135,180,225,270,315],width:.75,warn:1.45,power:202});
  const meteor=RP('운석 성단 폭격',.8,{type:'impact',count:3,radius:1.9,warn:1.35,power:188,linger:4,tickPower:14});
  const bloom=RP('신록 포자 장판',.8,{type:'impact',count:3,radius:1.8,warn:1.2,power:180,linger:4,tickPower:14});
  const thorn3=RP('가시 세 줄기',.8,{type:'lines',angles:[-25,0,25],aimed:true,width:.65,warn:.95,power:190});
  const titanCharge=RP('질풍 돌파 후 팔방 성좌선',.8,{type:'charge',warn:1.1,length:10,width:1.1,speed:16,power:205},{type:'lines',angles:[0,45,90,135,180,225,270,315],width:.75,warn:1.35,power:210});
  const titanRing=RP('성운 도넛 파동',.7,{type:'ring',inner:2.6,radius:10,warn:1.75,power:202},{type:'sweep',radius:3.4,warn:.85,power:196,parryable:true});
  const titanShield=RP('태초 철옹성',.6,{type:'shield',warn:12,hits:32,pass:.45,down:4,release:{type:'ring',inner:1.4,radius:11,warn:1,power:240,cap:DATA.FIELD_RAID.heavyCap}});
  const titanSpores=RP('포자 성단',.8,{type:'impact',count:4,radius:2,warn:1.25,power:186,linger:5,tickPower:16});
  const titanStomp=RP('개벽 4연속 짓밟기',.7,{type:'flurry',radius:3.8,warn:.95,beats:[0,.4,.8,1.2],power:305,cap:DATA.FIELD_RAID.heavyCap});
  const titanAll=RP('사방 개벽 3연격',.7,{type:'lines',angles:[0,45,90,135,180,225,270,315],width:.8,warn:1.25,power:216},{type:'return',warn:1,turnWarn:.35,length:12,width:1.1,speed:16,power:212},{type:'ring',inner:2.5,radius:11,warn:1.45,power:225});

  DATA.FIELD_RAID.phases={
    altar_east:[{patterns:[gale,whirl]},{patterns:[whirl,gale]},{patterns:[gale,whirl,gale]}],
    altar_west:[{patterns:[anvil,bastion]},{patterns:[bastion,anvil]},{patterns:[anvil,bastion,anvil]}],
    altar_north:[{patterns:[star8,meteor]},{patterns:[meteor,star8]},{patterns:[star8,meteor,star8]}],
    altar_south:[{patterns:[bloom,thorn3]},{patterns:[thorn3,bloom]},{patterns:[bloom,thorn3,bloom]}],
    four_altar:[{patterns:[titanCharge,titanRing]},{patterns:[titanShield,titanSpores,titanStomp]},{patterns:[titanAll,titanSpores,titanStomp]}],
  };
  Object.assign(DATA.RAID_BOSS_PHASES,DATA.FIELD_RAID.phases);
})();
// v2.29d D3b 토벌 인장(안티 지시서 3장, 주인 '추천대로' 12-15): 모험가마다 p.res.dungeonSeal(상한 30).
// 던전 판을 새로 열 때 들어가는 모험가가 1장 자동으로 쓴다(자동 사냥은 2티어 이상 던전에서만). 0장이면 그냥 무료 판.
// 인장 판: 골드·주문서 ×1.5, 보스 장비는 위험 문 보스 표(riskBoss), 특화 확률 +15%p, 분지 1티어도 특화(35%).
// 몹 물량 +25%는 세 던전 엔진(방 계획·심층·광역)의 정리 조건을 건드려서 이번엔 뺐다. 처음 값
DATA.DUNGEON_SEAL = {name:'토벌 인장', cap:30, autoMinTier:2, campChance:.35, defenseWin:1,
  craft:{gold:350,ash:6,scroll:1}, goldMul:1.5, scrollMul:1.5};
DATA.GEAR_GRADE = {
  rough:{rank:1,name:'거친',tag:'[거]',color:'#D8DEE9',mult:1,min:0,slots:1,ash:1,sale:15,ground:45,seconds:2.8,beam:14,pitch:420},
  forged:{rank:2,name:'벼린',tag:'[벼]',color:'#50FA7B',mult:1.1,min:1,slots:2,ash:3,sale:45,ground:90,seconds:4,beam:24,pitch:560},
  radiant:{rank:3,name:'빛나는',tag:'[빛]',color:'#C77DFF',mult:1.25,min:2,slots:3,ash:8,sale:120,ground:Infinity,seconds:6,beam:36,pitch:840}
};
// Each range is inclusive. Slots use the same keys as the equipment screen.
DATA.GEAR_OPTIONS = {
  atk:['공격력','공',['weapon','belt'],[[1,2],[2,3],[3,4]]],
  def:['방어력','방',['shield','armor'],[[1,1],[1,2],[2,3]]],
  hp:['최대 체력','체',['shield','armor','belt'],[[6,14],[12,20],[18,24]]],
  str:['힘','힘',['weapon','armor','belt'],[[1,1],[1,2],[2,3]]],
  speed:['공격 속도','속',['weapon','belt'],[[4,7],[6,10],[9,12]]],
  multi:['다수 타격 수','다',['weapon'],[[1,1],[1,1],[1,2]]],
  range:['공격 범위','범',['weapon'],[[6,9],[8,12],[11,15]]],
  reduce:['받는 피해 감소','감',['shield','armor'],[[1,1],[1,1],[1,2]]],
  block:['방패 막기 확률','막',['shield'],[[5,8],[7,10],[9,12]]],
  reflect:['피격 반격 피해','반',['shield','armor'],[[2,3],[3,5],[5,6]]],
  potion:['물약 회복량','약',['armor','belt'],[[1,1],[1,1],[1,2]]],
  siphon:['처치 회복','흡',['weapon','armor'],[[1,1],[1,1],[2,2]]],
  move:['이동 속도','이',['armor','belt'],[[4,6],[6,8],[8,10]]],
  weight:['가방 무게 한도','무',['armor','belt'],[[3,4],[4,6],[6,7]]]
};
DATA.GEAR_SCORE={atk:10,def:12,reduce:22,potion:20,multi:18,siphon:15,str:12,speed:2.5,block:2.5,range:2,move:2,reflect:4,hp:1.2,weight:3};
DATA.GEAR_DROP={'demon_throne.throneFirst':[0,0,1],'demon_throne.throneWin':[0,.55,.45],'demon_inner.wingWin':[0,.7,.3],   // v2.47c 35부 6-3: 첫 토벌 1점 [빛] 확정 + [벼]55/[빛]45 · 내성도 표가 없어 빠지던 것
  'demon_outer.outerFirst':[0,0,1],'demon_wing_north.wingWin':[0,.7,.3],'demon_wing_west.wingWin':[0,.7,.3],'demon_wing_east.wingWin':[0,.7,.3],'demon_wing_south.wingWin':[0,.7,.3],   // v2.44b 31부 6절 군단장 [빛] 30%·[연마] 70%
  'demon_outer.outerRepeat':[0,.6,.4],'demon_outer.outerExtra':[0,.6,.4],   // v2.42d 외성 수문장(29부 6-4) 처음 값
  squad:[.068,.011,.001],camp:[.18,.055,.015],fieldElite:[.135,.05,.015],
  normal:[.0024,.0005,.0001],elite:[.10,.04,.01],chest:[.15,.08,.02],boss:[.55,.35,.10]};
// Drop chance and conditional grade weights for the two regional dungeons.
for(const [dungeon,elite,shift] of [['mine',.18,.04],['crypt',.20,.09]]){
  const row=(chance,rough,bright)=>[chance*(rough-shift),chance*(1-rough-bright),chance*(bright+shift)];
  const rows={normal:row(.003,.85,.01),elite:row(elite,.50,.07),chest:row(.25,.50,.07),
    trap:row(.35,.40,.08),caveBoss:row(1,.30,.12)};
  for(const [source,odds] of Object.entries(rows))DATA.GEAR_DROP[dungeon+'.'+source]=odds;
}
DATA.GEAR_ASH={cost:15,gold:100,forged:.8,perLevel:2,base:1,salePerLevel:15,leap:.2,leapMax:5,dev:30,
  modes:['꺼짐','거친만','벼린 이하'],threshold:.03,cycle:['greatsword','spear','sword'],scroll:{camp:.15,elite:.10},kills:3};
DATA.GEAR_TEMPER={
  costAsh:{rough:2,forged:5,radiant:10}
};
DATA.CROSSBOW = {
  hp:.80, atk:.95, move:1.05, close:2, shield:.80,
  heat:{max:100,shot:8,hurt:6,grace:1.5,cooling:25,speed:.0035,guard:.0015,every:5,radius:1.8,damage:.8},
  weapons:{
    scatter:{name:'산탄 석궁',mark:'∨',color:'#f2d376',range:4.5,count:5,arc:50,hits:1,width:.28,gap:.55,damage:.38,weight:3},
    heavybow:{name:'중석궁',mark:'↠',color:'#bdeaff',range:6.5,count:1,arc:0,hits:8,width:.4,gap:.75,damage:1.45,weight:2.5},
    handbow:{name:'손석궁',mark:'◈',color:'#a3dbdf',range:5,count:1,arc:0,hits:1,width:.28,gap:.35,damage:.65,weight:1.5,push:.25}
  },
  net:{name:'철갑 산탄망',cd:5,range:3.5,arc:70,damage:1.5,push:1.5,slow:.6,time:2.5},
  barrel:{name:'폭약 말뚝통',cd:8,offset:.5,fuse:.5,contact:.6,range:3,damage:2.6,heat:40}
};
// Keep the original class table for legacy fights and guild simulations.
DATA.CROSSBOW.hero={...DATA.CLASSES.crossbow,spd:DATA.CLASSES.knight.spd*DATA.CROSSBOW.move,
  desc:'멈춰 서서 석궁을 연사한다. 쏘거나 맞을 때 연사열이 오른다.'};
for(const key of ['base','grow']){
  DATA.CROSSBOW.hero[key]={...DATA.CLASSES.crossbow[key]};
  for(const stat of ['hp','atk']) DATA.CROSSBOW.hero[key][stat]=DATA.CLASSES.knight[key][stat]*DATA.CROSSBOW[stat];
}
DATA.WIZARD={
  hp:.70, atk:.90, close:2, sample:16, crowd:3, rangeBonus:1.2, multiPower:.05,
  mana:{base:120,level:16,combat:4.5,rest:10,recent:3,bareDamage:.70,bareGap:1.10},
  blue:{mp:24,bonus:4,w:.10,price:4,pack:180,auto:.35,every:.60,dual:.65,gap:.15,share:.60,kills:4},
  shield:{share:.60,cost:.8,wand:.80},
  charge:{max:100,cast:10,bare:3,hurt:5,drink:12,speed:.003,guard:.0015,grace:2.5,cool:12,
    every:3,gap:1,radius:3,cap:10,damage:.95},
  weapons:{
    waveStaff:{name:'파동 지팡이',range:4.0,cap:12,gap:.56,mp:6,damage:1.22,inner:1.25,weight:3},
    vortexBook:{name:'소용돌이 마법서',range:5.5,radius:2.6,cap:12,gap:.82,mp:8,damage:.56,tick:.32,ticks:6,zones:2,slow:.75,weight:2.5},
    stormWand:{name:'벼락 마법봉',range:6.0,jump:3,cap:7,gap:.38,mp:3,damage:.88,residual:.15,stagger:.2,weight:1.5}
  },
  frost:{name:'서리 충격파',cd:5.5,radius:3.5,cap:14,damage:1.4,push:1.4,time:3,slow:.55},
  storm:{name:'벼락 낙뢰진',cd:9,range:3.5,radius:3.4,cap:15,mp:12,pull:.8,delay:.18,damage:2.7,charge:35}
};
{
  const rules=DATA.WIZARD,knight=DATA.CLASSES.knight;
  const hero=rules.hero={...DATA.CLASSES.wizard,spd:knight.spd,potionMana:0,
    desc:'무리 가운데 멈춰 광역 주문을 쓴다. 파란 물약으로 보호막과 과충전을 채운다.'};
  for(const key of ['base','grow']) hero[key]={...DATA.CLASSES.wizard[key],hp:knight[key].hp*rules.hp,atk:knight[key].atk*rules.atk,
    mp:rules.mana.level+(key==='base'?rules.mana.base:0)};
}
// v2.35a 소환 법사(백골 군단장) 부활 1차 — 안티 설계 docs/design/설계_소환법사_부활_안티.md(수치는 첫 값)
DATA.MAGE={
  hp:.78, atk:.86, rangeBonus:1.15,
  mana:{base:110,level:14,combat:4.5,rest:10},
  resonance:{hurtDur:3.5,hurtAspd:1.25,hurtNextMult:1.35,drinkDur:4,drinkHealPct:.35,drinkDmg:1.20,drinkMove:1.25},
  summon:{
    soloCap:4, partyCap:3 /* v2.35c 2→3: 파티원일 때 몫 11~14% → 17~23%(법사 수준) */, worldCap:6, partyConsolidate:.22, consolidateMax:1.65, minKeepSolo:2, minKeepParty:1,
    life:28, giantLife:18, leash:8.5, returnDist:10.5, spawnRadius:1.15, orbitRadius:1.3, spacing:.55,
    bossPierce:5, bossAoeCap:.40, giantBossAoeCap:.30,
    deathBurst:{r:1.5,giantR:2.0,damage:.55,giantDamage:.90,cap:5,slow:.75,slowTime:1.2},
    kinds:{
      guard:{name:'해골 방패창병',unit:'skelSoldier',hpMul:.45,atkMul:.56,every:.95,spd:4.3,range:1.35,cleave:2,cleaveShare:.70,front:2},
      archer:{name:'해골 궁수',unit:'skelarcher',hpMul:.32,atkMul:.64,every:1.05,spd:3.9,range:4.8,pierceEvery:2,pierceCap:2,front:0},
      giant:{name:'백골 거신병',unit:'graveGiant',hpMul:.90,atkMul:1.05,every:1.25,spd:3.8,range:1.65,splashR:1.5,splashCap:4,stagger:.15,front:3,scale:.78}
    }
  },
  weapons:{
    oathGrimoire:{name:'서약의 백골서',range:4.8,cap:3,gap:.46,mp:4,damage:.62,weight:1.5,mix:['guard','guard','archer','guard']},
    legionCodex:{name:'군단 묘비록',range:5.2,cap:5,gap:.54,mp:6,damage:.56,extraCap:1,weight:2.5,mix:['guard','archer','guard','archer','guard']},
    soulBellBook:{name:'초혼 명패서',range:4.2,cap:4,gap:.50,mp:5,damage:.68,skelMult:1.15,weight:3,mix:['guard','guard','guard','archer']}
  }
};
{
  const rules=DATA.MAGE,knight=DATA.CLASSES.knight;
  const hero=rules.hero={...DATA.CLASSES.mage,spd:knight.spd,potionMana:0,
    desc:'백골 분대를 거느리고 전선 바로 뒤에서 지휘한다. 맞거나 물약을 마시면 군단이 광폭해진다.'};
  for(const key of ['base','grow']) hero[key]={...DATA.CLASSES.mage[key],hp:knight[key].hp*rules.hp,atk:knight[key].atk*rules.atk,
    mp:rules.mana.level+(key==='base'?rules.mana.base:0)};
}
// v2.43a 30부 소환 법사 레벨별 소환수(6구간, 주인 결정 2026-12-18: 여러 종족 정예를 영혼색으로, 상한 3→4→5기, 폭발병 3타 자폭). 처음 값
{
  const S=(name,base,hpMul,atkMul,every,range,front,extra={})=>({name,base,hpMul,atkMul,every,range,front,...extra});
  const G=(name,base,hpMul,atkMul,every,range,front,cleave=2,x={})=>S(name,base,hpMul,atkMul,every,range,front,{spd:4.3,cleave,cleaveShare:.70,...x});
  const A=(name,base,hpMul,atkMul,every,range,pierceCap=2,x={})=>S(name,base,hpMul,atkMul,every,range,0,{spd:3.9,pierceEvery:2,pierceCap,...x});
  const B=(name,base,hpMul,atkMul,every,boom,front=1,x={})=>S(name,base,hpMul,atkMul,every,1.3,front,{spd:4.6,hits:3,boom,...x});
  const J=(name,base,hpMul,atkMul,every,range,front,splashR,splashCap,scale,x={})=>S(name,base,hpMul,atkMul,every,range,front,{spd:3.8,splashR,splashCap,stagger:.15,scale,...x});
  DATA.MAGE.tiers=[
    {tier:1,from:1,title:'초혼 해골 패거리',soloCap:3,partyCap:2,notice:'',
      kinds:{guard:G('초혼 해골병','skeleton',.44,.54,.95,1.30,2),giant:J('초혼 해골 투사','skelSoldier',.88,.98,1.20,1.55,3,1.5,4,1.18)}},
    {tier:2,from:10,title:'백골 정규 분대',soloCap:4,partyCap:3,notice:'무덤 군단 2단계! 백골 방패창병·궁수·혼불 폭탄병 합류 (최대 4기)',
      kinds:{guard:G('백골 방패창병','skelSoldier',.48,.58,.95,1.35,2),archer:A('백골 궁수','skelarcher',.34,.65,1.02,4.8),
        burst:B('혼불 폭탄병','bomber',.30,.42,.72,{mult:1.15,r:2.2,cap:6}),giant:J('백골 선봉장','skelSoldier',.95,1.08,1.20,1.60,3,1.5,4,1.24)}},
    {tier:3,from:20,title:'무덤 영혼 군단',soloCap:4,partyCap:3,notice:'무덤 군단 3단계! 비취 영혼 창병·망령 술사·영혼 단지·거신병 해금',
      kinds:{guard:G('비취 영혼 창병','orcSpear',.52,.62,.92,1.50,2),archer:A('청혼 망령 술사','wraithCaster',.36,.70,1.00,5.0),
        burst:B('비취 영혼 단지','soulJar',.34,.45,.72,{mult:1.28,r:2.4,cap:6,slow:.7}),giant:J('백골 거신병','graveGiant',1.02,1.15,1.22,1.65,3,1.6,4,.80)}},
    {tier:4,from:30,title:'서리 철갑 망자단',soloCap:5,partyCap:3,notice:'무덤 군단 4단계! 서리 철갑 방패병·투창 사수·빙결 미라 합류 (최대 5기)',
      kinds:{guard:G('서리 철갑 방패병','ironShielder',.57,.65,.92,1.45,3,2,{scale:.86}),archer:A('청빙 투창 사수','marshJavelineer',.39,.74,.98,5.0,3,{scale:.84}),
        burst:B('빙결 봉인 미라','mummy',.37,.48,.70,{mult:1.36,r:2.4,cap:7,slow:.7}),giant:J('만년설 고대 거인','frostTroll',1.10,1.22,1.20,1.75,4,1.7,5,.84)}},
    {tier:5,from:40,title:'성좌 청동 기갑단',soloCap:5,partyCap:3,notice:'무덤 군단 5단계! 백금 청동 파수병·성좌 광선 술사·자력 폭뢰구 강림',
      kinds:{guard:G('백금 청동 파수병','bronzeSentinel',.62,.70,.90,1.50,3,3,{scale:.85}),archer:A('성좌 광선 술사','prismCaster',.42,.78,.96,5.2,2,{pierceEvery:1}),
        burst:B('백금 자력 폭뢰구','lodestoneOrb',.40,.50,.68,{mult:1.44,r:2.6,cap:7,pull:.6}),giant:J('성좌 거석 파수장','wreckBrute',1.18,1.28,1.18,1.80,4,1.8,5,.86)}},
    {tier:6,from:50,title:'심연 백골 대공군',soloCap:5,partyCap:3,notice:'무덤 군단 최종 각성! 심연 영혼 마수·마도사·종지기와 백골 대공 강림',
      kinds:{guard:G('백금 영혼 마수','blightBeast',.66,.75,.88,1.55,3,3,{scale:.82}),archer:A('창백 심연 마도사','abyssMage',.45,.84,.94,5.4,2,{pierceEvery:1}),
        burst:B('청혼 파동 종지기','hexBellringer',.44,.55,.72,{mult:1.55,r:2.8,cap:8,stun:.35},2,{scale:.82}),giant:J('백골 대공','boneArchduke',1.26,1.35,1.15,1.95,4,2.0,5,.88,{stagger:.25})}},
  ];
  for(const t of DATA.MAGE.tiers)for(const [role,k] of Object.entries(t.kinds))k.unit='sum_t'+t.tier+'_'+role;
  DATA.MAGE.summon.worldCap=8;
  Object.assign(DATA.MAGE.weapons.oathGrimoire,{mix:['guard','archer','guard','burst','guard']});
  Object.assign(DATA.MAGE.weapons.legionCodex,{mix:['guard','archer','burst','archer','guard','burst']});
  Object.assign(DATA.MAGE.weapons.soulBellBook,{mix:['guard','guard','burst','archer','guard']});
  DATA.mageSummonTier=lv=>{const T=DATA.MAGE.tiers;let t=T[0];for(const x of T)if((lv|0)>=x.from)t=x;return t;};
  // 1구간은 해골병 무리(궁수·폭발 자리도 해골병)
  DATA.mageSummonSpec=(lv,kind)=>{const t=DATA.mageSummonTier(lv);return t.kinds[kind] || t.kinds.guard;};
  DATA.mageBossPierce=lv=>5+Math.floor((lv|0)/6);
}
// v2.45a 32부 행상(약장수) 두 단추. 옛 CLASSES.peddler(수레·달이기)는 그대로 두고 새 몸체 DATA.PEDDLER.hero를 따로 만든다. 처음 값
DATA.PEDDLER={
  hp:.92, atk:.94, spd:3.45, goldBonus:.12, campRedBonus:2,
  weapons:{
    herbClub:{name:'약절구 곤봉',weight:1.5,healMul:1.15},
    giantPestle:{name:'떡메 대공이',weight:3,splashMul:1.2},
    censerFlail:{name:'백단 향로봉',weight:2.5,zoneBonus:1,scentR:6,scentShare:.48}
  },
  // 주인 결정 ①: 수레는 보기용으로 뒤따르고, 옛 등짐 약선반 혜택을 수레 혜택으로(무게 +12/+20/+30, 물약 5/4/3병마다 무료 음용 1회)
  cart:{fromLv:[1,20,40],carry:[12,20,30],freeEvery:[5,4,3]},
  scent:{r:4.5,share:.35},   // 주인 결정 ③: 마신 물약의 35%를 4.5칸 안 다친 파티원에게 바로(향로봉 6칸·48%)
  brew:{blast:{r:2.2,cap:6,damage:.9},charge:5},   // 주인 결정 ②: 실제로 마실 때 둘레 약기운 폭발. 4타 약재 눈금 5 = 무료 음용 1회
  toss:{r:4.2,splash:1.4,mult:.55,twoAt:20}
};
DATA.PEDDLER.hero={...DATA.CLASSES.peddler,spd:DATA.PEDDLER.spd,range:1.85,
  desc:'약병을 던지고 절구공이로 내려찍는 앞줄 약장수. 마실 때마다 약기운이 터지고 곁의 동료를 함께 살린다.'};
for(const key of ['base','grow']){
  DATA.PEDDLER.hero[key]={...DATA.CLASSES.peddler[key]};
  for(const stat of ['hp','atk']) DATA.PEDDLER.hero[key][stat]=DATA.CLASSES.knight[key][stat]*DATA.PEDDLER[stat];
}
DATA.PEDDLER.cartTier=lv=>{const C=DATA.PEDDLER.cart;let i=0;C.fromLv.forEach((v,k)=>{if((lv|0)>=v)i=k;});return i;};
window.KnightGear=(()=>{
  const C=DATA.KNIGHT_GEAR, slots=['weapon','shield','armor','belt'];
  const weapons={archer:['longbow'],knight:C.weaponKinds,crossbow:Object.keys(DATA.CROSSBOW.weapons),wizard:Object.keys(DATA.WIZARD.weapons),mage:Object.keys(DATA.MAGE.weapons),peddler:Object.keys(DATA.PEDDLER.weapons)};   // v2.45a 행상
  const supported=p=>!!weapons[p?.cls];
  const weaponKinds=p=>weapons[p.cls];
  const shared=['shield','armor','belt'];
  const knightKinds=Object.keys(C.names);
  const kindsFor=p=>p.cls==='knight'?knightKinds:[...weaponKinds(p),...shared];
  const oneHand=kind=>kind==='sword' || kind==='handbow' || kind==='stormWand' || kind==='oathGrimoire' || kind==='herbClub';
  for(const [key,w] of Object.entries({longbow:{name:'장궁',weight:2},...DATA.CROSSBOW.weapons,...DATA.WIZARD.weapons,...DATA.MAGE.weapons,...DATA.PEDDLER.weapons})){
    C.names[key]=w.name;C.prices[key]=30;C.bagWeights[key]=w.weight;
  }
  const slotOf=kind=>kind==='longbow' || C.weaponKinds.includes(kind) || (weapons.crossbow.includes(kind) || weapons.wizard.includes(kind) || weapons.mage.includes(kind) || weapons.peddler.includes(kind))?'weapon':kind;
  const basicOnly=p=>p.cls==='knight' && !!p.gear && (!p.gear.weapon || p.gear.weapon.kind==='sword' && !p.gear.shield);
  const raidTiers={};   // v2.30a 레이드 장비 ★: 티어 표에 레이드 덤을 얹은 표(티어마다 하나)
  const TIER=it=>{
    const t=DATA.GEAR_TIER_TABLE[it?.tier]||DATA.GEAR_TIER_TABLE[1],R=DATA.RAID_GEAR_BONUS;
    if(it?.raid!==1 || !R) return t;
    return raidTiers[it.tier|0] ||= {prefix:R.prefix+t.prefix,baseBonus:t.baseBonus+R.baseBonus,optMul:t.optMul*R.optMul,saleMul:t.saleMul*R.saleMul,ashBonus:t.ashBonus+R.ashBonus};
  };
  const tierValue=(it,v)=>it?.tier>1 || it?.raid===1?Math.max(1,Math.round(v*TIER(it).optMul)):v;   // v2.29a 상위 티어 옵션 값
  const name=item=>item.grade?DATA.GEAR_GRADE[item.grade].tag+' '+TIER(item).prefix+(item.special && C.recipes[item.special]?C.recipes[item.special][0]:item.kind==='belt'?'허리띠':C.names[item.kind].replace(/^(기본 |가죽 )/,'')):item.cracked?'금이 간 탈옥 검':C.recipes[item.special]?.[0] || C.names[item.kind];
  const full='가방이 가득 찼다';
  function item(p,kind,lv=0,special=null) {
    return {id:(p.gearOwner || p.id)+(p.cls==='crossbow'?'-bow-':'-')+(++p.gearSerial),kind,lv,special,grade:null,options:[],locked:false,star:false,origin:''};
  }
  const grades=Object.keys(DATA.GEAR_GRADE), A=DATA.GEAR_ASH;
  function generate(p,w,grade,kind=kindsFor(p)[Math.floor(w.rng()*kindsFor(p).length)],tier=1,raid=false) {
    const g=DATA.GEAR_GRADE[grade],it=item(p,kind);
    it.grade=grade;
    if(tier>1 && DATA.GEAR_TIER_TABLE[tier]) it.tier=tier;   // v2.29a 1티어는 필드를 안 붙인다(옛 저장·검사와 같게)
    if(raid) it.raid=1;   // v2.30a 레이드 ★(옵션 굴리기 전에)
    const pool=Object.keys(DATA.GEAR_OPTIONS).filter(k=>DATA.GEAR_OPTIONS[k][2].includes(slotOf(kind)));
    while(it.options.length<g.slots) {
      const [key]=pool.splice(Math.floor(w.rng()*pool.length),1);
      const [low,high]=DATA.GEAR_OPTIONS[key][3][g.rank-1];
      it.options.push({key,value:tierValue(it,low+Math.floor(w.rng()*(high-low+1)))});
    }
    return it;
  }
  function roll(w,source) {
    const region=w.horde?.cave?.dungeon;
    const odds=DATA.GEAR_DROP[region+'.'+source] || DATA.DUNGEON_DROP_GRADE_TABLE?.[region+'.'+source] || DATA.GEAR_DROP[source] || DATA.DUNGEON_DROP_GRADE_TABLE?.[source];
    if(!odds) return null;
    let sample=w.rng();
    for(let i=0;i<odds.length;i++) {sample-=odds[i];if(sample<0) return grades[i];}
    return null;
  }
  function base(it,value) {
    const g=DATA.GEAR_GRADE[it?.grade];
    return (g?Math.max(value+g.min,Math.round(value*g.mult)):value)+TIER(it).baseBonus;
  }
  function statAt(it,lv=it?.lv || 0) {
    if(!it) return 0;
    const slot=slotOf(it.kind),weapon=slot==='weapon';
    const value=base(it,DATA.GEAR[weapon?'weapon':'armor'].base);
    return value+DATA.GEAR.slotBonus(slot,lv);
  }
  function stat(it) {
    return statAt(it,it?.lv || 0);
  }
  // v2.17 대장간 각인은 직업과 상관없이 장비 칸에 붙는다.
  function engraveBonus(p,key) {
    let n=0;
    for(const slot of ['weapon','armor']) {
      const id=p?.engrave?.[slot];
      if(id && p.gear?.[slot]) n+=DATA.ENGRAVINGS?.[id]?.[slot]?.bonus?.[key] || 0;
    }
    if (key === 'speed' && p?.cross?.iceWeapon && p.gear?.weapon) n += DATA.ICE_FORGE?.speed || 0;   // v2.19 청빙 극한 단조(무기)
    if (key === 'speed' && p?.cross?.jungleWeapon && p.gear?.weapon) n += DATA.JUNGLE_FORGE?.speed || 0;   // v2.20 밀림 수액 단조(무기)
    n += p?.polishBuff?.[key] || 0;   // v2.19 백열 연마 주문서
    return n+(p?.heatBuff?.[key] || 0);   // v2.17 화산 분출구 과열(끝나면 게임이 지운다)
  }
  function bonus(p,key) {
    const gear=p?.gear,eng=engraveBonus(p,key);
    if(!supported(p) || !gear || !(gear.weapon?.options?.length || gear.belt?.options?.length || gear.armor?.options?.length || gear.shield?.options?.length)) return eng;
    let n=eng;
    for(const slot of slots) {
      if(slot==='shield' && !oneHand(p.gear.weapon?.kind)) continue;
      for(const opt of p.gear[slot]?.options || []) if(opt.key===key) n+=opt.value;
    }
    return n;
  }
  function score(it) {
    let n=stat(it)*DATA.GEAR_SCORE[slotOf(it.kind)==='weapon'?'atk':'def'];
    for(const opt of it.options || []) n+=DATA.GEAR_SCORE[opt.key]*opt.value;
    if(it.grade && it.special) n+=DATA.DUNGEON_SPECIAL.score;   // v2.29c 던전 특화 완제품
    return Math.round(n);
  }
  function representative(p,kind,exclude) {
    const items=[p.gear[slotOf(kind)],...p.gearBag].filter(i=>i?.kind===kind && i!==exclude);
    return items.sort((a,b)=>Number(!!b.star)-Number(!!a.star) || score(b)-score(a))[0];
  }
  const reference=(p,it)=>slotOf(it.kind)==='weapon'?representative(p,it.kind,it):p.gear[slotOf(it.kind)];
  function symbol(p,it) {
    const ref=reference(p,it);if(!ref) return '신';
    const a=score(it),b=score(ref);
    return a>b*(1+A.threshold)?'▲':a<b*(1-A.threshold)?'▼':'=';
  }
  const ash=it=>(DATA.GEAR_GRADE[it.grade]?.ash ?? A.base)+A.perLevel*it.lv+TIER(it).ashBonus;
  const sale=it=>it.grade?Math.round((DATA.GEAR_GRADE[it.grade].sale+it.lv*A.salePerLevel)*TIER(it).saleMul):Math.floor(C.prices[it.kind]*C.saleRate);
  const pending=(p,it)=>!!it && !!p.pendingTemper && p.pendingTemper.itemId===it.id;
  function reserved(p,it){
    return pending(p,it) || it.locked || it.star || (slotOf(it.kind)==='weapon' || it.kind==='shield') && representative(p,it.kind)===it;
  }
  function eligible(p,it) {
    return it.grade && DATA.GEAR_GRADE[it.grade].rank<=p.autoAsh && !reserved(p,it) && !it.lv && !it.special && ['=','▼'].includes(symbol(p,it));
  }
  function salvage(p,it) {p.gearAsh+=ash(it);return ash(it);}
  function receive(p,it) {
    if(eligible(p,it)) return '잿가루 +'+salvage(p,it);
    let note='';
    if(p.gearBag.length>=C.capacity && it.grade==='radiant') {
      const rank=i=>DATA.GEAR_GRADE[i.grade]?.rank || 0;
      const victim=p.gearBag.filter(i=>!reserved(p,i))
        .sort((a,b)=>rank(a)-rank(b) || score(a)-score(b))[0];
      if(victim){p.gearBag.splice(p.gearBag.indexOf(victim),1);note='자리 확보 · 잿가루 +'+salvage(p,victim)+' · ';}
    }
    if(p.gearBag.length>=C.capacity) return full;
    p.gearBag.push(it);
    if(window.SIM_WORKER && p.autoHunt?.on && !p.snapshot && it.grade && it.grade!=='rough')
      (p.earned ||= []).push({k:'gear',item:it,cls:p.cls,slot:slotOf(it.kind),lv:it.lv});
    return note+name(it)+' 획득';
  }
  function tidy(p) {
    const start=p.gearAsh;
    for(const it of [...(p.gearBag || [])]) if(eligible(p,it)){
      p.gearBag.splice(p.gearBag.indexOf(it),1);salvage(p,it);
    }
    return p.gearAsh-start || 0;
  }
  // v2.29c 마지막 층 보스 + 2티어 이상 + [벼] 이상일 때만 난수를 쓴다(그 밖의 판은 난수 순서 그대로)
  function bossSpecial(p,w,dc,source,grade,tier) {
    const X=DATA.DUNGEON_SPECIAL,HC=window.HordeCave;
    const force=dc?.forceSpecial;   // v2.49h 심연 5단 첫 대보상: 특화 1개 보장
    if(!dc || !force && (tier<X.minTier && !dc.sealRun || !(source in X.chance)) || DATA.GEAR_GRADE[grade].rank<X.minRank) return null;
    if(!HC || HC.depthOf(dc)<HC.maxDepth(dc)) return null;
    const kinds=kindsFor(p),pool=(X.pools[dc.dungeon]||[]).filter(k=>C.recipes[k] && kinds.includes(C.recipes[k][1]));
    const chance=force?1:!dc.sealRun?X.chance[source]:tier<X.minTier?X.sealTier1:X.chance[source]+X.sealBonus;
    if(!pool.length || w.rng()>=chance) return null;
    return pool[Math.floor(w.rng()*pool.length)];
  }
  // v2.29d 토벌 인장
  const seals=p=>p?.res?.dungeonSeal|0;
  function giveSeal(p,n,w,why){
    const S=DATA.DUNGEON_SEAL,got=Math.max(0,Math.min(n,S.cap-seals(p)));
    if(!got) return 0;
    (p.res ||= {}).dungeonSeal=seals(p)+got;
    if(w){const notes=p.gearNotes ||= [];if(notes.length>=4)notes.shift();notes.push({text:S.name+' +'+got+(why?' · '+why:'')+' (보유 '+seals(p)+')',until:w.t+2.5});}
    return got;
  }
  function takeSeal(p,dungeon,w){
    const S=DATA.DUNGEON_SEAL,tier=CaveRooms.config[dungeon]?.tier||1;
    if(CaveRooms.config[dungeon]?.kind==='raid') return false;   // v2.32b 코덱스 검토 1: 레이드는 인장을 안 쓴다
    if(seals(p)<1 || p.autoHunt?.on && tier<S.autoMinTier) return false;
    p.res.dungeonSeal--;
    if(w){const notes=p.gearNotes ||= [];if(notes.length>=4)notes.shift();notes.push({text:S.name+' 사용 · 이번 판 보상 ×'+S.goldMul+' (남은 '+seals(p)+')',until:w.t+3});}
    return true;
  }
  function award(p,w,source,at,marks,ground=false) {
    if(!supported(p) || !Array.isArray(p.gearBag)) return '';
    let grade=roll(w,source);
    if(!grade) return '';
    // v2.26d 심층 던전: 깊을수록 한 등급 위로 뛸 확률(층마다 +6%, 최대 60%)
    const dc=w.horde?.cave;
    if(dc && window.HordeCave?.isDeep(dc) && grade!=='radiant' && w.rng()<Math.min(.6,.06*((dc.depth||1)-1))) grade=grade==='rough'?'forged':'radiant';
    let tier=dc && CaveRooms.config[dc.dungeon]?.tier || 1;   // v2.29a 던전 티어
    let raid=CaveRooms.config[dc?.dungeon]?.kind==='raid';   // v2.30a 레이드 장비 ★
    // v2.49c 37부 4-2: 심연 단수 — 외성·날개·내성 보스 장비 7티어 섞임, 왕좌 [빛] 비중·★ 심연 승격(일반·정예 드랍은 그대로)
    const AT=dc?.abyss?.T,bossy=AT && source!=='normal' && source!=='elite' && source!=='forkElite';
    if(bossy && dc.throne){if(grade!=='radiant' && w.rng()<AT.light)grade='radiant';if(w.rng()<AT.star)raid=true;}
    else if(bossy && tier<7 && w.rng()<AT.gear7)tier=7;
    const sp=tier>1 || dc?.sealRun?bossSpecial(p,w,dc,source,grade,tier):null;   // v2.29c D3b 특화 완제품
    const it=sp?generate(p,w,grade,C.recipes[sp][1],tier,raid):tier>1?generate(p,w,grade,undefined,tier,raid):generate(p,w,grade),escrow=w.horde?.cave?.plan && marks===w.horde.cave.marks;
    if(sp) it.special=sp;
    if(raid) it.raidKey=dc.dungeon;   // v2.34c 코덱스 검토 8: 레이드 ★의 출처(분해·정밀 재련 재료)
    if(raid && dc?.throne) it.raid=1;   // v2.49c ★ 심연
    const text=ground?name(it):escrow?name(it)+' → 보따리':receive(p,it);   // v2.29g 던전 장비는 이미 보따리에 담김(나갈 때 가방으로) — 바닥 빛은 연출
    if(escrow && w.horde.cave.dungeon!=='cave')it.origin=CaveRooms.config[w.horde.cave.dungeon]?.origin||DATA.NESTS[w.horde.cave.dungeon]?.side||w.horde.cave.dungeon;
    if(escrow) HordeCave.share(w.horde.cave,p).gear.push(it);
    const mark={x:at.x,y:at.y,born:w.t,until:w.t+DATA.GEAR_GRADE[grade][ground?'ground':'seconds'],grade,gear:true,gearKind:it.kind,owner:p.id};
    if(ground) mark.item=it;
    else if(escrow){mark.pull=Math.min(1.2,mark.until-mark.born-.6);mark.until=Math.min(mark.until,mark.born+mark.pull+.6);}   // v2.29g 보따리로 빨려 드는 연출(잠깐 보인 뒤 0.6초 동안 주인에게)
    marks.push(mark);
    (p.gearEvents ||= []).push({grade,text,x:at.x,y:at.y,at:w.t});
    if(p.autoHunt?.on && DATA.GEAR_GRADE[grade].rank>=2) p.autoHunt.stats.good=(p.autoHunt.stats.good||0)+1;   // v2.22g 본부 결과판
    p.callout={text,until:w.t+2};
    return text;
  }
  function healKill(p,at,cap=Infinity) {
    function heal(amount){
      if(Number.isFinite(cap)){
        const recent=p.caveKillHeals=(p.caveKillHeals||[]).filter(e=>e.at>at-1);
        amount=Math.min(amount,Math.max(0,cap-recent.reduce((sum,e)=>sum+e.hp,0)),p.maxhp-p.hp);
        if(amount>0)recent.push({at,hp:amount});
      }
      p.hp=Math.min(p.maxhp,p.hp+amount);
    }
    const n=bonus(p,'siphon');if(!n) return;
    if(p.c===DATA.WIZARD.hero){
      p.siphonTimes=(p.siphonTimes||[]).filter(t=>t>at-.2);
      if(p.siphonTimes.length<3){p.siphonTimes.push(at);heal(Math.max(1,n/2));p.mp=Math.min(p.maxmp,p.mp+1);}
      return;
    }
    p.gearKills=((p.gearKills || 0)+1)%A.kills;
    if(!p.gearKills) heal(n);
  }
  function advance(level,w) {
    return Math.min(DATA.GEAR.max,level+1+Number(level<=A.leapMax && w.rng()<A.leap));
  }
  function incoming(p,w,value,defended=false) {
    const block=bonus(p,'block'),reduce=bonus(p,'reduce');
    if(block && w.rng()<block/100) return 1;
    return reduce && !defended?Math.max(1,value-reduce):value;
  }
  function sync(p) {
    p.fieldWeapon=weaponKinds(p).indexOf(p.gear.weapon?.kind);
    p.shieldHits=p.counterAt=p.tauntingUntil=p.rageUntil=p.comboIndex=0;
    p.hordeSwing=null;
  }
  function restore(p,d={}) {
    p.gearAsh=d.gearAsh ?? p.gearAsh ?? 0;p.autoAsh=d.autoAsh ?? p.autoAsh ?? 1;p.gearKills=d.gearKills ?? p.gearKills ?? 0;p.pendingTemper=null;
    const old=d.gear || {weapon:{lv:0},armor:{lv:0}};
    p.gearBag=Array.isArray(d.gearBag)?d.gearBag:[];
    p.gearOwner=d.gearOwner || p.gearOwner;
    p.gearSerial=Number.isSafeInteger(d.gearSerial)?d.gearSerial:0;
    const modern=Array.isArray(d.gearBag) || Object.values(old).some(it=>it?.kind && (it.id || it.options));
    for(const it of [...Object.values(old),...p.gearBag,...(p.vault?.slots || []).map(e=>e.item)]){
      const serial=Number(String(it?.id).split('-').pop());
      if(Number.isSafeInteger(serial))p.gearSerial=Math.max(p.gearSerial,serial);
    }
    if(p.cls!=='knight' && !modern){
      p.gear={weapon:old.weapon && item(p,weaponKinds(p)[0],old.weapon.lv),armor:old.armor && item(p,'armor',old.armor.lv),shield:null,belt:item(p,'belt')};
      for(const kind of [...weaponKinds(p).slice(1),'shield']) p.gearBag.push(item(p,kind));
      sync(p);return;
    }
    if(modern) {
      p.gear={...old};
      for(const slot of ['weapon','armor']) {
        const g=p.gear[slot];
        if(g && !g.kind) p.gear[slot]=item(p,slot==='weapon'?weaponKinds(p)[0]:slot,g.lv);
      }
    }
    else {
      p.gear={weapon:null,shield:null,armor:null,belt:null};
      if(old.weapon) p.gear.weapon=item(p,'greatsword',old.weapon.lv);
      if(old.armor) p.gear.armor=item(p,'armor',old.armor.lv);
      const e=d.prologue?.escape,mode=e?.weapon ?? d.fieldWeapon;
      if(p.gear.weapon && (mode===1 || mode===2)) {
        p.gearBag.push(p.gear.weapon);
        p.gear.weapon=item(p,C.weaponKinds[mode]);
        if(mode===2) p.gear.shield=item(p,'shield');
      }
      if(e?.rack) for(const kind of [...C.weaponKinds,'shield'])
        if(![...p.gearBag,...Object.values(p.gear)].some(i=>i?.kind===kind)) p.gearBag.push(item(p,kind));
    }
    for(const it of [...Object.values(p.gear),...p.gearBag]) if(it){
      it.grade??=null;it.options??=[];it.locked??=false;it.star??=false;it.origin??='';
      if(!(it.tier>1 && DATA.GEAR_TIER_TABLE[it.tier]))delete it.tier;   // v2.29a 이상한 티어 값은 1티어로
      if(it.raid!==1)delete it.raid;   // v2.30a 레이드 ★
    }
    p.pendingTemper=null;
    if(d.pendingTemper && typeof d.pendingTemper==='object') {
      const pt=d.pendingTemper,idx=pt.optIndex|0;
      const found=[...Object.values(p.gear),...p.gearBag].find(i=>i && i.id===pt.itemId);
      if(found?.grade && found.options?.[idx] && DATA.GEAR_OPTIONS[pt.newOpt?.key] && Number.isInteger(pt.newOpt?.value)) {
        p.pendingTemper={itemId:found.id,optIndex:idx,oldOpt:{key:found.options[idx].key,value:found.options[idx].value},newOpt:{key:pt.newOpt.key,value:pt.newOpt.value},cost:Number(pt.cost)||temperCost(found)};
      }
    }
    sync(p);
  }
  // v2.31b D5b 본부 장비 배분: 가방을 거치지 않고 바로 낀다(빠진 장비는 returned로 — 본부가 길드 창고에 넣는다). equip()과 같은 직업·방패 규칙
  function equipDirect(p,it) {
    if(!supported(p) || !p.gear || !it?.kind) return {ok:false,reason:'낄 수 없는 장비'};
    const slot=slotOf(it.kind);
    if(!kindsFor(p).includes(it.kind)) return {ok:false,reason:'직업에 안 맞는 장비'};
    if(slot==='weapon' && !weaponKinds(p).includes(it.kind)) return {ok:false,reason:'직업 전용 무기'};
    if(slot==='shield' && !oneHand(p.gear.weapon?.kind)) return {ok:false,reason:p.cls==='wizard'?'마법봉 전용':p.cls==='crossbow'?'손석궁 전용':'한손검 전용'};
    const pt=p.pendingTemper?.itemId, drops=[p.gear[slot],p.cls!=='knight' && slot==='weapon' && !oneHand(it.kind)?p.gear.shield:null];
    if(pt && drops.some(g=>g?.id===pt)) return {ok:false,reason:'담금질 선택 대기 중인 장비'};   // v2.34c 코덱스 검토 10
    const returned=[];
    if(p.cls!=='knight' && slot==='weapon' && !oneHand(it.kind) && p.gear.shield){returned.push(p.gear.shield);p.gear.shield=null;}
    if(p.gear[slot]) returned.push(p.gear[slot]);
    p.gear[slot]=it;
    if(slot==='weapon' || slot==='shield') sync(p);
    return {ok:true,slot,returned};
  }
  function raiseShield(p) {
    if(!oneHand(p.gear.weapon?.kind)) return;
    const best=representative(p,'shield');
    if(best && best!==p.gear.shield) {
      p.gearBag.splice(p.gearBag.indexOf(best),1);
      if(p.gear.shield) p.gearBag.push(p.gear.shield);
      p.gear.shield=best;
    }
  }
  function equip(p,id) {
    const bag=p.gearBag, index=bag.findIndex(it=>it.id===id);
    if(index<0) return '가방에 없는 장비';
    const it=bag[index],slot=slotOf(it.kind),old=p.gear[slot];
    if(slot==='shield' && !oneHand(p.gear.weapon?.kind)) return p.cls==='wizard'?'마법봉 전용':p.cls==='crossbow'?'손석궁 전용':'한손검 전용';
    if(slot==='weapon' && !weaponKinds(p).includes(it.kind)) return '직업 전용 무기';
    const stow=p.cls!=='knight' && slot==='weapon' && !oneHand(it.kind) && p.gear.shield;
    if(pending(p,it) || pending(p,old) || pending(p,stow))return '담금질 선택 대기 중';
    if(stow && old && bag.length>=C.capacity) return full;
    bag.splice(index,1);
    if(stow){bag.push(stow);p.gear.shield=null;}
    if(old) bag.push(old);
    p.gear[slot]=it;
    if(oneHand(it.kind)) raiseShield(p);
    if(slot==='weapon' || slot==='shield') sync(p);
    return 'ok';
  }
  function cycle(p,training=false) {
    const lesson=p.cls==='knight' && training && ![...Object.values(p.gear),...p.gearBag].some(i=>i?.grade || i?.star);
    if(lesson){
      // The prison rack and first-field lesson hand out a prescribed sequence.
      const next=p.gearBag.find(i=>slotOf(i.kind)==='weapon');
      if(!next) return '바꿔 찰 무기가 없다';
      const result=equip(p,next.id);
      if(p.gear.shield && next.kind!=='sword' && p.gearBag.length<C.capacity){
        p.gearBag.push(p.gear.shield);p.gear.shield=null;
      }
      return result;
    }
    if(weaponKinds(p).length===1)return '바꿔 찰 무기가 없다';
    const cycle=weaponKinds(p),start=cycle.indexOf(p.gear.weapon?.kind);
    for(let n=1;n<=cycle.length;n++){
      const next=representative(p,cycle[(start+n)%cycle.length]);
      if(next && next!==p.gear.weapon) return equip(p,next.id);
    }
    return '바꿔 찰 무기가 없다';
  }
  function specialInfo(itOrKey,lv=0) {
    const key=typeof itOrKey==='string'?itOrKey:itOrKey?.special;
    if(!key || !C.recipes[key]) return null;
    const r=C.recipes[key],level=typeof itOrKey==='object'?(itOrKey?.lv||0):lv;
    const primarySector=Object.keys(r[2])[0] || 'north';
    const accent=C.specialCombat?.[key]?.color || C.sectorColors[primarySector] || '#6BE5FF';
    const isBelt=r[1]==='belt';
    const tier=isBelt?'belt':level>=7?'awaken':level>=4?'manifest':'dormant';
    const border=tier==='awaken'?'#C77DFF':tier==='manifest'?'#FFE066':'#6BE5FF';
    const badge=tier==='awaken'?'⚡각성':tier==='manifest'?'🌟발현':tier==='belt'?'●상시':'●특별';
    const kindLabel=C.kindLabels[r[1]] || C.names[r[1]] || r[1];
    return {key,title:r[0],kind:r[1],kindLabel,sector:primarySector,accent,border,tier,badge,effect:r[5]};
  }
  function temperCost(it) {
    return it?.grade && Array.isArray(it.options) && it.options.length ? (DATA.GEAR_TEMPER.costAsh[it.grade] ?? null) : null;
  }
  function temperCandidates(it,optIndex=0,opts=null) {   // v2.31c opts.highHalf: 본부 정밀 재련 — 범위 위쪽 절반만
    if(!it?.grade || !Array.isArray(it.options) || !it.options[optIndex]) return [];
    const slot=slotOf(it.kind),g=DATA.GEAR_GRADE[it.grade];
    if(!g) return [];
    const cur=it.options[optIndex];
    const otherKeys=new Set(it.options.filter((_,idx)=>idx!==optIndex).map(o=>o.key));
    const list=[];
    for(const [key,def] of Object.entries(DATA.GEAR_OPTIONS)) {
      if(!def[2].includes(slot) || otherKeys.has(key)) continue;
      const [low0,high]=def[3][g.rank-1],low=opts?.topThird?Math.ceil(low0+(high-low0)*DATA.ABYSS_POLISH.topThird):opts?.highHalf?Math.ceil((low0+high)/2):low0;   // v2.49c 심연 정밀 뽑기: 위쪽 35%
      if(key===cur.key && low>=high && !opts?.highHalf && !opts?.topThird) continue;
      if(key===cur.key && (opts?.highHalf || opts?.topThird)){let any=false;for(let v=low;v<=high;v++) if(tierValue(it,v)!==cur.value) any=true;if(!any) continue;}
      list.push({key,label:def[0],short:def[1],low,high,showLow:tierValue(it,low),showHigh:tierValue(it,high),sameKey:key===cur.key,excludeVal:key===cur.key?cur.value:null});
    }
    return list;
  }
  function rollTemper(it,optIndex,w,opts=null) {
    const cands=temperCandidates(it,optIndex,opts);
    if(!cands.length) return null;
    const pick=cands[Math.floor(w.rng()*cands.length)];
    if(pick.sameKey) {
      const vals=[];
      for(let v=pick.low;v<=pick.high;v++) if(tierValue(it,v)!==pick.excludeVal) vals.push(v);   // v2.29f 안티 검토 3: 티어 배율 뒤 값끼리
      if(!vals.length) for(let v=pick.low;v<=pick.high;v++) vals.push(v);
      return {key:pick.key,value:tierValue(it,vals[Math.floor(w.rng()*vals.length)])};
    }
    return {key:pick.key,value:tierValue(it,pick.low+Math.floor(w.rng()*(pick.high-pick.low+1)))};
  }
  function polishNext(it,idx) {   // v2.49c 극한 연마: 지금 값보다 큰 첫 눈금(원래 최대치 안), 없으면 null
    const cur=it?.options?.[idx],def=cur && DATA.GEAR_OPTIONS[cur.key],g=it && DATA.GEAR_GRADE[it.grade];
    if(!def || !g) return null;
    const [low0,high]=def[3][g.rank-1];
    for(let v=low0;v<=high;v++){const tv=tierValue(it,v);if(tv>cur.value) return tv;}
    return null;
  }
  function findOwnedItem(p,id) {
    const slot=slots.find(k=>p.gear[k]?.id===id);
    if(slot) return {it:p.gear[slot],slot,index:-1};
    const index=p.gearBag.findIndex(i=>i.id===id);
    return index>=0?{it:p.gearBag[index],slot:null,index}:{it:null,slot:null,index:-1};
  }
  function action(p,a,w) {
    const bag=p.gearBag;
    if(a.op==='autoAsh'){p.autoAsh=(p.autoAsh+1)%A.modes.length;return 'ok';}
    if(a.op==='temperRoll') {
      if(p.pendingTemper) {
        if(findOwnedItem(p,p.pendingTemper.itemId).it) return '먼저 뽑은 옵션을 선택하세요';
        p.pendingTemper=null;
      }
      const {it}=findOwnedItem(p,a.id);
      if(!it) return '장비를 선택하세요';
      if(!it.grade || !Array.isArray(it.options) || !it.options.length) return '옵션이 없는 장비입니다';
      const idx=Number.isInteger(a.optIndex)?a.optIndex:0;
      if(idx<0 || idx>=it.options.length) return '옵션 칸을 선택하세요';
      const cost=temperCost(it);
      if((p.gearAsh|0)<cost) return '잿가루 부족';
      const newOpt=rollTemper(it,idx,w);
      if(!newOpt) return '뽑을 수 있는 옵션이 없습니다';
      p.gearAsh-=cost;
      p.pendingTemper={itemId:it.id,optIndex:idx,oldOpt:{key:it.options[idx].key,value:it.options[idx].value},newOpt,cost};
      return 'ok';
    }
    // v2.49c 37부 4-3: 7티어 다듬기(마왕 첫 토벌 뒤). 파괴 강화는 그대로 두고 옵션만 다듬는다
    if(a.op==='abyssTemperRoll' || a.op==='abyssPolish') {
      const ds=p.demonSiege,P=DATA.ABYSS_POLISH;
      if(!ds?.throne?.firstEver) return '칠흑의 마왕을 먼저 쓰러뜨려야 합니다';
      if(p.pendingTemper && findOwnedItem(p,p.pendingTemper.itemId).it) return '먼저 뽑은 옵션을 선택하세요';
      const {it}=findOwnedItem(p,a.id);
      if(!it) return '장비를 선택하세요';
      if(it.tier!==7) return '7티어 장비만 다듬을 수 있습니다';
      if(!it.grade || !Array.isArray(it.options) || !it.options.length) return '옵션이 없는 장비입니다';
      const idx=Number.isInteger(a.optIndex)?a.optIndex:0;
      if(idx<0 || idx>=it.options.length) return '옵션 칸을 선택하세요';
      const cost=a.op==='abyssTemperRoll'?P.roll:P.polish,res=p.res ||= {};
      if((p.gearAsh|0)<cost.ash) return '잿가루 부족';
      if((res.abyssCore|0)<cost.abyssCore) return '심연 핵 부족';
      if(cost.gold && (p.gold|0)<cost.gold) return '골드 부족';
      if(a.op==='abyssTemperRoll') {
        const newOpt=rollTemper(it,idx,w,(ds.maxTier|0)>=P.topThirdAtTier?{topThird:true}:{highHalf:true});
        if(!newOpt) return '뽑을 수 있는 옵션이 없습니다';
        p.gearAsh-=cost.ash;res.abyssCore-=cost.abyssCore;p.pendingTemper=null;
        p.pendingTemper={itemId:it.id,optIndex:idx,oldOpt:{key:it.options[idx].key,value:it.options[idx].value},newOpt,cost:cost.ash};
        return 'ok';
      }
      const cur=it.options[idx];
      if(!DATA.GEAR_OPTIONS[cur.key]) return '다듬을 수 없는 옵션입니다';
      const next=polishNext(it,idx);   // 원래 최대치(showHigh) 안에서만
      if(next==null) return '최고 수치 달성';
      p.gearAsh-=cost.ash;res.abyssCore-=cost.abyssCore;p.gold-=cost.gold;
      it.options[idx]={key:cur.key,value:next};
      return 'ok';
    }
    if(a.op==='temperApply') {
      const pt=p.pendingTemper;
      if(!pt) return '뽑아 둔 옵션이 없습니다';
      const {it}=findOwnedItem(p,pt.itemId);
      p.pendingTemper=null;
      if(!it || !it.options?.[pt.optIndex]) return '장비를 찾을 수 없습니다';
      it.options[pt.optIndex]={key:pt.newOpt.key,value:pt.newOpt.value};
      return 'ok';
    }
    if(a.op==='temperKeep') {
      if(!p.pendingTemper) return '뽑아 둔 옵션이 없습니다';
      p.pendingTemper=null;
      return 'ok';
    }
    if(a.op==='cast' && kindsFor(p).includes(a.key)) {
      if(p.gearAsh<A.cost || p.gold<A.gold) return '재료 부족';
      if(bag.length>=C.capacity) return full;
      const created=generate(p,w,w.rng()<A.forged?'forged':'radiant',a.key);
      p.gearAsh-=A.cost;p.gold-=A.gold;bag.push(created);return 'ok';
    }
    if(a.op==='equip') return equip(p,a.id);
    if(a.op==='cycle') return cycle(p);
    if(a.op==='scroll' && Object.hasOwn(C.scrollPrices,a.key)) {
      const cost=C.scrollPrices[a.key];
      if(p.gold<cost) return '골드 부족';
      p.gold-=cost;p.mats[a.key]=(p.mats[a.key]||0)+1;
      return 'ok';
    }
    if(a.op==='sealCraft') {   // v2.29d 토벌 인장 연성
      const S=DATA.DUNGEON_SEAL,k=S.craft,stone=(p.mats.weapon|0)>=(p.mats.armor|0)?'weapon':'armor';
      if(seals(p)>=S.cap) return '인장이 가득 찼다 ('+S.cap+'장)';
      if(p.gold<k.gold) return '골드 부족';
      if((p.gearAsh|0)<k.ash || (p.mats[stone]|0)<k.scroll) return '재료 부족';
      p.gold-=k.gold;p.gearAsh-=k.ash;p.mats[stone]-=k.scroll;giveSeal(p,1);
      return 'ok';
    }
    if(a.op==='scrollCraft' && Object.hasOwn(C.scrollPrices,a.key)) {
      const sc=C.scrollCraft;
      if(p.gold<sc.gold) return '골드 부족';
      if((p.inv.jelly|0)<sc.jelly || (p.inv.fang|0)<sc.fang) return '재료 부족';
      p.gold-=sc.gold;p.inv.jelly-=sc.jelly;p.inv.fang-=sc.fang;
      p.mats[a.key]=(p.mats[a.key]||0)+1;
      return 'ok';
    }
    if(a.op==='buyEquip' && slots.includes(a.slot)) {
      if(p.gear[a.slot]) return '이미 장착 중이다';
      const kind=a.slot==='weapon'?(kindsFor(p).includes(a.key) && slotOf(a.key)==='weapon'?a.key:weaponKinds(p)[0]):a.slot;
      const gold=C.prices[kind];
      if(p.gold<gold) return '골드 부족';
      p.gold-=gold;
      p.gear[a.slot]=item(p,kind,0,null);
      if(a.slot==='weapon' || a.slot==='shield') sync(p);
      return 'ok';
    }
    if(a.op==='buy' || a.op==='craft') {
      const recipe=a.op==='craft' && Object.hasOwn(C.recipes,a.key) && C.recipes[a.key];
      const kind=recipe?recipe[1]:a.key;
      if(!kindsFor(p).includes(kind) || a.op==='craft' && !recipe) return '없는 장비';
      if(bag.length>=C.capacity) return full;
      const gold=recipe?recipe[3]:C.prices[kind], costs=Object.entries(recipe?recipe[2]:{});
      if(p.gold<gold) return '골드 부족';
      if(costs.some(([k,n])=>(p.inv[k]||0)<n)) return '재료 부족';
      p.gold-=gold;
      for(const [k,n] of costs) p.inv[k]-=n;
      bag.push(item(p,kind,0,recipe?a.key:null));
      return 'ok';
    }
    const slot=slots.find(k=>p.gear[k]?.id===a.id),index=bag.findIndex(i=>i.id===a.id);
    const it=slot?p.gear[slot]:bag[index];
    if(it && a.op==='lock'){it.locked=!it.locked;return 'ok';}
    if(it && a.op==='star'){
      const set=!it.star;
      for(const other of [...bag,...Object.values(p.gear)]) if(other?.kind===it.kind) other.star=false;
      it.star=set;return 'ok';
    }
    if(it && ['sell','salvage'].includes(a.op) && pending(p,it)) return '담금질 선택 대기 중';
    if(it && ['sell','salvage'].includes(a.op) && (it.locked || it.star)) return '잠금·대표 장비';
    if(it && !slot && a.op==='salvage'){bag.splice(index,1);salvage(p,it);return 'ok';}
    if(!it || !['sell','remove'].includes(a.op)) return '장비를 선택하세요';
    const remove=a.op==='remove',shield=slot==='weapon' && p.gear.shield;
    if(remove && !slot) return '이미 가방에 있다';
    if(bag.length+Number(remove)+Number(!!shield)>C.capacity) return full;
    if(slot) p.gear[slot]=null;else bag.splice(index,1);
    if(remove) bag.push(it);else p.gold+=sale(it);
    if(shield) {bag.push(shield);p.gear.shield=null;}
    if(slot==='weapon'||slot==='shield') sync(p);
    return 'ok';
  }
  function power(p,key) {
    if(!supported(p)) return 0;
    const r=C.recipes[key],g=p.gear?.[slotOf(r[1])];
    if(g?.special!==key || r[1]==='shield' && !oneHand(p.gear.weapon?.kind)) return 0;
    return r[1]==='belt'?r[4][0]:g.lv>=7?r[4][1]:g.lv>=4?r[4][0]:0;
  }
  function reward(p,w,sector,type,at=p) {
    const field=w.fieldHorde, basinMaterial=Object.hasOwn(C.materials,sector);
    if(!supported(p) || !basinMaterial && !field?.outer) return;
    const marks=field ? field.gearMarks ||= [] : [];
    const extra=field ? award(p,w,type==='elite'?'fieldElite':type,at,marks,true) : '';
    if(field && A.scroll[type] && w.rng()<A.scroll[type]){
      p.mats[w.rng()<.5?'weapon':'armor']++;
      marks.push({x:at.x,y:at.y,owner:p.id,born:w.t,until:w.t+2,scroll:1});
    }
    if(!basinMaterial) return;
    if(type==='squad' && w.rng()>=C.squadChance) return;
    const n=C.materialCount[type];
    if(type==='elite' && power(p,'dealer')) p.inv.red+=C.dealerElite; // 약장수의 띠
    p.inv[sector]=(p.inv[sector] || 0)+n;
    const text=C.materials[sector]+' +'+n;
    const notes=p.gearNotes ||= [];
    if(notes.length>=4) notes.shift();
    notes.push({text:text+(extra?' · '+extra:''),until:w.t+2.5});
  }
  return {polishNext,pending,reserved,equipDirect,seals,giveSeal,takeSeal,rollTemper,TIER,engraveBonus,supported,weaponKinds,kindsFor,oneHand,advance,generate,roll,award,bonus,base,stat,statAt,score,representative,reference,symbol,ash,sale,receive,tidy,healKill,incoming,basicOnly,item,restore,raiseShield,equip,cycle,sync,action,reward,power,name,slotOf,slots,specialInfo,temperCost,temperCandidates};
})();

// 물약 두 단추 시험. 초·타일·CSS 픽셀 단위.
// 세로 화면 HUD 여백은 CSS 픽셀, 입구 윗선은 월드 캔버스 좌표.
DATA.VIEW={portrait:{eliteTop:108,siteTop:196,blessingTop:210},siteHeight:70,siegeNear:10,town:1,field:.625,steps:[1,.875,.75,.625,.5],phoneBase:2,transition:.9,crowdCache:60};
DATA.TWO_BUTTON={
  swipe:28,holdRadius:1.5,orbPadding:14,orbSize:44,vibration:[18,28,40],afterglow:4,notchPause:4,
  basic:{damage:{red:1.1,blue:.55},maxFx:6,life:.22,strikeDelay:.045,push:.18,slow:.7,slowTime:1,
    blueCap:15,bounce:1.4,pop:.9,lineWidth:.38,finisherReach:2.8,white:'#ffffff',silver:'#e5efff',shotLength:1.3,edgeAlpha:.75,tones:{red:[820,820,.08],blue:[420,280,.16]},
    knightRadius:[1.6,1.9,2.1],wizardRadius:[1.8,2.1,2.3],fan:[5,7,9],fanRepeat:.35,stageMult:[1,1.28,1.60],doubleBundleMult:[1,.72,.88],
    weapons:{
      sword:{reach:1.75,cap:3,arc:70,red:'slash_arc',blue:'slash_ring'},
      greatsword:{reach:1.9,cap:3,arc:80,extra:.4,red:'slash_arc',blue:'slash_vortex'},
      spear:{width:.46,radius:1.9,reach:2.4,cap:2,arc:180,line:true,red:'bolt_pierce',blue:'slash_arc'},
      longbow:{reach:6.5,width:.24,cap:1,radius:3,red:'bolt_single',blue:'bolt_pierce'},
      handbow:{reach:5,cap:3,finalCap:4,rounds:2,radius:4,arc:95,red:'bolt_single',blue:'bolt_fan'},
      heavybow:{reach:7,cap:3,finalCap:5,radius:4.5,arc:105,red:'bolt_pierce',blue:'bolt_fan'},
      scatter:{pelletDamage:true,reach:3,cap:4,finalCap:5,rounds:3,radius:3.6,arc:135,red:'bolt_single',blue:'bolt_fan'},
      stormWand:{reach:6,cap:1,red:'orb_shot',blue:'lightning_strike'},
      waveStaff:{reach:4.5,cap:1,red:'lightning_strike',blue:'pulse_ring'},
      vortexBook:{reach:5.5,cap:1,red:'bolt_pierce',blue:'slash_vortex'},
      // v2.35a 소환 법사 소환서 3종
      oathGrimoire:{reach:4.8,width:.3,cap:1,radius:3.6,red:'orb_shot',blue:'rune_circle'},
      legionCodex:{reach:5.2,width:.3,cap:2,radius:4.0,red:'bolt_pierce',blue:'pulse_ring'},
      soulBellBook:{reach:4.2,cap:2,radius:3.4,arc:140,red:'pulse_ring',blue:'arcane_flare'}
    }},
  humanHand:{gap:.34,burstGap:.28,burstTargets:5,burstLength:4,redHealth:.55,
    blueTargets:3,wizardTargets:2,finishCells:3,redSkillTargets:3,blueSkillTargets:4,
    goals:[20,30],approach:{knight:1.2,crossbow:3.2,wizard:3.5},sideStep:.4},
  bowAuto:{blue:5.5,red:7,count:3},
  // v2.22 한손검·방패 기사 빨강 2단계 = 광역 도발
  shieldTaunt:{level:2,skill:{name:'부르는 방패',taunt:4.5,tauntTime:5,reflect:0}},
  jobs:{knight:{blueCost:4,manaDrinkGap:8,shieldTaken:.80,blueShare:.4,redHeal:6,blueMana:10,blueHit:.9,dryHit:.6},
    crossbow:{blueShare:.25,redHeal:6,blueMana:25,powderMax:100,powderDrinkGap:15,powderCost:3,powderBonus:1.15,boost:1,
      damage:{scatter:.44,heavybow:1.00,handbow:1.00},dryHit:.80,moveHit:1,moveBonus:.5,power:.08,guard:.05,
      rapidPower:.15,
      netHit:.85,netArc:70,netRange:3.5,netPush:.8,netTime:1.5,
      slow:.7,crowdRange:4.2},
    wizard:{manaDrinkGap:18,shieldShare:.45,shieldCost:1.20,blueShare:.7,redHeal:6,blueMana:24,damage:{stormWand:.96,waveStaff:1.02,vortexBook:.92},
      mana:{stormWand:7,waveStaff:9,vortexBook:11},power:.1,guard:.05,redGuard:.03,rapidGuard:.15,rapidMove:1.2,
      rapidPower:.15,reflux:.35,redHit:1.0,dryHit:.55,push:.8,weakPush:.4,frostCap:10,time:1.5,slow:.7,
      waveEvery:3,
      waveCap:10,waveHit:.95,autoHealth:.65,autoMana:.3,autoGap:.28,lowGap:.25,crowd:3,crowdRange:4.2},
    archer:{wheelJob:'crossbow',blueShare:0,blueCost:0,redHeal:6,dryHit:1},
    // v2.35a 소환 법사: 본체는 지휘탄(무기별 배율), 화력 대부분은 해골. v2.35b 3분 시뮬로 본체 지휘탄 ×.29·마무리기·파랑 기술 피해 ×.33·해골 ×1.47(설계 해골 60~65%)
    mage:{blueCost:0,manaDrinkGap:18,shieldTaken:.80,blueShare:.35,redHeal:6,blueMana:24,
      damage:{oathGrimoire:.18,legionCodex:.17,soulBellBook:.20},mana:{oathGrimoire:6,legionCodex:8,soulBellBook:7},
      power:.08,guard:.05,redGuard:.04,rapidGuard:.12,rapidMove:1.15,rapidPower:.15,redHit:1.0,dryHit:.65,
      autoHealth:.68,autoMana:.30,autoGap:.30,lowGap:.26,crowd:3,crowdRange:3.8}},
  colors:['#4DD0E1','#FFD54F','#B388FF'],tones:[523,659,784],rings:['ring_silver','ring_green','ring_violet'],
  heal:[10,22,40],duration:[5,8,11],autoHealth:.75,autoCritical:.45,autoHealRatio:2,autoClose:5,autoTargets:4,
  standHealth:.5,manualGrace:3.5,cap:30,zoneCap:2,zoneTick:1,guardHold:.75,orangeHealth:.35,orangeReady:8,
  visual:{cap:24,areaSize:.55,largeAreaSize:1.35,tap:.25,life:.55,delay:.09,flash:.15,title:.8,lapFlash:.22,pulse:.5,
    slow:true,slowTime:.12,slowScale:.35,shake:true,allySize:.7,allyWindow:.4,allyCap:2},
  skills:{
    knight:{red:[
      {name:'숨 고르기',speed:1.25,move:1.15,fx:['ring_silver']},
      {name:'무쇠 가시몸',taken:.7,reflect:.7,r:1.6,gap:.3,fx:['ward_cyan','aura_gold']},
      {name:'피 끓는 함성',ring:'ring_violet',body:1.25,immunePush:true,power:1.45,reach:1.4,leech:2,r:2.6,stun:.4,fx:['aura_violet','shock_ring','slash_arc']}],
      blue:[{name:'넓게 후려치기',r:2.2,damage:2.2,push:.6,fx:['slash_ring']},
        {name:'길 뚫기 돌진',r:4.5,width:2.4,damage:5.2,stun:.8,fx:['dash_streak','blast_yellow']},
        {name:'땅 가르기',r:3.6,offset:1.2,damage:7.2,stun:1.5,zone:3,dot:.8,fx:['arcane_flare','slash_vortex','shock_ring']}]},
    crossbow:{red:[
      {name:'재빠른 장전',resource:30,interval:.8,fx:['ring_silver']},
      {name:'송곳 화살',ring:'ring_green',beamLength:5,resource:50,pierce:8,width:.7,speed:1.15,speedTime:5,r:1.6,fragment:.95,fx:['bolt_pierce','aura_gold']},
      {name:'화약 과열',ring:'ring_violet',resource:100,width:.9,length:6,cap:12,power:1.45,beamLife:.12,fx:['aura_violet','bolt_pierce','hit_spark']}],
      blue:[{name:'넓은 산탄망',r:4,arc:90,damage:2.1,push:1.2,slow:.65,time:2,fx:['bolt_fan']},
        {name:'연쇄 말뚝통',offset:2,r:3.2,damage:2.6,count:2,gap:.6,slow:.7,time:2.5,fx:['rune_circle','blast_yellow']},
        {name:'하늘 포격',r:4.2,damage:2.3,count:4,gap:.25,lastStun:1.2,fx:['arrow_rain','lightning_strike','blast_yellow']}]},
    wizard:{red:[
      {name:'찬 기운 두르기',resource:30,r:2,push:1,cost:.8,fx:['mana_ward']},
      {name:'서리 거울막',resource:50,r:2.4,slow:.6,stun:1.2,reflect:1,fx:['frost_aura','frost_nova']},
      {name:'무한 마력샘',full:true,interval:.65,reach:1.35,fx:['rune_circle','arcane_flare','aura_violet']}],
      blue:[{name:'마력 역류탄',r:4.5,cap:15,damage:2.5,resource:20,fx:['pulse_ring']},
        {name:'줄벼락 꽂기',r:3.6,cap:18,damage:1.8,resource:25,count:3,gap:.2,stun:.9,fx:['lightning_strike','chain_arc']},
        {name:'소용돌이 붕괴',r:4.5,cap:30,pull:1.8,delay:.75,damage:7.5,zone:4,dot:.9,fx:['arcane_flare','arcane_nova','rune_circle']}]},
    // v2.35a 소환 법사 바퀴 기술(빨강·진주황 효과 없음). skel*·summon·order는 해골 군단(2부)에서 쓴다
    mage:{red:[
      {name:'백골 호위진',resource:25,taken:.85,skelHeal:.50,skelSpeed:1.25,fx:['ward_cyan']},
      {name:'혼백 갑주',ring:'ring_green',resource:40,taken:.78,reflect:.85,r:2.2,gap:.35,skelPower:1.30,fx:['mana_ward','aura_gold']},
      {name:'불멸의 군단장',ring:'ring_violet',full:true,taken:.72,power:1.30,reach:1.25,skelUndying:true,skelSpeed:1.40,r:2.8,stun:.5,fx:['rune_circle','aura_violet','shock_ring']}],
      blue:[{name:'영혼 쇄도',r:4.5,cap:14,damage:0.7,resource:20,summon:{count:2,kind:'mix'},order:{mode:'charge',mult:.80},fx:['pulse_ring','ward_cyan']},
        {name:'백골 창숲',offset:2.2,r:3.4,cap:18,damage:0.58,resource:25,count:3,gap:.25,stun:.8,order:{mode:'volley',mult:.90},fx:['rune_circle','shock_ring']},
        {name:'망자의 대행진',r:4.6,cap:30,pull:1.6,delay:.45,damage:1.91,zone:4,dot:.85,summon:{fillCap:true,promote:'giant'},order:{mode:'frenzy',dur:6,mult:1.35},fx:['arcane_flare','arcane_nova','rune_circle']}]}
  },
  cave:{defK:32,minTaken:.55,firstBite:.24,killHeal:3.5,jobTaken:{archer:1.05,knight:1,crossbow:1.05,wizard:1.10,mage:1.04}},
  normalGap:.4,fastHealth:.6,approachMargin:.1,
  gap:.25,hold:.3,rapidWindow:.35,rapidCount:3,rapidLife:1,rapidSpeed:1.25,rapidMove:1.15,rapidArea:1.2,
  cells:30,perLevel:10,gain:1,redPower:.05,blueRange:.08,coolDelay:8,coolEvery:1,
  feverWindow:1.6,
  feverLevels:2,feverTime:5,feverReady:12,feverPower:1.25,feverSpeed:1.15,feverRange:1.3,orangeHeal:20,
  // v2.10a 콤보 방식(시험, 기사 먼저): 기본 공격 N번 + 특수 공격 1번 = N에 따라 다른 마무리. 숫자는 전부 임시값.
  // 빨강 휠은 그대로 10칸 한 바퀴(기본 공격으로 참), 파랑 휠은 4칸 한 바퀴(마무리로 참).
  // v2.11n 생성 화면: 옛 방식 직업 감춤, 기사는 무기 세 가지를 이름에 보인다(무기는 게임 안에서 바꾼다).
  create:{showLegacy:false,knightWeapons:[['sword','한손검·방패'],['greatsword','양손검'],['spear','창']],names:{archer:'장궁',crossbow:'석궁',wizard:'원소 마법',mage:'백골 소환'}},
  combo:{defaultOn:true,bluePer:4,minFinish:2,
    // 연구노트 31: 타수가 오를수록 궤적이 커지고 흰 → 하늘 → 금으로 짙어진다. 2타는 반대로 돌고, 3타는 곧은 선, 4타는 잔상이 하나 더 붙는다.
    stepFx:[{size:1,color:'#ffffff',edge:1},{size:1.12,color:'#e8f4ff',edge:1,flip:true},{size:1.2,color:'#a9dcff',edge:1.5,forward:.5,wide:2},{size:1.5,color:'#ffe9a8',edge:2,echo:1.18}],dashWide:2.4,
    // 프레임 시트 효과(코덱스 그림): [장수, 칸 가로, 칸 세로, 바닥에서 띄우는 높이, 수명]
    sheets:{fx_hit_spark:[5,32,32,12,.2],fx_ground_crack:[6,96,64,0,.75]},sparkCap:3,
    
    // v2.10g 숫자 점검(안티그라비티): 3+1은 +1.5칸(2+1·3+1 모두 12번, 4+1은 10번에 필살기), 물약은 0.9초마다 18, 원거리 마무리는 무기와 상관없이 같은 배율.
    potionHeal:3,potionGap:.9,autoPotion:.5,max:4,keep:3,decay:1,blueGain:[0,0,1,1.5,2],rangedFinish:.85,
    pips:{rise:58,gap:10,size:3.4,colors:['#ffffff','#ffffff','#a9dcff','#a9dcff','#ffe9a8'],empty:'#00000066',fadeFrom:.6},finishLife:[.26,.28,.30,.34,.40],
    knight:{
      // reach·cap은 무기 기본값에 곱하고 더한다(대검·창의 차이를 유지).
      steps:[
        {name:'가로 베기',act:'atkA',line:false,arc:110,reach:1,cap:0,mult:1,red:'slash_arc'},
        // 창은 atkB 그림이 찌르기(atkD)와 같은 파일이라, 새 그림이 올 때까지 2타에 휘두르기 그림(atkA)을 쓴다.
        {name:'되받아 베기',act:'atkB',actBy:{spear:'atkA'},line:false,arc:110,reach:1,cap:0,mult:1.05,red:'slash_arc'},
        {name:'찌르기',act:'atkD',line:true,width:.5,reach:1.45,cap:0,mult:1.15,red:'dash_streak'},
        {name:'올려 베기',act:'atkC',line:false,arc:160,reach:1.15,cap:2,mult:1.3,push:.35,red:'slash_arc'}],
      finishers:[
        // 연구노트 31: 이름은 무기 공용(대검·창에는 방패가 없다), 색은 흰·하늘 → 금 → 보라(tone 1 하늘·2 금·3 보라), 멈춤은 4+1에만.
        {name:'견제 밀치기',act:'atkB',r:1.6,arc:140,cap:4,damage:.5,push:.7,tone:1,fx:['sword_wave']},
        {name:'수직 강타',act:'atkH',r:2.0,cap:1,damage:2.4,stun:1.2,tone:2,fx:['hit_spark','shock_ring']},
        {name:'회전 베기',act:'atkB',r:2.2,cap:12,damage:1.5,push:.5,tone:2,fx:['slash_ring']},
        {name:'관통 돌진',act:'atkD',r:3.2,width:1.6,cap:12,damage:2.2,stun:.4,dash:true,tone:1,fx:['dash_streak','shock_ring']},
        {name:'도약 내려찍기',act:'atkH',r:2.8,offset:1.2,cap:18,damage:3.4,stun:1.0,shake:2,stop:true,tone:3,crack:true,fx:['slash_vortex','shock_ring']}]},
    // v2.10e 석궁수·마법사 콤보(안티그라비티 의견 2026-12-12). 원거리는 앞으로 돌진하는 마무리가 없다. 화약·마나는 콤보 방식에서 쓰지 않는다.
    // 석궁수: 화살 줄기 모양으로 타수를 보인다(1발 → 2연발 → 굵은 관통 → 부채꼴 밀침). 마무리 = 그물 견제 / 후퇴 산탄 / 화약 말뚝 / 화살비.
    crossbow:{
      steps:[
        {name:'단발 사격',reach:1,cap:0,mult:1},
        {name:'두 발 연사',reach:1,cap:0,mult:1.1,volley:2,acts:['atkB','atkB','atkC']},
        {name:'굵은 관통탄',reach:1.3,cap:3,mult:1.2,width:.55,size:1.35,red:'bolt_pierce'},
        {name:'확산 밀침탄',reach:1.0,cap:4,mult:1.3,cone:true,arc:110,push:.5,red:'bolt_fan',acts:['atkD','atkD','atkD']}],
      finishers:[
        {name:'그물 견제탄',r:3.5,arc:70,cap:6,damage:.5,push:.8,slow:[1.5,.7],tone:1,aimFx:2.356,fx:['bolt_fan']},
        {name:'그물 견제탄',r:3.5,arc:70,cap:6,damage:.5,push:.8,slow:[1.5,.7],tone:1,aimFx:2.356,fx:['bolt_fan']},
        {name:'후퇴 산탄',r:5.2,arc:100,cap:10,damage:1.60,push:.4,retreat:1.2,tone:2,aimFx:2.356,fx:['bolt_fan']},
        {name:'화약 말뚝탄',r:2.2,far:5,cap:12,damage:2.2,slow:[2,.6],tone:2,fx:['rune_circle','blast_yellow']},
        {name:'화살비 포격',r:2.8,far:5.5,cap:18,damage:3.4,stun:.8,shake:2,stop:true,tone:3,acts:['atkC','atkC'],fx:['arrow_rain','shock_ring']}]},
    archer:{
      steps:[
        {name:'빠른 홑발',reach:1,cap:0},
        {name:'바람 두 발',reach:1,cap:0,volley:2,mult:1.1,act:'atkB'},
        {name:'칼바람 화살',reach:1.15,cap:1,mult:1.2,red:'bolt_pierce',act:'atkC'},
        {name:'송곳 강궁',reach:1,cap:4,mult:1.3,push:.35,red:'bolt_pierce',act:'atkD'}],
      finishers:[
        {name:'바람 걸음',r:3,width:1.2,cap:4,damage:.5,push:.7,slow:[1,.7],retreat:.4,side:.3,tone:1,lanes:[0],fx:['bolt_single']},
        {name:'바람 걸음',r:3,width:1.2,cap:4,damage:.5,push:.7,slow:[1,.7],retreat:.4,side:.3,tone:1,lanes:[0],fx:['bolt_single']},
        {name:'바람 세 줄기',r:7.5,width:.65,cap:8,volley:3,damage:1.6,slow:[1,.7],tone:2,lanes:[0],fx:['bolt_pierce']},
        {name:'회오리 꿰뚫기',r:9,width:1.8,cap:12,linePull:.8,damage:2.2,tone:2,lanes:[0],fx:['bolt_pierce']},
        {name:'폭풍 일제사',r:9.5,width:.48,cap:30,damage:3.0,stun:.8,drawTime:.12,stop:true,tone:3,lanes:[-1.6,-.8,0,.8,1.6],fx:['bolt_pierce']}]},
    // 마법사: 무기 3종의 기본 탄은 그대로, 콤보 뼈대와 마무리는 무기 공통. 마무리 = 한기 밀치기 / 연쇄 벼락 / 서리 파도 / 중력 소용돌이.
    wizard:{
      steps:[
        {name:'마력탄',reach:1,cap:0,mult:1.05},
        {name:'튕기는 마력탄',reach:1,cap:0,mult:1.15,bounce:true},
        {name:'강화 마력탄',reach:1.25,cap:1,mult:1.35,size:1.4,acts:['atkB','atkB','atkC']},
        {name:'파동 마력탄',reach:1.1,cap:0,mult:1.30,size:1.2,splash:{r:1.8,damage:.8},acts:['atkC','atkD','atkD']}],
      finishers:[
        {name:'한기 밀치기',r:1.9,cap:8,damage:.5,push:.8,slow:[1,.7],tone:1,fx:['frost_nova']},
        {name:'한기 밀치기',r:1.9,cap:8,damage:.5,push:.8,slow:[1,.7],tone:1,fx:['frost_nova']},
        {name:'연쇄 벼락',r:6,chain:7,jump:3.4,damage:1.85,stun:.3,tone:2,fx:['lightning_strike']},
        {name:'서리 파도',r:4.6,arc:120,offsetFx:2,cap:14,damage:2.40,push:.7,slow:[2,.6],tone:2,fx:['frost_aura','frost_nova']},
        {acts:['atkD'],name:'중력 소용돌이',r:3.3,far:5.5,pull:1.2,cap:18,damage:3.65,stun:.8,shake:2,stop:true,tone:3,fx:['slash_vortex','arcane_nova']}]},
    // v2.35a 소환 법사: 본체 판정만 1부, command·summon·order(해골 군단)는 2부
    mage:{
      steps:[
        {name:'혼불 지시탄',reach:1,cap:0,mult:1.00,act:'atkA',command:'focus',summonIfBelow:true},
        {name:'연결 혼불탄',reach:1,cap:0,mult:1.10,bounce:true,act:'atkB',command:'focus'},
        {name:'뼈송곳 관통탄',reach:1.2,cap:1,mult:1.22,size:1.3,red:'bolt_pierce',acts:['atkB','atkC','atkC']},
        {name:'백골 징집탄',reach:1.1,cap:0,mult:1.25,size:1.25,splash:{r:1.6,damage:.65},acts:['atkC','atkD','atkD'],summon:{count:1,kind:'mix',healPct:.25}}],
      finishers:[
        {name:'백골 방벽진',act:'atkB',r:2.0,cap:6,damage:0.17,push:.75,slow:[1.2,.75],tone:1,fx:['ward_cyan'],order:{mode:'guard',recallNear:1.4}},
        {name:'백골 방벽진',act:'atkB',r:2.0,cap:6,damage:0.17,push:.75,slow:[1.2,.75],tone:1,fx:['ward_cyan'],order:{mode:'guard',recallNear:1.4}},
        {name:'백골 돌격령',act:'atkB',r:2.4,far:4.5,cap:8,damage:0.38,tone:2,fx:['shock_ring','slash_arc'],summon:{count:1,kind:'guard'},order:{mode:'charge',leap:2.6,mult:.85}},
        {name:'뼈화살 제사',act:'atkC',r:4.8,arc:115,offsetFx:1.8,cap:12,damage:0.55,slow:[2.0,.65],tone:2,fx:['bolt_fan','rune_circle'],summon:{count:1,kind:'archer'},order:{mode:'volley',mult:.75}},
        {acts:['atkD'],name:'무덤 군단 강림',r:3.2,far:4.8,pull:1.0,cap:16,damage:0.83,stun:.7,shake:2,stop:true,crack:true,tone:3,fx:['rune_circle','arcane_nova'],summon:{fillCap:true,promote:'giant'},order:{mode:'slam',mult:1.10}}]}},
  smallRadius:1.6,bigRadius:2.6,step:.4,seek:7,
  autoGap:.5,crowd:4,beat:.6,foot:.5,drag:12,deadZone:16,preview:{lv:5,red:300,blue:200,orange:10}
};

// 비콤보 증원도 백골 돌격령·뼈화살 제사의 병종별 명령을 쓴다.
DATA.TWO_BUTTON.jobs.mage.reinforce={
  summon:{count:1,kind:'mix'},
  order:{mode:'squad',charge:DATA.TWO_BUTTON.combo.mage.finishers[2].order,volley:DATA.TWO_BUTTON.combo.mage.finishers[3].order}
};

// v2.05c: 4대 기본 능력치(힘·민첩·체질·정신) + 자유 포인트(+2/Lv) + 치명타. MAX_LV는 30 유지(표·공식은 Lv50 대비).
DATA.STATS = {
  schema: 2,
  keys: ['str', 'dex', 'vit', 'spi'],
  labels: { str: '힘', dex: '민첩', vit: '체질', spi: '정신' },
  codes: { str: 'STR', dex: 'DEX', vit: 'VIT', spi: 'SPI' },
  icons: { str: '💪', dex: '👟', vit: '🛡', spi: '✨' },
  autoPerLv: 4,
  freePerLv: 2,
  maxDesignLv: 50,
  xpNext50: Array.from({ length: 49 }, (_, i) => i < DATA.XP_NEXT.length
    ? DATA.XP_NEXT[i]
    : 38700 + 3300 * (i + 1 - 29) + 180 * (i + 1 - 29) ** 2),
  reset: { freeMaxLv: 10, goldPerLv: 10 },
  softCaps: {
    strCarryAt: 58, strCarryScale: 0.5,
    vitHpAt: 110, vitHpScale: 4 / 6,
    spiWheelAt: 40, spiWheelScale: 0.5, spiWheelMax: 60, spiWheelMin: -20,
  },
  vitPot: { step: 10, red: 1, orange: 2.5 },
  spiBonus: { wheelPctPerPt: 0.4, bluePctPerPt: 0.4, blueMaxPct: 60, blueMinPct: -20 },
  crit: {
    enabled: true,
    base: 5,
    perDex: 0.25,
    softCap: 35,
    softScale: 0.5,
    max: 50,
    mult: 1.5,
    color: '#ffe066',
    colorBot: '#ffd24c',
  },
  classAlias: {
    knight: 'knight', dual: 'knight', berserker: 'knight', lancer: 'knight', peddler: 'knight',
    crossbow: 'crossbow', archer: 'crossbow', thrower: 'crossbow',
    wizard: 'wizard', mage: 'wizard',
  },
  classes: {
    knight: {
      base: { str: 16, dex: 8, vit: 16, spi: 8 },
      auto: { str: 1.5, dex: 0.5, vit: 1.5, spi: 0.5 },
      rec:  { str: 1.0, dex: 0, vit: 1.0, spi: 0 },
      order: ['str', 'vit', 'dex', 'spi'],
      atkPair: ['str', 'dex'],
      hp: { base: 26, perVit: 6 },
      mp: { base: -24, perSpi: 6 },
      atk: { base: 0, scale: 1, roundInt: true },
    },
    crossbow: {
      base: { str: 12, dex: 14, vit: 11, spi: 11 },
      auto: { str: 0.5, dex: 1.3, vit: 1.3, spi: 0.9 },
      rec:  { str: 0.5, dex: 1.0, vit: 0.5, spi: 0 },
      order: ['dex', 'vit', 'str', 'spi'],
      atkPair: ['dex', 'str'],
      hp: { base: 364 / 15, perVit: 20 / 3 },
      mp: { base: -38 / 3, perSpi: 10 / 3 },
      powder: { base: 100, perExtraSpi: 1 },
      atk: { base: 26 * DATA.CROSSBOW.atk / 79, scale: 80 * DATA.CROSSBOW.atk / 79, roundInt: false },
    },
    wizard: {
      base: { str: 8, dex: 12, vit: 10, spi: 18 },
      auto: { str: 0.3, dex: 1.1, vit: 1.2, spi: 1.4 },
      rec:  { str: 0.5, dex: 0, vit: 0.5, spi: 1.0 },
      order: ['spi', 'vit', 'str', 'dex'],
      atkPair: ['spi', 'str'],
      hp: { base: 401.8 / 17, perVit: 105 / 17 },
      mp: { base: 16, perSpi: 20 / 3 },
      atk: { base: -1.35, scale: 0.9, roundInt: false },
    },
  },
};

{   // v2.35a 소환 법사 능력치: 원소 법사 판을 체력 .78/.70, 공격 .86/.90, 마나 14/16으로(DATA.MAGE 비율)
  const W=DATA.STATS.classes.wizard,M=DATA.MAGE,kh=M.hp/DATA.WIZARD.hp,ka=M.atk/DATA.WIZARD.atk,km=M.mana.level/DATA.WIZARD.mana.level;
  DATA.STATS.classes.mage={...W,hp:{base:W.hp.base*kh,perVit:W.hp.perVit*kh},mp:{base:W.mp.base*km,perSpi:W.mp.perSpi*km},atk:{...W.atk,base:W.atk.base*ka,scale:W.atk.scale*ka}};
}
// v2.45a 32부 행상 두 단추 키트·능력치(DATA.PEDDLER 몸체는 KnightGear 위)
{
  const T=DATA.TWO_BUTTON,P=DATA.PEDDLER;
  T.jobs.peddler={blueCost:0,manaDrinkGap:12,shieldTaken:.80,blueShare:0,redHeal:6,blueMana:15,dryHit:.75,crowd:3,crowdRange:2.6,
    meleeDamage:{herbClub:1.00,giantPestle:1.12,censerFlail:.96}};
  T.cave.jobTaken.peddler=1.02;
  T.create.names.peddler='약장수';
  Object.assign(T.basic.weapons,{
    herbClub:{reach:1.85,cap:3,arc:105,radius:2.0,red:'slash_arc',blue:'ward_cyan'},
    giantPestle:{reach:2.05,cap:4,arc:125,radius:2.3,extra:.35,red:'slash_arc',blue:'slash_vortex'},
    censerFlail:{reach:2.45,cap:3,arc:150,radius:2.5,red:'pulse_ring',blue:'aura_gold'}});
  T.combo.peddler={
    steps:[
      {name:'공이 내려치기',act:'atkA',line:false,arc:115,reach:1,cap:0,mult:1.00,red:'slash_arc'},
      {name:'약병 튕겨치기',act:'atkA',line:false,arc:120,reach:1.05,cap:0,mult:1.08,red:'slash_arc',toss:{r:P.toss.r,splash:P.toss.splash,mult:P.toss.mult}},
      {name:'산성 분무격',act:'atkA',line:true,width:.65,reach:1.35,cap:1,mult:1.18,red:'bolt_pierce',vuln:[2.5,.10]},
      {name:'향로 대타격',act:'atkA',line:false,arc:165,reach:1.15,cap:2,mult:1.28,push:.30,red:'slash_ring',splash:{r:1.8,damage:.60},brewCharge:1}],
    finishers:[
      {name:'쓴약 뿌리기',act:'atkA',r:2.1,arc:160,cap:6,damage:.55,push:.75,slow:[1.4,.72],tone:1,fx:['ward_cyan','slash_arc']},
      {name:'쓴약 뿌리기',act:'atkA',r:2.1,arc:160,cap:6,damage:.55,push:.75,slow:[1.4,.72],tone:1,fx:['ward_cyan','slash_arc']},
      {name:'산성 약병 세례',act:'atkA',r:2.5,far:3.8,cap:10,damage:1.55,slow:[2.0,.70],tone:2,fx:['pulse_ring','blast_yellow'],brewZone:{r:2.4,dur:3.0,tick:.5,dot:.32,vuln:.12}},
      {name:'활력 향로 파동',act:'atkA',r:3.4,cap:14,damage:2.15,push:.55,stun:.45,tone:2,fx:['aura_gold','slash_ring'],partyHealPct:.08,selfAspd:[4.0,1.20]},
      {name:'대약솥 파쇄격',act:'atkA',r:3.2,offset:1.0,pull:1.1,cap:18,damage:3.25,stun:.9,shake:2,stop:true,crack:true,tone:3,fx:['arcane_nova','shock_ring'],brewZone:{r:3.0,dur:4.0,tick:.5,dot:.40,vuln:.15,atkCut:.15}}]};
  T.skills.peddler={
    red:[
      {name:'비상 농축액',taken:.85,speed:1.20,potMul:1.25,freeBrew:1,fx:['ring_silver','ward_cyan']},
      {name:'약초 가시 갑주',ring:'ring_green',taken:.76,reflect:.80,r:2.2,gap:.35,partyHealPct:.12,fx:['ward_cyan','aura_gold']},
      {name:'불로 영약 개방',ring:'ring_violet',taken:.68,power:1.35,reach:1.30,immunePush:true,r:2.8,stun:.6,freeDrink:true,fx:['rune_circle','aura_violet','aura_gold']}],
    blue:[
      {name:'연속 약병 투하',offset:1.4,r:3.6,cap:14,damage:2.30,push:.7,slow:.65,time:2.5,brewZone:{r:2.8,dur:3.5,tick:.5,dot:.35,vuln:.12},fx:['pulse_ring','blast_yellow']},
      {name:'비취 맹독 폭우',offset:1.8,r:3.8,cap:20,damage:1.85,count:3,gap:.28,stun:.75,partyHealPct:.15,fx:['rune_circle','shock_ring']},
      {name:'만병통치 야시장',r:4.5,cap:30,pull:1.5,delay:.40,damage:6.40,stun:1.2,zone:5,dot:.90,partyHealPct:.35,partyBuff:{dur:8.0,aspd:1.20,taken:.85},fx:['arcane_flare','arcane_nova','aura_gold']}]};
  DATA.STATS.classAlias.peddler='peddler';
  const K=DATA.STATS.classes.knight;
  DATA.STATS.classes.peddler={base:{str:14,dex:9,vit:15,spi:10},auto:{str:1.3,dex:.6,vit:1.4,spi:.7},rec:{str:.8,dex:0,vit:.8,spi:.4},
    order:['vit','str','spi','dex'],atkPair:['str','vit'],hp:{base:K.hp.base*P.hp,perVit:K.hp.perVit*P.hp},mp:{base:0,perSpi:4},atk:{base:0,scale:P.atk,roundInt:false}};
}
// v2.05d: 두 단추 기술 1~5단계 연마(SP) + 무기별 탭 기본기·바퀴 기술·피버·종족기 실시간 표기 규격
DATA.SKILL_MASTERY = (() => {
  const keys = ['r1', 'r2', 'r3', 'b1', 'b2', 'b3'];
  const maxRank = 5;
  const pctPerRank = 0.05; // 단계당 +5% (Lv.1=원본 100%, Lv.5=+20%, 전체 전투력 기여 약 8~10%)
  const healStep = [1, 1, 2]; // 빨강 1·2·3바퀴 즉시 회복 단계당 증가(+10→14, +22→26, +40→48)
  const resetGoldPerLv = 10;
  const cache = new Map();

  function totalSpForLv(lv) {
    // v2.35e 코덱스 검토 13: 레벨 상한 54에서 남던 2점 → 다 연마할 수 있는 만큼(6기술×4단계 = 24, Lv49)에서 멈춘다
    return Math.min(keys.length * (maxRank - 1), Math.max(0, Math.floor((Math.max(1, lv | 0) - 1) / 2)));
  }
  function emptyRanks() {
    return { r1: 1, r2: 1, r3: 1, b1: 1, b2: 1, b3: 1 };
  }
  function sanitizeRanks(raw) {
    const out = emptyRanks();
    if (!raw || typeof raw !== 'object') return out;
    for (const k of keys) {
      const v = Math.trunc(Number(raw[k]) || 1);
      out[k] = Math.max(1, Math.min(maxRank, v));
    }
    return out;
  }
  function sumSpent(ranks) {
    if (!ranks) return 0;
    let s = 0;
    for (const k of keys) s += Math.max(0, Math.min(maxRank, ranks[k] | 0 || 1) - 1);
    return s;
  }
  function keyOf(color, tier) {
    const c = color === 'red' || color === 'r' ? 'r' : color === 'blue' || color === 'b' ? 'b' : '';
    const t = tier | 0;
    return c && t >= 1 && t <= 3 ? c + t : null;
  }
  function parseKey(key) {
    if (!keys.includes(key)) return null;
    return { key, color: key[0] === 'r' ? 'red' : 'blue', tier: Number(key[1]) };
  }
  function scaleSkill(cls, color, tier, rank = 1) {
    const T = DATA.TWO_BUTTON;
    const base = T.skills[cls]?.[color]?.[tier - 1];
    if (!base) return undefined;
    const r = Math.max(1, Math.min(maxRank, rank | 0 || 1));
    if (r <= 1) return base; // Lv.1은 원본 객체 참조까지 100% 불변
    const ck = `${cls}:${color}:${tier}:${r}`;
    if (cache.has(ck)) return cache.get(ck);
    const d = r - 1;
    const mult = 1 + pctPerRank * d;
    const out = { ...base };
    if (color === 'red') {
      out.heal = T.heal[tier - 1] + healStep[tier - 1] * d;
      if (cls === 'knight') {
        if (tier === 1) {
          out.speed = +(base.speed + 0.03 * d).toFixed(4);
          out.move = +(base.move + 0.02 * d).toFixed(4);
        } else if (tier === 2) {
          out.taken = +(base.taken - 0.015 * d).toFixed(4);
          out.reflect = +(base.reflect * mult).toFixed(4);
        } else if (tier === 3) {
          out.power = +(base.power + 0.04 * d).toFixed(4);
          out.leech = +(base.leech + 0.25 * d).toFixed(2);
        }
      } else if (cls === 'crossbow') {
        if (tier === 1) {
          out.resource = base.resource + 3 * d;
          out.interval = +(base.interval - 0.015 * d).toFixed(4);
        } else if (tier === 2) {
          out.resource = base.resource + 4 * d;
          out.fragment = +(base.fragment * mult).toFixed(4);
        } else if (tier === 3) {
          out.power = +(base.power + 0.04 * d).toFixed(4);
        }
      } else if (cls === 'wizard') {
        if (tier === 1) {
          out.resource = base.resource + 3 * d;
          out.cost = +(base.cost - 0.02 * d).toFixed(4);
        } else if (tier === 2) {
          out.resource = base.resource + 4 * d;
          out.reflect = +(base.reflect * mult).toFixed(4);
        } else if (tier === 3) {
          out.reach = +Math.min(1.40, base.reach + 0.0125 * d).toFixed(4);
          out.duration = +(T.duration[tier - 1] + 0.4 * d).toFixed(2);
        }
      }
    } else {
      if (base.damage != null) out.damage = +(base.damage * mult).toFixed(4);
      if (base.dot != null) out.dot = +(base.dot * mult).toFixed(4);
      if (base.resource != null) out.resource = base.resource + 2 * d;
      if (cls === 'knight' && tier === 2 && base.stun != null) out.stun = +(base.stun + 0.05 * d).toFixed(2);
      if (cls === 'crossbow' && tier === 3 && base.lastStun != null) out.lastStun = +(base.lastStun + 0.05 * d).toFixed(2);
    }
    cache.set(ck, out);
    return out;
  }

  function fmtPct(mult) {
    const v = +(mult * 100).toFixed(2);
    return Number.isInteger(v) ? String(v) : Number.isInteger(+(v * 10).toFixed(1)) ? v.toFixed(1) : v.toFixed(2);
  }
  function fmtNum(n) {
    const v = +Number(n).toFixed(2);
    return Number.isInteger(v) ? String(v) : String(v);
  }
  function weaponName(kind) {
    const raw = DATA.CROSSBOW.weapons[kind]?.name || DATA.WIZARD.weapons[kind]?.name || DATA.KNIGHT_GEAR.names[kind] || kind;
    return String(raw).replace(/^기본 /, '');
  }
  function shieldTaken(cls, kind) {
    if (!KnightGear.oneHand(kind)) return 1;
    const T = DATA.TWO_BUTTON;
    return T.jobs[cls]?.shieldTaken ?? (cls === 'crossbow' ? DATA.CROSSBOW.shield : DATA.WIZARD.shield.wand);
  }
  function shieldGuardPct(cls, kind) {
    const taken = shieldTaken(cls, kind);
    return Math.round((1 - taken) * 100);
  }

  function weaponBasicSpec(cls, kind, redHeal=DATA.TWO_BUTTON.jobs[cls]?.redHeal) {
    const T = DATA.TWO_BUTTON, B = T.basic, J = T.jobs[cls], W = B.weapons[kind];
    if (!J || !W) return null;
    const wName = weaponName(kind);
    const oneHand = KnightGear.oneHand(kind);
    const guardPct = shieldGuardPct(cls, kind);
    let red, blue;

    if (cls === 'knight') {
      const redMult = B.damage.red;
      const finalCap = W.finalCap || Math.min(3, W.cap + 1);
      red = {
        name: W.line ? '직선 찌르기' : kind === 'greatsword' ? '넓게 베기' : '전방 베기',
        desc: W.line
          ? `전방 직선(폭 ${fmtNum(W.width)}칸) 적을 길게 꿰뚫으며 부상 시 빨간 물약으로 회복합니다.`
          : `전방 부채꼴(${W.arc}°) 적을 베며 부상 시 빨간 물약으로 회복합니다.${oneHand ? ` 방패 착용 시 받는 피해 −${guardPct}%.` : ''}`,
        damageMult: redMult,
        damagePctText: `${fmtPct(redMult)}%`,
        reach: W.reach,
        finisherReach: B.finisherReach,
        arc: W.line ? 0 : W.arc,
        lineWidth: W.line ? W.width : 0,
        rangeText: W.line ? `직선 ${fmtNum(W.reach)}×${fmtNum(W.width)}칸` : `전방 ${fmtNum(W.reach)}칸 (${W.arc}°)`,
        cap: W.cap,
        finalCap,
        rounds: 1,
        targetsText: W.cap === finalCap ? `최대 ${W.cap}마리` : `최대 ${W.cap}마리 (3단 ${finalCap}마리)`,
        healBase: redHeal,
        costText: `부상 시 빨강 1병 (+${redHeal} 회복)`,
        shortCost: `회복+${redHeal}`,
      };
      const radii = B.knightRadius.map(r => +(Math.max(W.radius || 0, r) + (W.extra || 0)).toFixed(2));
      const fullCircle = kind !== 'spear';
      blue = {
        name: kind === 'greatsword' ? '소용돌이 베기' : kind === 'spear' ? '반원 휩쓸기' : '회전 베기',
        desc: fullCircle
          ? `내 둘레 360°를 한꺼번에 베어 포위를 풉니다.${W.extra ? ` 양손검 보너스로 반경 +${fmtNum(W.extra)}칸.` : ''}`
          : `전방 ${W.arc}° 반원을 길게 휩쓸어 몰려오는 무리를 밀어냅니다.`,
        damageMult: B.damage.blue,
        damagePctText: `${fmtPct(B.damage.blue)}%`,
        radius: radii[0],
        radii,
        arc: fullCircle ? 360 : W.arc,
        rangeText: fullCircle ? `둘레 반경 ${fmtNum(radii[0])}칸 (3단 ${fmtNum(radii[2])}칸)` : `전방 반경 ${fmtNum(radii[0])}칸 (${W.arc}°)`,
        shortRange: `반경 ${fmtNum(radii[0])}칸${fullCircle ? '' : `·${W.arc}°`}`,
        cap: B.blueCap,
        rounds: 1,
        targetsText: `최대 ${B.blueCap}마리`,
        manaCost: J.blueCost,
        bottleGain: J.blueMana,
        drinkGap: J.manaDrinkGap,
        costText: `마나 ${J.blueCost} (빈칸 ${J.manaDrinkGap}+ 시 파랑 1병 +${J.blueMana})`,
        shortCost: `마나 ${J.blueCost}`,
      };
    } else if (cls === 'crossbow') {
      const rawMult = +(B.damage.red * J.damage[kind]).toFixed(4);
      const powMult = +(rawMult * J.powderBonus).toFixed(4);
      const rounds = W.rounds || 1;
      const pellet = !!W.pelletDamage;
      const totalRaw = +(rawMult * (pellet ? rounds : 1)).toFixed(4);
      const totalPow = +(powMult * (pellet ? rounds : 1)).toFixed(4);
      const finalCap = W.finalCap || W.cap;
      red = {
        name: kind === 'scatter' ? '근접 산탄 사격' : kind === 'heavybow' ? '장거리 관통 사격' : '속사 2연발',
        desc: pellet
          ? `근거리 ${rounds}발 산탄을 한꺼번에 퍼붓습니다. 화약 ${J.powderCost} 소모 시 피해 ×${J.powderBonus}배.`
          : rounds > 1
            ? `${rounds}연발 화살을 나눠 쏘며 한손 방패(피해 −${guardPct}%)를 함께 들 수 있습니다.`
            : `${fmtNum(W.reach)}칸 장거리 직선 관통살을 쏩니다. 화약 ${J.powderCost} 소모 시 피해 ×${J.powderBonus}배.`,
        damageMult: totalRaw,
        perHitMult: pellet ? rawMult : +(rawMult / rounds).toFixed(4),
        powderMult: totalPow,
        damagePctText: pellet
          ? `${fmtPct(rawMult)}%×${rounds}발 (화약 ${fmtPct(totalPow)}%)`
          : rounds > 1
            ? `${fmtPct(rawMult)}% (${rounds}연발합 · 화약 ${fmtPct(powMult)}%)`
            : `${fmtPct(rawMult)}% (화약 ${fmtPct(powMult)}%)`,
        shortDmg: pellet ? `${fmtPct(rawMult)}%×${rounds}발` : `${fmtPct(rawMult)}%${rounds > 1 ? `(${rounds}발)` : ''}`,
        reach: W.reach,
        lineWidth: B.lineWidth,
        rangeText: `직선 ${fmtNum(W.reach)}칸 (폭 ${fmtNum(B.lineWidth)}칸)`,
        cap: W.cap,
        finalCap,
        rounds,
        pelletDamage: pellet,
        targetsText: `최대 ${W.cap}마리 (3단 ${finalCap}마리)`,
        powderCost: J.powderCost,
        powderBonus: J.powderBonus,
        healBase: redHeal,
        costText: `화약 ${J.powderCost} (×${J.powderBonus}) · 부상 시 빨강 1병 (+${redHeal})`,
        shortCost: `화약 ${J.powderCost}`,
      };
      const bMult = +(B.damage.blue * J.damage[kind]).toFixed(4);
      blue = {
        name: '부채꼴 일제 사격',
        desc: `전방 ${W.arc}° 부채꼴로 ${B.fan.join('/')}발 화살을 펼쳐 쏩니다(동일 적 겹침탄 ${fmtPct(B.fanRepeat)}%).`,
        damageMult: bMult,
        damagePctText: `첫발 ${fmtPct(bMult)}% (${B.fan[0]}~${B.fan[2]}발 부채)`,
        shortDmg: `${fmtPct(bMult)}%×${B.fan[0]}발`,
        radius: W.radius,
        arc: W.arc,
        fan: [...B.fan],
        fanRepeat: B.fanRepeat,
        rangeText: `반경 ${fmtNum(W.radius)}칸 (${W.arc}°)`,
        shortRange: `${fmtNum(W.radius)}칸·${W.arc}°`,
        cap: B.blueCap,
        rounds: B.fan[0],
        targetsText: `최대 ${B.blueCap}마리 (${B.fan.join('/')}발)`,
        manaCost: 0,
        bottleGain: J.blueMana,
        drinkGap: J.powderDrinkGap,
        costText: `소모 0 · 화약 빈칸 ${J.powderDrinkGap}+ 시 파랑 1병 (+${J.blueMana})`,
        shortCost: `화약충전 +${J.blueMana}`,
      };
    } else if (cls === 'mage') {   // v2.35e 코덱스 검토 1: 소환 법사는 역류가 없다(옛 원소 법사 분기에서 NaN이 나던 것)
      const MW = DATA.MAGE.weapons[kind] || {}, MS = DATA.MAGE.summon;
      const rMult = +(B.damage.red * (J.damage[kind] ?? 1) * J.redHit).toFixed(4);
      const soloCap = MS.soloCap + (MW.extraCap || 0), partyCap = MS.partyCap + (MW.extraCap || 0);
      red = {
        name: '백골 지휘탄',
        desc: `마나 소모 없이 적을 맞히며 해골 분대의 표적을 정합니다. 해골이 모자라면 방패창병을 불러냅니다.${oneHand ? ` 방패 착용 시 받는 피해 −${guardPct}%.` : ''}`,
        damageMult: rMult,
        damagePctText: `${fmtPct(rMult)}% (해골이 주 화력)`,
        shortDmg: `${fmtPct(rMult)}%`,
        reach: W.reach,
        lineWidth: B.lineWidth,
        rangeText: `직선 ${fmtNum(W.reach)}칸`,
        cap: W.cap,
        finalCap: W.cap,
        rounds: 1,
        targetsText: `1마리 · 해골 최대 ${soloCap}기(파티 ${partyCap}기)`,
        healBase: redHeal,
        costText: `마나 0 · 부상 시 빨강 1병 (+${redHeal})`,
        shortCost: '마나 0',
      };
      blue = {
        name: '군단 증원',
        desc: `해골을 한 기 불러내고 근접병은 돌격, 궁수는 일제 사격을 합니다.`,
        damageMult: 0,
        damagePctText: '해골 증원·명령',
        shortDmg: '증원',
        radius: 0,
        radii: [0, 0, 0],
        arc: 360,
        rangeText: `해골 ${soloCap}기까지`,
        shortRange: `${soloCap}기`,
        cap: soloCap,
        rounds: 1,
        targetsText: `내 해골 (파티 ${partyCap}기)`,
        manaCost: 0,
        bottleGain: J.blueMana,
        drinkGap: J.manaDrinkGap,
        costText: `마나 0 (빈칸 ${J.manaDrinkGap}+ 시 파랑 1병 +${J.blueMana})`,
        shortCost: '마나 0',
      };
    } else {
      const rMult = +(B.damage.red * J.damage[kind] * J.redHit).toFixed(4);
      const refluxPct = Math.round(J.reflux * 100);
      red = {
        name: kind === 'waveStaff' ? '낙뢰 화살' : kind === 'vortexBook' ? '관통 마력살' : '유도 마력탄',
        desc: `마나 소모 없이 적을 타격하며 다음 파랑 주문 위력을 +${refluxPct}%(역류) 높입니다.${oneHand ? ` 방패 착용 시 받는 피해 −${guardPct}%.` : ''}`,
        damageMult: rMult,
        damagePctText: `${fmtPct(rMult)}% (+역류 ${refluxPct}%)`,
        shortDmg: `${fmtPct(rMult)}%`,
        reach: W.reach,
        lineWidth: B.lineWidth,
        bounce: B.bounce,
        rangeText: `직선 ${fmtNum(W.reach)}칸`,
        cap: W.cap,
        finalCap: 3,
        rounds: 1,
        targetsText: `1마리 (2단 도약 2 · 3단 관통 3마리)`,
        refluxPct,
        healBase: redHeal,
        costText: `마나 0 · 부상 시 빨강 1병 (+${redHeal}) · 역류 +${refluxPct}%`,
        shortCost: `마나 0·역류+${refluxPct}%`,
      };
      const bMult = +(B.damage.blue * J.damage[kind]).toFixed(4);
      const bReflux = +(bMult * (1 + J.reflux)).toFixed(4);
      const radii = [...B.wizardRadius];
      const selfCenter = kind === 'stormWand';
      const mpCost = J.mana[kind];
      blue = {
        name: kind === 'waveStaff' ? '원소 파동진' : kind === 'vortexBook' ? '마력 소용돌이' : '주변 낙뢰진',
        desc: `${selfCenter ? '내 주변' : '표적 적 중심'}에 광역 주문을 터뜨립니다. 빨강 탭 직후 역류 시 위력 ${fmtPct(bReflux)}%.`,
        damageMult: bMult,
        refluxMult: bReflux,
        damagePctText: `${fmtPct(bMult)}% (역류 ${fmtPct(bReflux)}%)`,
        shortDmg: `${fmtPct(bMult)}%`,
        radius: radii[0],
        radii,
        arc: 360,
        selfCenter,
        rangeText: `${selfCenter ? '내 주변' : '표적 중심'} 반경 ${fmtNum(radii[0])}칸 (3단 ${fmtNum(radii[2])}칸)`,
        shortRange: `${selfCenter ? '주변' : '표적'} ${fmtNum(radii[0])}칸`,
        cap: B.blueCap,
        rounds: 1,
        targetsText: `최대 ${B.blueCap}마리`,
        manaCost: mpCost,
        bottleGain: J.blueMana,
        drinkGap: J.manaDrinkGap,
        costText: `마나 ${mpCost} (빈칸 ${J.manaDrinkGap}+ 시 파랑 1병 +${J.blueMana})`,
        shortCost: `마나 ${mpCost}`,
      };
    }
    return { cls, kind, weaponName: wName, oneHand, shieldGuardPct: guardPct, red, blue };
  }

  function wheelSkillSpec(cls, color, tier, rank = 1) {
    const T = DATA.TWO_BUTTON;
    const r = Math.max(1, Math.min(maxRank, rank | 0 || 1));
    const sk = scaleSkill(cls, color, tier, r);
    if (!sk) return null;
    const cells = tier * T.perLevel;
    const barColor = T.colors[tier - 1];
    const dur = color === 'red' ? (sk.duration ?? T.duration[tier - 1]) : (sk.zone ? sk.zone * T.zoneTick : 0);
    const heal = color === 'red' ? (sk.heal ?? T.heal[tier - 1]) : 0;
    const count = sk.count || 1;
    const cap = sk.cap || T.cap;
    let desc = '', powerText = '', rangeText = '', targetsText = '', costText = '', boardLine = '';

    if (color === 'red') {
      costText = `빨강 눈금 ${cells}칸(${tier}바퀴) 소모 · 병 소모 0 · 즉시 체력 +${heal}`;
      if (cls === 'knight' && tier === 1) {
        const sp = Math.round((sk.speed - 1) * 100), mv = Math.round((sk.move - 1) * 100);
        desc = `${fmtNum(dur)}초 동안 빨강 탭 공격 속도와 이동 속도를 높이고 체력을 즉시 회복합니다.`;
        powerText = `공속 +${sp}% · 이속 +${mv}% · 즉시 회복 +${heal}`;
        rangeText = `자신 버프 (${fmtNum(dur)}초 지속)`;
        targetsText = '자신';
        boardLine = `공속+${sp}%·이속+${mv}% · 자신(${fmtNum(dur)}초) · 회복+${heal} · ${cells}칸`;
      } else if (cls === 'knight' && tier === 2) {
        const redPct = +(100 * (1 - sk.taken)).toFixed(1);
        desc = `${fmtNum(dur)}초 동안 받는 피해를 줄이고 피격 시 주변 적에게 가시 반격 피해를 줍니다.`;
        powerText = `받는 피해 −${fmtNum(redPct)}% · 반격 ${fmtPct(sk.reflect)}% · 회복 +${heal}`;
        rangeText = `반격 반경 ${fmtNum(sk.r)}칸 (${fmtNum(sk.gap)}초 간격 · ${fmtNum(dur)}초)`;
        targetsText = `반격 최대 ${cap}마리`;
        boardLine = `피해−${fmtNum(redPct)}%·반격${fmtPct(sk.reflect)}% · ${fmtNum(sk.r)}칸 · ${cap}마리 · ${cells}칸`;
      } else if (cls === 'knight' && tier === 3) {
        const pw = Math.round((sk.power - 1) * 100);
        desc = `주변 적을 기절시키고 ${fmtNum(dur)}초 동안 화력·사거리·평타 흡혈·밀침 면역을 얻습니다.`;
        powerText = `화력 ×${fmtNum(sk.power)}(+${pw}%) · 흡혈 +${fmtNum(sk.leech)} · 회복 +${heal}`;
        rangeText = `함성 반경 ${fmtNum(sk.r)}칸(기절 ${fmtNum(sk.stun)}초) · 사거리 ×${fmtNum(sk.reach)}`;
        targetsText = `함성 최대 ${cap}마리 · 밀침 면역`;
        boardLine = `화력×${fmtNum(sk.power)}·흡혈+${fmtNum(sk.leech)} · ${fmtNum(sk.r)}칸 · ${cap}마리 · ${cells}칸`;
      } else if (cls === 'crossbow' && tier === 1) {
        const faster = Math.round((1 / sk.interval - 1) * 100);
        desc = `화약을 즉시 채우고 ${fmtNum(dur)}초 동안 빨강 연사 속도를 높이며 이동 사격 감쇠를 없앱니다.`;
        powerText = `화약 +${sk.resource} · 연사 간격 ×${fmtNum(sk.interval)}(속도 +${faster}%) · 회복 +${heal}`;
        rangeText = `자신 버프 (${fmtNum(dur)}초 지속)`;
        targetsText = '자신 (이동 사격 100%)';
        boardLine = `화약+${sk.resource}·간격×${fmtNum(sk.interval)} · 자신(${fmtNum(dur)}초) · 회복+${heal} · ${cells}칸`;
      } else if (cls === 'crossbow' && tier === 2) {
        desc = `화약을 채우고 ${fmtNum(dur)}초 동안 관통 +${sk.pierce} 굵은 화살과 폭발 파편을 쏩니다.`;
        powerText = `파편 피해 ${fmtPct(sk.fragment)}% · 화약 +${sk.resource} · 회복 +${heal}`;
        rangeText = `광선 ${fmtNum(sk.beamLength)}×${fmtNum(sk.width)}칸 · 파편 반경 ${fmtNum(sk.r)}칸`;
        targetsText = `추가 관통 +${sk.pierce}마리 · 파편 최대 ${cap}마리`;
        boardLine = `파편${fmtPct(sk.fragment)}%·화약+${sk.resource} · ${fmtNum(sk.beamLength)}칸 · 관통+${sk.pierce} · ${cells}칸`;
      } else if (cls === 'crossbow' && tier === 3) {
        desc = `화약을 +${sk.resource} 채우고 ${fmtNum(dur)}초 동안 병·화약 무소모 과열 관통 광선을 쏩니다.`;
        powerText = `과열 화력 ×${fmtNum(sk.power)} · 화약 +${sk.resource} · 회복 +${heal}`;
        rangeText = `직선 광선 ${fmtNum(sk.length)}×${fmtNum(sk.width)}칸 (${fmtNum(dur)}초)`;
        targetsText = `1발당 최대 ${sk.cap}마리 관통 (빨강 무소모)`;
        boardLine = `화력×${fmtNum(sk.power)} · ${fmtNum(sk.length)}×${fmtNum(sk.width)}칸 · ${sk.cap}마리 · ${cells}칸`;
      } else if (cls === 'wizard' && tier === 1) {
        const save = Math.round((1 - sk.cost) * 100);
        desc = `주변 적을 밀쳐내고 마나를 채우며 ${fmtNum(dur)}초 동안 마력 보호막 마나 소모를 줄입니다.`;
        powerText = `마나 +${sk.resource} · 보호막 소모 −${save}% · 회복 +${heal}`;
        rangeText = `밀침 반경 ${fmtNum(sk.r)}칸 (${fmtNum(sk.push)}칸 밀침 · ${fmtNum(dur)}초)`;
        targetsText = `밀침 최대 ${cap}마리`;
        boardLine = `마나+${sk.resource}·보호막−${save}% · ${fmtNum(sk.r)}칸 · ${cap}마리 · ${cells}칸`;
      } else if (cls === 'wizard' && tier === 2) {
        const slowPct = Math.round((1 - sk.slow) * 100);
        desc = `마나를 채우고 ${fmtNum(dur)}초 동안 주변 둔화 오라와 피격 시 기절 서리 반격을 펼칩니다.`;
        powerText = `반격 피해 ${fmtPct(sk.reflect)}% · 마나 +${sk.resource} · 회복 +${heal}`;
        rangeText = `오라·반격 반경 ${fmtNum(sk.r)}칸 (둔화 −${slowPct}% · 기절 ${fmtNum(sk.stun)}초)`;
        targetsText = `주변 최대 ${cap}마리 (${fmtNum(dur)}초)`;
        boardLine = `반격${fmtPct(sk.reflect)}%·마나+${sk.resource} · ${fmtNum(sk.r)}칸 · ${cap}마리 · ${cells}칸`;
      } else if (cls === 'wizard' && tier === 3) {
        const reachPct = +((sk.reach - 1) * 100).toFixed(2);
        desc = `마나를 100% 완충하고 ${fmtNum(dur)}초 동안 모든 파랑 주문을 마나 소모 0·넓은 범위로 난사합니다.`;
        powerText = `마나 100% 완충 · 주문 범위 +${fmtNum(reachPct)}% · 지속 ${fmtNum(dur)}초 · 회복 +${heal}`;
        rangeText = `주문 반경 ×${fmtNum(sk.reach)} · 시전 간격 ×${fmtNum(sk.interval)}`;
        targetsText = '지속 중 파랑 주문 마나 소모 0';
        boardLine = `무한마나(${fmtNum(dur)}초) · 범위+${fmtNum(reachPct)}% · 전체 · ${cells}칸`;
      } else if (cls === 'mage') {   // v2.35e 코덱스 검토 1: 소환 법사 빨강 기술 설명(없어서 기술창이 터지던 것)
        const cut = Math.round((1 - (sk.taken ?? 1)) * 100);
        if (tier === 1) {
          const hp = Math.round((sk.skelHeal || 0) * 100), sp = Math.round(((sk.skelSpeed || 1) - 1) * 100);
          desc = `마나를 채우고 ${fmtNum(dur)}초 동안 받는 피해를 줄이며, 해골을 즉시 치료하고 빠르게 움직이게 합니다.`;
          powerText = `받는 피해 −${cut}% · 해골 치료 ${hp}% · 해골 이속·공속 +${sp}% · 회복 +${heal}`;
          rangeText = `자신·내 해골 (${fmtNum(dur)}초 지속)`;
          targetsText = '자신 + 내 해골 전부';
          boardLine = `피해−${cut}%·해골치료${hp}% · 자신+해골(${fmtNum(dur)}초) · ${cells}칸`;
        } else if (tier === 2) {
          const pw = Math.round(((sk.skelPower || 1) - 1) * 100);
          desc = `마나를 채우고 ${fmtNum(dur)}초 동안 받는 피해를 줄이고 맞으면 주변에 반격하며, 해골 공격력을 높입니다.`;
          powerText = `받는 피해 −${cut}% · 반격 ${fmtPct(sk.reflect)}% · 해골 공격 +${pw}% · 회복 +${heal}`;
          rangeText = `반격 반경 ${fmtNum(sk.r)}칸 (${fmtNum(sk.gap)}초 간격 · ${fmtNum(dur)}초)`;
          targetsText = `반격 최대 ${cap}마리 · 내 해골 전부`;
          boardLine = `피해−${cut}%·해골공+${pw}% · ${fmtNum(sk.r)}칸 · ${cells}칸`;
        } else {
          const pw = Math.round(((sk.power || 1) - 1) * 100), sp = Math.round(((sk.skelSpeed || 1) - 1) * 100);
          desc = `주변 적을 기절시키고 ${fmtNum(dur)}초 동안 화력과 기본 공격·콤보 마무리 사거리가 오르며, 해골이 쓰러지지 않고 빨라집니다.`;
          powerText = `화력 ×${fmtNum(sk.power)}(+${pw}%) · 받는 피해 −${cut}% · 해골 불사·이속·공속 +${sp}% · 회복 +${heal}`;
          rangeText = `기절 반경 ${fmtNum(sk.r)}칸(${fmtNum(sk.stun)}초) · 기본 공격·콤보 마무리 사거리 ×${fmtNum(sk.reach)}`;
          targetsText = `기절 최대 ${cap}마리 · 내 해골 불사`;
          boardLine = `화력×${fmtNum(sk.power)}·해골불사 · ${fmtNum(sk.r)}칸 · ${cells}칸`;
        }
      }
    } else {
      const resNote = sk.resource ? ` · 마나 +${sk.resource} 회복` : '';
      costText = `파랑 눈금 ${cells}칸(${tier}바퀴) 소모 · 병·마나 소모 0${resNote}`;
      const totalMult = +(sk.damage * count + (sk.zone ? sk.dot * sk.zone : 0)).toFixed(4);
      if (sk.zone) {
        powerText = `폭발 ${fmtPct(sk.damage)}% + 장판 ${fmtPct(sk.dot)}%×${sk.zone}회 (총 ${fmtPct(totalMult)}%)`;
      } else if (count > 1) {
        powerText = `${fmtPct(sk.damage)}%×${count}타 (총 ${fmtPct(sk.damage * count)}%)`;
      } else {
        powerText = `피해 ${fmtPct(sk.damage)}%${sk.resource ? ` · 마나 +${sk.resource}` : ''}`;
      }
      if (sk.width) {
        rangeText = `전방 직선 ${fmtNum(sk.r)}×${fmtNum(sk.width)}칸 돌진`;
      } else if (sk.arc) {
        rangeText = `전방 반경 ${fmtNum(sk.r)}칸 (${sk.arc}°)`;
      } else if (sk.offset) {
        rangeText = `전방 ${fmtNum(sk.offset)}칸 중심 반경 ${fmtNum(sk.r)}칸`;
      } else {
        rangeText = `반경 ${fmtNum(sk.r)}칸`;
      }
      const cc = [];
      if (sk.stun) cc.push(`기절 ${fmtNum(sk.stun)}초`);
      if (sk.lastStun) cc.push(`막타 기절 ${fmtNum(sk.lastStun)}초`);
      if (sk.slow) cc.push(`둔화 −${Math.round((1 - sk.slow) * 100)}%(${fmtNum(sk.time)}초)`);
      if (sk.pull) cc.push(`끌어당김 ${fmtNum(sk.pull)}칸`);
      if (sk.push) cc.push(`밀침 ${fmtNum(sk.push)}칸`);
      targetsText = `최대 ${cap}마리 · ${count}타${sk.zone ? `+장판 ${sk.zone}타` : ''}${cc.length ? ' · ' + cc.join('·') : ''}`;

      if (sk.zone) {
        boardLine = `${fmtPct(sk.damage)}%+장판${fmtPct(sk.dot)}%×${sk.zone} · ${fmtNum(sk.r)}칸 · ${cap}마리 · ${cells}칸`;
      } else if (count > 1) {
        boardLine = `${fmtPct(sk.damage)}%×${count}타 · ${fmtNum(sk.r)}칸 · ${cap}마리 · ${cells}칸`;
      } else if (sk.width) {
        boardLine = `${fmtPct(sk.damage)}% · ${fmtNum(sk.r)}×${fmtNum(sk.width)}칸 · ${cap}마리·1타 · ${cells}칸`;
      } else {
        boardLine = `${fmtPct(sk.damage)}% · ${fmtNum(sk.r)}칸${sk.arc ? `(${sk.arc}°)` : ''} · ${cap}마리·1타 · ${cells}칸`;
      }

      if (cls === 'knight' && tier === 1) desc = '둘레 적을 크게 후려쳐 피해를 주고 바깥으로 밀쳐냅니다.';
      else if (cls === 'knight' && tier === 2) desc = '전방 직선으로 돌진하며 경로의 적을 모으고 기절시킵니다.';
      else if (cls === 'knight' && tier === 3) desc = '전방 대지를 갈라 적을 기절시키고 지속 피해 장판을 남깁니다.';
      else if (cls === 'crossbow' && tier === 1) desc = '넓은 부채꼴 산탄망을 쏘아 적 무리를 밀치고 느리게 만듭니다.';
      else if (cls === 'crossbow' && tier === 2) desc = '전방에 연쇄 말뚝통 폭발을 2회 일으켜 광역 피해와 둔화를 줍니다.';
      else if (cls === 'crossbow' && tier === 3) desc = '적 밀집 지점에 4연속 하늘 포격을 퍼붓고 마지막 포격에 기절시킵니다.';
      else if (cls === 'wizard' && tier === 1) desc = '역류 마력탄을 터뜨려 주변 적을 타격하고 마나를 되찾습니다.';
      else if (cls === 'wizard' && tier === 2) desc = '3연속 줄벼락을 꽂아 적들을 기절시키고 마나를 회복합니다.';
      else if (cls === 'wizard' && tier === 3) desc = '적들을 한곳으로 끌어모은 뒤 대폭발과 소용돌이 장판을 남깁니다.';
      else if (cls === 'mage' && tier === 1) desc = '혼백을 터뜨려 주변 적을 치고 해골 2기를 불러 돌격시킵니다.';
      else if (cls === 'mage' && tier === 2) desc = '앞쪽에 백골 창을 3번 솟구쳐 기절시키고 해골이 일제히 사격합니다.';
      else if (cls === 'mage' && tier === 3) desc = '적을 끌어모아 터뜨린 뒤 해골을 가득 채우고 거신병으로 키워 광폭하게 만듭니다.';
    }

    return {
      key: keyOf(color, tier), cls, color, tier, rank: r, maxRank,
      cells, barColor, name: sk.name, skill: sk,
      desc, powerText, rangeText, targetsText, costText, boardLine,
      damageMult: sk.damage || sk.reflect || sk.fragment || 0,
      totalHitMult: color === 'blue' ? +(sk.damage * count + (sk.zone ? sk.dot * sk.zone : 0)).toFixed(4) : (sk.reflect || sk.fragment || 0),
      radius: sk.r || sk.length || sk.beamLength || 0,
      width: sk.width || 0,
      arc: sk.arc || 0,
      cap, count, zone: sk.zone || 0, dot: sk.dot || 0,
      heal, duration: dur, resource: sk.resource || 0,
    };
  }

  function feverSpec() {
    const T = DATA.TWO_BUTTON;
    return {
      name: '피버 (교차 폭주)',
      windowSec: T.feverWindow,
      needLevels: T.feverLevels,
      needCells: T.feverLevels * T.perLevel,
      duration: T.feverTime,
      cooldown: T.feverReady,
      powerMult: T.feverPower,
      speedMult: T.feverSpeed,
      rangeMult: T.feverRange,
      boardLine: `${T.feverTime}초 무소모 · 피해×${T.feverPower} · 범위×${T.feverRange}`,
      desc: `빨강+파랑 합계 ${T.feverLevels}바퀴(${T.feverLevels * T.perLevel}칸) 이상일 때 ${T.feverWindow}초 안에 빨·파·빨·파 순서로 탭하면 발동합니다.`,
      powerText: `피해 ×${T.feverPower}(+${Math.round((T.feverPower - 1) * 100)}%) · 탭 속도 ×${T.feverSpeed}(+${Math.round((T.feverSpeed - 1) * 100)}%)`,
      rangeText: `공격·기술 범위 ×${T.feverRange}(+${Math.round((T.feverRange - 1) * 100)}%)`,
      targetsText: '모든 탭·기술 범위 확대 적용',
      costText: `${T.feverTime}초 동안 물약·마나·화약 소모 0 · 재발동 대기 ${T.feverReady}초`,
    };
  }

  function raceSpec(raceId) {
    const R = DATA.RACES[raceId] || DATA.RACES.human;
    const sk = R.skill;
    let shortLine = sk.text;
    if (R.id === 'human') shortLine = `회복 ${sk.bottles}병마다 평타 +${Math.round(sk.bonus * 100)}% · 무게+${R.strength.weight}`;
    else if (R.id === 'dwarf') shortLine = `회복 ${sk.bottles}병마다 ${sk.radius}칸 ${Math.round(sk.share * 100)}% 충격`;
    else if (R.id === 'orc') shortLine = `체력 ${Math.round(sk.hpLimit * 100)}%↓ 회복 시 ${sk.radius}칸 ${Math.round(sk.share * 100)}%`;
    else if (R.id === 'scalefolk') shortLine = `회복 시 평타 ${sk.hits}회 독 ${sk.stacksPerHit}중첩·전이`;
    else if (R.id === 'beastfolk') shortLine = `회복 시 평타 ${sk.hits}회 +${Math.round(sk.share * 100)}% 덧타`;
    else if (R.id === 'elf') shortLine = `회복 시 평타 ${sk.hits}회 ${Math.round(sk.share * 100)}% 유도풍`;
    return {
      id: R.id,
      raceName: R.name,
      name: sk.name,
      boardLine: shortLine,
      desc: sk.text,
      strengthName: R.strength.name,
      strengthText: R.strength.text,
      weaknessName: R.weakness.name,
      weaknessText: R.weakness.text,
    };
  }

  return {
    schema: 1, keys, maxRank, pctPerRank, healStep, resetGoldPerLv,
    totalSpForLv, emptyRanks, sanitizeRanks, sumSpent, keyOf, parseKey, scaleSkill,
    weaponName, shieldTaken, shieldGuardPct, weaponBasicSpec, wheelSkillSpec, feverSpec, raceSpec,
  };
})();

DATA.STRONGHOLD_FRONT = {
  tiers: {
    outpost:{cap:40,initial:16,regenPerSec:.12,fallPeaceSec:240,overflowSend:24,reserveWaves:[]},
    village:{cap:80,initial:32,regenPerSec:.22,fallPeaceSec:600,overflowSend:48,reserveWaves:[18]},
    hq:{cap:120,initial:48,regenPerSec:.30,fallPeaceSec:360,overflowSend:72,reserveWaves:[25,25]}
  },
  relief:{fieldMob:1,outpostBoss:10,villageBossSibling:.25,caveMob:.4},
  triggers:{
    overflow:{ratio:1,warnSec:12,remainRatio:.35,rebuildSec:120},
    revenge:{minSourceRatio:.30,delaySec:8,count:16,costPop:14,speedMult:1.35,cooldownSec:180,passFallenSite:true},
    neglect:{visitRadius:22,step1Sec:360,mult1:1.35,step2Sec:540,mult2:1.70,prodSortieRatio:.85,prodCount:28},
    coalition:{minSides:2,ratio:.80,warnSec:20,perSideSend:60,waveBatch:20,waveGapSec:18,peaceAfterSec:240,cooldownSec:420}
  },
  caps:{worldActiveCap:180,siegeActiveCap:90,dungeonRegenScale:.25,returnGraceSec:15}
};

DATA.CAVE_POP={
  dungeons:['cave','mine','crypt','den'],
  linkedStronghold:{cave:'east-camp-4',mine:'west-camp-4',crypt:'north-camp-4',den:'south-camp-4'},
  cap:100,initial:30,regenPerSec:.18,dungeonRegenScale:.25,returnGraceSec:15,highPressureAt:80,hqRegenBoost:1.35,
  relief:{caveKill:.6,hqSyncKill:.4,eliteKill:4,bossWinPeaceSec:600},
  overflow:{warnSec:12,sendCount:{cave:48,den:52,mine:56,crypt:60},remainRatio:.30,cooldownSec:180,sameSideRetrySec:30}
};

// v2.06c 차림 색: 옷(목표 색조로 맞추기)과 쇠(무채색 부분 물들이기). 0번은 원래 그림. 빨강 계열은 쓰지 않는다.
DATA.HERO_LOOK={
  cloth:[{name:'기본',hue:null,swatch:'#8a8f98'},{name:'숲',hue:120,swatch:'#58b05a'},{name:'청록',hue:172,swatch:'#3fb8a8'},{name:'하늘',hue:208,swatch:'#4f9fe0'},{name:'보라',hue:268,swatch:'#9a6fe0'},{name:'호박',hue:42,swatch:'#e0a23f'},{name:'분홍',hue:318,swatch:'#e07fc4'}],
  metal:[{name:'기본',color:null,swatch:'#c9ced6'},{name:'청동',color:[196,140,84],swatch:'#c48c54'},{name:'황금',color:[226,190,92],swatch:'#e2be5c'},{name:'흑철',color:[92,104,128],swatch:'#5c6880'},{name:'청옥',color:[120,186,176],swatch:'#78bab0'}],
  // 동료·모험가가 개체마다 고르는 조합(옷, 쇠). 주인공 기본(0,0)은 넣지 않는다.
  // 모양(투구·갑옷): 그림이 있는 직업만. suffix는 시트 유닛 이름 뒤에 붙는다(knightS_b 등).
  shape:[{name:'기본',suffix:''},{name:'경장',suffix:'_b'},{name:'중장',suffix:'_c'}], shapeClasses:['knight','crossbow','wizard'],
  // 직업마다 모양 이름이 다르다.
  shapeNames:{knight:['기본','경장','중장'],crossbow:['기본','두건','쇠모자'],wizard:['기본','두건','망토']},
  party:[[1,0],[3,1],[4,3],[2,2],[5,4],[6,0],[1,3],[4,1],[2,0],[5,2]]
};

// v2.07a 모험가 모집·편성과 들판 4인 파티 (1단계, 수치는 모두 임시값)
DATA.ADVENTURER={
  hireBase:120,
  hirePerLv:30,
  hireCost(lv=1){return 120+Math.max(1,lv|0)*30;},
  refreshCost:50,
  freeRefreshes:1,
  rosterCap:8,
  candidates:4,
  partyCap:4,
  // v2.10h 들판 지시: 여기 지켜(누른 자리 반경을 지킴) ↔ 따라와. 주인공이 leash칸 밖으로 가면 저절로 따라와.
  order:{radius:3.5,leash:18,engage:5,color:'#72EFDD'},
  slotColors:['#7CC8FF','#72EFDD','#C77DFF','#FFE066'],
  restColor:'#6F8796',
  scale:0.95,
  spacing:0.55,
  restSec:6,
  dmg:0.35,
  hp:{knight:1.25,crossbow:0.95,wizard:0.85},
  front:{knight:8,crossbow:4,wizard:3},
  backStep:{r:1.4,dist:1.8,time:.6,gap:3.5},   // v2.22 원거리 동료 살짝 뒤로 빠지기
  classes:['knight','crossbow','wizard'],
  natureOrder:['bold','focus','guard'],
  natures:{
    bold:{id:'bold',name:'돌격',icon:'⚔',short:'⚔돌격',slot:[1.4,0],desc:'앞줄에서 가까운 적 무리에 먼저 붙음'},
    focus:{id:'focus',name:'집중',icon:'🎯',short:'🎯집중',slot:[0.15,0.9],desc:'주인공 표적·정예를 함께 협공'},
    guard:{id:'guard',name:'호위',icon:'🛡',short:'🛡호위',slot:[-1.3,-0.75],desc:'주인공에게 붙은 적·원거리 사수 견제'},
  },
  weapons:{
    knight:[
      {fieldWeapon:0,kind:'greatsword',name:'양손검',short:'양손검',unit:'knight',reach:1.9,every:0.95,targets:3,arc:150,dmgMul:1.05},
      {fieldWeapon:1,kind:'spear',name:'창',short:'창',unit:'knightP',reach:2.4,every:0.90,targets:2,lineWidth:0.55,push:0.35,dmgMul:1.0},
      {fieldWeapon:2,kind:'sword',name:'한손검·방패',short:'검·방패',unit:'knightS',reach:1.75,every:0.82,targets:2,arc:120,taken:0.75,dmgMul:0.95},
    ],
    crossbow:[
      {fieldWeapon:0,kind:'scatter',name:'산탄 석궁',short:'산탄궁',unit:'crossbow',reach:3.4,every:0.95,targets:3,arc:110,pellets:3,shot:true,dmgMul:0.52},
      {fieldWeapon:1,kind:'heavybow',name:'중석궁',short:'중석궁',unit:'crossbowH',reach:6.0,every:1.15,targets:3,lineWidth:0.50,pierce:true,shot:true,dmgMul:1.10},
      {fieldWeapon:2,kind:'handbow',name:'손석궁·방패',short:'손석궁',unit:'crossbowS',reach:4.8,every:0.88,targets:2,rounds:2,push:0.25,taken:0.85,shot:true,dmgMul:0.62},
    ],
    wizard:[
      {fieldWeapon:0,kind:'waveStaff',name:'파동 지팡이',short:'파동장',unit:'wizard',reach:5.0,every:1.15,targets:5,area:1.6,shot:true,dmgMul:0.78},
      {fieldWeapon:1,kind:'vortexBook',name:'소용돌이 서',short:'마법서',unit:'wizardB',reach:4.6,every:1.20,targets:4,area:1.7,pull:0.38,shot:true,dmgMul:0.75},
      {fieldWeapon:2,kind:'stormWand',name:'벼락봉·방패',short:'벼락봉',unit:'wizardS',reach:5.4,every:1.00,targets:3,chainRange:2.4,taken:0.85,shot:true,dmgMul:0.85},
    ],
  },
  nameFirst:['하','도','서','아','유','지','윤','민','태','연','세','수','현','라','채','강','나','다','로','온'],
  nameSecond:['린','윤','율','진','안','우','호','솔','빈','결','담','원','성','별','음','혁','은','찬','겸','아'],
};
