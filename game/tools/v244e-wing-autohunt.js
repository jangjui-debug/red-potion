// game/에서 jsc tools/v244e-wing-autohunt.js -- .
// v2.44e 31부 작업 5: 야영지에서 자동 사냥을 켜 두면 외성 → 동 → 북 → 서 → 남 → 집중 날개를 스스로 차례로 깨는지, 날개 목표 나누기, 세계지도 불꽃 서명.
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4405);
G.newGame('knight',null,{seed:4405,selection:true});
const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=60;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
const ds=G.siegeState();ds.outer.gateBroken=true;ds.outer.firstEver=true;ds.focusWing='west';
q.inv.red=400;q.inv.orange=60;q.atk=(q.atk||50)*6;q.maxhp=q.hp=Math.max(q.maxhp,12000);
ok(G.dispatch({type:'autoHunt',actorId:q.id,op:'start',route:'sweep',homeRed:5}),'야영지에서 자동 사냥');
ok(q.autoHunt.cave?.siegePick && /^demon_wing_/.test(q.autoHunt.cave.dungeon),'외성 철문을 깼으면 날개로 '+q.autoHunt.cave?.dungeon);
const order=[],times={};let fell=0,last=null,enterAt=0,maxActive=0,inWing=null,sawInner=false;
for(let i=0;i<30*60*40 && !(order.length>=4 && sawInner);i++){
  G.update(dt);const c=G.S.world.horde?.cave;
  if(q.hp<q.maxhp*.25)q.hp=q.maxhp;   // 물약 판단은 따로(이 검사는 목표·순서)
  if(q.hp<=0)fell++;
  if(c?.wing && inWing!==c.dungeon){inWing=c.dungeon;enterAt=i;}
  if(c?.wing)maxActive=Math.max(maxActive,G.S.world.monsters.filter(m=>!m.dead).length);
  if(c?.wing && c.phase==='clear' && last!==c.dungeon+':'+enterAt){last=c.dungeon+':'+enterAt;order.push(c.wing.key);times[c.wing.key+order.length]=Math.round((i-enterAt)*dt);}
  if(!c)inWing=null;
  if(c?.dungeon==='demon_inner')sawInner=true;   // v2.46c 33부 결정 ①
}
print('order '+order.join('>')+' '+JSON.stringify(times)+' max '+maxActive);
ok(order.slice(0,4).join()==='east,north,west,south','정석 순서 동→북→서→남 ('+order.join('>')+')');
ok(sawInner,'다 깬 뒤 내성 회랑으로(v2.46c 33부 결정 ①: 네 날개 뒤 자동 사냥은 내성)');
ok(Object.values(ds.wings).every(Boolean) && ds.allWingsBonus,'네 날개 정복·완주 보너스');
ok(fell===0,'쓰러짐 0');
ok(maxActive<=170,'동시 적 170 미만 '+maxActive);
// 목표 나누기: 두 파티장이 다른 기믹
{ G.dispatch({type:'autoHunt',actorId:q.id,op:'stop'});
  for(let i=0;i<120 && G.S.world.horde?.cave;i++){const c=G.S.world.horde.cave;[q.x,q.y]=[c.map.exit.x,c.map.exit.y];G.update(dt);}
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  G.enterDemonWing('north');const c=G.S.world.horde.cave;
  for(const o of c.objects)if(o.kind==='wingSeal')o.hp=0;c.wing.stage=2;DemonWings.syncLocks(c);
  const a={id:'A',x:13,y:25},b={id:'B',x:c.map.width/2,y:25};
  const ga=DemonWings.goal(c,a),gb=DemonWings.goal(c,b);
  ok(ga && gb && ga!==gb,'두 파티장 목표가 다름 ('+ga?.x+' / '+gb?.x+')'); }
// 세계지도 서명에 날개 불꽃
{ const src=read(root+'/js/worldmap.js');ok(/storm\.wings/.test(src) && /':' \+ \(wings \?/.test(src),'세계지도: 날개 불꽃 그리기·서명에 날개 상태'); }
print('v244e-wing-autohunt 통과 · 단언 '+n+'개');
