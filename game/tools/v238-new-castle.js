// game/에서 jsc tools/v238-new-castle.js -- .
// 새 성(시험, rp_new_castle): 본편 지도에 새 성이 놓였을 때 걷는 길·막힌 칸·건물 앞 자리·옛 습격 쉬기를 검사한다.
const root = arguments[0] || '.', originalLoad = load;
globalThis.withNewCastle = true;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.T = { findPath, walkable, NC, migrateTownPosition, inTown, tickInvasions };window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
let fails = 0;
function check(ok, msg) { if (!ok) { fails++; print('FAIL ' + msg); } }
Math.random = rng(238);
GAME.newGame('knight', 'male');
GAME.unlockStage(2, true);
const p = GAME.S.p, F = DATA.FIELD1, NC = T.NC, L = NC.L, B = L.bounds, at = (x, y) => [NC.BX + x + .5, NC.BY + y + .5];
check(NC.on, '깃발을 켜면 새 성이 켜진다');
check(F.town.x0 === NC.BX && F.town.x1 === NC.BX + B.w - 1 && F.town.y1 === NC.BY + B.h - 1, '성 안 판정 범위 = 성벽 본체');
check(NC.BX + B.w / 2 === F.center && NC.BY + B.h / 2 === F.center, '성 본체가 분지 한가운데');
check(T.walkable(...F.spawn), '시작 자리는 걸을 수 있다');
// 성벽 네 귀퉁이와 건물 속은 막힘
for (const [x, y] of [[0, 0], [B.w - 1, 0], [0, B.h - 1], [B.w - 1, B.h - 1], [0, 8], [30, 0]]) check(!T.walkable(...at(x, y)), '성벽 칸 ' + x + ',' + y + ' 막힘');
for (const b of L.buildings) if (b.artRect && b.id !== 'well') { const [x0, y0, x1, y1] = b.artRect; check(!T.walkable(...at((x0 + x1) >> 1, (y0 + y1) >> 1)), b.name + ' 속은 막힘'); }
// 시작 자리에서 네 성문 밖(외곽 너머 들판)까지 길이 이어진다
const C = window.CastleLab, out = { east: [B.w + C.OX + 2, 17], west: [-C.OX - 3, 17], north: [22, -C.OY - 3], south: [22, B.h + C.OY + 2] };
for (const [side, [x, y]] of Object.entries(out)) {
  const goal = at(x, y), steps = T.walkable(...goal) ? T.findPath(...F.spawn, ...goal) : null, end = steps && steps[steps.length - 1];
  check(end && Math.floor(end[0]) === Math.floor(goal[0]) && Math.floor(end[1]) === Math.floor(goal[1]), side + ' 성문 밖까지 걸어 나갈 수 있다');
}
// 건물 앞 자리 16곳: 걸을 수 있는 칸이고 시작 자리에서 닿는다
const spots = GAME.townSpots();
check(spots.length === DATA.TOWNMAP.spots.length + 1, '자리 수 ' + spots.length);
for (const s of spots) {
  check(T.walkable(s.x, s.y) && T.inTown(s.x, s.y), s.id + ' 자리는 성 안의 걸을 수 있는 칸');
  const steps = T.findPath(...F.spawn, s.x, s.y), end = steps[steps.length - 1];
  check(!steps.length && Math.hypot(s.x - F.spawn[0], s.y - F.spawn[1]) < 1.5 || end && Math.floor(end[0]) === Math.floor(s.x) && Math.floor(end[1]) === Math.floor(s.y), s.id + ' 자리까지 길이 있다');
}
check(new Set(spots.map(s => s.id)).size === spots.length, '자리 이름이 겹치지 않는다');
// 벽 속에 저장된 자리는 시작 자리로
{ const [x, y] = T.migrateTownPosition(...at(0, 0), true) || []; check(x === F.spawn[0] && y === F.spawn[1], '벽 속 자리는 시작 자리로 옮긴다'); }
// 샘골 돌계단은 외곽 밖
{ const [x, y] = DATA.HOMELANDS.spring_hollow.parentLink.parentAt; check(!NC.inGrid(x, y) && T.walkable(x, y), '샘골 돌계단은 성 외곽 밖의 걸을 수 있는 칸'); }
// 들판 몹은 성 외곽 안에 없다
{ const inside = GAME.S.mons.filter(m => !m.dead && NC.inGrid(m.x, m.y)); check(!inside.length, '성 외곽 안에 들판 몹이 없다: ' + inside.length + '마리 ' + inside.slice(0, 6).map(m => [m.kind, m.x.toFixed(1), m.y.toFixed(1), m.role || '', m.packId].join('/')).join(' ')); }
// 옛 방식 습격은 뜨지 않는다
check(GAME.startSiege([['goblin', F.center + 40, F.center]], { side: 'east' }) === false, '옛 습격은 뜨지 않는다');
for (let i = 0; i < 60 * 30; i++) GAME.update(1 / 30);
check(GAME.S.sieges.length === 0, '30초 돌려도 습격 0');
// v2.39f 이미 떠 있던 옛 방식 침공(저장·시험 종)도 새 성에서는 거둔다(파티가 옛 성문으로 끌려 들어가 갇혔다)
if (GAME.defenseTrial) { const r = GAME.defenseTrial('bell', p, GAME.S.world); for (let i = 0; i < 30; i++) GAME.update(1 / 30); check(GAME.S.sieges.length === 0 && !GAME.S.mons.some(m => m.siege && !m.dead), '떠 있던 옛 침공은 거둔다: ' + r + ' / ' + GAME.S.sieges.length); }
check(T.walkable(p.x, p.y), '30초 뒤에도 주인공이 걸을 수 있는 칸에 있다');
print(fails ? 'FAIL ' + fails + '건' : 'v238-new-castle 통과 · 자리 ' + spots.length + '곳 · 성문 4곳 통행');
