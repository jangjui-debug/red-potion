// v1.16 범위 규칙과 직업 설명을 반영한 고정 표본.
// jsc tools/v089-ranged-def.js -- .
const root = arguments[0] || '.';
const shellLoad = load;
globalThis.load = path => {
  if (path.endsWith('/js/sprites.js')) {
    const create = document.createElement;
    document.createElement = tag => {
      const el = create(tag);
      if (tag === 'canvas') el.toDataURL = () => 'data:,';
      return el;
    };
  }
  return shellLoad(path);
};
load(root + '/tools/v062-engine.js');
globalThis.load = shellLoad;
function check(ok, label) {
  if (!ok) throw Error(label);
}
function digest(value) {
  const json = JSON.stringify(value);
  let h = 2166136261;
  for (let i = 0; i < json.length; i++) h = Math.imul(h ^ json.charCodeAt(i), 16777619);
  return h >>> 0;
}
const expected = {
  archer: [9, 0.875], crossbow: [8, 1], thrower: [8, 0.875],
  wizard: [8, 1], mage: [9, 0.9375],
};
const oldClasses = JSON.parse(JSON.stringify(DATA.CLASSES));
for (const [cls, [base, growth]] of Object.entries(expected)) {
  const c = DATA.CLASSES[cls];
  check(c.base.def === base && c.grow.def === growth, cls + ' 주인공 방어');
  oldClasses[cls].grow.def = 1;
}
// Snapshot from v0.88. Includes every other field and all five melee classes.
check(digest(oldClasses) === 0xd7467ae8, 'v0.88 전체 직업 정의');
const {gateDamage, escortCart, formations, ...oldGuild}=DATA.GUILD;
check(digest([DATA.ESCORT_158.escortCart,DATA.ESCORT_158.formations])===3469779675 && gateDamage===.75 && oldGuild.postDamage===.30 && digest({...oldGuild,postDamage:.18}) === 0x5cebceff && digest(DATA.skills) === 0x5e4c16ab, '길드·동행·스킬 정의');
// v1.14 음용 동작 필드를 제외한 기존 회복량·가격·무게 등은 그대로 검사한다.
const oldPotions = Object.fromEntries(Object.entries(DATA.POTIONS).map(([key,pot])=>{
  const {minGap,hold,hotShare,hotTicks,hotEvery,...original} = pot;
  return [key,original];
}));
check(digest(oldPotions) === 0xd86ef6fd, '물약 정의');

for (const [cls, [base, growth]] of Object.entries(expected)) {
  globalThis.WALK_CLS = cls;
  for (const [key, level] of Object.entries({cave:5, lookout:5, den:8, watch:8, mine:11, fort:11, crypt:12, spire:12})) {
    globalThis.WALK_LV = level - 1;
    const p = startTrial(key, DUNGEON.definitions[key].floors, 1, 0, DUNGEON.version);
    const f = GAME.S.cave.fight;
    check(p.def === base + (level - 2) * growth + GAME.gearDef(), cls + ' 낮은 레벨 방어');
    // Resolve a committed boss basic through updateMon and the real player HP write.
    // Exercise both sides of the cap, including armor subtraction before clipping.
    for (const power of [p.def + 7, 10000]) {
      const before = p.hp;
      p.reboundUntil = 0;
      const part = {type:'basic', power};
      f.action = {type:'basic', part, remaining:0, index:0, circles:[{x:p.x, y:p.y, r:1}]};
      fightTest.updateMon(f.m, 0.05);
      check(before - p.hp === Math.min(power - p.def, Math.floor(p.maxhp * 0.12)), cls + ' ' + key + ' 보스 한 방');
      check((p.reboundUntil>GAME.S.t)===(power-p.def>=Math.floor(p.maxhp*.12)),cls+' 보스 받아넘기기 경계');
    }
  }
}

const engineUI = UI;
const node = id => document.getElementById(id);
const cards = new Map();
document.querySelectorAll = () => [];
globalThis.Option = class {};
node('world-select').add = noop;
globalThis.WORLD_MAP = {prepare: () => Promise.resolve(), draw: noop};
node('continue').remove = noop;
node('classes').appendChild = card => cards.set(card.dataset.cls, card);
node('skill-book').showModal = function () { this.open = true; };
localStorage.data.clear();
load(root + '/js/ui.js');
const gameUI = UI;
gameUI.init();
check(cards.size === 10, '직업 카드 10장');
for (const [cls, [base, growth]] of Object.entries(expected)) {
  const card = cards.get(cls).innerHTML;
  check(card.includes('<dt>방어</dt><dd>' + base + '</dd>') &&
    card.includes('<dt>방어 성장</dt><dd>+' + growth + '</dd>'), cls + ' 선택 카드');

  globalThis.UI = engineUI;
  GAME.newGame(cls);
  const p = GAME.S.p;
  p.lv = 12;
  p.gear.armor = {lv:3};
  p.def = base + (p.lv - 1) + GAME.gearDef(); // Equipped v0.88 hero.
  GAME.saveGame();
  const saved = GAME.readSave();
  check(saved.v === 16 && !('def' in saved) && !('c' in saved), '방어를 저장하지 않는 v16 형식');
  check(GAME.loadGame(), cls + ' 이어하기');
  const loaded = GAME.S.p;
  const defense = base + 11 * growth + GAME.gearDef();
  check(loaded.cls === cls && loaded.lv === 12 && loaded.gear.armor.lv === 3 && loaded.def === defense, cls + ' 장비 포함 방어 복원');
  globalThis.UI = gameUI;
  gameUI.openSkillBook();
  check(node('skills-title').textContent.endsWith(' · 방어 ' + defense), cls + ' 스킬 창');
  loaded.def++;
  gameUI.openSkillBook();
  check(node('skills-title').textContent.endsWith(' · 방어 ' + (defense + 1)), cls + ' 방어 표시 갱신');
}
print('v0.89 통과 · 원거리 방어, 나머지 직업·길드·물약·스킬 정의, 보스 단발 상한, v16 이어하기, 카드·스킬 창');
