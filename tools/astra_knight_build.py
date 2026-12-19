#!/usr/bin/env python3
"""아스트라(리얼 화풍) 시험 그림: 코덱스 생성 원본(한 줄 시트) → 게임 시트(5줄 S·SW·W·NW·N). 기사 + 시험 몬스터.

쓰기:  python3 tools/astra_knight_build.py
원본:  기사 = art-source/astra_knight/raw_front/*.png, codex*/raw_<방향>_<동작>.png (밑줄 없는 폴더)
       몬스터 = art-source/astra_knight/codex*_<유닛>/raw_<방향>_<동작>.png (예: codex6_goblin)
결과:  game/art/px/dir_astra/<유닛>_<묶음>.png, units.json, game/js/art_dir_astra_file_meta.js
방향 그림이 없으면 가까운 방향으로 채운다(앞 대각선은 옆→정면, 뒤 대각선은 뒤→옆→정면 순서로 빌림).
"""
import json, os, sys
from collections import deque
from PIL import Image
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-source', 'astra_knight')
OUT = os.path.join(ROOT, 'game', 'art', 'px', 'dir_astra')
CELL, AX, AY, STAND = 192, 96, 184, 112   # 칸, 발 기준점, 서 있는 키(픽셀)
ACTS = {'idle': (6, 150, None), 'walk': (8, 95, None), 'run': (8, 70, None), 'atkA': (8, 55, 4), 'atkB': (8, 55, 3),
        'atkC': (8, 55, 3), 'atkD': (8, 55, 3), 'atkH': (8, 75, 4), 'hitM': (2, 90, None), 'die': (6, 125, None)}
DIRS = ('front', 'frontside', 'side', 'backside', 'back')   # 정면 · 앞 대각선 · 옆(왼쪽) · 뒤 대각선 · 뒤
GROUPS = {'move': ('idle', 'walk', 'run', 'hitM', 'die'), 'atk': ('atkA', 'atkB', 'atkC', 'atkD', 'atkH')}   # 게임에 싣는 묶음 시트
PREVIEW = os.path.join(SRC, 'built')
MOB_ACTS = {'idle': (6, 150, None), 'walk': (8, 95, None), 'atkA': (8, 60, 3), 'hitM': (2, 90, None), 'die': (6, 125, None)}
# 유닛별 규격. 기사가 기준(칸 192, 키 112). 몬스터 키는 기사 대비 비율로(고블린 약 2/3, 슬라임 약 0.35 — 넓적해서 0.45면 무리가 한 덩어리로 보였다).
UNIT = 'knight'
UNITS = {
    'knight': dict(cell=192, ax=96, ay=184, stand=112, acts=ACTS, groups=GROUPS),
    'goblin': dict(cell=128, ax=64, ay=120, stand=76, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),
    'slime': dict(cell=128, ax=64, ay=120, stand=40, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),
    # 침공 역할 그림(6부 주문서). 폭탄병 원본은 codex20_bomber(청회색 옷, 주인 12-16 '다른 색으로'). 처음 그린 황토 옷은 codex18_bomber_v1 에 남김. 폭탄병은 고블린과 같은 키 — 화약통을 든 자세라 서 있는 키는 조금 낮게 재진다
    'bomber': dict(cell=128, ax=64, ay=120, stand=76, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),
    'ogre': dict(cell=256, ax=128, ay=244, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 거구: 고블린의 약 2배 키
    'wolfrider': dict(cell=192, ax=96, ay=180, stand=112, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 늑대 + 기수 전체 높이
    'skeleton': dict(cell=160, ax=80, ay=150, stand=104, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 북문 해골 병사(기사의 0.93배)
    'skelarcher': dict(cell=160, ax=80, ay=150, stand=102, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),
    'wolf': dict(cell=160, ax=80, ay=146, stand=66, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 남문 야수 늑대(네발, 가로로 김 — 서 있는 키는 귀 끝까지)
    'boar': dict(cell=192, ax=96, ay=176, stand=84, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 멧돼지: 늑대보다 굵고 큼
    'bear': dict(cell=256, ax=128, ay=240, stand=132, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 남문 큰 놈: 네 발로 선 키(일어서면 더 큼)
    'orc': dict(cell=192, ax=96, ay=180, stand=116, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 서문 오크 전사(기사보다 조금 큼)
    'orcjav': dict(cell=192, ax=96, ay=180, stand=114, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 서문 오크 투창병(청록 두건)
    'wraith': dict(cell=192, ax=96, ay=180, stand=112, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 북문 망령(다리 없이 떠 있음 — 자락 끝이 발 기준점)
    'slinger': dict(cell=128, ax=64, ay=120, stand=74, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}),   # 투석 고블린(올리브 두건): 무리보다 살짝 작게
}
BOSS_ACTS = {'walk': (8, 110, None), 'atkA': (8, 70, 3), 'hitM': (2, 90, None), 'spec': (2, 600, 1)}   # 대장: 서기·죽음 없음(11부), spec = 고유 패턴 2장(① 예고 ② 터지는 순간)
UNITS['gobboss'] = dict(cell=192, ax=96, ay=184, stand=126, acts=BOSS_ACTS, groups={'all': ('walk', 'atkA', 'hitM', 'spec')}, noidle=True, cut=200, extra=('spec',))   # 동문 대장 화약 두목 고블린(뿔 끝까지 126). cut: 번진 빛 테두리를 잘라낸다
UNITS['skelboss'] = dict(cell=256, ax=128, ay=246, stand=150, acts=BOSS_ACTS, groups={'all': ('walk', 'atkA', 'hitM', 'spec')}, noidle=True, cut=200, extra=('spec',))   # 북문 대장 청령 해골 군주(두개골 꼭대기까지 150 — 치켜든 대검이 칸에 들어가게 기사의 1.34배로 굽고 화면에서 키운다)
UNITS['bearboss'] = dict(cell=256, ax=128, ay=244, stand=150, acts=BOSS_ACTS, groups={'all': ('walk', 'atkA', 'hitM', 'spec')}, noidle=True, cut=200, extra=('spec',))   # 남문 대장 백은 송곳니 거대 곰(네 발로 선 키, 뿔 모양 뼈까지 150). 칸 256: 넷째 대장과 한 파일(4096×3072)에 들어가게 — 화면에서 키운다
# 들판 몬스터(v2.38x): 침공용과 같은 원본으로 서기·쓰러짐까지 실은 본편용 사본. 본편(art_dir.js)이 줄 3개짜리(rows)도 읽는다.
for _f, _s, _k in (('fwolf', 'wolf', .8), ('fboar', 'boar', .8), ('fskeleton', 'skeleton', 1)): UNITS[_f] = dict(UNITS[_s], src=_s, stand=round(UNITS[_s]['stand'] * _k))   # 들판에서는 늑대·멧돼지를 0.8배로(주인 확인 12-16)
# v2.39i 들판 몬스터 둘째 무리: 성문 방어전용으로 그려 둔 아홉 종을 다섯 동작 전부(서기·죽기 포함)로 들판에도(3방향)
for _s in ('skelarcher', 'bomber', 'slinger', 'wolfrider', 'ogre', 'orc', 'orcjav', 'bear', 'wraith'): UNITS['f' + _s] = dict(UNITS[_s], src=_s)
UNITS['fwilddog'] = dict(cell=128, ax=64, ay=116, stand=46, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='wilddog')   # v2.39j 들개(코덱스 50, 늑대의 0.85배쯤). 들판 전용이라 f 이름만 있다
# v2.39l 코덱스 51~53: 구울(구부정, 기사의 0.85배) · 고블린 대장(기사만 한 키) · 북잡이(고블린 키)
UNITS['fghoul'] = dict(cell=160, ax=80, ay=150, stand=84, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ghoul')
UNITS['fgobChief'] = dict(cell=192, ax=96, ay=180, stand=100, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='gobChief')
UNITS['fgobDrummer'] = dict(cell=128, ax=64, ay=120, stand=76, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='gobDrummer')
# v2.39p 코덱스 54~56: 무쇠방패 오크 · 오크 뿔피리병 · 오크 늑대기병
UNITS['forcShield'] = dict(cell=192, ax=96, ay=180, stand=118, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='orcShield')
UNITS['forcHorn'] = dict(cell=192, ax=96, ay=180, stand=110, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='orcHorn')
UNITS['forcrider'] = dict(cell=256, ax=128, ay=240, stand=132, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='orcrider')
# v2.39q 코덱스 57~59: 가시 멧도치 · 은빛 우두머리 늑대(중간 보스) · 고철방패 고블린
UNITS['fquillboar'] = dict(cell=192, ax=96, ay=176, stand=88, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='quillboar')
UNITS['fsilverWolf'] = dict(cell=256, ax=128, ay=236, stand=112, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='silverWolf')
UNITS['fscrapGob'] = dict(cell=160, ax=80, ay=150, stand=82, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='scrapGob')
# v2.39r 코덱스 60~62: 무덤 거구 · 영혼항아리 해골 · 맹독 폭발 슬라임
UNITS['fgraveGiant'] = dict(cell=256, ax=128, ay=244, stand=150, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='graveGiant')
UNITS['fsoulJar'] = dict(cell=192, ax=96, ay=180, stand=104, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='soulJar')
UNITS['fvenomSlime'] = dict(cell=128, ax=64, ay=120, stand=52, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='venomSlime')
# v2.39s 코덱스 63: 공성 망치조(오크 둘 + 통나무, 한 덩어리)
# v2.39v 코덱스 64~66: 대초원 전용 그림(들소·기마 약탈자·사냥개). 전엔 멧돼지·늑대 기수·들개를 물들여 썼다
UNITS['fbison'] = dict(cell=256, ax=128, ay=236, stand=100, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='bison')   # 어깨 혹까지 100(기사 어깨쯤), 몸이 길다
UNITS['fraider'] = dict(cell=256, ax=128, ay=244, stand=152, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='raider')   # 세운 창끝까지 152 → 기수 머리는 약 134(기사의 1.2배)
UNITS['fhound'] = dict(cell=160, ax=80, ay=146, stand=58, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='hound')   # 마른 사냥개: 들개보다 다리가 길다
UNITS['fdesertScorpion'] = dict(cell=256, ax=128, ay=236, stand=96, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='desertScorpion')   # v2.40f 코덱스 81: 치켜든 꼬리 끝까지 96(기사의 0.85배), 옆으로 넓다
UNITS['fsandBandit'] = dict(cell=192, ax=96, ay=184, stand=108, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='sandBandit')   # v2.40f 코덱스 82: 터번 꼭대기까지 112(기사와 같은 키)
UNITS['fmummy'] = dict(cell=192, ax=96, ay=184, stand=114, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='mummy')   # v2.40g 코덱스 83: 마른 장신(기사의 1.02배)
UNITS['fashSlinger'] = dict(cell=160, ax=80, ay=152, stand=88, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ashSlinger')   # v2.48p 코덱스 166·167: 고원 투석꾼(기사의 0.8배)
UNITS['fpowderRunner'] = dict(cell=160, ax=80, ay=152, stand=96, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='powderRunner')   # v2.48p 화약통 돌격병(몸 0.75배 + 등의 화약통)
UNITS['fironOrc'] = dict(cell=256, ax=128, ay=240, stand=130, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ironOrc')   # v2.48p 무쇠갑옷 오크(기사의 1.15배, 도끼를 들어 올려 칸을 넓게)
UNITS['fsnowWolf'] = dict(cell=192, ax=96, ay=176, stand=62, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='snowWolf')   # v2.48s 코덱스 170·171: 눈늑대(어깨 기사의 0.55배)
UNITS['ffrostBear'] = dict(cell=256, ax=128, ay=236, stand=100, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='frostBear')   # v2.48s 설원 큰곰(어깨 0.9배, 일어서면 높다)
UNITS['fgiantMireSlime'] = dict(cell=192, ax=96, ay=176, stand=56, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='giantMireSlime')   # v2.48s 거대 늪슬라임(0.8배)
UNITS['fshellGuard'] = dict(cell=256, ax=128, ay=240, stand=124, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='shellGuard')   # v2.48s 등껍질 방패병(1.1배)
UNITS['fashBoar'] = dict(cell=256, ax=128, ay=236, stand=64, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ashBoar')   # v2.48u 코덱스 172·173: 잿빛 멧돼지(어깨 0.7배)
UNITS['fchainRider'] = dict(cell=256, ax=128, ay=240, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='chainRider')   # v2.48u 사슬 늑대기병(기수 머리까지 1.3배)
UNITS['fironWarlord'] = dict(cell=256, ax=128, ay=244, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ironWarlord')   # v2.48u 코덱스 174·175 수문장: 무쇠 대족장(보스 배율 1.95는 게임에서)
UNITS['ftuskKing'] = dict(cell=256, ax=128, ay=236, stand=84, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='tuskKing')   # v2.48u 잿빛 엄니왕(옛 멧돼지 84 그대로, 배율 1.9)
UNITS['fswampMaw'] = dict(cell=256, ax=128, ay=236, stand=90, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='swampMaw')   # v2.48u 고대 늪아귀(넓은 몸)
UNITS['ffrostAlpha'] = dict(cell=256, ax=128, ay=236, stand=88, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='frostAlpha')   # v2.49f 코덱스 176·177 서리갈기 우두머리(거대 늑대, 보스 배율은 게임에서)
UNITS['femberGhoul'] = dict(cell=192, ax=96, ay=180, stand=100, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='emberGhoul')   # v2.49i 코덱스 178·179 잿불 망자(구부정, 기사의 0.9배)
UNITS['fcinderCaster'] = dict(cell=192, ax=96, ay=184, stand=112, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='cinderCaster')   # v2.49i 청염 화산술사(뾰족 두건까지 기사와 같은 키)
UNITS['fobsidianShield'] = dict(cell=256, ax=128, ay=240, stand=128, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='obsidianShield')   # v2.49i 흑요석 방패지기(기사의 1.15배)
UNITS['fcinderGiant'] = dict(cell=256, ax=128, ay=244, stand=180, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='cinderGiant')   # v2.49i 백열의 불씨거인(보스, 기사의 1.6배)
UNITS['ficeSlime'] = dict(cell=192, ax=96, ay=176, stand=68, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='iceSlime')   # v2.49j 코덱스 180·181 살얼음 응집체(낮고 넓게, 기사의 0.6배)
UNITS['ffrostArcher'] = dict(cell=192, ax=96, ay=184, stand=112, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='frostArcher')   # v2.49j 빙골 궁수(기사와 같은 키)
UNITS['ffrostRider'] = dict(cell=256, ax=128, ay=240, stand=146, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='frostRider')   # v2.49j 청빙 돌격기수(늑대 탄 기수, 기사의 1.3배)
UNITS['fpermafrostShield'] = dict(cell=256, ax=128, ay=240, stand=124, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='permafrostShield')   # v2.49j 영구동토 방패병(기사의 1.1배)
UNITS['fglacierColossus'] = dict(cell=256, ax=128, ay=244, stand=190, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='glacierColossus')   # v2.49j 청빙 거신(기사의 1.7배)
UNITS['fvineSlime'] = dict(cell=192, ax=96, ay=176, stand=78, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='vineSlime')   # v2.50e 코덱스 182·183 덩굴 점액괴(기사의 0.7배)
UNITS['fbarkShield'] = dict(cell=256, ax=128, ay=240, stand=124, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='barkShield')   # v2.50e 나무껍질 방패병(기사의 1.1배)
UNITS['fancientTreant'] = dict(cell=256, ax=128, ay=244, stand=200, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ancientTreant')   # v2.50e 고목 수호자(보스, 기사의 1.8배)
UNITS['fbrineCrab'] = dict(cell=256, ax=128, ay=236, stand=100, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='brineCrab')   # v2.50e 소금껍질 집게(낮고 넓게, 기사의 0.9배)
UNITS['fsaltHarpooner'] = dict(cell=192, ax=96, ay=184, stand=112, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='saltHarpooner')   # v2.50e 갯벌 작살꾼(기사와 같은 키)
UNITS['fcrystalCaller'] = dict(cell=192, ax=96, ay=184, stand=118, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='crystalCaller')   # v2.50e 소금기둥 술사(기사의 1.05배)
UNITS['fsaltKingCrab'] = dict(cell=256, ax=128, ay=240, stand=180, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='saltKingCrab')   # v2.50e 백염 거대 집게왕(보스, 기사의 1.6배)
UNITS['fruinPanther'] = dict(cell=192, ax=96, ay=184, stand=80, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ruinPanther')   # v2.51h 코덱스 184·185 폐허 석표범(네발, 기사의 0.72배)
UNITS['fstormJavelineer'] = dict(cell=192, ax=96, ay=184, stand=116, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='stormJavelineer')   # v2.51h 폭풍 투창병(깃털 투구 끝까지 기사의 1.05배)
UNITS['fmonolithGolem'] = dict(cell=256, ax=128, ay=244, stand=164, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='monolithGolem')   # v2.51h 거석 수호거신(기사의 1.5배)
UNITS['fbastionWard'] = dict(cell=256, ax=128, ay=240, stand=126, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='bastionWard')   # v2.51h 성채 수호병(큰 십자 방패, 기사의 1.15배)
UNITS['fstarColossus'] = dict(cell=256, ax=128, ay=244, stand=196, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='starColossus')   # v2.51h 성좌 거상(보스, 기사의 1.8배)
UNITS['fduneJackal'] = dict(cell=192, ax=96, ay=184, stand=78, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='duneJackal')   # v2.53b 코덱스 186·187 모래 자칼(네발, 큰 귀, 기사의 0.7배)
UNITS['fcanyonBoar'] = dict(cell=192, ax=96, ay=184, stand=80, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='canyonBoar')   # v2.53b 코덱스 186·187 단층 칼날멧돼지(청회색 등판, 기사의 0.72배)
UNITS['fcliffQuill'] = dict(cell=192, ax=96, ay=184, stand=78, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='cliffQuill')   # v2.53b 코덱스 186·187 벼랑 가시고슴도치(부채꼴 돌가시, 기사의 0.7배)
UNITS['ffaultGiant'] = dict(cell=256, ax=128, ay=240, stand=165, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='faultGiant')   # v2.53b 코덱스 186·187 단층 거인(바위팔·지층 무늬, 기사의 1.5배)
UNITS['ficeShard'] = dict(cell=192, ax=96, ay=176, stand=60, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='iceShard')   # v2.53b 코덱스 186·187 얼음 조각(별 결정 슬라임, 기사의 0.55배)
UNITS['fvineSprout'] = dict(cell=192, ax=96, ay=176, stand=60, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='vineSprout')   # v2.53b 코덱스 186·187 덩굴 새싹(잎 두 장·뿌리 다리, 기사의 0.55배)
UNITS['fmarshSpawn'] = dict(cell=192, ax=96, ay=176, stand=56, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='marshSpawn')   # v2.53b 코덱스 186·187 새끼 늪슬라임(씨앗 핵, 기사의 0.5배)
UNITS['fstrandSkeleton'] = dict(cell=192, ax=96, ay=184, stand=110, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='strandSkeleton')   # v2.53b 코덱스 186·187 해협 해골병(부식 청동, 기사 키)
UNITS['fstrandArcher'] = dict(cell=192, ax=96, ay=184, stand=110, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='strandArcher')   # v2.53b 코덱스 186·187 해협 해골 궁수(해진 두건·긴 활, 기사 키)
UNITS['ftb_goblinKing'] = dict(cell=256, ax=128, ay=244, stand=160, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='goblinKing')   # v2.54b 코덱스 189·190 찐 보스 고블린 왕 구르탁 1.5배
UNITS['ftb_moonWolfKing'] = dict(cell=256, ax=128, ay=244, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='moonWolfKing')   # v2.54b 코덱스 189·190 찐 보스 달을 삼킨 늑대왕 몸높이 1.3배
UNITS['ftb_ironJaw'] = dict(cell=256, ax=128, ay=244, stand=172, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ironJaw')   # v2.54b 코덱스 189·190 찐 보스 폐광의 지배자 철턱 1.6배
UNITS['ftb_cryptLich'] = dict(cell=256, ax=128, ay=244, stand=160, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='cryptLich')   # v2.54b 코덱스 189·190 찐 보스 묘지의 군주 리치 1.5배
UNITS['ftb_blackmaneChief'] = dict(cell=256, ax=128, ay=244, stand=172, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='blackmaneChief')   # v2.54b 코덱스 189·190 찐 보스 검은갈기 대족장 1.6배
UNITS['ftb_quarryColossus'] = dict(cell=256, ax=128, ay=244, stand=210, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='quarryColossus')   # v2.54b 코덱스 189·190 찐 보스 깨어난 채석 거신 2.0배
UNITS['ftb_sunPharaoh'] = dict(cell=256, ax=128, ay=244, stand=182, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='sunPharaoh')   # v2.54b 코덱스 189·190 찐 보스 태양신의 화신 파라오 1.7배
UNITS['ftb_topazGiant'] = dict(cell=256, ax=128, ay=244, stand=210, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='topazGiant')   # v2.54b 코덱스 189·190 찐 보스 단층의 군주 황옥거인 2.0배
UNITS['ftb_brineTitan'] = dict(cell=256, ax=128, ay=244, stand=200, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='brineTitan')   # v2.54d 코덱스 189·190 찐 보스 소금 광갱 백각거인 1.9배
UNITS['ftb_frostTrollKing'] = dict(cell=256, ax=128, ay=244, stand=200, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='frostTrollKing')   # v2.54d 코덱스 189·190 찐 보스 뿌리굴 서리 트롤왕 1.9배
UNITS['ftb_sluiceBehemoth'] = dict(cell=256, ax=128, ay=244, stand=150, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='sluiceBehemoth')   # v2.54d 코덱스 189·190 찐 보스 수문 갑각거수 몸높이 1.4배
UNITS['ftb_brassColossus'] = dict(cell=256, ax=128, ay=244, stand=210, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='brassColossus')   # v2.54d 코덱스 189·190 찐 보스 천문 회랑 황동거신 2.0배
UNITS['ftb_iceEmpress'] = dict(cell=256, ax=128, ay=244, stand=172, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='iceEmpress')   # v2.54e 코덱스 189·190 찐 보스 거울 성채 만년빙의 여제 1.6배
UNITS['ftb_stormIronwing'] = dict(cell=256, ax=128, ay=244, stand=190, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='stormIronwing')   # v2.54e 코덱스 189·190 찐 보스 풍차 요새 폭풍왕 철날개 1.8배
UNITS['ftb_jungleGuardian'] = dict(cell=256, ax=128, ay=244, stand=210, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='jungleGuardian')   # v2.54e 코덱스 189·190 찐 보스 밀림 사원 고대 수호신 2.0배
UNITS['fmb_goblinCaptain'] = dict(cell=256, ax=128, ay=244, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='goblinCaptain')   # v2.54f 코덱스 192·193 중간보스 고블린 돌격대장
UNITS['fmb_silverAlpha'] = dict(cell=256, ax=128, ay=244, stand=120, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='silverAlpha')   # v2.54f 코덱스 192·193 중간보스 은빛 우두머리 늑대
UNITS['fmb_mineForeman'] = dict(cell=256, ax=128, ay=244, stand=145, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='mineForeman')   # v2.54f 코덱스 192·193 중간보스 광산 감독 오크
UNITS['fmb_ossuaryKnight'] = dict(cell=256, ax=128, ay=244, stand=145, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ossuaryKnight')   # v2.54f 코덱스 192·193 중간보스 납골당지기 해골기사
UNITS['fmb_blackmaneCenturion'] = dict(cell=256, ax=128, ay=244, stand=145, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='blackmaneCenturion')   # v2.54f 코덱스 192·193 중간보스 검은갈기 백인대장
UNITS['fmb_quarryGolem'] = dict(cell=256, ax=128, ay=244, stand=150, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='quarryGolem')   # v2.54f 코덱스 192·193 중간보스 채석 감독 골렘
UNITS['fmb_tombMummy'] = dict(cell=256, ax=128, ay=244, stand=145, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='tombMummy')   # v2.54f 코덱스 192·193 중간보스 왕묘 수호 미라
UNITS['fmb_windShaman'] = dict(cell=256, ax=128, ay=244, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='windShaman')   # v2.54g 코덱스 192·193 중간보스 협곡 바람술사
UNITS['fmb_saltOverseer'] = dict(cell=256, ax=128, ay=244, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='saltOverseer')   # v2.54g 코덱스 192·193 중간보스 소금 갑각 감독
UNITS['fmb_frostrootWarden'] = dict(cell=256, ax=128, ay=244, stand=150, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='frostrootWarden')   # v2.54g 코덱스 192·193 중간보스 얼음뿌리 파수꾼
UNITS['fmb_sluiceExecutor'] = dict(cell=256, ax=128, ay=244, stand=145, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='sluiceExecutor')   # v2.54g 코덱스 192·193 중간보스 수문 집행관
UNITS['fmb_starWarden'] = dict(cell=256, ax=128, ay=244, stand=150, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='starWarden')   # v2.54g 코덱스 192·193 중간보스 별자리 수호기
UNITS['fmb_mirrorCaptain'] = dict(cell=256, ax=128, ay=244, stand=145, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='mirrorCaptain')   # v2.54g 코덱스 192·193 중간보스 거울 근위대장
UNITS['fmb_windmillCaptain'] = dict(cell=256, ax=128, ay=244, stand=145, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='windmillCaptain')   # v2.54h 코덱스 192·193 중간보스 풍차 요새 수비대장
UNITS['fmb_vinePriest'] = dict(cell=256, ax=128, ay=244, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='vinePriest')   # v2.54h 코덱스 192·193 중간보스 덩굴 사제
UNITS['fmb_moltenForeman'] = dict(cell=256, ax=128, ay=244, stand=150, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='moltenForeman')   # v2.54h 코덱스 192·193 중간보스 쇳물 감독 오크
UNITS['fmb_obsidianSentinel'] = dict(cell=256, ax=128, ay=244, stand=155, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='obsidianSentinel')   # v2.54h 코덱스 192·193 중간보스 흑요석 파수꾼
UNITS['fmb_offeringPriest'] = dict(cell=256, ax=128, ay=244, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='offeringPriest')   # v2.54h 코덱스 192·193 중간보스 제물의 사제
UNITS['fmb_guardianAzure'] = dict(cell=256, ax=128, ay=244, stand=155, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='guardianAzure')   # v2.54h 코덱스 192·193 중간보스 동방 수호자 청린
UNITS['fmb_guardianWhite'] = dict(cell=256, ax=128, ay=244, stand=155, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='guardianWhite')   # v2.54h 코덱스 192·193 중간보스 서방 수호자 백아
UNITS['fmb_guardianGold'] = dict(cell=256, ax=128, ay=244, stand=155, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='guardianGold')   # v2.54h 코덱스 192·193 중간보스 남방 수호자 금익
UNITS['fmb_guardianBlack'] = dict(cell=256, ax=128, ay=244, stand=155, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='guardianBlack')   # v2.54h 코덱스 192·193 중간보스 북방 수호자 현갑
UNITS['fchiefBison'] = dict(cell=256, ax=128, ay=236, stand=125, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='chiefBison')   # v2.54i 코덱스 194 대초원 족장의 전투 들소(어깨 혹 기사의 1.25배)
UNITS['fskyridgeLord'] = dict(cell=256, ax=128, ay=244, stand=196, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='skyridgeLord')   # v2.51h 구름마루 군주(보스, 날개 투구·번개창, 기사의 1.8배)
UNITS['fironShielder'] = dict(cell=256, ax=128, ay=240, stand=146, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ironShielder')   # v2.40g 코덱스 84: 중갑 오크 대병(기사의 1.3배)
UNITS['fshellToad'] = dict(cell=192, ax=96, ay=184, stand=70, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='shellToad')   # v2.40i 코덱스 85: 등 높이 기사의 0.6배, 옆으로 넓다
UNITS['fstoneSpirit'] = dict(cell=256, ax=128, ay=240, stand=166, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='stoneSpirit')   # v2.40i 코덱스 86: 암석 거구(기사의 1.5배)
UNITS['fcanyonRider'] = dict(cell=256, ax=128, ay=238, stand=152, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='canyonRider')   # v2.40i 코덱스 89: 늑대+어두운 갑옷 기수, 투구 끝까지 기사의 1.35배
UNITS['ficeStag'] = dict(cell=256, ax=128, ay=240, stand=164, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='iceStag')   # v2.40i 코덱스 90: 뿔 끝까지 기사의 1.45배
UNITS['ffrostTroll'] = dict(cell=256, ax=128, ay=240, stand=172, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='frostTroll')   # v2.40j 코덱스 91: 구부정한 장신(기사의 1.55배)
UNITS['fmarshJavelineer'] = dict(cell=256, ax=128, ay=236, stand=114, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='marshJavelineer')   # v2.40j 코덱스 92: 도마뱀 투창병(기사 키, 꼬리 때문에 넓은 칸)
UNITS['fcarapaceCrab'] = dict(cell=256, ax=128, ay=236, stand=74, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='carapaceCrab')   # v2.40k 코덱스 93: 등딱지 높이 기사의 0.65배, 집게 때문에 넓은 칸
UNITS['fjungleStalker'] = dict(cell=192, ax=96, ay=184, stand=87, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='jungleStalker')   # v2.40q 코덱스 97: 말아 올린 꼬리 끝까지 기사의 0.78배
UNITS['fblowgunner'] = dict(cell=192, ax=96, ay=184, stand=106, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='blowgunner')   # v2.40q 코덱스 98: 가면 꼭대기까지 기사의 0.95배
UNITS['fwreckBrute'] = dict(cell=256, ax=128, ay=240, stand=148, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='wreckBrute')   # v2.40u 코덱스 101: 어깨 판자 끝까지 기사의 1.48배
UNITS['fprismCaster'] = dict(cell=192, ax=96, ay=184, stand=112, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='prismCaster')   # v2.40u 코덱스 102: 떠 있는 포탑, 바닥부터 꼭대기까지 기사와 같은 키
UNITS['fbronzeSentinel'] = dict(cell=256, ax=128, ay=240, stand=115, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='bronzeSentinel')   # v2.41i 코덱스 105: 등 태엽 끝까지 기사의 1.15배
UNITS['flodestoneOrb'] = dict(cell=192, ax=96, ay=184, stand=72, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='lodestoneOrb')   # v2.41i 코덱스 106: 떠 있는 구체 꼭대기까지 기사의 0.72배
UNITS['fcragIbex'] = dict(cell=192, ax=96, ay=184, stand=98, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='cragIbex')   # v2.41i 코덱스 107: 큰뿔 꼭대기까지 기사의 0.98배
UNITS['fgaleRider'] = dict(cell=256, ax=128, ay=240, stand=135, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='galeRider')   # v2.41i 코덱스 108: 기수 투구 깃까지 기사의 1.35배
UNITS['ftempestRoc'] = dict(cell=256, ax=128, ay=240, stand=150, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='tempestRoc')   # v2.41i 코덱스 109: 볏 끝 기사의 1.50배(날개 어깨 1.60)
# v2.41p 마왕군 5종(코덱스 110·111·115·118·119, 27부 생김새). stand = 서기 프레임 덩어리 키(든 무기 포함). 공격 최고점이 칸 바닥선(ay) 안에 들게 27부 비율로 거꾸로 잡음.
UNITS['fobsidianGuard'] = dict(cell=256, ax=128, ay=240, stand=152, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='obsidianGuard')   # 서기 창검 1.36 → 공격 1.78(199px)
UNITS['fchainEnforcer'] = dict(cell=256, ax=128, ay=240, stand=146, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='chainEnforcer')   # 투구 1.30 → 철퇴 1.92(216px)
UNITS['fabyssMage'] = dict(cell=192, ax=96, ay=184, stand=130, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='abyssMage')   # 지팡이 1.16 → 1.34(150px)
UNITS['fhexBellringer'] = dict(cell=256, ax=128, ay=240, stand=160, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='hexBellringer')   # 27부는 384칸 대장이지만 철벽령에선 들판 주술병 — 256칸에 종틀 1.76 → 당목 2.46(224px)
UNITS['fironBreaker'] = dict(cell=256, ax=128, ay=240, stand=126, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ironBreaker')   # 수문장: 256칸. 140으로 구우니 옆 공격 4번째 칸 철퇴 끝이 칸 위에 닿아 126으로, 화면에서 키운다
# v2.41u 마왕군 나머지 2종(코덱스 116·117): 해골 해협(skull_strait) 수문장 백골 대공·검은 파도 초소 역병 짐승. 처음 stand, 칸 위 닿음은 chk로 확인
UNITS['fboneArchduke'] = dict(cell=256, ax=128, ay=240, stand=140, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='boneArchduke')
UNITS['fblightBeast'] = dict(cell=256, ax=128, ay=240, stand=118, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='blightBeast')
UNITS['fabyssDevourer'] = dict(cell=256, ax=128, ay=240, stand=118, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='abyssDevourer')   # v2.44d 남쪽 군단장 심연 포식수(코덱스 120, 31부 결정 ②의 256칸 시트, 화면에서 키움)
UNITS['fdemonKingP1'] = dict(cell=256, ax=128, ay=240, stand=126, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='demonKing_p1')   # v2.47b 35부 8-1 칠흑의 마왕 1형태(코덱스 121, 256칸 · 화면에서 키움)
UNITS['fdemonKingP2'] = dict(cell=256, ax=128, ay=240, stand=126, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='demonKing_p2')   # 2형태(코덱스 122)
UNITS['fthornBrute'] = dict(cell=256, ax=128, ay=240, stand=162, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='thornBrute')   # v2.40t 코덱스 99: 정수리 봉오리까지 기사의 1.45배
UNITS['fbrineHound'] = dict(cell=192, ax=96, ay=184, stand=76, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='brineHound')   # v2.40t 코덱스 100: 등 지느러미 끝까지 기사의 0.68배
UNITS['fsulfurBomber'] = dict(cell=192, ax=96, ay=184, stand=66, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='sulfurBomber')   # v2.40k 코덱스 94: 배주머니 끝까지 기사의 0.58배
UNITS['fraiderSpear'] = dict(cell=192, ax=96, ay=184, stand=106, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='raiderSpear')   # v2.40b 코덱스 68 투창 약탈자(말에서 내린 보병으로 그려 옴, 뾰족 모자 꼭대기까지 106)
# v2.40b 코덱스 69: 주인공 넷째·다섯째(3방향 먼저 — 대각선·달리기는 다음 주문). 긴 무기를 가로로 뻗는 칸이 있어 칸 256.
UNITS['greatsword'] = dict(cell=256, ax=128, ay=246, stand=104, acts={'idle': (6, 150, None), 'walk': (8, 95, None), 'run': (8, 70, None), 'atkA': (8, 65, 3), 'hitM': (2, 90, None), 'die': (6, 125, None)}, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # 양손검 전사(기사의 1.05배, 5방향). 원본: codex69(앞·옆·뒤) + codex74(대각선·달리기) + codex76(내려베기로 다시 그린 공격). merge: greatsword.png 한 파일(4096×3840)
UNITS['lancer'] = dict(cell=256, ax=128, ay=246, stand=126, acts={'idle': (6, 150, None), 'walk': (8, 95, None), 'run': (8, 70, None), 'atkA': (8, 60, 3), 'hitM': (2, 90, None), 'die': (6, 125, None)}, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # 창기사(창끝까지 126, 5방향). 원본: codex69_lancer(앞·옆·뒤) + codex75_lancer(대각선·달리기). merge: lancer.png 한 파일
UNITS['lancer_female'] = dict(UNITS['lancer'])   # v2.47j 여성 창기사(코덱스 149~151)
UNITS['greatsword_female'] = dict(UNITS['greatsword'])   # v2.47k 여성 대검 기사(코덱스 152~154)
UNITS['framcrew'] = dict(cell=256, ax=128, ay=236, stand=112, acts=MOB_ACTS, groups={'all': ('idle', 'walk', 'atkA', 'hitM', 'die')}, src='ramcrew')
ARCHER_ACTS = {'idle': (6, 150, None), 'walk': (8, 95, None), 'run': (8, 70, None), 'atkA': (8, 70, 4), 'hitM': (2, 90, None), 'die': (6, 125, None)}
UNITS['archer'] = dict(cell=192, ax=96, ay=184, stand=109, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # 두 번째 주인공 장궁수(기사의 0.97배, 5방향). 원본: codex43_archer(앞·옆·뒤) + codex45_archer(대각선·달리기). merge: 두 묶음을 옆으로 붙여 archer.png 한 파일로(3072×2880)
UNITS['crossbow'] = dict(cell=192, ax=96, ay=184, stand=114, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # 세 번째 주인공 석궁수(투구 꼭대기까지 114 ≈ 기사의 0.98배 + 투구). 원본: codex48_crossbow + codex49_crossbow
for _k in ('female', 'heavy', 'light'): UNITS['knight_' + _k] = dict(cell=192, ax=96, ay=184, stand=112, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # v2.47e 새 화풍 기사 차림 3벌(코덱스 132~134, 주인 텔레그램 5654). 연속기(atkB~)는 게임에서 atkA로 대신
for _k in ('female', 'heavy', 'light'): UNITS['crossbow_' + _k] = dict(cell=192, ax=96, ay=184, stand=114, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # v2.47e 새 화풍 석궁수 차림 3벌(코덱스 136~138)
for _k in ('female', 'heavy', 'light'): UNITS['wizard_' + _k] = dict(cell=192, ax=96, ay=184, stand=124, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # v2.47g 새 화풍 마법사 차림 3벌(코덱스 139~141). stand는 지팡이 끝까지(기본 마법사와 같게)
for _k in ('peddler', 'summoner', 'archer'): UNITS[_k + '_female'] = dict(cell=192, ax=96, ay=184, stand=110, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # v2.47h 여성 행상·여성 소환 법사(코덱스 142~144)
for _k in ('archer_heavy', 'archer_light'): UNITS[_k] = dict(UNITS['archer_female'])
for _b in ('hound', 'bison', 'sandBandit', 'mummy', 'iceStag', 'frostTroll', 'marshJavelineer', 'carapaceCrab'):   # v2.48n 바깥 땅 몹 차림 B·C(코덱스 164·165)
    for _s in ('B', 'C'): UNITS['f' + _b + _s] = dict(UNITS['f' + _b], src=_b + _s)
for _k in ('lancer_light', 'lancer_heavy'): UNITS[_k] = dict(UNITS['lancer_female'])   # v2.47n 코덱스 161~163
for _k in ('greatsword_light', 'greatsword_heavy'): UNITS[_k] = dict(UNITS['greatsword_female'])
for _k in ('peddler_light', 'peddler_heavy', 'summoner_light', 'summoner_heavy'): UNITS[_k] = dict(UNITS[_k.split('_')[0] + '_female'])   # v2.47m 행상·소환 법사 경장·중갑(코덱스 158~160)   # v2.47l 장궁수 중갑·경장(코덱스 155~157)
UNITS['summoner'] = dict(cell=192, ax=96, ay=184, stand=110, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # v2.43c 소환 법사(두건·책). 원본: codex125_summoner + codex126_summoner(대각선·달리기)
UNITS['peddler'] = dict(cell=192, ax=96, ay=184, stand=110, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # v2.43c 행상(약병 선반·곤봉). 원본: codex125_peddler + codex126_peddler(대각선·달리기, front_run 흰 바탕은 지움 — 원본 orig_front_run.png)
UNITS['peddlerpull'] = dict(cell=352, ax=176, ay=236, afrac={'side': (.77, 1), 'frontside': (.71, 1), 'backside': (.8, .69), 'back': (.5, .57), 'front': (.5, 1)}, stand=110, acts={'walk': (8, 95, None), 'run': (8, 70, None)}, groups={'move': ('walk', 'run')}, src='peddler', actsrc={'walk': 'pull', 'run': 'pull'}, dfrac={'side': .97, 'frontside': .72, 'backside': .69, 'front': .76, 'back': .57}, noidle=True)   # v2.43e 행상 수레 끌며 걷기(주인 텔레그램 5634: 이동 기본 동작). 원본 codex128_peddler raw_*_pull
UNITS['wizard'] = dict(cell=192, ax=96, ay=184, stand=124, acts=ARCHER_ACTS, groups={'move': ('idle', 'walk', 'run'), 'atk': ('atkA', 'hitM', 'die')}, cut=200, merge=True)   # 네 번째 주인공 마법사(지팡이 수정 끝까지 124 → 모자 포함 몸은 약 113). 원본: codex48_wizard + codex49_wizard
UNITS['ogreboss'] = dict(cell=256, ax=128, ay=244, stand=132, acts=BOSS_ACTS, groups={'all': ('walk', 'atkA', 'hitM', 'spec')}, noidle=True, cut=200, extra=('spec',), ref={'spec': (0, 1.75)})   # 서문 대장 무쇠파괴자 오우거 군주(걷는 자세 머리까지 132 — 머리 위로 치켜든 파성추가 칸 256에 들어가게 작게 굽고 화면에서 키운다)
# 성 안 사람(15부): 일하는 동작 4장이 곧 서 있는 그림(idle). 연금술사·경비대장만 걷기가 있다. 원본: codex39a_<유닛>/raw_front_work.png, raw_<방향>_walk.png
FOLK_IDLE = {'idle': (4, 260, None)}; FOLK_WALK = {'idle': (4, 260, None), 'walk': (8, 110, None)}
# 성 안 사람 둘째 묶음(주인 12-16): 경비병·주민 남녀·길드 모험가. 넷 다 서서 하는 동작 + 걷기 3방향. 원본: codex46_townfolk2 → codex46a_<유닛>
UNITS['sentry'] = dict(cell=160, ax=80, ay=152, stand=122, acts=FOLK_WALK, groups={'all': ('idle', 'walk')}, cut=200)   # 창끝까지 122 → 몸 키는 약 109(기사의 0.97배)
UNITS['villagerm'] = dict(cell=160, ax=80, ay=152, stand=105, acts=FOLK_WALK, groups={'all': ('idle', 'walk')}, cut=200)
UNITS['villagerf'] = dict(cell=160, ax=80, ay=152, stand=101, acts=FOLK_WALK, groups={'all': ('idle', 'walk')}, cut=200)
UNITS['adventurer'] = dict(cell=160, ax=80, ay=152, stand=110, acts=FOLK_WALK, groups={'all': ('idle', 'walk')}, cut=200)
UNITS['merchant'] = dict(cell=160, ax=80, ay=152, stand=103, acts=FOLK_IDLE, groups={'all': ('idle',)}, cut=200, ref={'idle': 0})
UNITS['smith'] = dict(cell=160, ax=80, ay=152, stand=110, acts=FOLK_IDLE, groups={'all': ('idle',)}, cut=200, ref={'idle': 3})   # 망치를 든 장은 키가 크게 재진다 → 내린 장으로 잰다
UNITS['coachman'] = dict(cell=160, ax=80, ay=152, stand=110, acts=FOLK_IDLE, groups={'all': ('idle',)}, cut=200)   # 모자 포함
UNITS['alchemist'] = dict(cell=160, ax=80, ay=152, stand=102, acts=FOLK_WALK, groups={'all': ('idle', 'walk')}, cut=200)
UNITS['captain'] = dict(cell=160, ax=80, ay=152, stand=117, acts=FOLK_WALK, groups={'all': ('idle', 'walk')}, cut=200)   # 투구 볏 포함(볏 빼면 기사와 같은 키)
# v2.39g 사람 키 0.88배(주인 12-16 "몬스터 대비 캐릭터가 크다, 조금만 작게"): 주인공 넷과 성 안 사람을 같이 줄여 서로 키는 그대로 맞는다
HUMAN_K = .88
for _u in ('knight', 'knight_female', 'knight_heavy', 'knight_light', 'crossbow_female', 'crossbow_heavy', 'crossbow_light', 'wizard_female', 'wizard_heavy', 'wizard_light', 'peddler_female', 'summoner_female', 'archer_female', 'archer', 'crossbow', 'wizard', 'summoner', 'peddler', 'peddlerpull', 'sentry', 'villagerm', 'villagerf', 'adventurer', 'merchant', 'smith', 'coachman', 'alchemist', 'captain'): UNITS[_u]['stand'] = round(UNITS[_u]['stand'] * HUMAN_K)
ALIAS = {'hit': 'hitM', 'work': 'idle'}
REFU = {}
CUT = 128
PACK_ACTS = ('walk', 'atkA', 'hitM')   # 침공 무리는 서 있기·죽는 동작을 싣지 않는다(시험판은 걷기 첫 칸으로 서 있고, 죽으면 그냥 사라짐)
# 묶음 파일 이름 → cols: 기둥들[줄들[유닛들]](한 변 4096 이하로), acts: 실을 동작(None = 전부), rows3: 3방향이면 복사본 2줄 빼기
PACKS = {
    'mobs': dict(cols=[[['goblin', 'slime']], [['alchemist'], ['captain']], [['merchant'], ['smith'], ['coachman']]], acts=None, rows3=False),   # + 성 안 사람 다섯(파일 자리가 없어 여기에 같이)   # 본편 새 화풍 시험이 쓰는 들판 몹(5줄 그대로) — 파일 수 한 자리를 아끼려고 합침
    'folk2': dict(cols=[[['sentry', 'villagerm'], ['villagerf', 'adventurer']]], acts=None, rows3=False),   # 성 안 사람 둘째 묶음(2560×3200). 본편이 5줄 그대로 읽어서 줄을 줄이지 않는다
    'field2': dict(cols=[[['fwolf', 'fboar', 'fskeleton']]], acts=None, rows3=True),   # 들판 몬스터 첫 묶음(늑대·멧돼지·해골 병사, 다섯 동작 전부)
    'field3': dict(cols=[[['fogre']], [['fwolfrider']]], acts=None, rows3=True),   # 들판 둘째 무리: 오우거 + 늑대 기수(3584×3840)
    'field4': dict(cols=[[['fbear']], [['forc']]], acts=None, rows3=True),   # 큰곰 + 오크
    'field5': dict(cols=[[['forcjav', 'fwraith', 'fwilddog']]], acts=None, rows3=True),   # 오크 투창병 + 망령 술사
    'field6': dict(cols=[[['fskelarcher', 'fbomber', 'fslinger']]], acts=None, rows3=True),   # 해골 궁수 + 자폭병 + 투석 고블린
    'field7': dict(cols=[[['fgobChief', 'fghoul', 'fgobDrummer']]], acts=None, rows3=True),   # 고블린 대장 + 구울 + 북잡이(3840×2880)
    'field8': dict(cols=[[['forcrider']], [['forcShield']]], acts=None, rows3=True),   # 오크 늑대기병 + 무쇠방패 오크(3584×3840)
    'field9': dict(cols=[[['forcHorn', 'fquillboar', 'fvenomSlime']]], acts=None, rows3=True),   # 오크 뿔피리병 + 가시 멧도치 + 맹독 슬라임(4096×2880)
    'field10': dict(cols=[[['fsilverWolf']], [['fscrapGob']]], acts=None, rows3=True),   # 은빛 우두머리 늑대 + 고철방패 고블린
    'field11': dict(cols=[[['fgraveGiant']], [['fsoulJar']]], acts=None, rows3=True),   # 무덤 거구 + 영혼항아리 해골
    'field12': dict(cols=[[['framcrew']]], acts=None, rows3=True),   # 공성 망치조
    'field13': dict(cols=[[['fbison']], [['fraider']]], acts=None, rows3=True),   # 대초원: 들소 + 기마 약탈자(4096×3840)
    'field14': dict(cols=[[['fhound']], [['fraiderSpear']]], acts=None, rows3=True),   # 대초원: 사냥개 + 투창 약탈자
    'field15': dict(cols=[[['fdesertScorpion']], [['fsandBandit']]], acts=None, rows3=True),
    'field16': dict(cols=[[['fmummy']], [['fironShielder']]], acts=None, rows3=True),
    'field33': dict(cols=[[['fbisonB']], [['fbisonC']]], acts=None, rows3=True),   # v2.48n 들소 차림 B·C
    'field34': dict(cols=[[['fhoundB']], [['fhoundC']]], acts=None, rows3=True),   # v2.48n 사냥개 차림 B·C
    'field35': dict(cols=[[['fsandBanditB']], [['fsandBanditC']]], acts=None, rows3=True),   # v2.48n 모래 도적 차림 B·C
    'field36': dict(cols=[[['fmummyB']], [['fmummyC']]], acts=None, rows3=True),   # v2.48n 미라 차림 B·C
    'field46': dict(cols=[[['fironWarlord']], [['fswampMaw']]], acts=None, rows3=True),   # v2.48u 수문장 둘
    'field47': dict(cols=[[['ftuskKing']], [['ffrostAlpha']]], acts=None, rows3=True),
    'field48': dict(cols=[[['femberGhoul', 'fcinderCaster']]], acts=None, rows3=True),   # v2.49i 잿불 망자 + 청염 화산술사
    'field53': dict(cols=[[['fvineSlime', 'fsaltHarpooner']]], acts=None, rows3=True),   # v2.50e 덩굴 점액괴 + 갯벌 작살꾼
    'field54': dict(cols=[[['fcrystalCaller']], [['fbarkShield']]], acts=None, rows3=True),   # v2.50e 소금기둥 술사 · 나무껍질 방패병
    'field55': dict(cols=[[['fbrineCrab']], [['fancientTreant']]], acts=None, rows3=True),   # v2.50e 소금껍질 집게 · 고목 수호자
    'field56': dict(cols=[[['fsaltKingCrab']]], acts=None, rows3=True),   # v2.50e 백염 거대 집게왕
    'field57': dict(cols=[[['fruinPanther', 'fstormJavelineer']]], acts=None, rows3=True),   # v2.51h 폐허 석표범 + 폭풍 투창병
    'field58': dict(cols=[[['fmonolithGolem']], [['fbastionWard']]], acts=None, rows3=True),   # v2.51h 거석 수호거신 · 성채 수호병
    'field59': dict(cols=[[['fstarColossus']], [['fskyridgeLord']]], acts=None, rows3=True),   # v2.51h 성좌 거상 · 구름마루 군주
    'field60': dict(cols=[[['fduneJackal', 'fcanyonBoar']]], acts=None, rows3=True),   # v2.53b 모래 자칼 + 칼날멧돼지
    'field61': dict(cols=[[['fcliffQuill', 'ficeShard']], [['ffaultGiant']]], acts=None, rows3=True),   # v2.53b 벼랑 가시 + 얼음 조각 · 단층 거인
    'field62': dict(cols=[[['fvineSprout', 'fmarshSpawn']]], acts=None, rows3=True),   # v2.53b 덩굴 새싹 + 새끼 늪슬라임
    'field64': dict(cols=[[['ftb_goblinKing']], [['ftb_moonWolfKing']]], acts=None, rows3=True),   # v2.54b 찐 보스 고블린 · 달을
    'field65': dict(cols=[[['ftb_ironJaw']], [['ftb_cryptLich']]], acts=None, rows3=True),   # v2.54b 찐 보스 폐광의 · 묘지의
    'field66': dict(cols=[[['ftb_blackmaneChief']], [['ftb_quarryColossus']]], acts=None, rows3=True),   # v2.54b 찐 보스 검은갈기 · 깨어난
    'field67': dict(cols=[[['ftb_sunPharaoh']], [['ftb_topazGiant']]], acts=None, rows3=True),   # v2.54b 찐 보스 태양신의 · 단층의
    'field68': dict(cols=[[['ftb_brineTitan']], [['ftb_frostTrollKing']]], acts=None, rows3=True),   # v2.54d 찐 보스 소금 광갱 · 뿌리굴
    'field69': dict(cols=[[['ftb_sluiceBehemoth']], [['ftb_brassColossus']]], acts=None, rows3=True),   # v2.54d 찐 보스 수문 · 천문 회랑
    'field70': dict(cols=[[['ftb_iceEmpress']], [['ftb_stormIronwing']]], acts=None, rows3=True),   # v2.54e 찐 보스 거울 성채 · 풍차 요새
    'field71': dict(cols=[[['ftb_jungleGuardian']]], acts=None, rows3=True),   # v2.54e 찐 보스 밀림 사원
    'field72': dict(cols=[[['fmb_goblinCaptain']], [['fmb_silverAlpha']]], acts=None, rows3=True),   # v2.54f 중간보스 고블린 돌격대장 · 은빛 우두머리 늑대
    'field73': dict(cols=[[['fmb_mineForeman']], [['fmb_ossuaryKnight']]], acts=None, rows3=True),   # v2.54f 중간보스 광산 감독 오크 · 납골당지기 해골기사
    'field74': dict(cols=[[['fmb_blackmaneCenturion']], [['fmb_quarryGolem']]], acts=None, rows3=True),   # v2.54f 중간보스 검은갈기 백인대장 · 채석 감독 골렘
    'field75': dict(cols=[[['fmb_tombMummy']]], acts=None, rows3=True),   # v2.54f 중간보스 왕묘 수호 미라
    'field76': dict(cols=[[['fmb_windShaman']], [['fmb_saltOverseer']]], acts=None, rows3=True),   # v2.54g 중간보스 협곡 바람술사 · 소금 갑각 감독
    'field77': dict(cols=[[['fmb_frostrootWarden']], [['fmb_sluiceExecutor']]], acts=None, rows3=True),   # v2.54g 중간보스 얼음뿌리 파수꾼 · 수문 집행관
    'field78': dict(cols=[[['fmb_starWarden']], [['fmb_mirrorCaptain']]], acts=None, rows3=True),   # v2.54g 중간보스 별자리 수호기 · 거울 근위대장
    'field79': dict(cols=[[['fmb_windmillCaptain']], [['fmb_vinePriest']]], acts=None, rows3=True),   # v2.54h 중간보스 풍차 요새 수비대장 · 덩굴 사제
    'field80': dict(cols=[[['fmb_moltenForeman']], [['fmb_obsidianSentinel']]], acts=None, rows3=True),   # v2.54h 중간보스 쇳물 감독 오크 · 흑요석 파수꾼
    'field81': dict(cols=[[['fmb_offeringPriest']], [['fmb_guardianAzure']]], acts=None, rows3=True),   # v2.54h 중간보스 제물의 사제 · 동방 수호자 청린
    'field82': dict(cols=[[['fmb_guardianWhite']], [['fmb_guardianGold']]], acts=None, rows3=True),   # v2.54h 중간보스 서방 수호자 백아 · 남방 수호자 금익
    'field83': dict(cols=[[['fmb_guardianBlack']]], acts=None, rows3=True),   # v2.54h 중간보스 북방 수호자 현갑
    'field84': dict(cols=[[['fchiefBison']]], acts=None, rows3=True),   # v2.54i 족장의 전투 들소
    'field63': dict(cols=[[['fstrandSkeleton', 'fstrandArcher']]], acts=None, rows3=True),   # v2.53b 해협 해골병 + 해골 궁수
    'field50': dict(cols=[[['ficeSlime', 'ffrostArcher']]], acts=None, rows3=True),   # v2.49j 살얼음 응집체 + 빙골 궁수
    'field51': dict(cols=[[['ffrostRider']], [['fpermafrostShield']]], acts=None, rows3=True),   # v2.49j 청빙 돌격기수 · 영구동토 방패병
    'field52': dict(cols=[[['fglacierColossus']]], acts=None, rows3=True),   # v2.49j 청빙 거신
    'field49': dict(cols=[[['fobsidianShield']], [['fcinderGiant']]], acts=None, rows3=True),   # v2.49i 흑요석 방패지기 · 백열의 불씨거인   # v2.49f 서리갈기 우두머리 함께   # v2.48u 잿빛 엄니왕
    'field45': dict(cols=[[['fashBoar']], [['fchainRider']]], acts=None, rows3=True),   # v2.48u 잿빛 멧돼지 · 사슬 늑대기병
    'field43': dict(cols=[[['fsnowWolf', 'fgiantMireSlime']]], acts=None, rows3=True),   # v2.48s 눈늑대 + 거대 늪슬라임
    'field44': dict(cols=[[['ffrostBear']], [['fshellGuard']]], acts=None, rows3=True),   # v2.48s 설원 큰곰 · 등껍질 방패병
    'field39': dict(cols=[[['ficeStagB']], [['ficeStagC']]], acts=None, rows3=True),   # v2.48q 얼음뿔 큰사슴 차림 B·C
    'field40': dict(cols=[[['ffrostTrollB']], [['ffrostTrollC']]], acts=None, rows3=True),   # v2.48q 서리 숲트롤 차림 B·C
    'field41': dict(cols=[[['fmarshJavelineerB']], [['fmarshJavelineerC']]], acts=None, rows3=True),   # v2.48q 습지 투창병 차림 B·C
    'field42': dict(cols=[[['fcarapaceCrabB']], [['fcarapaceCrabC']]], acts=None, rows3=True),   # v2.48q 갑각 늪게 차림 B·C
    'field37': dict(cols=[[['fashSlinger', 'fpowderRunner']]], acts=None, rows3=True),   # v2.48p 고원 투석꾼 + 화약통 돌격병
    'field38': dict(cols=[[['fironOrc']]], acts=None, rows3=True),   # v2.48p 무쇠갑옷 오크
    'field17': dict(cols=[[['fshellToad']], [['fstoneSpirit']]], acts=None, rows3=True),   # v2.40i 바위두꺼비 + 바위 정령
    'field18': dict(cols=[[['fcanyonRider']], [['ficeStag']]], acts=None, rows3=True),
    'field19': dict(cols=[[['ffrostTroll']], [['fmarshJavelineer']]], acts=None, rows3=True),
    'field27': dict(cols=[[['fobsidianGuard']], [['fchainEnforcer']]], acts=None, rows3=True),   # v2.41p 흑철 친위병 + 사슬 집행자
    'field28': dict(cols=[[['fabyssMage']], [['fhexBellringer']]], acts=None, rows3=True),   # v2.41p 심연 마도사 + 흑마력 종지기
    'field29': dict(cols=[[['fironBreaker']]], acts=None, rows3=True),   # v2.41p 강철 파성장(철벽령 수문장)
    'field30': dict(cols=[[['fboneArchduke']], [['fblightBeast']]], acts=None, rows3=True),
    'field31': dict(cols=[[['fabyssDevourer']]], acts=None, rows3=True),
    'field32': dict(cols=[[['fdemonKingP1']], [['fdemonKingP2']]], acts=None, rows3=True),   # v2.47b 칠흑의 마왕 1·2형태   # v2.44d 심연 포식수   # v2.41u 백골 대공 + 역병 짐승
    'field24': dict(cols=[[['fbronzeSentinel']], [['flodestoneOrb']]], acts=None, rows3=True),   # v2.41i 청동 태엽파수 + 자력 파편구
    'field25': dict(cols=[[['fcragIbex']], [['fgaleRider']]], acts=None, rows3=True),   # v2.41i 절벽 뿔산양 + 칼바람 매기수
    'field26': dict(cols=[[['ftempestRoc']]], acts=None, rows3=True),   # v2.41i 폭풍바위 거조
    'field23': dict(cols=[[['fwreckBrute']], [['fprismCaster']]], acts=None, rows3=True),   # v2.40u 난파선 철갑거구 + 거석 투광기
    'field22': dict(cols=[[['fthornBrute']], [['fbrineHound']]], acts=None, rows3=True),   # v2.40t 가시 덩치 + 염수 아귀개
    'field21': dict(cols=[[['fjungleStalker']], [['fblowgunner']]], acts=None, rows3=True),   # v2.40q 밀림 표범 + 독침 사냥꾼
    'field20': dict(cols=[[['fcarapaceCrab']], [['fsulfurBomber']]], acts=None, rows3=True),   # v2.40k 갑각 늪게 + 유황 불씨벌레   # v2.40j 서리 숲트롤 + 습지 투창병   # v2.40i 협곡 늑대기수 + 얼음뿔 큰사슴   # v2.40g 묘지 미라 + 강철 방패잡이   # 사막: 전갈 + 모래 도적
    'raid_goblin': dict(cols=[[['ogre']], [['bomber', 'slinger'], ['wolfrider']]], acts=PACK_ACTS, rows3=True),   # 동문 고블린 침공
    # 파일 수 한도 때문에 종족별로 꼭 나누지 않고 한 변 4096 안에서 합친다
    'raid_nw': dict(cols=[[['skeleton', 'skelarcher', 'orc'], ['orcjav', 'wraith']]], acts=PACK_ACTS, rows3=True),   # 북문 해골·망령 + 서문 오크
    'raid_beast': dict(cols=[[['wolf', 'boar'], ['bear']]], acts=PACK_ACTS, rows3=True),   # 남문 야수
    'raid_boss2': dict(cols=[[['bearboss', 'ogreboss']]], acts=PACK_ACTS, rows3=True),   # 남문 대장(+ 나중에 서문 대장이 옆에: 칸 256 둘 = 4096×3072). 마지막 남은 파일 자리
    'raid_boss': dict(cols=[[['skelboss', 'gobboss']]], acts=PACK_ACTS, rows3=True),   # 성문 대장들(북문 해골 군주 + 동문 화약 두목). v2.38h: 웹 묶음에서 units.json 둘을 빼 파일 자리 2개를 냄 — 이 파일이 1개, 남은 1개는 다음 대장용
}
# 키를 재는 기준 프레임(검을 든 프레임은 키가 크게 재진다): 번호, 또는 'mid'(가운데 값). 피격은 젖힌 자세라 조금 보정.
REF = {'idle': 'mid', 'walk': 'mid', 'run': 'mid', 'atkA': -1, 'atkB': -1, 'atkC': -1, 'atkD': -1, 'atkH': -1, 'die': 0, 'hitM': (0, .96), 'spec': (0, 1.1)}

def components(band):
    hh, ww = band.shape; lab = np.zeros((hh, ww), np.int32); k = 0; sizes = []; cxs = []
    ys, xs = np.where(band)
    for y, x in zip(ys.tolist(), xs.tolist()):
        if lab[y, x]: continue
        k += 1; lab[y, x] = k; q = deque([(y, x)]); cnt = 0; sx = 0
        while q:
            a, b = q.popleft(); cnt += 1; sx += b
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy = a + dy; xx = b + dx
                    if 0 <= yy < hh and 0 <= xx < ww and band[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = k; q.append((yy, xx))
        sizes.append(cnt); cxs.append(sx / cnt)
    return lab, sizes, cxs

def load(path):
    im = Image.open(path).convert('RGBA'); arr = np.array(im)
    if (arr[:, :, 3] < 250).mean() < .05:      # 투명 배경이 아니면 검정을 지운다
        dark = arr[:, :, :3].max(2) < 14
        arr[dark, 3] = 0
    arr[arr[:, :, 3] < CUT] = 0
    return arr

def frames_of(arr, n):
    """한 줄 시트에서 인물 n개를 덩어리로 떼어 [(조각, 칸 중심 기준 x0, 바닥 y)] 로 돌려준다."""
    mask = arr[:, :, 3] > 0
    ys = np.where(mask.any(1))[0]; y0, y1 = ys[0], ys[-1] + 1
    band = mask[y0:y1]; lab, sizes, cxs = components(band)
    if len(sizes) < n: raise SystemExit('인물 수가 모자람: %d < %d' % (len(sizes), n))
    big = sorted(np.argsort(sizes)[-n:].tolist(), key=lambda l: cxs[l]); cen = [cxs[l] for l in big]
    owner = np.zeros(len(sizes) + 1, int)
    for l in range(1, len(sizes) + 1):
        owner[l] = int(np.argmin([abs(cxs[l - 1] - c) for c in cen])) if sizes[l - 1] >= 12 else -1
    own = owner[lab]; cw = arr.shape[1] / n; out = []
    for i in range(n):
        m = (lab > 0) & (own == i); xs = np.where(m.any(0))[0]; yy = np.where(m.any(1))[0]
        x0, x1, t, b = xs[0], xs[-1] + 1, yy[0], yy[-1] + 1
        sub = arr[y0:y1][t:b, x0:x1].copy(); sub[~m[t:b, x0:x1]] = 0
        out.append((Image.fromarray(sub), x0 - (i + .5) * cw, b - t))
    return out

def build_row(path, n, act):
    arr = load(path); fr = frames_of(arr, n)
    ref = REFU.get(act, REF.get(act, 'mid'))
    if ref == 'mid': stand = float(np.median([f[2] for f in fr]))
    elif isinstance(ref, tuple): stand = fr[ref[0]][2] / ref[1]
    else: stand = fr[ref][2]
    s = STAND / (stand * UNITS[UNIT].get('dfrac', {}).get(DIRNOW, 1))   # v2.43e dfrac: 한 칸 높이 중 사람 키 비율(수레까지 든 그림은 사람만 STAND 가 되게)
    cells = []; lo = 1e9; hi = -1e9
    scaled = []
    for im, offx, h in fr:
        w2, h2 = max(1, round(im.width * s)), max(1, round(im.height * s))
        sm = im.resize((w2, h2), Image.LANCZOS); a = np.array(sm); a[a[:, :, 3] < 128] = 0; a[a[:, :, 3] >= 128, 3] = 255
        sm = Image.fromarray(a); x = offx * s
        scaled.append((sm, x)); lo = min(lo, x); hi = max(hi, x + w2)
    # 칸 밖으로 나가면 줄 전체를 같이 민다(프레임 사이 위치는 유지)
    shift = 0; ydown = 0
    af = UNITS[UNIT].get('afrac', {}).get(DIRNOW)   # v2.43e 기준점을 덩어리 안의 한 점(사람 발)에: (가로 비율, 세로 비율)
    if af:
        shift = -float(np.mean([x + af[0] * sm.width for sm, x in scaled]))
        ydown = round((1 - af[1]) * float(np.median([sm.height for sm, _ in scaled])))
    if lo + shift < -AX + 1: shift = -AX + 1 - lo
    if hi + shift > CELL - AX - 1: shift = CELL - AX - 1 - hi
    row = Image.new('RGBA', (CELL * n, CELL))
    for i, (sm, x) in enumerate(scaled):
        cell = Image.new('RGBA', (CELL, CELL))
        cell.alpha_composite(sm, (max(0, min(CELL - sm.width, round(AX + x + shift))), max(0, min(CELL - sm.height, AY - sm.height + ydown))) if sm.width <= CELL and sm.height <= AY + ydown else (0, 0))
        row.paste(cell, (i * CELL, 0))
    return row, stand

DIRNOW = None
def source(direction, act):
    act = UNITS[UNIT].get('actsrc', {}).get(act, act)   # v2.43e 다른 이름의 원본(행상 수레 끌기: walk·run ← pull)
    names = [act] + [k for k, v in ALIAS.items() if v == act]
    srcname = UNITS[UNIT].get('src', UNIT)   # src: 다른 유닛의 원본을 그대로 쓰는 유닛(들판용 fwolf 등)
    mine = (lambda d: '_' not in d) if UNIT == 'knight' else (lambda d: d.endswith('_' + srcname))   # codex6_goblin 처럼 밑줄 뒤가 유닛 이름
    folders = sorted((d for d in os.listdir(SRC) if d.startswith('codex') and mine(d)), reverse=True)   # 나중 차수(codex5a …)가 먼저
    for nm in names:
        for p in [os.path.join(SRC, d, 'raw_%s_%s.png' % (direction, nm)) for d in folders] + ([os.path.join(SRC, 'raw_%s' % direction, nm + '.png')] if UNIT == 'knight' else []):
            if os.path.exists(p): return p

def build_unit(unit):
    """한 유닛의 시트를 만들고 units.json 에 들어갈 정보를 돌려준다(원본이 없으면 None)."""
    report = {}; built = {}
    for act, (n, ms, imp) in ACTS.items():
        rows = {}
        for d in DIRS:
            global DIRNOW; DIRNOW = d
            p = source(d, act)
            if not p: continue
            try: rows[d], _ = build_row(p, n, act)
            except SystemExit as e: print('건너뜀', unit, d, act, e)
        if 'front' not in rows:
            print('정면 그림 없음:', unit, act); continue
        pick = lambda *order: next(rows[d] for d in order if d in rows)
        five = [pick('front'), pick('frontside', 'side', 'front'), pick('side', 'frontside', 'front'), pick('backside', 'back', 'side', 'front'), pick('back', 'backside', 'front')]
        sheet = Image.new('RGBA', (CELL * n, CELL * 5))
        for r, im in enumerate(five): sheet.paste(im, (0, r * CELL))
        sheet.save(os.path.join(PREVIEW, '%s_%s.png' % (unit, act)))   # 동작별 한 장(미리 보기·영상용, 게임에는 안 실림)
        built[act] = sheet
        report[act] = {'n': n, 'ms': ms, **({'imp': imp} if imp is not None else {}), 'dirs': sorted(rows)}
    # 게임용: 동작 여러 개를 세로로 쌓아 묶는다(웹 묶음 파일 수 한도 때문). 동작 하나 = 5줄, at = 몇 번째 묶음인지.
    # v2.47g 다른 유닛 이름이 이 유닛 이름으로 시작해도(wizard → wizard_female) 남의 시트는 지우지 않는다
    others = [u + '_' for u in UNITS if u != unit and u.startswith(unit + '_')]
    for old in os.listdir(OUT):
        if old.endswith('.png') and old.startswith(unit + '_') and not any(old.startswith(o) for o in others): os.remove(os.path.join(OUT, old))
    if 'idle' not in built and not UNITS[unit].get('noidle'): return None
    for name, acts in GROUPS.items():
        acts = [a for a in acts if a in built]
        if not acts: continue
        big = Image.new('RGBA', (CELL * max(ACTS[a][0] for a in acts), CELL * 5 * len(acts)))
        for i, a in enumerate(acts):
            big.paste(built[a], (0, i * CELL * 5)); report[a].update(sheet=name, at=i)
        big.save(os.path.join(OUT, '%s_%s.png' % (unit, name)), optimize=True)
    for k, v in report.items(): print(unit, k, v)
    return {'cell': CELL, 'ax': AX, 'ay': AY, 'acts': {k: {x: v[x] for x in v if x != 'dirs'} for k, v in report.items()}}

def main():
    global UNIT, CELL, AX, AY, STAND, ACTS, GROUPS, CUT, REFU
    os.makedirs(OUT, exist_ok=True); os.makedirs(PREVIEW, exist_ok=True); meta = {}
    for unit, c in UNITS.items():
        UNIT, CELL, AX, AY, STAND, ACTS, GROUPS = unit, c['cell'], c['ax'], c['ay'], c['stand'], c['acts'], c['groups']
        CUT = c.get('cut', 128); REFU = c.get('ref', {})
        info = build_unit(unit)
        if info: meta[unit] = info
    # 종족 묶음: 웹 묶음 파일 수 한도(512 미만) 때문에 침공 역할 그림은 종족당 한 파일로 합친다.
    # 폰 메모리를 아끼려고 ① 3방향만 그린 졸개는 5줄 중 복사본 2줄을 빼고(rows) ② 침공에서 쓰는 동작(PACK_ACTS)만 싣는다.
    for pack, cfg in PACKS.items():
        cols = cfg['cols']; parts = {}
        for u in [u for col in cols for row in col for u in row]:
            p = os.path.join(OUT, u + '_all.png')
            if u not in meta or not os.path.exists(p): continue
            c = meta[u]['cell']; a = np.array(Image.open(p).convert('RGBA')); acts = meta[u]['acts']
            order = sorted(acts, key=lambda k: acts[k]['at']); blocks = {k: a[acts[k]['at'] * 5 * c:(acts[k]['at'] + 1) * 5 * c] for k in order}
            three = (cfg['rows3'] or u in cfg.get('rows3u', ())) and all((b[c:2 * c] == b[2 * c:3 * c]).all() and (b[3 * c:4 * c] == b[4 * c:5 * c]).all() for b in blocks.values())
            keep = [k for k in order if cfg['acts'] is None or k in cfg['acts'] or k in UNITS[u].get('extra', ())]; out = []
            for i, k in enumerate(keep):
                b = blocks[k]; out.append(np.concatenate([b[0:c], b[2 * c:3 * c], b[4 * c:5 * c]]) if three else b); acts[k]['at'] = i
            for k in order:
                if k not in keep: del acts[k]
            if three: meta[u]['rows'] = [0, 1, 1, 2, 2]
            parts[u] = Image.fromarray(np.concatenate(out)); os.remove(p)
        if not parts: continue
        x0 = 0; pos = {}; H = 0
        for col in cols:                        # 기둥 → 그 안의 줄 → 줄 안에서 옆으로
            y = 0; cw = 0
            for row in col:
                x = x0; rh = 0
                for u in row:
                    if u not in parts: continue
                    pos[u] = (x, y); x += parts[u].width; rh = max(rh, parts[u].height)
                y += rh; cw = max(cw, x - x0)
            x0 += cw; H = max(H, y)
        big = Image.new('RGBA', (x0, H))
        for u, im in parts.items(): big.paste(im, pos[u]); meta[u].update(file=pack + '.png', ox=pos[u][0], oy=pos[u][1])
        big.save(os.path.join(OUT, pack + '.png'), optimize=True); print('묶음', pack, big.size, '%.1fM 화소' % (big.width * big.height / 1e6), list(parts))
    # 기사 두 장(move·atk)을 옆으로 붙여 한 파일로(웹 묶음 파일 수 한 자리). 높이는 그대로 4800, 넓이 3072×4800 = 1475만 화소(아이폰 한도 1677만 안). 동작마다 ox 로 제 기둥을 가리킨다.
    for mu in ['knight'] + [u for u, c in UNITS.items() if c.get('merge')]:
        ku = meta.get(mu); ps = [(s, os.path.join(OUT, '%s_%s.png' % (mu, s))) for s in ('move', 'atk')]
        if ku and all(os.path.exists(p) for _, p in ps):
            ims = [(s, p, Image.open(p).convert('RGBA')) for s, p in ps]
            big = Image.new('RGBA', (sum(i.width for _, _, i in ims), max(i.height for _, _, i in ims))); x = 0
            for s, p, im in ims:
                big.paste(im, (x, 0))
                for a in ku['acts'].values():
                    if a['sheet'] == s: a['ox'] = x
                x += im.width; os.remove(p)
            ku.update(file=mu + '.png', ox=0, oy=0); big.save(os.path.join(OUT, mu + '.png'), optimize=True); print('묶음', mu, big.size, '%.1fM 화소' % (big.width * big.height / 1e6))
    json.dump(meta, open(os.path.join(OUT, 'units.json'), 'w'), ensure_ascii=False, indent=1)
    open(os.path.join(ROOT, 'game', 'js', 'art_dir_astra_file_meta.js'), 'w').write('// 아스트라 시험 그림 정보(tools/astra_knight_build.py 가 만든다).\nwindow.DIR_ASTRA_META = ' + json.dumps(meta, ensure_ascii=False) + ';\n')

if __name__ == '__main__': main()
