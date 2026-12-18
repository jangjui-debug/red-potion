// game/에서 jsc tools/v247d-throne-worldmap.js -- .
// v2.47d 35부 결정 ③: 마왕 첫 토벌 뒤 세계지도 먹구름이 완전히 걷히고(공성로와 상관없이) 첨탑 불꽃·봉인륜이 꺼진다.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
if(!window.WORLD_MAP)load(root+'/js/worldmap.js');const WorldMap=window.WORLD_MAP;
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();Math.random=rng(4704);
G.newGame('knight',null,{seed:4704,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;
for(const id of ['iron_ridge','siege_camp'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
ok(WorldMap.stormState(p.regions)===1,'공성로 하나 → 먹구름 옅게');
const ds=G.siegeState();ds.outer.gateBroken=true;ds.inner.cleared=true;
G.clearDemonThrone(p,0,240);
ok(p.regions.demon_castle.bossFirst===true,'마왕 첫 토벌 → 마왕성 bossFirst');
ok(WorldMap.stormState(p.regions)===2,'공성로가 하나여도 먹구름 완전히 걷힘');
const src=readFile(root+'/js/worldmap.js');
ok(/storm\.fallen/.test(src) && /wings: fallen \? null/.test(src) && /Number\(fallen\)/.test(src),'첨탑 불꽃·봉인륜 끄기 · 다시 그리기 신호');
print('v247d-throne-worldmap 통과 · 단언 '+n+'개');
