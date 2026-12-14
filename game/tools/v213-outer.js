// game/에서 jsc tools/v213-outer.js -- .
// v2.13 바깥 땅 다섯 곳의 물량 난전(두 단추): 무리 설치, 두 단추 켜짐, 특수 둥지 보존, 끄면 옛 방식, 떠나면 정리.
const root=arguments[0] || '.',dt=1/60;
load(root+'/tools/party-engine.js');
const regions=['steppe','plateau','waste','taiga','swamp'];
function start(enabled){
  localStorage.data.clear();
  localStorage.setItem('redpotion.fieldHorde',enabled?'1':'0');
  Math.random=rng(213);
  G.newGame('knight',null,{seed:213,selection:true});
  const p=G.S.p;p.twoOptions={...(p.twoOptions||{}),enabled:true,combo:true};
  if(p.prologue)p.prologue.done=true;
  return p;
}
for(const id of regions){
  const p=start(true),r=D.WORLD_REGIONS[id],cfg=r.outerHorde;
  check(cfg && cfg.groups.length>0,'설정 '+id);
  G.dev.moveRegion(id,false,true,r.camp || r.meadow.entry);
  const w=G.S.world,h=w.fieldHorde;
  check(h && h.outer && h.huntConfig && h.groups.length===cfg.groups.length,'무리 설치 '+id);
  check(h.groups.every(g=>g.type==='squad' && g.id && g.members.length>=D.WORLD_REGIONS[id].outerHorde.groups.find(c=>c.id===g.id).count),'분대 크기 '+id);
  const parties=r.meadow.nests.filter(n=>n.party).length;
  const special=G.S.mons.filter(m=>!m.dead && m.steppeNest && m.steppeNest.party).length;
  check(parties===0 || special>0,'파티 둥지 보존 '+id);
  check(G.S.mons.every(m=>!m.steppeNest || m.steppeNest.party),'보통 둥지 교체 '+id);
  check(!HordeTrial.twoActive(p,w),'야영지 안에서는 꺼짐 '+id);
  const g=h.groups[0];p.x=g.x-1.5;p.y=g.y;
  for(let i=0;i<10;i++) G.update(dt);
  check(HordeTrial.twoActive(p,w),'두 단추 켜짐 '+id);
  const before=g.members.reduce((a,m)=>a+m.hp,0);
  for(let k=0;k<8;k++){G.dispatch({type:'twoPress',color:'red',phase:'tap'});for(let i=0;i<20;i++)G.update(dt);}
  const after=g.members.reduce((a,m)=>a+(m.dead?0:m.hp),0);
  check(after<before,'빨강 단추 피해 '+id);
  print(id,'무리',h.groups.length,'마리',h.members.length,'피해',Math.round(before-after));
  G.dev.moveRegion(1,false,true);
  check(!G.S.world.fieldHorde?.outer,'분지로 돌아오면 정리 '+id);
}
// 끄면 옛 둥지 그대로
{
  const p=start(false);G.dev.moveRegion('steppe',false,true,D.WORLD_REGIONS.steppe.camp);
  check(!G.S.world.fieldHorde && G.S.mons.some(m=>m.steppeNest),'끄면 옛 대초원');
}
print('v213-outer 통과');
