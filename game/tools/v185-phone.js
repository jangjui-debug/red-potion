// game/에서 osascript -l JavaScript tools/v185-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run() {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  if (!$.NSFileManager.defaultManager.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(
    root + '/검사화면', true, $({}), null)) throw Error('검사화면 폴더 준비 실패');
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  // 본부를 거치지 않고 캐릭터를 직접 시작하므로 본부 자동 실행만 제외한다.
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js
    .replace('<script src="js/guild_hq.js"></script>', '');
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'fieldhorde');
  view.preferences.privateBrowsingEnabled = true;
  const setup = function () {
    window.qaErrors=[];
    const error=console.error.bind(console);
    console.error=(...args)=>{qaErrors.push(args.map(String).join(' ')); error(...args);};
    window.addEventListener('unhandledrejection', e=>qaErrors.push(String(e.reason)));
    window.addEventListener('error', e=>qaErrors.push(e.message+' '+e.lineno));
    window.requestAnimationFrame=()=>0;
    const bag = new Map();
    Object.defineProperty(window,'localStorage',{value:{getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,String(v)),removeItem:k=>bag.delete(k)}});
  };
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>', '<head><meta name="rp-dev"><script>('+setup+')()</script>'), url);
  function evaluate(code) {
    const result=view.stringByEvaluatingJavaScriptFromString('JSON.stringify((()=>{try{return {value:(()=>{'+code+'})()}}catch(e){return {error:String(e)+" "+e.stack}}})())').js;
    const parsed=JSON.parse(result);
    if (parsed.error) throw Error(parsed.error);
    return parsed.value;
  }
  for (let i=0;i<100 && !evaluate('return !!window.qaErrors && document.readyState==="complete"');i++) spin(.1);
  function page(fn, ...args) {
    return evaluate('return ('+fn+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  }
  page(function(){
    GAME.newGame('knight','male',{prologue:true});GAME.resize();
    document.getElementById('select').classList.add('hidden');UI.update();
  });
  page(function(){
    window.checkPrisonPixels=()=>{
      const cv=document.getElementById('view'),g=cv.getContext('2d'),w=cv.width,h=cv.height;
      const pixels=[[0,0],[w-1,0],[0,h-1],[w-1,h-1],[w>>1,h-1]].map(([x,y])=>[...g.getImageData(x,y,1,1).data]);
      if(pixels.some(v=>v[3]!==255 || ['33,30,39','53,77,50','0,0,0'].includes(v.slice(0,3).join())))
        throw Error('빈 바탕 '+JSON.stringify(pixels));
      return pixels;
    };
  });
  page(function(){
    for(let i=1;i<7;i++) GAME.dispatch({type:'escapeDev'});
  });
  for(let scene=7;scene<=8;scene++) {
    page(function(scene){
      if(scene>7) document.getElementById('escape-dev').click();
      const w=GAME.S.world,h=w.horde,p=w.localActor;
      if(h.escape.scene!==scene) throw Error('장면 '+scene);
      GAME.draw();checkPrisonPixels();
      // Walk up the corridor and use the visible interaction before capturing combat.

      for(let i=0;i<1600 && !h.active;i++) {
        const target=GAME.escapeTarget(p,w),dx=target.x-p.x,dy=target.y-p.y;
        const v=dx+dy,u=dx-dy;
        GAME.dispatch({type:'move',directions:{w:v<-.1 && -v>Math.abs(u)*.42,s:v>.1 && v>Math.abs(u)*.42,
          a:u<-.1 && -u>Math.abs(v)*.42,d:u>.1 && u>Math.abs(v)*.42}});
        GAME.update(.05);HordeControls.refresh(i,w,true);
        const b=document.getElementById('homeland-pill');
        if(!b.hidden) {
          const r=b.getBoundingClientRect();
          if(r.width<44 || r.height<44 || !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) throw Error('조사 터치 '+b.textContent);
          b.click();
        }
      }
      GAME.dispatch({type:'move',directions:{w:false}});
      if(!h.active) throw Error('교전 도달 실패 '+scene);
      for(let i=0;i<15;i++) GAME.update(.05);
      if(scene===8) {
        let found=false;
        for(let i=0;i<4500 && !found;i++) {
          GAME.dispatch({type:'attack'});
          for(let slot=0;slot<3;slot++) GAME.dispatch({type:'fieldSkill',slot});
          if(p.hp<p.maxhp*.8) GAME.dispatch({type:'drink',kind:'red'});
          GAME.update(.05);
          found=w.monsters.some(m=>m.boss && m.tell && !m.dead);
        }
        if(!found) throw Error('성문 우두머리 예고');
      }
      GAME.draw();HordeControls.refresh(performance.now(),w,true);
      dispatchEvent(new Event('resize'));
    },scene);
    spin(.3);
    const result=page(function(){
      GAME.draw();
      const pixels=checkPrisonPixels();
      const controls=[...document.querySelectorAll('#vpad,#v-atk,#v-red,#field-skills button,#homeland-pill,#escape-dev')].filter(b=>b.getBoundingClientRect().width);
      for(const b of controls) {
        const r=b.getBoundingClientRect();
        if(r.width<44 || r.height<44 || !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) throw Error('터치 '+b.id+' '+b.textContent);
        for(const other of controls) {
          const o=other.getBoundingClientRect();
          if(other!==b && r.left<o.right && r.right>o.left && r.top<o.bottom && r.bottom>o.top) throw Error('겹침 '+b.id+' '+other.id);
        }
      }
      const scene=GAME.S.world.horde.escape.scene;
      if(controls.filter(b=>b.parentNode.id==='field-skills').length!==(scene<3?0:scene===3?1:5) ||
         controls.some(b=>b.id==='v-red')!==(scene>=2) || document.querySelector('[data-key="advance"]') ||
         !document.getElementById('escape-goal').getBoundingClientRect().width) throw Error('본편 단추 해금');
      if(!controls.some(b=>b.id==='v-atk') || qaErrors.length) throw Error(JSON.stringify(qaErrors));
      return {pixels,controls:controls.map(b=>b.id||b.textContent)};
    });
    console.log(JSON.stringify([scene,result]));
    {
      const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
      view.cacheDisplayInRectToBitmapImageRep(rect,rep);
      if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v185_장면'+scene+'.png',true)) throw Error('촬영 실패');
    }
  }
  page(function(){
    GAME.dispatch({type:'escapeDev'});HordeControls.leaveEscape();GAME.update(.05);GAME.draw();UI.update();
    if(GAME.S.world.localActor.prologue.townLesson!==1) throw Error('마을 첫 5분');
    window.checkLessonControls=(panel)=>{
      const viewport=document.querySelector(panel+' .sheet').getBoundingClientRect();
      const buttons=[...document.querySelectorAll(panel+' button')].map(b=>[b,b.getBoundingClientRect()])
        .filter(([,r])=>r.width && r.top>=viewport.top && r.bottom<=viewport.bottom);
      if(!buttons.length) throw Error('보이는 단추 없음 '+panel);
      for(const [b,r] of buttons) {
        if(r.width<44 || r.height<44) throw Error('44px '+b.textContent+' '+r.width+'×'+r.height);
        for(const [other,o] of buttons) if(b!==other && r.left<o.right && r.right>o.left && r.top<o.bottom && r.bottom>o.top)
          throw Error('마을 단추 겹침 '+b.textContent+' / '+other.textContent);
      }
    };
    window.touchKit=(query)=>{
      const b=document.querySelector(query);if(!b) throw Error('단추 없음 '+query);
      b.scrollIntoView({block:'center'});
      const r=b.getBoundingClientRect();
      if(r.width<44 || r.height<44 || !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) throw Error('터치 '+query+' '+JSON.stringify(r));
      b.click();UI.update();
    };
    const host=GAME.S.world.localActor,[sx,sy]=PROLOGUE.lotAt(host,PROLOGUE.lots[0]);
    for(let i=0;i<180 && document.getElementById('shop').classList.contains('hidden');i++) {
      const dx=sx-host.x,dy=sy-host.y,v=dx+dy,u=dx-dy;
      GAME.dispatch({type:'move',directions:{w:v<-.1 && -v>Math.abs(u)*.42,s:v>.1 && v>Math.abs(u)*.42,a:u<-.1 && -u>Math.abs(v)*.42,d:u>.1 && u>Math.abs(v)*.42}});
      GAME.update(.05);UI.update();
      const action=document.getElementById('homeland-pill');
      if(!action.hidden && action.textContent.includes('물약 가게')) touchKit('#homeland-pill');
    }
    GAME.dispatch({type:'move',directions:{w:false,s:false,a:false,d:false}});UI.update();
    checkPrisonPixels();checkLessonControls('#shop');touchKit('#tidy');
    touchKit('#shop-close');
    const p=GAME.S.world.localActor;
    if(p.prologue.townLesson!==2) throw Error('정리 후 장비');
    checkPrisonPixels();
    touchKit('#homeland-pill');checkLessonControls('#kit-panel');
    for(const slot of ['armor','belt']) if(!p.gear[slot]) {
      touchKit('#kit-items [data-key="'+p.gearBag.find(i=>i.kind===slot).id+'"]');
      touchKit('#kit-items [data-kit="equip"]');
    }
    touchKit('#kit-close');
    const [x,y]=PROLOGUE.lotAt(p,PROLOGUE.lots[1]);
    for(let i=0;i<180 && !p.homeRuin.buildings.forge;i++) {
      const dx=x-p.x,dy=y-p.y,v=dx+dy,u=dx-dy;
      GAME.dispatch({type:'move',directions:{w:v<-.1 && -v>Math.abs(u)*.42,s:v>.1 && v>Math.abs(u)*.42,a:u<-.1 && -u>Math.abs(v)*.42,d:u>.1 && u>Math.abs(v)*.42}});
      GAME.update(.05);UI.update();
      const action=document.getElementById('homeland-pill');
      if(!action.hidden && action.textContent.includes('대장간')) touchKit('#homeland-pill');
    }
    GAME.dispatch({type:'move',directions:{w:false,s:false,a:false,d:false}});
    GAME.draw();UI.update();checkPrisonPixels();touchKit('#forge [data-key="enh"]');checkLessonControls('#shop');
    if(p.prologue.townLesson!==3 || !document.querySelector('#forge [data-enh="weapon"]').disabled) throw Error('강화 잠금');
  });
  spin(.3);
  const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
  view.cacheDisplayInRectToBitmapImageRep(rect,rep);
  if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v185_마을강화.png',true)) throw Error('마을 촬영 실패');
  page(function(){
    const w=GAME.S.world,p=w.localActor;
    while(p.prologue.townLesson===3) {
      w.seed=1800;touchKit('#forge [data-kit="enhance"][data-key="'+p.gearBag.find(i=>i.cracked).id+'"]');
    }
    if(p.prologue.townLesson!==4) throw Error('제작 단계');
    GAME.draw();checkPrisonPixels();touchKit('#forge [data-key="craft"]');checkLessonControls('#shop');
    if(p.prologue.townLesson!==5 || qaErrors.length) throw Error(JSON.stringify(qaErrors));
  });
}
