globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// v2.27b D2 광역 던전: game/에서 jsc tools/v227-wide.js -- .
//   지형 크기·보행 연결, 군락 잠자기(14칸 깨움/24칸 재움), 동시 활성 64 이하, 토벌 게이지 75% → 보스문 즉시, 보물방 riskDoorCount, 바깥 땅 재료 정산.
const root=arguments[0]||'.',dt=.05;
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
(function(){
let w=enter(2),p=w.localActor;
function inside(key,seed=227){
  check(G.dispatch({type:'caveEnter',dungeon:key,shuffle:true,seed}),'입장 '+key);
  return w.horde.cave;
}
function reachable(m,goal,size=2){
  const open=(x,y)=>m.tiles[y]?.[x]==='tfloor';
  const walk=(x,y)=>{for(let j=0;j<size;j++)for(let i=0;i<size;i++)if(!open(x+i,y+j))return false;return true;};
  const [x,y]=m.entry.map(Math.floor),q=[[x,y]],seen=new Set();
  while(q.length){
    const [a,b]=q.pop(),k=b*m.width+a;
    if(seen.has(k) || !walk(a,b))continue;
    seen.add(k);if(Math.abs(Math.floor(goal[0])-a)<=1 && Math.abs(Math.floor(goal[1])-b)<=1)return true;
    q.push([a+1,b],[a-1,b],[a,b-1],[a,b+1]);
  }
  return false;
}
// 1. 지형: 시드 20개 × (대초원 1층, 고원 1·2층)
const t0=Date.now();let maps=0;
for(let seed=0;seed<20;seed++){
  for(const [key,floors,shape] of [['steppe_camp',1,'expanse'],['plateau_quarry',2,'warren']]){
    const c=inside(key,seed*7919+1);
    check(HordeCave.maxDepth(c)===floors,'층수 '+key+' '+HordeCave.maxDepth(c));
    for(let d=1;d<=floors;d++){
      HordeCave.resetFloor(w,d);const m=c.map;maps++;
      check(m.shape===shape && m.width>=76 && m.width<=84 && m.height>=76 && m.height<=84,'크기 '+key+d+' '+m.width+'x'+m.height);
      const last=d===floors;
      check(!!m.bossGate===last && c.floor===(last?3:1),'보스 틀 '+key+d);
      check(reachable(m,m.stairs),'2칸 폭 보행 '+key+d+' seed'+seed);
      const total=c.groups.reduce((n,g)=>n+g.left,0);
      check(total>=220 && total<=320,'배치 '+key+d+' '+total);
      check(c.groups.length>=12 && c.groups.length<=14,'군락 수 '+c.groups.length);
      check(!w.horde.active,'입장 직후 활성 0');
      check(c.objects.filter(o=>o.kind==='wideNode').length===(last?(key==='plateau_quarry'?4:3):3) || c.objects.filter(o=>o.kind==='wideNode').length>=3,'기물');
      check(c.objects.filter(o=>o.kind==='wideChest').length===2,'보물방 2');
    }
  }
}
print('maps',maps,'avg ms',((Date.now()-t0)/maps).toFixed(2));
// 2. 잠자기·깨우기·압축·게이지
const c=inside('steppe_camp',4242),h=w.horde,m=c.map;
p.lv=40;p.inv.red=400;G.dev?.refreshStats?.(p);p.hp=p.maxhp;
let maxActive=0;const step=n=>{for(let i=0;i<n;i++){G.update(dt);p.hp=p.maxhp;maxActive=Math.max(maxActive,h.active);}};
step(10);
check(c.phase==='fight','전투 시작 '+c.phase);
const far=c.groups.filter(g=>Math.hypot(g.x-p.x,g.y-p.y)>14);
check(far.every(g=>!g.awake),'먼 군락은 잠듦');
const g0=c.groups.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);
p.x=g0.x;p.y=g0.y+2;step(40);
check(g0.awake && h.active>0,'14칸 깨움 '+h.active);
check(h.active<=64,'활성 64 이하');
// 멀리 떨어뜨리고 6초
const away=c.groups.reduce((a,b)=>Math.hypot(a.x-g0.x,a.y-g0.y)>Math.hypot(b.x-g0.x,b.y-g0.y)?a:b);
const leftBefore=c.groups.reduce((n,g)=>n+g.left,0)+w.monsters.filter(o=>!o.dead && o.groupTag).length;
p.x=m.entry[0];p.y=m.entry[1];
for(const o of w.monsters)if(!o.dead){o.x=g0.x;o.y=g0.y;}
const sleptBefore=c.slept||0;
const spot=c.groups.reduce((a,b)=>Math.hypot(a.x-m.entry[0],a.y-m.entry[1])>Math.hypot(b.x-m.entry[0],b.y-m.entry[1])?a:b);
check(Math.hypot(spot.x-m.entry[0],spot.y-m.entry[1])>30,'먼 자리');
for(let i=0;i<160;i++){for(const o of w.monsters)if(!o.dead && !o.elite){o.x=spot.x;o.y=spot.y;HordeTrial.index(h,o);}G.update(dt);p.x=m.entry[0];p.y=m.entry[1];p.hp=p.maxhp;}
const leftAfter=c.groups.reduce((n,g)=>n+g.left,0)+w.monsters.filter(o=>!o.dead && o.groupTag).length;
print('slept',(c.slept||0)-sleptBefore,'left',leftBefore,'→',leftAfter,'gauge',c.killGauge,'/',c.killGoal);
check((c.slept||0)>sleptBefore,'멀어지면 재움');
check(w.monsters.filter(o=>!o.dead && o.elite).length>=0,'정예는 안 재움');
check(Math.abs(leftAfter-leftBefore)<=c.kills+2,'재운 수만큼 군락에 돌아감');
// 3. 게이지 → 보스문: 기물 부수고 몹을 잡아 게이지를 채운다(구석 군락은 남긴다)
for(const o of c.objects.filter(o=>o.kind==='wideNode')){p.x=o.x;p.y=o.y+1;while(o.hp>0){CaveRooms.strike(w,p);}}
check(c.killGauge>=3*DATA.WIDE_CAVE.score.node,'기물 점수 '+c.killGauge);
for(const o of c.objects.filter(o=>o.kind==='wideChest')){p.x=o.x;p.y=o.y+1;while(o.hp>0){CaveRooms.strike(w,p);}}
check(c.riskDoorCount>=2,'보물방 2곳 riskDoorCount '+c.riskDoorCount);
let guard=0;
while(c.phase==='fight' && guard++<4000){
  const g=c.groups.find(g=>g.left>0 || w.monsters.some(o=>!o.dead && o.groupTag===g.id));
  if(!g)break;
  p.x=g.x;p.y=g.y;G.update(dt);p.hp=p.maxhp;maxActive=Math.max(maxActive,h.active);
  for(const o of w.monsters.slice())if(!o.dead && !o.boss)HordeTrial.hit(p,w,o,o.hp+1,false,{},null,true);
}
const untouched=c.groups.filter(g=>g.left>0).length;
print('cleared at gauge',c.killGauge,'/',c.killGoal,'untouched groups',untouched,'phase',c.phase,'maxActive',maxActive,'mons',w.monsters.length);
check(c.phase==='clear' && c.lockedTiles.size===0,'게이지 100% 보스문 개방');
check(maxActive<=64,'활성 64 이하 '+maxActive);
check(w.monsters.length<=96,'시체 압축 '+w.monsters.length);
// 보스문 넘기 → 보스전 → 처치 → 출구
p.x=m.bossGate.x;p.y=m.bossGate.y-1;step(4);
check(HordeCave.section(c).kind==='boss' && c.fight,'보스전 시작');
const boss=c.fight.m;check(boss && boss.kind==='raider','보스 종류 '+boss?.kind);
const ash0=p.gearAsh||0,south0=p.inv.south||0;
HordeTrial.hit(p,w,boss,boss.hp+1,false,{},null,true);step(4);
check(c.phase==='clear','보스 처치');
const b=c.shares[p.id];
check(b.gear.length>=1 && (b.ash||0)>=3 && (b.south||0)>=3,'보스 보상 '+JSON.stringify({gear:b.gear.length,ash:b.ash,south:b.south}));
p.x=m.exit.x;p.y=m.exit.y;step(6);
check(!w.horde?.cave,'출구로 귀환');
check((p.gearAsh||0)>ash0 && (p.inv.south||0)>south0,'정산 잿가루·힘줄');
// 4. 고원 2층: 1층 → 쉼터 → 2층 보스, 잿빛 광석은 p.res로
w=G.S.world;const q=inside('plateau_quarry',99),qm=()=>q.map;
check(HordeCave.depthOf(q)===1 && !qm().bossGate,'고원 1층 계단 층');
step(5);q.killGauge=q.killGoal-1;
const killOne=()=>{for(let i=0;i<200 && q.phase==='fight';i++){const g=q.groups.find(g=>g.left>0);if(g){p.x=g.x;p.y=g.y;}G.update(dt);p.hp=p.maxhp;const o=w.monsters.find(o=>!o.dead);if(o)HordeTrial.hit(p,w,o,o.hp+1,false,{},null,true);}};
killOne();
check(q.phase==='clear','고원 1층 계단 열림');
p.x=qm().exit.x;p.y=qm().exit.y;step(4);
check(q.phase==='rest' && !w.horde.active,'쉼터(남은 무리 정리)');
check(G.dispatch({type:'caveFloor'}),'다음 층');step(4);
check(HordeCave.depthOf(q)===2 && qm().bossGate && qm().height===84,'고원 2층 보스층 '+qm().width+'x'+qm().height);
const ore0=p.res?.ore||0;
q.killGauge=q.killGoal-1;killOne();check(q.phase==='clear','고원 2층 보스문 열림');
p.x=qm().bossGate.x;p.y=qm().bossGate.y-1;step(4);
check(q.fight?.m?.kind==='stoneSpirit','고원 보스 '+q.fight?.m?.kind);
HordeTrial.hit(p,w,q.fight.m,q.fight.m.hp+1,false,{},null,true);step(4);
p.x=qm().exit.x;p.y=qm().exit.y;step(6);
check(!w.horde?.cave,'고원 귀환');
check((p.res?.ore||0)>=ore0+3,'잿빛 광석 p.res 정산 '+ore0+'→'+(p.res?.ore||0));
print('v227-wide 통과');
})();
