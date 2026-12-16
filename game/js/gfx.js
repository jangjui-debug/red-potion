// 붉은 물약 · Canvas 2D 화면 연출. 게임 상태는 읽기만 한다.
window.RedPotionGfx = (() => {
  'use strict';
  const canvas = document.createElement.bind(document,'canvas');
  const key = 'rp_gfx1';
  const mobile = window.navigator?.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse), (max-width: 760px), (max-height: 500px)').matches;
  const options = { quality: mobile ? 'low' : 'high', outfits:true, grade: true, lights: true, combat: true, shadows: true, occlusion: true, motes: true, bloom: !mobile, tilt: !mobile };
  // 그림자색, 곱하기 세기, 온기색, 소프트라이트 세기, 모서리 세기, 주변 어둠.
  const presets = {
    field:    ['#65597d', .035, '#ffdba3', .045, .035, .008],
    steppe:   ['#8c675f', .025, '#ffc276', .092, .026, .004],
    wide:     ['#595f83', .040, '#ffe4a9', .045, .040, .010],
    town:     ['#68567c', .065, '#ffc581', .090, .075, .035],
    highland: ['#555879', .085, '#eabea0', .055, .100, .065],
    cave:     ['#565c43', .130, '#dac077', .095, .125, .175],
    lookout:  ['#655641', .105, '#f6ce85', .085, .105, .135],
    den:      ['#504959', .125, '#d8ae88', .075, .135, .195],
    watch:    ['#515574', .105, '#e4c3a1', .065, .115, .145],
    mine:     ['#59404e', .145, '#ffae68', .120, .140, .205],
    fort:     ['#66464e', .120, '#efb579', .090, .120, .160],
    crypt:    ['#414875', .145, '#e9c8ba', .060, .140, .205],
    spire:    ['#55457e', .130, '#edc8c1', .070, .125, .165],
    tower:    ['#425775', .110, '#dcceb4', .060, .120, .145],
    boss:     ['#5a405f', .135, '#ffc18a', .085, .135, .185]
  };
  const colors = { flame: '#ff9144', gold: '#ffd77e', rune: '#53eee0', red: '#ff3654',
    sky: '#a5dcff', hit: '#fff2b6', poison: '#b4e969', violet: '#b89bff', neutral: '#fff1cf' };
  const sprites = {};
  const layerOpacity = .86; // Even fully overlapping stamps leave the underlying floor visible.
  const samples = new Float64Array(120);
  let count = 0, cursor = 0, pointCount = 0, combatCount = 0, preset = null;
  let buffer, brush, bodyLight, lastSample;
  let sceneFlashes = new WeakMap(), lastView = null;
  const flags = ['grade','lights','combat','shadows','occlusion','motes'];
  const post = window.RedPotionPost;
  const wantsPost = () => options.quality !== 'off' && (options.bloom || options.tilt);
  const enabled = () => options.quality !== 'off' && flags.some(flag=>options[flag]);
  const counts = {contacts:0,castMonsters:0,castActors:0,castProps:0,occlusionChunks:0,moteCount:0,lampPools:0};
  const totals = {silhouetteBakes:0,floorBakes:0,occlusionUpdates:0,updatedCells:0};
  function resetCounts() { for (const key in counts) counts[key]=0; }
  const combatLimit = () => options.quality === 'high' ? 8 : 4;

  function bake(name, stops) {
    const cv = canvas();
    cv.width = cv.height = 128;
    const g = cv.getContext('2d'), grad = g.createRadialGradient(64,64,0,64,64,64);
    for (const [position, color] of stops) grad.addColorStop(position, color);
    g.fillStyle = grad; g.fillRect(0,0,128,128);
    sprites[name] = cv;
  }
  function prepare() {
    if (buffer || !enabled()) return;
    for (const [name, rgb] of Object.entries(colors)) {
      bake(name, [[0,rgb], [.28,rgb+'bd'], [.63,rgb+'43'], [1,rgb+'00']]);
    }
    bake('edge', [[0,'#22182f00'], [.49,'#22182f00'], [.78,'#22182f5c'], [1,'#22182fff']]);
    bake('caveShade', [[0,'#09070c00'], [.28,'#09070c00'], [1,'#09070c']]);
    bake('halo', [[0,'#ffc25d00'], [.26,'#ffc25d00'], [.55,'#ffc25d90'], [.76,'#ffc25da0'], [1,'#ffc25d00']]);
    buffer = canvas();
    brush = buffer.getContext('2d');
  }
  function apply(value) {
    if (!value || typeof value !== 'object') return;
    if (['off','low','high'].includes(value.quality) && value.quality !== options.quality) {
      options.quality = value.quality;
      options.bloom = options.tilt = value.quality === 'high';
    }
    for (const flag of [...flags,'bloom','tilt','outfits']) if (typeof value[flag] === 'boolean') options[flag] = value[flag];
  }
  try { apply(JSON.parse(localStorage.getItem(key))); } catch (_) {}
  prepare();

  const panel = document.getElementById('gfx-settings');
  function sync() {
    for (const btn of panel?.querySelectorAll('button') || []) {
      const {quality, artStyle, flag=btn.dataset.outfitOption} = btn.dataset;
      if (artStyle) { btn.setAttribute('aria-pressed', String(artStyle === DIR8.style)); continue; }
      if ('astraKnight' in btn.dataset) {   // 아스트라 기사 시험 그림: 끔 → 같은 크기 → 크게 (주인 12-16 '같은 크기로')
        btn.setAttribute('aria-pressed', String(DIR8.astra > 0));
        btn.querySelector('span').textContent = ['끔', '크게(2배 칸)', '같은 크기'][DIR8.astra] || '끔';
        continue;
      }
      if (!quality && !flag) continue; // v0.96 화면 거리 단추는 game.js가 맡는다
      const on = quality ? quality === options.quality : options[flag];
      btn.setAttribute('aria-pressed', String(on));
      if (flag) {
        btn.disabled = flag!=='outfits' && options.quality === 'off';
        btn.querySelector('span').textContent = on ? '켬' : '끔';
      }
    }
  }
  function set(value) {
    apply(value);
    sceneFlashes = new WeakMap(); lastView = null;
    count = cursor = pointCount = combatCount = 0;
    resetCounts(); bodyLight = null; preset = null;
    try { if (!window.gfxPreview) localStorage.setItem(key, JSON.stringify(options)); } catch (_) {}
    if (!wantsPost()) post?.off();
    prepare(); sync();
    if (window.gfxPreview) repaintPreview?.();
    return {...options};
  }
  panel?.addEventListener('keydown', ev => {
    if (ev.key === ' ' || ev.key === 'Enter') ev.stopPropagation();
  });
  panel?.addEventListener('click', ev => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    const {quality, artStyle, flag=btn.dataset.outfitOption} = btn.dataset;
    if ('astraKnight' in btn.dataset) { DIR8.setAstra([2, 0, 1][DIR8.astra] ?? 0); sync(); }
    else if (artStyle) { DIR8.setStyle(artStyle); sync(); }
    else if (quality) set({quality});
    else if (flag) set({[flag]: !options[flag]});
  });
  sync();

  function location(S, view) {
    if (S.cave) return S.cave.layout.boss ? 'boss' : S.cave.key;
    if (S.boss) return 'boss';
    if (S.tower) return 'tower';
    if (S.pass) return 'highland';
    if (S.region === 'steppe') return 'steppe';
    if (view.town) return 'town';
    if (S.region === 2) return 'highland';
    return view.wide ? 'wide' : 'field';
  }

  // 월드 좌표로 보관해 흔들림과 카메라 이동을 그대로 따른다.
  function flash(scene, x, y, kind) {
    if (!options.combat || options.quality === 'off' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const now = window.gfxPreview ? 0 : performance.now(), blast = kind === 'blast', big = kind !== 'hit';
    const radius = blast ? 83 : big ? 52 : 32;
    const color = blast ? 'flame' : 'hit';
    let distance = 0;
    if (lastView?.scene === scene) {
      const [sx,sy] = lastView.screen(x,y), {w,h} = lastView;
      if (sx < -radius || sx > w+radius || sy < -radius || sy > h+radius) return;
      distance = (sx-w/2)**2 + (sy-h/2)**2;
    }
    let flashes = sceneFlashes.get(scene);
    if (!flashes) { flashes = []; sceneFlashes.set(scene,flashes); }
    let slot = flashes.find(f => f.end > now && f.color === color &&
      Math.hypot(f.x-x, f.y-y) < .85);
    if (!slot) {
      slot = flashes.find(f => f.end <= now);
      if (!slot) {
        if (flashes.length >= combatLimit()) {
          slot = flashes.reduce((a,b) => a.radius === b.radius ? (a.distance>b.distance ? a : b) : (a.radius<b.radius ? a : b));
          if (slot.radius > radius || slot.radius === radius && slot.distance <= distance) return;
        } else { slot = {}; flashes.push(slot); }
      }
    }
    const duration = blast ? 180 : big ? 120 : 100;
    const merged = slot.end > now && slot.color === color && Math.hypot(slot.x-x,slot.y-y) < .85;
    Object.assign(slot, {x,y,color,distance,radius:merged ? Math.max(radius,slot.radius) : radius,duration,end:now+duration});
  }
  function ambient(S, view, add) {
    const c = S.cave, p = S.p;
    if (S.region===2 && !c && !S.tower && !S.pass) add(...DATA.WORLD_REGIONS.plateau.meadow.fire,'flame',52,.34,-8);
    if (S.region === 'steppe') add(...DATA.WORLD_REGIONS.steppe.meadow.fire,'flame',52,.34,-8);
    if (view.cart) add(view.cart.x,view.cart.y,'flame',p.tech?.brew ? 46 : 30,p.tech?.brew ? .46 : .26,-12);
    if (c || S.tower) add(p.x,p.y,'neutral',55,.16);
    if (c) {
      const L = c.layout, state = c.progress.floors[c.floor];
      if (L.boss) {
        add(...L.center,'rune',72,.19);
        if (!c.victory) add(...L.entry,'rune',43,.20);
      } else add(...L.entry,'rune',38,.20);
      if (L.maze) {
        const known = at => !c.seen || view.discovered(c,...at);
        for (const [i,torch] of L.torches.entries()) {
          if (state?.lit?.[i]) add(...torch.at,'flame',torch.brazier ? 77 : 61,.43);
        }
        for (const o of L.decor || []) {
          if ((o.art === 'candle_stand' || o.art === 'lantern_post') && known(o.at)) add(...o.at,'flame',53,.32);
        }
        for (const o of L.devices || []) {
          if (!['herb','rune','ward','seal','pillar'].includes(o.type) || !known(o.at)) continue;
          const opened = window.MAZE_DEVICES.opened(o,state);
          if (o.type === 'rune' || !opened) {
            const red = o.type === 'herb';
            add(...o.at,red ? 'red' : 'rune',red ? 30 : 45,opened ? .15 : .32);
          }
        }
        for (const chest of L.chests) {
          if (chest.prize !== 'potions' || state?.chests?.[chest.id] || !known(chest.at)) continue;
          if (chest.lock && !window.MAZE_DEVICES.opened(L.devices.find(o=>o.id===chest.lock),state)) continue;
          add(...chest.at,'red',25,.24);
        }
      }
    } else if (S.tower) {
      add(...view.towerCenter,'rune',74,.22);
    } else if (!S.boss && !S.pass) {
      for (const lamp of view.lamps) {
        if (lamp.key && (!(p.bld?.[lamp.key] >= lamp.level) || p.walls?.[S.region]?.town?.[lamp.key]?.hp === 0)) continue;
        add(lamp.x,lamp.y,lamp.color,lamp.radius,.34,0,.57,lamp.key ? 'floor' : 'lamp');
      }
    }
    for (const d of view.drops) add(d.x,d.y, d.kind === 'red' ? 'red' : d.kind === 'orange' ? 'flame' : 'gold', 19,.27);
  }

  // 도장은 절반 해상도의 정수 격자에 굽고 최근접 보간으로 확대한다.
  // 각 층의 좌표는 중심 기준 -1..1. 방향, 사거리, 화면 좌표는 그릴 때 적용한다.
  const loop = Math.PI*2;
  const stamps = new WeakMap();
  function bakeSkillFrame(layer, palette, frame, frames, count) {
    const cv=canvas(), w=cv.width=Math.ceil(layer.w/2), h=cv.height=Math.ceil(layer.h/2);
    const g=cv.getContext('2d'), q=frame/Math.max(1,frames-1);
    const {main,core,heat}=palette;
    const px=x=>Math.round((x+1)*(w-1)/2), py=y=>Math.round((y+1)*(h-1)/2);
    function dot(x,y,color,width=1,height=width) {
      g.fillStyle=color; g.fillRect(px(x),py(y),width,height);
    }
    function path(color,points,fill=false,width=1) {
      g.beginPath();
      for (let i=0;i<points.length;i++) {
        const [x,y]=points[i];
        if (i) g.lineTo(px(x),py(y)); else g.moveTo(px(x),py(y));
      }
      if (fill) { g.closePath(); g.fillStyle=color; g.fill(); }
      else { g.strokeStyle=color; g.lineWidth=width; g.stroke(); }
    }
    function arc(color,x,y,rx,ry,start,end,width=1) {
      const pts=[];
      for (let i=0;i<=18;i++) {
        const a=start+(end-start)*i/18;
        pts.push([x+rx*Math.cos(a),y+ry*Math.sin(a)]);
      }
      path(color,pts,false,width);
    }
    function shard(x,y,rx,ry,color) {
      path(color,[[x-rx,y],[x,y-ry],[x+rx,y],[x,y+ry]],true);
    }
    function radial(n,fn,angle=0) {
      for (let i=0;i<n;i++) { const a=loop*i/n+angle; fn(Math.cos(a),Math.sin(a),i); }
    }
    const r=.48+.43*q;
    switch (layer.prim) {
      case 'shield':
        path(main,[[-.87,-.28],[0,-.86],[.87,-.28],[.87,.32],[0,.9],[-.87,.32],[-.87,-.28]]);
        path(core,[[-.48,-.3],[.48,-.3],[.38,.25],[0,.62],[-.38,.25],[-.48,-.3]]);
        dot(0,-.2,main,2,2); break;
      case 'haze':
      case 'reflux':
        for (let i=0;i<6;i++) {
          const f=(frame/frames+i/6)%1, x=(i%2?1:-1)*(.55+.16*Math.sin(i+f*6));
          if (layer.prim==='reflux') { shard(x,.7-1.5*f,.08,.13,main); dot(x,.66-1.5*f,heat); }
          else path(i%3?main:heat,[[x,.77-f],[x+.1,.45-f],[x-.05,.12-f]]);
        }
        break;
      case 'blades':
        g.translate(frame-1,layer.echo?1:0);
        path(main,[[-.92,.65],[ -.30,-.44],[.32,-.82],[.88,-.76],[.32,-.56],[-.18,-.23]],true);
        path(core,[[-.88,.52],[-.28,-.41],[.32,-.74],[.77,-.76]]);
        path(main,[[-.58,-.48],[-.1,.03],[.45,.42],[.8,.41],[.48,.65],[.02,.39]],true);
        if (layer.echo) path(main,[[-.84,.66],[-.65,.08],[-.36,-.05]],false,2);
        else dot(-.16,-.2,heat);
        break;
      case 'disc':
        for (const sign of [-1,1]) {
          const a=sign*q*2.6;
          arc(main,0,sign*.19,.94,.40,a,a+4.9,2);
          arc(core,0,sign*.19,.90,.43,a+.5,a+2.8);
        }
        break;
      case 'wedge':
        shard(.12+.12*q,0,.54+.16*q,.52-.18*q,main);
        path(core,[[-.50,0],[.90,0]]);
        path(main,[[-.6,-.83],[-.26,0],[-.6,.83]]); break;
      case 'needle': case 'bolt':
        path(main,[[-1,-.08],[.68,-.16],[.71,-.38],[1,0],[.71,.38],[.68,.16],[-1,.08]],true);
        path(core,[[-.96,0],[.90,0]]);
        if (layer.prim==='needle') for (const x of [-.24,.37]) path(main,[[x-.12,-.75],[x,0],[x-.12,.75]]);
        else for (let i=0;i<4;i++) dot(-.84+i*.2,-.32-(i%2)*.16,'#89949C',2);
        break;
      case 'coils': case 'spiral':
        for (let i=0;i<(count || 3);i++) {
          const x=-.58+i*.53, a=q*loop+i;
          arc(main,x,0,.19,.72,a,a+4.8); dot(x+.19*Math.cos(a),.72*Math.sin(a),core);
        }
        break;
      case 'thump': case 'shatter':
        radial(layer.prim==='thump'?5:8,(x,y,i)=>{
          const z=i%2?.55:.92;
          path(i%2?heat:main,[[x*.16,y*.16],[x*z,y*z], [x*.35-y*.13,y*.35+x*.13]],true);
          dot(x*r,y*r,main);
        },layer.prim==='thump'?-.35:0);
        shard(0,0,.22,.27,core); break;
      case 'skid':
        for (const d of [0,.18]) arc('#907351',0,-.08,.87,.64+d,-1.32,.28+q*1.18,2);
        break;
      case 'bottles':
        for (let i=0;i<5;i++) {
          const a=i*.52-1.1, x=.82*Math.cos(a), y=.68*Math.sin(a)-.25*Math.sin(q*Math.PI);
          shard(x,y,.04,.13,i%2?main:core);
        }
        break;
      case 'hearth':
        for (let i=0;i<3;i++) {
          const x=(i-1)*.37, y=-.33-.52*Math.abs(Math.sin(i+q*3));
          path(heat,[[x-.21,.77],[x-.22,0],[x+.13,y],[x+.07,-.05],[x+.24,.47],[x+.18,.8]],true);
          dot(x,.4,core,2,3);
        } break;
      case 'steam':
        radial(8,(x,y,i)=>{
          const xx=x*(.53+.27*q), yy=y*(.46+.22*q)-q*.17;
          const size=2.1+q*2.8;
          g.fillStyle=main; g.beginPath(); g.arc(px(xx),py(yy),size,0,loop); g.fill();
          g.fillStyle='#F8AF9E'; g.beginPath(); g.arc(px(xx-.05),py(yy-.08),size*.68,0,loop); g.fill();
          dot(xx-.08,yy-.17,core);
          if (i%2===0) dot(xx+.06,yy-.26,'#F8AF9E',1,2);
        }); break;
      case 'teeth': {
        const pts=[];
        for (let i=0;i<=18;i++) {
          const a=-1.55+i*.157+q*.24, radius=i%2?.79:.98;
          pts.push([-.24+1.13*radius*Math.cos(a),radius*Math.sin(a)]);
        }
        for (let i=18;i>=0;i--) {
          const a=-1.55+i*.157+q*.24; pts.push([-.24+.72*Math.cos(a),.70*Math.sin(a)]);
        }
        path(main,pts,true); arc(heat,-.24,0,.74,.72,-1.3+q*.24,1.1+q*.24); break;
      }
      case 'axeDrop':
        // 넓은 수염날과 짧은 자루가 수직으로 떨어지는 도끼의 잔상.
        g.translate(0,Math.round((q-.5)*h*.2));
        path('#695344',[[-.60,-.88],[.42,.28]],false,2);
        path(main,[[.12,-.26],[.48,-.16],[.53,-.39],[.88,-.28],[.91,.1],
          [.79,.39],[.46,.66],[.19,.69],[.36,.39],[.33,.15],[-.02,-.10]],true);
        path(core,[[.89,-.22],[.91,.1],[.79,.39],[.46,.66],[.19,.69]]);
        path(heat,[[.64,-.91],[.72,-.55],[.74,-.32]]);
        break;
      case 'cracks':
        for (const [x,y,j] of [[-.96,.35,1],[.66,-.89,-1],[.79,.82,1]]) {
          const k=.64+.36*q;
          const pts=[[0,0],[x*.27*k,y*.2*k],[x*.36*k+j*.09,y*.48*k],[x*.65*k,y*.53*k],[x*k,y*k]];
          path('#473F44',pts,false,3); path(heat,pts); dot(x*.27,y*.2,core);
        }
        break;
      case 'debris':
        radial(7,(x,y,i)=>{
          const height=(.58+.08*(i%3))*Math.sin(Math.PI*(.15+.85*q));
          const xx=x*(.48+.43*q), yy=.54+y*.32-height*1.55;
          path('#46505B',[[xx-.08,yy-.04],[xx-.02,yy-.16],[xx+.09,yy-.07],
            [xx+.07,yy+.10],[xx-.05,yy+.13]],true);
          path('#A7ABAE',[[xx-.08,yy-.04],[xx-.02,yy-.16],[xx+.09,yy-.07],[xx,yy]],true);
          dot(xx-.03,yy-.11,'#F4DCB4');
        },.24); break;
      case 'fire': case 'muzzle':
        path(main,[[-.93+.17*q,.48-.17*q],[-.57,-.08],[-.9+.21*q,-.68-.09*q],[-.27,-.35],[-.21,-.76],[.75,-.23],[.97,0],[.46,.52],[-.36,.57]],true);
        path(core,[[-.39,-.08],[.3,-.19],[.71,.02],[.09,.23]],true); break;
      case 'ice':
        shard(0,0,.93,.43+.23*q,main); path(core,[[-.48,-.1],[.87,0],[-.08,.22]],true);
        dot(-.75,-.72,main); break;
      case 'emberRing':
        arc(heat,0,0,r,r*.85,0,loop,2);
        radial(8,(x,y,i)=>path(i%3?heat:core,[[x*r,y*r*.86],[x*(r+.05),y*r*.86-.25]])); break;
      case 'crystals':
        radial(6,(x,y)=>{
          const xx=x*r, yy=y*r*.70;
          path(main,[[xx-.08,yy],[xx-.06,yy-.19],[xx,yy-.28],[xx+.08,yy-.13],[xx+.08,yy+.06],[xx,yy+.18]],true);
          dot(xx,yy-.1,core);
        },.22); break;
      case 'orbit':
        radial(3,(x,y)=>{shard(x*.7,y*.54,.12,.24,main);dot(x*.7,y*.54-.07,core);},q*loop); break;
      case 'catalystRim':
        radial(6,(x,y)=>path(main,[[x*r,y*r],[x*r-.11*y,y*r+.16*x],[x*r*.84-.27*y,y*r*.84+.27*x]])); break;
      case 'gear':
        arc(main,0,0,.57,.57,0,loop,2);
        radial(8,(x,y)=>dot(x*.68,y*.68,main,2),q*.78); dot(-.06,-.06,'#FF3654'); break;
      case 'knife':
        path(main,[[-.84,.57],[-.15,-.32],[.9,-.45],[.12,.21]],true);
        path(core,[[-.1,-.19],[.8,-.43]]); break;
      case 'knifeFan':
        for (const side of [-1,1]) {
          arc(main,-.12,side*.16,.93,.56,-.72+q*.35,.76+q*.35);
          shard(.55+q*.22,side*.55,.18,.12,core);
        }
        break;
      case 'ricochet':
        path(main,[[-1,-.8],[-.66,.17],[.89,-.05]],false,2);
        path(core,[[-.65,.17],[.72,-.05]]); shard(-.65,.14,.07,.63,core); break;
      case 'feather':
        for (let i=0;i<3;i++) path(i===0?core:main,[[-.91+i*.25,-.62+i*.15],[-.32+i*.15,.26],[.90,0]]);
        break;
      case 'seal':
        path(main,[[0,-.8],[.74,0],[0,.8],[-.74,0],[0,-.8]]);
        path(core,[[-.31,-.15],[0,.32],[.31,-.15]]); break;
    }
    return cv;
  }

  function drawSkill(ctx,screen,e,pass) {
    const spec=DATA.SKILL_FX[e.fxId];
    if (!spec || options.quality==='off') return false;
    for (const layer of spec.layers) {
      if (layer.pass!==pass) continue;
      const phase=e.t*1000/(layer.ms || spec.ms);
      if (phase>=1 || phase<0) continue;
      const fi=Math.min(spec.frames-1,Math.floor(phase*spec.frames)), n=e.count || 0;
      let frames=stamps.get(layer);
      if (!frames) { frames=[]; stamps.set(layer,frames); }
      const key=fi+n*spec.frames;
      const stamp=frames[key] ||= bakeSkillFrame(layer,spec.palette,fi,spec.frames,n);
      const [tx,ty]=screen(e.tx ?? e.x,e.ty ?? e.y);
      const [sx,sy]=screen(e.x,e.y);
      const dx=tx-sx, dy=ty-sy, line=layer.line;
      const x=layer.at==='target'?tx:sx, y=layer.at==='target'?ty:sy;
      const width=line?Math.max(8,Math.hypot(dx,dy)):layer.w;
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.globalAlpha=(layer.opacity ?? 1)*(e.loop?1:1-.75*phase);
      ctx.translate(Math.round(x+(line?dx/2:0)),Math.round(y+(line?dy/2:0)-(e.z ?? layer.z ?? 0)));
      if (line || layer.aim) ctx.rotate(e.angle ?? Math.atan2(dy,dx));
      else ctx.scale(e.face || 1, e.flip?-1:1);
      if (layer.offset) ctx.translate(layer.offset,0);
      ctx.drawImage(stamp,-Math.round(width/2),-Math.round(layer.h/2),Math.round(width),layer.h);
      ctx.restore();
    }
    return true;
  }
  function drawSkillFx(ctx,screen,events,pass) {
    if (options.quality==='off') return;
    for (const e of events) if (e.fxId && !(e.delay>0)) drawSkill(ctx,screen,e,pass);
  }

  function combat(S, view, now, point, lane) {
    const area = (s,color,alpha=.28) => point(s.x,s.y,color,(s.r || 1)*46+15,alpha,0,.50);
    const f = S.cave?.fight, a = f?.action;
    if (f) {
      for (const pool of f.pools) area(pool,S.cave.key === 'crypt' ? 'violet' : 'flame');
      if (f.prop?.bossProp.kind === 'ore' && !f.prop.dead) area({...f.prop,r:f.prop.bossProp.radius},'flame');
      if (a && a.type !== 'basic') {
        for (const l of a.rays || (a.lane ? [a.lane] : a.type === 'charge' ? [a] : [])) {
          if (a.type === 'soul') point(l.x+l.dx*a.travelled,l.y+l.dy*a.travelled,'violet',35,.32);
          else lane(l.x,l.y,l.dx,l.dy,l.length,l.width,'gold');
        }
        for (const s of a.circles || []) area(s,s.inner ? 'halo' : 'gold');
        for (const s of a.rock || []) area(s,'flame');
      }
    }
    for (const m of S.mons) {
      if (m.dead) continue;
      if (m.state === 'mazeFuse' || m.kind === 'bomber' && m.state === 'swall') {
        if (!S.cave?.layout.maze || view.discovered(S.cave,m.x,m.y)) area({x:m.x,y:m.y,r:1.65},'flame');
      } else if (!m.dungeonBoss && m.state === 'chargeWind' && m.chargeDir) {
        lane(m.x,m.y,m.chargeDir.x,m.chargeDir.y,m.chargeLength ?? m.d.charge.dist,.5,'flame');
      }
    }
    if (!S.cave && !S.tower && !S.pass && !S.boss) {
      for (const pool of Object.values(S.siegeDefense?.oil || {})) if (pool.fire) area({...pool,r:DATA.DEFENSE.oil.range},'flame');
    }
    for (const pr of view.projs || []) if (pr.kind === 'magicArrow') {
      const l=DATA.SKILL_FX[pr.fxId]?.light;
      point(pr.x,pr.y,l?.color || 'sky',l?.radius || 32,l?.alpha ?? .40,-pr.z-10,.75);
    }
    let drink;
    for (const e of view.fx) {
      if (e.delay > 0) continue;
      if (e.type === 'glow' && (e.kind === 'red' || e.kind === 'orange')) drink = e;
      const light=DATA.SKILL_FX[e.fxId]?.light;
      if (light && e.t*1000<light.ms) {
        if (light.mode==='lane') lane(e.x,e.y,e.tx-e.x,e.ty-e.y,1,.3,light.color);
        else point(light.at==='target'?e.tx:e.x,light.at==='target'?e.ty:e.y,light.color,light.radius,light.alpha*(1-e.t*1000/light.ms),0,.55,'flash');
      }
      if (!e.fxId && e.steam && e.type==='ring') {
        const phase=e.t/e.life;
        // v0.84b (Claude): 김과 빛 번짐이 겹치면 주인공이 빛에 묻혔다. 밝기와 크기를 줄인다.
        point(e.x,e.y,'halo',24+30*phase,.22*(1-phase),-6,.55,'flash');
      }
      if (e.type === 'bossWarn' && !e.ref.dead && S.boss?.sp?.kind === e.kind) {
        if (e.kind === 'charge') lane(e.ref.x,e.ref.y,e.dx,e.dy,e.len,e.r,'gold');
        else area({x:e.ref.x,y:e.ref.y,r:e.r},e.kind === 'pulse' ? 'poison' : e.kind === 'quake' ? 'violet' : 'flame');
      } else if (e.type === 'bossPulseWave') area(e,'poison',.34*(1-e.t/e.life));
    }
    if (drink && !S.p.dead) point(S.p.x,S.p.y,drink.kind === 'red' ? 'red' : 'flame',42,.52*(1-drink.t/drink.life),-24,.86,'body');
    for (const h of sceneFlashes.get(view.scene) || []) if (h.end > now) {
      const alpha = Math.min(1,(h.end-now)/h.duration);
      point(h.x,h.y,h.color,h.radius,.57*alpha*alpha,h.color === 'hit' ? -12 : 0,.75,'flash');
    }
  }

  // Two translucent cuts lift the floor beneath every visible opponent. Overlap is filled once per band.
  function liftShadows(g,S,view) {
    const feet = [];
    for (const m of S.mons) {
      if (m.dead || !(m.target || m === S.p.target)) continue;
      if (S.cave.layout.maze && !view.discovered(S.cave,m.x,m.y)) continue;
      const [sx,sy] = view.screen(m.x,m.y), x = sx+view.shakeX, y = sy+view.shakeY;
      if (x > -46 && x < view.w+46 && y > -25 && y < view.h+25) feet.push([x,y]);
    }
    if (!feet.length) return;
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .30; g.fillStyle = '#fff';
    for (const r of [46,32]) {
      g.beginPath();
      for (const [x,y] of feet) {
        g.moveTo(x+r,y);
        g.ellipse(x,y,r,r*.54,0,0,2*Math.PI);
      }
      g.fill();
    }
  }
  function stamp(g, light) {
    const {x,y,rx,ry,angle,color,alpha} = light;
    g.globalAlpha = alpha;
    if (angle) {
      g.save(); g.translate(x,y); g.rotate(angle);
      g.drawImage(sprites[color],-rx,-ry,2*rx,2*ry); g.restore();
    } else g.drawImage(sprites[color],x-rx,y-ry,2*rx,2*ry);
  }

  // Displacement of the top of a one-pixel-high sprite, in screen coordinates.
  const sun = {
    steppe:[1.24,.71,'#533c42'], field:[.98,.60,'#312546'], wide:[1.10,.67,'#312546'], town:[.90,.60,'#392747'],
    highland:[-.84,.53,'#302840'], tower:[-.46,.30,'#29233e'], boss:[.50,.32,'#30213f'],
    cave:[.44,.30,'#282238'], lookout:[-.58,.39,'#34263e'], den:[-.42,.28,'#30243e'],
    watch:[.54,.35,'#2e2844'], mine:[-.48,.33,'#30203e'], fort:[.52,.35,'#35243e'],
    crypt:[.42,.28,'#24213f'], spire:[-.46,.31,'#2c2141']
  };
  const silhouettes = new WeakMap();
  const MAX_SILHOUETTES = 256, masks = new Map();
  let maskBytes = 0;
  function dropMask(cv) {
    const {frames,key} = masks.get(cv);
    frames.delete(key);
    masks.delete(cv);
    maskBytes -= cv.width * cv.height * 4;
    cv.width = cv.height = 0;
  }
  function releaseMasks(image) {
    const frames = silhouettes.get(image);
    if (frames) for (const cv of frames.values()) dropMask(cv);
    silhouettes.delete(image);
  }
  function silhouette(f,color) {
    if (!f?.image) return null;
    const im=f.image, w=f.w || im.naturalWidth || im.width, h=f.h || im.naturalHeight || im.height;
    if (!(w>0 && h>0)) return null;
    let frames=silhouettes.get(im);
    if (!frames) silhouettes.set(im,frames=new Map());
    // v2.39k 새 화풍(칸 128~256)은 가공 그림 한 장이 옛 그림(64칸)의 9~16배라 한도 8MB에 60장밖에 못 들어가 매 프레임 다시 구웠다(폰 렉).
    //   새 화풍은 96픽셀로 줄여 굽는다(그림자·번쩍임이라 흐려도 티가 안 난다).
    const cap=f.astra ? 96 : 256;
    const ratio=Math.min(f.scale || 1, 1, cap/w, cap/h);
    const dw=Math.max(1,Math.round(w*ratio)), dh=Math.max(1,Math.round(h*ratio));
    const sx=f.sx || 0, sy=f.sy || 0, key=[sx,sy,w,h,dw,dh,color].join('/');
    if (!frames.has(key)) {
      const cv=canvas();
      cv.width=dw; cv.height=dh;
      const g=cv.getContext('2d');
      g.imageSmoothingQuality='high';
      g.drawImage(im,sx,sy,w,h,0,0,dw,dh);
      g.globalCompositeOperation='source-in'; g.fillStyle=color; g.fillRect(0,0,dw,dh);
      masks.set(cv,{frames,key}); maskBytes += dw*dh*4;
      while (masks.size > MAX_SILHOUETTES || maskBytes > 12*1024*1024) dropMask(masks.keys().next().value);
      frames.set(key,cv); totals.silhouetteBakes++;
    }
    return frames.get(key);
  }
  function paintMask(ctx,mask,f,x,y) {
    const w=f.w || f.image.naturalWidth || f.image.width, h=f.h || f.image.naturalHeight || f.image.height;
    if (mask.width !== w || mask.height !== h) ctx.drawImage(mask,x,y,w,h);
    else ctx.drawImage(mask,x,y);
  }
  function drawHitTint(ctx, frame, x, y, alpha, color='#fff') {
    // 8방향 도장도 같은 색과 밝기를 전달한다.
    if (alpha?.color) ({alpha, color} = alpha);
    const mask = silhouette(frame, color);
    if (!mask) return;
    ctx.save();
    ctx.filter='none';
    ctx.globalAlpha *= alpha;
    paintMask(ctx,mask,frame,x,y);
    ctx.restore();
  }
  function drawShadows(g,S,v) {
    const [dx,dy,color]=sun[preset], high=options.quality==='high';
    const nearby=[], friends=[];
    function visible(x,y,pad) { return x>=-pad && x<=v.w+pad && y>=-pad && y<=v.h+pad; }
    function cast(x,y,f) {
      const mask=silhouette(f,color);
      if (!mask) return false;
      g.save();
      g.transform(1,0,-dx,-dy,x,y);
      const scale=f.scale || 1;
      g.scale(f.face<0?-scale:scale,scale);
      paintMask(g,mask,f,-f.ax,-f.ay); g.restore();
      return true;
    }
    g.save(); g.fillStyle=color; g.globalAlpha=.54;
    g.beginPath();
    v.shadowActors((e,role)=>{
      const [x,y]=v.screen(e.x,e.y);
      if (!visible(x,y,24)) return;
      const boss=!!(e.boss || e.dungeonBoss), large=e.d?.bodySize==='l' || e.bodySize==='l';
      const r=boss?25:large?19:role==='contact'?10:13;
      g.moveTo(x+r,y); g.ellipse(x,y,r,r*.39,0,0,Math.PI*2); counts.contacts++;
      if (role==='contact') return;
      if (role==='monster') {
        if (visible(x,y,0) && (high || boss || large)) nearby.push({e,role,x,y,boss,d:(e.x-S.p.x)**2+(e.y-S.p.y)**2});
      } else if (high || role==='hero') friends.push({e,role,x,y});
    },v.shadowTown);
    if (counts.contacts) g.fill();
    g.globalAlpha=.44; g.imageSmoothingEnabled=false;
    nearby.sort((a,b)=>Number(b.boss)-Number(a.boss) || a.d-b.d);
    for (const row of nearby.slice(0,high?16:6)) {
      if (cast(row.x,row.y,v.shadowFrame(row.e,row.role,v.holdPose))) counts.castMonsters++;
    }
    for (const row of friends) if (cast(row.x,row.y,v.shadowFrame(row.e,row.role,v.holdPose))) counts.castActors++;
    if (high) v.shadowProps(v,(at,frame)=>{
      const [x,y]=v.screen(...at);
      if (visible(x,y,96) && cast(x,y,frame())) counts.castProps++;
    });
    g.restore();
  }

  // World-aligned 8×8 chunks. A door changes only its cell and the four adjoining faces.
  const chunkSide=8, tilePixels=16, aoStamps=new Map();
  let floorCache;
  function aoStamp(mask,base) {
    const key=mask+(base?16:0);
    if (aoStamps.has(key)) return aoStamps.get(key);
    const cv=canvas(), n=tilePixels;
    cv.width=cv.height=n;
    const g=cv.getContext('2d');
    for (let i=0;i<4;i++) if (mask & (1<<i)) {
      g.save(); g.translate(n/2,n/2); g.rotate(i*Math.PI/2);
      const grad=g.createLinearGradient(0,-n/2,0,0);
      grad.addColorStop(0,'#201a36bb'); grad.addColorStop(.38,'#27213b68'); grad.addColorStop(1,'#27213b00');
      g.fillStyle=grad; g.fillRect(-n/2,-n/2,n,n/2); g.restore();
    }
    if (base) {
      const grad=g.createRadialGradient(8,8,1,8,8,8);
      grad.addColorStop(0,'#201b35d4'); grad.addColorStop(.55,'#241f386e'); grad.addColorStop(1,'#241f3800');
      g.fillStyle=grad; g.fillRect(0,0,n,n);
    }
    aoStamps.set(key,cv); return cv;
  }
  const neighbors=[[0,-1],[1,0],[0,1],[-1,0]];
  function shadeCell(cache,x,y) {
    const {tiles,w,doors,bases,chunks}=cache;
    if (tiles[y]?.[x]!=='tfloor') return;
    const k=y*w+x, base=bases.has(k) || doors?.has(k);
    let mask=0;
    for (let i=0;i<4;i++) {
      const nx=x+neighbors[i][0], ny=y+neighbors[i][1];
      if (tiles[ny]?.[nx]!=='tfloor' || doors?.has(ny*w+nx)) mask|=1<<i;
    }
    const bx=Math.floor(x/chunkSide), by=Math.floor(y/chunkSide), id=by*w+bx;
    let chunk=chunks.get(id);
    if (!chunk && !mask && !base) return;
    if (!chunk) {
      const cv=canvas();
      cv.width=cv.height=chunkSide*tilePixels;
      chunk={cv,g:cv.getContext('2d'),x:bx*chunkSide,y:by*chunkSide}; chunks.set(id,chunk);
    }
    const u=(x-chunk.x)*tilePixels, v=(y-chunk.y)*tilePixels;
    chunk.g.clearRect(u,v,tilePixels,tilePixels);
    if (mask || base) chunk.g.drawImage(aoStamp(mask,base),u,v);
  }
  function drawOcclusion(g,S,v) {
    const c=S.cave, scene=c?.layout || S.tower, floor=c?.floor ?? S.tower.floor;
    const tiles=v.tiles, w=tiles[0].length, doors=c?.doors;
    if (floorCache?.scene!==scene || floorCache.floor!==floor || floorCache.tiles[0]!==tiles[0]) {
      const bases=new Set(), devices=(c?.layout.devices || []).filter(o=>o.type==='stone' || o.type==='pillar');
      const baseAt=at=>bases.add(Math.floor(at[1])*w+Math.floor(at[0]));
      for (const o of c?.layout.decor || []) if (/pillar|arch|beam|post|statue/.test(o.art)) baseAt(o.at);
      for (const o of devices) if (!MAZE_DEVICES.opened(o,c.progress.floors[floor])) baseAt(o.at);
      if (S.tower) for (const step of [3,8,13]) {
        baseAt([v.towerRoom.x0+step,v.towerRoom.y0]); baseAt([v.towerRoom.x0,v.towerRoom.y0+step]);
      }
      floorCache={scene,floor,tiles,w,bases,devices,doors,revision:c?.doorRevision,chunks:new Map()};
      for (let y=0;y<tiles.length;y++) for (let x=0;x<tiles[y].length;x++) shadeCell(floorCache,x,y);
      totals.floorBakes++;
    } else if (c && floorCache.doors!==doors) {
      const old=floorCache.doors, dirty=new Set();
      if (floorCache.revision!==c.doorRevision) {
        for (const k of new Set([...old,...doors])) if (old.has(k)!==doors.has(k)) {
          dirty.add(k); for (const [dx,dy] of neighbors) dirty.add(k+dx+dy*w);
        }
      }
      for (const o of floorCache.devices) {
        const k=MAZE_DEVICES.cell(c.layout,o.at);
        if (floorCache.bases.has(k) && MAZE_DEVICES.opened(o,c.progress.floors[floor])) {floorCache.bases.delete(k);dirty.add(k);}
      }
      floorCache.doors=doors; floorCache.revision=c.doorRevision;
      for (const k of dirty) shadeCell(floorCache,k%w,Math.floor(k/w));
      if (dirty.size) { totals.occlusionUpdates++; totals.updatedCells+=dirty.size; }
    }
    g.save(); g.globalAlpha=.72; g.imageSmoothingEnabled=true;
    for (const chunk of floorCache.chunks.values()) {
      const [x,y]=v.screen(chunk.x,chunk.y), half=32*chunkSide;
      if (x+half<0 || x-half>v.w || y+half<0 || y>v.h) continue;
      g.save(); g.transform(2,1,-2,1,x,y); g.drawImage(chunk.cv,0,0); g.restore();
      counts.occlusionChunks++;
    }
    g.restore();
  }

  // Fixed, evenly dispersed phases. Positions depend only on world coordinates and scene time.
  const motePool=Array.from({length:80},(_,i)=>({
    u:(i*.61803398875+.31)%1, v:(i*.754877666+.17)%1, phase:(i*.569840291+.41)%1,
    size:i%11===0?3:i%3===0?2:1
  }));
  const wrap=(value,span)=>((value%span)+span)%span;
  function indoorMotePixel(S,v,x,y) {
    const at=v.toWorld(x,y);
    return v.walkable(at.x,at.y) && (!S.cave?.seen || v.discovered(S.cave,at.x,at.y));
  }
  function drawMotes(g,S,v) {
    const indoor=!!(S.cave || S.tower), town=preset==='town', high=options.quality==='high';
    const limit=indoor?(high?80:24):town?(high?12:6):(high?8:3), sources=[];
    const source=(x,y,height)=>{
      const [sx,sy]=v.screen(x,y);
      if (sx>=-25 && sx<=v.w+25 && sy>=0 && sy<=v.h+height+40) sources.push([sx,sy-height]);
    };
    if (S.cave) {
      for (const at of v.wallTorches || []) source(...at,32);
      const c=S.cave, state=c.progress.floors[c.floor];
      for (const [i,t] of (c.layout.torches || []).entries()) if (state.lit?.[i]) source(...t.at,t.brazier?16:32);
      for (const o of c.layout.decor || []) if (/lantern_post|candle_stand/.test(o.art) && v.discovered(c,...o.at)) source(...o.at,34);
    } else if (S.tower) {
      for (const at of v.towerTorches) source(...at,34);
    } else if (town) for (const l of v.lamps) {
      if ((l.key==='smithy' || l.key==='bench') && S.p.bld[l.key]>=l.level && S.p.walls?.[S.region]?.town?.[l.key]?.hp!==0) source(l.x,l.y,64);
    }
    const [ox,oy]=v.screen(0,0), t=S.t, dim=1/(1+combatCount*.34);
    g.save();
    for (let i=0;i<limit;i++) {
      const m=motePool[i], spark=sources.length && (town || i%4===0);
      if (town && !spark) break;
      const age=(m.phase+t*(spark ? .15 : .065))%1;
      let x,y;
      if (spark) {
        const at=sources[(town?i:i>>2)%sources.length];
        x=at[0]+(m.u-.5)*16+Math.sin(age*4+i)*4; y=at[1]-age*29;
      } else {
        x=wrap(ox+m.u*v.w+t*(2+m.v*3)+Math.sin(t*.45+i)*3,v.w);
        y=wrap(oy+m.v*v.h-t*(2+m.u*4),v.h);
      }
      if (x<0 || x>=v.w || y<0 || y>=v.h) continue;
      const size=spark?Math.min(2,m.size):m.size;
      x=Math.round(x); y=Math.round(y);
      if (indoor) {
        const right=x+size-1, bottom=y+size-1;
        if (!indoorMotePixel(S,v,x,y) || (size>1 && (!indoorMotePixel(S,v,right,y) ||
            !indoorMotePixel(S,v,x,bottom) || !indoorMotePixel(S,v,right,bottom)))) continue;
      }
      g.globalAlpha=(spark ? .67 : indoor ? .56 : .17)*dim*(.25+.75*Math.sin(Math.PI*age));
      g.fillStyle=spark?'#fff1b2':indoor?'#deddf5':'#e6edb4';
      g.fillRect(x,y,size,size); counts.moteCount++;
    }
    g.restore();
  }

  function draw(ctx,S,view) {
    if (!enabled()) return;
    const start = performance.now(), {w,h,screen,shakeX,shakeY} = view;
    lastView = view;
    preset = location(S,view);
    // v0.77b (Claude): 코덱스 첫 값은 켜도 차이가 거의 안 보였다. 실내·던전은 세게, 들판은 약하게 키운다.
    const indoor = preset !== 'field' && preset !== 'wide' && preset !== 'steppe';
    const base = presets[preset], shadow = base[0], warm = base[2];
    const mul = Math.min(.55, base[1] * (indoor ? 2.6 : 1.8)), soft = Math.min(.5, base[3] * (indoor ? 2.4 : 1.8));
    const edge = Math.min(.6, base[4] * (indoor ? 2.8 : 2.2)), dark = Math.min(.58, base[5] * (indoor ? 2.7 : 1.5));
    ctx.save(); ctx.translate(-shakeX,-shakeY); ctx.imageSmoothingEnabled = true;
    // Keep the original underground falloff when only the grade or combat lights are enabled.
    const c = S.cave;
    if (c && !options.lights && !c.layout.boss && !c.layout.rest && DUNGEON.definitions[c.key].underground) {
      const radius = Math.max(64,178-c.floor*18), [sx,sy] = screen(S.p.x,S.p.y);
      const left = sx+shakeX-radius, top = sy+shakeY-radius, size = radius*2;
      ctx.globalAlpha = .25+(c.floor-1)*.05; ctx.fillStyle = '#09070c';
      ctx.beginPath(); ctx.rect(0,0,w,h); ctx.rect(left,top,size,size); ctx.fill('evenodd');
      ctx.drawImage(sprites.caveShade,left,top,size,size);
    }
    if (options.grade) {
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = shadow; ctx.globalAlpha = mul;
      ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = warm; ctx.globalAlpha = soft;
      ctx.fillRect(0,0,w,h);
      // A square mask becomes an ellipse. Cropping the outer 29% places its darkest part at the corners.
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = edge;
      ctx.drawImage(sprites.edge,19,19,90,90,0,0,w,h);
    }
    const low = options.quality === 'low', points = [], effects = [];
    let list = points, limit = low ? 10 : 24;
    // Keep the nearest visible sources. One body light always has a place in a melee.
    function offer(x,y,color,rx,ry,alpha,angle=0,kind='floor') {
      x += shakeX; y += shakeY;
      const extent = angle ? Math.max(rx,ry) : rx, height = angle ? extent : ry;
      if (x+extent<0 || x-extent>w || y+height<0 || y-height>h || !(alpha>0 && rx>0 && ry>0)) return;
      const near = list.find(t => t.kind === kind && !angle && !t.angle && t.color === color &&
        Math.abs(t.x-x)<18 && Math.abs(t.y-y)<12);
      if (near) {
        near.alpha = Math.max(near.alpha,alpha);
        near.rx = Math.max(near.rx,rx); near.ry = Math.max(near.ry,ry);
        return;
      }
      const distance = (x-w/2)**2 + (y-h/2)**2;
      const rank = kind === 'body' ? -Infinity : kind === 'flash' ? distance - w*w - h*h : distance;
      let index = list.length;
      if (index >= limit) {
        index = 0;
        for (let i=1;i<list.length;i++) if (list[i].rank>list[index].rank) index=i;
        if (rank>=list[index].rank) return;
      }
      list[index] = {x,y,color,rx,ry,alpha,angle,rank,kind};
    }
    function point(x,y,color,r,alpha,dy=0,ratio=.57,kind) {
      const [sx,sy] = screen(x,y);
      const lightTime=window.gfxPreview ? S.t*1000 : start;
      const flicker = color === 'flame' ? 1+.032*Math.sin(lightTime*.008+x)+.018*Math.sin(lightTime*.013+y) : 1;
      offer(sx,sy+dy,color,r*1.75*flicker,r*1.75*ratio*flicker,Math.min(1,alpha*1.5)*flicker,0,kind);
    }
    function lane(x,y,dx,dy,len,width,color) {
      const [ax,ay]=screen(x,y), [bx,by]=screen(x+dx*len,y+dy*len);
      offer((ax+bx)/2,(ay+by)/2,color,Math.hypot(bx-ax,by-ay)/2+16,12+26*width,.36,Math.atan2(by-ay,bx-ax),'lane');
    }
    if (options.lights) ambient(S, view, point);
    if (options.combat) {
      list = effects; limit = combatLimit();
      combat(S, view, window.gfxPreview ? 0 : start, point, lane);
    }
    bodyLight = effects.find(t => t.kind === 'body');
    if (bodyLight) { bodyLight.x -= shakeX; bodyLight.y -= shakeY; }
    pointCount = points.length; combatCount = effects.length;
    if (options.lights || effects.length > (bodyLight ? 1 : 0)) {
      const scale = low ? .25 : .5;
      const bw = Math.max(1,Math.ceil((ctx.canvas.width || w)*scale));
      const bh = Math.max(1,Math.ceil((ctx.canvas.height || h)*scale));
      if (buffer.width !== bw) buffer.width = bw;
      if (buffer.height !== bh) buffer.height = bh;
      brush.setTransform(bw/w,0,0,bh/h,0,0);
      brush.globalCompositeOperation = 'source-over'; brush.globalAlpha = 1;
      brush.clearRect(0,0,w,h);
      if (options.lights) {
        brush.fillStyle = '#18152c'; brush.globalAlpha = dark / layerOpacity; brush.fillRect(0,0,w,h);
        if (S.cave) liftShadows(brush,S,view);
      }
      brush.globalCompositeOperation = 'lighter';
      for (const light of points) stamp(brush,light);
      for (const light of effects) if (light !== bodyLight) stamp(brush,light);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = layerOpacity;
      ctx.drawImage(buffer,0,0,w,h);
    }
    ctx.restore();
    resetCounts();
    if (options.lights) {
      ctx.save();
      for (const light of points) if (light.kind === 'lamp') {
        ctx.globalAlpha=.85;
        ctx.drawImage(sprites.gold,light.x-shakeX-46,light.y-shakeY-23,92,46);
        counts.lampPools++;
      }
      ctx.restore();
    }
    if (options.occlusion && (S.cave || S.tower)) drawOcclusion(ctx,S,view);
    if (options.shadows) drawShadows(ctx,S,view);
    if (options.motes) drawMotes(ctx,S,view);
    lastSample=cursor; samples[cursor]=performance.now()-start;
    cursor=(cursor+1)%samples.length; count=Math.min(count+1,samples.length);
  }
  function drawBody(ctx) {
    if (!bodyLight) return;
    const start=performance.now();
    ctx.save(); ctx.imageSmoothingEnabled=true; ctx.globalCompositeOperation='screen';
    stamp(ctx,{...bodyLight,alpha:Math.min(.18,bodyLight.alpha)}); ctx.restore();
    samples[lastSample]+=performance.now()-start;
  }
  function stats() {
    let sum=0, maxMs=0;
    for (let i=0;i<count;i++) { sum+=samples[i]; maxMs=Math.max(maxMs,samples[i]); }
    return {...options,...counts,...totals,maskCount:masks.size,maskBytes,post:wantsPost() ? (post?.status ?? 'unsupported') : 'off',preset,frames:count,avgMs:count ? sum/count : 0,maxMs,points:pointCount,combatLights:combatCount};
  }
  function townLamps(rect, center, edge, garden, gate) {
    const town = [];
    for (const d of edge) if (d.kind === 'lamp') town.push({x:rect.x0+d.lx,y:rect.y0+d.ly,color:'flame',radius:65});
    for (const [key,x,y] of garden) if (key === 'streetlamp') town.push({x:rect.x0+x,y:rect.y0+y,color:'gold',radius:55});
    for (const key of ['shop','bench','smithy']) town.push({...center(key),key,level:key === 'shop' ? 2 : 1,
      color:key === 'shop' ? 'gold' : 'flame',radius:82});
    return {1:town,2:gate.map(([x,y])=>({x,y,color:'flame',radius:58}))};
  }
  let previewPage, previewFrame, repaintPreview;
  // about:blank inherits the parent origin, also when the game is opened from a local file.
  // Keep a copy before UI.init attaches listeners or inserts character cards.
  async function demo(name) {
    if (name==='close') {
      if (window.gfxPreview && window.parent!==window) return window.parent.GAME.gfx.demo('close');
      previewFrame?.remove(); previewFrame=null;
      return;
    }
    if (!['ashCamp','ashField','ashQuarry','ashKing','torchRoom','bossTell','town','fieldFight','cart','cartWalk','peddlerFight','peddlerSwing','skillBook','knightSlam','wizardBolt','lancerFlurry','berserkerSpin','dualFlurry','archerCounter','crossbowSnipe','throwerBomb','mageSpikes','peddlerBarrel','partySkills','beastfolk','guildBeastfolk','steppeBoss','steppeBoss2','raceScreen','steppeHerd','steppeCamp','steppeRaid'].includes(name)) throw Error('알 수 없는 장면 '+name);
    if (window.gfxPreview) {
      repaintPreview=window.RedPotionGfx.setupPreview(name);
      repaintPreview(); // Request the optional sprites for this scene.
      await PIXEL_ENV.whenReady();
      return repaintPreview();
    }
    previewFrame?.remove();
    const frame=document.createElement('iframe');
    frame.title='붉은 물약 화면 연출 미리보기';
    frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#19151d';
    previewFrame=frame; document.body.appendChild(frame);
    try {
      const child=frame.contentWindow, doc=child.document;
      doc.open(); child.gfxPreview=true;
      const ready=new Promise((resolve,reject)=>{ child.addEventListener('load',resolve,{once:true});
        child.addEventListener('error',e=>reject(Error(e.message)),{once:true}); });
      doc.write(previewPage); doc.close();
      await ready;
      if (previewFrame!==frame) return;
      child.GAME.gfx.set(options);
      child.addEventListener('keydown',e=>{if (e.key==='Escape') demo('close');},true);
      frame.focus();
      return await child.GAME.gfx.demo(name);
    } catch (error) {
      frame.remove(); if (previewFrame===frame) previewFrame=null;
      throw error;
    }
  }
  const api = {demo,
    set(value) {return previewFrame?.contentWindow.GAME?.gfx.set(value) ?? set(value);},
    stats() {return previewFrame?.contentWindow.GAME?.gfx.stats() ?? stats();}
  };
  return {api, releaseMasks, drawHitTint, drawSkill, drawSkillFx,
    get outfits(){return options.outfits;},
    get combatOn() { return options.quality !== 'off' && options.combat; },
    get effectsOff() { return options.quality === 'off'; },
    get bloom() { return options.bloom; },
    beginPost(source) { return post?.begin(source,wantsPost()); },
    presentPost(source,S) {
      const fighting = options.tilt && !S.p.dead && S.mons.some(m=>!m.dead && (m===S.p.target || (m.target && !m.target.isWall)));
      post.present(source,options,fighting);
    },
    rememberPage(html){previewPage=html;},get previewHTML(){return previewPage;},get previewing(){return !!previewFrame;},draw,drawBody,flash,townLamps,get active(){return enabled();},get shadows(){return options.quality !== 'off' && options.shadows;},get lights(){return options.quality !== 'off' && options.lights;}};
})();
