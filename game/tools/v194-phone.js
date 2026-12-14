// game/에서 osascript -l JavaScript tools/v194-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'two194');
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
  page(()=>{
    window.ok=(v,msg)=>{if(!v)throw Error(msg);};
    window.frame=()=>{dispatchEvent(new Event('resize'));GAME.draw();UI.update();};
    window.touch=(id,type,x=0,y=0)=>document.getElementById(id).dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:8,pointerType:'touch',clientX:x,clientY:y}));
    window.tap=color=>{touch('two-'+color,'pointerdown');touch('two-'+color,'pointerup');};
    window.tick=n=>{for(let i=0;i<n;i++)GAME.update(.05);frame();};
    localStorage.setItem('redpotion.twoPreview',JSON.stringify({combo:false}));
    localStorage.setItem('rp_guide_skip','1');UI.start('knight',false,'male','human');
    window.originalLevel=GAME.S.world.localActor.lv;document.querySelector('#dev-open').click();document.querySelector('[data-act=twoPreview]').click();
    frame();const p=GAME.S.world.localActor;
    ok(p.twoOptions?.enabled && p.lv===5 && p.inv.red===300 && p.inv.blue===200,'시험 세팅 '+JSON.stringify(qaErrors));
  });
  function capture(name){
    page(()=>frame());spin(.1);
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v194_'+name+'.png',true))throw Error(name);
  }
  page(()=>{tick(30);});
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
    if(w===320||w===390)capture('전투_'+w);
    page(()=>{
      document.getElementById('two-fixed').click();frame();
      const r=id=>document.getElementById(id).getBoundingClientRect();
      ok(r('vpad').width && r('vpad').right<=r('two-red').left && r('two-red').right<r('two-blue').left,'고정 패드 배치');
      document.getElementById('two-fixed').click();frame();
    });
  }
  page(()=>{
    const p=GAME.S.world.localActor;
    const r=document.querySelector('#two-red').getBoundingClientRect();
    touch('view','pointerdown',r.right+5,r.top+r.height/2);touch('view','pointerup',r.right+5,r.top+r.height/2);
    ok(!p.twoFoot,'빗맞은 터치');
    const pt=(x,y)=>GAME.twoScreenPoint({clientX:x,clientY:y});
    const origin=pt(0,0),step=pt(1,0),down=pt(0,1),dx=step.x-origin.x,dy=down.x-origin.x;
    const m=GAME.S.world.fieldHorde.members.find(o=>!o.dead && !o.asleep &&
      Math.abs(o.x-p.x)+Math.abs(o.y-p.y)<5);
    ok(m,'터치할 몬스터');
    const x=((m.x-origin.x)-(m.y-origin.y))/(2*dx),y=((m.x-origin.x)+(m.y-origin.y))/(2*dy);
    touch('view','pointerdown',x,y);touch('view','pointerup',x,y);
    ok(!p.target && Math.hypot(p.moveTo.x-m.x,p.moveTo.y-m.y)<.001,'몬스터 위 터치 = 이동');
    touch('view','pointerdown',140,310);touch('view','pointerup',140,310);ok(p.twoFoot && p.moveTo && !p.target,'땅 찍기');
    touch('view','pointerdown',140,310);touch('view','pointermove',175,310);ok(GAME.padKeys.d,'끌기');touch('view','pointerup',175,310);ok(!GAME.padKeys.d,'끌기 해제');
    p.hp=p.maxhp-10;const qty=p.inv.red;tap('red');ok(p.inv.red===qty-1,'짧게');
    for(let i=0;i<35&&p.twoFight.red<30;i++){tick(5);tap('red');}
    ok(p.twoFight.red===30,'3단계');touch('two-red','pointerdown');tick(8);
  });
  spin(.32);capture('3단계_길게');
  page(()=>{const p=GAME.S.world.localActor,n=p.inv.red;tick(2);touch('two-red','pointerup');ok(p.twoFight.red===0 && p.inv.red===n,'길게');
    tick(5);tap('red');});
  capture('박자_고리');
  page(()=>{GAME.dispatch({type:'twoFill'});for(const color of ['red','blue','red','blue']){tick(5);tap(color);}ok(GAME.S.p.twoFight.fever>GAME.S.t,'피버');});
  capture('피버');
  page(()=>{const w=GAME.S.world,p=w.localActor;[p.x,p.y]=DATA.FIELD1.spawn;p.moveTo=p.target=null;
    frame();ok(!document.getElementById('field-skills').hidden && document.querySelector('#field-skills [data-key=weapon]').getBoundingClientRect().width,'마을 무기');});
  capture('마을_무기');
  page(()=>{GAME.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,forceShape:'strip',seed:194});const w=GAME.S.world,c=w.horde.cave;
    const i=c.map.sections.findIndex(s=>s.kind==='rest'||s.id==='R12');ok(i>=0,'쉼터 방');
    c.section=i;const s=HordeCave.section(c);w.localActor.x=s.center;w.localActor.y=s.bottom-1;
    HordeCave.begin(w,w.localActor,{refill:()=>false});HordeControls.refresh(0,w,true);frame();
    ok(c.phase==='rest' && !document.querySelector('#field-skills').hidden,'쉼터');ok(!qaErrors.length,qaErrors.join(' / '));GAME.saveGame();ok(GAME.readSave().lv===originalLevel,'원래 저장 보존');});
  capture('쉼터');
  return 'PASS v1.94 WebKit 5해상도 · 터치 · 장면 7장';
}
