// game/에서 jsc tools/v250a-reign.js -- .
// v2.50a 39부 ① 즉위: 이번 주 왕좌 핵을 부수면 '마왕의 자리에 앉기' · 사천왕 자리(파티원 + 옛 친위 기사단장 NPC) · 통치 중 내 마왕성 못 침 · 퇴위 · 저장 · 주간 이어짐
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5001);
G.newGame('knight',null,{seed:5001,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
const ds=G.siegeState();ds.outer.gateBroken=true;ds.inner.cleared=true;for(const k of ['north','east','west','south'])ds.wings[k]=true;
ok(!ds.reign.on && G.canAscend(p).ok===false,'왕좌를 안 깼으면 못 앉음');
ok(G.ascendDemonThrone(p)===false,'앉기 거부');
ds.throne.cleared=true;ds.throne.firstEver=true;
ok(G.canAscend(p).ok,'이번 주 왕좌를 깼으면 앉을 수 있음');
ok(G.ascendDemonThrone(p)===true && ds.reign.on && ds.reign.weeks===1 && ds.reign.reigns===1,'즉위');
ok(ds.reign.seats.length===0 && ds.reign.npc===4,'혼자면 사천왕 넷 다 NPC');
ok(G.canAscend(p).ok===false,'두 번 못 앉음');
ok(G.enterDemonThrone(p)===false && !G.S.world.horde?.cave,'통치 중 왕좌 못 들어감');
ok(G.enterDemonInner(p)===false && G.enterDemonWing('east',p)===false && G.enterOuterSiege()===false,'외성·날개·내성도 막힘');
const saved=G.cleanDemonSiege(JSON.parse(JSON.stringify(ds)));
ok(saved.reign.on && saved.reign.npc===4 && saved.reign.reigns===1,'저장 왕복');
ok(G.cleanDemonSiege({}).reign.on===false,'옛 저장은 통치 아님');
// 주간 리셋: 통치가 이어지고 주 수 +1
ds.cycleWeek='2000-W01';G.siegeState(p,Date.now());
ok(ds.reign.on && ds.reign.weeks===2,'주가 바뀌어도 통치 유지 · '+ds.reign.weeks+'주');
ok(G.abdicateDemonThrone(p)===true && !ds.reign.on && ds.reign.reigns===1,'퇴위');
ok(G.abdicateDemonThrone(p)===false,'두 번 퇴위 없음');
// 파티원이 있으면 그만큼 사천왕 자리
ds.throne.cleared=true;const mem=(G.fieldPartyOf(p).members||[]).slice(0,3);
ok(G.ascendDemonThrone(p) && ds.reign.seats.join()===mem.join() && ds.reign.npc===4-mem.length,'파티원 수만큼 사천왕, 나머지 NPC ('+mem.length+'+'+ds.reign.npc+')');
// 화면·자동 사냥(소스)
const ui=readFile(root+'/js/ui.js'),gm=readFile(root+'/js/game.js'),ah=readFile(root+'/js/auto_hunt.js');
const a=ui.indexOf("(()=>{const ds=G.siegeState(),R=window.DATA.DEMON_REIGN,r=ds.reign;"),b=ui.indexOf(":'';})()+",a)+4;
const camp=new Function('G','window','return '+ui.slice(a,b+4)+';');
let html=camp({siegeState:()=>ds,canAscend:()=>G.canAscend(p),reignChallenge:()=>G.reignChallenge(p),keepRaidReady:()=>G.keepRaidReady(p)},globalThis);
ok(/👑 칠흑의 마왕 \d+주째/.test(html) && /data-siege="abdicate"[^>]*min-height:48px/.test(html),'통치 줄 · 퇴위 단추 48px');
G.abdicateDemonThrone(p);html=camp({siegeState:()=>ds,canAscend:()=>G.canAscend(p),reignChallenge:()=>G.reignChallenge(p),keepRaidReady:()=>G.keepRaidReady(p)},globalThis);
ok(/data-siege="ascend"[^>]*min-height:48px[^>]*>👑 마왕의 자리에 앉기/.test(html),'앉기 단추');
ds.throne.cleared=false;ok(camp({siegeState:()=>ds,canAscend:()=>G.canAscend(p),reignChallenge:()=>G.reignChallenge(p),keepRaidReady:()=>G.keepRaidReady(p)},globalThis)==='','왕좌 안 깬 주엔 숨김');
ok(/op==='ascend'\) G\.ascendDemonThrone/.test(ui) && /op==='abdicate'\) G\.abdicateDemonThrone/.test(ui),'단추 연결');
ok(/\['마왕 통치',/.test(ui) && /👑 내가 통치 중/.test(ui),'여관 기록 · 세계지도');
ok(/kind: 'reignBanner'/.test(gm) && /it\.kind==='reignBanner'\) drawReignBanner/.test(gm),'야영지 마왕 깃발');
ok(/if \(ds\?\.reign\?\.on && CFG\.demon_throne\) return 'demon_throne'/.test(ah),'자동 사냥은 통치 중 왕좌 지키기만');
print('v250a-reign 통과 · 단언 '+n+'개');
