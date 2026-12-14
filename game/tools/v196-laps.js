// jsc tools/v196-laps.js -- .
globalThis.twoRegression=true;
load((arguments[0]||'.')+'/tools/v196-bot.js');
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다
const H=HordeTrial,T=DATA.TWO_BUTTON;
let total=0;
function ok(value,label){if(!value)throw Error(label);total++;}
function near(a,b,label){ok(Math.abs(a-b)<1e-5,label+' '+a+' / '+b);}
ok(T.cells===30 && T.perLevel===10 && T.hold===.3,'세 바퀴');
ok(T.colors.join()==='#4DD0E1,#FFD54F,#B388FF','색');
for(const [cls,kills,red,blue] of [['knight',507,132,0],['crossbow',817,135,0],['wizard',1112,55,191]]){
  const off=sample(cls,'off',false);
  ok(off.kills>0 && Number.isFinite(off.red+off.blue+off.downs),'v1.95 기본 모드 '+cls+' '+[off.kills,off.red,off.blue,off.downs]);
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');G.newGame(cls,null,{seed:196,modernBow:cls==='crossbow',modernWizard:cls==='wizard'});
  let w=G.S.world,p=w.localActor;
  ok(!H.twoEnabled(p),'기본 꺼짐');
  G.dispatch({type:'twoOption',key:'enabled'});G.saveGame();
  ok(G.readSave().twoOptions.enabled,'옵션 저장');
  G.dispatch({type:'fieldStageNext'});G.dispatch({type:'fieldCamp'});
  for(let i=0;i<12;i++){
    p.hp=p.maxhp;p.inv.red=20;
    ok(G.dispatch({type:'twoPress',color:'red',phase:'tap'}),'들판 저장 준비');
    for(let n=0;n<6;n++)G.update(.05);
  }
  const savedRed=p.twoFight.red;
  G.saveGame();ok(G.loadGame(),'실제 저장 불러오기');w=G.S.world;p=w.localActor;
  ok(savedRed>=11 && p.twoFight?.red===savedRed && p.twoFight.redLocked,'들판 눈금·자동 잠금 왕복');
  G.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,seed:196});
  const h=w.horde;h.open=h.shotTile=()=>true;
  const api={range:()=>5,speed:()=>2,damage:(a,m,n)=>100*n,poise(){}};
  function tick(dt){G.S.t+=dt;H.twoTick(p,w,api);}
  const press=(color,phase='tap')=>H.twoPress(p,w,{phase,color},api);
  function hold(color){press(color,'down');tick(T.hold);press(color,'held');press(color,'up');}
  function reset(count=1){
    delete p.twoFight;p.twoOptions.auto=false;p.hp=p.maxhp=1000;p.mp=p.maxmp=100;
    p.x=p.y=16;p.hordeSwing=null;p.inv.red=p.inv.blue=100;p.inv.orange=0;
    h.grid.clear();h.byId.clear();w.monsters.length=0;h.active=h.elites=0;H.spawn(p,w,count);
    for(const [i,m] of w.monsters.entries()){
      Object.assign(m,{hp:1e6,max:1e6,x:17+i*.002,y:16,hordeOpen:h.open});H.index(h,m);
    }
    tick(.01);return p.twoFight;
  }
  let s;
  if(cls==='knight'){
    s=reset(1);s.red=20;hold('red');const m=w.monsters[0],hp=m.hp;
    near(H.shieldDamage(p,w,100),70,'무쇠 피해 감소');H.twoCounter(p,w,m,api);
    near(hp-m.hp,70,'반사 피해');H.twoCounter(p,w,m,api);near(hp-m.hp,70,'반사 간격');
    s.red=30;hold('red');near(H.shieldDamage(p,w,100),100,'함성에 무쇠 미포함');
    ok(H.buff(p,w).immunePush && H.buff(p,w).power===1.45,'함성 공격 및 밀침');
    p.hp=500;press('red');near(p.hp,508,'평타 흡혈');
    s=reset(3);p.twoOptions.auto=true;p.hp=490;
    for(const m of w.monsters){m.x=p.x+6;H.index(h,m);}
    p.destination=null;tick(.5);ok(!p.destination,'저체력 기사 전진 금지');
  }else if(cls==='crossbow'){
    s=reset(20);s.red=30;hold('red');const n=p.inv.red;
    press('red');near(p.inv.red,n,'과열 무료 사격');
    ok(h.bolts.at(-1).thick && w.monsters.filter(m=>m.hp<1e6).length===12,'줄기 12명');
    s=reset();s.red=10;hold('red');press('red');near(s.next-w.t,.2,'장전 간격');
    s=reset();s.red=20;hold('red');const m=w.monsters[0],hp=m.hp;press('red');
    ok(hp-m.hp>55 && h.bolts.at(-1).thick,'송곳 파편과 굵은 줄');
  }else{
    s=reset();s.red=10;hold('red');p.mp=100;H.absorb(p,w,100);near(p.mp,56.8,'보호막 비용');
    s=reset();s.red=20;hold('red');const m=w.monsters[0],hp=m.hp;
    tick(.01);ok(m.slowMul===.6,'거울막 오라');H.twoCounter(p,w,m,api);
    ok(m.stunUntil>w.t && hp-m.hp===100,'거울 반격');
    s=reset();s.red=30;hold('red');s.blue=0;p.mp=30;p.inv.blue=0;
    press('blue');near(p.mp,30,'마력샘 무료 주문');near(s.next-w.t,.1625,'마력샘 간격');
  }
  s=reset();p.hp=949;p.mp=0;press('red');near(s.red,1,'94.9%');
  tick(.25);p.hp=950;press('red');near(s.red,2,'95%');
  if(cls==='wizard'){tick(.25);p.mp=1;p.hp=500;press('red');near(s.red,3,'보호막 충전');}
  s=reset();hold('blue');ok(s.notice==='10번 채우면 ▲' && p.inv.blue===100,'미완성 길게');
  s=reset();p.inv.red=0;press('red');near(s.red,0,'빈 병');
  s=reset();for(let i=0;i<30;i++){press('red');tick(.26);}
  ok(s.red===30 && !s.buffLevel,'완충 유지');H.twoCombat(p,w);tick(7.99);near(s.red,30,'교전 여유');tick(.02);near(s.red,29,'8초');tick(2);near(s.red,27,'초당 식음');
  for(let lv=1;lv<=3;lv++)for(const color of ['red','blue']){
    s=reset(40);s[color]=lv*10;p.hp=500;p.mp=25;s.powder=0;
    const skill=T.skills[cls][color][lv-1];press(color,'down');tick(.299);near(s[color],lv*10,'0.299초');
    tick(.0011);press(color,'held');press(color,'up');
    ok(s.notice===skill.name && !s[color] && p.inv[color]===100,'기술 '+skill.name);
    if(color==='red'){
      near(p.hp,500+[10,22,40][lv-1],'즉시 회복');near(s.buffUntil-w.t,[5,8,11][lv-1],'버프 지속');
      ok(H.buff(p,w)===skill,'개별 효과만 적용');
      if(cls!=='knight')near(cls==='wizard'?p.mp:s.powder,cls==='wizard'?(skill.full?100:25+skill.resource):skill.resource,'자원 회복');
      tick(T.duration[lv-1]+.01);ok(!H.buff(p,w).name,'버프 만료');
    }else{
      if(skill.delay)tick(skill.delay+.001);
      let hurt=w.monsters.filter(m=>m.hp<1e6);
      ok(hurt.length>0 && hurt.length<=(skill.cap||T.cap),'대상 상한 '+skill.name);
      // v2.25f 석궁 화력 임시 배율(jobs.crossbow.boost, 밸런스 때 다시)도 곱해서 본다
      const boost=cls==='crossbow'?T.jobs.crossbow.boost??1:1;
      near(1e6-hurt[0].hp,skill.damage*100*boost,'첫 피해 '+skill.name);
      if(skill.count){tick((skill.count-1)*skill.gap+.001);ok(1e6-hurt[0].hp>=skill.damage*100*boost*skill.count-.01,'연속 피해');}
      if(skill.zone){ok(s.zones.length===1,'장판');tick(skill.zone+.01);ok(!s.zones.length,'장판 종료');}
    }
  }
  s=reset(3);p.twoOptions.auto=true;s.blue=10;tick(.26);near(s.blue,cls==='crossbow'?0:10,'세 명일 때 직업별 조건');
  s=reset(4);p.twoOptions.auto=true;s.blue=10;tick(.26);near(s.blue,0,'네 명이면 발동');
  s=reset(5);p.twoOptions.auto=true;s.red=10;tick(.26);ok(s.buffLevel===1,'밀집 빨강 발동');
  s=reset(cls==='crossbow'?3:1);p.twoOptions.auto=true;p.hp=700;s.red=10;tick(.26);ok(s.buffLevel===1,'70% 자동');
  s=reset(5);s.red=10;press('red');p.twoOptions.auto=true;tick(3.6);ok(s.red>10 && !s.buffLevel,'손 충전 잠금');
  s=reset();s.red=s.blue=10;
  for(const color of ['red','blue','red','blue']){press(color);tick(.25);}
  ok(s.fever>w.t && !s.haste && !s.shard,'피버 단독');
  const bottle=p.inv.blue,n=s.blue;press('blue');ok(p.inv.blue===bottle && s.blue>n,'피버 충전');
  const row=H.saveTwo(p,w);delete p.twoFight;H.loadTwo(p,w,JSON.parse(JSON.stringify(row)));
  ok(p.twoFight.red===row.red && p.twoFight.blue===row.blue && p.twoFight.fever>w.t,'전투 상태 복원');
  s=reset(5);
  const members=Array.from({length:3},()=>({x:p.x,y:p.y,hp:500,max:1000,escortRed:20}));
  p.cauldron={cartReserve:{blue:100}};h.allyFlashes=[];h.twoEffects=[];
  let hits=0;
  const field={get t(){return w.t;},localActor:p,fieldHorde:h};
  h.available=()=>true;h.huntConfig={};
  for(let i=0;i<30;i++){
    for(const a of members)H.escortTick(a,p,field,cls,5,()=>hits++);
    if(i===6)ok(h.allyFlashes.length<=2,'동료 동시 2개');
    G.S.t+=T.autoGap;
  }
  ok(hits>0 && members.every(a=>a.hp>500),'동료 판정');
  ok(h.twoEffects.every(e=>e.level===1 && e.size===.7),'동료 한 겹 70%');
  for(const t of h.twoEffects.map(e=>e.start))ok(h.twoEffects.filter(e=>e.start>=t && e.start<t+.4).length<=2,'0.4초 효과 제한');
  ok(h.twoEffects.length<=T.visual.cap,'그림 상한');
}
print('PASS v1.96 '+total+' assertions');
