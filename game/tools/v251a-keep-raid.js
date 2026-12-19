// game/에서 jsc tools/v251a-keep-raid.js -- .
// v2.51a 39부 ③ 침공 지휘: 통치 중 하루 1번 본성 모양 '인간 왕국 성'을 친다. 동문(마왕군 연출이 같이 침) → 내성문 → 수호 깃발. 약탈 보상·기록.
const root=arguments[0] || '.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5101);
G.newGame('knight',null,{seed:5101,selection:true});
const q=G.S.p;if(q.prologue)q.prologue.done=true;q.lv=65;q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(q.regions[id],{open:true,arrived:true,campFound:true});
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
const ds=G.siegeState();ds.throne.cleared=true;ds.throne.firstEver=true;
q.inv.red=500;q.inv.orange=80;q.atk=(q.atk||50)*6;q.maxhp=q.hp=Math.max(q.maxhp,12000);
ok(G.enterKeepRaid(q)===false,'통치 전엔 침공 못 함');
ok(G.ascendDemonThrone(q) && G.keepRaidReady(q).ok,'즉위하면 오늘 침공 가능');
ok(G.enterKeepRaid(q) && G.S.world.horde?.cave?.keep,'인간 왕국 성 입장');
const c=G.S.world.horde.cave,m=c.map;
ok(m.shape==='keep' && m.width===66 && m.height===56,'본성 46×36 + 바깥 여백 '+m.width+'×'+m.height);
ok(c.objects.filter(o=>o.kind==='keepGate').map(o=>o.gate).sort().join()==='east,keep,north' && c.objects.some(o=>o.kind==='keepFlag'),'동문·북문·내성문·수호 깃발');
ok(!G.keepRaidReady(q).ok,'들어가면 그날 몫을 씀');
const flag=c.objects.find(o=>o.kind==='keepFlag'),kg=c.objects.find(o=>o.gate==='keep');
ok(window.HumanKeep.blocked(c,flag) && window.HumanKeep.blocked(c,kg),'성문 전엔 내성문·깃발 무적');
const east=c.objects.find(o=>o.gate==='east'),e0=east.hp;
for(let i=0;i<30*12;i++){G.update(dt);if(q.hp<q.maxhp*.25)q.hp=q.maxhp;}
ok(east.hp<e0 && c.keep.army<=(D.HUMAN_KEEP.legion?.on?D.HUMAN_KEEP.legion.n*D.HUMAN_KEEP.legion.per:D.HUMAN_KEEP.army.n-1),'마왕군이 동문을 침 '+e0+'→'+east.hp+' · 마왕군 '+c.keep.army);
ok(G.S.world.monsters.some(x=>!x.dead && x.challenger && x.kind==='knightSquire') && c.keep.heroes.length===2,'수비대 · 용사 대장 둘');
// 플레이어가 차례로 부순다(검사: 바로 앞으로 옮겨 치기)
const hitObj=o=>{for(let k=0;k<600 && o.hp>0;k++){q.x=o.x+1.2;q.y=o.y;window.CaveGround?.strikeAt?.(G.S.world,q)||window.HordeCave.strike?.(G.S.world,q)||(o.hp=Math.max(0,o.hp-1),o.hp||window.CaveGround.breakObject(G.S.world,q,o));G.update(dt);if(q.hp<q.maxhp*.25)q.hp=q.maxhp;}};
hitObj(east);ok(east.hp<=0 && !window.HumanKeep.blocked(c,kg),'동문 부숨 → 내성문 열림');
hitObj(kg);ok(kg.hp<=0 && !window.HumanKeep.blocked(c,flag),'내성문 부숨 → 깃발');
hitObj(flag);
ok(c.keep.won && c.phase==='clear','수호 깃발 → 승리');
const r=G.reignOf(q);
ok(r.raids===1 && r.raidStreak===1 && r.raidBest===1,'약탈 기록');
ok((c.shares[q.id]?.gold|0)>=D.HUMAN_KEEP.reward.gold && (c.shares[q.id]?.legionSeal|0)>=3,'약탈 보따리');
ok(!G.S.world.monsters.some(x=>!x.dead && x.challenger),'남은 수비대 정리');
ok(Math.abs(window.DemonThrone.heroTaken({horde:{cave:{keep:{}}}},300)-100)<1e-9,'침공 중에도 마왕 배율');
const ui=readFile(root+'/js/ui.js');ok(/data-siege="raid"[^>]*min-height:48px/.test(ui) && /op==='raid'\) G\.enterKeepRaid/.test(ui),'야영지 침공 단추');
ok(G.cleanDemonSiege(JSON.parse(JSON.stringify(ds))).reign.raids===1,'저장 왕복');
// v2.51b 성벽 단계·노획 설비·포대
const tu=c.objects.filter(o=>o.kind==='keepTurret');
ok(tu.length===2 && c.keep.stage>=1,'포대 둘 · 성벽 '+c.keep.stage+'단계');
print('v251a-keep-raid 통과 · 단언 '+n+'개');
