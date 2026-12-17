// game/에서 jsc tools/v241s-siege-camp.js -- .
// v2.41s 합동 공성 야영지(26부 작업 5): 철벽령 동쪽 끝 → 야영지, 들어서면 발견, 넓은 야영 반경에서 정리·금고·역마차, 외성문 정찰 한 줄.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(242);
G.newGame('knight',null,{seed:242,selection:true});
const p=G.S.p;if(p.prologue)p.prologue.done=true;p.lv=58;
const IR=D.WORLD_REGIONS.iron_ridge,SC=D.WORLD_REGIONS.siege_camp;
ok(SC.meadow && SC.meadow.nests.length===0 && SC.meadow.campRadius===9,'야영지 = 몹 없는 56칸');
ok(IR.links.find(l=>l.to==='siege_camp')?.at && SC.links.find(l=>l.to==='iron_ridge')?.at,'철벽 돌파로 길목');
for(const id of ['iron_ridge','volcano'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
p.regions.basin&&Object.assign(p.regions.basin,{open:true,arrived:true,campFound:true});
// 닫혀 있을 땐 못 감
G.dev.moveRegion('iron_ridge',false,true,IR.camp);for(let i=0;i<3;i++)G.update(dt);
const exit=IR.links.find(l=>l.to==='siege_camp').at;
ok(F.walkable(...exit),'철벽령 동쪽 끝 걸을 수 있음');
[p.x,p.y]=exit;for(let i=0;i<20;i++)G.update(dt);
ok(G.S.region==='iron_ridge','수문장 전엔 야영지로 못 감');
// 수문장 첫 처치 대신 열림만 켜고 걸어 나감
G.S.siegeGateSaid=null;p.regions.siege_camp.open=true;[p.x,p.y]=[exit[0]-6,exit[1]];for(let i=0;i<5;i++)G.update(dt);
[p.x,p.y]=exit;for(let i=0;i<20;i++)G.update(dt);
ok(G.S.region==='siege_camp','동쪽 끝 → 공성 야영지 '+G.S.region);
ok(p.regions.siege_camp.campFound && p.regions.siege_camp.arrived,'들어서면 바로 발견');
ok(!G.S.mons.some(m=>!m.dead && !m.canyonPillar),'야영지에 몹 없음');
// 걸어서: 도착점·모닥불·돌아가는 길목이 이어짐
{ const N=SC.meadow.size,seen=new Uint8Array(N*N),q=[];const go=(x,y)=>{const k=y*N+x;if(x<0||y<0||x>=N||y>=N||seen[k]||!F.walkable(x+.5,y+.5))return;seen[k]=1;q.push(k);};
  go(Math.floor(SC.camp[0]),Math.floor(SC.camp[1]));for(let i=0;i<q.length;i++){const x=q[i]%N,y=(q[i]/N)|0;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1);}
  const r=([x,y])=>seen[Math.floor(y)*N+Math.floor(x)]===1;
  ok(r(SC.meadow.entry) && r(SC.links.find(l=>l.to==='iron_ridge').at),'야영지 안 길 이어짐 '+q.length+'칸'); }
// 넓은 반경 어디서나: 정리·금고·동행·역마차
[p.x,p.y]=[SC.camp[0]+6,SC.camp[1]+5];G.update(dt);
ok(G.atEscortCamp() && G.canUseVault(p,G.S.world),'야영지 가장자리에서도 금고·동행');
p.inv.red=0;p.gold=50000;const goldBefore=p.gold;
G.dispatch({type:'tidy',actorId:G.S.localId});
ok(p.inv.red>0,'한 번에 정리로 빨간 물약 채움 '+p.inv.red+' · '+(p.tidyResult||''));
ok(G.canCoach('basin') && G.canCoach('iron_ridge'),'야영지 가장자리에서 역마차');
ok(/1\/3갈래/.test(G.siegeScout()),'외성문 정찰 1/3');
{ const n0=G.S.log.length;[p.x,p.y]=[15.5,15.5];for(let i=0;i<20;i++)G.update(dt);
  ok(G.S.siegeScoutSaid===true,'외성문 원경 앞에 서면 정찰');
  [p.x,p.y]=[SC.camp[0]+6,SC.camp[1]+5];for(let i=0;i<3;i++)G.update(dt); }
G.saveGame();ok(G.loadGame() && G.S.region==='siege_camp' && G.S.p.regions.siege_camp.campFound,'저장 왕복');
// 세 곳 왕복
const q=G.S.p;
ok(G.takeCoach('basin') && G.S.region!=='siege_camp','야영지 → 본성');
for(let i=0;i<120;i++)G.update(dt);
ok(G.canCoach('siege_camp') && G.takeCoach('siege_camp') && G.S.region==='siege_camp','본성 → 야영지');
for(let i=0;i<30;i++)G.update(dt);
ok(G.takeCoach('iron_ridge') && G.S.region==='iron_ridge','야영지 → 철벽령');
print('v241s-siege-camp 통과 · 단언 '+n+'개');
