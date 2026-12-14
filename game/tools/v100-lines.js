// game/에서 jsc tools/v100-lines.js -- .
const root = arguments[0] || '.';
const shellLoad = load;
globalThis.load = path => {
  if (path.endsWith('/js/sprites.js')) {
    const create = document.createElement;
    document.createElement = tag => {
      const el = create(tag);
      if (tag === 'canvas') el.toDataURL = () => 'data:,';
      if (tag === 'button') el.append = label => { el.textContent = label; };
      return el;
    };
  }
  return shellLoad(path);
};
load(root + '/tools/headless-engine.js');
globalThis.load = shellLoad;
const check = (ok, label) => { if (!ok) throw Error(label); };
const node = id => document.getElementById(id);
const options = node('pick-options'), cards = node('classes');
for (const el of [options, cards]) el.appendChild = child => el.children.push(child);
Object.defineProperty(options, 'textContent', {set() { this.children.length = 0; }});
document.querySelectorAll = () => [];
globalThis.Option = class {};
globalThis.WORLD_MAP = {prepare: () => Promise.resolve(), draw: noop};
globalThis.requestAnimationFrame = noop;
node('world-select').add = node('pick-title').focus = node('skill-book').showModal = noop;
load(root + '/js/ui.js');
DATA.TWO_BUTTON.create={showLegacy:true}; // v2.11n: 생성 화면은 기본으로 옛 직업을 감춘다. 이 검사는 옛 목록 전체를 본다.
UI.init();

const lines = {
  '근거리': {knight:'한손검·방패', dual:'쌍검', berserker:'양손 도끼', lancer:'창', peddler:'절구공이·수레'},
  '원거리': {archer:'활', crossbow:'석궁', thrower:'투검'},
  '법사': {mage:'소환서', wizard:'원소서'},
};
const ids = Object.values(lines).flatMap(Object.keys).sort().join();
check(Object.keys(DATA.CLASSES).sort().join() === ids, '기존 직업 ID 10개');
check(JSON.stringify(DATA.WEAPON_LINES) === JSON.stringify(lines), '세 계열의 무기와 직업 ID 1대1');
const slots = 'button1,button2,passive1,passive2,ultimate';
for (const cls of Object.keys(DATA.CLASSES)) {
  check(Object.keys(DATA.skills[cls].slots).sort().join() === slots, cls + ' 스킬 다섯 칸');
}

function pick(label) {
  const btn = options.children.find(el => el.textContent === label);
  check(btn && !btn.disabled, label + ' 선택 가능');
  btn.onclick();
}
function step(n) { check(node('pick-title').textContent.startsWith(n + '/4'), n + '단계'); }

step(1);
check(node('continue').hidden && node('pick-back').hidden && cards.hidden, '첫 화면');
check(options.children.length === 6 && options.children.every(btn =>
  btn.textContent === '인간' ? !btn.disabled : btn.disabled && btn.textContent.includes('잠김')), '시작 종족 잠금');
pick('인간'); pick('여성'); pick('법사');
for (const n of [3, 2, 1]) { node('pick-back').onclick(); step(n); }

for (const [line, weapons] of Object.entries(lines)) {
  for (const [id, weapon] of Object.entries(weapons)) {
    for (const [gender, label] of [['female', '여성'], ['male', '남성']]) {
      pick('인간'); pick(label); pick(line); step(4);
      // v2.10f: 두 단추·콤보 무기가 맨 앞, 나머지는 원래 순서.
      const modern = id => !!DATA.TWO_BUTTON.jobs[id];
      check(options.children.map(btn => btn.textContent).join() === Object.keys(weapons).sort((a, b) => modern(b) - modern(a)).map(id => weapons[id]).join(), line + ' 무기 목록');
      pick(weapon);
      const visible = cards.children.filter(card => !card.hidden);
      const c = DATA.CLASSES[id], detail = visible[0];
      check(!cards.hidden && visible.length === 1 && detail.dataset.cls === id, weapon + ' 상세 카드');
      check([c.name, c.desc, DATA.skills[id].slots.button1.name, line + ' · ' + weapon].every(text =>
        detail.innerHTML.includes(text)), id + ' 기존 이름·설명·대표 스킬');
      detail.onclick();
      const p = GAME.S.p;
      check(p.race === 'human' && p.gender === gender && p.cls === id && p.c === c && p.lv === 1, weapon + ' 새 게임');
      check(p.maxhp === c.base.hp && p.aspd === c.aspd && p.inv.red === c.kit.red && p.arrows === c.kit.arrows,
        id + ' 성별별 시작 수치');
      UI.openSkillBook();
      check(node('skills-title').textContent.includes(label) && node('skills-title').textContent.includes(line + ' · ' + weapon),
        id + ' 스킬 창의 성별과 무기');
      p.gold = 432;
      node('again').onclick(); step(1);
      const save = GAME.readSave();
      check(save.cls === id && save.gender === gender && save.v === 16, id + ' v16 저장');
      check(!node('continue').hidden && node('continue').innerHTML.includes(label), '이어하기 성별 표시');
      p.gender = gender === 'female' ? 'male' : 'female';
      node('continue').onclick();
      check(GAME.S.p.cls === id && GAME.S.p.gender === gender && GAME.S.p.gold === 432, id + ' 이어하기');
      node('again').onclick();
    }
  }
}
const old = GAME.readSave();
delete old.gender;
localStorage.setItem('red-potion-save-v1', JSON.stringify(old));
check(GAME.loadGame() && GAME.S.p.gender === 'male' && GAME.S.p.cls === old.cls && GAME.S.p.gold === 432,
  '성별 없는 v16 저장은 남성으로 복원');
print('v1.00 통과 · 세 계열·열 무기·스킬 50칸·뒤로 가기·남녀 20가지 시작과 이어하기·옛 저장');
