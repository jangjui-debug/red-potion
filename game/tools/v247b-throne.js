// game/에서 jsc tools/v247b-throne.js -- .
// v2.47b~c 마왕성 5단계(35부): 44×44 왕좌 맵·출구 잠금, 마왕 field32 그림, 1→2형태 제자리 변신(45%), 강행 감쇄, 페이즈·수레·과부하, 처치 보상 먼저 확정, 왕좌 핵 파쇄.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const T=D.DEMON_THRONE;
load(root+'/js/art_dir_astra_file_meta.js');const META=window.DIR_ASTRA_META;
ok(META.fdemonKingP1?.file==='field32.png' && META.fdemonKingP2?.file==='field32.png' && Object.keys(META.fdemonKingP1.acts).length===5,'마왕 1·2형태 field32 5동작');
ok(D.MONSTERS.demonKing && D.MONSTERS.demonKingP2 && D.MONSTERS.demonKingP2.atk>D.MONSTERS.demonKing.atk,'마왕 두 형태 자료');
ok(!JSON.stringify(DemonThrone.P).match(/#f[0-9a-f]00|#ff0000|crimson|'fire'/i),'예고 색에 빨강 없음');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4702);
G.newGame('knight',null,{seed:4702,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
const ds=G.siegeState();ds.outer.gateBroken=true;ds.inner.cleared=true;ds.wings.north=true;ds.wings.east=true;   // 강행 2날개(서·남 안 깸)
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
ok(G.enterDemonThrone(),'왕좌 입장');
let w=G.S.world,c=w.horde.cave,m=c.map;
ok(c.dungeon==='demon_throne' && m.width===44 && m.height===44 && m.cap===120 && m.shape==='throne','44×44 상한 120');
{ const W=m.width,H=m.height,saved=new Set(c.lockedTiles);c.lockedTiles.clear();
  let total=0,wall=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(m.tiles[y][x]==='tfloor')total++;else wall++;}
  const seen=new Uint8Array(W*H),q=[];const go=(x,y)=>{const i=y*W+x;if(x<0||y<0||x>=W||y>=H||seen[i]||m.tiles[y][x]!=='tfloor')return;seen[i]=1;q.push(i);};
  go(Math.floor(m.entry[0]),Math.floor(m.entry[1]));for(let i=0;i<q.length;i++){const x=q[i]%W,y=(q[i]/W)|0;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1);}
  ok(total===1300 && wall===636 && q.length===total,'바닥 1,300 · 벽 636 · 모두 닿음('+q.length+')');
  for(const i of saved)c.lockedTiles.add(i); }
ok(!CaveRooms.open(c,22,3.8),'북쪽 출구 잠김');
for(let i=0;i<120;i++)G.update(dt);
const king=w.horde.byId.get(c.throne.kingId);
ok(king && king.kind==='demonKing' && king.boss && king.throneBoss,'1.5초 뒤 마왕 등장');
ok(king.max===Math.round(T.hp*1.5) && c.throne.missing===2,'강행 2날개 체력 ×1.5 ('+king.max+')');
ok(w.monsters.filter(x=>!x.dead).length>=25 && w.horde.active<=m.cap,'개막 친위대 '+w.monsters.filter(x=>!x.dead).length);
const core=c.objects.find(o=>o.kind==='throneCore');ok(core && DemonThrone.blocked(c,core),'마왕 살아 있으면 왕좌 핵 무적');
p.maxhp=p.hp=1e9;
{ const h0=king.hp;HordeTrial.hit(p,w,king,1000,false,{},null,true);ok(Math.abs((h0-king.hp)-1000*(1-.2))<60,'강행 2날개 감쇄 20% ('+(h0-king.hp)+')'); }
// 75% → 수레 둘
king.hp=Math.round(king.max*.74);for(let i=0;i<10;i++){p.hp=p.maxhp;G.update(dt);}
ok(c.throne.phase===1 && c.objects.filter(o=>o.kind==='throneCart').length===2,'75% → 2페이즈 · 보급 수레 둘');
ok(c.objects.find(o=>o.kind==='throneCart').hp===T.hits.cart,'서쪽 안 깸 → 수레 10타');
// 45% 변신(한 방에 깊게 쳐도 45%에서 멈춤)
const id0=king.id;HordeTrial.hit(p,w,king,king.max*.6,false,{},null,true);
ok(king.kind==='demonKingP2' && king.id===id0 && !king.dead && Math.abs(king.hp/king.max-T.morphAt)<.01,'45%에서 같은 몹이 2형태로 ('+(king.hp/king.max).toFixed(3)+')');
ok(c.objects.filter(o=>o.kind==='throneCart').length===4,'변신 → 수레 둘 더');
{ const h0=king.hp;HordeTrial.hit(p,w,king,1000,false,{},null,true);ok(h0-king.hp<1000*.8*.4,'변신 1.2초 동안 70% 감쇄 ('+(h0-king.hp)+')'); }
for(let i=0;i<90;i++){p.hp=p.maxhp;G.update(dt);}
{ const h0=king.hp;HordeTrial.hit(p,w,king,1000,false,{},null,true);ok(Math.abs((h0-king.hp)-1000*.8*T.p2Taken)<60,'2형태 약점 ×1.25 ('+(h0-king.hp)+')'); }
// 예고가 나오고 빨강이 없음
for(let i=0;i<600;i++){p.hp=p.maxhp;G.update(dt);}
ok(c.flashes.some(f=>/#8c52ff|#48e5e0|#ffd166/.test(f.color)),'예고 장판이 터짐');
ok(c.throne.phase===2,'3페이즈');
// 15% → 과부하 + 최후 친위대
king.hp=Math.round(king.max*.14);for(let i=0;i<30;i++){p.hp=p.maxhp;G.update(dt);}
ok(c.throne.phase===3 && c.throne.lastWave && w.horde.active<=m.cap,'15% → 과부하·최후 친위대 (활성 '+w.horde.active+')');
ok(/2형태 \d+% · 4페이즈 · 과부하/.test(DemonThrone.status(c)),'상단 '+DemonThrone.status(c));
// 처치 → 보상 먼저 확정, 판은 계속
const gold0=c.shares[p.id]?.gold||0,core0=p.res.abyssCore|0,carry0=G.carryMax(p);
HordeTrial.hit(p,w,king,king.hp+1e6,false,{},null,true);for(let i=0;i<5;i++)G.update(dt);
const sh=c.shares[p.id];
ok(c.throne.stage===2 && c.phase!=='clear' && !DemonThrone.blocked(c,core),'마왕 처치 → 판 계속 · 왕좌 핵 풀림');
ok(sh.abyssCore===T.first.abyssCore && sh.royalCrest===T.first.royalCrest && sh.obsidianShard===T.first.shard && sh.ash>=T.first.ash,'첫 토벌 재료 보따리에 확정');
ok((sh.weapon||0)+(sh.armor||0)>=T.first.scroll+2*T.missing.scrollFirst,'주문서 10+3×2 ('+((sh.weapon||0)+(sh.armor||0))+')');
ok(sh.gear.length>=T.first.gear && sh.gear.every(g=>(g.tier|0)===7),'7티어 장비 '+sh.gear.length+'점');
ok(G.siegeState().throne.cleared && G.siegeState().throne.firstEver && G.carryMax(p)===carry0+T.carry,'첫 토벌 저장 · 무게 +10');
ok(w.monsters.filter(x=>!x.dead).length===0,'잔당 정리');
// 왕좌 핵 파쇄 → 출구
[p.x,p.y]=[core.x,core.y+1.2];let j=0;while(core.hp>0 && j++<200)CaveRooms.strike(w,p);
ok(core.hp===0 && c.phase==='clear' && CaveRooms.open(c,22,3.8),'왕좌 핵 12타 → 출구 열림');
ok(sh.gold>=gold0+T.first.gold+T.coreGold,'금 3,200 + 300');
print('v247b-throne 통과 · 단언 '+n+'개');
