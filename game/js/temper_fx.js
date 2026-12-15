// v2.31d 재련(담금질) 연출 — 주인 요청(12-15): "검 강화 게임처럼 찰지게". 특정 게임을 베끼지 않고 장르의 손맛 원리만:
//   ① 망치 세 번(불꽃·흔들림·쇳소리, 점점 세게) ② 옵션 이름·숫자가 슬롯처럼 돌다 느려지며 멈춤 ③ 결과 등급별 마무리(최상급 = 금빛 번쩍·큰 소리)
//   결과는 이미 정해져 있다(연출만). 누르면 바로 끝. 빨강·진한 주황은 안 쓴다(금·흰·청록·연두·회색).
window.TemperFX = (() => {
  const COL = { top: '#ffd166', up: '#9be37a', same: '#9aa4b2', down: '#9aa4b2', spark: ['#fff6d8', '#ffd166', '#ffe9a8', '#bff7ea'] };
  let css = false, cur = null;
  function style() {
    if (css) return; css = true;
    const s = document.createElement('style');
    s.textContent = `
.tfx{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(8,10,14,.72);font-family:inherit;touch-action:manipulation}
.tfx-box{position:relative;width:min(86vw,360px);padding:18px 14px 16px;border:3px solid #6b7480;background:#1b1f26;box-shadow:0 0 0 2px #0b0d10,0 10px 40px rgba(0,0,0,.6);text-align:center;color:#e8edf2}
.tfx-name{font-size:14px;color:#cfd6dd;margin-bottom:6px}
.tfx-cv{display:block;width:100%;height:130px;margin:0 0 6px}
.tfx-reel{height:46px;line-height:46px;margin:4px 0;border:2px solid #3a414a;background:#0f1216;font-size:20px;font-weight:bold;letter-spacing:.5px;overflow:hidden;white-space:nowrap}
.tfx-reel.blur{color:#c7cfd6;text-shadow:0 -6px 0 rgba(199,207,214,.25),0 6px 0 rgba(199,207,214,.25)}
.tfx-tag{height:26px;font-size:18px;font-weight:bold;opacity:0;transform:scale(.6)}
.tfx-tag.on{animation:tfxPop .38s cubic-bezier(.2,1.6,.5,1) forwards}
@keyframes tfxPop{to{opacity:1;transform:scale(1)}}
.tfx-sub{font-size:12px;color:#9aa4b2;min-height:16px}
.tfx-shake{animation:tfxShake .16s linear}
@keyframes tfxShake{0%,100%{transform:translate(0,0)}25%{transform:translate(-3px,2px)}50%{transform:translate(3px,-2px)}75%{transform:translate(-2px,-1px)}}
.tfx-flash{position:absolute;inset:0;pointer-events:none;opacity:0}
.tfx-flash.on{animation:tfxFlash .7s ease-out}
@keyframes tfxFlash{0%{opacity:.85}100%{opacity:0}}
.tfx-hint{margin-top:8px;font-size:11px;color:#6b7480}`;
    document.head.appendChild(s);
  }
  const sfx = (k, a) => { try { window.GAME?.SFX?.[k]?.(a); } catch {} };
  // ---- 모루 장면(캔버스): 망치 궤적·달궈지는 쇠·불꽃 입자·충격 고리·최상급 빛살 ----
  function scene(cv) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = 300, H = 130, g = cv.getContext('2d');
    cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr);
    const P = [], rings = [], AX = 150, AY = 92;   // 모루 위 치는 자리
    let heat = 0, swing = 1.15, swingFrom = 1.15, swingTo = 1.15, swingT0 = 0, swingDur = 1, rays = 0, raysCol = '#ffd166', last = performance.now(), raf = 0, alive = true;
    const S = {
      hit(power, now) {   // 망치가 닿는 순간
        heat = Math.min(1, heat + .34);
        for (let i = 0; i < 10 + power * 10; i++) { const a = -Math.PI * (.08 + Math.random() * .84), v = 90 + Math.random() * 170 * (0.7 + power * .5); P.push({ x: AX + (Math.random() - .5) * 14, y: AY - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .45 + Math.random() * .5, t: 0, c: COL.spark[i % 4], s: 1.5 + Math.random() * 1.6 }); }
        rings.push({ t: 0, r0: 6, c: 'rgba(255,233,168,' });
      },
      raise(now, dur) { swingFrom = swing; swingTo = 1.15; swingT0 = now; swingDur = dur; },
      strike(now, dur) { swingFrom = swing; swingTo = -.08; swingT0 = now; swingDur = dur; },
      burst(kind) {
        const n = kind === 'top' ? 70 : 26, cols = kind === 'top' ? COL.spark : ['#d9f7c8', '#9be37a', '#fff6d8', '#bff7ea'];
        for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * (kind === 'top' ? 260 : 150); P.push({ x: AX, y: AY - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: .7 + Math.random() * .7, t: 0, c: cols[i % 4], s: 1.6 + Math.random() * 2 }); }
        rings.push({ t: 0, r0: 10, c: kind === 'top' ? 'rgba(255,209,102,' : 'rgba(155,227,122,' });
        if (kind === 'top') { rays = 1; raysCol = '#ffd166'; heat = 1; }
      },
      stop() { alive = false; cancelAnimationFrame(raf); }
    };
    const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
    function draw(now) {
      if (!alive) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const k = (now - swingT0) / swingDur; swing = swingFrom + (swingTo - swingFrom) * (swingTo < swingFrom ? Math.min(1, k) ** 2 : ease(k));
      g.clearRect(0, 0, W, H);
      // 빛살(최상급)
      if (rays > 0) {
        g.save(); g.translate(AX, AY - 8); g.rotate(now / 900); g.globalAlpha = rays * .55;
        for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); const gr = g.createLinearGradient(0, 0, 0, -120); gr.addColorStop(0, raysCol); gr.addColorStop(1, 'rgba(255,209,102,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.lineTo(16, -120); g.lineTo(-16, -120); g.fill(); }
        g.restore(); rays = Math.max(0, rays - dt * .45);
      }
      // 바닥 그림자
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(AX, 122, 82, 6, 0, 0, Math.PI * 2); g.fill();
      // 모루(몸통·뿔·윗면 빛)
      g.fillStyle = '#3d444d'; g.beginPath(); g.moveTo(AX - 40, 122); g.lineTo(AX + 40, 122); g.lineTo(AX + 26, 104); g.lineTo(AX - 26, 104); g.fill();
      g.fillStyle = '#4d5560'; g.fillRect(AX - 18, 98, 36, 8);
      g.fillStyle = '#59626e'; g.beginPath(); g.moveTo(AX - 64, AY); g.quadraticCurveTo(AX - 54, AY + 9, AX - 36, AY + 8); g.lineTo(AX + 50, AY + 8); g.lineTo(AX + 50, AY); g.closePath(); g.fill();
      g.fillStyle = '#8994a1'; g.fillRect(AX - 40, AY, 90, 2);
      // 달궈지는 쇠(흰빛·금빛 — 빨강 대신)
      const hc = heat; g.save();
      if (hc > 0) { g.shadowColor = 'rgba(255,214,120,' + (.35 + hc * .5) + ')'; g.shadowBlur = 8 + hc * 18; }
      const bar = g.createLinearGradient(AX - 26, 0, AX + 26, 0);
      bar.addColorStop(0, hc > .1 ? 'rgba(255,233,168,' + (.5 + hc * .5) + ')' : '#aab4bf'); bar.addColorStop(.5, hc > .1 ? '#fffaf0' : '#cfd8e0'); bar.addColorStop(1, hc > .1 ? 'rgba(255,209,102,' + (.5 + hc * .5) + ')' : '#aab4bf');
      g.fillStyle = bar; g.fillRect(AX - 28, AY - 6, 56, 6); g.restore();
      heat = Math.max(0, heat - dt * .18);
      // 충격 고리
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const q = r.t / .45; if (q >= 1) { rings.splice(i, 1); continue; } g.strokeStyle = r.c + (1 - q) * .9 + ')'; g.lineWidth = 3 * (1 - q) + .5; g.beginPath(); g.ellipse(AX, AY - 2, r.r0 + q * 70, (r.r0 + q * 70) * .32, 0, 0, Math.PI * 2); g.stroke(); }
      // 망치(손잡이 축은 오른쪽 위) + 내려칠 때 잔상
      const pivot = { x: AX + 70, y: AY - 6 }, L = 66;
      const drawHammer = (ang, alpha) => {
        g.save(); g.globalAlpha = alpha; g.translate(pivot.x, pivot.y); g.rotate(Math.PI + ang);
        g.fillStyle = '#7a5a3a'; g.fillRect(-2, -2, L, 5);                // 손잡이
        g.fillStyle = '#6f7884'; g.fillRect(L - 4, -11, 16, 26);          // 머리
        g.fillStyle = '#a3adb8'; g.fillRect(L - 4, -11, 16, 4);
        g.fillStyle = '#4f565f'; g.fillRect(L + 9, -11, 3, 26);
        g.restore();
      };
      if (swingTo < swingFrom && k < 1.05) for (let i = 1; i <= 4; i++) drawHammer(swing + i * .13 * Math.min(1, k * 2), .16 - i * .03);
      drawHammer(swing, 1);
      // 불꽃 입자(빛 더하기)
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } p.vy += 420 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > 121) { p.y = 121; p.vy *= -.35; }
        const a = 1 - p.t / p.life; g.globalAlpha = a; g.fillStyle = p.c; g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); g.globalAlpha = a * .35; g.fillRect(p.x - p.vx * .02, p.y - p.vy * .02, p.s * .8, p.s * .8); }
      g.restore();
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return S;
  }
  // o = {name, cands:[{label,low,high}], result:{label,value}, kind:'top'|'up'|'same'|'down', subText, onDone}
  function play(o) {
    if (typeof document === 'undefined' || !document.body) { o.onDone?.(); return; }
    style(); stop();
    const el = document.createElement('div'); el.className = 'tfx';
    el.innerHTML = '<div class="tfx-box"><div class="tfx-flash"></div><div class="tfx-name"></div><canvas class="tfx-cv"></canvas><div class="tfx-reel blur">…</div><div class="tfx-tag"></div><div class="tfx-sub"></div><div class="tfx-hint">누르면 바로 보기</div></div>';
    el.querySelector('.tfx-name').textContent = o.name || '';
    document.body.appendChild(el);
    const box = el.querySelector('.tfx-box'), sc = scene(el.querySelector('.tfx-cv')), reel = el.querySelector('.tfx-reel'), tag = el.querySelector('.tfx-tag'), sub = el.querySelector('.tfx-sub');
    const timers = [], at = (ms, f) => timers.push(setTimeout(f, ms));
    const cands = o.cands?.length ? o.cands : [o.result];
    const randText = () => { const c = cands[Math.floor(Math.random() * cands.length)]; const v = c.low != null ? c.low + Math.floor(Math.random() * (c.high - c.low + 1)) : c.value; return c.label + ' +' + v; };
    let done = false;
    const finish = () => {
      if (done) return; done = true; timers.forEach(clearTimeout);
      reel.classList.remove('blur'); reel.textContent = o.result.label + ' +' + o.result.value;
      const k = o.kind || 'same', c = COL[k];
      reel.style.color = c; reel.style.borderColor = k === 'top' ? '#ffd166' : k === 'up' ? '#9be37a' : '#3a414a';
      tag.textContent = k === 'top' ? '✦ 최상급! ✦' : k === 'up' ? '▲ 상승' : k === 'same' ? '= 비슷' : '▽ 아쉬움'; tag.style.color = c; tag.classList.add('on');
      sub.textContent = o.subText || '';
      if (k === 'top' || k === 'up') { const f = el.querySelector('.tfx-flash'); f.style.background = k === 'top' ? 'radial-gradient(circle,#fff6d8,rgba(255,209,102,.55) 45%,transparent 75%)' : 'radial-gradient(circle,rgba(155,227,122,.55),transparent 70%)'; f.classList.add('on'); sc.burst(k); }
      if (k === 'top') { box.classList.remove('tfx-shake'); void box.offsetWidth; box.classList.add('tfx-shake'); }
      sfx('temperReveal', k);
      el.querySelector('.tfx-hint').textContent = '누르면 닫기';
      timers.push(setTimeout(stop, k === 'top' ? 2200 : 1500));
    };
    // 망치 세 번(점점 세게) + 돌던 슬롯이 느려지며 멈춤
    const hits = [0, 360, 720];
    sc.raise(performance.now(), 1);
    hits.forEach((ms, i) => {
      at(ms, () => sc.strike(performance.now(), 90));
      at(ms + 90, () => {
        sc.hit(i, performance.now());
        box.classList.remove('tfx-shake'); void box.offsetWidth; box.classList.add('tfx-shake');
        sfx('temperHit', i);
      });
      at(ms + 150, () => sc.raise(performance.now(), 190));
    });
    let t = 60, ms = 80;
    while (ms < 1500) { at(ms, () => { reel.textContent = randText(); sfx('temperTick'); }); ms += t; t = Math.min(190, t * 1.12); }
    at(1560, finish);
    el.addEventListener('pointerdown', () => done ? stop() : finish());
    cur = { el, timers, onDone: o.onDone, sc };
  }
  function stop() {
    if (!cur) return;
    const c = cur; cur = null; c.timers.forEach(clearTimeout); c.sc?.stop(); c.el.remove(); c.onDone?.();
  }
  // 결과 등급: 같은 키 범위 맨 위면 최상급, 점수 올랐으면 상승
  function kindOf(score0, score1, value, top) { return value >= top ? 'top' : score1 > score0 ? 'up' : score1 === score0 ? 'same' : 'down'; }
  return { play, stop, kindOf, get playing() { return !!cur; } };
})();
