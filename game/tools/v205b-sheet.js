// jsc tools/v205b-sheet.js -- .
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
function check(ok, msg) { if (!ok) throw Error(msg); }

const html = readFile(root + '/index.html');
check(html.includes('<title>붉은 물약 v2.16</title>') && html.includes('<h1>붉은 물약 v2.16</h1>'), 'v2.07a 제목');

// JSC용 타이머 큐 (0.38초 길게 눌러 잠금 검증용)
let nowMs = 0, nextTimerId = 1;
const timers = new Map();
globalThis.setTimeout = (fn, ms = 0) => {
  const id = nextTimerId++;
  timers.set(id, { fn, at: nowMs + ms });
  return id;
};
globalThis.clearTimeout = id => { timers.delete(id); };
function advanceTimers(ms) {
  nowMs += ms;
  for (const [id, t] of [...timers.entries()]) {
    if (t.at <= nowMs) {
      timers.delete(id);
      t.fn();
    }
  }
}

globalThis.Option = class {};
globalThis.WORLD_MAP = { prepare: () => Promise.resolve(), draw: noop };
globalThis.requestAnimationFrame = noop;
for (const group of ['potions', 'icons']) for (const c of Object.values(ART.SPRITES[group] || {})) c.toDataURL = () => '';
for (const group of ['buildings', 'buildings2']) for (const list of Object.values(ART.SPRITES[group] || {})) for (const frames of list) frames[0].toDataURL = () => '';
document.querySelectorAll = () => [];
const node = id => document.getElementById(id);
node('continue').remove = noop;
node('world-select').add = node('pick-title').focus = node('world-close').focus = node('world-open').focus = noop;
for (const id of ['pick-options', 'classes']) node(id).appendChild = child => node(id).children.push(child);

load(root + '/js/ui.js');
UI.init();

function fmtNum(n) {
  return Math.abs(n - Math.round(n)) < 1e-6 ? String(Math.round(n)) : Number(n.toFixed(1)).toString();
}
function clickKit(kit, key = '') {
  const el = { dataset: { kit, key }, disabled: false, closest(sel) { return sel === '[data-kit]' || sel === '[data-kit="pick"]' ? this : null; } };
  node('kit-items').onclick({ target: el });
}
function holdPick(key, holdMs, movePx = 0) {
  const el = { dataset: { kit: 'pick', key }, disabled: false, closest(sel) { return sel.includes('data-kit') ? this : null; } };
  node('kit-items').onpointerdown({ button: 0, pointerId: 7, clientX: 50, clientY: 50, target: el });
  if (movePx) {
    advanceTimers(100);
    node('kit-items').onpointermove({ pointerId: 7, clientX: 50 + movePx, clientY: 50 });
    advanceTimers(holdMs);
  } else {
    advanceTimers(holdMs);
  }
  node('kit-items').onpointerup({ pointerId: 7 });
  // 손가락을 뗄 때 브라우저가 발생시키는 후속 click 시뮬레이션
  node('kit-items').onclick({ target: el });
  advanceTimers(50);
}
function readRenderedAfter(markup) {
  const pick = stat => {
    const m = markup.match(new RegExp('data-stat="' + stat + '"\\s+data-before="([^"]+)"\\s+data-after="([^"]+)"'));
    check(!!m, '비교 띠 data-stat 누락: ' + stat);
    return { before: m[1], after: m[2] };
  };
  return {
    atk: pick('atk'),
    def: pick('def'),
    maxhp: pick('maxhp'),
    weight: pick('weight'),
    aspd: pick('aspd'),
  };
}
function assertMatchesActual(p, predicted, label) {
  const actualAtk = fmtNum(p.atk);
  const actualDef = fmtNum(p.def);
  const actualHp = String(Math.ceil(p.maxhp));
  const actualWeight = GAME.weight(p).toFixed(1) + '/' + GAME.carryMax(p);
  const actualAspd = ((p.aspd || p.c.aspd || 1) * (1 + KnightGear.bonus(p, 'speed') / 100)).toFixed(2);
  check(actualAtk === predicted.atk.after, label + ' 공격 불일치: 예상=' + predicted.atk.after + ' 실제=' + actualAtk);
  check(actualDef === predicted.def.after, label + ' 방어 불일치: 예상=' + predicted.def.after + ' 실제=' + actualDef);
  check(actualHp === predicted.maxhp.after, label + ' 체력 불일치: 예상=' + predicted.maxhp.after + ' 실제=' + actualHp);
  check(actualWeight === predicted.weight.after, label + ' 무게 불일치: 예상=' + predicted.weight.after + ' 실제=' + actualWeight);
  check(actualAspd === predicted.aspd.after, label + ' 공속 불일치: 예상=' + predicted.aspd.after + ' 실제=' + actualAspd);
}

const dispatchLog = [];
const origDispatch = GAME.dispatch;
GAME.dispatch = action => {
  check(typeof JSON.stringify(action) === 'string', '직렬화 불가 action');
  dispatchLog.push(action.type + ':' + (action.op || ''));
  return origDispatch(action);
};

const rangeLabels = {
  knight: '공격 범위',
  crossbow: '타격·기술 범위',
  wizard: '주문·기술 범위',
};
const portraitUnits = {
  knight: { greatsword: 'knight', spear: 'knightP', sword: 'knightS' },
  crossbow: { scatter: 'crossbow', heavybow: 'crossbowH', handbow: 'crossbowS' },
  wizard: { waveStaff: 'wizard', vortexBook: 'wizardB', stormWand: 'wizardS' },
};

let totalEquipComparisons = 0;

for (const cls of ['knight', 'crossbow', 'wizard']) {
  localStorage.setItem('redpotion.fieldHorde', '1');
  GAME.newGame(cls, 'male', { defaultField: true });
  const w = GAME.S.world, p = w.localActor;
  [p.x, p.y] = DATA.FIELD1.spawn;
  p.lv = 12;
  p.gold = 2000;
  p.gearAsh = 20;
  p.mats.weapon = 5;
  p.mats.armor = 5;
  p.inv.east = 4; p.inv.west = 6; p.inv.north = 3; p.inv.south = 5;
  // 기본 무장 확실히 세팅
  for (const kind of ['armor', 'belt']) p.gear[kind] ??= KnightGear.item(p, kind);
  GAME.dispatch({ type: 'knightGear', actorId: p.id, op: 'autoAsh' });

  UI.openHeroSheet('equip');
  let html0 = node('kit-items').innerHTML;
  check(html0.includes('paper-doll') && html0.includes('doll-hero'), cls + ' 종이인형 배치');
  check(html0.includes('투구') && html0.includes('Lv15 예약') && html0.includes('부적') && html0.includes('Lv20 예약'), cls + ' 확장 예약 2칸 잠금 표시');
  check(!html0.includes('수리') && !html0.includes('내구'), cls + ' 수리·내구도 미포함');
  for (const g of [...Object.values(p.gear), ...p.gearBag]) {
    if (g) check(g.dur === undefined && g.maxDur === undefined, cls + ' 내구도 필드 미생성');
  }

  // 1. range 옵션 실제 값(7%, 13% 등 — 20% 고정 오표기 수정) 검증
  const wKinds = KnightGear.weaponKinds(p);
  const testWep2H = KnightGear.item(p, wKinds[0], 3);
  testWep2H.grade = 'radiant';
  testWep2H.origin = 'west';
  testWep2H.options = [{ key: 'atk', value: 4 }, { key: 'speed', value: 9 }, { key: 'range', value: 11 }];

  const testWepAlt = KnightGear.item(p, wKinds[1], 2);
  testWepAlt.grade = 'forged';
  testWepAlt.options = [{ key: 'range', value: 7 }, { key: 'multi', value: 1 }];

  const oneHandKind = wKinds.find(k => KnightGear.oneHand(k));
  const testWep1H = KnightGear.item(p, oneHandKind, 4);
  testWep1H.grade = 'radiant';
  testWep1H.options = [{ key: 'atk', value: 3 }, { key: 'str', value: 2 }, { key: 'siphon', value: 2 }];

  const testShield = KnightGear.item(p, 'shield', 3);
  testShield.grade = 'forged';
  testShield.options = [{ key: 'def', value: 2 }, { key: 'hp', value: 16 }];

  const testArmor = KnightGear.item(p, 'armor', 4);
  testArmor.grade = 'radiant';
  testArmor.origin = 'north';
  testArmor.options = [{ key: 'def', value: 3 }, { key: 'hp', value: 22 }, { key: 'weight', value: 6 }];

  const testBelt = KnightGear.item(p, 'belt', 2);
  testBelt.grade = 'forged';
  testBelt.options = [{ key: 'speed', value: 8 }, { key: 'potion', value: 2 }];

  p.gearBag = [testWep2H, testWepAlt, testWep1H, testShield, testArmor, testBelt];
  UI.openHeroSheet('equip');

  // range 11% 와 7% 가 20%로 잘못 찍히지 않는지 확인
  clickKit('pick', testWep2H.id);
  let cmpHtml = node('kit-items').innerHTML;
  check(cmpHtml.includes(rangeLabels[cls] + ' +11%') && !cmpHtml.includes(rangeLabels[cls] + ' +20%'), cls + ' range +11% 실제 값 표시');
  clickKit('pick', testWepAlt.id);
  cmpHtml = node('kit-items').innerHTML;
  check(cmpHtml.includes(rangeLabels[cls] + ' +7%') && !cmpHtml.includes(rangeLabels[cls] + ' +20%'), cls + ' range +7% 실제 값 표시');

  // 2. 비교 띠의 최종 수치 == 실제 장착 후 수치 (양손 무기, 대안 무기, 한손 무기+방패 자동 착용, 방패, 갑옷, 허리띠 전수 대조)
  for (const [idx, target] of [testWep2H, testWepAlt, testWep1H, testArmor, testBelt].entries()) {
    // 첫 탭: 선택 및 비교
    clickKit('pick', target.id);
    const rendered = node('kit-items').innerHTML;
    const predicted = readRenderedAfter(rendered);
    check(rendered.includes('공격 ' + predicted.atk.before + '→' + predicted.atk.after), cls + ' 공격 전→후 문구');
    check(rendered.includes('방어 ' + predicted.def.before + '→' + predicted.def.after), cls + ' 방어 전→후 문구');
    check(rendered.includes('체력 ' + predicted.maxhp.before + '→' + predicted.maxhp.after), cls + ' 체력 전→후 문구');
    check(rendered.includes('무게 ' + predicted.weight.before + '→' + predicted.weight.after), cls + ' 무게 전→후 문구');
    check(rendered.includes('공속 ' + predicted.aspd.before + '→' + predicted.aspd.after + '/초'), cls + ' 공속 전→후 문구');

    // 짝수 번째는 [장착하기] 단추로, 홀수 번째는 선택된 가방 칸 연속 2탭으로 장착
    if (idx % 2 === 0) clickKit('equip', target.id);
    else clickKit('pick', target.id);

    assertMatchesActual(p, predicted, cls + ':' + target.kind);
    totalEquipComparisons++;

    // 무기 장착 시 가운데 캐릭터 초상 data-cls가 현재 무장 차림과 일치하는지 확인
    if (KnightGear.slotOf(target.kind) === 'weapon') {
      const expectedPortrait = portraitUnits[cls][p.gear.weapon.kind];
      check(node('kit-items').innerHTML.includes('class="doll-hero" aria-hidden="true" data-cls="' + expectedPortrait + '"'),
        cls + ' 캐릭터 그림 차림 일치 ' + expectedPortrait);
    }
  }

  // 한손 무기를 든 상태에서 다른 방패 비교 → 장착 일치 확인
  const betterShield = KnightGear.item(p, 'shield', 5);
  betterShield.grade = 'radiant';
  betterShield.options = [{ key: 'def', value: 3 }, { key: 'hp', value: 24 }, { key: 'block', value: 10 }];
  p.gearBag.push(betterShield);
  UI.openHeroSheet('equip');
  clickKit('pick', betterShield.id);
  const shieldPred = readRenderedAfter(node('kit-items').innerHTML);
  clickKit('equip', betterShield.id);
  assertMatchesActual(p, shieldPred, cls + ':betterShield');
  totalEquipComparisons++;

  // 3. [↻ 무기순환] 단추 동작 (GAME.dispatch cycle)
  const beforeCycleKind = p.gear.weapon.kind;
  clickKit('cycle', '');
  check(p.gear.weapon && p.gear.weapon.kind !== beforeCycleKind, cls + ' 무기순환 동작');

  // 4. 장착 해제 (remove)
  const wornArmor = p.gear.armor;
  check(!!wornArmor, cls + ' 착용 갑옷 존재');
  clickKit('pick', wornArmor.id);
  clickKit('remove', wornArmor.id);
  check(p.gear.armor === null && p.gearBag.some(i => i.id === wornArmor.id), cls + ' 갑옷 장착 해제');
  // 다시 두 번 톡(선택 → 장착)으로 복구
  clickKit('pick', wornArmor.id);
  check(p.gear.armor === null, cls + ' 첫 톡은 비교만');
  clickKit('pick', wornArmor.id);
  check(p.gear.armor?.id === wornArmor.id, cls + ' 둘째 톡으로 즉시 장착');

  // 5. 길게 눌러 잠금(0.38초) 및 오작동 방지(짧은 탭·스크롤 이동 취소) + 잠금 단추 토글
  const lockTarget = p.gearBag[0];
  check(!lockTarget.locked, cls + ' 초기 미잠금');
  // 0.2초 짧은 누름은 잠금 안 됨
  holdPick(lockTarget.id, 200);
  check(!lockTarget.locked, cls + ' 0.2초 짧은 탭 잠금 미발동');
  // 15px 스크롤 이동 시 0.45초가 지나도 잠금 취소
  holdPick(lockTarget.id, 450, 15);
  check(!lockTarget.locked, cls + ' 스크롤 이동 시 길게 누르기 취소');
  // 0.40초 정지 길게 누르기 → 즉시 잠금 + 손 뗄 때 장착 오작동 없음
  holdPick(lockTarget.id, 400);
  check(lockTarget.locked === true && p.gearBag.some(i => i.id === lockTarget.id), cls + ' 0.38초 길게 눌러 잠금 성공 및 장착 미발생');
  // 잠긴 장비는 분해·판매 거부
  check(GAME.dispatch({ type: 'knightGear', actorId: p.id, op: 'salvage', id: lockTarget.id }) === '잠금·대표 장비', cls + ' 잠금 장비 분해 차단');
  check(GAME.dispatch({ type: 'knightGear', actorId: p.id, op: 'sell', id: lockTarget.id }) === '잠금·대표 장비', cls + ' 잠금 장비 판매 차단');
  // 다시 0.40초 길게 눌러 잠금 해제
  holdPick(lockTarget.id, 400);
  check(lockTarget.locked === false, cls + ' 0.38초 길게 눌러 잠금 해제');
  // 행동 줄 잠금 단추로도 잠금/해제 동작
  clickKit('pick', lockTarget.id);
  clickKit('lock', lockTarget.id);
  check(lockTarget.locked === true, cls + ' 잠금 단추 설정');
  clickKit('lock', lockTarget.id);
  check(lockTarget.locked === false, cls + ' 잠금 단추 해제');

  // 6. 분해 (salvage) & 판매 (sell) 수치 정확도
  const salvageTarget = p.gearBag[0];
  const expectedAsh = p.gearAsh + KnightGear.ash(salvageTarget);
  const bagLen0 = p.gearBag.length;
  clickKit('pick', salvageTarget.id);
  clickKit('salvage', salvageTarget.id);
  check(p.gearBag.length === bagLen0 - 1 && p.gearAsh === expectedAsh, cls + ' 장비 분해 잿가루 일치');

  const sellTarget = p.gearBag[0];
  const expectedGold = p.gold + KnightGear.sale(sellTarget);
  const bagLen1 = p.gearBag.length;
  clickKit('pick', sellTarget.id);
  clickKit('sell', sellTarget.id);
  check(p.gearBag.length === bagLen1 - 1 && p.gold === expectedGold, cls + ' 장비 판매 골드 일치');

  // 7. 대장간 강화 실패 시 영구 파괴(boom) 유지 확인
  const doomItem = KnightGear.item(p, wKinds[0], 4);
  p.gearBag.push(doomItem);
  p.mats.weapon = 3;
  const origRng = w.rng;
  w.rng = () => 0.999;
  const enhRes = GAME.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'weapon', id: doomItem.id });
  w.rng = origRng;
  check(enhRes === 'boom' && !p.gearBag.includes(doomItem) && p.gear.weapon !== doomItem, cls + ' 강화 실패 영구 파괴 유지');

  // 8. 물약·재료 서브탭 (가방 무게 포함) 확인
  clickKit('bagTab', 'items');
  const itemsHtml = node('kit-items').innerHTML;
  check(itemsHtml.includes('가방 무게 ' + GAME.weight(p).toFixed(1) + ' / ' + GAME.carryMax(p)), cls + ' 물약·재료 탭 가방 무게 표시');
  for (const token of ['빨간 물약', '주황 물약', '파란 물약', '초록 물약', '질풍 물약', '무기 주문서', '방어구 주문서', '누더기 깃 조각', '개인 금고 열기']) {
    check(itemsHtml.includes(token), cls + ' 물약·재료 항목 누락: ' + token);
  }
  clickKit('bagTab', 'gear');
  check(node('kit-items').innerHTML.includes('bag-tiles'), cls + ' 장비 가방 탭 복귀');
}

check(dispatchLog.includes('knightGear:equip') && dispatchLog.includes('knightGear:remove') &&
  dispatchLog.includes('knightGear:lock') && dispatchLog.includes('knightGear:salvage') &&
  dispatchLog.includes('knightGear:sell') && dispatchLog.includes('knightGear:cycle'), '모든 조작 GAME.dispatch 경유 확인');

print('v2.05b 장비창 JSC 검사 통과 · 세 직업 비교·장착 일치 ' + totalEquipComparisons + '건 · dispatch ' + dispatchLog.length + '회');
