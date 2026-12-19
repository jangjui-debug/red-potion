// v2.52a 40부 조립 층: 피라미드 1·2층이 방 조각 + 층 틀로 만든 큰 판인지, 막힌 곳 없이 이어지는지
const root=(typeof scriptArgs!=='undefined'&&scriptArgs[1])||'.',dt=1/30;load(root+'/tools/party-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
const src=read(root+'/js/dungeon_maps.js'),hc=read(root+'/js/horde_cave.js'),html=read(root+'/index.html'),hq=read(root+'/js/guild_hq.js');
check(html.indexOf('js/dungeon_maps.js')>0 && html.indexOf('js/dungeon_maps.js')<html.indexOf('js/horde_cave.js'),'index.html 순서');
check(hq.includes("'dungeon_maps', 'horde_cave'"),'본부 시뮬 작업자 스크립트');
check(hc.includes("shape==='built'")&&hc.includes("s==='built'"),'horde_cave 연결');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(252);
G.newGame('knight',null,{seed:252,selection:true});G.qaDemonJump('outer');for(let i=0;i<10;i++)G.update(dt);
// 조각 모양 검사: 줄 길이가 같고, 쓰는 글자만
for(const [th,ps] of Object.entries(DUNGEON_MAPS.pieces))for(const [k,p] of Object.entries(ps)){
  check(new Set(p.rows.map(r=>r.length)).size===1,'조각 줄 길이 '+th+'/'+k);
  check(p.rows.every(r=>/^[#.g$np]+$/.test(r)),'조각 글자 '+th+'/'+k);
  check(Math.max(p.rows.length,p.rows[0].length)<=DUNGEON_MAPS.slot,'조각이 칸보다 큼 '+k);
}
for(const [k,pl] of Object.entries(DUNGEON_MAPS.plans)){const P=DungeonBuild.parsePlan(pl);check(P.cells.filter(c=>c.kind==='S').length===1&&P.cells.filter(c=>c.kind==='E').length===1,'층 틀 입구·계단 '+k);}
const sizes=[];
for(let s=1;s<=30;s++){
  G.qaEnterDungeon('desert_pyramid');for(let i=0;i<3;i++)G.update(dt);
  const c=G.S.world.horde.cave;check(c.map.shape==='built','들어가면 조립 층 '+c.map.shape);
  c.seed=s*7919;c.floor=s%2?1:2;
  const m=DungeonBuild.layout(c,{built:64}),T=m.tiles,ok=(x,y)=>T[y]?.[x]&&T[y][x]!=='wall';
  let fl=0;for(const r of T)for(const t of r)if(t&&t!=='wall')fl++;
  const st=[Math.floor(m.entry[0]),Math.floor(m.entry[1])];check(ok(...st),'입구 바닥 '+s);
  const seen=new Set([st+'']),q=[st];
  while(q.length){const [x,y]=q.pop();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=[x+dx,y+dy];if(ok(...k)&&!seen.has(k+'')){seen.add(k+'');q.push(k);}}}
  const reach=p=>seen.has([Math.floor(p.x??p[0]),Math.floor(p.y??p[1])]+'');
  check(seen.size===fl,'섬 '+s+' '+(fl-seen.size));check(reach(m.stairs),'계단 '+s);
  for(const p of [...m.treasures,...m.wideGroups,...m.deviceSpots])check(reach(p),'닿지 않는 자리 '+s);
  check(m.wideGroups.length>=15&&m.treasures.length>=2,'무리·보물 '+s);
  sizes.push(fl);
}
const avg=sizes.reduce((a,b)=>a+b,0)/sizes.length;
check(avg>=1400*3,'옛 미로(약 1400칸)의 3배 이상 '+avg);
// v2.53a 보스 층도 조립(북쪽 보스방), 레이드·마왕성은 옛 판
const c=G.S.world.horde.cave;c.floor=3;check(DungeonBuild.planFor(c),'보스 층도 조립');
const mb=DungeonBuild.layout({dungeon:'desert_pyramid',seed:3,floor:3,depth:3},{built:64},{depth:3});check(mb.bossGate&&mb.sections[1].kind==='boss','보스방');
c.floor=1;c.dungeon='waste_smelter';check(!DungeonBuild.planFor(c),'레이드는 옛 판');
print('v252a-built-floors 통과 · 평균 '+Math.round(avg)+'칸 · 최소 '+Math.min(...sizes));
