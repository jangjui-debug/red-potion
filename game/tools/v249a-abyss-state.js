// game/에서 jsc tools/v249a-abyss-state.js -- .
// v2.49a 37부 작업 1: 심연 1~5단 저장·해금·주간 변주 뽑기·막판 단수 바꿔치기 방지(cycleMinTier)·주간 첫 보상 차액(firstWeekTier)
const root = arguments[0] || '.', dt = 1/30;
globalThis.withNewCastle = true;
load(root + '/tools/headless-engine.js');
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; print('FAIL ' + m); } };
const G = GAME, D = DATA;
G.newGame('knight', 'male'); G.unlockStage(2, true);
const p = G.S.p; p.lv = 65;
// 1 옛 저장 호환
{ const a = G.cleanDemonSiege({ throne: { firstEver: true, clears: 4, cleared: true }, tier: 3 });
  ok(a.maxTier === 2 && a.tier === 2, '마왕 잡은 옛 저장 → maxTier 2, 단은 2로 잘림 ' + a.maxTier + '/' + a.tier);
  ok(a.tierClears[1] === 4 && a.firstWeekTier === 1, '옛 왕좌 토벌 수 → 1단 기록, 이번 주 첫 보상 받음');
  const b = G.cleanDemonSiege({ outer: { cleared: true } });
  ok(b.maxTier === 1 && b.tier === 1 && b.cycleMinTier === 1, '마왕 전 옛 저장 → 1단 고정, 외성 깬 주기 1');
  const c = G.cleanDemonSiege(JSON.parse(JSON.stringify({ ...G.cleanDemonSiege(null), maxTier: 4, tier: 3, modRoll: 7, tierBestSec: { 3: 140 } })));
  ok(c.maxTier === 4 && c.tier === 3 && c.modRoll === 7 && c.tierBestSec[3] === 140 && c.tierBestSec[5] === 0, '새 저장 왕복'); }
const ds = G.siegeState(p);
ok(ds.maxTier === 1 && ds.tier === 1, '새 게임은 1단');
ok(!G.setDemonSiegeTier(p, 2), '안 열린 2단은 못 고름');
// 2 첫 토벌 → 2단 해금(자동 선택)
{ const r = G.clearDemonThrone(p, 0, 300, 1);
  ok(r.ever && r.unlocked === 2 && ds.maxTier === 2 && ds.tier === 2, '마왕 첫 토벌 → 2단 열림·선택 ' + JSON.stringify([r.unlocked, ds.maxTier, ds.tier]));
  ok(r.weekFirst && r.weekFirst.from === 0 && r.weekFirst.to === 1, '이번 주 첫 대보상(1단)');
  ok(ds.tierClears[1] === 1 && ds.tierBestSec[1] === 300, '1단 기록'); }
// 3 막판 바꿔치기: 1단 주기 중에 2단으로 바꿔 왕좌만 → effective 1, 3단 안 열림
{ const r = G.clearDemonThrone(p, 0, 250, 2);
  ok(r.effective === 1 && !r.unlocked && ds.maxTier === 2, '1단 주기에 2단 왕좌만 → 유효 1단, 3단 부정 해금 막음 ' + r.effective);
  ok(!r.weekFirst, '차액 없음(이미 1단 첫 보상)');
  ok(ds.tierClears[2] === 1 && ds.tierBestSec[2] === 250, '2단 반복 기록은 남음'); }
// 4 재선포 → 2단 전 구간 → 3단 해금 + 차액
{ const roll0 = ds.modRoll, m0 = G.abyssModsOf(ds, 4);
  p.gold = 5000; ds.outer.gateBroken = true;
  ok(G.resetDemonSiege(p), '새 공성 선포');
  ok(ds.modRoll === roll0 + 1 && ds.cycleMinTier === 0 && ds.firstWeekTier === 1, '재선포: modRoll+1·주기 0·첫 보상 단 유지');
  const m1 = G.abyssModsOf(ds, 4);
  ok(m0.bless[0] !== m1.bless[0] && m0.curses[0] !== m1.curses[0], '재선포마다 축복·첫 저주가 직전과 다름');
  G.clearDemonWing(p, 'east', 2); G.clearDemonInner(p, 0, 2);
  const r = G.clearDemonThrone(p, 0, 200, 2);
  ok(r.effective === 2 && r.unlocked === 3 && ds.tier === 3, '2단 전 구간 → 3단 해금');
  ok(r.weekFirst && r.weekFirst.from === 1 && r.weekFirst.to === 2, '같은 주 2단 첫 토벌은 차액(1→2)'); }
// 5 던전 안 단수 변경 차단 · siegeAction
{ ok(G.siegeAction('tier:1') && ds.tier === 1, '야영지 단추로 1단');
  p.caveId = 'x'; ok(!G.setDemonSiegeTier(p, 2) && ds.tier === 1, '던전 안에선 못 바꿈'); delete p.caveId; }
// 6 변주 뽑기: 결정론·단별 개수·계통
{ const a = G.abyssModsOf(ds, 5), b = G.abyssModsOf(ds, 5), W = D.DEMON_WEEKLY_MODS, grp = k => W.curses.find(c => c.key === k).group;
  ok(JSON.stringify(a) === JSON.stringify(b), '같은 주·같은 회전이면 같은 조합');
  ok([1, 2, 3, 4, 5].map(t => G.abyssModsOf(ds, t).curses.length).join() === '0,1,1,2,2', '저주 수 0·1·1·2·2');
  ok([1, 2, 3, 4, 5].every(t => G.abyssModsOf(ds, t).bless.length === 1), '축복은 늘 1');
  let clash = 0; for (let r = 0; r < 40; r++) { const m = G.abyssModsOf({ ...ds, modRoll: r }, 5); if (grp(m.curses[0]) === grp(m.curses[1])) clash++; }
  ok(clash === 0, '4~5단 두 저주는 다른 계통');
  ok(a.blessMul === 1.3 && a.curseMul === 1.25 && G.abyssModsOf(ds, 3).curseMul === 1.25, '5단 축복 ×1.30·저주 ×1.25, 3단 저주 ×1.25'); }
// 7 주간 초기화
{ ds.cycleWeek = 'old'; G.siegeState(p);
  ok(ds.modRoll === 0 && ds.firstWeekTier === 0 && ds.cycleMinTier === 0 && ds.maxTier === 3, '월요일: 회전·첫 보상·주기 0, 열린 단은 그대로'); }
// 8 저장 왕복
{ const s = JSON.parse(JSON.stringify(p.demonSiege)), c = G.cleanDemonSiege(s);
  ok(c.maxTier === 3 && c.tierClears[2] === 2 && c.tierBestSec[2] === 200, '저장 왕복 ' + JSON.stringify(c.tierClears)); }
print(fails ? 'v249a-abyss-state 실패 ' + fails : 'v249a-abyss-state 통과 · 단언 ' + n + '개');
if (fails) throw Error('fail');
