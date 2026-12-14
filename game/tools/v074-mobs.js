// game/에서 jsc tools/v074-mobs.js -- .
const root = arguments[0] || '.';
load(root+'/tools/v202-monster-fixture.js');
load(root+'/tools/v062-engine.js');
const G = GAME, F = fightTest, DG = DUNGEON;
function check(ok, label) { if (!ok) throw Error(label); }
function same(a,b,label) { check(JSON.stringify(a)===JSON.stringify(b),label); }
function hash(v,h=2166136261) {
  for (const ch of JSON.stringify(v)) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return h>>>0;
}
const shooters = ['rockGob','orcSpear','skelarcher'];
const seats = {cave:2, lookout:1, watch:1, den:0, mine:0, fort:1, crypt:1, spire:1};
// 수정 전 v0.73 원본에서 얻은 일반·고정 배치 전체의 누적 해시.
const original = {cave:4225921652, watch:2455556517, fort:918820858, crypt:1079960845,
  lookout:289850563, den:425099932, mine:4046335147, spire:4044582257};
check(DG.generate('cave',17,1,74).version===74 && hash(originalMonsterDefinitions(DATA.MONSTERS))===3540689066,'새 세대와 종 정의');
for (const [key,def] of Object.entries(DG.definitions)) {
  let h=2166136261;
  for (let gen=60; gen<=73; gen++) for (let f=1; f<=def.floors; f++) {
    h=hash(DG.generate(key,17,f,gen),h);
    h=hash(DG.fixed(key,f,gen),h);
  }
  check(h===original[key],key+' 옛 세대 원본');
  for (const seed of [1,2,3,4,5,6,'fixed']) for (let f=1; f<=def.floors; f++) {
    const layout = gen => seed==='fixed' ? DG.fixed(key,f,gen) : DG.generate(key,seed,f,gen);
    const old=layout(73), now=layout(74);
    if (now.maze) {
      if (key==='den') {
        check(now.rules.basicHitScale===1 && old.rules.basicHitScale===.9,'늑대 굴 평타');
        now.rules.basicHitScale=.9;
        check([...now.rooms,...now.patrols,...now.ambushes].every(g =>
          g.spawns.every(s => !shooters.includes(s.kind))),'늑대 굴에 사수가 없음');
      }
      if (key==='spire' && f>=4) for (const r of now.rooms.filter(r=>r.type==='small')) {
        const prev=old.rooms.find(o=>o.id===r.id);
        const diff=r.spawns.filter((s,i)=>s.kind!==prev.spawns[i].kind);
        const added=Number(prev.spawns.some(s=>s.kind!=='skelarcher'));
        check(diff.length===added && diff.every(s=>s.kind==='skelarcher' && s.deepShooter),'깊은 첨탑의 한 자리');
        r.spawns.forEach((s,i)=>{s.kind=prev.spawns[i].kind; delete s.deepShooter;});
      }
      for (const r of now.rooms.filter(r=>r.waves)) {
        const prev=old.rooms.find(o=>o.id===r.id);
        same(r.waves,prev.waves,'물결 총원');
        for (let w=0;w<r.waves.length;w++) {
          const wave=r.spawns.filter(s=>s.wave===w);
          check(wave.length===r.waves[w] && wave.filter(s=>s.rear).length===seats[key],key+' 자리 수');
          check(wave.filter(s=>shooters.includes(s.kind)).length===seats[key],key+' 실제 사수 수');
          if (key==='watch') check(wave.find(s=>s.rear)?.kind==='skelarcher','감시탑 뒤의 궁수');
        }
        if (seats[key]) r.spawns=prev.spawns;
      }
    }
    now.version=73;
    same(now,old,key+' 다른 방·순찰·매복·장치·보스층');
  }
  for (let gen=60; gen<=73; gen++) {
    startTrial(key,2,17,0,gen);
    const l=G.S.cave.layout, paid=l.rooms[0].id+':0';
    F.dungeonFloorState().paid[paid]=true;
    G.saveGame();
    check(G.readSave().v===16 && G.loadGame() && G.S.cave.progress.generation===gen,'v16 회차 복원 '+gen);
    same(G.S.cave.layout,l,'옛 배치 복원 '+gen);
    check(F.dungeonFloorState().paid[paid],'옛 보상 장부 '+gen);
  }
  function bossActors(gen) {
    startTrial(key,def.floors,1,0,gen);
    const m=G.S.cave.fight.m;
    const actors=[m,...['bigbear','wolfrider','orcrider','slime','ramcrew'].map(kind =>
      F.dungeonSpawn(kind,[m.x,m.y],{hp:1,atk:1,reward:1},false,0,true))];
    check(actors.every(a=>!a.mazeHitCap && !a.splitSlime && !a.mazeBear),key+' 보스방 행동');
    return actors.map(a=>[a.kind,a.x,a.y,a.max,a.d]);
  }
  same(bossActors(74),bossActors(73),key+' 보스·호위·충원');
  if (!seats[key]) continue;
  for (const seed of [1,2,3]) {
    const p=startTrial(key,2,seed,0,74), c=G.S.cave, state=F.dungeonFloorState();
    for (const r of c.layout.rooms.filter(r=>r.waves)) {
      const points=[];
      for (let y=r.y; y<r.y+r.h; y++) for (let x=r.x; x<r.x+r.w; x++) {
        if (F.walkable(x+.5,y+.5) && !r.threshold.includes(y*c.layout.width+x)) points.push([x+.5,y+.5]);
      }
      const origins=[points[0],points.at(-1)];
      for (let w=0; w<2; w++) {
        [p.x,p.y]=origins[w];
        F.updateEncounters(c,state,w ? r.interval+.1 : .01);
      }
      check(c.bars.has(r.id),'닫힌 창살에서 검사');
      for (const m of G.S.mons.filter(m=>m.encounter===r.id)) {
        const s=r.spawns[m.dungeonSlot];
        check(DG.contains(r,m.x,m.y) && F.walkable(m.x,m.y),'창살 안쪽 보행 가능');
        if (!s.rear) continue;
        check(m.kind===s.kind && m.basicAtk===Math.round(m.d.atk*c.layout.rules.basicHitScale),'사수 평타');
        if (s.fence) same([m.homeX,m.homeY],s.at,'기존 방책 초소');
        const origin=origins[m.wave];
        const distance=([x,y])=>Math.hypot(x-origin[0],y-origin[1]);
        const farther=points.filter(at=>distance(at)>distance([m.x,m.y])+1e-8);
        check(farther.length<seats[key],key+' 현재 주인공에서 가장 먼 뒷줄');
        const rim=Math.min(m.x-r.x,r.x+r.w-m.x,m.y-r.y,r.y+r.h-m.y);
        check(rim<=1.5,'벽 쪽 뒷줄');
      }
      check(G.S.mons.filter(m=>m.encounter===r.id).length===r.spawns.length,'두 물결 실제 총원');
    }
  }
}
for (const [key,kind] of [['watch','skelarcher'],['fort','orcSpear'],['cave','rockGob']]) {
  const p=startTrial(key,1,4,0,74), c=G.S.cave, r=c.layout.rooms.find(r=>r.waves);
  [p.x,p.y]=r.center.map(v=>v+.5);
  const i=r.spawns.findIndex(s=>s.rear);
  const m=F.mazeSlot(c,r,i,[p.x+.8,p.y]);
  m.basicAtk=100000;
  Object.assign(m,{state:'windup',windT:0,target:p});
  const before=p.hp;
  F.updateMon(m,.01);
  const shot=F.projs.pop();
  check(m.kind===kind && p.hp===before && shot?.from===m && shot.tgt===p,'보이는 사수 투사체 '+kind);
  shot.onHit();
  check(before-p.hp===Math.floor(p.maxhp*.12),'사수 단발 상한 '+kind);
}
const drops = () => JSON.stringify([G.drops,G.S.p.inv,G.S.p.mats]);
Math.random=rng(17);
G.newGame('knight');
check(G.S.mons.every(m=>!m.splitSlime) && hash(fieldActorRows(G.S.mons))===709673471,'성 앞 첫 들판 원본');
G.unlockStage(2,true);
const parent=G.S.mons.find(m=>m.hitPack===DATA.FIELD1.wide.nests[0] && m.splitSlime);
const p=G.S.p;
function checkSwamp(m,xp,gold) {
  F.killMon(m);
  check(m.young.length===2,'늪 새끼 수');
  for (const child of m.young) {
    const old=[p.xp,p.gold,p.kills], before=drops();
    F.killMon(child); F.killMon(child);
    same([p.xp,p.gold,p.kills],[old[0]+xp,old[1]+gold,old[2]+1],'늪 새끼 한 마리의 경험치·골드');
    check(drops()===before && !G.S.mons.includes(child),'늪 새끼 드랍 없음');
  }
}
checkSwamp(parent,Math.max(1,Math.floor(parent.d.xp/5)),Math.max(1,Math.floor(parent.d.gold/5)));
const fraction=G.S.mons.find(m=>m.splitSlime && !m.dead);
fraction.d={...fraction.d,xp:19,gold:19};
checkSwamp(fraction,3,3);
const tiny=G.S.mons.find(m=>m.splitSlime && !m.dead);
tiny.d={...tiny.d,xp:1,gold:1};
checkSwamp(tiny,1,1);
const {town}=DATA.FIELD1;
const siege=G.startSiege(['bigbear','wolfrider','orcrider','ramcrew','slime'].map(k=>[k,town.x1+1.6,town.y1-2]),{side:'east',test:false});
check(hash(fieldActorRows(siege.mons))===112150829 && siege.mons.every(m=>!m.mazeHitCap && !m.splitSlime),'성 침공 원본');
for (const key of ['cave','den']) {
  const p=startTrial(key,1,1,0,74), c=G.S.cave;
  const group=[...c.groups.values()].find(g=>g.spawns.some(s=>s.kind==='slime'));
  const i=group.spawns.findIndex(s=>s.kind==='slime');
  const m=F.mazeSlot(c,group,i);
  F.killMon(m);
  const kids=G.S.mons.filter(k=>k.smallSlime && !k.dead);
  const original=[p.xp,p.gold,p.kills,drops()];
  check(kids.length===2,'미로 분열');
  for (const child of kids) F.killMon(child);
  same([p.xp,p.gold,p.kills,drops()],original,'미로 새끼 무보상');
}
check(hash(originalMonsterDefinitions(DATA.MONSTERS))===3540689066,'전투 뒤 종 정의');
print('v0.74 홀·늑대 굴·늪 보상·이전 회차·제외 대상 통과');
