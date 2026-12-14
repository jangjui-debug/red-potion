// game/에서 osascript -l JavaScript tools/v188-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'brew188');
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
    const p=GAME.S.world.localActor,w=GAME.S.world;
    document.querySelector('#select').classList.add('hidden');UI.update();
    window.hero=p;window.world=w;
    window.press=sel=>{
      const b=document.querySelector(sel);if(!b)throw Error('단추 없음 '+sel);
      b.scrollIntoView({block:'center'});b.click();UI.update();
    };
    window.frame=()=>{GAME.draw();UI.update();};
    window.inspect=selector=>{
      const group=document.querySelector(selector);
      if(!group)throw Error('영역 없음 '+selector);
      group.scrollIntoView({block:'center'});
      const nodes=group.matches('button')?[group]:[...group.children];
      const rects=[];
      for(const b of nodes){
        const r=b.getBoundingClientRect();
        if(!r.width || !r.height || r.left<-.5 || r.top<-.5 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5)
          throw Error('경계 '+selector+' '+JSON.stringify(r));
        if(b.tagName==='BUTTON' && (r.width<44 || r.height<44))throw Error('터치 크기 '+selector);
        if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('가림 '+selector+' '+b.textContent);
        for(const v of rects) if(r.x<v.right && r.right>v.x && r.y<v.bottom && r.bottom>v.y) throw Error('겹침 '+selector);
        rects.push(r);
      }
    };
    press('#dev-open');
    for(const grade of Object.keys(DATA.GEAR_GRADE)){
      press('[data-act='+grade+']');
      if(p.gearBag.at(-1)?.grade!==grade)throw Error('개발 장비 지급 '+grade);
    }
    press('[data-act=devAsh]');press('#dev-panel [data-close]');
    if(p.gearAsh!==DATA.GEAR_ASH.dev)throw Error('개발 잿가루 지급');
    p.gearBag=[];p.gold=600;p.mats.weapon=10;
    for(const grade of Object.keys(DATA.GEAR_GRADE)) p.gearBag.push(KnightGear.generate(p,w,grade,'armor'));
    for(let i=0;i<24;i++)frame();
  });
  function capture(name){
    spin(.20);page(()=>frame());
    if(args.includes("no-capture"))return;
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v188_'+name+'.png',true))throw Error('촬영 '+name);
  }
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[800,360]]){
    view.setFrameSize($.NSMakeSize(width,height));spin(.1);
    page(function(){
      GAME.resize();frame();press('#dev-open');inspect('.gear-dev');
      press('[data-act=devAsh]');press('#dev-panel [data-close]');
      press('#kit-open');press('#kit-items .bag-tiles button:nth-child(2)');
      for(const sel of ['.ash-bar','.gear-compare','.gear-actions','.bag-tiles']) inspect('#kit-items '+sel);
      if(!document.querySelector('#kit-items .bag-tiles button:nth-child(2)').textContent.includes('▲'))throw Error('상향 예시');
      inspect('#kit-items .gear-compare');
    });
    if(width===390)capture('가방비교');
    page(()=>{
      press('#kit-close');UI.openShop('forge','smithy');press('#forge [data-key=craft]');
      inspect('#forge .cast-parts');inspect('#forge [data-kit=cast]');
    });
    if(width===390){
      capture('잿가루주조');
      page(()=>{
        const old=hero.gearAsh;
        press('#forge [data-kit=castKind][data-key=spear]');press('#forge [data-kit=cast]');
        if(hero.gearAsh!==old-DATA.GEAR_ASH.cost || hero.gearBag.at(-1)?.kind!=='spear')throw Error('주조 단추');
      });
    }
    page(()=>{press('#shop-close');if(qaErrors.length)throw Error(qaErrors.join());});
    console.log(width+'×'+height+' 통과');
  }
  view.setFrameSize($.NSMakeSize(390,844));spin(.1);
  page(()=>{
    GAME.resize();GAME.dispatch({type:'caveEnter',shuffle:false});GAME.update(.05);
    const c=world.horde.cave;hero.x=HordeCave.section(c).x+3;hero.y=HordeCave.mid;
    GAME.update(.05);
    // Stage three personal drops at distinct points. Use the real roller and mark renderer.
    const rng=world.rng;
    for(const [index,roll] of [.20,.70,.95].entries()){
      world.rng=()=>roll;
      KnightGear.award(hero,world,'boss',{x:hero.x+(index-1)*1.35,y:hero.y-(index-1)*1.35},c.marks);
    }
    world.rng=rng;frame();
  });
  capture('세등급');
  page(()=>{
    const m=world.horde.cave.marks.find(m=>m.grade==='radiant');m.x+=30;m.y-=30;frame();
  });
  capture('방향쐐기');
  page(()=>{
    GAME.newGame('knight',null,{seed:188});window.world=GAME.S.world;window.hero=world.localActor;[hero.x,hero.y]=DATA.FIELD1.spawn;
    const spare=KnightGear.generate(hero,world,'forged','sword');hero.gearBag=[spare];hero.mats.weapon=3;
    UI.openShop('forge','smithy');press('#forge [data-key=enh]');
    const rng=world.rng;world.rng=()=>0;press('#forge [data-kit=enhance]');world.rng=rng;frame();
    document.querySelector('#forge-msg').scrollIntoView({block:'center'});
    if(spare.lv!==2 || !document.querySelector('#forge-msg').textContent.includes('두 계단'))throw Error('도약 연출 '+[spare.lv,hero.gearLeap,hero.mats.weapon,document.querySelector('#forge-msg').textContent,!!world.horde,hero.prologue?.townLesson]);
  });
  capture('두계단');
}
