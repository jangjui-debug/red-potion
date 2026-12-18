// game/에서 jsc tools/v249b-abyss-combat.js -- .
// v2.49b 37부 작업 2: 심연 단수 배율(마왕 110,000 → 5단 352,000, 졸개 ×3.2)·한 방 상한 42%·축복 6·저주 6 단위 동작·동시 활성 상한
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4901);
let p,ds;
function throneAt(tier){
  G.newGame('knight',null,{seed:4901+tier,selection:true});
  p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
  for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
  ds=G.siegeState();ds.outer.gateBroken=true;ds.inner.cleared=true;for(const k of ['north','east','west','south'])ds.wings[k]=true;
  ds.maxTier=5;ok(G.setDemonSiegeTier(p,tier),'단 고르기 '+tier);
  G.dev.moveRegion('siege_camp',false,true,D.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<3;i++)G.update(dt);
  ok(G.enterDemonThrone(),'왕좌 입장 '+tier+'단');
  for(let i=0;i<120;i++){p.hp=p.maxhp;G.update(dt);}
  const w=G.S.world,c=w.horde.cave;return {w,c,king:w.horde.byId.get(c.throne.kingId)};
}
// 1단: 그대로
{ const {w,c,king}=throneAt(1);
  ok(c.abyss && c.abyss.tier===1 && Abyss.isDemonSiege(c),'왕좌는 심연 던전');
  ok(king.max===110000,'1단 마왕 110,000 ('+king.max+')');
  ok(c.abyss.mods.curses.length===0 && c.abyss.mods.bless.length===1,'1단: 축복 1 · 저주 0'); }
// 5단: 체력 ×3.20 · 졸개도 · 상한
{ const {w,c,king}=throneAt(5);
  ok(c.abyss.tier===5 && king.max===352000,'5단 마왕 352,000 ('+king.max+')');
  ok(c.abyss.mods.curses.length===2,'5단 저주 2');
  const mobs=w.monsters.filter(m=>!m.dead && !m.boss && !m.abyssElite && m.d?.hp);
  const ratio=mobs.reduce((s,m)=>s+m.max/m.d.hp,0)/Math.max(1,mobs.length);
  ok(mobs.length>5 && Math.abs(ratio-3.2)<.05,'5단 졸개 체력 ×3.2 ('+ratio.toFixed(2)+', '+mobs.length+')');
  ok(mobs.every(m=>Math.abs((m.attackMul||1)/(m.elite?1:1)-1.9)<.5 || m.attackMul>=1.9),'졸개 공격 배율 1.9');
  let peak=0;for(let i=0;i<60*20;i++){p.hp=p.maxhp;G.update(dt);peak=Math.max(peak,w.monsters.filter(m=>!m.dead).length);}
  ok(peak<=c.map.cap+2,'왕좌 동시 활성 상한 '+peak+'/'+c.map.cap);
  // 한 방 상한 42%
  p.maxhp=p.hp=10000;const before=p.hp;HordeTrial.hurt(p,w,{x:p.x,y:p.y,dead:true,d:null},1e6,1);
  ok(before-p.hp<=4200+1,'한 방 상한 최대 체력 42% ('+(before-p.hp)+')');
  // 축복·저주 단위
  const A=c.abyss;A.mods={tier:5,bless:['breaker_might'],curses:['iron_oath','endless_vanguard'],blessMul:1.3,curseMul:1.25};
  ok(Math.round(Abyss.dealt(w,c,p,{boss:true},1000))===1325,'공성 강타 5단 보스 피해 +33%');
  ok(Abyss.count(c,10)===Math.round(10*1.6*(1+.24*1.25)),'증원 물량 ×1.6 × 검은 증원 +30% → '+Abyss.count(c,10));
  { const m={x:0,y:0,hp:1000,max:1000,elite:true,boss:false,dead:false};Abyss.prime(w,c,m);
    ok(m.abyssShield===Math.round(m.max*.14*1.25),'강철 맹약: 정예 보호막 '+m.abyssShield+'/'+m.max);
    const left=Abyss.dealt(w,c,p,m,m.abyssShield+50);ok(Math.round(left)===50 && m.abyssShield===0,'보호막이 먼저 받고 깨짐'); }
  A.mods={tier:5,bless:['vanguard_chorus'],curses:['frenzy_march'],blessMul:1.3,curseMul:1.25};
  ok(Math.round(Abyss.dealt(w,c,{ally:true},{},1000))===1390,'선봉 합창: 동료 공격 +39%');
  ok(Math.round(Abyss.taken(w,c,{ally:true,maxhp:1e9},{abyssDone:true},1000))===740,'선봉 합창: 동료 받는 피해 -26%');
  { const m={hp:100,max:100,baseSpeed:1,roomSpeed:1};Abyss.prime(w,c,m);ok(Math.abs(m.baseSpeed-1.25)<1e-9,'광란 돌격 이동 +25%'); }
  A.mods={tier:5,bless:['haste_draught'],curses:[],blessMul:1.3,curseMul:1};
  ok(Math.abs(Abyss.haste(w,p,'move')-.234)<1e-9,'질풍 진군 이동 +23%');
  // 끓는 약기운
  A.mods={tier:5,bless:['boiling_blood'],curses:[],blessMul:1.3,curseMul:1};
  { const near=w.monsters.filter(m=>!m.dead && !m.boss && !(m.ward===0)).slice(0,3);for(const m of near){m.x=p.x+.8;m.y=p.y;m.hp=m.max;}
    const all=w.monsters.filter(m=>!m.dead && Math.hypot(m.x-p.x,m.y-p.y)<=2.6),h0=all.reduce((s,m)=>s+m.hp,0);Abyss.drink(w,p);ok(all.reduce((s,m)=>s+Math.max(0,m.hp),0)<h0,'끓는 약기운: 물약 마실 때 둘레 피해'); }
  // 혼백 수확
  A.mods={tier:5,bless:['soul_harvest'],curses:[],blessMul:1.3,curseMul:1};
  { p.hp=1000;A.kills={};const dummy={elite:false,boss:false,x:p.x,y:p.y};for(let i=0;i<12;i++)Abyss.onKill(w,c,p,dummy);ok(p.hp===1000+Math.round(10000*.13)||Math.abs(p.hp-(1000+10000*.13))<1,'혼백 수확: 12처치마다 13% 회복 ('+p.hp+')'); }
  // 사슬 파쇄 · 흑요석 친위 폭발
  A.mods={tier:5,bless:['chain_shatter'],curses:['obsidian_captains'],blessMul:1.3,curseMul:1.25};
  { const o=w.monsters.find(m=>!m.dead && !m.boss && !m.elite);o.x=p.x+1;o.y=p.y;o.hp=o.max;const e={elite:true,boss:false,x:p.x,y:p.y,max:1000};
    Abyss.onKill(w,c,p,e);ok(o.hp<o.max && o.stunUntil>w.t,'사슬 파쇄: 정예 격파 → 둘레 졸개 피해·경직');
    ok(A.hazards.length===1 && A.hazards[0].color==='#8c52ff','흑요석 친위: 보라 예고 원');
    p.maxhp=p.hp=10000;p.x=e.x;p.y=e.y;ok(A.hazards[0].at-w.t>1.05,'예고 1.1초');A.hazards[0].at=w.t-.01;Abyss.tick(w,c,dt);
    ok(p.hp<10000 && A.hazards.length===0,'예고 1.1초 뒤 폭발 ('+p.hp+')'); }
  // 심연 탄막 · 공명 여진
  A.mods={tier:5,bless:[],curses:['abyss_barrage','echo_shock'],blessMul:1,curseMul:1.25};A.barrageAt=w.t;A.echoAt=w.t;
  { const k=w.monsters.find(m=>m.boss && !m.dead);if(k){k.x=p.x+3;k.y=p.y;}
    Abyss.tick(w,c,dt);ok(A.hazards.length===3,'심연 탄막 2 + 공명 여진 1 예고 원 ('+A.hazards.length+')');
    ok(A.hazards.every(z=>!/^#(f|e|d)[0-9a-f]0{2,}|#ff[0-6]/i.test(z.color)),'예고 색에 빨강 없음'); }
}
// 보복 역침공은 변주 없이 단수 배율만(결정 ③) — 본성은 Abyss 대상이 아님
ok(!Abyss.isDemonSiege({dungeon:'cave'}) && !Abyss.isDemonSiege({dungeon:'waste_smelter'}),'일반 던전은 배율 없음');
print('v249b-abyss-combat 통과 · 단언 '+n+'개');
