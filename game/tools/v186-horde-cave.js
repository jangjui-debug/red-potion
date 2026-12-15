// jsc tools/v186-horde-cave.js -- .
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
const C=D.HORDE_CAVE,dt=.05;
const command=(type,fields={})=>G.dispatch({type,...fields});
function setup(seed=131,weapon=0){
  G.newGame('knight',null,{seed});const w=G.S.world,p=w.localActor;
  p.lv=5;p.inv.red=150;p.haul={cart:{red:250,capacity:250}};
  p.gear.weapon=KnightGear.item(p,D.KNIGHT_GEAR.weaponKinds[weapon]);
  p.gear.shield=weapon===2?KnightGear.item(p,'shield'):null;
  p.fieldWeapon=weapon;F.refreshStats(p);p.hp=p.maxhp=G.dev.statsFor('knight',5).hp;
  const speed=G.speedTier('knight',5);p.aspd=speed.aspd;p.speedTier=speed.tier;p.autoPot=false;p.autoSwing=true;
  check(command('caveEnter',{shuffle:false,seed}),'입장');return {p,w,c:w.horde.cave};
}
function hitAll(w,p){
  for(const m of w.monsters.slice()) if(!m.dead) HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
}
function ahead(p,w){
  const c=w.horde.cave,s=HordeCave.section(c);
  command('point',{x:c.phase==='clear'?Math.min(c.map.width-2.5,s.end+.8):s.x+1.1,y:HordeCave.mid});
}
function functional(){
  check(HordeCave.enabled(),'기기 기본 켬');
  G.newGame('knight');command('caveToggle');G.newGame('knight');
  check(!HordeCave.enabled(),'기기 설정 유지');command('caveToggle');
  const campaign=G.S.world;
  command('hordeEnter');check(command('caveFloor') && G.S.world===campaign && campaign.horde.cave.floor===1,'시험장에서 쉼터 이동');
  const {w,c,p}=setup();check(p.inv.red===150,'가방 유지');
  const purse=p.gold,loot=[p.inv.jelly,p.inv.fang];
  ahead(p,w);while(c.phase==='entry') G.update(dt);
  const s=HordeCave.section(c);
  check(!w.horde.open(s.end+.1,p.y) && !w.horde.open(s.x-.1,p.y),'양쪽 봉쇄');
  check(w.horde.active===10 && c.pending.length===2,'선배치');
  while(c.pending.length) G.update(dt);
  hitAll(w,p);check(c.phase==='clear' && w.horde.open(s.end+.1,p.y),'즉시 열림');
  check(p.gold===purse && c.shares[p.id].gold>0 && p.inv.jelly===loot[0] && p.inv.fang===loot[1],'미확정 장부·일반 전리품 없음');
  const supply=p.haul.cart.red;p.inv.red=28;
  command('caveFloor');ahead(p,w);while(c.phase==='entry') G.update(dt);
  check(c.phase==='rest' && !w.horde.active && p.inv.red===150 && supply-p.haul.cart.red===122,'수레 자동 보급');const b=c.shares[p.id],gold=p.gold;
  check(command('caveReturn') && p.gold===gold+b.gold && !w.horde?.cave,'귀환 확정');
  const two=setup(),peer={...two.p,id:'peer',caveInput:null,inv:{...two.p.inv},mats:{...two.p.mats},gearBag:[],tech:{...two.p.tech}};
  G.S.players.set(peer.id,peer);command('caveEnter');
  check(command('fieldSkill',{actorId:peer.id,slot:0}) && peer.caveInput.ready[0]>two.w.t && two.p.caveInput.ready[0]<=two.w.t,'행위자별 기술 대기');
  const rewardGold=peer.gold,own=two.p.gold;
  HordeCave.share(two.c,peer).gold=41;HordeCave.share(two.c,two.p).gold=13;
  peer.hp=0;delete two.p.haul;const bottles=two.p.inv.red;
  command('caveFloor');ahead(two.p,two.w);while(two.c.phase==='entry') G.update(dt);
  check(!two.c.shares[two.p.id].cart && two.p.inv.red===bottles,'수레 없는 쉼터');
  // v2.26h(안티 검토 11): 층 중간에 쓰러진 대원은 다음 층에서 35%로 일어나므로, 쉼터 상자까지 받고 반감 없이 결산된다
  check(peer.hp>0 && command('caveReturn') && peer.gold===rewardGold+41+C.drop.chest.gold && two.p.gold===own+13+C.drop.chest.gold,'행위자별 귀환 결산');
  const run=setup();Object.assign(HordeCave.share(run.c,run.p),{gold:5,weapon:3,east:7,gear:['shield','armor','sword']});
  const old=[run.p.gold,run.p.mats.weapon,run.p.gearBag.length,run.p.gear.weapon.id];
  run.p.hp=0;G.update(dt);
  check(run.p.gold===old[0]+3 && run.p.mats.weapon===old[1]+2 && run.p.inv.east===4 &&
    run.p.gearBag.length===old[2]+2 && run.p.gear.weapon.id===old[3],'종류별 절반');
  const boss=setup();command('caveFloor');ahead(boss.p,boss.w);while(boss.c.phase==='entry') G.update(dt);
  check(command('caveNext') && boss.c.floor===3,'쉼터 전진');
  command('caveFloor');ahead(boss.p,boss.w);while(!boss.c.fight) G.update(dt);
  const king=boss.c.fight.m;while(boss.p.gearBag.length<D.KNIGHT_GEAR.capacity) boss.p.gearBag.push(KnightGear.item(boss.p,'shield'));
  for(const [i,ratio] of C.thresholds.entries()){
    king.hp=king.max*ratio;G.update(dt);check(boss.c.waves===i+1 && boss.w.horde.active===2+C.adds*(i+1),'보스 증원');
  }
  HordeTrial.hit(boss.p,boss.w,king,king.hp+1,false,{},null,true);
  check(!boss.w.horde.active && boss.c.phase==='clear' && boss.p.callout.text.includes('가득'),'보스 잔병 정리·장비 가방 상한');
  const escort=setup(),h=escort.w.horde;
  escort.c.section=escort.c.map.sections.findIndex(s=>s.kind==='elite');
  escort.p.x=HordeCave.section(escort.c).x+1;G.update(dt);
  const strike=m=>HordeTrial.hit(escort.p,escort.w,m,m.hp+1,false,{},null,true);
  while(escort.c.extra<C.extraCap){
    escort.w.monsters.filter(m=>!m.dead && !m.elite).forEach(strike);G.update(dt);
  }
  const guards=escort.w.monsters.filter(m=>!m.dead && !m.elite),last=guards.pop();
  guards.forEach(strike);
  const captain=escort.w.monsters.find(m=>!m.dead && m.elite),hp=captain.hp;
  strike(last);check(!last.dead && captain.hp<hp && h.active===2,'마지막 호위와 정예·추가 상한');
  strike(captain);strike(last);check(!h.active && escort.c.phase==='clear','호위 결산 후 개방');
  const fire=setup();ahead(fire.p,fire.w);while(fire.c.phase==='entry') G.update(dt);
  fire.p.autoSwing=false;Object.assign(fire.p,fire.c.brazier);
  command('attack');for(let i=0;i<5;i++) G.update(dt);
  check(fire.c.lit && fire.w.monsters.filter(m=>!m.dead).every(m=>m.stunUntil>fire.w.t),'화로 타격·방 전체 움찔');
  fire.p.hp=10;const healing=G.potHeal('red',fire.p);
  check(command('drink',{kind:'red'}) && close(fire.p.hp,10+healing*C.heal),'화로 음용 회복');
  for(const [cls,on] of [['knight',true],['knight',false],['dual',true]]   /* v2.35a 소환 법사가 두 단추로 돌아와 옛 방식 대표는 쌍검 */ /* v2.11a: 장궁수는 콤보 직업이 됨 → 옛 방식 대표는 소환 법사 */){
    G.newGame(cls,null,{seed:131});G.unlockStage(2,true);const p=G.S.p;
    localStorage.setItem('redpotion.hordeCave',on?'1':'0');
    [p.x,p.y]=D.FIELD1.entrances.find(e=>e.key==='cave').at;
    G.update(dt);
    check(cls==='knight' && on?G.S.world.horde?.cave:G.S.cave?.site==='cave','실제 입구 '+cls+on);
  }
}
function measureCave(seed,weapon){
  const {p,w,c}=setup(seed,weapon),initial=p.gold,before=p.gearBag.length,used=[0,0,0];
  const old=[p.mats.weapon,p.mats.armor,p.inv.east||0];
  let ticks=0,idle=0;
  while(w.horde?.cave && ticks++<24000){
    const s=HordeCave.section(c),floor=c.floor;
    if(c.phase==='rest'){command('caveNext');continue;}
    check(w.horde.active<=D.HORDE.fieldCap && w.monsters.every(m=>!(m.flee>w.t)),'동시 상한·도주 없음');
    if(!w.horde.active) idle++;
    if(c.phase==='fight'){
      if(c.brazier && !c.lit && Math.hypot(p.x-c.brazier.x,p.y-c.brazier.y)>1.6)
        command('point',c.brazier);
      else{
        command('attack');
        for(let slot=0;slot<3;slot++) command('fieldSkill',{slot});
      }
    }else ahead(p,w);
    const n=p.potsUsed;
    if(p.hp<p.maxhp-G.potHeal('red',p)) command('drink',{kind:'red'});
    G.update(dt);check(p.lockT<=.300001,'입력 잠금');used[floor-1]+=p.potsUsed-n;
  }
  check(!w.horde?.cave && c.floor===3 && c.phase==='clear','봇 완주 '+JSON.stringify([c.floor,c.phase,HordeCave.section(c),p.x,p.y,w.horde?.active]));
  print(JSON.stringify({weapon,seed,time:+(ticks*dt).toFixed(2),used,scroll:p.mats.weapon+p.mats.armor-old[0]-old[1],
    material:(p.inv.east||0)-old[2],gold:p.gold-initial,gear:p.gearBag.length-before,idle:+(idle/ticks*100).toFixed(1),kills:c.kills,win:c.phase==='clear' && c.floor===3}));
}
functional();
for(let weapon=0;weapon<3;weapon++) for(const seed of [131,257,389]) measureCave(seed,weapon);
