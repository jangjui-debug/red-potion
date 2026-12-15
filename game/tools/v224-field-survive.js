// game/에서 jsc tools/v224-field-survive.js. 변경 전도 같은 조건으로 측정한다.
const root='.';
globalThis.keepFieldFeel=true;
globalThis.keepCritEnabled=true;
load('./tools/party-engine.js');
const failures=[];
function target(ok,label){if(!ok) failures.push(label);}
const seed=331, rates={};
function hunt(id,cls,lv){
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde','1');
  Math.random=rng(seed);
  G.newGame(cls,'male',{seed,race:'human',twoPrologue:true,skipPrologue:true});
  const p=G.S.p, r=D.WORLD_REGIONS[id];
  if(id!=='basin'){
    Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
    G.dev.moveRegion(id,false,true,r.camp);
  }
  if(r.outerHorde){
    const nests=r.meadow.nests.filter(n=>!n.party),groups=G.S.world.fieldHorde.groups;
    const groupCount=nests.reduce((sum,n)=>sum+Object.keys(n.mix).length,0);
    check(groups.length===groupCount,'일반 무리 수 '+id);
    let index=0;
    for(const nest of nests) Object.entries(nest.mix).forEach(([kind,count],k)=>{
      const members=groups[index++].members;
      check(members.filter(m=>!m.elite && m.kind===kind).length===Math.max(6,count*3),'일반 몹 수 '+id);
      check(members.filter(m=>m.elite).length===Number(k===0),'둥지당 첫 분대에만 정예 '+id);
    });
  }
  p.lv=lv;
  G.applyGearBench('normal',lv,p);
  p._statDirty=true;F.refreshStats(p);p.hp=p.maxhp;
  p.inv.red=120;p.gold=5000;
  const heal=G.potHeal('red',p), kills=p.kills||0;
  check(G.dispatch({type:'autoHunt',op:'start',aim:'xp',route:'sweep',homeRed:5}),'자동 사냥 시작 '+id);
  let deaths5=0,deaths=0,wasDead=false,gear=0,picked=0;
  for(let tick=1;tick<=18000;tick++){
    G.update(1/30);
    for(const e of p.gearEvents?.splice(0)||[]){
      if(e.grade)gear++;
      else if(e.text && /획득|잿가루/.test(e.text))picked++;
    }
    if(p.dead && !wasDead) deaths++;
    wasDead=p.dead;
    if(tick===9000) deaths5=deaths;
  }
  const rate=(p.kills-kills)/10;
  print([id,cls,lv,heal,gear,picked,deaths5,deaths,rate].join('\t'));
  check(p.autoHunt.on && D.worldRegion(G.S.region).id===id,'같은 땅에서 10분 '+id);
  if(cls==='knight'){
    // 생존 기준은 권장 레벨 이상에 적용한다. 만렙 30의 밀림 진입은 별도 실측이다.
    if(id==='basin' || lv>=r.levels.entry){
      target(deaths5===0,id+' Lv'+lv+' 5분 무사망');
      target(deaths<=1,id+' Lv'+lv+' 10분 쓰러짐 ≤1');
    }
    if(id!=='basin')target(gear>=2,id+' 10분 장비 ≥2');
  }
  return rate;
}
// 안전 장치로 땅이 바뀌면 다른 땅의 드랍·사망까지 섞인다.
D.AUTO_HUNT.safety.deaths=Infinity;
print('땅\t직업\t레벨\t빨간 물약\t장비\t습득·분해\t5분 쓰러짐\t10분 쓰러짐\t분당 처치');
for(const id of ['basin','steppe','desert','plateau','waste','canyon','taiga','swamp','volcano','ice','jungle']){
  hunt(id,'knight',id==='basin'?5:D.WORLD_REGIONS[id].levels.entry);
}
// 밀림 권장 34는 현재 만렙보다 높다. 실제 입장 가능한 만렙도 따로 잰다.
hunt('jungle','knight',D.MAX_LV);
hunt('basin','knight',1);
for(const cls of ['knight','archer','wizard','crossbow']){
  rates[cls]=hunt('steppe',cls,14);
  if(cls!=='knight' && rates[cls]<rates.knight*.65) print('경고(v2.25a 미달, 다음에 고칠 것): '+cls+' 기사 대비 '+(rates[cls]/rates.knight*100).toFixed(1)+'%');
}
// 같은 채널의 주인이 손님의 장비·주문서·경험치를 가져가지 않는지 실제 줍기까지 확인한다.
function checkGuest(){
  G.newGame('knight','male',{seed,twoPrologue:true,skipPrologue:true});
  const r=D.WORLD_REGIONS.canyon;
  G.dev.moveRegion('canyon',false,true,r.camp);
  const w=G.S.world,host=w.localActor,guest=G.addGuest(host,'guest');
  guest.autoAsh=0;
  const gear0=host.gearBag.length, sc=p=>p.mats.weapon+p.mats.armor;
  const hostSc=sc(host),guestSc=sc(guest);
  guest.x=host.x+6;guest.y=host.y;
  for(let i=0;i<200;i++) KnightGear.reward(guest,w,'canyon','elite',host);
  const mark=w.fieldHorde.gearMarks.find(m=>m.item);
  check(mark && !Object.hasOwn(guest.inv,'canyon') && sc(host)===hostSc && sc(guest)>guestSc,'손님에게만 바깥 땅 주문서');
  G.update(1/30);
  check(w.fieldHorde.gearMarks.includes(mark) && mark.owner===guest.id && host.gearBag.length===gear0,'주인은 손님 장비를 줍지 않음');
  guest.x=mark.x;guest.y=mark.y;
  G.update(1/30);
  check(guest.gearBag.includes(mark.item) && host.gearBag.length===gear0,'손님이 바깥 땅 장비를 주움');
  for(let conc=0;conc<=3;conc++){
    guest.maxhp=200;
    const low=G.potHeal('red',guest,conc);
    guest.maxhp=800;
    const pct=[.01,.013,.016,.02][conc];
    check(G.potHeal('red',guest,conc)-low===Math.round(800*pct)-Math.round(200*pct),'농도별 최대체력 회복 '+conc);
  }
  const hostXp=host.xp;
  for(const [lv,auto,boss,xp,loss] of [[5,true,false,1000,Math.floor(D.XP_NEXT[4]*.005)],
    [21,true,false,1000,Math.floor(r.outerHorde.xp*D.AUTO_HUNT.reward*20)],
    [21,true,false,2,2],[21,false,false,1000,Math.floor(D.XP_NEXT[20]*.05)],[21,true,true,1000,0],[D.MAX_LV,true,false,1000,0]]){   // v2.35d 최고 레벨 30→54
    Object.assign(guest,{lv,xp,dead:true,bossDeath:boss,autoHunt:{on:auto}});
    G.withActor(guest.id,()=>G.respawn());
    check(guest.xp===xp-loss && host.xp===hostXp,'손님 사망 손실 '+[lv,auto,boss,xp,loss]);
  }
}
checkGuest();
check(!failures.length,'목표 미달 '+failures.join(', '));
