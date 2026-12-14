const root='.',dt=1/60;load('./tools/party-engine.js');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5);
G.newGame('knight','male',{race:'human',twoPrologue:true,skipPrologue:true});const p=G.S.p;
for(let i=0;i<30;i++)G.update(dt);
const here=D.worldRegion(G.S.region);const link=here.links.find(l=>p.regions[l.to]?.open && l.to!=='plateau');
print('region',here.id,'link',JSON.stringify(link&&{to:link.to,at:link.at}));
for(const r in p.regions)p.regions[r].open=true;
const L=here.links.find(l=>l.to!=='plateau');
const m=G.S.mons.find(m=>!m.dead&&!m.asleep);
print('mon',!!m);
const g=G.S.world.fieldHorde.groups[m.packId];const dx=L.at[0]-m.x,dy=L.at[1]-m.y;
if(g){g.x+=dx;g.y+=dy;if(g.route)g.route=null;for(const q of g.members){q.x+=dx;q.y+=dy;q.homeX=(q.homeX||q.x)+dx;q.homeY=(q.homeY||q.y)+dy;}}else{m.x+=dx;m.y+=dy;}
m.hp=m.max=99999;print('group',!!g,g&&g.type);
p.x=L.at[0]+.3;p.y=L.at[1];p.target=m;p.lastSwing=G.S.world.t;
for(let i=0;i<20;i++){p.lastSwing=G.S.world.t;G.update(dt);}
check(D.worldRegion(G.S.region).id==='basin','싸우는 중엔 이동 칸에서 안 넘어감');
m.dead=true;m.hp=0;p.target=null;p.lastSwing=-99;p.fightT=-99;
p.x=L.at[0]+3;p.y=L.at[1];for(let i=0;i<5;i++)G.update(dt);
p.x=L.at[0];p.y=L.at[1];for(let i=0;i<10;i++)G.update(dt);
check(D.worldRegion(G.S.region).id===L.to,'싸움 끝나면 넘어감');
print('v2.22 이동 칸 싸움 통과');
