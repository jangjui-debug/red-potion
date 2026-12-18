// jsc tools/v205-sheets.js -- .
// v2.05e 통합 검사: 세 직업(기사·석궁수·마법사) 장비 장착 ↔ 대장간 왕복 · 상점 정리 동선 → 능력치 배분 → 스킬 연마 → 탭 상태(스크롤·선택·마지막 탭)·점 표시·빈 문구 → 저장·불러오기·RP1 백업 + 프롤로그 창 진입·고향 첫 안내 + 옛 저장(v2.04a 이하) 무손실 이행
const root = arguments[0] || '.';
globalThis.keepCritEnabled = true;
load(root + '/tools/headless-engine.js');

let assertions = 0;
function check(ok, msg) {
  assertions++;
  if (!ok) throw Error('FAIL: ' + msg);
}
function near(a, b, eps = 1e-4, msg = '') {
  check(Math.abs(a - b) <= eps, `${msg} (실제=${a}, 기대=${b})`);
}

const G = GAME, D = DATA;

// 0. 버전 제목 및 5단계 수치·공식 불변 규칙 확인
const indexHtml = readFile(root + '/index.html');
check(indexHtml.includes('<title>붉은 물약 v2.16</title>') && indexHtml.includes('<h1>붉은 물약 v2.16</h1>'), 'index.html 제목 v2.07a');
check(indexHtml.includes('id="home-bar-hint"') && indexHtml.includes('id="forge-back-equip"') && indexHtml.includes('id="shop-to-equip"'), 'v2.05e 신규 마크업 존재');
check(D.MAX_LV === 65, '최대 레벨 30 유지 → 54(v2.35d 새 땅) → 60(v2.41m 마왕성 1단계) → 65(v2.47a 5단계)');
near(D.TWO_BUTTON.gap, 0.25, 1e-9, '두 단추 탭 간격 0.25초 유지');

// DOM classList · 이벤트 리스너 심 보강 (JSC 환경에서 UI.init 전체 구동)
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
node('shop').classList.add('hidden');
node('world-map').classList.add('hidden');
node('stages').classList.add('hidden');
node('town').classList.add('hidden');
node('treasury-ledger').classList.add('hidden');

load(root + '/js/ui.js');
UI.init();

// 직렬화 가능한 GAME.dispatch 경유 감시
const dispatchLog = [];
const origDispatch = G.dispatch;
G.dispatch = action => {
  const json = JSON.stringify(action);
  check(typeof json === 'string' && json.length > 2, 'GAME.dispatch 순수 JSON 직렬화');
  dispatchLog.push(action.type + ':' + (action.op || action.key || ''));
  return origDispatch(action);
};

function clickKit(kit, key = '') {
  const el = { dataset: { kit, key }, disabled: false, closest(sel) { return sel.includes('data-kit') ? this : null; } };
  node('kit-items').onclick({ target: el });
}
function clickStat(statAct, statKey = '') {
  const el = {
    dataset: { statAct, statKey },
    disabled: false,
    closest(sel) { return sel.includes('data-stat-act') ? this : null; },
  };
  node('stat-items').onclick({ target: el });
}
function clickStatFormula(fkey) {
  const el = {
    dataset: { statFormula: fkey },
    disabled: false,
    closest(sel) { return sel.includes('data-stat-formula') ? this : null; },
  };
  node('stat-items').onclick({ target: el });
}
function clickTwo(kind, val) {
  const el = {
    dataset: kind === 'weapon' ? { twoWeapon: val } : kind === 'cell' ? { twoCell: val } : { twoAct: val },
    disabled: false,
    closest(sel) {
      if (kind === 'weapon' && sel.includes('data-two-weapon')) return this;
      if (kind === 'cell' && sel.includes('data-two-cell')) return this;
      if (kind === 'act' && sel.includes('data-two-act')) return this;
      return null;
    },
  };
  node('two-skill-pane').onclick({ target: el });
}
function clickHeroTab(tab) {
  const el = { dataset: { heroTab: tab }, closest(sel) { return sel.includes('data-hero-tab') ? this : null; } };
  node('hero-sheet-tabs').onclick({ target: el });
}
function clickHomeTab(tab) {
  const el = { dataset: { homeTab: tab }, closest(sel) { return sel.includes('data-home-tab') ? this : null; } };
  node('home-bar').onclick({ target: el });
}
function clickForgeKit(kit, key = '') {
  const el = { dataset: { kit, key }, disabled: false, closest(sel) { return sel === '[data-kit]' ? this : null; } };
  node('shop').fire('click', { target: el });
}
function assertNoForbiddenWords(html, label) {
  for (const bad of ['내구도', '내구 ', '수리']) {
    check(!String(html || '').includes(bad), label + ' 금지 문구 노출: ' + bad);
  }
}

function encodeLegacyBackup(payloadObj) {
  const bytes = encodeURIComponent(JSON.stringify(payloadObj)).replace(/%([0-9A-F]{2})/g,
    (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  const payload = btoa(bytes);
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) hash = Math.imul(hash ^ payload.charCodeAt(i), 16777619);
  const sum = (hash >>> 0).toString(16).padStart(8, '0');
  return 'RP1:' + payload + ':' + sum;
}

// =========================================================================
// 1. 세 직업(기사·석궁수·마법사) 통합 흐름:
//    빈 상태 문구 → 점 표시 일관성 → 장비 장착·대장간 왕복·상점 정리 → 능력치 배분 → 스킬 연마 → 탭 상태 유지·마지막 탭 → 저장·불러오기·백업
// =========================================================================
const offClassKind = { knight: 'stormWand', crossbow: 'greatsword', wizard: 'heavybow' };
const manualAllocByClass = {
  knight: { str: 3, dex: 1, vit: 2, spi: 0 },
  crossbow: { str: 1, dex: 3, vit: 1, spi: 1 },
  wizard: { str: 0, dex: 1, vit: 2, spi: 3 },
};

for (const cls of ['knight', 'crossbow', 'wizard']) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  G.newGame(cls, 'male', { race: 'human', twoPrologue: true, skipPrologue: true, defaultField: true, seed: 2055 });
  let w = G.S.world, p = w.localActor;
  [p.x, p.y] = D.FIELD1.spawn;
  for (const k in D.NESTS) G.nestSt(k).peace = 3600;
  w.bld.shop = 1;
  w.bld.smithy = 1;
  for (const kind of ['armor', 'belt']) p.gear[kind] ??= KnightGear.item(p, kind);

  // 1-A. 빈 상태 문구 & 초기 점(0개) 확인
  p.gearBag = [];
  p.inv.red = 0; p.inv.orange = 0; p.inv.blue = 0; p.inv.green = 0; p.inv.brave = 0;
  p.mats.weapon = 0; p.mats.armor = 0;
  p.inv.jelly = 0; p.inv.fang = 0;
  p.inv.east = 0; p.inv.west = 0; p.inv.north = 0; p.inv.south = 0;
  check(G.dispatch({ type: 'statAuto', actorId: p.id, value: false }), cls + ' 자동 배분 끔');
  UI.update();

  check(!node('home-equip').classList.contains('has-dot') &&
        !node('home-stat').classList.contains('has-dot') &&
        !node('home-skill').classList.contains('has-dot') &&
        !hudWhoNode.classList.contains('has-dot'), cls + ' 초기 빈 상태 점 모두 꺼짐');

  UI.openHeroSheet('equip');
  check(node('kit-items').innerHTML.includes('가방이 비어 있습니다') && node('kit-items').innerHTML.includes('강화하러 가기'), cls + ' 빈 가방 문구 & 성안 대장간 바로가기 노출');
  assertNoForbiddenWords(node('kit-items').innerHTML, cls + ' 빈 장비 탭');

  clickKit('bagTab', 'items');
  check(node('kit-items').innerHTML.includes('소지한 물약이 없습니다') && node('kit-items').innerHTML.includes('소지한 주문서·재료가 없습니다'), cls + ' 빈 물약·재료 안내 문구');
  check(node('kit-items').innerHTML.includes('한 번에 정리') && node('kit-items').innerHTML.includes('물약 상점 열기'), cls + ' 물약·재료 상점 동선 단추 노출');
  clickKit('bagTab', 'gear');

  clickHeroTab('stat');
  check(node('stat-items').innerHTML.includes('남은 포인트 0점') && node('stat-items').innerHTML.includes('자유 포인트 +2점'), cls + ' 능력치 0점 빈 상태 문구');
  assertNoForbiddenWords(node('stat-items').innerHTML, cls + ' 빈 능력치 탭');

  clickHeroTab('skill');
  check(node('two-skill-pane').innerHTML.includes('남은 SP 0점') && node('two-skill-pane').innerHTML.includes('Lv3부터 2레벨마다 SP +1점'), cls + ' 스킬 0 SP 빈 상태 문구');
  assertNoForbiddenWords(node('two-skill-pane').innerHTML, cls + ' 빈 스킬 탭');

  // 타 직업 착용 불가 장비(×)만 가방에 있을 때 장비 알림 점이 잘못 켜지지 않는지 검증
  p.gearBag = [{ id: 'off-' + cls, kind: offClassKind[cls], lv: 3, grade: 'radiant', options: [{ key: 'atk', value: 5 }], locked: false, star: false, origin: 'west' }];
  UI.update();
  check(!node('home-equip').classList.contains('has-dot') && !node('hero-tab-equip').classList.contains('has-dot'),
    cls + ' 타 직업 착용 불가(×) 장비는 새 장비 점(has-dot) 미점등');

  // 1-B. Lv.12 성장 (자유 능력치 22점, SP 5점) + 상향 장비·여분 무기·거친 잡장비·전리품 지급
  let needXp = 0;
  for (let i = 0; i < 11; i++) needXp += D.XP_NEXT[i];
  G.dev.gainXp(needXp);
  check(p.lv === 12 && p.statPts === 22 && p.skillPts === 5, cls + ' Lv.12 포인트(stat 22, SP 5) 적립');

  p.gold = 1800;
  p.mats.weapon = 6;
  p.mats.armor = 4;
  p.inv.jelly = 24;
  p.inv.fang = 12;
  for (const k in p.up) p.up[k] = 3; // 전리품 전량 매각 조건

  const wKinds = KnightGear.weaponKinds(p);
  const upArmor = KnightGear.item(p, 'armor', 3);
  upArmor.grade = 'radiant';
  upArmor.origin = 'north';
  upArmor.options = [{ key: 'def', value: 3 }, { key: 'hp', value: 26 }, { key: 'reduce', value: 2 }];

  const spareWep = KnightGear.item(p, wKinds[1], 0);
  spareWep.grade = 'forged';
  spareWep.origin = 'west';
  spareWep.options = [{ key: 'atk', value: 4 }, { key: 'range', value: 12 }];

  const junkArmor = KnightGear.item(p, 'armor', 0);
  junkArmor.grade = 'rough';
  junkArmor.options = [{ key: 'def', value: 1 }];

  p.autoAsh = 1; // 거친만 자동 분해
  p.gearBag = [upArmor, spareWep, junkArmor, p.gearBag[0]];
  UI.update();

  // 세 알림 점(#home-bar + #hero-sheet-tabs + #hud .who) 일관 점등 확인
  check(node('home-equip').classList.contains('has-dot') && node('hero-tab-equip').classList.contains('has-dot'), cls + ' 새 상향 장비 점 점등');
  check(node('home-stat').classList.contains('has-dot') && node('hero-tab-stat').classList.contains('has-dot'), cls + ' 능력치 미배분 점 점등');
  check(node('home-skill').classList.contains('has-dot') && node('hero-tab-skill').classList.contains('has-dot'), cls + ' 스킬 SP 점 점등');
  check(hudWhoNode.classList.contains('has-dot'), cls + ' HUD 이름표 통합 점 점등');

  // 1-C. 장비 탭 장착 → 대장간 바로가기 왕복 강화 → 물약·재료 '한 번에 정리' & 상점 왕복
  clickHomeTab('equip');
  check(node('hero-sheet').open && !node('kit-panel').hidden, cls + ' #home-equip 열기');

  // 상향 갑옷 비교 후 장착
  clickKit('pick', upArmor.id);
  const pvArmor = UI.previewEquip(p, upArmor.id);
  check(pvArmor.ok && pvArmor.after.def > pvArmor.before.def, cls + ' 상향 갑옷 미리보기');
  clickKit('equip', upArmor.id);
  check(p.gear.armor.id === upArmor.id && Math.ceil(p.maxhp) === pvArmor.after.hpCeil, cls + ' 상향 갑옷 장착 일치');

  // 여분 무기 선택 → [⚒ 강화하러 가기 ▸] → 대장간(#pane-forge) 강화 탭 직행 → 강화 → [⚔ 장비창으로 돌아오기] → 선택 유지 & 장착!
  clickKit('pick', spareWep.id);
  clickKit('openForge', '');
  check(!node('hero-sheet').open && !node('shop').classList.contains('hidden') && node('pane-forge').classList.contains('active'),
    cls + ' 장비 탭 → 대장간(#pane-forge) 바로가기 열림');
  check(node('forge').innerHTML.includes('◆ ') && node('forge').innerHTML.includes(KnightGear.name(spareWep)),
    cls + ' 선택한 여분 무기가 대장간 강화 대상으로 자동 지정');

  const origRng = w.rng;
  w.rng = () => 0.05; // 확정 성공(+2 도약)
  clickForgeKit('enhance', spareWep.id);
  w.rng = origRng;
  check(spareWep.lv >= 1, cls + ' 대장간 여분 무기 강화 성공 lv=' + spareWep.lv);

  node('forge-back-equip').onclick();
  check(node('shop').classList.contains('hidden') && node('hero-sheet').open && !node('kit-panel').hidden,
    cls + ' 대장간 [⚔ 장비창으로 돌아오기] → 장비 탭 복귀');
  check(node('kit-items').innerHTML.includes('비교:') && node('kit-items').innerHTML.includes(KnightGear.name(spareWep)),
    cls + ' 대장간에서 돌아온 뒤 방금 강화한 무기가 그대로 선택 유지됨');

  // 강화한 무기 장착 + 이전 기본 무기 분해 → 더 이상 ▲/신 장비가 없으므로 장비 점 즉시 소등!
  const oldWepId = p.gear.weapon.id;
  clickKit('equip', spareWep.id);
  check(p.gear.weapon.id === spareWep.id, cls + ' 대장간 강화 무기 장착 완료');
  const oldWepInBag = p.gearBag.find(i => i.id === oldWepId);
  if (oldWepInBag && !oldWepInBag.locked && !oldWepInBag.star) {
    clickKit('pick', oldWepId);
    clickKit('salvage', oldWepId);
  }
  check(!node('home-equip').classList.contains('has-dot') && !node('hero-tab-equip').classList.contains('has-dot'),
    cls + ' 상향 장비 모두 정리 후 장비 점 즉시 해제');

  // [🧪 물약·재료] 탭에서 [🧹 한 번에 정리] 실행 (전리품 매각 + 거친 잡장비 자동 분해 잿가루 + 직업 비율 빨강/파랑 보충)
  const ashBeforeTidy = p.gearAsh;
  clickKit('bagTab', 'items');
  clickKit('tidyNow', '');
  const blueGoal = Math.round(G.tidyTarget() * HordeTrial.blueShare(p)); // v2.10i 콤보면 0(빨간 물약만)
  const redGoal = G.tidyTarget() - blueGoal;
  check(p.inv.jelly === 0 && p.inv.fang === 0, cls + ' 물약·재료 한 번에 정리로 전리품 판매');
  check(!p.gearBag.includes(junkArmor) && p.gearAsh > ashBeforeTidy, cls + ' 한 번에 정리로 자동분해 대상 거친 갑옷 잿가루 전환');
  check(p.inv.red === redGoal && p.inv.blue === blueGoal, cls + ' 한 번에 정리 직업 비율 물약 채움 ' + [p.inv.red, p.inv.blue]);

  // [🏪 물약 상점 열기 ▸] ↔ [#shop-to-equip] 왕복 확인
  clickKit('openShop', '');
  check(!node('hero-sheet').open && !node('shop').classList.contains('hidden') && node('pane-shop').classList.contains('active'),
    cls + ' 물약·재료 → 물약 상점 바로가기');
  check(node('shop-to-equip-label').textContent.includes('돌아오기'), cls + ' 상점 내 장비창으로 돌아오기 문구 전환');
  node('shop-to-equip').onclick();
  check(node('shop').classList.contains('hidden') && node('hero-sheet').open && !node('kit-panel').hidden,
    cls + ' 상점 → 장비창으로 돌아오기 완료');
  // 서브탭(equipBagTab === 'items') 유지 확인 후 'gear'로 전환
  check(node('kit-items').innerHTML.includes('bag-items-pane'), cls + ' 상점 왕복 후 물약·재료 서브탭 선택 유지');
  clickKit('bagTab', 'gear');

  // 1-D. 능력치 탭: 수동 미리보기+확정(6점) → 추천 배분(16점) → 점 해제 확인
  clickHeroTab('stat');
  check(!node('stat-panel').hidden && node('kit-panel').hidden, cls + ' 능력치 탭 전환');
  const addPlan = manualAllocByClass[cls];
  for (const [k, cnt] of Object.entries(addPlan)) {
    for (let n = 0; n < cnt; n++) clickStat('add', k);
  }
  check(p.statPts === 22 && node('stat-items').innerHTML.includes('22 → 16점'), cls + ' 능력치 +6점 미리보기');
  clickStat('commit');
  check(p.statPts === 16, cls + ' 능력치 6점 확정 후 16점 남음');
  clickStat('recommend');
  check(p.statPts === 0 && !node('home-stat').classList.contains('has-dot') && !node('hero-tab-stat').classList.contains('has-dot'),
    cls + ' 추천 배분 완료 후 능력치 점 즉시 소등');

  // 1-E. 스킬 탭: 무기 3종 비교 → SP 5점 연마(b1 Lv.3, r2 Lv.3, b3 Lv.2) → 점 해제 확인
  clickHeroTab('skill');
  check(!node('skill-book').hidden && node('stat-panel').hidden, cls + ' 스킬 탭 전환');
  const altWeapon = wKinds.find(k => k !== p.gear.weapon.kind);
  clickTwo('weapon', altWeapon);
  check(node('two-skill-pane').innerHTML.includes('비교'), cls + ' 스킬 탭 다른 무기 탭 공격 비교 표시');

  for (const [cellKey, times] of [['b1', 2], ['r2', 2], ['b3', 1]]) {
    clickTwo('cell', cellKey);
    for (let n = 0; n < times; n++) clickTwo('act', 'skillUp');
  }
  check(p.skillPts === 0 && p.skillRanks.b1 === 3 && p.skillRanks.r2 === 3 && p.skillRanks.b3 === 2,
    cls + ' SP 5점 연마 반영 완료');
  check(!node('home-skill').classList.contains('has-dot') && !node('hero-tab-skill').classList.contains('has-dot') && !hudWhoNode.classList.contains('has-dot'),
    cls + ' 모든 포인트 소진 시 홈바·하단탭·HUD 점 전부 소등');

  // 1-F. 세 탭 스크롤 위치·선택 유지 & 닫았다 열면 마지막 탭 복원 검증
  clickHeroTab('equip');
  clickKit('pick', p.gear.weapon.id);
  clickKit('bagTab', 'items');
  node('kit-scroller').scrollTop = 136;

  clickHeroTab('stat');
  clickStatFormula('weight');
  node('stat-items').scrollTop = 94;

  clickHeroTab('skill');
  clickTwo('cell', 'r3');
  clickTwo('act', 'toggleClassic');
  node('skill-scroller').scrollTop = 188;

  // 탭 순환: skill -> equip -> stat -> skill 모두 스크롤과 선택 유지 확인
  clickHeroTab('equip');
  check(node('kit-scroller').scrollTop === 136 && node('kit-items').innerHTML.includes('bag-items-pane'), cls + ' 장비 탭 스크롤·서브탭 유지');
  clickKit('bagTab', 'gear');
  check(node('kit-items').innerHTML.includes('착용 중:'), cls + ' 장비 탭 선택 장비 유지');

  clickHeroTab('stat');
  check(node('stat-items').scrollTop === 94 && node('stat-items').innerHTML.includes('소지 한도 ='), cls + ' 능력치 탭 스크롤·공식 선택 유지');

  clickHeroTab('skill');
  check(node('skill-scroller').scrollTop === 188 && !node('classic-skill-pane').hidden &&
        node('two-skill-pane').innerHTML.includes('data-two-cell="r3" aria-pressed="true"'),
    cls + ' 스킬 탭 스크롤·선택 칸(r3)·고전 펼침 유지');

  // 닫았다가 HUD 이름표(탭 인자 없음)로 다시 열면 마지막 탭('skill')과 스크롤(188) 그대로 복원!
  node('kit-close').onclick();
  check(!node('hero-sheet').open, cls + ' 통합 창 닫힘');
  node('hud').fire('click', { target: hudWhoNode });
  check(node('hero-sheet').open && !node('skill-book').hidden && node('kit-panel').hidden && node('stat-panel').hidden,
    cls + ' 닫았다 열면 마지막 탭(스킬) 그대로 복원');
  check(node('skill-scroller').scrollTop === 188, cls + ' 닫았다 다시 열어도 스킬 탭 스크롤 유지');

  // 능력치 탭에서 닫았다 다시 열면 능력치 탭 복원 확인
  clickHeroTab('stat');
  UI.closeHeroSheet();
  UI.openHeroSheet();
  check(node('hero-sheet').open && !node('stat-panel').hidden && node('stat-items').scrollTop === 94,
    cls + ' 닫았다 열면 마지막 탭(능력치) 및 스크롤 복원');
  UI.closeHeroSheet();

  // 1-G. 저장·불러오기(saveGame/loadGame) 및 RP1 백업 코드 왕복 무결성 검증
  const snap = {
    lv: p.lv,
    gold: p.gold,
    gearAsh: p.gearAsh,
    wepKind: p.gear.weapon.kind,
    wepLv: p.gear.weapon.lv,
    armorLv: p.gear.armor.lv,
    armorGrade: p.gear.armor.grade,
    statAlloc: { ...p.statAlloc },
    statPts: p.statPts,
    statAuto: p.statAuto,
    skillRanks: { ...p.skillRanks },
    skillPts: p.skillPts,
    maxhp: p.maxhp,
    maxmp: p.maxmp,
    powderMax: p.powderMax,
    atk: p.atk,
    def: p.def,
    critRate: G.critRateOf(p),
    red: p.inv.red,
    blue: p.inv.blue,
  };

  check(G.saveGame() && G.loadGame(), cls + ' saveGame → loadGame 성공');
  p = G.S.world.localActor;
  check(p.lv === snap.lv && p.gold === snap.gold && p.gearAsh === snap.gearAsh, cls + ' 저장 후 기본 재화 일치');
  check(p.gear.weapon.kind === snap.wepKind && p.gear.weapon.lv === snap.wepLv &&
        p.gear.armor.lv === snap.armorLv && p.gear.armor.grade === snap.armorGrade, cls + ' 저장 후 착용 장비 일치');
  check(JSON.stringify(p.statAlloc) === JSON.stringify(snap.statAlloc) && p.statPts === 0 && p.statAuto === false, cls + ' 저장 후 능력치 배분 일치');
  check(JSON.stringify(p.skillRanks) === JSON.stringify(snap.skillRanks) && p.skillPts === 0, cls + ' 저장 후 스킬 연마 단계 일치');
  near(p.maxhp, snap.maxhp, 1e-4, cls + ' 저장 후 체력');
  near(p.atk, snap.atk, 1e-4, cls + ' 저장 후 공격');
  near(p.def, snap.def, 1e-4, cls + ' 저장 후 방어');
  near(G.critRateOf(p), snap.critRate, 1e-4, cls + ' 저장 후 치명타');
  check(p.inv.red === snap.red && p.inv.blue === snap.blue, cls + ' 저장 후 물약 재고 일치');
  check(p.gear.weapon.dur === undefined && p.gear.armor.dur === undefined, cls + ' 내구도 필드 미생성 확인');

  const backup = G.exportBackup();
  check(backup.code.startsWith('RP1:'), cls + ' RP1 백업 코드 생성');
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  G.replaceBackup(backup.code);
  p = G.S.world.localActor;
  check(JSON.stringify(p.statAlloc) === JSON.stringify(snap.statAlloc) &&
        JSON.stringify(p.skillRanks) === JSON.stringify(snap.skillRanks) &&
        p.gear.weapon.lv === snap.wepLv && p.gear.armor.lv === snap.armorLv,
    cls + ' RP1 백업 복원 후 장비·능력치·스킬 100% 일치');
}

// =========================================================================
// 2. 프롤로그(두 단추 튜토리얼) 창 열기 정상 작동 & 고향 마을 첫 도착 #home-bar 1회 안내 확인
// =========================================================================
{
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  engineStart('knight', 'male', { race: 'human', selection: true, skipPrologue: false, seed: 205 });
  let w = G.S.world, p = w.localActor;
  check(!!w.horde?.escape?.two && w.horde.escape.scene === 1, '두 단추 프롤로그 장면 1 진입');

  // 프롤로그 탈출 중에도 HUD 이름표로 세 탭 모두 막힘없이 열리고 닫히는지 확인
  node('hud').fire('click', { target: hudWhoNode });
  check(node('hero-sheet').open && !node('kit-panel').hidden, '프롤로그 안에서 주인공 창 장비 탭 열림');
  check(node('kit-items').innerHTML.includes('프롤로그 탈출 중에는 열람만 가능합니다'), '프롤로그 열람 전용 안내 문구 표시');
  // 프롤로그 중 장비 조작 클릭 시 "false"가 찍히지 않고 한국어 안내가 나오는지 확인
  clickKit('autoAsh', '');
  check(!node('kit-msg').textContent.includes('false') && node('kit-msg').textContent.includes('프롤로그'), '프롤로그 조작 차단 시 한국어 안내(false 미출력)');
  clickHeroTab('stat');
  check(!node('stat-panel').hidden && node('stat-items').innerHTML.includes('프롤로그 탈출 중'), '프롤로그 능력치 탭 열람');
  clickHeroTab('skill');
  check(!node('skill-book').hidden && node('two-skill-pane').innerHTML.includes('프롤로그 탈출 중'), '프롤로그 스킬 탭 열람');
  UI.closeHeroSheet();
  check(!node('hero-sheet').open, '프롤로그 주인공 창 닫힘');

  // 고향 마을(샘골 마을) 첫 도착 시 #home-bar 안내가 한 줄로 한 번만 뜨고 탭/시간 경과 후 영구 종료되는지 확인
  window.location = { search: '?dev=1' };
  check(G.dispatch({ type: 'twoPrologueTown' }), '고향 마을 첫 도착 장면 이동');
  w = G.S.world; p = w.localActor;
  check(G.mapRegion === 'home:spring_hollow' && !p.homeBarHintSeen, '고향 샘골 마을 첫 진입 전 hint 미표시 상태');
  UI.update();
  check(p.homeBarHintSeen === true && !node('home-bar-hint').hidden, '고향 첫 도착 시 #home-bar 한 줄 안내 표시');
  check(node('home-bar-hint').textContent.includes('아래 바에서 장비 · 능력치 · 스킬 · 지도') &&
        !node('home-bar-hint').textContent.includes('\n'), '한 줄 안내 문구 확인');

  // #home-bar 단추를 누르는 즉시 안내가 사라져 답답하지 않게 동작하는지 확인
  clickHomeTab('equip');
  UI.update();
  check(node('home-bar-hint').hidden === true, '#home-bar 탭 즉시 안내 숨김');
  UI.closeHeroSheet();
  UI.update();
  check(node('home-bar-hint').hidden === true, '창을 닫아도 안내가 다시 뜨지 않음(1회 한정)');

  // 저장·불러오기 후에도 다시 뜨지 않는지 확인
  check(G.saveGame() && G.loadGame(), '고향 안내 확인 후 저장·불러오기');
  UI.update();
  check(G.S.world.localActor.homeBarHintSeen === true && node('home-bar-hint').hidden === true, '불러오기 후에도 #home-bar 안내 재노출 없음');
}

// =========================================================================
// 3. 옛 저장(v2.04a 이하 · v12/v14 구형 JSON 및 RP1 백업) 무손실 이행 검증
// =========================================================================
const legacyCases = [
  // v12 옛 기사(gearBag 배열조차 없던 시절 + statSchema/skillSchema 없음)
  {
    tag: 'v12 옛 기사 Lv16',
    save: {
      v: 12, cls: 'knight', gender: 'male', race: 'human', lv: 16, xp: 120, gold: 950,
      region: 1, stage: 2, pos: [...D.FIELD1.spawn],
      inv: { red: 35, orange: 5, blue: 0, green: 2, brave: 1, jelly: 8, fang: 4 },
      up: { conc: 2, combo: 1, bag: 2 },
      gear: { weapon: { lv: 4 }, armor: { lv: 3 } },
      mats: { weapon: 3, armor: 2 },
    },
  },
  // v2.04a(v15, statSchema·skillSchema 없음) 석궁수 Lv15
  {
    tag: 'v2.04a 석궁수 Lv15',
    save: {
      v: 15, cls: 'crossbow', modernBow: true, wideStart: true, gender: 'female', race: 'human', lv: 15, xp: 400, gold: 1240,
      region: 1, regionId: 'basin', stage: 2, townLayoutV: 5, mapV: 3, pos: [...D.FIELD1.spawn],
      twoOptions: { enabled: true, fixed: false, auto: false },
      inv: { red: 30, orange: 4, blue: 20, green: 0, brave: 0, jelly: 3, fang: 2 },
      up: { conc: 1, combo: 1, bag: 1 },
      gear: {
        weapon: { id: 'bow-w1', kind: 'heavybow', lv: 3, grade: 'forged', options: [{ key: 'atk', value: 3 }] },
        shield: null,
        armor: { id: 'bow-a1', kind: 'armor', lv: 2, grade: 'rough', options: [{ key: 'def', value: 1 }] },
        belt: { id: 'bow-b1', kind: 'belt', lv: 0, special: 'boil', grade: null, options: [] },
      },
      gearBag: [{ id: 'bow-sp1', kind: 'handbow', lv: 1, grade: 'forged', options: [{ key: 'speed', value: 6 }] }],
      gearSerial: 9, gearAsh: 28, autoAsh: 1,
      mats: { weapon: 2, armor: 4 },
    },
  },
  // v2.04a(v14, statSchema·skillSchema 없음) 마법사 Lv21 — RP1 백업 코드 경로로 이행
  {
    tag: 'v2.04a 마법사 Lv21 (RP1 백업)',
    viaBackup: true,
    save: {
      v: 14, cls: 'wizard', modernWizard: true, wideStart: true, gender: 'female', race: 'human', lv: 21, xp: 250, gold: 2100,
      region: 1, regionId: 'basin', stage: 2, townLayoutV: 5, mapV: 3, pos: [...D.FIELD1.spawn],
      twoOptions: { enabled: true, fixed: false, auto: false },
      inv: { red: 20, orange: 4, blue: 30, green: 1, brave: 0, jelly: 5, fang: 5 },
      up: { conc: 2, combo: 2, bag: 2 },
      gear: {
        weapon: { id: 'wiz-w1', kind: 'vortexBook', lv: 5, grade: 'radiant', options: [{ key: 'atk', value: 4 }, { key: 'range', value: 11 }] },
        shield: null,
        armor: { id: 'wiz-a1', kind: 'armor', lv: 3, grade: 'forged', options: [{ key: 'hp', value: 18 }] },
        belt: { id: 'wiz-b1', kind: 'belt', lv: 0, grade: null, options: [] },
      },
      gearBag: [], gearSerial: 5, gearAsh: 42, autoAsh: 1,
      mats: { weapon: 5, armor: 5 },
    },
  },
];

for (const tc of legacyCases) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1');
  if (tc.viaBackup) {
    const code = encodeLegacyBackup(tc.save);
    G.replaceBackup(code);
  } else {
    localStorage.setItem('red-potion-save-v1', JSON.stringify(tc.save));
    check(G.loadGame(), tc.tag + ' loadGame 성공');
  }
  const p = G.S.world.localActor;
  const expectedAlloc = G.recommendedAlloc(tc.save.cls, tc.save.lv);
  const expectedSp = Math.floor((tc.save.lv - 1) / 2);

  check(p.lv === tc.save.lv && p.cls === tc.save.cls, tc.tag + ' 직업·레벨 복원');
  check(p.statSchema === D.STATS.schema && JSON.stringify(p.statAlloc) === JSON.stringify(expectedAlloc) && p.statPts === 0,
    tc.tag + ' 추천 배분 자동 이행(전투력 손실 0)');
  check(p.freeStatReset === 1, tc.tag + ' 무료 능력치 재분배 1회권 지급');
  check(p.skillSchema === D.SKILL_MASTERY.schema && p.skillPts === expectedSp && p.freeSkillReset === 1,
    tc.tag + ' 누적 SP(' + expectedSp + '점) 및 무료 스킬 초기화 1회권 지급');
  for (const k of D.SKILL_MASTERY.keys) {
    check(p.skillRanks[k] === 1, tc.tag + ' 기존 바퀴 기술 Lv.1 보존: ' + k);
  }
  check(Array.isArray(p.gearBag) && p.gear.weapon?.lv === tc.save.gear.weapon.lv && p.gear.armor?.lv === tc.save.gear.armor.lv,
    tc.tag + ' 강화 장비 손실 없이 이행');
  check(p.gear.weapon.dur === undefined && p.gear.armor.dur === undefined, tc.tag + ' 내구도 미생성');

  // 이행된 캐릭터로 통합 창 3탭 모두 오류 없이 렌더링되는지 확인
  UI.openHeroSheet('equip');
  assertNoForbiddenWords(node('kit-items').innerHTML, tc.tag + ' 장비 탭');
  UI.openHeroSheet('stat');
  assertNoForbiddenWords(node('stat-items').innerHTML, tc.tag + ' 능력치 탭');
  UI.openHeroSheet('skill');
  assertNoForbiddenWords(node('two-skill-pane').innerHTML, tc.tag + ' 스킬 탭');
  UI.closeHeroSheet();
}

check(dispatchLog.some(x => x.startsWith('knightGear:equip')) &&
      dispatchLog.some(x => x.startsWith('knightGear:enhance')) &&
      dispatchLog.some(x => x.startsWith('tidy:')) &&
      dispatchLog.some(x => x.startsWith('allocStats:')) &&
      dispatchLog.some(x => x.startsWith('skillUp:')),
  '모든 조작이 GAME.dispatch로 실행됨');

print(`PASS v2.05e 통합 시트 검사 통과 (단언 ${assertions}개 · dispatch ${dispatchLog.length}회)`);
