// jsc tools/v234o-posts.js -- .
// v2.34o 디펜스 D-3 2부(나): 성벽 자리 길드원이 정찰 수비 인원에 들어감(망루 + 2명 = 3단)
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
let w=enter(2),p=w.localActor;p.gold=50000;p.lv=Math.max(p.lv,D.CAVE.minLv);
const camps=side=>w.fieldHorde.camps.filter(c=>c.side===side);
const capOf=c=>D.FRONT_RULES?.tiers?.[c.tier]?.cap || D.STRONGHOLD_FRONT.tiers[c.tier].cap;
for(const side of ['east','west','north','south'])for(const c of camps(side))c.pop=capOf(c)*.3;
camps('east')[0].pop=capOf(camps('east')[0])*.7;
G.dispatch({type:'fortify',actorId:p.id,side:'east',target:'roadPost',key:'watchpost'});
const lv=()=>G.scoutReports(w).find(r=>r.side==='east')?.level;
ok(lv()===1,'망루만 1단 '+lv());
const g=G.guildOf();
const hireOne=cls=>{const id=g.nextId++;g.recruits.push({id,cls,grade:'normal',traits:['steady'],lv:p.lv,name:cls,wait:600});ok(G.guildHire(id),'고용 '+cls+' '+JSON.stringify([G.S.p===p,G.S.p.gold,g.level,g.roster.length,G.caveFlows?.()]));return id;};
const a1=hireOne('archer'),a2=hireOne('wizard'),k=hireOne('knight');
const seats=D.WALL_POSTS.map((post,i)=>post.side==='east'?i:-1).filter(i=>i>=0);
ok(seats.length===2,'동문 성벽 2석');
ok(G.guildPostReason(seats[0],k)==='원거리 직업 전용','기사는 성벽 불가');
ok(G.guildPost(seats[0],a1),'궁수 배치');
ok(G.postMembers('east').length===1 && lv()===2,'1명 → 2단 '+lv());
ok(G.guildPost(seats[1],a2),'법사 배치');
ok(G.postMembers('east').length===2 && lv()===3,'2명 → 3단 '+lv());
ok(G.scoutReports(w).find(r=>r.side==='east').intel,'3단 특수병 줄');
ok(G.guildPost(seats[1],null) && lv()===2,'내리면 2단');
print('v234o-posts 통과 · 단언 '+n+'개');
