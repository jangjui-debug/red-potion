// v2.54a 레이드 넷 새 판: 앞 층들은 조립 판(넓은 길·중간보스), 마지막 층은 옛 레이드 보스 판 그대로. 네 수호자는 층마다 다른 수호자
const root=(typeof scriptArgs!=='undefined'&&scriptArgs[1])||'.',dt=1/30;function check(ok,msg){if(!ok)throw Error(msg);}load(root+'/tools/party-engine.js');
const want={waste_smelter:3,volcano_caldera:3,jungle_altar:3,four_altar:5};
for(const [k,n] of Object.entries(want)){const d=DUNGEON_MAPS.dungeons[k],cfg=CaveRooms.config[k];
  check(d&&d.raid&&cfg.kind==='raid'&&cfg.maxDepth===n&&cfg.layered,'설정 '+k);
  for(let depth=1;depth<n;depth++){const floor=depth===1?1:2,m=DungeonBuild.layout({dungeon:k,seed:depth*31,floor,depth},{built:64},{depth});
    let fl=0;for(const r of m.tiles)for(const t of r)if(t&&t!=='wall')fl++;check(fl>=3500,'크기 '+k+' '+depth+' '+fl);
    if(floor===2||d.midAll)check(m.midBoss,'중간보스 '+k+' '+depth);}
  check(!DungeonBuild.planFor({dungeon:k,floor:3}),'보스 층 옛 판 '+k);}
const names=[1,2,3,4].map(depth=>DungeonBuild.layout({dungeon:'four_altar',seed:9,floor:depth===1?1:2,depth},{built:64},{depth}).midBoss.name);
check(new Set(names).size===4&&names[0].includes('동방'),'네 수호자 '+names);
// 용광로 한 바퀴(체력·물약 받쳐 줌): 조립 2층 → 옛 보스 판 → 끝
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(77);
G.newGame('knight',null,{seed:77,selection:true});G.qaDemonJump('outer');for(let i=0;i<10;i++)G.update(dt);
check(G.qaEnterDungeon('waste_smelter'),'입장');for(let i=0;i<20;i++)G.update(dt);
const w=G.S.world,p=w.localActor;p.lv=Math.max(p.lv,60);G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'cave3',homeRed:0});
const t0=w.t,shapes=new Set();let deepest=0;
while(w.t-t0<50*60){G.update(dt);const q=w.localActor;if(q.hp<q.maxhp*.5)q.hp=q.maxhp;if(q.inv)q.inv.red=Math.max(q.inv.red||0,200);const c=w.horde?.cave;if(!c)break;deepest=Math.max(deepest,c.depth);shapes.add(c.map.shape);}
check(!w.horde?.cave&&deepest===3&&shapes.has('built')&&shapes.has('plaza'),'용광로 완주 '+deepest+' '+[...shapes]);
print('v254a-raid-built 통과 · 용광로 '+((w.t-t0)/60).toFixed(1)+'분 · 수호자 '+names.join('·'));
