// game/에서 jsc tools/v244b-wing-maps.js -- .
// v2.44b 마왕성 3단계 작업 2(31부 2절): 네 날개 맵(56×44·60×44·56×44·58×42), 통짜 벽·고립 0·좁은 틈 0, 봉인/단상 잠금, 3구간 흐름, 지름길, 보상.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4402);
G.newGame('knight',null,{seed:4402,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
const SIZE={north:[56,44],west:[60,44],east:[56,44],south:[58,42]};
ok(G.wingAccess('east').ok===false,'정문 전 잠김');
G.siegeState().outer.gateBroken=true;
for(const k of ['north','west','east','south']){
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  ok(G.enterDemonWing(k),k+' 입장');
  const w=G.S.world,c=w.horde.cave,m=c.map,[W,H]=SIZE[k];
  ok(c.dungeon==='demon_wing_'+k && m.width===W && m.height===H && m.cap===135 && m.shape==='wing',k+' '+W+'×'+H+' 상한 135');
  ok(W+H>=100,k+' 통짜 바닥 캔버스 안 만듦(가로+세로 '+(W+H)+')');
  const saved=new Set(c.lockedTiles);c.lockedTiles.clear();
  let total=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(m.tiles[y][x]==='tfloor')total++;
  const seen=new Uint8Array(W*H),q=[];const go=(x,y)=>{const i=y*W+x;if(x<0||y<0||x>=W||y>=H||seen[i]||m.tiles[y][x]!=='tfloor')return;seen[i]=1;q.push(i);};
  go(Math.floor(m.entry[0]),Math.floor(m.entry[1]));for(let i=0;i<q.length;i++){const x=q[i]%W,y=(q[i]/W)|0;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1);}
  ok(total===q.length && total>1500,k+' 걸을 칸 '+total+' = 닿는 칸 '+q.length);
  let narrow=0;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(m.tiles[y][x]!=='tfloor')continue;const run=(dx,dy)=>{let r=1;for(const s of [1,-1]){let i=1;while(m.tiles[y+dy*s*i]?.[x+dx*s*i]==='tfloor'){r++;i++;}}return r;};if(run(1,0)<3 && run(0,1)<3)narrow++;}
  ok(narrow===0,k+' 두 칸 이하 틈 '+narrow);
  ok([0,1,2].every(y=>m.tiles[y].every(t=>t==='wall')) && m.tiles.every(r=>r[0]==='wall' && r[2]==='wall' && r[W-1]==='wall'),k+' 바깥 벽 3겹');
  for(const i of saved)c.lockedTiles.add(i);
  const WM=D.DEMON_WING_MAPS[k],cx=W/2;
  ok(!CaveRooms.open(c,cx,WM.seal+.5) && !CaveRooms.open(c,9.5,WM.seal+.5) && !CaveRooms.open(c,cx,15.5),k+' 봉인·보조문·단상 잠김');
  for(let i=0;i<60;i++)G.update(dt);
  ok(c.phase==='fight' && w.monsters.filter(x=>!x.dead).length>=20,k+' 첫 무리 '+w.monsters.filter(x=>!x.dead).length);
  ok(/1구간/.test(DemonWings.status(c)),k+' 상태 '+DemonWings.status(c));
  p.maxhp=p.hp=1e9;
  const relic=c.objects.find(o=>o.relic);
  ok(DemonWings.blocked(c,relic),k+' 봉인 전엔 기믹 안 맞음');
  const smash=o=>{[p.x,p.y]=[o.x,o.y+1.2];let j=0;while(o.hp>0 && j++<400)CaveRooms.strike(w,p);return o.hp===0;};
  ok(smash(c.objects.find(o=>o.kind==='wingSeal')) && c.wing.stage===2 && CaveRooms.open(c,cx,WM.seal+.5) && CaveRooms.open(c,9.5,WM.seal+.5),k+' 봉인 기둥 부숨 → 2구간·길 열림');
  ok(!CaveRooms.open(c,cx,15.5),k+' 기믹 전엔 단상 잠김');
  for(const o of c.objects.filter(o=>o.relic))smash(o);
  ok(c.wing.stage===3 && CaveRooms.open(c,cx,15.5) && c.bossId!=null,k+' 기믹 다 부숨 → 단상 열림·군단장');
  const boss=w.horde.byId.get(c.bossId);
  ok(boss && boss.max===WM.hp && boss.dungeonBoss.name===D.DEMON_WINGS[k].bossName,k+' 군단장 '+boss?.dungeonBoss?.name+' 체력 '+boss?.max);
  const before={seal:p.res.legionSeal|0};
  HordeTrial.hit(p,w,boss,boss.hp-boss.max*.5,false,{},null,true);for(let i=0;i<5;i++)G.update(dt);
  ok(c.objects.filter(o=>o.kind==='wingCart').length===2,k+' 보급 수레 둘');
  HordeTrial.hit(p,w,boss,boss.hp+1,false,{},null,true);for(let i=0;i<5;i++)G.update(dt);
  ok(c.phase==='clear' && G.siegeState().wings[k] && G.siegeState().wingFirst[k],k+' 정복 기록');
  const share=HordeCave.share(c,p);
  ok((share.legionSeal|0)>=4 && (share.obsidianShard|0)>=6,k+' 인장 '+share.legionSeal+' 흑요석 '+share.obsidianShard);
  [p.x,p.y]=[m.exit.x,m.exit.y];for(let i=0;i<120 && G.S.world.horde?.cave;i++)G.update(dt);
  ok(!G.S.world.horde?.cave,k+' 출구로 나옴');
}
ok(G.siegeState().allWingsBonus===true,'네 날개 완주 보너스');
ok((p.res.legionSeal|0)>=20,'인장 창고/가방 '+p.res.legionSeal);
// 같은 주 재진입 = 지름길
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
ok(G.enterDemonWing('north'),'북쪽 재진입');
{ const c=G.S.world.horde.cave;ok(c.wing.shortcut && c.wing.stage===2 && Math.abs(p.y-c.map.shortcut.y)<1,'지름길: 2구간부터·단축 입구');
  const r=c.objects.find(o=>o.relic);ok(r.max===Math.ceil(14*.5),'지름길 기믹 50%');
  [p.x,p.y]=[c.map.exit.x,c.map.exit.y]; }
print('v244b-wing-maps '+n+' ok');
