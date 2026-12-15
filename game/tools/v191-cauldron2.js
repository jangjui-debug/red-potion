// jsc tools/v191-cauldron2.js -- . [bot]
const root=arguments[0]||'.',dt=.05,source=readFile;
const argumentsMode=arguments[1];
globalThis.readFile=(path,...args)=>{
  let text=source(path,...args);
  if(argumentsMode==='bot' && path.endsWith('/js/game.js')) text=text.replace('      const residual = isOrange',`
      if(p.brewSample){
        const possible=potHeal(kind,p)*(1+(auto?0:herbBonus()))*(world.horde?.cave?.lit && !world.horde.cave.plan?D.HORDE_CAVE.heal:1);
        p.brewSample.total+=possible;p.brewSample.waste+=possible-v;p.brewSample[kind]++;
      }
      const residual = isOrange`);
  if(argumentsMode==='bot' && path.endsWith('/js/game.js')) text=text.replace('    p.gold += sold;', '    p.gold += sold;if(p.brewSample)p.brewSample.sale=sold;');
  return path.endsWith('/js/game.js')?text.replace('  window.GAME = {',
    '  window.brewTest={reserveCart,raidBrew,raidDepot,allocateSpecial,brewLedger,caveSupport,playerImpact,frontClock,packSpecial};  window.GAME = {'):text;
};
load(root+'/tools/party-engine.js');
DATA.DEFENSE.noPotionLoot=false;   // v2.34n 물약 약탈은 기본 꺼짐 — 이 검사는 약탈 계산 자체를 본다
globalThis.readFile=source;
const C=D.CAULDRON,T=brewTest;
function setup(tier=4){
  localStorage.data.clear();G.newGame('knight',null,{seed:191});
  const w=G.S.world,p=w.localActor;
  w.bld.bench=tier;p.cauldron=T.brewLedger();p.gold=0;p.inv.red=p.inv.orange=0;
  return {p,w,b:p.cauldron,d:w.depot};
}
function assertTest(n,fn){fn();print('PASS '+n);}
function count(b,k){return b.specialQueue.filter(x=>x===k).length;}
function drinkAt(hp,red,orange,auto,damage=0){
  const {p,w}=setup();Object.assign(p.inv,{red,orange});p.maxhp=100;p.hp=hp;
  if(damage) G.brewIncoming(p,w,damage);
  G.drink('red',auto,false,p,w);
  return [red-p.inv.red,orange-p.inv.orange].join('/');
}
assertTest(1,()=>{
  const {p}=setup();p.up.conc=3;p.gear.armor={kind:'armor',lv:0,options:[{key:'potion',value:2}]};
  check(G.potHeal('red',p)===12 && G.potHeal('orange',p)===35,'B=6');
  for(const k of ['blue','green','brave','stoneSkin','thorn'])check(G.potHeal(k,p)===0,k);
});
assertTest(2,()=>{for(const auto of [false,true])check(drinkAt(40,2,2,auto)==='0/1','위기');});
assertTest(3,()=>check(drinkAt(80,2,2,true,12)==='0/1','폭딜'));
assertTest(4,()=>{
  check(drinkAt(70,2,2,true)==='1/0','평시');
  check(drinkAt(85,0,2,true)==='0/0' && drinkAt(84,0,2,true)==='0/1' && drinkAt(99,0,2,false)==='0/1','과회복');
});
assertTest(5,()=>{
  for(const [key,mult] of Object.entries({...C.regionMult,unknown:1})){
    const {p,b}=setup(1);b.region=key;p.inv.jelly=14;G.dispatch({type:'tidy'});
    check(close(b.fuel,10*mult),key);
  }
});
assertTest(6,()=>{
  for(const tier of [1,4]){
    const {p,b,d}=setup(tier);d.red=tier===1?100:99;d.orange=60;p.inv.jelly=104;G.dispatch({type:'tidy'});
    check(!b.specialQueue.length && b.fuel===100,'보호');
  }
});
assertTest(7,()=>{
  const {p,b,d}=setup();d.red=100;
  let spent=T.allocateSpecial(p,4,200,{stoneSkin:100,thorn:100});
  check(close(spent,45.6) && count(b,'stoneSkin')===4 && count(b,'thorn')===4 && d.red===84,'종류별 4');
  b.specialQueue=[];d.red=100;spent=T.allocateSpecial(p,4,40,{stoneSkin:20,thorn:20});check(close(spent,11.4) && d.red===96,'30%');
});
assertTest(8,()=>{
  const {p,b,d}=setup();d.red=100;d.orange=60;
  const spent=T.allocateSpecial(p,4,1600,{stoneSkin:1600,thorn:0});
  check(close(spent,770) && d.red===100 && count(b,'stoneSkin')===50 && count(b,'thorn')===50,'과포화');
});
assertTest(9,()=>{
  const {p,b,w,d}=setup();p.prologue={rescued:[1,2]};b.specialQueue=['stoneSkin','thorn'];b.specialStorage.stoneSkin=49;
  G.brewKills(p,w,11);check(!b.specialStorage.thorn && b.specialStorage.stoneSkin===49,'처치 경계');
  G.brewKills(p,w,1);check(b.specialStorage.stoneSkin===50,'주민 할인');
  G.brewKills(p,w,15);check(b.specialStorage.thorn===1 && !d.red && !b.specialQueue.length,'별도 칸');
});
assertTest(10,()=>{
  const {p,w}=setup();p.maxhp=p.hp=100;Object.assign(p.inv,{red:2,thorn:2,stoneSkin:2});G.S.mons.length=0;
  for(let i=0;i<10;i++) F.spawnMon('slime',p.x+.2,p.y);
  G.brewIncoming(p,w,5);G.autoSpecial(p,w);check(!p.brewBuff,'토글 꺼짐');
  p.autoPot=true;G.autoSpecial(p,w);check(p.inv.stoneSkin===1 && p.inv.thorn===2,'첫 피격');
  G.S.t+=1.99;p.hp=60;w.monsters[0].elite=true;G.autoSpecial(p,w);check(p.inv.thorn===2,'시차 경계');
  G.S.t+=.02;G.autoSpecial(p,w);G.autoSpecial(p,w);check(p.inv.thorn===1 && G.drink('red',false,false,p,w),'교대·독립 음용');
});
assertTest(11,()=>{
  const {p,w}=setup();p.brewBuff={stoneSkin:w.t+12};p.gear.weapon.options=[{key:'reduce',value:45}];
  check(G.brewIncoming(p,w,100)===50,'50%');T.playerImpact(p,{x:p.x+1,y:p.y},100,w);check(!p.hitSlide,'밀림 면역');
});
assertTest(12,()=>{
  for(const boil of [false,true]){
    const {p,w}=setup();G.S.mons.length=0;const m=F.spawnMon('slime',p.x+.5,p.y);m.hp=m.max=1000;
    p.brewBuff={thorn:w.t+10};if(boil)p.gear.belt={kind:'belt',special:'boil'};
    const cap=(p.c.base.atk+KnightGear.base(p.gear.weapon,D.GEAR.weapon.base))*(boil?1.5:1.2);
    for(let i=0;i<5;i++){G.brewIncoming(p,w,500);G.S.t+=.1;}
    check(close(1000-m.hp,cap),'충격파 1회 '+(1000-m.hp)+'/'+cap);G.brewIncoming(p,w,500);check(close(1000-m.hp,2*cap),'재사용');
  }
});
assertTest(13,()=>{
  const {p,b,d}=setup();G.unlockStage(2,true);p.lv=5;Object.assign(b.specialStorage,{stoneSkin:30,thorn:30});d.red=300;d.orange=100;p.gold=500;
  G.dispatch({type:'tidy'});check(p.inv.stoneSkin===10 && p.inv.thorn===10 && p.inv.orange===5 && p.inv.red===35 && p.gold===500,'가방');
  check(b.cartReserve.orange===80 && !b.cartReserve.red && b.cartReserve.thorn===10 && d.orange===15,'수레');
  const snapshot=JSON.stringify([b.cartReserve,d,p.inv]);G.dispatch({type:'tidy'});check(snapshot===JSON.stringify([b.cartReserve,d,p.inv]),'재실행');
  const fallback=setup();Object.assign(fallback.d,{red:2,orange:14});fallback.p.gold=500;
  G.dispatch({type:'tidy'});check(fallback.p.inv.orange===14 && fallback.p.inv.red===8 && fallback.p.gold===488,'주황 대체 후 6병만 구매');
});
assertTest(14,()=>{
  for(const dungeon of ['cave','mine','crypt']){
    const {p,w,b,d}=setup();p.lv=1;d.orange=100;check(!T.reserveCart(p,w) && !b.cartReserve,'잠김');
    p.lv=5;check(!T.reserveCart(p,w),'들판 미개방');G.unlockStage(2,true);b.specialStorage.thorn=10;G.dispatch({type:'caveEnter',forceShape:'strip',dungeon});
    const cart=w.horde.cave.cargo[p.id];check(!b.cartReserve && cart.orange===80 && cart.thorn===10,'입장 '+dungeon);
    T.caveSupport.refill(p,w);check(p.inv.thorn===10 && p.inv.orange===80 && !cart.orange,'쉼터');
  }
});
assertTest(15,()=>{
  for(const dungeon of ['cave','mine','crypt']){
    const {p,w,d}=setup();const gate=G.wallOf().gates.east;gate.warning=7;d.red=50;
    const front=G.startSiege([['ogre',p.x+10,p.y]],{side:'east'});front.mons[0].withdrawAt=w.t+4;
    G.dispatch({type:'caveEnter',forceShape:'strip',dungeon});for(let i=0;i<50;i++)G.update(dt);
    check(gate.warning===7 && d.red===50 && close(front.mons[0].withdrawAt-w.t,4),'원정 유예 '+dungeon);
  }
});
assertTest(16,()=>{
  const {p,w,b,d}=setup();b.fuel=60;b.specialQueue=['thorn','thorn','thorn','stoneSkin'];
  d.red=D.DEPOT.cap;T.raidBrew(p,w,true);check(b.fuel===30 && d.orange===10 && b.specialStorage.thorn===2 && b.specialStorage.stoneSkin===1,'폭발');
  G.brewKills(p,w,40);check(b.fuel===30 && !b.specialProgress,'초과 정지');
  b.fuel=0;T.raidBrew(p,w,true);check(d.orange===15,'최소 15');d.red=Math.floor(D.DEPOT.cap*1.2)-1;d.orange=0;
  T.raidBrew(p,w,true);check(d.red===Math.floor(D.DEPOT.cap*1.2),'120%');
  d.red=0;const front=G.startSiege([['ogre',p.x+10,p.y]],{side:'east'});
  G.endSiege('win',front);G.endSiege('win',front);check(d.red===15,'실제 공성 종료 한 번');
});
assertTest(17,()=>{
  for(let tower=0;tower<=5;tower++)for(const [red,orange] of [[5,10],[2,30],[51,83],[700,100]]){
    const {p,w,b,d}=setup();Object.assign(d,{red,orange});w.bld.tower=tower;b.fuel=30;b.specialQueue=['thorn'];b.specialStorage.thorn=23;
    const total=red+orange*3,loss=Math.min(120,Math.floor(Math.max(0,total-50)*Math.max(.05,.25-.04*tower)+1e-9));
    T.raidBrew(p,w,false);check(d.red+3*d.orange===total-loss && d.red>=0 && d.orange>=0 && b.fuel===30 && b.specialQueue.length===1 && b.specialStorage.thorn===23,'약탈');
  }
});
assertTest('17 · 공성 중복 차감',()=>{
  const {p,w,d}=setup();d.red=530;
  const front=G.startSiege([['ogre',p.x+10,p.y]],{side:'east'});
  T.raidDepot(front,w);T.raidDepot(front,w);G.endSiege('win',front);
  check(d.red===410,'약탈 이후 같은 전선의 재차감·성공 보상 차단');
});
assertTest(18,()=>{
  const {p}=setup(1);p.cauldron={fuel:18,progress:2,orangeRem:1};G.saveGame();G.loadGame();
  const b=G.S.p.cauldron;check(b.fuel===18 && b.progress===2 && b.publicBonusRate===0 && !b.specialQueue.length && !b.specialStorage.thorn,'구버전');
  G.S.world.bld.bench=0;check(!T.raidBrew(G.S.p,G.S.world,false),'꺼진 공성');
});

function measureCauldron(trial){
  if(trial) C.weightPerPoint=.30;
  load(root+'/js/dev.js');load(root+'/tools/basin-fixture.js');
  function field(level,region){
    const w=enter(2),p=w.localActor,stats=G.dev.statsFor('knight',level),speed=G.speedTier('knight',level);
    Object.assign(p,{lv:level,maxhp:stats.hp,hp:stats.hp,mp:stats.mp,maxmp:stats.mp,aspd:speed.aspd,speedTier:speed.tier,autoPot:true,gold:2000});
    G.dev.refreshStats(p);DEV_PANEL.peace(2500);w.bld.bench=region?4:1;
    p.cauldron=T.brewLedger();p.inv.red=200;p.inv.orange=10;p.brewSample={total:0,waste:0,red:0,orange:0};
    localStorage.setItem('redpotion.tidyRed','200');G.dispatch({type:'fieldSkill',key:'autoSkills'});
    if(region){
      [p.x,p.y]=D.FIELD1.spawn;p.regions.basin.campFound=true;
      Object.assign(p.regions[region],{open:true,arrived:true,campFound:true});
      check(G.takeCoach(region),'역마차 '+region);w.well.lv=4;
    }
    return {w,p,earned:0,spent:0,stops:0,clicks:0};
  }
  function hunt(run,seconds,targets,locked=false){
    const {w,p}=run;
    let deaths=0,full=false;
    const start=w.t,kills=p.kills,hp=p.hp;
    while(w.t-start<seconds-1e-6){
      if(p.dead){deaths++;if(targets)break;G.respawn();}
      const pool=targets||w.fieldHorde?.members||w.monsters;
      let nearest,distance=Infinity;
      for(const m of pool)if(!m.dead && !m.supplyCart && !m.warmPot){
        const d=Math.hypot(p.x-m.x,p.y-m.y);if(d<distance){nearest=m;distance=d;}
      }
      if(targets && !nearest)break;
      if(nearest && (!p.target || p.target.dead)){
        if(!G.dispatch({type:'attack',mobId:nearest.id}) && !p.moveTo)
          G.dispatch({type:'move',x:nearest.homeX??nearest.x,y:nearest.homeY??nearest.y});
      }
      if(locked){p.inv.red=p.inv.orange=0;}
      else if(p.hp<p.maxhp*.75) G.drink('red',false,false,p,w);
      const gold=p.gold;G.update(dt);run.earned+=Math.max(0,p.gold-gold);
      const nowFull=p.cauldron.fuel>=1 && w.depot.red+w.depot.orange*2>=D.DEPOT.cap;
      if(nowFull && !full)run.stops++;full=nowFull;
    }
    return {seconds:w.t-start,kills:p.kills-kills,hpPerSec:(p.hp-hp)/(w.t-start),deaths,cleared:targets?.every(m=>m.dead)};
  }
  function tidy(run,region){
    const {w,p}=run;if(p.dead)G.respawn();
    if(region){[p.x,p.y]=D.WORLD_REGIONS[region].camp;check(G.takeCoach('basin'),'본성 귀환');}
    [p.x,p.y]=D.FIELD1.spawn;
    const gold=p.gold,fuel=p.cauldron.fuel;
    G.dispatch({type:'tidy'});run.clicks++;
    const sale=p.brewSample.sale||0;
    run.spent+=Math.max(0,gold+sale-p.gold);run.earned+=sale;
    return p.cauldron.fuel-fuel;
  }
  const cycle=field(5),{w,p}=cycle;
  for(let round=0;round<2;round++){hunt(cycle,600);tidy(cycle);}
  // Reuse v1.90's waypoint and mixed-door controller with the actor from both field trips.
  load(root+'/tools/horde-expedition-bot.js');
  G.dispatch({type:'caveEnter',forceShape:'strip',dungeon:'cave',seed:18900});
  const caveGold=p.gold;
  const result=driveHordeExpedition({p,w,c:w.horde.cave},18900,0,'cave',6100,300);
  cycle.earned+=Math.max(0,p.gold-caveGold);
  if(!w.horde?.cave)tidy(cycle);
  print('복합',JSON.stringify({gold:cycle.earned,spent:cycle.spent,pct:cycle.spent*100/cycle.earned,clicks:cycle.clicks,stops:cycle.stops,cave:result.elapsed,doorWait:result.doorWait,win:result.win}));
  const sample=p.brewSample;
  const cart=setup();cart.p.lv=5;G.unlockStage(2,true);cart.d.orange=80;const reserve=T.reserveCart(cart.p,cart.w);
  print('혼용',JSON.stringify({...sample,wastePct:100*sample.waste/sample.total,savedWeight:C.cart.maxRedEquiv*D.POTIONS.red.w-reserve.orange*D.POTIONS.orange.w}));
  const region='taiga',late=field(24,region);
  for(let i=0;i<3;i++){
    const r=hunt(late,600);tidy(late,region);
    print('서리숲',i+1,JSON.stringify({...r,gold:late.earned,spent:late.spent,pct:100*late.spent/late.earned}));
    if(i<2)check(G.takeCoach(region),'재출발');
  }
  for(const locked of [false,true]){
    const run=field(5),{p,w}=run,h=w.fieldHorde,camp=h.camps[0];
    p.gear.weapon.options=[{key:'siphon',value:2}];p.gear.belt={kind:'belt',lv:0,options:[{key:'potion',value:2}]};
    p.gear.armor={kind:'armor',lv:7,special:'thick',options:[{key:'reduce',value:2},{key:'potion',value:2},{key:'siphon',value:2}]};
    p.inv.stoneSkin=p.inv.thorn=10;p.x=camp.x;p.y=camp.y;h.refreshGroups(true);
    const targets=camp.groups.flatMap(g=>g.members);
    print('군락',locked?'회복잠금':'혼용',JSON.stringify(hunt(run,100,targets,locked)));
  }
  const recovery=field(5);recovery.w.depot.red=530;recovery.w.depot.orange=0;
  const before=recovery.w.depot.red;T.raidBrew(recovery.p,recovery.w,false);
  const loss=before-recovery.w.depot.red;
  hunt(recovery,600);const input=tidy(recovery);const stock=recovery.w.depot;
  const base=stock.red+3*stock.orange;G.brewKills(recovery.p,recovery.w,Math.ceil(input*4));
  const output=stock.red+3*stock.orange-base;
  print('복구',JSON.stringify({input,loss,output,pct:100*output/loss}));
}
if(argumentsMode==='bot')measureCauldron(arguments[2]==='trial');
