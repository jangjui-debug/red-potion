// game/에서 jsc tools/v249c-abyss-rewards.js -- .
// v2.49c 37부 작업 3: 단별 보상(왕좌 첫 대보상 차액·반복·외성/날개/내성), ★ 심연 승격, 7티어 심연 정밀 뽑기·극한 연마(최대치 안 넘음)
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4903);
let p,ds;
function throneAt(tier){
  G.newGame('knight',null,{seed:4903+tier,selection:true});
  p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
  for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
  ds=G.siegeState();ds.outer.gateBroken=true;ds.inner.cleared=true;for(const k of ['north','east','west','south'])ds.wings[k]=true;
  ds.maxTier=5;G.setDemonSiegeTier(p,tier);
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  ok(G.enterDemonThrone(),'왕좌 입장 '+tier+'단');
  for(let i=0;i<120;i++){p.hp=p.maxhp;G.update(dt);}
  return {w:G.S.world,c:G.S.world.horde.cave};
}
const AT=D.DEMON_ABYSS_TIER;
// 1 왕좌 단별 보상
{ const {w,c}=throneAt(5),b={},at={x:p.x,y:p.y};
  const g0=HordeCave.share(c,p).gear.length;
  const gears=Abyss.thronePay(w,c,p,b,{weekFirst:{from:0,to:5}},at);
  ok(b.gold===12500-5000 && b.abyssCore===11-3 && (b.weapon|0)+(b.armor|0)===18-8 && gears===1,'5단 주간 첫 대보상 = 1단 위 차액 '+JSON.stringify(b));
  const b2={};Abyss.thronePay(w,c,p,b2,{weekFirst:{from:2,to:5}},at);
  ok(b2.gold===12500-6500 && b2.abyssCore===11-4,'같은 주 2단 뒤 5단 첫 토벌 = 차액만 '+JSON.stringify(b2));
  const b3={};Abyss.thronePay(w,c,p,b3,null,at);
  ok(b3.gold===4500-1800 && b3.abyssCore===2,'5단 반복 보상 '+JSON.stringify(b3));
  const gs=HordeCave.share(c,p).gear.slice(g0);
  ok(gs.length===2 && gs.every(g=>g.raid===1 && g.tier===7),'5단 왕좌 장비는 ★ 심연 7티어 ('+gs.map(g=>g.tier+(g.raid?'★':'')+g.grade).join(',')+')');
  let light=0,star=0;for(let i=0;i<40;i++){KnightGear.award(p,w,'throneWin',at,c.marks);const it=HordeCave.share(c,p).gear.at(-1);if(it.grade==='radiant')light++;if(it.raid)star++;}
  ok(star===40 && light>=30,'5단 왕좌: ★ 100% · [빛] 90% 근처 ('+light+'/40)');
  const sb={};Abyss.stagePay(w,c,sb,'outer',true,1000);
  ok(sb.gold===1300 && (sb.weapon|0)+(sb.armor|0)===4 && sb.abyssCore===2,'5단 외성 주간 첫: 골드 ×2.3·주문서 +4·핵 +2 '+JSON.stringify(sb));
  const sr={};Abyss.stagePay(w,c,sr,'inner',false,1000);
  ok(sr.gold===1300 && !sr.abyssCore && !sr.weapon,'반복은 골드 배율만'); }
// 2 1단: 왕좌 ★ 25% 근처, 일반 드랍 배율 1
{ const {w,c}=throneAt(1),at={x:p.x,y:p.y};
  let star=0;for(let i=0;i<80;i++){KnightGear.award(p,w,'throneWin',at,c.marks);if(HordeCave.share(c,p).gear.at(-1).raid)star++;}
  ok(star>=8 && star<=34,'1단 왕좌 ★ 약 25% ('+star+'/80)');
  const b={};ok(Abyss.thronePay(w,c,p,b,null,at)===0 && !b.gold,'1단 반복은 더 얹는 것 없음'); }
// 3 7티어 다듬기
{ G.newGame('knight',null,{seed:4999,selection:true});p=G.S.p;const w=G.S.world;
  const it=KnightGear.generate(p,w,'radiant',undefined,7,false),it6=KnightGear.generate(p,w,'radiant',undefined,6,false);p.gearBag.push(it,it6);
  p.gearAsh=1000;p.res={abyssCore:100};p.gold=100000;
  ok(KnightGear.action(p,{op:'abyssPolish',id:it.id,optIndex:0},w)==='칠흑의 마왕을 먼저 쓰러뜨려야 합니다','마왕 전엔 잠김');
  G.siegeState(p).throne.firstEver=true;
  ok(KnightGear.action(p,{op:'abyssPolish',id:it6.id,optIndex:0},w)==='7티어 장비만 다듬을 수 있습니다','6티어 거부');
  const key=it.options[0].key,def=D.GEAR_OPTIONS[key],g=D.GEAR_GRADE[it.grade],high=def[3][g.rank-1][1];
  const cap=KnightGear.temperCandidates(it,0).find(c=>c.key===key)?.showHigh;
  let steps=0,last=it.options[0].value,res;
  while((res=KnightGear.action(p,{op:'abyssPolish',id:it.id,optIndex:0},w))==='ok'){steps++;ok(it.options[0].value>last,'한 눈금씩 오름');last=it.options[0].value;if(steps>40)break;}
  ok(res==='최고 수치 달성','끝까지 깎으면 최고 수치 달성');
  ok(cap==null || it.options[0].value===cap,'원래 최대치에서 멈춤(넘지 않음) '+it.options[0].value+'/'+cap);
  ok(it.options[0].key===key,'옵션 종류는 그대로');
  ok(p.gearAsh===1000-25*steps && p.res.abyssCore===100-3*steps && p.gold===100000-1500*steps,'비용 잿가루 25·핵 3·1,500G × '+steps);
  // 정밀 뽑기: maxTier 4 → 위쪽 35%
  G.siegeState(p).maxTier=4;const ash0=p.gearAsh,core0=p.res.abyssCore;
  ok(KnightGear.action(p,{op:'abyssTemperRoll',id:it.id,optIndex:1},w)==='ok' && p.pendingTemper?.itemId===it.id,'심연 정밀 뽑기 → 선택 대기');
  ok(p.gearAsh===ash0-15 && p.res.abyssCore===core0-1,'정밀 뽑기 비용 잿가루 15·핵 1');
  const top=KnightGear.temperCandidates(it,1,{topThird:true}),half=KnightGear.temperCandidates(it,1,{highHalf:true});
  ok(top.length && top.every((c,i)=>c.low>=half.find(h=>h.key===c.key).low),'위쪽 35%는 위쪽 절반보다 하한이 높거나 같음');
  ok(KnightGear.action(p,{op:'temperKeep'},w)==='ok','옛 옵션 유지'); }
print('v249c-abyss-rewards 통과 · 단언 '+n+'개');
