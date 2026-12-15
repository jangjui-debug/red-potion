// jsc tools/v139-threat.js -- .
const root = arguments[0] || '.', originalLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/game.js')) return originalLoad(path);
  (0,eval)(readFile(path).replace('  window.GAME = {', `
    window.threatTest = {castle, siegeStep, beginOutbreak, updateOutbreak, killMon, siegeMonster, applyFloodStats,
      hurtPlayer, recordFloodPressure, breach, addSiegeChest, claimSiegeChests};
    window.GAME = {`));
};
load(root+'/tools/headless-engine.js');
globalThis.load = originalLoad;
for (const [level, hp, damage] of [[0,1,1],[1,1.05,1.06],[2,1.12,1.24],[3,1.22,1.34]]) {
  const tier = DATA.FRONT.threat[level];
  check(tier.hp === hp && tier.damage === damage, '단계별 체력·대인 피해 ' + level);
}
const T = threatTest, side = 'east', key = 'cave';
function check(value, message) { if (!value) throw Error(message); }
function begin(level) {
  Math.random = rng(139);
  GAME.newGame('knight');
  GAME.unlockStage(2,true);
  const wall = GAME.wallOf(), gate = wall.gates.east;
  gate.threat = level;
  check(T.beginOutbreak(key), '범람 시작');
  const sg = GAME.S.sieges[0], wave = sg.outbreak;
  check(wave.total === DATA.FRONT.floodSize.east + [0,4,9,16][level],'추가 병력');
  return {wall,gate,sg,wave};
}
function captain(sg) {
  const m = T.siegeMonster(sg,DATA.NESTS[key].captain,118,96);
  Object.assign(m,{flood:true,nest:key,floodRole:'captain',floodIndex:60});
  T.applyFloodStats(m,60);
  return m;
}
for (const [level, hp, peak, expected] of [[0,.65,.499,1],[1,1,.2,2],[2,1,0,3],[3,1,0,3],
  [1,1,.5,1],[2,.64,0,2]]) {
  const {gate,wall,wave,sg} = begin(level);
  gate.hp = GAME.gateMax(wall,side)*hp;
  wave.peakPressure = peak;
  T.killMon(captain(sg));
  T.updateOutbreak(sg,.01);
  check(wave.captain && gate.threat === expected && wall.gates.west.threat === 0,'승급·유지 경계');
  check(wall.chests.at(-1).gold === DATA.FRONT.threat[level].gold,'시작 단계 보상');
}
{
  const {gate,wall,sg,wave} = begin(2);
  gate.hp = 0;
  T.breach(side,wall,false);
  gate.hp = GAME.gateMax(wall,side);
  T.killMon(captain(sg));
  GAME.endSiege('win',sg);
  check(wave.outerBreached && !wave.innerBreached && gate.threat===2 && wave.threatResult==='hold','외성 수리 후 내성 사수 유지');
}
{
  const {gate,sg,wave} = begin(2), p = GAME.S.p;
  p.x = 118; p.y = 96;
  const m = captain(sg);
  const before = p.hp;
  T.hurtPlayer(10000,m);
  check(before-p.hp === Math.floor(p.maxhp*.12),'단발 12%');
  p.hp = 1;
  T.hurtPlayer(10,m);
  check(p.dead && wave.heroDied && gate.threat===1,'사망 즉시 강등');
  T.killMon(m);
  check(gate.threat===1,'사망 후 처치');
}
for (const level of [0,2]) {
  const {gate,sg,wave} = begin(level);
  wave.killed = wave.total;
  T.updateOutbreak(sg,.01);
  check(!wave.rewarded && gate.threat===level,'대장 생존 시 결전 보상 보류');
  GAME.endSiege('retreat',sg);
  check(gate.threat===Math.max(0,level-1),'철수·하한');
}
for (const [level,gold,min,max] of [[0,100,1,2],[1,160,2,2],[2,240,2,3],[3,350,3,4]]) {
  const {wall} = begin(level), p = GAME.S.p;
  for (const [random,count] of [[0,min],[.9999,max]]) {
    Math.random = () => random;
    T.addSiegeChest(p.x,p.y,true,level);
    const before = p.gold, scrolls = p.mats.weapon+p.mats.armor;
    T.claimSiegeChests(p);
    check(!wall.chests.length && p.gold-before===gold && p.mats.weapon+p.mats.armor-scrolls===count,'상자 실수령');
  }
}
{
  const {wave,wall} = begin(2);
  T.recordFloodPressure(wave,10);
  wave.elapsed += 9;
  T.recordFloodPressure(wave,20);
  check(wave.pressureHits.length===1,'9초 창에서 이전 타격 제외');
  const peak=wave.peakPressure;
  wall.gates.south.threat=3;
  GAME.saveGame();
  const data=GAME.readSave();
  check(data.v===16,'저장 버전');
  delete data.walls[1].gates.west.threat;
  data.walls[1].gates.north.threat=95;
  localStorage.setItem('red-potion-save-v1',JSON.stringify(data));
  check(GAME.loadGame(),'v15 불러오기');
  const gates=GAME.wallOf().gates, restored=GAME.S.sieges[0].outbreak;
  check(gates.east.threat===2 && gates.south.threat===3 && gates.west.threat===0 && gates.north.threat===3 &&
    restored.threat===2 && restored.peakPressure===peak && restored.pressureHits.length===1,'단계·압박 복원');
}
{
  const {sg,wave} = begin(3), p=GAME.S.p;
  p.x=118; p.y=96;
  const m=captain(sg);
  wave.threat=0;
  const base=captain(sg);
  wave.threat=3;
  check(m.max===Math.ceil(base.max*1.22),'3단 대장 체력');
  const before=p.hp;
  T.hurtPlayer(5,m);
  check(before-p.hp===7,'방어 적용 후 대인 피해');
}
// 서문도 황무지 보스 처치 전에 첫 수비로 얻은 위협을 다음 범람에 쓴다.
{
  GAME.newGame('knight');
  GAME.unlockStage(2,true);
  const gate = GAME.wallOf().gates.west;
  check(!GAME.S.p.regions.waste.bossFirst && T.beginOutbreak('mine'), '보스 처치 전 서문 범람');
  const siege = GAME.S.sieges.find(s => s.side === 'west');
  siege.outbreak.captain = true;
  GAME.endSiege('win',siege);
  check(gate.threat === 1 && T.beginOutbreak('fort') &&
    GAME.S.sieges.find(s => s.side === 'west').outbreak.threat === 1, '서문 자연 승급 이월');
}
// A lone surviving captain can finish the last eight percent of a western best gate.
{
  Math.random = rng(139);
  GAME.newGame('knight');
  GAME.unlockStage(2,true);
  GAME.S.p.regions.waste.bossFirst=true;
  GAME.applyCastleBench('west','best');
  const wall = GAME.wallOf(), gate = wall.gates.west, loc = T.castle().gates.west;
  gate.threat = 1;
  check(T.beginOutbreak('mine'), '서문 범람 시작');
  const sg = GAME.S.sieges.find(s => s.side === 'west');
  Object.assign(sg.outbreak,{elapsed:190,released:true});
  const m = T.siegeMonster(sg,DATA.NESTS.mine.captain,loc.x,loc.y);
  Object.assign(m,{flood:true,nest:'mine',floodRole:'captain',floodIndex:60});
  T.applyFloodStats(m,60);
  Object.assign(m,{hp:1,captainStrike:true,structureCd:0});
  gate.hp = Math.ceil(GAME.gateMax(wall,'west')*.08);
  T.siegeStep(m,.05);
  check(m.structureCycle < DATA.SIEGE_ROLE.captain.cooldown*2, '서문 장기 방치 후속 타격 주기');
  for (let i=0; i<8 && gate.hp>0; i++) T.siegeStep(m,m.structureCycle);
  check(gate.hp===0 && gate.threat===1 && sg.outbreak.outerBreached && !m.dead, '서문 잔량 8% 함락·내성 결전 시작');
}
// Inspect the same wall card markup the browser receives.
document.addEventListener = noop;
(0,eval)(readFile(root+'/js/ui.js').replace('  return ui;', '  ui.testWall = renderWall; return ui;'));
const gates = GAME.wallOf().gates;
['east','south','west','north'].forEach((side,level) => gates[side].threat=level);
GAME.S.p.lv = DATA.CAVE.minLv;
UI.testWall(GAME.S.p,true);
const card = document.getElementById('wall-box').innerHTML;
for (const [level,color] of [[1,'#f2b84b'],[2,'#f2b84b'],[3,'#c77dff']])
  check(card.includes(`style="color:${color}">★${level}</b>`),'별표 색상 '+level);
check(!card.includes('★0'),'0단 숨김');
check(DATA.FRONT.sideCap===140 && DATA.FRONT.globalCap===250,'동시 출현 상한');
print('v1.39 승급·유지·강등, 상자 수령, v16 복원, 비적색·피해·병력 상한 통과');
