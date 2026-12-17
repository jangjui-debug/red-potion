// game/에서 jsc tools/v241n-storm.js -- .   v2.41n 세계지도 북서 먹구름·번개(마왕성 1단계 작업 2)
const root = arguments[0] || '.';
load(root + '/tools/v062-engine.js');
load(root + '/js/worldmap.js');
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error(m); };
function spyCanvas() {
  const log = { ell: 0, text: [], styles: new Set(), lines: 0 };
  const ctx = new Proxy({}, { get(t, k) {
    if (k === 'ellipse') return () => log.ell++;
    if (k === 'fillText' || k === 'strokeText') return s => { if (k === 'fillText') log.text.push(String(s)); };
    if (k === 'lineTo') return () => log.lines++;
    if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  }, set(t, k, v) { if (k === 'fillStyle' || k === 'strokeStyle') log.styles.add(String(v)); t[k] = v; return true; } });
  return { c: { width: 1280, height: 800, getContext: () => ctx }, log };
}
const base = { basin: { open: true } };
const R = DATA.WORLD_REGIONS;
ok(WORLD_MAP.stormState(base) === 0, '새 게임 = 장막(0)');
ok(WORLD_MAP.stormState({ ...base, skyridge: { open: true, bossFirst: true } }) === 1, '폭풍군주 처치 = 1');
ok(WORLD_MAP.stormState({ ...base, iron_ridge: { open: true } }) === 1, '공성로 하나 = 1');
ok(WORLD_MAP.stormState({ ...base, iron_ridge: { open: true }, skull_strait: { open: true }, black_tide: { open: true } }) === 2, '세 갈래 = 2');

const s0 = spyCanvas(); ok(WORLD_MAP.draw(s0.c, base), '상태 0 그림');
ok(s0.log.ell >= 20, '장막 구름 타원 ' + s0.log.ell);
ok(s0.log.text.some(t => t.includes(R.demon_castle.hiddenName || R.demon_castle.name)), '마왕성 이름표는 보임');
ok(s0.log.styles.has('#48e5e0'), '청록 번개');
ok(!WORLD_MAP.draw(s0.c, base), '같은 상태는 다시 안 그림');

const p1 = { ...base, skyridge: { open: true, bossFirst: true } };
const s1 = spyCanvas(); ok(WORLD_MAP.draw(s1.c, p1), '상태 1 그림');
ok(s1.log.ell > 0 && s1.log.ell < s0.log.ell, '진격로 개방 = 옅은 안개 한 겹 ' + s1.log.ell);
const locked = s => s.log.text.filter(t => t.startsWith('🔒')).length;
const s0b = spyCanvas(); ok(WORLD_MAP.draw(s0b.c, { ...base, skyridge: { open: true } }), '상태 0(구름마루만 열림, 폭풍군주 미처치)'); ok(WORLD_MAP.stormState({ ...base, skyridge: { open: true } }) === 0, '구름마루가 열리기만 해서는 장막 유지');
ok(locked(s1) - locked(s0b) === 4, '장막 밑 이름표 넷(철벽령·해협·초소·야영지)은 상태 0에서만 생략 ' + locked(s0b) + '/' + locked(s1));
ok(s1.log.styles.has('rgba(42,34,68,.44)') && !s1.log.styles.has('rgba(24,20,42,.78)'), '옅은 안개 색만');

const p2 = { ...base, iron_ridge: { open: true }, skull_strait: { open: true }, black_tide: { open: true } };
const s2 = spyCanvas(); ok(WORLD_MAP.draw(s2.c, p2), '상태 2 그림');
ok(!s2.log.styles.has('rgba(24,20,42,.78)') && !s2.log.styles.has('rgba(42,34,68,.44)'), '완전 개방 = 구름 없음');
ok(s1.log.lines - s2.log.lines === 8 && s0.log.lines - s2.log.lines === 8, '번개 두 갈래(선 8마디)는 구름이 있을 때만, 완전 개방엔 없음 ' + [s0.log.lines, s1.log.lines, s2.log.lines]);   // 첨탑 테두리도 같은 청록이라 색으로는 못 가림
for (const s of [s0, s1]) ok(![...s.log.styles].some(c => /^#(ff|e[0-9a-f]|d[0-9a-f])[0-4][0-9a-f][0-4][0-9a-f]$/i.test(c)), '빨강 안 씀');
for (const r of Object.values(R)) ok(WORLD_MAP.pick(...r.at) === r.id, '지도 선택 ' + r.id);
print('v241n-storm 통과 · 단언 ' + n + '개');
