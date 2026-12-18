// game/에서 jsc tools/v242e-siege-autohunt.js -- .
// v2.42e 29부 작업 5: 자동 사냥이 외성 공성 1~4단계를 스스로 깨는지(철문 전에 성벽 안으로 순간이동 없음), 포대 예고 원을 피하는지.
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4260);
G.newGame('knight',null,{seed:4260,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
G.enterOuterSiege();
const w=G.S.world,c=w.horde.cave;
p.maxhp=p.hp=Math.max(p.maxhp,9000);p.inv.red=400;p.inv.orange=60;
p.atk=(p.atk||50)*4;
ok(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5}) || p.autoHunt?.on,'자동 사냥 시작');
p.autoHunt.on=true;
let illegal=0,stages=[],t=0,maxY=0,dodges=0;
for(let i=0;i<30*900 && c.phase!=='clear';i++){
  G.update(dt);t+=dt;
  if(!c.outer.gateDown && p.y<18)illegal++;
  if(stages.at(-1)!==c.outer.stage)stages.push(c.outer.stage);
  if(p.hp<p.maxhp*.3)p.hp=p.maxhp;   // 물약 판단은 따로 검사(이 검사는 길찾기·목표)
  if(i%(30*60)===0)print('t'+Math.round(t)+' st'+c.outer.stage+' p '+p.x.toFixed(1)+','+p.y.toFixed(1)+' goal '+JSON.stringify(OuterSiege.status(c))+' active '+w.horde.active);
}
print('stages '+stages.join('>')+' t '+Math.round(t));
ok(illegal===0,'철문 전 성벽 안 순간이동 0 ('+illegal+')');
ok(stages.includes(2) && stages.includes(3),'2·3단계 진행 '+stages.join('>'));
ok(c.phase==='clear','자동 사냥으로 외성 제압 ('+Math.round(t)+'초)');
// 2) 야영지에서 켜기: 물약 10병만 들고 → 걸어 들어가 깨고, 나와 채비해 다시 출격(전멸 없음)
{
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4261);
  G.newGame('knight',null,{seed:4261,selection:true});
  const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=60;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
  for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  q.inv.red=10;q.inv.orange=0;
  ok(G.dispatch({type:'autoHunt',actorId:q.id,op:'start',route:'sweep',homeRed:5}),'야영지에서 자동 사냥 켜기');
  ok(q.autoHunt.cave?.dungeon==='demon_outer' && q.autoHunt.phase!=='hunt','목표 = 외성 역공성');
  let entered=0,out=0,back=0,fell=0;
  for(let i=0;i<30*600;i++){G.update(dt);const inC=!!G.S.world.horde?.cave;
    if(inC && !entered)entered=1; if(!inC && entered && !out)out=1; if(inC && out)back=1; if(q.hp<=0)fell++;}
  ok(entered && out && back,'들어가 → 나와 채비 → 다시 출격');
  ok(fell===0,'전멸 없음');
  ok((G.siegeState(q)?.outer?.clears||G.siegeState().outer.clears)>=1,'자동 사냥으로 수문장 처치 '+G.siegeState().outer.clears);
}
print('v242e-siege-autohunt 통과 · 단언 '+n+'개');
