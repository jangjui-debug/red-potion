// game/에서 osascript -l JavaScript tools/v205-sheets-phone.js
// v2.05e 통합 폰 검사: 세 해상도(390×844, 844×390, 360×640)에서
// 프롤로그 창 열기 · 고향 첫 도착 #home-bar 1회 안내 · 성안 세 탭(장비·능력치·스킬) 넘침 0·겹침 0·44px ·
// 대장간 왕복 · 상점 '한 번에 정리' 동선 · 탭 스크롤/선택 유지 · 마지막 탭 복원 · 화면 저장
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}

const sharedView = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'sheet205e');
sharedView.preferences.privateBrowsingEnabled = true;
let nextBootId = 1;

function phone(width, height) {
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  // 본부를 거치지 않고 캐릭터를 직접 시작하므로 본부 자동 실행만 제외한다.
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js
    .replace('<script src="js/guild_hq.js"></script>', '');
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
    spin(.10);
    page(() => { GAME.draw(); UI.update(); });
    spin(.05);
    const rect = view.bounds, rep = view.bitmapImageRepForCachingDisplayInRect(rect);
    view.cacheDisplayInRectToBitmapImageRep(rect, rep);
    const outPath = root + '/검사화면/v205e_' + width + 'x' + height + '_' + tag + '.png';
    if (!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(outPath, true)) {
      throw Error('촬영 실패 ' + outPath);
    }
  }

  // 1. 공통 검사 도구 + 프롤로그(두 단추 튜토리얼) 안 주인공 창 열기 확인
  page(() => {
    window.check = (ok, msg) => { if (!ok) throw Error(msg); };
    window.frameNow = () => {
      GAME.resize();
      const w = GAME.S?.world;
      if (w?.horde) HordeControls.refresh(performance.now(), w, true);
      else { HordeControls.leaveEscape(); UI.update(); }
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
    window.touchBtn = (btn, label) => {
      check(!!btn && !btn.hidden && !btn.closest('[hidden]') && !btn.disabled, '단추 없음/비활성 ' + label);
      btn.scrollIntoView({ block: btn.closest('#shop') ? 'center' : 'nearest', inline: 'nearest' });
      const r = btn.getBoundingClientRect();
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + label + ' ' + [r.width, r.height]);
      check(r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, '단추 경계 밖 ' + label + ' ' + JSON.stringify(r));
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(hit && (btn === hit || btn.contains(hit)), '단추 가림 ' + label + ' hit=' + (hit?.id || hit?.tagName));
      btn.click();
    };
    window.inspectActiveHeroSheet = tag => {
      const sheet = document.getElementById('hero-sheet');
      check(sheet.open, '주인공 창 닫혀 있음 ' + tag);
      const sheetRect = sheet.getBoundingClientRect();
      check(sheetRect.width > 200 && sheetRect.height > 200, '주인공 창 화면 표시 ' + tag + ' ' + [sheetRect.width, sheetRect.height]);
      for (const bad of ['내구도', '내구 ', '수리']) {
        check(!sheet.textContent.includes(bad), '금지 문구 노출 ' + tag + ' ' + bad);
      }
      for (const el of [document.documentElement, document.body, sheet,
        ...sheet.querySelectorAll('.hero-pane-sheet, #kit-items, #kit-items .paper-doll, #kit-items .gear-compare, #kit-items .gear-actions, #kit-items .bag-subtabs, #kit-items .bag-tiles, #kit-items .bag-items-pane, #stat-items .stat-layout, #stat-items .stat-overview, #stat-items .stat-derived-col, #stat-items .stat-grid, #two-skill-pane, #two-skill-pane .two-skill-layout, #two-skill-pane .two-skill-left, #two-skill-pane .two-skill-right, #classic-skill-pane')]) {
        if (!el || el.hidden || el.closest('[hidden]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 가로 경계 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [r.left, r.right, innerWidth]);
      }
      const pane = sheet.querySelector('.hero-tab-pane:not([hidden])');
      check(!!pane, '활성 탭 본문 없음 ' + tag);
      const scroller = pane.querySelector('.hero-pane-sheet');
      const clip = scroller.getBoundingClientRect();

      const visBtns = [...sheet.querySelectorAll('button')].filter(b => {
        if (b.hidden || b.closest('[hidden]')) return false;
        const st = getComputedStyle(b);
        return st.display !== 'none' && st.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
      });
      check(visBtns.length >= 6, '단추 부족 ' + tag);
      let minW = Infinity, minH = Infinity;
      for (const b of visBtns) {
        const r = b.getBoundingClientRect();
        minW = Math.min(minW, r.width);
        minH = Math.min(minH, r.height);
        check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '44px 미만 ' + tag + ' [' + b.textContent.trim() + '] ' + [r.width, r.height]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '단추 가로 넘침 ' + tag + ' [' + b.textContent.trim() + ']');
        if (b.disabled || b.classList.contains('locked')) {
          const st = getComputedStyle(b);
          assertNotRedColor(st.color, tag + ':disabled-color:' + b.textContent.trim());
          assertNotRedColor(st.borderTopColor, tag + ':disabled-border:' + b.textContent.trim());
          assertNotRedColor(st.backgroundColor, tag + ':disabled-bg:' + b.textContent.trim());
        }
      }
      for (const el of sheet.querySelectorAll('.cmp-down, .cmp-blocked, .two-down, .stat-warn, .stat-pts-badge, .doll-reserved')) {
        if (el.hidden || el.closest('[hidden]')) continue;
        const st = getComputedStyle(el);
        assertNotRedColor(st.color, tag + ':non-red-color');
        assertNotRedColor(st.borderTopColor, tag + ':non-red-border');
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

      const paneNodes = [...scroller.querySelectorAll('button, .doll-stage, .doll-reserved')].filter(el => {
        if (el.hidden || el.closest('[hidden]')) return false;
        const st = getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
      });
      const offset = scroller.scrollTop;
      const boxes = paneNodes.map(el => {
        const r = el.getBoundingClientRect();
        return [el.id || el.className || el.textContent.trim().slice(0, 18), { left: r.left, right: r.right, top: r.top + offset, bottom: r.bottom + offset }, el];
      });
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [n1, a, e1] = boxes[i], [n2, b, e2] = boxes[j];
          if (e1.contains(e2) || e2.contains(e1)) continue;
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5,
            '본문 요소 겹침 ' + tag + ' [' + n1 + '] / [' + n2 + ']');
        }
      }
      return { btnCount: visBtns.length, minW: Math.round(minW * 10) / 10, minH: Math.round(minH * 10) / 10 };
    };
    window.inspectShopPane = tag => {
      const shop = document.getElementById('shop');
      check(!shop.classList.contains('hidden'), '상점 창 닫혀 있음 ' + tag);
      const sheet = shop.querySelector('.shop-sheet');
      check(sheet.scrollWidth <= sheet.clientWidth + 1, '상점 가로 넘침 ' + tag + ' ' + [sheet.scrollWidth, sheet.clientWidth]);
      const btns = [...sheet.querySelectorAll('button')].filter(b => {
        if (b.hidden || b.closest('[hidden]')) return false;
        const st = getComputedStyle(b);
        return st.display !== 'none' && st.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
      });
      check(btns.length >= 3, '상점 단추 부족 ' + tag);
      let minW = Infinity, minH = Infinity;
      // 하단에 붙는 길 줄은 끝까지 내리면 본문 뒤의 원래 위치에서 겹침을 잴 수 있다.
      const savedTop = sheet.scrollTop;
      sheet.scrollTop = sheet.scrollHeight;
      const offset = sheet.scrollTop;
      const boxes = [];
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        minW = Math.min(minW, r.width);
        minH = Math.min(minH, r.height);
        check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '상점/대장간 단추 44px 미만 ' + tag + ' [' + b.textContent.trim() + '] ' + [r.width, r.height]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '상점 단추 가로 경계 밖 ' + tag);
        boxes.push([b.textContent.trim().slice(0, 18), { left: r.left, right: r.right, top: r.top + offset, bottom: r.bottom + offset }]);
      }
      sheet.scrollTop = savedTop;
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [n1, a] = boxes[i], [n2, b] = boxes[j];
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5,
            '상점/대장간 단추 겹침 ' + tag + ' [' + n1 + '] / [' + n2 + ']');
        }
      }
      return { btnCount: btns.length, minW: Math.round(minW * 10) / 10, minH: Math.round(minH * 10) / 10 };
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '제목 붉은 물약 v2.16');

    // 프롤로그(두 단추 튜토리얼)로 시작 → 안에서 #hud .who를 눌러 세 탭이 막힘없이 열리는지 검증
    DATA.TWO_BUTTON.combo.defaultOn=false; // 이 검사의 v2.05 무기 비교와 파랑 물약 동작
    localStorage.setItem('redpotion.fieldHorde', '1');
    UI.start('knight', false, 'male', 'human');
    frameNow();
    check(document.body.classList.contains('prison-escape') && document.body.classList.contains('two-tutorial'), '두 단추 프롤로그 시작');

    const hud = document.getElementById('hud'), who = document.querySelector('#hud .who');
    const hr = hud.getBoundingClientRect(), wr = who.getBoundingClientRect();
    check(hr.width >= 44 && hr.height >= 44 && wr.width > 40 && wr.height >= 12, '프롤로그 HUD(>=44px) 및 이름표 노출');
    who.click();
    inspectActiveHeroSheet('프롤로그_장비');
    touchBtn(document.getElementById('hero-tab-stat'), '프롤로그 능력치 탭');
    inspectActiveHeroSheet('프롤로그_능력치');
    touchBtn(document.getElementById('hero-tab-skill'), '프롤로그 스킬 탭');
    inspectActiveHeroSheet('프롤로그_스킬');
    touchBtn(document.getElementById('kit-close'), '프롤로그 창 닫기');
    check(!document.getElementById('hero-sheet').open, '프롤로그 창 정상 닫힘');
  });

  // 2. 고향 마을(샘골 마을) 첫 도착 시 #home-bar + 한 줄 1회 안내(#home-bar-hint) 검증 및 촬영
  page(() => {
    check(GAME.dispatch({ type: 'twoPrologueTown' }), '고향 마을 도착');
    GAME.update(.05);
    frameNow();
    check(GAME.mapRegion === 'home:spring_hollow' && document.body.classList.contains('two-home'), '고향 샘골 마을 two-home');

    const bar = document.getElementById('home-bar'), barR = bar.getBoundingClientRect();
    const hint = document.getElementById('home-bar-hint'), hintR = hint.getBoundingClientRect();
    check(!hint.hidden && hintR.width > 80 && hintR.height > 16, '고향 첫 도착 #home-bar-hint 표시');
    check(hintR.left >= -0.5 && hintR.right <= innerWidth + 0.5 && hintR.bottom <= barR.top + 0.5, '#home-bar-hint 경계 및 홈바 위 비겹침 배치');
    check(getComputedStyle(hint).pointerEvents === 'none', '#home-bar-hint 터치 비가림(pointer-events:none)');

    // 안내가 떠 있는 동안에도 화면 끌기 이동(walking)이 막히지 않는지 확인
    const p = GAME.S.world.localActor, canvas = document.getElementById('view');
    const sx = innerWidth * 0.5, sy = innerHeight * 0.44;
    check(document.elementFromPoint(sx, sy) === canvas, '고향 중앙 캔버스 터치 가능');
    let moved = 0;
    for (const [dx, dy] of [[46, 0], [-46, 0], [0, 46], [0, -46]]) {
      const x0 = p.x, y0 = p.y;
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 21, pointerType: 'touch', clientX: sx, clientY: sy }));
      canvas.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 21, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      for (let i = 0; i < 10; i++) GAME.update(.04);
      canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 21, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      GAME.update(.04);
      moved = Math.max(moved, Math.hypot(p.x - x0, p.y - y0));
      if (moved > 0.35) break;
    }
    check(moved > 0.35, '고향 안내 노출 중 끌기 이동 정상 작동');
    frameNow();
  });
  capture('고향첫도착_안내');

  page(() => {
    // 홈바 탭 즉시 안내가 사라지고 닫은 뒤에도 다시 뜨지 않는지 확인
    touchBtn(document.getElementById('home-equip'), '고향 #home-equip 탭');
    check(document.getElementById('home-bar-hint').hidden, '홈바 탭 즉시 안내 숨김');
    touchBtn(document.getElementById('kit-close'), '고향 창 닫기');
    frameNow();
    check(document.getElementById('home-bar-hint').hidden, '창 닫은 뒤에도 고향 안내 재노출 없음');
  });

  // 3. 성안(붉은샘 성) 이동 → 세 탭 빈 상태 확인 → 포인트·새 장비 점 점등 → 장비 탭 & 대장간 왕복 검증
  const sheetStats = page(() => {
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('knight', false, 'male', 'human');
    skip.click();
    const w = GAME.S.world, p = w.localActor;
    for (const k in DATA.NESTS) GAME.nestSt(k).peace = 3600;
    [p.x, p.y] = DATA.FIELD1.spawn;
    w.bld.shop = 1;
    w.bld.smithy = 1;

    // 3-A. 세 탭 빈 상태(빈 가방 · 0점 · 0 SP) 넘침 0 · 겹침 0 · 44px 확인
    p.gearBag = [];
    GAME.dispatch({ type: 'statAuto', actorId: p.id, value: false });
    GAME.update(.05);
    frameNow();
    touchBtn(document.getElementById('home-equip'), '빈 상태 장비 열기');
    check(document.getElementById('kit-items').textContent.includes('가방이 비어 있습니다'), '빈 가방 안내 문구');
    inspectActiveHeroSheet('빈장비');
    touchBtn(document.getElementById('hero-tab-stat'), '빈 상태 능력치 탭');
    check(document.getElementById('stat-items').textContent.includes('남은 포인트 0점'), '0점 안내 문구');
    inspectActiveHeroSheet('빈능력치');
    touchBtn(document.getElementById('hero-tab-skill'), '빈 상태 스킬 탭');
    check(document.getElementById('two-skill-pane').textContent.includes('남은 SP 0점'), '0 SP 안내 문구');
    inspectActiveHeroSheet('빈스킬');
    touchBtn(document.getElementById('kit-close'), '빈 상태 닫기');

    // 3-B. Lv.12 성장 + 상향 장비·여분 무기·잡장비·전리품 준비
    let xp = 0;
    for (let i = 0; i < 11; i++) xp += DATA.XP_NEXT[i];
    GAME.dev.gainXp(xp);
    p.gold = 1650;
    p.gearAsh = 34;
    p.mats.weapon = 5;
    p.mats.armor = 3;
    p.inv.red = 14;
    p.inv.blue = 4;
    p.inv.jelly = 18;
    p.inv.fang = 10;
    for (const k in p.up) p.up[k] = 3;

    const upWep = KnightGear.item(p, 'greatsword', 2);
    upWep.grade = 'radiant';
    upWep.origin = 'west';
    upWep.options = [{ key: 'atk', value: 4 }, { key: 'speed', value: 9 }, { key: 'siphon', value: 2 }];

    const spareSpear = KnightGear.item(p, 'spear', 0);
    spareSpear.grade = 'forged';
    spareSpear.origin = 'east';
    spareSpear.options = [{ key: 'atk', value: 3 }, { key: 'range', value: 10 }];

    const junkArmor = KnightGear.item(p, 'armor', 0);
    junkArmor.grade = 'rough';
    junkArmor.options = [{ key: 'def', value: 1 }];

    const offWand = { id: 'off-wand', kind: 'stormWand', lv: 1, grade: 'rough', options: [{ key: 'atk', value: 1 }], locked: false, star: false, origin: 'south' };
    p.autoAsh = 1;
    p.gearBag = [upWep, spareSpear, junkArmor, offWand];
    GAME.update(.05);
    frameNow();

    // 성안 끌기 이동 확인 및 세 알림 점 동시 점등 확인
    const canvas = document.getElementById('view'), sx = innerWidth * 0.5, sy = innerHeight * 0.44;
    let castleMoved = 0;
    for (const [dx, dy] of [[46, 0], [-46, 0], [0, 46], [0, -46]]) {
      const x0 = p.x, y0 = p.y;
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 31, pointerType: 'touch', clientX: sx, clientY: sy }));
      canvas.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 31, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      for (let i = 0; i < 12; i++) GAME.update(.05);
      canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 31, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      GAME.update(.05);
      castleMoved = Math.max(castleMoved, Math.hypot(p.x - x0, p.y - y0));
      if (castleMoved > 0.5) break;
    }
    check(castleMoved > 0.5, '성안 끌기 이동 dist=' + castleMoved);
    if (GAME.S.interior) GAME.dispatch({ type: 'exitInterior', actorId: GAME.S.localId });
    if (!document.getElementById('shop').classList.contains('hidden')) UI.toggleShop();
    [p.x, p.y] = DATA.FIELD1.spawn;
    GAME.update(.05);
    frameNow();

    for (const id of ['home-equip', 'home-stat', 'home-skill']) {
      check(document.getElementById(id).classList.contains('has-dot'), '성안 홈바 노란 점 표시 ' + id);
    }

    // 장비 탭 열기 + 여분 창 선택 + 대장간 바로가기 노출 확인
    touchBtn(document.getElementById('home-equip'), '성안 장비 탭 열기');
    for (const id of ['hero-tab-equip', 'hero-tab-stat', 'hero-tab-skill']) {
      check(document.getElementById(id).classList.contains('has-dot'), '하단 탭 노란 점 표시 ' + id);
    }
    touchBtn(document.querySelector('#kit-items .bag-tiles [data-key="' + spareSpear.id + '"]'), '여분 창 비교 선택');
    check(!!document.querySelector('#kit-items [data-kit="openForge"]'), '[⚒ 강화하러 가기 ▸] 노출');
    const eqRes = inspectActiveHeroSheet('장비탭_대장간연결');
    return { castleMoved: Number(castleMoved.toFixed(2)), eqRes, spearId: spareSpear.id, upWepId: upWep.id };
  });
  spin(.15);
  capture('장비탭_대장간연결');

  // 4. [⚒ 강화하러 가기 ▸] → 대장간(#pane-forge) 강화 & 단추 검사 → 촬영 → [⚔ 장비창으로 돌아오기] 왕복 검증
  const forgeStats = page(({ spearId }) => {
    const w = GAME.S.world, p = w.localActor;
    touchBtn(document.querySelector('#kit-items [data-kit="openForge"]'), '[⚒ 강화하러 가기 ▸] 탭');
    check(!document.getElementById('hero-sheet').open && !document.getElementById('shop').classList.contains('hidden') &&
          document.getElementById('pane-forge').classList.contains('active'), '대장간(#pane-forge) 바로 열림');
    const enhBtn = document.querySelector('#forge [data-kit="enhance"][data-key="' + spearId + '"]');
    check(!!enhBtn, '선택한 창이 대장간 강화 대상으로 자동 선택됨');
    const origRng = w.rng;
    w.rng = () => 0.05;
    touchBtn(enhBtn, '대장간 창 강화 실행');
    w.rng = origRng;
    const spear = p.gearBag.find(i => i.id === spearId);
    check(!!spear && spear.lv >= 1, '대장간 강화 성공 lv=' + spear?.lv);
    return inspectShopPane('대장간_강화');
  }, sheetStats);
  capture('대장간_돌아오기');

  // [⚔ 장비창으로 돌아오기] → 선택 유지 확인 → [🧪 물약·재료] '한 번에 정리' 동선 확인 및 촬영
  const itemsStats = page(({ spearId, upWepId }) => {
    const p = GAME.S.world.localActor;
    touchBtn(document.getElementById('forge-back-equip'), '[⚔ 장비창으로 돌아오기] 탭');
    check(document.getElementById('shop').classList.contains('hidden') && document.getElementById('hero-sheet').open &&
          !document.getElementById('kit-panel').hidden, '대장간 → 장비창 복귀');
    const pressed = document.querySelector('#kit-items .bag-tiles [aria-pressed="true"]');
    check(pressed && pressed.dataset.key === spearId, '대장간 왕복 후 강화한 창 선택 유지');

    // 상향 양손검 장착
    touchBtn(document.querySelector('#kit-items .bag-tiles [data-key="' + upWepId + '"]'), '양손검 선택');
    touchBtn(document.querySelector('#kit-items [data-kit="equip"]'), '양손검 장착');
    check(p.gear.weapon.id === upWepId, '양손검 장착 완료');

    // [🧪 물약·재료] 서브탭 전환 → [🧹 한 번에 정리] 탭 → 전리품·거친 갑옷 정리 및 물약 채움 → 상점 왕복 확인
    touchBtn(document.querySelector('#kit-items [data-kit="bagTab"][data-key="items"]'), '물약·재료 탭 전환');
    touchBtn(document.querySelector('#kit-items [data-kit="tidyNow"]'), '물약·재료 한 번에 정리');
    check(p.inv.jelly === 0 && p.inv.fang === 0 && p.inv.red + p.inv.blue === GAME.tidyTarget(), '한 번에 정리 물약·전리품 정리 완료');

    touchBtn(document.querySelector('#kit-items [data-kit="openShop"]'), '물약 상점 바로가기');
    inspectShopPane('물약상점_동선');
    check(document.getElementById('shop-to-equip').textContent.includes('돌아오기'), '상점 내 장비창으로 돌아오기 표시');
    touchBtn(document.getElementById('shop-to-equip'), '상점 → 장비창으로 돌아오기');
    check(document.getElementById('hero-sheet').open && !!document.querySelector('#kit-items .bag-items-pane'), '상점 왕복 후 물약·재료 서브탭 유지');
    return inspectActiveHeroSheet('물약재료_정리동선');
  }, sheetStats);
  capture('물약재료_정리동선');

  // 5. 능력치 탭 전환 · 배분 · 가로/세로 넘침 0 · 겹침 0 · 44px 검증 및 촬영
  const statMetrics = page(() => {
    const p = GAME.S.world.localActor;
    touchBtn(document.getElementById('hero-tab-stat'), '능력치 탭 전환');
    touchBtn(document.querySelector('#stat-items [data-stat-act="add"][data-stat-key="str"]'), '힘 +1 미리보기');
    touchBtn(document.querySelector('#stat-items [data-stat-act="add"][data-stat-key="vit"]'), '체질 +1 미리보기');
    touchBtn(document.querySelector('#stat-items [data-stat-act="commit"]'), '포인트 확정');
    touchBtn(document.querySelector('#stat-items [data-stat-act="recommend"]'), '남은 포인트 추천 배분');
    check(p.statPts === 0 && !document.getElementById('home-stat').classList.contains('has-dot') &&
          !document.getElementById('hero-tab-stat').classList.contains('has-dot'), '능력치 점 해제');
    touchBtn(document.querySelector('#stat-items [data-stat-formula="weight"]'), '무게 공식 선택');
    document.getElementById('stat-items').scrollTop = 0;
    return inspectActiveHeroSheet('능력치탭');
  });
  capture('능력치탭');

  // 6. 스킬 탭 전환 · 무기 비교 · SP 연마 · 고전 보조 보기 · 44px 검증 및 촬영
  const skillMetrics = page(() => {
    const p = GAME.S.world.localActor;
    touchBtn(document.getElementById('hero-tab-skill'), '스킬 탭 전환');
    touchBtn(document.querySelector('#two-skill-pane [data-two-weapon="sword"]'), '한손검 탭 비교 미리보기');
    touchBtn(document.querySelector('#two-skill-pane [data-two-cell="b1"]'), '파랑 1바퀴 선택');
    for (let i = 0; i < 3; i++) touchBtn(document.querySelector('#two-skill-pane [data-two-act="skillUp"]'), 'b1 연마');
    touchBtn(document.querySelector('#two-skill-pane [data-two-cell="r3"]'), '빨강 3바퀴 선택');
    for (let i = 0; i < 2; i++) touchBtn(document.querySelector('#two-skill-pane [data-two-act="skillUp"]'), 'r3 연마');
    check(p.skillPts === 0 && !document.getElementById('home-skill').classList.contains('has-dot') &&
          !document.getElementById('hero-tab-skill').classList.contains('has-dot'), '스킬 SP 소진 후 점 해제');
    document.getElementById('skill-scroller').scrollTop = 0;
    return inspectActiveHeroSheet('스킬탭');
  });
  capture('스킬탭');

  // 7. 탭 전환 스크롤 위치·선택 유지 & 닫았다 열면 마지막 탭 복원 검증
  page(() => {
    // 스킬 탭에서 고전·동료 기술을 펼쳐 스크롤 여유를 만든 뒤 스크롤 위치 설정
    touchBtn(document.querySelector('#two-skill-pane [data-two-act="toggleClassic"]'), '고전·동료 기술 펼치기');
    inspectActiveHeroSheet('스킬탭_고전펼침');
    const skillSc = document.getElementById('skill-scroller');
    const targetSkillScroll = Math.min(90, Math.max(0, skillSc.scrollHeight - skillSc.clientHeight));
    skillSc.scrollTop = targetSkillScroll;
    const savedSkillScroll = skillSc.scrollTop;

    // 장비 탭(물약·재료 유지 중)으로 이동해 스크롤 설정 → 능력치 탭(무게 공식 선택 유지 확인) → 다시 스킬 탭 복귀
    touchBtn(document.getElementById('hero-tab-equip'), '장비 탭 복귀');
    check(!!document.querySelector('#kit-items .bag-items-pane'), '장비 탭 물약·재료 서브탭 유지');
    const kitSc = document.getElementById('kit-scroller');
    kitSc.scrollTop = Math.min(72, Math.max(0, kitSc.scrollHeight - kitSc.clientHeight));
    const savedKitScroll = kitSc.scrollTop;

    touchBtn(document.getElementById('hero-tab-stat'), '능력치 탭 복귀');
    check(document.querySelector('#stat-items [data-stat-formula="weight"]').getAttribute('aria-pressed') === 'true', '능력치 탭 공식 선택 유지');

    touchBtn(document.getElementById('hero-tab-equip'), '장비 탭 재복귀');
    check(Math.abs(document.getElementById('kit-scroller').scrollTop - savedKitScroll) <= 1,
      '장비 탭 스크롤 위치 유지 ' + [document.getElementById('kit-scroller').scrollTop, savedKitScroll]);

    touchBtn(document.getElementById('hero-tab-skill'), '스킬 탭 재복귀');
    check(!document.getElementById('classic-skill-pane').hidden &&
          document.querySelector('#two-skill-pane [data-two-cell="r3"]').getAttribute('aria-pressed') === 'true' &&
          Math.abs(document.getElementById('skill-scroller').scrollTop - savedSkillScroll) <= 1,
      '스킬 탭 선택(r3)·고전 펼침·스크롤 위치 유지');

    // 스킬 탭 상태에서 닫았다가 HUD 이름표(#hud .who)로 다시 열면 마지막 탭(스킬)과 스크롤 그대로 열림!
    touchBtn(document.getElementById('kit-close'), '스킬 탭에서 닫기');
    check(!document.getElementById('hero-sheet').open, '창 닫힘');
    document.querySelector('#hud .who').click();
    check(document.getElementById('hero-sheet').open && !document.getElementById('skill-book').hidden,
      '닫았다 열면 마지막 탭(스킬) 복원');
    check(Math.abs(document.getElementById('skill-scroller').scrollTop - savedSkillScroll) <= 1,
      '닫았다 다시 열어도 스크롤 위치 유지');
    touchBtn(document.getElementById('kit-close'), '마무리 닫기');
    check(!qaErrors.length, '콘솔 오류: ' + JSON.stringify(qaErrors));
  });

  return {
    res: width + 'x' + height,
    castleDrag: sheetStats.castleMoved,
    equipBtns: sheetStats.eqRes.btnCount,
    equipMin: sheetStats.eqRes.minW + 'x' + sheetStats.eqRes.minH,
    forgeBtns: forgeStats.btnCount,
    forgeMin: forgeStats.minW + 'x' + forgeStats.minH,
    itemsMin: itemsStats.minW + 'x' + itemsStats.minH,
    statBtns: statMetrics.btnCount,
    statMin: statMetrics.minW + 'x' + statMetrics.minH,
    skillBtns: skillMetrics.btnCount,
    skillMin: skillMetrics.minW + 'x' + skillMetrics.minH,
  };
}

const results = [
  phone(390, 844),
  phone(844, 390),
  phone(360, 640),
];
console.log('PASS v2.05e 통합 폰 검사 통과: ' + JSON.stringify(results));
