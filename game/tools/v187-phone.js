// game/에서 osascript -l JavaScript tools/v187-phone.js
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
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'brew187');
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
    localStorage.setItem('rp_guide_skip','1');UI.start('knight');GAME.resize();
    const w=GAME.S.world,p=w.localActor,at=GAME.townSpots().find(s=>s.id==='alch');
    w.bld.bench=1;Object.assign(p,{x:at.x,y:at.y,gold:500});
    document.getElementById('select').classList.add('hidden');UI.update();
    window.brewFrame=()=>{GAME.draw();UI.update();};
    window.press=id=>{
      const b=document.querySelector(id);
      b.scrollIntoView({block:'center'});b.click();UI.update();
    };
    for(let i=0;i<120;i++) GAME.update(.05);
    press('#dev-open');press('[data-act=brewFuel]');press('#dev-panel [data-close]');
    if(p.cauldron?.fuel!==60) throw Error('개발 원료');
    for(let i=0;i<20;i++) brewFrame();
  });
  function capture(name){
    spin(.15);page(()=>brewFrame());
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v187_'+name+'.png',true)) throw Error('촬영 실패 '+name);
  }
  for(let i=0;i<100;i++){spin(.035);page(()=>{GAME.update(.04);brewFrame();});}
  capture('끓는마을');
  page(()=>{
    const p=GAME.S.world.localActor,town=[p.x,p.y];
    p.x=DATA.FIELD1.town.x1+4;
    press('#dev-open');press('[data-act=brewKills]');press('#dev-panel [data-close]');
    [p.x,p.y]=town;GAME.update(.05);brewFrame();
    if(!GAME.S.world.localActor.brewNotice?.text.includes('완성 +25')) throw Error('완성 표시');
  });
  capture('완성');
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[800,360]]){
    view.setFrameSize($.NSMakeSize(width,height));spin(.15);
    page(function(width,height){
      GAME.resize();dispatchEvent(new Event('resize'));brewFrame();
      window.inspect=(selectors)=>{
        const seen=[];
        for(const sel of selectors){
          const b=document.querySelector(sel),r=b.getBoundingClientRect();
          if(!r.width || r.x<0 || r.right>width+1 || r.y<0 || r.bottom>height+1 || b.scrollWidth>b.clientWidth+1) throw Error('경계 '+sel+' '+JSON.stringify(r));
          if(sel==='#brew-status' || sel==='#brew-result'){
            const range=document.createRange();range.selectNodeContents(b);
            if(range.getClientRects().length!==1) throw Error('줄바꿈 '+sel);
          }
          if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) throw Error('가림 '+sel);
          if(b.tagName==='BUTTON' && (r.height<44 || r.width<44)) throw Error('터치 크기 '+sel);
          for(const o of seen) if(r.left<o.right && r.right>o.left && r.top<o.bottom && r.bottom>o.top) throw Error('겹침 '+sel);
          seen.push(r);
        }
      };
      press('#dev-open');
      document.querySelector('.brew-dev').scrollIntoView({block:'center'});
      inspect(['[data-act=brewFuel]','[data-act=brewKills]']);
      press('#dev-panel [data-close]');
      UI.openShop('alchemy','bench');
      const b=document.querySelector('#brew-status');
      b.scrollIntoView({block:'center'});inspect(['#brew-status','.alc-head']);
      if(!b.textContent.includes('4마리에 1병')) throw Error('상태 줄 '+b.textContent);
    },width,height);
    if(width===390) capture('작업대');
    page(()=>{
      UI.setShopTab('shop');const p=GAME.S.world.localActor;
      p.inv.red=10;p.inv.jelly=20;p.potionStock.red=15;press('#tidy');brewFrame();
      const result=document.querySelector('#brew-result');
      if(!result.textContent.includes('상점')) throw Error('정리 결과');
      result.scrollIntoView({block:'center'});inspect(['#brew-result','#tidy','#tidy-less','#tidy-more']);
      if(qaErrors.length) throw Error(qaErrors.join());
    });
    if(width===390) capture('정리');
    page(()=>press('#shop-close'));console.log(width+'×'+height+' 통과');
  }
}
