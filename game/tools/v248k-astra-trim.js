// v2.48k 땅이 바뀌면 새 화풍 큰 그림(지금 땅·파티가 안 쓰는 장)을 놓는다 — 폰 꺼짐
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const ad=readFile(root+'/js/art_dir.js'),gj=readFile(root+'/js/game.js');
ok(/function trimAstra\(keepKinds\)/.test(ad),'art_dir trimAstra 있음');
ok(/trimAstra\(keep\);/.test(ad),'옛 3D trimCache 도 trimAstra 부름');
ok(/SLICES\.map\.delete\(im\)/.test(ad),'놓는 장의 잘라 둔 칸도 버림');
ok(/ASTRA_HERO\.test\(name\)/.test(ad),'주인공 쪽 그림은 남김');
ok(/!window\.DIR8\?\.astra\) \{ previousArtWorld=null; return; \}/.test(gj),'새 화풍일 때도 땅 바뀜 정리 실행');
ok(/else DIR8\.trimAstra\?\.\(keep\);/.test(gj),'새 화풍은 trimAstra 로');
ok(/잠든 무리 종도/.test(gj),'잠든 무리 종은 남김');
print('v248k-astra-trim 통과 · 단언 '+n+'개');