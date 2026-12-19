#!/usr/bin/env python3
# v2.40a 새 화풍 들판 소품(나무·덤불·꽃·바위 + v2.40b 야영지·묘지 소품): 코덱스 원본 시트(art-source/astra_knight/codex70_nature, codex71_campprops)를 잘라
# game/art/px/props_astra/<이름>.png 과 game/js/art_props_astra_meta.js 를 만든다.
# 사용: python3 tools/astra_props_build.py   (저장소 루트에서)
import os, json
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRCS = os.path.join(ROOT, 'art-source', 'astra_knight')
OLD = os.path.join(ROOT, 'game', 'art', 'px', 'props')
OUT = os.path.join(ROOT, 'game', 'art', 'px', 'props_astra')
KNIGHT = 108   # 게임 화면에서 기사의 선 키(소품 그림 화소 기준)
# 시트 → (가장 큰 조각의 목표 키(기사 키의 배수), 조각 이름들: 왼쪽부터)
SHEETS = {
    'codex70_nature/nature_broadleaf.png': (2.0, ['broadleaf', 'broadleaf_v1', 'broadleaf_v2', 'broadleaf_v3']),
    'codex70_nature/nature_pine.png': (2.3, ['pine', 'pine_v1', 'pine_v2', 'pine_v3']),
    'codex70_nature/nature_trees2.png': (2.4, ['birch', 'birch_v1', 'poplar', 'old_oak']),
    'codex70_nature/nature_dead.png': (1.8, ['dead_tree', 'dead_tree_v1', 'swamp_willow_0', 'swamp_willow_1']),
    'codex70_nature/nature_low.png': (0.62, ['bush_0', 'bush_1', 'reeds', 'rock_0', 'rock_1', 'rock_2']),
    'codex70_nature/nature_flowers.png': (0.24, ['flower_0', 'flower_2', 'flower_1', 'flower_3']),
    # v2.40b 야영지·묘지 소품(코덱스 71). '+' = 앞 조각과 한 그림(돌 아치의 두 기둥)
    'codex71_campprops/camp_a.png': (1.3, ['hide_tent', 'campfire', 'spear_heap', 'bone_heap']),
    'codex71_campprops/camp_b.png': (1.7, ['orc_palisade', 'orc_skull_banner', 'torch', 'iron_fence']),
    'codex71_campprops/camp_c.png': (1.9, ['grave_0', 'grave_1', 'grave_2', 'grave_arch', '+']),
    # v2.40b 고블린 거점 건물(코덱스 72). 이름에 폴더가 있으면 파일 이름은 '/' 를 '__' 로 바꿔 쓴다.
    'codex72_gobhold/gob_pavilion.png': (2.9, ['stronghold/gob_boss_pavilion_0', 'stronghold/gob_boss_pavilion_full', 'stronghold/gob_boss_pavilion_ruined']),
    'codex72_gobhold/gob_tent.png': (1.25, ['stronghold/gob_tent_0', 'stronghold/gob_tent_ruined', 'stronghold/gob_scrap_fence_0', 'stronghold/gob_scrap_fence_ruined']),
    'codex72_gobhold/gob_watchtower.png': (2.7, ['stronghold/gob_watchtower_0', 'stronghold/gob_watchtower_full', 'stronghold/gob_watchtower_ruined']),
    # v2.40c 오크·언데드 거점 건물(코덱스 73)
    'codex73_orcundhold/orc_hall.png': (2.8, ['stronghold/orc_war_hall_0', 'stronghold/orc_war_hall_full', 'stronghold/orc_war_hall_ruined']),
    'codex73_orcundhold/orc_small.png': (1.25, ['stronghold/orc_bunk_0', 'stronghold/orc_bunk_ruined', 'stronghold/orc_spike_wall_0', 'stronghold/orc_spike_wall_ruined']),
    'codex73_orcundhold/orc_tower.png': (2.7, ['stronghold/orc_watchtower_0', 'stronghold/orc_watchtower_full', 'stronghold/orc_watchtower_ruined']),
    'codex73_orcundhold/und_mausoleum.png': (2.8, ['stronghold/und_mausoleum_0', 'stronghold/und_mausoleum_full', 'stronghold/und_mausoleum_ruined']),
    'codex73_orcundhold/und_small.png': (1.2, ['stronghold/und_crypt_hut_0', 'stronghold/und_crypt_hut_ruined', 'stronghold/und_soul_brazier_0', 'stronghold/und_soul_brazier_full', 'stronghold/und_soul_brazier_ruined']),
    'codex73_orcundhold/und_bell.png': (2.7, ['stronghold/und_bell_tower_0', 'stronghold/und_bell_tower_full', 'stronghold/und_bell_tower_ruined']),
    # v2.40d 야수 거점(코덱스 78)
    'codex78_beasthold/bst_den.png': (2.4, ['stronghold/bst_alpha_den_0', 'stronghold/bst_alpha_den_full', 'stronghold/bst_alpha_den_ruined']),
    'codex78_beasthold/bst_small.png': (1.0, ['stronghold/bst_burrow_0', 'stronghold/bst_burrow_ruined', 'stronghold/bst_thorn_hedge_0', 'stronghold/bst_thorn_hedge_ruined']),
    'codex78_beasthold/bst_rock.png': (2.5, ['stronghold/bst_howl_rock_0', 'stronghold/bst_howl_rock_full', 'stronghold/bst_howl_rock_ruined']),
    # v2.40c 던전 입구 8종(코덱스 77)
    'codex77_entrances/ent_a.png': (2.6, ['entrances/cave', 'entrances/crypt']),
    'codex77_entrances/ent_b.png': (2.6, ['entrances/den', 'entrances/fort']),
    'codex77_entrances/ent_c.png': (3.0, ['entrances/lookout', 'entrances/mine']),
    'codex77_entrances/ent_d.png': (3.3, ['entrances/spire', 'entrances/watch']),
    # v2.42c 마왕성 외성 공성 소품(코덱스 124): 철문·포대·사슬기둥·흑철 목책·아군 공성추
    'codex124_siegeprops/siege_gate.png': (4.2, ['siege/outer_gate_0', 'siege/outer_gate_1', 'siege/outer_gate_2']),
    'codex124_siegeprops/siege_turret.png': (1.3, ['siege/demon_turret_0', 'siege/demon_turret_ally', 'siege/demon_turret_ruined', '+']),
    'codex124_siegeprops/siege_chain.png': (2.0, ['siege/chain_pillar_0', 'siege/chain_pillar_ruined', 'siege/iron_palisade_0', 'siege/iron_palisade_ruined']),
    'codex124_siegeprops/siege_ram.png': (1.5, ['siege/siege_ram_0', 'siege/siege_ram_broken']),
    # v2.44b 마왕성 네 날개 기믹(코덱스 129): 부활 비석·마력 도가니·대종 사슬 기둥+떨어진 대종·광폭 먹이통
    'codex129_wingprops/wing_obelisk.png': (1.6, ['wing/bone_obelisk_0', 'wing/bone_obelisk_ruined']),
    'codex129_wingprops/wing_crucible.png': (1.4, ['wing/arcane_crucible_0', 'wing/arcane_crucible_ruined']),
    'codex129_wingprops/wing_bell.png': (2.0, ['wing/hex_bell_pillar_0', 'wing/hex_bell_pillar_ruined', 'wing/fallen_bell']),
    'codex129_wingprops/wing_trough.png': (0.9, ['wing/blight_trough_0', 'wing/blight_trough_ruined']),
    'codex131_innerprops/inner_wheel.png': (1.7, ['inner/twin_seal_wheel_0', 'inner/twin_seal_wheel_resonating', 'inner/twin_seal_wheel_ruined']),   # v2.46b 33부 8-3
    'codex131_innerprops/throne_gate.png': (2.6, ['inner/throne_gate_0', 'inner/throne_gate_open']),
    'codex135_throneprops/throne_seat.png': (2.8, ['throne/abyss_throne_0', 'throne/abyss_throne_core', 'throne/abyss_throne_ruined']),   # v2.47b 35부 8-2
    'codex135_throneprops/rift_arch.png': (1.8, ['throne/rift_arch_0', 'throne/rift_arch_closed']),
    'codex145_trophies/monument.png': (2.6, ['trophy/monument']),   # v2.48q 36부 6절 노획 설비: 부러진 흑요석 왕관 기념비
    'codex145_trophies/abyss_cauldron.png': (1.1, ['trophy/abyss_cauldron_0', 'trophy/abyss_cauldron_boil']),   # 심연 화로 가마솥(평시·끓음)
    'codex145_trophies/ally_turret.png': (1.3, ['trophy/ally_turret_r', 'trophy/ally_turret_l']),   # 노획 흑철 포대(우하향·좌하향)
    'codex196_bossroom_props/bossroom_props.png': (1.7, ['room/boss_gate', 'room/seal_circle', 'room/boss_brazier', 'room/war_banner']),   # v2.54i 중간보스 방 장식
    'codex191_raidprops/forge_props.png': (1.2, ['raid/forge_crucible', 'raid/forge_anvil', 'raid/forge_ingot_stack', 'raid/forge_bellows']),   # v2.54e 레이드 전용 소품
    'codex191_raidprops/caldera_props.png': (1.5, ['raid/caldera_obsidian_spike', 'raid/caldera_cooled_lava', 'raid/caldera_sulfur_vent', 'raid/caldera_ash_bones']),   # v2.54e 레이드 전용 소품
    'codex191_raidprops/altarway_props.png': (1.5, ['raid/altarway_idol', 'raid/altarway_offering_bowl', 'raid/altarway_vine_arch', 'raid/altarway_thorn_cage']),   # v2.54e 레이드 전용 소품
    'codex191_raidprops/guardian_props.png': (1.6, ['raid/guardian_guardian_statue', 'raid/guardian_seal_stone', 'raid/guardian_brazier', 'raid/guardian_broken_pillar']),   # v2.54e 레이드 전용 소품
    'codex188_dgprops1/goblin_props.png': (1.3, ['dg/goblin_loot_pile', 'dg/goblin_powder_keg', 'dg/goblin_totem', 'dg/goblin_cold_fire']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops1/den_props.png': (0.8, ['dg/den_bone_nest', 'dg/den_claw_rock', 'dg/den_fur_bed', 'dg/den_skull_heap']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops1/mine_props.png': (1.4, ['dg/mine_ore_cart', 'dg/mine_timber_prop', 'dg/mine_lantern_post', 'dg/mine_pick_pile']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops1/crypt_props.png': (1.2, ['dg/crypt_sarcophagus', 'dg/crypt_candelabra', 'dg/crypt_fallen_saint', 'dg/crypt_ossuary_shelf']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops1/camp_props.png': (1.5, ['dg/camp_tent_pole', 'dg/camp_war_drum', 'dg/camp_trough', 'dg/camp_skull_pole']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops2/quarry_props.png': (1.6, ['dg/quarry_cut_blocks', 'dg/quarry_crane', 'dg/quarry_chisel_basket', 'dg/quarry_half_statue']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops2/pyramid_props.png': (1.6, ['dg/pyramid_sun_obelisk', 'dg/pyramid_canopic_jars', 'dg/pyramid_gold_coffin', 'dg/pyramid_sphinx_head']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops2/canyon_props.png': (1.5, ['dg/canyon_wind_pillar', 'dg/canyon_rope_post', 'dg/canyon_nest_rock', 'dg/canyon_feather_totem']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops2/salt_props.png': (1.4, ['dg/salt_salt_pillar', 'dg/salt_brine_vat', 'dg/salt_salt_cart', 'dg/salt_salt_shrine']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops2/roots_props.png': (1.2, ['dg/roots_frost_root', 'dg/roots_frost_shroom', 'dg/roots_ice_nest', 'dg/roots_rune_root']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops3/sluice_props.png': (1.3, ['dg/sluice_gate_wheel', 'dg/sluice_valve_pipe', 'dg/sluice_water_jars', 'dg/sluice_drowned_statue']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops3/astral_props.png': (1.5, ['dg/astral_armillary', 'dg/astral_star_tablet', 'dg/astral_telescope', 'dg/astral_crystal_pillar']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops3/citadel_props.png': (1.6, ['dg/citadel_ice_mirror', 'dg/citadel_armor_stand', 'dg/citadel_chandelier_shard', 'dg/citadel_frost_banner']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops3/bastion_props.png': (1.6, ['dg/bastion_gear_wheel', 'dg/bastion_ballista', 'dg/bastion_arrow_barrel', 'dg/bastion_wind_banner']),   # v2.53c 40부 땅별 던전 소품
    'codex188_dgprops3/jungle_props.png': (1.5, ['dg/jungle_stone_head', 'dg/jungle_altar_urn', 'dg/jungle_serpent_pillar', 'dg/jungle_moss_totem']),   # v2.53c 40부 땅별 던전 소품
    'codex127_peddlercart/cart.png': (0.95, ['peddler/cart_0', 'peddler/cart_1', 'peddler/cart_2', 'peddler/cart_brew']),   # v2.43d 행상 물약 수레(빈·반·가득·달이기), 주인 텔레그램 5630 '크게, 퀄 올려'
}
# 기준점을 그림 안 비율로 직접 정하는 것(던전 입구: 문 한가운데 문턱. 옛 그림은 둥근 땅 받침이 있어 비율을 옮기면 건물이 땅에 묻힌다)
ANCHOR_FRAC = {'throne/rift_arch_0': (.5, .93), 'throne/rift_arch_closed': (.5, .93), 'inner/throne_gate_0': (.5, .9), 'inner/throne_gate_open': (.5, .9), 'peddler/cart_0': (.6, .93), 'peddler/cart_1': (.6, .93), 'peddler/cart_2': (.6, .93), 'peddler/cart_brew': (.6, .93), 'siege/outer_gate_0': (.5, .9), 'siege/outer_gate_1': (.5, .9), 'siege/outer_gate_2': (.5, .9), 'siege/siege_ram_0': (.5, .88), 'siege/siege_ram_broken': (.47, .88), 'entrances/cave': (.57, .97), 'entrances/crypt': (.60, .95), 'entrances/den': (.56, .97), 'entrances/fort': (.62, .97), 'entrances/lookout': (.60, .97), 'entrances/mine': (.56, .93), 'entrances/spire': (.56, .98), 'entrances/watch': (.53, .97)}
SCALE = {'trophy/ally_turret_r': .55, 'trophy/ally_turret_l': .55, 'trophy/monument': .85, 'siege/iron_palisade_0': .62, 'siege/iron_palisade_ruined': .62, 'grave_0': .82, 'grave_1': .82, 'grave_2': .82, 'torch': 1.2, 'bone_heap': .62}   # 조각별 손질 배수(코덱스가 요청보다 크게·작게 그린 것)
# 옛 그림의 기준점(art_px.js). 이 이름들은 밑동 가운데가 아니라 옛 그림에서 기준점이 놓인 비율 그대로 새 그림에 옮긴다(울타리처럼 비스듬한 것 때문)
ANCHOR_OLD = {'hide_tent': (56, 94), 'campfire': (56, 94), 'spear_heap': (56, 94), 'bone_heap': (56, 94), 'orc_palisade': (38, 53), 'orc_skull_banner': (25, 72), 'torch': (17, 50), 'iron_fence': (56, 94), 'grave_0': (25, 49), 'grave_1': (25, 49), 'grave_2': (25, 49), 'grave_arch': (56, 94)}
for _n, _a in (('gob_boss_pavilion', (90, 148)), ('gob_tent', (56, 94)), ('gob_scrap_fence', (48, 64)), ('gob_watchtower', (56, 118)),
                ('bst_alpha_den', (96, 150)), ('bst_burrow', (56, 96)), ('bst_thorn_hedge', (48, 66)), ('bst_howl_rock', (56, 118)), ('orc_war_hall', (96, 154)), ('orc_bunk', (56, 94)), ('orc_spike_wall', (48, 68)), ('orc_watchtower', (56, 120)),
                ('und_mausoleum', (96, 156)), ('und_crypt_hut', (56, 94)), ('und_soul_brazier', (56, 94)), ('und_bell_tower', (56, 120))):
    for _s in ('0', 'full', 'ruined'): ANCHOR_OLD['stronghold/%s_%s' % (_n, _s)] = _a
def clean(im):
    im = im.convert('RGBA'); a = im.split()[3].point(lambda v: 255 if v >= 200 else 0)
    a = a.filter(ImageFilter.MinFilter(3))          # 가장자리 한 겹(색이 번진 테두리)을 깎는다
    im.putalpha(a); return im
def pieces(im, n, joins=()):
    a = im.split()[3]; w, h = im.size
    cols = [a.crop((x, 0, x + 1, h)).getbbox() is not None for x in range(w)]
    runs, start = [], None
    for x, on in enumerate(cols + [False]):
        if on and start is None: start = x
        if not on and start is not None: runs.append([start, x]); start = None
    merged = []
    for r in runs:   # 좁은 틈(가지 사이)은 한 조각으로
        if merged and r[0] - merged[-1][1] < 10: merged[-1][1] = r[1]
        else: merged.append(r)
    merged = [r for r in merged if r[1] - r[0] >= 24]
    while len(merged) < n:   # 서로 닿은 두 조각: 가장 넓은 덩어리를 가운데 부근에서 불투명 화소가 가장 적은 세로줄로 가른다
        r = max(merged, key=lambda r: r[1] - r[0]); x0, x1 = r; lo, hi = x0 + (x1 - x0) * 3 // 10, x0 + (x1 - x0) * 7 // 10
        cut = min(range(lo, hi), key=lambda x: sum(1 for v in a.crop((x, 0, x + 1, h)).getdata() if v))
        i = merged.index(r); merged[i:i + 1] = [[x0, cut], [cut + 1, x1]]
    if len(merged) != n: raise SystemExit('조각 수가 다르다: %d != %d %s' % (len(merged), n, merged))
    for i in sorted(joins, reverse=True): merged[i - 1:i + 1] = [[merged[i - 1][0], merged[i][1]]]
    out = []
    for x0, x1 in merged:
        box = im.crop((x0, 0, x1, h)); bb = box.getbbox(); out.append(box.crop(bb))
    return out
os.makedirs(OUT, exist_ok=True)
meta = {}
for sheet, (k, names) in SHEETS.items():
    im = clean(Image.open(os.path.join(SRCS, sheet)))
    joins = [i for i, nm in enumerate(names) if nm == '+']; names = [nm for nm in names if nm != '+']
    ps = pieces(im, len(names) + len(joins), joins); f = k * KNIGHT / max(p.size[1] for p in ps)
    for name, p in zip(names, ps):
        g = f * SCALE.get(name, 1); w, h = max(1, round(p.size[0] * g)), max(1, round(p.size[1] * g))
        q = p.resize((w, h), Image.LANCZOS); a = q.split()[3].point(lambda v: 255 if v >= 128 else 0); q.putalpha(a)
        # 밑동 기준점: 맨 아래 6% 줄에서 불투명한 화소의 가운데
        base = a.crop((0, h - max(2, h // 16), w, h)).getbbox(); ax = (base[0] + base[2]) // 2 if base else w // 2
        ay = h - 2
        if name in ANCHOR_FRAC: ax = round(ANCHOR_FRAC[name][0] * w); ay = round(ANCHOR_FRAC[name][1] * h)
        elif name in ANCHOR_OLD:
            ob = Image.open(os.path.join(OLD, name + '.png') if '/' not in name else os.path.join(OLD, '..', name + '.png')).convert('RGBA').getbbox(); oa = ANCHOR_OLD[name]
            ax = round((oa[0] - ob[0]) / (ob[2] - ob[0]) * w); ay = round((oa[1] - ob[1]) / (ob[3] - ob[1]) * h)
        pad = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0)); pad.paste(q, (1, 1))
        pad.save(os.path.join(OUT, name.replace('/', '__') + '.png'), optimize=True)
        meta[name] = [ax + 1, ay + 1, max(ax, w - ax) + 2, h + 2]   # 기준점 x·y, 화면 걸러내기용 반폭·높이
        print(name, (w, h), 'ax', ax)
with open(os.path.join(ROOT, 'game', 'js', 'art_props_astra_meta.js'), 'w') as fp:
    fp.write('// tools/astra_props_build.py 가 만든다. 이름: [기준점 x, 기준점 y, 반폭, 높이]\nwindow.PROPS_ASTRA = ' + json.dumps(meta, separators=(',', ':')) + ';\n')
