// jsc tools/v176-skills.js -- .
const root=arguments[0] || '.';
load(root+'/tools/headless-engine.js');
const G=GAME,C=DATA.HORDE,dt=.05;
const check=(v,msg)=>{if(!v) throw Error(msg);};
const cmd=key=>G.dispatch({type:'horde',key});
function enter(settings={}) {
  Math.random=rng(131);G.newGame('knight',null,{seed:131});
  check(G.dispatch({type:'hordeEnter',settings:{aoe:0,...settings}}),'입장'); // 범위 세기 100% 기준으로 잰다
  return G.S.world;
}
function runBot(count,weapon,auto) {
  const w=enter({count:C.counts.indexOf(count),weapon}),p=w.localActor;
  p.autoPot=true;p.hp=p.maxhp*DATA.AUTO_POT.at;
  cmd('spawn');cmd('fill');if(auto) cmd('autoSkills');
  let sum=0,max=0;
  for(let i=0;i<1200;i++) {
    const start=preciseTime();G.update(dt);
    const ms=(preciseTime()-start)*1000;sum+=ms;max=Math.max(max,ms);
  }
  const result={kills:w.horde.totals.kills,pots:p.potsUsed,mean:sum/1200,max};
  G.dispatch({type:'hordeExit'});return result;
}
const near=(a,b)=>Math.abs(a-b)<1e-6;
function advance(n) {for(let i=0;i<n;i++) G.update(dt);}
function place(w,x,y,elite=false) {
  const p=w.localActor;HordeTrial.spawn(p,w,1,elite);
  const m=w.monsters[w.monsters.length-1];
  m.x=p.x+x;m.y=p.y+y;m.hp=m.max=10000;HordeTrial.index(w.horde,m);
  return m;
}
function trial(weapon,party=0) {
  const w=enter({weapon,party});
  cmd('auto');w.localActor.aimX=1;w.localActor.aimY=0;
  return w;
}
const exit=()=>G.dispatch({type:'hordeExit'});
const fight=()=>{cmd('attack');advance(6);};
{
  G.newGame('knight',null,{seed:131});G.saveGame();
  const key='red-potion-save-v1',save=localStorage.getItem(key),original=G.S;
  G.dispatch({type:'hordeEnter'});const w=G.S.world,p=w.localActor;
  const stats=()=>JSON.stringify([p.cls,p.atk,p.maxhp,p.aspd,p.lv]);
  const start=stats();cmd('auto');p.aimX=1;p.aimY=0;
  for(const [weapon,expected] of [[0,[1,1,1]],[1,[1,1,0]],[2,[1,1,0]]]) {
    check(w.horde.settings.weapon===weapon,'무기 순환');
    const mobs=[place(w,.5,0),place(w,.9,.1),place(w,.8,.75)];
    for(const m of mobs) m.staggerUntil=Infinity;
    fight();
    const damage=mobs.map(m=>10000-m.hp);
    check(expected.every((n,i)=>!!n===(damage[i]>0)),'평타 범위 '+weapon);
    check(Math.abs(damage[1]-damage[0]*(weapon===1?.7:.6))<=1,'곁다리');
    check(stats()===start && p.cls==='knight','기사 능력치');
    cmd('clear');advance(25);cmd('weapon');
  }
  G.saveGame();check(localStorage.getItem(key)===save && exit() && G.S===original,'본편 저장');
}
{
  const w=trial(2),p=w.localActor,a=place(w,.2,0),out=place(w,-1,0),elite=place(w,.9,.6,true);
  const poise=elite.poise,x=a.x;
  check(cmd('skill0') && !cmd('skill0'),'밀치기 재사용');
  check(near(a.x-x,1) && near(a.stunUntil-w.t,.8) && out.hp===10000 && !out.stunUntil,'부채꼴 밀침');
  check(elite.poise<poise && !elite.stunUntil,'정예 자세력');
  const stop=a.x;
  advance(15);check(a.x===stop && !a.attackAt,'기절 중 이동·물기 정지');
  const hp=a.hp;HordeTrial.hit(p,w,a,10,false,{});
  check(hp-a.hp===13 && w.horde.comboUntil>w.t,'연계 피해');
  advance(5);check(a.x!==stop,'기절 해제');exit();
}
{
  const w=trial(2,1),p=w.localActor;advance(12);
  const ally=w.horde.party[0],m=place(w,ally.x-p.x,ally.y-p.y);
  advance(1);check(m.followId===ally.id,'동료 대상');
  cmd('skill1');advance(1);
  check(m.followId===p.id && near(m.tauntUntil-w.t,4.95),'대상 강제');
  m.x=p.x+.6;m.y=p.y;m.ready=w.t;m.staggerUntil=0;HordeTrial.index(w.horde,m);
  advance(1);check(near(w.horde.damage[w.horde.damage.length-1][1],w.horde.bite*.7*.6),'중첩 피해 감소');
  while(w.t<m.tauntUntil-dt/2) {check(m.followId===p.id,'5초 도발 유지');advance(1);}
  m.x=ally.x;m.y=ally.y;HordeTrial.index(w.horde,m);advance(1);check(m.followId===ally.id,'동료 복귀');exit();
}
for(const taunt of [false,true]) {
  const w=trial(2),m=[place(w,1.95,0),place(w,2.95,0),place(w,3.1,0)];
  if(taunt) cmd('skill1');cmd('skill2');
  check(m[0].hp<10000 && near(m[0].stunUntil-w.t,1.5) && (m[1].hp<10000)===taunt && m[2].hp===10000,'내려찍기 반경');exit();
}
{
  const w=trial(2),p=w.localActor,m=place(w,.5,0);
  for(let i=0;i<240 && (p.shieldHits||0)<10;i++) advance(1);
  check(p.shieldHits===10,'방패 피격 누적');
  const rear=place(w,-1.35,0);rear.staggerUntil=Infinity;
  fight();check(rear.hp<10000 && p.shieldHits<10,'10회 되받아치기');exit();
}
// Check the actual short-skill damage and repeat casts through the command path.
for(const weapon of [0,1,2]) {
  const w=trial(weapon),p=w.localActor,h=w.horde;
  const mobs=Array.from({length:13},(_,i)=>place(w,1+i*.015,0));
  const mp=p.mp;cmd('skill0');
  const share=[1.2,1+13*.05,.8][weapon];
  const loss=Math.round(DATA.dmg(p.atk,1,DATA.rage(1),0)*share);
  check(mobs.every((m,i)=>10000-m.hp===(weapon===0 && i===12?0:loss)),'짧은 기술 피해와 상한');
  check(p.mp===mp && !cmd('skill0') && near(h.skillReady[0]-w.t,4),'기술 자원·재사용');
  cmd('weapon');check(!cmd('skill0'),'무기 교체 재사용 유지');exit();
}
for(const weapon of [0,1]) for(const slot of [0,1,2]) {
  const w=trial(weapon),p=w.localActor,m=place(w,slot===2?-1.9:1.3,.1);
  m.staggerUntil=Infinity;const x=p.x,r=Math.hypot(m.x-p.x,m.y-p.y);
  check(cmd('skill'+slot),'기술 발동');
  if(!weapon && slot===1) check(near(p.x-x,4) && m.y>p.y+.7,'돌진과 측면 밀침');
  if(!weapon && slot===2) {fight();check(p.trialFinisher && near(p.rageUntil,6),'분노 마무리');}
  if(weapon && slot===1) check(near(m.stunUntil-w.t,1) && near(m.slowUntil-w.t,3) && m.slowMul===.6,'창 쓸기 상태');
  if(weapon && slot===2) {
    advance(20);check(near(r-Math.hypot(m.x-x,m.y-p.y),.6) && m.hp===10000,'창 끌림 속도');
    advance(81);
  }
  check(m.hp<10000,'무기 기술 명중 '+weapon+'/'+slot);exit();
}
{
  const w=trial(2,1),p=w.localActor,h=w.horde,b=C.allies;
  const m=place(w,-1,0);m.staggerUntil=Infinity;
  const cluster=place(w,8,0);cluster.staggerUntil=Infinity;
  place(w,8,.1).staggerUntil=Infinity;
  const casts={rain:[],ice:[],meteor:[]};
  let arch,mage,prev=[],ticks=0,meteorHp;
  for(let i=0;i<1020;i++) {
    if(w.t>=24 && !p.tauntingUntil) cmd('skill1');
    advance(1);[arch,mage]=h.party;
    const next=[arch.rainAt,mage.iceAt,mage.meteorAt];
    if(prev.length) Object.keys(casts).forEach((key,j)=>{if(next[j]!==prev[j]) casts[key].push(w.t);});
    prev=next;
    const rain=h.zones.find(z=>z.kind==='rain');
    if(rain && casts.rain.length===1) {
      check(near(rain.x,Math.floor(cluster.x)+.5),'격자 밀집 중심');
      ticks=Math.max(ticks,rain.ticks);
    }
    if(casts.ice.length===1 && near(w.t,casts.ice[0])) check(near(m.stunUntil-w.t,2),'얼음 고리');
    if(casts.meteor.length===1 && near(w.t,casts.meteor[0])) {
      const z=h.zones.find(z=>z.kind==='meteor');check(z.x===p.x && z.y===p.y && near(z.end-w.t,1.2),'유성 도발 위치와 예고');
      meteorHp=m.hp;
    }
    if(meteorHp && w.t>casts.meteor[0]+1.25) {check(meteorHp-m.hp>=30,'유성 피해');meteorHp=0;}
  }
  check(ticks===3 && cluster.hp<=10000-4*6 && cluster.slowMul===.6,'화살비 네 번과 감속');
  for(const [key,cd] of [['rain',b.rainCd],['ice',b.iceCd],['meteor',b.meteorCd]]) {
    check(casts[key].length>=2 && casts[key].every((t,i)=>Math.abs(t-(i?casts[key][i-1]:0)-cd)<.11),'동료 재사용 '+key);
  }
  exit();
}
{
  const w=trial(1),elite=place(w,1,0,true),boss=place(w,1,.3);
  boss.d.tier='boss';boss.boss=true;cmd('skill1');
  check(near(elite.slowMul,.8) && !elite.stunUntil && !boss.slowUntil && !boss.stunUntil,'등급별 면역과 감속');
  cmd('attack');advance(2);G.draw();exit();
  G.newGame('archer',null,{seed:131});G.dispatch({type:'hordeEnter'});
  // v1.76 당시엔 기사만 들판 기술이 있었지만, 지금은 모든 직업이 자기 기술을 쓴다(KnightGear.supported 전 직업). 막힘 검사는 뺀다.
  exit();
}
const bots=C.weapons.map((name,i)=>{const r=runBot(100,i,true);print(name,'처치',r.kills,'물약',r.pots);return r;});
check(bots[2].pots<bots[0].pots,'방패 물약 절감');
// Median of five 60-second runs, identical to the pre-change v1.75 measurement.
const runs=Array.from({length:5},()=>runBot(300,0,true));
const median=k=>runs.map(r=>r[k]).sort((a,b)=>a-b)[2];
print('300마리 평균 / 최대 ms (5회 중앙값)',median('mean').toFixed(4),median('max').toFixed(3));
print('5회 전체 6000틱 평균 / 최대 ms',(runs.reduce((sum,r)=>sum+r.mean,0)/runs.length).toFixed(4),Math.max(...runs.map(r=>r.max)).toFixed(3));
check(median('mean')<=2*.248892 && median('max')<=2*1.034975,'v1.75 성능 2배 이내');
print('v176-skills 통과');
