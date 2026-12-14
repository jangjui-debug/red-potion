// game/에서 osascript -l JavaScript tools/v203b-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function phone(width,height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,width,height), '', 'tutorial203b'+width);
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
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>', '<head><script>('+setup+')()</script>'), url);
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

  for(const cls of ['knight','crossbow','wizard']){
    page(cls=>{
      (DATA.TWO_BUTTON.combo.defaultOn=false,UI).start(cls,false,'male','human');GAME.resize();
      window.check=(ok,msg)=>{if(!ok)throw Error(msg);};
      window.redraw=()=>{
        const w=GAME.S.world;
        if(w.horde)HordeControls.refresh(performance.now(),w,true);
        else{HordeControls.leaveEscape();UI.update();}
        dispatchEvent(new Event('resize'));GAME.draw();
      };
      window.drawnBlocks=new Set();
      if(!window.originalDraw){
        window.originalDraw=PIXEL_ENV.draw;
        PIXEL_ENV.draw=function(ctx,key,...args){
          const ok=originalDraw(ctx,key,...args);
          if(ok && key.startsWith('dungeon/prison_block'))drawnBlocks.add(key);
          return ok;
        };
      }
      window.inspect=scene=>{
        redraw();
        const box=id=>document.getElementById(id).getBoundingClientRect();
        for(const id of ['v-atk','v-red','v-orange','v-skill2','vpad','field-skills','hotbar'])
          check(!box(id).width,'옛 조작 '+id+' '+scene);
        for(const [id,open] of [['two-red',scene>=2],['two-blue',scene>=3],['mp',scene>=3],['two-auto',scene>=6],['escape-goal',true],['escape-skip',true]])
          check(!!box(id).width===open,'장면 '+scene+' '+id);
        if(scene>=3 && cls==='crossbow')check(document.querySelector('#mp b').textContent.includes('화약'),'화약');
        if(cls==='wizard')check(document.querySelector('#two-controls.wizard-main'),'법사');
        const seen=[];
        for(const el of document.querySelectorAll('#two-red,#two-blue,#two-auto,.two-orb,#escape-skip,#homeland-pill,#hud,#escape-goal')){
          const r=el.getBoundingClientRect();if(!r.width)continue;
          check(r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1,'화면 경계 '+el.id);
          for(const [id,o] of seen)check(r.right<=o.left || r.left>=o.right || r.bottom<=o.top || r.top>=o.bottom,'겹침 '+id+'/'+el.id);
          check(r.width>=44 && r.height>=(el.id==='two-auto'?34:44),'최소 영역 '+el.id);
          if(el.tagName==='BUTTON'){
            check(el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'터치 '+el.id);
          }
          seen.push([el.id,r]);
        }
      };
    },cls);
    spin(.15);
    for(let scene=1;scene<=8;scene++){
      page(scene=>{
        inspect(scene);
        const w=GAME.S.world,p=w.localActor,h=w.horde;
        check(h.escape.scene===scene,'장면 진입');
        if(scene<7)check(drawnBlocks.has('dungeon/prison_block'),'벽 블록 그리기');
        const canvas=document.getElementById('view'),ctx=canvas.getContext('2d');
        for(const ax of [.08,.5,.92])for(const ay of [.08,.5,.92]){
          const pixel=ctx.getImageData(Math.floor(canvas.width*ax),Math.floor(canvas.height*ay),1,1).data;
          check(pixel[3]===255,'빈 바탕 픽셀');
        }
        if(scene===4 || scene===7){
          const obj=GAME.escapeObject(h);
          GAME.dispatch({type:'twoPoint',x:obj.x,y:obj.y});
          for(let i=0;i<200 && Math.hypot(obj.x-p.x,obj.y-p.y)>1.9;i++)GAME.update(.05);
          inspect(scene);const pill=document.getElementById('homeland-pill');pill.click();
          if(scene===4){
            const weapons=new Set();
            for(let i=0;i<3;i++){inspect(scene);pill.click();weapons.add(p.gear.weapon.kind);}
            check(weapons.size===3,'거치대 알약');
            GAME.dispatch({type:'twoOption',key:'fixed'});redraw();
            check(document.querySelector('#vpad').getBoundingClientRect().width>0,'고정 패드');
            const pillRect=pill.getBoundingClientRect();
            check(pill.contains(document.elementFromPoint(pillRect.x+pillRect.width/2,pillRect.y+pillRect.height/2)),'고정 패드 거치대');
            GAME.dispatch({type:'twoOption',key:'fixed'});redraw();
          }else check(h.escape.cart,'마차 알약');
        }
        if(scene===6){
          GAME.dispatch({type:'twoPoint',x:65,y:66});
          for(let i=0;i<120 && !h.escape.barrel;i++)GAME.update(.05);
          GAME.dispatch({type:'twoPoint',x:51,y:51});
          for(let i=0;i<600 && !h.active;i++)GAME.update(.05);
          check(h.party.length===4 && h.active,'광장 파티');
        }
        if(scene>=2){
          const button=document.getElementById(scene===2?'two-red':'two-blue');
          for(const type of ['pointerdown','pointerup'])button.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1}));
        }
        redraw();
      },scene);
      if(cls==='knight' && [1,4,6,8].includes(scene)){
        const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);
        view.cacheDisplayInRectToBitmapImageRep(rect,rep);
        if(!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v203b_'+width+'x'+height+'_장면'+scene+'.png',true))throw Error('촬영 실패');
      }
      page(scene=>{
        const w=GAME.S.world,p=w.localActor,h=w.horde,view=document.querySelector('#view');
        const x=innerWidth/2,y=innerHeight*.46;
        const drag=(type,dx=0,dy=0)=>view.dispatchEvent(new PointerEvent(type,{pointerId:7,clientX:x+dx,clientY:y+dy,bubbles:true}));
        drag('pointerdown');
        let steps=0;
        while(w.horde===h && steps++<9000){
          const target=GAME.escapeTarget(p,w);
          if(target && !h.building){
            const dx=(target.x-p.x)-(target.y-p.y),dy=target.x-p.x+target.y-p.y;
            const len=Math.hypot(dx,dy);
            if(len>.14)drag('pointermove',dx*45/len,dy*45/len);
            else drag('pointermove');
          }
          if(h.active && steps%3===0){
            const button=document.getElementById(scene===2 || steps%9===0?'two-red':'two-blue');
            for(const type of ['pointerdown','pointerup'])button.dispatchEvent(new PointerEvent(type,{pointerId:8,bubbles:true}));
          }
          GAME.update(.1);
        }
        drag('pointerup');
        check(w.horde!==h,'터치 진행 멈춤 '+[scene,h.waveIndex,h.active,p.x,p.y]);
      },scene);
    }
    page(()=>{
      redraw();const w=GAME.S.world,p=w.localActor;
      check(GAME.mapRegion==='home:spring_hollow','고향');
      const [sx,sy]=PROLOGUE.lotAt(p,PROLOGUE.lots[0]);
      for(let i=0;i<200 && document.querySelector('#shop').classList.contains('hidden');i++){
        const dx=sx-p.x,dy=sy-p.y,v=dx+dy,u=dx-dy;
        GAME.dispatch({type:'move',directions:{w:v<-.1 && -v>Math.abs(u)*.42,s:v>.1 && v>Math.abs(u)*.42,a:u<-.1 && -u>Math.abs(v)*.42,d:u>.1 && u>Math.abs(v)*.42}});
        GAME.update(.05);UI.update();
        const pill=document.querySelector('#homeland-pill');if(!pill.hidden && pill.textContent.includes('물약 가게'))pill.click();
      }
      GAME.dispatch({type:'move',directions:{w:false,s:false,a:false,d:false}});
      check(!document.querySelector('#shop').classList.contains('hidden'),'약방 열기');
      document.getElementById('tidy').click(); UI.toggleShop();
      check(p.prologue.twoLesson===2,'정리');
      [p.x,p.y]=DATA.HOMELANDS.spring_hollow.parentLink.homeAt;GAME.update(.1);redraw();
      check(HordeTrial.twoActive(p,w) && document.getElementById('two-blue').getBoundingClientRect().width,'분지 조작');
      check(!qaErrors.length,JSON.stringify(qaErrors));
      (DATA.TWO_BUTTON.combo.defaultOn=false,UI).start(p.cls,false,'male','human');document.querySelector('#escape-skip').click();
      check(GAME.S.stage===2 && HordeTrial.twoActive(GAME.S.p,GAME.S.world),'장면 건너뛰기');
      const skip=document.querySelector('#skip-prologue');skip.click();
      (DATA.TWO_BUTTON.combo.defaultOn=false,UI).start(p.cls,false,'male','human');skip.click();
      check(GAME.S.stage===2 && HordeTrial.twoActive(GAME.S.p,GAME.S.world),'선택 화면 건너뛰기');
      check(!qaErrors.length,JSON.stringify(qaErrors));
    });
  }
  return width+'×'+height;
}
function run(){return [[390,844],[844,390],[360,640]].map(([w,h])=>phone(w,h)).join(' · ');}
