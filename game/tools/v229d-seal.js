globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// v2.29d D3b 토벌 인장: game/에서 jsc tools/v229d-seal.js -- .
//   얻기(거점·방어 승리·대장간 연성), 상한 30, 입장 때 1장 자동 사용(자동 사냥은 2티어 이상만), 0장이면 무료 판,
//   인장 판 보상 ×1.5·보스 위험 문 표·분지 1티어 특화(인장 판에서만)를 본다.
const root=arguments[0]||'.';
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
(function(){
const SL=DATA.DUNGEON_SEAL,KG=KnightGear;
let w=enter(2),p=w.localActor;
// 1) 주고 받기·상한
p.res.dungeonSeal=0;
check(KG.giveSeal(p,1,w,'시험')===1 && KG.seals(p)===1,'인장 +1');
check(KG.giveSeal(p,99,w)===SL.cap-1 && KG.seals(p)===SL.cap && KG.giveSeal(p,1,w)===0,'상한 '+SL.cap);
p.res.dungeonSeal=2;
p.autoHunt={on:true};check(!KG.takeSeal(p,'cave',w) && KG.seals(p)===2,'자동 사냥은 분지 1티어에서 안 씀');
check(KG.takeSeal(p,'desert_pyramid',w) && KG.seals(p)===1,'자동 사냥은 2티어 이상에서 씀');
p.autoHunt=null;check(KG.takeSeal(p,'cave',w) && KG.seals(p)===0,'직접 들어가면 분지에서도 씀');
check(!KG.takeSeal(p,'cave',w) && KG.seals(p)===0,'0장이면 안 씀');
// 2) 대장간 연성
{
  const k=SL.craft;p.gold=k.gold;p.gearAsh=k.ash;p.mats.weapon=0;p.mats.armor=1;
  check(KG.action(p,{op:'sealCraft'},w)==='ok' && KG.seals(p)===1 && p.gold===0 && p.gearAsh===0 && p.mats.armor===0,'연성 비용');
  check(KG.action(p,{op:'sealCraft'},w)==='골드 부족','연성 골드 부족');
  p.gold=k.gold;check(KG.action(p,{op:'sealCraft'},w)==='재료 부족','연성 재료 부족');
  p.res.dungeonSeal=SL.cap;p.gearAsh=99;p.mats.weapon=9;check(/가득/.test(KG.action(p,{op:'sealCraft'},w)),'연성 상한');
}
// 3) 입장: 1장 쓰면 인장 판, 0장이면 무료 판
p.res.dungeonSeal=1;
check(G.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,seed:229}),'입장 1');
check(w.horde.cave.sealRun===true && KG.seals(p)===0,'인장 판 '+w.horde.cave.sealRun);
// 보상: 같은 씨앗으로 무료 판과 비교
function bossLoot(sealed,seed){
  const c=w.horde.cave;c.sealRun=sealed;c.shares=Object.create(null);w.rng=rng(seed);
  const marks0=c.marks.length;
  for(let i=0;i<40;i++) HordeCave.reward(w,p,'normal',p);
  const b=HordeCave.share(c,p);const gold=b.gold,scroll=(b.weapon|0)+(b.armor|0);
  return {gold,scroll};
}
const free=bossLoot(false,7),seal=bossLoot(true,7);
print('일반 40마리 무료',JSON.stringify(free),'인장',JSON.stringify(seal));
check(seal.gold>free.gold*1.3,'인장 판 골드 ×1.5 근처');
// 보스 장비 표: 인장 판 보스는 위험 문 표(거친 0)
{
  const c=w.horde.cave;c.sealRun=true;let rough=0,n=0;
  for(let i=0;i<120;i++){w.rng=rng(900+i);p.gearBag.length=0;const before=c.marks.length;c.shares=Object.create(null);HordeCave.reward(w,p,'boss',p);
    for(const it of HordeCave.share(c,p).gear){n++;if(it.grade==='rough')rough++;}}
  check(n>0 && rough===0,'인장 판 보스는 [벼] 이상 '+n+'/'+rough);
}
// 분지 1티어 특화는 인장 판 마지막 층에서만
{
  const c=w.horde.cave,depth=c.depth,floor=c.floor;
  const fakeW=s=>({t:0,rng:rng(s),horde:{cave:{dungeon:'cave',depth:3,floor:3,marks:[],sealRun:s>0}},players:[p]});
  let sealedSp=0,freeSp=0;
  for(let i=1;i<=400;i++){
    const a=fakeW(i);KG.award(p,a,'riskBoss',{x:0,y:0},a.horde.cave.marks,true);if(a.horde.cave.marks.at(-1)?.item?.special)sealedSp++;
    const b={...fakeW(i)};b.horde.cave.sealRun=false;KG.award(p,b,'riskBoss',{x:0,y:0},b.horde.cave.marks,true);if(b.horde.cave.marks.at(-1)?.item?.special)freeSp++;
  }
  print('분지 1티어 마지막 보스 특화 인장',sealedSp,'무료',freeSp);
  check(sealedSp>60 && freeSp===0,'분지 특화는 인장 판에서만');
}
// 0장 → 다음 판은 무료
G.dispatch({type:'caveReturn'});
check(G.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,seed:230}),'입장 2');
check(w.horde.cave.sealRun===false,'0장이면 무료 판');
// 4) 방어 승리 1장 (같은 전선은 한 번만)
{
  p.res.dungeonSeal=0;const front={};
  G.dev.settleBrewFront?.(front,w,true);
  if(G.dev.settleBrewFront){check(KG.seals(p)===1,'방어 승리 +1');G.dev.settleBrewFront(front,w,true);check(KG.seals(p)===1,'같은 전선 한 번');G.dev.settleBrewFront({},w,false);check(KG.seals(p)===1,'패배 0');}
  else print('settleBrewFront 미노출 — 방어 승리는 전체 검사로만 확인');
}
print('v229d-seal 통과');
})();
