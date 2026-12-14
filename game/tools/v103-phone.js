// game/에서 osascript -l JavaScript tools/v103-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run() {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,800,360), '', 'v103');
  view.preferences.privateBrowsingEnabled = true;
  const setup = function () {
    window.qaErrors=[];
    const error=console.error.bind(console);
    console.error=(...args)=>{qaErrors.push(args.map(String).join(' ')); error(...args);};
    window.addEventListener('unhandledrejection', e=>qaErrors.push(String(e.reason)));
    window.addEventListener('error', e=>qaErrors.push(e.message+' '+e.lineno));
    window.requestAnimationFrame = fn => {
      if (fn.name==='pollController') window.pollPad=fn;
      return 0;
    };
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.qaPad?[qaPad]:[]});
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
  check(page(function(){
    const sample=document.createElement('canvas');sample.width=2;sample.height=1;
    const g=sample.getContext('2d');g.fillStyle='#d82119';g.fillRect(0,0,1,1);
    const sheet=PROLOGUE.enemySheet(sample),rgba=sheet.getContext('2d').getImageData(0,0,2,1).data;
    return sheet===PROLOGUE.enemySheet(sample) && rgba[0]===rgba[1] && rgba[1]===rgba[2] &&
      rgba[3]===255 && rgba[7]===0;
  }),'적 그림 회색조와 투명 픽셀');
  view.setFrameSize($.NSMakeSize(390,844));spin(.1);
  check(page(function(){
    const create=GAME.newGame;
    GAME.newGame=(cls,gender,opts)=>create(cls,gender,{...opts,legacyEscape:true});
    try{UI.start('knight',false,'male','human');}finally{GAME.newGame=create;}
    GAME.resize();
    const inspected=new Set(),el=id=>document.getElementById(id);
    let previousWave='';
    for(let i=0;i<16000 && GAME.S.world.horde;i++) {
      const w=GAME.S.world,h=w.horde,e=h.escape,p=w.localActor;
      const sig=[e.scene,e.supply,e.rack].join('/');
      if(!inspected.has(sig)) {
        GAME.draw();HordeControls.refresh(performance.now(),w,true);
        dispatchEvent(new Event('resize'));
        const rects=[];
        const controls=[el('vpad'),el('v-atk'),el('v-red'),...el('field-skills').children];
        for(const b of controls) {
          const key=b.dataset.slot!=null?'skill'+b.dataset.slot:b.dataset.key || (b.id==='v-red'?'potion':'move');
          const r=b.getBoundingClientRect();
          if(!!r.width!==GAME.escapeAllowed(e,key)) throw Error('해금 '+sig+' '+key);
          if(!r.width) continue;
          if(r.width<44 || r.height<44 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
             !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) ||
             rects.some(a=>r.left<a.right && a.left<r.right && r.top<a.bottom && a.top<r.bottom)) throw Error('터치 '+key+' '+sig);
          rects.push(r);
        }
        inspected.add(sig);
      }
      const obj=GAME.escapeObject(h),target=GAME.escapeTarget(p,w);
      if(obj && Math.hypot(p.x-obj.x,p.y-obj.y)<=2) {
        HordeControls.refresh(performance.now(),w,true);el('homeland-pill').click();
      } else if(h.active && target?.id) {
        GAME.dispatch({type:'move',directions:{w:false,s:false,a:false,d:false}});
        GAME.dispatch({type:'attack'});
        const wave=e.scene+'/'+h.waveIndex;
        if(e.rack && wave!==previousWave) {el('field-skills').children[0].click();previousWave=wave;}
        for(let slot=0;slot<3;slot++) GAME.dispatch({type:'fieldSkill',slot});
      } else if(target) {
        const dx=target.x-p.x,dy=target.y-p.y,v=dx+dy,u=dx-dy;
        GAME.dispatch({type:'move',directions:{w:v<-.15 && -v>Math.abs(u)*.42,s:v>.15 && v>Math.abs(u)*.42,
          a:u<-.15 && -u>Math.abs(v)*.42,d:u>.15 && u>Math.abs(v)*.42}});
      }
      if(p.hp<p.maxhp*.8) GAME.dispatch({type:'drink',kind:'red'});
      GAME.update(.05);
    }
    GAME.frameOnce(performance.now());
    return inspected.size===8 && GAME.S.world.localActor.prologue.act===3;
  }),'390×844 기사 여섯 장면 본편 단추와 지상 연결');
  for (const [w,h] of [[360,640],[568,320],[640,360],[844,390]]) {
    view.setFrameSize($.NSMakeSize(w,h));spin(.08);
    check(page(function(){
      const el=id=>document.getElementById(id);
      el('wrap').classList.remove('prison');el('select').classList.remove('hidden');
      const skip=el('skip-prologue');
      skip.scrollIntoView({block:'center'});
      const r=skip.getBoundingClientRect();
      return r.height>=44 && r.left>=0 && r.right<=innerWidth+1 &&
        r.top>=0 && r.bottom<=innerHeight+1 && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===skip;
    }),'프롤로그 건너뛰기 터치 '+w);
    check(page(function(){
      const el=id=>document.getElementById(id);
      el('skip-prologue').setAttribute('aria-pressed','false');
      const create=GAME.newGame;
      GAME.newGame=(cls,gender,opts)=>create(cls,gender,{...opts,legacyOpening:true});
      try { UI.start('knight',false,'male','human'); } finally {GAME.newGame=create;}
      GAME.resize();
      GAME.frameOnce(performance.now());
      window.dispatchEvent(new Event("resize"));
      const p=GAME.S.world.localActor, guide=el('guide-pill');
      const rect=id=>el(id).getBoundingClientRect();
      const visible=id=>rect(id).width>0 && getComputedStyle(el(id)).visibility==='visible';
      const r=guide.getBoundingClientRect();
      const clear=id=>{const b=rect(id);return r.right<=b.left || r.left>=b.right || r.bottom<=b.top || r.top>=b.bottom;};
      window.prisonHud=['hud','hotbar','hp','mp','vpad','v-atk','v-red','s-skill'].map(el);
      const ok=p.prologue.act===0 && !p.prologue.done && ['hud','hp','mp','bottom','vpad','v-atk','v-red','hotbar'].every(visible) &&
        ['hud','vpad','bottom','vbtns'].every(clear) && visible('guide-pill') && !visible('s-skill') &&
        r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && guide.scrollWidth<=guide.clientWidth+1;
      if (!ok) throw Error(JSON.stringify(['guide-pill','hud','vpad','bottom','vbtns','s-skill'].map(id=>[id,visible(id),clear(id),rect(id).toJSON()])));
      return ok;
    }),'감옥 안내 한 줄과 HUD '+w);
    check(page(function(){
      const el=id=>document.getElementById(id),p=GAME.S.p;
      const buttons=Array.from({length:16},()=>({pressed:false}));
      // The offscreen WebView reports hidden even when simulating a foreground controller.
      Object.defineProperty(document,'hidden',{configurable:true,value:false});
      window.qaPad={mapping:'standard',axes:[1,0],buttons};
      const x=p.x;pollPad();GAME.update(.05);
      qaPad.axes=[0,0];buttons[3].pressed=true;pollPad();
      if (p.x<=x || p.prologue.focus!=='bottle') throw Error('패드 이동·조사 '+JSON.stringify([x,p.x,p.prologue.focus,el('select').className,document.querySelector('dialog[open],#shop:not(.hidden)')?.id,GAME.padKeys]));
      for(let i=0;i<60 && !p.prologue.bottle;i++) GAME.update(.05);
      buttons[3].pressed=false;buttons[1].pressed=true;pollPad();
      delete window.qaPad;pollPad();delete document.hidden;
      if (!p.prologue.drank) throw Error('패드 음용 '+JSON.stringify([p.hp,p.maxhp,p.prologue.focus,p.prologue.bottle,p.inv.red]));
      PROLOGUE.reset(p,1);
      GAME.frameOnce(performance.now());
      window.dispatchEvent(new Event('resize'));
      const right=el('v-skill2');
      if (right.disabled || right.getBoundingClientRect().width<44 || right.querySelector('small').textContent!=='Q') return false;
      const skill=el('s-skill').getBoundingClientRect();
      if (skill.width<44 || skill.height<44) return false;
      PROLOGUE.reset(p,3);p.prologue.cart={red:4};GAME.frameOnce(performance.now());
      const more=el('commands-toggle');
      if (more.getBoundingClientRect().width<44) return false;
      more.click();
      const supply=el('s-cart'),visible=supply.getBoundingClientRect().width>0;
      supply.click();
      const panel=el('cart-supply'),open=panel.open;
      panel.close();
      if (more.getAttribute('aria-expanded')==='true') more.click();
      return visible && open;
    }),'스킬과 마차 보급 단추 해금 '+w);
    check(page(function(){
      const el=id=>document.getElementById(id),skip=el('skip-prologue');
      skip.click();UI.start('knight',false,'male','human');GAME.frameOnce(performance.now());
      return prisonHud.every(node=>el(node.id)===node) && GAME.S.world.localActor.prologue.done && GAME.mapRegion===1 && GAME.S.stage===2 && HordeTrial.twoActive(GAME.S.p,GAME.S.world) &&
        !el('wrap').classList.contains('prison') && qaErrors.length===0;
    }),'선택 화면 건너뛰기와 넓은 들판 '+w);
  }
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>', '<head><script>('+setup+')()</script>'),url);
  spin(.2);
  for (let i=0;i<100 && !evaluate('return !!window.UI && document.readyState==="complete"');i++) spin(.1);
  // 빈 저장의 시작 화면, 복사 차단, 파일 선택 뒤 복구를 폰 크기 WebKit에서 확인한다.
  view.setFrameSize($.NSMakeSize(360,640));
  check(page(function () {
    const get = id => document.getElementById(id);
    get('backup-start').click();
    const buttons = Array.from(get('backup-dialog').querySelectorAll('button')).filter(b=>!b.hidden);
    const empty = get('backup-dialog').open && get('backup-copy').disabled && !get('backup-load').disabled;
    const tall = buttons.concat(get('backup-start')).every(b=>b.getBoundingClientRect().height>=44);
    get('backup-close').click();
    UI.start('knight');
    GAME.S.p.gold = 126;
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(Error())}});
    get('backup-open').click();
    get('backup-copy').click();
    return empty && tall;
  }), '빈 저장 시작 화면과 백업 단추 높이');
  spin(.05);
  check(page(function () {
    const get = id => document.getElementById(id), box = get('backup-text');
    if (!box.value.startsWith('RP1:') || box.selectionStart!==0 || box.selectionEnd!==box.value.length) return false;
    get('backup-mark').click();
    const file = new File([box.value],'백업.txt',{type:'text/plain'});
    Object.defineProperty(get('backup-file'),'files',{configurable:true,value:[file]});
    box.value = '';
    GAME.S.p.gold = 200;
    get('backup-file').onchange();
    return !!GAME.readSave().backupAt;
  }), '클립보드 차단 시 전체 선택과 수동 보관');
  spin(.1);
  check(page(function () {
    const get = id => document.getElementById(id);
    get('backup-load').click();
    if (get('backup-dialog').open || GAME.S.p.gold!==126) return false;
    get('backup-open').click();
    get('backup-undo').click();
    delete navigator.clipboard;
    return !get('backup-dialog').open && GAME.S.p.gold===200;
  }), '파일로 이어하기와 되돌리기');
  check(page(function () {
    const get=id=>document.getElementById(id);
    UI.start('knight'); UI.update();
    if (get('guide-pill').hidden || get('guide-skip').getBoundingClientRect().height<44) return false;
    get('guide-skip').click();
    UI.start('knight'); UI.update();
    const skipped=get('guide-pill').hidden && !GAME.S.p.guide && localStorage.getItem('rp_guide_skip')==='1';
    localStorage.removeItem('rp_guide_skip');
    return skipped;
  }), '건너뛰기와 새 판에서 유지');
  const furnishURL=$.NSURL.fileURLWithPath(root+'/tools/v168-interior-furnish.js');
  const furnishSource=$.NSString.stringWithContentsOfURLEncodingError(furnishURL,$.NSUTF8StringEncoding,null).js;
  Function(furnishSource+'\nreturn checkInteriorPhone;')()(page,measure,view,spin,check,overlap);
  for (const [w,h] of [[360,640],[568,320],[640,360],[844,390]]) {
    view.setFrameSize($.NSMakeSize(w,h));spin(.15);
    check(page(function(){
      dispatchEvent(new Event('resize'));
      const ok=GAME.dispatch({type:'enterInterior',actorId:'local',id:'shop'});
      GAME.frameOnce(performance.now());UI.update();return ok;
    }),'실내 진입 '+w);
    const panels=page(measure).panels, exit=panels['homeland-pill'];
    check(exit && exit[3]>=44,'실내 출구 높이 '+w);
    for (const [id,rect] of Object.entries(panels)) if(id!=='homeland-pill') check(!overlap(exit,rect),'실내 출구 겹침 '+w+' '+id);
    check(page(function(){
      const sg=GAME.startSiege([['ogre',118,96]],{side:'east'});
      GAME.draw();UI.update();return !!sg && document.getElementById('homeland-pill').textContent.includes('성문 방어전');
    }),'실내 경보 '+w);
    const alarmPanels=page(measure).panels, alarmExit=alarmPanels['homeland-pill'];
    check(alarmExit[0]>=0 && alarmExit[0]+alarmExit[2]<=w,'경보 가로 폭 '+w);
    for (const [id,rect] of Object.entries(alarmPanels)) if(id!=='homeland-pill') check(!overlap(alarmExit,rect),'실내 경보 겹침 '+w+' '+id);
    click('homeland-pill');
    check(page(function(){GAME.endSiege('retreat',GAME.S.sieges[0]);return !GAME.S.interior;}),'실내 출구 탭 '+w);
  }
  page(function () {
    UI.start('knight');
    GAME.exitTown(true);
    const p=GAME.S.p, foe=GAME.S.mons.find(m=>!m.dead);
    p.inv.red=12; p.x=foe.x+1; p.y=foe.y; p.target=foe;
    const fill=CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h) {
      if (this.canvas.id==='view' && this.fillStyle==='#120b18' && w>100 && h>24) window.qaBoss=[x,y,w,h];
      return fill.apply(this,arguments);
    };
  });
  function measure() {
    const panels = {}, buttons = {}, visible = {};
    const rect = el => {
      const r = el.getBoundingClientRect();
      return r.width && r.height && getComputedStyle(el).visibility === 'visible'
        ? [r.x, r.y, r.width, r.height] : null;
    };
    for (const id of ['hud','dungeon-floor','info','log','bottom','phone-commands','feel-btn',
                      'guide-pill','quick-recall','well-quick','homeland-pill','act-banner','vpad','vtoggle','v-orange','v-red','v-atk','v-banner','v-escort','v-skill2']) {
      const el = document.getElementById(id), r = rect(el);
      if (r && !el.parentElement.closest('#phone-commands')) panels[id] = r;
    }
    for (const el of document.querySelectorAll('#gate-nav > button')) {
      const r=rect(el);
      if (r) panels['gate-'+el.dataset.side]=r;
    }
    if (window.qaBoss) panels.boss = qaBoss;
    const selector = '#hud button,#info :is(button,summary),#hotbar button,#phone-commands button,#vbtns button,#vtoggle,#guide-skip,#quick-recall,#well-quick,#gate-nav > button';
    for (const el of document.querySelectorAll(selector)) {
      const r = rect(el);
      if (!r) continue;
      const id = el.id || el.dataset.flag || el.textContent.trim();
      buttons[id] = r;
      // 스크롤 목록은 보이는 부분끼리 비교하고 단추 높이는 원래 상자에서 잰다.
      let [left, top, width, height] = r, right=left+width, bottom=top+height;
      for (let p=el.parentElement; p; p=p.parentElement) {
        if (getComputedStyle(p).overflowY !== 'auto') continue;
        const clip = p.getBoundingClientRect();
        left=Math.max(left,clip.left); right=Math.min(right,clip.right);
        top=Math.max(top,clip.top); bottom=Math.min(bottom,clip.bottom);
      }
      if (left<right && top<bottom) visible[id] = [left,top,right-left,bottom-top];
    }
    return { panels, buttons, visible };
  }

  function check(ok, message) { if (!ok) throw Error(message); }
  function overlap(a, b) {
    return a[0] < b[0]+b[2] && b[0] < a[0]+a[2] && a[1] < b[1]+b[3] && b[1] < a[1]+a[3];
  }
  function disjoint(rects, label) {
    const entries = Object.entries(rects);
    entries.forEach(([id, a], i) => {
      for (const [other, b] of entries.slice(i+1)) {
        check(!overlap(a, b), label+' 겹침 '+id+' / '+other);
      }
    });
  }
  // v1.02에서 잰 PC 좌표. 두 해상도에서 가운데·오른쪽·아래 기준점도 검사한다.
  function checkDesktop({panels, buttons}, w, h, pad) {
    const expected = {
      hud:[10,10,262,87], info:[w-154,10,144,290.5], bottom:[w/2-335,h-94,670,86],
      'feel-btn':[w/2-33.5,8,67,35], vtoggle:[18,h-(pad?314:138),44,30]
    };
    if (pad) Object.assign(expected, {
      vpad:[18,h-276,168,168], 'v-red':[w-216,h-278,86,86], 'v-atk':[w-122,h-212,104,104],
      'v-skill2':[w-129,h-270,44,46], 'v-banner':[w-84,h-277,62,54]
    });
    const slots = [['red',393,46],['orange',444,46],['blue',494,46],['green',545,46],
      ['brave',596,46],['skill',646,55],['skill2',707,55],['atk',767,42],['chain',815,42],
      ['auto',862,42],['shop',910,42],['raid',957,42],['recall',1005,42]];
    for (const [name,x,width] of slots) expected['s-'+name] = [x+(w-1440)/2,h-87,width,56];
    for (const [id, box] of Object.entries(expected)) {
      const actual = buttons[id] || panels[id];
      check(actual && actual.every((n,i)=>Math.abs(n-box[i])<=1), 'PC 배치 '+w+' '+id+' '+actual);
    }
    check(!buttons['commands-toggle'] && !buttons['info-toggle'], 'PC에 폰 단추 표시');
    if (panels.boss) {
      for (const [id, box] of Object.entries(panels)) {
        if (id !== 'boss') check(!overlap(box, panels.boss), 'PC 보스 띠 / '+id);
      }
    }
  }
  function checkPhone(snapshot, w, h, pad, label) {
    const {panels, buttons} = snapshot;
    disjoint(panels, label);
    for (const [id, r] of Object.entries(panels)) {
      check(r[0]>=0 && r[1]>=0 && r[0]+r[2]<=w+0.1 && r[1]+r[3]<=h+0.1, label+' 화면 밖 '+id);
    }
    disjoint(snapshot.visible, label);
    for (const [id,r] of Object.entries(buttons)) check(r[3]>=44, label+' 44px 미만 '+id+' '+r[3]);
    const red = pad?'v-red':'s-red';
    check(buttons[red]?.[2]>=52 && buttons[red][3]>=52 && !buttons[pad?'s-red':'v-red'], label+' 빨간 물약');
    const area = Object.values(panels).reduce((sum,r)=>sum+r[2]*r[3],0);
    const percent = area*100/(w*h);
    check(percent<=40, label+' 가림 '+percent.toFixed(1)+'%');
    return percent.toFixed(1);
  }
  function click(id) { page(function(id){document.getElementById(id).click();},id); }
  function reachable(selector) {
    return page(function(selector) {
      const el = document.querySelector(selector);
      el.scrollIntoView({block:'nearest',inline:'nearest'});
      const r = el.getBoundingClientRect();
      return r.height >= 44 && el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
    }, selector);
  }
  function checkPotionInput(pad,kind) {
    const calls = page(function(pad,kind) {
      const calls = [], el = document.getElementById((pad ? 'v-' : 's-')+kind);
      const dispatch = GAME.dispatch;
      try {
        GAME.dispatch = action => {
          if (action.type==='drink' && action.actorId===GAME.S.localId && action.kind===kind)
            calls.push(action.phase==='press' ? action.kind : action.phase==='release' ? null : action.phase);
          return dispatch(action);
        };
        for (const type of ['pointerdown','pointerup']) {
          el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:1,pointerType:'touch'}));
        }
      } finally { GAME.dispatch = dispatch; }
      return calls;
    },pad,kind);
    check(JSON.stringify(calls)===JSON.stringify([kind,null]), '빨간 물약 누르기·떼기 '+JSON.stringify(calls));
  }

  for (const scene of ['field','boss']) {
    if (scene==='boss') page(function () {
      GAME.unlockStage(2,true);
      GAME.S.p.dungeons={cave:{generation:DUNGEON.version,run:1,rest:DUNGEON.definitions.cave.floors,floors:{}}};
      GAME.enterCave('cave');
      GAME.S.cave.fight.age=2;
    });
    for (const [w,h] of [[390,844],[1280,800],[640,360],[800,360],[844,390],[360,640],[568,320],[900,600],[1024,520],[1440,800],[1920,1080]]) {
      view.setFrameSize($.NSMakeSize(w,h));
      page(function(){dispatchEvent(new Event('resize'));});
      spin(.3);
      page(function(){window.qaBoss=null; GAME.frameOnce(performance.now());});
      if (scene==='boss' && w===360) check(page(function(){
        const m=GAME.S.cave.fight.m, old={d:m.d,max:m.max,hp:m.hp};
        const seen={}, proto=CanvasRenderingContext2D.prototype, original=proto.fillText;
        try {
          m.d={...m.d,name:'용광로 감독관 강철손'};m.max=35600;m.hp=10800;
          proto.fillText=function(label,x,y) {
            if (this.canvas.id==='view' && (label===m.d.name || label==='분노' || String(label).includes('35,600'))) {
              const width=this.measureText(label).width;
              const left=this.textAlign==='right'?x-width:this.textAlign==='center'?x-width/2:x;
              seen[label]=[left,y-6,width,12];
            }
            return original.apply(this,arguments);
          };
          GAME.draw();
          const name=seen[m.d.name],badge=seen['분노'],hp=Object.entries(seen).find(([k])=>k.includes('35,600'))?.[1];
          return name && badge && hp && name[0]+name[2]<badge[0] &&
            (badge[1]+badge[3]<=hp[1] || badge[0]+badge[2]<hp[0]);
        } finally {Object.assign(m,old);proto.fillText=original;}
      }), '360px 긴 이름·분노·5자리 체력');
      for (const pad of [false,true]) {
        page(function(pad){
          if ((getComputedStyle(document.getElementById('vpad')).display!=='none')!==pad) document.getElementById('vtoggle').click();
        },pad);
        const label = scene+' '+w+'×'+h+' '+(pad?'패드 켬':'패드 끔');
        const snapshot = page(measure);
        check(!!snapshot.panels.boss === (scene==='boss'), label+' 보스 그리기');
        check(!!snapshot.panels.vpad === pad, label+' 이동 패드');
        if (w>900 && h>520) {
          checkDesktop(snapshot,w,h,pad);
        } else {
          const ratio = checkPhone(snapshot,w,h,pad,label);
          if (scene==='field') {
            check(snapshot.panels['guide-pill'] && snapshot.buttons['quick-recall'],label+' 행동 띠와 귀환 노출');
            check(reachable('#guide-skip') && reachable('#quick-recall'),label+' 행동 띠와 귀환 터치');
          }
          if (pad) check(snapshot.buttons['v-orange'].slice(2).every(n=>n===56),label+' 주황 56px');
          for (const [toggle,sample] of [['info-toggle','skills-open'],['commands-toggle','s-chain']]) {
            check(!snapshot.buttons[sample], label+' 기본 접힘 '+sample);
            click(toggle);
            const opened=page(measure);
            check(opened.buttons[sample], label+' 펼치기 '+sample);
            checkPhone(opened,w,h,pad,label+' '+toggle);
            const targets = toggle==='info-toggle'
              ? ['#skills-open','#world-open','#gfx-settings summary','#field-minimap']
              : ['#s-chain','#s-auto','#s-shop','#s-raid','#s-recall','#feel-btn'];
            for (const target of targets) check(reachable(target),label+' 터치 '+target);
            if (toggle==='info-toggle') {
              page(function(){document.querySelector('#gfx-settings summary').click();});
              for (const sel of ['[data-sfx-vol="0"]','[data-sfx-vol="0.35"]','[data-sfx-vol="0.7"]','[data-sfx-vol="1"]','[data-sfx-flag="env"]','[data-sfx-flag="ui"]']) check(reachable(sel),label+' 소리 '+sel);
              page(function(){document.getElementById('save-tools').open=false;});
              check(!page(measure).visible['backup-open'],label+' 접힌 백업');
              check(reachable('#save-tools summary'),label+' 백업 펼치기');
              page(function(){document.querySelector('#save-tools summary').click();});
              check(reachable('#backup-open'),label+' 저장 백업 단추');
              check(reachable('[data-flag="tilt"]'),label+' 연출 마지막 단추');
            }
            click(toggle);
          }
          check(reachable(pad?'#v-red':'#s-red'),label+' 빨간 물약 터치');
          checkPotionInput(pad,'red');
          if (pad) { check(reachable('#v-orange'),label+' 주황 터치'); checkPotionInput(true,'orange'); }
          if (scene==='boss' && w===640 && pad) {
            // 동행·보급·깃발이 함께 보일 때의 추가 줄도 실제 단추로 검사한다.
            const previous=page(function() {
              return ['v-escort','s-escort','s-cart','s-behavior','s-banner'].map(id=>{
                const el=document.getElementById(id), hidden=el.hidden;
                el.hidden=false;
                return [id,hidden];
              });
            });
            click('commands-toggle');
            checkPhone(page(measure),w,h,pad,label+' 동행');
            for (const id of ['s-escort','s-cart','s-behavior','s-banner']) check(reachable('#'+id),label+' '+id);
            click('commands-toggle');
            click('commands-toggle');
            click('feel-btn');
            const feel = page(function(){
              const r=document.getElementById('feel-panel').getBoundingClientRect();
              return [r.x,r.y,r.width,r.height];
            });
            check(feel[3]>0 && !overlap(feel,snapshot.panels.boss),label+' 손맛 조절 창');
            page(function(){GAME.feelToggle();});
            page(function(items){for (const [id,hidden] of items) document.getElementById(id).hidden=hidden;},previous);
          }
          console.log(label+' 가림 '+ratio+'%');
        }
      }
    }
  }
  page(function(){
    GAME.exitCave(); GAME.S.p.inv.red=10; GAME.S.p.x=DATA.FIELD1.town.x1+6; GAME.S.p.y=96;
  });
  for (const [w,h] of [[640,360],[800,360],[844,390],[568,320]]) {
    view.setFrameSize($.NSMakeSize(w,h));
    page(function(){dispatchEvent(new Event('resize'));});
    spin(.15);
    for (const pad of [true,false]) {
      page(function(pad){
        if ((getComputedStyle(document.getElementById('vpad')).display!=='none')!==pad) document.getElementById('vtoggle').click();
        window.qaBoss=null; UI.update(); GAME.frameOnce(performance.now());
      },pad);
      const snap=page(measure), label='Stage 2 '+w+'×'+h+' 패드 '+pad;
      check(snap.panels['quick-recall'] && snap.panels['gate-east'],label+' 귀환·성문 동시 노출');
      checkPhone(snap,w,h,pad,label);
    }
  }
  // v1.14 실제 터치 핸들러로 단타·교대와 두 손가락 홀드 해제를 확인한다.
  const used=page(function(){
    GAME.newGame('knight'); GAME.exitTown(true);
    const p=GAME.S.p;
    Object.assign(p,{hp:1,maxhp:1000,autoPot:false});
    p.inv.red=p.inv.orange=10;
    function touch(id,type,finger) {
      document.getElementById(id).dispatchEvent(new PointerEvent(type,
        {bubbles:true,cancelable:true,pointerId:finger,pointerType:'touch'}));
    }
    function tick(n) { for(let i=0;i<n;i++) GAME.update(.01); }
    touch('s-orange','pointerdown',1); touch('s-orange','pointerup',1);
    touch('s-red','pointerdown',2); touch('s-red','pointerup',2);
    const counts=[p.potsUsed];
    tick(20); touch('v-red','pointerdown',2); counts.push(p.potsUsed);
    tick(26); counts.push(p.potsUsed);
    touch('s-orange','pointerdown',1); touch('v-red','pointerup',2);
    tick(39); counts.push(p.potsUsed);
    tick(1); counts.push(p.potsUsed);
    touch('s-orange','pointercancel',1); tick(40); counts.push(p.potsUsed);
    return counts;
  });
  check(JSON.stringify(used)==='[1,2,3,3,4,4]','터치 단타·교대·홀드 '+used);
  view.setFrameSize($.NSMakeSize(360,640));
  page(function(){
    dispatchEvent(new Event('resize')); GAME.newGame('knight');
    const spot=GAME.townSpots()[0], p=GAME.S.p;
    Object.assign(p,{x:spot.x,y:spot.y,gold:1000});
    GAME.depotOf().red=12; UI.update();
  });
  page(function(){
    if (getComputedStyle(document.getElementById('vpad')).display==='none') document.getElementById('vtoggle').click();
    window.qaBoss=null; GAME.frameOnce(performance.now());
  });
  check(page(function(){
    const p=GAME.S.world.localActor, before=[p.x,p.y], time=GAME.S.t;
    [p.x,p.y]=DATA.FIELD1.spawn;
    UI.update();
    const visible=!document.getElementById('well-quick').hidden && GAME.S.t===time;
    [p.x,p.y]=before; UI.update(); return visible;
  }), '귀환 좌표 도착 프레임 쾌속 보충');
  disjoint(page(measure).panels,'360×640 창고 앞');
  check(reachable('#well-quick'),'창고 앞 쾌속 보충 터치');
  const depotResult=page(function(){
    const p=GAME.S.p, before=p.inv.red;
    document.getElementById('well-quick').click();
    const free=p.inv.red-before===12 && p.gold===1000;
    const door=GAME.wellDoor();
    p.x=door.x; p.y=door.y; GAME.interact();
    const box=document.getElementById('depot-box');
    const opened=document.getElementById('pane-depot').classList.contains('active');
    const tall=Array.from(box.querySelectorAll('label,button')).every(el=>el.getBoundingClientRect().height>=40);
    box.querySelector('[data-depot="autoBuy"]').click();
    box.querySelector('[data-depot="buy"]').click();
    return free && opened && tall && !p.well.autoBuy && p.gold<1000 && !GAME.bagSpace('red','slow');
  });
  check(depotResult,'우물 E · 보충 단추 크기 · 자동 구매 설정 · 부족분 결제');
  check(page(function(){
    const el=id=>document.getElementById(id);
    localStorage.setItem('red-potion-unlocks-v1',JSON.stringify({races:{dwarf:true}}));
    GAME.newGame('peddler','male',{race:'dwarf'});
    const p=GAME.S.p;
    [p.x,p.y]=DATA.HOMELANDS.anvil_ledge.npcs.supply.at;
    GAME.interact();
    if (!el('pane-depot').classList.contains('active') || el('depot-box').querySelector('[data-depot="upgrade"]') ||
        !el('depot-box').textContent.includes('본성 붉은샘 우물에서 승급 가능')) return false;
    UI.toggleShop(); p.depot.red=p.depot.orange=0; UI.toggleShop();
    if (!el('pane-shop').classList.contains('active')) return false;
    UI.toggleShop(); UI.openStages();
    if (el('tower-card').getBoundingClientRect().height) return false;
    UI.toggleStages(); GAME.newGame('knight'); UI.openStages();
    return el('tower-card').getBoundingClientRect().height>0;
  }),'고향 보급대·빈 창고와 상점·본성 탑 복귀');
  check(page(function(){
    GAME.newGame('knight');
    Object.assign(GAME.S.p.regions.swamp,{open:true,arrived:true,campFound:true});
    const entered=GAME.takeCoach('swamp');
    const keys=['tiles/swamp_mud_0','tiles/plank_road_1','tiles/swamp_reed_edge_2','props/swamp_purify_pot_lit','props/swamp_purify_pot_sealed','props/swamp_willow_0','props/swamp_sunken_mouth','props/swamp_mud_vent_0','props/swamp_sluice_pillar'];
    keys.forEach(k=>PIXEL_ENV.lookup(k));
    PIXEL_ENV.whenReady().then(()=>window.swampArtReady=true);
    return entered;
  }),'장대 야영지 이동');
  for(let i=0;i<100 && !evaluate('return !!window.swampArtReady');i++) spin(.1);
  check(page(function(){
    const land=DATA.WORLD_REGIONS.swamp,p=GAME.S.p;
    for (const at of [land.camp,...land.meadow.nests.map(n=>n.at),land.partyHunt.at]) {
      [p.x,p.y]=at; GAME.draw();
    }
    return ['tiles/swamp_mud_0','tiles/plank_road_1','tiles/swamp_reed_edge_2','props/swamp_purify_pot_lit','props/swamp_purify_pot_sealed','props/swamp_willow_0','props/swamp_sunken_mouth','props/swamp_mud_vent_0','props/swamp_sluice_pillar'].every(k=>PIXEL_ENV.has(k));
  }),'안개 늪 폴백 타일·구조물 렌더');
  check(page(function(){
    const p=GAME.S.p;[p.x,p.y]=DATA.SWAMP_MAW.gate;GAME.update(.05);GAME.draw();
    if (!GAME.S.steppeFight || !DIR8.has('swampMaw','idle')) return false;
    GAME.newGame('knight');
    Object.assign(GAME.S.p.regions.swamp,{open:true,arrived:true,campFound:true});
    GAME.takeCoach('swamp');
    if (!GAME.enterCave('sunken')) return false;
    GAME.draw();return GAME.S.cave.floor===1;
  }),'늪아귀와 수문 폴백 렌더');
  const errors = page(function(){return qaErrors;});
  check(!errors.length, errors.join(' / '));
  view.setFrameSize($.NSMakeSize(360,640));
  check(page(function(){
    dispatchEvent(new Event('resize')); UI.start('knight');
    const p=GAME.S.p, stages=document.getElementById('stages');
    document.getElementById('stages-close').click();
    for (const id of ['steppe','waste','taiga','swamp']) {
      Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
      if (!GAME.takeCoach(id)) throw Error(id+' 역마차');
      dispatchEvent(new KeyboardEvent('keydown',{key:'r'})); UI.update();
      if (stages.classList.contains('hidden') || !document.getElementById('tower-card').hidden) throw Error(id+' R 창 '+[stages.className,GAME.mapRegion,p.x,p.y,qaErrors]);
      dispatchEvent(new KeyboardEvent('keydown',{key:'r'}));
      if (!GAME.takeCoach('basin')) throw Error(id+' 본성 복귀');
    }
    (p.homelands ||= {}).frost_bough={id:'frost_bough',visited:true,done:true};
    if (!GAME.takeCoachHomeland('frost_bough')) throw Error('서리솔 역마차');
    dispatchEvent(new KeyboardEvent('keydown',{key:'r'}));
    UI.update();
    if (stages.classList.contains('hidden') || document.getElementById('stage-title').textContent!==DATA.HOMELANDS.frost_bough.name)
      throw Error('고향 R 창 유지');
    dispatchEvent(new KeyboardEvent('keydown',{key:'r'}));
    if (!GAME.takeCoach('basin')) throw Error('고향에서 본성 복귀');
    UI.openShop('alchemy');
    const buttons=[...document.querySelectorAll('#pane-alchemy .alc-section > button')];
    return buttons.length===6 && buttons.every(b=>parseFloat(getComputedStyle(b).minHeight)>=44 &&
      parseFloat(getComputedStyle(b).marginTop)>0);
  }), '야영지 네 곳과 고향 R 창 유지·연금술 여섯 단추');
  view.setFrameSize($.NSMakeSize(390,844));spin(.1);
  check(page(function(){
    GAME.newGame('knight');UI.update();UI.openShop('forge');
    const p=GAME.S.world.localActor;
    function inspect(selector) {
      const buttons=[...document.querySelectorAll(selector)];
      if(!buttons.length) throw Error('장비 단추 누락 '+selector);
      for(const b of buttons) {
        b.scrollIntoView({block:'center'});
        const r=b.getBoundingClientRect(),target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if(r.width<44 || r.height<44 || r.left<0 || r.right>391 || !b.contains(target))
          throw Error('장비 단추 가림 '+b.textContent+' '+[r.x,r.y,r.width,r.height,target?.id]);
      }
    }
    const kit=(op,key)=>document.querySelector('#forge [data-kit="'+op+'"][data-key="'+key+'"]');
    document.getElementById('shop-close').click();
    document.getElementById('commands-toggle').click();
    inspect('#kit-open');document.getElementById('kit-open').click();
    document.querySelector('#kit-items [data-kit="pick"]').click();inspect('#kit-panel button');
    document.getElementById('kit-close').click();
    UI.openShop('forge');kit('tab','bag').click();kit('pick',p.gear.weapon.id).click();
    inspect('#forge button');
    kit('tab','craft').click();inspect('#forge button');
    return document.querySelectorAll('#forge [data-kit="craft"]').length===11 && document.querySelector('#forge').textContent.includes('부족');
  }),'390×844 장비 네 칸·가방·제작 11종 터치');
  const demoUrl=$.NSURL.URLWithStringRelativeToURL('?demo=1',url).absoluteURL;
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>', '<head><script>('+setup+')()</script>'),demoUrl);
  for (let i=0;i<100 && !evaluate('return !!window.GAME && GAME.isDemo() && document.readyState==="complete"');i++) spin(.1);
  check(page(function(){
    const el=id=>document.getElementById(id);
    if (!GAME.isDemo() || el('pick-options').dataset.step!=='성별') return false;
    const cards=Array.from(el('classes').children);
    if (cards.filter(b=>!b.disabled).length!==4 || cards.filter(b=>b.disabled).length!==6) return false;
    UI.start('knight');
    const p=GAME.S.p;
    p.bld.smithy=p.bld.bench=2; p.gear.weapon.lv=5; p.mats.weapon=10;
    UI.openShop('forge');
    el('forge').querySelector('[data-key="enh"]').click();
    if (!el('forge').querySelector('[data-enh="weapon"]').disabled ||
        !el('forge').textContent.includes('데모 최대 단계(+5) · 정식판에서 +12 개방') ||
        !el('alc-cap-banner').textContent.includes('데모에서는 최대 2단계까지 강화 가능 · 정식판에서 3단계 이상 개방')) return false;
    UI.toggleShop(); p.demoCleared=true;
    GAME.S.t=65; GAME.S.hero.parries=7; UI.openDemoEnd();
    el('demo-wishlist').click();
    return el('demo-sheet').open && el('demo-store-status').textContent.includes('곧 공개') &&
      !el('demo-wishlist').hasAttribute('href') && el('demo-receipt').textContent.includes('1분 5초') &&
      el('demo-receipt').textContent.includes('받아넘기기7회');
  }),'데모 선택과 영수증');
  for (const [w,h] of [[360,640],[568,320],[844,390]]) {
    view.setFrameSize($.NSMakeSize(w,h)); spin(.05);
    for (const id of ['demo-wishlist','demo-backup','demo-return','demo-new']) {
      check(reachable('#'+id),'데모 끝 화면 터치 '+id);
      check(page(function(id,w,h){
        const r=document.getElementById(id).getBoundingClientRect();
        return r.height>=(id==='demo-wishlist'?52:44) && r.left>=0 && r.right<=w+1 && r.top>=0 && r.bottom<=h+1;
      },id,w,h),'데모 끝 화면 잘림 '+id);
    }
  }
  click('demo-return'); page(function(){UI.update();});
  check(reachable('#demo-reopen'),'더보기 없이 완주 기록 터치');
  click('demo-reopen');
  check(page(function(){return document.getElementById('demo-sheet').open;}),'완주 기록 재열람');
  check(page(function(){return qaErrors.length===0;}),'전체 장면 콘솔 오류');
  return 'v103-phone 통과';
}
