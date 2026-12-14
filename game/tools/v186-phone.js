// game/에서 osascript -l JavaScript tools/v186-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'cave186');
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
    GAME.newGame('knight','male',{prologue:true,seed:131});GAME.resize();
    document.getElementById('select').classList.add('hidden');UI.update();
    const p=GAME.S.world.localActor,n=p.inv.red;
    GAME.dispatch({type:'caveEnter'});GAME.update(.05);
    if(!GAME.S.world.horde?.cave || p.inv.red!==n) throw Error('프롤로그에서 개발 이동');
    p.hp=0;GAME.update(.05);
    if(GAME.S.world.horde?.on || !GAME.S.homeland?.active || p.prologue.act!==5 || p.hp<=0) throw Error('고향 마을 후송');
    GAME.draw();
  });
  page(function(){
    GAME.newGame('knight',null,{seed:131});GAME.resize();
    document.getElementById('select').classList.add('hidden');UI.update();
    const p=GAME.S.world.localActor;p.inv.red=150;
    window.caveFrame=()=>{
      HordeControls.refresh(0,GAME.S.world,true);dispatchEvent(new Event('resize'));GAME.draw();
    };
    window.caveStep=()=>GAME.update(.05);
    window.enterRoom=()=>{
      const w=GAME.S.world,c=w.horde.cave,s=HordeCave.section(c);
      p.x=s.x+3.2;p.y=HordeCave.mid;caveStep();caveFrame();
    };
    window.nextRoom=()=>{
      const w=GAME.S.world,c=w.horde.cave;
      for(let i=0;i<110 && c.pending.length;i++) caveStep();
      for(const m of w.monsters.slice()) if(!m.dead) HordeTrial.hit(p,w,m,m.hp+1,false,{},null,true);
      p.x=HordeCave.section(c).end+.2;p.y=HordeCave.mid;caveStep();caveFrame();
    };
    document.getElementById('dev-open').click();
    const b=document.querySelector('[data-act=caveEnter]');if(!b) throw Error('개발 판');
    b.click();enterRoom();
  });
  function capture(name){
    spin(.15);page(()=>{
      caveFrame();const cv=document.getElementById('view'),ctx=cv.getContext('2d'),colors=new Set();
      for(let y=.35;y<.65;y+=.02) for(let x=.2;x<.8;x+=.02) colors.add([...ctx.getImageData(cv.width*x,cv.height*y,1,1).data].join());
      if(colors.size<20) throw Error('장면 픽셀 부족 '+colors.size);
    });
    if(args.includes("no-capture"))return;
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v186_'+name+'.png',true)) throw Error('촬영 실패 '+name);
  }
  capture('방봉쇄');
  page(()=>{for(let i=0;i<32;i++) caveStep();const w=GAME.S.world,s=HordeCave.section(w.horde.cave);w.localActor.x=s.x+4;w.localActor.y=HordeCave.mid-1;});
  capture('증원');
  page(()=>{for(let i=0;i<4;i++) nextRoom();});
  capture('정예방');
  page(()=>{nextRoom();nextRoom();for(let i=0;i<7;i++) caveStep();});
  capture('쉼터');
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[800,360]]){
    view.setFrameSize($.NSMakeSize(width,height));spin(.15);
    page(function(width,height){
      GAME.resize();caveFrame();
      const by=id=>document.getElementById(id);
      function inspect(nodes){
        const seen=[];
        for(const b of nodes){
          const r=b.getBoundingClientRect(),id=b.id || b.textContent;
          if(!r.width || r.x<0 || r.right>width+1 || r.y<0 || r.bottom>height+1) throw Error('화면 밖 '+id+' '+JSON.stringify(r));
          if(b.tagName==='BUTTON' && (r.height<44 || r.width<44 || !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))) throw Error('터치 '+id+' '+JSON.stringify(r));
          for(const [other,o] of seen) if(r.left<o.right && r.right>o.left && r.top<o.bottom && r.bottom>o.top) throw Error('겹침 '+id+' / '+other);
          seen.push([id,r]);
        }
      }
      inspect([by('cave-hud'),by('cave-return'),by('cave-next'),by('dev-open'),by('vpad'),by('v-red'),by('v-orange'),by('v-atk'),...by('field-skills').children]);
      by('dev-open').click();
      const dev=[...document.querySelectorAll('.cave-dev button')];
      for(const b of dev){b.scrollIntoView({block:'center'});inspect([b]);}
      const pad=getComputedStyle(by('vpad'));if(pad.visibility!=='hidden') throw Error('개발 판 아래 패드');
      document.querySelector('#dev-panel [data-close]').click();
      if(!by('cave-return').textContent.includes('주문서') || !by('cave-next').textContent.includes('남은 물약')) throw Error('쉼터 선택');
      if(qaErrors.length) throw Error(qaErrors.join());
    },width,height);
    console.log(width+'×'+height+' 통과');
  }
  view.setFrameSize($.NSMakeSize(390,844));
  page(()=>{document.getElementById('cave-next').click();GAME.dispatch({type:'caveFloor'});enterRoom();
    const w=GAME.S.world,c=w.horde.cave;
    c.fight.m.hp=c.fight.m.max*.66;for(let i=0;i<45;i++) caveStep();caveFrame();
    if(c.floor!==3 || !c.fight || w.horde.active<3) throw Error('보스방');
  });
  capture('보스방');
}
