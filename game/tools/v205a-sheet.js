// jsc tools/v205a-sheet.js -- .
const root = arguments[0] || '.';
load(root + '/tools/headless-engine.js');
function check(ok, msg) { if (!ok) throw Error(msg); }

const html = readFile(root + '/index.html');
check(html.includes('<title>붉은 물약 v2.16</title>') && html.includes('<h1>붉은 물약 v2.16</h1>'), 'v2.07a 제목');
for (const token of ['id="hero-sheet"', 'id="home-bar"', 'id="home-equip"', 'id="home-stat"', 'id="home-skill"', 'id="home-map"',
  'id="kit-panel"', 'id="stat-panel"', 'id="skill-book"', 'id="hero-sheet-tabs"', 'id="hero-tab-equip"', 'id="hero-tab-stat"', 'id="hero-tab-skill"', 'id="kit-close"']) {
  check(html.includes(token), '필수 마크업 ' + token);
}

globalThis.Option = class {};
globalThis.WORLD_MAP = { prepare: () => Promise.resolve(), draw: noop };
globalThis.requestAnimationFrame = noop;
for (const group of ['potions', 'icons']) for (const c of Object.values(ART.SPRITES[group] || {})) c.toDataURL = () => '';
for (const group of ['buildings', 'buildings2']) for (const list of Object.values(ART.SPRITES[group] || {})) for (const frames of list) frames[0].toDataURL = () => '';
document.querySelectorAll = () => [];
const node = id => document.getElementById(id);
node('continue').remove = noop;
node('world-select').add = node('pick-title').focus = node('world-close').focus = node('world-open').focus = noop;
for (const id of ['pick-options', 'classes']) node(id).appendChild = child => node(id).children.push(child);

load(root + '/js/ui.js');
UI.init();

// 10개 전 직업에서 장비·능력치·스킬 3탭 전환 및 읽기 전용 능력치 검증
for (const cls of Object.keys(DATA.CLASSES)) {
  GAME.newGame(cls);
  const p = GAME.S.p;
  p.skillNews = ['button2'];

  UI.openHeroSheet('equip');
  check(node('hero-sheet').open === true && node('kit-panel').hidden === false && node('stat-panel').hidden === true && node('skill-book').hidden === true, cls + ' 장비 탭 열림');
  check(node('kit-items').innerHTML.length > 20 && !node('kit-items').innerHTML.includes('수리'), cls + ' 장비 탭 내용·수리 미포함');

  UI.openHeroSheet('stat');
  check(node('stat-panel').hidden === false && node('kit-panel').hidden === true, cls + ' 능력치 탭 전환');
  const statHtml = node('stat-items').innerHTML;
  for (const word of ['체력', '공격', '방어', '무게']) check(statHtml.includes(word), cls + ' 능력치 항목 ' + word);
  check(statHtml.includes('공속') || statHtml.includes('시전'), cls + ' 공속/시전 항목');
  check(statHtml.includes(String(p.atk)) && statHtml.includes(String(p.def)) && statHtml.includes(String(GAME.carryMax(p))), cls + ' 실제 수치 표시');
  for (const forbidden of ['내구도', '수리', '다음 단계']) {
    check(!statHtml.includes(forbidden), cls + ' 금지 요소 제외 ' + forbidden);
  }

  UI.openHeroSheet('skill');
  check(node('skill-book').hidden === false && node('skill-book').open === true, cls + ' 스킬 탭 전환');
  check((node('skill-cells').innerHTML.match(/data-skill=/g) || []).length === 5, cls + ' 스킬 5칸 유지');
  node('skill-cells').onclick({ target: { closest: () => ({ dataset: { skill: 'button2' } }) } });
  check(!p.skillNews.includes('button2'), cls + ' skillRead dispatch 처리');

  UI.closeHeroSheet();
  check(!node('hero-sheet').open && node('kit-panel').hidden === true && !node('skill-book').open, cls + ' 통합 창 닫기');
}

// 기존 #kit-open / #skills-open 호환 포워딩 확인
GAME.newGame('knight');
node('kit-open').onclick();
check(node('hero-sheet').open && !node('kit-panel').hidden, '#kit-open → #hero-sheet 장비 탭');
node('skills-open').onclick();
check(node('hero-sheet').open && !node('skill-book').hidden && node('skill-book').open, '#skills-open → #hero-sheet 스킬 탭');
node('kit-close').onclick();
check(!node('hero-sheet').open, '#kit-close 닫기');

print('v2.05a 통합 창 틀·3탭·10직업 호환·포워딩·읽기전용 능력치 통과');
