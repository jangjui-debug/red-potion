// game/에서 jsc tools/v118-commander2.js -- .
const root=arguments[0] || '.', originalLoad=load;
globalThis.load=path=>{
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  (0,eval)(readFile(path).replace('  window.GAME = {',`
    window.commandTest={updateCommander,evalCommander,gatherGuards,recordGateHit,gateMax,castle,syncDefenseControls,drawGateAllies,
      captureLabels(fn){const draw=label; [camX,camY]=toScreenRaw(S.p.x,S.p.y); label=fn; try {drawGateAllies();} finally {label=draw;}}};
    window.GAME = {`));
};
load(root+'/tools/headless-engine.js');
const T=commandTest, G=GAME, state=()=>G.commanderState();
function check(ok,msg) { if (!ok) throw Error(msg); }
function near(a,b) { return Math.abs(a-b)<.00001; }
function fresh() {
  Math.random=rng(118);
  G.newGame('knight'); G.unlockStage(2,true);
  Object.assign(G.S.p,{lv:5,x:96,y:96});
  G.wallOf().lv=3;
  state();
  return G.S.commander;
}
function invade(side) {
  const g=T.castle().gates[side];
  return G.startSiege([['goblin',g.x+12*g.dx,g.y+12*g.dy]],{side});
}
function tick(seconds) {
  for (let i=0;i<Math.round(seconds*20);i++) { G.S.t+=.05; T.updateCommander(.05); }
}
function damage(side,ratio) { G.wallOf().gates[side].hp=T.gateMax(G.wallOf(),side)*(1-ratio); }
function assigned(side) { return state().assigned[side]; }
function action(side) { return G.commandActions(side)[0]; }

let c=fresh();
invade('east'); invade('west');
c.units.forEach((u,i)=>u.orderSide=i<3 ? 'east' : i<7 ? 'west' : null);
damage('east',.59); damage('west',.25);
tick(.05);
check(assigned('east')===5 && c.units[7].moveTone==='danger' && c.units[3].moveTone==='danger','예비조 먼저, 모자란 한 명은 위험도 25인 문');
check(near(c.nextOrderAt,G.S.t+8) && c.banner.color==='#ffd266' && G.S.log.at(-1).msg===c.banner.text,'8초 재지시·증원 알림과 기록');
const first=c.units[7];
while (first.moving && G.S.t<7) tick(.05);
check(near(first.lockUntil,G.S.t+6),'이동 완료 시점부터 6초 고정');
tick(Math.floor((7.95-G.S.t)*20)/20);
check(assigned('east')===5,'8초 전 중복 증원 방지');
tick(.5);
check(assigned('east')===6 && assigned('west')===2,'다음 지시에 6명 상한');
const deadline=c.nextOrderAt;
tick(8.5);
check(c.nextOrderAt===deadline && assigned('east')===6,'이동이 없으면 재지시 시간 보존');

c=fresh();
invade('east'); invade('west');
c.units.forEach((u,i)=>u.orderSide=i<4 ? 'east' : 'west');
damage('east',.7); damage('west',.26); tick(.05);
check(assigned('east')===4 && c.nextOrderAt<=G.S.t,'위험도 26 문 차출 제외');
// 기본 발동선 58과 차출 상한 25에서는 차이가 항상 33 이상이다. 차출 단계를 따로 검사한다.
c.danger.east=49; c.danger.west=25;
check(T.gatherGuards(c,'east',false)===0,'위험도 차이 24');
c.danger.east=50;
check(T.gatherGuards(c,'east',false)===2,'위험도 차이 25');
tick(5);
const locked=c.units.filter(u=>u.lockUntil>G.S.t);
check(locked.length===2,'두 증원병 도착');
damage('east',0); damage('west',.8);
T.evalCommander(c);
check(locked.every(u=>u.orderSide==='east'),'위험도 역전 직후 도착 고정');
tick(4);
check(locked.every(u=>u.orderSide==='east'),'일반 배분도 6초 고정 준수');

c=fresh();
invade('north');
invade('east'); invade('west');
c.units.forEach((u,i)=>{u.orderSide=i<4 ? 'east' : i<7 ? 'west' : null; u.lockUntil=G.S.t+10;});
const guild=G.guildOf();
G.S.p.gold=5000;
for (const cls of ['knight','archer']) {
  const id=guild.nextId++;
  guild.recruits.push({id,cls,lv:5,grade:'normal',name:cls,traits:['careful']});
  check(G.guildHire(id),'길드원 고용');
  check(cls==='knight' ? G.guildAssign(0,id) && G.guildOrder(0,'gate','west') : G.guildPost(0,id),'직접 배치');
}
const manual=JSON.stringify([guild.posts,guild.parties]);
const runner=c.units[7], x=runner.x,y=runner.y;
check(action('north').title==='📯 뿔나팔 집결 (25초)' && G.hornCall('north'),'북문 뿔나팔');
check(assigned('north')===6 && assigned('east')===1 && assigned('west')===1,'고정 무시·교전 문 한 명 잔류');
check(action('north').title==='📯 집결 중 25초 · 해제' && action('east').disabled && !G.hornCall('east'),'활성 버튼과 타 문 재정비');
tick(.05);
check(near(Math.hypot(runner.x-x,runner.y-y),5.29*.05),'뿔나팔 실제 이동 거리');
check(c.banner.color==='#8ceeff' && G.S.log.at(-1).msg===c.banner.text,'뿔나팔 알림과 기록');
damage('east',.85); tick(1);
check(assigned('north')===6 && manual===JSON.stringify([guild.posts,guild.parties]),'북문 잠금·직접 배치 보존');
c.nextOrderAt=G.S.t+3;
G.saveGame();
const save=G.readSave(), packed=save.walls[1].commander;
check(save.v===16 && packed.hornSide==='north' && near(packed.hornLeft,25-G.S.t) && near(packed.hornCd,40-G.S.t) && near(packed.orderCd,3),'v16 지휘 시간 저장');
check(G.loadGame(),'활성 저장 불러오기');
state(); c=G.S.commander;
check(c.hornSide==='north' && near(c.hornUntil-G.S.t,packed.hornLeft) && near(c.hornReadyAt-G.S.t,packed.hornCd) &&
  near(c.nextOrderAt-G.S.t,3) && c.units.every((u,i)=>u.orderSide===packed.units[i].side && near(u.lockUntil-G.S.t,packed.units[i].lock)),'집결·재지시·부대별 고정 복원');
check(c.units[7].moving && near(c.units[7].x,runner.x) && c.units[7].moveTone==='horn','저장 시 이동 위치와 화살표 복원');
damage('east',0);
tick(23.85);
check(c.hornSide==='north','25초 직전까지 집결 유지');
tick(.15);
check(!c.hornSide && assigned('north')<6 && action('north').disabled && !G.hornCall('north'),'25초 만료 시 즉시 자동 배분');
tick(15);
check(G.hornCall('north') && G.hornCall('north') && !c.hornSide && assigned('north')<6 && action('north').disabled,'40초 재사용과 같은 문 수동 해제');

c=fresh(); G.wallOf().lv=5; state();
invade('north'); invade('west'); invade('east');
G.hornCall('north'); tick(.05);
// 서문은 차출할 수 없으므로 광장에 있는 예비조로 증원한다.
c.units.find(u=>u.orderSide==='west').orderSide=null;
damage('west',.58); damage('east',.8); tick(2.1);
check(assigned('north')===6 && c.banner.text.includes('동문 급박') && assigned('west')>=1,'집결 중 남은 병력으로 위험도 높은 문부터 증원');
c=fresh(); damage('east',.5); T.recordGateHit(G.wallOf().gates.east,30); tick(.05);
check(c.danger.east===58 && assigned('east')===2,'위험도 58 경계');
c=fresh(); G.hornCall('north'); tick(2.95);
check(c.hornSide==='north','빈 문 3초 유예');
tick(.1);
check(!c.hornSide && state().reserve===8,'침공 종료 자동 복귀');
c=fresh();
invade('north'); G.hornCall('north');
load(root+'/js/ui.js');
const rect={top:0,left:0,width:640,height:360,bottom:360};
UI.postDrawer({side:'north'},rect,[]);
const html=document.getElementById('post-drawer').innerHTML;
check(html.indexOf('data-guild="horn:north"')>=0 && html.indexOf('data-guild="horn:north"')<html.indexOf('data-guild="close"') && html.includes(action('north').title),'서랍 첫 줄 버튼');
const css=readFile(root+'/css/style.css');
check(/#post-drawer \.command-actions button\s*\{[^}]*min-height:\s*(\d+)px/.exec(css)?.[1]>=44,'서랍 지휘 버튼 높이');
const button=element(), q=element(), span=element();
button.querySelector=tag=>tag==='q'?q:tag==='span'?span:element();
UI.gateBadge(button,'북',100,100,1,false,false,false,1,0,6,59,true);
check(!q.hidden && q.textContent==='📯6·D59' && q.style.color==='#8ceeff' && span.textContent==='1명\n원1 보0','집결 방위와 기존 병력 표기');
const banner=document.getElementById('act-banner');
T.syncDefenseControls();
check(!banner.hidden && banner.textContent===c.banner.text && banner.style.color==='#8ceeff','화면 지휘 알림');
G.S.sieges[0].outbreak={act:1,waves:[{time:0}]}; T.syncDefenseControls();
check(!banner.hidden && banner.textContent!==c.banner.text && !banner.style.color,'막 제목 우선');
G.S.sieges[0].outbreak=null;
tick(2.65); T.syncDefenseControls();
check(banner.hidden,'2.6초 뒤 알림 종료');
for (const [i,side] of ['east','south','west','north',null].entries()) {
  Object.assign(c.units[i],{x:G.S.p.x,y:G.S.p.y,orderSide:side,moving:true,moveTone:['danger','horn','move','move','move'][i]});
}
const labels=[];
T.captureLabels((x,y,h,text,color)=>labels.push([h,text,color]));
for (const [i,arrow] of ['↘동','↙남','↖서','↗북','▫광장'].entries()) {
  check(labels.some(([h,t,color])=>h===48 && t===arrow && color===(['#c77dff','#8ceeff'][i] || '#ffe08a')),'머리 위 화살표 '+arrow);
}
print('v1.18 증원·차출 고정·뿔나팔·저장·서랍·알림·화살표 통과');
