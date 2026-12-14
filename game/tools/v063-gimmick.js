// jsc tools/v063-gimmick.js -- . check
const root=arguments[0] || '.';
if ((arguments[1] || 'check')!=='check') throw Error('check 모드를 사용하세요');
load(root+'/tools/v062-engine.js');
const F=fightTest,M=MAZE_DEVICES,DG=DUNGEON,G=GAME;
let checks=0,floors=0,restored=0,windows=0,fixed=0,fixture='';
const totals={},byDungeon={};
function check(value,reason) {
  if (!value) throw Error(fixture+' '+reason);
  checks++;
}
const place=(p,at)=>{[p.x,p.y]=at;p.path=null;};
const point=at=>({x:at[0],y:at[1]});
function design(L,key) {
  const type=t=>L.devices.filter(o=>o.type===t),blocked=M.blockers(L,{});
  const closed=M.flood(L,L.entry,blocked),open=M.flood(L,L.entry),walk=(map,at)=>map[M.cell(L,at)]>=0;
  check(DG.validateMaze(L),'세 칸 폭과 장치 도달성');
  check(L.devices.length===new Set(L.devices.map(o=>M.cell(L,o.at))).size,'장치 중첩');
  check(L.decor.every(o=>walk(open,o.at) && !blocked.has(M.cell(L,o.at))),'소품 통행');
  check(L.decals.every(o=>walk(open,o.at)),'바닥 무늬 좌표');
  for (const o of L.devices) totals[o.type]=(totals[o.type] || 0)+1;
  const count=(t,min,max)=>check(type(t).length>=min && type(t).length<=max,t+' 수');
  count('herb',1,3);count('bolt',0,1);
  count(['watch','lookout','fort','mine'].includes(key)?'jar':'stone',2,4);
  if (key==='cave') {
    count('crack',2,3);
    check(L.chests.filter(ch=>ch.id==='alcove' && !walk(closed,ch.at)).length===1,'숨은 벽감');
    for (const o of type('crack')) {
      const test=new Set(blocked); for (const k of o.cells) test.delete(k);
      const wide=M.flood(L,L.entry,test,true);
      check(o.ends.every(i=>wide[M.cell(L,L.zones[i].center)]>=0) && wide[M.cell(L,o.at)]>=0,'세 칸 샛길');
      check(!L.links[o.ends[0]].includes(o.ends[1]),'기존 두 구역 사이 새 고리');
    }
  }
  if (key==='mine') {
    count('cart',1,3);
    const rails=new Set(L.decals.filter(o=>o.art.startsWith('rail')).map(o=>M.cell(L,o.at)));
    for (const o of type('cart')) for (let t=o.min;t<=o.max;t++) {
      const at=o.at.slice();at[o.axis]=t;check(rails.has(M.cell(L,at)),'광차 레일 연속');
    }
  }
  if (key==='fort') {
    count('bars',1,1);count('lever',1,1);
    const gate=type('bars')[0],lever=type('lever')[0];
    const chain=L.decals.filter(d=>d.art.startsWith('chain'));
    check(chain[0].from===M.cell(L,gate.at) && chain.at(-1).to===M.cell(L,lever.at) &&
      chain.every((d,i)=>[1,L.width].includes(Math.abs(d.from-d.to)) &&
        (i===0 || chain[i-1].to===d.from) && !blocked.has(d.to)),'지렛대까지 사슬');
    check(L.rooms.filter(r=>r.call).every(r=>type('drum').some(o=>o.room===r.id)),'북과 고함꾼');
  }
  if (key==='spire') {count('ward',1,1);count('pillar',2,2);}
  if (key==='crypt') {
    count('seal',+!!L.rules.elite,+!!L.rules.elite);
    count('rune',L.rules.elite?2:0,L.rules.elite?2:0);
    if (L.rules.elite) {
      check(walk(closed,L.stairs) && L.chests.some(ch=>ch.lock && ch.prize==='scroll' && !walk(closed,ch.at)),'선택 보물');
      check(type('rune')[0].zone!==type('rune')[1].zone,'서로 다른 곁방');
    }
  }
  if (key==='watch') count('hole',0,1);
  if (key==='lookout') {
    count('fence',1,L.rooms.length);
    for (const o of type('fence')) {
      const r=L.rooms.find(g=>g.id===o.room);
      check(r.spawns[0].kind==='rockGob' && walk(closed,o.behind),'방책 뒤 사수 우회');
    }
  }
  for (const win of L.windows) {
    const [x,y]=win.at.map(Math.floor);
    check(L.tiles[y][x]==='wall' && walk(open,win.from),'통과 불가 창');windows++;
  }
  for (const r of L.rooms.filter(r=>r.waves)) {
    check(!walk(M.flood(L,r.center,new Set(r.threshold)),L.entry),'장치 전부 열어도 홀 봉인 유지');
  }
  const state={rooms:{},devices:{},key:false};
  for (const gate of L.devices.filter(o=>o.requires)) {
    for (const id of gate.requires) {
      const others={devices:Object.fromEntries(gate.requires.filter(i=>i!==id).map(i=>[i,true]))};
      check(gate.cells.every(k=>M.blockers(L,others).has(k)),'조작 하나라도 남으면 닫힘');
    }
    for (const id of gate.requires) state.devices[id]=true;
    check(gate.cells.every(k=>!M.blockers(L,state).has(k)),'필수 조작 완료');
  }
  for (const id of L.required) {
    state.rooms=Object.fromEntries(L.required.filter(r=>r!==id).map(r=>[r,true]));
    state.key=true;check(!DG.stairsReady(L,state),'필수 홀 우회 불가');
  }
  state.rooms=Object.fromEntries(L.required.map(id=>[id,true]));state.key=false;
  check(DG.stairsReady(L,state)===!L.rules.elite,'열쇠 조건');
}
function saveRoundTrip(L,c,p) {
  const st=F.dungeonFloorState(),floor=c.floor;
  for (const win of L.windows) {
    const control={...c,layout:{...L,windows:[]},lastTile:-1,seen:c.seen.slice()};
    place(p,win.from);F.exploreMaze(control,JSON.parse(JSON.stringify(st)));
    c.lastTile=-1;F.exploreMaze(c,st);
    check(st.peek[win.zone] && c.seen.every((b,i)=>b===control.seen[i]) && !F.walkable(...win.at),'창 너머 아이콘만 발견');
  }
  // Activate through the same impact / proximity handlers as the interactive controls.
  const bolt=L.devices.find(o=>o.type==='bolt');
  if (bolt) {
    place(p,bolt.latch);F.updateDevices(c,st,.01);
    check(!st.devices[bolt.id],'홀 전 빗장 방지');
  }
  const herb=L.devices.find(o=>o.type==='herb');
  p.hp=p.maxhp*.4;const bottles=p.potsUsed;
  F.terrainImpact(c,herb,false);F.terrainImpact(c,herb,false);
  check(Math.abs(p.hp-p.maxhp*.52)<1e-6 && p.potsUsed===bottles,'약초 12% 한 번');
  for (const o of L.devices.filter(o=>o.hits && o!==herb)) {
    const strikes=o.maxHp?Math.ceil(o.maxHp/p.atk):o.hits;
    for (let hit=1;hit<=strikes;hit++) {
      F.terrainImpact(c,o,false);
      check(M.opened(o,st)===(hit===strikes),'타격 횟수 '+o.type);
    }
  }
  for (const o of L.devices.filter(o=>o.type==='rune')) {place(p,o.at);F.updateDevices(c,st,.01);}
  const hole=L.devices.find(o=>o.type==='hole');
  if (hole) {
    place(p,hole.at);F.updateDevices(c,st,.01);
    check(c.fallAt==null,'필수 홀 전 낙하 방지');
  }
  for (const id of L.required) st.rooms[id]=true;
  if (hole && L.rules.elite) {
    F.updateDevices(c,st,.01);check(c.fallAt==null,'열쇠 전 낙하 방지');
  }
  st.key=true;
  if (bolt) {
    const back=bolt.at.map((v,i)=>2*v-bolt.latch[i]);
    place(p,back);F.updateDevices(c,st,.01);
    check(!st.devices[bolt.id],'앞면에서 빗장 유지');
    place(p,bolt.latch);F.updateDevices(c,st,.01);
    check(M.opened(bolt,st) && bolt.cells.every(k=>!c.doors.has(k)),'뒷면 개방');
  }
  if (hole) {
    place(p,hole.at);p.hp=1;F.updateDevices(c,st,.01);G.S.t+=.69;F.updateDevices(c,st,.69);
    check(c.floor===floor,'낙하 예고');G.S.t+=.011;F.updateDevices(c,st,.011);
    check(c.floor===floor+1 && !p.dead && p.hp>=1 && F.walkable(p.x,p.y) &&
      Math.hypot(p.x-c.layout.entry[0],p.y-c.layout.entry[1])>1.6,'다음 층 착지');
  }
  G.saveGame();check(G.loadGame(),'저장 불러오기');
  if (G.S.cave.floor!==floor) F.openDungeonFloor(floor);
  const loaded=G.S.cave,after=F.dungeonFloorState();
  check(JSON.stringify(L.devices)===JSON.stringify(loaded.layout.devices),'재입장 배치');
  check(loaded.layout.devices.every(o=>M.opened(o,after)) && !loaded.carts.length,'소모·조작 복원');
  check(L.windows.every(win=>after.peek[win.zone]),'엿본 방 복원');
  const life=G.S.p.hp;F.terrainImpact(loaded,loaded.layout.devices.find(o=>o.type==='herb'),false);
  check(G.S.p.hp===life,'재입장 뒤 재회복 금지');
  restored++;
}
function contacts() {
  fixture='기름 단지';
  let p=startTrial('fort',1,1,1,63),c=G.S.cave,st=F.dungeonFloorState();
  const jar=c.layout.devices.find(o=>o.type==='jar'),[near,elite,far]=G.S.mons;
  const [escort]=G.guildMembers(G.escortParty());
  place(p,jar.at);place(escort,jar.at);const hp=p.hp,allyHp=escort.hp;
  for (const m of [near,elite,far]) {place(m,jar.at);m.state='chase';m.hp=m.max=1000;}
  elite.elite=true;near.x+=2.19;far.x+=2.21;
  F.terrainImpact(c,jar,false);F.terrainImpact(c,jar,false);
  check(near.hp===400 && elite.hp===850 && far.hp===1000 && p.hp===hp && escort.hp===allyHp,'반경·피해율·아군');
  fixture='직접 지정 공격';
  p=startTrial('fort',1,1,0,63);c=G.S.cave;st=F.dungeonFloorState();
  const lever=c.layout.devices.find(o=>o.type==='lever');place(p,lever.at);F.orderTerrain(lever);
  for (let i=0;i<20 && !M.opened(lever,st);i++) G.update(.05);
  check(M.opened(lever,st),'클릭과 같은 명령으로 지렛대 타격');
  fixture='광차';
  p=startTrial('mine',1,1,0,63);c=G.S.cave;st=F.dungeonFloorState();
  const cart=c.layout.devices.find(o=>o.type==='cart');
  for (const [i,m] of G.S.mons.entries()) {
    const at=cart.at.slice();at[cart.axis]+=1+i*.12;place(m,at);m.hp=m.max=1000;m.elite=i===0;
  }
  place(p,cart.at);if (cart.axis) p.y-=1;else p.x-=1;
  F.terrainImpact(c,cart,false);
  const initial=G.S.mons.map(m=>cart.axis?m.y:m.x);
  for(let i=0;i<80;i++) F.updateDevices(c,st,.025);
  check(!c.carts.length && G.S.mons.every((m,i)=>m.hp===(i?300:800) && (cart.axis?m.y:m.x)>initial[i]),'관통·넉백·끝에서 파괴');
  fixture='강타와 사선';
  p=startTrial('cave',1,1,0,63);c=G.S.cave;st=F.dungeonFloorState();
  const crack=c.layout.devices.find(o=>o.type==='crack');
  F.terrainImpact(c,crack,true);check(M.opened(crack,st) && crack.cells.every(k=>!c.doors.has(k)),'강타 한 번');
  p=startTrial('lookout',1,1,0,63);c=G.S.cave;
  const fence=c.layout.devices.find(o=>o.type==='fence'),front=fence.at.map((v,i)=>2*v-fence.behind[i]);
  check(!F.walkable(...fence.at) && !F.mazeSight(...front,...fence.behind) &&
    F.mazeSight(...front,...fence.behind,true),'방책 위 투사체·보행 충돌');
  p=startTrial('spire',1,1,0,63);c=G.S.cave;st=F.dungeonFloorState();
  const ward=c.layout.devices.find(o=>o.type==='ward'),axis=ward.dir==='nw'?1:0;
  const a=ward.at.slice(),b=ward.at.slice();a[axis]-=1;b[axis]+=1;
  const rev=c.doorRevision;
  check(!F.mazeSight(...a,...b,true),'결계 너머 사격 방지');
  for(const id of ward.requires) F.terrainImpact(c,c.layout.devices.find(o=>o.id===id),true,999);
  check(c.doorRevision>rev && F.mazeSight(...a,...b,true) && F.findPath(...a,...b).outcome==='arrived','결계 해제 후 사선·길찾기');
  fixture='늑대 냄새';
  p=startTrial('den',1,1,0,63);c=G.S.cave;st=F.dungeonFloorState();
  const pack=c.layout.patrols[0],wolf=G.S.mons.find(m=>m.encounter===pack.id),start=pack.route[0],next=pack.route[1];
  place(wolf,start);
  for(let i=0;i<=8;i++) {
    place(p,start.map((v,j)=>v+Math.sign(next[j]-v)*i));G.S.t+=.26;F.updateDevices(c,st,.26);
  }
  const old=[wolf.x,wolf.y];F.patrolStep(wolf,.1);
  check(Math.hypot(wolf.x-old[0],wolf.y-old[1])===0 && pack.howlAt>G.S.t,'울음 예고');
  for(let i=0;i<30;i++){G.S.t+=.05;F.patrolStep(wolf,.05);}
  const walked=Math.hypot(wolf.x-old[0],wolf.y-old[1]);
  check(walked>0 && walked<=p.c.spd*.88 && c.paws.length && c.scent.trail.length>=8,'흔적 추적 속도·발자국');
  G.S.t+=4;F.updateDevices(c,st,.05);check(!c.paws.length,'발자국 사라짐');
  fixture='무너진 바닥';
  for(let seed=1;seed<=100;seed++) {
    p=startTrial('watch',1,seed,0,63);c=G.S.cave;st=F.dungeonFloorState();
    const hole=c.layout.devices.find(o=>o.type==='hole');if (!hole) continue;
    place(p,hole.at);for(const id of c.layout.required) st.rooms[id]=true;
    p.hp=p.maxhp*.6;F.updateDevices(c,st,.01);G.S.t+=.701;F.updateDevices(c,st,.701);
    check(c.floor===2 && Math.abs(p.hp-p.maxhp*.5)<1e-6,'낙하 피해 10%');break;
  }
}
function artwork() {
  fixture='그림 대체';
  let draws=0,actual=null;
  const paintContext=new Proxy({}, {get:(obj,key)=>key==='fillRect' || key==='stroke' || key==='fill' ?
    ()=>draws++ : key==='drawImage' ? (...args)=>actual=args : context[key]});
  const examples=['common/oil_jar','common/peek_grate_nw','cave/crack_wall_ne','lookout/barricade','den/paw_trail',
    'watch/floor_hole_0','mine/mine_cart','fort/lever_0','crypt/rune_stand_0','spire/ward_wall_ne'];
  for(const path of examples) {
    const before=draws;MAZE_PAINT.draw(paintContext,...path.split('/'),0,0);
    check(draws>before && !actual,'그림 없이 표시 '+path);
  }
  // Deliver an in-memory Image after lookup to exercise the real optional loader and anchors.
  const originalImage=Image,originalPX=PIXEL_ENV;
  globalThis.Image=class {
    set src(path) {
      this.path=path;this.naturalWidth=path.includes('mine_cart')?96:64;
      this.naturalHeight=path.includes('grate')?80:64;this.onload?.();
    }
  };
  load(root+'/js/art_px.js');
  for (const [path,ax,ay] of [['common/oil_jar',32,52],['mine/mine_cart',48,80],['den/paw_trail',32,16],
      ['common/peek_grate_nw',32,58],['common/peek_grate_ne',31,58]]) {
    const before=draws;actual=null;MAZE_PAINT.draw(paintContext,...path.split('/'),0,0);
    const wall=path.includes('grate');
    check(actual?.[0].path==='art/px/maze/'+path+'.png' && actual[wall?5:1]===(wall?16:0)-ax &&
      actual[wall?6:2]===-ay && draws===before,'들어온 PNG 우선·기준점 '+path);
  }
  globalThis.Image=originalImage;globalThis.PIXEL_ENV=originalPX;
}
contacts();artwork();
for (const [key,def] of Object.entries(DG.definitions)) {
  byDungeon[key]=0;
  for (const floor of [1,2,4,5].filter(f=>f<def.floors)) for(let seed=1;seed<=100;seed++) {
    fixture=[key,floor,seed].join('/');
    const p=startTrial(key,floor,seed,0,63),c=G.S.cave,L=c.layout;
    design(L,key);fixed+=Number(!!L.fixed);
    F.camera();F.drawMazeProps(c);F.drawDungeonMap();
    saveRoundTrip(L,c,p);
    floors++;byDungeon[key]++;
  }
  print(key+' '+byDungeon[key]+'층');
}
print(JSON.stringify({floors,restored,fixed,windows,totals,checks}));
