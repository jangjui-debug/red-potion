// game/에서 osascript -l JavaScript tools/v208a-phone.js
// v2.08a 성 방어 — 문지기 2명·기본 석궁/마법 타워·두 갈래 정리·보조 포대 WebKit 폰 검사 (390×844 · 844×390 · 360×640)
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
  // knightS_c 시트 이미지 로드 대기
  evaluate('DIR8.shapeUnit("knightS", 2, "idle"); DIR8.shapeUnit("knightS", 2, "atkA"); DIR8.shapeUnit("knightS", 2, "down");');
  for (let i = 0; i < 40; i++) {
    if (evaluate('return DIR8.has("knightS_c", "idle") && DIR8.has("knightS_c", "atkA") && DIR8.has("knightS_c", "down")')) break;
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
    const file = root + '/검사화면/v208a_' + tagRes + '_' + stepName + '.png';
    const ok = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(file, true);
    assert(ok, '화면 저장 실패 ' + file);
    savedFiles.push(file);
  }

  // 1. 성안 진입 · #home-bar 6칸(>=44×44, 360×640 포함 글자 넘침 0) · 세계지도/관리소/#home-bar 진입점 · 기본 타워 확인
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
      check(!(r > 180 && g < 105 && b < 100), '빨간색 금지 위반 ' + label + ' ' + str);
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
    // v2.33e 지휘소 서랍(단련·포대·정비): 세로 화면에서는 해당 서랍을 먼저 연다(가로 화면은 서랍 줄이 없고 다 보임)
    window.defRoom = k => { const b = document.querySelector('#defense-sheet [data-def-act="room"][data-room="' + k + '"]');
      if (b && getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width > 0) touchBtn(b, '서랍 ' + k); };
    window.inspectDefenseSheet = tag => {
      const dlg = document.getElementById('defense-sheet');
      check(dlg && dlg.open, '성 방어 창 닫혀 있음 ' + tag);
      for (const el of [document.documentElement, document.body, dlg,
        ...dlg.querySelectorAll('.defense-sheet-layout, .defense-sheet-head, .defense-gate-tabs, .defense-sheet-body, .defense-overview-col, .defense-towers-col, .defense-card, .defense-note-strip, .def-btn-grid-2, .def-btn-grid-3')]) {
        if (!el || el.hidden || el.closest('[hidden]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        check(el.scrollWidth <= el.clientWidth + 1, '가로 넘침 ' + tag + ' ' + (el.id || el.className) + ' ' + [el.scrollWidth, el.clientWidth]);
        check(r.left >= -0.5 && r.right <= innerWidth + 0.5, '화면 가로 경계 넘침 ' + tag + ' ' + (el.id || el.className));
      }
      const leftCol = dlg.querySelector('.defense-overview-col');
      const rightCol = dlg.querySelector('.defense-towers-col');
      if (innerWidth >= 700 && innerHeight <= 500 && leftCol && rightCol) {
        const lr = leftCol.getBoundingClientRect(), rr = rightCol.getBoundingClientRect();
        check(lr.right <= rr.left + 1.5, '가로 844×390 좌우 2단 분할 불일치 ' + [lr.right, rr.left]);
      }
      const btns = [...dlg.querySelectorAll('button')].filter(b => {
        if (b.hidden || b.closest('[hidden]')) return false;
        const st = getComputedStyle(b);
        return st.display !== 'none' && st.visibility !== 'hidden' && b.getBoundingClientRect().width > 0;
      });
      check(btns.length >= 12, '성 방어 활성 단추 부족 ' + tag + ' n=' + btns.length);
      let minW = Infinity, minH = Infinity;
      const scrollParent = el => el.closest('.defense-overview-col, .defense-towers-col, .defense-sheet-body') || dlg;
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
            '성 방어 단추 겹침 ' + tag + ' [' + n1 + '] / [' + n2 + ']');
        }
      }
      for (const el of dlg.querySelectorAll('.defense-card, .defense-note-strip, .def-slot-pill, .defense-wall-badge, .defense-gold-badge, .def-aux-locked')) {
        const st = getComputedStyle(el);
        assertNotRedColor(st.color, tag + ':el-color');
        assertNotRedColor(st.borderTopColor, tag + ':el-border');
        assertNotRedColor(st.backgroundColor, tag + ':el-bg');
      }
      // 문지기 중갑 초상화 캔버스가 비어 있지 않고 빨강 픽셀이 없는지 확인
      const gcv = dlg.querySelector('canvas.def-guard-canvas');
      check(!!gcv, '문지기 초상화 캔버스 존재');
      const gData = gcv.getContext('2d').getImageData(0, 0, gcv.width, gcv.height).data;
      let ink = 0, sumR = 0, sumG = 0, sumB = 0;
      for (let i = 0; i < gData.length; i += 4) {
        if (gData[i + 3] > 20) {
          ink++;
          sumR += gData[i]; sumG += gData[i + 1]; sumB += gData[i + 2];
          check(!(gData[i] > 190 && gData[i + 1] < 80 && gData[i + 2] < 80), '문지기 초상화 빨강 금지 위반');
        }
      }
      check(ink >= 120, '문지기 초상화 픽셀 렌더링 확인 ink=' + ink);
      return {
        btnCount: btns.length,
        minW: Math.round(minW * 10) / 10,
        minH: Math.round(minH * 10) / 10,
        avgRgb: [Math.round(sumR / ink), Math.round(sumG / ink), Math.round(sumB / ink)].join(','),
      };
    };

    check(document.title === '붉은 물약 v2.16' && document.querySelector('#select h1').textContent === '붉은 물약 v2.16', '제목 v2.08a');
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
    p.statAuto = false; p.statPts = 3; // .has-dot 점등 상태에서도 #home-bar 글자 넘침 0 확인!
    p.gold = 3200;
    frameNow();

    check(DIR8.has('knightS_c', 'idle'), 'knightS_c 시트 로드 완료');
    const homeBar = document.getElementById('home-bar');
    const homeBtns = [...homeBar.querySelectorAll('button')];
    check(homeBtns.length === 6, '#home-bar 6칸 단추(장비·능력치·스킬·파티·방어·지도)');
    let homeMinW = Infinity, homeMinH = Infinity;
    for (const b of homeBtns) {
      const r = b.getBoundingClientRect();
      homeMinW = Math.min(homeMinW, r.width);
      homeMinH = Math.min(homeMinH, r.height);
      check(r.width >= 44 - 0.2 && r.height >= 44 - 0.2, '#home-bar 44px 이상 ' + b.id + ' ' + [r.width, r.height]);
      check(b.scrollWidth <= b.clientWidth + 1, '#home-bar 글자 넘침 없음 ' + b.id + ' ' + [b.scrollWidth, b.clientWidth]);
    }

    // 세계지도(#world-defense) 진입점 확인
    touchBtn(document.getElementById('home-map'), '#home-bar [🗺 지도]');
    check(!document.getElementById('world-map').classList.contains('hidden'), '세계지도 열림');
    touchBtn(document.getElementById('world-defense'), '세계지도 [🛡 본성 성 방어 관리 열기]');
    check(document.getElementById('defense-sheet').open && document.getElementById('world-map').classList.contains('hidden'), '세계지도에서 성 방어 전환');
    touchBtn(document.getElementById('defense-close'), '성 방어 닫기');

    // 성벽 관리소(#wall-defense-open) 진입점 확인
    UI.openShop('wall');
    touchBtn(document.getElementById('wall-defense-open'), '성벽 관리소 [🛡 4문 방어 관리 열기]');
    check(document.getElementById('defense-sheet').open && document.getElementById('shop').classList.contains('hidden'), '관리소에서 성 방어 전환');
    touchBtn(document.getElementById('defense-close'), '성 방어 닫기');

    // #home-bar [🛡 방어] 진입점 열기
    touchBtn(document.getElementById('home-defense'), '#home-bar [🛡 방어]');
    check(document.getElementById('defense-sheet').open, '#home-bar에서 성 방어 열림');
    check(getComputedStyle(homeBar).visibility === 'hidden', '성 방어 열린 동안 #home-bar 자동 숨김');
    check(!document.querySelector('#defense-sheet [data-def-act="toggleAux"]'), '성벽 1단계에서는 보조 포대 펼치기 숨김');
    const baseMetrics = inspectDefenseSheet('동문_기본타워');
    return {
      homeMin: Math.round(homeMinW * 10) / 10 + 'x' + Math.round(homeMinH * 10) / 10,
      baseMetrics,
    };
  });
  capture('1_성방어창_기본타워');

  // 2. 4문 탭 순환(문별 중갑 염색 픽셀 상이성 검증) · 두 갈래 특화 교체/복귀(자리 강화 예약 유지) · 성벽 3단계 보조 포대 펼치기
  const step2 = page(() => {
    const world = GAME.S.world, p = world.localActor, wall = GAME.wallOf(1, world);
    const gateRgbs = {};
    for (const side of ['east', 'south', 'west', 'north']) {
      touchBtn(document.querySelector(`#defense-gate-tabs [data-def-gate="${side}"]`), side + ' 탭 선택');
      const m = inspectDefenseSheet('탭_' + side);
      gateRgbs[side] = m.avgRgb;
    }
    check(new Set(Object.values(gateRgbs)).size === 4, '동·남·서·북 4문 문지기 염색 평균 RGB 모두 고유: ' + JSON.stringify(gateRgbs));

    // 남문(slots 6, 7) 선택 상태에서 자리 강화 예약값 기록 후 두 갈래 특화 교체 및 복귀 검증
    touchBtn(document.querySelector('#defense-gate-tabs [data-def-gate="south"]'), '남문 탭 선택');
    GAME.slotPlusOf(wall)[6] = 4;
    GAME.slotPlusOf(wall)[7] = 2;
    UI.openDefenseSheet('south');
    defRoom('towers');

    touchBtn(document.querySelector('#defense-sheet [data-def-act="build"][data-slot="6"][data-kind="ballista"]'), '남문 첫째 포대 쇠뇌 교체');
    check(GAME.defsOf(wall)[6]?.t === 'ballista' && GAME.slotPlusOf(wall)[6] === 4, '쇠뇌 교체 및 자리 +4 유지');

    touchBtn(document.querySelector('#defense-sheet [data-def-act="build"][data-slot="7"][data-kind="herb"]'), '남문 둘째 포대 약초 솥 교체');
    touchBtn(document.querySelector('#defense-sheet [data-def-act="toggle"][data-slot="7"]'), '약초 솥 켜기');
    check(GAME.defsOf(wall)[7]?.t === 'herb' && GAME.defsOf(wall)[7].on === true && GAME.slotPlusOf(wall)[7] === 2, '약초 솥 켜기 및 자리 +2 유지');
    touchBtn(document.querySelector('#defense-sheet [data-def-act="resetBase"][data-slot="7"]'), '남문 둘째 포대 기본 마법 타워(Lv0) 복귀');
    check(GAME.defsOf(wall)[7]?.t === 'magic' && GAME.defsOf(wall)[7].lv === 0 && GAME.slotPlusOf(wall)[7] === 2, '기본 마법 타워 복귀 및 자리 +2 보존');

    // 성벽 3단계로 올려 [▾ 보조 포대 펼치기] 노출 및 보조 포대(남문 aux 2, 13) 설치 검증
    wall.lv = 3;
    wall.hp = GAME.wallMax(wall);
    UI.openDefenseSheet('south');
    defRoom('towers');
    const auxToggle = document.querySelector('#defense-sheet [data-def-act="toggleAux"]');
    check(!!auxToggle, '성벽 3단계에서 보조 포대 펼치기 단추 등장');
    touchBtn(auxToggle, '▾ 보조 포대 펼치기');
    const auxMetrics = inspectDefenseSheet('남문_보조포대펼침');
    touchBtn(document.querySelector('#defense-sheet [data-def-act="build"][data-slot="13"][data-kind="magic"]'), '남벽 보조포대(13) 마법 타워 설치');
    check(GAME.defsOf(wall)[13]?.t === 'magic' && GAME.defsOf(wall)[13].lv === 1, '남벽 보조포대 마법 타워 설치 완료');
    const afterAuxMetrics = inspectDefenseSheet('남문_보조포대설치후');
    touchBtn(document.getElementById('defense-close'), '성 방어 닫기');
    check(!document.getElementById('defense-sheet').open, '성 방어 닫힘');
    return { gateRgbs, auxMetrics, afterAuxMetrics };
  });
  // 다시 열어서 보조포대 펼침 화면 촬영 후 닫기
  page(() => { UI.openDefenseSheet('south'); });
  capture('2_두갈래교체_보조포대펼침');
  page(() => { touchBtn(document.getElementById('defense-close'), '촬영 후 닫기'); });

  // 3. 실제 성문 앞 침공 교전 · #invasion-band 탭으로 방어창 열기 · 풀아머 문지기 저지 + 청록·보라 마법탄 파동 화면 촬영 (빨강 금지 검증)
  const step3 = page(() => {
    const world = GAME.S.world, p = world.localActor, wall = GAME.wallOf(1, world);
    // 동문을 기본 Lv0 석궁(slot 4) + Lv0 마법(slot 5)으로 두고 동문 앞 침공 발생
    GAME.defsOf(wall)[4] = { t: 'archer', lv: 0 };
    GAME.defsOf(wall)[5] = { t: 'magic', lv: 0 };
    const town = DATA.FIELD1.town;
    const gx = town.x1 + 1, gy = (town.x0 + town.x1 + 1) / 2;
    [p.x, p.y] = [gx + 2.4, gy + 1.2];

    const sg = GAME.startSiege([
      ['goblin', gx + 2.1, gy - 0.8],
      ['goblin', gx + 2.2, gy - 0.3],
      ['goblin', gx + 2.0, gy + 0.3],
      ['goblin', gx + 2.3, gy + 0.8],
      ['rockGob', gx + 4.1, gy - 1.4],
      ['goblin', gx + 3.0, gy + 2.6],
      ['goblin', gx + 3.2, gy + 2.8],
      ['goblin', gx + 3.1, gy + 2.4],
      ['goblin', gx + 3.3, gy + 2.7],
    ], { side: 'east', test: false });
    sg.invasion = { kind: 'overflow', id: 801, remaining: 0, count: 9, cut: 0, path: [], speed: DATA.CAVE.march };
    for (const m of sg.mons) m.hp = m.max = 260;
    frameNow();

    // 침공 알림 띠(#invasion-band) 노출 및 탭 시 성 방어 창 즉시 열림 확인
    const band = document.getElementById('invasion-band');
    check(!band.hidden && band.getBoundingClientRect().height >= 22, '침공 경보 띠 표시');
    band.click();
    UI.update();
    check(document.getElementById('defense-sheet').open, '침공 알림 띠(#invasion-band) 탭으로 성 방어 창 즉시 열림');
    touchBtn(document.getElementById('defense-close'), '전투 복귀를 위해 방어 창 닫기');

    // 문지기 1명은 피해 입은 상태(청록/호박 체력바 확인), 마법 타워 발사 및 착탄 파동 순간 포착
    const guards = wall.gates.east.allies;
    check(guards?.length === 2 && guards[0].max === 140, '동문 풀아머 문지기 2명 교전 중');
    guards[0].hp = 52; // ratio 0.37 → 호박색(#f2b84b) 체력바
    guards[1].hp = 112; // ratio 0.80 → 청록색(#8cebd4) 체력바
    GAME.S.siegeDefense.defCd[4] = 0;
    GAME.S.siegeDefense.defCd[5] = 0;
    GAME.update(0.05); // 화살 + arcaneOrb 발사!
    const orb = GAME.S.siegeDefense.shots.find(s => s.kind === 'arcaneOrb');
    check(!!orb, '실전 arcaneOrb 마법탄 생성');
    // 착탄 직후 청록·보라 파동이 펼쳐진 시점(life + 0.08s)으로 진행하되 비행 중인 두 번째 마법탄도 함께 보이게 추가
    for (let i = 0; i < 7; i++) GAME.update(0.05);
    GAME.S.siegeDefense.shots.push({
      kind: 'arcaneOrb', fx: gx, fy: gy + 3.5, lx: gx + 2.2, ly: gy - 0.3,
      t: 0.16, life: 0.32, impactLife: 0.32, dmg: 7, splash: 1.35, limit: 4, top: 40,
    });
    GAME.openGateCamera('east');
    GAME.resize();
    GAME.draw();
    UI.update();

    // 캔버스 전체에서 마법 폭발·문지기 근처에 청록/보라 픽셀이 실제로 찍혔는지 확인
    const cv = document.getElementById('view'), ctx = cv.getContext('2d');
    const img = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let cyanPixels = 0, violetPixels = 0;
    for (let i = 0; i < img.length; i += 4) {
      const R = img[i], Gc = img[i + 1], B = img[i + 2];
      if (Gc > 205 && B > 195 && R < 150) cyanPixels++;
      if (R > 155 && B > 215 && Gc > 95 && Gc < 175 && B > R + 20) violetPixels++;
    }
    check(cyanPixels >= 20 && violetPixels >= 8, `청록(${cyanPixels})·보라(${violetPixels}) 마법 이펙트 픽셀 실측`);
    check(!window.qaErrors.length, '콘솔/런타임 오류 0: ' + JSON.stringify(window.qaErrors));
    return { cyanPixels, violetPixels };
  });
  capture('3_성문문지기_마법타워교전');

  // 390×844에서는 북문 청옥 문지기 + 18초 휴식 복귀 표시 장면도 추가 촬영
  if (width === 390 && height === 844) {
    page(() => {
      const world = GAME.S.world, wall = GAME.wallOf(1, world);
      for (const sg of [...GAME.S.sieges]) GAME.endSiege('retreat', sg, false);
      const nGuards = GAME.gateAllies('north', wall.gates.north);
      nGuards[0].hp = 0; nGuards[0].respawn = 14; // 1명은 휴식 중(🛡 14초), 1명은 청옥 풀아머 수비 중
      nGuards[1].hp = 140;
      GAME.openGateCamera('north');
      GAME.resize();
      GAME.draw();
      UI.update();
      check(!window.qaErrors.length, '북문 촬영 오류 0');
    });
    capture('4_북문청옥문지기_휴식표시');
  }

  return {
    viewport: tagRes,
    homeMin: step1.homeMin,
    sheetMinBtn: step1.baseMetrics.minW + 'x' + step1.baseMetrics.minH,
    gateRgbs: step2.gateRgbs,
    fxPixels: step3,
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
  assert(source && source.length > 1000, 'index.html 읽기 실패');
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, 390, 844), '', 'v208aPhone');
  view.preferences.privateBrowsingEnabled = true;

  const results = [];
  for (const [w, h] of [[390, 844], [844, 390], [360, 640]]) {
    const r = testViewport(view, root, source, url, w, h);
    console.log('PASS ' + r.viewport + ' · 홈바최소 ' + r.homeMin + 'px · 방어창최소단추 ' + r.sheetMinBtn + 'px · 화면 ' + r.screenshots + '장');
    results.push(r);
  }
  return 'v2.08a 폰 검사 전원 통과: ' + JSON.stringify(results);
}
