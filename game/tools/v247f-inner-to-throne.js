// game/에서 jsc tools/v247f-inner-to-throne.js -- .
// v2.47f 35부 1-3: 내성을 깨고 나면 그 자리 단추로 왕좌의 방 직행(야영지로 돌아가지 않음).
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4706);
G.newGame('knight',null,{seed:4706,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
const ds=G.siegeState();ds.outer.gateBroken=true;
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
ok(G.enterDemonInner(),'내성 입장');
let c=G.S.world.horde.cave;
ok(!G.siegeAction('throne') || G.S.world.horde?.cave?.inner,'싸우는 중엔 왕좌 단추가 아무것도 안 함');
ds.inner.cleared=true;c.phase='clear';
ok(G.siegeAction('throne'),'내성 끝 → 왕좌 단추');
for(let i=0;i<5;i++)G.update(dt);
c=G.S.world.horde?.cave;
ok(c && c.dungeon==='demon_throne' && c.throne,'왕좌의 방 안 '+(c&&c.dungeon));
ok(G.S.region==='siege_camp','야영지 땅 그대로(마차 안 탐)');
const ui=readFile(root+'/js/horde_ui.js');
ok(/👑 왕좌의 방으로/.test(ui) && /c\.phase==='clear'\?'throne'/.test(ui),'단추 글자·연결');
print('v247f-inner-to-throne 통과 · 단언 '+n+'개');
