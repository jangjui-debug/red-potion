// Shared JavaScriptCore DOM shim and deterministic random stream.
const noop = () => {};
const context = new Proxy({}, {
  get: (ctx, name) => name === 'measureText' ? () => ({ width: 0 }) :
    name === 'createLinearGradient' || name === 'createRadialGradient' ? () => ({ addColorStop: noop }) :
    name === 'createImageData' || name === 'getImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : ctx[name] ?? noop,
});
function element() {
  return {
    style: {}, dataset: {}, children: [], classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: noop, setAttribute: noop, appendChild: noop, append: noop, remove: noop,
    querySelector: element, querySelectorAll: () => [], getContext: () => context,
    getBoundingClientRect: () => ({ width: 1024, height: 768, left: 0, top: 0, right: 1024, bottom: 768 }),
  };
}
globalThis.window = globalThis;
const elements = new Map();
globalThis.document = { getElementById(id) {
  if (!elements.has(id)) elements.set(id, element());
  return elements.get(id);
}, createElement: element, body: element(), addEventListener: noop };
globalThis.addEventListener = noop;
globalThis.performance = { now: () => 0 };
globalThis.Image = class {};
globalThis.localStorage = {
  data: new Map(),
  getItem(key) { return this.data.get(key); },
  setItem(key, value) { this.data.set(key, value); },
};
globalThis.UI = new Proxy({}, { get: (obj, key) => obj[key] ?? noop });
localStorage.setItem('redpotion.fieldHorde','0');
for (const file of ['sprites', 'art_hd', 'art_anim', 'art_tile', 'art_px', 'art_dir', 'data', 'maze_paint', 'maze_devices', 'rng', 'dungeon', 'boss_parts', 'prologue', 'horde', 'dungeon_maps', 'horde_cave', 'auto_hunt', 'land_art', 'land_themes', 'game']) {
  if (file === 'game' && globalThis.withNewCastle) {   // v2.38 새 성(시험) 검사: 깃발을 켜고 성 배치를 game.js 앞에 읽는다
    localStorage.setItem('rp_new_castle', '1');
    load(root + '/js/castle_layouts.js'); load(root + '/js/castle_lab.js'); load(root + '/js/nc_invasion.js'); load(root + '/js/nc_defense.js');
  }
  load(root + '/js/' + file + '.js');
}
// 기존 결정적 전투·밸런스·공성 검사는 치명타 끔 상태에서 예전 기대값을 그대로 지킨다.
if (!globalThis.keepCritEnabled && globalThis.DATA?.STATS?.crit) DATA.STATS.crit.enabled = false;
// v2.22 들판 몹 체감(체력·공격 배율)은 옛 기대값 검사에선 끈다. 새 값을 보려면 keepFieldFeel.
if (!globalThis.keepFieldFeel && globalThis.DATA?.FIELD_FEEL) {
  Object.assign(DATA.FIELD_FEEL, { hp: 1, atk: 1, bite: 0 });
  Object.assign(DATA.FIELD_FEEL.outer, { hp: 1, atk: 1 });
}

// Selection tests predating the private opening still exercise their original spawn.
const engineStart=GAME.newGame;
GAME.newGame=(cls,gender,options)=>{
  // Historical combat recordings use the device's original field layout.
  if(localStorage.getItem('redpotion.fieldHorde')==null && !options?.defaultField)
    localStorage.setItem('redpotion.fieldHorde','0');
  return engineStart(cls,gender,
    options?.selection && options.prologue==null ? {...options,selection:false} : options);
};

function rng(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

// Start with red, switch to orange in danger, and release when HP recovers.
function potionResponse(p, held, reboundThreshold = .78) {
  const ratio = p.hp / p.maxhp;
  const rebound = p.reboundUntil > GAME.S.t && ratio < reboundThreshold;
  if (p.inv.orange && (rebound || ratio < .38 || held === 'orange' && ratio < .55)) return 'orange';
  if (ratio >= .72) return null;
  const red=p.inv.red || (p.cls==='peddler' && GAME.cartDrinkStock());
  return red ? 'red' : null;
}

function relativeFieldCoordinate(value) {
  return Math.round((value - DATA.FIELD1.center) * 1e6);
}

function fieldActorRows(monsters) {
  return monsters.map(m => [m.kind, relativeFieldCoordinate(m.homeX), relativeFieldCoordinate(m.homeY), m.max, m.d]);
}

function firstFieldCount() {
  const {zones, pack, nests} = DATA.FIELD1.field;
  return zones.length * (pack.slime + pack.wolf) +
    nests.reduce((total, nest) => total + nest.slime + nest.wolf, 0);
}

// 첫 들판의 시드 131 기록. 성을 옮겨도 같은 발자리와 난수 순서를 비교한다.
function firstFieldSnapshot(monsters) {
  const rows = monsters.map(m => [m.kind, relativeFieldCoordinate(m.x), relativeFieldCoordinate(m.y), m.hp, m.bob, m.wanderT]);
  let hash = 2166136261;
  for (const ch of JSON.stringify(rows)) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return (hash >>> 0) === 2203799444;
}
