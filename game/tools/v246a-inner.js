// game/에서 jsc tools/v246a-inner.js -- .
// v2.46a~b 마왕성 4단계(33부): 내성 저장·입장 규칙(결정 ①), 52×48 맵·잠금, 쌍둥이 봉인륜 45초 공명, 깬 날개 사슬 잔해, 쌍보스(혈맹 결계막), 보상·지름길, 공방 해금.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const I=D.DEMON_INNER;
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4601);
G.newGame('knight',null,{seed:4601,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
// 1 저장 모양
const ds=G.siegeState();
ok(ds.inner && ds.inner.bridgesOpen===false && ds.inner.firstEver===false && ds.inner.clears===0,'옛 저장 inner 기본값');
ok(!JSON.stringify(I).match(/crimson|#f[0-9a-f]00|#ff0000/i),'내성 자료에 빨강 없음');
// 2 입장 규칙
ok(!G.innerAccess().ok,'외성 철문 전 잠김');
ds.outer.gateBroken=true;
ok(G.innerAccess().ok && G.innerAccess().missing===4,'철문만 부숴도 손으로는 입장(강행 4날개)');
ok(!G.innerAccess(p,true).ok,'자동 사냥은 네 날개 전 못 들어감');
// 3 강행 돌파 판(날개 0)
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
ok(G.enterDemonInner(),'내성 입장');
let w=G.S.world,c=w.horde.cave,m=c.map;
ok(c.dungeon==='demon_inner' && m.width===52 && m.height===48 && m.cap===135 && m.shape==='inner','52×48 상한 135');
{ const W=m.width,H=m.height,saved=new Set(c.lockedTiles);c.lockedTiles.clear();
  let total=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(m.tiles[y][x]==='tfloor')total++;
  const seen=new Uint8Array(W*H),q=[];const go=(x,y)=>{const i=y*W+x;if(x<0||y<0||x>=W||y>=H||seen[i]||m.tiles[y][x]!=='tfloor')return;seen[i]=1;q.push(i);};
  go(Math.floor(m.entry[0]),Math.floor(m.entry[1]));for(let i=0;i<q.length;i++){const x=q[i]%W,y=(q[i]/W)|0;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1);}
  ok(total===q.length && total>1500,'걸을 칸 '+total+' = 닿는 칸 '+q.length);
  ok([0,1,2].every(y=>m.tiles[y].every(t=>t==='wall')) && m.tiles.every(r=>r[0]==='wall' && r[2]==='wall' && r[W-1]==='wall'),'바깥 벽 3겹');
  ok(m.tiles[27][26]==='wall','가운데 심연 협곡은 벽');
  for(const i of saved)c.lockedTiles.add(i); }
ok(!CaveRooms.open(c,11.5,22.5) && !CaveRooms.open(c,40.5,22.5) && !CaveRooms.open(c,26,13.5),'두 다리 결계·친위 대문 잠김');
for(let i=0;i<60;i++)G.update(dt);
ok(c.phase==='fight' && w.monsters.filter(x=>!x.dead).length>=20,'첫 무리 '+w.monsters.filter(x=>!x.dead).length);
ok(c.inner.missing===4 && c.objects.filter(o=>o.kind==='innerChain' && o.hp>0).length===4,'안 깬 날개 넷 → 사슬 넷 살아 있음');
p.maxhp=p.hp=1e9;
const smash=o=>{[p.x,p.y]=[o.x,o.y+1.2];let j=0;while(o.hp>0 && j++<400)CaveRooms.strike(w,p);return o.hp===0;};
const [A,B]=c.objects.filter(o=>o.kind==='innerWheel');
ok(smash(A) && A.resonating && c.inner.stage===1 && !CaveRooms.open(c,11.5,22.5),'한쪽 봉인륜 → 공명, 결계는 아직');
for(let i=0;i<(I.resonance+1)*20;i++){p.hp=p.maxhp;G.update(1/20);}
ok(A.hp===Math.ceil(I.hits.wheel*I.regrow) && !A.resonating,'45초 지나면 절반('+A.hp+')으로 되살아남');
smash(A);ok(A.resonating,'다시 공명');
ok(smash(B) && c.inner.stage===2 && CaveRooms.open(c,11.5,22.5) && CaveRooms.open(c,40.5,22.5) && G.siegeState().inner.bridgesOpen,'두 봉인륜 함께 → 두 다리 열림·지름길 저장');
const core=c.objects.find(o=>o.kind==='innerCore');
ok(InnerSanctum.blocked(c,core),'사슬 남으면 제어석 무적');
for(const o of c.objects.filter(o=>o.kind==='innerChain'))smash(o);
ok(!InnerSanctum.blocked(c,core) && smash(core) && c.inner.stage===3 && CaveRooms.open(c,26,13.5),'사슬 넷 → 제어석 → 친위 대문 열림');
const bl=w.horde.byId.get(c.inner.bosses.blade),wd=w.horde.byId.get(c.inner.bosses.ward);
ok(/발카르 100% · 모르가 100%/.test(InnerSanctum.status(c)),'상단 두 단장 체력 '+InnerSanctum.status(c));
ok(bl && wd && bl.boss && wd.boss && bl.max===Math.round(I.hp*2),'쌍보스 둘 · 강행 4날개 체력 ×2 ('+bl?.max+')');
ok(bl.d.name==='검성 발카르' && wd.d.name==='방패장 모르가','이름');
{ const h0=bl.hp;HordeTrial.hit(p,w,bl,1000,false,{},null,true);ok(Math.abs((h0-bl.hp)-1000*(1-.4))<60,'강행 감쇄 40% ('+(h0-bl.hp)+')'); }
for(let i=0;i<300;i++)G.update(dt);
ok(c.inner.warns.length>0 || c.flashes?.length>0,'예고 장판이 나옴');
HordeTrial.hit(p,w,bl,bl.hp+1e6,false,{},null,true);for(let i=0;i<5;i++)G.update(dt);
ok(c.phase!=='clear' && wd.wardHits===I.hits.ward && c.inner.rage,'발카르만 쓰러짐 → 판 계속, 모르가 결계막 '+wd.wardHits);
ok(c.objects.filter(o=>o.kind==='innerCart').length===2,'수레 둘');
{ const h0=wd.hp;HordeTrial.hit(p,w,wd,1000,false,{},null,true);ok(h0-wd.hp<1000*.35,'결계막+감쇄 ('+(h0-wd.hp)+')'); }
const crest0=p.res.royalCrest|0;
HordeTrial.hit(p,w,wd,wd.hp+1e7,false,{},null,true);for(let i=0;i<5;i++)G.update(dt);
ok(c.phase==='clear' && G.siegeState().inner.cleared && G.siegeState().inner.firstEver && G.siegeState().inner.rushBest===4,'돌파 기록·강행 4');
const sh=HordeCave.share(c,p);
ok((sh.royalCrest|0)===I.first.royalCrest && (sh.weapon|0)+(sh.armor|0)>=I.first.scroll+8,'첫 보상 휘장 '+sh.royalCrest+' 주문서 '+((sh.weapon|0)+(sh.armor|0)));
[p.x,p.y]=[m.exit.x,m.exit.y];for(let i=0;i<120 && G.S.world.horde?.cave;i++)G.update(dt);
ok(!G.S.world.horde?.cave && (p.res.royalCrest|0)>=crest0+I.first.royalCrest,'나옴 · 휘장 '+p.res.royalCrest);
// 4 네 날개를 다 깬 주 재진입 = 지름길 · 사슬 잔해
for(const k of ['north','west','east','south'])G.siegeState().wings[k]=true;
ok(G.innerAccess(p,true).ok,'네 날개 뒤 자동 사냥 입장 가능');
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
ok(G.enterDemonInner(),'재입장');
c=G.S.world.horde.cave;
ok(c.inner.shortcut && c.inner.stage===2 && Math.abs(p.y-21.5)<1,'지름길: 친위 광장 남단부터');
ok(c.objects.filter(o=>o.kind==='innerChain' && o.hp>0).length===0 && c.objects.filter(o=>o.kind==='innerTurret' && o.hp>0).length===0,'깬 날개 사슬·서쪽 포대 잔해');
ok(c.inner.missing===0,'강행 0');
// 5 주간 초기화
G.resetDemonSiege();
ok(!G.siegeState().inner.bridgesOpen && !G.siegeState().inner.cleared && G.siegeState().inner.firstEver && G.siegeState().inner.clears===1,'새 공성 선포: 이번 주만 초기화');
// 5b 의용대 500G: 혼자 서쪽에 서 있으면 동쪽 봉인륜을 두드려 깸
{ G.siegeState().outer.gateBroken=true;p.gold=600;
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  ok(G.enterDemonInner(),'새 주 입장');const c2=G.S.world.horde.cave;for(let i=0;i<30;i++)G.update(dt);
  ok(c2.inner.stage===1,'새 공성 뒤 1구간부터');
  [p.x,p.y]=[11.5,36];
  ok(G.siegeAction('militia') && p.gold===100 && c2.inner.militia.side==='east','의용대 500G · 동쪽 다리');
  ok(!G.siegeAction('militia'),'이미 나와 있으면 또 못 부름');
  const B2=c2.objects.find(o=>o.kind==='innerWheel' && o.side==='east');
  for(let i=0;i<20*30 && B2.hp>0;i++){p.hp=p.maxhp;G.update(1/20);}
  ok(B2.hp===0 && B2.resonating,'의용대가 동쪽 봉인륜을 깸 → 공명');
  [p.x,p.y]=[c2.map.exit.x,c2.map.exit.y];c2.phase='clear';c2.inner.done=true;for(let i=0;i<120 && G.S.world.horde?.cave;i++)G.update(dt); }
// 6 공방 해금
ok(D.HQ_WORKSHOP.recipes.some(r=>r.id==='raid_demon_inner' && r.cost.royalCrest),'공방 내성 ★ 제작식');
print('v246a-inner 통과 · 단언 '+n+'개');
