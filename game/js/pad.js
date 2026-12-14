// v0.48c 테스트용 화면 조작: 방향키(8방향) + 공격 + 빨간 물약 (사장님 요청)
(function () {
  const G = window.GAME;
  if (window.gfxPreview) {
    // The preview HTML was copied after the parent's pad was mounted.
    document.querySelectorAll('#vpad,#vbtns,#vtoggle').forEach(el=>el.remove());
    return;
  }
  if (!G) return;
  const input=(type,fields={})=>window.GAME.dispatch({actorId:window.GAME.S?.localId,type,...fields});

  const css = document.createElement('style');
  css.textContent = `
  #vpad, #vbtns { position: fixed; z-index: 6; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  #vpad { left: 18px; width: 168px; height: 168px; border-radius: 50%;
    background: radial-gradient(circle, rgba(40,30,30,.35) 0 38%, rgba(20,14,16,.55) 39% 100%);
    border: 2px solid rgba(240,220,180,.35); box-shadow: 0 4px 14px rgba(0,0,0,.45); }
  #vpad .ar { position: absolute; width: 0; height: 0; border: 15px solid transparent; opacity: .75; pointer-events: none; }
  #vpad .u { left: 69px; top: 10px; border-bottom: 22px solid #f0dcb4; border-top: 0; }
  #vpad .d { left: 69px; bottom: 10px; border-top: 22px solid #f0dcb4; border-bottom: 0; }
  #vpad .l { top: 69px; left: 10px; border-right: 22px solid #f0dcb4; border-left: 0; }
  #vpad .r { top: 69px; right: 10px; border-left: 22px solid #f0dcb4; border-right: 0; }
  #vpad .ar.on { opacity: 1; filter: drop-shadow(0 0 6px #ffcf6a); }
  #vpad .knob { position: absolute; left: 59px; top: 59px; width: 50px; height: 50px; border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #8a7a6a, #3a2e2a); border: 2px solid rgba(255,235,200,.5); pointer-events: none; }
  #vbtns { right: 18px; width: 190px; height: 170px; }
  #vbtns button { position: absolute; border-radius: 50%; border: 3px solid var(--edge-hi); color: var(--text);
    font: 700 11px/1.1 var(--font); text-shadow: 0 1px 2px #000; box-shadow: 0 4px 14px rgba(0,0,0,.5); touch-action: none; }
  #vbtns button.on { transform: scale(.92); filter: brightness(1.35); }
  #v-atk { right: 0; bottom: 0; width: 104px; height: 104px; background: var(--ink3); font-size: 22px !important; }
  #v-red { left: 0; top: 0; width: 86px; height: 86px; background: var(--red-well); }
  #v-red small { display: block; font-size: 11px; font-weight: 600; opacity: .9; }
  #v-cart-n { font: 9px var(--font-small); vertical-align: baseline; color: #ffcc91; }
  #vtoggle { position: fixed; z-index: 6; left: 18px; width: 44px; height: 30px; border-radius: 1px; border: 1px solid rgba(240,220,180,.45);
    background: rgba(20,14,16,.7); color: #f0dcb4; font: 18px var(--font-small); }
  `;
  document.head.appendChild(css);

  const pad = document.createElement('div'); pad.id = 'vpad';
  pad.innerHTML = '<i class="ar u"></i><i class="ar d"></i><i class="ar l"></i><i class="ar r"></i><i class="knob"></i>';
  const btns = document.createElement('div'); btns.id = 'vbtns';
  btns.innerHTML = '<button id="v-red"><i class="orange-stock" hidden></i><span id="v-potion-label">빨간물약</span><small><b id="v-red-n">0</b><sub id="v-cart-n"></sub></small></button><button id="v-orange">주황<small><b id="v-orange-n">0</b></small></button><button id="v-banner" aria-label="성문 깃발 꽂기" disabled>깃발</button><button id="v-escort" hidden aria-label="동행 명령 전환">따라와</button><button id="v-skill2" aria-label="두 번째 스킬"><em>스킬 2</em><small>X</small></button><button id="v-atk">공격</button>';
  const tog = document.createElement('button'); tog.id = 'vtoggle'; tog.textContent = '🎮'; tog.setAttribute('aria-label', '가상 패드');
  document.body.append(pad, btns, tog);
  const knob = pad.querySelector('.knob'), ar = { w: pad.querySelector('.u'), s: pad.querySelector('.d'), a: pad.querySelector('.l'), d: pad.querySelector('.r') };

  let shown = true;
  try { shown = localStorage.getItem('rp_vpad') !== '0'; } catch (e) {}
  tog.onclick = () => { shown = !shown; try { localStorage.setItem('rp_vpad', shown ? '1' : '0'); } catch (e) {} place(); };

  const stop = e => { e.preventDefault(); e.stopPropagation(); };
  const setKeys = (w, s, a, d) => {
    const keys={w,s,a,d};
    input('move',{directions:keys,focus:w||s||a||d});
    for (const k in ar) ar[k].classList.toggle('on', keys[k]);
  };

  // 방향키: 원 안 어디를 누르든 그 방향으로 (끌면 방향 바뀜, 8방향)
  let padId = null;
  function padMove(e) {
    const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len < 12) { setKeys(false, false, false, false); knob.style.transform = ''; return; }
    const max = Math.min(52, (r.width - knob.offsetWidth) / 2 - 2), k = Math.min(1, max / len);
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const ang = Math.atan2(dy, dx), oct = (Math.round(ang / (Math.PI / 4)) + 8) % 8;   // 0=오른쪽, 2=아래
    const up = oct === 5 || oct === 6 || oct === 7, down = oct === 1 || oct === 2 || oct === 3;
    const left = oct === 3 || oct === 4 || oct === 5, right = oct === 7 || oct === 0 || oct === 1;
    setKeys(up, down, left, right);
  }
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; setKeys(false, false, false, false); knob.style.transform = ''; }
  pad.addEventListener('pointerdown', e => { stop(e); G.SFX && G.SFX.unlock(); padId = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) {} padMove(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padId) { e.preventDefault(); padMove(e); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, padEnd);

  // 공격: 누르면 가까운 적 공격, 누르고 있으면 계속 다음 적을 잡는다
  const atk = btns.querySelector('#v-atk'); let atkT = null;
  const atkEnd = () => { clearInterval(atkT); atkT = null; atk.classList.remove('on'); };
  atk.addEventListener('pointerdown', e => {
    stop(e); G.SFX && G.SFX.unlock(); try { atk.setPointerCapture(e.pointerId); } catch (x) {}
    atk.classList.add('on'); input('attack');
    clearInterval(atkT); atkT = setInterval(() => { const p = G.S && G.S.p; if (p && (!p.target || p.target.dead)) input('attack'); }, 150);
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) atk.addEventListener(t, atkEnd);

  // 빨간 물약: 탭 = 한 병, 누르고 있으면 쭉쭉 (꾹 누르기 간격은 게임 설정 그대로)
  const redN=btns.querySelector('#v-red-n'), orangeN=btns.querySelector('#v-orange-n');
  UI.pulsePotionPad = kind => {
    if (kind!=='red' && kind!=='orange') return;
    const btn=btns.querySelector('#v-'+kind);
    btn.classList.remove('pop');
    void btn.offsetWidth;
    btn.classList.add('pop');
  };
  for (const kind of ['red','orange']) {
    const btn=btns.querySelector('#v-'+kind);
    btn.addEventListener('pointerdown', e => {
      stop(e); G.SFX?.unlock();
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      btn.classList.add('on'); input('drink',{phase:'press',kind});
    });
    for (const ev of ['pointerup','pointercancel','lostpointercapture'])
      btn.addEventListener(ev,()=>{ btn.classList.remove('on'); input('drink',{phase:'release',kind}); });
  }
  for (const el of [btns, tog]) el.addEventListener('contextmenu', e => e.preventDefault());
  pad.addEventListener('contextmenu', e => e.preventDefault());

  const skill2=btns.querySelector('#v-skill2');
  const firstLesson=()=>{const q=G.S?.p.prologue;return q?.done===false && q.act<8;};
  skill2.addEventListener('pointerdown',e=>{stop(e); G.SFX.unlock(); input('skill',{slot:firstLesson()?1:2});});
  const flag = btns.querySelector('#v-banner');
  flag.addEventListener('pointerdown', e => { stop(e); G.SFX.unlock(); G.plantBanner(); });

  const escort=btns.querySelector('#v-escort');
  UI.bindEscortButton(escort,G);
  const skills=document.getElementById('field-skills');
  function showSkills(inGame) {
    const w=G.S?.world,p=w?.localActor;
    const h=GAME.viewerHorde(w),e=h?.escape;
    const two=window.TwoControls?.refresh(p,w,inGame);
    const safe=inGame && p && G.twoSafeWeapon(p,w);
    skills.hidden=!safe && !(inGame && (h?.cave || (e?e.scene>=3:w && !h && HordeTrial.fieldKnight(p,w))));
    document.body.classList.toggle('bow-controls',!skills.hidden && (HordeTrial.bowActor(p) || HordeTrial.spellActor(p)));
    const red=btns.querySelector('#v-red'),wizard=!skills.hidden && HordeTrial.spellActor(p);
    document.body.classList.toggle('wizard-controls',wizard);
    const caption=btns.querySelector('#v-potion-label');
    if(caption && caption.textContent!==(wizard?'물약':'빨간물약')) caption.textContent=wizard?'물약':'빨간물약';
    red.hidden=!!e && !e.supply;
    red.classList.toggle('new-control',!!e && (h.warnUntil>w.t || e.scene===2 && h.flash>w.t));
    if(two){skills.hidden=true;return;}
    if(skills.hidden) return;
    for(const button of skills.children) {
      const slot=button.dataset.slot;
      const key=slot==null?button.dataset.key:'skill'+slot;
      button.hidden=(safe && key!=='weapon') || (HordeTrial.bowActor(p) || HordeTrial.spellActor(p)) && slot==='2' || !!e && !G.escapeAllowed(e,key);
      button.classList.toggle('new-control',!!e && h.flash>w.t && (e.scene===3 && slot==='0' || e.scene===4 && e.rack && slot!=='0'));
      let label;
      if(slot!=null) {
        const left=Math.max(0,Math.ceil((p.caveInput?.ready || (h?h.skillReady:p.fieldSkillReady))[slot]-w.t));
        const names=HordeTrial.spellActor(p)?[DATA.WIZARD.frost.name,DATA.WIZARD.storm.name]:HordeTrial.bowActor(p)?[DATA.CROSSBOW.net.name,DATA.CROSSBOW.barrel.name]:DATA.HORDE.skillNames[HordeTrial.weaponOf(p,w)];
        label=names?names[slot]+' '+left+'초':'기술 없음';
        button.disabled=!names || left>0;
      } else if(button.dataset.key==='weapon') label=HordeTrial.spellActor(p)?(DATA.WIZARD.weapons[p.gear.weapon?.kind]?.name || '맨손'):HordeTrial.bowActor(p)?(HordeTrial.bowWeapon(p)?.mark || '')+' '+(HordeTrial.bowWeapon(p)?.name || '맨손')+' ∞ · 연사열 '+Math.floor(p.heat||0):'무기 · '+(p.fieldWeapon===2 && !p.gear.shield?'한손검':DATA.HORDE.weapons[p.fieldWeapon] || '맨손');
      else {
        label='자동 기술 '+((p.caveInput?.auto ?? (h?h.autoSkills:p.fieldAutoSkills))?'켬':'끔');
        button.setAttribute('aria-pressed',String(p.caveInput?.auto ?? (h?h.autoSkills:p.fieldAutoSkills)));
      }
      if(button.textContent!==label) button.textContent=label;
    }
  }
  skills.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button) return;
    const slot=button.dataset.slot;
    input('fieldSkill',slot==null?{key:button.dataset.key}:{slot:Number(slot)});
    place();
  });
  function place() {
    UI.syncEscortButton(escort,G);
    if (firstLesson()) {
      const skill=window.DATA.skills[G.S.p.cls].slots.button1;
      skill2.disabled=G.S.p.prologue.act===0;
      skill2.querySelector('em').textContent=skill.name;
      skill2.querySelector('small').textContent='Q';
      skill2.setAttribute('aria-label',skill.name);
      skill2.title=skill.text;
    } else if (G.S?.p) UI.syncSecondSkill(skill2,G.S.p);
    flag.hidden = !G.D.BANNER.on;
    flag.disabled = !G.S?.hero.stand?.ready;
    const bot = document.getElementById('bottom'), sel = document.getElementById('select');
    const b = bot ? window.innerHeight - bot.getBoundingClientRect().top : 80;
    const inGame = !!G.S && !(sel && !sel.hidden && getComputedStyle(sel).display !== 'none');
    showSkills(inGame);
    const vis = (shown || !!GAME.viewerHorde()?.escape || !!GAME.viewerHorde()?.cave) && inGame;
    document.body.classList.toggle('pad-shown', vis);
    tog.setAttribute('aria-pressed', String(shown));
    pad.style.display = btns.style.display = vis ? '' : 'none';
    tog.style.display = inGame ? '' : 'none';
    pad.style.bottom = btns.style.bottom = (b + 14) + 'px';
    tog.style.bottom = (b + (vis ? 190 : 14)) + 'px';
    const cart=G.S && G.cartLedger()?.cart;
    btns.querySelector('#v-cart-n').textContent=cart ? ' +'+cart.red : '';
    orangeN.textContent=G.S?.p.inv.orange || 0;
    const badge=btns.querySelector('.orange-stock'),orange=G.S?.world.localActor.inv.orange||0;
    badge.classList.toggle('blue-stock',HordeTrial.spellActor(G.S?.p));
    if(HordeTrial.spellActor(G.S?.p)){
      badge.hidden=false;badge.textContent='파랑 '+G.S.p.inv.blue;badge.style.color='#9edcff';
    }else {badge.style.color='';badge.hidden=!orange;badge.textContent=orange||'';}
    const n = document.getElementById('n-red'); if (n) redN.textContent = GAME.viewerHorde()?.on?G.S.world.localActor.inv.red:n.textContent;
  }
  // Standard controllers use the same commands as the touch pad and keyboard.
  let priorButtons=[],priorDirections={};
  function pollController() {
    let gamepad;
    try { gamepad=Array.from(navigator.getGamepads()).find(p=>p?.mapping==='standard'); }
    catch { return; }
    if (!gamepad && !priorButtons.length && !Object.values(priorDirections).some(Boolean)) {
      requestAnimationFrame(pollController);return;
    }
    const playing=G.S && !document.hidden && document.getElementById('select').classList.contains('hidden') &&
      !document.querySelector('dialog[open],#shop:not(.hidden)');
    const pressed=playing && gamepad ? gamepad.buttons.map(b=>b.pressed) : [];
    const [x,y]=playing && gamepad ? gamepad.axes : [0,0];
    const directions={a:x<-.35 || !!pressed[14],d:x>.35 || !!pressed[15],
      w:y<-.35 || !!pressed[12],s:y>.35 || !!pressed[13]};
    const changes={};
    for (const k in directions) if (directions[k]!==!!priorDirections[k]) changes[k]=directions[k];
    if (Object.keys(changes).length) input('move',{directions:changes,focus:Object.values(changes).some(Boolean)});
    if (pressed[0] && !priorButtons[0]) input('attack');
    if (pressed[2] && !priorButtons[2]) input('skill',{slot:1});
    if (pressed[3] && !priorButtons[3]) input('interact');
    if (!!pressed[1]!==!!priorButtons[1]) input('drink',{kind:'red',phase:pressed[1]?'press':'release'});
    priorDirections=directions;priorButtons=pressed;
    requestAnimationFrame(pollController);
  }
  if (globalThis.navigator?.getGamepads) requestAnimationFrame(pollController);
  setInterval(place, 250); window.addEventListener('resize', place); place();
})();
