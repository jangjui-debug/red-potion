// jsc tools/v201-invasion.js -- .
const root=arguments[0]||'.',dt=.05;
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let w=enter(2),p=w.localActor;
function reload(){check(G.saveGame() && G.loadGame(),'저장 복원');w=G.S.world;p=w.localActor;}
const cfg=D.STRONGHOLD_FRONT;
const camp=(side='east',i=3)=>w.strongholds[side+'-camp-'+i];
const cmd=(op,c=camp())=>G.dispatch({type:'stronghold',op,id:c.id});
function advance(n){for(let i=0;i<n;i++){p.hp=p.maxhp;G.update(dt);}}
function quiet(){for(const k in D.NESTS)G.nestSt(k).peace=3600;}
quiet();
let c=camp();
advance(1);check(close(c.pop,32+.22*dt),'자연 증가');
cmd('visit');const member=c.groups[0].members[0],before=c.pop;strike(member);
check(close(c.pop,before-1),'소속 처치');
cmd('fall');advance(2);check(c.pop===0 && c.fallUntil>w.t,'함락 중 정지');
const revenge=w.fieldHorde.camps.find(o=>o.queuedInvasion?.kind==='revenge');
check(revenge && close(revenge.queuedInvasion.at-w.t,7.9),'복수 예고');
reload();check(w.sectorFront.east.revengeReadyAt>w.t+179 && camp().pop===0,'함락·복수 대기 복원');
advance(157);check(!w.sieges.length,'8초 전 대기');advance(3);
let sg=w.sieges.find(s=>s.invasion);
check(sg?.mons.length===16 && sg.invasion.speed===D.CAVE.march*1.35,'복수대 출발');
check(sg.invasion.path.some(q=>q.join()===camp().marchJoin.join()),'함락 길목 경유');
cmd('clear');cmd('rebuild');check(camp().pop===32,'재건 초기화');
check(!cmd('revenge'),'복수 재발동 제한');
cmd('full');advance(1);check(camp().queuedInvasion?.kind==='overflow','넘침 예고');
reload();check(close(camp().queuedInvasion.at-w.t,12),'넘침 예고 복원');
advance(239);check(!w.sieges.length,'12초 전 대기');advance(2);
sg=w.sieges.find(s=>s.invasion);check(sg?.mons.length===48 && Math.abs(camp().pop-28)<.03,'넘침·잔류');
const mob=sg.mons[0];Object.assign(p,{x:mob.x,y:mob.y});
check(HordeTrial.targets(w.fieldHorde,p,5,Infinity).includes(mob),'실제 들판 공격 대상');
F.guildStrike({id:'qa',x:mob.x,y:mob.y,traits:['bold','steady']},mob,1e6,false);advance(1);check(sg.invasion.cut===1,'길 요격');
reload();sg=w.sieges.find(s=>s.invasion);
check(sg && sg.mons.length===47 && sg.invasion.cut===1 && camp().rebuildUntil>w.t+119,'행군 복원');
const restoredMob=sg.mons[0];
Object.assign(p,{x:restoredMob.x-.1,y:restoredMob.y,atk:9999});
if(!p.twoOptions?.enabled)G.dispatch({type:'twoOption',key:'enabled'});
check(G.dispatch({type:'twoPress',color:'blue',phase:'tap'})!==false,'두 단추 공격 명령');
check(sg.mons.some(m=>m.dead || m.hp<m.max),'두 단추 요격 피해');
Object.assign(p,{x:D.FIELD1.spawn[0],y:D.FIELD1.spawn[1]});
const gate=G.wallOf().gates.east,priorArrivals=gate.arrivals || 0,expected=sg.mons.filter(m=>!m.dead).length;
check(expected>0 && expected<48,'길에서만 일부 처치');
for(let i=0;i<Math.ceil(3*D.FIELD1.size/(dt*sg.invasion.speed)) && sg.mons.some(m=>!m.dead && !m.arrived);i++)advance(1);
check(sg.mons.every(m=>m.dead || m.arrived) && G.S.world.walls,'성문 도착');
check(gate.arrivals-priorArrivals===expected,'실제 성문 도착 '+gate.arrivals+' / '+expected);
cmd('clear');
for(const side of ['west','north','south','east']){
  const base=camp(side,4);check(cmd('depart',base),'방면 출격 '+side);
  sg=w.sieges.find(s=>s.side===side);check(sg && sg.mons.length+(sg.invasion.wave2?.count||0)===72,'본거지 72(v2.34i 2파 보류 포함) '+side);
  const path=sg.invasion.path;
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[tx,ty]=path[i],n=Math.ceil(Math.hypot(tx-x,ty-y)*4);
    for(let j=0;j<=n;j++)check(F.walkable(x+(tx-x)*j/n,y+(ty-y)*j/n),'길 보행 '+side);
  }
  cmd('clear');
}
const northern=camp('north',1);
w.sectorFront.north.lastVisitAt=w.t-360;
const beforeNeglect=northern.pop;advance(1);
check(w.sectorFront.north.neglectStage===1 && close(northern.pop-beforeNeglect,.12*dt*1.35),'방치 1단계 증가');
cmd('neglect',camp('north'));advance(1);
check(w.sectorFront.north.neglectStage===2,'방치 단계');
northern.pop=40*.85;advance(1);
check(w.sieges.some(s=>s.side==='north' && s.invasion.kind==='neglect' && s.mons.length+s.invasion.remaining===28 &&
  s.invasion.remaining===(s.invasion.wave2?.count || 0)),'방치 기습대 28기(2파 보류 포함)');
cmd('clear');cmd('visit',camp('north'));advance(1);check(w.sectorFront.north.neglectStage===0,'방문 해제');
cmd('full',camp('south'));
check(G.dispatch({type:'caveEnter',dungeon:'cave'}),'실제 굴 진입');
const oldPop=camp('west',1).pop;advance(20);
check(close(camp('west',1).pop-oldPop,.12*.25),'굴 인구 감속');
advance(240);check(!w.sieges.length && camp('south').queuedInvasion,'굴에서 대기');
check(G.saveGame() && G.readSave().holds.find(c=>c.id===camp('south').id).queued.kind==='overflow','굴 안 대기 저장');
w.horde.cave.phase='rest';check(G.dispatch({type:'caveReturn'}),'굴 귀환');advance(298);check(!w.sieges.length,'귀환 유예');advance(5);
check(w.sieges.some(s=>s.side==='south'),'귀환 후 출발');cmd('clear');
cmd('coalition');check(w.fieldHorde.camps.filter(c=>c.queuedInvasion?.kind==='coalition').length>=2,'연합 예고');
advance(402);check(w.sieges.length>=2,'여러 문 동시 출발');
let peak=0;
for(let i=0;i<800;i++){
  advance(1);
  const n=w.sieges.reduce((a,s)=>a+s.mons.filter(m=>!m.dead).length,0);peak=Math.max(peak,n);
  check(n<=90 && w.fieldHorde.active+w.fieldHorde.siegeCount<=180,'두 활성 상한');
  if(i===400)for(const s of w.sieges)for(const m of s.mons.slice())F.guildStrike({id:'qa',x:m.x,y:m.y,traits:['bold','steady']},m,1e6,false);
}
check(peak>=40 && w.sieges.some(s=>s.invasion.remaining<40),'분할 증원');
for(const s of [...w.sieges])G.endSiege('win',s,false);
check(w.invasionFront.nextCoalitionAt>=w.t+419 && Object.values(w.sectorFront).some(s=>s.peaceUntil>w.t+239),'연합 평화·대기');
check(G.invasionDisplay(w,p).text.includes('길 요격'),'결과 띠');
advance(91);check(!w.invasionFront.result || w.invasionFront.result.until<=w.t,'결과 4.5초 종료');
G.saveGame();const old=G.readSave();delete old.invasionFront;for(const r of old.holds){delete r.pop;delete r.queued;}
localStorage.setItem('red-potion-save-v1',JSON.stringify(old));check(G.loadGame(),'옛 저장');w=G.S.world;
check(Object.values(w.strongholds).every(c=>c.pop===cfg.tiers[c.tier].initial),'인구 기본값');
const src=readFile(root+'/js/game.js');check(!/\bS\.p\b|Date\.now|Math\.random|#(?:ff0000|d83338)/i.test(src.slice(src.indexOf('  const frontRules='),src.indexOf('  function fieldRecord('))),'새 엔진 정적 검사');
print('PASS v2.01 · 네 조건 · 굴 유예 · 행군과 요격 · 저장 · 상한 '+peak+'/90');
