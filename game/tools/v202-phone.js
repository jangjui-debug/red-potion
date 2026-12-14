// game/에서 osascript -l JavaScript tools/v202-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function phone(width,height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,width,height), '', 'caves202'+width);
  view.preferences.privateBrowsingEnabled = true;
  const setup = function () {
    if(window.gfxPreview) return;
    window.qaErrors=[];
    const error=console.error.bind(console);
    console.error=(...args)=>{qaErrors.push(args.map(String).join(' ')); error(...args);};
    window.addEventListener('unhandledrejection', e=>qaErrors.push(String(e.reason)));
    window.addEventListener('error', e=>qaErrors.push(e.message+' '+e.lineno));
    window.qaFrames=[];window.requestAnimationFrame=fn=>qaFrames.push(fn);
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

  const art=['maze/common/chest_0','maze/den/nest','maze/den/claw_rock'];
  for(let i=0;i<60 && !page(keys=>keys.every(k=>PIXEL_ENV.lookup(k)?.image?.naturalWidth),art);i++)spin(.05);
  return page(()=>{
    localStorage.setItem('rp_guide_skip','1');UI.start('knight',false,'male','human');
    GAME.newGame('knight',null,{seed:201,defaultField:true});
    GAME.dispatch({type:'firstField'});GAME.dispatch({type:'fieldStageNext'});
    const w=GAME.S.world,p=w.localActor;
    function check(ok,why){if(!ok)throw Error(why);}
    const props=new Set(),backgrounds=[],costs={};
    const PX=window.PIXEL_ENV,draw=PX.draw,drawImage=CanvasRenderingContext2D.prototype.drawImage;
    PX.draw=function(keyCtx,key,...args){const painted=draw.call(this,keyCtx,key,...args);if(painted)props.add(key);return painted;};
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      if(source instanceof HTMLCanvasElement && source.width>=2000 && source.height>=900)backgrounds.push(source);
      return drawImage.call(this,source,...args);
    };
    function button(key){
      const el=document.querySelector('[data-act="'+key+'"]');el.scrollIntoView({block:'center'});
      const r=el.getBoundingClientRect();
      check(r.height>=44 && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el,'터치 '+key);
      return el;
    }
    for(const [key,shape] of [['enter/cave','maze'],['enter/mine','strip'],['enter/crypt','maze'],['enter/den','nest'],
        ['shape/strip','strip'],['shape/plaza','plaza'],['shape/maze','maze'],['shape/nest','nest']]){
      document.querySelector('#dev-open').click();
      check(document.querySelector('[data-status]').textContent.includes('늑대굴'),'굴 인구 표시');
      button('caveOverflow');button('caveComplete');button(key).click();
      const c=w.horde.cave,m=c.map;check(m.shape===shape,'입장 '+key);
      if(key==='enter/den')check(c.dungeon==='den','남쪽 늑대굴');
      const target=m.treasure || m.nests?.[0] || m.center;
      if(!target)p.y=HordeCave.section(c).bottom-1.5;
      if(target)Object.assign(p,{x:target.x,y:target.y});
      GAME.update(.05);UI.update();GAME.resize();HordeControls.refresh(0,w,true);
      props.clear();backgrounds.length=0;GAME.draw();
      check(backgrounds.length && backgrounds.some(b=>b.width===(m.width+m.height+4)*32),'배경 '+key);
      const goal=document.querySelector('#cave-goal'),r=goal.getBoundingClientRect();
      check(r.width && r.height && goal.textContent.includes(({maze:'홀 정리',plaza:'밀려오는',nest:'남은 둥지',strip:''})[shape]),'목표 '+key+' '+goal.textContent);
      if(key.startsWith('shape/')){
        const times=[];
        for(let i=0;i<40;i++){const t=performance.now();GAME.draw();times.push(performance.now()-t);}
        times.sort((a,b)=>a-b);costs[shape]=times[37];
      }
      if(shape==='maze')check(props.has('maze/common/vault_chest_0'),'상자');   // v2.04: 미로 보물 상자 전용 그림
      if(shape==='nest')check(props.has('maze/den/brood_nest_0'),'둥지');   // v2.04 전용 그림
      if(shape==='plaza')check(m.pillars.length===4 && [...props].some(k=>k.endsWith('/plaza_pillar')),'기둥');   // v2.04 전용 그림
    }
    check(!qaErrors.length,qaErrors.join(' '));
    return innerWidth+'×'+innerHeight+' · 4방면·4틀·기물·목표·10단추 통과 · 그리기 P95(ms) '+JSON.stringify(costs);
  });
}
function run(){return [phone(390,844),phone(844,390)].join(' / ');}
