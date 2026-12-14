// 붉은 물약 · WebGL 1 후처리. 설정 두 개가 모두 꺼져 있으면 캔버스도 만들지 않는다.
window.RedPotionPost = (() => {
  'use strict';
  const tuning = {
    threshold: .76, neutralThreshold: .92, chromaLow: .23, chromaHigh: .28, bloomGain: 1.35, bloomRadius: .012,
    topBand: .18, bottomBand: .14, tiltRadius: .006, tiltMix: .80,
    bloomOpacity: .22, bloomCeiling: .96, maxSide: 1600
  };
  const varyingUV = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    varying highp vec2 uv;
    #else
    varying mediump vec2 uv;
    #endif`;
  const vertex = `
    attribute vec2 position;
    ${varyingUV}
    void main() {
      gl_Position = vec4(position, 0., 1.);
      uv = position * .5 + .5;
    }`;
  const header = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    ${varyingUV}
    uniform sampler2D scene;
  `;
  const extract = header + `
    uniform vec2 stepUV;
    uniform float threshold;
    uniform float neutralThreshold;
    uniform vec2 chromaBand;
    void main() {
      vec3 sum = vec3(0.);
      for (int y=0; y<4; y++) for (int x=0; x<4; x++) {
        vec3 c = texture2D(scene, uv + (vec2(float(x), float(y))-1.5)*stepUV).rgb;
        float peak = max(c.r, max(c.g, c.b));
        float bright = mix(peak, dot(c, vec3(.21,.72,.07)), .17);
        float chroma = peak - min(c.r, min(c.g, c.b));
        float chromatic = smoothstep(chromaBand.x, chromaBand.y, chroma);
        float neutral = smoothstep(neutralThreshold, 1., bright);
        sum += c * mix(neutral, smoothstep(threshold, threshold+.14, bright), chromatic);
      }
      gl_FragColor = vec4(sum / 16., 1.);
    }`;
  const spread = header + `
    uniform vec2 reach;
    void main() {
      vec3 sum = vec3(0.);
      for (int y=-2; y<=2; y++) for (int x=-2; x<=2; x++) {
        float weight = (3.-abs(float(x)))*(3.-abs(float(y)));
        sum += weight * texture2D(scene, uv + vec2(float(x),float(y))*.5*reach).rgb;
      }
      gl_FragColor = vec4(sum / 81., 1.);
    }`;
  const finish = header + `
    uniform sampler2D bloom;
    uniform float gain;
    uniform vec2 bands;
    uniform vec2 radius;
    uniform float topScale;
    uniform float tiltMix;
    void main() {
      float top = smoothstep(1.-bands.x, 1., uv.y);
      float bottom = 1.-smoothstep(0., bands.y, uv.y);
      float edge = max(top, bottom);
      vec3 base = texture2D(scene, uv).rgb;
      vec3 color = base;
      float opacity = 0.;
      if (edge > 0. && tiltMix > 0.) {
        vec2 r = radius * max(top * topScale, bottom);
        vec3 sum = vec3(0.);
        for (int y=-1; y<=1; y++) for (int x=-1; x<=1; x++) {
          vec2 dir = vec2(float(x),float(y));
          sum += texture2D(scene, uv + r * dir / max(1.,length(dir))).rgb;
        }
        opacity = tiltMix * edge;
        color = mix(base, sum / 9., opacity);
      }
      vec3 glow = vec3(0.);
      if (gain > 0.) glow = min(vec3(${tuning.bloomOpacity}), texture2D(bloom, uv).rgb * gain);
      float halo = max(glow.r, max(glow.g, glow.b));
      if (halo > 0.) {
        color = min(vec3(${tuning.bloomCeiling}), color + (1.-color)*glow);
        // The overlay also needs enough alpha to bring a white source down to the ceiling.
        opacity = max(1.-${tuning.bloomCeiling}, opacity + (1.-opacity)*halo);
      }
      // Premultiplied overlay. Clear focus pixels show the original full-DPR canvas.
      gl_FragColor = vec4(color - (1.-opacity)*base, opacity);
    }`;

  let view, ink, pen, gl, programs, world, bright, halo, fb, maxTexture;
  let status = 'off', failure = '', allocation = '';
  function hide(reason) {
    if (view && !view.hidden) view.hidden = true;
    status = reason;
  }
  function fail(error) {
    if (gl?.isContextLost?.()) { failure = 'lost'; }
    else {
      const message = String(error.message || error).replace(/\s+/g,' ').trim();
      failure = 'error:' + message;
      console.warn('[붉은 물약 post] ' + message);
    }
    hide(failure);
  }
  function program(fragment, names) {
    const pipeline = gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) || '셰이더 컴파일 실패');
      gl.attachShader(pipeline,shader); gl.deleteShader(shader);
    }
    gl.bindAttribLocation(pipeline,0,'position'); gl.linkProgram(pipeline);
    if (!gl.getProgramParameter(pipeline,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pipeline) || '셰이더 연결 실패');
    const p = {pipeline};
    for (const name of names) {
      p[name] = gl.getUniformLocation(pipeline,name);
      if (p[name] === null) throw Error('유니폼 누락 ' + name);
    }
    return p;
  }
  function texture(filter) {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
    for (const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,key,filter);
    for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    return tex;
  }
  function init(source) {
    if (!window.WebGLRenderingContext) { failure = 'unsupported'; return; }
    view = document.createElement('canvas');
    view.className = 'post-layer'; view.hidden = true;
    view.addEventListener('webglcontextlost', ev => {
      ev.preventDefault(); failure = 'lost'; hide(failure);
    });
    view.addEventListener('webglcontextrestored', () => {
      // The next enabled frame recreates every GPU object.
      view.remove(); view = gl = null;
      failure = allocation = ''; status = 'off';
    });
    gl = view.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
    if (!gl) { failure = 'unsupported'; return; }
    programs = [
      program(extract,['scene','stepUV','threshold','neutralThreshold','chromaBand']),
      program(spread,['scene','reach']),
      program(finish,['scene','bloom','gain','bands','radius','topScale','tiltMix'])
    ];
    const tri = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,tri);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.enableVertexAttribArray(0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.disable(gl.DITHER);
    maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    world = texture(gl.NEAREST); bright = texture(gl.LINEAR); halo = texture(gl.LINEAR);
    fb = gl.createFramebuffer();
    ink ||= document.createElement('canvas'); ink.className = 'post-layer'; ink.hidden = true;
    pen = ink.getContext('2d');
    if (!pen) throw Error('표시용 2D 캔버스 없음');
    source.after(view,ink);
  }
  function begin(source, enabled) {
    if (!enabled || failure) {
      hide(enabled ? failure : 'off');
      if (ink && !ink.hidden) ink.hidden = true;
      return null;
    }
    try {
      if (!gl) init(source);
      if (failure) { hide(failure); return null; }
      if (ink.width !== source.width) ink.width = source.width;
      if (ink.height !== source.height) ink.height = source.height;
      pen.setTransform(1,0,0,1,0,0); pen.clearRect(0,0,ink.width,ink.height);
      pen.imageSmoothingEnabled = false;
      if (ink.hidden) ink.hidden = false;
      return pen;
    } catch (error) { fail(error); return null; }
  }
  function storage(tex,w,h) {
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  }
  function target(tex) {
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  }
  function pass(p,tex) {
    gl.useProgram(p.pipeline);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(p.scene,0);
  }
  function present(source, options, fighting) {
    try {
      const sw = source.width, sh = source.height;
      if (Math.max(sw,sh)>maxTexture) throw Error('원본 텍스처 크기 초과');
      const scale = Math.min(1,tuning.maxSide/Math.max(sw,sh));
      const w = Math.max(1,Math.round(sw*scale)), h = Math.max(1,Math.round(sh*scale));
      const bw = Math.max(1,Math.ceil(w/4)), bh = Math.max(1,Math.ceil(h/4));
      const key = sw+'x'+sh+'/'+options.bloom;
      if (allocation !== key) {
        if (view.width!==w) view.width=w;
        if (view.height!==h) view.height=h;
        gl.activeTexture(gl.TEXTURE0); storage(world,sw,sh);
        if (options.bloom) for (const tex of [bright,halo]) {
          storage(tex,bw,bh); target(tex);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('빛 번짐 버퍼 생성 실패');
        }
        if (gl.getError()!==gl.NO_ERROR) throw Error('텍스처 생성 실패');
        allocation = key;
      }
      const [cut,blur,out] = programs;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,world);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
      if (options.bloom) {
        target(bright); gl.viewport(0,0,bw,bh); pass(cut,world);
        gl.uniform2f(cut.stepUV,.25/bw,.25/bh); gl.uniform1f(cut.threshold,tuning.threshold);
        gl.uniform1f(cut.neutralThreshold,tuning.neutralThreshold);
        gl.uniform2f(cut.chromaBand,tuning.chromaLow,tuning.chromaHigh);
        gl.drawArrays(gl.TRIANGLES,0,3);
        target(halo); pass(blur,bright);
        gl.uniform2f(blur.reach,tuning.bloomRadius*h/w,tuning.bloomRadius);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,w,h); pass(out,world);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,options.bloom ? halo : world);
      gl.uniform1i(out.bloom,1); gl.uniform1f(out.gain,options.bloom ? tuning.bloomGain : 0);
      gl.uniform2f(out.bands,tuning.topBand,tuning.bottomBand);
      gl.uniform2f(out.radius,tuning.tiltRadius*h/w,tuning.tiltRadius);
      gl.uniform1f(out.topScale,fighting ? .5 : 1); gl.uniform1f(out.tiltMix,options.tilt ? tuning.tiltMix : 0);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if (gl.isContextLost()) { failure = 'lost'; hide(failure); }
      else {
        if (view.hidden) view.hidden = false;
        status = 'on';
      }
    } catch (error) { fail(error); }
  }
  return {begin,present,off(){hide('off');},get status(){return status;}};
})();
