// v2.52c 40부 중간보스 방: 2층(틀 2번) 조립 층에 중간보스 방. 들어서면 문 닫힘 → 잡으면 열림·상자, 계단은 토벌 100% + 중간보스 둘 다
const root=(typeof scriptArgs!=='undefined'&&scriptArgs[1])||'.',dt=1/30;load(root+'/tools/party-engine.js');
function check(ok,msg){if(!ok)throw Error(msg);}
localStorage.data.clear();localStorage.setItem('redpotion.fieldHorde','1');Math.random=rng(5101);
// 층 틀 30개 씨앗: 2층엔 중간보스 방, 1층엔 없음, 문 칸이 바닥, 방 가운데 닿음
for(let s=1;s<=30;s++){
  const c2={dungeon:'desert_pyramid',seed:s*31,floor:2,depth:2},m2=DungeonBuild.layout(c2,{built:64});
  check(m2.midBoss&&m2.midBoss.doors.length>=3&&m2.midBoss.doorAt.length>=1,'2층 중간보스 방 '+s);
  check(m2.midBoss.doors.every(i=>m2.tiles[Math.floor(i/m2.width)][i%m2.width]==='tfloor'),'문 칸은 바닥 '+s);
  check(!m2.wideGroups.some(g=>Math.hypot(g.x-m2.midBoss.x,g.y-m2.midBoss.y)<3),'중간보스 방엔 보통 무리 없음 '+s);
  const c1={dungeon:'desert_pyramid',seed:s*31,floor:1,depth:1};check(!DungeonBuild.layout(c1,{built:64}).midBoss,'1층엔 중간보스 없음 '+s);
}
G.newGame('knight',null,{seed:5101,selection:true});G.qaDemonJump('outer');for(let i=0;i<10;i++)G.update(dt);
G.qaEnterDungeon('desert_pyramid');for(let i=0;i<30;i++)G.update(dt);
const p=G.S.world.localActor;G.dispatch({type:'autoHunt',actorId:p.id,op:'start',route:'cave3',homeRed:0});
const seen=new Set();let lockedN=0,phaseAtDone=null,chest=false,gaugeTest=false;
for(let i=0;i<30*60*12;i++){
  G.update(dt);const q=G.S.world.localActor;if(q.hp<q.maxhp*.4)q.hp=q.maxhp;
  const w=G.S.world,c=w.horde?.cave;if(!c)break;
  if(c.depth===2&&c.mid){
    seen.add(c.mid.state+(c.mid.locked?'L':''));
    if(c.mid.locked)lockedN=Math.max(lockedN,c.lockedTiles.size);
    // 중간보스가 살아 있을 때 토벌을 채우면 계단은 아직 닫혀 있어야 한다
    if(c.mid.state==='fight'&&!gaugeTest){gaugeTest=true;CaveGround.addGauge(w,q,c.killGoal);check(c.phase==='fight'&&c.gaugeFull,'중간보스 전 계단 닫힘');}
    if(c.mid.state==='fight'&&!globalThis.__artChk){globalThis.__artChk=1;const b=w.monsters.find(m=>m.midBoss);check(b&&b.trueArt==='mb_tombMummy'&&b.artScale===.8,'중간보스 전용 그림 '+b?.trueArt);}   // v2.54i 설명 글이 코드를 가려 그림이 안 붙던 것 잡기
    if(c.mid.state==='done'&&phaseAtDone==null){phaseAtDone=c.phase;chest=c.objects.some(o=>o.kind==='wideChest'&&o.mid);}
  }
  if(c.depth>=3)break;
}
check(seen.has('wait')&&seen.has('fight')&&seen.has('fightL')&&seen.has('done'),'상태 '+[...seen]);
check(lockedN>=4,'문 잠김 '+lockedN);
check(phaseAtDone==='clear','토벌 채운 뒤 중간보스 잡으면 계단 열림 '+phaseAtDone);
check(chest,'중간보스 상자');
{const hc=read(root+'/js/horde_cave.js'),i=hc.indexOf('function midSpawn'),body=hc.slice(i,hc.indexOf('\n  }',i));check(!/[^.\w]depthOf\(/.test(body),'midSpawn은 HordeCave.depthOf를 써야 함(브라우저에선 depthOf가 이 영역에 없음)');}
const src=read(root+'/js/game.js');check(src.includes("m.midBoss.doorAt"),'문 그림');
print('v252c-mid-boss 통과 · 문 '+lockedN+'칸');
