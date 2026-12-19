window.HordeControls=(()=>{
  const el=id=>document.getElementById(id),panel=el('horde-controls'),feel=panel.querySelector('.horde-feel');
  const buttons=new Map(Array.from(panel.querySelectorAll('[data-key]'),b=>[b.dataset.key,b]));
  const C=DATA.HORDE,pref='redpotion.horde174',frames=[];
  let lastText=0;
  function enter() {
    let settings;try{settings=JSON.parse(localStorage.getItem(pref));}catch{}
    settings={party:1,...settings}; // 기본 파티: 궁수 + 원소법사
    if(!GAME.dispatch({type:'hordeEnter',settings})) return;
    GAME.SFX.unlock();document.body.classList.add('horde-trial');panel.hidden=false;feel.hidden=true;
    frames.length=0;lastText=-Infinity;
    refresh(performance.now(),GAME.S.world,true);
  }
  const rest=el('cave-rest'),hud=el('cave-hud');
  el('cave-return').onclick=()=>GAME.dispatch({type:'caveReturn'});
  el('cave-siege').onclick=()=>{const c=GAME.S.world.horde?.cave;GAME.siegeAction?.(c?.inner && c.phase==='clear'?'throne':c?.inner || c?.throne?'militia':'ram');};   // v2.47f 내성을 깬 뒤엔 왕좌로   // v2.47c 왕좌도 의용대   // v2.46d 내성은 의용대   // v2.42c 외성 공성추 진격·긴급 수리
  el('cave-next').onclick=()=>GAME.dispatch({type:'caveNext'});
  let caveRefreshAt=-Infinity,lastCavePhase;
  function refreshMana(p){
    const powder=HordeTrial.bowActor(p),max=powder?(p.powderMax ?? DATA.TWO_BUTTON.jobs.crossbow.powderMax):p.maxmp;
    const amount=powder?p.twoFight?.powder??max:p.mp;
    el('mp').querySelector('i').style.width=100*amount/max+'%';
    el('mp').querySelector('b').textContent=(powder?'화약 기력 ':'')+Math.ceil(amount)+'/'+max;
  }
  function refreshCave(now,w,force){
    const h=GAME.viewerHorde(w),c=h.cave,p=w.localActor,s=HordeCave.section(c);
    if(!force && !hud.hidden && c.phase===lastCavePhase && now<caveRefreshAt) return;
    lastCavePhase=c.phase;caveRefreshAt=now+80;
    if(hud.hidden){
      UI.closeRoomPanels?.();el('kit-panel')?.classList.add('hidden');
      for(const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
      document.body.classList.remove('horde-trial');panel.hidden=true;
      document.body.classList.add('horde-cave');
    }
    hud.hidden=false;rest.hidden=c.phase!=='rest';
    const room=c.phase==='clear' && s.kind==='boss'?3:s.room;
    el('cave-floor').textContent=HordeCave.maxDepth(c)!==3?HordeCave.depthOf(c)+'/'+HordeCave.maxDepth(c)+'층':c.floor+'층';   // v2.26d 심층은 깊이/전체
    el('cave-beads').textContent=Array.from({length:4},(_,i)=>i<room?'●':i===room?'◎':'○').join(' ');
    el('cave-goal').textContent=c.phase==='rest'?(c.shares[p.id]?.cart?'쉼터 · 수레 보급':'쉼터 · 가방 물약 그대로'):c.phase==='clear'?(s.kind==='boss'?'출구로':'열린 문으로'):
      c.phase==='entry'?'방 안으로':s.kind==='boss'?'고블린 왕을 쓰러뜨려라':s.kind==='passage'?'보초 무리를 돌파하라':c.lit?'남은 무리 '+h.active:'중앙 화로를 공격하라';
    { const b=el('cave-siege'),r=c.outer?.ram,on=!!(c.outer && !c.outer.gateDown && c.phase==='fight');   // v2.42c
      const I=c.inner,mil=!!(I && I.stage<3 && c.phase==='fight'),TH=c.throne,thm=!!(TH && TH.stage<2 && c.phase==='fight');   // v2.46d 내성 의용대 단추 · v2.47c 왕좌
      if(c.keep && w.horde?.legion?.length && c.phase==='fight'){b.hidden=false;b.textContent=c.keep.order==='rally'?'⚔ 마왕군 돌격':'🛡 마왕군 모여';}   // v2.51e
      else if(I && c.phase==='clear'){b.hidden=false;b.textContent='👑 왕좌의 방으로';}   // v2.47f 35부 1-3
      else if(mil){b.hidden=false;b.textContent=I.militia?'🛡 의용대 '+Math.ceil(I.militia.until-w.t)+'초':'🛡 의용대 · '+InnerSanctum.MILITIA.gold+'G';}
      else if(thm){b.hidden=false;b.textContent=TH.militia?'🛡 의용대 '+Math.ceil(TH.militia.until-w.t)+'초':'🛡 의용대 · '+DemonThrone.MILITIA.gold+'G';}
      else{b.hidden=!on; if(on) b.textContent=r.down?'🪵 긴급 수리 '+Math.ceil(r.repairAt-w.t)+'초':r.moveAt>w.t?'🪵 공성추 진격':'🪵 공성추 '+Math.round(100*r.hp/r.max)+'%';} }
    if(c.plan){
      const beads=el('cave-beads');
      beads.replaceChildren(...c.map.sections.map((slot,i)=>{
        const bead=document.createElement('span'),side=c.choices[c.floor-1];
        bead.textContent=slot.kind==='fork'?(side==null?'⑂':side?'↱':'↰'):CaveRooms.traps[slot.id]?'◆':slot.id==='R06'?'✦':slot.id==='R13'?'♛':slot.id==='R12'?'⌂':'●';
        bead.className=i===c.section?'now':i<c.section?'past':CaveRooms.traps[slot.id]?'trap':'';
        return bead;
      }));
      const mark=document.createElement('span');mark.textContent=c.choices.slice(0,c.floor-1).map(side=>side?'↱':'↰').join('')+(c.riskDoorCount>=2?'♛':'◇')+c.riskDoorCount;
      mark.className=c.riskDoorCount>=2?'raised':'';beads.append(mark);
      el('cave-goal').textContent=c.phase==='choose'?'문 선택':c.phase==='clear'?'열린 문':c.phase==='rest'?'쉼터':CaveRooms.traps[s.id]?'기물 파쇄':s.id==='R07'?'상자 타격':s.id==='R05'&&!c.lit?'화로 타격':'남은 무리 '+h.active;
    }
    if(c.map.freeRoam && c.phase!=='rest'){
      el('cave-goal').textContent=c.keep?HumanKeep.status(c):c.throne?DemonThrone.status(c):c.inner?InnerSanctum.status(c):c.wing?DemonWings.status(c):c.outer && c.phase==='clear'?OuterSiege.status(c):c.phase==='clear'?(s.kind==='boss'?(HordeCave.depthOf(c)<HordeCave.maxDepth(c)?'쉼터로(아래층)':'출구로'):c.map.bossGate?'열린 보스문으로':'계단으로'):
        c.outer?OuterSiege.status(c):   // v2.42b 외성 4단계
        s.kind==='boss'?(CaveRooms.config[c.dungeon].bossName||CaveRooms.bossOf(c).name):
        CaveGround.isWide(c.map.shape)?'토벌 '+Math.floor(100*(c.killGauge||0)/(c.killGoal||1))+'% · '+((n=>n?'기물 '+n+' · ':'')(c.objects.filter(o=>o.kind==='wideNode' && o.hp>0).length))+'적 '+h.active:
        c.map.shape==='maze'?'홀 정리 '+c.hallsDone+'/2 · 남은 적 '+h.active:
        c.map.shape==='plaza'?'밀려오는 무리 남은 '+(h.active+c.reserve+(c.phase==='entry'?36:0))+'기':
        '남은 둥지 '+c.objects.filter(o=>o.kind==='broodNest' && o.hp).length+'개 · 적 '+h.active;
    }
    if(c.map.freeRoam && CaveGround.isWide(c.map.shape) && s.kind!=='boss'){
      // v2.27b 광역: 방 구슬 대신 10칸 토벌 게이지 + 보물방 표식
      const pct=Math.floor(100*(c.killGauge||0)/(c.killGoal||1)),full=Math.floor(pct/10),beads=el('cave-beads');
      beads.replaceChildren();beads.textContent='■'.repeat(full)+'□'.repeat(10-full)+' '+pct+'% '+(c.riskDoorCount>=2?'♛':'◇')+(c.riskDoorCount||0);
      beads.style.color=pct>=100?'#ffd166':'#73edce';
      if(c.phase==='clear')el('cave-goal').textContent=c.map.bossGate?'토벌 완료! · 북쪽 보스문으로':'토벌 완료! · 아래층 계단으로';
    }else el('cave-beads').style.color='';
    if(c.abyss && (c.abyss.tier>=2 || p.demonSiege?.throne?.firstEver)){   // v2.49d 37부 7-2: 심연 단수 · 변주 약칭
      const W=DATA.DEMON_WEEKLY_MODS,sh=[...c.abyss.mods.bless.map(k=>W.blessings.find(b=>b.key===k)?.short),...c.abyss.mods.curses.map(k=>W.curses.find(x=>x.key===k)?.short)].filter(Boolean).join(' ').slice(0,16);
      el('cave-floor').textContent='심연 '+c.abyss.tier+'단 · '+el('cave-floor').textContent;
      if(sh)el('cave-goal').textContent+=' · '+sh;
    }
    if(!rest.hidden){
      const b=c.shares[p.id];
      el('cave-return').textContent='지금 귀환: 주문서 '+((b?.weapon||0)+(b?.armor||0))+'장 확정';
      el('cave-next').textContent='다음 층 진입: 남은 물약 '+(p.inv.red+p.inv.orange)+'병';
    }
    if(HordeTrial.twoActive(p,w))refreshMana(p);
    el('hp').querySelector('i').style.width=100*p.hp/p.maxhp+'%';
    el('hp').querySelector('b').textContent=Math.ceil(p.hp)+'/'+p.maxhp;
  }
  function leaveCave(){
    if(hud.hidden) return;
    document.body.classList.remove('horde-cave');hud.hidden=rest.hidden=true;
  }
  let escaping=false;
  function leaveEscape() {
    if(!GAME.viewerHorde()?.cave) leaveCave();
    if(!escaping) return;
    escaping=false;
    const tutorial=document.body.classList.contains('two-tutorial');
    document.body.classList.remove('prison-escape','blue-open','two-tutorial');
    el('escape-skip').hidden=el('escape-dev').hidden=el('homeland-pill').hidden=true;
    el('homeland-pill').classList.remove('new-control');
    if(tutorial && !GAME.viewerHorde()?.escape)dispatchEvent(new Event('resize'));

  }
  el('escape-skip').onclick=()=>GAME.dispatch({type:'escapeSkip'});
  el('escape-dev').onclick=()=>GAME.dispatch({type:'escapeDev'});
  function refresh(now,w,force=false) {
    if(GAME.viewerHorde(w).cave){leaveEscape();refreshCave(now,w,force);return;}
    leaveCave();
    if(GAME.viewerHorde(w).escape) {
      if(escaping && !force && now-lastText<80) return;
      escaping=true;lastText=now;document.body.classList.add('prison-escape');
      const h=GAME.viewerHorde(w),p=w.localActor,e=h.escape,obj=GAME.escapeObject(h);
      const dev=el('escape-dev'),goal=el('escape-goal'),use=el('homeland-pill');
      if(e.two)window.TwoControls?.refresh(p,w,true);
      el('escape-skip').hidden=!e.two;
      document.body.classList.toggle('blue-open',!!(e.two && e.blueSupply));
      if(e.two && e.blueSupply)refreshMana(p);
      dev.hidden=!(/[?&]dev=1(?:&|$)/.test(location.search) || document.querySelector('meta[name="rp-dev"]'));
      dev.textContent='프롤로그 장면 · '+e.scene+' '+h.scene[0];
      goal.textContent=GAME.escapeGoal(h);
      document.body.classList.toggle('rack-lesson',p.cls!=='archer' && e.scene===4 && e.rack && !(e.swaps>=2));
      use.hidden=!obj || Math.hypot(obj.x-p.x,obj.y-p.y)>2;
      use.classList.toggle('new-control',!use.hidden && h.buildFlash>w.t);
      if(!use.hidden) use.textContent=obj.label;
      else if(e.two && e.scene===4 && e.rack && p.cls!=='archer'){
        use.hidden=false;use.textContent='무기 바꾸기 · '+KnightGear.name(p.gear.weapon)+' ↻';
      }
      el('hp').querySelector('i').style.width=100*p.hp/p.maxhp+'%';
      el('hp').querySelector('b').textContent=Math.ceil(p.hp)+'/'+p.maxhp;
      return;
    }
    if(!force) frames.push(now);
    while(frames.length>1 && frames[1]<=now-1000) frames.shift();
    if(!force && now-lastText<150) return;
    lastText=now;
    const p=w.localActor,h=GAME.viewerHorde(w),s=h.settings;
    const fps=frames.length<2?0:Math.round((frames.length-1)*1000/(now-frames[0] || 1));
    const pressure=h.damage.reduce((n,e)=>n+e[1],0);
    el('horde-stats').textContent='생존 '+h.active+' · '+fps+' FPS · 5초 처치 '+h.kills.length+' · 피해 '+pressure.toFixed(1)+'/초 · 10초 음용 '+h.pots.length+'병 · 체력 '+Math.ceil(p.hp)+'/'+p.maxhp;
    let stunned=0,taunted=0;
    for(const m of w.monsters) if(!m.dead) {if(m.stunUntil>w.t) stunned++;if(m.tauntUntil>w.t) taunted++;}
    el('horde-stats').textContent+=' · 10초 기술 처치 '+h.skillKills.length+' · 도발 '+taunted+' · 기절 '+stunned;
    el('horde-count').textContent=C.counts[s.count]+'마리';
    const on=v=>v?'켬':'끔',levels=['약','중','강'];
    const knight=p.cls==='knight',bow=HordeTrial.bowActor(p),wizard=HordeTrial.spellActor(p);
    const weapon=h.escape?HordeTrial.weaponOf(p,w):s.weapon;
    const labels={weapon:'무기 · '+(C.weapons[weapon] || (weapon===-3?'한손검':'맨손')),autoSkills:'자동 기술 '+on(h.autoSkills),fill:'계속 채우기 '+on(h.fill),wave:'물결 '+on(h.wave),kind:'종류 · '+DATA.MONSTERS[C.kinds[s.kind]].name,
      mode:p.cls==='archer'?'여러 명 조준 · 갈라 쏘기':C.classes[p.cls]?'평타 · '+C.modes[s.mode]:'평타 · '+p.c.name,
      push:'밀림 '+levels[s.push],stop:'멈춤 '+levels[s.stop],shake:'흔들림 '+['끔','약','중'][s.shake],
      front:'동시 공격 '+C.front[s.front],aoe:'범위 세기 '+Math.round(C.aoe[s.aoe ?? 0]*100)+'%',party:'파티 '+C.partySizes[s.party]+'명',auto:'자동 평타 '+on(p.autoSwing),autoPot:'자동 물약 '+on(p.autoPot),potion:'빨간 물약 '+p.inv.red};
    if(wizard){labels.weapon=DATA.WIZARD.weapons[p.gear.weapon?.kind]?.name || '맨손';labels.mode='마력 과충전 '+Math.floor(p.charge||0);labels.potion='빨강 '+p.inv.red+' / 파랑 '+p.inv.blue;}
    if(bow){labels.weapon=HordeTrial.bowWeapon(p).name+' ∞';labels.mode='연사열 '+Math.floor(p.heat||0);}
    for(const [key,label] of Object.entries(labels)) if(buttons.get(key).textContent!==label) buttons.get(key).textContent=label;
    for(let i=0;i<3;i++) {
      const b=buttons.get('skill'+i),left=Math.max(0,Math.ceil(h.skillReady[i]-w.t));
      b.textContent=knight && weapon>=0?C.skillNames[weapon][i]+' '+left+'초':'준비 중';
      if(bow && i<2) b.textContent=[DATA.CROSSBOW.net.name,DATA.CROSSBOW.barrel.name][i]+' '+left+'초';
      if(wizard && i<2) b.textContent=[DATA.WIZARD.frost.name,DATA.WIZARD.storm.name][i]+' '+left+'초';
      b.hidden=(bow || wizard) && i===2;b.disabled=(!knight && !bow && !wizard) || weapon<0 || left>0;
    }
    for(const key of ['weapon','autoSkills']) buttons.get(key).disabled=!knight && !bow && !wizard;
    buttons.get('mode').disabled=bow || wizard || !C.classes[p.cls];
    buttons.get('feel').setAttribute('aria-expanded',String(!feel.hidden));
    for(const [key,v] of Object.entries({autoSkills:h.autoSkills,wave:h.wave,fill:h.fill,auto:p.autoSwing,autoPot:p.autoPot})) buttons.get(key).setAttribute('aria-pressed',String(v));
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b) return;
    const key=b.dataset.key;if(!key) return;
    if(key==='exit') {
      GAME.dispatch({type:'hordeExit'});panel.hidden=true;document.body.classList.remove('horde-trial');return;
    }
    if(key==='feel') feel.hidden=!feel.hidden;
    else GAME.dispatch({type:'horde',key,step:Number(b.dataset.step)||1});
    const w=GAME.S.world;
    if(!GAME.viewerHorde(w)?.escape && Object.hasOwn(HordeTrial.defaults,key)) try{localStorage.setItem(pref,JSON.stringify(GAME.viewerHorde(w).settings));}catch{}
    refresh(performance.now(),w,true);
  });
  panel.querySelector('.horde-field').addEventListener('pointerdown',e=>{
    const r=el('view').getBoundingClientRect(),point=GAME.hordePoint(e.clientX-r.left,e.clientY-r.top);
    GAME.dispatch({type:'horde',key:'point',...point});
  });
  // Keep field shortcuts from opening hidden campaign panels during a trial.
  for(const type of ['keydown','keyup']) window.addEventListener(type,e=>{
    if(!GAME.viewerHorde()?.on) return;
    e.stopImmediatePropagation();
    if(GAME.viewerHorde().escape?.two){
      const down=type==='keydown',key=e.key.toLowerCase();
      const dir=({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'})[key] || key;
      if(['w','a','s','d'].includes(dir))GAME.dispatch({type:'move',directions:{[dir]:down}});
      else if(['1','j',' ','2','3','k'].includes(key)){
        if(!e.repeat)GAME.dispatch({type:'twoPress',color:['1','j',' '].includes(key)?'red':'blue',phase:down?'down':'up'});
      } else if(key==='e' && down && !e.repeat)GAME.dispatch({type:'interact'});
      else return;
      e.preventDefault();return;
    }
    if(type==='keydown' && !e.repeat && e.code==='Space' && e.target.tagName!=='BUTTON') {
      e.preventDefault();GAME.dispatch({type:'horde',key:'attack'});
    }
  },true);
  el('horde-start').onclick=el('horde-menu').onclick=enter;
  return {enter,refresh,leaveEscape};
})();
