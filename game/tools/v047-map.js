// jsc tools/v047-map.js -- . [preview]
// v1.14 빨강 홀드 0.26초, 수동 입력은 실제로 마실 수 있는 시각에 보낸다.
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
const { FIELD1: field, NESTS: nests, NEWLANDS: lands } = DATA;
const assert = (ok, message) => { if (!ok) throw Error(message); };
const castle = field.town, center = field.center;

// Exercise the historical dungeon at its physical doorway.
localStorage.setItem('redpotion.hordeCave','0');
Math.random = rng(47);
GAME.newGame('knight');
GAME.unlockStage(2, true);
const blocked = new Set(['wall', 'forestEdge', 'rockEdge', 'outerShade', 'outerFog', 'farFog', 'landmarkBase', 'water', 'twall', 'tbld']);
const tile = (x, y) => GAME.tiles[Math.floor(y)]?.[Math.floor(x)];
const castleWall = (x, y) =>
  ((x === castle.x0 || x === castle.x1) && y >= castle.y0 && y <= castle.y1 && y !== center && y !== center - 1) ||
  ((y === castle.y0 || y === castle.y1) && x >= castle.x0 && x <= castle.x1 && x !== center && x !== center - 1);
const walk = (x, y) => !!tile(x, y) && !blocked.has(tile(x, y)) && !castleWall(Math.floor(x), Math.floor(y));

if (arguments[1] === 'preview') {
  print(JSON.stringify({
    tiles: GAME.tiles.map((row, y) => row.map((key, x) => castleWall(x, y) ? 'castleWall' : key)),
    doors: field.entrances.map(e => e.at), gate: field.link.gate,
  }));
  quit();
}

const size = field.size;
const key = (x, y) => Math.floor(x) + Math.floor(y) * size;
const reachable = new Set([key(...field.spawn)]);
const visit = [...reachable];
for (let i = 0; i < visit.length; i++) {
  const x = visit[i] % size, y = Math.floor(visit[i] / size);
  for (const [u, v] of [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]]) {
    const k = key(u, v);
    if (walk(u, v) && !reachable.has(k)) { reachable.add(k); visit.push(k); }
  }
}
for (const [y, row] of GAME.tiles.entries()) for (const [x, k] of row.entries()) {
  if (walk(x, y)) assert(reachable.has(key(x, y)), `고립된 지형 ${x},${y} (${k})`);
}
for (const side of ['north', 'west'])
  for (const { at } of lands[side].zones) assert(reachable.has(key(...at)), `사냥 구역 ${side} ${at}`);
for (const m of GAME.S.mons) assert(reachable.has(key(m.homeX, m.homeY)), `몬스터 출현 지형 ${m.kind} ${m.homeX},${m.homeY}`);
assert(reachable.has(key(...field.link.gate)), '바람 고개 연결');
assert(GAME.S.mons.length === 175 && DATA.STR.hold.every === .26, '출현 수와 물약 연속 복용 간격');

for (const entry of field.entrances) {
  const { key: nest, at, approach } = entry;
  const [x, y] = at;
  assert(tile(x, y) === 'approach' && reachable.has(key(x, y)) && walk(...approach), nest + ' 문과 접근로');
  for (let dy = -2; dy <= 0; dy++) for (let dx = -2; dx <= 0; dx++) {
    if ((dy || dx) && (dx !== entry.threshold?.[0] || dy !== entry.threshold?.[1])) assert(tile(x + dx, y + dy) === 'landmarkBase' && !walk(x + dx, y + dy), nest + ' 바닥 충돌');
  }
  GAME.newGame('knight');
  GAME.unlockStage(2, true);
  const { S } = GAME;
  S.p.lv = 12;
  S.p.dungeons = { watch: { wins: 1, run: 1, rest: 1, floors: {} }, fort: { wins: 1, run: 1, rest: 1, floors: {} } };
  S.mons.length = 0;
  for (const k of Object.keys(nests)) GAME.nestSt(k).peace = 3600;
  S.p.moveTo = { x, y };
  for (let i = 0; i < field.size*20 && !S.cave && S.p.moveTo; i++) GAME.update(.05);
  assert(S.cave?.key === nest, nest + ' 좌표로 입장');
  GAME.saveGame();
  assert(GAME.loadGame() && GAME.S.cave?.key === nest, nest + ' 던전 저장 복귀');
  const state = GAME.S;
  GAME.exitCave();
  assert(state.p.x === approach[0] && state.p.y === approach[1], nest + ' 던전에서 접근로로 복귀');
  state.mons.length = 0;
  [state.p.x, state.p.y] = field.spawn;
  assert(GAME.caveFlood(nest), nest + ' 범람 시작');
  for (let i = 0; i < 206; i++) GAME.update(.05);
  const front = state.sieges.find(sg => sg.side === nests[nest].side);
  const captain = front?.mons.find(m => m.nest === nest && m.floodIndex === 0);
  const wave = front?.outbreak?.waves[0];
  assert(captain?.hordeId === 0 && wave?.path.length, nest + ' 공유 출격 경로');
  for (let i = 0; i < field.size*20 && !wave.charged; i++) GAME.update(.05);
  assert(wave.charged && captain.hordeReady, `${nest} 성문 집결 및 돌격 (${captain.x}, ${captain.y})`);
}
// v0.46 저장 형식으로 새 입구의 건물 바닥에 서 있던 위치를 복원한다.
GAME.newGame('knight');
GAME.unlockStage(2, true);
GAME.saveGame();
const previous = GAME.readSave();
const [cx, cy] = field.entrances.find(e => e.key === 'cave').at;
previous.pos = [cx - 1, cy - 1];
localStorage.setItem('red-potion-save-v1', JSON.stringify(previous));
assert(GAME.loadGame(), '기존 필드 저장 읽기');
const { x, y } = GAME.S.p;
assert(walk(x, y) && Math.hypot(x - cx, y - cy) < 4 && !GAME.S.cave, '입구 바닥과 겹치는 저장 위치 복원');

print('세계 지도·출현 지형·입구 8곳·던전 저장·네 성문 출격 경로 검증 통과');
