// game/에서 jsc tools/v093-steppe-boss.js -- .
const root=arguments[0] || '.';
function instrumentWalk(source) {
  return source.replace('  window.GAME = {','  window.chiefTest={buildGrid,hurtPlayer,updateWorldPaths,updateChiefAdd,addGuildRecruit,beastState,raceIncoming};\n  window.GAME = {');
}
load(root+'/tools/v062-engine.js');
const G=GAME, F=fightTest, T=chiefTest, B=DATA.STEPPE_CHIEF, H=DATA.RACES.human, dt=.05;
const check=(ok,message)=>{if(!ok) throw Error(message);};
const close=(a,b)=>Math.abs(a-b)<1e-6;
Math.random=rng(93);
G.newGame('lancer'); G.unlockStage(2,true);
const p=G.S.p, g=G.guildOf();
check(p.race==='human' && !G.changeRace('beastfolk'),'새 게임과 잠긴 수인');
p.lv=15; p.def=0; p.chain=p.autoPot=false;
Object.assign(p.regions.steppe,{open:true,arrived:true,campFound:true}); g.met.beastfolk=true;
function visits(unlocked) {
  g.level=3; let beasts=0; const grades=new Set();
  const rand=rng(935);
  for (let i=0;i<8000;i++) {
    T.addGuildRecruit(g,0,rand); const a=g.recruits.pop();
    if (a.race==='beastfolk') { beasts++; grades.add(a.grade); }
  }
  check(Math.abs(beasts/8000-(unlocked?.25:.15))<.015,'방문 비율');
  check(grades.has('normal') && (unlocked ? grades.has('elite') && grades.has('hero') : grades.size===1),'방문 등급');
}
visits(false);
check(G.takeCoach('steppe'),'야영지 이동');
function enter() {
  [p.x,p.y]=B.gate; T.updateWorldPaths();
  check(G.S.steppeFight && !G.S.cave && !G.S.boss,'동쪽 들판 전장');
  return G.S.steppeFight;
}
const f=enter(), m=f.m;
check(!G.townReturn() && !G.cartDrinkStock(),'전장 귀환·수레 직접 음용 금지');
p.hp=p.maxhp=200;
function step() { G.S.t+=dt; F.updateMon(m,dt); }
function until(test) {
  for(let i=0;i<250 && !test();i++) step();
  check(test(),'단계 또는 돌진 시간 초과');
}
f.next=0; step();
let a=f.action, l=a.lane;
check(a.type==='return' && l.length>7 && a.remaining===a.warn,'긴 예고 띠');
p.x=m.x+1.7*l.dx;p.y=m.y+1.7*l.dy; T.buildGrid();
F.lanceImpact(p,m,true,F.newSwing());
check(m.state==='chargeWind' && f.action===a,'창으로 족장 예고를 끊지 못함');
const hp=p.hp;
until(()=>a.remaining<=dt+1e-8);
check(p.hp===hp,'예고 동안 무피해');
until(()=>m.state==='charging');
F.lanceImpact(p,m,true,F.newSwing());
check(m.state==='charging','달리는 족장 유지');
until(()=>a.back);
const first=hp-p.hp;
check(first>0 && first<=24 && close(a.lane.dx,-l.dx) && a.remaining>0,'왕복 첫 타격과 돌아서는 예고');
until(()=>!f.action);
check(close(hp-p.hp,2*first),'귀로에서 별도 한 타격');
function phase(index,fraction) {
  m.hp=m.max*fraction; step();
  check(f.phase===index && close(f.roar,.6) && !f.action,'70%·35% 포효 시작');
  const hp=p.hp;
  for(let i=0;i<12;i++) step();
  check(!f.action && p.hp===hp && Math.abs(f.roar)<1e-8,'포효 0.6초 무피해');
  until(()=>f.action?.lane);
}
phase(1,.70);
check(f.adds.length===3 && f.pattern.id==='뿔피리','두 번째 단계 충원');
const calf=f.adds[1];
T.updateChiefAdd(calf,.05);
check(calf.state!=='chargeWind','족장과 엇박자 대기');
T.updateChiefAdd(calf,1.3);
const oldX=p.x,oldY=p.y;
for(const state of ['chargeWind','charging']) {
  Object.assign(calf,{state,hp:2000});p.x=calf.x+1.7;p.y=calf.y;
  T.buildGrid(); F.lanceImpact(p,calf,true,F.newSwing());
  check(calf.state==='chase' && calf.chargeCd===calf.d.charge.cd,'창으로 들소 '+state+' 끊기');
}
p.x=oldX;p.y=oldY;
G.S.t+=dt;const prior=p.hp;
for(const o of [m,...f.adds]) T.hurtPlayer(999,o);
check(prior-p.hp===Math.floor(p.maxhp*.12),'같은 프레임 본체와 세 들소 총 피해 12%');
p.hp=p.maxhp; until(()=>!f.pattern);
phase(2,.35);
check(f.adds.length===4 && f.pattern.id==='쌍돌진','세 번째 단계 충원');
l=f.action.lane;
for(const o of f.adds) check(close(l.dx*o.muster.dir.x+l.dy*o.muster.dir.y,0),'십자 돌진 방향');
until(()=>!f.pattern);
check(close(f.next-f.age,B.interval*.75),'세 번째 단계 간격');
const before=p.gold; F.killMon(f.adds[1]);check(p.gold===before,'부하 보상 없음');
// v2.19 단계마다 무늬가 둘이라(쌍돌진·짓밟기 연타) 다음 쌍돌진에서 보충을 본다.
p.hp=p.maxhp; f.next=0; until(()=>{p.hp=p.maxhp;return f.pattern?.id==='쌍돌진';});
check(G.S.mons.filter(o=>o.chiefAdd && !o.dead).length===4,'죽은 자리만 보충');
const xp=p.xp; F.killMon(m);
check(!G.S.steppeFight && p.regions.steppe.bossFirst && !p.bossWinCur && p.xp-xp===B.reward.xp &&
  p.gold-before===B.reward.gold && !G.S.mons.some(o=>o.chiefAdd) && G.S.mons.some(o=>o.steppeNest),'첫 처치 장부와 평상 들판 복원');
visits(true);
check(!G.changeRace('beastfolk'),'들판에서 변경 금지');
const receipt=G.readSave();check(receipt.regions.steppe.bossFirst,'첫 승리 저장');
const again=enter(), gold=p.gold;
F.killMon(again.m);check(p.gold-gold===Math.floor(B.reward.gold*.5) &&
 G.S.log.filter(e=>e.msg.includes('수인 정식 해금')).length===1,'재도전 절반 보상·해금 한 번');
[p.x,p.y]=DATA.WORLD_REGIONS.steppe.camp;check(G.takeCoach('basin'),'본성 귀환');
const clock=Date.now; let now=clock();Date.now=()=>now;
p.maxhp=p.c.base.hp+p.c.grow.hp*(p.lv-1);
p.hp=p.maxhp*.375;
p.skillCd=2; p.skill2Cd=3; p.inv.orange=7;
const ledger=()=>JSON.stringify([G.S.p.gold,G.S.p.inv,G.depotOf(),G.cartLedger(),G.S.p.gear,G.S.p.cls,G.S.p.lv,G.S.p.skillCd,G.S.p.skill2Cd,G.S.p.tech]);
const record=ledger(), ratio=p.hp/p.maxhp, capacity=G.carryMax();
const foe=G.S.mons[0];Object.assign(foe,{x:p.x+.5,y:p.y,target:p,asleep:false});p.target=foe;
check(!G.changeRace('beastfolk'),'본성 교전 차단');foe.target=p.target=null;
check(G.changeRace('beastfolk') && p.race==='beastfolk' && ledger()===record && close(p.hp/p.maxhp,ratio) &&
 capacity-G.carryMax()===4,'무료 변경·체력 비율·무게·장부');
const at=p.raceReadyAt, saved=G.readSave();check(at===now+300000 && saved.race==='beastfolk','5분 실시간 대기');
check(G.loadGame() && G.S.p.race==='beastfolk' && G.S.p.raceReadyAt===at && close(G.S.p.hp/G.S.p.maxhp,ratio) && !G.changeRace('human'),'저장 뒤 재사용 대기');
now=at-1;check(!G.changeRace('human'),'대기 마지막 1ms');
now=at;check(G.changeRace('human') && G.carryMax()===capacity,'만료 뒤 인간 복귀');
check(!G.changeRace('elf'),'미구현 종족 금지');
delete saved.race;delete saved.raceReadyAt;
localStorage.setItem('red-potion-save-v1',JSON.stringify(saved));
check(G.loadGame() && G.S.p.race==='human' && !G.S.p.raceReadyAt,'옛 저장 기본값');Date.now=clock;
check(H.skill.bonus===.08 && H.strength.text.includes('18병') && H.strength.text.includes('+4') && H.skill.text.includes('5병') &&
 H.skill.text.includes('+'+Math.round(100*H.skill.bonus)+'%') && G.escortPocket({race:'human'})===18 &&
 G.escortPocket({race:'beastfolk'})===14,'화면 문구와 실제 주머니');
{
  const q=G.S.p; q.regions.steppe.open=q.regions.steppe.arrived=q.regions.steppe.campFound=true;
  G.takeCoach('steppe'); [q.x,q.y]=[36,30];
  const foe=G.S.steppePacks[0].members[0];Object.assign(foe,{x:q.x+1,y:q.y,hp:2000,max:2000,target:q,asleep:false});
  q.inv.red=10; const hit=()=>F.hurtMon(foe,100,{ref:q,swing:{...F.newSwing(),basic:true,raceTarget:foe}});
  // v1.14 간격을 채운 실제 다섯 병만 종족 충전에 센다.
  for(let i=1;i<=5;i++){ G.S.t+=DATA.POTIONS.red.minGap; q.hp-=10; G.drink('red');check(T.beastState(q).left===+(i===5),'다섯 번째 실회복에 충전'); }
  const before=foe.hp;hit();hit();
  check(before-foe.hp===200+Math.round(100*H.skill.bonus),'약기운 평타 한 번만');
}
{
  const race=DATA.RACES.beastfolk, a={race:race.id,max:100,hp:56};
  check(race.strength.step===.035 && race.strength.cap===.11 && race.skill.hits===2 &&
    race.skill.share===.16 && race.skill.cooldown===4,'수인 확정 연타와 덧타');
  const m={}, n={};
  check(T.raceIncoming(a,m,10)===12.6 && T.raceIncoming(a,m,10)===10,'새 상대 첫 타격 26%');
  a.hp=55;
  check(T.raceIncoming(a,n,10)===10.3 && T.raceIncoming(a,n,10)===10,'체력 55% 이하 첫 타격 3%');
  const env=createGlobalObject(); env.root=root;
  env.eval(`load(root+'/tools/party-engine.js'); const p=fresh(3,'peddler',15);
    p.regions.steppe.bossFirst=true; const home=[p.x,p.y]; outside(p);
    G.update(.05);Object.assign(p,{x:home[0],y:home[1]});
    const count=()=>JSON.stringify([G.cartLedger(),G.depotOf(),p.inv,p.gold,p.tech,p.gear]);
    const receipt=count();check(G.cartLedger()?.cart.red>0 && G.changeRace('beastfolk') && receipt===count(),'실은 수레 장부');`);
}
load(root+'/tools/gfx-engine.js');
for(const size of [640,800]) for(const scene of ['steppeBoss','steppeBoss2','raceScreen','guildBeastfolk','beastfolk']) {
  const env=boot('high',true,false,root);
  env.scene=scene;env.width=size;
  env.eval(`
    window.innerWidth=width;window.innerHeight=360;window.gfxPreview=true;
    PIXEL_ENV.whenReady=()=>Promise.resolve();document.querySelectorAll=()=>[];
    var controls=UI, done=false, error='', inks=[];
    (0,eval)(readFile(root+'/js/ui.js').replace('  return ui;', '  ui.testGuildClick=guildClick; return ui;')); var real=UI; window.UI=controls;
    controls.openShop=(...args)=>real.openShop(...args);
    canvasProbe=(ctx,method)=>{if(method==='fillRect'||method==='fill') inks.push(ctx.fillStyle);};
    GAME.gfx.demo(scene).then(()=>done=true,e=>error=String(e)+' '+e.stack);
  `);
  drainMicrotasks();check(env.eval('done'),scene+' '+env.eval('error'));
  if(scene==='guildBeastfolk') {
    env.eval(`var removed=[];document.querySelectorAll=sel=>sel.split(',').map(id=>({remove(){removed.push(id);}}));
      (0,eval)(readFile(root+'/js/pad.js'));`);
    check(env.eval("removed.join() === '#vpad,#vbtns,#vtoggle'"),'시연의 복제 패드 정리');
  }
  if(scene==='guildBeastfolk') check(env.eval(`(()=>{const html=document.getElementById('guild-info').innerHTML;
    const section=html.match(/<section class="guild-race">([\\s\\S]*?)<\\/section>/);
    return html.includes('page-race') && (section?.[1].match(/<div/g)||[]).length===3;})()`),'종족 쪽의 세 줄');
  if(scene==='raceScreen') check(env.eval(`(()=>{const html=document.getElementById('guild-wide').innerHTML;
    return (html.match(/data-guild="racePick:/g)||[]).length===6 && html.includes('raceChange:beastfolk') && html.includes('앞선 발');})()`),'여섯 카드와 변경 버튼');
  if(scene==='raceScreen') check(env.eval(`(()=>{
    const click=guild=>real.testGuildClick({target:{closest:()=>({dataset:{guild}})}});
    click('view:facilities');
    if (!document.getElementById('guild-wide').innerHTML.includes('view:races')) return false;
    click('view:races');click('racePick:beastfolk');click('raceChange:beastfolk');
    return GAME.S.p.race==='beastfolk' && document.getElementById('guild-wide').innerHTML.includes('다시 변경까지');
  })()`),'길드 시설에서 카드 선택·실제 변경·대기 표시');
  if(scene.startsWith('steppeBoss')) check(env.eval(`(()=>{const f=GAME.S.steppeFight;return f.action.lane && f.adds.length===(scene==='steppeBoss'?0:3) &&
    inks.indexOf(DATA.RACES.human.mark.color)>=0 && Math.max(inks.indexOf('#e5a53957'),inks.indexOf('#ffbe4814'))>inks.indexOf(DATA.RACES.human.mark.color);})()`),'실제 전장 예고가 발밑 문양 위');
  if(scene==='beastfolk') check(env.eval("new Set(GAME.guildMembers(GAME.escortParty()).map(a=>a.race)).size===2"),'두 종족 나란히');
}
print('v0.93 족장·왕복·뿔피리·십자·피해 한도·창 저지·해금·재도전·종족 변경·저장·다섯 시연 통과');
