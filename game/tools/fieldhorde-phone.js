// game/에서 osascript -l JavaScript tools/fieldhorde-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run() {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,800,360), '', 'fieldhorde');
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
  for(const [w,h,count] of [[844,390,0],[844,390,150],[390,844,150],[844,390,200],[390,844,200]]) {
    view.setFrameSize($.NSMakeSize(w,h));spin(.12);
    const result=page(function(count){
      GAME.newGame('knight');GAME.resize();
      document.getElementById('select').classList.add('hidden');
      UI.update();
      document.getElementById('dev-open').click();
      const button=op=>{
        const el=document.querySelector('[data-act="'+op+'"]');
        el.scrollIntoView({block:'center'});
        const r=el.getBoundingClientRect();
        if(r.height<44 || document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==el)
          throw Error('개발 단추 터치 '+op);
        return el;
      };
      button('firstField').click();
      if(!GAME.S.world.fieldHorde) throw Error('첫 들판 입장');
      button('fieldHorde').click();button('firstField').click();
      if(GAME.S.world.fieldHorde) throw Error('끄기');
      button('fieldHorde').click();button('firstField').click();
      if(count===200) {
        const p=GAME.S.world.localActor,gold=p.gold;
        button('gearTest').click();
        if(p.gold!==gold+3000 || p.gearBag.length!==4 || Object.keys(DATA.KNIGHT_GEAR.materials).some(k=>p.inv[k]!==20)) throw Error('장비 시험 지급');
      }
      document.querySelector('#dev-panel [data-close]').click();
      const field=GAME.S.world.fieldHorde,p=GAME.S.p,g=field.groups[0];
      p.x=g.x;p.y=g.y;p.autoPot=true;
      for(const group of field.groups) {group.x=p.x;group.y=p.y;}
      for(const [i,m] of field.members.entries()) {
        const a=i*2.4,r=.24*Math.sqrt(i);
        m.x=p.x+Math.cos(a)*r;m.y=p.y+Math.sin(a)*r;
        if(i>=count) {m.dead=true;m.fell=-10;field.active--;}
        HordeTrial.index(field,m);
      }
      if(count===200) {
        const refresh=()=>dispatchEvent(new Event('resize'));
        refresh();
        const buttons=[...document.querySelectorAll('#field-skills button')];
        const other=[...document.querySelectorAll('#vpad,#vtoggle,#vbtns button,#hotbar button,#info-toggle,#quick-recall,#dev-open')];
        function inspect() {
          for(const b of buttons) {
            const r=b.getBoundingClientRect();
            if(r.width<44 || r.height<44 || r.left<0 || r.top<0 || r.right>innerWidth || r.bottom>innerHeight ||
               !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) throw Error('기술 터치 '+b.textContent);
            for(const e of [...buttons,...other]) {
              if(e===b || getComputedStyle(e).visibility!=='visible') continue;
              const t=e.getBoundingClientRect();
              if(t.width && t.height && r.left<t.right && r.right>t.left && r.top<t.bottom && r.bottom>t.top)
                throw Error('겹침 '+b.textContent+' / '+(e.id || e.textContent));
            }
          }
        }
        inspect();
        const padSwitch=document.getElementById('vtoggle');
        padSwitch.click();inspect();padSwitch.click();
        for(let i=0;i<3;i++) {buttons[0].click();GAME.draw();}
        inspect();
        buttons[1].click();buttons[3].click();GAME.draw();
        if(p.fieldWeapon!==2 || !p.fieldAutoSkills || !buttons[3].disabled) throw Error('들판 단추 동작');
        buttons[1].click();
        const town=DATA.FIELD1.spawn,old=[p.x,p.y];
        [p.x,p.y]=town;refresh();
        if(!document.querySelector('#field-skills').hidden) throw Error('마을 기술 노출');
        [p.x,p.y]=old;refresh();
      }
      const times=[];
      for(let i=0;i<150;i++) {
        const start=performance.now();
        GAME.update(.016);GAME.draw();
        times.push(performance.now()-start);
      }
      times.sort((a,b)=>a-b);
      if(field.active!==count || window.qaErrors.length) throw Error(JSON.stringify([field.active,window.qaErrors]));
      if(count===200) {
        GAME.newGame('archer');GAME.dispatch({type:'firstField'});dispatchEvent(new Event('resize'));
        if([...document.querySelectorAll('#field-skills [data-slot]')].some(b=>!b.disabled && !b.hidden))
          throw Error('궁수에게 기사 기술 노출');
        GAME.newGame('dual');GAME.dispatch({type:'firstField'});dispatchEvent(new Event('resize'));
        if(!document.getElementById('field-skills').hidden) throw Error('들판 무기 기술이 없는 쌍검사 단추 노출');
        GAME.newGame('knight');GAME.dispatch({type:'firstField'});
        GAME.dispatch({type:'fieldHordeToggle'});dispatchEvent(new Event('resize'));
        if(!document.getElementById('field-skills').hidden) throw Error('물량 끔 단추 노출');
        GAME.dispatch({type:'fieldHordeToggle'});
      }
      return {alive:field.active,medianMs:times[75],p95Ms:times[142]};
    },count);
    console.log(JSON.stringify([w,h,result]));
  }
  for(const [width,height] of [[844,390],[390,844]]) {
    view.setFrameSize($.NSMakeSize(width,height));spin(.1);
    const timing=page(function(){
      GAME.newGame('knight');GAME.resize();UI.update();
      document.getElementById('dev-open').click();
      const touch=op=>{
        const el=document.querySelector('[data-act="'+op+'"]');
        el.scrollIntoView({block:'center'});
        const r=el.getBoundingClientRect();
        if(r.height<44 || document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==el) throw Error(op);
        el.click();
      };
      touch('firstField');touch('fieldStageNext');
      touch('huntRecord');GAME.update(.05);GAME.draw();
      if(!GAME.S.world.localActor.showHunt) throw Error('기록 켜기');
      touch('huntReset');
      if(GAME.S.world.localActor.huntLog) throw Error('기록 지우기');
      touch('huntRecord');
      if(GAME.S.world.localActor.showHunt) throw Error('기록 끄기');
      const h=GAME.S.world.fieldHorde;
      // 순찰을 한 바퀴 돌아 네 방면을 모두 방문한다.
      const patrolSeen=new Set();
      for(let i=0;i<h.patrols.length;i++) {touch('fieldPatrol');GAME.draw();patrolSeen.add(h.visitName);}
      for(const dir of ['동','서','북','남']) if(!patrolSeen.has(dir+'쪽 순찰조')) throw Error('순찰조 단추 '+dir);
      const seen=new Set();
      for(let i=0;i<h.camps.length;i++) {
        touch('fieldCamp');GAME.draw();seen.add(h.visitName);
        if(i===1) {
          const camp=h.camps.find(c=>c.name===h.visitName),guard=h.byId.get(camp.sentryId);
          if(!guard) throw Error('방문한 전초 보초');
          GAME.update(.025);
          if(!(guard.warnUntil>GAME.S.t)) throw Error('보초 경고 시작');
          const ctx=document.querySelector('canvas').getContext('2d'),fill=ctx.fillRect;
          let warning=false;
          ctx.fillRect=function(...args) {
            if(this.fillStyle==='#fff1a6') warning=true;
            return fill.apply(this,args);
          };
          try { GAME.draw(); } finally { ctx.fillRect=fill; }
          if(!warning) throw Error('연노랑 보초 표시');
        }
        if(i<4 && h.visitName!==h.camps.find(c=>c.side===DATA.WORLD_REGIONS.basin.wideHorde.sectors[i].id).name) throw Error('군락 이동 '+h.visitName);
      }
      if(seen.size!==h.camps.length) throw Error('군락 순환 '+seen.size);
      touch('huntRecord');
      document.querySelector('#dev-panel [data-close]').click();
      const actor=GAME.S.world.localActor,stock=actor.inv.red;
      actor.inv.red=h.loop.low-1;UI.update();
      const recall=document.getElementById('quick-recall'),r=recall.getBoundingClientRect();
      if(recall.hidden || !recall.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        throw Error('보급 수량에서 귀환 터치');
      actor.inv.red=stock;UI.update();
      const p=GAME.S.p,camp=h.camps.find(c=>c.name==='남쪽 본거지'),g=h.groups.find(q=>q.strongholdId===camp.id && q.slots?.some(o=>o.shot || o.ranged)) || h.groups.find(q=>q.strongholdId===camp.id); /* v2.00 거점 소속 분대 */
      p.x=g.x;p.y=g.y;p.chain=false;h.refreshGroups(true);
      let aims=0;const times=[];
      for(let i=0;i<180;i++) {
        p.hp=p.maxhp;
        const start=performance.now();GAME.update(.025);GAME.draw();
        if(h.shots.some(s=>s.phase==='aim')) {aims++;times.push(performance.now()-start);}
      }
      if(!aims || qaErrors.length) throw Error('조준 화면 '+JSON.stringify(qaErrors));
      times.sort((a,b)=>a-b);return {aimFrames:aims,p95Ms:times[Math.floor(times.length*.95)]};
    });
    console.log(JSON.stringify([width,height,timing]));
  }
  return '완료';
}
