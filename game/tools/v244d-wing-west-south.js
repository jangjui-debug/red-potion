// game/에서 jsc tools/v244d-wing-west-south.js -- .
// v2.44d 마왕성 3단계 작업 4(31부 3-2·3-3·6절): 서쪽 도가니 쇳물·적 포대, 남쪽 먹이통·역류 독, 병기창 총감·심연 포식수, 네 날개 맞물림, 집중 날개 주문서 2배.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4404);
G.newGame('knight',null,{seed:4404,selection:true});
let p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=60;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
const ds=G.siegeState();ds.outer.gateBroken=true;
const go=k=>{G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);G.enterDemonWing(k);return G.S.world.horde.cave;};
const out=c=>{[p.x,p.y]=[c.map.exit.x,c.map.exit.y];for(let i=0;i<120 && G.S.world.horde?.cave;i++)G.update(dt);};
const strikes=(w,o)=>{[p.x,p.y]=[o.x,o.y+1.2];let j=0;while(o.hp>0 && j++<400)CaveRooms.strike(w,p);return j;};
const kill=(w,m)=>HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
ok(D.DEMON_WING_PHASES.west.length===3 && D.DEMON_WING_PHASES.south.length===3 && D.MONSTERS.wingIronLord && D.MONSTERS.abyssDevourer,'서·남 군단장 3페이즈');
// 서: 포대·쇳물
let c=go('west'),w=G.S.world;p.maxhp=p.hp=1e9;
ok(c.objects.filter(o=>o.kind==='wingTurret' && o.hp>0).length===2,'서: 적 포대 2기');
for(let i=0;i<30;i++)G.update(dt);
ok(strikes(w,c.objects.find(o=>o.kind==='wingSeal'))>=18,'서쪽 깨기 전: 봉인 기둥 18타');
{ const [x0,y0]=D.DEMON_WING_MAPS.west.channel;const m=w.monsters.find(m=>!m.dead && !m.boss)||CaveRooms.spawn(w,p,1,['melee'],{x:x0+3,y:y0+4});[m.x,m.y]=[x0+3,y0+4];m.hp=m.max;
  const cr=c.objects.find(o=>o.kind==='wingCrucible');strikes(w,cr);ok(c.wing.floods.length===1,'도가니 부숨 → 쇳물 예고');
  [m.x,m.y]=[x0+3,y0+4];for(let i=0;i<60*2;i++){[m.x,m.y]=[x0+3,y0+4];G.update(dt);}
  ok(m.dead || m.hp<=m.max*.41,'수로 위 적 60% 피해'+(m.dead?'(쓰러짐)':'')); }
for(const o of c.objects.filter(o=>o.relic))strikes(w,o);
let boss=w.horde.byId.get(c.bossId);ok(c.wing.stage===3 && boss?.kind==='wingIronLord','병기창 총감');
kill(w,boss);for(let i=0;i<5;i++)G.update(dt);ok(ds.wings.west,'서 정복');out(c);
// 맞물림 ③: 서쪽 뒤 → 포대 침묵·2타·노획 포격 (북쪽 날개에서)
c=go('north');w=G.S.world;p.maxhp=p.hp=1e9;
ok(c.wing.conq.west && c.objects.filter(o=>o.kind==='wingTurret').every(o=>o.hp===0),'서 정복 → 북 적 포대 침묵');
for(let i=0;i<30;i++)G.update(dt);
{ const s=c.objects.find(o=>o.kind==='wingSeal');const j=strikes(w,s);ok(j===9,'서 정복 → 봉인 기둥 9타(1타=2) '+j); }
{ c.wing.bombAt=w.t;const before=c.flashes?.length||0;G.update(dt);ok(c.wing.bombAt>w.t,'노획 청록 포격 발사'); }
ok(/노획 포격/.test(DemonWings.status(c)),'배지: 노획 포격');
// 망령 증원(북은 아직이라 다른 날개에서): 북 날개 안에선 없음
ok(c.wing.key==='north' && !c.wing.shades,'북 날개 안엔 망령 증원 없음');
for(const o of c.objects.filter(o=>o.relic))strikes(w,o);boss=w.horde.byId.get(c.bossId);kill(w,boss);for(let i=0;i<5;i++)G.update(dt);ok(ds.wings.north,'북 정복');out(c);
// 외성: 서쪽 뒤 포대 침묵
G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
ds.outer.gateBroken=false;G.enterOuterSiege();
{ const c2=G.S.world.horde.cave;ok(c2.outer.westDown && c2.objects.filter(o=>o.kind==='siegeTurret').every(o=>o.hp===0),'서 정복 → 외성 포대 침묵'); out(c2); }
ds.outer.gateBroken=true;
// 남: 먹이통 역류 독, 동쪽 미정복이면 원거리 낙뢰 2발·북 정복이라 망령 증원 없음
c=go('south');w=G.S.world;p.maxhp=p.hp=1e9;
ok(c.wing.conq.north && /망령 증원 끊김/.test(DemonWings.status(c)),'북 정복 → 남 망령 증원 끊김');
for(let i=0;i<30;i++)G.update(dt);
c.wing.shadeAt=w.t;G.update(dt);ok(!c.wing.shades,'망령 증원 0');
c.wing.sboltAt=w.t;const nb=c.wing.bolts.length;G.update(dt);ok(c.wing.bolts.length>=nb+2,'동 미정복 → 원거리 낙뢰 2발');
ok(!c.outer,'외성 다녀온 뒤 날개에 외성 상태 안 남음');strikes(w,c.objects.find(o=>o.kind==='wingSeal'));
{ const tr=c.objects.find(o=>o.kind==='wingTrough');const m=CaveRooms.spawn(w,p,1,['melee'],{x:tr.x+2,y:tr.y+1});
  ok(m && m.kind==='blightBeast','남: 역병 마수');G.update(dt);ok(m.roomSpeed>=(m.baseSpeed||1)*1.19,'먹이통 성하면 마수 +20%');
  [m.x,m.y]=[tr.x+2,tr.y+1];m.hp=m.max;strikes(w,tr);ok(m.dead || (m.hp<=m.max*.66 && m.wingWeak),'먹이통 부숨 → 역류 독 35%'); }
for(const o of c.objects.filter(o=>o.relic))strikes(w,o);
boss=w.horde.byId.get(c.bossId);ok(boss?.kind==='abyssDevourer' && boss.max===58000,'심연 포식수 58000');
// 집중 날개 주문서
{ ds.focusWing='south';c.wing.focus=true;const sh=HordeCave.share(c,p),wb=sh.weapon|0,ab=sh.armor|0;kill(w,boss);for(let i=0;i<5;i++)G.update(dt);
  ok(((sh.weapon|0)-wb)+((sh.armor|0)-ab)>=10,'집중 날개 주문서 10장 이상'); }
ok(ds.wings.south,'남 정복');out(c);
// 동: 남 정복 → 독 바닥 없음, 4날개 완주 보너스 한 번
c=go('east');w=G.S.world;p.maxhp=p.hp=1e9;
ok(c.wing.noPoison && c.wing.conq.south,'남 정복 → 동 독 바닥 없음');
[p.x,p.y]=[12,27.5];p.hp=p.maxhp=100000;for(let i=0;i<30;i++)G.update(dt);for(const o of c.objects.filter(o=>o.kind==='wingSeal'))strikes(w,o);
for(const o of c.objects.filter(o=>o.relic))strikes(w,o);boss=w.horde.byId.get(c.bossId);
const seal0=HordeCave.share(c,p).legionSeal|0;kill(w,boss);for(let i=0;i<5;i++)G.update(dt);
ok(ds.allWingsBonus && (HordeCave.share(c,p).legionSeal|0)-seal0>=4+4,'4날개 완주 보너스(인장 +4 포함)');out(c);
// 재진입 지름길 + 보너스 한 번만
c=go('west');ok(c.wing.shortcut && c.wing.stage===2,'같은 주 재진입 = 지름길');
for(let i=0;i<30;i++)G.update(dt);for(const o of c.objects.filter(o=>o.relic))strikes(G.S.world,o);boss=G.S.world.horde.byId.get(c.bossId);const s1=HordeCave.share(c,p).legionSeal|0;kill(G.S.world,boss);for(let i=0;i<5;i++)G.update(dt);
ok((HordeCave.share(c,p).legionSeal|0)-s1===2,'재처치: 인장 2(주간 첫 처치 아님·보너스 없음)');
print('v244d-wing-west-south '+n+' ok');
