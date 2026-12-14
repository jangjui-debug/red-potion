// game/에서 jsc tools/v151-town.js -- .
const root=arguments[0] || '.', originalLoad=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',`  window.T={
    drawBuilding,townBldPos,findPath,walkable,updateTownLife,visibleRecruits,updateRecall,moveRegion,enterHomeland,
    garden:TOWN_GARDEN_PROPS,taigaProps,wasteProps,
    view(x,y){[camX,camY]=toScreenRaw(x,y);VW=1024;VH=768;}
  };window.GAME = {`));
};
load(root+'/tools/headless-engine.js');
function check(ok,msg){if(!ok) throw Error(msg);}
function start(){
  Math.random=rng(151);
  GAME.newGame('knight','male');
  GAME.unlockStage(2,true);
  return GAME.S.p;
}
function place(actor,point){[actor.x,actor.y]=point;}
function route(a,b){
  const steps=T.findPath(...a,...b);
  check(steps.at(-1)?.every((v,i)=>Math.floor(v)===Math.floor(b[i])),'목적지 '+b);
  let prev=a.map(v=>Math.floor(v)+.5), length=0;
  for (const at of steps){length+=Math.hypot(at[0]-prev[0],at[1]-prev[1]);prev=at;}
  return length;
}
let p=start();
const map=DATA.TOWNMAP, spots=GAME.townSpots(), door=GAME.wellDoor();
const origin=DATA.FIELD1.town.x0, xy=s=>[s.x,s.y], gate=[origin+37.5,origin+19.5];
const vendor=spots.find(s=>s.id==='shopFront'), depot=spots.find(s=>s.id==='depot');
const loop=[gate,xy(vendor),xy(door),gate];
const lengths=loop.slice(1).map((at,i)=>route(loop[i],at));
const total=lengths.reduce((a,b)=>a+b);
print('시설 칸 중심 순환',lengths.map(v=>v.toFixed(2)),total.toFixed(2));
let opened;
UI.openShop=tab=>{opened=tab;};
function interact(at,tab) {
  place(p,at); opened=null;
  check(T.walkable(...at) && GAME.interact() && opened===tab,'상호작용 '+at+' '+tab);
}
for(const delta of [[1.5,.1],[.5,1.1]]) interact([door.x+delta[0],door.y+delta[1]],'depot');
const supply=[gate,[origin+28.5,origin+18.5],[origin+24.5,origin+20.5],gate];
interact(supply[1],'shop');interact(supply[2],'depot');
const approachLength=supply.slice(1).map((v,i)=>route(supply[i],v)).reduce((a,b)=>a+b);
check(approachLength<=29.5,'실제 E 접근 보급 길이');
print('E 접근 칸 순환',approachLength.toFixed(2));
GAME.guildOf().recruits.push({id:5151,cls:'archer',race:'human',grade:'normal',name:'지원자',wait:600});
T.view(p.x,p.y); T.updateTownLife(.05);
const candidate=GAME.S.townLife.walkers.find(a=>a.id===5151);
for(const spot of [vendor,depot,spots.find(s=>s.id==='guild')]){
  const at=[spot.x+.2,spot.y];
  place(candidate,at);candidate.hidden=false;T.view(...at);
  check(T.visibleRecruits().includes(candidate),'지원자가 화면 안에 있음');
  interact(at,spot.opens);
}
for(const [key,x,y] of T.garden){
  const clear=Object.values(map.blocks).every(([l,t,w,h])=>
    Math.hypot(Math.max(l-x,0,x-l-w),Math.max(t-y,0,y-t-h))>=.9);
  check(clear && T.walkable(x+origin,y+origin) && [...spots,door].every(s=>Math.hypot(x+origin-s.x,y+origin-s.y)>.9),'정원 '+key);
}
// 기존 PNG의 알파가 0보다 큰 모든 픽셀의 단계별 합집합. 좌표는 그림 기준점 상대값.
const bounds={well:[-54,-88,53,13],stall:[-125,-121,85,48],cart:[-50,-53,41,16],
  depot:[-139,-238,138,5],treasury:[-105,-163,104,36],guild:[-106,-146,103,36],inn:[-105,-164,104,36],regionalTower:[-128,-371,145,71],
  shop:[-99,-134,111,46],bench:[-106,-124,104,54],smithy:[-105,-163,105,36],tower:[-98,-182,95,37]};
function project(x,y,box) {
  const sx=(x-y)*32, sy=(x+y)*16;
  return [sx+box[0],sy+box[1],sx+box[2],sy+box[3]];
}
const overlap=(a,b)=>a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1];
// 실제 렌더 호출의 축척이 경계 계산에 쓴 단계와 일치해야 한다.
{
  const pos=T.townBldPos('tower'), draw=PIXEL_ENV.draw, scale=context.scale;
  const calls=[];
  T.view(pos.x,pos.y);
  context.scale=(x,y)=>calls.push([x,y]);
  PIXEL_ENV.draw=()=>true;
  for(const lv of [0,1,2]){
    p.bld.tower=lv; calls.length=0;
    T.drawBuilding('tower',0,p,1,pos);
    check(lv===0 ? String(calls)==='0.75,0.75' : !calls.length,'망루 렌더 축척 '+lv);
  }
  PIXEL_ENV.draw=draw;context.scale=scale;
}
const buildings=Object.entries(bounds).map(([id,box])=>{
  const [x,y,w,h]=map.blocks[id];
  return {id,depth:x+y+(w+h)/2,box:id==='depot'?project(17.5,18.25,box):project(x+w/2,y+h/2,box)};
});
for(const [i,a] of buildings.entries()) for(const b of buildings.slice(i+1))
  check(!overlap(a.box,b.box),a.id+' / '+b.id);
for(const s of map.spots.filter(s=>['coach','alch'].includes(s.id))){
  const [x,y]=s.at;
  const body=s.id==='coach' ? [-29,-56,29,0] : [-23,-58,23,0]; // 모든 프레임과 좌우 반전
  check(buildings.every(b=>b.depth<x+y || !overlap(project(x,y,body),b.box)),s.id+' 가림');
}
const draw=PIXEL_ENV.draw, text=context.fillText;
for(const h of Object.values(DATA.HOMELANDS).filter(h=>h.mode==='subzone')){
  T.enterHomeland(h.id,h.spawn,true);
  const objects=GAME.S.homeProps, npcs=objects.filter(it=>it.kind==='homeNpc');
  check(npcs.length===Object.keys(h.npcs).length && objects.find(it=>it.asset==='town/cart_lv1').depth<npcs.find(it=>it.role==='coach').depth,h.name+' 수레');
  // 마을마다 배치가 다르다(2026-12-04). layout 이 있으면 그 집터를, 없으면 옛 공통 집터를 본다.
  const lots=h.layout ? h.layout.tbld.flatMap(([bx,by])=>[[Math.floor(bx)-1,Math.floor(by)-1],[Math.floor(bx),Math.floor(by)]]) : [[6,13],[7,14],[4,21],[5,22]];
  for(const [x,y] of lots) check(!T.walkable(x,y),h.name+' 건물 기단');
  const [gx,gy]=h.parentLink.homeAt;
  check(GAME.tiles[Math.floor(gy)][Math.floor(gx)]===h.terrain.road,h.name+' 북문 포장');
  for(const at of [...Object.values(h.npcs).map(s=>s.at),h.parentLink.homeAt,h.trial.gate,h.trial.arena,...h.nests.map(n=>n.at)]){
    check(T.walkable(...h.spawn) && T.walkable(...at),h.name+' 보행');
    route(h.spawn,at);
  }
  for(const n of npcs){
    const frames=[], labels=[];
    PIXEL_ENV.draw=(ctx,key,x,y,alpha,face,frame)=>{
      if(key.startsWith(n.asset.slice(0,-4))){frames.push([key,alpha,frame]);return true;}
      return false;
    };
    context.fillText=txt=>labels.push(txt);
    place(p,[n.x-.2,n.y-.2]); GAME.S.t=1;GAME.draw();GAME.S.t=1.3;GAME.draw();
    check(frames.length===2 && frames.every(([k,a])=>a===1 && k.endsWith('_talk')) && frames[0][2]!==frames[1][2] &&
      labels.includes(n.name+' · [E/클릭]'),h.name+' '+n.role+' 전면 대화 프레임·이름표');
    frames.length=labels.length=0;
    place(p,[n.x+3,n.y+3]); GAME.S.t=0;GAME.draw();
    check(frames.length===1 && frames[0][1]===1 && !labels.includes(n.name+' · [E/클릭]'),h.name+' 원거리 렌더');
  }
  PIXEL_ENV.draw=draw;context.fillText=text;
  GAME.saveGame();
  const old=GAME.readSave(); old.townLayoutV=2;old.pos=[6.5,13.5];
  old.drops=[{x:6.5,y:13.5,kind:'gold',n:29,t:1}];
  localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
  check(GAME.loadGame() && T.walkable(...xy(GAME.S.p)) && GAME.drops.some(it=>it.n===29 && T.walkable(...xy(it))),h.name+' 옛 기단 저장');
  // 다음 고향의 검사는 같은 주인공으로 이어간다.
  p=GAME.S.p;
}
// 현지 귀환 지점, 천막, 가판대, 표지, 모닥불과 인접 소나무의 실제 PNG 경계.
const campBounds={'town/elf_bough_house':[-68,-113,68,27],'town/elf_warm_stall':[-53,-71,52,25],
  'props/frost_pine_post':[-31,-78,30,7],'town/waste_camp_tent':[-77,-138,77,1],
  'props/campfire':[-46,-13,47,14],'props/orc_skull_banner':[-15,-66,23,6],
  'props/snow_pine_0':[-31,-77,34,8],'props/snow_pine_1':[-31,-77,34,8]};
for(const [id,props] of [['taiga',T.taigaProps],['waste',T.wasteProps]]){
  const [x,y]=DATA.WORLD_REGIONS[id].camp;
  const boxes=[project(x,y,[-16,-56,16,2])];
  for(const it of props.filter(it=>Math.hypot(it.x-x,it.y-y)<9)){
    const box=project(it.x,it.y,campBounds[it.asset]);
    check(!boxes.some(other=>overlap(box,other)),id+' 야영지 가림 '+it.asset);
    boxes.push(box);
  }
}
for(const id of ['steppe','plateau','waste','taiga']){
  const actor=start(), world=DATA.WORLD_REGIONS[id], region=world.legacy?.id ?? id;
  const recall=()=>{check(GAME.townReturn(),id+' 귀환 시작');T.updateRecall(2);};
  T.moveRegion(region,false,true,world.meadow.entry);
  actor.regions[id].campFound=false;recall();
  check(GAME.S.region===1 && String(xy(actor))===String(DATA.FIELD1.spawn),id+' 미발견');
  T.moveRegion(region,false,true,world.meadow.entry);
  actor.regions[id].campFound=true;recall();
  check(GAME.S.region===region && String(xy(actor))===String(world.camp),id+' 현지 야영지');
  recall();check(GAME.S.region===1 && String(xy(actor))===String(DATA.FIELD1.spawn),id+' 본성');
}
check(total.toFixed(2)==='32.49','시설 접점 중심 순환 32.49칸');
print('v1.51 본성·고향 5곳·들판 4곳 검사 통과');
