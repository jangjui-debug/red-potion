// v2.53a 40부 던전 15곳: 층 틀 1·2·보스 × 씨앗 12개 — 섬·막힘 없음, 계단·자리 닿음, 2층 중간보스, 보스 층 보스방, 4층 이상
const root=(typeof scriptArgs!=='undefined'&&scriptArgs[1])||'.',dt=1/30;function check(ok,msg){if(!ok)throw Error(msg);}load(root+'/tools/party-engine.js');
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(9);
const out=[];
for(const [k,d] of Object.entries(DUNGEON_MAPS.dungeons)){
  const cfg=CaveRooms.config[k];const sizes=[],bad=[];
  for(let s=1;s<=12;s++)for(const floor of (d.raid?[1,2]:[1,2,3])){   // v2.54a 레이드: 보스 층은 옛 레이드 판 그대로
    const c={dungeon:k,seed:s*7919+floor,floor,depth:floor};let m;
    try{m=DungeonBuild.layout(c,{built:64},{depth:floor});}catch(e){bad.push('throw '+floor+' '+e.message);continue;}
    const T=m.tiles,ok=(x,y)=>T[y]?.[x]&&T[y][x]!=='wall';let fl=0;for(const r of T)for(const t of r)if(t&&t!=='wall')fl++;
    const st=[Math.floor(m.entry[0]),Math.floor(m.entry[1])];if(!ok(...st)){bad.push('entry'+floor);continue;}
    const seen=new Set([st+'']),q=[st];while(q.length){const [x,y]=q.pop();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const kk=[x+dx,y+dy];if(ok(...kk)&&!seen.has(kk+'')){seen.add(kk+'');q.push(kk);}}}
    const R=p=>seen.has([Math.floor(p.x??p[0]),Math.floor(p.y??p[1])]+'');
    if(seen.size!==fl)bad.push('island'+floor+':'+(fl-seen.size));if(!R(m.stairs))bad.push('stairs'+floor);
    for(const p of [...m.treasures,...m.wideGroups,...m.deviceSpots,...(m.decor||[])])if(!R(p)){bad.push('spot'+floor);break;}
    if((floor===2||d.midAll)&&!m.midBoss)bad.push('nomid');if(floor===3&&(!m.bossGate||m.sections.length!==2))bad.push('noboss');
    if(floor===3){const g=m.bossGate,i=Math.floor(g.y)*m.width+Math.floor(g.x);if(!ok(Math.floor(g.x),Math.floor(g.y)))bad.push('gate');}
    if(m.wideGroups.length<8)bad.push('fewgroups'+floor+':'+m.wideGroups.length);
    sizes.push(fl);
  }
  const avg=Math.round(sizes.reduce((a,b)=>a+b,0)/Math.max(1,sizes.length));
  out.push(k+' max'+cfg.maxDepth+(cfg.layered?'L':'')+' deep'+HordeCave.isDeep({dungeon:k})+' avg'+avg+' min'+Math.min(...sizes)+' '+([...new Set(bad)].join(',')||'OK'));
}
print(out.join('\n'));
check(Object.keys(DUNGEON_MAPS.dungeons).length>=15,'던전 15곳');
for(const l of out)check(/ OK$/.test(l),'문제: '+l);
for(const [k,d] of Object.entries(DUNGEON_MAPS.dungeons))check(CaveRooms.config[k].maxDepth>=(d.raid?3:4),'층 수 '+k);
for(const [k,d] of Object.entries(DUNGEON_MAPS.dungeons))if(d.raid)check(CaveRooms.config[k].kind==='raid'&&!DungeonBuild.planFor({dungeon:k,floor:3}),'레이드 보스 층은 옛 판 '+k);
const gs=read(root+'/js/game.js');check(gs.includes('40부 땅 소품'),'소품 그림');
load(root+'/js/art_props_astra_meta.js');for(const [k,d] of Object.entries(DUNGEON_MAPS.dungeons))for(const key of d.decor||[])check(window.PROPS_ASTRA[key],'소품 그림 '+k+' '+key);
for(const [k,d] of Object.entries(DUNGEON_MAPS.dungeons))check(d.look?.tile&&d.look?.floor,'땅 벽·바닥 '+k);check(gs.includes('function caveLook(c)'),'벽·바닥 고르기');
print('v253a-dungeons-15 통과');
