// v2.53a 40부 새 던전 자동 사냥: 대표 넷(굴·넓은 야영굴·긴 협곡·심층 성채)을 물약·체력 받쳐 주며 돌려 막힘 없이 내려가는지
const root=(typeof scriptArgs!=='undefined'&&scriptArgs[1])||'.',dt=1/30;load(root+'/tools/party-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
const want={cave:4,steppe_camp:4,canyon_gorge:4,ice_citadel:3};
const out=[];
for(const [k,need] of Object.entries(want)){
  localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(77);
  G.newGame('knight',null,{seed:77,selection:true});G.qaDemonJump('outer');for(let i=0;i<10;i++)G.update(dt);
  check(G.qaEnterDungeon(k),'입장 '+k);for(let i=0;i<20;i++)G.update(dt);
  const w=G.S.world,p=w.localActor;G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'cave3',homeRed:0});
  const t0=w.t;let deepest=0,mid=0,lastKey='',lastProg=w.t,shapes=new Set();
  while(w.t-t0<45*60){
    G.update(dt);const q=w.localActor;if(q.hp<q.maxhp*.5)q.hp=q.maxhp;if(q.inv)q.inv.red=Math.max(q.inv.red||0,200);
    const c=w.horde?.cave;if(!c)break;deepest=Math.max(deepest,c.depth);shapes.add(c.map.shape);if(c.mid?.state==='done')mid=1;
    const key=c.depth+':'+c.phase+':'+Math.round(c.killGauge||0)+':'+(c.mid?.state||'')+':'+(w.monsters.filter(m=>!m.dead).reduce((a,m)=>a+m.hp,0)|0);
    if(key!==lastKey){lastKey=key;lastProg=w.t;}
    check(w.t-lastProg<120,'막힘 '+k+' d'+c.depth+' '+c.phase);
    if(deepest>=need&&(need<4||!w.horde?.cave))break;
  }
  check(deepest>=need,'깊이 '+k+' '+deepest+'/'+need);check(mid,'중간보스 '+k);check(shapes.size===1&&shapes.has('built'),'모두 조립 층 '+k+' '+[...shapes]);
  out.push(k+' '+deepest+'층 '+((w.t-t0)/60).toFixed(1)+'분');
}
print('v253b-built-autohunt 통과 · '+out.join(' · '));
