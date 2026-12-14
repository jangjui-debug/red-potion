// game/에서 osascript -l JavaScript tools/v193-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'wizard193');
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
  if(args && args[0]==='perf'){
    const rows=[];
    for(const cls of ['knight','crossbow','wizard']){
      page(cls=>{UI.start(cls,false,'male','human');GAME.newGame(cls,null,{modernBow:cls==='crossbow',modernWizard:cls==='wizard',seed:193});GAME.resize();GAME.draw();},cls);
      spin(.7);
      const row=page(()=>GAME.dev.wizardBenchmark());
      if(row.active!==300 || !row.swings || row.cls==='wizard' && row.maxZones!==2) throw Error(JSON.stringify(row));
      rows.push(row);
    }
    return JSON.stringify(rows);
  }
  page(function(){
    localStorage.setItem('rp_guide_skip','1');UI.start('wizard',false,'male','human');
    if(!GAME.S.world.horde?.escape?.two || !GAME.dispatch({type:'escapeSkip'}))throw Error('두 단추 탈출과 건너뛰기');
    if(!GAME.S.world.fieldHorde?.loop || GAME.S.p.gear.weapon.kind!=='stormWand') throw Error('직업 선택 진입');
    window.press=selector=>{
      const b=document.querySelector(selector);if(!b || b.disabled) throw Error(selector);b.click();UI.update();
    };
    press('#dev-open');press('[data-act=wizardPreview]');
    const p=GAME.S.p;
    if(p.cls!=='wizard' || p.lv!==5 || p.mp!==200 || p.inv.blue!==120) throw Error('법사 표준 전환');
    window.frame=()=>{dispatchEvent(new Event('resize'));GAME.draw();UI.update();};
  });
  function capture(name){
    page(()=>frame());spin(.12);
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v193_'+name+'.png',true)) throw Error(name);
  }
  for(let i=0;i<12;i++){page(()=>{GAME.update(.05);frame();});spin(.02);}
  for(const [i,kind] of ['waveStaff','vortexBook','stormWand'].entries()){
    page((i,kind)=>{
      if(i) press('#field-skills [data-key=weapon]');
      const p=GAME.S.p,b=document.querySelector('#field-skills [data-key=weapon]');
      if(!b.getBoundingClientRect().width || p.gear.weapon.kind!==kind || !!p.gear.shield!==(i===2)) throw Error(kind);
      p.atkCd=0;GAME.update(.05);frame();
      if(!document.querySelector('#field-skills [data-slot="2"]').hidden) throw Error('세 번째 기술');
    },i,kind);
    capture(['파동','장판','연쇄'][i]);
  }
  page(()=>{
    press('#dev-open');press('[data-act=wizardCycle]');press('#dev-panel [data-close]');
    press('#field-skills [data-slot="1"]');press('#field-skills [data-slot="0"]');frame();
    if(!GAME.S.world.fieldHorde.storms?.length || GAME.S.p.charge!==100) throw Error(JSON.stringify({q:GAME.S.p.charge,lock:GAME.S.p.lockT,ready:GAME.S.p.fieldSkillReady,near:Math.min(...GAME.S.world.fieldHorde.members.filter(m=>!m.dead).map(m=>Math.hypot(m.x-GAME.S.p.x,m.y-GAME.S.p.y))),errors:qaErrors}));
  });capture('과충전');
  page(()=>{
    const p=GAME.S.p;
    if(!p.gearBag.some(it=>it.kind==='vortexBook' && it.grade==='forged') && !GAME.S.world.fieldHorde.gearMarks.some(m=>m.item?.kind==='vortexBook')) throw Error('등급 드랍');
    const button=document.querySelector('#v-red'),before=p.inv.blue;
    p.hp=p.maxhp;p.mp=0;
    button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));
    button.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));
    if(p.inv.blue!==before-1 || !p.mp || !document.querySelector('#v-red .blue-stock')) throw Error('폰 물약 단추');
    if(qaErrors.length) throw Error(qaErrors.join());
  });
  return 'PASS v1.93 WebKit 390×844 · 법사 전환·3무기·기술·과충전·드랍';
}
