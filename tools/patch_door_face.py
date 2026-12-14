# usage: patch_door_face.py <game dir> — 빗장 문이 통로를 가로지르는 방향에 맞게 좌우를 뒤집는다(Claude 맵 점검)
import sys,io
d=sys.argv[1]
def patch(path,pairs,mark):
    s=io.open(path,encoding='utf-8').read()
    if mark in s: print('already',path); return
    for a,b in pairs:
        assert a in s,a[:50]
        s=s.replace(a,b,1)
    io.open(path,'w',encoding='utf-8').write(s); print('patched',path)
patch(d+'/js/maze_paint.js',[
 ("  function draw(g,folder,name,x,y) {","  function draw(g,folder,name,x,y,face=1) { // doorFace"),
 ("PIXEL_ENV.draw(g,key,x,y,1,1,null,wall?16:0);return;","PIXEL_ENV.draw(g,key,x,y,1,face,null,wall?16:0);return;"),
],'doorFace')
patch(d+'/js/game.js',[
 ("    const paint=(at,folder,name,dy=0)=>{\n      const [x,y]=toScreen(...at);\n      if (visible(x,y)) MAZE_PAINT.draw(cx,folder,name,x,y+dy);",
  "    const paint=(at,folder,name,dy=0,face=1)=>{\n      const [x,y]=toScreen(...at);\n      if (visible(x,y)) MAZE_PAINT.draw(cx,folder,name,x,y+dy,face);"),
 ("        for (const at of o.cells?.map(k=>MD.center(L,k)) || [o.at]) paint(at,...art);",
  "        // 빗장 문 그림은 x축을 따라 선 한 방향뿐이라, 칸이 y축으로 늘어선 문(doorFace)은 좌우를 뒤집는다.\n        const doorFace=o.type==='bolt' && o.cells?.length>1 && o.cells[0]%L.width===o.cells[1]%L.width ? -1 : 1;\n        for (const at of o.cells?.map(k=>MD.center(L,k)) || [o.at]) paint(at,...art,0,doorFace);"),
],'doorFace')
