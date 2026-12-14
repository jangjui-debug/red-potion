// game/에서 jsc tools/v212-basin.js -- .
const root=arguments[0] || '.',dt=.05,originalRead=readFile;
globalThis.readFile=path=>{
  const source=originalRead(path);
  return path.endsWith('/js/game.js')?source.replace('  window.GAME = {',
    '  window.basinQA={findPath,fieldSpawnable};\n  window.GAME = {'):source;
};
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let world=enter(2),hero=world.localActor;
const field=D.FIELD1,rules=field.rules,h=world.fieldHorde,center=field.center+.5;
function placements(horde){
  return JSON.stringify(horde.groups.map(g=>[g.id,g.formation,g.rank,g.route?.legs || [g.x,g.y],g.members.map(m=>m.kind)]));
}
const initialPlacement=placements(h);
check(field.size===512 && field.center===field.size/2,'분지 크기와 성 중심');
check(h.camps.length===24 && field.entrances.length===8,'거점과 입구 수');
const sectors=D.WORLD_REGIONS.basin.wideHorde.sectors,layout=field.layout(rules.seed);
check(JSON.stringify(layout)===JSON.stringify(field.layout(rules.seed)),'같은 시드');
check(JSON.stringify(layout)!==JSON.stringify(field.layout(rules.seed+1)),'다른 시드');
const radius=(x,y)=>Math.hypot(x-center,y-center);
for(const s of sectors){
  const camps=h.camps.filter(c=>c.side===s.id),stones=field.stones[s.id];
  check(JSON.stringify(s.strongholds)===JSON.stringify(layout[s.id]),'실제 배치 '+s.id);
  for(const [tier,count] of Object.entries({outpost:3,village:2,hq:1}))
    check(camps.filter(c=>c.tier===tier).length===count,'방면 등급 '+s.id+'/'+tier);
  for(const [i,c] of camps.entries()){
    const band=rules.sites[i].band,r=radius(c.x,c.y);
    check(r<=rules.bands[band] && (!band || r>rules.bands[band-1]),'띠 경계 '+c.id);
    check(c.rank===s.bands[band].rank && h.roadDistance(c.x,c.y)>=rules.roadClearance,'등급·길 간격 '+c.id);
    check(camps.every(o=>o===c || Math.hypot(c.x-o.x,c.y-o.y)>=rules.minCampGap),'거점 간격');
  }
  check(s.bands[0].rank<s.bands[1].rank && s.bands[1].rank<s.bands[2].rank,'거리 등급');
  check(Math.abs(radius(...stones)-rules.ring)<1,'표석 거리');
  for(const [dx,dy] of [[3,0],[-3,0],[0,3],[0,-3]])check(h.onRoad(stones[0]+dx,stones[1]+dy),'네거리 '+s.id);
  const gate=F.castle().gates[s.id],from=[gate.x+gate.dx*2,gate.y+gate.dy*2];
  const goals=[stones,field.exits[s.id],...camps.map(c=>[c.x,c.y])];
  if(s.id==='north')goals.push(field.exits.plateau);
  for(const key of s.entrances){
    const e=field.entrances.find(e=>e.key===key);
    check(radius(...e.at)>rules.bands[1] && radius(...e.at)<=rules.bands[2],'외곽 굴 '+key);
    goals.push(e.at);
  }
  for(const target of goals){
    const path=basinQA.findPath(...from,...target,true),last=path.at(-1);
    check(last && Math.hypot(last[0]-target[0],last[1]-target[1])<1 && path.every(at=>F.walkable(...at)),'실제 길찾기 '+s.id+' '+target);
  }
}
for(const at of [field.link.back,...D.WORLD_REGIONS.basin.links.map(l=>l.arrival).filter(Boolean),
  D.HOMELANDS.spring_hollow.parentLink.parentAt,...Object.values(D.HOMELANDS).map(h=>h.parentLink?.basinAt).filter(Boolean)])
  check(F.walkable(...at),'고향·바깥 땅 복귀 위치 '+at);
const covered=new Uint8Array(field.size**2);
for(const g of h.groups.filter(g=>!g.wave && !g.route)){
  for(let j=Math.max(0,Math.floor(g.y-25));j<Math.min(field.size,g.y+25);j++)
    for(let i=Math.max(0,Math.floor(g.x-25));i<Math.min(field.size,g.x+25);i++)
      if(Math.hypot(g.x-i-.5,g.y-j-.5)<=25)covered[j*field.size+i]=1;
}
let checked=0;
for(let y=0;y<field.size;y++)for(let x=0;x<field.size;x++)if(basinQA.fieldSpawnable(x+.5,y+.5)){
  check(covered[y*field.size+x],'무리 없는 칸 '+[x,y]);checked++;
}
check(h.groups.filter(g=>g.type==='squad' && g.members.some(m=>m.elite)).length===4,'사이 땅 정예');
const sig=()=>JSON.stringify([hero.cls,hero.lv,hero.xp,hero.gear,hero.vault,hero.dungeons.cave.best]);
hero.lv=7;hero.xp=17;hero.vault.gold=231;hero.dungeons={cave:{best:2}};const heroBefore=sig();
check(G.saveGame(),'저장');
const old=G.readSave();
Object.assign(old,{v:15,pos:[158.5,102.5],holds:[{id:'east-camp-3',wait:60,pop:0}],waystones:undefined});
localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
check(G.loadGame(),'v2.11r 저장 복원');world=G.S.world;hero=world.localActor;
check([hero.x,hero.y].join()===field.spawn.join() && sig()===heroBefore,'성에서 캐릭터·창고·굴 복원');
check(placements(world.fieldHorde)===initialPlacement,'전체 편성·길·무리 자리 재현');
check(world.fieldHorde.camps.length===24 && world.fieldHorde.camps.every(c=>c.fallUntil==null),'거점 초기화');
const peer={...hero,id:'waystone-peer',waystones:[],x:field.stones.west[0],y:field.stones.west[1]};
G.S.players.set(peer.id,peer);G.update(dt);G.S.players.delete(peer.id);
check(peer.waystones.includes('west') && !hero.waystones.includes('west'),'다른 생존자의 표석 분리');
const stone=field.stones.east;
[hero.x,hero.y]=stone;G.update(dt);
check(hero.waystones.includes('east'),'개인 표석 발견');
const foe=F.spawnMon('wolf',hero.x+1,hero.y);
check(!G.dispatch({type:'waystone',side:'castle'}),'교전 중 금지');
foe.dead=true;
for(const m of world.monsters)if(Math.hypot(m.x-hero.x,m.y-hero.y)<=6)m.dead=true;
check(G.dispatch({type:'waystone',side:'castle'}) && G.dispatch({type:'waystone',side:'east'}),'우물·표석 왕복');
check(G.saveGame() && G.loadGame() && G.S.world.localActor.waystones.includes('east'),'발견 저장');
world=G.S.world;hero=world.localActor;
const camp=world.strongholds['west-camp-1'];
for(const key in D.NESTS)G.nestSt(key).peace=3600;
check(G.dispatch({type:'stronghold',op:'full',id:camp.id}),'인구 채움');
for(let i=0;i<300 && !world.sieges.some(s=>s.invasion);i++)G.update(dt);
const march=world.sieges.find(s=>s.invasion?.source===camp.id);
check(march?.invasion.kind==='overflow','넘침 실제 출발');
const gate=G.wallOf().gates.west,before=gate.arrivals || 0;
let roadSteps=0;
for(let i=0;i<field.size/dt && !(gate.arrivals>before);i++){
  const lead=march.mons.find(m=>!m.dead);
  if(lead && world.fieldHorde.onRoad(lead.x,lead.y))roadSteps++;
  G.update(dt);
}
check(gate.arrivals>before && roadSteps>20,'길을 따라 성문 도착');
print('PASS v2.12 · '+checked+'칸 · '+h.groups.length+'무리 · '+h.groups.reduce((n,g)=>n+g.members.length,0)+'마리 · 넘침 도착');
