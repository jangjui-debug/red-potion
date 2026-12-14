// jsc tools/v210a-combo.js -- .
// v2.10a 콤보 방식(시험, 기사): 기본 공격 N번 + 특수 공격 = N에 따라 다른 마무리, 파랑 휠 4칸 한 바퀴.
globalThis.twoRegression=true;
load((arguments[0]||'.')+'/tools/v195-bot.js');
DATA.TWO_BUTTON.combo.defaultOn=false; // v2.10i: 이 검사는 옛 두 단추(콤보 끔)를 기준으로 본다
const H=HordeTrial,T=DATA.TWO_BUTTON,CB=T.combo;
let assertions=0;
function check(value,label){if(!value)throw Error(label);assertions++;}
function equal(a,b,label){check(Math.abs(a-b)<1e-6,label+' ('+a+' / '+b+')');}
const command=(type,options={})=>G.dispatch({type,...options});
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');
G.newGame('knight',null,{seed:194});
let w=G.S.world,p=w.localActor;
command('fieldStageNext');command('fieldCamp');
command('twoOption',{key:'enabled'});
check(p.twoOptions.enabled && !p.twoOptions.combo,'콤보 기본 꺼짐');
check(JSON.parse(JSON.stringify(p.twoOptions)).combo===false,'꺼짐은 combo:false로 저장(v2.10i부터 칸이 없으면 켬)');
check(command('twoOption',{key:'combo'}) && p.twoOptions.combo===true,'콤보 켜기 dispatch');
check(!command('twoOption',{key:'nope'}),'잘못된 옵션 거절');
G.saveGame();check(G.loadGame(),'불러오기');w=G.S.world;p=w.localActor;
check(p.twoOptions.enabled && p.twoOptions.combo===true,'콤보 옵션 저장·복원');
[p.x,p.y]=DATA.FIELD1.spawn;p.lv=5;
command('caveEnter',{dungeon:'cave',shuffle:true,seed:194});
const h=w.horde,c=h.cave;c.phase='fight';
p.x=p.y=16.5;h.open=h.shotTile=()=>true;
const api={damage:(a,m,n)=>100*n,range:a=>G.playerRange(a),speed:a=>a.aspd,poise(){}};
function layout(offsets=[1]){
  h.grid.clear();h.byId.clear();w.monsters.length=0;h.active=h.elites=0;
  H.spawn(p,w,offsets.length);
  for(const [i,m] of w.monsters.entries()){
    const o=offsets[i],x=Array.isArray(o)?o[0]:o,y=Array.isArray(o)?o[1]:0;
    Object.assign(m,{hp:100000,max:100000,x:p.x+x,y:p.y+y,hordeOpen:h.open,stunUntil:0});
    H.index(h,m);
  }
  return w.monsters[0];
}
function tick(dt){G.S.t+=dt;H.twoTick(p,w,api);}
function press(color,phase='tap'){return H.twoPress(p,w,{color,phase},api);}
function tap(color){press(color);tick(T.gap+.01);}
function hold(color){press(color,'down');tick(T.hold);press(color,'held');press(color,'up');}
function reset(combo=true){
  delete p.twoFight;p.twoOptions.auto=false;p.twoOptions.combo=combo;p.moving=false;p.lockT=0;
  p.x=p.y=16.5;p.aimX=1;p.aimY=0;
  p.maxhp=p.hp=1000;p.maxmp=p.mp=200;p.inv.red=p.inv.blue=100;
  p.gear.weapon=KnightGear.item(p,'sword');
  tick(.01);return p.twoFight;
}
check(H.twoActive(p,w),'굴에서 두 단추 켜짐');
// 1. 콤보 세기와 기본 공격 모양
let s=reset(),m=layout();
check(s.combo===true && H.comboOn(p),'콤보 상태');
equal(H.twoPer(s,'red'),10,'빨강 휠 10칸');equal(H.twoPer(s,'blue'),4,'파랑 휠 4칸');equal(H.twoCells(s,'blue'),12,'파랑 휠 3바퀴 12칸');
const acts=[];
for(let n=1;n<=4;n++){
  press('red');
  equal(s.comboN,n,'기본 '+n+'타 뒤 콤보 '+n);equal(s.red,n,'빨강 휠 +1씩');equal(s.lastBasic.step,n-1,'기본 '+n+'타 모양 번호');
  acts.push(p.comboAct);tick(T.gap+.01);
}
check(acts.join()===CB.knight.steps.map(k=>k.act).join(),'타수마다 다른 공격 그림 '+acts);
check(new Set(acts).size===4,'기본 4타가 모두 다른 동작');
equal(s.blue,0,'기본 공격으로는 파랑 휠이 안 참');
press('red');equal(s.comboN,4,'5타째에도 콤보는 4에서 멈춤');check([2,3].includes(s.lastBasic.step),'4 넘으면 3·4타 모양 반복');tick(T.gap+.01);
// 찌르기(3타)는 직선: 옆에 있는 적은 안 맞고 앞줄 먼 적은 맞는다
s=reset();layout([[1.2,0],[2.3,0],[0,1.4]]);
const [front,far,side]=w.monsters;
tap('red');tap('red');
let hpFar=far.hp,hpSide=side.hp;press('red');
check(far.hp<hpFar,'찌르기가 2.3칸 앞 적에 닿음');equal(side.hp,hpSide,'찌르기는 옆 적을 안 침');
tick(T.gap+.01);
// 올려 베기(4타)는 넓은 부채꼴 + 밀침
s=reset();layout([[1.2,0],[.9,.9]]);
tap('red');tap('red');tap('red');
const x0=w.monsters[0].x;const hpDiag=w.monsters[1].hp;press('red');
check(w.monsters[1].hp<hpDiag,'올려 베기는 대각선 적도 침');
tick(.3);check(w.monsters[0].x>x0,'올려 베기 밀침');
// 2. 마무리 5종
const fin=CB.knight.finishers;
for(let taps=0;taps<=4;taps++){
  const n=taps<CB.minFinish?0:taps; // v2.10c: 1+1 없음 → 1번 치고 특수는 0+1
  s=reset();m=layout([[1.2,0],[1.2,.5],[1.2,-.5]]);
  for(let i=0;i<taps;i++)tap('red');
  const mp=p.mp,bottles=p.inv.blue,hp=m.hp;
  press('blue');
  check(s.lastFinisher && s.lastFinisher.n===n && s.lastFinisher.name===fin[n].name,n+'+1 마무리 이름 '+fin[n].name);
  equal(s.comboN,0,n+'+1 뒤 콤보 0');equal(s.blue,CB.blueGain[n],n+'+1 파랑 휠 +'+CB.blueGain[n]);
  equal(p.mp,mp,'마무리는 마나를 안 씀');equal(p.inv.blue,bottles,'마무리는 파랑 물약을 안 씀');
  equal(hp-m.hp,100*fin[n].damage,n+'+1 피해');
  check(p.comboAct===fin[n].act,n+'+1 공격 그림');
  check(s.notice.includes(fin[n].name),'안내 글');
  tick(T.gap+.01);
}
// 0+1: 약한 밀치기는 휠을 안 채운다 / 1+1: 한 놈만 기절
s=reset();layout([[1.2,0],[1.2,.5]]);tap('red');
let hps=w.monsters.map(o=>o.hp);press('blue');
let struck=w.monsters.filter((o,i)=>o.hp<hps[i]);
check(s.lastFinisher.n===0 && s.lastFinisher.name===fin[0].name,'1번 치고 특수 = 0+1 견제기(1+1 없음)');
equal(s.blue,0,'1번 치고 특수는 파랑 휠을 안 채움');check(CB.minFinish===2,'마무리는 2타부터');
// 2+1: 둘레 전부(뒤쪽 적 포함)
s=reset();layout([[1.2,0],[-1.2,0],[0,1.5],[0,-1.5]]);tap('red');tap('red');
hps=w.monsters.map(o=>o.hp);press('blue');
equal(w.monsters.filter((o,i)=>o.hp<hps[i]).length,4,'2+1 회전 베기는 둘레 4마리 전부');
// 3+1: 직선 돌진 — 주인공이 앞으로 나가고 옆 적은 안 맞음
s=reset();layout([[1.5,0],[2.6,0],[0,2]]);tap('red');tap('red');tap('red');
const px=p.x;hps=w.monsters.map(o=>o.hp);press('blue');
check(p.x>px+2,'3+1 관통 돌진 전진 '+(p.x-px).toFixed(2));equal(w.monsters[2].hp,hps[2],'돌진은 옆 적을 안 침');
check(w.monsters[0].hp<hps[0] && w.monsters[1].hp<hps[1],'돌진 길 위의 적 둘 다 맞음');
// 4+1: 앞 지점 큰 원 + 기절
s=reset();layout([[1.2,0],[3.4,0],[1.2,2.2],[-2.2,0]]);for(let i=0;i<4;i++)tap('red');
hps=w.monsters.map(o=>o.hp);press('blue');
check(w.monsters[0].hp<hps[0] && w.monsters[1].hp<hps[1] && w.monsters[2].hp<hps[2],'4+1 도약 내려찍기 범위');
equal(w.monsters[3].hp,hps[3],'4+1은 뒤쪽 먼 적은 안 침');
// 3. 파랑 휠 4칸 한 바퀴 → 필살기는 그대로
s=reset();layout([[1.2,0]]);
for(let i=0;i<4;i++){tap('red');tap('red');tap('blue');}
equal(s.blue,4,'2+1 네 번 = 파랑 4칸');
check(s.lastBasic.finisher===2,'마무리 기록');
hold('blue');
equal(s.blue,0,'필살기 쓰면 파랑 휠 0');check(s.notice===T.skills.knight.blue[0].name,'1바퀴 필살기 = '+T.skills.knight.blue[0].name);
for(let lv=1;lv<=3;lv++){
  s=reset();layout([[1.2,0]]);s.blue=lv*CB.bluePer;hold('blue');
  check(s.notice===T.skills.knight.blue[lv-1].name,lv+'바퀴 필살기 이름');equal(s.blue,0,lv+'바퀴 소모');
}
// 빨강 휠 10칸 한 바퀴 → 버프 스킬 그대로
s=reset();layout([[1.2,0]]);s.red=10;p.hp=500;hold('red');
equal(s.red,0,'버프 쓰면 빨강 휠 0');equal(s.buffLevel,1,'1바퀴 버프');equal(p.hp,500+T.heal[0],'버프 회복 그대로');
// 4. 콤보 유지·감소
s=reset();layout([[1.2,0]]);tap('red');tap('red');tap('red');
tick(CB.keep-T.gap-.1);equal(s.comboN,3,'3초 안에는 콤보 유지');
tick(.2);equal(s.comboN,2,'유지 시간이 지나면 1 줄어듦');
tick(CB.decay);equal(s.comboN,1,'그 뒤 1초에 하나씩');
tick(CB.decay);tick(CB.decay);equal(s.comboN,0,'0에서 멈춤');
// 5. 저장·불러오기와 방식 전환
s=reset();layout([[1.2,0]]);tap('red');tap('red');s.blue=6;
let row=H.saveTwo(p,w);check(row.combo===true && row.comboN===2 && row.blue===6,'콤보 저장 칸');
delete p.twoFight;H.loadTwo(p,w,row);s=p.twoFight;
equal(s.blue,6,'콤보 파랑 휠 복원');equal(s.comboN,2,'콤보 수 복원');
// 옛 방식 저장(10칸 한 바퀴)을 콤보 방식으로 불러오면 같은 비율
delete p.twoFight;H.loadTwo(p,w,{perLevel:10,red:15,blue:15});s=p.twoFight;
equal(s.red,15,'옛 저장 빨강 그대로');equal(s.blue,6,'옛 저장 파랑 15/10칸 → 6/4칸');
// 콤보 저장을 옛 방식으로 불러오면 되돌림
p.twoOptions.combo=false;delete p.twoFight;H.loadTwo(p,w,{perLevel:10,red:3,blue:6,combo:true,comboN:3});s=p.twoFight;
equal(s.blue,15,'콤보 저장 파랑 6/4칸 → 15/10칸');check(!s.comboN,'옛 방식에는 콤보 수 없음');
// 6. 콤보를 끄면 v2.08b와 같은 동작
s=reset(false);m=layout([[1.2,0]]);
check(!s.combo && !H.comboOn(p),'끄면 옛 방식');equal(H.twoPer(s,'blue'),10,'끄면 파랑 10칸');
let mp0=p.mp;press('blue');equal(s.blue,1,'옛 파랑 탭 +1');equal(p.mp,mp0-T.jobs.knight.blueCost,'옛 파랑 탭은 마나 씀');check(!s.lastFinisher,'옛 방식에는 마무리 없음');
tick(T.gap+.01);press('red');check(s.lastBasic.step===undefined && !p.comboAct,'옛 빨강 탭에는 콤보 모양 없음');
// 전투 중 전환: 파랑 휠과 콤보가 0으로
s=reset(false);s.blue=10;p.twoOptions.combo=true;tick(.01);
equal(p.twoFight.blue,0,'방식 바꾸면 파랑 휠 초기화');check(p.twoFight.combo,'전환 반영');
// 7. 자동: 한 놈이면 1+1
s=reset();layout([[1.2,0]]);p.twoOptions.auto=true;
let finishers=0;for(let i=0;i<60;i++){tick(.1);if(s.lastFinisher){finishers++;check(s.lastFinisher.n>=CB.minFinish,'자동은 0+1을 안 씀');s.lastFinisher=null;}}
check(finishers>=2,'자동이 콤보 마무리를 씀 '+finishers);
p.twoOptions.auto=false;
// 8. 다른 직업은 켜도 옛 방식
check(CB.crossbow && CB.wizard,'v2.10e부터 석궁수·마법사도 콤보(따로 tools/v210e-ranged.js에서 검사)');
// 9. 무기별: 대검·창도 콤보가 돈다
for(const kind of ['greatsword','spear']){
  s=reset();p.gear.weapon=KnightGear.item(p,kind);layout([[1.2,0]]);
  for(let n=1;n<=4;n++){const hp=w.monsters[0].hp;press('red');check(w.monsters[0].hp<hp,kind+' 기본 '+n+'타 명중');tick(T.gap+.01);}
  press('blue');check(s.lastFinisher.n===4,kind+' 4+1');
}
// 10. v2.10b 물약 분리: 기본·특수 단추는 물약을 안 쓰고, 가운데 빨간 물약 단추(phase 'potion')로만 마신다.
{
  s=reset();p.gear.weapon=KnightGear.item(p,'sword')||p.gear.weapon;layout([[1.2,0]]);
  p.inv.red=5;p.inv.blue=0;p.inv.orange=0;p.hp=Math.round(p.maxhp*.3);
  const hp0=p.hp,used=p.potsUsed;
  for(let n=0;n<4;n++){press('red');tick(T.gap+.01);}
  press('blue');tick(T.gap+.01);
  check(p.inv.red===5 && p.inv.blue===0 && p.potsUsed===used,'콤보: 기본·특수 공격은 물약을 안 씀 '+p.inv.red+'/'+p.inv.blue+'/'+(p.potsUsed-used)+' auto '+p.twoOptions.auto);
  check(s.red>=4,'콤보: 물약 없이도 빨강 휠이 참 ('+s.red+')');
  p.hp=hp0;
  check(command('twoPress',{color:'red',phase:'potion'}),'물약 단추 마시기');
  check(p.inv.red===4 && p.hp===Math.min(p.maxhp,hp0+Math.round(T.jobs.knight.redHeal*CB.potionHeal)),'물약 한 병 회복 ('+hp0+'>'+p.hp+')');
  check(!command('twoPress',{color:'red',phase:'potion'}) && p.inv.red===4,'물약 간격 안에는 거절');
  tick(CB.potionGap+.02);p.hp=p.maxhp;
  check(!command('twoPress',{color:'red',phase:'potion'}) && p.inv.red===4,'체력 가득이면 안 마심');
  p.hp=1;p.inv.red=0;check(!command('twoPress',{color:'red',phase:'potion'}),'물약 없으면 거절');
  p.inv.red=3;const b=s.red;press('red');check(s.red>=b,'물약 0이 아니어도 동일');
  // 콤보를 끄면 물약 단추는 듣지 않고 예전처럼 기본 공격이 마신다.
  command('twoOption',{key:'combo'});p.hp=Math.round(p.maxhp*.3);tick(1);
  check(!command('twoPress',{color:'red',phase:'potion'}),'콤보 꺼짐: 물약 단추 거절');
  const r=p.inv.red;press('red');check(p.inv.red===r-1,'콤보 꺼짐: 기본 공격이 물약을 마심');
  command('twoOption',{key:'combo'});
}
print('PASS v2.10a~c 콤보 방식 검사 통과 (단언 '+assertions+'개)');
