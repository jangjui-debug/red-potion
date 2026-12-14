// Inspect the frozen demo with the same 2D and WebGL recorders as the post tests.
function steamFrame(gameRoot, muted='', seed=86, scene='peddlerFight') {
  function instrument(source) {
    return source.replace('  window.GAME = {', '  window.frameScene={fx,toScreen}; window.GAME = {')
      .replace('        if (broken) { cx.translate(bx, by);', '        globalThis.paintingFlash=tint || flashBright || (typeof crowdFlash!=="undefined" && crowdFlash && e.hitFlashT>0 && !(e.hitFlashDelay>0) && (!D.FEEL.react.on || D.FEEL.hit.white)); $&')
      .replace('        if (showsSlimeSplit(e))', '        globalThis.paintingFlash=false; if (showsSlimeSplit(e))')
      .replace('if (p.haul) drawPestle(p);','globalThis.heroPainted=true; if (p.haul) drawPestle(p);');
  }
  const env=boot('high',false,'baked',gameRoot,instrument);
  env.eval('('+installGL.toString()+')()');
  env.muted=muted; env.testSeed=seed; env.scene=scene;
  return JSON.parse(env.eval(`
    window.gfxPreview=true; Math.random=rng(testSeed);
    const paint=RedPotionGfx.setupPreview(scene), {fx,toScreen}=frameScene;
    const hero=GAME.S.p;
    if (scene==='peddlerBarrel') {
      hero.atkCd=999; hero.target=null;
      hero.tech.boilTime=DATA.skills.peddler.slots.passive2.every-.01;
      for (let n=0;n<80 && !fx.some(e=>e.type==='backfire');n++) GAME.update(.01);
    }
    if (muted==='steam' || muted==='heat') {
      for (let i=fx.length-1;i>=0;i--) if (muted==='steam' ? fx[i].steam : fx[i].type==='heatGlass') fx.splice(i,1);
    }
    if (muted==='body') RedPotionGfx.drawBody=()=>{};
    if (muted==='flash') for (const m of GAME.S.mons) m.hitFlashT=0;
    if (muted==='bloom') GAME.gfx.set({bloom:false});
    const flashed=GAME.S.mons.filter(m=>m.hitFlashT>0).length;
    const fxCounts={};
    for (const e of fx) {
      const k=(e.steam?'steam.':'')+e.type;
      fxCounts[k]=(fxCounts[k]||0)+1;
    }
    const [x,y]=toScreen(hero.x,hero.y), boxes=new Map(), layers={}, side=51, height=50;
    const coverage=new Float64Array(side*height), transforms=new WeakMap();
    let flashImages=0,flashGain=0;
    function canvasProbe(ctx,op,args,offscreen) {
      if (offscreen) return;
      // v1.15은 밝기 필터 대신 현재 프레임의 색조 마스크를 합성한다.
      if (op==='drawImage' && globalThis.paintingFlash?.color && args[0]?.mask) {
        flashImages++; flashGain+=ctx.globalAlpha;
      } else if (op==='drawImage' && globalThis.paintingFlash && !globalThis.paintingFlash.color) {
        flashImages++;
        const m=String(ctx.filter).match(/brightness[(]([.0-9]+)[)]/);
        if (m) flashGain+=Number(m[1])-1;
      }
      if (!transforms.has(ctx)) transforms.set(ctx,{matrix:[1,0,0,1,0,0],stack:[],path:[]});
      const state=transforms.get(ctx), t=state.matrix, [a,b,c,d,tx,ty]=t;
      const xy=(u,v)=>[a*u+c*v+tx,b*u+d*v+ty];
      if (op==='save') { state.stack.push(t.slice()); return; }
      if (op==='restore') { if(state.stack.length) state.matrix=state.stack.pop(); return; }
      if (op==='setTransform') { state.matrix=[1,0,0,1,0,0]; return; } // compare logical pixels at fixed preview zoom
      if (op==='translate') { [t[4],t[5]]=xy(...args); return; }
      if (op==='scale') { state.matrix=[a*args[0],b*args[0],c*args[1],d*args[1],tx,ty]; return; }
      if (op==='rotate') {
        const co=Math.cos(args[0]),si=Math.sin(args[0]);
        state.matrix=[a*co+c*si,b*co+d*si,c*co-a*si,d*co-b*si,tx,ty]; return;
      }
      if (!heroPainted) return;
      if (op==='beginPath') { state.path=[]; return; }
      if (op==='arc' || op==='ellipse') {
        const [u,v,r]=args, ry=op==='arc'?r:args[3];
        state.path.push(xy(u-r,v-ry),xy(u+r,v+ry)); return;
      }
      if (op==='moveTo' || op==='lineTo') { state.path.push(xy(...args)); return; }
      let u,v,w,h,points,label=op+':'+String(ctx.fillStyle);
      if (op==='drawImage') {
        [u,v,w,h]=args.length===9?args.slice(5):args.slice(1);
        w??=args[0].width; h??=args[0].height;
        label='image:'+ (args[0].tint || args[0].src || 'sprite');
      } else if (op==='fillRect') [u,v,w,h]=args;
      else if (op==='fillText') {
        // Alert glyphs in this scene are 10px and center aligned.
        const size=parseFloat(String(ctx.font).match(/[0-9.]+px/)?.[0]) || 12;
        w=String(args[0]).length*size; h=size+2; u=args[1]-w/2; v=args[2]-size;
      } else if (op==='fill' || op==='stroke') points=state.path;
      else return;
      layers[op]=(layers[op]||0)+1;
      points??=[xy(u,v),xy(u+w,v),xy(u,v+h),xy(u+w,v+h)];
      const margin=op==='stroke'?(ctx.lineWidth||1)/2:0;
      const loX=Math.min(...points.map(p=>p[0]))-margin, hiX=Math.max(...points.map(p=>p[0]))+margin;
      const loY=Math.min(...points.map(p=>p[1]))-margin, hiY=Math.max(...points.map(p=>p[1]))+margin;
      const alpha=ctx.globalAlpha*(op==='fillRect' && /^rgba/.test(ctx.fillStyle)?Number(ctx.fillStyle.slice(0,-1).split(',').pop()):1);
      let inside=false;
      for(let j=0;j<height;j++) for(let i=0;i<side;i++){
        const px=x+i-25+.5, py=y+j-49+.5;
        if(px>=loX&&px<hiX&&py>=loY&&py<hiY) {
          coverage[j*side+i]+=alpha; inside=true;
        }
      }
      if (inside) boxes.set(label,(boxes.get(label)||0)+1);
    }
    globalThis.heroPainted=false; globalThis.canvasProbe=canvasProbe;
    paint(); globalThis.canvasProbe=null;
    const finish=postLog.programs.at(-1).shaders.at(-1).src;
    const ceiling=Number(finish.match(/color = min[(]vec3[(]([.0-9]+)/)?.[1]);
    const bloomCap=Number(finish.match(/glow = min[(]vec3[(]([.0-9]+)/)?.[1]);
    JSON.stringify({ceiling,bloomCap,peak:Math.max(...coverage),boxes:Object.fromEntries(boxes),flashGain,flashImages,layers,fxCounts,flashed,
      bursts:GAME.S.hero.bursts,heat:GAME.S.hero.heat,passes:postLog.draws.length,
      screens:postLog.draws.at(-1)?.values.gain,post:GAME.gfx.stats().post})
  `));
}
