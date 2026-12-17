// game/에서 jsc tools/v241q-iron-ridge.js -- .
// v2.41q 재의 철벽령 사냥터(28부): 화산 동쪽 검은 재 관문길로 들어가는 512칸 바깥 땅, 마왕군 무리, 깨어 있는 수 160, 수문장 강철 파성장, 흑요석 파편, 공성 야영지 열림.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
function start(){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(241);
  G.newGame('knight',null,{seed:241,selection:true});
  const p=G.S.p;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};if(p.prologue)p.prologue.done=true;return p;
}
const R=D.WORLD_REGIONS.iron_ridge,W=R.wide,B=D.IRON_RIDGE_BOSS;
const DEMON=['obsidianGuard','chainEnforcer','abyssMage','hexBellringer'],ALL=[...DEMON,'bronzeSentinel','lodestoneOrb','galeRider'];
ok(W.size===512 && W.holds.length===9 && R.levels.entry===56,'철벽령 크기·거점·레벨');
ok(D.WORLD_REGIONS.volcano.links.some(l=>l.to==='iron_ridge' && l.at) && R.links.some(l=>l.to==='volcano' && l.at),'검은 재 관문길 길목');
ok(R.outerHorde && D.HQ_GUARD.roster.iron_ridge && D.HQ_GUARD.matByRegion.iron_ridge.key==='obsidianShard' && D.LAND_MATS.obsidianShard,'물량 난전·호위대·재료');
ok(!W.ponds.length && !W.heatVents && W.pillars?.length>=10,'용암·분출구 없음(빨강 금지), 낙석 기둥 '+(W.pillars||[]).length);
ok(B.kind==='ironBreaker' && B.phases.length===3 && R.boss.def===B && B.adds[0].includes('obsidianGuard'),'수문장 정의');
ok(!/#(ff|e[0-9a-f]|d[0-9a-f])[0-4][0-9a-f][0-4][0-9a-f]/i.test(JSON.stringify(B.telegraphPalette)),'수문장 예고 색에 빨강 없음');
{ const p=start(); ok(!p.regions.iron_ridge.open,'처음엔 닫힘');
  // 잠긴 관문에 걸어 들어가면 안내 한 번, 땅은 안 바뀜
  G.dev.moveRegion('volcano',false,true,D.WORLD_REGIONS.volcano.camp);for(let i=0;i<3;i++)G.update(dt);
  const gate=D.WORLD_REGIONS.volcano.links.find(l=>l.to==='iron_ridge').at;const logN=(G.S.log||[]).length;
  [p.x,p.y]=gate;for(let i=0;i<30;i++)G.update(dt);
  const said=(G.S.log||[]).slice(logN).map(l=>l.msg||'').filter(t=>/관문이 닫혀/.test(t));
  ok(G.S.region==='volcano' && said.length===1,'잠긴 관문 안내 '+said.length+' · '+(said[0]||''));
  p.regions.iron_ridge.open=true;for(let i=0;i<30;i++)G.update(dt);
  ok(G.S.region==='iron_ridge','열린 뒤엔 걸어서 들어감'); }
// 땅: 걸을 자리, 무리, 종, 깨어 있는 수
{
  const p=start();p.regions.iron_ridge.open=true;G.dev.moveRegion('iron_ridge',false,true,R.camp);for(let i=0;i<5;i++)G.update(dt);
  ok(G.S.region==='iron_ridge','철벽령 들어감');
  const h=G.S.world.fieldHorde;
  ok(F.walkable(...R.camp) && F.walkable(...B.gate) && F.walkable(...B.arena),'야영지·수문장 자리 걸을 수 있음');
  ok(h.groups.length>300,'무리 수 '+h.groups.length);
  const kinds=new Set(h.groups.flatMap(g=>g.members.map(m=>m.kind)));
  ok(ALL.every(k=>kinds.has(k)),'종 '+[...kinds].join('/'));
  ok(!kinds.has('boneArchduke') && !kinds.has('blightBeast') && !kinds.has('cragIbex') && !kinds.has('tempestRoc'),'다음 전초용·구름마루 종은 안 나옴(28부 결정 ①)');
  for(const k of DEMON) ok(DIR8.unitActs(k),'그림 '+k);
  // 가장 붐비는 본거지 한가운데로 옮겨도 깨어 있는 수는 160 이하
  let worst=0;
  for(const hd of W.holds.filter(x=>x.tier==='hq')){ p.x=hd.at[0];p.y=hd.at[1]; for(let i=0;i<40;i++)G.update(.2); worst=Math.max(worst,h.active|0, G.S.mons.filter(m=>!m.dead && !m.canyonPillar).length); }   // 낙석 기둥(51개)은 몹 칸에 든 소품이라 뺀다
  ok(worst<=160,'깨어 있는 몹(기둥 빼고) '+worst); print('본거지 한가운데 최대 깨어 있는 몹 '+worst);
}
// v2.41r 성벽 잔해 띠·숨은 구석: 야영지에서 물 채우기로 모든 거점·표석·수문장·구석·출구에 닿고, 20칸 넘는 외딴 빈터가 없다
{
  const p=start();p.regions.iron_ridge.open=true;G.dev.moveRegion('iron_ridge',false,true,R.camp);for(let i=0;i<3;i++)G.update(dt);
  const n=W.size,seen=new Uint8Array(n*n),q=[];const go=(x,y)=>{const k=y*n+x;if(x<0||y<0||x>=n||y>=n||seen[k]||!F.walkable(x+.5,y+.5))return;seen[k]=1;q.push(k);};
  go(Math.floor(R.camp[0]),Math.floor(R.camp[1]));
  for(let i=0;i<q.length;i++){const x=q[i]%n,y=(q[i]/n)|0;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1);}
  const reach=([x,y])=>seen[Math.floor(y)*n+Math.floor(x)]===1;
  let walls=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(W.isWall(x,y))walls++;
  ok(walls>9000,'성벽 칸 '+walls);
  ok(!F.walkable(137.5,80.5) && !F.walkable(300.5,245.5) && !F.walkable(444.5,300.5) && F.walkable(444.5,330.5),'성벽은 막히고 수문 정문은 열림');
  ok(W.holds.every(h=>reach(h.at)) && W.stones.every(s=>reach(s.at)),'거점·표석 모두 닿음');
  ok(reach(B.gate) && reach(B.arena) && reach(R.links.find(l=>l.to==='siege_camp')?.at||W.east?.at||B.gate),'수문장 닿음');
  ok(W.pockets.length===4 && W.pockets.every(pk=>reach(pk.at)),'숨은 구석 4곳 닿음');
  ok(R.meadow.nests.filter(x=>x.pocket).length===4 && R.meadow.nests.every(x=>reach(x.at)),'무리 자리 전부 닿음');
  // v2.41t 숨은 구석 정예 접두사·보급 수레
  const h=G.S.world.fieldHorde, want={'북동 단층 병기고':['hard'],'보루 뒤 종탑 터':['rally'],'서남 잿더미 파편 구덩이':['frenzy'],'남동 심연 용광로 터':['storm','rally']};
  for(const [nest,aff] of Object.entries(want)){ const got=h.groups.filter(g=>g.members.some(m=>m.elite) && (g.nest===nest || g.name===nest || g.design?.nest===nest)).flatMap(g=>g.members.filter(m=>m.elite).map(m=>m.affix)).sort();
    ok(JSON.stringify(got)===JSON.stringify([...aff].sort()),nest+' 정예 '+got); }
  const carts=G.S.mons.filter(m=>m.supplyCart && !m.canyonPillar);
  ok(W.carts.length===2 && W.carts.every(c=>carts.some(m=>Math.hypot(m.x-c.at[0],m.y-c.at[1])<1.5 && m.supplyCart.red===c.red) && reach(c.at)),'보급 수레 2대 '+carts.length);
  // 외딴 빈터(걸을 수 있는데 못 닿는 덩어리) 20칸 이상 금지
  let lone=0;const seen2=new Uint8Array(seen);
  for(let k=0;k<n*n;k++){ if(seen2[k])continue;const x0=k%n,y0=(k/n)|0;if(!F.walkable(x0+.5,y0+.5))continue;
    const qq=[k];seen2[k]=1;for(let i=0;i<qq.length;i++){const x=qq[i]%n,y=(qq[i]/n)|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+a,yy=y+b,kk=yy*n+xx;if(xx<0||yy<0||xx>=n||yy>=n||seen2[kk]||!F.walkable(xx+.5,yy+.5))continue;seen2[kk]=1;qq.push(kk);}}
    if(qq.length>=20)lone=Math.max(lone,qq.length);}
  ok(!lone,'외딴 빈터 '+lone);
}
// 수문장: 세 단계·친위 증원(제 종 그대로) → 첫 처치에 흑요석 파편 5, 공성 야영지 열림
{
  const p=start(),b=B;p.regions.iron_ridge.open=true;
  G.dev.moveRegion('iron_ridge',false,true,R.camp);
  [p.x,p.y]=b.gate;for(let i=0;i<5;i++)G.update(dt);
  ok(G.S.steppeFight?.m.dungeonBoss===b && G.S.steppeFight.m.kind==='ironBreaker','파성장 보스전 시작');
  let phase=0,adds=0,addKinds=new Set();const gold=p.gold;
  for(let i=0;i<16000 && G.S.steppeFight;i++){
    p.hp=p.maxhp;if(Math.hypot(p.x-b.arena[0],p.y-b.arena[1])>6)[p.x,p.y]=[b.arena[0]+1,b.arena[1]];
    const c=G.S.steppeFight;phase=Math.max(phase,c.phase);const live=c.adds.filter(o=>!o.dead);adds=Math.max(adds,live.length);live.forEach(o=>addKinds.add(o.kind));
    if(i%30===0)F.hurtMon(c.m,Math.ceil(c.m.max*.02),{ref:p,primary:true});
    G.update(dt);
  }
  ok(!G.S.steppeFight && phase===2 && adds===5,'파성장 세 단계 '+phase+'/'+adds);
  ok(addKinds.has('obsidianGuard') && addKinds.has('abyssMage'),'친위 증원이 제 종 '+[...addKinds]);
  ok(p.regions.iron_ridge.bossFirst && p.gold-gold>=b.reward.gold && p.res.obsidianShard===5,'파성장 보상 흑요석 '+p.res.obsidianShard);
  ok(p.regions.siege_camp.open,'공성 야영지 열림');
  G.saveGame(); ok(G.loadGame() && G.S.p.res.obsidianShard===5 && G.S.p.regions.siege_camp.open,'저장 왕복');
}
print('v241q-iron-ridge 통과 · 단언 '+n+'개');
