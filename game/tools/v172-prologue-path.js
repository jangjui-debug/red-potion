// jsc tools/v172-prologue-path.js -- .
// Reuse the v170 input bot, including its nested service, siege retry and rescue ticks.
const tileKinds=new Set(['water','tbld','rockEdge','forestEdge']);
const audited=new Map(),tileRows=new Map();
function inspectFrame(p) {
  const q=p.prologue;
  if (!q || q.done || q.act>=8) return;
  if (!tileRows.has(p.originTown))
    tileRows.set(p.originTown,PROLOGUE.navigation.homeTileRows(DATA.HOMELANDS[p.originTown]));
  const rows=tileRows.get(p.originTown);
  const actors=[p,...q.followers,...q.objects.filter(o=>['enemy','raider','hunt','service','boss'].includes(o.kind) && !o.done)];
  if (q.cartPos) actors.push(q.cartPos);
  for (const a of actors) {
    const x=Math.floor(a.x),y=Math.floor(a.y);
    const valid=q.act>=4 ? rows[y]?.[x] && !tileKinds.has(rows[y][x]) :
      PROLOGUE.floor(q.act,x+.5,y+.5,q.wings);
    if (!valid) throw Error(p.race+'/'+q.act+' '+(a.id||a.role||'마차')+' '+a.x+','+a.y);
  }
  const key=p.race+'/'+p.cls;
  if (!audited.has(key)) audited.set(key,new Set());
  audited.get(key).add(q.act);
}
globalThis.installProloguePathAudit=game=>{
  const update=game.update;
  game.update=(...args)=>{
    const result=update(...args);
    inspectFrame(game.S.world.localActor);
    return result;
  };
};
load((arguments[0]||'.')+'/tools/v170-prologue2.js');
for (const race of races) for (const cls of ['knight','archer'])
  check(audited.get(race+'/'+cls)?.size===8,'전 막 이동 검사 '+race+'/'+cls);

for (const race of races) {
  G.newGame('knight','male',{race,prologue:true,legacyOpening:true,seed:131});
  let p=actor();
  PROLOGUE.reset(p,4);
  const rows=tileRows.get(p.originTown),tested=new Set();
  function closest(x,y) {
    let min=Infinity;
    for (const [j,row] of rows.entries()) for (const [i,kind] of row.entries())
      if (!tileKinds.has(kind)) min=Math.min(min,Math.hypot(i+.5-x,j+.5-y));
    return min;
  }
  function blockedClick(x,y) {
    const min=closest(x,y);
    check(send('move',{x,y}),'막힌 곳 이동 입력');
    const end=p.prologue.dest;
    for (let i=0;i<1800 && Math.hypot(p.x-end.x,p.y-end.y)>.000001;i++) G.update(dt);
    check(Math.abs(Math.hypot(p.x-x,p.y-y)-min)<.00001,'최근접 칸 '+race+' '+x+','+y);
  }
  for (const [y,row] of rows.entries()) for (const [x,kind] of row.entries()) {
    if (tileKinds.has(kind) && !tested.has(kind)) {blockedClick(x+.5,y+.5);tested.add(kind);}
  }
  blockedClick(-5.5,16.5);
  // Press screen-down beside a vertical wall. The x component is blocked,
  // while the y component should carry the actor along its edge.
  let slid=false;
  for (let y=1;y<rows.length-2 && !slid;y++) for (let x=1;x<rows[y].length-1 && !slid;x++) {
    if (tileKinds.has(rows[y][x]) || !tileKinds.has(rows[y][x+1]) || tileKinds.has(rows[y+1][x])) continue;
    p.x=x+.99;p.y=y+.5;G.padKeys.s=true;G.update(dt);G.padKeys.s=false;
    check(p.x===x+.99 && p.y>y+.5,'벽을 따라 한 축 이동 '+race);
    slid=true;
  }
  check(slid,'벽 미끄러짐 시험 위치');
  for (const version of [1,2,3]) {
    G.saveGame();const save=G.readSave();
    if (version===1) delete save.prologue.version;else save.prologue.version=version;
    save.pos=[0.5,0.5];save.prologue.cartPos={x:.5,y:.5};
    localStorage.setItem(key,JSON.stringify(save));
    check(G.loadGame(),'옛 고향 저장');p=actor();inspectFrame(p);
    check(p.prologue.act===4 && p.x===31 && p.y===18 && !p.prologue.dest,'옛 저장 막 시작 위치');
    send('move',{x:9,y:19});
    for (let i=0;i<1000 && Math.hypot(p.x-9,p.y-19)>.01;i++) G.update(dt);
    check(Math.hypot(p.x-9,p.y-19)<.01,'복구 후 이동');
  }
  p.prologue.rescued=[0,1,2,3];
  p.homeRuin.buildings={shop:true,forge:true,vault:true};
  PROLOGUE.homeAct(p,6);
  const sites=new Set();
  for (const lot of PROLOGUE.lots) {
    const at=PROLOGUE.lotAt(p,lot);
    sites.add(at.join(','));
    let opened;
    UI.openShop=tab=>{opened=tab;};
    send('interact',{id:'service-'+lot.id});
    for (let i=0;i<1200 && !opened;i++) G.update(dt);
    check(opened===lot.id,'일꾼 '+race+'/'+lot.id);
  }
  check(sites.size===3,'일꾼 자리 중복');
  PROLOGUE.homeAct(p,7);
  const gate=p.prologue.gate;
  for (let i=0;i<1800 && gate.hp===gate.max;i++) G.update(dt);
  check(gate.hp<gate.max,'잔당이 문에 도착 '+race);
  G.newGame('knight','male',{race,skipPrologue:true});
  p=actor();p.prologue.rescued=[0];G.saveGame();check(G.loadGame(),'재구출 마을');
  const sign=G.S.homeProps.find(o=>o.role==='rescue');
  check(sign,'재구출 표지 '+race);walkTo(sign.x,sign.y,true);
  check(actor().prologue.returnAct===8 && actor().prologue.act===1,'재구출 진입 '+race);
}
// A short approach to a wing mouth must reach the click even when the
// entrance waypoint is on the opposite side of the hall-radius boundary.
const walker=actor();
Object.assign(walker,{x:108.5,y:108.5});
const edge={x:166.5,y:124.5};
walker.prologue.objects=[];
send('move',edge);
for (let i=0;i<1500 && Math.hypot(walker.x-edge.x,walker.y-edge.y)>.001;i++) G.update(dt);
check(Math.hypot(walker.x-edge.x,walker.y-edge.y)<.001,'홀 경계의 감옥 바닥 클릭');
print('6종족 · 2직업 전 막과 이동 개체, 최근접 이동, 옛 저장, 세 시설, 재구출 확인');
