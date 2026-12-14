// jsc tools/v210h-order.js -- .
// v2.10h 파티 지시 "여기 지켜 ↔ 따라와": 전환·자리 지키기·18칸 자동 복귀·성안 복귀·저장/불러오기·옛 저장·잘못된 dispatch 거절.
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
const G = GAME, D = DATA, O = D.ADVENTURER.order;
let assertions = 0;
const check = (ok, msg) => { assertions++; if (!ok) throw Error('FAIL: ' + msg); };
const send = (type, fields = {}) => { const a = { type, ...fields }; JSON.stringify(a); return G.dispatch(a); };
const run = n => { for (let i = 0; i < n; i++) G.update(0.05); };
for (const cls of ['knight', 'crossbow', 'wizard']) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde', '1'); localStorage.setItem('rp_guide_skip', '1');
  engineStart(cls, 'male', { seed: 2101, defaultField: true });
  send('firstField'); send('fieldStageNext');
  let w = G.S.world, p = w.localActor;
  for (const k in D.NESTS) G.nestSt(k).peace = 3600;
  check(O.radius === 3.5 && O.leash === 18, '지시 수치 표');
  // 동행이 없으면 거절
  p.x = D.FIELD1.town.x1 + 10; p.y = D.FIELD1.center + .5; run(2);
  check(!send('fieldParty', { op: 'order', actorId: p.id }) && p.fieldParty?.order !== 'hold', cls + ' 동행 0명이면 여기 지켜 거절');
  check(send('fieldParty', { op: 'devAdventurers', actorId: p.id }), cls + ' 모험가 4인 편성');
  const h = w.fieldHorde; run(40);
  check(h.party.length === 4, cls + ' 파티 4명 들판에 나옴');
  check(!send('fieldParty', { op: 'order', order: 'nope', actorId: p.id }), '잘못된 지시 거절');
  // 여기 지켜
  const hx = p.x, hy = p.y;
  check(send('fieldParty', { op: 'order', actorId: p.id }) && p.fieldParty.order === 'hold', cls + ' 여기 지켜 켜기');
  check(Math.abs(p.fieldParty.holdAt.x - hx) < 1e-9 && Math.abs(p.fieldParty.holdAt.y - hy) < 1e-9, '누른 자리가 기준');
  // 주인공이 10칸 떠나도 파티는 자리를 지킨다
  p.x = hx + 10; run(60);
  const far = Math.max(...h.party.map(a => Math.hypot(a.x - hx, a.y - hy)));
  check(far <= O.radius + 2.5, cls + ' 파티가 자리를 지킴 (가장 먼 동료 ' + far.toFixed(2) + '칸)');
  check(h.party.every(a => Math.hypot(a.x - p.x, a.y - p.y) > 4), '주인공을 따라오지 않음');
  check(p.fieldParty.order === 'hold', '10칸에서는 유지');
  // 저장·불러오기
  G.saveGame();
  const saved = JSON.parse(JSON.stringify(G.readSave()));
  check(G.loadGame(), '불러오기'); w = G.S.world; p = w.localActor;
  check(p.fieldParty.order === 'hold' && Math.abs(p.fieldParty.holdAt.x - hx) < .02, cls + ' 지시가 저장·복원됨');
  run(20);
  const h2 = w.fieldHorde;
  check(h2.party.length === 4 && h2.party.every(a => Math.hypot(a.x - hx, a.y - hy) <= O.radius + 2.5), '불러온 뒤에도 자리 지킴');
  // 18칸 밖으로 가면 저절로 따라와
  p.x = hx + O.leash + 1; run(3);
  check(p.fieldParty.order === 'follow' && !p.fieldParty.holdAt, cls + ' 18칸 밖이면 저절로 따라와');
  run(80);
  check(h2.party.every(a => Math.hypot(a.x - p.x, a.y - p.y) < 6), '다시 주인공 곁으로 모임');
  // 직접 따라와로 되돌리기 + 지정 지시
  check(send('fieldParty', { op: 'order', order: 'hold', actorId: p.id }) && p.fieldParty.order === 'hold', '지정: 여기 지켜');
  check(send('fieldParty', { op: 'order', actorId: p.id }) && p.fieldParty.order === 'follow', '다시 누르면 따라와');
  check(send('fieldParty', { op: 'order', order: 'follow', actorId: p.id }) && p.fieldParty.order === 'follow', '지정: 따라와(이미 따라와여도 통과)');
  // 성안에 들어가면 따라와로
  check(send('fieldParty', { op: 'order', order: 'hold', actorId: p.id }), '성 밖에서 다시 지켜');
  const door = G.wellDoor(); p.x = door.x; p.y = door.y; run(3);
  check(p.fieldParty.order === 'follow', cls + ' 성안에 들어가면 따라와로');
  check(!send('fieldParty', { op: 'order', order: 'hold', actorId: p.id }), '성안에서는 여기 지켜 거절');
  // 옛 저장(지시 칸 없음)과 망가진 저장은 따라와
  const old = JSON.parse(JSON.stringify(saved)); const walk = o => { if (o && typeof o === 'object') { if (o.fieldParty) { delete o.fieldParty.order; delete o.fieldParty.holdAt; } for (const k in o) walk(o[k]); } };
  walk(old);
  check(JSON.stringify(saved).includes('"order":"hold"') && !JSON.stringify(old).includes('"order":"hold"'), '저장에 지시 칸이 있고, 옛 저장 흉내에서는 없음');
  const bad = JSON.parse(JSON.stringify(saved)); const breakIt = o => { if (o && typeof o === 'object') { if (o.fieldParty?.holdAt) o.fieldParty.holdAt.x = 'x'; for (const k in o) breakIt(o[k]); } };
  breakIt(bad);
  const saveKey = [...localStorage.data.keys()].find(k => { try { return !!JSON.parse(localStorage.data.get(k)).fieldParty || JSON.stringify(JSON.parse(localStorage.data.get(k))).includes('"fieldParty"'); } catch (_) { return false; } });
  check(!!saveKey, '저장 칸 찾음');
  for (const [name, data] of [['옛 저장', old], ['망가진 자리', bad]]) {
    localStorage.setItem(saveKey, JSON.stringify(data));
    check(G.loadGame(), name + ' 불러오기');
    const q = G.S.world.localActor;
    check(q.fieldParty.order === 'follow' && !q.fieldParty.holdAt, cls + ' ' + name + '은 따라와로 열림');
    run(5);
    check(G.S.world.fieldHorde.party.length === 4, name + ' 뒤에도 파티 4명');
  }
}
print('PASS v2.10h 파티 지시 검사 통과 (단언 ' + assertions + '개)');
