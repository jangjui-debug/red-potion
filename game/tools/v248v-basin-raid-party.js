// game/에서 jsc tools/v248v-basin-raid-party.js -- .
// v2.48v 38부 작업 2·3: 새 성 침공·보복 중 싸우지 않던 들판 무리는 잠들고(침공군 합쳐 150 안), 4인 동행도 침공군(ncRaid)을 친다. 새 성 1단계 분지에도 동행.
const root = arguments[0] || '.', originalLoad = load, dt = 1/30;
globalThis.withNewCastle = true;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.T = { NC };window.GAME = {'));
};
{ const he = readFile(root + '/tools/headless-engine.js').replace("localStorage.setItem('redpotion.fieldHorde','0');", "localStorage.setItem('redpotion.fieldHorde','1');"); (0, eval)('const root = ' + JSON.stringify(root) + ';' + he); }
{ const gid = document.getElementById; document.getElementById = id => { const e = gid.call(document, id); if (e && e.style && !e.style.setProperty) e.style.setProperty = () => {}; return e; }; }
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; print('FAIL ' + m); } };
localStorage.setItem('redpotion.fieldHorde', '1');
const G = GAME, NCI = NCInvasion, party4 = { enabled: true, order: 'follow', slots: [0, 1, 2, 3].map(id => ({ kind: 'resident', id })) };
const alive = () => G.S.mons.filter(m => !m.dead).length;
// 1 새 성 1단계 분지: 동행이 나온다
{ G.newGame('knight', 'male'); const p = G.S.p, h = G.S.world.fieldHorde; if (p.prologue) p.prologue.done = true;
  ok(T.NC.on && G.S.stage === 1 && h && !h.layoutVersion && h.partyField, '새 성 1단계 분지에 동행 표시');
  p.fieldParty = JSON.parse(JSON.stringify(party4)); const g0 = h.groups[0]; p.x = g0.x - 8; p.y = g0.y;
  for (let i = 0; i < 90; i++) G.update(dt);
  ok(h.party.filter(a => a.ownerId === p.id).length === 4, '1단계 분지에서도 4인 동행 ' + h.party.length); }
// 2·3 보복전: 들판 무리 잠자기 + 동료가 침공군을 친다. 동행이 있을 때와 없을 때 침공군이 받은 피해를 견준다.
function retal(withParty) {
  G.newGame('knight', 'male'); G.unlockStage(2, true);
  const p = G.S.p, w = G.S.world, h = w.fieldHorde; if (p.prologue) p.prologue.done = true;
  p.lv = 65; p.inv.red = 900; p.maxhp = p.hp = 50000; p.atk = 1; p.twoOptions = { ...(p.twoOptions || {}), enabled: false };
  p.fieldParty = withParty ? JSON.parse(JSON.stringify(party4)) : { enabled: false, slots: [] };
  const g0 = h.groups.find(g => g.type === 'camp') || h.groups[0]; p.x = g0.x - 10; p.y = g0.y;
  for (let i = 0; i < 60; i++) G.update(dt);
  const awakeBefore = h.groups.filter(g => !g.asleep).length;
  ok(NCI.beginRetaliation(w, ['east', 'south'], {}, 1), '보복 예고');
  NCI.startNow(w); for (let i = 0; i < 6; i++) G.update(dt);
  ok(NCI.state(w).phase === 'fight', '보복 전투');
  const idleAwake = h.groups.filter(g => !g.asleep && g.state !== 'chase').length;
  let peak = 0, dealt = 0; const seen = new Map();
  for (let i = 0; i < 30 * 25; i++) {
    const foe = G.S.mons.find(m => m.ncRaid && !m.dead);
    if (foe) { p.x = foe.x - 1.5; p.y = foe.y; p.target = null; }
    p.hp = p.maxhp; G.update(dt);
    for (const m of G.S.mons) if (m.ncRaid) { const was = seen.has(m) ? seen.get(m) : m.hp; if (m.hp < was) dealt += was - Math.max(0, m.hp); seen.set(m, Math.max(0, m.hp)); }
    peak = Math.max(peak, alive());
    if (NCI.state(w).phase !== 'fight') break;
  globalThis._fr = i; }
  const mine = h.party.filter(a => a.ownerId === p.id).length;
  NCI.finish?.(w, 'cancel'); for (let i = 0; i < 6; i++) G.update(dt);
  return { fr: globalThis._fr, seen: seen.size, spawned: T.NC.def.raid?.spawned, res: T.NC.def.raid?.result, allyHits: h.party.map(a=>a.kills||0), awakeBefore, idleAwake, peak, dealt: Math.round(dealt), mine, after: h.groups.filter(g => !g.asleep).length };
}
const a = retal(true), b = retal(false);
print('  동행 ' + JSON.stringify(a) + '\n  혼자 ' + JSON.stringify(b));
ok(a.idleAwake === 0, '보복 중 싸우지 않던 들판 무리는 잠듦 ' + a.idleAwake + '/' + a.awakeBefore);
ok(a.peak <= 150 && b.peak <= 150, '동시 활성 150 이하 ' + a.peak + '·' + b.peak);
ok(a.mine === 4, '보복전에도 동행 4명');
ok(a.dealt > b.dealt * 1.3, '동행이 침공군에 피해를 보탬 ' + a.dealt + ' > ' + b.dealt);
print(fails ? 'v248v-basin-raid-party 실패 ' + fails : 'v248v-basin-raid-party 통과 · 단언 ' + n + '개');
if (fails) throw Error('fail');
