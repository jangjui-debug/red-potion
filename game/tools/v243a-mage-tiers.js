// game/에서 jsc tools/v243a-mage-tiers.js -- .
// v2.43a 30부 작업 1: 소환 법사 6구간 소환수, 상한 3→4→5기(묘비록 +1), 폭발병 3타 자폭, 레벨 경계에서 즉시 변신, 보스 방어 무시 5→15.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const w=enter(2,'mage'),p=w.localActor,H=HordeTrial;
G.activateHordeClass?.(p);
ok(p.c===D.MAGE.hero,'두 단추 소환 법사');
const h=w.fieldHorde;ok(!!h,'물량 전장');
ok([1,9,10,19,20,30,40,50,60].map(lv=>D.mageSummonTier(lv).tier).join(',')==='1,1,2,2,3,4,5,6,6','Lv1~60 6구간 경계');
ok(D.mageBossPierce(1)===5 && D.mageBossPierce(30)===10 && D.mageBossPierce(60)===15,'보스 방어 무시 5→10→15');
ok(D.MAGE.summon.worldCap===8,'전장 상한 8');
const units=new Set();for(const t of D.MAGE.tiers)for(const k of Object.values(t.kinds))units.add(k.unit);
ok(units.size===22,'소환수 22종(1구간 2종 + 5구간×4) '+units.size);
ok(!/#(f[0-9a-f]|e[0-9a-f]|d[0-9a-f])[0-4][0-9a-f]{3}\b/i.test(JSON.stringify(D.MAGE.tiers)),'팔레트는 아트 쪽 · 데이터에 빨강 없음');
const mine=()=>H.bonesOf(h,p);
const setLv=lv=>{p.lv=lv;p.xp=0;};
setLv(9);h.bones=[];
for(let i=0;i<6;i++)H.boneSpawn(p,w,'mix',{});
ok(mine().length===3 && mine().every(b=>b.unit==='sum_t1_guard'),'1구간 상한 3기·초혼 해골병만 '+mine().map(b=>b.unit).join(','));
ok(H.boneCap(p,w)===3,'1구간 상한 3');
// Lv9 → Lv10 레벨업: 즉시 변신·상한 4
G.awardXp(p,D.XP_NEXT[8]+1,true);
ok(p.lv===10,'레벨 10 도달 '+p.lv);
ok(mine().every(b=>b.unit==='sum_t2_guard' && b.hp===b.maxhp),'Lv10 즉시 2구간 변신·완충 '+mine().map(b=>b.unit).join(','));
ok(H.boneCap(p,w)===4,'2구간 상한 4');
h.bones=[];p.boneSeq=0;for(let i=0;i<4;i++)H.boneSpawn(p,w,'mix',{});
const kinds=mine().map(b=>b.kind).sort().join(',');
ok(kinds.includes('archer') && kinds.includes('burst'),'2구간 섞어 부르기 '+kinds);
// 폭발병 3타 자폭
const bomb=mine().find(b=>b.kind==='burst');
const foe=(w.horde?w.monsters:w.monsters).find(m=>!m.dead) || null;
if(foe){
  const near=w.monsters.filter(m=>!m.dead).slice(0,5);for(const m of near){m.x=bomb.x+.4;m.y=bomb.y;}
  const hp0=near.reduce((s,m)=>s+m.hp,0);
  for(let i=0;i<60*6 && mine().includes(bomb);i++)G.update(dt);
  ok(!mine().includes(bomb),'폭발병 3타 뒤 사라짐(자폭) hits='+bomb.hits);
  ok(bomb.boomed,'대폭발 hits='+bomb.hits+' actor '+(p.c===D.MAGE.hero)+' fh '+!!w.fieldHorde+' left '+(bomb.until-w.t).toFixed(1)+' near '+near.length+' dist '+near.map(m=>Math.hypot(m.x-bomb.x,m.y-bomb.y).toFixed(1)).join('/'));
}else ok(true,'(근처 적 없음: 자폭 검사 건너뜀)');
// 상위 구간·묘비록
setLv(52);p.gear ||= {};p.gear.weapon={...(p.gear.weapon||{}),kind:'legionCodex'};
ok(H.boneCap(p,w)===6,'6구간 묘비록 6기 '+H.boneCap(p,w));
ok(D.mageSummonSpec(52,'giant').unit==='sum_t6_giant' && D.mageSummonSpec(52,'giant').base==='boneArchduke','6구간 거신 = 백골 대공');
ok(D.mageSummonSpec(5,'archer').unit==='sum_t1_guard','1구간 궁수 자리 = 해골병');
// 그림 짝: 옛 그림 UNITS 연결
ok([...units].every(u=>DIR8.UNITS?.[u] || DIR8.unitActs?.(u)),'모든 소환수 그림 연결 '+[...units].filter(u=>!(DIR8.UNITS?.[u] || DIR8.unitActs?.(u))).join(','));
print('v243a-mage-tiers 통과 · 단언 '+n+'개');
