// jsc tools/v159-town-buildings.js -- .
// Reuse the live PNG loader, canvas recorder and the twelve sanctuary asset assertions.
load((arguments[0] || '.')+'/tools/v157-town-art.js');
const buildings=[
  ['shop','shopFront','potion_shop_sw',101,184,[2,50,212,230],'potion_shop_lv'],
  ['smithy','smith','blacksmith_sw',107,196,[2,33,212,232],'blacksmith_lv'],
  ['tower','guard','guard_hq_sw',108,184,[10,2,203,221],'watchtower_lv'],
  ['bench','alch','alchemy_lab_se',108,184,[2,60,212,238],'alchemy_workshop_lv'],
  ['guild','guild','adventurer_guild_se',108,184,[2,38,211,220],'adventurer_guild'],
  ['treasury','treasury','personal_vault_se',107,194,[2,31,211,230],'vault_'],
  ['inn','inn','adventurer_inn_se',107,190,[2,26,211,226],null],
  ['stall','potion','potion_stall_sw',127,187,[2,66,212,235],'stall_lv'],
  ['depot','depot','grand_depot_9_big',144,238,[5,0,282,243],'grand_depot_9']
];
const itemFor=k=>T157.buildTownMapItems().find(it=>(it.kind==='bld'?it.key:it.kind)===k);
const pathFor=name=>'art/px/town/'+name+'.png';
const spots=GAME.townSpots();
for(const [kind,id,name,ax,ay,box,legacy] of buildings) {
  const sprite=px.lookup('town/'+name),mask=pngAlpha(sprite.image.file.bytes);
  const big=kind==='depot';
  check(mask.w===(big?288:240) && mask.h===(big?280:240) &&
    sprite.ax===ax && sprite.ay===ay,'PNG 크기·기준점 '+name);
  let l=mask.w,t=mask.h,r=-1,b=-1;
  mask.alpha.forEach((v,i)=>{if(v){const x=i%mask.w,y=Math.floor(i/mask.w);
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}});
  check(String([l,t,r,b])===String(box),'알파 경계 '+name);
  const it=itemFor(kind),[sx,sy]=T157.toScreen(it.x,it.y);
  const img=capture(it);
  check(img.images.includes(pathFor(name)),'기본 장착 '+name);
  const origin=img.origins.get(pathFor(name));
  check(origin[0]===Math.round(sx)-ax && origin[1]===Math.round(sy)-ay,'원본 투영 '+name);
  for(const y of [t+16,b-16]){
    const x=Math.round((l+r)/2);
    let col=x;
    while(col<=r && !mask.alpha[y*mask.w+col]) col++;
    if(col>r){col=x;while(col>=l && !mask.alpha[y*mask.w+col])col--;}
    check(col>=l && T157.townSpotAtPointer(origin[0]+col,origin[1]+y)?.id===id,'지붕·정면 '+id+' '+y);
  }
  const spot=spots.find(s=>s.id===id);
  check(T157.townSpotAtPointer(...T157.toScreen(spot.x,spot.y))?.id===id,'정문 스폿 '+id);
  missing.add(pathFor(name));original(root+'/js/art_px.js');
  const without=PIXEL_ENV;
  check(!without.has('town/'+name),'독립 누락 '+name);
  Object.assign(px,{has:without.has,draw:without.draw});
  for(let lv=0;lv<3;lv++) {
    for(const key of Object.keys(world.bld)) world.bld[key]=lv;
    for(const gold of kind==='treasury'?[0,1,100,220,440,850]:[0]){
      actor.gold=gold;
      const fallback=capture(itemFor(kind));
      let old=legacy;
      if(old?.endsWith('_lv')) old+=lv+1;
      if(kind==='treasury') old+=GAME.vaultStep(actor);
      check(old ? fallback.images.includes(pathFor(old)) : fallback.rects.length>=4,'누락 시 '+[name,old,lv]);
    }
  }
  Object.assign(px,methods);globalThis.PIXEL_ENV=px;missing.clear();
}
// Both grand sheets unavailable: each inventory tier still selects its own legacy sprite.
Object.assign(px,{draw:fallbackPx.draw,has:fallbackPx.has});
for(const [step,red] of DATA.DEPOT.steps.entries()){
  Object.assign(world.depot,{red,orange:0});
  check(capture(itemFor('depot')).images.includes(pathFor('depot_'+step)),'비축 단계 '+step);
}
Object.assign(px,methods);
const tile=(x,y)=>GAME.tiles[DATA.FIELD1.town.x0+y][DATA.FIELD1.town.x0+x];
for(let i=7;i<=19;i++) for(const j of [7,8])
  check(tile(i,j)==='troad' && tile(j,i)==='troad','북서 포장 폭 '+i);
for(let i=9;i<=17;i++) check(tile(i,9)==='twall' && tile(9,i)==='twall','외벽 '+i);
for(let i=9;i<=12;i++) check(tile(i,17)==='twall' && tile(17,i)==='twall','어깨 '+i);
for(const [key,x,y] of T157.garden){
  check(['tplanks','tpaved','tcourt','talley'].includes(tile(Math.floor(x),Math.floor(y))) &&
    Object.values(DATA.TOWNMAP.blocks).every(([l,t,w,h])=>
      Math.hypot(Math.max(l-x,0,x-l-w),Math.max(t-y,0,y-t-h))>.92) &&
    [...spots,GAME.wellDoor()].every(s=>Math.hypot(s.x-DATA.FIELD1.town.x0-x,s.y-DATA.FIELD1.town.x0-y)>.92),'정원 여백 '+[key,x,y]);
}
run(root+'/tools/v155-inner-outer.js',root);
check(GAME.dispatch({type:'move',actorId:'local',x:(DATA.FIELD1.center-8),y:(DATA.FIELD1.center-7)}) &&
  T157.inSanctum(actor.moveTo.x,actor.moveTo.y) && T157.walkable(actor.moveTo.x,actor.moveTo.y),'포켓 클릭');
const depotDoor=spots.find(s=>s.id==='depot'),innDoor=spots.find(s=>s.id==='inn');
Object.assign(actor,{x:depotDoor.x,y:depotDoor.y});
check(GAME.nearWellSupply(actor),'대창고 문 앞 보급');
Object.assign(actor,{x:innDoor.x,y:innDoor.y});
check(!GAME.nearWellSupply(actor) && GAME.dispatch({type:'interact',actorId:'local'}) &&
  world.events.some(e=>e.actorId===actor.id && e.kind==='innGreeting'),'여관 안내');
const cartDepth=itemFor('depot').depth;
check(cartDepth===2*DATA.FIELD1.town.x0+35.75 && cartDepth<(DATA.FIELD1.town.x0+18.5)*2 && cartDepth>(DATA.FIELD1.town.x0+8.5)+(DATA.FIELD1.town.x0+16.5),'창고 깊이');
const centerRoute=[[(DATA.FIELD1.center+18.5),(DATA.FIELD1.center+0.5)],[(DATA.FIELD1.center+10.5),(DATA.FIELD1.center-1.6)],[GAME.wellDoor().x,GAME.wellDoor().y],[(DATA.FIELD1.center+18.5),(DATA.FIELD1.center+0.5)]];
let length=0;
for(let i=1;i<centerRoute.length;i++){
  let prev=centerRoute[i-1].map(v=>Math.floor(v)+.5);
  const route=T157.findPath(...prev,...centerRoute[i]);
  for(const pt of route){length+=Math.hypot(pt[0]-prev[0],pt[1]-prev[1]);prev=pt;}
}
check(length.toFixed(2)==='32.49','시설 중심 순환 '+length);

// Union every rendering of each item. This includes mixed states, e.g. an intact
// guard building beside a ruined inn, without enumerating 3^9 neighborhoods.
GAME.unlockStage(2,true); actor.lv=8;
const kinds=new Set([...artKinds,...neighbors,'inn','trainingProp','dummy','warTable']);
for(const [dx,dy] of [[0,0],[.31,.49],[.55,.77],[.79,.17]]) {
  T157.center(DATA.FIELD1.center+dy/32+dx/64,DATA.FIELD1.center+dy/32-dx/64);
  const scene=new Map();
  for(let well=1;well<=5;well++) for(let lv=0;lv<=2;lv++) for(const hp of [1,.4,0]){
    world.well.lv=well;
    for(const key of Object.keys(world.bld)) world.bld[key]=lv;
    for(const job of GAME.repairJobs()) if(buildings.some(b=>b[0]===job.key) || job.key==='regionalTower') job.state.hp=Math.floor(job.max*hp);
    for(const it of T157.buildTownMapItems().filter(it=>kinds.has(it.kind))){
      const id=[it.kind,it.key,it.x,it.y].join();
      if(!scene.has(id)) scene.set(id,{it,pixels:new Set(),states:new Set()});
      const o=scene.get(id), isBuilding=buildings.some(b=>b[0]===(it.kind==='bld'?it.key:it.kind));
      const variant=it.kind==='well'?well:isBuilding||it.kind==='cart'||it.kind==='board'||it.kind==='towerDoor'?[lv,hp].join():'fixed';
      if(o.states.has(variant)) continue;
      o.states.add(variant);
      const drawn=capture(it);
      if (!drawn.pixels.size && it.kind==='innerWall') continue; // 맵 점검 2026-12-08: 내성 문 탑이 덮는 벽 칸은 그리지 않는다
      check(drawn.pixels.size>0,'빈 캡처 '+id);
      for(const p of drawn.pixels) o.pixels.add(p);
    }
  }
  const all=[...scene.values()];
  check(all.filter(o=>o.it.kind==='warTable').length===1 &&
    all.filter(o=>o.it.kind==='gardenProp').length===T157.garden.length,'탁자·정원 전수');
  for(const npc of all.filter(o=>o.it.kind==='npc' || o.it.kind==='npcDeco')) {
    for(let frame=0;frame<90;frame++) {
      const shot=capture(npc.it,frame*.11);
      for(const p of shot.pixels) npc.pixels.add(p);
    }
  }
  for(const [i,a] of all.entries())for(const b of all.slice(i+1)) compare(a,b);
  for(let well=1;well<=5;well++) {
    world.well.lv=well;
    const cfg=DATA.WELL.levels[well], workers=cfg.workers;
    cfg.workers=3;
    const crew=T157.buildTownMapItems().filter(it=>it.kind==='pumper');
    cfg.workers=workers;
    check(crew.length===3,'펌프 일꾼 전수 '+well);
    for(let beat=0;beat<4;beat++) {
      const team=crew.map(it=>capture(it,beat/4));
      for(const [i,worker] of team.entries()) {
        for(const other of all) if(other.it.kind!=='well') compare(worker,other);
        // Levels 1..5 produce 1,1,2,2,3 workers. Test every coexisting pair.
        for(const other of team.slice(i+1,workers)) compare(worker,other);
      }
    }
  }
}
for(const [pair,n] of errors)print(n+'px '+pair);
check(errors.size===0,'모든 시설·소품 겹침 '+errors.size+'쌍');

// Run the real v1.58 escort movement and observe the recovery branch before it
// resets stuck to zero. Use a separate realm so the render mocks cannot affect movement.
const partyRealm=createGlobalObject();
partyRealm.root=root;
function checkPartyAndSave(){
  globalThis.recoveries=0;
  const read=readFile;
  globalThis.readFile=(path,...args)=>{
    const src=read(path,...args);
    if(!path.endsWith('/js/game.js')) return src;
    return src.replace('const near=ps.trail.filter','recoveries++; const near=ps.trail.filter')
      .replace('  window.GAME = {','  window.townWalk={stepToward,heroMoveSpeed,findPath};  window.GAME = {');
  };
  load(root+'/tools/party-engine.js');
  const p=fresh(),w=G.S.world;
  const post=D.INNER_POSTS.north;
  check(F.walkable(DATA.FIELD1.town.x0+post.x,DATA.FIELD1.town.x0+post.y) && Math.hypot(post.x-18.5,post.y-12.5)<3,'북쪽 사수 후퇴 지점');
  const members=['knight','archer','thrower'].map(cls=>hire(cls,9,'normal'));
  G.depotOf().red=600;
  check(G.guildOrder(0,'escort') && G.dispatch({type:'formation',mode:'auto',actorId:'local'}),'출발');
  let column=false,stuck=0,gap=0;
  for(const [lx,ly] of [[23.5,18.5],[12.5,18.5],[8.5,18.5],[8.5,8.5],[7.6,6.5],
    [8.5,7.5],[16.5,7.5],[18.5,7.5],[18.5,4.5],[16.6,4.5],[18.5,4.5],[18.5,12.5],[18.5,16.8],[14.5,16.8]]){
    const x=lx+DATA.FIELD1.town.x0,y=ly+DATA.FIELD1.town.x0;
    for(let f=0;f<500 && Math.hypot(p.x-x,p.y-y)>.13;f++){
      G.S.t+=.05;townWalk.stepToward(p,x,y,townWalk.heroMoveSpeed(p,w),.05,w); F.updateEscort(.05,p,w);
      const cart=G.cartPoseOf(p,w);
      check(cart && F.walkable(cart.x,cart.y),'마차 정체 '+[lx,ly]);
      if(p.x>=(DATA.FIELD1.center-12) && p.x<(DATA.FIELD1.center-10) && p.y>=(DATA.FIELD1.center-12) && p.y<(DATA.FIELD1.center+1) || p.y>=(DATA.FIELD1.center-12) && p.y<(DATA.FIELD1.center-10) && p.x>=(DATA.FIELD1.center-12) && p.x<(DATA.FIELD1.center+1))
        column ||= p.partyState.activeFormation==='column';
      for(const a of members){
        check(F.walkable(a.x,a.y),'대원 지형 '+a.id);
        stuck=Math.max(stuck,a.stuck);gap=Math.max(gap,Math.hypot(a.x-p.x,a.y-p.y));
      }
    }
    check(Math.hypot(p.x-x,p.y-y)<=.13,'미도착 '+[lx,ly]);
  }
  check(column && recoveries===0 && stuck<.9 && gap<=8,'행렬 '+[column,recoveries,stuck,gap]);
  print('북서 주행 · 종대 전환 · 고삐 이탈 '+recoveries+'회 · 최대 정체 '+stuck+'초 · 최대 이격 '+gap.toFixed(3)+'칸');
  G.saveGame();
  const save=G.readSave(),key='red-potion-save-v1';
  save.townLayoutV=4;save.pos=[(DATA.FIELD1.center-5.5),(DATA.FIELD1.center-15.5)];save.drops=[{kind:'gold',n:37,x:(DATA.FIELD1.center-7.5),y:(DATA.FIELD1.center-6.5)}];
  save.guild.roster.forEach((a,i)=>{[a.x,a.y]=[[(DATA.FIELD1.center-5.5),(DATA.FIELD1.center-15.5)],[(DATA.FIELD1.center-7.5),(DATA.FIELD1.center-6.5)],[(DATA.FIELD1.center-9.5),(DATA.FIELD1.center-8.5)]][i];});
  save.walls[1].chests=[{x:(DATA.FIELD1.center-9.5),y:(DATA.FIELD1.center-8.5),gold:91}];
  save.sieges=[{side:'west',invaded:true,mons:[{kind:'goblin',hp:7,x:(DATA.FIELD1.center-7.5),y:(DATA.FIELD1.center-6.5),intruder:true}]}];
  localStorage.setItem(key,JSON.stringify(save));
  const write=localStorage.setItem;let writes=0;
  localStorage.setItem=function(...args){writes++;write.apply(this,args);};
  check(G.loadGame() && writes===1 && G.readSave().townLayoutV===5 && G.readSave().v===16,'배치 이행 1회');
  const restored=G.S.world.localActor;
  check(G.drops[0].n===37 && G.wallOf().chests[0].gold===91 &&
    G.guildOf().roster.map(a=>a.id).join()===members.map(a=>a.id).join() && G.S.sieges[0].mons[0].hp===7,'장부 보존');
  for(const a of [restored,...G.guildOf().roster,...G.drops,...G.wallOf().chests,...G.S.sieges[0].mons]){
    const end=townWalk.findPath(a.x,a.y,(DATA.FIELD1.center-0.5),(DATA.FIELD1.center-0.5)).at(-1);
    check(G.inTown(a.x,a.y) && F.walkable(a.x,a.y) && end?.join()===[DATA.FIELD1.center-.5,DATA.FIELD1.center-.5].join(),'광장 연결 '+[a.x,a.y]);
  }
  // Render the actual quick-supply control on the spawn frame, without ticking the world.
  G.newGame('knight');
  load(root+'/js/ui.js');
  const get=document.getElementById;
  document.getElementById=id=>{
    const el=get(id);el.style.setProperty=()=>{};return el;
  };
  document.querySelectorAll=()=>[];
  get('shop').classList.contains=name=>name==='hidden';
  const quick=get('well-quick'),now=G.S.t;
  quick.hidden=true;
  UI.update();
  check(!quick.hidden && G.S.t===now && [G.S.world.localActor.x,G.S.world.localActor.y].join()===DATA.FIELD1.spawn.join(),'귀환 즉시 쾌속 보충 표시');
}
partyRealm.eval('('+checkPartyAndSave.toString()+')()');
print('v1.59 통과 · 21장 · 9종 독립 폴백 · 네 위상 전체 시설 겹침 0px · 클릭·동선·저장 이행');
