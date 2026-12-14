// game/에서 osascript -l JavaScript tools/v190-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'rooms190');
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
  page(()=>{
    GAME.newGame('knight',null,{seed:190});GAME.resize();
    document.getElementById('select').classList.add('hidden');UI.update();
    window.w=GAME.S.world;window.p=w.localActor;
    window.frame=()=>{GAME.resize();HordeControls.refresh(0,w,true);GAME.draw();};
    window.dev=act=>{
      document.getElementById('dev-open').click();
      const button=document.querySelector('[data-act='+act+']');
      button.scrollIntoView({block:'center'});button.click();frame();
    };
    dev('mine');dev('caveFork');
  });
  function capture(label){
    spin(.25);page(()=>frame());spin(.1);
    if(args.includes("no-capture"))return;
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v190_'+label+'.png',true))throw Error('촬영 '+label);
  }
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[800,360]]){
    view.setFrameSize($.NSMakeSize(width,height));spin(.15);
    for(const dungeon of ['mine','crypt']){
      page(d=>{dev(d);dev('caveFork');},dungeon);
      page((width,height)=>{
        frame();
        function inspect(entries){
          const seen=[];
          for(const [key,r] of entries){
            if(!r || !r.width || r.x<-.5 || r.y<-.5 || r.x+r.width>width+.5 || r.y+r.height>height+.5)throw Error('화면 경계 '+key+JSON.stringify(r));
            for(const [k,b] of seen)if(r.x<b.x+b.width && r.x+r.width>b.x && r.y<b.y+b.height && r.y+r.height>b.y)throw Error('겹침 '+key+' / '+k);
            seen.push([key,r]);
          }
        }
        const rect=id=>[id,document.getElementById(id).getBoundingClientRect()];
        inspect([rect('cave-hud'),...w.horde.cave.plaqueBounds.map((r,i)=>['현판'+i,r])]);
        const beads=document.querySelectorAll('#cave-beads span');
        if(beads.length!==7 || new Set([...beads].map(b=>b.offsetTop)).size!==1)throw Error('구슬 줄');
        document.getElementById('dev-open').click();
        const buttons=[...document.querySelectorAll('.cave-dev button')];
        for(const b of buttons){
          b.scrollIntoView({block:'center'});inspect([[b.textContent,b.getBoundingClientRect()]]);
          const r=b.getBoundingClientRect();if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('터치 '+b.textContent);
        }
        document.querySelector('#dev-panel [data-close]').click();frame();
        if(qaErrors.length)throw Error(qaErrors.join());
      },width,height);
      if(dungeon==='mine')capture('갈림길_'+width);
    }
    console.log(width+'×'+height+' 광산·묘지 통과');
  }
  view.setFrameSize($.NSMakeSize(390,844));spin(.15);
  for(const dungeon of ['mine','crypt']){
    page(d=>{
      dev(d);GAME.dispatch({type:'caveShape',shape:'strip'});
      const c=w.horde.cave;
      if(c.dungeon!==d || c.floor!==1)throw Error('입장 '+d);
      p.autoSwing=false;p.caveInput.auto=false;
      p.y=HordeCave.section(c).bottom-2;GAME.update(.05);
      if(d==='crypt'){
        // First eligible skeleton killed in this room that actually leaves bones.
        for(const m of w.monsters.slice()){
          if(c.objects.some(o=>o.kind==='bone' && o.hp))break;
          if(['melee','shooter'].includes(m.role))HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
        }
      }
      const o=c.objects.find(o=>o.kind===(d==='mine'?'powder':'bone') && o.hp);
      if(!o)throw Error('일반방 기물 '+d);
      p.x=o.x-1;p.y=o.y+.7;
      if(d==='crypt')for(let i=0;i<43;i++)GAME.update(.05);
      if(d==='mine'){CaveRooms.strike(w,p);CaveRooms.strike(w,p);if(!o.at)throw Error('점화');}
      frame();
    },dungeon);
    capture(dungeon+'_일반방');
    page(()=>dev('caveFork'));capture(dungeon+'_갈림길');
    page(d=>{
      dev('caveFloor');dev('caveFloor');
      // v2.02: 3층 기본 틀이 광장·미로로 바뀌었다. 이 화면 검사는 띠형 보스방 기준이다.
      {const k=w.horde.cave;k.forceShape='strip';k.forceFloor=3;HordeCave.resetFloor(w,3,true);}
      const c=w.horde.cave,s=HordeCave.section(c);
      p.x=s.center;p.y=s.bottom-2;GAME.update(.05);
      p.y=(s.top+s.bottom)/2;
      if(d==='mine'){
        c.fight.m.hp=c.fight.m.max*.65;GAME.update(.05);
        if(c.carts.length!==1)throw Error('광차 예고');
        p.y=s.bottom-2;
        const cart=c.carts[0],timing=DATA.HORDE_ROOM_DEVICES.cart;
        let at;
        for(let i=0;i<44;i++){
          GAME.update(.05);
          const u=(w.t-cart.start-timing.warn)/timing.travel;
          at=cart.x+(u-.5)*(s.bottom-s.top);
          if(u>.13 && w.monsters.every(m=>m.dead || Math.hypot(m.x-at,m.y-cart.y)>2))break;
        }
        p.x=at+1;p.y=cart.y+1.5;
      }else if(c.objects.filter(o=>o.kind==='stone').length!==3)throw Error('비석');
      frame();if(qaErrors.length)throw Error(qaErrors.join());
    },dungeon);
    capture(dungeon+'_보스방');
  }
}
