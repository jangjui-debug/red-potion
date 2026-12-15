// game/에서 osascript -l JavaScript tools/v206a-phone.js
// v2.06a 대장간 무기·방어구 강화 WebKit 폰 검사 (390×844 · 844×390 · 360×640)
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
      }
    });
  };
  const html = source.replace('<head>', '<head><script>window.qaBoot=' + bootId + ';(' + setup + ')()</script>');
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
    const file = root + '/검사화면/v206a_' + tagRes + '_' + stepName + '.png';
    const ok = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(file, true);
    assert(ok, '화면 저장 실패 ' + file);
    savedFiles.push(file);
  }

  // 1. 공통 검증 도우미 설치 + 성안 진입 · 끌기 이동 · #home-bar → #hero-sheet → [⚒ 강화하러 가기 ▸] 연결 확인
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
      btn.scrollIntoView({ block: btn.closest('#shop') ? 'center' : 'nearest', inline: 'nearest' });
      const r = btn.getBoundingClientRect();
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '단추 44px 미만 ' + label + ' ' + [r.width, r.height]);
      check(r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5,
        '단추 화면 경계 밖 ' + label + ' ' + JSON.stringify(r));
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(hit && (btn === hit || btn.contains(hit)), '단추 가림 ' + label + ' hit=' + (hit?.id || hit?.className || hit?.tagName));
      btn.click();
      UI.update();
    };
    window.inspectForgeLayout = tag => {
      const shop = document.getElementById('shop');
      const pane = document.getElementById('pane-forge');
      const sheet = shop.querySelector('.shop-sheet');
      check(!shop.classList.contains('hidden') && pane.classList.contains('active'), '대장간 창 닫혀 있음 ' + tag);
      for (const bad of ['내구도', '내구 ', '수리']) {
        check(!pane.textContent.includes(bad), '금지 문구 노출 ' + tag + ' ' + bad);
      }
      for (const el of [document.documentElement, document.body, sheet, pane,
        ...pane.querySelectorAll('#forge, .forge-enh-layout, .forge-pick-col, .forge-anvil-col, .forge-worn-grid, .forge-bag-grid, .forge-anvil, .anvil-actions, .anvil-supply, .kit-nav, .kit-list, .cast-parts')]) {
        if (!el || el.hidden || el.closest('[hidden]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 가로 경계 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [r.left, r.right, innerWidth]);
      }

      // 가로 화면(844×390)에서 좌측 장비 고르기와 우측 모루 카드가 실제로 좌우 2단으로 나뉘는지 검증
      const pickCol = pane.querySelector('.forge-pick-col');
      const anvilCol = pane.querySelector('.forge-anvil-col');
      if (innerWidth >= 700 && innerHeight <= 450 && pickCol && anvilCol) {
        const pr = pickCol.getBoundingClientRect(), ar = anvilCol.getBoundingClientRect();
        check(pr.right <= ar.left + 1.5, '가로 해상도 좌우 2단 분할 불일치 ' + tag + ' ' + [pr.right, ar.left]);
      }

      const btns = [...sheet.querySelectorAll('button')].filter(b => {
        if (b.hidden || b.closest('[hidden]')) return false;
        const st = getComputedStyle(b);
        return st.display !== 'none' && st.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
      });
      check(btns.length >= 10, '대장간 단추 부족 ' + tag + ' count=' + btns.length);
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
        check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '44px 미만 ' + tag + ' [' + b.textContent.trim() + '] ' + [r.width, r.height]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '단추 가로 경계 밖 ' + tag + ' [' + b.textContent.trim() + ']');
        boxes.push([b.textContent.trim().slice(0, 18), { left: r.left, right: r.right, top: r.top + offset, bottom: r.bottom + offset }, b]);
        if (b.disabled || b.classList.contains('is-warn') || b.classList.contains('is-armed') || b.classList.contains('danger')) {
          const st = getComputedStyle(b);
          assertNotRedColor(st.color, tag + ':btn-color:' + b.textContent.trim());
          assertNotRedColor(st.borderTopColor, tag + ':btn-border:' + b.textContent.trim());
          assertNotRedColor(st.backgroundColor, tag + ':btn-bg:' + b.textContent.trim());
        }
      }
      sheet.scrollTop = savedTop;
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [n1, a, e1] = boxes[i], [n2, b, e2] = boxes[j];
          if (e1.contains(e2) || e2.contains(e1)) continue;
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5,
            '대장간 단추 겹침 ' + tag + ' [' + n1 + '] / [' + n2 + ']');
        }
      }
      for (const el of pane.querySelectorAll('.boom, .worn-warn, .no-mat, .anvil-tag.is-worn, .forge-result-strip, .forge-msg')) {
        const st = getComputedStyle(el);
        assertNotRedColor(st.color, tag + ':warn-color');
        assertNotRedColor(st.borderTopColor, tag + ':warn-border');
        assertNotRedColor(st.backgroundColor, tag + ':warn-bg');
      }
      return { btnCount: btns.length, minW: Math.round(minW * 10) / 10, minH: Math.round(minH * 10) / 10 };
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '버전 제목 v2.07a');

    // 프롤로그 건너뛰기 → 성안 시작
    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('knight', false, 'male', 'human');
    skip.click();
    const w = GAME.S.world, p = w.localActor;
    [p.x, p.y] = DATA.FIELD1.spawn;
    p.gold = 3500;
    p.gearAsh = 24;
    p.inv.jelly = 25;
    p.inv.fang = 15;
    p.mats.weapon = 8;
    p.mats.armor = 8;
    for (const kind of ['armor', 'belt']) p.gear[kind] ??= KnightGear.item(p, kind);
    p.gear.shield = KnightGear.item(p, 'shield', 1); // 양손검 착용 중 등에 멘 방패

    const spareSpear1 = Object.assign(KnightGear.item(p, 'spear', 2), {
      grade: 'forged',
      origin: 'west',
      options: [{ key: 'atk', value: 3 }, { key: 'speed', value: 8 }],
    });
    const spareSpear2 = Object.assign(KnightGear.item(p, 'spear', 0), { grade: 'rough', options: [{ key: 'range', value: 7 }] });
    const specialBelt = KnightGear.item(p, 'belt', 0, 'boil');
    const lockedSword = Object.assign(KnightGear.item(p, 'sword', 4), { grade: 'radiant', locked: true, options: [{ key: 'atk', value: 4 }] });
    p.gearBag = [spareSpear1, spareSpear2, specialBelt, lockedSword];
    frameNow();

    // 성안 끌기 이동 + #home-bar 확인
    const bar = document.getElementById('home-bar'), barRect = bar.getBoundingClientRect();
    check(document.body.classList.contains('two-home') && barRect.width > 0 && barRect.height >= 44, '성안 #home-bar 노출');
    const cvs = document.getElementById('view'), cr = cvs.getBoundingClientRect();
    const sx = Math.round(cr.left + cr.width * 0.50), sy = Math.round(cr.top + cr.height * 0.45);
    const tx = Math.min(Math.round(cr.right - 20), sx + 88);
    const x0 = p.x, y0 = p.y;
    cvs.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 31, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: sx, clientY: sy }));
    cvs.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 31, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: tx, clientY: sy }));
    for (let i = 0; i < 12; i++) frameNow();
    cvs.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 31, pointerType: 'touch', isPrimary: true, button: 0, buttons: 0, clientX: tx, clientY: sy }));
    const moved = Math.hypot(p.x - x0, p.y - y0);
    check(moved > 0.35, '성안 끌기 이동 유지 dist=' + moved);
    if (GAME.S.interior) GAME.dispatch({ type: 'exitInterior', actorId: GAME.S.localId });
    if (!document.getElementById('shop').classList.contains('hidden')) document.getElementById('shop-close').click();
    [p.x, p.y] = DATA.FIELD1.spawn;
    frameNow();

    // #home-bar [⚔ 장비] → 특별 허리띠 선택 → [⚒ 강화하러 가기 ▸] → 대장간 모루 직행 확인
    touchBtn(document.getElementById('home-equip'), '#home-equip 열기');
    touchBtn(document.querySelector('#kit-items .bag-tiles [data-key="' + specialBelt.id + '"]'), '가방 특별 허리띠 선택');
    touchBtn(document.querySelector('#kit-items [data-kit="openForge"]'), '[⚒ 강화하러 가기 ▸]');
    check(!document.getElementById('hero-sheet').open && document.getElementById('pane-forge').classList.contains('active'), '대장간 바로 열림');
    check(document.querySelector('#pane-forge .anvil-head').textContent.includes('끓는 띠'), '특별 허리띠가 모루에 자동 선택됨');

    // 여분 창(spareSpear1, +2)을 골라 비교 판(공격 +3 ▸ +4 ▲+1, 성공 확률 48%, 실패 시 영구 파괴 · 무쇠 잿가루 +7) 확인
    touchBtn(document.querySelector('#pane-forge .forge-bag-grid [data-key="' + spareSpear1.id + '"]'), '여분 창 선택');
    const anvilText = document.querySelector('#pane-forge .forge-anvil').textContent;
    check(anvilText.includes('+3') && anvilText.includes('+4') && anvilText.includes('▲+1'), '지금→다음 수치 비교 표시: ' + anvilText);
    check(anvilText.includes('성공 확률 48%') && anvilText.includes('영구 파괴') && anvilText.includes('무쇠 잿가루 +7'), '성공률·실패 결과 미리 알림 표시');

    const m1 = inspectForgeLayout('기사_비교화면');
    return {
      moved: Number(moved.toFixed(2)),
      m1,
      spear1Id: spareSpear1.id,
      spear2Id: spareSpear2.id,
      beltId: specialBelt.id,
      lockedId: lockedSword.id,
    };
  });
  capture('1_대장간_비교화면');

  // 2. 연속 강화 → +4 발현 연출 촬영 → +7 각성 연출 촬영 → 실패 파괴 & 다음 여분 자동 선택 촬영
  const step2 = page(({ spear1Id, spear2Id, beltId, lockedId }) => {
    const w = GAME.S.world, p = w.localActor;
    const origRng = w.rng;

    // +2 → +3 일반 성공 → +3 → +4 발현! (연속 강화 2탭)
    let seq = [0.10, 0.90, 0.10, 0.90];
    w.rng = () => seq.shift() ?? 0.9;
    touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + spear1Id + '"]'), '여분 창 +2→+3 강화');
    touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + spear1Id + '"]'), '여분 창 +3→+4 발현 강화');
    w.rng = origRng;

    const sp1 = p.gearBag.find(i => i.id === spear1Id);
    check(sp1 && sp1.lv === 4, '+4 발현 도달');
    const strip = document.querySelector('#pane-forge .forge-result-strip');
    check(strip.classList.contains('fx-manifest') && strip.textContent.includes('발현'), '+4 발현 연출 표시');
    return inspectForgeLayout('기사_발현연출');
  }, step1);
  capture('2_발현_연출');

  const step3 = page(({ spear1Id, spear2Id }) => {
    const w = GAME.S.world, p = w.localActor;
    const origRng = w.rng;
    // +4 → +6(두 계단 도약!) → +6 → +7 각성!
    let seq = [0.05, 0.05, 0.05];
    w.rng = () => seq.shift() ?? 0.5;
    touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + spear1Id + '"]'), '여분 창 +4→+6 두계단 도약');
    touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + spear1Id + '"]'), '여분 창 +6→+7 각성');
    w.rng = origRng;

    const sp1 = p.gearBag.find(i => i.id === spear1Id);
    check(sp1 && sp1.lv === 7, '+7 각성 도달');
    const strip = document.querySelector('#pane-forge .forge-result-strip');
    check(strip.classList.contains('fx-awaken') && strip.textContent.includes('각성'), '+7 각성 연출 표시');
    return inspectForgeLayout('기사_각성연출');
  }, step1);
  capture('3_각성_연출');

  const step4 = page(({ spear1Id, spear2Id, beltId, lockedId }) => {
    const w = GAME.S.world, p = w.localActor;
    const origRng = w.rng;

    // 두 번째 여분 창(spear2Id)을 골라 실패 파괴 → 첫 번째 여분 창이나 다음 여분으로 자동 포커스 이동 + 빨강 없는 호박색 파괴 연출 확인
    touchBtn(document.querySelector('#pane-forge .forge-bag-grid [data-key="' + spear2Id + '"]'), '두 번째 여분 창 선택');
    w.rng = () => 0.999;
    touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + spear2Id + '"]'), '여분 창 실패 파괴 실행');
    w.rng = origRng;

    check(!p.gearBag.some(i => i.id === spear2Id), '실패 여분 창 영구 파괴');
    const strip = document.querySelector('#pane-forge .forge-result-strip');
    check(strip.classList.contains('fx-boom') && strip.textContent.includes('파괴') && strip.textContent.includes('잿가루'), '파괴 결과 연출 및 잿가루 안내');
    // 다음 미잠금 여분(spear1Id)이 자동으로 선택되어 착용 무기를 실수로 건드리지 않는지 확인
    // (Claude 2026-12-10) +4 이상으로 키운 여분은 연타로 깨지지 않게 자동 선택하지 않는다.
    const kept = p.gearBag.find(i => i.id === spear1Id);
    check(kept && kept.lv >= 4 && !document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + spear1Id + '"]'), '여분 파괴 후 +4 이상 여분은 자동 선택하지 않음');

    // 양손검 착용 중 '등에 멘 방패' 타일을 눌러 강화 가능한지 확인
    const shieldId = p.gear.shield.id;
    touchBtn(document.querySelector('#pane-forge .forge-worn-grid [data-key="' + shieldId + '"]'), '등에 멘 방패 선택');
    const wornBtn1 = document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + shieldId + '"]');
    check(wornBtn1.classList.contains('is-warn'), '착용 방패 1차 경고 상태');
    touchBtn(wornBtn1, '착용 방패 1탭 무장');
    check(p.gear.shield.lv === 1, '1탭에서는 무장만 됨');
    const wornBtn2 = document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + shieldId + '"]');
    check(wornBtn2.classList.contains('is-armed'), '착용 방패 2차 실행 대기 상태');
    let seq = [0.10, 0.90];
    w.rng = () => seq.shift() ?? 0.9;
    touchBtn(wornBtn2, '착용 방패 2탭 강화 실행');
    w.rng = origRng;
    check(p.gear.shield.lv === 2, '등에 멘 방패 +1→+2 강화 성공');

    // 잠긴 장비(lockedId) 선택 시 잠금 보호 및 [🔓 잠금 해제] 동작 확인
    touchBtn(document.querySelector('#pane-forge .forge-bag-grid [data-key="' + lockedId + '"]'), '잠긴 한손검 선택');
    check(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + lockedId + '"]').disabled, '잠긴 장비 강화 단추 비활성');
    const unlockLayout = inspectForgeLayout('잠금보호_분할단추');
    touchBtn(document.querySelector('#pane-forge [data-kit="lock"][data-key="' + lockedId + '"]'), '모루에서 잠금 해제');
    check(!document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + lockedId + '"]').disabled, '잠금 해제 즉시 강화 단추 활성');

    // 전리품 주문서 연성 단추 먼저 확인한 뒤, 여분 창 파괴 연출 상태로 마무리해 촬영!
    const armMat0 = p.mats.armor;
    touchBtn(document.querySelector('#pane-forge .forge-bag-grid [data-key="' + beltId + '"]'), '특별 허리띠 선택');
    touchBtn(document.querySelector('#pane-forge .anvil-supply [data-kit="scrollCraft"][data-key="armor"]'), '전리품 연성 터치');
    check(p.mats.armor === armMat0 + 1, '모루 화면에서 전리품 주문서 연성 성공');

    // 여분 기본 양손검 하나를 추가해 실패 파괴 연출을 화면에 남긴 상태로 촬영
    const doomSpare = KnightGear.item(p, 'greatsword', 2);
    p.gearBag.push(doomSpare);
    UI.dirty = true;
    UI.update();
    touchBtn(document.querySelector('#pane-forge .forge-bag-grid [data-key="' + doomSpare.id + '"]'), '파괴 시험용 양손검 선택');
    w.rng = () => 0.999;
    touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + doomSpare.id + '"]'), '양손검 파괴 연출 실행');
    w.rng = origRng;
    check(document.querySelector('#pane-forge .forge-result-strip').classList.contains('fx-boom'), '파괴 결과 배너 유지');

    return { boomLayout: inspectForgeLayout('기사_파괴및보충'), unlockLayout };
  }, step1);
  capture('4_파괴연출_및_보충');

  // 3. [⚔ 장비창으로 돌아오기] 왕복 확인 + 석궁수·법사 전환 후 동일 화면 전 부위 강화 검증
  const step5 = page(({ spear1Id }) => {
    // 장비창 왕복
    touchBtn(document.querySelector('#pane-forge .forge-bag-grid [data-key="' + spear1Id + '"]'), '+7 창 다시 선택');
    touchBtn(document.getElementById('forge-back-equip'), '[⚔ 장비창으로 돌아오기]');
    check(document.getElementById('shop').classList.contains('hidden') && document.getElementById('hero-sheet').open, '장비창 복귀 완료');
    const pressed = document.querySelector('#kit-items .bag-tiles [aria-pressed="true"]');
    check(pressed && pressed.dataset.key === spear1Id, '장비창 복귀 후 방금 강화한 +7 창 선택 유지');
    UI.closeHeroSheet(true);

    // 석궁수(crossbow) & 법사(wizard) 대장간 화면 및 전 부위 강화 확인
    const classMetrics = {};
    for (const cls of ['crossbow', 'wizard']) {
      GAME.newGame(cls, 'female', { seed: 206, defaultField: true, modernBow: cls === 'crossbow', modernWizard: cls === 'wizard' });
      const w = GAME.S.world, p = w.localActor;
      [p.x, p.y] = DATA.FIELD1.spawn;
      p.gold = 2000;
      p.mats.weapon = 5;
      p.mats.armor = 5;
      for (const kind of ['armor', 'belt']) p.gear[kind] ??= KnightGear.item(p, kind);
      frameNow();
      UI.openShop('forge', 'smithy');
      frameNow();

      // 가방 보조 무기 강화
      const bagWep = p.gearBag.find(i => KnightGear.slotOf(i.kind) === 'weapon');
      touchBtn(document.querySelector('#pane-forge .forge-bag-grid [data-key="' + bagWep.id + '"]'), cls + ' 가방 무기 선택');
      let seq = [0.10, 0.90];
      const origRng = w.rng;
      w.rng = () => seq.shift() ?? 0.9;
      touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + bagWep.id + '"]'), cls + ' 가방 무기 강화');
      check(bagWep.lv === 1, cls + ' 가방 무기 +1 성공');

      // 착용 허리띠 2탭 강화
      const beltId = p.gear.belt.id;
      touchBtn(document.querySelector('#pane-forge .forge-worn-grid [data-key="' + beltId + '"]'), cls + ' 착용 허리띠 선택');
      touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + beltId + '"]'), cls + ' 착용 허리띠 1탭 무장');
      seq = [0.10, 0.90];
      touchBtn(document.querySelector('#pane-forge [data-kit="enhance"][data-key="' + beltId + '"]'), cls + ' 착용 허리띠 2탭 강화');
      w.rng = origRng;
      check(p.gear.belt.lv === 1, cls + ' 착용 허리띠 +1 성공');

      classMetrics[cls] = inspectForgeLayout(cls + '_대장간');
    }
    check(window.qaErrors.length === 0, '콘솔 오류 발생: ' + window.qaErrors.join(' | '));
    return classMetrics;
  }, step1);
  capture('5_법사_대장간강화');

  return {
    viewport: tagRes,
    moved: step1.moved,
    knight: step1.m1,
    manifest: step2,
    awaken: step3,
    crossbow: step5.crossbow,
    wizard: step5.wizard,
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
  // 본부를 거치지 않고 캐릭터를 직접 시작하므로 본부 자동 실행만 제외한다.
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js
    .replace('<script src="js/guild_hq.js"></script>', '');
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'v206aPhone');
  view.preferences.privateBrowsingEnabled = true;

  const viewports = [
    [390, 844],
    [844, 390],
    [360, 640],
  ];
  const results = [];
  for (const [w, h] of viewports) {
    const r = testViewport(view, root, source, url, w, h);
    console.log('PASS ' + r.viewport + ' · 끌기 ' + r.moved + '칸 · 단추 ' + r.knight.btnCount + '개(최소 ' + r.knight.minW + '×' + r.knight.minH + 'px) · 화면 ' + r.screenshots + '장');
    results.push(r);
  }
  console.log('v2.06a 대장간 폰 검사 전원 통과: ' + JSON.stringify(results));
}
