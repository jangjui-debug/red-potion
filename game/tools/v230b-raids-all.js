globalThis.RP_OLD_DUNGEONS=true;   // v2.54a 레이드 판 새로 만들기 전 판(옛 레이드 층)을 그대로 검사한다 — 새 판은 v253a·v254a
// v2.30b D4b 레이드 3종: game/에서 jsc tools/v230b-raids-all.js -- . [레이드키] [분] [레벨]
//   설정·입구·기믹 표를 본 뒤, 고른 레이드(기본 화산 칼데라)를 3파티 10명이 한 방으로 깨는지. 보스 기믹이 실제로 나오는지.
var keepFieldFeel=true;const root='.',dt=1/30,K=arguments[1]||'volcano_caldera',MIN=+(arguments[2]||10),LV=+(arguments[3]||({waste_smelter:28,volcano_caldera:36,jungle_altar:44}[arguments[1]||'volcano_caldera']));load('./tools/party-engine.js');
const CR=CaveRooms.config,RAIDS=Object.keys(CR).filter(k=>CR[k].kind==='raid' && !CR[k].field),   // v2.35b 필드 레이드는 v235b에서
  LAND=CR[K].land,MAT=CR[K].material;
check(RAIDS.sort().join()==='jungle_altar,volcano_caldera,waste_smelter','레이드 3종 '+RAIDS);
for(const k of RAIDS){
  const c=CR[k];
  check(c.maxDepth===2 && HordeCave.templateOf({dungeon:k},2)===3 && DATA.RAID_BOSS_PHASES[k]?.length===3 && CaveRooms.bossOf({dungeon:k}).phases===DATA.RAID_BOSS_PHASES[k],'2층·기믹 '+k);
  for(const x of [c.melee,c.shooter,c.elite,...Object.values(c.kinds||{})])check(!!HordeTrial.monsterDef(x)||!!DATA.DUNGEON_ADD_BASE?.[x],'몹 정의 '+k+' '+x);
  check(DATA.DUNGEON_SPECIAL.pools[k]?.length>=5 && DATA.DUNGEON_DROP_GRADE_TABLE[c.raidTable||'raidBoss'] && DATA.DUNGEON_SPECIAL.chance[c.raidTable||'raidBoss']>0,'특화·등급표 '+k);
  const site=k==='waste_smelter'?D.WORLD_REGIONS.waste.smelter:D.WORLD_REGIONS[c.land].raidSite;
  check(site?.approach && (k==='waste_smelter'||site.dungeon===k),'입구 '+k);
  for(const ph of DATA.RAID_BOSS_PHASES[k])for(const pt of ph.patterns)for(const part of pt.parts)check(['impact','shield','sweep','lines','flurry','ring'].includes(part.type),'부품 '+part.type);
}
check(DATA.DUNGEON_DROP_GRADE_TABLE.raidBossTop[2]===1 && CR.jungle_altar.tier===4 && CR.volcano_caldera.tier===4,'제단 빛 확정 · 4티어');
// 2) 3파티 10명 레이드
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2301);
window.SIM_WORKER=true;
G.newGame('knight','male',{seed:2301,race:'human',twoPrologue:true,skipPrologue:true});
const L0=G.S.p;if(L0.prologue)L0.prologue.done=true;
Object.assign(L0.regions[LAND],{open:true,arrived:true,campFound:true});G.dev.moveRegion(LAND,false,true,D.WORLD_REGIONS[LAND].camp);
for(let i=0;i<5;i++)G.update(dt);
const w=G.S.world,all=[],parties=[['knight','archer','crossbow','wizard'],['knight','wizard','archer','crossbow'],['crossbow','wizard']];
let lead=null;const RID='r1';
for(const [pi,classes] of parties.entries()){
  let head=null;
  for(const cls of classes){
    const p=!all.length?L0:G.addGuestBlob(null,'r'+pi+cls,{cls,gender:'female'});
    p.lv=LV;p.gold=40000;p.inv.red=400;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
    G.applyGearBench('normal',p.lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
    if(all.length){p.x=L0.x+all.length*.3;p.y=L0.y+pi;if(p.regions?.[LAND])Object.assign(p.regions[LAND],{open:true,arrived:true,campFound:true});}
    const a=head?{aim:'xp',follow:head.id}:{aim:'raid',dungeon:K,raid:{id:RID,size:10,lead:lead?.id||null}};
    check(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5,...a}),'시작 '+pi+cls);
    if(!head){head=p;if(!lead)lead=p;}
    all.push(p);
  }
}
check(lead.autoHunt.aim==='raid' && lead.autoHunt.cave?.dungeon===K && lead.autoHunt.cave.entry && w.helpCalls.get(lead.id)?.raid,'대장 채비 '+JSON.stringify(lead.autoHunt.cave));
const helpers=all.filter(a=>a!==lead && a.autoHunt.aim==='raid');
check(helpers.length===2 && helpers.every(a=>a.autoHunt.helping?.id===lead.id && !a.autoHunt.cave),'지원 파티장 연결');
const rec={max:0,rooms:new Set(),nan:0,maxActive:0,bossMax:0,parts:new Set(),dodge:0};let doneAt=0;
for(let i=0;i<MIN*60*30 && !doneAt;i++){
  G.update(dt);
  for(const p of all)p.gearEvents?.splice(0);
  const inst=w.instances.get(lead.caveId);
  if(lead.autoHunt.raidDone)doneAt=w.t;
  if(!inst)continue;
  rec.rooms.add(inst.id);rec.max=Math.max(rec.max,inst.memberIds.size);rec.maxActive=Math.max(rec.maxActive,inst.horde.active);
  const c=inst.horde.cave,b=c.bossId!=null&&inst.horde.byId?.get(c.bossId);if(b)rec.bossMax=Math.max(rec.bossMax,b.max);
  const fa=c.fight?.action;if(fa?.part?.type)rec.parts.add(fa.pattern?.id||fa.type+':'+(fa.part.warn));if(c.fight?.pattern)rec.parts.add(c.fight.pattern.id);if(c.fight)rec.fight=Math.max(rec.fight||0,c.fight.age);rec.dead=Math.max(rec.dead||0,inst.memberIds.size-[...inst.memberIds].filter(id=>{const a=G.S.players.get(id);return a&&a.hp>0;}).length);
  for(const m of inst.mons)if(!m.dead && (!Number.isFinite(m.hp)||!Number.isFinite(m.x)))rec.nan++;
}
const star=all.flatMap(a=>[...Object.values(a.gear||{}),...(a.gearBag||[])]).filter(it=>it?.raid===1).length;
print('raid',lead.autoHunt.raidDone,'at',(doneAt/60).toFixed(1)+'min','rooms',rec.rooms.size,'maxMembers',rec.max,'here',lead.autoHunt.raid?.here,'bossMax',rec.bossMax,'fight',(rec.fight||0).toFixed(0)+'s','down',rec.dead,'maxActive',rec.maxActive,'kills',all.map(a=>a.kills).join(','),'mat',all.map(a=>a.res?.[MAT]|0).join(','),'patterns',[...rec.parts].join('/'),'★',star,'seal',all.map(a=>a.res?.dungeonSeal|0).join(''),'why',all.map(a=>a.autoHunt?.why||'').filter(Boolean).join('|')||'-');
check(rec.nan===0,'NaN');
check(rec.rooms.size===1,'방 하나 '+rec.rooms.size);
check(rec.max===10,'10명 한 방 '+rec.max);
check(rec.maxActive<=64,'활성 64 이하');
check(lead.autoHunt.raidDone==='clear','레이드 성공 '+lead.autoHunt.raidDone);
check(!lead.autoHunt.cave,'대장은 다시 안 들어감');
check(all.every(a=>(a.res?.dungeonSeal|0)===0),'인장 안 씀');
check(all.some(a=>(a.res?.[MAT]|0)>0),'재료 정산 '+MAT);
check(rec.parts.size>=2,'보스 기믹 2가지 이상 '+[...rec.parts]);
print('v230b-raids-all '+K+' 통과');
