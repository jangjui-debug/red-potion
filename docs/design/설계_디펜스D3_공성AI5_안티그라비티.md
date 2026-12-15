# 설계: 디펜스 D-3 & 공성 AI 5회차 수치표 (`v2.34h`~`v2.34i` 목표)

> **참조 기준 문서·코드**: [설계_찐디펜스_지휘소_안티그라비티.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/docs/design/설계_찐디펜스_지휘소_안티그라비티.md) · [설계_공성AI4_디펜스D2_수치표_안티그라비티.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/docs/design/설계_공성AI4_디펜스D2_수치표_안티그라비티.md) · [v2.30_변경내역.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/v2.30_변경내역.md#L192-L288) (`v2.34a~g` 반영분) · [data.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/data.js#L896-L1357) (`DEFENSE`·`SIEGE_PLANS`·`SIEGE_UNITS`·`WALL_POSTS`) · [game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js#L4099-L4166) · [guild_hq.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/guild_hq.js#L621-L680)
> **절대 원칙**: 폰 세로(`390×844`) · 대량 무리 전투 · 새 상시 단추 `0개` · 새 그림 `0장`(코드 도형·기존 초상 재사용) · **빨강·진한 주황은 주인공·물약 전용(적·경보·포대 연출 `0%`)** · 주인공 장비 강화 파괴 규칙 불변(보호 장치 제안 없음) · 수성 패배 시에도 물약·장비·포대 파괴 금지 · 모든 제안 수치는 첫 값(**`[추측]`**)이며 통합 플레이 후 밸런스 조정.

---

## 1. 디펜스 D-3 수치표 및 `D.DEFENSE.*` 명세

### 1-1. (가) 정찰 3단 판독 — 해금 조건과 추가 공개 정보 `[추측]`

기존 `v2.34d`의 정찰 `0~2단`([game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js#L4099-L4141)) 위에 최고 단계인 **`3단(완전 제압망)`**을 얹는다. 새 상시 단추 없이 지휘소(`#defense-sheet`) `정비` 서랍의 기존 정찰 패 줄만 확장한다.

| 정찰 눈금 | 달성 조건 (`side` 방면 기준) | 상시 들판 효과 | `65%` 징후(`stage 1`) 공개 범위 | `85%` 확정(`stage 2`) 공개 범위 |
| :---: | :--- | :--- | :--- | :--- |
| **0단** `[확인]` | 망루 없음 & 문 수비 인원 `0명` | 없음 | 방위 · 무리 덩치(`작은/큰/대군`) | 주력 병종 이름 |
| **1단** `[확인]` | 큰길 `전초 망루` **또는** 그 문 수비 `1명+` | 행군 경보 `+6초` | + 주력 병종 · 출발 예상 초 · 구멍 1줄 | + 대략 마릿수(`10기` 단위 반올림) |
| **2단** `[확인]` | 큰길 `전초 망루` **+** 그 문 수비 `1명+` | 행군 경보 `+6초` | 1단과 동일 | + 정확한 총 마릿수 · `방어 충분/돌파 위험` |
| **3단** `[추측]` | **2단 충족** + 아래 중 하나 이상:<br>① 분지 들판에 길드 목적 **`'성 방어(defend)'`** 파티(또는 그 방면 굴 파견대) 활동 중<br>② 그 문 **길드 모험가 초소 `2석` 만석** | 그 방면 거점 인구(압력) 자연 재생 속도 **`-15%`** (`×0.85`) `[추측]` | **2단의 85% 정보를 `65%`에 조기 해금**:<br>• 정확한 총 마릿수(`N기`)<br>• **특수병 종류별 마릿수**(`충차·사다리·땅굴·투석·깃발`)<br>• **공성 대장 동반 여부** 즉시 공개 | • **양동 2파 사전 간파(`80%` 확률 `[추측]`)**: 몇 초 뒤 어느 옆 문으로 몇 기가 찌르는지 문·시차·규모 공개 *(미발각 `20%`는 `"이웃 수풀 수상함"` 암시)*<br>• **양동 미끼(`DECOY_FEINT`) `100%` 사전 식별**<br>• **자리 지정 처방**: `"처방: 서벽 보조포대(#14) → 태엽 톱날"` 슬롯·비용 표기 |

---

### 1-2. (나) 길드 모험가 초소 배정 — 직군·위치·수치·자동 사냥 충돌 규칙 `[추측]`

본부([guild_hq.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/guild_hq.js#L14))의 길드 모험가(`st.advs`, 10직업 전체 호환)를 지휘소 각 문 `정비` 서랍의 **초소 `2석`(4문 × 2석 = 총 `8석`, 기존 [data.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/data.js#L1112-L1114) `WALL_POSTS` 대응)** 에 배정한다. **직군의 사거리 계열에 따라 성벽 위 / 문 앞 지상으로 자동 배치**되므로 서랍에 별도 줄을 늘리지 않는다.

#### ① 누가 · 어디에 · 직업별 수성 효과 표 `[추측]`

- **전체 동시 배정 상한**: 문당 최대 `2석`, 4문 합산 동시 배정은 **`Math.min(8, Math.max(2, Math.floor(보유 모험가 수 / 2)))`** `[추측]` (모험가 전원을 초소에 묶어 자동 사냥이 멈추는 실수 방지).
- **초소 스탯 환산식 `[추측]`**:
  - `maxHp = Math.round((130 + lv * 14 + armorDef * 6) * gradeMul)`
  - `atk = Math.round((9 + lv * 1.6 + weaponAtk * 0.85) * roleAtkMul)`
  - 교전 중 체력 `0` 도달 시 영구 사망 없이 **`22초` 뒤 해당 초소에 자동 복귀** (`respawnSec: 22` `[추측]`).
- **성장 보상**: 초소 근무 중 들판 사냥 골드·전리품은 `0`이나, 배정된 문에서 치른 수성전 처치·승리 경험치의 **`60%`(`xpShare: 0.60` `[추측]`)** 를 본부 `pendingXp`로 적립한다.

| 직군 분류 | 대상 직업 (`D.CLASSES` 10종) | 실제 배치 좌표 (`어디에`) | 공통 위치 보정 `[추측]` | 직업별 고유 수성 효과 `[추측]` (`D.DEFENSE.matchup` 연동) |
| :--- | :--- | :--- | :--- | :--- |
| **성벽 사수·술사**<br>(`wallLine`) | `archer` · `crossbow` · `thrower` · `wizard` · `mage` | **성벽 위 초소** (`WALL_POSTS`: 문 좌·우 `17.25 / 20.75` 상부) | • 지상 근접 적 타격 불가(사수·등반병에게만 피격, 피격 **`-30%`**)<br>• 사거리 **`+1.5칸`**<br>• 적 사수·특공(`archer`·`ladder`·`sapper`·`bomber`) 우선 가중치 **`+4.5`** | • **`archer` / `thrower`**: 공속 **`+15%`**, `bow` 상성 줄 적용(사수·사다리 신속 제거)<br>• **`crossbow`**: 화력 **`×1.35`**, `breaker`·`ram`·`catapult` 대상 상성 감쇄 **`+0.25` 완화**<br>• **`wizard` / `mage`**: 반경 **`1.5칸`(최대 `4기`)** 비전 폭발, `magic` 상성 줄 적용(방패·깃발 카운터) |
| **문턱 지상 보루**<br>(`groundLine`) | `knight` · `lancer` · `berserker` · `dual` · `peddler` | **성문 앞 지상 초소** (`gate + dx*1.1 ± dy*1.1`, 문지기 양옆) | • 문지기 저지선 합류<br>• 지상 보루 엄폐로 받는 피해 **`-20%`**<br>• 해당 문 `coverage` 수비 인원(`guildGateMembers`)에 즉시 합산 | • **`knight`**: 저지 수 **`+2기`** 추가 + 반경 `2.2칸` 문지기·아군 피격 **`-15%`**<br>• **`lancer`**: 저지 **`+2기`** + `boar`·`ram` 첫 돌진 차단 및 **`1.2초` 경직**<br>• **`berserker` / `dual`**: 저지 **`+1기`** + 반경 `1.8칸` 광역 베기(근접 화력 **`×1.30`**, `blade` 상성)<br>• **`peddler`**: 저지 **`+1기`** + `6초`마다 문지기·수비조 체력 **`12%` 회복**(창고 물약 무소모) |

#### ② 자동 사냥 · 보기 · 방침 · 레이드 충돌 규칙 `[추측]`

| 충돌 상황 | 판정 및 상태 전이 규칙 (워커 `blob` 경합 `0건` 보장) |
| :--- | :--- |
| **직접 보기 중(`st.viewing === id`)** | **배정 불가**(`"직접 조작 중인 모험가는 초소에 세울 수 없습니다"`). 반대로 초소 모험가를 `[보기]`로 전환하면 **초소에서 즉시 해제** 후 전경 조작 캐릭터로 전환. |
| **단독 자동 사냥 중 → 초소 배정** | 현재 임무를 `a.prevTask`에 백업 → `stopWorker(id, true)`로 저장본(`a.blob`) 회수 후 백그라운드 워커 종료(**워커 슬롯 점유 `0개`**) → `a.outpost = { side, seat }` 기록. |
| **파티원 / 파티장 → 초소 배정** | • **파티원**: 기존 파티에서 자동 탈퇴(`a.partyOf = null`, `pushParty`) 후 초소 배정.<br>• **파티장**: 파티 해산 없이 **남은 대원 중 최고 레벨 모험가에게 파티장과 기존 `task`를 자동 승계**한 뒤 본인만 초소로 이동. |
| **초소 해제 (`초소 → 복귀`)** | `a.outpost = null` 처리 후 `a.prevTask`가 있으면 해당 땅·목적으로 즉시 워커 재가동(`fillWaiting`), 없으면 `'쉼'` 대기. |
| **길드 방침(`applyPolicy`) 일괄 변경** | 수동 초소 배정자(`a.outpost != null`)는 레이드 파티와 동일하게 **방침 일괄 재배치에서 제외(고정 유지)**. 단 `'수비(guard)'` 방침의 들판 `defend` 목표 인원(`2명`) 산정 시 고정 초소 인원 `1명당 1명` 충족으로 인정(최소 들판 순찰 `1명`은 유지하여 정찰 `3단` 달성 보장). |
| **8~12인 레이드(`startRaid`) 소집** | • 자동 편성(`raidPick`)은 초소 모험가를 **최후순위**로만 선택.<br>• 수동으로 레이드에 포함 시 소집 창에 호박금 경고(`"초소 수비 N명 차출 중"`) 표시 → 레이드 중 해당 초소는 `임시 공석`이 되고, **레이드 종료(`finishRaid`) 즉시 원래 문·초소 자리로 자동 복귀**. |
| **본부 장비 장착(`equipTo`)** | 워커가 정지된 저장본(`a.blob`) 상태이므로 쉬는 모험가 경로로 즉시 장착·초소 전투력 재계산(잠금 경합 없음). |

---

### 1-3. (다) 철벽 연승 보너스 · 패배 계단 페널티 표 `[추측]`

> **가혹한 벌 금지 불변선**: 어떤 단계의 패배를 겪더라도 **보유·창고 물약 파괴/약탈 `0병`, 주인공·모험가 장비 파괴 `0건`, 포대 소멸 및 강화 단계(`+1~+7`) 하락 `0건`, 모험가 영구 사망 `0건`**을 보장한다. 기존 내성 피격의 물약 차감(`raidDepot`)은 D-3에서 **물약 손실 `0` + 상한 있는 응급 복구 부채(`wallDebt`)**로 대체한다.

#### ① 승리 판정 및 철벽 연승(`1~5단`) 보너스 표 `[추측]`

| 판정 / 연승 단계 | 달성 조건 | 연승 변동 | 길드 전 파티 자동 사냥 골드·경험치 | 수성 상자 골드·종족 재료 | 상자 장비·주문서 추가 굴림 | 수성 쐐기돌 보너스 |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **일반 방어 승** (`HOLD_WIN`) | 외성문·성벽 파열 없이 승리, 외성문 잔여 **`30% ~ 69%`** | **`±0` (유지)** | 현 연승 단계 효과 유지 | 현 연승 효과 유지 | 현 연승 효과 유지 | 기본(`1 + 위협`, 상한 `3`) |
| **철벽 1연승** | 외성문 잔여 **`70%+`** & 파열구 `0` & 내성 침입 `0` (1회) | **`+1` → 1단** | **`+3%`** | **`+4%`** | **`+5%`** | 기본 |
| **철벽 2연승** | 위 철벽 조건 연속 2회 | **`+1` → 2단** | **`+6%`** | **`+8%`** | **`+10%`** | 기본 |
| **철벽 3연승** | 위 철벽 조건 연속 3회 | **`+1` → 3단** | **`+9%`** | **`+12%`** | **`+15%`** | 추가 `+1개` 확률 **`15%`** |
| **철벽 4연승** | 위 철벽 조건 연속 4회 | **`+1` → 4단** | **`+12%`** | **`+16%`** | **`+20%`** | 추가 `+1개` 확률 **`25%`** |
| **철벽 5연승 (상한)** | 위 철벽 조건 연속 5회 이상 유지 | **5단 유지** | **`+15%`** | **`+20%`** | **`+25%`** | **확정 `+1개`** (최대 `4개`) |

#### ② 패배 계단 페널티(`1~3단`) 및 즉시·능동 회복 경로 표 `[추측]`

| 패배 계단 | 발동 조건 | 물약·장비·포대 손실 | 연승 변동 `[추측]` | 경제·운영 페널티 `[추측]` (중첩 불가) | 회복 경로 (기다림 강제 없음) `[추측]` |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **1단: 고전 방어**<br>(`BATTERED`) | 외성문 잔여 **`< 30%`** 또는 성벽 파열구 `1곳` 발생(내성 진입 전 격퇴) | **`0`** | **`-1단`**<br>*(최소 0)* | • 파손 성문·성벽 정식 수리비 발생<br>• `60초`간 해당 문 초소 부활 대기 **`+6초`**(`22→28초`) | • 지휘소 **`[밀린 수리 전부 맡기기]`** 완료 즉시 부활 지연 해제<br>• 또는 `60초` 경과 시 자동 해제 |
| **2단: 외성 함락**<br>(`OUTER_FALL`) | 외성문/외벽 돌파 후 내성 `45초` 결사항전 승리(`lastStandWin`) | **`0`** | **절반 감소**<br>`floor(연승/2)` | • 응급 복구(`25%`) 외 나머지 `75%` 수리비<br>• **시가지 어수선함(`90초`)**: 우물 신규 양수 속도 **`-25%`**, 자동 사냥 마을 보급 체류 **`+3초`** | ① 지휘소 일괄 수리 또는 **정비비 `60G`** 지불 시 **`0초` 즉시 해제**<br>② 침공 방면 **들판 거점 1곳 토벌** 시 즉시 해제<br>③ `90초` 경과 시 자동 해제 |
| **3단: 내성 함락**<br>(`SANCTUM_FALL`) | 내성 `45초` 결사항전 실패(우물·대창고 제압) | **`0`**<br>*(비축 물약 100% 보존)* | **`0단` 초기화** | • **응급 복구비 `180G`**: 보유 금화 `15%`(상한 `200G`) 내 즉시 납부, 부족분은 외상 `wallDebt` 적립(사냥 금화 `25%`씩 자동 상환)<br>• **성채 사기 위축(`180초`)**: 길드 자동 사냥 효율 **`-15%`**, 우물 신규 양수 **`-40%`**<br>• 해당 문 초소 모험가 경상 휴식 **`60초`** | ① **금화 수습**: 지휘소 **`[성채 즉시 수습 90G]`** 로 사기 위축·경상 **`0초` 즉시 해제**<br>② **무력 설욕**: 침공 방면 **들판 거점 1곳 함락** 또는 **`[북 울려 바로 부르기]` 승리** 시 무료 즉시 해제 + 연승 `1단` 점화<br>③ `180초`(경상 `60초`) 경과 시 자동 해제 |

---

### 1-4. (라) 현 성 도면(`slots[0..15]`) 적용 자리 지형 & 교전 중 형태 교체 재장전 `[추측]`

#### ① D-2 보류 자리 지형 중 현 성 도면에 넣는 것 vs 빼는 것

현재 [game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js#L9690-L9710) `castleDefense`의 포대 슬롯은 정확히 `0..15`(16칸)다. 도면·세이브 배열을 고치지 않고 **실제 존재하는 16칸에 1:1 매핑되는 지형만 채택**한다.

- **채택 3종 (`slots[0..15]` 전수 매핑)**:
  1. **`CORNER_TOWER` (모서리 망루 고지 — `slots[0..3]`, `top: 80`)**: `v2.34g`의 사거리 `+1.5칸` 계승 + 인접 2방면 사격 허용(`dualSide: true`) + 적 야전 투석기(`catapult`) 대상 피해 **`×1.15`**, 근접형(`saw`·`oil`) 비효율(`×0.60` / `oil` 설치 불가 기존 유지). 인접 두 방면 구간(`east_L`+`north_R` 등)이 모두 무너졌을 때만 정지.
  2. **`GATE_OVERHANG` (성문 상부 흉벽 가마자리 — `slots[4..11]`, 문 좌·우 `±3.5칸` 주포대)**: D-2의 `WALL_PARAPET`(흉벽 엄폐)와 `GATE_OVERHANG`(문턱 가마자리)을 현 주포대 8칸에 통합. 기본 사거리 변화 **`0.0`**(기존 원거리 포대 사거리 보존), 포대 피격 피해 **`-15%`(`armorMul: 0.85`)**, 직하방 문턱 포대(`oil`·`saw`) 발사 속도 **`+12%`(`rateMul: 1.12`)** 및 피해 **`×1.20`**(단, 그 문 외성문이 완파 `!gate.hp` 되면 `oil`·`saw` 가마 보너스 일시 해제). 연결 구간 파열(`slotCollapsed`) 시 정지.
  3. **`FLANK_BASTION` (측면 치성 보조포대 — `slots[12..15]`, 문에서 `-8.5칸` 외벽 보조포대)**: 성벽 3단계 해금 보조 4칸에 부여. 석궁·마법 양 갈래 자유 설치(`[확인]`), 사거리 **`+0.5칸`**, 발사 속도 **`+8%`(`rateMul: 1.08`)**, 성벽 접촉·굴착 적(`ladder`·`breaker`·`tunnel`·`sapper`) 대상 피해 **`×1.20`**, 문 정면에서 비켜나 있어 적 사수의 포대 저격 우선순위 반감(`snipeWeight: 0.5`). 연결 구간(`*_L`) 파열 시 정지.
- **현 도면 제외 2종 (보류 확정)**:
  - ❌ **`INNER_MOUND` (내성 언덕)**: `INNER_SANCTUM`(`12..25`) 내부에 포대 슬롯 인덱스와 지휘소 도면 칸이 없어 신규 슬롯·세이브 확장이 필요하므로 제외.
  - ❌ **`BREACH_BARRICADE` (파열구 목책)**: 구간 붕괴 시 위쪽 포대는 `slotCollapsed`로 정지하며, 파열구 뒤 임시 포대 슬롯이나 파열구 전용 목책이 현 도면에 없으므로 제외.

#### ② 교전 중 포대 형태 교체 재장전 규칙 (`swapReload`) `[추측]`

- **교전 판정 (`sideInCombat`)**: 해당 포대 방면(`side`)에 활성 공성 전선(`S.sieges`)이 존재하고, 살아 있는 적 몬스터가 성문 또는 해당 포대 슬롯으로부터 **`12.0칸` 이내**에 있을 때 `true`.
- **평시 (`!sideInCombat`)**: 형태 교체(`build` 스왑 / `resetBase` 기본형 복귀 / 보조포대 신설) 즉시 **`0초` 가동** (`peaceReloadSec: 0`, `defCd[i] = 0`).
- **교전 중 (`sideInCombat`)**:
  - 기존 `buildLock`(10초 피격 수리·강화 잠금)에 막히지 않고 **형태 교체는 허용**(`allowDuringBuildLock: true`)하되, 교체 즉시 **`12.0초` 재장전 공사(`combatReloadSec: 12` `[추측]`)** 에 돌입하여 `df.reloadingUntil = world.t + 12` 동안 공격·장판·약초 효과를 멈춘다(보조포대 빈칸 최초 신설은 **`8.0초`** `combatFirstBuildSec: 8` `[추측]`).
  - **꼼수 차단**: 이미 재장전 중인 포대(`df.reloadingUntil > world.t`)나 고장 정지 중인 포대(`df.hp === 0`)는 작업이 끝날 때까지 다시 형태를 바꿀 수 없다.

---

### 1-5. `D.DEFENSE.*` 확장 객체 리터럴 `[추측]`

```javascript
// game/js/data.js 내 DEFENSE 객체에 병합·확장 (모든 수치는 첫 값 [추측])
Object.assign(D.DEFENSE.scout, {
  maxLevel: 3,
  lv3: {
    needLv2: true,                // 전초 망루 + 해당 문 수비 1명+ 필수
    altFullWallPosts: 2,          // 조건 A: 해당 문 초소 2석 만석
    altFieldDefendAim: true,      // 조건 B: 분지 들판 'defend' 자동사냥 파티 또는 굴 파견 활동 중
    campRegenMul: 0.85,           // 3단 달성 방면 거점 인구 자연 재생 -15%
    stage1ExactCount: true,       // 65% 징후부터 정확한 마릿수·특수병 수량·대장 유무 조기 공개
    revealWave2Prob: 0.80,        // 85% 확정 시 양동 2파 목표 문·시차·마릿수 사전 발각 확률
    revealDecoy: true,            // 85% 확정 시 양동 미끼(DECOY_FEINT) 100% 식별
    prescribeSlot: true           // 구멍 판독 시 교체 추천 슬롯 번호·비용까지 반환
  }
});

D.DEFENSE.outpost = {
  seatsPerGate: 2,                // WALL_POSTS 기준 문당 2석 (4문 총 8석)
  minTotalCap: 2,
  maxTotalCap: 8,
  rosterCapRatio: 0.50,           // 동시 초소 배정 상한 = min(8, max(2, floor(보유모험가 * 0.5)))
  respawnSec: 22,                 // 초소 쓰러짐 후 자동 복귀 시간(영구 사망 없음)
  xpShare: 0.60,                  // 수성전 처치·승리 경험치의 60%를 본부 pendingXp로 적립
  statScale: {
    baseHp: 130, hpPerLv: 14, hpPerArmorDef: 6,
    baseAtk: 9,  atkPerLv: 1.6, atkPerWeaponAtk: 0.85
  },
  lines: {
    wall: {
      classes: ['archer', 'crossbow', 'thrower', 'wizard', 'mage'],
      takenMul: 0.70,             // 성벽 엄폐 피격 -30%
      rangeAdd: 1.5,              // 성벽 고지 사거리 +1.5칸
      priorityBonus: 4.5          // 사수·사다리·땅굴·폭탄병 우선 표적 가중치
    },
    ground: {
      classes: ['knight', 'lancer', 'berserker', 'dual', 'peddler'],
      gateOutDist: 1.1,           // 성문 밖 +1.1칸 배치
      lateralOffset: 1.1,         // 좌(-1.1)·우(+1.1) 문지기 옆 배치
      takenMul: 0.80              // 문턱 보루 피격 -20%
    }
  },
  classSpec: {
    archer:    { line: 'wall',   row: 'bow',   rateMul: 1.15, atkMul: 1.00 },
    thrower:   { line: 'wall',   row: 'bow',   rateMul: 1.15, atkMul: 0.95 },
    crossbow:  { line: 'wall',   row: 'bow',   rateMul: 0.90, atkMul: 1.35, armorPenAdd: 0.25 },
    wizard:    { line: 'wall',   row: 'magic', rateMul: 1.00, atkMul: 1.10, splash: 1.5, limit: 4 },
    mage:      { line: 'wall',   row: 'magic', rateMul: 1.05, atkMul: 1.00, splash: 1.5, limit: 4 },
    knight:    { line: 'ground', row: null,    blockAdd: 2, allyAuraR: 2.2, allyTakenMul: 0.85, atkMul: 0.95 },
    lancer:    { line: 'ground', row: null,    blockAdd: 2, stopChargeStunSec: 1.2, atkMul: 1.10 },
    berserker: { line: 'ground', row: 'blade', blockAdd: 1, cleaveR: 1.8, atkMul: 1.30 },
    dual:      { line: 'ground', row: 'blade', blockAdd: 1, cleaveR: 1.8, atkMul: 1.25, rateMul: 1.15 },
    peddler:   { line: 'ground', row: null,    blockAdd: 1, healEverySec: 6, healPct: 0.12, atkMul: 0.85 }
  },
  conflict: {
    blockViewing: true,           // 직접 보기(st.viewing) 중인 모험가는 배정 불가
    unassignOnView: true,         // 초소 모험가를 보기로 전환하면 즉시 초소 해제
    blockInRaid: true,            // 레이드 진행 중 배정 불가
    stopWorkerOnAssign: true,     // 배정 시 prevTask 백업 후 워커 저장·종료(워커 슬롯 0 점유)
    promotePartyOnLeader: true,   // 파티장 배정 시 최고 레벨 대원에게 파티장 자동 승계
    skipInPolicy: true,           // 길드 방침 일괄 변경 시 수동 초소 배정자 잠금 유지
    countTowardGuardPolicy: true, // '수비' 방침 산정 시 인원 인정(단 들판 순찰 최소 1명은 유지)
    raidPickLast: true,           // 레이드 자동 추천 시 최후순위, 수동 차출 후 종료 시 자동 원복
    restorePrevTaskOnFree: true
  }
};

D.DEFENSE.streak = {
  max: 5,
  ironGateHpRatio: 0.70,          // 외성문 70%+ & 성벽 파열 0 & 내성 침입 0 → 철벽 승(+1단)
  holdGateHpRatio: 0.30,          // 외성문 30~69% & 파열 0 → 일반 승(연승 동결 유지)
  tiers: [
    // index = 연승 단계 (0~5)
    { guildFarmBonus: 0.00, chestYieldBonus: 0.00, chestRollBonus: 0.00, extraStoneProb: 0.00 },
    { guildFarmBonus: 0.03, chestYieldBonus: 0.04, chestRollBonus: 0.05, extraStoneProb: 0.00 },
    { guildFarmBonus: 0.06, chestYieldBonus: 0.08, chestRollBonus: 0.10, extraStoneProb: 0.00 },
    { guildFarmBonus: 0.09, chestYieldBonus: 0.12, chestRollBonus: 0.15, extraStoneProb: 0.15 },
    { guildFarmBonus: 0.12, chestYieldBonus: 0.16, chestRollBonus: 0.20, extraStoneProb: 0.25 },
    { guildFarmBonus: 0.15, chestYieldBonus: 0.20, chestRollBonus: 0.25, extraStoneProb: 1.00 }
  ]
};

D.DEFENSE.penalty = {
  // 가혹한 벌 금지 불변값: 물약·장비·포대·강화단계 영구 손실 0
  potionLoss: 0,
  gearDestroy: false,
  towerDestroy: false,
  plusDrop: false,
  steps: {
    // 1단: 외성문 <30% 또는 외벽 파열구 발생 후 격퇴
    BATTERED: {
      streakDrop: 1,
      postRespawnAddSec: 6,
      fatigueSec: 60,
      clearOnRepairAll: true
    },
    // 2단: 외성 뚫린 뒤 내성 45초 결사항전 승리(lastStandWin)
    OUTER_FALL: {
      streakMul: 0.5,             // floor(streak * 0.5)
      clutterSec: 90,
      wellPumpMul: 0.75,          // 신규 양수 속도만 -25% (비축 물약 손실 0)
      townResupplyAddSec: 3,
      instantClearGold: 60,
      clearOnRepairAll: true,
      clearOnCampKill: true
    },
    // 3단: 내성 45초 결사항전 실패(fallSanctum)
    SANCTUM_FALL: {
      streakReset: 0,
      emergencyRepairCost: 180,   // 물약 약탈 대신 수리비 부과
      maxImmediateGoldRate: 0.15, // 보유 골드의 최대 15%(상한 200G)만 즉시 차감, 잔액은 wallDebt 전환
      maxImmediateGoldCap: 200,
      debtRepayShare: 0.25,       // 이후 사냥 골드의 25%씩 자동 상환
      moraleDipSec: 180,
      guildFarmMul: 0.85,         // 사기 위축 중 길드 자동 사냥 효율 -15%
      wellPumpMul: 0.60,          // 우물 신규 양수 속도 -40% (창고 비축 물약 0병 손실)
      postInjurySec: 60,          // 해당 문 초소 모험가 경상 휴식 60초
      instantRecoverGold: 90,     // [성채 즉시 수습 90G] → 0초 완전 해제
      recoverOnCampKill: true,    // 침공 방면 거점 1곳 토벌 시 무료 즉시 해제 + 연승 1단 점화
      recoverOnDrumWin: true,     // 북 울리기 수성 승리 시 무료 즉시 해제 + 연승 1단 점화
      recoverBonusStreak: 1
    }
  }
};

// 현 성 도면 16슬롯(0..15) 실제 반영 지형 보정 (INNER_MOUND·BREACH_BARRICADE는 현 도면 제외)
D.DEFENSE.terrain = {
  bySlot: [
    'CORNER_TOWER',  'CORNER_TOWER',  'CORNER_TOWER',  'CORNER_TOWER',   // 0..3 네 모서리 망루
    'GATE_OVERHANG', 'GATE_OVERHANG', 'GATE_OVERHANG', 'GATE_OVERHANG',  // 4..7 동·남문 주포대
    'GATE_OVERHANG', 'GATE_OVERHANG', 'GATE_OVERHANG', 'GATE_OVERHANG',  // 8..11 서·북문 주포대
    'FLANK_BASTION', 'FLANK_BASTION', 'FLANK_BASTION', 'FLANK_BASTION'   // 12..15 외벽 중턱 보조포대
  ],
  cornerAdjSegs: {
    0: ['east_L', 'north_R'],     // 북동 망루
    1: ['west_R', 'south_L'],     // 남서 망루
    2: ['south_R', 'east_R'],     // 남동 망루
    3: ['north_L', 'west_L']      // 북서 망루
  },
  mods: {
    CORNER_TOWER: {
      rangeAdd: 1.5,              // 기존 matchup.cornerRange와 일원화(중복 합산 금지)
      rateMul: 1.00,
      armorMul: 1.00,
      dualSide: true,
      forbidTypes: ['oil'],
      turretTypeMul: { saw: 0.60, herb: 1.00 },
      vsTargetMul: { catapult: 1.15 },
      haltOnBreach: 'BOTH_ADJACENT'
    },
    GATE_OVERHANG: {
      rangeAdd: 0.0,
      rateMul: 1.00,
      overhangRateMul: { oil: 1.12, saw: 1.12 },
      armorMul: 0.85,             // 성문 흉벽 엄폐 피격 -15%
      dualSide: false,
      turretTypeMul: { oil: 1.20, saw: 1.20 },
      disableOverhangBonusWhenGateZero: true,
      vsTargetMul: {},
      haltOnBreach: 'SECTION'
    },
    FLANK_BASTION: {
      rangeAdd: 0.5,
      rateMul: 1.08,
      armorMul: 0.90,
      dualSide: false,
      freeBranch: true,           // 석궁·마법 양 갈래 제약 없음
      snipeWeight: 0.50,          // 적 원거리 포대 저격 표적 가중치 반감
      turretTypeMul: {},
      vsTargetMul: { ladder: 1.20, breaker: 1.20, tunnel: 1.20, sapper: 1.20 },
      haltOnBreach: 'SECTION'
    }
  }
};

// 교전 중 포대 형태 교체 재장전
D.DEFENSE.swapReload = {
  combatRange: 12.0,              // 해당 방면 활성 적과 문/슬롯 거리 12칸 이내면 교전 판정
  peaceReloadSec: 0,              // 평시 교체·복귀·신설 0초 즉시 가동
  combatReloadSec: 12,            // 교전 중 형태 교체·기본형 복귀 시 12초 재장전 후 발사
  combatFirstBuildSec: 8,         // 교전 중 빈 보조포대 최초 설치 시 8초 거치 후 발사
  allowDuringBuildLock: true,     // 피격 buildLock 중에도 형태 교체 자체는 허용(재장전으로 제어)
  lockWhileReloading: true,       // 재장전 중 재교체 금지
  lockWhileDown: true             // 고장(hp === 0) 복구 중 교체 금지
};
```

---

## 2. 공성 AI 5회차 수치표 및 `D.SIEGE_PLANS` / `D.SIEGE_UNITS` 확장

### 2-1. 양동 2파 시차 (`wave2`) — 시차 · 비율 · 목표 문 선택 규칙 `[추측]`

`v2.34e`의 소수 고속 미끼(`DECOY_FEINT`, 6마리)와 별개로, 총 출격 규모가 **`36기` 이상**인 거점·분출 침공에서 병력을 **1파(주공 본대)**와 **2파(시차 양동 별동대)**로 쪼개어 시간차 다면 압박을 건다. 총 마릿수를 쪼개어 스폰하므로 `siegeActiveCap`을 초과하지 않는다(`70기+` 본거지 총공세만 별동대 `+15%` 추가 증원 `[추측]`).

| 주공 방면 (`side`) | 최소 총원 (`minTotal`) | 발동 확률 (`70기+`는 `1.00`) | 1파 출발 후 시차 (`delaySec`) | 2파 분할 비율 (`ratio`, 하한 10·상한 28기) | 2파 선봉 편성 특색 | 시차·비율 설계 근거 (`[추측]`) |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| **동 `east`** (고블린) | `36기` | `0.45` | **`13초`** | **`0.32` (32%)** | `goblin` + `rockGob` + `sapper` 1 | 1파가 문지기와 엉킨 직후 옆 문 외벽에 땅굴·투석 기습을 꽂는 교란 박자 |
| **남 `south`** (야수) | `36기` | `0.50` | **`11초`** | **`0.35` (35%)** | `wolf` + `boar` + `ladder` 1 | 가장 빠른 시차(`11초` > 분대 잠금 `9초`)로 기동대 뿔나팔 판단을 흔드는 고속 연타 |
| **서 `west`** (오크) | `36기` | `0.30` | **`17초`** | **`0.28` (28%)** | `orc` + `orcSpear` + `ram` 1 | 기름 가마(`14초`)·초탄 스킬이 빠진 뒤 옆 문을 충차로 묵직하게 들이받는 시차 |
| **북 `north`** (해골) | `36기` | `0.35` | **`15초`** | **`0.30` (30%)** | `skelSoldier` + `skelarcher` + `banner` 1 | 1파 독안개 소모전 한가운데에 깃발 엄호 사수대를 옆 문에 세우는 지구전 박자 |

- **어느 문으로 치나 (`pickGate` 점수식 `[추측]`)**:
  1. **후보 문**: 주공 문(`mainSide`)의 **인접 2문(`ADJ[mainSide]`, ±90°)** 기본 + 동·남 방면 `70기+` 대침공일 때만 **반대편 문(`OPP[mainSide]`, 180°, 거리 페널티 `-8`)** 추가. 이미 다른 `siege`가 진행 중이거나 파괴된 문은 후보에서 제외하며, 빈 후보 문이 하나도 없으면 **주공 문 후속 증원파(`sameGateFallback: true`)** 로 투입한다.
  2. **문 평가 점수식**:
     $$\text{Score}(S) = 30 \times \left(1 - \frac{\text{GateHP}_S}{\text{GateMax}_S}\right) - 14 \times N_{\text{수비인원}}(S) - 28 \times I_{\text{주인공}}(S) - 9 \times N_{\text{활성포대}}(S) - 12 \times I_{\text{전초망루}}(S)$$
     → 주인공이 서 있거나(`-28`) 초소 모험가 2명(`-28`)·전초 망루(`-12`)가 지키는 문은 피하고, **비워 둔 허술한 옆 문**을 정확히 찌른다.

---

### 2-2. 대장(보스) 지휘 (`commander`) — 오라 · 작전 강제 · 격파 시 사기 붕괴 `[추측]`

- **출현 및 주인공 마무리 분리 규칙 (`heroFinishAt: 70` `[추측]`)**:
  - 기존 둥지 범람 대장(`outbreak.captain`)에 더해, `40기 이상` 거점 침공(`deployInvasion`)에도 방면 선봉 대장(동 `gobChief` · 남 `silverWolf` · 서 정예 `ogre` · 북 `graveGiant`) 1기가 본대 중앙에 동행한다.
  - **`40 ~ 69기` 중소 침공 선봉장**: 포대·문지기·초소 모험가 화력만으로 **체력 `0` 처치 가능**(`towerCanKillBelow70: true` → 주인공 사냥 중 성 단독 자동 완승 보장).
  - **`70기+` 대침공·연합·둥지 본대장**: 기존 `floodBoss` 규칙대로 포대·수비조는 대장 체력을 **`1` 아래로 깎지 못하며**, 주인공 직접 타격(또는 내성 결사항전 시간 사수)으로 결판낸다.

| 대장 지휘 축 | 범위 / 주기 | 수치 및 동작 규칙 (`[추측]`) | 중첩·공정성 안전장치 |
| :--- | :---: | :--- | :--- |
| **① 주변 분대 버프**<br>(`aura`) | 반경 **`4.5칸`** 상시 | • 구조물 공격 속도 **`+25%`** (`cycleMul: 0.80`)<br>• 이동 속도 **`+15%`** (`moveMul: 1.15`)<br>• 받는 포대·원거리 피해 **`-20%`** (`rangedTakenMul: 0.80`)<br>• 발밑 **독보라+모래황토 이중 고리(`#A674FF`+`#E6D26A`)** 표시 | 방패깃발병(`banner`)과 동시 중첩 시 곱연산 폭주를 막기 위해 **최종 공격 주기 하한 `×0.72`**, **최종 원거리 피격 하한 `×0.45`** 캡 적용 |
| **② 작전 강제 하달**<br>(`decree`) | 성문 `10칸` 진입 후 **`12초`마다**, 반경 **`7.0칸`** 분대 | 분대의 기존 `lock(9초)`을 덮어쓰고 **`8초`간 강제 고정**:<br>• 해당 방면 성벽 구간 중 체력 **`<= 45%`** 구간이 있거나, 정문에 `(목책/개조문 + 수비 2명+)` 완비 시 → 근접·기동 분대 **`WALL_BREAKER`(약한 벽 집중)** + 원거리 분대 **`TURRET_SNIPE`** 강제<br>• 그 외 → 전 분대 **`GATE_RUSH`(정문 일제 총돌격)** 강제 | 양동 미끼(`decoy`)와 이미 성벽을 등반 중인 개체(`climb`)는 강제 대상에서 제외 |
| **③ 사기 붕괴 퇴각**<br>(`collapseOnDeath`) | 대장 격파 즉시 *(내성 `lastStand` 중 제외)* | • 지휘 오라·강제 작전 즉시 해제 + 반경 `6.0칸` 일반병 **`1.2초` 경직**<br>• 전선 일반병(`special`·`subBoss` 제외) 중 **체력 `<= 60%` 또는 대장 반경 `8.0칸` 내 병력의 `65%`** 가 즉시 **`퇴각(RETREAT)`** 전환<br>• 후속 대기파가 없고 잔여 생존 병력이 초기 총원의 **`30%` 이하**면 잔당 **`100%` 총퇴각(`FULL_ROUT`)** → 즉시 수성 승리 정산 | 퇴각 전환된 적의 미획득 처치 보상은 수성 승리 상자 정산에 손실 없이 반영 |

---

### 2-3. 적 퇴각 · 재집결 규칙 (`retreat` & `regroup`) `[추측]`

평소 난전 중 개별 몬스터가 뒤로 도망쳐 사냥 손맛을 해치는 일은 절대 금지한다. 퇴각과 재집결은 오직 **① 대장 격파 사기 붕괴** 또는 **② 후속파가 살아 있을 때의 선봉 분대 궤멸(`생존 <= 25%`)** 두 전술 상황에서만 분대 단위로 일어난다.

| 단계 | 발동 조건 | 수치 및 이동·전투 규칙 (`[추측]`) |
| :--- | :--- | :--- |
| **1. 전술 후퇴**<br>(`SQUAD_SHATTER` / `BOSS_FALLEN`) | • 대장 격파 사기 붕괴 대상<br>• **또는** 후속 2파(`wave2` / `remaining > 0`)나 `10칸` 밖 아군 분대가 남아 있는데, 교전 분대 생존율이 **`25%` 이하**(10기 중 2기 이하)로 궤멸했을 때 *(성내 진입 `intruder` 제외)* | • 해당 분대 잔당이 공격을 멈추고 **성문 밖 `11.5칸` 큰길 집결점(`rallyDist: 11.5`, 길목 초소 바깥)** 으로 속도 **`×1.35`** 로 최대 `4.5초`간 후퇴한다.<br>• 방금 궤멸당한 작전+목표(예: `GATE_RUSH:west`)를 분대 기억에 기록해 재집결 시 점수 **`-22점`(`failedPlanPenalty`)** 을 매긴다. |
| **2. 재집결 재돌격**<br>(`REGROUP_CHARGE`) | 집결점(`11.5칸` 반경 `2.5칸`) 도착 후 **`5.0초` 이내**에 후속 2파·타 분대와 합류하여 집결 인원이 **`8기` 이상** 모였을 때 *(침공 1회당 **최대 `1회`** 제한)* | • 잔당을 새 분대로 재편성하고 즉시 작전 재평가 실행(`failedPlanPenalty: -22` 덕분에 막혔던 정문 대신 **약한 성벽 구간 `WALL_BREAKER`나 옆 문 `WEAK_FLANK`** 로 우회!).<br>• 재돌격 개시 후 **`4.0초`간 이동 속도 `+20%`(`×1.20`)** 돌격 버프 부여. |
| **3. 완전 패주 소멸**<br>(`ROUT_DESPAWN`) | • 집결 `5.0초` 만료 시까지 합류 인원이 **`8기` 미만**이거나 후속파가 없을 때<br>• 이미 재집결 `1회`를 소모한 뒤 다시 궤멸했을 때<br>• 주인공이 집결지까지 추격해 잔당 절반을 베었을 때 | • `beginFlight(m, 3.5)`로 전장 외곽으로 완전 패주·소멸하여 **전투 종료 지연 `0초`** 보장.<br>• 패주 소멸한 마릿수의 **`10%`(최대 `4기`)** 만 원래 들판 거점 인구로 환원(`routReturnPopRatio: 0.10`)되며, 플레이어 수성 승리 판정은 즉시 완료된다. |

---

### 2-4. `D.SIEGE_PLANS` 및 `D.SIEGE_UNITS` 확장 객체 리터럴 `[추측]`

```javascript
// game/js/data.js 내 SIEGE_PLANS 확장 (기존 키 100% 보존 + 5회차 키 추가) [추측]
Object.assign(D.SIEGE_PLANS, {
  failedPlanPenalty: 22,          // 궤멸 후 재집결 시 직전 실패 작전·목표 감점(-22)
  names: Object.assign(D.SIEGE_PLANS.names, {
    FLANK_WAVE2:    '양동 시차 기습',
    BOSS_DECREE:    '대장 강제 돌파',
    TACTICAL_FALL:  '전술 후퇴',
    REGROUP_CHARGE: '재집결 돌격'
  }),
  // 양동 2파 목표 문 선택 가중치
  wave2GateScore: {
    hurt: 30,                     // 문 손상 비율 보너스 +30*(1-hp/max)
    def: 14,                      // 수비 인원(문지기 제외 길드 초소·수비·기동대) 1명당 -14
    hero: 28,                     // 주인공 주둔 문 -28
    tower: 9,                     // 가동 중 포대 1기당 -9
    watchpost: 12,                // 전초 망루 설치 문 -12
    oppositePenalty: 8            // 정반대(180도) 문 선택 시 거리 감점 -8
  },
  // 대장(보스) 작전 강제 규칙
  commander: {
    engageDist: 10.0,             // 성문 10칸 이내 진입 시 지휘 시작
    everySec: 12.0,               // 12초마다 강제 작전 하달
    commandRadius: 7.0,           // 반경 7칸 내 분대 대상(decoy·등반 중 제외)
    forceLockSec: 8.0,            // 하달 후 8초간 분대 작전 고정
    weakSegThreshold: 0.45,       // 성벽 구간 체력 45% 이하면 WALL_BREAKER 강제
    fortifiedGuardsAt: 2,         // 정문 목책/개조 + 수비 2명+ 이면 WALL_BREAKER + TURRET_SNIPE 강제
    defaultPlan: 'GATE_RUSH',
    rangedSupportPlan: 'TURRET_SNIPE'
  },
  // 전술 퇴각 및 재집결 규칙
  retreat: {
    shatterRatio: 0.25,           // 분대 생존율 25% 이하 & 후속파 존재 시 전술 후퇴
    rallyDist: 11.5,              // 성문 밖 11.5칸 큰길 집결점
    rallyRadius: 2.5,
    retreatMaxSec: 4.5,
    retreatSpeedMul: 1.35,
    rallyWaitSec: 5.0,            // 집결지에서 후속파 대기 최대 5초
    minRegroupCount: 8,           // 8기 이상 모이면 재집결 돌격, 미달 시 완전 패주
    maxRegroupsPerSiege: 1,       // 침공당 재집결 최대 1회(전투 늘어짐 방지)
    chargeSpeedMul: 1.20,         // 재집결 돌격 시 4초간 이속 +20%
    chargeDurSec: 4.0,
    fleeLifeSec: 3.5,             // 완전 패주 시 화면 이탈 소멸 시간
    routReturnPopRatio: 0.10,     // 완전 패주 병력의 10%(최대 4기)만 거점 인구 환원
    routReturnPopCap: 4
  }
});

// game/js/data.js 내 SIEGE_UNITS 확장 (기존 특수병 5종·색상 보존 + 양동2파·대장 오라 추가) [추측]
Object.assign(D.SIEGE_UNITS, {
  wave2: {
    minTotal: 36,                 // 총 침공 규모 36기 이상부터 1파/2파 분할 가능
    minWave2Count: 10,
    maxWave2Count: 28,
    bigAt: 70,                    // 70기+ 대침공은 발동 확률 100% + 별동대 +15% 추가 증원
    bigBonusRatio: 0.15,
    allowOppositeAt: 70,          // 70기+ 동·남 침공만 반대편(180도) 문 기습 허용
    sameGateFallback: true,       // 옆 문이 모두 교전 중이면 주공 문 후속 증원파로 합류
    bySide: {
      east:  { chance: 0.45, delaySec: 13, ratio: 0.32, allowOpposite: true,  leadSpecial: 'sapper' },
      south: { chance: 0.50, delaySec: 11, ratio: 0.35, allowOpposite: true,  leadSpecial: 'ladder' },
      west:  { chance: 0.30, delaySec: 17, ratio: 0.28, allowOpposite: false, leadSpecial: 'ram' },
      north: { chance: 0.35, delaySec: 15, ratio: 0.30, allowOpposite: false, leadSpecial: 'banner' }
    }
  },
  boss: {
    spawnAtCount: 40,             // 40기+ 거점 침공에 선봉 대장 1기 동반
    heroFinishAt: 70,             // 70기+ 대침공 대장만 체력 1 하한(69기 이하는 포대·초소 처치 가능)
    kindBySide: { east: 'gobChief', south: 'silverWolf', west: 'ogre', north: 'graveGiant' },
    hpMulUnder70: 2.4,            // 40~69기 선봉장 체력 배율
    aura: {
      radius: 4.5,                // 주변 4.5칸 분대원 지휘 버프
      cycleMul: 0.80,             // 구조물 공격 속도 +25%(주기 ×0.80)
      moveMul: 1.15,              // 이동 속도 +15%
      rangedTakenMul: 0.80,       // 포대·원거리 피격 -20%
      minCycleMul: 0.72,          // 방패깃발병(banner)과 중첩 시 공격 주기 하한 캡
      minTakenMul: 0.45           // 방패깃발병(banner)과 중첩 시 원거리 피격 하한 캡
    },
    collapse: {
      shockRadius: 6.0,
      shockStunSec: 1.2,          // 대장 사망 즉시 주변 6칸 일반병 1.2초 경직
      nearRadius: 8.0,
      hurtHpRatio: 0.60,          // 체력 60% 이하 또는 8칸 이내 일반병 대상
      retreatShare: 0.65,         // 대상 일반병의 65% 즉시 사기 붕괴 후퇴
      fullRoutBelowRatio: 0.30    // 후속파 없고 생존 병력이 초기 총원의 30% 이하면 100% 총퇴각 승리
    }
  },
  colors: Object.assign(D.SIEGE_UNITS.colors, {
    bossRingOuter: '#A674FF',     // 독보라 지휘 외곽 고리 (빨강·진주황 0%)
    bossRingInner: '#E6D26A',     // 모래황토 지휘 내곽 고리
    wave2Arrow:    '#C77DFF',     // 양동 2파 도면 점선 화살표
    retreatFlag:   '#B8DCF8',     // 후퇴·패주 창백청백 표식
    regroupPulse:  '#98E05C'      // 재집결 석회연두 파동
  })
});
```

---

## 3. 새 경보 문구 및 색상표 (D-3 & 공성 AI 5회차)

- **글자 수 규칙**: `{문}`을 `'동문'`·`'서문'`·`'남문'`·`'북문'`(2자, 모두 받침 `'ㄴ'`으로 조사 `'을'` 공통 일치)으로 치환한 뒤 **공백 포함 `20~21자` · 공백 제외 `16~17자`**로 맞춰, 어떤 방식으로 글자 수를 세어도 `15~22자` 안에 정확히 들어간다.
- **색상 금기 준수**: 빨강·진한 주황(`R > 200 && G < 175 && B < 120` 및 적색 우세 영역) **`0건`**. 모든 색은 청록·하늘·연두·보라·밝은 금황(`G ≥ 210` 또는 `B > R`) 팔레트만 사용한다.

| 경보 키 | 발동 시점 | 우리말 경보 문구 (`15~22자`) | 글자 수<br>(공백포함/제외) | 색상 HEX (RGB · 색감) |
| :--- | :--- | :--- | :---: | :--- |
| `SCOUT_LV3` | 정찰 3단 양동 2파 사전 간파 | `정찰망이 적군의 양동 기습을 간파합니다` | 21 / 17 | `#72EFDD` (`114,239,221` · 밝은청록) |
| `POST_GUARD_SET` | 지휘소 길드 모험가 초소 배정 | `{문} 초소에 길드 수비대가 배치됩니다` | 20 / 16 | `#80DEEA` (`128,222,234` · 옥빛청록) |
| `RAID_GUARD_GAP` | 레이드 차출로 성벽 초소 공백 | `원정 차출로 성벽초소 수비가 비어갑니다` | 21 / 17 | `#FFE066` (`255,224,102` · 밝은황금) |
| `TURRET_RELOAD` | 교전 중 포대 형태 교체 재장전 | `{문} 포대를 고쳐 매며 다시 장전합니다` | 21 / 16 | `#90CAF9` (`144,202,249` · 강철하늘) |
| `STREAK_IRON` | 철벽 수성 달성 및 연승 상승 | `철벽 수성으로 길드 사냥터가 활기찹니다` | 21 / 17 | `#FFF176` (`255,241,118` · 레몬황금) |
| `MORALE_DIP` | 내성 함락 사기 위축 발동 | `내성이 뚫려 성채의 사기가 위축됩니다` | 20 / 16 | `#B39DDB` (`179,157,219` · 안개보라) |
| `MORALE_RECOVER` | 금화 수습·거점 토벌로 사기 회복 | `성채를 추슬러 길드 사기가 되살아납니다` | 21 / 17 | `#A5D6A7` (`165,214,167` · 비취연두) |
| `FLANK_WAVE2` | 양동 2파 별동대 옆 문 출현 | `적군 별동대가 허술한 {문}을 기습합니다` | 21 / 17 | `#C77DFF` (`199,125,255` · 자주보라) |
| `BOSS_APPEAR` | 공성 대장 등판 및 지휘 오라 점등 | `적군 대장이 나타나 공성군을 독려합니다` | 21 / 17 | `#E6D26A` (`230,210,106` · 모래황토) |
| `BOSS_DECREE` | 대장 강제 작전(약점 돌파) 하달 | `대장이 군기를 흔들어 총돌격을 명합니다` | 21 / 17 | `#A674FF` (`166,116,255` · 독보라) |
| `BOSS_ROUT` | 대장 격파 → 적군 사기 붕괴 | `대장이 쓰러지자 적군 대열이 무너집니다` | 21 / 17 | `#4ED4C6` (`78,212,198` · 청록민트) |
| `ENEMY_RETREAT` | 선봉 분대 궤멸 → 큰길 전술 후퇴 | `밀려난 적군 잔당이 큰길로 물러납니다` | 20 / 16 | `#B8DCF8` (`184,220,248` · 창백청백) |
| `ENEMY_REGROUP` | 후퇴 잔당 + 후속파 재집결 돌격 | `흩어진 적군이 후속대와 합쳐 밀려옵니다` | 21 / 17 | `#98E05C` (`152,224,92` · 석회연두) |

```javascript
D.DEFENSE.alerts = Object.assign(D.DEFENSE.alerts || {}, {
  SCOUT_LV3:      { text: '정찰망이 적군의 양동 기습을 간파합니다', color: '#72EFDD' },
  POST_GUARD_SET: { text: '{문} 초소에 길드 수비대가 배치됩니다',   color: '#80DEEA' },
  RAID_GUARD_GAP: { text: '원정 차출로 성벽초소 수비가 비어갑니다', color: '#FFE066' },
  TURRET_RELOAD:  { text: '{문} 포대를 고쳐 매며 다시 장전합니다',   color: '#90CAF9' },
  STREAK_IRON:    { text: '철벽 수성으로 길드 사냥터가 활기찹니다', color: '#FFF176' },
  MORALE_DIP:     { text: '내성이 뚫려 성채의 사기가 위축됩니다',   color: '#B39DDB' },
  MORALE_RECOVER: { text: '성채를 추슬러 길드 사기가 되살아납니다', color: '#A5D6A7' },
  FLANK_WAVE2:    { text: '적군 별동대가 허술한 {문}을 기습합니다', color: '#C77DFF' },
  BOSS_APPEAR:    { text: '적군 대장이 나타나 공성군을 독려합니다', color: '#E6D26A' },
  BOSS_DECREE:    { text: '대장이 군기를 흔들어 총돌격을 명합니다', color: '#A674FF' },
  BOSS_ROUT:      { text: '대장이 쓰러지자 적군 대열이 무너집니다', color: '#4ED4C6' },
  ENEMY_RETREAT:  { text: '밀려난 적군 잔당이 큰길로 물러납니다',   color: '#B8DCF8' },
  ENEMY_REGROUP:  { text: '흩어진 적군이 후속대와 합쳐 밀려옵니다', color: '#98E05C' }
});
```

---

## 4. 회차별 JSC 헤드리스 검사 항목 (각 5개)

### 4-1. 디펜스 D-3 (`tools/v234h-defense-d3.js`) JSC 검사 5항목

| 번호 | 검사명 | JSC 헤드리스 단언(`check`) 조건 |
| :---: | :--- | :--- |
| **1** | **정찰 3단 해금 · 압력 감속 · 조기 판독** | `watchpost` + 문 수비 `1명` 상태에서 `scoutLevel === 2`였다가, 해당 문 초소 `2석` 만석(또는 분지 `'defend'` 파티 활성화) 시 `scoutLevel === 3`으로 오르고, 해당 방면 거점 재생량이 `×0.85`로 줄며, 압력 `65%` 보고 객체에 정확한 `count`·특수병 목록·추천 `gap.slot`이 포함될 것. |
| **2** | **모험가 초소 직군 배치 및 자동 사냥 충돌 무결성** | `archer`/`wizard` 배정 시 성벽 초소(`WALL_POSTS`, 사거리 `+1.5`·사수 우선)에, `knight`/`lancer` 배정 시 문 앞 지상(`저지 +2`)에 배치될 것; `st.viewing` 및 `inRaid` 모험가는 배정이 거부되고, 사냥 중 배정 시 `prevTask` 백업 및 워커 종료(`workers.has(id) === false`), `applyPolicy` 실행 후에도 초소 고정 유지, 해제 시 `prevTask` 복귀 및 수성 승리 시 `60%` 경험치가 적립될 것. |
| **3** | **철벽 연승 가속 및 패배 가혹 벌 `0` 불변성** | 외성문 잔여 `70%+` 무결점 `5연승` 시 길드 자동 사냥 보상이 `×1.15`·쐐기돌 `+1`이 되고 `45%` 일반 승에서는 연승이 유지될 것; 반대로 `BATTERED`·`OUTER_FALL`·`SANCTUM_FALL` 3단계 패배를 모두 발생시켜도 **개인·창고 물약 감소량 `=== 0`**, **장비·포대·`slotPlus`·`guardPlus` 감소량 `=== 0`** 이며, `90G` 즉시 수습 또는 거점 1곳 토벌 즉시 `moraleDip`이 `0초` 해제될 것. |
| **4** | **현 성 도면 16슬롯 지형 보정 및 파열 정지** | `slots[0..3]`(`CORNER_TOWER`) 사거리 `+1.5`(기존 `cornerRange` 중복 합산 없이 정확히 `+1.5`)·대투석기 `×1.15`, `slots[4..11]`(`GATE_OVERHANG`) `oil`·`saw` 피해 `×1.20`·피격 `×0.85`, `slots[12..15]`(`FLANK_BASTION`) 사거리 `+0.5`·대사다리/땅굴 `×1.20`이 `towerStats`와 실피해에 일치하고, `west_L` 파열 시 `#8`·`#14`는 정지하되 북서 망루(`#3`)는 `north_L` 생존 중 가동을 유지할 것. |
| **5** | **교전 중 12초 재장전 및 경보 길이·금지색 차단** | 평시 형태 교체 시 `defCd[i] === 0`으로 즉시 발사되나, `12칸` 내 적 교전 중 교체 시 `buildLock` 위에서도 교체가 성사되면서 `12초` 동안 발사가 멈추고 재장전/고장 중 재교체가 거부될 것; `D.DEFENSE.alerts` 전 항목이 `{문}→'동문'` 치환 후 `15 <= len <= 22`이고 금지색(`r > 200 && g < 175 && b < 120`)이 `0건`일 것. |

---

### 4-2. 공성 AI 5회차 (`tools/v234i-siege-ai5.js`) JSC 검사 5항목

| 번호 | 검사명 | JSC 헤드리스 단언(`check`) 조건 |
| :---: | :--- | :--- |
| **1** | **양동 2파 시차 분할 및 허술한 옆 문 타격** | `48기` 남문 침공(`wave2` 확정 시드) 개시 시 1파 `31기(65%)`가 먼저 출발하고 정확히 `11초` 뒤 2파 `17기(35%)`가 스폰되며, 서문에 주인공+초소 2명을 두고 동문을 비워 두었을 때 2파 목표 문이 `east`로 결정(동·서 모두 교전 중일 때는 `south` 후속파로 폴백)될 것. |
| **2** | **대장 지휘 오라 및 깃발 중첩 하한 캡** | 대장 반경 `4.5칸` 안 분대원의 구조물 공격 주기가 `×0.80`·이속 `×1.15`·포대 피격 `×0.80`으로 적용되고, 같은 자리에 `banner`(`taken: 0.55`, `haste: 0.15`)를 겹쳐 세웠을 때 최종 공격 주기 배율이 `0.72` 미만으로, 포대 피격 배율이 `0.45` 미만으로 내려가지 않을 것. |
| **3** | **대장 작전 강제 하달 및 70기 기준 마무리 분리** | 정문에 목책+수비 2명이 있고 `west_R` 체력이 `40%`인 전선에 대장이 진입하면, `lock`이 남은 주변 분대까지 즉시 `WALL_BREAKER:west_R`(원거리는 `TURRET_SNIPE`)로 동기화(단 `decoy` 분대는 제외)되며, `48기` 침공 선봉장은 포대 사격만으로 `hp === 0` 격파가 가능하고 `72기` 침공 대장은 포대 사격 시 `hp === 1`에서 멈출 것. |
| **4** | **대장 격파 사기 붕괴 및 잔당 총퇴각** | 대장 처치 순간 지휘 버프와 강제 작전이 해제되고 반경 `6칸` 일반병에 `1.2초` 경직이 걸리며, 부상·근접 일반병의 약 `65%`가 후퇴 상태로 전환되고, 후속 대기파 없이 생존 병력이 초기 총원의 `<= 30%`일 때 전원 총퇴각(`FULL_ROUT`)하며 즉시 수성 승리 정산이 완료될 것. |
| **5** | **전술 후퇴 · 1회 재집결 우회 · 전투 지연 방지** | 후속 2파가 행군 중일 때 1파 10인 분대 중 8기를 처치(`20% <= 25%`)하면 생존 2기가 `11.5칸` 집결지로 후퇴해 2파와 합류(`>= 8기`)한 뒤 `failedPlanPenalty(-22)`를 반영해 기존 정문 대신 약한 성벽 구간이나 옆 문으로 재돌격하고, 두 번째 궤멸 또는 후속파 부재 시에는 재집결 없이 `3.5초` 내 완전 패주 소멸하며 저장·불러오기(`saveSiege`/`restoreSieges`) 후에도 재집결 횟수(`regroupCount`)가 보존될 것. |
