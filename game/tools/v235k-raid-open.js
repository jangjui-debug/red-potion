// game/에서 jsc tools/v235k-raid-open.js -- .
// 실제 성좌거신 처치와 저장 복원, 본부가 보낸 메시지로 실제 작업자 초기화까지 확인한다.
const root=arguments[0] || '.', dt=1/60, K='four_altar', saveKey='red-potion-save-v1';
load(root+'/tools/party-engine.js');
load(root+'/js/worldmap.js');
let n=0;
const ok=(v,m)=>{n++;check(v,m);};
const island=D.WORLD_REGIONS.lost, stone=D.WORLD_REGIONS.monolith, cfg=CaveRooms.config[K];
const ready=r=>r?.open && r.arrived && r.campFound;
const canvas=document.createElement('canvas'), labels=[];
canvas.getContext('2d').fillText=t=>labels.push(t);
function mapName(p,name){
  labels.length=0;
  WORLD_MAP.draw(canvas,p.regions);
  ok(labels.includes(name),'세계지도 '+name);
}
localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2356);
G.newGame('knight',null,{seed:2356,selection:true});
const p=G.S.p,b=D.MONOLITH_BOSS,link=stone.links.find(l=>l.to==='lost');
p.twoOptions={...p.twoOptions,enabled:true,combo:true};if(p.prologue)p.prologue.done=true;
Object.assign(p.regions.monolith,{open:true,arrived:true,campFound:true});
p.regions.jungle.campFound=true;
ok(!p.regions.lost.open && !G.canCoach('lost'),'성좌거신 전 잠김');
mapName(p,'🔒 ???');
ok(cfg.land==='lost' && cfg.origin==='lost' && cfg.after===null && cfg.material==='sealCore','환초 설정');
ok(!D.WORLD_REGIONS.jungle.altarSite && island.altarSite.dungeon===K && !island.meadow.nests.length,'레이드 전용');
ok(link.at && island.links.some(l=>l.to==='monolith' && l.at),'양방향 항로');
G.saveGame();
const old=JSON.parse(localStorage.getItem(saveKey));
delete old.regions.lost;
G.dev.moveRegion('monolith',false,true,stone.camp);
ok(F.walkable(...link.at),'거석원 남쪽 길목');
[p.x,p.y]=link.at;F.updateWorldPaths();
ok(G.S.region==='monolith','잠긴 항로');
[p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
ok(G.S.steppeFight?.m.dungeonBoss===b,'성좌거신 전투');
for(let i=0;i<16000 && G.S.steppeFight;i++){
  p.hp=p.maxhp;
  if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
  const m=G.S.steppeFight.m;
  if(i%30===0)F.hurtMon(m,Math.ceil(m.max*.02),{ref:p,primary:true});
  G.update(dt);
}
ok(p.regions.monolith.bossFirst && ready(p.regions.lost) && p.regions.skyridge.open,'동시 개방');
mapName(p,island.name);
[p.x,p.y]=link.at;F.updateWorldPaths();
ok(G.S.region==='lost' && F.walkable(...island.camp) && F.walkable(...island.altarSite.approach),'환초 입항');
const won=JSON.parse(JSON.stringify(old));won.regions.monolith.bossFirst=true;
localStorage.setItem(saveKey,JSON.stringify(won));
ok(G.loadGame() && ready(G.S.p.regions.lost),'성좌거신 처치 옛 저장 복원');

globalThis.location={search:''};globalThis.navigator={userAgent:'iPhone'};
globalThis.URL=class{constructor(){this.href='./js/';}};
globalThis.setTimeout=globalThis.clearTimeout=globalThis.setInterval=globalThis.requestAnimationFrame=()=>0;
globalThis.Worker=class{messages=[];postMessage(m){this.messages.push(m);}terminate(){}};
function boot(extra){
  const advs=[];
  for(const id of ['A','B']){
    advs.push({id,cls:'knight',name:id,sum:{lv:48,lands:['jungle','monolith']},blob:JSON.stringify(old)});
    for(let i=1;i<=3;i++)advs.push({id:id+i,cls:'archer',name:id+i,partyOf:id,sum:{lv:48,lands:[]}});
  }
  localStorage.setItem('rp_hq_v1',JSON.stringify({advs,board:[],fac:{ops:3},gold:100,nextId:60,lastSeen:Date.now(),...extra}));
  load(root+'/js/guild_hq.js');
  return GuildHQ;
}
const legacy=boot({raidClears:{jungle_altar:1}});
ok(legacy.raid.raidCheck('A',['A','B'],K)==='','밀림 제단 전적 이전');
ok(ready(JSON.parse(legacy.state().advs[0].blob).regions.lost),'개인 저장에도 이전');
ok(!legacy.state().advs[1].sum.lands.includes('lost'),'밀림 야영지 없는 대원은 자동 개방 안 함');
const h=boot({}),st=h.state(),raid=h.raid,A=st.advs[0],B=st.advs[4];
st.raidClears={jungle_altar:1};
ok(st.fieldRaidMoved && raid.raidCheck('A',['A','B'],K)===D.FIELD_RAID.locked,'신규 길드는 밀림만으로 안 열림');
const reloaded=boot({...JSON.parse(localStorage.getItem('rp_hq_v1')),raidClears:st.raidClears});
ok(reloaded.raid.raidCheck('A',['A','B'],K)===D.FIELD_RAID.locked,'다시 켜도 잠김');
A.sum.lands.push('lost');A.blob=JSON.stringify(won);
ok(raid.raidFor(B)===K && raid.raidPick('B',K).includes('A'),'거석원 야영지 파티장도 소집');
B.sum.lands=['jungle'];
ok(raid.raidCheck('A',['A','B'],K)===D.FIELD_RAID.needCamp,'미발견 파티 제외');
B.sum.lands.push('monolith');
const ws=h.workshop,recipes=D.HQ_WORKSHOP.recipes;
ok(ws.recipeOpen(recipes.find(r=>r.id==='tier5')) && !ws.recipeOpen(recipes.find(r=>r.id==='raid_four_altar')),'제작 조건');
(async()=>{
  ok(await raid.startRaid('B',['A'],5,K),'본부 출발');
  const rec=h.workers().get('B'), messages=rec.w.messages.filter(m=>m.type==='init'||m.type==='join');
  ok(rec.land==='lost' && messages.length===8 && messages.every(m=>m.task.land==='lost'),'8인 환초 일감');
  // 엔진은 party-engine이 이미 불러왔다. 타이머 대신 직접 틱을 진행한다.
  const replies=[];
  new Function('self','importScripts','postMessage',readFile(root+'/js/sim_worker.js'))(globalThis,()=>{},m=>replies.push(m));
  for(const data of messages)onmessage({data});
  ok(replies.length===8 && replies.every(m=>!m.status?.err && m.status?.lands.includes('lost')),'전원 야영지 동기화');
  ok(G.S.region==='lost' && G.S.p.autoHunt.cave?.dungeon===K,'작업자 환초 이동·제단 목표');
  for(let i=0;i<3600 && !G.S.p.caveId;i++)G.update(1/30);
  ok(G.S.world.instances.get(G.S.p.caveId)?.horde.cave.dungeon===K,'자동으로 제단 입장');
  ws.deliverRaid(K);
  ok(ws.hqRes().sealCore===5 && ws.hqRes().ash===26 && ws.recipeOpen(recipes.find(r=>r.id==='raid_four_altar')),'봉인핵 납품·제작 개방');
  Object.assign(ws.hqRes(),{ash:160,starIron:4,sealCore:8});
  ws.craft('tier5');ws.craft('raid_four_altar');
  ok(st.stash.length===2 && st.stash.every(e=>e.item.tier===5) && st.stash[1].item.raidKey===K,'5티어·사방 장비 제작');
  ok(!ws.hqRes().ash && !ws.hqRes().starIron && !ws.hqRes().sealCore,'제작 비용');
  print('v235k-raid-open 통과 · 단언 '+n+'개');
})().catch(e=>{print('FAIL',e.message,e.stack);quit(1);});
