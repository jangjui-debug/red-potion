// game/ 에서 jsc tools/v061-maze.js -- . check
//             jsc tools/v061-maze.js -- . dump cave 2 17
const root=arguments[0] || '.', mode=arguments[1] || 'check';
const originalLoad=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  const marker='  window.GAME = {';
  (0,eval)(readFile(path).replace(marker,`  window.mazeTest={openDungeonFloor,updateDungeon,killMon,
    walkTile,findPath,hurtMon,drawDungeonMap,drawMazeCompass,drawCaveAtmosphere,drawDungeonShade,
    drawOrcFort,paintPixelDungeon,toggleDungeonMap,discovered,mazeSight,stepToward};
`+marker));
};
load(root+'/tools/headless-engine.js');
globalThis.load=originalLoad;
const DG=DUNGEON,F=mazeTest,G=GAME;
const demand=(ok,msg)=>{if (!ok) throw Error(msg);};
const combatFloors=def=>[1,2,4,5].filter(f=>f<def.floors);
const tag={corridor:'.',small:'o',hall:'H',elite:'K',treasure:'T'};
function dump(key,floor,run) {
  demand(DG.definitions[key] && combatFloors(DG.definitions[key]).includes(floor) && Number.isInteger(run),
    'dump <던전 키> <전투층> <정수 씨앗>');
  const L=DG.generate(key,run,floor);
  print(key+' '+floor+'층 · 씨앗 '+run+' · 본길 '+L.path.length+'/'+L.zones.length+(L.fixed?' · 고정 미로':''));
  print('S 입구 / E 계단 / H 필수 홀 / K 정예 / o 작은 방 / T 상자 / # 벽');
  const rows=L.tiles.map(row=>row.map(t=>t==='wall'?'#':' '));
  for (const z of L.zones) rows[z.center[1]][z.center[0]]=tag[z.type];
  for (const [symbol,at] of [['S',L.entry],['E',L.stairs]]) rows[Math.floor(at[1])][Math.floor(at[0])]=symbol;
  rows.forEach(row=>print(row.join('')));
}
function checkSeeds() {
  const counts={corridor:0,small:0,hall:0,elite:0,treasure:0};
  let total=0,fixed=0,rejected=0,minimum=1,maximum=0,sum=0,loops=0,possible=0,templates=0;
  for (const [key,def] of Object.entries(DG.definitions)) {
    demand(def.mix.length===10 && def.mix.every(k=>DATA.MONSTERS[k] || DATA.DUNGEON_ADD_BASE[k]),key+' 종족');
    for (const floor of combatFloors(def)) {
      const fallback=DG.fixed(key,floor,62);
      demand(fallback.fixed && DG.validateMaze(fallback),'고정안 '+key+floor); templates++;
      let localFixed=0,localRatio=0;
      for (let run=1;run<=200;run++) {
        const L=DG.generate(key,run,floor,62), id=[key,floor,run].join('/');
        demand(L.width===64 && L.height===64 && DG.validateMaze(L),'물리 검증 '+id);
        const ratio=L.path.length/L.zones.length;
        demand(L.rooms.every(r=>{
          const count=r.spawns.length;
          return r.type==='hall' ? count>=(floor<=2?8:11) && count<=(floor<=2?10:14) && L.path.includes(Number(r.id.slice(1))) :
            count>=3 && count<=4 && r.spawns.filter(s=>s.elite).length===(r.type==='elite'?1:0);
        }), '교전 편성 '+id);
        const elite=L.zones.filter(z=>z.type==='elite');
        demand(elite.length===Number(!!L.rules.elite) && elite.every(z=>L.links[z.id].length===1 && !L.path.includes(z.id)),
          '정예 곁길 '+id);
        demand(L.chests.length && L.chests.filter(c=>c.prize==='scroll').length<=1 &&
          L.zones.every(z=>L.links[z.id].length!==1 || z.id===L.start || z.id===L.end ||
            z.type==='elite' || L.chests.some(c=>c.id===z.id)), '막다른 길 보상 '+id);
        demand(L.required.length>=1 && L.required.length<=2 && L.zones.every(z=>tag[z.type]),'구역 종류 '+id);
        for (const z of L.zones) counts[z.type]++;
        const remain=(L.n-1)**2,added=L.gates.length-L.zones.length+1;
        demand(added===Math.round(remain*(['cave','den'].includes(key)?.28:key==='mine'?.14:.2)),'고리 '+id);
        loops+=added; possible+=remain;
        total++; fixed+=+L.fixed; localFixed+=+L.fixed; rejected+=L.fixed?8:L.attempt;
        minimum=Math.min(minimum,ratio); maximum=Math.max(maximum,ratio); sum+=ratio; localRatio+=ratio;
        if (run===1) demand(JSON.stringify(L)===JSON.stringify(DG.generate(key,run,floor,62)), '같은 씨앗 재현 '+id);
      }
      print(key+'/'+floor+' 200층 · 고정 '+localFixed+' · 평균 본길 '+(localRatio/2).toFixed(2)+'%');
    }
  }
  print(JSON.stringify({total,random:total-fixed,fixed,randomPercent:100*(total-fixed)/total,fixedPercent:100*fixed/total,
    rejected,templates,widthAndLocksPassed:total,minimum,maximum,mean:sum/total,loops,possible,counts}));
}
// Break a loop away from its threshold. A point can still walk around the other side.
function checkValidator() {
  const L=DG.fixed('fort',2,62);
  const gate=L.gates.find(g=>g.b-g.a===1);
  const [gx,gy]=gate.at;
  L.tiles[gy-1][gx-2]='wall';
  demand(!DG.validateMaze(L),'폭 2칸 오류 검출');
  L.tiles[gy-1][gx-2]='tfloor';
  demand(DG.validateMaze(L),'폭 원복');
  const z=L.zones.find(z=>z.id%L.n<L.n-1 && !L.links[z.id].includes(z.id+1));
  const [x,y]=z.center;
  for (let i=0;i<=L.span;i++) for (let j=-1;j<=1;j++) L.tiles[y+j][x+i]='tfloor';
  demand(!DG.validateMaze(L),'도면에 없는 통로 검출');
}
function checkRuntime() {
  const storageKey='red-potion-save-v1',fresh=()=>{
    localStorage.data.clear(); Math.random=rng(61); G.newGame('knight'); G.unlockStage(2,true);
    for (const key in DATA.NESTS) G.nestSt(key).peace=3600;
    G.S.p.chain=false;
  };
  const enter=(key='fort')=>demand(G.enterCave(key),'입장 '+key);
  const state=()=>G.S.cave.progress.floors[G.S.cave.floor];
  const move=at=>{[G.S.p.x,G.S.p.y]=at; F.updateDungeon(.05);};
  const visit=r=>move(r.center.map(v=>v+.5));
  const living=r=>G.S.mons.filter(m=>!m.dead && m.encounter===r.id);
  const kill=m=>F.killMon(m);
  const wallet=()=>JSON.stringify([G.S.p.gold,G.S.p.inv.red,G.S.p.mats.weapon,G.S.p.mats.armor]);
  const canvas=document.getElementById('field-minimap');
  canvas.width=canvas.height=192;
  fresh(); G.saveGame();
  const old=G.readSave();
  old.v=11; old.activeDungeon='fort';
  old.dungeons={fort:{run:7,rest:3,best:5,wins:1,floors:{3:{rested:true},5:{paid:{'3:3':true},key:true}}},
    cave:{wins:1},mine:{run:2,rest:1,floors:{1:{rooms:{0:true}}}},watch:{run:2,best:5,wins:1}};
  localStorage.setItem(storageKey,JSON.stringify(old));
  demand(G.loadGame() && G.readSave().v===16,'저장 이행');
  let c=G.S.cave, records=G.S.p.dungeons;
  demand(c.layout.width===48 && c.floor===3 && c.progress.generation===60 && G.S.p.hp===old.hp,'옛 쉼터 이중 회복 방지');
  demand(records.mine.generation===60 && records.cave.generation===DG.version && records.cave.wins===1 &&
    records.watch.generation===DG.version && records.cave.run===1,'부분 기록 / 승리 직후 이행');
  F.openDungeonFloor(5);
  const oldRoom=c.layout.rooms.at(-1);
  demand(state().key && state().paid['3:3'] && JSON.stringify(c.layout.tiles)===JSON.stringify(DG.generate('fort',7,5,60).tiles),'옛 정예와 지도');
  for (const r of c.layout.rooms.slice(0,-1)) {visit(r); living(r).forEach(kill);}
  visit(oldRoom);
  demand(living(oldRoom).length===oldRoom.spawns.length-1 && !living(oldRoom).some(m=>m.elite),'옛 정예 재소환 방지');
  F.openDungeonFloor(7); kill(c.fight.m);
  demand(c.progress.wins===2 && c.progress.run===8 && c.progress.generation===DG.version && c.progress.best===7 && !Object.keys(c.progress.floors).length,'승리 스냅숏');
  G.exitCave(); enter(); c=G.S.cave;
  demand(c.layout.width===64 && c.floor===1,'다음 회차의 새 미로');
  const oldActive={...old,dungeons:{},activeDungeon:'watch'};
  localStorage.setItem(storageKey,JSON.stringify(oldActive)); G.loadGame();
  demand(G.S.cave.progress.generation===60 && G.S.cave.layout.width===48,'층 기록이 없는 활성 구저장');
  F.openDungeonFloor(5);
  demand(G.S.cave.fight.m.kind==='bigbear' && G.S.cave.fight.m.d.name==='폐허의 큰곰 왕' &&
    G.S.cave.fight.m.dungeonBoss.pattern==='charge' && !G.S.cave.fight.m.dungeonBoss.filter,'감시탑 보스');
  fresh(); G.S.p.dungeons={fort:{generation:61}}; enter();
  const initial=G.S.cave.layout;
  const small=initial.rooms.find(r=>r.type==='small'), hall=initial.rooms.find(r=>r.type==='hall');
  const p=G.S.p, target=hall.center.map(v=>v+.5);
  const path=F.findPath(p.x,p.y,...target);
  demand(path.outcome==='arrived' && path.length>8,'층 전체 우회로');
  let steps=0;
  while (Math.hypot(p.x-target[0],p.y-target[1])>.15 && steps++<6000) {
    F.stepToward(p,...target,4,.05);
    demand(F.walkTile(Math.floor(p.x),Math.floor(p.y)),'모서리 통과 중 지형');
  }
  demand(steps<6000,'먼 클릭 실제 도달');
  visit(small); const bystander=living(small)[0];
  const zone=initial.zones.find(z=>z.id%initial.n<initial.n-1 && !initial.links[z.id].includes(z.id+1));
  const [ax,ay]=zone.center, from={x:ax+.5,y:ay+.5}, other=initial.zones[zone.id+1].center;
  const hp=bystander.hp;
  [bystander.x,bystander.y]=other.map(n=>n+.5);
  F.hurtMon(bystander,100,{ref:from});
  demand(bystander.hp===hp,'벽을 사이에 둔 피해 차단');
  visit(hall); demand(!bystander.dead && G.S.mons.includes(bystander),'다른 방 생존');
  const first=living(hall)[0]; kill(first); G.saveGame();
  demand(G.loadGame(),'교전 중 불러오기');
  visit(hall); demand(living(hall).length===hall.spawns.length-1 && !living(hall).some(m=>m.dungeonSlot===first.dungeonSlot),'미완료 홀의 생존 슬롯');
  visit(small); living(hall).forEach(kill);
  demand(living(small).length===small.spawns.length && state().rooms[hall.id] && DG.stairsReady(initial,state()),'선택 방 생존 중 홀 완료');
  demand(F.walkTile(...initial.stairs.map(Math.floor)),'계단 봉인 해제');
  F.drawMazeCompass(G.S.cave);
  demand(G.S.cave.waypoint && F.mazeSight(G.S.p.x,G.S.p.y,...G.S.cave.waypoint),'보행 경로 나침반');
  move(initial.stairs);
  demand(G.S.cave.floor===2,'실제 계단 진입');
  c=G.S.cave;
  const L=c.layout,elite=L.rooms.find(r=>r.type==='elite');
  const stair=L.stairs.map(Math.floor);
  demand(!F.walkTile(...stair),'정예층 잠긴 타일');
  move(L.stairs); demand(c.floor===2,'잠긴 계단 접촉');
  L.rooms.filter(r=>r.type==='hall').forEach(r=>{visit(r);living(r).forEach(kill);});
  demand(!F.walkTile(...stair) && !DG.stairsReady(L,state()),'홀만 완료');
  visit(elite); kill(living(elite).find(m=>m.elite));
  demand(state().key && living(elite).length>=2 && F.walkTile(...stair),'정예 막타 열쇠');
  G.saveGame(); G.loadGame();
  demand(G.S.cave.floor===1,'마지막 쉼터에서 재개');
  F.openDungeonFloor(2); visit(elite);
  demand(!living(elite).some(m=>m.elite) && DG.stairsReady(G.S.cave.layout,state()),'열쇠 막타 저장');
  for (const floor of [3,6,7]) {
    F.openDungeonFloor(floor); demand(G.S.cave.layout.width===48,'쉼터·보스 크기');
    F.drawOrcFort(context); F.paintPixelDungeon(context,G.S.cave.layout,'fort');
  }
  const prizes=new Set();
  for (let run=1;prizes.size<3 && run<=40;run++) {
    fresh(); G.S.p.dungeons={fort:{run,generation:61}}; enter();
    c=G.S.cave;
    const torch=c.layout.torches[0]; move(torch.at);
    demand(state().lit[0] && F.discovered(c,...torch.at),'점화와 발견');
    const visible=c.layout.tiles.flat().filter((_,k)=>F.discovered(c,k%64,Math.floor(k/64))).length;
    demand(visible>0 && visible<c.layout.tiles.flat().filter(t=>t==='tfloor').length,'부분 발견');
    const chamber=c.layout.rooms[0]; visit(chamber);
    for (let y=chamber.y;y<chamber.y+chamber.h;y++) for (let x=chamber.x;x<chamber.x+chamber.w;x++)
      if (c.layout.tiles[y][x]==='tfloor') demand(F.discovered(c,x,y),'입장한 방 전체 공개');
    const chest=c.layout.chests.find(t=>!prizes.has(t.prize));
    if (!chest) continue;
    const before=JSON.parse(wallet()); move(chest.at);
    const after=wallet(),saved=G.readSave();
    const index=chest.prize==='gold' ? 0 : chest.prize==='potions' ? 1 : chest.slot==='weapon' ? 2 : 3;
    before[index]+=chest.prize==='gold' ? 6+c.floor*2 : chest.prize==='potions' ? 3 : 1;
    demand(after===JSON.stringify(before) && state().chests[chest.id] && Math.abs(G.S.p.trailUntil-G.S.t-10)<1e-8,'상자 지급 '+chest.prize);
    F.drawDungeonMap(); F.drawCaveAtmosphere(0); F.drawDungeonShade();
    F.toggleDungeonMap(); demand(c.mapExpanded,'지도 확대');
    F.toggleDungeonMap(); demand(!c.mapExpanded,'지도 축소');
    F.toggleDungeonMap(); move([G.S.p.x+.1,G.S.p.y]); demand(!c.mapExpanded,'이동으로 지도 닫기');
    move(chest.at); demand(wallet()===after,'같은 자리 중복 방지');
    demand(typeof saved.dungeons.fort.floors[1].fog==='string' && saved.dungeons.fort.floors[1].fog.length<=683,'압축 저장');
    G.loadGame(); c=G.S.cave;
    demand(F.discovered(c,...torch.at) && state().lit[0] && state().chests[chest.id],'발견·횃불·상자 복원');
    G.exitCave(); enter(); move(chest.at); demand(wallet()===after,'재입장 뒤 재지급 방지');
    // Walk the same short stretch using the actual movement input with and without the ten-second effect.
    const p=G.S.p;
    const stride=()=>{
      [p.x,p.y]=chest.at;
      G.padKeys.s=true; G.update(.05); G.padKeys.s=false;
      return Math.hypot(p.x-chest.at[0],p.y-chest.at[1]);
    };
    const boosted=stride();
    p.trailUntil=G.S.t; const normal=stride();
    demand(normal>0 && Math.abs(boosted/normal-1.25)<1e-6,'비전투 이동 거리 +25%');
    const combatRoom=G.S.cave.layout.rooms.find(r=>r.type==='hall');
    visit(combatRoom); p.trailUntil=G.S.t+10;
    demand(Math.abs(stride()-normal)<1e-6,'교전 중 이동 보너스 제외');
    prizes.add(chest.prize);
  }
  demand(prizes.size===3,'상자 세 종류');
  print('저장 11→14 · 48/64칸 전환 · 옛 정예·쉼터·승리 · 방별 생존/경험치 슬롯 · 계단/나침반 · 상자 3종 · 안개/횃불/확대 통과');
}
if (mode==='dump') dump(arguments[2],Number(arguments[3]),Number(arguments[4]));
else if (mode==='check') {checkValidator(); checkSeeds(); checkRuntime();}
else throw Error('check 또는 dump');
