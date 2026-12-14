// game/에서 osascript -l JavaScript tools/v205b-phone.js
ObjC.import('Cocoa');
ObjC.import('WebKit');

function spin(seconds) {
  $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(seconds));
}

const sharedView = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'sheet205b');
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
    const outPath = root + '/검사화면/v205b_' + width + 'x' + height + '_' + tag + '.png';
    if (!rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(outPath, true)) {
      throw Error('촬영 실패 ' + outPath);
    }
  }

  // 1. 시작 및 성안 이동 + 성안 끌기 이동과 #home-bar 보존 확인
  const dragDist = page(() => {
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
      for (const el of [document.documentElement, document.body, ...document.querySelectorAll('#hero-sheet, #hero-sheet .hero-pane-sheet, #kit-items, #kit-items .paper-doll, #kit-items .gear-compare, #kit-items .gear-actions, #kit-items .bag-subtabs, #kit-items .bag-tiles, #kit-items .bag-items-pane, #home-bar')]) {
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
    window.inspectEquipSheet = tag => {
      assertNoOverflow(tag);
      const sheet = document.getElementById('hero-sheet');
      check(sheet.open && !document.getElementById('kit-panel').hidden, '장비 탭 닫혀 있음 ' + tag);
      check(!sheet.textContent.includes('수리') && !sheet.textContent.includes('내구'), '수리·내구 금지 위반 ' + tag);

      const scroller = sheet.querySelector('#kit-panel .hero-pane-sheet');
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
      // 내림·불가·잠금 예약 칸 빨간색 금지 확인
      for (const el of sheet.querySelectorAll('.cmp-down, .cmp-blocked, .doll-reserved, .doll-reserved span, .doll-reserved small, .bag-tiles strong')) {
        const txt = el.textContent.trim();
        if (el.matches('.bag-tiles strong') && !['▼', '×'].includes(txt)) continue;
        const st = getComputedStyle(el);
        assertNotRedColor(st.color, tag + ':indicator:' + txt);
        assertNotRedColor(st.borderTopColor, tag + ':indicator-border:' + txt);
      }

      // 하단 탭끼리 비겹침 확인
      const tabBtns = [...sheet.querySelectorAll('#hero-sheet-tabs button')].map(b => [b.id || b.textContent.trim(), b.getBoundingClientRect()]);
      for (let i = 0; i < tabBtns.length; i++) {
        const [idA, a] = tabBtns[i];
        check(a.top >= clip.bottom - 1 || innerWidth > innerHeight, '세로 하단 탭 본문 침범 ' + tag);
        for (let j = i + 1; j < tabBtns.length; j++) {
          const [idB, b] = tabBtns[j];
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, '하단 탭 겹침 ' + idA + '/' + idB);
        }
      }
      // 본문 안의 모든 단추 + 예약 칸 비겹침 확인
      const paneNodes = [...scroller.querySelectorAll('button, .doll-stage, .doll-reserved')].filter(el => el.getBoundingClientRect().width > 0);
      const offset = scroller.scrollTop;
      const boxes = paneNodes.map(el => {
        const r = el.getBoundingClientRect();
        return [el.className || el.textContent.trim(), { left: r.left, right: r.right, top: r.top + offset, bottom: r.bottom + offset }, el];
      });
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [n1, a, e1] = boxes[i], [n2, b, e2] = boxes[j];
          if (e1.contains(e2) || e2.contains(e1)) continue;
          check(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5,
            '본문 요소 겹침 ' + tag + ' ' + n1 + ' / ' + n2);
        }
      }
      return { btnCount: visBtns.length, minBtn: Math.floor(minW) + '×' + Math.floor(minH) + 'px' };
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '제목 붉은 물약 v2.16');
    localStorage.setItem('redpotion.fieldHorde', '1');
    localStorage.setItem('rp_guide_skip', '1');
    const skip = document.getElementById('skip-prologue');
    skip.click();
    UI.start('crossbow', false, 'male', 'human');
    skip.click();
    const w = GAME.S.world, p = w.localActor;
    for (const k in DATA.NESTS) GAME.nestSt(k).peace = 3600;
    [p.x, p.y] = DATA.FIELD1.spawn;
    p.lv = 12;
    p.gold = 1480;
    p.gearAsh = 36;
    p.inv.east = 5; p.inv.west = 8; p.inv.north = 4; p.inv.south = 7;
    p.mats.weapon = 3; p.mats.armor = 2;

    // 착용 장비 + 다양한 비교 가방 장비 구성 (석궁수 range 오표기 검증 포함)
    const curWep = KnightGear.item(p, 'scatter', 3);
    curWep.grade = 'forged';
    curWep.origin = 'west';
    curWep.options = [{ key: 'atk', value: 2 }, { key: 'speed', value: 6 }];
    p.gear.weapon = curWep;

    const curArmor = KnightGear.item(p, 'armor', 3);
    curArmor.grade = 'forged';
    curArmor.options = [{ key: 'def', value: 2 }, { key: 'hp', value: 14 }];
    p.gear.armor = curArmor;
    p.gear.belt = KnightGear.item(p, 'belt', 0, 'boil');

    const bagHeavy = KnightGear.item(p, 'heavybow', 4);
    bagHeavy.grade = 'radiant';
    bagHeavy.origin = 'west';
    bagHeavy.options = [{ key: 'atk', value: 4 }, { key: 'speed', value: 11 }, { key: 'range', value: 13 }];

    const bagHand = KnightGear.item(p, 'handbow', 2);
    bagHand.grade = 'forged';
    bagHand.star = true;
    bagHand.options = [{ key: 'multi', value: 1 }, { key: 'siphon', value: 1 }];

    const bagShield = KnightGear.item(p, 'shield', 2);
    bagShield.grade = 'rough';
    bagShield.options = [{ key: 'block', value: 7 }];

    const bagWeakArmor = KnightGear.item(p, 'armor', 0);
    bagWeakArmor.grade = 'rough';
    bagWeakArmor.options = [{ key: 'def', value: 1 }];

    const offClassWep = { id: 'off-wand', kind: 'stormWand', lv: 1, grade: 'rough', options: [{ key: 'atk', value: 1 }], locked: false, star: false, origin: 'east' };

    p.gearBag = [bagHeavy, bagHand, bagShield, bagWeakArmor, offClassWep];
    GAME.dispatch({ type: 'knightGear', actorId: p.id, op: 'autoAsh' });
    GAME.update(.05);
    frameNow();

    // 성안 #home-bar 4단추 및 끌기 이동 확인
    check(document.body.classList.contains('two-home'), '성안 two-home');
    const homeBtns = [...document.querySelectorAll('#home-bar button')];
    check(homeBtns.length === 6 && homeBtns.every(b => b.getBoundingClientRect().width >= 44 && b.getBoundingClientRect().height >= 44), '#home-bar 44px');
    const canvas = document.getElementById('view'), sx = innerWidth * 0.5, sy = innerHeight * 0.44;
    let moved = 0;
    for (const [dx, dy] of [[46, 0], [-46, 0], [0, 46], [0, -46]]) {
      const x0 = p.x, y0 = p.y;
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 51, pointerType: 'touch', clientX: sx, clientY: sy }));
      canvas.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 51, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      for (let i = 0; i < 14; i++) GAME.update(.05);
      canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 51, pointerType: 'touch', clientX: sx + dx, clientY: sy + dy }));
      GAME.update(.05);
      moved = Math.max(moved, Math.hypot(p.x - x0, p.y - y0));
      if (moved > 0.5) break;
    }
    check(moved > 0.5, '성안 끌기 이동 실패');
    if (GAME.S.interior) GAME.dispatch({ type: 'exitInterior', actorId: GAME.S.localId });
    if (!document.getElementById('shop').classList.contains('hidden')) UI.toggleShop();
    [p.x, p.y] = DATA.FIELD1.spawn;
    GAME.update(.05);
    frameNow();
    return Number(moved.toFixed(2));
  });

  // 캐릭터 스프라이트 이미지 로딩 대기
  spin(.2);

  // 2. 장비 탭 열기 → 종이인형 좌/중/우 배치 + range 실제 값 + 비교 띠 확인
  const compareInfo = page(() => {
    touchBtn(document.getElementById('home-equip'), '#home-equip');
    const stage = document.querySelector('#kit-items .doll-stage');
    const portrait = stage.querySelector('hero-portrait.doll-hero');
    const cv = portrait?.querySelector('canvas');
    check(!!portrait && !!cv && cv.width > 0 && cv.height > 0, '가운데 캐릭터 그림 캔버스 렌더링');
    const stRect = stage.getBoundingClientRect();
    const wRect = document.querySelector('#kit-items .doll-weapon').getBoundingClientRect();
    const aRect = document.querySelector('#kit-items .doll-armor').getBoundingClientRect();
    const sRect = document.querySelector('#kit-items .doll-shield').getBoundingClientRect();
    const bRect = document.querySelector('#kit-items .doll-belt').getBoundingClientRect();
    check(wRect.right <= stRect.left + 1 && stRect.right <= aRect.left + 1, '무기-캐릭터-갑옷 좌·중·우 배치');
    check(sRect.right <= stRect.left + 1 && stRect.right <= bRect.left + 1, '방패-캐릭터-허리띠 좌·중·우 배치');

    // 가로(844×390) 2단 배치 확인
    if (innerWidth > innerHeight) {
      const dollRect = document.querySelector('#kit-items > .paper-doll').getBoundingClientRect();
      const cmpRect = document.querySelector('#kit-items > .gear-compare').getBoundingClientRect();
      const bagRect = document.querySelector('#kit-items > .bag-tiles').getBoundingClientRect();
      check(dollRect.right <= cmpRect.left + 1 && dollRect.right <= bagRect.left + 1, '가로 종이인형(좌)·비교/가방(우) 2단');
    }

    // 가방 첫 장비(+4 [빛] 중석궁, range 13%) 1탭 선택 → 비교 띠 표시 확인
    const bagBtns = [...document.querySelectorAll('#kit-items .bag-tiles button:not(:disabled)')];
    check(bagBtns.length === 5, '가방 장비 5칸 표시');
    touchBtn(bagBtns[0], '가방 중석궁 1탭 비교');

    const cmpText = document.querySelector('#kit-items .gear-compare').textContent;
    check(cmpText.includes('타격·기술 범위 +13%') && !cmpText.includes('+20%'), '석궁 range +13% 실제 값 표시 (20% 오표기 없음)');
    for (const word of ['공격 ', '방어 ', '체력 ', '무게 ', '공속 ']) {
      check(cmpText.includes(word), '비교 띠 최종 수치 누락: ' + word);
    }
    return inspectEquipSheet('장비비교');
  });
  capture('장비비교');

  // 3. 0.38초 길게 눌러 잠금(실제 WebKit 타이머 대기) 및 잠금 해제 확인
  page(() => {
    const tile = document.querySelectorAll('#kit-items .bag-tiles button:not(:disabled)')[3]; // 거친 갑옷
    tile.scrollIntoView({ block: 'nearest' });
    const r = tile.getBoundingClientRect();
    tile.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 61, pointerType: 'touch', button: 0, clientX: r.left + 16, clientY: r.top + 16 }));
  });
  spin(.44);
  page(() => {
    const p = GAME.S.world.localActor;
    const weakArmor = p.gearBag[3];
    const tile = document.querySelector('#kit-items .bag-tiles [data-key="' + weakArmor.id + '"]');
    tile.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 61, pointerType: 'touch', button: 0 }));
    tile.click(); // 손 뗄 때 발생하는 클릭이 장착으로 이어지지 않아야 함
    check(weakArmor.locked === true && p.gear.armor.id !== weakArmor.id, '0.38초 길게 눌러 잠금 + 장착 미발생');
    check(document.querySelector('#kit-items [data-kit="salvage"]').disabled && document.querySelector('#kit-items [data-kit="sell"]').disabled, '잠금 시 분해·판매 비활성');
  });
  spin(.06);
  // 다시 길게 눌러 잠금 해제
  page(() => {
    const p = GAME.S.world.localActor;
    const tile = document.querySelector('#kit-items .bag-tiles [data-key="' + p.gearBag[3].id + '"]');
    const r = tile.getBoundingClientRect();
    tile.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 62, pointerType: 'touch', button: 0, clientX: r.left + 16, clientY: r.top + 16 }));
  });
  spin(.44);
  page(() => {
    const p = GAME.S.world.localActor;
    const tile = document.querySelector('#kit-items .bag-tiles [data-key="' + p.gearBag[3].id + '"]');
    tile.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 62, pointerType: 'touch', button: 0 }));
    check(p.gearBag[3].locked === false, '다시 길게 눌러 잠금 해제');
  });
  spin(.06);

  // 4. 가방 칸 톡(비교) → 다시 톡(즉시 장착) & 비교 띠 예측값 == 실제 장착 후 수치 일치 확인
  page(() => {
    const p = GAME.S.world.localActor;
    const target = p.gearBag[0]; // +4 [빛] 중석궁
    const tile1 = document.querySelector('#kit-items .bag-tiles [data-key="' + target.id + '"]');
    touchBtn(tile1, '중석궁 비교 선택');
    const predAtk = document.querySelector('#kit-items [data-stat="atk"]').dataset.after;
    const predDef = document.querySelector('#kit-items [data-stat="def"]').dataset.after;
    const predHp = document.querySelector('#kit-items [data-stat="maxhp"]').dataset.after;
    const predWeight = document.querySelector('#kit-items [data-stat="weight"]').dataset.after;
    const predAspd = document.querySelector('#kit-items [data-stat="aspd"]').dataset.after;

    // 이미 선택된 같은 가방 칸을 한 번 더 톡 → 즉시 장착
    const tile2 = document.querySelector('#kit-items .bag-tiles [data-key="' + target.id + '"]');
    touchBtn(tile2, '중석궁 둘째 톡 장착');
    check(p.gear.weapon.id === target.id, '둘째 톡으로 중석궁 장착 완료');
    const fmt = n => Math.abs(n - Math.round(n)) < 1e-6 ? String(Math.round(n)) : Number(n.toFixed(1)).toString();
    check(fmt(p.atk) === predAtk && fmt(p.def) === predDef && String(Math.ceil(p.maxhp)) === predHp, '장착 후 공·방·체 실제 수치 일치');
    check(GAME.weight(p).toFixed(1) + '/' + GAME.carryMax(p) === predWeight, '장착 후 무게 실제 수치 일치');
    check(((p.aspd || p.c.aspd || 1) * (1 + KnightGear.bonus(p, 'speed') / 100)).toFixed(2) === predAspd, '장착 후 공속 실제 수치 일치');
    check(document.querySelector('#kit-items hero-portrait.doll-hero').dataset.cls === 'crossbowH', '중석궁 착용 후 캐릭터 그림 crossbowH 전환');

    // [↻ 무기순환] 탭 → 대표(★) 손석궁+방패로 즉시 전환
    touchBtn(document.querySelector('#kit-items [data-kit="cycle"]'), '무기순환');
    check(p.gear.weapon.kind === 'handbow' && !!p.gear.shield, '무기순환으로 손석궁+방패 장착');
    check(document.querySelector('#kit-items hero-portrait.doll-hero').dataset.cls === 'crossbowS', '손석궁 착용 후 캐릭터 그림 crossbowS 전환');
  });

  // 5. 물약·재료 서브탭 전환 + 가방 무게 막대 + 단추 크기/비겹침 확인 및 촬영
  const itemsInfo = page(() => {
    touchBtn(document.querySelector('#kit-items [data-kit="bagTab"][data-key="items"]'), '물약·재료 탭');
    const p = GAME.S.world.localActor;
    const pane = document.querySelector('#kit-items .bag-items-pane');
    check(!!pane && pane.textContent.includes('가방 무게 ' + GAME.weight(p).toFixed(1) + ' / ' + GAME.carryMax(p)), '물약·재료 가방 무게 일치');
    check(!!pane.querySelector('.bag-weight-bar'), '무게 막대 표시');
    return inspectEquipSheet('물약재료');
  });
  capture('물약재료');

  page(() => {
    touchBtn(document.getElementById('kit-close'), '닫기');
    check(!document.getElementById('hero-sheet').open, '창 닫힘');
    check(!qaErrors.length, '콘솔 오류 ' + JSON.stringify(qaErrors));
  });

  return width + '×' + height + '(장비단추 ' + compareInfo.btnCount + '개 최소 ' + compareInfo.minBtn + ', 물약탭 최소 ' + itemsInfo.minBtn + ', 끌기 ' + dragDist + '칸)';
}

function run() {
  return [[390, 844], [844, 390], [360, 640]].map(([w, h]) => phone(w, h)).join(' · ');
}
