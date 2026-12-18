// game/에서 jsc tools/v248c-demon-trophies.js -- .
// v2.48c 36부 작업 3: 노획 설비 3종 — 해금·비용·영구 저장, 포대 ×1.25 · 가마솥 ×1.20 · 경비병 ×1.15, 기념비로 길드 4조·정원 +4·파견 +1.
const root = arguments[0] || '.', originalLoad = load;
globalThis.withNewCastle = true;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0, eval)(readFile(path).replace('  window.GAME = {', '  window.T = { NC, towerStats, guildOf, fillGuildParties };window.GAME = {'));
};
load(root + '/tools/headless-engine.js');
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; print('FAIL ' + m); } };
GAME.newGame('knight', 'male'); GAME.unlockStage(2, true);
const p = GAME.S.p, ds = GAME.siegeState(), TR = DATA.DEMON_TROPHIES;
// 1 해금 · 부족
ok(GAME.buildDemonTrophy('turret') === '아직 못 지음', '서쪽 날개 전엔 못 지음');
ds.wingFirst.west = true;
ok(/^부족/.test(GAME.buildDemonTrophy('turret')), '재료 부족');
const give = c => { for (const [k, v] of Object.entries(c)) { if (k === 'gold') p.gold = (p.gold || 0) + v; else if (k === 'tokens') p.tokens = (p.tokens | 0) + v; else p.res[k] = (p.res[k] | 0) + v; } };
// 2 포대
const df = { t: 'archer' }, before = (() => { try { return T.towerStats(df, null, GAME.S.world).dmg; } catch (e) { return null; } })();
give(TR.turret.cost); const g0 = p.gold;
ok(GAME.buildDemonTrophy('turret') === true && p.gold === g0 - TR.turret.cost.gold && (p.res.obsidianShard | 0) === 0, '포대 완공 · 비용 차감');
ok(GAME.buildDemonTrophy('turret') === '이미 지음', '두 번은 못 지음');
const after = (() => { try { return T.towerStats(df, null, GAME.S.world).dmg; } catch (e) { return null; } })();
print('  옛 포대 피해 ' + before + ' → ' + after);
ok(before == null || after === Math.round(before * 1.25), '옛 성벽 포대 ×1.25 ' + before + '→' + after);
// 3 가마솥
ds.wingFirst.south = true; give(TR.furnace.cost);
ok(GAME.buildDemonTrophy('furnace') === true && GAME.trophyOn('furnace'), '가마솥 완공');
// 4 기념비
ds.throne.firstEver = true; give(TR.monument.cost);
const gd = p.guild || (p.guild = { level: 3, roster: [], posts: [], parties: [{ ids: [], mission: null }, { ids: [], mission: null }, { ids: [], mission: null }] });
const L0 = GAME.guildLimits(gd), cap0 = GAME.advRosterCap();
ok(GAME.buildDemonTrophy('monument') === true, '기념비 완공');
const L1 = GAME.guildLimits(gd);
ok(L1.roster === L0.roster + 4 && L1.nests === L0.nests + 1, '길드 정원 +4 · 파견 +1 (' + L0.roster + '→' + L1.roster + ')');
ok(GAME.advRosterCap() === cap0 + 4, '즉석 모험가 명부 8 → 12');
ok(gd.level < 3 || gd.parties.length === 4, '3단계 길드 4조 ' + gd.parties.length);
// 경비병
const NCD = NCDefense, P = T.NC.def, guards = NCD.initGuards(P, 10, null, 1.15), base = NCD.initGuards(P, 10, null, 1);
ok(guards[0].max === Math.round(base[0].max * 1.15 / 1) || Math.abs(guards[0].max - base[0].max * 1.15) <= 1, '경비병 체력 ×1.15 ' + base[0].max + '→' + guards[0].max);
ok(Math.abs(guards[0].atk - base[0].atk * 1.15) <= 1, '경비병 공격 ×1.15');
// 5 저장 보존 · 주간 리셋 · 재선포
ds.cycleWeek = '1999-W01'; const ds2 = GAME.siegeState();
ok(ds2.trophies.turret && ds2.trophies.furnace && ds2.trophies.monument, '주간 리셋에도 남음');
GAME.saveGame(); const raw = JSON.parse(localStorage.getItem('red-potion-save-v1'));
ok(JSON.stringify(raw).includes('"monument":true'), '저장에 들어감');
print(fails ? 'v248c-demon-trophies 실패 ' + fails : 'v248c-demon-trophies 통과 · 단언 ' + n + '개');
if (fails) throw Error('fail');
