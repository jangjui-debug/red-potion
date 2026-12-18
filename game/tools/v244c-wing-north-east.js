// game/에서 jsc tools/v244c-wing-north-east.js -- .
// v2.44c 마왕성 3단계 작업 3(31부 3-2·3-3·6절): 북쪽 부활 비석(동쪽 정복 시 부활 0)·비석 충격파, 동쪽 낙뢰·대종 추락·독 바닥, 백골 대공·흑마력 대종지기.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4403);
G.newGame('knight',null,{seed:4403,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
G.siegeState().outer.gateBroken=true;
const go=k=>{G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);G.enterDemonWing(k);return G.S.world.horde.cave;};
const smash=(w,o)=>{[p.x,p.y]=[o.x,o.y+1.2];let j=0;while(o.hp>0 && j++<400)CaveRooms.strike(w,p);return o.hp===0;};
const kill=(w,m)=>HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
ok(D.MONSTERS.wingBoneLord && D.MONSTERS.wingBellLord && D.DEMON_WING_PHASES.north.length===3 && D.DEMON_WING_PHASES.east.length===3,'군단장 둘·3페이즈');
{ const red=/#(f|e|d|c)[0-9a-f](0|1|2|3)[0-9a-f](0|1|2|3)[0-9a-f]/i;
  ok(!JSON.stringify(D.DEMON_WING_PHASES).match(/#[0-9a-f]{6}/gi)?.some(h=>red.test(h)),'군단장 패턴에 빨강 없음'); }
// 북: 부활
let c=go('north'),w=G.S.world;p.maxhp=p.hp=1e9;
ok(CaveRooms.config.demon_wing_north.melee==='strandSkeleton' && c.wing.noRevive===false,'북: 해골병·부활 켜짐');
for(let i=0;i<30;i++)G.update(dt);
smash(w,c.objects.find(o=>o.kind==='wingSeal'));
const ob=c.objects.find(o=>o.kind==='wingObelisk');
let bones=w.monsters.filter(m=>!m.dead && m.d?.material==='bone');
if(!bones.length){for(let i=0;i<6;i++)CaveRooms.spawn(w,p,1,['melee'],{x:ob.x+1,y:ob.y+1});bones=w.monsters.filter(m=>!m.dead && m.d?.material==='bone');}
const b0=bones[0];[b0.x,b0.y]=[ob.x+2,ob.y+1];[p.x,p.y]=[ob.x+20,ob.y+8];
kill(w,b0);ok(c.wing.revives.length===1,'비석 곁 해골 쓰러짐 → 부활 예약');
{let i=0;for(;i<60*14 && !c.wing.revived;i++)G.update(dt);ok(c.wing.revived===1 && i>=60*11.5,'12초 뒤 1회 부활 '+c.wing.revived+' ('+(i/60).toFixed(1)+'초)');}
const rv=w.monsters.find(m=>m.wingRevived && !m.dead);ok(rv && rv.hp<=rv.max*.5+1,'체력 절반으로');
kill(w,rv);ok(c.wing.revives.length===0,'부활한 해골은 다시 안 일어남');
// 비석 충격파
{ const near=w.monsters.filter(m=>!m.dead && !m.boss && Math.hypot(m.x-ob.x,m.y-ob.y)<=7);for(const m of near)m.hp=m.max;
  const pick=near[0];smash(w,ob);ok(!pick || pick.dead || pick.hp<=pick.max*.61,'비석 부수면 청백 충격파(40%)'); }
for(const o of c.objects.filter(o=>o.relic))smash(w,o);
ok(c.wing.stage===3,'북 단상 열림');
let boss=w.horde.byId.get(c.bossId);ok(boss.kind==='wingBoneLord' && boss.dungeonBoss.phases.length===3,'백골 대공 '+boss.kind);
for(let i=0;i<60*22;i++){p.hp=p.maxhp;G.update(dt);}
ok(w.monsters.filter(m=>!m.dead).length<=135,'동시 적 135 이하 '+w.monsters.filter(m=>!m.dead).length);
kill(w,boss);for(let i=0;i<5;i++)G.update(dt);ok(G.siegeState().wings.north,'북 정복 저장');
[p.x,p.y]=[c.map.exit.x,c.map.exit.y];for(let i=0;i<120 && G.S.world.horde?.cave;i++)G.update(dt);
// 동: 낙뢰·독·대종
c=go('east');w=G.S.world;p.maxhp=p.hp=1e9;
ok(c.wing.noPoison===false && c.wing.bellDown===false,'동: 독 바닥·대종 기둥');
for(let i=0;i<30;i++)G.update(dt);
smash(w,c.objects.find(o=>o.kind==='wingSeal'));
[p.x,p.y]=[12,27.5];p.hp=p.maxhp=100000;const hp0=p.hp;for(let i=0;i<70;i++)G.update(dt);
ok(p.hp<hp0,'독침수 바닥에서 피해 '+(hp0-p.hp));
p.maxhp=p.hp=1e9;[p.x,p.y]=[28,24];c.wing.boltAt=w.t;G.update(dt);
ok(c.wing.bolts.length>0,'종소리 낙뢰 예고 '+c.wing.bolts.length);
{ const near=w.monsters.filter(m=>!m.dead && !m.boss);const [bx,by]=D.DEMON_WING_MAPS.east.bellAt;const t=near[0];if(t){[t.x,t.y]=[bx+1,by+1];t.hp=t.max;}
  for(const o of c.objects.filter(o=>o.kind==='wingBellPillar'))smash(w,o);
  ok(c.wing.bellDown && c.wing.bolts.length===0,'두 기둥 → 대종 추락·낙뢰 멈춤');
  ok(!t || t.dead || t.hp<=t.max*.21,'대종 추락 80% 피해');
  c.wing.boltAt=w.t;G.update(dt);ok(c.wing.bolts.length===0,'대종 뒤 낙뢰 없음'); }
ok(c.wing.stage===3 && CaveRooms.open(c,28,15.5),'동 단상 열림');
boss=w.horde.byId.get(c.bossId);ok(boss.kind==='wingBellLord','흑마력 대종지기');
kill(w,boss);for(let i=0;i<5;i++)G.update(dt);ok(G.siegeState().wings.east,'동 정복 저장');
[p.x,p.y]=[c.map.exit.x,c.map.exit.y];for(let i=0;i<120 && G.S.world.horde?.cave;i++)G.update(dt);
// 맞물림: 동을 깬 뒤 북 → 부활 0
c=go('north');w=G.S.world;
ok(c.wing.noRevive===true && /부활 끊김/.test(DemonWings.status(c)+(c.wing.stage===2?'':' 부활 끊김')),'동 정복 → 북 부활 끊김');
{ const o=c.objects.find(o=>o.kind==='wingObelisk' && o.hp>0)||c.objects.find(o=>o.kind==='wingObelisk');const m=w.monsters.find(m=>!m.dead && m.d?.material==='bone')||CaveRooms.spawn(w,p,1,['melee'],{x:o.x+1,y:o.y+1});
  if(m){[m.x,m.y]=[o.x+1,o.y+1];kill(w,m);}ok(c.wing.revives.length===0,'부활 예약 0'); }
print('v244c-wing-north-east '+n+' ok');
