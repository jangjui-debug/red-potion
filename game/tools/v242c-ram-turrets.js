// game/에서 jsc tools/v242c-ram-turrets.js -- .
// v2.42c 마왕성 2단계 작업 3(29부 3-2·5-2): 공성추(전진·목책 50%·철문 20%·부서지면 15초 수리·긴급 수리), 적 포대 탄막(보라, 예고 뒤 피해),
// 공성로 수에 따른 포대 침묵(1→6기, 2→4기, 3→3기), 아군 노포 2기, 포대 제압 뒤 노획 포대.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const start=(seed,routes)=>{
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  G.newGame('knight',null,{seed,selection:true});
  const p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
  for(const id of ['iron_ridge','siege_camp','basin',...routes])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  G.enterOuterSiege();return p;
};
const live=c=>c.objects.filter(o=>o.kind==='siegeTurret' && o.hp>0).length;
let p=start(4243,[]);let w=G.S.world,c=w.horde.cave;const OS=D.OUTER_SIEGE,R=OS.ram;
ok(c.outer.routes===1 && live(c)===6,'공성로 1갈래 → 포대 6기');
ok(c.outer.ram.y===R.at[1] && !c.outer.ram.down,'공성추 진지에 대기');
ok(G.siegeAction('ram') && c.outer.ram.moveAt<=w.t,'공성추 진격 단추');
p.maxhp=p.hp=1e9;[p.x,p.y]=[36,44];
// 적이 없으면 시원하게: 몹을 치워 두고 목책까지 굴린다
const clear=()=>{for(const m of w.monsters)if(!m.dead){m.dead=true;m.hp=0;}w.horde.active=0;};
let shells=0,shot=0;
for(let i=0;i<60*120 && !c.outer.gateDown;i++){clear();G.update(dt);shells=Math.max(shells,c.outer.shells.length);}
const pals=c.objects.filter(o=>o.kind==='siegePalisade');
ok(pals.every(o=>o.hp===0),'공성추가 목책 세 줄을 부숨');
ok(c.outer.gateDown && c.outer.stage===2 && G.siegeState().outer.gateBroken,'공성추가 철문까지 부숨 → 2단계·저장');
ok(shells>0,'적 포대가 예고 탄을 쏨 '+shells);
// 철문 타격 비율: 새 판에서 철문 앞에 세워 한 번
p=start(4244,[]);w=G.S.world;c=w.horde.cave;
for(const o of c.objects)if(o.kind==='siegePalisade')o.hp=0;OuterSiege.syncLocks(c);
Object.assign(c.outer.ram,{y:c.objects.find(o=>o.kind==='siegeGate').y+.9,moveAt:0,hitAt:0});
const gate=c.objects.find(o=>o.kind==='siegeGate'),g0=gate.hp;
for(let i=0;i<3;i++){clear();G.update(dt);}
ok(g0-gate.hp===Math.ceil(gate.max*R.gateRatio),'철문 한 번에 20% ('+g0+'→'+gate.hp+')');
// 부서짐·수리
c.outer.ram.hp=1;const m0=w.monsters.find(x=>!x.dead) || null;
for(let i=0;i<30;i++){ // 적 몇을 붙여 부수기
  if(!w.monsters.some(x=>!x.dead))for(let k=0;k<3;k++)CaveRooms.spawn(w,G.S.p,1,['melee'],{x:c.outer.ram.x+.5,y:c.outer.ram.y+.8});
  for(const m of w.monsters.filter(x=>!x.dead).slice(0,6)){m.x=c.outer.ram.x+.5;m.y=c.outer.ram.y+.5;}
  G.update(dt); if(c.outer.ram.down)break; }
ok(c.outer.ram.down && c.phase==='fight','공성추가 부서져도 판은 계속');
const left=c.outer.ram.repairAt-w.t;
ok(G.siegeAction('ram') && Math.abs((c.outer.ram.repairAt-w.t)-left/2)<.1,'긴급 수리 → 남은 시간 절반');
ok(!G.siegeAction('ram'),'긴급 수리 쿨');
for(let i=0;i<60*(R.repair+1) && c.outer.ram.down;i++){clear();G.update(dt);}
ok(!c.outer.ram.down && c.outer.ram.hp===c.outer.ram.max,'수리 끝 → 체력 가득');
// 노포
{ p=start(4245,[]);w=G.S.world;c=w.horde.cave;for(let i=0;i<60*4;i++)G.update(dt);
  const hurt=w.monsters.filter(m=>!m.dead && m.hp<m.max).length+w.monsters.filter(m=>m.dead).length;
  ok(hurt>0,'아군 노포가 쏨'); }
// 공성로 2·3갈래
p=start(4246,['skull_strait']);c=G.S.world.horde.cave;ok(c.outer.routes===2 && live(c)===4,'2갈래 → 포대 4기');
p=start(4247,['skull_strait','black_tide']);c=G.S.world.horde.cave;ok(c.outer.routes===3 && live(c)===3,'3갈래 → 포대 3기');
// 노획 포대: 포대 다 부수면 안마당 적에게 청록 포격
w=G.S.world;for(const o of c.objects)if(o.kind==='siegePalisade' || o.kind==='siegeGate')o.hp=0;c.outer.gateDown=true;c.outer.stage=2;
for(const o of c.objects.filter(o=>o.kind==='siegeTurret' && o.hp>0)){o.hp=0;OuterSiege.broke(w,G.S.p,o);}
ok(c.outer.turretsDown && c.outer.stage===3,'포대 제압 → 3단계');
for(let i=0;i<60*10;i++)G.update(dt);
ok(c.flashes.some(f=>f.color==='#48e5e0'),'노획 포대가 안마당에 포격');
// 빨강 없음
const reds=[...JSON.stringify(OS).matchAll(/#([0-9a-f]{6})/gi)].map(m=>m[1]).filter(h=>{const r=parseInt(h.slice(0,2),16),b=parseInt(h.slice(4,6),16);return r>180 && r>b*1.4;});
ok(!reds.length,'외성 색에 빨강 없음 '+reds.join(','));
ok(G.S.world.horde.active<=135,'상한 135 안');
print('v242c-ram-turrets 통과 · 단언 '+n+'개');
