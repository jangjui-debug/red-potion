// game/에서 osascript -l JavaScript tools/v192-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'crossbow192');
  view.preferences.privateBrowsingEnabled = true;
  const setup = function () {
    if(window.gfxPreview) return;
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
    localStorage.setItem('rp_guide_skip','1');UI.start('crossbow',false,'male','human');
    if(!GAME.S.world.horde?.escape?.two || !GAME.dispatch({type:'escapeSkip'}))throw Error('두 단추 탈출과 건너뛰기');
    if(!GAME.S.world.fieldHorde?.loop || GAME.S.p.prologue?.done!==true || GAME.S.p.gear.weapon.kind!=='handbow') throw Error('직업 선택 진입');
    UI.start('knight');GAME.resize();
    window.press=selector=>{
      const button=document.querySelector(selector);
      if(!button || button.disabled) throw Error(selector);
      button.click();UI.update();
    };
    press('#dev-open');press('[data-act=bowPreview]');
    const w=GAME.S.world,p=w.localActor;
    if(p.cls!=='crossbow' || p.lv!==5 || !w.fieldHorde.loop) throw Error('석궁수 들판');
    window.frame=()=>{dispatchEvent(new Event('resize'));GAME.draw();UI.update();};
  });
  function capture(name){
    page(()=>frame());spin(.12);
    if(args.includes("no-capture"))return;
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v192_'+name+'.png',true)) throw Error(name);
  }
  for(let i=0;i<20;i++){page(()=>{GAME.update(.05);frame();});spin(.03);}
  page(()=>{
    const w=GAME.S.world,p=w.localActor,h=w.fieldHorde;
    if(!h.totals.swings) throw Error('제자리 사격');
    GAME.dispatch({type:'move',directions:{d:true}});
    const fired=h.totals.swings;
    for(let i=0;i<10;i++) GAME.update(.05);
    if(h.totals.swings!==fired) throw Error('이동 중 사격');
    GAME.dispatch({type:'move',directions:{d:false}});
    press('#dev-open');press('[data-act=bowHeat]');press('[data-act=bowCooldown]');press('#dev-panel [data-close]');
    frame();
  });
  for(const [i,kind] of ['scatter','heavybow','handbow'].entries()){
    page((i,kind)=>{
      if(i) press('#field-skills [data-key=weapon]');
      const p=GAME.S.p,b=document.querySelector('#field-skills [data-key=weapon]');
      if(p.gear.weapon.kind!==kind || !!p.gear.shield!==(i===2) || !b.textContent.includes('∞') || !b.getBoundingClientRect().width || p.heat!==100) throw Error(kind);
      p.atkCd=0;GAME.update(.05);frame();
    },i,kind);
    capture(['산탄','관통','방패'][i]);
  }
  page(()=>{
    press('#field-skills [data-slot="0"]');press('#field-skills [data-slot="1"]');
    if(!GAME.S.world.fieldHorde.barrels?.local) throw Error('말뚝통');
    frame();
  });capture('기술');
  page(()=>{
    press('#dev-open');press('[data-act=bowRadiant]');press('#dev-panel [data-close]');press('#kit-open');
    const pick=[...document.querySelectorAll('.bag-tiles [data-kit=pick]')].find(b=>b.textContent.includes('[빛]'));
    if(!pick) throw Error('등급 석궁');pick.click();
    if(!document.querySelector('#kit-items').textContent.includes('관통 수')) throw Error('옵션');
    if(qaErrors.length) throw Error(qaErrors.join());
  });capture('가방');
  for(const width of [320,360,430]){
    view.setFrameSize($.NSMakeSize(width,780));spin(.1);
    page(width=>{
      const box=document.querySelector('#kit-panel').getBoundingClientRect();
      if(box.left<0 || box.right>width+1) throw Error('가방 너비 '+width);
    },width);
  }
  page(()=>{
    press('#kit-close');press('#dev-open');press('[data-act=bowBot]');
  });
  let summary='';
  for(let i=0;i<1200;i++){
    spin(.1);summary=page(()=>document.querySelector('#dev-panel [data-note]').textContent);
    if(!summary.includes('측정 중')) break;
  }
  if(!summary.includes('10분') || !summary.includes('고열')) throw Error('개발 봇 '+summary);
  return 'v1.92 폰 검사 통과 · '+summary;
}
