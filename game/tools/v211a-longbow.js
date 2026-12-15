// jsc tools/v211a-longbow.js -- .
const root=arguments[0]||'.';load(root+'/tools/headless-engine.js');
const G=GAME,H=HordeTrial,T=DATA.TWO_BUTTON,cb=T.combo;
let assertions=0;
function check(ok,name){if(!ok)throw Error(name);assertions++;}
function equal(a,b,name){check(Math.abs(a-b)<1e-7,name+' ('+a+' / '+b+')');}
const send=(type,fields={})=>G.dispatch({type,...fields});
const tap=color=>send('twoPress',{color,phase:'tap'});
localStorage.setItem('redpotion.fieldHorde','1');
engineStart('archer','female',{race:'human',selection:true,seed:211});
let w=G.S.world,p=w.localActor;
check(w.horde.escape.two && H.twoEnabled(p) && H.comboOn(p),'직업 선택으로 콤보 시작');
check(p.gear.weapon.kind==='longbow' && !p.gear.shield && KnightGear.weaponKinds(p).join()==='longbow','장궁 한 종');
check(send('escapeSkip'),'프롤로그 건너뛰기');
send('fieldStageNext');send('fieldCamp');
check(H.twoActive(p,w),'들판 두 단추');
check(send('caveEnter',{dungeon:'cave',seed:211}),'굴 입장');
const h=w.horde;h.cave.phase='fight';h.open=h.shotTile=()=>true;
const api={damage:(a,m,n)=>100*n,range:a=>G.playerRange(a),speed:a=>a.aspd,poise(){}};
function tick(dt){G.S.t+=dt;H.twoTick(p,w,api);}
function layout(points){
  h.grid.clear();h.byId.clear();w.monsters.length=0;h.active=h.elites=0;
  H.spawn(p,w,points.length);
  w.monsters.forEach((m,i)=>{
    Object.assign(m,{x:p.x+points[i][0],y:p.y+points[i][1],hp:10000,max:10000,elite:false,hordeOpen:h.open});
    let hp=m.hp;m.damageHits=0;
    Object.defineProperty(m,'hp',{get:()=>hp,set(value){if(value<hp)m.damageHits++;hp=value;}});
    m.d={...m.d,tier:'minion'};H.index(h,m);
  });
}
function reset(){
  p.x=p.y=16;p.hp=p.maxhp=1000;p.inv.red=17;p.inv.blue=0;p.inv.orange=0;
  delete p.twoFight;tick(.01);p.twoFight.powder=9;return p.twoFight;
}
function strike(color){check(tap(color),color+' 입력');tick(T.gap+.01);}
function shots(){return h.twoEffects.filter(e=>e.kind==='longbow');}
let s=reset(),used=p.potsUsed;
layout([[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[2,.6],[-1,0]]);
for(let n=0;n<4;n++){
  const before=w.monsters.map(m=>m.hp),x=w.monsters[0].x;
  const hits=w.monsters[0].damageHits;h.twoEffects=[];strike('red');
  equal(w.monsters[0].damageHits-hits,n===1?2:1,'기본 실제 명중 횟수');
  equal(s.comboN,n+1,'연속 타수');equal(s.lastBasic.targets,[1,1,2,5][n],'기본 관통');
  w.monsters.forEach((m,i)=>check((m.hp<before[i])===(i<[1,1,2,5][n]),'기본 피격 '+n+'/'+i));
  const fx=shots();equal(fx.length,n===1?2:1,'기본 화살 수');
  check(fx.every(e=>e.tint===cb.stepFx[n].color && e.from.y===e.y),'타수 색과 직선');
  equal(fx[0].x-fx[0].from.x,6.5*(n===2?1.15:1),'기본 사거리');
  if(n===1)check(fx[1].start>fx[0].start && fx[1].x===fx[0].x,'같은 줄 지연 연사');
  if(n===3)check(w.monsters[0].x>x,'강궁 밀침');
}
for(let n=0;n<=4;n++){
  s=reset();layout([[1,0]]);
  for(let i=0;i<n;i++)strike('red');
  // v2.34r 폭풍 일제사 사거리 11→9.5: 먼 표적 줄을 10→9칸, 밖 표적 11.5→10칸
  const points=n<2?[[1,0],[-1,0]]:n===2?[[1,0],[5,0],[7.4,0],[4,.6],[8,0]]:
    n===3?[[1,0],...Array.from({length:12},(_,i)=>[2+i*.5,i%2?.65:-.65]),[5,1.2]]:
    [[1,0],...[0,.8,-.8,1.6,-1.6].map(y=>[9,y]),[4,.4],[4,2.1],[10,0]];
  layout(points);h.twoEffects=[];
  const [x,y]=[p.x,p.y];
  if(n===4){
    check(tap('blue') && p.lockT>0 && w.monsters.every(m=>m.hp===10000),'폭풍 시위 당기기');
    tick(cb.archer.finishers[n].drawTime);
  }else strike('blue');
  equal(s.blue,[0,0,1,1.5,2][n],'파랑 휠');equal(s.comboN,0,'마무리 후 타수');
  const hits=[1,1,3,12,6][n];
  equal(s.lastFinisher.targets,hits,'마무리 표적 수');
  check(s.lastFinisher.name===cb.archer.finishers[n].name,'마무리 이름');
  w.monsters.forEach((m,i)=>check((m.hp<10000)===(i<hits),'마무리 피격 '+n+'/'+i));
  w.monsters.slice(0,hits).forEach(m=>equal(m.damageHits,n===2?3:1,'마무리 표적별 실제 명중 횟수'));
  equal(shots().length,[1,1,3,1,5][n],'마무리 궤적 수');
  check(shots().every(e=>e.y===e.from.y),'평행한 직선');
  if(n<2)check(p.x<x && p.y>y && w.monsters[0].x>x+1 && w.monsters[0].slowUntil>w.t,'옆뒤 걸음·밀침·감속');
  if(n===2)check(shots()[2].start>shots()[1].start && shots()[1].start>shots()[0].start && w.monsters[2].slowUntil>w.t,'세 발 연사·끝 표적 감속');
  if(n===3)check(w.monsters.slice(1,hits).every((m,i)=>Math.abs(m.y-y)<.65 && Math.abs(m.x-(x+points[i+1][0]))<1e-7),'앞뒤 위치 유지·중심선 모으기');
  if(n===4){
    equal(new Set(shots().map(e=>e.y)).size,5,'서로 다른 다섯 열');
    w.monsters.slice(0,hits).forEach(m=>equal(m.stunUntil,s.lastFinisher.at+.8,'0.8초 기절'));
  }
  check(s.powder===9 && p.inv.red===17 && p.inv.blue===0 && p.potsUsed===used,'물약·화약 무소모');
}
for(const color of ['red','blue'])for(let lv=1;lv<=3;lv++){
  s=reset();layout([[1,0],[2,0]]);
  for(let i=0;i<lv;i++)check(send('twoFill'),'휠 채우기');
  check(send('twoPress',{color,phase:'down'}) && send('twoPress',{color,phase:'swipe'}),'위로 밀기');
  send('twoPress',{color,phase:'up'});
  check(s.notice===T.skills.crossbow[color][lv-1].name && !s[color],'빌린 휠 스킬 발동');
  strike('red');check(s.powder===9 && p.inv.red===17,'휠 자원 보존');
}
s=reset();layout([[6,0]]);
check(send('twoOption',{key:'auto'}),'자동 켜기');
let finishes=0,last;
for(let i=0;i<200;i++){
  tick(.1);
  if(s.lastFinisher && s.lastFinisher!==last){last=s.lastFinisher;finishes++;check(last.n>=cb.minFinish,'자동 마무리 타수');}
}
check(finishes>=3 && s.powder===9 && p.inv.red===17 && p.potsUsed===used,'20초 자동 명중·자원 보존');
check(send('twoOption',{key:'auto'}),'자동 끄기');
for(const fields of [{color:'green',phase:'tap'},{color:'red',phase:'bad'},{color:'red',phase:'tap',actorId:'missing'}])
  check(!send('twoPress',fields),'잘못된 입력 거절');
check(!send('fieldSkill',{key:'weapon'}),'전투 중 무기 교체 거절');
// 저장 가능한 들판에서 실제 저장·불러오기와 옛 장비 복원.
engineStart('archer','female',{race:'human',selection:true,skipPrologue:true,seed:211});
send('fieldStageNext');send('fieldCamp');w=G.S.world;p=w.localActor;
for(let i=0;i<3;i++)strike('red');strike('blue');strike('red');strike('red');
G.saveGame();const saved=G.readSave();
check(saved.twoLaps?.blue===1.5 && saved.twoLaps.comboN===2,'저장 내용');
check(G.loadGame(),'불러오기');p=G.S.p;w=G.S.world;
check(p.twoFight?.comboN===2 && p.twoFight.blue===1.5 && p.twoOptions.enabled,'타수와 반 칸 복원');
strike('blue');check(p.twoFight.lastFinisher.n===2,'복원 뒤 마무리');
delete saved.twoOptions;delete saved.twoLaps;delete saved.gearBag;delete saved.gearSerial;
saved.gear={weapon:{lv:4},armor:{lv:2}};
localStorage.setItem('red-potion-save-v1',JSON.stringify(saved));
check(G.loadGame(),'옛 장궁수 저장');p=G.S.p;w=G.S.world;
check(p.gear.weapon.kind==='longbow' && p.gear.weapon.lv===4 && p.gear.armor.lv===2,'옛 장비 강화 보존');
if(!p.twoOptions?.enabled)send('twoOption',{key:'enabled'});
strike('red');check(p.twoFight.comboN===1,'옛 저장에서 공격');
check(send('twoOption',{key:'auto'}),'들판 자동 켜기');
const start=w.t;
for(let i=0;i<400;i++)G.update(.05);
equal(w.t-start,20,'들판 전체 게임 루프 20초');
check(Number.isFinite(p.hp) && p.hp>0,'들판 자동 전투 생존');
print('PASS v2.11a 장궁수 콤보 검사 통과 (단언 '+assertions+'개)');
