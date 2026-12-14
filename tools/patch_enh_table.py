#!/usr/bin/env python3
"""강화 능력치 표: +1부터 바로 +1(무기 0,1,1,2 / 갑옷 0,1,1,1, +4부터는 그대로). 쓰기: patch_enh_table.py game"""
import sys
p=sys.argv[1]+'/js/data.js'; s=open(p).read()
new_w="weaponTable: [0, 1, 1, 2, 5, 6, 8, 14, 16, 19, 23, 27, 32],"
new_a="armorTable:  [0, 1, 1, 1, 3, 4, 5, 8, 9, 11, 13, 15, 18],"
if new_w in s and new_a in s: print('already'); sys.exit(0)
a="weaponTable: [0, 0, 1, 1, 5, 6, 8, 14, 16, 19, 23, 27, 32],"; c="armorTable:  [0, 0, 0, 1, 3, 4, 5, 8, 9, 11, 13, 15, 18],"
if a not in s or c not in s: print('못 찾음: 강화 표'); sys.exit(1)
open(p,'w').write(s.replace(a,new_w).replace(c,new_a)); print('patched')
