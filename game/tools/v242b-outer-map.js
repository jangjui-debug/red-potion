// game/에서 jsc tools/v242b-outer-map.js -- .
// v2.42b 마왕성 2단계 작업 2(29부 2·3절): 외성 공성 마당 72×48, 통짜 벽·고립 0칸·좁은 틈 없음, 목책·철문·결계 잠금, 4단계 흐름, 같은 주 단축 토벌.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4242);
G.newGame('knight',null,{seed:4242,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
ok(G.enterOuterSiege(),'외성 입장');
const w=G.S.world,c=w.horde.cave,m=c.map,OS=D.OUTER_SIEGE;
ok(m.width===72 && m.height===48 && m.cap===135 && m.shape==='siege','72×48 · 상한 135');
// 고립 0칸(잠금 없이)
{ const saved=new Set(c.lockedTiles);c.lockedTiles.clear();
  let total=0;for(let y=0;y<48;y++)for(let x=0;x<72;x++)if(m.tiles[y][x]==='tfloor')total++;
  const seen=new Uint8Array(72*48),q=[];const go=(x,y)=>{const k=y*72+x;if(x<0||y<0||x>=72||y>=48||seen[k]||m.tiles[y][x]!=='tfloor')return;seen[k]=1;q.push(k);};
  go(36,43);for(let i=0;i<q.length;i++){const x=q[i]%72,y=(q[i]/72)|0;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1);}
  ok(total===q.length && total>2000,'걸을 수 있는 '+total+'칸 = 닿는 '+q.length+'칸(고립 0)');
  // 좁은 틈: 걸을 수 있는 칸마다 가로나 세로로 3칸 이상 트임
  let narrow=0;for(let y=3;y<46;y++)for(let x=4;x<68;x++){if(m.tiles[y][x]!=='tfloor')continue;const run=(dx,dy)=>{let k=1;for(const s of [1,-1]){let i=1;while(m.tiles[y+dy*s*i]?.[x+dx*s*i]==='tfloor'){k++;i++;}}return k;};if(run(1,0)<3 && run(0,1)<3)narrow++;}
  ok(narrow===0,'두 칸 이하 좁은 틈 '+narrow);
  for(const k of saved)c.lockedTiles.add(k); }
ok(m.tiles[0].every(t=>t==='wall') && m.tiles[47].every(t=>t==='wall') && m.tiles.every(r=>r[0]==='wall' && r[71]==='wall'),'바깥 통짜 벽');
// 잠금
ok(!CaveRooms.open(c,36,19.5) && !CaveRooms.open(c,36,34.5) && CaveRooms.open(c,12,34.5),'철문·목책 잠김, 옆 공터는 열림');
ok(!CaveRooms.open(c,25.5,15.5) && !CaveRooms.open(c,36,14.5),'안마당 결계(계단 포함) 잠김');
for(let i=0;i<60;i++)G.update(dt);
ok(c.phase==='fight' && w.monsters.filter(x=>!x.dead).length>=20,'첫 무리 '+w.monsters.filter(x=>!x.dead).length);
ok(/목책 3줄/.test(OuterSiege.status(c)),'목표 줄 '+OuterSiege.status(c));
const gate=c.objects.find(o=>o.kind==='siegeGate');
ok(OuterSiege.blocked(c,gate),'목책 남으면 철문 안 맞음');
p.maxhp=p.hp=1e9;
const smash=(o)=>{[p.x,p.y]=[o.x,o.y+1.2];let k=0;while(o.hp>0 && k++<400){CaveRooms.strike(w,p);}return o.hp===0;};
for(const o of c.objects.filter(o=>o.kind==='siegePalisade'))smash(o);
ok(CaveRooms.open(c,36,34.5) && CaveRooms.open(c,36,24.5),'목책 부수면 가운데 길 열림');
ok(!OuterSiege.blocked(c,gate) && smash(gate),'철문 부숨');
ok(c.outer.stage===2 && CaveRooms.open(c,36,19.5) && G.siegeState().outer.gateBroken===true,'2단계 · 철문 통로 열림 · 저장 표시');
ok(!CaveRooms.open(c,36,14.5),'포대 전엔 안마당 잠김');
{ const turret=c.objects.find(o=>o.kind==='siegeTurret');
  // 걸어서 포대까지 길이 있음(잠금 반영)
  const seen=new Uint8Array(72*48),q=[];const go=(x,y)=>{const k=y*72+x;if(x<0||y<0||x>=72||y>=48||seen[k]||!CaveRooms.open(c,x+.5,y+.5))return;seen[k]=1;q.push(k);};
  go(36,43);for(let i=0;i<q.length;i++){const x=q[i]%72,y=(q[i]/72)|0;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1);}
  ok(OS.turrets.every(([x,y])=>seen[Math.floor(y)*72+Math.floor(x)]),'진입점에서 포대 6기 모두 걸어서 닿음'); }
for(const o of c.objects.filter(o=>o.kind==='siegeTurret'))smash(o);
ok(c.outer.stage===3 && CaveRooms.open(c,36,14.5) && CaveRooms.open(c,25.5,15.5) && G.siegeState().outer.turretsDown,'3단계 · 안마당 열림');
for(let i=0;i<60*8;i++)G.update(dt);
ok(w.monsters.some(x=>!x.dead && x.outerWave===3),'증원문에서 적이 나옴');
for(const o of c.objects.filter(o=>o.kind==='siegePillar'))smash(o);
for(let i=0;i<10;i++)G.update(dt);
const boss=w.monsters.find(x=>x.boss && !x.dead);
ok(c.outer.stage===4 && boss && boss.dungeonBoss.name==='수문장 철갑 집행관' && c.fight,'4단계 · 문지기 군단장 '+(boss&&boss.kind));
const wedge0=p.res.siegeWedge|0;
HordeTrial.hit(p,w,boss,boss.hp+1,false,{},null,true);
for(let i=0;i<30;i++)G.update(dt);
ok(c.phase==='clear' && G.siegeState().outer.cleared && G.siegeState().outer.firstEver && G.siegeState().outer.clears===1,'군단장 처치 → 이번 주 토벌·첫 돌파');
[p.x,p.y]=[OS.exit[0],OS.exit[1]+.4];for(let i=0;i<120 && w.horde?.cave;i++)G.update(dt);
ok(!w.horde?.cave && (p.res.siegeWedge|0)>=wedge0+5,'나오면 쐐기 정산 '+wedge0+'→'+(p.res.siegeWedge|0));
// 같은 주 다시: 3단계부터
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
ok(G.enterOuterSiege() && G.S.world.horde.cave.outer.stage===3 && CaveRooms.open(G.S.world.horde.cave,36,19.5),'같은 주 다시 → 단축 토벌(3단계)');
print('v242b-outer-map 통과 · 단언 '+n+'개');
