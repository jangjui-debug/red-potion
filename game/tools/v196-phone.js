// game/에서 osascript -l JavaScript tools/v196-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'two196');
  view.preferences.privateBrowsingEnabled = true;
  const setup = function (perf) {
    if(window.gfxPreview) return;
    window.qaErrors=[];
    window.spriteNames=new WeakMap();window.litSprites=new Set();
    if(!perf){
    const drawImage=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      const name=source.src?.match(/art\/px\/fx\/([^/]+)\.png/)?.[1] || spriteNames.get(source);
      if(name){
        if(this.globalCompositeOperation==='lighter')litSprites.add(name);
        else spriteNames.set(this.canvas,name);
      }
      return drawImage.call(this,source,...args);
    };
    }
    const error=console.error.bind(console);
    console.error=(...args)=>{qaErrors.push(args.map(String).join(' ')); error(...args);};
    window.addEventListener('unhandledrejection', e=>qaErrors.push(String(e.reason)));
    window.addEventListener('error', e=>qaErrors.push(e.message+' '+e.lineno));
    window.requestAnimationFrame=()=>0;
    const bag = new Map();
    Object.defineProperty(window,'localStorage',{value:{getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,String(v)),removeItem:k=>bag.delete(k)}});
  };
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>', '<head><meta name="rp-dev"><script>('+setup+')('+String(args?.[0]==='perf')+')</script>'), url);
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
  if(args?.[0]==='perf'){
    const rows=[];
    for(const cls of ['knight','crossbow','wizard']){
      page(cls=>{
        localStorage.setItem('rp_guide_skip','1');UI.start(cls,false,'male','human');
        GAME.newGame(cls,null,{modernBow:cls==='crossbow',modernWizard:cls==='wizard',seed:196});
        GAME.dispatch({type:'twoOption',key:'enabled'});
        GAME.dispatch({type:'caveEnter',dungeon:'cave',shuffle:true,seed:196});
        const w=GAME.S.world,p=w.localActor,h=w.horde;
        HordeTrial.spawn(p,w,300-h.active);
        for(const m of w.monsters){
          const a=m.serial*2.4,r=.6+(m.serial%23)/10;
          Object.assign(m,{hp:1e8,max:1e8,x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
          HordeTrial.index(h,m);
        }
        GAME.resize();GAME.draw();
      },cls);
      spin(.8);
      rows.push(page(()=>{
        const w=GAME.S.world,p=w.localActor,h=w.horde,tick=[],draw=[];
        if(h.active!==300)throw Error('300마리 준비 '+h.active);
        for(let i=-60;i<600;i++){
          p.hp=p.maxhp;
          const start=performance.now();
          if(i%24===0 && p.twoFight){
            const color=i%48===0?'red':'blue';
            p.twoFight[color]=30;GAME.dispatch({type:'twoPress',phase:'orb',color});
          }
          if(i%24===23)for(const color of ['red','blue'])GAME.dispatch({type:'twoPress',phase:'up',color});
          GAME.update(1/60);const split=performance.now();GAME.draw();
          if(i>=0){tick.push(split-start);draw.push(performance.now()-split);}
        }
        if(!p.twoUses?.[2] || h.active!==300)throw Error('기술 또는 표본 누락 '+JSON.stringify(p.twoUses)+' '+h.active);
        function stats(values){values.sort((a,b)=>a-b);return [values.reduce((a,b)=>a+b,0)/values.length,values[Math.ceil(values.length*.99)-1],values.at(-1)];}
        return {cls:p.cls,uses:p.twoUses,tick:stats(tick),draw:stats(draw)};
      }));
    }
    return JSON.stringify(rows);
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
    page(()=>frame());spin(.15);page(()=>frame());spin(.08);
    const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v196_'+name+'.png',true))throw Error(name);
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
      page(()=>{
        const p=GAME.S.p,s=p.twoFight;
        s.red=s.blue=30;frame();
        const boxes=['.two-guard.red button','.two-guard.blue button','#two-auto','#two-red','#two-blue','#two-hint'].map(sel=>{
          const e=document.querySelector(sel),r=e.getBoundingClientRect();
          ok(r.width && r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight,'기술 이름 경계 '+sel);
          return r;
        });
        for(let i=0;i<2;i++)for(let j=i+1;j<boxes.length;j++){
          const a=boxes[i],b=boxes[j];ok(a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top,'이름 겹침 '+i+'/'+j);
        }
      });
      if(w===390){
        page(()=>{GAME.S.p.twoOptions.auto=false;tick(50);});
        for(const lv of [1,2,3]){
          page(lv=>{const p=GAME.S.p;p.twoOptions.auto=false;p.twoFight.red=p.twoFight.blue=lv*10;frame();},lv);
          if(cls==='knight')capture('눈금_'+lv);
        }
        for(const color of ['red','blue']){
          page(color=>{
            const p=GAME.S.p,s=p.twoFight;s[color]=30;frame();
            document.querySelector('.two-guard.'+color+' button').click();tick(4);
            ok(!s[color] && s.title===DATA.TWO_BUTTON.skills[p.cls][color][2].name,'촬영 발동 '+color);
          },color);
          capture(cls+'_'+color);
          const names=page((cls,color)=>DATA.TWO_BUTTON.skills[cls][color][2].fx,cls,color);
          if(names.every(name=>$.NSFileManager.defaultManager.fileExistsAtPath(root+'/art/px/fx/'+name+'.png'))){
            const drawn=page(()=>Array.from(litSprites));
            if(!names.some(name=>drawn.includes(name)))throw Error('PNG 합성 누락 '+cls+' '+color);
          }
          if(cls==='wizard' && color==='blue'){
            page(()=>{tick(20);ok(GAME.S.p.twoFight.zones?.length,'붕괴 폭발 후 한기 장판');});
            capture('wizard_붕괴_폭발');
          }
        }
        if(cls==='knight'){
          page(()=>{const w=GAME.S.world,p=w.localActor,s=p.twoFight;
            p.twoOptions.auto=false;tick(65);p.twoOptions.auto=true;p.hp=p.maxhp*.65;s.red=10;s.redLocked=false;s.longAt=s.autoAt=s.next=w.t;
            tick(1);ok(s.buffLevel===1 && !s.red,'자동 1바퀴');});
          capture('기사_자동');
        }
      }
      page(()=>{
        document.getElementById('two-fixed').click();frame();
        const r=id=>document.getElementById(id).getBoundingClientRect();
        ok(r('vpad').width && r('vpad').right<=r('two-red').left && r('two-red').right<r('two-blue').left,'고정 패드 배치');
        const boxes=['.two-guard.red button','.two-guard.blue button','#two-auto','#two-red','#two-blue','#two-hint'].map(sel=>document.querySelector(sel).getBoundingClientRect());
        for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
          const a=boxes[i],b=boxes[j];if(!a.width || !b.width)continue;
          ok(a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top,'고정 이름 겹침 '+i+'/'+j);
        }
        document.getElementById('two-fixed').click();frame();
      });
    }
  }
  page(()=>ok(!qaErrors.length,qaErrors.join(' / ')));
  return 'PASS v1.96 WebKit 세 직업 × 5해상도 · 장면 11장';
}
