// jsc tools/v188-gear2.js -- . [bot]
const root=arguments[0] || '.';
const originalRead=readFile;
globalThis.readFile=function(path,...args){
  const source=originalRead(path,...args);
  return path.endsWith('/js/game.js')?source.replace('  window.GAME = {','  window.gearProbe={hordeApi};\n  window.GAME = {'):source;
};
load(root+'/tools/party-engine.js');
globalThis.readFile=originalRead;
const K=KnightGear,grades=['rough','forged','radiant'],dt=.05;
const command=(op,fields={})=>G.dispatch({type:'knightGear',op,...fields});
function verify(){
  G.newGame('knight',null,{seed:188});
  const p=G.S.p,w=G.S.world,sample={rng:rng(188)};
  const kinds=Object.keys(D.KNIGHT_GEAR.names);
  for(const [index,grade] of grades.entries()){
    check(K.base({grade},10)===[10,11,13][index] && K.base({grade},0)===index,'기본 배율·최소 가산');
    for(let j=0;j<2000;j++){
      const it=K.generate(p,sample,grade,kinds[j%6]),seen=new Set();
      for(const {key,value} of it.options){
        const [,,slots,ranges]=D.GEAR_OPTIONS[key], [lo,hi]=ranges[index];
        check(slots.includes(K.slotOf(it.kind)) && Number.isInteger(value) && value>=lo && value<=hi,'옵션 범위 '+key);
        seen.add(key);
      }
      check(it.options.length===index+1 && seen.size===it.options.length,'옵션 칸');
    }
  }
  for(const [source,odds] of Object.entries(D.GEAR_DROP)){
    // Stratify the single uniform draw to include even the 0.01% cell in a finite sample.
    const counts=[0,0,0];let total=0;
    for(let j=0;j<100000;j++){
      const k=grades.indexOf(K.roll({rng:()=>(j+sample.rng())/100000},source));
      if(k>=0){counts[k]++;total++;}
    }
    check(counts.every((n,i)=>odds[i]===0?n===0:Math.abs(n/100000/odds[i]-1)<=.10),'출처 '+source);   // v2.49g 확률 0인 칸(마왕 첫 토벌 [빛] 확정)은 0번이어야
    const runs=[];
    for(let r=0;r<10;r++){
      let hits=0;
      for(let j=0;j<100000;j++) if(K.roll(sample,source)) hits++;
      runs.push(hits);
    }
    const mean=runs.reduce((a,b)=>a+b)/runs.length,expected=odds.reduce((a,b)=>a+b)*100000;
    check(Math.abs(mean/expected-1)<=.10,'독립 난수 '+source+' '+mean);
    print(source,'10만회 평균',mean,'범위',Math.min(...runs),Math.max(...runs),'등급 층화',counts.join('/'));
  }
  const equipped=p.gear,old={...equipped};
  equipped.weapon=K.item(p,'sword');equipped.shield=K.item(p,'shield');equipped.belt=K.item(p,'belt');
  const probes={
    atk:()=>G.gearAtk(p),def:()=>G.gearDef(p),hp:()=>{F.refreshStats(p);return p.maxhp;},
    str:()=>G.carryMax(p),weight:()=>G.carryMax(p),potion:()=>G.potHeal('red',p),
    reduce:()=>-K.incoming(p,w,9),block:()=>-K.incoming(p,{rng:()=>0},9),
    siphon:()=>{p.hp=1;p.gearKills=0;for(let i=0;i<3;i++) K.healKill(p);return p.hp;},
  };
  for(const key of Object.keys(D.GEAR_OPTIONS)){
    const slot=D.GEAR_OPTIONS[key][2][0],obj=equipped[slot];
    const h=HordeTrial.create({weapon:2}),world={t:10,rng:()=>.5,horde:h,monsters:[],players:[p]};
    Object.assign(p,{x:30,y:30,aimX:1,aimY:0,fieldWeapon:2,autoSwing:false});
    const api=gearProbe.hordeApi;
    let probe=probes[key];
    if(key==='reflect'){
      HordeTrial.spawn(p,world,1,false);const m=world.monsters[0];m.hp=100;
      probe=()=>{const hp=m.hp;HordeTrial.hurt(p,world,m,2);return hp-m.hp;};
    }
    if(!probe) probe=()=>{
      if(key==='move'){
        p.x=30;p.y=30;p.destination={x:31,y:30};p.lockT=0;
        HordeTrial.tick(p,world,.05,api);return p.x;
      }
      if(key==='multi'){
        h.settings.mode=2;
        if(!world.monsters.length) HordeTrial.spawn(p,world,8,false);
        for(const m of world.monsters){m.x=p.x+.2;m.y=p.y;HordeTrial.index(h,m);}
      }
      HordeTrial.swing(p,world,null,api);
      return key==='speed'?1/p.atkCd:key==='range'?p.hordeSwing.range:p.hordeSwing.targetIds.length;
    };
    const before=probe();obj.options=[{key,value:2}];const after=probe();obj.options=[];
    check(after>before,'전투 적용 '+key+' '+before+'/'+after);print('옵션',key,before,after);
  }
  Object.assign(equipped,old);F.refreshStats(p);
  const make=(kind,grade,opts=[],lv=0)=>Object.assign(K.item(p,kind,lv),{grade,options:opts});
  const sword=make('sword','forged',[{key:'atk',value:2}],4);
  check(K.score(sword)===(1+5+2)*10,'점수');
  check(K.symbol(p,sword)==='신','첫 무기');
  p.gearBag.push(sword);
  check(K.symbol(p,{...sword})==='=' && K.symbol(p,{...sword,lv:7})==='▲' && K.symbol(p,{...sword,lv:0})==='▼','점수 비교');
  const spear=make('spear','rough'),shield=make('shield','radiant',[{key:'def',value:3}]);
  const backup=make('sword','rough');p.gearBag.push(spear,shield,backup);
  command('star',{id:backup.id});
  while(p.gearBag.length<8) p.gearBag.push(K.item(p,'belt'));
  check(K.cycle(p)==='ok' && p.gear.weapon===spear,'순환 창');
  check(K.cycle(p)==='ok' && p.gear.weapon===backup && p.gear.shield===shield,'수동 대표');
  p.gearBag.push(K.item(p,'armor'));
  check(K.cycle(p)==='ok' && p.gear.weapon.kind==='greatsword' && p.gear.shield===shield && !K.bonus(p,'def') && p.gearBag.length===8,'가방 만원 방패 대기');
  p.gearBag=[];p.gear.armor=make('armor','forged',[],4);p.gearAsh=0;p.mats.armor=2;
  [p.x,p.y]=D.FIELD1.spawn;w.rng=()=>.99;check(command('enhance',{slot:'armor'})==='boom' && !p.gear.armor && p.gearAsh===11 && p.mats.armor===1,'파괴·환급 없음');
  w.rng=()=>0;
  for(const level of [0,5,6,11,12]){
    const it=make('spear','forged',[],level);p.gearBag=[it];p.mats.weapon=1;
    const result=command('enhance',{id:it.id});
    check(level===12?result==='최대 강화' && p.mats.weapon===1:result==='ok' && it.lv===Math.min(12,level+(level<6?2:1)) && !p.mats.weapon,'대장간 실제 도약 '+level);
  }
  p.gearBag=[];
  for(const [idx,grade] of grades.entries()){
    const it=make('armor',grade,[],3),old=p.gold;p.gearBag.push(it);
    check(command('sell',{id:it.id})==='ok' && p.gold-old===[60,90,165][idx],'판매가 '+grade);
  }
  for(let lv=0;lv<12;lv++){
    let leaps=0;
    for(let i=0;i<10000;i++){
      const next=K.advance(lv,sample);if(next===lv+2) leaps++;check(next<=12,'상한');
    }
    check(lv<=5?Math.abs(leaps/10000-.2)<.02:leaps===0,'도약 '+lv);
  }
  let forged=0;p.gold=1000000;p.gearAsh=150000;w.rng=sample.rng;
  for(let i=0;i<10000;i++){
    check(K.action(p,{op:'cast',key:'belt'},w)==='ok','주조');
    const it=p.gearBag.pop();check(it.kind==='belt' && grades.indexOf(it.grade)>0,'주조 종류');forged+=it.grade==='forged';
  }
  check(!p.gold && !p.gearAsh && Math.abs(forged/10000-.8)<.02,'주조 차감·확률');
  const low=()=>make('armor','rough');p.gear.armor=make('armor','forged',[],4);
  for(let mode=0;mode<3;mode++){
    p.autoAsh=mode;p.gearBag=[];p.gearAsh=0;K.receive(p,low());K.receive(p,make('armor','forged'));
    check(p.gearAsh===[0,1,4][mode],'자동 분해 '+mode);
  }
  const good=make('armor','forged',[{key:'def',value:2}],0);
  p.gear.armor.lv=0;K.receive(p,good);check(p.gearBag.includes(good),'상향 보관');
  const first=make('sword','rough');K.receive(p,first);check(p.gearBag.includes(first),'새 종류 보관');
  const locked=low(),star=low(),up=low(),special=K.item(p,'armor',0,'thick'),best=make('belt','radiant');
  locked.locked=true;star.star=true;up.lv=1;p.gearBag=[locked,star,up,special,best,low(),low(),low()];
  const shiny=make('spear','radiant');K.receive(p,shiny);check(p.gearBag.includes(shiny) && p.gearBag.length===8,'자리 확보');
  p.gearBag=[locked,star,up,special,best,shiny,low(),low()];
  p.gear.armor.lv=7;const ash=p.gearAsh;G.tidyUp(p,w);
  check(p.gearAsh===ash+2 && [locked,star,up,special,best,shiny].every(it=>p.gearBag.includes(it)),'마을 정리 보호');
  p.gearBag.forEach(i=>i.locked=true);while(p.gearBag.length<8)p.gearBag.push(Object.assign(low(),{locked:true}));
  check(K.receive(p,make('belt','radiant')).includes('가득'),'만원 보호');
  p.gearBag=[good,locked];G.saveGame();const saved=G.readSave();check(G.loadGame(),'로드');
  check(G.S.p.gearAsh===p.gearAsh && G.S.p.autoAsh===2 && JSON.stringify(G.S.p.gearBag)===JSON.stringify(saved.gearBag),'개인 저장');
  const legacy={id:'legacy',cls:'knight'};K.restore(legacy,{gear:{weapon:{lv:4},armor:{lv:0}}});
  check(!legacy.gear.weapon.grade && !legacy.gear.weapon.options.length && legacy.autoAsh===1 && !legacy.gearAsh,'옛 저장');
  check(D.GEAR.weaponTable.join()==='0,1,2,3,5,6,8,14,16,19,23,27,32' && D.GEAR.armorTable.join()==='0,1,2,3,4,5,6,9,10,12,14,16,19' && D.GEAR.shieldTable.join()==='0,1,2,3,5,6,7,9,10,11,12,13,15' && D.GEAR.beltTable.join()==='0,1,2,3,5,6,7,9,10,11,12,13,15','강화 표');
  load(root+'/tools/basin-fixture.js');
  const field=enter(2),owner=field.localActor,marks=field.fieldHorde.gearMarks=[];
  const peer={...owner,id:'friend',gear:{...owner.gear},gearBag:[],inv:{...owner.inv},mats:{...owner.mats}};
  owner.autoAsh=0;peer.autoAsh=0;
  [owner.x,owner.y]=[118.5,96.5];peer.x=owner.x;peer.y=owner.y;
  field.rng=()=>0;
  K.award(peer,field,'squad',owner,marks,true);
  check(marks[0].owner===peer.id && marks[0].until-field.t===45,'들판 귀속·수명');
  G.update(.05);check(!owner.gearBag.length && marks.length===1,'타인 장비 줍기 제외');
  K.award(owner,field,'squad',owner,field.fieldHorde.gearMarks,true);G.update(.05);
  check(owner.gearBag.length===1 && field.fieldHorde.gearMarks.every(m=>m.owner!==owner.id),'바닥 장비 줍기');
  print('v1.88 장비 검사 통과');
}
if(arguments[1]!=='bot') verify();

function measureGear(){
  // Use the same room traversal, skill buttons and potion threshold as v1.86.
  const fixture=readFile(root+'/tools/v186-horde-cave.js');
  const cmd=(type,fields={})=>G.dispatch({type,...fields});
  const definitions=fixture.slice(fixture.indexOf('function setup('),fixture.indexOf('function functional('));
  const [start,walk]=Function('command','G','D','F','check',definitions+'\nreturn [setup,ahead];')(cmd,G,D,F,check);
  function cave(seed,upgraded) {
    const {p,w,c}=start(seed,2);p.autoAsh=0;
    const roll={rng:rng(seed)};
    for(const kind of ['sword','shield','armor','belt']){
      const it=upgraded?K.generate(p,roll,'forged',kind):K.item(p,kind);
      it.lv=upgraded?4:0;p.gear[K.slotOf(kind)]=it;
    }
    F.refreshStats(p);p.hp=p.maxhp;
    let ticks=0;
    while(w.horde?.cave && ticks++<24000){
      const section=HordeCave.section(c);
      if(c.phase==='rest'){cmd('caveNext');continue;}
      if(c.phase==='fight'){
        if(c.brazier && !c.lit && Math.hypot(p.x-c.brazier.x,p.y-c.brazier.y)>1.6) cmd('point',c.brazier);
        else {cmd('attack');for(let slot=0;slot<3;slot++)cmd('fieldSkill',{slot});}
      }else walk(p,w);
      if(p.hp<p.maxhp-G.potHeal('red',p)) cmd('drink',{kind:'red'});
      G.update(dt);
    }
    check(!w.horde?.cave && c.phase==='clear' && c.floor===3,'봇 완주 '+seed);
    return {time:ticks*dt,bottles:p.potsUsed,items:p.gearBag.length,full:Number(p.gearBag.length===8)};
  }
  const totals=[{},{}];
  for(let run=0;run<20;run++) for(let lvl=0;lvl<2;lvl++){
    const row=cave(131+run*113,lvl);
    for(const key of Object.keys(row)) totals[lvl][key]=(totals[lvl][key] || 0)+row[key]/20;
  }
  print('굴 20쌍',JSON.stringify(totals));
  load(root+'/tools/basin-fixture.js');
  let acquired=0,radiant=0;
  for(let run=0;run<12;run++){
    const w=enter(2),p=w.localActor,h=w.fieldHorde;w.seed=188+113*run;
    p.lv=5;p.autoAsh=0;p.inv.red=200;G.dev.refreshStats(p);
    const stats=G.dev.statsFor('knight',5),speed=G.speedTier('knight',5);
    Object.assign(p,{hp:stats.hp,maxhp:stats.hp,mp:stats.mp,maxmp:stats.mp,aspd:speed.aspd,speedTier:speed.tier});
    for(const key in D.NESTS) G.nestSt(key).peace=2000;
    cmd('fieldSkill',{key:'autoSkills'});
    let held=false;const seen=new Set(p.gearBag.map(it=>it.id));
    for(let tick=0;tick<12000;tick++){
      if(p.dead) G.respawn();
      if(!p.target || p.target.dead){
        let nearest=null,distance=Infinity;
        for(const m of h.members) if(!m.dead){
          const d=Math.hypot(p.x-m.x,p.y-m.y);
          if(d<distance){distance=d;nearest=m;}
        }
        if(nearest && !cmd('attack',{mobId:nearest.id}) && !p.moveTo) cmd('move',{x:nearest.homeX,y:nearest.homeY});
      }
      const press=p.hp<p.maxhp*.75 && p.inv.red>0;
      if(press!==held){G.holdPotion(press?'red':null);held=press;}
      G.update(dt);
      for(const it of p.gearBag) if(!seen.has(it.id)){seen.add(it.id);acquired++;radiant+=it.grade==='radiant';}
    }
    G.holdPotion(null);
  }
  print('들판 12회',acquired/12,radiant/12);
  for(const stop of [4,7]){
    const result=[];
    for(let run=0;run<100;run++){
      const w={rng:rng(188+run*113)};let level=0,n=0;
      for(let scroll=0;scroll<1000;scroll++){
        level=w.rng()<D.KNIGHT_GEAR.rateOf(level)?K.advance(level,w):0;
        if(level>=stop){n++;level=0;}
      }
      result.push(n);
    }
    print('강화 목표',stop,'첫 1000장',result[0],'100묶음 평균',result.reduce((a,b)=>a+b)/result.length);
  }
}
if(arguments[1]==='bot') measureGear();
