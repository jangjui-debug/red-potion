globalThis.RP_OLD_DUNGEONS=true;   // v2.54a 레이드 판 새로 만들기 전 판(옛 레이드 층)을 그대로 검사한다 — 새 판은 v253a·v254a
// game/ 에서 jsc tools/v235h-field-raid2.js -- .
// 실제 방을 여는 고정 시드. 경계값 검사는 별도 판, 아래 두 실전은 시간·피해·부활 모두 무개입.
var keepFieldFeel=true,keepCritEnabled=true;
const root='.',dt=1/30,K='four_altar';
load('./tools/party-engine.js');
let n=0;
const ok=(v,msg)=>{n++;check(v,msg);}, FR=D.FIELD_RAID, R=FR.remnant;
const cfg=CaveRooms.config[K];
ok(cfg.level===48 && cfg.tier===5 && cfg.bossHp===5.6 && cfg.damage.join()==='1.75,1.55,1.65','2차 난이도');
ok(cfg.land==='lost' && cfg.after===null,'환초 개방 위치');
function start(LV,NP){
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
  return {w,lead,heads,all};
}
// 틱 안에서만 실제 방 명단·격자·전투 API가 연결된다.
function boundary(pair){
  const {w,all}=start(44,2),tick=FieldRaid.tick;
  let tested=false;
  FieldRaid.tick=function(world,p,step,api,alive){
    const result=tick(world,p,step,api,alive);
    if(tested || alive.length!==all.length)return result;
    tested=true;
    const h=w.horde,c=h.cave,A=c.altar,a=all[1],combat=h.twoApi;
    const hit=m=>HordeTrial.hit(a,w,m,m.max*10,false,combat,{noCrit:true},true);
    const down=k=>hit(h.byId.get(A.sides[k].id));
    const advance=()=>tick(w,p,0,api,alive);
    const move=HordeTrial.twoMove(a,w),speed=combat.speed(a),range=combat.range(a),red=HordeTrial.twoRedHeal(a,w);
    const pots=all.map(o=>[o.inv.red,o.inv.orange||0]);
    down('east');
    ok(all.every((o,i)=>o.inv.red===pots[i][0]+12 && o.inv.orange===pots[i][1]+2),'전원 보급');
    ok(A.blessings.east && close(HordeTrial.twoMove(a,w),move*1.1) && close(combat.speed(a),speed*1.1),'동 이동·공속');
    ok(!FieldRaid.bonus({...a},w,'east') && !FieldRaid.bonus(a,{...w,horde:null},'east'),'다른 방·들판');
    A.sides.east.downAt=w.t-FR.reviveSec;
    advance();
    ok(!A.blessings.east && close(combat.speed(a),speed) && close(HordeTrial.twoMove(a,w),move),'부활 회수');
    down('east');
    const loss=fn=>{a.hp=a.maxhp;fn();const v=a.maxhp-a.hp;a.hp=a.maxhp;return v;};
    const hurt=()=>HordeTrial.hurt(a,w,{},120);
    const before=loss(hurt);
    down('west');
    ok(close(loss(hurt),(before-10)*.92),'서 방어·감쇄 '+before+' '+loss(hurt));
    down('north');
    ok(close(combat.range(a),range*1.12),'북 사거리');
    const random=w.critRng,rate=G.critRateOf(a);
    w.critRng=()=>(rate+9.99)/100;
    ok(G.rollCrit(a,w),'북 치명타 보너스');
    w.critRng=()=>(rate+10.01)/100;
    ok(!G.rollCrit(a,w),'북 치명타 상한');
    w.critRng=random;
    down('south');
    ok(A.opened && FR.order.every(k=>A.blessings[k]),'축복 중첩');
    ok(close(HordeTrial.twoRedHeal(a,w),red*1.2),'남 회복');
    a.hp=1;a.twoFight.next=w.t+1;
    const orange=a.inv.orange;
    HordeTrial.twoTick(a,w,combat);
    ok(a.inv.orange===orange-1 && close(a.hp,1+(D.TWO_BUTTON.orangeHeal+G.vitPotBonus('orange',a))*1.2),'남 주황 물약');
    a.hp=a.maxhp-30;
    hit(w.monsters.find(m=>!m.elite && !m.dead));
    ok(a.hp===a.maxhp-27,'남 호위 처치 회복 '+(a.maxhp-a.hp));
    const b=c.fight.m,f=c.fight;
    f.action={type:'shield',hitsLeft:32,part:{pass:.45,down:4}};
    const tap=()=>HordeTrial.hit(a,w,b,10,false,combat,{noCrit:true},true);
    for(let i=0;i<15;i++)tap();
    ok(f.action.hitsLeft===2,'방패 15회');
    tap();ok(!f.action && f.down===4,'방패 16회');
    b.hp=b.max*R.atHp+1;advance();
    ok(!A.deadline && A.waves===1,'35% 직전');
    const order=FR.order;
    const rng=w.rng;
    FR.order=[...pair,...order.filter(k=>!pair.includes(k))];
    w.rng=()=>0;
    try{b.hp=b.max*R.atHp;advance();}finally{w.rng=rng;FR.order=order;}
    const cores=Object.values(A.cores).map(x=>h.byId.get(x.id));
    ok(cores.length===2 && pair.every(k=>A.cores[k]) && A.deadline===w.t+35,'핵 둘·시계');
    ok(cores.every(m=>m.immobile && m.max===Math.round(m.d.hp*D.FIELD_RAID.remnant.coreHp) && m.x===c.map.shrines[m.remnant].x),'핵 위치·체력');
    ok(new Set(Object.values(A.cores).map(x=>x.lead)).size===2,'별동대 중복 없음');
    const interval=b.dungeonBoss.interval;
    const skill=v=>loss(()=>FieldRaid.partsApi(w,c,f).hurt(v,b,false,{type:'ring',cap:FR.cap},a));
    ok(close(skill(10000),a.maxhp*.18),'기본 단발 상한');
    A.deadline=w.t+dt;advance();
    ok(!Object.keys(A.reclaimed).length,'시간 전 미발동');
    A.deadline=w.t;advance();
    ok(cores.every(m=>m.dead) && pair.every(k=>A.reclaimed[k]),'정각 미파괴 권능');
    if(A.reclaimed.east){
      ok(close(b.dungeonBoss.interval,interval*.75) && b.ward===.65,'질풍 주기·강철 감쇄');
      ok(close(skill(100),loss(()=>HordeTrial.hurt(a,w,b,100*D.HORDE_CAVE.bossDamage*2*1.15))),'질풍 피해');
    }else{
      ok(close(skill(10000),a.maxhp*.23),'성좌 상한');
      ok(close(skill(100),loss(()=>HordeTrial.hurt(a,w,b,100*D.HORDE_CAVE.bossDamage*2*1.25))),'성좌 피해');
      const hp=b.hp,active=h.active;
      A.nextAdds=w.t;tick(w,p,1,api,alive);
      ok(close(b.hp-hp,b.max*.006) && h.active===active+8 && A.nextAdds===w.t+12,'남 재생·증원');
      A.healed=b.max*.249;
      tick(w,p,1,api,alive);
      ok(close(A.healed,b.max*.25),'누적 재생 한도');
    }
    advance();ok(!Object.keys(A.cores).length && A.waves===2,'한 번만 생성');
    return result;
  };
  try{for(let i=0;i<3600 && !tested;i++)G.update(dt);}finally{FieldRaid.tick=tick;}
  ok(tested,'경계 판 진입');
  const blob=G.guestBlob(all[1].id);
  ok(blob && !/blessings|reclaimed|remnant/.test(blob),'저장본에 축복·핵 없음');
  const loaded=G.addGuestBlob(blob,'reloaded');
  ok(loaded && !loaded.caveInput && !loaded.caveId && !FieldRaid.bonus(loaded,w,'east'),'불러온 대원은 축복 없음');
}
boundary(['east','west']);
boundary(['north','south']);

function run(lv,parties){
  const {w,lead,all}=start(lv,parties),fallen=new Set(),seen=new Set(),damaged=new Set();
  const orig=FieldRaid.breakCore;
  let entered,done,room,won=0,claimed=[],max=0,scaled=false;
  FieldRaid.breakCore=(world,c,m)=>{
    const stock=all.map(a=>a.inv.red);
    orig(world,c,m);
    if(world.t<c.altar.deadline){
      won++;
      ok(all.every((a,i)=>a.hp<=0 || a.inv.red===stock[i]+6),'핵 보급');
      ok(c.fight.m.breakUntil>=world.t+1.5,'태초왕 경직');
    }
  };
  try{
    for(let i=0;i<D.RAID_RULES.giveUpSec/dt;i++){
      G.update(dt);
      for(const a of all){
        a.gearEvents?.splice(0);
        if(a.caveId && (a.hp<=0 || a.dead))fallen.add(a.id);
      }
      if(lead.autoHunt.raidDone){done=w.t;break;}
      const inst=w.instances.get(lead.caveId);
      if(!inst)continue;
      entered??=w.t;
      room=inst.horde.cave;
      const A=room.altar;
      if(!A)continue;
      if(!scaled && A.guardN===all.length){
        scaled=true;
        ok(FR.order.every(k=>{
          const m=inst.horde.byId.get(A.sides[k].id);
          return m.max===Math.round(m.d.hp*46*(1+(all.length-8)*.05));
        }),'늦게 합류한 인원도 수호자 체력에 반영');
      }
      if(Object.keys(A.reclaimed).length)claimed=Object.keys(A.reclaimed);
      for(const x of Object.values(A.cores)){
        const m=inst.horde.byId.get(x.id);
        if(!seen.has(m.id)){
          ok(m.max===Math.round(m.d.hp*D.FIELD_RAID.remnant.coreHp*(1+Math.max(0,all.length-8)*.1)),'인원 비례 핵 체력');
          ok(FieldRaid.goal(room,all.find(a=>a.id===x.lead),inst.horde)===m,'파티장 목표');
          seen.add(m.id);max=m.max;
        }
        if(m.hp<m.max)damaged.add(m.id);
      }
    }
  }finally{FieldRaid.breakCore=orig;}
  ok(scaled,'전원 합류');
  ok(seen.size===2 && damaged.size===2,'자동 사냥 두 핵 실타격');
  ok(lead.autoHunt.raidDone==='clear','실전 성공 '+lead.autoHunt.raidDone);
  const A=room.altar;
  ok(!A.deadline && !Object.keys(A.blessings).length && !Object.keys(A.cores).length && !Object.keys(A.reclaimed).length,'종료 정리');
  ok(all.every(a=>!FieldRaid.bonus(a,w,'east')),'퇴장 후 미적용');
  print('Lv'+lv,all.length+'인', (done-entered).toFixed(1)+'초','전사',fallen.size,'부활',A.revives,'핵 체력',max,'파괴',won,'권능',claimed.join(',')||'-');
  return won;
}
const wins=run(40,4)+run(44,2);
ok(wins>0,'자동 사냥 핵 파괴');
print('v235h-field-raid2 통과 · 단언 '+n+'개');
