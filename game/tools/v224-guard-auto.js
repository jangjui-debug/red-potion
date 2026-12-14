// 실제 들판 배율, 보통 기사 장비, 물약 120병. 시작 자리는 가운데 본거지 앞.
const root=typeof arguments==='undefined'?'.':arguments[0] || '.';
globalThis.keepFieldFeel=true;
load(root+'/tools/party-engine.js');
localStorage.setItem('redpotion.fieldHorde','1');
G.newGame('knight','male',{seed:224,twoPrologue:true,skipPrologue:true});
const p=G.S.p;
G.applyGuild({ops:1});
const start=()=>G.dispatch({type:'autoHunt',op:'start',aim:'hq',route:'sweep',homeRed:5});
check(start() && p.autoHunt.aim!=='hq','분지 목적 전환');
G.dispatch({type:'autoHunt',op:'stop'});
const R=D.WORLD_REGIONS.desert;
G.dev.moveRegion('desert',false,true,R.camp);
Object.assign(p.regions.desert,{open:true,arrived:true,campFound:true});
p.lv=17;G.applyGearBench('normal',p.lv,p);p._statDirty=true;F.refreshStats(p);p.hp=p.maxhp;p.inv.red=120;
const w=G.S.world,h=w.fieldHorde,holds=[...h.holds.values()],hold=holds.find(o=>o.way==='가운데');
G.dev.guardTrial('visit',p,w);
G.dev.guardTrial('visit',p,w);

check(start() && p.autoHunt.aim==='hq' && p.autoHunt.route==='hq','작전실 1단계에서 동선 선택');
function run(sec,until){
  for(let i=0;i<sec*30;i++){G.update(1/30);if(until?.())return true;}
  return false;
}
p.autoHunt.wp=1;let appeared=0;
check(run(600,()=>{
  if(!appeared && hold.state==='active'){appeared=w.t;p.hp=p.maxhp*.7;}
  return (p.res.stormGlass||0)>0;
}),'사막 자동 제압·호위대 격파 '+[appeared,p.autoHunt.phase,p.autoHunt.stats.deaths,p.x,p.y,p.inv.red,p.kills]);
check(appeared && p.autoHunt.stats.guards===1 && p.autoHunt.stats.bossMats===1,'호위대·재료 기록');
print('Lv17 사막 제압',appeared.toFixed(1),'초, 격파',w.t.toFixed(1),'초, 쓰러짐',p.autoHunt.stats.deaths);
for(const other of holds.filter(o=>o!==hold)){
  other.state='cooldown';other.cooldownUntil=w.t+300;
  for(const i of other.basePackIds){
    const g=h.groups[i];g.respawnAt=other.cooldownUntil;
    for(const m of g.members){m.dead=true;m.hp=0;}
  }
}
const kills=p.kills;
run(30);
check(p.kills>kills && holds.every(o=>o.state==='cooldown'),'재정비 30초 동안 주변 사냥');
p.inv.red=0;
check(run(180,()=>p.vault.slots.some(e=>e.k==='item' && e.id==='stormGlass' && e.n>=1)) && !p.res.stormGlass,'귀환 뒤 폭풍유리 입고');
print('v2.24 자동 사냥 검사 통과');
