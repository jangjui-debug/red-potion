// jsc tools/v177-fieldskills.js -- .
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');

{const b=(globalThis.DATA||window.DATA).WORLD_REGIONS.basin.horde;delete b.loop;delete b.wakeRadius;}   // v2.48j: 38부로 1단계 분지도 두 단추·잠든 무리가 됐다. 이 검사는 옛 분지 규칙(전부 깨어 있음·옛 물약)을 본다
function start(cls='knight',enabled=true) {
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde',enabled?'1':'0');
  Math.random=rng(131);
  G.newGame(cls,null,{seed:131});
  return G.S.world;
}
function snapshot(cls,enabled,skills=true) {
  const w=start(cls,enabled),p=w.localActor,m=w.monsters[0];
  if(skills){p.fieldWeapon=2;p.fieldAutoSkills=true;}
  p.x=m.x;p.y=m.y;p.autoPot=true;p.target=m;
  for(let i=0;i<1200;i++) G.update(.05);
  let hash=2166136261;
  for(const ch of JSON.stringify([p.hp,p.xp,p.kills,p.potsUsed,w.monsters.map(o=>o.hp)])) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return hash>>>0;
}
check(snapshot('archer',true)===snapshot('archer',true,false),'궁수 v1.76 전투 대조');
check(snapshot('knight',false)===snapshot('knight',false,false),'물량 끔 v1.76 전투 대조');
function first(cls='knight') {
  const w=start(cls);
  if(cls==='knight') for(const kind of ['spear','sword','shield']) w.localActor.gearBag.push(KnightGear.item(w.localActor,kind));
  check(G.dispatch({type:'firstField'}),'첫 들판 입장');
  return w;
}
const cmd=fields=>G.dispatch({type:'fieldSkill',...fields});
const cast=slot=>cmd({slot});
function tick(n,dt=.05) {for(let i=0;i<n;i++) G.update(dt);}
function equip(n) {for(let i=0;i<n;i++) check(cmd({key:'weapon'}),'무기 전환');}
for(let weapon=0;weapon<3;weapon++) {
  const w=first(),p=w.localActor;
  equip(weapon);
  for(let slot=0;slot<3;slot++) {
    const x=p.x,y=p.y;
    check(cast(slot) && !cast(slot) && p.fieldSkillReady[slot]===w.t+D.HORDE.cooldowns[slot],'재사용 '+weapon+'/'+slot);
    check(p.callout.text===D.HORDE.skillNames[weapon][slot],'기술 외침');
    if(!weapon && slot===1) check(Math.hypot(p.x-x,p.y-y)>3.9,'들판 돌진');
  }
  equip(1);
  check(!cast(0),'무기 사이 재사용 공유');
  tick(81);check(cast(0),'재사용 종료');
  [p.x,p.y]=D.FIELD1.spawn;
  check(!cast(0) && !HordeTrial.cast(p,w,1) && !HordeTrial.fieldKnight(p,w),'마을 거부');
}
function position(h,m,x,y) {m.x=x;m.y=y;HordeTrial.index(h,m);}
{
  const w=first(),p=w.localActor,h=w.fieldHorde,g=h.groups[0],m=g.members[1];
  equip(2);
  p.x=g.x-9;p.y=g.y;p.aimX=1;p.aimY=0;
  position(h,m,p.x+.6,p.y);
  const x=m.x;
  check(cast(0) && m.stunUntil===w.t+.8 && m.x>x+.9,'기절·밀림');
  check(g.state==='idle' && cast(1) && g.state==='chase','쉬던 무리 도발');
  const after=m.x;
  tick(12);check(m.x===after && m.followId===p.id,'기절 중 이동 중단');
  tick(86);check(g.state==='chase' && m.followId===p.id && m.x<after,'도발 4.9초 추격');
  tick(4);check(g.state==='return','5초 종료 뒤 끈 복귀');
}
{
  const w=first(),p=w.localActor,h=w.fieldHorde,g=h.groups[0],m=g.members[0];
  equip(1);
  p.x=g.x;p.y=g.y;p.chain=false;
  position(h,m,p.x+1.8,p.y);m.stunUntil=w.t+8;
  for(const o of g.members) if(o!==m) F.guildStrike({id:'test',x:o.x,y:o.y},o,o.max+1,false);
  const before=Math.hypot(m.x-p.x,m.y-p.y);
  check(cast(2),'창 꽂기');
  tick(20);check(Math.hypot(m.x-p.x,m.y-p.y)<before-.5,'기절 졸개 끌기');
  tick(82);check(m.dead && h.zones.length===0 && g.respawnAt>w.t,'창 폭발 처치와 무리 대기');
  [p.x,p.y]=D.FIELD1.spawn;tick(880);check(m.dead,'44초 대기');
  tick(25);check(g.members.every(o=>!o.dead && o.hp===o.max),'무리 재생성');
}
{
  first();equip(2);
  G.saveGame();check(G.loadGame() && G.S.p.fieldWeapon===2,'무기 복원');
  const data=G.readSave();delete data.fieldWeapon;delete data.gearBag;delete data.gearSerial;data.gear.weapon={lv:0};
  localStorage.setItem('red-potion-save-v1',JSON.stringify(data));
  check(G.loadGame() && G.S.p.fieldWeapon===0,'옛 저장 양손검');
  check(G.dispatch({type:'fieldHordeToggle'}) && !cast(0) && !HordeTrial.fieldKnight(G.S.p,G.S.world),'물량 끔 즉시 해제');
  const archer=first('dual');   /* v2.35a 옛 방식 대표 쌍검 */ /* v2.11a: 장궁수는 콤보 직업 → 옛 방식 대표는 소환 법사 */check(!HordeTrial.fieldKnight(archer.localActor,archer) && !cast(1),'궁수 기술 숨김');
}
{
  const w=first(),p=w.localActor,h=w.fieldHorde,m=h.groups[0].members[1];
  p.aimX=1;p.aimY=0;m.hp=m.max=200;
  position(h,m,p.x+1,p.y);
  check(cast(0) && m.hp===200-Math.round(p.atk*D.HORDE.sword.damage*D.HORDE.fieldAoe),'양손검 범위 세기 피해');
  const hp=m.hp;check(cast(1) && m.hp<hp && Math.abs(m.y-p.y)>.6,'돌진 경로 피해·옆 밀림');
  check(cast(2) && p.rageUntil===w.t+6 && G.playerRange(p)>p.c.range,'분노 평타 사거리');
  const peer={...p,id:'peer',gear:{...p.gear,weapon:KnightGear.item(p,'spear')},fieldSkillReady:[0,0,0],fieldWeapon:1};
  G.S.players.set(peer.id,peer);
  position(h,m,peer.x+1,peer.y);const before=m.hp;
  check(G.dispatch({actorId:peer.id,type:'fieldSkill',slot:0}) && m.hp<before && peer.callout.text==='꿰뚫기','두 기사 독립 기술');
  check(p.fieldWeapon===0 && p.callout.text==='분노 폭발' && !cast(0),'주인공 무기·재사용 독립');
  G.S.players.delete(peer.id);
  equip(2);p.fieldSkillReady[0]=p.fieldSkillReady[2]=0;
  position(h,m,p.x+.5,p.y);
  check(cast(0) && m.stunUntil>w.t,'방패 기절');
  check(cast(2) && h.comboUntil>w.t,'기절 연계 피해');
  G.dev.moveRegion('steppe',false,true);
  check(!cast(0) && G.playerRange(p)===p.c.range,'다른 들판 무기 해제');
}
// Leave only one moving target close to the actor to measure the actual slowed stride.
function stride(sweep) {
  const w=first(),p=w.localActor,h=w.fieldHorde,g=h.groups[0],m=g.members[0];
  equip(1);p.x=g.x;p.y=g.y;p.aimX=1;p.aimY=0;
  for(const o of g.members) if(o!==m) position(h,o,g.x+5,g.y+5);
  position(h,m,p.x+2,p.y);m.hp=m.max=100;
  if(sweep) {
    check(cast(1) && m.stunUntil===w.t+1 && m.slowUntil===w.t+3,'쓸기 기절·감속');
    const before=m.x;tick(19);check(m.x===before,'기절 중 이동 없음');
    tick(2);
  }
  position(h,m,p.x+2,p.y);
  const x=m.x;tick(1);
  return x-m.x;
}
check(close(stride(true)/stride(false),D.HORDE.spear.slowMul),'실제 감속 이동량');
{
  const w=first(),p=w.localActor,m=w.fieldHorde.members[0];
  const incoming=()=>{
    p.hp=p.maxhp;F.hurtPlayer(2,m,false,null,p,w);
    return p.maxhp-p.hp;
  };
  const base=incoming();
  equip(2);check(close(incoming(),base*.7),'방패 감소');
  check(cast(1) && close(incoming(),base*.7*.6),'도발 중 방패 감소');
  for(let i=0;i<10;i++) incoming();
  m.hp=m.max=1000;p.target=m;p.x=m.x-.5;p.y=m.y;
  tick(1);
  check(p.hordeSwing?.counter && p.counterAt===w.t+D.HORDE.shield.counterGap,'되받아치기 4초');
}
function hunt(weapon,auto) {
  const w=first(),p=w.localActor;
  equip(weapon);if(auto) cmd({key:'autoSkills'});
  p.autoPot=true;let deaths=0,held=null;
  for(let i=0;i<1200;i++) {
    if(p.dead) {deaths++;G.respawn();}
    if(!p.target || p.target.dead) {
      let best=Infinity;
      for(const m of w.monsters) if(!m.dead) {
        const d=Math.hypot(m.x-p.x,m.y-p.y);
        if(d<best) {p.target=m;best=d;}
      }
    }
    const next=potionResponse(p,held);
    if(next!==held) {held=next;G.holdPotion(next);}
    if(p.target && Math.hypot(p.x-p.target.x,p.y-p.target.y)<=G.playerRange(p) && !p.skillCd) G.useSkill();
    G.update(.05);
  }
  print(D.HORDE.weapons[weapon],auto?'켬':'끔',p.kills,p.potsUsed,deaths+Number(!!p.dead));
}
for(const auto of [false,true]) for(let weapon=0;weapon<3;weapon++) hunt(weapon,auto);
function bench(auto) {
  const w=first(),p=w.localActor,h=w.fieldHorde;
  equip(2);if(auto) cmd({key:'autoSkills'});
  p.x=h.groups[0].x;p.y=h.groups[0].y;p.autoPot=true;
  for(const g of h.groups) {g.x=p.x;g.y=p.y;}
  for(const [i,m] of h.members.entries()) {
    const a=i*2.4,r=.24*Math.sqrt(i);
    position(h,m,p.x+Math.cos(a)*r,p.y+Math.sin(a)*r);
    m.max=m.hp=10000; // 기술 피해를 받아도 400틱 동안 200마리 유지
  }
  gc(); // Exclude discarded worlds from earlier test cases in both measurements.
  let total=0,max=0;
  for(let i=0;i<400;i++) {
    p.hp=p.maxhp;
    const t=preciseTime();G.update(.05);const ms=(preciseTime()-t)*1000;
    total+=ms;max=Math.max(ms,max);
  }
  check(h.active===200 && (!auto || p.fieldSkillReady[0]>16),'200마리 지속 시전');
  return [total/400,max];
}
const samples=[[],[]];
for(let i=0;i<5;i++) for(const auto of [i%2,1-i%2]) samples[auto].push(bench(auto));
const median=xs=>xs.sort((a,b)=>a-b)[2];
const timing=samples.map(r=>[0,1].map(k=>median(r.map(v=>v[k]))));
print('200마리 평균/최대 ms (5회 중앙값) 끔/켬',JSON.stringify(timing));
print('각 2000틱 전체 평균/단일 최대 ms 끔/켬',
  JSON.stringify(samples.map(r=>[r.reduce((sum,v)=>sum+v[0],0)/r.length,Math.max(...r.map(v=>v[1]))])));
check(timing[1].every((n,k)=>n<=1.5*timing[0][k]),'평균·최대 1.5배');
print('v177-fieldskills 통과');
