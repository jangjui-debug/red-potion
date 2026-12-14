// v2.22l 한 세계 여러 모험가 B단계: 손님 저장본으로 넣고 빼기(돌던 세계·내 자동 사냥은 그대로)
var keepFieldFeel=true;const root='.',dt=1/30;load('./tools/party-engine.js');
function mk(c,seed,lv){localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  G.newGame(c,'male',{race:'human',twoPrologue:true,skipPrologue:true});const q=G.S.p;if(q.prologue)q.prologue.done=true;
  q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true,auto:false};q.lv=lv;G.applyGearBench('normal',lv,q);q._statDirty=true;F.refreshStats(q);
  q.hp=q.maxhp;q.gold=3000;q.inv.red=150;q.regions.basin&&(q.regions.basin.campFound=true);return q;}
mk('crossbow',401,16);G.saveGame();const blob=localStorage.getItem('red-potion-save-v1');
check(blob && blob.includes('crossbow'),'석궁수 저장본');
const p0=mk('knight',331,16);for(let i=0;i<10;i++)G.update(dt);
check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim:'xp'}),'나 시작');
for(let i=0;i<30*30;i++)G.update(dt);
const kills0=G.S.p.kills,x0=G.S.p.x,y0=G.S.p.y;
const g=G.addGuestBlob(blob,'g0');
const p=G.S.p;
check(g && g.cls==='crossbow' && g.sim && G.S.world.players.length===2,'손님 들어옴');
check(p.cls==='knight' && p.autoHunt?.on && p.kills===kills0 && Math.hypot(p.x-x0,p.y-y0)<1,'나는 그대로(자동 사냥·자리·처치)');
check(G.withActor('g0',()=>G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim:'xp',actorId:'g0'})),'손님 자동 사냥');
const gk=g.kills||0;for(let i=0;i<30*120;i++)G.update(dt);
check((g.kills||0)-gk>20 && p.kills-kills0>20,'둘 다 사냥 '+((g.kills||0)-gk)+' / '+(p.kills-kills0));
const out=G.removeGuest('g0');const d=JSON.parse(out);
check(d.cls==='crossbow' && (d.kills|0)===(g.kills|0) && G.S.world.players.length===1 && G.S.p===p,'손님 빼기 저장본(처치 '+d.kills+')');
print('v2.22l 손님 넣고 빼기 통과');
