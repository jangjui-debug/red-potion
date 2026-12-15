// game/에서 osascript -l JavaScript tools/v208b-phone.js
// v2.08b 성 방어 강화 모루 WebKit 폰 검사 (390×844 · 844×390 · 360×640)
// 방어 화면 열기 → 문 일괄 강화 → 한 자리 강화(돌 등급) → 실패 표시(회색·남색, 빨강 없음) → 단추 44px·화면 안·가림 없음 → 등급 겉모양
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
    const origErr = console.error.bind(console);
    console.error = (...args) => { window.qaErrors.push(args.map(String).join(' ')); origErr(...args); };
    window.addEventListener('unhandledrejection', e => window.qaErrors.push(String(e.reason)));
    window.addEventListener('error', e => window.qaErrors.push(e.message + ':' + e.lineno));
    window.requestAnimationFrame = () => 0;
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

function testViewport(view, root, source, url, width, height) {
  const tagRes = width + 'x' + height;
  view.setFrameSize($.NSMakeSize(width, height));
  spin(0.08);
  const page = loadFreshApp(view, source, url);
  const savedFiles = [];
  function capture(stepName) {
    spin(0.08);
    page(() => { GAME.resize(); GAME.draw(); UI.update(); });
    spin(0.05);
    const rect = view.bounds;
    const rep = view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect, rep);
    const file = root + '/검사화면/v208b_' + tagRes + '_' + stepName + '.png';
    const ok = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(file, true);
    assert(ok, '화면 저장 실패 ' + file);
    savedFiles.push(file);
  }

  // 1. 방어 화면 열기 → 강화 모루(문 일괄이 기본 선택)
  const step1 = page(() => {
    window.check = (ok, msg) => { if (!ok) throw Error(msg); };
    window.frameNow = () => { GAME.resize(); dispatchEvent(new Event('resize')); GAME.update(0.05); GAME.draw(); UI.update(); };
    window.parseRgb = str => {
      const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/);
      return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null;
    };
    window.isRed = str => {
      const rgb = parseRgb(str);
      if (!rgb || rgb[3] === 0) return false;
      const [r, g, b] = rgb;
      return r > 180 && g < 105 && b < 100;
    };
    window.assertNoRed = (el, label) => {
      const st = getComputedStyle(el);
      for (const k of ['color', 'borderTopColor', 'borderLeftColor', 'backgroundColor']) check(!isRed(st[k]), '빨강 금지 위반 ' + label + ' ' + k + '=' + st[k]);
    };
    window.touchBtn = (btn, label) => {
      check(!!btn && !btn.hidden && !btn.closest('[hidden]') && !btn.disabled, '단추 없음/비활성 ' + label);
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = btn.getBoundingClientRect();
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + label + ' ' + [r.width, r.height]);
      check(r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, '단추 화면 밖 ' + label + ' ' + JSON.stringify(r));
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(hit && (btn === hit || btn.contains(hit)), '단추 가림 ' + label + ' hit=' + (hit?.id || hit?.className || hit?.tagName));
      btn.click();
      UI.update();
    };
    // v2.33e 지휘소 서랍(단련·포대·정비): 세로 화면에서는 해당 서랍을 먼저 연다
    window.defRoom = k => { const b = document.querySelector('#defense-sheet [data-def-act="room"][data-room="' + k + '"]');
      if (b && getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width > 0) touchBtn(b, '서랍 ' + k); };
    window.inspectDefense = tag => {
      const dlg = document.getElementById('defense-sheet');
      check(dlg && dlg.open, '성 방어 창 닫힘 ' + tag);
      for (const el of [document.documentElement, document.body, dlg,
        ...dlg.querySelectorAll('.defense-sheet-layout, .defense-sheet-head, .defense-gate-tabs, .defense-sheet-body, .defense-overview-col, .defense-towers-col, .defense-card, .defense-note-strip, .def-btn-grid-2, .def-btn-grid-3, .def-pick-grid, .def-result-strip, .def-cmp-lines, .def-cost-row, .def-rate-row')]) {
        if (!el || el.hidden || el.closest('[hidden]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 가로 밖 ' + tag + ' ' + (el.id || el.className));
      }
      const left = dlg.querySelector('.defense-overview-col'), right = dlg.querySelector('.defense-towers-col');
      if (innerWidth >= 700 && innerHeight <= 500) {
        const lr = left.getBoundingClientRect(), rr = right.getBoundingClientRect();
        check(lr.right <= rr.left + 1.5, '가로 화면 좌우 2단 ' + [lr.right, rr.left]);
      }
      const btns = [...dlg.querySelectorAll('button')].filter(b => {
        if (b.hidden || b.closest('[hidden]')) return false;
        const st = getComputedStyle(b);
        return st.display !== 'none' && st.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
      });
      let minW = Infinity, minH = Infinity;
      const scrollParent = el => el.closest('.defense-overview-col, .defense-towers-col, .defense-sheet-body') || dlg;
      const boxes = [];
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        minW = Math.min(minW, r.width); minH = Math.min(minH, r.height);
        check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + tag + ' [' + b.textContent.trim() + '] ' + [r.width, r.height]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '단추 가로 밖 ' + tag + ' [' + b.textContent.trim() + ']');
        check(b.scrollWidth <= b.clientWidth + 1, '단추 글자 넘침 ' + tag + ' [' + b.textContent.trim() + '] ' + [b.scrollWidth, b.clientWidth]);
        const sp = scrollParent(b);
        boxes.push([b.textContent.trim(), sp, { left: r.left, right: r.right, top: r.top + sp.scrollTop, bottom: r.bottom + sp.scrollTop }, b]);
        assertNoRed(b, tag + ' 단추 [' + b.textContent.trim().slice(0, 16) + ']');
      }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const [n1, sp1, a, e1] = boxes[i], [n2, sp2, b, e2] = boxes[j];
        if (e1.contains(e2) || e2.contains(e1) || sp1 !== sp2) continue;
        check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, '단추 겹침 ' + tag + ' [' + n1 + '] / [' + n2 + ']');
      }
      const anvil = dlg.querySelector('.defense-anvil');
      check(!!anvil, '강화 모루 ' + tag);
      for (const el of [anvil, ...anvil.querySelectorAll('*')]) assertNoRed(el, tag + ' 모루 ' + (el.className || el.tagName));
      return { buttons: btns.length, minW: Math.round(minW * 10) / 10, minH: Math.round(minH * 10) / 10 };
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '제목 v2.08b');
    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('knight', false, 'male', 'human');
    skip.click();
    const w = GAME.S.world, p = w.localActor;
    for (const k in DATA.NESTS) GAME.nestSt(k).peace = 3600;
    [p.x, p.y] = DATA.FIELD1.spawn;
    p.lv = 5; GAME.dev.refreshStats(p); p.hp = p.maxhp;
    p.gold = 6000; p.inv.jelly = 40; p.inv.east = 40; p.inv.south = 40; p.res.fortStone = 12;
    frameNow();
    check(GAME.basinDefense(w), '넓은 들판 본편');
    touchBtn(document.getElementById('home-defense'), '#home-bar [🛡 방어]');
    const dlg = document.getElementById('defense-sheet');
    check(dlg.open, '방어 창 열림');
    touchBtn(dlg.querySelector('#defense-gate-tabs [data-def-gate="east"]'), '동문 탭');
    const gatePick = dlg.querySelector('[data-def-act="pick"][data-pick="gate"]');
    check(gatePick && gatePick.getAttribute('aria-pressed') === 'true', '문 일괄이 처음부터 선택');
    const go = dlg.querySelector('.defense-anvil .def-go');
    check(go && /한 번에 \+1 강화/.test(go.textContent) && /180G/.test(go.textContent), '큰 단추: 동문 한 번에 +1 (180G) — ' + go.textContent.trim());
    check(go.getBoundingClientRect().height >= 48, '주 실행 단추 48px 이상');
    check(/부서지지 않음/.test(dlg.querySelector('.def-safe-row').textContent), '비파괴 안심 문구');
    return { metrics: inspectDefense('1_모루') };
  });
  capture('1_방어창_강화모루');

  // 2. 문 일괄 강화: 1번 누르면 3요소 +1, 세 번에 +3 (확률은 결정적으로 고정)
  const step2 = page(() => {
    const world = GAME.S.world, p = world.localActor, wall = GAME.wallOf(1, world), dlg = document.getElementById('defense-sheet');
    world.rng = () => 0;
    const g0 = p.gold;
    touchBtn(dlg.querySelector('.defense-anvil .def-go'), '동문 일괄 강화 1');
    check(GAME.guardPlusOf(wall).east === 1 && GAME.slotPlusOf(wall)[4] === 1 && GAME.slotPlusOf(wall)[5] === 1 && p.gold === g0 - 180, '일괄 1탭: 문지기·석궁·마법 +1 · 180G');
    const strip = dlg.querySelector('.def-result-strip');
    check(strip.classList.contains('fx-ok') && /✨/.test(strip.textContent), '성공 결과 띠(황금) ' + strip.textContent);
    check(dlg.querySelector('.defense-anvil').classList.contains('fx-burst'), '모루 성공 연출');
    touchBtn(dlg.querySelector('.defense-anvil .def-go'), '동문 일괄 강화 2');
    touchBtn(dlg.querySelector('.defense-anvil .def-go'), '동문 일괄 강화 3');
    check(GAME.guardPlusOf(wall).east === 3 && GAME.slotPlusOf(wall)[4] === 3 && GAME.slotPlusOf(wall)[5] === 3, '일괄 3탭: 3요소 +3');
    check(/다음 \+4 돌 등급/.test(dlg.querySelector('.defense-anvil').textContent), '다음 돌 등급 안내');
    return { metrics: inspectDefense('2_일괄강화후'), gold: p.gold };
  });
  capture('2_문일괄강화_3단');

  // 3. 한 자리 강화: 석궁만 골라 +4(돌 등급)
  const step3 = page(() => {
    const world = GAME.S.world, p = world.localActor, wall = GAME.wallOf(1, world), dlg = document.getElementById('defense-sheet');
    touchBtn(dlg.querySelector('[data-def-act="pick"][data-pick="bolt"]'), '석궁만 고르기');
    check(dlg.querySelector('[data-def-act="pick"][data-pick="bolt"]').getAttribute('aria-pressed') === 'true', '석궁 선택 표시');
    const go = dlg.querySelector('.defense-anvil .def-go');
    check(/\+4 강화/.test(go.textContent) && /쐐기돌 2/.test(go.textContent), '한 자리 단추: +4 · 쐐기돌 2 — ' + go.textContent.trim());
    touchBtn(go, '석궁 +4 강화');
    check(GAME.slotPlusOf(wall)[4] === 4 && GAME.slotPlusOf(wall)[5] === 3 && GAME.guardPlusOf(wall).east === 3, '석궁 자리만 +4');
    const strip = dlg.querySelector('.def-result-strip');
    check(strip.classList.contains('fx-manifest') && /돌 등급/.test(strip.textContent), '돌 등급 결과 띠 ' + strip.textContent);
    const card = dlg.querySelector('[data-slot-card="4"]');
    check(card.classList.contains('grade-2') && /🌟 \+4 돌/.test(card.textContent), '석궁 카드 테두리·이름 돌 등급');
    // 문지기 카드의 '이 자리만' 단추로도 고를 수 있다
    touchBtn(dlg.querySelector('.defense-guard-card [data-def-act="pick"][data-pick="guard"]'), '문지기 카드에서 모루로');
    check(dlg.querySelector('[data-def-act="pick"][data-pick="guard"]').getAttribute('aria-pressed') === 'true', '문지기 선택');
    return { metrics: inspectDefense('3_한자리') };
  });
  capture('3_한자리강화_돌등급');

  // 4. 실패 표시: 회색·남색, 빨강 없음, 단계 유지
  const step4 = page(() => {
    const world = GAME.S.world, p = world.localActor, wall = GAME.wallOf(1, world), dlg = document.getElementById('defense-sheet');
    world.rng = () => 0.999;
    touchBtn(dlg.querySelector('[data-def-act="pick"][data-pick="magic"]'), '마법만 고르기');
    touchBtn(dlg.querySelector('.defense-anvil .def-go'), '마법 +4 시도(실패)');
    check(GAME.slotPlusOf(wall)[5] === 3 && GAME.defsOf(wall)[5]?.t === 'magic' && GAME.plusFailOf(wall).slots[5] === 1, '실패: +3 유지 · 타워 그대로 · 연속 실패 1');
    const strip = dlg.querySelector('.def-result-strip');
    check(strip.classList.contains('fx-fail') && /부서지지 않음/.test(strip.textContent) && /1\/3/.test(strip.textContent), '실패 띠 문구 ' + strip.textContent);
    const st = getComputedStyle(strip);
    const bg = parseRgb(st.backgroundColor), bd = parseRgb(st.borderTopColor);
    check(bg && bd && bg[2] >= bg[0] && bd[2] >= bd[0], '실패 띠는 남색·회색 계열 bg=' + st.backgroundColor + ' border=' + st.borderTopColor);
    check(dlg.querySelector('.defense-anvil').classList.contains('fx-fail'), '모루 실패 연출');
    const metrics = inspectDefense('4_실패');
    // 두 번 더 실패 → 확정 안내
    touchBtn(dlg.querySelector('.defense-anvil .def-go'), '실패 2');
    touchBtn(dlg.querySelector('.defense-anvil .def-go'), '실패 3');
    check(/확정/.test(dlg.querySelector('.def-rate-row').textContent) && /100%/.test(dlg.querySelector('.def-rate-row').textContent), '3연패 뒤 다음 확정(100%) 안내');
    touchBtn(dlg.querySelector('.defense-anvil .def-go'), '4번째 확정');
    check(GAME.slotPlusOf(wall)[5] === 4, '4번째 확정 성공');
    world.rng = () => 0;
    return { metrics };
  });
  capture('4_실패표시_남색');

  // 5. 등급 겉모양: 동문 문지기 +7 강철 · 석궁 +4 돌 · 마법 +7 강철 (새 그림 없이 고리·깃발·이름 색)
  const step5 = page(() => {
    const world = GAME.S.world, wall = GAME.wallOf(1, world);
    GAME.slotPlusOf(wall)[5] = 7; GAME.guardPlusOf(wall).east = 7;
    UI.openDefenseSheet('east', 'guard');
    const dlg = document.getElementById('defense-sheet');
    const aw = dlg.querySelector('.def-awaken-btn');
    check(aw && aw.disabled && /각성/.test(aw.textContent), '+7: 각성 단추는 잠긴 채 예약');
    check(dlg.querySelector('.defense-guard-card').classList.contains('grade-3'), '문지기 카드 강철 테두리');
    const metrics = inspectDefense('5_강철');
    document.getElementById('defense-close').click();
    GAME.openGateCamera('east');
    GAME.resize(); GAME.draw(); UI.update();
    check(!window.qaErrors.length, '콘솔 오류 0: ' + JSON.stringify(window.qaErrors));
    return { metrics };
  });
  capture('5_동문_등급겉모양');

  return { viewport: tagRes, sheetMin: [step1, step2, step3, step4, step5].map(s => s.metrics.minW + 'x' + s.metrics.minH).join(' '), screenshots: savedFiles.length };
}

function run() {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  assert($.NSFileManager.defaultManager.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(root + '/검사화면', true, $({}), null), '검사화면 폴더');
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js
    .replace('<script src="js/guild_hq.js"></script>', '');   // 본부를 거치지 않고 캐릭터를 직접 시작하므로 본부 자동 실행만 제외
  assert(source && source.length > 1000, 'index.html 읽기 실패');
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'v208bPhone');
  view.preferences.privateBrowsingEnabled = true;
  const results = [];
  for (const [w, h] of [[390, 844], [844, 390], [360, 640]]) {
    const r = testViewport(view, root, source, url, w, h);
    console.log('PASS ' + r.viewport + ' · 방어창 최소 단추 ' + r.sheetMin + ' · 화면 ' + r.screenshots + '장');
    results.push(r);
  }
  return 'v2.08b 폰 검사 전원 통과: ' + JSON.stringify(results);
}
