// 붉은 물약 — 바깥 땅 꾸밈 표(v2.20 game.js에서 옮김). 게임 상태를 읽지 않는 데이터뿐이다.
//   WIDE_THEME: 넓힌 땅 안쪽에 칸마다 뿌리는 소품 [그림, 누적 확률, 폭, 높이], 물가는 shore.
//   FIELD_RIMS: 맵 끝 둘레 바닥·나무·바위.
(() => {
  'use strict';
  // 넓힌 땅 안쪽 꾸밈: [그림, 칸마다 확률(누적), 폭, 높이]. 물가는 shore.
  const WIDE_THEME = {
    plateau: { shore: 'rock_0', items: [['pine', .008, 42, 82], ['dead_tree', .016, 42, 82], ['rock_1', .05, 26, 26], ['rock_2', .07, 26, 26], ['bush_1', .1, 24, 40]] },
    2: null,
    waste: { shore: 'rock_0', items: [['dead_tree', .014, 42, 82], ['bone_heap', .02, 56, 60], ['rock_0', .055, 26, 26], ['rock_2', .085, 26, 26], ['spear_heap', .09, 56, 60]] },
    taiga: { shore: 'taiga_ice_rock_0', items: [['snow_pine_0', .025, 42, 82], ['snow_pine_1', .05, 42, 82], ['taiga_ice_rock_1', .07, 26, 30], ['dead_tree', .078, 42, 82]] },
    swamp: { shore: 'reeds', items: [['swamp_willow_0', .012, 42, 82], ['swamp_willow_1', .022, 42, 82], ['reeds', .1, 24, 40], ['dead_tree', .108, 42, 82]] },
  };
  WIDE_THEME.steppe = { shore: 'reeds', items: [['broadleaf', .006, 42, 82], ['pine', .009, 42, 82], ['flower_0', .05, 24, 40], ['flower_1', .08, 24, 40], ['bush_0', .11, 24, 40], ['bush_1', .14, 24, 40], ['rock_1', .155, 26, 26]] };
  WIDE_THEME.desert = { shore: 'reeds', items: [['dead_tree', .006, 42, 82], ['bone_heap', .012, 56, 60], ['rock_0', .04, 26, 26], ['rock_2', .065, 26, 26], ['bush_1', .075, 24, 40]] };
  WIDE_THEME.canyon = { shore: 'rock_0', items: [['rock_2', .03, 26, 26], ['rock_0', .055, 26, 26], ['dead_tree', .062, 42, 82], ['bone_heap', .07, 56, 60], ['rock_1', .09, 26, 26]] };
  WIDE_THEME.ice = { shore: 'taiga_ice_rock_0', items: [['taiga_ice_rock_1', .03, 26, 30], ['snow_pine_0', .04, 42, 82], ['taiga_ice_rock_0', .06, 26, 30], ['dead_tree', .066, 42, 82]] };   // v2.19 빙원: 나무 적고 얼음 바위 많이
  WIDE_THEME.skull_strait = { shore: 'taiga_ice_rock_0', items: [['taiga_ice_rock_1', .03, 26, 30], ['bone_heap', .05, 56, 60], ['taiga_ice_rock_0', .075, 26, 30], ['dead_tree', .09, 42, 82]] };   // v2.41u 해골 해협: 얼음 바위·뼈 더미·고사목
  WIDE_THEME.black_tide = { shore: 'reeds', items: [['dead_tree', .03, 42, 82], ['reeds', .08, 24, 40], ['bone_heap', .09, 56, 60], ['rock_1', .11, 26, 26]] };   // v2.41v 검은 파도: 고사목·갈대·뼈 더미·바위
  WIDE_THEME.volcano = { shore: 'rock_0', items: [['rock_2', .03, 26, 26], ['dead_tree', .045, 42, 82], ['rock_0', .07, 26, 26], ['bone_heap', .078, 56, 60], ['rock_1', .1, 26, 26]] };   // v2.17
  WIDE_THEME.jungle = { shore: 'reeds', items: [['broadleaf', .035, 42, 82], ['broadleaf_v2', .055, 42, 82], ['swamp_willow_0', .075, 42, 82], ['old_oak', .09, 42, 82], ['swamp_willow_1', .1, 42, 82], ['bush_0', .15, 24, 40], ['bush_1', .19, 24, 40], ['flower_1', .2, 24, 40], ['reeds', .22, 24, 40]] };   // v2.20 밀림
  WIDE_THEME.saltflat = { shore: 'rock_0', items: [['rock_2', .025, 26, 26], ['bone_heap', .04, 56, 60], ['dead_tree', .05, 42, 82], ['rock_0', .075, 26, 26], ['rock_1', .095, 26, 26]] };   // v2.35d 소금벌: 휑한 염전에 바위·난파 뼈대(새 그림 전 임시)
  WIDE_THEME.skyridge = { shore: 'rock_0', items: [['rock_1', .03, 26, 26], ['pine', .045, 42, 82], ['rock_2', .075, 26, 26], ['bush_0', .105, 24, 40], ['rock_0', .125, 26, 26]] };   // v2.35g 구름마루: 바위·소나무(새 그림 전 임시)
  WIDE_THEME.iron_ridge = { shore: 'rock_0', items: [['rock_2', .025, 26, 26], ['dead_tree', .045, 42, 82], ['rock_0', .07, 26, 26], ['bone_heap', .085, 56, 60], ['rock_1', .105, 26, 26]] };   // v2.41q 철벽령: 검은 바위·고사목·뼈 더미(28부 7.2 밀도 약 11%, 새 소품 그림 전)
  WIDE_THEME.monolith = { shore: 'rock_0', items: [['rock_2', .03, 26, 26], ['rock_0', .06, 26, 26], ['old_oak', .068, 42, 82], ['bush_0', .095, 24, 40], ['rock_1', .12, 26, 26]] };   // v2.35f 거석원: 이끼 바위·고목(새 그림 전 임시)
  WIDE_THEME[2] = WIDE_THEME.plateau;
  // 들판 지역(초원·잿빛 고원·황무지·설림·늪)의 맵 끝(2026-12-05 맵 점검): 맵 밖 빈 면을 그 지역의 땅·나무·바위로 채운다.
  //   안쪽 바닥은 기존 ground 를 그 위에 그대로 덮는다. 맵 밖은 걸을 수 없는 그림뿐이다.
  const FIELD_RIMS={
    steppe:{kind:()=>'grass',flora:['props/broadleaf','props/birch','props/bush_0','props/poplar','props/rock_1','props/broadleaf','props/old_oak','props/bush_1','props/pine','props/rock_0'],low:['props/bush_0','props/bush_1','props/rock_1','props/flower_0'],near:.34,far:.5},
    2:{kind:()=>'ash',flora:['props/pine','props/rock_0','props/dead_tree','props/rock_1','props/pine','props/rock_2','props/snow_pine_0','props/dead_tree'],low:['props/rock_0','props/rock_1','props/rock_2','props/bush_1'],near:.36,far:.5},
    waste:{kind:()=>'orcland',flora:['props/rock_0','props/dead_tree','props/rock_2','props/dead_tree','props/rock_1','props/dead_tree','props/rock_0','props/pine','props/rock_2','props/dead_tree','props/rock_1','props/bone_heap'],low:['props/rock_0','props/rock_1','props/rock_2'],near:.3,far:.42},
    taiga:{kind:()=>'snow',flora:['props/snow_pine_0','props/snow_pine_1','props/pine','props/taiga_ice_rock_0','props/snow_pine_1','props/pine','props/taiga_ice_rock_1','props/dead_tree','props/snow_pine_0','props/rock_1'],low:['props/taiga_ice_rock_0','props/taiga_ice_rock_1','props/rock_1','props/rock_0'],near:.44,far:.52,rim:.42},
    canyon:{kind:()=>'orcland',flora:['props/rock_2','props/rock_0','props/rock_1','props/dead_tree','props/rock_2','props/rock_0','props/bone_heap'],low:['props/rock_0','props/rock_1','props/rock_2'],near:.34,far:.46},
    ice:{kind:()=>'snow',flora:['props/snow_pine_0','props/snow_pine_1','props/pine','props/taiga_ice_rock_0','props/snow_pine_1','props/pine','props/taiga_ice_rock_1','props/dead_tree','props/snow_pine_0','props/rock_1'],low:['props/taiga_ice_rock_0','props/taiga_ice_rock_1','props/rock_1','props/rock_0'],near:.44,far:.52,rim:.42},
    skull_strait:{kind:()=>'snow',flora:['props/snow_pine_0','props/snow_pine_1','props/pine','props/taiga_ice_rock_0','props/snow_pine_1','props/pine','props/taiga_ice_rock_1','props/dead_tree','props/snow_pine_0','props/rock_1'],low:['props/taiga_ice_rock_0','props/taiga_ice_rock_1','props/rock_1','props/rock_0'],near:.44,far:.52,rim:.42},   // v2.41u 빙원과 같은 둘레
    black_tide:{kind:()=>'water',flora:['props/reeds','props/swamp_willow_0','props/reeds','props/swamp_willow_1','props/reeds','props/dead_tree','props/reeds'],low:['props/reeds'],near:.3,far:.22},   // v2.41v 늪과 같은 둘레
    volcano:{kind:()=>'ash',flora:['props/rock_2','props/rock_0','props/dead_tree','props/rock_1','props/rock_2','props/bone_heap'],low:['props/rock_0','props/rock_1','props/rock_2'],near:.34,far:.46},   // v2.17
    jungle:{kind:()=>'grass',flora:['props/broadleaf','props/swamp_willow_0','props/old_oak','props/broadleaf_v1','props/swamp_willow_1','props/broadleaf_v2','props/bush_0','props/old_oak','props/broadleaf_v3','props/bush_1'],low:['props/bush_0','props/bush_1','props/reeds','props/flower_1'],near:.5,far:.6,rim:.5},   // v2.20 짙은 밀림
    skyridge:{kind:()=>'short_grass',flora:['props/rock_1','props/pine','props/rock_2','props/bush_0','props/rock_0'],low:['props/rock_1','props/bush_0'],near:.32,far:.44},   // v2.35g
    iron_ridge:{kind:()=>'ash',flora:['props/rock_2','props/rock_0','props/dead_tree','props/rock_1','props/bone_heap'],low:['props/rock_0','props/rock_1','props/rock_2'],near:.34,far:.46},   // v2.41q
    siege_camp:{kind:()=>'ash',flora:['props/rock_2','props/rock_0','props/dead_tree','props/rock_1'],low:['props/rock_0','props/rock_1','props/rock_2'],near:.34,far:.46},   // v2.41s
    monolith:{kind:()=>'grass_dark',flora:['props/rock_2','props/old_oak','props/rock_0','props/bush_0','props/rock_1'],low:['props/rock_0','props/bush_0'],near:.34,far:.46},   // v2.35f
    saltflat:{kind:()=>'sand',flora:['props/rock_0','props/bone_heap','props/dead_tree','props/rock_2','props/rock_1','props/bone_heap'],low:['props/rock_0','props/rock_1'],near:.28,far:.36},   // v2.35d
    desert:{kind:()=>'sand',flora:['props/rock_0','props/rock_2','props/dead_tree','props/rock_1','props/rock_2','props/bone_heap'],low:['props/rock_0','props/rock_1'],near:.3,far:.4},
    swamp:{kind:()=>'water',flora:['props/reeds','props/swamp_willow_0','props/reeds','props/swamp_willow_1','props/reeds','props/dead_tree','props/reeds'],low:['props/reeds'],near:.3,far:.22}
  };
  window.LAND_THEMES = { WIDE_THEME, FIELD_RIMS };
})();
