# D3c 본부 던전 요약 · 방침 자동 배정 · 워커 합승 판단 — Claude 상세 작업 지시서 (안티, 2026-12-15)

> **문서 원칙:** 코드는 고치지 않음. `v2.29d`(D3a 바깥 땅 던전 6곳·장비 티어 1~4 + D3b 보스 특화 완제품 `DATA.DUNGEON_SPECIAL`·토벌 인장 `DATA.DUNGEON_SEAL` 완료) 상태의 변경내역과 `guild_hq.js`·`horde_cave.js`·`auto_hunt.js` 발췌를 근거로 작성했다. 발췌에서 직접 확인된 파일·함수·필드명만 확정으로 쓰고, 발췌 밖 항목(`sim_worker.js` 내부, CSS 파일 경로, `DATA.AUTO_HUNT.aims`의 `ops` 숫자, 분지 4종 `level` 필드 위치, 기존 검사 파일 내부 코드)은 **`추정`**으로 명시하고 코딩 직전 확인 가드를 함께 적었다.  
> **밸런스·색상·화면 원칙:** 모든 숫자는 시스템 검증용 **처음 값**이며 밸런스는 나중에 한꺼번에 잡는다. 빨강·진한 주황은 주인공과 붉은 물약 전용이므로 배지·경고·라벨 어디에도 절대 쓰지 않는다(청록 `#73edce` · 보라 `#c77dff` · 황금 `#ffd166` · 연두 `#9be37a` 및 무채색만 사용). 강화 실패 시 장비 파괴 규칙은 건드리지 않는다. 폰 세로 화면 기준 **새 상시 단추는 0개**다.

---

## 1. 📱 폰으로 3분 안에 읽는 요약

**하루 분량 판단 — `D3c-1`(오늘 1일 완료, `v2.29e`)과 `D3c-2`(선택 보류)로 자른다:**
- `renderSend` 땅별 던전 카드 요약 + `bestDungeonFor` 자동 배정 + `applyPolicy` 3워커 맞춤 땅 묶기는 **`game/js/guild_hq.js` + CSS + 검사 1개** 안에서 끝나 하루 안에 안전하게 완료할 수 있고, **시뮬레이션 엔진(`game.js`·`horde.js`·`auto_hunt.js`)의 난수 소비를 0회**만 건드리므로 `v226b-multi-cave`·`v222-aims` 회귀 위험이 사실상 없다.
- 반면 폰 3워커 만원 상태에서 **4번째 서로 다른 땅의 던전**을 원격 합승시키려면 `sim_worker.js`·`game.js`·`auto_hunt.js`·`guild_hq.js` 4개 파일을 뜯어야 해 하루 분량을 넘기고 들판 난수 순서 오염 위험이 크다. 따라서 **`D3c-1`에 최소·안전 안(워커 상한 인식 자동 합승 + 열린 워커 안내)**을 넣고, 원격 4번째 땅 던전 승객 모드는 **`D3c-2`로 분리 보류**한다.

**D3c-1 (`v2.29e`, 오늘 구현 — 하루 안 완료) 핵심 4가지:**
1. **본부 `renderSend` 땅별 던전 카드 요약 (새 상시 단추 0개):**
   - 기존 `보내기` 모달 안에서 던전 목적(`gold`·`rare`·`scroll`·`wide`·`deep`)을 고르면:
     - **땅 알약** 안에 `종류·층수·권장 Lv·티어` + 이미 열린 워커 합승 상태(`● 8/24`) + `★추천` 표식을 함께 보여 준다.
     - 고른 땅·던전 아래에 **3줄 요약 카드**(`이름·종류·티어` / `권장 Lv 대비 적정·도전·버거움 + 승강기 층` / `특산 재료·보스 특화·인장 자동 소모 안내`)를 띄우고, 던전 목적에서는 쓰지 않는 `동선` 줄을 숨겨 폰 세로 화면 길이를 줄인다.
   - 덤으로 D3a에서 빠졌던 본부 카드 `statusLine`의 바깥 땅 던전 이름(`canyon_gorge` 등)·실제 층수(`swamp_sunken` 9층)·던전별 승강기(`st.lifts[dKey]`) 표시를 바로잡는다.
2. **길드 방침(`POLICY`) 적정 던전·티어 자동 배정 (`bestDungeonFor`):**
   - 현재 `applyPolicy`가 고레벨 모험가까지 `분지 1티어`로만 보내던 고정 식을 교체한다.
   - 파티 유효 레벨(`effPartyLv`: 파티 평균 레벨 + 파티원 수 보정, 최대 `+3`)과 해금한 야영지·작전실 단계(`aimOpen`)를 보고 **`1~4티어` 중 적정 최고 티어 던전**을 자동 선택하며, 조건이 맞으면 방침의 `돈`·`희귀템`·`주문서` 슬롯을 상위 땅 `광역(wide)`·`심층(deep)`·`협곡 돌파(delve)`로 승격 배정한다.
3. **작업자(worker) 만원 시 합승 판단과 최소 안:**
   - **같은 땅 워커 합승:** `guild_hq.js` `startWorker`에 **이미 구현됨**(던전 파티는 `FIELD_CH_MAX` 6명 제한을 안 먹어 `WORKER_ADV_MAX` 24명까지 같은 땅 워커에 자동 합승, 파티마다 독립 `HordeCave` 인스턴스).
   - **같은 땅 같은 던전 방(인스턴스) 합승:** **불가/비권장**(4인 정원·`c.sealRun` 인장·보스 정산·귀환 주기가 파티 단위라 섞으면 꼬이고, 방을 따로 써도 `+0.51 MiB`뿐).
   - **다른 땅(4번째 땅) 원정 합승:** 현재 1워커=1들판 구조상 직접 합승 **불가** → **D3c-1 최소 안**으로 `applyPolicy`가 활성 땅 수를 `maxWorkers()`(폰 3개) 이하로 묶어 **대기 0명**을 만들고, 수동 `renderSend`에서 3/3 만원일 때 열린 땅 합승 안내 1줄을 띄운다.
4. **레이드 3종(D4 연기) · 미개방 3땅 예약 자리 판단:**
   - **`DATA.DUNGEON_CONFIG_TABLE`이나 `WORLD_REGIONS`에 빈 이름·껍데기를 미리 깔지 않는다(0줄 예약).** 미구현 키가 들어가면 기존 던전/특화 순회 검사가 깨질 위험만 커진다.
   - 대신 D3c의 `bestDungeonFor`·`renderSend`·`bestLand`에 **정규 던전 화이트리스트(`delve`·`wide`·`deep`)와 `!locked` 방어 조건 2줄**만 깔아 두어, D4에서 레이드 3종(`DATA.RAID_DUNGEONS` 별도 표 권장)이나 미개방 땅을 추가해도 D3c 코드가 깨지지 않게 막는다.

---

## 2. 기능별 상세 규칙 · 처음 값 숫자 및 근거

### 2-1. 기능 ① 본부 `renderSend` 땅별 던전 카드 요약 (새 상시 단추 0개)

- **배치 위치:** 기존 `#hq` 본부 오버레이의 `renderSend()` 모달 내부만 수정한다. 게임 본 화면·본부 메인 상단에 **새 상시 단추는 0개**다.
- **불필요 줄 숨김 (폰 세로 화면 압축):**
  - `A.cave`가 참(`gold`, `rare`, `scroll`, `wide`, `deep`)일 때 `auto_hunt.js`는 어차피 `route = 'cave3'`으로 덮어쓴다(자료5 확인). 따라서 `renderSend()`에서 `A.cave`일 때는 `<h3>동선</h3>` 줄을 렌더링하지 않는다(출발 시 `route` 값은 기존대로 `'sweep'` 전달).
- **던전 요약 조회 헬퍼 `dungeonMeta(dKey)`:**
  - `cfg = D().DUNGEON_CONFIG_TABLE?.[dKey]`와 `hd = D().HORDE_DUNGEONS?.[dKey]`를 합쳐 읽는다.
  - 분지 4종(`cave`, `den`, `mine`, `crypt`)은 발췌(`horde_cave.js` 330~350행)에서 `level`·`maxDepth`·`tier`·`name`이 생략돼 있으므로, 코드에 없으면 아래 **처음 값** 폴백 표를 쓴다(**코딩 직전 `DATA.HORDE_DUNGEONS` 실제 키 확인 필요 — 추정**):
    - `cave`: `{ name: '고블린 굴', kind: 'delve', land: 'basin', level: 5, maxDepth: 3, tier: 1 }`
    - `den`: `{ name: '늑대 굴', kind: 'delve', land: 'basin', level: 7, maxDepth: 3, tier: 1 }`
    - `mine`: `{ name: '오크 광산', kind: 'delve', land: 'basin', level: 9, maxDepth: 3, tier: 1 }`
    - `crypt`: `{ name: '지하 묘지', kind: 'delve', land: 'basin', level: 10, maxDepth: 3, tier: 1 }` *(단, `aim === 'deep'`일 때는 `kind: 'deep'`, `maxDepth: D().DEEP_CAVE?.floors || 10`, `level: 10`)*
  - *근거(한 줄):* 분지 던전 4곳은 기존 1티어(`Lv5~10`) 구간을 2레벨 계단으로 구분해 저레벨 모험가도 `bestDungeonFor`가 `고블린 → 늑대 → 오크 → 묘지` 순으로 자연스럽게 올라가게 잡은 처음 값이다.
- **땅 알약(`button[data-land]`) 표시 규칙 (`A.cave`일 때만 2줄 버튼):**
  - 1줄: 땅 이름 (`황금 대사막`) + `bestDungeonFor(a, aim, { sameAimOnly: true })`와 일치하면 **`★추천`**(황금 `#ffd166`).
  - 2줄(`<small>`): `종류 층수 · Lv권장 · N티어` (예: `심층 10층 · Lv16 · 2T`) + 해당 땅에 이미 열린 워커가 있으면 **`· ● N/24`**(연두 `#9be37a`, 즉시 합승 가능 표시).
  - 분지(`basin`) + `gold`/`rare`/`scroll`일 때는 4종 중 고를 수 있으므로 2줄에 `돌파 3층 · Lv5~10 · 1T`를 표기한다.
- **선택 던전 요약 카드 (`<div class="hq-dun-card">`, `A.cave`일 때 1장):**
  - 분지에서 `던전: 자동`을 골랐을 때는 현재 모험가 기준 `bestDungeonFor(a, aim, { sameAimOnly: true, landOnly: 'basin' })` 던전을 기준으로 미리보기를 보여 주고 제목 옆에 `(자동 추천)`을 붙인다.
  - **1행 (정체성):** 던전 이름 · 종류·층수(`심층 10층` / `광역 2층` / `돌파 4층`) · **티어 배지**
    - 티어 색상(빨강·주황 금지): `1T` `#b8c4c2`(연회) · `2T` `#9be37a`(연두) · `3T` `#73edce`(청록) · `4T` `#c77dff`(보라).
  - **2행 (적정성 · 승강기):** `권장 Lv N` · **레벨 적합도 배지** · (심층일 때만) `승강기 M층` 또는 `승강기 미개통(1층)` (`st.lifts?.[dKey]` 기반).
    - **레벨 적합도 판정 기준 (처음 값, `gap = effPartyLv(a) - meta.level`):**
      - `gap >= -2` → **`적정`** (연두 `#9be37a`): 솔로·파티가 권장 레벨 대비 `-2` 이내면 1~2회 물약 채비로 안정 완주 가능하므로 적정 구간으로 잡음.
      - `-5 <= gap <= -3` → **`도전`** (황금 `#ffd166`): 장비가 좋거나 파티면 돌파 가능하나 쓰러질 수 있는 경계 3레벨 폭.
      - `gap <= -6` → **`버거움`** (보라 `#c77dff`, 빨강·주황 절대 금지): 권장 레벨보다 6레벨 이상 낮으면 회피·명중·체급 차가 커지므로 보라색 주의 표식.
  - **3행 (보상 · 인장):**
    - 특산 재료: `itemName(cfg.material)` (예: `폭풍유리`, `단층 황옥`, `독포자 수액` — 분지 `south/west/north`는 기존 재료명 매핑 또는 생략).
    - 보스 특화: `D().DUNGEON_SPECIAL?.[dKey]?.length > 0`이면 `보스 특화 완제품` 표기(1티어는 `인장 판에서만`).
    - 토벌 인장: `meta.tier >= 2`면 `토벌 인장 자동 소모(0장 무료)` + 모험가 보유 수가 `a.sum?.seal != null`이면 `(보유 N/30)` 함께 표시. `meta.tier === 1`이면 `자동 사냥 무료(인장 아낌)` 표시(v2.29d 주인 결정 일치).
- **덤 수정 — 본부 카드 `statusLine(a)` 던전 표시 정상화:**
  - 현재 `guild_hq.js` 273행은 `DUNGEON_NAMES[a.task.dungeon]`만 봐서 `canyon_gorge` 이름이 비고, `aimD.deep`일 때 항상 `10층`과 `st.lifts['crypt']`만 읽는다.
  - `resolveTaskDungeon(a.task)` 헬퍼(`task.dungeon || (aimD.wide ? WIDE[land] : aimD.deep ? (land==='basin' ? 'crypt' : DEEP[land]) : null)`)로 실제 던전 키를 구해 이름(`dungeonMeta(k).name`), 실제 `maxDepth`(늪 9층), 실제 승강기 `st.lifts?.[k]`를 정확히 표시한다.

---

### 2-2. 기능 ② 길드 방침(`POLICY`) 적정 던전·티어 자동 배정 (`bestDungeonFor`)

#### (1) 파티 유효 레벨 `effPartyLv(a)` (처음 값)
- 공식:
  ```js
  const party = [a, ...membersOf(a.id)];
  const avgLv = party.reduce((s, m) => s + (m.sum?.lv || 1), 0) / party.length;
  const minLv = Math.min(...party.map(m => m.sum?.lv || 1));
  const partyBonus = Math.min(3, party.length - 1);   // 1인 +0, 2인 +1, 3인 +2, 4인 +3
  const effLv = Math.round(avgLv) + partyBonus;
  ```
- *근거(한 줄):* 솔로(`+0`)는 기존 `bestLand`의 `entry <= lv - 3` 보수 기준과 정확히 맞물리고(대초원 entry 10 ↔ 야영굴 Lv13), 4인 파티는 화력·어그로 분산 이점을 인원당 `+1`(최대 `+3`)로 반영해 평균 Lv20 파티가 Lv23 협곡 4층에 도전할 수 있게 잡은 처음 값이다.
- **최소 레벨 안전턱 (`minLvFloor = 6`, 처음 값):** `meta.level - minLv > 6`인 던전은 파티 안에 레벨이 7 이상 뒤처진 저레벨 대원이 끼어 있다는 뜻이므로 자동 배정 후보에서 제외한다(*근거:* 7레벨 이상 차이나면 저레벨 대원이 보스 방 전에 반복 기절해 파티 귀환이 잦아지는 것을 막는 처음 값).

#### (2) 던전 후보 수집 & `bestDungeonFor(a, wantAim, opts)` 규칙
- **허용 정규 종류 화이트리스트 (레이드·미개방 땅 자동 차단):**
  - `const REGULAR_KINDS = new Set(['delve', 'wide', 'deep']);`
  - 후보 땅: `unlocked = [...new Set(['basin', ...(a.sum?.lands || [])])].filter(l => D().WORLD_REGIONS?.[l] && !D().WORLD_REGIONS[l].locked)`
  - `opts.allowedLands`가 주어지면(워커 상한 묶기 시) `unlocked`와 교집합만 후보로 쓴다.
- **후보 던전 열거 규칙:**
  - **`opts.sameAimOnly === true` (`renderSend` 추천 배지용):** 현재 `wantAim`이 갈 수 있는(`aimLand(A, land)`) 던전만 수집한다.
  - **`opts.allowAimUpgrade === true` (`applyPolicy`용):** `wantAim`이 던전 목적(`A.cave`)일 때 아래 표의 허용 목적 중 `aimOpen(k)`로 작전실이 열린 것들의 던전을 모두 후보에 올린다.

| 방침 슬롯 `wantAim` | 승격 가능한 목적(`aimOpen` 확인) | 점수 정렬 우선순위 (높을수록 우선, 처음 값) |
|---|---|---|
| **`rare`** (희귀·장비 파밍) | `rare`(delve), `deep`, `wide` | ① **`tier` × 100** ② `gradeShift` × 100 ③ `level` ④ (`deep` +3, `wide` +2, `delve` +0) |
| **`gold`** (골드 파밍) | `gold`(delve), `wide`, `deep` | ① **`tier` × 100** ② `bossGold / 10` ③ `level` ④ (`wide` +3, `deep` +2, `delve` +0) |
| **`scroll`** (주문서 파밍) | `scroll`(delve), `wide`, `deep` | ① **`tier` × 100** ② (`delve` +12, `wide` +6, `deep` +0) ③ `bossScroll × 4` ④ `level` |
| **`wide` / `deep`** (직접 지정) | 해당 목적만 | ① **`tier` × 100** ② `level` |

- *각 가중치 근거(한 줄씩):*
  - **`tier × 100` 최우선:** 상위 티어 장비의 기본 공/방·옵션·판매가·잿가루 점프(`+22~40%`)가 같은 티어 안의 목적 차이보다 압도적으로 크므로 항상 적정 최고 티어 던전을 고르게 하는 처음 값.
  - **`rare`에서 `gradeShift × 100` + `deep +3`:** 심층 층별 등급 승격(`gradeShift` + 깊이 보정)이 `[빛나는]` 획득에 가장 유리해 사막(`desert_pyramid`)·늪(`swamp_sunken`)·빙원(`ice_citadel`)을 우선하게 잡은 처음 값.
  - **`gold`에서 `bossGold / 10` + `wide +3`:** 광역 던전(2층, ~2~3분)이 10층 심층보다 회전이 빨라 골드 환전 효율이 좋도록 우대한 처음 값.
  - **`scroll`에서 `delve +12`:** 3티어 구간에서 협곡 4층 돌파(`canyon_gorge`, 일반 주문서 `0.065`·보스 6장)가 주문서 특화 컨셉으로 선택되게 두고, 4티어에 도달하면 `tier × 100`이 이겨 4티어(`ice_citadel`/`jungle_temple`)로 자연 승격되게 잡은 처음 값.
- **레벨 적정 필터 (`effLv >= meta.level`, 여유 `0`, 처음 값):**
  - 후보 중 `meta.level <= effLv && meta.level - minLv <= 6`을 만족하는 던전에서 최고 점수 1개를 고른다.
  - **만족하는 바깥 땅 던전이 하나도 없거나, `unlocked`가 `'basin'`뿐이면:** 분지 기본값으로 폴백한다 (`wantAim === 'deep'`이면 `{ aim: 'deep', land: 'basin', dungeon: null }`, `wantAim === 'wide'`이면 열린 광역 땅 중 최저 레벨 `steppe`, 그 외 `gold`/`rare`/`scroll`이면 분지 4종 중 `level <= effLv` 최고 던전 — Lv5 미만이면 `cave` 또는 `dungeon: null`).
  - **하위 호환 보장:** 모험가가 Lv1~12이거나 분지만 열려 있으면 `bestDungeonFor`는 기존 `v2.22g`와 동일하게 `land: 'basin'` + 기존 `wantAim`을 반환한다!

#### (3) `POLICY` 5종 유지 (새 상시 단추 0개)
- 기존 `POLICY` 5개(`grow`, `balance`, `money`, `gear`, `guard`)의 버튼 수·키·목적 분배 비율은 **그대로 유지**한다.
- 달라지는 점은 `applyPolicy(k)` 내부의 목적지 계산뿐이다:
  - 비-던전 목적(`xp`, `defend`, `mats`, `hq`): 기존대로 `A.basin ? 'basin' : bestLand(a, allowedLands)` (단, `defend`·`mats` 등 `A.basin`이 참이면 분지 고정).
  - 던전 목적(`gold`, `rare`, `scroll`, `wide`, `deep`): `bestDungeonFor(a, aim, { allowAimUpgrade: true, allowedLands })`가 돌려준 `{ aim, land, dungeon }`으로 `setTask` 호출!
  - `renderPolicy()` 힌트 문구는 그대로 두되, `applyPolicy` 토스트에 실제 배치된 땅 수를 짧게 표시한다(예: `'🧭 장비 방침 · 6명 배치 (3개 땅)'`).

---

### 2-3. 기능 ③ 작업자(worker) 만원 시 합승 — 가능/불가 판단과 최소 안

#### (1) 세 가지 "합승"의 기술적 가능/불가 판단

| 구분 | 현재 코드(`v2.29d`) 상태 | 가능/불가 판단 | 이유 (코드·실측 근거) |
|---|---|---|---|
| **A. 같은 땅 워커 합승**<br>(예: `사막` 워커에 들판 4명 + 피라미드 4명 + 피라미드 4명) | `guild_hq.js` `startWorker` L153~162에 **이미 구현됨** | **✅ 이미 가능** | `rec.land === land`이면 `A.cave` 파티는 `FIELD_CH_MAX`(6명) 검사를 건너뛰고 `WORKER_ADV_MAX`(24명)까지 같은 워커에 바로 탑승. `m229a` 실측: 1워커 24명(들판 8 + 광역 4방 16명) `16.9 ms/초`, `47.2 MiB`로 상한 통과. |
| **B. 같은 땅 · 같은 던전 방(인스턴스) 합승**<br>(서로 다른 두 파티가 `HordeCave` 방 1개 공유) | 파티마다 독립 `HordeCave` 인스턴스 생성(보스 지원 합류 제외) | **❌ 불가 (비권장)** | ① 방 정원 4인·보스 격파 정산·`c.sealRun` 인장 소비·귀환 주기가 파티 단위로 묶여 있어 무관한 두 파티를 섞으면 보상/층 진행/귀환이 꼬임. ② 방을 따로 써도 메모리 추가는 방당 **`+0.51 MiB`**(`m229a` 실측)뿐이라 합칠 실익이 0에 가까움. |
| **C. 다른 땅(4번째 땅) 원정 던전 합승**<br>(폰 3워커 만원: 분지·사막·협곡 가동 중 → `밀림 사원` 파견) | `all.size >= maxWorkers()`에서 **`대기(작업자 3개 사용 중)`**으로 막힘 | **⚠️ 직접 합승 불가 /<br>원격 승객 모드는 D3c-2 분리** | ① 워커 1개 = 들판 세계 `S.world`(`S.region`) 1개 구조. `auto_hunt.js` `start()`가 `CFG[dungeon].land === land?.id`를 강제하고, 입구 보행(`toCave`)·마을 채비(`town`)가 해당 땅 들판 좌표를 씀. ② 남의 땅 들판에 세우면 `S.world` 충돌·`w.rng` 소비 순서가 바뀌어 **`v226b-multi-cave` 재현 해시가 깨짐**. ③ 들판을 안 밟는 `remoteCave` 원격 승객 모드는 `sim_worker.js`·`game.js`·`auto_hunt.js`·`guild_hq.js` 4파일 대공사 → 하루 분량 초과. |

#### (2) D3c-1 오늘 넣을 최소 안 (`guild_hq.js` 단독, 난수·엔진 영향 0%)

폰(3워커 기본)에서 플레이어가 가장 자주 겪는 불편은 **"길드 방침을 눌렀더니 모험가 6명이 5개 땅으로 흩어져서 절반이 `대기(작업자 3개 사용 중)`에 걸리는 현상"**이다. 이를 `guild_hq.js`만으로 100% 해결한다.

1. **`applyPolicy` 워커 상한 인식 땅 묶기 (`planPolicy(k)` 순수 함수로 분리):**
   - `cap = maxWorkers()` (폰 기본 `3`, PC 기본 `4`, 시험 설정 반영).
   - **1단계(초안 계산):** 파티장 목록(높은 레벨 순)에 대해 제약 없이 각자 이상적인 `{ aim, land, dungeon }`을 먼저 뽑는다.
   - **2단계(허용 땅 `cap`개 확정):**
     - `A.basin` 필수 슬롯(`defend`, `mats` 등 분지 강제 목적)이 1명이라도 있으면 `'basin'`을 우선 확보.
     - 남은 자리(`cap - 확보 수`)는 1단계 초안에서 **모험가 인원 합(파티원 포함)이 많은 땅 → 평균 레벨이 높은 땅** 순으로 상위 땅을 확정한다.
     - (참고: `st.viewing`으로 현재 화면에서 보고 있는 모험가는 웹 워커를 안 쓰므로 `cap` 카운트에서 제외한다!)
   - **3단계(초과 땅 파티 합승 재배정):** 확정된 `allowedLands`(최대 `cap`개) 밖으로 빠졌던 파티장은 `allowedLands` 안에서 `bestDungeonFor(a, wantAim, { allowAimUpgrade: true, allowedLands })` 또는 `bestLand(a, allowedLands)`로 재배정해 **이미 열리는 땅 워커에 자동 합승**시킨다.
   - **정원 초과 가드:** 특정 땅에 들판 인원이 `FIELD_CH_MAX`(6명) 또는 총원이 `WORKER_ADV_MAX`(24명)를 넘으려 하면, 초과된 `xp` 파티는 그 땅의 적정 던전(`bestDungeonFor(a, 'wide'|'deep'|'gold')` — 던전은 `fieldMembers`를 안 먹음)으로 돌리거나 다른 `allowedLands`로 넘긴다.
   - *근거(한 줄):* 폰 3워커 제약 안에서 24명 전원(파티 6개)이 `'대기(작업자 3개 사용 중)'` 없이 즉시 가동되게 하면서도 `sim_worker.js`·`game.js`·들판 난수를 단 한 줄도 건드리지 않는 최소 해법이다.
2. **수동 `renderSend` 워커 만원 합승 안내 (새 상시 단추 0개):**
   - `all = realWorkers()`, `openLands = new Set([...all].map(r => r.land))`.
   - 현재 보는 모험가(`st.viewing === sending.id`)가 아니고, `all.size >= maxWorkers()`이며, 사용자가 고른 `sending.land`가 `openLands`에 없을 때(단, 이 모험가가 지금 혼자 쓰고 있는 워커가 빠져나가면 자리가 생기는 경우 제외):
     - 출발 버튼 바로 위에 황금(`#ffd166`) 1줄 안내 표시:  
       `작업자 3/3 사용 중 — 열린 땅(황금 대사막 · 붉은 협곡 · 깊은 밀림)으로 보내면 바로 합승해요`
   - 출발 자체는 막지 않는다(유저가 원하면 대기열에 올릴 수 있어야 기존 동작 유지).
3. **`D3c-2` (선택 보류 — 필요 시 별도 1일, `v2.29f`) 원격 4번째 땅 던전 합승 스케치:**
   - 주인이 3워커 폰에서 굳이 4개 이상의 서로 다른 땅 던전을 동시에 돌리길 원할 때만 착수한다.
   - 핵심 규칙: ① `A.cave` 전용 승객만 허용(`remoteCave: true`), ② 호스트 워커의 `S.world` 들판에는 스폰·이동·충돌시키지 않아 호스트 `w.rng` 불변, ③ 던전 인스턴스 진입·퇴장 사이 마을 채비는 `remoteTownSec = 4`초 가상 타이머로 물약 구매·창고 입금만 처리, ④ 채널 지도(`drawMaps`)에서 `L.land !== r.mask.land` 승객 점은 그리지 않음.

---

### 2-4. 기능 ④ 레이드 3종(D4 연기) · 미개방 3땅 — D3c 최소 자리 필요성 판단

- **결론: 레이드 3종(`waste_smelter`, `volcano_caldera`, `jungle_altar`)과 미개방 3땅(`coral`, `dragon`, `lost`)의 데이터 이름·빈 스키마는 D3c에 넣지 않는다 (0줄 예약).**
- **이유:**
  1. `DATA.DUNGEON_CONFIG_TABLE`이나 `DATA.WORLD_REGIONS`에 미구현 키를 미리 넣어 두면 `v229a-d3a-dungeons.js`·`v229c-boss-special.js` 등 테이블 전체를 순회하는 검사나 UI에서 예외 누락 버그가 생기기 쉽다.
  2. 레이드 3종은 8~12인 멀티파티 전용이라 4인 던전 설정표(`DUNGEON_CONFIG_TABLE`)에 억지로 끼우기보다 D4 착수 때 `DATA.RAID_DUNGEONS`로 분리하는 편이 깔끔하다.
- **D3c에서 깔아 둘 최소 방어선 (코드 2줄, 새 데이터 0개):**
  1. `bestDungeonFor`·`renderSend`의 던전 후보 필터에 `REGULAR_KINDS.has(meta.kind) && !meta.locked` 화이트리스트를 둔다.
  2. `bestLand`·`renderSend`의 땅 목록 필터에 `!R[l]?.locked`를 둔다.
  - → D4에서 `kind: 'raid'`나 `locked: true` 데이터가 들어와도 D3c 코드 수정 없이 자동 무시된다.

---

## 3. 코드 변경 지점 (확정 vs `추정`)

```mermaid
flowchart LR
  HQ["game/js/guild_hq.js (핵심)\n• dungeonMeta / resolveTaskDungeon\n• effPartyLv / bestDungeonFor\n• planPolicy (maxWorkers 땅 묶기)\n• renderSend 요약 카드 & 합승 안내\n• statusLine 던전명·층수·승강기 수정"] --> CSS["game/style.css (추정)\n• .hq-dun-card · .hq-tier\n• .hq-fit · .hq-worker-hint\n(청록·보라·황금·연두만)"]
  SW["sim_worker.js · guild_hq.js (선택)\n• sum.seal 전달 2줄 (추정)\n• 없으면 인장 수만 생략"] --> HQ
  HQ --> TEST["game/tools/v229e-d3c-hq.js (신규)\n• 순수 로직 + UI + 회귀 단언"]
```

### 3-1. `game/js/guild_hq.js` (확정 — D3c-1 변경의 90%)
- **던전 메타 · 해소 헬퍼 추가 (`DUNGEON_NAMES` 바로 아래, L63 부근 확정):**
  - `REGULAR_KINDS = new Set(['delve', 'wide', 'deep'])`
  - `BASIN_FALLBACK` (`cave: Lv5`, `den: Lv7`, `mine: Lv9`, `crypt: Lv10` — 실제 `DATA.DUNGEON_CONFIG_TABLE` / `DATA.HORDE_DUNGEONS`에 `level`·`name`이 있으면 그 값을 우선)
  - `dungeonMeta(dKey, aim)`: `D().DUNGEON_CONFIG_TABLE?.[dKey]` + `D().HORDE_DUNGEONS?.[dKey]` + `BASIN_FALLBACK` 결합. 반환: `{ key, name, kind, land, level, maxDepth, tier, material, gradeShift, bossGold, bossScroll, hasSpecial }`.
  - `resolveTaskDungeon(task)`: `task`의 `aim`·`land`·`dungeon`으로부터 실제 던전 키 1개 확정(`wide`→`WIDE_DUNGEON_BY_LAND`, `deep`→`basin?'crypt':DEEP_DUNGEON_BY_LAND`, `delve`→`task.dungeon || DELVE_DUNGEON_BY_LAND[land]`).
- **`bestLand(a, allowedLands)` 확장 (L241 부근 확정):**
  - `!R[l]?.locked` 필터 추가, `allowedLands`가 주어지면 그 집합 안에서만 선택(비어 있으면 전체 해금 땅 폴백).
- **`effPartyLv(a)` · `bestDungeonFor(a, wantAim, opts)` 추가 (`bestLand` 바로 아래 확정):**
  - 2-2절 규칙대로 구현. 순수 계산(전역 상태 쓰기 0회, `Math.random()` 호출 0회 — 완전 결정적!).
- **`planPolicy(k)` 분리 및 `applyPolicy(k)` 개편 (L246 부근 확정):**
  - `planPolicy(k)`가 `[{ id, task }]` 계획을 순수 계산(워커 상한 `maxWorkers()` 맞춤 땅 묶기 + `bestDungeonFor` 승격 배정 + 분지/저레벨 하위 호환)하고, `applyPolicy(k)`는 이를 `setTask`로 실행한다.
  - `st.viewing` 모험가는 웹 워커를 점유하지 않으므로 `planPolicy`의 워커 수 예산에서 제외.
  - **중요:** `applyPolicy`가 한꺼번에 여러 모험가의 `setTask`를 호출할 때 이전 워커 정리(`stopWorker`)가 비동기이므로, `setTask` 호출 순서는 **기존 유지 또는 `Promise.all` 없이 기존 `applyPolicy` 흐름 유지**하되 `planPolicy`가 이미 `maxWorkers()` 안의 땅만 고르므로 새 워커가 불필요하게 초과 생성되지 않는다.
- **`statusLine(a)` 수정 (L270~276 부근 확정):**
  - `DUNGEON_NAMES[a.task.dungeon]` 대신 `dungeonMeta(dKey, a.task.aim)` 사용.
  - 심층 층수를 `meta.maxDepth`(늪 9층, 나머지 10층)로, 승강기를 `st.lifts?.[dKey]`로 정확히 읽음.
- **`renderSend()` 다듬기 (L308~329 부근 확정):**
  - `A.cave`일 때:
    - 땅 알약 2줄화(종류·층수·Lv·티어 + `● N/24` 활성 워커 표시 + `★추천` 배지).
    - 선택 던전 요약 카드(`<div class="hq-dun-card">`) 삽입(2-1절 3행 구성).
    - `<h3>동선</h3>` 숨김(`!A.cave`일 때만 렌더).
    - 워커 만원 & 미개방 워커 땅 선택 시 1줄 합승 안내(`.hq-worker-hint`, `#ffd166`) 삽입.
  - `data-aim`, `data-land`, `data-route`, `data-red`, `data-dun`, `data-act="go"` 등 기존 버튼 `dataset` 속성은 **100% 그대로 유지**.
- **`syncViewed()` 소량 보강 (L205 부근 확정):**
  - `Object.assign(a.sum, { ..., seal: p.res?.dungeonSeal || 0 })` 1필드 추가(`p.res?.dungeonSeal`는 자료2 v2.29d 확정).
- **`window.GuildHQ` 진단·검사 훅 추가 (L407 부근 확정):**
  - 기존 키 유지 + `dungeonMeta`, `bestDungeonFor`, `planPolicy` 3개 읽기 전용 함수 노출(검사 스크립트에서 DOM/Worker 없이도 직접 단언 가능).

### 3-2. CSS 파일 (`game/style.css` 또는 `game/index.html` — 경로 **`추정`**)
- 코딩 직전 `grep -n "hq-pick" game/`로 실제 스타일 파일 경로를 확인한다(**추정**).
- 추가 클래스(4개, 약 30줄, **금지 빨강·진주황 HEX 0개**):
  - `.hq-dun-card`: 어두운 반투명 카드, 3줄 컴팩트 배치(폰 360px 폭에서 줄바꿈 깨짐 없게 `font-size: 12px`, `line-height: 1.45`).
  - `.hq-tier-1` (`#b8c4c2`), `.hq-tier-2` (`#9be37a`), `.hq-tier-3` (`#73edce`), `.hq-tier-4` (`#c77dff`).
  - `.hq-fit-ok` (`#9be37a`), `.hq-fit-try` (`#ffd166`), `.hq-fit-hard` (`#c77dff`).
  - `.hq-worker-hint`: 황금(`#ffd166`) 테두리·글씨 1줄 안내 박스.
  - `.hq-land-live`: 연두(`#9be37a`) 작은 합승 가능 표식(`● N/24`).

### 3-3. `game/js/sim_worker.js` (선택 · 1줄 — 위치 **`추정`**)
- 워커 상태 보고(`status` 객체, **`추정`**)에 `seal: p.res?.dungeonSeal || 0` 한 필드를 추가해 백그라운드 모험가의 토벌 인장 보유량도 본부 `renderSend` 카드에 표시한다.
- **안전 폴백:** 만약 `sim_worker.js`에 해당 필드가 없거나 옛 저장본이면 `a.sum?.seal == null`일 때 보유 숫자만 생략하고 규칙 문구(`토벌 인장 자동 소모 · 0장 무료`)만 정상 출력한다.

### 3-4. 코딩 직전 확인 가드 (발췌에 없어 `추정`인 3가지)
1. `DATA.DUNGEON_CONFIG_TABLE` vs `DATA.HORDE_DUNGEONS`에서 분지 4종(`cave`, `den`, `mine`, `crypt`)의 `name`·`level`·`maxDepth`·`tier` 실제 필드명 확인.
2. `DATA.AUTO_HUNT.aims`의 `wide`·`deep`·`gold`·`rare`·`scroll`의 실제 `ops` 단계와 `wide`/`deep`/`cave`/`basin` 플래그 확인.
3. `game/tools/v226c-guild.js`가 `GuildHQ`나 `POLICY`, `renderSend`의 어떤 문자열/상태를 검사하는지 먼저 읽어 깨짐 요소 사전 점검.

---

## 4. 기존 검사 안 깨지게 할 핵심 주의점

| 기존 검사 파일 | 보호해야 할 불변식 | D3c-1에서의 안전 장치 |
|---|---|---|
| **`v226b-multi-cave.js`**<br>*(들판 60초 재현 기록 해시 — `추정` 세부 단언)* | • **들판 난수(`w.rng`) 소비 순서 100% 불변**<br>• 멀티 던전·들판 동시 시뮬 결과 동일 | • D3c-1은 `game.js`·`horde.js`·`horde_cave.js`·`auto_hunt.js`의 시뮬레이션·전투·드랍·스폰 경로를 **단 한 줄도 수정하지 않음**.<br>• `sim_worker.js`에 `seal` 읽기 1줄을 넣더라도 단순 읽기(`p.res?.dungeonSeal \| 0`)뿐이라 난수·틱 상태 영향 **0%**. |
| **`v222-aims.js`**<br>*(목적별 자동 사냥 분기 — `추정` 세부 단언)* | • 들판에서 `dungeon` 인자 없이 `gold`/`rare`/`scroll` 시작 시 분지 밖이면 `'xp'` 폴백 유지<br>• `AutoHunt.start` 시그니처 및 메시지 불변 | • `auto_hunt.js`를 아예 건드리지 않음.<br>• `bestDungeonFor`가 바깥 땅 돌파(`canyon_gorge`)를 배정할 때는 `guild_hq.js`가 `task.dungeon = 'canyon_gorge'`를 명시해 넘기므로 `v229a` 경로(`vKey`)만 타며 `v222` 무인자 폴백과 무관. |
| **`v226c-guild.js`**<br>*(길드 본부·작업자·방침 — `추정` 세부 단언)* | • 분지만 연 초기 모험가에게 `applyPolicy` 호출 시 기존과 같은 `basin` 배치 유지<br>• `maxWorkers()` / `FIELD_CH_MAX` / `WORKER_ADV_MAX` / `renderSend` 버튼 `dataset` 호환 | • `lands`가 `['basin']`뿐이거나 작전실이 `wide`/`deep` 미해금이면 `applyPolicy` 결과가 기존과 **100% 동일**(`land: 'basin'`, 원래 `aim`).<br>• `startWorker`의 `FIELD_CH_MAX`(6)·`WORKER_ADV_MAX`(24)·`maxWorkers()` 규칙 불변.<br>• `renderSend`의 `data-aim`·`data-land`·`data-dun`·`data-act="go"` 속성명 유지. |
| **`v226d-deep.js` · `v227c-wide-auto.js` · `v229a` · `v229c` · `v229d`** | • `DATA.DUNGEON_CONFIG_TABLE` 12종 외 미구현 키 미혼입<br>• 분지 `deep` 승강기 및 인장 자동 소모 규칙 불변 | • 레이드 3종·미개방 3땅을 테이블에 미리 넣지 않음(0줄 예약).<br>• 금지 빨강·주황 HEX를 신규 CSS·JS·주석 어디에도 쓰지 않음(`v202` 색상 검사 포함 보호). |

---

## 5. 새 검사 파일 이름 · 단언 목록

### 신규 기능·회귀 검사: `game/tools/v229e-d3c-hq.js`

*(헤드리스 `jsc` 또는 기존 본부 검사 하니스(`v226c-guild.js` 방식 참고, **`추정`**)에서 `guild_hq.js` + `data.js` + `horde_cave.js`를 로드해 실행)*

1. **`dungeonMeta` & `resolveTaskDungeon` 정합성 단언 (12종 전수):**
   - 12종 던전(`cave`~`jungle_temple`) 모두 `name`, `kind` ∈ `{'delve','wide','deep'}`, `land`, `level >= 5`, `maxDepth >= 1`, `tier` ∈ `{1,2,3,4}`가 누락·`undefined` 없이 반환됨.
   - `swamp_sunken`은 `maxDepth === 9`, `canyon_gorge`는 `kind === 'delve', maxDepth === 4`, `basin` + `aim:'deep'`은 `key === 'crypt', maxDepth === 10`.
   - `statusLine` 출력에 `canyon_gorge` → `'단층 바람회랑'`, `swamp_sunken` + `st.lifts.swamp_sunken = 6` → `'심층 9층'` 및 `'승강기 7층'`이 포함되고 `st.lifts.crypt`가 섞이지 않음.
2. **`bestDungeonFor` 레벨·티어·목적 사다리 단언:**
   - 모든 땅 해금 + 작전실 최고 단계 기준, 솔로 모험가 레벨별 `rare` / `gold` / `scroll` 자동 승격 결과 검증:
     - `Lv 8` → `basin` (`1티어`, `den` 또는 `cave`, `aim` 유지)
     - `Lv 13` → `steppe` (`2티어`, `steppe_camp`, `aim: 'wide'`)
     - `Lv 16` (`rare`) → `desert` (`2티어`, `desert_pyramid`, `aim: 'deep'`)
     - `Lv 23` (`scroll`) → `canyon` (`3티어`, `canyon_gorge`, `aim: 'scroll'`, `dungeon: 'canyon_gorge'`)
     - `Lv 24` (`gold`) → `taiga` (`3티어`, `taiga_frostroot`, `aim: 'wide'`)
     - `Lv 27` (`rare`) → `swamp` (`3티어`, `swamp_sunken`, `aim: 'deep'`)
     - `Lv 32` (`rare`) → `ice` (`4티어`, `ice_citadel`, `aim: 'deep'`)
     - `Lv 35` (`gold`) → `jungle` (`4티어`, `jungle_temple`, `aim: 'wide'`)
   - **파티 유효 레벨 보정 단언:** 파티장 Lv21 + 파티원 3명(Lv20·20·20) → `effLv === 23` → `canyon_gorge`(Lv23) 배정; 단 파티원 중 Lv15(차이 8 > 6)가 끼면 최소 레벨 안전턱에 걸려 `canyon_gorge` 제외되고 2티어 던전으로 내려감.
   - **작전실·야영지 하위 호환 단언:** `lands`가 `['basin']`뿐이거나 `ops === 0`이면 Lv35여도 바깥 땅이나 미해금 `wide`/`deep`로 안 보내고 `basin` + 원래 `aim` 유지.
   - **방어 가드 단언:** 임시 객체로 `kind: 'raid'` 던전과 `locked: true` 땅을 주입해도 `bestDungeonFor`·`bestLand` 후보에 **0건** 포함됨.
3. **`planPolicy` 워커 상한(3워커) 땅 묶기 & 합승 단언:**
   - `maxWorkers === 3`, 파티장 6명(레벨 `10, 16, 23, 27, 32, 36`, 전 땅 해금)에게 `POLICY.gear` · `POLICY.balance` · `POLICY.money` 적용 시:
     - 배치 결과의 고유 땅 개수(`new Set(plan.map(x => x.task.land)).size`)가 **`<= 3`** 100% 준수.
     - `st.viewing` 모험가 1명이 따로 있을 때도 워커 사용 땅은 여전히 **`<= 3`**.
     - 6명 전원 `startWorker` 시뮬 시 `'대기(작업자 3개 사용 중)'` 상태 **`0명`**.
4. **`renderSend` UI · 새 상시 단추 0개 · 색상 규칙 단언:**
   - `renderSend` HTML(던전 목적 `deep`·`wide`·`scroll`)에 `.hq-dun-card`, 티어 배지, 적합도 배지(`적정`/`도전`/`버거움`), 승강기·특산 재료·인장 안내가 렌더링되고 `<h3>동선</h3>`은 미출력(`!A.cave`인 `xp`에서는 `<h3>동선</h3>` 정상 출력).
   - 3/3 워커 만원 상태에서 미개방 땅 선택 시 `.hq-worker-hint` 1줄 출력, 이미 열린 땅 선택 시 미출력.
   - 신규 추가 코드(`guild_hq.js` 추가 영역 + 신규 CSS 규칙)에 금지 빨강·진주황 HEX **0건**.
5. **기존 회귀 필수 실행 목록:**
   - `v222-aims.js`, `v226b-multi-cave.js`, `v226c-guild.js`, `v226d-deep.js`, `v227c-wide-auto.js`, `v229a-d3a-dungeons.js`, `v229c-boss-special.js`, `v229d-seal.js` 전원 통과 + 맥 WebKit 폰 세로 뷰포트(`390×844`)에서 `renderSend` 카드 줄바꿈·오류 0건 확인.

---

## 6. 주인에게 물을 질문 2개 (추천 답 포함)

1. **길드 방침(`POLICY`)에서 고레벨 모험가의 던전 목적 승격 방식**
   - 지금 자동 사냥 구조상 `돈 벌기`·`희귀템`·`강화 주문서` 목적은 분지 4종과 협곡 4층만 들어갈 수 있고, 사막·설림·늪·빙원·밀림(2~4티어)은 `광역 소탕`이나 `심층 원정` 목적이어야 들어갈 수 있습니다. 기존 5개 방침(`성장·균형·돈·장비·수비`) 버튼을 그대로 두면서, 고레벨·작전실 해금 모험가의 `돈`/`희귀템`/`주문서` 자리를 적정 티어의 `광역`·`심층`·`협곡 돌파`로 자동 승격할까요, 아니면 기존 방침은 분지·협곡만 돌고 `광역`/`심층` 전용 방침 버튼을 새로 하나 늘릴까요?
   - **추천 답:** **새 방침 단추를 늘리지 않고 기존 5개 방침 안에서 `돈`·`희귀템`·`주문서` 자리를 상위 땅 `광역`·`심층`·`협곡 돌파`로 자동 승격**합니다(분지만 열었거나 저레벨이면 예전과 똑같이 분지 파밍 유지).

2. **폰 3워커 만원일 때 4번째 땅 던전 처리 범위 (`D3c-1` 마무리 vs `D3c-2` 원격 승객 추가)**
   - 같은 땅 워커 합승은 이미 24명까지 작동 중이며, 이번 `D3c-1`에서 방침이 활성 땅을 3곳 안으로 자동 묶어 주면 24명 전원 대기 없이 바로 돕니다. 그래도 폰 3워커에서 **서로 다른 4개 이상 땅의 던전**을 동시에 돌리는 `원격 던전 승객 모드(D3c-2, 별도 1일)`까지 바로 이어서 만들까요, 아니면 `D3c-1`로 D3를 끝내고 D4 레이드로 넘어갈까요?
   - **추천 답:** **`D3c-1`(워커 상한 맞춤 땅 묶기 + 열린 워커 합승 안내)로 D3를 깔끔히 마무리하고 D4 레이드로 넘어갑니다.** 나중에 폰 실플레이에서 4개 땅 던전을 동시에 돌릴 필요가 실제로 느껴질 때 `D3c-2`를 엽니다.
