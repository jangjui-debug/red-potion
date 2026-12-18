#!/bin/zsh
# 안티그라비티: 33부(마왕성 다음 단계 구현 주문서). 2026-12-18 주인 텔레그램 "둘다 추천대로 해줘"(안티 ① 33부 마왕성 4단계 설계).
cd /Volumes/Workspace/게임작업/rpg/붉은물약 || exit 1
source tools/_agy_common.sh
rm -f /private/tmp/claude-501/s/193312743248/scratchpad/_agy_33.done
~/.local/bin/agy --model gemini-4-carbon-high -p "$COMMON

먼저 끝까지 읽어라: docs/design/설계_25부_마왕성_엔드컨텐츠_안티.md(전체 6단계 구상), docs/design/설계_29부_마왕성_2단계_외성역공성_안티.md, docs/design/설계_31부_마왕성_3단계_안티.md(끝 '주인 결정' 포함), docs/design/지시서_27부_마왕_군단장_생김새_안티.md, game/v2.30_변경내역.md 의 v2.44a~v2.44d.

지금 상태(3단계 끝): 최고 레벨 60. 전초 세 곳, 합동 공성 야영지(siege_camp), 외성 역공성(horde_cave.js window.OuterSiege), 네 날개(horde_cave.js window.DemonWings: demon_wing_north/west/east/south, 봉인 기둥 → 날개 기믹 → 군단장 4종, 네 날개 맞물림 c.wing.conq, 지름길, 집중 날개, 4날개 완주 보너스, 군단 인장 legionSeal, 본부 공방 군단장 ★ 제작식) 완성. 마왕(칠흑의 마왕)과 그 앞 단계는 아직 없음. 마왕 그림은 코덱스가 이미 그려 둠(art-source/astra_knight/codex121_demonKing_p1, codex122_demonKing_p2 — 읽지 못하면 추정이라고 적어라).
아직 안 한 31부 작업 5(자동 사냥이 네 날개를 차례로 깨기·여러 파티·본부 파견·세계지도 첨탑 불꽃 넷)는 Claude가 곧 만든다고 보고 써라.

이번 일: 25부 구상에서 3단계 다음 '한 단계'(4단계)만 Claude가 반나절 단위로 바로 옮길 수 있는 33부 구현 주문서로 써라. 31부와 같은 형식. 코드는 쓰지 않는다. 코드를 직접 읽고(읽지 않은 것은 추정이라고 적어라) 파일·함수·줄 번호·자료 모양을 짚어라.

읽을 곳: game/js/horde_cave.js(OuterSiege, DemonWings, CaveRooms), game/js/game.js(siegeState, cleanDemonSiege, wingAccess, enterDemonWing, clearDemonWing, autoHuntApi.cave), game/js/auto_hunt.js, game/js/data.js(DEMON_WINGS, DEMON_WING_RULES, DEMON_WING_PHASES, OUTER_GATE_PHASES, GEAR_TIER_TABLE), game/js/guild_hq.js·hq_live.js, game/js/worldmap.js.

원칙(주인 확정): 몹은 항상 대량 무리, 맞으며 버티고 치고받는 난전. 답답한 것 피하기, 시원시원하게. 폰 먼저(긴 설명 창 금지, 굵은 단추). 빨강은 주인공·물약 전용. 시스템 먼저, 밸런스는 나중('처음 값' 표시). 장기 방향은 채널형 작은 MMO라 여러 명 구조로. 새 3D 동작 만들지 않음, 그림은 코덱스 이미지 생성.

써야 할 것:
1. 이번 단계 범위와 뒤로 미루는 것, 네 날개를 깬 뒤 어디로 어떻게 들어가는지(날개 정복 조건).
2. 맵: 크기, 좌표 배치도, 맵 투어 통짜 막기 규칙(가로+세로 100 이상이면 통짜 바닥 캔버스를 안 만든다는 점 포함).
3. 전투 흐름: 단계별 목표, 이기고 지는 조건, 한 판 길이, 다시 하기·주간 규칙, 재활용할 엔진과 이유.
4. 적 편성과 동시 활성 상한(근거 계산).
5. 아군·자동 사냥 범위·여러 파티 합류.
6. 보스(27부 생김새 중 누구): 페이즈·예고 패턴·부하·보상.
7. 보상과 저장(p.demonSiege 이어서, 옛 저장 기본값).
8. 그림: 새로 그릴 것과 재활용할 것.
9. 작업 순서 반나절 단위 4~6개(고칠 파일·끝났다는 기준·jsc 자동 검사).
10. 위험한 점 3가지와 주인에게 물을 질문 3개(각각 추천 답과 이유)." < /dev/null > docs/design/설계_33부_마왕성_4단계_안티.md 2> /private/tmp/claude-501/s/193312743248/scratchpad/_agy_33.log
echo "DONE $?" > /private/tmp/claude-501/s/193312743248/scratchpad/_agy_33.done
