// game/에서 jsc tools/v245c-peddler-party.js -- .
// v2.45c 32부 작업 3: 행상 회복은 같은 파티만(남남 손님 제외, 4명까지), 나가면 장판 정리, 본부 6직업·공방 무기, 자동 사냥 3분(쓰러짐 0·처치 다수)
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const H=HordeTrial,P=D.PEDDLER;
// 1 본부·공방
const hq=readFile(root+'/js/guild_hq.js');
ok(/CLASSES = \[[^\]]*'peddler'/.test(hq) && /CLS = \[[^\]]*'peddler'/.test(hq),'본부 모집·공방에 행상');
ok(KnightGear.weaponKinds({cls:'peddler'}).join()==='herbClub,giantPestle,censerFlail','공방 행상 무기 셋');
// 2 회복 대상
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2453);
G.newGame('peddler',null,{seed:2453,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;
G.activateHordeClass?.(p);
const w=G.S.world;
const mate={id:'mateA',x:p.x+1,y:p.y,hp:40,maxhp:100,caveId:p.caveId,autoHunt:{follow:p.id}};
const stranger={id:'strB',x:p.x-1,y:p.y,hp:40,maxhp:100,caveId:'other'};
const farMate={id:'mateC',x:p.x+9,y:p.y,hp:40,maxhp:100,caveId:p.caveId,autoHunt:{follow:p.id}};
const fw={players:[p,mate,stranger,farMate],viewParty:null};
const list=H.pedMates(p,fw,{},P.scent.r).map(a=>a.id);
ok(list.join()==='mateA','같은 파티·가까운 대원만 '+list.join());
// 3 나가면 장판 정리
p.twoFight={brewZones:[{x:0,y:0,end:9e9}],brewThrows:[{}],holds:{}};
H.dropBrews(w,p.id);
ok(!p.twoFight.brewZones.length && !p.twoFight.brewThrows.length,'나가면 장판·약병 0');
// 4 자동 사냥 3분(초원 야영지, v221과 같은 시작)
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2454);
G.newGame('peddler',null,{seed:2454,selection:true});
const q=G.S.p;if(q.prologue)q.prologue.done=true;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true,auto:false};
q.lv=22;F.refreshStats(q);q.hp=q.maxhp;q.gold=5000;q.inv.red=200;
G.dev.moveRegion('steppe',false,true,D.WORLD_REGIONS.steppe.camp);for(let i=0;i<10;i++)G.update(dt);
ok(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5}) && q.autoHunt?.on,'자동 사냥 시작');
let fell=0;const xp0=q.xp,k0=G.S.world.fieldHorde?.totals?.kills||0;
for(let i=0;i<30*180;i++){G.update(dt);if(q.hp<=0)fell++;}
const kills=(G.S.world.fieldHorde?.totals?.kills||0)-k0;
print('kills',kills,'xp',q.xp-xp0,'c',q.c===P.hero,'red',q.inv.red,'zones',(q.twoFight?.brewZones||[]).length,'free',q.freeBrews|0);
ok(q.c===P.hero,'자동 사냥 중 두 단추 몸');
ok(fell===0,'쓰러짐 0');
ok(kills>40,'3분 처치 '+kills);
print('v245c-peddler-party 통과 · 단언 '+n+'개');
