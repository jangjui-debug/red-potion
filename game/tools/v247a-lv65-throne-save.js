// game/에서 jsc tools/v247a-lv65-throne-save.js -- .
// v2.47a 마왕성 5단계(35부) 작업 1: 최고 레벨 65·경험치 표, 7티어 심연 장비·심연 핵, 왕좌 저장(p.demonSiege.throne)·입장 규칙(결정 ①), 첫 토벌 무게 +10(결정 ③), 공방 해금.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const T=D.DEMON_THRONE;
// 1 레벨·경험치 표
ok(D.MAX_LV===65 && D.XP_NEXT.length===64,'최고 레벨 65 · 64구간 ('+D.XP_NEXT.length+')');
ok(D.XP_NEXT[58]===299700 && D.XP_NEXT[59]===313980 && D.XP_NEXT[63]===374700,'60→61 313,980 · 64→65 374,700');
ok(D.XP_NEXT.every((v,i)=>i===0||v>D.XP_NEXT[i-1]),'경험치 표 단조 증가');
// 2 장비 티어·재료
ok(D.GEAR_TIER_TABLE[7]?.prefix==='심연 ' && D.GEAR_TIER_TABLE[7].baseBonus===28 && D.GEAR_TIER_TABLE[7].optMul===3.25,'7티어 심연');
ok(D.LAND_MATS.abyssCore?.name==='심연 핵' && D.VAULT_BOX.storableItems.includes('abyssCore'),'심연 핵 재료·창고');
const WS=D.HQ_WORKSHOP;
ok(WS.salvage.tier[7]===25 && WS.raidDeliver.demon_throne?.abyssCore===2 && WS.raidDeliver.demon_inner?.royalCrest===2,'분해 7티어 25 · 마왕성 납품');
ok(['tier7','raid_demon_throne'].every(id=>WS.recipes.some(r=>r.id===id && r.gear.tier===7)),'7티어 제작식 둘');
ok((D.DUNGEON_SPECIAL.pools?.demon_throne||D.DUNGEON_SPECIAL.demon_throne||[]).length>=6,'왕좌 특화 풀');
ok(!JSON.stringify(T).match(/crimson|#f[0-9a-f]00|#ff0000/i),'왕좌 자료에 빨강 없음');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4701);
G.newGame('knight',null,{seed:4701,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.xp=0;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
ok(p.res.abyssCore===0,'새 캐릭터 심연 핵 0');
// 3 Lv60 → 65 레벨업
G.dev.gainXp(313980+1000);
ok(p.lv===61 && p.xp===1000,'Lv60 → 61 레벨업 (lv '+p.lv+' xp '+p.xp+')');
G.dev.gainXp(1e8);ok(p.lv===65 && p.xp===0,'Lv65에서 멈춤 (lv '+p.lv+')');
// 4 저장 모양
const ds=G.siegeState();
ok(ds.throne && ds.throne.cleared===false && ds.throne.firstEver===false && ds.throne.clears===0 && ds.throne.bestSec===0,'옛 저장 throne 기본값');
// 5 입장 규칙
ds.outer.gateBroken=true;
ok(!G.throneAccess().ok && /내성/.test(G.throneAccess().why),'내성 돌파 전 잠김');
ds.inner.cleared=true;
ok(G.throneAccess().ok && G.throneAccess().missing===4,'내성 깨면 손으로는 강행(4날개)');
ok(!G.throneAccess(p,true).ok,'자동 사냥은 네 날개 전 못 들어감');
for(const k of ['north','west','east','south'])ds.wings[k]=true;
ok(G.throneAccess(p,true).ok && G.throneAccess().missing===0,'네 날개 + 내성 → 자동도 입장');
// 6 첫 토벌 · 무게 +10 · 먹구름 걷힘
const carry0=G.carryMax(p);
const r1=G.clearDemonThrone(p,2,250);
ok(r1.first && r1.ever && ds.throne.cleared && ds.throne.firstEver && ds.throne.clears===1 && ds.throne.rushBest===2 && ds.throne.bestSec===250,'첫 토벌 기록');
ok(G.carryMax(p)===carry0+T.carry,'첫 토벌 영구 무게 +'+T.carry+' ('+carry0+'→'+G.carryMax(p)+')');
ok(p.regions.demon_castle?.bossFirst===true,'마왕성 첫 토벌 표시(먹구름 걷힘 열쇠)');
const r2=G.clearDemonThrone(p,0,200);
ok(!r2.first && !r2.ever && ds.throne.clears===2 && ds.throne.bestSec===200 && ds.throne.rushBest===2,'반복 토벌 · 최단 기록');
// 7 주간 초기화 · 재선포
p.gold=5000;ok(G.resetDemonSiege(),'새 공성 선포');
ok(!ds.throne.cleared && ds.throne.firstEver && ds.throne.clears===2 && !ds.inner.cleared,'재선포: 이번 주만 초기화, 첫 토벌·누적 유지');
ok(!G.throneAccess().ok,'재선포 뒤 다시 내성부터');
ok(G.carryMax(p)===carry0+T.carry,'재선포 뒤에도 무게 +10 유지');
// 8 저장 왕복
G.saveGame();
{ const raw=JSON.parse(localStorage.getItem('red-potion-save-v1'));
  ok(raw?.demonSiege?.throne?.firstEver===true && raw.demonSiege.throne.clears===2,'저장에 throne');
  delete raw.demonSiege.throne;localStorage.setItem('red-potion-save-v1',JSON.stringify(raw));
  ok(G.loadGame(),'옛 저장(throne 없음) 불러오기');p=G.S.p;
  ok(G.siegeState().throne?.clears===0 && G.siegeState().throne.firstEver===false,'옛 저장 → throne 기본값');
  ok(p.lv>=60 && p.lv<=65,'레벨 유지 '+p.lv); }
// 9 공방 해금
print('v247a-lv65-throne-save 통과 · 단언 '+n+'개');
