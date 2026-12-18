// jsc tools/v206b-craft.js -- .
// v2.06b 석궁수·법사 특별 무기 6종 제작·두 단추 전투 효과 및 무쇠 잿가루 옵션 담금질 JSC 검사
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다

let assertions = 0;
function check(ok, msg) {
  if (!ok) throw Error('FAIL: ' + msg);
  assertions++;
}
function near(a, b, eps, msg) {
  check(Math.abs(a - b) <= eps, msg + ' (실제=' + a + ', 기대=' + b + ')');
}

const G = GAME, D = DATA, K = KnightGear, H = HordeTrial, T = D.TWO_BUTTON;

// 0. 버전 제목 · 불변 규칙 · drawTwoShot 미변경 검증
const indexHtml = readFile(root + '/index.html');
check(indexHtml.includes('<title>붉은 물약 v2.16</title>') && indexHtml.includes('<h1>붉은 물약 v2.16</h1>'), 'index.html 제목 v2.07a');
check(D.MAX_LV === 65, '최대 레벨 30 불변 → 54(v2.35d 새 땅) → 60(v2.41m 마왕성 1단계) → 65(v2.47a 5단계)');
near(D.TWO_BUTTON.gap, 0.25, 1e-9, '두 단추 탭 간격 0.25초 불변');
check(D.GEAR.weaponTable.join() === '0,1,2,3,5,6,8,14,16,19,23,27,32', '무기 강화 표 불변');
check(D.GEAR.armorTable.join() === '0,1,2,3,4,5,6,9,10,12,14,16,19', '갑옷 강화 표 불변');
check(D.GEAR.shieldTable.join() === '0,1,2,3,5,6,7,9,10,11,12,13,15', '방패 강화 표 불변');
check(D.GEAR.beltTable.join() === '0,1,2,3,5,6,7,9,10,11,12,13,15', '허리띠 강화 표 불변');

const gameJsSrc = readFile(root + '/js/game.js');
check(gameJsSrc.includes('function drawTwoShot(name,point,level,phase,size){'), 'drawTwoShot 함수 유지');

// 새 특별 무기 색상·테두리에 빨간색 금지 확인
const NEW_RECIPES = [
  ['crossbow', 'galeScatter', 'scatter', 'east', 16, 400],
  ['crossbow', 'stakeBow', 'heavybow', 'west', 16, 400],
  ['crossbow', 'frostBow', 'handbow', 'north', 16, 400],
  ['wizard', 'boneStaff', 'waveStaff', 'north', 16, 400],
  ['wizard', 'featherWand', 'stormWand', 'east', 16, 400],
  ['wizard', 'sinewBook', 'vortexBook', 'south', 16, 400],
];

function checkNotRedHex(hex, label) {
  const m = String(hex || '').match(/^#([0-9a-f]{6})$/i);
  check(!!m, label + ' 유효한 6자리 색상 ' + hex);
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  check(!(r > 180 && g < 110 && b < 100), label + ' 빨강 계열 금지 위반: ' + hex);
}

for (const [, key, kind, matKey, matCnt, goldCost] of NEW_RECIPES) {
  const rec = D.KNIGHT_GEAR.recipes[key];
  check(Array.isArray(rec) && rec[1] === kind && rec[2][matKey] === matCnt && rec[3] === goldCost,
    key + ' 레시피 구조 일치');
  for (const lv of [0, 4, 7]) {
    const info = K.specialInfo(key, lv);
    check(!!info && info.kind === kind && info.kindLabel.length >= 2, key + ' specialInfo 이름표 확인');
    checkNotRedHex(info.accent, key + ' accent');
    checkNotRedHex(info.border, key + ' border lv' + lv);
  }
}

// UI 헤드리스 구동 및 GAME.dispatch 직렬화 감시
function upgradeNode(el) {
  if (el._upgraded) return el;
  el._upgraded = true;
  const classes = new Set();
  el.classList = {
    add: (...names) => names.forEach(n => n && classes.add(n)),
    remove: (...names) => names.forEach(n => classes.delete(n)),
    toggle: (n, force) => {
      const on = force === undefined ? !classes.has(n) : !!force;
      if (on) classes.add(n); else classes.delete(n);
      return on;
    },
    contains: n => classes.has(n),
  };
  el._listeners = {};
  el.addEventListener = (ev, fn) => { (el._listeners[ev] ||= []).push(fn); };
  el.fire = (ev, payload = {}) => { for (const fn of el._listeners[ev] || []) fn(payload); };
  el.scrollTop = 0;
  el.style.setProperty = noop;
  return el;
}
const origGetById = document.getElementById.bind(document);
document.getElementById = id => upgradeNode(origGetById(id));
upgradeNode(document.body);

globalThis.Option = class {};
globalThis.WORLD_MAP = { prepare: () => Promise.resolve(), draw: noop };
globalThis.requestAnimationFrame = noop;
for (const group of ['potions', 'icons']) for (const c of Object.values(ART.SPRITES[group] || {})) c.toDataURL = () => '';
for (const group of ['buildings', 'buildings2']) for (const list of Object.values(ART.SPRITES[group] || {})) for (const frames of list) frames[0].toDataURL = () => '';
document.querySelectorAll = () => [];

const node = id => document.getElementById(id);
const hudWhoNode = upgradeNode(element());
node('hud').querySelector = sel => sel === '.who' ? hudWhoNode : upgradeNode(element());
node('shop-to-equip').querySelector = sel => sel === 'span' ? node('shop-to-equip-label') : null;
node('continue').remove = noop;
node('world-select').add = node('pick-title').focus = node('world-close').focus = node('world-open').focus = node('ledger-close').focus = noop;
for (const id of ['pick-options', 'classes']) node(id).appendChild = child => node(id).children.push(child);
for (const id of ['shop', 'world-map', 'stages', 'town', 'treasury-ledger']) node(id).classList.add('hidden');

load(root + '/js/ui.js');
UI.init();

let dispatchCount = 0;
const origDispatch = G.dispatch;
G.dispatch = action => {
  const s = JSON.stringify(action);
  check(typeof s === 'string' && s.length > 2, 'GAME.dispatch 직렬화 가능 검증');
  dispatchCount++;
  return origDispatch(action);
};

function clickForgeKit(kit, key = '', extraDataset = {}) {
  const el = {
    dataset: { kit, key: String(key), ...extraDataset },
    disabled: false,
    closest(sel) { return sel === '[data-kit]' ? this : null; },
  };
  return UI.forgeClick({ target: el });
}

// 1. 6종 특별 무기 제작 성공 · 재료 부족 · 골드 부족 · 가방 가득 · 타 직업 제작 차단 검증
for (const [cls, key, kind, matKey, matNeed, goldNeed] of NEW_RECIPES) {
  localStorage.data.clear();
  G.newGame(cls, 'female', { seed: 2062, defaultField: true, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  w.bld.smithy = 1;
  p.gearBag = [];
  p.gold = goldNeed;
  p.gearAsh = 7;

  // (a) 재료 부족 (15개 < 16개)
  p.inv[matKey] = matNeed - 1;
  check(G.dispatch({ type: 'knightGear', op: 'craft', key }) === '재료 부족', key + ' 재료 부족 거부');
  check(p.gold === goldNeed && p.inv[matKey] === matNeed - 1 && p.gearBag.length === 0, key + ' 재료 부족 시 재화 보존');

  // (b) 골드 부족 (399G < 400G)
  p.inv[matKey] = matNeed;
  p.gold = goldNeed - 1;
  check(G.dispatch({ type: 'knightGear', op: 'craft', key }) === '골드 부족', key + ' 골드 부족 거부');
  check(p.inv[matKey] === matNeed && p.gearBag.length === 0, key + ' 골드 부족 시 재료 보존');

  // (c) 타 직업 제작 차단
  const wrongKey = cls === 'crossbow' ? 'boneStaff' : 'frostBow';
  p.gold = goldNeed;
  p.inv.north = 20;
  check(G.dispatch({ type: 'knightGear', op: 'craft', key: wrongKey }) === '없는 장비', key + ' 타 직업 레시피 차단');

  // (d) 가방 가득 시 차단
  while (p.gearBag.length < D.KNIGHT_GEAR.capacity) p.gearBag.push(K.item(p, 'belt'));
  p.inv[matKey] = matNeed;
  check(G.dispatch({ type: 'knightGear', op: 'craft', key }) === '가방이 가득 찼다', key + ' 가방 가득 시 거부');
  p.gearBag = [];

  // (e) 대장간 UI [제작] 탭 통해 실제 제작 성공 & 장착 & +3/+4/+7 단계별 발현 수치 확인
  UI.openShop('forge', 'smithy');
  clickForgeKit('tab', 'craft');
  const craftHtml = node('forge').innerHTML;
  check(craftHtml.includes(D.KNIGHT_GEAR.recipes[key][0]) && craftHtml.includes(K.specialInfo(key, 0).kindLabel),
    key + ' 제작 탭 카드 및 무기 종류 이름표 표시');
  check(!craftHtml.includes(cls === 'crossbow' ? '묵은뼈 파동장' : '서리뼈 손석궁'), key + ' 제작 탭 타 직업 무기 비노출');

  p.inv[matKey] = matNeed;
  p.gold = goldNeed + 50;
  clickForgeKit('craft', key);
  check(p.gearBag.length === 1 && p.inv[matKey] === 0 && p.gold === 50 && p.gearAsh === 7, key + ' 제작 성공 및 정확한 비용 차감(잿가루 0)');
  const crafted = p.gearBag[0];
  check(crafted.kind === kind && crafted.special === key && crafted.lv === 0 && !crafted.grade && crafted.options.length === 0,
    key + ' 제작 아이템 속성 확인');

  // 장착 후 +3(미발현=0) -> +4(발현) -> +7(각성) power 확인
  check(G.dispatch({ type: 'knightGear', op: 'equip', id: crafted.id }) === 'ok' && p.gear.weapon === crafted, key + ' 장착 성공');
  const expectedVals = D.KNIGHT_GEAR.recipes[key][4];
  crafted.lv = 3;
  check(K.power(p, key) === 0, key + ' +3 미발현 power=0');
  crafted.lv = 4;
  near(K.power(p, key), expectedVals[0], 1e-9, key + ' +4 발현 power');
  crafted.lv = 7;
  near(K.power(p, key), expectedVals[1], 1e-9, key + ' +7 각성 power');
}

// 기사로 열었을 때 기존 특별 레시피 11개만 유지되는지 확인
{
  localStorage.data.clear();
  G.newGame('knight', 'male', { seed: 206 });
  const p = G.S.p;
  [p.x, p.y] = D.FIELD1.spawn;
  UI.openShop('forge', 'smithy');
  clickForgeKit('tab', 'craft');
  const matches = node('forge').innerHTML.match(/data-kit="craft"/g) || [];
  check(matches.length === 11, '기사 제작 탭 레시피 11종 유지: ' + matches.length);
}

// 2. 6종 특별 무기가 두 단추 전투(twoActive)에서 실제로 작동하는지 검증
function createTwoArena(cls) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  G.newGame(cls, 'female', { seed: 2063, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
  const w = G.S.world, p = w.localActor;
  G.dispatch({ type: 'fieldStageNext' });
  G.dispatch({ type: 'fieldCamp' });
  G.dispatch({ type: 'twoOption', key: 'enabled' });
  [p.x, p.y] = D.FIELD1.spawn;
  p.lv = 10;
  p.gold = 5000;
  G.dispatch({ type: 'caveEnter', dungeon: 'cave', shuffle: true, seed: 2063 });
  const h = w.horde, c = h.cave;
  c.phase = 'fight';
  p.x = 16.5; p.y = 16.5;
  h.open = h.shotTile = () => true;
  check(H.twoActive(p, w), cls + ' 두 단추 전투 활성 상태');
  const api = { damage: (a, m, n) => 100 * n, tapDamage: (a, ww, m, n) => 100 * n, range: a => G.playerRange(a), speed: a => a.aspd, poise() {} };

  function spawnAt(coords, hp = 5000) {
    h.grid.clear(); h.byId.clear(); w.monsters.length = 0; h.active = h.elites = 0;
    h.rings.length = 0; h.twoEffects = []; h.spellFx = []; h.vortices = [];
    H.spawn(p, w, coords.length);
    for (const [i, m] of w.monsters.entries()) {
      const [ox, oy] = Array.isArray(coords[i]) ? coords[i] : [coords[i], 0];
      Object.assign(m, { hp, max: hp, x: p.x + ox, y: p.y + oy, slowUntil: 0, slowMul: 1, stunUntil: 0, frostChilledUntil: 0, hordeOpen: h.open });
      H.index(h, m);
    }
    return w.monsters;
  }
  function tick(dt) {
    G.S.t += dt;
    w.t = G.S.t;
    H.twoTick(p, w, api);
  }
  function resetWeapon(kind, lv = 0, special = null) {
    delete p.twoFight;
    p.galeBoostUntil = 0; p.galeBoostMove = 1; p.sinewKills = 0;
    p.twoOptions.auto = false; p.moving = false; p.lockT = 0;
    p.maxhp = 1000; p.hp = 800; p.maxmp = 300; p.mp = 250;
    p.inv.red = 100; p.inv.blue = 100; p.inv.orange = 0;
    p.gear.weapon = K.item(p, kind, lv, special);
    p.gear.shield = K.oneHand(kind) ? K.item(p, 'shield', 0) : null;
    K.sync(p);
    w.t = G.S.t;
    tick(0.01);
    return p.twoFight;
  }
  function tap(color) {
    w.t = G.S.t;
    return H.twoPress(p, w, { color, phase: 'tap' }, api);
  }
  return { w, p, h, api, spawnAt, tick, resetWeapon, tap };
}

// 2-1. 석궁수 특별 무기 3종 두 단추 전투 검증
{
  const A = createTwoArena('crossbow');
  const origRollCrit = G.rollCrit;
  G.rollCrit = () => false; // 치명타 난수를 배제해 정확한 탄수·피해·효과 비교

  // (1) 바람깃 산탄궁 (galeScatter): 산탄 발수 +1/+2 & 바람걸음 이속 +12%/+20% & 부채꼴 탄수 증가
  A.resetWeapon('scatter', 3, 'galeScatter');
  let mobs = A.spawnAt([1.5]);
  A.tap('red');
  const dmg3 = 5000 - mobs[0].hp;
  check(A.p.twoFight.lastBasic.rounds === 3 && nearVal(H.twoMove(A.p, A.w), 1.0), '바람깃 산탄궁 +3 기본 3발 · 이속 1.0');

  A.resetWeapon('scatter', 4, 'galeScatter');
  mobs = A.spawnAt([1.5]);
  A.tap('red');
  const dmg4 = 5000 - mobs[0].hp;
  check(A.p.twoFight.lastBasic.rounds === 4 && nearVal(dmg4 / dmg3, 4 / 3) && nearVal(H.twoMove(A.p, A.w), 1.12),
    '바람깃 산탄궁 +4 발현: 4발 산탄 + 바람걸음 이속 1.12');
  check(A.h.rings.length > 0 && A.h.twoEffects.some(e => e.name === 'bolt_fan'), '바람깃 산탄궁 +4 바람 부채·고리 시각 연출');

  A.resetWeapon('scatter', 7, 'galeScatter');
  mobs = A.spawnAt([1.5]);
  A.tap('red');
  const dmg7 = 5000 - mobs[0].hp;
  check(A.p.twoFight.lastBasic.rounds === 5 && nearVal(dmg7 / dmg3, 5 / 3) && nearVal(H.twoMove(A.p, A.w), 1.20),
    '바람깃 산탄궁 +7 각성: 5발 산탄 + 바람걸음 이속 1.20');
  A.tick(0.3);
  const hpBeforeFan = mobs[0].hp;
  A.tap('blue');
  check(A.p.twoFight.lastBasic.fanCount === 7 && mobs[0].hp < hpBeforeFan, '바람깃 산탄궁 +7 파랑 부채꼴 5→7발 발사');

  // (2) 무쇠심 중석궁 (stakeBow): 관통 +2/+3 & 명중 적 밀침 & +7 끝단 반경 1.6칸 충격파 65%
  const lineCoords = Array.from({ length: 8 }, (_, i) => [1.0 + i * 0.5, 0]);
  A.resetWeapon('heavybow', 3, 'stakeBow');
  mobs = A.spawnAt(lineCoords);
  const xBefore3 = mobs[0].x;
  A.tap('red');
  check(mobs.filter(m => m.hp < 5000).length === 3 && nearVal(mobs[0].x, xBefore3), '무쇠심 중석궁 +3 기본 3마리 관통 · 밀침 없음');

  A.resetWeapon('heavybow', 4, 'stakeBow');
  mobs = A.spawnAt(lineCoords);
  const xBefore4 = mobs[0].x;
  A.tap('red');
  check(mobs.filter(m => m.hp < 5000).length === 5 && mobs[0].x > xBefore4 + 0.4, '무쇠심 중석궁 +4 발현: 5마리 관통 + 직선 밀침');

  A.resetWeapon('heavybow', 7, 'stakeBow');
  // 6마리 일렬 + 6번째 표적(x=3.5) 옆(y=1.1, 직선 사선 밖이지만 충격파 반경 1.6 안!)에 측면 적 배치
  mobs = A.spawnAt([...lineCoords.slice(0, 6), [3.5, 1.1]]);
  const flankMob = mobs[6];
  A.tap('red');
  check(mobs.slice(0, 6).every(m => m.hp < 5000) && flankMob.hp < 5000,
    '무쇠심 중석궁 +7 각성: 6마리 관통 + 끝단 반경 1.6칸 충격파로 사선 밖 적 타격');
  check(A.h.twoEffects.some(e => e.name === 'shock_ring'), '무쇠심 중석궁 +7 끝단 shock_ring 시각 연출');

  // (3) 서리뼈 손석궁 (frostBow): 사격 서리 둔화 2초(75%)/3초(60%) & +7 서리 처치 시 화약 +4 회복
  A.resetWeapon('handbow', 3, 'frostBow');
  mobs = A.spawnAt([2.0]);
  A.tap('red');
  check(!mobs[0].slowUntil, '서리뼈 손석궁 +3 서리 둔화 미발동');

  A.resetWeapon('handbow', 4, 'frostBow');
  mobs = A.spawnAt([2.0]);
  A.tap('red');
  check(mobs[0].slowUntil > A.w.t + 1.9 && nearVal(mobs[0].slowMul, 0.75) && A.h.twoEffects.some(e => e.name === 'frost_nova'),
    '서리뼈 손석궁 +4 발현: 2초 75% 서리 둔화 + frost_nova 시각 연출');

  A.resetWeapon('handbow', 7, 'frostBow');
  A.p.twoFight.powder = 50;
  mobs = A.spawnAt([[1.8, 0], [2.4, 0]], 30); // 2마리 모두 처치 가능한 낮은 체력
  A.tap('red'); // 발사 시 화약 3 소모(50→47) 후 2마리 서리 처치로 +4*2=+8 회복 → 55
  check(mobs[0].dead && mobs[1].dead && A.p.twoFight.powder === 55,
    '서리뼈 손석궁 +7 각성: 둔화 적 2마리 처치로 화약 47→55(+8) 회복: 실제=' + A.p.twoFight.powder);

  G.rollCrit = origRollCrit;
}

function nearVal(a, b, eps = 1e-4) {
  return Math.abs(a - b) <= eps;
}

// 2-2. 법사 특별 무기 3종 두 단추 전투 검증
{
  const A = createTwoArena('wizard');
  const origRollCrit = G.rollCrit;
  G.rollCrit = () => false;

  // (4) 묵은뼈 파동장 (boneStaff): 파랑 파동 반경 +20%/+35% + 1단계부터 서리 둔화 + 바깥 밀침
  // 표적 중심(x+1.0)에서 2.0칸 떨어진 적(x+3.0)은 기본 반경 1.8 밖이지만 +4(2.16)·+7(2.43) 안!
  A.resetWeapon('waveStaff', 3, 'boneStaff');
  let mobs = A.spawnAt([[1.0, 0], [3.0, 0]]);
  A.tap('blue');
  check(mobs[0].hp < 5000 && mobs[1].hp === 5000 && !mobs[0].slowUntil,
    '묵은뼈 파동장 +3 기본 반경(1.8) · 1단계 둔화 없음');

  A.resetWeapon('waveStaff', 4, 'boneStaff');
  mobs = A.spawnAt([[1.0, 0], [3.0, 0]]);
  const outerX0 = mobs[1].x;
  A.tap('blue');
  check(mobs[0].hp < 5000 && mobs[1].hp < 5000 && mobs[1].slowUntil > A.w.t + 1.9 && mobs[1].x > outerX0 + 0.3,
    '묵은뼈 파동장 +4 발현: 반경 +20%(2.16칸) 확장 타격 + 서리 둔화 + 바깥 밀침');
  check(A.h.twoEffects.some(e => e.name === 'frost_nova'), '묵은뼈 파동장 +4 frost_nova 시각 연출');

  A.resetWeapon('waveStaff', 7, 'boneStaff');
  mobs = A.spawnAt([[1.0, 0], [3.35, 0]]); // 중심(1.0)에서 2.35칸 거리 -> +7 반경(2.43)에서만 피격!
  A.tap('blue');
  check(mobs[1].hp < 5000 && nearVal(mobs[1].slowMul, 0.65),
    '묵은뼈 파동장 +7 각성: 반경 +35%(2.43칸) 확장 타격 + 강한 서리 둔화(65%)');

  // (5) 깃털 벼락봉 (featherWand): 주변 낙뢰진 밖 연쇄 번개 +2/+3마리 도약 & +7 3회 시전마다 추가 벼락 기둥
  const chainCoords = [[1.0, 0], [3.0, 0], [5.0, 0], [7.0, 0]];
  A.resetWeapon('stormWand', 3, 'featherWand');
  mobs = A.spawnAt(chainCoords);
  A.tap('blue');
  check(mobs.filter(m => m.hp < 5000).length === 1, '깃털 벼락봉 +3 주변 반경 1.8 안 1마리만 타격');

  A.resetWeapon('stormWand', 4, 'featherWand');
  mobs = A.spawnAt(chainCoords);
  A.tap('blue');
  check(mobs.filter(m => m.hp < 5000).length === 3 && A.p.twoFight.lastBasic.chained === 2 && A.h.twoEffects.some(e => e.name === 'chain_arc'),
    '깃털 벼락봉 +4 발현: 반경 밖 +2마리 연쇄 번개 도약(총 3마리 타격 + chain_arc 연출)');

  A.resetWeapon('stormWand', 7, 'featherWand');
  mobs = A.spawnAt(chainCoords);
  A.tap('blue');
  const firstCastDmg = 5000 - mobs[0].hp;
  check(mobs.filter(m => m.hp < 5000).length === 4 && A.p.twoFight.lastBasic.chained === 3,
    '깃털 벼락봉 +7 각성: 반경 밖 +3마리 연쇄 번개 도약(총 4마리 타격)');
  A.tick(0.3); A.tap('blue');
  const beforeThirdHp = mobs[0].hp;
  A.tick(0.3); A.tap('blue'); // 3번째 파랑 시전 -> 추가 80% 낙뢰 기둥 + 0.5초 기절!
  const thirdCastDmg = beforeThirdHp - mobs[0].hp;
  check(thirdCastDmg > firstCastDmg + 70 && mobs[0].stunUntil > A.w.t + 0.4 && A.h.spellFx.some(e => e.column),
    '깃털 벼락봉 +7 각성: 3번째 시전 추가 낙뢰 기둥(+80% 피해 · 0.5초 기절 · 번개 기둥 연출)');

  // (6) 질긴가죽 마법서 (sinewBook): 적 끌어당기는 잔류 소용돌이 장판 2회/3회 & +7 3처치마다 체력·마나 +3
  A.resetWeapon('vortexBook', 3, 'sinewBook');
  mobs = A.spawnAt([[2.0, 0], [3.5, 0]]);
  A.tap('blue');
  check(!A.p.twoFight.sinewZones?.length, '질긴가죽 마법서 +3 잔류 소용돌이 미생성');

  A.resetWeapon('vortexBook', 4, 'sinewBook');
  mobs = A.spawnAt([[2.0, 0], [3.4, 0]]);
  const pullStart = mobs[1].x;
  A.tap('blue');
  check(mobs[1].x < pullStart - 0.3 && A.p.twoFight.sinewZones?.length === 1 && A.p.twoFight.sinewZones[0].left === 2,
    '질긴가죽 마법서 +4 발현: 시전 즉시 안쪽 끌어당김 + 잔류 소용돌이 2틱 생성');
  const hpAfterCast = mobs[0].hp;
  A.tick(0.5);
  A.tick(0.5);
  check(mobs[0].hp < hpAfterCast && A.p.twoFight.sinewZones.length === 0,
    '질긴가죽 마법서 +4 잔류 소용돌이 2회 회전 타격 완료 후 소멸');

  A.resetWeapon('vortexBook', 7, 'sinewBook');
  A.p.hp = 600; A.p.mp = 295; // maxmp=300: 11 소모 시 284(빈칸 16 < drinkGap 18 → 병 미음용) + 처치 회복 +3 = 287
  mobs = A.spawnAt([[2.0, 0], [2.2, 0.2], [2.1, -0.2]], 20); // 3마리 즉사 체력
  A.tap('blue'); // 마나 11 소모(295->284) 후 3마리 처치 -> 체력 +3(603), 마나 +3(287)!
  check(mobs.every(m => m.dead) && A.p.hp === 603 && A.p.mp === 287 && A.p.twoFight.sinewZones?.[0]?.left === 3,
    '질긴가죽 마법서 +7 각성: 잔류 3틱 장판 + 3마리 처치 시 체력 +3(603) · 마나 +3(287) 흡수: hp=' + A.p.hp + ' mp=' + A.p.mp);

  G.rollCrit = origRollCrit;
}

// 3. 무쇠 잿가루 옵션 담금질 검증 (세 직업 공통 · 무기/방어구 · 뽑기/유지/교체/잿가루 부족/잠금 허용/무파괴/통계)
for (const cls of ['knight', 'crossbow', 'wizard']) {
  localStorage.data.clear();
  G.newGame(cls, 'male', { seed: 2064, defaultField: true, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  w.bld.smithy = 1;

  // 기본·특별 장비는 옵션이 없으므로 담금질 거부
  const basicWep = p.gear.weapon;
  p.gearAsh = 50;
  check(G.dispatch({ type: 'knightGear', op: 'temperRoll', id: basicWep.id, optIndex: 0 }) === '옵션이 없는 장비입니다',
    cls + ' 기본 무기 담금질 거부');
  const spKey = cls === 'knight' ? 'wide' : cls === 'crossbow' ? 'frostBow' : 'boneStaff';
  const spKind = D.KNIGHT_GEAR.recipes[spKey][1];
  const spWep = K.item(p, spKind, 4, spKey);
  p.gearBag = [spWep];
  check(G.dispatch({ type: 'knightGear', op: 'temperRoll', id: spWep.id, optIndex: 0 }) === '옵션이 없는 장비입니다',
    cls + ' 특별 무기 담금질 거부');

  // 잠긴(locked: true) 착용 갑옷([벼린], 비용 5) & 가방 무기([빛나는], 비용 10) & 허리띠([거친], 비용 2)
  const wornArmor = Object.assign(K.item(p, 'armor', 5), {
    grade: 'forged',
    locked: true,
    options: [{ key: 'hp', value: 20 }, { key: 'move', value: 6 }],
  });
  p.gear.armor = wornArmor;
  G.dispatch({ type: 'knightGear', op: 'lock', id: wornArmor.id }); // 한번 풀어봤다 다시 잠금
  G.dispatch({ type: 'knightGear', op: 'lock', id: wornArmor.id });
  check(wornArmor.locked === true, cls + ' 착용 갑옷 잠금 상태');

  // 잿가루 부족 (4 < 5)
  p.gearAsh = 4;
  check(G.dispatch({ type: 'knightGear', op: 'temperRoll', id: wornArmor.id, optIndex: 0 }) === '잿가루 부족',
    cls + ' 잿가루 부족 거부');
  check(p.gearAsh === 4 && !p.pendingTemper && wornArmor.options[0].key === 'hp', cls + ' 잿가루 부족 시 상태 보존');

  // 대장간 UI [제작] -> [🔥 옵션 담금질] 전환 및 후보 목록·범위 미리보기 확인
  p.gearAsh = 25;
  UI.openShop('forge', 'smithy');
  clickForgeKit('tab', 'craft');
  clickForgeKit('craftMode', 'temper');
  clickForgeKit('temperTarget', wornArmor.id);
  clickForgeKit('temperSlot', '0');
  const previewHtml = node('forge').innerHTML;
  check(previewHtml.includes('뽑힐 수 있는 옵션 목록과 범위') && previewHtml.includes('잠금 유지') && previewHtml.includes('무쇠 잿가루 5개'),
    cls + ' 담금질 미리보기(옵션 후보·범위·잠금 유지·잿가루 비용) 표시');

  // (1) 뽑기 (temperRoll): 잿가루가 뽑을 때 즉시 차감되고 장비 옵션은 선택 전까지 옛 값 유지
  clickForgeKit('temperRoll', wornArmor.id, { opt: '0' });
  check(p.gearAsh === 20 && !!p.pendingTemper && p.pendingTemper.itemId === wornArmor.id && p.pendingTemper.optIndex === 0,
    cls + ' 잠긴 착용 갑옷 옵션 뽑기 성공 및 잿가루 즉시 차감(25→20)');
  check(wornArmor.options[0].key === 'hp' && wornArmor.options[0].value === 20, cls + ' 선택 전까지 옛 옵션 유지');
  const choiceHtml = node('forge').innerHTML;
  check(choiceHtml.includes('새 옵션 쓰기') && choiceHtml.includes('옛 옵션 유지'), cls + ' 새 옵션 쓰기 / 옛 옵션 유지 선택 단추 표시');

  // 선택 대기 중 중복 뽑기 및 강화·판매 차단 확인
  check(G.dispatch({ type: 'knightGear', op: 'temperRoll', id: wornArmor.id, optIndex: 0 }) === '먼저 뽑은 옵션을 선택하세요',
    cls + ' 선택 전 중복 뽑기 차단');
  p.mats.armor = 3;
  const unLockedTest = Object.assign(K.item(p, 'belt', 0), { grade: 'rough', options: [{ key: 'atk', value: 1 }] });
  p.gearBag.push(unLockedTest);

  // (2) 옛 옵션 유지 (temperKeep): 추가 잿가루 소모 없이 옛 옵션 그대로 유지
  clickForgeKit('temperKeep');
  check(!p.pendingTemper && p.gearAsh === 20 && wornArmor.options[0].key === 'hp' && wornArmor.options[0].value === 20 && wornArmor.lv === 5 && wornArmor.locked,
    cls + ' 옛 옵션 유지 성공(추가 비용 0, 강화 +5·잠금 보존)');

  // (3) 다시 뽑기 후 새 옵션 쓰기 (temperApply): 착용 중 최대 체력 옵션이 다른 옵션으로 바뀔 때 스탯 즉시 갱신!
  const hpBefore = p.maxhp;
  const origRng = w.rng;
  w.rng = () => 0; // 첫 후보(def 방어력, hp 아님!) 확정 선택
  clickForgeKit('temperRoll', wornArmor.id, { opt: '0' });
  w.rng = origRng;
  const rolledOpt = { ...p.pendingTemper.newOpt };
  check(rolledOpt.key !== 'hp' && rolledOpt.key !== 'move' && p.gearAsh === 15, cls + ' 새 옵션(타 슬롯 중복 없음) 추첨');
  clickForgeKit('temperApply');
  check(!p.pendingTemper && p.gearAsh === 15 && wornArmor.options[0].key === rolledOpt.key && wornArmor.options[0].value === rolledOpt.value,
    cls + ' 새 옵션 교체 적용 완료');
  check(wornArmor.options[1].key === 'move' && wornArmor.options[1].value === 6 && wornArmor.lv === 5 && wornArmor.locked,
    cls + ' 비선택 2번 칸·강화 단계·잠금 100% 보존(파괴 없음)');
  check(p.maxhp === hpBefore - 20, cls + ' 착용 장비 체력 옵션 변경 즉시 maxhp 재계산 반영');
}

// 3-2. 전 부위 · 전 등급 1,500회 연속 담금질 난수(world.rng) 무결성 검증 (중복 0건 · 동일값 재등장 0건 · 범위 100% 준수)
{
  localStorage.data.clear();
  G.newGame('knight', 'male', { seed: 2065 });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  w.bld.smithy = 1;
  p.gearAsh = 999999;

  const testSpecs = [
    ['greatsword', 'rough'],
    ['spear', 'forged'],
    ['sword', 'radiant'],
    ['shield', 'radiant'], // 허용 옵션 풀 최소(5종) + 3칸
    ['armor', 'radiant'],
    ['belt', 'forged'],
  ];
  for (const [kind, grade] of testSpecs) {
    const it = K.generate(p, w, grade, kind);
    it.lv = 6;
    it.locked = true;
    p.gearBag = [it];
    const rankIdx = D.GEAR_GRADE[grade].rank - 1;
    const slotName = K.slotOf(kind);
    for (let step = 0; step < 250; step++) {
      const optIndex = step % it.options.length;
      const prev = { ...it.options[optIndex] };
      const res = G.dispatch({ type: 'knightGear', op: 'temperRoll', id: it.id, optIndex });
      check(res === 'ok' && !!p.pendingTemper, kind + ':' + grade + ' 연속 뽑기 #' + step);
      const next = p.pendingTemper.newOpt;
      // 1) 직전과 완전히 같은 {key, value} 재등장 금지
      check(!(next.key === prev.key && next.value === prev.value), kind + ':' + grade + ' 직전 동일 옵션·수치 재등장 금지');
      // 2) 다른 칸과 옵션 종류 중복 금지
      for (let i = 0; i < it.options.length; i++) {
        if (i !== optIndex) check(it.options[i].key !== next.key, kind + ':' + grade + ' 슬롯 간 옵션 중복 금지');
      }
      // 3) 부위 허용 풀 및 등급 수치 구간 준수
      const def = D.GEAR_OPTIONS[next.key];
      const [lo, hi] = def[3][rankIdx];
      check(def[2].includes(slotName) && Number.isInteger(next.value) && next.value >= lo && next.value <= hi,
        kind + ':' + grade + ' 범위 준수 ' + next.key + '=' + next.value);
      // 짝수 번은 적용, 홀수 번은 유지
      const finishOp = step % 2 === 0 ? 'temperApply' : 'temperKeep';
      check(G.dispatch({ type: 'knightGear', op: finishOp }) === 'ok', kind + ':' + grade + ' ' + finishOp);
      check(it.lv === 6 && it.locked === true && p.gearBag.includes(it), kind + ':' + grade + ' 장비 무파괴·단계·잠금 유지');
    }
  }
}

// 4. 저장 · 불러오기 · RP1: 백업 코드 · 선택 대기 중(pendingTemper) 복원 · 옛 저장 호환 검증
{
  localStorage.data.clear();
  G.newGame('wizard', 'female', { seed: 2066, defaultField: true, modernWizard: true });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  w.bld.smithy = 1;
  p.gold = 2000;
  p.gearAsh = 40;
  p.inv.east = 16;
  p.inv.south = 16;

  // 특별 무기 2종 제작 & 강화(+7 각성)
  check(G.dispatch({ type: 'knightGear', op: 'craft', key: 'featherWand' }) === 'ok', '깃털 벼락봉 제작');
  const wand = p.gearBag.at(-1);
  wand.lv = 7;
  wand.locked = true;
  check(G.dispatch({ type: 'knightGear', op: 'equip', id: wand.id }) === 'ok', '깃털 벼락봉 장착');

  check(G.dispatch({ type: 'knightGear', op: 'craft', key: 'sinewBook' }) === 'ok', '질긴가죽 마법서 제작');
  const book = p.gearBag.at(-1);
  book.lv = 4;

  // 등급 방어구 담금질 뽑기 직후(새 옵션 쓰기/유지 선택 대기 상태!) 저장 → 불러오기 & RP1 백업 복원!
  const radiantBelt = Object.assign(K.item(p, 'belt', 3), {
    grade: 'radiant',
    locked: true,
    options: [{ key: 'atk', value: 4 }, { key: 'hp', value: 22 }, { key: 'weight', value: 6 }],
  });
  p.gear.belt = radiantBelt;
  check(G.dispatch({ type: 'knightGear', op: 'temperRoll', id: radiantBelt.id, optIndex: 2 }) === 'ok', '백업 전 담금질 뽑기');
  const pendingSnap = JSON.stringify(p.pendingTemper);
  check(p.gearAsh === 30 && pendingSnap.length > 10, '선택 대기 상태 생성');

  check(G.saveGame(), 'v2.06b 저장 성공');
  const backup = G.exportBackup();
  check(backup.code.startsWith('RP1:'), 'RP1 백업 코드 생성');

  check(G.loadGame(), 'v2.06b 불러오기 성공');
  const p2 = G.S.p;
  check(p2.gear.weapon?.special === 'featherWand' && p2.gear.weapon.lv === 7 && K.power(p2, 'featherWand') === 3,
    '불러오기 후 +7 깃털 벼락봉 복원');
  const bagBook = p2.gearBag.find(i => i.special === 'sinewBook');
  check(bagBook && bagBook.lv === 4, '불러오기 후 가방 +4 질긴가죽 마법서 복원');
  check(JSON.stringify(p2.pendingTemper) === pendingSnap && p2.gearAsh === 30, '불러오기 후 pendingTemper 선택 대기 완벽 복원');

  // RP1 백업 코드로 덮어쓰기 복원 후 새 옵션 적용까지 정상 완료 확인
  G.replaceBackup(backup.code);
  const p3 = G.S.p;
  check(JSON.stringify(p3.pendingTemper) === pendingSnap, 'RP1 복원 후 pendingTemper 일치');
  const chosenOpt = { ...p3.pendingTemper.newOpt };
  check(G.dispatch({ type: 'knightGear', op: 'temperApply' }) === 'ok', '복원된 pendingTemper 새 옵션 적용 성공');
  check(!p3.pendingTemper && p3.gear.belt.options[2].key === chosenOpt.key && p3.gear.belt.options[2].value === chosenOpt.value,
    '복원 후 새 옵션 실제 반영 확인');

  // 옛 저장(v2.06a 이하: pendingTemper 필드 없음, gearBag 없는 구판 저장 포함) 호환 확인
  for (const cls of ['knight', 'crossbow', 'wizard']) {
    localStorage.data.clear();
    G.newGame(cls, 'male', { seed: 77, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
    G.saveGame();
    const oldSave = G.readSave();
    delete oldSave.pendingTemper;
    oldSave.gear.weapon.lv = 4;
    oldSave.gear.armor = { kind: 'armor', lv: 3 };
    localStorage.setItem('red-potion-save-v1', JSON.stringify(oldSave));
    check(G.loadGame(), cls + ' v2.06a 옛 저장 불러오기 성공');
    check(G.S.p.pendingTemper === null && G.S.p.gear.weapon.lv === 4 && G.S.p.gear.armor.lv === 3,
      cls + ' 옛 저장 무손실 복원 및 pendingTemper=null 초기화');

    // gearBag 자체가 없던 아주 옛날 저장도 호환 확인
    const ancientSave = G.readSave();
    delete ancientSave.gearBag;
    delete ancientSave.gearSerial;
    delete ancientSave.pendingTemper;
    ancientSave.gear = { weapon: { lv: 2 }, armor: { lv: 1 } };
    localStorage.setItem('red-potion-save-v1', JSON.stringify(ancientSave));
    check(G.loadGame() && G.S.p.gear.weapon.lv === 2 && Array.isArray(G.S.p.gearBag) && G.S.p.pendingTemper === null,
      cls + ' 구판(gearBag 없음) 저장 호환 유지');
  }
}

print('PASS v206b-craft · assertions=' + assertions + ' · dispatches=' + dispatchCount);
