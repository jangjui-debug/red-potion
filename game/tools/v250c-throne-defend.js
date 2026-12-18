// game/에서 jsc tools/v250c-throne-defend.js -- .
// v2.50c 39부 ② 왕좌 지키기: 통치 중 도전이 오면 왕좌의 방에서 떠돌이 용사단(4) + 견습 무리를 막는다. 막으면 공물·연속 기록, 쓰러지면 퇴위. 자동 사냥은 도전을 기다렸다 막는다.
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5003);
G.newGame('knight',null,{seed:5003,selection:true});
const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=65;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
const ds=G.siegeState();ds.outer.gateBroken=true;for(const k of ['north','west','east','south'])ds.wings[k]=true;ds.inner.cleared=true;ds.throne.cleared=true;ds.throne.firstEver=true;
q.inv.red=500;q.inv.orange=80;q.atk=(q.atk||50)*6;q.maxhp=q.hp=Math.max(q.maxhp,12000);
ok(G.enterThroneDefense(q)===false,'통치 전엔 못 지킴');
ok(G.ascendDemonThrone(q),'즉위');
ok(G.reignChallenge(q).due,'즉위 직후 첫 도전이 와 있음');
ok(G.enterThroneDefense(q) && G.S.world.horde?.cave?.throne?.defend,'왕좌 지키기 입장');
const c=G.S.world.horde.cave;
ok(!c.objects.some(o=>o.kind==='throneCore'),'지키는 판엔 왕좌 핵 없음');
const g0=q.gold;let heroKinds=new Set(),maxActive=0,won=-1,fell=0;
for(let i=0;i<30*60*8 && won<0;i++){
  G.update(dt);const cc=G.S.world.horde?.cave;if(!cc)break;
  if(q.hp<q.maxhp*.25)q.hp=q.maxhp;if(q.hp<=0)fell++;
  for(const id of cc.throne?.defend?.heroes||[]){const m=G.S.world.horde.byId.get(id);if(m)heroKinds.add(m.kind);}
  maxActive=Math.max(maxActive,G.S.world.horde.active);
  if(cc.throne?.defend?.won)won=Math.round(i*dt);
}
print('won '+won+'s heroes '+[...heroKinds].join(',')+' max '+maxActive);
ok(['knightWander','lancerWander','archerWander','wizardWander'].every(k=>heroKinds.has(k)),'용사단 넷(영웅 그림 이름)');
ok(won>0,'막아 냄 '+won+'초');
const r=G.reignOf(q);
ok(r.on && r.defends===1 && r.streak===1 && r.best===1,'기록: 막은 도전 1 · 연속 1');
ok(!G.reignChallenge(q).due && G.reignChallenge(q).wait>500,'다음 도전까지 기다림');
ok((c.shares[q.id]?.gold|0)>=D.DEMON_REIGN.defend.tribute.gold && (c.shares[q.id]?.legionSeal|0)>=2,'공물 보따리');
ok(maxActive<=D.DEMON_THRONE.cap,'동시 적 상한 '+maxActive);
// 마왕 배율: 받는 피해 ÷3, 주는 피해 ×1.5
ok(Math.abs(window.DemonThrone.heroTaken({horde:{cave:{throne:{defend:{}}}}},300)-100)<1e-9 && window.DemonThrone.heroDamage({challenger:true},100)===150,'마왕 배율');
// 지다: 다음 도전에서 쓰러지면 퇴위
for(let i=0;i<30*20 && G.S.world.horde?.cave;i++)G.update(dt);   // 북쪽 출구로 나가기 전이면 그대로
if(G.S.world.horde?.cave)G.dispatch({type:'caveLeave'});
for(let i=0;i<10;i++)G.update(dt);
r.lastChallengeAt=0;
ok(G.enterThroneDefense(q) && G.S.world.horde?.cave?.throne?.defend,'두 번째 도전 입장');
for(let i=0;i<30*6;i++)G.update(dt);
q.hp=0;q.dead=true;for(let i=0;i<30*8 && G.S.world.horde?.cave;i++)G.update(dt);
if(G.S.world.horde?.cave){G.leaveHordeCave?.(true);}
for(let i=0;i<5;i++)G.update(dt);
ok(!G.reignOf(q).on && G.reignOf(q).losses===1,'쓰러지면 퇴위 · 패 1');
ok(G.canAscend(q).ok,'같은 주면 다시 앉을 수 있음(왕좌를 깬 주)');
// 자동 사냥: 다시 앉으면 도전을 막으러 왕좌로, 막은 뒤엔 다음 도전까지 기다림
q.hp=q.maxhp;q.dead=false;ok(G.ascendDemonThrone(q),'다시 즉위');
ok(G.dispatch({type:'autoHunt',actorId:q.id,op:'start',route:'sweep',homeRed:5}) && q.autoHunt.cave?.dungeon==='demon_throne','자동 사냥은 왕좌 지키기로');
let aw=0;for(let i=0;i<30*60*6 && !aw;i++){G.update(dt);if(q.hp<q.maxhp*.25)q.hp=q.maxhp;if(G.S.world.horde?.cave?.throne?.defend?.won)aw=1;}
ok(aw && G.reignOf(q).defends===2,'자동으로 막아 냄 · 막은 도전 '+G.reignOf(q).defends);
let again=0;for(let i=0;i<30*90;i++){G.update(dt);if(G.S.world.horde?.cave?.throne?.defend && !G.S.world.horde.cave.throne.defend.won)again++;}
ok(again===0,'다음 도전 전엔 다시 안 들어감');
ok(/if\(m\.challenger && !m\.dead\)\{const hero=m\.kind!=='knightSquire';pixelRing/.test(readFile(root+'/js/game.js')),'용사단 발밑 구분 고리');
print('v250c-throne-defend 통과 · 단언 '+n+'개');
