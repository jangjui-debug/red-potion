// game/에서 jsc tools/v110-ashland.js -- .  (같은 엔진으로 들판 320회 포함)
const root=arguments[0] || '.';
function instrumentWalk(source) {
  return source.replace('  window.GAME = {','  window.ashTest={raceBasic,raceIncoming,racePotion,beastState,addGuildRecruit,gainXp,updateWorldPaths,tickAshShocks,hurtPlayer};\n  window.GAME = {');
}
load(root+'/tools/v062-engine.js');
const G=GAME, D=DATA, F=fightTest, T=ashTest, land=D.WORLD_REGIONS.plateau, B=D.BOSS2;
const check=(ok,label)=>{if (!ok) throw Error(label);};
const near=(a,b)=>Math.abs(a-b)<1e-6;
const saveKey='red-potion-save-v1';
Math.random=rng(110);
G.newGame('knight'); G.unlockStage(2,true);
let p=G.S.p;
check(!G.enterPass(true) && !G.changeRace('dwarf') && !G.enterCave('quarry'),'첫 길목 잠금');
p.bossWin1=true;
check(G.enterPass(true),'바람 고개 입장');
p.x=D.PASS.rect.x0+D.PASS.rect.w-.6; G.update(.05);
check(G.S.region===2 && p.regions.plateau.arrived && !p.regions.plateau.campFound,'도보 첫 도착');
G.saveGame(); check(G.loadGame() && !G.S.p.regions.plateau.campFound,'입구에서 저장해도 발견 전');
p=G.S.p; p.moveTo={x:land.camp[0],y:land.camp[1]};
for (let i=0;i<220 && !p.regions.plateau.campFound;i++) G.update(.05);
check(p.regions.plateau.campFound && G.guildOf().recruits.filter(a=>a.race==='dwarf').length===1,'돌담 야영지 첫 방문자');
[p.x,p.y]=land.camp;
check(G.takeCoach('basin') && G.mixAshPowder() && G.takeCoach('plateau'),'역마차와 본성 광석 배합');
function visitors(unlocked) {
  const g=G.guildOf(), grades=new Set(), rand=rng(110);
  let dwarves=0; g.level=3;
  for(let i=0;i<4000;i++) {
    T.addGuildRecruit(g,0,rand);
    const a=g.recruits.pop();
    if (a.race==='dwarf') {dwarves++; grades.add(a.grade);}
  }
  check(Math.abs(dwarves/4000-(unlocked?.25:.15))<.02 && grades.size===(unlocked?3:1),'방문 비율과 등급');
}
visitors(false);
const pack=G.S.steppePacks[0], foe=pack.members[0];
check(new Set(G.S.mons.map(m=>m.kind)).size===4 && G.S.steppePacks.length>=4,'네 종과 네 사냥터');
p.race='dwarf'; p.maxhp=200; p.hp=180;
p.x=foe.x+1;p.y=foe.y; foe.target=p; foe.asleep=false;
p.lastStep=G.S.t;
check(near(T.raceIncoming(p,foe,10),12.2) && T.raceBasic(p,foe).bonus===0,'발걸음 약점');
p.hp=100; check(near(T.raceIncoming(p,foe,10),10.4),'절반 체력 완화');
G.S.t+=1.21; check(T.raceBasic(p,foe).bonus===.07 && T.raceIncoming(p,foe,10)===10,'모루 버팀');
const hp=foe.hp;
T.racePotion(p,0,[foe]); T.racePotion(p,5,[]);
for(let i=0;i<3;i++) T.racePotion(p,5,[foe]);
check(foe.hp===hp,'무효 회복과 세 병');
T.racePotion(p,5,[foe]);
check(foe.hp<hp && !foe.heroPush && p.ashFooting && p.stoneSkin,'네 병 울림과 발판');
const after=foe.hp;
for(let i=0;i<4;i++) T.racePotion(p,5,[foe]);
check(foe.hp===after,'울림 재발동 대기');
G.S.t+=.05; const body=p.hp;
T.hurtPlayer(20,foe);
check(near(body-p.hp,20*.8*.88) && !p.stoneSkin,'돌갗 한 번과 굳은 발판');
p.race='human'; p.hp=p.maxhp=2000;
[p.x,p.y]=B.gate; T.updateWorldPaths();
let f=G.S.steppeFight;
function advance(until) {
  for(let i=0;i<650 && !until();i++){G.S.t+=.05; F.updateMon(f.m,.05);}
  check(until(),'엄니왕 단계 시간 초과');
}
advance(()=>f.action?.type==='charge');
check(f.action.lane.length>5 && f.m.state==='chargeWind','기둥까지 긴 예고선');
advance(()=>f.down>0); check(f.down<=1.5,'기둥 기절');
f.m.hp=f.m.max*.7;
advance(()=>f.action?.type==='flurry' && f.adds.length===3);
check(f.phase===1 && f.action.part.beats.length===3,'두 번째 단계 세 번 찍기와 새끼 셋');
advance(()=>G.S.ashShocks.length>0);
f.m.hp=f.m.max*.35;
advance(()=>f.action?.type==='return');
const before=G.S.ashShocks.length; advance(()=>f.action?.back);
check(f.phase===2 && G.S.ashShocks.length>before,'왕복 돌진 뒤 여진');
F.killMon(f.m);
check(p.regions.plateau.bossFirst && G.raceUnlocked('dwarf') && !G.S.mons.some(m=>m.ashCalf),'처치 보상과 해금');
visitors(true);
[p.x,p.y]=land.quarry.at; T.updateWorldPaths();
check(G.S.cave.site==='quarry' && G.S.cave.layout.maze && !p.dungeons.mine,'채석장 독립 진행');
const layout=JSON.stringify(G.S.cave.layout.tiles);
G.saveGame(); check(G.loadGame() && G.S.cave.site==='quarry' && JSON.stringify(G.S.cave.layout.tiles)===layout,'채석장 저장 복원');
F.openDungeonFloor(2); G.saveGame(); G.loadGame(); p=G.S.p;
check(G.S.cave.floor===2 && G.S.cave.fight.m.d.name==='채석장 문지기','문지기 층 재개');
F.killMon(G.S.cave.fight.m); [p.x,p.y]=G.S.cave.layout.stairs; F.updateDungeon(.05);
check(!G.S.cave && G.S.region===2 && p.dungeons.quarry.wins===1 && !p.dungeons.mine && near(p.x,land.quarry.approach[0]),'채석장 승리·원래 지역 복귀');
[p.x,p.y]=land.camp;check(G.takeCoach('basin') && G.changeRace('dwarf'),'본성 주인공 변경');
p.lv=18; p.xp=0; const oldWeight=G.carryMax(), oldHeal=G.potHeal('red');
check(!G.refineRedPotion() && G.trainingCap()===11,'18까지 병당 회복과 훈련 상한 유지');
for (const cls of Object.keys(D.CLASSES)) {
  for (let level=1;level<=18;level++) {
    p.cls=cls; p.lv=level;
    const tiers=D.CLASSES[cls].speedTiers.filter(([lv])=>lv<=level);
    const sp=G.speedTier(cls,level);
    check(sp.tier===tiers.length && near(sp.aspd,tiers.at(-1)[1]),'기존 공속 '+cls+' '+level);
    check(G.carryMax()===Math.round(D.STR.base+G.strOf()*D.STR.perStr),'기존 가방 '+cls+' '+level);
  }
}
p.cls='knight'; p.lv=18;
T.gainXp(D.XP_NEXT.slice(17,21).reduce((a,b)=>a+b,0));
check(p.lv===22 && p.xp===0 && G.carryMax()===oldWeight+4 && G.trainingCap()===19,'상한·힘당 무게·훈련');
check(G.readSave().xp===0 && G.refineRedPotion() && !G.refineRedPotion() && G.potHeal('red')===oldHeal+1,'승급과 상한 자동 저장');
check(G.speedTier('knight',18).tier===5 && G.speedTier('knight',19).tier===6,'기존 공속과 새 계단');
G.saveGame(); check(G.loadGame() && G.S.p.race==='dwarf' && G.S.p.lv===22,'새 상한과 종족 저장');
const old=G.readSave();
Object.assign(old,{region:2,regionId:'plateau',pos:[40,50],race:undefined,lv:16,bossWinCur:true});
delete old.ashland; delete old.regions.plateau;
localStorage.setItem(saveKey,JSON.stringify(old)); G.loadGame();
check(G.S.p.race==='human' && G.S.p.regions.plateau.bossFirst && G.canCoach('basin') && G.S.p.gold===old.gold && G.S.p.tokens===old.tokens && JSON.stringify(G.S.p.bld)===JSON.stringify(old.bld),'옛 고원 승리·재산·야영지 보존');
const earliest={...old,v:3,tokens:37,gold:1234,bld:{bench:2,shop:2,smithy:2,tower:2}};
delete earliest.towns; delete earliest.prog; delete earliest.regions; delete earliest.regionId;
localStorage.setItem(saveKey,JSON.stringify(earliest));
check(G.loadGame() && G.S.region===2 && G.S.p.gold===1234 && G.S.p.tokens===37 && G.townComplete() &&
  G.towerOpen() && G.S.p.regions.plateau.campFound && near(G.S.p.x,land.camp[0]),'최초 형식의 건물·증표·탑 복원');
function measure(tool,args) {
  const env=createGlobalObject(), samples=[];
  env.arguments=[root,...args];
  env.print=line=>samples.push(JSON.parse(line));
  env.load(root+'/tools/'+tool+'.js');
  return samples;
}
const full=Array.from(arguments).includes('--full');
const walks=measure('v062-walk',['expedition','quarry','1',full?'6':'1','0','16','knight','--finite','--passive','--cost','--red=400']);
check(walks.length===(full?6:1) && walks.every(row=>row.reached===2 && row.clear),'채석장 도보 완주');
if (arguments[1] === '--unit') {
  const [boss] = measure('balance-sim',['^plateau/boss$','1','17','knight','roam','0','body','--boss-hit','--cut-seeds=0','--gear=normal','--hunt-bench']);
  check(boss.kills===1 && !boss.deaths && boss.singleHitPct<=12,'보통 장비 Lv17 기사 엄니왕 완주·단발 상한');
  print('v1.10 단위 검사 · 보통 장비 Lv17 기사 엄니왕 '+boss.killTime+'초 · 사망 '+boss.deaths+'%');
} else {
  const failures=[];
  const n=full?'8':'1';
  const rows=measure('balance-sim',['^plateau/nest',n,'recommended',full?'':'knight','roam','0','body','--gear=normal','--hunt-bench']);
  for (const [i,nest] of land.meadow.nests.filter(n=>!n.quiet && !n.tier).entries()) {   // v2.15 넓힌 땅의 새 둥지는 빼고
    const group=rows.filter(r=>r.id==='plateau/nest'+(i+1));
    const pressure=group.reduce((n,r)=>n+r.pressure,0)/group.length;
    print(nest.name+' · '+pressure.toFixed(2)+'%');
    check(group.length===(full?10:1) && group.every(r=>!r.deaths && r.peakHitPct<=12),'둥지 생존·단발');
    if (!(pressure>=60 && pressure<=75)) failures.push(nest.name+' '+pressure+'%');
  }
  const races=['human','beast','dwarf'];
  function sample(race,classes,moving) {
    const opts=[moving?'^plateau/nest1$':'^plateau/boss$',full?'6':'1','17',classes,'roam','0','body','--gear=normal','--hunt-bench','--boss-hit'];
    if (race!=='human') opts.push('--'+race+'-hero');
    if (moving) opts.push('--sidestep');
    const samples=measure('balance-sim',opts);
    for (const r of samples) {
      print([race,r.cls,moving?'좌우 이동':'사거리 유지',r.killTime,r.pressure].join(' · '));
      check(!r.deaths && r.singleHitPct<=12.000001 && (moving || r.kills===r.seeds),'생존·단발·처치');
    }
    return samples;
  }
  const holds=(full?races:['human','dwarf']).map(r=>sample(r,full?'knight,archer,mage,peddler,crossbow':'knight,peddler',false));
  for (const h of holds[0].filter(r=>['knight','peddler','crossbow'].includes(r.cls)))
    if (!(holds.at(-1).find(r=>r.cls===h.cls).killTime<h.killTime)) failures.push(h.cls+' 난쟁이 처치 단축');
  const moves=races.map(r=>sample(r,full?'archer,thrower':'archer',true));
  for (const [i,r] of moves[2].entries())
    if (!(r.pressure>Math.max(moves[0][i].pressure,moves[1][i].pressure))) failures.push(r.cls+' 이동 압박');
  check(!failures.length,failures.join(', '));
  print('v1.10 고원 통과');
}
