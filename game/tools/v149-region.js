// jsc tools/v149-region.js -- . [--flow-only]
const root=arguments[0] || '.';
function instrumentWalk(s) {
  return s.replace('  window.GAME = {','  window.wasteTest={updateWorldPaths,regionProgress,currentPoise,losePoise,hurtPlayer,wellDoor,invadeTown,raidDepot,floodTroop,addSiegeChest,claimSiegeChests,gainXp};\n  window.GAME = {');
}
load(root+'/tools/v062-engine.js');
DATA.DEFENSE.noPotionLoot=false;   // v2.34n 물약 약탈은 기본 꺼짐 — 이 검사는 약탈 계산 자체를 본다
const G=GAME,F=fightTest,T=wasteTest,D=DATA,W=D.WORLD_REGIONS.waste,B=D.WASTE_WARLORD;
const check=(ok,msg)=>{if (!ok) throw Error(msg);};
const place=at=>{[G.S.p.x,G.S.p.y]=at;};
const walk=at=>{place(at);T.updateWorldPaths();};
const at=xy=>G.S.p.x===xy[0] && G.S.p.y===xy[1];
const random=rng(131); let calls=0;
Math.random=()=>{calls++;return random();};
G.newGame('knight','male');

check(calls===2 * firstFieldCount() && G.S.mons.length===firstFieldCount() && firstFieldSnapshot(G.S.mons),'인간 시작 난수·배치');
G.saveGame();
const fresh=G.readSave(),key='red-potion-save-v1';
check(fresh.v===16 && fresh.wasteMeadow===1,'저장 형식');
for (let v=1;v<=15;v++) {
  const old={...fresh,v,gold:971,inv:{...fresh.inv,red:33},dungeons:{mine:{wins:1},fort:{wins:2}}};
  delete old.wasteMeadow;
  localStorage.setItem(key,JSON.stringify(old));
  check(G.loadGame() && G.S.p.regions.waste.bossFirst && G.S.p.gold===971 && G.S.p.inv.red===33,'옛 저장 '+v);
  const b=G.exportBackup(); check(b.code.startsWith('RP1:'),'백업 접두');
  G.replaceBackup(b.code);
  check(G.S.p.regions.waste.open && G.S.p.dungeons.fort.wins===2,'과거 승리 복원 '+v);
}
localStorage.setItem(key,JSON.stringify(fresh));G.loadGame();localStorage.data.clear(); Math.random=rng(149); G.newGame('knight'); G.unlockStage(2,true);
let p=G.S.p;
for (const k of ['mine','fort']) {
  check(G.enterCave(k),'서쪽 던전');F.openDungeonFloor(DUNGEON.definitions[k].floors);F.killMon(G.S.cave.fight.m);G.exitCave();
}
check(p.regions.waste.open && !p.regions.waste.bossFirst && !G.startRaceUnlocked('orc'),'길목 개방');
walk(D.HOMELANDS.slag_forge.parentLink.basinAt);check(G.mapRegion==='home:slag_forge','분지 고향 방문');
walk([8,8]);walk(D.HOMELANDS.slag_forge.parentLink.homeAt);
check(G.mapRegion===1 && at(D.HOMELANDS.slag_forge.parentLink.basinAt),'분지 고향 복귀');
walk(D.FIELD1.exits.west);check(G.mapRegion==='waste' && at(W.meadow.entry) && G.tiles.length===512,'황무지 도보 진입');
walk(W.camp);check(p.regions.waste.campFound && G.takeCoach('basin') && G.takeCoach('waste'),'야영지 역마차');
walk([10.5,13.5]);G.saveGame();G.loadGame();p=G.S.p;
walk([8,8]);walk(D.HOMELANDS.slag_forge.parentLink.homeAt);
check(G.mapRegion==='waste' && at([10.5,13.5]),'황무지 고향 복귀');
const carts=G.S.mons.filter(m=>m.supplyCart);
check(carts.length===4,'수레 네 곳');
p.inv.red=p.inv.orange=0;
const iron=p.res.blackIron, rand=Math.random;
Math.random=()=>.1;F.killMon(carts[0]);Math.random=rand;
check(p.inv.red===18 && p.inv.orange===2 && p.res.blackIron===iron+1,'첫 수레 약탈');
p.inv.red=10000;const depot={...G.depotOf()};F.killMon(carts[3]);
check(p.depot.red===depot.red+12 && p.depot.orange===depot.orange+1,'초과 물약 창고');
check(G.readSave().wasteCarts[carts[0].homeX+','+carts[0].homeY]===45,'약탈 재생 시간 저장');
G.S.t+=45; G.update(.05);check(!carts[0].dead && carts[0].hp===200,'수레 재생');
const runner=G.S.mons.find(m=>m.kind==='powderRunner'),shield=G.S.mons.find(m=>m.kind==='ironShielder');
place([runner.x,runner.y]);runner.target=p;runner.blastAt=G.S.t;
F.updateMon(runner,.05);check(Math.abs(runner.blastUntil-G.S.t-1.1)<1e-6,'폭발 예고');
shield.x=runner.x+1;shield.y=runner.y;const poise=T.currentPoise(shield);
F.killMon(runner);check(T.currentPoise(shield)===poise-15,'역폭발');
const nextRunner=G.S.mons.find(m=>m.kind==='powderRunner' && !m.dead);
place([nextRunner.x,nextRunner.y]);nextRunner.target=p;nextRunner.blastAt=G.S.t;F.updateMon(nextRunner,.05);
const beforeBlast=p.hp;G.S.t+=1.11;F.updateMon(nextRunner,.05);
check(!nextRunner.dead && beforeBlast>p.hp && beforeBlast-p.hp<=Math.floor(p.maxhp*.12),'화약병 폭발 뒤 생존·피해 상한');
const guardHp=shield.hp;
shield.target=p;F.hurtMon(shield,100,{ref:p,swing:{...F.newSwing(),basic:true}});
check(guardHp-shield.hp===70,'방패 정면 평타');
T.losePoise(shield,1000);check(Math.abs(shield.staggerUntil-G.S.t-1.2)<1e-6,'방패 붕괴');
walk(W.smelter.at);check(G.S.cave?.site==='smelter','용광로 입장');
const layout=JSON.stringify(G.S.cave.layout.tiles);
G.saveGame();G.loadGame();check(JSON.stringify(G.S.cave.layout.tiles)===layout,'회랑 저장');
F.openDungeonFloor(2);G.saveGame();G.loadGame();p=G.S.p;
check(G.S.cave.floor===2 && G.S.cave.fight.m.max===4200,'감독관 복원');
let money=p.gold, ore=p.res.blackIron,scroll=p.mats.weapon+p.mats.armor;
const supervisor=G.S.cave.fight.m;
supervisor.hp=supervisor.max*.5;F.updateMon(supervisor,.05);
check(G.S.cave.fight.prop?.bossProp.kind==='ore','반피 슬래그 기둥');
F.killMon(supervisor);
check(p.gold===money+180 && p.res.blackIron===ore+4 && p.mats.weapon+p.mats.armor===scroll+2,'용광로 보상');
place(G.S.cave.layout.stairs);F.updateDungeon(.05);
check(G.mapRegion==='waste' && at(W.smelter.approach) && p.dungeons.smelter.wins===1,'용광로 귀환');
walk(B.gate);const f=G.S.steppeFight;
check(f && f.m.max===8600,'대족장 입장');
const tick=()=>{G.S.t+=.05;F.updateMon(f.m,.05);};
const until=fn=>{for(let i=0;i<900 && !fn();i++) tick();check(fn(),'대족장 단계 진행');};
p.hp=p.maxhp=250;
until(()=>f.action?.type==='basic' && G.parryTime(f.m)>0);
F.hurtMon(f.m,2,{ref:p,swing:{...F.newSwing(),basic:true},heavy:true});
check(!f.action && Math.abs(f.m.staggerUntil-G.S.t-.8)<1e-6,'기본 공격 패링');
until(()=>f.action?.part.parryable && G.parryTime(f.m)>0);
F.hurtMon(f.m,2,{ref:p,swing:F.newSwing(),heavy:true});
check(!f.pattern && !f.action,'내려찍기 패링');
G.S.t++;const hp=p.hp;T.hurtPlayer(9999,f.m);
check(hp-p.hp===30 && p.reboundUntil===G.S.t+.5,'단발 12%와 주황 수혈');
f.m.hp=f.m.max*.69;until(()=>f.prop && f.cart);check(f.prop.hp===165 && f.cart.supplyCart.red===15,'2단계 군기와 수레');
until(()=>f.adds.length===2);f.m.hp=f.m.max*.34;
until(()=>f.action?.type==='flurry');check(f.action.part.beats.length===4 && !f.adds.length,'호위 퇴장과 4연타');
ore=p.res.blackIron;F.killMon(f.m);
check(p.regions.waste.bossFirst && G.startRaceUnlocked('orc') && p.res.blackIron===ore+5,'첫 처치 정식 해금');
place(W.camp);check(G.takeCoach('basin'),'본성 복귀');
p.lv=22;p.xp=0;T.gainXp(20900);check(p.lv===23 && p.xp===0,'23레벨 경험치');
T.gainXp(22951);check(p.lv===24 && p.xp===(D.MAX_LV>24?1:0),'24레벨 경험치');
p.regions.plateau.bossFirst=true;G.guildOf().level=3;
const tiers=D.CLASSES.knight.speedTiers;
check(G.trainingCap()===21 && G.speedTier('knight',24).aspd===tiers.at(-1)[1]*1.12,'성장');
p.res.blackIron=32;p.gold=2750;p.up.redMastery=1;
const w=G.gearAtk(),a=G.gearDef(),enh=p.gear.weapon.lv,red=G.potHeal('red'),orange=G.potHeal('orange');
check(G.forgeBlackIron('weapon') && G.forgeBlackIron('armor') && p.gear.weapon.lv===enh && G.gearAtk()===w+3 && G.gearDef()===a+2,'흑철 단조');
check(G.refineRedPotion() && G.potHeal('red')===red+1 && G.potHeal('orange')===orange+2,'2차 정련');
check(G.upgradeWellValve() && p.well.ironValve && p.gold===0 && p.res.blackIron===0,'밸브와 비용');
G.loadGame();p=G.S.p;check(G.gearAtk()===w+3 && p.up.redMastery===2 && p.well.ironValve,'단조·정련·밸브 저장');
p.well.oRem=0;const bottles=p.depot.orange;G.updateWell(120);
check(p.depot.orange-bottles===Math.floor(D.WELL.levels[p.well.lv].orangePerMin*2+1),'밸브 생산');
p.depot={red:10000,orange:10000};
const door=T.wellDoor(),band=G.startSiege([['ogre',door.x,door.y]],{side:'east'});
band.mons[0].intruder=true;T.invadeTown(band.mons[0],1,{});
check(p.well.stunUntil===G.S.t+10,'보강 우물 피격 정지');
for(let i=0;i<100;i++) T.raidDepot(band);
check(band.depotLootedPts===480,'창고 약탈 한도 600→480');
G.endSiege('win',band);
for (const lv of [17,18]) for (const won of [false,true]) for (const threat of [0,1,2,3]) {
  p.lv=lv;
  p.regions.waste.bossFirst=won;
  const wave={key:'mine',total:48,act:0,reinforced:true,threat},kinds=[];
  for(let i=0;i<48;i++) kinds.push(T.floodTroop(wave,Math.floor(i/16),i,i%16).kind);
  const enabled=lv>=18 && threat>0 && (won || threat>=2);
  check(['ironShielder','powderRunner'].every(k=>kinds.includes(k)===enabled),'서문 편성 '+[lv,won,threat]);
  T.addSiegeChest(p.x,p.y,true,threat,'west');ore=p.res.blackIron;T.claimSiegeChests(p);
  check(p.res.blackIron-ore===(won?threat:0),'서문 상자 '+threat);
}
print('v1.49 진행·저장·전투 기믹 단위 검사 통과');
if (!Array.from(arguments).includes('--flow-only')) {
  let games=0,peak=0; const failures=[];
  function measure(tool,args) {
    const env=createGlobalObject(),rows=[];env.arguments=[root,...args];env.print=line=>rows.push(JSON.parse(line));
    env.load(root+'/tools/'+tool+'.js');return rows;
  }
  function sample(site,n,lv,classes,party,extra=[]) {
    const rows=measure('balance-sim',[site,String(n),lv,classes,'roam',String(party),'body','--gear=normal','--hunt-bench','--boss-hit','--cut-seeds=0',...extra]);
    for (const row of rows) {
      if (row.cls==='knight' && row.id.startsWith('waste/nest') && !(row.pressure>=58 && row.pressure<=75))
        failures.push(row.id+' 기사 압박 '+row.pressure+'%');
      if (row.id==='waste/boss' && !(row.maxPressure4s>=115 && row.maxPressure4s<=145))
        failures.push(row.cls+' '+row.id+' 4초 피크 '+row.maxPressure4s+'%');
      print(JSON.stringify({...row,race:extra.includes('--orc-hero')?'orc':'human'}));
      games+=row.seeds;peak=Math.max(peak,row.singleHitPct);
      check(!row.deaths && row.singleHitPct<=12.000001 && (row.kills==null || row.kills===n) && (row.clears==null || row.clears===n),JSON.stringify(row));
    }
  }
  sample('^waste/nest',2,'recommended','knight,berserker,archer,mage',0);
  sample('^waste/slagBattery$',4,'20','knight',2);
  const walks=measure('v062-walk',['expedition','smelter','1','6','0','19','knight','--finite','--passive','--gear=normal','--red=400']);
  games+=walks.length;check(walks.length===6 && walks.every(r=>r.clear && r.reached===2),'용광로 도보 원정');
  sample('^waste/boss$',2,'21','knight,berserker,lancer,archer,mage',0);
  for (const race of ['human','orc']) sample('^waste/boss$',3,'21','knight,berserker',0,race==='orc'?['--orc-hero']:[]);
  check(games===64,'표본 수');check(!failures.length,failures.join(', '));print('들판 32 · 동행 4 · 원정 6 · 대족장 22 · 합계 '+games+'판 · 들판/보스 단발 최대 '+peak.toFixed(4)+'%');
}
