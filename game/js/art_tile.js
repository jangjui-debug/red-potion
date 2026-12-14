// v0.23h 사장님 제공 풀밭·흙길 타일 그림(참고이미지/사장님_제공_v0.23/타일_풀밭흙길.jpg) → 바닥 질감 + 장식
// art/tiles/grass*.png·dirt*.png = 256px 이음매 없는 질감, d_*.png = 꽃·돌·풀덤불·클로버 장식 (원본에서 잘라냄)
(function () {
  const T = window.HDTILE = { on: true, ready: false, img: {}, cbs: [],
    deco: { flowW: 4, flowY: 4, flowB: 3, rock: 2, tuft: 5, clover: 3, patch: 2, pebble: 3 },
    wdeco: { lily: 7, rock: 7 },   // v0.23i 사장님 물 타일 그림(타일_물.jpg)에서 연잎·물속 돌
    whenReady(f) { if (T.ready) f(); else T.cbs.push(f); } };
  try { if (localStorage.getItem('rp_hdart') === '0') T.on = false; } catch (e) {}
  const names = ['grass', 'grass2', 'dirt', 'dirt2', 'water', 'f_cobble', 'ash', 'orc', 'forest', 'cw_wallR', 'cw_wallL', 'cw_towerSq', 'cw_gate'];   // v0.24g 사장님 성벽·망루·돌길 그림(성벽_망루_타일.jpg)
  for (const k in T.wdeco) for (let i = 0; i < T.wdeco[k]; i++) names.push('w_' + k + i);
  for (const k in T.deco) for (let i = 0; i < T.deco[k]; i++) names.push('d_' + k + i);
  let left = names.length;
  for (const n of names) {
    const im = new Image();
    im.onload = () => { if (--left === 0) { T.ready = true; for (const f of T.cbs) try { f(); } catch (e) { console.error(e); } T.cbs.length = 0; } };
    im.onerror = () => { T.on = false; };
    im.src = 'art/tiles/' + n + '.png';
    T.img[n] = im;
  }
})();
