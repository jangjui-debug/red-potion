globalThis.RP_OLD_DUNGEONS=true;   // v2.53a 40부 전 작은 판(3층·옛 모양)을 그대로 검사한다 — 새 판은 v252a~v253a
// v2.26d 심층 던전(D1): game/에서 jsc tools/v226d-deep.js
//   4인 파티가 '심층 원정'으로 분지 지하 묘지 10층을 돈다 → 깊이가 3 넘게 내려가고, 3층 문지기 뒤 쉼터에서 계속,
//   깊을수록 몹 체력 ↑, 승강기 기록(deepReach) → 다음 입장은 그 아래층부터, 보통 3층 던전은 그대로 3층에서 끝.
const root='.';
load('./tools/headless-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
window.SIM_WORKER=true;
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2264);
GAME.newGame('knight','male',{seed:2264,race:'human',twoPrologue:true,skipPrologue:true});
const w=GAME.S.world,MIN=+(globalThis.arguments?.[1]||14);
check(HordeCave.templateOf({depthMax:10},3)===3 && HordeCave.templateOf({depthMax:10},6)===3 && HordeCave.templateOf({depthMax:10},10)===3,'문지기·마지막 층은 보스 틀');
check([1,2,4,5,7,8,9].every(d=>HordeCave.templateOf({depthMax:10},d)!==3),'나머지 층은 1·2 틀');
check([1,2,3].every(d=>HordeCave.templateOf({depthMax:3},d)===d),'보통 던전은 깊이=틀');
const team=[];
for(const cls of ['knight','archer','crossbow','wizard']){
  const p=!team.length ? GAME.S.p : GAME.addGuestBlob(null,'deep'+cls,{cls,gender:'female'});
  p.lv=team.length?34:45;p.gold=20000;p.inv.red=200;p.twoOptions.enabled=true;
  GAME.applyGearBench('normal',p.lv,p);GAME.dev.refreshStats(p);p.hp=p.maxhp;
  check(GAME.dispatch({type:'autoHunt',actorId:p.id,op:'start',aim:team.length?'xp':'deep',follow:team[0]?.id,route:'sweep',homeRed:5}),'사냥 시작');
  team.push(p);
}
const L=team[0];
check(L.autoHunt.cave?.deep && L.autoHunt.cave.floors===10 && L.autoHunt.cave.dungeon==='crypt','심층 원정 채비');
const rec={rooms:new Map(),maxDepth:0,gateRest:0,nan:0,hpBy:{},again:null};
let prevPhase=null;
for(let i=0;i<MIN*60*30;i++){
  GAME.update(1/30);
  const inst=w.instances.get(L.caveId);
  if(!inst)continue;
  const c=inst.horde.cave,d=HordeCave.depthOf(c);
  if(!rec.rooms.has(inst.id))rec.rooms.set(inst.id,{start:d,max:d});
  const r=rec.rooms.get(inst.id);r.max=Math.max(r.max,d);rec.maxDepth=Math.max(rec.maxDepth,d);
  check(c.depthMax===10,'심층 방 깊이 10');
  if(c.phase==='rest' && prevPhase!=='rest' && [3,6].includes(d))rec.gateRest++;
  prevPhase=c.phase;
  for(const m of inst.mons) if(!m.dead){ if(!Number.isFinite(m.hp)||!Number.isFinite(m.max))rec.nan++; else if(!m.elite && !m.boss){(rec.hpBy[d] ||= []).push(m.max);} }
  if(rec.rooms.size>=2 && !rec.again)rec.again={start:r.start,reach:{...L.deepReach}};
}
const avg=d=>{const a=rec.hpBy[d]||[];return a.length?a.reduce((x,y)=>x+y,0)/a.length:0;};
print('rooms',[...rec.rooms.values()].map(r=>r.start+'→'+r.max).join(' '),'max',rec.maxDepth,'gateRest',rec.gateRest,'reach',JSON.stringify(L.deepReach||{}),
  'hp(avg normal) d1',avg(1).toFixed(0),'d4',avg(4).toFixed(0),'d7',avg(7).toFixed(0),'kills',team.map(a=>a.kills).join(','));
check(rec.nan===0,'몹 체력 NaN');
check(rec.maxDepth>=4,'3층 넘게 내려감 (max '+rec.maxDepth+')');
check(rec.gateRest>=1,'3층 문지기 뒤 쉼터');
check((L.deepReach?.crypt||0)>=3,'승강기 기록');
if(avg(4) && avg(1))check(avg(4)>avg(1)*1.05,'깊을수록 몹 체력');
if(rec.again)check(rec.again.start===(rec.again.reach.crypt||0)+1,'다음 입장은 승강기 층부터 '+JSON.stringify(rec.again));
// 보통 3층 던전은 그대로: 깊이 3이 마지막
{const h={horde:{cave:{depthMax:3,depth:3,floor:3}}};check(!HordeCave.deeper(h,null),'보통 던전 3층 보스 뒤는 나간다');}
print('PASS v2.26d 심층 던전');
