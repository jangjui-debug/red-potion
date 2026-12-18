// game/에서 jsc tools/v248b-retaliation-raid.js -- .
// v2.48b 36부 작업 2: 마왕성 안에서는 안 터지고, 본성 들판에 서면 12초 예고로 2성문 보복 역침공(문당 68 + 대장 1), 승리 대보상, 패배·무시는 가볍게(보급 수레 1판 절반).
const root = arguments[0] || '.', originalLoad = load, dt = 1/30;
globalThis.withNewCastle = true;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.T = { NC, ncRaidEnd, ncRetaliationCheck, settleRetaliation, markSupplyCut };window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
{ const gid = document.getElementById; document.getElementById = id => { const e = gid.call(document, id); if (e && e.style && !e.style.setProperty) e.style.setProperty = () => {}; return e; }; }
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; print('FAIL ' + m); } };
const R = DATA.DEMON_RETALIATION, NCI = NCInvasion, NCD = NCDefense;
GAME.newGame('knight', 'male'); GAME.unlockStage(2, true);
const p = GAME.S.p; p.lv = 65;
// 1 편성
{ const P = { raid: null }, st = { defenseScore: 0, attack: ['west', 'south'], retaliation: true };
  const r = NCD.startRaid(P, st, Math.random), caps = r.queue.filter(q => q.captain), per = g => r.queue.filter(q => q.gate === g).length;
  ok(r.total === 138 && per('west') === 69 && per('south') === 69, '문당 68 + 대장 1 = 138 (' + r.total + ')');
  ok(caps.length === 2 && caps[0].kind !== caps[1].kind, '대장 둘 서로 다름');
  ok(r.queue.every(q => DATA.WASTE_MONSTERS[q.kind] || DATA.MONSTERS[q.kind]), '모든 종이 정의됨');
  ok(!r.queue.some(q => q.kind === 'hexBellringer'), '부하 부르는 원래 종지기는 안 씀');
  ok(!JSON.stringify(r.queue.map(q => q.kind)).match(/red|blood/i), '빨강 이름 없음'); }
// 2 대기: 날개 셋
const ds = GAME.siegeState(); ds.outer.gateBroken = true;
GAME.clearDemonWing(p, 'east'); GAME.clearDemonWing(p, 'north'); GAME.clearDemonWing(p, 'south');
ok(ds.retaliation.armed && ds.retaliation.gates.includes('west'), '3칸 대기, 서문 포함 ' + ds.retaliation.gates);
// 3 본성: 열기
ok(T.NC.on && T.NC.def, '새 성 켜짐');
for (let i = 0; i < 5; i++) GAME.update(dt);
let st = NCI.state(GAME.S.world);
ok(st.phase === 'warn' && st.retaliation && st.attack.length === 2, '본성에 서면 보복 예고 ' + st.phase + ' ' + st.retaliation);
ok(NCI.C.warn - st.phaseT <= R.warn + .5 && NCI.C.warn - st.phaseT > R.warn - 1, '예고 12초');
const field0 = GAME.S.mons.filter(m => !m.dead).length; GAME.S.mons.splice(0, GAME.S.mons.length);   // 들판 몹을 치워 내보내기 상한(150)에 막히지 않게
ok(NCI.startNow(GAME.S.world), '즉시 개전 (들판 몹 ' + field0 + ' 치움)');
for (let i = 0; i < 3; i++) GAME.update(dt);
st = NCI.state(GAME.S.world);
ok(st.phase === 'fight' && T.NC.def.raid?.retaliation, '보복 전투 시작');
let maxAlive = 0, capSeen = 0;
for (let i = 0; i < 30 * 40; i++) { GAME.update(dt); maxAlive = Math.max(maxAlive, GAME.S.mons.filter(m => !m.dead).length); capSeen = Math.max(capSeen, GAME.S.mons.filter(m => !m.dead && m.d?.retalCaptain).length); if (NCI.state(GAME.S.world).phase !== 'fight') break; }
print('  보복 전투 끝 상태: ' + NCI.state(GAME.S.world).phase + ' · 결과 ' + T.NC.def.raid?.result + ' · ' + JSON.stringify(ds.retaliation));
print('  보복 전투: 최대 동시 ' + maxAlive + ' · 내보낸 ' + T.NC.def.raid.spawned + '/' + T.NC.def.raid.total);
ok(maxAlive <= 155, '활성 적 상한 근처 이하 ' + maxAlive);
ok(capSeen >= 1, '대장 등장 ' + capSeen);
// 4 승리 정산
ds.throne.firstEver = true; p.res ||= {};
const core0 = p.res.abyssCore | 0, gold0 = p.gold, bag0 = (p.gearBag || []).length, mats0 = (p.mats?.weapon | 0) + (p.mats?.armor | 0);
const got = T.settleRetaliation(p, 'bossWin');
ok((p.res.abyssCore | 0) === core0 + 1 && p.gold - gold0 >= R.reward.gold, '승리: 심연 핵 +1 · 골드 ' + (p.gold - gold0));
ok((p.mats.weapon | 0) + (p.mats.armor | 0) - mats0 === R.reward.scroll, '주문서 6장');
ok(!(GAME.KnightGear || window.KnightGear).supported(p) || (p.gearBag || []).length > bag0 || /→|받/.test(got.gear || ''), '장비 1점 ' + got.gear);
ok(!ds.retaliation.armed && ds.retaliation.gauge === 0 && ds.retaliation.wins === 1, '게이지 0 · 승리 1');
// 5 패배: 가볍게
ds.retaliation.gauge = 2; GAME.addSiegeRetaliation(p, 1);
const inv0 = JSON.stringify(p.inv), gold1 = p.gold, L0 = ds.retaliation.losses;
T.settleRetaliation(p, 'lose');
ok(ds.retaliation.supplyCut && ds.retaliation.losses === L0 + 1 && !ds.retaliation.armed, '패배: 보급 반감 표시만 ' + JSON.stringify(ds.retaliation));
ok(JSON.stringify(p.inv) === inv0 && p.gold === gold1, '패배해도 가방·골드 그대로');
// 6 무시 3판 자동 해소
ds.retaliation.gauge = 2; ds.retaliation.supplyCut = false; GAME.addSiegeRetaliation(p, 1);
ok(ds.retaliation.armed, '다시 대기');
for (const k of ['east', 'north', 'south']) GAME.clearDemonWing(p, k);
ok(!ds.retaliation.armed && ds.retaliation.losses === L0 + 2 && ds.retaliation.supplyCut, '무시 3판 → 자동 해소(수비대) · 보급 반감 ' + JSON.stringify(ds.retaliation));
// 7 보급 반감 한 판
const w = { horde: { cave: { dungeon: 'demon_wing_east' } } };
T.markSupplyCut(p, w);
ok(w.horde.cave.supplyCut === R.supplyCut && !ds.retaliation.supplyCut, '마왕성 다음 한 판만 수레 ×0.5, 들어가며 해제');
const w2 = { horde: { cave: { dungeon: 'demon_wing_east' } } }; T.markSupplyCut(p, w2);
ok(!w2.horde.cave.supplyCut, '그다음 판은 보통');
// 8 접기: 저장에 보복 깃발 안 남음
ds.retaliation.gauge = 2; GAME.addSiegeRetaliation(p, 1); NCI.state(GAME.S.world).phase = 'idle';
T.ncRetaliationCheck(); const saved = NCI.save(GAME.S.world);
ok(saved.retaliation === false && saved.phase === 'idle', '저장엔 보복 판이 안 남음(다시 들어오면 다시 열림)');
ok(ds.retaliation.armed, 'armed 는 유지');
print(fails ? 'v248b-retaliation-raid 실패 ' + fails : 'v248b-retaliation-raid 통과 · 단언 ' + n + '개');
if (fails) throw Error('fail');
