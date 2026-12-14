// Test-only access to the same movement, combat and save code used by the browser.
const load62=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return load62(path);
  const marker='  window.GAME = {';
  let source=typeof instrumentWalk==='function' ? instrumentWalk(readFile(path)) : readFile(path);
  // v0.93 동행 걷기 기록은 당시 표적 규칙으로만 비교한다.
  if (globalThis.historicalEscortTargets) source=source.replace('function frontScreen(m) {','function frontScreen(m) { return null;');
  if (globalThis.raceSample) source=raceSample.instrument(source);
  if (globalThis.walkSkillStats) {
    // Count HP actually lost. Attribute the bottle wave and counter to the hero's passives.
    const selfCost='p.hp -= cost;';
    if (source.split(selfCost).length!==2) throw Error('자해 측정 위치 확인');
    source=source.replace(selfCost,'if (globalThis.skillSample) skillSample.self+=cost; '+selfCost);
    source=source.replace('seq.healed+=recovered;', "seq.healed+=recovered; if (globalThis.skillSample) skillSample[seq.empowered?'boilHeal':'spinHeal']+=recovered;");
    // v1.14 회복 측정은 남은 체력에 실제 들어간 즉시분과 각 잔열 틱을 센다.
    source=source.replace('p.hp += v - residual;', 'p.hp += v - residual; if (globalThis.skillSample) skillSample.potionHeal+=v-residual;')
      .replace('p.hp = Math.min(p.maxhp, p.hp + tick.hp);', 'if (globalThis.skillSample) skillSample.potionHeal+=Math.min(p.maxhp-p.hp,tick.hp); p.hp = Math.min(p.maxhp, p.hp + tick.hp);')
      .replace('p.hp += b;', 'p.hp += b; if (globalThis.skillSample) skillSample.potionHeal+=b;');
    if (globalThis.WALK_CLS==='archer') {
      const fired='stance.left--;';
      if (source.split(fired).length!==2) throw Error('반격 발사 측정 위치 확인');
      source=source.replace(fired,fired+' if (globalThis.skillSample) skillSample.counters++;');
    }
    const hpWrite='m.hp -= amount;';
    if (source.split(hpWrite).length!==3) throw Error('평타 비중 측정 위치 확인');
    source=source.replaceAll(hpWrite, `if (globalThis.skillSample) {
      const key=src?.skel && S.p.cls==='mage' ? 'basic' : src?.ref===S.p ? (src.swing?.basic || src.heroPassive || src.passiveArrow || src.wave ? 'basic' : 'button') : 'other';
      skillSample[key]+=Math.min(m.hp,amount);
    } m.hp -= amount;`);
  }
  if (globalThis.walkRecordDeath) {
    const mark='p.hp = 0; p.dead = true; p.deadAt = S.t;';
    if (source.split(mark).length!==2) throw Error('사망 시점 확인');
    source=source.replace(mark,'walkRecordDeath(p,from); '+mark);
  }
  if (globalThis.walkDirectLimit!=null) {
    source=source.replace('function cartDrinkStock() {','function cartDrinkStock() { if (globalThis.walkDirectUsed>=walkDirectLimit) return 0;')
      .replace('if (fromCart) p.haul.cart.red--;','if (fromCart) { p.haul.cart.red--; globalThis.walkDirectUsed++; }');
  }
  if (globalThis.walkCartDrinkOff) {
    const gate='function cartDrinkStock() {';
    if (source.split(gate).length!==2) throw Error('수레 음용 시험 위치 오류');
    source=source.replace(gate,gate+' return 0;');
  }
  if (globalThis.walkPassiveOff) {
    const gate='function rangedPassive(p, cls) {';
    if (source.split(gate).length!==2) throw Error('패시브 시험 위치 오류');
    source=source.replace(gate,gate+' return false;');
  }
  (0,eval)(source.replace(marker,`  window.fightTest={lanceImpact,newSwing,guildAttack,showsSlimeSplit,mazeSlot,dungeonSpawn,projs,updateDungeon,updateMon,updateEscort,findPath,walkable,
    exploreMaze,terrainImpact,orderTerrain,updateDevices,mazeSight,patrolStep,sightBetween,hurtMon,basicAttack,classShot,killMon,openDungeonFloor,discovered,stepToward,
    drawDungeonMap,drawMazeProps,updateEncounters,dungeonFloorState,refreshDungeonDoors,
    camera(){[camX,camY]=toScreenRaw(S.p.x,S.p.y); VW=1024; VH=768;}};
`+marker));
};
load(root+'/tools/headless-engine.js');
globalThis.load=load62;
function startTrial(key,floor,seed,companions,generation=62,stock=null) {
  localStorage.data.clear(); Math.random=rng(seed); GAME.holdPotion(null);
  const cls=globalThis.WALK_CLS||'knight'; GAME.newGame(cls,globalThis.WALK_GENDER,key==='sunken'?{seed}:undefined); GAME.unlockStage(2,true); GAME.S.p.well.autoBuy=false; // 고정 재고 원정 표본
  const p=GAME.S.p,lv=globalThis.WALK_LV||11;
  p.lv=lv; p.chain=p.autoPot=false;
  for (const k of ['hp','mp','atk','def']) p[k]=p.c.base[k]+(lv-1)*p.c.grow[k];
  p.hp=Math.round(p.hp*(globalThis.WALK_HP||1)); p.def+=globalThis.WALK_DEF||0; // 시험용 배율
  p.atk+=GAME.gearAtk(); p.def+=GAME.gearDef(); p.maxhp=p.hp; p.maxmp=p.mp;
  const speed=GAME.speedTier(cls,lv); p.speedTier=speed.tier; p.aspd=speed.aspd;
  if (globalThis.walkGear) GAME.applyGearBench(walkGear,lv);
  if (stock) {
    GAME.depotOf().red=stock.depot;
    if (stock.tier) {
      p.gold=5000;
      while (GAME.guildOf().level<stock.tier) GAME.guildUpgrade();
    }
  }
  if (companions) {
    const g=GAME.guildOf(); p.gold=5000;
    while (g.level<companions) GAME.guildUpgrade();
    GAME.depotOf().red=stock?.depot ?? 24;
    for (const cls of (stock?.team || ['archer','knight','thrower']).slice(0,companions)) {
      const id=g.nextId++;
      g.recruits.push({id,name:cls,cls,lv,grade:'normal',traits:['steady'],wait:600});
      if (!GAME.guildHire(id) || !GAME.guildAssign(0,id)) throw Error('동행 계약 실패');
    }
    // A returning escort can still have full pockets. Keep the depot within its 600 points.
    if (stock?.retainedPockets) for (const a of g.roster) a.escortRed=GAME.escortPocket(a);
    if (!GAME.guildOrder(0,'escort')) throw Error('동행 출발 실패');
  }
  for (const k in DATA.NESTS) GAME.nestSt(k).peace=3600;
  for (const k in DATA.LOOT) p.inv[k]=0;
  p.gold=0; p.inv.red=stock?.red ?? 1; p.inv.orange=stock ? (stock.orange ?? 0) : 1;
  p.dungeons ||= {};
  p.dungeons[key]={generation,run:seed,rest:floor,floors:{}};
  if (key==='sunken') {
    Object.assign(p.regions.swamp,{open:true,arrived:true,campFound:true});
    if (!GAME.takeCoach('swamp')) throw Error('안개 늪 원정 출발 실패');
  }
  if (key==='frostroot') {
    Object.assign(p.regions.taiga,{open:true,arrived:true,campFound:true});
    if (!GAME.takeCoach('taiga')) throw Error('설림 원정 출발 실패');
  } else if (key==='smelter') {
    Object.assign(p.regions.waste,{open:true,arrived:true,campFound:true});
    if (!GAME.takeCoach('waste')) throw Error('용광로 원정 출발 실패');
  } else if (key==='quarry') {
    p.bossWin1=true;
    Object.assign(p.regions.plateau,{open:true,arrived:true,campFound:true});
    if (!GAME.takeCoach('plateau')) throw Error('채석장 원정 출발 실패');
  }
  if (!GAME.enterCave(key)) throw Error('던전 입장 실패');
  return p;
}
