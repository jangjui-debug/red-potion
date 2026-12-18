// v0.39 환경 픽셀 그림. 기준점은 에셋 결과.md의 원본 픽셀 좌표.
window.PIXEL_ENV = (() => {
  'use strict';
  const sprites = {};
  const loads = [];
  function add(key, ax, ay) {
    const image = new Image();
    loads.push(new Promise(resolve => {
      image.onload = () => { sprites[key] = { image, ax, ay }; resolve(); };
      image.onerror = () => { console.warn('환경 그림을 불러오지 못했습니다:', key); resolve(); };
    }));
    image.src = 'art/px/' + key + '.png';
  }
  function addGroup(group, anchors) {
    for (const [name, [ax, ay]] of Object.entries(anchors)) add(group + '/' + name, ax, ay);
  }
  for (const name of 'grass grass_dark flowers dirt water sand cobble plaza ash orcland cave_floor tower_floor fort_floor crypt_floor wnorth_floor wwest_floor weast_floor wsouth_floor sand_floor jungle_floor approach forest_edge rock_edge outer_shade outer_fog far_fog'.split(' ')) {
    for (let frame = 0; frame < 3; frame++) add('tiles/' + name + '_' + frame, 32, 16);
  }
  // Rows follow tools/draw-v049-tiles.py. Columns are 8 variants, 8 edge masks and 4 corners.
  const fieldKinds = ('grass grass_dark flowers dirt road ash orcland sand water cobble plaza ' +
    'clover moss_grass short_grass leaf_litter gravel_grass wheel_ruts gravel_road dry_mud wet_mud stepping ' +
    'ash_cracks ash_stubble bone_dust moss_flags mist_moss red_cracks footprint_mud trampled scorched scree ' +
    'wet_sand reed_mud meadow_detail grave_detail orc_detail puddle_detail water_glint').split(' ');
  const fieldRows = new Map(fieldKinds.map((kind, row) => [kind, row * 32]));
  add('field_tiles', 32, 16);
  add('lava_tiles', 32, 16);   // v2.18 화산 용암 웅덩이(코덱스, 물 줄과 같은 20칸 배치)

  // v2.19 다시 칠한 줄: 타일 시트의 몇 줄을 밝기 그대로 다른 5색으로 칠해 새 바닥으로 쓴다(새 그림 파일 없이 불러올 때 만든다).
  //   ice: 흙길 줄 → 얼음길, snow: 모래·젖은 모래·흙 줄 → 무늬 있는 눈밭.
  const RECOLOR = {
    ice: { bases: ['wheel_ruts', 'road', 'gravel_road', 'dry_mud', 'cobble'], ramp: [[118, 142, 164], [150, 176, 196], [180, 202, 218], [206, 224, 236], [236, 245, 250]] },
    trail: { bases: ['wheel_ruts', 'gravel_road', 'road'], ramp: [[100, 88, 76], [122, 108, 92], [142, 126, 106], [162, 146, 122], [184, 168, 142]] },   // v2.19 협곡 길: 모래보다 어두운 잿빛 갈색
    snow: { bases: ['sand', 'wet_sand', 'dirt', 'short_grass'], ramp: [[176, 188, 200], [198, 208, 218], [216, 224, 232], [232, 238, 244], [247, 250, 252]] },
  };
  const recolored = {};
  function buildRecolor(set) {
    const atlas = sprites.field_tiles, spec = RECOLOR[set];
    if (!atlas || !spec) return null;
    try {
      const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 32 * spec.bases.length;
      const g = cv.getContext('2d');
      spec.bases.forEach((kind, i) => g.drawImage(atlas.image, 0, fieldRows.get(kind), 1280, 32, 0, i * 32, 1280, 32));
      const img = g.getImageData(0, 0, cv.width, cv.height), d = img.data, ramp = spec.ramp;
      for (let r = 0; r < spec.bases.length; r++) {   // 줄마다 따로 밝기 폭을 잡아 무늬가 살게
        let lo = 255, hi = 0;
        const a = r * 32 * 1280 * 4, b = a + 32 * 1280 * 4;
        for (let k = a; k < b; k += 4) if (d[k + 3]) { const l = .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]; lo = Math.min(lo, l); hi = Math.max(hi, l); }
        for (let k = a; k < b; k += 4) {
          if (!d[k + 3]) continue;
          const l = (.3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2] - lo) / Math.max(1, hi - lo);
          const c = ramp[Math.min(ramp.length - 1, Math.floor(l * ramp.length))];
          d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
        }
      }
      g.putImageData(img, 0, 0);
      return cv;
    } catch (e) { return null; }   // 그림을 읽을 수 없는 환경이면 원래 줄을 쓴다
  }
  function fieldTile(ctx, kind, column, x, y) {
    const cut = kind.indexOf(':');
    if (cut > 0) {
      const set = kind.slice(0, cut), base = kind.slice(cut + 1);
      if (recolored[set] === undefined && sprites.field_tiles) recolored[set] = buildRecolor(set) || false;
      const row = RECOLOR[set]?.bases.indexOf(base);
      if (recolored[set] && row >= 0) { ctx.drawImage(recolored[set], column * 64, row * 32, 64, 32, x - 32, y - 16, 64, 32); return true; }
      kind = base;
    }
    const lava = kind === 'lava', atlas = lava ? sprites.lava_tiles : sprites.field_tiles;
    const row = lava ? 0 : fieldRows.get(kind);
    if (!atlas || row === undefined) return false;
    ctx.drawImage(atlas.image, column * 64, row, 64, 32, x - 32, y - 16, 64, 32);
    return true;
  }
  // v2.34p 공성 특수병 소품(ComfyUI): 기준점은 발밑 가운데
  addGroup('siege', { ram: [24, 37], catapult: [24, 41], banner: [10, 46], ladder: [10, 47], mound: [20, 27] });
  addGroup('props', {
    broadleaf: [42, 82],
    pine: [42, 82],
    dead_tree: [42, 82],
    // 같은 나무의 변형(2026-12-04): 자리마다 섞어 쓴다. 고르는 곳은 game.js 의 propVariant.
    broadleaf_v1: [42, 82], broadleaf_v2: [42, 82], broadleaf_v3: [42, 82],
    // 숲에 섞는 다른 나무 종류(2026-12-05).
    birch: [42, 84], birch_v1: [42, 84], poplar: [42, 84],
    pine_v1: [42, 82], pine_v2: [42, 82], pine_v3: [42, 82],
    dead_tree_v1: [42, 82],
    rock_0: [25, 26],
    rock_1: [25, 26],
    rock_2: [25, 26],
    bush_0: [22, 40],
    bush_1: [22, 40],
    flower_0: [22, 40],
    flower_1: [22, 40],
    reeds: [22, 40],
    grave_0: [25, 49],
    grave_1: [25, 49],
    grave_2: [25, 49],
    orc_palisade: [38, 53],
    orc_skull_banner: [25, 72],
    torch: [17, 50],
    bone_heap: [56, 94],
    spear_heap: [56, 94],
    iron_fence: [56, 94],
    hide_tent: [56, 94],
    campfire: [56, 94],
    grave_arch: [56, 94],
    old_oak: [56, 94],
    ridge: [56, 94],
    stairs_up: [32, 43],
    stairs_down: [32, 43],
    boss_sigil_cave: [128, 64],
    boss_sigil_tower: [128, 64],
    boss_sigil_fort: [128, 64],
    boss_sigil_crypt: [128, 64],
  });
  for (const key of ['cave', 'lookout', 'den', 'watch', 'mine', 'fort', 'crypt', 'spire']) {
    add('entrances/' + key, 104, 222);
  }
  // Optional v0.57 sheets load on first use. A missing sheet falls back independently.
  const optional = new Map();
  const mazeArt={
    common:'chest_0 chest_1 chest_potion_0 chest_potion_1 brazier_0 brazier_1 brazier_flame gate_bars_nw gate_bars_ne peek_grate_nw peek_grate_ne bolt_door_0 bolt_door_1 bolt_gate3_0 bolt_gate3_1 oil_jar cracked_pillar_0 cracked_pillar_1 herb_red',
    cave:'loot_pile prop_beam bomb_barrel crack_wall_nw crack_wall_ne crack_rubble',
    lookout:'rock_stock rope_coil rag_flag barricade', den:'nest claw_rock gnawed_bones paw_trail',
    watch:'fallen_pillar vine_rubble old_shield floor_hole_0 floor_hole_1',
    mine:'rail_ne rail_nw mine_cart ore_pile support_arch lantern_post',
    fort:'weapon_rack war_drum trophy_pole lever_0 lever_1 chain_nw chain_ne',
    crypt:'coffin_0 coffin_1 candle_stand broken_statue rune_stand_0 rune_stand_1 seal_door_nw seal_door_ne seal_door_open_nw seal_door_open_ne',
    spire:'knight_banner armor_stand ward_pillar_0 ward_pillar_1 glass_light'
  };
  for (const [group,names] of Object.entries(mazeArt)) for (const name of names.split(' ')) {
    let anchor=[32,52];
    if (/^(bolt_door|cracked_pillar|prop_beam|nest$|fallen_pillar|mine_cart|support_arch|war_drum|coffin|ward_pillar)/.test(name)) anchor=[48,80];
    if (/^(gate_bars|peek_grate|crack_wall|seal_door)/.test(name)) anchor=[name.endsWith('_ne')?31:32,58];
    if (/^(rail_|chain_|paw_trail|glass_light|floor_hole)/.test(name)) anchor=[32,16];
    if (name==='brazier_flame') anchor=[12,21];
    if (name.startsWith('bolt_gate3')) anchor=[56,90];
    optional.set('maze/'+group+'/'+name,anchor);
  }
  for (let lv=1; lv<=5; lv++) optional.set('town/grand_well_lv'+lv,[80,122]);
  for (const [name, ax, ay] of [
    ['potion_shop_sw',101,184], ['blacksmith_sw',107,196], ['guard_hq_sw',108,184],
    ['alchemy_lab_se',108,184], ['adventurer_guild_se',108,184], ['personal_vault_se',107,194],
    ['adventurer_inn_se',107,190], ['potion_stall_sw',127,187], ['grand_depot_9_big',144,238]
  ]) optional.set('town/'+name,[ax,ay]);
  optional.set('town/grand_depot_9',[112,170]);
  optional.set('castle/inner_arch',[64,88]);
  optional.set('castle/inner_wall_ne',[31,82]);
  optional.set('castle/inner_wall_nw',[32,82]);
  for (const side of ['east','south','west','north']) optional.set('castle/inner_gate_'+side,[72,124]);
  optional.set('castle/inner_wall_ne',[31,82]);
  optional.set('castle/inner_wall_nw',[32,82]);
  optional.set('castle/inner_brazier_pillar_lit',[32,62]);
  // v2.08a 성 방어 포대 타워 선택 그림 등록 (파일이 아직 없을 때는 코드 도트로 폴백하며, 추후 PNG 추가 시 자동 사용)
  for (const tier of ['t1', 't2', 't3']) {
    optional.set('castle/tower_magic_' + tier, [32, 66]);
    optional.set('castle/tower_bolt_' + tier, [32, 66]);
  }
  // 특화 시설 5종 본체(코덱스 그림). 없으면 코드 도트로 그린다.
  for (const kind of ['ballista','saw','catapult','oil','herb']) for (const tier of ['', '_t2', '_t3']) optional.set('castle/fac_' + kind + tier, [32, 52]);
  for (const tier of [2, 3]) for (const f of [0, 1]) optional.set('castle/grade_flag_t' + tier + '_' + f, [16, 47]);
  optional.set('town/east_well_tap',[32,52]);
  // Include optional plaza tiles in the initial ground-cache refresh.
  for (let i=0; i<3; i++) optional.set('tiles/redspring_sanctum_'+i,[32,16]);
  const requested = new Set(), retryAt = new Map();
  const wellArt = /^town\/(?:well_lv[1-5]|pumper_[0-3]|depot_(?:orange_)?[6-9])$/;
  const fallback = new Map();
  function homeArt(key, anchor, base) {
    optional.set(key,anchor);
    fallback.set(key,base);
  }
  for (const act of ['idle','work','talk']) homeArt('npc/dwarf_smith_'+act,[32,60],'npc/smith_'+act);
  for (const act of ['idle','walk']) {
    homeArt('npc/dwarf_villager_m_'+act,[32,60],'npc/coachman_idle');
    homeArt('npc/dwarf_villager_f_'+act,[32,60],'npc/merchant_idle');
  }
  homeArt('town/dwarf_forge',[108,184],'town/blacksmith_lv1');
  homeArt('town/dwarf_house',[90,148],'props/hide_tent');
  homeArt('town/dwarf_depot_stall',[64,80],'town/stall_lv1');
  homeArt('props/dwarf_gate_arch',[64,116],'maze/mine/support_arch');
  for (const act of ['idle','work','talk']) homeArt('npc/orc_elder_'+act,[32,60],'npc/smith_'+act);
  for (const act of ['idle','walk']) {
    homeArt('npc/orc_villager_m_'+act,[32,60],'npc/coachman_idle');
    homeArt('npc/orc_villager_f_'+act,[32,60],'npc/merchant_idle');
  }
  homeArt('props/orc_supply_cart',[64, 104],'town/cart_lv1');
  homeArt('props/orc_supply_cart_wreck',[64, 104],'maze/mine/mine_cart');
  homeArt('town/waste_camp_tent',[96, 180],'town/orc_hearth_hall');
  homeArt('props/waste_smelter_mouth',[96, 194],'props/orc_iron_gate');
  homeArt('props/waste_war_banner',[48, 120],'props/orc_skull_banner');
  homeArt('props/waste_anvil_pillar',[48, 104],'maze/fort/trophy_pole');
  homeArt('town/orc_hearth_hall',[108,184],'town/blacksmith_lv1');
  homeArt('town/orc_brew_rack',[64,80],'town/stall_lv1');
  homeArt('props/orc_iron_gate',[64,116],'props/orc_palisade');
  for (const act of ['idle','work','talk']) homeArt('npc/beast_hunter_'+act,[32,60],'npc/captain_'+act);
  for (const act of ['idle','walk']) {
    homeArt('npc/beast_villager_m_'+act,[32,60],'npc/coachman_idle');
    homeArt('npc/beast_villager_f_'+act,[32,60],'npc/merchant_idle');
  }
  homeArt('town/beast_chieftain_tent',[108,180],'props/hide_tent');
  homeArt('town/beast_yurt',[88,142],'props/hide_tent');
  homeArt('town/beast_herb_stall',[64,80],'town/stall_lv1');
  homeArt('props/beast_totem_gate',[64,116],'props/orc_palisade');
  for (const act of ['idle','work','talk']) homeArt('npc/scale_elder_'+act,[32,60],'npc/alchemist_'+act);
  for (const act of ['idle','walk']) {
    homeArt('npc/scale_villager_m_'+act,[32,60],'npc/coachman_idle');
    homeArt('npc/scale_villager_f_'+act,[32,60],'npc/merchant_idle');
  }
  homeArt('town/scale_stilt_hall',[108,184],'town/alchemy_workshop_lv1');
  homeArt('town/scale_lotus_stall',[64,80],'town/stall_lv1');
  homeArt('props/scale_water_gate',[64,116],'maze/mine/support_arch');
  homeArt('town/scale_reed_hut',[88,144],'props/hide_tent');
  homeArt('props/marsh_reed_post',[32,82],'props/reeds');
  for (const act of ['idle','work','talk']) homeArt('npc/elf_warden_'+act,[32,60],'npc/alchemist_'+act);
  for (const act of ['idle','walk']) {
    homeArt('npc/elf_villager_m_'+act,[32,60],'npc/coachman_idle');
    homeArt('npc/elf_villager_f_'+act,[32,60],'npc/merchant_idle');
  }
  homeArt('town/elf_pine_sanctum',[108,184],'town/alchemy_workshop_lv1');
  homeArt('town/elf_warm_stall',[64,80],'town/stall_lv1');
  homeArt('props/elf_frost_arch',[64,116],'maze/mine/support_arch');
  homeArt('town/elf_bough_house',[88,144],'props/hide_tent');
  homeArt('props/frost_pine_post',[32,82],'maze/mine/lantern_post');
  homeArt('props/wind_trail_post',[32,82],'props/torch');
  for (let i=0;i<3;i++) for (const [kind,base] of [['swamp_mud','grass_dark'],['plank_road','dirt'],['swamp_reed_edge','water'],['snow','ash'],['ice_road','dirt'],['snow_forest_edge','forest_edge']])
    homeArt('tiles/'+kind+'_'+i,[32,16],'tiles/'+base+'_'+i);
  for (let i=0;i<2;i++) {
    homeArt('props/swamp_willow_'+i,[48,90],'props/old_oak');
    homeArt('props/swamp_mud_vent_'+i,[32,28],'maze/watch/floor_hole_0');
    homeArt('props/snow_pine_'+i,[42,84],'props/pine');
    homeArt('props/taiga_ice_rock_'+i,[32,48],'props/rock_1');
  }
  homeArt('props/taiga_warm_pot_frozen',[48,78],'maze/common/brazier_0');
  homeArt('props/taiga_warm_pot_lit',[48,78],'maze/common/brazier_1');
  homeArt('props/taiga_frostroot_mouth',[96,168],'props/elf_frost_arch');
  homeArt('props/swamp_purify_pot_sealed',[48,78],'maze/common/oil_jar');
  homeArt('props/swamp_purify_pot_lit',[48,78],'maze/common/brazier_1');
  homeArt('props/swamp_sunken_mouth',[96,168],'props/scale_water_gate');
  homeArt('props/swamp_sluice_pillar',[48,96],'maze/watch/fallen_pillar');
  homeArt('props/taiga_moon_pillar',[48,96],'maze/spire/ward_pillar_0');
  // 살림꾼 전용 대화 시트가 없으면 같은 역할의 기존 손짓 시트를 쓴다.
  for (const race of ['dwarf','orc','beast','scale','elf']) {
    for (const [sex,base] of [['m','coachman'],['f','merchant']]) {
      homeArt('npc/'+race+'_villager_'+sex+'_talk',[32,60],'npc/'+base+'_talk');
    }
  }
  // v2.40a 새 화풍 들판 소품(나무·덤불·꽃·바위): 새 화풍이 켜져 있고 새 그림이 있으면 그것을 쓴다(tools/astra_props_build.py).
  //   옛 그림보다 2~3배 커서 기준점과 화면 걸러내기 상자(hw·topH)를 그림마다 따로 갖는다.
  const astraMeta = window.PROPS_ASTRA || {}, astraProps = {};
  let astraPropsOn = false;
  try { astraPropsOn = Number(localStorage.getItem('rp_astra_knight')) > 0; } catch (_) {}
  const astraName = key => key.startsWith('props/') ? key.slice(6) : key;
  function astraProp(key) {
    if (!astraPropsOn || typeof key !== 'string') return null;
    const name = astraName(key), m = astraMeta[name];   // v2.40b 'props/' 밖의 그림(거점 건물)은 온 이름 그대로 찾는다
    if (!m) return null;
    let s = astraProps[name];
    if (!s) {
      s = astraProps[name] = { image: new Image(), ax: m[0], ay: m[1], hw: m[2], topH: m[3], ready: false, astra: true };
      s.image.onload = () => { s.ready = true; };
      s.image.src = 'art/px/props_astra/' + name.replace('/', '__') + '.png';
    }
    return s.ready ? s : null;
  }
  const warmAstraProps = () => { if (astraPropsOn) for (const name of Object.keys(astraMeta)) astraProp(name.includes('/') ? name : 'props/' + name); };   // 26장 0.8MB: 켜져 있으면 미리 불러 둔다(나무가 옛 그림에서 새 그림으로 바뀌어 보이지 않게)
  warmAstraProps();
  function lookup(key) {
    const own = astraProp(key);
    if (own) return own;
    if (sprites[key] || !optional.has(key) || requested.has(key)) return sprites[key] || (fallback.has(key) && lookup(fallback.get(key)));
    const retry=retryAt.get(key);
    if (retry && Date.now()<retry) return;
    requested.add(key);
    const [ax,ay]=optional.get(key), image=new Image();
    const ready=new Promise(resolve=>{
      image.onload=()=>{
        const small=key.startsWith('town/well_lv') || key.startsWith('town/pumper_');
        sprites[key]={image,ax:small ? image.naturalWidth/2 : ax,ay};
        retryAt.delete(key); resolve();
      };
      image.onerror=()=>{
        if (wellArt.test(key)) {
          requested.delete(key); retryAt.set(key,Date.now()+30000);
        }
        resolve();
      };
    });
    if (!retry) loads.push(ready);
    image.src='art/px/'+key+'.png'+(retry ? '?v='+retry : '');
    return sprites[key] || (fallback.has(key) && lookup(fallback.get(key)));
  }
  // v0.69: 마을 건물·훈련장 그림은 처음 볼 때 임시 그림이 보이지 않게 미리 불러 둔다.
  for (let i=0; i<3; i++) lookup('tiles/redspring_sanctum_'+i);
  const preloadTown = () => { for (const key of optional.keys()) if (key.startsWith('town/') || key.startsWith('castle/')) lookup(key); };
  if (typeof setTimeout === 'function') setTimeout(preloadTown, 0);
  const materials = ['', 'lv1_stake/', 'lv2_log/', '', 'lv4_fort/', 'lv5_iron/'];
  const levelAnchors = {'lv4_fort/': 24, 'lv5_iron/': 40};   // 성벽 조각이 위로 커진 픽셀(성문·망루는 2배 = 48·96 아님 → 아래 표)
  const castleAnchors = {
    wall_nw: [32, 58], wall_ne: [31, 58], corner_turret: [47, 86],
    gate_east: [70, 100], gate_south: [73, 100], gate_north: [70, 100], gate_west: [73, 100],
    artillery_platform: [38, 35],
  };
  for (const [name, anchor] of Object.entries(castleAnchors)) {
    const states = /^(wall|gate)_/.test(name) ? ['', '_damage1', '_damage2', '_damage3'] : [''];
    for (const state of states) {
      add('castle/' + name + state, ...anchor);
      // v2 두툼한 성벽(Claude): 단계마다 캔버스가 위로 커지므로 기준점도 단계별(작업_픽셀_성벽두툼/기준점.md).
      for (const folder of materials.filter(Boolean)) {
        const grow = levelAnchors[folder] || 0, kind = name.startsWith('wall_') ? 'wall' : name.startsWith('gate_') ? 'gate' : name;
        const base = {wall: [32, 58], gate: [72, 100], corner_turret: [48, 86]}[kind];
        const add2 = kind === 'wall' ? grow : (grow === 40 ? 48 : grow);
        optional.set('castle/' + folder + name + state, base ? [base[0], base[1] + add2] : anchor);
      }
    }
  }
  function castleKey(level, name) {
    const key = 'castle/' + (materials[level] || '') + name;
    return lookup(key) ? key : 'castle/' + name;
  }
  // Sample the top pixel above the wall's anchor once per loaded material.
  function wallHeight(key, fallback) {
    const sprite = lookup(key);
    if (!sprite) return fallback;
    if (sprite.wallHeight != null) return sprite.wallHeight;
    const {image, ay} = sprite;
    sprite.wallHeight = fallback;
    try {
      const strip = document.createElement('canvas');
      strip.width = image.width; strip.height = ay;
      const ctx = strip.getContext('2d', {willReadFrequently: true});
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, image.width, ay).data;
      for (let i = 3; i < data.length; i+=4) if (data[i] > 127) {
        sprite.wallHeight = ay - Math.floor(i/(4*image.width)); break;
      }
    } catch (_) { /* Local-file canvas readback can be restricted. */ }
    return sprite.wallHeight;
  }
  for (const stage of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 'damaged', 'ruined']) {
    if (!(stage>5)) optional.set('town/vault_' + stage, [140, 184]);
    optional.set('town/depot_' + stage, [180, 236]);
    if (stage > 0) optional.set('town/depot_orange_' + stage, [180, 236]);
  }
  for (const name of ['dummy_melee', 'dummy_target', 'training_sign', 'weapon_rack'])
    optional.set('town/' + name, [32, 60]);
  optional.set('town/training_fence', [32, 44]);
  optional.set('town/vault_sparkle', [8, 8]);
  for (let lv=1; lv<=5; lv++) optional.set('town/well_lv'+lv,[60,100]);   // Claude: 120×116 그림, 받침 가운데
  for (let frame=0; frame<4; frame++) optional.set('town/pumper_'+frame,[28,71]);   // Claude: 56×72 그림, 발바닥
  optional.set('town/depot_glow', [12, 12]);
  add('castle/scaffold', 52, 72);
  add('town/town_ruins', 88, 76);
  addGroup('town', {
    potion_shop_lv1: [108, 184],
    potion_shop_lv2: [108, 184],
    potion_shop_lv3: [108, 184],
    alchemy_workshop_lv1: [108, 184],
    alchemy_workshop_lv2: [108, 184],
    alchemy_workshop_lv3: [108, 184],
    blacksmith_lv1: [108, 184],
    blacksmith_lv2: [108, 184],
    blacksmith_lv3: [108, 184],
    watchtower_lv1: [108, 184],
    watchtower_lv2: [108, 184],
    watchtower_lv3: [108, 184],
    fountain_lv1: [64, 73],
    fountain_lv2: [64, 73],
    fountain_lv3: [64, 73],
    stall_lv1: [64, 80],
    stall_lv2: [64, 80],
    stall_lv3: [64, 80],
    cart_lv1: [61, 78],
    cart_lv2: [61, 78],
    cart_lv3: [61, 78],
    notice_board_lv1: [64, 83],
    notice_board_lv2: [64, 83],
    notice_board_lv3: [64, 83],
    adventurer_guild: [108, 184],
    potion_depot_0: [140, 184],
    potion_depot_25: [140, 184],
    potion_depot_50: [140, 184],
    potion_depot_75: [140, 184],
    potion_depot_100: [140, 184],
    potion_depot_damaged: [140, 184],
    potion_depot_ruined: [140, 184],
    regional_tower_1_closed: [140, 400],
    regional_tower_1_open: [140, 400],
    regional_tower_2_closed: [140, 400],
    regional_tower_2_open: [140, 400],
    decor_streetlamp: [44, 75],
    decor_supplies: [44, 75],
    decor_flowerbed: [44, 75],
    decor_fence: [44, 75],
    decor_tree: [44, 75],
    decor_banner: [44, 75],
    decor_bench: [44, 75],
  });
  // v0.51 NPC 6명 × 대기 8장·일하기 8장·말 걸 때 6장 (작업_픽셀_NPC2)
  addGroup('npc', {
    alchemist_idle: [32, 60],
    alchemist_work: [32, 60],
    alchemist_talk: [32, 60],
    captain_idle: [32, 60],
    captain_work: [32, 60],
    captain_talk: [32, 60],
    merchant_idle: [32, 60],
    merchant_work: [32, 60],
    merchant_talk: [32, 60],
    smith_idle: [32, 60],
    smith_work: [32, 60],
    smith_talk: [32, 60],
    coachman_idle: [32, 60],
    coachman_work: [32, 60],
    coachman_talk: [32, 60],
    guildmaster_idle: [32, 60],
    guildmaster_work: [32, 60],
    guildmaster_talk: [32, 60],
  });
  // v2.06c 구출 주민 전투 동작: 공격 8장(임팩트 3)·맞기 2장·쓰러짐 6장 (작업_픽셀_여성_주민동작)
  addGroup('npc', Object.fromEntries(['alchemist','captain','merchant','smith','coachman','guildmaster']
    .flatMap(n=>['atk','hit','die'].map(a=>[n+'_'+a,[32,60]]))));
  // v2.04 거점 전용 그림 1묶음(작업_픽셀_거점그림_1묶음). 파일이 없으면 옛 임시 그림을 쓴다.
  for (const [key,anchor,base,states] of [
    ['stronghold/gob_tent',[56,94],'props/hide_tent',['0','ruined']],
    ['stronghold/orc_bunk',[56,94],'props/hide_tent',['0','ruined']],
    ['stronghold/und_crypt_hut',[56,94],'props/grave_1',['0','ruined']],
    ['stronghold/bst_burrow',[56,94],'props/hide_tent',['0','ruined']],
    ['stronghold/gob_boss_pavilion',[90,148],'town/beast_chieftain_tent',['0','full','ruined']],
    ['stronghold/und_mausoleum',[96,156],'props/grave_arch',['0','full','ruined']],
    ['stronghold/bst_alpha_den',[96,150],'props/beast_totem_gate',['0','full','ruined']],
    ['stronghold/orc_war_hall',[96,154],'town/orc_hearth_hall',['0','full','ruined']],
    ['stronghold/gob_scrap_fence',[48,64],'town/training_fence',['0','ruined']],
    ['stronghold/orc_spike_wall',[48,68],'props/orc_palisade',['0','ruined']],
    ['stronghold/bst_thorn_hedge',[48,64],'props/rock_0',['0','ruined']],
    ['stronghold/und_soul_brazier',[56,94],'props/bone_heap',['0','full','ruined']],
    ['castle/post_barricade',[56,76],'maze/lookout/barricade',['0','damaged','ruined']],
    ['castle/post_tar',[56,44],'maze/common/oil_jar',['0','dry']],
    ['castle/post_watchpost',[56,124],'castle/artillery_platform',['0','ruined']],
    ['maze/den/brood_nest',[56,90],'maze/den/nest',['0','1','2']],
  ]) for (const st of states) homeArt(key+'_'+st,anchor,base);
  for (const st of ['0','ring','stun']) optional.set('town/sanctum_bell_arch_'+st,[80,138]);
  // 2묶음: 거점 망루(옛 그림 없음 → 파일이 없으면 그리지 않는다)와 성문 봉화대·경보 종.
  for (const [key,anchor] of [['stronghold/gob_watchtower',[56,118]],['stronghold/orc_watchtower',[56,120]],['stronghold/und_bell_tower',[56,120]],['stronghold/bst_howl_rock',[56,114]]])
    for (const st of ['0','full','ruined']) optional.set(key+'_'+st,anchor);
  for (const st of ['0','lit','used']) optional.set('castle/signal_beacon_'+st,[48,98]);
  // 3묶음: 굴 광장 기둥·충원 아치, 미로 보물 상자, 거점 정복 상자.
  for (const [art,pillar,arch] of [['mine','maze/mine/support_arch','maze/mine/support_arch'],['crypt','maze/common/cracked_pillar_0','maze/crypt/broken_statue'],['den','maze/den/claw_rock','maze/den/claw_rock']]) {
    homeArt('maze/'+art+'/plaza_pillar',[64,112],pillar);
    for (const st of ['0','warn']) homeArt('maze/'+art+'/spawn_arch_'+st,[64,108],arch);
  }
  for (const [st,base] of [['0','chest_0'],['1','chest_0'],['2','chest_1']]) homeArt('maze/common/vault_chest_'+st,[48,78],'maze/common/'+base);
  for (const st of ['0','1']) homeArt('stronghold/conquest_chest_'+st,[32,52],'props/in_donation_chest');
  for (const st of ['0','ring']) optional.set('castle/alarm_bell_'+st,[32,80]);
  // 다른 종족 고향 주민 15명의 전투 동작(작업_픽셀_종족주민). 그림이 없으면 임시 움찔·쓰러짐 연출을 쓴다.
  for (const n of ['beast_hunter','orc_elder','elf_warden','scale_elder','dwarf_smith',
    ...['beast','orc','elf','scale','dwarf'].flatMap(r=>[r+'_villager_f',r+'_villager_m'])])
    for (const act of ['atk','hit','die']) optional.set('npc/'+n+'_'+act,[32,60]);
  addGroup('dungeon', {
    cave_wall_nw: [32, 58],
    cave_wall_ne: [31, 58],
    cave_ledge_nw: [32, 37],
    cave_ledge_ne: [31, 37],
    tower_wall_nw: [32, 58],
    tower_wall_ne: [31, 58],
    tower_ledge_nw: [32, 37],
    tower_ledge_ne: [31, 37],
    fort_wall_nw: [32, 58],
    fort_wall_ne: [31, 58],
    fort_ledge_nw: [32, 37],
    fort_ledge_ne: [31, 37],
    prison_block: [32,64], prison_block_crack: [32,64], prison_block_moss: [32,64], prison_block_low: [32,28],
    crypt_wall_nw: [32, 58],
    crypt_wall_ne: [31, 58],
    crypt_ledge_nw: [32, 37],
    crypt_ledge_ne: [31, 37],
    ...Object.fromEntries(['wnorth', 'wwest', 'weast', 'wsouth'].flatMap(t => [[t + '_wall_nw', [32, 58]], [t + '_wall_ne', [31, 58]], [t + '_ledge_nw', [32, 37]], [t + '_ledge_ne', [31, 37]]])),   // v2.44e 마왕성 네 날개(코덱스 130)
  });

  const hitMasks=new WeakMap();
  function hit(key,dx,dy) {
    const art=lookup(key);
    if (!art) return false;
    const {image,ax,ay}=art,w=image.naturalWidth,h=image.naturalHeight;
    const x=Math.floor(dx+ax), y=Math.floor(dy+ay);
    if (x<0 || x>=w || y<0 || y>=h) return false;
    if (!hitMasks.has(image)) {
      const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
      const ctx=cv.getContext('2d'); ctx.drawImage(image,0,0);
      try { hitMasks.set(image,ctx.getImageData(0,0,w,h).data); }
      catch { hitMasks.set(image,null); } // Some file:// WebViews deny canvas readback.
    }
    const mask=hitMasks.get(image);
    if (mask) return mask[(y*w+x)*4+3]>0;
    return key==='castle/inner_arch' ? x>=25 && x<=100 && y<=76 :
      Math.abs(dx)/(.48*w)+Math.abs(dy+h*.30)/(.59*h)<1;
  }
  function draw(ctx, key, x, y, alpha = 1, face = 1, frame = null, crop = 0) {
    const sprite = lookup(key);
    if (!sprite) return false;
    const { image, ax, ay } = sprite;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) ctx.scale(-1, 1);
    if (frame !== null) {
      const cell = image.naturalHeight;
      ctx.drawImage(image, frame * cell, 0, cell, cell, -ax, -ay, cell, cell);
    }
    else if (crop) {
      const width = image.naturalWidth - crop * 2, height = image.naturalHeight;
      ctx.drawImage(image, crop, 0, width, height, crop - ax, -ay, width, height);
    } else ctx.drawImage(image, -ax, -ay);
    ctx.restore();
    return true;
  }

  const snowTiles=new WeakMap();
  function tile(ctx, kind, i, j, x, y, frame) {
    const variant = frame ?? Math.min(2, Math.floor(window.ART.hash2(i, j, 397) * 6));
    const key='tiles/'+kind+'_'+variant, sprite=lookup(key);
    if (!sprite) return false;
    let image=sprite.image;
    if (kind==='snow' && !sprites[key]) {
      if (!snowTiles.has(image)) {
        const cv=document.createElement('canvas');
        cv.width=image.naturalWidth;cv.height=image.naturalHeight;
        const g=cv.getContext('2d');g.drawImage(image,0,0);
        g.globalCompositeOperation='source-atop';
        g.fillStyle='rgba(201,220,232,.62)';g.fillRect(0,0,cv.width,cv.height);
        snowTiles.set(image,cv);
      }
      image=snowTiles.get(image);
    }
    ctx.drawImage(image,x-sprite.ax,y-sprite.ay);
    return true;
  }

  const sheets = new Map();
  function sheet(key) {
    if (!sheets.has(key)) {
      const image = new Image();
      sheets.set(key, image);
      image.src = 'art/px/' + key + '.png';
    }
    const image = sheets.get(key);
    return image.naturalWidth ? image : null;
  }

  return { astraProps: on => { if (on !== undefined) { astraPropsOn = !!on; warmAstraProps(); } return astraPropsOn; }, astraBox: key => astraPropsOn && astraMeta[astraName(String(key))] || null, lookup, hit, sheet, draw, tile, fieldTile, castleKey, wallHeight, preciseGateSlope: false, has: key => !!lookup(key), loaded: Promise.all(loads), whenReady: () => Promise.all(loads) };
})();
