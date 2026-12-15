// v1.16 단일 평타와 범위 상한을 적용한 검사.
// jsc tools/v068-boss.js -- .
const root = arguments[0] || '.';
load(root + '/tools/v062-engine.js');
const dt = .05, F = fightTest;
function check(ok, msg) { if (!ok) throw Error(msg); }
const close = (x,y) => Math.abs(x-y) < 1e-7;
function room(key, cls = 'knight', escorts = 0) {
  globalThis.WALK_CLS = cls;
  const p = startTrial(key,7,68,escorts,63), f = GAME.S.cave.fight, m = f.m;
  p.x = m.x; p.y = m.y + 1;
  function step() { GAME.S.t += dt; F.updateMon(m,dt); }
  function until(test) {
    for (let i=0; i<500 && !test(); i++) step();
    check(test(), key + ' 동작 대기 시간 초과');
  }
  function phase(n) { m.hp = m.max * (n===1 ? .69 : .34); step(); }
  function next(id) {
    const list = m.dungeonBoss.phases[f.phase].patterns, i = list.findIndex(p=>p.id===id);
    check(i >= 0,'패턴 ' + id);
    f.last = list[(i+list.length-1)%list.length].id; f.next = f.recovery = 0;
    until(()=>f.pattern?.id === id);
    return f.action;
  }
  return {p,f,m,step,until,phase,next};
}
for (const key of ['mine','spire']) {
  const t = room(key), {p,m,f} = t;
  t.phase(key==='mine' ? 2 : 1);
  p.x=m.x; p.y=m.y;
  const a=t.next(key==='mine'?'fissure':'cross');
  check(a.rays.length === (key==='mine'?5:4),'갈래 수');
  let rims=0; const oldStroke=context.stroke;
  // v1.08 유닛 위의 밝은 가장자리만 센다. 지면의 번짐 색은 그대로다.
  context.stroke=()=>{ if(context.strokeStyle==='#fff0bd') rims++; };
  GAME.draw(); context.stroke=oldStroke;
  check(rims>=a.rays.length,'유닛 위의 직선 테두리');
  for (const l of a.rays) {
    const at = d=>F.walkable(l.x+l.dx*d,l.y+l.dy*d);
    check(l.length>1 && at(l.length-.001) && !at(l.length+.001),'방 벽까지 직선');
  }
  const hp=p.hp;
  t.until(()=>f.action!==a);
  check(hp-p.hp===Math.min(a.part.power-p.def,Math.floor(p.maxhp*.12)),'뿌리에 겹친 직선은 한 타');
  if (key==='spire') {
    const sc=f.action, hp2=p.hp;
    check(sc.rays.length===4 && sc.rays[0].dx!==a.rays[0].dx && sc.remaining===sc.warn,'가위 별도 예고');
    t.step(); check(p.hp===hp2,'두 번째 예고 중 무피해');
    t.until(()=>f.action!==sc);
    check(hp2-p.hp===Math.min(sc.part.power-p.def,Math.floor(p.maxhp*.12)),'가위도 한 타');
    t.phase(2);
    const g=GAME.S.mons.find(o=>o.dungeonAdd && !o.dead), spear=t.next('thrust');
    check(spear.rays.length===1 && spear.rays[0].x===g.x && spear.rays[0].y===g.y,'기존 호위의 창 예고 하나');
    F.killMon(g); const hp3=p.hp;
    t.until(()=>!f.action); check(p.hp===hp3,'창병 처치 시 찌르기 취소');
  }
  GAME.draw();
}
for (const [d,hit] of [[0,false],[1,false],[2,true],[6,false]]) {
  const t=room('fort'), a=t.next('ring'), hp=t.p.hp;
  t.p.x=t.m.x+d; t.p.y=t.m.y;
  let annulus=false; const fill=context.fill;
  context.fill=rule=>{if(rule==='evenodd' && ['#e5a53957','#ffbe4814'].includes(context.fillStyle))annulus=true;};   // v2.30b 새 예고 바탕색
  GAME.draw(); context.fill=fill;
  check(annulus,'속 빈 고리 채우기');
  t.until(()=>t.f.action!==a);
  check(hp-t.p.hp === (hit?Math.min(a.part.power-t.p.def,Math.floor(t.p.maxhp*.12)):0),'속 빈 고리 거리 '+d);
}
{
  const t=room('fort'); t.p.maxhp=t.p.hp=1000; t.phase(2);
  const weak=t.next('double'), hp=t.p.hp;
  t.until(()=>t.f.action!==weak);
  const strong=t.f.action, hp2=t.p.hp;
  check(weak.part.power<strong.part.power && strong.remaining>=DATA.STR.hold.every,'약타 뒤 한 모금의 시간');
  t.step(); check(t.p.hp===hp2,'강타 예고');
  t.until(()=>!t.f.action); check(hp>hp2 && hp2-t.p.hp>hp-hp2,'엇박자 강약 판정');
}
function rewards(p) {
  return JSON.stringify([p.gold,p.xp,p.kills,p.mats,p.inv,GAME.drops.length,GAME.S.cave.progress]);
}
for (const key of ['fort','mine']) {
  const t=room(key,'knight',1), {p,m,f}=t;
  t.phase(1);
  const prop=f.prop, pos=[prop.x,prop.y];
  check(GAME.S.mons.includes(prop) && !prop.dungeonBoss && prop.d.spd===0 &&
    Math.hypot(prop.x-m.x,prop.y-m.y)<=1.5,'보스 발치의 고정 몬스터');
  p.atkCd=100; GAME.attackNearest(); check(p.target===prop,'자동 조준');
  const hp=prop.hp; p.combo=3; // 다음 타격은 5타 내려찍기
  F.basicAttack(m);
  for(let i=0;i<5;i++) GAME.update(dt);
  check(prop.hp<hp && prop.x===pos[0] && prop.y===pos[1],'범위 베기 적중과 밀림 면역');
  F.basicAttack(prop);
  for(let i=0;i<5;i++) GAME.update(dt);
  check(prop.x===pos[0] && prop.y===pos[1],'직접 타격 밀림 면역');
  const ally=GAME.guildMembers(GAME.escortParty())[0], paid=rewards(p), xp=ally.xp;
  prop.hp=1; p.target=prop; ally.x=p.x; ally.y=p.y; ally.cd=0;
  F.updateEscort(dt);
  check(prop.dead && !GAME.S.mons.includes(prop) && !GAME.S.cave.victory && rewards(p)===paid && xp===ally.xp,
    '동행 막타·보상과 승리 제외');
  const heroHp=p.hp;
  f.roar=100; t.until(()=>f.age>f.propUntil+.1);
  check(p.hp===heroHp && !BOSS_PARTS.flagBonus(f),'파괴 후 불발·버프 해제');
}
{
  const t=room('mine'); t.phase(1); t.f.roar=100; const prop=t.f.prop;
  t.p.x=prop.x; t.p.y=prop.y; t.p.hp=t.p.maxhp=50; const hp=t.p.hp;
  GAME.draw(); t.until(()=>!t.f.prop);
  check(prop.dead && hp-t.p.hp===6,'기둥 만료 단발 12% 상한');
  t.step(); check(hp-t.p.hp===6,'폭발 재타격 없음');
}
{
  const t=room('fort'); t.phase(1); const old=t.f.prop, bonus=BOSS_PARTS.flagBonus(t.f);
  check(bonus>0,'깃발 버프');
  t.f.roar=0; t.phase(2);
  check(old.dead && GAME.S.mons.filter(o=>o.bossProp&&!o.dead).length===1 && BOSS_PARTS.flagBonus(t.f)===bonus,'재설치 버프 한 겹');
  t.f.roar=100; t.until(()=>!t.f.prop);
  check(BOSS_PARTS.flagBonus(t.f)===0,'고정 수명 뒤 버프 해제');
}
// Force the same basic and guard windup on either side of destroying the standard.
{
  const t = room('fort'), {p,m,f} = t;
  t.phase(1); t.until(()=>GAME.S.mons.some(o=>o.dungeonAdd));
  const flag=f.prop, guard=GAME.S.mons.find(o=>o.dungeonAdd);
  const bonus=BOSS_PARTS.flagBonus(f);
  p.def=0; p.maxhp=p.hp=1000;
  function pair() {
    f.basic=0; f.next=Infinity; f.recovery=0; f.action=null;
    t.until(()=>f.action?.type==='basic');
    const hp=p.hp; t.until(()=>!f.action);
    const afterBasic=p.hp;
    Object.assign(guard,{x:p.x,y:p.y,state:'windup',target:p,windT:0,hitStunT:0});
    F.updateMon(guard,dt);
    return [hp-afterBasic,afterBasic-p.hp];
  }
  const buffed=pair(); F.hurtMon(flag,flag.max); const normal=pair();
  check(buffed.every((hit,i)=>hit===normal[i]+bonus && normal[i]>0),'깃발 생존 중 보스와 호위 실전 공격 강화');
}
for (const cls of ['archer','mage']) {
  const t=room('mine',cls), {p,f}=t; t.phase(1);
  const prop=f.prop; p.target=prop; p.atkCd=100;
  if(cls==='archer') F.basicAttack(prop);
  else {
    GAME.useSkill(); p.castT=.01; GAME.update(dt);
    const sk=GAME.S.skels[0]; Object.assign(sk,{rise:0,atkCd:0,x:prop.x,y:prop.y,target:null});
  }
  for(let i=0;i<12 && prop.hp===prop.max;i++) GAME.update(dt);
  check(prop.hp<prop.max && (cls!=='mage' || GAME.S.skels[0].target===prop),cls+' 투사체·소환수의 기둥 타격');
}
function shield(cls) {
  const t=room('crypt',cls);
  t.phase(1); t.until(()=>t.f.action?.type==='shield');
  return t;
}
for (const cls of ['knight','archer','mage','dual']) {
  const t=shield(cls), {p,m,f}=t, a=f.action;
  p.target=m; p.atkCd=100; p.chain=false;
  if (cls==='mage') {
    GAME.useSkill(); // Cast and raise the real skeletons before counting their attacks.
    p.castT=.01; GAME.update(dt);
    check(GAME.S.skels.length>=1,'실전 해골 소환');
    for(const sk of GAME.S.skels) { sk.atkCd=10; sk.rise=0; sk.target=m; sk.x=m.x; sk.y=m.y; }
    GAME.S.skels[0].atkCd=0;
  } else F.basicAttack(m);
  const hp=m.hp, count=a.hitsLeft;
  for(let i=0;i<12 && a.hitsLeft===count;i++) GAME.update(dt);
  check(a.hitsLeft===count-1 && m.hp<hp && m.hitT>0,cls+' 타격 한 번과 피격 피드백');
  if (cls==='archer') {
    p.arrows=20; p.stamina=100; p.skillCd=0; GAME.useSkill();
    for(let i=0;i<15 && a.hitsLeft>count-4;i++) GAME.update(dt);
    check(a.hitsLeft===count-4,'화살 3연발 개별 집계');
  }
  while (a.hitsLeft>0) {
    const h=m.hp; F.hurtMon(m,20,{ref:p});
    check(h-m.hp===Math.round(20*a.part.pass),'보호막 본체 부분 피해');
  }
  check(close(f.down,2.5) && !f.action,'성공 시 주저앉음');
  const h=p.hp; GAME.draw();
  for (let i=0;i<50;i++) t.step();
  check(!f.action && h===p.hp && f.down<1e-7,'2.5초 공격 중단');
}
{
  const t=shield('knight'), {p,f}=t, a=f.action;
  p.maxhp=p.hp=30;
  const hits=[], start=t.f.age;
  t.until(()=>f.action!==a);
  check(f.action.type==='flurry' && close(f.age-start,3.5),'3.5초 만료 뒤 방출 예고');
  while(f.action) { const hp=p.hp; t.step(); if(p.hp<hp) hits.push([f.age,hp-p.hp]); }
  check(hits.length===4 && hits.every(([age,d],i)=>d===2 && (!i || close(age-hits[i-1][0],.25))),'방출 0.25초 간격·타당 9% 이하');
}
{
  const t=room('crypt'); t.phase(2);
  const a=t.next('marks'), old=a.circles.map(s=>[s.x,s.y,s.r]);
  t.p.x+=2; t.until(()=>!t.f.action);
  check(JSON.stringify(t.f.pools.map(s=>[s.x,s.y,s.r]))===JSON.stringify(old),'예고한 위치에만 안개');
  t.until(()=>t.f.action?.type==='soul');
  const s=t.f.action;
  t.until(()=>s.flying); const x=s.travelled;
  t.p.x+=4; t.step(); GAME.draw();
  check(t.f.action===s && s.travelled>x && !t.f.pools.length,'표식이 쉬는 동안 이동하는 영혼탄');
  t.until(()=>!t.f.action); t.until(()=>!!t.f.pattern);
  check(t.f.pattern.id==='marks','영혼탄 다음 표식');
}
{
  const t=room('crypt'), a=t.next('soul');
  t.until(()=>a.flying); t.p.x+=4;
  t.step(); check(t.f.action===a,'비행 중 퇴장 시점');
  GAME.exitCave(); check(!t.f.action && !t.f.pools.length,'비행 중 영혼탄 제거');
}
{
  const t=room('fort'); t.phase(1);
  GAME.saveGame();
  const saved=GAME.readSave(), text=JSON.stringify(saved);
  check(saved.v===16 && saved.dungeons.fort.generation===63 && !/bossProp|propUntil|hitsLeft/.test(text),'보스 부품 저장 제외');
  check(GAME.loadGame() && GAME.S.cave.fight.phase===0 && !GAME.S.cave.fight.prop,'불러온 보스방 새 전투');
}
for (const reason of ['victory','exit','death']) {
  for (const key of ['mine','crypt','spire']) {
    const t=room(key), {p,m,f}=t; t.phase(1); const prop=f.prop;
    t.until(()=>key==='crypt'?f.action?.type==='shield':GAME.S.mons.some(o=>o.dungeonAdd));
    const guards=GAME.S.mons.filter(o=>o.dungeonAdd);
    f.pools.push({x:p.x,y:p.y,r:2,power:4,life:3}); f.poolTick=0;
    if(reason==='exit') GAME.exitCave();
    if(reason==='victory') F.hurtMon(m,m.max*4);
    if(reason==='death') { p.hp=1; t.step(); check(p.dead,'사망 분기'); }
    check(!f.prop && !f.action && !f.pattern && !f.opening && !f.down && !f.pools.length && !f.queue.length &&
      (!prop || prop.dead && !GAME.S.mons.includes(prop)) && guards.every(g=>g.dead&&!GAME.S.mons.includes(g)),key+' '+reason+' 잔류물 정리');
  }
}
print('v0.68 서·북 네 보스 부품·실전 타격·종료 정리 통과');
