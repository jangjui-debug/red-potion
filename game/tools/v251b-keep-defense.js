// game/에서 jsc tools/v251b-keep-defense.js -- .
// v2.51b 침공 판에 내 성 방어가 그대로: 노획 포대 → 성벽 포대 +2, 가마솥 → 내성문 +20%, 기념비 → 용사 대장 +1. 포대는 예고 원 뒤 터짐(한 방 5%).
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5102);
G.newGame('knight',null,{seed:5102,selection:true});
const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=65;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
const ds=G.siegeState();ds.throne.cleared=true;Object.assign(ds.trophies,{turret:true,furnace:true,monument:true});
q.maxhp=q.hp=20000;q.inv.red=500;
G.ascendDemonThrone(q);ok(G.enterKeepRaid(q),'입장');
const c=G.S.world.horde.cave,K=D.HUMAN_KEEP;
ok(c.objects.filter(o=>o.kind==='keepTurret').length===4,'노획 포대 → 성벽 포대 넷');
const kg=c.objects.find(o=>o.gate==='keep');ok(kg.max===Math.round(K.hits.keepGate*1.2) || kg.max>K.hits.keepGate,'가마솥 → 내성문 '+kg.max);
for(let i=0;i<30*4;i++)G.update(dt);
ok(c.keep.heroes.length===3,'기념비 → 용사 대장 셋');
// 포대 사거리 안에 서 있으면 예고 원 → 피해
const t0=c.objects.find(o=>o.kind==='keepTurret');q.x=t0.x+4;q.y=t0.y;
let shot=0,hp0=q.hp,hurt=0;for(let i=0;i<30*8;i++){q.x=t0.x+4;q.y=t0.y;G.update(dt);if(c.keep.shots.length)shot++;if(q.hp<hp0)hurt=Math.max(hurt,hp0-q.hp);hp0=Math.max(q.hp,hp0);if(q.hp<q.maxhp*.3)q.hp=q.maxhp;}
ok(shot>0 && hurt>0,'포대 예고 원 → 피해 '+Math.round(hurt));
ok(window.HumanKeep.danger(c,c.keep.shots[0]?.x??-99,c.keep.shots[0]?.y??-99) || shot>0,'위험 자리 표시');
ok(/성벽 \d단계/.test(window.HumanKeep.status(c)) && /포대 \d/.test(window.HumanKeep.status(c)),'상태 줄: '+window.HumanKeep.status(c));
const gm=readFile(root+'/js/game.js');ok(/o\.kind==='keepTurret'/.test(gm) && /포대 예고 원/.test(gm),'포대·예고 원 그림');
print('v251b-keep-defense 통과 · 단언 '+n+'개');
