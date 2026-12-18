// game/에서 jsc tools/v248f-retal-ui.js -- .
// v2.48f 36부 작업 5(화면): 야영지 보복 경보 ◆◆◇ · 본성 방어 귀환 단추 · 자동 방어 켜기/끄기(저장) · 노획 설비 카드 · 세계지도 보라 고리.
const root = arguments[0] || '.';
globalThis.withNewCastle = true;
load(root + '/tools/headless-engine.js');
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; print('FAIL ' + m); } };
GAME.newGame('knight', 'male'); GAME.unlockStage(2, true);
const ds = GAME.siegeState();
let r = GAME.retalStatus();
ok(r && !r.shown && r.gauge === 0 && r.max === 3, '외성 전엔 숨김');
ds.outer.gateBroken = true;
ok(GAME.retalStatus().shown, '외성 깬 뒤 보임');
ok(r.autoDefend === true, '자동 방어 기본 켬');
ok(GAME.toggleRetalAuto() === false && GAME.retalStatus().autoDefend === false, '끄기');
const saved = JSON.parse(JSON.stringify(ds.retaliation)); ds.retaliation = saved;
ok(GAME.siegeState().retaliation.autoDefend === false, '꺼 둔 것 저장 뒤에도 유지');
GAME.toggleRetalAuto();
GAME.addSiegeRetaliation(GAME.S.p, 3);
r = GAME.retalStatus();
ok(r.armed && r.gauge === 3 && r.gates.length === 2 && r.gates.every(g => typeof g === 'string' && !/^(west|north|east|south)$/.test(g)), '3칸 대기 · 성문 이름 ' + r.gates.join('·'));
// 화면 코드(DOM 없이 소스로)
const ui = readFile(root + '/js/ui.js'), wm = readFile(root + '/js/worldmap.js'), ah = readFile(root + '/js/auto_hunt.js');
ok(/data-siege="defend"[^\n]*min-height:48px/.test(ui), '방어 귀환 단추 48px');
ok(/data-siege="autodef"[^\n]*min-height:48px/.test(ui), '자동 방어 단추 48px');
ok(/data-trophy="'\+t\.key\+'" style="min-height:56px"/.test(ui), '노획 설비 카드 56px');
ok(/op==='defend' && G\.takeCoach\('basin'\)/.test(ui), '방어 귀환 = 본성 역마차');
ok(/op\.startsWith\('trophy:'\)/.test(ui) && /G\.buildDemonTrophy/.test(ui), '카드 누르면 짓기');
ok(/retal: !!ds\?\.retaliation\?\.armed/.test(wm) && /Number\(storm\.retal\)/.test(wm), '세계지도 보라 고리 · 다시 그리기 조건');
ok(/api\.retalAuto\?\.\(p\) !== false/.test(ah), '자동 사냥이 켜기/끄기를 따름');
ok(!/#(?:c0|d0|e0|f0|ff)(?:0|1|2|3)(?:0|1|2|3)(?:0|1|2|3)?\b[^\n]*v2\.48f/i.test(ui), '빨강 안 씀');
print(fails ? 'v248f-retal-ui 실패 ' + fails : 'v248f-retal-ui 통과 · 단언 ' + n + '개');
if (fails) throw Error('fail');
