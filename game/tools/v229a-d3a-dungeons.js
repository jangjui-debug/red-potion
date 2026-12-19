globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// v2.29a D3a 바깥 땅 던전 6곳: game/에서 jsc tools/v229a-d3a-dungeons.js -- . [분] [레벨] [땅만]
//   땅마다 4인 파티(기사 리더)가 야영지 → 입구 앞 → 동반 입장 → 마지막 층 보스 → 귀환·채비 → 다시 입장.
//   심층은 문지기 승강기가 그 던전 키에만 기록되는지, 협곡 돌파 4층은 문지기·승강기 없이 4층 보스인지,
//   늪·설림은 옛 입구 기록(sunken·frostroot wins)이 오르는지 본다.
var keepFieldFeel=true;const root='.',dt=1/30,MIN=+(arguments[1]||12),LV=+(arguments[2]||40),ONLY=arguments[3]||'';load('./tools/party-engine.js');
const CASES=[
  {land:'desert',key:'desert_pyramid',aim:'deep',mat:'stormGlass'},
  {land:'canyon',key:'canyon_gorge',aim:'gold',dungeon:'canyon_gorge',mat:'faultTopaz'},
  {land:'taiga',key:'taiga_frostroot',aim:'wide',mat:'frostResin',site:'frostroot'},
  {land:'swamp',key:'swamp_sunken',aim:'deep',mat:'mireAmber',site:'sunken'},
  {land:'ice',key:'ice_citadel',aim:'deep',mat:'iceCrystal'},
  {land:'jungle',key:'jungle_temple',aim:'wide',mat:'venomSap'},
];
const CR=CaveRooms.config;
// 1) 설정 단언: 몹 정의가 다 있고, 층 틀이 맞다
for(const t of CASES){
  const c=CR[t.key];
  check(c && c.land===t.land && c.tier>=2,'설정 '+t.key);
  for(const k of [c.melee,c.shooter,c.elite,...Object.values(c.kinds||{})])check(!!HordeTrial.monsterDef(k)||k==='bomber'||!!DATA.DUNGEON_ADD_BASE?.[k],'몹 정의 '+t.key+' '+k);
  check(/^#(73edce|c77dff|ffd166|9be37a|8be9fd)$/i.test(DATA.WORLD_REGIONS[t.land].dungeonSite?.color||'#73edce'),'입구 색 '+t.land);
}
const tpl=k=>Array.from({length:HordeCave.maxDepth({dungeon:k})},(_,i)=>HordeCave.templateOf({dungeon:k},i+1)).join('');
check(tpl('canyon_gorge')==='1223','협곡 돌파 틀 '+tpl('canyon_gorge'));
check(!HordeCave.isDeep({dungeon:'canyon_gorge'}) && HordeCave.isDeep({dungeon:'desert_pyramid'}) && HordeCave.isDeep({dungeon:'swamp_sunken'}),'심층/돌파 구분');
check(tpl('swamp_sunken')[2]==='3' && tpl('swamp_sunken')[5]==='3' && tpl('swamp_sunken')[8]==='3','늪 9층 문지기 3·6·9 '+tpl('swamp_sunken'));
check(tpl('cave')==='123' && tpl('steppe_camp')==='3' && tpl('plateau_quarry')==='13','옛 던전 틀 그대로');
check(DATA.DEEP_DUNGEON_BY_LAND.basin==='crypt' && DATA.WIDE_DUNGEON_BY_LAND.steppe==='steppe_camp','땅별 표');

// 2) 장비 티어: 같은 씨앗·같은 등급이면 티어가 높을수록 점수·판매가·잿가루가 크고, 1티어는 tier 필드가 없다
{
  localStorage.data.clear();Math.random=rng(77);
  G.newGame('knight','male',{seed:77,race:'human',twoPrologue:true,skipPrologue:true});
  const p=G.S.p,w=G.S.world,KG=KnightGear,avg=[],sale=[],ash=[];
  for(const tier of [1,2,3,4]){
    let sc=0,sa=0,as=0;
    for(let i=0;i<50;i++){w.rng=rng(500+i);const it=KG.generate(p,w,'forged','greatsword',tier);sc+=KG.score(it);sa+=KG.sale(it);as+=KG.ash(it);
      if(tier===1)check(!('tier' in it),'1티어는 tier 필드 없음');else check(it.tier===tier && KG.name(it).includes(DATA.GEAR_TIER_TABLE[tier].prefix.trim()),'티어 이름 '+KG.name(it));}
    avg.push(sc/50);sale.push(sa/50);ash.push(as/50);
  }
  print('tier score',avg.map(x=>x.toFixed(1)).join(' < '),'sale',sale.map(x=>x.toFixed(0)).join('/'),'ash',ash.map(x=>x.toFixed(1)).join('/'));
  for(let i=1;i<4;i++){check(avg[i]>avg[i-1],'티어 점수 오름 '+i);check(sale[i]>sale[i-1],'판매가 오름 '+i);check(ash[i]>ash[i-1],'잿가루 오름 '+i);}
  // 같은 씨앗이면 1티어 생성은 티어 인자를 안 줘도 같다(난수 순서 그대로)
  w.rng=rng(9);const a=KG.generate(p,w,'radiant','greatsword');w.rng=rng(9);const b=KG.generate(p,w,'radiant','greatsword',1);
  check(JSON.stringify({...a,id:0})===JSON.stringify({...b,id:0}),'1티어 생성 불변');
  // 저장 복원: 이상한 티어는 지운다
  const bag=[{...a,tier:9},{...a,tier:3}];KG.restore(p,{gear:p.gear,gearBag:bag});
  check(!('tier' in p.gearBag[0]) && p.gearBag[1].tier===3,'복원 티어');
}
function setup(t,seed){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  window.SIM_WORKER=true;
  G.newGame('knight','male',{seed,race:'human',twoPrologue:true,skipPrologue:true});
  const L=G.S.p;if(L.prologue)L.prologue.done=true;
  Object.assign(L.regions[t.land],{open:true,arrived:true,campFound:true});G.dev.moveRegion(t.land,false,true,D.WORLD_REGIONS[t.land].camp);
  for(let i=0;i<5;i++)G.update(dt);
  const team=[];
  for(const cls of ['knight','archer','crossbow','wizard']){
    const p=!team.length?L:G.addGuestBlob(null,'d'+t.land+cls,{cls,gender:'female'});
    p.lv=LV;p.gold=40000;p.inv.red=400;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
    G.applyGearBench('normal',p.lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
    if(team.length){p.x=L.x+team.length*.4;p.y=L.y;if(p.regions?.[t.land])Object.assign(p.regions[t.land],{open:true,arrived:true,campFound:true});}
    const lead=!team.length;
    check(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',aim:lead?t.aim:'xp',dungeon:lead?t.dungeon||null:null,follow:team[0]?.id,route:'sweep',homeRed:5}),'시작 '+cls);
    team.push(p);
  }
  return team;
}
const mats=(a,k)=>(a.res?.[k]||0)+(a.vault?.slots||[]).filter(e=>e?.id===k).reduce((n,e)=>n+(e.n|0),0);
function run(t,seed){
  const team=setup(t,seed),L=team[0],w=G.S.world;
  check(L.autoHunt.aim===t.aim && L.autoHunt.cave?.dungeon===t.key && L.autoHunt.cave.entry,'채비 '+t.key+' '+JSON.stringify(L.autoHunt.cave)+' aim '+L.autoHunt.aim);
  const rec={rooms:new Set(),boss:0,maxActive:0,nan:0,maxMembers:0,maxDepth:0,gates:0};
  let lastDepth=0,t0=preciseTime();
  for(let i=0;i<MIN*60*30;i++){
    G.update(dt);
    for(const p of team)p.gearEvents?.splice(0);
    const inst=w.instances?.get(L.caveId);
    if(!inst)continue;
    rec.rooms.add(inst.id);
    const c=inst.horde.cave,d=HordeCave.depthOf(c);
    rec.maxActive=Math.max(rec.maxActive,inst.horde.active);rec.maxMembers=Math.max(rec.maxMembers,inst.memberIds.size);rec.maxDepth=Math.max(rec.maxDepth,d);
    if(c.phase==='clear' && HordeCave.section(c).kind==='boss' && d>=HordeCave.maxDepth(c) && !(rec.bossSet||=new Set()).has(inst.id)){rec.bossSet.add(inst.id);rec.boss++;}
    for(const m of inst.mons)if(!m.dead && (!Number.isFinite(m.hp)||!Number.isFinite(m.x)))rec.nan++;
  }
  const why=team.map(p=>p.autoHunt?.why||'').filter(Boolean);
  const reach=L.deepReach||{};
  const gear=team.flatMap(a=>[...Object.values(a.gear||{}),...(a.gearBag||[]),...(a.vault?.slots||[]).map(e=>e?.item||e)]).filter(it=>it?.grade);
  rec.tiered=gear.filter(it=>it.tier===CR[t.key].tier).length;rec.wrongTier=gear.filter(it=>it.tier && it.tier!==CR[t.key].tier).length;
  print(t.land,t.key,'rooms',rec.rooms.size,'boss',rec.boss,'depth',rec.maxDepth+'/'+CR[t.key].maxDepth,'simMin',(w.t/60).toFixed(1),'maxActive',rec.maxActive,'members',rec.maxMembers,
    'kills',team.map(a=>a.kills).join(','),'mat',team.map(a=>mats(a,t.mat)).join(','),'reach',JSON.stringify(reach),'wins',t.site?team.map(a=>a.dungeons?.[t.site]?.wins|0).join(','):'-','tierGear',rec.tiered+'/'+gear.length,'why',why.join('|')||'-','ms/simSec',((preciseTime()-t0)*1000/(MIN*60)).toFixed(2));
  check(rec.nan===0,'NaN');
  check(!rec.wrongTier,'다른 티어 장비 '+rec.wrongTier);
  check(rec.maxActive<=64,'활성 64 이하 '+rec.maxActive);
  check(rec.maxMembers>=4,'4인 동반 입장 '+t.key+' '+rec.maxMembers);
  check(!why.length,'멈춤 없음 '+t.key+' '+why.join('|'));
  // v2.52a 40부 조립 층(4배 큰 판)은 12분 안에 던전을 다 못 돌 수 있다: 아직 받지 않은 몫(던전 안 가방)도 센다
  const pend=a=>(w.instances?.get(L.caveId)?.horde.cave.shares?.[a.id]?.[t.mat]|0);
  check(team.reduce((n,a)=>n+mats(a,t.mat)+pend(a),0)>0,'땅 재료 정산 '+t.key);
  // 승강기는 그 던전 키에만
  for(const k of Object.keys(reach))check(k===t.key,'승강기 다른 던전 오염 '+k);
  if(t.key==='canyon_gorge')check(!reach.canyon_gorge,'협곡은 승강기 없음');
  return {rec,team,reach};
}
const out={};
for(const [i,t] of CASES.entries()){
  if(ONLY && ONLY!==t.land)continue;
  out[t.land]=run(t,2290+i);
}
// 끝까지 깬 판이 있어야 하는 곳: 광역·돌파는 짧아서 보스까지. 심층 10층은 시간 안에 문지기(3층)까지는 간다
for(const [land,{rec,team,reach}] of Object.entries(out)){
  const t=CASES.find(c=>c.land===land),k=CR[t.key].kind;
  if(k==='deep')check((reach[t.key]|0)>=3 || rec.boss>=1,'심층 문지기 승강기 '+t.key+' '+JSON.stringify(reach));
  else{check(rec.boss>=1,'보스 처치 '+t.key);check(rec.rooms.size>=2,'다시 입장 '+t.key+' '+rec.rooms.size);}
  if(t.site && rec.boss>=1)check(team.every(a=>(a.dungeons?.[t.site]?.wins|0)>=1),'옛 입구 처치 기록 '+t.site);
}
if(!ONLY)check(Object.values(out).some(o=>o.rec.tiered>0),'티어 장비가 한 번은 떨어짐');
print('v229a-d3a-dungeons 통과');
