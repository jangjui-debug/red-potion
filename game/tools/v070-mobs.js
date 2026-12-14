// From game/: jsc tools/v070-mobs.js -- .
const root = arguments[0] || '.';
load(root+'/tools/v062-engine.js');
const F = fightTest, G = GAME, DG = DUNGEON;
const check = (ok, msg) => { if (!ok) throw Error(msg); };
const place = (actor, at) => { [actor.x,actor.y] = at; };
function step(n=1) {
  for (let i=0;i<n;i++) G.update(.01);
}
function room(key, party=0) {
  startTrial(key,1,17,party,DG.version);
  G.S.mons.length=0;
  return G.S.cave.layout;
}
function launch(kind, origin, target) {
  const m=F.dungeonSpawn(kind,origin,G.S.cave.layout.rules,false,0);
  Object.assign(m,{state:'windup',windT:.005,target});
  const hp=target.hp;
  F.updateMon(m,.01);
  const shot=F.projs.at(-1);
  check(shot?.tgt===target && shot.kind===(kind==='rockGob'?'slingStone':'javelin'),kind+' 발사');
  check(target.hp===hp,kind+' 선딜 끝에 즉발 피해');
  return shot;
}
function track(target) {
  let hp=target.hp, hits=0;
  Object.defineProperty(target,'hp',{configurable:true,get:()=>hp,set:v=>{if(v<hp) hits++; hp=v;}});
  return ()=>hits;
}
for (const [kind,key] of [['rockGob','cave'],['orcSpear','fort']]) {
  for (const who of ['hero','escort','skeleton']) for (const vanish of [false,true]) {
    const L=room(key,who==='escort'?1:0), p=G.S.p;
    const [x,y]=L.zones[L.start].center.map(v=>v+.5);
    let t=p;
    if (who==='escort') {
      t=G.guildMembers(G.escortParty())[0];
      G.toggleEscort();
      t.escortHold={x:x+1.5,y};
      place(p,L.stairs.map(v=>v-2));
    } else if (who==='skeleton') {
      t={hp:100,max:100,st:DATA.SKELETON(12),expire:20,rise:1,atkCd:1,hitT:0};
      G.S.skels.push(t);
    }
    place(t,[x+1.5,y]);
    const hits=track(t), pr=launch(kind,[x-1.5,y],t), before=pr.x;
    step();
    check(F.projs.includes(pr) && pr.x>before && !hits(),kind+' 비행 중 '+who);
    if (vanish) {
      if (who==='hero') t.dead=true;
      else if (who==='escort') G.escortParty().ids.length=0;
      else G.S.skels.splice(G.S.skels.indexOf(t),1);
    }
    step(30);
    check(!F.projs.includes(pr) && hits()===(vanish?0:1),kind+' 착탄/정리 '+who+' '+vanish);
  }

  // Move around a real stone corner after launch. Both endpoints are walkable.
  const L=room(key), p=G.S.p;
  const chamber=at=>L.zones.find(z=>z.w && DG.contains(z,...at));
  let corner;
  for (let y=2;y<L.height-2 && !corner;y++) for (let x=2;x<L.width-2 && !corner;x++) {
    const a=[x+.5,y+.5], b=[x+2.5,y+.5], c=[x+2.5,y+1.5];
    if (F.mazeSight(...a,...b,true) && F.mazeSight(...b,...c,true) &&
        chamber(b)===chamber(c) && !F.mazeSight(...a,...c,true)) corner=[a,b,c];
  }
  check(corner, '돌벽 모퉁이');
  const [a,b,c]=corner;
  place(p,b);
  const hits=track(p), blocked=launch(kind,a,p);
  place(p,c); step(30);
  check(!hits() && !F.projs.includes(blocked),kind+' 벽 엄폐');
  place(p,b);
  const leave=launch(kind,a,p);
  F.openDungeonFloor(2);
  check(!F.projs.includes(leave) && !hits(),kind+' 층 전환');
}
// Fire across a low fence, then repeat against a closed ward. Move behind the
// ward after release so both the launch and the flight collision are exercised.
for (const kind of ['rockGob','orcSpear']) {
  let L=room('lookout'), p=G.S.p;
  const fence=L.devices.find(d=>d.type==='fence');
  const front=fence.at.map((v,i)=>2*v-fence.behind[i]);
  place(p,front);
  check(!F.mazeSight(...front,...fence.behind) && F.mazeSight(...front,...fence.behind,true),'낮은 목책');
  const hits=track(p);
  launch(kind,fence.behind,p); step(25);
  check(hits()===1,kind+' 목책 너머 명중');

  L=room('spire'); p=G.S.p;
  const ward=L.devices.find(d=>d.type==='ward'), axis=ward.dir==='nw'?1:0;
  const from=ward.at.slice(), near=ward.at.slice(), far=ward.at.slice();
  from[axis]-=2; near[axis]--; far[axis]++;
  place(p,near);
  const covered=track(p), shot=launch(kind,from,p);
  place(p,far); step(30);
  check(!F.mazeSight(...from,...far,true) && !F.projs.includes(shot) && !covered(),kind+' 닫힌 결계');

  L=room('cave'); p=G.S.p;
  const start=L.zones.find(z=>z.type==='small');
  let door;
  for (let y=start.y;y<start.y+start.h && !door;y++) for (let x=start.x;x<start.x+start.w && !door;x++) {
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const a=[x+.5-dx,y+.5-dy], b=[x+.5,y+.5], c=[x+.5+dx,y+.5+dy];
      if (!DG.contains(start,...c) && DG.contains(start,...a) && F.mazeSight(...a,...c,true)) {
        door=[a,b,c]; break;
      }
    }
  }
  check(door,'열린 방 문턱');
  place(p,door[1]); const leaving=track(p), flight=launch(kind,door[0],p);
  place(p,door[2]); step(25);
  check(!leaving() && !F.projs.includes(flight),kind+' 열린 문으로 방을 나간 표적');
}

// FNV-1a of the complete v0.69 layouts, including ordered paid slots, wave
// boundaries, patrols, tiles and devices. Capture both normal and fixed paths.
const signatures={
  crypt:[['40890368','97feccf1'],['73f782dc','8b1eff0b'],['575e5dd0','b5c3e72a'],['9371058f','a76d90d3']],
  spire:[['4807a5a7','9b8b770e'],['25451ad2','7c44cff3'],['6f2125ea','de31fc6d'],['dee07783','436d9d0e']],
};
for (const key of Object.keys(signatures)) for (const gen of [60,61,62,63]) {
  for (const fixed of [false,true]) {
    let h=2166136261;
    for (const f of [1,2,4,5]) {
      const L=fixed ? DG.fixed(key,f,gen) : DG.generate(key,17,f,gen);
      for (const ch of JSON.stringify(L)) h=Math.imul(h ^ ch.charCodeAt(0),16777619);
    }
    check((h>>>0).toString(16)===signatures[key][gen-60][+fixed],key+' 이전 배치 '+gen+' '+fixed);
  }
  startTrial(key,2,17,0,gen);
  const old=JSON.stringify(G.S.cave.layout), r=G.S.cave.layout.rooms[0], id=r.id+':0';
  F.dungeonFloorState().paid[id]=true;
  G.saveGame();
  check(G.loadGame() && G.readSave().v===16 && G.S.cave.progress.generation===gen &&
    JSON.stringify(G.S.cave.layout)===old && F.dungeonFloorState().paid[id],key+' 진행 중 저장 복원 '+gen);
}
{
  F.openDungeonFloor(7);
  F.killMon(G.S.cave.fight.m);
  G.exitCave();
  check(G.enterCave('spire') && G.S.cave.progress.run===18 && G.S.cave.layout.version===DG.version,'승리 뒤 새 배합');
  const d=G.readSave();
  d.activeDungeon=null;
  d.dungeons.crypt={wins:1,run:2,rest:1,floors:{},generation:63};
  localStorage.setItem('red-potion-save-v1',JSON.stringify(d));
  check(G.loadGame() && G.enterCave('crypt') && G.S.cave.layout.version===DG.version,'이전 판 승리 직후 저장');
}
for (const key of ['crypt','spire']) {
  const mix=DG.definitions[key].mix;
  const majority=key==='crypt'?['wraith','ghoul']:['skelSoldier','skelarcher'];
  check(mix.length===10 && majority.every(k=>mix.includes(k)) && mix.filter(k=>majority.includes(k)).length>5,key+' 주력 편성');
  for (const L of [DG.generate(key,17,2),DG.fixed(key,2)]) {
    for (const groups of [L.rooms.filter(r=>r.type!=='hall'),L.rooms.filter(r=>r.type==='hall'),L.patrols,L.ambushes]) {
      const slots=groups.flatMap(g=>g.spawns);
      check(slots.every(s=>mix.includes(s.kind)),key+' 새 편성 슬롯');
    }
    if (key==='crypt') check(L.rooms.some(r=>r.spawns.some(s=>s.kind==='wraith')),'새 묘지의 망령');
  }
}
{
  const L=room('crypt'), p=G.S.p;
  const w=F.dungeonSpawn('wraith',[p.x+.5,p.y],L.rules,false,0);
  const soldier=F.dungeonSpawn('skelSoldier',[p.x-1,p.y],L.rules,false,1);
  check(w.kind===soldier.kind && w.d.name==='망령' && w.poise===0 && soldier.poise===24 && !soldier.d.bodyFilter,'망령과 병사의 실체');
  let filter='none', draws=0;
  const stack=[];
  context.save=()=>stack.push(filter);
  context.restore=()=>{filter=stack.pop();};
  Object.defineProperty(context,'filter',{configurable:true,get:()=>filter,set:v=>{filter=v;}});
  context.drawImage=()=>{ if(filter===w.d.bodyFilter && /opacity/.test(filter)) draws++; };
  F.camera(); G.draw();
  check(draws>0,'망령 색조·반투명 그림 호출');
}
print('v0.70 돌·창의 비행·엄폐·표적·장면 전환, 두 배합·망령 외형, 세대 60~63 저장 재현 통과');
