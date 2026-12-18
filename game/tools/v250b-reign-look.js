// v2.50b 39부 마왕 차림·통치 중 공성 단추 숨김(소스 검사)
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const gm=readFile(root+'/js/game.js'),ui=readFile(root+'/js/ui.js');
ok(/if \(p\.demonSiege\?\.reign\?\.on\) drawReignMark\(psx, psy, tt\)/.test(gm),'통치 중 내 캐릭터에 왕관·고리');
ok(/function drawReignMark[\s\S]{0,900}#8c52ff[\s\S]{0,600}#ffd166/.test(gm),'자수정 고리 · 금 왕관(빨강 없음)');
ok(/\(G\.siegeState\(\)\.reign\?\.on\?'':'<div class="guild-tools siege-quick siege-wings">'/.test(ui),'날개 단추 숨김');
ok(/if\(G\.siegeState\(\)\.reign\?\.on\)return '';const a=G\.innerAccess/.test(ui) && /if\(G\.siegeState\(\)\.reign\?\.on\)return '';const a=G\.throneAccess/.test(ui),'내성·왕좌 단추 숨김');
ok(/!ds\.throne\?\.firstEver \|\| ds\.reign\?\.on\)return ''/.test(ui),'심연 단 줄 숨김');
print('v250b 통과 · 단언 '+n+'개');
