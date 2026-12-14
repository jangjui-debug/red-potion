// jsc tools/v203b-prologue.js -- .
const root=arguments[0]||'.';
load(root+'/tools/headless-engine.js');
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다
const G=GAME, send=(type,fields)=>G.dispatch({type,...fields});
function check(ok,msg){if(!ok)throw Error(msg);}
function start(cls,skipPrologue=false){
  localStorage.setItem('redpotion.fieldHorde','1');
  engineStart(cls,'male',{race:'human',selection:true,skipPrologue,seed:203});
}
function field(){
  const w=G.S.world,p=w.localActor;
  check(G.S.stage===2 && w.fieldHorde.layoutVersion===200 && Object.keys(w.strongholds).length===24,'분지 거점');
  check(HordeTrial.twoActive(p,w),'들판 두 단추 '+[p.x,p.y]);
}
for(const cls of ['knight','crossbow','wizard']){
  start(cls);
  for(let scene=1;scene<=8;scene++){
    let w=G.S.world,h=w.horde,p=w.localActor;
    check(h.escape.scene===scene && h.escape.edition===203 && HordeTrial.twoActive(p,w),cls+' 장면 '+scene);
    let restored=false;
    if(scene===1){
      const x=p.x+4,y=p.y-4;
      check(!h.open(x,y) && send('twoPoint',{x,y}) && h.open(p.destination.x,p.destination.y),'벽 탭 보정');
    }
    for(const color of ['red','blue']){
      const ok=send('twoPress',{color,phase:'down'});
      check(ok===(scene>=(color==='red'?2:3)),'색상 해금 '+scene);
      send('twoPress',{color,phase:'cancel'});
    }
    let cycled=false,sawParty=false,resting=null,recovered=false;
    if(scene===2){
      const hp=p.hp;
      send('twoPress',{color:'red',phase:'tap'});
      check(p.hp>hp && p.twoFight.red>0,'첫 빨강 회복과 눈금');
      for(let i=0;i<100 && p.twoFight.red<DATA.TWO_BUTTON.perLevel;i++){
        G.update(.25);send('twoPress',{color:'red',phase:'tap'});
      }
      send('twoPress',{color:'red',phase:'down'});send('twoPress',{color:'red',phase:'held'});send('twoPress',{color:'red',phase:'up'});
      check(p.twoFight.buffUntil>w.t,'길게 눌러 강화');
    }
    const attacks=new Set();
    if(scene===3){
      p.inv.blue=3;p.mp=0;p.twoFight.powder=0;
      send('twoPress',{color:'blue',phase:'tap'});G.update(.4);
      check(p.inv.blue<3 && (cls==='crossbow'?p.twoFight.powder:p.mp)>0,'파랑 자원 보급');
      const record=h.onKill;
      h.onKill=(source,count,mob)=>{
        const before=p.inv.blue;record(source,count,mob);
        if(before<=3)check(p.inv.blue===before+1,'낮은 파랑 재고 처치 보급');
      };
    }
    for(let step=0;w.horde===h && step<8000;step++){
      const checkpoint=scene===3 && h.active || scene===5 && h.residents.length===2 ||
        scene===7 && h.escape.cart && h.active || scene===8 && h.bossId && !h.escape.victory;
      if(!restored && checkpoint){
        const {red,blue}=p.inv,redLap=p.twoFight.red,blueLap=p.twoFight.blue;
        const residents=p.prologue.rescued.join(','),active=h.active;
        G.saveGame();check(G.loadGame(),'중간 불러오기');w=G.S.world;h=w.horde;p=w.localActor;
        check(h.escape.scene===scene && h.escape.blueSupply && p.twoOptions.enabled && p.prologue.rescued.join(',')===residents,'장면·동료 복원');
        check(p.inv.red===red && p.inv.blue===blue && p.twoFight.red===redLap && p.twoFight.blue===blueLap,'재고·눈금 복원');
        if(scene>=7)check(h.active===active && h.escape.cart,'마차와 교전 복원');
        restored=true;
      }
      if(!h.building){
        const target=G.escapeTarget(p,w);
        if(target)send('twoPoint',{x:target.x,y:target.y});
        if(scene===4 && h.escape.rack && !cycled && cls!=='knight'){
          const kinds=new Set();
          for(let i=0;i<3;i++){
            check(send('fieldSkill',{key:'weapon'}),'거치대 순환');kinds.add(p.gear.weapon.kind);
            check(!!p.gear.shield===KnightGear.oneHand(p.gear.weapon.kind),'방패');
          }
          check(kinds.size===3,'세 무기');cycled=true;
        }
        if(h.active)send('twoPress',{color:scene===2 || step%3===0?'red':'blue',phase:'tap'});
      }
      G.update(.1);
      if(h.party.length===4)sawParty=true;
      for(const a of h.party)if(a.attackT>0 || a.shotAt)attacks.add(a.resident);
      if(scene===6){
        if(!resting)resting=h.party.find(a=>a.restUntil>w.t);
        if(resting && !resting.restUntil && resting.hp>1)recovered=true;
      }
    }
    check(w.horde!==h,cls+' 진행 멈춤 '+JSON.stringify([scene,p.x,p.y,h.waveIndex,h.active,h.building,h.residents,p.hp]));
    if([3,5,7,8].includes(scene))check(restored,'중간 저장 지점 '+scene);
    if(scene>=6)check(sawParty && h.party.map(a=>a.cls).join(',')==='peddler,wizard,archer,knight','동료 넷과 역할');
    if(scene===6)check(recovered && attacks.size>=3,'동료 전투와 부활 '+[recovered,attacks.size]);
  }
  let p=G.S.p;
  check(G.mapRegion==='home:spring_hollow' && p.prologue.twoLesson===1 && G.twoSafeWeapon(p,G.S.world),'고향');
  const laps=p.twoFight.red;
  G.saveGame();check(G.loadGame() && G.S.p.prologue.twoLesson===1 && G.S.p.twoFight.red===laps,'고향 저장');p=G.S.p;
  send('tidy');const blue=Math.round(50*DATA.TWO_BUTTON.jobs[cls].blueShare);
  check(p.inv.red===50-blue && p.inv.blue===blue,'정리 '+cls+' '+[p.inv.red,p.inv.blue]);
  if(cls==='crossbow'){
    check(G.takeCoach('basin') && G.S.stage===2,'마부');send('fieldCamp');
  }else{
    [p.x,p.y]=DATA.HOMELANDS.spring_hollow.parentLink.homeAt;G.update(.1);
  }
  field();check(!p.prologue.done,'길드 등록 전');
  for(const fromMenu of [false,true]){
    start(cls,fromMenu);if(!fromMenu)check(send('escapeSkip'),'건너뛰기');
    field();const hero=G.S.p;
    check(hero.prologue.done && hero.inv.blue===blue && hero.inv.red===50-blue && hero.gear.armor && hero.gear.belt,'건너뛰기 준비');
  }
  print(cls+' 8장면·고향·분지 통과');
}
window.location={search:'?dev=1'};
for(const cls of ['knight','crossbow','wizard']){
  check(send('twoPrologueStart') && G.S.p.cls===cls && G.S.world.horde.escape.scene===1,'시험 직업 순환');
}
check(send('twoPrologueTown') && G.S.p.prologue.twoLesson===1 && G.S.p.gear.armor,'고향 정비 시험');
check(send('escapeSkip'),'넓은 들판 시험');field();
