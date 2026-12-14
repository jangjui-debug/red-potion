// game/에서 jsc tools/v211f-skillpane.js -- .
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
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

const T=DATA.TWO_BUTTON, cb=T.combo, pane=node('two-skill-pane');
let assertions=0;
function check(ok,msg) { if (!ok) throw Error(msg); assertions++; }
function choose(key) {
  check(pane.innerHTML.includes(`data-two-cell="${key}"`),key+' 칸 존재');
  pane.onclick({target:{closest:sel=>sel==='[data-two-cell]'?{dataset:{twoCell:key}}:null}});
}
const detail=()=>pane.innerHTML.split('<article class="two-skill-detail">')[1].split('</article>')[0];
function checkWords(cls) {
  // DATA 고유명에 들어 있는 '화약'만 허용한다. 설명·소모 안내에는 허용하지 않는다.
  const names=[T.skills.crossbow.red[2].name,cb.crossbow.finishers[3].name];
  let words=pane.innerHTML.replace(/<[^>]*>/g,' ');
  for (const name of names) words=words.split(name).join('');
  for (const bad of ['빨강 탭','파랑 탭','교차 4탭','파란 물약','마나','화약','NaN','undefined'])
    check(!words.includes(bad),cls+' 화면에 '+bad);
}
for (const cls of ['knight','crossbow','wizard','archer']) {
  const kinds=KnightGear.weaponKinds({cls});
  check(kinds.length===(cls==='archer'?1:3),cls+' 무기 수');
  for (const kind of kinds) {
    localStorage.data.clear();
    localStorage.setItem('redpotion.fieldHorde','1');
    GAME.newGame(cls,'male',{twoPrologue:true,skipPrologue:true,seed:211,modernBow:cls==='crossbow',modernWizard:cls==='wizard'});
    const p=GAME.S.world.localActor;
    p.gear.weapon=KnightGear.item(p,kind);
    KnightGear.sync(p);
    UI.openHeroSheet('skill');
    check(HordeTrial.comboOn(p) && node('hero-sheet').open && !pane.hidden && node('classic-skill-pane').hidden,cls+' 콤보 열기');
    check(detail().includes('<b>⚔ 기본 콤보</b>'),kind+' 첫 선택');
    const board=pane.innerHTML.split('<article')[0];
    for (const [i,s] of cb[cls].steps.entries()) {
      const row=`${i+1}타 ${s.name} · 피해 ×${s.mult||1}`;
      check(detail().includes(row) && board.includes(row),kind+' '+row);
    }
    check(!board.includes('data-two-cell="fever"'),kind+' 피버 숨김');
    checkWords(cls);
    choose('finish');
    check(detail().includes('<b>💥 마무리</b>'),kind+' 마무리 상세');
    for (const i of [0,2,3,4]) {
      const f=cb[cls].finishers[i], row=(i?i+'+1':'0~1타')+' '+f.name;
      const mult=+(f.damage*(T.jobs[cls].damage?cb.rangedFinish:1)).toFixed(4);
      check(board.includes(row) && detail().includes(row+' · 피해 ×'+mult),kind+' '+row);
      check(detail().split(row)[1].split('</li>')[0].includes('파랑 휠 +'+cb.blueGain[i]+'칸'),row+' 휠');
    }
    choose('potion');
    const heal=Math.round(GAME.potHeal('red',p)*cb.potionHeal);
    check(detail().includes('가운데') && detail().includes('체력 +'+heal) && detail().includes(cb.autoPotion*100+'% 이하'),kind+' 물약');
    for (const key of DATA.SKILL_MASTERY.keys) {
      choose(key);
      const {color,tier}=DATA.SKILL_MASTERY.parseKey(key);
      const cells=tier*(color==='blue'?cb.bluePer:T.perLevel);
      check(detail().includes(T.skills[T.jobs[cls].wheelJob||cls][color][tier-1].name) &&
        detail().includes(cells+'칸('+tier+'바퀴)') && detail().includes('위로 밀기'),kind+' '+key);
      checkWords(cls);
    }
    choose('race');
    checkWords(cls);
    check(GAME.dispatch({type:'twoOption',key:'combo'}) && !HordeTrial.comboOn(p),kind+' 콤보 끄기');
    UI.openHeroSheet('skill');
    if (cls==='archer') {
      check(pane.hidden && !node('classic-skill-pane').hidden,'장궁수 종전 고전 스킬 창');
    } else {
      check(!pane.hidden && pane.innerHTML.includes('교차 4탭'),kind+' 종전 피버');
      choose('tapRed'); check(detail().includes('빨강 탭'),kind+' 종전 빨강');
      choose('tapBlue'); check(detail().includes('파랑 탭'),kind+' 종전 파랑');
    }
    UI.closeHeroSheet(true);
  }
}
print(`PASS v2.11f 네 직업 콤보 스킬 창·상세 선택·옛 화면 (단언 ${assertions}개)`);
