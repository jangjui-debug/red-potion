// game/에서 osascript -l JavaScript tools/v200-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function phone(width,height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,width,height), '', 'invasion201'+width);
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

  return page(()=>{
    localStorage.setItem('rp_guide_skip','1');UI.start('knight',false,'male','human');
    GAME.newGame('knight',null,{seed:201,defaultField:true});
    GAME.dispatch({type:'firstField'});GAME.dispatch({type:'fieldStageNext'});
    const w=GAME.S.world,p=w.localActor;
    for(const k in DATA.NESTS)GAME.nestSt(k).peace=3600;
    function check(value,label){if(!value)throw Error(label);}
    const dev=document.querySelector('#dev-open');
    dev.click();
    const click=key=>{
      const el=document.querySelector('[data-act="'+key+'"]');el.scrollIntoView({block:'center'});
      const r=el.getBoundingClientRect();
      check(r.height>=44 && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el,'터치 '+key);
      el.click();
    };
    click('hold/visit/west-camp-3');
    for(const op of ['neglect','revenge','clear','coalition','clear','full','depart'])click('invasion/'+op);
    check(document.querySelector('[data-pop]').textContent.includes('방치'),'거점 상태');
    document.querySelector('#dev-panel [data-close]').click();
    const scout=GAME.S.world.sieges.find(s=>s.invasion)?.mons.find(m=>!m.dead);
    check(scout,'행군 병력');p.x=scout.x;p.y=scout.y+3;
    GAME.update(.05);UI.update();GAME.resize();for(const fn of qaFrames.splice(0))fn(50);GAME.draw();
    const band=document.querySelector('#invasion-band'),b=band.getBoundingClientRect();
    check(!band.hidden && band.textContent.includes('서문') && band.textContent.includes('오크'),'경보 띠 '+band.textContent);
    for(const el of document.querySelectorAll('button')){
      const r=el.getBoundingClientRect();
      if(r.width && r.height && getComputedStyle(el).visibility==='visible')
        check(r.bottom<=b.top || r.top>=b.bottom || r.right<=b.left || r.left>=b.right,'경보와 겹침 '+el.id+' '+el.textContent);
    }
    const map=document.querySelector('#field-minimap'),ctx=map.getContext('2d');
    const pixels=ctx.getImageData(0,0,map.width,map.height).data;
    let orange=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255 && pixels[i+1]===155 && pixels[i+2]===56)orange++;
    check(orange>=3,'미니맵 행군 화살표');
    const recall=document.querySelector('#quick-recall');
    check(!recall.hidden && getComputedStyle(recall).borderTopColor==='rgb(255, 210, 102)','황금 귀환 단추');
    recall.click();check(p.recallT===.35,'봉화 시전');
    p.hp-=1;
    for(let i=0;i<6;i++)GAME.update(.05);
    check(p.recallT>0 && !GAME.inTown(p.x,p.y),'0.30초 진행 중');
    GAME.update(.05);UI.update();
    check(GAME.inTown(p.x,p.y) && !recall.classList.contains('beacon-ready'),'0.35초 피격 귀환');
    GAME.dispatch({type:'stronghold',op:'visit',id:'west-camp-3'});
    check(GAME.dispatch({type:'recall'}) && p.recallT===DATA.RECALL.cast,'두 번째는 평소 귀환');
    check(!qaErrors.length,'브라우저 오류 '+qaErrors.join(' '));
    return innerWidth+'×'+innerHeight+' 통과 · 미니맵 주황 '+orange+'픽셀';
  });
}
function run(){return [phone(390,844),phone(844,390)].join(' / ');}
