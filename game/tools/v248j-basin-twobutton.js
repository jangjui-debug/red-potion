// v2.48j 38부 작업 1: 1단계 붉은샘 분지(200마리)도 두 단추 — 잠든 무리·깨우기·분대
const root=arguments[0]||'.',dt=1/30;
load(root+'/tools/party-engine.js');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(4801);
let n=0;const ok=(c,msg)=>{n++;if(!c){print('FAIL '+msg);throw Error('fail');}};
G.newGame('knight',null,{seed:4801,selection:true});
const w=()=>G.S.world,p=G.S.p,h=()=>w().fieldHorde;
p.twoOptions={...(p.twoOptions||{}),enabled:true};
ok(G.S.stage===1 && h() && !h().layoutVersion,'1단계 분지(옛 200마리 배치)');
ok(!!h().huntConfig && h().basinLoop,'1단계 분지에도 두 단추 사냥 설정');
ok(h().groups.length===6 && h().groups.every(g=>g.asleep && g.type==='squad' && /^basin-1-/.test(g.id)),'6무리 모두 잠든 분대 '+h().groups.map(g=>g.id).join(','));
ok(h().hunts.length===6,'사냥 안내 목록 6무리');
ok(G.S.mons.length===0,'처음엔 깨어난 몹 없음 '+G.S.mons.length);
for(let i=0;i<10;i++)G.update(dt);
ok(!HordeTrial.twoActive(p,w()),'성안에선 두 단추 꺼짐(마을 화면)');
const g0=h().groups[0];p.x=g0.x-6;p.y=g0.y;
for(let i=0;i<60;i++)G.update(dt);
ok(HordeTrial.twoActive(p,w()),'성밖 들판에선 두 단추 켜짐');
const awake=G.S.mons.filter(m=>!m.dead).length;
ok(awake>0 && awake<=80,'가까운 무리만 깨어남 '+awake);
ok(h().groups.filter(g=>!g.asleep).length<=2,'깨어난 무리 1~2개 '+h().groups.filter(g=>!g.asleep).length);
ok(typeof h().invasionTargets==='function','침공군 조준 목록 연결');
p.twoOptions.auto=true;const tgt=G.S.mons.find(m=>!m.dead);p.x=tgt.x-1.2;p.y=tgt.y;
const before=G.S.mons.reduce((s,m)=>s+m.hp,0);
for(let i=0;i<600;i++){p.hp=p.maxhp;G.update(dt);}
ok(G.S.mons.reduce((s,m)=>s+m.hp,0)<before || p.kills>0,'두 단추로 깨어난 무리를 친다');
print('v248j-basin-twobutton 통과 · 단언 '+n+'개');
