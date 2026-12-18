// game/에서 jsc tools/v248d-retaliation-autohunt.js -- .
// v2.48d 36부 작업 4: 야영지 자동 공성 중 보복 대기면 채비 뒤 본성으로 귀환 → 역침공을 막고 → 야영지로 돌아가 다음 공성 판. 3번째 파티는 약한 문으로.
const root = arguments[0] || '.', originalLoad = load, dt = 1/30;
globalThis.withNewCastle = true;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.T = { NC, ncRallyPoint, ncRallyGate };window.GAME = {'));
};
{ const he = readFile(root + '/tools/headless-engine.js').replace("localStorage.setItem('redpotion.fieldHorde','0');", "localStorage.setItem('redpotion.fieldHorde','1');"); (0, eval)('const root = ' + JSON.stringify(root) + ';' + he); }   // 물량 모드(기본)로 읽는다
{ const gid = document.getElementById; document.getElementById = id => { const e = gid.call(document, id); if (e && e.style && !e.style.setProperty) e.style.setProperty = () => {}; return e; }; }
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; print('FAIL ' + m); } };
localStorage.setItem('redpotion.fieldHorde', '1');
const G = GAME, D = DATA;
G.newGame('knight', 'male'); G.unlockStage(2, true);
const q = G.S.p; if (q.prologue) q.prologue.done = true; q.lv = 65; q.twoOptions = { ...(q.twoOptions || {}), enabled: true, combo: true };
for (const id of ['iron_ridge', 'siege_camp', 'basin']) Object.assign(q.regions[id], { open: true, arrived: true, campFound: true });
G.dev.moveRegion('siege_camp', false, true, D.WORLD_REGIONS.siege_camp.camp); for (let i = 0; i < 3; i++) G.update(dt);
const ds = G.siegeState(); ds.outer.gateBroken = true; ds.outer.firstEver = true;
q.inv.red = 500; q.inv.orange = 80; q.atk = (q.atk || 50) * 8; q.maxhp = q.hp = Math.max(q.maxhp, 20000); q.gold = 50000;
ds.retaliation.gauge = 2; G.addSiegeRetaliation(q, 1);
ok(ds.retaliation.armed, '보복 대기');
ok(G.dispatch({ type: 'autoHunt', actorId: q.id, op: 'start', route: 'sweep', homeRed: 5 }), '야영지에서 자동 사냥');
let sawDefend = false, sawBasin = false, sawRetal = false, backCamp = false, inCaveAfter = false, fell = 0, result = null, t0 = -1;
for (let i = 0; i < 30 * 60 * 12; i++) {
  G.update(dt);
  if (q.hp < q.maxhp * .25) q.hp = q.maxhp;
  if (q.dead || q.hp <= 0) fell++;
  const s = q.autoHunt, st = NCInvasion.state(G.S.world);
  if (s?.phase === 'defend') sawDefend = true;
  if (sawDefend && G.S.region === 1) sawBasin = true;
  if (st.retaliation) { sawRetal = true; if (st.phase === 'warn') NCInvasion.startNow(G.S.world); }
  if (st.retaliation && st.phase === 'fight' && HordeTrial.twoActive(q, G.S.world)) globalThis._tg = (globalThis._tg | 0) + 1;   // v2.48j 38부: 분지에서도 두 단추로 싼다
  if (st.retaliation && T.NC.def.raid) globalThis._sp = Math.max(globalThis._sp | 0, T.NC.def.raid.spawned);
  if (sawRetal && !st.retaliation && result == null) { result = { wins: ds.retaliation.wins, losses: ds.retaliation.losses }; t0 = i; }
  if (result && G.S.region === 'siege_camp') backCamp = true;
  if (backCamp && G.S.world.horde?.cave) { inCaveAfter = true; break; }
}
print('  defend ' + sawDefend + ' basin ' + sawBasin + ' retal ' + sawRetal + ' result ' + JSON.stringify(result) + ' back ' + backCamp + ' cave ' + inCaveAfter + ' fell ' + fell + ' stats ' + JSON.stringify(q.autoHunt?.stats?.defends));
ok(sawDefend && sawBasin, '채비 뒤 본성으로 귀환');
ok(sawRetal && result, '보복 역침공을 치름');
ok((globalThis._tg | 0) > 30, 'v2.48j 분지 보복전에서 두 단추가 켜진 채 싸운다 ' + globalThis._tg);
ok((globalThis._sp | 0) === 138, '들판 몹이 많아도 보복군 138이 다 나옴(잠든 먼 몹은 상한에서 뺌) ' + globalThis._sp);
ok(!ds.retaliation.armed, '보복 대기 풀림');
ok(backCamp, '야영지로 돌아옴');
ok(inCaveAfter, '다음 공성 판에 들어감');
// 3번째 파티는 약한 문
{ const st = NCInvasion.state(G.S.world); st.phase = 'fight'; st.attack = ['east', 'north']; st.retaliation = true; NCDefense.ensure(st, T.NC.def);
  st.gates.east.hp = T.NC.def.gates.east.hpMax * .9; st.gates.north.hp = T.NC.def.gates.north.hpMax * .3;
  const gs = [0, 1, 2, 3].map(r => T.ncRallyGate(st, r)); st.phase = 'idle'; st.retaliation = false; st.attack = [];
  ok(gs[0] === 'east' && gs[1] === 'north' && gs[2] === 'north' && gs[3] === 'north', '파티 1·2는 두 문, 3번째부터 체력 낮은 문 ' + gs); }
  /* && gs[1] === 'north' && gs[2] === 'north', */
print(fails ? 'v248d-retaliation-autohunt 실패 ' + fails : 'v248d-retaliation-autohunt 통과 · 단언 ' + n + '개');
if (fails) throw Error('fail');
