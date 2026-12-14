// game/에서 jsc tools/v157-town-art.js -- .
const root=arguments[0] || '.', original=load;
original(root+'/tools/png-alpha.js');
const files=new Map(), missing=new Set();
function fileImage(path) {
  if (!files.has(path)) {
    const bytes=readFile(root+'/'+path,'binary'), view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    files.set(path,{path,bytes,w:view.getUint32(16),h:view.getUint32(20)});
  }
  return files.get(path);
}
globalThis.load=path=>{
  if (path.endsWith('/js/art_px.js')) {
    globalThis.Image=class {
      set src(path) {
        if (!this.onload) return;
        try {
          if(missing.has(path)) throw Error('missing');
          const f=fileImage(path);
          this.file=f; this.naturalWidth=f.w; this.naturalHeight=f.h;
        } catch { this.onerror?.(); return; }
        this.onload();
      }
    };
    return original(path);
  }
  if (!path.endsWith('/js/game.js')) return original(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',`  window.T157={buildTownMapItems,drawTownMapItem,paintLinkTile,townStructure,townSpotAtPointer,toScreen,walkable,findPath,inSanctum,garden:TOWN_GARDEN_PROPS,
    center(x,y){[camX,camY]=toScreenRaw(x,y);VW=2048;VH=1600;}};
  window.GAME = {`));
};
load(root+'/tools/headless-engine.js');
globalThis.load=original;
function check(v,msg) { if (!v) throw Error(msg); }
const specs=[
  ...Array.from({length:5},(_,i)=>['town/grand_well_lv'+(i+1),160,160,80,122]),
  ['town/grand_depot_9',224,200,112,170],['town/east_well_tap',64,64,32,52],
  ['castle/inner_arch',128,112,64,88],['castle/inner_brazier_pillar_lit',64,80,32,62],
  ...Array.from({length:3},(_,i)=>['tiles/redspring_sanctum_'+i,64,32,32,16])
];
// Offscreen readback used by pointer tests and the two masonry-to-lintel joints.
const createElement=document.createElement;
document.createElement=tag=>{
  const el=createElement(tag);
  if(tag==='canvas') {
    const base=el.getContext;
    el.getContext=type=>{
      let image;
      return new Proxy(base(type),{get:(ctx,key)=>{
        if(key==='drawImage') return (source,...args)=>{image=source;};
        if(key==='getImageData' && image?.file) return ()=>{
          const f=image.file; f.mask??=pngAlpha(f.bytes);
          const data=new Uint8ClampedArray(f.w*f.h*4);
          f.mask.alpha.forEach((v,i)=>{data[i*4+3]=v;});
          return {data};
        };
        return ctx[key];
      }});
    };
  }
  return el;
};
const px=PIXEL_ENV;
for (const [key,w,h,ax,ay] of specs) {
  const s=px.lookup(key);
  check(s && s.image.naturalWidth===w && s.image.naturalHeight===h && s.ax===ax && s.ay===ay,'등록·기준점 '+key);
  missing.add(s.image.file.path);
}
// Independent failed loads must reach the same procedural/legacy drawing paths.
missing.add('art/px/town/grand_depot_9_big.png');
original(root+'/js/art_px.js');
const fallbackPx=PIXEL_ENV;
check(!fallbackPx.has('town/grand_depot_9_big'),'큰 창고 누락');
for (const [key] of specs) check(!PIXEL_ENV.draw(context,key,0,0),'누락 '+key);
globalThis.PIXEL_ENV=px; missing.clear();
GAME.newGame('knight');
const world=GAME.S.world, actor=world.localActor;
T157.center(DATA.FIELD1.center,DATA.FIELD1.center);
let matrix=[1,1,0,0], stack=[], pixels,images,rects,origins;
context.save=()=>stack.push(matrix.slice());
context.restore=()=>{matrix=stack.pop();};
context.translate=(x,y)=>{matrix[2]+=x*matrix[0];matrix[3]+=y*matrix[1];};
context.scale=(x,y)=>{matrix[0]*=x;matrix[1]*=y;};
context.drawImage=(image,...args)=>{
  if (!image.file) return;
  const f=image.file;
  f.mask??=pngAlpha(f.bytes);
  const [sx,sy,sw,sh,dx,dy,dw,dh]=args.length===8?args:[0,0,f.w,f.h,...args.slice(0,2),args[2]??f.w,args[3]??f.h];
  const [mx,my,tx,ty]=matrix, left=tx+dx*mx, top=ty+dy*my;
  images.push(f.path);
  if(origins) origins.set(f.path,[Math.round(left),Math.round(top)]);
  for(let j=0;j<Math.round(dh*my);j++) for(let i=0;i<Math.round(dw*Math.abs(mx));i++) {
    const u=sx+Math.floor(i*sw/(dw*Math.abs(mx))),v=sy+Math.floor(j*sh/(dh*my));
    if(f.mask.alpha[v*f.w+u]) pixels.add((Math.round(top)+j)*4096+Math.round(left)+(mx<0?-1-i:i));
  }
};
function rect(x,y,w,h) {
  const [mx,my,tx,ty]=matrix;
  for(let j=Math.floor(ty+y*my);j<Math.ceil(ty+(y+h)*my);j++)
    for(let i=Math.floor(tx+x*mx);i<Math.ceil(tx+(x+w)*mx);i++) pixels.add(j*4096+i);
}
let path=[];
context.beginPath=()=>{path=[];};
context.moveTo=context.lineTo=(x,y)=>path.push([x,y]);
context.fill=()=>{
  if(path.length!==4) return;
  // Wall faces have two vertical edges and a 1:2 sloping cap.
  const [[left,y0],[right,y1],,[,top]]=path;
  for(let x=left;x<right;x++) {
    const dy=(x+.5-left)*(y1-y0)/(right-left);
    rect(x,top+dy-1,1,y0-top+1);
  }
};
function capture(it,tt=0) {
  pixels=new Set(); images=[]; rects=[]; origins=new Map();
  context.fillRect=(...args)=>{rects.push([context.fillStyle,...args]);rect(...args);};
  T157.drawTownMapItem(it,tt,actor,1);
  check(stack.length===0,'Canvas stack '+it.kind);
  return {it,pixels,images,rects,origins};
}
function ground(repertoire) {
  const seen=new Set(), oldTile=px.tile;
  px.tile=repertoire.tile;
  for(let y=(DATA.FIELD1.center-6);y<=(DATA.FIELD1.center+5);y++) for(let x=(DATA.FIELD1.center-6);x<=(DATA.FIELD1.center+5);x++) {
    if(GAME.tiles[y][x]!=='tsanctum') continue;
    images=[];pixels=new Set();
    T157.paintLinkTile(context,x,y,0,0,0,0,[]);
    for(const path of images) seen.add(path);
  }
  px.tile=oldTile;
  return [...seen].sort();
}
check(ground(px).join()===specs.slice(-3).map(([k])=>'art/px/'+k+'.png').join(),'성역 바닥 3변주');
check(ground(fallbackPx).every(p=>p.includes('/plaza_')) && ground(fallbackPx).length>0,'기존 광장 폴백');

const townItem=kind=>T157.buildTownMapItems().find(it=>it.kind===kind);
const methods={draw:px.draw,has:px.has};
Object.assign(px,{draw:fallbackPx.draw,has:fallbackPx.has});
check(capture(townItem('well')).images.some(s=>s.endsWith('/well_lv1.png')),'기존 우물');
check(capture(townItem('depot')).images.some(s=>/\/depot_(orange_)?\d.png$/.test(s)),'기존 창고');
check(capture(townItem('eastWellTap')).rects.length>=4,'절차 급수전');
check(!townItem('innerArch') && !townItem('innerBrazier') &&
  T157.buildTownMapItems().filter(it=>it.kind==='innerWall' && it.corner).length===12,'기존 모서리 담장');
Object.assign(px,methods);

missing.add('art/px/town/grand_depot_9_big.png');
original(root+'/js/art_px.js');
const smallDepotPx=PIXEL_ENV;
check(!smallDepotPx.has('town/grand_depot_9_big'),'큰 창고 단독 누락');
Object.assign(px,{draw:smallDepotPx.draw,has:smallDepotPx.has});
check(capture(townItem('depot')).images.includes('art/px/town/grand_depot_9.png'),'작은 성역 창고 폴백');
Object.assign(px,methods);globalThis.PIXEL_ENV=px;missing.clear();

for(const [step,red] of DATA.DEPOT.steps.entries()) {
  Object.assign(world.depot,{red,orange:0});
  const depot=capture(townItem('depot'));
  check(depot.images.includes('art/px/town/grand_depot_9_big.png') &&
    depot.rects.filter(([color])=>color==='#ca4845').length===step,'창고 계단 '+step);
}
Object.assign(world.depot,{red:0,orange:1000});
check(capture(townItem('depot')).rects.some(([color])=>color==='#ed963c'),'주황 비축');
world.depot.orange=0;
const arch=townItem('innerArch'),brazier=townItem('innerBrazier');
check(capture({...arch,shields:true}).rects.length>capture(arch).rects.length,'공성 결계');
check(capture({...brazier,innerStand:true}).rects.length===capture(brazier).rects.length+3,'결전 불꽃');
const artKinds=['well','depot','innerArch','innerBrazier','eastWellTap'];
const neighbors=['bld','treasury','guild','stall','cart','npc','npcDeco','board','innerWall','gardenProp','towerDoor'];
const errors=new Map();
function compare(a,b) {
  // 맵 점검 2026-12-08: 내성 돌벽은 문·화로 기둥과 이어 붙는 그림이라 서로 겹쳐도 된다(깊이 순으로 가려짐)
  const joined=k=>k==='innerArch' || k==='innerBrazier' || k==='innerWall';
  if (a.it.kind==='innerWall' && joined(b.it.kind) || b.it.kind==='innerWall' && joined(a.it.kind)) return;
  // 내성 문은 탑이 있는 큰 그림이라, 앞쪽 가판대가 문 아랫부분을 가리는 것은 정상이다
  if ([a.it.kind,b.it.kind].sort().join()==='innerArch,stall') return;
  let count=0;
  const [small,big]=a.pixels.size<b.pixels.size?[a,b]:[b,a];
  for(const p of small.pixels) if(big.pixels.has(p)) count++;
  // 두툼한 내성 돌벽이 게시판 발치·상점 바닥돌과 조금 맞닿는 것은 화면으로 확인하고 허용(600px 미만)
  const pairKinds=[a.it.kind,b.it.kind];
  if (count<600 && pairKinds.includes('innerWall') && (pairKinds.includes('board') || pairKinds.includes('bld'))) count=0;
  if(count) {
    const name=o=>o.it.kind+' '+(o.it.key??o.it.side??o.it.i??o.it.spot?.id??'')+' '+[o.it.x-77,o.it.y-77];
    const key=name(a)+' / '+name(b);
    errors.set(key,Math.max(errors.get(key)||0,count));
  }
}
// Source-pixel samples on the top faces of the SW, SE and front outer stones.
const paving=[
  [[49,104,57,109],[104,104,113,109],[75,112,85,115]],
  [[48,99,56,103],[104,95,112,99],[76,109,84,113]],
  [[41,97,45,100],[113,97,117,100],[59,108,64,111]],
  [[36,99,44,103],[117,99,125,103],[74,108,84,111]],
  [[29,100,37,104],[124,100,132,104],[75,110,85,114]]
];
// Conservative bounds around the upright pump or the fountain column and all upper bowls.
const upperBounds=[[46,16,104,73],[43,9,85,66],[51,3,108,101],[54,2,105,89],[53,1,106,76]];
let worstCover=0;
function checkPumpCrew(items,lv,n,main) {
  const well=main.find(o=>o.it.kind==='well'), path='art/px/town/grand_well_lv'+lv+'.png';
  const [left,top]=well.origins.get(path), mask=fileImage(path).mask;
  const crew=items.filter(it=>it.kind==='pumper');
  check(crew.length===n,'일꾼 수 '+lv+'/'+n);
  const wellIndex=items.findIndex(it=>it.kind==='well'), sceneWell=items[wellIndex];
  check(crew.every(it=>items.indexOf(it)>wellIndex && it.depth>sceneWell.depth),'일꾼 깊이 '+lv);
  const cover=1-[sceneWell,...crew].reduce((light,it)=>light*(1-it.cover),1);
  check(cover+.22<.45,'우물·일꾼 누적 가림 + 블룸 '+lv);
  const [x0,y0,x1,y1]=upperBounds[lv-1];
  const upper=new Set();
  let opaque=0;
  for(let y=0;y<mask.h;y++) for(let x=0;x<mask.w;x++) {
    if(!mask.alpha[y*mask.w+x]) continue;
    opaque++;
    // Lv3 has open space beside the narrow pedestal above its round paving.
    const onPedestal=lv!==3 || y<76 || (x>=63 && x<=96);
    if(onPedestal && x>=x0 && x<=x1 && y>=y0 && y<=y1) upper.add((top+y)*4096+left+x);
  }
  const stun=world.well.stunUntil;
  for(let beat=0;beat<=4;beat++) {
    if(beat===4) world.well.stunUntil=GAME.S.t+1; // All workers rest in frame zero.
    const covered=new Set();
    for(const it of crew) {
      const worker=capture(it,beat/4), frame=beat===4?0:(beat+it.i)%4;
      const key='town/pumper_'+frame, origin=worker.origins.get('art/px/'+key+'.png');
      check(origin,'일꾼 동작 '+lv+'/'+it.i+'/'+frame);
      // Sole reference in the 56×72 worker PNG, independent of its registered anchor.
      const x=origin[0]+28-left, y=origin[1]+71-top;
      const [l,t,r,b]=paving[lv-1][it.i];
      check(x>=l && x<=r && y>=t && y<=b && mask.alpha[y*mask.w+x],'바깥 돌 발판 '+[lv,it.i,x,y]);
      for(const p of worker.pixels) if(upper.has(p)) covered.add(p);
      for(const other of main) if(other.it.kind!=='well') compare(other,worker);
    }
    worstCover=Math.max(worstCover,covered.size/opaque);
    check(covered.size<=opaque*.12,'중앙 기둥·윗단 '+[lv,n,beat,covered.size,opaque]);
  }
  world.well.stunUntil=stun;
}
for(const [dx,dy] of [[0,0],[.31,.49],[.55,.77],[.79,.17]]) {
  T157.center(DATA.FIELD1.center+dy/32+dx/64,DATA.FIELD1.center+dy/32-dx/64);
  for(let lv=1;lv<=5;lv++) {
    world.well.lv=lv;
    for (const key of Object.keys(world.bld)) world.bld[key]=Math.min(2,lv-1);
    const items=T157.buildTownMapItems();
    const main=items.filter(it=>artKinds.includes(it.kind)).map(it=>capture(it));
    check(main.length===11 && main.every(o=>o.it.kind==='well' || o.it.depth===o.it.x+o.it.y),'배치·깊이');
    check(main.find(o=>o.it.kind==='well').images.includes('art/px/town/grand_well_lv'+lv+'.png'),'우물 '+lv);
    const cfg=DATA.WELL.levels[lv], normal=cfg.workers;
    for(let n=1;n<=3;n++) {
      cfg.workers=n;
      checkPumpCrew(T157.buildTownMapItems(),lv,n,main);
    }
    cfg.workers=normal;
    for(let i=0;i<main.length;i++) for(let j=0;j<i;j++) compare(main[i],main[j]);
    for(const it of items.filter(it=>neighbors.includes(it.kind))) {
      const near=main.filter(o=>Math.abs((o.it.x-o.it.y)-(it.x-it.y))*32<320 && Math.abs(o.it.x+o.it.y-it.x-it.y)*16<450);
      if(!near.length) continue;
      const other=capture(it);
      for(const a of near) compare(a,other);
    }
  }
}
const structure=T157.townStructure('depot'), savedHP=structure.state.hp;
for(const hp of [Math.floor(structure.max*.4),0]) {
  structure.state.hp=hp;
  const scene=T157.buildTownMapItems(), building=capture(scene.find(it=>it.kind==='depot'));
  check(building.images.some(p=>p.endsWith(hp ? '/grand_depot_9_big.png' : '/depot_ruined.png')),'손상·폐허');
  for(const it of scene.filter(o=>o.kind!=='depot' && artKinds.includes(o.kind))) compare(capture(it),building);
}
structure.state.hp=savedHP;
for(const [pair,n] of errors) print(n+'px '+pair);
check(!errors.size,'마을 불투명 픽셀 겹침 '+errors.size+'쌍');
print('v1.57 통과 · 12장 등록·누락·기준점 · 우물 5단계 · 중앙 가림 최대 '+(100*worstCover).toFixed(2)+'% · 기타 겹침 0px');
