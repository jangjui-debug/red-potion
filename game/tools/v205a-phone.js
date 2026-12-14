// game/에서 osascript -l JavaScript tools/v205a-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}

function phone(width, height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, width, height), '', 'sheet205a' + width + 'x' + height);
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

  const dir = $.NSURL.fileURLWithPath(root + '/검사화면');
  $.NSFileManager.defaultManager.createDirectoryAtURLWithIntermediateDirectoriesAttributesError(dir, true, $({}), null);
  function capture(tag) {
    if (!((width === 390 && height === 844) || (width === 844 && height === 390))) return;
    spin(.08);
    page(() => { GAME.draw(); UI.update(); });
    spin(.05);
    const rect = view.bounds, rep = view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect, rep);
    const outPath = root + '/검사화면/v205a_' + width + 'x' + height + '_' + tag + '.png';
    if (!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(outPath, true)) {
      throw Error('촬영 실패 ' + outPath);
    }
  }

  // 1. 제목 및 들판(two-active) 시작 확인 + #home-bar 숨김 + #hud .who / #kit-open / #skills-open 연결 확인
  page(() => {
    window.check = (ok, msg) => { if (!ok) throw Error(msg); };
    window.frameNow = () => {
      GAME.resize();
      dispatchEvent(new Event('resize'));
      GAME.draw();
      UI.update();
    };
    window.parseRgb = str => {
      const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [+m[1], +m[2], +m[3]] : null;
    };
    window.assertNotRedColor = (str, label) => {
      const rgb = parseRgb(str);
      if (!rgb) return;
      const [r, g, b] = rgb;
      check(!(r > 180 && g < 85 && b < 85), '빨간색 금지 위반 ' + label + ' ' + str);
    };
    window.assertNoOverflow = tag => {
      for (const el of [document.documentElement, document.body, ...document.querySelectorAll('#hero-sheet, #hero-sheet .hero-pane-sheet, #kit-items, #stat-items, #skill-book, #home-bar')]) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 밖 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [r.left, r.right, innerWidth]);
      }
    };
    window.touchBtn = (btn, label) => {
      check(!!btn && !btn.hidden, '단추 없음 ' + label);
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = btn.getBoundingClientRect();
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + label + ' ' + [r.width, r.height]);
      check(r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, '단추 경계 밖 ' + label + ' ' + JSON.stringify(r));
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(hit && (btn === hit || btn.contains(hit)), '단추 가림 ' + label + ' hit=' + (hit?.id || hit?.tagName));
      btn.click();
    };
    window.checkSheetButtons = tag => {
      assertNoOverflow(tag);
      const sheet = document.getElementById('hero-sheet');
      check(sheet.open, '통합 창 닫혀 있음 ' + tag);
      check(!sheet.textContent.includes('수리'), '수리 단추/문구 금지 위반 ' + tag);
      const scroller = sheet.querySelector('.hero-tab-pane:not([hidden]) .hero-pane-sheet');
      const clip = scroller.getBoundingClientRect();
      const allBtns = [...sheet.querySelectorAll('button')].filter(b => {
        if (b.hidden || b.closest('[hidden]')) return false;
        const st = getComputedStyle(b);
        return st.display !== 'none' && st.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
      });
      check(allBtns.length >= 4, '창 안 단추 부족 ' + tag);
      for (const b of allBtns) {
        const r = b.getBoundingClientRect();
        check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '창 단추 44px 미만 ' + tag + ' ' + b.textContent.trim() + ' ' + [r.width, r.height]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '창 단추 가로 경계 ' + tag + ' ' + b.textContent.trim());
        if (b.disabled || b.classList.contains('locked')) {
          const st = getComputedStyle(b);
          assertNotRedColor(st.color, tag + ':disabled-color:' + b.textContent.trim());
          assertNotRedColor(st.borderTopColor, tag + ':disabled-border:' + b.textContent.trim());
          assertNotRedColor(st.backgroundColor, tag + ':disabled-bg:' + b.textContent.trim());
        }
      }
      // 같은 스크롤 영역 안 형제들과 하단 탭 단추들 사이의 비겹침 검사
      const tabBtns = [...sheet.querySelectorAll('#hero-sheet-tabs button')].map(b => [b.id || b.textContent.trim(), b.getBoundingClientRect()]);
      for (let i = 0; i < tabBtns.length; i++) {
        const [idA, a] = tabBtns[i];
        check(a.top >= clip.bottom - 1 || innerWidth > innerHeight, '세로 하단 탭이 본문 침범 ' + tag);
        for (let j = i + 1; j < tabBtns.length; j++) {
          const [idB, b] = tabBtns[j];
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, '탭 단추 겹침 ' + idA + '/' + idB);
        }
      }
      const paneBtns = [...scroller.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 0);
      const offset = scroller.scrollTop;
      const boxes = paneBtns.map(b => {
        const r = b.getBoundingClientRect();
        return [b.textContent.trim(), { left: r.left, right: r.right, top: r.top + offset, bottom: r.bottom + offset }];
      });
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [n1, a] = boxes[i], [n2, b] = boxes[j];
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, '본문 단추 겹침 ' + tag + ' ' + n1 + '/' + n2);
        }
      }
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '버전 제목 v2.07a');
    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('knight', false, 'male', 'human');
    skip.click();
    const w = GAME.S.world, p = w.localActor;
    for (const k in DATA.NESTS) GAME.nestSt(k).peace = 3600;
    GAME.update(.05);
    frameNow();

    check(document.body.classList.contains('two-active') && !document.body.classList.contains('two-home'), '들판 two-active 진입');
    const fieldHomeRect = document.getElementById('home-bar').getBoundingClientRect();
    check(fieldHomeRect.width === 0 && fieldHomeRect.height === 0 && getComputedStyle(document.getElementById('home-bar')).display === 'none', '들판에서 #home-bar 숨김');

    // 들판에서 #hud .who 탭으로 열림 및 기존 #kit-open / #skills-open 포워딩 확인
    document.querySelector('#hud .who').click();
    check(document.getElementById('hero-sheet').open && !document.getElementById('kit-panel').hidden, '#hud .who 탭으로 통합 창 장비 열림');
    touchBtn(document.getElementById('kit-close'), '들판 닫기');
    check(!document.getElementById('hero-sheet').open && document.getElementById('kit-panel').classList.contains('hidden'), '통합 창 닫힘');

    document.getElementById('kit-open').click();
    check(document.getElementById('hero-sheet').open && !document.getElementById('kit-panel').hidden, '#kit-open 포워딩');
    document.getElementById('skills-open').click();
    check(document.getElementById('hero-sheet').open && !document.getElementById('skill-book').hidden && document.getElementById('skill-book').open, '#skills-open 포워딩');
    touchBtn(document.getElementById('kit-close'), '포워딩 닫기');
  });

  // 2. 성안(two-home) 진입 + #home-bar 4단추 크기·비겹침 + 성안 화면 끌기 이동(walking) 확인
  const dragDelta = page(() => {
    const w = GAME.S.world, p = w.localActor;
    // 성안 우물 앞 넓은 광장으로 이동 + 상향/하향 비교용 가방 장비 준비
    [p.x, p.y] = DATA.FIELD1.spawn;
    p.gear.armor = KnightGear.generate(p, w, 'radiant', 'armor');
    p.gear.armor.lv = 5;
    p.gearBag = [
      KnightGear.generate(p, w, 'forged', 'greatsword'),
      KnightGear.generate(p, w, 'rough', 'armor'),
    ];
    p.gearBag[0].lv = 2;
    GAME.update(.05);
    frameNow();

    check(document.body.classList.contains('two-home') && !document.body.classList.contains('two-active'), '성안 two-home 상태');
    const bar = document.getElementById('home-bar'), barRect = bar.getBoundingClientRect();
    check(barRect.width > 0 && barRect.height >= 44, '성안 #home-bar 노출');
    const homeBtns = [...bar.querySelectorAll('button')];
    check(homeBtns.length === 6, '#home-bar 5단추 개수');
    for (const b of homeBtns) {
      const r = b.getBoundingClientRect();
      check(r.width >= 44 && r.height >= 44, '#home-bar 단추 44px 이상 ' + b.id + ' ' + [r.width, r.height]);
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(hit && (b === hit || b.contains(hit)), '#home-bar 단추 터치 가능 ' + b.id);
    }

    // 성안 화면에 떠 있는 모든 조작 요소끼리 겹침 0건 확인
    const hudControls = [];
    for (const el of document.querySelectorAll('#home-bar button, #hud, #info, #bottom, #field-skills button, #well-quick, #homeland-pill, #dev-open, #guide-pill')) {
      if (!el || el.hidden || el.closest('[hidden]')) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      check(r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, '성안 조작 경계 ' + (el.id || el.textContent));
      hudControls.push([el.id || el.className || el.textContent.trim(), r, el]);
    }
    for (let i = 0; i < hudControls.length; i++) {
      for (let j = i + 1; j < hudControls.length; j++) {
        const [n1, a, e1] = hudControls[i], [n2, b, e2] = hudControls[j];
        if (e1.contains(e2) || e2.contains(e1)) continue;
        check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5,
          '성안 단추 겹침 ' + n1 + ' / ' + n2 + ' ' + JSON.stringify([a, b]));
      }
    }
    assertNoOverflow('성안기본');

    // 성안에서 화면 끌기 이동(TwoControls walking()) 동작 검증
    const canvas = document.getElementById('view');
    const sx = innerWidth * 0.5, sy = innerHeight * 0.44;
    check(document.elementFromPoint(sx, sy) === canvas, '성안 중앙 캔버스 터치 열림');
    let movedDist = 0;
    for (const [dx, dy] of [[46, 0], [-46, 0], [0, 46], [0, -46]]) {
      const x0 = p.x, y0 = p.y;
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 31, pointerType: 'touch', clientX: sx, clientY: sy }));
      canvas.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 31, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      for (let i = 0; i < 14; i++) GAME.update(.05);
      canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 31, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      GAME.update(.05);
      movedDist = Math.max(movedDist, Math.hypot(p.x - x0, p.y - y0));
      if (movedDist > 0.5) break;
    }
    check(movedDist > 0.5, '성안 끌기 이동 실패 dist=' + movedDist);
    if (GAME.S.interior) GAME.dispatch({ type: 'exitInterior', actorId: GAME.S.localId });
    if (!document.getElementById('shop').classList.contains('hidden')) UI.toggleShop();
    if (document.getElementById('pane-inn').open) document.getElementById('pane-inn').close();
    [p.x, p.y] = DATA.FIELD1.spawn;
    GAME.update(.05);
    frameNow();
    return Number(movedDist.toFixed(2));
  });
  capture('성안하단바');

  // 3. #home-bar → 장비 탭 열기 + GAME.dispatch 조작 + 세로 하단탭 / 가로 2단 + 빨강 금지 확인
  page(() => {
    touchBtn(document.getElementById('home-equip'), '#home-equip');
    const sheet = document.getElementById('hero-sheet');
    check(sheet.open && !document.getElementById('kit-panel').hidden, '#home-equip로 장비 탭 열림');
    check(getComputedStyle(document.getElementById('home-bar')).visibility === 'hidden', '창 열린 동안 #home-bar 숨김');

    // 하향(▼) 타일 색상 빨강 금지 확인 및 선택 시 비교·행동 단추 노출 확인
    const bagBtns = [...document.querySelectorAll('#kit-items .bag-tiles button:not(:disabled)')];
    check(bagBtns.length === 2, '가방 장비 2개 표시');
    const downMark = [...document.querySelectorAll('#kit-items .bag-tiles strong')].find(el => el.textContent.trim() === '▼');
    check(!!downMark, '하향(▼) 비교 기호 존재');
    assertNotRedColor(getComputedStyle(downMark).color, '하향(▼) 기호 색상');

    touchBtn(bagBtns[0], '가방 첫 장비 선택');
    check(!!document.querySelector('#kit-items .gear-compare'), '장비 비교 영역 표시');

    // GAME.dispatch 경로 확인 (잠금 토글)
    const calls = [];
    const origDispatch = GAME.dispatch;
    try {
      GAME.dispatch = act => { calls.push(act.type + ':' + (act.op || '')); return origDispatch(act); };
      touchBtn(document.querySelector('#kit-items [data-kit="lock"]'), '장비 잠금');
      touchBtn(document.querySelector('#kit-items [data-kit="lock"]'), '장비 잠금 해제');
    } finally {
      GAME.dispatch = origDispatch;
    }
    check(calls.join(',') === 'knightGear:lock,knightGear:lock', '장비 조작 GAME.dispatch 경유 ' + calls);

    checkSheetButtons('장비탭');
    if (innerWidth > innerHeight) {
      // 가로 844×390: 좌우 2단 배치 단언
      const head = sheet.querySelector('.hero-sheet-head').getBoundingClientRect();
      const tabs = document.getElementById('hero-sheet-tabs').getBoundingClientRect();
      const leftSlot = sheet.querySelector('#kit-items > .kit-grid').getBoundingClientRect();
      const rightBag = sheet.querySelector('#kit-items > .bag-tiles').getBoundingClientRect();
      check(head.right <= tabs.left + 1, '가로 하단 2단(헤더 좌·탭 우)');
      check(leftSlot.right <= rightBag.left + 1, '가로 장비 본문 2단(착용 좌·가방 우)');
    } else {
      // 세로 390×844 / 360×640: 탭·닫기가 아래에 위치
      const bodyRect = sheet.querySelector('.hero-sheet-body').getBoundingClientRect();
      const tabs = document.getElementById('hero-sheet-tabs').getBoundingClientRect();
      check(tabs.top >= bodyRect.bottom - 1, '세로 하단 탭·닫기 배치');
    }
  });
  capture('장비탭');

  // 4. 능력치 탭 전환: 읽기 전용 6대 수치(체력·마나·공격·방어·무게·공속) 표시 & 다음 단계 요소 미포함 확인
  page(() => {
    touchBtn(document.getElementById('hero-tab-stat'), '능력치 탭 전환');
    check(!document.getElementById('stat-panel').hidden && document.getElementById('kit-panel').hidden && document.getElementById('skill-book').hidden, '능력치 탭 활성');
    const p = GAME.S.world.localActor;
    const text = document.getElementById('stat-items').textContent;
    for (const word of ['체력', '마나', '공격', '방어', '무게', '공속']) {
      check(text.includes(word), '능력치 항목 누락 ' + word);
    }
    check(text.includes(Math.ceil(p.hp) + ' / ' + Math.ceil(p.maxhp)), '체력 실제 수치 일치');
    check(text.includes(String(p.atk)) && text.includes(String(p.def)), '공격·방어 실제 수치 일치');
    check(text.includes(GAME.weight(p).toFixed(1) + ' / ' + GAME.carryMax(p)), '무게 실제 수치 일치');
    for (const forbidden of ['내구도', '수리', '다음 단계']) {
      check(!text.includes(forbidden), '금지 항목 노출 ' + forbidden);
    }
    check(document.querySelectorAll('#stat-panel button').length >= 12, '능력치 탭 3단계 배분·파생 단추 표시');
    checkSheetButtons('능력치탭');
    if (innerWidth > innerHeight) {
      const ov = document.querySelector('#stat-items .stat-overview').getBoundingClientRect();
      const gr = document.querySelector('#stat-items .stat-grid').getBoundingClientRect();
      check(ov.right <= gr.left + 1, '가로 능력치 본문 2단');
    }
  });
  capture('능력치탭');

  // 5. 스킬 탭 전환: 4단계 두 단추 조감판 + [고전·동료 기술] 기존 5칸·설명 전환 & 가로 2단 확인
  page(() => {
    touchBtn(document.getElementById('hero-tab-skill'), '스킬 탭 전환');
    check(!document.getElementById('skill-book').hidden && document.getElementById('stat-panel').hidden, '스킬 탭 활성');
    checkSheetButtons('스킬탭');
    if (innerWidth > innerHeight) {
      const lRect = document.querySelector('#two-skill-pane .two-skill-left').getBoundingClientRect();
      const rRect = document.querySelector('#two-skill-pane .two-skill-right').getBoundingClientRect();
      check(lRect.right <= rRect.left + 1, '가로 두 단추 스킬 본문 2단');
    }
    touchBtn(document.querySelector('#two-skill-pane [data-two-act="toggleClassic"]'), '고전·동료 기술 펼치기');
    const cells = [...document.querySelectorAll('#skill-cells [data-skill]')];
    check(cells.length === 5, '직업 스킬 5칸 그대로 유지');
    touchBtn(cells[3], '스킬 둘째 버튼 선택');
    check(document.getElementById('skill-detail').textContent.length > 10, '스킬 설명 표시');
    checkSheetButtons('스킬탭_고전');
    if (innerWidth > innerHeight) {
      const cRect = document.getElementById('skill-cells').getBoundingClientRect();
      const dRect = document.getElementById('skill-detail').getBoundingClientRect();
      check(cRect.right <= dRect.left + 1, '가로 스킬 본문 2단');
    }
  });
  capture('스킬탭');

  // 6. 닫기 후 #home-bar의 능력치·스킬·지도 단추 직접 동작 + 고향(샘골 마을) 끌기 이동 + 들판 복귀 숨김 확인
  page(() => {
    touchBtn(document.getElementById('kit-close'), '통합 창 닫기');
    check(!document.getElementById('hero-sheet').open, '창 닫힘 확인');

    touchBtn(document.getElementById('home-stat'), '#home-stat 직접 열기');
    check(document.getElementById('hero-sheet').open && !document.getElementById('stat-panel').hidden, '#home-stat 동작');
    touchBtn(document.getElementById('kit-close'), '닫기 2');

    touchBtn(document.getElementById('home-skill'), '#home-skill 직접 열기');
    check(document.getElementById('hero-sheet').open && !document.getElementById('skill-book').hidden, '#home-skill 동작');
    touchBtn(document.getElementById('kit-close'), '닫기 3');

    touchBtn(document.getElementById('home-map'), '#home-map 지도 열기');
    check(!document.getElementById('world-map').classList.contains('hidden'), '#home-map 세계지도 열림');
    check(getComputedStyle(document.getElementById('home-bar')).visibility === 'hidden', '지도 열린 동안 #home-bar 숨김');
    touchBtn(document.getElementById('world-close'), '세계지도 닫기');
    check(document.getElementById('world-map').classList.contains('hidden'), '세계지도 닫힘');

    // 고향(샘골 마을)에서도 #home-bar 표시 및 끌기 이동 동작 확인
    const w = GAME.S.world, p = w.localActor;
    check(GAME.takeCoachHomeland('spring_hollow') && GAME.mapRegion === 'home:spring_hollow', '고향 샘골 마을 이동');
    GAME.update(.05);
    frameNow();
    check(document.body.classList.contains('two-home') && document.getElementById('home-bar').getBoundingClientRect().height >= 44, '고향 #home-bar 노출');
    const canvas = document.getElementById('view'), sx = innerWidth * 0.5, sy = innerHeight * 0.44;
    let homeMoved = 0;
    for (const [dx, dy] of [[46, 0], [-46, 0], [0, 46], [0, -46]]) {
      const hx0 = p.x, hy0 = p.y;
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 41, pointerType: 'touch', clientX: sx, clientY: sy }));
      canvas.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 41, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      for (let i = 0; i < 12; i++) GAME.update(.05);
      canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 41, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      GAME.update(.05);
      homeMoved = Math.max(homeMoved, Math.hypot(p.x - hx0, p.y - hy0));
      if (homeMoved > 0.4) break;
    }
    check(homeMoved > 0.4, '고향 끌기 이동 실패 dist=' + homeMoved);
    if (GAME.S.interior) GAME.dispatch({ type: 'exitInterior', actorId: GAME.S.localId });
    if (!document.getElementById('shop').classList.contains('hidden')) UI.toggleShop();

    // 들판 복귀 시 즉시 #home-bar 숨김 확인
    [p.x, p.y] = DATA.HOMELANDS.spring_hollow.parentLink.homeAt;
    GAME.update(.1);
    frameNow();
    check(document.body.classList.contains('two-active') && !document.body.classList.contains('two-home'), '들판 복귀 two-active');
    check(document.getElementById('home-bar').getBoundingClientRect().width === 0, '들판 복귀 시 #home-bar 즉시 숨김');
    [p.x, p.y] = DATA.FIELD1.spawn;
    GAME.update(.05);
    frameNow();
    check(!qaErrors.length, '콘솔 오류 ' + JSON.stringify(qaErrors));
  });

  const metrics = page(() => {
    const hb = document.getElementById('home-equip').getBoundingClientRect();
    UI.openHeroSheet('equip');
    const tb = document.getElementById('hero-tab-equip').getBoundingClientRect();
    UI.closeHeroSheet(true);
    return '하단바 ' + Math.round(hb.width) + '×' + Math.round(hb.height) + 'px, 탭 ' + Math.round(tb.width) + '×' + Math.round(tb.height) + 'px';
  });

  return width + '×' + height + '(' + metrics + ', 끌기 ' + dragDelta + '칸)';
}

function run() {
  return [[390, 844], [844, 390], [360, 640]].map(([w, h]) => phone(w, h)).join(' · ');
}
