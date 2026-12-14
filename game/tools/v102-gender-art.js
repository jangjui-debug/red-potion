// game/에서 jsc tools/v102-gender-art.js -- .
const root = arguments[0] || '.';
const originalLoad = load, requested = new Map(), tags = new Map(), portraits = [];
function check(ok, label) { if (!ok) throw Error(label); }
function path(unit, act) { return 'art/px/dir/' + unit + '_' + act + '.png'; }
globalThis.load = file => {
  if (file.endsWith('/js/art_dir.js')) {
    // 실제 파일 없이 로딩 중, 성공, 누락을 따로 재현한다.
    globalThis.Image = class {
      set src(value) {
        this.path = value;
        requested.set(value, this);
        if (/\/knight_|\/archer_/.test(value)) this.naturalWidth = 512;
      }
    };
    globalThis.HTMLElement = class {
      constructor() { this.dataset = {}; }
      toggleAttribute(name, value) { this[name] = value; }
      appendChild(el) { return this.firstElementChild = el; }
    };
    globalThis.customElements = {define(name, tag) { tags.set(name, tag); }};
    document.querySelectorAll = selector => portraits.filter(icon => selector.includes('"'+icon.dataset.act+'"'));
  }
  if (file.endsWith('/js/game.js')) {
    const marker = '  window.GAME = {';
    return (0,eval)(readFile(file).replace(marker,
      '  window.genderTest = {spawnMon, drawHDHero, shadowFrame};\n' + marker));
  }
  return originalLoad(file);
};
load(root + '/tools/headless-engine.js');
globalThis.load = originalLoad;
const units = DIR8.UNITS;
check(units.knightW.cell === units.knight.cell && units.knightW.acts.atkA !== units.knight.acts.atkA,
  '기사 남녀 칸 크기와 독립된 동작 표');
Object.assign(units.knightW, {cell:80, ax:38, ay:73});
function portrait(cls, gender, act) {
  const icon = new (tags.get('hero-portrait'))();
  icon.dataset = {cls,gender,act};
  const draws = [];
  icon.firstElementChild = {getContext:() => ({drawImage(...args) { draws.push(args); }})};
  portraits.push(icon);
  icon.connectedCallback();
  return draws;
}
const female = portrait('knight','female','idle'), male = portrait('knight','male','idle');
check(female[0][0].path === path('knight','idle'), '여자 시트가 준비되기 전 기본 그림');
function finish(unit, act) {
  const im = requested.get(path(unit,act));
  check(im, unit+' '+act+' 요청');
  im.naturalWidth = 640;
  im.onload();
}
finish('knightW','idle');
check(female.at(-1)[0].path === path('knightW','idle') && female.at(-1)[3] === 80, '열린 초상화에 여자 idle 적용');
check(male.at(-1)[0].path === path('knight','idle') && male.at(-1)[3] === 64, '남자는 기본 기사');
const die = portrait('knight','female','die');
check(die.at(-1)[0].path === path('knight','die') && die.at(-1)[1] === 5*64, 'die 하나만 누락되면 남자 마지막 장');
finish('knightW','die');
check(die.at(-1)[0].path === path('knightW','die') && die.at(-1)[1] === 5*80, '쓰러짐 창도 새 시트로 갱신');
check(DIR8.heroUnit('archer','female','idle') === 'archer', '여자 파일이 전혀 없는 직업');
finish('archerW','idle');
check(DIR8.heroUnit('archer','female','idle') === 'archerW', '다른 무기도 같은 이름 규칙');
for (const act of ['atkA','atkC','atkD','atkH']) {
  DIR8.heroUnit('knight','female',act);
  finish('knightW',act);
}
const frame = p => genderTest.drawHDHero(p,'idle',1,GAME.S.t,true);
function expectFrame(f, unit, act) {
  check(f && f.image.path === path(unit,act), unit+' '+act+' 그림: '+f?.image.path);
  const u = units[unit];
  check(f.w === u.cell && f.ax === u.ax && f.ay === u.ay, unit+' 칸과 발 기준점');
  return f.sx / f.w;
}
Math.random = rng(102);
for (const gender of ['female','male']) {
  GAME.newGame('knight',gender);
  const p = GAME.S.p, town = DATA.FIELD1.town;
  Object.assign(p,{x:town.x1+5, y:(town.y0+town.y1+1)/2, autoPot:false, chain:false});
  GAME.S.mons = [];
  const m = genderTest.spawnMon('slime',p.x+1,p.y);
  m.d = {...m.d, spd:0, atk:0, aggro:0};
  m.max = m.hp = 100000; m.atkCd = 999;
  p.target = m;
  // 남자 기사 검사에서는 말뚝 3단과 낮은 체력의 분노도 함께 쓴다.
  if (gender === 'male') Object.assign(p,{feelAspd:2.30,feelLock:40,hp:Math.floor(p.maxhp/2)});
  const normal = gender === 'female' ? 'knightW' : 'knight';
  expectFrame(frame(p),normal,'idle');
  expectFrame(genderTest.drawHDHero(p,'die',1,GAME.S.t,true),normal,'die');
  const acts = ['atkA','atkB','atkC','atkD','atkH','atkB'];
  let hits = 0;
  for (let tick = 0; tick < 1600 && hits < 12; tick++) {
    const hp = m.hp;
    GAME.update(tick%2 ? .027 : .016);
    const act = acts[hits % acts.length], unit = act === 'atkB' ? 'knight' : normal;
    const imp = DIR8.unitActs(unit)?.[act]?.imp ?? 3; // 공격 12장 시트는 임팩트가 6번째(2026-12-07)
    // 홀수 타는 예비 동작부터 여러 번 그리고, 짝수 타는 판정에서 처음 그린다.
    if (m.hp < hp) {
      check(expectFrame(frame(p),unit,act) === imp, gender+' '+(hits+1)+'타 HP가 줄어든 순간 4번째 장');
      let painted;
      context.drawImage = (image,sx,sy,w) => { painted = [image.path,sx/w]; };
      genderTest.drawHDHero(p,'idle',1,GAME.S.t);
      delete context.drawImage;
      check(painted?.[0] === path(unit,act) && painted[1] === imp, '몸을 그린 시트와 타격 장');
      check(expectFrame(genderTest.shadowFrame(p,'hero',false),unit,act) === imp, '그림자도 같은 타격 장');
      hits++;
    } else if (hits%2 === 0 && p.attackT > 0 && p.knightArt?.struckAt == null) {
      for (let i=0; i<2; i++) check(expectFrame(frame(p),unit,act) < imp, '판정 전 예비 장');
    }
  }
  check(hits === 12, gender+' 자동 연타 두 바퀴');
  p.lv = 18; p.x = m.x-1; p.y = m.y;
  function skill(use, expected) {
    const hp = m.hp;
    use();
    check(m.hp < hp && expectFrame(frame(p),expected === 'atkB' ? 'knight' : normal,expected) === (DIR8.unitActs(expected === 'atkB' ? 'knight' : normal)?.[expected]?.imp ?? 3),
      '즉시 판정 스킬 '+expected);
  }
  skill(GAME.useSkill,'atkH');
  p.atkCd = 0;
  GAME.update(.016); // 다음 갱신에서 평타가 시작돼도 방금 누른 스킬의 첫 화면을 보장한다.
  check(expectFrame(frame(p),normal,'atkH') === 3, '화면 사이에 누른 내려찍기');
  genderTest.drawHDHero(p,'idle',1,GAME.S.t);
  skill(GAME.useSkill2,'atkB');
  p.skill2Cd = 0; p.skillCharge = DATA.skills.knight.slots.ultimate.need;
  skill(GAME.useSkill2,'atkB');
}

// 새로 읽은 웹 묶음에 여자 유닛 파일이 없을 때 URL 요청 자체가 없어야 한다.
globalThis.ART_PACK = {[path('knight','idle')]:'data:image/png;base64,fixture'};
requested.clear();
load(root+'/js/art_dir.js');
check(DIR8.heroUnit('knight','female','idle') === 'knight' && !requested.has(path('knightW','idle')),
  'dir_knightW.js가 없는 웹 묶음');
ART_PACK[path('knightW','atkA')] = 'data:image/png;base64,fixture';
DIR8.heroUnit('knight','female','atkA');
finish('knightW','atkA');
check(DIR8.heroUnit('knight','female','atkA') === 'knightW' &&
  DIR8.heroUnit('knight','female','atkB') === 'knight' && !requested.has(path('knightW','atkB')),
  '동작 하나만 들어 있는 웹 묶음');
print('v1.02 통과 · 성별·동작별 대체, 초상화 갱신, 24타와 스킬 타격 장, 웹 묶음');
