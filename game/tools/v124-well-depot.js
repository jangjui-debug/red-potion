// game/에서 jsc tools/v124-well-depot.js -- .
const root=arguments[0] || '.', original=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return original(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',
    '  window.probe124={guildResupply,raidDepot,wellDoor,invadeTown,updateCave,townStructure,buildTownMapItems};\n  window.GAME = {'));
};
load(root+'/tools/headless-engine.js');
DATA.DEFENSE.noPotionLoot=false;   // v2.34n 물약 약탈은 기본 꺼짐 — 이 검사는 약탈 계산 자체를 본다
globalThis.load=original;
const G=GAME, D=DATA, F=probe124, saveKey='red-potion-save-v1';
let now=1000000000;
Date.now=()=>now;
function check(value,name) { if (!value) throw Error(name); }
function fresh() { Math.random=rng(124); G.newGame('knight'); return G.S.p; }
function reloadAfter(secs) { G.saveGame(); now+=secs*1000; check(G.loadGame(),'저장 열기'); return G.S.p; }
{
  let p=fresh();
  p.gold=7650; Object.assign(p.inv,{jelly:6,fang:10}); p.res={essence:20,ore:12};
  const rates=[[3,0],[5,0],[8,.5],[12,1],[16,1.5]];
  for (const [i,[red,orange]] of rates.entries()) {
    p.depot={red:0,orange:0};
    for (let j=0;j<1200;j++) G.updateWell(.1);
    check(p.depot.red===2*red && p.depot.orange===2*orange,'분당 생산 Lv'+(i+1));
    const workers=F.buildTownMapItems().filter(it=>it.kind==='pumper');
    check(workers.length===[1,1,2,2,3][i] && workers.every(it=>it.depth===it.x+it.y),'펌프꾼 배치');
    if (i===4) break;
    if (i===1) { check(!G.canUpgradeWell(),'넓은 들판 필요'); G.unlockStage(2,true); }
    if (i===2) { check(!G.canUpgradeWell(),'첫 보스 처치 필요'); p.bossWin1=true; }
    check(G.canUpgradeWell() && G.upgradeWell(),'승급');
  }
  check(!G.upgradeWell() && !p.gold && !p.inv.jelly && !p.inv.fang && !p.res.essence && !p.res.ore,'비용 정산');
  p.depot={red:0,orange:0};
  F.townStructure('depot').state.hp=0; G.updateWell(60);
  check(!G.depotPts(),'창고 파괴'); F.townStructure('depot').state.hp=315;
  const door=F.wellDoor(), band=G.startSiege([['ogre',door.x,door.y]],{side:'east'}), m=band.mons[0];
  m.intruder=true; G.updateWell(60);
  check(!G.depotPts() && !F.buildTownMapItems().some(it=>it.kind==='pumper'),'침입 정지·대피');
  F.invadeTown(m,1,{});
  check(band.townFocus==='well' && p.well.stunUntil===G.S.t+20,'우물 우선 타격');
  m.dead=true; G.updateWell(1); check(!G.depotPts(),'피격 정지');
  p=reloadAfter(0); check(p.well.stunUntil-G.S.t===20,'정지 시간 복원');
  G.S.t+=20; G.updateWell(60); check(G.depotOf().red===16,'정지 해제');
}
{
  let p=fresh(); G.saveGame();
  const legacy=G.readSave(); delete legacy.well; legacy.at-=3600000;
  localStorage.setItem(saveKey,JSON.stringify(legacy)); G.loadGame();
  check(G.S.p.well.lv===1 && G.S.p.well.autoBuy && !G.depotPts(),'옛 장부 이행');
  p=reloadAfter(3600); check(p.depot.red===132 && p.well.lastOffline.secs===3600,'한 시간 적립');
  p=reloadAfter(4); check(p.depot.red===132 && Object.keys(p.depot).sort().join()==='orange,red','즉시 재로드');
  p.well.lv=5; p=reloadAfter(20*3600);
  check(p.well.lastOffline.red===10944 && p.well.lastOffline.orange===1080 && p.well.lastOffline.secs===43200,'12시간 상한');
  const ledger=JSON.stringify(p.depot); G.loadGame(); check(JSON.stringify(G.depotOf())===ledger,'중복 수령 방지');
  G.S.p.depot={red:99998,orange:0}; p=reloadAfter(3600);
  check(D.DEPOT.cap===99999 && G.depotPts()===99998 && p.well.lastOffline.red===0 && !p.well.lastOffline.orange,'공간만큼 적립');
}
{
  const p=fresh(); p.depot={red:10000,orange:1000};
  const space=(limit,k)=>Math.max(0,Math.floor((limit-G.weight()+1e-9)/D.POTIONS[k].w));
  const slow=space(G.carrySlow(),'orange'); check(G.depotTake('orange','slow')===slow,'쾌속 무게');
  const max=space(G.carryMax(),'red'); check(G.depotTake('red','all')===max && !G.depotTake('red',50),'최대 무게');
  p.depot={red:2,orange:0}; p.inv.red=p.inv.orange=0; p.gold=G.potPrice('red',50);
  check(G.fillBagFromShop()===52 && p.inv.red===52 && !p.gold && !p.depot.red,'창고 우선·상점 결제');
  const a={pots:{red:0,orange:0}}; p.gold=1000; p.well.autoBuy=false; p.depot.red=3;
  F.guildResupply(a); check(a.pots.red===3 && !a.pots.orange && p.gold===1000,'자동 구매 끔');
  p.well.autoBuy=true; F.townStructure('shop').state.hp=F.townStructure('stall').state.hp=0; F.guildResupply(a);
  check(p.gold===1000 && !G.fillBagFromShop(),'상점 파괴');
  F.townStructure('shop').state.hp=250; F.guildResupply(a);
  const price=G.potPrice('red',50)/50;
  check(a.pots.red===20 && a.pots.orange===4 && p.gold===1000-Math.ceil(17*price)-Math.ceil(4*price),'자동 구매 켬');
  p.well.stunUntil=1000; p.depot.red=54;
  G.guildOf().roster.push({}); G.updateWell(60);
  check(p.depot.red===53,'길드원 포함 일상 소비'); G.updateWell(3600);
  check(p.depot.red===50 && D.DEPOT.publicFloor===50,'비축 하한');
}
for (const [red,orange,first,cap] of [[10000,10000,90,600],[100,0,2,12],[8,0,2,6],[0,100,4,24]]) {
  const p=fresh(); p.depot={red,orange};
  const band=G.startSiege([['ogre',p.x,p.y]],{side:'west'});
  F.raidDepot(band); check(band.depotLootedPts===first,'비율 약탈');
  reloadAfter(0); const restored=G.S.sieges[0];
  for (let i=0;i<100;i++) F.raidDepot(restored);
  check(restored.depotLootedPts===cap && G.depotPts()===red+2*orange-cap,'침공 전체 상한·재로드');
}
{
  const p=fresh(); G.unlockStage(2,true); p.lv=10;
  for (const [red,mult] of [[0,1],[10000,1.05],[99999,1.2]]) {
    G.depotOf().red=red;
    const st=G.nestSt('cave'); Object.assign(st,{peace:0,rebuild:0,pressure:0,next:1000});
    F.updateCave(1); check(Math.abs(st.pressure-D.FRONT.gain*mult)<1e-8,'둥지 압력 '+red);
  }
}
print('v1.24 우물·창고·보급·침공 검증 통과');
