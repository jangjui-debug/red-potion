// jsc tools/v198-balance.js -- .
globalThis.twoRegression=true;
load((arguments[0]||'.')+'/tools/v197-bot.js');
DATA.TWO_BUTTON.jobs.crossbow.boost=1; // v2.25f 석궁 임시 화력 배수는 끄고 옛 기준 숫자로 본다
const H=HordeTrial,T=DATA.TWO_BUTTON;
let assertions=0;
function check(v,label){if(!v)throw Error(label);assertions++;}
function near(actual,expected,label){check(Math.abs(actual-expected)<1e-6,label+' ('+actual+' / '+expected+')');}
for(const cls of ['knight','crossbow','wizard']){
  const off=sample(cls,'off',false);
  // v2.00 changed the field roster. Exercise ordinary combat without tuning its yield.
  check(off.kills>0 && Number.isFinite(off.red+off.blue+off.downs),'넓은 들판 전투 '+cls);
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
  G.newGame(cls,null,{seed:198,modernBow:cls==='crossbow',modernWizard:cls==='wizard'});
  let w=G.S.world,p=w.localActor;
  G.dispatch({type:'fieldStageNext'});G.dispatch({type:'fieldCamp'});
  G.dispatch({type:'twoOption',key:'enabled'});
  G.dispatch({type:'twoPress',phase:'tap',color:'red'});
  const savedCharge=p.twoFight.red;
  G.saveGame();check(G.loadGame(),'실제 저장 읽기 '+cls);
  w=G.S.world;p=w.localActor;
  check(savedCharge===1 && p.twoFight.red===savedCharge && H.twoEnabled(p),'실제 저장 충전 '+cls);
  G.dispatch({type:'twoOption',key:'enabled'});
  G.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,seed:198});
  const h=w.horde;
  const spawnHp=()=>CaveRooms.spawn(w,p,1,['melee']).max;
  const old=spawnHp();check(!H.twoEnabled(p),'기본 꺼짐');
  p.twoOptions={enabled:true,auto:false};
  near(spawnHp(),Math.round(old*1.60),'굴 켬');
  p.twoOptions.enabled=false;near(spawnHp(),old,'굴 끔');p.twoOptions.enabled=true;
  h.open=h.shotTile=()=>true;
  const api={range:()=>7,damage:(a,m,n)=>n*100,speed:()=>2,poise(){}};
  const press=(color,phase='tap')=>H.twoPress(p,w,{color,phase},api);
  function tick(dt){G.S.t+=dt;H.twoTick(p,w,api);}
  function reset(kind,count=1,range=1){
    delete p.twoFight;p.twoOptions.auto=false;p.hp=p.maxhp=1000;p.mp=p.maxmp=100;
    p.inv.red=p.inv.blue=100;p.inv.orange=0;p.moving=false;p.lockT=0;p.x=p.y=16;
    p.gear.weapon=KnightGear.item(p,kind);
    h.grid.clear();h.byId.clear();h.active=h.elites=0;w.monsters.length=0;
    H.spawn(p,w,count);
    for(const m of w.monsters){
      Object.assign(m,{x:p.x+range,y:p.y,hp:10000,max:10000});H.index(h,m);
    }
    tick(.01);return p.twoFight;
  }
  const lost=()=>10000-w.monsters[0].hp;
  const main=KnightGear.weaponKinds(p)[0];
  if(cls==='wizard'){
    for(const kind of KnightGear.weaponKinds(p)){
      const cost=T.jobs.wizard.mana[kind];
      for(const [mp,bottles,spent,charge,dry] of [[100,5,0,1,false],[100-17+cost,5,0,1,false],
        [100-18+cost,5,1,1,false],[cost,0,0,1,false],[0,0,0,0,true],[0,1,1,1,false]]){
        const s=reset(kind);p.mp=mp;p.inv.blue=bottles;press('blue');
        near(lost(),55*T.jobs.wizard.damage[kind]*(dry?.55:1),'마나 위력 '+kind);
        near(p.inv.blue,bottles-spent,'마나 문턱');near(s.blue,charge,'마나 충전');
        near(p.mp,Math.max(0,Math.min(100,mp-cost+spent*24)),'주문 후 마나');
      }
    }
    for(const [count,r,color] of [[3,4.2,'blue'],[3,4.21,'red'],[2,4.1,'red']]){
      const s=reset(main,count,r);p.twoOptions.auto=true;tick(.5);
      check(s.autoLast===color,'법사 자동 무리 '+count+'/'+r);
    }
  }
  if(cls==='knight'){
    const s=reset(main);press('blue');near(p.mp,96,'기력 4');near(p.inv.blue,100,'기력 병 보존');
    tick(.25);press('blue');near(p.mp,100,'기력 회복');near(p.inv.blue,99,'기력 8 음용');near(s.blue,2,'기사 충전');
  }
  if(cls==='crossbow'){
    for(const powder of [86,85]){
      const s=reset(main);s.powder=powder;press('blue');
      near(p.inv.blue,powder===86?100:99,'화약 문턱');near(s.powder,powder===86?86:100,'화약 회복');near(s.blue,1,'화약 충전');
    }
    for(const kind of KnightGear.weaponKinds(p)){
      reset(kind);press('red');const damage=lost();
      reset(kind);p.moving=true;press('red');near(lost(),damage,'이동 사격 '+kind);
      for(const [i,rays] of [5,7,9].entries()){
        const s=reset(kind);s.blue=i*10;press('blue');
        near(lost(),55*T.jobs.crossbow.damage[kind]*[1,1.28,1.60][i]*(1+(rays-1)*.35),'부채 중복 '+kind+i);
      }
    }
  }
  for(const color of ['red','blue']){
    let baseline;
    for(let i=0;i<3;i++){
      const s=reset(main);s[color]=i*10;press(color);
      if(!i)baseline=lost();
      const ratio=color==='red' && cls!=='wizard'?[1,1.44,1.76][i]:[1,1.28,1.60][i];
      const fan=cls==='crossbow' && color==='blue'?(1+(T.basic.fan[i]-1)*.35)/(1+4*.35):1;
      near(lost()/baseline,ratio*fan,'평타 단계 '+cls+color+i);
    }
  }
  for(const [hp,colors] of [[750,'blue,blue,blue'],[749,'red,red,blue'],[450,'red,red,blue'],[449,'red,red,red']]){
    const s=reset(main,5);p.twoOptions.auto=true;
    const result=[];
    for(let n=0;n<3;n++){p.hp=hp;tick(.6);result.push(s.autoLast);}
    check(result.join()===colors,'포위 체력 '+hp+' '+result);
  }
  for(const [i,duration] of [5,8,11].entries()){
    const s=reset(main);s.red=(i+1)*10;press('red','orb');
    near(s.buffUntil-w.t,duration,'버프 지속');near(s.redHeatUntil-w.t,4,'잔열 4초');
    const row=JSON.parse(JSON.stringify(H.saveTwo(p,w)));delete p.twoFight;H.loadTwo(p,w,row);
    near(p.twoFight.redHeatUntil-w.t,4,'저장 잔열');near(p.twoFight.buffUntil-w.t,duration,'저장 버프');
  }
  const s=reset(main);s.red=s.blue=10;
  for(const color of ['red','blue','red','blue']){press(color);if(color!=='blue' || !s.fever)tick(.28);}
  near(s.ready-w.t,12,'피버 대기');near(s.fever-w.t,5,'피버 지속');
  const normal=reset(main);normal.blue=12;press('blue');const base=lost();
  const hot=reset(main);hot.blue=12;hot.fever=w.t+5;press('blue');
  near(lost()/base,1.25,'피버 피해');near(hot.next-w.t,T.gap/1.15,'피버 속도');
}
print('PASS v1.98 '+assertions+' assertions');
