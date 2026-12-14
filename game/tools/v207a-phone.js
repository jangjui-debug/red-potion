// game/에서 osascript -l JavaScript tools/v207a-phone.js
// v2.07a 모험가 모집·편성과 들판 4인 파티 WebKit 폰 검사 (390×844 · 844×390 · 360×640)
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
  for (let i = 0; i < 120; i++) {
    if (evaluate('return window.qaBoot === ' + bootId + ' && !!window.GAME && !!window.UI && document.readyState === "complete"')) break;
    spin(0.05);
  }
  assert(evaluate('return window.qaBoot === ' + bootId + ' && !!window.GAME && !!window.UI'), '게임 초기화 시간 초과');
  return (fn, ...args) => evaluate('return (' + fn + ')(' + args.map(x => JSON.stringify(x)).join(',') + ')');
}

function testViewport(view, root, source, url, width, height) {
  const tagRes = width + 'x' + height;
  view.setFrameSize($.NSMakeSize(width, height));
  spin(0.08);
  const page = loadFreshApp(view, source, url);
  const savedFiles = [];

  function capture(stepName) {
    spin(0.10);
    page(() => { GAME.resize(); GAME.draw(); UI.update(); });
    spin(0.06);
    const rect = view.bounds;
    const rep = view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect, rep);
    const file = root + '/검사화면/v207a_' + tagRes + '_' + stepName + '.png';
    const ok = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(file, true);
    assert(ok, '화면 저장 실패 ' + file);
    savedFiles.push(file);
  }

  // 1. 성안 진입 · #home-bar 5칸(>=44×44) · [🚩 파티] 열기 · 후보 4명 · 새로고침 · 즉시 고용 · 4자리 편성
  const step1 = page(() => {
    window.check = (ok, msg) => { if (!ok) throw Error(msg); };
    window.frameNow = () => {
      GAME.resize();
      dispatchEvent(new Event('resize'));
      GAME.update(0.05);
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
      check(!(r > 180 && g < 110 && b < 100), '빨간색 금지 위반 ' + label + ' ' + str);
    };
    window.touchBtn = (btn, label) => {
      check(!!btn && !btn.hidden && !btn.closest('[hidden]') && !btn.disabled, '단추 없음/비활성 ' + label);
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = btn.getBoundingClientRect();
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + label + ' ' + [r.width, r.height]);
      check(r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5,
        '단추 화면 경계 밖 ' + label + ' ' + JSON.stringify(r));
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(hit && (btn === hit || btn.contains(hit)), '단추 가림 ' + label + ' hit=' + (hit?.id || hit?.className || hit?.tagName));
      btn.click();
      UI.update();
    };
    window.inspectPartySheet = tag => {
      const dlg = document.getElementById('party-sheet');
      check(dlg && dlg.open, '파티·모집 창 닫혀 있음 ' + tag);
      for (const el of [document.documentElement, document.body, dlg,
        ...dlg.querySelectorAll('.party-sheet-layout, .party-sheet-head, .party-sheet-body, .party-slots-col, .party-list-col, .party-section-box, .party-slots-grid, .party-tabs, .party-cards, .party-card, .party-roster-actions, .party-look-drawer')]) {
        if (!el || el.hidden || el.closest('[hidden]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 가로 경계 넘침 ' + tag + ' ' + (el.id || el.className));
      }
      const slotsCol = dlg.querySelector('.party-slots-col');
      const listCol = dlg.querySelector('.party-list-col');
      if (innerWidth >= 700 && innerHeight <= 500 && slotsCol && listCol) {
        const sr = slotsCol.getBoundingClientRect(), lr = listCol.getBoundingClientRect();
        check(sr.right <= lr.left + 1.5, '가로 844×390 좌우 2단 분할 불일치 ' + [sr.right, lr.left]);
      }
      const btns = [...dlg.querySelectorAll('button')].filter(b => {
        if (b.hidden || b.closest('[hidden]')) return false;
        const st = getComputedStyle(b);
        return st.display !== 'none' && st.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
      });
      check(btns.length >= 8, '파티·모집 활성 단추 부족 ' + tag);
      let minW = Infinity, minH = Infinity;
      const scrollParent = el => el.closest('.party-slots-col, .party-list-col, .party-sheet-body') || dlg;
      const boxes = [];
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        minW = Math.min(minW, r.width);
        minH = Math.min(minH, r.height);
        check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + tag + ' [' + (b.textContent.trim() || b.getAttribute('aria-label')) + '] ' + [r.width, r.height]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '단추 가로 경계 밖 ' + tag);
        const sp = scrollParent(b);
        boxes.push([b.textContent.trim() || b.getAttribute('aria-label') || 'btn', sp, {
          left: r.left, right: r.right, top: r.top + sp.scrollTop, bottom: r.bottom + sp.scrollTop,
        }, b]);
        const st = getComputedStyle(b);
        assertNotRedColor(st.color, tag + ':color');
        assertNotRedColor(st.borderTopColor, tag + ':border');
        assertNotRedColor(st.backgroundColor, tag + ':bg');
      }
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [n1, sp1, a, e1] = boxes[i], [n2, sp2, b, e2] = boxes[j];
          if (e1.contains(e2) || e2.contains(e1) || sp1 !== sp2) continue;
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5,
            '파티·모집 단추 겹침 ' + tag + ' [' + n1 + '] / [' + n2 + ']');
        }
      }
      for (const el of dlg.querySelectorAll('.party-section-box, .party-card, .party-note-strip, .party-slot-pill, .party-gold-badge')) {
        const st = getComputedStyle(el);
        assertNotRedColor(st.color, tag + ':el-color');
        assertNotRedColor(st.borderTopColor, tag + ':el-border');
        assertNotRedColor(st.backgroundColor, tag + ':el-bg');
      }
      return { btnCount: btns.length, minW: Math.round(minW * 10) / 10, minH: Math.round(minH * 10) / 10 };
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '제목 v2.07a');
    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('knight', false, 'female', 'human');
    skip.click();
    const w = GAME.S.world, p = w.localActor;
    for (const k in DATA.NESTS) GAME.nestSt(k).peace = 3600;
    [p.x, p.y] = DATA.FIELD1.spawn;
    p.lv = 5; GAME.dev.refreshStats(p); p.hp = p.maxhp;
    p.gold = 2500;
    frameNow();

    // 성안 #home-bar 5단추 크기 및 [🚩 파티] 터치 검증
    const homeBar = document.getElementById('home-bar');
    const homeBtns = [...homeBar.querySelectorAll('button')];
    check(homeBtns.length === 6, '#home-bar 5칸 단추');
    let homeMinW = Infinity, homeMinH = Infinity;
    for (const b of homeBtns) {
      const r = b.getBoundingClientRect();
      homeMinW = Math.min(homeMinW, r.width);
      homeMinH = Math.min(homeMinH, r.height);
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '#home-bar 44px 이상 ' + b.id);
    }

    // 상점·여관 진입점 연결도 확인한 뒤 #home-bar [🚩 파티]로 열기
    UI.openInn(p, w);
    touchBtn(document.getElementById('inn-party-open'), '여관 파티·모집 열기');
    check(document.getElementById('party-sheet').open && !document.getElementById('pane-inn').open, '여관에서 파티·모집 전환');
    touchBtn(document.getElementById('party-close'), '파티·모집 닫기');
    check(!document.getElementById('party-sheet').open, '파티·모집 닫힘');

    touchBtn(document.getElementById('home-party'), '#home-bar [🚩 파티]');
    check(document.getElementById('party-sheet').open, '#home-bar에서 파티·모집 열림');
    check(getComputedStyle(homeBar).visibility === 'hidden', '파티·모집 열린 동안 #home-bar 자동 숨김');
    const recruitMetrics = inspectPartySheet('새모험가모집');

    // 무료 새로고침 1회 + 후보 3명 즉시 고용 + 주민 1명 혼성 편성(총 4자리)
    touchBtn(document.querySelector('#party-sheet [data-party-act="refresh"]'), '새 얼굴 4명 부르기(첫 1회 무료)');
    check(p.gold === 2500 && GAME.advCandidatesOf(p).length === 4, '첫 새로고침 무료');
    for (let i = 0; i < 3; i++) {
      const hireBtn = document.querySelector('#party-sheet [data-party-act="hire"]');
      touchBtn(hireBtn, (i + 1) + '번째 후보 고용');
    }
    check(GAME.adventurersOf(p).length === 3 && GAME.fieldPartyOf(p).slots.length === 3, '모험가 3명 고용 및 1~3번 슬롯 자동 편성');
    return {
      homeMin: Math.round(homeMinW * 10) / 10 + 'x' + Math.round(homeMinH * 10) / 10,
      recruitMetrics,
    };
  });
  capture('1_파티모집_후보화면');

  // 2. 보유 명단 전환 → 주민 혼성 4번 슬롯 투입 → 성향 변경 → 차림 색 변경(펼침 검사) → 2탭 해고 후 재고용
  const step2 = page(() => {
    const w = GAME.S.world, p = w.localActor;
    touchBtn(document.querySelector('#party-sheet [data-party-tab="roster"]'), '보유 명단 탭 전환');
    const resPutBtn = document.querySelector('#party-sheet .party-card.is-resident [data-party-act="toggleSlot"]');
    touchBtn(resPutBtn, '구출 주민 4번 슬롯 혼성 편성');
    check(GAME.fieldPartyOf(p).slots.length === 4 && w.fieldHorde.party.length === 4, '주민+모험가 4자리 완성');

    // 첫 모험가 성향 순환 + 차림 색 서랍 열기 및 색 변경
    const firstAdv = GAME.adventurersOf(p)[0];
    const natBefore = firstAdv.nature;
    touchBtn(document.querySelector('#party-sheet [data-party-act="nature"]'), '성향 순환 단추');
    check(firstAdv.nature !== natBefore, '성향 순환 반영');

    touchBtn(document.querySelector('#party-sheet [data-party-act="lookToggle"]'), '🎨 색 바꾸기 펼침');
    const lookMetrics = inspectPartySheet('보유명단_색바꾸기펼침');
    const clothSwatches = [...document.querySelectorAll('#party-sheet [data-party-act="lookCloth"]')];
    const metalSwatches0 = [...document.querySelectorAll('#party-sheet [data-party-act="lookMetal"]')];
    check(clothSwatches.length === 6 && metalSwatches0.length === 5, '옷 6색(기본 제외)·쇠 5색 견본 단추');
    const gold0 = p.gold;
    touchBtn(clothSwatches[3], '옷 색 변경');
    touchBtn(document.querySelectorAll('#party-sheet [data-party-act="lookMetal"]')[2], '쇠 색 변경');
    check(p.gold === gold0 && firstAdv.look.cloth === 4 && firstAdv.look.metal === 2, '무료 차림 색 즉시 적용');
    // v2.08a: 모험가 모양(투구·갑옷) 단추 3개 — 색은 그대로 두고 모양만 바뀐다.
    const shapeBtns = [...document.querySelectorAll('#party-sheet [data-party-act="lookShape"]')];
    check(shapeBtns.length === 3 && shapeBtns.every(b => b.textContent.trim()), '모양 단추 3개 ' + shapeBtns.length);
    const shapeTo = (firstAdv.look.shape | 0) === 2 ? 1 : 2;
    touchBtn(shapeBtns[shapeTo], '모양 변경');
    check(p.gold === gold0 && firstAdv.look.shape === shapeTo && firstAdv.look.cloth === 4 && firstAdv.look.metal === 2, '모양 변경 즉시 적용·색 유지');
    check(document.querySelectorAll('#party-sheet [data-party-act="lookShape"]')[shapeTo].getAttribute('aria-pressed') === 'true', '모양 단추 눌림 표시');
    window.__shapeShot = true;
    touchBtn(document.querySelector('#party-sheet [data-party-act="lookToggle"]'), '🎨 색 바꾸기 접기');

    // 2탭 인라인 해고 동작 검증 (1탭 무해고·한번더 표시 → 2탭 실제 해고) 후 4번째 자리 다시 모험가로 채워 4모험가 파티 완성
    const thirdAdvId = GAME.adventurersOf(p)[2].id;
    const dismissBtn = () => document.querySelector(`#party-sheet [data-party-act="dismiss"][data-id="${thirdAdvId}"]`);
    touchBtn(dismissBtn(), '해고 1차 탭(무장)');
    check(GAME.adventurersOf(p).length === 3 && dismissBtn().textContent.includes('한 번 더'), '1차 탭 시 즉시 해고되지 않고 한 번 더 안내');
    inspectPartySheet('보유명단_해고2탭대기'); // 무장 상태에서도 빨강 금지 위반 0 확인
    touchBtn(dismissBtn(), '해고 2차 탭(확정)');
    check(GAME.adventurersOf(p).length === 2 && GAME.fieldPartyOf(p).slots.length === 3, '2차 탭 시 확인 팝업 없이 해고 완료');

    // 주민도 슬롯에서 빼고 새 모험가 2명을 더 고용해 4인 모험가 파티로 편성
    touchBtn(document.querySelector('#party-sheet .party-slot-card[data-slot="2"]'), '슬롯 탭으로 주민 빼기');
    touchBtn(document.querySelector('#party-sheet [data-party-tab="recruit"]'), '모집 탭 이동');
    touchBtn(document.querySelector('#party-sheet [data-party-act="hire"]'), '모험가 3번째 고용');
    touchBtn(document.querySelector('#party-sheet [data-party-act="hire"]'), '모험가 4번째 고용');
    touchBtn(document.querySelector('#party-sheet [data-party-tab="roster"]'), '다시 보유 명단 탭');
    const rosterMetrics = inspectPartySheet('보유명단_4인편성완료');
    check(GAME.fieldPartyOf(p).slots.length === 4 && w.fieldHorde.party.length === 4, '4인 모험가 파티 편성 완료');
    return { lookMetrics, rosterMetrics };
  });
  capture('2_파티편성_보유명단');

  // 3. 성안 평상시 짧은 이름표(● 이름, 체력 막대 0개) 확인 → 들판 나가서 4인 교전 · 고리 4색 · 막대 비겹침 · 빨강 금지 0 확인
  const step3 = page(() => {
    const w = GAME.S.world, p = w.localActor, h = w.fieldHorde;
    touchBtn(document.getElementById('party-close'), '파티·모집 닫고 성안 복귀');
    check(!document.getElementById('party-sheet').open, '파티·모집 닫힘');
    frameNow();

    // 성안(평상시 풀피): 체력 막대는 0개이고 짧은 이름표(allyTags) 4개가 서로 겹치지 않게 떠야 함
    check((h.allyBars || []).length === 0 && (h.allyTags || []).length === 4,
      '성안 평상시 이름표 4개 표시·체력막대 숨김 bars=' + (h.allyBars || []).length + ' tags=' + (h.allyTags || []).length);
    for (let i = 0; i < h.allyTags.length; i++) {
      for (let j = i + 1; j < h.allyTags.length; j++) {
        const a = h.allyTags[i], b = h.allyTags[j];
        check(a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1,
          '성안 이름표 겹침 ' + JSON.stringify([a, b]));
      }
    }

    // 시험 창(?dev=1) [모험가 4인 시험 파티] 원탭 단추(>=44px) 동작 확인 후 들판 군락 교전 진입
    touchBtn(document.getElementById('dev-open'), '시험 창 열기');
    const advDevBtn = document.querySelector('#dev-panel [data-act="advPartyDev"]');
    touchBtn(advDevBtn, '시험 창 모험가 4인 시험 파티');
    document.querySelector('#dev-panel [data-close]').click();
    UI.update();

    GAME.dispatch({ type: 'fieldCamp', actorId: p.id });
    for (let i = 0; i < 18; i++) GAME.update(0.05);
    // 4명이 한 자리에 밀집한 교전 상황(1명 부상, 1명 휴식 포함)에서도 막대 4개가 층층이 비켜 쌓여 겹침 0건인지 검증
    h.party[0].x = p.x + 0.8; h.party[0].y = p.y + 0.1; h.party[0].hp = Math.max(2, Math.floor(h.party[0].maxhp * 0.62));
    h.party[1].x = p.x + 0.82; h.party[1].y = p.y + 0.12; h.party[1].hp = Math.max(2, Math.floor(h.party[1].maxhp * 0.48));
    h.party[2].x = p.x + 0.78; h.party[2].y = p.y + 0.14; h.party[2].hp = Math.max(2, Math.floor(h.party[2].maxhp * 0.80));
    h.party[3].x = p.x + 0.84; h.party[3].y = p.y + 0.08; h.party[3].hp = 1; h.party[3].restUntil = w.t + 4.5; h.party[3].downAt = w.t - 0.5;
    GAME.resize();
    GAME.draw();
    UI.update();

    const rings = (h.allyRings || []).slice().sort((a, b) => a.slotIndex - b.slotIndex);
    const bars = h.allyBars || [];
    check(rings.length === 4, '들판 발밑 고리 4개 기록 ' + rings.length);
    check(rings[0].color === '#7CC8FF' && rings[1].color === '#72EFDD' && rings[2].color === '#C77DFF' && rings[3].color === '#6F8796',
      '슬롯 1~3 고유 색 + 4번 휴식 회청색(#6F8796) 고리 확인 ' + JSON.stringify(rings.map(r => r.color)));
    // 4번 동료 재기 후 황금 고리(#FFE066)도 확인
    h.party[3].restUntil = 0; h.party[3].hp = Math.floor(h.party[3].maxhp * 0.75);
    GAME.draw();
    const ringsAwake = (h.allyRings || []).slice().sort((a, b) => a.slotIndex - b.slotIndex);
    check(ringsAwake[3].color === '#FFE066', '4번 슬롯 황금 고리(#FFE066) 확인');

    check(h.allyBars.length === 4, '교전 중 동료 체력 막대 4개 표시 ' + h.allyBars.length);
    const controls = [];
    const ctrlSel = '#two-red, #two-blue, #two-auto, .two-orb, #field-skills, #bottom, #hud, #info-toggle, #quick-recall, #well-quick, #homeland-pill, #gate-nav, #escape-skip, #escape-dev, #guide-pill, #dev-open';
    for (const el of document.querySelectorAll(ctrlSel)) {
      if (!el || el.hidden) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight) {
        controls.push([el.id || el.className, r]);
      }
    }
    const cv = document.getElementById('view'), ctx = cv.getContext('2d');
    const dpr = cv.width / (cv.clientWidth || innerWidth);
    for (let i = 0; i < h.allyBars.length; i++) {
      const a = h.allyBars[i];
      check(a.x >= 0 && a.y >= 0 && a.x + a.width <= innerWidth + 1 && a.y + a.height <= innerHeight + 1, '동료 막대 화면 안 배치');
      // 동료 막대끼리 겹침 0건 확인!
      for (let j = i + 1; j < h.allyBars.length; j++) {
        const b = h.allyBars[j];
        const hitBar = a.x < b.x + b.width - 0.5 && a.x + a.width > b.x + 0.5 && a.y < b.y + b.height - 0.5 && a.y + a.height > b.y + 0.5;
        check(!hitBar, '동료 체력 막대끼리 겹침 발생 ' + JSON.stringify([a, b]));
      }
      // 화면 조작 단추와 겹침 0건 확인!
      for (const [cid, r] of controls) {
        const hitCtrl = a.x < r.right && a.x + a.width > r.left && a.y < r.bottom && a.y + a.height > r.top;
        check(!hitCtrl, '동료 체력 막대와 조작 단추 겹침 ' + cid);
      }
      // 캔버스 픽셀에서 빨강(R>190, G<75, B<75) 0건 확인
      const sx = Math.max(0, Math.floor(a.x * dpr)), sy = Math.max(0, Math.floor(a.y * dpr));
      const sw = Math.max(1, Math.min(cv.width - sx, Math.ceil(a.width * dpr)));
      const sh = Math.max(1, Math.min(cv.height - sy, Math.ceil(a.height * dpr)));
      const data = ctx.getImageData(sx, sy, sw, sh).data;
      for (let pIdx = 0; pIdx < data.length; pIdx += 4) {
        const R = data[pIdx], Gc = data[pIdx + 1], B = data[pIdx + 2];
        check(!(R > 190 && Gc < 75 && B < 75), '동료 막대 픽셀 빨강 금지 위반 ' + [R, Gc, B]);
      }
    }

    // 30프레임 실제 교전 갱신+그리기 성능 및 콘솔 오류 0건 확인
    const t0 = performance.now();
    for (let f = 0; f < 30; f++) {
      GAME.update(1 / 60);
      GAME.draw();
    }
    const avgMs = Math.round(((performance.now() - t0) / 30) * 10) / 10;
    check(avgMs < 65, '4인 모험가 교전 프레임 과부하 avg=' + avgMs + 'ms');
    check(window.qaErrors.length === 0, '콘솔 오류 0건: ' + window.qaErrors.join(' | '));
    return { avgMs, barCount: h.allyBars.length };
  });
  capture('3_들판4인_교전화면');

  return {
    viewport: tagRes,
    homeMin: step1.homeMin,
    recruitBtns: step1.recruitMetrics,
    lookBtns: step2.lookMetrics,
    rosterBtns: step2.rosterMetrics,
    fieldAvgMs: step3.avgMs,
    screenshots: savedFiles.length,
  };
}

function run() {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const dirOk = $.NSFileManager.defaultManager.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(
    root + '/검사화면', true, $({}), null
  );
  assert(dirOk, '검사화면 폴더 준비 실패');

  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'v207aPhone');
  view.preferences.privateBrowsingEnabled = true;

  const viewports = [
    [390, 844],
    [844, 390],
    [360, 640],
  ];
  const results = [];
  for (const [w, h] of viewports) {
    const r = testViewport(view, root, source, url, w, h);
    console.log('PASS ' + r.viewport + ' · 홈바최소 ' + r.homeMin + 'px · 모집단추 ' + r.recruitBtns.btnCount + '개(최소 ' + r.recruitBtns.minW + '×' + r.recruitBtns.minH + 'px) · 색변경단추 ' + r.lookBtns.btnCount + '개(최소 ' + r.lookBtns.minW + '×' + r.lookBtns.minH + 'px) · 들판교전 ' + r.fieldAvgMs + 'ms · 화면 ' + r.screenshots + '장');
    results.push(r);
  }
  return 'v2.07a 폰 검사 전원 통과: ' + JSON.stringify(results);
}
