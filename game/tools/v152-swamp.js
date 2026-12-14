// jsc tools/v152-swamp.js -- . [--flow-only]
const root=arguments[0] || '.';
load(root+'/tools/v202-monster-fixture.js');
function instrumentWalk(s) {
  return s.replace('  window.GAME = {','  window.swampTest={updateWorldPaths,updateRecall,contaminate,tickSwamp,washMire,partApi,openSouthSwamp,hurtPlayer,floodTroop,addSiegeChest,claimSiegeChests,gainXp};\n  window.GAME = {');
}
load(root+'/tools/v062-engine.js');
const G=GAME,F=fightTest,T=swampTest,D=DATA,W=D.WORLD_REGIONS.swamp,B=D.SWAMP_MAW;
const check=(ok,msg)=>{if (!ok) throw Error(msg);};
const place=at=>{[G.S.p.x,G.S.p.y]=at;};
const walk=at=>{place(at);T.updateWorldPaths();};
const at=xy=>G.S.p.x===xy[0] && G.S.p.y===xy[1];
const random=rng(131); let calls=0;
Math.random=()=>{calls++;return random();};
G.newGame('knight','male');

check(calls===2 * firstFieldCount() && G.S.mons.length===firstFieldCount() && firstFieldSnapshot(G.S.mons),'인간 시작 난수·배치');
let monsterHash=2166136261;
for (const ch of JSON.stringify(originalMonsterDefinitions(D.MONSTERS))) monsterHash=Math.imul(monsterHash^ch.charCodeAt(0),16777619);
check(monsterHash>>>0===3540689066,'원본 몬스터');
for (const [kind,h,g,w,gap,hold] of [['red',6,2,.1,.20,.26],['orange',20,8,.22,.32,.40]]) {
  const pot=D.POTIONS[kind];check(pot.hp===h && pot.price===g && pot.w===w && pot.minGap===gap && pot.hold===hold,'물약 원본 '+kind);
}
G.saveGame();
const fresh=G.readSave(),key='red-potion-save-v1';
check(fresh.v===16 && fresh.swampMeadow===1,'저장 형식');
for (let v=1;v<=15;v++) {
  const old={...fresh,v,gold:971,inv:{...fresh.inv,red:33},seen2:true,ashland:false,bossWin1:true,dungeons:{den:{wins:1},watch:{wins:2}}};
  delete old.swampMeadow;
  localStorage.setItem(key,JSON.stringify(old));
  check(G.loadGame() && G.S.p.regions.swamp.bossFirst && G.S.p.gold===971 && G.S.p.inv.red===33,'옛 저장 '+v);
  const b=G.exportBackup(); check(b.code.startsWith('RP1:'),'백업 접두');
  G.replaceBackup(b.code);
  check(G.S.p.regions.swamp.open && G.S.p.dungeons.watch.wins===2,'과거 승리 복원 '+v);
}
localStorage.setItem(key,JSON.stringify(fresh));G.loadGame();localStorage.data.clear(); Math.random=rng(149); G.newGame('knight'); G.unlockStage(2,true);
let p=G.S.p;
p.dungeons ||= {};p.dungeons.den={wins:1};p.dungeons.watch={wins:1};p.bossWin1=true;
T.openSouthSwamp(p);G.saveGame();G.loadGame();p=G.S.p;
check(p.regions.swamp.open && !p.regions.swamp.bossFirst && G.startRaceUnlocked('scalefolk'),'본판 해금 분리');
Object.assign(p.regions.steppe,{open:true,arrived:true,campFound:true});
check(G.takeCoach('steppe'),'대초원 진입');
walk(D.HOMELANDS.reed_stilt.parentLink.viaAt);walk([8,8]);walk(D.HOMELANDS.reed_stilt.parentLink.homeAt);
check(G.mapRegion==='steppe' && at(D.HOMELANDS.reed_stilt.parentLink.viaAt),'대초원 고향 복귀');
walk(D.WORLD_REGIONS.steppe.wide.south.at);check(G.mapRegion==='swamp' && G.tiles.length===512,'남쪽 길목');
walk([2.5,10.5]);check(at(D.WORLD_REGIONS.steppe.wide.south.arrival) && G.mapRegion==='steppe','대초원 복귀');
walk(D.WORLD_REGIONS.steppe.wide.south.at);walk(W.camp);
check(G.takeCoach('basin') && G.takeCoach('swamp'),'장대 야영지 역마차');
place(W.meadow.entry);check(G.townReturn(),'H 귀환 시전');T.updateRecall(2);
check(at(W.camp) && G.mapRegion==='swamp','현지 야영지 귀환');
walk([10.5,13.5]);G.saveGame();G.loadGame();p=G.S.p;
walk([8,8]);walk(D.HOMELANDS.reed_stilt.parentLink.homeAt);
check(G.mapRegion==='swamp' && at([10.5,13.5]),'습지 고향 복귀');
const pots=G.S.mons.filter(m=>m.purifyPot),world=G.S.world;
check(pots.length===4 && W.meadow.nests.filter(n=>!n.quiet && !n.tier).every(n=>Object.values(n.mix).reduce((a,b)=>a+b)===4),'정원과 수문솥');
world.rng=()=>.1;
p.inv.red=p.inv.orange=0;place([pots[0].x,pots[0].y]);F.killMon(pots[0]);
check(p.inv.red===15 && p.inv.orange===1 && p.res.mireAmber===1,'수문솥 보급');
p.inv.red=10000;const depot={...G.depotOf()};place([pots[3].x,pots[3].y]);F.killMon(pots[3]);
check(p.depot.red===depot.red+10 && p.depot.orange===depot.orange+1,'초과분 창고');
check(G.readSave().sluiceTimers[pots[0].id]===50,'재생 저장');
const savedSeed=G.readSave().mireSeed;
check(Number.isInteger(savedSeed),'월드 난수 상태 저장');
place([pots[0].x,pots[0].y]);
const guard=G.S.mons.find(m=>m.kind==='shellGuard'), crab=G.S.mons.find(m=>m.kind==='carapaceCrab');
for (const m of [guard,crab]) Object.assign(m,{x:p.x+1,y:p.y});
crab.shellUntil=world.t+3;crab.usedShell=true;
const ally={...p,id:'guest',x:p.x+.1};G.S.players.set(ally.id,ally);
ally.inv={...p.inv,red:0,orange:0};ally.res={...p.res};ally.depot={red:0,orange:0};
const second=pots[1];ally.x=second.x;ally.y=second.y;
const before=p.inv.red;F.killMon(second);
check(ally.inv.red===15 && ally.inv.orange===1 && p.inv.red===before,'참여 거리·개인 가방');
ally.x=p.x+.1;ally.y=p.y;
world.mireHazards.push({x:p.x,y:p.y,r:1,at:world.t});
T.tickSwamp(world);check(p.mireDot && ally.mireDot,'두 생존자 진흙');
world.mireHazards.push({x:p.x,y:p.y,r:1,at:world.t+1});
T.washMire(ally,world);check(!ally.mireDot && !world.mireHazards.length && guard.shieldOffUntil===world.t+2.5 && !crab.shellUntil,'동료 정화 파동');
guard.target=ally;check(guard.targetId===ally.id && guard.target===ally,'대상 ID 조회');
const team=new Map(G.S.players);G.S.players.clear();check(!guard.target,'생존자 0명 표적 해제');G.S.players=team;
p.hp-=10;check(G.drink('red') && !p.mireDot && !p.mistUntil,'물약 세척');G.S.players.delete(ally.id);
G.S.t=pots[0].returnAt;G.update(.05);check(!pots[0].dead,'50초 수문솥 재생');
walk(W.sunken.at);check(G.S.cave?.site==='sunken','수문 입장');
const originalRun=G.S.cave.progress.run;
for (let run=1;run<=6;run++) {
  G.S.cave.progress.run=run;
  F.openDungeonFloor(1);
  const floor=G.S.cave.layout;
  check(floor.rooms.length===4 && MAZE_DEVICES.validate(floor),'수문 1층 방·장치·계단 접근 '+run);
}
G.S.cave.progress.run=originalRun;
F.openDungeonFloor(1);
check(G.S.cave.layout.rooms.length>=3 && G.S.cave.layout.rooms.length<=4,'수문 1층 전투 방 수');
check(G.S.cave.layout.devices.filter(o=>o.type==='lever').length===1,'사슬 수문 지렛대');
const layout=JSON.stringify(G.S.cave.layout.tiles);G.saveGame();G.loadGame();
check(JSON.stringify(G.S.cave.layout.tiles)===layout,'수문 1층 복원');
F.openDungeonFloor(2);G.saveGame();G.loadGame();p=G.S.p;
check(G.S.cave.floor===2 && G.S.cave.fight.m.max===5800,'문지기 복원');
const gate=G.S.cave.fight.m;
p.maxhp=p.hp=250;p.race='scalefolk';
for(let i=0;i<4;i++){G.S.t++;T.hurtPlayer(1,gate);}
p.hp=250;G.S.t++;T.hurtPlayer(999,gate);
check(p.hp===220 && p.reboundUntil===G.S.t+.5,'냉혈 단발 상한·주황 수혈');
p.up.lotusSeed=true;p.lotusClearUntil=G.S.t+4;G.S.t++;T.hurtPlayer(999,gate);
check(p.hp===220-Math.round(30*.85) && p.reboundUntil===G.S.t+.5,'상한 후 연꽃 경감');p.up.lotusSeed=false;p.reboundUntil=0;
G.S.t++;T.hurtPlayer(999,gate,false,{type:'basic'});check(!p.reboundUntil,'평타 수혈 차단');
let gold=p.gold,amber=p.res.mireAmber,scroll=p.mats.weapon+p.mats.armor;
F.killMon(gate);check(p.gold===gold+260 && p.res.mireAmber===amber+4 && p.mats.weapon+p.mats.armor===scroll+2,'첫 수문 보상');
place(G.S.cave.layout.stairs);F.updateDungeon(.05);
check(G.mapRegion==='swamp' && at(W.sunken.approach),'서쪽 계단 복귀');
check(G.enterCave('sunken'),'수문 재입장');F.openDungeonFloor(2);
gold=p.gold;amber=p.res.mireAmber;scroll=p.mats.weapon+p.mats.armor;
F.killMon(G.S.cave.fight.m);
check(p.gold===gold+130 && p.res.mireAmber===amber+2 && p.mats.weapon+p.mats.armor===scroll+1,'반복 수문 보상');
G.exitCave();
walk(B.gate);const f=G.S.steppeFight;
check(f && f.m.max===B.hp,'늪아귀 결전');
const tick=()=>{G.S.t+=.05;F.updateMon(f.m,.05);};
const until=fn=>{for(let i=0;i<900 && !fn();i++) tick();check(fn(),'늪아귀 단계 진행');};
p.hp=p.maxhp=1000;
until(()=>f.action?.type==='basic' && G.parryTime(f.m)>0);
F.hurtMon(f.m,2,{ref:p,swing:{...F.newSwing(),basic:true},heavy:true});check(!f.action,'평타 패링');
place([f.m.x+4,f.m.y]);until(()=>f.action?.part.pullTo);until(()=>f.action?.type==='sweep');
check(Math.abs(Math.hypot(p.x-f.m.x,p.y-f.m.y)-1.75)<.01,'긴 혀 당기기');
// 예고가 끝난 뒤 경로에 기둥이나 물이 생겨도 이미 맞은 대상은 마지막 보행 가능 위치에서 멈춘다.
for (const tile of ['water','swamp_reed_edge']) {
  const col=Math.floor(f.m.x)+2,row=Math.floor(f.m.y),old=G.tiles[row][col];
  G.tiles[row][col]=tile;place([f.m.x+4,f.m.y]);
  const tongue=B.phases[0].patterns[0].parts[0];
  f.action={type:'lines',part:tongue,remaining:0,warn:tongue.warn,index:0,rays:[{x:f.m.x,y:f.m.y,dx:1,dy:0,width:.7,length:7.5}]};
  f.pattern=B.phases[0].patterns[0];f.partIndex=0;tick();
  check(p.x>=col+1 && p.x<col+1.21 && F.walkable(p.x,p.y),'혀 이동 차단 '+tile);
  G.tiles[row][col]=old;
}
f.m.hp=f.m.max*.69;until(()=>f.cart);until(()=>f.adds.length===2);
check(f.cart.purifyPot && f.adds.every(a=>a.d.summonLife===14),'보스 수문솥·분열체');
check(B.telegraphPalette.line==='#e8c252' && B.telegraphPalette.fill==='#58c4b844','황동·비취 예고');
const expired=f.adds[0];G.S.t=expired.expiresAt;
F.updateMon(expired,.05);check(expired.dead && !G.S.mons.includes(expired),'14초 자연 소멸');
const adds=f.adds.slice();f.m.hp=f.m.max*.34;until(()=>f.phase===2);check(adds.every(a=>a.dead),'분열체 정리');
amber=p.res.mireAmber;F.killMon(f.m);check(p.regions.swamp.bossFirst && p.res.mireAmber===amber+5,'늪아귀 첫 보상');
place(W.camp);check(G.takeCoachHomeland('reed_stilt'),'고향 역마차');walk([8,8]);walk(D.HOMELANDS.reed_stilt.parentLink.homeAt);
check(G.mapRegion==='swamp' && at([10.5,13.5]),'역마차 방문 뒤 늪 복귀');
place(W.camp);check(G.takeCoach('basin'),'본성 복귀');
p.lv=27;p.xp=0;[32700,35600,38700].forEach(T.gainXp);
p.regions.plateau.bossFirst=p.regions.waste.bossFirst=p.regions.taiga.bossFirst=true;G.guildOf().level=3;
check(p.lv===30 && G.trainingCap()===27 && G.speedTier('knight',30).aspd===D.CLASSES.knight.speedTiers.at(-1)[1]*1.22,'최고 레벨·훈련장');
p.res.mireAmber=48;p.gold=5550;p.up.redMastery=3;p.cross.frostWeapon=p.cross.frostArmor=true;
const weapon=G.gearAtk(),armor=G.gearDef(),enh=p.gear.weapon.lv,red=G.potHeal('red'),orange=G.potHeal('orange');
check(['weapon','armor'].every(slot=>G.dispatch({type:'forgeMire',slot})) && G.gearAtk()===weapon+3 && G.gearDef()===armor+2 && p.gear.weapon.lv===enh,'3차 단조');
check(G.dispatch({type:'refinePotion'}) && G.potHeal('red')===red+1 && G.potHeal('orange')===orange+2,'4차 정련');
check(G.dispatch({type:'upgradeWellFilter'}) && p.well.lotusFilter && !p.gold && !p.res.mireAmber,'여과조 설치');
G.loadGame();p=G.S.p;check(p.up.redMastery===4 && p.well.lotusFilter && G.gearAtk()===weapon+3,'시설 복원');
p.depot={red:0,orange:0};p.well.rRem=p.well.oRem=0;G.updateWell(120);
check(p.depot.red===(D.WELL.levels[p.well.lv].redPerMin+2)*2 &&
  p.depot.orange===Math.floor((D.WELL.levels[p.well.lv].orangePerMin+.5)*2),'우물 생산');
p.inv.red=p.inv.orange=0;check(G.depotTake('red',1)===1 && p.filterUntil===G.S.t+180,'인출 방어');
T.contaminate(p,G.S.world,3);check(!p.filterUntil && !p.mireDot,'첫 오염 방어');
for (const won of [false,true]) for (const threat of [0,1,2,3]) {
  p.regions.swamp.bossFirst=won;
  const wave={key:'den',total:48,act:0,reinforced:true,threat},kinds=[];
  for(let i=0;i<48;i++) kinds.push(T.floodTroop(wave,Math.floor(i/16),i,i%16).kind);
  const enabled=won && threat>0;
  check(['shellGuard','carapaceCrab'].every(k=>kinds.includes(k)===enabled),'남문 편성 '+threat);
  T.addSiegeChest(p.x,p.y,true,threat,'south');amber=p.res.mireAmber;T.claimSiegeChests(p);
  check(p.res.mireAmber-amber===(enabled?threat:0),'남문 상자 '+threat);
}
const demoSession=createGlobalObject();
demoSession.arguments=[root];demoSession.load(root+'/tools/v132-demo.js');
print('v1.52 진행·저장·전투 기믹 단위 검사 통과');
if (!Array.from(arguments).includes('--flow-only')) {
  let games=0,peak=0; const failures=[];
  const core=[];
  function measure(tool,args) {
    const env=createGlobalObject(),rows=[];env.arguments=[root,...args];env.print=line=>rows.push(JSON.parse(line));
    env.load(root+'/tools/'+tool+'.js');return rows;
  }
  function sample(site,n,lv,classes,party,extra=[]) {
    const rows=measure('balance-sim',[site,String(n),lv,classes,'roam',String(party),'body','--gear=normal','--hunt-bench','--boss-hit','--cut-seeds=0',...extra]);
    for (const row of rows) {
      if (site.includes('nest') && row.cls==='knight' && !(row.pressure>=58 && row.pressure<=75)) failures.push(row.name+' 압박 '+row.pressure);
      if (site.includes('boss') && n===2) core.push(row);
      if (site.includes('boss') && !(row.maxPressure4s>=115 && row.maxPressure4s<=140)) failures.push(row.cls+' 피크 '+row.maxPressure4s);
      games+=row.seeds;peak=Math.max(peak,row.singleHitPct);
      print(JSON.stringify({...row,race:extra.includes('--scale-hero')?'scalefolk':'human'}));
      const won=(row.kills==null || row.kills===n) && (row.clears==null || row.clears===n);
      if (!won || row.deaths || row.peakEnemyFramePct>12.01 || !(row.singleHitPct<=12.000001)) failures.push(row.id);
    }
  }
  sample('^swamp/nest',2,'recommended','knight,berserker,archer,mage',0);
  sample('^swamp/willowIsle$',4,'27','knight',2);
  const walks=measure('v062-walk',['expedition','sunken','1','6','0','26','knight','--finite','--passive','--gear=normal','--red=420']);
  games+=walks.length;for (const row of walks) print(JSON.stringify(row)); if (!(walks.length===6 && walks.every(r=>r.clear && r.reached===2))) failures.push('도보 원정');
  sample('^swamp/boss$',2,'28','knight,berserker,lancer,archer,mage',0);
  for (const race of ['human','scalefolk']) sample('^swamp/boss$',3,'28','knight,thrower',0,race==='scalefolk'?['--scale-hero']:[]);
  const avg=core.reduce((n,r)=>n+r.killTime,0)/core.length;
  if (!(avg>=66 && avg<=82)) failures.push('처치 시간 '+avg);
  check(games===64,'표본 수');check(!failures.length,'미달 '+failures.join(', '));print('들판 32 · 동행 4 · 원정 6 · 우두머리 22 · 합계 '+games+'판 · 들판/보스 단발 최대 '+peak.toFixed(4)+'%');
}
