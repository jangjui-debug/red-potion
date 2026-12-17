#!/bin/zsh
# 안티그라비티: 29부(마왕성 2단계 — 외성 공성 마당 역공성전 구현 주문서). 2026-12-18 주인 텔레그램 5590 "그냥 순서대로 해~".
cd /Volumes/Workspace/게임작업/rpg/붉은물약 || exit 1
rm -f /private/tmp/claude-501/s/193312743248/scratchpad/_agy_29.done
source tools/_agy_common.sh

~/.local/bin/agy --model gemini-4-carbon-high -p "$COMMON

먼저 끝까지 읽어라: docs/design/설계_25부_마왕성_엔드컨텐츠_안티.md(전체 6단계 구상), docs/design/설계_26부_마왕성_1단계_구현주문서_안티.md(1단계, 특히 1번 범위와 끝 '주인 결정'), docs/design/설계_28부_재의철벽령_사냥터_안티.md(끝 '주인 결정'), docs/design/지시서_27부_마왕_군단장_생김새_안티.md, game/v2.30_변경내역.md 의 v2.41m~v2.41s.

지금 상태(1단계 끝): 최고 레벨 60. 세계지도 북서쪽 먹구름·첨탑·번개, 세계지도 '관문 개방' 단추(DEMON_SIEGE_ROUTES, G.openSiegeRoute). 재의 철벽령(iron_ridge, Lv56~58, 512칸, 성벽 잔해 띠 W.barriers·숨은 구석 W.pockets 공용 틀, 수문장 강철 파성장 D.IRON_RIDGE_BOSS) 개통. 합동 공성 야영지(siege_camp, 56칸 안전 진지, 야영지 탭 단추 4개, G.siegeScout) 개통. 마왕성(demon_castle)과 다른 두 전초(skull_strait, black_tide)는 아직 맵 없음. 마왕군 그림 7종(chainEnforcer, abyssMage, obsidianGuard, blightBeast, boneArchduke, ironBreaker, hexBellringer)은 다 있고 앞 5종은 게임에 들어감.

이번 일: 25부 구상의 2단계 '외성 공성 마당 역공성전'을 Claude가 반나절 단위로 바로 옮길 수 있는 29부 구현 주문서로 써라. 26부와 같은 형식(작업 단위, 끝났다는 기준, 자동 검사)으로. 코드는 쓰지 않는다. 코드를 직접 읽고(읽지 않은 것은 추정이라고 적어라) 파일·함수·줄 번호·자료 모양을 짚어라.

읽을 곳: game/js/game.js 의 거점 공성·성벽·침공(본성 성벽 wall, 넘침 침공, 거점 stronghold 관련, frontRules·siegeCount), game/js/horde.js(무리·공성 병종·shots), 던전 엔진(던전 헬프·여러 던전: dungeon.js, enterHordeCave, raidClears), auto_hunt.js(자동 사냥이 새 전투를 어떻게 다룰지), game/js/data.js 의 DEMON_SIEGE_ROUTES·IRON_RIDGE_MONSTERS·IRON_RIDGE_BOSS·WIDE_LANDS.iron_ridge, map_tour.js.

원칙(주인 확정): 몹은 항상 대량 무리, 맞으며 버티고 치고받는 난전. 답답한 것 피하기, 시원시원하게. 폰 먼저(긴 설명 창 금지, 굵은 단추). 빨강은 주인공·물약 전용(몹·지도·효과에 빨강 금지). 시스템 먼저, 밸런스는 나중(숫자는 '처음 값'으로 표시). 장기 방향은 채널형 작은 MMO라 새 코드는 여러 명 구조로.

써야 할 것:
1. 2단계 범위: 무엇을 하고 무엇을 3단계 이후로 미루는지. 합동 공성 야영지에서 외성 정문으로 들어가는 길(지금 connect('siege_camp','demon_castle','마왕성 외성 정문')에 좌표 없음)을 어떻게 여는지.
2. 외성 공성 마당 맵: 크기, 좌표 배치도(성문·성벽·공성 병기 자리·아군 진지·적 증원 문), 맵 투어 검사를 통과할 통짜 막기 규칙.
3. 역공성전 흐름: 단계별(예: 성문 부수기 → 성벽 위 투사체 제압 → 증원 문 봉쇄 → 문지기 군단장), 이기고 지는 조건, 한 판 길이, 다시 하기 규칙. 기존 엔진 중 무엇을 재활용하는지(던전 엔진인지 바깥 땅인지 새 모드인지)와 이유.
4. 적 편성: 마왕군 7종·묶음4·철벽령 종 중 무엇을 어디에, 동시 활성 상한과 근거 계산. 아직 게임에 안 넣은 boneArchduke·blightBeast를 여기서 쓸지.
5. 아군: 길드 파티·동행 대원·공성 병기(있는 것 재활용 여부), 자동 사냥이 이 전투를 할 수 있는지와 범위.
6. 군단장 보스 1명: 27부 생김새 중 누구, 예고 패턴, 부하, 처치 보상.
7. 보상과 저장: 새 재료·첫 처치·반복 보상, data.demonSiege 저장 모양(26부 7번 표를 이어서), 옛 저장 기본값.
8. 그림: 꼭 새로 그려야 할 것과 임시로 재활용할 것.
9. 작업 순서: 반나절 단위 4~6개, 각각 고칠 파일·끝났다는 기준·자동 검사(jsc 단언으로 잴 수 있는 것).
10. 위험한 점 3가지와 주인에게 물을 질문 3개(각각 추천 답과 이유)." < /dev/null > docs/design/설계_29부_마왕성_2단계_외성역공성_안티.md 2> /private/tmp/claude-501/s/193312743248/scratchpad/_agy_29.log
echo "DONE $?" > /private/tmp/claude-501/s/193312743248/scratchpad/_agy_29.done
