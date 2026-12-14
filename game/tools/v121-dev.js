// game/에서 jsc tools/v121-dev.js -- .
// v1.21 개발자 시험 창: 레벨 올리고 내리기, 범람 배율, 지금 범람(경보 건너뛰기), 4문 동시, 평화.
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
globalThis.location = { search: '' };
load(root + '/js/dev.js');
function check(ok, message) { if (!ok) throw Error(message); }
check(window.DEV_PANEL && GAME.dev && GAME.dev.FRONT === DATA.FRONT, '개발자 손잡이');
check(readFile(root + '/index.html').includes('<script src="js/dev.js"></script>'), 'index.html 연결');

Math.random = rng(121);
GAME.newGame('knight');
GAME.unlockStage(2, true);
const p = GAME.S.p;
check(p.lv === 1, '처음 레벨 1');
DEV_PANEL.setLevel(10);
const st10 = GAME.dev.statsFor('knight', 10);
check(p.lv === 10 && p.xp === 0 && p.maxhp === st10.hp, '레벨 10으로 올리기 ' + p.lv + ' ' + p.xp);
DEV_PANEL.setLevel(99);
check(p.lv === DATA.MAX_LV, '최고 레벨 제한');
DEV_PANEL.setLevel(3);
const st3 = GAME.dev.statsFor('knight', 3);
check(p.lv === 3 && p.maxhp === st3.hp && p.hp === st3.hp && p.aspd === GAME.speedTier('knight', 3).aspd, '레벨 내리기');

// 범람 배율과 지금 범람
const before = DATA.FRONT.floodSize.east;
DEV_PANEL.applyScale('east', 2);
check(DATA.FRONT.floodSize.east === before * 2, '동문 배율 2배');
check(!GAME.dev.caveFlows(), '자연 범람 꺼진 낮은 단계에서도');
const msg = DEV_PANEL.floodNow('east', true);
const sg = GAME.S.sieges.find(s => s.side === 'east');
check(sg && sg.outbreak && sg.outbreak.total === before * 2 && sg.outbreak.elapsed === 0, '동문 즉시 범람 ' + msg);
for (let i = 0; i < 60 * 8; i++) GAME.update(1 / 60);
check(sg.outbreak.sent > 0 && sg.mons.some(m => !m.dead), '경보 없이 적 출격 ' + sg.outbreak.sent);
check(/이미 범람/.test(DEV_PANEL.floodNow('east', true)), '같은 문 중복 방지');
DEV_PANEL.floodNow('north', false);
const north = GAME.S.sieges.find(s => s.side === 'north');
check(north?.outbreak && north.outbreak.elapsed < 0 && GAME.dev.nestReady('spire'), '북문 경보 있는 범람(잠긴 둥지 열기)');
DEV_PANEL.applyScale('east', 1);
check(DATA.FRONT.floodSize.east === before, '배율 되돌리기');
DEV_PANEL.peace(600);
check(Object.keys(DATA.NESTS).every(k => GAME.nestSt(k).peace === 600 && GAME.nestSt(k).pressure === 0), '10분 평화, 전부 열기·마을 완성·3지역 이동·저장 왕복');
// 전부 열기·마을 완성·지역 이동
GAME.newGame('archer');
const q = GAME.S.p;
check(!q.bossWin1 && !GAME.passOpen(), '새 판은 잠김');
DEV_PANEL.unlockAll();
check(q.bossWin1 && GAME.passOpen() && GAME.S.stage >= 2 && ['basin','steppe','plateau'].every(id => q.regions[id].open && q.regions[id].arrived),
  '전부 열기: 고개·넓은 들판·3지역');
check(Object.keys(DATA.NESTS).every(k => GAME.dev.nestReady(k)) && GAME.raceUnlocked('beastfolk'), '던전·종족 열림');
DEV_PANEL.townMax();
check(GAME.townComplete() && GAME.towerOpen(), '마을 완성·탑 열림');
for (const id of ['steppe','plateau','basin']) {
  DEV_PANEL.goRegion(id);
  for (let i = 0; i < 30; i++) GAME.update(1/60);
  const want = {basin:1, steppe:'steppe', plateau:2}[id];
  check(GAME.S.region === want && !GAME.S.p.dead && GAME.S.mons.some(m => !m.dead), '이동 '+id+' '+GAME.S.region+' 몬스터 '+GAME.S.mons.length);
}
GAME.saveGame(); check(GAME.loadGame() && GAME.S.p.bossWin1 && GAME.S.p.regions.plateau.open, '저장 왕복');
print('v1.21 통과 · 개발자 창 레벨 올리기·내리기, 범람 배율, 즉시·경보 범람, 중복 방지, 평화, 전부 열기·마을 완성·3지역 이동·저장 왕복');
