// game/에서 jsc tools/v226a-fast-guest.js
const root='.';
globalThis.SIM_WORKER=true;
// 검사할 때만 바닥표 보관 수를 읽는다.
const loadEngine=load;
globalThis.load=path=>{
  if(!path.endsWith('/js/game.js')) return loadEngine(path);
  const marker='  window.GAME = {';
  (0,eval)(readFile(path).replace(marker,
    'window.tileCacheState=()=>[WIDE_TILE_CACHE.size,!!worldTiles];\n'+marker));
};
load('./tools/headless-engine.js');
const G=GAME, key='red-potion-save-v1';
localStorage.setItem('redpotion.fieldHorde','1');
Math.random=rng(226);
function check(ok,msg){if(!ok) throw Error(msg);}
function stable(value){
  if(Array.isArray(value)) return value.map(stable);
  if(value && typeof value==='object')
    return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]));
  return value;
}
function same(a,b,msg){check(JSON.stringify(stable(a))===JSON.stringify(stable(b)),msg);}
function heap(){for(let i=0;i<5;i++) fullGC();return gcHeapSize();}
function start(cls){G.newGame(cls,'female',{look:{cloth:1},race:'human',twoPrologue:true,skipPrologue:true});}
function save(){check(G.saveGame(),'저장');return JSON.parse(localStorage.getItem(key));}
const jobs=Object.keys(DATA.CLASSES);
const personal=['cls','gender','look','race','origin','playStats','cross','lv','xp','hp','mp','gold','inv','gear','gearBag','gearSerial','gearAsh','autoAsh','fieldWeapon','up','res','mats','vault','cauldron','depot','statAlloc','statPts','statAuto','freeStatReset','skillRanks','skillPts','skillTimers','regions','seen2','landStones','twoOptions','autoPot','chain','kills','potsUsed','guild','pendingTemper','gearKills','twoLaps','engrave','waystones','raid5','tokens','cleared','passWins','towerBest','towerFirst','dungeons','haul','homeRuin','homeland','homelands','prologue','fieldParty'];
const fresh=jobs.map(cls=>{start(cls);return save();});
const lands=['desert','volcano','jungle'];
const sources=lands.map((land,i)=>{
  start(['knight','wizard','crossbow'][i]);
  const p=G.S.p, r=DATA.WORLD_REGIONS[land];
  Object.assign(p.regions[land],{open:true,arrived:true,campFound:true});
  G.dev.moveRegion(land,false,true,r.camp);
  same(tileCacheState(),[0,false],'바깥 땅 작업자의 바닥표 해제');
  Object.assign(p,{lv:22,xp:371+i,gold:9123+i,gearAsh:57,autoAsh:2,autoPot:true,chain:false,statAuto:false});
  p.skillRanks.r1=2;p.statAlloc.str=4;p._statDirty=true;G.dev.refreshStats(p);
  p.gear.weapon.lv=4;p.gearBag[0].locked=true;p.inv.blue=0;p.inv.red=83;
  p.mats.weapon=7;p.res.ore=11;p.depot.red=42;p.vault.gold=514;
  G.devBrew(p,G.S.world,'brewOverflow');p.cauldron.fuel=3;p.landStones={[land]:['camp']};
  check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',aim:'xp',homeRed:5}),'출신 땅에서 자동 사냥');
  HordeTrial.addLap(p,G.S.world);
  p.autoHunt.stats.bought=7;p.autoHunt.follow='leader';p.autoHunt.escapeUntil=G.S.t+2;
  G.dev.refreshStats(p);
  const d=save();
  d.playStats={seconds:3600+i,parries:12,bursts:7};
  // 같은 저장본을 주인으로 읽은 능력치와 손님으로 읽은 능력치를 견준다.
  check(G.loadGame(),'주인으로 복원');
  const owner=G.S.p, stats=[owner.atk,owner.def,owner.maxhp,owner.maxmp];
  // 복원에 손님 세계 장부를 쓰면 깨지는 값. 실제 바깥 땅 무리 기록도 같이 둔다.
  d.walls={foreign:true};d.sieges=[null];d.drops=[{kind:'gold',n:333,x:1,y:1}];
  return {d,stats,blob:JSON.stringify(d)};
});
start('archer');
const w=G.S.world, host=G.S.p, field=w.fieldHorde, mobs=G.S.mons, walls=w.walls, terrain=w.terrain[0];
G.S.t+=123;   // 출신 땅과 채널 시계가 다르다.
same(tileCacheState(),[0,true],'분지로 돌아오면 분지 바닥표를 다시 만든다');
const keep=localStorage.getItem(key), before=heap(), times=[];
let added;
for(let i=0;i<20;i++){
  const id='g'+i, saved=i<10, cls=jobs[i%jobs.length];
  const source=sources[i%3], options=saved?null:{cls,gender:'female',look:{cloth:1}};
  const at=Date.now();
  const g=G.addGuestBlob(saved?source.blob:null,id,options);
  times.push(Date.now()-at);
  if(i===2) added=(heap()-before)/1048576;
  check(g?.walls===walls && Object.getPrototypeOf(g)===Object.getPrototypeOf(host) && !Object.hasOwn(g,'seen2'),'성벽·방문 기록 공유 '+id);
  if(saved){
    check(g.autoHunt?.on && g.autoHunt.land===lands[i%3] && g.autoHunt.escapeUntil===w.t+2,'사냥 상태 '+id);
    same([g.atk,g.def,g.maxhp,g.maxmp],source.stats,'장비·능력치 반영 '+id);
  }
}
check(G.S.world===w && w.localActor===host && w.fieldHorde===field && w.walls===walls && G.S.mons===mobs && w.terrain[0]===terrain && G.S.region===1,'주인과 분지 세계 유지');
check(localStorage.getItem(key)===keep,'주인 저장본 유지');
for(let i=0;i<20;i++){
  const d=JSON.parse(G.removeGuest('g'+i));
  const expected=i<10?sources[i%3].d:fresh[i%jobs.length];
  for(const k of personal) same(d[k],expected[k],i+'번 '+k);
  if(i<10)same(d.autoHunt,expected.autoHunt,'사냥 지시·성과 왕복');
  check(!d.walls.foreign && !d.sieges.includes(null),'채널 세계로 저장');
}
check(G.S.players.size===1 && localStorage.getItem(key)===keep,'20명 이탈 뒤 주인 유지');
const again=G.addGuestBlob(sources[0].blob,'again');
const first=JSON.parse(G.removeGuest(again.id));
check(G.addGuestBlob(JSON.stringify(first),'again'),'빼낸 손님 다시 넣기');
const second=JSON.parse(G.removeGuest('again'));
for(const k of [...personal,'autoHunt']) same(first[k],second[k],'두 번째 왕복 '+k);
check(!G.addGuestBlob('{','bad') && G.S.players.size===1,'깨진 저장본 거절');

globalThis.SIM_WORKER=false;
G.dev.moveRegion('desert',false,true,DATA.WORLD_REGIONS.desert.camp);
same(tileCacheState(),[1,true],'일반 화면은 바깥 땅과 분지 바닥표를 보관한다');
const max=Math.max(...times),total=times.reduce((a,b)=>a+b,0);
print('손님 넣기 최대 '+max+'ms, 20명 합계 '+total+'ms, 바깥 땅 3명 힙 증가 '+added.toFixed(2)+'MB');
check(max<=5 && total<=40 && added<=3,'넣기 시간·힙 한도');
