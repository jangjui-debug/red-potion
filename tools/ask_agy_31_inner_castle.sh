#!/bin/zsh
# 안티그라비티: 31부(마왕성 3단계 — 내성·마왕전 구현 주문서). 2026-12-18 주인 세션 "안티한테 둘다 시켜~".
cd /Volumes/Workspace/게임작업/rpg/붉은물약 || exit 1
source tools/_agy_common.sh
rm -f /private/tmp/claude-501/s/193312743248/scratchpad/_agy_31.done
~/.local/bin/agy --model gemini-4-carbon-high -p "$COMMON

먼저 끝까지 읽어라: docs/design/설계_25부_마왕성_엔드컨텐츠_안티.md(전체 6단계 구상), docs/design/설계_26부_마왕성_1단계_구현주문서_안티.md, docs/design/설계_28부_재의철벽령_사냥터_안티.md, docs/design/설계_29부_마왕성_2단계_외성역공성_안티.md(끝 '주인 결정' 포함), docs/design/지시서_27부_마왕_군단장_생김새_안티.md, game/v2.30_변경내역.md 의 v2.41m~v2.42e.

지금 상태(2단계 끝): 최고 레벨 60. 전초 세 곳(iron_ridge, skull_strait, black_tide) 개통, 합동 공성 야영지(siege_camp). 외성 역공성(horde_cave.js 의 window.OuterSiege, 72x48 siege 마당, 공성추·포대·노포·노획 포대, 수문장 outerGateLord 3페이즈, 주간 보상, 자동 사냥이 1~4단계를 스스로 깸) 완성. 마왕성 내성·마왕은 아직 없음. 마왕군 그림 7종 모두 게임에 있음.

이번 일: 25부 구상의 3단계 이후(내성 진입 → 마왕전, 25부가 3~6단계로 나눴다면 그중 '다음 한 단계'만)를 Claude가 반나절 단위로 바로 옮길 수 있는 31부 구현 주문서로 써라. 29부와 같은 형식. 코드는 쓰지 않는다. 코드를 직접 읽고(읽지 않은 것은 추정이라고 적어라) 파일·함수·줄 번호·자료 모양을 짚어라.

읽을 곳: game/js/horde_cave.js(OuterSiege, CaveRooms, 던전 층), game/js/game.js(enterOuterSiege, siegeAction, demonSiege 저장, autoHuntApi.cave), game/js/auto_hunt.js(siege 목표), game/js/data.js(OUTER_SIEGE, OUTER_GATE_PHASES, DEMON_SIEGE_ROUTES, GEAR_TIER_TABLE 6), game/js/guild_hq.js·hq_live.js.

원칙(주인 확정): 몹은 항상 대량 무리, 맞으며 버티고 치고받는 난전. 답답한 것 피하기, 시원시원하게. 폰 먼저(긴 설명 창 금지, 굵은 단추). 빨강은 주인공·물약 전용. 시스템 먼저, 밸런스는 나중('처음 값' 표시). 장기 방향은 채널형 작은 MMO라 여러 명 구조로. 새 3D 동작 만들지 않음, 그림은 코덱스 이미지 생성.

써야 할 것:
1. 이번 단계 범위와 뒤로 미루는 것, 외성 정문을 깬 뒤 어디로 어떻게 들어가는지.
2. 맵: 크기, 좌표 배치도, 맵 투어 통짜 막기 규칙.
3. 전투 흐름: 단계별 목표, 이기고 지는 조건, 한 판 길이, 다시 하기·주간 규칙, 재활용할 엔진과 이유.
4. 적 편성과 동시 활성 상한(근거 계산).
5. 아군·자동 사냥 범위·여러 파티 합류.
6. 보스(27부 생김새 중 누구 — 이번 단계가 마왕이면 마왕): 페이즈·예고 패턴·부하·보상.
7. 보상과 저장(data.demonSiege 이어서, 옛 저장 기본값).
8. 그림: 새로 그릴 것과 재활용할 것.
9. 작업 순서 반나절 단위 4~6개(고칠 파일·끝났다는 기준·jsc 자동 검사).
10. 위험한 점 3가지와 주인에게 물을 질문 3개(각각 추천 답과 이유)." < /dev/null > docs/design/설계_31부_마왕성_3단계_안티.md 2> /private/tmp/claude-501/s/193312743248/scratchpad/_agy_31.log
echo "DONE $?" > /private/tmp/claude-501/s/193312743248/scratchpad/_agy_31.done
