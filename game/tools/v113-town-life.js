// game/에서 jsc tools/v113-town-life.js -- .
const root=arguments[0] || '.', baseLoad=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return baseLoad(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',`  window.T={
    updateTownLife,talkTo,updateMon,beginOutbreak,updateOutbreak,updateSiege,facilityHit,
    areaFacilityHit,guildStrike,hurtMon,castle,walkable,targetable,defsOf,fx,
    view(x,y,size){[camX,camY]=toScreenRaw(x,y); VW=VH=size;}
  };
  window.GAME = {`));
};
load(root+'/tools/headless-engine.js');
function check(ok,msg) { if (!ok) throw Error(msg); }
function fresh() {
  Math.random=rng(113); GAME.newGame('knight'); GAME.unlockStage(2,true);
  GAME.S.mons.length=0; const p=GAME.S.p; p.x=p.y=DATA.FIELD1.center; T.view(DATA.FIELD1.center,DATA.FIELD1.center,3000); return p;
}
{
  const p=fresh(), g=GAME.guildOf();
  const person={id:50,cls:'archer',name:'모래',race:'dwarf',grade:'normal',hp:50,lv:12};
  g.roster.push(person,{...person,id:51},{...person,id:52});
  g.posts[0]=51; g.parties[0].ids=[52]; g.parties[0].mission={type:'nest',target:'cave'};
  g.recruits.push({...person,id:53,wait:600});
  T.updateTownLife(.05);
  const life=GAME.S.townLife, units=life.walkers;
  life.random=rng(113);
  check(life.stops.length===13 && life.stops.every(c=>life.stops.every((_,i)=>c.steps[i]!=null)), '13개 길목 연결');
  check(units.length===DATA.TOWN_LIFE.walkerCap && units.some(a=>a.id===50 && a!==person) &&
    units.some(a=>a.id===53 && a.recruit) && !units.some(a=>[51,52].includes(a.id)), '대기원·지원자·손님');
  const recruit=units.find(a=>a.id===53);
  let menu;
  UI.openShop=(...args)=>{menu=args;};
  T.talkTo(recruit); check(menu?.[0]==='guild' && menu[2].recruit===53,'본인 모집 화면');
  let entered=false, exited=false;
  for (let i=0;i<1600;i++) {
    const hidden=units[0].hidden; T.updateTownLife(.05);
    if (!hidden && units[0].hidden) {
      entered=true; check(units[0].wait>=3 && units[0].wait<=7,'건물 체류 시간');
    }
    if (hidden && !units[0].hidden) exited=true;
    check(units.every(a=>T.walkable(a.x,a.y)),'보행 타일');
  }
  check(entered && exited,'건물 출입');
  const snapshot=()=>JSON.stringify(units.map(a=>[a.x,a.y,a.wait,a.hidden,a.goal]));
  let before=snapshot(); p.x=p.y=130; T.updateTownLife(4); check(before===snapshot(),'성 밖 생략');
  p.x=p.y=DATA.FIELD1.center; T.view((DATA.FIELD1.center+34),(DATA.FIELD1.center+34),200); T.updateTownLife(4); check(before===snapshot(),'화면 밖 생략');
  T.view(DATA.FIELD1.center,DATA.FIELD1.center,3000);
  const hp=p.hp, gold=p.gold; T.beginOutbreak('cave');
  for (let i=0;i<500;i++) T.updateTownLife(.05);
  check(units.every(a=>a.flee && a.hidden && life.doors.some(i=>a.node===life.stops[i])),'가까운 건물 대피');
  check(units.every(a=>!GAME.S.mons.includes(a) && !g.roster.includes(a) && !a.target) &&
    hp===p.hp && gold===p.gold && !GAME.S.mons.length,'전투 격리');
  GAME.endSiege('retreat',GAME.S.sieges[0]); T.updateTownLife(.05);
  check(units.every(a=>!a.flee && !a.hidden),'경보 해제');
  GAME.saveGame(); check(!('townLife' in GAME.readSave()),'연출 저장 제외');
}
for (const key of ['cave','den','mine','crypt']) {
  const p=fresh(); T.beginOutbreak(key);
  const sg=GAME.S.sieges[0], rows=[];
  for (let act=0;act<3;act++) {
    for (let i=0;i<1600 && !sg.outbreak.waves[act]?.charged;i++) {
      T.updateOutbreak(sg,.05); for (const m of sg.mons) m.hordeReady=true;
    }
    const part=sg.mons.filter(m=>m.hordeId===act), bosses=part.filter(m=>m.floodRole==='subBoss');
    const grunts=part.filter(m=>m.floodRole==='grunt');
    const ranged=grunts.filter(m=>m.kind===DATA.FRONT.floodArchers[sg.side]);
    rows.push(ranged.length+'/'+grunts.length);
    check(ranged.length/grunts.length>=.25 && ranged.length/grunts.length<=.35,key+' 원거리 '+rows);
    check(bosses.length===act+1 && part.filter(m=>m.floodRole==='captain').length===Number(act===2),'막별 보스');
    for (const m of part.filter(m=>bosses.includes(m)||m.elite)) {
      T.facilityHit(m,1e5); T.areaFacilityHit(m,1e5,{});
      check(m.hp===1 && !m.dead && !T.targetable(m),'시설·경비 하한');
      T.guildStrike({...p,escortRed:0},m,1e4,false); T.guildStrike(p,m,1e4,true);
      check(m.hp===1 && !m.dead,'동행·성벽 사수 하한');
    }
    if (act===0) {
      const m=ranged[0], gate=T.castle().gates[sg.side];
      // 실제 집결 거리에서 사격선까지 걸어온다.
      m.x=gate.x+gate.dx*12; m.y=gate.y+gate.dy*12;
      p.x=gate.x+gate.dx*1.6; p.y=gate.y+gate.dy*1.6; m.structureCd=0;
      const old=p.hp;
      for (let i=0;i<240 && p.hp===old;i++) { GAME.S.t+=.05; T.updateMon(m,.05); }
      const offset=(m.x-gate.x)*gate.dx+(m.y-gate.y)*gate.dy;
      check(offset>=4 && offset<=6 && T.fx.some(e=>e.type==='floodArrow'),key+' 4~6칸 정지, 실제 거리 '+offset);

      check(p.hp<old && old-p.hp<=p.maxhp*.12 && !m.structure,key+' 성벽 밖 사격');
    }
    if (act===0 && key==='cave') {
      const m=ranged[0], g=GAME.guildOf(), gate=T.castle().gates.east;
      const shooter={kind:'adventurer',id:900,lv:5,xp:0,traits:['steady'],grade:'normal',cls:'archer',race:'human',hp:200,max:200,x:gate.x,y:gate.y};
      g.roster.push(shooter); g.posts[1]=900;
      const battery=T.defsOf()[4]={t:'archer',lv:1,hp:100};
      p.x=p.y=DATA.FIELD1.center;
      for (let i=0;i<2;i++) { m.structureCd=0; T.updateMon(m,.05); }
      check(shooter.hp<200 && battery.hp<100,'사수와 포대 교대 사격');
      const boss=bosses[0]; p.x=boss.x; p.y=boss.y;
      T.guildStrike({...shooter,x:boss.x,y:boss.y},boss,1e4,false);
      check(!boss.dead && boss.hp===1 && !T.targetable(boss),'지상조는 보스 체력 1을 남긴다');
    }
    for (const m of part) T.hurtMon(m,1e5,{});
    if (act<2) check(!sg.outbreak.captain,'중간 보스 처치 후 대장전 유지');
    T.updateSiege(.05);
  }
  print(key+' 막별 원거리/일반 '+rows.join(' · '));
}
{
  fresh(); T.beginOutbreak('cave');
  const sg=GAME.S.sieges[0];
  for(let i=0;i<400 && !sg.mons.some(m=>m.floodRole==='subBoss');i++) T.updateOutbreak(sg,.05);
  const boss=sg.mons.find(m=>m.floodRole==='subBoss'), max=boss.max;
  T.facilityHit(boss,1e5);
  GAME.saveGame(); check(GAME.loadGame(),'범람 진행 중 불러오기');
  const restored=GAME.S.sieges[0].mons.find(m=>m.floodRole==='subBoss');
  check(restored.hp===1 && restored.max===max && restored.veteran && restored.d.wind===1.2,'중간 보스 복원');
  T.facilityHit(restored,100); check(!restored.dead,'복원 뒤 잠금');
  T.hurtMon(restored,10,{skel:true});
  check(restored.dead && !GAME.S.sieges[0].outbreak.captain,'소환수 마무리');
}
print('v1.13 마을 생활·대피·전투 격리·범람 편성·사격·보스 잠금 통과');
