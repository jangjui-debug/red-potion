// game/에서 jsc tools/v242d-gate-boss.js -- .
// v2.42d 29부 작업 4: 수문장 철갑 집행관 3페이즈(반월추·형틀 사슬선·결계+도넛·4연 지진추+웅덩이), 66%/33% 친위, 66% 노획 보급 수레,
// 첫 처치·반복 처치 보상, 전멸 시 보따리 절반, 같은 주기 재입장 3단계 직행.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4250);
G.newGame('knight',null,{seed:4250,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
const enter=()=>{G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);G.enterOuterSiege();return G.S.world.horde.cave;};
let c=enter(),w=G.S.world;const OS=D.OUTER_SIEGE;
ok(D.OUTER_GATE_PHASES.length===3 && D.OUTER_GATE_PHASES[1].patterns.some(x=>x.parts[0].type==='shield' && x.parts[0].hits===18),'3페이즈·결계 18타');
ok(JSON.stringify(D.OUTER_GATE_PHASES).match(/"type":"(sweep|lines|shield|ring|flurry|impact)"/g).length>=7,'패턴 6종 부품');
// 1~3단계를 건너뛰고 기둥을 부순다
const kill=o=>{o.hp=0;OuterSiege.broke(w,p,o);};
for(const o of c.objects.filter(o=>o.kind!=='siegePillar'))if(o.hp>0)kill(o);
OuterSiege.syncLocks(c);
ok(c.outer.stage===3,'3단계 '+c.outer.stage);
for(const o of c.objects.filter(o=>o.kind==='siegePillar'))kill(o);
const boss=w.horde.byId.get(c.bossId);
ok(boss && boss.kind==='outerGateLord' && boss.d.scale===.7,'수문장 철갑 집행관 등장(보라 집행자)');
print('scale '+boss.dungeonBoss.scale+' elite '+boss.elite+' d.scale '+boss.d.scale);
ok(boss.max===46000,'체력 46000 (1인) '+boss.max);
ok(Math.hypot(boss.x-OS.boss[0],boss.y-OS.boss[1])<4,'보스 자리 [36,8.5]');
p.maxhp=p.hp=1e9;[p.x,p.y]=[36,11];
const before=w.monsters.filter(m=>!m.dead && !m.boss).length;
boss.hp=Math.floor(boss.max*.65);for(let i=0;i<60;i++)G.update(dt);
const cart=c.objects.find(o=>o.kind==='siegeCart');
ok(cart && cart.hp===OS.lord.cart.hits,'66% → 노획 보급 수레');
ok(c.outer.addWave===1 && w.monsters.filter(m=>!m.dead && !m.boss).length>=before+6,'66% → 친위 합류');
const r0=p.inv.red||0,o0=p.inv.orange||0;kill(cart);
ok(p.inv.red-r0===30 && p.inv.orange-o0===4,'수레 → 빨강 +30 주황 +4');
// 결계 패턴: 18타면 3초 무방비
const f=c.fight;
ok(f.phase>=1,'2페이즈 진입 '+f.phase);
// 처치
p.lv=58;p.xp=0;const gear0=p.gearBag.length,xp0=p.xp,lv0=p.lv;
boss.hp=1;HordeTrial.hit(p,w,boss,10,false,{},null,true);for(let i=0;i<10;i++)G.update(dt);
ok(c.phase==='clear','군단장 처치 → 외성 제압');
const b=HordeCave.share(c,p);
ok(b.obsidianShard>=8 && b.siegeWedge>=4 && b.ash>=15 && (b.weapon+b.armor)>=6 && b.gold>=1600,'첫 처치 보상 '+JSON.stringify({o:b.obsidianShard,s:b.siegeWedge,a:b.ash,sc:b.weapon+b.armor,g:b.gold}));
const g6=p.gearBag.slice(gear0).concat(b.gear.filter(x=>typeof x==='object'));
ok(g6.some(it=>it.tier===6 && it.grade==='radiant'),'6티어 [빛] 1개 확정');
ok(p.xp!==xp0 || p.lv!==lv0,'XP 받음');
const st=G.siegeState().outer;
ok(st.cleared && st.firstEver && st.clears===1 && st.gateBroken && st.turretsDown,'주기 저장');
// 같은 주기 재입장: 3단계 직행 + 반복 보상
for(let i=0;i<60*3 && w.horde?.cave;i++){[p.x,p.y]=[c.map.exit.x,c.map.exit.y];G.update(dt);}
c=enter();w=G.S.world;
ok(c.outer.stage===3,'재입장 3단계 직행');
for(const o of c.objects.filter(o=>o.kind==='siegePillar'))kill(o);for(let i=0;i<5;i++)G.update(dt);
const boss2=w.horde.byId.get(c.bossId);boss2.hp=1;HordeTrial.hit(p,w,boss2,10,false,{},null,true);for(let i=0;i<10;i++)G.update(dt);
const b2=HordeCave.share(c,p);
ok(b2.siegeWedge>=2 && b2.obsidianShard===4 && b2.gold>=850,'반복 처치 쐐기 +2·파편 +4 '+b2.gold+' '+JSON.stringify({s:b2.siegeWedge,o:b2.obsidianShard,ph:c.phase,same:b2===b,cl:G.siegeState().outer.clears}));
ok(G.siegeState().outer.clears===2,'처치 2회');
// 전멸: 보따리 절반
const fake={gold:11,weapon:3,armor:0,east:0,gear:[],siegeWedge:3};const q={gold:0,inv:{},res:{},mats:{},gearBag:[]};
HordeCave.payShare(q,fake,true,0);
ok(q.gold===6 && q.res.siegeWedge===2 && q.mats.weapon===2,'전멸 정산 절반(올림)');
ok(G.siegeState().outer.gateBroken===true,'철문 파쇄 유지');
print('v242d-gate-boss 통과 · 단언 '+n+'개');
