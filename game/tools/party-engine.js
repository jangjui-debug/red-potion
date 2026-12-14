// Shared real-engine fixtures for escort regression and 60-second damage tests.
const originalLoad=load, hotkeys=[];
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  globalThis.addEventListener=(type,listener)=>{ if(type==='keydown') hotkeys.push(listener); };
  const marker='  window.GAME = {';
  (0,eval)(readFile(path).replace(marker,`  window.partyTest={spawnMon,hurtMon,basicAttack,fx,projs,openDungeonFloor,updateEscort,
    hurtPlayer,hurtAlly,guildStrike,updateGuild,updateGuildDispatch,updateDungeon,updateMon,gateAllies,updateAlly,drawGateAllies,walkable,alignEscort,castle,refreshStats,guildDrink,guildInjure,cartPose,closeHall,mazeMembers,updateRecall,updateWorldPaths,
    guildAttack,guildAction,beastState,beastBasic,addGuildRecruit,meetBeastfolk,mazeTargetPresent,moveRegion,buildGrid,formationRoom,tickKnifeBombs,
    camera(x,y) { [camX,camY]=toScreenRaw(x,y); VW=1024; VH=768; }};
`+marker));
};
load(root+'/tools/headless-engine.js');
globalThis.load=originalLoad;
const G=GAME, F=partyTest, D=DATA;
function check(ok,msg) { if (!ok) throw Error(msg); }
const close=(a,b)=>Math.abs(a-b)<1e-6;
function fresh(tier=3,cls='knight',lv=9) {
  Math.random=rng(59); localStorage.data.clear(); G.newGame(cls); G.unlockStage(2,true);
  const p=G.S.p, g=G.guildOf(), st=p.c;
  p.well.autoBuy=false; // 기존 재고만 쓰는 보급 장부
  Object.assign(p,{lv,gold:10000,chain:false,autoPot:false});
  p.atk=st.base.atk+st.grow.atk*(lv-1)+G.gearAtk();
  p.hp=p.maxhp=st.base.hp+st.grow.hp*(lv-1);
  p.def=st.base.def+st.grow.def*(lv-1)+G.gearDef();
  const speed=G.speedTier(cls,lv); p.aspd=speed.aspd; p.speedTier=speed.tier;
  while (g.level<tier) G.guildUpgrade();
  G.S.mons.length=0;
  for (const key in D.NESTS) G.nestSt(key).peace=3600;
  G.depotOf().red=64; G.depotOf().orange=8;
  return p;
}
function hire(cls,lv=G.S.p.lv,grade='hero',party=0) {
  const g=G.guildOf(),id=g.nextId++;
  g.recruits.push({id,cls,lv,grade,name:cls+id,traits:['bold','steady'],wait:600});
  check(G.guildHire(id)&&G.guildAssign(party,id),'고용·편성');
  return g.roster.at(-1);
}
function outside(p) {
  const gate=F.castle().gates.east;
  p.x=gate.x+4; p.y=gate.y;
}

// Measure HP writes on the engine's immortal dummies, including every splash and delayed strike.
function measure(cls,count,dense,flag,team,lv=9,grade='hero',behavior=null,arrangeFrame=null) {
  const p=fresh(3,cls,lv), members=team.slice(0,count).map(c=>hire(c,lv,grade));
  if (count) check(G.guildOrder(0,'escort'),'화력 시험 편성');
  outside(p); if (count) F.alignEscort(G.escortParty());
  if (behavior) for (const a of members) G.setPartyBehavior(a,behavior,55);
  const targets=[]; let total=0;
  for(let i=0;i<(dense?6:1);i++){
    const outer=behavior && i>0;
    const m=F.spawnMon(outer && i===1?'rockGob':'slime',p.x+(outer?2:.65)+.07*i,p.y+.04*i);
    m.dummy=true; m.max=100000;
    let hp=m.max;
    Object.defineProperty(m,'hp',{get:()=>hp,set(v){if(v<hp) total+=hp-v; hp=v;}});
    targets.push(m);
  }
  let special=false;
  for(let frame=0;frame<1200;frame++){
    if (arrangeFrame) arrangeFrame(members,frame);
    p.target=targets[0]; p.arrows=100;
    for (const m of targets) m.target=p;
    if(flag) G.S.hero.flag={x:p.x,y:p.y,until:1e5,region:1};
    G.update(.05);
    special ||= members.some(a=>a.escortSkills?.button1>0 || a.escortSkills?.button2>0);
  }
  check(!count||grade==='normal'||special,'동행 버튼 실사용');
  return total;
}
