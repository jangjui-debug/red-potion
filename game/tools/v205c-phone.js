// game/에서 osascript -l JavaScript tools/v205c-phone.js
// v2.05c: 세 해상도(390×844, 844×390, 360×640) 능력치 탭·배분·초기화·교전 거부·점 표시·화면 저장 검사
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}

const sharedView = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'sheet205c');
sharedView.preferences.privateBrowsingEnabled = true;
let nextBootId = 1;

function phone(width, height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const view = sharedView;
  view.setFrameSize($.NSMakeSize(width, height));
  spin(.05);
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
  const bootId = nextBootId++;
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>', '<head><meta name="rp-dev"><script>window.qaBoot=' + bootId + ';(' + setup + ')()</script>'), url);
  function evaluate(code) {
    const result = view.stringByEvaluatingJavaScriptFromString('JSON.stringify((()=>{try{return {value:(()=>{' + code + '})()}}catch(e){return {error:String(e)+" "+e.stack}}})())').js;
    const parsed = JSON.parse(result);
    if (parsed.error) throw Error(parsed.error);
    return parsed.value;
  }
  spin(.08);
  for (let i = 0; i < 120 && !evaluate('return window.qaBoot===' + bootId + ' && !!window.qaErrors && document.readyState==="complete"'); i++) spin(.1);
  function page(fn, ...args) {
    return evaluate('return (' + fn + ')(' + args.map(x => JSON.stringify(x)).join(',') + ')');
  }

  const dir = $.NSURL.fileURLWithPath(root + '/검사화면');
  $.NSFileManager.defaultManager.createDirectoryAtURLWithIntermediateDirectoriesAttributesError(dir, true, $({}), null);
  function capture(tag) {
    spin(.12);
    page(() => { GAME.draw(); UI.update(); });
    spin(.06);
    const rect = view.bounds, rep = view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect, rep);
    const outPath = root + '/검사화면/v205c_' + width + 'x' + height + '_' + tag + '.png';
    if (!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(outPath, true)) {
      throw Error('촬영 실패 ' + outPath);
    }
  }

  // 1. 성안 진입 + 미배분 포인트 점(#home-stat.has-dot) 확인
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
      for (const el of [document.documentElement, document.body, ...document.querySelectorAll('#hero-sheet, #stat-items, #stat-items .stat-layout, #stat-items .stat-overview, #stat-items .stat-derived-col, #stat-items .stat-grid, #stat-items .stat-rows, #stat-items .stat-row, #stat-items .stat-pots, #home-bar')]) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 밖 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [r.left, r.right, innerWidth]);
      }
    };
    window.touchBtn = (btn, label) => {
      check(!!btn && !btn.hidden && !btn.disabled, '단추 없음/비활성 ' + label);
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = btn.getBoundingClientRect();
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + label + ' ' + [r.width, r.height]);
      check(r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, '단추 경계 밖 ' + label + ' ' + JSON.stringify(r));
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(hit && (btn === hit || btn.contains(hit)), '단추 가림 ' + label + ' hit=' + (hit?.id || hit?.tagName));
      btn.click();
    };
    window.inspectStatSheet = tag => {
      assertNoOverflow(tag);
      const sheet = document.getElementById('hero-sheet');
      const scroller = document.getElementById('stat-items');
      check(sheet.open && !document.getElementById('stat-panel').hidden, '능력치 탭 닫혀 있음 ' + tag);
      for (const bad of ['내구도', '수리', '다음 단계']) {
        check(!sheet.textContent.includes(bad), '금지 문구 노출 ' + tag + ' ' + bad);
      }
      const clip = scroller.getBoundingClientRect();
      const visBtns = [...sheet.querySelectorAll('button')].filter(b => {
        if (b.hidden || b.closest('[hidden]')) return false;
        const st = getComputedStyle(b);
        return st.display !== 'none' && st.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
      });
      let minW = Infinity, minH = Infinity;
      for (const b of visBtns) {
        const r = b.getBoundingClientRect();
        minW = Math.min(minW, r.width);
        minH = Math.min(minH, r.height);
        check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + tag + ' [' + b.textContent.trim() + '] ' + [r.width, r.height]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '단추 가로 경계 밖 ' + tag + ' [' + b.textContent.trim() + ']');
        if (b.disabled || b.classList.contains('locked')) {
          const st = getComputedStyle(b);
          assertNotRedColor(st.color, tag + ':disabled-color:' + b.textContent.trim());
          assertNotRedColor(st.borderTopColor, tag + ':disabled-border:' + b.textContent.trim());
          assertNotRedColor(st.backgroundColor, tag + ':disabled-bg:' + b.textContent.trim());
        }
      }
      for (const warnEl of sheet.querySelectorAll('.stat-warn, .stat-warn strong, .stat-warn span, .stat-pts-badge, .stat-msg')) {
        const st = getComputedStyle(warnEl);
        assertNotRedColor(st.color, tag + ':warn-color');
        assertNotRedColor(st.borderTopColor, tag + ':warn-border');
      }
      const tabBtns = [...sheet.querySelectorAll('#hero-sheet-tabs button')].map(b => [b.id || b.textContent.trim(), b.getBoundingClientRect()]);
      for (let i = 0; i < tabBtns.length; i++) {
        const [idA, a] = tabBtns[i];
        check(a.top >= clip.bottom - 1 || innerWidth > innerHeight, '세로 하단 탭 본문 침범 ' + tag);
        for (let j = i + 1; j < tabBtns.length; j++) {
          const [idB, b] = tabBtns[j];
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, '하단 탭 겹침 ' + idA + '/' + idB);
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
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5,
            '본문 단추 겹침 ' + tag + ' [' + n1 + '] / [' + n2 + ']');
        }
      }
      if (innerWidth > innerHeight) {
        const ov = scroller.querySelector('.stat-overview').getBoundingClientRect();
        const gr = scroller.querySelector('.stat-grid').getBoundingClientRect();
        check(ov.right <= gr.left + 1, '가로 844×390 능력치 좌우 2단 배치');
      }
      return { btnCount: visBtns.length, minW: Math.round(minW * 10) / 10, minH: Math.round(minH * 10) / 10 };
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
    [p.x, p.y] = DATA.FIELD1.spawn;
    // 자동 배분 끔 후 레벨업하여 미배분 포인트 6점 준비
    check(GAME.dispatch({ type: 'statAuto', actorId: p.id, value: false }), '자동 배분 끔');
    GAME.dev.gainXp(DATA.XP_NEXT[0] + DATA.XP_NEXT[1] + DATA.XP_NEXT[2]); // Lv1 -> Lv4 (6점)
    p.gold = 300;
    GAME.update(.05);
    frameNow();

    check(p.lv === 4 && p.statPts === 6, 'Lv4 자유 포인트 6점 준비');
    const homeStat = document.getElementById('home-stat');
    check(document.body.classList.contains('two-home') && homeStat.classList.contains('has-dot'), '성안 #home-stat 노란 점(has-dot) 표시');
  });
  capture('성안_홈바점');

  // 2. #home-stat 탭으로 능력치 창 열기 → [+]/[−] 미리보기 → [✓ 확정] → [⚡ 추천 배분] → [↺ 초기화] 검증
  const metrics = page(() => {
    touchBtn(document.getElementById('home-stat'), '#home-stat 열기');
    const m0 = inspectStatSheet('능력치기본');
    const p = GAME.S.world.localActor;
    const baseHp = Math.ceil(p.maxhp), baseAtk = p.atk;

    // [+]/[−] 미리보기 확인
    touchBtn(document.querySelector('#stat-items [data-stat-act="add"][data-stat-key="str"]'), '힘 +1');
    touchBtn(document.querySelector('#stat-items [data-stat-act="add"][data-stat-key="str"]'), '힘 +2');
    touchBtn(document.querySelector('#stat-items [data-stat-act="add"][data-stat-key="vit"]'), '체질 +1');
    touchBtn(document.querySelector('#stat-items [data-stat-act="sub"][data-stat-key="str"]'), '힘 -1');
    const pvText = document.getElementById('stat-items').textContent;
    check(pvText.includes('6 → 4점') && pvText.includes('▲+6'), '미리보기 남은 포인트(6→4점) 및 체력 ▲+6 표시');
    check(p.statPts === 6 && Math.ceil(p.maxhp) === baseHp, '확정 전 실제 능력치 불변');
    inspectStatSheet('미리보기');
    return { m0, baseHp, baseAtk };
  });
  capture('능력치_미리보기');

  const flowStats = page(({ baseHp }) => {
    const p = GAME.S.world.localActor;
    const dispatchCalls = [];
    const orig = GAME.dispatch;
    try {
      GAME.dispatch = act => { dispatchCalls.push(act.type + ':' + (act.op || '')); return orig(act); };
      // [✓ 확정] (힘+1, 체질+1 = 2점)
      touchBtn(document.querySelector('#stat-items [data-stat-act="commit"]'), '포인트 확정');
      check(p.statPts === 4 && Math.ceil(p.maxhp) === baseHp + 6, '확정 후 체력 +6 반영 · 남은 4점');

      // 파생 카드 터치 → 공식 1줄 전환 확인
      const fBefore = document.querySelector('#stat-items .stat-formula-line').textContent;
      touchBtn(document.querySelector('#stat-items [data-stat-formula="weight"]'), '무게 공식 보기');
      const fAfter = document.querySelector('#stat-items .stat-formula-line').textContent;
      check(fBefore !== fAfter && fAfter.includes('소지 한도'), '파생 카드 터치 시 공식 한 줄 갱신');

      // [⚡ 추천 배분] 단추 한 번으로 남은 4점 모두 배분 완료!
      touchBtn(document.querySelector('#stat-items [data-stat-act="recommend"]'), '추천 배분 단추 한 번');
      check(p.statPts === 0 && !document.getElementById('home-stat').classList.contains('has-dot'),
        '추천 배분 한 번으로 남은 포인트 0점 및 #home-stat 점 해제');

      // 성안 [↺ 초기화] (Lv4 무료) → 6점 전부 환급 후 다시 [⚡ 추천 배분] 복원
      touchBtn(document.querySelector('#stat-items [data-stat-act="reset"]'), '성안 무료 초기화');
      check(p.statPts === 6 && p.statAlloc.str === 0 && p.statAlloc.vit === 0, '성안 무료 초기화 6점 환급');
      touchBtn(document.querySelector('#stat-items [data-stat-act="recommend"]'), '추천 배분 재적용');
      check(p.statPts === 0 && p.statAlloc.str === 3 && p.statAlloc.vit === 3, 'Lv4 기사 추천 배분(힘+3·체질+3) 복원');
    } finally {
      GAME.dispatch = orig;
    }
    check(dispatchCalls.join(',') === 'allocStats:,allocStats:recommend,resetStats:,allocStats:recommend',
      '모든 배분·추천·초기화 GAME.dispatch 경유 확인: ' + dispatchCalls);
    document.getElementById('stat-items').scrollTop = 0;
    return inspectStatSheet('확정후');
  }, metrics);
  capture('능력치_추천완료');

  // 3. 성밖 교전 중 배분·초기화 비활성 및 거부 확인
  page(() => {
    const w = GAME.S.world, p = w.localActor;
    // 성안에서 먼저 초기화로 자유 포인트 6점을 만든 뒤 성밖 교전 상황 연출
    check(GAME.dispatch({ type: 'resetStats', actorId: p.id }) && p.statPts === 6, '성안 초기화 후 외출');
    p.x = DATA.FIELD1.spawn[0] + 28;
    p.y = DATA.FIELD1.spawn[1] + 28;
    p.lastCombatAt = w.t;
    const foe = w.monsters.find(m => !m.dead);
    if (foe) { foe.x = p.x + 1.8; foe.y = p.y + 0.5; foe.asleep = false; foe.state = 'chase'; foe.target = p; }
    UI.openHeroSheet('stat');
    frameNow();
    inspectStatSheet('교전중');

    const recBtn = document.querySelector('#stat-items [data-stat-act="recommend"]');
    const rstBtn = document.querySelector('#stat-items [data-stat-act="reset"]');
    const addBtn = document.querySelector('#stat-items [data-stat-act="add"][data-stat-key="str"]');
    check(recBtn.disabled && rstBtn.disabled && addBtn.disabled, '교전 중 [+]/추천/초기화 단추 모두 비활성');
    check(document.querySelector('#stat-items .stat-msg').textContent.includes('교전 중'), '교전 중 안내 문구 표시');
    check(!GAME.dispatch({ type: 'allocStats', actorId: p.id, op: 'recommend' }) && !GAME.dispatch({ type: 'resetStats', actorId: p.id }),
      '교전 중 dispatch 직접 호출도 거부');
  });
  capture('들판_교전잠금');
  page(() => {
    touchBtn(document.getElementById('kit-close'), '능력치 창 닫기');
    check(!document.getElementById('hero-sheet').open, '창 닫힘 확인');
  });

  const errs = page(() => window.qaErrors);
  if (errs.length) throw Error(width + 'x' + height + ' 콘솔 오류: ' + errs.join(' | '));
  return { size: width + 'x' + height, btnCount: flowStats.btnCount, minW: flowStats.minW, minH: flowStats.minH };
}

const results = [
  phone(390, 844),
  phone(844, 390),
  phone(360, 640),
];
console.log('v2.05c 능력치 폰 검사 통과: ' + JSON.stringify(results));
