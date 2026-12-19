globalThis.RP_OLD_DUNGEONS=true;   // v2.54a 레이드 판 새로 만들기 전 판(옛 레이드 층)을 그대로 검사한다 — 새 판은 v253a·v254a
// v2.30a D4a 레이드 뼈대: game/에서 jsc tools/v230a-raid-core.js -- . [분] [레벨]
//   무쇠 황무지에서 3파티(4+4+2=10명)가 용광로 입구에 모여 한 방으로 들어가 2층 보스를 잡고, 대장이 '끝'을 알린다.
var keepFieldFeel=true;const root='.',dt=1/30,MIN=+(arguments[1]||8),LV=+(arguments[2]||28);load('./tools/party-engine.js');
const CR=CaveRooms.config,K='waste_smelter';
// 1) 설정·장비 ★
{
  const c=CR[K];
  check(c && c.kind==='raid' && c.land==='waste' && c.maxDepth===2 && c.tier===3,'용광로 설정');
  for(const k of [c.melee,c.shooter,c.elite,...Object.values(c.kinds||{})])check(!!HordeTrial.monsterDef(k)||k==='bomber'||!!DATA.DUNGEON_ADD_BASE?.[k],'몹 정의 '+k);
  check(HordeCave.templateOf({dungeon:K},1)===1 && HordeCave.templateOf({dungeon:K},2)===3 && !HordeCave.isDeep({dungeon:K}),'2층 틀(전초 → 보스)');
  check(!Object.values(DATA.WIDE_DUNGEON_BY_LAND).includes(K) && !Object.values(DATA.DEEP_DUNGEON_BY_LAND).includes(K) && !Object.values(DATA.DELVE_DUNGEON_BY_LAND).includes(K),'정규 던전 표엔 안 들어감');
  localStorage.data.clear();Math.random=rng(7);
  G.newGame('knight','male',{seed:7,race:'human',twoPrologue:true,skipPrologue:true});
  const p=G.S.p,w=G.S.world,KG=KnightGear;let a=0,b=0;
  for(let i=0;i<60;i++){w.rng=rng(900+i);const x=KG.generate(p,w,'forged','greatsword',3);w.rng=rng(900+i);const y=KG.generate(p,w,'forged','greatsword',3,true);a+=KG.score(x);b+=KG.score(y);
    check(y.raid===1 && KG.name(y).includes('★') && KG.sale(y)>KG.sale(x) && KG.ash(y)>KG.ash(x),'★ 이름·판매·잿가루');}
  check(b>a,'★ 점수가 같은 티어보다 높음 '+(a/60).toFixed(1)+' < '+(b/60).toFixed(1));
  const it=KG.generate(p,w,'forged','greatsword',3,true),bag=[{...it,raid:2},{...it}];KG.restore(p,{gear:p.gear,gearBag:bag});
  check(!('raid' in p.gearBag[0]) && p.gearBag[1].raid===1,'복원 ★');
}
// 2) 3파티 10명 레이드
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2301);
window.SIM_WORKER=true;
G.newGame('knight','male',{seed:2301,race:'human',twoPrologue:true,skipPrologue:true});
const L0=G.S.p;if(L0.prologue)L0.prologue.done=true;
Object.assign(L0.regions.waste,{open:true,arrived:true,campFound:true});G.dev.moveRegion('waste',false,true,D.WORLD_REGIONS.waste.camp);
for(let i=0;i<5;i++)G.update(dt);
const w=G.S.world,all=[],parties=[['knight','archer','crossbow','wizard'],['knight','wizard','archer','crossbow'],['crossbow','wizard']];
let lead=null;const RID='r1';
for(const [pi,classes] of parties.entries()){
  let head=null;
  for(const cls of classes){
    const p=!all.length?L0:G.addGuestBlob(null,'r'+pi+cls,{cls,gender:'female'});
    p.lv=LV;p.gold=40000;p.inv.red=400;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
    G.applyGearBench('normal',p.lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
    if(all.length){p.x=L0.x+all.length*.3;p.y=L0.y+pi;if(p.regions?.waste)Object.assign(p.regions.waste,{open:true,arrived:true,campFound:true});}
    const a=head?{aim:'xp',follow:head.id}:{aim:'raid',dungeon:K,raid:{id:RID,size:10,lead:lead?.id||null}};
    check(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5,...a}),'시작 '+pi+cls);
    if(!head){head=p;if(!lead)lead=p;}
    all.push(p);
  }
}
check(lead.autoHunt.aim==='raid' && lead.autoHunt.cave?.dungeon===K && lead.autoHunt.cave.entry && w.helpCalls.get(lead.id)?.raid,'대장 채비 '+JSON.stringify(lead.autoHunt.cave));
const helpers=all.filter(a=>a!==lead && a.autoHunt.aim==='raid');
check(helpers.length===2 && helpers.every(a=>a.autoHunt.helping?.id===lead.id && !a.autoHunt.cave),'지원 파티장 연결');
const rec={max:0,rooms:new Set(),nan:0,maxActive:0,bossMax:0};let doneAt=0;
for(let i=0;i<MIN*60*30 && !doneAt;i++){
  G.update(dt);
  for(const p of all)p.gearEvents?.splice(0);
  const inst=w.instances.get(lead.caveId);
  if(lead.autoHunt.raidDone)doneAt=w.t;
  if(!inst)continue;
  rec.rooms.add(inst.id);rec.max=Math.max(rec.max,inst.memberIds.size);rec.maxActive=Math.max(rec.maxActive,inst.horde.active);
  const c=inst.horde.cave,b=c.bossId!=null&&inst.horde.byId?.get(c.bossId);if(b)rec.bossMax=Math.max(rec.bossMax,b.max);
  for(const m of inst.mons)if(!m.dead && (!Number.isFinite(m.hp)||!Number.isFinite(m.x)))rec.nan++;
}
const star=all.flatMap(a=>[...Object.values(a.gear||{}),...(a.gearBag||[])]).filter(it=>it?.raid===1).length;
print('raid',lead.autoHunt.raidDone,'at',(doneAt/60).toFixed(1)+'min','rooms',rec.rooms.size,'maxMembers',rec.max,'here',lead.autoHunt.raid?.here,'bossMax',rec.bossMax,'maxActive',rec.maxActive,'kills',all.map(a=>a.kills).join(','),'iron',all.map(a=>a.res?.blackIron|0).join(','),'★',star,'seal',all.map(a=>a.res?.dungeonSeal|0).join(''),'why',all.map(a=>a.autoHunt?.why||'').filter(Boolean).join('|')||'-');
check(rec.nan===0,'NaN');
check(rec.rooms.size===1,'방 하나 '+rec.rooms.size);
check(rec.max===10,'10명 한 방 '+rec.max);
check(rec.maxActive<=64,'활성 64 이하');
check(lead.autoHunt.raidDone==='clear','레이드 성공 '+lead.autoHunt.raidDone);
check(!lead.autoHunt.cave,'대장은 다시 안 들어감');
check(all.every(a=>(a.res?.dungeonSeal|0)===0),'인장 안 씀');
check(all.some(a=>(a.res?.blackIron|0)>0),'흑철 정산');
print('v230a-raid-core 통과');
