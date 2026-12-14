// game/에서 jsc tools/v072-mobs.js -- .
const root = arguments[0] || '.';
load(root+'/tools/v202-monster-fixture.js');
load(root + '/tools/v062-engine.js');
const F = fightTest, G = GAME, DG = DUNGEON;
const scales = { cave:.90, lookout:.90, watch:.85, den:.90, mine:.85, fort:.90, crypt:.90, spire:.88 };
const blast = { cave:14, lookout:10, mine:15 };
function check(ok, label) { if (!ok) throw Error(label); }
function same(a, b, label) { check(JSON.stringify(a) === JSON.stringify(b), label); }
function hash(value, h = 2166136261) {
  for (const ch of JSON.stringify(value)) h = Math.imul(h ^ ch.charCodeAt(0),16777619);
  return h >>> 0;
}
// v0.71 원본의 종 정의 전체와 던전별 일반·고정 생성 전체(씨앗 17).
const layouts71 = { cave:3956570309, watch:44016058, fort:679570421, crypt:1379131172,
  lookout:3565088742, den:713261945, mine:2744292899, spire:3459756197 };
check(DG.version >= 72 && DG.generate('cave',17,1).version === DG.version && DG.generate('cave',17,1,72).version === 72 && hash(originalMonsterDefinitions(DATA.MONSTERS)) === 3540689066, '새 세대와 원본 종 정의');
for (const [key, def] of Object.entries(DG.definitions)) {
  let h = 2166136261;
  for (let floor = 1; floor <= def.floors; floor++) {
    for (const make of [gen => DG.generate(key,17,floor,gen), gen => DG.fixed(key,floor,gen)]) {
      const old = make(71), now = make(72);
      h = hash(old,h);
      if (now.maze) {
        check(now.rules.basicHitScale === scales[key], key+' '+floor+'층 평타 배율');
        delete now.rules.basicHitScale;
      }
      now.version = 71;
      same(now,old,key+' '+floor+'층 배치·정예·쉼터·보스');
    }
  }
  check(h === layouts71[key],key+' 세대 71 원본 배치와 수치');

  // 실제 방·홀·매복·순찰·정예 생성 경로. 정예 배율도 적용한 뒤 한 번만 감산한다.
  startTrial(key,2,17,0,72);
  const c = G.S.cave;
  for (const group of c.groups.values()) for (let i=0; i<group.spawns.length; i++) {
    const m = F.mazeSlot(c,group,i);
    check(m.basicAtk === Math.round(m.d.atk * scales[key]),key+' '+group.id+' 개체 평타');
    check((m.mazeBomb || 0) === (m.kind === 'bomber' && !m.elite ? blast[key] || 0 : 0),key+' 자폭 대상');
  }
  // 실제 명중 피해. 원거리 투사체는 발사 시 무피해이며 도착 콜백으로 맞는다.
  const p = G.S.p, hall = c.layout.rooms.find(r => r.waves);
  [p.x,p.y] = hall.center.map(v => v+.5);
  const eliteBomb = F.mazeSlot(c,{id:hall.id,spawns:[{kind:'bomber',at:[p.x+.5,p.y],elite:true}]},0);
  eliteBomb.atkCd = 0; F.updateMon(eliteBomb,.01);
  check(!eliteBomb.mazeBomb && eliteBomb.state==='windup',key+' 정예 폭탄은 평타');
  p.def = 3;
  for (const kind of ['goblin','rockGob','orcSpear','skelarcher']) {
    G.S.mons = [];
    const m = F.mazeSlot(c,{id:hall.id,spawns:[{kind,at:[p.x+.5,p.y],elite:true}]},0);
    Object.assign(m,{state:'windup',windT:0,target:p});
    const before = p.hp;
    F.updateMon(m,.01);
    if (kind !== 'goblin') {
      const shot = F.projs.pop();
      check(p.hp === before && shot?.from === m && shot.tgt === p,kind+' 투사체');
      shot.onHit();
    }
    check(before-p.hp === Math.min(Math.floor(p.maxhp*.12), DATA.dmg(Math.round(m.d.atk*scales[key]),1,1,p.def)),key+' '+kind+' 명중 피해');
    p.hp = before;
  }
}

function untouched(m) { return m.basicAtk == null && !m.mazeBomb; }
function bossActors(key, gen) {
  const p = startTrial(key,DG.definitions[key].floors,17,0,gen);
  const boss = G.S.cave.fight.m, rows = [];
  p.hp = p.maxhp = 100000;
  [p.x,p.y] = [boss.x,boss.y+1];
  const seen = new Set();
  for (let i=0; i<700; i++) {
    if (i===30 || i===350) boss.hp = boss.max * (i===30 ? .68 : .32);
    G.S.t += .05; F.updateMon(boss,.05);
    for (const m of G.S.mons) if (!seen.has(m)) {
      check(untouched(m),key+' 보스·호위·충원 제외');
      seen.add(m); rows.push([m.kind,m.d,m.max]);
    }
  }
  return rows;
}
for (const key of Object.keys(scales)) {
  const old = bossActors(key,71), now = bossActors(key,72);
  same(now,old,key+' 보스방 개체 수와 수치');
  if (key==='cave') check(old.length >= 4,'고블린 왕 호위·충원 실제 생성');
}

for (const key of ['cave','lookout','mine']) for (const gen of [60,61,62,63,70,71,72]) {
  startTrial(key,2,17,0,gen);
  const original = G.S.cave.layout, paid = original.rooms[0].id+':0';
  F.dungeonFloorState().paid[paid] = true;
  G.saveGame();
  check(G.readSave().v === 16 && G.loadGame() && G.S.cave.progress.generation === gen &&
    F.dungeonFloorState().paid[paid],key+' 저장 복원 '+gen);
  const {p,cave:c} = G.S;
  same(c.layout,original,key+' 복원한 배치 '+gen);
  if (!c.layout.maze) {
    check(!c.layout.rules.basicHitScale && G.S.mons.every(untouched),'옛 방 수치 '+gen);
    continue;
  }
  const at = c.layout.rooms[0].center.map(v => v+.5);
  [p.x,p.y] = at; G.S.mons = [];
  const expected = gen===72 ? blast[key] : gen===71 && key==='cave' ? 5 : 0;
  const m = F.mazeSlot(c,{id:c.layout.rooms[0].id,spawns:[{kind:'bomber',at}]},0);
  const origAtk = Math.round(DATA.MONSTERS.bomber.atk*c.layout.rules.atk);
  check(m.d.atk===origAtk && (m.basicAtk ?? origAtk)===(gen===72 ? Math.round(origAtk*scales[key]) : origAtk),'복원 평타 '+key+gen);
  m.atkCd = 0; F.updateMon(m,.01);
  if (expected) {
    const hp = p.hp;
    check(m.state==='mazeFuse' && m.fuseLeft===1,key+' 1초 점화 '+gen);
    F.updateMon(m,.99);
    check(p.hp===hp && !m.dead,'예고 중 피해 없음');
    F.updateMon(m,.01);
    check(m.detonated && m.dead && hp-p.hp===expected,key+' 실제 자폭 피해 '+gen);
  } else check(!m.mazeBomb && m.state==='windup',key+' 옛 폭탄 평타 '+gen);
}

// v0.71에서 기록한 들판·성 침공·탑 개체의 종, 최대 체력, 전투 수치.
function actorHash(mons) { return hash(mons.map(m => [m.kind,m.max,m.d])); }
// 이 표본은 v1.65 이전 벌판과 서쪽 들판의 개체 수치를 직렬화한다.
const {hp:wideHp}=DATA.HUNT.wide, {atk:westAtk}=DATA.HUNT.west;
DATA.HUNT.wide.hp=.94;
DATA.HUNT.west.atk=1.40;
Math.random = rng(17);
G.newGame('knight'); G.unlockStage(2,true);
check(actorHash(G.S.mons)===3314699483 && G.S.mons.every(untouched),'들판');
DATA.HUNT.wide.hp=wideHp;
DATA.HUNT.west.atk=westAtk;
const {p} = G.S, town=DATA.FIELD1.town, x=town.x1+1, y=(town.x0+town.x1+1)/2;
const sg=G.startSiege([['goblin',x+.6,y],['bomber',x+.65,y]],{side:'east',test:false});
check(actorHash(sg.mons)===1473190430 && sg.mons.every(untouched),'성 침공');
for (const region of [1,2]) {
  G.newGame('knight'); G.unlockStage(2,true);
  if (region===2) check(G.travel(2,false,true),'고원 이동');
  const p=G.S.p, floor=DATA.TOWERS[region].floors.length;
  for (const k in p.bld) p.bld[k]=2;
  p.towerBest = {[region]:floor};
  check(G.startTower(floor),'탑 입장 '+region);
  for (let i=0;i<50;i++) G.update(.05);
  const m=G.S.boss?.m;
  check(m?.towerBoss && untouched(m) && actorHash([m])===[633337683,213601827][region-1],'탑 중간 보스 '+region);
}
check(hash(originalMonsterDefinitions(DATA.MONSTERS))===3540689066,'전투 후 종 정의 보존');
print('v0.72 미로 평타·자폭·저장 복원·제외 대상 통과');
