# D3b 보스 특화 완제품 드랍 · 토벌 인장 주문서 — Claude 상세 작업 지시서 (안티, 2026-12-15)

> **문서 원칙:** 코드는 고치지 않음. `v2.29a`(D3a: 바깥 땅 던전 6곳 4인 파티 자동 완주 완료, `p.deepReach` 던전 키별 객체 확인 완료, `DATA.WASTE_MONSTERS` `monsterDef` 통합 완료, `DATA.GEAR_TIER_TABLE` 1~4티어 골격 투입 직후) 상태를 기준선으로 삼아, Claude가 **하루 안에(`v2.29b`)** 코딩·검증을 끝낼 수 있도록 작성했다. 입력 발췌본(`data.js` L2740~2770 · L2883~3100, `horde_cave.js` L130~185 · L330~420)에서 직접 확인된 파일·함수·필드만 확정으로 적고, 발췌 범위 밖의 코드 사실은 모두 **`추정`**으로 명시했다.  
> **밸런스·색상·화면·강화 원칙:** 모든 숫자는 시스템 작동 검증용 **처음 값**이다(밸런스는 추후 일괄 조정). 빨강·진한 주황은 오직 주인공과 붉은 물약 전용이므로 적·경고·표식·알림 어디에도 절대 쓰지 않는다(**청록 `#73edce` · 보라 `#c77dff` · 황금 `#ffd166` · 연두 `#9be37a`**만 사용). 강화 실패 시 장비 파괴는 특화 완제품에도 예외 없이 그대로 적용한다(보호 수단 없음). 폰 세로 화면 기준 **새 상시 단추는 0개**다.

---

## 1. 📱 폰으로 3분 안에 읽는 요약

**지금 상태 (`v2.29a` 완료 기준선) → 왜 지금 `D3b`인가:**
- D3a로 분지 4곳 + 바깥 땅 8곳 = **총 12곳 정규 던전**이 모두 4인 파티 자동 사냥으로 완주되고(심층 10층도 보스까지 3~4판), 1~4티어(`GEAR_TIER_TABLE`) 체급 사다리까지 연결된다.
- 이제 상위 던전을 돌 때 단순 숫자 상승을 넘어 **"어느 던전 보스를 잡아야 어떤 고유 효과 장비를 얻는가"**(파밍 개성)와 **"들판·수비에서 모은 티켓으로 던전 보상을 한 방에 터뜨리는 손맛"**(들판↔던전 순환)을 얹을 차례다.

**D3b (`v2.29b`, 이번 작업 — 하루 안 완료) 핵심 3가지:**
1. **던전 12곳 보스 특화 완제품(`cfg.specialPool` + `it.special`) 드랍 (새 특수 효과 코드 0줄):**
   - 대장간에 이미 구현된 `DATA.KNIGHT_GEAR.recipes`(총 17종)의 고유 특수 효과(`it.special`)를 12곳 던전(`specialPool`)에 배정한다.
   - **최종 층 보스**에게서 `[벼린]`(`forged`) 또는 `[빛나는]`(`radiant`) 등급 장비가 떴을 때 일정 확률로 해당 모험가 직업이 착용 가능한 특화 효과(`it.special`)와 전용 무기/방어구 종류(`kind`)가 결합된 **티어+등급+랜덤옵션+특수효과 완제품**(예: `[빛나는] 고대 넓은 날 양손검`)이 바로 떨어진다.
   - 특화 완제품도 대장간 강화 규칙을 그대로 따르며 **강화 실패 시 보호 없이 파괴**되어 반복 파밍 동기를 유지한다.
2. **토벌 인장 주문서(`dungeonSeal`) 수급 · 보관 · 입장 시 자동 1장 부스트 (0장 무료 그대로):**
   - **수급 3곳:** 들판 본거지 호위대 처치(`35%`) · 성/가마솥 방어 승리 상자(`100% 1장`) · 대장간 연성(`350G + 잿가루 6 + 주문서 1`).
   - **보관 및 소모:** 가방 칸이나 무게를 차지하지 않는 길드 공유 자원(상한 `30장`)으로 보관하고, **새 상시 단추 0개** 원칙에 따라 던전 인스턴스(방) 생성 시 **파티당 1장만 자동 소모**해 해당 판 전체 층에 `c.sealed = true`(`물량 +25%`, `골드·주문서 ×1.5`, `보스 riskBoss 확정`, `특화 드랍률 +15%p`)를 건다.
   - **0장 무료 폴백:** 인장이 `0장`이면 멈춤이나 경고 없이 즉시 기존 무료 던전(`c.sealed = false`)으로 무한 반복한다.
3. **기존 회귀 검사 100% 불변 보호 & 작은 줄(`#hq-strip`) 한 줄 알림:**
   - **`tier === 1`(분지 4곳) & 인장 `0장`(`!c.sealed`)일 때 추가 `w.rng()` 호출 0회, 스탯·이름·점수 100% 불변**을 보장해 `v202`, `v222`, `v226b~d`, `v227*`, `v229a`를 깨뜨리지 않는다.
   - 특화 완제품 획득과 인장 개방/소진 전환은 기존 `#hq-strip` 한 줄에만 허용 4색(`#ffd166`, `#c77dff`, `#73edce`, `#9be37a`)으로 짧게 알린다.

---

## 2. 던전 12곳(분지 4 + 바깥 8)별 `specialPool` 배정표

> **⚠️ 발췌 코드 키 확인 가드 (코딩 첫 1분 필수):**  
> 입력 자료2(`game/js/data.js` 2740~2770행)에서 `DATA.KNIGHT_GEAR.recipes`는 L2769에 시작해 첫 키인 **`'wide'`**(`['넓은 날 양손검','greatsword',{east:16},400,[.5,1],'2타마다 평타 대상 +1 / 항상 +1']`) 직후 L2771부터 잘려 있다. 또한 같은 발췌 L2761에 레시피 효과 상수 **`hungerKills` · `frostSpeed` · `boilCooldown` · `callTaken` · `dealerElite`**, L2767에 재료 키 **`east` · `west` · `north` · `south`**, 자료3 L2884~2895에 착용 `kind`(**`greatsword` · `spear` · `sword` · `shield` · `armor` · `belt` · `longbow` · `handbow` · `stormWand`** 외 `DATA.CROSSBOW.weapons` / `DATA.WIZARD.weapons` 키 **`추정`**)가 확인된다.  
> **절대 규칙:** 새로운 특수 효과 키를 단 하나도 창작하지 말고 **오직 `DATA.KNIGHT_GEAR.recipes`에 이미 등록된 키(17종)**만 사용한다. 아래 표에서 `'wide'`는 **확정 키**이며, `L2771~`에 위치한 나머지 16종은 임의 영문명을 날조하지 않고 **발췌에서 확인된 `[재료·장비 kind·효과 상수]` 매칭 슬롯(`추정`: `data.js` L2771~ 실제 키 문자열 대입)**으로 적었다.

### 2-1. `C.recipes` 17종 → 12곳 던전 바인딩 규칙 (누락 0종 · 4직업 공용 보장)
1. 코딩 직전 `Object.entries(DATA.KNIGHT_GEAR.recipes)`로 실제 키 `k`와 `[이름, kind, 재료객체, 비용, 수치배열, 설명]` 17개를 확인한다.
2. **각 던전 `specialPool`은 `3~4개 키`로 구성**하되, 반드시 **`공용 방어구(kind: 'armor'|'belt'|'shield') ≥ 1종` + `무기 ≥ 2종`**을 함께 넣어 4직업(`knight`, `archer`, `crossbow`, `wizard`) 중 누가 보스를 잡아도 유효 후보(`validPool.length >= 1`)가 나오게 한다(단, 궁수 `archer`는 양손 `'longbow'` 전용이라 방패 옵션이 비활성화되므로 궁수도 먹는 `'armor'` 또는 `'belt'` 키를 포함하거나 `'longbow'` 키를 함께 배정).
3. **17종 전수 포함:** 12개 던전 `specialPool`의 합집합이 `Object.keys(DATA.KNIGHT_GEAR.recipes)` 17종 전체와 정확히 일치해야 하며, **3~4티어 던전 6곳의 합집합에도 17종 전원이 최소 1회 이상 등장**해 모든 레시피의 고티어 졸업 파밍처를 보장한다.

### 2-2. 던전 12곳별 `specialPool` 상세 표 (새 특수 효과 0개, 기존 `C.recipes` 키만 사용)

| 구분 · 던전 키 | 던전 이름 · 종류 · 층수 | 권장 Lv · 티어 | 최종 보스 (`bossName`) | `cfg.specialPool` 구성 (`DATA.KNIGHT_GEAR.recipes` 기존 키만 사용) | 배정 테마 및 직업 커버리지 |
|---|---|---|---|---|---|
| **[분지 1]**<br>`cave` | 고블린 굴 *(한글명 추정)*<br>`delve` · 3층 | Lv 5 *(추정)*<br>**1티어** | 고블린 족장 *(보스 키 `'cave'`, 한글명 추정)* | • **`'wide'`** *(확정: `greatsword`, `{east:16}`)*<br>• `C.recipes` 중 `{east}` 재료 공용 방어구(`armor` 또는 `belt`) 키 1종 *(키명 추정)*<br>• `C.recipes` 중 `{east}` 재료 무기(`sword`/`longbow` 등) 키 1~2종 *(키명 추정)* | 동쪽(`east`, 누더기 깃 조각) 제작 계통. 인장 소모 입장 시에만 1티어 특화 해금(무료 시 난수 불변). |
| **[분지 2]**<br>`den` | 짐승 굴 *(한글명 추정)*<br>`delve` · 3층 | Lv 7 *(추정)*<br>**1티어** | 어미 큰곰 *(정예 `'bigbear'`, 한글명 추정)* | • `C.recipes` 중 `{south}`(`질긴 힘줄`) 재료 무기(`spear`/`handbow` 등, `dealerElite` 계열 포함) 키 2종 *(키명 추정)*<br>• `C.recipes` 중 `{south}` 재료 공용 `belt`/`armor` 키 1~2종 *(키명 추정)* | 남쪽(`south`, 질긴 힘줄) 기동·추격·정예 타격 계통. 인장 소모 시에만 해금. |
| **[분지 3]**<br>`mine` | 무쇠 광산 *(한글명 추정)*<br>`delve` · 3층 | Lv 9 *(추정)*<br>**1티어** | **무쇠 오우거** | • `C.recipes` 중 `{west}`(`무쇠 조각`) 재료 `callTaken`(`[.9,.8]`) 도발/방어 계열 `shield`/`armor` 키 2종 *(키명 추정)*<br>• `C.recipes` 중 `{west}` 재료 무기(`sword`/석궁 등) 키 1~2종 *(키명 추정)* | 서쪽(`west`, 무쇠 조각) 중갑·방패·피해 감소 계통. 인장 소모 시에만 해금. |
| **[분지 4]**<br>`crypt` | 잠든 지하 묘지<br>`deep` · 10층 *(3층 돌파 겸용)* | Lv 11 *(추정)*<br>**1티어** | **해골 대장군** | • `C.recipes` 중 `{north}`(`묵은 뼛조각`) 재료 `hungerKills`(`3`) 처치 회복 계열 무기/방어구 키 2종 *(키명 추정)*<br>• `C.recipes` 중 마법사 무기(`stormWand` 등 `DATA.WIZARD.weapons` 대응) 및 공용 `armor`/`belt` 키 1~2종 *(키명 추정)* | 북쪽(`north`, 묵은 뼛조각) 처치 회복·마법 계통. 인장 소모 시 10층 최종 보스에서 해금. |
| **[바깥 1]**<br>`steppe_camp` | 검은갈기 약탈 야영굴<br>`wide` · 1층 | Lv 13<br>**2티어** | **약탈대장 질풍기수** | • **`'wide'`** *(확정: 광역 평타 대상 +1 `greatsword`)*<br>• `C.recipes` 중 궁수 `'longbow'` 및 석궁 `'handbow'`(또는 `CROSSBOW`) 기동/연사 키 각 1종 *(키명 추정)*<br>• `C.recipes` 중 `{south}` 계통 공용 `'belt'` 키 1종 *(키명 추정)* | 252마리 대평원 광역 소탕 입문용 다수 타격·기동 풀. 4직업(공용 `belt` 포함) 즉시 착용 가능. |
| **[바깥 2]**<br>`plateau_quarry` | 옛 난쟁이 대채석장<br>`wide` · 2층 | Lv 15<br>**2티어** | **채석장 거신 바위주먹** | • `C.recipes` 중 `callTaken`(`[.9,.8]`) 또는 중장갑 계열 `'shield'` · `'armor'` 키 각 1종 *(키명 추정)*<br>• `C.recipes` 중 `dealerElite`(`1`) 또는 중타격 `'spear'` / 양손 석궁 키 1~2종 *(키명 추정)* | 화약통·돌거신 상대로 버티는 2티어 전열 탱킹 + 정예 제압 특화 풀. |
| **[바깥 3]**<br>`desert_pyramid` | 파묻힌 태양 피라미드<br>`deep` · 10층 | Lv 16<br>**2티어** | **태양무덤 파라오** | • `C.recipes` 중 `boilCooldown`(`6`) 열기/폭발 계열 키 1종 *(키명 추정)*<br>• `C.recipes` 중 `hungerKills`(`3`) 유지력 계열 키 1종 *(키명 추정)*<br>• `C.recipes` 중 마법사 무기(`stormWand`/지팡이) 1종 + 공용 `'belt'`/`'armor'` 1종 *(키명 추정)* | 10층 심층 장기 등반용 열기 충격·처치 회복·마법 무기 2티어 졸업 풀. |
| **[바깥 4]**<br>`canyon_gorge` | 단층 바람회랑<br>`delve` · 4층 | Lv 23<br>**3티어** | **단층 파괴자 황옥거인** | • `C.recipes` 중 `dealerElite`(`1`) 정예/보스 특화 무기(`spear`/`sword`) 키 1종 *(키명 추정)*<br>• `C.recipes` 중 원거리 주력(`'longbow'` 1종 + `DATA.CROSSBOW.weapons` 1종) *(키명 추정)*<br>• `C.recipes` 중 공용 `'belt'` 키 1종 *(키명 추정)* | 4층 고속 돌파 파밍에 맞춘 3티어 원거리 딜러·정예 격파 특화 풀. |
| **[바깥 5]**<br>`taiga_frostroot` | 얼어붙은 세계수 뿌리굴<br>`wide` · 2층 | Lv 24<br>**3티어** | **뿌리파수 고대 트롤** | • `C.recipes` 중 `frostSpeed`(`[.75,.6]`) 서리 감속 계열 무기/방어구 키 1~2종 *(키명 추정)*<br>• **`'wide'`** *(확정: 304마리 물량 제압용 `greatsword`)*<br>• `C.recipes` 중 마법사 무기 1종 + 공용 `'armor'` 키 1종 *(키명 추정)* | 서리 침엽수림 테마에 직결되는 서리 감속(`frostSpeed`) + 3티어 광역 제압 풀. |
| **[바깥 6]**<br>`swamp_sunken` | 수몰된 고대 수문 지하도<br>`deep` · 9층 | Lv 27<br>**3티어** | **수문지기 고대 갑각거수** | • `C.recipes` 중 `hungerKills`(`3`) 처치 회복 계열 키 1종 *(키명 추정)*<br>• `C.recipes` 중 `callTaken`(`[.9,.8]`) 피해 감소/방패 계열 `'shield'` · `'armor'` 키 2종 *(키명 추정)*<br>• `C.recipes` 중 한손 무기(`'sword'`/`'handbow'`/`'stormWand'`) 키 1종 *(키명 추정)* | 갑각거수·수문 9층 장기전을 버티는 3티어 흡혈·방패·한손 공방일체 풀. |
| **[바깥 7]**<br>`ice_citadel` | 만년빙 거울 성채<br>`deep` · 10층 | Lv 32<br>**4티어** | **거울왕좌의 청빙 군주** | • `C.recipes` 중 `frostSpeed`(`[.75,.6]`) 서리 감속 계열 키 1종 *(키명 추정)*<br>• `C.recipes` 중 최상위 전열 `'shield'` + `'armor'`(`callTaken` 포함) 키 2종 *(키명 추정)*<br>• `C.recipes` 중 `'longbow'` 또는 `DATA.WIZARD.weapons` 주력 무기 키 1종 *(키명 추정)* | 4티어 심층 10층(`gradeShift 0.14` + 심층 승격) `[빛나는] 고대` 방어구·서리·원거리 졸업 풀. |
| **[바깥 8]**<br>`jungle_temple` | 고대 밀림 지하 사원<br>`wide` · 2층 | Lv 35<br>**4티어** | **밀림 사원 수호거수** | • **`'wide'`** *(확정: 4티어 `[빛나는] 고대 넓은 날 양손검` 최종 파밍처)*<br>• `C.recipes` 중 `boilCooldown`(`6`) / `dealerElite`(`1`) / `hungerKills`(`3`) 계열 근접·석궁·마법 무기 키 2종 *(키명 추정 — `ice_citadel` 미배정 4티어 무기 우선)*<br>• `C.recipes` 중 공격형 공용 `'belt'`(또는 `'armor'`) 키 1종 *(키명 추정)* | 316마리 최종 광역 사원. `ice_citadel`과 합쳐 전 직업 4티어 주력 특화 무기와 방어구가 모두 완성되게 배정. |

---

## 3. 토벌 인장 주문서(`dungeonSeal`) 규칙 및 처음 값 숫자 · 근거

### 3-1. 보관 · 자동 소모 · 0장 폴백 규칙 (새 상시 단추 0개)
1. **보관 위치 및 상한:**
   - 개인 장비 가방(`gearBag`, 8칸)이나 물약 무게를 전혀 차지하지 않는다.
   - 전투/던전 중 획득분은 바깥 땅 특산 재료와 똑같이 `(p.res ||= {}).dungeonSeal`에 담아 귀환·정산 시 길드 공용 보관함(`S.hq` 또는 세이브 루트의 공용 자원 필드 — 정확한 필드명 **`추정`**)으로 합산한다(`RES_MATS` 목록에 `'dungeonSeal'`을 넣어 `payShare`와 워커 손님 사본 동기화를 그대로 재사용).
   - **최대 보유 상한: `30장` (처음 값)** — *근거:* 판당 평균 3.5분 기준 약 1시간 45분 연속 부스트 분량으로, 지나친 사재기로 무료 파밍과의 구분이 무너지는 것을 막고 매일 들판 본거지·방어전을 돌 동기를 유지한다(30장 도달 시 연성 비활성 및 초과 드랍 클램프).
2. **입장 시 자동 소모 규칙 (단추 추가 0개 · 파티당 1장):**
   - 새 던전 인스턴스(방)를 생성해 입장할 때 보유 인장이 `>= 1장`이고 자동 소모 대상 티어 조건을 만족하면 **인스턴스당 딱 `1장`**만 차감하고 `c.sealed = true`를 기록한다.
   - **4인 파티 동반 입장 시에도 총 `1장`만 소모**한다(대원 4명에게 각 1장씩 빼지 않음).
   - **층 이동 무추가 소모:** `c.sealed`는 던전 인스턴스 `c`의 속성이므로 심층 10층(`deeper()`), 돌파 4층, 광역 2층을 내려가는 동안 **그 판이 끝날 때까지 추가 인장 소모 없이** 모든 층에 부스트가 유지된다.
   - **멀티 워커 경합 방지 (`guild_hq.js` 추정):** 여러 워커가 동시에 입장할 때 같은 인장을 중복 차감하지 않도록, 본부가 워커에 입장/재입장 허가를 내리거나 공용 재고에서 원자적으로 `1장`을 선차감해 내려보낸다.
   - **1티어 자동 파견 낭비 방지 기본값:** 자동 사냥(`leader.autoHunt?.on`) 파티는 기본적으로 **`cfg.tier >= 2`(바깥 땅 8곳)** 입장 시에만 인장을 자동 소모하고, 주인공이 직접 걸어 들어가는 수동 입장(`!leader.autoHunt?.on`)은 분지 `1티어`에서도 인장이 있으면 자동 소모한다(`DATA.DUNGEON_SEAL.autoMinTier = 2` 상수로 분리해 주인 결정에 따라 `1`로 즉시 변경 가능).
3. **0장 무료 폴백 규칙:**
   - 보유 인장이 `0장`이면 아무 팝업·경고·멈춤(`autoHunt.why` 정지 `0건`) 없이 즉시 `c.sealed = false` 일반 무료 던전으로 입장하며, 이 경우 난수·물량·보상 수치는 기존 D3a와 **100% 동일**하다.

### 3-2. 처음 값 숫자 총람 및 한 줄 근거

| 항목 | 처음 값 숫자 | 한 줄 근거 (시스템 검증용 처음 값 — 밸런스는 추후 일괄 조정) |
|---|---|---|
| **수급 ① 들판 본거지 호위대 처치** | **`35%`** (`0.35`, 1장) | 들판 자동 사냥 시 약 4~5분마다 호위대 교전이 1회 일어난다고 볼 때 12~15분 들판 사냥당 인장 1장이 쌓여 '들판 12분 → 부스트 던전 1판(3.5분)' 순환이 맞물린다. |
| **수급 ② 성/가마솥 방어전 승리 상자** | **`100%`** 확정 (`1장`) | 간헐적으로 찾아오는 길드 방어 이벤트를 막아냈을 때 보스 특화 장비를 즉시 노릴 확정 티켓 1장을 얹어 방어 성공 보람을 높인다. |
| **수급 ③ 대장간 인장 연성 비용** | **`350 G` + `잿가루 6` + `주문서 1`** | 중반 무료 던전 약 1.5~2판 잉여 보상(`320~420G`, 가루 `4~6`)을 소각해 부스트 1판을 여는 싱크이며, 부스트 추가 골드(`+160~300G`)보다 비싸 무한 자가 복제를 막는다. |
| **인장 최대 보관 상한 (`cap`)** | **`30장`** | 1파티 기준 약 105분 연속 부스트 분량으로, 방치 중 쌓인 인장이 허무하게 증발하지 않으면서도 무한 축적은 제어하는 적정 창고 크기다. |
| **부스트 ① 층별 몹 배치 물량** | **`+25%`** (`×1.25`, 광역 상한 **`340마리`**) | 타격 밀도와 일반 전리품 총량을 25% 늘리되, 가장 무거운 `jungle_temple`(`316 → 340마리 캡`)에서도 `h.active <= 64`와 `m229a` 힙·프레임 상한을 지킨다. |
| **부스트 ② 골드 · 강화 주문서 배율** | **`×1.5`** (`+50%`) | 물량 `+25%`와 단가 `×1.5`가 합쳐져 일반 몹 수익 약 `1.88배`, 보스 고정 보상 정확히 `1.5배`가 되어 티켓 1장의 보상 폭발력이 뚜렷해진다. |
| **부스트 ③ 보스 등급 테이블 승격** | **`riskBoss` 확정** | 갈림길 위험 문이 없는 광역(`wide`)·심층(`deep`) 던전에서도 인장 사용 시 최상위 보스 등급 확률표를 확정 적용해 `[벼린]`·`[빛나는]` 모수를 늘린다. |
| **무료 보스 특화 확률 (`tier >= 2`)** | `caveBoss` **`18%`** / `riskBoss` **`30%`** | 무료 반복 시 최종 보스가 `[벼린]` 이상을 떨굴 때 약 5~8판(20~30분)당 1개꼴로 특화 완제품을 획득해 지루하지 않게 파밍 사다리가 굴러간다. |
| **인장 보스 특화 확률 (`c.sealed`)** | 2~4티어 **`45%`** (`+15%p`) / 1티어 **`35%`** | 인장 사용 시 `riskBoss` 확정과 `+15%p`가 합쳐져 보스 고등급 드랍의 거의 절반이 특화 완제품이 되므로 인장 2~3장당 목표 특화템 1개를 기대할 수 있다. |
| **특화 완제품 점수 보너스 (`score`)** | **`+24점`** (`it.grade && it.special`) | 무기 기본 공 약 `+8` 상당의 가산점을 주어 동급 일반 장비보다 `▲` 대표 장비로 자동 채택되게 하되, 무등급 제작템(`!it.grade`) 점수는 건드리지 않는다. |

---

## 4. 코드 변경 지점 (파일 · 함수 단위 — 확정 vs `추정` 분리)

```mermaid
flowchart LR
  DATA["data.js\n• DATA.DUNGEON_SEAL 상수\n• KnightGear (generate·award·name·score·receive·restore)"] --> HC["horde_cave.js\n• 12개 던전 specialPool 등록\n• c.sealed 입장 차감 & 물량 +25%\n• reward 골드·주문서 ×1.5 & riskBoss 확정\n• RES_MATS에 dungeonSeal 포함"]
  HC --> GAME["game.js (함수명 추정)\n• 호위대 35% · 방어 상자 100% · 대장간 연성\n• 세이브·로드 dungeonSeal 직렬화\n• it.special 전투 발동 가드 점검"]
  GAME --> UI["guild_hq.js / horde_ui.js (함수명 추정)\n• 멀티 워커 인장 1장 선차감 동기화\n• #hq-strip 4색 한 줄 알림"]
```

### 4-1. `game/js/data.js`
1. **`DATA.DUNGEON_SEAL` 상수 추가 (`DATA.KNIGHT_GEAR` 위아래, L2760 부근 확정 위치):**
   ```js
   DATA.DUNGEON_SEAL = {
     name: '토벌 인장 주문서', cap: 30, autoMinTier: 2,
     hqGuardChance: 0.35, defenseChestCount: 1,
     craft: { gold: 350, ash: 6, scroll: 1 },
     budgetMul: 1.25, wideBudgetCap: 340, lootMul: 1.5,
     specialRate: { caveBoss: 0.18, riskBoss: 0.30, sealedBonus: 0.15, tier1Sealed: 0.35 },
     specialScoreBonus: 24
   };
   ```
2. **`window.KnightGear` 내부 함수 수정 (자료3 L2883~3085 확정 함수들):**
   - **`kindsFor(p)` 보조 필터 (신규 내부 헬퍼 `canUseSpecial(p, sp)`):**
     - `const rec = C.recipes[sp]; if (!rec) return false; const kind = rec[1];`
     - `!kindsFor(p).includes(kind)`이면 `false`.
     - 추가로 `kind === 'shield' && !weaponKinds(p).some(oneHand)`(예: 양손 `'longbow'`만 쓰는 `archer`)이면 착용해도 방패 옵션이 비활성화되므로 `false`로 걸러 궁수에게 불필요한 방패 특화가 뜨지 않게 한다.
   - **`generate(p, w, grade, kind = ..., tier = 1, special = null)` (L2902 확정):**
     - `it = item(p, kind, 0, special); it.grade = grade; it.tier = tier;`
     - `tier === 1 && !special`일 때는 기존 `generate`와 **`w.rng()` 호출 순서·횟수·반환 객체가 100% 일치**해야 한다(기본 인자 `kind = kindsFor(p)[Math.floor(w.rng()*kindsFor(p).length)]`는 `kind`가 `undefined`일 때만 평가되므로 `special` 미당첨 시 `undefined`를 넘겨 기존 평가 순서를 그대로 유지!).
   - **`award(p, w, source, at, marks, ground = false)` (L3002 확정):**
     - `grade`가 결정된 직후(심층 등급 승격 직후), 현재 던전 `const dc = w.horde?.cave;`와 설정 `const cfg = dc && CaveRooms.config[dc.dungeon];`를 확인한다.
     - **특화 추첨 조건 (`canRollSpecial`):**
       1. `dc && cfg?.specialPool?.length`가 존재하고,
       2. `source === 'caveBoss' || source === 'riskBoss'`(보스 보상)이며,
       3. **최종 층 보스**(`!window.HordeCave?.isDeep(dc) || (dc.depth || 1) >= (cfg.maxDepth || 3)`)이고, *(3·6층 중간 문지기 제외)*
       4. `grade === 'forged' || grade === 'radiant'`(`[벼린]` 또는 `[빛나는]` 등급)이며,
       5. `(cfg.tier || 1) >= 2 || dc.sealed === true`일 때만 추첨한다! (**`tier === 1 && !dc.sealed`이면 `canRollSpecial === false`로 `w.rng()` 0회 호출!**)
     - `canRollSpecial`이 참일 때 `const validPool = cfg.specialPool.filter(sp => canUseSpecial(p, sp));`를 구하고 `validPool.length > 0`이면:
       - 확률 `const S0 = DATA.DUNGEON_SEAL.specialRate; const rate = (cfg.tier || 1) === 1 ? S0.tier1Sealed : (source === 'riskBoss' ? S0.riskBoss : S0.caveBoss) + (dc.sealed ? S0.sealedBonus : 0);`
       - `if (w.rng() < rate)` 당첨 시 `const sp = validPool[Math.floor(w.rng() * validPool.length)];`를 뽑아 `generate(p, w, grade, C.recipes[sp][1], tier, sp)`를 호출한다. 미당첨이면 `generate(p, w, grade, undefined, tier, null)` 호출.
     - `it.special`이 붙어 생성된 경우 `w.events?.push({ kind: 'specialDrop', actorId: p.id, actorName: p.name, itemName: name(it), grade, special: it.special, dungeon: dc.dungeon })` 이벤트를 남겨 `#hq-strip` 알림으로 전달한다(`w.events` 배열은 자료5 L171에서 **확정**).
   - **`name(item)` (L2897 확정):**
     - `item.grade`가 있을 때: 티어 말머리 `tPrefix`(`item.tier > 1 ? DATA.GEAR_TIER_TABLE[item.tier].prefix : ''`) 뒤에, **`item.special && C.recipes[item.special]?.[0]`이 있으면 그 레시피 고유 이름을 쓰고**, 없을 때만 기존 `item.kind === 'belt' ? '허리띠' : C.names[item.kind].replace(/^(기본 |가죽 )/, '')`를 쓴다.
     - `item.grade`가 없을 때(대장간 무등급 제작템·탈옥 검 등)는 기존 분기(`item.cracked ? ... : C.recipes[item.special]?.[0] || C.names[item.kind]`)를 토씨 하나 바꾸지 않고 유지한다.
   - **`score(it)` (L2949 확정):**
     - 기존 합산값에 `if (it?.grade && it?.special) n += DATA.DUNGEON_SEAL.specialScoreBonus;` 한 줄을 더한다(`!it.grade`인 기존 대장간 제작템과 `!it.special`인 모든 일반 드랍템은 점수 불변).
   - **`eligible(p, it)` (L2975 확정) & `receive(p, it)` (L2981 확정):**
     - `eligible`에는 이미 `&& !it.special`이 들어 있으므로 자동 분해 면제가 작동한다(유지 확인).
     - `receive`에서 가방 만원(`p.gearBag.length >= C.capacity`) 시 자리 확보 조건을 `if (p.gearBag.length >= C.capacity && (it.grade === 'radiant' || it.special))`로 넓히고, 희생 대상(`victim`) 정렬 시 `Number(!!a.special) - Number(!!b.special)`을 최우선 키로 두어 일반 장비가 먼저 분해되게 보호한다.
   - **`restore(p, d = {})` (L3068 확정 루프):**
     - `for (const it of [...Object.values(p.gear), ...p.gearBag]) if (it)` 안에 `it.special ??= null; it.tier ??= 1;`을 보장한다.

### 4-2. `game/js/horde_cave.js`
1. **12개 던전 `specialPool` 등록 (`config.cave` 및 `themes`, L331~415 확정 위치):**
   - `config.cave.specialPool` 및 `themes` 11종(`den`, `mine`, `crypt`, `steppe_camp`, `plateau_quarry`, `desert_pyramid`, `canyon_gorge`, `taiga_frostroot`, `swamp_sunken`, `ice_citadel`, `jungle_temple`)에 2-2절 표에 따른 `DATA.KNIGHT_GEAR.recipes` 실키 배열을 넣는다(`config[key] = {...config.cave, ...theme}` 병합 시 `cave`의 `specialPool`이 다른 테마에 상속되지 않도록 12곳 모두 명시적으로 지정!).
2. **던전 인스턴스 생성/입장 시 인장 차감 및 물량 `+25%` (`HordeCave` 입장·층 생성 함수 — 정확한 함수명 `추정`):**
   - 새 던전 인스턴스 `c`를 처음 열 때(층 이동 `deeper`가 아닌 1회차 입장 시점):
     - 호스트/본부가 넘겨준 `opts?.sealed` 플래그가 있거나, 단독/메인 월드에서 인장 소비 콜백 `api?.consumeSeal?.(leader, cfg)`(함수명 **`추정`**)이 `true`를 반환하면 `c.sealed = true`로 세팅한다(0장이거나 `leader.autoHunt?.on && (cfg.tier || 1) < DATA.DUNGEON_SEAL.autoMinTier`이면 `c.sealed = false`).
     - `c.sealed === true`일 때 `w.events?.push({ kind: 'sealOpened', dungeon: c.dungeon, left: ... })` 알림 이벤트를 기록한다.
   - 층별 몹 예산(`cfg.budget` 또는 `cfg.wideBudget`)을 읽는 지점(함수명 **`추정`**):
     - **`!c.sealed`일 때는 기존 배열 값을 그대로 반환**(연산 0회).
     - `c.sealed === true`일 때만 `wide`는 `Math.min(DATA.DUNGEON_SEAL.wideBudgetCap, Math.round(n * DATA.DUNGEON_SEAL.budgetMul))`, `deep`/`delve`는 `Math.round(n * DATA.DUNGEON_SEAL.budgetMul)`을 적용한다. 동시 활성 스폰 상한(`h.active <= 64`)은 기존 그대로 유지한다.
3. **`reward(w, p, type, at, gearScale = 1)` 부스트 반영 (L133~151 확정):**
   - 골드·주문서 배율:
     - `const sealMul = c.sealed ? DATA.DUNGEON_SEAL.lootMul : 1;`
     - `!c.sealed && lm === 1`일 때는 기존 `d = d0` 참조를 그대로 유지하고, `c.sealed || lm !== 1`일 때만 `gold: d0.gold * lm * sealMul`, `scroll: (d0.scroll || 0) * lm * sealMul`, `material: (d0.material || 0) * lm`을 계산한다.
   - 보스 `riskBoss` 확정:
     - L141과 L143의 `c.riskDoorCount >= cfg.riskGoal ? 'riskBoss' : 'caveBoss'` 두 곳 모두 **`(c.sealed || c.riskDoorCount >= cfg.riskGoal) ? 'riskBoss' : 'caveBoss'`**로 바꾼다(`!c.sealed`일 때 100% 동일).
4. **`RES_MATS` 및 `payShare` 인장 정산 연결 (L152~158 확정):**
   - `const RES_MATS = () => ['dungeonSeal', 'ore', 'essence', 'blackIron', 'frostResin', 'mireAmber', ...Object.keys(DATA.LAND_MATS || {})];`
   - 이렇게 하면 던전/워커 안에서 발생한 `dungeonSeal` 변동분이 기존 `payShare`와 워커 귀환 정산을 통해 누락 없이 합산되며, 세이브/창고 입금 시 `Math.min(DATA.DUNGEON_SEAL.cap, total)`로 상한 `30장`만 클램프하면 된다.

### 4-3. `game/js/game.js` · `game/js/horde.js` · `game/js/guild_hq.js` (세부 함수명 `추정`)
1. **`it.special` 전투 효과 발동 가드 점검 (`game.js` · `horde.js`, 위치 `추정`):**
   - 코딩 전 `grep -n "\.special" game/js/*.js` 1줄로 17종 레시피 특수 효과가 발동하는 모든 지점을 확인한다.
   - 만약 특정 레시피 효과가 `!it.grade && it.special === '...'`처럼 무등급 제작템만 전제하고 있다면 `!it.grade` 조건을 제거해, 보스가 떨군 `[벼린]`/`[빛나는]` 특화 완제품에서도 특수 효과와 강화 레벨(`it.lv`) 2단계 수치(`C.recipes[k][4][1]`)가 100% 똑같이 작동하게 한다.
   - 대장간 강화 함수(함수명 **`추정`**)에서는 특화 완제품도 `DATA.KNIGHT_GEAR.rateOf(it.lv)` 단일 확률과 **실패 시 장비 파괴 로직을 예외 없이 그대로** 타는지 확인한다(보호 분기 절대 추가 금지).
2. **인장 수급처 3곳 연결 (`game.js`, 함수명 모두 `추정`):**
   - **본거지 호위대 처치(`HQ_GUARD` 관련 처치 보상 지점, `추정`):** 호위대 전멸/대장 격파 보상 시 현재 길드 보유 인장이 `< 30`이고 `rng() < DATA.DUNGEON_SEAL.hqGuardChance`(`0.35`)이면 인장 `+1` 지급 + `#hq-strip` 알림 호출. *(주의: 기존 분지 시드 검사에 본거지 호위대가 등장한다면, 바깥 땅 본거지이거나 호위대 정산 맨 끝에서 굴려 기존 전투 시드를 오염시키지 않게 배치한다.)*
   - **성/가마솥 방어전 승리 상자(`DATA.CAULDRON.raid` 승리 보상 정산 지점, `추정`):** 방어 승리 보상 지급 시 보유 인장 `< 30`이면 확정 `+1장` 지급 + `#hq-strip` 알림 호출.
   - **대장간 인장 연성(기존 대장간 모달 제작 탭/목록 내부, `추정` — 상시 단추 0개):** 기존 주문서 제작(`DATA.KNIGHT_GEAR.scrollCraft`) 바로 옆/아래 항목으로 `'토벌 인장 주문서'` 1줄을 추가한다. 조건은 `gold >= 350 && gearAsh >= 6 && (mats.weapon + mats.armor) >= 1 && sealCount < 30`(주문서는 `mats.weapon >= mats.armor ? 'weapon' : 'armor'`에서 1장 차감)이며 클릭 시 즉시 `+1장` 연성한다.
   - **세이브 / 로드 (`saveGame` / `loadGame` 추정):** 길드 공용 `dungeonSeal` 개수(`0..30`, 기본값 `0`)와 각 캐릭터 `p.res.dungeonSeal`을 직렬화·복원한다.
3. **본부 멀티 워커 인장 할당 및 `#hq-strip` 알림 연결 (`guild_hq.js` · `horde_ui.js`, 함수명 `추정`):**
   - 워커가 새 던전 인스턴스에 입장하려 할 때(또는 본부가 원정 워커에 파티를 파견/재입장 승인할 때) 본부의 길드 인장 재고에서 원자적으로 `1장`을 차감해 `sealed: true`를 내려주고, 재고가 `1 → 0`이 된 직후 다음 재입장에서만 `sealExhausted` 1회 알림을 띄운다.
   - 워커의 `w.events`에서 올라오는 `'specialDrop'`, `'sealOpened'` 이벤트를 받아 7절 규격대로 `#hq-strip` 한 줄 알림을 갱신한다.

---

## 5. 기존 검사(`game/tools/v*.js`) 안 깨지게 할 핵심 주의점

1. **`tier === 1` · 인장 `0장`(`!c.sealed`) 난수·수치 100% 불변 (`v202-caves.js`, `v222-aims.js`, `v226b~d`):**
   - 인장 초기값은 모든 세이브·테스트 월드에서 `0`이다.
   - `c.sealed === false`일 때 층별 몹 예산 배열, `reward`의 골드·주문서 계산식, `caveBoss`/`riskBoss` 분기는 기존 코드와 연산 순서까지 100% 동일해야 한다.
   - `cfg.tier === 1`(분지 `cave`, `den`, `mine`, `crypt`)이면서 `!c.sealed`일 때는 `KnightGear.award`에서 특화 추첨 분기(`canRollSpecial`)를 아예 타지 않아 **`w.rng()` 추가 호출이 정확히 `0회`**여야 한다. 이로써 시드 226 60초 결정성 해시와 분지 심층 `v226d-deep.js` 결과가 단 1비트도 바뀌지 않는다.
2. **바깥 땅 기존 광역·D3a 검사 호환 (`v227-wide.js`, `v227c-wide-auto.js`, `v229a-d3a-dungeons.js`):**
   - 바깥 땅(`tier >= 2`) 최종 보스에서 특화 완제품이 당첨될 때는 `w.rng()`를 2회(당첨 판정 1회 + `validPool` 인덱스 1회) 쓰고 `generate`에 확정 `kind`를 넘기므로(기존 랜덤 `kind`용 `w.rng()` 1회 대체 → 순증 +1회), 최종 보스 처치 이후에만 난수가 갈린다.
   - 기존 `v227*`·`v229a`는 바깥 땅 보스 처치 후 고정 시드 해시가 아니라 **클리어 여부, `wins` 증가, 특산 재료 획득, `avgScore(T1) < avgScore(T2) < avgScore(T3) < avgScore(T4)` 단조 증가**를 단언한다. `KnightGear.generate`를 직접 단위 호출할 때는 `award`를 거치지 않으므로 `T1 < T2 < T3 < T4` 표본 검사는 영향이 `0`이며, 실제 던전 클리어 단언도 그대로 통과한다(코딩 후 `v227*`·`v229a` 즉시 실행으로 확인).
3. **기존 대장간 무등급 제작템 호환:**
   - `grade === null`인 기존 대장간 제작 장비는 `KnightGear.name(it)`과 `KnightGear.score(it)` 결과가 수정 전과 100% 동일해야 한다(`specialScoreBonus`와 티어/등급 조합 이름은 `it.grade`가 있을 때만 적용).
4. **승강기(`p.deepReach`) 및 금지어/금지색 가드 (`v202-caves.js`):**
   - `p.deepReach`는 자료5 L167에서 이미 던전 키별 객체(`a.deepReach[c.dungeon]`)로 동작 중이므로 별도 `deepReachMap`을 만들지 않는다.
   - `CaveGround`·`caveRelief`에는 코드든 주석이든 금지 토큰(`S.p`, `Date.now`, `performance.now`, `Math.random`)과 빨강·진주황 HEX를 절대 넣지 않는다.

---

## 6. 새 검사 파일 이름과 단언 목록

- **새 기능·회귀·성능 통합 검사 파일:** **`game/tools/v229b-d3b-special-seal.js`**

### `v229b-d3b-special-seal.js` 필수 단언(Assertions) 6묶음
1. **12곳 `specialPool` 무결성 & 17종 레시피 전수 커버리지 단언:**
   - 12개 모든 던전(`cave`, `den`, `mine`, `crypt`, `steppe_camp`, `plateau_quarry`, `desert_pyramid`, `canyon_gorge`, `taiga_frostroot`, `swamp_sunken`, `ice_citadel`, `jungle_temple`)에 `Array.isArray(cfg.specialPool) && cfg.specialPool.length >= 3` 성립.
   - 모든 `specialPool` 원소가 `k in DATA.KNIGHT_GEAR.recipes`임을 단언(창작/오타 키 **`0건`**).
   - 12곳 합집합 크기가 `Object.keys(DATA.KNIGHT_GEAR.recipes).length`(17종)와 정확히 일치하고, 4직업(`knight`, `archer`, `crossbow`, `wizard`) 모두 12곳 어디서나 착용 가능 후보(`validPool.length >= 1`)가 존재함을 단언(궁수에게 비활성 `shield`만 매칭되는 경우 **`0건`**).
2. **`tier === 1` · 인장 `0장` 결정성 완전 불변 단언:**
   - 인장 `0장` 상태에서 분지 `cave`·`crypt` 고정 시드 시뮬 및 보스 보상 `KnightGear.award` 50회 호출 시 `it.special === null` `100%`, `w.rng()` 호출 횟수 및 생성 장비 이름·스탯·`score(it)`가 D3a 기준값과 **100% 일치**함을 단언.
   - 무등급 대장간 제작템(`item(p, 'greatsword', 0, 'wide')`, `grade: null`)의 `name(it) === '넓은 날 양손검'` 및 `score(it)` 불변 단언.
3. **보스 특화 완제품(`it.special`) 드랍 · 이름 · 가방 보호 · 전투 · 강화 파괴 단언:**
   - 바깥 땅 2~4티어 최종 보스 및 인장(`c.sealed = true`) 분지 1티어 최종 보스 처치 반복 시 `it.grade in {forged, radiant}` && `it.special !== null` && `it.tier === cfg.tier` && `it.options.length === DATA.GEAR_GRADE[it.grade].slots`인 완제품이 정상 드랍됨을 단언.
   - 일반 몹(`normal`), 정예(`elite`), 상자(`chest`), 심층 3·6층 중간 문지기에서는 `it.special` 드랍이 **`0건`**임을 단언.
   - `tier: 4, grade: 'radiant', special: 'wide'` 장비의 `KnightGear.name(it)`이 **`'[빛나는] 고대 넓은 날 양손검'`**이고, `KnightGear.eligible(p, it) === false`(자동 분해 면역), 동급 일반 장비 대비 `score(it)`가 `+24` 높으며, 가방 8칸 만원(일반 장비 8개) 상태에서 획득 시 일반 장비 1개를 분해하고 가방에 들어감을 단언.
   - 드랍된 `'wide'` 완제품 착용 시 실제 평타 추가 타격 효과가 발동하고, 대장간 고강화 실패 시 **보호 없이 기존 규칙대로 파괴됨**을 단언.
4. **토벌 인장(`dungeonSeal`) 수급 3경로 · 상한 `30장` · 파티당 `1장` 소모 · 부스트 수치 단언:**
   - 본거지 호위대 200회 처치 시 인장 획득률이 `35% ± 10%p` 범위 안에 들고, 성 방어 승리 상자는 `100%` `+1장`, 대장간 연성은 `350G + 잿가루 6 + 주문서 1` 차감 후 `+1장`(자원 부족 또는 `30장` 도달 시 연성 불가 및 `<= 30` 상한 유지) 단언.
   - 4인 파티가 인장 보유 상태에서 `desert_pyramid`(심층 10층)에 동반 입장해 `deeper()`로 층을 내려가 완주할 때 **입장 시 딱 `1장`만 차감**되고 층 이동 시 추가 차감이 **`0장`**임을 단언.
   - `c.sealed === true` 인스턴스에서 무료 인스턴스 대비: ① 층 초기 배치 몹 수 `Math.round(budget * 1.25)`(광역은 `<= 340`), ② 보스 골드·주문서 기대량 `×1.5`, ③ `riskDoorCount === 0`이어도 `riskBoss` 적용 및 특화 완제품 획득 빈도 상승 단언.
5. **인장 `1장 → 0장` 자동 무료 폴백 연속 방치 단언 & 세이브 왕복 단언:**
   - 길드 인장 `1장`만 준 상태로 바깥 땅 4인 파티 자동 사냥을 돌렸을 때: **1회차는 `c.sealed === true`(잔여 `0장`)로 완주 → 귀환 후 2회차는 멈춤(`autoHunt.why` 정지 `0건`) 없이 즉시 `c.sealed === false` 무료 일반 판으로 재입장·완주**함을 단언.
   - 세이브·로드 직렬화 왕복 후 보유 `dungeonSeal` 수량과 착용/가방 내 특화 완제품(`tier`, `grade`, `special`, `options`, `lv`)이 100% 보존됨을 단언.
6. **색상 규율 · 새 상시 단추 0개 · 인장 부스트 성능 상한 단언:**
   - 신규/수정 코드·주석·`#hq-strip` 알림 템플릿에 빨강·진주황 HEX **`0건`**, 상시 노출 버튼 DOM 증가 **`0개`** 단언.
   - 가장 무거운 `jungle_temple` 인장 부스트(`c.sealed = true`, 2층 `340마리` 캡) 4방(16명) + 들판 8명 = 24명 180초 시뮬에서 **`h.active <= 64` 100% 준수, `≤ 21.0 ms/초`, GC 후 힙 `≤ 50.0 MiB`** 통과 단언.

---

## 7. 작은 줄(`#hq-strip`) 알림 문구 규격 (폰 세로 한 줄 · 허용 4색 전용)

- **원칙:** 새 상시 단추나 팝업창은 **0개**다. 기존 `#hq-strip` 한 줄 텍스트 영역만 쓰며, 폰 세로 화면(한 줄 약 24~28자)에서 잘리지 않게 던전 이름은 짧은 별칭(`피라미드`, `바람회랑`, `뿌리굴`, `수문 지하도`, `거울 성채`, `밀림 사원` 등)으로 찍는다. 빨강·진주황은 절대 쓰지 않는다.

| 발생 상황 | 지정 색상 (허용 4색) | `#hq-strip` 표시 문구 템플릿 및 실제 예시 | 노출 규칙 |
|---|---|---|---|
| **`[빛나는]` 특화 완제품 획득** | **황금 `#ffd166`** | `✨ {이름} · {아이템 전체 이름} ({던전짧은이름})`<br>예: `✨ 아서 · [빛나는] 고대 넓은 날 양손검 (밀림 사원)` | 최우선 표시(약 6초 유지, 일반 알림 덮어씀) |
| **`[벼린]` 특화 완제품 획득** | **보라 `#c77dff`** | `⚒️ {이름} · {아이템 전체 이름} ({던전짧은이름})`<br>예: `⚒️ 카일 · [벼린] 단련 넓은 날 양손검 (야영굴)` | 우선 표시(약 5초 유지) |
| **토벌 인장 자동 소모 입장** | **청록 `#73edce`** | `📜 인장 개방 · {던전짧은이름} (보상×1.5 · 잔여 {N}장)`<br>예: `📜 인장 개방 · 거울 성채 (보상×1.5 · 잔여 4장)` | 방 생성 시 1회(약 4초 유지) |
| **토벌 인장 획득 (3경로)** | **청록 `#73edce`** | • 호위대: `📜 호위대 격파 · 토벌 인장 +1 (보유 {N}장)`<br>• 방어전: `📜 방어 승리 · 토벌 인장 +1 (보유 {N}장)`<br>• 대장간: `📜 인장 연성 · 토벌 인장 +1 (보유 {N}장)` | 획득 시 1회(약 3.5초 유지) |
| **마지막 인장 소진 → 무료 전환** | **연두 `#9be37a`** | `🌿 인장 소진 · {던전짧은이름} 무료 토벌 계속`<br>예: `🌿 인장 소진 · 태양 피라미드 무료 토벌 계속` | **`1장 → 0장` 직후 첫 무료 입장 때 딱 1회만 표시** (이후 0장 반복 중에는 무음, 경고색 금지) |

*(※ 보유 인장 수량 확인은 상시 단추 추가 없이, 인장이 `1장 이상`일 때만 기존 본부 자원 요약 텍스트 끝에 `· 📜{N}`(`#73edce`)을 덧붙이고 `보내기` 모달 하단 안내 줄에 `📜 토벌 인장 {N}/30장 (입장 시 자동 1장 · 0장 무료)` 텍스트 1줄로 보여 준다.)*

---

## 8. 게임 주인에게 물을 질문 2개 (추천 답 포함)

1. **분지 1티어 던전 4곳(`고블린 굴 · 짐승 굴 · 무쇠 광산 · 지하 묘지`)의 특화 완제품 드랍 조건**
   - 바깥 땅(2~4티어) 보스는 인장 없는 무료 입장에서도 `18~30%` 확률로 특화 완제품을 떨구게 잡았습니다. 초반 구간인 **분지 1티어 보스**는 인장을 썼을 때만 특화 완제품을 떨구게 할까요, 아니면 무료 보스도 바로 떨구게 할까요?
   - **추천 답:** **분지 1티어는 토벌 인장을 쓰고 들어갔을 때만(`35%`) 보스가 특화 완제품을 떨구고, 무료 입장일 때는 지금처럼 동·서·남·북 재료를 모아 대장간에서 제작하는 동선을 유지**하는 것을 추천합니다. 초반 분지 대장간 제작의 쓸모를 살리면서, 기존 분지 시드 회귀 검사(`v202`·`v226d`)도 난수 변경 0건으로 100% 안전하게 지킬 수 있습니다.

2. **여러 파티 동시 방치 시 토벌 인장 자동 소모 대상 티어 (`2티어 이상 바깥 땅만` vs `1티어 분지 포함 전체`)**
   - 화면에 새 상시 스위치 단추를 만들지 않고 입장 시 인장을 자동 1장 소모하게 할 때, 길드 하위 파티가 분지 1티어를 돌고 있으면 귀한 인장을 1티어 굴에서 먼저 써버릴 수 있습니다. 자동 파견 파티의 인장 소모 범위를 어디까지로 둘까요?
   - **추천 답:** **상시 단추는 0개로 유지하되, 자동 사냥 파티는 `2티어 이상 바깥 땅 던전`에 들어갈 때만 인장을 자동 소모**하게 두고, **주인공이 직접 수동으로 걸어 들어갈 때만 1티어 분지 굴에서도 인장이 발동**하게 두는 것을 추천합니다(`autoMinTier: 2`). 이렇게 하면 스위치 단추 하나 없이도 상위 파밍 파티에 인장이 알뜰하게 집중됩니다.
