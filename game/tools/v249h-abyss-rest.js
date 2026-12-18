// game/에서 jsc tools/v249h-abyss-rest.js -- .
// v2.49h 37부에서 미룬 것: 5단 첫 대보상 특화 1개 보장(모험가마다 한 번) · 보스 발밑 룬 고리 · 본부 보내기 카드 심연 단 고르기
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4908);
let p,ds;
function throneAt(tier,seed){
  G.newGame('knight',null,{seed,selection:true});
  p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
  for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
  ds=G.siegeState();ds.outer.gateBroken=true;ds.inner.cleared=true;for(const k of ['north','east','west','south'])ds.wings[k]=true;
  ds.maxTier=5;G.setDemonSiegeTier(p,tier);
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  ok(G.enterDemonThrone(),'왕좌 입장 '+tier+'단');
  for(let i=0;i<120;i++){p.hp=p.maxhp;G.update(dt);}
  return {w:G.S.world,c:G.S.world.horde.cave};
}
{ const {w,c}=throneAt(5,4908),at={x:p.x,y:p.y},bag=()=>HordeCave.share(c,p).gear;
  const g0=bag().length;Abyss.thronePay(w,c,p,{},{weekFirst:{from:0,to:5}},at);
  const got=bag().slice(g0);
  ok(got.length===1 && got[0].special,'5단 첫 대보상 1점은 특화 '+got.map(g=>g.special||'-'));
  ok(ds.abyssSpecial5===true,'받은 표시');
  ok(G.cleanDemonSiege(JSON.parse(JSON.stringify(ds))).abyssSpecial5===true,'저장 왕복에도 남음');
  let sp=0;for(let i=0;i<30;i++){const k=bag().length;Abyss.thronePay(w,c,p,{},{weekFirst:{from:0,to:5}},at);if(bag().slice(k).some(g=>g.special))sp++;}
  ok(sp<30,'두 번째부터는 보장 없음 ('+sp+'/30은 원래 확률)');
  ok(!c.forceSpecial,'보장 깃발은 곧바로 꺼짐');
  w.horde.rings.length=0;c.abyss.runeAt=0;Abyss.tick(w,c,dt);
  ok(w.horde.rings.some(r=>r.color==='#ffd166') && w.horde.rings.some(r=>r.color==='#48e5e0'),'5단 보스 발밑 황금·청록 룬 고리'); }
{ const {w,c}=throneAt(2,4909);w.horde.rings.length=0;c.abyss.runeAt=0;Abyss.tick(w,c,dt);
  ok(!w.horde.rings.some(r=>r.color==='#8c52ff' && r.radius===1.6),'2단은 룬 고리 없음'); }
{ const gh=readFile(root+'/js/guild_hq.js'),sw=readFile(root+'/js/sim_worker.js');
  ok(/sending\.land === 'siege_camp' && abyssOf\(a\)/.test(gh) && /data-abyss=/.test(gh),'본부 보내기 카드: 공성 야영지면 심연 단 단추');
  ok(/L === 'siege_camp' && abyssTier \? \{ abyssTier \}/.test(gh),'출발할 때 task.abyssTier');
  ok(/task\.abyssTier && p\.demonSiege\?\.throne\?\.firstEver\) p\.demonSiege\.tier = /.test(sw),'작업자가 단을 맞춤');
  ok(/a\.task\.abyssTier && p\.demonSiege\?\.throne\?\.firstEver\) g\.setDemonSiegeTier/.test(gh),'보는 모험가도 맞춤'); }
print('v249h-abyss-rest 통과 · 단언 '+n+'개');
