// jsc tools/v210e-ranged.js -- .
// v2.10e 석궁수·마법사 콤보: 기본 4타 모양, 마무리 4종, 화약·마나·물약을 쓰지 않음, 파랑 휠 4칸.
globalThis.twoRegression=true;
load((arguments[0]||'.')+'/tools/v195-bot.js');
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다
const H=HordeTrial,T=DATA.TWO_BUTTON,CB=T.combo;
let assertions=0;
function check(value,label){if(!value)throw Error(label);assertions++;}
function equal(a,b,label){check(Math.abs(a-b)<1e-6,label+' ('+a+' / '+b+')');}
const command=(type,options={})=>G.dispatch({type,...options});
const api={damage:(a,m,n)=>100*n,range:a=>G.playerRange(a),speed:a=>a.aspd,poise(){}};
for(const cls of ['crossbow','wizard']){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
  G.newGame(cls,null,{seed:194});
  let w=G.S.world,p=w.localActor;
  command('fieldStageNext');command('fieldCamp');
  command('twoOption',{key:'enabled'});
  check(command('twoOption',{key:'combo'}) && p.twoOptions.combo===true,cls+' 콤보 켜기');
  [p.x,p.y]=DATA.FIELD1.spawn;p.lv=5;
  command('caveEnter',{dungeon:'cave',shuffle:true,seed:194});
  const h=w.horde,c=h.cave;c.phase='fight';
  p.x=p.y=16.5;h.open=h.shotTile=()=>true;
  const kinds=Object.keys(T.jobs[cls].damage),kind0=p.gear.weapon.kind;
  check(kinds.includes(kind0),cls+' 시작 무기 '+kind0);
  function layout(offsets){
    h.grid.clear();h.byId.clear();w.monsters.length=0;h.active=h.elites=0;
    H.spawn(p,w,offsets.length);
    for(const [i,m] of w.monsters.entries()){
      Object.assign(m,{hp:100000,max:100000,x:p.x+offsets[i][0],y:p.y+offsets[i][1],hordeOpen:h.open,stunUntil:0});
      H.index(h,m);
    }
    return w.monsters[0];
  }
  const tick=dt=>{G.S.t+=dt;H.twoTick(p,w,api);};
  const press=(color,phase='tap')=>H.twoPress(p,w,{color,phase},api);
  const tap=color=>{press(color);tick(T.gap+.01);};
  function reset(){
    delete p.twoFight;p.twoOptions.auto=false;p.twoOptions.combo=true;p.moving=false;p.lockT=0;
    p.x=p.y=16.5;p.aimX=1;p.aimY=0;p.maxhp=p.hp=1000;p.maxmp=p.mp=200;p.inv.red=5;p.inv.blue=0;p.inv.orange=0;
    tick(.01);return p.twoFight;
  }
  check(H.twoActive(p,w) && H.comboOn(p),cls+' 굴에서 콤보 켜짐');
  let s=reset();
  equal(H.twoPer(s,'blue'),4,cls+' 파랑 휠 4칸');
  // 1. 기본 4타: 콤보 수·모양 번호·빨강 휠, 물약·마나·화약을 안 씀
  layout([[2,0],[3,0],[4,0],[2,.9],[2,-.9]]);
  const mp0=p.mp,powder0=s.powder,used=p.potsUsed;
  for(let n=1;n<=4;n++){
    const hp=w.monsters[0].hp;press('red');
    equal(s.comboN,n,cls+' 기본 '+n+'타 콤보');equal(s.lastBasic.step,n-1,cls+' '+n+'타 모양 번호');equal(s.red,n,cls+' 빨강 휠 +1');
    check(w.monsters[0].hp<hp,cls+' '+n+'타 명중');check(s.notice.includes(CB[cls].steps[n-1].name),cls+' '+n+'타 안내 글 '+s.notice);
    tick(T.gap+.01);
  }
  equal(p.mp,mp0,cls+' 기본 공격은 마나를 안 씀');check(s.powder===powder0,cls+' 화약이 줄지 않음 '+powder0+'>'+s.powder);
  check(p.inv.red===5 && p.inv.blue===0 && p.potsUsed===used,cls+' 물약을 안 씀');
  equal(s.blue,0,cls+' 기본 공격으로는 파랑 휠이 안 참');
  // 2. 타수별 모양 차이
  if(cls==='crossbow'){
    s=reset();layout([[2,0],[3.2,0],[4.4,0],[5.6,0],[6.8,0],[1.6,1.2]]);
    let hps=w.monsters.map(o=>o.hp);press('red');
    const one=w.monsters.filter((o,i)=>o.hp<hps[i]).length;tick(T.gap+.01);
    press('red');tick(T.gap+.01);
    hps=w.monsters.map(o=>o.hp);press('red');
    const pierce=w.monsters.filter((o,i)=>o.hp<hps[i]).length;
    check(pierce>one,'석궁 3타 관통탄이 1타보다 많이 꿰뚫음 '+one+'>'+pierce);equal(w.monsters[5].hp,hps[5],'관통탄은 옆 적을 안 침');tick(T.gap+.01);
    hps=w.monsters.map(o=>o.hp);const x5=w.monsters[5].x;press('red');
    check(w.monsters[5].hp<hps[5],'석궁 4타 확산탄은 비스듬한 적도 침');tick(.3);check(Math.hypot(w.monsters[5].x-p.x,w.monsters[5].y-p.y)>Math.hypot(1.6,1.2),'확산탄 밀침');
  }else{
    s=reset();layout([[2,0],[2.9,.2],[7,7]]);
    let hps=w.monsters.map(o=>o.hp);press('red');
    equal(w.monsters.filter((o,i)=>o.hp<hps[i]).length,1,'법사 1타는 한 놈');tick(T.gap+.01);
    hps=w.monsters.map(o=>o.hp);press('red');
    equal(w.monsters.filter((o,i)=>o.hp<hps[i]).length,2,'법사 2타는 옆 적으로 한 번 튕김');tick(T.gap+.01);
    press('red');tick(T.gap+.01);
    hps=w.monsters.map(o=>o.hp);press('red');
    check(w.monsters[1].hp<hps[1],'법사 4타 파동이 옆 적을 침');equal(w.monsters[2].hp,hps[2],'파동은 먼 적을 안 침');
  }
  // 3. 마무리 4종: 이름·휠·비용
  const fin=CB[cls].finishers;
  for(let taps=0;taps<=4;taps++){
    const n=taps<CB.minFinish?0:taps;
    s=reset();layout([[1.5,0],[2.6,.5],[2.6,-.5],[3.4,0]]);
    for(let i=0;i<taps;i++)tap('red');
    const mp=p.mp,powder=s.powder,x0=p.x,hps=w.monsters.map(o=>o.hp);
    press('blue');
    check(s.lastFinisher && s.lastFinisher.n===n && s.lastFinisher.name===fin[n].name,cls+' '+taps+'타+특수 = '+fin[n].name);
    equal(s.comboN,0,cls+' 마무리 뒤 콤보 0');equal(s.blue,CB.blueGain[n],cls+' '+n+'+1 파랑 휠 +'+CB.blueGain[n]);
    equal(p.mp,mp,cls+' 마무리는 마나를 안 씀');check(s.powder===powder,cls+' 마무리는 화약을 안 씀');
    check(w.monsters.some((o,i)=>o.hp<hps[i]),cls+' '+fin[n].name+' 명중');
    check(p.x<=x0+1e-6,cls+' '+fin[n].name+': 앞으로 돌진하지 않음');
    if(fin[n].retreat)check(p.x<x0-.5,cls+' 후퇴 산탄은 뒤로 빠짐 '+(x0-p.x).toFixed(2));
    tick(T.gap+.01);
  }
  // 4. 마무리 모양
  if(cls==='crossbow'){
    // 화살비: 먼 곳 원. 발밑의 적은 안 맞는다.
    s=reset();layout([[5,0],[5.8,.6],[0,1.2]]);for(let i=0;i<4;i++)tap('red');
    [w.monsters[2].x,w.monsters[2].y]=[p.x-6,p.y];H.index(h,w.monsters[2]);
    const hps=w.monsters.map(o=>o.hp);press('blue');
    check(w.monsters[0].hp<hps[0] && w.monsters[1].hp<hps[1],'화살비가 먼 무리를 침');equal(w.monsters[2].hp,hps[2],'화살비는 등 뒤 적을 안 침');
  }else{
    // 연쇄 벼락: 줄지어 선 적을 타고 넘는다 / 소용돌이: 가운데로 끌어모은다
    s=reset();layout([[2,0],[4,0],[6,0],[8,0]]);tap('red');tap('red');
    let hps=w.monsters.map(o=>o.hp);press('blue');
    equal(w.monsters.filter((o,i)=>o.hp<hps[i]).length,4,'연쇄 벼락이 4마리를 타고 넘음');
    s=reset();layout([[4,0],[4,2],[4,-2]]);for(let i=0;i<4;i++)tap('red');
    const d0=Math.hypot(w.monsters[1].x-w.monsters[0].x,w.monsters[1].y-w.monsters[0].y);press('blue');
    check(Math.hypot(w.monsters[1].x-w.monsters[0].x,w.monsters[1].y-w.monsters[0].y)<d0-.5,'중력 소용돌이가 끌어모음');
  }
  // 5. 무기 3종 모두 콤보가 돈다
  for(const kind of kinds){
    s=reset();p.gear.weapon={...p.gear.weapon,kind};layout([[2,0],[2.6,.3]]);
    for(let n=1;n<=4;n++){const hp=w.monsters[0].hp;press('red');check(w.monsters[0].hp<hp,cls+' '+kind+' '+n+'타 명중');tick(T.gap+.01);}
    press('blue');check(s.lastFinisher.n===4,cls+' '+kind+' 4+1');tick(T.gap+.01);
  }
  // 6. 물약 단추와 자동
  s=reset();layout([[2,0]]);p.hp=300;
  check(command('twoPress',{color:'red',phase:'potion'}) && p.inv.red===4,cls+' 빨간 물약 단추');
  p.twoOptions.auto=true;let finishers=0;
  for(let i=0;i<80;i++){tick(.1);if(s.lastFinisher){finishers++;check(s.lastFinisher.n>=CB.minFinish,cls+' 자동은 0+1을 안 씀');s.lastFinisher=null;}}
  check(finishers>=2,cls+' 자동이 마무리를 씀 '+finishers);
  // 7. 끄면 옛 방식(파랑 = 직업 특수 공격, 마무리 없음)
  p.twoOptions.auto=false;p.twoOptions.combo=false;delete p.twoFight;tick(.01);s=p.twoFight;layout([[2,0]]);
  press('blue');check(!s.lastFinisher && !s.combo,cls+' 콤보 끄면 마무리 없음');
}
print('PASS v2.10e 석궁수·마법사 콤보 검사 통과 (단언 '+assertions+'개)');
