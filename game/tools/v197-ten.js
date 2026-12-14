// jsc tools/v197-ten.js -- .
globalThis.twoRegression=true;
load((arguments[0]||'.')+'/tools/v197-bot.js');
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다
globalThis.gfxPreview=true;load(root+'/js/two_controls.js');globalThis.gfxPreview=false;
const H=HordeTrial,T=DATA.TWO_BUTTON;
window.innerWidth=390;window.innerHeight=844;
let checks=0;
function check(value,label){if(!value)throw Error(label);checks++;}
function close(a,b){return Math.abs(a-b)<1e-6;}
for(const [cls,kills,red,blue] of [['knight',507,132,0],['crossbow',817,135,0],['wizard',1112,55,191]]){
  const off=sample(cls,'off',false);
  check(off.kills>0 && Number.isFinite(off.red+off.blue+off.downs),'기본 조작 씨앗 194 '+cls);
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
  G.newGame(cls,null,{seed:197,modernBow:cls==='crossbow',modernWizard:cls==='wizard'});
  const w=G.S.world,p=w.localActor;
  G.setViewDist(0);const town=G.viewZoom,text=G.textScale;
  G.dispatch({type:'fieldStageNext'});G.dispatch({type:'fieldCamp'});G.resize();
  check(close(G.viewZoom/town,DATA.VIEW.field) && close(G.textScale*G.viewZoom,text*town),'들판 시야와 글자');
  if(cls==='knight'){
    const pos=[p.x,p.y];let elapsed=0;performance.now=()=>elapsed;
    G.draw();[p.x,p.y]=DATA.FIELD1.spawn;
    elapsed+=50;G.draw();
    check(G.viewZoom>town*DATA.VIEW.field && G.viewZoom<town,'성문 보간 중간');
    for(let i=0;i<20;i++){elapsed+=50;G.draw();}
    check(close(G.viewZoom,town),'성문 보간 완료');
    [p.x,p.y]=pos;G.resize();
  }
  for(const value of [1,2,1.75,1.5,1.25]){
    G.dispatch({type:'fieldView'});check(G.fieldView===value && Number(localStorage.getItem('redpotion.fieldRatio'))===value/2,'개발 시야 '+value);
  }
  G.dispatch({type:'twoOption',key:'enabled'});G.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,seed:197});
  const h=w.horde;h.open=h.shotTile=()=>true;
  const api={damage:(a,m,n)=>100*n,speed:()=>2,range:()=>3,poise(){}};
  const press=(color,phase='tap')=>H.twoPress(p,w,{color,phase},api);
  const tick=dt=>{G.S.t+=dt;H.twoTick(p,w,api);};
  function reset(count=12){
    p.twoOptions.auto=false;delete p.twoFight;p.x=p.y=16;p.hp=p.maxhp=10000;p.mp=p.maxmp=500;
    p.inv.red=p.inv.blue=100;p.inv.orange=0;
    h.grid.clear();h.byId.clear();w.monsters.length=0;h.active=h.elites=0;h.events=[];h.twoEffects=[];
    H.spawn(p,w,count);
    for(const [i,m] of w.monsters.entries()){
      Object.assign(m,{hp:100000,max:100000,x:p.x+1+i*.02,y:p.y});H.index(h,m);
    }
    tick(.01);return p.twoFight;
  }
  for(const color of ['red','blue']){
    const s=reset();
    for(let n=1;n<=30;n++){
      press(color);
      check(s[color]===n && s.lastBasic.level===Math.min(3,1+Math.floor(n/10)),cls+color+' 누름 '+n);
      if(n%10===0)check(s[color+'Flash']>w.t && h.events.some(e=>e.type==='twoLap' && e.level===n/10),'완성 순간');
      tick(T.gap);
    }
    check(p.inv[color]===(color==='red' || cls==='crossbow'?100:85),'만충 병 보존');
    press(color,'orb');check(!s[color] && s[color+'HeatLevel']===3,'구슬/잔열');
    tick(3.99);press(color);check(s.lastBasic.level===3 && s[color]===1,'잔열 중 충전');
    tick(.26);press(color);check(H.basicLevel(s,color,w)===1 && (cls==='crossbow' && color==='red' || s.lastBasic.level===1),'잔열 만료');
  }
  for(const kind of KnightGear.weaponKinds(p))for(const color of ['red','blue'])for(const lv of [1,2,3]){
    const s=reset();p.gear.weapon=KnightGear.item(p,kind);s[color]=(lv-1)*10;
    press(color);
    const b=s.lastBasic,n=w.monsters.filter(m=>m.hp<100000).length;
    const expected=color==='blue'?(cls==='crossbow'?1:12):cls==='wizard'?lv:(lv===3?T.basic.weapons[kind].finalCap||Math.min(3,T.basic.weapons[kind].cap+1):T.basic.weapons[kind].cap);
    check(b.level===lv && b.kind===kind && n===expected && b.targets===n,[cls,kind,color,lv,n,expected].join('/'));
    check(b.radius>0 && !s.zones && !s.slowUntil && !h.events.some(e=>e.type==='twoShake'),'평타 연출 경계');
    check(h.twoEffects.length>0 && h.twoEffects.length<=6 && h.twoEffects.every(e=>e.basic && e.life<=.22),'평타 그림 상한');
    const fx=cls==='wizard' && color==='red' && lv===3?'bolt_pierce':T.basic.weapons[kind][color];
    check(h.twoEffects.some(e=>e.name===(cls==='crossbow' && color==='blue'?'bolt_single':fx)),'무기 모양 '+kind);
  }
  for(const lv of [1,2,3]){
    const kind={knight:'sword',crossbow:'handbow',wizard:'stormWand'}[cls];
    const radius=cls==='knight'?T.basic.knightRadius[lv-1]:cls==='wizard'?T.basic.wizardRadius[lv-1]:4;
    for(const color of ['red','blue']){
      const s=reset(5);p.gear.weapon=KnightGear.item(p,kind);s[color]=(lv-1)*10;
      const points=[[.5,0],[radius-.02,0],[radius+.02,0],[0,1.45],[-.6,0]];
      w.monsters.forEach((m,i)=>{m.x=p.x+points[i][0];m.y=p.y+points[i][1];H.index(h,m);});
      press(color);const hit=w.monsters.map(m=>m.hp<100000);
      if(color==='blue'){
        check(close(s.lastBasic.radius,radius) && hit[0] && (cls==='crossbow' || hit[1]) && !hit[2],'광역 반경 '+cls+lv);
        check(hit[3]===(cls!=='crossbow') && hit[4]===(cls!=='crossbow'),'원과 전방 부채 '+cls+lv);
      }else check(hit[0] && !hit[3] && (!hit[4] || cls==='wizard' && lv===2),'집중 공격 폭 '+cls+lv);
    }
  }
  let s=reset();s.red=21;s.blue=11;H.twoCombat(p,w);tick(7.99);
  check(s.red===21 && s.blue===11,'8초 유예');tick(.02);check(s.red===20 && s.blue===10,'마디 도착');
  tick(4);check(s.red===20 && s.blue===10,'4초 보호');tick(1);check(s.red===19 && s.blue===9,'마디 후 냉각');
  for(const n of [0,10]){
    s=reset();s.red=10;s.blue=n;
    for(const color of ['red','blue','red','blue']){press(color);tick(.25);}
    check(!!(s.fever>w.t)===(n===10),'피버 마디 합');
  }
  s=reset();press('blue','down');check(!press('blue','swipe') && !s.blue,'미완성 밀기');press('blue','up');check(s.blue===1,'떼기 한 번');
  s.blue=10;press('blue','down');
  check(!TwoGesture.swipe(100,88) && TwoGesture.swipe(100,72),'28픽셀 문턱');
  check(press('blue','swipe') && !s.blue && !press('blue','up'),'밀기 단일 발동');
  s=reset();s.red=10;press('red','down');
  tick(2);check(s.red===10 && !TwoGesture.holdReady(100,399),'게임 시각 단독으로 길게 발동 금지');
  check(TwoGesture.holdReady(100,400) && press('red','held') && s.red===0,'실시각 300ms 발동');press('red','up');
  const button={left:16,top:400,width:90,height:90},guard={left:2,right:120,top:328,bottom:400};
  check(TwoGesture.protected(6,335,button,guard) && TwoGesture.protected(54,395,button,guard) &&
    !TwoGesture.protected(155,330,button,guard),'구슬 둘레·사이 틈·바깥 구별');
  if(cls==='crossbow'){
    s=reset(1);const m=w.monsters[0];p.x=16.55;p.y=16.97;m.x=15.86;m.y=17.05;H.index(h,m);
    h.shotTile=(x,y)=>!(x===16 && y===17);
    p.destination=null;p.moving=false;p.twoOptions.auto=true;tick(.6);
    check(p.destination && !s.lastBasic,'가까운 대각선 엄폐 시 사격 위치 변경');
    h.shotTile=()=>true;
  }
  s=reset(1);p.twoOptions.auto=true;s.red=10;s.blue=10;
  const key='red';
  tick(.6);check(s[key]===10 && s.lastBasic.level===1 && s.lastBasic.color===key,'완성 대기 자동 평타');
  s=reset(5);p.twoOptions.auto=true;tick(.6);check(s.lastBasic.color==='blue','무리 자동 파랑');
  if(cls==='wizard'){p.mp=0;p.inv.blue=0;tick(.6);check(s.lastBasic.color==='red','마나 부족 자동 빨강');}
  G.dispatch({type:'twoFill'});press('red','orb');const saved=H.saveTwo(p,w);
  delete p.twoFight;H.loadTwo(p,w,JSON.parse(JSON.stringify(saved)));
  check(p.twoFight.red===0 && p.twoFight.redHeatUntil>w.t,'잔열 저장 왕복');
}
print('PASS v1.97 '+checks+' assertions');
