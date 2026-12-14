// 붉은 물약 — 땅 물체 도트 그림(v2.20 game.js에서 옮김). 작은 캔버스에 그려 두고 2배로 그린다.
//   낙석 기둥(협곡)·쇄빙 수정(빙원)·독포자 꽃(밀림)·백열 분출구(화산). 게임 상태를 읽지 않는 순수 그림 함수뿐이다.
(() => {
  'use strict';
  // v2.19 쇄빙 수정: 청록 얼음 결정 세 갈래(작은 도트 그림, 2배로 그린다). 깨지면 얼음 조각 더미.
  const crystalSprites={};
  function crystalSprite(cracks,flash) {
    const key=cracks+(flash?'f':'');
    if (crystalSprites[key]) return crystalSprites[key];
    const W=16,H=cracks<0?10:28,cv=document.createElement('canvas');cv.width=W;cv.height=H;
    const g=cv.getContext('2d'),px=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    const lite=flash?'#ffffff':'#e6fbff',mid=flash?'#d8fbff':'#9fe3ef',dark='#4fa9c0',line='#24506a',glow='#73edce';
    if (cracks<0) {
      px('rgba(0,0,0,.22)',1,7,14,3);
      for (const [x,y,w,h] of [[1,6,4,3],[5,4,5,5],[10,6,4,3],[7,2,3,3]]) { px(line,x,y,w,h); px(mid,x+1,y+1,w-2,h-2); px(lite,x+1,y+1,1,1); }
      return crystalSprites[key]=cv;
    }
    px('rgba(0,0,0,.22)',1,H-3,14,3);
    const spike=(cx0,top,half)=>{   // 위가 뾰족한 결정 하나
      for (let y=top;y<H-2;y++) {
        const wHalf=Math.min(half,Math.floor((y-top)/2)+0); const x0=cx0-wHalf, x1=cx0+wHalf;
        px(line,x0-1,y,1); px(line,x1+1,y,1); px(mid,x0,y,x1-x0+1); px(lite,x0,y,1); if (x1>x0) px(dark,x1,y,1);
      }
      px(line,cx0,top-1,1);
    };
    spike(4,10,2); spike(11,8,2); spike(8,2,3);
    px(line,2,H-2,12);
    px(glow,8,12,1,6); px(glow,4,16,1,3); px(glow,11,14,1,4);
    if (cracks>0) { px(line,7,6,1,3); px(line,8,9,1,3); px(line,9,12,1,2); px(line,6,14,2,1); }
    return crystalSprites[key]=cv;
  }
  // v2.20 독포자 꽃: 연보라 꽃봉오리 셋에 연두 줄기(16×24 도트를 2배로). 터지면 시든 줄기.
  const bloomSprites={};
  function bloomSprite(cracks,flash) {
    const key=cracks+(flash?'f':'');
    if (bloomSprites[key]) return bloomSprites[key];
    const W=16,H=cracks<0?10:24,cv=document.createElement('canvas');cv.width=W;cv.height=H;
    const g=cv.getContext('2d'),px=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    const petal=flash?'#ffffff':'#cdb6ff',deep='#8a5fd8',line='#3c2a5c',stem='#5fae4a',stemD='#2f6a2c',dot='#f2f7c8';
    px('rgba(0,0,0,.22)',1,H-3,14,3);
    if (cracks<0) { px(stemD,3,4,1,4); px(stemD,8,3,1,5); px(stemD,12,5,1,3); px(stem,2,7,12,1); return bloomSprites[key]=cv; }
    px(stemD,7,10,2,H-12); px(stem,7,10,1,H-12); px(stemD,3,14,1,H-16); px(stemD,12,13,1,H-15);
    px(stem,4,H-6,3,1); px(stem,9,H-7,3,1);
    const bud=(x,y,r)=>{ px(line,x-r-1,y-r,1,2*r+1); px(line,x+r+1,y-r,1,2*r+1); px(line,x-r,y-r-1,2*r+1,1); px(line,x-r,y+r+1,2*r+1,1);
      px(petal,x-r,y-r,2*r+1,2*r+1); px(deep,x+r-1,y,2,r+1); px(dot,x,y,1,1); };
    bud(8,6,3); bud(3,12,2); bud(12,11,2);
    if (cracks>0) { px(line,6,4,1,3); px(line,9,7,2,1); }
    return bloomSprites[key]=cv;
  }
  const pillarSprites={};
  function pillarSprite(cracks,flash) {
    const key=cracks+(flash?'f':'');
    if (pillarSprites[key]) return pillarSprites[key];
    const W=16,H=cracks<0?10:30,cv=document.createElement('canvas');cv.width=W;cv.height=H;
    const g=cv.getContext('2d'),px=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    const lite=flash?'#fffaf0':'#ece3cc',mid=flash?'#f6efdc':'#d5c9ae',dark='#a99c80',line='#5f5647',band='#bfb193';
    if (cracks<0) {   // 무너진 돌무더기
      px('rgba(0,0,0,.25)',1,7,14,3);
      for (const [x,y,w,h] of [[1,5,6,4],[6,3,6,6],[11,6,4,3],[4,1,4,3]]) { px(line,x,y,w,h); px(mid,x+1,y+1,w-2,h-2); px(lite,x+1,y+1,w-3,1); }
      return pillarSprites[key]=cv;
    }
    px('rgba(0,0,0,.25)',1,H-3,14,3);
    // 몸통: 위는 깨진 머리, 아래로 갈수록 살짝 넓다.
    for (let y=2;y<H-1;y++) {
      const inset=y<4?3-y+1:y>H-6?0:1, x0=2+inset, x1=W-2-inset;
      px(line,x0-1,y,1); px(line,x1,y,1);
      px(mid,x0,y,x1-x0); px(lite,x0,y,2); px(dark,x1-2,y,2);
    }
    px(line,4,1,4); px(line,9,2,3); px(line,8,1,1); px(line,1,H-2,14);
    for (const y of [10,18]) { px(band,3,y,10); px(dark,3,y+1,10); }   // 층리 띠
    if (cracks>0) { px(line,7,3,1,4); px(line,8,7,1,3); px(line,7,10,1,3); }
    if (cracks>1) { px(line,10,15,1,3); px(line,9,18,1,3); px(line,10,21,1,4); px(line,5,20,2,1); }
    return pillarSprites[key]=cv;
  }
  // v2.17 화산 백열 열기 분출구. 밟으면 터지고 25초 뒤 다시 찬다.
  const ventSprites={};
  function ventSprite(hot) {   // 작은 도트 분화구(22×11)를 2배로 그린다.
    if (ventSprites[hot]) return ventSprites[hot];
    const W=22,H=11,cv=document.createElement('canvas');cv.width=W;cv.height=H;
    const g=cv.getContext('2d'),row=(y,x0,x1,c)=>{g.fillStyle=c;g.fillRect(x0,y,x1-x0,1);};
    const rim=[[0,7,15],[1,4,18],[2,2,20],[3,1,21],[4,0,22],[5,0,22],[6,0,22],[7,1,21],[8,2,20],[9,4,18],[10,7,15]];
    for (const [y,a,b] of rim) { row(y,a,b,'#1f1e24'); row(y,a+1,b-1,'#3a3842'); }
    for (const [y,a,b] of [[1,6,16],[2,4,18]]) row(y,a,b,'#57545e');   // 윗 테두리 빛
    const core=hot?['#c9a548','#f2d36b','#fff4c8']:['#3f3d45','#55535b','#6c6a72'];
    for (const [y,a,b] of [[3,6,16],[4,5,17],[5,5,17],[6,5,17],[7,6,16]]) row(y,a,b,core[0]);
    for (const [y,a,b] of [[4,7,15],[5,7,15],[6,8,14]]) row(y,a,b,core[1]);
    for (const [y,a,b] of [[5,9,13]]) row(y,a,b,core[2]);
    if (hot) { g.fillStyle='#9ff0e0'; g.fillRect(6,5,1,1); g.fillRect(15,4,1,1); }
    return ventSprites[hot]=cv;
  }
  window.LAND_ART = { crystalSprite, bloomSprite, pillarSprite, ventSprite };
})();
