// game/에서 osascript -l JavaScript tools/v200-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function run(args) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844), '', 'holds200');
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
    localStorage.setItem('rp_guide_skip','1');UI.start('knight',false,'male','human');
    GAME.newGame('knight',null,{seed:200,defaultField:true});
    GAME.dispatch({type:'firstField'});GAME.dispatch({type:'fieldStageNext'});
    document.querySelector('#dev-open').click();
    const buttons=[...document.querySelectorAll('[data-act^="hold/"]')];
    if(buttons.length!==11)throw Error('거점 단추 '+buttons.length);
    for(const b of buttons){
      b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();
      if(r.left<0 || r.right>innerWidth || r.top<0 || r.bottom>innerHeight || r.height<44)throw Error('터치 영역 '+b.textContent);
    }
    buttons.find(b=>b.dataset.act==='hold/visit/east-camp-4').click();
    buttons.find(b=>b.dataset.act==='hold/alarm').click();
    document.querySelector('#dev-panel [data-close]').click();
    GAME.setViewDist(0);GAME.resize();GAME.draw();
    const w=GAME.S.world,c=w.strongholds['east-camp-4'];
    if(!c.alarmed || GAME.viewZoom!==1.25)throw Error('본거지 시험 진입 '+GAME.viewZoom);
    for(const key in DATA.NESTS)GAME.nestSt(key).peace=2000;
  });
  spin(1);
  const result=page(()=>{
    const w=GAME.S.world,h=w.fieldHorde,p=w.localActor,c=w.strongholds['east-camp-4'];
    let peak=0,popins=0;const draws=[];
    const field=()=>h.members.filter(m=>!m.dead);
    const visible=m=>{
      const box=document.querySelector('#view').getBoundingClientRect();
      const o=GAME.twoScreenPoint({clientX:box.left,clientY:box.top});
      const x=(m.x-o.x-m.y+o.y)*32*GAME.viewZoom,y=(m.x-o.x+m.y-o.y)*16*GAME.viewZoom;
      return x>=0 && x<box.width && y>=0 && y<box.height;
    };
    let startX,startY;
    for(let i=0;i<12000;i++){
      p.hp=p.maxhp;p.dead=false;
      if(i>500){
        // Walk the eastern approach and branch road continuously, reversing at each end.
        const t=(i-501)*.05,phase=(t%36)/18,f=phase<=1?phase:2-phase;
        startX??=p.x;startY??=p.y;
        p.x=startX+(c.marchJoin[0]-startX)*f;p.y=startY+(c.marchJoin[1]-startY)*f;
      }
      const before=new Set(field().map(m=>m.id)),waves=h.camps.map(c=>c.deployed);
      GAME.update(.05);
      const active=h.active+(h.siegeCount||0);peak=Math.max(peak,active);
      if(active>180)throw Error('통합 상한 '+active);
      for(const m of field())if(!before.has(m.id) && visible(m) &&
        !(h.groups[m.packId].type==='reserve' && h.camps.some((base,j)=>base.id===m.strongholdId && base.deployed>waves[j])))popins++;
      if(i<=500 || i%12===0){
        const start=performance.now();GAME.draw();
        if(i>=60 && i<=500)draws.push(performance.now()-start);
      }
    }
    // Separate crowded drawing fixture. Keep the real HQ and both reserve waves,
    // then fill exactly 180 places with complete living squads from the field.
    GAME.dispatch({type:'stronghold',id:c.id,op:'clear'});
    const beforeDense=c.deployed;
    GAME.dispatch({type:'stronghold',op:'visit',id:c.id});
    const base=h.groups.filter(g=>g.strongholdId===c.id && (g.type==='camp' || g.wave));
    const target=180-base.reduce((n,g)=>n+g.members.length,0),sets=new Map([[0,[]]]);
    for(const g of h.groups.filter(g=>!g.strongholdId)){
      for(const [n,rows] of [...sets]){
        const next=n+g.members.length;
        if(next<=target && !sets.has(next))sets.set(next,[...rows,g]);
      }
    }
    if(!sets.has(target))throw Error('180마리 전체 분대 편성 '+target);
    if(c.fallUntil!=null)GAME.dispatch({type:'stronghold',op:'rebuild',id:c.id});
    for(const g of h.groups)if(!base.includes(g)){g.x=p.x+64;g.y=p.y;g.state='return';}
    h.refreshGroups(true);GAME.dispatch({type:'stronghold',op:'alarm',id:c.id});
    for(let i=0;i<110 && c.deployed<2;i++){p.hp=p.maxhp;GAME.update(.05);}
    const waves=c.deployed;
    if(waves!==2)throw Error('본거지 증원 '+beforeDense+' → '+waves+' / '+h.active);
    const selected=new Set([...base,...sets.get(target)]);
    for(const g of h.groups){
      g.x=p.x+(selected.has(g)?0:64);g.y=p.y;
      g.state=selected.has(g)?'chase':'return';
      if(selected.has(g)){
        g.deploying=true;g.respawnAt=null;
        for(const m of g.members){
          if(m.dead && !g.asleep){h.active++;if(m.elite)h.elites++;}
          m.dead=false;m.hp=m.max=1e7;
        }
      }
    }
    h.refreshGroups(true);
    for(const g of selected)g.deploying=false;
    if(h.active!==180)throw Error('180마리 밀집 표본 '+h.active);
    const dense=[];
    for(let i=0;i<360;i++){
      // The preceding ten-minute simulation measures movement and reinforcements.
      // Advance animation time on a fixed 180-actor frame for the drawing benchmark.
      GAME.S.t+=1/60;
      for(const m of h.members)if(!m.dead){
        const a=m.serial*2.4,r=.65+(m.serial%18)/10;
        m.x=p.x+Math.cos(a)*r;m.y=p.y+Math.sin(a)*r;HordeTrial.index(h,m);
      }
      const start=performance.now();GAME.draw();const elapsed=performance.now()-start;
      if(i>=60){
        if(h.active!==180 || !field().every(visible))throw Error('화면 안 밀집 표본 이탈 '+h.active+' / '+field().filter(visible).length);
        dense.push(elapsed);
      }
    }
    draws.sort((a,b)=>a-b);dense.sort((a,b)=>a-b);
    return {peak,waves,denseVisible:180,denseP99:dense[Math.ceil(dense.length*.99)-1],p99:draws[Math.ceil(draws.length*.99)-1],popins,seconds:600,errors:qaErrors};
  });
  if(result.errors.length || result.waves!==2 || result.popins || result.denseP99>=16.67 || result.p99>=16.67)throw Error(JSON.stringify(result));
  return JSON.stringify(result);
}
