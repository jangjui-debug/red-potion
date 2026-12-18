// v2.29c D3b 첫 부분 — 던전 보스 특화 완제품: game/에서 jsc tools/v229c-boss-special.js -- .
//   풀이 대장간 레시피 키만 쓰는지, 3~4티어 합집합이 17종 전부인지, 던전마다 세 직업 무기와 공용 장비가 있는지,
//   마지막 층 보스·2티어 이상·[벼] 이상에서만 붙는지(그 밖에는 난수 소비 0), 이름·점수·저장이 맞는지 본다.
var keepFieldFeel=true;const root='.';load('./tools/party-engine.js');
const X=DATA.DUNGEON_SPECIAL,KG=KnightGear,R=DATA.KNIGHT_GEAR.recipes,CR=CaveRooms.config;
// 1) 풀 표
const all=Object.keys(R),high=new Set();
for(const [key,pool] of Object.entries(X.pools)){
  check(!!CR[key],'던전 있음 '+key);
  for(const k of pool) check(!!R[k],'레시피 키 '+key+' '+k);
  const kinds=pool.map(k=>R[k][1]);
  check(kinds.some(k=>DATA.KNIGHT_GEAR.weaponKinds.includes(k) || k==='shield'),'기사 무기 '+key);
  check(kinds.some(k=>DATA.CROSSBOW.weapons[k]),'석궁 무기 '+key);
  check(kinds.some(k=>DATA.WIZARD.weapons[k]),'마법사 무기 '+key);
  check(kinds.some(k=>k==='armor' || k==='belt'),'공용 갑옷/띠 '+key);
  if(CR[key].tier>=3) pool.forEach(k=>high.add(k));
}
check(all.every(k=>high.has(k)),'3~4티어 합집합 17종 '+all.filter(k=>!high.has(k)));
check(Object.keys(X.pools).length===21,'던전 12곳 + 레이드 3곳(v2.30b) + 필드 레이드(v2.35b) + 소금 광갱(v2.35d) + 천문 회랑(v2.35f) + 풍차 요새(v2.35g) + 마왕성 외성(v2.42a) + 심연 왕좌(v2.47a)');

localStorage.data.clear();Math.random=rng(31);
G.newGame('knight','male',{seed:31,race:'human',twoPrologue:true,skipPrologue:true});
const p=G.S.p;
function counter(seed){let n=0;const r=rng(seed);const f=()=>{n++;return r();};f.count=()=>n;return f;}
function fake(dungeon,depth,seed){const max=HordeCave.maxDepth({dungeon});return {t:0,rng:counter(seed),horde:{cave:{dungeon,depth:depth==='last'?max:depth,floor:depth==='last'?Math.min(3,max):depth,marks:[]}},players:[p]};}
function drops(dungeon,depth,source,n,cls){
  const out=[],uses=[];
  for(let i=0;i<n;i++){
    const w=fake(dungeon,depth,1000+i);p.gearBag.length=0;
    const before=w.rng.count();KG.award(p,w,source,{x:0,y:0},w.horde.cave.marks,true);uses.push(w.rng.count()-before);
    const m=w.horde.cave.marks.at(-1);if(m?.item) out.push(m.item);
  }
  return {items:out,uses};
}
// 2) 붙는 조건: 1티어·중간 층·일반 몹에서는 없음, 2티어 이상 마지막 보스에서는 생김
for(const [dg,depth,src] of [['crypt','last','caveBoss'],['cave','last','caveBoss'],['desert_pyramid',3,'boss'],['jungle_temple','last','elite'],['jungle_temple','last','chest']])
  check(drops(dg,depth,src,300).items.every(it=>!it.special),'특화 없음 '+dg+' '+depth+' '+src);
const seen={};
for(const dg of ['steppe_camp','desert_pyramid','canyon_gorge','taiga_frostroot','swamp_sunken','ice_citadel','jungle_temple']){
  const {items}=drops(dg,'last','boss',600),sp=items.filter(it=>it.special),good=items.filter(it=>DATA.GEAR_GRADE[it.grade].rank>=2);
  check(sp.length>0,'특화 생김 '+dg);
  check(sp.every(it=>X.pools[dg].includes(it.special) && R[it.special][1]===it.kind && DATA.GEAR_GRADE[it.grade].rank>=2 && it.tier===CR[dg].tier),'특화 조건 '+dg);
  check(sp.every(it=>KG.name(it).includes(R[it.special][0]) && KG.name(it).includes(DATA.GEAR_TIER_TABLE[it.tier].prefix.trim())),'특화 이름 '+dg+' '+KG.name(sp[0]));
  const rate=sp.length/good.length;seen[dg]=+(rate*100).toFixed(1);
  check(rate>.08 && rate<.30,'특화 비율 '+dg+' '+rate.toFixed(3));
}
print('[벼]↑ 중 특화 %',JSON.stringify(seen),'예',KG.name(drops('ice_citadel','last','boss',200).items.find(it=>it.special)));
// 3) 1티어 난수 불변: 같은 씨앗이면 바뀌기 전과 같은 횟수(특화 굴림 없음)
{
  const a=drops('crypt','last','caveBoss',200).uses,b=drops('crypt',2,'caveBoss',200).uses;
  check(a.every((u,i)=>u===b[i]),'1티어 마지막 보스 난수 횟수 = 중간 층');
}
// 4) 점수 가산·자동 잿가루 제외·저장 왕복
{
  const w=fake('ice_citadel','last',5);w.rng=rng(5);
  const plain=KG.generate(p,w,'radiant','greatsword',4);const sp={...plain,special:'wide'};
  check(KG.score(sp)===KG.score(plain)+X.score,'점수 +'+X.score);
  const bag=[sp];KG.restore(p,{gear:p.gear,gearBag:bag});
  check(p.gearBag[0].special==='wide' && p.gearBag[0].tier===4 && KG.name(p.gearBag[0])==='[빛] 고대 넓은 날 양손검','복원 '+KG.name(p.gearBag[0]));
}
// 5) 석궁·마법사가 잡으면 자기 직업 것만
for(const cls of ['crossbow','wizard','archer']){
  const q=G.addGuestBlob(null,'sp'+cls,{cls,gender:'female'});
  const kinds=KG.kindsFor(q);let got=0;
  for(let i=0;i<400;i++){const w=fake('jungle_temple','last',3000+i);w.players=[q];KG.award(q,w,'boss',{x:0,y:0},w.horde.cave.marks,true);const it=w.horde.cave.marks.at(-1)?.item;if(it?.special){got++;check(kinds.includes(it.kind),cls+' 착용 가능 '+it.kind);}}
  check(got>0,cls+' 특화 받음 '+got);
}
print('v229c-boss-special 통과');
// v2.29f 안티 검토 3: 상위 티어 담금질 같은 옵션 재굴림은 지금 값과 다른 값만, 화면 범위는 배율 뒤
{
  const w=fake('ice_citadel','last',5);w.rng=rng(5);
  const it=KG.generate(p,w,'forged','greatsword',2);
  const i=it.options.findIndex(o=>{const c=KG.temperCandidates(it,it.options.indexOf(o)).find(x=>x.sameKey);return c && c.showHigh>c.showLow;});
  if(i>=0){
    const cur=it.options[i].value,seen=new Set();
    w.rng=rng(7000);for(let s=0;s<300;s++){const r=KG.rollTemper?KG.rollTemper(it,i,w):null;if(r && r.key===it.options[i].key)seen.add(r.value);}
    const c=KG.temperCandidates(it,i).find(x=>x.sameKey);
    print('담금질 2티어',it.options[i].key,'지금',cur,'같은 옵션 결과',[...seen],'화면',c.showLow+'~'+c.showHigh);
    if(KG.rollTemper) check(!seen.has(cur) && seen.size>0,'같은 옵션은 다른 값');
    check(c.showLow===Math.max(1,Math.round(c.low*1.25)) && c.showHigh===Math.max(1,Math.round(c.high*1.25)),'화면 범위 배율 뒤');
  }
}
print('v229c 검토 고침 통과');
