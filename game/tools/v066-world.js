// game/에서 jsc tools/v066-world.js -- .
const root = arguments[0] || '.';
load(root + '/tools/v062-engine.js');
load(root + '/js/worldmap.js');
const G = GAME, R = DATA.WORLD_REGIONS, storageKey = 'red-potion-save-v1';
const check = (condition, message) => { if (!condition) throw Error(message); };
function walk(at, done) {
  const p = G.S.p;
  p.moveTo = { x: at[0], y: at[1] };
  for (let tick = 0; tick < 1600 && !done(); tick++) G.update(.05);
  check(done(), '도보 이동 실패 ' + at + ' 현재 ' + [G.S.region, p.x, p.y]);
}
function asV13() {
  G.saveGame();
  const old = G.readSave();
  old.v = 13;
  delete old.regions;
  delete old.regionId;
  return old;
}
function restore(old) {
  localStorage.setItem(storageKey, JSON.stringify(old));
  check(G.loadGame() && G.readSave().v === 16, 'v16 이행');
}

Math.random = rng(66);
G.newGame('knight');
let p = G.S.p;
const opened = () => Object.keys(G.S.p.regions).filter(id => G.S.p.regions[id].open);
check(opened().join() === 'basin' && !G.takeCoach('steppe'), '새 게임 개방');
for (const id of Object.keys(R).filter(id => id !== 'basin')) check(!G.takeCoach(id), '잠긴 역마차 ' + id);

const map = document.createElement('canvas');
map.width = 1280; map.height = 800;
const now = typeof preciseTime === 'function' ? () => preciseTime()*1000 : Date.now;
const start = now();
check(WORLD_MAP.draw(map, p.regions), '지도 첫 계산');
const cold = now() - start;
for (const r of Object.values(R)) check(WORLD_MAP.pick(...r.at) === r.id, '지도 선택 ' + r.id);
check(WORLD_MAP.pick(15,15) === null, '바다');
check(G.setSteppeTest(true) && G.setSteppeTest(false) && !p.regions.steppe.open, '개발 스위치 왕복');
G.unlockStage(2, true);
for (const key of ['cave','cave','lookout']) {
  check(G.enterCave(key),'동쪽 던전 진입 '+key);
  fightTest.openDungeonFloor(DUNGEON.definitions[key].floors);
  fightTest.killMon(G.S.cave.fight.m);
  check(p.regions.steppe.open === (key === 'lookout'),'두 보스 첫 승리 '+key);
  G.exitCave();
}
check(!G.takeCoach('steppe'), '두 보스를 잡아도 도보 첫 도착 필요');
const changed = now();
check(WORLD_MAP.draw(map, p.regions), '두 지역 개방 지도');
const redraw = now() - changed, cached = now();
for (let i = 0; i < 100; i++) check(!WORLD_MAP.draw(map, p.regions), '캐시 재사용');
print('지도 ms (JavaScriptCore·캔버스 대역) 첫 계산 ' + cold.toFixed(2) +
  ' / 개방 변경 ' + redraw.toFixed(2) + ' / 재열기 평균 ' + ((now()-cached)/100).toFixed(3));

G.unlockStage(2, true);
const gate = R.basin.links.find(l => l.to === 'steppe').at;
// 이동만 검증하도록 이 시험의 분지 몬스터를 비우고 본성 광장에서 출발한다.
G.S.mons.length = 0;
[p.x,p.y] = DATA.FIELD1.spawn;
walk(gate, () => G.S.region === 'steppe');
check(p.regions.steppe.arrived && !p.regions.steppe.campFound && !G.takeCoach('basin'), '발견 전 마차');
check(G.S.mons.length > 0 && G.S.mons.every(m => DATA.STEPPE_MONSTERS[m.kind]) && G.tiles.length === R.steppe.meadow.size, '개발 길목도 정식 들판으로 진입');
check(G.regionArt.ready('steppe') && !G.regionArt.ready('basin'), '그림 묶음 교체');
G.draw();
walk(R.steppe.camp, () => p.regions.steppe.campFound);
check(G.takeCoach('basin') && G.S.region === 1 && G.S.stage === 2, '본성 역마차');
check(G.takeCoach('steppe') && p.x === R.steppe.camp[0] && p.y === R.steppe.camp[1], '야영지 역마차');
G.saveGame();
const saved = G.readSave();
check(saved.regionId === 'steppe' && saved.regions.steppe.campFound && G.loadGame(), '야영지 저장');
p = G.S.p;
check(G.S.region === 'steppe' && p.x === saved.pos[0] && p.y === saved.pos[1] && G.canCoach('basin'), '야영지 재개');
walk(R.steppe.meadow.entry, () => Math.hypot(p.x-R.steppe.meadow.entry[0],p.y-R.steppe.meadow.entry[1]) < .2);
check(!G.takeCoach('basin'), '야영지 밖 승차 금지');
const gold = p.gold;
check(G.townReturn(), '무료 귀환 시작');
for (let i=0; i<40; i++) G.update(.05);
check(G.S.region==='steppe' && p.x===R.steppe.camp[0] && p.y===R.steppe.camp[1] && p.gold===gold,'발견한 현지 야영지 귀환');
check(G.townReturn(),'야영지에서 본성 귀환 시작');
for (let i=0; i<40; i++) G.update(.05);
check(G.S.region === 1 && G.inTown(p.x,p.y) && p.gold === gold && G.regionArt.ready('basin'), '무료 본성 귀환');
check(!G.setSteppeTest(false) && p.regions.steppe.open, '정식 개방 기록 보존');
G.newGame('knight');
Object.assign(G.S.p.regions.steppe,{arrived:true,campFound:true});
check(!G.takeCoach('steppe'), '방문 기록이 있어도 잠금 우선');
print('동쪽 두 보스 → 길목 첫 도착 → 야영지 발견 → 마차 왕복 → 저장 재개 → 무료 귀환 통과');

G.newGame('knight');
G.unlockStage(2,true);
G.S.p.dungeons = { fort: { generation: 63, run: 17, rest: 1, floors: {} } };
check(G.enterCave('fort'), '미로 진입');
const maze = G.S.cave, room = maze.layout.rooms[0];
[G.S.p.x,G.S.p.y] = room.center.map(v => v + .5);
fightTest.updateDungeon(.05);
const foe = G.S.mons.find(m => m.encounter === room.id && !m.dead);
check(foe, '미로 교전');
const slot = room.id + ':' + foe.dungeonSlot;
fightTest.killMon(foe);
const layout = JSON.stringify(maze.layout.tiles);
const oldMaze = asV13();
restore(oldMaze);
check(G.S.cave?.key === 'fort' && G.S.cave.progress.run === 17 && G.S.cave.progress.generation === 63 &&
  G.S.cave.progress.floors[1].paid[slot] && JSON.stringify(G.S.cave.layout.tiles) === layout &&
  opened().join() === 'basin', '진행 중 미로·층 기록 보존');

G.newGame('knight'); G.S.p.bossWin1 = true;
check(G.enterPass(true), '옛 바람 고개'); G.exitPass(2);
G.S.p.tokens = 19; G.S.p.bossWinCur = true; G.S.p.towerBest = {2: 3};
const oldHigh = asV13();
restore(oldHigh);
check(G.S.region === 2 && G.S.p.seen2 && G.S.p.regions.plateau.campFound &&
  G.S.p.regions.plateau.bossFirst && G.S.p.tokens === 19 && G.S.p.towerBest[2] === 3 &&
  G.S.p.gold === oldHigh.gold && G.canCoach('basin'), '옛 고원 저장');
check(G.travel(1,false), '기존 고원 마차');
const oldVisit = asV13();
delete oldVisit.seen2;
restore(oldVisit);
check(G.S.region === 1 && G.S.p.regions.plateau.open && G.takeCoach('plateau'), '분지에서 저장한 옛 고원 방문');
print('v13 미로·고원 체류·고원 방문 이행, 기존 마차·지도 선택·잠긴 목적지 차단 통과');
