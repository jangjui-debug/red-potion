globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// jsc tools/v187-cauldron.js -- . [bot]
const root=arguments[0] || '.';
const sourceRead=readFile;
globalThis.readFile=(path,...rest)=>{
  const source=sourceRead(path,...rest);
  return path.endsWith('/js/game.js')?source.replace('  window.GAME = {','  window.hitForBrewTest=hurtMon;  window.GAME = {'):source;
};
load(root+'/tools/party-engine.js');
globalThis.readFile=sourceRead;
const dt=.05;
function setup() {
  localStorage.data.clear();Math.random=rng(187);G.newGame('knight',null,{seed:187});
  const w=G.S.world,p=w.localActor;
  w.bld.bench=1;p.inv.red=0;p.gold=1000;
  return {p,w};
}
function tests() {
  let {p,w}=setup();
  const stock=w.depot,C=D.CAULDRON,cap=D.DEPOT.cap;
  Object.assign(p.inv,{jelly:5,fang:1});
  check(G.dispatch({type:'tidy'}) && close(p.cauldron.fuel,2.6) && p.inv.jelly===4 && !p.inv.fang,'무게 환산과 첫 강화');
  const b=p.cauldron;G.brewKills(p,w,3);check(b.progress===3 && !stock.red,'3처치');
  G.brewKills(p,w,1);check(close(b.fuel,1.6) && stock.red===1 && !b.progress,'4처치');
  for (let i=0;i<C.yields.length;i++) {
    w.well.lv=i+1;stock.red=0;b.fuel=4;b.progress=b.yieldRem=0;
    G.brewKills(p,w,16);check(stock.red===4*C.yields[i] && !b.yieldRem,'우물 '+(i+1));
  }
  w.well.lv=1;stock.red=C.concentrateRed-1;b.fuel=5;
  G.brewKills(p,w,4);check(stock.red===C.concentrateRed,'50% 직전 빨강');
  G.brewKills(p,w,8);check(!stock.orange && b.orangeRem===2,'경계 도달 뒤 농축 2/3');
  G.brewKills(p,w,4);check(stock.orange===1 && !b.orangeRem,'농축 지급');
  stock.red=cap;stock.orange=0;const remaining=b.fuel;
  G.brewKills(p,w,100);check(b.fuel===remaining && !b.progress && G.brewStatus(p,w).includes('쉬는 중'),'만석 정지');
  stock.red=8;b.fuel=118;p.inv.red=30;p.gold=100;p.inv.jelly=12;p.inv.fang=3;
  const oldGold=p.gold,price=G.potPrice('red',12);
  check(G.dispatch({type:'tidy'}) && b.fuel===120 && p.inv.jelly===4 && !p.inv.fang &&
    stock.red===0 && p.inv.red===50 && p.gold===oldGold+6*D.LOOT.jelly.price+3*D.LOOT.fang.price-price,'보호·투입·초과 매각·선수령·구매');
  w.bld.bench=2;G.brewKills(p,w,7);check(b.fuel===118 && b.progress===0,'3.5처치 누적');
  p.prologue={rescued:Array(12).fill(0)};check(G.brewStatus(p,w).includes('2.45마리'),'주민 할인 상한');
  delete p.prologue;w.well.lv=2;G.brewKills(p,w,5);
  const saved=JSON.stringify(b);G.saveGame();check(G.loadGame() && JSON.stringify(G.S.p.cauldron)===saved,'소수 포함 저장 왕복');
  const old=G.readSave();delete old.cauldron;localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
  check(G.loadGame() && !G.S.p.cauldron && G.brewStatus(G.S.p,G.S.world).includes('원료 0/'),'옛 저장 호환');
  ({p,w}=setup());w.bld.bench=0;w.bld.shop=1;
  Object.assign(p.up,{conc:3,combo:3,bag:3});Object.assign(p.inv,{red:12,jelly:30,fang:10});p.gold=0;w.depot.red=20;
  G.dispatch({type:'tidy'});check(!p.cauldron && p.inv.red===50 && p.gold===100-G.potPrice('red',38) && w.depot.red===20,'꺼진 정리 정확한 수치');
  w.bld.bench=1;G.devBrew(p,w,'brewFuel');const guest={...p,id:'guest',cauldron:{...p.cauldron}};
  G.S.players.set(guest.id,guest);G.brewKills(guest,w,4);
  check(guest.potionStock.red===1 && w.depot.red===20 && p.cauldron.fuel===60,'개인 장부');
  const monster=G.S.mons.find(m=>!m.dead);
  Object.assign(p,{x:monster.x,y:monster.y});
  hitForBrewTest(monster,monster.hp+100,{ref:p});
  check(p.cauldron.progress===1,'일반 들판 실제 처치');
  const other=G.S.mons.find(m=>!m.dead);
  hitForBrewTest(other,other.hp+100,{facility:true});
  check(p.cauldron.progress===1,'시설 처치 제외');
  [p.x,p.y]=D.FIELD1.spawn;
  const items=p.inv.jelly+p.inv.fang;G.dispatch({type:'caveEnter'});
  const c=w.horde.cave,s=HordeCave.section(c);p.x=s.x+3.2;p.y=HordeCave.mid;G.update(dt);
  for(const m of w.monsters.slice()) if(!m.dead) HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
  check(p.inv.jelly+p.inv.fang===items && p.cauldron.fuel<60,'물량 굴 일반 전리품 유입 0 · 익힘 진행');
  ({p,w}=setup());G.devBrew(p,w,'brewFuel');p.cauldron.fuel=1;
  w.well.lv=5;w.depot.orange=(cap-1)/2;
  G.brewKills(p,w,4);check(w.depot.red===1 && !p.cauldron.fuel && p.cauldron.yieldRem===1,'마지막 한 칸·수율 보존');
  w.depot.orange--;G.brewKills(p,w,1);
  check(w.depot.red===2 && !p.cauldron.yieldRem,'자리 생기면 남은 완성품 지급');
  const checkClass=cls=>{
    G.newGame(cls);const world=G.S.world,actor=world.localActor;
    world.bld.bench=1;G.devBrew(actor,world,'brewFuel');G.brewKills(actor,world,4);
    check(actor.cauldron.fuel===59 && world.depot.red===1,'직업 공통 '+cls);
  };
  Object.keys(D.CLASSES).forEach(checkClass);
  print('PASS v187-cauldron · 물량 굴 원료 유입 0');
}
function bot() {
  const w=enter(2),p=w.localActor,h=w.fieldHorde;
  DEV_PANEL.peace(2000);p.lv=5;
  const st=G.dev.statsFor(p.cls,5),speed=G.speedTier(p.cls,5);
  Object.assign(p,{hp:st.hp,maxhp:st.hp,mp:st.mp,maxmp:st.mp,aspd:speed.aspd,speedTier:speed.tier});
  G.dev.refreshStats(p);w.bld.bench=1;
  p.gear.weapon=KnightGear.item(p,'greatsword');p.inv.red=200;
  localStorage.setItem('redpotion.tidyRed','200');
  G.dispatch({type:'fieldSkill',key:'autoSkills'});
  for(let round=1;round<=3;round++){
    const start=p.cauldron?.fuel || 0,kills=p.kills;let earned=0,held=false;
    for(let i=0;i<12000;i++){
      if(p.dead) G.respawn();
      if(!p.target || p.target.dead){
        let nearest=null,distance=Infinity;
        for(const m of h.members) if(!m.dead){
          const d=Math.hypot(p.x-m.x,p.y-m.y);
          if(d<distance){distance=d;nearest=m;}
        }
        if(nearest && !G.dispatch({type:'attack',mobId:nearest.id}) && !p.moveTo)
          G.dispatch({type:'move',x:nearest.homeX,y:nearest.homeY});
      }
      const press=p.hp<p.maxhp*.75 && p.inv.red>0;
      if(press!==held){G.holdPotion(press?'red':null);held=press;}
      const gold=p.gold;G.update(dt);earned+=Math.max(0,p.gold-gold);
    }
    G.holdPotion(null);
    if(p.dead) G.respawn();
    for(let i=0;i<2400 && !G.inTown(p.x,p.y);i++){
      if(p.dead) G.respawn();
      else if(!p.recallT) G.dispatch({type:'recall'});
      G.update(dt);
    }
    check(G.inTown(p.x,p.y),'귀환');
    const before=p.cauldron?.fuel || 0,gold=p.gold,jelly=p.inv.jelly,fang=p.inv.fang;
    check(G.dispatch({type:'tidy'}),'정리');
    const input=p.cauldron.fuel-before,burn=start-before;
    const sold=parseInt(p.tidyResult.match(/매각 (\d+)/)[1]);
    print(JSON.stringify({round,kills:p.kills-kills,jelly,fang,input,burn,ratio:input?burn/input:null,red:w.depot.red,orange:w.depot.orange,spent:gold+sold-p.gold,earned,buttons:1}));
  }
}
tests();
if(arguments[1]==='bot'){
  load(root+'/js/dev.js');load(root+'/tools/basin-fixture.js');bot();
}
