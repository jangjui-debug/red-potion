// game/에서 osascript -l JavaScript tools/v249d-phone.js
ObjC.import('Cocoa');ObjC.import('WebKit');
function spin(s){$.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(s));}
function run(){
  const root=$.NSFileManager.defaultManager.currentDirectoryPath.js,url=$.NSURL.fileURLWithPath(root+'/index.html');
  const source=$.NSString.stringWithContentsOfURLEncodingError(url,$.NSUTF8StringEncoding,null).js;
  const view=$.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844),'','abyss249');
  view.preferences.privateBrowsingEnabled=true;
  const setup=function(){window.qaErrors=[];const e=console.error.bind(console);console.error=(...a)=>{qaErrors.push(a.map(String).join(' '));e(...a);};
    window.addEventListener('error',e=>qaErrors.push(e.message+' '+e.lineno));window.requestAnimationFrame=()=>0;
    const bag=new Map([['rp_new_castle','1']]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,String(v)),removeItem:k=>bag.delete(k)}});};
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>','<head><meta name="rp-dev"><script>('+setup+')()</script>'),url);
  function evaluate(code){const r=view.stringByEvaluatingJavaScriptFromString('JSON.stringify((()=>{try{return {value:(()=>{'+code+'})()}}catch(e){return {error:String(e)+" "+e.stack}}})())').js;const p=JSON.parse(r);if(p.error)throw Error(p.error);return p.value;}
  for(let i=0;i<100 && !evaluate('return !!window.qaErrors && document.readyState==="complete"');i++)spin(.1);
  const page=(fn,...a)=>evaluate('return ('+fn+')('+a.map(x=>JSON.stringify(x)).join(',')+')');
  const out=[];
  function capture(name){spin(.2);page(()=>{GAME.draw();UI.update();});const rect=view.bounds,rep=view.bitmapImageRepForCachingDisplayInRect(rect);view.cacheDisplayInRectToBitmapImageRep(rect,rep);
    rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$({})).writeToFileAtomically(root+'/검사화면/v249d_'+name+'.png',true);}
  out.push(page(function(){
    localStorage.setItem('rp_guide_skip','1');UI.start('knight');GAME.resize();
    const p=GAME.S.p,w=GAME.S.world;if(p.prologue)p.prologue.done=true;p.lv=65;document.getElementById('select')?.classList.add('hidden');for(let i=0;i<20;i++)GAME.update(.05);
    GAME.siegeState().throne.firstEver=true;GAME.siegeState().maxTier=4;
    const it=KnightGear.generate(p,w,'radiant',undefined,7,false);p.gearBag.push(it);p.gearAsh=300;p.res={...(p.res||{}),abyssCore:20};p.gold=90000;
    {const t=document.getElementById('hq-toast');let b=t;while(b&&b.parentElement&&b.parentElement!==document.body)b=b.parentElement;if(b&&b!==document.body)b.style.display='none';}
    UI.openShop('forge','smithy');UI.update();
    const click=s=>{const b=document.querySelector(s);if(!b)return false;b.click();UI.update();return true;};
    const tabs=[...document.querySelectorAll('[data-kit]')].map(b=>b.dataset.kit+':'+(b.dataset.key||'')).filter((v,i,a)=>a.indexOf(v)===i).slice(0,30);
    click('[data-kit="tab"][data-key="craft"]');click('[data-kit="craftMode"][data-key="temper"]');click('[data-kit="temperTarget"][data-key="'+it.id+'"]');
    const f=document.querySelector('.abyss-forge');if(!f)return 'no forge buttons; kits '+tabs.join(',');
    f.scrollIntoView({block:'center'});
    const bad=[...f.querySelectorAll('button')].map(b=>b.getBoundingClientRect()).filter(r=>r.height<48||r.right>window.innerWidth+1).length;
    return 'forge ok, bad '+bad+' errs '+qaErrors.length+' '+qaErrors.slice(0,2).join('|');
  }));
  
  capture('forge');
  out.push(page(function(){
    document.getElementById('shop-close')?.click();
    const p=GAME.S.p;if(p.prologue)p.prologue.done=true;p.lv=65;
    for(const id of ['iron_ridge','siege_camp','basin'])Object.assign(p.regions[id],{open:true,arrived:true,campFound:true});
    GAME.dev.moveRegion('siege_camp',false,true,DATA.WORLD_REGIONS.siege_camp.camp);for(let i=0;i<20;i++)GAME.update(.05);
    const ds=GAME.siegeState();ds.outer.gateBroken=true;ds.throne.firstEver=true;ds.maxTier=3;ds.tier=2;ds.cycleMinTier=1;
    document.getElementById('select')?.classList.add('hidden');
    {const t=document.getElementById('hq-toast');let b=t;while(b&&b.parentElement&&b.parentElement!==document.body)b=b.parentElement;if(b&&b!==document.body)b.style.display='none';}
    UI.openShop('camp');UI.update();
    const row=document.querySelector('.abyss-tiers');if(!row)return 'no abyss row '+GAME.S.region;
    row.scrollIntoView({block:'start'});
    const bad=[...row.querySelectorAll('button')].map(b=>b.getBoundingClientRect()).filter(r=>r.height<48||r.right>window.innerWidth+1).length;
    const mods=document.querySelector('.abyss-mods').getBoundingClientRect();
    return 'camp ok, bad '+bad+', mods w '+Math.round(mods.width)+' h '+Math.round(mods.height)+' errs '+qaErrors.length+' '+qaErrors.slice(0,2).join('|');
  }));
  capture('camp');
  return out.join('\n');
}
