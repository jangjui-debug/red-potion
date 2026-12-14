// v1.16 범위 규칙과 직업 설명을 반영한 고정 표본.
// jsc tools/v084-peddler2.js -- .
// v1.14 빨강 홀드 0.26초, 수동 입력은 실제로 마실 수 있는 시각에 보낸다.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
function field() {
  const p=fresh(1,'peddler');
  outside(p); F.updateEscort(.01); p.atkCd=999;
  return p;
}
function foe(dx,dy=0) {
  const p=G.S.p, m=F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d={...m.d,def:0,atk:0,aggro:0,spd:0}; m.hp=m.max=10000;
  // A fixed arena target isolates attack displacement from the monster's own steering.
  m.bossProp=true; m.atkCd=999; m.target=p; return m;
}
function step(n) { for (let i=0;i<n;i++) G.update(.005); }
const cargo=()=>G.cartLedger()?.cart?.red || 0;
const bag=()=>G.S.p.inv.red;
const depot=()=>G.depotOf().red;
function ledger() {
  return depot()+cargo()+bag()+G.S.p.potsUsed+(G.S.p.cartOverflow || 0)+
    G.guildOf().roster.reduce((n,a)=>n+(a.escortRed || 0)+(a.pots?.red || 0),0);
}
function reopen() {
  G.saveGame();
  check(G.readSave().v===16 && G.loadGame(),'v16 다시 열기');
}
{
  const p=fresh(1,'peddler');
  G.useSkill(); p.hp--; G.drink('red');
  check(p.tech.brew===20 && !F.fx.some(e=>e.steam),'성에서 달여 둔 약·평화 시 음용');
}
const ids=Object.keys(D.CLASSES);
check(ids.length===10 && ids[9]==='peddler','열 번째 주인공');
for (const id of ids) {
  const c=D.CLASSES[id];
  check(D.STR[id] && D.GEAR.weapon.names[id] && D.GEAR.armor.names[id] && D.GUILD.classes[id] &&
    DIR8.UNITS[id] && c.speedTiers.length===5 && c.desc && c.skill.name,'직업 표 '+id);
}
let hash=2166136261;
for (const ch of JSON.stringify(Object.fromEntries(ids.slice(0,9).map(id=>[id,D.CLASSES[id]]))))
  hash=Math.imul(hash^ch.charCodeAt(0),16777619);
check((hash>>>0)===0xb374fda9,'v0.83의 9직업 정의');
{
  const p=field(), m=foe(.95), side=foe(.42,1.36), back=foe(-.6), far=foe(.5,1.75);
  const hp=m.hp, pos=[m.x,m.y,side.x,side.y];
  p.target=m;
  for (let n=1;n<=6;n++) {
    const old=m.hp, adjacent=side.hp;
    F.basicAttack(m); p.atkCd=999; check(p.tech.pending && m.hp===old,'내려치기 예비 동작');
    step(45);
    check(m.hp<old && (side.hp<adjacent)===(n%3===0) && far.hp===hp && back.hp===hp,'손앞 반원 '+n);
    check(!m.heroPush && !side.heroPush && pos.every((v,i)=>close(v,[m.x,m.y,side.x,side.y][i])),'제자리 명중');
    if (n%3===0) check(F.cartPose()?.swing && Number.isFinite(p.tech.sweepAt),'수레 휘두르기');
  }
}
{
  const p=field(), m=foe(.7), near=foe(-1.38), far=foe(1.42);
  G.useSkill(); check(p.tech.brew===20 && p.skillCd===20,'달이기 20병·20초');
  const hp=m.hp; p.inv.green=p.inv.brave=p.inv.blue=1; p.mp=0;
  check(G.drink('blue') && G.drink('green') && G.drink('brave') && G.drink('red') && p.tech.brew===20 && m.hp===hp,'마나·가속·만피');
  G.S.t+=D.POTIONS.red.minGap; p.hp-=30;
  for (const target of [m,near,far]) target.target=null;
  check(G.drink('red') && p.tech.brew===20,'교전 밖에서 실제 회복');
  G.S.t+=D.POTIONS.red.minGap; m.target=p;
  let before=p.hp;
  check(G.drink('orange') && close(p.hp-before,.75*G.potHeal('orange')) && p.tech.brew===19,'주황 실제 회복');
  const dmg=hp-m.hp;
  check(dmg===Math.max(1,Math.round(G.sharpenedAttack()*p.c.skill.mult)) && hp-near.hp===dmg &&
    far.hp===hp && !near.heroPush && !m.hitStunT && !(m.breakBonusUntil>G.S.t),'김 피해·범위·밀기·경직 없음');
  p.hp-=15; G.drink('red');
  check(p.tech.brew===19 && hp-m.hp===dmg,'같은 프레임 한 번');
  G.useSkill(); check(p.tech.brew===19,'재사용 대기 중 갱신 금지');
  p.target=null; p.atkCd=999;
  step(4001);
  G.useSkill(); check(p.tech.brew===20 && p.skillCd===20,'남은 횟수를 20으로 갱신');
  m.target=p;
  for(let i=0;i<21;i++){
    G.S.t+=.275; p.hp=p.maxhp-20; before=m.hp;
    check(G.drink('red') && (m.hp<before)===(i<20),'20병 소진 '+i);
  }
  check(!p.tech.brew,'마지막 한 병 뒤 종료');
}
{
  const p=field(), m=foe(.8); p.hp=1; G.useSkill();
  p.inv.red=1; const count=p.potsUsed; G.holdPotion('red');
  step(51); check(p.potsUsed===count+1,'0.255초 추가 음용 없음');
  step(1); check(!bag() && cargo()===63 && p.potsUsed===count+2 && p.tech.brew===18,'0.260초 연타');
  step(52); G.holdPotion(null);
  check(cargo()===62 && p.potsUsed===count+3 && p.tech.brew===17 && D.STR.hold.every===.26,'두 번째 연타');
}
for (const end of ['귀환','사망','걸어서','전직','만석']) {
  let p=fresh(1,'peddler'); p.inv.red=1;
  const total=ledger(); check(!cargo() && depot()===64,'성 안 출발 대기');
  if (end==='걸어서') outside(p); else check(G.enterCave('cave'),'성에서 직접 입장');
  F.updateEscort(.05); F.updateEscort(.05);
  check(depot()===0 && cargo()===64 && ledger()===total,'혼자 출발·한 번 적재');
  p.hp-=30; G.drink('red'); check(!bag() && cargo()===64,'가방 먼저');
  G.S.t+=D.POTIONS.red.minGap;
  check(G.drink('red') && cargo()===63 && !bag() && ledger()===total,'빈 가방 수레 음용');
  if (end==='걸어서') {
    [p.x,p.y]=D.FIELD1.spawn; F.updateEscort(.05);
    check(!cargo() && depot()===63 && ledger()===total,'걸어서 귀성');
    continue;
  }
  F.openDungeonFloor(3);
  check(G.canSupply() && G.cartSupply('bag',1)===1 && cargo()===62,'단독 쉼터 보급');
  reopen(); reopen(); p=G.S.p;
  check(p.cls==='peddler' && ledger()===total && cargo()===62 && bag()===1 && G.canSupply(),'저장·재개 장부');
  if (end==='전직') {
    G.switchClass('dual');
    check(!cargo() && !G.canSupply() && ledger()===total,'전직 정산');
    G.switchClass('peddler');
    check(!cargo() && depot()===62 && ledger()===total,'성 밖 재전직 중복 적재 없음');
  } else if (end==='사망') {
    F.hurtPlayer(p.hp+1,foe(.8),true);
    check(p.dead && !cargo() && ledger()===total,'사망 즉시 정산');
    G.respawn(); G.enterCave('cave');
    check(cargo()===62 && ledger()===total,'부활 뒤 다음 원정 한 번');
  } else {
    const added=end==='만석' ? D.DEPOT.cap-G.depotPts() : 0;
    G.depotOf().red+=added;
    check(G.townReturn(),'귀환 시작'); F.updateRecall(2); reopen();
    check(!cargo() && ledger()===total+added && G.depotPts()<=D.DEPOT.cap,'귀환 정산·저장');
    if (added) {
      check(G.S.p.cartOverflow===62 && G.depotTake('red',62)===62 &&
        !G.S.p.cartOverflow && ledger()===total+added,'만석 잔량 다시 찾기');
    }
  }
}
{
  const p=field(); p.inv.red=0; p.hp-=30;
  check(!G.drink('red',true) && cargo()===64,'수레는 물약 버튼으로 음용');
  check(G.cartDrinkStock()===64 && G.drink('red') && !bag() && cargo()===63,'들판 음용');
  check(G.enterCave('cave'),'일반층'); F.openDungeonFloor(5); p.hp--;
  check(cargo() && !G.cartDrinkStock() && !G.drink('red'),'던전 보스 수레 잠금');
  G.exitCave();
  const b=G.curReg().boss; p.cleared[b.needStage]=true; Object.assign(p.bld,b.needBld);
  check(G.startBoss() && !G.cartDrinkStock() && !G.drink('red') && cargo()===63,'지역 보스 수레 잠금');
}
{
  const p=field(), gate=F.castle().gates.east;
  const front=G.startSiege([['goblin',gate.x+1,gate.y]],{side:'east',test:true});
  check(front,'성 방어전 시작');
  [p.x,p.y]=D.FIELD1.spawn; p.hp--; p.inv.red=0; F.updateEscort(.05);
  check(G.drink('red') && cargo()===63,'방어전 성 안 수레 음용');
}
for (const hero of ['knight','peddler']) {
  const p=fresh(1,hero), a=hire('peddler'), total=ledger();
  check(G.guildOrder(0,'escort') && G.enterCave('cave'),'약장수 동행 출발');
  check(cargo()===46 && depot()===0 && a.escortRed===18 && ledger()===total,'조당 한 대·주머니 우선');
  if (hero==='knight') {
    p.inv.red=0; p.hp--; check(!G.drink('red') && cargo()===46,'동행 수레 직접 음용 금지');
    G.switchClass('peddler'); check(!G.escortParty().mission.cart && cargo()===46,'동행에서 주인공으로 장부 인계');
  }
  G.switchClass('lancer'); check(cargo()===46 && !G.cartDrinkStock(),'주인공에서 동행으로 인계');
  G.switchClass('peddler'); F.hurtAlly(a,1e5);
  check(!G.escortParty() && cargo()===46 && depot()===18,'마지막 동행 부상 뒤 주인공 수레');
}
for (const end of ['전직','사망']) {
  const p=field(), m=foe(.65); G.useSkill(); p.hp-=30; G.drink('red');
  F.basicAttack(m); p.atkCd=999;
  check(p.tech.pending && F.fx.some(e=>e.steam),'김과 타격 대기');
  if (end==='전직') G.switchClass('dual'); else F.hurtPlayer(p.hp+100,m,true);
  p.atkCd=999; p.chain=false; const hp=m.hp;
  step(60);
  check(m.hp===hp && !p.tech.pending && !p.tech.brew && !F.fx.some(e=>e.steam),'취소 뒤 지연 피해·김 없음 '+end);
}
{
  fresh(1,'wizard'); G.saveGame();
  const old=G.readSave(); delete old.haul; delete old.cartOverflow;
  localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
  check(G.loadGame() && G.S.p.cls==='wizard' && !G.cartLedger()?.cart,'수레 항목 없는 v16 저장');
}
{
  const p=field(), target=foe(.8); p.target=target;
  for(let n=0;n<3;n++) {
    const hp=target.hp; F.basicAttack(target); p.atkCd=999;
    step(44); check(target.hp<hp && !target.heroPush,'한 마리만 있어도 세 타 명중');
  }
  G.useSkill(); p.hp--; G.drink('red'); const cd=p.skillCd;
  reopen();
  check(G.S.p.tech.brew===19 && close(G.S.p.skillCd,cd),'달인 병과 재사용 시간 저장');
}
{
  fresh(1,'knight'); G.depotOf().red=42; hire('peddler');
  G.guildOrder(0,'escort'); G.enterCave('cave');
  const old=G.readSave(), expected=ledger();
  delete old.guild.parties[0].mission.cart.capacity;
  check(!('haul' in old) && old.guild.parties[0].mission.cart.red===24,'동행 소유 v15 장부');
  localStorage.setItem('red-potion-save-v1',JSON.stringify(old)); G.loadGame();
  check(ledger()===expected && cargo()===24 && !G.cartDrinkStock(),'옛 동행 수레 이어하기');
}
const post=readFile(root+'/js/post.js');
check(post.includes('threshold: .76, neutralThreshold: .92, chromaLow: .23, chromaHigh: .28') &&
  post.includes('mix(neutral, smoothstep(threshold, threshold+.14, bright), chromatic)'),'유채색·무채색 번짐 문턱');
// Evaluate the extractor on original palette entries before blur or color grading.
const tuning=(0,eval)(post.replace('return {begin,present,','return {tuning,begin,present,')+'; RedPotionPost.tuning');
function bloomWeight(rgb) {
  const [r,g,b]=rgb.map(n=>n/255), peak=Math.max(r,g,b);
  const bright=.83*peak+.17*(.21*r+.72*g+.07*b);
  function smooth(a,b,x) { const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); }
  const colored=smooth(tuning.chromaLow,tuning.chromaHigh,peak-Math.min(r,g,b));
  const old=smooth(tuning.threshold,tuning.threshold+.14,bright);
  return [old,(1-colored)*smooth(tuning.neutralThreshold,1,bright)+colored*old];
}
const stone=bloomWeight([225,204,170]);
check(stone[0]>.87 && stone[1]===0,'돌기둥 윗면 추출 제거');
for (const color of [[239,145,62],[255,54,84],[255,242,182],[255,255,255]]) {
  const [old,current]=bloomWeight(color);
  check(close(old,current) && current>.95,'불꽃·보스 예고·섬광 추출 보존 '+color);
}
load(root+'/tools/gfx-engine.js');
const preview=boot('high');
preview.eval("window.gfxPreview=true; PIXEL_ENV.whenReady=()=>Promise.resolve(); localStorage.setItem('red-potion-save-v1','원본')");
for (const name of ['peddlerFight','peddlerSwing']) {
  preview.eval("var ready=false, problem=''; GAME.gfx.demo('"+name+"').then(()=>ready=true,e=>problem=String(e)+' '+e.stack)");
  drainMicrotasks();
  check(preview.eval('ready'),name+' 그리기 '+preview.eval('problem'));
  check(preview.eval("GAME.S.p.cls==='peddler' && GAME.S.p.haul.cart.red===24 && localStorage.getItem('red-potion-save-v1')==='원본'"),'미리보기 저장 격리');
  check(preview.eval(name==='peddlerFight'?'GAME.S.p.tech.brew===19':'GAME.S.p.tech.swings===3'),'미리보기 전투 순간');
}
print('v0.84 통과 · 절구공이 3타·붉은 김·연타·수레 장부·보스 잠금·옛 저장·9직업 해시·빛 문턱·데모 2곳');
