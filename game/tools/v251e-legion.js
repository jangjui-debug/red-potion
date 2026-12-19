// game/에서 jsc tools/v251e-legion.js -- .
// v2.51e 39부 ③ 실전 마왕군: 침공 판의 마왕군이 연출이 아니라 진짜 내 편 무리(h.legion 14). 수비대와 싸우고, 성문을 치고, [돌격/모여] 단추로 부린다.
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5105);
G.newGame('knight',null,{seed:5105,selection:true});
const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=65;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
const ds=G.siegeState();ds.throne.cleared=true;
q.inv.red=500;q.maxhp=q.hp=12000;
G.ascendDemonThrone(q);ok(G.enterKeepRaid(q),'입장');
const w=G.S.world,h=w.horde,c=h.cave,LG=D.HUMAN_KEEP.legion;
ok(h.legion?.length===LG.n && c.keep.army===LG.n*LG.per,'마왕군 '+h.legion.length+'명 · 군세 '+c.keep.army);
ok(h.legion.every(b=>b.ally && b.ownerId===q.id && b.maxhp>=q.maxhp*LG.hpMul-1),'내 편(ally) · 체력 내 최대의 '+LG.hpMul);
// 플레이어는 뒤에 가만히(입구), 마왕군만 싸운다
const east=c.objects.find(o=>o.gate==='east'),e0=east.hp;
let killedByLegion=0,legionHurt=false;const seen=new Set();
for(let i=0;i<30*40;i++){q.x=c.map.exit.x;q.y=c.map.exit.y;q.hp=q.maxhp;G.update(dt);
  for(const m of w.monsters)if(m.challenger && m.dead && !seen.has(m.id)){seen.add(m.id);killedByLegion++;}
  if(h.legion.some(b=>b.hp<b.maxhp))legionHurt=true;}
ok(killedByLegion>=3,'마왕군이 수비대를 쓰러뜨림 '+killedByLegion);
ok(legionHurt,'수비대도 마왕군을 노림');
ok(east.hp<e0,'마왕군이 동문을 침 '+e0+'→'+east.hp);
ok(c.keep.army<LG.n*LG.per && /마왕군 \d+\(돌격\)/.test(window.HumanKeep.status(c)),'군세 = 남은 체력 합 · 상태 줄 '+window.HumanKeep.status(c));
// 모여: 내 곁으로
q.x=c.map.exit.x;q.y=c.map.exit.y;
ok(G.siegeAction('ram')==='rally','단추 → 모여');
for(let i=0;i<30*8;i++){q.x=c.map.exit.x;q.y=c.map.exit.y;q.hp=q.maxhp;G.update(dt);}
const near=h.legion.filter(b=>Math.hypot(b.x-q.x,b.y-q.y)<=LG.rallyR+2.5).length;
ok(h.legion.length===0 || near>=Math.ceil(h.legion.length*.6),'모여 → 곁에 '+near+'/'+h.legion.length);
ok(G.siegeAction('ram')==='charge','다시 돌격');
const gm=readFile(root+'/js/game.js'),ui=readFile(root+'/js/horde_ui.js');
ok(/v2\.51e 실전 마왕군/.test(gm) && /마왕군 돌격/.test(ui) && /마왕군 모여/.test(ui),'그림·단추');
print('v251e-legion 통과 · 단언 '+n+'개');
