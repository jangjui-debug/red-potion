// 붉은 물약 — 화면 UI (HUD, 격투게임식 체력바 연출, 단축 슬롯, 직업 선택, 상점)
window.UI = (() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ui = { dirty: true };
  // Coordinates and hitboxes are CSS pixels, independently of the world's zoom.
  ui.facilityLayout = (rect, x, y, obstacles, count, hintWidth = 140) => {
    const size = 44, step = 46, width = step * (count - 1) + size;
    const minX = rect.left + width / 2, maxX = rect.right - width / 2;
    if (minX > maxX) return null;
    const clampX = v => Math.max(minX, Math.min(maxX, v));
    const centers = [...new Set([clampX(x), clampX((rect.left + rect.right) / 2)])];
    // Find the highest allowed bottom edge directly from each control's top.
    for (const rise of [45, 24, 6, 2]) {
      for (const cx of centers) {
        const buttons = Array.from({ length: count }, (_, i) => {
          const u = count > 1 ? 2 * i / (count - 1) - 1 : 0;
          return { left: Math.round(cx + u * (width - size) / 2 - size / 2),
            top: -size - 26 - Math.ceil(rise * Math.sqrt(Math.max(0, 1 - u * u))), w: size, h: size };
        });
        const hint = { left: Math.round(cx - hintWidth / 2), top: -25, w: hintWidth, h: 24 };
        const parts = [...buttons, hint];
        if (parts.some(b => b.left < rect.left || b.left + b.w > rect.right)) continue;
        let bottom = Math.floor(Math.min(rect.bottom, y - 4));
        while (parts.every(b => bottom + b.top >= rect.top)) {
          let next = bottom;
          for (const b of parts) for (const o of obstacles) {
            if (b.left < o.right && b.left + b.w > o.left &&
                bottom + b.top < o.bottom && bottom + b.top + b.h > o.top)
              next = Math.min(next, Math.floor(o.top - b.top - b.h));
          }
          if (next === bottom) {
            for (const b of parts) b.top += bottom;
            return { buttons, hint };
          }
          bottom = next;
        }
      }
    }
    return null;
  };
  let badgeLayout = '';
  ui.placeGateBadges = (buttons, rect, hotbarTop, padTop) => {
    const ceiling = Math.min(hotbarTop, padTop > 0 ? padTop : hotbarTop) - rect.top;
    const bar = hotbarTop - rect.top, w = rect.width, h = rect.height;
    const recall = $('quick-recall');
    const recallTop = recall && !recall.hidden && recall.offsetHeight ? recall.getBoundingClientRect().top-rect.top : h;
    const southX = w * (w <= 660 ? .37 : .40);
    const log = $('log'), logBox = log?.offsetHeight && log.getBoundingClientRect();
    const logTop = logBox && southX + rect.left < logBox.right && southX + rect.left + 54 > logBox.left
      ? logBox.top - rect.top : h;
    const signature = [w, h, bar, ceiling, recallTop, logTop].join('/');
    if (badgeLayout === signature) return;
    badgeLayout = signature;
    // 동·남문은 화면 오른쪽 아래·왼쪽 아래, 서·북문은 왼쪽 위·오른쪽 위다.
    const safeY = Math.max(4, ceiling - 52);
    const top = Math.min(safeY, w < 500 ? 48 : 4);
    const points = {
      east: [w - 58, Math.min(h * .57, safeY, recallTop-48)], west: [4, Math.min(h * .38, safeY)],
      north: [w * (w <= 660 ? .54 : .60), top],
      south: [southX, Math.min(w <= 660 ? safeY : bar - 52, logTop - 48)],
      '': [w * (w <= 660 ? .54 : .60) - 49, top],
    };
    for (const button of buttons) {
      const [x, y] = points[button.dataset.side];
      button.style.left = Math.round(x) + 'px'; button.style.top = Math.round(y) + 'px';
    }
  };
  function commanderColor(danger) {
    const c=window.DATA.COMMANDER;
    return danger>=c.danger.urgentAt ? c.colors.danger : danger>=35 ? c.colors.warn : c.colors.calm;
  }
  ui.gateBadge = (button, sideName, hp, max, count, alarm, urgent, guildHero = false, ranged = null, bosses = 0, cmdCount = 0, danger = 0, horn = false) => {
    const signature = [hp, max, count, !!alarm, !!urgent, guildHero, ranged, bosses, cmdCount, horn, Math.round(danger), danger>=25, commanderColor(danger)].join('/');
    if (button.dataset.status === signature) return;
    button.dataset.status = signature;
    button.classList.toggle('guild-hero',guildHero);
    button.classList.toggle('warning', !!alarm);
    button.classList.toggle('urgent', !!urgent);
    button.querySelector('span').classList.toggle('multiline', ranged != null);
    button.querySelector('span').textContent = count + '명' + (ranged == null ? '' : '\n원' + ranged + ' 보' + bosses);
    button.querySelector('u').style.width = Math.round(hp / max * 100) + '%';
    const q = button.querySelector?.('q');
    if (q) {
      q.hidden = !(horn || cmdCount>0 || danger>=25);
      q.textContent = q.hidden ? '' : (horn ? '📯' : '🛡')+cmdCount+'·D'+Math.round(danger);
      q.style.color = horn ? window.DATA.COMMANDER.colors.horn : commanderColor(danger);
    }
    button.title = ranged == null ? '' : '원거리 '+ranged+'명 · 보스 '+bosses+'명';
    button.setAttribute('aria-label', `${sideName}문 시점, 내구도 ${hp}/${max}, 침공 ${count}명${ranged == null ? '' : ', 원거리 '+ranged+'명, 보스 '+bosses+'명'}${guildHero ? ', 영웅 사수 근무' : ''}`);
  };
  let acc = 0;

  // 체력·마나 격투게임식 잔상 트레일 상태
  const barState = {
    hp: { prev: -1, max: 1, trail: 100, hold: 0 },
    mp: { prev: -1, max: 1, trail: 100, hold: 0 },
    st: { prev: -1, max: 1, trail: 100, hold: 0 },
  };
  let lastFrameMs = 0;
  let lastConcLv = -1;
  let lastShopSig = '';
  let lastStageSig = '';
  let lastTowerSig = '';
  let lastTowerHudRes = -1;
  let lastPassHudRes = -1;
  let activeShopTab = 'shop', activeShopBuilding;
  const iconUrls = {};
  const bldUrls = {};

  let depotPage='tank';
  const tabStructure = { alchemy: 'bench', forge: 'smithy', build: 'smithy', depot: 'depot', guild: 'guild' };
  function canOpenTab(tab, building) {
    const G = window.GAME;
    if (tab==='vault') return G.canUseVault(G.S.world.localActor,G.S.world);
    if (tab==='camp') return G.atEscortCamp();
    if (G.S.homeland?.active && G.S.p.homeRuin?.id===G.S.homeland.id)
      return (tab==='shop' && G.S.p.homeRuin.buildings.shop || tab==='forge' && G.S.p.homeRuin.buildings.forge);
    if (G.S.homeland?.active) return ['shop','depot'].includes(tab);
    if ((G.S.region==='steppe' || G.S.region==='waste')) return false;
    if ((G.S.region===2 || G.S.region==='taiga' || G.S.region==='swamp') && !['shop','depot'].includes(tab)) return false;
    if (tab === 'shop' && !building) return G.facilityOpen('shop', false) || G.facilityOpen('stall');
    return G.facilityOpen(building || tabStructure[tab]);
  }

  function setShopTab(tab, building) {
    if (!tab || !['shop', 'alchemy', 'build', 'forge', 'wall', 'depot', 'guild','camp','vault'].includes(tab)) return;
    if (!canOpenTab(tab, building)) return;
    if (tab==='depot' && activeShopTab!=='depot') depotPage='tank';
    if (tab==='forge' && activeShopTab!=='forge') { gearTab='enh'; craftMode='make'; armedEquippedId=null; forgeBanner=null; lastBrokenBagKind=null; }
    if (tab === 'guild' && activeShopTab !== 'guild') resetGuildView();
    $('shop').classList.toggle('guild-open', tab === 'guild');
    $('storage-feedback').textContent='';
    activeShopTab = tab; activeShopBuilding = building;
    const btns = $('shop').querySelectorAll('[data-shop-tab]');
    for (let i = 0; i < btns.length; i++) {
      const btn = btns[i];
      const on = btn.getAttribute('data-shop-tab') === tab;
      btn.classList.remove('active');
      if (on) btn.classList.add('active');
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    }
    for (const k of ['shop', 'alchemy', 'build', 'forge', 'wall', 'depot', 'guild','camp','vault']) {
      const pane = $('pane-' + k);
      if (pane) {
        pane.classList.remove('active');
        if (k === tab) pane.classList.add('active');
      }
    }
    placeHead(tab);
    lastShopSig = '';
    if (window.GAME && window.GAME.S && !$('shop').classList.contains('hidden')) {
      renderShop(window.GAME.S.p);
      const sh = $('shop')?.querySelector('.shop-sheet'); if (sh) sh.scrollTop = 0;   // v2.32a 장소 창은 맨 위(그림)부터
    }
  }
  // v2.32a 장소 창: 탭마다 장소 이름과 한 줄 분위기 (위 그림은 CSS가 고름)
  const PLACES={shop:['물약방','병들이 선반에서 반짝인다'],alchemy:['물약방','증류기에서 김이 오른다'],depot:['물약방','수조에 물약이 찰랑인다'],
    forge:['대장간','화덕이 달아올라 있다'],build:['마을 건설','설계도가 탁자에 펼쳐져 있다'],wall:['성벽 관리소','망루에서 바람이 분다'],
    vault:['개인 금고','철띠 궤짝이 묵직하다'],guild:['모험가 길드','접수대에 이름표가 쌓여 있다'],camp:['야영지','모닥불 옆에 짐이 놓여 있다']};
  function placeHead(tab){
    const pl=PLACES[tab]||PLACES.shop;
    if($('place-name')) $('place-name').textContent=pl[0];
    if($('place-mood')) $('place-mood').textContent=pl[1];
    $('shop').dataset.place=tab;
  }
  ui.storageOpen=()=>['vault','depot'].includes(activeShopTab) && !$('shop').classList.contains('hidden');
  ui.canOpenTab=canOpenTab;
  ui.setShopTab = setShopTab;

  function iconURL(c) { return c.toDataURL(); }

  function potionUrl(kind, concLv = 0) {
    const key = (kind === 'red' || kind === 'orange') ? `${kind}${concLv}` : kind;
    return iconUrls['pot_' + key] || iconUrls['pot_' + kind] || '';
  }

  function syncPotionIcons(concLv = 0) {
    if (lastConcLv === concLv) return;
    lastConcLv = concLv;
    const redUrl = potionUrl('red', concLv);
    const orangeUrl = potionUrl('orange', concLv);
    const blueUrl = potionUrl('blue', 0);
    if ($('ic-red')) $('ic-red').src = redUrl;
    if ($('ic-orange')) $('ic-orange').src = orangeUrl;
    if ($('ic-blue')) $('ic-blue').src = blueUrl;
    document.querySelectorAll('.shop-ic[data-ic]').forEach((img) => {
      const k = img.dataset.ic;
      img.src = potionUrl(k, concLv);
    });
    if ($('alc-prev-red')) $('alc-prev-red').src = redUrl;
    if ($('alc-prev-orange')) $('alc-prev-orange').src = orangeUrl;
  }

  function triggerAnim(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function updateBar(id, v, max, dt) {
    const el = $(id);
    if (!el) return;
    const pct = Math.max(0, Math.min(100, (v / max) * 100));
    const st = barState[id];
    if (st) {
      // 초기화 또는 최대치 변화(레벨업/직업전환)
      if (st.prev < 0 || st.max !== max) {
        st.prev = v; st.max = max; st.trail = pct; st.hold = 0;
      } else if (v < st.prev - 0.01) {
        // 피격! 깎인 부분을 잠깐 흰색으로 유지했다가 줄어듦
        const oldPct = Math.max(0, Math.min(100, (st.prev / max) * 100));
        if (oldPct > st.trail) st.trail = oldPct;
        st.hold = 0.17;
        if (id === 'hp') triggerAnim(el, 'damaged');
      } else if (v > st.prev + 0.01) {
        // 회복! 흰색 잔상도 즉시 새 수치로 끌어올림
        if (pct > st.trail) st.trail = pct;
      }
      st.prev = v;
      if (st.trail > pct) {
        if (st.hold > 0) st.hold = Math.max(0, st.hold - dt);
        else st.trail = Math.max(pct, st.trail - Math.max(28, (st.trail - pct) * 4.5) * dt);
      } else {
        st.trail = pct;
      }
      const tr = el.querySelector('u.trail');
      if (tr) tr.style.width = `${st.trail.toFixed(2)}%`;
    }
    el.querySelector('i').style.width = `${pct.toFixed(2)}%`;
    el.querySelector('b').textContent = `${Math.ceil(v)} / ${max}`;
  }

  function resetBars() {
    for (const k of ['hp', 'mp', 'st']) {
      barState[k].prev = -1;
      barState[k].trail = 0;
      barState[k].hold = 0;
      const el = $(k);
      if (el) {
        el.classList.add('no-trans');
        requestAnimationFrame(() => el.classList.remove('no-trans'));
      }
    }
  }

  let mapPrepared = false, mapShowing = false, mapSelection = '', cardSignature = '';
  function closeWorldMap() {
    if (mapShowing) GAME.SFX.uiTap('close');
    mapShowing = false;
    $('world-map').classList.add('hidden');
    $('world-open').focus();
  }
  function refreshWorldMap() {
    if (!mapShowing) return;
    const G = window.GAME, p = G.S.p;
    if (p.dead) { closeWorldMap(); return; }
    if (mapPrepared) WORLD_MAP.draw($('world-canvas'), p.regions);
    const r = DATA.WORLD_REGIONS[mapSelection], state = p.regions[mapSelection];
    const coach = r && G.canCoach(r.id);
    const met=Object.values(DATA.RACES).filter(r=>r.id==='human' || G.guildOf().met[r.id]).map(r=>r.name).join(' · ');
    const home=Object.values(DATA.HOMELANDS).find(h=>h.parentRegion===mapSelection && G.canCoachHomeland(h.id));
    const siegeKey = G.siegeRouteFor?.(mapSelection), siege = siegeKey ? G.siegeRouteStatus(siegeKey) : null;   // v2.41o 공성로
    const signature = [home?.id,met,mapSelection, state?.open, state?.arrived, state?.campFound, coach, G.S.region, siege && !siege.open ? siege.cost + siege.miss.join() : ''].join('/');
    if (cardSignature === signature) return;
    cardSignature = signature;
    $('world-races').textContent='만난 종족 · '+met;
    $('world-card').hidden = !r;
    $('world-hint').hidden = !!r;
    const island = DATA.WORLD_REGIONS.lost;
    $('world-select').querySelector('[value="lost"]').textContent = p.regions.lost.open ? island.name : island.hiddenName;
    $('world-select').value = mapSelection;
    const names=$('world-names');
    names.hidden=!!r;
    if(!r) names.innerHTML=Object.values(DATA.WORLD_REGIONS).map(region=>
      '<span>'+(p.regions[region.id]?.open ? region.name : '🔒 '+(region.hiddenName || region.name))+'</span>').join('');
    if (!r) return;
    $('world-name').textContent = state.open ? r.name : r.hiddenName || r.name;
    $('world-desc').textContent = r.description;
    $('world-level').textContent = r.altarSite ? r.altarSite.label + ' · Lv' + r.levels.entry : r.quarry ? '입구 12~13 · 안쪽 15~16 · 잿빛 엄니왕 17' : r.meadow ? '들판 권장 레벨 ' + r.levels.entry + '~' + r.meadow.maxLevel : '권장 레벨(안) · 입구 ' + (r.levels.entry ?? '미정') + ' / 보스 ' + (r.levels.boss ?? '미정');
    const camp = state.open ? (state.campFound ? ' · 야영지 발견' : state.arrived ? ' · 야영지 미발견' : ' · 첫 방문 전') : '';
    const abyssTxt = ((r.id === 'demon_castle' || r.id === 'siege_camp') && p.demonSiege?.throne?.firstEver ? ' · 심연 최고 ' + p.demonSiege.maxTier + '단(현재 ' + p.demonSiege.tier + '단)' : '') + ((r.id === 'demon_castle' || r.id === 'siege_camp') && p.demonSiege?.reign?.on ? ' · 👑 내가 통치 중' : '');   // v2.50a   // v2.49d
    $('world-status').textContent = (state.open ? '열림' : '잠김') + ' · ' + r.condition + camp + (siege && !siege.open && siege.miss.length ? ' · 부족: ' + siege.miss.join(', ') : '') + abyssTxt;
    { const b = $('world-siege'); b.hidden = !siege || siege.open;   // v2.41o [관문 개방] 단추 — 누를 때만 재료를 깎는다
      if (siege && !siege.open) { b.textContent = '관문 개방 · ' + siege.cost; b.disabled = !siege.ok;
        b.onclick = () => { const res = G.openSiegeRoute(siegeKey); GAME.SFX.uiTap(res === 'ok' ? 'open' : 'close'); cardSignature = ''; refreshWorldMap(); }; } }
    $('world-coach').hidden = !coach;
    const btn=$('world-home'); btn.hidden=!home;
    if (home) {
      btn.textContent=home.name+(home.id==='slag_forge'?'으로':'로')+' 역마차';
      btn.onclick=()=>{ if (G.takeCoachHomeland(home.id)) closeWorldMap(); };
    }
  }
  ui.toggleWorldMap = () => {
    if (mapShowing) { closeWorldMap(); return; }
    if (!GAME.S || GAME.S.p.dead) return;
    ui.closeHeroSheet?.(true);
    ui.closePartySheet?.(true);
    ui.closeDefenseSheet?.(true);
    GAME.SFX.uiTap('open');
    mapShowing = true; mapSelection = cardSignature = '';
    if ($('world-defense')) $('world-defense').hidden = !(GAME.S.world?.fieldHorde?.layoutVersion === 200 && !GAME.S.world.fieldHorde.disabled && !GAME.S.hard);
    $('world-map').classList.remove('hidden');
    refreshWorldMap();
    $('world-close').focus();
  };
  const input=(type,fields={})=>window.GAME.dispatch({actorId:window.GAME.S?.localId,type,...fields});

  function initWorldMap() {
    const canvas = $('world-canvas'), select = $('world-select');
    for (const r of Object.values(DATA.WORLD_REGIONS)) select.add(new Option(r.name, r.id));
    $('world-open').onclick = ui.toggleWorldMap;
    $('world-close').onclick = closeWorldMap;
    if ($('world-defense')) $('world-defense').onclick = () => { closeWorldMap(); ui.openDefenseSheet?.(); };
    $('world-map').onclick = e => { if (e.target === $('world-map')) closeWorldMap(); };
    select.onchange = () => { mapSelection = select.value; refreshWorldMap(); };
    canvas.onclick = e => {
      if (!mapPrepared) return;
      const rect = canvas.getBoundingClientRect();
      const id = WORLD_MAP.pick((e.clientX-rect.left)*1600/rect.width, (e.clientY-rect.top)*1000/rect.height);
      if (!id || id === mapSelection) { closeWorldMap(); return; }
      mapSelection = id; refreshWorldMap();
    };
    $('world-coach').onclick = () => {
      if (GAME.takeCoach(mapSelection)) closeWorldMap();
      else refreshWorldMap();
    };
    $('world-map').onkeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); closeWorldMap(); }
      if (e.target === select && e.key.toLowerCase() !== 'j' || e.key === ' ' && e.target.tagName === 'BUTTON') e.stopPropagation();
      if (e.key === 'Tab') {
        const controls = Array.from($('world-map').querySelectorAll('button, select')).filter(el => !el.hidden && !el.closest('[hidden]'));
        const edge = e.shiftKey ? controls[0] : controls.at(-1);
        if (e.target === edge) { e.preventDefault(); (e.shiftKey ? controls.at(-1) : controls[0]).focus(); }
      }
    };
    WORLD_MAP.prepare().then(() => {
      mapPrepared = true;
      WORLD_MAP.draw(canvas, GAME.S?.p.regions || { basin: { open: true } });
      refreshWorldMap();
    });
  }

  function initPhoneControls() {
    const info = $('info-toggle'), more = $('commands-toggle'), commands = $('phone-commands');
    if (!window.matchMedia || !info || !more) return;
    const phone = window.matchMedia('(max-height: 520px), (max-width: 900px)');
    const narrow = window.matchMedia('(max-width: 619px)');
    // 같은 단추를 옮겨 기존 누르기·길게 누르기와 상태 표시를 함께 쓴다.
    const moves = [
      ...['orange', 'blue', 'green', 'brave'].map(k => [$('s-' + k), commands, true]),
      ...Array.from($('hotbar').querySelectorAll('.sm:not(#s-atk)')).map(el => [el, commands]),
      [$('kit-open'), commands], [$('hud-actions'), commands], [$('cart-hud-hint'), commands],
      [$('feel-btn'), commands], [$('gold'), info], [$('log'), $('bottom')]
    ].filter(([el]) => el).map(([el, target, narrowOnly]) => {
      const home = document.createComment(el.id);
      el.before(home);
      return { el, target, home, narrowOnly };
    });
    function closeMenus() {
      if (info.getAttribute('aria-expanded') === 'true') $('gfx-settings').open = false;
      info.setAttribute('aria-expanded', 'false');
      more.setAttribute('aria-expanded', 'false');
    }
    function sync() {
      closeMenus();
      for (const { el, target, home, narrowOnly } of moves) {
        if (phone.matches && (!narrowOnly || narrow.matches)) target.appendChild(el);
        else home.after(el);
      }
    }
    for (const toggle of [info, more]) {
      toggle.onclick = () => {
        const open = toggle.getAttribute('aria-expanded') === 'false';
        closeMenus();
        toggle.setAttribute('aria-expanded', String(open));
      };
    }
    document.addEventListener('pointerdown', e => {
      if (phone.matches && !e.target.closest('#info, #phone-commands, #commands-toggle')) closeMenus();
    });
    commands.addEventListener('click', e => { if (e.target.closest('button')) closeMenus(); }, true);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && phone.matches) closeMenus();
    });
    phone.addEventListener('change', sync);
    narrow.addEventListener('change', sync);
    sync();
  }

  function bindAudioSettings(audio) {
    const buttons = $('gfx-settings').querySelectorAll('[data-sfx-vol], [data-sfx-flag]');
    ui.refreshAudio = () => {
      const prefs = audio.getPrefs(), v = prefs.muted ? 0 : prefs.volume;
      const preset = v === 0 ? 0 : v < .525 ? .35 : v < .85 ? .7 : 1;
      for (const b of buttons) {
        const flag = b.dataset.sfxFlag;
        const on = flag ? prefs[flag] : Number(b.dataset.sfxVol) === preset;
        b.setAttribute('aria-pressed', String(on));
        if (flag) b.querySelector('span').textContent = on ? '켬' : '끔';
      }
    };
    for (const b of buttons) b.onclick = () => {
      audio.unlock();
      const flag = b.dataset.sfxFlag;
      if (flag) audio.setPrefs({ [flag]: !audio.getPrefs()[flag] });
      else audio.setVolume(Number(b.dataset.sfxVol));
      audio.uiTap('tab');
    };
    ui.refreshAudio();
  }

  ui.init = () => {
    initWorldMap();
    $('post-profile-close').onclick = closePostProfile;
    const { SPRITES } = window.ART, D = window.DATA, G = window.GAME;
    // 물약(단계별 진화 포함) 및 재료·작업대 도트 아이콘 URL 1회 캐시
    for (const k in SPRITES.potions) iconUrls['pot_' + k] = iconURL(SPRITES.potions[k]);
    if (SPRITES.icons) {
      for (const k in SPRITES.icons) iconUrls['ic_' + k] = iconURL(SPRITES.icons[k]);
    }
    if (SPRITES.buildings) {
      for (const k in SPRITES.buildings) {
        bldUrls[k] = SPRITES.buildings[k].map((frames) => iconURL(frames[0]));
      }
    }
    const bldUrls2 = {};
    if (SPRITES.buildings2) {
      for (const k in SPRITES.buildings2) {
        bldUrls2[k] = SPRITES.buildings2[k].map((frames) => iconURL(frames[0]));
      }
    }
    ui._bldUrls2 = bldUrls2;
    const redUrl = potionUrl('red', 0);
    const tL = $('title-pot-l'), tR = $('title-pot-r');
    if (tL) tL.src = redUrl;
    if (tR) tR.src = redUrl;
    if ($('alc-head-ic') && iconUrls.ic_cauldron) $('alc-head-ic').src = iconUrls.ic_cauldron;

    // 상점·슬롯 물약 아이콘 초기 동기화
    syncPotionIcons(0);

    // 상점 가격은 data.js 값으로 표시 (수치 바뀌어도 어긋나지 않게)
    document.querySelectorAll('[data-buy]').forEach((btn) => {
      const k = btn.dataset.buy, n = +btn.dataset.n, b = btn.querySelector('b');
      if (b && D.POTIONS[k]) b.textContent = `${D.POTIONS[k].price * n}골드`;   // 게임 중엔 update에서 강화 가격으로 갱신
    });

    initSelection();
    $('s-red').onpointerdown = (e) => { e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (x) {} input('drink',{phase:'press',kind:'red'}); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('s-red').addEventListener(ev, () => input('drink',{phase:'release',kind:'red'}));
    $('s-orange').onpointerdown = (e) => { e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (x) {} input('drink',{phase:'press',kind:'orange'}); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('s-orange').addEventListener(ev, () => input('drink',{phase:'release',kind:'orange'}));
    $('s-blue').onpointerdown = (e) => { e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (x) {} input('drink',{phase:'press',kind:'blue'}); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('s-blue').addEventListener(ev, () => input('drink',{phase:'release',kind:'blue'}));
    $('s-green').onpointerdown = (e) => { e.preventDefault(); input('drink',{kind:'green'}); };
    $('s-brave').onpointerdown = (e) => { e.preventDefault(); input('drink',{kind:'brave'}); };
    bindBackupControls(G);
    bindSkillControls(G);
    $('s-skill').onpointerdown = (e) => { e.preventDefault(); input('skill',{slot:1}); };
    bindCartControls(G);
    const skip=$('skip-prologue');
    skip.hidden=G.isDemo();
    skip.onclick=()=>skip.setAttribute('aria-pressed',String(skip.getAttribute('aria-pressed')!=='true'));
    $('guide-skip').onclick=()=>{ G.skipGuide(); ui.update(); };
    $('homeland-pill').onclick=()=>{
      const e=GAME.viewerHorde()?.escape,q=G.S?.p.prologue;
      if(e?.two && e.scene===4 && e.rack)G.dispatch({type:'fieldSkill',key:'weapon'});
      else if(e || q?.twoLesson)G.dispatch({type:'interact'});
      else if(q?.townLesson===2)$('kit-open').click();
      else if(q?.townLesson)G.dispatch({type:'interact'});
      else if(G.S?.interior)G.dispatch({type:'exitInterior',actorId:G.S.localId});
    };
    $('inn-tea').onclick=()=>{G.dispatch({type:'innRest',actorId:G.S.localId});ui.openInn(G.S.world.localActor,G.S.world);};
    $('inn-party').onclick=()=>{
      const p=G.S?.world?.localActor;if(!p)return;
      const n=G.fieldPartyOf(p).slots.length;
      G.dispatch({type:'fieldParty',op:n?'toggle':'recruit',actorId:G.S.localId});
      ui.openInn(G.S.world.localActor,G.S.world);
    };
    if ($('inn-party-open')) $('inn-party-open').onclick=()=>{
      if ($('pane-inn').open) $('pane-inn').close();
      ui.openPartySheet();
    };
    $('inn-close').onclick=()=>$('pane-inn').close();
    $('quick-recall').onclick=()=>G.dispatch({type:'recall'});
    $('well-quick').onclick=()=>{
      if (!G.nearWellSupply()) return;
      if (G.depotOf().red) G.depotTake('red','slow');
      else G.fillBagFromShop();
    };
    $('s-behavior').onclick=()=>ui.openPartyBehavior();
    $('party-behavior').addEventListener('close', () => G.SFX.uiTap('close'));
    $('behavior-close').onclick=()=>$('party-behavior').close();
    $('party-behavior').addEventListener('keydown',e=>e.stopPropagation());
    $('behavior-content').addEventListener('click',behaviorClick);
    bindEscortButton($('s-escort'),G);
    $('s-banner').onclick = () => G.plantBanner();
    $('s-atk').onpointerdown = (e) => { e.preventDefault(); input('attack'); };
    $('s-gather').onpointerdown = (e) => { e.preventDefault(); G.gather(); };
    $('s-auto').onpointerdown = (e) => { e.preventDefault(); G.toggleAuto(); };
    $('s-chain').onpointerdown = (e) => { e.preventDefault(); G.toggleChain(); };
    $('s-shop').onpointerdown = (e) => { e.preventDefault(); ui.toggleShop(); };
    $('s-raid').onpointerdown = (e) => { e.preventDefault(); if (G.S && G.S.pass) { G.startPassBattle(); } else if (G.S && G.S.tower) { if (G.S.tower.phase === 'rest') G.endTower(true); } else if (G.S && G.S.raid) G.toggleRaid(); else ui.toggleStages(); };
    // v0.22 무료 마을 귀환 (H) 버튼 — 하단 행동 막대 끝
    const hb = $('hotbar');
    if (hb && !$('s-recall')) {
      const rb = document.createElement('button');
      rb.className = 'slot sm recall-slot';
      rb.id = 's-recall';
      rb.innerHTML = '<em>귀환</em><small>H</small>';
      rb.onpointerdown = (e) => { e.preventDefault(); G.dispatch({type:'recall'}); };
      hb.appendChild(rb);
    }
    bindAudioSettings(G.SFX);
    initPhoneControls();
    $('stages-close').onclick = () => { G.SFX.uiTap('close'); $('stages').classList.add('hidden'); };
    $('stages').addEventListener('click', (e) => { const b = e.target.closest('[data-stage]'); if (b && G.startStage(+b.dataset.stage)) $('stages').classList.add('hidden'); });
    $('stages').addEventListener('click', (e) => { if (e.target.closest('[data-boss]') && G.startBoss()) $('stages').classList.add('hidden'); });
    $('stages').addEventListener('click', (e) => {   // v0.18 탑·교차 강화
      const tw = e.target.closest('[data-tower]'); if (tw && G.startTower(+tw.dataset.tower || null)) { $('stages').classList.add('hidden'); return; }
      const cr = e.target.closest('[data-cross]'); if (cr) { G.buyCross(cr.dataset.cross); lastStageSig = ''; lastTowerSig = ''; renderStages(G.S.p); }
    });
    $('stages').addEventListener('click', (e) => { if (e.target.closest('[data-pass]') && G.enterPass()) $('stages').classList.add('hidden'); });
    $('stages').addEventListener('click', e=>{
      const btn=e.target.closest('[data-home]');
      if (btn && G.takeCoachHomeland(btn.dataset.home)) $('stages').classList.add('hidden');
    });
    $('stages').addEventListener('click', (e) => { const t = e.target.closest('[data-travel]'); if (!t) return; const v = t.dataset.travel; if (G.travel(Number(v.replace(/h$/, '')), v.endsWith('h'))) $('stages').classList.add('hidden'); });
    $('respawn').onclick = () => { G.respawn(); resetBars(); $('dead').classList.add('hidden'); };
    $('ledger-close').onclick = () => { G.SFX.uiTap('close'); $('treasury-ledger').classList.add('hidden'); };
    $('shop-close').onclick = () => { forgeFromHeroSheet = false; shopFromHeroSheet = false; G.SFX.uiTap('close'); $('shop').classList.add('hidden'); if (G.S && G.S.townScreen) ui.renderTown(); };
    if ($('forge-back-equip')) {
      $('forge-back-equip').onclick = () => {
        if (!G.S) return;
        const p = G.S.world?.localActor || G.S.p;
        const keepId = enhTarget || gearSelection;
        $('shop').classList.add('hidden');
        forgeFromHeroSheet = false;
        shopFromHeroSheet = false;
        if (G.S.townScreen) ui.renderTown();
        ensureHeroSheetActor(p);
        if (keepId && p && KnightGear.supported(p) && [...Object.values(p.gear), ...p.gearBag].some(i => i && i.id === keepId)) {
          gearSelection = keepId;
        }
        ui.openHeroSheet('equip');
      };
    }
    if ($('shop-to-equip')) {
      $('shop-to-equip').onclick = () => {
        if (!G.S) return;
        $('shop').classList.add('hidden');
        forgeFromHeroSheet = false;
        shopFromHeroSheet = false;
        if (G.S.townScreen) ui.renderTown();
        ui.openHeroSheet('equip');
      };
    }
    if ($('shop-party-open')) {
      $('shop-party-open').onclick = () => {
        if (!G.S) return;
        $('shop').classList.add('hidden');
        if (G.S.townScreen) ui.renderTown();
        ui.openPartySheet();
      };
    }
    if ($('guild-party-open')) {
      $('guild-party-open').onclick = () => {
        if (!G.S) return;
        $('shop').classList.add('hidden');
        if (G.S.townScreen) ui.renderTown();
        ui.openPartySheet();
      };
    }
    $('town').addEventListener('click', (e) => {
      const t = e.target.closest('[data-town]'); if (!t || !G.S) return;
      const k = t.dataset.town;
      if (k === 'exit') G.exitTown();
      else if (k === 'stages') ui.openStages();
      else ui.openShop(k);
      ui.dirty = true;
    });
    $('shop').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-shop-tab]');
      if (tab) { if (tab.dataset.shopTab !== activeShopTab) G.SFX.uiTap('tab'); setShopTab(tab.dataset.shopTab); return; }
      const page=e.target.closest('[data-depot-page]');
      if (page) {depotPage=page.dataset.depotPage;renderDepotPage(G.S.world.localActor);return;}
      if (e.target.closest('[data-ledger-detail]')) {ui.openTreasury();return;}
      const storage=e.target.closest('[data-storage-op]');
      if (storage) {
        const {storageOp:op,key,count,slot,uid}=storage.dataset;
        const actor=G.S.world.localActor;
        const type=op==='guildClaim'?op:activeShopTab==='vault'?'vaultOp':'depotSharedOp';
        $('storage-feedback').textContent='';
        G.dispatch({type,actorId:actor.id,op,key,count:count==='all' || count==='slow'?count:Number(count || 1),slot,uid:Number(uid || 0)});
        renderShop(actor);return;
      }
      const siege=e.target.closest('[data-siege]');
      if (siege && G.S.region==='siege_camp') {   // v2.41s
        const op=siege.dataset.siege;
        if (op==='tidy') G.dispatch({type:'tidy',actorId:G.S.localId});
        if (op==='scout') G.siegeScout();
        if (op==='assault' && G.enterOuterSiege()) { $('shop-close').onclick(); return; }   // v2.42a
        if (op==='reset') G.resetDemonSiege();
        if (op==='autodef') G.toggleRetalAuto();   // v2.48f
        if (op.startsWith('tier:')) G.setDemonSiegeTier(G.S.p, Number(op.slice(5)));   // v2.49d
        if (op==='ascend') G.ascendDemonThrone(G.S.p);   // v2.50a
        if (op==='abdicate') G.abdicateDemonThrone(G.S.p);
        if (op==='defend') G.enterThroneDefense(G.S.p);   // v2.50c
        if (op==='raid') G.enterKeepRaid(G.S.p);   // v2.51a
        if (op.startsWith('trophy:')) { const r=G.buildDemonTrophy(op.slice(7)); if (r!==true) p.tidyResult='🏗 '+r; }
        if (op==='defend' && G.takeCoach('basin')) { $('shop-close').onclick(); return; }
        if (op.startsWith('wing:') && G.enterDemonWing(op.slice(5))) { $('shop-close').onclick(); return; }   // v2.44a
        if (op==='inner' && G.enterDemonInner()) { $('shop-close').onclick(); return; }   // v2.46c
        if (op==='throne' && G.enterDemonThrone()) { $('shop-close').onclick(); return; }   // v2.47c
        if ((op==='sortie' || op==='home') && G.takeCoach(op==='sortie'?'iron_ridge':'basin')) { $('shop-close').onclick(); return; }
        $('pane-camp').guildMarkup=''; renderShop(G.S.p); return;
      }
      const camp=e.target.closest('[data-camp]');
      if (camp && G.atEscortCamp()) {
        const [op,id]=camp.dataset.camp.split(':');
        if (op==='team') guildParty=+id;
        if (op==='assign') G.guildAssign(guildParty,+id);
        if (op==='start') G.guildOrder(guildParty,'escort');
        if (op==='recall' && G.guildOf().parties[guildParty].mission?.type==='escort') G.guildRecall(guildParty);
        if (op==='refill') G.dispatch({type:'refillEscort',actorId:G.S.localId});
        renderShop(G.S.p); return;
      }
      if (ui.forgeClick(e)) return;
      if (ui.wallClick(e)) return;
      if (ui.depotClick(e) || guildClick(e)) return;
      const b = e.target.closest('[data-buy]');
      if (b) G.buy(b.dataset.buy, +b.dataset.n);
      if (e.target.closest('#sell')) G.sellLoot();
      // 한 번에 정리(노트 39)
      if (e.target.closest('#tidy')) { G.dispatch({type:'tidy'}); lastShopSig=''; renderShop(G.S.p); }
      else if (e.target.closest('#tidy-less')) { G.tidyTarget(-1); if ($('tidy-label')) $('tidy-label').textContent = formatTidyLabel(G.S.p); }
      else if (e.target.closest('#tidy-more')) { G.tidyTarget(1); if ($('tidy-label')) $('tidy-label').textContent = formatTidyLabel(G.S.p); }
      const bd = e.target.closest('[data-build]');
      if (bd) {
        const k = bd.dataset.build;
        if (G.build(k)) {
          lastShopSig = '';
          renderShop(G.S.p, null, k);
        }
      }
      const u = e.target.closest('[data-up]');
      if (u) {
        const k = u.dataset.up;
        if (G.upgrade(k)) {
          lastShopSig = '';
          syncPotionIcons(G.S.p.up.conc);
          renderShop(G.S.p, k, null);
        }
      }
    });
  };

  const genderName = gender => gender === 'female' ? '여성' : '남성';
  function weaponLabel(cls) {
    for (const [line, weapons] of Object.entries(DATA.WEAPON_LINES)) {
      if (weapons[cls]) return line + ' · ' + weapons[cls];
    }
  }

  function initSelection() {
    const D = window.DATA, G = window.GAME;
    const options = $('pick-options'), back = $('pick-back'), title = $('pick-title');
    const demo = G.isDemo(), first = demo ? 1 : 0;
    $('demo-badge').hidden = !demo;
    const steps = ['종족', '성별', '계열', '무기'];
    let step = 0, gender, line, selectedStartRace='human', previewId=null, startWeapon=null;
    const pickLook={cloth:0,metal:0,shape:0};
    let shapeRow=null;

    // 직업 선택 카드
    const wrap = $('classes');
    for (const id of Object.keys(D.CLASSES)) {
      const bow=id==='crossbow' && D.CROSSBOW && G.dev.fieldHordeEnabled();
      const wizard=id==='wizard' && G.dev.fieldHordeEnabled();
      const boneMage=id==='mage' && D.MAGE && G.dev.fieldHordeEnabled();   // v2.35a 소환 법사
      const potMan=id==='peddler' && D.PEDDLER && G.dev.fieldHordeEnabled();   // v2.45a 행상(32부)
      const c=wizard?D.WIZARD.hero:boneMage?D.MAGE.hero:potMan?D.PEDDLER.hero:bow?D.CROSSBOW.hero:D.CLASSES[id],button=D.skills[id].slots.button1;
      const featured=potMan?{name:'대약솥 파쇄격',text:'4타 뒤 특수 공격: 적을 끌어모아 내려찍고 맹독 안개를 남긴다.'}:boneMage?{name:'무덤 군단 강림',text:'4타 뒤 특수 공격: 해골을 가득 불러내고 거신병 하나를 세운다.'}:wizard?{name:D.WIZARD.frost.name,text:'사방의 적을 밀치고 둔화시킨다.'}:bow ? {name:D.CROSSBOW.net.name,text:'정면의 무리를 밀치고 둔화시킨다.'} : button.implemented ? button : c.skill;
      const card = document.createElement('button');
      card.className = 'class-card';
      card.dataset.cls = id;
      card.hidden = true;
      card.innerHTML = `<div class="portrait-stage"></div>
        <h3><small>${weaponLabel(id)}</small>${c.name}</h3><p>${bow || wizard || boneMage || potMan?c.desc:c.desc+heroPassiveLine(id)}</p>
        <dl><dt>체력</dt><dd>${c.base.hp}</dd><dt>마나</dt><dd>${c.base.mp}</dd><dt>공격</dt><dd>${c.base.atk}</dd><dt>방어</dt><dd>${c.base.def}</dd><dt>사거리</dt><dd>${c.range}</dd><dt>방어 성장</dt><dd>+${c.grow.def}</dd></dl>
        <span class="skill-tag" title="${featured.text}">${featured.name}</span>
        <strong class="pick-start">이 무기로 시작 ▸</strong>`;
      if (demo && !D.DEMO.allowedClasses.includes(id)) {
        card.disabled = true;
        card.querySelector('.pick-start').textContent = '🔒 정식판에서 해금 (총 10직업)';
      }
      card.onclick = () => { G.SFX.unlock(); start(id, false, gender, selectedStartRace, {...pickLook}, id==='knight' ? startWeapon : null); };
      wrap.appendChild(card);
    }

    function choice(label, onClick, image) {
      const btn = document.createElement('button');
      btn.type = 'button';
      if (image) {
        const img = document.createElement('img');
        img.alt = '';
        img.src = image;
        btn.appendChild(img);
      }
      btn.append(label);
      btn.disabled = !onClick;
      btn.onclick = onClick;
      options.appendChild(btn);
      return btn;
    }

    // v2.06c 차림 색 고르기: 옷 색·쇠 색을 누르면 초상화가 바로 바뀐다.
    function lookPicker() {
      const L=D.HERO_LOOK,box=document.createElement('div');
      box.className='look-pick';
      for (const [key,label] of [['cloth','옷 색'],['metal','쇠 색'],['shape','모양']]) {
        const row=document.createElement('div');row.className='look-row';
        if (key==='shape') { shapeRow=row; row.hidden=true; }
        const name=document.createElement('span');name.textContent=label;row.appendChild(name);
        L[key].forEach((item,i)=>{
          const b=document.createElement('button');
          b.type='button';b.className='look-swatch';b.title=item.name;b.setAttribute('aria-label',label+' '+item.name);
          b.setAttribute('aria-pressed',String(pickLook[key]===i));
          if (item.swatch) b.style.background=item.swatch; else { b.textContent=item.name; b.className='look-swatch look-shape'; }
          b.onclick=()=>{pickLook[key]=i;for(const o of row.children)if(String(o.className).startsWith('look-swatch'))o.setAttribute('aria-pressed',String(o===b));if(previewId)preview(previewId);};
          row.appendChild(b);
        });
        box.appendChild(row);
      }
      return box;
    }
    const lookBox=$('pick-look');
    if (lookBox && typeof lookBox.appendChild==='function') { try { lookBox.appendChild(lookPicker()); } catch (_) {} }
    function preview(id) {
      previewId=id;
      if (shapeRow) {
        shapeRow.hidden=!D.HERO_LOOK.shapeClasses.includes(id);
        const names=D.HERO_LOOK.shapeNames?.[id];let n=0;
        if (names) for (const o of shapeRow.children) if (String(o.className).includes('look-shape')) { o.textContent=names[n]; o.title=names[n]; o.setAttribute('aria-label','모양 '+names[n]); n++; }
      }
      DIR8.prepareHero(id, gender);
      for (const card of wrap.children) {
        card.hidden = card.dataset.cls !== id;
        if (!card.hidden) card.querySelector('.portrait-stage').innerHTML = heroPortrait(id, gender, 'idle', '', pickLook);
      }
      for (const btn of options.children) btn.setAttribute('aria-pressed', String(btn.dataset.cls === id && (!btn.dataset.weapon || btn.dataset.weapon === startWeapon)));
    }

    function show(next, focus = true) {
      step = Math.max(first, next);
      title.textContent = (step + 1 - first) + '/' + (4-first) + ' ' + steps[step] + ' 선택';
      $('pick-path').textContent = [D.RACES[selectedStartRace].name, genderName(gender), line].slice(0, step).join(' › ');
      options.textContent = '';
      options.dataset.step = steps[step];
      back.hidden = step === first;
      wrap.hidden = step !== 3;
      if (lookBox) lookBox.hidden = step !== 3;
      $('pick-help').hidden = step !== 0;
      const transfer = step === first && G.transferableDemo();
      $('demo-transfer').hidden = !transfer;
      if (transfer) $('demo-transfer').textContent = '데모 기록 불러오기 · Lv'+transfer.lv+' '+D.CLASSES[transfer.cls].name;
      if (step === first) refreshContinue();
      else $('continue').hidden = true;

      if (step === 0) {
        for (const race of Object.values(D.RACES)) {
          const human = race.id === 'human';
          const home=D.HOMELANDS[race.homeTown], open=home && G.startRaceUnlocked(race.id);
          choice(race.name + (human ? '' : open ? ' · '+home.name : ' · 잠김'), open ? () => { selectedStartRace=race.id; show(1); } : null, 'art/room/race_' + race.id + '.png');
        }
      } else if (step === 1) {
        for (const id of ['male', 'female']) choice(genderName(id), () => { gender = id; show(2); });
      } else if (step === 2) {
        for (const name of Object.keys(D.WEAPON_LINES)) choice(name, () => { line = name; show(3); });
      } else {
        // v2.10f: 두 단추·콤보가 되는 무기(성 앞에서 시작)를 맨 앞에 두고 표시한다. 나머지는 옛 조작 방식.
        const weapons = D.WEAPON_LINES[line], modern = id => !!D.TWO_BUTTON.jobs[id];
        // v2.11n: 옛 방식 직업(쌍검·양손 도끼 등)은 생성 화면에서 감춘다(DATA.TWO_BUTTON.create.showLegacy로 되살림). 옛 저장은 그대로 이어 한다.
        const C = D.TWO_BUTTON.create || {};
        let order = Object.keys(weapons).sort((a,b) => modern(b)-modern(a));
        if (!C.showLegacy && order.some(modern)) order = order.filter(modern);
        // v2.11o: 기사는 시작 무기 세 가지를 따로 고른다(직업은 같은 기사, 무기는 게임 안에서도 바꾼다).
        const entries = order.flatMap(id => id==='knight' && C.knightWeapons?.length && !C.showLegacy ? C.knightWeapons.map(([kind,label]) => [id,label,kind]) : [[id, C.names?.[id] || weapons[id], null]]);
        for (const [id,label,kind] of entries) {
          const btn = choice(label, () => { startWeapon = kind; preview(id); for (const o of options.children) o.setAttribute('aria-pressed', String(o === btn)); });
          btn.dataset.cls = id; if (kind) btn.dataset.weapon = kind;
          // 글자는 그대로 두고(단추 이름으로 찾는 곳이 있다) 표시는 CSS로 붙인다.
          btn.dataset.mode = modern(id) ? '두 단추·콤보' : '옛 방식';
          if (modern(id)) btn.dataset.modern = '1';
        }
        startWeapon = entries[0][2]; preview(entries[0][0]);
        for (const o of options.children) o.setAttribute('aria-pressed', String(o === options.children[0]));
      }
      if (focus) title.focus();
    }
    back.onclick = () => show(step - 1);
    $('continue').onclick = () => { G.SFX.unlock(); start(null, true); };
    $('again').onclick = () => {
      G.saveGame();
      $('dead').classList.add('hidden');
      $('select').classList.remove('hidden');
      show(0);
    };
    $('demo-transfer').onclick = () => { if (G.loadDemoIntoFull()) showPlayer(G.S.p.cls); };
    const dialog = $('demo-sheet');
    function closeEnd() {
      dialog.close();
      $('demo-end').classList.add('hidden');
      G.S.demoPaused = false;
    }
    $('demo-new').onclick = () => { closeEnd(); $('again').click(); G.S.demoPaused = true; };
    $('demo-return').onclick = () => { closeEnd(); G.dispatch({type:'recall'}); };
    $('demo-reopen').onclick = () => ui.openDemoEnd();
    $('demo-backup').onclick = () => $('backup-open').click();
    dialog.addEventListener('cancel', e => { e.preventDefault(); closeEnd(); });
    dialog.addEventListener('keydown', e => e.stopPropagation());
    const link = $('demo-wishlist');
    link.textContent = D.DEMO.platform === 'stove' ? '★ 스토브 찜하기' : '★ 스팀 찜하기 (Wishlist)';
    if (D.DEMO.wishlistUrl) link.href = D.DEMO.wishlistUrl;
    else {
      link.setAttribute('role','button');
      link.onclick = () => { $('demo-store-status').textContent = '상점 페이지는 곧 공개됩니다.'; };
      link.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); link.click(); } };
    }
    show(0, false);
  }

  ui.openDemoEnd = () => {
    const G=window.GAME, p=G.S?.p;
    if (!G.isDemo() || !p?.demoCleared || $('demo-sheet').open) return;
    const stats=G.demoStats(), seconds=Math.floor(stats.seconds);
    const entries=[['직업',G.D.CLASSES[p.cls].name],['레벨','Lv'+p.lv],
      ['플레이 시간',Math.floor(seconds/60)+'분 '+seconds%60+'초'],['총 처치',p.kills],
      ['마신 물약',p.potsUsed+'병'],['받아넘기기',stats.parries+'회'],
      ['열기 폭발',stats.bursts+'회'],['창고 보유',G.depotPts()+'점']];
    $('demo-receipt').innerHTML=entries.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('');
    G.S.demoPaused=true;
    $('demo-store-status').textContent='';
    $('demo-end').classList.remove('hidden');
    $('demo-sheet').showModal();
    $('demo-wishlist').focus();
  };

  function start(id, load, gender, race, look, startWeapon) {
    const G = window.GAME, D = window.DATA;
    if (load) { if (!G.loadGame()) return; id = G.S.p.cls; } else {
      let guide=true;
      try { guide=localStorage.getItem(G.isDemo() ? 'rp_demo_guide_skip' : 'rp_guide_skip')!=='1'; } catch (_) {}
      const selection=!!race && !G.isDemo();
      const skipPrologue=selection && $('skip-prologue').getAttribute?.('aria-pressed')==='true';
      if (G.newGame(id, gender, {guide,race,selection,skipPrologue,look,startWeapon}) === false) return;
    }
    showPlayer(id);
  }

  function showPlayer(id) {
    resetBars();
    $('select').classList.add('hidden');
    $('dead').classList.add('hidden');
    if ($('demo-sheet').open) $('demo-sheet').close();
    $('demo-end').classList.add('hidden');
    ui.syncClass(id);
    if(GAME.viewerHorde()?.escape?.two)HordeControls.refresh(performance.now(),GAME.S.world,true);
    if(GAME.S.p.wideStart)dispatchEvent(new Event('resize'));
    if (window.GAME.isDemo() && !window.GAME.S.p.demoCleared && window.GAME.S.p.dungeons?.[window.DATA.DEMO.finaleDungeon]?.wins) {
      window.GAME.S.p.demoCleared=true;
      window.GAME.saveGame();
      ui.openDemoEnd();
    }
    lastShopSig = '';
    syncPotionIcons(0);
    ui.dirty = true;
  }

  function heroPortrait(cls, gender, act = 'idle', className = '', look = null) {
    return `<hero-portrait class="${className}" aria-hidden="true" data-cls="${cls}" data-gender="${gender === 'female' ? 'female' : 'male'}" data-act="${act}" data-look="${look ? (look.cloth|0)+','+(look.metal|0)+','+(look.shape|0) : ''}"></hero-portrait>`;
  }

  function bindBackupControls(G) {
    const dialog = $('backup-dialog'), box = $('backup-text'), status = $('backup-status');
    const mark = $('backup-mark'), file = $('backup-file');
    let pending;
    function open() {
      box.value = '';
      pending = null;
      mark.hidden = true;
      const canExport = !!(G.S || G.readSave());
      $('backup-copy').disabled = $('backup-download').disabled = !canExport;
      try { $('backup-undo').disabled = !G.hasPreviousBackup(); }
      catch (_) { $('backup-undo').disabled = true; }
      status.textContent = '코드나 파일을 불러오면 현재 진행은 되돌리기에 보관돼요.';
      G.SFX.unlock(); G.SFX.uiTap('open');
      dialog.showModal();
    }
    $('backup-start').onclick = $('backup-open').onclick = open;
    dialog.addEventListener('close', () => G.SFX.uiTap('close'));
    $('backup-close').onclick = () => dialog.close();
    dialog.addEventListener('keydown', e => e.stopPropagation());
    box.oninput = () => { pending = null; mark.hidden = true; };
    function selectCode() {
      box.focus();
      box.select();
      box.setSelectionRange(0,box.value.length);
    }
    function recorded(backup, message) {
      try { G.markBackup(backup.at); status.textContent = message; }
      catch (_) { status.textContent = message + ' 기기에 백업 시각을 기록하지 못했어요.'; }
      mark.hidden = true;
      pending = null;
    }
    mark.onclick = () => { if (pending) recorded(pending,'백업 시각을 기록했어요.'); };
    async function send(download) {
      let backup;
      try { backup = G.exportBackup(); }
      catch (err) { status.textContent = err.message; return; }
      pending = backup;
      box.value = backup.code;
      mark.hidden = true;
      try {
        if (download) {
          const url = URL.createObjectURL(new Blob([backup.code],{type:'text/plain;charset=utf-8'}));
          const link = document.createElement('a');
          link.href = url;
          link.download = '붉은물약-백업-' + backup.at + '.txt';
          dialog.appendChild(link);
          try { link.click(); } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url),60000); }
          mark.hidden = false;
          selectCode();
          status.textContent = '파일을 확인한 뒤 ‘백업 보관했어요’를 누르세요. 다운로드가 막히면 선택된 코드를 복사해 메모에 보관하세요.';
        } else {
          await navigator.clipboard.writeText(backup.code);
          if (pending === backup) recorded(backup,'복사했어요. 메모 앱에 붙여넣어 보관하세요.');
        }
      } catch (_) {
        if (pending !== backup) return;
        selectCode();
        mark.hidden = false;
        status.textContent = '코드 전체를 선택했어요. 길게 눌러 복사한 뒤 메모에 붙여넣고 ‘백업 보관했어요’를 누르세요.';
      }
    }
    $('backup-copy').onclick = () => send(false);
    $('backup-download').onclick = () => send(true);
    function restore(undo) {
      try {
        G.replaceBackup(box.value,undo);
      } catch (err) { status.textContent = err.message; return; }
      pending = null;
      dialog.close();
      G.SFX.unlock();
      if (!G.S.townScreen && !$('town').classList.contains('hidden')) ui.closeTown();
      showPlayer(G.S.p.cls);
    }
    $('backup-load').onclick = () => restore(false);
    $('backup-undo').onclick = () => restore(true);
    $('backup-file-open').onclick = () => file.click();
    file.onchange = async () => {
      const selected = file.files[0];
      file.value = '';
      if (!selected) return;
      try {
        box.value = await selected.text();
        box.oninput();
        status.textContent = '파일을 읽었어요. ‘코드 불러오기’를 눌러 이어가세요.';
      } catch (_) { status.textContent = '파일을 읽지 못했어요. .txt 파일을 다시 선택해 주세요.'; }
    };
  }

  let heroTab='equip', equipBagTab='gear', bagArmedId=null, headStamp='', kitStamp='', statStamp='';
  let heroSheetActor=null, heroSheetActorCls='', heroTabScroll={equip:0,stat:0,skill:0};
  let forgeFromHeroSheet=false, shopFromHeroSheet=false, pendingForgeTarget=null;
  let pendingStatAlloc={str:0,dex:0,vit:0,spi:0}, statFormulaKey='crit', statMsgText='', statOwnerKey='';
  const heroTabs=['equip','stat','skill'];
  function heroPaneScroller(tab) {
    if (tab==='stat') return $('stat-items');
    if (tab==='skill') return $('skill-scroller') || $('skill-book')?.querySelector?.('.hero-pane-sheet') || null;
    return $('kit-scroller') || $('kit-panel')?.querySelector?.('.hero-pane-sheet') || null;
  }
  function saveHeroPaneScroll(tab) {
    if (!heroTabs.includes(tab)) return;
    const pane=$(tab==='stat'?'stat-panel':tab==='skill'?'skill-book':'kit-panel');
    if (pane && (pane.hidden || pane.classList?.contains?.('hidden'))) return;
    const sc=heroPaneScroller(tab);
    if (sc && Number.isFinite(sc.scrollTop)) heroTabScroll[tab]=sc.scrollTop;
  }
  function restoreHeroPaneScroll(tab) {
    if (!heroTabs.includes(tab)) return;
    const sc=heroPaneScroller(tab);
    if (sc) sc.scrollTop=heroTabScroll[tab] || 0;
  }
  function ensureHeroSheetActor(p) {
    if (!p) return;
    if (heroSheetActor===p && heroSheetActorCls===p.cls) return;
    heroSheetActor=p;
    heroSheetActorCls=p.cls;
    heroTab='equip';
    equipBagTab='gear';
    gearSelection=null;
    bagArmedId=null;
    heroTabScroll={equip:0,stat:0,skill:0};
    statFormulaKey='crit';
    clearPendingStat(true);
    selectedSkill='button1';
    selectedTwoCell=HordeTrial.comboOn(p)?'basic':'b1';
    previewWeaponKind=null;
    classicSkillsOpen=false;
    skillMsgText='';
    forgeFromHeroSheet=false;
    shopFromHeroSheet=false;
    pendingForgeTarget=null;
  }
  function dismissHomeBarHint(p) {
    if (p) p._homeBarHintUntil=0;
    const el=$('home-bar-hint');
    if (el && !el.hidden) el.hidden=true;
  }
  function heroDotState(p) {
    const G=window.GAME, D=window.DATA;
    if (!p) return {equip:false,stat:false,skill:false,equipUpCount:0,statPts:0,skillPts:0};
    let equipUpCount=0;
    if (KnightGear.supported(p) && Array.isArray(p.gearBag)) {
      const kinds=KnightGear.kindsFor(p);
      const oneHandNow=KnightGear.oneHand(p.gear?.weapon?.kind);
      for (const i of p.gearBag) {
        if (!i || !kinds.includes(i.kind)) continue;
        if (i.kind==='shield' && !oneHandNow) continue;
        if (['▲','신'].includes(KnightGear.symbol(p,i))) equipUpCount++;
      }
    }
    const equip=!!(KnightGear.supported(p) && (p.prologue?.townLesson===2 || equipUpCount>0));
    const statPts=G.previewStats ? (G.previewStats(p,null).ptsTotal | 0) : (p.statPts | 0);
    const stat=statPts>0;
    const skillPts=G.ensureActorSkills ? (G.ensureActorSkills(p), p.skillPts | 0) : (p.skillPts | 0);
    const skill=D.TWO_BUTTON?.skills?.[p.cls] ? !!G.hasUpgradeableSkill?.(p) : !!(p.skillNews?.length);
    return {equip,stat,skill,equipUpCount,statPts,skillPts};
  }
  function syncHeroDots(p) {
    const dots=heroDotState(p);
    if ($('home-equip')) $('home-equip').classList.toggle('has-dot',dots.equip);
    if ($('hero-tab-equip')) $('hero-tab-equip').classList.toggle('has-dot',dots.equip);
    if ($('shop-to-equip')) $('shop-to-equip').classList.toggle('has-dot',dots.equip);
    if ($('home-stat')) $('home-stat').classList.toggle('has-dot',dots.stat);
    if ($('hero-tab-stat')) $('hero-tab-stat').classList.toggle('has-dot',dots.stat);
    if ($('home-skill')) $('home-skill').classList.toggle('has-dot',dots.skill);
    if ($('hero-tab-skill')) $('hero-tab-skill').classList.toggle('has-dot',dots.skill);
    const who=$('hud')?.querySelector?.('.who');
    if (who?.classList) who.classList.toggle('has-dot',dots.equip || dots.stat || dots.skill);
    return dots;
  }
  function canOpenForgeFromSheet(p) {
    const G=window.GAME, S=G.S, w=S?.world;
    if (!S || !p || p.dead || GAME.viewerHorde(w) || S.cave || S.tower || S.pass || S.boss || S.raid) return false;
    if (G.townUnderAttack?.() || G.isActorInCombat?.(p,w)) return false;
    const inSafeTown=S.interior?(S.region===1 && !S.homeland?.active):G.inTown?.(p.x,p.y);
    if (!inSafeTown || !G.facilityOpen?.('smithy',false)) return false;
    return canOpenTab('forge','smithy');
  }
  function canOpenShopFromSheet(p) {
    const G=window.GAME, S=G.S, w=S?.world;
    if (!S || !p || p.dead || GAME.viewerHorde(w) || S.cave || S.tower || S.pass || S.boss || S.raid) return false;
    if (G.townUnderAttack?.() || G.isActorInCombat?.(p,w)) return false;
    const inSafeTown=S.interior?(S.region===1 && !S.homeland?.active):G.inTown?.(p.x,p.y);
    if (!inSafeTown || !(G.facilityOpen?.('shop',false) || G.facilityOpen?.('stall',false))) return false;
    return canOpenTab('shop');
  }
  function formatTidyLabel(p) {
    const G=window.GAME, D=window.DATA;
    if (!p || !G.S) return '한 번에 정리 · 빨간 물약 '+G.tidyTarget()+'병까지';
    const wiz=HordeTrial.spellActor(p);
    return '한 번에 정리 · '+(G.twoSafeWeapon(p,G.S.world)
      ?(HordeTrial.comboOn(p)?'빨간 물약만 · ':'빨강 '+Math.round(100*(1-D.TWO_BUTTON.jobs[p.cls].blueShare))+'% · 파랑 '+Math.round(100*D.TWO_BUTTON.jobs[p.cls].blueShare)+'% · ')
      :wiz?'빨강 40% · 파랑 60% · '
      :G.brewStatus(p,G.S.world)?'회복약 환산 ':'빨간 물약 ')+G.tidyTarget()+'병까지';
  }
  function clearPendingStat(clearMsg=false) {
    pendingStatAlloc={str:0,dex:0,vit:0,spi:0};
    if (clearMsg) statMsgText='';
  }
  function syncPendingStat(p) {
    if (!p) return 0;
    const owner=[p.id,p.cls,p.lv].join(':');
    if (owner!==statOwnerKey) {
      statOwnerKey=owner;
      pendingStatAlloc={str:0,dex:0,vit:0,spi:0};
    }
    const pts=p.statPts | 0;
    const sum=(pendingStatAlloc.str|0)+(pendingStatAlloc.dex|0)+(pendingStatAlloc.vit|0)+(pendingStatAlloc.spi|0);
    if (sum>pts) {
      pendingStatAlloc={str:0,dex:0,vit:0,spi:0};
      return 0;
    }
    return sum;
  }
  function fmtPct(n) {
    const r=Math.round(n*10)/10;
    return Number.isInteger(r)?String(r):r.toFixed(1);
  }
  function fmtPreviewUp(diff,suffix='',decimals=0) {
    if (!(diff>0.04)) return '';
    return ' <i class="stat-up">▲+'+(decimals?diff.toFixed(decimals):fmtStatNum(diff))+suffix+'</i>';
  }
  const ORIGIN_TAGS={east:'동',west:'서',north:'북',south:'남'};
  function equipPortraitCls(p) {
    if (window.DIR8?.style==='old' && KnightGear.supported(p)) {
      const kind=p.gear?.weapon?.kind;
      if (p.cls==='knight') {
        if (kind==='spear') return 'knightP';
        if (kind==='sword') return 'knightS';
      } else if (p.cls==='crossbow') {
        if (kind==='heavybow') return 'crossbowH';
        if (kind==='handbow') return 'crossbowS';
      } else if (p.cls==='wizard') {
        if (kind==='vortexBook') return 'wizardB';
        if (kind==='stormWand') return 'wizardS';
      }
    }
    return p.cls;
  }
  function gearOptLabel(p,key) {
    if (p.cls==='wizard') {
      const w={range:'주문·기술 범위',multi:'주문 위력 단계',speed:'시전 속도',atk:'주문력'}[key];
      if (w) return w;
    } else if (p.cls==='crossbow') {
      const b={range:'타격·기술 범위',multi:'관통 수',speed:'발사 속도'}[key];
      if (b) return b;
    }
    return DATA.GEAR_OPTIONS[key]?.[0] || key;
  }
  function gearOptUnit(key) {
    return ['move','speed','block','range'].includes(key)?'%':'';
  }
  function formatGearOption(p,o) {
    return gearOptLabel(p,o.key)+' '+(o.key==='reduce'?'−':'+')+o.value+gearOptUnit(o.key);
  }
  function fmtStatNum(n) {
    return Math.abs(n-Math.round(n))<1e-6?String(Math.round(n)):Number(n.toFixed(1)).toString();
  }
  function fmtDeltaBadge(diff,suffix='',decimals=0) {
    if (diff>0.04) return '<i class="cmp-up">▲+'+(decimals?diff.toFixed(decimals):fmtStatNum(diff))+suffix+'</i>';
    if (diff<-0.04) return '<i class="cmp-down">▼'+(decimals?diff.toFixed(decimals):fmtStatNum(diff))+suffix+'</i>';
    return '<i class="cmp-eq">=</i>';
  }
  function actorGearSnapshot(actor) {
    const G=window.GAME, D=window.DATA, w=G.S?.world;
    const baseSt=G.actorBaseStats?G.actorBaseStats(actor):{
      hp:actor.c.base.hp+actor.c.grow.hp*(actor.lv-1),
      atk:actor.c.base.atk+actor.c.grow.atk*(actor.lv-1),
      def:actor.c.base.def+actor.c.grow.def*(actor.lv-1),
    };
    const stHp=baseSt.hp, stAtk=baseSt.atk, stDef=baseSt.def;
    const smLv=w?.bld?.smithy | 0;
    const smBase=(D.BUILDINGS.smithy.atk[smLv] || 0)+(smLv>=2 && actor.cross?.['smithy3r'+G.S?.region]?1:0);
    const hpBonus=KnightGear.bonus(actor,'hp');
    const maxhp=(hpBonus || actor.gearBonusHp)?stHp+hpBonus:actor.maxhp;
    const atk=stAtk+smBase+G.gearAtk(actor);
    const def=stDef+G.gearDef(actor);
    const weight=G.weight(actor);
    const carryMax=G.carryMax(actor);
    const speedPct=KnightGear.bonus(actor,'speed');
    const baseAspd=actor.aspd || actor.c.aspd || 1;
    const aspd=baseAspd*(1+speedPct/100);
    return {
      atk,def,maxhp,hpCeil:Math.ceil(maxhp),
      weight,carryMax,speedPct,aspd,
      str:G.strOf(actor),
      potion:G.potHeal('red',actor),
      siphon:KnightGear.bonus(actor,'siphon'),
      movePct:KnightGear.bonus(actor,'move'),
      rangePct:KnightGear.bonus(actor,'range'),
      multi:KnightGear.bonus(actor,'multi'),
      reduce:KnightGear.bonus(actor,'reduce'),
      block:KnightGear.bonus(actor,'block'),
      reflect:KnightGear.bonus(actor,'reflect'),
    };
  }
  function previewEquip(p,itemId) {
    const G=window.GAME;
    if (!p || !KnightGear.supported(p)) return null;
    const before=actorGearSnapshot(p);
    const wornSlot=KnightGear.slots.find(s=>p.gear[s]?.id===itemId);
    const it=wornSlot?p.gear[wornSlot]:p.gearBag.find(i=>i.id===itemId);
    if (!it) return {ok:false,reason:'장비를 선택하세요',before,after:before};
    const clone={...p,gear:{...p.gear},gearBag:[...p.gearBag],gearBonusHp:p.gearBonusHp || KnightGear.bonus(p,'hp')};
    if (wornSlot) {
      const res=KnightGear.action(clone,{op:'remove',id:itemId},G.S?.world);
      return {ok:res==='ok',worn:true,slot:wornSlot,item:it,reason:res,before,after:res==='ok'?actorGearSnapshot(clone):before};
    }
    const res=KnightGear.equip(clone,itemId);
    return {ok:res==='ok',worn:false,slot:KnightGear.slotOf(it.kind),item:it,reason:res,before,after:res==='ok'?actorGearSnapshot(clone):before};
  }
  ui.previewEquip=previewEquip;
  function renderBagItemsPane(p) {
    const G=window.GAME, D=window.DATA;
    const w=G.weight(p), maxW=G.carryMax(p), slowW=G.carrySlow(p), heavyNow=w>=slowW;
    const pct=maxW>0?Math.max(0,Math.min(100,(w/maxW)*100)):0;
    const slowPct=maxW>0?Math.max(0,Math.min(100,(slowW/maxW)*100)):90;
    const potRows=[
      ['빨간 물약',(p.inv.red|0)+'병','회복 +'+G.potHeal('red',p)],
      ['주황 물약',(p.inv.orange|0)+'병','회복 +'+G.potHeal('orange',p)],
      ...(HordeTrial.comboOn(p)?[]:[['파란 물약',(p.inv.blue|0)+'병','마나·기력']]),
      ['초록 물약',(p.inv.green|0)+'병','1단 가속'],
      ['질풍 물약',(p.inv.brave|0)+'병','2단 가속'],
    ];
    for (const k of D.CAULDRON?.special?.keys || []) {
      const n=p.inv[k] | 0;
      if (n>0) potRows.push([D.CAULDRON.special[k].name,n+'병','특수 비약']);
    }
    const matRows=[
      ['무기 주문서',(p.mats?.weapon|0)+'장','무기 강화'],
      ['방어구 주문서',(p.mats?.armor|0)+'장','방어구 강화'],
      [D.KNIGHT_GEAR.materials.east,(p.inv.east|0)+'개','동쪽 재료'],
      [D.KNIGHT_GEAR.materials.west,(p.inv.west|0)+'개','서쪽 재료'],
      [D.KNIGHT_GEAR.materials.north,(p.inv.north|0)+'개','북쪽 재료'],
      [D.KNIGHT_GEAR.materials.south,(p.inv.south|0)+'개','남쪽 재료'],
      ['점액',(p.inv.jelly|0)+'개','전리품'],
      ['송곳니',(p.inv.fang|0)+'개','전리품'],
    ];
    if ((p.arrows|0)>0) matRows.push(['화살',(p.arrows|0)+'발','원거리 탄환']);
    for (const [k,label] of [['ore','광석'],['essence','정수'],['blackIron','그을린 흑철'],['frostResin','서리 송진'],['mireAmber','연꽃 호박']]) {
      const n=G.carried?G.carried(p,k):(p.res?.[k] || p.inv?.[k] || 0);
      if (n>0) matRows.push([label,n+'개','상위 재료']);
    }
    const canVault=!!(G.canUseVault && G.S?.world && G.canUseVault(p,G.S.world));
    const canShop=canOpenShopFromSheet(p);
    const totalPots=(p.inv.red|0)+(p.inv.orange|0)+(p.inv.blue|0)+(p.inv.green|0)+(p.inv.brave|0)+
      (D.CAULDRON?.special?.keys || []).reduce((s,k)=>s+(p.inv[k]|0),0);
    const totalMats=(p.mats?.weapon|0)+(p.mats?.armor|0)+(p.inv.east|0)+(p.inv.west|0)+(p.inv.north|0)+(p.inv.south|0)+
      (p.inv.jelly|0)+(p.inv.fang|0)+(p.arrows|0)+
      ['ore','essence','blackIron','frostResin','mireAmber'].reduce((s,k)=>s+(G.carried?G.carried(p,k):(p.res?.[k]||p.inv?.[k]||0)),0);
    const shopVaultBtns=[
      canShop?'<button type="button" class="bag-vault-btn bag-shop-btn" data-kit="openShop" data-key="">🏪 물약 상점 열기 ▸</button>':'',
      canVault?'<button type="button" class="bag-vault-btn" data-kit="openVault" data-key="">개인 금고 열기 ▸</button>':'',
    ].filter(Boolean);
    const townActionsHtml=(canShop || canVault)
      ?'<div class="bag-town-actions">'+
        (canShop?'<button type="button" class="bag-tidy-btn" data-kit="tidyNow" data-key="">🧹 '+escapeGuild(formatTidyLabel(p))+'</button>':'')+
        (shopVaultBtns.length?'<div class="bag-town-links'+(shopVaultBtns.length>1?' is-pair':'')+'">'+shopVaultBtns.join('')+'</div>':'')+
      '</div>'
      :'';
    return '<section class="bag-items-pane" aria-label="소지 물약과 재료">'+
      '<div class="bag-weight-box'+(heavyNow?' is-heavy':'')+'">'+
        '<div class="bag-weight-head"><b>가방 무게 '+w.toFixed(1)+' / '+maxW+'</b><span>힘 '+G.strOf(p)+' · 감속 '+slowW+(heavyNow?' (무거움)':'')+'</span></div>'+
        '<div class="bag-weight-bar" role="meter" aria-label="가방 무게" aria-valuenow="'+w.toFixed(1)+'" aria-valuemin="0" aria-valuemax="'+maxW+'">'+
          '<i style="width:'+pct.toFixed(1)+'%"></i><u style="left:'+slowPct.toFixed(1)+'%" title="90% 감속선"></u>'+
        '</div>'+
      '</div>'+
      '<div class="bag-inv-section"><h5>물약</h5>'+
        (totalPots===0?'<p class="bag-empty-note">소지한 물약이 없습니다 · 마을 상점의 [한 번에 정리]로 채울 수 있습니다.</p>':'')+
        '<div class="bag-inv-grid">'+
          potRows.map(([name,qty,sub])=>'<div class="bag-inv-cell"><b>'+escapeGuild(name)+'</b><strong>'+qty+'</strong><small>'+sub+'</small></div>').join('')+
        '</div></div>'+
      '<div class="bag-inv-section"><h5>주문서 · 재료 · 전리품</h5>'+
        (totalMats===0?'<p class="bag-empty-note">소지한 주문서·재료가 없습니다 · 들판 거점과 던전 사냥에서 얻습니다.</p>':'')+
        '<div class="bag-inv-grid">'+
          matRows.map(([name,qty,sub])=>'<div class="bag-inv-cell"><b>'+escapeGuild(name)+'</b><strong>'+qty+'</strong><small>'+sub+'</small></div>').join('')+
        '</div></div>'+
      townActionsHtml+
    '</section>';
  }
  function renderKnightEquipSheet(p) {
    const G=window.GAME, C=DATA.KNIGHT_GEAR, bag=p.gearBag;
    const slots={weapon:'무기',shield:'방패',armor:'갑옷',belt:'허리띠'};
    const slotIcons={weapon:'⚔',shield:'🛡',armor:'🧥',belt:'⟡'};
    const twoHand=!KnightGear.oneHand(p.gear.weapon?.kind);
    const shieldRule=p.cls==='wizard'?'마법봉 전용':p.cls==='crossbow'?'손석궁 전용':'한손검 전용';
    const itemTitle=i=>{
      const org=ORIGIN_TAGS[i.origin]?`<em class="tile-origin">[${ORIGIN_TAGS[i.origin]}]</em>`:'';
      const sp=KnightGear.specialInfo?.(i);
      const dot=sp?`<span class="kit-dot" style="color:${sp.accent}">●</span> `:'';
      return org+dot+(i.star?'★':'')+'+'+i.lv+' '+KnightGear.name(i)+(i.locked?' 🔒':'');
    };
    const renderSlot=slot=>{
      const i=p.gear[slot], label=slots[slot], locked=slot==='shield' && twoHand;
      const lesson=p.prologue?.townLesson===2 && !i && (slot==='armor' || slot==='belt');
      const head='<small class="doll-slot-head">'+slotIcons[slot]+' '+(lesson?'<span class="empty-lesson">'+label+'</span>':label)+'</small>';
      let main='', sub='', border='', spCls='';
      if (locked && i) {
        main='<span class="doll-muted">등에 멤 (비활성)</span>';
        sub='<small class="doll-sub">+'+i.lv+' '+KnightGear.name(i)+'</small>';
      } else if (locked) {
        main='<span class="doll-muted">'+shieldRule+'</span>';
        sub='<small class="doll-sub">양손 무장 중</small>';
      } else if (i) {
        const stWord=slot==='weapon'?'공':'방';
        const org=ORIGIN_TAGS[i.origin]?ORIGIN_TAGS[i.origin]+' · ':'';
        const optShort=(i.options || []).map(o=>DATA.GEAR_OPTIONS[o.key][1]).join('·');
        const sp=KnightGear.specialInfo?.(i);
        border=DATA.GEAR_GRADE[i.grade]?.color || sp?.border || '';
        spCls=sp?` is-special sp-${sp.tier}`:'';
        const spNote=sp?` · ${sp.kindLabel}`:'';
        main='<b class="doll-item-name">'+itemTitle(i)+'</b>';
        sub='<small class="doll-sub">'+org+stWord+'+'+KnightGear.stat(i)+(optShort?' · '+optShort:spNote)+'</small>';
      } else {
        main='<span class="doll-empty">비어 있음</span>';
        sub='<small class="doll-sub">—</small>';
      }
      return '<button type="button" class="doll-slot doll-'+slot+spCls+'" data-kit="pick" data-slot="'+slot+'" data-key="'+escapeGuild(i?.id || '')+'" aria-pressed="'+Boolean(i && !locked && gearSelection===i.id)+'"'+(border?' style="border-color:'+border+'"':'')+(!i || locked?' disabled':'')+'>'+head+main+sub+'</button>';
    };
    const inEscape=!!GAME.viewerHorde()?.escape;
    const twoFieldLocked=!inEscape && !!window.HordeTrial?.twoActive?.(p,G.S?.world);
    const canForge=canOpenForgeFromSheet(p);
    const dots=syncHeroDots(p);
    const canCycle=!inEscape && !twoFieldLocked && bag.some(i=>KnightGear.slotOf(i.kind)==='weapon' && i.kind!==p.gear.weapon?.kind && KnightGear.weaponKinds(p).includes(i.kind));
    const curWeaponName=p.gear.weapon?KnightGear.name(p.gear.weapon):'맨손';
    const spWep=KnightGear.specialInfo?.(p.gear.weapon);
    const stanceNote=curWeaponName+(spWep?` [${spWep.kindLabel.split('·')[0]}]`:'')+(!twoHand && p.gear.shield?' + 방패':'');
    const stageStyle=spWep?` style="border-color:${spWep.border}"`:'';
    const stanceStyle=spWep?` style="border-color:${spWep.accent};color:${spWep.accent}"`:'';
    let html='<div class="kit-grid paper-doll">'+
      renderSlot('weapon')+
      '<div class="doll-stage'+(spWep?` has-special sp-${spWep.tier}`:'')+'"'+stageStyle+' aria-label="캐릭터 현재 차림">'+
        heroPortrait(equipPortraitCls(p),p.gender,'idle','doll-hero',p.look)+
        '<small class="doll-stance'+(spWep?' is-special-plate':'')+'"'+stanceStyle+'>'+(spWep?spWep.badge+' ':'')+escapeGuild(stanceNote)+'</small>'+
      '</div>'+
      renderSlot('armor')+
      renderSlot('shield')+
      renderSlot('belt')+
      '<div class="doll-reserved" role="note" aria-label="투구 슬롯 Lv15 예약"><span>🔒 투구</span><small>Lv15 예약</small></div>'+
      '<button type="button" class="doll-cycle" data-kit="cycle" data-key=""'+(canCycle?'':' disabled')+'>↻ 무기순환</button>'+
      '<div class="doll-reserved" role="note" aria-label="부적 슬롯 Lv20 예약"><span>🔒 부적</span><small>Lv20 예약</small></div>'+
    '</div>';

    html+=lookPaneHtml(p);
    html+='<div class="ash-bar">'+gearButton('autoAsh','','자동 분해: '+DATA.GEAR_ASH.modes[p.autoAsh]+' ↻',inEscape)+'<span>잿가루 '+p.gearAsh+'</span></div>';
    if (canForge) {
      html+='<button type="button" class="forge-jump-btn" data-kit="openForge" data-key="">⚒ 강화하러 가기 ▸</button>';
    }

    const wornSlot=KnightGear.slots.find(s=>p.gear[s] && p.gear[s].id===gearSelection);
    const worn=wornSlot?p.gear[wornSlot]:null;
    const it=worn || bag.find(i=>i.id===gearSelection);
    const curSnap=actorGearSnapshot(p);

    if (it) {
      const slot=wornSlot || KnightGear.slotOf(it.kind);
      const cur=worn?it:p.gear[slot];
      const stWord=slot==='weapon'?'공격':'방어';
      const itStat=KnightGear.stat(it), curStat=cur?KnightGear.stat(cur):0;
      const pv=previewEquip(p,it.id);
      const headLine=worn
        ? '<div class="cmp-row cmp-head"><b>착용 중: '+itemTitle(it)+'</b><span>'+slots[slot]+'</span></div>'
        : '<div class="cmp-row cmp-head"><b>비교: '+(cur?itemTitle(cur)+' (현재)':slots[slot]+' 없음')+' ▸ '+itemTitle(it)+'</b></div>';
      const itScore=KnightGear.score(it), curScore=cur?KnightGear.score(cur):0, scoreDelta=itScore-curScore;
      const scorePct=curScore>=10?Math.round((scoreDelta/curScore)*100):null;
      const scoreText=cur
        ? ' · 총점 '+curScore+'→'+itScore+' '+(scoreDelta>0?'<i class="cmp-up">▲+'+(scorePct!=null?scorePct+'%':scoreDelta)+'</i>':scoreDelta<0?'<i class="cmp-down">▼'+(scorePct!=null?scorePct+'%':scoreDelta)+'</i>':'<i class="cmp-eq">=</i>')
        : ' · <i class="cmp-new">신규 부위</i>';
      const mainLine=worn
        ? '<div class="cmp-row cmp-main"><span>'+stWord+' +'+itStat+' · 총점 '+itScore+(it.special && C.recipes[it.special]?' · '+escapeGuild(C.recipes[it.special][5]):'')+'</span></div>'
        : '<div class="cmp-row cmp-main"><span>'+stWord+' +'+curStat+' → +'+itStat+' '+fmtDeltaBadge(itStat-curStat)+scoreText+'</span></div>';
      const fmtOpts=obj=>(obj?.options?.length)?obj.options.map(o=>formatGearOption(p,o)).join(' · '):(obj?.special && C.recipes[obj.special]?escapeGuild(C.recipes[obj.special][5]):'옵션 없음');
      const optLine=worn
        ? '<div class="cmp-row cmp-opts"><span>옵션: '+fmtOpts(it)+'</span></div>'
        : '<div class="cmp-row cmp-opts"><span>옵션: '+(cur?fmtOpts(cur):'없음')+' → <b>'+fmtOpts(it)+'</b></span></div>';
      let finalLine='';
      if (!worn && pv?.ok) {
        const b=pv.before, a=pv.after;
        const w0=b.weight.toFixed(1), w1=a.weight.toFixed(1), m0=b.carryMax, m1=a.carryMax;
        const wDiff=Number((a.weight-b.weight).toFixed(1)), mDiff=m1-m0;
        const spareDiff=(m1-a.weight)-(m0-b.weight);
        const wCls=spareDiff>0.04?'cmp-up':spareDiff<-0.04?'cmp-down':'cmp-eq';
        const wParts=[];
        if (Math.abs(wDiff)>=0.05) wParts.push((wDiff>0?'▲+':'▼')+wDiff.toFixed(1));
        if (mDiff!==0) wParts.push('한도'+(mDiff>0?'▲+':'▼')+mDiff);
        const wBadge='<i class="'+wCls+'">'+(wParts.length?wParts.join('·'):'=')+'</i>';
        const chips=[
          '<span class="cmp-stat" data-stat="atk" data-before="'+fmtStatNum(b.atk)+'" data-after="'+fmtStatNum(a.atk)+'">공격 '+fmtStatNum(b.atk)+'→'+fmtStatNum(a.atk)+' '+fmtDeltaBadge(a.atk-b.atk)+'</span>',
          '<span class="cmp-stat" data-stat="def" data-before="'+fmtStatNum(b.def)+'" data-after="'+fmtStatNum(a.def)+'">방어 '+fmtStatNum(b.def)+'→'+fmtStatNum(a.def)+' '+fmtDeltaBadge(a.def-b.def)+'</span>',
          '<span class="cmp-stat" data-stat="maxhp" data-before="'+b.hpCeil+'" data-after="'+a.hpCeil+'">체력 '+b.hpCeil+'→'+a.hpCeil+' '+fmtDeltaBadge(a.hpCeil-b.hpCeil)+'</span>',
          '<span class="cmp-stat" data-stat="weight" data-before="'+w0+'/'+m0+'" data-after="'+w1+'/'+m1+'">무게 '+w0+'/'+m0+'→'+w1+'/'+m1+' '+wBadge+'</span>',
          '<span class="cmp-stat" data-stat="aspd" data-before="'+b.aspd.toFixed(2)+'" data-after="'+a.aspd.toFixed(2)+'">공속 '+b.aspd.toFixed(2)+'→'+a.aspd.toFixed(2)+'/초 '+fmtDeltaBadge(a.speedPct-b.speedPct,'%p')+'</span>',
        ];
        if (a.siphon!==b.siphon) chips.push('<span class="cmp-stat" data-stat="siphon">처치회복 +'+b.siphon+'→+'+a.siphon+' '+fmtDeltaBadge(a.siphon-b.siphon)+'</span>');
        if (a.potion!==b.potion) chips.push('<span class="cmp-stat" data-stat="potion">물약 +'+b.potion+'→+'+a.potion+' '+fmtDeltaBadge(a.potion-b.potion)+'</span>');
        if (a.movePct!==b.movePct) chips.push('<span class="cmp-stat" data-stat="move">이속 +'+b.movePct+'%→+'+a.movePct+'% '+fmtDeltaBadge(a.movePct-b.movePct,'%p')+'</span>');
        if (a.rangePct!==b.rangePct) chips.push('<span class="cmp-stat" data-stat="range">범위 +'+b.rangePct+'%→+'+a.rangePct+'% '+fmtDeltaBadge(a.rangePct-b.rangePct,'%p')+'</span>');
        if (a.multi!==b.multi) chips.push('<span class="cmp-stat" data-stat="multi">'+(p.cls==='wizard'?'위력단계':p.cls==='crossbow'?'관통':'다수')+' +'+b.multi+'→+'+a.multi+' '+fmtDeltaBadge(a.multi-b.multi)+'</span>');
        if (a.reduce!==b.reduce) chips.push('<span class="cmp-stat" data-stat="reduce">피해감소 −'+b.reduce+'→−'+a.reduce+' '+fmtDeltaBadge(a.reduce-b.reduce)+'</span>');
        if (a.block!==b.block) chips.push('<span class="cmp-stat" data-stat="block">막기 '+b.block+'%→'+a.block+'% '+fmtDeltaBadge(a.block-b.block,'%p')+'</span>');
        if (a.reflect!==b.reflect) chips.push('<span class="cmp-stat" data-stat="reflect">반격 +'+b.reflect+'→+'+a.reflect+' '+fmtDeltaBadge(a.reflect-b.reflect)+'</span>');
        finalLine='<div class="cmp-row cmp-final">'+chips.join('')+'</div>';
      } else if (!worn) {
        finalLine='<div class="cmp-row cmp-final">'+
          '<span class="cmp-blocked">× 착용 불가: '+escapeGuild(pv?.reason || '조건 미충족')+'</span>'+
          '<span class="cmp-stat">현재 공격 '+fmtStatNum(curSnap.atk)+'</span>'+
          '<span class="cmp-stat">방어 '+fmtStatNum(curSnap.def)+'</span>'+
          '<span class="cmp-stat">체력 '+curSnap.hpCeil+'</span>'+
        '</div>';
      } else {
        const wornChips=[
          '<span class="cmp-stat">현재 최종: 공격 '+fmtStatNum(curSnap.atk)+'</span>',
          '<span class="cmp-stat">방어 '+fmtStatNum(curSnap.def)+'</span>',
          '<span class="cmp-stat">체력 '+curSnap.hpCeil+'</span>',
          '<span class="cmp-stat">무게 '+curSnap.weight.toFixed(1)+'/'+curSnap.carryMax+'</span>',
          '<span class="cmp-stat">공속 '+curSnap.aspd.toFixed(2)+'/초</span>',
        ];
        if (pv?.ok) {
          wornChips.push(
            '<span class="cmp-stat">(해제 시 공격 '+fmtStatNum(pv.before.atk)+'→'+fmtStatNum(pv.after.atk)+'</span>',
            '<span class="cmp-stat">방어 '+fmtStatNum(pv.before.def)+'→'+fmtStatNum(pv.after.def)+')</span>'
          );
        }
        finalLine='<div class="cmp-row cmp-final">'+wornChips.join('')+'</div>';
      }
      html+='<section class="gear-compare">'+headLine+mainLine+optLine+finalLine+'</section>';

      const canRemove=!inEscape && !!worn && (bag.length+1+Number(wornSlot==='weapon' && !!p.gear.shield)<=C.capacity);
      const primaryBtn=worn
        ? gearButton('remove',it.id,'해제하기',!canRemove)
        : gearButton('equip',it.id,'장착하기',inEscape || twoFieldLocked || !pv?.ok);
      html+='<div class="kit-grid gear-actions">'+
        primaryBtn+
        gearButton('star',it.id,it.star?'★해제':'★대표',inEscape)+
        gearButton('lock',it.id,it.locked?'잠금해제':'🔒잠금',inEscape)+
        gearButton('salvage',it.id,'분해+'+KnightGear.ash(it),inEscape || !!worn || it.star || it.locked)+
        gearButton('sell',it.id,'팔기'+KnightGear.sale(it)+'G',inEscape || it.star || it.locked)+
      '</div>';
    } else {
      const emptyHint=inEscape
        ? '프롤로그 탈출 중에는 열람만 가능합니다 · 고향 마을에서 자유롭게 정비할 수 있습니다.'
        : bag.length===0
          ? '가방이 비어 있습니다 · 사냥터 정예·거점 상자·대장간 주조에서 장비를 얻습니다.'
          : twoFieldLocked
            ? '가방 칸 1번 톡 → 비교 · 장착·무기 교체는 성안·고향 안전지대에서 가능합니다.'
            : '비교할 장비를 고르세요 · 가방 칸 1번 톡 비교 · 한 번 더 톡 장착 · 0.38초 길게 눌러 🔒잠금';
      html+='<section class="gear-compare gear-compare-idle">'+
        '<div class="cmp-row cmp-head"><b>현재 최종: 공격 '+fmtStatNum(curSnap.atk)+' · 방어 '+fmtStatNum(curSnap.def)+' · 체력 '+curSnap.hpCeil+'</b></div>'+
        '<div class="cmp-row cmp-main"><span>무게 '+curSnap.weight.toFixed(1)+' / '+curSnap.carryMax+' · 공속 '+curSnap.aspd.toFixed(2)+'/초'+(curSnap.speedPct?' (+'+curSnap.speedPct+'%)':'')+'</span></div>'+
        '<div class="cmp-row cmp-opts"><span>'+emptyHint+'</span></div>'+
      '</section>';
      html+='<div class="kit-grid gear-actions">'+
        gearButton('equip','','장착하기',true)+
        gearButton('star','','★대표',true)+
        gearButton('lock','','🔒잠금',true)+
        gearButton('salvage','','분해',true)+
        gearButton('sell','','팔기',true)+
      '</div>';
    }

    const wNow=G.weight(p), maxW=G.carryMax(p);
    html+='<nav class="bag-subtabs" role="tablist" aria-label="장비 가방과 물약·재료 전환">'+
      '<button type="button" class="'+(dots.equip?'has-dot':'')+'" data-kit="bagTab" data-key="gear" aria-pressed="'+(equipBagTab==='gear')+'">🎒 장비 '+bag.length+'/'+C.capacity+'</button>'+
      '<button type="button" data-kit="bagTab" data-key="items" aria-pressed="'+(equipBagTab==='items')+'">🧪 물약·재료 ('+wNow.toFixed(1)+'/'+maxW+')</button>'+
    '</nav>';

    if (equipBagTab==='items') {
      html+=renderBagItemsPane(p);
    } else {
      html+='<div class="kit-grid bag-tiles">';
      const colors={'▲':'#50FA7B','=':'#D8DEE9','▼':'#6C7380','신':'#6BE5FF','×':'#6C7380'};
      for (let n=0;n<C.capacity;n++) {
        const i=bag[n];
        if (!i) { html+='<button type="button" class="bag-empty" data-kit="pick" data-key="" disabled><span>빈 칸</span></button>'; continue; }
        const wearableClass=KnightGear.kindsFor(p).includes(i.kind);
        const symbol=!wearableClass?'×':KnightGear.symbol(p,i);
        const sp=KnightGear.specialInfo?.(i);
        const color=DATA.GEAR_GRADE[i.grade]?.color || sp?.border || '#8a795d';
        const org=ORIGIN_TAGS[i.origin] || '';
        const optShort=!wearableClass?'타직업':sp?sp.kindLabel:(i.options || []).map(o=>DATA.GEAR_OPTIONS[o.key][1]).join('·');
        const subParts=[org,i.locked?'🔒':'',optShort].filter(Boolean).join(' ');
        html+='<button type="button" class="'+(sp?`is-special sp-${sp.tier}`:'')+'" data-kit="pick" aria-pressed="'+(gearSelection===i.id)+'" data-key="'+escapeGuild(i.id)+'" style="border-color:'+color+'">'+
          '<b>+'+i.lv+(sp?` <i class="kit-dot" style="color:${sp.accent}">●</i>`:'')+'</b>'+
          '<strong style="color:'+colors[symbol]+'">'+symbol+'</strong>'+
          '<span>'+(i.star?'★':'')+KnightGear.name(i)+'</span>'+
          '<small>'+(subParts || '기본')+'</small>'+
        '</button>';
      }
      html+='</div>';
    }
    return html;
  }
  // v2.06c 차림 색: 장비창에서 언제든 옷 색·쇠 색을 바꾼다(전투 수치와 무관, 어디서나 가능).
  let lookPaneOpen=false;
  function lookPaneHtml(p) {
    const L=DATA.HERO_LOOK; if (!L) return '';
    const cur=p.look || {cloth:0,metal:0};
    let h='<button type="button" class="look-toggle" data-kit="lookToggle" data-key="" aria-expanded="'+lookPaneOpen+'">🎨 색 바꾸기 '+(lookPaneOpen?'▴':'▾')+'</button>';
    if (!lookPaneOpen) return h;
    h+='<div class="look-pick look-pane">';
    for (const [key,label] of [['cloth','옷 색'],['metal','쇠 색'],...(L.shapeClasses.includes(p.cls)?[['shape','모양']]:[])]) {
      h+='<div class="look-row"><span>'+label+'</span>'+L[key].map((item,i)=>
        '<button type="button" class="look-swatch'+(item.swatch?'':' look-shape')+'" data-kit="look" data-key="'+key+':'+i+'" title="'+item.name+'" aria-label="'+label+' '+item.name+'" aria-pressed="'+((cur[key]|0)===i)+'"'+(item.swatch?' style="background:'+item.swatch+'"':'')+'>'+(item.swatch?'':(key==='shape' && L.shapeNames?.[p.cls]?.[i] || item.name))+'</button>').join('')+'</div>';
    }
    return h+'</div>';
  }
  function renderEquipPane(p) {
    syncHeroDots(p);
    if (KnightGear.supported(p)) return renderKnightEquipSheet(p);
    const G=window.GAME, D=window.DATA;
    const wNow=G.weight(p), maxW=G.carryMax(p);
    const canForge=canOpenForgeFromSheet(p);
    const rows=['weapon','armor'].map(slot=>{
      const g=p.gear?.[slot], GD=D.GEAR[slot], st=D.GEAR.stone[slot], mats=p.mats?.[slot] | 0;
      const bonus=slot==='weapon'?G.gearAtk(p):G.gearDef(p);
      const statLabel=slot==='weapon'?'공격':'방어';
      return '<article class="stat-card"><b>'+GD.label+' · '+(g?G.gearName(slot,g):'없음 (부서짐)')+'</b>'+
        '<strong>'+statLabel+' +'+bonus+'</strong><small>'+st.name+' '+mats+'장 보유</small></article>';
    }).join('');
    const tabs='<nav class="bag-subtabs" role="tablist" aria-label="장비 요약과 물약·재료 전환">'+
      '<button type="button" data-kit="bagTab" data-key="gear" aria-pressed="'+(equipBagTab==='gear')+'">⚔ 착용 장비</button>'+
      '<button type="button" data-kit="bagTab" data-key="items" aria-pressed="'+(equipBagTab==='items')+'">🧪 물약·재료 ('+wNow.toFixed(1)+'/'+maxW+')</button>'+
    '</nav>';
    if (equipBagTab==='items') return tabs+renderBagItemsPane(p);
    return '<div class="legacy-doll">'+
      '<div class="doll-stage">'+heroPortrait(p.cls,p.gender,'idle','doll-hero',p.look)+'<small class="doll-stance">'+escapeGuild(weaponLabel(p.cls))+'</small></div>'+
      '<div class="stat-grid">'+rows+'</div>'+
    '</div>'+
    (canForge?'<button type="button" class="forge-jump-btn" data-kit="openForge" data-key="">⚒ 강화하러 가기 ▸</button>':'')+
    tabs+'<p class="hero-pane-note">장비 강화와 재구매는 마을 대장간에서 할 수 있습니다.</p>';
  }
  function statFormulaText(p,key) {
    const bow=HordeTrial.bowActor(p);
    if (key==='hp') return '체력 = 직업 기본 + 체질×계수 + 장비 체력 (체질 110 초과분 완만 성장)';
    if (key==='mp') return bow?'화약 기력 = 기본 100 + 추가 정신×1 · 보조 마나 = 정신 비례':'마나 = 직업 기본 + 정신×계수 (파랑 물약 회복량도 정신 비례)';
    if (key==='atk') return p.cls==='wizard' || p.cls==='mage'
      ? '공격 = 주능력(정신×0.75) + 부능력(힘×0.25) + 무기·단조'
      : ['crossbow','archer','thrower'].includes(p.cls)
        ? '공격 = 주능력(민첩×0.75) + 부능력(힘×0.25) + 무기·단조'
        : '공격 = 주능력(힘×0.75) + 부능력(민첩×0.25) + 무기·단조';
    if (key==='def') return '방어 = 직업 레벨 기본 방어 + 착용 갑옷·방패·허리띠 방어';
    if (key==='weight') return '소지 한도 = 기본 무게 + 힘×0.8 + 가방·장비 보너스 (90% 이상 감속)';
    if (key==='speed') return '공격·시전 속도 = 직업 단계 속도 × 장비 공속 보너스';
    if (key==='pot') return '물약·큰기술 = 추천 대비 추가 체질 10당 물약 회복 증가 · 추가 정신당 큰기술·파랑 효율 증가';
    return '치명타 확률 = 기본 5% + 민첩×0.25%p (35% 이후 반감, 상한 50%, 피해 ×1.5 노란 숫자)';
  }
  function renderStatPane(p,force=false) {
    const G=window.GAME, D=window.DATA, S=D.STATS;
    const pendingSum=syncPendingStat(p);
    const basePv=G.previewStats(p,null);
    const pv=pendingSum>0?G.previewStats(p,pendingStatAlloc):basePv;
    const bow=HordeTrial.bowActor(p);
    const powder=bow?Math.floor(p.twoFight?.powder??basePv.powderMax):-1;
    const hpNow=Math.ceil(p.hp)+Math.max(0,pv.hpCeil-basePv.hpCeil), mpNow=Math.floor(p.mp)+Math.max(0,pv.maxmp-basePv.maxmp);
    const spWord=p.c.sprite==='mage'?'시전':'공속';
    const need=p.lv<D.MAX_LV?D.XP_NEXT[p.lv-1]:0;
    const inEscape=!!GAME.viewerHorde()?.escape;
    const inCombat=!!G.isActorInCombat?.(p,G.S?.world);
    const canAlloc=!inEscape && !!G.canAllocStats?.(p,G.S?.world);
    const canResetZone=!inEscape && !!G.canResetStats?.(p,G.S?.world);
    const spent=(basePv.curAlloc.str|0)+(basePv.curAlloc.dex|0)+(basePv.curAlloc.vit|0)+(basePv.curAlloc.spi|0);
    const resetCost=G.statResetCost?G.statResetCost(p):0;
    const autoOn=p.statAuto!==false;
    const dots=syncHeroDots(p);
    const stamp=[p.cls,p.gender,p.race,p.lv,p.xp,p.gold,Math.ceil(p.hp),basePv.hpCeil,Math.floor(p.mp),basePv.maxmp,powder,basePv.powderMax,
      p.atk,p.def,pv.weight.toFixed(1),basePv.carryMax,p.speedTier,basePv.aspd.toFixed(2),basePv.redHeal,basePv.orangeHeal,
      p.inv.red,p.inv.orange,p.inv.blue,p.kills,p.potsUsed,p.statPts,autoOn,p.freeStatReset|0,inCombat,inEscape,canResetZone,
      spent,pendingStatAlloc.str,pendingStatAlloc.dex,pendingStatAlloc.vit,pendingStatAlloc.spi,statFormulaKey,statMsgText].join('|');
    if (!force && stamp===statStamp) return;
    statStamp=stamp;

    const race=(D.RACES[p.race] || D.RACES.human).name;
    const xpText=G.isDemo() && p.lv>=D.DEMO.maxLv?'데모 최고 레벨(Lv12)':p.lv<D.MAX_LV?`${p.xp.toLocaleString()} / ${need.toLocaleString()} (${((p.xp/need)*100).toFixed(1)}%)`:'최고 레벨';
    const dotPrefix=dots.stat?'● ':'';
    const ptsBadge=pendingSum>0
      ? `남은 포인트 <strong>${dotPrefix}${basePv.ptsTotal} → ${pv.ptsLeft}점</strong>`
      : `남은 포인트 <strong>${dotPrefix}${basePv.ptsTotal}점</strong>`;

    const statRowsHtml=S.keys.map(k=>{
      const pend=pendingStatAlloc[k] | 0;
      const curVal=basePv.stats[k], nextVal=pv.stats[k];
      const autoVal=pv.autoStats[k], curInv=basePv.curAlloc[k] | 0;
      const gearPart=k==='str' && pv.gearStr?` · 장비 +${pv.gearStr}`:'';
      const invPart=pend>0?`투자 ${curInv}<i class="stat-up">+${pend}</i>`:`투자 ${curInv}`;
      const canSub=canAlloc && pend>0;
      const canAdd=canAlloc && pv.ptsLeft>0;
      return '<div class="stat-row" data-stat-row="'+k+'">'+
        '<div class="stat-row-info">'+
          '<div class="stat-row-top"><b class="stat-row-name">'+S.icons[k]+' '+S.labels[k]+' <em>'+S.codes[k]+'</em></b>'+
            '<strong class="stat-row-val">'+nextVal+(nextVal>curVal?' <i class="stat-up">▲+'+(nextVal-curVal)+'</i>':'')+'</strong></div>'+
          '<small class="stat-row-sub">기본 '+autoVal+' + '+invPart+gearPart+'</small>'+
        '</div>'+
        '<button type="button" class="stat-pm-btn" data-stat-act="sub" data-stat-key="'+k+'" aria-label="'+S.labels[k]+' 포인트 빼기"'+(canSub?'':' disabled')+'>−</button>'+
        '<button type="button" class="stat-pm-btn" data-stat-act="add" data-stat-key="'+k+'" aria-label="'+S.labels[k]+' 포인트 더하기"'+(canAdd?'':' disabled')+'>+</button>'+
      '</div>';
    }).join('');

    const resetLabel=(p.freeStatReset|0)>0 && p.lv>S.reset.freeMaxLv
      ? '↺ 초기화 (무료1회)'
      : resetCost>0?`↺ 초기화 (${resetCost}G)`:'↺ 초기화 (무료)';
    const canDoReset=canResetZone && !inCombat && spent>0 && p.gold>=resetCost;
    const canDoRec=canAlloc && (p.statPts|0)>0;
    const canDoCommit=canAlloc && pendingSum>0;
    const commitLabel=pendingSum>0?`✓ 확정 (+${pendingSum})`:'✓ 포인트 확정';

    let statusHint=inEscape
      ?'프롤로그 탈출 중에는 능력치 열람만 가능합니다.'
      :inCombat?'교전 중에는 능력치 배분과 초기화를 할 수 없습니다.':statMsgText;
    if (!statusHint) {
      if (pendingSum>0) statusHint='미리보기 중 · [✓ 확정]을 누르면 실제 능력치에 반영됩니다.';
      else if ((p.statPts|0)>0) statusHint='[⚡ 추천 배분] 한 번으로 끝내거나 [+]/[−]로 직접 찍으세요.';
      else if (p.lv>=D.MAX_LV) statusHint='최고 레벨 달성 · 모든 능력치 포인트를 배분했습니다.'+(!canResetZone && spent>0?' (초기화는 성안·고향 전용)':'');
      else if (autoOn) statusHint='남은 포인트 0점 · 자동 배분 켬 (레벨업마다 +2점이 추천 비율로 자동 투자됩니다)'+(!canResetZone && spent>0?' · 초기화는 성안·고향 전용':'');
      else statusHint='남은 포인트 0점 · 레벨업마다 자유 포인트 +2점을 얻습니다.'+(!canResetZone && spent>0?' (초기화는 성안·고향 전용)':'');
    }

    const heavyNow=pv.weight>=pv.carrySlow;
    const mpTitle=bow?'화약 기력 · 마나':'마나';
    const powNow=bow?powder+Math.max(0,pv.powderMax-basePv.powderMax):0;
    const mpVal=bow
      ? `${powNow} / ${pv.powderMax}${fmtPreviewUp(pv.powderMax-basePv.powderMax)}`
      : `${mpNow} / ${pv.maxmp}${fmtPreviewUp(pv.maxmp-basePv.maxmp)}`;
    const mpSub=bow
      ? `보조 마나 ${mpNow} / ${pv.maxmp}${fmtPreviewUp(pv.maxmp-basePv.maxmp)}`
      : `파랑 +${pv.blueCharge}${fmtPreviewUp(pv.blueCharge-basePv.blueCharge)} · ${p.inv.blue|0}병`;

    const cards=[
      ['hp','체력',`${hpNow} / ${pv.hpCeil}${fmtPreviewUp(pv.hpCeil-basePv.hpCeil)}`,
        pv.gearHp?`장비 +${pv.gearHp} · 빨강 +${pv.redHeal}/병`:`빨강 1병 회복 +${pv.redHeal}`,false],
      ['mp',mpTitle,mpVal,mpSub,false],
      ['atk','공격',`${fmtStatNum(pv.atk)}${fmtPreviewUp(pv.atk-basePv.atk,'',pv.cls!=='knight' && !Number.isInteger(pv.atk-basePv.atk)?1:0)}`,
        `기본 ${fmtStatNum(pv.stAtk)} · 장비·단조 +${fmtStatNum(Math.max(0,pv.atk-pv.stAtk))}`,false],
      ['def','방어',`${fmtStatNum(pv.def)}`,
        `기본 ${fmtStatNum(pv.stDef)} · 장비 +${fmtStatNum(pv.gearDef)}`,false],
      ['crit','치명타',`${fmtPct(pv.critRate)}%${fmtPreviewUp(pv.critRate-basePv.critRate,'%p',1)}`,
        `배율 ×${pv.critMult} · 상한 ${S.crit.max}%`,false],
      ['weight','무게',`${pv.weight.toFixed(1)} / ${pv.carryMax}${fmtPreviewUp(pv.carryMax-basePv.carryMax)}`,
        `힘 ${pv.stats.str} · 감속 ${pv.carrySlow}${heavyNow?' (무거움)':''}`,heavyNow],
      ['speed','공속',`${spWord} ${p.speedTier || 1}단`,
        `초당 ${pv.aspd.toFixed(2)}회${pv.speedPct?' · 장비 +'+pv.speedPct+'%':' · 이속 '+pv.moveSpd.toFixed(2)}`,false],
      ['pot','물약 · 큰기술',`빨강 +${pv.redHeal}${fmtPreviewUp(pv.redHeal-basePv.redHeal)} · 주황 +${pv.orangeHeal}${fmtPreviewUp(pv.orangeHeal-basePv.orangeHeal)}`,
        `큰기술 ${pv.wheelBonusPct>=0?'+':''}${fmtPct(pv.wheelBonusPct)}%${fmtPreviewUp(pv.wheelBonusPct-basePv.wheelBonusPct,'%p',1)} · 파랑 ${pv.blueBonusPct>=0?'+':''}${fmtPct(pv.blueBonusPct)}%`,false],
    ].map(([fkey,k,v,sub,warn])=>
      `<button type="button" class="stat-card${warn?' stat-warn':''}${statFormulaKey===fkey?' is-picked':''}" data-stat-formula="${fkey}" aria-pressed="${statFormulaKey===fkey}">`+
        `<small>${k}</small><strong>${v}</strong><span>${sub}</span>`+
      `</button>`
    ).join('');

    const statSc=$('stat-items'), prevStatScroll=statSc?.scrollTop;
    $('stat-items').innerHTML=
      '<div class="stat-layout">'+
        '<section class="stat-overview" aria-label="4대 기본 능력치와 배분">'+
          '<div class="stat-bio"><b>Lv.'+p.lv+' '+race+' '+p.c.name+'</b><span>'+genderName(p.gender)+' · '+weaponLabel(p.cls)+'</span><small>경험치 '+xpText+'</small></div>'+
          '<div class="stat-core-head"><b>4대 능력치</b><span class="stat-pts-badge'+(basePv.ptsTotal>0?' has-pts':'')+'">'+ptsBadge+'</span></div>'+
          '<div class="stat-toolbar">'+
            '<button type="button" class="stat-tool-btn stat-auto-btn" data-stat-act="auto" aria-pressed="'+autoOn+'">자동 배분: '+(autoOn?'켬':'끔')+'</button>'+
            '<button type="button" class="stat-tool-btn stat-rec-btn" data-stat-act="recommend"'+(canDoRec?'':' disabled')+'>⚡ 추천 배분</button>'+
          '</div>'+
          '<div class="stat-rows" role="group" aria-label="힘 민첩 체질 정신 배분">'+statRowsHtml+'</div>'+
          '<div class="stat-actions">'+
            '<button type="button" class="stat-act-btn stat-reset-btn" data-stat-act="reset"'+(canDoReset?'':' disabled')+'>'+resetLabel+'</button>'+
            '<button type="button" class="stat-act-btn stat-commit-btn'+(canDoCommit?' is-ready':'')+'" data-stat-act="commit"'+(canDoCommit?'':' disabled')+'>'+commitLabel+'</button>'+
          '</div>'+
          '<p class="stat-msg" role="status">'+escapeGuild(statusHint)+'</p>'+
        '</section>'+
        '<div class="stat-derived-col">'+
          '<section class="stat-grid" aria-label="주인공 파생 능력치">'+cards+'</section>'+
          '<p class="stat-formula-line" aria-live="polite">📐 '+escapeGuild(statFormulaText(p,statFormulaKey))+'</p>'+
          '<dl class="stat-pots">'+
            '<div><dt>빨간 물약</dt><dd>+'+pv.redHeal+'/병 · '+(p.inv.red|0)+'병</dd></div>'+
            '<div><dt>주황 물약</dt><dd>+'+pv.orangeHeal+'/병 · '+(p.inv.orange|0)+'병</dd></div>'+
            (HordeTrial.comboOn(p)?'':'<div><dt>파란 물약</dt><dd>+'+pv.blueCharge+' · '+(p.inv.blue|0)+'병</dd></div>')+
            '<div><dt>전투 기록</dt><dd>처치 '+p.kills+' · 물약 '+p.potsUsed+'병</dd></div>'+
          '</dl>'+
        '</div>'+
      '</div>';
    if (statSc && Number.isFinite(prevStatScroll)) statSc.scrollTop=prevStatScroll;
  }
  function renderHeroSheetHead(p,force=false) {
    const D=window.DATA, race=(D.RACES[p.race] || D.RACES.human).name;
    const ash=KnightGear.supported(p)?' · 잿가루 '+(p.gearAsh || 0):' · 증표 '+(p.tokens || 0);
    const stamp=[p.cls,p.gender,race,p.lv,p.gold,ash].join('|');
    if (!force && stamp===headStamp) return;
    headStamp=stamp;
    if ($('hero-sheet-portrait')) $('hero-sheet-portrait').innerHTML=heroPortrait(p.cls,p.gender,'idle','',p.look);
    if ($('hero-sheet-title')) $('hero-sheet-title').textContent=`Lv.${p.lv} ${race} ${p.c.name}`;
    if ($('hero-sheet-sub')) $('hero-sheet-sub').textContent=`${weaponLabel(p.cls)} · ${genderName(p.gender)}`;
    if ($('hero-sheet-meta')) $('hero-sheet-meta').textContent=`${p.gold.toLocaleString()}골드${ash}`;
  }
  function syncHeroSheetPanes(open,tab) {
    const map={equip:'kit-panel',stat:'stat-panel',skill:'skill-book'};
    for (const k of heroTabs) {
      const pane=$(map[k]), active=open && tab===k;
      if (pane) { pane.hidden=!active; pane.classList.toggle('hidden',!active); }
      const btn=$('hero-tab-'+k);
      if (btn) { btn.setAttribute('aria-selected',String(tab===k)); btn.classList.toggle('active',tab===k); }
    }
    const book=$('skill-book');
    if (book) book.open=!!(open && tab==='skill');
  }
  ui.closeHeroSheet=(silent=false)=>{
    clearPendingStat(true);
    bagArmedId=null;
    const dlg=$('hero-sheet');
    const wasOpen=!!dlg?.open || !$('kit-panel')?.classList.contains('hidden') || !$('stat-panel')?.classList.contains('hidden') || !$('skill-book')?.classList.contains('hidden');
    if (wasOpen) saveHeroPaneScroll(heroTab);
    syncHeroSheetPanes(false,heroTab);
    if (dlg?.open) {
      if (typeof dlg.close==='function') dlg.close();
      else { dlg.open=false; if (!silent) GAME.SFX.uiTap('close'); }
    } else if (wasOpen && !silent) GAME.SFX.uiTap('close');
  };
  ui.openHeroSheet=(tab)=>{
    const G=window.GAME;
    if (!G.S) return;
    const p=G.S.world?.localActor || G.S.p;
    if (!p || p.dead) return;
    ensureHeroSheetActor(p);
    dismissHomeBarHint(p);
    ui.closePartySheet?.(true);
    ui.closeDefenseSheet?.(true);
    if (!tab || !heroTabs.includes(tab)) tab=heroTabs.includes(heroTab)?heroTab:'equip';
    if (mapShowing) closeWorldMap();
    const dlg=$('hero-sheet'), wasOpen=!!dlg?.open, prevTab=heroTab;
    if (wasOpen) saveHeroPaneScroll(prevTab);
    heroTab=tab;
    renderHeroSheetHead(p,true);
    syncHeroDots(p);
    if (tab==='equip') {
      if (!wasOpen || prevTab!=='equip') {
        bagArmedId=null;
        if (gearSelection && KnightGear.supported(p) && ![...Object.values(p.gear),...p.gearBag].some(i=>i && i.id===gearSelection)) {
          gearSelection=null;
        }
        if ($('kit-msg')) $('kit-msg').textContent='';
      }
      kitStamp='';
      $('kit-items').innerHTML=renderEquipPane(p);
    } else if (tab==='stat') {
      if (!wasOpen || prevTab!=='stat') clearPendingStat(true);
      renderStatPane(p,true);
    } else if (tab==='skill') {
      if (!wasOpen || prevTab!=='skill') {
        skillMsgText='';
        if (KnightGear.supported(p) && previewWeaponKind && !KnightGear.weaponKinds(p).includes(previewWeaponKind)) {
          previewWeaponKind=null;
        }
        if (!TWO_CELL_KEYS.includes(selectedTwoCell)) selectedTwoCell='b1';
      }
      if (!DATA.skillOrder.includes(selectedSkill)) selectedSkill='button1';
      renderSkillBook(p,selectedSkill,true);
    }
    syncHeroSheetPanes(true,tab);
    if (tab==='skill' && typeof $('skill-book')?.showModal==='function') $('skill-book').showModal();
    if (!wasOpen) {
      G.SFX.uiTap('open');
      if (dlg) {
        if (typeof dlg.showModal==='function') dlg.showModal();
        else dlg.open=true;
      }
    } else if (prevTab!==tab) {
      G.SFX.uiTap('tab');
    }
    restoreHeroPaneScroll(tab);
  };
  function bindSkillControls(G) {
    $('kit-open').onclick=()=>ui.openHeroSheet('equip');
    $('kit-close').onclick=()=>ui.closeHeroSheet();
    const kitBox=$('kit-items');
    let kitHold=null, suppressPickClick=null;
    function clearKitHold() {
      if (kitHold?.timer!=null && typeof clearTimeout==='function') clearTimeout(kitHold.timer);
      kitHold=null;
    }
    kitBox.onpointerdown=e=>{
      suppressPickClick=null;
      clearKitHold();
      if (e.button!=null && e.button!==0) return;
      const b=e.target?.closest?.('[data-kit="pick"]');
      if (!b || b.disabled || !b.dataset.key) return;
      const id=b.dataset.key, pid=e.pointerId, sx=e.clientX || 0, sy=e.clientY || 0;
      const hold={id,pid,sx,sy,fired:false,moved:false,timer:null};
      kitHold=hold;
      if (typeof setTimeout==='function') {
        hold.timer=setTimeout(()=>{
          if (kitHold!==hold || hold.moved) return;
          const p=G.S?.world?.localActor;
          if (!p || !KnightGear.supported(p)) return;
          hold.fired=true;
          suppressPickClick=id;
          gearSelection=id;
          bagArmedId=null;
          const res=G.dispatch({type:'knightGear',actorId:p.id,op:'lock',id});
          const item=[...Object.values(p.gear),...p.gearBag].find(i=>i && i.id===id);
          if ($('kit-msg')) $('kit-msg').textContent=res==='ok'?(item?.locked?'🔒 잠금 설정':'잠금 해제'):(typeof res==='string'?res:'지금은 잠금을 바꿀 수 없습니다.');
          G.SFX?.uiTap?.('tap');
          kitStamp='';
          const sc=heroPaneScroller('equip'), prevSc=sc?.scrollTop;
          kitBox.innerHTML=renderEquipPane(p);
          if (sc && Number.isFinite(prevSc)) sc.scrollTop=prevSc;
        },380);
      }
    };
    kitBox.onpointermove=e=>{
      if (!kitHold || kitHold.fired || kitHold.moved || (e.pointerId!=null && kitHold.pid!=null && e.pointerId!==kitHold.pid)) return;
      if (Math.hypot((e.clientX || 0)-kitHold.sx,(e.clientY || 0)-kitHold.sy)>10) {
        kitHold.moved=true;
        suppressPickClick=kitHold.id;
        if (kitHold.timer!=null && typeof clearTimeout==='function') clearTimeout(kitHold.timer);
      }
    };
    kitBox.onpointerup=kitBox.onpointercancel=()=>{
      const suppressId=(kitHold?.fired || kitHold?.moved)?kitHold.id:null;
      clearKitHold();
      if (suppressId) {
        suppressPickClick=suppressId;
        if (typeof setTimeout==='function') setTimeout(()=>{ if (suppressPickClick===suppressId) suppressPickClick=null; },40);
      } else {
        suppressPickClick=null;
      }
    };
    kitBox.oncontextmenu=e=>{
      if (e.target?.closest?.('[data-kit="pick"]')) e.preventDefault?.();
    };
    kitBox.onclick=e=>{
      const b=e.target.closest?.('[data-kit]');
      if(!b) return;
      if (suppressPickClick && b.dataset.key===suppressPickClick) { suppressPickClick=null; return; }
      suppressPickClick=null;
      const p=G.S.world?.localActor || G.S.p,{kit:op,key}=b.dataset;
      if (op==='bagTab') {
        equipBagTab=key==='items'?'items':'gear';
        G.SFX?.uiTap?.('tab');
      } else if (op==='lookToggle') {
        lookPaneOpen=!lookPaneOpen;
        G.SFX?.uiTap?.('tab');
      } else if (op==='look') {
        const [k,v]=String(key).split(':'),cur=p.look || {cloth:0,metal:0};
        const next={cloth:cur.cloth|0,metal:cur.metal|0,shape:cur.shape|0};
        if (k==='cloth' || k==='metal' || k==='shape') next[k]=v|0;
        G.dispatch({type:'heroLook',actorId:p.id,cloth:next.cloth,metal:next.metal,shape:next.shape});
        G.SFX?.uiTap?.('tap');
        renderHeroSheetHead(p,true);
      } else if (op==='openForge') {
        if (canOpenForgeFromSheet(p)) {
          const pickedId=gearSelection;
          forgeFromHeroSheet=true;
          shopFromHeroSheet=false;
          if (KnightGear.supported(p)) {
            gearTab='enh';
            const cand=[...p.gearBag,...Object.values(p.gear)].find(i=>i && i.id===pickedId);
            pendingForgeTarget=cand?cand.id:null;
          }
          ui.closeHeroSheet(true);
          ui.openShop?.('forge','smithy');
        }
        return;
      } else if (op==='openShop') {
        if (canOpenShopFromSheet(p)) {
          shopFromHeroSheet=true;
          forgeFromHeroSheet=false;
          ui.closeHeroSheet(true);
          ui.openShop?.('shop');
        }
        return;
      } else if (op==='tidyNow') {
        if (canOpenShopFromSheet(p)) {
          const ok=G.dispatch({type:'tidy',actorId:p.id});
          if ($('kit-msg')) $('kit-msg').textContent=ok?(p.tidyResult || '전리품·여분 장비 정리와 물약 보충을 마쳤습니다.'):'마을 상점 근처에서만 정리할 수 있습니다.';
          G.SFX?.uiTap?.('tap');
          renderHeroSheetHead(p,true);
          syncHeroDots(p);
        }
      } else if (op==='openVault') {
        if (G.canUseVault?.(p,G.S.world)) {
          ui.closeHeroSheet(true);
          ui.syncTreasuryLedger?.(p);
          ui.openShop?.('vault','treasury');
        }
        return;
      } else if (op==='pick') {
        if (!key) return;
        const inBag=KnightGear.supported(p) && p.gearBag.some(i=>i.id===key);
        const blockedEquip=!!GAME.viewerHorde()?.escape || !!window.HordeTrial?.twoActive?.(p,G.S?.world);
        if (inBag && gearSelection===key && bagArmedId===key && !blockedEquip) {
          bagArmedId=null;
          const result=G.dispatch({type:'knightGear',actorId:p.id,op:'equip',id:key});
          if ($('kit-msg')) $('kit-msg').textContent=result==='ok'?'장착 완료':(typeof result==='string'?result:'성안·고향 안전지대에서 장착할 수 있습니다.');
          G.SFX?.uiTap?.('tap');
          renderHeroSheetHead(p,true);
        } else {
          gearSelection=key;
          bagArmedId=(inBag && !blockedEquip)?key:null;
          if ($('kit-msg')) $('kit-msg').textContent='';
          G.SFX?.uiTap?.('tap');
        }
      } else {
        bagArmedId=null;
        const result=G.dispatch({type:'knightGear',actorId:p.id,op,id:key});
        if ($('kit-msg')) {
          $('kit-msg').textContent=result==='ok'
            ?({equip:'장착 완료',remove:'해제 완료',sell:'판매 완료',salvage:'분해 완료',cycle:'무기 교체 완료',lock:'잠금 전환',star:'대표 전환',autoAsh:'자동 분해 변경'})[op] || '완료'
            :(typeof result==='string'?result:GAME.viewerHorde()?.escape?'프롤로그 탈출 중에는 열람만 가능합니다.':'성안·고향 안전지대에서 조작할 수 있습니다.');
        }
        renderHeroSheetHead(p,true);
      }
      kitStamp='';
      const sc=heroPaneScroller('equip'), prevSc=sc?.scrollTop;
      kitBox.innerHTML=renderEquipPane(p);
      if (sc && Number.isFinite(prevSc)) sc.scrollTop=prevSc;
    };
    $('skills-open').onclick=()=>ui.openHeroSheet('skill');
    const statBox=$('stat-items');
    let statHold=null, suppressStatClick=false;
    function clearStatHold() {
      if (statHold?.timer!=null && typeof clearTimeout==='function') clearTimeout(statHold.timer);
      if (statHold?.rep!=null && typeof clearInterval==='function') clearInterval(statHold.rep);
      statHold=null;
    }
    function stepPendingStat(p,key,dir) {
      if (!p || !DATA.STATS?.keys?.includes(key)) return false;
      if (!G.canAllocStats?.(p,G.S?.world)) {
        statMsgText='교전 중에는 포인트를 배분할 수 없습니다.';
        renderStatPane(p,true);
        return false;
      }
      const sum=syncPendingStat(p);
      if (dir>0) {
        if (sum>=(p.statPts|0)) return false;
        pendingStatAlloc[key]=(pendingStatAlloc[key]|0)+1;
      } else {
        if ((pendingStatAlloc[key]|0)<=0) return false;
        pendingStatAlloc[key]=(pendingStatAlloc[key]|0)-1;
      }
      statMsgText='';
      G.SFX?.uiTap?.('tap');
      renderStatPane(p,true);
      return true;
    }
    if (statBox) {
      statBox.onpointerdown=e=>{
        suppressStatClick=false;
        clearStatHold();
        if (e.button!=null && e.button!==0) return;
        const b=e.target?.closest?.('[data-stat-act="add"], [data-stat-act="sub"]');
        if (!b || b.disabled) return;
        const key=b.dataset.statKey, dir=b.dataset.statAct==='add'?1:-1;
        const hold={key,dir,pid:e.pointerId,sx:e.clientX||0,sy:e.clientY||0,fired:false,moved:false,timer:null,rep:null};
        statHold=hold;
        if (typeof setTimeout==='function') {
          hold.timer=setTimeout(()=>{
            if (statHold!==hold || hold.moved) return;
            const p=G.S?.world?.localActor || G.S?.p;
            if (!stepPendingStat(p,key,dir)) { clearStatHold(); return; }
            hold.fired=true;
            suppressStatClick=true;
            if (typeof setInterval==='function') {
              hold.rep=setInterval(()=>{
                if (statHold!==hold || hold.moved) { clearStatHold(); return; }
                const curP=G.S?.world?.localActor || G.S?.p;
                if (!stepPendingStat(curP,key,dir)) clearStatHold();
              },90);
            }
          },380);
        }
      };
      statBox.onpointermove=e=>{
        if (!statHold || statHold.moved || (e.pointerId!=null && statHold.pid!=null && e.pointerId!==statHold.pid)) return;
        if (Math.hypot((e.clientX||0)-statHold.sx,(e.clientY||0)-statHold.sy)>10) {
          statHold.moved=true;
          suppressStatClick=true;
          clearStatHold();
        }
      };
      const endStatHold=()=>{
        const suppress=!!(statHold?.fired || statHold?.moved);
        clearStatHold();
        if (suppress) {
          suppressStatClick=true;
          if (typeof setTimeout==='function') setTimeout(()=>{ suppressStatClick=false; },45);
        }
      };
      statBox.onpointerup=statBox.onpointercancel=endStatHold;
      if (typeof addEventListener==='function') {
        addEventListener('pointerup',()=>{ if (statHold) endStatHold(); });
        addEventListener('pointercancel',()=>{ if (statHold) endStatHold(); });
      }
      statBox.oncontextmenu=e=>{
        if (e.target?.closest?.('[data-stat-act]')) e.preventDefault?.();
      };
      statBox.onclick=e=>{
        if (suppressStatClick) { suppressStatClick=false; return; }
        const p=G.S?.world?.localActor || G.S?.p;
        if (!p) return;
        const fBtn=e.target?.closest?.('[data-stat-formula]');
        if (fBtn) {
          statFormulaKey=fBtn.dataset.statFormula || 'crit';
          G.SFX?.uiTap?.('tap');
          renderStatPane(p,true);
          return;
        }
        const b=e.target?.closest?.('[data-stat-act]');
        if (!b || b.disabled) return;
        const act=b.dataset.statAct, key=b.dataset.statKey;
        if (act==='add' || act==='sub') {
          stepPendingStat(p,key,act==='add'?1:-1);
          return;
        }
        if (act==='commit') {
          const sum=syncPendingStat(p);
          if (sum<=0) return;
          const add={...pendingStatAlloc};
          const ok=G.dispatch({type:'allocStats',actorId:p.id,add});
          if (ok) {
            clearPendingStat();
            statMsgText=`능력치 포인트 ${sum}점을 확정했습니다.`;
            G.SFX?.uiTap?.('tap');
          } else {
            statMsgText=G.isActorInCombat?.(p,G.S?.world)?'교전 중에는 포인트를 확정할 수 없습니다.':'포인트를 확정하지 못했습니다.';
          }
        } else if (act==='recommend') {
          clearPendingStat();
          const ok=G.dispatch({type:'allocStats',actorId:p.id,op:'recommend'});
          if (ok) {
            statMsgText='추천 배분을 한 번에 적용했습니다.';
            G.SFX?.uiTap?.('tap');
          } else {
            statMsgText=G.isActorInCombat?.(p,G.S?.world)?'교전 중에는 추천 배분을 할 수 없습니다.':'남은 포인트가 없습니다.';
          }
        } else if (act==='auto') {
          const next=!(p.statAuto!==false);
          clearPendingStat();
          G.dispatch({type:'statAuto',actorId:p.id,value:next});
          statMsgText=next?'자동 배분 켬: 레벨업 시 추천 비율로 자동 투자합니다.':'자동 배분 끔: 레벨업 시 자유 포인트를 직접 찍습니다.';
          G.SFX?.uiTap?.('tap');
        } else if (act==='reset') {
          const cost=G.statResetCost?G.statResetCost(p):0;
          const freeTicket=(p.freeStatReset|0)>0 && p.lv>DATA.STATS.reset.freeMaxLv;
          const ok=G.dispatch({type:'resetStats',actorId:p.id});
          if (ok) {
            clearPendingStat();
            statMsgText=freeTicket?'무료 재분배 1회를 사용해 초기화했습니다. (자동 배분 끔)':cost>0?`${cost}골드로 능력치를 초기화했습니다. (자동 배분 끔)`:'능력치를 무료로 초기화했습니다. (자동 배분 끔)';
            G.SFX?.uiTap?.('tap');
          } else {
            statMsgText=G.isActorInCombat?.(p,G.S?.world)?'교전 중에는 초기화할 수 없습니다.':!G.canResetStats?.(p,G.S?.world)?'초기화는 성안·고향에서만 할 수 있습니다.':p.gold<cost?`초기화 비용 ${cost}골드가 부족합니다.`:'투자한 포인트가 없습니다.';
          }
        }
        renderHeroSheetHead(p,true);
        renderStatPane(p,true);
      };
    }
    const heroSheet=$('hero-sheet');
    if (heroSheet) {
      heroSheet.addEventListener('close',()=>{
        if (heroSheet.open) return;
        syncHeroSheetPanes(false,heroTab);
        GAME.SFX.uiTap('close');
      });
      heroSheet.addEventListener('click',e=>{
        if (e.target===heroSheet) ui.closeHeroSheet();
      });
      heroSheet.addEventListener('keydown',e=>{
        if (e.key==='Escape') { e.preventDefault(); ui.closeHeroSheet(); }
        e.stopPropagation();
      });
    }
    const sheetTabs=$('hero-sheet-tabs');
    if (sheetTabs) sheetTabs.onclick=e=>{
      const tabBtn=e.target.closest?.('[data-hero-tab]');
      if (tabBtn) { ui.openHeroSheet(tabBtn.dataset.heroTab); return; }
      if (e.target.closest?.('[data-hero-close]')) ui.closeHeroSheet();
    };
    const homeBar=$('home-bar');
    if (homeBar) homeBar.onclick=e=>{
      dismissHomeBarHint(G.S?.world?.localActor || G.S?.p);
      const tabBtn=e.target.closest?.('[data-home-tab]');
      if (tabBtn) { ui.openHeroSheet(tabBtn.dataset.homeTab); return; }
      if (e.target.closest?.('[data-home-action="party"]')) { ui.openPartySheet(); return; }
      if (e.target.closest?.('[data-home-action="defense"]')) { ui.openDefenseSheet(); return; }
      if (e.target.closest?.('[data-home-action="map"]')) ui.toggleWorldMap();
    };
    bindPartySheetControls(G);
    bindDefenseSheetControls(G);
    const hud=$('hud');
    if (hud) {
      hud.addEventListener('click',e=>{
        if (e.target?.closest?.('button, #hud-actions')) return;
        ui.openHeroSheet();
      });
      const who=hud.querySelector?.('.who');
      if (who?.addEventListener) who.addEventListener('keydown',e=>{
        if (e.key==='Enter' || e.key===' ') { e.preventDefault(); e.stopPropagation(); ui.openHeroSheet(); }
      });
    }
    const twoPane=$('two-skill-pane');
    if (twoPane) {
      twoPane.onclick=e=>{
        const p=G.S?.world?.localActor || G.S?.p;
        if (!p || !DATA.TWO_BUTTON.skills[twoPaneJob(p)]) return;
        const wBtn=e.target?.closest?.('[data-two-weapon]');
        if (wBtn) {
          const kinds=KnightGear.weaponKinds(p);
          const curKind=kinds.includes(p.gear?.weapon?.kind)?p.gear.weapon.kind:kinds[0];
          const picked=wBtn.dataset.twoWeapon;
          if (kinds.includes(picked)) {
            previewWeaponKind=picked===curKind?null:picked;
            G.SFX?.uiTap?.('tap');
            renderTwoSkillPane(p,true);
          }
          return;
        }
        const cBtn=e.target?.closest?.('[data-two-cell]');
        if (cBtn) {
          const ck=cBtn.dataset.twoCell;
          if (TWO_CELL_KEYS.includes(ck)) {
            selectedTwoCell=ck;
            skillMsgText='';
            G.SFX?.uiTap?.('tap');
            renderTwoSkillPane(p,true);
          }
          return;
        }
        const aBtn=e.target?.closest?.('[data-two-act]');
        if (!aBtn || aBtn.disabled) return;
        const act=aBtn.dataset.twoAct;
        if (act==='toggleClassic') {
          classicSkillsOpen=!classicSkillsOpen;
          if ($('classic-skill-pane')) $('classic-skill-pane').hidden=!classicSkillsOpen;
          G.SFX?.uiTap?.('tab');
          renderTwoSkillPane(p,true);
          return;
        }
        if (act==='skillUp') {
          if (!DATA.SKILL_MASTERY.keys.includes(selectedTwoCell)) return;
          const parsed=DATA.SKILL_MASTERY.parseKey(selectedTwoCell);
          const skName=DATA.TWO_BUTTON.skills[twoPaneJob(p)]?.[parsed.color]?.[parsed.tier-1]?.name || '기술';
          const ok=G.dispatch({type:'skillUp',actorId:p.id,key:selectedTwoCell});
          if (ok) {
            const newRank=G.skillRankOf(p,selectedTwoCell);
            skillMsgText=`[${skName}] Lv.${newRank} 연마 완료! (남은 SP ${p.skillPts|0}점)`;
            G.SFX?.uiTap?.('tap');
          } else {
            skillMsgText=G.isActorInCombat?.(p,G.S?.world)
              ?'교전 중에는 기술을 연마할 수 없습니다.'
              :!G.canEditSkills?.(p,G.S?.world)
                ?'기술 연마는 성안·고향에서만 할 수 있습니다.'
                :(p.skillPts|0)<=0?'남은 스킬 포인트(SP)가 없습니다.':'이미 최고 단계(Lv.5)입니다.';
          }
          renderHeroSheetHead(p,true);
          renderTwoSkillPane(p,true);
          return;
        }
        if (act==='resetSkills') {
          const freeTicket=(p.freeSkillReset|0)>0;
          const cost=G.skillResetCost?G.skillResetCost(p):0;
          const ok=G.dispatch({type:'resetSkills',actorId:p.id});
          if (ok) {
            skillMsgText=freeTicket
              ?'무료 1회 혜택으로 기술 연마를 모두 초기화했습니다.'
              :`${cost}골드로 기술 연마를 모두 초기화했습니다.`;
            G.SFX?.uiTap?.('tap');
          } else {
            skillMsgText=G.isActorInCombat?.(p,G.S?.world)
              ?'교전 중에는 연마 초기화를 할 수 없습니다.'
              :!G.canEditSkills?.(p,G.S?.world)
                ?'연마 초기화는 성안·고향에서만 할 수 있습니다.'
                :p.gold<cost?`초기화 비용 ${cost}골드가 부족합니다.`:'초기화할 연마 단계가 없습니다.';
          }
          renderHeroSheetHead(p,true);
          renderTwoSkillPane(p,true);
        }
      };
    }
    $('skill-cells').onclick=e=>{
      const key=e.target.closest?.('[data-skill]')?.dataset.skill;
      if (!key) return;
      const p=G.S.p;
      G.dispatch({type:'skillRead',actorId:p.id,key});
      renderSkillBook(p,key,true);
      $('skill-cells').querySelector('[data-skill="'+key+'"]')?.focus?.();
    };
    $('s-skill2').onpointerdown=e=>{e.preventDefault(); input('skill',{slot:2});};
  }
  const TWO_CELL_KEYS=['basic','finish','potion','tapRed','tapBlue','r1','b1','r2','b2','r3','b3','fever','race'];
  const skillLabels={passive1:'패시브 1',passive2:'패시브 2',button1:'버튼 1',button2:'버튼 2',ultimate:'큰 기술'};
  let selectedSkill='button1', bookStamp='';
  let lastPaneCombo, selectedTwoCell='b1', previewWeaponKind=null, classicSkillsOpen=false, skillMsgText='', twoSkillStamp='';

  function fmtNumClean(n, digits=2) {
    const v=+Number(n).toFixed(digits);
    return String(v);
  }
  function deltaSpan(diff, unit='') {
    if (Math.abs(diff)<1e-6) return '';
    return diff>0
      ? ` <i class="stat-up">(▲+${fmtNumClean(diff)}${unit})</i>`
      : ` <i class="two-down">(▼${fmtNumClean(diff)}${unit})</i>`;
  }
  function buildTwoWeaponDiffHtml(curW, actW) {
    if (!curW || !actW) return '';
    if (curW.kind===actW.kind) {
      return `지금 낀 <b>${escapeGuild(curW.weaponName)}</b> 기준 · 빨강 ${escapeGuild(curW.red.rangeText)}·${curW.red.cap}마리 / 파랑 ${escapeGuild(curW.blue.shortRange)}·${escapeGuild(curW.blue.shortCost)}${curW.oneHand?` · 방패 피해 −${curW.shieldGuardPct}%`:' · 양손(방패 비활성)'}`;
    }
    const diffs=[];
    if (Math.abs(actW.red.damageMult-curW.red.damageMult)>1e-4) {
      diffs.push(`빨강 피해 ${escapeGuild(curW.red.shortDmg||curW.red.damagePctText)}→${escapeGuild(actW.red.shortDmg||actW.red.damagePctText)}${deltaSpan((actW.red.damageMult-curW.red.damageMult)*100,'%p')}`);
    }
    if (Math.abs(actW.red.reach-curW.red.reach)>1e-4) {
      diffs.push(`빨강 사거리 ${fmtNumClean(curW.red.reach)}→${fmtNumClean(actW.red.reach)}칸${deltaSpan(actW.red.reach-curW.red.reach,'칸')}`);
    }
    if (curW.cls==='knight' && (curW.red.lineWidth!==actW.red.lineWidth || curW.red.arc!==actW.red.arc)) {
      if (curW.red.lineWidth || actW.red.lineWidth) {
        diffs.push(`빨강 모양 ${curW.red.lineWidth?'직선':'부채 '+curW.red.arc+'°'}→${actW.red.lineWidth?'직선(폭 '+fmtNumClean(actW.red.lineWidth)+'칸)':'부채 '+actW.red.arc+'°'}`);
      } else {
        diffs.push(`베기각 ${curW.red.arc}°→${actW.red.arc}°${deltaSpan(actW.red.arc-curW.red.arc,'°')}`);
      }
    }
    if (actW.red.cap!==curW.red.cap) {
      diffs.push(`빨강 타격 ${curW.red.cap}→${actW.red.cap}마리${deltaSpan(actW.red.cap-curW.red.cap,'마리')}`);
    }
    if (Math.abs(actW.blue.damageMult-curW.blue.damageMult)>1e-4) {
      diffs.push(`파랑 피해 ${escapeGuild(curW.blue.shortDmg||curW.blue.damagePctText)}→${escapeGuild(actW.blue.shortDmg||actW.blue.damagePctText)}${deltaSpan((actW.blue.damageMult-curW.blue.damageMult)*100,'%p')}`);
    }
    if (Math.abs(actW.blue.radius-curW.blue.radius)>1e-4) {
      diffs.push(`파랑 반경 ${fmtNumClean(curW.blue.radius)}→${fmtNumClean(actW.blue.radius)}칸${deltaSpan(actW.blue.radius-curW.blue.radius,'칸')}`);
    }
    if (actW.blue.arc!==curW.blue.arc) {
      diffs.push(`파랑 각도 ${curW.blue.arc}°→${actW.blue.arc}°${deltaSpan(actW.blue.arc-curW.blue.arc,'°')}`);
    }
    if (curW.cls==='wizard' && curW.blue.selfCenter!==actW.blue.selfCenter) {
      diffs.push(`파랑 중심 ${curW.blue.selfCenter?'내 주변':'표적 적'}→${actW.blue.selfCenter?'내 주변':'표적 적'}`);
    }
    if (actW.blue.manaCost!==curW.blue.manaCost) {
      const diff=actW.blue.manaCost-curW.blue.manaCost;
      diffs.push(`마나 소모 ${curW.blue.manaCost}→${actW.blue.manaCost}${diff<0?` <i class="stat-up">(▲${Math.abs(diff)} 절감)</i>`:` <i class="two-down">(▼+${diff})</i>`}`);
    }
    if (curW.oneHand!==actW.oneHand) {
      diffs.push(actW.oneHand
        ?`한손+방패 <i class="stat-up">(▲받는 피해 −${actW.shieldGuardPct}%)</i>`
        :`양손 전환 <i class="two-down">(▼방패 −${curW.shieldGuardPct}% 비활성)</i>`);
    }
    return `비교 <b>${escapeGuild(curW.weaponName)} ▸ ${escapeGuild(actW.weaponName)}</b>: ${diffs.join(' · ')}`;
  }

  function shortBoardDesc(cls, slotKey, wep) {
    if (slotKey==='tapRed') {
      if (cls==='knight') return wep.red.lineWidth?'긴 직선 찌르기+회복':'전방 베기+부상 회복';
      if (cls==='crossbow') return wep.red.pelletDamage?'근거리 산탄+부상 회복':wep.red.rounds>1?'속사 2연발+방패':'장거리 관통+부상 회복';
      if (cls==='mage') return '무소모 지휘탄+해골 표적';
      return '무소모 마력탄+역류 충전';
    }
    if (slotKey==='tapBlue') {
      if (cls==='knight') return wep.blue.arc===360?'내 둘레 360° 광역 베기':'전방 반원 광역 휩쓸기';
      if (cls==='crossbow') return '전방 부채꼴 다발 사격';
      if (cls==='mage') return '해골 증원+군단 명령';
      return wep.blue.selfCenter?'내 주변 광역 낙뢰':'표적 중심 광역 폭발';
    }
    const table={
      knight:{r1:'공속·이속 상승 버프',b1:'둘레 후려쳐 밀침',r2:'피해 경감+가시 반격',b2:'직선 돌파+기절',r3:'화력·흡혈·밀침 면역',b3:'대지 폭발+지속 장판'},
      crossbow:{r1:'화약 충전+속사 버프',b1:'부채 산탄 밀침·둔화',r2:'관통 광선+폭발 파편',b2:'2연속 말뚝통 폭발',r3:'무소모 과열 관통광선',b3:'4연속 포격+막타 기절'},
      wizard:{r1:'마나 충전+보호막 절감',b1:'광역 역류탄+마나 회복',r2:'둔화 오라+기절 반격',b2:'3연속 줄벼락+기절',r3:'마나 완충+무소모 난사',b3:'끌어모아 대폭발+장판'},
      mage:{r1:'피해 경감+해골 치료',b1:'혼백 폭발+해골 2기',r2:'반격+해골 공격↑',b2:'백골 창 3연타+기절',r3:'해골 불사+화력↑',b3:'끌어모아 폭발+군단 가득'},
    };
    return table[cls]?.[slotKey] || '';
  }

  function buildTwoNextRankHtml(p, curSpec, nextSpec, wheelMult) {
    const c=curSpec.skill, n=nextSpec.skill, parts=[];
    const atk=Math.max(1, p.atk || 14);
    if (c.damage!=null && n.damage!==c.damage) {
      const d0=Math.max(1,Math.round(atk*c.damage*wheelMult)), d1=Math.max(1,Math.round(atk*n.damage*wheelMult));
      parts.push(`피해 ${fmtNumClean(c.damage*100)}%→${fmtNumClean(n.damage*100)}% <i class="stat-up">▲+${fmtNumClean((n.damage-c.damage)*100)}%p</i> (약 ${d0}→${d1})`);
    }
    if (c.dot!=null && n.dot!==c.dot) {
      parts.push(`장판 ${fmtNumClean(c.dot*100)}%→${fmtNumClean(n.dot*100)}% <i class="stat-up">▲+${fmtNumClean((n.dot-c.dot)*100)}%p</i>`);
    }
    if (c.reflect!=null && n.reflect!==c.reflect) {
      parts.push(`반격 ${fmtNumClean(c.reflect*100)}%→${fmtNumClean(n.reflect*100)}% <i class="stat-up">▲+${fmtNumClean((n.reflect-c.reflect)*100)}%p</i>`);
    }
    if (c.fragment!=null && n.fragment!==c.fragment) {
      parts.push(`파편 ${fmtNumClean(c.fragment*100)}%→${fmtNumClean(n.fragment*100)}% <i class="stat-up">▲+${fmtNumClean((n.fragment-c.fragment)*100)}%p</i>`);
    }
    if (c.taken!=null && n.taken!==c.taken) {
      parts.push(`피해 경감 ${fmtNumClean((1-c.taken)*100)}%→${fmtNumClean((1-n.taken)*100)}% <i class="stat-up">▲+${fmtNumClean((c.taken-n.taken)*100)}%p</i>`);
    }
    if (c.speed!=null && n.speed!==c.speed) {
      parts.push(`공속 +${Math.round((c.speed-1)*100)}%→+${Math.round((n.speed-1)*100)}% <i class="stat-up">▲+${Math.round((n.speed-c.speed)*100)}%p</i>`);
    }
    if (c.move!=null && n.move!==c.move) {
      parts.push(`이속 +${Math.round((c.move-1)*100)}%→+${Math.round((n.move-1)*100)}% <i class="stat-up">▲+${Math.round((n.move-c.move)*100)}%p</i>`);
    }
    if (c.power!=null && n.power!==c.power) {
      parts.push(`화력 ×${fmtNumClean(c.power)}→×${fmtNumClean(n.power)} <i class="stat-up">▲+${Math.round((n.power-c.power)*100)}%p</i>`);
    }
    if (c.leech!=null && n.leech!==c.leech) {
      parts.push(`흡혈 +${fmtNumClean(c.leech)}→+${fmtNumClean(n.leech)} <i class="stat-up">▲+${fmtNumClean(n.leech-c.leech)}</i>`);
    }
    if (c.interval!=null && n.interval!==c.interval) {
      parts.push(`연사 간격 ×${fmtNumClean(c.interval,3)}→×${fmtNumClean(n.interval,3)} <i class="stat-up">▲단축</i>`);
    }
    if (c.cost!=null && n.cost!==c.cost) {
      parts.push(`보호막 소모 −${Math.round((1-c.cost)*100)}%→−${Math.round((1-n.cost)*100)}% <i class="stat-up">▲+${Math.round((c.cost-n.cost)*100)}%p</i>`);
    }
    if (c.reach!=null && n.reach!==c.reach) {
      parts.push(`주문 범위 +${fmtNumClean((c.reach-1)*100)}%→+${fmtNumClean((n.reach-1)*100)}% <i class="stat-up">▲+${fmtNumClean((n.reach-c.reach)*100)}%p</i>`);
    }
    if (nextSpec.duration!==curSpec.duration) {
      parts.push(`지속 ${fmtNumClean(curSpec.duration)}→${fmtNumClean(nextSpec.duration)}초 <i class="stat-up">▲+${fmtNumClean(nextSpec.duration-curSpec.duration)}초</i>`);
    }
    if (!HordeTrial.comboOn(p) && c.resource!=null && n.resource!==c.resource) {
      parts.push(`자원 +${c.resource}→+${n.resource} <i class="stat-up">▲+${n.resource-c.resource}</i>`);
    }
    if (c.stun!=null && n.stun!==c.stun) {
      parts.push(`기절 ${fmtNumClean(c.stun)}→${fmtNumClean(n.stun)}초 <i class="stat-up">▲+${fmtNumClean(n.stun-c.stun)}초</i>`);
    }
    if (c.lastStun!=null && n.lastStun!==c.lastStun) {
      parts.push(`막타 기절 ${fmtNumClean(c.lastStun)}→${fmtNumClean(n.lastStun)}초 <i class="stat-up">▲+${fmtNumClean(n.lastStun-c.lastStun)}초</i>`);
    }
    if (nextSpec.heal!==curSpec.heal) {
      parts.push(`즉시 회복 +${curSpec.heal}→+${nextSpec.heal} <i class="stat-up">▲+${nextSpec.heal-curSpec.heal}</i>`);
    }
    return `다음 <b>Lv.${nextSpec.rank}</b>: ${parts.join(' · ')}`;
  }

  function twoPaneJob(p) {
    return (HordeTrial.comboOn(p) && DATA.TWO_BUTTON.jobs[p.cls]?.wheelJob) || p.cls;
  }

  function comboCards(p,kind,redHeal) {
    const T=DATA.TWO_BUTTON, cb=T.combo, job=T.jobs[p.cls], moves=cb[p.cls], weapon=T.basic.weapons[kind];
    const basic=moves.steps.map((s,i)=>{
      const reach=fmtNumClean(weapon.reach*s.reach), cap=weapon.cap+s.cap;
      const rounds=(weapon.rounds||1)*(s.volley||1);
      const shape=s.arc?`부채꼴 ${s.arc}°`:s.bounce?`튕김 ${T.basic.bounce}칸`:s.splash?`폭발 반경 ${s.splash.r}칸`:
        p.cls==='wizard'?'직선 마력탄':`직선 관통 ${cap}마리`;
      return `${i+1}타 ${s.name} · 피해 ×${s.mult||1} · ${shape} · 사거리 ${reach}칸`+
        (rounds>1?` · ${rounds}발 연사`:'')+(s.push?` · 밀침 ${s.push}칸`:'');
    });
    const finish=moves.finishers.flatMap((s,i)=>{
      if (i>0 && i<cb.minFinish) return [];
      const effects=[s.arc && `부채꼴 ${s.arc}°`,s.cap && `최대 ${s.cap}마리`,s.volley && `${s.volley}연발`,
        s.chain && `연쇄 ${s.chain}마리`,s.push && `밀침 ${s.push}칸`,s.stun && `기절 ${s.stun}초`,
        s.slow && `감속 ${fmtNumClean((1-s.slow[1])*100)}% ${s.slow[0]}초`,s.retreat && `후퇴 ${s.retreat}칸`,
        (s.pull||s.linePull) && `끌어모음 ${s.pull||s.linePull}칸`,s.dash && `돌진 ${s.r}칸`,
        s.lanes?.length>1 && `${s.lanes.length}줄기`].filter(Boolean);
      const mult=fmtNumClean(s.damage*(job.damage?cb.rangedFinish:1),4);
      return `${i?i+'+1':'0~'+(cb.minFinish-1)+'타'} ${s.name} · 피해 ×${mult} · ${effects.join(' · ')} · 파랑 휠 +${cb.blueGain[i]}칸`;
    });
    return {
      basic:{title:'⚔ 기본 콤보',how:'기본 단추를 이어서 누르세요. 피해 배율은 무기 기본 공격 기준입니다.',rows:basic},
      finish:{title:'💥 마무리',how:'특수 단추를 누르면 쌓은 기본 타수에 맞춰 마무리합니다.',rows:finish},
      potion:{title:'🧪 빨간 물약',how:'가운데 물약 단추를 눌러 마십니다.',rows:[
        `체력 +${Math.round(redHeal*cb.potionHeal)} · 재사용 ${cb.potionGap}초`,`자동 전투 시 체력 ${fmtNumClean(cb.autoPotion*100)}% 이하에서 마십니다.`]},
    };
  }

  function comboWheelSpec(spc) {
    const {skill,cls,color,tier}=spc, red=color==='red';
    const cells=tier*HordeTrial.twoPer({combo:true},color);
    const labels={knight:['공격·이동 속도 증가','피해 경감과 가시 반격','화력 증가와 흡혈'],
      crossbow:['연사 간격 단축','추가 관통과 폭발 파편','과열 관통 광선'],
      wizard:['주변 밀침과 보호막 강화','둔화 오라와 서리 반격','주문 범위 증가와 간격 단축'],
      mage:['피해 경감과 해골 치료','반격과 해골 공격 강화','해골 불사와 화력 증가']};
    const desc=red?(labels[cls]?.[tier-1] ?? spc.desc):cls==='wizard' && skill.resource
      ?(skill.count?`줄벼락 ${skill.count}연타로 기절`:'주변에 역류탄 폭발'):spc.desc;
    const power=spc.powerText.split(' · ').filter(part=>!/(화약|마나)/.test(part)).join(' · ');
    return {...spc,cells,desc,powerText:power,boardLine:power,
      targetsText:red && cls==='wizard' && skill.full?'자신':spc.targetsText.replace(' (빨강 무소모)',''),
      costText:`${red?'빨강':'파랑'} 휠 ${cells}칸 소모`};
  }

  function renderTwoSkillPane(p, force=false) {
    const pane=$('two-skill-pane');
    if (!pane) return;
    const G=window.GAME, D=window.DATA, T=D.TWO_BUTTON, M=D.SKILL_MASTERY;
    const combo=HordeTrial.comboOn(p), wheelJob=twoPaneJob(p);
    if (!T.skills[wheelJob]) {
      pane.hidden=true;
      pane.innerHTML='';
      return;
    }
    pane.hidden=false;
    const ranks=G.ensureActorSkills?G.ensureActorSkills(p):M.emptyRanks();
    const sp=p.skillPts | 0;
    const spentSp=M.sumSpent(ranks);
    const inEscape=!!GAME.viewerHorde()?.escape;
    const inCombat=!!G.isActorInCombat?.(p,G.S?.world);
    const canEdit=!inEscape && !!G.canEditSkills?.(p,G.S?.world);
    const resetCost=G.skillResetCost?G.skillResetCost(p):0;
    const freeTicket=(p.freeSkillReset|0)>0;
    const dots=syncHeroDots(p);
    const hasSkillDot=dots.skill;

    const kinds=KnightGear.weaponKinds(p);
    const curKind=kinds.includes(p.gear?.weapon?.kind)?p.gear.weapon.kind:kinds[0];
    const activeKind=kinds.includes(previewWeaponKind)?previewWeaponKind:curKind;
    const isPreview=activeKind!==curKind;
    if (combo!==lastPaneCombo) selectedTwoCell=combo?'basic':'b1';
    lastPaneCombo=combo;
    const wheelMult=G.spiWheelMult?G.spiWheelMult(p):1;
    const redHealActual=HordeTrial.twoRedHeal(p,G.S.world);
    const blueMult=G.spiBlueMult?G.spiBlueMult(p):1;

    const stamp=[combo,p.cls,p.race,p.lv,p.gold,Math.round((p.atk||0)*100),curKind,activeKind,selectedTwoCell,sp,freeTicket,
      ranks.r1,ranks.r2,ranks.r3,ranks.b1,ranks.b2,ranks.b3,inCombat,inEscape,canEdit,classicSkillsOpen,
      p.skillNews?.length||0,wheelMult.toFixed(4),redHealActual,blueMult.toFixed(4),skillMsgText].join('|');
    if (!force && stamp===twoSkillStamp) return;
    twoSkillStamp=stamp;

    const curWep=!combo && M.weaponBasicSpec(p.cls,curKind,redHealActual);
    const actWep=!combo && isPreview?M.weaponBasicSpec(p.cls,activeKind,redHealActual):curWep;
    const fever=M.feverSpec();
    const race=M.raceSpec(p.race);
    const atkNow=Math.max(1,p.atk || 14);

    const weaponChipsHtml=kinds.map(k=>{
      const worn=k===curKind, picked=k===activeKind;
      return `<button type="button" class="two-wep-btn${worn?' is-worn':''}${picked?' is-picked':''}" data-two-weapon="${k}" aria-pressed="${picked}">`+
        `<b>${worn?'⚔ ':''}${escapeGuild(M.weaponName(k))}</b>`+
        `<small>${worn?'착용 중':picked?'미리보기 중':'미리보기'}</small>`+
      `</button>`;
    }).join('');

    const specs={};
    for (const k of M.keys) {
      const info=M.parseKey(k);
      const spec=M.wheelSkillSpec(wheelJob,info.color,info.tier,ranks[k]||1);
      specs[k]=combo?comboWheelSpec(spec):spec;
    }

    const makeCell=(cellKey, tagHtml, name, desc, nums, extraClass='', borderStyle='')=>
      `<button type="button" class="two-cell ${extraClass}${selectedTwoCell===cellKey?' is-picked':''}" data-two-cell="${cellKey}" aria-pressed="${selectedTwoCell===cellKey}"${borderStyle?` style="${borderStyle}"`:''}>`+
        `<small class="two-cell-tag">${tagHtml}</small>`+
        `<b class="two-cell-name">${escapeGuild(name)}</b>`+
        `<em class="two-cell-desc">${escapeGuild(desc)}</em>`+
        `<span class="two-cell-nums">${escapeGuild(nums)}</span>`+
      `</button>`;

    let boardCellsHtml='';
    const cards=combo && comboCards(p,activeKind,redHealActual);
    if (combo) {
      for (const [key,card] of Object.entries(cards)) {
        boardCellsHtml+=makeCell(key,'',card.title,card.rows.join('\n'),'','combo-card');
      }
    } else {
      const redCostBoard=p.cls==='knight'
        ?`회복+${redHealActual}${actWep.oneHand?`·방패−${actWep.shieldGuardPct}%`:''}`
        :`${actWep.red.shortCost}·회복+${redHealActual}`;
      const tapRedNums=`${actWep.red.shortDmg||actWep.red.damagePctText} · ${actWep.red.rangeText} · ${actWep.red.cap}마리 · ${redCostBoard}`;
      const tapBlueNums=`${actWep.blue.shortDmg||actWep.blue.damagePctText} · ${actWep.blue.shortRange} · ${actWep.blue.cap}마리 · ${actWep.blue.shortCost}`;
      boardCellsHtml+=makeCell('tapRed',`🔴 탭 기본기${isPreview?' · 미리보기':''}`,actWep.red.name,shortBoardDesc(p.cls,'tapRed',actWep),tapRedNums,'is-basic is-red');
      boardCellsHtml+=makeCell('tapBlue',`🔵 탭 기본기${isPreview?' · 미리보기':''}`,actWep.blue.name,shortBoardDesc(p.cls,'tapBlue',actWep),tapBlueNums,'is-basic is-blue');
    }
    for (const tier of [1,2,3]) {
      for (const color of ['red','blue']) {
        const k=M.keyOf(color,tier), spc=specs[k];
        const tag=`${combo?(color==='red'?'빨강 휠 ':'파랑 휠 '):''}<i class="lap-tri" style="color:${spc.barColor}">▲</i>${tier}바퀴(${spc.cells}칸) · <strong>Lv.${spc.rank}/${spc.maxRank}</strong>`;
        boardCellsHtml+=makeCell(k,tag,spc.name,combo?spc.desc:shortBoardDesc(p.cls,k,actWep),spc.boardLine,`is-wheel is-${color}`,`--lap-color:${spc.barColor}`);
      }
    }
    if (!combo) boardCellsHtml+=makeCell('fever',`🔥 교차 4탭 (${fever.windowSec}초)`,fever.name,`합 ${fever.needLevels}바퀴(${fever.needCells}칸)+ 무소모 폭주`,
      `피해×${fever.powerMult} · 범위×${fever.rangeMult} · 전체 · ${fever.duration}초 무소모`,'is-special');
    boardCellsHtml+=makeCell('race',`⟡ ${escapeGuild(race.raceName)} 종족기`,race.name,`${race.strengthName} · 종족 특기`,
      race.boardLine,'is-special');

    // 선택 칸 상세 카드 구성
    let dTitle='', dBadge='', dDesc='', dHow='', dPower='', dRange='', dTargets='', dCost='', dNextHtml='';
    const isWheel=M.keys.includes(selectedTwoCell);
    const card=cards && cards[selectedTwoCell];
    if (card) {
      dTitle=card.title;
      dBadge=selectedTwoCell==='potion'?'회복':M.weaponName(activeKind);
      dHow=card.how;
    } else if (selectedTwoCell==='tapRed') {
      const est=Math.max(1,Math.round(atkNow*(actWep.red.powderMult||actWep.red.damageMult)));
      dTitle=`🔴 빨강 탭 · ${actWep.red.name} (${actWep.weaponName})`;
      dBadge=isPreview?'다른 무기 미리보기':'착용 무기 기본기';
      dDesc=actWep.red.desc;
      dHow=`발동: 빨강 물약 단추 짧게 탭 (${T.gap}초 간격 · 탭마다 빨강 눈금 +${T.gain}칸)`;
      dPower=`${actWep.red.damagePctText} (내 공격 ${fmtStatNum(p.atk)} 기준 약 ${est} 피해)${actWep.oneHand?` · 방패 피해 −${actWep.shieldGuardPct}%`:''}`;
      dRange=actWep.red.rangeText+(p.cls==='knight'?` (3단 마무리 ${actWep.red.finisherReach}칸)`:'');
      dTargets=actWep.red.targetsText;
      dCost=actWep.red.costText;
      dNextHtml='탭 기본기는 착용 무기에 따라 즉시 바뀌며 처음부터 최대 성능으로 열려 있습니다.';
    } else if (selectedTwoCell==='tapBlue') {
      const est=Math.max(1,Math.round(atkNow*actWep.blue.damageMult));
      const blueGainActual=Math.round(actWep.blue.bottleGain*blueMult);
      dTitle=`🔵 파랑 탭 · ${actWep.blue.name} (${actWep.weaponName})`;
      dBadge=isPreview?'다른 무기 미리보기':'착용 무기 기본기';
      dDesc=actWep.blue.desc;
      dHow=`발동: 파랑 물약 단추 짧게 탭 (${T.gap}초 간격 · 탭마다 파랑 눈금 +${T.gain}칸)`;
      dPower=!actWep.blue.damageMult?actWep.blue.damagePctText:`${actWep.blue.damagePctText} (내 공격 ${fmtStatNum(p.atk)} 기준 1마리당 약 ${est} 피해)`;
      dRange=actWep.blue.rangeText;
      dTargets=actWep.blue.targetsText;
      dCost=p.cls!=='crossbow' && p.cls!=='archer'
        ?`마나 ${actWep.blue.manaCost} 소모 (부족분 ${actWep.blue.drinkGap}+ 시 파랑 1병 자동 음용 +${blueGainActual})`
        :`자원 소모 0 (화약 빈칸 ${actWep.blue.drinkGap}+ 시 파랑 1병 자동 음용 +${blueGainActual})`;
      dNextHtml='위의 무기 단추 3개를 눌러 무기별 탭 사거리·반경·소모 차이를 비교해 보세요.';
    } else if (isWheel) {
      const spc=specs[selectedTwoCell];
      const icon=spc.color==='red'?'🔴':'🔵';
      const estHit=spc.damageMult>0?Math.max(1,Math.round(atkNow*spc.damageMult*wheelMult)):0;
      dTitle=`${icon} ${spc.tier}바퀴 · ${spc.name}`;
      dBadge=`Lv.${spc.rank} / ${spc.maxRank}`;
      dDesc=spc.desc;
      dHow=`발동: ${spc.color==='red'?'빨강':'파랑'} 눈금 ${spc.cells}칸(${spc.tier}바퀴) 채운 뒤 ${T.hold}초 길게 누르기 · ▲구슬 탭 · 위로 밀기(${T.swipe}px)`;
      dPower=spc.powerText+(estHit?` (현재 공격 기준 1타 약 ${estHit} 피해)`:'');
      dRange=spc.rangeText;
      dTargets=spc.targetsText;
      dCost=spc.costText;
      if (spc.rank<spc.maxRank) {
        const nxt=M.wheelSkillSpec(wheelJob,spc.color,spc.tier,spc.rank+1);
        dNextHtml=buildTwoNextRankHtml(p,spc,nxt,wheelMult);
      } else {
        dNextHtml='★ 최고 단계(Lv.5) 연마를 달성했습니다!';
      }
    } else if (selectedTwoCell==='fever') {
      dTitle=`🔥 ${fever.name}`;
      dBadge='교차 연타 특수기';
      dDesc=fever.desc;
      dHow=`발동: 빨강+파랑 합 ${fever.needLevels}바퀴(${fever.needCells}칸) 이상에서 ${fever.windowSec}초 안에 빨·파·빨·파 수동 교차 탭`;
      dPower=fever.powerText;
      dRange=fever.rangeText;
      dTargets=fever.targetsText;
      dCost=fever.costText;
      dNextHtml='피버는 전 직업 공통으로 처음부터 열려 있습니다.';
    } else {
      dTitle=`⟡ ${race.raceName} 종족기 · ${race.name}`;
      dBadge='종족 고유 기술';
      dDesc=race.desc;
      dHow=`강점 [${race.strengthName}]: ${race.strengthText}`;
      dPower=race.desc;
      dRange=`약점 [${race.weaknessName}]: ${race.weaknessText}`;
      dTargets='종족 고유 조건 충족 시 자동 발동';
      dCost=combo?'추가 소모 없음':'추가 마나·스킬 포인트 소모 없음';
      dNextHtml='종족 기술은 선택한 종족에 따라 처음부터 열려 있습니다.';
    }

    const curWheel=isWheel?specs[selectedTwoCell]:null;
    const canUp=!!(curWheel && curWheel.rank<M.maxRank && canEdit && sp>0);
    const upLabel=!curWheel
      ?'1~3바퀴 기술 선택 시 연마'
      :curWheel.rank>=M.maxRank
        ?'✓ Lv.5 최고 단계 달성'
        :`✨ Lv.${curWheel.rank+1} 연마 (SP 1점)`;
    const resetLabel=freeTicket?'↺ 초기화 (무료1회)':`↺ 초기화 (${resetCost}G)`;
    const canReset=canEdit && spentSp>0 && p.gold>=resetCost;

    const allMax=M.keys.every(k=>(ranks[k]||1)>=M.maxRank);
    let hint=inEscape
      ?'프롤로그 탈출 중에는 기술 열람과 무기 미리보기만 가능합니다.'
      :inCombat?'교전 중에는 기술을 연마하거나 초기화할 수 없습니다.':skillMsgText;
    if (!hint) {
      if (allMax) hint='모든 바퀴 기술을 최고 단계(Lv.5)까지 연마했습니다!';
      else if (sp>0 && canEdit) hint=curWheel && curWheel.rank<M.maxRank
        ?`남은 SP ${sp}점 · [${curWheel.name}] 기술을 Lv.${curWheel.rank+1}(으)로 연마할 수 있습니다.`
        :`남은 SP ${sp}점 · 연마할 1~3바퀴 기술을 고른 뒤 [✨ 연마]를 누르세요.`;
      else if (sp>0 && !canEdit) hint=`남은 SP ${sp}점 · 기술 연마와 초기화는 성안·고향(비전투)에서만 할 수 있습니다.`;
      else if (p.lv>=D.MAX_LV) hint='남은 SP 0점 · 모든 스킬 포인트를 배분했습니다.'+(!canEdit?' (초기화는 성안·고향 전용)':' [↺ 초기화]로 재분배할 수 있습니다.');
      else hint='남은 SP 0점 · 두 단추 기술은 모두 열려 있으며 Lv3부터 2레벨마다 SP +1점을 얻습니다.'+(!canEdit?' (연마는 성안·고향 전용)':'');
    }

    const classicBtnLabel=(classicSkillsOpen?'📜 고전·동료 기술 접기 ▴':'📜 고전·동료 기술 보기 ▾')+(p.skillNews?.length?' · 새':'');
    const skillSc=heroPaneScroller('skill'), prevSkillScroll=skillSc?.scrollTop;

    pane.innerHTML=
      '<div class="two-skill-layout'+(combo?' combo-pane':'')+'">'+
        '<section class="two-skill-left" aria-label="두 단추 기술 조감판과 무기 비교">'+
          '<div class="two-skill-top">'+
            '<div class="two-skill-head">'+
              '<b>Lv.'+p.lv+' '+escapeGuild(p.c.name)+' 두 단추 기술</b>'+
              '<span class="stat-pts-badge'+(hasSkillDot?' has-pts':'')+'">스킬 포인트(SP) <strong>'+(hasSkillDot?'● ':'')+sp+'점</strong></span>'+
            '</div>'+
            '<div class="two-weapon-tabs" role="group" aria-label="무기별 공격 미리보기">'+weaponChipsHtml+'</div>'+
            (combo?'':'<p class="two-weapon-diff">'+buildTwoWeaponDiffHtml(curWep,actWep)+'</p>')+
          '</div>'+
          '<div class="two-skill-board" role="group" aria-label="빨강 파랑 두 단추 기술 목록">'+
            (combo?'':'<div class="two-col-head is-red">🔴 빨강 물약 단추</div>'+
            '<div class="two-col-head is-blue">🔵 파랑 물약 단추</div>')+
            boardCellsHtml+
          '</div>'+
        '</section>'+
        '<section class="two-skill-right" aria-label="선택 기술 상세와 연마">'+
          '<article class="two-skill-detail">'+
            '<header class="two-detail-head"><b>'+escapeGuild(dTitle)+'</b><span class="two-rank-pill'+(curWheel?.rank===M.maxRank?' is-max':'')+'">'+escapeGuild(dBadge)+'</span></header>'+
            (card?'<p class="two-detail-how">'+escapeGuild(dHow)+'</p><ul class="combo-rows">'+card.rows.map(row=>'<li>'+escapeGuild(row)+'</li>').join('')+'</ul>':
            '<p class="two-detail-desc">'+escapeGuild(dDesc)+'</p>'+
            '<p class="two-detail-how">'+escapeGuild(dHow)+'</p>'+
            '<dl class="two-detail-specs">'+
              '<div><dt>위력·효과</dt><dd>'+escapeGuild(dPower)+'</dd></div>'+
              '<div><dt>범위·지속</dt><dd>'+escapeGuild(dRange)+'</dd></div>'+
              '<div><dt>타격 수</dt><dd>'+escapeGuild(dTargets)+'</dd></div>'+
              '<div><dt>소모·회복</dt><dd>'+escapeGuild(dCost)+'</dd></div>'+
            '</dl>'+
            '<p class="two-next-line">'+dNextHtml+'</p>')+
          '</article>'+
          '<div class="two-skill-actions">'+
            '<button type="button" class="stat-act-btn two-up-btn'+(canUp?' is-ready':'')+'" data-two-act="skillUp"'+(canUp?'':' disabled')+'>'+escapeGuild(upLabel)+'</button>'+
            '<button type="button" class="stat-act-btn two-reset-btn" data-two-act="resetSkills"'+(canReset?'':' disabled')+'>'+escapeGuild(resetLabel)+'</button>'+
          '</div>'+
          '<p class="stat-msg two-skill-msg" role="status">'+escapeGuild(hint)+'</p>'+
          '<button type="button" class="stat-tool-btn two-classic-btn" data-two-act="toggleClassic" aria-expanded="'+classicSkillsOpen+'">'+escapeGuild(classicBtnLabel)+'</button>'+
        '</section>'+
      '</div>';
    if (skillSc && Number.isFinite(prevSkillScroll)) skillSc.scrollTop=prevSkillScroll;
  }

  function renderSkillBook(p,key,force=false) {
    syncHeroDots(p);
    const hasTwo=!!DATA.TWO_BUTTON.skills[twoPaneJob(p)];
    const classicPane=$('classic-skill-pane');
    if (classicPane) classicPane.hidden=hasTwo && !classicSkillsOpen;
    if (hasTwo) renderTwoSkillPane(p,force);
    else if ($('two-skill-pane')) { $('two-skill-pane').hidden=true; $('two-skill-pane').innerHTML=''; }

    const slots=DATA.skills[p.cls].slots;
    const rage=p.cls==='knight' && key==='passive2' ? DATA.rage(p.hp/p.maxhp).toFixed(2) : '';
    const stamp=[p.cls,p.gender,p.lv,p.def,key,p.skillNews,p.skillCharge,p.tech.catalyst,rage,p.haul?.steamReserve,hasTwo].join('|');
    selectedSkill=key;
    if (!force && stamp===bookStamp) return;
    bookStamp=stamp;
    $('skill-portrait').innerHTML=heroPortrait(p.cls,p.gender);
    $('skills-title').textContent=(hasTwo?'고전·동료 기술 · ':'')+p.c.name+' 스킬 · '+weaponLabel(p.cls)+' · '+genderName(p.gender)+' · Lv'+p.lv+' · 방어 '+p.def;
    $('skill-cells').innerHTML=DATA.skillOrder.map(id=>{
      const s=slots[id], open=DATA.skillOpen(p.cls,id,p.lv);
      let state=s.implemented ? 'Lv'+s.level+(open?'':'에 열림') : '—';
      if (open && id==='ultimate') state=p.skillCharge>=s.need?'준비됨':p.skillCharge+' / '+s.need;
      if (open && id==='passive2' && p.tech.catalyst) state='준비됨';
      return '<button type="button" data-skill="'+id+'" aria-pressed="'+(key===id)+'" class="'+(open?'open':'locked')+
        '"><small>'+skillLabels[id]+'</small><b>'+s.name+'</b><span>'+state+
        (p.skillNews?.includes(id)?' · 새':'')+'</span></button>';
    }).join('');
    const s=slots[key], meta=[...s.tags];
    if (p.cls==='peddler' && key==='button1') {
      const {limit,steamPerBottle}=DATA.BOSS_BREW;
      const ready=Math.floor((p.haul.steamReserve || 0)/steamPerBottle);
      meta.push(`사냥 중 붉은 김 ${steamPerBottle}회마다 비상약 1병. 보스 입장 때 가방의 회복약을 ${limit}병까지 채운다. 솥에 모인 비상약 ${ready}병.`);
    }
    if (key.startsWith('passive') && s.tags.includes('평타')) {
      meta.push('평타 1마리 · 주기 강타는 추가 최대 '+DATA.TARGETS.periodicExtra+'마리에 '+DATA.TARGETS.periodicShare*100+'% 피해');
    } else if (s.tags.some(tag=>['광역','직선','부채꼴','연쇄'].includes(tag)) && !key.startsWith('passive')) {
      meta.push('추가 최대 '+DATA.TARGETS.skillExtra+'마리');
    }
    if (rage) meta.push('현재 ×'+rage);
    if (s.need) meta.push(s.chargeUnit+' '+s.need+(p.cls==='berserker'?'점':'회'));
    if (p.cls==='wizard' && key==='passive2') meta.push('+'+Math.round(s.bonus*100)+'%');
    if (s.cd) meta.push(s.cd+'초');
    if (s.mp) meta.push('마나 '+s.mp);
    if (s.stamina) meta.push('기력 '+s.stamina);
    $('skill-detail').textContent=[s.text,...meta].join(' · ');
    const allyBox=$('ally-skill-summary');
    if (allyBox) {
      const mem=DATA.skills[p.cls]?.member;
      const an=DATA.HORDE?.allySkillNames;
      allyBox.innerHTML=
        (mem?`<p><b>길드 동행 (${escapeGuild(p.c.name)})</b>: ${escapeGuild(mem.basic)} · 영웅 특기 [${escapeGuild(mem.heroName)}] ${escapeGuild(mem.heroText)}</p>`:'')+
        (an?`<p><b>들판 파티 동료 기술</b>: 궁수 [${escapeGuild(an.rain)}] · 원소법사 [${escapeGuild(an.ice)} · ${escapeGuild(an.meteor)}] · 방패병 전열 호위 · 약사 응급 회복</p>`:'');
    }
  }
  ui.openSkillBook=()=>ui.openHeroSheet('skill');
  function syncSecondSkill(el,p) {
    const sk=DATA.skills[p.cls].slots.button2, ult=DATA.skills[p.cls].slots.ultimate;
    const open=DATA.skillOpen(p.cls,'button2',p.lv), ready=DATA.skillOpen(p.cls,'ultimate',p.lv) && p.skillCharge>=ult.need;
    el.disabled=!open;
    const charging=DATA.skillOpen(p.cls,'ultimate',p.lv);
    el.classList.toggle('skill-ready',ready);
    el.classList.toggle('skill-charging',charging);
    el.style.setProperty('--charge',(charging ? 100*p.skillCharge/ult.need : 0)+'%');
    el.style.setProperty('--cd',(open ? 100*p.skill2Cd/sk.cd : 0)+'%');
    el.querySelector('em').textContent=sk.name;
    el.querySelector('small').textContent=!sk.implemented?'—':!open?'🔒 Lv'+sk.level:
      p.skill2Cd>0?p.skill2Cd.toFixed(1):ready?'준비됨':'X';
    el.title=ready ? ult.name+' 준비됨' : sk.text;
    if (ready && p.skill2Cd>0) el.querySelector('em').textContent='준비됨';
    el.setAttribute('aria-label',sk.name+' · '+el.querySelector('small').textContent+(ready?' · '+ult.name+' 준비됨':''));
  }
  ui.syncSecondSkill=syncSecondSkill;

  ui.syncClass = id => {
    DIR8.prepareHero(id, GAME.S.p.gender);
    const c = window.DATA.CLASSES[id];
    $('cls-name').dataset.spSig = '';
    lastSpeedTierShown = 0;
    $('cls-name').textContent = c.name;
    const first=DATA.skills[id].slots.button1;
    $('s-skill').querySelector('em').textContent = first.name;
    $('s-gather').style.display = id === 'mage' ? '' : 'none';
    $('st-row').style.display = c.skill.stamina ? '' : 'none';
    $('arrow-row').style.display = id === 'archer' ? '' : 'none';
    $('s-skill').classList.toggle('passive', !first.implemented);
    $('s-skill').hidden = !first.implemented;
    $('s-skill').title = first.text;
    ui.dirty = true;
  };
  ui.start = start;
  ui.showPlayer = id => showPlayer(id);   // v2.22 길드 본부가 새 모험가를 띄울 때

  // 이어하기 버튼 (저장이 있을 때만 — RPG 픽셀 배너 + 캐릭터 초상화 + 단계 배지)
  function refreshContinue() {
    const G = window.GAME, D = window.DATA, d = G.readSave();
    const b = $('continue');
    b.hidden = !d;
    if (!d) return;
    const c = D.CLASSES[d.cls];
    const region = D.worldRegion(d.regionId ?? d.region);
    const home=d.homeland?.active && D.HOMELANDS[d.homeland.id];
    const stName = home ? home.name : region && region.id !== 'basin' ? region.name : (D.STAGES[(d.stage || 1) - 1].name + (d.hard ? ' · 어려움' : ''));
    const sp = G.speedTier ? G.speedTier(d.cls, d.lv || 1) : { tier: 1 };
    const spWord = c.sprite === 'mage' ? '시전' : '공속';
    const portrait = heroPortrait(d.cls,d.gender);
    b.innerHTML = `<span class="cont-thumb">${portrait}</span>
      <span class="cont-body">
        <span class="cont-top">
          <span class="cont-kicker">▶ 이어하기</span>
          <strong class="cont-cls">${c.name}</strong>
          <span>${raceOf(d).name} ${genderName(d.gender)} · ${weaponLabel(d.cls)}</span>
          <span class="cont-lv">Lv ${d.lv}</span>
          <span class="speed-pill t${sp.tier}">${spWord} ${sp.tier}단</span>
        </span>
        <span class="cont-meta">
          <span class="cont-chip gold"><img src="${iconUrls.ic_gold || ''}" alt="">${(d.gold || 0).toLocaleString()}골드</span>
          <span class="cont-chip stage${d.region === 2 ? ' r2' : d.hard ? ' hard' : d.stage > 1 ? ' s2' : ''}">${stName}</span>
        </span>
      </span>
      <span class="cont-go">출발 ▸</span>`;
  }

  // 공속 단계 상승 시 HUD 배지 반짝 튀어오름
  let lastSpeedTierShown = 0;
  ui.pulseSpeed = (tier) => {
    const el = $('cls-name');
    const pill = el && el.querySelector('.speed-pill');
    if (pill) triggerAnim(pill, 'speed-pop');
    lastSpeedTierShown = tier || 1;
  };

  // 물약 슬롯 눌림 + 색깔 반짝 + 남은 개수 튀어오름
  ui.flashSlot = (kind) => {
    const el = $('s-' + kind);
    if (!el) return;
    triggerAnim(el, 'flash');
    const num = $('n-' + kind);
    if (num) triggerAnim(num, 'pop');
  };

  // 물약 회복 시 체력바/마나바 차오름 반짝임 (빨강/주황/파랑 각 색으로)
  ui.pulseBar = (barId, potKind) => {
    const el = $(barId);
    if (!el) return;
    el.classList.remove('heal-red', 'heal-orange', 'heal-blue');
    void el.offsetWidth;
    el.classList.add('heal-' + (potKind || 'red'));
  };

  ui.hideDead = () => $('dead').classList.add('hidden');   // v2.21 자동 사냥이 깨어날 때
  ui.showDead = () => {
    const p = GAME.S.p;
    $('dead-portrait').innerHTML = heroPortrait(p.cls,p.gender,'die');
    $('dead').classList.remove('hidden');
  };
  // v0.21 마을 NPC 말 걸기: 상점 창을 해당 탭으로 / 스테이지 창 열기
  const lootNames = { gold: '골드', jelly: '점액', fang: '송곳니', weapon: '무기 주문서', armor: '방어구 주문서' };
  function renderLedger() {
    const G = window.GAME, p = G.S.world.localActor, panel = $('treasury-ledger');
    if (panel.classList.contains('hidden')) return;
    if (p.dead || !G.canUseVault(p,G.S.world)) {
      panel.classList.add('hidden');
      return;
    }
    ui.syncTreasuryLedger(p);
  }
  ui.syncTreasuryLedger = p => {
    const loot = GAME.guildOf(p).loot;
    $('ledger-gold').textContent = p.gold + ' G';
    $('ledger-loot').textContent = Object.keys(lootNames).filter(k => loot[k])
      .map(k => lootNames[k] + ' ' + loot[k]).join(' · ') || '없음';
    $('ledger-debt').textContent = (p.wallDebt || 0) + ' G';
  }
  ui.openTreasury = () => {
    GAME.SFX.uiTap('open');
    $('treasury-ledger').classList.remove('hidden');
    renderLedger();
    $('ledger-close').focus();
  };
  ui.openShop = (tab, building, page) => {
    if (tab==='forge') { gearTab='enh'; craftMode='make'; armedEquippedId=null; forgeBanner=null; lastBrokenBagKind=null; enhTarget=pendingForgeTarget; if (pendingForgeTarget) temperTarget=pendingForgeTarget; pendingForgeTarget=null; }
    else forgeFromHeroSheet=false;
    if (tab!=='shop') shopFromHeroSheet=false;
    const G = window.GAME, el = $('shop');
    if (tab==='camp' && G.S?.homeland?.active && !G.S.homeland.done)
      tab=G.depotPts()>0 ? 'depot' : 'shop';
    if (!G.S || !canOpenTab(tab, building)) return;
    if (tab==='depot') depotPage='tank';
    if (tab === 'guild' && el.classList.contains('hidden')) resetGuildView();
    if (el.classList.contains('hidden')) { ui.closeHeroSheet?.(true); G.SFX.uiTap('open'); el.classList.remove('hidden'); $('arrow-shop').style.display = G.S.p.cls === 'archer' ? '' : 'none'; }
    setShopTab(tab, building);
    if (tab==='depot' && page==='shared') depotPage='shared';
    if (tab==='guild' && page==='heroRace') { guildView='races'; selectedRace='beastfolk'; }
    if (tab==='guild' && page?.recruit != null) { guildTab='hire'; guildView='detail'; selectedRecruit=page.recruit; }
    if (tab==='guild' && page==='race') detailPage='race';
    lastShopSig = ''; renderShop(G.S.p);
    ui.dirty = true;
  };
  ui.openStages = () => { if ($('stages').classList.contains('hidden')) ui.toggleStages(); };
  // v0.24b 포탈 마을 화면
  ui.renderTown = () => {
    const G = window.GAME, D = window.DATA, S = G.S; if (!S) return;
    const p = S.p, b = G.S.world.bld || {};
    if ($('town-title')) $('town-title').textContent = `🏰 마을 · ${(G.curReg && G.curReg().name) || ''}`;
    const lv = (k) => `${b[k] | 0} / ${G.bldMax(k)}단계`;
    if ($('tl-shop')) $('tl-shop').textContent = '물약 · ' + lv('shop');
    if ($('tl-smithy')) $('tl-smithy').textContent = `장비 강화 · 최대 +${G.smithCap()} · ` + lv('smithy');
    if ($('tl-bench')) $('tl-bench').textContent = '물약 강화 · ' + lv('bench');
    const w = G.wallOf();
    if ($('tl-wall')) $('tl-wall').textContent = `${Math.floor(w.hp)} / ${G.wallMax(w)} · ${w.lv}단계`;
    const canB = Object.keys(D.BUILDINGS).some((k) => G.canBuild(k));
    if ($('tl-build')) $('tl-build').textContent = canB ? '✨ 올릴 수 있는 시설 있음' : `증표 ${p.tokens}개 · 골드 ${p.gold}`;
    if ($('town-res')) $('town-res').innerHTML = `<span>💰 ${p.gold.toLocaleString()}</span><span>🎖 증표 ${p.tokens}</span><span>⚔ ${p.gear.weapon ? G.gearName('weapon', p.gear.weapon) : '무기 없음'}</span><span>🛡 ${p.gear.armor ? G.gearName('armor', p.gear.armor) : '갑옷 없음'}</span>`;
  };
  ui.openTown = () => { ui.closeHeroSheet?.(true); $('town-res').after($('world-open')); $('town').classList.remove('hidden'); ui.renderTown(); };
  ui.closeTown = () => { $('field-minimap').before($('world-open')); $('town').classList.add('hidden'); $('shop').classList.add('hidden'); $('stages').classList.add('hidden'); };
  ui.closeRoomPanels=()=>{
    ui.closeHeroSheet?.(true);
    if ($('pane-inn').open) $('pane-inn').close();
    ui.closePartySheet?.(true);
    for (const id of ['shop','stages','treasury-ledger']) $(id).classList.add('hidden');
  };
  let partyTab='recruit',selectedPartySlot=null,openLookAdvId=null,armedDismissAdvId=null,partyStatusNote='',lastPartySig='';
  const PARTY_SLOT_MARKS=['①','②','③','④'];
  const PARTY_SLOT_COLOR_NAMES=['하늘','청록','연보라','황금'];
  const RESIDENT_PARTY_META=[
    {id:0,name:'약장수',role:'약사',sub:'회복 지원',icon:'🧪'},
    {id:1,name:'대장장이',role:'원소법사',sub:'광역 마법',icon:'🔥'},
    {id:2,name:'창고지기',role:'궁수',sub:'원거리 사격',icon:'🏹'},
    {id:3,name:'경비대장',role:'방패',sub:'앞줄 호위',icon:'🛡'},
  ];
  function advPortraitHtml(adv,clsName='party-hero-icon') {
    const A=window.DATA.ADVENTURER;
    const baseUnit=A.weapons[adv.cls]?.[adv.fieldWeapon]?.unit || adv.cls;
    let pCls=adv.cls,pGender=adv.gender;
    if (window.DIR8?.style==='old' && typeof window.DIR8.genderUnit==='function') {
      const resolved=window.DIR8.genderUnit(baseUnit,adv.gender,'idle');
      pCls=resolved;
      pGender=resolved===baseUnit?adv.gender:'male';
    }
    return heroPortrait(pCls,pGender,'idle',clsName,adv.look);
  }
  function renderPartySheet(p,force=false) {
    const G=window.GAME,D=window.DATA,A=D.ADVENTURER,L=D.HERO_LOOK;
    const dlg=$('party-sheet'),body=$('party-sheet-body');
    if (!dlg || !body || !p || !G.S) return;
    const fp=G.fieldPartyOf(p),roster=G.adventurersOf(p),cands=G.advCandidatesOf(p),resList=G.availableResidentsOf(p);
    const hireCost=G.advHireCost(p),refCost=G.advRefreshCost(p);
    const sig=JSON.stringify([p.gold,p.lv,partyTab,selectedPartySlot,openLookAdvId,armedDismissAdvId,partyStatusNote,fp.enabled,fp.slots,roster,cands,resList]);
    if (!force && sig===lastPartySig) return;
    lastPartySig=sig;
    if ($('party-gold-badge')) $('party-gold-badge').textContent='보유 '+p.gold.toLocaleString()+'G';
    const toggleBtn=$('party-toggle-btn');
    if (toggleBtn) {
      const n=fp.slots.length;
      toggleBtn.disabled=!n;
      toggleBtn.setAttribute('aria-pressed',String(!!(n && fp.enabled)));
      toggleBtn.textContent=!n
        ?'들판 동행: 0/4명 (아래에서 편성)'
        :fp.enabled
          ?'들판 동행: 켬 ('+n+'/4명)'
          :'들판 동행: 끔 ('+n+'명 대기)';
    }
    const rosterMap=new Map(roster.map(a=>[a.id,a]));
    const slotCards=[];
    for (let i=0;i<A.partyCap;i++) {
      const slot=fp.slots[i];
      const col=A.slotColors[i];
      const badge=`<span class="party-slot-badge" style="color:${col}">${PARTY_SLOT_MARKS[i]} ${PARTY_SLOT_COLOR_NAMES[i]}</span>`;
      const selCls=selectedPartySlot===i?' is-selected':'';
      if (slot?.kind==='adventurer' && rosterMap.has(slot.id)) {
        const adv=rosterMap.get(slot.id);
        const wSpec=A.weapons[adv.cls]?.[adv.fieldWeapon] || A.weapons.knight[0];
        const nat=A.natures[adv.nature] || A.natures.bold;
        const clsLabel=D.CLASSES[adv.cls]?.name || adv.cls;
        slotCards.push(`<button type="button" class="party-slot-card${selCls}" style="border-color:${col}" data-party-act="slotTap" data-slot="${i}" aria-label="${i+1}번 자리 ${escapeGuild(adv.name)} 빼기">${badge}${advPortraitHtml(adv)}<b class="party-slot-name">${escapeGuild(adv.name)}</b><span class="party-slot-sub">${escapeGuild(clsLabel)}·${escapeGuild(wSpec.short)}</span><span class="party-slot-sub">${nat.short}</span></button>`);
      } else if (slot?.kind==='resident') {
        const rm=RESIDENT_PARTY_META[slot.id] || RESIDENT_PARTY_META[0];
        slotCards.push(`<button type="button" class="party-slot-card${selCls}" style="border-color:${col}" data-party-act="slotTap" data-slot="${i}" aria-label="${i+1}번 자리 ${rm.name} 빼기">${badge}<span class="party-res-avatar" aria-hidden="true">${rm.icon}</span><b class="party-slot-name">${rm.name}</b><span class="party-slot-sub">주민·${rm.role}</span><span class="party-slot-sub">${rm.sub}</span></button>`);
      } else {
        slotCards.push(`<button type="button" class="party-slot-card is-empty${selCls}" style="border-color:${col}" data-party-act="slotTap" data-slot="${i}" aria-label="${i+1}번 빈칸 선택">${badge}<span class="party-slot-empty">+ 빈칸</span><span class="party-slot-sub">${selectedPartySlot===i?'선택됨':'눌러 배치'}</span></button>`);
      }
    }
    const slotsColHtml=`<section class="party-slots-col"><div class="party-section-box"><div class="party-sec-head"><span>내 들판 파티 (${fp.slots.length}/${A.partyCap})</span><small>자리 탭: 빼기 / 빈칸 선택</small></div><div class="party-slots-grid">${slotCards.join('')}</div></div>${partyStatusNote?`<div class="party-note-strip" role="status">${escapeGuild(partyStatusNote)}</div>`:''}</section>`;
    const tabsHtml=`<nav class="party-tabs" role="tablist" aria-label="명단 및 모집 전환"><button type="button" role="tab" data-party-tab="roster" aria-selected="${partyTab==='roster'}">👥 보유 명단 (${roster.length}/${A.rosterCap})</button><button type="button" role="tab" data-party-tab="recruit" aria-selected="${partyTab==='recruit'}">✨ 새 모험가 모집 (${cands.length})</button></nav>`;
    let listInner='';
    if (partyTab==='recruit') {
      const full=roster.length>=(GAME.advRosterCap?.()??A.rosterCap);
      const candHtml=cands.map(c=>{
        const wSpec=A.weapons[c.cls]?.[c.fieldWeapon] || A.weapons.knight[0];
        const nat=A.natures[c.nature] || A.natures.bold;
        const clsLabel=D.CLASSES[c.cls]?.name || c.cls;
        const gLabel=c.gender==='female'?'여':'남';
        const clothName=L.cloth[c.look?.cloth]?.name || '숲';
        const metalName=L.metal[c.look?.metal]?.name || '기본';
        const canHire=!full && p.gold>=hireCost;
        const btnLabel=full?'정원 가득':p.gold<hireCost?`고용 ${hireCost}G`:`고용 ${hireCost}G`;
        return `<article class="party-card is-candidate" data-cand-id="${escapeGuild(c.id)}"><div class="party-card-top"><div class="party-card-who">${advPortraitHtml(c)}<div class="party-card-meta"><div class="party-card-title"><b>${escapeGuild(c.name)}</b><span>· ${gLabel} ${escapeGuild(clsLabel)} (${escapeGuild(wSpec.name)})</span></div><div class="party-card-desc">${nat.short} · 차림 ${escapeGuild(clothName)}/${escapeGuild(metalName)} · Lv.${p.lv} 동행</div></div></div><button type="button" class="party-hire-btn" data-party-act="hire" data-id="${escapeGuild(c.id)}"${canHire?'':' disabled'}>${btnLabel}</button></div></article>`;
      }).join('');
      const refLabel=refCost===0?'🔄 새 얼굴 4명 부르기 (첫 1회 무료)':`🔄 새 얼굴 4명 부르기 (${refCost}G)`;
      listInner=`<div class="party-cards">${candHtml || '<div class="party-empty-box">모집 대기 중인 후보가 없습니다.</div>'}</div><button type="button" class="party-refresh-btn" data-party-act="refresh"${p.gold>=refCost?'':' disabled'}>${refLabel}</button>`;
    } else {
      const slotOf=(kind,id)=>fp.slots.findIndex(s=>s.kind===kind && s.id===id);
      const advCards=roster.map(adv=>{
        const sIdx=slotOf('adventurer',adv.id);
        const inParty=sIdx>=0;
        const wSpec=A.weapons[adv.cls]?.[adv.fieldWeapon] || A.weapons.knight[0];
        const nat=A.natures[adv.nature] || A.natures.bold;
        const clsLabel=D.CLASSES[adv.cls]?.name || adv.cls;
        const gLabel=adv.gender==='female'?'여':'남';
        const pill=inParty?`<span class="party-slot-pill" style="border-color:${A.slotColors[sIdx]};color:${A.slotColors[sIdx]}">${PARTY_SLOT_MARKS[sIdx]}편성 중</span>`:'';
        const lookOpen=openLookAdvId===adv.id;
        const armed=armedDismissAdvId===adv.id;
        const canPut=inParty || fp.slots.length<A.partyCap || selectedPartySlot!=null;
        const putLabel=inParty?'파티 빼기':selectedPartySlot!=null?`${selectedPartySlot+1}번 넣기`:'파티 넣기';
        let lookDrawer='';
        if (lookOpen) {
          const clothBtns=L.cloth.map((it,idx)=>idx===0?'':`<button type="button" class="look-swatch" data-party-act="lookCloth" data-id="${escapeGuild(adv.id)}" data-val="${idx}" title="옷 색 ${it.name}" aria-label="옷 색 ${it.name}" aria-pressed="${(adv.look?.cloth|0)===idx}" style="background:${it.swatch}"></button>`).join('');
          const metalBtns=L.metal.map((it,idx)=>`<button type="button" class="look-swatch" data-party-act="lookMetal" data-id="${escapeGuild(adv.id)}" data-val="${idx}" title="쇠 색 ${it.name}" aria-label="쇠 색 ${it.name}" aria-pressed="${(adv.look?.metal|0)===idx}" style="background:${it.swatch}"></button>`).join('');
          const shapeBtns=L.shapeClasses.includes(adv.cls)?L.shape.map((it,idx)=>`<button type="button" class="look-swatch look-shape" data-party-act="lookShape" data-id="${escapeGuild(adv.id)}" data-val="${idx}" aria-label="모양 ${L.shapeNames?.[adv.cls]?.[idx] || it.name}" aria-pressed="${(adv.look?.shape|0)===idx}">${L.shapeNames?.[adv.cls]?.[idx] || it.name}</button>`).join(''):'';
          lookDrawer=`<div class="party-look-drawer"><div class="party-look-row"><span>옷 색</span>${clothBtns}</div><div class="party-look-row"><span>쇠 색</span>${metalBtns}</div>${shapeBtns?`<div class="party-look-row"><span>모양</span>${shapeBtns}</div>`:''}</div>`;
        }
        return `<article class="party-card is-roster" data-adv-id="${escapeGuild(adv.id)}"><div class="party-card-top"><div class="party-card-who">${advPortraitHtml(adv)}<div class="party-card-meta"><div class="party-card-title"><b>${escapeGuild(adv.name)}</b>${pill}</div><div class="party-card-desc">${gLabel} ${escapeGuild(clsLabel)} · ${escapeGuild(wSpec.name)} · Lv.${p.lv}</div></div></div></div><div class="party-roster-actions"><button type="button" class="party-slot-btn${inParty?' is-in':''}" data-party-act="toggleSlot" data-kind="adventurer" data-id="${escapeGuild(adv.id)}"${canPut?'':' disabled'}>${putLabel}</button><button type="button" class="party-nature-btn" data-party-act="nature" data-id="${escapeGuild(adv.id)}">${nat.short} ↻</button><button type="button" class="party-look-btn" data-party-act="lookToggle" data-id="${escapeGuild(adv.id)}" aria-expanded="${lookOpen}">🎨 차림 ${lookOpen?'▴':'▾'}</button><button type="button" class="party-dismiss-btn${armed?' is-armed':''}" data-party-act="dismiss" data-id="${escapeGuild(adv.id)}">${armed?'한 번 더':'해고'}</button></div>${lookDrawer}</article>`;
      }).join('');
      const resCards=resList.map(rid=>{
        const rm=RESIDENT_PARTY_META[rid];
        if (!rm) return '';
        const sIdx=slotOf('resident',rid);
        const inParty=sIdx>=0;
        const pill=inParty?`<span class="party-slot-pill" style="border-color:${A.slotColors[sIdx]};color:${A.slotColors[sIdx]}">${PARTY_SLOT_MARKS[sIdx]}편성 중</span>`:'';
        const canPut=inParty || fp.slots.length<A.partyCap || selectedPartySlot!=null;
        const putLabel=inParty?'파티 빼기':selectedPartySlot!=null?`${selectedPartySlot+1}번 넣기`:'파티 넣기';
        return `<article class="party-card is-resident" data-res-id="${rid}"><div class="party-card-top"><div class="party-card-who"><span class="party-res-avatar" aria-hidden="true">${rm.icon}</span><div class="party-card-meta"><div class="party-card-title"><b>${rm.name}</b>${pill}</div><div class="party-card-desc">구출 주민 · ${rm.role} (${rm.sub}) · 무료 동행</div></div></div><button type="button" class="party-hire-btn party-slot-btn${inParty?' is-in':''}" data-party-act="toggleSlot" data-kind="resident" data-id="${rid}"${canPut?'':' disabled'}>${putLabel}</button></div></article>`;
      }).join('');
      const emptyAdv=!roster.length?`<div class="party-empty-box">아직 고용한 모험가가 없습니다 · <b>✨ 새 모험가 모집</b> 탭에서 바로 고용하세요.</div>`:'';
      listInner=`<div class="party-cards">${advCards}${emptyAdv}${resCards}</div>`;
    }
    const listColHtml=`<section class="party-list-col">${tabsHtml}${listInner}</section>`;
    body.innerHTML=slotsColHtml+listColHtml;
  }
  ui.openPartySheet=(tab)=>{
    const G=window.GAME;
    if (!G.S) return false;
    const p=G.S.world?.localActor || G.S.p;
    if (!p || p.dead || !G.canManageFieldParty(p,G.S.world) || G.townUnderAttack?.()) return false;
    dismissHomeBarHint(p);
    ui.closeHeroSheet?.(true);
    ui.closeDefenseSheet?.(true);
    if (mapShowing) closeWorldMap();
    if ($('pane-inn')?.open) $('pane-inn').close();
    if (!$('shop')?.classList.contains('hidden')) $('shop').classList.add('hidden');
    G.dispatch({type:'partyRecruitRefresh',init:true,actorId:p.id});
    const dlg=$('party-sheet'),wasOpen=!!dlg?.open;
    if (tab==='roster' || tab==='recruit') partyTab=tab;
    else if (!wasOpen) partyTab=G.adventurersOf(p).length?'roster':'recruit';
    armedDismissAdvId=null;
    if (!wasOpen) {
      partyStatusNote='';
      selectedPartySlot=null;
    }
    renderPartySheet(p,true);
    if (!wasOpen && dlg) {
      G.SFX?.uiTap?.('open');
      if (typeof dlg.showModal==='function') dlg.showModal();
      else dlg.open=true;
    }
    return true;
  };
  ui.closePartySheet=(silent=false)=>{
    const dlg=$('party-sheet');
    armedDismissAdvId=null;
    openLookAdvId=null;
    selectedPartySlot=null;
    if (!dlg?.open) return;
    if (typeof dlg.close==='function') dlg.close();
    else dlg.open=false;
    if (!silent) window.GAME?.SFX?.uiTap?.('close');
  };
  function bindPartySheetControls(G) {
    const dlg=$('party-sheet');
    if (!dlg) return;
    if (dlg.addEventListener) dlg.addEventListener('keydown',e=>e.stopPropagation());
    dlg.onclick=e=>{
      const p=G.S?.world?.localActor || G.S?.p;
      if (!p) return;
      const tabBtn=e.target?.closest?.('[data-party-tab]');
      if (tabBtn) {
        partyTab=tabBtn.dataset.partyTab==='roster'?'roster':'recruit';
        armedDismissAdvId=null;
        partyStatusNote='';
        G.SFX?.uiTap?.('tab');
        renderPartySheet(p,true);
        return;
      }
      const btn=e.target?.closest?.('[data-party-act]');
      if (!btn || btn.disabled) return;
      const act=btn.dataset.partyAct;
      if (act!=='dismiss') armedDismissAdvId=null;
      if (act==='close') { ui.closePartySheet(); return; }
      if (act==='toggleEnabled') {
        if (G.dispatch({type:'fieldParty',op:'toggle',actorId:p.id})) {
          const fp=G.fieldPartyOf(p);
          partyStatusNote=fp.enabled?'들판에 파티를 데려갑니다.':'파티를 성안에 두고 갑니다.';
          G.SFX?.uiTap?.('tap');
          renderPartySheet(p,true);
        }
        return;
      }
      if (act==='slotTap') {
        const idx=Number(btn.dataset.slot);
        const fp=G.fieldPartyOf(p);
        if (idx>=0 && idx<fp.slots.length) {
          G.dispatch({type:'partySlotClear',actorId:p.id,slot:idx});
          selectedPartySlot=null;
          partyStatusNote=`${idx+1}번 자리를 비웠습니다.`;
        } else {
          selectedPartySlot=selectedPartySlot===idx?null:idx;
          partyStatusNote=selectedPartySlot!=null?`아래 명단에서 고르면 빈 자리에 편성됩니다.`:'';
        }
        G.SFX?.uiTap?.('tap');
        renderPartySheet(p,true);
        return;
      }
      if (act==='hire') {
        const cid=btn.dataset.id;
        const cand=G.advCandidatesOf(p).find(c=>c.id===cid);
        if (G.dispatch({type:'partyHire',actorId:p.id,candidateId:cid})) {
          partyStatusNote=(cand?cand.name:'새 모험가')+' 고용 완료!';
          G.SFX?.uiTap?.('tap');
          renderPartySheet(p,true);
        }
        return;
      }
      if (act==='refresh') {
        if (G.dispatch({type:'partyRecruitRefresh',actorId:p.id})) {
          partyStatusNote='새 모험가 후보 4명이 찾아왔습니다.';
          G.SFX?.uiTap?.('tap');
          renderPartySheet(p,true);
        }
        return;
      }
      if (act==='toggleSlot') {
        const kind=btn.dataset.kind;
        const id=kind==='resident'?Number(btn.dataset.id):btn.dataset.id;
        const fp=G.fieldPartyOf(p);
        const inParty=fp.slots.some(s=>s.kind===kind && s.id===id);
        if (inParty) {
          G.dispatch({type:'partySlotClear',actorId:p.id,kind,id});
          partyStatusNote='파티에서 제외했습니다.';
        } else {
          const slotArg=selectedPartySlot!=null?selectedPartySlot:undefined;
          if (G.dispatch({type:'partySlotSet',actorId:p.id,kind,id,...(slotArg!=null && {slot:slotArg})})) {
            selectedPartySlot=null;
            partyStatusNote='내 들판 파티에 편성했습니다.';
          }
        }
        G.SFX?.uiTap?.('tap');
        renderPartySheet(p,true);
        return;
      }
      if (act==='nature') {
        const id=btn.dataset.id;
        if (G.dispatch({type:'partyNatureCycle',actorId:p.id,advId:id})) {
          const adv=G.adventurersOf(p).find(a=>a.id===id);
          const nat=window.DATA.ADVENTURER.natures[adv?.nature];
          partyStatusNote=adv && nat?`${adv.name} 성향: ${nat.short}`:'';
          G.SFX?.uiTap?.('tap');
          renderPartySheet(p,true);
        }
        return;
      }
      if (act==='lookToggle') {
        const id=btn.dataset.id;
        openLookAdvId=openLookAdvId===id?null:id;
        G.SFX?.uiTap?.('tap');
        renderPartySheet(p,true);
        return;
      }
      if (act==='lookCloth' || act==='lookMetal' || act==='lookShape') {
        const id=btn.dataset.id,val=Number(btn.dataset.val);
        const payload=act==='lookCloth'?{cloth:val}:act==='lookMetal'?{metal:val}:{shape:val};
        if (G.dispatch({type:'partyLookSet',actorId:p.id,advId:id,...payload})) {
          G.SFX?.uiTap?.('tap');
          renderPartySheet(p,true);
        }
        return;
      }
      if (act==='dismiss') {
        const id=btn.dataset.id;
        if (armedDismissAdvId!==id) {
          armedDismissAdvId=id;
          partyStatusNote='해고하려면 [한 번 더]를 다시 누르세요.';
          G.SFX?.uiTap?.('tap');
          renderPartySheet(p,true);
          return;
        }
        const adv=G.adventurersOf(p).find(a=>a.id===id);
        armedDismissAdvId=null;
        if (openLookAdvId===id) openLookAdvId=null;
        if (G.dispatch({type:'partyDismiss',actorId:p.id,advId:id})) {
          partyStatusNote=(adv?adv.name:'모험가')+' 계약을 종료했습니다.';
          G.SFX?.uiTap?.('tap');
          renderPartySheet(p,true);
        }
      }
    };
  }
  ui.innMessage=message=>{if ($('pane-inn').open) $('inn-message').textContent=message;};
  function syncFieldPartyBtn(btn,actor,world) {
    if (!btn) return;
    const can=GAME.canManageFieldParty(actor,world);
    btn.hidden=!can;
    if (!can) return;
    const fp=GAME.fieldPartyOf(actor),n=fp.slots.length;
    const label=!n ? '기본 동료 2명 무료 데려가기' : fp.enabled ? '들판 동료 데려가기 중 ('+n+'명) · 두고 가기' : '들판 동료 두고 가기 중 ('+n+'명) · 데려가기';
    const span=btn.querySelector('span');
    if (span) span.textContent=label; else btn.textContent=label;
    btn.disabled=!n && GAME.townUnderAttack();
    btn.setAttribute('aria-pressed',String(!!(n && fp.enabled)));
  }

  // v2.08a 성 방어 관리 창 (4문 풀아머 문지기 · 석궁/마법 두 갈래 기본 타워 · 성벽 3단~ 보조 포대 8칸)
  // v2.08b 강화 모루(문 일괄 기본 · 한 자리씩 선택) · 등급(나무/돌/강철) 표시
  let defenseSide='east', defenseAuxOpen=false, defenseFortOpen=false, defenseNote='', lastDefenseSig='', defensePostPick=null;   // v2.34o 초소 배정 판에서 고른 성벽 자리
  let defenseRoom='forge';   // v2.33e 지휘소 서랍: forge 단련 · towers 포대 · gate 정비
  let defensePick='gate', defenseFxPlayed=0, defenseFxBurst=false, defenseKeepScroll=false;
  const DEF_GATE_NAMES={east:'동문',south:'남문',west:'서문',north:'북문'};
  const DEF_SHORT={archer:'석궁',magic:'마법',ballista:'쇠뇌',saw:'톱날',catapult:'투석',oil:'가마',herb:'약초'};
  const fmtSec=v=>Number(v).toFixed(2).replace(/0$/,'');
  function defenseGradeOf(plus) {
    const P=window.DATA.DEFENSE.plus;
    return plus>=P.grades[2].from?P.grades[2]:plus>=P.grades[1].from?P.grades[1]:P.grades[0];
  }
  function defenseGradeChip(plus) {
    const g=defenseGradeOf(plus);
    return `<span class="def-grade-chip tier-${g.tier}">${g.icon?g.icon+' ':''}+${plus} ${g.name}</span>`;
  }
  function pickDefaultDefenseSide(G,w) {
    const activeSg=G.S?.sieges?.find(s=>s && ['east','south','west','north'].includes(s.side));
    if (activeSg) return activeSg.side;
    const cmd=G.commanderState?.();
    if (cmd?.danger) {
      let best='east', bestD=-1;
      for (const s of ['east','south','west','north']) {
        const d=cmd.danger[s] || 0;
        if (d>bestD) { bestD=d; best=s; }
      }
      if (bestD>0) return best;
    }
    for (const s of ['east','south','west','north']) if ((w?.gates?.[s]?.threat || 0)>0) return s;
    return ['east','south','west','north'].includes(defenseSide)?defenseSide:'east';
  }
  // v2.34k 안티 TOP5: 포대 카드에 상성(강 ≥1.3 · 약 ≤0.85)과 모서리 고지 표시
  const FOE_KO={shield:'방패',banner:'깃발',archer:'사수',rush:'돌격',breaker:'파쇄',ram:'충차',ladder:'사다리',tunnel:'땅굴',catapult:'투석기'};
  function matchupLine(t) {
    const M=window.DATA.DEFENSE.matchup, row=M && M.on && M[M.rows[t]];
    if (!row) return '';
    const pick=f=>Object.keys(FOE_KO).filter(k=>f(row[k] ?? 1)).map(k=>FOE_KO[k]);
    const st=pick(v=>v>=M.strong), wk=pick(v=>v<=M.weak);
    return (st.length?' · 강:'+st.slice(0,3).join('·'):'')+(wk.length?' / 약:'+wk.slice(0,2).join('·'):'');
  }
  function defenseTowerStatLine(df, slotIdx) {
    const D=window.DATA, G=window.GAME;
    const corner=Number.isInteger(slotIdx) && G.castleSlots?.()[slotIdx]?.tower;
    if (!df) return corner?`빈 모서리 망루 · 석궁·마법·쇠뇌·투석 사거리 +${D.DEFENSE.matchup.cornerRange}칸`:'빈 보조 포대 · 아래에서 타워를 골라 설치하세요';
    const T=D.DEFENSE[df.t];
    if (!T) return '';
    const st=G.towerStats?.(df,slotIdx);
    if (st) {
      const hi=corner && D.DEFENSE.matchup.on && df.t!=='oil' && df.t!=='saw' && df.t!=='herb'?'(고지)':'', mu=matchupLine(df.t);
      if (df.t==='archer') return `피해 ${st.dmg} · ${fmtSec(st.every)}초 연사 · 사거리 ${st.range}${hi}${st.fire?' · 점화 화살':''}${mu}`;
      if (df.t==='magic') return `피해 ${st.dmg} · ${fmtSec(st.every)}초 · 사거리 ${st.range}${hi} · 반경 ${st.splash}(${st.limit}기)${mu}`;
      if (df.t==='ballista') return `피해 ${st.dmg} · ${T.every}초 · 사거리 ${st.range}${hi} · ${st.limit}기 관통(대형 ×1.5)${mu}`;
      if (df.t==='saw') return `피해 ${st.dmg}×3타 · ${T.every}초 · 문 앞 ${T.count}기 밀집 분쇄${mu}`;
      if (df.t==='catapult') return `피해 ${st.dmg} · ${T.every}초 · 사거리 ${st.range}${hi} · 범위 ${st.splash}(${st.limit}기)${mu}`;
      if (df.t==='oil') return `틱당 ${st.dmg} · ${T.every}초마다 문턱 장판(불화살 점화 ×2 · 방패 ${D.DEFENSE.matchup.oilStrip}초 해제)${mu}`;
      if (df.t==='herb') return `주인공 물약 회복 +${Math.round(st.bonus*100)}% (반경 ${T.range}칸 · ${df.on?'켜짐':'꺼짐'})`;
    }
    const lv=df.lv | 0;
    const idx=Math.max(0,Math.min((T.dmg?.length || 1)-1,lv-1));
    if (df.t==='archer') {
      if (lv<=0) return `피해 ${D.DEFENSE.baseLv0.archer.dmg} · ${D.DEFENSE.baseLv0.archer.every}초 연사 · 사거리 ${T.range} · 적 원거리 사수 우선`;
      return `피해 ${T.dmg[idx]} · ${T.every}초 연사 · 사거리 ${T.range}${lv>=3?' · 불화살 점화':' · 원거리 사수 우선'}`;
    }
    if (df.t==='magic') {
      if (lv<=0) return `피해 ${T.dmg0} · ${T.every0.toFixed(2)}초 · 반경 ${T.splash0}(최대 ${T.limit0}기) · 청록·보라 밀집 폭발`;
      return `피해 ${T.dmg[idx]} · ${T.every}초 · 반경 ${T.splash[Math.min(T.splash.length-1,idx)]}(최대 ${T.limit[Math.min(T.limit.length-1,idx)]}기) · 비전 폭발`;
    }
    if (df.t==='ballista') return `피해 ${T.dmg[idx]} · ${T.every}초 · 사거리 ${T.range} · 직선 ${T.limit}기 관통(대형 ×1.5)`;
    if (df.t==='saw') return `피해 ${T.dmg[idx]}×3타 · ${T.every}초 쿨 · 문 앞 ${T.count}기 밀집 시 10칸 분쇄`;
    if (df.t==='catapult') return `피해 ${T.dmg[idx]} · ${T.every}초 · 사거리 ${T.range} · 장거리 곡사 범위`;
    if (df.t==='oil') return `틱당 ${T.dmg[idx]} · ${T.every}초마다 문턱 3초 장판(점화 시 ×2)`;
    if (df.t==='herb') return `주인공 물약 회복 +${Math.round((T.bonus[Math.max(0,lv-1)] || T.bonus[0])*100)}% (반경 ${T.range}칸 · ${df.on?'켜짐':'꺼짐'})`;
    return T.text || '';
  }
  function paintGuardCanvases(rootEl) {
    if (!rootEl || !window.DIR8 || !window.DATA) return;
    for (const cv of rootEl.querySelectorAll?.('canvas.def-guard-canvas') || []) {
      const ctx=cv.getContext?.('2d');
      if (!ctx) continue;
      const side=cv.dataset.guardSide || 'east';
      const theme=DATA.FRONT.heavyGuard.gates[side] || DATA.FRONT.heavyGuard.gates.east;
      ctx.clearRect(0,0,cv.width,cv.height);
      ctx.save();
      ctx.strokeStyle=theme.ring; ctx.lineWidth=2;
      ctx.beginPath(); ctx.ellipse(24,42,13,5,0,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle=theme.ringHi; ctx.lineWidth=1;
      ctx.beginPath(); ctx.ellipse(24,42,9,3.2,0,0,Math.PI*2); ctx.stroke();
      const base=DIR8.has('knightS','idle')?'knightS':'knight';
      const unit=DIR8.shapeUnit(base,2,'idle');
      const look=DIR8.heroDye(theme.cloth,theme.metal);
      ctx.translate(24,44);
      ctx.scale(0.72,0.72);
      ctx.imageSmoothingEnabled=false;
      DIR8.draw(ctx,unit,'idle',2,0,0,0,0,look);
      ctx.restore();
    }
  }
  function defensePickSpec(side) {
    if (defensePick==='guard' || defensePick==='bolt' || defensePick==='magic') return {side,pick:defensePick};
    if (String(defensePick).startsWith('slot:')) return {side,pick:'slot',slot:Number(defensePick.slice(5))};
    return {side,pick:'gate'};
  }
  // 강화 한 줄 비교(지금 ▸ 다음). 실제 전투 수치를 그대로 보여 준다.
  function defenseCompareLine(G,D,world,ds,row) {
    const up=(a,b,unit='')=>`<b>${a}${unit}</b> ▸ <b class="up">${b}${unit}</b>`;
    if (row.kind==='guard') {
      const a=G.guardSpecAt(row.plus), b=G.guardSpecAt(row.target);
      const parts=[`체력 ${up(a.hp,b.hp)} <em>(▲${b.hp-a.hp})</em>`,`화력 ${up(a.damage,b.damage)}`];
      if (b.block!==a.block) parts.push(`저지 ${up(a.block*2,b.block*2,'기')}`);
      if (b.respawn!==a.respawn) parts.push(`복귀 ${up(a.respawn,b.respawn,'초')}`);
      return `🛡 문지기 · ${parts.join(' · ')}`;
    }
    const df=ds[row.slot], a=G.towerStats(df,row.slot,world,row.plus), b=G.towerStats(df,row.slot,world,row.target);
    const T=D.DEFENSE[df.t], parts=[];
    if (df.t==='herb') parts.push(`회복 ${up('+'+Math.round(a.bonus*100),'+'+Math.round(b.bonus*100),'%')}`);
    else parts.push(`피해 ${up(a.dmg,b.dmg)}${b.dmg>a.dmg?` <em>(▲${b.dmg-a.dmg})</em>`:''}`);
    if (b.every!==a.every) parts.push(`연사 ${up(fmtSec(a.every),fmtSec(b.every),'s')}`);
    if (b.range!==a.range) parts.push(`사거리 ${up(a.range,b.range)}`);
    if (b.splash!=null && b.splash!==a.splash) parts.push(`반경 ${up(a.splash,b.splash)}`);
    if (b.limit!=null && b.limit!==a.limit) parts.push(`최대 ${up(a.limit,b.limit,'기')}`);
    if (b.fire && !a.fire) parts.push('호박빛 점화 화살');
    if (G.facilityHp(df,row.slot)<D.DEFENSE.plus.hp[row.target] && D.DEFENSE.plus.hp[row.target]>D.DEFENSE.plus.hp[row.plus]) parts.push(`내구 ▲${D.DEFENSE.plus.hp[row.target]-Math.max(G.facilityHp(df,row.slot),D.DEFENSE.plus.hp[row.plus])}`);
    return `${T.icon} ${DEF_SHORT[df.t] || T.short} · ${parts.join(' · ')}`;
  }
  function defenseResultText(le) {
    if (!le?.results?.length) return '';
    const P=window.DATA.DEFENSE.plus;
    if (le.results.length===1) {
      const r=le.results[0], g=defenseGradeOf(r.to);
      if (!r.ok) return `· 강화 실패 — 부서지지 않음 · ${r.label} +${r.from} 유지 · 연속 실패 ${r.streak}/${P.pity}${r.streak>=P.pity?' → 다음은 확정 성공':''}`;
      if (r.gradeUp) return `${g.icon} ${g.name} 등급! ${r.label} +${r.to}`;
      return `✨ 강화 성공! ${r.label} +${r.to}${r.guaranteed?' (연속 실패 보상 확정)':''}`;
    }
    const head=le.tier==='awaken'?'⚡ 강철 등급 달성!':le.tier==='manifest'?'🌟 돌 등급 달성!':le.okN?'✨ 일괄 강화':'· 일괄 강화 실패 — 부서지지 않음';
    const parts=le.results.map(r=>`${r.kind==='guard'?'문지기':r.label.replace(/^\S+ /,'')} ${r.ok?'+'+r.to+' ✓':'+'+r.from+' 유지'}`);
    return `${head} · ${parts.join(' · ')}${le.skipped?` · 재료 부족 ${le.skipped}곳 건너뜀`:''}`;
  }
  function renderDefenseAnvil(G,D,p,world,w,side) {
    const P=D.DEFENSE.plus, gName=DEF_GATE_NAMES[side];
    const ds=G.defsOf(w), sp=G.slotPlusOf(w), gp=G.guardPlusOf(w);
    const [s0,s1]=D.DEFENSE.gateSlots[side];
    if (String(defensePick).startsWith('slot:')) {
      const i=Number(defensePick.slice(5));
      if (!ds[i] || !(D.DEFENSE.auxBySide[side] || []).concat(D.DEFENSE.gateSlots[side]).includes(i)) defensePick='gate';
    }
    const spec=defensePickSpec(side);
    const plan=G.plusPlan(p,world,spec);
    const levels=[gp[side],sp[s0],sp[s1]];
    const low=Math.min(...levels);
    const pickBtn=(key,icon,title,plus,sub)=>{
      const g=defenseGradeOf(plus);
      return `<button type="button" class="def-pick-btn tier-${g.tier}" data-def-act="pick" data-pick="${key}" aria-pressed="${defensePick===key}">
        <b>${icon} ${title}</b><small>${sub}</small></button>`;
    };
    const gradeSub=plus=>`+${plus} ${defenseGradeOf(plus).icon || ''}${defenseGradeOf(plus).name}`;
    const picks=[
      pickBtn('gate','🛡',gName+' 전체',low,low>=P.max?'모두 +7':`일괄 +${low}▸+${low+1}`),
      pickBtn('guard','🛡','문지기',gp[side],gradeSub(gp[side])),
      pickBtn('bolt',D.DEFENSE[ds[s0]?.t]?.icon || '🏹',DEF_SHORT[ds[s0]?.t] || '석궁',sp[s0],gradeSub(sp[s0])),
      pickBtn('magic',D.DEFENSE[ds[s1]?.t]?.icon || '🔮',DEF_SHORT[ds[s1]?.t] || '마법',sp[s1],gradeSub(sp[s1])),
    ].join('');
    const auxPick=spec.pick==='slot' ? `<div class="def-anvil-sub">선택: ${D.DEFENSE.slots[spec.slot]} · ${G.towerDisplayName(ds[spec.slot])} ${defenseGradeChip(sp[spec.slot])}</div>` : '';

    const le=p.lastDefEnhance;
    const recent=le && le.side===side && (world.t-(le.at || 0))<8;
    const fxTier=recent?le.tier:'idle';
    const stripText=recent?defenseResultText(le):
      spec.pick==='gate'?`🛡 ${gName} 문지기·타워 2곳을 한 번에 — 가장 낮은 단계부터 함께 올라갑니다`:'한 자리만 강화합니다 · 위 [전체]를 누르면 다시 일괄 강화';

    const rows=plan.rows, afford=plan.afford;
    const locked=G.sideLocked(side);
    let body='';
    if (!rows.length) {
      body=`<div class="def-cmp-lines"><div>⚡ ${spec.pick==='gate'?gName+' 3요소 모두':'이 자리는'} +7 강철 등급 완성!</div></div>`;
    } else {
      const cmp=rows.map(r=>`<div class="def-cmp-row${afford.includes(r)?'':' is-skip'}">${defenseCompareLine(G,D,world,ds,r)}</div>`).join('');
      const gradeNote=rows.some(r=>r.gradeUp)?`<div class="def-grade-next tier-${rows.find(r=>r.gradeUp).grade.tier}">${rows.find(r=>r.gradeUp).grade.icon} 다음 +${rows.find(r=>r.gradeUp).target} ${rows.find(r=>r.gradeUp).grade.name} 등급 — 겉모양이 바뀝니다</div>`:'';
      const rates=rows.map(r=>r.rate), rMin=Math.min(...rates), rMax=Math.max(...rates);
      const pct=v=>Math.round(v*100)+'%';
      const rateTxt=rMin===rMax?pct(rMin):`${pct(rMin)}~${pct(rMax)}`;
      const maxStreak=Math.max(...rows.map(r=>r.streak));
      const pityTxt=rows.some(r=>r.guaranteed)?`✦ 연속 실패 ${P.pity}번 보상 · 다음은 확정 성공`:`연속 실패 ${maxStreak}/${P.pity} · ${P.pity}번 실패하면 다음은 확정`;
      const use=afford.length?afford:rows.slice(0,1);
      const sum={gold:0,items:{}};
      for (const r of use) { sum.gold+=r.cost.gold; for (const it of r.cost.items) { const k=it.bag+':'+it.key; (sum.items[k] ||= {...it,n:0}).n+=it.n; } }
      const itemTxt=Object.values(sum.items).map(it=>{
        const have=(p[it.bag]?.[it.key] | 0);
        return `<span class="${have>=it.n?'has-mat':'no-mat'}">${it.name} ${it.n} <small>(보유 ${have})</small></span>`;
      }).join(' · ');
      const shortItems=Object.values(sum.items).map(it=>`${it.name.replace(/ 조각$/,'').split(' ').pop()} ${it.n}`).join(' · ');
      const skipTxt=afford.length && afford.length<rows.length?`<div class="def-cost-warn">재료가 모자라 ${afford.length}곳만 강화합니다 (나머지 ${rows.length-afford.length}곳은 그대로)</div>`:'';
      const where='들판 사냥(점액·종족 재료) · 거점 함락·성문 방어 상자(쐐기돌)';
      const title=spec.pick==='gate'?`⚒ ${gName} 한 번에 +${low+1} 강화`:`⚒ ${rows[0].label.replace(/^\S+ /,'')} +${rows[0].target} 강화`;
      const goLabel=locked?'최근 공격받은 문 · 잠시 뒤 강화':
        !afford.length?`재료 부족 · ${where}`:
        `${title} (${sum.gold}G${shortItems?' · '+shortItems:''})`;
      body=`<div class="def-cmp-lines">${cmp}</div>${gradeNote}
        <div class="def-meter" aria-hidden="true"><i style="width:${Math.max(4,rMin*100).toFixed(0)}%"></i></div>
        <div class="def-rate-row"><span>성공 <b>${rateTxt}</b></span><span>${pityTxt}</span></div>
        <div class="def-safe-row">실패해도 부서지지 않음 · 단계 그대로 · 재료·골드만 듭니다</div>
        <div class="def-cost-row">비용: ${sum.gold}G${itemTxt?' · '+itemTxt:''}</div>${skipTxt}
        <button type="button" class="def-go" data-def-act="enhance" ${locked || !afford.length?'disabled':''}>${goLabel}</button>`;
    }
    // v2.08c 각성 자리 예약: +7이 된 요소가 있으면 잠긴 단추만 보인다.
    const at7=spec.pick==='gate'?levels.some(v=>v>=P.max):(spec.pick==='guard'?gp[side]:spec.pick==='bolt'?sp[s0]:spec.pick==='magic'?sp[s1]:sp[spec.slot])>=P.max;
    const awaken=at7?`<button type="button" class="def-awaken-btn" data-def-act="awaken" disabled>⚡ 각성 특전 고르기 · 다음 공사에서 열림</button>`:'';
    const burst=defenseFxBurst?' fx-burst':'';
    const mats=[['res','fortStone',P.fortStone.short,P.fortStone.icon],['inv',side,(D.KNIGHT_GEAR.materials[side] || '').replace(/ 조각$/,'').split(' ').pop(),''],['inv','jelly','점액','']]
      .map(([bag,key,nm,ic])=>`${ic}${nm} ${p[bag]?.[key] | 0}`).join(' · ');
    // 주인공 주연 안전장치: 대규모 침공인데 주인공이 문 근처에 없으면 +4까지만 힘을 낸다
    const capped=(G.plusCombatCap?.(side,world) ?? P.max)<P.max && levels.some(v=>v>P.hero.awayCap);
    const capNote=capped?`<div class="def-cost-warn def-hero-cap">⚠ 대규모 침공 중 · 주인공이 ${gName} ${P.hero.range}칸 안에 없어 +${P.hero.awayCap}(돌)까지만 힘을 냅니다 — 달려가면 +5~+7의 힘이 깨어납니다</div>`:'';
    return `<section class="defense-card defense-anvil fx-${fxTier}${burst}" data-fx="${fxTier}" data-fx-seq="${le?.seq || 0}">
      <div class="def-card-head"><span class="def-card-title">⚒ ${gName} 방어 강화 모루</span><span class="def-slot-pill">${mats}</span></div>
      <div class="def-pick-grid">${picks}</div>${auxPick}${capNote}
      <div class="def-result-strip fx-${fxTier}" role="status">${stripText}</div>
      ${body}${awaken}
    </section>`;
  }
  function renderDefenseSheet(p,force=false) {
    const G=window.GAME, D=window.DATA, dlg=$('defense-sheet');
    if (!G?.S || !dlg) return;
    const world=G.S.world;
    const w=G.wallOf(1,world);
    if (world?.fieldHorde?.layoutVersion===200 && !world.fieldHorde.disabled && !G.S.hard) G.ensureDefaultTowers?.(w,world);
    const ds=G.defsOf(w);
    const slotPlus=G.slotPlusOf ? G.slotPlusOf(w) : Array(16).fill(0);
    const guardPlus=G.guardPlusOf ? G.guardPlusOf(w) : {east:0,south:0,west:0,north:0};
    if (!['east','south','west','north'].includes(defenseSide)) defenseSide='east';
    if (w.lv<D.DEFENSE.auxUnlockWallLv) defenseAuxOpen=false;
    const side=defenseSide, gName=DEF_GATE_NAMES[side];
    const gate=w.gates[side];
    if (G.S.region===1 && !G.S.hard) G.gateAllies?.(side,gate);
    const allies=gate?.allies || [];
    const cmd=G.commanderState?.();
    const scouts=G.scoutReports?.(world) || [];   // v2.34m 코덱스 11: 렌더마다 한 번만 계산해 서명·정찰 패·서랍 이름이 같이 쓴다
    const sig=JSON.stringify([
      side,defenseAuxOpen,defenseFortOpen,defenseNote,p.gold,p.tokens,p.bossWinCur,p.inv?.jelly,p.inv?.fang,p.res?.essence,p.res?.ore,
      w.lv,Math.floor(w.hp),G.wallLocked(),G.S.region,G.S.interior?.id,Math.round(p.x),Math.round(p.y),
      ['east','south','west','north'].map(s=>{
        const g=w.gates[s], sg=G.S.sieges?.find(x=>x.side===s);
        return [g.hp,g.threat,g.mod,g.outwork?.hp,w.roadPosts?.[s]?.t,w.roadPosts?.[s]?.hp,G.fortifyLocked(s),G.sideLocked(s),sg?sg.mons.filter(m=>!m.dead).length:0];
      }),
      allies.map(a=>[Math.ceil(a.hp),Math.ceil(a.respawn || 0)]),
      ds.map(df=>df && [df.t,df.lv,df.on,df.hp==null?null:Math.ceil(df.hp),Math.ceil(df.down || 0)]),
      slotPlus,guardPlus,cmd && [cmd.alive,cmd.total,cmd.hornSide,Math.ceil(cmd.hornLeft || 0),Math.ceil(cmd.hornCd || 0)],
      defensePostPick,JSON.stringify(G.S.p.guild?.posts||[]),(G.S.p.guild?.parties||[]).map(pt=>[pt.mission?.type,pt.mission?.target,pt.ids.join('.')].join(':')).join(),(G.S.p.guild?.roster||[]).map(a=>[a.id,a.hp>0?1:0,a.lv,a.respawn?1:0].join(':')).join(),['east','south','west','north'].map(s=>G.scoutGuards?.(s)).join(),   // v2.34s 편성·레벨·회복도(코덱스 14-10)G.aftermathOf?.(world)?.step,Math.ceil(Math.max(0,((G.aftermathOf?.(world)?.until)||0)-world.t)/5),scouts.map(r=>[r.side,r.stage,r.level,Math.round(r.ratio*40),r.canCall,r.gap?.text]),(world.lastDefenseLog || [])[0],G.repairJobs?.().reduce((n,j)=>n+(j.state.repair?0:j.cost),0),
      defensePick,defenseRoom,w.segs&&Object.values(w.segs).map(f=>Math.round(f*50)),w.breachSeg,p.lastDefEnhance?.seq,['east','south','west','north'].map(s=>G.plusCombatCap?.(s,world)),p.res?.fortStone,p.inv?.east,p.inv?.west,p.inv?.south,p.inv?.north,w.plusFail
    ]);
    if (!force && sig===lastDefenseSig) return;
    lastDefenseSig=sig;
    const basin=!!G.basinDefense?.(world);
    defenseFxBurst=!!(p.lastDefEnhance?.seq && p.lastDefEnhance.seq!==defenseFxPlayed);
    if (defenseFxBurst) defenseFxPlayed=p.lastDefEnhance.seq;

    if ($('defense-gold-badge')) $('defense-gold-badge').textContent=`${p.gold} G`;
    if ($('defense-wall-badge')) $('defense-wall-badge').textContent=`성벽 ${w.lv}/5단`;

    // v2.33e 지휘소: 위는 성 도면(지도 탁자) — 문 4개가 말처럼 놓이고, 적 무리가 붙은 문 옆에 보라 마름모와 수
    const gateInfo=s=>{
      const sg=G.S.sieges?.find(x=>x.side===s), foes=sg?sg.mons.filter(m=>!m.dead).length:0;
      const gMax=G.gateMax(w,s), hp=w.gates[s]?.hp || 0;
      return {foes,pct:hp<=0?0:Math.round(hp/gMax*100),thr:w.gates[s]?.threat || 0};
    };
    const tabsEl=$('defense-gate-tabs');
    if (tabsEl) {
      // v2.34a 성벽 8구간: 도면 성벽 위 짧은 막대(초록 → 금색 35% 미만 → 무너지면 빈 틈)
      const segBars=Object.entries(w.segs || {}).map(([k,f])=>`<i class="dm-seg seg-${k} ${w.breachSeg===k?'down':f<.35?'low':'ok'}"></i>`).join('');
      tabsEl.innerHTML=`<div class="def-map" aria-hidden="true"><i class="dm-road dm-n"></i><i class="dm-road dm-s"></i><i class="dm-road dm-e"></i><i class="dm-road dm-w"></i><i class="dm-wall"></i>${segBars}<i class="dm-keep"></i></div>`+
        ['east','south','west','north'].map(s=>{
        const nm=DEF_GATE_NAMES[s], th=D.FRONT.heavyGuard.gates[s], gi=gateInfo(s);
        const sub=gi.pct<=0?'붕괴':gi.pct+'%';
        return `<button type="button" role="tab" class="def-piece at-${s}${gi.foes?' hot':''}${gi.pct<=0?' broken':''}" data-def-gate="${s}" aria-selected="${s===side}" style="--ring:${th.ring};--hp:${gi.pct}%">
          <span class="def-gate-top">${nm.replace('문','')}${gi.thr?`<em>★${gi.thr}</em>`:''}</span>
          <span class="def-gate-sub">${sub}</span>
        </button>${gi.foes?`<span class="def-foe at-${s}" aria-hidden="true"><i></i><i></i><i></i><b>적 ${gi.foes}</b></span>`:''}${(()=>{ const r=!gi.foes && scouts.find(x=>x.side===s && x.stage); return r?`<span class="def-scout at-${s} stage-${r.stage}" aria-hidden="true"><b>${Math.round(r.ratio*100)}%</b></span>`:''; })()}`;
      }).join('');
    }
    const moodEl=$('defense-mood');
    if (moodEl) {
      const hot=['east','south','west','north'].map(s=>[s,gateInfo(s)]).filter(([,g])=>g.foes).sort((a,b)=>b[1].foes-a[1].foes);
      const sc=scouts.find(r=>r.stage);
      moodEl.textContent=hot.length?hot.map(([s,g])=>`${DEF_GATE_NAMES[s]}에 적 ${g.foes}`).join(' · ')+' 접근':sc?'🔭 '+sc.text:'네 문 모두 조용함';
    }

    const hg=D.FRONT.heavyGuard;
    const theme=hg.gates[side] || hg.gates.east;
    const gSpecNow=basin && G.guardSpec ? G.guardSpec(world,side) : hg;
    const gPlusNow=guardPlus[side] | 0;
    const aliveCnt=allies.length ? allies.filter(a=>a.hp>0).length : hg.count;
    const restMax=allies.reduce((mx,a)=>Math.max(mx,a.hp>0?0:Math.ceil(a.respawn || 0)),0);
    const guardStatus=aliveCnt===hg.count
      ? `${aliveCnt}/${hg.count}명 문 앞 수비 중`
      : `${aliveCnt}/${hg.count}명 교전 · 휴식 복귀 ${restMax}초`;

    const hornActive=cmd?.hornSide===side && (cmd.hornLeft || 0)>0;
    const hornCd=Math.ceil(cmd?.hornCd || 0);
    const canHorn=!!cmd && (hornActive || hornCd<=0);
    const hornLabel=hornActive?`📯 ${gName} 집결 해제 (${Math.ceil(cmd.hornLeft)}s)`:
      !cmd?`📯 기동대 대기`:hornCd>0?`📯 뿔나팔 대기 ${hornCd}s`:`📯 ${gName} 기동대 집결`;

    const gMax=G.gateMax(w,side);
    const gMiss=Math.max(0,gMax-gate.hp);
    const gRepCost=Math.ceil(gMiss/12);
    const gLocked=G.pilotSide(side)?G.fortifyLocked(side):G.sideLocked(side);

    let fortHtml='';
    if (defenseFortOpen) {
      const mkFortBtns=(target,sel)=>G.fortifyActions(sel,p,world).filter(a=>!['fix','credit'].includes(a.key)).map(a=>
        `<button type="button" data-def-act="fortify" data-side="${side}" data-target="${target}" data-key="${a.key}" ${a.enabled?'':'disabled'}>${a.title}${a.cost!=null?` (${a.cost}G)`:''}</button>`
      ).join('');
      const wMax=G.wallMax(w), wPer=D.WALL.repair[w.lv-1], wMiss=Math.max(0,Math.ceil(wMax-w.hp)), wCost=Math.ceil(wMiss/wPer);
      const upCost=G.wallUpCost(w);
      const inCastleNow=G.inTown(p.x,p.y) || !!G.S.interior;
      const canUp=!!upCost && inCastleNow && !G.wallLocked() && w.hp>0 && Object.values(w.gates).every(g=>g.hp>0) &&
        (!upCost.boss || p.bossWinCur) && p.gold>=upCost.gold && p.tokens>=(upCost.tokens || 0) && G.hasWallMaterials(upCost);
      fortHtml=`<div class="def-fort-box">
        <div class="def-fort-group">
          <span class="def-fort-label">${gName} 내구 ${gate.hp}/${gMax} · 방어 ${G.gateDefOf(w,side)}${gate.mod?` · ${D.FORTIFY.gateMods[gate.mod]?.name}`:''}</span>
          <div class="def-btn-grid-2">
            <button type="button" data-def-act="gateRepair" data-side="${side}" ${gLocked || !gate.hp || !gRepCost || p.gold<=0?'disabled':''}>🔧 ${gName} 수리 (${gMiss>0?Math.min(gRepCost,p.gold)+'G':'멀쩡함'})</button>
            <button type="button" data-def-act="wallRepair" ${wMiss<=0 || !w.hp || G.wallLocked() || p.gold<=0?'disabled':''}>🧱 성벽 수리 (${wMiss>0?Math.min(wCost,p.gold)+'G':'멀쩡함'})</button>
          </div>
        </div>
        ${G.pilotSide(side)?`
          <div class="def-fort-group">
            <span class="def-fort-label">성문 개조 · 문 앞 쐐기 목책</span>
            <div class="def-btn-grid-2">${mkFortBtns('gateMod',{gateModSide:side})}${mkFortBtns('outwork',{outworkSide:side})}</div>
          </div>
          ${G.fortifyActions({roadPostSide:side},p,world).length?`
          <div class="def-fort-group">
            <span class="def-fort-label">길목 초소 (${G.fortifyHint({roadPostSide:side})})</span>
            <div class="def-btn-grid-2">${mkFortBtns('roadPost',{roadPostSide:side})}</div>
          </div>`:''}
        `:''}
        <div class="def-fort-group">
          <span class="def-fort-label">공용 성벽 ${w.lv}단 (${D.WALL.text[w.lv-1]})${upCost?` → ${w.lv+1}단 (${upCost.gold}G${upCost.tokens?`·증표${upCost.tokens}`:''})`:' · 최고 단계'}</span>
          ${upCost?`<button type="button" class="def-full-btn" data-def-act="wallUpgrade" ${canUp?'':'disabled'}>🏰 성벽 ${w.lv+1}단계 증축 (${inCastleNow?upCost.gold+'G':'성안에서 가능'})</button>`:''}
        </div>
      </div>`;
    }

    function renderSlotCard(slotIdx, roleTitle, branchKey) {
      const df=ds[slotIdx];
      const plus=slotPlus[slotIdx] | 0;
      const locked=G.slotLocked(slotIdx);
      const maxHp=df?G.facilityHp(df):0;
      const curHp=df?(df.hp ?? maxHp):0;
      const isMain=G.isMainGateSlot(slotIdx);
      const kinds=branchKey?D.DEFENSE.branches[branchKey]:G.slotAllowedKinds(slotIdx,df,world);
      const allChoices=df?.t && !kinds.includes(df.t)?[...kinds,df.t]:kinds;
      const gridCls=allChoices.length===3?'def-btn-grid-3':'def-btn-grid-2';
      const cardTone=branchKey==='magic'?'is-magic':branchKey==='bolt'?'is-bolt':'';
      const stageBadge=!df?'미설치':basin?((df.lv | 0)<=0?'기본형':(df.lv | 0)>1?`옛 ${df.lv}단`:'특화형'):(df.lv | 0)<=0?'Lv0 기본':`${df.lv}단계`;
      const hpBadge=!df?'빈 자리':curHp<=0?`고장 복구 ${Math.ceil(df.down || D.FRONT.facilityDown)}s`:`내구 ${Math.ceil(curHp)}/${maxHp}`;
      const baseKind=isMain?G.slotBaseKind(slotIdx):null;
      const btnsHtml=allChoices.map(kind=>{
        const T=D.DEFENSE[kind];
        const same=df?.t===kind;
        const cost=G.defCost(slotIdx,kind,w);
        const cornerBlock=kind==='oil' && slotIdx<4;
        const sName=T.short || T.baseName || T.name;
        if (basin) {   // v2.08b: 같은 형태 금화 단계 올리기 대신 강화 모루(자리 +N) 하나로만 강해진다
          if (same) return `<button type="button" class="def-tower-btn is-active" disabled><b>${T.icon} ${sName}</b><small>사용 중 · 자리 +${plus}</small></button>`;
          if (kind===baseKind && df) return `<button type="button" class="def-tower-btn" data-def-act="resetBase" data-slot="${slotIdx}" ${locked?'disabled':''}><b>${T.icon} ${sName}</b><small>기본형 복귀 0G</small></button>`;
          const dis=locked || cornerBlock || cost==null || p.gold<cost;
          return `<button type="button" class="def-tower-btn" data-def-act="build" data-slot="${slotIdx}" data-kind="${kind}" ${dis?'disabled':''}><b>${T.icon} ${sName}</b><small>${cornerBlock?'망루 불가':`${df?'형태 교체':'설치'} ${cost}G`}</small></button>`;
        }
        const disabled=locked || cornerBlock || cost==null || p.gold<cost;
        const sub=cornerBlock?'망루 불가':cost==null?'최고 단계':same?`${(df.lv | 0)<=0?'1단 강화':`${df.lv+1}단 강화`} ${cost}G`:`${df?'형태 교체':'설치'} ${cost}G`;
        return `<button type="button" class="def-tower-btn${same?' is-active':''}" data-def-act="build" data-slot="${slotIdx}" data-kind="${kind}" ${disabled?'disabled':''}>
          <b>${T.icon} ${sName}</b>
          <small>${sub}</small>
        </button>`;
      }).join('');

      const extras=[];
      if (df?.t==='herb') {
        const lowDepot=(world.depot?.red || 0)<=D.DEFENSE.herb.reserve;
        extras.push(`<button type="button" class="def-full-btn" data-def-act="toggle" data-slot="${slotIdx}">♧ 약초 솥 ${df.on?'켜짐 (눌러서 끄기)':'꺼짐 (눌러서 켜기)'}${lowDepot?' · 창고 비축 50 이하 대기':''}</button>`);
      }
      if (isMain) {
        const base=G.slotBaseKind(slotIdx);
        if (!basin && df && (df.t!==base || (df.lv | 0)>0)) {
          extras.push(`<button type="button" class="def-full-btn" data-def-act="resetBase" data-slot="${slotIdx}" ${locked?'disabled':''}>↺ 기본 ${D.DEFENSE.baseLv0[base].name}(Lv0) 복귀 · 0G (자리 +${plus} 유지)</button>`);
        }
      } else if (df) {
        extras.push(`<button type="button" class="def-full-btn" data-def-act="remove" data-slot="${slotIdx}" ${locked?'disabled':''}>× 보조 포대 철거 (자리 +${plus} 유지)</button>`);
      }
      if (df && curHp<maxHp) {
        const repCost=Math.ceil((maxHp-curHp)/D.FRONT.repairPerGold);
        const canReach=G.inTown(p.x,p.y) || !!G.S.interior || G.S.region===1 && Math.hypot(p.x-(D.FIELD1.town.x0+19),p.y-(D.FIELD1.town.y0+19))<28;
        extras.push(`<button type="button" class="def-full-btn" data-def-act="repair" data-slot="${slotIdx}" ${!canReach || p.gold<repCost?'disabled':''}>🔧 포대 수리 (${repCost}G)</button>`);
      }
      if (basin && df) {
        const pickKey=isMain?G.slotBranchOf(slotIdx):'slot:'+slotIdx;
        extras.push(`<button type="button" class="def-full-btn def-to-anvil" data-def-act="pick" data-pick="${pickKey}" aria-pressed="${defensePick===pickKey}">⚒ 이 자리만 강화 모루에 올리기 (+${plus}${plus>=D.DEFENSE.plus.max?' 최고':` ▸ +${plus+1}`})</button>`);
      }

      return `<section class="defense-card ${cardTone}${basin?' grade-'+defenseGradeOf(plus).tier:''}" data-slot-card="${slotIdx}">
        <div class="def-card-head">
          <span class="def-card-title">${roleTitle}</span>
          <span class="def-slot-pill">${D.DEFENSE.slots[slotIdx]} · ${basin?defenseGradeChip(plus):'자리 +'+plus}</span>
        </div>
        <div class="def-meta-lines">
          <div class="def-stat-main">${df?`${D.DEFENSE[df.t]?.icon || ''} ${G.towerDisplayName(df)} (${stageBadge})`:'빈 보조 포대'} · ${hpBadge}${locked?' · 최근 피격 잠김':''}</div>
          <div class="def-stat-sub">${defenseTowerStatLine(df,slotIdx)}</div>
        </div>
        <div class="${gridCls}">${btnsHtml}</div>
        ${extras.join('')}
      </section>`;
    }

    const [slot0,slot1]=D.DEFENSE.gateSlots[side];
    const auxIds=D.DEFENSE.auxBySide[side] || [];
    const auxSection=w.lv<D.DEFENSE.auxUnlockWallLv
      ? `<div class="def-aux-locked">🔒 모서리 망루 4칸 + 보조 포대 4칸은 성벽 ${D.DEFENSE.auxUnlockWallLv}단계부터 열립니다 (현재 ${w.lv}단계)</div>`
      : `<button type="button" class="def-full-btn defense-aux-toggle" data-def-act="toggleAux" aria-expanded="${defenseAuxOpen}">${defenseAuxOpen?'▴ 보조 포대 접기':'▾ 보조 포대 펼치기'} (${gName} 망루·보조 2칸 / 전체 8칸)</button>
         ${defenseAuxOpen?auxIds.map((idx,k)=>renderSlotCard(idx,k===0?`🏰 ${gName} 모서리 망루`:`🧱 ${gName} 외벽 보조포대`,null)).join(''):''}`;

    // v2.34d 디펜스 D-1: 정찰 패 + 북 울리기 + 수성 장부(최근 5줄) + 밀린 수리 한 번에
    // v2.34o 디펜스 D-3 2부(나): 초소 카드 — 그 문 성벽 자리 2석(원거리 길드원)·문 수비 파티를 지휘소에서 바로 배정
    const renderPostCard=side=>{
      const g=G.S.p.guild;
      if (!g) return '';
      const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
      const seats=D.WALL_POSTS.map((post,i)=>post.side===side?i:-1).filter(i=>i>=0);
      const nameOf=id=>{const a=g.roster.find(x=>x.id===id);return a?`${esc(a.name)} · ${G.guildClasses[a.cls].name}${a.hp>0?'':' (회복 중)'}`:'';};
      const seatBtn=i=>{const id=g.posts[i];return `<button type="button" class="def-post-seat${defensePostPick===i?' on':''}" data-def-act="postSeat" data-seat="${i}">${id!=null?'🏹 '+nameOf(id):'＋ 성벽 '+(seats.indexOf(i)+1)+'번 자리'}</button>`;};
      let pick='';
      if (defensePostPick!=null && seats.includes(defensePostPick)) {
        const cur=g.posts[defensePostPick];
        const rows=g.roster.filter(a=>G.guildClasses[a.cls].wall && a.id!==cur).map(a=>{
          const why=G.guildPostReason(defensePostPick,a.id),at=g.posts.indexOf(a.id),from=at>=0?D.WALL_POSTS[at]?.side:null;
          // v2.34s 다른 자리 근무자는 '옮기기'로 표시(보수 없음 — 코덱스 14-8)
          const tag=why?esc(why):from!=null?`${from===side?'이 문':DEF_GATE_NAMES[from]} 근무 중 · 옮기기 0G`:`보수 ${G.guildPay([a])}G`;
          return `<button type="button" class="def-post-pick" data-def-act="postPut" data-id="${a.id}" ${why?'disabled':''}>${esc(a.name)} · ${G.guildClasses[a.cls].name} Lv${a.lv||1} <small>${tag}</small></button>`;}).join('');
        pick=`<div class="def-post-list">${rows || '<p class="def-scout-sub">원거리 길드원이 없어요 — 길드에서 궁수·석궁·법사를 모집하세요</p>'}
          ${cur!=null?`<button type="button" class="def-post-pick" data-def-act="postPut" data-id="">↩ ${nameOf(cur)} 내리기</button>`:''}</div>`;
      }
      const party=g.parties.findIndex(pt=>pt.mission?.type==='gate' && pt.mission.target===side);
      const idle=g.parties.map((pt,i)=>({pt,i})).filter(({pt})=>!pt.mission && pt.ids.length);
      const gateLine=party>=0?`⚔ 파티 ${party+1} 문 수비 중 · ${g.parties[party].ids.length}명`:idle.length?'':'문 수비 파티 없음 · 길드에서 파티를 꾸리면 여기서 보낼 수 있어요';
      const guards=G.scoutGuards?.(side) ?? 0, watch=G.scoutWatch?.(side);   // v2.34s 정찰 판정과 같은 셈(살아 있는 사람 + 기동대 — 코덱스 14-9)
      return `<section class="defense-card defense-post-card">
        <div class="def-card-head"><span class="def-card-title">🛡 초소 · 길드원 배치</span><span class="def-slot-pill">수비 ${guards}명${guards<D.DEFENSE.scout3.guards?` · 망루+${D.DEFENSE.scout3.guards}명이면 정찰 3단`:!watch?' · 망루가 있어야 정찰 3단':''}</span></div>
        <div class="def-btn-grid-2">${seats.map(seatBtn).join('')}</div>
        ${pick}
        ${gateLine?`<p class="def-scout-sub">${gateLine}</p>`:''}
        ${party<0?idle.map(({i,pt})=>`<button type="button" class="def-full-btn" data-def-act="postParty" data-party="${i}">⚔ 파티 ${i+1}(${pt.ids.length}명) ${DEF_GATE_NAMES[side]} 수비로 보내기</button>`).join(''):''}
      </section>`;
    };
    const renderScoutCard=side=>{
      const R=D.DEFENSE.scout, r=scouts.find(x=>x.side===side), lv=r?r.level:0;
      const others=scouts.filter(x=>x.side!==side && x.stage);
      const jobs=G.repairJobs?.() || [], due=jobs.filter(j=>j.cost && !j.state.repair), outerDown=new Set(due.filter(j=>!j.key.includes('-') && j.key!=='wall' && j.key!=='innerWall' && !j.state.hp).map(j=>j.key)), cost=due.filter(j=>!(j.key.startsWith('inner-') && outerDown.has(j.key.slice(6)))).reduce((n,j)=>n+j.cost,0);   // v2.34h 무너진 외문 비용에 내문이 이미 포함
      const log=(world.lastDefenseLog || []).slice(0,5);
      const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
      const aft=G.aftermathOf?.(world),AF=aft && D.DEFENSE.aftermath[aft.step];   // v2.34n 패배 계단 후유증
      const afterFx=AF?[AF.respawnAdd?`문지기 부활 +${AF.respawnAdd}초`:'',AF.well<1?`우물 -${Math.round((1-AF.well)*100)}%`:''].filter(Boolean).join(' · '):'';
      const drumTxt=!r?'🥁 북 울리기 · 이미 예고됐거나 싸우는 중':r.canCall?`🥁 북 울려 바로 부르기 · 보상 +${Math.round(R.earlyBonus*100)}%`:`🥁 북 울리기 · ${Math.round(R.earlyCallAt*100)}%부터 보상 +${Math.round(R.earlyBonus*100)}% (지금 ${Math.round(r.ratio*100)}%)`;
      // v2.34k 안티 TOP6: 정찰 줄 → 구멍 판독 → 북 → 밀린 수리 → 다른 문 → 장부(최근 1줄, 제목 눌러 5줄)
      return `<section class="defense-card defense-scout-card">
        <div class="def-card-head"><span class="def-card-title">🔭 정찰 보고</span><span class="def-slot-pill">눈금 ${lv}단${lv<2?' · 망루·수비 시 +1단':lv<3?` · 수비 ${D.DEFENSE.scout3.guards}명이면 3단`:''}${w.streak?` · 🧱${w.streak}연승`:''}</span></div>
        <p class="def-scout-line stage-${r?.stage||0}">${r?esc(r.text):`${DEF_GATE_NAMES[side]}: 침공이 이미 예고됐거나 싸우는 중 — 맨 위 경보 띠를 보세요`}</p>
        ${r?.intel?`<p class="def-scout-intel">🔎 ${esc(r.intel)}</p>`:''}
        ${r?.gap?`<p class="def-scout-gap${r.gap.hole?' hole':''}"${r.gap.hole?' data-def-act="room" data-room="towers"':''}>${esc(r.gap.text)}${r.gap.hole?' ▸':''}</p>`:''}
        <button type="button" class="def-full-btn def-drum-btn" data-def-act="drum" data-side="${side}" ${r?.canCall?'':'disabled'}>${drumTxt}</button>
        <button type="button" class="def-full-btn" data-def-act="repairAll" ${cost?'':'disabled'}>🔧 밀린 수리 전부 맡기기${cost?` · ${due.length}곳 ${cost}G`:' · 없음'}</button>
        ${aft?`<p class="def-after-line">🩹 ${DEF_GATE_NAMES[aft.side]} ${AF.name} 후유증 · ${afterFx} · ${Math.ceil(aft.until-world.t)}초</p>${AF.fee?`<button type="button" class="def-full-btn" data-def-act="settle">🩹 성채 수습 · ${AF.fee}G${aft.step<3?' (또는 밀린 수리)':''}</button>`:''}`:''}
        ${others.length?`<p class="def-scout-sub">${others.map(x=>esc(x.text)).join('<br>')}</p>`:''}
        <details class="def-ledger"><summary><b>📜 수성 장부</b> <small>${log.length?esc(log[0]):'아직 기록 없음'}</small></summary>${log.map(t=>`<span>${esc(t)}</span>`).join('')}</details>
      </section>`;
    };
    const bodyEl=$('defense-sheet-body');
    if (bodyEl) {
      const prevScroll=[...bodyEl.querySelectorAll('.defense-overview-col, .defense-towers-col')].map(el=>el.scrollTop).concat(bodyEl.scrollTop);
      const gi0=gateInfo(side);
      const sideNames=side==='east'||side==='west'?['북쪽','남쪽']:['서쪽','동쪽'];
      const segTxt=w.segs?['L','R'].map((lr,k)=>{ const key=side+'_'+lr; return `${sideNames[k]} 벽 ${w.breachSeg===key?'무너짐':Math.round(w.segs[key]*100)+'%'}`; }).join(' · '):'';
      const roomBtn=(k,n)=>`<button type="button" data-def-act="room" data-room="${k}" aria-pressed="${defenseRoom===k}">${n}</button>`;
      bodyEl.className='defense-sheet-body room-'+defenseRoom;
      const ledgerOpen=!!bodyEl.querySelector('.def-ledger')?.open;   // v2.34m 코덱스 7: 다시 그려도 펼친 장부 유지
      bodyEl.innerHTML=`
        <div class="def-drawer-head"><b>${gName}</b><span>${theme.armorName} · 문 ${gi0.pct<=0?'붕괴':gi0.pct+'%'} · 문지기 ${aliveCnt}/${hg.count}${gi0.foes?` · 적 ${gi0.foes}`:''}${segTxt?`<br><small class="def-seg-line">${segTxt}</small>`:''}</span></div>
        <nav class="def-rooms" aria-label="서랍">${roomBtn('forge','단련')}${roomBtn('towers','포대')}${roomBtn('gate',scouts.some(r=>r.side===side && r.canCall)?'정찰·🥁':'정찰·정비')}</nav>
        <div class="defense-overview-col">
          <div class="defense-note-strip" role="status">${defenseNote || `${gName}: 중장 문지기 2명(${theme.armorName}) + 기본 석궁·마법 타워 수비 중 · 타워 교체 시 자리 강화 유지`}</div>
          ${basin?renderDefenseAnvil(G,D,p,world,w,side):''}
          <section class="defense-card defense-guard-card${basin?' grade-'+defenseGradeOf(gPlusNow).tier:''}">
            <div class="def-card-head">
              <span class="def-card-title">🛡 ${gName} 풀아머 문지기 ×${hg.count}</span>
              <span class="def-slot-pill" style="border-color:${theme.ring}">${theme.armorName} · ${basin?defenseGradeChip(gPlusNow):'자리 +'+gPlusNow}</span>
            </div>
            <div class="def-guard-row">
              <canvas class="def-guard-canvas" width="48" height="48" data-guard-side="${side}" aria-hidden="true"></canvas>
              <div class="def-meta-lines">
                <div class="def-stat-main">${guardStatus}</div>
                <div class="def-stat-sub">체력 각 ${gSpecNow.hp}(중갑 감쇄 25%) · 문당 ${hg.count*gSpecNow.block}기 저지 · 화력 ${gSpecNow.damage}(${gSpecNow.every}s) · ${gSpecNow.respawn}초 자동 복귀</div>
              </div>
            </div>
            ${basin?`<button type="button" class="def-full-btn def-to-anvil" data-def-act="pick" data-pick="guard" aria-pressed="${defensePick==='guard'}">⚒ 문지기만 강화 모루에 올리기 (+${gPlusNow}${gPlusNow>=D.DEFENSE.plus.max?' 최고':` ▸ +${gPlusNow+1}`})</button>`:''}
          </section>
          ${basin?renderScoutCard(side)+renderPostCard(side):''}
          <section class="defense-card defense-quick-box">
            <div class="def-card-head">
              <span class="def-card-title">📯 현장 지휘 · 성문 정비</span>
              <span class="def-slot-pill">기동대 ${cmd?`${cmd.alive}/${cmd.total}명`:'대기'}</span>
            </div>
            <div class="def-btn-grid-2">
              <button type="button" data-def-act="horn" data-side="${side}" ${canHorn?'':'disabled'}>${hornLabel}</button>
              <button type="button" data-def-act="viewGate" data-side="${side}" ${G.S.region===1 && !G.S.interior?'':'disabled'}>👁 ${gName} 시점 보기</button>
            </div>
            <button type="button" class="def-full-btn" data-def-act="toggleFort" aria-expanded="${defenseFortOpen}">${defenseFortOpen?'▴ 성문·길초소·성벽 정비 접기':`▾ ${gName}·길초소·성벽 정비 펼치기 (${gate.hp}/${gMax})`}</button>
            ${fortHtml}
          </section>
        </div>
        <div class="defense-towers-col">
          ${renderSlotCard(slot0,'🏹 첫째 포대 · 석궁 갈래','bolt')}
          ${renderSlotCard(slot1,'🔮 둘째 포대 · 마법 갈래','magic')}
          ${auxSection}
        </div>`;
      if (ledgerOpen) { const lg=bodyEl.querySelector('.def-ledger'); if (lg) lg.open=true; }
      paintGuardCanvases(bodyEl);
      if (!force || defenseKeepScroll) {
        const cols=[...bodyEl.querySelectorAll('.defense-overview-col, .defense-towers-col')];
        cols.forEach((el,k)=>{ if (prevScroll[k]!=null) el.scrollTop=prevScroll[k]; });
        bodyEl.scrollTop=prevScroll.at(-1) || 0;
      }
      defenseKeepScroll=false;
    }
  }
  ui.openDefenseSheet=(side,pick)=>{
    const G=window.GAME;
    if (!G?.S) return false;
    const p=G.S.world?.localActor || G.S.p;
    if (!p || p.dead) return false;
    dismissHomeBarHint(p);
    ui.closeHeroSheet?.(true);
    ui.closePartySheet?.(true);
    if (mapShowing) closeWorldMap();
    if ($('pane-inn')?.open) $('pane-inn').close();
    if (!$('shop')?.classList.contains('hidden')) $('shop').classList.add('hidden');
    const dlg=$('defense-sheet'), wasOpen=!!dlg?.open;
    const w=G.wallOf(1,G.S.world);
    if (['east','south','west','north'].includes(side)) defenseSide=side;
    else if (!wasOpen) defenseSide=pickDefaultDefenseSide(G,w);
    if (!wasOpen) defenseNote='';
    if (!wasOpen) {   // v2.34k 안티 TOP1: 공성 중이거나 그 문 징후·밀린 수리가 있으면 정찰·정비 서랍부터
      const fight=G.S.sieges?.some(x=>x.side===defenseSide && (x.mons?.some(m=>!m.dead) || x.invasion?.remaining || x.tunnels?.length));   // v2.34m 코덱스 8: 2파 대기·땅굴 이동도 전투
      const sign=(G.scoutReports?.(G.S.world) || []).some(r=>r.side===defenseSide && r.stage>=1);
      const mine=k=>k===defenseSide || k==='inner-'+defenseSide || k==='wall' || k==='innerWall';   // 그 문과 공용 성벽만
      const due=(G.repairJobs?.() || []).some(j=>j.cost && !j.state.repair && mine(j.key));
      defenseRoom=fight || sign || due?'gate':'forge';
    }
    if (typeof pick==='string' && /^(gate|guard|bolt|magic|slot:\d+)$/.test(pick)) defensePick=pick;
    else if (!wasOpen) defensePick='gate';
    if (String(defensePick).startsWith('slot:') && w.lv>=DATA.DEFENSE.auxUnlockWallLv) defenseAuxOpen=true;
    renderDefenseSheet(p,true);
    if (!wasOpen && dlg) {
      G.SFX?.uiTap?.('open');
      if (typeof dlg.showModal==='function') dlg.showModal();
      else dlg.open=true;
    }
    return true;
  };
  ui.closeDefenseSheet=(silent=false)=>{
    const dlg=$('defense-sheet');
    if (!dlg?.open) return;
    if (typeof dlg.close==='function') dlg.close();
    else dlg.open=false;
    if (!silent) window.GAME?.SFX?.uiTap?.('close');
  };
  function bindDefenseSheetControls(G) {
    const band=$('invasion-band');
    if (band) band.onclick=()=>{
      if (band.hidden || !G.S) return;
      const sg=G.S.sieges?.find(s=>s?.invasion || s?.outbreak) || G.S.sieges?.[0];
      ui.openDefenseSheet(sg?.side);
    };
    const wallOpenBtn=$('wall-defense-open');
    if (wallOpenBtn) wallOpenBtn.onclick=()=>ui.openDefenseSheet();
    const dlg=$('defense-sheet');
    if (!dlg) return;
    if (dlg.addEventListener) dlg.addEventListener('keydown',e=>{
      if (e.key==='Escape') { e.preventDefault(); ui.closeDefenseSheet(); return; }
      e.stopPropagation();
    });
    dlg.onclick=e=>{
      const p=G.S?.world?.localActor || G.S?.p;
      if (!p) return;
      const gateBtn=e.target?.closest?.('[data-def-gate]');
      if (gateBtn) {
        const s=gateBtn.dataset.defGate;
        if (['east','south','west','north'].includes(s)) {
          defenseSide=s;
          defenseNote='';
          defensePick='gate';
          G.SFX?.uiTap?.('tab');
          renderDefenseSheet(p,true);
        }
        return;
      }
      const btn=e.target?.closest?.('[data-def-act]');
      if (!btn || btn.disabled) return;
      const act=btn.dataset.defAct;
      if (act==='close') { ui.closeDefenseSheet(); return; }
      if (act==='room') {
        if (['forge','towers','gate'].includes(btn.dataset.room)) defenseRoom=btn.dataset.room;
        G.SFX?.uiTap?.('tab');
        renderDefenseSheet(p,true);
        $('defense-sheet-body')?.scrollTo?.(0,0);
        return;
      }
      if (act==='pick') {
        defenseRoom='forge';
        const pk=btn.dataset.pick;
        if (/^(gate|guard|bolt|magic|slot:\d+)$/.test(pk || '')) defensePick=pk;
        G.SFX?.uiTap?.('tab');
        renderDefenseSheet(p,true);
        $('defense-sheet-body')?.querySelector('.defense-anvil')?.scrollIntoView?.({block:'nearest'});
        return;
      }
      if (act==='enhance') {
        const s=defenseSide, spec=defensePickSpec(s);
        const action=spec.pick==='gate'?{type:'castleDefense',actorId:p.id,op:'enhanceGate',side:s}:
          spec.pick==='guard'?{type:'castleDefense',actorId:p.id,op:'enhance',target:'guard',side:s}:
          {type:'castleDefense',actorId:p.id,op:'enhance',target:'slot',slot:spec.pick==='slot'?spec.slot:DATA.DEFENSE.gateSlots[s][spec.pick==='bolt'?0:1]};
        const before=p.lastDefEnhance?.seq || 0;
        const ok=G.dispatch(action);
        const le=p.lastDefEnhance;
        if (ok && le && le.seq!==before) {
          if (le.okN) G.SFX?.forgeHammer?.(le.tier==='awaken'?'awaken':le.tier==='manifest'?'manifest':false,'');
          else G.SFX?.uiTap?.('close');
          defenseNote='';   // 결과는 모루 안 결과 띠에 한 번만 보인다
        } else {
          const last=G.S.log?.[G.S.log.length-1];
          defenseNote=last?.msg || '강화할 수 없습니다.';
        }
        defenseKeepScroll=true;
        renderDefenseSheet(p,true);
        return;
      }
      if (act==='toggleAux') {
        defenseAuxOpen=!defenseAuxOpen;
        G.SFX?.uiTap?.('tab');
        renderDefenseSheet(p,true);
        return;
      }
      if (act==='toggleFort') {
        defenseFortOpen=!defenseFortOpen;
        G.SFX?.uiTap?.('tab');
        renderDefenseSheet(p,true);
        return;
      }
      if (act==='viewGate') {
        const s=btn.dataset.side || defenseSide;
        ui.closeDefenseSheet(true);
        G.openGateCamera?.(s);
        return;
      }
      if (act==='drum') {   // v2.34d
        const s=btn.dataset.side || defenseSide, r=G.dispatch({type:'castleDefense',actorId:p.id,op:'drum',side:s});
        defenseNote=r===true?`🥁 ${DEF_GATE_NAMES[s]} 북을 울렸습니다 — 곧 적이 출발합니다.`:String(r || '북을 울릴 수 없어요');
        renderDefenseSheet(p,true); return;
      }
      if (act==='postSeat') {   // v2.34o 초소 자리 고르기(다시 누르면 닫힘)
        const i=+btn.dataset.seat;defensePostPick=defensePostPick===i?null:i;
        renderDefenseSheet(p,true); return;
      }
      if (act==='postPut' && defensePostPick!=null && DATA.WALL_POSTS[defensePostPick]?.side===defenseSide) {   // v2.34s 지금 보는 문의 자리만
        const id=btn.dataset.id===''?null:+btn.dataset.id, ok=G.guildPost(defensePostPick,id);
        defenseNote=ok?(id==null?'↩ 성벽 자리에서 내렸습니다.':'🏹 성벽 자리에 배치했습니다.'):(id!=null && G.guildPostReason(defensePostPick,id) || '배치할 수 없어요');
        if (ok) defensePostPick=null;
        renderDefenseSheet(p,true); return;
      }
      if (act==='postParty') {
        const ok=G.guildOrder(+btn.dataset.party,'gate',defenseSide,'front');
        defenseNote=ok?`⚔ 파티를 ${DEF_GATE_NAMES[defenseSide]} 수비로 보냈습니다.`:'파티를 보낼 수 없어요(회복 중·성벽 근무 중인 대원 확인)';
        renderDefenseSheet(p,true); return;
      }
      if (act==='settle') {   // v2.34n
        const r=G.dispatch({type:'castleDefense',actorId:p.id,op:'settle'});
        defenseNote=r===true?'🩹 성채를 수습했습니다.':String(r || '수습할 수 없어요');
        renderDefenseSheet(p,true); return;
      }
      if (act==='repairAll') {
        const r=G.repairAll?.();
        defenseNote=r===true?'🔧 밀린 수리를 전부 맡겼습니다.':String(r || '수리를 맡길 수 없어요');
        renderDefenseSheet(p,true); return;
      }
      if (act==='horn') {
        const s=btn.dataset.side || defenseSide;
        if (G.dispatch({type:'castleDefense',actorId:p.id,op:'horn',side:s})) {
          defenseNote=`📯 ${DEF_GATE_NAMES[s]} 기동대 명령을 갱신했습니다.`;
        }
        renderDefenseSheet(p,true);
        return;
      }
      if (act==='build' || act==='resetBase' || act==='remove' || act==='toggle' || act==='repair') {
        const slot=Number(btn.dataset.slot);
        const kind=btn.dataset.kind;
        const ok=G.dispatch({type:'castleDefense',actorId:p.id,op:act,slot,kind});
        if (ok) {
          const df=G.defsOf(G.wallOf(1,G.S.world))[slot];
          defenseNote=act==='resetBase'?`↺ ${DATA.DEFENSE.slots[slot]}: 기본 ${G.towerDisplayName(df)}(Lv0) 복귀 완료!`:
            act==='remove'?`× ${DATA.DEFENSE.slots[slot]}: 철거 완료`:
            act==='toggle'?`♧ ${DATA.DEFENSE.slots[slot]}: 약초 솥 ${df?.on?'켜짐':'꺼짐'}`:
            act==='repair'?`🔧 ${DATA.DEFENSE.slots[slot]}: 포대 수리 완료!`:
            `✨ ${DATA.DEFENSE.slots[slot]}: ${G.towerDisplayName(df)} ${df?.lv || 1}단계 배치 완료!`;
        }
        renderDefenseSheet(p,true);
        return;
      }
      if (act==='gateRepair') {
        const s=btn.dataset.side || defenseSide;
        if (G.dispatch({type:'gateRepair',actorId:p.id,side:s,debt:false})) {
          defenseNote=`🔧 ${DEF_GATE_NAMES[s]} 수리를 마쳤습니다.`;
        }
        renderDefenseSheet(p,true);
        return;
      }
      if (act==='wallRepair') {
        if (G.dispatch({type:'castleDefense',actorId:p.id,op:'wallRepair',debt:false})) {
          defenseNote='🧱 공용 성벽을 수리했습니다.';
        }
        renderDefenseSheet(p,true);
        return;
      }
      if (act==='wallUpgrade') {
        if (G.dispatch({type:'castleDefense',actorId:p.id,op:'wallUpgrade'})) {
          defenseNote=`🏰 성벽 ${G.wallOf(1,G.S.world).lv}단계 증축 완료!`;
        }
        renderDefenseSheet(p,true);
        return;
      }
      if (act==='fortify') {
        const s=btn.dataset.side || defenseSide;
        if (G.dispatch({type:'fortify',actorId:p.id,side:s,target:btn.dataset.target,key:btn.dataset.key})) {
          defenseNote=`🛡 ${DEF_GATE_NAMES[s]} 방어 설비를 정비했습니다.`;
        }
        renderDefenseSheet(p,true);
      }
    };
  }
  ui.openInn=(actor,world)=>{
    const tea=$('inn-tea'), guild=GAME.guildOf(actor);
    const left=Math.ceil((actor.innRestUntilCd || 0)-world.t);
    tea.textContent=left>0 ? '약차 준비 중 · '+left+'초' : '약차 마시기 · '+(actor.lv<=5 || actor.gold<10 && actor.hp<=actor.maxhp*.3?'무료':'10 G');
    tea.disabled=left>0 || GAME.townUnderAttack();
    syncFieldPartyBtn($('inn-party'),actor,world);
    if ($('inn-party-open')) $('inn-party-open').hidden=!GAME.canManageFieldParty(actor,world) || GAME.townUnderAttack();
    const highest=list=>Math.max(0,...(list || []).map((done,i)=>done?i:0));
    const records=[['총 처치',actor.kills],['마신 물약',actor.potsUsed],['마을 명성',actor.renown],
      ['돌파 스테이지',Math.max(highest(actor.cleared),...Object.values(actor.prog || {}).map(r=>highest(r.cleared)))],
      ['던전 최고층',Math.max(0,...Object.values(actor.dungeons || {}).map(r=>r.best || 0))],
      ['지역 탑 최고층',Math.max(0,...Object.values(actor.towerBest || {}))],['바람 고개 승리',actor.passWins || 0],
      ['마차 파손 병수',actor.settledCartBroken || 0],['길드','Lv.'+(guild.level || 1)+' · 대원 '+guild.roster.length+'명'],
      ['약차 휴식',actor.innVisits || 0]];
    { const r=actor.demonSiege?.reign;if(r?.reigns)records.push(['마왕 통치',(r.on?'👑 통치 중 '+r.weeks+'주 · ':'')+'즉위 '+r.reigns+'번 · 막아 낸 도전 '+r.defends+' · 최다 연속 '+r.best]); }   // v2.50a
    { const ds=actor.demonSiege;if(ds?.throne?.firstEver){const b=Object.entries(ds.tierBestSec||{}).filter(([,s])=>s>0).sort((a,b)=>b[0]-a[0])[0];records.push(['심연 마왕성','최고 '+ds.maxTier+'단'+(b?' · '+b[0]+'단 최단 '+Math.floor(b[1]/60)+':'+String(Math.round(b[1]%60)).padStart(2,'0'):'')]);} }   // v2.49d
    for(const line of world.lastDefenseLog || [])records.push(['수성 장부',String(line).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')]);
    const html=records.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('');
    if ($('inn-records').dataset.rows!==html) {
      $('inn-records').dataset.rows=html;$('inn-records').innerHTML=html;
    }
    if (!$('pane-inn').open) {ui.closeHeroSheet?.(true);ui.closePartySheet?.(true);ui.closeDefenseSheet?.(true);$('inn-message').textContent='';$('pane-inn').showModal();}
  };
  ui.toggleShop = () => {
    const G = window.GAME;
    if (!G.S) return;
    const el = $('shop');
    if (G.S.interior && el.classList.contains('hidden')) {
      if ($('pane-inn').open) $('pane-inn').close();
      else G.dispatch({type:'roomService',actorId:G.S.localId});
      return;
    }
    if (el.classList.contains('hidden') && G.atEscortCamp()) { ui.openShop('camp'); return; }
    if (el.classList.contains('hidden') && !canOpenTab(activeShopTab, activeShopBuilding)) {
      if ((!G.S.homeland?.active && !DATA.worldRegion(G.S.region).meadow && activeShopTab!=='camp') || !G.inTown(G.S.p.x,G.S.p.y) || !canOpenTab('shop')) return;
      setShopTab('shop');
    }
    if (el.classList.contains('hidden') && !G.inTown(G.S.p.x, G.S.p.y)) {
      G.S.log.push({ msg: '상점은 마을 안에서만 열린다.', cls: 'bad' });
      ui.dirty = true;
      return;
    }
    if (el.classList.contains('hidden')) {ui.closeHeroSheet?.(true);ui.closePartySheet?.(true);ui.closeDefenseSheet?.(true);}
    const openingGuild=activeShopTab==='guild' && el.classList.contains('hidden');
    G.SFX.uiTap(el.classList.contains('hidden') ? 'open' : 'close');
    if (openingGuild) resetGuildView();
    el.classList.toggle('hidden');
    if (openingGuild) renderGuild(G.S.p);
    else if (!el.classList.contains('hidden')) { lastShopSig = ''; renderShop(G.S.p); }
    $('arrow-shop').style.display = G.S.p.cls === 'archer' ? '' : 'none';
    ui.dirty = true;
  };

  // 상점 가격(가방 강화 할인) + 연금술 작업대 카드 (단계 막대 · 재료 도트 아이콘 · 퐁! 연출)
  const MAT = { gold: '골드', jelly: '점액', fang: '송곳니' };
  const CONC_TIER = ['기본 루비 물약', '진한 루비 물약 (1단)', '황금 세공 물약 (2단)', '왕관 영약 (최고급)'];
  function effectText(k, lv, p) {
    const A = window.DATA.ALCHEMY[k];
    if (k === 'conc') return `빨강 ${GAME.potHeal('red',p,lv)} · 주황 ${GAME.potHeal('orange',p,lv)}`;
    if (k === 'combo') return lv ? `${A.need}연타 +${A.bonus[lv]} 회복` : '추가 회복 없음';
    if (k === 'bag') return `한도 ${A.max[lv]} · 빨강×50 ${A.redPack[lv]}G`;
    return '';
  }
  function haveMat(p, m) {
    return m === 'gold' ? p.gold : (p.inv[m] || 0);
  }
  function renderShop(p, upgradedKey, builtKey) {
    const G = window.GAME, D = window.DATA;
    const bld = G.S.world.bld || { bench: 0, shop: 0, smithy: 0, tower: 0 };
    for (const [id,value] of [['brew-status',G.brewStatus(p,G.S.world)],['brew-result',p.tidyResult]]) {
      const line=$(id);
      if (line) {line.hidden=!value;line.textContent=value || '';}
    }
    const wiz=HordeTrial.spellActor(p),brew=$('brew-color');
    $('brew-controls').hidden=!(wiz || G.twoSafeWeapon(p,G.S.world)) || !bld.bench;
    brew.textContent='숙성 · '+(p.cauldron?.brewColor==='red'?'빨강':'파랑')+' ⇄';
    brew.onclick=()=>{if(G.dispatch({type:'brewColor'})) renderShop(p);};
    const tidyText=$('tidy-label');
    if (tidyText) tidyText.textContent=formatTidyLabel(p);
    const shopToEquip=$('shop-to-equip');
    if (shopToEquip) {
      shopToEquip.hidden=!!(p.prologue?.townLesson===1);
      const eqDot=heroDotState(p).equip;
      shopToEquip.classList.toggle('has-dot',eqDot);
      const lbl=shopFromHeroSheet?'⚔ 장비창으로 돌아오기':'⚔ 장비창 열기 (장착 · 비교)';
      const sp=shopToEquip.querySelector('span');
      if (sp) sp.textContent=lbl; else shopToEquip.textContent=lbl;
    }
    const shopParty=$('shop-party');
    if (shopParty) {
      syncFieldPartyBtn(shopParty,p,G.S.world);
      shopParty.onclick=()=>{
        const n=G.fieldPartyOf(p).slots.length;
        if (G.dispatch({type:'fieldParty',op:n?'toggle':'recruit',actorId:G.S.localId})) {
          lastShopSig='';
          renderShop(p);
        }
      };
    }
    if ($('shop-party-open')) {
      $('shop-party-open').hidden=!!(p.prologue?.townLesson===1) || !G.canManageFieldParty(p,G.S.world) || G.townUnderAttack();
    }
    const mastery=$('red-mastery');
    let vial=$('glass-vial');   // v2.17 가벼운 유리 약병: 폭풍유리를 얻으면 정련 단추 옆에 보인다.
    if (!vial && mastery) { vial=document.createElement('button'); vial.id='glass-vial'; vial.type='button'; vial.className=mastery.className; mastery.after(vial); }
    if (vial) {
      const v=DATA.GLASS_VIAL, have=p.res?.[v.res] || 0;
      vial.hidden=G.S.region!==1 || !(have || p.cross?.glassVial);
      vial.disabled=!!p.cross?.glassVial || have<v.count || p.gold<v.gold;
      vial.textContent=p.cross?.glassVial ? '✓ 가벼운 유리 약병 · '+v.text : '가벼운 유리 약병 · 폭풍유리 '+have+'/'+v.count+' + '+v.gold+'골드 · '+v.text;
      vial.onclick=()=>{G.dispatch({type:'glassVial'}); lastShopSig=''; renderShop(p);};
    }
    let still=$('overheat-still');   // v2.18 과열 증류기: 백열 유황을 얻으면 보인다.
    if (!still && vial) { still=document.createElement('button'); still.id='overheat-still'; still.type='button'; still.className=vial.className; vial.after(still); }
    if (still) {
      const v=DATA.OVERHEAT_STILL, have=p.res?.[v.res] || 0, ready=!!(p.cross?.mireWeapon || p.cross?.mireArmor);
      still.hidden=G.S.region!==1 || !(have || p.cross?.overheat);
      still.disabled=!!p.cross?.overheat || !ready || have<v.count || p.gold<v.gold;
      still.textContent=p.cross?.overheat ? '✓ 과열 증류기 · '+v.text : '과열 증류기 · 백열 유황 '+have+'/'+v.count+' + '+v.gold+'골드'+(ready?'':' (연꽃 단조 먼저)')+' · '+v.text;
      still.onclick=()=>{G.dispatch({type:'overheatStill'}); lastShopSig=''; renderShop(p);};
    }
    let cool=$('cooling-still');   // v2.19 급속 냉각 증류기: 청빙 결정을 얻으면 보인다.
    if (!cool && still) { cool=document.createElement('button'); cool.id='cooling-still'; cool.type='button'; cool.className=still.className; still.after(cool); }
    if (cool) {
      const v=DATA.COOLING_STILL, have=p.res?.[v.res] || 0, resin=p.res?.frostResin || 0;
      cool.hidden=G.S.region!==1 || !(have || p.cross?.coolingStill);
      cool.disabled=!!p.cross?.coolingStill || have<v.count || resin<v.extra.frostResin || p.gold<v.gold;
      cool.textContent=p.cross?.coolingStill ? '✓ 급속 냉각 증류기 · '+v.text : '급속 냉각 증류기 · 청빙 결정 '+have+'/'+v.count+' + 서리 송진 '+resin+'/'+v.extra.frostResin+' + '+v.gold+'골드 · '+v.text;
      cool.onclick=()=>{G.dispatch({type:'coolingStill'}); lastShopSig=''; renderShop(p);};
    }
    mastery.hidden=G.S.region!==1 || p.lv<19;
    if (!mastery.hidden) {
      mastery.disabled=+p.up.redMastery===2 ? !(p.lv>=26 && p.gold>=700 && p.res?.frostResin>=8) : !!p.up.redMastery && !(+p.up.redMastery===1 && p.lv>=23 && p.gold>=450 && p.res?.blackIron>=6);
      mastery.textContent=p.up.redMastery===3 ? '3차 정련 완료 · 빨강 +3 · 주황 +4' : p.up.redMastery===2 && p.lv>=26 ? '3차 정련 · 서리 송진 결정 8개 + 700골드' : p.up.redMastery===2 ? '2차 정련 완료 · 빨강 +2 · 주황 +2' : p.up.redMastery && p.lv>=23 ? '2차 정련 · 그을린 흑철 6개 + 450골드' : p.up.redMastery ? '빨간 물약 승급 완료 · 병당 회복 +1' : '빨간 물약 승급 · 병당 회복 +1';
      if (p.up.redMastery>=3) {
        mastery.disabled=p.up.redMastery>=4 || p.lv<29 || p.gold<950 || p.res.mireAmber<10;
        mastery.textContent=p.up.redMastery>=4?'4차 정련 완료 · 빨강 +4 · 주황 +6':'4차 정련 · 심연 연꽃 호박 10개 + 950골드 (Lv29)';
      }
      const material = ['','blackIron','frostResin','mireAmber'][p.up.redMastery];
      if (material && !mastery.textContent.includes('완료')) mastery.textContent+=' (보유 '+(p.res?.[material] || 0)+'개)';
      mastery.onclick=()=>{G.dispatch({type:'refinePotion'}); lastShopSig=''; renderShop(p);};
    }
    for (const btn of $('shop').querySelectorAll('[data-shop-tab]'))
      btn.hidden=btn.dataset.shopTab==='vault' ? !G.canUseVault(p,G.S.world) : btn.dataset.shopTab==='camp' ? !G.atEscortCamp() :
        (G.S.homeland?.active || G.S.region===2 || G.S.region==='taiga' || G.S.region==='swamp') ? !['shop','depot'].includes(btn.dataset.shopTab) : (G.S.region==='steppe' || G.S.region==='waste');
    if (activeShopTab==='vault') {renderStorage(p,false);return;}
    if (activeShopTab==='depot') renderDepotPage(p);
    if (activeShopTab==='camp') {
      const g=G.guildOf(); if (!g.parties[guildParty]) guildParty=0;
      const party=g.parties[guildParty], members=G.guildMembers(party), active=party.mission?.type==='escort';
      const button=(key,label,disabled=false)=>'<button type="button" data-camp="'+key+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
      // v2.41s 공성 야영지 빠른 단추 4개(26부 6-2): 탭을 오가지 않고 한 번에
      const siegeTop=G.S.region==='siege_camp' ? (()=>{const ds=G.siegeState(),R=window.DATA.DEMON_REIGN,r=ds.reign;   // v2.50a 39부 즉위·퇴위
          if(r?.on) return '<div class="reign-line" style="text-align:center;color:#ffd166">👑 '+R.title+' '+r.weeks+'주째 · 막은 도전 '+r.defends+' · 사천왕 '+r.seats.length+(r.npc?'+NPC '+r.npc:'')+'</div><div class="guild-tools siege-quick">'+(()=>{const ch=G.reignChallenge();return '<button type="button" data-siege="defend" style="min-height:48px;border:2px solid #ffd166"'+(ch.due?'':' disabled')+'>⚔ '+(ch.due?R.challenger+' 맞기':'다음 도전 '+Math.ceil(ch.wait/60)+'분')+'</button>';})()+(()=>{const k=G.keepRaidReady();return '<button type="button" data-siege="raid" style="min-height:48px;border:2px solid #b48cff"'+(k.ok?'':' disabled')+'>🏴 '+(k.ok?'인간 성 침공 지휘':'침공은 내일 다시')+'</button>';})()+'<button type="button" data-siege="abdicate" style="min-height:48px;border:2px solid #8c52ff">퇴위 · 왕관 내려놓기</button></div>';
          const a=G.canAscend();return ds.throne?.cleared?'<div class="guild-tools siege-quick"><button type="button" data-siege="ascend" style="min-height:48px;border:2px solid #ffd166"'+(a.ok?'':' disabled title="'+a.why+'"')+'>👑 마왕의 자리에 앉기</button></div>':'';})()+
        (()=>{const ds=G.siegeState();if(!ds.throne?.firstEver || ds.reign?.on)return '';   // v2.49d 37부 7-1 · v2.50b 통치 중엔 숨김: 심연 단 고르기 · 이번 주 변주
          const A=window.DATA.DEMON_ABYSS_TIER,W=window.DATA.DEMON_WEEKLY_MODS,T=A.tiers[ds.tier]||A.tiers[1],inCave=!!(G.S.p.caveId || G.S.world?.horde?.cave),m=G.abyssModsOf(ds);
          const btns=[1,2,3,4,5].map(t=>{const lock=t>ds.maxTier,on=t===ds.tier;return '<button type="button" data-siege="tier:'+t+'" aria-pressed="'+on+'" style="min-height:48px;'+(on?'background:#8c52ff;border:2px solid #ffd166;color:#fff':'')+'"'+(lock || inCave?' disabled':'')+'>'+t+'단'+(lock?' 🔒':'')+'</button>';}).join('');
          const sum='심연 '+ds.tier+'단 · 체력×'+T.hp+' · 보상×'+T.loot+(ds.cycleMinTier && ds.cycleMinTier<ds.tier?' <b style="color:#48e5e0">(주기 인정 '+ds.cycleMinTier+'단)</b>':'');
          const chip=(txt,col)=>'<span class="abyss-chip" style="display:inline-block;margin:2px 4px 2px 0;padding:3px 8px;border:2px solid '+col+';border-radius:12px">'+txt+'</span>';
          const chips=m.bless.map(k=>chip('✦ '+(W.blessings.find(b=>b.key===k)?.name||k),'#48e5e0')).join('')+(m.curses.length?m.curses.map(k=>chip('☠ '+(W.curses.find(c=>c.key===k)?.name||k),'#8c52ff')).join(''):chip('저주 없음','#8c52ff'));
          return '<div class="guild-tools siege-quick abyss-tiers" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">'+btns+'</div><div class="abyss-sum">'+sum+'</div><div class="abyss-mods">'+chips+'</div>';})()+
        '<div class="guild-tools siege-quick">'+
        '<button type="button" data-siege="tidy">🧹 한 번에 정리</button><button type="button" data-siege="sortie"'+(G.canCoach('iron_ridge')?'':' disabled')+'>⚔ 철벽령으로 출격</button>'+
        '<button type="button" data-siege="home"'+(G.canCoach('basin')?'':' disabled')+'>🏰 붉은샘 본성 귀환</button><button type="button" data-siege="assault">'+(G.siegeState().outer.gateBroken?'🔥 외성 안마당 토벌':'🔥 외성 역공성 출격')+'</button></div>'+
        // v2.42a 29부 1-2: 외성 상태 한 줄 + 새 공성 선포(부순 뒤에만)
        (()=>{const o=G.siegeState().outer,used=o.gateBroken||o.cleared||o.turretsDown;return '<p>외성문 '+(o.cleared?'이번 주 토벌 완료':o.gateBroken?'부서짐':'닫힘')+' · 포위 '+Object.values(window.DATA.DEMON_SIEGE_ROUTES).filter(R=>p.regions[R.target]?.open).length+'/3갈래</p>'+
          '<div class="guild-tools siege-quick"><button type="button" data-siege="scout">👁 외성문 정찰</button><button type="button" data-siege="reset"'+(used||Object.values(G.siegeState().wings).some(Boolean)?'':' disabled')+'>🔄 새 공성 선포 · 1000G'+(G.siegeState().throne?.firstEver?' (변주 교체)':'')+'</button></div>';})()+
        // v2.44a 31부 작업 1: 네 날개 출격(잠김·지름길·집중·기습 배지)
        (G.siegeState().reign?.on?'':'<div class="guild-tools siege-quick siege-wings">'+Object.entries(window.DATA.DEMON_WINGS).map(([k,W])=>{const a=G.wingAccess(k);return '<button type="button" data-siege="wing:'+k+'"'+(a.ok?'':' disabled title="'+a.why+'"')+'>'+W.icon+' '+W.short+(a.ok?(a.shortcut?' · ⚡지름길':'')+(a.focus?' · 📜×2':'')+(a.ambush?' · '+W.sideName+' 기습':''):' 🔒')+'</button>';}).join('')+'</div>')+   // v2.50b 통치 중엔 숨김
        // v2.46c 33부 1-3: 내성 회랑 돌입(사슬 배지)
        (()=>{if(G.siegeState().reign?.on)return '';const a=G.innerAccess();return '<div class="guild-tools siege-quick"><button type="button" data-siege="inner"'+(a.ok?'':' disabled title="'+a.why+'"')+'>⛓ 내성 회랑 돌입 · '+(a.ok?(a.missing?'사슬 '+a.unsealed+'/4 · 강행':'사슬 4/4 해제')+(a.shortcut?' · ⚡쌍둥이교':''):'🔒')+'</button></div>';})()+
        (()=>{if(G.siegeState().reign?.on)return '';const a=G.throneAccess();return '<div class="guild-tools siege-quick"><button type="button" data-siege="throne"'+(a.ok?'':' disabled title="'+a.why+'"')+'>👑 심연 왕좌 결전 · '+(a.ok?(a.missing?'강행 '+a.missing+'날개 · 📜+'+3*a.missing:'약화 4/4')+(a.cleared?' · ⚡반복 토벌':''):'🔒 내성 돌파 필요')+'</button></div>';})()+   // v2.47c 35부 1-3
        // v2.48f 36부 2-3·6-1: 보복 경보 ◆◆◇ · 본성 방어 귀환 · 자동 방어 켜기 · 노획 설비 3종
        (()=>{const r=G.retalStatus?.(); if(!r || !r.shown) return ''; const dia='<b style="color:#8c52ff">'+'◆'.repeat(r.gauge)+'</b><span style="color:#4a4458">'+'◆'.repeat(Math.max(0,r.max-r.gauge))+'</span>';
          return (r.armed && r.newCastle?'<div class="guild-tools siege-quick"><button type="button" data-siege="defend" class="retal-go" style="min-height:48px;border:2px solid #8c52ff"'+(G.canCoach('basin')?'':' disabled')+'>🟣 본성 보복 역침공! · '+r.gates.join('·')+' 방어 귀환</button></div>':'')+
            '<p>보복 경보 '+dia+' ('+r.gauge+'/'+r.max+')'+(r.armed&&r.skipped?' · 무시 '+r.skipped+'/3':'')+(r.wins||r.losses?' · 막음 '+r.wins+' · 뚫림 '+r.losses:'')+(r.newCastle?'':' · 새 성에서만 쳐들어옴')+'</p>'+(()=>{const m=['turret','furnace','monument'].map(k=>G.trophyStatus?.(k)).find(t=>t&&t.unlocked&&!t.built&&t.miss.length);return m?'<p>'+m.name+' 부족: '+m.miss.join(', '):'<p hidden>';})()+'</p>'+
            '<div class="guild-tools siege-quick"><button type="button" data-siege="autodef" style="min-height:48px">🤖 자동 사냥 보복 방어 귀환 · '+(r.autoDefend?'켬':'끔')+'</button></div>';})()+
        (()=>{const ts=['turret','furnace','monument'].map(k=>G.trophyStatus?.(k)).filter(Boolean); if(!ts.some(t=>t.unlocked||t.built)) return '';
          return '<h3>노획 설비</h3><div class="guild-tools siege-quick">'+ts.map(t=>'<button type="button" data-siege="trophy:'+t.key+'" data-trophy="'+t.key+'" style="min-height:56px"'+(t.ok?'':' disabled')+'>'+(t.built?'✓ ':t.unlocked?'🏗 ':'🔒 ')+t.name+(t.built?' · 완공':t.unlocked?(t.miss.length?' · 재료 '+t.miss.length+'가지 부족':' · 짓기'):' · 아직 잠김')+'</button>').join('')+'</div>';})()+
        (p.tidyResult?'<p>'+escapeGuild(p.tidyResult)+'</p>':'') : '';
      const html=siegeTop+'<h3>야영지 동행</h3><div class="guild-tools">'+g.parties.map((t,i)=>button('team:'+i,(i+1)+'조',i===guildParty)).join('')+
        '</div><p>선택 '+members.length+'명 · 동행 정원 '+g.level+'명 · 창고 빨강 '+G.depotOf().red+'병 · 주황 '+G.depotOf().orange+'병</p><div class="guild-tools four">'+
        (g.roster.length ? g.roster.map(a=>button('assign:'+a.id,(party.ids.includes(a.id)?'✓ ':'')+escapeGuild(a.name)+' · '+G.guildClasses[a.cls].name+
          (a.escortRed!=null?' · 🔴 '+a.escortRed+' · 🟠 '+(a.escortOrange||0)+'병':''),party.mission || g.posts.includes(a.id) || g.parties.some(t=>t!==party && t.ids.includes(a.id)))).join('') : '본성 길드에서 대원을 고용하세요.')+
        '</div><div class="guild-tools">'+(active?button('recall','동행 복귀'):button('start','동행 출발 · '+G.guildPay(members)+'G',
          !!G.escortParty() || party.mission || !members.length || members.length>g.level || members.some(a=>a.respawn) || p.gold<G.guildPay(members)))+
        button('refill','대원 주머니 채우기',!active || members.every(a=>(!G.depotOf().red || a.escortRed>=G.escortPocket(a)) && (!G.depotOf().orange || (a.escortOrange||0)>=DATA.GUILD.escort.orange)))+'</div>';
      const pane=$('pane-camp'); if (pane.guildMarkup!==html) {pane.innerHTML=html; pane.guildMarkup=html;}
      return;
    }
    const herb=$('steppe-herb');
    const ember=$('iron-ember');
    ember.hidden=G.S.region!==1 || !G.ironEmberOpen();
    if (!ember.hidden) {
      ember.textContent='무쇠 불씨 가루 · '+(p.up.ironEmber?'배합 중 · 빼기':'빨간 물약에 섞기')+' · 오크 땅·황무지에서 방패 파쇄·강타 경감';
      ember.onclick=()=>{G.mixIronEmber(); renderShop(p);};
    }
    const cone=$('warm-cone');
    cone.hidden=G.S.region!==1 || !G.warmConeOpen();
    if (!cone.hidden) {
      cone.textContent='온기 솔방울 · '+(p.up.warmCone?'배합 중 · 빼기':'빨간 물약에 섞기')+' · 설림·북방에서 동상 해빙 김·근접/냉기 15% 경감';
      cone.onclick=()=>{G.mixWarmCone(); renderShop(p);};
    }
    const lotus=$('lotus-seed');
    lotus.hidden=G.S.region!==1 || !G.lotusSeedOpen();
    if (!lotus.hidden) {
      lotus.textContent='맑은 연꽃 씨 · '+(p.up.lotusSeed?'배합 중 · 빼기':'빨간 물약에 섞기')+' · 습지에서 진흙·냉혈 정화 및 15% 경감';
      lotus.onclick=()=>{G.mixLotusSeed(); renderShop(p);};
    }
    herb.hidden=G.S.region!==1 || !G.steppeHerbOpen();
    if (!herb.hidden) {
      herb.textContent='초원 바람풀 진액 · '+(p.up.steppeHerb?'배합 중 · 빼기':'빨간 물약에 섞기')+' · 초원에서 돌진·첫 타격 15% 경감';
      herb.onclick=()=>{G.mixSteppeHerb(); renderShop(p);};
    }
    const powder=$('ash-powder');
    powder.hidden=G.S.region!==1 || !G.ashPowderOpen();
    if (!powder.hidden) {
      powder.textContent='잿빛 광석 가루 · '+(p.up.ashPowder?'배합 중 · 빼기':'빨간 물약에 섞기')+' · 고원에서 큰 한 방 20% 경감';
      powder.onclick=()=>{G.mixAshPowder(); renderShop(p);};
    }
    if (activeShopTab==='guild') { renderGuild(p); return; }
    if(!G.S.homeland?.active || activeShopTab==='forge') renderForge(p);
    if(!G.S.homeland?.active) renderWall(p);
    renderDepot(p);
    const sig = `${p.gold}|${p.tokens}|${p.inv.jelly}|${p.inv.fang}|${p.up.conc}|${p.up.combo}|${p.up.bag}|${bld.bench}|${bld.shop}|${bld.smithy}|${bld.tower}|${p.cls}|${activeShopTab}`;
    if (!upgradedKey && !builtKey && sig === lastShopSig) return;
    lastShopSig = sig;

    refreshWorldMap();
    syncPotionIcons(p.up.conc);
    document.querySelectorAll('[data-buy]').forEach((btn) => {
      const k = btn.dataset.buy, n = +btn.dataset.n, b = btn.querySelector('b');
      if(k==='blue'){
        const noBlue=HordeTrial.comboOn(p);if(btn.hidden!==noBlue)btn.hidden=noBlue; // v2.11b 콤보는 파란 물약을 안 판다
        btn.dataset.n=wiz?'50':'10';
        const caption=btn.querySelector('span');
        if(caption) caption.textContent='파란 물약 ×'+btn.dataset.n;
      }
      if (b && D.POTIONS[k]) b.textContent = G.potPrice(k,+btn.dataset.n)+'골드';
      if((k==='red' || k==='orange') && btn.querySelector('span')){
        btn.querySelector('span').textContent=D.POTIONS[k].name+' ×'+n+' · 회복 '+G.potHeal(k,p);
      }
    });

    const reg2 = G.S.region === 2;
    const tkIc = (reg2 && iconUrls.ic_token2) ? iconUrls.ic_token2 : (iconUrls.ic_token || '');
    const tkName = (G.curReg && G.curReg().token) || '들판 증표';

    // 보유 자원 헤더 (도트 아이콘: 골드 · 지역 증표 · 점액 · 송곳니)
    const sg = $('shop-gold');
    if (sg) {
      sg.innerHTML = `<span class="shop-res"><img class="mat-ic" src="${iconUrls.ic_gold || ''}" alt="">${p.gold.toLocaleString()}</span>
        <span class="shop-res token"><img class="mat-ic" src="${tkIc}" alt="">증표 ${p.tokens}</span>
        <span class="shop-res jelly"><img class="mat-ic" src="${iconUrls.ic_jelly || ''}" alt="">점액 ${p.inv.jelly}</span>
        <span class="shop-res fang"><img class="mat-ic" src="${iconUrls.ic_fang || ''}" alt="">송곳니 ${p.inv.fang}</span>`;
    }

    // 탭 알림 점 (강화/건설 가능 시 반짝!)
    const canAnyAlc = Object.keys(D.ALCHEMY).some((k) => G.canUpgrade(k));
    const canAnyBld = Object.keys(D.BUILDINGS).some((k) => G.canBuild(k));
    if ($('dot-alchemy')) $('dot-alchemy').classList.toggle('hidden', !canAnyAlc);
    if ($('dot-build')) $('dot-build').classList.toggle('hidden', !canAnyBld);

    // 물약 상점 탭: 상점 단계 할인 안내 & 빨강×100 해금
    const r100 = $('red100');
    if (r100) r100.style.display = D.BUILDINGS.shop.red100[bld.shop] ? '' : 'none';
    const r200 = $('red200');
    if (r200) r200.style.display = D.BUILDINGS.shop.red200[bld.shop] ? '' : 'none';
    const dNote = $('shop-discount-note');
    if (dNote) {
      if (bld.shop > 0) {
        dNote.classList.remove('hidden');
        dNote.textContent = `물약 상점 ${bld.shop}단계 혜택: ${D.BUILDINGS.shop.text[bld.shop]}`;
      } else {
        dNote.classList.add('hidden');
      }
    }

    // 연금술 탭: 작업대 미리보기 & 단계 잠금 안내
    const totalLv = p.up.conc + p.up.combo + p.up.bag;
    const cap = G.alcCap();
    if ($('alc-total')) $('alc-total').textContent = `강화 ${totalLv} / 9`;
    const capBan = $('alc-cap-banner');
    if (capBan) {
      if (cap < 3) {
        capBan.classList.remove('hidden');
        capBan.textContent = cap === 0
          ? '마을 건설 탭에서 [연금술 작업대]를 1단계로 올리면 물약 강화가 열립니다.'
          : G.isDemo() && cap>=D.DEMO.maxAlchemyLv && bld.bench>=2
            ? '데모에서는 최대 2단계까지 강화 가능 · 정식판에서 3단계 이상 개방'
            : `현재 최대 ${cap}단계까지 강화 가능 · 작업대 2단계 건설 시 3단계 해금`;
      } else {
        capBan.classList.add('hidden');
      }
    }
    if ($('alc-prev-tier')) $('alc-prev-tier').textContent = CONC_TIER[p.up.conc] || CONC_TIER[0];
    if ($('alc-prev-stats')) {
      const cb = D.ALCHEMY.combo.bonus[p.up.combo];
      $('alc-prev-stats').textContent = `빨강 +${G.potHeal('red')} · 주황 +${G.potHeal('orange')} · 콤보 +${cb} · 한도 ${G.carryMax()}`;
    }

    // 마을 건설 탭: 현재→다음 단계 미리보기 썸네일 + 들판 증표 도트 아이콘
    const bldKeys = Object.keys(D.BUILDINGS);
    const totalBld = bldKeys.reduce((s, k) => s + (bld[k] || 0), 0);
    if ($('bld-total')) $('bld-total').textContent = `마을 발전 ${totalBld} / ${bldKeys.reduce((s2, k) => s2 + G.bldMax(k), 0)}`;
    const tk = $('tokens');
    if (tk) tk.innerHTML = `<img class="mat-ic" src="${tkIc}" alt="">${tkName} <b>${p.tokens}</b>개`;
    const bb = $('buildings');
    if (bb) {
      const STAGE_NM = ['빈 터', '1단계', '2단계', '3단계', '4단계'];
      bb.innerHTML = bldKeys.map((k) => {
        const B = D.BUILDINGS[k], lv = bld[k] || 0, cc = G.bldCost(k, lv), c = cc ? cc.tokens : null, mx = G.bldMax(k);
        const can = cc != null && G.canBuild(k);
        const pips = Array.from({ length: mx }, (_, i) => `<i class="${i < lv ? 'on' : (i === lv && can ? 'next' : '')}"></i>`).join('');
        const urls = (reg2 && ui._bldUrls2 && ui._bldUrls2[k]) || bldUrls[k] || [];
        const curSrc = urls[Math.min(lv, urls.length - 1)] || '';
        const nxtSrc = c != null ? (urls[Math.min(lv + 1, urls.length - 1)] || curSrc) : '';
        const previewHtml = c != null
          ? `<span class="bld-preview">
              <span class="bld-thumb cur"><img src="${curSrc}" alt=""><u>${STAGE_NM[lv]}</u></span>
              <span class="bld-arrow">▸</span>
              <span class="bld-thumb nxt"><img src="${nxtSrc}" alt=""><u>${STAGE_NM[lv + 1]}</u></span>
            </span>`
          : `<span class="bld-preview max">
              <span class="bld-thumb done"><img src="${curSrc}" alt=""><u>완성</u></span>
            </span>`;
        const effHtml = c != null
          ? `<span class="bld-eff">${B.text[lv]} → <strong>${B.text[lv + 1]}</strong></span>`
          : `<span class="bld-eff max-txt">${B.text[lv]}</span>`;
        const costHtml = cc != null
          ? (cc.boss && !p.bossWinCur ? '<span class="mat-chip lack">🔒 이 지역 보스 첫 승리 후</span>' : '') +
            (cc.tokens ? `<span class="mat-chip ${p.tokens >= cc.tokens ? 'ok' : 'lack'}"><img src="${tkIc}" alt="${tkName}">${cc.tokens}개</span>` : '') +
            (cc.gold ? `<span class="mat-chip ${p.gold >= cc.gold ? 'ok' : 'lack'}"><img src="${iconUrls.ic_gold || ''}" alt="골드">${cc.gold}</span>` : '')
          : `<span class="mat-chip ok">최고 단계 완성</span>`;
        const cta = c == null ? '완성' : (lv === 0 ? '건설' : '증축');
        return `<button class="alc-card bld-card${can ? ' can' : ''}${c == null ? ' max' : ''}" data-build="${k}" ${c == null ? 'disabled' : ''}>
          ${previewHtml}
          <span class="alc-body">
            <span class="alc-top">
              <span class="alc-name">${B.name}</span>
              ${B.need ? '<span class="bld-need-tag">보스 필수</span>' : ''}
              <span class="alc-bar">${pips}</span>
              <span class="alc-lv">${lv}/${mx}</span>
            </span>
            ${effHtml}
            <span class="alc-costs">${costHtml}</span>
          </span>
          <span class="alc-cta">${cta}</span>
        </button>`;
      }).join('');
    }

    const box = $('alchemy');
    if (box) {
      box.innerHTML = Object.keys(D.ALCHEMY).map((k) => {
        const A = D.ALCHEMY[k], lv = p.up[k], c = A.cost[lv];
        const can = !!(c && G.canUpgrade(k));
        const pips = [0, 1, 2].map(i => `<i class="${i < lv ? 'on' : (i === lv && can ? 'next' : '')}"></i>`).join('');
        const icUrl = iconUrls['ic_' + k] || '';
        const capped = c && lv >= cap;
        const costsHtml = capped ? '<span class="mat-chip lack">작업대 건물을 올려야 함</span>' : c
          ? Object.keys(c).map((m) => {
              const ok = haveMat(p, m) >= c[m];
              return `<span class="mat-chip ${ok ? 'ok' : 'lack'}"><img src="${iconUrls['ic_' + m] || ''}" alt="${MAT[m]}">${c[m]}</span>`;
            }).join('')
          : '<span class="mat-chip ok">최고 단계 달성</span>';
        const next = c ? ` → <strong>${effectText(k, lv + 1,p)}</strong>` : '';
        const cta = c ? '강화' : 'MAX';
        return `<button class="alc-card${can ? ' can' : ''}${c ? '' : ' max'}" data-up="${k}" ${c ? '' : 'disabled'}>
          <span class="alc-ic-box"><img class="alc-ic-img" src="${icUrl}" alt=""></span>
          <span class="alc-body">
            <span class="alc-top"><span class="alc-name">${A.name}</span><span class="alc-bar">${pips}</span><span class="alc-lv">${lv}/3</span></span>
            <span class="alc-eff">${effectText(k, lv,p)}${next}</span>
            <span class="alc-costs">${costsHtml}</span>
          </span>
          <span class="alc-cta">${cta}</span>
        </button>`;
      }).join('');
    }

    // 강화/건설 성공 시 "퐁!" 연출
    if (upgradedKey && box) {
      const ped = $('alc-pedestal');
      if (ped) triggerAnim(ped, 'pong');
      const card = box.querySelector(`[data-up="${upgradedKey}"]`);
      if (card) triggerAnim(card, 'pong');
    }
    if (builtKey && bb) {
      const card = bb.querySelector(`[data-build="${builtKey}"]`);
      if (card) triggerAnim(card, 'pong');
    }
  }

  // v0.25a 성벽 관리소 탭: 내구도 막대 · 수리(전부/외상 25%) · 업그레이드 · 망루 쇠뇌
  let lastWallSig = '';
  let wallSlot = 4;
  function renderWall(p, force) {
    const G = window.GAME, D = window.DATA, box = $('wall-box'); if (!box) return;
    const w = G.wallOf(), mx = G.wallMax(w), W = D.WALL, per = W.repair[w.lv - 1];
    if (wallSlot >= G.defsOf().length) wallSlot = 4;
    const command=G.commanderState();
    const card=command ? `<div class="forge-card"><div class="forge-name">커맨더 전황판</div>
      <div class="forge-stat">기동대 생존 ${command.alive}/${command.total} · 광장 예비 ${command.reserve}명</div>
      <div class="forge-stat">${Object.entries({east:'동',south:'남',west:'서',north:'북'}).map(([side,name])=>{
        const danger=command.danger[side] || 0;
        const level = w.gates[side].threat;
        const star = level ? ` <b style="color:${level === 3 ? '#c77dff' : '#f2b84b'}">★${level}</b>` : '';
        return `<span style="color:${commanderColor(danger)}">${name}문${star} ${command.assigned[side]}명 · D${Math.round(danger)}</span>`;
      }).join('　')}</div></div>` : '';
    const jobs = G.repairJobs();
    const pending = key => jobs.find(job => job.key === key)?.state.repair;
    const sig = JSON.stringify([card,p.inv.jelly,p.inv.fang,p.res?.essence,p.res?.ore,p.gold, p.tokens, w.lv, w.hp, p.wallDebt, p.bossWinCur, G.defsOf().map(df => df && [df.t, df.lv, df.on]), G.S.world.depot?.red <= D.DEFENSE.herb.reserve,
      G.townUnderAttack(), jobs.map(j => [j.state.hp, Math.ceil(j.state.repair || 0)]),
      Object.entries(w.gates).map(([side, g]) => [g.hp, g.mod, g.outwork?.hp, w.roadPosts?.[side], G.fortifyLocked(side)])]);
    if (!force && sig === lastWallSig) return; lastWallSig = sig;
    if ($('wall-lv')) $('wall-lv').textContent = `${w.lv} / 5단계`;
    if ($('wall-defense-open')) $('wall-defense-open').hidden = !G.basinDefense?.(G.S?.world);
    const k = Math.max(0, w.hp / mx), miss = Math.ceil(mx - w.hp), cost = Math.ceil(miss / per), c = G.wallUpCost(w);
    const siege = G.wallLocked();
    box.innerHTML = `${card}<div class="forge-card">
        <div class="forge-name">성벽 ${w.lv}단계 · <b>${W.text[w.lv - 1]}</b></div>
        <div class="wall-bar"><i style="width:${(k * 100).toFixed(1)}%;background:${k > 0.5 ? '#c8b48a' : k > 0.25 ? '#e09a4a' : '#d99b52'}"></i><span>${Math.floor(w.hp)} / ${mx}</span></div>
        <div class="forge-rate">${siege ? '⚠ 최근 구조물 피격 · 공용 성벽 공사 잠김' : `방어 ${W.def[w.lv - 1]} · 골드 1 = 내구도 ${per}`}${p.wallDebt ? ` · 외상 빚 <b class="boom">${p.wallDebt}골드</b>` : ''}</div>
        <button data-wall="all" ${miss <= 0 || !w.hp || siege || p.gold <= 0 ? 'disabled' : ''}>🧱 수리하기 <b>${miss > 0 ? Math.min(cost, p.gold) + '골드' : '멀쩡함'}</b></button>
        ${w.hp > 0 && w.hp < mx * W.debtTo && !siege ? `<button data-wall="debt">외상으로 25%까지 고치기 (나중에 갚기)</button>` : ''}
      </div>
      <div class="forge-card">
        <div class="forge-name">성벽 업그레이드</div>
        ${c ? `<div class="forge-stat">${W.text[w.lv - 1]} → <b>${W.text[w.lv]}</b></div>
          <div class="forge-rate">${c.boss && !p.bossWinCur ? '🔒 이 지역 보스 첫 승리 후' : `골드 ${c.gold}${c.tokens ? ' · 증표 ' + c.tokens : ''}`}${Object.entries({...c.loot,...c.res}).map(([k,n])=>' · '+({jelly:'점액',fang:'송곳니',essence:'늪 정수',ore:'잿빛 광석'})[k]+' '+n).join('')}</div>
          <button data-wall="up" ${(c.boss && !p.bossWinCur) || p.gold < c.gold || p.tokens < (c.tokens || 0) || !G.hasWallMaterials(c) || siege ? 'disabled' : ''}>🏰 ${w.lv + 1}단계로 올리기</button>`
        : '<div class="forge-rate">최고 단계 완성</div>'}
        <div class="forge-rate">망루 쇠뇌: ${W.tower[w.lv - 1] ? `<b>작동 중</b> (2초마다 ${W.tower[w.lv - 1].dmg})` : '4단계부터 망루 4곳에서 공성 적을 자동 사격'}</div>
      </div>
      <div class="forge-card">
        <div class="forge-name">성문과 방어 시설</div>
        ${Object.entries({ east: '동', south: '남', west: '서', north: '북' }).filter(([side]) =>
          G.curReg().gateSides.includes(side)).map(([side, name]) => {
          const hp = w.gates[side].hp, cost = Math.ceil((G.gateMax(w, side) - hp) / 12);
          const lock = G.pilotSide(side) ? G.fortifyLocked(side) : G.sideLocked(side);
          const controls=(target,sel)=>G.fortifyActions(sel,p).filter(a=>!['fix','credit'].includes(a.key)).map(a=>
            `<button data-wall="fortify:${side}:${target}:${a.key}" ${a.enabled?'':'disabled'}>${a.title}${a.cost!=null?' '+a.cost+'G':''}</button>`).join('');
          return `<div class="forge-stat">${name}문 · <b>${hp} / ${G.gateMax(w, side)}</b> · 방어 ${G.gateDefOf(w,side)}${lock ? ' · 최근 피격' : ''}</div>
            <button data-wall="gate:${side}" ${lock || !hp || !cost || !p.gold ? 'disabled' : ''}>수리 ${Math.min(cost, p.gold)}G</button>
            ${hp > 0 && hp < G.gateMax(w, side) / 4 && !lock ? `<button data-wall="gate:${side}:debt">외상 수리 25%</button>` : ''}
            ${G.pilotSide(side) ? `<div class="forge-stat">${D.FORTIFY.gateMods[w.gates[side].mod]?.name || '개조 없음'} · ${G.fortifyHint({outworkSide:side})}</div>
              ${controls('gateMod',{gateModSide:side})}${controls('outwork',{outworkSide:side})}
              ${G.fortifyActions({roadPostSide:side}).length?`<div class="forge-stat">길목 초소 · ${G.fortifyHint({roadPostSide:side})}</div>${controls('roadPost',{roadPostSide:side})}`:''}` : ''}
            <button data-wall="view:${side}">성문 보기</button>`;
        }).join('')}
        <label>시설 자리 <select id="wall-slot">${G.defsOf().map((df,i) =>
          `<option value="${i}" ${i === wallSlot ? 'selected' : ''}>${D.DEFENSE.slots[i]} · ${df ? (G.towerDisplayName ? G.towerDisplayName(df) : D.DEFENSE[df.t].name) + ' ' + ((df.lv | 0) <= 0 ? 'Lv0' : df.lv) : '빈 자리'}</option>`).join('')}</select></label>
        <div class="wall-facilities">${G.basinDefense?.(G.S.world) ? '<div class="forge-rate">넓은 들판 본성: 타워 형태 교체와 타워·문지기 +1~+7 강화는 위 [🛡 4문 문지기·타워 방어 관리 열기]의 강화 모루에서 합니다.</div>' : D.DEFENSE.types.map(type => {
          const T = D.DEFENSE[type], df = G.defsOf()[wallSlot], cost = G.defCost(wallSlot, type);
          return `<button data-wall="build:${type}" ${G.slotLocked(wallSlot) || cost == null || cost > p.gold ||
            type === 'oil' && wallSlot < 4 ? 'disabled' : ''}>${T.icon} ${T.name} · ${cost == null ? '최고 단계' :
            (df?.t === type ? '강화' : df ? '교체' : '설치') + ' ' + cost + 'G'}</button>`;
        }).join('')}</div>
        ${G.defsOf()[wallSlot]?.t === 'herb' ? `<button data-wall="toggle">약초 솥 ${G.defsOf()[wallSlot].on ? '끄기' : '켜기'}${G.S.world.depot?.red <= D.DEFENSE.herb.reserve ? ' · 비축 잠금' : ''}</button>` : ''}
      </div>
      <div class="forge-card">
        <div class="forge-name">마을 수리 · 대장간 / 경비대장</div>
        ${jobs.filter(job => job.key.startsWith('inner') || !job.state.hp || job.key in (w.town || {}) && job.cost).map(job =>
          `<div class="forge-stat">${job.name} · ${job.state.hp} / ${job.max}
            ${pending(job.key) ? ` · 수리 중 ${Math.ceil(pending(job.key))}초` :
              `<button data-wall="repair:${job.key}" ${!job.cost || p.gold < job.cost || G.townUnderAttack() ? 'disabled' : ''}>수리 ${job.cost}G</button>`}</div>`
        ).join('') || '<div class="forge-rate">수리할 건물이 없습니다.</div>'}
      </div>`;
  }
  document.addEventListener('change', e => {
    if (e.target.id !== 'wall-slot') return;
    wallSlot = Number(e.target.value); renderWall(window.GAME.S.p, true);
  });
  ui.wallClick = (e) => {
    const G = window.GAME, b = e.target.closest('[data-wall]'); if (!b) return false;
    const k = b.dataset.wall;
    if (k.startsWith('build:')) G.defBuild(wallSlot, k.slice(6));
    else if(k.startsWith('fortify:')){const [,side,target,key]=k.split(':');G.dispatch({type:'fortify',actorId:G.S.world.localId,side,target,key});}
    else if (k === 'toggle') G.defToggle(wallSlot);
    else if (k.startsWith('repair:')) G.dispatch({type:'orderTownRepair',key:k.slice(7)});
    else if (k === 'up') G.dispatch({type:'wallUpgrade'}); else if (k.startsWith('gate:')) { const [, side, mode] = k.split(':'); G.dispatch({type:'gateRepair',actorId:G.S.world.localId,side,debt:mode==='debt'}); } else if (k.startsWith('view:')) { ui.toggleShop(); G.openGateCamera(k.slice(5)); } else G.dispatch({type:'castleDefense',actorId:G.S.world.localId,op:'wallRepair',debt:k==='debt'});
    const last = G.S.log[G.S.log.length - 1];
    const m = $('wall-msg'); if (m && last) { m.textContent = last.msg; m.className = 'forge-msg ' + (last.cls === 'bad' ? 'boom' : 'ok'); triggerAnim(m, 'pong'); }
    renderWall(G.S.p, true); return true;
  };

  // v0.41b 물약 창고 탭: 맡기기·꺼내기 + 보유량 막대 (경비병·모험가가 여기서 가져다 씀)
  let guildTab, guildView, guildParty, memberSlot, selectedMember, selectedRecruit, detailPage;
  let selectedRace, releaseChoice, dismissId, tableRow, sortKey, sortDirection, dispatchDepth, fieldMember;
  function resetGuildView() {
    guildTab='members'; guildView='detail'; guildParty=0; memberSlot=null;
    selectedMember=selectedRecruit=dismissId=tableRow=null;
    releaseChoice=false; detailPage='stats'; sortKey='name'; sortDirection=1; dispatchDepth='scout';
  }
  resetGuildView();
  const guildDirections = {east:'동',south:'남',west:'서',north:'북'};
  const seatName = i => {
    const post = window.GAME.D.WALL_POSTS[i];
    return guildDirections[post.side]+'문 '+(post.index ? '오른쪽' : '왼쪽');
  };
  const guildButton = (op, title, disabled = false) =>
    `<button type="button" data-guild="${op}" ${disabled ? 'disabled' : ''}>${title}</button>`;
  const escapeGuild = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function memberLabel(a) {
    const G=window.GAME, cls=G.guildClasses[a.cls], grade=G.D.GUILD.grades[a.grade];
    return `<b>${cls.icon} ${escapeGuild(a.name)}</b> <small>Lv${a.lv} · ${cls.name}</small>
      <span class="guild-grade ${a.grade}">${grade.stars}${grade.name}</span>`;
  }
  function missionName(m) {
    if (m.type==='escort') return '동행 · '+(m.command==='hold'?'여기 지켜':'따라와');
    return m.type === 'gate' ? guildDirections[m.target]+'문 · '+(m.stance === 'yard' ? '안마당 대기' : '문 앞 고정') :
      window.GAME.D.NESTS[m.target].name+' · '+window.GAME.D.GUILD.dispatch[m.depth].name;
  }
  function seatCards(i,replace) {
    const G=window.GAME, g=G.guildOf(), old=g.roster.find(a=>a.id===g.posts[i]);
    if (old && !replace) return `<div class="guild-row">${memberLabel(old)} · HP ${Math.ceil(old.hp)}/${old.max}
      · 🔴${old.pots?.red||0} 🟠${old.pots?.orange||0}${guildButton('inspect:'+old.id,'상세')}${guildButton('replace','교체')}${guildButton('unpost','내리기')}</div>`;
    const candidates=g.roster.filter(a=>G.guildClasses[a.cls].wall);
    return '<div class="guild-cards">'+(candidates.map(a=>{
      const from=g.posts.indexOf(a.id), reason=G.guildPostReason(i,a.id);
      const duty=g.parties.find(p=>p.ids.includes(a.id));
      const action=reason || (from>=0 ? seatName(from)+'에서 이동 · 무료' :
        (duty ? (g.parties.indexOf(duty)+1)+'조에서 빼고 배치' : '배치')+' · '+G.guildPay([a])+'G');
      return '<div class="post-choice">'+guildButton('post:'+a.id,memberLabel(a)+'<small>'+action+'</small>',!!reason)+guildButton('inspect:'+a.id,escapeGuild(a.name)+' 상세')+'</div>';
    }).join('') || '<p>길드에서 원거리 모험가를 고용하세요.</p>')+'</div>';
  }
  const statFields = [
    ['hp','체력',''], ['hit','한 방',''], ['every','간격','초'], ['range','사거리','칸'], ['block','저지','명']
  ];
  function groundStats(a) {
    const G=window.GAME, role=G.guildClasses[a.cls];
    return {hp:G.guildMaxHp(a), hit:G.guildDamage(a), every:role.every, range:role.range, block:role.block};
  }
  function difference(value, base, amount=false) {
    const delta=Math.round((value-base)*100)/100;
    if (!delta) return amount ? '＝' : '';
    return '<i class="'+(delta>0?'higher':'lower')+'">'+(delta>0?'▲':'▼')+(amount?Math.abs(delta):'')+'</i>';
  }
  function portrait(a) {
    if (window.customElements) return heroPortrait(a.cls, a.gender, 'idle', 'guild-portrait');
    if (a.cls==='peddler') return '<peddler-portrait aria-hidden="true" class="guild-portrait"></peddler-portrait>';
    if (a.cls === 'wizard') return '<wizard-portrait aria-hidden="true" class="guild-portrait"></wizard-portrait>';
    const sheet=DIR8.UNITS[a.cls];
    return '<span aria-hidden="true" class="guild-portrait" style="background-image:url(art/px/dir/'+sheet.unit+
      '_idle.png);background-size:'+sheet.acts.idle.n*100+'% 500%"></span>';
  }
  function dutyLabel(a,g,trainees) {
    if (a.respawn) return '부상';
    if (g.posts.includes(a.id)) return '성벽';
    const party=g.parties.find(p=>p.ids.includes(a.id)), m=party?.mission;
    if (m?.type==='escort') return '동행'+(party.ids.indexOf(a.id)+1);
    if (m?.type==='gate') return m.stance==='yard'?'안마당':'문 앞';
    if (m?.type==='nest') return '파견';
    return trainees.includes(a.id)?'훈련':'대기';
  }
  const traitIcons={bold:'⚔',careful:'⚗',greedy:'◆',steady:'⚒'};
  function traitLine(key) {
    const t=window.GAME.GUILD_TRAITS[key];
    const label=key==='greedy'?'보수 +'+Math.round((t.pay-1)*100)+'% · 전리품 +'+Math.round((t.loot-1)*100)+'%' :
      key==='steady'?'보수 −'+Math.round((1-t.pay)*100)+'%' :
      '체력 '+Math.round(t.retreat*100)+'%에 파견 철수 · 임무 물약 '+Math.round(t.potion*100)+'%';
    return '<div class="guild-trait">'+traitIcons[key]+' <b>'+t.name+'</b> '+label+'</div>';
  }
  function heroPassiveLine(cls) {
    const text = {
      archer:'가까운 화살 · 2.5칸 안에서 피해 +15%. 피격 뒤 일곱 번째 속사는 갈래살도 쏜다.',
      mage:'주인의 피 · 2칸 안에서 주인이 표적. 맞으면 해골마다 다음 타격 +50%, 물약을 마시면 해골 체력 +2.'
    }[cls];
    return text ? '<small class="hero-passive">미로 주인공 Lv3 · '+text+'</small>' : '';
  }
  const raceOf=a=>DATA.RACES[a.race] || DATA.RACES.human;
  function raceMark(a) {
    const r=raceOf(a);
    return '<i class="race-mark '+r.mark.shape+'" style="--race-color:'+r.mark.color+
      '" role="img" aria-label="'+r.name+'" title="'+r.name+'"></i>';
  }
  function raceLines(a) {
    const r=raceOf(a);
    const lines=[['✦','강점',r.strength],['▽','약점',r.weakness],['⟡','종족기',r.skill]];
    return '<section class="guild-race"><h4>종족 · '+r.name+'</h4>'+lines.map(([icon,label,trait])=>
      '<div'+(r.active?'':' class="race-dormant"')+'>'+icon+' '+label+' · <b>'+trait.name+'</b> '+trait.text+'</div>').join('')+'</section>';
  }
  function profileHead(a,actions,status) {
    const G=window.GAME, role=G.guildClasses[a.cls], grade=G.D.GUILD.grades[a.grade];
    return '<header class="guild-identity">'+portrait(a)+raceMark(a)+'<div><strong>'+escapeGuild(a.name)+'</strong> · '+role.name+
      '<small>Lv'+a.lv+' · <b class="guild-grade '+a.grade+'">'+grade.name+'</b> · '+status+'</small></div>'+actions+'</header>';
  }
  function profilePages(a, page, field=false) {
    const G=window.GAME, role=G.guildClasses[a.cls], s=groundStats(a), base=groundStats({...a,grade:'normal'});
    const {member,slots}=G.D.skills[a.cls], enabled=G.escortSlots(a);
    const basic=(a.cls==='peddler' ? '수레: 빨강 '+G.cartCapacity()+'병 · ' : '')+member.basic;
    const cells=G.D.skillOrder.map(k=>'<span class="'+(enabled.includes(k)?'available':'skill-empty')+
      '" data-member-slot="'+k+'"><small>'+skillLabels[k]+'</small>'+slots[k].name+'</span>').join('');
    const carried=a.escortRed!=null?' · 동행 물약 🔴 '+a.escortRed+' · 🟠 '+(a.escortOrange||0)+'병':a.pots?' · 🔴 '+a.pots.red+' · 🟠 '+a.pots.orange:'';
    const condition=a.hp==null?'':'<div class="guild-condition">현재 체력 '+Math.ceil(a.hp)+'/'+s.hp+carried+'</div>';
    const stats=statFields.map(([key,label,unit])=>'<div><small>'+label+'</small><b>'+s[key]+unit+difference(s[key],base[key])+'</b></div>').join('');
    return '<div class="guild-pages page-'+page+'">'+(field?'':'<nav class="guild-pages-nav">'+
      guildButton('page:stats','능력·특성'+(page==='stats'?' ✓':''))+guildButton('page:race','종족'+(page==='race'?' ✓':''))+guildButton('page:skills','스킬·행동'+(page==='skills'?' ✓':''))+'</nav>')+
      '<div class="guild-stats"><h4>지상 기준 <small>같은 직업·레벨의 일반과 비교</small></h4><div class="stat-strip">'+stats+
      '</div>'+condition+a.traits.map(traitLine).join('')+'</div>'+raceLines(a)+'<div class="guild-skills"><h4>스킬</h4><div>'+role.icon+' '+basic+'</div>'+
      '<div class="member-slots" aria-label="동행 스킬">'+cells+'</div>'+
      (a.grade==='hero'?'<small>성 수비 · '+member.heroName+' · '+member.heroText+'</small>':'')+
      heroPassiveLine(a.cls)+'<div class="guild-defaults"><span>행동 · '+
      G.behaviorTargets[G.partyBehavior(a).target]+' · 물약 '+G.behaviorPotion(a)+'%</span></div></div></div>';
  }
  // 갱신된 부분만 그린다. 표 안쪽의 읽던 위치와 키보드 초점을 이어 준다.
  let handlingGuildClick=false;
  function guildHtml(node,html) {
    if (node.guildMarkup===html) return;
    const pressed=document.querySelector?.('button:active');
    if (!handlingGuildClick && pressed && node.contains(pressed)) return;
    const scroll=node.querySelector('.table-body')?.scrollTop || 0;
    const focus=document.activeElement?.dataset?.guild;
    const refocus=focus && node.contains(document.activeElement);
    node.innerHTML=html;
    node.guildMarkup=html;
    if (scroll) { const body=node.querySelector('.table-body'); if (body) body.scrollTop=scroll; }
    if (refocus) node.querySelector('[data-guild="'+focus+'"]')?.focus({preventScroll:true});
  }
  function closePostProfile() { fieldMember=null; $('post-profile').classList.add('hidden'); }
  ui.inspectPost=id=>{
    const G=window.GAME, g=G.guildOf(), a=g.roster.find(a=>a.id===id);
    if (!a) { closePostProfile(); return; }
    fieldMember=id;
    const duty=dutyLabel(a,g,G.trainingMembers().map(a=>a.id));
    guildHtml($('post-profile-info'),profileHead(a,'',duty)+profilePages(a,'all',true));
    $('post-profile').classList.remove('hidden');
  };
  function memberCard(a,selected,status) {
    const hp=a.hp??window.GAME.guildMaxHp(a), max=a.max||window.GAME.guildMaxHp(a);
    return '<button type="button" class="member-card '+a.grade+'" data-guild="pick:'+a.id+'" aria-pressed="'+(a.id===selected)+'">'+
      portrait(a)+'<span><b>'+raceMark(a)+escapeGuild(a.name)+'</b><small>Lv'+a.lv+'</small></span><em>'+status+'</em>'+
      '<span class="guild-life" aria-label="체력 '+Math.ceil(hp)+'/'+max+'"><i style="width:'+Math.max(0,Math.min(100,100*hp/max))+'%"></i></span></button>';
  }
  function recruitCompare(a,g) {
    const G=window.GAME, line=G.guildClasses[a.cls].line;
    const peer=g.roster.find(b=>b.cls===a.cls) || g.roster.find(b=>G.guildClasses[b.cls].line===line);
    if (!peer) return '<p class="guild-peer">비교할 '+line+' 대원이 없습니다.</p>';
    const c=groundStats(a), b=groundStats(peer);
    return '<div class="guild-peer"><b>후보와 내 대원</b> · '+escapeGuild(peer.name)+' ('+G.guildClasses[peer.cls].name+' Lv'+peer.lv+
      ')<div class="peer-grid"><span></span>'+statFields.map(f=>'<span>'+f[1]+'</span>').join('')+
      '<b>후보</b>'+statFields.map(([k])=>'<b>'+c[k]+difference(c[k],b[k],true)+'</b>').join('')+
      '<b>내 대원</b>'+statFields.map(([k])=>'<span>'+b[k]+'</span>').join('')+'</div></div>';
  }
  let behaviorTeam=0, confirmReset='';
  ui.openPartyBehavior=(team)=>{
    const G=window.GAME;
    if (!G.S) return;
    const g=G.guildOf(), escort=G.escortParty();
    const selected=g.parties.findIndex(p=>p.ids.includes(selectedMember));
    behaviorTeam=team ?? (escort ? g.parties.indexOf(escort) : selected>=0 ? selected : guildParty);
    confirmReset='';
    renderBehavior();
    if (!$('party-behavior').open) { G.SFX.uiTap('open'); $('party-behavior').showModal(); }
  };
  function behaviorMembers(g) {
    const party=g.parties[behaviorTeam];
    if (!party || party.ids.length>g.level || (party.mission && party.mission.type!=='escort')) return [];
    return window.GAME.guildMembers(party);
  }
  function behaviorCell(key,a,labels,index,title) {
    const dots=labels.map((_,i)=>i===index?'●':'○').join('');
    return '<button type="button" data-behavior="'+key+':'+a.id+'" aria-label="'+escapeGuild(a.name)+' '+title+'">'+
      title+'<small aria-hidden="true">'+dots+'</small></button>';
  }
  function renderBehavior() {
    const G=window.GAME, g=G.guildOf(), members=behaviorMembers(g), active=g.behavior.active;
    const stamp=[behaviorTeam,active,...members.map(a=>a.id)].join('/');
    if (confirmReset!==stamp) confirmReset='';
    $('behavior-team').textContent=(behaviorTeam+1)+'조';
    const tabs=Object.entries(G.behaviorPresets).map(([key,label])=>
      '<button type="button" data-behavior="preset:'+key+'" aria-pressed="'+(active===key)+'">'+label+'</button>').join('');
    const targetKeys=Object.keys(G.behaviorTargets), potLabels=['아낌','보통','안전'];
    const rows=members.map(a=>{
      const b=G.partyBehavior(a), pot=G.behaviorPotions.indexOf(b.potion);
      return '<div class="behavior-row"><div><b>'+escapeGuild(a.name)+'</b><small>'+G.guildClasses[a.cls].name+' · '+
        G.D.GUILD.grades[a.grade].name+'</small></div>'+
        behaviorCell('target',a,targetKeys,targetKeys.indexOf(b.target),G.behaviorTargets[b.target])+
        behaviorCell('position',a,G.formationLabels(a),b.position,G.formationLabels(a)[b.position])+
        (a.grade==='normal'?'<button disabled aria-label="자동 기술 없음">—</button>':
          behaviorCell('skill',a,Object.keys(G.behaviorSkills),Object.keys(G.behaviorSkills).indexOf(b.skill),G.behaviorSkills[b.skill]))+
        behaviorCell('potion',a,potLabels,pot,potLabels[pot]+' '+G.behaviorPotion(a)+'%')+'</div>';
    }).join('');
    const prompt=confirmReset?'<span>이 묶음의 대원을 추천값으로 바꿀까요?</span><button data-behavior="apply">추천값 적용</button>':'';
    const mode=g.behavior.formation || 'auto', formations=G.D.GUILD.formations;
    const description={auto:'통로 폭과 교전 중인 적 수에 맞춰 전개',column:'대원 여파 25% · 동행 화력 -5%',
      wedge:'어깨 진형에서 주인공 피해 -6% · 마차 차폐',line:'주인공 피해 +5% · 동행 화력 +8%'};
    const bar='<nav class="party-formations" aria-label="진형">'+formations.order.map(key=>
      '<button data-behavior="formation:'+key+'" aria-pressed="'+(key===mode)+'">'+formations[key].name+'</button>').join('')+
      '</nav><p>'+description[mode]+'</p>';
    const html=bar+'<nav aria-label="행동 묶음">'+tabs+'</nav><div class="behavior-head"><span>대원</span><span>대상</span>'+
      '<span>자리</span><span>기술</span><span>물약</span></div>'+ (rows ||
        '<p>조 편성에서 동행할 대원을 골라 주세요. 동행 정원은 '+g.level+'명입니다.</p>')+
      '<footer><button data-behavior="'+(confirmReset?'cancel':'recommend')+'" '+(rows?'':'disabled')+'>'+
      (confirmReset?'취소':'추천값')+'</button>'+prompt+'</footer>';
    const el=$('behavior-content');
    if (el.guildMarkup===html) return;
    const focus=document.activeElement?.dataset?.behavior;
    el.innerHTML=html; el.guildMarkup=html;
    if (focus) (el.querySelector('[data-behavior="'+focus+'"]') || el.querySelector('footer button'))?.focus();
  }
  function behaviorClick(e) {
    const button=e.target.closest('[data-behavior]');
    if (!button || button.disabled) return;
    const G=window.GAME, g=G.guildOf(), [op,arg]=button.dataset.behavior.split(':');
    const members=behaviorMembers(g), stamp=[behaviorTeam,g.behavior.active,...members.map(a=>a.id)].join('/');
    const a=members.find(a=>a.id===+arg);
    if (op==='formation') { G.dispatch({actorId:G.S.localId,type:'formation',mode:arg}); renderBehavior(); return; }
    if (op==='recommend' && members.length) { confirmReset=stamp; renderBehavior(); return; }
    if (op==='apply' && confirmReset===stamp) {
      for (const a of members) G.setPartyBehavior(a,G.recommendedBehavior(a),35);
    } else if (op==='preset' && Object.hasOwn(G.behaviorPresets,arg)) g.behavior.active=arg;
    else if (a && ['target','potion','position','skill'].includes(op)) {
      const b=G.partyBehavior(a), targets=Object.keys(G.behaviorTargets), pots=G.behaviorPotions;
      G.setPartyBehavior(a,op==='target'?targets[(targets.indexOf(b.target)+1)%targets.length]:b.target,
        op==='potion'?pots[(pots.indexOf(b.potion)+1)%pots.length]:b.potion,
        op==='position'?(b.position+1)%G.formationLabels(a).length:b.position,op==='skill'?Object.keys(G.behaviorSkills)[(Object.keys(G.behaviorSkills).indexOf(b.skill)+1)%3]:b.skill);
    } else { confirmReset=''; renderBehavior(); return; }
    confirmReset=''; G.saveGame(); renderBehavior();
    if (!$('shop').classList.contains('hidden')) renderGuild(G.S.p);
  }
  function partyPicker(g) {
    return '<div class="guild-tools">'+g.parties.map((party,i)=>guildButton('party:'+i,(i+1)+'조 · '+party.ids.length+'/4'+(guildParty===i?' ✓':''))).join('')+'</div>';
  }
  function teamControls(a,g) {
    const G=window.GAME, party=g.parties[guildParty], m=party.mission, members=G.guildMembers(party);
    const pay=G.guildPay(members), owner=g.parties.find(p=>p.ids.includes(a.id)), current=party.ids.indexOf(a.id);
    const unavailable=!G.guildAllowed() || !members.length || G.S.p.gold<pay || members.some(b=>b.respawn);
    const op=current>=0?(memberSlot==null||memberSlot===current?'조에서 빼기':'자리 이동'):memberSlot!=null&&memberSlot<members.length?'교체':'편성';
    const seats=Array.from({length:4},(_,i)=>guildButton('slot:'+i,(i+1)+' · '+escapeGuild(members[i]?.name||'빈자리')+
      (memberSlot===i?' ✓':''),!!m||i>members.length)).join('');
    const actions=m?guildButton('recall','조 복귀',m.type==='escort'&&!G.canFormEscort()):
      guildButton('order:escort','동행 출발',unavailable||!!G.escortParty()||!G.canFormEscort()||members.length>g.level);
    return partyPicker(g)+'<div class="guild-tools four">'+seats+'</div><div class="guild-tools">'+
      guildButton('assign:'+a.id,escapeGuild(a.name)+' '+op,!!m||g.posts.includes(a.id)||!!(owner&&owner!==party)||
        current<0&&members.length===4&&memberSlot==null)+actions+
      guildButton('view:gate','성문 수비',!!m&&m.type!=='gate')+guildButton('view:wall','성벽 발판')+'</div>'+
      '<p>'+ (m?missionName(m):'동행 '+members.length+'/'+g.level+'명 · 보수 '+pay+'G · 빨강 '+DATA.GUILD.escort.pocket+'병(인간 '+DATA.RACES.human.strength.pocket+'병) · 주황 '+DATA.GUILD.escort.orange+'병씩')+
      '</p><p>'+escapeGuild(party.result||'')+'</p>';
  }
  function wallControls(a,g) {
    const G=window.GAME, from=g.posts.indexOf(a.id);
    return '<p>성벽 '+g.posts.filter(Boolean).length+'/'+G.D.GUILD.limits[g.level].posts+'명 · '+
      (from>=0?'발판 이동 무료':'배치 보수 '+G.guildPay([a])+'G')+'</p><div class="guild-tools four">'+
      G.D.WALL_POSTS.map((p,i)=>{
        const old=g.roster.find(b=>b.id===g.posts[i]), why=G.guildPostReason(i,a.id);
        return guildButton('wall:'+i+':'+a.id,seatName(i)+'<small>'+escapeGuild(old?.name||'빈 발판')+'</small><small>'+
          (why||(old?'교체':'배치'))+'</small>',!!why);
      }).join('')+'</div>'+ (from>=0?guildButton('unwall:'+a.id,'발판에서 내려 대기'):'');
  }
  function gateControls(g) {
    const G=window.GAME, party=g.parties[guildParty], m=party.mission, members=G.guildMembers(party);
    const stance=m?.stance||party.stance||'front', otherDuty=m && m.type!=='gate';
    const unavailable=!G.guildAllowed() || !members.length || (!m && (G.S.p.gold<G.guildPay(members)||members.some(a=>a.respawn)));
    return partyPicker(g)+'<div class="guild-tools">'+['front','yard'].map((s,i)=>guildButton('stance:'+s,
      ['문 앞 고정','안마당 대기'][i]+(stance===s?' ✓':''),!!otherDuty)).join('')+'</div><div class="guild-tools four">'+
      Object.entries(guildDirections).map(([key,name])=>guildButton('order:gate:'+key,name+'문',unavailable||otherDuty||
        g.parties.some(p=>p!==party&&p.mission?.type==='gate'&&p.mission.target===key))).join('')+'</div><p>'+
      (m?missionName(m):'출발 보수 '+G.guildPay(members)+'G')+'</p>'+(m?guildButton('recall','조 복귀',m.type==='escort'&&!G.canFormEscort()):'');
  }
  function dispatchControls(g) {
    const G=window.GAME, party=g.parties[guildParty], members=G.guildMembers(party), m=party.mission;
    const plan=G.dispatchPlan('cave',dispatchDepth,members), pay=G.guildPay(members);
    const unavailable=!!m || !G.guildAllowed() || !members.length || members.some(a=>a.respawn) || G.S.p.gold<pay ||
      g.parties.filter(p=>p.mission?.type==='nest').length>=G.D.GUILD.limits[g.level].nests;
    return '<div class="guild-dispatch"><div class="work-head">'+partyPicker(g)+
      Object.entries(G.D.GUILD.dispatch).map(([k,d])=>guildButton('depth:'+k,d.name+(dispatchDepth===k?' ✓':''))).join('')+'</div><p>'+
      (plan.front?'앞줄 '+plan.front+'명':'앞줄 없음 · 부상 위험 ↑')+' / 뒷줄 '+plan.back+'명 / '+(plan.support?'법사 · 물약 소모 ↓':'법사 없음')+
      ' · 보수 '+pay+'G</p><div class="guild-tools four">'+Object.entries(G.D.NESTS).map(([key,n])=>{
        const route=G.dispatchPlan(key,dispatchDepth,members);
        return guildButton('order:nest:'+key,n.name+' · '+route.safety+'<small>'+route.seconds+'초 · '+G.D.GUILD.recommend[key]+'</small>',
          unavailable||!G.nestReady(key)||G.guildDispatchAt(key));
      }).join('')+'</div><div class="work-head">'+(m?missionName(m)+(m.type==='nest'?' '+Math.floor(m.elapsed)+'/'+G.dispatchPlan(m.target,m.depth,members).seconds+'초':'')+
        guildButton('recall','조 복귀',m.type==='escort'&&!G.canFormEscort()):escapeGuild(party.result||''))+'</div></div>';
  }
  function supplies(g) {
    const G=window.GAME, upgrade=G.guildUpgradeCost();
    const receipt=g.parties.map(p=>p.receipt).filter(Boolean).sort((a,b)=>b.seq-a.seq)[0];
    const card=receipt?'<article class="guild-receipt"><header><strong>'+G.D.NESTS[receipt.key].name+' · '+escapeGuild(receipt.result)+'</strong>'+
      guildButton('receipt:'+receipt.seq,'영수증 닫기')+'</header><div class="receipt-stats"><span>'+portrait(receipt.star)+
      '<b>'+escapeGuild(receipt.star.name)+'</b> 활약 · '+G.guildClasses[receipt.star.cls].name+'</span><span>'+receipt.floor+
      '층 도달</span><span>🔴 '+receipt.red+' · 🟠 '+receipt.orange+'병</span><span>📦 '+receipt.boxes+'개</span></div><p>부상 · '+
      (receipt.injured.map(escapeGuild).join(', ')||'없음')+'</p>'+escapeGuild(receipt.quote||'')+'</article>':'<p>도착한 파견 영수증이 없습니다.</p>';
    return '<div class="guild-supplies">'+card+'<h4>전리품 상자</h4><p>'+Object.entries(lootNames).map(([k,n])=>n+' '+g.loot[k]+'/'+G.GUILD_CAPS[k]).join(' · ')+
      '</p><div class="work-head">'+guildButton('claim','상자 수령',!Object.values(g.loot).some(Boolean))+
      (upgrade?guildButton('upgrade','길드 확장 '+upgrade+'G',G.S.p.gold<upgrade):'')+'</div></div>';
  }
  const tableFields=[['name','이름'],['race','종족'],['cls','직업'],['grade','등급'],['lv','레벨'],['hp','체력'],['hit','한 방'],
    ['every','간격'],['range','사거리'],['traits','성격'],['skill','동행 스킬'],['duty','임무']];
  function compareTable(g,trainees) {
    const G=window.GAME;
    const rows=g.roster.map(a=>({
      id:a.id,name:a.name,race:raceOf(a).name,mark:['orc','scalefolk','elf'].includes(a.race)?raceMark(a):'',cls:G.guildClasses[a.cls].name,grade:G.D.GUILD.grades[a.grade].name,lv:a.lv,
      ...groundStats(a),traits:a.traits.map(k=>G.GUILD_TRAITS[k].name).join('·'),
      skill:G.escortSlots(a).map(k=>G.D.skills[a.cls].slots[k].name).join(' · '),duty:dutyLabel(a,g,trainees)
    }));
    const value=row=>sortKey==='grade'?['일반','정예','영웅'].indexOf(row.grade):row[sortKey];
    rows.sort((a,b)=>{
      const x=value(a),y=value(b);
      return (typeof x==='number'?x-y:x.localeCompare(y,'ko'))*sortDirection || a.id-b.id;
    });
    return '<table class="guild-table" aria-label="길드원 비교"><thead><tr>'+tableFields.map(([k,n])=>
      '<th scope="col" aria-sort="'+(sortKey===k?(sortDirection===1?'ascending':'descending'):'none')+'">'+guildButton('sort:'+k,n+
        (sortKey===k?(sortDirection===1?'↑':'↓'):''))+'</th>').join('')+'</tr></thead><tbody class="table-body">'+rows.map(r=>
      '<tr data-guild="row:'+r.id+'" class="'+(selectedMember===r.id?'selected':'')+'">'+tableFields.map(([k])=>'<td>'+
        (k==='race'?r.mark:'')+(k==='name'?guildButton('row:'+r.id,escapeGuild(r.name)):escapeGuild(r[k]))+'</td>').join('')+'</tr>').join('')+
      '</tbody></table>'+(rows.length?'':'<p>길드원이 없습니다. 모집에서 첫 대원을 고르세요.</p>');
  }
  function memberDetail(a,g,trainees) {
    const G=window.GAME, hire=guildTab==='hire', full=g.roster.length>=G.D.GUILD.limits[g.level].roster;
    const owner=g.parties.find(p=>p.ids.includes(a.id)), post=g.posts.indexOf(a.id);
    const busy=!!(a.respawn||owner?.mission||post>=0);
    const action=hire ? (full?guildButton('release','내보낼 대원 선택'):guildButton('hire:'+a.id,'고용 '+G.guildHireCost(a)+'G',
      !G.guildAllowed()||G.S.p.gold<G.guildHireCost(a))) :
      guildButton('view:'+(guildView==='detail'?'team':'detail'),guildView==='detail'?'임무':'상세')+
      guildButton('dismiss:'+a.id,dismissId===a.id?'종료 확정':'계약 종료',busy);
    const duty=dutyLabel(a,g,trainees);
    const status=hire?Math.ceil(a.wait/60)+'분 남음':a.respawn?'부상 '+Math.ceil(a.respawn)+'초':
      post>=0?seatName(post):owner?(g.parties.indexOf(owner)+1)+'조 · '+duty:duty;
    let body;
    if (guildView==='team') body=teamControls(a,g);
    else if (guildView==='wall') body=wallControls(a,g);
    else if (guildView==='gate') body=gateControls(g);
    else body=profilePages(a,detailPage)+(hire?recruitCompare(a,g):'');
    return profileHead(a,action,status)+body;
  }
  function raceScreen(p) {
    const G=window.GAME, id=selectedRace || p.race, r=DATA.RACES[id];
    const regions={dwarf:'plateau',elf:'taiga',orc:'waste',scalefolk:'swamp'};
    const cards=Object.values(DATA.RACES).map(r=>{
      const open=G.raceUnlocked(r.id), place=DATA.WORLD_REGIONS[r.meet?.region || regions[r.id]].name;
      return '<button type="button" data-guild="racePick:'+r.id+'" aria-pressed="'+(r.id===id)+'" class="'+(open?'known':'locked')+'"><b>'+
        (r.mark?raceMark({race:r.id}):'')+r.name+'</b><small>'+(p.race===r.id?'현재 종족':open?'해금됨':place+'에서 만난다')+'</small></button>';
    }).join('');
    const wait=Math.max(0,Math.ceil(((p.raceReadyAt||0)-Date.now())/1000));
    return '<div class="hero-races"><div class="race-cards">'+cards+'</div><div>'+(id===p.race ? heroPortrait(p.cls,p.gender) : '')+'<h4>'+r.name+'</h4><p>'+r.description+'</p>'+
      (r.strength?raceLines({race:id}):'<p>'+r.status+'</p>')+
      guildButton('raceChange:'+id,'이 종족으로',!G.canChangeRace(id))+
      '<small>'+(wait?'다시 변경까지 '+Math.floor(wait/60)+'분 '+wait%60+'초':'무료 · 변경 뒤 5분 대기')+'</small></div></div>';
  }
  function renderGuild(p) {
    if (activeShopTab!=='guild') return;
    const G=window.GAME, g=G.guildOf(), hire=guildTab==='hire', list=hire?g.recruits:g.roster;
    const limit=G.D.GUILD.limits[g.level], trainees=G.trainingMembers().map(a=>a.id);
    const a=list.find(b=>b.id===(hire?selectedRecruit:selectedMember))||list[0];
    if (hire) selectedRecruit=a?.id; else selectedMember=a?.id;
    if (!g.parties[guildParty]) guildParty=0;
    const btn=guildButton, receipts=g.parties.filter(p=>p.receipt).length;
    const nav='<strong>모험가 길드</strong>'+btn('tab:members','길드원'+(hire?'':' ✓'))+btn('tab:hire','모집'+(hire?' ✓':''))+
      (hire?btn('view:supplies','상자·영수증'+(receipts?' ('+receipts+')':'')):
        btn('view:'+(guildView==='table'?'detail':'table'),guildView==='table'?'상세 보기':'표로 비교')+btn('view:team','조 편성')+
        btn('behavior','파티 행동')+btn('view:dispatch','파견')+(receipts?btn('view:supplies','영수증 '+receipts):''))+
      '<span class="nav-space"></span>'+btn('view:facilities','마을 시설')+btn('close','닫기');
    guildHtml($('guild-nav'),nav);
    if ($('guild-party-open')) $('guild-party-open').hidden=!G.canManageFieldParty(p,G.S.world) || G.townUnderAttack();
    const wide=['table','supplies','dispatch','facilities','races'].includes(guildView);
    $('guild-wide').hidden=!wide; $('guild-spread').hidden=wide;
    if (wide) {
      let body;
      if (guildView==='races') body=raceScreen(p);
      if (guildView==='table') body=compareTable(g,trainees);
      if (guildView==='supplies') body=supplies(g);
      if (guildView==='dispatch') body=dispatchControls(g);
      if (guildView==='facilities') body='<div class="guild-tools four">'+guildButton('view:races','주인공 종족')+
        Array.from(document.querySelectorAll('.shop-tabs [data-shop-tab]')).filter(b=>b.dataset.shopTab!=='camp').map(b=>guildButton('facility:'+b.dataset.shopTab,
          escapeGuild(b.textContent),b.disabled)).join('')+'</div>';
      guildHtml($('guild-wide'),body);
      return;
    }
    const cards=list.map(b=>memberCard(b,a.id,hire?G.D.GUILD.grades[b.grade].name:dutyLabel(b,g,trainees)));
    if (!hire) while (cards.length<8) cards.push('<button type="button" class="member-card vacant" data-guild="tab:hire">+ 빈자리</button>');
    const gridClass=hire?'roster-grid recruit-grid':'roster-grid';
    const heading=hire?'방문자 '+list.length+'/4 · 다음 '+Math.ceil(g.recruitIn/60)+'분':'길드 '+g.level+'단계 · 대원 '+list.length+'/'+limit.roster;
    const foot=hire?'정원 '+g.roster.length+'/'+limit.roster+' · '+(!G.guildAllowed()?'넓은 들판 Lv5부터 고용':'고용할 후보를 고르세요'):
      releaseChoice?'내보낼 대원을 고른 뒤 계약 종료를 누르세요.':'훈련 '+trainees.length+'/2 · 30초마다 10 XP · Lv'+G.trainingCap()+'까지';
    guildHtml($('guild-list'),'<header>'+heading+'<b>'+p.gold+'G</b></header><div class="roster-grid">'+cards.join('')+
      '</div><small>'+foot+'</small>');
    guildHtml($('guild-info'),a?memberDetail(a,g,trainees):'<div class="guild-blank"><h4>'+(hire?'방문자가 없습니다':'길드원이 없습니다')+
      '</h4>'+(hire?'다음 방문까지 '+Math.ceil(g.recruitIn/60)+'분':btn('tab:hire','첫 대원 모집'))+'</div>');
  }
  function guildClick(e) {
    const b=e.target.closest('[data-guild]');
    if (!b || b.disabled) return false;
    const G=window.GAME, g=G.guildOf(), [op,value,target]=b.dataset.guild.split(':'), party=g.parties[guildParty];
    if (op!=='dismiss') dismissId=null;
    switch(op) {
      case 'close': $('shop-close').onclick(); return true;
      case 'behavior':
        ui.openPartyBehavior(guildView==='team' ? guildParty : undefined); return true;
      case 'facility': if (value!=='guild') { setShopTab(value); return true; } guildView='detail'; break;
      case 'release':
      case 'tab':
        releaseChoice=op==='release';
        guildTab=op==='release'?'members':value; guildView='detail'; memberSlot=tableRow=null; break;
      case 'view': {
        if (value==='races') selectedRace=G.S.p.race;
        guildView=value; tableRow=null; memberSlot=null;
        if (value==='team') {
          const index=g.parties.findIndex(p=>p.ids.includes(selectedMember));
          if (index>=0) guildParty=index;
        }
        break;
      }
      case 'pick': if (guildTab==='hire') selectedRecruit=+value; else selectedMember=+value; break;
      case 'row':
        selectedMember=+value;
        if (tableRow===selectedMember) guildView='detail';
        tableRow=selectedMember; break;
      case 'sort': sortDirection=sortKey===value?-sortDirection:1; sortKey=value; tableRow=null; break;
      case 'page': detailPage=value; break;
      case 'racePick': selectedRace=value; break;
      case 'raceChange': G.changeRace(value); break;
      case 'party': guildParty=+value; memberSlot=null; break;
      case 'slot': memberSlot=memberSlot===+value?null:+value; break;
      case 'depth': dispatchDepth=value; break;
      case 'hire':
        if (+value===selectedRecruit && G.guildHire(+value)) selectedMember=+value;
        break;
      case 'assign':
        if (+value===selectedMember && G.guildAssign(guildParty,+value,memberSlot)) memberSlot=null;
        break;
      case 'order': G.guildOrder(guildParty,value,target,party.mission?.stance||party.stance||'front',dispatchDepth); break;
      case 'stance':
        if (party.mission) G.guildOrder(guildParty,'gate',party.mission.target,value);
        else party.stance=value;
        break;
      case 'recall': G.guildRecall(guildParty); break;
      case 'wall': if (+target===selectedMember) G.guildPost(+value,+target); break;
      case 'unwall': if (+value===selectedMember) G.guildPost(g.posts.indexOf(+value),null); break;
      case 'receipt': {
        const entry=g.parties.find(p=>p.receipt?.seq===+value);
        if (entry) { delete entry.receipt; G.saveGame(); }
        break;
      }
      case 'claim': G.guildClaim(); break;
      case 'upgrade': G.guildUpgrade(); break;
      case 'dismiss':
        if (+value!==selectedMember) break;
        if (dismissId===+value) {
          if (G.guildDismiss(+value) && releaseChoice) { guildTab='hire'; releaseChoice=false; }
          dismissId=null;
        }
        else dismissId=+value;
        break;
    }
    handlingGuildClick=true;
    try { renderGuild(G.S.p); } finally { handlingGuildClick=false; }
    return true;
  }
  ui.postDrawer = (sel,rect,obstacles) => {
    const drawer=$('post-drawer');
    if (!sel) { if (!drawer.hidden) drawer.hidden=true; if (fieldMember!=null) closePostProfile(); return; }
    if (fieldMember!=null) ui.inspectPost(fieldMember);
    const G=window.GAME, g=G.guildOf();
    const candidates=g.roster.filter(a=>G.guildClasses[a.cls].wall);
    const actions=sel.side && sel.post==null ? G.commandActions(sel.side) : [];
    const sig=JSON.stringify([actions,sel.post,sel.side,sel.replace,g.posts,g.parties.map(p=>p.ids),candidates.map(a=>[a.id,a.name,a.cls,a.lv,a.grade,
      g.posts[sel.post]===a.id && Math.ceil(a.hp),
      sel.post!=null && G.guildPostReason(sel.post,a.id),a.pots?.red,a.pots?.orange]),g.level]);
    if (drawer.dataset.signature!==sig) {
      drawer.dataset.signature=sig;
      const heading=sel.post!=null ? seatName(sel.post) : guildDirections[sel.side]+'문 사수대';
      const body=sel.post!=null ? seatCards(sel.post,sel.replace) :
        G.D.WALL_POSTS.map((p,i)=>p.side===sel.side?guildButton('seat:'+i,seatName(i)):'').join('');
      const commands=actions.map(a=>guildButton(a.id+':'+sel.side,a.title,a.disabled)).join('');
      drawer.innerHTML=(commands ? '<div class="guild-row command-actions">'+commands+'</div>' : '')+'<div class="guild-row"><strong>'+heading+'</strong>'+guildButton('close','닫기')+'</div>'+body;
    }
    const ceiling=Math.min(rect.bottom,...obstacles.filter(r=>r.width>0 && r.height>0 && r.top>rect.top).map(r=>r.top));
    drawer.classList.toggle('compact',ceiling-rect.top<150);
    drawer.style.left=Math.round(rect.left+6)+'px';
    drawer.style.width=Math.min(rect.width-12,500)+'px';
    drawer.style.maxHeight=Math.max(48,Math.min(rect.height*.35,ceiling-rect.top-4))+'px';
    drawer.hidden=false;
    drawer.style.top=Math.max(rect.top+2,ceiling-drawer.offsetHeight-4)+'px';
  };

  let lastDepotSig = '';
  const ledgerOps={donate:'기부',take:'인출',npc:'비번 대원 기부',raid:'수조 약탈',stow:'대원 반납',resupply:'대원 보급',tankPut:'수조 입고',tankTake:'수조 출고'};
  function renderDepotPage(actor) {
    const shared=depotPage==='shared', log=depotPage==='log';
    $('depot-box').hidden=shared || log;
    $('depot-shared-box').hidden=!shared; $('depot-log-box').hidden=!log;
    for (const btn of $('pane-depot').querySelectorAll('[data-depot-page]'))
      btn.setAttribute('aria-pressed',String(btn.dataset.depotPage===depotPage));
    if (shared) renderStorage(actor,true);
    if (log) {
      const entries=GAME.S.world.depotShared.log.slice().reverse();
      $('depot-log-box').innerHTML=entries.map(([t,name,op,label,n])=>
        '<p>'+[t+'초',name,ledgerOps[op],label+' ×'+n].map(escapeGuild).join(' · ')+'</p>').join('') || '<p>출납 기록이 없습니다.</p>';
    }
  }
  ui.storageMessage=text=>{
    const message=$('storage-feedback');
    if (message) message.textContent=text;
  };
  function renderStorage(p,shared) {
    const G=GAME,w=G.S.world,box=shared?w.depotShared:p.vault,names=G.storageNames;
    const pane=$(shared?'depot-shared-box':'pane-vault');
    const btn=(op,title,attrs='',disabled=false)=>'<button type="button" data-storage-op="'+op+'" '+attrs+(disabled?' disabled':'')+'>'+title+'</button>';
    const row=(label,actions)=>'<div class="storage-row"><span>'+label+'</span><div>'+actions+'</div></div>';
    const quantities=(op,key,take)=>[1,10,...(take?['slow']:[]),'all'].map(n=>
      btn(op,'×'+(n==='all'?'전부':n==='slow'?'쾌속':n),'data-key="'+key+'" data-count="'+n+'"')).join('');
    $('shop-gold').textContent='소지 골드 '+p.gold.toLocaleString()+' G';
    let html='';
    if (shared) {
      const rec=G.dailyRecord(p,w), cfg=DATA.PUBLIC_DEPOT_BOX;
      html='<h3>공동 수리 기금 · '+box.gold+' G</h3>'+row('소지 '+p.gold+' G',btn('donateGold','100G 기부','data-count="100"')+btn('donateGold','전부 기부','data-count="all"'))+
        '<p>오늘 무료 인출 '+rec.freeUsed+' / '+G.dailyLimit(w)+'점 · 초과 1점당 1G</p><p>순기부 '+Math.max(0,rec.donatedVal-rec.takenVal).toFixed(2)+'점 · '+cfg.renownPerPts+'점당 명성 1 · 오늘 '+rec.renownEarned+' / '+cfg.dailyRenownCap+'</p>';
    } else {
      ui.syncTreasuryLedger(p);
      html='<h3>개인 금고 · 비상금 '+box.gold+' G</h3>'+row('소지 '+p.gold+' G · 성벽 외상 '+(p.wallDebt || 0)+' G',
        btn('putGold','+100G','data-count="100"')+btn('putGold','+전부','data-count="all"')+btn('takeGold','−100G','data-count="100"')+btn('takeGold','−전부','data-count="all"'))+
        row('길드 전리품 · '+escapeGuild($('ledger-loot').textContent),btn('guildClaim','전리품 수령')+'<button data-ledger-detail>돈창고 장부 자세히</button>');
    }
    html+='<h3>'+ (shared?'보급 장비 · +3까지':'예비 장비')+'</h3>';
    if (!shared) html+='<p>착용 장비를 맡기면 대장간에서 새 +0 장비를 살 수 있습니다.</p>';
    for (const slot of KnightGear.supported(p)?KnightGear.slots:['weapon','armor']) {
      const gear=p.gear[slot];
      html+=row('착용 '+names[slot]+' · '+(gear?'+'+gear.lv:'비어 있음'),
        btn(shared?'donateGear':'storeGear',shared?'기부':'금고에 맡기기','data-slot="'+slot+'"',!gear || shared && gear.lv>3));
    }
    for (const e of box.slots.filter(e=>e.k==='gear'))
      html+=row(escapeGuild(DATA.CLASSES[e.cls]?.name || e.cls)+' '+(e.item?KnightGear.name(e.item):names[e.slot])+' <b>+'+Number(e.lv)+'</b>',
        btn(shared?'takeGear':'equipGear',shared?'꺼내 착용':'착용 / 맞교환','data-uid="'+Number(e.uid)+'"',e.cls!==p.cls && !(e.slot!=='weapon' && KnightGear.supported(e) && KnightGear.supported(p)) || shared && !!p.gear[e.slot]));
    const keys=shared?DATA.PUBLIC_DEPOT_BOX.allowedItems:DATA.VAULT_BOX.storableItems;
    html+='<h3>물품 · '+box.slots.length+' / '+(shared?G.depotSlots(p):G.vaultSlots(p))+'칸</h3>';
    if (!shared) html+=btn('putAllLoot','전리품·재료 일괄 보관');
    for (const key of keys) {
      const n=G.carried(p,key), stock=G.stored(box,key);
      if (n) html+=row(names[key]+' '+n+' · '+(shared?'기부':'맡기기'),quantities(shared?'donateItem':'putItem',key,false));
      if (stock) html+=row(names[key]+' '+stock+' · 꺼내기',quantities('takeItem',key,true));
    }
    if (!shared) {
      const next=DATA.VAULT_BOX.levels[box.lv+1];
      if (next) html+='<p>본관 증축 · '+Object.entries(next.cost).map(([k,n])=>names[k]+' '+n).join(' · ')+'</p>'+
        btn('upgrade','금고 확장 · '+next.slots+'칸','',!G.canUseVault(p,w,'upgrade'));
    }
    if (pane.storageMarkup!==html) { pane.innerHTML=html; pane.storageMarkup=html; }
  }
  function renderDepot(p, force) {
    const G = window.GAME, D = window.DATA, box = $('depot-box'); if (!box || !G.depotOf) return;
    const d = G.depotOf(p), pts = G.depotPts(p), cap = D.DEPOT.cap;
    const w=G.S.world.well, cfg=D.WELL.levels[w.lv], next=D.WELL.levels[w.lv+1], off=w.lastOffline;
    const step=G.depotStep(), start=D.DEPOT.steps[step], end=D.DEPOT.steps[step+1];
    const room=G.bagSpace('red','slow'), upgrade=G.canUpgradeWell();
    const sig=JSON.stringify([d,p.inv.red,p.inv.orange,p.cartOverflow,w.lv,w.autoBuy,w.frostCoil,w.ironValve,p.res?.blackIron,p.res?.frostResin,p.res?.mireAmber,G.S.world.well?.lotusFilter,off,room,upgrade,p.gold,G.mapRegion]);
    if (!force && sig===lastDepotSig) return;
    lastDepotSig=sig;
    const names={gold:'골드',jelly:'점액',fang:'송곳니',essence:'정수',ore:'광석'};
    const cost=next && Object.entries(next.cost).map(([key,n])=>names[key]+' '+n).join(' · ');
    box.innerHTML = `<div class="forge-card">
        <div class="forge-name">🔴 ${d.red}병 · 🟠 ${d.orange}병</div>
        <div>창고 ${pts.toLocaleString()} / ${cap.toLocaleString()}점</div>
        <div class="wall-bar"><i style="width:${end?(pts-start)/(end-start)*100:100}%"></i><span>외형 ${step+1}/10 · ${end?'다음 단계 '+end.toLocaleString()+'점':'최종 단계'}</span></div>
        ${p.cartOverflow ? '<div>수레 반납 대기 · 빨강 '+p.cartOverflow+'병</div>' : ''}
        ${off?.secs ? '<div>오프라인 '+Math.floor(off.secs/60)+'분 · 🔴 +'+off.red+' · 🟠 +'+off.orange+'</div>' : ''}
        <div class="forge-name">붉은샘 우물 Lv${w.lv} · ${cfg.name}</div>
        <div>펌프꾼 ${cfg.workers}명 · 분당 🔴 ${cfg.redPerMin+(w.lotusFilter?2:0)+(w.frostCoil?3:0)} · 🟠 ${cfg.orangePerMin+(w.lotusFilter ? .5 : 0)+(w.ironValve ? .5 : 0)} · 오프라인 ${cfg.offlineHrs+(w.frostCoil?2:0)}시간</div>
        ${(G.mapRegion===1 || p.interior) && (w.lotusFilter || p.res?.mireAmber) ? w.lotusFilter?'연꽃 정화 여과조 설치 완료':`<button data-depot="filter">연꽃 정화 여과조 · 심연 연꽃 호박 14개 + 2400골드 (보유 ${p.res?.mireAmber || 0}개)</button>`:''}
        ${(G.mapRegion===1 || p.interior) && (w.frostCoil || p.res?.frostResin) ? w.frostCoil?'은솔 보온 증류관 설치 완료':`<button data-depot="coil">은솔 보온 증류관 · 서리 송진 결정 12개 + 1800골드 (보유 ${p.res?.frostResin || 0}개)</button>`:''}
        ${(G.mapRegion===1 || p.interior) && (w.ironValve || p.res?.blackIron) ? w.ironValve?'흑철 밸브 보강 완료':`<button data-depot="valve">우물 밸브 · 그을린 흑철 10개 + 1200골드 (보유 ${p.res?.blackIron || 0}개)</button>`:''}
        ${G.mapRegion!==1 && !p.interior?'본성 붉은샘 우물에서 승급 가능':G.isDemo() && w.lv>=D.DEMO.maxWellLv?'정식판에서 이어지는 구역이다.':next?`<button data-depot="upgrade" ${upgrade?'':'disabled'}>Lv${w.lv+1} 승급 · ${cost}</button>${next.stage?' 넓은 들판 해금 필요':next.boss1?' 지역 1 보스 처치 필요':''}`:''}
      </div>
      <div class="forge-card">
        <button data-depot="take:red:slow" ${!d.red||!room?'disabled':''}>🎒 쾌속 채우기 (무료)</button>
        <button data-depot="take:red:50">🔴 +50</button>
        <button data-depot="take:orange:10">🟠 +10</button>
        <button data-depot="take:red:all">최대 무게까지</button>
        ${room>d.red?`<button data-depot="buy">🪙 부족분 상점 구매 · 1병 ${G.potPrice('red',50)/50}G</button>`:''}
      </div>
      <div class="forge-card">
        <div class="forge-name">맡기기 (내 가방 → 창고)</div>
        <button data-depot="put:red:50" ${!p.inv.red ? 'disabled' : ''}>빨강 ×50</button>
        <button data-depot="put:red:all" ${!p.inv.red ? 'disabled' : ''}>빨강 전부 (${p.inv.red})</button>
        <button data-depot="put:orange:10" ${!p.inv.orange ? 'disabled' : ''}>주황 ×10</button>
        <button data-depot="put:orange:all" ${!p.inv.orange ? 'disabled' : ''}>주황 전부 (${p.inv.orange})</button>
        <label><input type="checkbox" data-depot="autoBuy" ${w.autoBuy?'checked':''}>길드원 부족분 상점 자동 구매</label>
      </div>`;
  }
  ui.depotClick = (e) => {
    const G = window.GAME, b = e.target.closest('[data-depot]'); if (!b) return false;
    const [op, kind, n] = b.dataset.depot.split(':');
    if (op==='filter') G.dispatch({type:'upgradeWellFilter'});
    if (op==='coil') G.upgradeFrostCoil();
    if (op==='valve') G.upgradeWellValve();
    else if (op==='upgrade') G.upgradeWell();
    else if (op==='buy') G.fillBagFromShop();
    else if (op==='autoBuy') { G.S.world.well.autoBuy=b.checked; G.saveGame(); }
    else (op==='put' ? G.depotPut : G.depotTake)(kind,['all','slow'].includes(n)?n:Number(n));
    renderDepot(G.S.p, true); lastShopSig = ''; renderShop(G.S.p); return true;
  };

  // v2.06a 대장간 통합 강화 화면 (세 직업 4부위+가방 여분 · 지금→다음 비교 · 성공률/파괴 미리 알림 · 0.5초 결과 연출 · 연속 강화)
  let lastForgeSig = '';
  const gearTabs={enh:'<svg viewBox="0 0 16 16" aria-hidden="true"><use href="#pi-anvil"/></svg>강화',craft:'<svg viewBox="0 0 16 16" aria-hidden="true"><use href="#pi-hammer"/></svg>제작',buy:'<svg viewBox="0 0 16 16" aria-hidden="true"><use href="#pi-scroll"/></svg>보급',bag:'<svg viewBox="0 0 16 16" aria-hidden="true"><use href="#pi-bag"/></svg>정리'};
  let gearTab='enh',craftMode='make',gearSelection=null,castKind='greatsword',enhTarget=null;
  let temperTarget=null,temperOptIdx=0;
  let armedEquippedId=null,lastBrokenBagKind=null,legacyForgeSlot='weapon';
  let forgeBanner=null,forgeFxSeq=0,forgeFxPlayed=0;

  function gearButton(op,key,label,disabled=false,extraAttrs='') {
    return `<button type="button" data-kit="${op}" data-key="${escapeGuild(key)}" ${extraAttrs} ${disabled?'disabled':''}>${label}</button>`;
  }
  // v2.29d 토벌 인장 연성(대장간 '보급' 탭 한 줄)
  function sealCraftRow(p) {
    const S=DATA.DUNGEON_SEAL,k=S.craft,n=KnightGear.seals(p),scroll=Math.max(p.mats.weapon|0,p.mats.armor|0);
    const ok=n<S.cap && p.gold>=k.gold && (p.gearAsh|0)>=k.ash && scroll>=k.scroll;
    return '<div class="forge-sec-label">'+S.name+' <span>던전 판에 자동 1장 · 보상 ×'+S.goldMul+'·보스 좋은 장비 (보유 '+n+'/'+S.cap+')</span></div>'+
      '<div class="kit-list">'+gearButton('sealCraft','seal','🔖 인장 연성 · '+k.gold+'G (잿가루'+(p.gearAsh|0)+'/'+k.ash+'·주문서'+scroll+'/'+k.scroll+')',!ok)+'</div>';
  }
  function setForgeBanner(tier, txt) {
    forgeFxSeq++;
    forgeBanner = { seq: forgeFxSeq, tier, text: txt };
    forgeMsg(txt, tier === 'boom' ? 'boom' : tier === 'leap' ? 'leap' : ['ok', 'manifest', 'awaken'].includes(tier) ? 'ok' : '');
  }
  function playForgeResultSfx(G, p, r, afterItem) {
    if (!G?.SFX) return;
    if (r === 'boom') {
      G.SFX.gearBreak();
      return;
    }
    if (r === 'ok') {
      const le = p?.lastEnhance;
      const lv = afterItem?.lv ?? le?.newLv ?? 0;
      const awKind = (le?.awaken === '각성' || lv === 7) ? 'awaken'
        : (le?.awaken === '발현' || DATA.GEAR.awaken[lv]) ? 'manifest'
        : false;
      const extra = !awKind && (p?.gearLeap || le?.leap) ? 'leap' : '';
      G.SFX.forgeHammer(awKind, extra);
    }
  }
  function resolveForgeTarget(p) {
    const bag = p.gearBag || [];
    const lessonLockWep = p.prologue?.townLesson === 3;
    if (typeof enhTarget === 'string' && enhTarget.startsWith('slot:')) {
      const sl = enhTarget.slice(5);
      if (KnightGear.slots.includes(sl)) return p.gear[sl] ? p.gear[sl].id : enhTarget;
    }
    if (typeof enhTarget === 'string' && enhTarget.startsWith('broken:')) {
      const kd = enhTarget.slice(7);
      if (DATA.KNIGHT_GEAR.prices[kd] != null) return enhTarget;
    }
    const allLive = [...bag, ...KnightGear.slots.map(s => p.gear[s])].filter(Boolean);
    const cur = allLive.find(i => i.id === enhTarget);
    if (cur && !(lessonLockWep && p.gear.weapon?.id === cur.id && bag.some(i => i.cracked))) {
      return cur.id;
    }
    if (bag.length) {
      const pick = bag.find(i => i.cracked)
        || (lastBrokenBagKind && bag.find(i => !i.locked && i.kind === lastBrokenBagKind))
        || bag.find(i => !i.locked && i.kind === p.gear.weapon?.kind)
        || bag.find(i => !i.locked)
        || bag[0];
      if (pick) return pick.id;
    }
    if (lastBrokenBagKind && DATA.KNIGHT_GEAR.prices[lastBrokenBagKind] != null) {
      return 'broken:' + lastBrokenBagKind;
    }
    const wornFallback = (!lessonLockWep && p.gear.weapon?.id)
      || p.gear.armor?.id
      || p.gear.shield?.id
      || p.gear.belt?.id;
    return wornFallback || 'slot:weapon';
  }
  function crossForgeBonus(G, p, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return 0;
    const iron = G.hasIronForge(p, slot);
    const suf = slot === 'weapon' ? 'Weapon' : 'Armor';
    const tiers = (iron ? 1 : 0) + (p.cross?.['frost' + suf] ? 1 : 0) + (p.cross?.['mire' + suf] ? 1 : 0) + (p.cross?.['sulfur' + suf] ? 1 : 0);
    return tiers * (slot === 'weapon' ? 3 : 2) + (p.cross?.['ice' + suf] ? (slot === 'weapon' ? DATA.ICE_FORGE.atk : DATA.ICE_FORGE.def) : 0)
      + (p.cross?.['jungle' + suf] ? (slot === 'weapon' ? DATA.JUNGLE_FORGE.atk : DATA.JUNGLE_FORGE.def) : 0);
  }
  function renderCrossForgeButtons(G, p, slot, statWord) {
    if ((slot !== 'weapon' && slot !== 'armor') || !(G.mapRegion === 1 || p.interior)) return '';
    const iron = G.hasIronForge(p, slot);
    const suf = slot === 'weapon' ? 'Weapon' : 'Armor';
    const frost = !!p.cross?.['frost' + suf];
    const mire = !!p.cross?.['mire' + suf];
    const rows = [];
    if (iron || p.res?.blackIron) {
      rows.push(iron
        ? '<span class="cross-done">✓ 흑철 단조</span>'
        : `<button type="button" class="cross-forge-btn" data-forge="${slot}">흑철 단조 (${p.res.blackIron}/8 · ${slot === 'weapon' ? 600 : 500}G · ${statWord}+${slot === 'weapon' ? 3 : 2})</button>`);
    }
    if (iron) {
      rows.push(frost
        ? '<span class="cross-done">✓ 은솔 벼림</span>'
        : `<button type="button" class="cross-forge-btn" data-resin="${slot}">은솔 벼림 (${p.res?.frostResin || 0}/10 · ${slot === 'weapon' ? 900 : 750}G)</button>`);
    }
    if (frost) {
      rows.push(mire
        ? '<span class="cross-done">✓ 연꽃 단조</span>'
        : `<button type="button" class="cross-forge-btn" data-mire="${slot}">심연 연꽃 단조 (${p.res?.mireAmber || 0}/12 · ${slot === 'weapon' ? 1200 : 1000}G)</button>`);
    }
    if (mire) {   // v2.18 백열 유황 단조
      const f=DATA.SULFUR_FORGE, sulfur=!!p.cross?.['sulfur' + suf];
      rows.push(sulfur
        ? '<span class="cross-done">✓ 백열 유황 단조</span>'
        : `<button type="button" class="cross-forge-btn" data-sulfur="${slot}">백열 유황 단조 (${p.res?.whiteSulfur || 0}/${f.count} · ${f.gold[slot]}G · ${statWord}+${slot === 'weapon' ? f.atk : f.def})</button>`);
      if (sulfur && (p.res?.iceCrystal || p.cross?.['ice' + suf])) {   // v2.19 청빙 극한 단조
        const g=DATA.ICE_FORGE, extra=slot === 'weapon' ? `공+${g.atk} · 공속+${g.speed}%` : `방+${g.def} · 최대 체력+${g.hpPct}%`;
        rows.push(p.cross?.['ice' + suf]
          ? `<span class="cross-done">✓ 청빙 극한 단조 · ${extra}</span>`
          : `<button type="button" class="cross-forge-btn" data-iceforge="${slot}">청빙 극한 단조 (${p.res?.iceCrystal || 0}/${g.count} · ${g.gold[slot]}G · ${extra})</button>`);
        if (p.cross?.['ice' + suf] && (p.res?.venomSap || p.cross?.['jungle' + suf])) {   // v2.20 밀림 수액 단조
          const j=DATA.JUNGLE_FORGE, more=slot === 'weapon' ? `공+${j.atk} · 공속+${j.speed}%` : `방+${j.def} · 최대 체력+${j.hpPct}%`;
          rows.push(p.cross?.['jungle' + suf]
            ? `<span class="cross-done">✓ 밀림 수액 단조 · ${more}</span>`
            : `<button type="button" class="cross-forge-btn" data-jungleforge="${slot}">밀림 수액 단조 (${p.res?.venomSap || 0}/${j.count} · ${j.gold[slot]}G · ${more})</button>`);
        }
      }
    }
    // v2.17 각인: 재료를 한 번이라도 얻었거나 이미 새겼으면 보인다.
    for (const [id,eng] of Object.entries(DATA.ENGRAVINGS || {})) {
      const spec=eng[slot], have=p.res?.[eng.res] || 0, name=DATA.LAND_MATS[eng.res]?.name || eng.res;
      if (!spec || !(have || p.engrave?.[slot])) continue;
      rows.push(p.engrave?.[slot]===id
        ? `<span class="cross-done">✓ ${eng.name} · ${spec.text}</span>`
        : `<button type="button" class="cross-forge-btn" data-engrave="${slot}:${id}">${eng.name} (${name} ${have}/${spec.count} · ${spec.gold}G · ${spec.text})</button>`);
    }
    return rows.length ? `<div class="anvil-cross">${rows.join('')}</div>` : '';
  }
  function renderScrollSupplyRow(p, stone) {
    const C = DATA.KNIGHT_GEAR, sc = C.scrollCraft;
    const cost = C.scrollPrices[stone];
    const shortName = stone === 'weapon' ? '무기 주문서' : '방어구 주문서';
    const canGold = p.gold >= cost;
    const jelly = p.inv.jelly | 0, fang = p.inv.fang | 0;
    const canCraft = p.gold >= sc.gold && jelly >= sc.jelly && fang >= sc.fang;
    const opPrefix = KnightGear.supported(p) ? 'data-kit' : 'data-legacy-op';
    return `<div class="anvil-supply">` +
      `<button type="button" ${opPrefix}="scroll" data-key="${stone}" ${canGold ? '' : 'disabled'}>📜 ${shortName} +1 <b>${cost}G</b></button>` +
      `<button type="button" ${opPrefix}="scrollCraft" data-key="${stone}" ${canCraft ? '' : 'disabled'}>⚗ 전리품 연성 <b>${sc.gold}G</b><small>점액${jelly}/${sc.jelly}·송곳니${fang}/${sc.fang}</small></button>` +
    `</div>`;
  }
  function renderKnightEnhanceView(p, tabbar, cap) {
    const G = window.GAME, D = window.DATA, C = D.KNIGHT_GEAR, bag = p.gearBag;
    const slots = { weapon: '무기', shield: '방패', armor: '갑옷', belt: '허리띠' };
    const slotIcons = { weapon: '⚔', shield: '🛡', armor: '🧥', belt: '⟡' };
    const twoHand = !KnightGear.oneHand(p.gear.weapon?.kind);
    const lessonLockWep = p.prologue?.townLesson === 3;
    enhTarget = resolveForgeTarget(p);

    // 1. 착용 장비 4칸 + 가방 8칸 고르기 영역
    const wornTiles = Object.entries(slots).map(([slot, label]) => {
      const i = p.gear[slot];
      const isWepLessonLocked = slot === 'weapon' && lessonLockWep;
      const isSelected = !!(i && enhTarget === i.id);
      if (isWepLessonLocked) {
        const curSt = i ? KnightGear.stat(i) + crossForgeBonus(G, p, slot) : 0;
        return `<button type="button" class="forge-slot-tile is-locked" data-enh="weapon" disabled>` +
          `<small class="fslot-head">${slotIcons[slot]} ${label}</small>` +
          `<b class="fslot-name">${i ? '+' + i.lv + ' ' + KnightGear.name(i) : '없음'}</b>` +
          `<small class="fslot-sub">장착 무기 잠금 · 공+${curSt}</small></button>`;
      }
      if (!i) {
        const emptySel = enhTarget === 'slot:' + slot;
        return `<button type="button" class="forge-slot-tile is-empty" data-kit="enhEmptySlot" data-key="${slot}" aria-pressed="${emptySel}">` +
          `<small class="fslot-head">${slotIcons[slot]} ${label}</small>` +
          `<b class="fslot-name">${emptySel ? '◆ ' : ''}비어 있음</b>` +
          `<small class="fslot-sub">+0 보충 가능</small></button>`;
      }
      const stWord = slot === 'weapon' ? '공' : '방';
      const curSt = KnightGear.stat(i) + crossForgeBonus(G, p, slot);
      const sp = KnightGear.specialInfo?.(i);
      const border = D.GEAR_GRADE[i.grade]?.color || sp?.border || '';
      const onBack = slot === 'shield' && twoHand;
      const extraEnh = (slot === 'weapon' && i.lv >= cap && !isSelected) ? ' data-enh="weapon"' : '';
      return `<button type="button" class="forge-slot-tile${onBack ? ' on-back' : ''}${sp ? ` is-special sp-${sp.tier}` : ''}" data-kit="enhTarget" data-key="${escapeGuild(i.id)}" aria-pressed="${isSelected}"${border ? ` style="border-color:${border}"` : ''}${extraEnh}>` +
        `<small class="fslot-head">${slotIcons[slot]} ${label}${onBack ? '(등)' : ''}${i.locked ? ' 🔒' : ''}</small>` +
        `<b class="fslot-name">${isSelected ? '◆ ' : ''}${sp ? `<i class="kit-dot" style="color:${sp.accent}">●</i> ` : ''}+${i.lv} ${KnightGear.name(i)}</b>` +
        `<small class="fslot-sub">${stWord}+${curSt}${sp ? ' · ' + sp.kindLabel : ''}${i.lv >= cap ? ' · 최대' : ''}</small></button>`;
    }).join('');

    const bagTiles = [];
    for (let n = 0; n < C.capacity; n++) {
      const i = bag[n];
      if (!i) {
        bagTiles.push('<button type="button" class="bag-empty" data-kit="enhTarget" data-key="" disabled><span>빈 칸</span></button>');
        continue;
      }
      const isSelected = enhTarget === i.id;
      const sl = KnightGear.slotOf(i.kind);
      const stWord = sl === 'weapon' ? '공' : '방';
      const sp = KnightGear.specialInfo?.(i);
      const color = D.GEAR_GRADE[i.grade]?.color || sp?.border || '#8a795d';
      const org = ORIGIN_TAGS[i.origin] || '';
      const optShort = sp ? sp.kindLabel : (i.options || []).map(o => D.GEAR_OPTIONS[o.key][1]).join('·');
      const sub = [org, optShort || (i.cracked ? '연습용' : '여분')].filter(Boolean).join(' ');
      bagTiles.push(
        `<button type="button" class="${sp ? `is-special sp-${sp.tier}` : ''}" data-kit="enhTarget" data-key="${escapeGuild(i.id)}" aria-pressed="${isSelected}" style="border-color:${color}">` +
          `<b>${isSelected ? '◆ ' : ''}+${i.lv}${sp ? ` <i class="kit-dot" style="color:${sp.accent}">●</i>` : ''}</b>` +
          `<strong class="forge-tile-stat">${i.locked ? '🔒' : stWord + '+' + KnightGear.stat(i)}</strong>` +
          `<span>${i.star ? '★' : ''}${KnightGear.name(i)}</span>` +
          `<small>${sub}</small>` +
        `</button>`
      );
    }

    const wornSlot = KnightGear.slots.find(s => p.gear[s] && p.gear[s].id === enhTarget) || null;
    const targetItem = wornSlot ? p.gear[wornSlot] : bag.find(i => i.id === enhTarget) || null;
    const fxTier = forgeBanner?.tier || 'idle';
    const defaultStrip = targetItem
      ? (wornSlot
        ? '⚠ 착용 장비 선택 · 부서지면 빈손이 됩니다'
        : '📦 가방 여분 선택 · 부서져도 착용 장비는 안전해요')
      : '강화할 장비를 위 칸에서 고르거나 +0 기본 장비를 보충하세요';
    const stripText = forgeBanner?.text || defaultStrip;

    let anvilBody = '';
    if (targetItem) {
      const slot = wornSlot || KnightGear.slotOf(targetItem.kind);
      const stone = (slot === 'shield' || slot === 'belt') ? 'armor' : slot;
      const stName = D.GEAR.stone[stone].name;
      const mats = p.mats[stone] | 0;
      const statWord = slot === 'weapon' ? '공격' : '방어';
      const crossAdd = wornSlot ? crossForgeBonus(G, p, slot) : 0;
      const curStat = KnightGear.statAt(targetItem, targetItem.lv) + crossAdd;
      const nextLv = Math.min(D.GEAR.max, targetItem.lv + 1);
      const leapLv = Math.min(D.GEAR.max, targetItem.lv + 2);
      const nextStat = KnightGear.statAt(targetItem, nextLv) + crossAdd;
      const leapStat = KnightGear.statAt(targetItem, leapLv) + crossAdd;
      const delta = nextStat - curStat;
      const onBack = wornSlot === 'shield' && twoHand;
      const locBadge = wornSlot
        ? `<span class="anvil-tag is-worn">${onBack ? '🛡 등에 멘 방패' : '⚠ 착용 중'}</span>`
        : `<span class="anvil-tag is-spare">📦 가방 여분</span>`;

      let compareHtml = '';
      if (targetItem.lv < cap) {
        const msBadge = targetItem.lv === 3
          ? '<span class="ms-chip is-manifest">🌟 다음 +4 발현!</span>'
          : targetItem.lv === 6
            ? '<span class="ms-chip is-awaken">⚡ 다음 +7 각성!</span>'
            : targetItem.lv >= 7
              ? '<span class="ms-chip is-awaken">⚡ 발현 · 각성 완료</span>'
              : targetItem.lv >= 4
                ? '<span class="ms-chip is-manifest">🌟 발현 완료 · +7 각성 대기</span>'
                : '<span class="ms-chip">+4 발현 · +7 각성</span>';
        const leapNote = targetItem.lv <= D.GEAR_ASH.leapMax && leapLv > nextLv
          ? `<span class="leap-hint">✦ 20% 두 계단 시 +${leapLv}(+${leapStat})</span>`
          : '';
        const heroTotalNote = (wornSlot && !onBack)
          ? `내 총${statWord} ${fmtStatNum(slot === 'weapon' ? p.atk : p.def)} → <b>${fmtStatNum((slot === 'weapon' ? p.atk : p.def) + delta)}</b>`
          : (!wornSlot && p.gear[slot]
            ? `현재 착용 ${slots[slot]} +${KnightGear.stat(p.gear[slot]) + crossForgeBonus(G, p, slot)} · 성공 시 이 여분 <b>+${nextStat}</b>`
            : `현재 착용 ${slots[slot]} 없음 · 성공 시 <b>+${nextStat}</b>`);
        const optDetail = targetItem.special && C.recipes[targetItem.special]
          ? `<div class="anvil-extra">● 특별 능력(${slot === 'belt' ? '상시' : '+4 발현 / +7 각성'}): ${escapeGuild(C.recipes[targetItem.special][5])}</div>`
          : (targetItem.options?.length
            ? `<div class="anvil-extra">유지 옵션: ${targetItem.options.map(o => formatGearOption(p, o)).join(' · ')}</div>`
            : '');
        compareHtml =
          `<div class="anvil-stat-main">` +
            `<span class="st-kind">+${targetItem.lv} → +${nextLv} · ${statWord}</span>` +
            `<strong class="st-now">+${curStat}</strong><span class="st-arr">▸</span><strong class="st-next">+${nextStat}</strong>` +
            `<em class="cmp-up">▲+${delta}</em>` +
          `</div>` +
          `<div class="anvil-meta-row">${msBadge}${leapNote}</div>` +
          `<div class="anvil-total-line">${heroTotalNote}</div>` +
          optDetail;
      } else {
        const capMsg = G.isDemo() && cap === D.DEMO.maxEnhanceLv
          ? '데모 최대 단계(+5) · 정식판에서 +12 개방'
          : '최고 강화 단계(+12) 달성!';
        compareHtml =
          `<div class="anvil-stat-main"><span class="st-kind">${statWord}</span><strong class="st-next">+${curStat}</strong></div>` +
          `<div class="anvil-total-line">${capMsg}</div>`;
      }

      let riskHtml = '';
      let pct = '0%';
      if (targetItem.lv < cap) {
        const rate = D.KNIGHT_GEAR.rateOf(targetItem.lv);
        const pctNum = rate * 100;
        pct = pctNum >= 100 ? '100%' : pctNum.toFixed(pctNum < 10 ? 1 : 0) + '%';
        const failPct = (100 - pctNum).toFixed(pctNum < 10 ? 1 : 0) + '%';
        const ashGain = KnightGear.ash(targetItem);
        riskHtml =
          `<div class="forge-meter" aria-hidden="true"><i style="width:${Math.max(4, pctNum).toFixed(1)}%"></i></div>` +
          `<div class="forge-rate-row"><span>성공 확률 <b>${pct}</b></span><span>실패 확률 <b class="boom">${failPct}</b></span></div>` +
          `<div class="forge-fail-preview">실패 시: <b class="boom">영구 파괴</b> · 무쇠 잿가루 <b>+${ashGain}</b> 획득${wornSlot ? ' · <span class="worn-warn">⚠ 부서지면 빈손</span>' : ''}</div>`;
      }

      const costHtml = `<div class="forge-cost-row"><span>비용: 📜 ${stName} 1장</span><b class="${mats > 0 ? 'has-mat' : 'no-mat'}">보유 ${mats}장</b></div>`;

      let actionHtml = '';
      const enhAttr = wornSlot ? `data-enh="${wornSlot}"` : '';
      if (wornSlot === 'weapon' && lessonLockWep) {
        actionHtml = `<div class="anvil-actions"><button type="button" class="forge-go" data-enh="weapon" disabled>장착 무기 잠금 · 가방 여분 무기를 고르세요</button></div>`;
      } else if (targetItem.lv >= cap) {
        actionHtml = `<div class="anvil-actions"><button type="button" class="forge-go" data-kit="enhance" data-key="${escapeGuild(targetItem.id)}" ${enhAttr} disabled>최대 단계 달성 (+${targetItem.lv})</button></div>`;
      } else if (targetItem.locked) {
        actionHtml = `<div class="anvil-actions is-split">` +
          `<button type="button" class="forge-go" data-kit="enhance" data-key="${escapeGuild(targetItem.id)}" ${enhAttr} disabled>🔒 잠금 보호 중</button>` +
          `<button type="button" class="forge-unlock-btn" data-kit="lock" data-key="${escapeGuild(targetItem.id)}">🔓 잠금 해제</button>` +
        `</div>`;
      } else if (mats <= 0) {
        actionHtml = `<div class="anvil-actions"><button type="button" class="forge-go" data-kit="enhance" data-key="${escapeGuild(targetItem.id)}" ${enhAttr} disabled>주문서 부족<small>아래에서 바로 보충</small></button></div>`;
      } else if (wornSlot) {
        const armed = armedEquippedId === targetItem.id;
        const stepTitle = nextLv === 4 ? '+4 발현' : nextLv === 7 ? '+7 각성' : '+' + nextLv;
        const label = armed
          ? `+${targetItem.lv} → ${stepTitle} 망치질<small>한 번 더 누르면 친다 · 성공 ${pct} · 실패 시 파괴</small>`
          : `+${targetItem.lv} → ${stepTitle} 강화<small>착용 중 · 두 번 눌러 확정 · 성공 ${pct}</small>`;
        actionHtml = `<div class="anvil-actions"><button type="button" class="forge-go danger ${armed ? 'is-armed' : 'is-warn'}" data-kit="enhance" data-key="${escapeGuild(targetItem.id)}" ${enhAttr} data-worn-arm="1">${label}</button></div>`;
      } else {
        const stepTitle = nextLv === 4 ? '+4 발현' : nextLv === 7 ? '+7 각성' : '+' + nextLv;
        actionHtml = `<div class="anvil-actions"><button type="button" class="forge-go danger" data-kit="enhance" data-key="${escapeGuild(targetItem.id)}">+${targetItem.lv} → ${stepTitle} 강화<small>성공 ${pct} · 주문서 1장</small></button></div>`;
      }

      const targetSp = KnightGear.specialInfo?.(targetItem);
      const spPlate = targetSp ? ` <span class="recipe-nameplate" style="border-color:${targetSp.accent};color:${targetSp.accent}">${targetSp.kindLabel}</span>` : '';
      anvilBody =
        `<div class="anvil-head"><b>◆ ${targetSp ? `<i class="kit-dot" style="color:${targetSp.accent}">●</i> ` : ''}+${targetItem.lv} ${KnightGear.name(targetItem)}${spPlate}</b>${locBadge}</div>` +
        compareHtml +
        riskHtml +
        costHtml +
        actionHtml +
        (!wornSlot && (slot === 'weapon' || slot === 'armor') && G.rackHangBag && window.GuildHQ ? `<div class="anvil-actions"><button type="button" class="forge-unlock-btn" data-kit="rackHang" data-key="${escapeGuild(targetItem.id)}">🪝 길드 장비대에 걸기 (모험가들이 마을 들를 때 맞으면 가져감)</button></div>` : '') +
        renderScrollSupplyRow(p, stone) +
        (wornSlot ? renderCrossForgeButtons(G, p, slot, statWord) : '');
    } else {
      // 빈 착용 슬롯 또는 가방 여분이 모두 깨진 직후 상태
      const isBrokenBag = typeof enhTarget === 'string' && enhTarget.startsWith('broken:');
      const slot = isBrokenBag ? KnightGear.slotOf(enhTarget.slice(7)) : (typeof enhTarget === 'string' && enhTarget.startsWith('slot:') ? enhTarget.slice(5) : 'weapon');
      const buyKind = isBrokenBag ? enhTarget.slice(7) : (slot === 'weapon' ? KnightGear.weaponKinds(p)[0] : slot);
      const stone = (slot === 'shield' || slot === 'belt') ? 'armor' : slot;
      const price = C.prices[buyKind] || 30;
      const bagFull = isBrokenBag && bag.length >= C.capacity;
      const keptCross = !isBrokenBag && (slot === 'weapon' || slot === 'armor') && crossForgeBonus(G, p, slot) > 0
        ? `<div class="anvil-extra">단조 보너스 유지 중 (+${crossForgeBonus(G, p, slot)}) · 새 장비 장착 시 즉시 적용</div>`
        : '';
      anvilBody =
        `<div class="anvil-head"><b>${isBrokenBag ? '모루 비어 있음 (여분 소진)' : slots[slot] + ' 칸 비어 있음'}</b><span class="anvil-tag">${isBrokenBag ? '착용 장비 안전' : '보충 가능'}</span></div>` +
        `<div class="anvil-total-line">${isBrokenBag ? '가방 속 여분 장비가 부서졌습니다. 새 +0 여분을 사서 바로 이어 강화하거나 위에서 다른 장비를 고르세요.' : '장착 중인 ' + slots[slot] + '이(가) 없습니다. +0 기본 장비를 사서 바로 채울 수 있습니다.'}</div>` +
        keptCross +
        `<div class="anvil-actions">` +
          (isBrokenBag
            ? `<button type="button" class="forge-go" data-kit="buyAnvil" data-key="${buyKind}" ${p.gold < price || bagFull ? 'disabled' : ''}>+0 ${C.names[buyKind]} 사서 모루에 올리기 (${price}G)</button>`
            : `<button type="button" class="forge-go" data-kit="buyEquipSlot" data-key="${slot}" ${p.gold < price ? 'disabled' : ''}>+0 ${C.names[buyKind]} 사서 바로 장착 (${price}G)</button>`) +
        `</div>` +
        renderScrollSupplyRow(p, stone);
    }

    return tabbar +
      `<div class="forge-enh-layout">` +
        `<div class="forge-pick-col">` +
          `<div class="forge-sec-label">착용 장비 <span>4칸 모두 강화 가능</span></div>` +
          `<div class="kit-grid forge-worn-grid">${wornTiles}</div>` +
          `<div class="forge-sec-label">가방 여분 ${bag.length}/${C.capacity} <span>여분은 1탭 즉시 연속 강화</span></div>` +
          `<div class="kit-grid bag-tiles forge-bag-grid">${bagTiles.join('')}</div>` +
        `</div>` +
        `<div class="forge-anvil-col">` +
          `<section class="forge-anvil fx-${fxTier}" data-fx="${fxTier}" data-fx-seq="${forgeBanner?.seq || 0}">` +
            `<div class="forge-result-strip fx-${fxTier}">${escapeGuild(stripText)}</div>` +
            anvilBody +
          `</section>` +
        `</div>` +
      `</div>`;
  }
  function resolveTemperTarget(p) {
    const bag = p.gearBag || [];
    const allLive = [...KnightGear.slots.map(s => p.gear[s]), ...bag].filter(Boolean);
    if (p.pendingTemper) {
      const pend = allLive.find(i => i.id === p.pendingTemper.itemId);
      if (pend) return pend.id;
    }
    const explicit = temperTarget && allLive.find(i => i.id === temperTarget);
    if (explicit) return explicit.id;
    const fromEnh = enhTarget && allLive.find(i => i.id === enhTarget && i.grade && i.options?.length);
    if (fromEnh) return fromEnh.id;
    const fromSel = gearSelection && allLive.find(i => i.id === gearSelection && i.grade && i.options?.length);
    if (fromSel) return fromSel.id;
    const firstGraded = allLive.find(i => i.grade && i.options?.length);
    if (firstGraded) return firstGraded.id;
    const fallback = (enhTarget && allLive.find(i => i.id === enhTarget)) || allLive[0];
    return fallback ? fallback.id : null;
  }
  function fmtCandidateRange(p, c) {
    const sign = c.key === 'reduce' ? '−' : '+';
    const unit = gearOptUnit(c.key);
    const lo = c.showLow ?? c.low, hi = c.showHigh ?? c.high;   // v2.29f 티어 배율 적용 범위
    const span = lo === hi ? `${sign}${lo}${unit}` : `${sign}${lo}~${hi}${unit}`;
    const excl = c.sameKey ? ` (${sign}${c.excludeVal}${unit} 제외)` : '';
    return `${gearOptLabel(p, c.key)} ${span}${excl}`;
  }
  function fmtGradeOptRange(grade, key) {
    const g = DATA.GEAR_GRADE[grade], def = DATA.GEAR_OPTIONS[key];
    if (!g || !def) return '';
    const [low, high] = def[3][g.rank - 1];
    const sign = key === 'reduce' ? '−' : '+', unit = gearOptUnit(key);
    return low === high ? `${sign}${low}${unit}` : `${sign}${low}~${high}${unit}`;
  }
  // v2.49d 37부 7-3 ④: 7티어 장비 · 마왕 첫 토벌 뒤 — 심연 정밀 뽑기 · 극한 연마
  function abyssForgeButtons(p, it, idx) {
    const ds = p.demonSiege, P = window.DATA.ABYSS_POLISH;
    if (!it || it.tier !== 7 || !ds?.throne?.firstEver) return '';
    const core = p.res?.abyssCore | 0, ash = p.gearAsh | 0, top = (ds.maxTier | 0) >= P.topThirdAtTier;
    const canRoll = ash >= P.roll.ash && core >= P.roll.abyssCore, next = KnightGear.polishNext(it, idx);
    const canPolish = next != null && ash >= P.polish.ash && core >= P.polish.abyssCore && (p.gold | 0) >= P.polish.gold;
    return '<div class="anvil-actions abyss-forge" style="display:grid;gap:6px;margin-top:6px">' +
      '<button type="button" class="forge-go" data-kit="abyssTemperRoll" data-key="' + escapeGuild(it.id) + '" data-opt="' + idx + '" style="min-height:48px;border:2px solid #8c52ff"' + (canRoll ? '' : ' disabled') + '>🔮 심연 정밀 뽑기 · 잿가루 ' + P.roll.ash + ' + 심연 핵 ' + P.roll.abyssCore + ' <small>' + (top ? '상위 35% 확정' : '상위 50% 확정') + '</small></button>' +
      '<button type="button" class="forge-go" data-kit="abyssPolish" data-key="' + escapeGuild(it.id) + '" data-opt="' + idx + '" style="min-height:48px;border:2px solid #ffd166"' + (canPolish ? '' : ' disabled') + '>' + (next == null ? '⚒ 최고 수치 달성' : '⚒ 수치 +1단 극한 연마 · 잿가루 ' + P.polish.ash + ' + 심연 핵 ' + P.polish.abyssCore + ' + ' + P.polish.gold.toLocaleString() + 'G') + '</button>' +
      '<div class="forge-cost-row"><span>보유 심연 핵 ' + core + '개</span></div></div>';
  }
  function renderKnightTemperView(p, tabbar, craftSubNav) {
    const D = window.DATA, C = D.KNIGHT_GEAR, bag = p.gearBag;
    const slots = { weapon: '무기', shield: '방패', armor: '갑옷', belt: '허리띠' };
    const slotIcons = { weapon: '⚔', shield: '🛡', armor: '🧥', belt: '⟡' };
    const twoHand = !KnightGear.oneHand(p.gear.weapon?.kind);
    temperTarget = resolveTemperTarget(p);
    const hasPending = !!(p.pendingTemper && [...Object.values(p.gear), ...bag].some(i => i && i.id === p.pendingTemper.itemId));

    const wornTiles = Object.entries(slots).map(([slot, label]) => {
      const i = p.gear[slot];
      if (!i) {
        return `<button type="button" class="forge-slot-tile is-empty" data-kit="temperTarget" data-key="" disabled>` +
          `<small class="fslot-head">${slotIcons[slot]} ${label}</small>` +
          `<b class="fslot-name">비어 있음</b>` +
          `<small class="fslot-sub">장비 없음</small></button>`;
      }
      const isSelected = temperTarget === i.id;
      const sp = KnightGear.specialInfo?.(i);
      const border = D.GEAR_GRADE[i.grade]?.color || sp?.border || '';
      const onBack = slot === 'shield' && twoHand;
      const optShort = (i.options || []).map(o => D.GEAR_OPTIONS[o.key][1]).join('·');
      return `<button type="button" class="forge-slot-tile${onBack ? ' on-back' : ''}" data-kit="temperTarget" data-key="${escapeGuild(i.id)}" aria-pressed="${isSelected}"${border ? ` style="border-color:${border}"` : ''}${hasPending && !isSelected ? ' disabled' : ''}>` +
        `<small class="fslot-head">${slotIcons[slot]} ${label}${onBack ? '(등)' : ''}${i.locked ? ' 🔒' : ''}</small>` +
        `<b class="fslot-name">${isSelected ? '◆ ' : ''}${sp ? `<i class="kit-dot" style="color:${sp.accent}">●</i> ` : ''}+${i.lv} ${KnightGear.name(i)}</b>` +
        `<small class="fslot-sub">${optShort ? '옵션 ' + optShort : '옵션 없음'}</small></button>`;
    }).join('');

    const bagTiles = [];
    for (let n = 0; n < C.capacity; n++) {
      const i = bag[n];
      if (!i) {
        bagTiles.push('<button type="button" class="bag-empty" data-kit="temperTarget" data-key="" disabled><span>빈 칸</span></button>');
        continue;
      }
      const isSelected = temperTarget === i.id;
      const sp = KnightGear.specialInfo?.(i);
      const color = D.GEAR_GRADE[i.grade]?.color || sp?.border || '#8a795d';
      const optShort = (i.options || []).map(o => D.GEAR_OPTIONS[o.key][1]).join('·');
      const sub = [i.locked ? '🔒' : '', optShort || (sp ? sp.kindLabel : '기본')].filter(Boolean).join(' ');
      bagTiles.push(
        `<button type="button" data-kit="temperTarget" data-key="${escapeGuild(i.id)}" aria-pressed="${isSelected}" style="border-color:${color}"${hasPending && !isSelected ? ' disabled' : ''}>` +
          `<b>${isSelected ? '◆ ' : ''}+${i.lv}${sp ? ` <i class="kit-dot" style="color:${sp.accent}">●</i>` : ''}</b>` +
          `<strong class="forge-tile-stat">${i.grade ? D.GEAR_GRADE[i.grade].name+(i.tier>1?' · '+i.tier+'티어':'') : sp ? '특별' : '기본'}</strong>` +
          `<span>${i.star ? '★' : ''}${KnightGear.name(i)}</span>` +
          `<small>${sub}</small>` +
        `</button>`
      );
    }

    const wornSlot = KnightGear.slots.find(s => p.gear[s] && p.gear[s].id === temperTarget) || null;
    const targetItem = wornSlot ? p.gear[wornSlot] : bag.find(i => i.id === temperTarget) || null;
    const fxTier = forgeBanner?.tier || (hasPending ? 'leap' : 'idle');
    const defaultStrip = hasPending
      ? '🎲 새 옵션이 뽑혔습니다 · [새 옵션 쓰기] 또는 [옛 옵션 유지]를 고르세요'
      : '🔥 무쇠 잿가루로 옵션 1칸을 다시 뽑습니다 · 장비 파괴 없음 · 잠금 장비도 가능';
    const stripText = forgeBanner?.text || defaultStrip;

    let anvilBody = '';
    if (targetItem && targetItem.grade && targetItem.options?.length) {
      const pt = hasPending && p.pendingTemper.itemId === targetItem.id ? p.pendingTemper : null;
      const selIdx = pt ? pt.optIndex : Math.max(0, Math.min(targetItem.options.length - 1, temperOptIdx | 0));
      temperOptIdx = selIdx;
      const curOpt = targetItem.options[selIdx];
      const cost = KnightGear.temperCost(targetItem);
      const ashNow = p.gearAsh | 0;
      const onBack = wornSlot === 'shield' && twoHand;
      const locBadge = wornSlot
        ? `<span class="anvil-tag is-worn">${onBack ? '🛡 등에 멘 방패' : '⚔ 착용 중'}</span>`
        : `<span class="anvil-tag is-spare">📦 가방 여분</span>`;
      const lockBadge = targetItem.locked ? `<span class="anvil-tag is-lock-ok">🔒 잠금 유지</span>` : '';

      const slotBtns = `<div class="temper-opt-list">` + targetItem.options.map((o, idx) => {
        const active = idx === selIdx;
        const rngTxt = fmtGradeOptRange(targetItem.grade, o.key);
        return `<button type="button" class="temper-opt-btn" data-kit="temperSlot" data-key="${idx}" aria-pressed="${active}"${pt ? ' disabled' : ''}>` +
          `<span><b>${active ? '◆ ' : ''}${idx + 1}칸</b> · ${escapeGuild(formatGearOption(p, o))}</span>` +
          `<small>범위 ${escapeGuild(rngTxt)}</small></button>`;
      }).join('') + `</div>`;

      if (pt) {
        const oldScore = Math.round((D.GEAR_SCORE[pt.oldOpt.key] || 0) * pt.oldOpt.value);
        const newScore = Math.round((D.GEAR_SCORE[pt.newOpt.key] || 0) * pt.newOpt.value);
        const diff = newScore - oldScore;
        const scoreBadge = diff > 0 ? `<em class="cmp-up">▲+${diff}점</em>` : diff < 0 ? `<em class="cmp-down">▼${diff}점</em>` : `<em class="cmp-eq">=동점</em>`;
        anvilBody =
          `<div class="anvil-head"><b>◆ +${targetItem.lv} ${KnightGear.name(targetItem)}</b><span>${locBadge}${lockBadge}</span></div>` +
          slotBtns +
          `<div class="temper-choice-box">` +
            `<div class="tchoice-row is-old"><small>옛 옵션 (${pt.optIndex + 1}칸 · 유지 가능)</small><b>${escapeGuild(formatGearOption(p, pt.oldOpt))}</b></div>` +
            `<div class="tchoice-row is-new"><small>✨ 새로 뽑힌 옵션</small><b>${escapeGuild(formatGearOption(p, pt.newOpt))} ${scoreBadge}</b></div>` +
            `<div class="anvil-total-line">무쇠 잿가루 ${pt.cost}개 소모 완료 (남은 잿가루 ${ashNow}개) · 추가 비용 없음</div>` +
          `</div>` +
          `<div class="anvil-actions is-split">` +
            `<button type="button" class="forge-go temper-apply" data-kit="temperApply">✨ 새 옵션 쓰기</button>` +
            `<button type="button" class="forge-go temper-keep" data-kit="temperKeep">↩ 옛 옵션 유지</button>` +
          `</div>`;
      } else {
        const cands = KnightGear.temperCandidates(targetItem, selIdx);
        const candPills = cands.map(c => `<span class="temper-cand-chip">${escapeGuild(fmtCandidateRange(p, c))}</span>`).join('');
        const canRoll = ashNow >= cost && cands.length > 0;
        anvilBody =
          `<div class="anvil-head"><b>◆ +${targetItem.lv} ${KnightGear.name(targetItem)}</b><span>${locBadge}${lockBadge}</span></div>` +
          slotBtns +
          `<div class="anvil-stat-main temper-cur-line">` +
            `<span class="st-kind">지금 ${selIdx + 1}칸</span>` +
            `<strong class="st-now">${escapeGuild(formatGearOption(p, curOpt))}</strong>` +
            `<span class="st-arr">▸</span>` +
            `<strong class="st-next">아래 후보 중 1개 추첨</strong>` +
          `</div>` +
          `<div class="temper-pool-box">` +
            `<div class="temper-pool-head">뽑힐 수 있는 옵션 목록과 범위 (${D.GEAR_GRADE[targetItem.grade].name} 등급 · ${cands.length}종)</div>` +
            `<div class="temper-cand-wrap">${candPills}</div>` +
          `</div>` +
          `<div class="forge-fail-preview">안전 보장: <b>장비 파괴 없음(0%)</b> · 강화 +${targetItem.lv}${targetItem.locked ? ' · 🔒잠금' : ''} 그대로 유지</div>` +
          `<div class="forge-cost-row"><span>비용: 🔥 무쇠 잿가루 ${cost}개 (뽑을 때 소모)</span><b class="${ashNow >= cost ? 'has-mat' : 'no-mat'}">보유 ${ashNow}개</b></div>` +
          `<div class="anvil-actions">` +
            `<button type="button" class="forge-go temper-go" data-kit="temperRoll" data-key="${escapeGuild(targetItem.id)}" data-opt="${selIdx}" ${canRoll ? '' : 'disabled'}>` +
              (canRoll ? `🔥 ${selIdx + 1}칸 옵션 뽑기 (무쇠 잿가루 ${cost}개)` : `🔥 무쇠 잿가루 부족 (${cost}개 필요 · 보유 ${ashNow}개)`) +
            `</button>` +
          `</div>` +
          abyssForgeButtons(p, targetItem, selIdx);   // v2.49d 37부 7-3
      }
    } else {
      const itemTitleTxt = targetItem ? `+${targetItem.lv} ${KnightGear.name(targetItem)}` : '선택된 등급 장비 없음';
      anvilBody =
        `<div class="anvil-head"><b>◆ ${escapeGuild(itemTitleTxt)}</b><span class="anvil-tag">담금질 대상 아님</span></div>` +
        `<div class="anvil-total-line">기본·특별 장비에는 무작위 옵션 칸이 없습니다. 위 착용 칸이나 가방에서 <b>[거] · [벼] · [빛]</b> 등급 장비를 고르면 옵션 1칸을 다시 뽑을 수 있습니다.</div>` +
        `<div class="forge-cost-row"><span>등급별 비용: [거친] 2개 · [벼린] 5개 · [빛나는] 10개</span><b class="has-mat">보유 잿가루 ${p.gearAsh | 0}개</b></div>` +
        `<div class="anvil-actions"><button type="button" class="forge-go" data-kit="temperRoll" data-key="" disabled>등급 장비([거]·[벼]·[빛])를 선택하세요</button></div>`;
    }

    return tabbar + craftSubNav +
      `<div class="forge-enh-layout is-temper">` +
        `<div class="forge-pick-col">` +
          `<div class="forge-sec-label">착용 장비 <span>해제·잠금 해제 없이 바로 담금질</span></div>` +
          `<div class="kit-grid forge-worn-grid">${wornTiles}</div>` +
          `<div class="forge-sec-label">가방 여분 ${bag.length}/${C.capacity} <span>[거]·[벼]·[빛] 옵션 1칸 재추첨</span></div>` +
          `<div class="kit-grid bag-tiles forge-bag-grid">${bagTiles.join('')}</div>` +
        `</div>` +
        `<div class="forge-anvil-col">` +
          `<section class="forge-anvil fx-${fxTier}" data-fx="${fxTier}" data-fx-seq="${forgeBanner?.seq || 0}">` +
            `<div class="forge-result-strip fx-${fxTier}">${escapeGuild(stripText)}</div>` +
            anvilBody +
          `</section>` +
        `</div>` +
      `</div>`;
  }
  function knightForge(p,bagOnly=false) {
    const C=DATA.KNIGHT_GEAR,bag=p.gearBag,slots={weapon:'무기',shield:'방패',armor:'갑옷',belt:'허리띠'};
    const cap=Math.min(DATA.GEAR.max,GAME.smithCap());
    const hasPending=!!(p.pendingTemper && [...Object.values(p.gear),...bag].some(i=>i && i.id===p.pendingTemper.itemId));
    const tabbar='<nav class="kit-grid kit-nav">'+Object.entries(gearTabs).map(([k,title])=>
      `<button type="button" data-kit="tab" data-key="${k}" aria-pressed="${gearTab===k}">${title}${k==='craft' && hasPending?' ●':''}</button>`).join('')+'</nav>';
    const itemName=i=>(i.special?'<span class="kit-dot">●</span> ':'')+'+'+i.lv+' '+KnightGear.name(i);
    if(!bagOnly && gearTab==='enh') {
      return renderKnightEnhanceView(p, tabbar, cap);
    }
    let html=bagOnly?'':tabbar;
    if(!bagOnly && gearTab==='buy') {
      const sc=C.scrollCraft, jelly=p.inv.jelly|0, fang=p.inv.fang|0;
      const canCraft=p.gold>=sc.gold && jelly>=sc.jelly && fang>=sc.fang;
      return html+
        '<div class="forge-sec-label">기본 장비 보급 <span>여분 강화 연습·복구용</span></div>'+
        '<div class="kit-list">'+Object.entries(C.prices).filter(([k])=>KnightGear.kindsFor(p).includes(k)).map(([k,n])=>
          gearButton('buy',k,C.names[k]+' · '+n+'골드',p.gold<n || bag.length>=C.capacity)).join('')+'</div>'+
        '<div class="forge-sec-label">강화 주문서 보급 <span>넓은 들판 전리품 연성 시 30G 절약</span></div>'+
        '<div class="kit-list">'+
          Object.entries(C.scrollPrices).map(([slot,cost])=>gearButton('scroll',slot,'📜 '+DATA.GEAR.stone[slot].name+' · '+cost+'골드 (보유 '+(p.mats[slot]|0)+')',p.gold<cost)).join('')+
          Object.keys(C.scrollPrices).map(slot=>gearButton('scrollCraft',slot,'⚗ '+(slot==='weapon'?'무기':'방어구')+' 주문서 연성 · '+sc.gold+'G (점액'+jelly+'/'+sc.jelly+'·송곳니'+fang+'/'+sc.fang+')',!canCraft)).join('')+
        '</div>'+sealCraftRow(p);
    }
    if(!bagOnly && gearTab==='craft'){
      const craftSubNav=
        `<div class="craft-mode-nav" role="tablist" aria-label="특별 제작과 옵션 담금질 전환">`+
          `<button type="button" data-kit="craftMode" data-key="make" aria-pressed="${craftMode!=='temper'}">특별 제작 · 주조</button>`+
          `<button type="button" data-kit="craftMode" data-key="temper" aria-pressed="${craftMode==='temper'}">옵션 담금질${hasPending?' ●':''}</button>`+
        `</div>`;
      if(craftMode==='temper') {
        return renderKnightTemperView(p, tabbar, craftSubNav);
      }
      html+=craftSubNav;
      if(forgeBanner?.text) {
        html+=`<div class="forge-result-strip fx-${forgeBanner.tier || 'info'} craft-banner">${escapeGuild(forgeBanner.text)}</div>`;
      }
      const a=DATA.GEAR_ASH,needAsh=Math.max(0,a.cost-p.gearAsh),needGold=Math.max(0,a.gold-p.gold);
      const parts={greatsword:'양손검',sword:'한손검',spear:'창',shield:'방패',armor:'갑옷',belt:'허리띠'};
      if(p.cls!=='knight'){
        for(const k of C.weaponKinds) delete parts[k];
        for(const k of KnightGear.weaponKinds(p)) parts[k]=C.names[k];
      }
      if(!parts[castKind]) castKind=KnightGear.weaponKinds(p)[0];
      html+='<article class="forge-card ash-cast"><b>무쇠 잿가루 '+p.gearAsh+'</b><div class="cast-parts">'+Object.entries(parts).map(([k,label])=>gearButton('castKind',k,(k===castKind?'◆ ':'')+label)).join('')+'</div>'+
        gearButton('cast',castKind,'잿가루 주조',!!(needAsh || needGold || bag.length>=C.capacity))+'<small>'+
        (needAsh || needGold?'부족 · 잿가루 '+needAsh+' · 골드 '+needGold:bag.length>=C.capacity?'가방이 가득 찼다':'잿가루 '+a.cost+' · '+a.gold+'골드')+'</small></article>';
      return html+Object.entries(C.recipes).filter(([,r])=>KnightGear.kindsFor(p).includes(r[1])).map(([k,[title,rKind,mats,gold,,effect]])=>{
      const sp=KnightGear.specialInfo(k,0);
      const lines=Object.entries(mats).map(([key,n])=>{
        const have=p.inv[key]||0, missing=Math.max(0,n-have);
        return C.materials[key]+' '+n+'개'+(missing?' ('+missing+'개 부족)':' (보유 '+have+')');
      });
      const missing=Math.max(0,gold-p.gold);
      lines.push(gold+'골드'+(missing?' ('+missing+'골드 부족)':''));
      const slotWord=KnightGear.slotOf(rKind)==='weapon'?'무기':'방어구';
      return `<article class="forge-card is-recipe" data-recipe="${escapeGuild(k)}" style="border-left-color:${sp.accent}">`+
        `<div class="recipe-head"><b><span class="kit-dot" style="color:${sp.accent}">●</span> ${title}</b><span class="recipe-nameplate" style="border-color:${sp.accent};color:${sp.accent}">${sp.kindLabel}</span></div>`+
        `<p class="recipe-effect">${rKind==='belt'?'착용 즉시':'발현 +4 / 각성 +7'} · ${effect}</p>`+
        `<p class="recipe-cost">${lines.join(' · ')} · 잿가루 0 (${slotWord})</p>`+
        gearButton('craft',k,bag.length>=C.capacity?'가방이 가득 찼다':'제작',bag.length>=C.capacity || missing>0 || Object.entries(mats).some(([m,n])=>(p.inv[m]||0)<n))+
        `</article>`;
    }).join('');
    }
    html+='<div class="kit-grid">'+Object.entries(slots).map(([slot,label])=>{
      const i=p.gear[slot],locked=slot==='shield' && !KnightGear.oneHand(p.gear.weapon?.kind);
      return gearButton('pick',i?.id || '',(p.prologue?.townLesson===2 && !i && (slot==='armor'||slot==='belt')?'<span class="empty-lesson">'+label+'</span>':label)+'<br>'+(locked && i?'등에 멤':locked?(p.cls==='wizard'?'마법봉 전용':p.cls==='crossbow'?'손석궁 전용':'한손검 전용'):i?itemName(i):'비어 있음'),!i || locked);
    }).join('')+'</div>';
    const worn=Object.values(p.gear).find(i=>i && i.id===gearSelection),it=worn || bag.find(i=>i.id===gearSelection);
    html+='<div class="ash-bar">'+gearButton('autoAsh','','자동 분해: '+DATA.GEAR_ASH.modes[p.autoAsh])+'<span>잿가루 '+p.gearAsh+'</span></div>';
    if(it){
      const ref=KnightGear.reference(p,it);
      const column=(obj,title)=>{
        if(!obj) return '<div>'+title+' · 없음</div>';
        return '<div><b>'+title+' '+(KnightGear.slotOf(obj.kind)==='weapon'?'공':'방')+' '+KnightGear.stat(obj)+'</b>'+
          (obj.options || []).map(o=>'<span>'+formatGearOption(p,o)+'</span>').join('')+'</div>';
      };
      html+='<section class="gear-compare">'+column(ref,'현재')+column(it,'선택')+'</section><div class="kit-grid gear-actions">'+
        gearButton('equip',it.id,'장착',!!worn || it.kind==='shield' && !KnightGear.oneHand(p.gear.weapon?.kind))+
        gearButton('star',it.id,it.star?'★해제':'★대표')+gearButton('lock',it.id,it.locked?'잠금 해제':'잠금')+
        gearButton('salvage',it.id,'분해',!!worn || it.star || it.locked)+'</div>';
    }
    html+='<h4>장비 가방 '+bag.length+' / '+C.capacity+'</h4><div class="kit-grid bag-tiles">';
    const colors={'▲':'#50FA7B','=':'#D8DEE9','▼':'#6C7380','신':'#6BE5FF'};
    for(let n=0;n<C.capacity;n++){
      const i=bag[n];
      if(!i){html+=gearButton('pick','','빈 칸',true);continue;}
      const symbol=KnightGear.symbol(p,i),color=DATA.GEAR_GRADE[i.grade]?.color || '#6BE5FF';
      html+='<button data-kit="pick" aria-pressed="'+(gearSelection===i.id)+'" data-key="'+escapeGuild(i.id)+'" style="border-color:'+color+'"><b>+'+i.lv+'</b><strong style="color:'+colors[symbol]+'">'+symbol+'</strong><span>'+ (i.star?'★':'')+KnightGear.name(i)+'</span><small>'+(i.locked?'잠금 ':'')+(i.options || []).map(o=>DATA.GEAR_OPTIONS[o.key][1]).join('·')+'</small></button>';
    }
    html+='</div>';
    if(it) html+='<div class="kit-actions">'+gearButton('remove',it.id,'해제',!worn)+gearButton('sell',it.id,'팔기 · '+KnightGear.sale(it)+'골드',it.star || it.locked)+'</div>';
    return html;
  }
  function renderLegacyForgeView(p, cap) {
    const G = window.GAME, D = window.DATA;
    const slot = legacyForgeSlot === 'armor' ? 'armor' : 'weapon';
    const slots = [['weapon', '⚔ 무기'], ['armor', '🧥 갑옷']];
    const pickRow = `<div class="kit-grid legacy-slot-grid">` + slots.map(([k, title]) => {
      const g = p.gear[k];
      const stWord = k === 'weapon' ? '공' : '방';
      const val = g ? D.GEAR.slotBonus(k, g.lv) + crossForgeBonus(G, p, k) : 0;
      return `<button type="button" class="forge-slot-tile" data-legacy-pick="${k}" aria-pressed="${slot === k}">` +
        `<small class="fslot-head">${title}</small>` +
        `<b class="fslot-name">${slot === k ? '◆ ' : ''}${g ? G.gearName(k, g, p) : '없음 (부서짐)'}</b>` +
        `<small class="fslot-sub">${stWord}+${val}</small></button>`;
    }).join('') + `</div>`;

    const g = p.gear[slot], GD = D.GEAR[slot], st = D.GEAR.stone[slot], mats = p.mats[slot] | 0;
    const statWord = slot === 'weapon' ? '공격' : '방어';
    const fxTier = forgeBanner?.tier || 'idle';
    const stripText = forgeBanner?.text || (g ? '⚠ 착용 장비 · 실패 시 부서지며 대장간에서 +0 재구매 가능' : '부서진 장비 칸입니다 · +0 기본 장비를 다시 살 수 있습니다');
    let body = '';
    if (!g) {
      const crossAdd = crossForgeBonus(G, p, slot);
      body =
        `<div class="anvil-head"><b>${GD.label} — 없음 (부서짐)</b><span class="anvil-tag">재구매 가능</span></div>` +
        `<div class="anvil-total-line">${crossAdd ? '단조 보너스 +' + crossAdd + ' 유지 중 · 재구매 즉시 적용됩니다.' : '강화 실패로 부서졌습니다. 새 기본 장비를 구매해 다시 도전하세요.'}</div>` +
        `<div class="anvil-actions"><button type="button" class="forge-go" data-gearbuy="${slot}" ${p.gold < GD.price ? 'disabled' : ''}>+0 ${GD.names[p.cls]} 사기 (${GD.price}골드)</button></div>` +
        renderScrollSupplyRow(p, slot);
    } else {
      const crossAdd = crossForgeBonus(G, p, slot);
      const bonus = crossAdd + D.GEAR.slotBonus(slot, g.lv);
      const nextLv = Math.min(D.GEAR.max, g.lv + 1);
      const leapLv = Math.min(D.GEAR.max, g.lv + 2);
      const nb = crossAdd + D.GEAR.slotBonus(slot, nextLv);
      const leapBonus = crossAdd + D.GEAR.slotBonus(slot, leapLv);
      const nextRate = g.lv < cap ? D.KNIGHT_GEAR.rateOf(g.lv) : 0;
      const pct = nextRate >= 1 ? '100%' : (nextRate * 100).toFixed(nextRate < 0.1 ? 1 : 0) + '%';
      const failPct = (100 - nextRate * 100).toFixed(nextRate < 0.1 ? 1 : 0) + '%';
      const armed = armedEquippedId === 'legacy:' + slot;
      const stepTitle = nextLv === 4 ? '+4 발현' : nextLv === 7 ? '+7 각성' : '+' + nextLv;
      body =
        `<div class="anvil-head"><b>◆ ${G.gearName(slot, g, p)}</b><span class="anvil-tag is-worn">⚠ 착용 중</span></div>` +
        (g.lv < cap
          ? `<div class="anvil-stat-main"><span class="st-kind">+${g.lv} → +${nextLv} · ${statWord}</span><strong class="st-now">+${bonus}</strong><span class="st-arr">▸</span><strong class="st-next">+${nb}</strong><em class="cmp-up">▲+${nb - bonus}</em></div>` +
            `<div class="anvil-meta-row"><span class="ms-chip">${nextLv === 4 ? '🌟 다음 +4 발현!' : nextLv === 7 ? '⚡ 다음 +7 각성!' : '+4 발현 · +7 각성'}</span></div>` +
            `<div class="forge-meter" aria-hidden="true"><i style="width:${Math.max(4, nextRate * 100).toFixed(1)}%"></i></div>` +
            `<div class="forge-rate-row"><span>성공 확률 <b>${pct}</b></span><span>실패 확률 <b class="boom">${failPct}</b></span></div>` +
            `<div class="forge-fail-preview">실패 시: <b class="boom">영구 파괴</b> · 대장간에서 +0 재구매(${GD.price}G)</div>`
          : `<div class="anvil-stat-main"><span class="st-kind">${statWord}</span><strong class="st-next">+${bonus}</strong></div>` +
            `<div class="anvil-total-line">${G.isDemo() && cap === D.DEMO.maxEnhanceLv ? '데모 최대 단계(+5) · 정식판에서 +12 개방' : '최대 단계 달성'}</div>`) +
        `<div class="forge-cost-row"><span>비용: 📜 ${st.name} 1장</span><b class="${mats > 0 ? 'has-mat' : 'no-mat'}">보유 ${mats}장</b></div>` +
        `<div class="anvil-actions">` +
          `<button type="button" class="forge-go danger ${armed ? 'is-armed' : 'is-warn'}" data-enh="${slot}" data-worn-arm="1" ${(mats <= 0 || g.lv >= cap) ? 'disabled' : ''}>${g.lv >= cap ? '최대 단계' : mats <= 0 ? '📜 주문서 부족' : armed ? `⚒ 한 번 더 누르면 ${stepTitle} 강화! (성공 ${pct})` : `⚠ 착용 장비 ${stepTitle} 강화 (성공 ${pct} · 한 번 더 눌러 실행)`}</button>` +
        `</div>` +
        renderScrollSupplyRow(p, slot) +
        renderCrossForgeButtons(G, p, slot, statWord);
    }
    return `<div class="forge-enh-layout is-legacy"><div class="forge-pick-col">${pickRow}</div><div class="forge-anvil-col"><section class="forge-anvil fx-${fxTier}" data-fx="${fxTier}" data-fx-seq="${forgeBanner?.seq || 0}"><div class="forge-result-strip fx-${fxTier}">${escapeGuild(stripText)}</div>${body}</section></div></div>`;
  }
  function renderForge(p, force) {
    const G = window.GAME, D = window.DATA, box = $('forge');
    if (!box || !p.gear) return;
    const backBtn=$('forge-back-equip');
    if (backBtn) backBtn.textContent='⚔ 장비창으로 돌아오기';
    const sig = JSON.stringify([gearTab,craftMode,temperTarget,temperOptIdx,p.pendingTemper,gearSelection,enhTarget,armedEquippedId,lastBrokenBagKind,legacyForgeSlot,forgeBanner?.seq,castKind,forgeFromHeroSheet,p.gearAsh,p.autoAsh,p.gearBag,p.inv?.jelly,p.inv?.fang,p.inv?.east,p.inv?.west,p.inv?.north,p.inv?.south,p.gold,p.res?.blackIron,p.res?.frostResin,p.res?.mireAmber,G.S.world.well?.lotusFilter, p.cross, p.gear, p.mats, G.S.world.bld && G.S.world.bld.smithy, p.cls, p.prologue?.townLesson]);
    if (!force && sig === lastForgeSig) return;
    lastForgeSig = sig;
    const cap = Math.min(D.GEAR.max, G.smithCap());
    const knight = KnightGear.supported(p);
    if ($('forge-cap')) {
      const wMat = p.mats?.weapon | 0, aMat = p.mats?.armor | 0;
      $('forge-cap').textContent = `최대 +${cap} · 📜무기 ${wMat} · 📜방어 ${aMat}` + (knight ? ` · 잿 ${p.gearAsh | 0}` : '');
    }
    box.classList.toggle('knight-kit', knight);
    if ($('forge-scroll-source')) $('forge-scroll-source').textContent = '넓은 들판·던전·탑·대장간 수급';
    box.innerHTML = knight ? knightForge(p) : renderLegacyForgeView(p, cap);
    if (forgeBanner && forgeBanner.seq !== forgeFxPlayed) {
      forgeFxPlayed = forgeBanner.seq;
      const anvilEl = box.querySelector('.forge-anvil');
      if (anvilEl) {
        anvilEl.classList.remove('fx-burst');
        void anvilEl.offsetWidth;
        anvilEl.classList.add('fx-burst');
      }
    }
  }
  function forgeMsg(txt, cls) {
    const m = $('forge-msg'); if (!m) return;
    m.textContent = txt; m.className = 'forge-msg ' + (String(txt).includes('두 계단')?'leap':cls || '');
    triggerAnim(m, 'pong');
  }
  function handleEnhanceOutcome(G, p, r, ctx) {
    const { wasSpare, targetSlot, targetKind, id, beforeLabel } = ctx;
    if (r === 'ok') {
      const afterItem = wasSpare ? p.gearBag?.find(i => i.id === id) : p.gear[targetSlot];
      playForgeResultSfx(G, p, 'ok', afterItem);
      const le = p.lastEnhance;
      const lv = afterItem?.lv ?? le?.newLv ?? 1;
      const oldLv = le?.oldLv ?? Math.max(0, lv - 1);
      const leap = !!(p.gearLeap || le?.leap);
      const aw = le?.awaken || DATA.GEAR.awaken[lv] || '';
      const plainName = afterItem && KnightGear.supported(p) && afterItem.kind
        ? (afterItem.special ? '● ' : '') + KnightGear.name(afterItem)
        : (afterItem ? G.gearName(targetSlot, afterItem, p).replace(/^\+\d+\s+/, '') : (le?.name || beforeLabel).replace(/^\+\d+\s+/, ''));
      const stWord = targetSlot === 'weapon' ? '공격' : '방어';
      const deltaTxt = le && le.newStat > le.oldStat ? ` (${stWord} +${le.oldStat}→+${le.newStat} ▲+${le.newStat - le.oldStat})` : '';
      const leapTxt = leap ? ' · ✦ 두 계단!' : '';
      if (aw === '각성' || lv === 7) setForgeBanner('awaken', `⚡ +${lv} 각성! ${plainName}${deltaTxt}${leapTxt}`);
      else if (aw === '발현' || lv === 4) setForgeBanner('manifest', `🌟 +${lv} 발현! ${plainName}${deltaTxt}${leapTxt}`);
      else if (leap) setForgeBanner('leap', `✦ 두 계단 도약! +${oldLv}→+${lv} ${plainName}${deltaTxt}`);
      else setForgeBanner('ok', `✨ 강화 성공! +${oldLv}→+${lv} ${plainName}${deltaTxt}`);
      if (!wasSpare) armedEquippedId = KnightGear.supported(p) ? (afterItem?.id || id) : ('legacy:' + targetSlot);
      lastBrokenBagKind = null;
      return;
    }
    if (r === 'boom') {
      playForgeResultSfx(G, p, 'boom', null);
      armedEquippedId = null;
      const le = p.lastEnhance;
      const brokenName = le?.name || beforeLabel || '장비';
      const ashTxt = le?.ashGain ? ` · 무쇠 잿가루 +${le.ashGain}` : '';
      if (wasSpare && KnightGear.supported(p)) {
        lastBrokenBagKind = targetKind;
        // 연달아 누르다 아끼는 여분을 깨뜨리지 않게, 자동 선택은 같은 종류의 +3 이하(또는 수업용 금 간 장비)만 한다.
        const nextSpare = p.gearBag.find(i => !i.locked && i.kind === targetKind && (i.lv|0) < 4)
          || p.gearBag.find(i => i.cracked);
        enhTarget = nextSpare ? nextSpare.id : ('broken:' + targetKind);
        if (nextSpare) gearSelection = nextSpare.id;
        setForgeBanner('boom', `✸ 강화 실패 · ${brokenName} 파괴${ashTxt}${nextSpare ? ' · 다음 여분 자동 선택' : ''}`);
      } else {
        lastBrokenBagKind = null;
        if (KnightGear.supported(p)) enhTarget = 'slot:' + targetSlot;
        setForgeBanner('boom', `✸ 강화 실패 · ${brokenName} 파괴${ashTxt}`);
      }
      return;
    }
    G.SFX?.uiTap?.('err');
    setForgeBanner('info', String(r || '강화할 수 없습니다'));
  }
  ui.forgeClick = (e) => {
    const G = window.GAME, p = G.S.p;
    const legacyPick = e.target.closest?.('[data-legacy-pick]');
    if (legacyPick && !KnightGear.supported(p)) {
      legacyForgeSlot = legacyPick.dataset.legacyPick === 'armor' ? 'armor' : 'weapon';
      armedEquippedId = null;
      G.SFX?.uiTap?.('tab');
      renderForge(p, true);
      return true;
    }
    const legacyOp = e.target.closest?.('[data-legacy-op]');
    if (legacyOp && !KnightGear.supported(p)) {
      const op = legacyOp.dataset.legacyOp, key = legacyOp.dataset.key;
      const r = G.dispatch({ type: 'forgeLegacy', op, key });
      if (r === 'ok') { G.SFX?.uiTap?.('tap'); setForgeBanner('info', `${DATA.GEAR.stone[key].name} +1 보충 완료 (보유 ${p.mats[key] | 0}장)`); }
      else { G.SFX?.uiTap?.('err'); setForgeBanner('info', String(r)); }
      renderForge(p, true);
      return true;
    }
    const kit=e.target.closest('[data-kit]');
    if(kit && KnightGear.supported(p)) {
      const {kit:op,key}=kit.dataset;
      if(op==='rackHang') {   // v2.22i 강화한 가방 장비를 바로 길드 장비대에
        const r=G.rackHangBag(key);
        if(r===true){ G.SFX?.uiTap?.('tap'); enhTarget=resolveForgeTarget(p); setForgeBanner('info','🪝 길드 장비대에 걸었다'); } else { G.SFX?.uiTap?.('err'); setForgeBanner('info',String(r)); }
        renderForge(p,true); return true;
      }
      if(op==='tab') {
        gearTab=key;
        armedEquippedId=null;
        if(key==='enh') { lastBrokenBagKind=null; enhTarget=resolveForgeTarget(p); }
        if(key==='craft') {
          if(p.pendingTemper) craftMode='temper';
          G.dispatch({type:'knightGear',op:'viewCraft'});
        }
        const sh=$('shop')?.querySelector('.shop-sheet'),pf=$('pane-forge');
        if(sh && pf && Number.isFinite(pf.offsetTop)) sh.scrollTop=Math.max(0,pf.offsetTop-8);
        G.SFX?.uiTap?.('tab');
      }
      else if(op==='craftMode') {
        craftMode=key==='temper'?'temper':'make';
        forgeBanner=null;
        if(craftMode==='temper') { temperTarget=resolveTemperTarget(p); temperOptIdx=0; }
        const sh=$('shop')?.querySelector('.shop-sheet'),pf=$('pane-forge');
        if(sh && pf && Number.isFinite(pf.offsetTop)) sh.scrollTop=Math.max(0,pf.offsetTop-8);
        G.SFX?.uiTap?.('tab');
      }
      else if(op==='temperTarget') {
        if(key) {
          temperTarget=key;
          enhTarget=key;
          gearSelection=key;
          temperOptIdx=0;
          forgeBanner=null;
          G.SFX?.uiTap?.('tab');
        }
      }
      else if(op==='temperSlot') {
        temperOptIdx=Number(key)|0;
        G.SFX?.uiTap?.('tab');
      }
      else if(op==='temperRoll') {
        const targetId=key || temperTarget;
        const optIndex=kit.dataset.opt!=null?(Number(kit.dataset.opt)|0):temperOptIdx;
        const result=G.dispatch({type:'knightGear',op:'temperRoll',id:targetId,optIndex});
        if(result==='ok') {
          const pt=p.pendingTemper;
          setForgeBanner('leap', `🎲 새 옵션 뽑힘! [${formatGearOption(p, pt.newOpt)}] · 쓰기 또는 유지를 고르세요`);
          temperShow(p, pt);   // v2.31d 망치·슬롯 연출
        } else {
          G.SFX?.uiTap?.('err');
          setForgeBanner('info', String(result));
        }
      }
      else if(op==='abyssTemperRoll' || op==='abyssPolish') {   // v2.49d
        const targetId=key || temperTarget, optIndex=kit.dataset.opt!=null?(Number(kit.dataset.opt)|0):temperOptIdx;
        const result=G.dispatch({type:'knightGear',op,id:targetId,optIndex});
        if(result==='ok' && op==='abyssTemperRoll') { const pt=p.pendingTemper; setForgeBanner('leap', `🔮 심연 정밀 뽑기! [${formatGearOption(p, pt.newOpt)}] · 쓰기 또는 유지를 고르세요`); temperShow(p, pt); }
        else if(result==='ok') { G.SFX?.uiTap?.('ok'); setForgeBanner('leap', '⚒ 극한 연마 성공! 수치가 한 눈금 올랐다'); }
        else { G.SFX?.uiTap?.('err'); setForgeBanner('info', String(result)); }
      }
      else if(op==='temperApply') {
        const pt=p.pendingTemper;
        const oldTxt=pt?formatGearOption(p, pt.oldOpt):'';
        const newTxt=pt?formatGearOption(p, pt.newOpt):'';
        const result=G.dispatch({type:'knightGear',op:'temperApply'});
        if(result==='ok') {
          G.SFX?.temperDone?.(true);
          setForgeBanner('manifest', `✨ 새 옵션 적용 완료! [${oldTxt} ▸ ${newTxt}]`);
        } else {
          G.SFX?.uiTap?.('err');
          setForgeBanner('info', String(result));
        }
      }
      else if(op==='temperKeep') {
        const pt=p.pendingTemper;
        const oldTxt=pt?formatGearOption(p, pt.oldOpt):'';
        const result=G.dispatch({type:'knightGear',op:'temperKeep'});
        if(result==='ok') {
          G.SFX?.temperDone?.(false);
          setForgeBanner('ok', `↩ 옛 옵션 유지 완료! [${oldTxt}] 그대로 유지했습니다`);
        } else {
          G.SFX?.uiTap?.('err');
          setForgeBanner('info', String(result));
        }
      }
      else if(op==='castKind') { castKind=key; G.SFX?.uiTap?.('tab'); }
      else if(op==='enhTarget') {
        if (key) {
          enhTarget=key;
          gearSelection=key;
          armedEquippedId=null;
          lastBrokenBagKind=null;
          G.SFX?.uiTap?.('tab');
        }
      }
      else if(op==='enhEmptySlot') {
        enhTarget='slot:'+key;
        armedEquippedId=null;
        lastBrokenBagKind=null;
        G.SFX?.uiTap?.('tab');
      }
      else if(op==='pick') { gearSelection=key; G.SFX?.uiTap?.('tab'); }
      else if(op==='buyAnvil') {
        const result=G.dispatch({type:'knightGear',op:'buy',key});
        if (result==='ok') {
          lastBrokenBagKind=null;
          armedEquippedId=null;
          const newest=p.gearBag.at(-1);
          if (newest) { enhTarget=newest.id; gearSelection=newest.id; }
          G.SFX?.uiTap?.('tap');
          setForgeBanner('info', `+0 ${DATA.KNIGHT_GEAR.names[key]} 구매 · 모루에 올렸습니다`);
        } else { G.SFX?.uiTap?.('err'); setForgeBanner('info', String(result)); }
      }
      else if(op==='buyEquipSlot') {
        const result=G.dispatch({type:'knightGear',op:'buyEquip',slot:key});
        if (result==='ok') {
          lastBrokenBagKind=null;
          armedEquippedId=null;
          if (p.gear[key]) { enhTarget=p.gear[key].id; gearSelection=p.gear[key].id; }
          G.SFX?.uiTap?.('tap');
          setForgeBanner('info', `+0 ${KnightGear.name(p.gear[key])} 구매 · 장착했습니다`);
        } else { G.SFX?.uiTap?.('err'); setForgeBanner('info', String(result)); }
      }
      else if(op==='enhance') {
        const targetId = key || enhTarget;
        const wornSlot = KnightGear.slots.find(s => p.gear[s]?.id === targetId) || null;
        const bagItem = !wornSlot ? p.gearBag.find(i => i.id === targetId) : null;
        const targetItem = wornSlot ? p.gear[wornSlot] : bagItem;
        if (!targetItem) {
          G.SFX?.uiTap?.('err');
          setForgeBanner('info', '강화할 장비를 먼저 선택하세요');
          renderForge(p, true);
          return true;
        }
        if (wornSlot && kit.dataset.wornArm === '1' && armedEquippedId !== targetItem.id) {
          armedEquippedId = targetItem.id;
          G.SFX?.uiTap?.('tab');
          setForgeBanner('warn', '⚠ 착용 중인 장비입니다 · 한 번 더 누르면 강화합니다 (실패 시 파괴)');
          renderForge(p, true);
          return true;
        }
        const targetSlot = wornSlot || KnightGear.slotOf(targetItem.kind);
        const beforeLabel = G.gearName(targetSlot, targetItem, p);
        const result = G.dispatch({ type: 'knightGear', op: 'enhance', slot: targetSlot, id: targetItem.id });
        handleEnhanceOutcome(G, p, result, { wasSpare: !wornSlot, targetSlot, targetKind: targetItem.kind, id: targetItem.id, beforeLabel });
      }
      else {
        const result=G.dispatch({type:'knightGear',op,key,id:key});
        if (result==='ok') {
          G.SFX?.uiTap?.('tap');
          const msgMap = {
            sell:'판매 완료',
            equip:'장착 완료',
            remove:'해제 완료',
            buy:'가방에 넣었습니다',
            scroll:`${DATA.GEAR.stone[key]?.name || '강화 주문서'} +1 (보유 ${(p.mats[key]|0)}장)`,
            sealCraft:`${DATA.DUNGEON_SEAL.name} 연성 완료 (보유 ${KnightGear.seals(p)}장) · 다음 던전 판에 자동으로 씀`,
            scrollCraft:`전리품 연성 완료 · ${DATA.GEAR.stone[key]?.name || '강화 주문서'} +1 (보유 ${(p.mats[key]|0)}장)`,
            craft:`✨ [${DATA.KNIGHT_GEAR.recipes[key]?.[0] || '특별 장비'}] 제작 완료 · 가방에 넣었습니다`,
            cast:`✨ [${KnightGear.name(p.gearBag.at(-1) || {kind:key,lv:0})}] 잿가루 주조 완료 · 가방에 넣었습니다`,
            lock:'잠금 상태를 바꿨습니다',
            star:'대표 무기를 바꿨습니다',
            salvage:'분해 완료 · 무쇠 잿가루 획득',
          };
          setForgeBanner('info', msgMap[op] || '완료');
        } else {
          G.SFX?.uiTap?.('err');
          setForgeBanner('info', String(result));
        }
      }
      renderForge(p,true);return true;
    }
    const mire=e.target.closest('[data-mire]');
    if (mire?.dataset.mire) {G.dispatch({type:'forgeMire',slot:mire.dataset.mire});renderForge(p,true);return true;}
    const icef=e.target.closest('[data-iceforge]');
    if (icef?.dataset.iceforge) { G.dispatch({type:'forgeIce',slot:icef.dataset.iceforge}); renderForge(p,true); return true; }
    const junf=e.target.closest('[data-jungleforge]');
    if (junf?.dataset.jungleforge) { G.dispatch({type:'forgeJungle',slot:junf.dataset.jungleforge}); renderForge(p,true); return true; }
    const sulf=e.target.closest('[data-sulfur]');
    if (sulf?.dataset.sulfur) { G.dispatch({type:'forgeSulfur',slot:sulf.dataset.sulfur}); renderForge(p,true); return true; }
    const engr=e.target.closest('[data-engrave]');
    if (engr?.dataset.engrave) { const [slot,id]=engr.dataset.engrave.split(':'); G.dispatch({type:'engrave',slot,id}); renderForge(p,true); return true; }
    const resin=e.target.closest('[data-resin]');
    if (resin?.dataset.resin) { G.dispatch({type:'forgeResin',slot:resin.dataset.resin}); renderForge(p,true); return true; }
    const iron=e.target.closest('[data-forge]');
    if (iron?.dataset.forge) { G.dispatch({type:'forgeIron',slot:iron.dataset.forge}); renderForge(p,true); return true; }
    const en = e.target.closest('[data-enh]');
    if (en) {
      const slot = en.dataset.enh;
      if (en.dataset.wornArm === '1' && armedEquippedId !== 'legacy:' + slot) {
        armedEquippedId = 'legacy:' + slot;
        G.SFX?.uiTap?.('tab');
        setForgeBanner('warn', '⚠ 착용 중인 장비입니다 · 한 번 더 누르면 강화합니다 (실패 시 파괴)');
        renderForge(p, true);
        return true;
      }
      const beforeItem = p.gear[slot];
      const before = beforeItem ? G.gearName(slot, beforeItem, p) : '';
      const r = KnightGear.supported(p)
        ? G.dispatch({ type: 'knightGear', op: 'enhance', slot, id: beforeItem?.id })
        : G.dispatch({ type: 'forgeLegacy', op: 'enhance', slot });
      handleEnhanceOutcome(G, p, r, { wasSpare: false, targetSlot: slot, targetKind: beforeItem?.kind || slot, id: beforeItem?.id || ('legacy:' + slot), beforeLabel: before });
      renderForge(p, true); return true;
    }
    const sb = e.target.closest('[data-stone]');
    if (sb) {
      const r = KnightGear.supported(p) ? G.buyStone(sb.dataset.stone, +sb.dataset.n) : G.dispatch({ type: 'forgeLegacy', op: 'buyStone', slot: sb.dataset.stone, n: +sb.dataset.n });
      if (r !== 'ok') { G.SFX.uiTap('err'); setForgeBanner('info', String(r)); }
      renderForge(p, true); return true;
    }
    const gb = e.target.closest('[data-gearbuy]');
    if (gb) {
      const r = KnightGear.supported(p) ? G.buyGear(gb.dataset.gearbuy) : G.dispatch({ type: 'forgeLegacy', op: 'buyGear', slot: gb.dataset.gearbuy });
      if (r !== 'ok') { G.SFX.uiTap('err'); setForgeBanner('info', String(r)); }
      else { G.SFX?.uiTap?.('tap'); setForgeBanner('info', '새 기본 장비를 구매해 장착했습니다'); }
      renderForge(p, true); return true;
    }
    return false;
  };

  // v0.14 스테이지 선택 창 (지역 진행도 + 1~10 그리드 + 5판 중간 보스 + 보스 조건 카드)
  function fieldStageCamp(state,actor) {
    return !state.pass && !state.cave && !state.tower && !state.steppeFight && !state.homeBoss &&
      GAME.inTown(actor.x,actor.y);
  }
  ui.toggleStages = () => {
    const G = window.GAME;
    if (!G.S || G.S.p.dead) return;
    if ((G.S.homeland?.active || DATA.worldRegion(G.S.region).meadow) && !fieldStageCamp(G.S,G.S.p)) return;
    const el = $('stages');
    G.SFX.uiTap(el.classList.contains('hidden') ? 'open' : 'close');
    el.classList.toggle('hidden');
    if (!el.classList.contains('hidden')) {
      lastStageSig = '';
      lastTowerSig = '';
      renderStages(G.S.p);
    }
  };
  // v0.18 탑 카드 (탑 도트 일러스트 · 최고 층 진행 막대 · 5층 버튼 · 교차 강화 카드 · 모바일 360px 대응)
  function renderTowerCard(p) {
    const G = window.GAME, D = window.DATA, el = $('tower-card');
    if (!el) return;
    const reg = G.S.region || 1, isR2 = reg === 2, T = D.TOWERS[reg], done = G.towerOpen();
    const inTownNow = G.inTown(p.x, p.y);
    const best = (p.towerBest || {})[reg] || 0;
    const res = p.res || { essence: 0, ore: 0 };
    const firstMap = p.towerFirst || {};
    const crossMap = p.cross || {};
    const bld = G.S.world.bld || { bench: 0, shop: 0, smithy: 0, tower: 0 };
    const totalBld = Object.keys(D.BUILDINGS).reduce((s, k) => s + (bld[k] || 0), 0);
    const maxBld = Object.keys(D.BUILDINGS).length * 2;
    const firstSig = T.floors.map((_, i) => firstMap[`${reg}-${i + 1}`] ? '1' : '0').join('');
    const crossSig = D.CROSS.filter(c => c.where === reg).map(c => crossMap[c.id] ? '1' : '0').join('');
    const sig = `${reg}|${done ? 1 : 0}|${inTownNow ? 1 : 0}|${best}|${res.essence || 0}|${res.ore || 0}|${totalBld}|${p.up ? p.up.conc : 0}|${firstSig}|${crossSig}`;
    if (sig === lastTowerSig) return;
    lastTowerSig = sig;

    el.classList.toggle('r2', isR2);
    el.classList.toggle('locked', !done);

    const essIc = iconUrls.ic_essence || '';
    const oreIc = iconUrls.ic_ore || '';
    const curResIc = isR2 ? oreIc : essIc;
    const towerArt = `art/px/town/regional_tower_${reg}_${done ? 'open' : 'closed'}.png`;
    const bossIc = isR2 ? (iconUrls.ic_oreTusk || iconUrls.ic_tuskCrown || '') : (iconUrls.ic_essenceCrown || iconUrls.ic_crown || '');

    const resBarHtml = `<div class="tw-res-row">
      <span class="tw-res-chip ess"><img src="${essIc}" alt="늪 정수">늪 정수 <b>${res.essence || 0}</b></span>
      <span class="tw-res-chip ore"><img src="${oreIc}" alt="잿빛 광석">잿빛 광석 <b>${res.ore || 0}</b></span>
    </div>`;

    if (!done) {
      const bPct = Math.round((totalBld / maxBld) * 100);
      el.innerHTML = `<div class="tw-head">
          <div class="tw-art locked"><img src="${towerArt || ''}" alt="${T.name}"></div>
          <div class="tw-info">
            <div class="tw-title-row"><b>${T.name}</b><span class="tw-lock-pill"><img src="${iconUrls.ic_lock || ''}" alt="">잠김</span></div>
            <div class="tw-sub">${isR2 ? '잿빛 엄니왕 첫 처치 시 개방' : '마을 완성(건물 4채 모두 2단계) 시 개방'}</div>
            <div class="tw-prog-wrap">
              <div class="tw-prog-bar"><i style="width:${bPct}%"></i></div>
              <span class="tw-prog-txt">마을 ${totalBld}/${maxBld}</span>
            </div>
            ${resBarHtml}
          </div>
        </div>`;
      return;
    }

    const totalF = T.floors.length;
    const fPct = Math.round((best / totalF) * 100);
    const floorsHtml = T.floors.map((fRow, i) => {
      const fNo = i + 1;
      const cleared = i < best;
      const isFirst = !firstMap[`${reg}-${fNo}`];
      const isBossF = fNo === totalF;
      const amt = isFirst ? fRow[4] : fRow[5];
      const topMark = isBossF
        ? `<img class="tw-f-ic" src="${bossIc}" alt="보스">`
        : cleared
          ? `<img class="tw-f-ic" src="${iconUrls.ic_star || ''}" alt="클리어">`
          : `<img class="tw-f-ic lock" src="${iconUrls.ic_lock || ''}" alt="잠김">`;
      return `<button type="button" class="tw-floor${cleared ? ' clear' : ''}${isBossF ? ' boss-f' : ''}" data-tower="${fNo}" ${cleared ? '' : 'disabled'}>
        <span class="tw-f-top"><b>${fNo}층</b>${topMark}</span>
        <span class="tw-f-rew${isFirst ? ' first' : ''}"><img src="${curResIc}" alt="">${isFirst ? '첫' : ''}+${amt}</span>
      </button>`;
    }).join('');

    const crossList = D.CROSS.filter(c => c.where === reg);
    const crossHtml = crossList.map((c) => {
      const own = !!crossMap[c.id];
      const needOk = !c.need || (c.need === 'conc3' ? (p.up && p.up.conc >= 3) : !!crossMap[c.need]);
      const needLabel = c.need === 'conc3' ? '농도 3단계 필요' : c.need === 'conc4' ? '농도 4단계 필요' : '';
      let afford = true;
      const costChips = Object.keys(c.cost).map((k) => {
        const req = c.cost[k], have = res[k] || 0;
        const ok = have >= req;
        if (!ok) afford = false;
        const ic = k === 'essence' ? essIc : oreIc;
        const nm = k === 'essence' ? '늪 정수' : '잿빛 광석';
        const foreign = (k === 'essence' && reg === 2) ? '들판 탑' : (k === 'ore' && reg === 1) ? '고원 탑' : '';
        return `<span class="tw-cost-chip ${ok ? 'ok' : 'lack'}"><img src="${ic}" alt="${nm}">${nm} ${req}${foreign ? `<u>${foreign}</u>` : ''}</span>`;
      }).join('');
      const canBuy = !own && needOk && afford && inTownNow;
      const ctaTxt = own ? '완료 ✓' : !needOk ? '선행 필요' : afford ? '강화' : '부족';
      return `<button type="button" class="tw-cross${own ? ' own' : ''}${canBuy ? ' can' : ''}" data-cross="${c.id}" ${own ? 'disabled' : ''}>
        <span class="tw-cross-body">
          <span class="tw-cross-top"><b>${c.name}</b>${!own && !needOk && needLabel ? `<span class="tw-need-tag">${needLabel}</span>` : ''}</span>
          <span class="tw-cross-desc">${c.text}</span>
          <span class="tw-cross-costs">${own ? '<span class="tw-cost-chip done">강화 적용 중</span>' : costChips}</span>
        </span>
        <span class="tw-cross-cta">${ctaTxt}</span>
      </button>`;
    }).join('');

    el.innerHTML = `<div class="tw-head">
        <div class="tw-art"><img src="${towerArt || ''}" alt="${T.name}"></div>
        <div class="tw-info">
          <div class="tw-title-row">
            <b>${T.name}</b>
            <span class="tw-rec-pill">권장 Lv${T.rec}</span>
          </div>
          <div class="tw-prog-wrap">
            <div class="tw-prog-bar"><i style="width:${fPct}%"></i></div>
            <span class="tw-prog-txt">최고 <b>${best}</b>/${totalF}층</span>
          </div>
          ${resBarHtml}
        </div>
      </div>
      <button type="button" class="tw-go" data-tower="0">
        <span class="tw-go-main">▲ 1층부터 오르기</span>
        <span class="tw-go-sub">${inTownNow ? '들고 간 물약으로 연속 도전' : '마을 안에서 입장'}</span>
      </button>
      <div class="tw-floors-head"><span>층별 단독 재도전</span><small>깬 층만 선택 · 5층 미니 보스</small></div>
      <div class="tw-floors">${floorsHtml}</div>
      <div class="tw-cross-head"><span>교차 강화</span><small>지역 재화 영구 강화</small></div>
      <div class="tw-cross-list">${crossHtml}</div>`;
  }

  function renderStages(p) {
    $('tower-card').hidden = !!p.homeland?.active || !DATA.TOWERS[GAME.S.region];
    if (!$('tower-card').hidden) renderTowerCard(p);
    const G = window.GAME, D = window.DATA, R1 = G.curReg(), reg2 = G.S.region === 2, hard = !!G.S.hard;
    if (p.homeland?.active) {
      const home=D.HOMELANDS[p.homeland.id];
      $('stage-title').textContent=home.name;
      $('stage-sub').textContent=G.homelandGoal() || '수레 역마차에서 붉은샘 성으로 이동';
      $('stage-list').textContent=home.nests.map(n=>n.name).join(' · ');
      $('boss-card').hidden=true; return;
    }
    const region=D.worldRegion(G.S.region);
    if (region.meadow && !reg2) {
      $('stage-title').textContent=region.campName || region.name+' 야영지';
      $('stage-sub').textContent=region.description;
      $('stage-list').textContent=region.meadow.nests.map(n=>n.name).join(' · ');
      $('boss-card').hidden=true; lastStageSig=''; return;
    }
    if (reg2) {
      $('stage-title').textContent='돌담 야영지';
      $('stage-sub').textContent='입구 Lv12~13 · 안쪽 Lv15~16 · 잿빛 엄니왕 Lv17';
      $('stage-list').textContent='들판의 돌계단은 옛 난쟁이 채석장으로, 동쪽 바위 기둥은 엄니왕에게 이어진다. 북동쪽 돌방패 능선은 3인 사냥터다. 북쪽 샛길로 돌아가면 투석꾼부터 만난다.';
      $('boss-card').hidden=true;
      lastStageSig='';
      return;
    }
    $('boss-card').hidden=false;
    const inTownNow = G.inTown(p.x, p.y);
    const bld = G.S.world.bld || { bench: 0, shop: 0, smithy: 0, tower: 0 };
    const bossId0 = (R1.boss && R1.boss.def && R1.boss.def.id) || (reg2 ? 2 : 1);
    const hasTrophy0 = !!(p.hardTrophy && p.hardTrophy[bossId0]);
    const sig = `${p.seen2 ? 1 : 0}|${G.passOpen() ? 1 : 0}|${p.passWins || 0}|${G.S.region}|${hard}|${hasTrophy0 ? 1 : 0}|${inTownNow ? 1 : 0}|${p.bossWinCur ? 1 : 0}|${p.tokens}|${p.lv}|${G.S.stage}|${p.bossWin1 ? 1 : 0}|${p.cleared.map(Boolean).join('')}|${bld.bench}|${bld.shop}|${bld.smithy}|${bld.tower}`;
    if (sig === lastStageSig) return;
    lastStageSig = sig;

    const tkIc = (reg2 && iconUrls.ic_token2) ? iconUrls.ic_token2 : (iconUrls.ic_token || '');
    const done = R1.stages.filter((_, i) => p.cleared[i + 1]).length;
    const totalBld = Object.keys(D.BUILDINGS).reduce((s, k) => s + (bld[k] || 0), 0);
    const maxBld = Object.keys(D.BUILDINGS).length * 2;
    const stTitle = $('stage-title');
    stTitle.textContent = R1.name + (hard ? ' · 어려움' : '');
    stTitle.classList.toggle('hard-title', hard);
    stTitle.classList.toggle('r2-title', reg2);
    $('stage-sub').innerHTML = `<span class="st-pill">스테이지 <b>${done}</b> / ${R1.stages.length}</span>
      <span class="st-pill">마을 건설 <b>${totalBld}</b> / ${maxBld}</span>
      <span class="st-pill token"><img class="mat-ic" src="${tkIc}" alt="">${R1.token || '증표'} <b>${p.tokens}</b></span>`;

    // 다음 도전 칸 (열려 있고 아직 클리어하지 않은 가장 앞 스테이지)
    let nextStage = 0;
    for (let i = 0; i < R1.stages.length; i++) {
      const n = i + 1;
      if (G.stageOpen(n) && !p.cleared[n]) { nextStage = n; break; }
    }

    const renderTile = (st, i) => {
      const n = i + 1, open = G.stageOpen(n), clr = !!p.cleared[n], isNext = n === nextStage;
      const R = st.src === 'RAID2' ? D.RAID2 : D.RAID, row = R.table[st.wave - 1];
      const lockWhy = !open && n >= 6 && p.cleared[5] && G.S.stage < 2 ? `Lv${D.STAGES[1].unlockLv} 필요` : '';
      const totalMons = row[0] + row[1] + (st.elite ? 1 : 0);
      const badgeHtml = !open
        ? `<img class="st-badge-ic" src="${iconUrls.ic_lock || ''}" alt="잠김">`
        : `${clr ? `<img class="st-badge-ic" src="${iconUrls.ic_star || ''}" alt="클리어">` : ''}${st.elite ? '<span class="st-elite-ic" title="중간 보스">👹</span>' : ''}${isNext ? '<span class="st-next-tag">도전</span>' : ''}`;
      const rewardHtml = !open
        ? `<span class="st-lock-why">${lockWhy || '잠김'}</span>`
        : clr
          ? `<span class="st-rew repeat">다시 · ${Math.floor(row[4] * R1.repeat * (R1.mult ? R1.mult.gold : 1) * (hard ? D.HARD.reward : 1))}G</span>`
          : `${hard ? '' : `<span class="st-rew"><img src="${tkIc}" alt="">+${st.tokens}</span>`}<span class="st-rew gold"><img src="${iconUrls.ic_gold || ''}" alt="">${Math.floor(row[4] * (R1.mult ? R1.mult.gold : 1) * (hard ? D.HARD.reward : 1))}</span>`;
      return `<button class="stage-btn${clr ? ' clear' : ''}${open ? '' : ' locked'}${isNext ? ' next' : ''}${st.elite ? ' elite' : ''}" data-stage="${n}" ${open ? '' : 'disabled'}>
        <span class="st-top"><b>S-${n}</b><span class="st-badges">${badgeHtml}</span></span>
        <span class="st-meta">권장 Lv${R1.rec ? R1.rec[i] : R.rec[st.wave - 1]} · ${totalMons + (st.boar || 0)}마리</span>
        <span class="st-foot">${rewardHtml}</span>
      </button>`;
    };

    const part1 = R1.stages.slice(0, 5).map((st, i) => renderTile(st, i)).join('');
    const part2 = R1.stages.slice(5, 10).map((st, i) => renderTile(st, i + 5)).join('');

    // v0.16 지역 이동 카드 줄 (이름 · 도트 풍경 그림 · 잠금 · 현재 지역 표시, data-travel 조건 유지)
    const regCard = (r, h, name, desc, artKey, theme, ok) => {
      const isCur = (G.S.region || 1) === r && hard === h;
      const walkFirst = !ok && r === 2 && !!p.bossWin1 && !p.regions.plateau.campFound;
      const badge = isCur
        ? '<span class="reg-badge cur">현재 위치</span>'
        : walkFirst
          ? `<span class="reg-badge walk"><img src="${iconUrls.ic_walkPath || ''}" alt="">걸어서</span>`
          : !ok
            ? `<span class="reg-badge lock"><img src="${iconUrls.ic_lock || ''}" alt="">잠김</span>`
            : '<span class="reg-badge go">이동 ▸</span>';
      const hardPill = h ? '<span class="reg-hard-pill">어려움</span>' : '';
      return `<button type="button" class="reg-btn ${theme}${isCur ? ' cur' : ''}${walkFirst ? ' walk-first' : ''}" data-travel="${r}${h ? 'h' : ''}" ${ok ? '' : 'disabled'}>
        <span class="reg-art"><img src="${iconUrls[artKey] || ''}" alt="">${badge}${hardPill}</span>
        <span class="reg-name">${name}</span>
        <span class="reg-desc">${ok ? desc : (walkFirst ? '바람 고개를 건너 돌담 야영지 발견' : '늪의 왕 처치 해금')}</span>
      </button>`;
    };
    const travelHint = !p.bossWin1
      ? '<span class="reg-head-hint">지역 1 보스 처치 후 해금</span>'
      : !inTownNow
        ? '<span class="reg-head-hint warn">이동은 마을 안에서 가능</span>'
        : '<span class="reg-head-hint">마을 이동 표지판 연결됨</span>';
    const passOk = G.passOpen();
    const passPill = passOk
      ? `<span class="reg-pass-pill">${p.passWins > 0 ? `★ ${p.passWins}승` : '사이 필드'}</span>`
      : '';
    const passCard = `<button type="button" class="reg-btn theme-pass" data-pass="1" ${passOk ? '' : 'disabled'}>
        <span class="reg-art"><img src="${iconUrls.ic_regPass || ''}" alt="">${passOk ? '<span class="reg-badge go pass">건너가기 ▸</span>' : `<span class="reg-badge lock"><img src="${iconUrls.ic_lock || ''}" alt="">잠김</span>`}${passPill}</span>
        <span class="reg-name">바람 고개</span>
        <span class="reg-desc">${passOk ? '안전 길 · 남쪽 공터 전투' : '늪의 왕 처치 시'}</span>
      </button>`;
    const homeCoaches=Object.values(D.HOMELANDS).filter(h=>G.canCoachHomeland(h.id))
      .map(h=>`<button class="home-coach" data-home="${h.id}">${h.name}로 역마차</button>`).join('');
    const travelRow = `<div class="reg-wrap">
      <div class="reg-head"><span class="reg-head-title">지역 이동</span>${travelHint}</div>
      <div class="reg-row">${regCard(1, false, '마을 들판', '기본 · S1~10', 'ic_reg1', 'theme-r1', true)}${regCard(1, true, '들판 · 어려움', '적 강화 · 보상 ×1.15', 'ic_reg1h', 'theme-hard', !!p.bossWin1)}${regCard(2, false, '잿빛 고원', '돌담 야영지 · Lv12~17', 'ic_reg2', 'theme-r2', !!p.bossWin1 && p.regions.plateau.campFound)}${passCard}</div>${homeCoaches}
    </div>`;

    $('stage-list').innerHTML = `${travelRow}<div class="st-zone-label">마을 들판 · 1~5판</div>
      <div class="st-zone-grid">${part1}</div>
      <div class="st-zone-label s2">넓은 들판 · 6~10판 ${G.S.stage < 2 ? `<small>(Lv${D.STAGES[1].unlockLv} + 5판 격퇴 해금)</small>` : ''}</div>
      <div class="st-zone-grid">${part2}</div>`;

    const b = R1.boss;
    const ready = G.bossReady();
    const s10Ok = !!p.cleared[b.needStage];
    let condCur = s10Ok ? 1 : 0, condMax = 1;
    const chips = [`<span class="boss-chip ${s10Ok ? 'ok' : ''}">S-${b.needStage} 클리어 ${s10Ok ? '✓' : '✗'}</span>`];
    for (const k of Object.keys(b.needBld)) {
      const req = b.needBld[k], cur = Math.min(req, bld[k] || 0);
      condCur += cur; condMax += req;
      chips.push(`<span class="boss-chip ${cur >= req ? 'ok' : ''}">${D.BUILDINGS[k].name} ${bld[k] || 0}/${req}</span>`);
    }
    const pct = Math.round((condCur / condMax) * 100);
    const bc = $('boss-card');
    bc.classList.toggle('ready', ready);
    bc.classList.toggle('cleared', !!p.bossWinCur);
    bc.classList.toggle('r2', reg2);
    bc.classList.toggle('hard', hard);
    const bossIc = (reg2 && iconUrls.ic_tuskCrown) ? iconUrls.ic_tuskCrown : (iconUrls.ic_crown || '');
    const rewG = b.def ? Math.floor(b.def.reward.gold * (p.bossWinCur ? b.def.repeat : 1)) : 500;
    const rewXp = b.def ? Math.floor(b.def.reward.xp * (p.bossWinCur ? b.def.repeat : 1)) : 500;
    const rewTk = (b.def && b.def.reward.tokens && !p.bossWinCur && !hard) ? ` · 증표 +${b.def.reward.tokens}` : '';
    // v0.20 어려움 모드 보스 카드: 기념 깃발 획득 / 첫 승리 시 기념 깃발 한 줄 안내
    const trophyName = (D.HARD && D.HARD.trophy && D.HARD.trophy[bossId0]) || '기념 깃발';
    const trophyIc = iconUrls.ic_trophyFlag1 || '';
    const trophyRowHtml = hard
      ? (hasTrophy0
        ? `<div class="boss-trophy-row earned">
            <img class="boss-trophy-ic" src="${trophyIc}" alt="">
            <span class="boss-trophy-txt">기념 깃발 획득</span>
            <span class="boss-trophy-name">${trophyName}</span>
          </div>`
        : `<div class="boss-trophy-row pending">
            <img class="boss-trophy-ic dim" src="${trophyIc}" alt="">
            <span class="boss-trophy-txt">첫 승리 시 기념 깃발</span>
            <span class="boss-trophy-name">${trophyName}</span>
          </div>`)
      : '';
    const goBtnHtml = ready
      ? `<button type="button" class="boss-go" data-boss="1">
          <img class="boss-go-ic" src="${bossIc}" alt="">
          <span class="boss-go-txt">${p.bossWinCur ? '보스 다시 도전!' : '보스 도전!'}</span>
          <span class="boss-go-rew">${rewG}G · XP ${rewXp}${rewTk}</span>
        </button>`
      : '';
    bc.innerHTML = `<div class="boss-top">
        <img class="boss-crown" src="${bossIc}" alt="">
        <div class="boss-title-wrap">
          <b>보스 · ${b.name}</b>
          <span class="boss-state">${ready ? (p.bossWinCur ? '처치 완료 ★ 다시 도전 가능' : '도전 준비 완료! 물약을 넉넉히 챙겨라!') : `해금 조건 ${condCur} / ${condMax}`}</span>
        </div>
        <span class="boss-pct">${pct}%</span>
      </div>
      <div class="boss-bar"><i style="width:${pct}%"></i></div>
      <div class="boss-chips">${chips.join('')}</div>${trophyRowHtml}${goBtnHtml}`;
  }

  function bindCartControls(G) {
    $('s-cart').onclick=()=>ui.openCartSupply();
    $('cart-supply').addEventListener('close', () => G.SFX.uiTap('close'));
    $('cart-close').onclick=()=>$('cart-supply').close();
    $('cart-fill').onclick=()=>{ input('cartSupply',{memberId:'all'}); syncCart(G); };
    $('cart-rows').onclick=e=>{
      const b=e.target.closest('[data-cart-id]');
      if (!b) return;
      const delta=Number(b.dataset.delta);
      input('cartSupply',{memberId:b.dataset.cartId==='bag' ? 'bag' : Number(b.dataset.cartId),
        amount:Number.isFinite(delta) ? delta : delta>0 ? 'all' : 'empty'});
      syncCart(G);
    };
    $('cart-supply').addEventListener('keydown',e=>e.stopPropagation());
  }
  ui.openCartSupply=()=>{
    const G=window.GAME;
    if (!G.canSupply()) return;
    const panel=$('cart-supply');
    if (!panel.open) { G.SFX.uiTap('open'); panel.showModal(); }
    syncCart(G);
  };
  function syncCart(G) {
    const available=G.canSupply(), party=G.escortParty(), panel=$('cart-supply');
    $('s-cart').hidden=!available;
    $('s-sharp').hidden=!G.cartLedger()?.sharp;
    const cart=G.cartLedger()?.cart;
    const empty=(cart || G.S.p.haul) && !cart?.red && !G.depotOf().red;
    for (const id of ['cart-hint','cart-hud-hint']) {
      const hint=$(id);
      const combat=party && cart && G.S.t<G.S.p.partyState?.combatUntil;
      hint.hidden=!empty && !combat;
      hint.textContent=empty ? '창고에 물약을 맡기면 수레에 실린다.' : combat ? '교전 중 · 전투가 끝나면 마차가 가방을 보충한다.' : '';
    }
    if (!panel.open) return;
    if (!available) { panel.close(); return; }
    const red=cart.red, limit=G.cartCapacity(cart), space=G.bagRedSpace();
    const heading='수레에 남은 빨강 '+red+' / '+limit+'병';
    if ($('cart-count').textContent!==heading) $('cart-count').textContent=heading;
    const members=party ? G.guildMembers(party) : [];
    const rows=[['bag','주인공 가방',G.S.p.inv.red,space,'무게 여유 '+space+'병'],
      ...members.map(a=>[a.id,a.name,a.escortRed,G.escortPocket(a)-a.escortRed,'주머니 '+a.escortRed+' / '+G.escortPocket(a)+'병'])];
    const html=rows.map(([id,name,count,room,detail])=>{
      const controls=(sign,disabled)=>{
        const action=sign>0 ? '받기' : '싣기';
        const amounts=id==='bag' ? [1,10,50,Infinity] : [1,Infinity];
        return '<div class="cart-buttons"><small>'+action+'</small>'+amounts.map(n=>{
          const label=n===Infinity ? '모두' : (sign>0 ? '+' : '−')+n;
          return '<button type="button" data-cart-id="'+id+'" data-delta="'+sign*n+'" aria-label="'+
            escapeGuild(name)+' '+(n===Infinity?'모두':n+'병')+' '+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
        }).join('')+'</div>';
      };
      return '<div class="cart-row"><b>'+escapeGuild(name)+'</b><small>'+
        (id==='bag'?count+'병 · ':'')+detail+'</small>'+controls(1,!red||room<=0)+controls(-1,!count||red>=limit)+'</div>';
    }).join('');
    guildHtml($('cart-rows'),html);
    $('cart-fill').disabled=!red || rows.every(row=>!row[3]);
  }
  function bindEscortButton(button,G) {
    let pointer=null,timer,fired=false,startX,startY;
    const send=action=>{ G.dispatch({actorId:G.S.localId,...action}); syncEscortButton(button,G); };
    function clear() { clearTimeout(timer); pointer=null; }
    button.addEventListener('pointerdown',e=>{
      if (pointer!==null || e.button>0) return;
      G.SFX?.unlock?.();
      pointer=e.pointerId; fired=false;startX=e.clientX;startY=e.clientY;
      if (button.id!=='s-escort') {
        e.preventDefault();
      try { button.setPointerCapture?.(pointer); } catch (_) { /* 이미 해제된 포인터 */ }
      }
      timer=setTimeout(()=>{ fired=true; send({type:'escortCommand',command:'toggle'}); },380);
    });
    button.addEventListener('pointermove',e=>{
      if (e.pointerId===pointer && Math.hypot(e.clientX-startX,e.clientY-startY)>8) clear();
    });
    button.addEventListener('pointerup',e=>{
      if (e.pointerId!==pointer) return;
      clear(); if (!fired) send({type:'formation',mode:'cycle'});
    });
    for (const event of ['pointercancel','lostpointercapture'])
      button.addEventListener(event,e=>{ if (e.pointerId===pointer) clear(); });
    button.addEventListener('click',e=>{ if (e.detail===0) send({type:'formation',mode:'cycle'}); });
  }
  ui.bindEscortButton=bindEscortButton;
  function syncEscortButton(button,G) {
    const party=G.escortParty(), m=party?.mission;
    button.hidden=!m;
    if (!m) return;
    const hold=m.command==='hold';
    const mode=G.D.GUILD.formations[G.guildOf().behavior.formation || 'auto'];
    const autoMark={wedge:'▲',column:'┃',line:'━'}[G.S.p?.partyState?.activeFormation] || '▲';
    const coarse=window.matchMedia?.('(pointer: coarse)').matches;
    const text=button.id==='v-escort' ? (hold?'지켜■':mode.name==='자동'?'자동'+autoMark:mode.short) :
      button.id==='s-escort' ? (hold?'여기 지켜'+(coarse?'':' · Z'):(coarse?'':'진형: ')+mode.name+(coarse?'':' · F')) : (hold?'여기 지켜':'따라와');
    const count=party.ids.length;
    const dots='●'.repeat(count)+'○'.repeat(3-count)+(G.cartLedger()?.cart ? (G.cartLedger().cart.red?'▪':'▫') : '');
    if (button.dataset.members!==dots) button.dataset.members=dots;
    if (text!==button.textContent) {
      button.textContent=text;
      button.setAttribute('aria-pressed',String(hold));
      button.title=hold?'탭하여 따라와':'탭하여 진형 전환 · 길게 눌러 여기 지켜';
      button.setAttribute('aria-label',text+' · '+button.title);
    }
  }
  ui.syncEscortButton=syncEscortButton;
  const townLessonLines=[$('kit-lesson'),$('shop-lesson')].filter(Boolean);
  const stoneMenu=$('basin-stones');
  stoneMenu?.addEventListener('click',event=>{
    const side=event.target.closest('button')?.dataset.stone;
    if(side)window.GAME.dispatch({type:'waystone',side});
  });
  function showWaystones(G,world){
    if(!stoneMenu)return;
    const actor=world.localActor,targets=G.waystoneTargets(actor,world);   // v2.16 넓은 땅 표석도 같은 메뉴
    const blocked=targets.length>0 && G.stoneThreat(actor,world);
    const state=targets.map(t=>t[0]).join()+blocked;
    if(stoneMenu.dataset.state===state)return;
    stoneMenu.dataset.state=state;stoneMenu.hidden=!targets.length;
    stoneMenu.textContent='';
    for(const [id,name] of targets){
      const button=document.createElement('button');button.type='button';button.dataset.stone=id;
      button.textContent=blocked?'교전 중 · '+name:name;button.disabled=blocked;stoneMenu.appendChild(button);
    }
  }
  ui.updateInvasion = world => {
    showWaystones(window.GAME,world);
    const G=window.GAME,invasion=G.invasionDisplay(world,world.localActor),band=$('invasion-band');
    if(band.hidden===!!invasion.text){band.hidden=!invasion.text;G.resize();}
    band.style.color=invasion.color || '';
    if(band.textContent!==invasion.text)band.textContent=invasion.text;
    if(!band.hidden && band.dataset.height!==String(band.offsetHeight)){
      band.dataset.height=String(band.offsetHeight);
      document.documentElement?.style.setProperty('--defense-band-height',band.offsetHeight+'px');
      G.resize();
    }
    const recall=$('quick-recall');
    for(const button of [recall,$('s-recall')])button?.classList.toggle('beacon-ready',invasion.beacon);
    if(GAME.viewerHorde(world)?.on)recall.hidden=!invasion.beacon || world.localActor.dead;
    return invasion;
  };
  ui.update = () => {
    const G = window.GAME, S = G.S, D = window.DATA;
    if (!S) return;
    const actor=S.world.localActor, q=actor.prologue;
    const tutorial=q && (!q.done || q.returnAct!=null);
    const privateScene=tutorial && (q.act<8 || q.returnAct!=null);
    $('wrap').classList.toggle('prison',!!privateScene);
    $('wrap').classList.toggle('cart-lesson',privateScene && q.act===3 && !!q.cart);
    $('wrap').classList.toggle('first-cell',privateScene && q.act===0);
    $('demo-reopen').hidden = !G.isDemo() || !S.p.demoCleared;
    const player=S.p, step=player.guide?.active && player.guide.step;
    const labels={gate:'↘ 동문 밖으로',redHold:'🔴 빨강 누르고 있기',orangeRebound:'🟠 밀릴 때 주황',parryCaptain:'⚡ 고리 맞춰 타격',returnDepot:'🏠 귀환 후 우물 보충',introFlood:'🛡 동문 지키기'};
    const room=S.interior, badge=$('homeland-pill');
    const alert=room && S.sieges.length ? (G.townUnderAttack()?'성문 돌파 · 성역을 지켜 주시오!':'🔔 성문 방어전 진행 중 · 밖으로 나가 수성 지원') : '';
    const goal=room ? '🏠 '+room.spec.name+' · ↩ 성안으로 나가기'+(alert?'\n'+alert:'') : G.homelandGoal();
    badge.classList.toggle('room-exit',!!room);
    if ($('pane-inn').open) ui.openInn(player,S.world);
    if ($('party-sheet')?.open) {
      if (!G.canManageFieldParty(player,S.world) || G.townUnderAttack()) ui.closePartySheet(true);
      else renderPartySheet(player,false);
    }
    if ($('defense-sheet')?.open) {
      if (player.dead) ui.closeDefenseSheet(true);
      else renderDefenseSheet(player,false);
    }
    if (room && G.townUnderAttack() && ['shop','bench','smithy','inn'].includes(room.id)) ui.closeRoomPanels();
    badge.hidden=!goal || player.dead;
    if (badge.textContent!==goal) badge.textContent=goal;
    $('guide-pill').hidden=!!room || !step || player.dead || !!(S.cave || S.pass || S.boss || S.steppeFight || S.homeBoss || S.tower || S.raid || S.townScreen);
    if (tutorial) {
      $('guide-pill').hidden=false;
      $('guide-label').textContent=PROLOGUE.hint(actor,S.world);
      $('guide-skip').hidden=true;
      badge.hidden=true;
    } else $('guide-skip').hidden=false;
    if (step && !tutorial) $('guide-label').textContent=labels[step];
    const lesson=KnightGear.supported(actor) && (q?.twoLesson || q?.townLesson);
    badge.classList.toggle('lesson-service',!!lesson);
    if(lesson && !room) {
      const contact=G.nearbyHomeResident(actor);
      const label=!q.twoLesson && lesson===2?'장비':contact?.name;
      badge.hidden=!label || actor.dead || !$('shop').classList.contains('hidden') || !$('kit-panel').classList.contains('hidden');
      if(!badge.hidden) badge.textContent=label;
    }
    const townLines=['','전리품을 팔고 물약을 한 번에 채워라','빈 칸에 갑옷과 허리띠를 장착하라','남는 무기에 주문서를 끝까지 써 보라',
      actor.breakTipUntil>S.t?'실패하면 사라진다. 여분으로만 도전하라':'대장간에서 제작을 열어라',actor.craftTipUntil>S.t?'네 방면 군락 재료로 특별 장비 제작':'들판으로 나가라'];
    const hints={group:'화살표를 따라 다음 무리를 쓸어라',sentry:'보초를 즉시 베어 증원을 막아라',camp:'군락 정리 완료! 종족 재료를 챙겨라',
      patrol:'이동 중인 순찰조를 먼저 덮쳐라',weight:'무게 한도 도달! 귀환해 정리하라',low:'물약 부족! 귀환해 물약을 채워라'};
    const showFieldTip=actor.cls==='knight' && actor.fieldTip?.until>S.t && S.world.fieldHorde?.available?.(actor,S.world);
    const tip=q?.twoLesson?(lesson===1?'물약 가게에서 한 번에 정리하세요':'북쪽 돌길이나 마부에게 가세요'):lesson?townLines[lesson]:showFieldTip?hints[actor.fieldTip.key]:'';
    if(tip) {
      $('guide-pill').hidden=false;$('guide-label').textContent=tip;$('guide-skip').hidden=!!lesson || !!tutorial || !step;
    }
    const lessonKey=String(lesson || '');
    if(document.body.dataset.townLesson!==lessonKey) document.body.dataset.townLesson=lessonKey;
    document.body.classList.toggle('craft-return',actor.cls==='knight' && !!actor.fieldLessons?.craftPending);
    for(const line of townLessonLines) {
      if(line.textContent!==(lesson?tip:'')) line.textContent=lesson?tip:'';
      line.hidden=!lesson;
    }
    const invasion=ui.updateInvasion(S.world),recall=$('quick-recall');
    const huntSupply=S.world.fieldHorde?.loop && HordeTrial.fieldKnight(player,S.world) &&
      player.inv.red<S.world.fieldHorde.loop.low-KnightGear.power(player,'roomy');
    recall.hidden=!(invasion.beacon || huntSupply || player.inv.red<=15 || step==='returnDepot') || player.dead || player.recallT>0 ||
      !!(S.raid || S.boss || S.homeBoss || S.steppeFight || S.tower || S.pass?.battle || S.townScreen ||
      !S.cave && !S.pass && G.inTown(player.x,player.y));
    if (room) recall.hidden=false;
    for (const [id,on] of [['s-red',step==='redHold' && player.hp<=player.maxhp*.8],['s-orange',step==='orangeRebound' && player.reboundUntil>S.t],
      ['quick-recall',step==='returnDepot'],['well-quick',step==='returnDepot']]) {
      $(id).classList.toggle('guide-pulse',!!on);
      if (id.startsWith('s-')) $(id.replace('s-','v-'))?.classList.toggle('guide-pulse',!!on);
    }
    const quick=$('well-quick');
    quick.hidden=!$('shop').classList.contains('hidden') || !G.nearWellSupply() || !G.bagSpace('red','slow');
    if (!quick.hidden) {
      quick.textContent=G.depotOf().red ? '🎒 쾌속 보충' : '🪙 부족분 상점 구매';

    }
    renderLedger();
    const now = performance.now();
    const dt = lastFrameMs ? Math.min(0.05, (now - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = now;

    const p = S.p;
    updateBar('hp', p.hp, (HordeTrial.bowActor(p) || HordeTrial.spellActor(p))?Math.ceil(p.maxhp):p.maxhp, dt);
    const h = S.hero, meter = $('heat-meter'), banner = $('s-banner');
    syncEscortButton($('s-escort'),G);
    syncCart(G);
    $('s-behavior').hidden=$('s-escort').hidden;
    meter.hidden = !D.BURST.on;
    meter.style.setProperty('--heat', Math.min(100, h.heat / D.BURST.need * 100) + '%');
    meter.classList.toggle('ready', h.heat >= D.BURST.need);
    meter.setAttribute('aria-valuenow', Math.floor(h.heat));
    meter.setAttribute('aria-valuemax', D.BURST.need);
    banner.hidden = !D.BANNER.on || (!h.stand && h.bannerAt <= S.t);
    banner.disabled = !h.stand?.ready;
    const bannerText = h.stand?.ready ? '깃발 꽂기 · V' : h.flag ? '깃발 ' + Math.ceil(h.flag.until - S.t) + '초' :
      h.bannerAt > S.t ? '깃발 재사용 ' + Math.ceil(h.bannerAt - S.t) + '초' :
      '깃발 준비 ' + Math.max(0, D.BANNER.prepare - ((h.stand?.last || 0) - (h.stand?.start || 0))).toFixed(1) + '초';
    if (!banner.hidden && banner.textContent !== bannerText) banner.textContent = bannerText;
    {
      // v2.10h 파티 지시 단추: 들판에 동행이 나와 있을 때만 보인다.
      let ob=$('party-order-btn');
      if(!ob && document.createElement && $('wrap')?.appendChild){
        ob=document.createElement('button');ob.type='button';ob.id='party-order-btn';ob.hidden=true;
        ob.onclick=()=>{G.SFX.unlock?.();G.dispatch({type:'fieldParty',op:'order'});};
        $('wrap').appendChild(ob);
      }
      if(ob){
        const fh=S.world.fieldHorde,fp=p.fieldParty,out=!!(fh?.layoutVersion===200 && !GAME.viewerHorde(S.world) && !p.dead && !p.interior && fh.party?.some(a=>a.ownerId===p.id));
        const show=out && (fp?.order==='hold' || !G.inTown(p.x,p.y)) && !$('select').getBoundingClientRect?.().width;
        if(ob.hidden!==!show)ob.hidden=!show;
        if(show){
          const hold=fp?.order==='hold',text=hold?'⚓ 여기 지켜':'🚩 따라와';
          if(ob.textContent!==text)ob.textContent=text;
          ob.setAttribute('aria-pressed',String(hold));ob.setAttribute('aria-label','파티 지시: '+(hold?'여기 지켜 (누르면 따라와)':'따라와 (누르면 여기 지켜)'));
        }
      }
    }
    const powder=HordeTrial.bowActor(p) && HordeTrial.twoActive(p,S.world),max=p.powderMax ?? D.TWO_BUTTON.jobs.crossbow.powderMax;
    updateBar('mp', powder?p.twoFight?.powder??max:p.mp, powder?max:p.maxmp, dt);
    if(powder)$('mp').querySelector('b').textContent='화약 기력 '+Math.floor(p.twoFight?.powder??max)+' / '+max;
    if (p.c.skill.stamina) updateBar('st', p.stamina, D.STAMINA.max, dt);

    const hpFrac = p.hp / p.maxhp;
    $('hp').classList.toggle('low', hpFrac < 0.3);

    // 기사 분노 상태 UI 반영
    const isKnight = p.cls === 'knight';
    const rageVal = isKnight ? D.rage(hpFrac) : 1;
    const raged = isKnight && !p.dead && rageVal > 1.01;
    $('hp').classList.toggle('raged', raged);
    $('s-skill').classList.toggle('raged-slot', raged);
    const rb = $('rage-badge');
    if (rb) {
      rb.classList.toggle('hidden', !raged);
      if (raged) rb.textContent = `분노 ×${rageVal.toFixed(2)}`;
    }

    const need = p.lv < D.MAX_LV ? D.XP_NEXT[p.lv - 1] : 1;
    $('xp').querySelector('i').style.width = `${p.lv < D.MAX_LV ? (p.xp / need) * 100 : 100}%`;
    $('xp').querySelector('b').textContent = G.isDemo() && p.lv >= D.DEMO.maxLv ? '데모 최고 레벨(Lv12)' : p.lv < D.MAX_LV ? `경험치 ${p.xp} / ${need} (${((p.xp / need) * 100).toFixed(1)}%)` : '최고 레벨';

    const gauge = $('class-gauge');
    gauge.hidden = !p.c.pixel || (p.cls==='peddler' && !p.tech.brew);
    if(HordeTrial.spellActor(p)){
      gauge.hidden=false;gauge.style.color='#5CE1E6';gauge.textContent='마력 과충전 '+Math.floor(p.charge||0)+' / 100';delete gauge.dataset.label;
    }else if(HordeTrial.bowActor(p)){
      gauge.style.color='#f2d376';gauge.textContent='연사열 '+Math.floor(p.heat||0)+' / 100';delete gauge.dataset.label;
    } else if (p.cls==='archer' && (p.tech.counter || p.tech.quiver)) {
      const stance=p.tech.counter, quiver=p.tech.quiver;
      gauge.hidden=false;
      gauge.style.color='#74e9cc';
      gauge.textContent=[stance && (stance.empowered?'화살비 ':'맞받기 ')+stance.left+'회',
        quiver && '관통 '+quiver+'발'].filter(Boolean).join(' · ');
      delete gauge.dataset.label;
    } else if (p.c.pixel) {
      const g = p.tech;
      const cells = (n, total) => '▮'.repeat(n) + '▯'.repeat(total - n);
      gauge.style.color = p.c.fuel;
      const blood = g.reactionUntil > G.S.t ? 100 : Math.floor(g.blood);
      const text = p.cls === 'peddler' ? '김 '+(g.brew || 0) : p.cls === 'dual' ? '연격 ' + g.combo :
        p.cls === 'berserker' ? '혈기 ' + blood + '%' :
        p.cls === 'lancer' ? '집중 ' + cells(g.focus, 3) :
        p.cls === 'crossbow' ? (g.reload > 0 ? '장전 ' : '볼트 ') + cells(g.bolts, 6) :
        '칼집 ' + cells(g.knives, 5);
      if (gauge.dataset.label !== text) {
        gauge.dataset.label = text;
        gauge.textContent = text;
        if (p.cls === 'berserker') {
          const bar = document.createElement('i');
          bar.style.setProperty('--blood', blood + '%');
          gauge.appendChild(bar);
        }
      }
    }

    // 스킬 쿨타임 덮개
    const sk=D.skills[p.cls].slots.button1;
    $('s-skill').style.setProperty('--cd',(sk.cd ? 100*p.skillCd/sk.cd : 0)+'%');
    $('s-skill').querySelector('small').textContent=p.castT>0 ? '시전…' : p.skillCd>0 ? p.skillCd.toFixed(1) : 'Q';
    syncSecondSkill($('s-skill2'),p);
    $('kit-open').hidden=!KnightGear.supported(p) || !!GAME.viewerHorde();
    $('skills-open').textContent=p.skillNews?.length ? '스킬 · 새' : '스킬';
    ensureHeroSheetActor(p);
    syncHeroDots(p);
    const homeHintEl=$('home-bar-hint');
    if (homeHintEl) {
      const inHomeland=!!(G.S.homeland?.active || String(G.mapRegion || '').startsWith('home:'));
      const isTwoHome=!!(document.body?.classList?.contains?.('two-home') || (p.wideStart && !GAME.viewerHorde() && (G.S.world?.region==='home:spring_hollow' || G.twoSafeWeapon?.(p,G.S.world))));
      const overlayOpen=!!($('hero-sheet')?.open || !$('shop')?.classList.contains('hidden') || !$('world-map')?.classList.contains('hidden') || !$('stages')?.classList.contains('hidden') || $('pane-inn')?.open);
      if (inHomeland && isTwoHome && !p.dead && !p.homeBarHintSeen) {
        p.homeBarHintSeen=true;
        p._homeBarHintUntil=(G.S.t || 0)+5;
        G.saveGame?.();
      }
      const showHomeHint=inHomeland && isTwoHome && !overlayOpen && !p.dead && (p._homeBarHintUntil || 0)>(G.S.t || 0);
      if (homeHintEl.hidden===showHomeHint) homeHintEl.hidden=!showHomeHint;
      if (showHomeHint) {
        const msg='아래 바에서 장비 · 능력치 · 스킬 · 지도를 바로 열어요';
        if (homeHintEl.textContent!==msg) homeHintEl.textContent=msg;
      }
    }
    if ($('hero-sheet')?.open) {
      if (p.dead) ui.closeHeroSheet(true);
      else {
        renderHeroSheetHead(p);
        if (heroTab==='equip') {
          const nextKit=JSON.stringify([p.cls,p.gender,window.DIR8?.style,p.lv,p.gold,p.gearAsh,p.autoAsh,equipBagTab,gearSelection,p.prologue?.townLesson,!!GAME.viewerHorde()?.escape,!!window.HordeTrial?.twoActive?.(p,G.S.world),canOpenForgeFromSheet(p),canOpenShopFromSheet(p),p.atk,p.def,p.maxhp,p.aspd,G.weight(p).toFixed(1),G.carryMax(p),p.gear,p.gearBag,p.mats,equipBagTab==='items'?[p.inv,p.res,p.arrows,G.tidyTarget()]:0]);
          if (nextKit!==kitStamp) {
            kitStamp=nextKit;
            const sc=heroPaneScroller('equip'), prevSc=sc?.scrollTop;
            $('kit-items').innerHTML=renderEquipPane(p);
            if (sc && Number.isFinite(prevSc)) sc.scrollTop=prevSc;
          }
        } else if (heroTab==='stat') renderStatPane(p);
        else if (heroTab==='skill') renderSkillBook(p,selectedSkill);
      }
    } else if ($('skill-book')?.open) renderSkillBook(p,selectedSkill);

    // v0.22 무료 마을 귀환 (H) 버튼 상태 (마을 안 흐림 · 전투 중 잠김 · 시전 중 진행 게이지)
    const recBtn = $('s-recall');
    if (recBtn) {
      const castMax = (D.RECALL && D.RECALL.cast) || 1.5;
      const casting = p.recallT > 0;
      const inTownMap = !S.cave && !S.pass && G.inTown(p.x, p.y);
      const blocked = !!S.homeBoss || !!S.steppeFight || !inTownMap && (!!S.raid || !!S.boss || !!S.tower || !!(S.pass && S.pass.battle));
      const pct = casting ? Math.max(0, Math.min(100, (1 - p.recallT / castMax) * 100)) : 0;
      recBtn.disabled=inTownMap || blocked;
      recBtn.classList.toggle('in-town', inTownMap);
      recBtn.classList.toggle('blocked', blocked);
      recBtn.classList.toggle('casting', casting);
      recBtn.style.setProperty('--recall', `${pct.toFixed(1)}%`);
      const sm = recBtn.querySelector('small');
      if (sm) sm.textContent = casting ? `${p.recallT.toFixed(1)}s` : (inTownMap ? '마을' : 'H');
    }

    // 물약 연타 콤보 리듬 HUD 슬롯 반영
    const CB = D.ALCHEMY.combo;
    const inRest = S.t < p.chainRest;
    const inChain = !inRest && p.chainN > 0 && (S.t - p.chainT) <= CB.window;
    const restPct = inRest ? Math.max(0, Math.min(100, (1 - (p.chainRest - S.t) / CB.rest) * 100)) : 0;
    for (const k of ['red', 'orange']) {
      const sl = $('s-' + k);
      if (!sl) continue;
      sl.classList.toggle('combo-1', inChain && p.chainN < CB.need-1);
      sl.classList.toggle('combo-2', inChain && p.chainN === CB.need-1);
      sl.classList.toggle('combo-rest', inRest);
      if (inRest) sl.style.setProperty('--rest', `${restPct.toFixed(1)}%`);
    }

    acc++;
    if (!ui.dirty && acc % 6) return;
    if ($('party-behavior').open) renderBehavior();
    ui.dirty = false;
    refreshWorldMap();
    syncPotionIcons(p.up.conc);
    $('lv').textContent = `Lv ${p.lv}`;
    const spWord = p.c.sprite === 'mage' ? '시전' : '공속';
    const clsEl = $('cls-name');
    const spSig = `${p.c.name}|${p.gender}|${p.race}|${p.speedTier}`;
    if (clsEl.dataset.spSig !== spSig) {
      clsEl.dataset.spSig = spSig;
      clsEl.innerHTML = `${heroPortrait(p.cls,p.gender)}<span class="cls-label">${raceOf(p).name} · ${p.c.name}</span><span class="speed-pill t${p.speedTier}">${spWord} ${p.speedTier}단</span>`;
      if (lastSpeedTierShown && p.speedTier > lastSpeedTierShown) {
        const pill = clsEl.querySelector('.speed-pill');
        if (pill) triggerAnim(pill, 'speed-pop');
      }
      lastSpeedTierShown = p.speedTier;
    }
    const wrapEl = $('wrap');
    if (wrapEl) {
      wrapEl.classList.toggle('mode-hard', !!S.hard && !S.pass);
      wrapEl.classList.toggle('mode-r2', S.region === 2 && !S.pass);
      wrapEl.classList.toggle('mode-pass', !!S.pass);
    }
    const rc = $('region-chip');
    const village = (S.region === 1 && G.inTown(p.x, p.y));
    const regSig = S.homeland?.active ? S.homeland.id : S.pass ? `pass|${S.pass.battle ? 1 : 0}` : S.tower ? `tw${S.tower.region}|${S.tower.floor}` : village ? `town|${S.region || 1}|${S.hard ? 1 : 0}` : `${S.region || 1}|${S.hard ? 1 : 0}`;
    if (rc && rc.dataset.v !== regSig) {
      rc.dataset.v = regSig;
      if (S.homeland?.active) { rc.className='region-chip r2'; rc.textContent=D.HOMELANDS[S.homeland.id].name; }
      else if (S.pass) {
        rc.className = 'region-chip pass';
        rc.textContent = S.pass.battle ? '바람 고개 · 전투' : '바람 고개';
      } else if (S.tower) {
        const T = D.TOWERS[S.tower.region || 1];
        rc.className = 'region-chip ' + (S.tower.region === 2 ? 'tw2' : 'tw1');
        rc.textContent = `${T.name} ${S.tower.floor}층`;
      } else if (village) {
        rc.className = 'region-chip town' + (S.region === 2 ? ' r2' : S.hard ? ' hard' : '');
        rc.textContent = S.region === 2 ? '고원 마을' : S.hard ? '들판 마을 · 어려움' : '들판 마을';
      } else {
        rc.className = 'region-chip' + (S.region === 2 ? ' r2' : S.hard ? ' hard' : '');
        rc.textContent = S.hard ? '어려움 · ×1.15' : G.curReg().fieldName || G.curReg().name;
      }
    }
    $('gold').textContent = `${p.gold.toLocaleString()} 골드`;
    const ht = $('hud-tokens');
    const materials=[['흑철',p.res?.blackIron],['송진',p.res?.frostResin],['호박',p.res?.mireAmber]]
      .filter(([,count])=>count>0).map(([label,count])=>label+' '+count).join(' · ');
    const materialText=materials ? ' · '+materials : '';
    if (S.pass) {
      lastTowerHudRes = -1;
      const ess = (p.res && p.res.essence) || 0;
      const ore = (p.res && p.res.ore) || 0;
      const sumRes = ess + ore;
      const tkSig = `pass|${ess}|${ore}|${materials}`;
      if (ht && ht.dataset.v !== tkSig) {
        const raised = lastPassHudRes >= 0 && sumRes > lastPassHudRes;
        lastPassHudRes = sumRes;
        ht.dataset.v = tkSig;
        ht.className = 'hud-tokens pass-res';
        ht.innerHTML = `<img class="hud-tk-ic" src="${iconUrls.ic_essence || ''}" alt=""><span>${ess}</span><img class="hud-tk-ic" src="${iconUrls.ic_ore || ''}" alt=""><span>${ore}${materialText}</span>`;
        if (raised) triggerAnim(ht, 'res-pop');
      }
    } else if (S.tower) {
      lastPassHudRes = -1;
      // v0.18 지역 재화(늪 정수·잿빛 광석)는 탑 안 HUD에서만 표시!
      const T = D.TOWERS[S.tower.region || 1];
      const curAmt = (p.res && p.res[T.res]) || 0;
      const tkSig = `tw|${S.tower.region}|${curAmt}|${materials}`;
      if (ht && ht.dataset.v !== tkSig) {
        const raised = lastTowerHudRes >= 0 && curAmt > lastTowerHudRes;
        lastTowerHudRes = curAmt;
        ht.dataset.v = tkSig;
        ht.className = 'hud-tokens tower-res ' + (S.tower.region === 2 ? 'ore' : 'ess');
        const resIc = S.tower.region === 2 ? (iconUrls.ic_ore || '') : (iconUrls.ic_essence || '');
        ht.innerHTML = `<img class="hud-tk-ic" src="${resIc}" alt=""><span>${T.resName} ${curAmt}${materialText}</span>`;
        if (raised) triggerAnim(ht, 'res-pop');
      }
    } else {
      lastTowerHudRes = -1;
      lastPassHudRes = -1;
      const tkSig = `${S.region || 1}|${p.tokens}|${materials}`;
      if (ht && ht.dataset.v !== tkSig) {
        ht.dataset.v = tkSig;
        ht.className = 'hud-tokens' + (S.region === 2 ? ' r2' : '');
        const tkIc = (S.region === 2 && iconUrls.ic_token2) ? iconUrls.ic_token2 : (iconUrls.ic_token || '');
        ht.innerHTML = `<img class="hud-tk-ic" src="${tkIc}" alt=""><span>증표 ${p.tokens}${materialText}</span>`;
      }
    }
    const w = G.weight();
    $('wt').textContent = `무게 ${w.toFixed(1)} / ${G.carryMax()} · 힘 ${G.strOf()}`;
    $('wt').classList.toggle('heavy', w >= G.carrySlow());

    for(const key of ['red','orange']) $('s-'+key).title=D.POTIONS[key].name+' · 회복 '+G.potHeal(key,p);
    const orangeBadge=$('slot-orange-stock'),wizardPot=HordeTrial.spellActor(p);
    orangeBadge.classList.toggle('blue-stock',wizardPot);
    orangeBadge.hidden=!wizardPot && !p.inv.orange;
    orangeBadge.textContent=wizardPot?'파랑 '+p.inv.blue:p.inv.orange||'';
    const countLabel=$('n-red'), cart=G.cartLedger()?.cart;
    if (cart) {
      countLabel.dataset.cart='+'+cart.red;
      countLabel.title=(G.cartDrinkStock() ? '수레에 든 빨강 ' : '보급용 수레 잔량 ')+cart.red+' / '+G.cartCapacity(cart)+'병';
    } else {
      delete countLabel.dataset.cart;
      countLabel.title='';
    }
    // 물약 개수 표시 + 5개 이하 빨간 경고 / 0개 비어있음
    for (const k of ['red', 'orange', 'blue', 'green', 'brave']) {
      const n = p.inv[k] | 0;
      $('n-' + k).textContent = n;
      const sl = $('s-' + k);
      if (sl) {
        sl.classList.toggle('low', n > 0 && n <= 5);
        sl.classList.toggle('empty', n <= 0 && !(k==='red' && G.cartDrinkStock()));
      }
    }

    $('arrows').textContent = `화살 ${p.arrows}`;
    { const hs = $('haste-st'); if (hs) { const t1 = Math.ceil(p.haste1T || 0), t2 = Math.ceil(p.haste2T || 0), mm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
      hs.innerHTML = (t1 ? `<span class="h1">🟢 1단 ${mm(t1)}</span>` : '') + (t2 ? `<span class="h2">⚡ 2단 ${mm(t2)}</span>` : ''); } }
    for (const k of ['green', 'brave']) { const sl = $('s-' + k); if (sl) sl.classList.toggle('on', (k === 'green' ? p.haste1T : p.haste2T) > 0); }
    $('s-auto').classList.toggle('on', p.autoPot);
    $('s-chain').classList.toggle('on', p.chain !== false);
    const pc = D.PASS && D.PASS.clearing;
    const inPassClear = !!(S.pass && !S.pass.battle && pc && p.x >= pc.x0 && p.x <= pc.x1 + 1 && p.y >= pc.y0 && p.y <= pc.y1 + 1);
    const ashCamp=(S.homeland?.active || DATA.worldRegion(S.region).meadow) && fieldStageCamp(S,p);
    const hideStages=(S.homeland?.active || !!DATA.worldRegion(S.region).meadow) && !ashCamp;
    $('s-raid').disabled=hideStages && !S.tower && !S.pass;
    $('s-raid').querySelector('em').textContent=ashCamp ? '야영지' : '스테이지';
    $('s-raid').classList.toggle('on', !!S.raid || !!(S.tower && S.tower.phase === 'rest') || inPassClear);
    $('s-raid').querySelector('small').textContent = S.pass
      ? (S.pass.battle ? '전투 중' : inPassClear ? '전투(R)' : '공터로')
      : S.tower
        ? (S.tower.phase === 'rest' ? '귀환(R)' : `${S.tower.floor}층`)
        : S.raid
          ? (S.raid.single ? `S${S.raid.stageNo} 중단` : `${Math.max(1, S.raid.wave)}웨이브`)
          : 'R';
    if (hideStages) $('stages').classList.add('hidden');
    else if (!$('stages').classList.contains('hidden')) renderStages(p);
    $('s-auto').querySelector('small').textContent = p.autoPot ? '켬' : '끔';
    $('s-chain').querySelector('small').textContent = p.chain !== false ? '켬 C' : '끔 C';
    $('kills').textContent = `처치 ${p.kills} · 물약 ${p.potsUsed}병`;
    $('skels').textContent = p.cls === 'mage' ? `해골 ${S.skels.length}/${p.lv >= 6 ? 3 : 2}${S.gather ? ' (모여)' : ''}` : '';
    const log = $('log');
    log.innerHTML = S.log.map(l => `<div class="${l.cls || ''}">${l.msg}</div>`).join('');
    if (!$('shop').classList.contains('hidden') && !(activeShopTab==='camp'?G.atEscortCamp():G.inTown(p.x, p.y))) $('shop').classList.add('hidden');
    if (!$('shop').classList.contains('hidden')) {
      const structure = activeShopBuilding || tabStructure[activeShopTab];
      const available = activeShopTab==='vault' ? G.canUseVault(p,S.world) : structure ? G.facilityOpen(structure, false) :
        activeShopTab !== 'shop' || G.facilityOpen('shop', false) || G.facilityOpen('stall', false);
      if (available) renderShop(p);
      else $('shop').classList.add('hidden');
    }
  };

  return ui;
})();

// v2.31d 대장간 담금질 연출(TemperFX) — 후보 범위로 슬롯을 돌리고 결과 등급(최상급/상승/아쉬움)을 보여 준다
function temperShow(p, pt) {
  try {
    if (!window.TemperFX || !pt) return;
    const D = window.DATA, KG = window.KnightGear, G = window.GAME;
    const it = (p.gear && Object.values(p.gear).find(x => x?.id === pt.itemId)) || (p.gearBag || []).find(x => x.id === pt.itemId);
    if (!it) return;
    const cands = KG.temperCandidates(it, pt.optIndex).map(c => ({ label: c.label, low: c.showLow, high: c.showHigh }));
    const def = D.GEAR_OPTIONS[pt.newOpt.key], g = D.GEAR_GRADE[it.grade], hi = def && g ? KG.TIER(it) && (it.tier > 1 || it.raid === 1 ? Math.max(1, Math.round(def[3][g.rank - 1][1] * KG.TIER(it).optMul)) : def[3][g.rank - 1][1]) : Infinity;
    const s0 = Math.round((D.GEAR_SCORE[pt.oldOpt.key] || 0) * pt.oldOpt.value), s1 = Math.round((D.GEAR_SCORE[pt.newOpt.key] || 0) * pt.newOpt.value);
    window.TemperFX.play({ name: '+' + (it.lv | 0) + ' ' + KG.name(it) + ' · ' + (pt.optIndex + 1) + '칸', cands, result: { label: def?.[0] || pt.newOpt.key, value: pt.newOpt.value }, kind: window.TemperFX.kindOf(s0, s1, pt.newOpt.value, hi), subText: '점수 ' + (s1 - s0 > 0 ? '+' : '') + (s1 - s0) + ' · 적용/유지는 아래에서' });
  } catch (e) { console.warn(e); }
}
