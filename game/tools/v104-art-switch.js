// game/에서 jsc tools/v104-art-switch.js -- .
const root = arguments[0] || '.';
function check(ok, label) { if (!ok) throw Error(label); }
const metaPath = 'art/px/dir_new/units.json';
const units = JSON.parse(readFile(root + '/' + metaPath));
globalThis.window = globalThis;
load(root + '/js/art_dir_file_meta.js');
check(JSON.stringify(DIR_NEW_FILE_META) === JSON.stringify(units), '로컬 파일용 칸 정보와 units.json 일치');

// 고의로 서로 다른 기준점, 늦게 도착하는 시트, 빠진 동작을 만든다.
const meta = {...units, slime:{cell:80, ax:37, ay:75}};
let reads = 0;
globalThis.fetch = async path => {
  check(path === metaPath, '칸 정보 경로');
  reads++;
  return {ok:true, json:async () => meta};
};
globalThis.localStorage = {
  values:new Map(), getItem(k) { return this.values.get(k); },
  setItem(k,v) { this.values.set(k,v); }
};
const requested = new Map(), icons = [], tags = new Map(), packs = [];
globalThis.Image = class {
  set src(path) {
    this.path = path;
    check(!requested.has(path), '한 번만 요청 '+path);
    requested.set(path,this);
    if (path.startsWith('art/px/dir/') && !path.includes('W_')) this.naturalWidth = 512;
  }
};
globalThis.HTMLElement = class {
  toggleAttribute(name, on) { this[name] = on; }
  appendChild(el) { return this.firstElementChild = el; }
};
globalThis.customElements = {define(name,tag) { tags.set(name,tag); }};
globalThis.document = {
  createElement(tag) {
    if (tag === 'script') return {};
    return {getContext() { return {drawImage:(...args) => { this.drawn = args; }}; }};
  },
  head:{appendChild(script) { packs.push(script); }},
  querySelectorAll(selector) {
    return icons.filter(icon => selector === 'hero-portrait' || selector.includes('"'+icon.dataset.act+'"'));
  }
};
function finish(dir,unit,act) {
  const path = 'art/px/'+dir+'/'+unit+'_'+act+'.png', image = requested.get(path);
  check(image,'읽기 시작 '+path);
  image.naturalWidth = 768;
  image.onload();
}
function expect(unit,act,dir,cell,ax,ay) {
  const f = DIR8.frameInfo(unit,act,0,1);
  check(f && f.image.path === 'art/px/'+dir+'/'+unit+'_'+act+'.png', unit+' '+act+' 시트 '+dir);
  check(f.w===cell && f.h===cell && f.sx===cell && f.sy===2*cell && f.face===-1, '칸·방향·장 '+unit);
  check(f.ax===ax && f.ay===ay, '발 기준점 '+unit);
}
function icon(cls,gender,act) {
  const el = new (tags.get('hero-portrait'))();
  el.dataset = {cls,gender,act};
  icons.push(el);
  el.connectedCallback();
  return el;
}
function boot() {
  requested.clear(); icons.length = 0;
  load(root+'/js/art_dir.js');
}
boot();
const card = icon('knight','female','idle'), dead = icon('knight','female','die');
expect('knight','idle','dir',64,32,60);
check(DIR8.style==='old' && reads===0 && ![...requested.keys()].some(p=>p.includes('/dir_new/')), '옛 기본값과 요청 없음');
DIR8.setStyle('new');
drainMicrotasks();
check(reads===1, '여러 초상화가 칸 정보를 한 번만 읽음');
finish('dir_new','knight','idle');
check(card.firstElementChild.drawn[0].path.endsWith('/dir_new/knight_idle.png'), '새 여자 대기를 읽는 동안 새 남자 대기');
finish('dir_new','knightW','idle');
check(card['data-variant'] && card.firstElementChild.width===96, '열린 무기 카드에 새 여자 기사 적용');
expect('knightW','idle','dir_new',96,48,92);
check(DIR8.heroUnit('knight','female','walk')==='knight','여자 걷기만 없으면 남자 걷기');
expect('knight','walk','dir',64,32,60);
finish('dir_new','knight','walk');
expect('knight','walk','dir_new',96,48,92);
finish('dir','knightW','die');
finish('dir_new','knight','die');
check(dead.firstElementChild.drawn[0].path.endsWith('/dir/knightW_die.png') &&
  dead.firstElementChild.drawn[1]===5*64, '여자 새 동작 누락 시 옛 여자 마지막 장');
expect('archer','idle','dir',64,32,60);
check(!requested.has('art/px/dir_new/archer_idle.png'), '새 유닛 목록에 없는 궁수');
expect('wolf','idle','dir',64,32,60);
finish('dir_new','wolf','idle');
expect('wolf','idle','dir_new',96,48,92);
expect('slime','idle','dir',64,32,60);
finish('dir_new','slime','idle');
expect('slime','idle','dir_new',80,37,75);
expect('slime','walk','dir',64,32,60);
const draws = [];
DIR8.draw({save(){}, restore(){}, translate(...v){draws.push(v);}, scale(){},
  drawImage(...v){draws.push(v);}}, 'slime','idle',2,0,120,170);
check(draws[0][0]===120 && draws[0][1]===170 && draws[1][5]===-37 && draws[1][6]===-75, '그리는 위치와 발 기준점');
DIR8.setStyle('old');
finish('dir_new','knightW','die');
check(card.firstElementChild.width===64 && dead.firstElementChild.width===64, '늦은 응답 뒤에도 옛 초상화');
DIR8.setStyle('new');
check(dead.firstElementChild.width===96 && dead.firstElementChild.drawn[1]===5*96, '다시 고르면 새 여자 쓰러짐 마지막 장');
boot();
check(DIR8.style==='new', '재시작 후 새 설정 복원');

// 웹 묶음에 여자 유닛의 대기만 있는 경우. 누락한 PNG를 낱개로 요청하지 않는다.
globalThis.ART_PACK = {};
DIR8.heroUnit('knight','female','idle');
drainMicrotasks();
DIR8.heroUnit('knight','female','idle');
DIR8.heroUnit('knight','female','die');
check(packs.length===1 && packs[0].src==='js/dirnew_knightW.js','유닛당 한 묶음만 요청');
ART_PACK['art/px/dir_new/knightW_idle.png'] = 'fixture';
packs[0].onload();
DIR8.heroUnit('knight','female','idle');
finish('dir_new','knightW','idle');
check(DIR8.heroUnit('knight','female','idle')==='knightW' &&
  DIR8.heroUnit('knight','female','die')==='knight' && !requested.has('art/px/dir_new/knightW_die.png'),
  '부분 묶음의 동작별 여자 대체');
DIR8.setStyle('old');
boot();
check(DIR8.style==='old','재시작 후 옛 설정 복원');
print('v1.04 통과 · 그림 전환·저장, 동작별 대체, 여자 우선순위, 초상화·발 기준점, 부분 웹 묶음');
