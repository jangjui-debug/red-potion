// game/에서 osascript -l JavaScript tools/v204a-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}
function phone(width, height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, width, height), '', 'party204a' + width);
  view.preferences.privateBrowsingEnabled = true;
  const setup = function () {
    if (window.gfxPreview) return;
    window.qaErrors = [];
    const error = console.error.bind(console);
    console.error = (...args) => { qaErrors.push(args.map(String).join(' ')); error(...args); };
    window.addEventListener('unhandledrejection', e => qaErrors.push(String(e.reason)));
    window.addEventListener('error', e => qaErrors.push(e.message + ' ' + e.lineno));
    window.qaFrames = []; window.requestAnimationFrame = fn => qaFrames.push(fn);
    const bag = new Map();
    Object.defineProperty(window, 'localStorage', {
      value: { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, String(v)), removeItem: k => bag.delete(k) },
    });
  };
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>', '<head><meta name="rp-dev"><script>(' + setup + ')()</script>'), url);
  function evaluate(code) {
    const result = view.stringByEvaluatingJavaScriptFromString('JSON.stringify((()=>{try{return {value:(()=>{' + code + '})()}}catch(e){return {error:String(e)+" "+e.stack}}})())').js;
    const parsed = JSON.parse(result);
    if (parsed.error) throw Error(parsed.error);
    return parsed.value;
  }
  for (let i = 0; i < 100 && !evaluate('return !!window.qaErrors && document.readyState==="complete"'); i++) spin(.1);
  function page(fn, ...args) {
    return evaluate('return (' + fn + ')(' + args.map(x => JSON.stringify(x)).join(',') + ')');
  }

  const summary = page(() => {
    function check(ok, msg) { if (!ok) throw Error(msg); }
    function touch(btn, label) {
      check(!!btn && !btn.hidden, '단추 없음 ' + label);
      btn.scrollIntoView({ block: 'center' });
      const r = btn.getBoundingClientRect();
      check(r.width >= 44 && r.height >= 44, '단추 44px 미만 ' + label + ' ' + [r.width, r.height]);
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      check(hit && (btn === hit || btn.contains(hit)), '단추 터치 가림 ' + label);
      btn.click();
    }

    // 1. 프롤로그 건너뛰기로 시작 → 동료 0명 확인
    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('knight', false, 'male', 'human');
    skip.click();
    GAME.resize();
    const w = GAME.S.world, p = w.localActor;
    for (const k in DATA.NESTS) GAME.nestSt(k).peace = 3600;
    check(GAME.S.stage === 2 && w.fieldHorde.layoutVersion === 200, '넓은 분지 시작');
    check(w.fieldHorde.party.length === 0, '건너뛰기 시작 시 동료 0명');

    // 2. 성안 상점 단추(#shop-party): 무료 기본 동료 2명 데려가기 + 두고 가기/데려가기 터치
    { const d = GAME.wellDoor(); p.x = d.x; p.y = d.y; }
    GAME.update(.05); GAME.draw(); UI.update();
    UI.toggleShop();
    check(!document.getElementById('shop').classList.contains('hidden'), '성안 상점 열림');
    const shopBtn = document.getElementById('shop-party');
    check(shopBtn.textContent.includes('기본 동료 2명 무료 데려가기'), '무료 영입 문구');
    touch(shopBtn, '상점 무료 동료 영입');
    check(GAME.fieldPartyOf(p).members.join(',') === '0,3' && w.fieldHorde.party.length === 2, '2명 합류');
    check(shopBtn.textContent.includes('데려가기 중 (2명)'), '데려가기 중 표시');
    touch(shopBtn, '상점 두고 가기');
    check(p.fieldParty.enabled === false && w.fieldHorde.party.length === 0, '두고 가기 적용');
    touch(shopBtn, '상점 다시 데려가기');
    check(p.fieldParty.enabled === true && w.fieldHorde.party.length === 2, '다시 데려가기 적용');
    UI.toggleShop();

    // 3. 성안 여관 단추(#inn-party) 터치 확인
    UI.openInn(p, w);
    const inn = document.getElementById('pane-inn'), innBtn = document.getElementById('inn-party');
    check(inn.open && !innBtn.hidden, '여관 동료 단추 표시');
    touch(innBtn, '여관 두고 가기');
    check(p.fieldParty.enabled === false && w.fieldHorde.party.length === 0, '여관 두고 가기 적용');
    touch(innBtn, '여관 데려가기');
    check(p.fieldParty.enabled === true && w.fieldHorde.party.length === 2, '여관 데려가기 적용');
    document.getElementById('inn-close').click();
    check(!inn.open, '여관 닫힘');

    // 4. 고향(샘골 마을) 상점에서도 동료 단추 터치 확인
    check(GAME.takeCoachHomeland('spring_hollow') && GAME.mapRegion === 'home:spring_hollow', '고향 이동');
    GAME.update(.05); GAME.draw(); UI.update();
    UI.openShop('shop');
    check(!document.getElementById('shop').classList.contains('hidden'), '고향 상점 열림');
    touch(shopBtn, '고향 두고 가기');
    check(p.fieldParty.enabled === false, '고향 두고 가기 적용');
    touch(shopBtn, '고향 데려가기');
    check(p.fieldParty.enabled === true, '고향 데려가기 적용');
    UI.toggleShop();
    [p.x, p.y] = DATA.HOMELANDS.spring_hollow.parentLink.homeAt;
    GAME.update(.1); GAME.resize();

    // 5. 시험 창(#dev-panel) "들판 동료 0/2/4명" 순환 단추 터치 확인
    const devOpen = document.getElementById('dev-open');
    touch(devOpen, '시험 창 열기');
    const devBtn = document.querySelector('[data-act="fieldPartyDev"]');
    check(devBtn && devBtn.textContent.includes('들판 동료 0/2/4명'), '시험 창 동료 단추 문구');
    touch(devBtn, '시험 창 2→4');
    check(w.fieldHorde.party.length === 4, '순환 4명');
    touch(devBtn, '시험 창 4→0');
    check(w.fieldHorde.party.length === 0, '순환 0명');
    touch(devBtn, '시험 창 0→2');
    check(w.fieldHorde.party.length === 2, '순환 2명');
    touch(devBtn, '시험 창 2→4');
    check(w.fieldHorde.party.length === 4, '순환 다시 4명');
    document.querySelector('#dev-panel [data-close]').click();

    // 6. 넓은 들판 그리기 · 체력 막대 단추 비겹침 · 빨강 금지 · 프레임 부담 검사
    GAME.dispatch({ type: 'fieldCamp', actorId: p.id });
    for (let i = 0; i < 15; i++) GAME.update(.05);
    w.fieldHorde.party[0].hp = Math.max(2, Math.floor(w.fieldHorde.party[0].maxhp * .55));
    w.fieldHorde.party[3].hp = 1;
    w.fieldHorde.party[3].restUntil = w.t + 3.5;
    HordeControls.leaveEscape();
    UI.update();
    GAME.resize();
    GAME.draw();

    const cv = document.getElementById('view'), ctx = cv.getContext('2d');
    const dpr = cv.width / (cv.clientWidth || innerWidth);
    const bars = w.fieldHorde.allyBars || [];
    check(bars.length === 4, '동료 4명 머리 위 체력 막대 기록 ' + bars.length);

    function visibleControlRects() {
      const out = [];
      const sel = '#two-red, #two-blue, #two-auto, .two-orb, #field-skills, #bottom, #hud, #info-toggle, #quick-recall, #well-quick, #homeland-pill, #gate-nav, #escape-skip, #escape-dev, #guide-pill, #dev-open, #vpad, #vbtns button';
      for (const el of document.querySelectorAll(sel)) {
        if (!el || el.hidden) continue;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight) {
          out.push([el.id || el.className, r]);
        }
      }
      return out;
    }
    function assertNoOverlap(tag) {
      const controls = visibleControlRects();
      check(controls.length >= 3, '화면 조작 단추 표시 ' + controls.length);
      for (const b of w.fieldHorde.allyBars) {
        check(b.x >= 0 && b.y >= 0 && b.x + b.width <= innerWidth + 1 && b.y + b.height <= innerHeight + 1, '막대 화면 경계 ' + tag);
        for (const [id, r] of controls) {
          const hit = b.x < r.right && b.x + b.width > r.left && b.y < r.bottom && b.y + b.height > r.top;
          check(!hit, '동료 체력 막대와 단추 겹침 ' + tag + ' ' + id + ' ' + JSON.stringify([b, r]));
        }
        // 막대 픽셀 확인: 실제로 그려졌고 적/경보 빨강(R>190, G<75, B<75)이 없어야 한다.
        const sx = Math.max(0, Math.floor(b.x * dpr)), sy = Math.max(0, Math.floor(b.y * dpr));
        const sw = Math.max(1, Math.min(cv.width - sx, Math.ceil(b.width * dpr)));
        const sh = Math.max(1, Math.min(cv.height - sy, Math.ceil(b.height * dpr)));
        const img = ctx.getImageData(sx, sy, sw, sh).data;
        let hasBarInk = false;
        for (let i = 0; i < img.length; i += 4) {
          const R = img[i], Gc = img[i + 1], B = img[i + 2], A = img[i + 3];
          check(A === 255, '빈 픽셀');
          check(!(R > 190 && Gc < 75 && B < 75), '동료 막대 빨강 금지 위반 ' + [R, Gc, B]);
          if (B > R + 15 || (R < 60 && Gc < 70 && B < 80)) hasBarInk = true;
        }
        check(hasBarInk, '동료 체력 막대 픽셀 확인 ' + tag);
      }
    }
    assertNoOverlap('기본교전');
    window.qaReadyForShot = true;

    // 화면 아래쪽(#two-auto / .two-orb 근처)과 왼쪽 위(#hud 근처)에 동료를 두어도 단추와 겹치지 않아야 한다.
    w.fieldHorde.party[0].x = p.x + 1.8; w.fieldHorde.party[0].y = p.y + 1.8;
    w.fieldHorde.party[1].x = p.x - 2.6; w.fieldHorde.party[1].y = p.y - 1.4;
    GAME.draw();
    assertNoOverlap('경계배치');

    // 30프레임 연속 갱신+그리기 부담 측정 (동료 0명 대비 동료 4명 그리기 부담 비교)
    let t4 = performance.now();
    for (let i = 0; i < 30; i++) {
      GAME.update(1 / 60);
      GAME.draw();
    }
    const avg4 = (performance.now() - t4) / 30;
    p.fieldParty.enabled = false;
    HordeTrial.party(p, w, 0, { allyOpen: () => true, safe: () => false, inTown: () => false });
    let t0 = performance.now();
    for (let i = 0; i < 30; i++) {
      GAME.update(1 / 60);
      GAME.draw();
    }
    const avg0 = (performance.now() - t0) / 30;
    p.fieldParty.enabled = true;
    check(avg4 < Math.max(60, avg0 * 1.45 + 8), '폰 그리기 프레임 과부하 0명=' + avg0.toFixed(2) + 'ms 4명=' + avg4.toFixed(2) + 'ms');
    check(!qaErrors.length, '콘솔 오류 ' + JSON.stringify(qaErrors));
    return '0명 ' + avg0.toFixed(1) + 'ms→4명 ' + avg4.toFixed(1) + 'ms';
  });
  const dir = $.NSURL.fileURLWithPath(root + '/검사화면');
  $.NSFileManager.defaultManager.createDirectoryAtURLWithIntermediateDirectoriesAttributesError(dir, true, $({}), null);
  const rect = view.bounds, rep = view.bitmapImageRepForCachingDisplayInRect(rect);
  view.cacheDisplayInRectToBitmapImageRep(rect, rep);
  if (!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(root + '/검사화면/v204a_' + width + 'x' + height + '_들판파티.png', true)) {
    throw Error('촬영 실패');
  }
  return width + '×' + height + '(' + summary + ')';
}
function run() {
  return [[390, 844], [844, 390]].map(([w, h]) => phone(w, h)).join(' · ');
}
