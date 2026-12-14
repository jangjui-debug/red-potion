// game/에서 jsc tools/v161-dir3d-port.js -- .
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
function check(ok, label) { if (!ok) throw Error(label); }

const dir = 'art/px/dir_3d/';
const units = JSON.parse(readFile(root+'/'+dir+'units.json'));
load(root+'/js/art_dir3d_file_meta.js');
check(JSON.stringify(units) === JSON.stringify(DIR_3D_FILE_META),'로컬 메타 일치');
const sizes = new Map();
for (const [kind,u] of Object.entries(units)) {
  check([64,96].includes(u.cell*u.scale) && u.ax*u.scale === u.cell*u.scale/2 &&
    u.ay*u.scale === u.cell*u.scale*15/16,kind+' 화면 기준점');
  for (const act of u.acts instanceof Array ? u.acts : Object.keys(u.acts || DIR8.UNITS[kind].acts)) {
    const path = dir+kind+'_'+act+'.png', bytes = readFile(root+'/'+path,'binary');
    const png = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const w = png.getUint32(16), h = png.getUint32(20);
    check(png.getUint32(0) === 0x89504e47 && h === u.cell*5 && w > 0 && w%u.cell === 0,path);
    sizes.set(path,w);
  }
}
const resident = {...units.knight,acts:['idle','walk']};
const fighter = {...units.knight,acts:{idle:{},walk:{},run:{},atkA:{},atkB:{},hit:{},die:{ms:137}}};
const requests = [];
globalThis.fetch = async path => ({ok:true,json:async () => path.startsWith(dir) ?
  {...units, zz_test_resident:resident, zz_test_fighter:fighter} : JSON.parse(readFile(root+'/'+path))});
globalThis.Image = class {
  set src(path) {
    this.path = path; requests.push(path);
    this.naturalWidth = sizes.get(path) || (path.startsWith(dir) ? 128*5 : 512);
  }
};
for (const style of ['old','new','3d']) {
  DIR8.setStyle(style);
  // Reserve an optional unit in this loader only to test an absent 3D/new asset.
  (0,eval)(readFile(root+'/js/art_dir.js').replace("snowWolf:['wolf'", "zz_test_optional:['wolf','#abc',.8,null],snowWolf:['wolf'").replace("new Set(['snowWolf'", "new Set(['zz_test_optional','snowWolf'"));
  check(DIR8.style === style,'그림 설정 복원 '+style);
}
DIR8.frameInfo('knight','idle',0,0); drainMicrotasks();
function expect(kind,request,act,index,frame) {
  const f = DIR8.frameInfo(kind,request,2,frame);
  check(f && f.image.path === dir+kind+'_'+act+'.png' && f.sx === index*128,kind+' '+request+' → '+act+' '+index);
  return f;
}
check(DIR8.hasOwn('3d','zz_test_resident') && DIR8.UNITS.zz_test_resident.cell === 64,'동적 등록');
for (const [req,act,idx] of [
  ['talk','idle',2],['work','idle',2],['run','walk',2],['atkC','walk',2],
  ['guard','idle',0],['hitL','idle',0],['down','idle',0],['die','idle',4],['fly','idle',4]
]) expect('zz_test_resident',req,act,idx,2);
check(DIR8.unitActs('zz_test_resident').run.ms === 68 && DIR8.unitActs('zz_test_resident').talk.ms === 115,'주민 재생 간격');
for (const [req,act,idx] of [
  ['atkC','atkA',1],['atkD','atkB',1],['atkH','atkB',1],['rage','atkB',1],
  ['hitL','hit',1],['hitM','hit',1],['hitH','hit',1],['guard','hit',0],['down','hit',4],['fly','die',2]
]) expect('zz_test_fighter',req,act,idx,1);
expect('zz_test_fighter','fly','die',0,0); expect('zz_test_fighter','fly','die',4,2);
expect('zz_test_fighter','die','die',4,50);
check(DIR8.unitActs('zz_test_fighter').die.ms === 137,'동작별 재생 간격');
DIR8.frameInfo('zz_test_optional','idle',2,0); drainMicrotasks(); DIR8.frameInfo('zz_test_optional','idle',2,0);
check(!requests.some(p => /dir_(3d|new)\/zz_test_optional_/.test(p) || /dir_3d\/zz_test_resident_(?!idle|walk)|dir_3d\/zz_test_fighter_(atkC|down|fly)/.test(p)), '없는 시트 요청 없음');
check(DIR8.heroUnit('archer','female','idle') === (units.archerW?'archerW':'archer'),'여성 기본 3D');
for (const path of sizes.keys()) {
  const stem=path.slice(dir.length,-4), split=stem.lastIndexOf('_');
  const kind=stem.slice(0,split), act=stem.slice(split+1);
  const f = DIR8.frameInfo(kind,act,6,1);
  // 대형 몬스터는 0.75 (v1.62 결정 3-A). 기대 배율은 등록표에서 읽는다.
  check(f.image.path === path && f.sy === 512 && f.scale === (units[kind].scale ?? .5),path+' 3D 선택');
}

// 실제 전투를 같은 초기 상태에서 재생하고 매 틱 난수 소비와 피해 결과를 비교한다.
function battle(style) {
  localStorage.data.clear(); DIR8.setStyle(style);
  const stream = rng(131); let initial = 0;
  Math.random = () => { initial++; return stream(); };
  GAME.newGame('knight','male',{seed:131});
  const s = GAME.S, p = s.world.localActor;
  
  check(initial === 2 * firstFieldCount() && s.mons.length === firstFieldCount() && firstFieldSnapshot(s.mons),'초기 배치 '+style);
  const mob = s.mons[0], hp = mob.hp;
  p.x = mob.x-.5; p.y = mob.y;
  GAME.dispatch({type:'attack',mobId:mob.id});
  const random = s.rng, rolls = [], ticks = [];
  const worldRandom = s.world.rng.bind(s.world), worldRolls = [];
  s.world.rng = () => { const n=worldRandom(); worldRolls.push(n); return n; };
  s.rng = () => { const n=random(); rolls.push(n); return n; };
  for (let i=0;i<240;i++) {
    DIR8.frameInfo('knight',i%2?'atkA':'idle',2,i%6);
    GAME.update(1/60);
    ticks.push([initial,rolls.length,worldRolls.length,s.world.seed,p.hp,p.x,p.y,p.xp,mob.hp,mob.dead]);
  }
  check(mob.hp < hp && initial > 94,'전투 피해·난수 '+style);
  return JSON.stringify([initial,rolls,worldRolls,ticks,s.mons.map(m=>[m.kind,m.x,m.y,m.hp])]);
}
const baseline = battle('old');
for (const style of ['new','3d']) check(battle(style) === baseline,'전투 일치 '+style);

function panel(search,hash,meta) {
  const nodes = new Map(), keys = {}, timers = new Set();
  function node() {
    const n = element(), children = new Map();
    n.events = {}; n.addEventListener = (k,fn) => n.events[k] = fn;
    n.querySelector = key => {
      if (!children.has(key)) children.set(key,node());
      return children.get(key);
    };
    n.remove = () => nodes.delete(n.id);
    return n;
  }
  globalThis.location = {search,hash};
  globalThis.addEventListener = (k,fn) => keys[k] = fn;
  globalThis.setInterval = fn => { timers.add(fn); return fn; };
  globalThis.clearInterval = fn => timers.delete(fn);
  document.createElement = node; document.head = node(); document.body = node();
  document.body.appendChild = n => nodes.set(n.id,n);
  document.querySelector = sel => meta && sel === 'meta[name="rp-dev"]' ? {} : null;
  localStorage.setItem('rp_dev',JSON.stringify({scale:{east:2}}));
  const start = DATA.FRONT.floodSize.east;
  load(root+'/js/dev.js');
  const open = nodes.get('dev-open'), box = () => nodes.get('dev-panel');
  const key = k => keys.keydown({key:k,preventDefault:noop});
  if (!search && !hash && !meta || search === '?dev=1x') {
    key('F9'); key('`'); DEV_PANEL.toggle(true);
    check(!open && !box() && !timers.size && DATA.FRONT.floodSize.east === start,'일반 주소 완전 숨김');
    return;
  }
  check(open && !!box() === (search === '?dev=1') && DATA.FRONT.floodSize.east === start*2,'시험 주소 진입');
  if (box()) open.events.click();
  open.events.click();
  check(box().style.display === '', '버튼으로 열기');
  key('F9'); check(box().style.display === 'none','F9 닫기');
  key('`'); check(box().style.display === '','백틱 열기');
  const click = dataset => box().events.click({target:{closest:()=>({dataset})}});
  GAME.newGame('knight','male',{seed:131});
  click({act:'lv+'});
  check(GAME.S.world.localActor.lv === 2,'시험 레벨 단추');
  click({flood:'east'});
  check(GAME.S.sieges.some(s=>s.side === 'east' && s.outbreak?.total === start*2),'시험 범람 단추');
  click({act:'peace'});
  check(GAME.nestSt('spire').peace === 600,'시험 평화 단추');
  click({act:'town'});
  check(GAME.townComplete(),'월드 건물 완성');
  click({go:'steppe'});
  check(GAME.S.region === 'steppe','시험 지역 이동');
  click({depot:'600'});
  check(!Object.hasOwn(GAME.S.world.localActor,'depot') && GAME.depotOf() === GAME.S.world.depot &&
    GAME.depotOf().red === 600 && GAME.depotOf().orange === 30,'월드 수조');
  location.search = location.hash = ''; meta = false; keys.popstate();
  check(!nodes.size && !timers.size && DATA.FRONT.floodSize.east === start,'일반 주소 복귀');
}
panel('','',false); panel('?dev=1x','',false);
panel('?dev=1','',false); panel('','#dev',false); panel('','',true);
print('v1.61 통과 · 실물 PNG '+sizes.size+'장, 2·7동작 대체, 설정 복원, 3종 전투, 시험창 주소·수조 소유권');
