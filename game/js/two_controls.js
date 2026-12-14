// UI owns pointer capture; all gameplay changes are serialized actor commands.
window.TwoGesture={
  near(x,y,rect){
    return Math.hypot(x-rect.left-rect.width/2,y-rect.top-rect.height/2)<=rect.width/2+DATA.TWO_BUTTON.deadZone;
  },
  protected(x,y,button,guard){
    return !!guard && x>=guard.left && x<=guard.right && y>=guard.top && y<=guard.bottom || this.near(x,y,button);
  },
  holdReady(start,now){return now-start>=1000*DATA.TWO_BUTTON.hold;},
  swipe(start,current){return start-current>=DATA.TWO_BUTTON.swipe;},
  directions(dx,dy){
    if(Math.hypot(dx,dy)<DATA.TWO_BUTTON.drag)return null;
    const oct=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
    return {d:[7,0,1].includes(oct),s:[1,2,3].includes(oct),a:[3,4,5].includes(oct),w:[5,6,7].includes(oct)};
  }
};
window.TwoControls=(()=>{
  if(window.gfxPreview)return;
  const el=id=>document.getElementById(id),panel=document.createElement('div');
  panel.id='two-controls';panel.hidden=true;
  panel.innerHTML='<span id="two-hint">10번 채우면 ▲</span><button id="two-auto" type="button">자동</button><button id="two-combo-quick" type="button" hidden>콤보 끔</button><button id="two-potion" type="button" hidden aria-label="빨간 물약"><canvas aria-hidden="true"></canvas><b>0</b></button>';
  const colors=['red','blue'],T=DATA.TWO_BUTTON;
  function send(type,fields){return GAME.dispatch({type,actorId:GAME.S?.localId,...fields});}
  function refreshNow(){const w=GAME.S?.world;if(w)refresh(w.localActor,w,!el('select').getBoundingClientRect().width);}
  panel.style.setProperty('--orb-size',T.orbSize+'px');panel.style.setProperty('--orb-padding',T.orbPadding+'px');
  const buttons={},releases=[];
  for(const color of colors){
    const name=color==='red'?'빨간':'파란',b=document.createElement('button');
    b.type='button';b.id='two-'+color;b.className='two-bottle';b.setAttribute('aria-label',name+' 물약');
    b.innerHTML='<em aria-hidden="true"></em><i aria-hidden="true"></i><canvas aria-hidden="true"></canvas><b></b><small>길게</small><span class="two-role" hidden aria-hidden="true">'+(color==='red'?'⚔\n기본':'💥\n특수')+'</span>';
    const icon=b.querySelector('canvas'),sprite=ART.SPRITES.potions[color];
    icon.width=sprite.width;icon.height=sprite.height;icon.getContext('2d').drawImage(sprite,0,0);
    panel.appendChild(b);buttons[color]=b;
    const guard=document.createElement('div'),orb=document.createElement('button');
    guard.className='two-guard '+color;guard.hidden=true;orb.className='two-orb';orb.type='button';
    guard.appendChild(orb);panel.appendChild(guard);
    orb.onclick=()=>{send('twoPress',{phase:'orb',color});refreshNow();};
    let pointer=null,timer,startY,started,swiped;
    function held(){if(pointer!==null && !swiped){send('twoPress',{phase:'held',color});refreshNow();}}
    b.addEventListener('pointermove',ev=>{
      if(ev.pointerId!==pointer)return;
      if(TwoGesture.swipe(startY,ev.clientY)){
        if(!swiped)send('twoPress',{phase:'swipe',color});
        swiped=true;clearTimeout(timer);refreshNow();return;
      }
      const r=b.getBoundingClientRect();
      if(Math.hypot(ev.clientX-r.left-r.width/2,ev.clientY-r.top-r.height/2)>r.width*T.holdRadius/2){
        clearTimeout(timer);pointer=null;b.classList.remove('pressed');send('twoPress',{phase:'cancel',color});
      }
    });
    b.addEventListener('pointerdown',ev=>{
      ev.preventDefault();
      // 눌린 채로 손뗌 신호를 못 받은 경우(장면 전환으로 단추가 잠깐 숨겨짐, 다른 손가락, 브라우저 제스처) 단추가 영영 잠기지 않게 옛 누름을 정리한다.
      if(pointer!==null)release('cancel');
      pointer=ev.pointerId;try{b.setPointerCapture(pointer);}catch{}
      GAME.SFX.unlock();b.classList.add('pressed');started=performance.now();startY=ev.clientY;swiped=false;
      send('twoPress',{phase:'down',color});timer=setTimeout(held,T.hold*1000);b.dataset.started=started;
    });
    function release(event){
      if(pointer===null)return;
      if(event==='pointerup' && !swiped && TwoGesture.holdReady(started,performance.now()))held();
      clearTimeout(timer);pointer=null;b.classList.remove('pressed');
      send('twoPress',{phase:event==='pointerup'?'up':'cancel',color});refreshNow();
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,ev=>{
      if(pointer===ev.pointerId)release(event);
    });
    // 단추 밖에서 끝난 손뗌도 놓치지 않는다(단추가 숨겨지면 단추에는 신호가 오지 않는다).
    for(const event of ['pointerup','pointercancel'])window.addEventListener(event,ev=>{
      if(pointer===ev.pointerId)release(event==='pointerup' && ev.target===b?'pointerup':'pointercancel');
    },true);
    addEventListener('blur',()=>release('pointercancel'));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)release('pointercancel');});
    releases.push(()=>{if(b.hidden || panel.hidden)release('pointercancel');});
  }
  document.body.appendChild(panel);
  panel.addEventListener('contextmenu',e=>e.preventDefault());
  // 길게 누를 때 글자 선택(돋보기·선택 표시)이 뜨면 다음 누름이 먹지 않는다. 선택 자체를 막고, 생긴 선택은 지운다.
  panel.addEventListener('selectstart',e=>e.preventDefault());
  panel.addEventListener('pointerdown',()=>{try{const sel=getSelection();if(sel && sel.rangeCount)sel.removeAllRanges();}catch{}},true);
  panel.addEventListener('dblclick',e=>e.preventDefault());
  for(const key of ['enabled','fixed','auto','combo'])el('two-'+key).onclick=()=>{
    send('twoOption',{key});dispatchEvent(new Event('resize'));
  };
  {
    // 콤보 방식의 빨간 물약 단추: 누르면 한 병, 누르고 있으면 이어 마신다.
    const pot=el('two-potion'),icon=pot.querySelector('canvas'),sprite=ART.SPRITES.potions.red;let timer=0;
    icon.width=sprite.width;icon.height=sprite.height;icon.getContext('2d').drawImage(sprite,0,0);
    const sip=()=>{send('twoPress',{phase:'potion',color:'red'});refreshNow();};
    const stop=()=>{clearInterval(timer);timer=0;pot.classList.remove('pressed');};
    pot.addEventListener('pointerdown',ev=>{ev.preventDefault();GAME.SFX.unlock();stop();pot.classList.add('pressed');try{pot.setPointerCapture(ev.pointerId);}catch{}sip();timer=setInterval(sip,T.combo.potionGap*1000+20);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])pot.addEventListener(event,stop);
    releases.push(()=>{if(pot.hidden || panel.hidden)stop();});
  }
  el('two-combo-quick').onclick=()=>{send('twoOption',{key:'combo'});dispatchEvent(new Event('resize'));};
  const view=el('view');let drag=null;
  function playing(){const w=GAME.S?.world;return w && HordeTrial.twoActive(w.localActor,w);}
  // 성안·고향처럼 두 단추가 쉬는 안전지대(two-home)에서도 옛 패드는 숨겨져 있으므로 화면 끌기로 걸을 수 있어야 한다.
  // (v2.03b 첫 게시본은 여기서 끌기가 막혀 성안에 들어서면 움직일 수 없었다 — 2026-12-09 형 제보)
  function walking(){
    const w=GAME.S?.world,p=w?.localActor;
    return playing() || !!(p && !p.dead && HordeTrial.twoEnabled(p) && p.wideStart && (w.region==='home:spring_hollow' || GAME.twoSafeWeapon(p,w) && !GAME.viewerHorde(w)));
  }
  function nearButton(x,y){
    return colors.some(color=>{
      const guard=panel.querySelector('.two-guard.'+color),r=guard.getBoundingClientRect();
      return !buttons[color].hidden && TwoGesture.protected(x,y,buttons[color].getBoundingClientRect(),guard.hidden?null:r);
    });
  }
  view.addEventListener('pointerdown',e=>{
    if(!walking() || nearButton(e.clientX,e.clientY))return;
    // 손뗌 신호를 놓친 옛 끌기가 남아 있으면 새 터치가 이어받는다(연타 중 이동 찍기가 먹통이 되지 않게).
    if(drag){if(drag.moved)send('move',{directions:{w:false,a:false,s:false,d:false}});try{view.releasePointerCapture(drag.id);}catch{}drag=null;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    try{view.setPointerCapture(e.pointerId);}catch{}
  });
  view.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId || !walking())return;
    const directions=TwoGesture.directions(e.clientX-drag.x,e.clientY-drag.y);
    if(!directions){
      if(drag.moved)send('move',{directions:{w:false,s:false,a:false,d:false}});
      return;
    }
    drag.moved=true;
    send('move',{directions});
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.moved)send('move',{directions:{w:false,a:false,s:false,d:false}});
    else if(event==='pointerup' && playing())send('twoPoint',GAME.twoScreenPoint(e));
    drag=null;
  });
  function refresh(p,w,inGame){
    const active=!!(inGame && p && HordeTrial.twoActive(p,w));
    document.body.classList.toggle('two-active',active);if(!active)document.body.classList.remove('two-combo');
    document.body.classList.toggle('two-fixed',active && !!p.twoOptions.fixed);
    panel.classList.toggle('wizard-main',active && p.cls==='wizard' && !HordeTrial.comboOn(p));
    panel.hidden=!active;
    const esc=GAME.viewerHorde(w)?.escape;
    buttons.red.hidden=!!(esc?.two && !esc.supply);
    buttons.blue.hidden=!!(esc?.two && !esc.blueSupply);
    for(const fn of releases)fn();
    el('two-auto').hidden=!!(esc?.two && esc.scene<6);
    el('two-hint').hidden=buttons.red.hidden;
    const quick=el('two-combo-quick'),comboOn=!!p?.twoOptions?.combo,quickText='콤보 '+(comboOn?'켬':'끔');
    quick.hidden=el('two-auto').hidden || !DATA.TWO_BUTTON.combo?.[p?.cls] || comboOn && !!T.combo.defaultOn; // 기본이 콤보면, 꺼 둔 사람에게만 되돌리는 단추를 보인다
    if(quick.textContent!==quickText)quick.textContent=quickText;
    quick.setAttribute('aria-pressed',String(comboOn));
    const pot=el('two-potion'),potOn=active && HordeTrial.comboOn(p) && !buttons.red.hidden,stock=String(p?.inv?.red||0);
    pot.hidden=!potOn;
    if(potOn){
      const count=pot.querySelector('b');if(count.textContent!==stock)count.textContent=stock;
      pot.classList.toggle('empty',!(p.inv.red>0));pot.classList.toggle('want',p.hp<=p.maxhp*T.combo.autoPotion && p.inv.red>0);
    }
    document.body.classList.toggle('two-tutorial',!!(inGame && esc?.two));
    document.body.classList.toggle('two-home',!!(inGame && p?.wideStart && (w.region==='home:spring_hollow' || GAME.twoSafeWeapon(p,w) && !GAME.viewerHorde(w))));
    for(const [key,label] of [['enabled','두 단추 모드'],['fixed','고정 패드 쓰기'],['auto','자동'],['combo','콤보 방식']]){
      const node=el('two-'+key),on=!!p?.twoOptions?.[key],caption=label+' '+(on?'켬':'끔');
      if(node.textContent!==caption)node.textContent=caption;
      node.setAttribute('aria-pressed',String(on));
    }
    if(active){
      const s=p.twoFight,hint=el('two-hint');
      const CB=T.combo,combo=HordeTrial.comboOn(p),n=combo?Math.min(CB.max,s?.comboN||0):0;
      hint.textContent=s?.flash>w.t?s.notice:s?.fever>w.t?'피버 · 물약 소모 없음':combo?'⚔ '+n+'번 → 💥 '+CB[p.cls].finishers[n<CB.minFinish?0:n].name:'10번 채우면 ▲';
      // 콤보 수는 기본 공격 단추 위쪽에 마름모 4개로 보인다(가운데 자동 단추·안내 글과 겹치지 않게).
      const pips=buttons.red.querySelector('.two-role'),text=combo?'⚔\n기본':'';
      if(pips.textContent!==text)pips.textContent=text;
      pips.classList.toggle('full',combo && n===CB.max);panel.dataset.combo=combo?n:'';
      panel.classList.toggle('combo',combo);document.body.classList.toggle('two-combo',combo);
      for(const color of colors){
        buttons[color].querySelector('.two-role').hidden=!combo;
        buttons[color].setAttribute('aria-label',combo?(color==='red'?'기본 공격':'특수 공격'):(color==='red'?'빨간':'파란')+' 물약');
      }
      hint.classList.toggle('fever',s?.fever>w.t);
    }
    const s=p?.twoFight;
    const hpBar=el('hp');
    hpBar.classList.toggle('two-buffed',active && s?.buffUntil>w.t);
    if(active && s?.buffUntil>w.t){
      hpBar.style.setProperty('--buff-color',T.colors[s.buffLevel-1]);
      hpBar.style.setProperty('--buff-left',(s.buffUntil-w.t)/T.duration[s.buffLevel-1]);
    }
    panel.dataset.title=active && s?.titleUntil>w.t?s.title:'';
    panel.classList.toggle('edge',active && s?.edgeUntil>w.t);
    if(active)for(const color of colors){
      const b=buttons[color],n=p.twoFight?.[color]||0;
      b.classList.toggle('new-control',!!(esc?.two && GAME.viewerHorde(w).flash>w.t && esc.scene===(color==='red'?2:3)));
      const per=HordeTrial.comboOn(p) && color==='blue'?T.combo.bluePer:T.perLevel;
      b.querySelector('b').textContent=p.inv[color]||0;b.querySelector('small').hidden=n<per;
      const level=Math.floor(n/per),layer=Math.max(0,Math.ceil(n/per)-1);
      const guard=panel.querySelector('.two-guard.'+color),label=guard.firstChild;guard.hidden=b.hidden || !level;
      label.textContent=level?'▲ '+HordeTrial.twoSkill(p,color,level).name:'';
      label.style.color=T.colors[level-1]||'';
      b.style.setProperty('--front',T.colors[layer]);
      b.style.setProperty('--back',T.colors[layer-1]||'#515761');
      b.style.setProperty('--fill',(n-layer*per)/per*360+'deg');
      const hold=p.twoFight?.holds[color];
      b.style.setProperty('--held',Math.min(1,hold?((performance.now()-Number(b.dataset.started))/1000)/T.hold:0)*360+'deg');
      b.style.setProperty('--hold',T.hold+'s');
      b.style.setProperty('--pulse',T.visual.pulse+'s');
      b.style.setProperty('--heat',Math.max(0,((s?.[color+'HeatUntil']||0)-w.t)/T.afterglow)*360+'deg');
      b.classList.toggle('full',n===per*T.duration.length);
      b.classList.toggle('lap-flash',p.twoFight?.[color+'Flash']>w.t);b.dataset.cells=n;
    }
    return active;
  }
  return {refresh,nearButton};
})();
