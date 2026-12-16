// game/에서 osascript -l JavaScript tools/v235q-phone-lands.js < /dev/null
// v233e와 같은 격리 WebView. 게임 시계는 직접 진행하고 실제 캔버스 변환을 CSS 좌표로 환산한다.
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(sec) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(sec));
}
function assert(ok, msg) {
  if (!ok) throw Error('FAIL: ' + msg);
}

let nextBootId = 1;
function loadFreshApp(view, source, url) {
  const bootId = nextBootId++;
  const setup = function () {
    window.qaErrors = [];
    Object.defineProperty(document,'hidden',{get:()=>false});
    const origErr = console.error.bind(console);
    console.error = (...args) => { window.qaErrors.push(args.map(String).join(' ')); origErr(...args); };
    window.addEventListener('unhandledrejection', e => window.qaErrors.push(String(e.reason)));
    window.addEventListener('error', e => window.qaErrors.push(e.message + ':' + e.lineno));
    window.requestAnimationFrame = () => 0;
    window.AudioContext=window.webkitAudioContext=window.Worker=undefined;
    const store = new Map();
    Object.defineProperty(window, 'localStorage', {
      value: {
        data: store,
        getItem: k => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: k => store.delete(k),
        clear: () => store.clear(),
      },
    });
  };
  const html = source.replace('<head>', '<head><meta name="rp-dev"><script>window.qaBoot=' + bootId + ';(' + setup + ')()</script>');
  view.mainFrame.loadHTMLStringBaseURL(html, url);
  function evaluate(code) {
    const raw = view.stringByEvaluatingJavaScriptFromString(
      'JSON.stringify((()=>{try{return {v:(()=>{' + code + '})()}}catch(e){return {e:String(e)+"\\n"+(e&&e.stack||"")}}})())'
    ).js;
    const parsed = JSON.parse(raw || '{}');
    if (parsed.e) throw Error(parsed.e);
    return parsed.v;
  }
  spin(0.08);
  for (let i = 0; i < 140; i++) {
    if (evaluate('return window.qaBoot === ' + bootId + ' && !!window.GAME && !!window.UI && document.readyState === "complete"')) break;
    spin(0.05);
  }
  assert(evaluate('return window.qaBoot === ' + bootId + ' && !!window.GAME && !!window.UI'), '게임 초기화 시간 초과');
  evaluate('DIR8.shapeUnit("knightS", 2, "idle"); DIR8.shapeUnit("knightS", 2, "atkA");');
  for (let i = 0; i < 40; i++) {
    if (evaluate('return DIR8.has("knightS_c", "idle") && DIR8.has("knightS_c", "atkA")')) break;
    spin(0.05);
  }
  return (fn, ...args) => evaluate('return (' + fn + ')(' + args.map(x => JSON.stringify(x)).join(',') + ')');
}
function run(){
  const root=$.NSFileManager.defaultManager.currentDirectoryPath.js,url=$.NSURL.fileURLWithPath(root+'/index.html');
  const html=$.NSString.stringWithContentsOfURLEncodingError(url,$.NSUTF8StringEncoding,null).js;
  const dir='/tmp/phone29/';
  assert($.NSFileManager.defaultManager.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(dir,true,$({}),null),'PNG 폴더');
  const view=$.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844),'','phone29');
  view.preferences.privateBrowsingEnabled=true;
  let page,n=0,count=0,bad=[];
  function boot(id){
    page=loadFreshApp(view,id==='hq'?html:html.replace('<script src="js/guild_hq.js"></script>',''),url);
    page(id=>{
      window.qa={bad:[],n:0,text:[]};
      window.ok=(v,msg)=>{qa.n++;if(!v)qa.bad.push(msg);};
      window.q=s=>document.querySelector(s);
      window.bounds=s=>q(s).getBoundingClientRect();
      window.inside=r=>r.left>=0 && r.top>=0 && r.right<=390.5 && r.bottom<=844.5;
      window.separate=(a,b)=>a.left>=b.right || a.right<=b.left || a.top>=b.bottom || a.bottom<=b.top;
      window.buttons=(selector,scroll=false)=>{
        const all=[...document.querySelectorAll(selector)].filter(b=>b.getClientRects().length);
        ok(all.length>0,selector+' 없음');
        const boxes=all.map(b=>b.getBoundingClientRect());
        all.forEach((b,i)=>{
          const name=b.id||b.innerText.slice(0,12);
          if(scroll)b.scrollIntoView({block:'center'});
          const r=b.getBoundingClientRect();
          ok(r.width>=44 && r.height>=44,name+' 44px '+[r.width,r.height]);
          ok(inside(r),name+' 화면 밖 '+[r.left,r.top]);
          ok(b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),name+' 가림');
          ok(boxes.slice(0,i).every(a=>separate(a,boxes[i])),name+' 겹침');
        });
      };
      if(id==='hq')return;
      localStorage.setItem('rp_guide_skip','1');localStorage.setItem('redpotion.fieldHorde','1');
      q('#skip-prologue').click();UI.start('knight',false,'male','human');q('#skip-prologue').click();
      window.G=GAME;window.p=G.S.p;window.w=G.S.world;window.R=DATA.WORLD_REGIONS[id];
      p.lv=54;p.twoOptions={...p.twoOptions,enabled:true,combo:true,auto:false};
      G.dev.refreshStats(p);p.hp=p.maxhp;
      window.tick=n=>{for(let i=0;i<n;i++)G.update(.05);};
      if(id!=='basin'){
        Object.assign(p.regions[id],{open:true,campFound:true,arrived:true});
        G.dev.moveRegion(id,false,true,R.camp);tick(5);
      }
      const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText;
      proto.fillText=function(t,x,y,max){
        if(this.canvas.id==='view'){
          const tr=this.getTransform(),z=tr.a/devicePixelRatio,m=this.measureText(t);
          const left=(tr.e+tr.a*x)/devicePixelRatio,base=(tr.f+tr.d*y)/devicePixelRatio;
          qa.text.push({t:String(t),left:left-m.actualBoundingBoxLeft*z,right:left+m.actualBoundingBoxRight*z,
            top:base-m.actualBoundingBoxAscent*z,bottom:base+m.actualBoundingBoxDescent*z});
        }
        return fill.apply(this,arguments);
      };
      window.paint=()=>{
        qa.text=[];dispatchEvent(new Event('resize'));G.draw();
        if(G.viewerHorde()?.on)HordeControls.refresh(performance.now(),w,true);
        else UI.update();
      };
      window.caveHud=()=>{
        const r=bounds('#cave-hud');
        ok(r.width && inside(r) && q('#cave-hud').scrollWidth<=q('#cave-hud').clientWidth,'던전 안내 넘침');
        for(const s of ['#hud','#two-auto','#auto-hunt'])ok(separate(r,bounds(s)),'던전 안내 겹침 '+s);
      };
      window.labelBox=t=>{
        const r=qa.text.filter(o=>o.t===t).pop();
        ok(!!r && inside(r),'글자 잘림/없음 '+t+JSON.stringify(r));
        if(r)for(const sel of ['#hud','#info-toggle','#two-auto','#auto-hunt'])if(q(sel)?.offsetWidth)ok(separate(r,bounds(sel)),t+' 겹침 '+sel);
        return r;
      };
      paint();
    },id);
  }
  function shot(name,verify){
    spin(.12);
    page((name)=>{
      if(window.paint && !/^(hq|world|command)/.test(name))paint();
      ok(innerWidth===390 && innerHeight===844 && document.documentElement.scrollWidth<=390,'화면 넘침');
      ok(!qaErrors.length,'오류 '+qaErrors.join());
    },name);
    if(verify)page(verify);
    const r=page(()=>{const r=[qa.n,qa.bad];qa.n=0;qa.bad=[];return r;});
    n+=r[0];bad.push(...r[1].map(e=>name+' '+e));
    if(r[1].length)console.log(name+' '+r[1].slice(0,4).join(' / '));
    const rep=view.bitmapImageRepForCachingDisplayInRect(view.bounds);
    view.cacheDisplayInRectToBitmapImageRep(view.bounds,rep);
    { const sx=Number(rep.pixelsWide)/390; assert(sx>=1 && Number.isInteger(sx) && Number(rep.pixelsHigh)===844*sx,'PNG 크기 '+name+' '+[rep.pixelsWide,rep.pixelsHigh]); }   // 레티나 화면은 2배로 찍힌다
    assert(rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(dir+name+'.png',true),name);count++;
  }
  for(const id of ['saltflat','monolith','skyridge']){
    boot(id);
    shot(id+'_camp',()=>labelBox(R.campName+' · 보급(E)'));
    page(()=>{const m=w.fieldHorde.groups.flatMap(g=>g.members).find(m=>m.elite && !m.dead);p.x=m.x+1;p.y=m.y;tick(4);});
    shot(id+'_hunt',()=>{const m=G.activeMiniBoss();ok(!!m,'정예 없음');if(m)labelBox('◆ '+m.d.name);});
    page(()=>{[p.x,p.y]=R.dungeonSite.approach;});
    const entrance=()=>labelBox(R.dungeonSite.name+' · '+R.dungeonSite.label);
    shot(id+'_field',entrance);
    page(()=>{[p.x,p.y]=R.dungeonSite.at;p.x-=1.5;});
    shot(id+'_near',entrance);
    page(()=>{[p.x,p.y]=R.boss.def.gate;tick(60);});
    shot(id+'_boss',()=>{ok(G.S.steppeFight && q('#view.boss-visible') && q('#two-auto').offsetWidth && q('#info-toggle').offsetWidth,'보스전');buttons('#info-toggle,#two-auto,#auto-hunt');});
    boot(id);
    const key=page(()=>{[p.x,p.y]=R.dungeonSite.at;tick(3);return R.dungeonSite.dungeon;});
    shot(key,()=>{
      ok(w.horde?.cave?.dungeon===R.dungeonSite.dungeon,'던전 입장');
      caveHud();
      buttons('#two-auto,#auto-hunt');
    });
  }
  boot('lost');
  const altar=()=>{const a=labelBox(R.altarSite.name),b=labelBox(R.altarSite.label+' · 본부 소집');ok(a && b && a.bottom<=b.top,'제단 두 줄');};
  page(()=>{[p.x,p.y]=R.altarSite.at;p.x-=1.5;});shot('lost',altar);
  page(()=>{[p.x,p.y]=R.altarSite.at;});shot('lost_center',altar);
  page(()=>{
    ok(G.dispatch({type:'caveEnter',dungeon:'four_altar',seed:235}),'레이드 입장');tick(4);
    const h=w.horde,c=h.cave,A=c.altar;
    for(const k of DATA.FIELD_RAID.order){const m=h.byId.get(A.sides[k].id);m.dead=true;FieldRaid.down(w,c,m,p);}
    const boss=h.byId.get(c.bossId);boss.hp=boss.max*.2;
    Object.assign(p,c.map.center);
    const rng=w.rng;w.rng=()=>.999;try{tick(1);}finally{w.rng=rng;}
  });
  shot('four_altar',()=>{
    caveHud();
    buttons('#two-auto,#auto-hunt');
    ok(q('#two-auto').offsetWidth && q('#auto-hunt').offsetWidth,'레이드 자동 단추');
    const A=w.horde.cave.altar;ok(!!A.cores.south,'남쪽 핵');
    const row=DATA.FIELD_RAID.order.map(k=>labelBox('◆'+DATA.FIELD_RAID.sides[k].blessing.name.split(' ')[0]));
    ok(row.every((r,i)=>r && (!i || separate(r,row[i-1]))),'축복 겹침');
    const timer=labelBox('핵 '+Math.ceil(A.deadline-w.t)+'초');
    ok(timer && row[3] && timer.left>=row[3].left-2 && timer.top>=row[3].bottom,'남쪽 핵 위치');
  });
  boot('basin');
  page(()=>{UI.toggleWorldMap();WORLD_MAP.draw(q('#world-canvas'),p.regions);});
  shot('world_locked',()=>{
    buttons('#world-map button,#world-select',true);
    const names=q('#world-names');
    ok(names.children.length===Object.keys(DATA.WORLD_REGIONS).length && names.textContent.includes('🔒 ???'),'잠긴 지역명');
    ok(parseFloat(getComputedStyle(names).fontSize)>=12 && names.scrollWidth<=names.clientWidth && q('.world-sheet').scrollWidth<=q('.world-sheet').clientWidth,'지도 이름 크기·넘침');
    const c=q('#world-canvas'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let red=0;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]>160 && pixels[i+1]<pixels[i]*.55 && pixels[i+2]<pixels[i]*.5)red++;
    ok(!red,'지도 빨강·진한 주황 '+red+'px');
    ok(pixels.some((v,i)=>!(i%4) && v===57 && pixels[i+1]===183 && pixels[i+2]===172),'지도 청록 나침반·성 지붕');
  });
  page(()=>{
    UI.toggleWorldMap();const g=G.guildOf();p.gold=20000;G.guildUpgrade();G.guildUpgrade();
    for(let i=0;i<DATA.GUILD.limits[g.level].roster;i++){
      const id=g.nextId++;g.recruits.push({id,cls:'archer',grade:'normal',traits:['steady'],lv:5,name:'정찰병'+(i+1),wait:600});G.guildHire(id);
    }
    UI.openDefenseSheet('east');q('[data-def-act=room][data-room=gate]').click();
  });
  const command=()=>{
    const d=q('#defense-sheet');ok(d.open && d.scrollWidth<=d.clientWidth,'지휘소 넘침');
    const list=[...d.querySelectorAll('button')].filter(b=>b.offsetWidth);
    ok(list.length>0 && list.every(b=>b.offsetWidth>=44 && b.offsetHeight>=44),'지휘소 44px');
  };
  shot('command',command);
  page(()=>{q('[data-def-act=postSeat]').click();q('.defense-post-card').scrollIntoView({block:'center'});});
  shot('command_open',command);
  page(()=>{if(!q('.def-post-pick'))throw Error('배치 목록 없음');});
  boot('hq');
  page(()=>{
    const st=GuildHQ.state(),jobs=Object.keys(DATA.TWO_BUTTON.jobs);
    st.advs=Array.from({length:18},(_,i)=>({id:'a'+i,name:'대원'+(i+1),gender:'male',cls:jobs[i%jobs.length],
      partyOf:i<16 && i%4?'a'+(i-i%4):null,task:i<16 && !(i%4)?{aim:'raid',land:'lost',dungeon:'four_altar',raid:{id:'r'}}:null,
      sum:{lv:54,hp:100,maxhp:100,red:120,phase:'hunt',kills:50}}));
    st.raid={id:'r',lead:'a0',key:'four_altar',size:16,at:Date.now()};
    st.advs[0].sum.raid={inside:true,members:16,alive:16,boss:31,field:{opened:true,blessings:DATA.FIELD_RAID.order,cores:['south'],left:12}};
    GuildHQ.open();
  });
  const board=()=>{
    HQLive.tick(id=>({cls:'knight',land:'lost',mode:'hunt',live:{act:'boss',x:10,y:10,cave:true,n:1,foes:[['slime',null]],boss:{r:.31}},hp:100,maxhp:100,party:[]}));
    const banner=q('.hq-raid-banner');
    ok(!!banner && /축복4|북100%/.test(banner.textContent),'레이드 현황');
    ok(banner.scrollWidth<=banner.clientWidth && q('.hq-box').scrollWidth<=q('.hq-box').clientWidth,'본부 넘침');
    for(const el of banner.querySelectorAll('span')){
      ok(getComputedStyle(el).whiteSpace==='nowrap' && el.offsetHeight<=parseFloat(getComputedStyle(el).fontSize)*2 && inside(el.getBoundingClientRect()),el.textContent+' 줄바꿈');
    }
    ok(document.querySelectorAll('.hqb-idle button').length===2,'쉬는 모험가');
    buttons('#hq header button,#hq .hqb-idle button',true);
    q('.hq-box').scrollTop=0;
  };
  shot('hq_raid',board);
  page(()=>{GuildHQ.state().advs[0].sum.raid.field={opened:false,sides:{east:'✔',west:62,north:100,south:100},revive:135,blessings:['east']};GuildHQ.open();});
  shot('hq_guardians',board);
  assert(count===26 && !bad.length,bad.join(' | '));
  return 'PASS v235q-phone-lands · '+n+'개 단언 · '+count+'장 '+dir;
}
