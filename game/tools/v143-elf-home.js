// game/에서 jsc tools/v143-elf-home.js -- .
const root=arguments[0] || '.', HKEY='red-potion-unlocks-v1';
load(root+'/tools/v202-monster-fixture.js');
function instrumentWalk(src) {
  return src.replace('  window.GAME = {','  window.homeTest={updateWorldPaths,updateRecall,hurtPlayer,gainXp,tickHomeBoss,walkable,finishSummon,effAspd,addGuildRecruit,guildRecruit,regionProgress,raceIncoming,beastState,racePotion,get map(){return curMapRegion}};\n  window.GAME = {');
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
const G=GAME,F=fightTest,T=homeTest,D=DATA,h=D.HOMELANDS.frost_bough;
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
check(!G.startRaceUnlocked('elf'),'빈 저장 잠금');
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
  pick('요정 · 잠김')?.disabled,'빈 저장 시작 화면');
globalThis.UI=new Proxy({},{get:()=>noop});
G.newGame('knight');
let p=G.S.p;
G.unlockStage(2,true);
function winDungeon(key) {
  check(G.enterCave(key),'던전 입장 '+key);
  F.openDungeonFloor(DUNGEON.definitions[key].floors);
  F.killMon(G.S.cave.fight.m); G.exitCave();
}
function enterPlateau() {
  p.bossWin1=true;
  check(G.enterPass(true),'바람 고개');
  p.x=D.PASS.rect.x0+D.PASS.rect.w-.6; G.update(.05);
  check(T.map===2,'잿빛 고원 도착');
}
function discoverCamp() {
  place(p,D.WORLD_REGIONS.plateau.camp); T.updateWorldPaths();
  check(p.regions.plateau.campFound,'돌담 야영지 발견');
}
enterPlateau(); discoverCamp();
check(!G.guildOf().met.elf && !p.regions.taiga.open && G.takeCoach('basin'),'야영지만 발견');
winDungeon('crypt'); T.guildRecruit(0);
check(G.guildOf().met.elf && !G.startRaceUnlocked('elf'),'묘지 처치 후 첫 방문');
winDungeon('spire');
check(JSON.parse(localStorage.getItem(HKEY)).races.elf && p.regions.taiga.open,'첨탑 마지막 격파');
for (let v=1;v<=15;v++) {
  const record=T.regionProgress({v,seen2:true,dungeons:{crypt:{wins:1},spire:{wins:3}}}).taiga;
  check(record.open && record.bossFirst,'과거 북쪽 승리 기록 v'+v);
}
for (const region of ['plateau','steppe','waste','swamp']) p.regions[region].bossFirst=true;
const totals={},guild=G.guildOf();
for (let i=0;i<4000;i++) {
  let calls=0;
  T.addGuildRecruit(guild,0,()=>++calls===5 ? (i+.5)/4000/400 : .5);
  const race=guild.recruits.pop().race;
  totals[race]=(totals[race] || 0)+1;
  check(calls===5,'모집 난수 횟수');
}
check(totals.human===1200 && ['orc','beastfolk','dwarf','scalefolk','elf'].every(k=>totals[k]===560),'인간 30%와 다섯 종족 균등 모집');
const visitor=guild.recruits.find(a=>a.race===h.race);
T.gainXp(D.XP_NEXT[p.lv-1]);
p.gold=10000;
check(visitor && G.guildHire(visitor.id),'첫 요정 방문자 고용');
check(liveUI.compare(guild,[]).includes('race-mark feather'),'길드 비교표 깃잎 문양');
place(p,D.FIELD1.spawn);
check(G.guildAssign(0,visitor.id) && G.guildOrder(0,'escort'),'요정 대원 동행');
const member=G.guildMembers(G.escortParty())[0];
const enemy=G.S.mons.find(m=>!m.dead);
place(member,[enemy.x+.5,enemy.y]); enemy.hp=enemy.max=500;
enemy.target=member;
T.racePotion(member,4,[enemy]);
F.guildAttack(member,[enemy],0,false,false,null,0,enemy);
if (member.cls==='wizard') { G.S.t+=.4; F.guildAttack(member,[enemy],0,false,false,null,0,enemy); }
check(T.beastState(member).windShots===1,'길드 대원의 유도 화살');
check(G.mixWarmCone(),'본성 배합');
place(p,[76,74]); p.hp-=10; p.inv.red++; const memberFrost=T.beastState(member);
memberFrost.frostStacks=2; memberFrost.frostUntil=G.S.t+5;
check(G.drink('red') && !memberFrost.frostStacks && p.warmConeUntil===G.S.t+4,'북방 동행 해빙');
G.newGame('peddler','male',{race:'elf'});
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
G.newGame('knight','male',{race:'elf',guide:true}); p=G.S.p;
check(p.originRace===h.race && p.race===h.race && p.originTown===h.id && p.guide.skipped &&
  p.depot.red===80 && p.depot.orange===6 && at(p,h.spawn) && G.atEscortCamp() && G.tiles.length===36 &&
  T.map==='home:'+h.id && G.S.steppePacks.length===3,'요정 첫 출발');
place(p,h.parentLink.homeAt); T.updateWorldPaths(); check(p.homeland.active && !G.warmConeOpen() && !G.mixWarmCone() && !G.canCoach('basin'),'북쪽 산길 잠금');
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
check(boss?.d.name===h.trial.name,'결계 시련 시작');
place(p,[boss.x-1,boss.y]); T.tickHomeBoss(boss,.05);
check(boss.warning.at-G.S.t===1.5 && !boss.warning.line,'원형 예고');
p.frostStacks=2; p.frostUntil=G.S.t+5;
p.hp=p.maxhp; const before=p.hp; G.S.t+=1.5; T.tickHomeBoss(boss,.05);
check(before-p.hp===Math.floor(p.maxhp*.12),'근접 약점·동상 두 겹을 합친 내려찍기 상한');
boss.hp=boss.max/2; G.S.t+=2; T.tickHomeBoss(boss,.05);
check(G.S.mons.filter(m=>m.trialAdd && m.kind==='frostPup').length===2 && boss.warning.line && boss.warning.at-G.S.t===1.5,'호위 둘과 돌진 예고');
check(p.frostStacks===2 && p.frostUntil>G.S.t,'내려찍기 동상');
const lane=boss.warning, prior=p.hp;
G.S.t=lane.at; T.tickHomeBoss(boss,.05);
check(at(boss,[lane.x+lane.dx*lane.length,lane.y+lane.dy*lane.length]) &&
  prior>p.hp && prior-p.hp<=Math.floor(p.maxhp*.12),'직선 돌진과 피해 상한');
check(p.frostStacks===2 && p.frostUntil===G.S.t+5,'돌진 동상');
const gold=p.gold; F.killMon(boss);
check(p.homeland.trialWon && p.gold===gold+120,'첫 승리 보상');
huntToLevel(h.join.minLv);
check(p.lv===5 && G.completeHomeland() && !G.completeHomeland() && p.tokens===14 && p.cleared.slice(1,6).every(Boolean) &&
  p.raid5 && G.S.stage===2 && G.guildOf().met.elf && at(p,D.FIELD1.spawn) && G.mixWarmCone(),'본성 합류');
p=roundTrip();
check(p.up.warmCone && !p.regions.taiga.open,'출신 배합제 저장');
check(G.mixWarmCone() && !p.up.warmCone && G.mixWarmCone(),'배합 빼기와 다시 섞기');
check(G.changeRace('human') && p.originRace===h.race && p.originTown===h.id && G.takeCoachHomeland(h.id),'인간 변신과 귀향');
const homeFoe=G.S.mons[0];
place(p,[homeFoe.x+.4,homeFoe.y]); homeFoe.target=p; homeFoe.asleep=false;
p.hp-=10;
p.frostStacks=2; p.frostUntil=G.S.t+5;
const steamHp=homeFoe.hp;
check(G.drink('red') && !p.frostStacks && p.warmConeUntil===G.S.t+4 &&
  homeFoe.hp===steamHp-Math.max(1,Math.round(D.dmg(G.sharpenedAttack(p),1,1,homeFoe.d.def)*.15)),'온기 해빙과 김 피해');
const afterSteam=homeFoe.hp;
T.racePotion(p,4,[homeFoe]); check(homeFoe.hp===afterSteam && p.warmSteamReady===G.S.t+2.5,'김 대기');
const incoming=(range,state='chase',frostHit=0)=>{
  p.hp=p.maxhp;
  T.hurtPlayer(10,{state,x:p.x+range,y:p.y,d:{range:1,frostHit}});
  return p.maxhp-p.hp;
};
check(incoming(1)===Math.round(10*.85) && incoming(3)===10 && incoming(3,'charging')===Math.round(10*.85) && incoming(3,'chase',1)===Math.round(10*.85) && !p.frostStacks,'온기 경감과 해빙 직후 면역');
G.S.t=p.warmConeUntil; check(incoming(1)===10,'온기 만료');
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
check(G.startRaceUnlocked('elf') && !G.canCoachHomeland(h.id),'새 판 해금 유지 · 미방문');
G.unlockStage(2,true);
winDungeon('crypt'); winDungeon('spire'); T.guildRecruit(0);
check(!G.guildOf().met.elf && !p.regions.taiga.open,'두 보스만 격파');
enterPlateau();
place(p,h.parentLink.viaAt); T.updateWorldPaths(); check(T.map===2,'야영지 발견 전 산길 잠금');
discoverCamp(); check(p.regions.taiga.open,'야영지를 마지막에 발견');
place(p,h.parentLink.viaAt); T.updateWorldPaths();
check(p.homelands[h.id].visited && p.homeland.done && !G.homelandGoal(),'인간 도보 방문');
p.lv=7; const old=[p.xp,p.gold,G.drops.length]; F.killMon(G.S.mons[0]);
check(old.join()===[p.xp,p.gold,G.drops.length].join(),'고레벨 보상 차단');
place(p,h.camp); T.updateWorldPaths(); place(p,h.parentLink.homeAt); T.updateWorldPaths();
check(T.map===2 && at(p,h.parentLink.viaAt) && T.walkable(p.x,p.y),'돌담 야영지 산길 복귀');
place(p,D.WORLD_REGIONS.plateau.camp); check(G.canCoachHomeland(h.id),'방문자 역마차');
// 시작 화면을 다시 열어 계정 해금 단추와 선택 경로까지 검사한다.
globalThis.UI=liveUI; liveUI.toggleWorldMap();
nodes('world-select').value='taiga'; nodes('world-select').onchange();
const coach=nodes('world-home');
check(!coach.hidden && coach.textContent==='서리솔 마을로 역마차','세계지도 귀향 단추');
coach.onclick(); check(T.map==='home:'+h.id,'세계지도 역마차 도착');
nodes('again').onclick();
check(pick('요정 · 서리솔 마을') && !pick('요정 · 서리솔 마을').disabled,'해금된 시작 단추');
pick('요정 · 서리솔 마을').onclick();pick('남성').onclick();pick('근거리').onclick();
check(nodes('pick-path').textContent==='요정 › 남성 › 근거리','선택 경로');
nodes('classes').children.find(b=>b.dataset.cls==='knight').onclick();
check(G.S.p.race==='elf' && at(G.S.p,h.spawn),'화면에서 요정 시작');
p=G.S.p;
const poacher=G.S.mons.find(m=>m.kind==='taigaPoacher');
place(p,[20,12]); place(poacher,[23,12]);
Object.assign(poacher,{target:p,asleep:false,state:'windup',windT:0});
F.updateMon(poacher,.01);
check(F.projs.some(shot=>shot.from===poacher && shot.kind==='boneArrow' && shot.tgt===p),'밀렵꾼 화살 발사');
F.projs.length=0;
const foe=G.S.mons[0], other=G.S.mons[1], state=T.beastState(p);
place(p,[18,18]); place(foe,[19,18]); place(other,[20.8,18.4]);
G.S.mons=[foe,other];
for (const m of G.S.mons) Object.assign(m,{target:p,asleep:false,hp:500,max:500});
const close=(a,b)=>Math.abs(a-b)<1e-8;
check(T.raceIncoming(p,foe,10)===12 && T.raceIncoming(p,other,10)===10,'근접 약점 거리');
p.hp=p.maxhp/2; check(close(T.raceIncoming(p,foe,10),10.4),'반피 약점');
const melee=()=>F.hurtMon(foe,1,{ref:p,primary:true,swing:{...F.newSwing(),basic:true,raceTarget:foe}});
const wind=(m,share)=>Math.max(1,Math.round(D.dmg(G.sharpenedAttack(p),1,1,m.d.def)*share));
melee(); check(other.hp===500-wind(other,.18),'직선 뒷줄 18%');
place(other,[18,20]); const outsideHp=other.hp;
melee(); check(other.hp===outsideHp,'직선 밖 적 제외');
T.racePotion(p,4,G.S.mons); melee(); melee();
check(other.hp===outsideHp-2*wind(other,.14) && !state.windShots,'두 번의 유도 화살');
T.racePotion(p,4,G.S.mons); check(!state.windShots,'갈래 바람 대기');
G.S.t+=4; T.racePotion(p,4,G.S.mons); check(state.windShots===2,'4초 뒤 재충전');
G.S.mons=[foe]; const soloHp=foe.hp; melee(); check(foe.hp===soloHp-1-wind(foe,.14),'단독 표적 유도 화살만 발동');
const chill={x:p.x+3,y:p.y,d:h.monsters.pineWisp};
G.S.t+=2; p.hp=p.maxhp;
T.hurtPlayer(2,chill); check(p.frostStacks===1,'정령 동상 한 겹');
const hitHp=p.hp; T.hurtPlayer(2,chill); check(close(hitHp-p.hp,Math.round(2*1.08)) && p.frostStacks===2,'동상 8%');
const finalHp=p.hp; T.hurtPlayer(2,chill); check(close(finalHp-p.hp,Math.round(2*1.16)),'동상 16%');
const walkStep=()=>{
  place(p,[18,18]); G.padKeys.d=true; G.update(.05); G.padKeys.d=false;
  return Math.hypot(p.x-18,p.y-18);
};
G.S.mons=[]; const frostedSpeed=T.effAspd(p),frostedStep=walkStep();
T.racePotion(p,1,[]); check(!p.frostStacks && !p.frostUntil && p.frostImmuneUntil===G.S.t+1.5,'회복병 즉시 해빙');
check(frostedStep>0 && close(frostedStep,walkStep()) && T.effAspd(p)===frostedSpeed,'동상 전후 이동속도·공격속도 동일');
globalThis.UI=new Proxy({},{get:()=>noop});
G.newGame('mage','male',{race:h.race}); p=G.S.p; place(p,[16,18]);
const [target,rear]=G.S.mons;
G.S.mons=[target,rear]; place(target,[18.5,18]); place(rear,[20,18]);
target.hp=target.max=rear.hp=rear.max=500;
T.finishSummon(); const sk=G.S.skels[0];
G.S.skels=[sk]; sk.rise=sk.atkCd=0; sk.target=target; place(sk,[18,18]);
G.update(.01); check(rear.hp===500,'해골 첫 타');
sk.atkCd=0; G.update(.01); check(rear.hp===500-Math.max(1,Math.round(D.dmg(sk.st.atk,1,1,rear.d.def)*.18)),'해골 두 번째 타격');
print('v1.43 출발·의뢰·시련·합류·귀향·이정표·전투·v16/RP1 통과');

// 각 사냥터에서 열 마리를 잡고 시련에서는 보스를 쓰러뜨릴 때까지 같은 엔진을 진행한다.
// 압박은 balance-sim과 같은 단위(초당 실제 피격량 / 홀드 물약의 초당 회복량)로 잰다.
function sample(cls,zone,seed,deadline) {
  Math.random=rng(seed); G.newGame(cls,'male',{race:h.race});
  const s=G.S,p=s.p,trial=zone===3,lv=zone+1,dt=.05;
  check(p.originTown===h.id && p.race===h.race,'요정 전투 표본 출신');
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
  const classes=full ? ['archer','wizard','lancer','knight','mage'] : ['knight', 'wizard'];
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
