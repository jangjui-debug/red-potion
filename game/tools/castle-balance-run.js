// game/에서 jsc tools/castle-balance-run.js -- . A,D 1,2,3,4,5 10   (변형 이름들, 단계들, 시드 수)
// 새 성 시험판 침공 밸런스 재기(10부). 검사가 아니라 측정 도구다 — 단계마다 시드 1..N 을 돌려 막은 횟수·평균 시간·처치·물약·자폭 수를 찍는다.
// A = 지금 배치표 그대로. B = A + 포대가 폭탄병 먼저. C = 10부 1차 7개, D = C + 2차 5개 — 둘 다 v2.37f 부터 배치표에 들어가 있어 A와 같다(옛 값과 견줄 때는 git 의 v2.37d 배치표로 돌린다).
globalThis.window = globalThis; load(arguments[0] + '/js/castle_layouts.js'); load(arguments[0] + '/js/castle_lab.js');
const L0 = CASTLE_LAYOUTS.rect46x36, clone = o => JSON.parse(JSON.stringify(o));
function variant(name) {
  const L = clone(L0);
  if (name !== 'A') L.raids.towerFirst = 'breacher';
  if (name === 'C' || name === 'D') {
    L.enemyRoles.breacher.suicideDmg = 120; L.raids.suicideSplash = .15;
    L.wall.keepGateHp = [240, 330, 440, 560, 700]; L.wall.gateHp = [360, 490, 650, 820, 1000]; L.wall.palisadeHp = [0, 0, 240, 440, 660];
    L.raids.timing.burstRatio = .25;
    const w = L.raids[5].waves, set = (g, b) => { const d = g.mix.breacher - b; g.mix.breacher = b; g.mix.swarm = +(g.mix.swarm + d).toFixed(4); };
    set(w[0].groups[0], .10); set(w[0].groups[1], .08); set(w[2].groups[2], .10); set(w[3].groups[0], .05); set(w[3].groups[1], .05);
  }
  if (name === 'D') { L.allies.guards = [6, 8, 11, 14, 18]; L.allies.guardHp = 170; L.wall.towerRange = [.10, .15, .22, .28, .35]; L.enemyRoles.breacher.spdMul = 1.10; L.enemyRoles.boss.hpMul5 = 65; L.enemyRoles.boss.slamDmg5 = 320; }
  return L;
}
const names = arguments[1].split(','), lvs = arguments[2].split(',').map(Number), seeds = +arguments[3];
for (const nm of names) { const L = variant(nm);
  for (const lv of lvs) { let held = 0, T = 0, P = 0, K = 0, tot = 0, S = 0, res = {};
    for (let seed = 1; seed <= seeds; seed++) { const s = CastleLab.createSim(L, { raid: true, lv, seed, allies: true }); let n = 0; while (!s.stats.result && n < 20 * 500) { s.step(.05); n++; }
      const r = s.stats.result || { type: 'timeout', time: s.stats.time }; res[r.type] = (res[r.type] || 0) + 1; if (r.type === 'held') held++; T += r.time; P += s.stats.potions; K += s.stats.killed; tot = s.raidInfo().total; S += s.stats.suicides; }
    print(nm, 'lv' + lv, '막음 ' + held + '/' + seeds, JSON.stringify(res), '평균 ' + (T / seeds).toFixed(0) + '초', '처치 ' + (K / seeds).toFixed(0) + '/' + tot, '물약 ' + (P / seeds).toFixed(0), '자폭 ' + (S / seeds).toFixed(1)); } }
