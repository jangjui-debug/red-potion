// 붉은 물약 — 자동 사냥 단추와 동선 고르기 창(v2.21). 폰 먼저: 오른쪽 위 단추 하나, 누르면 동선·귀환 기준을 고르고 시작.
(() => {
  'use strict';
  if (window.gfxPreview) return;
  const KEY = 'rp_autohunt';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const saveOpt = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'auto-hunt'; btn.hidden = true; btn.textContent = '🤖 자동 사냥';
  const sheet = document.createElement('div');
  sheet.id = 'auto-hunt-sheet'; sheet.className = 'overlay hidden';
  sheet.innerHTML = '<div class="sheet small rpg-sheet auto-hunt-box"><h2>🤖 자동 사냥</h2><p class="ah-note"></p>' +
    '<h3>목적</h3><div class="ah-aims"></div><p class="ah-small ah-aimhint"></p><h3>동선</h3><div class="ah-routes"></div><h3>빨간 물약이 몇 병 남으면 귀환할까</h3><div class="ah-red"></div>' +
    '<p class="ah-small">사냥만 자동 · 주운 것은 창고에 · 물약 채우고 다시 출발 · 쓰러지면 다시 채비<br>경험치·골드 50% · 강화·파티·장비는 직접</p>' +
    '<div class="ah-act"><button type="button" class="ah-go">시작</button><button type="button" class="ghost ah-close">닫기</button></div></div>';
  const mount = () => { document.body.appendChild(btn); document.body.appendChild(sheet); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  const $ = s => sheet.querySelector(s);
  const actor = () => window.GAME?.S?.world?.localActor;
  let pick = null;
  function open(summaryText) {
    const G = window.GAME, p = actor();
    if (!G || !p) return;
    const opt = load(), routes = G.autoHuntRoutes();
    pick = { aim: DATA.AUTO_HUNT.aims[opt.aim] ? opt.aim : 'xp', route: routes.some(r => r.id === opt.route) ? opt.route : (routes.find(r => r.id === 'sweep') || routes[0]).id, homeRed: opt.homeRed ?? DATA.AUTO_HUNT.homeRed[0] };
    const gop = window.GAME.S?.world?.localActor?.guildHq, open = v => !gop || (gop.ops | 0) >= (v.ops | 0);   // v2.22i 작전실 단계로 목적 열기
    if (!open(DATA.AUTO_HUNT.aims[pick.aim] || {})) pick.aim = 'xp';
    $('.ah-aims').innerHTML = Object.entries(DATA.AUTO_HUNT.aims).map(([k, v]) => '<button type="button" data-aim="' + k + '"' + (open(v) ? '' : ' disabled') + '>' + (open(v) ? v.name : '🔒' + v.name + ' (작전실 ' + v.ops + ')') + '</button>').join('');
    const why = G.autoHuntWhy(p);
    $('.ah-note').textContent = summaryText || why || '';
    $('.ah-note').hidden = !(summaryText || why);
    $('.ah-routes').innerHTML = routes.map(r => '<button type="button" data-route="' + r.id + '"><b>' + r.name + '</b><small>' + r.hint + '</small></button>').join('');
    $('.ah-red').innerHTML = [...DATA.AUTO_HUNT.homeRed].sort((a, b) => a - b).map(n => '<button type="button" data-red="' + n + '">' + n + '병</button>').join('');
    $('.ah-go').disabled = !!why;
    mark();
    sheet.classList.remove('hidden');
  }
  function mark() {
    for (const b of sheet.querySelectorAll('[data-route]')) b.setAttribute('aria-pressed', String(b.dataset.route === pick.route));
    for (const b of sheet.querySelectorAll('[data-red]')) b.setAttribute('aria-pressed', String(+b.dataset.red === pick.homeRed));
    for (const b of sheet.querySelectorAll('[data-aim]')) b.setAttribute('aria-pressed', String(b.dataset.aim === pick.aim));
    const A = DATA.AUTO_HUNT.aims[pick.aim];
    $('.ah-aimhint').textContent = A.hint + (A.cave ? ' (분지에서만, 동선은 무시)' : A.basin ? ' (분지에서만)' : '');
    $('.ah-routes').style.opacity = A.cave ? .45 : 1;
  }
  sheet.addEventListener('click', e => {
    const r = e.target.closest('[data-route]'), red = e.target.closest('[data-red]'), aimB = e.target.closest('[data-aim]');
    if (aimB) { pick.aim = aimB.dataset.aim; mark(); return; }
    if (r) { pick.route = r.dataset.route; mark(); return; }
    if (red) { pick.homeRed = +red.dataset.red; mark(); return; }
    if (e.target.closest('.ah-close') || e.target === sheet) { sheet.classList.add('hidden'); return; }
    if (e.target.closest('.ah-go')) {
      saveOpt(pick);
      if (window.GAME.dispatch({ type: 'autoHunt', op: 'start', route: pick.route, homeRed: pick.homeRed, aim: pick.aim })) sheet.classList.add('hidden');
      else $('.ah-note').textContent = window.GAME.autoHuntWhy(actor()) || '지금은 켤 수 없다', $('.ah-note').hidden = false;
    }
  });
  btn.addEventListener('click', () => {
    const p = actor();
    if (p?.autoHunt?.on) {
      const r = window.GAME.dispatch({ type: 'autoHunt', op: 'stop' });
      if (typeof r === 'string') open('지난 자동 사냥\n' + r);
      return;
    }
    open();
  });
  const phaseName = { hunt: '사냥 중', recall: '귀환 중', town: '채비 중' };
  setInterval(() => {
    const G = window.GAME, p = actor();
    if (!G?.S || !p) { btn.hidden = true; return; }
    const on = !!p.autoHunt?.on, why = on ? '' : G.autoHuntWhy(p);
    const show = on || !why || /야영지/.test(why);
    const q = p.prologue, tutorial = q && (!q.done || q.returnAct != null);
    btn.hidden = !show || !!tutorial || !document.getElementById('select')?.classList.contains('hidden') && !!document.getElementById('select');
    const text = on ? '🤖 ' + (p.dead ? '쓰러짐' : phaseName[p.autoHunt.phase] || '자동') + ' · 끄기' : '🤖 자동 사냥';
    if (btn.textContent !== text) btn.textContent = text;
    btn.classList.toggle('on', on);
  }, 300);
})();
