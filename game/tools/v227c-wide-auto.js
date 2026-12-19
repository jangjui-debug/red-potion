globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// v2.27c 광역 소탕 자동 사냥: game/에서 jsc tools/v227c-wide-auto.js -- . [분] [레벨]
//   v2.28: 레벨은 맨 위에서 읽는다(함수 안의 arguments는 그 함수의 인자라서 예전 실험에서 레벨이 안 바뀌었다).
//   대초원·고원에서 aim 'wide' 4인 파티가 야영지 → 입구 → 동반 입장 → 토벌 게이지 100% → 보스 → 귀환·채비 → 다시 입장.
var keepFieldFeel=true;const root='.',dt=1/30,MIN=+(arguments[1]||8),LV=+(arguments[2]||40);load('./tools/party-engine.js');
function setup(land,seed){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  window.SIM_WORKER=true;
  G.newGame('knight','male',{seed,race:'human',twoPrologue:true,skipPrologue:true});
  const L=G.S.p;if(L.prologue)L.prologue.done=true;
  Object.assign(L.regions[land],{open:true,arrived:true,campFound:true});G.dev.moveRegion(land,false,true,D.WORLD_REGIONS[land].camp);
  for(let i=0;i<5;i++)G.update(dt);
  const team=[];
  for(const cls of ['knight','archer','crossbow','wizard']){
    const p=!team.length?L:G.addGuestBlob(null,'w'+land+cls,{cls,gender:'female'});
    p.lv=LV;p.gold=20000;p.inv.red=220;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
    G.applyGearBench('normal',p.lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
    if(team.length){p.x=L.x+team.length*.4;p.y=L.y;if(p.regions?.[land])Object.assign(p.regions[land],{open:true,arrived:true,campFound:true});}
    check(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',aim:team.length?'xp':'wide',follow:team[0]?.id,route:'sweep',homeRed:5}),'시작 '+cls);
    team.push(p);
  }
  return team;
}
function run(land,want){
  const team=setup(land,land==='steppe'?2271:2272),L=team[0],w=G.S.world;
  check(L.autoHunt.aim==='wide' && L.autoHunt.cave?.dungeon===want && L.autoHunt.cave.wide,'광역 채비 '+JSON.stringify(L.autoHunt.cave));
  const rec={rooms:new Set(),boss:0,maxActive:0,nan:0,clear:0,maxMembers:0,gauge:0};let prev=null,t0=preciseTime();
  for(let i=0;i<MIN*60*30;i++){
    G.update(dt);
    for(const p of team)p.gearEvents?.splice(0);
    const inst=w.instances?.get(L.caveId);
    if(!inst)continue;
    rec.rooms.add(inst.id);
    const c=inst.horde.cave;
    rec.maxActive=Math.max(rec.maxActive,inst.horde.active);rec.maxMembers=Math.max(rec.maxMembers,inst.memberIds.size);
    rec.gauge=Math.max(rec.gauge,c.killGoal?c.killGauge/c.killGoal:0);
    const key=inst.id+':'+HordeCave.depthOf(c);
    if(c.phase==='clear' && HordeCave.section(c).kind!=='boss')(rec.cleared||=new Set()).add(key);
    if(c.phase==='clear' && HordeCave.section(c).kind==='boss' && !(rec.bossSet||=new Map()).has(inst.id))rec.bossSet.set(inst.id,Math.round(w.t-(rec.start.get(inst.id)??w.t)));
    if(!(rec.start||=new Map()).has(inst.id))rec.start.set(inst.id,w.t);
    for(const m of inst.mons)if(!m.dead && (!Number.isFinite(m.hp)||!Number.isFinite(m.x)))rec.nan++;
  }
  const why=team.map(p=>p.autoHunt?.why||'').filter(Boolean);
  print(land,'rooms',rec.rooms.size,'clears',rec.cleared?.size||0,'boss(sec)',[...(rec.bossSet||new Map()).values()].join('/'),'simMin',(w.t/60).toFixed(1),'maxActive',rec.maxActive,'members',rec.maxMembers,'gauge',rec.gauge.toFixed(2),
    'kills',team.map(a=>a.kills).join(','),'ash',team.map(a=>a.gearAsh||0).join(','),'ore',team.map(a=>(a.res?.ore||0)+(a.vault?.slots||[]).filter(e=>e?.id==='ore').reduce((n,e)=>n+(e.n|0),0)).join(','),'why',why.join('|')||'-','ms/simSec',((preciseTime()-t0)*1000/(MIN*60)).toFixed(2));
  check(rec.nan===0,'NaN');
  check(rec.maxActive<=64,'활성 64 이하 '+rec.maxActive);
  check(rec.maxMembers>=4,'4인 동반 입장 '+rec.maxMembers);
  check((rec.bossSet?.size||0)>=1,'보스 처치 '+land);
  check(rec.rooms.size>=2,'다시 입장 '+land+' '+rec.rooms.size);
  check(!why.length,'멈춤 없음 '+why.join('|'));
  if(land==='plateau')check(team.every(a=>(a.dungeons?.quarry?.wins|0)>=1),'채석장 처치 기록 '+team.map(a=>a.dungeons?.quarry?.wins|0).join(','));   // v2.28
  if(land==='steppe')check(team.every(a=>!a.dungeons?.quarry?.wins),'야영굴은 채석장 기록 안 올림');
  if(land==='plateau')check((L.res?.ore||0)+(L.vault?.slots||[]).filter(e=>e?.id==='ore').reduce((n,e)=>n+(e.n|0),0)>0,'잿빛 광석 정산');
}
run('steppe','steppe_camp');
run('plateau','plateau_quarry');
print('v227c-wide-auto 통과');
