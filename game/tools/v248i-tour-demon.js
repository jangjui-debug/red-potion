// game/에서 jsc tools/v248i-tour-demon.js -- .
// v2.48i 전 맵 순회 끝에 마왕성 한 바퀴(주인 "마왕성까지 다 돌게"): 순회가 하는 그대로 — '마왕성까지 바로(외성)' 뒤 야영지에서 자동 사냥 → 외성·네 날개·내성·왕좌를 스스로 깸.
const root=arguments[0]||'.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const mt=readFile(root+'/js/map_tour.js');
ok(/concat\(G\(\)\.qaDemonJump \? \['@demon'\] : \[\]\)/.test(mt),'순회 목록 끝에 마왕성');
ok(/=== '@demon'\) await visitDemon\(\)/.test(mt),'마왕성은 따로 돈다(던전에서 빼내지 않음)');
ok(/route: 'sweep'/.test(mt) && /qaDemonJump\('outer'\)/.test(mt),'외성 직전 + 자동 사냥');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4811);
G.newGame('knight',null,{seed:4811,selection:true});
let p=G.S.p;ok(G.qaDemonJump('outer'),'야영지로');for(let i=0;i<20;i++)G.update(dt);
G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5});
ok(p.autoHunt?.on,'자동 사냥 켜짐');
const ds=()=>G.siegeState(p),seen=new Set();let t=0,deaths=0;
for(let i=0;i<30*60*70;i++){G.update(dt);t+=dt;p=G.S.world.localActor;if(p.dead)deaths++;if(p.hp<p.maxhp*.35)p.hp=Math.ceil(p.maxhp*.35);if((p.inv.red|0)<60)p.inv.red=99;
  const c=G.S.world.horde?.cave;if(c?.dungeon)seen.add(c.dungeon);if(ds().throne.cleared||!p.autoHunt?.on)break;}
print('  '+Math.round(t/60)+'분 · '+[...seen].join(','));
ok(ds().outer.cleared && ['north','west','east','south'].every(k=>ds().wings[k]) && ds().inner.cleared && ds().throne.cleared,'외성·네 날개·내성·왕좌 모두 깸');
ok(['demon_outer','demon_inner','demon_throne'].every(d=>seen.has(d)) && [...seen].filter(d=>/^demon_wing_/.test(d)).length===4,'던전 7곳을 다 들어감');
ok(deaths===0,'쓰러짐 0');
ok(t<70*60,'70분(게임 시간) 안 '+Math.round(t/60));
print('v248i-tour-demon 통과 · 단언 '+n+'개');
