// game/에서 osascript -l JavaScript tools/v233e-command-phone.js
// v2.33e 지휘소(U4): 성 도면 위 문 말 4개 · 적 접근 마름모 · 서랍(단련·포대·정비). 390×844 · 844×390 · 360×640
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
    const file = root + '/검사화면/v233e_' + tagRes + '_' + stepName + '.png';
    const ok = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(file, true);
    assert(ok, '화면 저장 실패 ' + file);
    savedFiles.push(file);
  }

  // v2.33e 지휘소: 성 도면(문 말 4개) · 적 접근 표시 · 서랍 3칸(단련·포대·정비) · 모루로 가면 단련 서랍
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
    touchBtn(document.getElementById('home-defense'), '#home-bar [방어]');
    const dlg = document.getElementById('defense-sheet');
    check(dlg.open && dlg.querySelector('#defense-sheet-title').textContent === '지휘소', '지휘소 창 열림');
    const pieces = [...dlg.querySelectorAll('#defense-gate-tabs [data-def-gate]')];
    check(pieces.length === 4, '문 말 4개');
    const portrait = innerHeight > innerWidth;
    if (portrait) {
      const map = dlg.querySelector('.def-map').getBoundingClientRect(), r = s => dlg.querySelector('[data-def-gate="' + s + '"]').getBoundingClientRect();
      check(map.height >= 150, '성 도면 높이 ' + map.height);
      check(r('north').top < r('east').top && r('east').top < r('south').top && r('west').left < r('north').left && r('north').left < r('east').left, '문 말이 방위대로 놓임');
    }
    check(/조용/.test(dlg.querySelector('#defense-mood').textContent) || !portrait, '평시 한 줄');
    // 동문에 적 무리(가짜 공성 기록) → 동문 옆 마름모·수, 머리 줄
    // v2.34a 성벽 구간: 동문 북쪽 벽 무너짐 · 남쪽 벽 30% → 도면 막대·서랍 머리
    const wl = GAME.wallOf(); GAME.syncSegs(wl); wl.segs.east_R = .3; wl.segs.east_L = 0; wl.wallBreach = 'east'; wl.breachSeg = 'east_L';
    wl.hp = GAME.wallMax(wl) * Object.values(wl.segs).reduce((a, b) => a + b, 0) / 8; wl.segAgg = wl.hp;
    GAME.S.sieges.push({ side: 'east', mons: Array.from({ length: 23 }, () => ({ dead: false })), fake: true });
    UI.closeDefenseSheet(true); UI.openDefenseSheet('east');
    if (portrait) {
      const foe = dlg.querySelector('.def-foe.at-east');
      check(foe && /적 23/.test(foe.textContent), '동문 옆 적 23');
      check(/동문에 적 23 접근/.test(dlg.querySelector('#defense-mood').textContent), '머리 줄: 동문에 적 23 접근');
      check(dlg.querySelector('.def-rooms [data-room="gate"]').getAttribute('aria-pressed') === 'true', '적이 붙은 문을 열면 정비 서랍부터');
      check(!dlg.querySelector('.defense-anvil').getClientRects().length && dlg.querySelector('.defense-quick-box').getClientRects().length, '정비 서랍엔 뿔나팔·시점');
    }
    check(/적 23/.test(dlg.querySelector('.def-drawer-head').textContent), '서랍 머리에 적 수');
    check(/북쪽 벽 무너짐/.test(dlg.querySelector('.def-drawer-head').textContent) && /남쪽 벽 30%/.test(dlg.querySelector('.def-drawer-head').textContent), '서랍 머리 성벽 구간 ' + dlg.querySelector('.def-drawer-head').textContent);
    if (innerHeight > innerWidth) check(dlg.querySelectorAll('.dm-seg').length === 8 && dlg.querySelector('.seg-east_L.down') && dlg.querySelector('.seg-east_R.low'), '도면 성벽 막대 8개 · 무너짐/낮음');
    const m1 = inspectDefense('1_적접근');
    return { metrics: m1 };
  });
  capture('1_지휘소_적접근');
  const step2 = page(() => {
    GAME.S.sieges = GAME.S.sieges.filter(x => !x.fake);
    { const wl = GAME.wallOf(); delete wl.wallBreach; wl.hp = GAME.wallMax(wl); GAME.syncSegs(wl); }
    const dlg = document.getElementById('defense-sheet');
    UI.closeDefenseSheet(true); UI.openDefenseSheet('south');
    check(dlg.querySelector('.def-drawer-head b').textContent === '남문', '남문 서랍');
    defRoom('towers');
    if (innerHeight > innerWidth) check(!dlg.querySelector('.defense-overview-col').getClientRects().length, '포대 서랍엔 포대만');
    const card = dlg.querySelector('[data-slot-card="6"]');
    check(card && card.getClientRects().length, '남문 첫째 포대 보임');
    const m2 = inspectDefense('2_포대');
    const toAnvil = card.querySelector('[data-def-act="pick"]');
    if (toAnvil) {
      touchBtn(toAnvil, '이 자리만 모루로');
      check(dlg.querySelector('.defense-anvil').getClientRects().length, '모루로 가면 단련 서랍');
    }
    defRoom('gate');
    check(dlg.querySelector('[data-def-act="horn"]').getClientRects().length, '정비 서랍 뿔나팔');
    touchBtn(dlg.querySelector('#defense-gate-tabs [data-def-gate="north"]'), '도면에서 북문 누름');
    check(dlg.querySelector('.def-drawer-head b').textContent === '북문', '북문 서랍');
    check(!window.qaErrors.length, '콘솔 오류 0: ' + JSON.stringify(window.qaErrors));
    return { metrics: m2 };
  });
  capture('2_지휘소_포대');
  // v2.34d 디펜스 D-1: 정찰 보고 · 북 울리기 · 수성 장부
  const step3 = page(() => {
    const w = GAME.S.world, p = w.localActor;
    if (!(w.basinStage >= 2)) GAME.dispatch({ type: 'fieldStageNext' });
    check(w.basinStage >= 2, '분지 2단계');
    const t = DATA.FIELD1.town; [p.x, p.y] = [(t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2];
    const camps = w.fieldHorde.camps.filter(c => c.side === 'west');
    const cap = c => GAME.S.world.fieldHorde && (c.cap || 0);
    const tiers = DATA.FRONT_RULES?.tiers;
    for (const c of camps) c.pop = 0;
    const rep0 = GAME.scoutReports(w).find(r => r.side === 'west');
    check(rep0, '서문 정찰 대상');
    // 비율 0.78이 되게: 보고의 ratio로 cap을 역산
    const c0 = camps.find(c => c.id === rep0.camp); c0.pop = 1; const r1 = GAME.scoutReports(w).find(r => r.side === 'west');
    c0.pop = .78 / r1.ratio;
    p.gold = Math.max(p.gold || 0, 5000); GAME.dispatch({ type: 'fortify', actorId: p.id, side: 'west', target: 'roadPost', key: 'watchpost' });   // v2.34g 망루 → 구멍 판독 줄
    w.lastDefenseLog = ['🛡 동문 방어 승리! 처치 31(길 요격 4 · 초소 2) · 성문 82% · 상자+명성+1', '⚠ 남문 피해 · 수리비 40G · 물약 피해 없음'];
    const wl = GAME.wallOf(); wl.gates.east.hp = Math.floor(GAME.gateMax(wl, 'east') * .6);
    UI.closeDefenseSheet(true); UI.openDefenseSheet('west');
    const dlg = document.getElementById('defense-sheet');
    check(dlg.querySelector('[data-room="gate"]')?.getAttribute('aria-pressed') === 'true' && /정찰/.test(dlg.querySelector('[data-room="gate"]').textContent), 'v2.34k 징후 있으면 정찰·정비 서랍부터');
    defRoom('gate');
    const card = dlg.querySelector('.defense-scout-card');
    check(card && card.getClientRects().length, '정비 서랍에 정찰 패');
    check(/술렁임 78%/.test(card.textContent), '정찰 줄 ' + card.textContent.slice(0, 80));
    const drum = card.querySelector('[data-def-act="drum"]'), all = card.querySelector('[data-def-act="repairAll"]');
    check(drum && !drum.disabled && /북 울려 바로 부르기/.test(drum.textContent), '북 단추 켜짐');
    for (const b of [drum, all]) { const r = b.getBoundingClientRect(); check(r.height >= 44, '단추 44px ' + r.height); assertNoRed(b, '정찰 단추'); }
    check(card.querySelectorAll('.def-ledger span').length === 2 && !all.disabled, '장부 2줄 · 수리 단추');
    const gp = card.querySelector('.def-scout-gap');
    check(gp && gp.getClientRects().length && gp.getBoundingClientRect().right <= innerWidth + 1 && /예상 구멍|상성 충분/.test(gp.textContent), '구멍 판독 줄 ' + gp?.textContent);
    for (const el of [card, ...card.querySelectorAll('*')]) assertNoRed(el, '정찰 패 ' + (el.className || el.tagName));
    if (innerHeight > innerWidth) check(dlg.querySelector('.def-scout.at-west'), '도면 서문 옆 압력 표시');
    card.scrollIntoView?.();
    const m3 = inspectDefense('3_정찰');
    touchBtn(drum, '북 울리기');
    check(/북을 울렸습니다/.test(dlg.querySelector('.defense-note-strip').textContent), '북 결과 줄');
    check(c0.queuedInvasion?.drum, '서문 북 예약');
    check(!window.qaErrors.length, '콘솔 오류 0: ' + JSON.stringify(window.qaErrors));
    return { metrics: m3 };
  });
  capture('3_정찰_북');
  // v2.34o 초소 카드: 성벽 자리 탭 → 원거리 길드원 목록 → 탭으로 배치(3탭 이내)
  const step4 = page(() => {
    const w = GAME.S.world, p = w.localActor;
    p.lv = Math.max(p.lv, DATA.CAVE.minLv); p.gold = Math.max(p.gold || 0, 5000);
    const g = GAME.guildOf();
    for (const cls of ['archer', 'knight']) { const id = g.nextId++; g.recruits.push({ id, cls, grade: 'normal', traits: ['steady'], lv: p.lv, name: cls === 'archer' ? '벨라' : '도윤', wait: 600 }); check(GAME.guildHire(id), '고용 ' + cls); }
    UI.closeDefenseSheet(true); UI.openDefenseSheet('east'); defRoom('gate');
    const dlg = document.getElementById('defense-sheet'), card = () => dlg.querySelector('.defense-post-card');
    check(card() && card().getClientRects().length, '초소 카드');
    const seats = card().querySelectorAll('[data-def-act="postSeat"]');
    check(seats.length === 2, '성벽 2석 ' + seats.length);
    for (const b of seats) { const r = b.getBoundingClientRect(); check(r.height >= 44 && r.right <= innerWidth + 1, '자리 단추 ' + r.height); }
    touchBtn(seats[0], '1번 자리');
    const picks = [...card().querySelectorAll('[data-def-act="postPut"]')];
    check(picks.length === 1 && /벨라/.test(picks[0].textContent) && !picks[0].disabled, '원거리만 목록 ' + picks.map(b => b.textContent).join('|'));
    for (const b of picks) check(b.getBoundingClientRect().height >= 44, '목록 단추 44px');
    touchBtn(picks[0], '벨라 배치');
    check(/벨라/.test(card().querySelector('[data-def-act="postSeat"]').textContent) && GAME.postMembers('east').length === 1, '배치 반영 ' + card().textContent.slice(0, 80));
    for (const el of [card(), ...card().querySelectorAll('*')]) assertNoRed(el, '초소 카드 ' + (el.className || el.tagName));
    card().scrollIntoView?.();
    const m4 = inspectDefense('4_초소');
    check(!window.qaErrors.length, '콘솔 오류 0: ' + JSON.stringify(window.qaErrors));
    return { metrics: m4 };
  });
  capture('4_초소');

  return { viewport: tagRes, sheetMin: [step1, step2, step3, step4].map(s => s.metrics.minW + 'x' + s.metrics.minH).join(' '), screenshots: savedFiles.length };
}

function run() {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  assert($.NSFileManager.defaultManager.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(root + '/검사화면', true, $({}), null), '검사화면 폴더');
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js
    .replace('<script src="js/guild_hq.js"></script>', '');   // 본부를 거치지 않고 캐릭터를 직접 시작하므로 본부 자동 실행만 제외
  assert(source && source.length > 1000, 'index.html 읽기 실패');
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'v233ePhone');
  view.preferences.privateBrowsingEnabled = true;
  const results = [];
  for (const [w, h] of [[390, 844], [844, 390], [360, 640]]) {
    const r = testViewport(view, root, source, url, w, h);
    console.log('PASS ' + r.viewport + ' · 방어창 최소 단추 ' + r.sheetMin + ' · 화면 ' + r.screenshots + '장');
    results.push(r);
  }
  return 'PASS v2.33e 지휘소 폰 검사: ' + JSON.stringify(results);
}
