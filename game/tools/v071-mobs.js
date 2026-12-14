// game/에서 jsc tools/v071-mobs.js -- .
const root = arguments[0] || '.';
load(root + '/tools/v062-engine.js');
const F = fightTest, G = GAME, DG = DUNGEON;
function check(ok, name) { if (!ok) throw Error(name); }
function setup(key = 'cave', gen = DG.version, party = 0) {
  const p = startTrial(key, 1, 17, party, gen);
  const c = G.S.cave, hall = c.layout.rooms.find(r => r.waves);
  G.S.mons = [];
  [p.x, p.y] = hall.center.map(v => v + .5);
  return { p, c, hall, state: F.dungeonFloorState() };
}
function slot(room, i, kind, x, y) {
  room.spawns[i].kind = kind;
  const m = F.mazeSlot(G.S.cave,room,i);
  Object.assign(m, { x, y, homeX: x, homeY: y });
  return m;
}
function ignite(m) {
  F.updateMon(m,.01);
  check(m.state === 'mazeFuse' && m.fuseLeft === 1, '근접 점화');
}
function ledger(p) {
  return [p.gold,p.xp,p.kills,p.inv.red,p.inv.jelly,p.mats.weapon,p.mats.armor,G.nestSt('cave').pressure];
}
for (const who of ['hero','escort','skeleton']) {
  const { p,hall,state } = setup('cave',71,1);
  const a = G.guildMembers(G.escortParty())[0];
  a.lv = 1; a.xp = 0;
  const m = slot(hall,0,'bomber',p.x+1.3,p.y);
  p.x -= .25;
  F.updateMon(m,.01);
  check(m.state==='chase',who+' 점화 거리 밖');
  p.x += .25;
  ignite(m);
  const hp = p.hp, before = ledger(p);
  const sk = {x:p.x,y:p.y,hp:20};
  G.S.skels.push(sk);
  Object.assign(a,{x:p.x,y:p.y});
  Math.random = () => 0;
  F.hurtMon(m,m.hp,who === 'escort' ? {adventurer:a,facility:true} : who === 'hero' ? {ref:p} : {ref:sk,skel:true});
  const after = ledger(p);
  check(m.dead && !m.detonated && state.paid[hall.id+':0'] && p.hp === hp,who+' 불발');
  check(p.gold-before[0] === m.d.gold && p.xp-before[1] === m.d.xp && p.kills-before[2] === 1 &&
    p.inv.red-before[3] === 1 && p.inv.jelly-before[4] === 1 && p.mats.weapon-before[5] === 1 &&
    a.xp === (who === 'escort' ? m.d.xp : 0),who+' 원본 보상');
  F.killMon(m,a); F.updateMon(m,1.1);
  check(JSON.stringify(after) === JSON.stringify(ledger(p)) && p.hp === hp && a.xp === (who === 'escort' ? m.d.xp : 0),who+' 중복 지급');
}

// Measure the projected width of the fill on the normal draw path at two fuse times.
{
  const {p,c,hall,state}=setup();
  F.exploreMaze(c,state); F.camera();
  const m=slot(hall,0,'bomber',p.x+1.3,p.y);
  ignite(m);
  let xs=[], widths=[];
  const old=[context.beginPath,context.moveTo,context.lineTo,context.fill];
  context.beginPath=()=>{xs=[];};
  context.moveTo=context.lineTo=x=>xs.push(x);
  // v1.08 자폭 예고 안쪽의 황동 채움을 찾아 반경이 자라는지 잰다.
  context.fill=()=>{if(context.fillStyle==='#e8a63f99') widths.push(Math.max(...xs)-Math.min(...xs));};
  F.updateMon(m,.25); G.draw();
  F.updateMon(m,.50); G.draw();
  [context.beginPath,context.moveTo,context.lineTo,context.fill]=old;
  check(widths.length===2 && widths[0]>0 && Math.abs(widths[1]/widths[0]-3)<.15,'점화 원이 차오르는 그리기');
}

for (const dodge of [false,true]) {
  const {p,c,hall,state} = setup();
  p.maxhp = p.hp = 15;
  const m = slot(hall,0,'bomber',p.x+1.3,p.y);
  // All other original slots, including the previous wave, have been resolved.
  for (const r of c.layout.rooms.filter(r=>r.waves && r!==hall)) state.rooms[r.id]=true;
  state.waves[hall.id] = hall.waves.length;
  hall.spawns.forEach((_,i)=>{if(i) state.paid[hall.id+':'+i]=true;});
  c.engaged.add(hall.id); c.bars.set(hall.id,new Set(hall.threshold));
  const rewards = JSON.stringify(ledger(p)), hp = p.hp;
  ignite(m);
  const x = m.x, y = m.y;
  if (dodge) p.x -= 2;
  for (let i=0;i<99;i++) F.updateMon(m,.01);
  check(!m.dead && m.x===x && m.y===y && p.hp===hp && !state.rooms[hall.id], '99틱 제자리 예고');
  F.updateMon(m,.01); F.updateMon(m,.5);
  check(m.dead && m.detonated && p.hp===hp-(dodge?0:1), '범위 이탈·12% 상한·1회 폭발');
  check(rewards === JSON.stringify(ledger(p)) && state.paid[hall.id+':0'] && state.rooms[hall.id] &&
    !c.bars.has(hall.id) && state.cleared && DG.stairsReady(c.layout,state), '무보상·창살·계단 개방');
  G.saveGame();
  check(G.loadGame() && F.dungeonFloorState().paid[hall.id+':0'] && F.dungeonFloorState().cleared, '자폭 뒤 저장');
}
{
  const {p,hall,c,state} = setup('cave',71,1);
  const a = G.guildMembers(G.escortParty())[0];
  a.lv=1; a.xp=0;
  const m=slot(hall,0,'bomber',p.x+1,p.y), next=slot(hall,1,'bomber',m.x+.4,m.y);
  const casualty=slot(hall,2,'slime',m.x,m.y+.4);
  const covered=slot(hall,3,'slime',m.x+1,m.y);
  const distant=slot(hall,4,'slime',m.x+2,m.y);
  const outsider=slot(c.layout.rooms.find(r=>r!==hall),0,'slime',m.x,m.y-.4);
  ignite(m);
  c.bars.set(hall.id,new Set([Math.floor(covered.y)*c.layout.width+Math.floor(covered.x)]));
  c.doors.add(Math.floor(covered.y)*c.layout.width+Math.floor(covered.x));
  casualty.hp=1;
  const before=ledger(p);
  Math.random=()=>0;
  F.updateMon(m,1);
  check(next.hp===next.max-m.d.atk && next.state==='chase' && !next.dead && !next.detonated && next.target===p, '오폭 한 번·연쇄 없음');
  check(casualty.dead && !covered.dead && [covered,distant,outsider].every(o=>o.hp===o.max), '오폭 시야·거리·교전');
  check(p.kills-before[2]===1 && p.gold-before[0]===casualty.d.gold && p.xp-before[1]===casualty.d.xp &&
    p.inv.red-before[3]===1 && p.inv.jelly-before[4]===1 && p.mats.weapon-before[5]===1 &&
    state.paid[hall.id+':0'] && state.paid[hall.id+':2'] && a.xp===0, '오폭 막타 보상·동행 경험치');
  F.updateMon(m,.1); F.killMon(casualty,a);
  check(next.hp===next.max-m.d.atk && p.kills-before[2]===1 && a.xp===0,'오폭 중복 없음');
}

for (const key of ['cave','lookout','mine','fort']) for (const seed of [1,2,3,4,5,6,'fixed']) {
  for (const f of [1,2,4,5].filter(f=>f<DG.definitions[key].floors)) {
    const make=gen=>seed==='fixed'?DG.fixed(key,f,gen):DG.generate(key,seed,f,gen);
    const groups=L=>[...L.rooms,...L.patrols,...L.ambushes];
    const old=groups(make(70)), now=groups(make(71));
    check(now.length===old.length && now.every((g,i)=>g.id===old[i].id && g.spawns.length===old[i].spawns.length),'방·슬롯 수');
    const all=now.flatMap(g=>g.spawns);
    check(!all.some(s=>s.elite && s.kind==='bomber'),'폭탄 열쇠 정예');
    if(key==='fort') check(!all.some(s=>['goblin','bomber','rockGob'].includes(s.kind)),'요새 편성');
    if(key==='cave') check(all.filter(s=>s.kind==='wolf').length===(f===4?1:0),'굴 손님');
  }
}

// v0.70 원본에서 기록한 전체 배치 해시. 세대마다 일반 생성과 고정 생성 순서다.
const previousLayouts = {
  cave:['1176e98a','7ff7b037','34acfa4','a6e10e70','b8108568','7744030a','6a4b249','a916a769','bbe60311','b63544e1'],
  lookout:['d455776b','805380de','5b255e3e','9097e800','a2741258','7bb28124','2ed1c321','f281a104','54ea7bc5','75b4c6e8'],
  mine:['dc17a93','fd1c0670','4f8e020','2e992e0','c05e5da5','36e221d1','754d93e8','7ea9578d','966299cc','28a6e50d'],
};
for (const key of ['lookout','mine']) {
  const {p,hall}=setup(key,71);
  const m=slot(hall,0,'bomber',p.x+1,p.y);
  m.atkCd=0; F.updateMon(m,.01);
  check(!m.mazeBomb && m.state==='windup',key+' 보류한 자폭');
}
for (const [key,hashes] of Object.entries(previousLayouts)) {
  let i=0;
  for (const gen of [60,61,62,63,70]) for (const fixed of [false,true]) {
    let h=2166136261;
    for (const f of [1,2,4,5].filter(f=>f<DG.definitions[key].floors)) {
      const layout=fixed?DG.fixed(key,f,gen):DG.generate(key,17,f,gen);
      for (const ch of JSON.stringify(layout)) h=Math.imul(h^ch.charCodeAt(0),16777619);
    }
    check((h>>>0).toString(16)===hashes[i++],key+' 이전 배치 '+gen);
  }
}
for (const gen of [60,61,62,63,70]) {
  startTrial('cave',2,17,0,gen);
  const c=G.S.cave, id=c.layout.rooms[0].id+':0';
  F.dungeonFloorState().paid[id]=true;
  G.saveGame();
  check(G.loadGame() && G.readSave().v===16 && G.S.cave.progress.generation===gen && F.dungeonFloorState().paid[id], 'v16 이전 회차 복원 '+gen);
  const L=G.S.cave.layout, m=F.dungeonSpawn('goblin',L.entry,L.rules,false,1);
  check(m.max===Math.round(58*L.rules.hp) && m.d.atk===Math.round(13*L.rules.atk) && m.d.spd===2.1 && m.d.aspd===.65 && !m.d.assistRange,'이전 고블린 '+gen);
  if (L.patrols) {
    const r=L.patrols[0], b=slot(r,0,'bomber',...L.entry);
    check(!b.mazeBomb,'이전 폭탄 '+gen);
  }
}
{
  const d=DATA.MONSTERS;
  for (const [kind,stats] of Object.entries({slime:[58,13,2.1,.65],rockGob:[44,11,2,.5],bomber:[48,10,2.5,.65],gobChief:[86,17,3.4,.8]})) {
    const m=d[kind];
    check(JSON.stringify([m.hp,m.atk,m.spd,m.aspd])===JSON.stringify(stats) && !m.assistRange,kind+' 복사 수치');
  }
  check(d.goblin.hp===46 && d.goblin.atk===10 && d.goblin.spd===2.7 && d.goblin.aspd===.9,'일반 고블린 능력');
  check(!d.slime.aggro && d.goblin.xp===12 && d.goblin.gold===8 && d.goblin.loot==='jelly' && d.goblin.lootP===.65,'슬라임 성격·고블린 보상');
}
{
  const {p,c,hall}=setup();
  const m=slot(hall,0,'goblin',p.x,p.y), near=slot(hall,1,'goblin',p.x+3.9,p.y);
  const far=slot(hall,2,'goblin',p.x-4.1,p.y), blocked=slot(hall,3,'goblin',p.x,p.y+3);
  for(const o of [near,far,blocked]) Object.assign(o,{target:null,state:'reserve'});
  c.doors.add((Math.floor(p.y)+1)*c.layout.width+Math.floor(p.x));
  F.hurtMon(m,1,{ref:p});
  check(near.target===p && near.state==='chase' && !far.target && !blocked.target,'이미 싸우는 고블린 피격·시야·4칸');
}
{
  G.newGame('knight'); G.unlockStage(2,true);
  const {p}=G.S, town=DATA.FIELD1.town, y=(town.x0+town.x1+1)/2, x=town.x1+1;
  const fieldBomb=G.S.mons.find(o=>o.kind==='bomber' && !o.siege);
  check(fieldBomb && !fieldBomb.mazeBomb,'들판 폭탄');
  G.S.mons=[fieldBomb]; Object.assign(p,{x:fieldBomb.x,y:fieldBomb.y});
  Object.assign(fieldBomb,{target:p,state:'chase',atkCd:0});
  F.updateMon(fieldBomb,.01);
  check(fieldBomb.state==='windup','들판 폭탄 평타');
  G.S.mons=[];
  [p.x,p.y]=[x+1.1,y];
  const gate=G.wallOf().gates.east, max=G.gateMax(G.wallOf()), hp=p.hp;
  const sg=G.startSiege([['bomber',x+.65,y]],{side:'east',test:false});
  for(let i=0;i<59;i++) G.update(1/60);
  check(gate.hp===max && !sg.mons[0].dead && !sg.mons[0].mazeBomb,'성문 예고');
  for(let i=0;i<33;i++) G.update(1/60);
  check(gate.hp===max-18 && hp>p.hp && !sg.mons.length,'성문 자폭');
}
print('v0.71 점화·오폭·보상·진행·호응·세대 복원·성문 통과');
