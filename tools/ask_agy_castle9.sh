#!/bin/zsh
# 안티그라비티: 새 성 설계 9부 — 본편 옮기기 1걸음 상세 작업서. 2026-12-16 주인: 안티 다음 일 3가지에 '1번부터 순서대로 시켜줘'(1번).
cd /Volumes/Workspace/게임작업/rpg/붉은물약 || exit 1
rm -f /tmp/_agy_castle9.done
source tools/_agy_common.sh
~/.local/bin/agy --model gemini-4-carbon-high -p "$COMMON

네가 설계한 '새 성' 1~8부가 모두 주인 승인을 받았다. 이제 5부의 '본편으로 옮기는 순서' 중 1걸음(성 안 걸어 다니기 + 건물 단추 띠 + 기존 본편 창 열기)을 코딩 담당(Claude)이 바로 구현할 수 있게, 작업 단위로 쪼갠 상세 작업서가 필요하다. 너는 코드를 볼 수 없으므로 아래에 본편 코드의 사실을 적는다. 이 사실에 맞춰 써라.

본편 코드의 사실(game/js/game.js 약 3만7천 줄, data.js):
- 옛 마을은 정사각형 38×38칸이다. data.js 의 TOWNMAP = { rect: {x0:19, y0:19, n:38}, speed: 1.3(마을 안 걷기 배율), talkR: 1.8(말 걸기 거리), spawn, fieldGate, plaza, road, blocks: { inn, depot, well, treasury, tower, regionalTower, guild, stall, cart, smithy, shop, bench … 각 [x, y, w, h] }, spots: [ { id, name, at:[x,y], opens } … ] }.
- spots 의 opens 값이 여는 창이다: 'depot'(물약 창고) · 'vault'/'treasury'(개인 창고·금고) · 'build'(경비대장·대장장이 — 건물 짓기/강화) · 'tower'(지역 탑) · 'guild'(모험가 길드·훈련장) · 'stages'(의뢰 게시판) · 'shop'(물약 상인·본점) · 'travel'(마부) · 'alchemy'(연금술사) · 'inn'(여관) · 'pass'(관문).
- 마을 그리기·판정 함수: townTileLayout()(38×38 바닥 타일 종류를 칸마다 계산), villageRect(), inTown(x,y), townSpots()(spots 를 세계 좌표로), townRoads()(길목 연결), nearbyTownSpot(p)(talkR 안의 가장 가까운 spot), townSpotAtPointer(sx,sy)(누른 화면 좌표 → 건물 그림의 픽셀 판정 → spot), townBlockCenter(key), townBuildingCenter(kind), townWallItems(), townStructure(key), orderTownRepair(), invadeTown(), townThreat(), updateTownLife()(주민 걸어 다니기).
- 건물 그림: TOWN_BUILDING_ART = { shop, smithy, tower, bench } 와 PX 그림 묶음('town/…'). 건물 단계는 S.world.bld[key], D.BUILDINGS[key].cost.
- 다른 지역에는 '마을 화면'(S.townScreen, 걸어 다니지 않고 상점 단추만 있는 화면; enterTown/exitTown)이 따로 있다.
- 옛 마을에는 성벽·성문·경비 초소·습격(S.sieges, invadeTown) 코드가 이미 있다. 새 성은 이것을 다 대체할 예정이지만 1걸음에서는 건드리지 않는다.
- 저장: 영웅 위치가 마을 안 좌표로 저장되고, 옛 저장을 옮기는 migrateTownPosition(x,y) 이 이미 있다.
- 새 성 쪽: game/js/castle_layouts.js 의 window.CASTLE_LAYOUTS.rect46x36(46×36칸; tiles, gates, towers 자리 56개, buildings{ rect, artRect, door, art … }, raids, enemyRoles …) 와 game/js/castle_lab.js(독립 시험 화면: 자체 격자 68×56, 흐름장, 침공 시뮬레이션, 그림 조각 아틀라스 castle_parts.png 로 성벽·건물·바닥을 깊이 정렬해 그림). 시험 화면은 본편 엔진과 따로 돈다(자체 카메라·자체 그리기).
- 새 화풍 그림은 설정의 시험 단추로 켠다. 본편 기본 그림은 아직 귀여운 옛 화풍이다 — 새 성의 건물·성벽 그림(리얼 화풍)과 옛 화풍 캐릭터가 한 화면에 섞이게 된다.
- 주인의 규칙: 본편이 깨지면 안 된다 → 새 것은 설정의 시험 단추 뒤에(settings.useNewCastle, 기본 꺼짐). 폰 세로 화면 먼저. 시스템 먼저, 밸런스는 나중. 검사는 jsc 로 도는 game/tools/v*.js(화면 없이 논리만) + Mac 화면 캡처.

코딩 담당(Claude)의 의견: (가) 1걸음에서는 본편 엔진에 새 성 '그리기'와 '걷기 판정'만 넣고 방어·침공은 시험 화면에 그대로 둔다. (나) 옛 마을 코드를 고치지 말고 '성 배치 공급자'를 하나 두어(옛 TOWNMAP ↔ 새 CASTLE_LAYOUTS 를 같은 모양으로 내놓음: rect, 막힌 칸, spots, 건물 그림 목록) 기존 함수들이 그것을 읽게 한다. (다) 새 성 그리기는 시험 화면의 그리기 코드를 본편 카메라로 부르는 얇은 다리로 재사용한다(복사하지 않는다). (라) 7부의 단추 띠는 1걸음에서 건물 8채 + 우물만, 단추는 '기존 창 열기'만 넣고 즉시 실행 단추([한 번에 정비] 등)는 2걸음으로 미룬다. 이 의견이 틀렸으면 고쳐라.

과제 — '새 성 설계 9부: 본편 옮기기 1걸음 상세 작업서'를 써라.
1. Claude 의견 (가)~(라) 평가: 좋은 점, 틀렸거나 위험한 점, 더 나은 방식.
2. 1걸음의 범위 한 표: 넣는 것 / 일부러 안 넣는 것(몇 걸음에서 넣는지) / 옛 것 중 그대로 두는 것.
3. 작업 단위 목록(8~14개): 각각 이름, 하는 일 2~3줄, 건드릴 곳(위 함수·데이터 이름으로), 끝났다는 기준(검사 가능한 문장), 앞선 작업. 한 작업은 반나절 안에 끝나는 크기로.
4. 좌표와 크기: 옛 38×38 자리에 46×36(외곽 방어선까지 62×52)을 넣는 방법 — 들판 쪽을 얼마나 밀어내는지, 1걸음에서는 들판을 안 바꾸고 넣는 임시 방법이 있는지, 성문 4곳과 들판 길의 연결.
5. spots 대응표: 옛 spots 15개(위 목록)가 새 성의 어느 건물·어느 단추로 가는지, 새 성에 자리가 없는 것(의뢰 게시판, 마부, 훈련장, 관문, 여관, 지역 탑, 금고함, 급수전)을 어디에 둘지.
6. 화풍이 섞이는 문제: 새 성 그림(리얼)과 옛 화풍 캐릭터·주민이 섞일 때 1걸음에서 할 최소 조치(예: 새 성을 켜면 새 화풍 캐릭터도 같이 켬 / 크기 배율 맞춤).
7. 저장과 되돌리기: 시험 단추를 켰다 껐을 때 영웅 위치·주민·건물 단계가 어떻게 되는지, 저장에 무엇을 더하는지, 옛 저장이 깨지지 않는 조건.
8. 성능: 본편 한 화면에 성 그림 조각(약 2천 개)과 들판이 같이 그려질 때 폰에서 지킬 한도와 줄이는 방법(바닥 미리 굽기, 화면 밖 건너뛰기 등).
9. 검사 계획: jsc 논리 검사 항목 10개 이상(문장으로), 화면 캡처로 볼 장면 5개, 폰에서 주인이 눌러 볼 순서 5단계.
10. 위험 목록 5개와 각각의 대비.
11. 주인이 정해야 할 질문 3개(각각 추천 답)." < /dev/null > docs/design/설계_새성_9부_본편1걸음_안티.md 2> /tmp/_agy_castle9.log
echo "DONE $?" > /tmp/_agy_castle9.done
