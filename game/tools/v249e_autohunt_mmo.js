// game/에서 jsc tools/v249e_autohunt_mmo.js -- .
// v2.49e 37부 작업 5: 자동 사냥이 심연 예고 원을 피함 · 마왕성 2연속 전멸 → 한 단 내려 계속 · 손님 보상 단 상한(최고 단+1) · 야영지 심연 비석
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4905);
function setup(seed,tier,strong){
  G.newGame('knight',null,{seed,selection:true});
  const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=65;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
  for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  const ds=G.siegeState();ds.outer.gateBroken=true;ds.outer.firstEver=true;for(const k of ['north','west','east','south']){ds.wings[k]=true;ds.wingFirst[k]=true;}ds.inner.cleared=true;ds.inner.firstEver=true;
  ds.throne.firstEver=true;ds.maxTier=5;G.setDemonSiegeTier(q,tier);
  q.inv.red=500;q.inv.orange=80;if(strong){q.atk=(q.atk||50)*6;q.maxhp=q.hp=Math.max(q.maxhp,12000);}
  ok(G.dispatch({type:'autoHunt',actorId:q.id,op:'start',route:'sweep',homeRed:5}),'야영지에서 자동 사냥 '+tier+'단');
  return {q,ds};
}
// 1 예고 원 피하기: 왕좌에 들어가면 플레이어 발밑에 예고 원을 깔아 본다
{ const {q,ds}=setup(4905,3,true);let placed=0,dodged=0,hit=0;
  for(let i=0;i<30*240 && placed<6;i++){
    G.update(dt);const c=G.S.world.horde?.cave;if(q.hp<q.maxhp*.25)q.hp=q.maxhp;
    if(c?.abyss && c.phase==='fight' && i%90===0 && !c.abyss.hazards.length){
      const z={x:q.x,y:q.y,r:1.6,at:G.S.world.t+1.4,frac:.05,color:'#8c52ff'};c.abyss.hazards.push(z);placed++;
      for(let k=0;k<42;k++){G.update(dt);if(q.hp<q.maxhp*.25)q.hp=q.maxhp;}
      if(Math.hypot(q.x-z.x,q.y-z.y)>z.r)dodged++;else hit++;
    }
  }
  print('hazard placed '+placed+' dodged '+dodged+' hit '+hit);
  ok(placed>=4,'예고 원 시험 '+placed+'번');
  ok(dodged>=placed-1,'자동 사냥이 예고 원 밖으로 피함 '+dodged+'/'+placed);
}
// 2 2연속 전멸 → 한 단 내림, 자동 사냥은 계속
{ const {q,ds}=setup(4906,5,false);let wipes=0,inCave=0,seen=[];
  for(let i=0;i<30*60*8 && ds.tier>3;i++){
    G.update(dt);const c=G.S.world.horde?.cave;
    if(c?.abyss){inCave++;if(inCave>30*3 && q.hp>0 && c.phase==='fight'){q.inv.red=q.inv.orange=0;HordeTrial.hurt(q,G.S.world,{x:q.x,y:q.y,dead:true,d:null,abyssDone:true},q.maxhp*20,1);wipes++;inCave=0;}}else{inCave=0;if(q.inv.red<50)q.inv.red=500;}
    if(seen.at(-1)!==ds.tier)seen.push(ds.tier);
  }
  print('wipes '+wipes+' tiers '+seen.join('→')+' on '+q.autoHunt?.on);
  ok(seen[0]===5 && seen.includes(4),'5단 2연속 전멸 → 4단 '+seen.join('→'));
  ok(q.autoHunt?.on,'자동 사냥은 멈추지 않음');
  ok(wipes>=4 && wipes<=8,'두 단 내리는 데 전멸 '+wipes+'번(때린 판 중 살아남은 판 포함)');
}
// 3 손님 보상 단 상한 · 비석
{ const c={abyss:{tier:5}};
  ok(Abyss.payTier(c,{demonSiege:{maxTier:1}})===2 && Abyss.payTier(c,{demonSiege:{maxTier:4}})===5 && Abyss.payTier(c,null)===5,'손님은 자기 최고 단+1까지');
  const gm=readFile(root+'/js/game.js'),ah=readFile(root+'/js/auto_hunt.js');
  ok(/kind: 'abyssObelisk'/.test(gm) && /it\.kind==='abyssObelisk'\) drawAbyssObelisk/.test(gm) && /curMapRegion==='siege_camp' \? siegeCampPropsNow\(\)/.test(gm),'야영지 심연 비석(2단부터)');
  ok(/c\?\.abyss\?\.hazards/.test(ah),'자동 사냥 회피 목록에 심연 예고 원');
}
print('v249e_autohunt_mmo 통과 · 단언 '+n+'개');
