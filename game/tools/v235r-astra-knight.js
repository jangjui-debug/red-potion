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
for (const [act, spec] of Object.entries(meta.acts)) {
  const b = readFile(root + '/art/px/dir_astra/knight_' + act + '.png', 'binary');
  const w = (b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, h = (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0;
  check(w === spec.n * 192 && h === 5 * 192, act + ' 시트 크기 ' + w + 'x' + h);
}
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
function finish(act) {
  const im = requested.get('art/px/dir_astra/knight_' + act + '.png');
  check(!!im, '읽기 시작 ' + act);
  if (im) { im.naturalWidth = meta.acts[act].n * 192; im.onload(); }
}
// 꺼져 있으면 아무것도 읽지 않고 옛 그림 그대로
check(DIR8.astra === 0, '기본은 끔');
let f = DIR8.frameInfo('knight', 'idle', 2, 0);
check(f && f.w === 64 && !f.astra, '끔: 옛 기사 64칸');
check(![...requested.keys()].some(p => p.includes('dir_astra')), '끔: 시험 그림을 읽지 않음');
const oldN = DIR8.unitActs('knight').atkA.n;
// 켜기(크게)
check(DIR8.setAstra(1) === 1 && localStorage.getItem('rp_astra_knight') === '1', '켬 저장');
f = DIR8.frameInfo('knight', 'idle', 2, 0);
check(f && f.w === 64, '읽는 동안에는 옛 그림');
for (const act of Object.keys(meta.acts)) finish(act);
f = DIR8.frameInfo('knight', 'atkA', 2, 3);
check(f && f.astra && f.w === 192 && f.h === 192 && f.sx === 3 * 192 && f.sy === 0 && f.ax === 96 && f.ay === 184 && f.scale === 1 && f.face === 1, '크게: 192칸 정면 줄 3번 장');
f = DIR8.frameInfo('knight', 'walk', 0, 99);
check(f && f.sx === 7 * 192 && f.sy === 2 * 192 && f.face === -1, '동쪽은 옆 줄 좌우 반전, 장 번호는 끝에서 멈춤');
check(DIR8.unitActs('knightS').atkA.n === 8 && DIR8.unitActs('knight').atkA.imp === 4 && oldN === 12, '동작 장 수는 시험 그림 기준(8장)');
check(DIR8.has('knightP', 'atkH') && DIR8.frameInfo('knightSW', 'atkC', 2, 0).image.path.endsWith('knight_atkA.png'), '없는 동작은 가까운 동작으로(atkC→atkA), 무기·성별 기사도 같은 그림');
check(DIR8.frameInfo('knight', 'run', 2, 0).image.path.endsWith('knight_walk.png') && DIR8.unitActs('knight').run.ms < DIR8.unitActs('knight').walk.ms, '달리기는 걷기를 빠르게');
f = DIR8.frameInfo('knight', 'down', 2, 0);
check(f.image.path.endsWith('knight_die.png') && f.sx === 5 * 192, '쓰러져 있기는 죽음 마지막 장');
check(!DIR8.frameInfo('knightS_g2', 'idle', 2, 0)?.astra && !DIR8.frameInfo('wolf', 'idle', 2, 0)?.astra && !DIR8.frameInfo('crossbow', 'idle', 2, 0)?.astra, '등급 문지기·몬스터·다른 직업은 그대로');
const draws = [];
DIR8.draw({ save() {}, restore() {}, translate() {}, scale(...v) { draws.push(['scale', ...v]); }, drawImage(...v) { draws.push(v); } }, 'knight', 'idle', 2, 0, 100, 100, 0, { dye:{ key:'1-1', hue:200 } });
check(draws.length === 1 && draws[0][0].path.endsWith('knight_idle.png') && draws[0][5] === -96 && draws[0][6] === -184, '크게: 물들이지 않고 발 기준점에 그림');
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
