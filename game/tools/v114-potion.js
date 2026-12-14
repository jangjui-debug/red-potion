// game/에서 jsc tools/v114-potion.js -- .
const root = arguments[0] || '.';
const baseLoad=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return baseLoad(path);
  const marker='  window.GAME = {';
  (0,eval)(readFile(path).replace(marker,`  window.potionTest={
    hurtPlayer, spawnMon, basicAttack, walkable, castle,
    get stop(){return visFreezeT;}, get kick(){return pendingCamera;}
  };
`+marker));
};
load(root+'/tools/headless-engine.js');
globalThis.load=baseLoad;
const G=GAME, D=DATA, F=potionTest;
const close=(a,b)=>Math.abs(a-b)<1e-7;
function check(ok,label) { if (!ok) throw Error(label); }
function scene() {
  Math.random=rng(114); G.newGame('knight');
  G.S.mons=[]; const p=G.S.p, gate=F.castle().gates.east;
  p.x=gate.x+4; p.y=gate.y; p.chain=false;
  Object.assign(p,{hp:100,maxhp:1000,chainRest:Infinity});
  p.inv.red = p.inv.orange = 200;
  return p;
}
function advance(seconds) {
  const steps = Math.round(seconds*100);
  for (let i=0;i<steps;i++) G.update(.01);
}
function tap(kind) { G.holdPotion(kind); G.holdPotion(null); }

for (const [kind,gap,hold] of [['red',.20,.26],['orange',.32,.40]]) {
  const p=scene(), times=[];
  // 60Hz 실제 입력에서 10초 측정. 정확한 0.32초 경계는 아래에서 따로 검사한다.
  for (let i=0;i<600;i++) {
    const used=p.potsUsed;
    tap(kind);
    if (p.potsUsed>used) times.push(G.S.t);
    G.update(1/60);
  }
  check(times.length===(kind==='red' ? 50 : 30) &&
    times.slice(1).every((t,i)=>t-times[i]>=gap-1e-9),kind+' 단타 광클 '+times.length);
  scene(); tap(kind); advance(gap-.01);
  check(!G.drink(kind),kind+' 재음용 직전');
  advance(.01); check(G.drink(kind),kind+' 재음용 경계');
  const h=scene(); G.holdPotion(kind);
  for (let n=1;n<=4;n++) {
    advance(hold-.01); check(h.potsUsed===n,kind+' 홀드 직전');
    advance(.01); check(h.potsUsed===n+1,kind+' 홀드 주기');
  }
  G.holdPotion(null); advance(hold); check(h.potsUsed===5,kind+' 홀드 해제');
}
{
  const p=scene();
  tap('orange'); advance(.19); tap('red'); check(p.potsUsed===1,'색 교대 0.19초 거부');
  advance(.01); tap('red'); advance(.12); tap('orange');
  check(p.potsUsed===2,'주황 자체 간격 이후에도 공통 간격 적용');
  advance(.08); tap('orange'); check(p.potsUsed===3,'색 교대 0.20초 허용');
  p.inv.blue=p.inv.green=1; p.mp=0;
  check(G.drink('blue') && G.drink('green'),'파랑·가속병 독립');
  p.autoPot=true; p.hp=p.maxhp*.4; advance(.01); check(!p.autoCd,"40%에서는 대기");
  p.hp=p.maxhp*.38; const count=p.potsUsed;
  advance(.01); check(p.potsUsed===count+1 && close(p.autoCd,.65),'38% 자동 물약');
  p.hp=10; advance(.64); check(p.potsUsed===count+1,'자동 주기 직전');
  advance(.01); check(p.potsUsed===count+2,'자동 주기 경계');
}
{
  const p=scene(); p.up.conc=2;
  const hp=p.hp, heal=G.potHeal('orange'), tick=heal*.25/3;
  tap('orange'); advance(.19);
  check(close(p.hp,hp+heal*.75),'75%만 즉시 회복');
  advance(.01); check(close(p.hp,hp+heal*.75+tick),'첫 잔열');
  advance(.12); tap('orange');
  for (const [dt,n] of [[.08,2],[.12,3],[.08,4],[.12,5],[.20,6]]) {
    advance(dt); check(close(p.hp,hp+1.5*heal+n*tick),'두 병 잔열 '+n);
  }
  check(close(p.hp,hp+2*heal) && !p.hotTicks.length,'회복 총량');
}
function source(p) { return {x:p.x-1,y:p.y,d:{name:'검사용 적',range:1}}; }
for (const [amount,distance,stop] of [[11.99,0,0],[12,.28,0],[24.99,.28,0],[25,.45,.18]]) {
  const p=scene(); p.hp=p.maxhp=100; p.plantT=2;
  const x=p.x, y=p.y;
  F.hurtPlayer(amount,source(p));
  check(close(F.stop,distance===0 ? 0 : amount>=25 ? .070 : .045),'역경직 '+amount);
  if (distance) check(F.kick.power===6 && F.kick.axis[0]>0 && F.kick.axis[1]>0,'공격 반대 방향 화면 킥');
  check(close(p.atkCd,stop) && !p.lockT,'평타 전용 멈칫 '+amount);
  check((p.grazeUntil>0)===(distance===0) && (p.basicStallUntil>0)===(amount>=25),'피격 표시 '+amount);
  advance(.06); check(close(p.x-x,distance/2),'밀림 중간 '+amount);
  advance(.06); check(close(p.x-x,distance) && close(p.y,y) && !p.moveRun && p.plantT>=2,'밀림 끝·말뚝 '+amount);
  if (stop) {
    const m=F.spawnMon('slime',p.x+.7,p.y); m.atkCd=99; p.target=m;
    advance(.05); check(!p.attackT,'0.17초 평타 대기');
    advance(.02); check(p.attackT>0,'평타 재개');
  }
}
for (const periodic of [true,false]) {
  const p=scene(); p.hp=p.maxhp; F.hurtPlayer(250,periodic ? source(p) : null,periodic);
  check(!p.hitSlide && !p.reboundUntil && !p.atkCd,'주기·출처 없는 피해 제외');
}
for (const gate of [false,true]) {
  const p=scene(), town=D.FIELD1.town;
  p.x=town.x1+1.01; p.y=gate ? (town.y0+town.y1+1)/2 : town.y0+3.5;
  const x=p.x; p.hp=p.maxhp;
  check(F.walkable(p.x,p.y) && F.walkable(x-.1,p.y)===gate,'성벽·성문 시작 위치');
  F.hurtPlayer(250,{...source(p),x:x+1}); advance(.12);
  check(p.x===x && F.walkable(p.x,p.y) && !G.inTown(p.x,p.y),'밀림 성 경계 '+gate);
}
for (const [delay,kind,auto,ready] of [[0,'orange',false,true],[.5,'orange',false,true],
    [.51,'orange',false,false],[.1,'red',false,false],[.1,'orange',true,false]]) {
  const p=scene(); p.hp=p.maxhp=100; p.plantT=2;
  F.hurtPlayer(25,source(p)); advance(delay);
  check(G.drink(kind,auto),'피격 직후에도 물약 가능');
  check(!!p.reboundStep===ready,'받아넘기기 창 '+[delay,kind,auto]);
  if (!ready) continue;
  advance(.2);
  const x=p.x, stk=p.stk;
  const m=F.spawnMon('slime',x+G.playerRange(p)+.30,p.y);
  m.atkCd=99; p.target=m; advance(.01);
  check(close(p.x-x,.35) && p.attackT>0 && !p.reboundStep && close(p.stk-stk,2),'사거리 복구·말뚝 +2');
  F.basicAttack(m); check(close(p.x-x,.35) && close(p.stk-stk,2),'다음 평타 한 번');
}
{
  G.newGame('crossbow');
  const p=G.S.p, gate=F.castle().gates.east;
  p.x=gate.x+4; p.y=gate.y; p.hp=p.maxhp=100;
  const m=F.spawnMon('slime',p.x+.7,p.y); m.atkCd=99;
  F.hurtPlayer(25,m); p.tech.reload=1; p.inv.orange=1;
  check(G.drink('orange') && !p.tech.reload,'피격 직후 주황으로 석궁 재장전');
  p.target=m; advance(.17);
  check(!p.attackT && p.reboundStep,'재장전 중에도 평타 멈칫');
  advance(.02); check(p.attackT>0 && !p.reboundStep,'멈칫 뒤 첫 석궁 반격');
}
{
  const p=scene(); tap('orange'); G.saveGame(); check(G.loadGame(),'이어하기');
  const q=G.S.p; check(!q.potCd && !q.orangeCd && !q.hotTicks.length,'저장에 없는 타이머·잔열 기본값');
}
print('v1.14 단타·교대·홀드·자동·잔열 중첩·피격·성벽·성문·받아넘기기·이어하기 통과');
