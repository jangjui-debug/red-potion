// game/에서 osascript -l JavaScript tools/v189-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'rooms189');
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
    GAME.newGame('knight',null,{seed:189});GAME.resize();
    document.getElementById('select').classList.add('hidden');UI.update();
    window.w=GAME.S.world;window.p=w.localActor;
    window.frame=()=>{GAME.resize();HordeControls.refresh(0,w,true);GAME.draw();};
    window.dev=act=>{
      document.getElementById('dev-open').click();
      const button=document.querySelector('[data-act='+act+']');
      button.scrollIntoView({block:'center'});button.click();frame();
    };
    dev('caveFork');
  });
  function capture(label){
    spin(.15);
    if(args.includes("no-capture"))return;
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v189_'+label+'.png',true))throw Error('촬영 '+label);
  }
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[800,360]]){
    view.setFrameSize($.NSMakeSize(width,height));spin(.15);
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
    capture('갈림길_'+width);console.log(width+'×'+height+' 통과');
  }
  view.setFrameSize($.NSMakeSize(320,568));spin(.1);
  page(()=>{
    const c=w.horde.cave,s=HordeCave.section(c);p.x=c.map.lanes[0];p.y=s.top-1.6;
    GAME.update(.05);frame();
    if(c.choices[0]!==0)throw Error('구슬 선택 표시');
  });capture('구슬줄');
  view.setFrameSize($.NSMakeSize(390,844));spin(.1);
  for(const id of ['R08','R09','R10']){
    page(id=>{
      dev('caveTrap');const c=w.horde.cave,s=HordeCave.section(c);
      if(s.id!==id)throw Error(id);
      p.x=s.center;p.y=s.bottom-5;
      p.autoSwing=false;
      const frames=id==='R09'?155:id==='R10'?90:35;
      for(let i=0;i<frames;i++){if(p.hp<p.maxhp-6)GAME.dispatch({type:'drink',kind:'red'});GAME.update(.05);}
      frame();
    },id);capture(id);
  }
  page(()=>{
    const c=w.horde.cave,goal=c.objects.at(-1);
    p.x=goal.x;p.y=goal.y;p.autoSwing=false;
    for(let i=0;i<120 && !c.burst;i++){GAME.dispatch({type:'attack'});GAME.update(.05);}
    if(!c.burst)throw Error('파쇄');for(let i=0;i<4;i++)GAME.update(.05);frame();
  });capture('기물파쇄');
  page(()=>{
    const c=w.horde.cave;
    for(let floor=1;floor<=2;floor++){
      HordeCave.resetFloor(w,floor);dev('caveFork');const s=HordeCave.section(c),side=CaveRooms.riskSide(c.plan[floor-1].pair);
      p.x=c.map.lanes[side];p.y=s.top-1.6;GAME.update(.05);
      for(let i=0;i<200 && c.phase!=='clear';i++){
        for(const o of c.objects){p.x=o.x;p.y=o.y;CaveRooms.strike(w,p);}
        for(const m of w.monsters.slice())if(!m.dead)HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
        GAME.update(.05);
      }
    }
    if(c.riskDoorCount!==2)throw Error('위험 문');
    GAME.dispatch({type:'caveFloor'});p.y=HordeCave.section(c).bottom-2;GAME.update(.05);frame();
    if(!c.fight || !document.querySelector('#cave-beads .raised'))throw Error('격상');
  });capture('보스격상');
}
