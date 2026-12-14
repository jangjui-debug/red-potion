// game/에서 osascript -l JavaScript tools/v203-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function phone(width,height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,width,height), '', 'defense203'+width);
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
    click('defense/walls');
    const wall=GAME.wallOf();
    check(Object.values(wall.gates).every(g=>g.mod==='bar' && g.outwork.hp===360),'4문 일괄 설치');
    click('defense/posts');
    const side=Object.keys(wall.roadPosts).find(k=>wall.roadPosts[k]);
    for(let i=0;i<3;i++)click('defense/posts');
    check(!wall.roadPosts[side],'순환 철거');
    document.querySelector('#dev-panel [data-close]').click();
    p.gold=9000;
    GAME.resize();for(let i=0;i<12;i++){GAME.update(.05);GAME.draw();}UI.update();
    const view=document.querySelector('#view'),r=view.getBoundingClientRect();
    const point=(x,y)=>GAME.twoScreenPoint({clientX:x,clientY:y});
    const origin=point(0,0),u=point(1,0),v=point(0,1),at=DATA.FORTIFY.roadSlots[side];
    const ax=u.x-origin.x,ay=u.y-origin.y,bx=v.x-origin.x,by=v.y-origin.y,det=ax*by-ay*bx;
    const dx=at.x-origin.x,dy=at.y-origin.y;
    const x=(dx*by-dy*bx)/det,y=(ax*dy-ay*dx)/det-6;
    check(x>=r.left && x<=r.right && y>=r.top && y<=r.bottom,'초소 시야 '+[x,y]);
    view.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,bubbles:true}));
    const menu=document.querySelector('#facility-menu');
    check(!menu.hidden,'들판 메뉴');
    const overlaps=(a,b)=>a.right>b.left && a.left<b.right && a.bottom>b.top && a.top<b.bottom;
    for(const btn of menu.querySelectorAll('button')){
      const a=btn.getBoundingClientRect();
      for(const id of ['bottom','vpad','vbtns']){
        const b=document.getElementById(id).getBoundingClientRect();
        check(!b.width || !b.height || !overlaps(a,b),'메뉴와 '+id);
      }
    }
    function touch(btn){
      check(!!btn,'단추 있음');
      btn.scrollIntoView({block:'center'});const a=btn.getBoundingClientRect();
      check(a.height>=44 && btn.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)),'단추 터치 '+btn.textContent+' '+[a.x,a.y,a.width,a.height]);
      btn.click();
    }
    touch(menu.querySelector('[data-key=barricade]'));check(!wall.roadPosts[side],'첫 탭 미리보기');
    touch(menu.querySelector('[data-key=barricade]'));check(wall.roadPosts[side]?.t==='barricade','둘째 탭 건설');
    Object.assign(p,{x:96,y:96});UI.openShop('wall');
    for(const s of DATA.FORTIFY.pilotSides){
      touch(document.querySelector('[data-wall="fortify:'+s+':gateMod:spike"]'));
      touch(document.querySelector('[data-wall="fortify:'+s+':roadPost:tar"]'));
      check(wall.gates[s].mod==='spike' && wall.roadPosts[s]?.t==='tar','성벽 관리소 '+s);
    }
    UI.toggleShop();dev.click();click('defense/bell');click('defense/short');
    document.querySelector('#dev-panel [data-close]').click();
    function banner(needle){
      UI.update();const band=document.querySelector('#invasion-band'),a=band.getBoundingClientRect();
      check(!band.hidden && band.textContent.includes(needle),'경보 '+band.textContent);
      for(const el of document.querySelectorAll('button')){
        const b=el.getBoundingClientRect();
        if(b.width && b.height && getComputedStyle(el).visibility==='visible')check(!overlaps(a,b),'경보와 '+el.id);
      }
    }
    banner('결사항전');
    for(let i=0;i<62;i++)GAME.update(.05);
    banner('승리');
    check(w.invasionFront.result.until-w.t>4.3,'정산 시간');
    check(!qaErrors.length,'브라우저 오류 '+qaErrors);
    return innerWidth+'×'+innerHeight+' 통과 · 길목 2탭 · 4문 관리 · 종탑과 정산';
  });
}
function run(){return [phone(390,844),phone(844,390)].join(' / ');}
