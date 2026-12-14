// game/에서 osascript -l JavaScript tools/v205d-phone.js
// v2.05d: 세 해상도(390×844, 844×390, 360×640) 스킬창 조감판·무기 비교·SP 연마·초기화·고전 보조 보기·성안 끌기·중간보스 비노출·화면 저장 검사
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}

const sharedView = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'sheet205d');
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
    const outPath = root + '/검사화면/v205d_' + width + 'x' + height + '_' + tag + '.png';
    if (!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(outPath, true)) {
      throw Error('촬영 실패 ' + outPath);
    }
  }

  // 1. 프롤로그 건너뛰기 시작 + 중간 보스 오작동 미노출 확인 + 성안 끌기 이동 + #home-skill 점 표시 확인
  const dragDelta = page(() => {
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
      for (const el of [document.documentElement, document.body, ...document.querySelectorAll('#hero-sheet, #skill-book, #skill-book .hero-pane-sheet, #two-skill-pane, #two-skill-pane .two-skill-layout, #two-skill-pane .two-skill-left, #two-skill-pane .two-skill-right, #two-skill-pane .two-skill-top, #two-skill-pane .two-skill-board, #two-skill-pane .two-skill-detail, #classic-skill-pane, #home-bar')]) {
        if (!el || el.hidden || el.closest('[hidden]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 밖 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [r.left, r.right, innerWidth]);
      }
    };
    window.touchBtn = (btn, label) => {
      check(!!btn && !btn.hidden && !btn.closest('[hidden]') && !btn.disabled, '단추 없음/비활성 ' + label);
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = btn.getBoundingClientRect();
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + label + ' ' + [r.width, r.height]);
      check(r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, '단추 경계 밖 ' + label + ' ' + JSON.stringify(r));
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(hit && (btn === hit || btn.contains(hit)), '단추 가림 ' + label + ' hit=' + (hit?.id || hit?.tagName));
      btn.click();
    };
    window.inspectSkillSheet = tag => {
      assertNoOverflow(tag);
      const sheet = document.getElementById('hero-sheet');
      const scroller = document.querySelector('#skill-book .hero-pane-sheet');
      check(sheet.open && !document.getElementById('skill-book').hidden, '스킬 탭 닫혀 있음 ' + tag);
      for (const bad of ['내구도', '수리']) {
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
      for (const el of sheet.querySelectorAll('.two-down, .two-skill-msg, .stat-pts-badge')) {
        const st = getComputedStyle(el);
        assertNotRedColor(st.color, tag + ':down-or-msg-color');
        assertNotRedColor(st.borderTopColor, tag + ':down-or-msg-border');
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
      const paneBtns = [...scroller.querySelectorAll('button')].filter(b => !b.hidden && !b.closest('[hidden]') && b.getBoundingClientRect().width > 0);
      const offset = scroller.scrollTop;
      const boxes = paneBtns.map(b => {
        const r = b.getBoundingClientRect();
        return [b.textContent.trim().slice(0, 22), { left: r.left, right: r.right, top: r.top + offset, bottom: r.bottom + offset }];
      });
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [n1, a] = boxes[i], [n2, b] = boxes[j];
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5,
            '본문 단추 겹침 ' + tag + ' [' + n1 + '] / [' + n2 + ']');
        }
      }
      if (innerWidth > innerHeight) {
        const leftCol = scroller.querySelector('.two-skill-left').getBoundingClientRect();
        const rightCol = scroller.querySelector('.two-skill-right').getBoundingClientRect();
        check(leftCol.right <= rightCol.left + 1, '가로 844×390 두 단추 스킬 좌우 2단 배치');
      }
      return { btnCount: visBtns.length, minW: Math.round(minW * 10) / 10, minH: Math.round(minH * 10) / 10 };
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '버전 제목 v2.07a');
    DATA.TWO_BUTTON.combo.defaultOn=false; // 이 검사의 v2.05 무기 비교와 파랑 물약 동작
    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('knight', false, 'male', 'human');
    skip.click();

    const w = GAME.S.world, p = w.localActor;
    for (const k in DATA.NESTS) GAME.nestSt(k).peace = 3600;
    for (let i = 0; i < 6; i++) GAME.update(.05);
    frameNow();
    check(GAME.activeMiniBoss(p) === null, '프롤로그 건너뛰기 직후 중간 보스 막대 미노출');

    // 성안 진입: 중간 보스 미노출 + Lv1(0 SP)일 때 점 없음 + 성안 끌기 이동 확인
    [p.x, p.y] = DATA.FIELD1.spawn;
    for (let i = 0; i < 6; i++) GAME.update(.05);
    frameNow();
    check(GAME.activeMiniBoss(p) === null, '성안에서 중간 보스 막대 미노출');
    const homeSkill = document.getElementById('home-skill');
    check(document.body.classList.contains('two-home') && !homeSkill.classList.contains('has-dot'), 'Lv1(SP 0) #home-skill 점 없음');

    for (const b of document.querySelectorAll('#home-bar button')) {
      const r = b.getBoundingClientRect();
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '#home-bar 단추 44px 이상 ' + b.id);
    }

    // 성안 화면 끌기 이동(walking) 정상 작동 확인
    const canvas = document.getElementById('view');
    const sx = innerWidth * 0.5, sy = innerHeight * 0.44;
    let moved = 0;
    for (const [dx, dy] of [[46, 0], [-46, 0], [0, 46], [0, -46]]) {
      const x0 = p.x, y0 = p.y;
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 41, pointerType: 'touch', clientX: sx, clientY: sy }));
      canvas.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 41, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      for (let i = 0; i < 14; i++) GAME.update(.05);
      canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 41, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      GAME.update(.05);
      moved = Math.max(moved, Math.hypot(p.x - x0, p.y - y0));
      if (moved > 0.5) break;
    }
    check(moved > 0.5, '성안 끌기 이동 dist=' + moved);
    if (GAME.S.interior) GAME.dispatch({ type: 'exitInterior', actorId: GAME.S.localId });
    if (!document.getElementById('shop').classList.contains('hidden')) UI.toggleShop();
    if (document.getElementById('pane-inn').open) document.getElementById('pane-inn').close();
    [p.x, p.y] = DATA.FIELD1.spawn;

    // Lv1 -> Lv7 레벨업 (SP 3점 획득) → #home-skill 노란 점(has-dot) 켜짐
    let xp = 0;
    for (let i = 0; i < 6; i++) xp += DATA.XP_NEXT[i];
    GAME.dev.gainXp(xp);
    p.gold = 300;
    GAME.update(.05);
    frameNow();
    check(p.lv === 7 && p.skillPts === 3 && homeSkill.classList.contains('has-dot'), 'Lv7(SP 3) 성안 #home-skill 노란 점 켜짐');
    return Number(moved.toFixed(2));
  });
  capture('성안_홈바점');

  // 2. #home-skill 열기 + 무기 비교(한손검 ↔ 양손검) 미리보기 검증
  const baseMetrics = page(() => {
    const p = GAME.S.world.localActor;
    touchBtn(document.getElementById('home-skill'), '#home-skill 열기');
    check(document.getElementById('hero-sheet').open && !document.getElementById('skill-book').hidden, '스킬 탭 열림');
    check(document.getElementById('hero-tab-skill').classList.contains('has-dot'), '하단 스킬 탭 노란 점 표시');

    // 착용 무기(한손검) 상태에서 양손검 미리보기 클릭 → 한손검↔양손검 탭 공격 차이 노출 확인
    const curKind = p.gear.weapon.kind;
    const altKind = curKind === 'sword' ? 'greatsword' : 'sword';
    touchBtn(document.querySelector(`#two-skill-pane [data-two-weapon="${altKind}"]`), '다른 무기 미리보기');
    const diffText = document.querySelector('#two-skill-pane .two-weapon-diff').textContent;
    check(diffText.includes('비교') && diffText.includes('사거리') && diffText.includes('반경') && diffText.includes('방패'),
      '한손검↔양손검 탭 공격 비교 차이 표시: ' + diffText);
    const downEl = document.querySelector('#two-skill-pane .two-down');
    check(!!downEl, '내림(▼) 표시 요소 존재');
    assertNotRedColor(getComputedStyle(downEl).color, '내림(▼) 글자색 빨강 금지');

    touchBtn(document.querySelector('#two-skill-pane [data-two-cell="tapBlue"]'), '파랑 탭 기본기 선택');
    return inspectSkillSheet('스킬_무기비교');
  });
  capture('스킬_무기비교');

  // 3. GAME.dispatch 경유 1~5단계 연마 + SP 소진 시 점 해제 + 초기화 확인
  page(() => {
    const p = GAME.S.world.localActor;
    const dispatched = [];
    const orig = GAME.dispatch;
    try {
      GAME.dispatch = act => { dispatched.push(act.type + ':' + (act.key || '')); return orig(act); };
      // 착용 무기로 되돌리고 파랑 1바퀴(넓게 후려치기) 선택 후 SP 3점 모두 연마 (Lv.1 -> Lv.4)
      touchBtn(document.querySelector(`#two-skill-pane [data-two-weapon="${p.gear.weapon.kind}"]`), '착용 무기 복귀');
      touchBtn(document.querySelector('#two-skill-pane [data-two-cell="b1"]'), '파랑 1바퀴 선택');
      for (let i = 0; i < 3; i++) {
        touchBtn(document.querySelector('#two-skill-pane [data-two-act="skillUp"]'), 'b1 연마 ' + (i + 1));
      }
      check(p.skillRanks.b1 === 4 && p.skillPts === 0, 'b1 Lv.4 연마 및 SP 0');
      check(!document.getElementById('home-skill').classList.contains('has-dot') && !document.getElementById('hero-tab-skill').classList.contains('has-dot'),
        'SP 모두 소진 시 노란 점 즉시 해제');

      // 무료 1회 초기화 후 다시 b1 Lv.2, r2 Lv.2 연마 (SP 1점 남김)
      touchBtn(document.querySelector('#two-skill-pane [data-two-act="resetSkills"]'), '무료 1회 초기화');
      check(p.skillRanks.b1 === 1 && p.skillPts === 3 && p.freeSkillReset === 0, '무료 1회 초기화 완료');
      check(document.getElementById('home-skill').classList.contains('has-dot'), '초기화 후 SP 남으면 다시 점 켜짐');

      touchBtn(document.querySelector('#two-skill-pane [data-two-act="skillUp"]'), 'b1 Lv.2 재연마');
      touchBtn(document.querySelector('#two-skill-pane [data-two-cell="r2"]'), '빨강 2바퀴 선택');
      touchBtn(document.querySelector('#two-skill-pane [data-two-act="skillUp"]'), 'r2 Lv.2 연마');
    } finally {
      GAME.dispatch = orig;
    }
    check(dispatched.join(',') === 'skillUp:b1,skillUp:b1,skillUp:b1,resetSkills:,skillUp:b1,skillUp:r2',
      '모든 연마·초기화 GAME.dispatch 경유: ' + dispatched.join(','));
    check(p.skillRanks.b1 === 2 && p.skillRanks.r2 === 2 && p.skillPts === 1, '재연마 후 상태 일치');
    inspectSkillSheet('스킬_연마완료');
  });
  capture('스킬_연마완료');

  // 4. [고전·동료 기술] 보조 보기 펼침 검증
  page(() => {
    touchBtn(document.querySelector('#two-skill-pane [data-two-act="toggleClassic"]'), '고전·동료 기술 보기');
    check(!document.getElementById('classic-skill-pane').hidden, '고전·동료 기술 영역 열림');
    const cells = [...document.querySelectorAll('#skill-cells [data-skill]')];
    check(cells.length === 5, '고전 Q/X 5칸 유지');
    touchBtn(cells[3], '고전 둘째 기술 선택');
    check(document.getElementById('ally-skill-summary').textContent.includes('동료 기술'), '동료 기술 요약 표시');
    inspectSkillSheet('고전동료기술');
    touchBtn(document.querySelector('#two-skill-pane [data-two-act="toggleClassic"]'), '고전·동료 기술 접기');
    check(document.getElementById('classic-skill-pane').hidden, '고전·동료 기술 접힘');
  });
  // 펼친 모습 저장을 위해 다시 펼쳐 캡처 후 접기
  page(() => { touchBtn(document.querySelector('#two-skill-pane [data-two-act="toggleClassic"]'), '캡처용 펼치기'); });
  capture('고전동료기술');
  page(() => { touchBtn(document.querySelector('#two-skill-pane [data-two-act="toggleClassic"]'), '캡처 후 접기'); });

  // 5. 성밖 들판 교전 중 열람 허용 + 연마·초기화 단추 잠금 및 빨강 금지 확인
  page(() => {
    touchBtn(document.getElementById('kit-close'), '통합 창 닫기');
    const w = GAME.S.world, p = w.localActor;
    p.x = DATA.FIELD1.town.x1 + 10;
    p.y = DATA.FIELD1.center;
    p.lastCombatAt = w.t;
    p.hitT = 0.25;
    GAME.update(.01);
    frameNow();
    check(document.body.classList.contains('two-active') && GAME.isActorInCombat(p, w), '들판 교전 진입');
    document.querySelector('#hud .who').click();
    touchBtn(document.getElementById('hero-tab-skill'), '교전 중 스킬 탭 열기');
    const upBtn = document.querySelector('#two-skill-pane [data-two-act="skillUp"]');
    const rstBtn = document.querySelector('#two-skill-pane [data-two-act="resetSkills"]');
    check(upBtn.disabled && rstBtn.disabled, '교전 중 연마·초기화 단추 잠금');
    check(document.querySelector('#two-skill-pane .two-skill-msg').textContent.includes('교전 중'), '교전 중 거부 안내 표시');
    check(!GAME.dispatch({ type: 'skillUp', actorId: p.id, key: 'r2' }), '교전 중 skillUp dispatch 거부');
    document.querySelector('#two-skill-pane .two-skill-msg').scrollIntoView({ block: 'nearest', inline: 'nearest' });
    inspectSkillSheet('들판_교전잠금');
  });
  capture('들판_교전잠금');

  const errs = page(() => window.qaErrors);
  if (errs.length) throw Error(width + 'x' + height + ' 콘솔 오류: ' + errs.join(' | '));
  return { res: width + 'x' + height, dragDelta, ...baseMetrics };
}

const results = [
  phone(390, 844),
  phone(844, 390),
  phone(360, 640),
];
console.log('v2.05d 스킬창 폰 검사 통과: ' + JSON.stringify(results));
