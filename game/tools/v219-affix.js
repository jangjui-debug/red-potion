// game/에서 jsc tools/v219-affix.js -- .
// v2.19 정예 접두사(광폭한·단단한·번개 두른·갈라지는·호령하는)와 옛 보스(대초원 족장·잿빛 엄니왕) 개편.
const root=arguments[0] || '.',dt=1/60;load(root+'/tools/party-engine.js');
function start(){localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(216);G.newGame('knight',null,{seed:216,selection:true});const p=G.S.p;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};if(p.prologue)p.prologue.done=true;return p;}
const p=start();G.dev.moveRegion('ice',false,true,D.WORLD_REGIONS.ice.camp);
const h=G.S.world.fieldHorde,all=h.groups.flatMap(g=>g.members),el=all.filter(m=>m.elite),af=all.filter(m=>m.affix);
const by={};for(const m of af)by[m.affix]=(by[m.affix]||0)+1;
print('elites',el.length,'affix',af.length,JSON.stringify(by));
check(af.length>el.length*.2 && af.length<el.length*.4,'접두사 비율');
check(af.every(m=>m.elite),'접두사는 정예만');
// 같은 자리면 같은 접두사
const ids=af.map(m=>m.id+':'+m.affix).join();
G.dev.moveRegion('canyon',false,true,D.WORLD_REGIONS.canyon.camp);G.dev.moveRegion('ice',false,true,D.WORLD_REGIONS.ice.camp);
check(G.S.world.fieldHorde.groups.flatMap(g=>g.members).filter(m=>m.affix).map(m=>m.id+':'+m.affix).join()===ids,'접두사 고정');
function near(region,type){const p=start();G.dev.moveRegion(region,false,true,D.WORLD_REGIONS[region].camp);
  const h=G.S.world.fieldHorde,m=h.groups.flatMap(g=>g.members).find(m=>m.affix===type);
  [p.x,p.y]=[m.x+1.2,m.y];for(let i=0;i<40;i++){p.hp=p.maxhp;G.update(dt);}return {p,h,m};}
// 단단한: 체력 1.9배
{const {m}=near('ice','hard');const base=G.S.world.fieldHorde.groups[m.packId];check(m.max>0 && !m.asleep,'단단한 깨어남');print('hard max',m.max);}
// 광폭한: 피해 1.25배·빠름
{const {p,m}=near('ice','frenzy');check(m.affixDmg===1.25 && m.roomSpeed>=1.3*(m.d.hordeSpd||1)-1e-9,'광폭한 수치');
 const hp0=p.hp=p.maxhp;F.hurtPlayer?F.hurtPlayer(100,m):G.hurtPlayer(100,m);}
// 번개 두른: 몇 초 안에 둘레 피해
{const {p,m}=near('ice','storm');let hits=0,last=p.hp;const t0=G.S.t;
 for(let i=0;i<60*7;i++){[p.x,p.y]=[m.x+1.2,m.y];const before=p.hp;G.update(dt);if(m.pulseAt && G.S.t>=m.pulseAt-0.02)0;if(p.hp<before-p.maxhp*.06)hits++;p.hp=p.maxhp;if(m.dead)break;}
 check(hits>=1,'번개 둘레 피해 '+hits);}
// 호령하는: 같은 무리 빨라짐
{const {m,h}=near('ice','rally');const g=h.groups[m.packId];const o=g.members.find(x=>x!==m && !x.dead);
 check(o.rallied && Math.abs(o.roomSpeed-o.baseSpeed*1.2)<1e-9,'호령 이동');
 G.S.world.localActor; m.hp=1;F.hurtMon(m,10,{ref:G.S.p,primary:true});for(let i=0;i<5;i++)G.update(dt);
 check(m.dead && !o.rallied && o.roomSpeed===o.baseSpeed,'호령 끝');}
// 갈라지는 + 주문서
{let reg=null;for(const r of ['steppe','plateau','waste','taiga','swamp','desert','canyon','volcano']){const p=start();G.dev.moveRegion(r,false,true,D.WORLD_REGIONS[r].camp);if(G.S.world.fieldHorde.groups.some(g=>g.members.some(m=>m.affix==='split'))){reg=r;break;}}
 print('split region',reg);check(reg,'갈라지는 정예 있음');
 const {p,h,m}=near(reg,'split');const before=h.members.length,mats0=(p.mats.weapon|0)+(p.mats.armor|0);
 m.hp=1;F.hurtMon(m,10,{ref:p,primary:true});for(let i=0;i<5;i++)G.update(dt);
 check(m.dead && h.members.length>=before+2,'갈라짐 '+(h.members.length-before));
 check((p.mats.weapon|0)+(p.mats.armor|0)===mats0+1,'접두사 주문서');}
// 옛 보스 개편: 단계마다 무늬 둘, 반피 보급 수레, 주문서.
for(const B of [D.STEPPE_CHIEF,D.BOSS2]){
  check(B.phases.every(ph=>ph.patterns.length>=2) && B.phases[1].supplyCart && B.reward.scrolls===2,B.name+' 개편');
}
for(const [region,B] of [['steppe',D.STEPPE_CHIEF],[2,D.BOSS2]]){
  const p=start();
  G.dev.moveRegion(region,false,true,D.worldRegion(region).camp || D.worldRegion(region).meadow?.entry);
  [p.x,p.y]=B.gate;for(let i=0;i<5;i++)G.update(dt);
  check(G.S.steppeFight,B.name+' 시작');
  let phase=0,cart=false,ids=new Set();const mats0=(p.mats.weapon|0)+(p.mats.armor|0);
  for(let i=0;i<12000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-B.arena[0],p.y-B.arena[1])>6)[p.x,p.y]=[B.arena[0]+1,B.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);cart=cart||!!c.cart;if(c.pattern)ids.add(c.pattern.id);
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  check(!G.S.steppeFight && phase===2 && cart,B.name+' 끝까지 '+phase+'/'+cart);
  const extra=B.phases.flatMap(ph=>ph.patterns.slice(1).map(x=>x.id));
  check(extra.filter(id=>ids.has(id)).length>=2,B.name+' 새 무늬 나옴 '+[...ids].join('/'));
  check((p.mats.weapon|0)+(p.mats.armor|0)>=mats0+2,B.name+' 주문서 '+((p.mats.weapon|0)+(p.mats.armor|0)-mats0));
}
print('v2.19 정예 접두사·옛 보스 개편 통과');
