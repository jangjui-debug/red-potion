// jsc tools/v134-integration.js -- .   저장 경계 검사, 전투 표본 0판.
const root=arguments[0] || '.';
load(root+'/tools/headless-engine.js');
const G=GAME, key='red-potion-save-v1';
function check(ok,name) { if (!ok) throw Error(name); }
G.newGame('knight','male',{guide:true});
G.unlockStage(2,true);
G.startSiege([['goblin',114,96]],{side:'east'});
G.saveGame();
const regular=G.readSave().sieges[0];
G.S.p.guide.step='returnDepot';
G.depotTake('red',1);
G.saveGame();
const save=G.readSave(), intro=save.sieges[0];
check(save.v===16 && save.sieges.length===1 && intro.guideWave===1,'동문 병합');
for (const records of [[regular,intro],[regular]]) {
  localStorage.setItem(key,JSON.stringify({...save,sieges:records}));
  check(G.loadGame(),'옛 서막 저장 읽기');
  const fronts=G.S.sieges.filter(s=>s.side==='east');
  check(fronts.length===1 && fronts[0].guideWave===1 && fronts[0].mons.length===16,'중복·유실된 서막 복구');
}
localStorage.setItem('red-potion-unlocks-v1',JSON.stringify({races:{dwarf:true}}));
G.newGame('peddler','male',{race:'dwarf'});
const p=G.S.p, h=DATA.HOMELANDS.anvil_ledge;
p.homeland.quest='trial'; p.lv=h.trial.level;
[p.x,p.y]=h.trial.gate; p.inv.red=p.inv.orange=0;
p.haul.steamReserve=2*DATA.BOSS_BREW.steamPerBottle;
G.update(.01);
check(G.S.homeBoss && p.inv.red===2 && p.haul.steamReserve===0,'고향 시련 비상약');
p.dead=true; G.respawn();
check(p.haul.cartHome==='ready','고향 부활 뒤 수레 준비');
print('v1.34 중복·유실 저장 복원과 고향 보스 보급 통과');
