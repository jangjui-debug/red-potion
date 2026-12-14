"""patch_mob3d_hold.py <game 폴더> : 3D 몬스터 그림을 '보류'로 돌린다(2026-12-04 사용자 "우선은 빼").
그림 파일과 등록표는 그대로 두고, js/art_dir3d_hold.js 에 적힌 유닛만 3D 묶음에서 빼서 기본 그림으로 나오게 한다.
여러 번 돌려도 같다. 코덱스 작업본을 본판에 넣은 뒤 다시 돌린다. 되돌리려면 art_dir3d_hold.js 의 목록을 비운다."""
import sys, os
g = sys.argv[1]
HOLD = ['goblin', 'rockGob', 'orc', 'orcSpear', 'ogre', 'gobChief', 'skeleton', 'skelSoldier', 'skelarcher']
open(g + '/js/art_dir3d_hold.js', 'w', encoding='utf-8').write(
    '// 3D 그림을 골라도 기본 그림으로 나오게 보류한 유닛(모델 품질을 올린 뒤 목록에서 뺀다).\nwindow.DIR3D_HOLD = ' + repr(HOLD).replace("'", '"') + ';\n')
p = g + '/js/art_dir.js'; s = open(p, encoding='utf-8').read()
if 'DIR3D_HOLD' not in s:
    a = "      set.units = units || {};\n"
    assert s.count(a) == 1
    s = s.replace(a, a + "      if (name === '3d' && window.DIR3D_HOLD) { set.units = {...set.units}; for (const kind of window.DIR3D_HOLD) delete set.units[kind]; }\n")
    open(p, 'w', encoding='utf-8').write(s)
p = g + '/index.html'; s = open(p, encoding='utf-8').read()
if 'art_dir3d_hold.js' not in s:
    lines = [l for l in s.split('\n') if 'js/art_dir.js' in l]
    assert len(lines) == 1, lines
    s = s.replace(lines[0], lines[0].replace('js/art_dir.js', 'js/art_dir3d_hold.js') + '\n' + lines[0])
    open(p, 'w', encoding='utf-8').write(s)
print('HOLD OK', len(HOLD))
