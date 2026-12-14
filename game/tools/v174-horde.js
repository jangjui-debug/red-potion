// jsc tools/v174-horde.js -- .
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
const G=GAME,C=DATA.HORDE,dt=.05;
const check=(value,label)=>{if(!value) throw Error(label);};
const cmd=(key,fields)=>G.dispatch({type:'horde',key,...fields});
const enter=settings=>{check(G.dispatch({type:'hordeEnter',settings}),'입장');return G.S.world;};
const exit=()=>check(G.dispatch({type:'hordeExit'}),'퇴장');
const tick=(n)=>{for(let i=0;i<n;i++) G.update(dt);};
const wallTime=Date.now();Date.now=()=>wallTime;
Math.random=rng(131);G.newGame('knight',null,{seed:131});
const state=G.S,p=state.p;
state.mons.length=30;p.x=state.mons[0].x;p.y=state.mons[0].y;p.autoPot=true;
let begin=preciseTime();tick(1200);
const baseline=(preciseTime()-begin)*1000/1200;
const snapshot=[state.world.seed,p.hp,p.gold,p.xp,p.kills,p.inv.red,state.mons.map(m=>Math.round(m.hp))];
check(JSON.stringify(snapshot)===JSON.stringify([131,44,30,0,0,67,Array(6).fill([48,48,46,90,90]).flat()]),'v1.73 시드 131');
G.saveGame();
const before=localStorage.getItem('red-potion-save-v1'),t=state.t;
for(let mode=0;mode<4;mode++) {
  const w=enter({count:2,mode}),h=w.horde;
  cmd('spawn');check(h.active===60,'60마리 배치');
  tick(1200);
  const {kills,swings,hits,multi}=h.totals;
  print(C.modes[mode],kills,swings,(hits/swings).toFixed(2),multi,w.localActor.potsUsed);
  if(!mode) check(kills>=40 && multi/swings>=.30,'기사 물량전');
  check(!G.drops.length && !w.localActor.xp && w.localActor.gold===30,'보상 격리');
  G.saveGame();check(localStorage.getItem('red-potion-save-v1')===before,'시험 중 저장 차단');
  exit();G.saveGame();
  check(G.S===state && state.t===t && before===localStorage.getItem('red-potion-save-v1'),'원본 저장 복귀');
}
{
  const w=enter(),a=w.localActor,h=w.horde;
  cmd('auto');HordeTrial.spawn(a,w,C.biteFront);a.hp=a.maxhp*DATA.AUTO_POT.at;
  let peak=0;
  for(let i=0;i<1400;i++) {G.update(dt);peak=Math.max(peak,w.monsters.filter(m=>m.attackAt===w.t).length);}
  check(peak>0 && peak<=C.front[h.settings.front],'실제 같은 틱의 공격자 수');
  const seconds=70/a.potsUsed;
  print(C.biteFront+'마리 / 병당 초',seconds.toFixed(2));
  check(seconds>=3*.7 && seconds<=4*1.3 && h.totals.frontPeak===C.biteFront,'기준 마릿수 압력과 물약 박자');
  exit();
}
{
  const w=enter(),a=w.localActor;HordeTrial.spawn(a,w,1);
  const m=w.monsters[0];m.x=a.x+1;m.y=a.y;m.hp=100;
  const old=m.x,seed=w.seed;
  HordeTrial.hit(a,w,m,1,false,{});
  check(m.x-old>=.4 && w.seed===seed,'실제 밀림과 시드');
  m.x=C.size-2.1;a.x=m.x-1;
  HordeTrial.hit(a,w,m,1,false,{});
  check(m.x<C.size-2 && HordeTrial.open(m.x,m.y),'벽 경계');
  m.y=2.12;a.y=3.12;a.x=m.x;
  HordeTrial.hit(a,w,m,1,false,{});
  check(m.y>=2 && HordeTrial.terrain(m.x,1.9)==='water','물 경계');
  exit();
}
for(let mode=0;mode<4;mode++) {
  const w=enter({count:2,mode}),a=w.localActor;
  // Start at the automatic drink threshold to measure sustained pressure from the first contact.
  a.hp=a.maxhp*DATA.AUTO_POT.at;
  cmd('spawn');cmd('fill');tick(1200);
  const {kills,hits,swings}=w.horde.totals;
  print('60 유지',C.modes[mode],kills,(hits/swings).toFixed(2),a.potsUsed);
  exit();
}
{
  const w=enter({count:7}),h=w.horde;
  cmd('spawn');cmd('spawn');cmd('spawn');cmd('elite');
  check(h.active===C.cap && w.monsters.length===C.cap,'반복 소환 상한');
  tick(200);check(h.active>0 && w.localActor.hp>=1,'1000마리 생존');
  const prior=h.totals.kills;cmd('clear');cmd('wave');tick(121);
  check(h.active+h.totals.kills-prior===40 && h.nextWave>w.t,'끝없는 물결');
  cmd('wave');cmd('clear');cmd('fill');tick(1);
  check(h.active===500 && w.monsters.every(m=>Math.hypot(m.x-w.localActor.x,m.y-w.localActor.y)>h.outer-.6),'화면 밖에서 재충전');
  exit();
}
print('v1.73 경로 30마리 평균 ms',baseline.toFixed(4));
for(const count of [30,60,100,200,300,500]) {
  const w=enter({count:C.counts.indexOf(count)});
  cmd('spawn');cmd('fill');let sum=0,max=0;
  for(let i=0;i<1200;i++) {const start=preciseTime();G.update(dt);const ms=(preciseTime()-start)*1000;sum+=ms;max=Math.max(max,ms);}
  print(count,'평균 / 최대 ms',(sum/1200).toFixed(4),max.toFixed(3));
  check(w.horde.totals.frontPeak<=C.front[w.horde.settings.front] && w.localActor.hp>0,'앞줄 제한');
  if(count===100) check(sum/1200<=baseline*4,'100마리 평균 4배');
  exit();
}
for(const cls of Object.keys(DATA.CLASSES)) {
  G.newGame(cls,null,{seed:131});
  const w=enter({count:1});cmd('spawn');tick(500);
  check(w.horde.totals.kills>0,'직업 평타 '+cls);
  G.draw();
  exit();
}
// Static formation to distinguish facing, selected targets and the third-hit circle.
function formation(points,mode=0,cls='knight') {
  G.newGame(cls,null,{seed:131});
  const w=enter({mode}),a=w.localActor,h=w.horde;
  cmd('auto');
  HordeTrial.spawn(a,w,points.length);
  h.grid.clear();
  const mobs=w.monsters;
  for(let i=0;i<mobs.length;i++) {
    const m=mobs[i];m.x=a.x+points[i][0];m.y=a.y+points[i][1];
    m.hp=m.max=1000;m.staggerUntil=Infinity;
    m.cell=Math.floor(m.x)*128+Math.floor(m.y);
    if(!h.grid.has(m.cell)) h.grid.set(m.cell,new Set());
    h.grid.get(m.cell).add(m);
  }
  a.aimX=1;a.aimY=0;
  return {w,a,h,mobs};
}
function strike(a) {
  while(a.atkCd>0) G.update(dt);
  cmd('attack');tick(5);
}
for(const [mode,expected] of [[1,[true,true,false]],[2,[true,true,true]],[3,[true,false,false]]]) {
  const {a,mobs}=formation([[.8,0],[1.15,.5],[-1.3,0]],mode);
  strike(a);check(mobs.every((m,i)=>(m.hp<1000)===expected[i]),'조준 없는 방식별 자리 판정 '+mode);
  if(mode===3) {
    strike(a);strike(a);check(mobs[2].hp<1000,'세 번째 타격 뒤쪽 판정');
    const hp=mobs[2].hp;tick(28);strike(a);
    check(a.comboIndex===1 && mobs[2].hp===hp,'1.2초 뒤 연타 재시작');
  }
  exit();
}
{
  const {a,mobs}=formation([[.8,0],[1.3,.1],[1,.7]],1,'lancer');
  strike(a);check(mobs[0].hp<1000 && mobs[1].hp<1000 && mobs[2].hp===1000,'창 직선 판정');
  exit();
}
{
  const {a,w,mobs}=formation([[1,0],[1.42,0],[1.83,0],[2.24,0]]);
  for(const m of mobs) m.staggerUntil=0;
  const start=mobs.map(m=>m.x);
  HordeTrial.hit(a,w,mobs[0],1,false,{});
  check(mobs[0].x-start[0]>=.4 && mobs[1].staggerUntil===C.chainStun &&
    mobs[2].staggerUntil===C.chainStun && mobs[3].x===start[3],'밀림과 연쇄 두 단계');
  cmd('kind');check(mobs.every(m=>m.kind==='goblin' && m.d.material===DATA.MONSTERS.goblin.material),'살아 있는 무리 종류 전환');
  cmd('elite');const elite=w.monsters[w.monsters.length-1],x=elite.x,y=elite.y;
  elite.staggerUntil=Infinity; // Hold the leader in place while striking the guard.
  a.focusId=elite.id;a.x=x-.85;a.y=y;
  for(let i=0;i<240 && elite.breakUntil<=w.t && elite.hp>0;i++) G.update(dt);
  check(elite.breakUntil>w.t && elite.hp>0 && Math.hypot(elite.x-x,elite.y-y)<.01,'정예 자세 붕괴와 밀림 면역');
  HordeTrial.hit(a,w,elite,elite.hp+1,false,{});
  check(mobs.some(m=>m.flee===w.t+C.scatter),'정예 처치 뒤 흩어짐');
  exit();
}
print('v174-horde 통과');
