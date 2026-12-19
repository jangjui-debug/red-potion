// v2.51h 던전 순회 단추(주인 텔레그램 5780·5782): 던전을 4개씩 나눠 빠르게 돌며 던전 맵 시험
const root=arguments[0]||'.',dt=1/30;
load(root+'/tools/party-engine.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const mt=readFile(root+'/js/map_tour.js'),hq=readFile(root+'/js/guild_hq.js');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5101);
G.newGame('knight',null,{seed:5101,selection:true});
const list=G.qaDungeonList();
ok(list.length>=18 && !list.some(k=>/^demon_|human_keep/.test(k)),'던전 목록 '+list.length+'곳(마왕성 빼고)');
const res=[];
for(const k of list){
  let p=G.S.world.localActor;p.dead=false;p.hp=p.maxhp;
  const e=G.qaEnterDungeon(k);for(let i=0;i<30;i++)G.update(dt);
  const c=G.S.world.horde?.cave;res.push(k+(e&&c?.dungeon===k?'':'✗'));
}
print('  '+res.join(' '));
ok(res.every(s=>!s.endsWith('✗')),'모든 던전에 바로 들어감');
ok(/async function visitDungeon\(key\)/.test(mt) && /startsWith\('@dg:'\)\) await visitDungeon/.test(mt),'순회가 던전을 돈다');
ok(/function floorCheck\(c, p, key\)/.test(mt) && /note\('섬'/.test(mt) && /note\('계단'/.test(mt) && /note\('막힘'/.test(mt),'층마다 맵 검사(섬·계단)·막힘');
ok(hq.includes("dg:' + a") && /dungeons: dg/.test(hq),'본부 시험 줄 던전 순회 단추(4개씩)');
print('v251h-dungeon-tour 통과 · 단언 '+n+'개');
