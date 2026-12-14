# usage: patch_bolt_gate3.py <game dir> — patch_door_face.py 다음. 3칸 빗장 문을 큰 문 한 장(bolt_gate3_0/1)으로 그린다.
import sys,io
d=sys.argv[1]
def patch(path,pairs,mark):
    s=io.open(path,encoding='utf-8').read()
    if mark in s: print('already',path); return
    for a,b in pairs:
        assert a in s,a[:50]
        s=s.replace(a,b,1)
    io.open(path,'w',encoding='utf-8').write(s); print('patched',path)
patch(d+'/js/art_px.js',[
 ("bolt_door_0 bolt_door_1 ","bolt_door_0 bolt_door_1 bolt_gate3_0 bolt_gate3_1 "),
 ("    if (name==='brazier_flame') anchor=[12,21];","    if (name==='brazier_flame') anchor=[12,21];\n    if (name.startsWith('bolt_gate3')) anchor=[56,90];"),
],'bolt_gate3')
patch(d+'/js/game.js',[
 ("        for (const at of o.cells?.map(k=>MD.center(L,k)) || [o.at]) paint(at,...art,0,doorFace);",
  "        const gate3=o.type==='bolt' && o.cells?.length===3 && 'maze/common/'+art[1].replace('bolt_door','bolt_gate3');\n        if (gate3 && PX.has(gate3)) paint(MD.center(L,o.cells[1]),'common',art[1].replace('bolt_door','bolt_gate3'),0,doorFace);\n        else for (const at of o.cells?.map(k=>MD.center(L,k)) || [o.at]) paint(at,...art,0,doorFace);"),
],'bolt_gate3')
