// jsc tools/v132-demo.js -- .   전투 반복 없이 실제 상태 전이만 확인한다.
const root=arguments[0] || '.';
function session(demo) {
  const e=createGlobalObject();
  e.root=root;
  e.location={search:demo?'?demo=1':''};
  e.instrumentWalk=source=>source.replace('  window.GAME = {','  window.killBoss=killMon; window.testXP=gainXp; window.GAME = {');
  e.load(root+'/tools/v062-engine.js');
  e.localStorage.removeItem=k=>e.localStorage.data.delete(k);
  return e;
}
function check(value,label) { if (!value) throw Error(label); }
const e=session(true), f=session(false), G=e.GAME, F=f.GAME, D=e.DATA;
const key=D.DEMO.saveKey, full='red-potion-save-v1';
check(G.isDemo() && !F.isDemo(),'모드 분리');
e.localStorage.setItem(full,'보존');
for (const cls of Object.keys(D.CLASSES)) {
  const result=G.newGame(cls);
  check(D.DEMO.allowedClasses.includes(cls) ? G.S.p.cls===cls : result===false,'직업 '+cls);
}
G.newGame('knight');
const p=G.S.p;
p.cleared[2]=true;
e.testXP(D.XP_NEXT.slice(0,3).reduce((a,b)=>a+b,0));
check(p.lv===4 && G.S.stage===2 && G.guildAllowed(),'조기 개방');
e.testXP(1e6);
check(p.lv===12 && p.xp===D.XP_NEXT[11]-1,'경험치 상한');
p.well.lv=3; p.gold=5000; p.gear.weapon={lv:5}; p.up.combo=2;
check(!G.canUpgradeWell() && !G.upgradeWell() && !G.guildUpgrade() && !G.upgrade('combo') &&
  G.enhance('weapon')!=='ok' && p.gear.weapon.lv===5,'시설 상한');
for (const k of ['lookout','watch','fort','crypt','spire','mine']) check(!G.enterCave(k),'입장 차단 '+k);
check(!G.travel('steppe',false,true) && !G.travel(2,false,true) && !G.startTower(1) && !G.enterPass(true),'지역 경계');
p.dungeons={cave:{wins:1}};
p.dungeons.mine={generation:e.DUNGEON.version,rest:7,run:1,floors:{}};
check(G.nestReady('mine') && G.enterCave('mine'),'광산 개방');
G.S.t=133; G.S.hero.parries=5; G.S.hero.bursts=2;
let opens=0;
e.UI.openDemoEnd=()=>opens++;
e.killBoss(G.S.cave.fight.m);
check(G.S.cave.victory && G.S.cave.progress.wins===1 && !opens,'오우거 격파');
G.exitCave();
check(opens===1 && p.demoCleared && G.readSave().demoCleared && G.demoStats().seconds===133,'들판 복귀와 영수증');
const b=G.exportBackup(); G.markBackup(b.at);
const snapshot=e.localStorage.getItem(key);
try { G.replaceBackup(b.code+'!'); } catch (_) {}
check(e.localStorage.getItem(key)===snapshot,'손상 거절');
G.replaceBackup(b.code);
check(JSON.stringify(G.readSave())===snapshot && G.demoStats().parries===5 && G.demoStats().bursts===2,'RP1 왕복');
check(e.localStorage.getItem(full)==='보존','본편 저장 보호');
F.newGame('archer'); F.S.p.gold=134; F.saveGame();
f.localStorage.setItem(key,snapshot);
check(F.loadDemoIntoFull() && !F.readSave().demo && !F.readSave().demoCleared && F.S.p.cls===p.cls &&
  F.S.p.gold===p.gold && F.S.p.lv===12 && F.S.p.dungeons.mine.wins===1 && JSON.parse(f.localStorage.getItem(full+'_prev')).gold===134,'본편 승계');
f.testXP(1);
check(F.S.p.lv===13 && f.localStorage.getItem(key)===snapshot,'본편 성장 재개');
const fullCode=F.exportBackup().code;
let rejected=false;
try { G.replaceBackup(fullCode); } catch (_) { rejected=true; }
check(rejected && e.localStorage.getItem(key)===snapshot,'본편 백업 데모 반입 차단');
F.replaceBackup('',true);
check(F.S.p.cls==='archer' && F.S.p.gold===134,'승계 전 본편 되돌리기');
p.bld.smithy=2; check(G.smithCap()===5,'데모 대장간 상한');
// 브라우저와 같은 선택 카드와 영수증 렌더러에 작은 DOM 대역을 붙인다.
const node=id=>e.document.getElementById(id);
const cards=node('classes'), options=node('pick-options');
for (const el of [cards,options]) el.appendChild=child=>el.children.push(child);
Object.defineProperty(options,'textContent',{set(){ this.children.length=0; }});
node('pick-title').focus=node('demo-wishlist').focus=()=>{};
node('demo-sheet').showModal=()=>{ node('demo-sheet').open=true; };
e.eval(readFile(root+'/js/ui.js').replace('  return ui;', '  ui.testSelection=initSelection; return ui;'));
e.DATA.TWO_BUTTON.create={showLegacy:true}; // v2.11n: 옛 직업 목록을 켜고 검사
e.UI.testSelection();
check(options.dataset.step==='성별' && cards.children.length===10,'인간 성별부터 선택');
options.children[0].onclick();
options.children[0].onclick();
options.children.find(b=>b.dataset.cls==='dual').onclick();
check(!cards.children.find(b=>b.dataset.cls==='dual').hidden &&
  cards.children.every(b=>!!b.disabled===!D.DEMO.allowedClasses.includes(b.dataset.cls)),'잠긴 무기 미리보기');
e.UI.openDemoEnd();
const receipt=node('demo-receipt').innerHTML;
for (const [k,v] of [['직업','기사'],['레벨','Lv12'],['플레이 시간','2분 13초'],['총 처치',p.kills],
  ['마신 물약',p.potsUsed+'병'],['받아넘기기','5회'],['열기 폭발','2회'],['창고 보유',G.depotPts()+'점']])
  check(receipt.includes('<dt>'+k+'</dt><dd>'+v+'</dd>'),'영수증 '+k);
print('v132-demo 통과');
