// game/에서 osascript -l JavaScript tools/v191-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run() {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'brew191');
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
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v191_'+name+'.png',true)) throw Error('촬영 실패 '+name);
  }
  page(()=>{
    window.devBrewButton=op=>{press('#dev-open');press('[data-act='+op+']');press('#dev-panel [data-close]');};
    devBrewButton('brewOverflow');for(let i=0;i<140;i++)GAME.update(.05);brewFrame();
  });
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
            if(range.getClientRects().length!==1) throw Error('줄바꿈 '+sel+' '+b.clientWidth+' '+b.innerText+' '+[...range.getClientRects()].map(r=>[r.width,r.y]));
          }
          if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) throw Error('가림 '+sel);
          if(b.tagName==='BUTTON' && (r.height<44 || r.width<44)) throw Error('터치 크기 '+sel);
          for(const o of seen) if(r.left<o.right && r.right>o.left && r.top<o.bottom && r.bottom>o.top) throw Error('겹침 '+sel);
          seen.push(r);
        }
      };
      press('#dev-open');
      document.querySelector('.brew-dev').scrollIntoView({block:'center'});
      document.querySelector('[data-act=brewWin]').scrollIntoView({block:'center'});
      inspect(['[data-act=brewFuel]','[data-act=brewKills]','[data-act=brewOverflow]','[data-act=brewWin]','[data-act=brewLoss]']);
      press('#dev-panel [data-close]');
      const badge=[...document.querySelectorAll('.orange-stock')].find(b=>b.parentElement.getBoundingClientRect().width>0 && b.getBoundingClientRect().width>0);
      if(!badge)throw Error('보이는 물약 단추 없음 '+[...document.querySelectorAll('.orange-stock')].map(b=>[b.parentElement.id,b.parentElement.offsetWidth,b.hidden,b.textContent]));
      const r=badge.getBoundingClientRect(),parent=badge.parentElement.getBoundingClientRect();
      if(!r.width || r.left<parent.left || r.right>parent.right || r.top<parent.top || r.bottom>parent.bottom) throw Error('물약 단추 경계 '+badge.parentElement.id+' '+JSON.stringify([r,parent]));
      UI.openShop('alchemy','bench');
      const b=document.querySelector('#brew-status');
      b.scrollIntoView({block:'center'});inspect(['#brew-status','.alc-head']);
      if(!b.textContent.includes('/특')) throw Error('상태 줄 '+b.textContent);
    },width,height);
    if(width===390) capture('작업대');
    page(()=>{
      UI.setShopTab('shop');const p=GAME.S.world.localActor;
      p.inv.red=50;p.inv.jelly=20;Object.assign(p.potionStock,{red:110,orange:65});press('#tidy');brewFrame();
      const result=document.querySelector('#brew-result');
      if(!result.textContent.includes('수레 환산 240병')) throw Error('정리 결과');
      result.scrollIntoView({block:'center'});inspect(['#brew-result','#tidy','#tidy-less','#tidy-more']);
      if(qaErrors.length) throw Error(qaErrors.join());
    });
    if(width===390) capture('정리');
    page(()=>press('#shop-close'));console.log(width+'×'+height+' 통과');
  }
  view.setFrameSize($.NSMakeSize(390,844));spin(.15);
  page(()=>{GAME.resize();dispatchEvent(new Event('resize'));brewFrame();});
  for(let i=0;i<110;i++){spin(.035);page(()=>{GAME.update(.04);brewFrame();});}
  capture('주황물약');
  page(()=>{
    const p=GAME.S.world.localActor,at=GAME.townSpots().find(s=>s.id==='alch');
    p.x=at.x;p.y=at.y;devBrewButton('brewFuel');for(let i=0;i<20;i++)brewFrame();devBrewButton('brewWin');
    for(let i=0;i<4;i++){GAME.update(.05);brewFrame();}
  });capture('습격성공');
  page(()=>{
    const w=GAME.S.world,p=w.localActor;
    devBrewButton('fieldCamp');Object.assign(p.inv,{stoneSkin:2,thorn:2});p.autoPot=true;
    const foes=w.fieldHorde.members.filter(m=>!m.dead).slice(0,12);
    foes.forEach((m,i)=>{m.x=p.x+Math.cos(i)*1.4;m.y=p.y+Math.sin(i)*1.4;});
    GAME.brewIncoming(p,w,1);GAME.autoSpecial(p,w);brewFrame();
    GAME.S.t+=2.01;GAME.brewIncoming(p,w,1);GAME.autoSpecial(p,w);brewFrame();
    if(!(p.brewBuff.stoneSkin>w.t && p.brewBuff.thorn>w.t))throw Error('특수 시차');
  });capture('군락특수');

}
