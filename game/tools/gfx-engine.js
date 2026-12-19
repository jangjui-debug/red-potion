// Use separate JSC globals so the camera, hit-stop, random stream and saved settings start fresh.
function boot(quality, touch = false, sheets = false, gameRoot = root, instrument = null) {
  const env = createGlobalObject();
  env.root = gameRoot;
  if (instrument) env.eval("globalThis.instrumentWalk=("+instrument.toString()+")");
  env.sheets = sheets;
  env.quality = quality;
  env.touch = touch;
  env.eval(`
    const originalLoad = load;
    var clock = 0, gfxCalls = 0, gradients = 0, record = false, recordDetails = false;
    var frameCrops=[], usedCrops=[], moteAlphas=[], events = [], assets = new Set(), trace = null;
    const ids = new WeakMap();
    let nextId = 0;
    function signature(arg) {
      if (!arg || typeof arg !== 'object') return arg;
      if (!ids.has(arg)) ids.set(arg,++nextId);
      return '@'+ids.get(arg);
    }
    function recordingContext(cv, isGfx) {
      const state = {canvas:cv,globalCompositeOperation:'source-over',globalAlpha:1}, stack = [];
      return new Proxy(state, {get(obj, name) {
        if (name in obj) return obj[name];
        return (...args) => {
          if (globalThis.canvasProbe) canvasProbe(obj,name,args,isGfx);
          if (trace && !isGfx) trace.push([name,...args.map(signature)]);
          if (name === 'save') stack.push({...obj});
          else if (name === 'restore' && stack.length) {
            for (const key of Object.keys(obj)) delete obj[key];
            Object.assign(obj,stack.pop());
          }
          if (isGfx && name === 'clearRect') cv.darkness=false;
          if (isGfx || assets.has(args[0])) gfxCalls++;
          if (isGfx && name === 'createRadialGradient') {
            gradients++;
            return {addColorStop(at,color) { if (at===0) cv.tint=color; }};
          }
          if (name==='drawImage' && args[0]?.src && args.length===9) {
            const crop=[args[0].src,...args.slice(1,5)].join('/');
            if (isGfx) cv.crop=crop;
            else if (record) usedCrops.push(crop);
          }
          if (record && !isGfx && name==='drawImage' && args[0]?.mask && args[0].crop) frameCrops.push(args[0].crop);
          if (recordDetails && isGfx && record && name==='drawImage' && args[0]?.tint==='#fff2b6') events.push('flash');
          if (isGfx && name==='fillRect' && obj.globalCompositeOperation==='source-in') cv.mask=true;
          if (isGfx && name==='clearRect' && args[2]===16 && args[3]===16) cv.ao=true;
          if (recordDetails && record && !isGfx) {
            // v1.15 피격 도장도 같은 실루엣 캐시를 쓴다. 그림자 층의 알파만 기록한다.
            if (name==='drawImage' && args[0]?.mask && obj.globalAlpha===.44) events.push('cast');
            if (name==='drawImage' && args[0]?.ao) events.push('ao');
            if (name==='fill' && obj.globalAlpha===.54) events.push('feet');
            if (name==='fillRect' && ['#fff1b2','#deddf5','#e6edb4'].includes(obj.fillStyle)) {events.push('mote');moteAlphas.push(obj.globalAlpha);}
            if (name==='fillRect' && obj.globalCompositeOperation==='multiply') events.push('grade');
          }
          if (record && !isGfx) {
            if (name === 'drawImage' && args[0]?.darkness) events.push('dark');
            if (name === 'fill' && obj.fillStyle === '#c589392b') events.push('warning');
            if (name === 'fill' && ['#e5a53957','#ffbe4814'].includes(obj.fillStyle)) events.push('boss');   // v2.30b 새 예고 바탕색
            if (name === 'drawImage' && args[0]?.tint && obj.globalCompositeOperation==='screen') events.push(args[0].tint);
            if (name === 'fillRect' && obj.fillStyle === '#3a1820') events.push('hp');
            if (name === 'fillText' && args[0] === '1' && obj.strokeStyle === ART.P.ink && obj.font.includes('Galmuri9')) events.push('damage');
          }
          if (isGfx && name === 'fillRect' && obj.fillStyle === '#18152c') cv.darkness = true;
          return context[name](...args);
        };
      }, set(obj,name,value) {
        if (trace && !isGfx) trace.push([name,signature(value)]);
        obj[name]=value; return true;
      }});
    }
    globalThis.load = path => {
      if (sheets && path.endsWith('/js/art_dir.js')) {
        globalThis.RP_SHEET_BUDGET_MB=4096;   // v2.51d 옛 화풍 상한: 가짜 시트는 다시 못 읽으므로 검사 엔진에선 넉넉히
        const originalImage=Image;
        globalThis.Image=class {
          constructor(){this.naturalWidth=768;this.naturalHeight=480;}
          set src(value){this.path=value;if (sheets==='baked') this.onload?.();}
          get src(){return this.path;}
        };
        try {originalLoad(path);} finally {globalThis.Image=originalImage;}
        return;
      }
      originalLoad(path);
      if (!path.endsWith('/boss_parts.js')) return;
      performance.now = () => clock;
      window.innerWidth=960; window.innerHeight=640;
      window.navigator = {maxTouchPoints:touch ? 1 : 0};
      const view = document.getElementById('view');
      const main = recordingContext(view,false);
      view.getContext = () => main;
      if (quality === 'absent') return;
      if (quality) localStorage.setItem('rp_gfx1', JSON.stringify({quality}));
      const create = document.createElement;
      document.createElement = name => {
        const cv = create(name);
        if (name === 'canvas') {
          assets.add(cv);
          const brush = recordingContext(cv,true);
          cv.getContext = () => brush;
        }
        return cv;
      };
      // Track the offscreen canvases used by the graphics module.
      originalLoad(root+'/js/post.js');
      originalLoad(root+'/js/gfx.js');
      document.createElement=create;
    };
    load(root+'/tools/v062-engine.js');
    globalThis.load=originalLoad;
  `);
  return env;
}

function offTrace(env) {
  return env.eval(`
    Math.random=rng(77); GAME.newGame('knight'); GAME.resize();
    trace=[]; GAME.draw();
    const town=trace; trace=null;
    GAME.S.p.x=DATA.FIELD1.town.x1+3; GAME.S.p.y=DATA.FIELD1.town.y1+3;
    fightTest.camera(); trace=[]; GAME.draw();
    const field=trace; trace=null;
    startTrial('mine',1,1,0,DUNGEON.version); fightTest.camera();
    trace=[]; GAME.draw();
    JSON.stringify([town,field,trace])
  `);
}
function renderedWalk(quality, cls = 'knight', engine = boot(quality)) {
  return engine.eval(`
    // Run the original walking bot. Sample actual game frames during the fight.
    const step=GAME.update;
    let ticks=0, rendered=0;
    GAME.update = (dt,...args) => {
      step(dt,...args); clock+=1000*dt;
      if (++ticks%4===0) { GAME.draw(); rendered++; }
    };
    let result;
    const walk = Function('arguments','load','print',readFile(root+'/tools/v062-walk.js'));
    walk([root,'shortest','cave','1','1','0','11','${cls}'],()=>{},line=>result=line);
    JSON.stringify([JSON.parse(result),rendered,Math.random()])
  `);
}

// Install after loading the game but before its first frame. Record only the display layers.
function installGL() {
  const log = globalThis.postLog = {created:0,requests:0,uploads:0,draws:[],alloc:[],programs:[],warnings:[],ink:[]};
  const view = document.getElementById('view');
  const main = view.getContext('2d');
  main.getTransform = () => ({a:1,b:0,c:0,d:1,e:0,f:0});
  view.after = (post,ink) => { log.post=post; log.layer=ink; };
  globalThis.WebGLRenderingContext = function() {};
  globalThis.console = {warn:line=>log.warnings.push(line)};
  let current, viewport, boundTexture, failed=false;
  const gl = {
    NO_ERROR:0, FRAMEBUFFER_COMPLETE:1, NEAREST:2, LINEAR:3, TEXTURE_MIN_FILTER:4,
    getParameter:()=>8192, isContextLost:()=>false, getError:()=>0, checkFramebufferStatus:()=>1,
    createShader:()=>({}), shaderSource:(shader,src)=>shader.src=src,
    compileShader(shader) { shader.compiled=true; },
    getShaderParameter:shader=>shader.compiled && !failed,
    getShaderInfoLog:()=>'compile\nline 2', getProgramParameter:()=>true,
    createProgram() {
      const p = {shaders:[],uniforms:new Map(),lookups:new Set(),writes:new Set(),values:{}};
      log.programs.push(p); return p;
    },
    attachShader:(p,s)=>p.shaders.push(s),
    linkProgram(p) {
      for (const shader of p.shaders) {
        if (!shader.compiled) throw Error('미컴파일 셰이더');
        for (const [,type,name] of shader.src.matchAll(/uniform\s+(\w+)\s+(\w+)\s*;/g)) p.uniforms.set(name,type);
      }
    },
    getUniformLocation(p,name) {
      p.lookups.add(name);
      return p.uniforms.has(name) ? {p,name} : null;
    },
    useProgram:p=>current=p,
    uniform1i:(loc,v)=>write(loc,'sampler2D',v), uniform1f:(loc,v)=>write(loc,'float',v),
    uniform2f:(loc,x,y)=>write(loc,'vec2',[x,y]),
    createTexture:()=>({}), bindTexture:(_,tex)=>boundTexture=tex,
    texParameteri:(_,which,filter)=>{ if (which===gl.TEXTURE_MIN_FILTER) boundTexture.filter=filter; },
    texImage2D:(_a,_b,_c,w,h)=>log.alloc.push([w,h,boundTexture.filter]),
    texSubImage2D(...args) {
      if (args.at(-1)!==view || boundTexture.filter!==gl.NEAREST) throw Error('원본 업로드·최근접 보간');
      if (log.uploadError) throw Error('upload failed');
      log.uploads++;
    },
    viewport:(_x,_y,w,h)=>viewport=[w,h],
    drawArrays:()=>log.draws.push({viewport,values:{...current.values}})
  };
  function write(loc,type,value) {
    if (loc.p!==current || current.uniforms.get(loc.name)!==type) throw Error('유니폼 형식·프로그램 오류');
    current.writes.add(loc.name); current.values[loc.name]=value;
  }
  const fake = new Proxy(gl,{get:(g,k)=>g[k] ?? noop});
  const create = document.createElement;
  document.createElement = tag => {
    const el = create(tag);
    if (tag!=='canvas') return el;
    log.created++;
    const listeners = {};
    el.addEventListener = (k,fn)=>listeners[k]=fn;
    el.trigger = k=>listeners[k]({preventDefault:()=>log.prevented=true});
    const original = el.getContext;
    el.getContext = kind=>{
      if (kind==='webgl') {
        log.requests++; failed=log.mode==='compile';
        return log.mode==='null' ? null : fake;
      }
      if (el.className!=='post-layer') return original(kind);
      const ctx = recordingContext(el,false);
      return new Proxy(ctx,{get(obj,k) {
        if (k==='fillText' || k==='fillRect' || k==='stroke') return (...args)=>{
          log.ink.push([k,obj.fillStyle,obj.strokeStyle,args[0]]); obj[k](...args);
        };
        return obj[k];
      }});
    };
    return el;
  };
}
