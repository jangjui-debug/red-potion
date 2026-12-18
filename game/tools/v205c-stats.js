// game/에서 jsc tools/v205c-stats.js -- .
// v2.05c: 4대 기본 능력치(힘·민첩·체질·정신) + 포인트 배분 + 옛 저장 이행 + 치명타 JSC 정밀 검사
const root = arguments[0] || '.';
globalThis.keepCritEnabled = true;

// hurtMon 직접 검증을 위해 fightTest 노출 래퍼 장착
const baseLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return baseLoad(path);
  const marker = '  window.GAME = {';
  const source = readFile(path);
  (0, eval)(source.replace(marker, '  window.statFightTest = { hurtMon, fx: () => fx };\n' + marker));
};
load(root + '/tools/headless-engine.js');

{const b=(globalThis.DATA||window.DATA).WORLD_REGIONS.basin.horde;delete b.loop;delete b.wakeRadius;}   // v2.48j: 38부로 1단계 분지도 두 단추·잠든 무리가 됐다. 이 검사는 옛 분지 규칙(전부 깨어 있음·옛 물약)을 본다
globalThis.load = baseLoad;

const D = DATA, G = GAME;
function check(ok, msg) { if (!ok) throw Error('FAIL: ' + msg); }
const close = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// 0. 기본 상수·설계 제약 검증 (MAX_LV=30 유지, Lv50 대비 표·소프트캡 준비, 치명타 기본 켬, 노란 숫자·빨강 금지)
check(D.MAX_LV === 65, '최대 레벨은 30 그대로 유지 → 54(v2.35d 새 땅) → 60(v2.41m 마왕성 1단계) → 65(v2.47a 5단계)');
check(D.XP_NEXT.length === 64 && D.XP_NEXT[28] === 38700, '경험치 표 64구간(v2.47a 상한 65), Lv29→30은 그대로');
check(D.STATS.maxDesignLv === 50 && D.STATS.xpNext50.length === 49, 'Lv50 대비 경험치 표 49구간 준비');
check(D.STATS.xpNext50.slice(0, 29).every((v, i) => v === D.XP_NEXT[i]), 'Lv1~30 구간 경험치 표 100% 동일');
check(D.STATS.xpNext50.every((v, i, arr) => i === 0 || v > arr[i - 1]), 'Lv31~50 경험치 단조 증가');
check(D.STATS.autoPerLv === 4 && D.STATS.freePerLv === 2, '레벨당 자동 4 + 자유 2');
check(D.STATS.crit.enabled === true, '실제 게임 기본 치명타 스위치 enabled === true');
check(D.STATS.crit.base === 5 && D.STATS.crit.perDex === 0.25 && D.STATS.crit.max === 50 && D.STATS.crit.mult === 1.5, '치명타 기본 5% + 민첩×0.25% · 상한 50% · 1.5배');
for (const hex of [D.STATS.crit.color, D.STATS.crit.colorBot]) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  check(!!m, '치명타 색상 hex 형식 ' + hex);
  const [, r, g, b] = m.map((x, idx) => idx ? parseInt(x, 16) : 0);
  check(r >= 220 && g >= 180 && b < 140, '치명타 숫자 노란색 계열 확인(빨강 금지): ' + hex);
}

// 1. 세 직업 Lv1~30 추천 배분 수치 vs v2.05b 기준 수치 전수 검증
// v2.05b 기준 공식
function oldCarryMaxKnight(lv, race) {
  const str = Math.floor(18 + 1.0 * (lv - 1));
  const extra = lv > 18 ? str - 35 : 0;
  const pocket = race === 'human' ? D.RACES.human.strength.weight : 0;
  return Math.round(pocket + 10 + (str - extra / 2) * 2);
}

let knightExactCount = 0;
const bowDiffRows = [], wizDiffRows = [];
for (let lv = 1; lv <= 30; lv++) {
  // 1-A. 기사: Lv1~30 모든 레벨에서 체력·공격·마나·방어·무게(인간/드워프)·물약 회복량 오차 0%!
  const kHero = D.CLASSES.knight;
  const oldK = {
    hp: kHero.base.hp + kHero.grow.hp * (lv - 1),
    mp: kHero.base.mp + kHero.grow.mp * (lv - 1),
    atk: kHero.base.atk + kHero.grow.atk * (lv - 1),
    def: kHero.base.def + kHero.grow.def * (lv - 1),
  };
  const newK = G.dev.statsFor('knight', lv, kHero);
  check(newK.hp === oldK.hp, `기사 Lv${lv} 체력 오차 0% 위반 (${newK.hp} !== ${oldK.hp})`);
  check(newK.atk === oldK.atk, `기사 Lv${lv} 공격 오차 0% 위반 (${newK.atk} !== ${oldK.atk})`);
  check(newK.mp === oldK.mp, `기사 Lv${lv} 마나 오차 0% 위반 (${newK.mp} !== ${oldK.mp})`);
  check(newK.def === oldK.def, `기사 Lv${lv} 방어 오차 0% 위반 (${newK.def} !== ${oldK.def})`);

  const kHuman = { cls: 'knight', c: kHero, lv, race: 'human', up: { bag: 0, conc: 0 }, cross: {}, gear: {} };
  const kDwarf = { cls: 'knight', c: kHero, lv, race: 'dwarf', up: { bag: 0, conc: 0 }, cross: {}, gear: {} };
  check(G.carryMax(kHuman) === oldCarryMaxKnight(lv, 'human'), `기사 Lv${lv} 인간 무게 한도 일치`);
  check(G.carryMax(kDwarf) === oldCarryMaxKnight(lv, 'dwarf'), `기사 Lv${lv} 드워프 무게 한도 일치`);
  check(G.vitPotBonus('red', kHuman) === 0 && G.vitPotBonus('orange', kHuman) === 0, `기사 Lv${lv} 추천 배분 물약 보정 0`);
  check(G.spiWheelBonusPct(kHuman) === 0 && G.spiBlueBonusPct(kHuman) === 0, `기사 Lv${lv} 추천 배분 정신 보정 0%`);
  knightExactCount++;

  // 1-B. 석궁수 (modern D.CROSSBOW.hero)
  const bHero = D.CROSSBOW.hero;
  const oldB = {
    hp: +(bHero.base.hp + bHero.grow.hp * (lv - 1)).toFixed(6),
    mp: bHero.base.mp + bHero.grow.mp * (lv - 1),
    atk: +(bHero.base.atk + bHero.grow.atk * (lv - 1)).toFixed(6),
    def: +(bHero.base.def + bHero.grow.def * (lv - 1)).toFixed(6),
  };
  const newB = G.dev.statsFor('crossbow', lv, bHero);
  check(close(newB.def, oldB.def), `석궁수 Lv${lv} 방어 일치`);
  if (lv % 2 === 1) {
    check(close(newB.hp, oldB.hp, 1e-4), `석궁수 홀수 Lv${lv} 체력 오차 0 (${newB.hp} vs ${oldB.hp})`);
    check(close(newB.atk, oldB.atk, 1e-4), `석궁수 홀수 Lv${lv} 공격 오차 0 (${newB.atk} vs ${oldB.atk})`);
  } else {
    // 짝수 레벨: 자유 1점이 VIT에 먼저 들어가며 HP +3.333, ATK는 공격 계수 × 0.125만큼 감소
    check(close(newB.hp - oldB.hp, 10 / 3, 1e-3), `석궁수 짝수 Lv${lv} 체력 홀짝 편차 +3.33`);
    check(close(newB.atk - oldB.atk, -D.STATS.classes.crossbow.atk.scale * 0.125, 1e-3), `석궁수 짝수 Lv${lv} 공격 홀짝 편차`);
  }
  check(newB.powderMax === 100, `석궁수 Lv${lv} 추천 배분 화약 기력 100 유지 (${newB.powderMax})`);
  if (lv === 10) {
    const spiBow = G.dev.statsFor('crossbow', lv, bHero, null, { str: 4, dex: 4, vit: 0, spi: 10 });
    check(spiBow.powderMax === 110, '석궁수 추가 정신 +10 투자 시 화약 기력 100→110 증가');
  }
  bowDiffRows.push({ lv, oldHp: oldB.hp, newHp: newB.hp, oldAtk: oldB.atk, newAtk: newB.atk, powderMax: newB.powderMax });

  // 1-C. 법사 (modern D.WIZARD.hero)
  const wHero = D.WIZARD.hero;
  const oldW = {
    hp: +(wHero.base.hp + wHero.grow.hp * (lv - 1)).toFixed(6),
    mp: wHero.base.mp + wHero.grow.mp * (lv - 1),
    atk: +(wHero.base.atk + wHero.grow.atk * (lv - 1)).toFixed(6),
    def: +(wHero.base.def + wHero.grow.def * (lv - 1)).toFixed(6),
  };
  const newW = G.dev.statsFor('wizard', lv, wHero);
  check(newW.mp === oldW.mp, `법사 Lv${lv} 마나 전 레벨 오차 0 (${newW.mp} vs ${oldW.mp})`);
  check(close(newW.def, oldW.def), `법사 Lv${lv} 방어 일치`);
  if (lv % 2 === 1) {
    check(close(newW.hp, oldW.hp, 1e-4), `법사 홀수 Lv${lv} 체력 오차 0 (${newW.hp} vs ${oldW.hp})`);
    check(close(newW.atk, oldW.atk, 1e-4), `법사 홀수 Lv${lv} 공격 오차 0 (${newW.atk} vs ${oldW.atk})`);
  } else {
    check(close(newW.hp - oldW.hp, 52.5 / 17, 1e-3), `법사 짝수 Lv${lv} 체력 홀짝 편차 +3.09`);
    check(close(newW.atk - oldW.atk, -0.9 * 0.125, 1e-3), `법사 짝수 Lv${lv} 공격 홀짝 편차`);
  }
  wizDiffRows.push({ lv, oldHp: oldW.hp, newHp: newW.hp, oldAtk: oldW.atk, newAtk: newW.atk, mp: newW.mp });
}
check(knightExactCount === 30, '기사 Lv1~30 30개 전 레벨 오차 0% 증명 완료');

// 2. 자동 배분 기본 켬 · 수동 배분 · 미리보기 · 추천 배분 단추 한 번 · 초기화 · 교전 중 거부 · MMO 직렬화 dispatch 검증
localStorage.setItem('redpotion.fieldHorde', '1');
G.newGame('knight', 'male', { seed: 205 });
let p = G.S.p, w = G.S.world;
[p.x, p.y] = D.FIELD1.spawn; // 성안(분지 우물 앞 안전지대)
for (const k in D.NESTS) G.nestSt(k).peace = 3600;
check(p.statAuto === true && p.statPts === 0 && p.statSchema === 2, '새 캐릭터 자동 배분 기본 켬');

// 자동 배분 켬 상태에서 레벨업 → 포인트 남지 않고 추천 배분으로 즉시 성장
G.dev.gainXp(D.XP_NEXT[0] + D.XP_NEXT[1]); // Lv1 -> Lv3
check(p.lv === 3 && p.statPts === 0, '자동 배분 켬 레벨업 시 남은 포인트 0');
check(p.statAlloc.str === 2 && p.statAlloc.vit === 2 && p.maxhp === 152 && p.atk === 18 + G.gearAtk(p), 'Lv3 자동 추천 배분 수치 일치');

// 직렬화 가능한 순수 JSON 액션으로만 GAME.dispatch 호출 검증
const dispatchSerial = act => G.dispatch(JSON.parse(JSON.stringify(act)));

// 자동 배분 끔 → 레벨업 시 +2/Lv 자유 포인트 누적
check(dispatchSerial({ type: 'statAuto', actorId: p.id, value: false }), '자동 배분 끔 전환');
check(p.statAuto === false, 'statAuto === false 저장');
G.dev.gainXp(D.XP_NEXT[2] + D.XP_NEXT[3] + D.XP_NEXT[4]); // Lv3 -> Lv6 (+6점)
check(p.lv === 6 && p.statPts === 6, '자동 배분 끔 Lv3->6 자유 포인트 6점 누적');

// 잘못된 allocStats 입력 거부
check(!dispatchSerial({ type: 'allocStats', actorId: p.id, add: { str: -1, dex: 0, vit: 0, spi: 0 } }), '음수 배분 거부');
check(!dispatchSerial({ type: 'allocStats', actorId: p.id, add: { str: 1.5, dex: 0, vit: 0, spi: 0 } }), '실수 배분 거부');
check(!dispatchSerial({ type: 'allocStats', actorId: p.id, add: { str: 7, dex: 0, vit: 0, spi: 0 } }), '보유 초과 배분 거부');
check(!dispatchSerial({ type: 'allocStats', actorId: p.id, add: { str: 0, dex: 0, vit: 0, spi: 0 } }), '0점 배분 거부');
check(p.statPts === 6, '거부 후 포인트 무변화');

// 미리보기(previewStats) === 확정 후 실제 수치 100% 일치
const pending = { str: 2, dex: 2, vit: 1, spi: 1 };
const pv = G.previewStats(p, pending);
check(pv.ptsLeft === 0 && pv.pendingSum === 6, '미리보기 남은 포인트 계산');
check(dispatchSerial({ type: 'allocStats', actorId: p.id, add: pending }), '수동 포인트 확정 성공');
check(p.statPts === 0, '확정 후 남은 포인트 0');
check(p.maxhp === pv.maxhp && p.maxmp === pv.maxmp && p.atk === pv.atk && close(G.critRateOf(p), pv.critRate) && G.carryMax(p) === pv.carryMax,
  '미리보기 수치와 확정 후 실제 수치 100% 일치');

// 성안 초기화: Lv6(<=10)은 무료 초기화
p.gold = 50;
check(G.canResetStats(p, w) && G.statResetCost(p) === 0, 'Lv10 이하 성안 무료 초기화 가능');
check(dispatchSerial({ type: 'resetStats', actorId: p.id }), '성안 무료 초기화 성공');
check(p.gold === 50 && p.statPts === 10 && p.statAuto === false, '초기화 후 골드 소모 0 · 총 10점 환급 · 자동 배분 끔');
check(p.statAlloc.str === 0 && p.statAlloc.dex === 0 && p.statAlloc.vit === 0 && p.statAlloc.spi === 0, '초기화 후 투자 0');

// [⚡ 추천 배분] 단추 한 번으로 끝!
check(dispatchSerial({ type: 'allocStats', actorId: p.id, op: 'recommend' }), '추천 배분 단추 한 번 실행');
check(p.statPts === 0 && p.statAlloc.str === 5 && p.statAlloc.vit === 5, 'Lv6 기사 추천 배분(힘+5·체질+5) 한 번에 완료');
check(p.maxhp === 197 + KnightGear.bonus(p, 'hp'), '추천 배분 후 Lv6 기사 체력 197 일치');

// 체질 물약 보너스(+10 체질당 빨강 +1, 주황 +2~3) 및 정신 큰기술·파랑 보너스 검증
p.lv = 15;
p.statAuto = false;
p.statAlloc = { str: 0, dex: 0, vit: 0, spi: 0 };
p.statPts = 28;
G.dev.refreshStats(p);
const redAtZero = G.potHeal('red', p);
// 기사 Lv15 추천 체질 투자는 14점 → 24점(+10 초과) 투자 시 빨강 +1, 주황 +3
check(dispatchSerial({ type: 'allocStats', actorId: p.id, add: { str: 0, dex: 0, vit: 24, spi: 4 } }), '체질·정신 집중 배분');
check(G.potHeal('red', p) === redAtZero + 1 && G.vitPotBonus('orange', p) === 3, '추천 대비 추가 체질 +10 물약 회복량 증가');
check(G.spiWheelBonusPct(p) > 0 && G.spiBlueBonusPct(p) > 0, '추천 대비 추가 정신 큰기술·파랑 효율 증가');

// Lv15(>=11) 성안 유료 초기화: 비용 150G (15 * 10G), 골드 부족 시 거부
check(G.statResetCost(p) === 150, 'Lv15 초기화 비용 150G');
p.gold = 120;
check(!dispatchSerial({ type: 'resetStats', actorId: p.id }) && p.gold === 120, '골드 부족 시 초기화 거부');
p.gold = 200;
check(dispatchSerial({ type: 'resetStats', actorId: p.id }) && p.gold === 50 && p.statPts === 28, '150G 차감 후 Lv15 초기화 성공');

// 성밖 들판(비안전지대) 이동 시 초기화 거부 · 비전투 배분은 허용 · 교전 중 배분·초기화 모두 거부
p.x = D.FIELD1.spawn[0] + 28;
p.y = D.FIELD1.spawn[1] + 28;
check(!G.inTown(p.x, p.y), '성밖 들판 좌표 확인');
check(!G.canResetStats(p, w), '성밖 들판에서 초기화 불가');
check(dispatchSerial({ type: 'allocStats', actorId: p.id, add: { str: 2, dex: 0, vit: 0, spi: 0 } }), '비전투 들판에서는 포인트 배분 가능');
check(!dispatchSerial({ type: 'resetStats', actorId: p.id }), '성밖 들판에서 resetStats 거부');

// 교전 상태 진입 (추격 중인 몬스터 근접 + 최근 피격/타격)
p.lastCombatAt = w.t;
w.monsters.push({ id: 99901, x: p.x + 2, y: p.y + 1, hp: 50, max: 50, dead: false, state: 'chase', target: p, d: {} });
check(G.isActorInCombat(p, w), '교전 상태 감지');
check(!G.canAllocStats(p, w) && !G.canResetStats(p, w), '교전 중 배분·초기화 가능 플래그 false');
check(!dispatchSerial({ type: 'allocStats', actorId: p.id, add: { str: 1, dex: 0, vit: 0, spi: 0 } }), '교전 중 수동 배분 거부');
check(!dispatchSerial({ type: 'allocStats', actorId: p.id, op: 'recommend' }), '교전 중 추천 배분 거부');
check(!dispatchSerial({ type: 'resetStats', actorId: p.id }), '교전 중 초기화 거부');
check(p.statPts === 26, '교전 중 거부로 포인트 보존');
w.monsters.length = 0;
p.lastCombatAt = -999;

// 고향 마을에서도 초기화 허용 확인
G.newGame('knight', 'male', { homeland: true, race: 'dwarf', seed: 206 });
p = G.S.p; w = G.S.world;
p.lv = 6; p.statAuto = false; p.statAlloc = { str: 6, dex: 4, vit: 0, spi: 0 }; p.statPts = 0;
check(G.inTown(p.x, p.y) && G.canResetStats(p, w), '고향 마을 안 초기화 가능');
check(dispatchSerial({ type: 'resetStats', actorId: p.id }) && p.statPts === 10, '고향 마을 안 초기화 성공');

// 3. 옛 저장(v2.05b, statSchema 없음) 무손실 이행 & 무료 재분배 1회 지급 검증
for (const [cls, lv, opts] of [['knight', 20, {}], ['crossbow', 15, { modernBow: true }], ['wizard', 19, { modernWizard: true }]]) {
  G.newGame(cls, 'female', { seed: 300 + lv, ...opts });
  p = G.S.p; w = G.S.world;
  [p.x, p.y] = D.FIELD1.spawn;
  p.lv = lv;
  p.statAlloc = G.recommendedAlloc(cls, lv);
  p.statPts = 0;
  G.dev.refreshStats(p);
  const stExpected = G.actorBaseStats(p);
  p.maxhp = stExpected.hp + KnightGear.bonus(p, 'hp');
  p.hp = p.maxhp;
  p.maxmp = stExpected.mp;
  p.mp = p.maxmp;
  p.gold = 30; // 유료 초기화 비용(200G/150G/190G)보다 적은 골드
  G.saveGame();

  // 저장본에서 v2.05c 능력치 필드를 모두 지워 옛 v2.05b 저장 상태 재현
  const raw = G.readSave();
  delete raw.statSchema;
  delete raw.statAlloc;
  delete raw.statPts;
  delete raw.statAuto;
  delete raw.freeStatReset;
  localStorage.setItem('red-potion-save-v1', JSON.stringify(raw));

  check(G.loadGame(), cls + ' 옛 저장 불러오기 성공');
  p = G.S.p; w = G.S.world;
  for (const k in D.NESTS) G.nestSt(k).peace = 3600;
  check(p.statSchema === 2 && p.statPts === 0 && p.freeStatReset === 1, cls + ' 옛 저장 자동 추천 이행 + 무료 재분배 1회 지급');
  check(close(p.maxhp, stExpected.hp + KnightGear.bonus(p, 'hp')) && close(p.hp, p.maxhp) && close(p.atk, stExpected.atk + G.gearAtk(p)),
    cls + ' 옛 저장 이행 후 체력·공격 무손실 유지');

  // 골드가 30G뿐이어도 무료 재분배 1회권으로 Lv15~20 첫 초기화 0G 성공!
  check(G.statResetCost(p) === 0, cls + ' 무료 재분배권 보유 시 비용 0G');
  check(dispatchSerial({ type: 'resetStats', actorId: p.id }), cls + ' 무료 재분배권 1회 초기화 성공');
  check(p.gold === 30 && p.freeStatReset === 0 && p.statPts === (lv - 1) * 2, cls + ' 무료 재분배권 소모 후 골드 보존');
  // 다시 추천 배분한 뒤 두 번째 초기화는 정상 골드(lv * 10G) 요구
  check(dispatchSerial({ type: 'allocStats', actorId: p.id, op: 'recommend' }), cls + ' 재분배 완료');
  check(G.statResetCost(p) === lv * 10, cls + ' 두 번째 초기화부터 정상 비용 ' + (lv * 10) + 'G');
  check(!dispatchSerial({ type: 'resetStats', actorId: p.id }), cls + ' 두 번째 초기화는 30G로 거부');
}

// 백업 코드(RP1:) 내보내기·불러오기 왕복 보존 검증
G.newGame('knight', 'male', { seed: 404 });
p = G.S.p; [p.x, p.y] = D.FIELD1.spawn;
p.lv = 10; p.statAuto = false; p.statAlloc = { str: 5, dex: 7, vit: 2, spi: 0 }; p.statPts = 4; p.freeStatReset = 1;
G.saveGame();
const backupRes = G.exportBackup();
check(typeof backupRes.code === 'string' && backupRes.code.startsWith('RP1:'), 'RP1 백업 코드 생성');
G.newGame('wizard', 'female', { modernWizard: true, seed: 405 });
G.replaceBackup(backupRes.code);
p = G.S.p;
check(p.cls === 'knight' && p.lv === 10 && p.statAuto === false && p.statPts === 4 && p.freeStatReset === 1 &&
  p.statAlloc.str === 5 && p.statAlloc.dex === 7 && p.statAlloc.vit === 2 && p.statAlloc.spi === 0,
  'RP1 백업 코드에 statAlloc·statPts·statAuto·freeStatReset 완벽 보존');

// 4. 치명타 확률·소프트캡·상한 50%·배율 1.5배·별도 난수 무간섭·끔 스위치·합산 노란 숫자 검증
const critAtDex = dex => G.critRateOf({ cls: 'knight', lv: 1, gear: {} }, { str: 0, dex: dex - 8, vit: 0, spi: 0 });
check(close(critAtDex(8), 7.0), '민첩 8 → 치명타 7.0%');
check(close(critAtDex(40), 15.0), '민첩 40 → 치명타 15.0%');
check(close(critAtDex(120), 35.0), '민첩 120 → 소프트캡 시작 35.0%');
check(close(critAtDex(160), 40.0), '민첩 160 → 소프트캡 반감 40.0%');
check(close(critAtDex(240), 50.0), '민첩 240 → 하드캡 50.0%');
check(close(critAtDex(400), 50.0), '민첩 400 → 하드캡 50.0% 초과 불가');

// 4-A. 치명타 난수가 world.rng()와 Math.random()을 단 1회도 소비하지 않음을 증명
function measureWorldRngConsumption(critEnabled) {
  D.STATS.crit.enabled = critEnabled;
  Math.random = rng(777);
  G.newGame('knight', 'male', { seed: 777 });
  const actor = G.S.p, world = G.S.world;
  actor.lv = 20; actor.statAuto = false;
  actor.statAlloc = { str: 0, dex: 38, vit: 0, spi: 0 }; // 높은 치명타율
  actor.statPts = 0;
  let worldRngCalls = 0, mathRngCalls = 0;
  const origWorldRng = world.rng.bind(world);
  world.rng = () => { worldRngCalls++; return origWorldRng(); };
  const origMathRandom = Math.random;
  Math.random = () => { mathRngCalls++; return origMathRandom(); };
  let crits = 0;
  for (let i = 0; i < 400; i++) if (G.rollCrit(actor, world)) crits++;
  const nextWorldSample = origWorldRng();
  const nextMathSample = origMathRandom();
  return { crits, worldRngCalls, mathRngCalls, nextWorldSample, nextMathSample };
}
const runOff = measureWorldRngConsumption(false);
const runOn = measureWorldRngConsumption(true);
check(runOff.crits === 0, '치명타 끔 스위치(crit.enabled=false)에서 치명타 0회');
check(runOn.crits > 40 && runOn.crits < 120, `치명타 켬 상태에서 정상 발동 (${runOn.crits}/400회)`);
check(runOn.worldRngCalls === 0 && runOn.mathRngCalls === 0, '치명타 굴림이 world.rng / Math.random 0회 소비');
check(runOn.nextWorldSample === runOff.nextWorldSample && runOn.nextMathSample === runOff.nextMathSample,
  '치명타 켬/끔 여부가 기존 시드 난수 흐름을 전혀 바꾸지 않음');

// 동료/호위는 치명타 미발동 확인
D.STATS.crit.enabled = true;
const allyActor = { id: 999, cls: 'knight', lv: 20, ally: true };
for (let i = 0; i < 100; i++) check(!G.rollCrit(allyActor, G.S.world), '동료 행위자는 치명타 미적용');

// 4-B. 전투 피해 1.5배 & 노란 합산 숫자 확인 (들판 hurtMon + HordeTrial 무쌍)
localStorage.setItem('redpotion.fieldHorde', '0');
G.newGame('knight', 'male', { seed: 889 });
p = G.S.p; w = G.S.world;
const dummyMon = { id: 501, x: p.x + 0.25, y: p.y, hp: 1000, max: 1000, dead: false, d: { name: '허수', xp: 1, gold: 0 } };
w.monsters.push(dummyMon);
statFightTest.fx().length = 0;
w.critRng = () => 0.01;
statFightTest.hurtMon(dummyMon, 100, { ref: p });
check(dummyMon.hp === 850, '들판 hurtMon 치명타 1.5배(150) 피해');
const critFx = statFightTest.fx().find(f => f.text === '150!');
check(!!critFx && critFx.color === D.STATS.crit.color && critFx.colBot === D.STATS.crit.colorBot,
  '들판 치명타 숫자 노란색(#ffe066) 및 느낌표 표시');

// 치명타 끔 스위치에서는 critRng가 0.01이어도 평타 100 그대로!
D.STATS.crit.enabled = false;
dummyMon.hp = 1000;
statFightTest.hurtMon(dummyMon, 100, { ref: p });
check(dummyMon.hp === 900, '치명타 끔 스위치 작동 시 1.0배(100) 피해 유지');
D.STATS.crit.enabled = true;

// HordeTrial 무쌍 광역 다중 타격 합산 숫자 1개 + 1.5배 피해 확인
localStorage.setItem('redpotion.fieldHorde', '1');
G.newGame('knight', 'male', { seed: 888 });
p = G.S.p; w = G.S.world;
p.lv = 30; p.statAuto = false; p.statAlloc = { str: 0, dex: 58, vit: 0, spi: 0 }; p.statPts = 0; // DEX 80.5 → 치명타 25.125%
G.dev.refreshStats(p);
check(close(G.critRateOf(p), 25.125), '전투 시험 치명타 25.125% 설정');
const hApi = { damage: (_a, _m, mult) => 100 * (mult || 1), speed: () => 1, range: () => 2.2, drink() {}, poise() {} };
check(G.dispatch({ type: 'caveEnter', dungeon: 'mine', shuffle: true, seed: 888 }), '시험용 동굴 무쌍 진입');
const h = w.horde;
h.open = () => true; p.x = p.y = 16.5;
function runHordeSwing(critRoll) {
  h.grid.clear(); h.byId.clear(); w.monsters.length = 0; h.active = h.elites = 0; h.events.length = 0;
  HordeTrial.spawn(p, w, 3);
  for (const [idx, m] of w.monsters.entries()) {
    Object.assign(m, { x: p.x + 0.8, y: p.y + (idx - 1) * 0.15, hp: 1000, max: 1000, dead: false });
    HordeTrial.index(h, m);
  }
  p.aimX = 1; p.aimY = 0; p.lockT = 0; p.caveInput.ready[0] = 0;
  w.critRng = () => critRoll;
  HordeTrial.cast(p, w, 0, hApi);
  return h.events.filter(e => e.type === 'number');
}
const normalNums = runHordeSwing(0.99);
const critNums = runHordeSwing(0.01);
check(normalNums.length === 1 && !normalNums[0].crit, '무쌍 다중 타격 비치명 합산 숫자 1개');
check(critNums.length === 1 && critNums[0].crit === true && close(critNums[0].value, normalNums[0].value * 1.5, 1),
  `무쌍 다중 타격 치명타 → 1.5배 합산 숫자 단 1개(${normalNums[0].value} → ${critNums[0].value})`);

// 5. UI 능력치 탭 DOM·미리보기·확정·점(has-dot) 연동 검증
globalThis.Option = class {};
globalThis.WORLD_MAP = { prepare: () => Promise.resolve(), draw: noop };
globalThis.requestAnimationFrame = noop;
for (const group of ['potions', 'icons']) for (const c of Object.values(ART.SPRITES[group] || {})) c.toDataURL = () => '';
for (const group of ['buildings', 'buildings2']) for (const list of Object.values(ART.SPRITES[group] || {})) for (const frames of list) frames[0].toDataURL = () => '';
const node = id => document.getElementById(id);
const dotState = new Map();
for (const id of ['home-stat', 'hero-tab-stat']) {
  node(id).classList.toggle = (cls, flag) => { if (cls === 'has-dot') dotState.set(id, !!flag); };
  node(id).classList.contains = cls => cls === 'has-dot' && !!dotState.get(id);
}
node('continue').remove = noop;
node('world-select').add = node('pick-title').focus = node('world-close').focus = node('world-open').focus = noop;
for (const id of ['pick-options', 'classes']) node(id).appendChild = child => node(id).children.push(child);
document.querySelectorAll = () => [];
load(root + '/js/ui.js');
UI.init();

localStorage.setItem('redpotion.fieldHorde', '0');
G.newGame('knight', 'male', { seed: 909 });
p = G.S.p; [p.x, p.y] = D.FIELD1.spawn;
for (const k in D.NESTS) G.nestSt(k).peace = 3600;
p.lv = 4; p.statAuto = false; p.statAlloc = { str: 0, dex: 0, vit: 0, spi: 0 }; p.statPts = 6; p._statDirty = true;
G.dev.refreshStats(p);
UI.openHeroSheet('stat');
check(node('home-stat').classList.contains('has-dot') && node('hero-tab-stat').classList.contains('has-dot'),
  '미배분 포인트 보유 시 #home-stat · #hero-tab-stat 노란 점(has-dot) 표시');
let html = node('stat-items').innerHTML;
for (const must of ['4대 능력치', '남은 포인트', '자동 배분', '추천 배분', '초기화', '포인트 확정', '치명타']) {
  check(html.includes(must), '능력치 탭 필수 문구: ' + must);
}
for (const bad of ['내구도', '수리', '다음 단계']) {
  check(!html.includes(bad), '능력치 탭 금지 문구 미포함: ' + bad);
}

// UI [+] 클릭 미리보기 → [✓ 확정] 클릭으로 GAME.dispatch 연동 확인
node('stat-items').onclick({ target: { closest: sel => sel.includes('data-stat-act') ? { disabled: false, dataset: { statAct: 'add', statKey: 'vit' } } : null } });
html = node('stat-items').innerHTML;
check(html.includes('6 → 5점') && html.includes('▲+6'), 'UI [+] 탭 시 초록 미리보기(남은 포인트 6→5, 체력 ▲+6) 즉시 표시');
check(p.statPts === 6, '확정 전 실제 배우자 포인트는 그대로 6점');

node('stat-items').onclick({ target: { closest: sel => sel.includes('data-stat-act') ? { disabled: false, dataset: { statAct: 'commit' } } : null } });
check(p.statPts === 5 && p.statAlloc.vit === 1, 'UI [✓ 확정] 탭 시 실제 포인트 1점 체질 확정');

node('stat-items').onclick({ target: { closest: sel => sel.includes('data-stat-act') ? { disabled: false, dataset: { statAct: 'recommend' } } : null } });
check(p.statPts === 0 && !node('home-stat').classList.contains('has-dot'), 'UI [⚡ 추천 배분] 한 번으로 남은 포인트 0점 · 점(has-dot) 해제');

print(`PASS v2.05c 능력치·배분·이행·치명타 JSC 검사 통과 (기사 Lv1~30 무오차 ${knightExactCount}레벨, 석궁 ${bowDiffRows.length}레벨, 법사 ${wizDiffRows.length}레벨)`);
