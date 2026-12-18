#!/bin/zsh
# 안티그라비티: 32부(행상 직업 — 두 단추 전투·장비·콤보 설계). 2026-12-18 주인 세션 "안티한테 둘다 시켜~".
cd /Volumes/Workspace/게임작업/rpg/붉은물약 || exit 1
source tools/_agy_common.sh
rm -f /private/tmp/claude-501/s/193312743248/scratchpad/_agy_32.done
~/.local/bin/agy --model gemini-4-carbon-high -p "$COMMON

먼저 읽어라: docs/design/설계_다음직업_안티그라비티.md(행상인 줄), docs/design/설계_30부_소환법사_레벨별_소환수_안티.md(같은 형식의 직업 설계 예시), game/v2.30_변경내역.md 의 v2.35a~v2.35j(소환 법사를 두 단추 직업으로 되살린 방식), HANDOFF.md 맨 위.

지금 상태: 행상(약장수, 등에 약병 선반을 지고 곤봉을 든 사내) 그림이 새 화풍으로 다 그려졌다: art-source/astra_knight/codex125_peddler(정면·측면·후면 idle/walk/atkA/hit/die)와 codex126_peddler_diag(대각선 + 달리기). 게임 코드에는 옛 행상 직업 흔적이 있다(tools/v084-peddler2.js 등 옛 검사, data.js·game.js 의 peddler 관련 — 직접 찾아 읽고 지금 살아 있는지 적어라). 지금 기본 전투는 두 단추(빨강 기본 + 파랑 특수, 콤보식 N+1 마무리, 빨강 휠 10칸·파랑 휠 4칸: data.js TWO_BUTTON, horde.js twoPress/twoTick). 소환 법사는 DATA.MAGE 와 horde.js bone* 함수로 붙였다.

이번 일: 행상을 두 단추 직업으로 만드는 32부 구현 주문서를 Claude가 반나절 단위로 바로 옮길 수 있게 써라. 코드는 쓰지 않는다. 코드를 직접 읽고(읽지 않은 것은 추정이라고 적어라) 파일·함수·줄 번호를 짚어라.

원칙(주인 확정): 몹은 항상 대량 무리, 맞으며 버티는 난전. 시원시원하게. 폰 먼저. 빨강은 주인공·물약 전용(행상은 주인공 직업이라 붉은 허리띠는 괜찮음). 시스템 먼저, 밸런스는 나중('처음 값'). 여러 명 구조. 새 3D 동작 없이 지금 그림 동작(idle/walk/run/atkA/hit/die)만으로 표현, 모자라면 효과(투사체·장판)로.

써야 할 것:
1. 행상의 전투 정체성 한 줄과 다른 직업(기사·궁수·법사·소환 법사)과 겹치지 않는 점. 물약·보급·골드를 전투에 쓰는 방식(물약을 던지기? 파티 보급? 수레?)과 경제를 망가뜨리지 않는 선.
2. 두 단추 키트: 빨강 기본·콤보 마무리 N+1, 파랑 특수, 빨강 휠 10칸·파랑 휠 4칸 내용(데이터 모양 TWO_BUTTON 에 맞춰).
3. 무기·장비(KnightGear 슬롯 규칙에 맞춰 무기 3종 정도), 능력치 판(D.STATS.classes), 생성 화면 이름.
4. 레벨 성장(소환 법사 30부처럼 구간이 필요한지).
5. 파티·자동 사냥·본부 고용(guild_hq.js CLASSES)·현황판에 붙이는 법.
6. 그림 연결: 새 그림 유닛 이름과 astraUnit 연결, 효과 그림 중 새로 필요한 것.
7. 작업 순서 반나절 단위 3~5개(고칠 파일·끝났다는 기준·jsc 자동 검사).
8. 주인에게 물을 질문 3개(각각 추천 답과 이유)." < /dev/null > docs/design/설계_32부_행상_두단추직업_안티.md 2> /private/tmp/claude-501/s/193312743248/scratchpad/_agy_32.log
echo "DONE $?" > /private/tmp/claude-501/s/193312743248/scratchpad/_agy_32.done
