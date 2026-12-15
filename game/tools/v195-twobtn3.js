// jsc tools/v195-twobtn3.js -- .
globalThis.twoRegression=true;
// Instrument the renderer only inside this test process.
const originalLoad=load;
globalThis.load=path=>{
  if(!path.endsWith('/js/game.js'))return originalLoad(path);
  const code=readFile(path).replace('  window.GAME = {','  window.overlayQA={wizardOverlay,drawHordeRings,rangedWeaponUnit};\n  window.GAME = {');
  (0,eval)(code);
};
load((arguments[0]||'.')+'/tools/v195-bot.js');
DATA.TWO_BUTTON.jobs.crossbow.boost=1; // v2.25f 석궁 임시 화력 배수는 끄고 옛 기준 숫자로 본다
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다
globalThis.load=originalLoad;
const H=HordeTrial,T=DATA.TWO_BUTTON;
let assertions=0;
function check(value,label){if(!value)throw Error(label);assertions++;}
// v2.34r 밸런스 1차: 석궁 화약 배율 1.1→1.15·무기 계수 .92→1.00, 법사 파동 .8→1.02·빨강 타격 .8→1.0 — 옛 기준값에 비율을 곱한다
const TJ=DATA.TWO_BUTTON.jobs,kp=TJ.crossbow.powderBonus/1.1,kd=TJ.crossbow.damage.heavybow/.92,kw=TJ.wizard.damage.waveStaff/.8,kr=TJ.wizard.redHit/.8;
function equal(a,b,label){check(Math.abs(a-b)<1e-6,label+' ('+a+' / '+b+')');}
const command=(type,options={})=>G.dispatch({type,...options});
for(const [cls,kills,red,blue] of [['knight',507,132,0],['crossbow',817,135,0],['wizard',1112,55,191]]){
  const row=sample(cls,'off',false);
  check(row.kills>0 && Number.isFinite(row.red+row.blue+row.downs),cls+' 기본 조작 씨앗 194');
}
for(const cls of ['crossbow','wizard']){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
  G.newGame(cls,null,{seed:194,modernBow:cls==='crossbow',modernWizard:cls==='wizard'});
  let w=G.S.world,p=w.localActor;
  const bow=cls==='crossbow',job=T.jobs[cls],main=bow?'red':'blue';
  command('fieldStageNext');command('fieldCamp');
  check(!H.twoActive(p,w) && !command('twoPress',{color:main,phase:'tap'}),'기본 꺼짐 '+cls);
  command('twoOption',{key:'enabled'});command('twoOption',{key:'fixed'});
  G.saveGame();check(G.loadGame(),'불러오기');w=G.S.world;p=w.localActor;
  check(p.twoOptions.enabled && p.twoOptions.fixed && !p.twoOptions.auto,'옵션 복원');
  [p.x,p.y]=DATA.FIELD1.spawn;w.bld.bench=1;p.lv=5;p.gold=10000;
  localStorage.setItem('redpotion.tidyRed','100');p.inv.red=p.inv.blue=p.inv.orange=0;
  command('tidy');equal(p.inv.blue,100*job.blueShare,'정리 파랑');equal(p.inv.red,100-p.inv.blue,'정리 빨강');
  equal(p.cauldron.cartReserve.blue,240*job.blueShare,'수레 파랑');
  equal(p.cauldron.cartReserve.red,240*(1-job.blueShare),'수레 빨강');
  equal(G.potPrice('blue',1,p,w),4,'파랑 값');
  const weight=G.weight(p);p.inv.blue++;equal(G.weight(p)-weight,.1,'파랑 무게');
  p.cauldron.fuel=1;p.cauldron.blueStock=p.cauldron.blueProgress=0;
  p.cauldron.brewColor='blue';G.brewKills(p,w,4);equal(p.cauldron.blueStock,1,'가마솥 파랑');
  check(command('fieldSkill',{key:'weapon'}),'마을 교체');
  command('caveEnter',{dungeon:'cave',shuffle:true,seed:194});
  const h=w.horde,c=h.cave;c.phase='rest';check(command('fieldSkill',{key:'weapon'}),'쉼터 교체');
  c.phase='fight';check(!command('fieldSkill',{key:'weapon'}),'전투 교체 차단');
  p.x=p.y=16.5;h.open=h.shotTile=()=>true;
  const api={damage:(a,m,n)=>100*n,range:a=>G.playerRange(a),speed:a=>a.aspd,poise(){}};
  function layout(offsets=[1]){
    h.grid.clear();h.byId.clear();w.monsters.length=0;h.active=h.elites=0;
    H.spawn(p,w,offsets.length);
    for(const [i,m] of w.monsters.entries()){
      Object.assign(m,{hp:10000,max:10000,x:p.x+offsets[i],y:p.y,hordeOpen:h.open});
      H.index(h,m);
    }
    return w.monsters[0];
  }
  function tick(dt){G.S.t+=dt;H.twoTick(p,w,api);}
  function press(color,phase='tap'){return H.twoPress(p,w,{color,phase},api);}
  function hold(color){press(color,'down');tick(T.hold);press(color,'held');press(color,'up');}
  function reset(){
    delete p.twoFight;h.vortices=[];h.storms=[];p.twoOptions.auto=false;p.moving=false;p.lockT=0;
    p.maxhp=p.hp=1000;p.maxmp=p.mp=200;p.inv.red=p.inv.blue=100;
    p.gear.weapon=KnightGear.item(p,bow?'heavybow':'waveStaff');p.gear.shield=null;
    p.heat=p.charge=88;p.inv.green=p.inv.brave=0;
    tick(.01);return p.twoFight;
  }
  let s=reset(),m=layout();
  press(main);equal(s[main],1,'가득 +1 '+main);
  equal(10000-m.hp,bow?121*.92*kp*kd:55*.8*kw,'주력 타격');equal(bow?s.powder:p.mp,bow?97:191,'주력 자원');
  equal(bow?p.heat:p.charge,88,'옛 게이지 미증가');
  s=reset();m=layout();press(bow?'blue':'red');equal(s[bow?'blue':'red'],1,'보조 가득 +1');
  equal(10000-m.hp,bow?55*.92*(1+4*.35)*kd:110*.8*.8*kw*kr,'보조 피해');check(!m.slowUntil,'1단계 둔화 없음');
  if(!bow){tick(.25);const hp=m.hp;press('blue');equal(hp-m.hp,55*.8*1.35*kw,'역류');check(!s.reflux,'역류 소진');}
  for(const color of ['red','blue']){
    s=reset();layout();press(color);tick(.1);press(color);tick(.1);press(color);
    check(s[color+'Rapid']>w.t,'연타 '+color);
    for(let lv=1;lv<=3;lv++){
      s=reset();m=layout();s[color]=lv*T.perLevel;p.hp=500;p.mp=100;
      hold(color);equal(s[color],0,'초과 소모');equal(p.inv[color],100,'길게 병 보존');
      if(color==='red'){equal(p.hp,500+T.heal[lv-1],'바퀴 회복');equal(s.buffLevel,lv,'버프 단계');}
      else check(s.notice===T.skills[cls].blue[lv-1].name,'필살기 이름');
    }
  }
  s=reset();m=layout();p.inv.red=p.inv.blue=0;p.mp=0;press(main);
  equal(10000-m.hp,bow?88*.92*kd:55*.8*.55*kw,'빈 병 주력');equal(s[main],0,'빈 병 초과');
  if(bow){
    s=reset();m=layout();p.moving=true;press('red');
    equal(10000-m.hp,121*.92*kp*kd,'이동 사격 정상 피해');equal(s.red,1,'이동 중 온전한 충전');
    check(p.moving,'걷기 보존');equal(H.shieldDamage(p,w,100),100,'옛 연사열 방어 격리');
    s.red=30;equal(H.shieldDamage(p,w,100),85,'빨강 보유 방어');
  }else{
    s=reset();p.mp=100;equal(H.absorb(p,w,100),55,'보호막');equal(p.mp,46,'보호막 마나');equal(p.charge,88,'과충전 격리');
    s=reset();m=layout();p.gear.weapon=KnightGear.item(p,'vortexBook');
    press('blue');tick(.25);press('blue');tick(.25);press('blue');
    check(!h.vortices.length && m.hp<10000,'소용돌이 순간 타격');
  }
  if(bow){
    s=reset();m=layout();p.gear.weapon=KnightGear.item(p,'scatter');
    h.bolts=[];press('red');equal(s.lastBasic.rounds,3,'좁은 산탄 세 발');
    equal(10000-m.hp,121*.44*3*kp,'근거리 전탄');
    s=reset();layout(Array.from({length:10},(_,i)=>1+i*.4));press('red');
    equal(w.monsters.filter(o=>o.hp<10000).length,3,'중석궁 관통');
    s=reset();m=layout();p.gear.weapon=KnightGear.item(p,'handbow');p.gear.shield=KnightGear.item(p,'shield');
    press('red');equal(H.shieldDamage(p,w,100),80,'손석궁 방패');equal(s.lastBasic.rounds,2,'점사');
  }else{
    s=reset();s.blue=30;m=layout();press('blue');
    check(s.lastBasic.level===3 && m.hp<10000,'세 번째 파동');
    s=reset();p.gear.weapon=KnightGear.item(p,'stormWand');layout([1,3,5,7,9,11]);
    press('blue');equal(w.monsters.filter(o=>o.hp<10000).length,1,'폭풍 반경');
  }
  s=reset();layout();s.red=s.blue=8;
  for(const color of ['red','blue','red','blue']){press(color);tick(.25);}
  check(!s.haste && !s.shard && s.fever>w.t,'피버 단독');
  const n=p.inv[main];press(main);equal(p.inv[main],n,'무료 입력');
  s=reset();layout([.4,.5,.6,.7]);p.hp=500;s.red=10;p.twoOptions.auto=true;
  tick(.25);check(s.red===0 && p.hp===510 && p.inv.red===100,'자동 생존 기술');
  const count=p.twoCount;press('blue','down');tick(.6);press('blue','up');tick(.49);
  equal(p.twoCount,count,'손 우선');layout([.5]);tick(.02);check(p.twoCount>count,'자동 재개');
  s=reset();layout();
  const rects=[],record=context.fillRect;
  context.fillRect=(...args)=>rects.push(args.join(','));
  for(const [slot,kind] of KnightGear.weaponKinds(p).entries()){
    p.fieldWeapon=slot;p.gear.weapon=KnightGear.item(p,kind);
    p.gear.shield=slot===2?KnightGear.item(p,'shield'):null;
    const sheet=overlayQA.rangedWeaponUnit(p);
    check(!!sheet,'전용 시트 '+kind);
    const paint=()=>{rects.length=0;if(bow)overlayQA.drawHordeRings(p,w,h);else overlayQA.wizardOverlay(p,w);};
    paint();const clean=rects.length;
    const unit=DIR8.UNITS[sheet];delete DIR8.UNITS[sheet];
    try{
      paint();if(!bow || slot===2)check(rects.length>clean,'옛 임시 도형 대체 '+kind);
    }finally{DIR8.UNITS[sheet]=unit;}
  }
  context.fillRect=record;
  s=reset();if(bow)p.gear.weapon=KnightGear.item(p,'handbow');layout([(bow?T.basic.weapons[p.gear.weapon.kind].reach:G.playerRange(p))+.25]);p.destination=null;p.twoOptions.auto=true;
  tick(.4);check(p.destination && Math.hypot(p.x-p.destination.x,p.y-p.destination.y)<=T.step+1e-6,'자동 한 걸음');
  s=reset();layout([T.seek+1]);p.destination=null;p.twoOptions.auto=true;
  tick(.4);check(!p.destination,'탐색 거리 밖');
  s=reset();layout([]);p.twoOptions.auto=true;c.objects=[{x:p.x+.5,y:p.y,hp:3,kind:'bar'}];
  tick(.4);equal(c.objects[0].hp,2,'기물만 남은 방');
}
print('PASS v1.95 '+assertions+' assertions');
