// game/에서 osascript -l JavaScript tools/v203a-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function phone(width,height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,width,height), '', 'monsters203a'+width);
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

  const ids=['quillboar','wraithCaster','gobDrummer','orcShield','graveGiant','soulJar','orcHorn','venomSlime','silverWolf','scrapGob','paleGhoul'];
  for(const style of ['old','new','3d']){
    page(value=>DIR8.setStyle(value),style);
    let missing=[];
    for(let i=0;i<120;i++){
      missing=page(kinds=>kinds.filter(k=>!DIR8.frameInfo(k,'idle',0,0)?.image?.width),ids);
      if(!missing.length)break;
      spin(.08);
    }
    if(missing.length)throw Error(style+' 시트 '+missing);
  }
  page(()=>{
    DIR8.setStyle('old');
    localStorage.setItem('rp_guide_skip','1');UI.start('knight',false,'male','human');
    GAME.newGame('knight',null,{seed:203,defaultField:true});
    GAME.dispatch({type:'firstField'});GAME.dispatch({type:'fieldStageNext'});
    const w=GAME.S.world,h=w.fieldHorde,p=w.localActor;
    const fail=msg=>{throw Error(msg);};
    if(GAME.fieldView!==1.25)fail('들판 배율 '+GAME.fieldView);
    const unit=DIR8.UNITS.goblin;
    const forms=new Set(),tones=new Set(),sizes=new Set();
    const test=()=>{for(let i=0;i<180;i++){
      const mob={kind:'goblin',id:'coat-test-'+i},look=DIR8.costume(mob,mob.kind);
      const copy=DIR8.costume({...mob},mob.kind);
      if(copy.art!==look.art||copy.scale!==look.scale||copy.tone!==look.tone)fail('ID 재현');
      forms.add(look.art);tones.add(look.tone);sizes.add(look.scale);
    }};
    // 방어구 B·C 시트가 실제로 등록된 뒤(2026-12-09)에는 처음부터 그 수만큼 차림이 나온다.
    const shipped=['B','C','D'].filter(k=>DIR8.UNITS['goblin'+k]).map(k=>[k,DIR8.UNITS['goblin'+k]]);
    test();if(forms.size!==1+shipped.length || tones.size!==3 || sizes.size!==3)fail('기본 차림');
    // Stand-ins verify automatic discovery without shipping or editing a sheet.
    DIR8.UNITS.goblinB=DIR8.UNITS.goblinC=unit;
    try{test();if(forms.size!==1+Math.max(2,shipped.length))fail('방어구 시트 선택');}
    finally{delete DIR8.UNITS.goblinB;delete DIR8.UNITS.goblinC;for(const [k,u] of shipped)DIR8.UNITS['goblin'+k]=u;}
    if(DIR8.costume({id:'leader',elite:true},'goblin'))fail('우두머리 차림');
    document.querySelector('#dev-open').click();
    for(const op of ['monster','variant','formation']){
      const b=document.querySelector('[data-act="monsterTest/'+op+'"]');b.scrollIntoView({block:'center'});
      const r=b.getBoundingClientRect();
      if(r.height<44 || document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==b)fail('터치 '+op);
      b.click();
      if(!w.devMonsterCycles?.[op])fail(op+' '+document.querySelector('[data-note]').textContent);
    }
    document.querySelector('#dev-panel [data-close]').click();
    for(const id of ['venomSlime','silverWolf','scrapGob','paleGhoul'])if(DATA.MONSTERS[id].scale<=1)fail('배율 '+id);
    GAME.dispatch({type:'stronghold',op:'visit',id:'north-camp-4'});
    GAME.dispatch({type:'stronghold',op:'alarm',id:'north-camp-4'});
    for(let i=0;i<100;i++){GAME.update(.05);if(h.active+(h.siegeCount||0)>180)fail('상한');}
    // Bring whole groups into camera range, then place the 180 live sprites in the same viewport.
    for(const g of h.groups)if(g.type==='camp'){g.x=p.x;g.y=p.y;g.deploying=true;}
    h.refreshGroups(true);
    const live=h.members.filter(m=>!m.dead);window.qaLive=live.length;
    if(live.length<170 || live.length>180)fail('밀집 표본 '+live.length);   // v2.16 무리 크기가 바뀌어 상한 180 가까이까지만 찬다
    live.forEach((m,i)=>{
      const angle=i*2.4,r=.12*Math.sqrt(i);
      m.x=p.x+Math.cos(angle)*r;m.y=p.y+Math.sin(angle)*r;HordeTrial.index(h,m);
    });
    GAME.resize();GAME.draw();
  });
  const startTime=page(()=>GAME.S.t);
  const times={};
  for(const enabled of [false,true]){
    page((v,t)=>{GAME.gfx.set({outfits:v});GAME.S.t=t;},enabled,startTime);
    // 시간 경과로 공격·피격이 끝나면 idle 시트도 필요하다. 측정과 같은 구간을 먼저 그린다.
    const needed=page(()=>{
      const info=DIR8.frameInfo,requests=new Set(),start=GAME.S.t;
      DIR8.frameInfo=function(k,act,...args){
        if(DATA.MONSTERS[k] || DATA.MONSTERS[k.replace(/[BCD]$/,'')])requests.add(k+'/'+act);   // 방어구 차림 시트(goblinB 등)도 센다
        return info.call(this,k,act,...args);
      };
      try{
        for(let i=0;i<=100;i++){GAME.S.t=start+i*.016;GAME.draw();}
      }finally{GAME.S.t=start;DIR8.frameInfo=info;}
      return [...requests];
    });
    let pending=needed;
    for(let i=0;i<120 && pending.length;i++){
      pending=page(keys=>keys.filter(key=>{
        const [k,act]=key.split('/');
        return !DIR8.frameInfo(k,act,0,0)?.image?.width;
      }),needed);
      if(pending.length)spin(.08);
    }
    if(pending.length)throw Error('밀집 화면 시트 '+pending.join(','));
    times[enabled?'on':'off']=page(()=>{
      const values=[],orig=DIR8.frameInfo,missing=new Set();let sprites=0;
      DIR8.frameInfo=function(...args){
        const f=orig.apply(this,args);
        if(DATA.MONSTERS[args[0]] || DATA.MONSTERS[args[0].replace(/[BCD]$/,'')]){if(f?.image?.width)sprites++;else missing.add(args[0]+'/'+args[1]);}
        return f;
      };
      try{
        for(let i=0;i<15;i++)GAME.draw();
        for(let i=0;i<100;i++){
          sprites=0;GAME.S.t+=.016;
          const start=performance.now();GAME.draw();values.push(performance.now()-start);
          if(sprites!==window.qaLive || missing.size)throw Error('화면 '+sprites+' '+[...missing].join(','));
        }
      }finally{DIR8.frameInfo=orig;}
      if(sprites<window.qaLive || qaErrors.length)throw Error('화면 '+sprites+' '+[...missing].join(',')+' '+qaErrors.join(' '));
      values.sort((a,b)=>a-b);
      return {sprites,median:values[49],p99:values[98]};
    });
  }
  const variants=['venomSlime','silverWolf','scrapGob','paleGhoul'];
  page(kinds=>{
    GAME.gfx.set({outfits:false});
    const w=GAME.S.world,p=w.localActor;
    const actors=w.fieldHorde.members.filter(m=>!m.dead && !m.elite).slice(0,kinds.length);
    for(const [i,kind] of kinds.entries()){
      Object.assign(actors[i],{kind,d:DATA.MONSTERS[kind],x:p.x,y:p.y,hitT:.1,specialActUntil:0,stunUntil:0,breakUntil:0});
    }
  },variants);
  let measured={};
  for(let i=0;i<80;i++){
    measured=page(kinds=>{
      const factors={},info=DIR8.frameInfo,proto=CanvasRenderingContext2D.prototype,scale=proto.scale;
      let next=null;
      DIR8.frameInfo=function(kind,act,...rest){
        const f=info.call(this,kind,act,...rest);
        next=f && act==='hitL' && kinds.includes(kind)?{kind,unit:f.scale}:null;
        return f;
      };
      proto.scale=function(x,y){
        if(next){factors[next.kind]=y/(next.unit*.64);next=null;}
        return scale.call(this,x,y);
      };
      try{GAME.draw();}finally{DIR8.frameInfo=info;proto.scale=scale;}
      return factors;
    },variants);
    if(variants.every(k=>measured[k]))break;
    spin(.05);
  }
  for(const [i,k] of variants.entries())if(!(Math.abs(measured[k]-[1.20,1.25,1.10,1.15][i])<.00001))
    throw Error('화면 몸집 '+k+' '+measured[k]);
  view.setFrameSize($.NSMakeSize(360,640));spin(.1);
  page(()=>{
    const toggle=document.querySelector('#info-toggle'),panel=document.querySelector('#gfx-settings');
    if(toggle.getAttribute('aria-expanded')!=='true')toggle.click();
    panel.open=true;
    const grid=panel.querySelector('.gfx-options'),info=document.querySelector('#info-details');
    const outfit=document.querySelector('#monster-outfits');
    const cols=getComputedStyle(grid).gridTemplateColumns.split(' ');
    if(cols.length!==2 || info.scrollHeight<=info.clientHeight)throw Error('360px 설정 열·스크롤');
    for(const button of [outfit,grid.querySelector('[data-flag="tilt"]')]){
      button.scrollIntoView({block:'center'});
      const r=button.getBoundingClientRect();
      if(r.height<44 || !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        throw Error('360px 설정 터치 '+button.textContent);
    }
    const before=RedPotionGfx.outfits;
    outfit.click();
    if(RedPotionGfx.outfits===before || outfit.getAttribute('aria-pressed')!==String(!before))throw Error('차림 전환');
  });
  return width+'×'+height+' · 몬스터 그리기(ms) '+JSON.stringify(times);
}
function run(){return phone(390,844);}
