globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253b
// game/에서 jsc tools/v235j-codex-fixes2.js -- .
var keepFieldFeel=true,keepCritEnabled=true;
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
const H=HordeTrial,T=D.TWO_BUTTON,M=D.SKILL_MASTERY;
let n=0;
function ok(c,m){n++;check(c,m);}
function setup(land,cls,seed=235){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  window.SIM_WORKER=true;
  G.newGame(cls,'male',{seed,race:'human',twoPrologue:true,skipPrologue:true});
  const L=G.S.p,R=D.WORLD_REGIONS[land],boss=land==='monolith',team=[];
  if(L.prologue)L.prologue.done=true;
  Object.assign(L.regions[land],{open:true,arrived:true,campFound:true});
  G.dev.moveRegion(land,false,true,R.camp);
  for(let i=0;i<5;i++)G.update(.05);
  for(const job of boss?[cls,...['knight','crossbow','wizard','mage'].filter(k=>k!==cls)]:[cls]){
    const p=team.length?G.addGuestBlob(null,'g'+job,{cls:job,gender:'male',race:'human'}):L;
    Object.assign(p,{lv:R.levels.entry,gold:20000});p.inv.red=220;
    p.twoOptions={...p.twoOptions,enabled:true,combo:true};
    for(const item of Object.values(p.gear))if(item?.kind)item.tier=boss?5:4;
    G.applyGearBench('normal',p.lv,p);G.ensureActorSkills(p);G.dev.refreshStats(p);p.hp=p.maxhp;p.mp=p.maxmp;
    if(p.regions?.[land])Object.assign(p.regions[land],{open:true,arrived:true,campFound:true});if(p.prologue)p.prologue.done=true;
    [p.x,p.y]=boss?R.boss.def.gate:R.dungeonSite.approach;
    check(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',aim:boss?'xp':'deep',route:'sweep',dungeon:boss?null:'ice_citadel',follow:team[0]?.id,homeRed:5}),'자동 사냥 '+job);
    team.push(p);
  }
  return team;
}
function bossTime(cls){
  const team=setup('monolith',cls),far=new Map(),back=new Set();
  for(let i=1;i<=1200;i++){
    G.update(.05);
    const m=G.S.steppeFight?.m;
    if(cls==='knight' && m && i>200)for(const a of team.slice(1)){
      const d=Math.hypot(a.x-m.x,a.y-m.y);
      if(d>T.seek && !far.has(a))far.set(a,{x:a.x,y:a.y,count:a.twoCount});
      const prev=far.get(a);
      if(prev && d<T.seek && a.twoCount>prev.count && Math.hypot(a.x-prev.x,a.y-prev.y)>0)back.add(a);
    }
    if(team[0].regions.monolith.bossFirst){
      if(cls==='knight')ok(back.size===far.size,'B1 반경 밖으로 밀린 원거리 전원 탐색 반경 밖에서 이동·공격 재개 '+far.size+'/'+back.size);
      return i/20;
    }
  }
  return Infinity;
}
function ice(){
  const [p]=setup('ice','knight'),w=G.S.world;
  let checked=false;
  for(let i=1;i<=24000;i++){
    G.update(.05);
    const inst=w.instances?.get(p.caveId),h=inst?.horde,c=h?.cave;
    if(!c)continue;
    // 앞 층의 모서리도 고쳐져 처치 순서가 바뀐다. 실제 5층 지도에서 보고서의 정지 좌표를 따로 검사한다.
    if(!checked && HordeCave.depthOf(c)===5 && HordeCave.section(c).id==='R04' && c.phase==='fight'){
      const a={x:16.461407,y:69.045213,hp:100,kills:477,autoHunt:{on:true,next:0,fightKills:477,fightHpSum:83,fightAt:1}};
      const m={x:15.961407,y:68.744622,hp:83,kind:'iceShard'};
      const cv={...c.map,open:h.open,phase:c.phase,dungeon:c.dungeon};
      ok(!H.visible(h,a,m) && h.open(m.x,m.y) && !h.open(m.x+.5,m.y),'B2 대각선 벽 재현');
      AutoHunt.caveTick(a,{horde:h,t:w.t},{cave:()=>cv,caveFoes:()=>[m]});
      const at=a.destination;
      ok(at && h.open(at.x,at.y) && H.visible(h,a,at) && H.visible(h,at,m),'B2 시야가 트이는 이웃 칸으로 이동');
      checked=true;
    }
    if(HordeCave.depthOf(c)===10 && c.phase==='clear' && HordeCave.section(c).kind==='boss'){
      ok(checked,'B2 5층 R04 경유');
      return i/20;
    }
  }
  return Infinity;
}
// 1·11 본부 내부 함수만 노출하고 DOM 렌더링은 생략한다.
{
  globalThis.location={search:'?desk=1'};
  const src=readFile(root+'/js/guild_hq.js');
  (0,eval)(src.slice(0,src.indexOf('  function pushParty('))+`
    function pushParty(){} function toast(){} function pushGuild(){} function render(){}
    st={advs:[],fac:{hall:5},gold:60000};
    window.testHQ={st,partyXp,takeXp,facUp,hall:FAC.hall};
  })();`);
  const q=testHQ,p=fresh(),xp=D.XP_NEXT[D.MAX_LV-2]-10;
  p.lv=D.MAX_LV-1;p.xp=xp;G.dev.refreshStats(p);
  ok(G.saveGame(),'1 저장');
  const a={id:'a',sum:{lv:D.MAX_LV-1,xp}};q.st.advs.push(a);
  q.partyXp({a:9});ok(a.pendingXp===9,'1 미지급 9');
  q.partyXp({a:1});q.partyXp({a:100});
  ok(a.sum.lv===D.MAX_LV && a.sum.xp===0 && a.pendingXp===10,'1 만렙 미지급 보존');
  ok(G.loadGame(),'1 복원');G.grantXp(q.takeXp(a));
  ok(G.S.p.lv===D.MAX_LV && !G.S.p.xp && !q.takeXp(a),'1 실제 만렙·한 번만 전달');
  a.sum={lv:D.MAX_LV-1,xp};q.partyXp({a:30});
  ok(q.takeXp(a)===10,'1 초과 지급분 제외');
  q.facUp('hall');ok(q.hall.desc(6).includes('16명 → 18명'),'11 숙소 6');
  q.facUp('hall');ok(q.st.gold===0 && q.st.fac.hall===7 && q.hall.desc(7)==='모험가 정원 18명','11 최고 숙소');
}
load(root+'/tools/basin-fixture.js');
const api={damage:()=>1};
function mage(combo){
  const w=enter(2,'mage'),p=w.localActor,h=w.fieldHorde;
  p.twoOptions={enabled:true,combo,auto:false};p.lv=Math.max(p.lv,10);   // v2.43a 궁수는 2구간(Lv10)부터
  p.gear.weapon=KnightGear.item(p,'oathGrimoire');p.gear.shield=KnightGear.item(p,'shield');
  const m=h.members.find(o=>!o.dead && !o.asleep);
  p.x=m.x-1;p.y=m.y;h.bones=[];
  H.twoTick(p,w,api);
  const press=(color,tier=0)=>{
    const s=p.twoFight;s.next=w.t;
    if(tier)s[color]=H.twoPer(s,color)*tier;
    check(H.twoPress(p,w,{color,phase:tier?'orb':'tap'},api),'입력 '+color+tier);
  };
  return {w,p,h,m,press};
}
{
  const {w,p,h,m}=mage(false);
  const wc0=D.MAGE.summon.worldCap;D.MAGE.summon.worldCap=6;   // v2.43a 전장 상한은 8로 늘었다 — 몫 나누기 규칙 자체는 상한 6에서 그대로 본다
  p.lv=Math.max(p.lv,10);
  for(const giant of [false,true]){
    h.bones=[];
    const owners=[p,{...p,id:'B'},{...p,id:'C'}];
    for(const o of owners)for(let i=0;i<3;i++)H.boneSpawn(o,w,giant && !i && o!==owners[2]?'giant':'guard',api);
    const counts=owners.map(o=>H.bonesOf(h,o).length);
    ok(counts.join()==='2,2,2' && (!giant || h.bones.filter(b=>b.kind==='giant').length===2),'2 배분 '+counts);
  }
  D.MAGE.summon.worldCap=wc0;
  h.bones=[];for(let i=0;i<4;i++)H.boneSpawn(p,w,'guard',api);
  const b=h.bones[0];Object.assign(b,{x:m.x,y:m.y,hp:1});p.fieldParty={enabled:true,slots:[{id:'x'}]};
  G.update(.05);
  ok(b.dismiss && h.bones.length===3 && !h.targets.has(b.id) && !h.members.some(o=>!o.dead && o.followId===b.id),'7 해산 즉시 표적 제외');
}
for(const combo of [false,true]){
  const {w,p,h,press}=mage(combo);
  const aim=H.targets(h,p,T.seek,1,true)[0];
  press('red');ok(p.boneFocus===aim.id && h.bones[0]?.kind==='guard','3 지휘 '+combo);
  if(combo)press('red');else h.bones=[];
  press('blue');ok(h.bones.length && h.bones.some(b=>b.attackT>0),'3 증원·명령 '+combo);
  if(!combo){
    ok(p.twoFight.lastBasic.targets===0,'3 파랑 직접 공격 없음');
    const archer=H.boneSpawn(p,w,'archer',api);
    press('blue');ok(archer.shotAt?.t===w.t,'3 궁수 일제 사격');
  }
  const at=H.targets(h,p,T.seek,1,true)[0],angle=Math.atan2(at.y-p.y,at.x-p.x);
  press('blue',2);
  const a=p.twoFight.impacts.at(-1);
  ok(close(a.center.x-p.x,a.skill.offset*Math.cos(angle)) && close(a.center.y-p.y,a.skill.offset*Math.sin(angle)),'4 창숲 '+combo);
  for(let i=1;i<=3;i++){
    p.mp=0;press('red',i);
    ok(p.mp===[25,40,p.maxmp][i-1],'9 마나 '+combo+i);
  }
}
{
  const {w,p}=mage(false),spec=M.weaponBasicSpec('mage','oathGrimoire');
  ok(H.shieldDamage(p,w,100)===100-spec.shieldGuardPct,'10 방패 일치');
  p.gear.shield=null;ok(H.shieldDamage(p,w,100)===100,'10 방패 미착용');
  const ui=readFile(root+'/js/ui.js');
  const comboSpec=eval('('+ui.slice(ui.indexOf('function comboWheelSpec'),ui.indexOf('function renderTwoSkillPane'))+')');
  ok(M.wheelSkillSpec('mage','red',1,1).powerText.includes('공속'),'9 호위진 공속');
  const s=comboSpec(M.wheelSkillSpec('mage','red',3,1));
  ok(s.targetsText.includes('불사') && s.powerText.includes('공속') && s.rangeText.includes('기본'),'9 불사·속도·사거리');
  const detail=ui.split("else if (selectedTwoCell==='tapBlue') {").at(-1).split('} else if (isWheel)')[0];
  const show=new Function('actWep','p','blueMult','atkNow','T','fmtStatNum','isPreview','let dTitle,dBadge,dDesc,dHow,dPower,dRange,dTargets,dCost,dNextHtml;'+detail+';return [dPower,dCost]');
  const [power,cost]=show(spec,p,1,100,T,String,false);
  ok(cost.includes('마나') && !cost.includes('화약') && !power.includes('약 1 피해'),'10 '+power+' '+cost);
}
// 8 가까운 오른쪽 대상과 먼 왼쪽 도발자
{
  const w={t:1,horde:{open:()=>true,grid:new Map()}},c={dungeon:'four_altar'};
  const m={x:0,y:0,hp:100,max:100,guardian:'east',tauntBy:'L',tauntUntil:2,staggerUntil:2,
    dungeonBoss:{first:5,phases:D.RAID_BOSS_PHASES.altar_east}};
  const f={m,age:0,basic:0,recovery:0,phase:0,queue:[],pools:[]};BOSS_PARTS.init(f);
  const step=()=>BOSS_PARTS.update(f,[{id:'R',x:4,y:0},{id:'L',x:-6,y:0}],.1,FieldRaid.partsApi(w,c,f));
  step();ok(m.x===0,'8 경직');m.staggerUntil=0;step();ok(m.x<0,'8 도발');w.t=3;step();ok(close(m.x,0),'8 만료');
}
function landStart(horde=true){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde',horde?'1':'0');Math.random=rng(2356);
  G.newGame('knight',null,{seed:2356,selection:true});
  const p=G.S.p;p.twoOptions={enabled:true,combo:true,auto:false};if(p.prologue)p.prologue.done=true;
  G.dev.moveRegion('monolith',false,true,D.WORLD_REGIONS.monolith.camp);return p;
}
// 6 같은 좌표의 기둥
{
  const p=landStart(),pillar=()=>G.S.mons.find(m=>m.canyonPillar && m.homeX===165.5 && m.homeY===57.5);
  const m=pillar();for(let i=0;i<3;i++)F.hurtMon(m,1,{ref:p,primary:true});
  ok(m.dead,'6 기둥 파괴');
  ok(G.saveGame() && G.loadGame(),'6 기둥 재생 기록 저장·복원');
  G.dev.moveRegion('canyon',false,true,D.WORLD_REGIONS.canyon.camp);
  ok(!pillar().dead,'6 협곡 독립');
  G.dev.moveRegion('monolith',false,true,D.WORLD_REGIONS.monolith.camp);
  ok(pillar().dead,'6 재방문');
  G.S.cartReturns={'pillar:165.5,57.5':G.S.t+60};
  G.dev.moveRegion('canyon',false,true,D.WORLD_REGIONS.canyon.camp);
  ok(pillar().dead,'6 옛 저장은 협곡에 적용');
  G.dev.moveRegion('monolith',false,true,D.WORLD_REGIONS.monolith.camp);
  ok(!pillar().dead,'6 옛 저장은 거석원에 미적용');
}
// 5·12 보스 호위·재료
for(const enabled of [true,false]){
  const p=landStart(enabled),b=D.MONOLITH_BOSS;
  [p.x,p.y]=b.gate;G.update(.05);
  const f=G.S.steppeFight;f.m.hp=f.m.max*.6;
  for(let i=0;i<300 && f.adds.length<5;i++){p.hp=p.maxhp;G.update(.05);}
  ok(f.adds.length===5,'5 호위 수');
  for(const m of f.adds){
    const d=D.MONOLITH_MONSTERS[m.kind];
    ok(m.d.name===d.name && m.d.atk===Math.round(d.atk*b.addScale) && m.max===d.hp && m.noReward,'5 '+m.kind);
  }
  const get=k=>f.adds.find(m=>m.kind===k),orb=get('lodestoneOrb'),guard=get('bronzeSentinel'),caster=get('prismCaster');
  let bash=false,shot=false;
  for(let i=0;i<60;i++){
    p.hp=p.maxhp;
    for(const [m,dx] of [[orb,.5],[guard,-1],[caster,3]])Object.assign(m,{x:p.x+dx,y:p.y,target:p});
    guard.specialReady=0;G.update(.05);
    bash ||= !!guard.castEnds;shot ||= F.projs.some(o=>o.from===caster);
  }
  ok(bash && shot && orb.selfBlast && orb.dead,'5 방패·투사체·자폭 '+[bash,shot,orb.selfBlast]);
  const logs=[],log=G.S.log;
  log.push=function(e){logs.push(e.msg);return Array.prototype.push.call(this,e);};
  for(let i=0;i<2000 && G.S.steppeFight;i++){p.hp=p.maxhp;F.hurtMon(f.m,1000,{ref:p,primary:true});G.update(.05);}
  ok(p.res.starIron===5 && logs.some(s=>s.includes('별빛 운석철') && !s.includes('각인')),'12 운석철 '+logs.filter(s=>s.includes('운석철')));
}
const times=['knight','crossbow','wizard','mage'].map(bossTime);
print('성좌거신 4인',times);
ok(times.every(Number.isFinite) && Math.max(...times)-Math.min(...times)<5,'B1 직업별 처치 시간');
const clearSec=ice();print('빙원 심층',clearSec);
ok(clearSec<1200,'B2 시드 235 완주');
print('v235j-codex-fixes2 통과 · 단언 '+n+'개');
