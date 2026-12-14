// jsc game/tools/balance-sim.js -- game [place-regex] [seed-count] [levels-csv|recommended] [classes-csv] [roam|stand] [escort-count] [body|prop] [--gear=poor|normal|best] [--skill-stats] [--boss-hit] [--class-gap] [--hunt-time] [--beasts=0|1|3]
const root = arguments[0] || 'game';
const teamFlag=Array.from(arguments).slice(8).find(s=>/^--beasts=[013]$/.test(s));
const loadEngineFile=load;
const heroBeast=Array.from(arguments).includes('--beast-hero');
const classGap=Array.from(arguments).includes('--class-gap');
let bloodCost=0;
if (teamFlag || heroBeast) {
  load(root+'/tools/v092-sample.js');
  globalThis.raceSample=installRaceSample(Number(teamFlag?.slice(-1)||0),heroBeast);
}
if (classGap || teamFlag || heroBeast) {
  globalThis.load=path=>{
    if (!path.endsWith('/js/game.js')) return loadEngineFile(path);
    let src=readFile(path);
    if (globalThis.raceSample) src=raceSample.instrument(src);
    if (classGap) {
      const marker='p.hp -= cost;';
      if (src.split(marker).length!==2) throw Error('혈기 자해 측정 위치');
      src=src.replace(marker,marker+' globalThis.recordBloodCost(cost);');
      globalThis.recordBloodCost=cost=>{bloodCost+=cost;};
    }
    (0,eval)(src);
  };
}
load(root + '/tools/headless-engine.js');
globalThis.load=loadEngineFile;

const D = DATA;
const dt = 1 / 20;
const huntLimit = 90;
const frontLimit = 300;
const cutoffLimit = 60;
const filter = new RegExp(arguments[1] || '.');
const seedCount = Number(arguments[2] || 3);
const recommended = {'field/zone1':1,'field/nest1':1,'mine/7':11,'fort/7':11,'crypt/7':12,'spire/7':12,'cave/5':5,'lookout/5':5,'den/5':8,'watch/5':8,'wide/zone1':6,'west/zone4':10,'north/zone2':13,'fort/1':11,'crypt/4':14,'gate/east':5,'gate/north':14};
const levels = arguments[3]==='recommended' ? [] : (arguments[3] || '5,8,11,14').split(',').map(Number);
const classes = arguments[4] ? arguments[4].split(',') : Object.keys(D.CLASSES);
// 'roam': 들판에서 사거리 밖 14칸까지 가장 가까운 적을 쫓아가며 사냥 (실제 연속 사냥에 가깝게). 기본은 제자리 측정.
const roam = arguments[5] === 'roam';
const bossTarget = arguments[7] || 'body';
if (!['body','prop'].includes(bossTarget)) throw Error('Invalid boss target policy');
const escortCount = Number(arguments[6] || 0);
const options = Array.from(arguments).slice(8);
const gearTier = options.find(s => s.startsWith('--gear='))?.slice(7);
if (gearTier !== undefined && !['poor','normal','best'].includes(gearTier)) throw Error('Invalid gear tier');
const skillStats = options.includes('--skill-stats');
const huntBench = options.includes('--hunt-bench');
const cutOption = options.find(o => o.startsWith('--cut-seeds='));
const cutSeeds = cutOption ? Number(cutOption.split('=')[1]) : huntBench ? 0 : Infinity;
const huntTime=options.includes('--hunt-time');
const reportBossHit = options.includes('--boss-hit');
if (![0,1,2,3].includes(escortCount)) throw Error('Invalid escort count');
if (!Number.isInteger(seedCount) || seedCount < 1 || levels.some(lv => !Number.isInteger(lv) || lv < 1) ||
    classes.some(cls => !D.CLASSES[cls])) throw Error('Invalid simulation arguments');

const town = D.FIELD1.town;
const mid = (town.x0 + town.x1 + 1) / 2;
const edge = town.x1 + 1;
const gates = {
  east: [edge + 1.12, mid, 5], south: [mid, edge + 1.12, 7],
  west: [town.x0 - 1.12, mid, 9], north: [mid, town.y0 - 1.12, 11],
};

const places = [];
function fields(key, field, stage, region = 1) {
  for (const [i, zone] of field.zones.entries()) {
    places.push({ id: key + '/zone' + (i + 1), name: zone.name, stage, region,
      points: [zone.wolf, zone.slime] });
  }
  for (const [i, nest] of field.nests.entries()) {
    places.push({ id: key + '/nest' + (i + 1), name: nest.name, stage, region, points: [nest.at] });
  }
}
fields('field', D.FIELD1.field, 1);
fields('wide', D.FIELD1.wide, 2);
fields('link', D.FIELD1.link, 2);
fields('big', D.FIELD1.big, 2);
// v2.14~2.15 넓힌 땅의 새 둥지·거점(quiet·tier)은 표본에서 뺀다: 옛 둥지만 같은 기준으로 잰다.
const handNests = list => list.filter(nest => !nest.quiet && !nest.tier);
for (const [i,nest] of handNests(D.WORLD_REGIONS.steppe.meadow.nests).entries()) {
  const id = 'steppe/nest'+(i+1);
  places.push({id,name:nest.name,stage:2,region:'steppe',points:[nest.at]});
  recommended[id] = 12;
}
places.push({id:'steppe/boss', name:D.STEPPE_CHIEF.name, region:'steppe', chief:true});
recommended['steppe/boss']=D.STEPPE_CHIEF.level;
for (const [i,nest] of handNests(D.WORLD_REGIONS.plateau.meadow.nests).entries()) {
  const id='plateau/nest'+(i+1);
  places.push({id,name:nest.name,region:'plateau',points:[nest.at]});
  recommended[id]=nest.level;
}
places.push({id:'plateau/boss',name:D.BOSS2.name,region:'plateau',chief:true});
recommended['plateau/boss']=17;
if (huntBench) {
  places.push({id:'basin/boss',name:D.BOSS1.name,stage:2,slimeKing:true});
  Object.assign(recommended, {'basin/boss':10,'field/zone1':5,'plateau/boss':18});
}
const ridge=D.WORLD_REGIONS.plateau.partyHunt;
places.push({id:'plateau/'+ridge.id,name:ridge.name,region:'plateau',points:[ridge.at],pack:ridge});
recommended['plateau/'+ridge.id]=ridge.level;
for (const region of ['waste','taiga','swamp']) if (filter.source.includes(region)) {
  const land=D.WORLD_REGIONS[region];
  for (const [i,nest] of handNests(land.meadow.nests).entries()) {
    const id=region+'/nest'+(i+1);
    places.push({id,name:nest.name,region,points:[nest.at]}); recommended[id]=nest.level;
  }
  const boss=region+'/boss',hunt=region+'/'+land.partyHunt.id;
  places.push({id:boss,name:land.boss.name,region,chief:true},{id:hunt,name:land.partyHunt.name,region,points:[land.partyHunt.at],pack:land.partyHunt});
  recommended[boss]=land.boss.def.level; recommended[hunt]=land.partyHunt.level;
}
const isMeadow=place=>place.region==='swamp' || place.region==='taiga' || place.region==='waste' || place.region==='plateau' || place.region==='steppe';
for (const side of ['west', 'north']) {
  for (const [i, zone] of D.NEWLANDS[side].zones.entries()) {
    places.push({ id: side + '/zone' + (i + 1), name: D.NEWLANDS[side].name + ' ' + (i + 1), stage: 2, points: [zone.at] });
  }
}
for (const [key, def] of Object.entries(DUNGEON.definitions)) {
  for (let floor = 1; floor <= def.floors; floor++) {
    places.push({ id: key + '/' + floor, name: D.NESTS[key].name + ' ' + floor + '층', stage: 2, dungeon: key, floor });
  }
}
for (const region of [1, 2]) {
  for (let floor = 1; floor <= D.TOWERS[region].floors.length; floor++) {
    places.push({ id: 'tower' + region + '/' + floor, name: D.TOWERS[region].name + ' ' + floor + '층', stage: 2, region, tower: true, floor });
  }
}
const gateNames = { east: '동문', south: '남문', west: '서문', north: '북문' };
for (const side in gates) places.push({ id: 'gate/' + side, name: gateNames[side], stage: 2, side });

function setup(place, cls, lv, seed) {
  Math.random = rng(seed);
  localStorage.data.clear();
  GAME.holdPotion(null);
  GAME.newGame(cls,undefined,place.region==='swamp'?{seed}:undefined);
  const { p } = GAME.S;
  if (options.includes('--scale-hero')) p.race='scalefolk';
  if (options.includes('--elf-hero')) p.race='elf';
  if (options.includes('--orc-hero')) p.race='orc';
  p.lv = lv;
  for (const stat of ['atk', 'def', 'hp', 'mp']) p[stat] = p.c.base[stat] + (lv - 1) * p.c.grow[stat];
  p.atk += GAME.gearAtk();
  p.def += GAME.gearDef();
  p.maxhp = p.hp; p.maxmp = p.mp;
  const speed = GAME.speedTier(cls, lv);
  p.speedTier = speed.tier; p.aspd = speed.aspd;
  p.autoPot = p.chain = false;
  p.gold = 0;
  p.dungeons = { watch: { wins: 1 }, fort: { wins: 1 } };
  if (escortCount && GAME.S.stage<2) GAME.unlockStage(2,true);
  if (escortCount) {
    // Hire and depart in town before entering the measured encounter.
    p.gold=5000;
    const g=GAME.guildOf();
    while (g.level<escortCount) GAME.guildUpgrade();
    GAME.depotOf().red=place.chief ? 27 : 24;
    const lineup=options.includes('--front') ? ['knight','lancer','berserker'] : ['archer','knight','thrower'];
    for (const cls of lineup.slice(0,escortCount)) {
      const id=g.nextId++;
      g.recruits.push({id,name:cls,cls,lv,grade:'normal',traits:['steady'],wait:600});
      if (!GAME.guildHire(id) || !GAME.guildAssign(0,id)) throw Error('Cannot form escort');
    }
    if (!GAME.guildOrder(0,'escort')) throw Error('Cannot start escort at '+place.id);
    p.gold=0;
  }
  if (isMeadow(place)) {
    if (place.region==='plateau') p.bossWin1=true;
    Object.assign(p.regions[place.region],{open:true,arrived:true,campFound:true});
    if (!GAME.takeCoach(place.region)) throw Error('Cannot enter steppe');
  }
  if (place.region === 2 && !GAME.travel(2, false, true)) throw Error('Cannot enter highland');
  if (place.stage === 2 && GAME.S.stage < 2) GAME.unlockStage(2, true);
  for (const key of Object.keys(D.NESTS)) {
    if (D.NESTS[key].side !== place.side) GAME.nestSt(key).peace = 3600;
  }
  if (place.slimeKing) {
    const gate = GAME.curReg().boss;
    p.cleared[gate.needStage] = true;
    Object.assign(p.bld, gate.needBld);
    if (!GAME.startBoss()) throw Error('늪 보스 진입 실패');
  } else if (place.chief) {
    [p.x,p.y]=(place.region==='swamp' ? D.SWAMP_MAW : place.region==='taiga' ? D.TAIGA_ALPHA : place.region==='waste' ? D.WASTE_WARLORD : place.region==='plateau' ? D.BOSS2 : D.STEPPE_CHIEF).gate; GAME.update(dt);
    if (!GAME.S.steppeFight) throw Error('족장 전장 진입 실패');
  } else if (place.dungeon) {
    p.dungeons[place.dungeon] = { generation: DUNGEON.version, run: seed, best: 0, wins: 0, rest: place.floor, floors: {} };
    if (!GAME.enterCave(place.dungeon)) throw Error('Cannot enter ' + place.id);
  } else if (place.tower) {
    const bld = p.bld;
    for (const key in bld) bld[key] = 2;
    p.towerBest = { [place.region]: place.floor };
    if (!GAME.startTower(place.floor)) throw Error('Cannot enter ' + place.id);
    for (const key in bld) bld[key] = 0;
  } else if (place.side) {
    [p.x, p.y] = gates[place.side];
    GAME.S.mons.length = 0;
    GAME.defsOf()[gates[place.side][2]] = { t: 'archer', lv: 1 };
  } else {
    const [x, y] = place.points[(seed - 1) % place.points.length];
    if (place.pack) {
      p.x=x-3; p.y=y;
      GAME.update(dt);
      if (!GAME.S.steppePacks.some(pack=>pack.zone===place.pack)) throw Error('선택 무리 생성 실패');
    } else {
      const near = GAME.S.mons.filter(m => Math.hypot(m.homeX - x - .5, m.homeY - y - .5) <= 4)
        .sort((a, b) => Math.hypot(a.homeX - x - .5, a.homeY - y - .5) - Math.hypot(b.homeX - x - .5, b.homeY - y - .5))[0];
      [p.x, p.y] = near ? [near.homeX, near.homeY] : [x + .5, y + .5];
    }
    if (isMeadow(place)) {
      const party=GAME.escortParty();
      if (party) for (const a of GAME.guildMembers(party)) Object.assign(a,{x:p.x,y:p.y,path:null});
    } else GAME.S.mons = GAME.S.mons.filter(m => Math.hypot(p.x - m.homeX, p.y - m.homeY) <= 14);
  }
  GAME.applyGearBench(gearTier, lv);
  return p;
}

function trial(place, cls, lv, seed, cutoff) {
  const p = setup(place, cls, lv, seed);
  bloodCost=0;
  globalThis.raceSample?.prepare(p);
  if (options.includes('--dwarf-hero')) p.race='dwarf';
  const S = GAME.S, initialKills = p.kills, ultimate=[];
  const heal = { red: GAME.potHeal('red'), orange: GAME.potHeal('orange') };
  // Stock and arrows are replenished off-screen to keep weight and encounter time independent.
  p.inv.red = p.inv.orange = 1;
  const carry = GAME.carrySlow();
  const use = { red: 0, orange: 0 };
  const steppe=isMeadow(place);
  const team = steppe && GAME.escortParty() ? GAME.guildMembers(GAME.escortParty()).slice() : [];
  let escortPots = 0;
  for (const member of team) {
    let stock = member.escortRed;
    Object.defineProperty(member, 'escortRed', { configurable:true, enumerable:true,
      get: () => stock, set(value) {
        if (value < stock) escortPots += stock - value;
        stock = value;
      }
    });
  }
  let hp = p.hp, damage = 0, peakHit = 0, peakFrame = 0, enemyDamage = 0, peakEnemyFrame = 0;
  Object.defineProperty(p, 'hp', { enumerable: true, get: () => hp, set(value) {
    if (value < hp) {
      damage += hp - value;
      if (classGap || reportBossHit || steppe) peakHit = Math.max(peakHit, (hp - value) / p.maxhp);
    }
    hp = value;
  } });
  const health = () => p.hp / p.maxhp;
  let start = place.side ? null : S.t;
  let tenthKill = null;
  let cutAt = null, band = 0, frames = 0, elapsed = 0, held = null;
  const pack=place.pack && S.steppePacks.find(group=>group.zone===place.pack);
  const boss = S.steppeFight?.m || S.cave?.fight?.m || S.boss?.m;
  const sideOrigin=boss ? [boss.homeX,boss.homeY] : isMeadow(place) && S.steppePacks.length ? place.points?.[0] : null;
  const limit = place.side ? frontLimit : boss ? 180 : huntLimit;
  const windowFrames = Math.round(4 / dt);
  const damageHistory = new Array(windowFrames).fill(0);
  let peakDamage = 0, windowDamage = 0;
  let sales = 0;
  for (const k in D.LOOT) p.inv[k] = 0;
  const cave = S.cave;
  const rangedAnchor = room => room.spawns.find(s => D.MONSTERS[s.kind]?.range >= 3)?.at ||
    room.center.map(n => n + .5);
  const tower = S.tower;
  const rooms = cave?.layout.rooms || [];
  if (cave?.layout.rest) return { rest: true };
  if (boss) {
    p.x = boss.x;
    p.y = boss.y + GAME.playerRange(p) - .02;
    p.inv.orange = huntBench ? 1 : 0;
  }
  let roomIndex = 0;
  let roomEntered = false;
  const maxFrames = Math.ceil((limit + 180 + (cutoff ? cutoffLimit : 0)) / dt);
  for (let frame = 0; frame < maxFrames && !p.dead; frame++) {
    if (place.side && start == null) {
      if (GAME.wallOf().gates[place.side].firstContact != null) start = S.t;
      else if (S.t >= 180) break;
    }
    if (rooms.length && !S.cave) throw Error('Left dungeon unexpectedly: ' + place.id);
    if (rooms.length) {
      const cleared=cave.progress.floors[cave.floor].rooms;
      while (roomIndex<rooms.length && cleared[rooms[roomIndex].id]) {
        roomIndex++; roomEntered=false;
      }
      if (roomIndex >= rooms.length) break;
      if (!roomEntered) {
        [p.x,p.y]=cave.layout.maze ? rooms[roomIndex].center.map(v=>v+.5) : rangedAnchor(rooms[roomIndex]);
        p.path=null; roomEntered=true;
        const party=GAME.escortParty();
        if (party) for (const a of GAME.guildMembers(party)) Object.assign(a,{x:p.x,y:p.y,path:null});
      }
    }
    let nearest = boss || cave?.layout.maze ? Infinity : roam && !place.side && !place.dungeon && !tower ? 14 : GAME.playerRange(p);
    p.target = null;
    const split = place.slimeKing && S.mons.some(m => m.minion && !m.dead);
    for (const m of S.mons) {
      if (split && !m.minion) continue;
      if (!split && boss && m !== boss && !(bossTarget === 'prop' && m.bossProp)) continue;
      if (place.pack && m.steppeNest!==place.pack) continue;
      if (m.dead || m.gathering && !m.arrived) continue;
      const range = Math.hypot(p.x - m.x, p.y - m.y);
      if (rooms.length) {
        const inRoom = m.encounter === rooms[roomIndex].id && cave.engaged.has(m.encounter);
        const nearbyPatrol = place.id === 'fort/1' && m.patrol && cave.engaged.has(m.encounter) && range <= GAME.playerRange(p);
        if (!inRoom && !nearbyPatrol) continue;
      }
      if (boss && m.bossProp && range <= GAME.playerRange(p)) { p.target = m; break; }
      if (range <= nearest) { nearest = range; p.target = m; }
    }
    // 세 종족에 같은 간격과 거리를 적용하는 이동 교전 비교.
    if (options.includes('--sidestep') && sideOrigin) {
      const side=Math.floor(frame/24)%2 ? 1 : -1;
      const aim={x:sideOrigin[0]+side*2.4,y:sideOrigin[1]+2.2};
      if (frame%24<12 && Math.hypot(p.x-aim.x,p.y-aim.y)>.15) {
        p.target=null; p.moveTo=aim;
      } else p.moveTo=null;
    }
    if (S.steppeFight) {
      const [x,y] = boss.dungeonBoss.arena;
      if (Math.hypot(p.x-x,p.y-y) >= 11) {
        p.target = null;
        p.moveTo = {x,y};
      }
    }
    const damageBefore = damage;
    if ((cls==='knight' || cls==='berserker') && p.target && !p.skillCd) GAME.useSkill();
    if (cls === 'archer') { p.arrows = 10; if (p.target) GAME.useSkill(); }
    if ((p.c.pixel || cls === 'wizard') && p.target && p.skillCd === 0 && !p.c.skill.passive) GAME.useSkill();
    const range=D.skills[cls].slots.button2.botRange;
    if (p.target && !p.skill2Cd && (!range || S.mons.some(m=>!m.dead && (m.target || m===boss) && Math.hypot(m.x-p.x,m.y-p.y)<=range))) {
      const cap=D.skills[cls].slots.ultimate.need;
      const ready=skillStats && cap && p.skillCharge===cap;
      if (GAME.useSkill2() && ready) ultimate.push(+elapsed.toFixed(2));
    }
    if (cls === 'mage' && (p.target || S.mons.some(m => m.target === p)) && S.skels.length < D.skeletonCap(lv)) GAME.useSkill();
    if (cutoff && cutAt == null && p.potsUsed > 0) cutAt = S.t;
    const used=p.potsUsed;
    const next = cutAt == null ? potionResponse(p, held, boss || place.side || escortCount ? .78 : .52) : null;
    if (next !== held) { held = next; GAME.holdPotion(held); }
    p.xp = 0;
    // 돌아다니다 던전 입구를 밟으면 그 자리에서 관측을 끝낸다 (들판 표본에 던전이 섞이지 않게).
    GAME.update(dt);
    if (roam && !place.dungeon && !place.side && !tower && S.cave) break;
    if (held) use[held]+=p.potsUsed-used;
    p.inv.red=1; p.inv.orange=boss && !huntBench ? 0 : 1;
    for (const k in D.LOOT) { sales += p.inv[k] * D.LOOT[k].price; p.inv[k] = 0; }
    if (start != null) {
      const slot = frames % windowFrames;
      const taken = damage - damageBefore;
      if (steppe) {
        const enemy = S.steppeHitTime === S.t ? S.steppeHitTotal : 0;
        enemyDamage += enemy;
        peakEnemyFrame = Math.max(peakEnemyFrame,enemy/p.maxhp);
        peakFrame = Math.max(peakFrame,taken/p.maxhp);
      }
      windowDamage += taken - damageHistory[slot];
      damageHistory[slot] = taken;
      peakDamage = Math.max(peakDamage, windowDamage);
      frames++;
      elapsed += dt;
      if (huntTime && tenthKill==null && p.kills-initialKills>=10) tenthKill=elapsed;
      if (health() >= .30 && health() <= .60) band++;
    }
    if (pack && pack.members.every(m=>m.dead)) break;
    if (place.slimeKing && p.bossWin1 || place.chief && boss?.dead || cave?.victory || (tower && tower !== S.tower) || tower?.phase === 'done' ||
        (cutAt == null && elapsed >= limit - 1e-9) ||
        (cutAt != null && S.t - cutAt >= cutoffLimit - 1e-9)) break;
  }
  GAME.holdPotion(null);
  if (cutoff) return { started: cutAt != null, death: p.dead && cutAt != null ? S.t - cutAt : null };
  const uncollected = GAME.drops.reduce((sum, drop) => sum +
    drop.n * (drop.kind === 'gold' ? 1 : D.LOOT[drop.kind]?.price || 0), 0);
  return { bloodCost, packClear:pack && pack.members.every(m=>m.dead), race:globalThis.raceSample && {...raceSample.values}, peakHit,peakFrame,peakEnemyFrame,enemyDamage,escortPots,escortCost:escortPots*GAME.potPrice('red',1),
    injuries:team.filter(a=>a.escortRed==null).length,ultimate,boss: !!boss, killed: !!boss && (place.slimeKing ? p.bossWin1 : place.chief ? p.regions[place.region].bossFirst : !!cave.victory), bossHp: Math.max(0, boss?.hp || 0),
    tenthKill, huntKills: p.kills - initialKills, peakDamage, elapsed, band, frames, damage, use, death: p.dead, carry,
    income: p.gold + sales + uncollected, cost: GAME.potPrice('red', 1) * use.red + GAME.potPrice('orange', 1) * use.orange, heal };
}

function measure(place, cls, lv) {
  if ((place.side || escortCount) && lv < D.CAVE.minLv) return { locked: true };
  const sum = { huntKills: 0, elapsed: 0, band: 0, frames: 0, damage: 0, red: 0, orange: 0, income: 0, cost: 0, deaths: 0 };
  let totalBloodCost=0, injuries=0, peakHit=0, peakFrame=0, peakEnemyFrame=0, enemyDamage=0, escortPots=0, escortCost=0;
  const raceTotals={};
  const survival = [], bossTrials = [], huntTimes=[];
  let clears=0, kills = 0, killSeconds = 0, remainingHp = 0, boss = false, maxPressure4s = 0;
  const interval = Math.ceil(D.STR.hold.every / dt - 1e-9) * dt;
  let heal, carry, cutoffSamples = 0;
  for (let seed = 1; seed <= seedCount; seed++) {
    const r = trial(place, cls, lv, seed, false);
    for (const [k,v] of Object.entries(r.race||{})) raceTotals[k]=(raceTotals[k]||0)+v;
    if (r.packClear) clears++;
    if (r.rest) return { rest: true };
    totalBloodCost+=r.bloodCost;
    peakHit=Math.max(peakHit,r.peakHit);
    if (isMeadow(place)) {
      injuries += r.injuries;
      escortPots += r.escortPots;
      escortCost += r.escortCost;
      enemyDamage += r.enemyDamage;
      peakFrame = Math.max(peakFrame,r.peakFrame);
      peakEnemyFrame = Math.max(peakEnemyFrame,r.peakEnemyFrame);
    }
    if (r.tenthKill!=null) huntTimes.push(r.tenthKill);
    boss = r.boss;
    if (r.killed) { kills++; killSeconds += r.elapsed; }
    remainingHp += r.bossHp;
    if (boss) bossTrials.push({ seed, ...(reportBossHit ? {peakHit:r.peakHit} : {}), ...(skillStats ? {ultimate:r.ultimate} : {}), outcome: r.killed ? 'kill' : r.death ? 'death' : 'timeout',
      elapsed: +r.elapsed.toFixed(2), bossHp: r.bossHp });
    maxPressure4s = Math.max(maxPressure4s, 100 * r.peakDamage * interval / (4 * r.heal.red));
    heal = r.heal; carry = r.carry;
    for (const k of ['huntKills', 'elapsed', 'band', 'frames', 'damage', 'income', 'cost']) sum[k] += r[k];
    sum.deaths += +r.death;
    sum.red += r.use.red; sum.orange += r.use.orange;
    if (place.pack || seed > cutSeeds) continue;
    if (!r.use.red && !r.use.orange) { survival.push(null); continue; }
    const cut = trial(place, cls, lv, seed, true);
    cutoffSamples += +cut.started;
    survival.push(cut.death);
  }
  survival.sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
  const pots = sum.red + sum.orange;
  const rate = n => sum.elapsed ? n * 60 / sum.elapsed : null;
  const weightPerMinute = rate(sum.red * D.POTIONS.red.w + sum.orange * D.POTIONS.orange.w);
  const round = n => n == null ? null : +n.toFixed(2);
  return {
    ...(classGap || reportBossHit ? {singleHitPct:100*peakHit} : {}),
    ...(classGap ? {selfPressure:round(100*totalBloodCost*interval/(sum.elapsed*heal.red))} : {}),
    ...(place.pack ? {clears} : {}),
    ...(huntTime ? {hunts:huntTimes.length, tenthKill:huntTimes.length===seedCount ? round(huntTimes.reduce((a,b)=>a+b,0)/seedCount) : null} : {}),
    ...(teamFlag ? {race:raceTotals} : {}),
    ...(isMeadow(place) ? {injuries,escortPots:round(rate(escortPots)),
      partyCost:round(rate(sum.cost+escortCost)),peakHitPct:round(100*peakHit),
      peakFramePct:round(100*peakFrame),peakEnemyFramePct:round(100*peakEnemyFrame),
      enemyPressure:round(100*enemyDamage*interval/(sum.elapsed*heal.red))} : {}),
    ...(boss ? { kills, deathCount: sum.deaths, timeouts: seedCount - kills - sum.deaths,
      killTime: round(kills ? killSeconds / kills : null), bossHp: round(remainingHp / seedCount), bossTrials } : {}),
    ...(huntBench || !place.dungeon && !place.side && !place.tower ? { killsPerMinute: round(rate(sum.huntKills)) } : {}),
    maxPressure4s: round(maxPressure4s),
    pressure: round(sum.elapsed ? 100 * sum.damage * interval / (sum.elapsed * heal.red) : null),
    hpBand: round(sum.frames ? 100 * sum.band / sum.frames : null),
    cutoff: round(survival[Math.floor((survival.length - 1) / 2)]),
    cutoffSamples, cutoffDeaths: survival.filter(x => x != null).length,
    pots: round(rate(pots)), income: round(rate(sum.income)), cost: round(rate(sum.cost)),
    coverage: round(sum.cost ? 100 * sum.income / sum.cost : null),
    costShare: round(sum.income ? 100 * sum.cost / sum.income : null),
    deaths: round(100 * sum.deaths / seedCount),
    supplies: round(weightPerMinute ? carry / weightPerMinute : null),
    duration: round(sum.elapsed / seedCount),
  };
}

for (const place of places.filter(p => filter.test(p.id))) {
  if (!levels.length && !recommended[place.id]) continue;
  for (const cls of classes) for (const lv of (levels.length ? levels : [recommended[place.id]])) {
    print(JSON.stringify({ id: place.id, name: place.name, cls, lv, seeds: seedCount, ...(gearTier ? {gear:gearTier} : {}), ...(bossTarget === 'prop' ? {bossTarget} : {}), ...(escortCount?{escortCount}:{}), ...measure(place, cls, lv) }));
  }
}
