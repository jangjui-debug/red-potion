// game/에서 jsc tools/v235r-astra-knight.js -- .
// 아스트라 기사 시험 그림: 단추를 켜면 기사만 192칸 그림으로, 끄면 그대로. 그림 파일 크기도 확인한다.
const root = arguments[0] || '.';
let fails = 0;
function check(ok, label) { if (!ok) { fails++; print('FAIL ' + label); } }
globalThis.window = globalThis;
load(root + '/js/art_dir_astra_file_meta.js');
const meta = DIR_ASTRA_META.knight;
check(meta.cell === 192 && meta.ax === 96 && meta.ay === 184, '칸 192 · 발 기준점');
check(JSON.stringify(JSON.parse(readFile(root + '/art/px/dir_astra/units.json'))) === JSON.stringify(DIR_ASTRA_META), 'units.json 과 js 사본 일치');
// 동작 여러 개를 세로로 쌓은 묶음 시트(웹 묶음 파일 수 한도 때문에 두 장): 동작 하나 = 5줄, at = 몇 번째 묶음
function pngSize(name) {
  const b = readFile(root + '/art/px/dir_astra/' + name + '.png', 'binary');
  return [(b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0];
}
// 시험 몬스터(고블린·슬라임): 있으면 같은 규칙(묶음 시트, 5줄)인지 본다
const allSheets = new Map();   // 파일 이름 → 가로 장 수
for (const [unit, u] of Object.entries(DIR_ASTRA_META)) {
  if (u.file) {   // 한 파일에 묶은 경우: 제 자리(ox, oy)에, 동작 기둥(동작별 ox)마다 동작 × 줄 수만큼 들어가 있는지
    const pack = u.file.replace(/\.png$/, ''), [w, h] = pngSize(pack), rows = u.rows ? 3 : 5, cols = {};
    for (const s of Object.values(u.acts)) (cols[s.ox | 0] ||= []).push(s);
    let fits = w * h <= 16777216 && w <= 4096 && h <= 4800;
    for (const [cx, list] of Object.entries(cols)) fits = fits && (u.ox | 0) + (+cx) + Math.max(...list.map(s => s.n)) * u.cell <= w && (u.oy | 0) + list.length * rows * u.cell <= h && list.map(s => s.at).sort().join() === list.map((_, i) => i).join();
    check(fits && (!u.rows || u.rows.join() === '0,1,1,2,2'), unit + ' 묶음 ' + u.file + ' ' + w + 'x' + h + ' 안의 제 자리·묶음 번호');
    if (u.acts.idle) allSheets.set(pack, [w / u.cell, u.cell]);   // 서 있기가 없는 침공 묶음은 본편이 읽지 않는다(새 성 시험 화면 전용)
    const folk = ['merchant', 'smith', 'coachman', 'alchemist', 'captain', 'sentry', 'villagerm', 'villagerf', 'adventurer'].includes(unit);   // 성 안 사람은 서 있는 그림만(둘은 걷기도) — 싸우는 동작이 없다
    check((folk ? u.acts.idle && !u.acts.atkA : u.acts.walk && u.acts.atkA) && u.ax === u.cell / 2 && u.ay < u.cell, unit + ' 기본 동작·발 기준점');
    continue;
  }
  const groups = {};
  for (const [act, spec] of Object.entries(u.acts)) (groups[spec.sheet] ||= []).push(spec);
  for (const [name, list] of Object.entries(groups)) {
    const [w, h] = pngSize(unit + '_' + name), n = Math.max(...list.map(s => s.n));
    check(w === n * u.cell && h === list.length * 5 * u.cell && w * h <= 16777216, unit + '_' + name + ' 시트 크기 ' + w + 'x' + h);
    allSheets.set(unit + '_' + name, [n, u.cell]);
  }
  const pullOnly = unit === 'peddlerpull';   // v2.43e 행상 수레 끌기: 걷기·달리기만 있는 유닛(서 있기·공격은 peddler 그림)
  check((pullOnly ? u.acts.walk && u.acts.run && !u.acts.idle : u.acts.idle && u.acts.walk && u.acts.atkA) && u.ax === u.cell / 2 && u.ay < u.cell, unit + ' 기본 동작·발 기준점');
}
// 기사: 동작 두 기둥(move·atk)을 옆으로 붙인 한 파일(v2.37a). 동작의 ox 가 제 기둥
{ const [w, h] = pngSize('knight'); check(meta.file === 'knight.png' && w === 2 * 8 * 192 && h === 5 * 5 * 192 && meta.acts.walk.ox === 0 && meta.acts.atkA.ox === 8 * 192, '기사 한 파일 ' + w + 'x' + h + ', 공격 기둥은 오른쪽'); }
globalThis.fetch = async () => ({ok:false});
globalThis.localStorage = { values:new Map(), getItem(k) { return this.values.get(k) ?? null; }, setItem(k, v) { this.values.set(k, String(v)); } };
const requested = new Map();
globalThis.Image = class {
  set src(path) { this.path = path; requested.set(path, this); if (path.startsWith('art/px/dir/')) this.naturalWidth = 512; }
};
globalThis.HTMLElement = class { toggleAttribute() {} appendChild(el) { return this.firstElementChild = el; } };
globalThis.customElements = { define() {} };
globalThis.document = { createElement() { return { getContext() { return { drawImage() {} }; } }; }, head:{ appendChild() {} }, querySelectorAll() { return []; } };
load(root + '/js/art_dir.js');
function finish(name) {
  const im = requested.get('art/px/dir_astra/' + name + '.png');
  check(!!im, '읽기 시작 ' + name);
  if (im) { im.naturalWidth = allSheets.get(name)[0] * allSheets.get(name)[1]; im.onload(); }
}
const AT = act => meta.acts[act].at * 5 * 192;
// 꺼져 있으면 아무것도 읽지 않고 옛 그림 그대로
check(DIR8.astra === 0, '기본은 끔');
let f = DIR8.frameInfo('knight', 'idle', 2, 0);
check(f && f.w === 64 && !f.astra, '끔: 옛 기사 64칸');
check(![...requested.keys()].some(p => p.includes('dir_astra')), '끔: 시험 그림을 읽지 않음');
const oldN = DIR8.unitActs('knight').atkA.n;
// 켜기(크게)
check(DIR8.setAstra(1) === 1 && localStorage.getItem('rp_astra_knight') === '1', '켬 저장');
{ const pre = [...requested.keys()].filter(p => p.includes('dir_astra')); check(pre.length === 1 && pre[0].endsWith('knight.png'), '켤 때는 기사 그림만 미리 부른다(v2.39b, 폰 메모리): ' + pre.join()); }
DIR8.astraWarmAll();   // 아래 확인들은 그림이 불려 있어야 한다
f = DIR8.frameInfo('knight', 'idle', 2, 0);
check(f && f.w === 64, '읽는 동안에는 옛 그림');
for (const name of allSheets.keys()) finish(name);
check([...requested.keys()].filter(p => p.includes('dir_astra')).length === allSheets.size && allSheets.has('knight'), '시험 그림은 묶음 파일만 읽음(기사 한 장)');
f = DIR8.frameInfo('knight', 'atkA', 2, 3);
check(f && f.astra && f.w === 192 && f.h === 192 && f.sx === meta.acts.atkA.ox + 3 * 192 && f.sy === AT('atkA') && f.image.path.endsWith('knight.png') && f.ax === 96 && f.ay === 184 && f.scale === 1 && f.face === 1, '크게: 192칸 정면 줄 3번 장');
f = DIR8.frameInfo('knight', 'walk', 0, 99);
check(f && f.sx === 7 * 192 && f.sy === AT('walk') + 2 * 192 && f.image.path.endsWith('knight.png') && f.face === -1, '동쪽은 옆 줄 좌우 반전, 장 번호는 끝에서 멈춤');
check(DIR8.unitActs('knightS').atkA.n === 8 && DIR8.unitActs('knight').atkA.imp === 4 && oldN === 12, '동작 장 수는 시험 그림 기준(8장)');
check(DIR8.has('knightP', 'atkH') && DIR8.frameInfo('knightSW', 'atkC', 2, 0).sy === AT('atkC'), '무기·성별 기사도 같은 그림, 찌르기는 제 그림');
f = DIR8.frameInfo('knight', 'hitH', 2, 9);
check(f.sy === AT('hitM') && f.sx === 192 && DIR8.frameInfo('knight', 'guard', 2, 5).sx === 0 && DIR8.frameInfo('knight', 'guard', 2, 5).sy === AT('idle'), '없는 동작은 가까운 동작으로(hitH→hitM, 막기→서기 첫 장)');
for (const act of ['idle', 'walk', 'run', 'atkA', 'atkB', 'atkC', 'atkD', 'atkH', 'hitM', 'die']) check(!!meta.acts[act], act + ' 그림 있음');
f = DIR8.frameInfo('knight', 'atkD', 3, 2);
check(f.sy === AT('atkD') + 192 && f.face === 1 && DIR8.frameInfo('knight', 'atkD', 1, 2).face === -1 && DIR8.frameInfo('knight', 'atkD', 5, 2).sy === AT('atkD') + 3 * 192, '대각선은 제 줄(SW 1줄, NW 3줄), 오른쪽은 반전');
check(DIR8.frameInfo('knight', 'run', 2, 0).sy === AT('run') && DIR8.unitActs('knight').run.ms === meta.acts.run.ms && DIR8.unitActs('knight').run.ms < DIR8.unitActs('knight').walk.ms, '달리기는 제 그림·제 박자');
f = DIR8.frameInfo('knight', 'down', 2, 0);
check(f.sy === AT('die') && f.sx === 5 * 192 && DIR8.frameInfo('knight', 'idle', 2, 99).sx === 5 * 192, '쓰러져 있기는 죽음 마지막 장, 장 수는 동작별(서기 6장)');
check(!DIR8.frameInfo('knightS_g2', 'idle', 2, 0)?.astra && !DIR8.frameInfo('thrower', 'idle', 2, 0)?.astra, '등급 문지기·몬스터·다른 직업은 그대로');
check(!!DIR8.frameInfo('archer', 'idle', 2, 0)?.astra && !!DIR8.frameInfo('crossbow', 'atkA', 2, 0)?.astra && !!DIR8.frameInfo('crossbowH', 'run', 2, 0)?.astra, '장궁수·석궁수(무기 변형 포함)는 새 그림(v2.38t·v)');
check(!!DIR8.frameInfo('wizard', 'atkA', 2, 0)?.astra && !!DIR8.frameInfo('wizardB', 'idle', 2, 0)?.astra, '마법사(변형 포함)는 새 그림(v2.38w)');
for (const k of ['wolf', 'boar', 'skelSoldier']) for (const a of ['idle', 'walk', 'atkA', 'hitM', 'die']) for (const s of [0, 2, 4, 6]) { const f = DIR8.frameInfo(k, a, s, 0); check(!!f?.astra && f.sy % f.h === 0 && f.sy + f.h <= 2880, '들판 ' + k + ' ' + a + ' 방향 ' + s + ' 새 그림·줄 범위(v2.38x)'); }
for (const k of ['skelarcher', 'bomber', 'rockGob', 'wolfrider', 'ogre', 'orc', 'orcSpear', 'bigbear', 'wraithCaster', 'skelarcherD', 'orcB', 'wilddog', 'wilddogC', 'ghoul', 'ghoulB', 'gobChief', 'gobDrummer', 'gobDrummerD', 'orcShield', 'orcHorn', 'orcrider', 'orcriderB', 'quillboar', 'silverWolf', 'scrapGob', 'scrapGobC', 'graveGiant', 'soulJar', 'venomSlime', 'paleGhoul', 'ramcrew']) for (const a of ['idle', 'walk', 'atkA', 'hitM', 'die']) for (const s of [0, 2, 4, 6]) { const f = DIR8.frameInfo(k, a, s, 0); if (!f?.astra) { check(false, '들판 둘째 무리 새 그림: ' + k + ' ' + a + ' ' + s); break; } }
const draws = [];
DIR8.draw({ save() {}, restore() {}, translate() {}, scale(...v) { draws.push(['scale', ...v]); }, drawImage(...v) { draws.push(v); } }, 'knight', 'idle', 2, 0, 100, 100, 0, { dye:{ key:'1-1', hue:200 } });
check(draws.length === 1 && draws[0][0].path.endsWith('knight.png') && draws[0][5] === -96 && draws[0][6] === -184, '크게: 물들이지 않고 발 기준점에 그림');
// 시험 몬스터: 고블린·슬라임과 그 차림만 바뀌고, 없는 동작은 가까운 동작으로
for (const unit of ['goblin', 'slime']) {
  const u = DIR_ASTRA_META[unit];
  if (!u) continue;
  f = DIR8.frameInfo(unit, 'atkB', 4, 2);
  check(f && f.astra && f.w === u.cell && f.sx === (u.ox | 0) + 2 * u.cell && f.sy === (u.oy | 0) + (u.acts.atkA.at * 5 + 2) * u.cell && f.image.path.endsWith(u.file || unit + '_all.png'), unit + ': 제 칸 크기, atkB→atkA, 서쪽은 옆 줄');
  check(DIR8.frameInfo(unit + 'C', 'idle', 2, 0)?.astra && DIR8.unitActs(unit + 'B').atkA.n === u.acts.atkA.n && DIR8.unitActs(unit).run.ms < DIR8.unitActs(unit).walk.ms, unit + ': 차림 B·C·D도 같은 그림, 달리기는 걷기를 빠르게');
  for (const act of ['idle', 'walk', 'run', 'atkA', 'atkB', 'hitL', 'hitM', 'hitH', 'die', 'down', 'fly']) check(!!DIR8.unitActs(unit)[act] && DIR8.has(unit, act), unit + ' ' + act + ' 동작 정보');
}
// v2.39u 다른 땅 종은 기본 종의 새 그림을 물들여 쓴다(전용 그림이 오기 전까지)
  for (const k of ['iceSlime', 'bison', 'raider', 'hound', 'ironOrc', 'mummy', 'frostBear']) check(DIR8.frameInfo(k, 'idle', 2, 0)?.astra === true, k + ' 새 그림(물들임)');
  check(!DIR8.frameInfo('notAKind', 'idle', 2, 0)?.astra, '없는 종은 그대로');
// v2.39i 들판 둘째 무리 아홉 종: 다섯 동작 × 네 방향이 새 그림(검사 뒤쪽 astraWarmAll 이후에 다시 본다)
// 같은 크기
check(DIR8.setAstra(2) === 2, '같은 크기');
f = DIR8.frameInfo('knight', 'idle', 2, 0);
check(f.astra && f.scale === .5, '같은 크기: 절반으로 줄여 그림');
// 끄면 원래대로
DIR8.setAstra(0);
f = DIR8.frameInfo('knight', 'idle', 2, 0);
check(f && f.w === 64 && !f.astra && DIR8.unitActs('knight').atkA.n === oldN, '끄면 옛 그림·옛 장 수');
check(DIR8.setAstra(7) === 2 && DIR8.setAstra(-3) === 0, '범위를 벗어난 값은 잘라 냄');
// 게임 쪽 연결
const html = readFile(root + '/index.html'), gfx = readFile(root + '/js/gfx.js');
check(html.indexOf('art_dir_astra_file_meta.js') > 0 && html.indexOf('art_dir_astra_file_meta.js') < html.indexOf('js/art_dir.js"'), '그림 정보를 art_dir.js 보다 먼저 읽음');
check(/data-astra-knight/.test(html) && /astraKnight/.test(gfx) && gfx.includes('DIR8.setAstra([2, 0, 1][DIR8.astra] ?? 0)'), '설정 단추: 끔 → 같은 크기 → 크게');
print(fails ? 'FAIL ' + fails + '건' : 'v235r-astra-knight 통과');
if (fails) quit(1);
