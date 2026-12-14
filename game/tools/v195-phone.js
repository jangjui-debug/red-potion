// game/에서 osascript -l JavaScript tools/v195-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'two195');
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
  view.setFrameSize($.NSMakeSize(320,568));spin(.08);
  page(()=>{
    window.ok=(v,msg)=>{if(!v)throw Error(msg);};
    window.frame=()=>{dispatchEvent(new Event('resize'));GAME.draw();UI.update();};
    window.touch=(id,type,x=0,y=0)=>document.getElementById(id).dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:8,pointerType:'touch',clientX:x,clientY:y}));
    window.tap=color=>{touch('two-'+color,'pointerdown');touch('two-'+color,'pointerup');};
    window.tick=n=>{for(let i=0;i<n;i++)GAME.update(.05);frame();};
    localStorage.setItem('redpotion.twoPreview',JSON.stringify({combo:false}));
    localStorage.setItem('rp_guide_skip','1');UI.start('knight',false,'male','human');
    document.querySelector('#dev-open').click();
    const preview=document.querySelector('[data-act=twoPreview]');preview.scrollIntoView({block:'center'});
    const box=preview.getBoundingClientRect();
    ok(box.width && box.left>=0 && box.top>=0 && box.right<=innerWidth && box.bottom<=innerHeight,'320 시험 세팅 접근');
    preview.click();
    frame();const p=GAME.S.world.localActor;
    ok(p.twoOptions?.enabled && p.lv===5 && p.inv.red===300 && p.inv.blue===200,'시험 세팅 '+JSON.stringify(qaErrors));
  });
  function capture(name){
    page(()=>frame());spin(.1);
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v195_'+name+'.png',true))throw Error(name);
  }
  for(const cls of ['knight','crossbow','wizard']){
    page(cls=>{
      if(cls!=='knight'){
        document.querySelector('#dev-open').click();
        document.querySelector('[data-act=twoPreview]').click();
      }
      const p=GAME.S.p;
      ok(p.cls===cls && p.twoOptions.enabled,'시험 직업 '+cls);
      if(!!p.twoOptions.auto!==(cls==='knight'))document.querySelector('#two-auto').click();
      tick(30);
      const field=GAME.S.world.fieldHorde;
      if(cls==='knight'){
        for(let i=0;i<80 && !p.twoCount;i++)tick(1);
        ok(p.twoCount>0 && p.twoOptions.auto,'기사 자동 누름');
      }else{
        tap(cls==='wizard'?'blue':'red');tick(1);
        ok(field.twoEffects?.some(e=>e.basic),'전투 효과 '+cls);
      }
      frame();
      const primary=document.querySelector('#two-blue');
      ok((parseFloat(getComputedStyle(primary).borderTopWidth)>=3)===(cls==='wizard'),'주력 표시 '+cls);
    },cls);
    for(const [w,h] of [[320,568],[360,640],[430,932],[800,360],[390,844]]){
      view.setFrameSize($.NSMakeSize(w,h));spin(.08);
      page(()=>{
        frame();const el=id=>document.getElementById(id),rects=[];
        for(const id of ['two-red','two-blue','two-auto','quick-recall','hud','cave-hud','dev-open','info','guide-pill','xp']){
          const b=el(id);if(!b)continue;
          const r=b.getBoundingClientRect();
          if(!r.width || getComputedStyle(b).visibility==='hidden'){ok(!id.startsWith('two-'),'숨은 단추 '+id);continue;}
          if(id.startsWith('two-')){
            ok(r.top>=0 && r.left>=0 && r.bottom<=innerHeight+1 && r.right<=innerWidth+1,'경계 '+id);
            ok(b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'가려짐 '+id+' '+document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,160));
            if(b.classList.contains('two-bottle'))ok(r.width>=innerWidth*.26 || innerWidth>600,'원 지름');
          }
          for(const [key,a] of rects)if(id.startsWith('two-') || key.startsWith('two-'))ok(r.right<=a.left||a.right<=r.left||r.bottom<=a.top||a.bottom<=r.top,'겹침 '+id+' '+key);
          rects.push([id,r]);
        }
      });
      if(w===390)capture(cls==='knight'?'기사_자동':cls==='wizard'?'법사_전투':'석궁수_전투');
      if(w===320 && cls==='wizard')capture('법사_주력');
      page(()=>{
        document.getElementById('two-fixed').click();frame();
        const r=id=>document.getElementById(id).getBoundingClientRect();
        ok(r('vpad').width && r('vpad').right<=r('two-red').left && r('two-red').right<r('two-blue').left,'고정 패드 배치');
        document.getElementById('two-fixed').click();frame();
      });
    }
  }
  page(()=>ok(!qaErrors.length,qaErrors.join(' / ')));
  return 'PASS v1.95 WebKit 세 직업 × 5해상도 · 장면 4장';
}
