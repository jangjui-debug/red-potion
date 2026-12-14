// v2.22k 한 세계 여러 모험가(A단계): 분지 한 세계에 기사·석궁수·마법사가 같이 자동 사냥, 침공대가 오면 다 같이 막으러 감
var keepFieldFeel=true;const root='.',dt=1/30;load('./tools/party-engine.js');
function mk(c,seed,lv){localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(seed);
  G.newGame(c,'male',{race:'human',twoPrologue:true,skipPrologue:true});const q=G.S.p;if(q.prologue)q.prologue.done=true;
  q.twoOptions={...(q.twoOptions||{}),enabled:true,combo:true,auto:false};q.lv=lv;G.applyGearBench('normal',lv,q);q._statDirty=true;F.refreshStats(q);
  q.hp=q.maxhp;q.gold=3000;q.inv.red=150;q.regions.basin&&(q.regions.basin.campFound=true);return q;}
const src=[mk('crossbow',401,16),mk('wizard',402,16)];
const p=mk('knight',331,16);for(let i=0;i<10;i++)G.update(dt);
const gs=src.map((c,i)=>{const g=G.addGuest(c,'g'+i);g.autoHunt=null;return g;});
check(G.S.world.players.length===3 && G.S.p===p,'한 세계에 3명 · 나는 그대로');
check(G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim:'xp'}),'나 시작');
for(const g of gs) check(G.withActor(g.id,()=>G.dispatch({type:'autoHunt',op:'start',route:'sweep',homeRed:5,aim:'xp',actorId:g.id})) && g.autoHunt.on,'손님 시작 '+g.cls);
const k0=[p,...gs].map(a=>a.kills||0),called=new Set();
for(let i=0;i<30*60*8;i++){G.update(dt);for(const a of [p,...gs]){a.gearEvents&&a.gearEvents.splice(0);if(a.autoHunt?.calling)called.add(a.id);}}
[p,...gs].forEach((a,i)=>check((a.kills||0)-k0[i]>60,a.cls+' 처치 '+((a.kills||0)-k0[i])));
check(G.S.p===p && G.S.localId==='local','틱이 끝나면 나로 돌아옴');
check(called.size>=2,'침공대에 여럿이 막으러 감 '+[...called].join(','));
print('v2.22k 한 세계 여러 모험가 통과');
