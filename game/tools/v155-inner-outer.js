// game/에서 jsc tools/v155-inner-outer.js -- .
const root=arguments[0] || '.', original=load;
globalThis.drawOrder=[];
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return original(path);
  const source=readFile(path)
    .replace('  window.GAME = {','  window.T={walkable,findPath,drawWallGate,drawWallSeg,PIXEL_WALL_ITEMS,keepScaffoldClear,center(x,y){[camX,camY]=toScreenRaw(x,y); VW=1024; VH=768;}}; window.GAME = {')
    .replace('function drawActor(it) {','function drawActor(it) { if (it.e.testName) drawOrder.push(it.e.testName);')
    .replace('function drawTownMapItem(it, tt, p, alpha = 1) {','function drawTownMapItem(it, tt, p, alpha = 1) { if(it.kind==="depot") drawOrder.push("창고");');
  (0,eval)(source);
};
load(root+'/tools/headless-engine.js');
function check(value,msg){if (!value) throw Error(msg);}
GAME.newGame('knight'); GAME.unlockStage(2,true);
const map=DATA.FIELD1, tile=(x,y)=>GAME.tiles[(DATA.FIELD1.center-19)+y][(DATA.FIELD1.center-19)+x];
check(JSON.stringify(map.town)===JSON.stringify({x0:(DATA.FIELD1.center-19),y0:(DATA.FIELD1.center-19),x1:(DATA.FIELD1.center+18),y1:(DATA.FIELD1.center+18)}),'외성 범위');
for(let y=9;y<=25;y++) for(let x=9;x<=25;x++) {
  if (!(x>=12 && y>=12 || x<=17 && y<=17)) continue;
  const arch=[18,19].includes(x)||[18,19].includes(y);
  if(arch) check(tile(x,y)==='troad','십자 회랑 '+[x,y]);
  else if(x===9 || y===9 || x===25 || y===25 || x===12 && y>=17 || y===12 && x>=17 || x===17 && y<=12 || y===17 && x<=12) check(tile(x,y)==='twall' && !T.walkable((DATA.FIELD1.center-19)+x,(DATA.FIELD1.center-19)+y),'내성 담장');
}
const open=[[18,18]],seen=new Set(['18,18']);
for(const [x,y] of open) for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
  const u=x+dx,v=y+dy,key=[u,v].join();
  if(seen.has(key)||u<0||v<0||u+1>=38||v+1>=38) continue;
  if([[0,0],[1,0],[0,1],[1,1]].every(([i,j])=>T.walkable((DATA.FIELD1.center-19)+u+i,(DATA.FIELD1.center-19)+v+j))) {
    open.push([u,v]); seen.add(key);
  }
}
const actor=GAME.S.world.localActor,door=GAME.wellDoor();
const inn=GAME.townSpots().find(s=>s.id==='inn');
check(inn?.x===(DATA.FIELD1.center-2.4) && inn.y===(DATA.FIELD1.center-14.5),'여관 정문');
for(const s of [...GAME.townSpots(),door]) {
  const x=Math.floor(s.x)-(DATA.FIELD1.center-19),y=Math.floor(s.y)-(DATA.FIELD1.center-19);
  check(open.some(([u,v])=>u<=x&&x<=u+1&&v<=y&&y<=v+1),'2×2 접근 '+s.id);
}
check(actor.x===(DATA.FIELD1.center+4.2) && actor.y===(DATA.FIELD1.center+3.2) && GAME.nearWellSupply(actor),'귀환 즉시 보충');
function loop(points){
  let length=0;
  for(let i=1;i<points.length;i++) {
    const to=points[i].map(v=>v+(DATA.FIELD1.center-19));
    let last=points[i-1].map(v=>v+(DATA.FIELD1.center-19));
    for(const at of T.findPath(...last,...to)){
      length+=Math.hypot(at[0]-last[0],at[1]-last[1]);last=at;
    }
    check(String(last)===String(to),'보급 경로 도착');
  }
  return length;
}
const gate=[37.5,18.5];
const well=loop([gate,[28.5,18.5],[24.5,20.5],gate]);
const tap=loop([gate,[33.5,16.5],[28.5,17.5],gate]);
Object.assign(actor,{x:(DATA.FIELD1.center+9.5),y:(DATA.FIELD1.center-1.5)});
check(well<=29.5 && tap<=20.5 && GAME.nearWellSupply(actor),'보급 순환');
const depot=GAME.repairJobs().find(job=>job.key==='depot').state;
depot.hp=0;check(!GAME.nearWellSupply(actor),'파괴된 급수전');depot.hp=315;
print('보급 순환',well.toFixed(2),tap.toFixed(2));
const wall=GAME.wallOf(), segments=T.PIXEL_WALL_ITEMS.filter(it=>it.kind==='wallSeg');
wall.repair=20;
let frames=[],sprite=PIXEL_ENV.draw;
PIXEL_ENV.draw=(ctx,key,x,y,alpha,face)=>{if(key==='castle/scaffold') frames.push(face);return false;};
for(const it of segments){T.center(it.x,it.y);T.drawWallSeg(it,1);}
PIXEL_ENV.draw=sprite;wall.repair=0;
check(segments.length===72 && frames.length===18 && frames.filter(v=>v===-1).length===9,'비계 18/72·방향');
const gates=T.PIXEL_WALL_ITEMS.filter(it=>it.kind==='wallGate');
for(const side of ['north','east','south','west']) {
  const pair=gates.filter(it=>it.direction===side);
  check(pair.length===2 && pair.every(it=>Math.abs(it.depth-it.x-it.y-it.half*.8)<1e-8),'성문 기둥 깊이 '+side);
}
check(segments.filter(it=>it.gateEnd).length===8,'성문 옆 여덟 조각');
const construction=segments.find(it=>it.x0===(DATA.FIELD1.center-19) && it.x1===(DATA.FIELD1.center-19) && (Math.round(it.x+it.y)-1)%8===0);
const visitor={x:(DATA.FIELD1.center-17.9),y:construction.y};
wall.repair=10;T.keepScaffoldClear(visitor,GAME.S.world,.05);
check(visitor.x>(DATA.FIELD1.center-17.9) && visitor.x<(DATA.FIELD1.center-17.2),'비계 부드러운 밀림');
wall.repair=0;
GAME.saveGame();
const save=GAME.readSave(),oldDrops=[[(DATA.FIELD1.center-14),DATA.FIELD1.center],[(DATA.FIELD1.center+14),DATA.FIELD1.center],[DATA.FIELD1.center,(DATA.FIELD1.center-17)],[DATA.FIELD1.center,(DATA.FIELD1.center+17)],[(DATA.FIELD1.center-3.5),(DATA.FIELD1.center-4.5)]];
Object.assign(save,{townLayoutV:3,pos:[(DATA.FIELD1.center+14),DATA.FIELD1.center],drops:oldDrops.map(([x,y],i)=>({x,y,kind:'gold',n:i+1,t:0})),
  sieges:[{side:'east',mons:[{kind:'ogre',x:(DATA.FIELD1.center+14),y:DATA.FIELD1.center,hp:50},{kind:'goblin',x:DATA.FIELD1.center,y:DATA.FIELD1.center,hp:7,intruder:true}]}]});
save.walls[1].defs=Array(12).fill(null);save.walls[1].defs[11]={t:'archer',lv:2};
localStorage.setItem('red-potion-save-v1',JSON.stringify(save));
check(GAME.loadGame(),'배치 이행');
const outside=o=>T.walkable(o.x,o.y)&&(o.x<=(DATA.FIELD1.center-19.6)||o.x>=(DATA.FIELD1.center+19.6)||o.y<=(DATA.FIELD1.center-19.6)||o.y>=(DATA.FIELD1.center+19.6));
check(outside(GAME.S.p)&&GAME.drops.length===5&&GAME.drops.slice(0,4).every(outside)&&!outside(GAME.drops[4]),'성 안팎 분리');
const mobs=GAME.S.sieges[0].mons;
check(outside(mobs[0])&&mobs[1].outerIntruder&&mobs[1].sanctumIntruder,'침입군 복원');
check(GAME.defsOf().length===16&&GAME.defsOf()[11].lv===2&&GAME.defsOf().slice(12).every(v=>v===null),'포대 호환');
check(GAME.readSave().townLayoutV===5 && GAME.readSave().v===16,'저장 버전');
GAME.newGame('knight');
const [north,south]=GAME.S.mons;
Object.assign(GAME.S.p,{x:(DATA.FIELD1.center-3.5),y:(DATA.FIELD1.center-1.5)});
Object.assign(north,{x:(DATA.FIELD1.center-6),y:(DATA.FIELD1.center-8.5),testName:'북쪽'});
Object.assign(south,{x:(DATA.FIELD1.center-3.5),y:(DATA.FIELD1.center-1.5),testName:'남쪽'});
GAME.S.players.set('guest',{...GAME.S.p,id:'guest',testName:'원격',x:(DATA.FIELD1.center-3.5),y:(DATA.FIELD1.center-2.5)});
T.center((DATA.FIELD1.center-3.5),(DATA.FIELD1.center-4));drawOrder.length=0;GAME.draw();
check(drawOrder.join()==='북쪽,창고,원격,남쪽','몬스터 실제 렌더 순서 '+drawOrder);
for(let version=1;version<=15;version++) {
  const key='red-potion-save-v1',originalSave={...save,drops:save.drops.map(o=>({...o,x:o.x-map.center+96,y:o.y-map.center+96})),sieges:save.sieges.map(r=>({...r,mons:r.mons.map(o=>({...o,x:o.x-map.center+96,y:o.y-map.center+96}))})),v:version,gold:731,townLayoutV:3,pos:[97.5,97.5]};
  localStorage.setItem(key,JSON.stringify(originalSave));
  check(GAME.loadGame() && GAME.S.p.gold===731 && GAME.S.p.x===(DATA.FIELD1.center+4.2) && GAME.S.p.y===(DATA.FIELD1.center+3.2),'귀환점 복원 v'+version);
  const record=GAME.readSave();
  check(record.v===16 && record.townLayoutV===5 && record.drops.length===5 && record.sieges[0].mons.length===2,'장부 이행 v'+version);
}
print('v1.55 내·외성 검사 통과');
