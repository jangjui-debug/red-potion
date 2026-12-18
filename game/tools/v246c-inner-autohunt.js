// game/에서 jsc tools/v246c-inner-autohunt.js -- .
// v2.46c 33부 작업 4: 네 날개를 깬 주에 야영지에서 자동 사냥을 켜 두면 내성 회랑을 스스로 끝까지(봉인륜 둘 → 친위 광장 → 쌍보스). v2.47c부터 그다음은 왕좌.
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4603);
G.newGame('knight',null,{seed:4603,selection:true});
const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=60;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
const ds=G.siegeState();ds.outer.gateBroken=true;ds.outer.firstEver=true;for(const k of ['north','west','east','south']){ds.wings[k]=true;ds.wingFirst[k]=true;}
q.inv.red=400;q.inv.orange=60;q.atk=(q.atk||50)*6;q.maxhp=q.hp=Math.max(q.maxhp,12000);
ok(G.dispatch({type:'autoHunt',actorId:q.id,op:'start',route:'sweep',homeRed:5}),'야영지에서 자동 사냥');
ok(q.autoHunt.cave?.dungeon==='demon_inner','네 날개 뒤 내성으로 '+q.autoHunt.cave?.dungeon);
let fell=0,maxActive=0,clears=0,enterAt=-1,times=[],stages=new Set(),sawShortcut=false,last=null;
let nextDungeon=null;
for(let i=0;i<30*60*25 && !nextDungeon;i++){
  G.update(dt);const c=G.S.world.horde?.cave;
  if(q.hp<q.maxhp*.25)q.hp=q.maxhp;   // 물약 판단은 따로(이 검사는 목표·흐름)
  if(q.hp<=0)fell++;
  if(c?.inner){if(enterAt<0)enterAt=i;stages.add(c.inner.stage);if(c.inner.shortcut)sawShortcut=true;maxActive=Math.max(maxActive,G.S.world.monsters.filter(m=>!m.dead).length);
    if(c.phase==='clear' && last!==enterAt){last=enterAt;clears++;times.push(Math.round((i-enterAt)*dt));}}
  if(!c)enterAt=-1;
  if(clears>=1 && q.autoHunt.cave?.dungeon && q.autoHunt.cave.dungeon!=='demon_inner')nextDungeon=q.autoHunt.cave.dungeon;
}
print('clears '+clears+' times '+times.join(',')+' max '+maxActive+' stages '+[...stages].join(','));
ok(clears>=1 && [1,2,3].every(s=>stages.has(s)),'자동으로 내성 돌파(1→2→3구간)');
ok(/"id":"royalCrest","n":[3-9]/.test(JSON.stringify(q)),'친위 휘장이 자동 사냥 보따리에');
ok(G.siegeState().inner.cleared && G.siegeState().inner.firstEver && G.siegeState().inner.clears>=1,'돌파 기록');
ok(nextDungeon==='demon_throne','내성 돌파 뒤 자동 사냥은 왕좌로(v2.47c 35부 5-3) '+nextDungeon);   // 전엔 같은 주 내성 지름길 반복
ok(fell===0,'쓰러짐 0');
ok(maxActive<=170,'동시 적 170 미만 '+maxActive);
// 목표 나누기: 두 파티장이 다른 봉인륜
{ G.dispatch({type:'autoHunt',actorId:q.id,op:'stop'});
  for(let i=0;i<120 && G.S.world.horde?.cave;i++){const c=G.S.world.horde.cave;[q.x,q.y]=[c.map.exit.x,c.map.exit.y];G.update(dt);}
  q.gold=9999;G.resetDemonSiege();G.siegeState().outer.gateBroken=true;
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  ok(G.enterDemonInner(),'새 공성 뒤 손으로 입장');const c=G.S.world.horde.cave;
  const a={id:'A',x:26,y:38},b={id:'B',x:27,y:38};
  const ga=InnerSanctum.goal(c,a),gb=InnerSanctum.goal(c,b);
  ok(ga && gb && ga!==gb,'두 파티장 목표가 다른 봉인륜 ('+ga?.x+' / '+gb?.x+')'); }
print('v246c-inner-autohunt 통과 · 단언 '+n+'개');
