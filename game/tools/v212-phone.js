ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(sec) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(sec));
}

function assert(ok, msg) {
  if (!ok) throw Error('FAIL: ' + msg);
}

let nextBootId = 1;
function loadFreshApp(view, source, url) {
  const bootId = nextBootId++;
  const setup = function () {
    window.qaErrors = [];
    const origErr = console.error.bind(console);
    console.error = (...args) => { window.qaErrors.push(args.map(String).join(' ')); origErr(...args); };
    window.addEventListener('unhandledrejection', e => window.qaErrors.push(String(e.reason)));
    window.addEventListener('error', e => window.qaErrors.push(e.message + ':' + e.lineno));
    window.requestAnimationFrame = () => 0;
    const store = new Map();
    Object.defineProperty(window, 'localStorage', {
      value: {
        data: store,
        getItem: k => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: k => store.delete(k),
        clear: () => store.clear(),
      },
    });
  };
  const html = source.replace('<head>', '<head><meta name="rp-dev"><script>window.qaBoot=' + bootId + ';(' + setup + ')()</script>');
  view.mainFrame.loadHTMLStringBaseURL(html, url);

  function evaluate(code) {
    const raw = view.stringByEvaluatingJavaScriptFromString(
      'JSON.stringify((()=>{try{return {v:(()=>{' + code + '})()}}catch(e){return {e:String(e)+"\\n"+(e&&e.stack||"")}}})())'
    ).js;
    const parsed = JSON.parse(raw || '{}');
    if (parsed.e) throw Error(parsed.e);
    return parsed.v;
  }

  spin(0.08);
  for (let i = 0; i < 140; i++) {
    if (evaluate('return window.qaBoot === ' + bootId + ' && !!window.GAME && !!window.UI && document.readyState === "complete"')) break;
    spin(0.05);
  }
  assert(evaluate('return window.qaBoot === ' + bootId + ' && !!window.GAME && !!window.UI'), '게임 초기화 시간 초과');
  // knightS_c 시트 이미지 로드 대기
  evaluate('DIR8.shapeUnit("knightS", 2, "idle"); DIR8.shapeUnit("knightS", 2, "atkA"); DIR8.shapeUnit("knightS", 2, "down");');
  for (let i = 0; i < 40; i++) {
    if (evaluate('return DIR8.has("knightS_c", "idle") && DIR8.has("knightS_c", "atkA") && DIR8.has("knightS_c", "down")')) break;
    spin(0.05);
  }
  return (fn, ...args) => evaluate('return (' + fn + ')(' + args.map(x => JSON.stringify(x)).join(',') + ')');
}


function run() {
  const root=$.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url=$.NSURL.fileURLWithPath(root+'/index.html');
  const html=$.NSString.stringWithContentsOfURLEncodingError(url,$.NSUTF8StringEncoding,null).js;
  const view=$.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844),'','basinQA');
  view.preferences.privateBrowsingEnabled=true;
  const src=$.NSString.stringWithContentsOfFileEncodingError(root+'/js/game.js',$.NSUTF8StringEncoding,null).js;
  const instrumented=src.replace('  window.GAME = {','  window.basinVisible=m=>{const [x,y]=toScreen(m.x,m.y);return x>=0 && x<VW && y>=0 && y<VH;}; window.GAME = {');
  const page=loadFreshApp(view,html.replace('<script src="js/game.js"></script>',()=>'<script>'+instrumented.replace(/<\/script/gi,'<\\/script')+'</script>'),url);
  return JSON.stringify(page(()=>{
    GAME.newGame('knight',null,{seed:131,defaultField:true});
    GAME.dispatch({type:'firstField'});GAME.dispatch({type:'fieldStageNext'});
    const w=GAME.S.world,p=w.localActor;
    const mixed=w.fieldHorde.groups.find(g=>g.type==='squad' && g.members.some(m=>m.elite));
    const samples=[...['east-camp-1','east-camp-3','east-camp-4'].map(id=>w.strongholds[id]),mixed].map(c=>{
      p.x=c.x;p.y=c.y;w.fieldHorde.refreshGroups(true);
      GAME.resize();GAME.update(.05);GAME.draw();
      const t=performance.now();
      for(let n=0;n<20;n++)GAME.draw();
      const drawMs=(performance.now()-t)/20;
      const visible=w.fieldHorde.members.filter(m=>!m.dead && !m.asleep && basinVisible(m)).length;
      if(!visible)throw Error('화면 안 무리 없음 '+c.id);
      return {at:c.id,drawMs,visible};
    });
    GAME.saveGame();UI.start('knight',true);
    const travelWorld=GAME.S.world,actor=travelWorld.localActor,f=DATA.FIELD1;
    document.querySelector('#dev-open').click();
    const visits=document.querySelectorAll('[data-act^="basin/"]');
    if(visits.length!==13 || [...visits].some(b=>b.getBoundingClientRect().height<44))throw Error('띠 이동 단추');
    for(const b of visits){
      b.click();
      if(b.dataset.act==='basin/open' && actor.waystones?.length!==4)throw Error('표석 모두 열기');
    }
    document.querySelector('#dev-panel [data-close]').click();
    [actor.x,actor.y]=f.stones.east;GAME.update(.05);UI.updateInvasion(travelWorld);
    const button=document.querySelector('#basin-stones [data-stone="castle"]'),height=button?.getBoundingClientRect().height;
    if(!(height>=44))throw Error('표석 귀환 단추 '+height);
    [actor.x,actor.y]=f.spawn;GAME.update(.05);UI.updateInvasion(travelWorld);
    const go=document.querySelector('#basin-stones [data-stone="east"]');
    if(!(go?.getBoundingClientRect().height>=44))throw Error('우물 이동 단추');
    const rect=go.getBoundingClientRect();
    if(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)!==go)throw Error('우물 단추 가림');
    go.click();if(Math.hypot(actor.x-f.stones.east[0],actor.y-f.stones.east[1])>1)throw Error('우물 이동');
    if(qaErrors.length)throw Error(qaErrors.join(' / '));
    return {viewport:[innerWidth,innerHeight],samples,buttonHeight:height};
  }));
}
