// game/에서 jsc tools/v129-onboarding.js -- .
const root=arguments[0] || '.', original=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return original(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',
    '  window.guideProbe={walkable,hurtMon,playerImpact,basicAttack,parryTime,killMon,updateRecall,raidDepot,updateSiege,claimSiegeChests};\n  window.GAME = {'));
};
load(root+'/tools/headless-engine.js');
DATA.DEFENSE.noPotionLoot=false;   // v2.34n 물약 약탈은 기본 꺼짐 — 이 검사는 약탈 계산 자체를 본다
globalThis.load=original;
const G=GAME, E=guideProbe, cfg=DATA.GUIDE, town=DATA.FIELD1.town;
function check(ok,label) { if (!ok) throw Error(label); }
function saveLoad(step) {
  check(G.saveGame() && G.loadGame() && G.S.p.guide.step===step,'이어하기 '+step);
  return G.S.p;
}
function gates(open) {
  for (const [x,y] of [[town.x0,DATA.FIELD1.center],[DATA.FIELD1.center,town.y0],[DATA.FIELD1.center,town.y1]])
    check(E.walkable(x,y)===open,'목책 '+x+','+y);
  check(E.walkable(town.x1,DATA.FIELD1.center),'동문 통행');
}
G.newGame('knight','male',{guide:true});
G.skipGuide(); gates(true);
check(!G.S.p.guide.active && G.S.p.guide.skipped && localStorage.getItem('rp_guide_skip')==='1','건너뛰기');
G.newGame('knight'); G.saveGame(); G.loadGame(); check(G.S.p.guide===null,'기본 경로');
for (const [method,...args] of [['emptyPot'],['orangeSurge'],['reboundLunge'],['hornBlow','east'],
  ['wellStun'],['depotRaid'],['depotFill',8,0],['gearBreak'],['rareDrop']]) G.SFX[method](...args);
// 동일한 효과음은 v128의 Web Audio 모의 장치에서도 실제 발음까지 검사한다.
const audio=createGlobalObject();
audio.arguments=[root]; audio.load(root+'/tools/v128-sfx.js');

for (const cls of ['knight','archer','mage','peddler']) for (const seed of [129,130]) {
  Math.random=rng(seed);
  G.newGame(cls,'male',{guide:true});
  let p=G.S.p;
  check(p.x===(DATA.FIELD1.center+13.5) && p.y===DATA.FIELD1.center && p.depot.red===120 && p.guide.step==='gate','출발');
  gates(false);
  const foe=G.S.mons.find(m=>m.x>town.x1 && Math.abs(m.y-DATA.FIELD1.center)<5);
  p.x=foe.x-.5; p.y=foe.y;
  E.hurtMon(foe,1,{ref:p});
  check(p.guide.step==='redHold','첫 타격');
  p.maxhp=1000; p.hp=1;
  if (seed===129) {
    G.holdPotion('red');
    for (let i=0;i<60;i++) G.update(.01);
    G.holdPotion(null,'red');
  } else for (let i=0;i<6;i++) { G.S.t+=.3; G.drink('red'); }
  check(p.guide.step==='orangeRebound','빨강 홀드·단타 '+cls);
  E.playerImpact(p,foe,250);
  check(Math.abs(p.reboundUntil-G.S.t-.9)<1e-8,'수혈 창');
  G.S.t+=.25; p.hp=1; G.drink('orange');
  if (seed===129) {
    E.basicAttack(foe);
    for (let i=0;i<120 && p.guide.step==='orangeRebound';i++) G.update(.01);
  } else for (let i=0;i<2;i++) { G.S.t+=.8; p.hp=1; G.drink('orange'); }
  check(p.guide.step==='parryCaptain','수혈 전진·주황 세 병 '+cls);
  p=saveLoad('parryCaptain');
  const scout=G.S.mons.find(m=>m.guideScout);
  check(scout.x===town.x1+8 && scout.d.wind===.75 && scout.d.bodySize==='l','정찰 대장');
  p.x=scout.x-1; p.y=scout.y;
  if (seed===129) {
    scout.state='windup'; scout.windT=.35;
    check(E.parryTime(scout)===.35,'길잡이 고리');
    E.hurtMon(scout,1,{ref:p,swing:{basic:true}});
    check(G.S.hero.parries===1,'평타 받아넘기기');
  } else E.killMon(scout,null,false,true);
  check(p.guide.step==='returnDepot' && G.townReturn(),'귀환');
  E.updateRecall(2); check(G.inTown(p.x,p.y),'마을 도착');
  if (cls==='knight' && seed===130) {
    G.unlockStage(2,true);
    G.startSiege([['goblin',(DATA.FIELD1.center+24),DATA.FIELD1.center]],{side:'east'});
  }
  p.inv.red=0;
  check(seed===129 ? G.depotTake('red',1)>0 : G.fillBagFromShop()>0,'보충');
  check(G.S.sieges.filter(s=>s.side==='east').length===1 && G.S.guidePreviewUntil===G.S.t+1.2,'동문 미리 보기');
  p=saveLoad('introFlood');
  const front=G.S.sieges.find(s=>s.guideWave);
  check(front?.side==='east' && front.mons.length===16,'1진 복원');
  const gob=front.mons[0];
  check(gob.d.atk===DATA.legacyGoblin.atk*.65,'공격 배율');
  G.depotOf().red=120;
  for (let i=0;i<10;i++) E.raidDepot(front);
  check(front.depotLootedPts===20,'창고 상한');
  for (const m of front.mons.slice()) E.killMon(m,null,false,true);
  E.updateSiege(.01);
  check(front.mons.length===14 && front.guideWave===2,'2진');
  const chief=front.mons.find(m=>m.kind==='gobChief');
  E.killMon(chief,null,false,true);
  check(!p.guide.active && p.guide.step==='done' && !G.S.sieges.includes(front),'완막');
  gates(true);
  p=saveLoad('done');
  const chest=G.wallOf().chests[0],gold=p.gold,scroll=p.mats.weapon;
  p.x=chest.x; p.y=chest.y; E.claimSiegeChests(p); E.claimSiegeChests(p);
  check(p.gold===gold+100 && p.mats.weapon===scroll+1,'확정 상자 한 번');
}
print('v1.29 길잡이 · 네 직업 두 시드 · 저장과 보상 통과');
