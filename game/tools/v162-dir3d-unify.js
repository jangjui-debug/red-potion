// game/에서 jsc tools/v162-dir3d-unify.js -- .
const root = arguments[0] || '.';
load(root+'/tools/gfx-engine.js');
const engine = boot('absent',false,false,root,source => source.replace('  window.GAME = {',
  '  window.scene={drawTownNpc,drawHomeNpc,drawTownItemBody,drawGuildUnit,drawTrainingItem,spawnMon,toScreen};  window.GAME = {'));
engine.eval(`
  function check(ok,msg) { if (!ok) throw Error(msg); }
  const dir='art/px/dir_3d/', real=JSON.parse(readFile(root+'/'+dir+'units.json'));
  const residents=['merchant','alchemist','smith','captain','coachman','guildmaster',
    'dwarf_smith','beast_hunter','orc_elder','elf_warden','scale_elder',
    ...['dwarf','beast','orc','elf','scale'].flatMap(r=>['f','m'].map(g=>r+'_villager_'+g))];
  // Gameplay keeps its real NPC roles. Only the sheet lookup crosses into the fixture namespace.
  const fixture=kind=>'zz_test_'+kind;
  const aliases=new Set([...residents,'wolf','bomber','ironWarlord','clanConscript']);
  const key=kind=>aliases.has(kind)?fixture(kind):kind;
  const units={goblin:real.goblin,knight:real.knight};
  for (const kind of residents) units[fixture(kind)]={...real.goblin,acts:['idle','walk']};
  for (const kind of ['wolf','bomber','ironWarlord','clanConscript'])
    units[fixture(kind)]={...real.goblin,scale:kind==='ironWarlord'?.75:.5};
  function fixtureLoader() {
    const code=readFile(root+'/js/art_dir.js').replace("snowWolf:['wolf'", "snowWolf:['zz_test_wolf'");
    eval(code.replace('  const steppeColors =', '  UNITS.zz_test_wolf=UNITS.wolf; const steppeColors ='));
    for (const method of ['has','draw','frameInfo','unitActs','hasOwn']) {
      const original=DIR8[method], i=method==='draw' || method==='hasOwn'?1:0;
      DIR8[method]=(...args)=>{args[i]=key(args[i]);return original(...args);};
    }
  }
  globalThis.fetch=async path=>({ok:true,json:async()=>path.startsWith(dir)?units:JSON.parse(readFile(root+'/'+path))});
  globalThis.Image=class {
    set src(path) {
      this.path=path;
      if (path.startsWith(dir) && path.startsWith(dir+'zz_test_')) {
        const stem=path.slice(dir.length,-4), split=stem.lastIndexOf('_');
        check(units[stem.slice(0,split)]?.acts.includes(stem.slice(split+1)),'없는 PNG 요청 '+path);
        this.naturalWidth=768; this.naturalHeight=640;
      } else if (path.startsWith('art/px/dir') || ['merchant','smith','alchemist','coachman','captain','guildmaster'].some(k=>path.startsWith('art/px/npc/'+k+'_'))) {
        const data=readFile(root+'/'+path,'binary');
        const png=new DataView(data.buffer,data.byteOffset,data.byteLength);
        this.naturalWidth=png.getUint32(16); this.naturalHeight=png.getUint32(20);
      }
      if (this.naturalWidth) this.onload?.();
    }
    get src() { return this.path; }
  };
  const pixels=PIXEL_ENV;
  load(root+'/js/art_px.js');
  pixels.draw=PIXEL_ENV.draw;
  DIR8.setStyle('3d'); fixtureLoader(); DIR8.has('goblin'); drainMicrotasks();
  Math.random=rng(131); GAME.newGame('knight','male',{seed:131}); GAME.resize();
  const s=GAME.S,p=s.world.localActor;
  let seen=[];
  globalThis.canvasProbe=(ctx,op,args)=>{if(op==='drawImage' && args[0]?.path) seen.push(args[0].path);};
  function expect(kind,act,paint) {
    seen=[]; paint();
    check(seen.includes(dir+key(kind)+'_'+act+'.png'),kind+' '+act+' 그리기 '+seen.filter(k=>k.startsWith(dir)));
  }
  DATA.FEEL.anim.hdBeast=false; DATA.FEEL.anim.dir8=false;
  const m=s.mons.find(m=>m.kind==='goblin') || scene.spawnMon('goblin',p.x+2,p.y);
  p.x=m.x-.5; p.y=m.y; fightTest.camera(); s.mons=[m];
  const paint=()=>GAME.draw();
  expect('goblin','idle',paint);
  m.x+=.05; expect('goblin','walk',paint);
  m.state='windup'; m.windT=.2; expect('goblin','atkA',paint);
  m.dead=true; m.deadAt=s.t; expect('goblin','die',paint);
  m.dieFly={t0:s.t,vx:1,vy:0,d:.4}; expect('goblin','fly',paint);
  for(const kind of ['wolf','bomber','ironWarlord','clanConscript']) {
    const d={...DATA.MONSTERS.orc,base:'orc'};
    s.mons=[]; scene.spawnMon(kind,p.x+.5,p.y,null,d);
    expect(kind,'idle',paint);
  }
  // 발 원점까지 실제 Canvas 변환을 합성한다. 정예와 탈것 배율을 함께 적용한다.
  const large=s.mons[0];
  large.kind='ironWarlord'; large.elite=true; large.dungeonBoss={scale:1.95};
  let matrix=[1,1,0,0], stack=[], footprint;
  globalThis.canvasProbe=(ctx,op,a)=>{
    if (op==='save') stack.push(matrix.slice());
    if (op==='restore' && stack.length) matrix=stack.pop();
    if (op==='translate') {matrix[2]+=a[0]*matrix[0];matrix[3]+=a[1]*matrix[1];}
    if (op==='scale') {matrix[0]*=a[0];matrix[1]*=a[1];}
    if (op==='drawImage' && a[0]?.path?.startsWith(dir+fixture('ironWarlord')+'_'))
      footprint=[...matrix,a[5],a[6]];
  };
  large.x=p.x-1; large.y=p.y;
  const foot=scene.toScreen(large.x,large.y);
  paint();
  check(footprint && Math.abs(Math.abs(footprint[0])-.75*1.5*1.95)<1e-9 &&
    footprint[2]===foot[0] && footprint[3]===foot[1] && footprint[4]===-64 && footprint[5]===-120,'대형 정예·보스 발 기준점');
  globalThis.canvasProbe=(ctx,op,args)=>{if(op==='drawImage' && args[0]?.path) seen.push(args[0].path);};
  const inherited=DIR8.frameInfo('snowWolf','idle',2,0);
  check(inherited.image.rpKind===fixture('wolf') && inherited.w===128 && inherited.scale===.5,'눈늑대 기반 색칠');
  DIR8.has('boar'); drainMicrotasks();
  check(DIR8.frameInfo('boar','idle',2,0).image.path.includes('dir_new/boar_'),'미등록 멧돼지');
  const spotIds=['potion','alch','smith','guard','coach'];
  spotIds.forEach((id,i)=>expect(residents[i],'idle',()=>scene.drawTownNpc({id,at:[0,0],x:p.x,y:p.y},1,p)));
  expect('guildmaster','idle',()=>scene.drawTownItemBody({kind:'npcDeco',name:'guildmaster',x:p.x,y:p.y,near:()=>true},1,p,1));
  for(const kind of residents.slice(6))
    expect(kind,'idle',()=>scene.drawHomeNpc({asset:'npc/'+kind+'_idle',x:p.x,y:p.y},p,1));
  expect('elf_warden','walk',()=>scene.drawTrainingItem({kind:'trainee',key:'melee1',
    a:{cls:'archer',unit:'elf_warden',id:1},x:p.x,y:p.y},1));
  expect('elf_warden','walk',()=>scene.drawGuildUnit({cls:'archer',unit:'elf_warden',hp:1,moving:true},80,80));
  // 같은 3D 설정에서 두 유닛의 등록만 빠진 새 로더를 시작한다.
  delete units[fixture('merchant')]; delete units[fixture('dwarf_smith')];
  const testImage=Image;
  globalThis.Image=class {};
  fixtureLoader();
  globalThis.Image=testImage;
  DIR8.has('goblin'); drainMicrotasks();
  check(DIR8.style==='3d' && !DIR8.hasOwn('3d','merchant'),'부분 등록');
  for (const [kind,paintNpc] of [
    ['merchant',()=>scene.drawTownNpc({id:'potion',at:[0,0],x:p.x,y:p.y},1,p)],
    ['smith',()=>scene.drawHomeNpc({asset:'npc/dwarf_smith_idle',x:p.x+8,y:p.y},p,1)]
  ]) {
    seen=[];paintNpc();
    check(seen.some(path=>path.startsWith('art/px/npc/'+kind+'_')),'기존 NPC '+kind);
  }
  DIR8.setStyle('3d');
  GAME.dev.moveRegion('swamp',false,true); p.x=13.8;p.y=10.6;fightTest.camera();
  for(const kind of ['scale_villager_f','scale_villager_m']) expect(kind,'idle',paint);
`);
// 게임을 매번 새 전역에서 시작하고, 전투 도중 화면을 그리면서 매 틱의 상태를 비교한다.
function battle(style) {
  const env=boot('absent',false,true);
  env.styleName=style;
  return env.eval(`
    globalThis.fetch=async path=>({ok:true,json:async()=>JSON.parse(readFile(root+'/'+path))});
    globalThis.Image=class {
      set src(path) { this.path=path; this.naturalWidth=768; this.naturalHeight=path.includes('dir_3d')?640:480; }
    };
    DIR8.setStyle(styleName); DIR8.has('goblin'); drainMicrotasks();
    let calls=0;
    const next=rng(131);
    Math.random=()=>{calls++;return next();};
    GAME.newGame('knight','male',{seed:131}); GAME.resize();
    const s=GAME.S,p=s.world.localActor;
    
    if(calls!==2 * firstFieldCount() || s.mons.length!==firstFieldCount() || !firstFieldSnapshot(s.mons)) throw Error('초기 배치 '+styleName);
    const mob=s.mons.find(m=>m.kind==='goblin') || s.mons[0],hp=mob.hp;
    p.x=mob.x-.5;p.y=mob.y;fightTest.camera();
    GAME.dispatch({type:'attack',mobId:mob.id});
    const rolls=[],ticks=[];
    for (const source of [s,s.world]) {
      const roll=source.rng.bind(source);
      source.rng=()=>{const n=roll();rolls.push(n);return n;};
    }
    for(let i=0;i<240;i++) {
      GAME.update(1/60); clock+=1000/60; GAME.draw();
      ticks.push([calls,rolls.length,s.world.seed,p.x,p.y,p.hp,p.xp,mob.x,mob.y,mob.hp,mob.dead]);
    }
    if(mob.hp>=hp) throw Error('전투 피해 '+styleName);
    JSON.stringify([rolls,ticks,s.mons.map(m=>[m.kind,m.x,m.y,m.hp])])
  `);
}
const old=battle('old');
for(const style of ['new','3d']) if (battle(style)!==old) throw Error('전투·난수 불일치 '+style);
print('v1.62 통과 · 고블린 실물 이동·공격·시체, 지역 몬스터, 본성 6명·고향 15명·야영지 2명·길드 대원');
