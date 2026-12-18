// jsc tools/v206a-forge.js -- .
// v2.06a 대장간 무기·방어구 강화 통합 JSC 검사
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');

let assertions = 0;
function check(ok, msg) {
  if (!ok) throw Error('FAIL: ' + msg);
  assertions++;
}
function near(a, b, eps, msg) {
  check(Math.abs(a - b) <= eps, msg + ' (실제=' + a + ', 기대=' + b + ')');
}

const G = GAME, D = DATA, K = KnightGear;

// 0. 버전 제목 · 불변 규칙 · 새 강화 표 단조 증가 확인
const indexHtml = readFile(root + '/index.html');
check(indexHtml.includes('<title>붉은 물약 v2.16</title>') && indexHtml.includes('<h1>붉은 물약 v2.16</h1>'), 'index.html 제목 v2.07a');
check(D.MAX_LV === 65, '최대 레벨 30 불변 → 54(v2.35d 새 땅) → 60(v2.41m 마왕성 1단계) → 65(v2.47a 5단계)');
near(D.TWO_BUTTON.gap, 0.25, 1e-9, '두 단추 탭 간격 0.25초 불변');
check(D.GEAR.stone.armor.name === '방어구 강화 주문서', '방어구 강화 주문서 명칭 통일');

// 매 단계(+1~+12) 빈 단계 없이 반드시 상승 + 마디(+4 발현, +7 각성) 도약 검증
for (const [tableName, tbl] of [
  ['weaponTable', D.GEAR.weaponTable],
  ['armorTable', D.GEAR.armorTable],
  ['shieldTable', D.GEAR.shieldTable],
  ['beltTable', D.GEAR.beltTable],
]) {
  check(Array.isArray(tbl) && tbl.length === 13 && tbl[0] === 0, tableName + ' 길이 13 · +0=0');
  for (let lv = 1; lv <= 12; lv++) {
    const diff = tbl[lv] - tbl[lv - 1];
    check(diff >= 1, tableName + ' +' + (lv - 1) + '→+' + lv + ' 최소 +1 상승 위반: diff=' + diff);
  }
  if (tableName !== 'armorTable') check(tbl[4] - tbl[3] >= 2, tableName + ' +4 발현 마디 +2 이상 도약');
  check(tbl[7] - tbl[6] >= 2, tableName + ' +7 각성 마디 +2 이상 도약');
}

// 전 직업 확률표 통일 확인
const expectedRates = [0.75, 0.62, 0.48, 0.38, 0.25, 0.15, 0.10, 0.035, 0.02, 0.012, 0.007, 0.004];
check(D.GEAR.rate.length === 12, '강화 확률표 12단계');
for (let lv = 0; lv < 12; lv++) {
  near(D.GEAR.rate[lv], expectedRates[lv], 1e-9, 'GEAR.rate +' + lv);
  near(D.KNIGHT_GEAR.rateOf(lv), expectedRates[lv], 1e-9, 'KNIGHT_GEAR.rateOf +' + lv);
}

// UI 헤드리스 구동 및 GAME.dispatch · SFX 기록 감시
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

const dispatchLog = [];
const origDispatch = G.dispatch;
G.dispatch = action => {
  const s = JSON.stringify(action);
  check(typeof s === 'string' && s.length > 2, 'GAME.dispatch 직렬화 가능 검증');
  dispatchLog.push(action.type + ':' + (action.op || action.slot || ''));
  return origDispatch(action);
};

const sfxLog = [];
const origHammer = G.SFX.forgeHammer.bind(G.SFX);
const origBreak = G.SFX.gearBreak.bind(G.SFX);
G.SFX.forgeHammer = (awaken, extra) => {
  sfxLog.push(['hammer', awaken, extra || '']);
  return origHammer(awaken, extra);
};
G.SFX.gearBreak = () => {
  sfxLog.push(['break']);
  return origBreak();
};

function clickForgeKit(kit, key = '', extraDataset = {}) {
  const el = {
    dataset: { kit, key, ...extraDataset },
    disabled: false,
    closest(sel) { return sel === '[data-kit]' ? this : null; },
  };
  return UI.forgeClick({ target: el });
}

// 1. 세 주력 직업(기사·석궁수·법사) 전 부위(무기 3종·갑옷·방패·기본/특별/등급 허리띠) 착용+가방 강화 검증
for (const cls of ['knight', 'crossbow', 'wizard']) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  G.newGame(cls, 'male', { seed: 206, defaultField: true, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  p.gold = 5000;
  p.inv.jelly = 30;
  p.inv.fang = 15;
  p.mats.weapon = 0;
  p.mats.armor = 0;
  for (const kind of ['armor', 'belt']) p.gear[kind] ??= K.item(p, kind);

  // 대장간 열기 시 기본 탭이 바로 '강화(enh)'인지 확인
  UI.openShop('forge', 'smithy');
  check(!node('shop').classList.contains('hidden') && node('pane-forge').classList.contains('active'), cls + ' 대장간 열림');
  check(node('forge').innerHTML.includes('forge-enh-layout') && node('forge').innerHTML.includes('forge-anvil'), cls + ' 한 화면 강화 레이아웃 렌더링');
  check(!node('forge').innerHTML.includes('내구') && !node('forge').innerHTML.includes('수리'), cls + ' 내구도·수리 문구 0건');

  // 1-A. 주문서 부족 시 강화 거부 확인
  const spareWep = K.item(p, K.weaponKinds(p)[0], 0);
  p.gearBag = [spareWep];
  check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'weapon', id: spareWep.id }).includes('주문서 부족'), cls + ' 주문서 0장 거부');
  check(spareWep.lv === 0, cls + ' 주문서 부족 시 단계 불변');

  // 1-B. 대장간 골드 주문서 구매(150G) 및 들판 전리품 연성(점액10·송곳니5·80G) 확인
  const gold0 = p.gold;
  clickForgeKit('scroll', 'weapon');
  check(p.mats.weapon === 1 && p.gold === gold0 - 150, cls + ' 무기 주문서 골드 구매');
  clickForgeKit('scrollCraft', 'armor');
  check(p.mats.armor === 1 && p.gold === gold0 - 230 && p.inv.jelly === 20 && p.inv.fang === 10, cls + ' 방어구 주문서 들판 전리품 연성');
  p.mats.weapon = 40;
  p.mats.armor = 40;

  // 1-C. 잠금(🔒) 장비 강화 차단 확인
  spareWep.locked = true;
  const matBeforeLock = p.mats.weapon;
  check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'weapon', id: spareWep.id }).includes('잠긴'), cls + ' 잠금 장비 강화 차단');
  check(p.mats.weapon === matBeforeLock && spareWep.lv === 0, cls + ' 잠금 차단 시 주문서 미소모');
  spareWep.locked = false;

  // 1-D. 고정 난수로 일반 성공 → 두 계단 도약 → +4 발현 → +7 각성 → +12 최대 단계 검증 (UI 소리·배너 포함)
  clickForgeKit('enhTarget', spareWep.id);
  sfxLog.length = 0;

  // +0 → +1 (일반 성공: 성공 roll=0.10 < 0.75, 도약 roll=0.50 >= 0.20)
  let seq = [0.10, 0.50];
  w.rng = () => seq.shift() ?? 0.5;
  clickForgeKit('enhance', spareWep.id);
  check(spareWep.lv === 1 && K.stat(spareWep) === 1, cls + ' 여분 무기 +0→+1 공격 +1');
  check(p.lastEnhance.tier === 'ok' && sfxLog.at(-1)[0] === 'hammer' && sfxLog.at(-1)[1] === false && sfxLog.at(-1)[2] === '', cls + ' 일반 성공 효과음');

  // +1 → +3 (두 계단 도약: 성공 roll=0.10 < 0.62, 도약 roll=0.05 < 0.20)
  seq = [0.10, 0.05];
  clickForgeKit('enhance', spareWep.id);
  check(spareWep.lv === 3 && K.stat(spareWep) === 3 && p.gearLeap === true, cls + ' 여분 무기 +1→+3 두 계단 도약');
  check(p.lastEnhance.tier === 'leap' && sfxLog.at(-1)[0] === 'hammer' && sfxLog.at(-1)[2] === 'leap', cls + ' 두 계단 도약 효과음');
  check(node('forge-msg').textContent.includes('두 계단'), cls + ' 두 계단 배너 표시');

  // +3 → +4 (+4 발현: 성공 roll=0.10 < 0.38, 도약 roll=0.80 >= 0.20)
  seq = [0.10, 0.80];
  clickForgeKit('enhance', spareWep.id);
  check(spareWep.lv === 4 && K.stat(spareWep) === 5, cls + ' 여분 무기 +3→+4 발현 공격 +5');
  check(p.lastEnhance.tier === 'manifest' && sfxLog.at(-1)[0] === 'hammer' && sfxLog.at(-1)[1] === 'manifest', cls + ' +4 발현 전용 효과음');
  check(node('forge-msg').textContent.includes('발현'), cls + ' +4 발현 배너 표시');

  // +4 → +6 (두 계단 도약) → +6 → +7 (+7 각성!)
  seq = [0.10, 0.05];
  clickForgeKit('enhance', spareWep.id);
  check(spareWep.lv === 6 && K.stat(spareWep) === 8, cls + ' 여분 무기 +4→+6 도약');
  seq = [0.05]; // +6 이상은 도약 난수 호출 없음
  clickForgeKit('enhance', spareWep.id);
  check(spareWep.lv === 7 && K.stat(spareWep) === 14, cls + ' 여분 무기 +6→+7 각성 공격 +14');
  check(p.lastEnhance.tier === 'awaken' && sfxLog.at(-1)[0] === 'hammer' && sfxLog.at(-1)[1] === 'awaken', cls + ' +7 각성 전용 효과음');
  check(node('forge-msg').textContent.includes('각성'), cls + ' +7 각성 배너 표시');

  // +7 → +12 최대 단계까지 연속 성공 후 +12에서 '최대 강화' 차단 확인
  w.rng = () => 0.0001;
  while (spareWep.lv < 12) {
    clickForgeKit('enhance', spareWep.id);
  }
  check(spareWep.lv === 12 && K.stat(spareWep) === 32, cls + ' 여분 무기 +12 최대 수치 +32');
  const matsAtMax = p.mats.weapon;
  check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'weapon', id: spareWep.id }) === '최대 강화', cls + ' +12 최대 강화 거절');
  check(p.mats.weapon === matsAtMax, cls + ' 최대 강화 시 주문서 미소모');

  // 1-E. 세 직업의 무기 3종 전부 + 방어구 3칸(갑옷·방패·허리띠: 기본/특별/등급 전부) 강화 및 캐릭터 실스탯 상승 확인
  for (const wKind of K.weaponKinds(p)) {
    const wItem = K.item(p, wKind, 0);
    p.gear.weapon = wItem;
    K.sync(p);
    G.dev.refreshStats(p);
    const atkBefore = p.atk;
    seq = [0.10, 0.90];
    w.rng = () => seq.shift() ?? 0.9;
    check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'weapon', id: wItem.id }) === 'ok', cls + ' 착용 무기 강화 ' + wKind);
    check(wItem.lv === 1 && nearCheck(p.atk, atkBefore + 1), cls + ' 착용 무기 +1 실공격력 +1 반영 ' + wKind);
  }

  // 한손 무기 착용 상태에서 갑옷 · 방패 · 기본 허리띠 · 특별 허리띠 · 등급 허리띠 모두 강화 및 실방어력 상승 확인
  const oneH = K.weaponKinds(p).find(k => K.oneHand(k));
  p.gear.weapon = K.item(p, oneH, 1);
  p.gear.shield = K.item(p, 'shield', 0);
  p.gear.armor = K.item(p, 'armor', 0);
  p.gear.belt = K.item(p, 'belt', 0); // 기본 가죽 띠
  K.sync(p);
  G.dev.refreshStats(p);

  for (const slot of ['armor', 'shield', 'belt']) {
    const defBefore = p.def;
    seq = [0.10, 0.90];
    w.rng = () => seq.shift() ?? 0.9;
    check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot, id: p.gear[slot].id }) === 'ok', cls + ' 착용 ' + slot + ' +0→+1 강화');
    check(p.gear[slot].lv === 1 && nearCheck(p.def, defBefore + 1), cls + ' 착용 ' + slot + ' 실방어력 +1 반영');
  }

  // 특별 허리띠(끓는 띠) 및 등급 허리띠([벼] 허리띠) 강화 확인
  const specialBelt = K.item(p, 'belt', 0, 'boil');
  p.gear.belt = specialBelt;
  G.dev.refreshStats(p);
  const defBeforeSpBelt = p.def;
  seq = [0.10, 0.90];
  w.rng = () => seq.shift() ?? 0.9;
  check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'belt', id: specialBelt.id }) === 'ok', cls + ' 특별 허리띠 강화 성공');
  check(specialBelt.lv === 1 && nearCheck(p.def, defBeforeSpBelt + 1) && K.power(p, 'boil') === 1.5, cls + ' 특별 허리띠 방어+1 및 고유 능력 보존');

  const gradedBelt = Object.assign(K.item(p, 'belt', 0), { grade: 'forged', options: [{ key: 'hp', value: 14 }] });
  p.gear.belt = gradedBelt;
  G.dev.refreshStats(p);
  const defBeforeGrBelt = p.def;
  seq = [0.10, 0.90];
  w.rng = () => seq.shift() ?? 0.9;
  check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'belt', id: gradedBelt.id }) === 'ok', cls + ' 등급 허리띠 강화 성공');
  check(gradedBelt.lv === 1 && nearCheck(p.def, defBeforeGrBelt + 1), cls + ' 등급 허리띠 방어+1 반영');

  // 양손 무기 착용 중 '등에 멘 방패'(기사) 또는 '가방 보관 방패'(석궁·법사) 강화 확인
  const twoH = K.weaponKinds(p).find(k => !K.oneHand(k));
  const twoHItem = K.item(p, twoH, 0);
  p.gearBag = [twoHItem];
  check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'equip', id: twoHItem.id }) === 'ok', cls + ' 양손 무기 전환');
  const shieldTarget = p.gear.shield || p.gearBag.find(i => i.kind === 'shield');
  check(!!shieldTarget, cls + ' 방패 보유 확인');
  const shLvBefore = shieldTarget.lv;
  seq = [0.10, 0.90];
  w.rng = () => seq.shift() ?? 0.9;
  check(G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'shield', id: shieldTarget.id }) === 'ok', cls + ' 양손 무장 중 방패 강화 성공');
  check(shieldTarget.lv === shLvBefore + 1, cls + ' 양손 무장 중 방패 단계 상승');

  // 1-F. 착용 장비 UI 2탭 안전장치(첫 탭 무장 → 둘째 탭 실행) 및 실패 파괴·잿가루·즉석 복구 확인
  clickForgeKit('enhTarget', p.gear.armor.id);
  const armLvBefore = p.gear.armor.lv;
  seq = [0.10, 0.90];
  w.rng = () => seq.shift() ?? 0.9;
  clickForgeKit('enhance', p.gear.armor.id, { wornArm: '1' });
  check(p.gear.armor.lv === armLvBefore, cls + ' 착용 장비 첫 탭은 무장만 하고 즉시 강화 안 됨');
  clickForgeKit('enhance', p.gear.armor.id, { wornArm: '1' });
  check(p.gear.armor.lv === armLvBefore + 1, cls + ' 착용 장비 둘째 탭에서 강화 실행됨');

  // 같은 착용 장비를 연속으로 한 번 더 누르면 무장 유지로 바로 파괴/성공 실행
  const ashBeforeBreak = p.gearAsh;
  const expectedAsh = K.ash(p.gear.armor);
  w.rng = () => 0.999; // 실패 파괴
  sfxLog.length = 0;
  clickForgeKit('enhance', p.gear.armor.id, { wornArm: '1' });
  check(p.gear.armor === null && p.gearAsh === ashBeforeBreak + expectedAsh, cls + ' 착용 갑옷 실패 시 영구 파괴 및 잿가루 정확 지급');
  check(sfxLog.at(-1)?.[0] === 'break', cls + ' 파괴 효과음 호출');

  // 부서진 빈 슬롯에 모루에서 바로 +0 기본 갑옷 구매·장착
  clickForgeKit('buyEquipSlot', 'armor');
  check(!!p.gear.armor && p.gear.armor.lv === 0, cls + ' 빈 슬롯 +0 기본 갑옷 즉석 복구 장착');

  // 1-G. 저장 · 불러오기 · RP1 백업 왕복 보존 검증
  p.gear.armor.lv = 4;
  const snapBefore = JSON.stringify({
    gear: p.gear,
    bag: p.gearBag,
    ash: p.gearAsh,
    mats: p.mats,
  });
  check(G.saveGame() && G.loadGame(), cls + ' 저장 후 불러오기 성공');
  const pLoaded = G.S.world.localActor;
  check(JSON.stringify({
    gear: pLoaded.gear,
    bag: pLoaded.gearBag,
    ash: pLoaded.gearAsh,
    mats: pLoaded.mats,
  }) === snapBefore, cls + ' 저장·불러오기 후 전 부위 강화 단계·가방·잿가루·주문서 100% 일치');

  const backup = G.exportBackup();
  check(backup?.code?.startsWith('RP1:'), cls + ' RP1 백업 코드 생성');
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  G.replaceBackup(backup.code);
  const pBackup = G.S.world.localActor;
  check(pBackup.gear.armor?.lv === 4 && pBackup.gear.belt?.lv === 1, cls + ' RP1 백업 복원 후 강화 단계 유지');
}

function nearCheck(a, b) { return Math.abs(a - b) < 1e-6; }

// 2. 옛 직업(장궁수·소환 법사)도 동일한 확률표·world.rng·GAME.dispatch·두 계단 도약으로 통합 동작하는지 확인
for (const legacyCls of ['dual']) {   // v2.35a 소환 법사는 두 단추 직업 // v2.11a: 장궁수는 콤보 직업이 됨
  localStorage.data.clear();
  G.newGame(legacyCls, 'male', { seed: 206 });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  p.gold = 1000;
  p.mats.weapon = 5;
  p.mats.armor = 5;
  UI.openShop('forge', 'smithy');
  check(node('forge').innerHTML.includes('is-legacy') && node('forge').innerHTML.includes('forge-anvil'), legacyCls + ' 통합 모루 화면 렌더링');

  let seq = [0.10]; // 성공 (+1 단계)
  w.rng = () => seq.shift() ?? 0.5;
  check(G.dispatch({ type: 'forgeLegacy', actorId: p.id, op: 'enhance', slot: 'weapon' }) === 'ok', legacyCls + ' GAME.dispatch 강화 성공');
  check(p.gear.weapon.lv === 1 && G.gearAtk(p) === D.GEAR.weaponBonus(1), legacyCls + ' +1 상승 및 새 무기 강화 표 반영');

  w.rng = () => 0.99;
  check(G.dispatch({ type: 'forgeLegacy', actorId: p.id, op: 'enhance', slot: 'armor' }) === 'boom' && p.gear.armor === null, legacyCls + ' 실패 시 파괴');
  check(G.dispatch({ type: 'forgeLegacy', actorId: p.id, op: 'buyGear', slot: 'armor' }) === 'ok' && p.gear.armor?.lv === 0, legacyCls + ' 기본 갑옷 재구매');
}

// 3. 옛 저장(v2.05e 이하: 4칸+가방 저장 및 gearBag 없는 구판 저장) 불러오기 호환 검증
{
  localStorage.data.clear();
  G.newGame('wizard', 'female', { seed: 77, modernWizard: true });
  G.saveGame();
  const raw = G.readSave();
  // (A) v2.05e 저장 형태 (착용 무기 +6, 갑옷 +4, 등급 허리띠 +3, 가방 여분 +5)
  raw.gear = {
    weapon: { id: 'w-old-1', kind: 'stormWand', lv: 6, special: null, grade: 'radiant', options: [{ key: 'atk', value: 4 }, { key: 'speed', value: 10 }, { key: 'range', value: 12 }], locked: true, star: true, origin: 'east' },
    shield: { id: 's-old-1', kind: 'shield', lv: 4, special: 'ring', grade: null, options: [], locked: false, star: false, origin: '' },
    armor: { id: 'a-old-1', kind: 'armor', lv: 5, special: null, grade: 'forged', options: [{ key: 'def', value: 2 }, { key: 'hp', value: 18 }], locked: false, star: false, origin: 'north' },
    belt: { id: 'b-old-1', kind: 'belt', lv: 3, special: 'roomy', grade: null, options: [], locked: false, star: false, origin: '' },
  };
  raw.gearBag = [
    { id: 'w-old-2', kind: 'waveStaff', lv: 7, special: null, grade: 'forged', options: [{ key: 'atk', value: 3 }, { key: 'multi', value: 1 }], locked: false, star: false, origin: 'west' },
  ];
  localStorage.setItem('red-potion-save-v1', JSON.stringify(raw));
  check(G.loadGame(), 'v2.05e 옛 저장 불러오기 성공');
  const p = G.S.world.localActor;
  check(p.gear.weapon.lv === 6 && p.gear.weapon.locked === true && p.gear.shield.lv === 4 && p.gear.armor.lv === 5 && p.gear.belt.lv === 3 && p.gearBag[0].lv === 7,
    'v2.05e 옛 저장 장비·강화 단계·잠금·가방 100% 보존');

  // (B) gearBag 필드가 없던 아주 옛날 저장(석궁수 무기 +4, 갑옷 +3)
  G.newGame('crossbow', 'male', { seed: 78, modernBow: true });
  G.saveGame();
  const veryOld = G.readSave();
  delete veryOld.gearBag;
  delete veryOld.gearSerial;
  veryOld.gear = { weapon: { lv: 4 }, armor: { lv: 3 } };
  localStorage.setItem('red-potion-save-v1', JSON.stringify(veryOld));
  check(G.loadGame(), '구판 gearBag 없는 저장 불러오기 성공');
  const pOld = G.S.world.localActor;
  check(pOld.gear.weapon.lv === 4 && pOld.gear.armor.lv === 3 && Array.isArray(pOld.gearBag) && pOld.gearBag.length >= 2,
    '구판 저장 무기+4·갑옷+3 이행 및 기본 보조 장비 채움 확인');
}

// 4. 고정 시드 난수(world.rng)로 +0~+11 전 단계 실제 성공률 및 +0~+5 두 계단 도약 확률(20%) 통계 검증
{
  localStorage.data.clear();
  G.newGame('knight', 'male', { seed: 20601 });
  const w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  w.rng = rng(20261210);

  for (let lv = 0; lv < 12; lv++) {
    const trials = lv <= 6 ? 4000 : 25000;
    const expectedP = D.GEAR.rate[lv];
    let wins = 0, leaps = 0;
    for (let t = 0; t < trials; t++) {
      const dummy = K.item(p, 'sword', lv);
      p.gearBag = [dummy];
      p.mats.weapon = 1;
      const r = G.dispatch({ type: 'knightGear', actorId: p.id, op: 'enhance', slot: 'weapon', id: dummy.id });
      if (r === 'ok') {
        wins++;
        if (dummy.lv === lv + 2) leaps++;
        check(dummy.lv === lv + 1 || (lv <= 5 && dummy.lv === lv + 2 && lv + 2 <= 12), '단계 상승 폭 검증 lv=' + lv);
      } else {
        check(r === 'boom' && p.gearBag.length === 0, '실패 시 파괴 검증 lv=' + lv);
      }
    }
    const actualP = wins / trials;
    const sd = Math.sqrt(expectedP * (1 - expectedP) / trials);
    check(Math.abs(actualP - expectedP) <= Math.max(0.003, 3.8 * sd),
      `확률표 통계 일치 +${lv}→+${lv + 1}: 실제=${(actualP * 100).toFixed(2)}% 기대=${(expectedP * 100).toFixed(2)}%`);
    if (lv <= 5) {
      const leapRate = leaps / wins;
      const leapSd = Math.sqrt(0.2 * 0.8 / wins);
      check(Math.abs(leapRate - 0.20) <= 4 * leapSd,
        `두 계단 도약 확률 일치 +${lv}: 실제=${(leapRate * 100).toFixed(2)}% 기대=20.00%`);
    } else {
      check(leaps === 0, `+${lv} 구간 두 계단 도약 0건 확인`);
    }
  }
}

print('PASS v2.06a 대장간 강화 JSC 검사 통과 · 단언 ' + assertions + '개 · dispatch ' + dispatchLog.length + '회');
