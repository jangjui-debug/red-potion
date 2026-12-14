// game/에서 osascript -l JavaScript tools/v184-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run() {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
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
  for(let scene=1;scene<=Number(arguments[0]?.[0] || 6);scene++) {
    page(function(scene){
      if(scene>1) document.getElementById('escape-dev').click();
      const w=GAME.S.world,h=w.horde,p=w.localActor;
      if(h.escape.scene!==scene) throw Error('장면 '+scene);
      GAME.draw();checkPrisonPixels();
      if(scene===1) {
        HordeControls.refresh(performance.now(),w,true);dispatchEvent(new Event('resize'));
        const pad=document.getElementById('vpad'),r=pad.getBoundingClientRect(),from=p.x;
        const event={bubbles:true,pointerId:1,clientX:r.x+r.width/2,clientY:r.y+12};
        pad.dispatchEvent(new PointerEvent('pointerdown',event));
        for(let i=0;i<10;i++) GAME.update(.05);
        pad.dispatchEvent(new PointerEvent('pointerup',event));
        if(p.x>=from) throw Error('실제 이동 패드');
      }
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
      for(let i=0;i<(scene===6?246:15);i++) GAME.update(.05);
      if(scene===6) {
        for(let i=0;i<300 && !w.monsters.some(m=>m.elite && m.tell);i++) {
          if(p.hp<p.maxhp*.7) GAME.dispatch({type:'drink',kind:'red'});
          GAME.update(.05);
        }
        if(h.elites!==2 || !w.monsters.some(m=>m.elite && m.tell)) throw Error('정예 예고 촬영');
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
    if([1,4,6].includes(scene)) {
      const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
      view.cacheDisplayInRectToBitmapImageRep(rect,rep);
      if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v184_장면'+scene+'.png',true)) throw Error('촬영 실패');
    }
  }
}
