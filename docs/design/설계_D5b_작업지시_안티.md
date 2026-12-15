# D5b 작업 지시서 — 본부 장비 배분 & 원탭 갈아입히기

> 작성: 안티(설계) · 기준 버전: **v2.31a** (D5a 본부 공방 완료) · 목표 버전: **v2.31b** · 저장 대상: `docs/design/설계_D5b_작업지시_안티.md`

---

## 폰 3분 요약

1. **목표:** D5a에서 공방으로 빚거나 사냥으로 쌓인 길드 창고(`st.stash`) 장비를, **모험가를 `보기`로 바꾸지 않고 본부 안에서 바로 입히고·원탭 자동 장착하고·남는 저티어를 한 번에 분해**한다.
2. **핵심 난제 해결(저장본 충돌):** 일하는 모험가는 웹 워커(`sim_worker.js`)가 주인이다. **`(가)` 작업자에 `equip` 메시지를 보내 작업자 안에서 직접 갈아입히는 방식**을 채택한다. (파티/던전 진행 끊김 0, `KnightGear.sync` 100% 일치, 원자적 교환으로 복제·증발 방지.)
3. **규칙 요약:**
   - **길드 창고 ↔ 모험가 맞교환:** 창고 장비 장착 시 빠진 기존 장비(양손무기 전환 시 방패 포함)는 창고로 복귀.
   - **자동 장착 기준:** `KnightGear.score(it)` 점수가 더 높은 직업·부위 적합 장비만 장착.
   - **보호 규칙 유지:** 강화 파괴 규칙은 **절대 건드리지 않는다(파괴 보호 금지)**. 일괄 분해는 D5a와 동일하게 **★ 장비·+5강 이상 장비 무조건 제외 + 2탭 확인**.
4. **화면 제약 준수:** 폰 세로(390×844), **새 상시 단추 0개**(모험가 행의 `⚔ 장비`와 기존 공방/창고 칸 내부 단추만), **새 그림 0장**, **빨강·진한 주황 금지**(연두 `#9be37a`·청록 `#73edce`·금 `#ffd166`·보라 `#c77dff`만).
5. **주인 결정 필요:** 맨 아래 질문 2개만 답하면 Claude가 바로 구현 가능.

---

## 1. 핵심 설계 결정: 일하는 모험가 장비 교체 방식

모험가 저장본(`a.blob`)의 주인은 상태에 따라 셋으로 갈린다.

| 모험가 상태 | 저장본 주인 | 교체 방식 |
|---|---|---|
| **보는 모험가** (`st.viewing === a.id`) | 전경 엔진 `G().S.world.localActor` | 전경 `localActor`에 직접 장착 → `sync(p)` → `vaultSync()` → `syncViewed()` |
| **쉬는 모험가** (`!workers.has(a.id)`, `a.blob` 있음) | 본부 `a.blob` (JSON) | 본부가 `a.blob` 파싱 → 장착 규칙 동일 적용 → `a.blob` 재저장 *(미출전 신입 `!a.blob`은 차단)* |
| **일하는 모험가** (`workers.has(a.id)`) | 백그라운드 웹 워커 (`sim_worker.js`) | **아래 3안 비교 후 `(가)` 채택** |

### 일하는 모험가 3가지 방안 비교

| 방안 | 동작 | 장점 | 단점 (코드 근거) | 판정 |
|---|---|---|---|---|
| **(가) 작업자에 메시지 전송** | 본부가 `equip` 메시지 전송 → `sim_worker.js`가 `asMember(mid, ...)` 안에서 장착 후 결과(`returned`, `blob`, `gear`) 회신 | · 던전·들판·파티 진행 끊김 **0**<br>· 작업자 안에서 `KnightGear`·`sync(p)` 그대로 호출<br>· 이미 `asMember(mid, fn)`가 있어 구현량 작음(`sim_worker.js` 191~192행)<br>· 다중 슬롯 자동 장착도 왕복 1회 | · `sim_worker.js`에 `equip` 분기 1개 추가<br>· `ask()`의 `rec.waits` FIFO 큐가 60초 `save`와 섞이지 않게 `reqId` 분리 필요 | **채택** |
| **(나) 멈췄다 바꾸고 재시작** | `stopWorker(id)` → `saved`로 `a.blob` 받음 → 수정 → `startWorker(a)` | · `sim_worker.js` 메시지 추가 없음 | · `stopWorker`가 파티장 중단 시 **모든 파티원을 재귀 중단**(`guild_hq.js` 427행) → 파티·던전 진행 증발<br>· 재시작 시 `fillWaiting()`과 경합해 들판 정원(`FIELD_CH_MAX`) 밀림·던전 우회(`redirecting`) 발생(239~270행)<br>· 워커 재기동(스크립트 17개 로드) 비용이 커 폰 원탭 체감 붕괴 | **탈락** |
| **(다) 쉬는/보는 모험가만 허용** | 작업자 실행 중이면 장착 불가 | · 구현 최소, 작업자 비접촉 | · 길드장 방치형에서 대부분 모험가는 상시 사냥 중 → 매번 멈추거나 `보기` 전환해야 해 **D5b "원탭 갈아입히기" 목적 상실** | **탈락** |

### `(가)` 채택 시 안전장치 4가지

1. **원자적 커밋(복제·증발 0):** 본부는 요청 전에 대상 모험가 `equipLock.add(a.id)`와 창고 `uid` 잠금을 걸고, 작업자가 `{ type: 'equipped', ok: true, applied, returned, blob }`를 회신한 **직후에만** `st.stash`에서 `applied`를 빼고 `returned`를 넣는다. 타임아웃(5초)이나 오류 시 창고는 1도 변하지 않는다.
2. **`reqId` 전용 대기 맵:** 기존 `rec.waits`(FIFO, `saved`/`collected` 전용)는 그대로 두고, `equip` 응답만 `reqId` 키 맵(`equipWaits`)으로 매칭한다. 60초 주기 `save` 응답과 절대 섞이지 않는다.
3. **작업자 내부 재검증(`onlyIfBetter`):** 자동 장착 요청에는 `onlyIfBetter: true`를 붙인다. 통신 도중 모험가가 바닥에서 더 좋은 장비를 주워 꼈다면 작업자가 최신 `p.gear`와 `KnightGear.score`를 다시 비교해 다운그레이드를 자동 스킵한다.
4. **레이드 중 잠금:** `view()`가 `inRaid(a)`를 막듯(`guild_hq.js` 520행), **레이드 진행 중인 모험가는 장착 변경 잠금**(`🛡 레이드 중엔 장비 교체 불가 — 끝나면 갈아입힐 수 있어요`). 들판·일반 던전 사냥 중엔 실시간 교체 허용.

---

## 2. 기능별 상세 규칙

### 규칙 A. 길드 창고 → 모험가 직접 장착 (`equipFromStash`)

- **대상 장비:** `st.stash`의 `e.k === 'gear' && e.item` 항목만. *(구버전 `e.item` 없는 단순 항목은 제외하여 오류 방지.)*
- **직업·부위 검증 (단일 헬퍼 `KnightGear.equipDirect(p, it)` 공유):**
  1. `KnightGear.kindsFor(p).includes(it.kind)` 거짓 → 차단(`직업에 안 맞는 장비`).
  2. `slot === 'weapon'`이고 `!KnightGear.weaponKinds(p).includes(it.kind)` → 차단(`직업 전용 무기`).
  3. `slot === 'shield'`이고 `!KnightGear.oneHand(p.gear.weapon?.kind)` → 차단(기존 `KnightGear.equip` 문구 그대로: `마법봉 전용` / `손석궁 전용` / `한손검 전용`).
- **빠진 장비 창고 복귀 & 양손무기 규칙:**
  - 기존 슬롯 장비 `old`는 빠지면서 `st.stash`에 새 `uid`로 입고(`{ k: 'gear', slot, cls: a.cls, lv: old.lv | 0, item: old, uid }`).
  - 기사 외 직업(`p.cls !== 'knight'`)이 방패를 차고 있는데 양손무기(`!oneHand(it.kind)`)를 장착하면, **기존 무기 + 기존 방패 2개가 모두 빠져 `st.stash`로 복귀**한다.
  - **창고 만석 예외:** 1:1 맞교환(또는 빈 슬롯 장착)은 창고 칸이 늘지 않으므로 **창고가 가득 차 있어도 허용**. 단, 양손무기 전환으로 **2개가 빠지고 1개가 들어갈 때만** 빈 칸 1칸 필요 → 부족하면 차단(`길드 창고에 빈 칸 1칸 필요`).
- **장착 후 처리:**
  - 한손무기 장착 시 `KnightGear.raiseShield(p)` 호출.
  - `slot === 'weapon' || slot === 'shield'`이면 `KnightGear.sync(p)` 호출(전투 스탯·표시 동기화).
  - 쉬는 모험가(`a.blob` 직접 수정)는 `d.gear[slot] = it` 반영 후 `d.gear.shield` 처리 동일 적용(다음 기동 시 `KnightGear.restore`→`sync`가 스탯 재계산). **단 `!a.blob`인 미출전 신입은 차단**(`한 번 보내거나 본 뒤 장착 가능`).
- **기존 장비대(`st.rack`)와의 관계:** `st.rack`은 그대로 유지한다(기존 기능·검사 회귀 0). D5b는 `st.stash`(공방 제작품·모험가 보관 장비)만 다룬다.

### 규칙 B. '더 강한 것 자동 장착' (개인 원탭 / 길드 전체 원탭)

- **점수 기준:** `KnightGear.score(it)` (확정).
- **비교 순서 (개인 `autoEquipOne(advId)`):**
  1. 창고에서 `a.cls`에 맞고(`kindsFor`) 잠겨 있지 않은 장비만 후보로 추린다.
  2. **무기 슬롯 먼저 평가:**
     - 현재 무기 점수 `curW = score(cur.weapon)`, 현재 방패 점수 `curS = score(cur.shield)`.
     - 한손무기 후보 최고점 `best1H`, 양손무기 후보 최고점 `best2H`.
     - 기사 외 직업이 현재 방패를 차고 있고 `best2H`를 고르려면, **전투력 하락 방지 조건** `score(best2H) > curW + curS`를 만족해야 한다(만족 못 하면 한손무기 후보로 fallback).
     - 그 외에는 `score(후보) > curW`이면 교체.
  3. **방패·방어구 슬롯 평가 (`shield`, `armor`, `belt` 등 `KnightGear.slots` 나머지):**
     - `shield`는 2단계 결과 무기(또는 현재 무기)가 `oneHand`일 때만 후보 탐색.
     - 각 슬롯에서 `score(후보) > score(현재 슬롯)`(빈 슬롯은 0)인 최고점 1점 선택.
  4. 선택된 슬롯들(`ops` 최대 4개)을 한 번에 장착(일하는 모험가는 `equip` 1회 왕복).
- **길드 전체 배분 (`autoEquipAll()`):**
  - 대상: 레이드 중(`inRaid`)·미출전(`!a.blob && st.viewing !== a.id`)·잠금(`equipLock`) 제외 전 모험가.
  - **배분 순서:** 레벨 내림차순 → 동레벨 시 파티장 우선 → `st.advs` 순.
  - **계단식 물려주기:** 1순위 모험가 교체가 완료되고 빠진 장비가 `st.stash`로 돌아온 뒤 다음 모험가를 순차 처리한다. 자연스럽게 주력 모험가가 최강 장비를 입고, 벗은 장비가 같은 직업 후발대에게 물려진다.
- **장착 중인 ★ 장비 규칙:**
  - 자동 장착 시 창고의 일반 고티어 장비가 현재 ★ 장비보다 `score`가 높으면 교체하되, 벗겨진 ★ 장비는 **길드 창고로 안전 보관**된다. *(강화 파괴 보호 같은 금지 규칙은 일절 넣지 않는다.)*

### 규칙 C. 저티어 일괄 분해 (`salvageBulk`)

- **분해 계산:** D5a의 `salvageValue(e)`와 `addRes('ash', ...)`를 **그대로 재사용**.
- **대상 필터:** `st.stash`의 `e.k === 'gear' && e.item` 중 아래를 **모두** 만족하는 항목:
  1. `tier <= maxTier` (기본 `maxTier = 2`, 칩으로 `1 / 2 / 3` 순환)
  2. **`e.item.raid !== 1` (★ 장비 무조건 제외)**
  3. **`(e.item.lv | 0) < 5` (+5강 이상 무조건 제외 — D5a `needsConfirm` 기준과 통일)**
  4. 현재 `equipLock`에 걸려 있지 않은 항목
- **2탭 확인 (모달 없음):**
  - 1탭: 분해하지 않고 단추 문구만 미리보기로 변경 (`2T↓ 7점 → 잿 +24 · 한 번 더`). 대상이 0점이면 즉시 토스트(`분해할 저티어 장비 없음`).
  - 2탭: 일괄 분해 실행 → `vaultSync()` → `save()` → 토스트(`🧹 7점 일괄 분해 → 잿가루 +24`). 다른 버튼 클릭이나 화면 닫기 시 1탭 무장 해제.

---

## 3. 폰 세로 화면 설계 (390×844)

> 원칙: **새 상시 단추 0개** · **새 그림 0장** · **빨강·진한 주황 hex 금지**

| 위치 | 배치 요소 | 색상 / 스타일 | 동작 |
|---|---|---|---|
| **모험가 행 (기존 카드 안)** | 소형 단추 `⚔ 장비` (창고에 업그레이드 있으면 `⚔ 장비 ↑2`) | 기본 테두리 `#73edce` / 업그레이드 있을 때 `#9be37a` | 탭 시 기존 `renderParty()`와 같은 본부 내 시트(`equipPick`)로 전환 |
| **모험가 장비 시트 (`renderEquip`)** | 상단: 현재 장착 슬롯 4칸(이름·티어·`+강`·`★`·점수) + **`⚡ 자동 장착`** 원탭 단추<br>하단: 이 모험가 직업 적합 창고 장비 목록(점수 높은 순, 현재 대비 `+42` 연두 / `-15` 회색) | 자동 장착 `#9be37a` / ★ 카드 `#ffd166` / 4T·특화 `#c77dff` / 하락 `#9aa4b2` | 창고 카드 1탭 → 즉시 장착·교체(빠진 장비는 창고로). 레이드 중·미출전은 안내 1줄 + 단추 비활성 |
| **본부 공방/창고 칸 (`renderWorkshop` 아래)** | 기존 창고 장비 줄 위에 1줄 추가:<br>`⚡ 길드 자동 배분` · `🧹 분해(2T↓)` · `기준 2T↓` 순환 칩 | 배분 `#9be37a` / 분해 `#73edce` / 2탭 확인 `#ffd166` | 전체 계단식 배분 원탭 / 저티어 일괄 분해(★·+5강 자동 제외, 2탭 확인) |

### 폰 세로 배치 스케치 (모험가 장비 시트)

```text
┌─────────────────────────────────────┐
│ ⚔ 아론 (기사 Lv.28) · 사냥 중 실시간 │
│ [ ⚡ 더 강한 것 자동 장착 (2부위 ↑) ] │  ← #9be37a
├─────────────────────────────────────┤
│ 무기  ★ 용광로 검 +4 (3T · 182점)    │  ← #ffd166
│ 방패  강철 방패 +2   (2T · 74점)     │
│ 갑옷  판금 갑옷 +3   (3T · 140점)    │
│ 허리  가죽 허리띠    (1T · 28점)     │
├─────────────────────────────────────┤
│ 길드 창고 — 기사 장비 (4점)          │
│ [ 화염 허리띠 (3T) · +68점 ⬆ ]       │  ← #9be37a (1탭 장착)
│ [ 칼데라 대검 ★ (4T) · +94점 ⬆ ]     │  ← #ffd166 (1탭 장착)
│ [ 낡은 철검 (2T) · -91점 ]           │  ← #9aa4b2
├─────────────────────────────────────┤
│                            [ 뒤로 ] │
└─────────────────────────────────────┘
```

---

## 4. 코드 변경 지점 & `sim_worker.js` 메시지 규격

### 4-1. 파일별 변경 지점 (확정 vs 추정)

| 파일 | 심볼 / 위치 | 구분 | 변경 내용 |
|---|---|---|---|
| `game/js/data.js` | `KnightGear` 내부 + `export` (`score`, `slotOf`, `slots`, `kindsFor`, `weaponKinds`, `oneHand`, `raiseShield`, `sync`, `name`, `equip`) | **확정** | 창고/본부 공용 헬퍼 **`equipDirect(p, it)`** 추가 및 export. (`p.gearBag`을 거치지 않고 `p.gear`에 직접 장착, `{ ok, reason, slot, returned: [...] }` 반환, `raiseShield`+`sync` 호출. 기존 `equip(p, id)` 불변.) |
| `game/js/data.js` | `DATA.HQ_WORKSHOP` | **확정** | `bulkSalvage: { defaultMaxTier: 2, tiers: [1, 2, 3], protectMinLv: 5, protectRaid: true }` 설정 추가 |
| `game/js/sim_worker.js` | 메시지 분기 (`init`~`task`, `asMember`, `members`) | **확정** | **`else if (m.type === 'equip')`** 분기 추가(아래 4-2 규격). `status` 보고 생성부에 `gear: gearSummary(p)` 추가(추정: `status` 빌더 함수명 확인 필요) |
| `game/js/guild_hq.js` | `onWorker`, `ask`, `workers`, `vaultSync`, `syncViewed`, `inRaid`, `salvageValue`, `needsConfirm`, `addRes`, `renderWorkshop` | **확정** | · `onWorker`에서 `m.type === 'equipped'` 수신 시 `equipWaits.get(m.reqId)` 해결 + `a.blob`/`a.sum.gear` 갱신<br>· `syncViewed()`에서 `a.sum.gear` 갱신<br>· `renderWorkshop()`에 길드 자동 배분 + 저티어 일괄 분해 줄 추가 |
| `game/js/guild_hq.js` | 모험가 행 렌더(`renderAdv` 등), `equipPick`, `equipFromStash`, `autoEquipOne`, `autoEquipAll`, `salvageBulk`, `renderEquip`, `gearSummary` | **추정** | · 모험가 행에 `⚔ 장비` 단추(업그레이드 개수 배지 포함) 추가<br>· 3가지 상태(보기·작업자·쉬기) 통합 장착/배분 로직 + `equipLock` 중복 방지<br>· `renderEquip()` 시트 렌더 및 클릭 핸들러 연결 |
| `docs/balance/밸런스_나중_목록.md` | 파일 끝 | **확정** | D5b 처음 값(일괄 분해 기본 티어·보호 기준·자동 장착 조건) 기록 |

### 4-2. `sim_worker.js` 새 메시지 규격 (`equip` / `equipped`)

#### 요청 (본부 → 작업자)
```js
rec.w.postMessage({
  type: 'equip',
  id: a.id,              // 대상 모험가 ID
  reqId: 'eq' + (++seq), // 응답 매칭용 고유 ID (rec.waits와 분리)
  onlyIfBetter: true,    // true: 자동 장착용(작업자 최신 gear와 score 재비교) / false: 수동 지정 장착
  ops: [                 // 1개(수동) 또는 최대 4개(원탭 자동 장착)
    { uid: 42, item: { ... } }
  ]
});
```

#### 작업자 내부 처리 (`sim_worker.js`)
1. `asMember(mid, () => { ... })`로 대상 모험가 `p` 컨텍스트 진입.
2. `ops`를 순서대로 순회(무기 먼저 오도록 정렬):
   - `onlyIfBetter`가 참이면 현재 `p.gear`와 `KnightGear.score` 재비교(기사 외 양손무기 전환 시 `score(item) > score(weapon) + score(shield)` 재확인). 낮거나 같으면 `skipped`에 `{ uid, reason: '이미 더 강한 장비' }` 기록.
   - `KnightGear.equipDirect(p, op.item)` 호출 → 성공 시 `applied.push({ uid: op.uid, slot: res.slot })`, `returned.push(...res.returned)`. 실패 시 `skipped.push({ uid: op.uid, reason: res.reason })`.
3. 1개 이상 적용됐으면 최신 저장 문자열 `blob` 생성 + `gearSummary(p)` 산출.
4. 본부로 회신:

```js
postMessage({
  type: 'equipped',
  id: mid,
  reqId: m.reqId,
  ok: applied.length > 0,
  applied:  [{ uid: 42, slot: 'weapon' }],
  returned: [{ slot: 'weapon', cls: p.cls, lv: 3, item: { ... } }],
  skipped:  [{ uid: 43, reason: '한손검 전용' }],
  blob: applied.length ? serializedBlob : null,
  gear: gearSummary(p)
});
```

#### `gearSummary(p)` 형식 (가벼운 요약 — `status`와 `equipped` 공용)
```js
// 슬롯별 최소 정보만 올려 본부에서 score 비교 및 시트 표시
{
  weapon: { name: '★ 용광로 검 +4', kind: 'sword', tier: 3, lv: 4, raid: 1, score: 182 },
  shield: { name: '강철 방패 +2',   kind: 'shield', tier: 2, lv: 2, raid: 0, score: 74 },
  armor:  { ... },
  belt:   null
}
```

---

## 5. 처음 값 목록 (근거 1줄씩)

| 항목 | 처음 값 | 근거 (1줄) |
|---|---|---|
| 자동 장착 최소 점수 상승 | **`+1점 이상`** (`score(새) > score(현재)`) | 동점 장비 무한 맞교환 방지, 1점이라도 높으면 즉시 체감 개선 |
| 양손무기 자동 전환 조건 (기사 외) | **`score(양손) > score(무기) + score(방패)`** | 방패가 같이 벗겨지므로 합산 점수가 올라갈 때만 교체해 전투력 하락 차단 |
| 길드 전체 배분 우선순위 | **레벨 내림차순 → 파티장 우선** | 최강 장비를 주력(레이드/고층 담당)에게 먼저 주고, 빠진 장비가 후발대로 물려지게 유도 |
| 저티어 일괄 분해 기본 티어 | **`2티어 이하`** (`1T↓ / 2T↓ / 3T↓` 순환) | 3~4티어 진입 후 가장 많이 쌓이는 1~2티어 잡템을 기본 정리 대상으로 설정 |
| 저티어 일괄 분해 보호 기준 | **`★ 장비` 및 `+5강 이상` 무조건 제외** | D5a 개별 분해 `needsConfirm` 기준과 100% 통일해 학습 비용 0 |
| 저티어 일괄 분해 확인 방식 | **2탭 확인** (1탭 개수·예상 잿가루 표시 → 2탭 실행) | 별도 모달·상시 UI 없이 폰 오탭 사고 차단 |
| 작업자 `equip` 타임아웃 | **`5,000ms`** | 기존 `ask`(8,000ms)보다 짧게 잡아 폰에서 무응답 시 빠른 잠금 해제 |
| 창고 장착 목록 정렬 | **현재 슬롯 대비 점수 차(`Δscore`) 내림차순** | 폰 세로 첫 화면 맨 위에 가장 강한 업그레이드 장비가 바로 보이게 함 |

---

## 6. 기존 검사 안 깨지게 할 점 & 새 검사 목록

### 기존 검사 회귀 방지 체크리스트

1. **`v231a-workshop.js` (확정):** `salvage(uid, force)`, `salvageValue(e)`, `needsConfirm(e)`, `craft()`, `collectRes()`, `DATA.HQ_WORKSHOP` 기존 키와 반환 문구를 변경하지 않는다.
2. **`v229c-boss-special.js` (확정):** `DATA.DUNGEON_SPECIAL.pools` 키 개수(15개) 불변.
3. **`v202-caves.js` (확정):** 동굴 코드 비접촉, 신규 UI 문자열·스타일에 빨강·진한 주황 hex 금지.
4. **`v230a-raid-hq.js` / `v230b-raid-hq.js` / `v230c-raid-status.js` (확정):** 레이드 시작·복귀·현황 줄 비접촉. 레이드 중 모험가(`inRaid`)는 장착 차단만 추가.
5. **작업자·장비대 관련 기존 검사:** `ask()`의 `rec.waits` FIFO 경로(`saved`/`collected`)와 `st.rack` (`rackEvents`·`pushRack`·`renderRack`) 로직을 건드리지 않는다.
6. **`KnightGear.equip(p, id)` (확정):** 기존 가방 장착 함수는 수정하지 않고, 새 헬퍼 `equipDirect(p, it)`만 추가한다.

### 새 검사 파일과 단언 목록

- **파일 이름:** `game/tools/v231b-hq-equip.js`
- **실행 명령:** `"/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc" tools/v231b-hq-equip.js -- .`

| # | 검사 항목 | 단언 (Assert) |
|---|---|---|
| 1 | `KnightGear.equipDirect` 기본 교체 | 빈 슬롯 장착 및 기존 장비 교체 시 `ok === true`, `returned`에 기존 장비 1개 반환, `sync(p)` 반영 |
| 2 | 직업·부위 불일치 차단 | 궁수에게 기사 검 장착 시도 → 실패(`ok === false`) + `p.gear`·창고 불변 |
| 3 | 방패·양손무기 규칙 & 만석 가드 | ① 양손무기 상태에서 방패 장착 차단 ② 기사 외 직업이 방패 착용 중 양손무기 장착 시 무기+방패 2개 `returned` ③ 창고 만석일 때 2개 반환 교체는 차단(1:1 맞교환은 허용) |
| 4 | 보는 모험가(`st.viewing`) 창고 장착 | `equipFromStash` 실행 시 `localActor.gear` 즉시 변경, 빠진 장비 `st.stash` 입고, `vaultSync`·`a.blob` 일치 |
| 5 | 쉬는 모험가(`!workers.has`) 창고 장착 | `a.blob` 있는 대기 모험가 장착 시 `a.blob` 내부 `gear` 갱신 + 기존 장비 창고 복귀; `!a.blob` 신입은 안전 차단 |
| 6 | 일하는 모험가(`sim_worker` 메시지) 교체 | `equip` 메시지 전송 → `equipped` 응답 수신 → 작업자 내부 `p.gear` 변경·`returned` 창고 복귀·`a.blob` 및 `a.sum.gear` 갱신 |
| 7 | `onlyIfBetter` 레이스 방어 & 레이드 잠금 | ① 작업자 장비가 요청 시점보다 강해졌으면 `onlyIfBetter: true`에서 스킵 + 창고 아이템 유지 ② `inRaid(a)` 모험가 장착 시도 시 차단 |
| 8 | 개인 원탭 자동 장착 (`autoEquipOne`) | 창고 여러 장비 중 직업 일치·`KnightGear.score` 최고점만 장착; 양손무기는 `score(양손) > score(무기)+score(방패)`일 때만 전환 |
| 9 | 길드 전체 계단식 배분 (`autoEquipAll`) | 같은 직업 고레벨·저레벨 2명과 최강 장비 1점 → 고레벨이 최강 장착, 고레벨이 벗은 이전 장비가 저레벨에게 자동 물려짐 |
| 10 | 저티어 일괄 분해 보호 규칙 (`salvageBulk`) | `maxTier=2` 실행 시 1~2T 일반 장비만 분해되어 `hqRes.ash` 정확히 합산; **★ 2T**, **+5강 2T**, **3T 일반** 장비는 창고에 그대로 잔존 |
| 11 | 2탭 확인 & 색상 규칙 정적 검사 | 일괄 분해 1탭은 창고 불변(미리보기 문구 반환)·2탭에서 실제 분해; `guild_hq.js` 신규 UI에 빨강·진한 주황 hex 0건 |

---

## 7. 주인에게 묻는 질문 (최대 2개)

1. **자동 장착이 착용 중인 ★ 장비를 일반 고티어 장비로 바꿀 때:** 착용 중인 ★ 3티어보다 창고의 일반 4티어 `score`가 더 높으면, 원탭 자동 장착이 **점수대로 바로 교체(★는 창고에 안전 보관)**할까요, 아니면 **착용 중인 ★는 자동 교체에서 건너뛰고 수동으로만 바꾸게** 할까요?
   - **추천 답:** **점수대로 바로 교체(★는 창고에 안전 보관).** 분해나 파괴가 아니라 창고에 안전하게 보관되므로, 고티어로 넘어갈 때 원탭이 막히지 않는 편이 편하다.
2. **저티어 일괄 분해에서 던전 특화(`it.special`) 옵션 제외 여부:** 2티어 이하 일괄 분해 때 **★와 +5강 이상만 제외(D5a 기준 통일)**할까요, 아니면 **던전 특화 옵션이 붙은 저티어 장비도 자동 제외**할까요?
   - **추천 답:** **★와 +5강 이상만 제외.** 2티어 던전 특화는 3~4티어 진입 뒤 쓰지 않으며, 보호 규칙이 D5a와 똑같아야 헷갈리지 않는다.
