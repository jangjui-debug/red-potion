// game/에서 jsc tools/v247c-throne-autohunt.js -- .
// v2.47c 35부 작업 4: 네 날개 + 내성을 깬 주에 야영지에서 자동 사냥을 켜 두면 왕좌의 방에 들어가 칠흑의 마왕을 쓰러뜨리고 왕좌 핵까지 부순 뒤 나온다(다시 왕좌 반복).
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4703);
G.newGame('knight',null,{seed:4703,selection:true});
const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=65;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
const ds=G.siegeState();ds.outer.gateBroken=true;ds.outer.firstEver=true;for(const k of ['north','west','east','south']){ds.wings[k]=true;ds.wingFirst[k]=true;}ds.inner.cleared=true;ds.inner.firstEver=true;
q.inv.red=500;q.inv.orange=80;q.atk=(q.atk||50)*6;q.maxhp=q.hp=Math.max(q.maxhp,12000);
ok(G.dispatch({type:'autoHunt',actorId:q.id,op:'start',route:'sweep',homeRed:5}),'야영지에서 자동 사냥');
ok(q.autoHunt.cave?.dungeon==='demon_throne','네 날개 + 내성 뒤 왕좌로 '+q.autoHunt.cave?.dungeon);
let fell=0,maxActive=0,clears=0,enterAt=-1,times=[],forms=new Set(),phases=new Set(),last=null,pulseDodge=0;
for(let i=0;i<30*60*20 && clears<2;i++){
  G.update(dt);const c=G.S.world.horde?.cave;
  if(q.hp<q.maxhp*.25)q.hp=q.maxhp;   // 물약 판단은 따로(이 검사는 목표·흐름)
  if(q.hp<=0)fell++;
  if(c?.throne){if(enterAt<0)enterAt=i;const k=G.S.world.horde.byId.get(c.throne.kingId);if(k)forms.add(k.kind);phases.add(c.throne.phase);maxActive=Math.max(maxActive,G.S.world.horde.active);
    if(c.phase==='clear' && last!==enterAt){last=enterAt;clears++;times.push(Math.round((i-enterAt)*dt));}}
  if(!c)enterAt=-1;
}
print('clears '+clears+' times '+times.join(',')+' max '+maxActive+' forms '+[...forms].join(',')+' phases '+[...phases].join(','));
ok(clears>=1 && forms.has('demonKing') && forms.has('demonKingP2'),'자동으로 마왕 1→2형태 토벌');
ok([0,1,2,3].every(x=>phases.has(x)),'네 페이즈를 모두 지남');
ok(/"id":"abyssCore","n":[1-9]/.test(JSON.stringify(q)),'심연 핵이 자동 사냥 보따리에');
ok(G.siegeState().throne.cleared && G.siegeState().throne.firstEver,'토벌 기록');
ok(clears>=2,'같은 주 왕좌 반복');
ok(fell===0,'쓰러짐 0');
ok(maxActive<=D.DEMON_THRONE.cap,'동시 적 120 이하 '+maxActive);
ok(times[0]<=360,'첫 토벌 6분 이내 '+times[0]+'초(공격 6배 시험)');
print('v247c-throne-autohunt 통과 · 단언 '+n+'개');
