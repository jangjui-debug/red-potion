// jsc tools/v192-crossbow.js -- .
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
DATA.TWO_BUTTON.jobs.crossbow.boost=1; // v2.25f 석궁 임시 화력 배수는 끄고 옛 기준 숫자로 본다
const B=D.CROSSBOW,H=HordeTrial;
localStorage.setItem('redpotion.fieldHorde','1');
G.newGame('crossbow',null,{seed:192});
const p=G.S.p,w=G.S.world;
check(G.dispatch({type:'fieldStageNext'}) && w.fieldHorde.loop,'넓은 들판');
const base=G.dev.statsFor('knight',5),bow=G.dev.statsFor('crossbow',5);
check(close(bow.hp,base.hp*.8) && close(bow.atk,.95*base.atk) && close(p.c.spd,D.CLASSES.knight.spd*1.05),'동레벨 능력치');
check(G.dispatch({type:'fieldCamp'}),'군락 이동');
for(let i=0;i<100;i++) G.update(.05);
check(w.fieldHorde.totals.swings>0,'손을 놓으면 사격');
const start=w.fieldHorde.totals.swings;
G.dispatch({type:'move',directions:{d:true}});
for(let i=0;i<12;i++) G.update(.05);
check(w.fieldHorde.totals.swings===start,'패드 이동 중 정지');
G.dispatch({type:'move',directions:{d:false}});
const pool=new Set();
for(let i=0;i<500;i++) pool.add(KnightGear.generate(p,w,'rough').kind);
check([...pool].sort().join()===KnightGear.kindsFor(p).sort().join(),'석궁 드랍 500회');
p.gearAsh=15;p.gold=100;
check(KnightGear.action(p,{op:'cast',key:'spear'},w)!=='ok' && KnightGear.action(p,{op:'cast',key:'handbow'},w)==='ok','지정 주조');
for(const dungeon of ['cave','mine','crypt']){
  check(G.dispatch({type:'caveEnter',forceShape:'strip',shuffle:true,dungeon,seed:192}),'입장 '+dungeon);
  check(w.horde.cave.plan.length===3 && p.caveInput && w.horde.cave.dungeon===dungeon,'3층·입력 '+dungeon);
}
const h=w.horde;
h.open=h.shotTile=()=>true;
p.x=p.y=16.5;p.heat=0;p.lockT=0;p.hp=p.maxhp;
const api={damage:(actor,m,mult)=>100*mult,speed:actor=>actor.aspd,poise(){}};
function layout(ds){
  h.grid.clear();h.byId.clear();w.monsters.length=0;h.bolts=[];
  H.spawn(p,w,ds.length);
  for(const [i,m] of w.monsters.entries()){
    Object.assign(m,{x:p.x+ds[i],y:p.y,hp:1e8,elite:false,hordeOpen:h.open});
    H.index(h,m);
  }
  return w.monsters;
}
function fire(){p.atkCd=0;H.tickBow(p,w,h,.05,api,false);}
function cycle(){check(G.dispatch({type:'fieldSkill',key:'weapon'}),'무기 교체');}
let foes=layout([1.5,4]);
fire();
check(h.bolts.length===5 && close(1e8-foes[0].hp,190) && foes[1].hp===1e8 && p.heat===8,'산탄·근접 우선·열');
cycle();check(p.gear.weapon.kind==='heavybow' && !p.gear.shield && p.heat===8,'중석궁');
foes=layout([1,1.5,2,2.5,3,3.5,4,4.5,5]);fire();
check(foes.slice(0,8).every(m=>close(1e8-m.hp,145)) && foes[8].hp===1e8,'무감쇠 8명');
h.shotTile=x=>x<=Math.floor(p.x);const swings=h.totals.swings;fire();
check(h.totals.swings===swings,'벽 뒤 사격 금지');h.shotTile=()=>true;
cycle();check(p.gear.weapon.kind==='handbow' && p.gear.shield,'방패 재착용');
foes=layout([1.5]);fire();check(close(foes[0].x,p.x+1.75),'영거리 밀침');
p.heat=100;p.hotShots=0;foes=layout([2.1]);
for(let i=0;i<5;i++) fire();
check(close(1e8-foes[0].hp,405) && close(p.atkCd,.35/1.35) && close(H.shieldDamage(p,w,100),68),'과열 다섯째·방패');
H.tickBow(p,w,h,1.4,api,true);check(p.heat===100,'이동 유예');
H.tickBow(p,w,h,1.1,api,true);check(close(p.heat,75),'유예 뒤 냉각');
H.shieldDamage(p,w,10);check(close(p.heat,81),'피격 열');
foes=layout([1]);p.mp=p.heat=0;p.caveInput.ready=[0,0,0];
check(H.cast(p,w,0,api) && close(1e8-foes[0].hp,150) && close(foes[0].x,p.x+2.5) && close(foes[0].slowMul,.6) && close(p.caveInput.ready[0]-w.t,5),'철갑 산탄망');
check(H.cast(p,w,1,api) && p.heat===40 && close(p.caveInput.ready[1]-w.t,8),'말뚝통 설치');
G.S.t+=.5;H.tickBow(p,w,h,.05,api,true);check(close(1e8-foes[0].hp,410),'시간 기폭');
p.caveInput.ready[1]=0;check(H.cast(p,w,1,api),'다시 설치');fire();check(!h.barrels[p.id],'접촉 기폭');
const stock=JSON.stringify([p.inv,p.gold,p.arrows]);
for(let i=0;i<1000;i++){G.S.t+=.5;fire();}
check(stock===JSON.stringify([p.inv,p.gold,p.arrows]),'천 발 무한 급탄');
p.gear.weapon.options=[];
p.gear.armor.options=[{key:'multi',value:1},{key:'range',value:12}];
p.heat=0;foes=layout([2.4,3.2]);
fire();check(foes.every(m=>1e8-m.hp===65),'공용 장비 관통');
foes=layout([4]);p.caveInput.ready[0]=0;
check(H.cast(p,w,0,api) && close(1e8-foes[0].hp,150),'범위 옵션 정면 4칸');
p.gear.armor.options=[];p.caveInput.ready[0]=0;
foes=layout([4]);check(!H.cast(p,w,0,api),'기본 그물 사거리');
G.newGame('crossbow',null,{modernBow:true,seed:192});
let actor=G.S.p;
[actor.x,actor.y]=D.FIELD1.spawn;actor.lv=5;
check(G.strOf(actor)===16 && G.carryMax(actor)===G.carryMax({...actor,race:'dwarf'})+D.RACES.human.strength.weight,'설계 2-2 석궁 힘·인간 종족 보정 한도');
KnightGear.cycle(actor);KnightGear.cycle(actor);
const saved=JSON.stringify([actor.gear,actor.gearBag]);
G.saveGame();check(G.loadGame(),'이어하기');
actor=G.S.p;check(JSON.stringify([actor.gear,actor.gearBag])===saved && actor.fieldWeapon===2,'석궁·방패 저장');
for(const kind of KnightGear.weaponKinds(actor)){
  const it=actor.gearBag.find(i=>i.kind===kind) || actor.gear.weapon;
  const ash=actor.gearAsh;actor.mats.weapon=1;G.S.world.seed=1600;
  const result=G.dispatch({type:'knightGear',op:'enhance',slot:'weapon',id:it.id});
  check(result==='boom','강화 실패 '+kind+' '+result);
  check(!actor.gearBag.includes(it) && actor.gear.weapon!==it && actor.gearAsh>ash,'강화 파괴·잿가루 '+kind);
}
G.newGame('knight',null,{seed:192});
for(let i=0;i<500;i++) check(!B.weapons[KnightGear.generate(G.S.p,G.S.world,'rough').kind],'기사 드랍 격리');
print('PASS v1.92 석궁 · 들판과 세 던전 · 방패 · 열 · 기술 · 드랍');

if(arguments[1]==='perf'){
  const means=[],peaks=[];
  for(let run=0;run<5;run++){
    G.newGame('crossbow',null,{modernBow:true,seed:192});G.dispatch({type:'hordeEnter'});
    const world=G.S.world,actor=world.localActor;
    H.spawn(actor,world,300);
    for(const m of world.monsters){m.hp=m.max=1e8;}
    let sum=0,peak=0;
    for(let i=0;i<1400;i++){
      actor.hp=actor.maxhp;
      const start=preciseTime();G.update(.05);
      if(i>=200){const ms=(preciseTime()-start)*1000;sum+=ms;peak=Math.max(peak,ms);}
    }
    check(world.horde.active===300 && world.horde.totals.swings>0,'300마리 사격 부하');
    means.push(sum/1200);peaks.push(peak);
    G.dispatch({type:'hordeExit'});
  }
  const median=values=>values.sort((a,b)=>a-b)[2].toFixed(4);
  print('석궁수 300마리 · 평균/최대 ms 중앙값',median(means),median(peaks));
}
