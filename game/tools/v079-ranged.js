// v1.16 단일 평타와 범위 상한을 적용한 검사.
// game/에서 jsc tools/v079-ranged.js -- .
const root=arguments[0] || '.';
const originalLoad=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  const marker='  window.GAME = {';
  (0,eval)(readFile(path).replace(marker,
    '  window.rangedTest={spawnMon, basicAttack, hurtPlayer, hurtMon, finishSummon, hurtSkel, projs, guildAttack, guildAction, walkable};\n'+marker));
};
load(root+'/tools/headless-engine.js');
globalThis.load=originalLoad;
const G=GAME, F=rangedTest;
function check(condition,label) { if (!condition) throw Error(label); }
function step(seconds) {
  for (let i=0;i<Math.round(seconds*100);i++) G.update(.01);
}
function setup(cls,lv,place='cave') {
  Math.random=rng(79); localStorage.data.clear(); G.holdPotion(null); G.newGame(cls);
  const p=G.S.p;
  p.lv=lv; p.chain=p.autoPot=false;
  if (place==='cave') {
    G.unlockStage(2,true);
    p.dungeons={cave:{generation:DUNGEON.version,run:1,rest:1,floors:{}}};
    check(G.enterCave('cave'),'미로 입장');
    const L=G.S.cave.layout, room=L.zones[L.start];
    const [cx,cy]=room.center;
    p.x=cx-1.5; p.y=cy+.5;
    check(F.walkable(p.x,p.y) && F.walkable(p.x+4,p.y),'시작 방 직선');
  } else {
    const town=DATA.FIELD1.town;
    p.x=town.x1+6; p.y=(town.y0+town.y1+1)/2;
    if (place==='siege') {
      G.unlockStage(2,true);
      G.startSiege([['goblin',p.x+5,p.y]],{side:'east'});
      check(G.S.sieges.length,'성 방어전 시작');
    }
  }
  p.atk=40; p.atkCd=999; p.arrows=100;
  G.S.mons=[];
  return p;
}
function mob(dx,dy=0) {
  const p=G.S.p, m=F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d={...m.d,aggro:0,spd:0,def:0,assistRange:0};
  m.staggerUntil=9999; m.hp=m.max=9000; m.atkCd=m.wanderT=999;
  return m;
}
const loss=m=>m.max-m.hp;
function release(m) {
  F.basicAttack(m); G.S.p.atkCd=999;
  step(.12);
}
for (const [lv,d,bonus] of [[2,2.5,false],[3,2.5,true],[3,2.5001,false]]) {
  const p=setup('archer',lv), target=mob(d), behind=mob(d+1.20), wide=mob(d+.5,.4), beyond=mob(d+1.4);
  release(target); step(.5);
  check(loss(target)===(bonus?46:40),'근·원거리 첫 피해 '+lv+'/'+d+' '+loss(target));
  check(loss(behind)===0 && !loss(wide) && !loss(beyond),'뒤 한 적만 관통 '+lv+'/'+d);
  check(p.arrows===99,'평타 화살 한 발 소모');
  if (lv===2) {
    F.hurtPlayer(1,target); release(target);
    check(!p.tech.fanReady && !F.projs.some(pr=>pr.kind==='shortArrow'),'2레벨 피격 뒤 갈래탄 없음');
  }
}
for (const [offset,expected] of [[1.24,23],[1.26,0]]) {
  setup('archer',3).shotIdx=5;
  const target=mob(1.6), behind=mob(1.6+offset);
  release(target); step(.6);
  check(loss(behind)===expected,'관통 자체의 길이 '+offset);
}
{
  const p=setup('archer',3), target=mob(2.3);
  const sides=[-1,1].map(sign=>mob(Math.cos(.3)*1.8,sign*Math.sin(.3)*1.8));
  F.hurtPlayer(1,target); F.hurtPlayer(1,target);
  G.useSkill(); check(p.skillCd>0,'Q 실제 발동');
  step(1.2); check(p.tech.fanReady,'Q 화살은 준비를 쓰지 않음');
  p.shotIdx=5;
  const prev=sides.map(loss), arrows=p.arrows;
  release(target);
  check(!p.tech.fanReady && F.projs.filter(pr=>pr.kind==='shortArrow').length===2,'피격 두 번도 양쪽 한 발씩');
  step(.55);
  check(sides.every((m,i)=>loss(m)-prev[i]===23),'양쪽 고정 궤적 피해');
  release(target); step(.55);
  check(sides.every((m,i)=>loss(m)-prev[i]===23) && p.arrows===arrows-2,'다음 평타는 추가 화살 없음');
}
{
  // The final hit removes every active projectile on a boss floor.
  const p=setup('archer',5);
  G.exitCave();
  p.dungeons.cave={generation:DUNGEON.version,run:1,rest:5,floors:{}};
  check(G.enterCave('cave'),'보스 입장');
  const boss=G.S.cave.fight.m;
  p.x=boss.x-1.5; p.y=boss.y; p.atkCd=999; boss.hp=1;
  F.hurtPlayer(1,boss); release(boss); step(.7);
  check(boss.dead && G.S.cave.victory && F.projs.length===0,'보스 처치 뒤 관통·갈래탄 정리');
}
for (const [place,lv,active] of [['cave',2,false],['cave',3,true],['field',3,false],['siege',3,false]]) {
  const p=setup('mage',lv,place), m=mob(.8);
  F.finishSummon();
  const skels=G.S.skels;
  check(skels.length>=2,'해골 둘');
  for (const s of skels) Object.assign(s,{x:m.x,y:m.y,rise:0,atkCd:30,target:m,hp:s.max-3});
  F.hurtSkel(skels[0],1);
  check(skels.every(s=>!s.bloodReady),'해골 피격만으로 강화되지 않음');
  skels[0].hp=skels[0].max-3;
  F.hurtPlayer(1,m); F.hurtPlayer(1,m);
  G.holdPotion('red'); G.holdPotion(null);
  check(skels.every(s=>s.hp===s.max-(active?1:3)),'물약 회복 '+place+lv);
  // Hit once with each skeleton, then again with the same skeleton.
  for (const sk of skels) {
    const base=DATA.dmg(sk.st.atk,1,1,m.d.def), prev=loss(m);
    sk.atkCd=0; step(.01);
    check(loss(m)-prev===(active?Math.round(base*1.5):base),'해골 첫 피해 '+place+lv);
    check(m.target===(active?p:sk),'해골 타격 뒤 적 표적 '+place+lv);
    sk.atkCd=0; step(.01);
    check(loss(m)-prev===(active?Math.round(base*1.5):base)+base,'해골당 한 번 '+place+lv);
    sk.atkCd=30;
  }
}
for (const [distance,ownerFirst] of [[2,true],[2.01,false]]) {
  const p=setup('mage',3), m=mob(distance);
  F.finishSummon();
  const s=G.S.skels[0]; s.x=m.x; s.y=m.y;
  F.hurtMon(m,1,{ref:s,skel:true});
  check(m.target===(ownerFirst?p:s),'주인 우선 거리 '+distance);
}
for (const place of ['field','siege']) {
  const p=setup('archer',3,place), m=mob(1);
  F.hurtPlayer(1,m); release(m); step(.5);
  check(!p.tech.fanReady && loss(m)===40,'들판·성 방어전 장궁수 '+place);
}
for (const cls of ['archer','mage']) {
  const p=setup(cls,5), m=mob(1), behind=mob(2);
  const member={cls,lv:5,grade:'normal',x:p.x,y:p.y,face:1};
  F.hurtPlayer(1,m);
  F.guildAttack(member,[m,behind],.01,false,false,null,0,null);
  const normalDamage=G.guildDamage(member);
  check(loss(m)===normalDamage && !loss(behind) && !F.projs.length && !G.S.skels.length,'길드 대원 평타 '+cls);
  const hero={...member,grade:'hero',cd:0};
  F.guildAttack(hero,[m,behind],.01,false,false,null,0,null);
  check(F.guildAction.get(hero).windup>G.S.t,'영웅 대원 특기 예고 '+cls);
  G.S.t+=.26; F.guildAttack(hero,[m,behind],.01,false,false,null,0,null);
  const specialDamage=G.guildDamage(hero);
  if (cls==='archer') {
    check(loss(m)-normalDamage===Math.ceil(specialDamage/2) && loss(behind)===Math.floor(specialDamage/2),'영웅 궁수 기존 분산 피해');
  } else {
    check(loss(m)-normalDamage===specialDamage && !loss(behind) && F.guildAction.get(hero).zone,'영웅 법사 기존 뼈 지대');
  }
  check(!F.projs.length && !G.S.skels.length,'길드 특기에 주인공 화살·해골 없음 '+cls);
  G.saveGame(); check(G.readSave().v===16 && G.loadGame() && G.S.p.cls===cls && G.S.p.lv===5,'v16 저장 '+cls);
}
for (const cls of ['archer','mage']) {
  const p=setup(cls,3), m=mob(1);
  if (cls==='mage') F.finishSummon();
  F.hurtPlayer(1,m);
  check(p.tech.fanReady || G.S.skels.some(s=>s.bloodReady),'던전 안 충전 '+cls);
  G.exitCave();
  check(!p.tech.fanReady && G.S.skels.every(s=>!s.bloodReady),'던전 퇴장 뒤 충전 해제 '+cls);
}
const others=Object.entries(DATA.CLASSES).filter(([id])=>!['archer','mage','peddler'].includes(id));
const json=JSON.stringify(Object.fromEntries(others));
let hash=2166136261;
for (let i=0;i<json.length;i++) hash=Math.imul(hash^json.charCodeAt(i),16777619);
check(others.length===7 && (hash>>>0).toString(16)==='b85c6b1b','v0.78 다른 일곱 직업 정의');
print('v0.79 통과 · 거리 경계 · 관통 · 부채꼴 · 해골 표적과 개별 강화 · 물약 · Lv3 · 성 방어전·들판·길드 · 7직업 해시 · 저장 v16');
