// v2.40c 새 성 방어 구조물(17부 작업 3) 검사: 성문 4곳 체력 · 목책 4곳 · 포대 8자리(문마다 2곳) · 발사 · 길 막힘 0건 · 저장.
// 사용: game/에서 jsc tools/v240c-nc-defense.js -- .
const root = arguments[0] || '.', originalLoad = load;
globalThis.withNewCastle = true;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.T = { findPath, walkable, NC };window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
let fails = 0; const check = (ok, msg, extra) => { if (!ok) { fails++; print('FAIL ' + msg + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); } };
Math.random = rng(2403);
GAME.newGame('knight', 'male'); GAME.unlockStage(2, true);
const NC = T.NC, D = NCDefense, P = NC.def, W = GAME.S.world, st = NCInvasion.state(W);
check(NC.on && P, '새 성이 켜지면 자리 표가 생긴다');
// 1. 성문 4곳 체력
const gates = D.ensure(st, P);
check(D.GATES.every(g => gates[g].hp === P.gates[g].hpMax && P.gates[g].hpMax >= 500), '성문 4곳 체력 가득', D.GATES.map(g => gates[g].hp));
check(D.GATES.every(g => P.gates[g].cells.length >= 2 && P.gates[g].cells.every(([x, y]) => T.walkable(x + .5, y + .5))), '성문 칸은 평소 걸을 수 있다');
// 2. 목책 4곳: 문 밖 길목에 칸이 있고, 평소엔 열려 있다
check(D.GATES.every(g => P.gates[g].palCells.length >= 2), '문 앞 목책 칸 4곳', D.GATES.map(g => P.gates[g].palCells.length));
check(D.GATES.every(g => P.gates[g].palCells.every(([x, y]) => T.walkable(x + .5, y + .5))), '목책 길목은 평소 걸을 수 있다');
// 3. 포대 8자리: 문마다 2곳, 문 밖 모이는 자리가 사거리 안
const turrets = D.GATES.flatMap(g => P.gates[g].turrets);
check(turrets.length === 8 && D.GATES.every(g => P.gates[g].turrets.length === 2), '포대 8자리(문마다 2곳)', D.GATES.map(g => P.gates[g].turrets.length));
for (const g of D.GATES) { const d = P.gates[g]; for (const t of d.turrets) { const far = Math.hypot(t.x - d.out[0], t.y - d.out[1]), mid = Math.hypot(t.x - (d.x + d.dir[0] * 4), t.y - (d.y + d.dir[1] * 4)); check(mid <= t.range, g + ' 포대 ' + t.slot + ' 가 문 앞 길목을 덮는다', [mid.toFixed(1), t.range]); check(far <= t.range + 4, g + ' 포대 ' + t.slot + ' 사거리와 모이는 자리', [far.toFixed(1), t.range]); } }
// 4. 길 막힘 0건: 네 성문 밖 자리 ↔ 내성문 앞
const walk = (x, y) => T.walkable(x, y) && !D.barrierAt(st, P, x, y);
check(D.GATES.every(g => T.walkable(...P.gates[g].out)), '모이는 자리는 걸을 수 있는 들판', D.GATES.filter(g => !T.walkable(...P.gates[g].out)));
check(D.pathCheck(P, walk).length === 0, '길 막힘 0건(평소)', D.pathCheck(P, walk));
// 5. 발사: 문 앞 길목에 선 적을 그 문의 두 포대가 쏜다. 다른 문 포대는 쏘지 않는다.
for (const g of D.GATES) {
  const d = P.gates[g]; for (const t of turrets) { t.cd = 0; t.fired = 0; }
  const foe = { x: d.x + d.dir[0] * 4, y: d.y + d.dir[1] * 4 }, hits = [];
  D.tick(st, P, .1, { targets: [foe], fire: (t, m) => hits.push(t.slot) });
  check(hits.length === 2 && d.turrets.every(t => hits.includes(t.slot)), g + ' 문 포대 2곳 발사', hits);
  let n = 0; for (let i = 0; i < 300; i++) n += D.tick(st, P, .1, { targets: [foe], fire() {} });
  st.boostGate = g; for (const t of turrets) t.cd = 0; let nb = 0; for (let i = 0; i < 300; i++) nb += D.tick(st, P, .1, { targets: [foe], fire() {} }); st.boostGate = null;
  check(n >= 16 && nb >= n * 1.7, g + ' 30초 발사 수와 [포대] 2배', [n, nb]);
}
check(D.tick(st, P, 1, { targets: [] }) === 0, '적이 없으면 쏘지 않는다');
// 6. 목책 세우기: 그 문만 막히고, 부수면 다시 열린다
for (const g of D.GATES) {
  check(D.raisePalisade(st, P, g) && !D.raisePalisade(st, P, g), g + ' 목책 세우기(두 번은 안 됨)');
  check(D.pathCheck(P, walk).join() === g, g + ' 목책을 세우면 그 문만 막힌다', D.pathCheck(P, walk));
  D.hitPalisade(st, P, g, 300); check(st.gates[g].pal.up && st.gates[g].pal.hp === P.gates[g].palMax - 300, g + ' 목책 피해');
  D.hitPalisade(st, P, g, 9999); check(!st.gates[g].pal.up && D.pathCheck(P, walk).length === 0, g + ' 목책이 부서지면 길이 열린다');
}
// 7. 닫힌 성문은 체력이 남은 동안 막고, 뚫리면 열린다
{ const closed = ['west'], w2 = (x, y) => T.walkable(x, y) && !D.barrierAt(st, P, x, y, closed);
  check(D.pathCheck(P, w2).join() === 'west', '닫은 서문만 막힘', D.pathCheck(P, w2));
  check(D.hitGate(st, P, 'west', 400) === P.gates.west.hpMax - 400, '성문 피해');
  D.hitGate(st, P, 'west', 99999); check(st.gates.west.hp === 0 && D.pathCheck(P, w2).length === 0, '뚫린 문은 지나간다'); }
// 8. 저장: 문 체력이 남고, 상한을 넘는 값·깨진 값은 바로잡는다
{ D.hitGate(st, P, 'east', 250); D.raisePalisade(st, P, 'north');
  const saved = JSON.parse(JSON.stringify(NCInvasion.save(W))), w3 = {}; NCInvasion.load(w3, saved); const g3 = D.ensure(w3.ncInvasion, P);
  check(g3.east.hp === P.gates.east.hpMax - 250 && g3.west.hp === 0 && g3.north.pal.up && g3.north.pal.hp === P.gates.north.palMax, '저장·불러오기 뒤 문·목책 체력', g3);
  const w4 = {}; NCInvasion.load(w4, Object.assign({}, saved, { gates: { east: { hp: 1e9 }, west: 'x', north: { hp: -5, pal: { up: true, hp: 0 } } } })); const g4 = D.ensure(w4.ncInvasion, P);
  check(g4.east.hp === P.gates.east.hpMax && g4.west.hp === P.gates.west.hpMax && g4.north.hp === 0 && !g4.north.pal.up && g4.south.hp === P.gates.south.hpMax, '깨진 저장 바로잡기', g4);
  D.repair(st, P); D.dropPalisade(st, P, 'north'); check(D.GATES.every(g => st.gates[g].hp === P.gates[g].hpMax), '일괄 수리'); }
// 9. 본게임 창구와 실림 순서
{ const v = GAME.ncDefense(), html = readFile(root + '/index.html');
  check(v && v.blocked.length === 0 && Object.keys(v.gates).length === 4, 'GAME.ncDefense()', v && v.blocked);
  check(html.indexOf('js/nc_defense.js') > html.indexOf('js/nc_invasion.js') && html.indexOf('js/nc_defense.js') < html.indexOf('js/game.js'), 'index.html 실림 순서'); }
// 10. 물결 표(작업 4): 단계별 마릿수, 양문 60%, 문마다 제 종족만, 세 무리
{ const N = NCInvasion, r = rng(7);
  for (let s = 1; s <= 5; s++) for (const g of D.GATES) {
    const w = D.waveFor(g, s, 1, r), kinds = new Set(D.W.mix[g].map(q => q[0]));
    check(w.length === D.W.total[s - 1] && w.every(q => kinds.has(q.kind) && N.gateOfKind(q.kind) === g), g + ' ' + s + '단계 물결 ' + w.length + '마리·제 종족', [...new Set(w.map(q => q.kind))]);
    check(w.every((q, i) => !i || q.at >= w[i - 1].at) && w[w.length - 1].at < 60, g + ' ' + s + '단계 60초 안에 다 나온다', w[w.length - 1].at);
  }
  check(D.waveFor('east', 5, .6, r).length === 54, '양문이면 문마다 60%(5단계 54마리)');
  // 11. 한 판 굴리기: 몹이 문 밖 → 목책 → 성문 → 내성문 순서로 가고, 다 잡으면 이긴다
  const w = {}, s2 = N.state(w); D.ensure(s2, P); s2.attack = ['east']; s2.phase = 'fight'; s2.defenseScore = 0;
  const R = D.startRaid(P, s2, rng(9)), mobs = []; let peak = 0;
  check(R.total === 36 && R.stage === 1, '1단계 동문 36마리', [R.total, R.stage]);
  for (let t = 0; t < 400 && !R.result; t++) {
    D.raidTick(P, .1, { alive: mobs.filter(m => !m.dead).length, raiders: mobs.filter(m => !m.dead).length, spawn: (kind, gate, at) => mobs.push({ kind, ncRaid: gate, x: at[0], y: at[1] }) });
    peak = Math.max(peak, mobs.filter(m => !m.dead).length);
    if (t === 350) for (const m of mobs) m.dead = true;
  }
  check(mobs.length === 36 && mobs.every(m => T.walkable(m.x, m.y)), '36마리가 걸을 수 있는 칸에 나온다', mobs.filter(m => !T.walkable(m.x, m.y)).length);
  D.raidTick(P, .1, { alive: 0, raiders: 0, spawn() {} });
  check(R.result === 'win', '다 잡으면 승리', R.result);
  // 상한: 지도에 150마리가 있으면 내보내기를 미룬다
  { const R2 = D.startRaid(P, s2, rng(9)); let n = 0; for (let t = 0; t < 100; t++) D.raidTick(P, .1, { alive: 150, raiders: 1, spawn() { n++; } }); check(n === 0 && R2.queue.length === 36, '몹 상한 150에서는 기다린다', n); }
  // 걷는 순서
  const m = { ncRaid: 'west', x: P.gates.west.out[0] - 3, y: P.gates.west.out[1] }, seen = []; let guard = 0;
  D.raisePalisade(s2, P, 'west');
  while (guard++ < 4000) {
    const goal = D.raiderGoal(s2, P, m); const k = goal.hit || (goal.breach ? 'breach' : goal.path ? 'path' : 'go'); if (seen[seen.length - 1] !== k) seen.push(k);
    if (goal.breach) break;
    if (goal.hit === 'palisade') D.hitPalisade(s2, P, 'west', 40); else if (goal.hit === 'gate') D.hitGate(s2, P, 'west', 40);
    else { const to = goal.go || goal.path, dd = Math.hypot(to[0] - m.x, to[1] - m.y) || 1, st3 = Math.min(dd, .3); m.x += (to[0] - m.x) / dd * st3; m.y += (to[1] - m.y) / dd * st3; }
  }
  check(seen.join() === 'go,palisade,go,gate,go,path,breach', '침공군 순서: 모임 → 목책 → 성문 → 내성문', seen);
  D.repair(s2, P); P.raid = null; }
// 12. v2.40e 집결: '성 방어' 목적은 예고부터, 나머지는 [집결]이나 문 체력 절반 아래에서 부른다
{ const api = GAME.huntApi(), p = GAME.S.p; D.repair(st, P); const keep = p.autoHunt;
  st.phase = 'idle'; st.attack = []; check(api.rallyPoint(p) === null, '평소엔 집결 자리 없음');
  st.phase = 'warn'; st.attack = ['east']; st.rally = false; p.autoHunt = { aim: 'xp' };
  check(api.rallyPoint(p) === null, '다른 목적은 예고만으로는 안 부른다');
  p.autoHunt.aim = 'defend'; const r1 = api.rallyPoint(p);
  check(r1 && r1.gate === 'east' && T.walkable(r1.x, r1.y) && Math.hypot(r1.x - P.gates.east.x, r1.y - P.gates.east.y) < 8, "'성 방어' 목적은 예고부터 공격받는 문에 선다", r1);
  p.autoHunt.aim = 'xp'; st.rally = true; check(!!api.rallyPoint(p) && api.invading() >= 1, '[집결]을 누르면 모두 부른다');
  st.rally = false; D.hitGate(st, P, 'east', P.gates.east.hpMax * .6); check(!!api.rallyPoint(p), '문 체력이 절반 아래면 부른다');
  p.cls0 = p.cls; const melee = api.rallyPoint({ ...p, cls: 'knight', autoHunt: { aim: 'defend' } }), far = api.rallyPoint({ ...p, cls: 'archer', autoHunt: { aim: 'defend' } });
  check(melee && far, '근접·원거리 자리');
  D.repair(st, P); st.phase = 'idle'; st.attack = []; p.autoHunt = keep; }
// 13. v2.40h 결과: 뚫린 문은 임시 문짝(절반)으로 닫히고 수리를 기다린다. 안 뚫린 문은 그냥 고쳐진다
{ D.repair(st, P); D.hitGate(st, P, 'east', 9e9); D.hitGate(st, P, 'north', 100);
  const br = D.settle(st, P);
  check(br.join() === 'east' && st.gates.east.broken && st.gates.east.hp === Math.round(P.gates.east.hpMax * D.W.tempDoor) && st.gates.north.hp === P.gates.north.hpMax && !st.gates.north.broken, '뚫린 문만 임시 문짝', [br, st.gates.east, st.gates.north.hp]);
  D.ensure(st, P); check(D.brokenGates(st, P).join() === 'east', '다시 읽어도 뚫림 표시가 남는다');
  D.hitGate(st, P, 'east', 10); D.settle(st, P); check(st.gates.east.broken && st.gates.east.hp >= Math.round(P.gates.east.hpMax * D.W.tempDoor) - 10, '수리 전에는 다음 판 뒤에도 임시 문짝');
  D.repair(st, P); check(!D.brokenGates(st, P).length && st.gates.east.hp === P.gates.east.hpMax, '수리하면 원상 복구');
  check(D.W.reward.tokens === 2 && D.W.reward.gold === 150 && D.W.repairGold === 120 && D.W.loseTruce === 300, '보상·수리비 값'); }
// 14. v2.40m 서문 안쪽 자리는 걸을 수 있는 칸, 목책·성문 너머 상대는 못 쫓는다
{ D.repair(st, P); for (const g of D.GATES) check(T.walkable(P.gates[g].inside[0], P.gates[g].inside[1]), g + ' 문 안쪽 자리가 열린 칸', P.gates[g].inside);
  const e = P.gates.east, at = k => ({ x: e.x + e.dir[0] * k, y: e.y + e.dir[1] * k }), palK = (e.pal[0] - e.x) * e.dir[0] + (e.pal[1] - e.y) * e.dir[1];
  const m = { ncRaid: 'east', ncLeg: 1, ...at(palK + 2) };
  D.raisePalisade(st, P, 'east');
  check(!D.canChase(st, P, m, at(palK - 1)) && D.canChase(st, P, m, at(palK + 3)), '목책 너머 상대는 못 쫓고 같은 쪽 상대는 쫓는다');
  D.dropPalisade(st, P, 'east'); m.ncLeg = 2; Object.assign(m, at(1.5));
  check(!D.canChase(st, P, m, at(-2)) && D.canChase(st, P, m, at(2.5)), '닫힌 성문 너머 상대는 못 쫓는다');
  D.hitGate(st, P, 'east', 9e9); check(D.canChase(st, P, m, at(-2)), '뚫린 문은 쫓아 들어간다'); D.repair(st, P); }
// 15. v2.40r 접어 두기와 뒷정리: 공격 문 95점·휴전 0초·점수 그대로, mend 는 멀쩡한 값을 바꾸지 않는다
{ D.repair(st, P); const o = st.gates; o.east.hp = P.gates.east.hpMax - 250; o.west.broken = true; o.west.hp = 200; o.north.hp = 0; o.north.broken = false; D.raisePalisade(st, P, 'south');
  D.mend(st, P);
  check(o.east.hp === P.gates.east.hpMax - 250 && !o.east.broken, 'mend: 부분 피해 문은 그대로', o.east);
  check(o.west.hp === 200 && o.west.broken, 'mend: 깎인 임시 문짝은 그대로', o.west);
  check(o.north.broken && o.north.hp === Math.round(P.gates.north.hpMax * D.W.tempDoor), 'mend: 체력 0인데 표시 없는 문만 임시 문짝', o.north);
  check(!o.south.pal.up, 'mend: 목책은 내린다');
  const sc = st.defenseScore, ws = st.winStreak; st.phase = 'fight'; st.attack = ['east']; st.threat.east = 100; NCInvasion.shelve(W);
  check(st.phase === 'idle' && st.threat.east === NCInvasion.C.restore && st.truceRemainSec === 0 && st.defenseScore === sc && st.winStreak === ws && !st.attack.length, 'shelve: 95점·휴전 0초·점수 그대로', [st.phase, st.threat.east, st.truceRemainSec]);
  st.threat.east = 0; for (const g of D.GATES) { o[g].broken = false; } D.repair(st, P); }
print(fails ? 'FAIL ' + fails + '건' : 'v240c-nc-defense 통과 · 성문 4 · 목책 4 · 포대 8 · 길 막힘 0건 · 포대 ' + turrets.map(t => t.slot + ':' + t.type).join(' '));
