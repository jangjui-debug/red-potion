# D5c 작업 지시서 — 본부 장비 옵션 재련 (v2.31c)

> 작성: 안티(설계) · 기준 버전: **v2.31b** (D5a 공방 · D5b 본부 장비 배분 완료) · 저장 대상: `docs/design/설계_D5c_작업지시_안티.md`

---

## 폰 3분 요약

1. **목표:** 이미 게임에 있는 개인 **담금질(`temper`)** 엔진을 새로 만들지 않고 그대로 재사용해, **길드 본부 공방에서 창고 장비(`st.stash`)의 보조 옵션 1줄을 `st.hqRes`(잿가루 + 레이드 재료)로 끝없이 다시 굴리는** 소비처를 연다.
2. **2단 재련 구조:**
   - **일반 재련:** 잿가루만 소비(`2 / 5 / 10`, 기존 `temperCost`와 100% 동일) → 전체 범위 무작위.
   - **정밀 재련:** 잿가루(`4 / 8 / 15`) + 레이드 재료 1개 → **상위 절반 범위 보장**(`Math.ceil((low + high) / 2) ~ high`), 4티어·★ 장비의 종결 옵션 노림용.
3. **단순·안전 규칙:** **길드 창고에 있는 장비만** 재련한다(낀 장비는 D5b 교체로 창고에 넣은 뒤 재련 — 작업자 동기화 충돌·맨손 사망 위험 0). **강화 수치(`it.lv`)·파괴 규칙은 절대 불변, 보호 수단 일절 없음.**
4. **폰 화면:** 새 상시 단추 **0개**, 새 그림 **0장**, 빨강·진한 주황 **금지**. 공방 칸 안에 `⚒ 옵션 재련` 진입 단추 1개만 두고, 누르면 D5b `⚔ 장비`와 같은 전용 시트에서 **옵션 줄 고르기 → 재련 → 전/후 비교(`새 옵션 적용` / `기존 유지`)**를 끝낸다.
5. **주인 결정:** 맨 아래 질문 **2개**만 확인하면 Claude가 바로 코딩할 수 있다. (D5c 뒤에는 D5d를 건너뛰고 **바로 D6 길드 성장**으로 가는 것을 추천.)

---

## 1. 핵심 설계 판단 4가지

| 판단 주제 | 결론 | 근거 |
|---|---|---|
| **① 기존 `temper` 재사용** | `temperCost` · `temperCandidates` · `rollTemper`를 **그대로 재사용** (`w` 자리에 `{ rng: Math.random }` 전달, 정밀 재련용 선택 인자 `opts = { highHalf: true }`만 끝에 추가) | D5a `makeGear`도 이미 `w = { rng: Math.random }`을 넘긴다. 기존 3인자 호출(`rollTemper(it, idx, w)`)은 100% 불변이라 개인 담금질 회귀 위험 0. 테스트에서는 결정적 `{ rng }` 주입 가능. |
| **② 비용 연동** | 일반 재련은 기존 `DATA.GEAR_TEMPER.costAsh`(`2 / 5 / 10`)와 **동일**, 정밀 재련은 잿가루 `4 / 8 / 15` + 레이드 재료 `1` | 본부 일반 재련이 더 비싸면 개인 담금질로 우회할 동기가 생기고, 더 싸면 개인 담금질이 죽는다. 정밀 재련에만 잿가루 1.5배+재료를 얹어 '끝없는 잿가루·재료 소비처'를 만든다. |
| **③ 고티어·★ 추가 가치** | 레이드 재료 1개로 **상위 절반 범위 보장(`highHalf`)**. 강화 수치·파괴 규칙 비접촉, 보호 수단 금지 | `DATA.GEAR_OPTIONS` 전 14종×3등급에서 `ceil((low+high)/2)`가 정확히 상위 절반(빛나는 `atk 4`·`def 3`·`multi 2`·`reduce 2`·`potion 2` 최상급 확정)을 낸다. ★·고티어일수록 재료 투입 체감이 크다. |
| **④ 낀 장비 처리** | **창고 장비(`st.stash`)만 재련.** 낀 장비는 D5b에서 다른 장비로 교체해 창고로 내린 뒤 재련 | 사냥 중인 작업자 장비를 직접 재련하면 2단계 보류(`pending`) 동기화가 꼬이고, 무기를 강제로 벗기면 맨손 전투로 사망할 수 있다. D5b 1탭 교체로 이미 충분히 편하다. |

---

## 2. 기능 규칙

### 규칙 A. 대상 장비와 재련 2종
- **대상:** 길드 창고(`st.stash`)의 `e.k === 'gear'` 항목 중 아래를 모두 만족하는 장비.
  - `e.item?.grade`가 `DATA.GEAR_GRADE`에 존재하고 `Array.isArray(e.item.options) && e.item.options.length > 0`.
  - D5b 작업자 장착 대기 목록(`pendingEq.has(e.uid)`)에 **없음**.
  - 티어 제한 없음(1~4티어 및 `it.raid === 1` ★장비 전부 가능 — 단, 정밀 재련은 해당 레이드 재료가 있어야 실행).
- **모드 2종:**
  1. **일반 재련 (`normal`):** `st.hqRes.ash`에서 `temperCost(it)` 차감 → `rollTemper(it, optIndex, w)` 실행.
  2. **정밀 재련 (`precision`):** `st.hqRes.ash`에서 정밀 잿가루 비용 + `st.hqRes[matKey]`에서 `1` 차감 → `rollTemper(it, optIndex, w, { highHalf: true })` 실행.
- **정밀 재련 레이드 재료 매핑 (출처/티어 자동 지정):**
  - `it.raid === 1` (★장비): D5a `salvageValue`와 같은 규칙으로 `it.raidKey` 재료 사용 (`waste_smelter` → `blackIron`, `volcano_caldera` → `whiteSulfur`, `jungle_altar` → `venomSap`, 출처 미상 시 `blackIron`).
  - 일반 장비: `tier <= 3` → `blackIron`, `tier >= 4` → `whiteSulfur`.
- **정밀 재련 상위 절반 범위 공식 (`highHalf`):**
  - 각 후보의 하한을 `effLow = Math.ceil((low + high) / 2)`로 올린다.
  - **중복 결과 방지:** `key === cur.key`일 때 `tierValue(it, v) !== cur.value`인 `v ∈ [effLow, high]`가 하나도 없으면(이미 그 키의 최대값일 때) 그 키를 후보에서 제외한다. *(모든 슬롯에 옵션 후보가 최소 5종, 최대 장착 줄은 3줄이므로 다른 키 후보가 항상 2종 이상 남는다.)*

### 규칙 B. 전/후 보류 상태 (`st.hqTemper`)와 안전장치
- 본부 상태 `st`에 보류 1건 저장:
  ```js
  st.hqTemper = {
    uid, optIndex, mode,           // 'normal' | 'precision'
    oldOpt: { key, value },
    newOpt: { key, value },
    cost: { ash, matKey, matN }    // 기록용 (유지 시 환급 없음)
  }
  ```
- **선택 2가지:**
  - **`새 옵션 적용`:** `st.stash`에서 `uid` 장비를 찾아 `it.options[optIndex] = { key: newOpt.key, value: newOpt.value }`, `st.hqTemper = null`, `vaultSync(); save()`.
  - **`기존 유지`:** 장비 불변, `st.hqTemper = null`, `save()`. (자재 환급 없음.)
- **보류 중 잠금 (필수):**
  - `st.hqTemper`가 있을 때 다른 장비·다른 줄 재련 차단 (`먼저 뽑은 옵션을 선택하세요`).
  - `st.hqTemper.uid === e.uid`인 장비는 **`salvage`(개별 분해) · `bulkList`(일괄 분해) · `fitsAdv`(장착·자동 장착)** 에서 모두 제외/차단.
  - 예외 복구: 만약 `st.hqTemper.uid`가 창고에 존재하지 않으면(데이터 불일치 방어) `st.hqTemper = null`로 자동 정리.
- **절대 불변 항목:** `it.lv`(강화 수치), `it.tier`, `it.grade`, `it.raid`, `it.raidKey`, `it.special`, 강화 확률·파괴 규칙은 어떤 경우에도 건드리지 않는다.

### 규칙 C. 횟수 제한 없음
- 같은 장비, 같은 옵션 줄을 자재가 있는 한 몇 번이든 다시 굴릴 수 있다(비용 고정 — 끝없는 잿가루·재료 소비처).

---

## 3. 화면 설계 (폰 세로 390×844)

- **새 상시 단추 0개 · 새 그림 0장 · 빨강/진한 주황 hex 전면 금지.**
- **진입점:** 기존 공방 칸(`renderWorkshop`)의 `⚡ 길드 자동 배분` · `🧹 분해` 줄에 **`⚒ 옵션 재련`** 버튼 1개 추가.
  - `st.hqTemper`가 남아 있으면 버튼 테두리 금색 `#ffd166` + `<small>선택 대기</small>`.
- **전용 시트 (`renderTemper`, D5b `renderEquip`과 동일한 `sheet rpg-sheet hq-box` 틀):**

```text
┌─────────────────────────────────────────┐
│ ⚒ 장비 옵션 재련                         │
│ 자재함 · 잿 142 · 흑철 9 · 유황 6 · 수액 4 │  ← 청록 #73edce
├─────────────────────────────────────────┤
│ [창고 장비 선택] (★·고티어·점수순, 최대 24)│  ← 보류 중엔 잠금/선택 장비 고정
│ [★ 화염 대검 4T +5] [3T 판금갑옷] ...    │  ← 선택됨: 금 #ffd166
├─────────────────────────────────────────┤
│ ★ 화염 대검 · 4T +5 · 214점 (강화 불변)   │
│ ① 공격력 +3  (범위 3~4)   [선택됨]       │  ← 선택 줄: 청록 #73edce
│ ② 이동 속도 +8 (범위 8~10)              │
│ ③ 최대 체력 +20 (범위 18~24)            │
├─────────────────────────────────────────┤
│ (보류 없을 때)                           │
│ [일반 재련: 잿 10]  [정밀 재련: 잿 15·수액 1]│ ← 일반 청록 / 정밀 금 #ffd166
│                     (상위 절반 보장)      │
├─────────────────────────────────────────┤
│ (보류 있을 때 — 위 두 버튼 자리에 교체 표시)│
│ 기존: 공격력 +3         │ 새 옵션: 공격력 +4 │
│ 점수: 214점             │ 점수: 224점 (+10⬆)│ ← 상승 연두 #9be37a / 하락 회색 #9aa4b2
│ [✅ 새 옵션 적용]        [기존 유지]      │ ← 적용 연두 #9be37a / 유지 ghost
├─────────────────────────────────────────┤
│                  [뒤로]                  │
└─────────────────────────────────────────┘
```

- **표시 디테일:**
  - 옵션 줄의 `(범위 A~B)`는 `tierValue(it, low)`~`tierValue(it, high)`(티어 배율 반영 실제 값)으로 표시해 유저가 지금 옵션이 최상급인지 한눈에 알 수 있게 한다.
  - 전/후 점수 차이는 기존 `KnightGear.score`로 계산: 원본 `it`와 옵션 1줄만 바꾼 사본의 점수 차 `diff`. (`diff > 0`이면 `#9be37a`로 `+N점 ⬆`, `diff <= 0`이면 `#9aa4b2`로 `N점` — **빨강 금지**.)
  - 시트를 닫았다 다시 열어도 `st.hqTemper`가 있으면 해당 장비·옵션 줄·전/후 비교 화면을 즉시 복원.

- **허용 색상표:**

| 용도 | 색상 코드 |
|---|---|
| ★ 장비 · 정밀 재련 · 보류 대기 강조 | `#ffd166` (금색) |
| 자재함 · 선택된 옵션 줄 · 일반 재련 | `#73edce` (청록) |
| 빛나는 등급 · 4티어 표시 | `#c77dff` (보라) |
| 점수 상승 · 새 옵션 적용 버튼 | `#9be37a` (연두) |
| 점수 변동 없음/하락 · 비활성 · 유지 | `#9aa4b2` / `#5c6670` (회색) |

---

## 4. 처음 값 (`docs/balance/밸런스_나중_목록.md` 기록 대상)

| 항목 | 처음 값 | 근거 (1줄) |
|---|---|---|
| 일반 재련 잿가루 (`rough` / `forged` / `radiant`) | **2 / 5 / 10** | 기존 `DATA.GEAR_TEMPER.costAsh`와 100% 일치시켜 개인 담금질과 형평성 유지 |
| 정밀 재련 잿가루 (`rough` / `forged` / `radiant`) | **4 / 8 / 15** | 일반의 1.5~2배; 빛나는 정밀 1회가 레이드 1판 납품 잿가루(10~18)와 맞물리는 끝없는 잿가루 소비처 |
| 정밀 재련 레이드 재료 수량 | **1개** (출처·티어 자동 매핑) | 레이드 1판 재료 납품(4개)당 정밀 재련 4회, 3종 재료(`blackIron`·`whiteSulfur`·`venomSap`) 모두에 소비처 분산 |
| 정밀 재련 범위 하한 | **`Math.ceil((low + high) / 2)`** | `DATA.GEAR_OPTIONS` 14종×3등급 전부에 자연스럽게 맞아 상위 절반(빛나는 핵심 옵션 최상급) 보장 |
| 본부 동시 보류 한도 | **1건 (`st.hqTemper`)** | 개인 `p.pendingTemper`와 동일한 단순 구조, 새로고침·분해·장착 충돌 방지 |
| 시트 표시 창고 장비 수 | **최대 24점** (★·티어·점수 내림차순) | D5b `renderEquip`의 `slice(0, 24)` 기준과 통일해 폰 세로 스크롤 길이 일정 유지 |

---

## 5. 코드 변경 지점 (확정 vs 추정)

> 자료에서 실제 이름과 구조가 확인된 것만 **확정**, 자료 범위 밖은 **추정**으로 적었다. 구현 전 `grep`으로 정확한 심볼을 확인할 것.

| 파일 | 위치 / 심볼 | 구분 | 변경 내용 |
|---|---|---|---|
| `data.js` *(경로 `game/js/data.js` 추정)* | `DATA.HQ_WORKSHOP` | **확정(`DATA.HQ_WORKSHOP`)** | `temper: { precisionAsh: { rough: 4, forged: 8, radiant: 15 }, precisionMat: 1 }` 추가. 기존 `DATA.GEAR_TEMPER.costAsh`(`2/5/10`)는 수정 금지 |
| `data.js` *(또는 `KnightGear` 정의부 — 추정)* | `temperCandidates(it, optIndex=0, opts=null)` · `rollTemper(it, optIndex, w, opts=null)` | **확정(함수명·본문)** / export 여부 **추정** | `opts?.highHalf` 지원 추가: `effLow = opts?.highHalf ? Math.ceil((low + high) / 2) : low`, `sameKey`에서 `[effLow, high]`에 현재값과 다른 값이 없으면 후보 제외. `temperCost` · `temperCandidates` · `rollTemper`를 `window.KnightGear`에 노출(미공개 상태라면 추가) |
| `game/js/guild_hq.js` | `temperMat(it)` · `temperCostHQ(it, mode)` · `hqTemperRoll(uid, optIndex, mode, rng)` · `hqTemperApply()` · `hqTemperKeep()` | **신규** (`WS`, `hqRes`, `KG`, `pendingEq`, `st.stash`, `vaultSync`, `save`는 **확정**) | 본부 재련 로직 3종 구현. `rng` 인자 생략 시 `Math.random` 사용(`{ rng: rng || Math.random }`). 보류 생성·적용·유지 시 `save()` 호출 |
| `game/js/guild_hq.js` | `salvage` · `bulkList` · `fitsAdv` | **확정** | `st.hqTemper?.uid === e.uid` (또는 `uid`)일 때 분해 차단(`재련 선택 대기 중인 장비`), 일괄 분해·장착 후보에서 제외 |
| `game/js/guild_hq.js` | `renderWorkshop()` | **확정** | `⚡ 길드 자동 배분` · `🧹 분해` 줄에 `⚒ 옵션 재련` 버튼(`data-act="wtemper"`) 추가 (보류 있으면 금색 테두리 + `선택 대기`) |
| `game/js/guild_hq.js` | `renderTemper()` *(신규)* · 클릭 분기(`data-act`) · `save()`/`load()` 직렬화 · `GuildHQ` 테스트 API 노출부 | **추정** | 전용 시트 렌더(장비 목록 → 옵션 줄 → 일반/정밀 재련 → 전/후 점수 비교 & 적용/유지), `st.hqTemper` 저장·복원 및 구버전 `null` 보정, 테스트용 API 연결 |
| `docs/balance/밸런스_나중_목록.md` | 파일 끝 | **확정** | D5c 재련 처음 값(일반/정밀 비용 · 상위 절반 하한 규칙) 추가 |

---

## 6. 기존 검사 안 깨지게 할 점

1. **기존 개인 담금질 100% 보존:** `action(p, a, w)`의 `temperRoll`/`temperApply`/`temperKeep`, `p.pendingTemper`, `DATA.GEAR_TEMPER.costAsh`(`2/5/10`)는 한 줄도 바꾸지 않는다. `temperCandidates(it, optIndex)`(2인자)와 `rollTemper(it, optIndex, w)`(3인자)는 `opts` 미전달 시 기존과 바이트 단위로 같은 결과를 내야 한다.
2. **`v229c-boss-special.js`:** `DATA.DUNGEON_SPECIAL.pools` 키(15개)를 건드리지 않는다.
3. **`v202-caves.js`:** 동굴 코드 비접촉. `guild_hq.js`의 `renderTemper()`에도 빨강·진한 주황 hex를 절대 넣지 않는다.
4. **D5a·D5b 검사 (`v231a-workshop.js`, `v231b-hq-equip.js`, `v231b-worker-equip.js`):**
   - `st.hqTemper`가 없는 옛 본부 상태를 불러와도 예외 없이 `null`로 동작.
   - `st.hqTemper === null`일 때 `salvage`, `salvageBulk`, `fitsAdv`, `autoEquipAll`, `renderWorkshop` 동작 불변.
5. **강화·파괴 비접촉:** 재련은 `it.options[optIndex]`만 바꾼다. `it.lv`·`it.raid`·`it.raidKey`·`it.special`·`it.tier`·`it.grade`·강화 로직에 손대지 않는다.
6. **검증 순서:** `v231c-hq-temper.js` → `v231a-workshop.js` → `v231b-hq-equip.js` → `v231b-worker-equip.js` → `v229c-boss-special.js` → `v202-caves.js` 단독 확인 후, 커밋 전 `tools/run-tests.sh` 전체 실행.

---

## 7. 새 검사 파일과 단언 목록

- **새 파일 이름:** `game/tools/v231c-hq-temper.js`
- **실행 명령:** `"/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc" tools/v231c-hq-temper.js -- .`

| # | 검사 항목 | 단언 (Assert) |
|---|---|---|
| 1 | 데이터·기존 호환 | `DATA.HQ_WORKSHOP.temper.precisionAsh`가 `{rough:4, forged:8, radiant:15}`이고, `DATA.GEAR_TEMPER.costAsh`는 `{rough:2, forged:5, radiant:10}` 불변. 3인자 `rollTemper(it, 0, {rng})` 정상 반환 |
| 2 | 구버전 세이브 호환 | `hqTemper` 키가 없는 본부 저장본을 복원해도 오류 없이 `st.hqTemper === null` |
| 3 | 일반 재련 & 보류 생성 | 창고 벼린 3T 장비 0번 줄 일반 재련 → `hqRes.ash`가 정확히 5 차감, `st.hqTemper` 생성(`uid`, `optIndex:0`, `oldOpt`, `newOpt`), **적용 전 원본 `it.options[0]` 불변** |
| 4 | 새 옵션 적용 (`Apply`) | `hqTemperApply()` 호출 시 `it.options[0]`이 `newOpt`로 바뀌고 `st.hqTemper === null`, `it.lv`·`it.raid`·`it.special` 불변, `KnightGear.score(it)`가 새 옵션 반영 |
| 5 | 기존 유지 (`Keep`) | `hqTemperKeep()` 호출 시 `it.options[0]`이 `oldOpt` 그대로, `st.hqTemper === null`, 소비된 잿가루 환급 없음 |
| 6 | 정밀 재련 비용·재료 매핑 | 3T 일반→`blackIron -1`, 4T 일반→`whiteSulfur -1`, 제단 ★(`raidKey:'jungle_altar'`)→`venomSap -1`, 잿가루는 등급별 `4/8/15` 정확 차감 |
| 7 | 정밀 재련 상위 절반 보장 | 시드 RNG로 빛나는 4T / ★ 장비 정밀 재련 30회 반복 시, 모든 `newOpt`가 `(key, value) !== (oldOpt.key, oldOpt.value)`이며 `newOpt.value >= tierValue(it, Math.ceil((low + high) / 2))` |
| 8 | 자재 부족 차단 | 잿가루 부족(일반·정밀) 또는 레이드 재료 0(정밀) 시 실패 반환, 자재 변동 0, `st.hqTemper === null` |
| 9 | 중복 보류 차단 | `st.hqTemper`가 있는 상태에서 다른 창고 장비 재련 시도 → 차단 반환, 기존 `st.hqTemper`와 자재 변동 0 |
| 10 | 보류 중 분해·장착 잠금 | `st.hqTemper.uid` 장비에 `salvage(uid, true)` 차단, `bulkList()` 제외, `fitsAdv(a, e) === false` |
| 11 | 장착 대기·무옵션 차단 & 저장 왕복 | `pendingEq`에 걸린 장비나 `options`가 빈 장비는 재련 차단. 보류 상태로 `save()`→복원 후 `st.hqTemper`가 유지되고 이어서 `hqTemperApply()`가 정상 완료 |

---

## 8. 주인에게 묻는 질문 (최대 2개)

1. **정밀 재련의 레이드 재료 선택 방식:** 1~3T·용광로★=`흑철`, 4T·칼데라★=`유황`, 제단★=`수액`으로 **자동 지정**할까요, 아니면 보유한 재료 3종 중 **유저가 매번 1개를 직접 고르게** 할까요?
   - **추천 답:** **자동 지정.** 폰 화면에서 고르는 단계를 줄이고, 레이드 재료 3종 모두에 자연스러운 고정 소비처가 생긴다.
2. **정밀 재련 잿가루 비용:** 레이드 재료 1개만 추가(잿가루는 일반과 동일 `2 / 5 / 10`)로 할까요, 아니면 **잿가루 `4 / 8 / 15` + 재료 1개**로 잿가루 소비를 더 키울까요?
   - **추천 답:** **잿가루 `4 / 8 / 15` + 재료 1개.** D5c의 목적이 '끝없는 잿가루 소비처'이므로, 상위 절반 보장의 대가로 잿가루도 1.5배 태우는 편이 장기 순환에 맞다.

---

## 9. D5 다음 단계 한 줄 추천

- **D5d(선택)는 건너뛰고 바로 D6(길드 성장)으로 가라.** 공방 단계 1~3·창고 칸 확장은 본질적으로 본부 시설 업그레이드이므로, D5d로 따로 떼면 D6 본부 시설(작전실·훈련장·보급고)과 구조가 겹친다 — D6 첫날 시설 목록에 '공방 확장'을 함께 묶는 편이 깔끔하다.
