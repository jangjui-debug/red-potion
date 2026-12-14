// game/에서 osascript -l JavaScript tools/v108-capture.js 전|후 [지형 묶음]
// WebKit draws two frozen exposures with the same actors, lights and floor.
ObjC.import('Cocoa');
ObjC.import('WebKit');
function run(args) {
  const phase=args[0]; if(!['전','후'].includes(phase)) throw Error('전 또는 후');
  const root=$.NSFileManager.defaultManager.currentDirectoryPath.js;
  const dir=root+'/검사화면/v108_'+phase+'/';
  $.NSFileManager.defaultManager.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(dir+'측정',true,$({}),null);
  const file=(name)=>$.NSString.stringWithContentsOfFileEncodingError(root+'/'+name,$.NSUTF8StringEncoding,null).js;
  const save=(path,s)=>{if(!$(s).writeToFileAtomicallyEncodingError(path,true,$.NSUTF8StringEncoding,null)) throw Error(path);};
  const png=(path,s)=>{if(!$.NSData.alloc.initWithBase64EncodedStringOptions(s,0).writeToFileAtomically(path,true))throw Error(path);};
  function substitute(text,from,to) {
    if(text.split(from).length!==2)throw Error('측정 위치 '+from);
    return text.replace(from,()=>to);
  }
  const source=args[2] || 'js/game.js';
  let game=file(source);
  const before=(marker,extra)=>{game=substitute(game,marker,extra+'\n'+marker);};
  before('  window.GAME = {',file('tools/v108-scenes.js')+'\nwindow.installQA=installTelegraphScenes;');
  game=substitute(game,'pollVisualTriggers(vdt);','if (!window.tellQA) pollVisualTriggers(vdt);');
  before('    // 목표 표시','    if(window.tellQA) tellQA.paint(false);');
  for(const fn of ['drawBossWarnGround','drawBossWarnTopRim'])
    game=substitute(game,'function '+fn+'(e, tt) {','function '+fn+'(e, tt) { if(window.tellQA && !tellQA.visible)return;');
  before('    if (S.steppeFight) drawDungeonWarnings(S.steppeFight,true);','    if(window.tellQA) tellQA.paint(true);');
  // Suppress just the tested ink in the reference exposure. Pose, scale and camera stay fixed.
  game=substitute(game,"if (m.dead || m.dungeonBoss || m.state !== 'chargeWind') continue;",
    "if (window.tellQA && !tellQA.visible || m.dead || m.dungeonBoss || m.state !== 'chargeWind') continue;");
  before('          cx.fillStyle = `rgba(139, 96, 172,','          if(!window.tellQA || tellQA.visible){');
  const auraEnd=game.match(/          cx.restore\(\);\n(?:          upperMobMarks.push[^\n]*\n)?          sqX \*= 1.5;/)[0];
  game=substitute(game,auraEnd,'          }\n'+auraEnd);
  if(game.includes('function drawFuseRim')) {
    before("        cx.fillStyle='#080710'; cx.fillRect(mark.x-3", "        if(window.tellQA) tellQA.mark=[mark.x,mark.y,0];");
    before("    for (const mark of upperMobMarks)", "    if(!window.tellQA || tellQA.visible)");
    before("    if (S.steppeFight) drawDungeonWarnings(S.steppeFight,true);","    if(window.tellQA?.visible && tellQA.bomb) drawFuseRim(tellQA.bomb);");
    game=substitute(game,"m.state === 'mazeFuse' && discovered(S.cave,m.x,m.y)", "m.state === 'mazeFuse' && !window.tellQA && discovered(S.cave,m.x,m.y)");
  }
  before("          if (e.kind === 'boar' && e.state === 'chargeWind') {\n            g.fillStyle", "          if(window.tellQA) tellQA.mark=[sx,sy,effHh];\n          if(!window.tellQA || tellQA.visible)");
  const fuse=game.match(/          drawSharp\(dungeonRing,m.x,m.y,mazeBlastRadius,[\s\S]*?;\n          drawSharp\([^\n]+/)[0];
  before('    // 목표 표시','    if(window.tellQA?.bomb && tellQA.visible){const m=tellQA.bomb;\n'+fuse+'\n    }');
  game=substitute(game,"m.state === 'mazeFuse' && discovered(c,m.x,m.y)", "m.state === 'mazeFuse' && !window.tellQA && discovered(c,m.x,m.y)");
  // Give the combat lighting pass the staged fight, even on a floor where this boss never spawns.
  const effects=substitute(file('js/gfx.js'),'const f = S.cave?.fight, a = f?.action;',
    'const f = window.tellQA?.f || S.cave?.fight, a = f?.action;').replace("S.cave.key === 'crypt' ? 'violet'","S.cave?.key === 'crypt' ? 'violet'");
  const parts=substitute(file('js/boss_parts.js'),'return { init, update,','return { qaStart:start, init, update,');
  const inline=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'</script>';
  const setup=()=>{window.qaReady=false;window.qaErrors=[];
    window.addEventListener('error',e=>qaErrors.push(e.message+' '+e.lineno));
    window.requestAnimationFrame=()=>0;window.gfxPreview=true;
    let seed=108;window.qaSeed=n=>{seed=n;};Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const bag=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,String(v)),removeItem:k=>bag.delete(k)}});
  };
  let html=file('index.html').replace('<head>','<head>'+inline('('+setup+')()'))
    .replace('<script src="js/boss_parts.js"></script>',()=>inline(parts))
    .replace('<script src="js/gfx.js"></script>',()=>inline(effects))
    .replace('<script src="js/game.js"></script>',()=>inline(game));
  const view=$.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,680,400),'','v108');
  view.preferences.privateBrowsingEnabled=true;
  view.mainFrame.loadHTMLStringBaseURL(html,$.NSURL.fileURLWithPath(root+'/index.html'));
  function page(fn,...params) {
    const val=view.stringByEvaluatingJavaScriptFromString('JSON.stringify((()=>{try{return {v:('+fn+')('+params.map(x=>JSON.stringify(x)).join(',')+')}}catch(e){return {err:String(e)+" "+e.stack}}})())').js;
    const result=JSON.parse(val); if(result.err) throw Error(result.err); return result.v;
  }
  function writeCanvas(prefix,raw) {
    png(prefix+'.rgb',raw.data);
    const proc=$.NSTask.alloc.init;
    proc.launchPath='/usr/bin/python3';proc.arguments=['tools/v108-images.py',prefix+'.png',String(raw.w),String(raw.h)];
    proc.launch;proc.waitUntilExit;if(proc.terminationStatus)throw Error('PNG '+prefix);
  }
  function until(fn) {
    for(let i=0;i<300;i++){
      if(page(fn))return;
      $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(.1));
    }
    throw Error('준비 시간 초과 '+page(()=>window.qaErrors));
  }
  until(()=>!!window.installQA && !!window.GAME && document.readyState==='complete');
  page(()=>{PIXEL_ENV.whenReady().then(()=>window.qaReady=true);});
  until(()=>window.qaReady);
  page(()=>{installQA();if(qaErrors.length)throw Error(qaErrors.join());});
  const caves=['cave','watch','den','lookout','mine','fort','crypt','spire'];
  const groups=['field','highland','steppe','pass','tower1','tower2','hard-field',...caves,...['field','steppe',...caves].map(s=>'legacy-'+s)];
  const cases=page(()=>tellQA.cases.map(s=>s.id));
  // Store the source signature with the readings so jsc rejects stale screenshots.
  let sig=2166136261;
  for(const name of ['js/game.js','js/gfx.js','js/post.js','js/dungeon.js','js/boss_parts.js','js/data.js','tools/v108-scenes.js','tools/v108-capture.js']) {
    for(const c of file(name==='js/game.js'?source:name))sig=Math.imul(sig^c.codePointAt(0),16777619);
  }
  for(const group of args[1] && args[1]!=='all'?args[1].split(','):groups) {
    const places=page(g=>tellQA.group(g),group);
    for(const place of places) {
      page(p=>tellQA.locate(p),place);
      for(const mode of ['high','off']) {
        page((count,mode)=>{GAME.gfx.set({quality:mode});
          const c=window.sheet=document.createElement('canvas'); c.width=5*170;c.height=Math.ceil(count/5)*118;
          const g=c.getContext('2d');g.fillStyle='#171922';g.fillRect(0,0,c.width,c.height);
        },cases.length,mode);
        const rows=[];
        for(let start=0;start<cases.length;start+=10) rows.push(...page(measureBatch,start,Math.min(cases.length,start+10)));
        const prefix=place.id+'_'+mode;
        writeCanvas(dir+prefix,page(snapshot,'sheet'));
        if(['steppe-grass','mine-arena','crypt-hall','field-dirt','field-forest_edge'].includes(place.id)){
          const target={'steppe-grass':'chief-쌍돌진-3','mine-arena':'mine-fissure-3','crypt-hall':'crypt-soul-2','field-dirt':'fort-ring-2','field-forest_edge':'wolf'}[place.id];
          page(id=>{const q=tellQA;q.prepare(q.cases.findIndex(c=>c.id===id),.88);window.detail=q.frame(true);},target);
          writeCanvas(dir+prefix+'_확대',page(snapshot,'detail'));
          if(place.id==='field-dirt'){
            page(()=>{tellQA.overlap();window.detail=tellQA.frame(true);});
            writeCanvas(dir+prefix+'_물약과불덩이',page(snapshot,'detail'));
            page(()=>{GAME.switchClass('knight');GAME.S.p.castT=0;});
          }
        }
        save(dir+'측정/'+prefix+'.json',JSON.stringify({place,mode,post:page(()=>GAME.gfx.stats().post),sig:sig>>>0,cases,rows}));
      }
      console.log(place.id+' 완료');
    }
  }
}
// Each probe is a short cross-section of a known silhouette. Compare only matching pixels.
// For two-tone edges the more legible of the dark and bright bands carries the boundary.
function measureBatch(start,end) {
  const q=tellQA, rows=[];
  const lin=Array.from({length:256},(_,i)=>{const s=i/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;});
  const matrices=[null,[.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998],
    [.367322,.860646,-.227968,.280085,.672501,.047413,-.01182,.04294,.968881]];
  const Y=(v,i,M)=>{
    const r=lin[v[i]],g=lin[v[i+1]],b=lin[v[i+2]];
    if(!M)return .2126*r+.7152*g+.0722*b;
    const ch=k=>Math.max(0,Math.min(1,M[k]*r+M[k+1]*g+M[k+2]*b));
    return .2126*ch(0)+.7152*ch(3)+.0722*ch(6);
  };
  for(let index=start;index<end;index++){
    q.prepare(index);
    const bg=q.frame(false), frame=q.frame(true),pts=q.points();
    const g=sheet.getContext('2d'), x=index%5*170, y=Math.floor(index/5)*118;
    g.drawImage(frame,x,y,170,100);g.fillStyle='#ffdfaa';g.font='11px sans-serif';g.fillText(q.spec.id,x+4,y+113);
    const b=bg.getContext('2d'), a=frame.getContext('2d'), worst=[[],[],[]];let visible=0;
    for(const [px,py] of pts) {
      const l=Math.round(px)-4,t=Math.round(py)-4;
      const floor=b.getImageData(l,t,9,9).data,ink=a.getImageData(l,t,9,9).data;
      if(!ink.some((v,i)=>Math.abs(v-floor[i])>=3))continue; // wholly covered by a sprite
      visible++;
      matrices.forEach((M,k)=>{
        let best=0,at=0;
        for(let i=0;i<ink.length;i+=4) {
          const u=Y(floor,i,M)+.05,v=Y(ink,i,M)+.05,ratio=Math.max(u,v)/Math.min(u,v);
          if(ratio>best){best=ratio;at=i;}
        }
        if(!worst[k].length || best<worst[k][0])worst[k]=[best,...floor.slice(at,at+3),...ink.slice(at,at+3),l+(at/4)%9,t+Math.floor(at/36)];
      });
    }
    rows.push({n:visible,probes:pts.length,worst});
  }
  return rows;
}

function snapshot(name) {
  const c=window[name],data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  const rgb=new Uint8Array(c.width*c.height*3);
  for(let i=0,j=0;i<data.length;i+=4){rgb[j++]=data[i];rgb[j++]=data[i+1];rgb[j++]=data[i+2];}
  let binary='';
  for(let i=0;i<rgb.length;i+=16384)binary+=String.fromCharCode(...rgb.subarray(i,i+16384));
  return {w:c.width,h:c.height,data:btoa(binary)};
}
