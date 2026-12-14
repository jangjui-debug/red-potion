// game/에서 jsc tools/v141-scale-home.js -- .
const root=arguments[0] || '.', HKEY='red-potion-unlocks-v1';
load(root+'/tools/v202-monster-fixture.js');
function instrumentWalk(src) {
  return src.replace('  window.GAME = {','  window.homeTest={updateWorldPaths,updateRecall,hurtPlayer,gainXp,tickHomeBoss,walkable,finishSummon,tickMireGround,tickMireVenom,addGuildRecruit,guildRecruit,regionProgress,raceIncoming,beastState,racePotion,get map(){return curMapRegion}};\n  window.GAME = {');
}
const shellLoad=load;
globalThis.load=path=>{
  if (path.endsWith('/js/sprites.js')) {
    const create=document.createElement;
    document.createElement=tag=>{
      const el=create(tag);
      if (tag==='button') el.append=label=>{el.textContent=label;};
      if (tag==='canvas') el.toDataURL=()=>'data:,';
      return el;
    };
  }
  return shellLoad(path);
};
load(root+'/tools/v062-engine.js');
globalThis.load=shellLoad;
const G=GAME,F=fightTest,T=homeTest,D=DATA,h=D.HOMELANDS.reed_stilt;
const check=(ok,name)=>{if (!ok) throw Error(name);};
const place=(p,at)=>{[p.x,p.y]=at;};
const at=(p,point)=>p.x===point[0] && p.y===point[1];

localStorage.removeItem=k=>localStorage.data.delete(k);
function roundTrip() {
  const p=G.S.p, pos=[p.x,p.y], origin=[p.originRace,p.originTown], q=JSON.stringify(p.homeland);
  G.saveGame();
  const d=G.readSave();
  check(d.origin.race===h.race && d.origin.town===h.id,'저장 출신');
  check(d.v===16 && D.WORLD_REGIONS[d.regionId] && d.regionId===(p.homeland.active?h.parentRegion:'basin'),'저장 지역');
  const b=G.exportBackup(); G.markBackup(b.at);
  const snapshot=JSON.stringify(G.readSave());
  check(b.code.startsWith('RP1:') && G.loadGame(),'이어하기');
  G.replaceBackup(b.code);
  const loaded=G.S.p;
  check(JSON.stringify(G.readSave())===snapshot && JSON.stringify(loaded.homeland)===q &&
    at(loaded,pos) && loaded.originRace===origin[0] && loaded.originTown===origin[1] && loaded.race===p.race,'백업 왕복');
  return loaded;
}
// v1.29의 시드 131 스냅샷. 난수 스트림과 실제 몬스터 배치를 함께 비교한다.
const nextRandom=rng(131); let randomCalls=0;
Math.random=()=>{randomCalls++;return nextRandom();};
G.newGame('knight','male');

check(randomCalls===2 * firstFieldCount() && G.S.mons.length===firstFieldCount() && firstFieldSnapshot(G.S.mons) && at(G.S.p,D.FIELD1.spawn),'인간 시작 시드');
let monsterHash=2166136261;
for (const ch of JSON.stringify(originalMonsterDefinitions(D.MONSTERS))) monsterHash=Math.imul(monsterHash^ch.charCodeAt(0),16777619);
check((monsterHash>>>0)===3540689066 && Object.keys(D.STEPPE_MONSTERS).length===4 && D.WORLD_REGIONS.steppe.meadow.nests.length>=6,'본편·대초원 원본');
Math.random=rng(131);
check(Object.keys(h.monsters).every(id=>!(id in D.MONSTERS)),'고향 마물 원본 분리');
check(!G.startRaceUnlocked('scalefolk'),'빈 저장 잠금');
const nodes=id=>document.getElementById(id);
const options=nodes('pick-options');
for (const el of [options,nodes('classes')]) el.appendChild=child=>el.children.push(child);
Object.defineProperty(options,'textContent',{set(){this.children.length=0;}});
document.querySelectorAll=()=>[];
globalThis.Option=class {};
globalThis.WORLD_MAP={prepare:()=>Promise.resolve(),draw:noop};
globalThis.requestAnimationFrame=noop;
nodes('world-select').add=nodes('pick-title').focus=nodes('world-close').focus=nodes('world-open').focus=nodes('skill-book').showModal=noop;
(0,eval)(readFile(root+'/js/ui.js').replace('  return ui;', '  ui.compare=compareTable; return ui;')); UI.init();
const pick=label=>options.children.find(b=>b.textContent===label);
const liveUI=UI;
check(options.children.length===6 && pick('인간') && !pick('인간').disabled &&
  options.children.filter(b=>b.disabled && b.textContent.endsWith(' · 잠김')).length===5 &&
  pick('비늘족 · 잠김')?.disabled,'빈 저장 시작 화면');
globalThis.UI=new Proxy({},{get:()=>noop});
G.newGame('knight');
let p=G.S.p;
G.unlockStage(2,true);
function winSouth(key) {
  check(G.enterCave(key),'남쪽 던전 입장 '+key);
  F.openDungeonFloor(DUNGEON.definitions[key].floors);
  F.killMon(G.S.cave.fight.m); G.exitCave();
}
function winSlime() {
  const req=G.curReg().boss;
  p.cleared[req.needStage]=true; Object.assign(p.bld,req.needBld);
  check(G.startBoss(),'늪의 왕 도전'); F.killMon(G.S.boss.m); G.update(.01);
}
winSouth('den'); winSouth('watch');
T.guildRecruit(0);
check(!G.startRaceUnlocked(h.race) && !G.guildOf().met.scalefolk,'남쪽 두 보스만 처치');
winSlime();
T.guildRecruit(0);
check(JSON.parse(localStorage.getItem(HKEY)).races.scalefolk && p.regions.swamp.open && G.guildOf().met.scalefolk,'늪의 왕 마지막 격파 · 첫 방문');
for (let v=1;v<=15;v++) {
  const record=T.regionProgress({v,prog:{1:{bossWin:true}},dungeons:{den:{wins:1},watch:{wins:3}}}).swamp;
  check(record.open && record.bossFirst,'과거 남쪽 승리 기록 v'+v);
}
for (const region of ['plateau','steppe','waste']) p.regions[region].bossFirst=true;
const totals={},guild=G.guildOf();
for (let i=0;i<4000;i++) {
  let calls=0;
  T.addGuildRecruit(guild,0,()=>++calls===5 ? (i+.5)/4000/400 : .5);
  const race=guild.recruits.pop().race;
  totals[race]=(totals[race] || 0)+1;
  check(calls===5,'모집 난수 횟수');
}
check(totals.human===1200 && ['orc','beastfolk','dwarf','scalefolk'].every(k=>totals[k]===700),'인간 30%와 네 종족 균등 모집');
const visitor=guild.recruits.find(a=>a.race===h.race);
T.gainXp(D.XP_NEXT[p.lv-1]);
p.gold=10000;
check(visitor && G.guildHire(visitor.id),'첫 비늘족 방문자 고용');
check(liveUI.compare(guild,[]).includes('race-mark scale'),'길드 비교표 비늘 문양');
place(p,D.FIELD1.spawn);
check(G.guildAssign(0,visitor.id) && G.guildOrder(0,'escort'),'비늘족 대원 동행');
const member=G.guildMembers(G.escortParty())[0];
const enemy=G.S.mons.find(m=>!m.dead);
place(member,[enemy.x+.5,enemy.y]); enemy.hp=enemy.max=500;
T.racePotion(member,4,[Object.assign(enemy,{target:member,asleep:false})]);
F.guildAttack(member,[enemy],0,false,false,null,0,enemy);
if (member.cls==='wizard') {
  G.S.t+=.4;
  F.guildAttack(member,[enemy],0,false,false,null,0,enemy);
}
check(enemy.mireVenom?.stacks===2,'동행 대원의 강화 평타');
check(G.mixLotusSeed() && G.startBoss(),'본성 배합과 늪의 왕 재도전');
p.hp-=5; p.inv.red++; member.mireDot={left:3}; T.beastState(member).coldStacks=4;
check(G.drink('red') && !member.mireDot && !T.beastState(member).coldStacks && p.lotusClearUntil===G.S.t+4,'늪의 왕 전장 동행 전량 정화');
G.newGame('peddler','male',{race:'scalefolk'});
p=G.S.p;
check(p.originRace===h.race && p.originTown===h.id && p.guide.skipped && p.depot.red===80 && p.depot.orange===6,'약장수 출신과 창고');
p.gold=10000; p.inv.jelly=100;
const stock=p.depot.red;
G.updateWell(3600); check(!G.canUpgradeWell() && p.depot.red===stock,'고향 우물 격리');
for (let i=0;i<2;i++) {
  place(p,h.trial.gate); G.update(.01);
  check(p.haul.cart?.red>0,'고향 출정 적재');
  place(p,h.spawn); G.update(.01);
  check(p.haul.cartHome==='ready' && !p.haul.cart,'고향 수레 반납');
}
G.newGame('knight','male',{race:'scalefolk',guide:true}); p=G.S.p;
check(p.originRace===h.race && p.race===h.race && p.originTown===h.id && p.guide.skipped &&
  p.depot.red===80 && p.depot.orange===6 && at(p,h.spawn) && G.atEscortCamp() && G.tiles.length===36 &&
  T.map==='home:'+h.id && G.S.steppePacks.length===3,'비늘족 첫 출발');
for (const [x0,y0,x1,y1] of h.canals) for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++)
  check(G.tiles[y][x]==='water' && !T.walkable(x+.5,y+.5),'수로 차단');
for (let y=16;y<=20;y++) for (let x=26;x<=29;x++) check(T.walkable(x+.5,y+.5) && (x!==27 || G.tiles[y][x]==='dirt'),'장대다리 통행');
place(p,h.parentLink.homeAt); T.updateWorldPaths(); check(p.homeland.active && !G.lotusSeedOpen() && !G.mixLotusSeed() && !G.canCoach('basin'),'북쪽 물길 잠금');
check(G.townReturn(),'귀환 시작'); T.updateRecall(2); check(at(p,h.spawn),'귀환 도착');
p.dead=true; G.respawn(); check(!p.dead && at(p,h.spawn),'고향 부활');
place(p,[14.23456,18.12345]); p=roundTrip();
let stores=G.depotOf().red+p.inv.red;
for (const m of G.S.mons.slice(0,h.cull.count)) F.killMon(m);
check(p.homeland.quest==='trial' && p.homeland.kills===12 && p.gold===90 && G.depotOf().red+p.inv.red===stores+30,'열두 마리 의뢰');
place(p,h.trial.gate); T.updateWorldPaths(); check(!G.S.homeBoss,'Lv4 시련 잠금');
// 실제 처치 보상으로 다음 레벨에 닿는지 검사한다.
function huntToLevel(level) {
  for (let wave=0;wave<20 && p.lv<level;wave++) {
    for (const m of G.S.mons) {
      if (m.dead) { m.respawnT=0; F.updateMon(m,.05); }
      if (!m.dead) F.killMon(m);
      if (p.lv>=level) break;
    }
  }
  check(p.lv>=level,'고향 사냥으로 Lv'+level+' 달성');
}
huntToLevel(h.trial.level);
T.updateWorldPaths(); let boss=G.S.homeBoss;
check(boss?.d.name===h.trial.name,'수문 시련 시작');
place(p,[boss.x-1,boss.y]); T.tickHomeBoss(boss,.05);
check(boss.warning.at-G.S.t===1.5 && !boss.warning.line,'원형 예고');
for (let i=0;i<4;i++) T.raceIncoming(p,boss,1);
p.hp=p.maxhp; const before=p.hp; G.S.t+=1.5; T.tickHomeBoss(boss,.05);
check(before>p.hp && before-p.hp<=Math.floor(p.maxhp*.12),'내려찍기 피해 상한');
boss.hp=boss.max/2; G.S.t+=2; T.tickHomeBoss(boss,.05);
check(G.S.mons.filter(m=>m.trialAdd && m.kind==='mireSlime').length===2 && boss.warning.line && boss.warning.at-G.S.t===1.5,'호위 둘과 돌진 예고');
const pool=G.S.mireHazards.find(h=>h.until);
check(pool?.r===1.8 && pool.until===G.S.t+1,'내려찍기 진흙 웅덩이 3초');
T.tickMireGround(p); check(p.mireDot?.left===3,'웅덩이 오염');
const lane=boss.warning, prior=p.hp;
G.S.t=lane.at; T.tickHomeBoss(boss,.05);
check(at(boss,[lane.x+lane.dx*lane.length,lane.y+lane.dy*lane.length]) &&
  prior>p.hp && prior-p.hp<=Math.floor(p.maxhp*.12),'직선 돌진과 피해 상한');
const poolHp=p.hp; T.tickMireGround(p);
check(p.hp===poolHp-2 && !G.S.mireHazards.includes(pool),'웅덩이 만료 뒤 진흙 지속 피해');
const gold=p.gold; F.killMon(boss);
check(p.homeland.trialWon && p.gold===gold+120,'첫 승리 보상');
huntToLevel(h.join.minLv);
check(p.lv===5 && G.completeHomeland() && !G.completeHomeland() && p.tokens===14 && p.cleared.slice(1,6).every(Boolean) &&
  p.raid5 && G.S.stage===2 && G.guildOf().met.scalefolk && at(p,D.FIELD1.spawn) && G.mixLotusSeed(),'본성 합류');
p=roundTrip();
check(p.up.lotusSeed && !p.regions.swamp.open,'출신 배합제 저장');
check(G.mixLotusSeed() && !p.up.lotusSeed && G.mixLotusSeed(),'배합 빼기와 다시 섞기');
check(G.changeRace('human') && p.originRace===h.race && p.originTown===h.id && G.takeCoachHomeland(h.id),'인간 변신과 귀향');
const homeFoe=G.S.mons[0];
place(p,[homeFoe.x+.4,homeFoe.y]); homeFoe.target=p; homeFoe.asleep=false;
p.hp-=10;
p.mireDot={left:3,tickAt:G.S.t+1,dmg:2}; T.beastState(p).coldStacks=4;
check(G.drink('red') && p.lotusClearUntil===G.S.t+4 && !p.mireDot && !T.beastState(p).coldStacks,'연꽃 씨 정화');
const incoming=state=>{
  G.S.t+=.05; p.hp=p.maxhp;
  T.hurtPlayer(10,{state,x:p.x+1,y:p.y,d:{range:1}});
  return p.maxhp-p.hp;
};
check(incoming('chase')===10 && incoming('charging')===Math.round(10*.85),'일반 타격과 돌진 15% 경감');
const poisonHp=p.hp; T.hurtPlayer(2,null,true);
check(Math.abs(poisonHp-p.hp-Math.round(2*.85))<1e-8,'연꽃 씨 진흙 피해 15% 경감');
G.S.t=p.lotusClearUntil; check(incoming('charging')===10,'연꽃 씨 효과 만료');
place(p,h.npcs.elder.at); p.lv=8;
const {weapon,armor}=p.mats;
check(G.claimHomelandMilestone() && !G.claimHomelandMilestone() && p.mats.weapon===weapon+1,'Lv8 이정표');
p.lv=12; check(G.claimHomelandMilestone() && !G.claimHomelandMilestone() && p.mats.armor===armor+1,'Lv12 이정표');
const now=Date.now;
check(Math.abs(p.raceReadyAt-now()-300000)<5000,'5분 대기');
Date.now=()=>p.raceReadyAt-1;
check(!G.changeRace(h.race),'종족 대기시간');
Date.now=()=>p.raceReadyAt;
check(G.changeRace(h.race) && G.takeCoach('basin') && T.map===1,'태생 복귀와 본성 역마차');
Date.now=now;
G.newGame('mage'); p=G.S.p;
check(G.startRaceUnlocked('scalefolk') && !G.canCoachHomeland(h.id),'새 판 해금 유지 · 미방문');
G.unlockStage(2,true);
winSlime(); winSouth('den');
T.guildRecruit(0);
check(!p.regions.swamp.open && G.guildOf().met.scalefolk,'늑대 굴과 늪의 왕만 처치 시 길드 방문');
winSouth('watch'); check(p.regions.swamp.open,'감시탑 마지막 처치');
winSouth('cave'); winSouth('lookout');
place(p,D.WORLD_REGIONS.basin.links.find(o=>o.to==='steppe').at); T.updateWorldPaths();
place(p,h.parentLink.viaAt); T.updateWorldPaths(); check(T.map==='steppe','야영지 발견 전 나루터 잠금');
place(p,D.WORLD_REGIONS.steppe.camp); T.updateWorldPaths();
place(p,h.parentLink.viaAt); T.updateWorldPaths();
check(p.homelands[h.id].visited && p.homeland.done && !G.homelandGoal(),'인간 도보 방문');
p.lv=7; const old=[p.xp,p.gold,G.drops.length]; F.killMon(G.S.mons[0]);
check(old.join()===[p.xp,p.gold,G.drops.length].join(),'고레벨 보상 차단');
place(p,h.camp); T.updateWorldPaths(); place(p,h.parentLink.homeAt); T.updateWorldPaths();
check(T.map==='steppe' && at(p,h.parentLink.viaAt) && T.walkable(p.x,p.y),'대초원 남쪽 나루터 복귀');
place(p,D.WORLD_REGIONS.steppe.camp); check(G.canCoachHomeland(h.id),'방문자 역마차');
// 시작 화면을 다시 열어 계정 해금 단추와 선택 경로까지 검사한다.
globalThis.UI=liveUI; liveUI.toggleWorldMap();
nodes('world-select').value='swamp'; nodes('world-select').onchange();
const coach=nodes('world-home');
check(!coach.hidden && coach.textContent==='갈대장대 마을로 역마차','세계지도 귀향 단추');
coach.onclick(); check(T.map==='home:'+h.id,'세계지도 역마차 도착');
nodes('again').onclick();
check(pick('비늘족 · 갈대장대 마을') && !pick('비늘족 · 갈대장대 마을').disabled,'해금된 시작 단추');
pick('비늘족 · 갈대장대 마을').onclick();pick('남성').onclick();pick('근거리').onclick();
check(nodes('pick-path').textContent==='비늘족 › 남성 › 근거리','선택 경로');
nodes('classes').children.find(b=>b.dataset.cls==='knight').onclick();
check(G.S.p.race==='scalefolk' && at(G.S.p,h.spawn),'화면에서 비늘족 시작');
p=G.S.p;
const foe=G.S.mons[0], other=G.S.mons[1], state=T.beastState(p);
place(p,[18,18]); place(foe,[20,18]); place(other,[20.01,18]);
for (const m of [foe,other]) Object.assign(m,{target:p,asleep:false});
const close=(a,b)=>Math.abs(a-b)<1e-8;
p.hp=p.maxhp;
for (let i=1;i<=5;i++) check(close(T.raceIncoming(p,foe,10),10*(1+.06*Math.min(i,4))),'냉혈 누적');
p.hp=p.maxhp*.5; check(close(T.raceIncoming(p,foe,10),10.6),'반피 상한');
const melee=()=>F.hurtMon(foe,1,{ref:p,primary:true,swing:{...F.newSwing(),basic:true,raceTarget:foe}});
foe.hp=foe.max=500;
const burst=Math.max(1,Math.round(D.dmg(G.sharpenedAttack(p),1,1,Math.floor(foe.d.def*.5))*.32));
for (let i=1;i<=4;i++) { melee(); check(foe.mireVenom.stacks===i,'평타 독 중첩'); }
const pre=foe.hp; G.S.t++; T.tickMireVenom(foe); check(foe.hp===pre-8,'초당 중첩당 2 피해');
melee(); check(!foe.mireVenom.stacks && foe.hp===pre-9-burst,'다섯 번째 평타 독 폭발');
melee(); melee();
T.racePotion(p,10,[foe]); check(state.coldStacks===2 && state.venomBoost===2,'회복병 두 칸 세척과 강화');
melee(); check(foe.mireVenom.stacks===4 && state.venomBoost===1,'첫 강화');
melee(); check(foe.mireVenom.stacks===0 && other.mireVenom?.stacks===2 && !state.venomBoost,'둘째 강화와 전이');
T.racePotion(p,10,[foe]); check(!state.venomBoost,'재발동 대기');
const slime=G.S.mons.find(m=>m.kind==='mireSlime');
place(slime,[18,18]); F.killMon(slime); const pop=G.S.mireHazards.at(-1);
check(close(pop.at,G.S.t+.8) && pop.r===1.3,'진흙 방울 예고');
G.S.t=pop.at; p.mireImmuneUntil=0; T.tickMireGround(p);
const hp=p.hp; G.S.t++; T.tickMireGround(p);
check(p.mireDot?.left===2 && p.hp===hp-2,'진흙 방울 지속 피해');
T.racePotion(p,3,[]); check(!p.mireDot && p.mireImmuneUntil===G.S.t+1.5,'전투 밖 회복병 세척');
G.S.mireHazards.push({x:p.x,y:p.y,r:1.8,until:G.S.t+3,dot:2});
G.S.t+=1.49; T.tickMireGround(p); check(!p.mireDot,'세척 직후 재오염 방지');
G.S.t+=.02; T.tickMireGround(p); check(p.mireDot?.left===3,'면역 종료 뒤 재오염');
globalThis.UI=new Proxy({},{get:()=>noop});
G.newGame('mage','male',{race:h.race}); p=G.S.p; place(p,[18,18]);
const target=G.S.mons[0]; place(target,[18.5,18]); target.hp=target.max=500;
T.finishSummon(); const sk=G.S.skels[0];
G.S.skels=[sk]; sk.rise=sk.atkCd=0; sk.target=target; place(sk,[18,18]);
G.update(.01); check(!target.mireVenom,'해골 첫 타');
sk.atkCd=0; G.update(.01); check(target.mireVenom?.stacks===1,'해골 두 번째 타격');
print('v1.41 출발·의뢰·시련·합류·귀향·이정표·전투·v16/RP1 통과');

// 각 사냥터에서 열 마리를 잡고 시련에서는 보스를 쓰러뜨릴 때까지 같은 엔진을 진행한다.
// 압박은 balance-sim과 같은 단위(초당 실제 피격량 / 홀드 물약의 초당 회복량)로 잰다.
function sample(cls,zone,seed,deadline) {
  Math.random=rng(seed); G.newGame(cls,'male',{race:h.race});
  const s=G.S,p=s.p,trial=zone===3,lv=zone+1,dt=.05;
  check(p.originTown===h.id && p.race===h.race,'비늘족 전투 표본 출신');
  if (lv>1) T.gainXp(D.XP_NEXT.slice(0,lv-1).reduce((a,b)=>a+b,0));
  G.depotTake('red','slow');
  let targetBoss;
  if (trial) {
    p.homeland.quest='trial'; place(p,h.trial.gate);
    T.updateWorldPaths(); targetBoss=s.homeBoss;
  } else place(p,h.nests[zone].at);
  let hp=p.hp,damage=0,peak=0,held=null;
  Object.defineProperty(p,'hp',{configurable:true,get:()=>hp,set(value){
    if (value<hp) {damage+=hp-value; peak=Math.max(peak,(hp-value)/p.maxhp);}
    hp=value;
  }});
  const initial=p.kills;
  const clear=()=>trial ? p.homeland.trialWon : p.kills-initial>=10;
  while (!p.dead && !clear() && s.t<160) {
    if (Date.now()>=deadline) throw Error('50판 측정 2분 초과');
    const foes=trial ? [targetBoss] : s.steppePacks[zone].members;
    if (!p.target || p.target.dead) p.target=foes.filter(m=>!m.dead)
      .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0] || null;
    if (p.target && !p.skillCd) G.useSkill();
    const next=potionResponse(p,held);
    if (next!==held) {held=next;G.holdPotion(held);}
    G.update(dt);
  }
  G.holdPotion(null);
  const interval=Math.ceil(D.STR.hold.every/dt-1e-9)*dt;
  return {cls,zone,seed,clear:clear(),dead:p.dead,peak:100*peak,pressure:100*damage*interval/(s.t*G.potHeal('red'))};
}
function sampleAll(argumentsForHome) {
  const results=[], started=Date.now();
  const full=Array.from(argumentsForHome).includes('--full');
  const classes=full ? ['knight','dual','peddler','thrower','mage'] : ['dual', 'thrower'];
  for (const cls of classes) {
    for (let zone=0;zone<4;zone++) for (let seed=1;seed<=(full ? (zone===3?4:2) : 1);seed++) {
      const row=sample(cls,zone,seed,started+120000);results.push(row);
      print(JSON.stringify(row));
    }
  }
  const failed=results.filter(r=>{
    const melee=['knight','dual','lancer','berserker','peddler'].includes(r.cls);
    const [low,high]=r.zone===3 ? (melee?[48,78]:[28,65]) : (melee?[35,58]:[18,48]);
    return !r.clear || r.dead || r.peak>12.000001 || !(r.pressure>=low && r.pressure<=high);
  });
  check(results.length===(full?50:8) && Date.now()-started<120000,'전투 표본 수·시간');
  check(!failed.length,'고향 목표 미달 '+JSON.stringify(failed));
  print(results.length+'판 완주·압박·단발 통과');
}
if (!Array.from(arguments).includes('--flow-only')) sampleAll(arguments);
