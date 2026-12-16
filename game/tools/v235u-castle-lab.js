// game/에서 jsc tools/v235u-castle-lab.js -- .
// 새 성 외곽 시험판(설계_새성_1부_외곽 1걸음): 배치표가 설계서와 맞는지, 몹이 다리·옹성으로 몰리는지, 본편은 안 건드리는지.
const root = arguments[0] || '.';
let fails = 0;
function check(ok, label) { if (!ok) { fails++; print('FAIL ' + label); } }
globalThis.window = globalThis;
load(root + '/js/castle_layouts.js'); load(root + '/js/castle_lab.js');
const L = CASTLE_LAYOUTS.rect46x36, T = CastleLab.T, OX = CastleLab.OX, OY = CastleLab.OY, GW = CastleLab.GW;
const at = (G, x, y) => G.tile[(y + OY) * GW + x + OX];

// 1. 배치표
check(L.bounds.w === 46 && L.bounds.h === 36 && L.bounds.wallThick === 2, '성 46×36 · 벽 두께 2');
check(L.gates.length === 4 && L.gates.find(g => g.id === 'east').rect.join() === '44,16,45,19', '문 4곳 · 동문 4칸');
check(L.bastions.filter(b => b.type === 'corner').length === 4 && L.bastions.filter(b => b.type === 'chi').length === 16, '모서리 망루 4 · 치 16');
check(L.defenseSlots.length === 30 && new Set(L.defenseSlots.map(s => s.id)).size === 30, '방어 자리 30곳');
const byKind = {}; for (const s of L.defenseSlots) byKind[s.kind] = (byKind[s.kind] || 0) + 1;
check(JSON.stringify(byKind) === JSON.stringify({ tower: 4, munru: 4, wall_heavy: 6, wall_chi: 12, outer_ground: 4 }), '자리 종류별 수 4·4·6·12·4');
check([1, 2, 3, 4, 5].map(lv => L.defenseSlots.filter(s => s.unlockLv <= lv).length).join() === '12,18,24,28,30', '단계별 열리는 자리 12/18/24/28/30');
check(L.defenseSlots.every(s => L.slotKinds[s.kind]) && L.maxActiveTowers === 14, '자리 종류 표 · 동시 사격 상한 14');
// 자리끼리 겹치지 않고, 바깥 보루는 벽 위가 아니다(설계서 27·28 겹침을 고친 것)
const rectHit = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
let overlap = 0; L.defenseSlots.forEach((a, i) => L.defenseSlots.forEach((b, j) => { if (i < j && rectHit(a.rect, b.rect)) overlap++; }));
check(overlap === 0, '방어 자리끼리 안 겹침');
const G5 = CastleLab.buildGrid(L, 5), G1 = CastleLab.buildGrid(L, 1);
check(L.defenseSlots.filter(s => s.kind === 'outer_ground').every(s => at(G5, s.rect[0], s.rect[1]) !== T.WALL && at(G5, s.rect[2], s.rect[3]) !== T.WALL), '바깥 보루 4곳은 벽과 안 겹침');
check(L.defenseSlots.filter(s => s.kind !== 'outer_ground' && s.kind !== 'munru').every(s => at(G5, s.rect[0], s.rect[1]) === T.WALL), '탑·치·포대 자리는 벽 위');

// 2. 격자: 단계에 따라 겹이 생긴다
check(at(G1, 49, 5) === T.MOAT && at(G1, 49, 17) !== T.YARD && at(G1, 47, 15) !== T.WALL, '1단계: 도랑은 있고 옹성은 없음');
check(at(G5, 49, 17) === T.YARD && at(G5, 49, 15) === T.WALL && at(G5, 47, 17) === T.YARD, '2단계부터 옹성(입구 2칸)');
check(at(G5, 22, -5) === T.BRIDGE && at(G5, 30, -5) === T.MOAT && at(G5, -5, 17) === T.BRIDGE, '다리는 문 앞에만');
check(G1.structs.filter(s => s.type === 'palisade').length === 0 && G5.structs.filter(s => s.type === 'palisade').length > 150, '목책은 3단계부터');
check(G5.structs.filter(s => s.type === 'gate').length === 4 && G5.structs.find(s => s.gate === 'west').max === Math.round(L.wall.gateHp[4] * 1.35) && G5.structs.find(s => s.gate === 'east').reduce === .25, '문 내구도: 서문 +35% · 동문 옹성 -25%');

// 3. 굴려 보기(같은 씨앗 = 같은 결과)
// 1부(외곽) 항목은 성 안 구조 없이 굴린다(inner:false) — 2부를 넣기 전과 같은 조건
function run(opts, secs) { const sim = CastleLab.createSim(L, Object.assign({ inner: false }, opts)); for (let t = 0; t < secs && !sim.stats.result; t += 1 / 30) sim.step(1 / 30); return sim; }
const a = run({ lv: 5, count: 300, sides: ['east'], seed: 3 }, 240), b = run({ lv: 5, count: 300, sides: ['east'], seed: 3 }, 240);
check(a.stats.killed === b.stats.killed && a.stats.time === b.stats.time, '같은 씨앗이면 같은 결과');
check(a.stats.spawned === 300 && a.stats.killed + a.stats.leaked + a.alive() === 300, '마릿수 보존');
check(a.stats.result && a.stats.result.type === 'held' && a.stats.killed === 300, '5단계 포대 30개: 동쪽 300마리를 막아냄');
check(a.stats.peakZone[0] >= 60 && a.stats.peakZone[1] >= 30, '동문 다리 앞·옹성 안마당에 뭉침(' + a.stats.peakZone.slice(0, 2).join('/') + ')');
check(a.stats.viaBridge > a.stats.viaMoat, '다리로 건넌 수가 도랑보다 많음(' + a.stats.viaBridge + ' 대 ' + a.stats.viaMoat + ')');
check(a.stats.peakActive <= 14 && a.portcullis.find(p => p.gate === 'east').drops >= 1, '동시 사격 14 이하 · 내리닫이 작동');
const bare = run({ lv: 5, count: 300, sides: ['east'], seed: 3, towers: false }, 400);
check(bare.stats.result && bare.stats.result.type === 'breach' && bare.stats.gateDown.east > 60, '포대가 없으면 뚫림(문이 버티는 시간 ' + Math.round(bare.stats.gateDown.east || 0) + '초)');
const low = run({ lv: 1, count: 300, sides: ['east'], seed: 3 }, 240);
check(low.towers.length === 12 && low.stats.result && low.stats.result.type === 'breach', '1단계(자리 12)로는 300마리에 뚫림');
// 아무도 영영 갇히지 않는다: 사방 600마리, 끝난 뒤 남은 몹은 전부 길이 이어진 칸에 있다
const four = run({ lv: 5, count: 600, sides: ['east', 'north', 'south', 'west'], seed: 5 }, 300);
check(four.stats.result && four.mobs.filter(m => !m.dead).every(m => four.dist[(Math.floor(m.y) + OY) * GW + Math.floor(m.x) + OX] < 1e8), '사방 600마리: 길 끊긴 칸에 갇힌 몹 없음');
check(four.stats.peakZone.slice(2).every(n => n >= 15), '북·남·서 다리에도 뭉침(' + four.stats.peakZone.slice(2).join('/') + ')');

// 3-2. 자리마다 포대 고르기(2걸음): 놓을 수 있는 종류만, 비우기, 잠긴 자리는 안 됨
const p = CastleLab.createSim(L, { lv: 3, count: 100, sides: ['east'], seed: 1, inner: false, pick: { 9: 'catapult', 11: 'none' } });
check(p.towers.length === 23 && p.towers.find(t => t.slot.id === 9).type === 'catapult' && !p.towers.find(t => t.slot.id === 11), '고른 포대로 시작 · 비운 자리는 없음');
check(p.setTower(11, 'archer') && p.towers.length === 24 && p.setTower(11, 'none') && p.towers.length === 23, '굴리는 중에 놓기·비우기');
check(p.setTower(5, 'catapult') === false && p.setTower(5, 'archer') === true, '문루에는 투석기 못 놓음(설계서 표)');
check(p.setTower(25, 'archer') === false, '아직 안 열린 자리(5단계)는 못 놓음');
check(p.towers.find(t => t.slot.id === 1).range > CastleLab.TOWERS.catapult.range && p.towers.find(t => t.slot.id === 15).type === 'archer', '탑 위 사거리 보너스 · 치 기본 석궁');
const none = run({ lv: 5, count: 300, sides: ['east'], seed: 3, pick: Object.fromEntries(L.defenseSlots.map(s => [s.id, 'none'])) }, 400);
check(none.towers.length === 0 && none.stats.result.type === 'breach', '전부 비우면 뚫림');
check(a.towers.reduce((n, t) => n + t.kills, 0) === a.stats.killed - 0 || a.towers.reduce((n, t) => n + t.kills, 0) <= a.stats.killed, '포대별 처치 수 합은 전체 처치 이하');

// 3-3. 그림 조각(3걸음): 묶음 그림 정보와 실제 파일, 놓이는 조각 이름이 전부 있는지
const CP = CASTLE_PARTS, png = readFile(root + '/' + CP.file, 'binary');
const pw = (png[16] << 24 | png[17] << 16 | png[18] << 8 | png[19]) >>> 0, ph = (png[20] << 24 | png[21] << 16 | png[22] << 8 | png[23]) >>> 0;
check(Object.keys(CP.parts).length === 71 && Object.values(CP.parts).every(m => m[0] >= 0 && m[1] >= 0 && m[0] + m[2] <= pw && m[1] + m[3] <= ph && m[4] > 0), '조각 71개가 묶음 그림(' + pw + '×' + ph + ') 안에 있음');
check(png.length < 1500 * 1024, '묶음 그림 1.5MB 미만(' + Math.round(png.length / 1024) + 'KB) — 건물 8채와 노대·덧채가 들어와 900KB 한도를 올림(v2.36i)');
const pieces5 = CastleLab.artPieces(L, G5), pieces1 = CastleLab.artPieces(L, G1);
check(pieces5.every(p => CP.parts[p.name]) && ['gate_big_broken', 'gate_small_broken', 'gate_small_back_broken', 'pal_broken'].every(n => CP.parts[n]), '놓이는 조각 이름이 모두 묶음에 있음');
const cnt = (list, n) => list.filter(p => p.name === n).length;
check(cnt(pieces5, 'tower') === 4 && cnt(pieces5, 'chi') === 16 && cnt(pieces5, 'gate_big') === 1 && cnt(pieces5, 'gate_small') === 1 && cnt(pieces5, 'gate_small_back') === 2, '망루 4 · 치 16 · 큰 문 1 · 작은 문 1(남) · 뒷면 작은 문 2(북·서)');
check(cnt(pieces1, 'pal') === 0 && cnt(pieces5, 'pal') > 80 && cnt(pieces1, 'low') === 9 && cnt(pieces5, 'low') === 13, '목책·옹성 조각은 단계가 되어야 생김(낮은 돌 조각: 성 안 받침 9 + 옹성 날개 4)');
check(cnt(pieces5, 'mid') > 30 && pieces5.filter(p => /^wall_back/.test(p.name)).length > 30 && cnt(pieces5, 'wall_back_plain') > cnt(pieces5, 'wall_back') * 2 && cnt(pieces5, 'wall_back') >= 2 && Math.abs(CP.parts.wall_back_plain[3] - CP.parts.wall_back[3]) <= 2 && cnt(pieces5, 'wall') === 0 && CP.parts.mid[3] < CP.parts.wall[3] && CP.parts.mid[3] > CP.parts.low[3], '앞쪽(남·동) 벽은 중간 높이 조각 · 뒤쪽(북·서) 벽은 성 안쪽 면이 보이는 뒷면 판');
// 벽 칸이 빠짐없이 조각으로 덮인다(성벽 테두리 2칸 두께)
const covered = new Set(); for (const p of pieces5) for (let y = p.rect[1]; y <= p.rect[3]; y++) for (let x = p.rect[0]; x <= p.rect[2]; x++) covered.add(x + ',' + y);
let bare5 = 0; for (let y = -1; y <= 36; y++) for (let x = -1; x <= 49; x++) if (at(G5, x, y) === T.WALL && !covered.has(x + ',' + y)) bare5++;
check(bare5 === 0, '그림 없는 벽 칸 없음(' + bare5 + ')');

// 3-4. 성 안(2부 1걸음): 블록·돌 받침·자리 26곳, 길목 장치가 길을 돌린다
check(L.innerSlots.length === 26 && L.innerSlots.every((s, k) => s.id === 31 + k) && L.innerSlots.every(s => L.innerKinds[s.kind]), '성 안 자리 31~56');
const ik = {}; for (const s of L.innerSlots) ik[s.kind] = (ik[s.kind] || 0) + 1;
check(JSON.stringify(ik) === JSON.stringify({ choke: 8, alley_trap: 6, plaza_plinth: 4, roof_perch: 4, keep_wall: 4 }), '성 안 자리 종류 8·6·4·4·4');
check([1, 2, 3, 4, 5].map(lv => L.innerSlots.filter(s => s.unlockLv <= lv).length).join() === '7,14,20,24,26', '성 안 단계별 7/14/20/24/26');
check(at(G5, 36, 10) === T.BLOCK && at(G5, 35, 14) !== T.BLOCK && at(G5, 40, 15) !== T.BLOCK && at(G5, 32, 10) === T.FLOOR && at(G5, 37, 16) === T.STONE && at(G5, 37, 18) === T.ROAD, '블록 A·주머니·안마당·사잇길·시케인');
check(L.innerSlots.filter(s => s.kind === 'choke' || s.kind === 'alley_trap').every(s => !['WALL', 'BLOCK', 'STONE'].some(n => at(G5, s.rect[0], s.rect[1]) === T[n] || at(G5, s.rect[2], s.rect[3]) === T[n])), '길목·골목 자리는 지나갈 수 있는 칸');
check(L.innerSlots.filter(s => s.kind === 'roof_perch').every(s => at(G5, s.rect[0], s.rect[1]) === T.BLOCK && at(G5, s.rect[2], s.rect[3]) === T.BLOCK), '지붕 자리는 블록 위(49·50 옮긴 것 포함)');
function runIn(opts, secs) { const sim = CastleLab.createSim(L, opts); for (let t = 0; t < secs && !sim.stats.result; t += 1 / 30) sim.step(1 / 30); return sim; }
const inside = s => s.stats.result.time - s.stats.firstBreach;
const base3 = runIn({ lv: 3, count: 300, sides: ['east'], seed: 3, towers: false }, 400), one3 = runIn({ lv: 3, count: 300, sides: ['east'], seed: 3, towers: false, pick: { 32: 'chain' } }, 400);
check(base3.stats.result && one3.stats.result && inside(one3) > inside(base3) + 3, '대로를 사슬문으로 막으면 문 뚫린 뒤 더 오래 걸림(' + inside(base3).toFixed(0) + ' → ' + inside(one3).toFixed(0) + '초)');
const all4 = { 31: 'chain', 32: 'chain', 33: 'chain', 34: 'chain', 35: 'chain', 36: 'chain', 37: 'chain', 38: 'chain' };
const free5 = runIn({ lv: 5, count: 600, sides: ['east', 'north', 'south', 'west'], seed: 5 }, 400), shut5 = runIn({ lv: 5, count: 600, sides: ['east', 'north', 'south', 'west'], seed: 5, pick: all4 }, 400);
check(shut5.stats.result && shut5.stats.killed > free5.stats.killed && shut5.stats.result.time > free5.stats.result.time + 10, '사방 600마리: 길목을 다 막으면 더 버티고 더 잡음(' + free5.stats.killed + ' → ' + shut5.stats.killed + ')');
check([base3, one3, free5, shut5].every(s => s.mobs.filter(m => !m.dead).every(m => s.dist[(Math.floor(m.y) + OY) * GW + Math.floor(m.x) + OX] < 1e8)), '다 막아도 갇히거나 멈춘 몹 없음(가장 약한 곳을 부수러 감)');
const q = CastleLab.createSim(L, { lv: 2, count: 10, sides: ['east'], seed: 1 });
check(q.setTower(32, 'barricade') && q.chokes.get(32).max === 320 && q.setTower(32, 'chain') === false && q.setTower(36, 'barricade') === false && q.setTower(45, 'catapult') === false && q.setTower(45, 'archer') && q.setTower(32, 'none') && !q.chokes.has(32), '길목 장치 규칙: 사슬문 3단계부터 · 잠긴 자리 · 성 안엔 투석기 없음');

// 3-5. 성 안(2부 2걸음): 덫판 · 미끼 종 · 사슬문 여닫기
const e3 = { lv: 3, count: 300, sides: ['east'], seed: 3 };
const plain3 = runIn(e3, 400), trap3 = runIn(Object.assign({}, e3, { pick: { 39: 'trap', 40: 'bell', 41: 'bell', 42: 'trap', 43: 'trap' } }), 400);
check(plain3.stats.result.type === 'breach' && trap3.stats.killed > plain3.stats.killed && (trap3.stats.result.type === 'held' || inside(trap3) > inside(plain3) + 5), '덫판·미끼 종을 깔면 3단계 동쪽 300마리가 더 버팀(처치 ' + plain3.stats.killed + ' → ' + trap3.stats.killed + ', ' + trap3.stats.result.type + ')');
check([...trap3.bells.values()].some(b => b.rings >= 1 && b.caught >= 1) && trap3.traps.size === 3, '미끼 종이 울리고 충격파에 걸림 · 덫판 3곳');
const one1 = runIn({ lv: 1, count: 300, sides: ['east'], seed: 3 }, 400), two1 = runIn({ lv: 1, count: 300, sides: ['east'], seed: 3, pick: { 39: 'trap', 31: 'barricade', 32: 'barricade', 33: 'barricade' } }, 400);
check(inside(two1) > inside(one1) + 8, '1단계도 덫판 + 바리케이드 3곳이면 문 뚫린 뒤 오래 버팀(' + inside(one1).toFixed(0) + ' → ' + inside(two1).toFixed(0) + '초)');
const cg = CastleLab.createSim(L, { lv: 3, count: 10, sides: ['east'], seed: 1, pick: { 32: 'chain' } });
const closedDist = cg.dist[(18 + OY) * GW + 40 + OX];
check(cg.toggleChains() && cg.chokes.get(32).open === true && cg.chainCool === 8 && cg.toggleChains() === false, '사슬문 전환: 열림 · 쿨 8초 동안 다시 못 누름');
cg.step(1 / 30);
check(cg.dist[(18 + OY) * GW + 40 + OX] < closedDist, '사슬문을 열면 길 값이 줄어듦(무리가 다시 직통으로)');
for (let k = 0; k < 30 * 9; k++) cg.step(1 / 30);
check(cg.toggleChains() && cg.chokes.get(32).open === false, '쿨이 지나면 다시 잠금');
check(cg.setTower(40, 'bell') && cg.bells.has(40) && cg.setTower(40, 'trap') && !cg.bells.has(40) && cg.traps.has(40) && cg.setTower(40, 'none') && !cg.traps.has(40) && CastleLab.createSim(L, { lv: 1, count: 5 }).setTower(39, 'bell') === false, '골목 바닥: 종↔덫판 바꾸기 · 종은 2단계부터');

// 3-6. 성 안(2부 3걸음): 수비대·기사 · 최후 결전 · 물약 배급통 · 그을림
check(plain3.units.length === 0 && plain3.stats.lastStand === null, '아군은 따로 켤 때만 나옴(앞 항목들은 예전 조건 그대로)');
const al1 = runIn({ lv: 1, count: 300, sides: ['east'], seed: 3, allies: true }, 400), hero1 = al1.units.find(u => u.hero);
check(al1.units.length === 7 && hero1 && al1.stats.killed > one1.stats.killed + 60, '1단계 수비대 6 + 기사: 처치 ' + one1.stats.killed + ' → ' + al1.stats.killed);
check(al1.stats.lastStand != null && al1.stats.lastStand > al1.stats.firstBreach, '성 안에 15마리가 들어오면 최후 결전(' + al1.stats.lastStand.toFixed(0) + '초, 문 뚫림 ' + al1.stats.firstBreach.toFixed(0) + '초)');
check(al1.stats.potions > 20 && al1.stats.potionsFree > 0 && al1.stats.potionsFree <= al1.stats.potions / 3 + 1 && hero1.potions === L.allies.hero.potions - (al1.stats.potions - al1.stats.potionsFree), '기사가 물약을 연타로 마심 · 배급통 옆에서는 3병에 1병 공짜(' + al1.stats.potions + '병 중 ' + al1.stats.potionsFree + ')');
check(hero1.kills > 20 && al1.units.some(u => !u.hero && u.kills > 0), '기사와 수비대가 실제로 잡음(기사 ' + hero1.kills + ')');
const four5 = { lv: 5, count: 600, sides: ['east', 'north', 'south', 'west'], seed: 5 }, f0 = runIn(four5, 400), f1 = runIn(Object.assign({ allies: true }, four5), 400);
check(f0.stats.result.type === 'breach' && f1.stats.result.type === 'held', '5단계 사방 600마리: 포대만으로는 뚫리고 아군과 함께면 막아냄');
const sc = runIn({ lv: 1, count: 300, sides: ['east'], seed: 3, allies: true, pick: { 33: 'barricade', 31: 'barricade', 39: 'trap' } }, 400);
check(sc.stats.scorched.length >= 1 && sc.blocks.filter(b => b.scorched).length === sc.stats.scorched.length && sc.blocks.every(b => b.max === 300), '무리가 옆을 지나간 건물 블록은 그을림(' + sc.stats.scorched.join('·') + ') · 1단계 방호 300');
const roofIn = b => sc.towers.filter(t => t.slot.kind === 'roof_perch' && t.slot.rect[0] >= b.rect[0] && t.slot.rect[0] <= b.rect[2] && t.slot.rect[1] >= b.rect[1] && t.slot.rect[1] <= b.rect[3]);
check(sc.blocks.every(b => roofIn(b).every(t => !!t.smoke === b.scorched)), '그을린 블록의 지붕 자리만 느려짐');
{ const labSrc = read(root + '/js/castle_lab.js'); check(/아군 켬/.test(labSrc) && /최후 결전/.test(labSrc), '시험판 단추·정보 줄'); }

// 3-7. 물약 야적장(3부 보충 1걸음): 적재량 → 칸별 단수, 받침대 칸은 늘 막힘
const DP = L.potionDepots[0], DS = L.potionDepots[1], tiersOf = (d, n) => CastleLab.depotTiers(d, n), sumT = t => t.tiers.flat().reduce((a, b) => a + b, 0);
check(L.potionDepots.length === 2 && DP.visualCap === 9600 && DS.visualCap === 4800 && DP.rowOrder.join() === '12,13,14,15' && DS.rowOrder.join() === '21,22,23,20', '야적장 2곳 · 만재 9,600 / 4,800병 · 줄 순서');
check(sumT(tiersOf(DP, 0)) === 0 && tiersOf(DP, 0).stage === 0 && tiersOf(DP, 1).U === 1 && tiersOf(DP, 100).tiers[0][0] === 1 && sumT(tiersOf(DP, 100)) === 1, '0병은 빈 받침 · 1병부터 뒷줄 동쪽 칸에 1단 · 100병 = 1단');
{ const full = tiersOf(DP, 9600), over = tiersOf(DP, 12000);
  check(full.U === 96 && full.tiers.every((row, r) => row.every(v => v === DP.rowTierCaps[r])) && over.U === 96 && over.stage === 5 && full.stage === 4, '9,600병 = 96단 만재(줄별 4·3·3·2단) · 그 위는 과적 단계');
  let okSlope = true, okMono = true, prev = 0;
  for (let n = 0; n <= 9600; n += 150) { const t = tiersOf(DP, n); if (t.U < prev) okMono = false; prev = t.U; for (let c = 0; c < 8; c++) for (let r = 0; r < 3; r++) if (t.tiers[r][c] < t.tiers[r + 1][c]) okSlope = false; }
  check(okSlope && okMono, '어느 적재량에서도 뒷줄이 앞줄보다 낮지 않음 · 병이 늘면 단수도 늘거나 같음');
  check(tiersOf(DS, 4800).U === 96 && tiersOf(DS, 2400).U === 48 && tiersOf(DP, 2400).U === 24 && tiersOf(DP, 2000).stage === 2, '공용은 절반 기준 · 2,000병 = 야적 성황'); }
{ const ys = CastleLab.createSim(L, { lv: 3, count: 5, sides: ['east'], seed: 1, potions: { priv: 9600, pub: 600 } }), tl = (x, y) => ys.G.tile[(y + OY) * GW + x + OX];
  check(tl(9, 12) === T.PALLET && tl(16, 23) === T.PALLET && tl(17, 12) !== T.PALLET && tl(13, 17) !== T.PALLET && tl(12, 16) !== T.PALLET && isFinite(ys.dist[(17 + OY) * GW + 12 + OX]), '받침대 64칸만 막힘 · 하역 마당·우물 통로는 열림');
  check(ys.tierMap[(12 + OY) * GW + 16 + OX] === 4 && ys.tierMap[(15 + OY) * GW + 9 + OX] === 2 && ys.depots[1].U === 12 && ys.setPotions('priv', 0) && ys.tierMap[(12 + OY) * GW + 16 + OX] === 0 && ys.setPotions('priv', 99999) && ys.depots[0].bottles === 12000, '시험판에서 적재량을 바꾸면 칸 그림이 바로 바뀜 · 상한 12,000병');
  check(CastleLab.createSim(L, { lv: 1, count: 5, potions: { priv: 100, pub: 3000 } }).depots[1].bottles === 0, '공용 야적장은 성벽 3단계부터');
  check(CastleLab.createSim(L, { lv: 1, count: 5, inner: false }).depots.length === 0, '1부 조건(inner:false)에는 야적장 없음'); }
{ const low = runIn({ lv: 1, count: 300, sides: ['east'], seed: 3, allies: true, potions: { priv: 300, pub: 0 } }, 400);
  check(low.stats.potionsFree > 0 && low.stats.potionsFree < al1.stats.potionsFree, '야적장이 1,000병 미만이면 배급통 공짜 물약이 줄어듦(' + al1.stats.potionsFree + ' → ' + low.stats.potionsFree + ')'); }

// 3-8. 무기 적재함(3부 보충 나 부 1걸음): 거치대 18칸 · 위 6개 빛기둥 · 수비대 무장
{ const W = L.weaponDepot, GS = Object.fromEntries(CastleLab.GEAR_SETS), r4 = CastleLab.rackLayout(W, GS['+4']), r10 = CastleLab.rackLayout(W, GS['+10']), rb = CastleLab.rackLayout(W, GS['부서짐']);
  check(W.storageCap === 18 && r4.racks.length === 18 && r4.racks[0].x === 40 && r4.racks[0].y === 28 && r4.racks[6].y === 30 && r4.racks[12].y === 31, '거치대 18칸 · 첫 자리는 북동쪽 (40,28)');
  check(r4.racks[0].item.enh === 5 && r4.racks.slice(0, 8).every((r, k, a) => !k || a[k - 1].item.enh >= r.item.enh) && r4.racks[9].item !== null && r4.racks[10].item === null, '좋은 것부터 채움 · 남는 거치대는 빈 틀');
  check(r4.beams === 3 && r4.racks[0].beam === 0 && r10.beams === 6 && r10.racks[0].beam === 2 && r10.racks[1].beam === 1 && r10.racks[6].beam === -1 && r10.racks[6].item.enh === 4, '빛기둥: +4 가는 빛 · +7 기둥 · +10 큰 기둥 · 위 6개만(7번째 +4는 기둥 없음)');
  const r7 = CastleLab.rackLayout(W, GS['+7']), r7b = CastleLab.rackLayout(W, GS['+7'].filter(g => g.enh !== 8));
  check(rb.racks[0].beam === 1 && rb.racks.filter(r => r.beam === 2).length === 0 && rb.bonus <= r10.bonus && r7b.bonus < r7.bonus && CastleLab.rackLayout(W, []).bonus === 0, '+10이 부서지면 큰 기둥이 사라지고 무장 보너스도 내려감(+7 차림에서 하나 깨지면 ' + Math.round(r7.bonus * 100) + ' → ' + Math.round(r7b.bonus * 100) + '%)');
  const big = Array.from({ length: 30 }, () => ({ type: 'sword', enh: 12, special: true }));
  check(CastleLab.rackLayout(W, big).bonus === .45 && CastleLab.rackLayout(W, big).racks.filter(r => r.item).length === 18, '무장 보너스 상한 45% · 보관 18칸까지');
  const ws = CastleLab.createSim(L, { lv: 3, count: 5, sides: ['east'], seed: 1, allies: true, gear: GS['+7'] }), w0 = CastleLab.createSim(L, { lv: 3, count: 5, sides: ['east'], seed: 1, allies: true }), gd = s => s.units.find(u => !u.hero), tl = (x, y) => ws.G.tile[(y + OY) * GW + x + OX];
  check(tl(35, 28) === T.COURT && tl(40, 31) === T.COURT && tl(34, 29) === T.BLOCK && tl(41, 30) === T.BLOCK && tl(36, 27) === T.BLOCK && tl(36, 24) === T.BLOCK && ws.G.tile[(32 + OY) * GW + 36 + OX] !== T.COURT, '무기고 마당은 블록 B 남쪽 끝(병영 앞) · 동서 가장자리는 벽, 마당 칸은 적이 못 들어옴');
  check(Math.abs(gd(ws).max / gd(w0).max - (1 + ws.armory.bonus)) < 1e-9 && gd(ws).dmg > gd(w0).dmg && w0.armory.bonus === 0, '적재함 장비만큼 수비대 체력·공격력이 오름(+' + Math.round(ws.armory.bonus * 100) + '%)');
  check(ws.setGear(GS['+10']) && ws.armory.beams === 6 && CastleLab.createSim(L, { lv: 1, count: 5, inner: false, gear: GS['+10'] }).armory.racks.length === 0, '시험판에서 차림을 바꾸면 바로 바뀜 · 1부 조건에는 없음'); }
{ const base = runIn({ lv: 1, count: 300, sides: ['east'], seed: 3, allies: true, pick: { 33: 'barricade', 31: 'barricade', 39: 'trap' } }, 400);
  check(base.stats.scorched.includes('B') === !base.armory.lit, '블록 B가 그을리면 그 판 동안 빛기둥과 무장 보너스가 꺼짐'); }

// 3-9. 건물 자리(3부 1걸음의 앞부분): 건물 본채는 높게, 부속 마당·안 세운 터는 낮은 돌담 — 막힌 칸은 그대로
{ const g1 = CastleLab.buildGrid(L, 1, {}), g3 = CastleLab.buildGrid(L, 3, {}), g0 = CastleLab.buildGrid(L, 3, { inner: false }), I = (x, y) => (y + OY) * GW + x + OX, B = id => L.buildings.findIndex(b => b.id === id), near = (a, b) => Math.abs(a - b) < 1e-4;
  check(L.buildings.length === 12 && L.buildings.filter(b => !b.yard && b.block !== 'keep').length === 8 && L.buildings.every(b => !/^#(?:[c-f].[0-5].[0-5].)$/i.test(b.roof || '')), '건물 표: 시가지 8채 + 우물 + 야적장 2 + 무기 적재함');
  check(g1.bld[I(36, 12)] === B('shop') && g1.bld[I(38, 23)] === B('forge') && g1.bld[I(27, 12)] === B('guild') && g1.bld[I(27, 22)] === B('alchemy') && g1.bld[I(15, 5)] === B('command'), '1단계부터 서는 5채');
  check(g1.bld[I(36, 5)] === -1 && g1.bld[I(36, 26)] === -1 && g1.bld[I(15, 29)] === -1 && near(g1.height[I(36, 26)], L.yardH) && g3.bld[I(36, 5)] === B('trade') && g3.bld[I(36, 26)] === B('barracks') && g3.bld[I(15, 29)] === B('homes'), '병영·숙소는 2단계, 교역소는 3단계부터(그 전에는 낮은 돌담 마당)');
  check(near(g3.height[I(27, 6)], L.yardH) && near(g3.height[I(27, 29)], L.yardH) && near(g3.height[I(36, 9)], L.yardH) && near(g3.height[I(27, 12)], 1.5), '수레 마당·약초 마당·쪽문 통로는 낮게, 길드 본부는 높게');
  let same = true; for (let i = 0; i < g1.tile.length; i++) if (g1.tile[i] !== g3.tile[i] && g1.tile[i] === T.BLOCK) same = false;
  const withArt = L.buildings.filter(b => b.art);
  check(withArt.length === 9 && withArt.filter(b => b.block !== 'keep').length === 8 && ['b_platform', 'b_annex', 'dock_desk', 'dock_cart', 'dock_crane', 'dock_awning', 'dock_flag'].every(n => CP.parts[n]) && L.buildings.every(b => (b.extras || []).every(e => CP.parts[e.art] && e.rect[0] >= b.rect[0] && e.rect[2] <= b.rect[2] && e.rect[1] >= b.rect[1] && e.rect[3] <= b.rect[3])) && withArt.every(b => { const m = CP.parts[b.art], r = b.artRect, nx = r[2] - r[0] + 1, ny = r[3] - r[1] + 1, deep = nx * (1 - m[5]) / m[5]; return m && r[0] >= b.rect[0] && r[2] <= b.rect[2] && r[1] >= b.rect[1] && r[3] <= b.rect[3] && Math.abs(m[4] - nx / (2 * m[5])) < .01 && deep > ny - 1.3 && deep < ny + .7; }), '건물 그림 8채 + 우물 + 돌 노대·덧채·하역장 꾸밈 5종: 정면 길이에 맞춘 너비, 깊이가 자리와 0.7칸 안쪽으로 맞음');
  const ap = CastleLab.artPieces(L, g1).filter(p => p.bld != null), shopStrips = ap.filter(p => p.name === 'b_shop');
  check(shopStrips.length === 11 && ap.filter(p => p.name === 'b_platform').length === 12 && ap.filter(p => p.name === 'b_annex').length === 18 && Math.abs(shopStrips[0].slice[0]) < 1e-9 && Math.abs(shopStrips[10].slice[1] - 1) < 1e-9 && shopStrips.every((p, i) => i === 0 || Math.abs(p.slice[0] - shopStrips[i - 1].slice[1]) < 1e-9) && shopStrips[7].key > shopStrips[0].key && shopStrips[10].key < shopStrips[8].key, '건물 그림은 칸마다 세로 띠로 나눠 깊이 순서에 끼움(앞에 선 몹을 덮지 않게)');
  check(CastleLab.artPieces(L, g1).every(p => p.name !== 'b_guild' || p.bld === B('guild')) && !CastleLab.artPieces(L, g0).some(p => p.bld != null), '건물이 없는 조건(1부)에는 건물 그림도 없음');
  check(same && g1.tile[I(36, 5)] === T.BLOCK && g0.bld[I(36, 12)] === -1, '안 세운 터도 막힌 칸(길찾기는 성벽 단계와 무관) · 1부 조건에는 건물 없음'); }

// 3-10. 침공 물결(4부 1걸음): 단계별 물결 표, 겹쳐 오기, 방향 예고, 바로 부르기
{ const R5 = L.raids, sum = lv => R5[lv].waves.reduce((n, w) => n + w.groups.reduce((a, g) => a + g.count, 0), 0);
  check([1, 2, 3, 4, 5].map(sum).join() === '180,260,360,520,720' && [1, 2, 3, 4, 5].map(l => R5[l].waves.length).join() === '2,3,3,4,4', '침공 표: 180·260·360·520·720마리, 물결 2·3·3·4·4개');
  check([1, 2, 3, 4, 5].every(l => R5[l].waves.every(w => w.groups.every(g => Math.abs(Object.values(g.mix).reduce((a, b) => a + b, 0) - 1) < 1e-6 && /^(E|N|S|W|SIDE1|SIDE2)$/.test(g.gate)))) && R5.timing.maxActiveEnemies === 260, '물결 묶음마다 역할 비율 합 1, 문 이름이 맞음');
  const run = (o, secs, each) => { const s = CastleLab.createSim(L, Object.assign({ raid: true, seed: 7, allies: true }, o)); for (let t = 0; t < secs * 20 && !s.stats.result; t++) { s.step(.05); if (each) each(s); } return s; };
  const a1 = run({ lv: 1 }, 400), i1 = a1.raidInfo();
  check(a1.stats.result && a1.stats.spawned === 180 && i1.wave === 2 && i1.next === null, '1단계 물결 침공이 끝까지 감(' + a1.stats.result.type + ' ' + a1.stats.result.time.toFixed(0) + '초, 처치 ' + a1.stats.killed + '/180)');
  let firstAt = null, secondAt = null, aliveAtSecond = 0, peak = 0;
  const a3 = run({ lv: 3 }, 500, s => { const r = s.raidInfo(); if (firstAt == null && r.wave === 1) firstAt = s.stats.time; if (secondAt == null && r.wave === 2) { secondAt = s.stats.time; aliveAtSecond = s.alive(); } peak = Math.max(peak, s.alive()); });
  check(firstAt != null && firstAt < 3.2 && secondAt != null && aliveAtSecond > 0 && peak <= 260, '첫 물결은 3초 뒤, 다음 물결은 앞 무리가 남아 있을 때 겹쳐 옴(둘째 물결 ' + secondAt.toFixed(0) + '초, 그때 살아 있음 ' + aliveAtSecond + ', 최대 동시 ' + peak + ')');
  const f3 = CastleLab.createSim(L, { raid: true, lv: 3, seed: 7 }).raidInfo(), f2 = CastleLab.createSim(L, { raid: true, lv: 2, seed: 7 }).raidInfo();
  check(f3.next.length === 1 && f3.next[0].side === 'east' && f3.next[0].count === 100 && /^(north|south)$/.test(f2.side1), '시작 전부터 첫 물결 방향을 알려 줌 · 측문은 판마다 북/남 중 하나');
  const c = CastleLab.createSim(L, { raid: true, lv: 2, seed: 7, allies: true }); for (let t = 0; t < 20 * 3.5; t++) c.step(.05);
  const early = c.callNow(); for (let t = 0; t < 20 * 12 && c.raidInfo().spawning; t++) c.step(.05);
  const ok2 = c.callNow(), ri2 = c.raidInfo();
  check(early === false && ok2 === true && ri2.wave === 2 && ri2.calls === 1 && ri2.bonus > 0 && ri2.bonus <= 10, '[바로 부르기]: 물결이 들어오는 중에는 안 되고, 다 들어온 뒤 누르면 다음 물결이 즉시 옴(골드 +' + ri2.bonus + '%)');
  const plain = CastleLab.createSim(L, { lv: 1, count: 100, seed: 7 }); check(plain.raidInfo() === null && plain.callNow() === false, '한 번에 붓는 옛 방식은 그대로'); }

// 3-11. 적 역할 3종(4부 2걸음): 파쇄병은 둘째 흐름장으로 잠긴 길목에 직진, 원거리는 멈춰 쏨, 약탈병은 건물에 붙음
{ const run = (o, secs) => { const s = CastleLab.createSim(L, Object.assign({ raid: true, seed: 7, allies: true }, o)); for (let t = 0; t < secs * 20 && !s.stats.result; t++) s.step(.05); return s; };
  const ER = L.enemyRoles, FP = L.flowProfiles;
  check(ER.breacher.structMul === 3.5 && ER.ranged.range === 5.5 && ER.raider.bldgDps === 25 && FP.breach.chainLocked < FP.main.chainLocked && FP.breach.barricade < FP.main.barricade, '역할·흐름장 표');
  const a = run({ lv: 3 }, 500), b = run({ lv: 3, roles: false }, 500), r = a.stats.roles;
  check(r.breacher > 10 && r.ranged > 20 && r.raider > 10 && r.swarm > 200 && r.boss === 1 && a.stats.spawned === 360 && !b.stats.boss && !b.stats.roles.breacher && !b.stats.roles.ranged && b.stats.spawned === 360, '3단계 침공에 역할이 섞여 나옴(파쇄 ' + r.breacher + ' · 원거리 ' + r.ranged + ' · 약탈 ' + r.raider + ' · 거구 ' + r.brute + ') · roles:false 면 무리와 거구만');
  check(a.stats.breachHits > 0, '파쇄병이 구조물을 침(' + a.stats.breachHits + '번)');
  // 파쇄 흐름장: 사슬문을 잠그면 본대는 돌아가고(값이 크게 뜀) 파쇄병 값은 조금만 오른다
  const G3 = CastleLab.buildGrid(L, 3, {}), I = (x, y) => (y + OY) * GW + x + OX, s32 = L.innerSlots.find(s => s.id === 32);
  const free = CastleLab.flow(G3, L), freeB = CastleLab.flow(G3, L, null, FP.breach);
  const cells = []; for (let y = s32.rect[1]; y <= s32.rect[3]; y++) for (let x = s32.rect[0]; x <= s32.rect[2]; x++) cells.push([x, y]);
  G3.addStruct({ type: 'device', device: 'chain', name: '사슬문', slot: 32, hp: 540, flowCost: L.innerDevices.chain.flowCost, reduce: 0, shield: 0 }, cells);
  const shut = CastleLab.flow(G3, L), shutB = CastleLab.flow(G3, L, null, FP.breach), at = I(40, 17);
  check(shut[at] - free[at] > shutB[at] - freeB[at] + 5 && shutB[at] - freeB[at] <= FP.breach.chainLocked * 2 + .01, '사슬문을 잠그면 본대 길은 +' + (shut[at] - free[at]).toFixed(0) + ', 파쇄병 길은 +' + (shutB[at] - freeB[at]).toFixed(0) + '(곧장 부수러 감)');
  // 약탈병만 넣으면 건물이 훨씬 빨리 그을린다
  const only = mix => { const L2 = Object.assign({}, L, { raids: Object.assign({}, L.raids, { 3: { reward: L.raids[3].reward, waves: [{ dur: 10, groups: [{ gate: 'E', delay: 0, count: 60, mix }] }] } }) }); const s = CastleLab.createSim(L2, { raid: true, lv: 3, seed: 7, towers: false }); for (let t = 0; t < 20 * 150 && !s.stats.result; t++) s.step(.05); return s; };
  const rd = only({ raider: 1 }), sw = only({ swarm: 1 });
  check(rd.stats.raided > 0 && rd.stats.scorched.length > sw.stats.scorched.length, '약탈병 60마리는 건물 ' + rd.stats.scorched.length + '블록을 그을림(무리 60마리는 ' + sw.stats.scorched.length + '블록)');
  const rg = only({ ranged: 1 }); const rgA = (() => { const L2 = Object.assign({}, L, { raids: Object.assign({}, L.raids, { 3: { reward: L.raids[3].reward, waves: [{ dur: 10, groups: [{ gate: 'E', delay: 0, count: 60, mix: { ranged: 1 } }] }] } }) }); const s = CastleLab.createSim(L2, { raid: true, lv: 3, seed: 7, towers: false, allies: true }); for (let t = 0; t < 20 * 90 && !s.stats.result; t++) s.step(.05); return s; })();
  check(rg.stats.rangedShots === 0 && rgA.stats.rangedShots > 0, '원거리병은 쏠 상대가 보일 때만 멈춰 쏨(아군 없음 0발 · 있음 ' + rgA.stats.rangedShots + '발)'); }

// 3-12. 대장과 집결 호각(4부 3걸음 앞부분)
{ const mk = o => CastleLab.createSim(L, Object.assign({ raid: true, seed: 7 }, o)), go = (s, secs) => { for (let t = 0; t < secs * 20 && !s.stats.result; t++) s.step(.05); return s; };
  const bossOnly = lv => Object.assign({}, L, { raids: Object.assign({}, L.raids, { [lv]: { reward: L.raids[lv].reward, waves: [{ dur: 10, groups: [{ gate: 'E', delay: 0, count: 20, mix: { swarm: 1 }, boss: lv >= 5 ? 'high' : 'mid' }] }] } }) });
  const n1 = go(mk({ lv: 1, allies: true }), 300), a3 = go(CastleLab.createSim(bossOnly(3), { raid: true, lv: 3, seed: 7, towers: false }), 400), a5 = CastleLab.createSim(bossOnly(5), { raid: true, lv: 5, seed: 7 }); for (let t = 0; t < 20 * 400 && !a5.stats.boss && !a5.stats.result; t++) a5.step(.05);
  check(!n1.stats.boss && a3.stats.boss && a3.stats.boss.tier === 'mid' && a3.stats.boss.hp === 1600 && a5.stats.boss && a5.stats.boss.tier === 'high' && a5.stats.boss.hp === 40 * L.enemyRoles.boss.hpMul5 && L.enemyRoles.boss.hpMul5 === 52, '대장: 1단계 없음, 3단계 중형 1,600, 5단계 대형 2,600(10부 2차)');
  check(a3.stats.boss.slams >= 2 && a3.stats.result.type === 'breach', '막는 이가 없으면 대장이 문 앞에서 1.8초 예고 뒤 내려찍어 뚫음(강타 ' + a3.stats.boss.slams + '번)');
  const d3 = go(mk({ lv: 3, allies: true }), 500), bs = d3.stats.boss;
  check(bs.downAt != null && bs.shocked >= 0 && d3.stats.killed <= 360, '아군이 있으면 대장을 쓰러뜨림(' + (bs.downAt || 0).toFixed(0) + '초, 충격으로 휘청인 적 ' + bs.shocked + ', 기사 쪽 강타 ' + bs.heroSlams + '번) · 결과 ' + d3.stats.result.type);
  const h = mk({ lv: 3, allies: true }); go(h, 1); const hero = h.units.find(u => u.hero), guards = h.units.filter(u => !u.hero);
  const called = h.rally(), again = h.rally(), picked = guards.filter(u => u.rally);
  for (let t = 0; t < 20 * 6; t++) h.step(.05);
  check(guards.length === L.allies.guards[2] && called === Math.ceil(guards.length / 2) && again === 0 && picked.length === called && h.rallyCool > 0 && h.rallyCool <= 8 && picked.every(u => Math.hypot(u.x - hero.x, u.y - hero.y) < 3.2), '[집결 호각]: 수비대 ' + guards.length + '명 중 절반(' + called + '명)이 기사 곁으로 옴 · 8초 동안 다시 못 붐');
  const plain = CastleLab.createSim(L, { lv: 3, count: 100, seed: 7 }); check(plain.rally() === 0, '아군이 없으면 호각은 아무 일도 없음');
  const f5 = go(mk({ lv: 5, allies: true }), 500), bossWaves = l => L.raids[l].waves.filter(w => w.groups.some(g => g.boss)).length;
  check([1, 2, 3, 4, 5].map(bossWaves).join() === '0,0,1,1,2' && f5.stats.bosses.length >= 1 && f5.stats.bosses[0].tier === 'mid' && f5.stats.bosses[0].side === 'south', '5단계는 대장 2기(2물결 남문 중형 + 마지막 물결 대형) · 이번 판에 나온 대장 ' + f5.stats.bosses.length + '기 · 결과 ' + f5.stats.result.type); }

// 3-13. 침공 결산: 보상과 야적장 약탈
{ const go = (o, secs) => { const s = CastleLab.createSim(L, Object.assign({ raid: true, seed: 7 }, o)); for (let t = 0; t < secs * 20 && !s.stats.result; t++) s.step(.05); return s; };
  const win = go({ lv: 1, allies: true }, 300), o1 = win.stats.outcome, rw1 = L.raids[1].reward;
  check(win.stats.result.type === 'held' && o1 && o1.type === 'held' && o1.tokens === rw1.tokens && o1.raceMat === rw1.raceMat && o1.gold === Math.round(rw1.gold * Math.max(0, 1 - .15 * o1.scorched)) && o1.scroll === 0 && win.depots[0].bottles === 2000, '1단계 방어 성공: 증표 ' + o1.tokens + ' · 골드 ' + o1.gold + ' · 재료 ' + o1.raceMat + ' · 야적장 그대로');
  const lose = go({ lv: 1, potions: { priv: 2000, pub: 0 } }, 300), o2 = lose.stats.outcome;
  check(lose.stats.result.type === 'breach' && o2.type === 'breach' && o2.looted === 80 && lose.depots[0].bottles === 1920 && o2.left === 1920, '1단계 방어 실패: 2,000병의 20%는 400병이지만 상한 80병만 약탈');
  const poor = go({ lv: 1, potions: { priv: 100, pub: 0 } }, 300), lose5 = go({ lv: 5, towers: false, potions: { priv: 9600, pub: 4800 } }, 400), o5 = lose5.stats.outcome;
  check(poor.stats.outcome.looted === 30 && o5.type === 'breach' && o5.looted >= 249 && o5.looted <= 251 && lose5.depots[0].bottles + lose5.depots[1].bottles === 14400 - o5.looted, '100병뿐이면 30병(1단계 최소), 5단계는 14,400병이어도 250병까지(개인·공용에서 비율대로)');
  const w3 = go({ lv: 3, allies: true }, 500), o3 = w3.stats.outcome, kg = w3.G.structs.find(s => s.type === 'keepGate');
  check(o3 && (o3.type !== 'held' || o3.scroll === (kg.hp >= kg.max ? 1 : 0)), '3단계: 내성문이 멀쩡하게 막았을 때만 주문서 1장(' + (o3.type === 'held' ? '성공 · 주문서 ' + o3.scroll + ' · 골드 ' + o3.gold : '실패') + ')');
  const plain = go({ raid: false, lv: 1, count: 50 }, 200); check(!plain.stats.outcome, '옛 방식에는 결산 없음'); }

// 3-14. 폭탄병 자폭(동·북문 파쇄병): 구조물에 닿으면 suicideDmg 를 주고 사라짐. 10부 1차 값(자폭 120, 옆 아군 15%, 포대는 폭탄병 먼저)
check(L.enemyRoles.breacher.suicideDmg === 120 && L.raids.suicideSplash === .15 && L.raids.towerFirst === 'breacher' && L.raids.timing.burstRatio === .25 && L.wall.keepGateHp.join() === '240,330,440,500,850', '10부 1차 밸런스 값');
check(L.allies.guards.join() === '6,8,11,14,18' && L.allies.guardHp === 170 && L.wall.towerRange.join() === '0.1,0.15,0.22,0.28,0.35' && L.enemyRoles.breacher.spdMul === 1.1 && L.enemyRoles.boss.slamDmg5 === 320, '10부 2차 밸런스 값(덫판 빼고 5개)');
for (const lv of [1, 2, 3, 4, 5]) for (const w of L.raids[lv].waves) for (const g of w.groups) check(Math.abs(Object.values(g.mix).reduce((a, b) => a + b, 0) - 1) < 1e-9, lv + '단계 물결 구성 합 1');
{ const one = (gate, extra) => Object.assign({}, L, { raids: Object.assign({}, L.raids, extra, { 1: { reward: L.raids[1].reward, waves: [{ dur: 6, groups: [{ gate, delay: 0, count: 30, mix: { breacher: 1 } }] }] } }) });
  const run = (LL, o) => { const s = CastleLab.createSim(LL, Object.assign({ raid: true, lv: 1, seed: 7, towers: false }, o)); for (let t = 0; t < 20 * 200 && !s.stats.result; t++) s.step(.05); return s; };
  const e = run(one('E')), w = run(one('W')), off = run(one('E', { suicideSides: [] })), plain = run(one('E'), { roles: false });
  check(L.raids.suicideSides.join() === 'east,north' && e.stats.suicides >= 2 && e.stats.suicides === e.stats.breachHits && e.stats.killed >= e.stats.suicides, '동문 파쇄병은 닿는 순간 자폭(' + e.stats.suicides + '마리, 맞은 횟수와 같음)');
  check(w.stats.suicides === 0 && w.stats.breachHits > 0 && off.stats.suicides === 0 && plain.stats.suicides === 0, '서문 파쇄병은 자폭하지 않고 계속 부숨 · 표를 비우면 자폭 없음');
  const ea = run(one('E'), { allies: true }); check(ea.stats.suicides <= e.stats.suicides, '아군이 먼저 잡으면 자폭 수가 줄어듦(' + e.stats.suicides + ' → ' + ea.stats.suicides + ')'); }

// 4. 본편 연결: 설정 단추 하나, 게임 규칙은 그대로
const html = readFile(root + '/index.html'), game = readFile(root + '/js/game.js'), lab = readFile(root + '/js/castle_lab.js');
check(/data-castle-lab/.test(html) && html.indexOf('js/castle_layouts.js') < html.indexOf('js/castle_lab.js') && html.indexOf('js/castle_lab.js') < html.indexOf('js/game.js') && /data-new-castle/.test(html) && /rp_new_castle/.test(game), '설정에 [새 성 외곽(시험)]·[새 성으로 바꾸기(시험)] 단추 · 읽는 순서(성 배치가 game.js 앞)');
check(game.includes('window.CastleLab?.covering?.()'), '시험판이 덮는 동안 게임 멈춤');
check(!/GAME\.|localStorage|\bS\./.test(lab), '시험판은 게임 상태·저장을 건드리지 않음');
check(CastleLab.covering() === false, '열기 전에는 덮지 않음');
print(fails ? 'FAIL ' + fails + '건' : 'v235u-castle-lab 통과');
if (fails) quit(1);
