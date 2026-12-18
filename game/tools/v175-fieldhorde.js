// jsc tools/v175-fieldhorde.js -- .
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');

{const b=(globalThis.DATA||window.DATA).WORLD_REGIONS.basin.horde;delete b.loop;delete b.wakeRadius;}   // v2.48j: 38부로 1단계 분지도 두 단추·잠든 무리가 됐다. 이 검사는 옛 분지 규칙(전부 깨어 있음·옛 물약)을 본다
const dt=.05;
function hunt(enabled) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde',enabled?'1':'0');
  Math.random=rng(131);
  G.newGame('knight',null,{seed:131});
  const p=G.S.p;
  p.x=(DATA.FIELD1.center+22.5);p.y=(DATA.FIELD1.center+0.5);p.autoPot=true;
  let earned=0,held=null,peak=0,deaths=0;
  for(let i=0;i<3600;i++) {
    if(!p.target || p.target.dead) {
      let closest=null,best=Infinity;
      for(const m of G.S.mons) if(!m.dead && !m.siege) {
        const d=Math.hypot(p.x-m.x,p.y-m.y);
        if(d<best) {closest=m;best=d;}
      }
      p.target=closest;
    }
    if(p.dead) G.respawn();
    const next=potionResponse(p,held);
    if(next!==held) {held=next;G.holdPotion(next);}
    const oldXp=p.xp,oldLv=p.lv;
    if(p.target && Math.hypot(p.target.x-p.x,p.target.y-p.y)<=G.playerRange(p) && !p.skillCd) G.useSkill();
    const wasDead=p.dead;
    G.update(dt);
    earned+=Math.max(0,p.xp-oldXp+DATA.XP_NEXT.slice(oldLv-1,p.lv-1).reduce((a,b)=>a+b,0));
    if(p.dead && !wasDead) deaths++;
    peak=Math.max(peak,G.S.mons.filter(m=>m.attackAt===G.S.t).length);
  }

  return {kills:p.kills,xp:earned,gold:p.gold-30,loot:p.inv.jelly+p.inv.fang,pots:p.potsUsed,deaths,peak,multi:G.S.world.fieldHorde?.totals.multi,swings:G.S.world.fieldHorde?.totals.swings};
}
// Check the last open tile along each gate road. Crossing the fence becomes possible at stage two.
G.newGame('knight',null,{seed:131});
const field=D.FIELD1,c=field.center,r=field.halfStage1;
for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
  const edge=[c+dx*(r-.5),c+dy*(r-.5)];
  const beyond=[edge[0]+dx,edge[1]+dy];
  check(F.walkable(...edge) && !F.walkable(...beyond),'첫 들판 울타리 '+[dx,dy]);
}
G.unlockStage(2,true);
for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])
  check(F.walkable(c+dx*(r+.5),c+dy*(r+.5)),'넓은 들판 통행 '+[dx,dy]);
const before=hunt(false),after=hunt(true);
print('3분 이전',JSON.stringify(before),'이후',JSON.stringify(after));
check(before.xp>0 && before.gold>0 && before.loot>0 &&
  JSON.stringify(before)===JSON.stringify(hunt(false)),'v1.74 사냥 기준');
for(const k of ['xp','gold','loot']) check(Math.abs(after[k]/before[k]-1)<=.25,'보상 '+k);
check(!after.deaths && after.kills>=150 && after.multi/after.swings>=.3,'생존·복수 명중');
check(after.peak>0 && after.peak<=DATA.HORDE.biteFront,'물기 상한');
localStorage.setItem('redpotion.fieldHorde','1');
function snapshot(place) {
  Math.random=rng(131);G.newGame('knight',null,{seed:131});
  if(place==='steppe') G.dev.moveRegion('steppe',false,true);
  if(place==='cave') {G.unlockStage(2,true);G.enterCave('cave');}
  const p=G.S.p,m=G.S.mons[0];
  p.x=m.x;p.y=m.y;p.autoPot=true;
  for(let i=0;i<1200;i++) G.update(dt);
  let hash=2166136261;
  for(const ch of JSON.stringify([p.hp,p.xp,G.S.mons.map(o=>o.hp)])) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return hash>>>0;
}
check(snapshot('cave')===147719157 /* v2.00: 넓은 들판을 거쳐 들어가므로 새 배치 기준값 */,'던전 v1.74 대조');
check(G.dispatch({type:'fieldHordeToggle'}),'끄기 명령');
// v2.13: 바깥 땅도 물량 난전이 켜지므로, 끈 상태에서 옛 대초원이 그대로인지 본다.
check(snapshot('steppe')===181087725 /* v2.16 512칸 대초원 */,'물량 끔 · 대초원 대조');
check(snapshot('basin')===2102608688,'마을 들판 끔 · 60초 체력/경험치/몬스터 전체 체력');

function first() {
  localStorage.data.clear();Math.random=rng(131);
  G.newGame('knight',null,{seed:131,defaultField:true});
  check(G.dispatch({type:'firstField'}),'첫 들판으로');
  return G.S.world;
}
const tick=n=>{for(let i=0;i<n;i++) G.update(dt);};
{
  const w=first(),h=w.fieldHorde,p=w.localActor;
  check(h.groups.length>=4 && h.groups.length<=6 && h.active<=200,'기본 켬 · 배치 수');
  const castle=D.FIELD1.town,c=D.FIELD1.center;
  const gates=[[castle.x0,c],[castle.x1+1,c],[c,castle.y0],[c,castle.y1+1],D.FIELD1.link.gate,
    ...D.FIELD1.entrances.map(e=>e.at),...Object.values(D.HOMELANDS).flatMap(home=>
      [home.parentRegion==='basin' && home.parentLink?.parentAt,home.parentLink?.basinAt].filter(Boolean))];
  gates.push(...D.WORLD_REGIONS.basin.links.filter(link=>link.at).map(link=>link.at));
  for(const g of h.groups) {
    const minions=g.members.filter(m=>!m.elite);
    check(minions.length>=20 && minions.length<=40 && minions.length+1===g.members.length,'무리 구성');
    for(const m of g.members) check(F.walkable(m.x,m.y) && gates.every(([x,y])=>Math.hypot(x-m.x,y-m.y)>4),'문 안전거리 '+m.id);
  }
  const g=h.groups[0];p.x=g.x;p.y=g.y;
  tick(30);const target=g.members.find(m=>!m.elite);
  p.target=target;
  const targets=g.members.filter(m=>Math.hypot(m.x-target.x,m.y-target.y)<=D.skills.knight.slots.button1.radius);
  check(G.useSkill() && targets.length>5 && targets.every(m=>m.hp<m.max),'Q 범위 전체');
  const stats=[p.xp,p.gold,p.kills,p.inv.red,h.active];G.saveGame();
  check(G.loadGame(),'물량 필드 저장 불러오기');
  const q=G.S.p,h2=G.S.world.fieldHorde;
  check(JSON.stringify(stats)===JSON.stringify([q.xp,q.gold,q.kills,q.inv.red,h2.active]),'진행과 생존 수 복원');
  for(const m of h2.groups[0].members) if(!m.dead) F.guildStrike({id:'test',x:m.x,y:m.y},m,m.max+1,false);
  tick(1);const pack=h2.groups[0];
  check(pack.members.every(m=>m.dead),'전멸');
  [q.x,q.y]=D.FIELD1.spawn;tick(880);
  check(pack.members.every(m=>m.dead),'44초 동안 화면 밖에서도 대기');
  q.x=pack.x;q.y=pack.y;tick(32);check(pack.members.every(m=>m.dead),'화면 안 재생성 보류');
  [q.x,q.y]=D.FIELD1.spawn;tick(2);
  check(pack.members.every(m=>!m.dead && m.hp===m.max),'45초 이후 화면 밖 재생성');
}
{
  const w=first(),p=w.localActor;G.unlockStage(2,true);
  p.lv=9;p.gold=10000;G.depotOf().red=100;
  [p.x,p.y]=D.FIELD1.spawn;while(G.guildOf().level<3) check(G.guildUpgrade(),"길드 승급");
  const ally=hire('archer',9,'normal');
  check(G.guildOrder(0,'escort'),'본편 호위대 출정');
  check(G.dispatch({type:'firstField'}),'동행과 첫 들판으로');const g=w.fieldHorde.groups[0];
  p.x=g.x-2;p.y=g.y;
  F.alignEscort(G.escortParty());
  ally.x=g.x;ally.y=g.y;
  let bitten=false;
  for(let i=0;i<400;i++) {
    G.update(dt);
    bitten ||= ally.hordeBites?.length>0;
    if(bitten && p.kills>0) break;
  }
  check(bitten && p.kills>0 && !w.fieldHorde.totals.swings,'동행 단독 처치와 동행 물기');
}
{
  const w=first(),p=w.localActor,g=w.fieldHorde.groups[0],m=g.members[0];
  p.x=g.x;p.y=g.y+5.5;tick(12);
  check(g.state==='chase' && g.members.every(m=>m.followId===p.id),'6칸 무리 추적');
  m.hp=1;p.x=g.x-9;p.y=g.y;tick(100);
  check(g.state==='idle' && m.hp===m.max,'8칸 이탈 후 원위치 회복');
  p.x=g.x;p.y=g.y;tick(40);
  p.autoPot=false;p.hp=.001;tick(40);check(p.dead && p.hp===0,'본편 사망');
}
{
  const w=first(),h=w.fieldHorde;
  G.toggleRaid();
  check(h.paused && h.original.every(m=>w.monsters.includes(m)) && !w.monsters.some(m=>m.packId!=null),'습격 기본 들판 배치 복원');
  G.toggleRaid();
  check(!h.paused && h.members.every(m=>w.monsters.includes(m)),'습격 종료 무리 복귀');
  const sg=G.startSiege([['goblin',120,96]],{side:'east'});
  check(sg && h.paused && !w.monsters.some(m=>m.packId!=null),'공성 중 기존 배치');
  G.endSiege('guide',sg,false);
  check(!h.paused && h.members.every(m=>w.monsters.includes(m)),'공성 종료 무리 복귀');
}
for(const count of [150,200]) {
  const w=first(),p=w.localActor,h=w.fieldHorde;
  const g=h.groups[0];p.x=g.x;p.y=g.y;p.autoPot=true;
  for(const group of h.groups) {group.x=p.x;group.y=p.y;}
  // Compact all groups into one screen. Disable bot attacks and keep pressure constant.
  for(const [i,m] of h.members.entries()) {
    const a=i*2.4,r=.24*Math.sqrt(i);
    m.x=p.x+Math.cos(a)*r;m.y=p.y+Math.sin(a)*r;
    if(i>=count) {m.dead=true;m.fell=-10;h.active--;}
    HordeTrial.index(h,m);
  }
  let total=0,max=0,peak=0;
  const recent=[];
  for(let i=0;i<400;i++) {
    p.hp=p.maxhp;
    const start=preciseTime();G.update(dt);const ms=(preciseTime()-start)*1000;
    total+=ms;max=Math.max(max,ms);
    while(recent.length && w.t-recent[0]>=D.HORDE.attackEvery) recent.shift();
    for(const m of h.members) if(m.attackAt===w.t) recent.push(w.t);
    peak=Math.max(peak,recent.length);
  }
  check(h.active===count && peak===D.HORDE.biteFront,count+' 밀집 시 최근 0.8초 상한 도달·준수');
  print(count,'평균/최대 ms',(total/400).toFixed(4),max.toFixed(3));
  G.draw();
}
print('v175-fieldhorde 통과');
