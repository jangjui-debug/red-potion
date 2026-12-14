// jsc tools/v090-party2.js -- . walk hero balanced default shortest mine 5 6 3 11 knight --observe --passive
const args90=Array.from(arguments), root=args90[0] || '.';
function patch90(source,from,to) {
  if (source.split(from).length!==2) throw Error('측정 위치 확인 '+from);
  return source.replace(from,to);
}
function walk90(grade,policy,formation,...args) {
  if (!['normal','elite','hero'].includes(grade) || !['balanced','save','ready'].includes(policy) ||
      !['default','near','far','both'].includes(formation)) throw Error('동행 측정 인자 오류');
  const env=createGlobalObject();
  Object.assign(env,{root,grade,policy,formation,walkArgs90:[root,...args.filter(a=>a!=='--observe'),'--observe']});
  env.eval('var output90=[]; globalThis.print=line=>output90.push(line);');
  env.eval(patch90.toString()+';('+runPartyWalk.toString()+')()');
  return env.eval('output90');
}
function runPartyWalk() {
  const original=load;
  globalThis.load=path=>{
    if (path.endsWith('v062-engine.js')) {
      let src=patch90(readFile(path),"lv,grade:'normal',traits","lv,grade,traits");
      src=patch90(src,"if (!GAME.guildOrder(0,'escort'))",`
        for (const a of g.roster) {
          const alt=formation==='both' || formation===(GAME.guildClasses[a.cls].wall?'far':'near');
          GAME.setPartyBehavior(a,'together',35,+alt,policy);
        }
        if (!GAME.guildOrder(0,'escort'))`);
      return (0,eval)(src);
    }
    original(path);
    if (path.endsWith('v079-walk-observer.js')) {
      const base=instrumentWalk;
      globalThis.instrumentWalk=source=>{
        let src=base(source);
        for (const [mark,addition] of [
          ['const budget=escortAttackDamage(a,hits[0],count)+book.reserve;', 'partySample[slot]++;'],
          ['function guildInjure(a, visible) {','if (a.escortRed!=null) partySample.injuries++;'],
          ['c.bars.set(r.id,cells);','partySample.doors++;']
        ]) src=patch90(src,mark,mark+' '+addition);
        const end='    });\n  }\n  function guildFace(';
        return patch90(src,end,`      partySample.maxGap=Math.max(partySample.maxGap,dist(a,p));
          if (foe && room) {
            const group=partySample[guildClasses[a.cls].wall?'back':'front'];
            group[0]+=dist(a,p); group[1]++;
          }
        `+end);
      };
    }
  };
  let src=patch90(readFile(root+'/tools/v062-walk.js'),'const p=run?.player',
    'globalThis.partySample={button1:0,button2:0,injuries:0,doors:0,maxGap:0,front:[0,0],back:[0,0]}; const p=run?.player');
  src=patch90(src,'elapsed+=dt;',`elapsed+=dt;
    if (S.cave===c && c.floor===floor && GAME.escortParty()) for (const a of GAME.guildMembers(GAME.escortParty())) {
      partySample.maxGap=Math.max(partySample.maxGap,Math.hypot(a.x-p.x,a.y-p.y));
    }`);
  src=patch90(src,'return {...skillReport','return {partySample,...skillReport');
  Function('arguments',src)(walkArgs90);
}
if (args90[1]==='walk') walk90(...args90.slice(2)).forEach(line=>print(line));
else {
  load(root+'/tools/party-engine.js');
  checkDuties90();
  if (args90[1]!=='duties') check90();
}

// Record actual strikes, legacy windups and the receipt from the unmodified v0.89 engine.
function checkDuties90() {
  const result={gate:[],wall:[],nest:[]};
  for (const cls of Object.keys(D.GUILD.classes)) for (const duty of Object.keys(result)) {
    if (duty==='wall' && !D.GUILD.classes[cls].wall) continue;
    const p=fresh(), a=hire(cls), g=G.guildOf();
    G.setPartyBehavior(a,'outer',55,1,'ready');
    if (duty==='nest') {
      check(G.guildOrder(0,'nest','cave','front','scout'),'정찰 출발');
      for (let i=0;i<100 && !g.parties[0].receipt;i++) F.updateGuildDispatch(1);
      check(g.parties[0].receipt,'정찰 영수증 발행');
      result.nest.push([cls,g.parties[0].receipt,g.loot,a.hp,a.xp]);
    } else {
      const wall=duty==='wall';
      const post=D.WALL_POSTS.findIndex(z=>z.side==='east');
      check(wall?G.guildPost(post,a.id):G.guildOrder(0,'gate','east'),'근무 배치 '+cls);
      const gate=F.castle().gates.east, foes=[.4,.8,1.2].map(n=>F.spawnMon('boar',a.x+n*gate.dx,a.y+n*gate.dy));
      foes.forEach(m=>m.hp=m.max=10000);
      const events=[];
      for (let n=0;n<300;n++) {
        G.S.t=n*.05;
        F.updateGuild(.05,0); foes[0].state='chargeWind';
        const before=foes.map(m=>m.hp).join();
        F.guildAttack(a,foes,.05,wall,false,gate,0,null);
        if (before!==foes.map(m=>m.hp).join() || F.guildAction.get(a)?.windup===G.S.t+.25)
          events.push([n,foes.map(m=>m.hp),foes[0].state,a.brace||0]);
      }
      check(events.length && !a.escortSkills,cls+' 수비 중 동행 스킬 없음');
      result[duty].push([cls,events]);
    }
  }
  const hashes=Object.values(result).map(value=>{
    let h=2166136261;
    for (const c of JSON.stringify(value)) h=Math.imul(h^c.charCodeAt(0),16777619);
    return (h>>>0).toString(16);
  });
  check(hashes.join('/')==='bd57af8a/ccbe0d1/6790bdbc','임무별 실측 기록 '+hashes.join('/'));
  print('성문·성벽·정찰 영수증 '+hashes.join('/'));
}

function check90() {
  const grades=['normal','elite','hero'];
  function arena(cls,grade,policy='ready') {
    const p=fresh(), a=hire(cls,9,grade);
    G.setPartyBehavior(a,'together',35,0,policy);
    check(G.guildOrder(0,'escort'),'동행 출발');
    outside(p); F.alignEscort(G.escortParty());
    Object.assign(a,{x:p.x,y:p.y,cd:0});
    const m=F.spawnMon('slime',p.x+.6,p.y);
    Object.assign(m,{hp:9999,max:9999,target:p,state:'chase'});
    return {p,a,m,attack:()=>F.guildAttack(a,[m],.05,false,false,null,1,m)};
  }
  for (const cls of Object.keys(D.skills)) for (const grade of grades) {
    const {p,a,m,attack}=arena(cls,grade);
    const expected=['passive1','button1','button2'].slice(0,grades.indexOf(grade)+1);
    check(G.escortSlots(a).join()===expected.join(),cls+'/'+grade+' 허용 칸');
    const slots=new Set(['passive1']);
    for (let i=0;i<340;i++) {
      G.S.t+=.05; F.updateGuild(.05,0); attack();
      const state=F.guildAction.get(a);
      if (state?.cast && state.slot) slots.add(state.slot);
      check(m.target===p && m.state==='chase' && !m.boneSlow && !m.hitStunT && !m.heroPush,'적 표적·행동 보존 '+cls);
    }
    check([...slots].join()===expected.join() && m.hp<m.max,'실제 동행 타격 '+cls+'/'+grade);
    const hp=p.hp; F.hurtPlayer(17,m);
    check(hp-p.hp===17 && m.target===p,'주인공 피해 전량 '+cls);
  }
  // Each ordinary passive goes through a real attack or HP write, without a button slot.
  for (const cls of Object.keys(D.skills)) {
    const {a,p,m}=arena(cls,'normal');
    const other=F.spawnMon('wolf',m.x+.25,m.y); other.hp=other.max=9999;
    if (cls==='archer') {G.toggleEscort(); a.escortHold={x:a.x,y:a.y};}
    if (cls==='knight') {
      const hp=a.hp; F.hurtAlly(a,20); check(hp-a.hp===15,'기사 자기 방호');
      continue;
    }
    if (cls==='berserker') a.hp=a.max*.4;
    const interval={wizard:4,crossbow:6,peddler:3}[cls] || 1;
    for (let swing=1;swing<=interval;swing++) {
      G.S.t+=1; a.cd=0;
      F.guildAttack(a,[m,other],.01,false,false,null,1,m);
      const first=m.hp;
      G.S.t+=.35; F.guildAttack(a,[m,other],.01,false,false,null,1,m);
      if (cls==='dual') check(m.hp<first && first<9999,'두 칼의 후속타');
      else if (cls==='mage') check(F.guildAction.get(a).x===m.x && m.hp<9999 && !G.S.skels.length,'표적 해골 타격');
      else check((other.hp<9999)===(swing===interval),cls+' 패시브 추가 표적과 주기');
    }
  }
  function trail(alt) {
    const {p,a}=arena('archer','hero');
    G.setPartyBehavior(a,'together',35,+alt,'balanced');
    G.enterCave('cave');const c=G.S.cave,L=c.layout;
    const [x,y]=L.zones.find(z=>z.type==='corridor').center.map(n=>n+.5);
    p.x=x;p.y=y;a.x=x-.1;a.y=y;
    const offset=[[-1,0],[1,0],[0,-1],[0,1]].find(([dx,dy])=>F.walkable(x+dx,y+dy));
    const [dx,dy]=offset;
    a.x=x+dx;a.y=y+dy;
    c.trail=[{x,y,seq:0}];c.trailSeq=0;
    let path=[];
    for (let i=0;i<6;i++) { F.updateEscort(.05);path.push([a.x,a.y,a.footSeq]); }
    check(path[0][2]===0 && Math.hypot(a.x-x,a.y-y)<.4,'복도의 실제 발자국 이동');
    const hall=L.rooms.find(r=>r.type==='hall'), sill=hall.threshold[0];
    a.x=sill%L.width+.5; a.y=Math.floor(sill/L.width)+.5;
    [p.x,p.y]=hall.center.map(n=>n+.5);
    for (let i=0;i<4;i++) {F.updateEscort(.05); path.push([a.x,a.y]);}
    return JSON.stringify(path);
  }
  check(trail(false)===trail(true),'자리 변경 전후 복도·열린 문턱의 이동 좌표');
  for (const policy of ['save','balanced','ready']) {
    const {m,a,attack}=arena('knight','elite',policy);
    attack();
    check(!!F.guildAction.get(a)?.windup===(policy==='ready'),'일반 한 적 첫 공격 '+policy);
    if (policy==='balanced') {
      a.cd=0; attack(); a.cd=0; attack();
      check(F.guildAction.get(a)?.slot==='button1','평타 두 번 뒤 균형');
    }
    if (policy==='save') {
      for (const tag of ['elite','boss','large','captain']) {
        const {a,m,attack}=arena('knight','elite',policy);
        if (tag==='large') m.d={...m.d,bodySize:'l'};
        else if (tag==='captain') m.floodRole='captain'; else m[tag]=true;
        attack(); check(F.guildAction.get(a)?.windup,'아끼기 '+tag);
        if (tag==='boss' || tag==='captain') {
          m.hp=2; a.escortSkills.reserve=50; G.S.t+=.26; attack();
          check(m.hp===1 && !m.dead,'마지막 1 HP '+tag);
        }
      }
    }
  }
  {
    const {a,p,m}=arena('knight','hero');

    for (const [cls,alt] of [['knight',0],['knight',1],['archer',0],['archer',1]]) {
      a.cls=cls; a.x=p.x; a.y=p.y; m.x=p.x+2.5; p.target=m; F.buildGrid();
      G.setPartyBehavior(a,'together',35,alt,'ready');
      for (let i=0;i<50;i++) {G.S.t+=.05; F.updateEscort(.05);}
      check(Math.abs(a.y-p.y)>.45 && (cls!=='archer' || a.x<p.x),'정면 비우기 '+cls+alt);
      if (cls==='knight' && alt) check(Math.hypot(a.x-p.x,a.y-p.y)<=2,'곁 지키기 두 칸');
      if (cls==='archer' && alt) {
        const before=a.x; m.x=p.x+1; F.buildGrid();
        for (let i=0;i<50;i++) F.updateEscort(.05);
        check(a.x<before && Math.abs(Math.hypot(a.x-m.x,a.y-m.y)-G.guildClasses.archer.range)<.35,'접근한 적에게서 물러나 사거리 끝');
      }

    }
    G.enterCave('cave'); const c=G.S.cave, room=c.layout.rooms.find(r=>r.type==='hall');
    const place=(v,at)=>Object.assign(v,{x:at[0],y:at[1],path:null});
    const corridor=c.layout.zones.find(z=>z.type==='corridor').center.map(n=>n+.5);
    place(a,corridor);place(p,corridor);
    check(!F.formationRoom(c,a,p),'복도에서는 발자국');
    place(p,room.center.map(n=>n+.5));
    check(!F.formationRoom(c,a,p) && !F.closeHall(c,room,c.progress.floors[c.floor]),'꼬리가 문 밖이면 대기');
    place(a,[p.x,p.y]);
    check(!F.formationRoom(c,a,p) && F.closeHall(c,room,c.progress.floors[c.floor]) && F.formationRoom(c,a,p),'전원 입장하고 닫힌 뒤 자리');
    const sill=room.threshold[0];place(a,[sill%c.layout.width+.5,Math.floor(sill/c.layout.width)+.5]);
    check(!F.formationRoom(c,a,p),'문턱 제외');
    F.openDungeonFloor(5);check(F.formationRoom(null,a,p),'보스방 자리');
  }
  {
    const {a}=arena('mage','hero');
    const g=G.guildOf(); g.behavior.active='boss';
    G.setPartyBehavior(a,'shooter',55,1,'save'); G.saveGame();
    for (let i=0;i<2;i++) {
      check(G.loadGame(),'저장 읽기'); const m=G.guildOf().roster[0], b=G.partyBehavior(m);
      check(b.position===1 && b.skill==='save' && b.target==='shooter' && m.escortRed===18,'자리·기술·주머니 보존');
      G.saveGame();
    }
    const old=G.readSave(), b=old.guild.behavior.boss[a.id]; delete b.position; delete b.skill;
    localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
    for (let i=0;i<2;i++) {
      G.loadGame();const b=G.partyBehavior(G.guildOf().roster[0]);
      check(b.position===0 && b.skill==='balanced' && b.target==='shooter' && b.potion===55,'v0.89 설정 반복 읽기'); G.saveGame();
    }
  }
  {
    const p=fresh(), members=grades.map((g,i)=>hire(['mage','archer','knight'][i],9,g));
    document.querySelectorAll=()=>[];
    const dialog=document.getElementById('party-behavior'); dialog.showModal=function(){this.open=true;};
    const engine=UI;
    const ui=readFile(root+'/js/ui.js').replace('  return ui;','  ui.click90=behaviorClick; ui.profile90=profilePages; return ui;');
    (0,eval)(ui); UI.openPartyBehavior(0);
    const html=()=>document.getElementById('behavior-content').innerHTML;
    check(!html().includes('준비 중') && html().includes('>—</button>') && !html().includes('skill:'+members[0].id+'"'),'일반 기술 비활성');
    for (const [i,a] of members.entries()) {
      const cells=UI.profile90(a,'skills');
      check((cells.match(/class="available"/g)||[]).length===i+1 && (cells.match(/data-member-slot=/g)||[]).length===5,'길드 다섯 칸 명암 '+a.grade);
    }
    const click=(key,a)=>UI.click90({target:{closest:()=>({dataset:{behavior:key+':'+a.id}})}});
    click('position',members[0]); click('skill',members[1]);
    check(html().includes('멀리서') && html().includes('아끼지 않기'),'설정 화면 실제 순환');
    globalThis.UI=engine;
  }
  for (const [grade,pos] of [['normal','default'],['hero','both']]) {
    const [line]=walk90(grade,'balanced',pos,'shortest','mine','5','1','3','11','knight','--passive');
    const r=JSON.parse(line);
    check(r.clear && r.partySample.doors===2 && r.partySample.maxGap<=8,'미로 완주·두 문·여덟 칸 줄 '+grade);
  }
  const rows=[];
  for (const grade of grades) {
    const team=['knight','archer','thrower'], peak=[0,0,0];
    for (const dense of [false,true]) {
      const solo=measure('knight',0,dense,false,[]);
      for (const flag of [false,true]) {
        const base=flag?measure('knight',0,dense,true,[]):solo;
        for (const n of [1,2,3]) {
          const extra=(measure('knight',n,dense,flag,team,9,grade)-base)/solo;
          check(extra>0 && extra<=D.GUILD.escort.caps[n],grade+' 60초 화력 '+n);
          peak[n-1]=Math.max(peak[n-1],extra*100);
        }
      }
    }
    rows.push(grade+' '+peak.map(v=>v.toFixed(2)).join('/'));
  }
  print('60초 등급별 추가 화력 % '+rows.join(' · '));
  checkScenes90();
  print('v0.90 통과 · 등급별 실전 칸 · 대상·본체 피해 · 자리·기술 · 옛 저장 · UI · 세 장면');
}
function checkScenes90() {
  load(root+'/tools/gfx-engine.js');
  for (const scene of ['partySkills','throwerBomb','mageSpikes']) {
    const env=boot('high',false,false,root,source=>source.replace('  window.GAME = {',
      '  window.sceneEffects=fx; window.GAME = {'));
    env.scene=scene;
    env.eval("window.gfxPreview=true; PIXEL_ENV.whenReady=()=>Promise.resolve(); var done=false; GAME.gfx.demo(scene).then(()=>done=true);");
    drainMicrotasks();
    env.eval(`
      var labels=[],colors=[];
      globalThis.canvasProbe=(ctx,method,args)=>{
        if (method==='fillText') labels.push(args[0]);
        if (method==='fillRect' || method==='stroke') colors.push(ctx.fillStyle,ctx.strokeStyle);
      };
      clock+=15000;GAME.draw();
    `);
    check(env.eval('done'),'미리보기 '+scene);
    if (scene==='partySkills') check(env.eval("['내려찍기','바람 세 줄기','불덩이'].every(n=>labels.includes(n)) && GAME.S.p.attackT>0"),'세 대원 기술과 주인공 평타');
    if (scene==='mageSpikes') check(env.eval(`
      const spike=sceneEffects.find(e=>e.type==='boneSpikes'), target=GAME.S.p.target;
      colors.includes('#e9e6cd') && spike.x===target.x && spike.y===target.y &&
        !sceneEffects.some(e=>e.type==='ring' && e.color==='#7ef0f8')`),'대상 뼈 가시·소환 고리 종료');
    if (scene==='throwerBomb') {
      check(env.eval("GAME.S.p.tech.bombs.some(b=>b.target && b.small) && colors.includes('#ffcb68') && colors.includes('#ff9b48')"),'연쇄 비수·폭발 겹친 프레임');
      check(env.eval("colors=[]; var bomb=GAME.S.p.tech.bombs[0]; GAME.S.t=bomb.armed+bomb.launchDelay+.05; GAME.draw(); colors.includes('#f3b668')"),'표적까지 날아가는 비수');
      check(env.eval("colors=[]; GAME.S.t=bomb.armed+bomb.visualLag+.075; GAME.draw(); colors.includes('#fff2a0')"),'꽂힌 동안 퓨즈 깜빡임');
    }
  }
  const p=fresh(3,'thrower',11); outside(p);
  const m=F.spawnMon('wolf',p.x+2,p.y); m.hp=m.max=9999;p.target=m;F.buildGrid();
  check(G.useSkill2(),'비수 투척');
  const b=p.tech.bombs[0], start=G.S.t;
  check(b.target===m && b.fromX===p.x && close(b.at-start,.5),'비행 출발점·반 초 퓨즈');
  m.x+=.2;G.S.t=start+.49;F.tickKnifeBombs(p);
  check(m.hp===9999 && b.x===m.x,'꽂힌 표적 추적과 지연');
  G.S.t=start+.5;F.tickKnifeBombs(p);
  check(m.hp<9999 && !p.tech.bombs && F.fx.some(e=>e.type==='knifeBlast' && e.x===m.x),'표적 위치에서 한 번 폭발');
}
