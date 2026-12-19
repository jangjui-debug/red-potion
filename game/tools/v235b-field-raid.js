globalThis.RP_OLD_DUNGEONS=true;   // v2.54a 레이드 판 새로 만들기 전 판(옛 레이드 층)을 그대로 검사한다 — 새 판은 v253a·v254a
// v2.35b 필드 레이드 「네 수호자의 제단」 1차: game/에서 jsc tools/v235b-field-raid.js -- . [분] [레벨] [파티수]
//   4파티 16명이 한 방에서 동서남북 수호자를 나눠 잡고(결속·부활 시계), 열린 가운데 태초왕을 잡고 나오는지.
var keepFieldFeel=true;const root='.',dt=1/30,K='four_altar',LV=+(arguments[2]||44),NP=+(arguments[3]||4);load('./tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const MIN=+(arguments[1]||DATA.raidRules(K).giveUpSec/60);
const CR=CaveRooms.config,cfg=CR[K],FR=DATA.FIELD_RAID;
// 1) 설정
ok(cfg.kind==='raid' && cfg.field && cfg.after===null && cfg.maxDepth===1 && DATA.raidRules(K).maxPlayers===16 && DATA.raidRules('jungle_altar').maxPlayers===12,'설정·규칙');
ok(D.WORLD_REGIONS.lost.altarSite?.dungeon===K && D.WORLD_REGIONS.lost.altarSite.approach,'입구');
for(const k of FR.order){
  ok(DATA.RAID_BOSS_PHASES['altar_'+k]?.length===3 && HordeTrial.monsterDef(FR.sides[k].kind),'수호자 '+k);
  ok(!/#(e0|ff|d0|c0)[0-4]/i.test(FR.sides[k].color),'빨강 아님 '+k);
}
for(const ph of [...FR.order.map(k=>DATA.RAID_BOSS_PHASES['altar_'+k]),DATA.RAID_BOSS_PHASES[K]].flat())for(const pt of ph.patterns)for(const part of pt.parts)ok(part.cap===(part.type==='flurry'?.22:.18) && (!part.release || part.release.cap===.22),'단발 상한');
// 2) 16명
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(2351);
window.SIM_WORKER=true;
G.newGame('knight','male',{seed:2351,race:'human',twoPrologue:true,skipPrologue:true});
const L0=G.S.p;if(L0.prologue)L0.prologue.done=true;
Object.assign(L0.regions.lost,{open:true,arrived:true,campFound:true});G.dev.moveRegion('lost',false,true,D.WORLD_REGIONS.lost.camp);
for(let i=0;i<5;i++)G.update(dt);
const w=G.S.world,all=[],heads=[],P=[['knight','archer','crossbow','wizard'],['knight','wizard','archer','mage'],['crossbow','wizard','knight','archer'],['archer','knight','wizard','crossbow']].slice(0,NP),SIZE=P.flat().length;
let lead=null;
for(const [pi,classes] of P.entries()){
  let head=null;
  for(const cls of classes){
    const p=!all.length?L0:G.addGuestBlob(null,'f'+pi+cls,{cls,gender:'female'});
    p.lv=LV;p.gold=40000;p.inv.red=400;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
    G.applyGearBench('normal',p.lv,p);G.dev.refreshStats(p);p.hp=p.maxhp;
    if(all.length){p.x=L0.x+all.length*.3;p.y=L0.y+pi;if(p.regions?.lost)Object.assign(p.regions.lost,{open:true,arrived:true,campFound:true});}
    const a=head?{aim:'xp',follow:head.id}:{aim:'raid',dungeon:K,raid:{id:'fr1',size:SIZE,lead:lead?.id||null}};
    ok(G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'sweep',homeRed:5,...a}),'시작 '+pi+cls);
    if(!head){head=p;heads.push(p);if(!lead)lead=p;}
    all.push(p);
  }
}
ok(lead.autoHunt.cave?.dungeon===K && lead.autoHunt.cave.entry,'대장 채비');
const rec={rooms:new Set(),max:0,maxActive:0,nan:0,downs:{},revives:0,openAt:0,sectors:null,wardMin:1,parts:new Set(),dead:0};let doneAt=0,enterAt=0,forced=null;
for(let i=0;i<MIN*60*30 && !doneAt;i++){
  G.update(dt);
  for(const p of all)p.gearEvents?.splice(0);
  const inst=w.instances.get(lead.caveId);
  if(lead.autoHunt.raidDone)doneAt=w.t;
  if(!inst)continue;
  enterAt||=w.t;
  rec.rooms.add(inst.id);rec.max=Math.max(rec.max,inst.memberIds.size);rec.maxActive=Math.max(rec.maxActive,inst.horde.active);
  const c=inst.horde.cave,A=c.altar;if(!A)continue;
  // 첫 수호자가 쓰러지면 부활 시계를 1초 남기고 당겨, 되살아나는지(체력 50%·결계 그대로) 본다
  if(!forced){const k=FR.order.find(k=>A.sides[k].down);if(k){forced={k,t:w.t};A.sides[k].downAt=w.t-FR.reviveSec+1;}}
  else if(!forced.seen && !A.sides[forced.k].down){const m=inst.horde.byId.get(A.sides[forced.k].id);forced.seen={ratio:m.hp/m.max,locked:c.lockedTiles.size,revives:A.revives};}
  for(const k of FR.order){const sd=A.sides[k];if(sd.down && !rec.downs[k])rec.downs[k]=Math.round(w.t-enterAt);
    const m=inst.horde.byId.get(sd.id);if(m && !m.dead && m.ward)rec.wardMin=Math.min(rec.wardMin,m.ward);if(sd.fight?.pattern)rec.parts.add(sd.fight.pattern.id);}
  if(c.fight?.pattern)rec.parts.add(c.fight.pattern.id);
  rec.revives=A.revives;if(A.opened && !rec.openAt)rec.openAt=Math.round(w.t-enterAt);
  rec.sectors=JSON.stringify(A.sectors);
  rec.dead=Math.max(rec.dead,inst.memberIds.size-[...inst.memberIds].filter(id=>{const a=G.S.players.get(id);return a&&a.hp>0;}).length);
  for(const m of inst.mons)if(!m.dead && (!Number.isFinite(m.hp)||!Number.isFinite(m.x)))rec.nan++;
  if(i%(30*30)===0)print('t',Math.round(w.t-enterAt),'phase',c.phase,'sides',JSON.stringify(FieldRaid.summary(c,inst.horde,w.t)),'active',inst.horde.active,'alive',[...inst.memberIds].filter(id=>G.S.players.get(id)?.hp>0).length);
}
print('field',lead.autoHunt.raidDone,'inside',((doneAt-enterAt)/60).toFixed(1)+'min','downs',JSON.stringify(rec.downs),'open',rec.openAt+'s','revives',rec.revives,'sectors',rec.sectors,'maxActive',rec.maxActive,'members',rec.max,'down',rec.dead,'wardMin',rec.wardMin.toFixed(2),'patterns',[...rec.parts].join('/'),'kills',all.map(a=>a.kills).join(','));
ok(forced?.seen && Math.abs(forced.seen.ratio-FR.reviveHp)<.02 && forced.seen.locked>300 && forced.seen.revives===1,'수호자 공명 부활(체력 50%·결계 잠김) '+JSON.stringify(forced));
ok(rec.nan===0,'NaN');
ok(rec.rooms.size===1 && rec.max===SIZE,'한 방 '+rec.max+'명');
ok(rec.wardMin<=.65,'사방 결속 -36%');
ok(Object.keys(rec.downs).length===4 && rec.openAt>0,'수호자 넷 → 결계 열림');
ok(lead.autoHunt.raidDone==='clear','필드 레이드 성공 '+lead.autoHunt.raidDone);
ok(all.some(a=>a.res?.sealCore>0),'봉인핵 정산');
print('v235b-field-raid 통과 · 단언 '+n+'개');
