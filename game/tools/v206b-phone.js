// game/에서 osascript -l JavaScript tools/v206b-phone.js
// v2.06b 석궁수·법사 특별 무기 6종 제작 & 무쇠 잿가루 옵션 담금질 WebKit 폰 검사 (390×844 · 844×390 · 360×640)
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
    const file = root + '/검사화면/v206b_' + tagRes + '_' + stepName + '.png';
    const ok = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(file, true);
    assert(ok, '화면 저장 실패 ' + file);
    savedFiles.push(file);
  }

  // 1. 석궁수 진입 · 성안 끌기 이동 · #home-bar · 대장간 [🔨 제작] 탭 3종 특별 무기 확인 및 제작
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
        ...pane.querySelectorAll('#forge, .craft-mode-nav, .forge-enh-layout, .forge-pick-col, .forge-anvil-col, .forge-worn-grid, .forge-bag-grid, .forge-anvil, .temper-opt-list, .temper-pool-box, .temper-choice-box, .anvil-actions, .anvil-supply, .kit-nav, .kit-list, .cast-parts, .forge-card')]) {
        if (!el || el.hidden || el.closest('[hidden]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 가로 경계 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [r.left, r.right, innerWidth]);
      }

      // 가로 화면(844×390)에서 강화/담금질 레이아웃 좌우 2단 분할 검증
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
      check(btns.length >= 8, '대장간 단추 부족 ' + tag + ' count=' + btns.length);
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
        const st = getComputedStyle(b);
        assertNotRedColor(st.color, tag + ':btn-color:' + b.textContent.trim());
        assertNotRedColor(st.borderTopColor, tag + ':btn-border:' + b.textContent.trim());
        assertNotRedColor(st.backgroundColor, tag + ':btn-bg:' + b.textContent.trim());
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
      for (const el of pane.querySelectorAll('.recipe-nameplate, .forge-card.is-recipe, .temper-cand-chip, .temper-choice-box, .cmp-down, .no-mat, .forge-result-strip, .forge-msg')) {
        const st = getComputedStyle(el);
        assertNotRedColor(st.color, tag + ':el-color');
        assertNotRedColor(st.borderTopColor, tag + ':el-border');
        assertNotRedColor(st.borderLeftColor, tag + ':el-borderL');
      }
      return { btnCount: btns.length, minW: Math.round(minW * 10) / 10, minH: Math.round(minH * 10) / 10 };
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '버전 제목 v2.07a');

    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('crossbow', false, 'female', 'human');
    skip.click();
    const w = GAME.S.world, p = w.localActor;
    [p.x, p.y] = DATA.FIELD1.spawn;
    w.bld.smithy = 1;
    p.gold = 2500;
    p.inv.north = 16; // 서리뼈 손석궁 재료 충분
    p.inv.east = 16;  // 바람깃 산탄궁 재료 충분
    p.inv.west = 6;   // 무쇠심 중석궁 재료 부족(10개 부족 확인용)
    frameNow();

    // 성안 끌기 이동 + #home-bar 확인
    const bar = document.getElementById('home-bar'), barRect = bar.getBoundingClientRect();
    check(document.body.classList.contains('two-home') && barRect.width > 0 && barRect.height >= 44, '성안 #home-bar 노출');
    const cvs = document.getElementById('view'), cr = cvs.getBoundingClientRect();
    const sx = Math.round(cr.left + cr.width * 0.50), sy = Math.round(cr.top + cr.height * 0.45);
    const tx = Math.min(Math.round(cr.right - 20), sx + 86);
    const x0 = p.x, y0 = p.y;
    cvs.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 41, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: sx, clientY: sy }));
    cvs.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 41, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: tx, clientY: sy }));
    for (let i = 0; i < 12; i++) frameNow();
    cvs.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 41, pointerType: 'touch', isPrimary: true, button: 0, buttons: 0, clientX: tx, clientY: sy }));
    const moved = Math.hypot(p.x - x0, p.y - y0);
    check(moved > 0.35, '성안 끌기 이동 유지 dist=' + moved);
    if (GAME.S.interior) GAME.dispatch({ type: 'exitInterior', actorId: GAME.S.localId });
    if (!document.getElementById('shop').classList.contains('hidden')) document.getElementById('shop-close').click();
    [p.x, p.y] = DATA.FIELD1.spawn;
    frameNow();

    // #home-bar [⚔ 장비] → [⚒ 강화하러 가기 ▸] → 대장간 [🔨 제작] 탭 전환
    touchBtn(document.getElementById('home-equip'), '#home-equip 열기');
    touchBtn(document.querySelector('#kit-items [data-kit="openForge"]'), '[⚒ 강화하러 가기 ▸]');
    touchBtn(document.querySelector('#pane-forge [data-kit="tab"][data-key="craft"]'), '[🔨 제작] 탭');

    const forgeText = document.getElementById('pane-forge').textContent;
    for (const title of ['바람깃 산탄궁', '무쇠심 중석궁', '서리뼈 손석궁']) {
      check(forgeText.includes(title), '석궁수 제작 탭 무기 노출: ' + title);
    }
    for (const plate of ['산탄 석궁', '중석궁', '손석궁·방패']) {
      check(forgeText.includes(plate), '석궁수 무기 이름표 노출: ' + plate);
    }
    check(document.querySelector('#pane-forge [data-kit="craft"][data-key="stakeBow"]').disabled, '재료 부족(무쇠심 중석궁) 제작 단추 비활성');
    check(!document.querySelector('#pane-forge [data-kit="craft"][data-key="frostBow"]').disabled, '재료 충분(서리뼈 손석궁) 제작 단추 활성');

    // 서리뼈 손석궁 실제 터치 제작 후 특별 무기 3종 카드가 한눈에 보이게 정렬
    touchBtn(document.querySelector('#pane-forge [data-kit="craft"][data-key="frostBow"]'), '서리뼈 손석궁 제작');
    const frostItem = p.gearBag.find(i => i.special === 'frostBow');
    check(!!frostItem && p.inv.north === 0, '서리뼈 손석궁 제작 성공');
    const firstRecipeCard = document.querySelector('#pane-forge .forge-card.is-recipe');
    if (firstRecipeCard) firstRecipeCard.scrollIntoView({ block: 'center' });

    return {
      moved: Number(moved.toFixed(2)),
      craftMetrics: inspectForgeLayout('석궁수_제작탭'),
      frostId: frostItem.id,
    };
  });
  capture('1_석궁수_특별무기_제작');

  // 2. 장비창 왕복 → +7 서리뼈 손석궁 장착(색·테두리·이름표 확인) → 두 단추 전투 실제 사격 화면 촬영
  const step2 = page(({ frostId }) => {
    const w = GAME.S.world, p = w.localActor;
    const frostItem = p.gearBag.find(i => i.id === frostId);
    frostItem.lv = 7; // +7 각성 상태
    UI.dirty = true; UI.update();

    // [⚔ 장비창으로 돌아오기] 왕복 후 장착
    touchBtn(document.getElementById('forge-back-equip'), '[⚔ 장비창으로 돌아오기]');
    check(document.getElementById('hero-sheet').open, '장비창 복귀');
    touchBtn(document.querySelector('#kit-items .bag-tiles [data-key="' + frostId + '"]'), '가방 +7 서리뼈 손석궁 선택');
    touchBtn(document.querySelector('#kit-items [data-kit="equip"]'), '+7 서리뼈 손석궁 장착');
    check(p.gear.weapon?.id === frostId, '서리뼈 손석궁 장착 완료');

    const stage = document.querySelector('#kit-items .doll-stage');
    const plate = document.querySelector('#kit-items .doll-stance');
    check(stage.classList.contains('has-special') && stage.classList.contains('sp-awaken'), '인형 무대 각성 테두리 클래스');
    check(plate.textContent.includes('⚡각성') && plate.textContent.includes('서리뼈 손석궁') && plate.textContent.includes('손석궁'),
      '인형 무대 이름표 표시: ' + plate.textContent);
    assertNotRedColor(getComputedStyle(stage).borderTopColor, '인형무대 테두리');
    assertNotRedColor(getComputedStyle(plate).color, '이름표 글자색');
    UI.closeHeroSheet(true);

    // 두 단추 전투(물량 굴) 진입 후 실제 빨강 사격 발사 → 서리 고리 + frost_nova + 발밑 각성 고리 확인
    GAME.dispatch({ type: 'fieldStageNext' });
    GAME.dispatch({ type: 'fieldCamp' });
    if (!p.twoOptions?.enabled) GAME.dispatch({ type: 'twoOption', key: 'enabled' });
    GAME.dispatch({ type: 'caveEnter', dungeon: 'cave', shuffle: true, seed: 206 });
    const h = w.horde, c = h.cave;
    c.phase = 'fight';
    p.x = 16.5; p.y = 16.5;
    h.open = h.shotTile = () => true;
    HordeTrial.spawn(p, w, 4);
    w.monsters.forEach((m, idx) => {
      Object.assign(m, { hp: 2000, max: 2000, x: p.x + 2.0 + idx * 0.4, y: p.y + (idx - 1.5) * 0.3, hordeOpen: h.open });
      HordeTrial.index(h, m);
    });
    frameNow();
    GAME.dispatch({ type: 'twoPress', color: 'red', phase: 'tap' });
    GAME.draw(); UI.update();
    check(w.monsters[0].slowUntil > w.t && h.twoEffects.some(e => e.name === 'frost_nova'), '두 단추 전투 서리뼈 손석궁 실제 발동');
    return true;
  }, step1);
  capture('2_석궁수_특별무기_전투');

  // 3. 법사 특별 무기 3종 제작 확인 및 +7 질긴가죽 마법서 장착
  const step3 = page(() => {
    GAME.newGame('wizard', 'female', { seed: 206, defaultField: true, modernWizard: true });
    const w = GAME.S.world, p = w.localActor;
    [p.x, p.y] = DATA.FIELD1.spawn;
    w.bld.smithy = 1;
    p.gold = 3000;
    p.inv.north = 16;
    p.inv.east = 16;
    p.inv.south = 16;
    frameNow();

    UI.openShop('forge', 'smithy');
    frameNow();
    touchBtn(document.querySelector('#pane-forge [data-kit="tab"][data-key="craft"]'), '법사 [🔨 제작] 탭');
    const forgeText = document.getElementById('pane-forge').textContent;
    for (const title of ['묵은뼈 파동장', '깃털 벼락봉', '질긴가죽 마법서']) {
      check(forgeText.includes(title), '법사 제작 탭 특별 무기 노출: ' + title);
    }
    for (const plate of ['파동 지팡이', '벼락봉·방패', '소용돌이 서']) {
      check(forgeText.includes(plate), '법사 무기 이름표 노출: ' + plate);
    }

    touchBtn(document.querySelector('#pane-forge [data-kit="craft"][data-key="sinewBook"]'), '질긴가죽 마법서 제작');
    check(p.gearBag.some(i => i.special === 'sinewBook') && p.inv.south === 0, '질긴가죽 마법서 제작 성공');
    const firstWizardCard = document.querySelector('#pane-forge .forge-card.is-recipe');
    if (firstWizardCard) firstWizardCard.scrollIntoView({ block: 'center' });
    return inspectForgeLayout('법사_제작탭');
  });
  capture('3_법사_특별무기_제작');

  // 4. 옵션 담금질 미리보기 (잠긴 장비 선택 → 지금 옵션 & 뽑힐 수 있는 옵션 목록·범위·비용 표시) 촬영
  const step4 = page(() => {
    const w = GAME.S.world, p = w.localActor;
    p.gearAsh = 12; // 벼린(5개) 2회 뽑기 가능한 양 (2회 후 잔여 2개 -> 3회째는 잿가루 부족!)
    const lockedStaff = Object.assign(KnightGear.item(p, 'waveStaff', 5), {
      grade: 'forged',
      locked: true,
      options: [{ key: 'atk', value: 2 }, { key: 'range', value: 9 }],
    });
    p.gear.weapon = lockedStaff;
    KnightGear.sync(p);
    UI.dirty = true; UI.update();

    touchBtn(document.querySelector('#pane-forge [data-kit="craftMode"][data-key="temper"]'), '[🔥 옵션 담금질] 전환');
    touchBtn(document.querySelector('#pane-forge .forge-worn-grid [data-key="' + lockedStaff.id + '"]'), '잠긴 착용 파동 지팡이 선택');
    touchBtn(document.querySelector('#pane-forge [data-kit="temperSlot"][data-key="1"]'), '2번 옵션 칸 선택');

    const anvilText = document.querySelector('#pane-forge .forge-anvil').textContent;
    check(anvilText.includes('뽑힐 수 있는 옵션 목록과 범위') && anvilText.includes('잠금 유지') && anvilText.includes('무쇠 잿가루 5개'),
      '담금질 미리보기 정보 표시: ' + anvilText);
    const rollBtn = document.querySelector('#pane-forge [data-kit="temperRoll"]');
    check(rollBtn && !rollBtn.disabled, '잠긴 장비도 담금질 뽑기 단추 활성');
    rollBtn.scrollIntoView({ block: 'center' });

    return {
      temperPreviewMetrics: inspectForgeLayout('법사_담금질_미리보기'),
      staffId: lockedStaff.id,
    };
  });
  capture('4_옵션담금질_미리보기');

  // 5. 옵션 뽑기 → [새 옵션 쓰기 / 옛 옵션 유지] 선택 화면 촬영 → 유지·재추첨·새 옵션 쓰기·잿가루 부족 확인
  const step5 = page(({ staffId }) => {
    const w = GAME.S.world, p = w.localActor;

    // v2.31d 연출을 한 번 눌러 결과를 보고, 다시 눌러 선택 화면으로 돌아온다.
    window.revealTemper = () => {
      const fx = document.querySelector('.tfx');
      const tap = () => {
        const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        check(fx && fx.contains(hit), '담금질 연출 터치 가능');
        hit.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
      };
      tap();
      check(fx.querySelector('.tfx-tag.on')?.textContent, '담금질 결과 등급 표시');
      tap();
      check(!document.querySelector('.tfx'), '담금질 연출 닫힘');
    };
    // 1차 뽑기 (잿가루 12 -> 7)
    touchBtn(document.querySelector('#pane-forge [data-kit="temperRoll"]'), '2번 옵션 뽑기 실행');
    revealTemper();
    check(p.gearAsh === 7 && !!p.pendingTemper, '뽑기 즉시 잿가루 5개 차감(12→7) 및 선택 대기');
    const applyBtn1 = document.querySelector('#pane-forge [data-kit="temperApply"]');
    const keepBtn1 = document.querySelector('#pane-forge [data-kit="temperKeep"]');
    check(!!applyBtn1 && !!keepBtn1, '새 옵션 쓰기 / 옛 옵션 유지 두 단추 노출');

    const choiceMetrics = inspectForgeLayout('법사_담금질_선택');
    return { choiceMetrics, staffId };
  }, step4);
  capture('5_옵션담금질_선택화면');

  // 촬영 직후: 옛 옵션 유지 → 2차 뽑기(7→2) → 새 옵션 쓰기 → 잔여 2개(<5) 잿가루 부족 비활성 확인!
  page(({ staffId }) => {
    const w = GAME.S.world, p = w.localActor;
    const staff = p.gear.weapon;
    check(staff.id === staffId, '착용 무기 유지');

    // (a) [↩ 옛 옵션 유지] 터치 -> 원래 range +9 유지!
    touchBtn(document.querySelector('#pane-forge [data-kit="temperKeep"]'), '[↩ 옛 옵션 유지]');
    check(!p.pendingTemper && p.gearAsh === 7 && staff.options[1].key === 'range' && staff.options[1].value === 9,
      '옛 옵션 유지 완료');

    // (b) 2차 뽑기 (잿가루 7 -> 2) 후 [✨ 새 옵션 쓰기] 터치 -> 새 옵션 반영 + 장비 무파괴/잠금/+5 유지!
    touchBtn(document.querySelector('#pane-forge [data-kit="temperRoll"]'), '2차 옵션 뽑기 실행');
    revealTemper();
    check(p.gearAsh === 2 && !!p.pendingTemper, '2차 뽑기 잿가루 차감(7→2)');
    const rolled = { ...p.pendingTemper.newOpt };
    touchBtn(document.querySelector('#pane-forge [data-kit="temperApply"]'), '[✨ 새 옵션 쓰기]');
    check(!p.pendingTemper && staff.options[1].key === rolled.key && staff.options[1].value === rolled.value && staff.lv === 5 && staff.locked,
      '새 옵션 교체 완료 및 +5·잠금 보존');

    // (c) 잔여 잿가루 2개(< 5개) 상태에서 뽑기 단추 비활성(잿가루 부족) 및 빨간색 없음 확인
    const emptyRollBtn = document.querySelector('#pane-forge [data-kit="temperRoll"]');
    check(emptyRollBtn && emptyRollBtn.disabled && emptyRollBtn.textContent.includes('잿가루 부족'), '잿가루 부족 단추 비활성 안내');
    inspectForgeLayout('법사_담금질_잿가루부족');
    check(window.qaErrors.length === 0, '콘솔 오류 0건: ' + window.qaErrors.join(' | '));
    return true;
  }, step5);

  return {
    viewport: tagRes,
    moved: step1.moved,
    crossbowCraft: step1.craftMetrics,
    wizardCraft: step3,
    temperPreview: step4.temperPreviewMetrics,
    temperChoice: step5.choiceMetrics,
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
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'v206bPhone');
  view.preferences.privateBrowsingEnabled = true;

  const viewports = [
    [390, 844],
    [844, 390],
    [360, 640],
  ];
  const results = [];
  for (const [w, h] of viewports) {
    const r = testViewport(view, root, source, url, w, h);
    console.log('PASS ' + r.viewport + ' · 끌기 ' + r.moved + '칸 · 제작단추 ' + r.crossbowCraft.btnCount + '개(최소 ' + r.crossbowCraft.minW + '×' + r.crossbowCraft.minH + 'px) · 담금질단추 ' + r.temperChoice.btnCount + '개(최소 ' + r.temperChoice.minW + '×' + r.temperChoice.minH + 'px) · 화면 ' + r.screenshots + '장');
    results.push(r);
  }
  console.log('v2.06b 제작·담금질 폰 검사 전원 통과: ' + JSON.stringify(results));
}
