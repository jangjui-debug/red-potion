// game/에서 jsc tools/v121-art3d.js -- .
// v1.21 3D 그림 묶음: 단추로 고르면 dir_3d에 있는 4직업만 바뀌고, 약장수·법사·몬스터는 옛 그림 그대로.
const root = arguments[0] || '.';
function check(ok, label) { if (!ok) throw Error(label); }
const metaPath = 'art/px/dir_3d/units.json';
const units = JSON.parse(readFile(root + '/' + metaPath));
globalThis.window = globalThis;
load(root + '/js/art_dir3d_file_meta.js');
check(JSON.stringify(DIR_3D_FILE_META) === JSON.stringify(units), '로컬 파일용 칸 정보와 units.json 일치');
for (const u of ['knight','archer','berserker','dual']) { const k = units[u] && (units[u].scale || 1); check(units[u] && units[u].cell * k === 64 && units[u].ay * k === 60, '3D 칸 정보(화면 크기 64 기준) '+u); }
// Exercise an explicitly partial manifest even after these roles gain production art.
const partial = {...units};
for (const kind of ['peddler','mage','wolf','knightW']) delete partial[kind];
check(!partial.peddler && !partial.mage, '부분 등록표의 약장수·법사 옛 그림 조건');

const fetched = [], newUnits = JSON.parse(readFile(root + '/art/px/dir_new/units.json'));
let newReads = 0;
globalThis.fetch = async path => {
  if (path === 'art/px/dir_new/units.json') { newReads++; return {ok:true, json:async () => newUnits}; }
  if (path !== metaPath) return {ok:false};
  fetched.push(path);
  return {ok:true, json:async () => partial};
};
globalThis.localStorage = { values:new Map(), getItem(k) { return this.values.get(k); }, setItem(k,v) { this.values.set(k,v); } };
const requested = new Map(), tags = new Map();
globalThis.Image = class {
  set src(path) {
    this.path = path;
    check(!requested.has(path), '한 번만 요청 '+path);
    requested.set(path,this);
    if (path.startsWith('art/px/dir/')) this.naturalWidth = 512;
  }
};
globalThis.HTMLElement = class { toggleAttribute(n,on) { this[n] = on; } appendChild(el) { return this.firstElementChild = el; } };
globalThis.customElements = {define(name,tag) { tags.set(name,tag); }};
globalThis.document = {
  createElement(tag) {
    if (tag === 'script') return {};
    return {width:0, height:0, getContext() { return {drawImage() {}, fillRect() {}, getImageData() { throw {name:'SecurityError'}; }}; }};
  },
  head:{appendChild() {}}, querySelectorAll() { return []; }
};
load(root + '/js/art_dir.js');
check(DIR8.style === 'old' && fetched.length === 0, '기본은 옛 그림, 3D 요청 없음');
check(DIR8.frameInfo('knight','idle',0,0).image.path === 'art/px/dir/knight_idle.png', '옛 기사');

DIR8.setStyle('3d');
check(DIR8.style === '3d' && localStorage.getItem('rp_art_style') === '3d', '3D 저장');
DIR8.frameInfo('knight','idle',0,0);      // 칸 정보 요청 시작
DIR8.frameInfo('archer','idle',0,0);
drainMicrotasks();
check(fetched.length === 1, '3D 칸 정보 한 번 요청');
function finish(path) { const im = requested.get(path); check(im, '읽기 시작 '+path); im.naturalWidth = 512; im.onload?.(); }
function expect3d(unit, act) {
  const f = DIR8.frameInfo(unit, act, 0, 1);
  check(f && f.newArt && f.image.path === 'art/px/dir_3d/'+unit+'_'+act+'.png' && f.w * f.scale === 64 && f.ax * f.scale === 32 && f.ay * f.scale === 60, '3D '+unit+' '+act);
}
for (const u of ['knight','archer','berserker','dual']) for (const act of Object.keys(DIR8.UNITS[u].acts)) {
  DIR8.frameInfo(u, act, 0, 1);
  finish('art/px/dir_3d/'+u+'_'+act+'.png');
  expect3d(u, act);
  check(readFile(root+'/art/px/dir_3d/'+u+'_'+act+'.png').length > 0, '파일 있음 '+u+'_'+act);
}
for (const u of ['berserker','mage']) requested.get('art/px/dir/'+u+'_idle.png').onload();   // 옛 시트 도착 → 약장수·법사 굽기
// 약장수는 옛 광전사에서 구운 그림, 법사·몬스터도 옛 그림 그대로.
// 3D 묶음에 없는 몬스터는 새 그림(96칸)에서 빌려 온다.
DIR8.frameInfo('wolf','idle',0,0); drainMicrotasks();
check(newReads === 1, '3D에서 몬스터용 새 그림 칸 정보 읽기');
DIR8.frameInfo('wolf','idle',0,1);
finish('art/px/dir_new/wolf_idle.png');
{ const f = DIR8.frameInfo('wolf','idle',0,1);
  check(f && f.newArt && f.image.path === 'art/px/dir_new/wolf_idle.png' && f.w === newUnits.wolf.cell && f.ay === newUnits.wolf.ay, '3D 고르면 늑대는 새 그림'); }
check(!requested.has('art/px/dir_new/knight_idle.png'), '주인공은 새 그림 대신 3D');
for (const [u, label] of [['peddler','약장수'],['mage','법사']]) {
  const f = DIR8.frameInfo(u, 'idle', 0, 0);
  check(f && !f.newArt, label+' 옛 그림 유지');
  check(![...requested.keys()].some(p => p.includes('/dir_3d/'+u+'_')), label+' 3D 요청 없음');
}
check(DIR8.heroUnit('knight','female','idle') === 'knight', '3D에선 여자 기사도 3D 기사 그림');
DIR8.setStyle('new');
check(DIR8.style === 'new', '새 그림으로 바꾸기');
check(!DIR8.frameInfo('knight','idle',0,0)?.newArt || DIR8.frameInfo('knight','idle',0,0).image.path.includes('/dir_new/'), '새 그림 고르면 3D 안 씀');
DIR8.setStyle('old');
check(!DIR8.frameInfo('knight','idle',0,0).newArt, '옛 그림 되돌리기');
DIR8.setStyle('3d');
expect3d('knight','idle');
check(fetched.length === 1, '다시 골라도 칸 정보 재요청 없음');
const html = readFile(root+'/index.html');
check(html.includes('data-art-style="3d"'), '설정 단추');
print('v1.21 통과 · 3D 그림 4직업 전 동작, 몬스터는 새 그림, 약장수·법사 옛 그림, 여자 기사, 단추');
