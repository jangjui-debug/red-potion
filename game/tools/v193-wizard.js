// jsc tools/v193-wizard.js -- .
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
const H=HordeTrial,W=D.WIZARD;
localStorage.setItem('redpotion.fieldHorde','1');
G.newGame('wizard',null,{modernWizard:true,seed:193});
const p=G.S.p,w=G.S.world;
check(!H.spellActor({c:D.CLASSES.mage}) && !H.spellActor({cls:'mage',c:D.MAGE.hero}) && !KnightGear.supported({cls:'dual'}),'소환 법사·옛 직업 격리');   // v2.35a 소환 법사는 두 단추 직업(주문 몸체는 아님)
check(G.dispatch({type:'fieldStageNext'}) && w.fieldHorde.loop && G.dispatch({type:'fieldCamp'}),'넓은 들판');
const st=G.dev.statsFor('wizard',5),base=G.dev.statsFor('knight',5);
p.lv=5;
check(st.mp===200 && close(st.hp,base.hp*.70) && close(st.atk,base.atk*.90) && p.c.spd===D.CLASSES.knight.spd && G.strOf(p)===11,'레벨 5 기본 능력치(설계 2-2 법사 힘 11)');
for(const dungeon of ['mine','crypt','cave']){
  check(G.dispatch({type:'caveEnter',dungeon,shuffle:true,seed:193}) && w.horde.cave.plan.length===3,'세 던전 '+dungeon);
}
const h=w.horde;
h.open=h.shotTile=()=>true;p.x=p.y=16.5;p.maxmp=200;p.autoPot=false;
const api={damage:(a,m,n)=>100*n,speed:a=>a.aspd,drink:(a,world,auto)=>G.drink('red',auto,false,a,world),poise(){}};
function layout(offsets){
  h.grid.clear();h.byId.clear();w.monsters.length=0;h.active=h.elites=0;
  H.spawn(p,w,offsets.length);
  for(const [i,m] of w.monsters.entries()){
    Object.assign(m,{x:p.x+offsets[i],y:p.y,hp:10000,max:10000,hordeOpen:h.open});
    H.index(h,m);
  }
  return w.monsters;
}
function fire(dt=0,moving=false){p.atkCd=p.lockT=0;H.tickSpell(p,w,h,dt,api,moving);}
function cycle(){check(G.dispatch({type:'fieldSkill',key:'weapon'}),'무기 교체');}
function advance(t){G.S.t+=t;}
const crowd=Array.from({length:20},(_,i)=>1+i*.1);
let foes=layout([7]);p.mp=100;fire();check(p.mp===100,'빈 사거리');
foes=layout(crowd);fire(0,true);check(p.mp===100,'이동 정지');fire();
// v2.34r 파동 지팡이 mp 7→6, 위력 1.10→1.22
check(p.mp===94 && foes.filter(m=>m.hp<10000).length===12 && close(foes[0].hp,10000-137.5*1.22/1.10) && close(foes[11].hp,10000-110*1.22/1.10),'파동 거리·상한·내곽 '+[p.mp,foes[0].hp,foes[11].hp]);
const WW=D.WIZARD.weapons,WM=D.WIZARD.mana,WC=D.WIZARD.charge,out=WW.waveStaff.range+.5;   // v2.34r 수치는 데이터에서
foes=layout([out]);
p.gear.weapon.options=[{key:'range',value:6}];fire();check(foes[0].hp<10000,'범위 변환');
p.gear.weapon.options=[];foes=layout([out]);fire();check(foes[0].hp===10000,'기본 범위');
p.charge=0;p.mp=2;foes=layout(crowd);fire();
check(p.mp===0 && close(p.atkCd,WW.waveStaff.gap*WM.bareGap) && p.charge===3 && foes.filter(m=>m.hp<10000).length===6 && close(10000-foes[0].hp,100*WW.waveStaff.damage*WW.waveStaff.inner*WM.bareDamage),'맨마력 '+[p.atkCd,10000-foes[0].hp]);
cycle();check(p.gear.weapon.kind==='vortexBook' && !p.gear.shield && p.charge===3,'마법서·충전 보존');
p.mp=100;fire();const oldest=h.vortices[0];fire();fire();
check(h.vortices.length===2 && !h.vortices.includes(oldest),'장판 상한');
foes=layout(crowd);advance(.4);fire(0,true);
check(foes.filter(m=>close(m.hp,10000-2*100*WW.vortexBook.damage)).length===WW.vortexBook.cap && foes[0].slowMul===.75,'이동 중 장판 두 틱 '+foes.map(m=>Math.round(m.hp)));
h.vortices=[];cycle();check(p.gear.weapon.kind==='stormWand' && p.gear.shield,'마법봉+방패');
foes=layout([1,3,5,7,9,15]);fire();// v2.34r 연쇄 상한 5→7: 대상이 5명뿐이면 남은 연쇄가 첫 대상에 한 번 더 튈 수 있다
check(foes.slice(1,5).every(m=>close(m.hp,10000-100*WW.stormWand.damage)) && foes[0].hp<=10000-100*WW.stormWand.damage && foes[5].hp===10000,'무감쇠 5명 '+foes.map(m=>Math.round(m.hp)));
foes=layout([2]);fire();{const d=10000-foes[0].hp,b=100*WW.stormWand.damage;check(d>b && d<=b*2,'고립 잔류(연쇄가 혼자인 적에게 되튐) '+d);}
cycle();p.mp=100;p.charge=0;
check(close(H.absorb(p,w,100),40) && close(p.mp,52) && p.charge===5,'보호막');
p.mp=8;p.charge=0;check(close(H.absorb(p,w,100),90) && p.mp===0,'부분 흡수');
p.charge=100;p.mp=100;p.fullCasts=0;foes=layout(crowd);
const wv=100*WW.waveStaff.damage*WW.waveStaff.inner;
for(let i=0;i<WC.every;i++) fire();
check(close(10000-foes[0].hp,WC.every*wv+95) && close(foes[10].hp,10000-WC.every*wv),'방출·10명 '+[10000-foes[0].hp,10000-foes[10].hp]);
fire(WC.grace,true);check(p.charge===100,'이동 유예');fire(.4,true);check(close(p.charge,100-.4*WC.cool),'이동 감쇠 '+p.charge);
p.mp=0;p.charge=0;foes=layout([1]);p.caveInput.ready=[0,0,0];
check(H.cast(p,w,0,api) && close(foes[0].x,p.x+2.4) && foes[0].slowMul===.55 && p.mp===0,'서리 충격파');
foes=layout([1,1.5,1.9]);check(H.cast(p,w,1,api) && p.charge===35 && close(foes[0].x,p.x+.2),'끌어오기·충전');
advance(D.WIZARD.storm.delay+.01);fire(0,true);check(close(foes[0].hp,10000-270*WM.bareDamage),'지연 낙뢰 '+foes[0].hp);
p.maxhp=p.hp=100;p.mp=0;p.inv.red=p.inv.blue=10;p.inv.orange=0;p.charge=0;
check(G.drink('red',false,false,p,w) && p.inv.blue===9 && p.inv.red===10 && p.mp===24 && p.charge===12,'파랑 단독');
check(!G.drink('red',false,false,p,w),'연타 간격');
advance(.16);p.hp=65;G.drink('red',false,false,p,w);
check(p.inv.red===9 && p.inv.blue===8 && p.hp>65,'동시 음용');
p.mp=0;p.autoPot=true;fire(0,true);fire(0,true);check(p.inv.blue===7,'독립 자동 음용');advance(.61);fire(0,true);check(p.inv.blue===6,'자동 주기');
p.charge=100;p.hp=100;foes=layout(crowd);advance(1.1);G.drink('red',false,false,p,w);
check(foes.filter(m=>m.hp<10000).length===10,'물약 방출');advance(.16);G.drink('red',false,false,p,w);check(foes[0].hp===foes[9].hp && foes[10].hp===10000,'방출 상한');
const pool=new Set();
for(let i=0;i<500;i++) pool.add(KnightGear.generate(p,w,'rough').kind);
check([...pool].sort().join()===KnightGear.kindsFor(p).sort().join(),'드랍 6종');
p.gearAsh=15;p.gold=100;
check(KnightGear.action(p,{op:'cast',key:'spear'},w)!=='ok' && KnightGear.action(p,{op:'cast',key:'stormWand'},w)==='ok','주조 격리');
w.bld.bench=1;G.devBrew(p,w,'brewFuel');p.cauldron.fuel=1;p.cauldron.blueProgress=0;
const stock=p.cauldron.blueStock||0;G.brewKills(p,w,3);check(p.cauldron.blueProgress===3,'숙성 진행');
G.brewKills(p,w,1);check(p.cauldron.blueStock===stock+1 && p.cauldron.fuel===0,'원료 1·처치 4');
// Empty-mana caps and shared modifiers on the actual cave spell path.
p.autoPot=false;p.freeSkills=true;p.charge=0;p.mp=0;
cycle();foes=layout(crowd);fire();
check(h.vortices.at(-1).cap===Math.floor(WW.vortexBook.cap/2),'맨마력 장판 절반 '+h.vortices.at(-1).cap);h.vortices=[];
cycle();foes=layout([1,2,3,4,5]);fire();check(foes.filter(m=>m.hp<10000).length===Math.ceil(WW.stormWand.cap/2),'맨마력 연쇄 절반 '+foes.filter(m=>m.hp<10000).length);
cycle();p.mp=100;p.charge=0;p.boilUntil=0;
p.gear.weapon.options=[{key:'speed',value:10},{key:'multi',value:2}];
foes=layout(crowd);fire();
check(close(p.atkCd,WW.waveStaff.gap/1.1) && close(10000-foes[0].hp,100*WW.waveStaff.damage*WW.waveStaff.inner*1.1) && foes.filter(m=>m.hp<10000).length===12,'다수 타격 환산·속도·절대 상한');
p.gear.weapon.options=[{key:'range',value:8}];foes=layout([4]);
check(H.cast(p,w,0,api) && foes[0].hp<10000,'기술 범위 변환');
p.gear.weapon.options=[];foes=layout([4]);check(!H.cast(p,w,0,api),'기본 서리 범위');
p.charge=0;p.mp=200;p.gear.armor.options=[{key:'reduce',value:2}];
check(close(G.brewIncoming(p,w,52),20) && close(p.mp,176),'장비 감소 후 보호막 분담');
p.gear.armor.options=[];
p.autoPot=true;p.hp=1;p.mp=0;p.inv.red=p.inv.blue=10;p.inv.orange=0;
p.potCd=p.autoCd=p.autoBlueAt=0;
advance(1);H.tick(p,w,.05,api);
check(p.inv.red===9 && p.inv.blue===9,'저체력·저마나 독립 자동 음용');
print('PASS v1.93 법사 · 주문·보호막·물약·과충전·기술·장비·숙성·세 던전');

// Verify equipment conversion, economy and saves through the same entry points as the UI.
G.newGame('wizard',null,{modernWizard:true,seed:193});
let hero=G.S.p;
hero.lv=5;hero.mp=hero.maxmp=200;hero.hp=hero.maxhp=st.hp;
hero.inv.red=hero.inv.blue=hero.inv.orange=0;hero.gold=2000;
hero.gear.armor.options=[{key:'siphon',value:2},{key:'potion',value:2}];
hero.mp=hero.hp=20;
for(let i=0;i<6;i++) KnightGear.healKill(hero,1);
check(hero.mp===23 && hero.hp===23,'처치 회복 상한');
KnightGear.healKill(hero,1.21);check(hero.mp===24,'처치 회복 재개');
hero.inv.blue=1;hero.gear.belt.special='boil';hero.gear.belt.lv=4;
G.dispatch({type:'fieldStageNext'});G.dispatch({type:'fieldCamp'});
G.drink('blue',false,false,hero,G.S.world);
check(hero.mp===56 && hero.boilUntil>G.S.t,'약 회복 옵션·끓는 띠');
hero.gear.armor.options=[];hero.gear.belt.special=null;hero.gear.belt.lv=0;
[hero.x,hero.y]=D.FIELD1.spawn;G.S.world.bld.bench=1;
localStorage.setItem('redpotion.tidyRed','200');G.dispatch({type:'tidy'});
check(hero.inv.red===80 && hero.inv.blue===120 && G.potPrice('blue',10)===40,'상점 배분');
hero.cauldron.blueStock=200;G.S.world.depot.red=100;G.dispatch({type:'tidy'});
check(hero.cauldron.cartReserve?.blue===144 && hero.cauldron.cartReserve?.red===96,'수레 혼합 보급');
G.S.world.bld.shop=1;check(G.potPrice('blue',50)===180,'묶음가');
const weight=G.weight();hero.inv.blue+=10;check(close(G.weight()-weight,1),'파랑 무게');hero.inv.blue-=10;
G.dispatch({type:'brewColor'});check(hero.cauldron.brewColor==='red','숙성 선택');
G.dispatch({type:'brewColor'});check(hero.cauldron.brewColor==='blue','파랑 선택');
KnightGear.cycle(hero);KnightGear.cycle(hero);
const gear=JSON.stringify([hero.gear,hero.gearBag]);
G.saveGame();check(G.loadGame(),'법사 저장');
hero=G.S.p;check(H.spellActor(hero) && hero.mp===56 && JSON.stringify([hero.gear,hero.gearBag])===gear,'방패와 장비 복원');
for(const kind of KnightGear.weaponKinds(hero)){
  const it=KnightGear.representative(hero,kind);hero.mats.weapon=1;G.S.world.seed=1600;
  check(G.dispatch({type:'knightGear',op:'enhance',slot:'weapon',id:it.id})==='boom' && !hero.gearBag.includes(it) && hero.gear.weapon!==it,'강화 파괴 '+kind);
}
const render=readFile(root+'/js/game.js').split('function drawSpellFloor(')[1].split('function drawHordeRings(')[0];
const combat=readFile(root+'/js/horde.js').split('const W=DATA.WIZARD;')[1].split('function basicRule')[0];
for(const [hex] of (render+combat).matchAll(/#[0-9a-f]{6}/ig)){
  const n=parseInt(hex.slice(1),16);
  check(!(n>>16>180 && (n>>8&255)<110 && (n&255)<100),'주문 색 '+hex);
}
print('PASS v1.93 장비 보정·숙성 선택·혼합 보충·저장·강화 파괴·색상');
