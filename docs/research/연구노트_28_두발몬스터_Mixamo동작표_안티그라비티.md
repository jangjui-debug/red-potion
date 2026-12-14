## 요약
1. 두 발 몬스터 11종은 `art_dir.js` 기준 기본 11동작(`atkA`·`atkB` 타격점은 기사 `imp: 3`이 아닌 모두 `imp: 4`)을 쓰며, `orc`·`skelSoldier`·`ogre`는 `guard`(1장), `gobChief`는 `rage`(6장)가 추가되고 `down`(2장)은 시체가 아닌 자세 붕괴 시 무릎 꿇고 헐떡이는 동작이다.
2. Mixamo에는 `Zombie`와 `Mutant` 계열 개별 클립이 풍부한 반면 `Orc` 전용 클립은 대기·걸음뿐이라 무장 전투는 `Sword And Shield`·`Standing Melee`·`Pro Longbow`·`Throw` 계열에서 고르며, 각 칸별 실제 Mixamo 검색어 1순위와 대체 1순위 표를 확정했다.
3. Mixamo에서 몸체 스킨(`With Skin`)은 11종마다 1번씩 받아야 하지만, 나머지 동작(`Without Skin`)은 모델 초기 팔 각도가 같은 `T-포즈 7종` 묶음과 `A-포즈 4종` 묶음으로 나누면 그룹당 한 번만 받아 공용으로 쓸 수 있어 실제 다운로드 횟수가 절반 이하로 줄어든다.
4. 렌더 설정은 모든 모델 정면축 오차가 `±2.5°` 이내라 기본 `FRONT=0`으로 통일하고, 기사 `ORTHO=1.95`(64칸 내 약 49px) 기준으로 작은 고블린류는 `ORTHO=2.40~2.45`(숫자가 클수록 작게 찍힘), 96칸 거구인 `gobChief`·`ogre`는 96칸 해상도 기준 `ORTHO=2.25`·`1.95`로 맞추며 `ghoul`만 무기를 빼고 나머지 10종은 `gear.py`에 곤봉·도끼·창·활·폭탄·돌·원형방패 도형을 추가해 붙인다.
5. 11종 FBX 내장 `2048×2048` 텍스처를 전수 실측한 결과 `goblin`·`bomber`(눈·귀·유두), `ghoul`(허리끈), `skeleton`(이마 문양) 4종에 금지된 빨강이 남아 있으며, 내장 텍스처를 꺼내 적색 픽셀만 호박색·남보라·뼈색으로 치환한 PNG를 `render_anim.py`의 `TEX` 환경변수로 넘기면 재모델링 없이 즉시 해결된다.

---

# 연구노트 28 — 두 발 몬스터 11종 Mixamo 동작 고르기 표와 렌더 설정표

* **작성일:** 2026-12-02
* **대상 개체 (11종):** `goblin`(고블린), `gobChief`(고블린 대장), `orc`(오크 전사), `orcSpear`(오크 투창병), `ogre`(오우거), `rockGob`(투석 고블린), `skeleton`(기본 해골), `skelSoldier`(해골 병사), `skelarcher`(해골 궁수), `ghoul`(구울), `bomber`(폭탄 고블린)
* **표기 원칙:** 프로젝트 코드·스프라이트·3D 파일 직접 측정 사실은 **`[확인(내부)]`**, 웹 문서 및 Mixamo 카탈로그에서 확인한 사실은 **`[확인(웹)]`**, 도트 가독성과 파이프라인 효율을 위해 설계한 권장 수치·치수는 **`[추정]`**으로 구분하고 출처 주소를 명시한다.

---

## 0. 게임 코드 대조로 먼저 잡아야 할 동작·렌더 전제 4가지

동작을 고르기 전에 [art_dir.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/art_dir.js), [data.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/data.js), [game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js), [dungeon.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/dungeon.js), [render_anim.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/render_anim.py)를 대조해 확인한 핵심 전제이다.

1. **몬스터 공격 타격점은 모두 5번째 칸(`imp: 4`)이다 (`[확인(내부)]`):**
   * [art_dir.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/art_dir.js#L5)에서 주인공 기사는 `"imp": 3`(4번째 칸)이지만, **두 발 몬스터 11종 전부의 `atkA`·`atkB`는 `"imp": 4`(0부터 세어 5번째 칸, 전체 8장)**이다.
   * 현재 [render_anim.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/render_anim.py#L166-L170)에서 `atk8` 인자를 주면 기사 규격인 `pre 3장 + [imp] + post 4장`(`imp: 3`)으로 뽑힌다. 게임 코드는 고치지 않으므로, 몬스터 공격을 뽑을 때는 타격 정점 프레임이 **5번째 자리(인덱스 4)**에 오도록 프레임 번호 8개(예: `2,6,10,14,18,21,25,30`)를 직접 넘기거나 `pre 4장 + [imp] + post 3장` 간격으로 뽑아야 게임 판정 순간([game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js#L12485-L12487))과 칼끝·투척 순간이 정확히 맞물린다(`[추정]`).
2. **`down`(2장)은 죽은 시체가 아니라 '자세 붕괴 시 무릎 꿇고 헐떡임'이다 (`[확인(내부)]`):**
   * [game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js#L12488-L12491) 주석과 코드를 보면 `e.breakUntil > S.t`일 때 `down` 2장을 `0.18초` 간격으로 반복 재생하며 `붕괴: 무릎 꿇고 헐떡임`으로 쓰고, 맞으면서 버틸 때 `guard` 1장을 `0.16초` 동안 띄운다.
   * [data.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/data.js#L158-L164)에서 자세력(`poiseMax`)이 있는 종은 **`orc`(`24`), `skelSoldier`(`24`), `ogre`(`40`)** 세 종이며, 이 세 종에만 [art_dir.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/art_dir.js#L5)에 `"guard": {"n": 1, "ms": 140}` 칸이 들어 있다. 나머지 종도 `UNITS`에 `down` 칸은 모두 정의되어 있으므로 무릎 꿇고 숨 고르는 루프 동작에서 2장을 뽑아 넣는다.
3. **시트 공유 파생 종과 특수 역할 (`[확인(내부)]`):**
   * [art_dir.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/art_dir.js#L194-L202)에서 초원·고원 변종인 `raiderSpear`(투창 약탈자)는 `orcSpear` 시트를, `ashSlinger`(고원 투석꾼)는 `rockGob` 시트를, `stoneSpirit`(바위 정령)은 `ogre` 시트를 색상만 바꿔 그대로 쓴다.
   * `gobChief`는 1지역 5판 중간 보스(`wolf` 능력치 상속으로 **돌진 `charge` 보유** → [game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js#L12480)에서 돌진 예고 시 `atkB` 재생)이자, [dungeon.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/dungeon.js#L99-L112)의 `고블린 왕`·`고블린 투석 대장` 보스 외형을 겸하며 유일하게 `"rage": {"n": 6, "ms": 110}` 칸을 가진다.
   * `skeleton`은 들판 적이 아니라 소환 법사(`mage`)의 주력 소환수([game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js#L20127-L20153)) 및 스킬 `일제 내려치기`([game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js#L8249))에 쓰인다.
4. **칸 크기 분리 (`64px` 9종 vs `96px` 2종) (`[확인(내부)]`):**
   * `goblin`, `orc`, `orcSpear`, `rockGob`, `skeleton`, `skelSoldier`, `skelarcher`, `ghoul`, `bomber` 9종은 **`cell: 64, ax: 32, ay: 60`**이다.
   * `gobChief`, `ogre` 2종은 **`cell: 96, ax: 48, ay: 92`**(시트 세로 `480px`)인 큰 몬스터이다.

### 0-1. 11종 몬스터 게임 데이터 요약표 (`[확인(내부)]`)

| 유닛 ID (한글명) | 칸(`cell` / `ax,ay`) | 사거리(`range`) · 예고(`wind`) | 이동(`spd`) · 공속(`aspd`) | 몸집 · 자세력(`poiseMax`) | 고유 추가 칸 | 전투 역할 및 무기 특징 ([data.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/data.js), [연구노트 13](file:///Volumes/Workspace/게임작업/rpg/붉은물약/연구노트_13_몬스터_생김새_설정서_안티그라비티.md)) |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`goblin`** (고블린) | `64` (`32, 60`) | `1.0` · `0.35s` | `2.7` · `0.90` | `s` · `0` | 없음 (기본 11칸) | 빠른 공속으로 떼 지어 때리는 근접 졸개 (작은 곤봉/식칼) |
| **`gobChief`** (고블린 대장) | **`96` (`48, 92`)** | `1.2` · `0.30s` | `3.4` · `0.80` | `l` · `0` | **`rage` (6장)** | 돌진(`charge`→`atkB`) 보유 중간 보스·던전 보스 (청동 큰 도끼) |
| **`orc`** (오크 전사) | `64` (`32, 60`) | `1.25` · `0.45s` | `2.3` · `0.60` | `m` · **`24`** | **`guard` (1장)** | 방패로 버티며 묵직하게 내려치는 전열 중보병 (흑철 도끼+원형방패) |
| **`orcSpear`** (오크 투창병) | `64` (`32, 60`) | **`4.5`** · `0.70s` | `2.2` · `0.50` | `m` · `0` | 없음 (기본 11칸) | 먼 거리에서 투창(`javelin`)을 던지는 원거리 사수 (`raiderSpear` 원본) |
| **`ogre`** (오우거) | **`96` (`48, 92`)** | `1.7` · `0.80s` | `1.6` · `0.42` | `l` · **`40`** | **`guard` (1장)** | 성문 파괴(`gate: 2.25`)·높은 자세력의 거구 (`stoneSpirit` 원본, 대곤봉) |
| **`rockGob`** (투석 고블린) | `64` (`32, 60`) | **`4.0`** · `0.60s` | `2.0` · `0.50` | `s` · `0` | 없음 (기본 11칸) | 팔을 크게 휘둘러 돌을 던지는 원거리 졸개 (`ashSlinger` 원본, 짱돌) |
| **`skeleton`** (기본 해골) | `64` (`32, 60`) | `1.0` · `0.30s` | `3.85` · `0.95` | `m` · `0` | 없음 (기본 11칸) | 소환 법사의 빠른 백골 소환수 (녹슨 고대 청동검) |
| **`skelSoldier`** (해골 병사) | `64` (`32, 60`) | `1.2` · `0.45s` | `1.9` · `0.65` | `m` · **`24`** | **`guard` (1장)** | 북쪽 묘지 전열 수비병, 자세력 보유 (단창+청동 원형방패) |
| **`skelarcher`** (해골 궁수) | `64` (`32, 60`) | **`4.8`** · `0.85s` | `2.1` · `0.55` | `m` · `0` | 없음 (기본 11칸) | 뼈 화살(`boneArrow`)을 쏘는 북쪽 원거리 사수 (뿔활, 등 화살통 내장) |
| **`ghoul`** (구울) | `64` (`32, 60`) | `1.2` · `0.45s` | `3.2` · `0.65` | `m` · `0` | 없음 (기본 11칸) | 허리를 구부리고 빠르게 달려들어 할퀴고 무는 망자 (**맨손 손톱**) |
| **`bomber`** (폭탄 고블린) | `64` (`32, 60`) | `1.0` · `0.35s` | `2.5` · `0.90` | `s` · `0` | 없음 (기본 11칸) | 성문·적에게 달려가 불붙은 무쇠 폭탄을 내리꽂거나 던지는 자폭병 |

*(참고: 모든 종의 기본 11칸 장수는 `idle: 6`, `walk: 8`, `run: 8`, `atkA: 8 (imp:4)`, `atkB: 8 (imp:4)`, `die: 6`, `hitL: 1`, `hitM: 2`, `hitH: 2`, `down: 2`, `fly: 3`으로 동일하다.)*

---

## 1. Mixamo 동작 팩 현황과 몬스터 11종 동작 고르기 표

### 1-1. 'Zombie' · 'Mutant' · 'Orc' 계열 및 무장 팩 확인 결과 (`[확인(웹)]`)

Adobe Mixamo 공식 라이브러리(`https://www.mixamo.com/`)에서 세 계열과 무장 팩의 실제 구성을 확인한 결과는 다음과 같다.

1. **`Zombie` 계열 (`[확인(웹)]`):**
   * 단일 묶음 팩(Pack) 형태가 아니라 검색창에 `Zombie`를 입력하면 나오는 개별 모션캡처 클립군으로, 구울(`ghoul`)과 언데드(`skeleton` 계열)에 바로 쓸 수 있는 클립이 가장 많다.
   * **실제 존재 클립명:** `Zombie Idle`, `Zombie Agonizing`, `Zombie Scratch Idle`, `Zombie Walk`, `Zombie Running`, `Zombie Attack`(오른팔 크게 할퀴기), `Zombie Punching`(양팔 휘둘러 치기), `Zombie Neck Bite`(목 물어뜯기 돌진), `Zombie Biting`, `Zombie Headbutt`, `Zombie Reaction Hit`, `Zombie Dying`, `Zombie Death`, `Zombie Scream`, `Zombie Stand Up`, `Zombie Crawl`.
2. **`Mutant` 계열 (`[확인(웹)]`):**
   * Mixamo 기본 괴수 캐릭터인 `Mutant` 전용으로 캡처된 묵직한 거구 동작군으로, 상체를 넓게 쓰는 `ogre`, `gobChief`, `ghoul`에 최적이다.
   * **실제 존재 클립명:** `Mutant Breathing Idle`, `Mutant Idle`, `Mutant Flexing Muscles`, `Mutant Walking`, `Mutant Run`, `Mutant Swiping`(큰 팔 가로 후려치기), `Mutant Punch`(전방 강타), `Mutant Jumping Attack`(도약 내려찍기), `Mutant Roaring`(가슴 펴고 포효 — `gobChief`의 `rage` 최적), `Mutant Dying`.
3. **`Orc` 계열 및 대체 무장 팩 (`[확인(웹)]`):**
   * `Orc`라는 이름이 붙은 공식 클립은 **`Orc Idle`**, **`Orc Walk`** 정도뿐이며 별도의 `Orc Pack`은 존재하지 않는다.
   * 대신 오크·고블린·해골 병사의 무기 동작은 아래 4개 표준 무장 카테고리에서 가져온다.
     * **`Pro Sword and Shield Pack` (약 48~51종):** `Sword And Shield Idle`, `Sword And Shield Walk`, `Sword And Shield Run`, `Sword And Shield Slash`, `Sword And Shield Attack`, `Sword And Shield Block`(`guard`용), `Sword And Shield Impact`, `Sword And Shield Death`, `Sword And Shield Power Up`.
     * **`Pro Melee Axe Pack` / `Standing Melee` 계열 (약 40종 이상):** `Standing Melee Attack Downward`(정수리 내려찍기), `Standing Melee Attack Horizontal`(큰 가로베기), `Standing Melee Attack Backhand`, `Standing Melee Attack 360 High`, `Standing Melee Run Jump Attack`, `Standing Taunt Battlecry`, `Standing React Large From Front`, `Standing Death Backward 01`.
     * **`Pro Longbow Pack` (약 39종):** `Standing Idle 01`, `Standing Walk Forward`, `Standing Run Forward`, `Standing Draw Arrow`, `Standing Aim Recoil`, `Standing Aim Overdraw` — 이미 [archer/mixamo/motions](file:///Volumes/Workspace/게임작업/rpg/붉은물약/새그림판/3D/archer/mixamo/motions)에서 검증된 묶음이다(`[확인(내부)]`).
     * **투척(`Throw`) 계열:** Mixamo에는 `Spear` 전용 카테고리가 없으므로 투창·투석·폭탄 투척에는 **`Throw Object`**, **`Throw`**, **`Grenade Throw`**, **`Toss Grenade`**를 사용한다.

* **확인 출처 주소:**
  * Adobe Mixamo 공식 애니메이션 카탈로그: `https://www.mixamo.com/#/?page=1&type=Motion%2CMotionPack`
  * Adobe Help Center — Mixamo FAQ 및 사용 안내: `https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html`
  * Adobe Help Center — 커스텀 캐릭터 업로드 및 애니메이션 적용: `https://helpx.adobe.com/creative-cloud/help/mixamo-rigging-animation.html`

---

### 1-2. 전 종 공통 피격·붕괴·넉백 동작 (`hitL` · `hitM` · `hitH` · `down` · `fly`) 매핑표

피격·넉백 5칸은 무기 종류보다 체급·종족 인상이 중요하므로, **일반·무장형(고블린·오크·해골 사수/보병)**, **거구형(`ogre`, `gobChief`)**, **언데드 괴수형(`ghoul`, `skeleton`)** 세 묶음으로 통일하면 다운로드 수를 크게 줄이면서 타격 단계 차이가 뚜렷해진다(`[추정]` 매핑, 클립명은 `[확인(웹)]`).

| 게임 칸 (장수) | 게임 내 역할 (`[확인(내부)]`) | 일반·무장형 1순위 / 대체 1개<br>(`goblin`, `rockGob`, `bomber`, `orc`, `orcSpear`, `skelSoldier`, `skelarcher`) | 거구형 1순위 / 대체 1개<br>(`ogre`, `gobChief`) | 언데드·구울형 1순위 / 대체 1개<br>(`ghoul`, `skeleton`) | 프레임 추출 요령 (`[추정]`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`hitL`** (`1장`) | 약한 경직 (짧게 움찔) | **1순위:** `Hit Reaction`<br>**대체:** `Sword And Shield Impact` | **1순위:** `Hit Reaction`<br>**대체:** `Stomach Hit` | **1순위:** `Zombie Reaction Hit`<br>**대체:** `Hit Reaction` | `hitM`과 **같은 FBX 파일 공유**. 상체가 절반쯤 뒤로 젖혀진 단일 프레임 1장만 추출 |
| **`hitM`** (`2장`) | 중간 휘청 (`0.22s`) | **1순위:** `Hit Reaction`<br>**대체:** `Medium Hit To Head` | **1순위:** `Stomach Hit`<br>**대체:** `Hit Reaction` | **1순위:** `Zombie Reaction Hit`<br>**대체:** `Head Hit` | 1번째 장 = 최대 꺾임 정점, 2번째 장 = 60% 복귀 프레임 |
| **`hitH`** (`2장`) | 강한 꺾임 (`0.30s`) | **1순위:** `Standing React Large From Front`<br>**대체:** `Big Hit To Head` | **1순위:** `Standing React Large From Front`<br>**대체:** `Big Rib Hit` | **1순위:** `Big Hit To Head`<br>**대체:** `Standing React Large From Front` | 몸통과 고개가 크게 뒤로 꺾이는 정점 1장 + 비틀거리는 복귀 1장 |
| **`down`** (`2장`) | 자세 붕괴 무릎 꿇고 헐떡임 (`1.2s` 루프) | **1순위:** `Kneeling Idle`<br>**대체:** `Injured Idle` | **1순위:** `Kneeling Idle`<br>**대체:** `Defeated` | **1순위:** `Zombie Agonizing`<br>**대체:** `Kneeling Idle` | 한쪽 무릎을 꿇거나 상체를 숙여 숨을 몰아쉬는 최고·최저 호흡 2장 추출 |
| **`fly`** (`3장`) | 폭발·처치 넉백 (`공중 → 튕김 → 널브러짐`) | **1순위:** `Flying Back Death`<br>**대체:** `Sweep Fall` | **1순위:** `Flying Back Death`<br>**대체:** `Falling Back Death` | **1순위:** `Flying Back Death`<br>**대체:** `Sweep Fall` | 1장(뒤로 붕 뜸) → 2장(등이 바닥에 닿는 순간) → 3장(완전히 뻗음) |

*(참고: 루프 이동 동작인 `walk`·`run`을 Mixamo에서 받을 때는 반드시 오른쪽 옵션의 **`In Place` 체크박스를 켜고** 받아야 블렌더 원점 밖으로 도망가지 않는다 `[확인(웹)]`.)*

---

### 1-3. 몬스터 11종별 핵심 동작(`idle` · `walk` · `run` · `atkA` · `atkB` · `die` · `guard` · `rage`) 고르기 표

모든 영문 이름은 Mixamo 검색창에 그대로 복사해 넣으면 나오는 실제 클립 이름(`[확인(웹)]`)이며, 각 몬스터의 사거리·공속·특수기에 맞춘 배정은 `[추정]`이다.

#### ① 고블린 무리 4종 (`goblin`, `gobChief`, `rockGob`, `bomber`)

| 몬스터 | 게임 칸 (장수) | 1순위 Mixamo 동작 이름 (검색어 그대로) | 대체 1순위 Mixamo 동작 이름 | 선택 이유 및 도트 연출 포인트 (`[추정]`) |
| :--- | :--- | :--- | :--- | :--- |
| **`goblin`**<br>(고블린, 64칸)<br>근접 빠른 졸개 | `idle` (6) | `Orc Idle` | `Goblin` 검색 없으므로 `Zombie Idle` | 어깨를 움츠리고 좌우를 살피는 비열한 땅딸보 대기 자세 |
| | `walk` (8, In Place) | `Sneaking Forward` | `Orc Walk` | 무릎을 굽히고 살금살금 다가오는 굴 고블린 걸음걸이 |
| | `run` (8, In Place) | `Sword And Shield Run` | `Zombie Running` | 오른손 둔기/식칼을 낮게 쥐고 상체를 앞으로 숙여 돌격 |
| | `atkA` (8, `imp:4`) | `Sword And Shield Slash` | `Standing Melee Attack Downward` | 오른손 작은 곤봉/식칼을 대각선 아래로 재빠르게 내려침 |
| | `atkB` (8, `imp:4`) | `Sword And Shield Attack` | `Standing Melee Attack Horizontal` | 3타마다 섞이는 큰 가로 후려치기, 64칸 안에서 궤적이 잘 보임 |
| | `die` (6) | `Dying` | `Falling Back Death` | 뒤로 발라당 넘어지며 64칸 바닥에 눕는 깔끔한 사망 |
| **`gobChief`**<br>(고블린 대장, **96칸**)<br>중간·던전 보스 | `idle` (6) | `Mutant Breathing Idle` | `Orc Idle` | 가슴을 크게 부풀리며 숨 쉬어 일반 고블린과 지휘관 체급 분리 |
| | `walk` (8, In Place) | `Orc Walk` | `Mutant Walking` | 뿔 투구와 털망토가 좌우로 묵직하게 흔들리는 우두머리 보행 |
| | `run` (8, In Place) | `Mutant Run` | `Great Sword Run` | 묵직하지만 매섭게 달려드는 보스 추격 걸음 |
| | `atkA` (8, `imp:4`) | `Standing Melee Attack Downward` | `Great Sword Slash` | 청동 큰 도끼를 머리 위까지 치켜들었다가 정면으로 내려찍기 |
| | `atkB` (8, `imp:4`) | `Mutant Jumping Attack` | `Jump Attack` | **돌진(`charge`) 예고 겸 강타 칸.** 몸을 띄워 내려찍어 보스 위협감 극대화 |
| | **`rage` (6)** | **`Mutant Roaring`** | **`Standing Taunt Battlecry`** | 양팔을 벌리고 고개를 젖혀 포효하는 6장(광폭화·페이즈 전환 연출) |
| | `die` (6) | `Mutant Dying` | `Standing Death Backward 01` | 무릎부터 꺾이며 묵직하게 고꾸라지는 보스급 사망 |
| **`rockGob`**<br>(투석 고블린, 64칸)<br>사거리 4.0 투석 | `idle` (6) | `Orc Idle` | `Standing Idle` | 손에 짱돌을 쥐고 거리를 재는 낮은 자세 (`ashSlinger` 공용) |
| | `walk` (8, In Place) | `Crouched Walking` | `Orc Walk` | 몸을 낮추고 눈치를 보며 사거리를 맞추는 사수 걸음 |
| | `run` (8, In Place) | `Run Forward` | `Sword And Shield Run` | 돌주머니를 차고 재빨리 자리를 옮기는 달리기 |
| | `atkA` (8, `imp:4`) | `Throw Object` | `Throw` | 오른팔을 머리 뒤로 크게 젖혔다가(`0~3칸`) 5번째 칸(`imp:4`)에 돌 투척 |
| | `atkB` (8, `imp:4`) | `Grenade Throw` | `Baseball Pitching` | 전방으로 몸통 전체를 비틀며 더 세게 던지는 강투석 변주 |
| | `die` (6) | `Falling Back Death` | `Dying` | 체력이 낮은 원거리 병종답게 맞고 뒤로 경쾌하게 쓰러짐 |
| **`bomber`**<br>(폭탄 고블린, 64칸)<br>성문 자폭·폭탄병 | `idle` (6) | `Zombie Scratch Idle` | `Orc Idle` | 폭탄을 쥔 채 불안하게 몸을 떨며 눈치를 보는 광기 어린 대기 |
| | `walk` (8, In Place) | `Injured Walk` | `Sneaking Forward` | 무거운 무쇠 폭탄 때문에 절뚝이며 다가오는 개성 있는 걸음 |
| | `run` (8, In Place) | `Zombie Running` | `Mutant Run` | 성문을 향해 팔을 내저으며 미친 듯이 달려드는 자폭 돌진 |
| | `atkA` (8, `imp:4`) | `Toss Grenade` | `Throw` | 언더핸드/앞손으로 성문·적 발밑에 폭탄을 쑤셔 넣듯 던짐 |
| | `atkB` (8, `imp:4`) | `Mutant Jumping Attack` | `Standing Melee Attack Downward` | 폭탄을 머리 위로 들어 몸째로 내려찍는 자폭 강타 |
| | `die` (6) | `Flying Back Death` | `Sweep Fall` | 자폭·피격 시 폭풍에 휩쓸리듯 크게 나뒹구는 사망 |

#### ② 오크·오우거 군단 3종 (`orc`, `orcSpear`, `ogre`)

| 몬스터 | 게임 칸 (장수) | 1순위 Mixamo 동작 이름 (검색어 그대로) | 대체 1순위 Mixamo 동작 이름 | 선택 이유 및 도트 연출 포인트 (`[추정]`) |
| :--- | :--- | :--- | :--- | :--- |
| **`orc`**<br>(오크 전사, 64칸)<br>자세력 24 중보병 | `idle` (6) | `Sword And Shield Idle` | `Orc Idle` | 도끼와 원형 방패를 든 전열 보병의 빈틈없는 전투 대기 |
| | `walk` (8, In Place) | `Orc Walk` | `Sword And Shield Walk` | 어깨를 으스대며 걸어오는 오크 특유의 묵직한 보행 |
| | `run` (8, In Place) | `Sword And Shield Run` | `Great Sword Run` | 방패를 앞에 세우고 거리를 좁히는 돌격 |
| | `atkA` (8, `imp:4`) | `Standing Melee Attack Downward` | `Sword And Shield Slash` | 흑철 외날 도끼로 정수리를 쪼개는 묵직한 종베기 |
| | `atkB` (8, `imp:4`) | `Standing Melee Attack Horizontal` | `Sword And Shield Attack` | 옆구리까지 크게 후려치는 광역 인상의 횡베기 |
| | **`guard` (1)** | **`Sword And Shield Block`** | **`Great Sword Blocking`** | 왼팔 원형 방패와 오른손 도끼를 가슴 앞에 교차해 버티는 정점 1장 |
| | `die` (6) | `Sword And Shield Death` | `Standing Death Backward 01` | 방패를 떨구며 무겁게 쓰러지는 전사 사망 |
| **`orcSpear`**<br>(오크 투창병, 64칸)<br>사거리 4.5 투창 | `idle` (6) | `Orc Idle` | `Standing Idle Combat` | 투창을 오른손에 비스듬히 쥐고 표적을 노리는 대기 (`raiderSpear` 공용) |
| | `walk` (8, In Place) | `Orc Walk` | `Walk Fight Forward` | 상체를 세우고 사거리를 유지하며 전진하는 보행 |
| | `run` (8, In Place) | `Run Forward` | `Sword And Shield Run` | 창자루를 옆구리에 끼고 뛰는 자연스러운 이동 |
| | `atkA` (8, `imp:4`) | `Throw Object` | `Grenade Throw` | 오른팔을 어깨 뒤로 길게 당겨 창끝을 겨눈 뒤(`0~3칸`) `imp:4`에 투창 발사 |
| | `atkB` (8, `imp:4`) | `Throw` | `Standing Melee Attack Horizontal` | 한 발 크게 내디디며 전신 탄력으로 꽂아 던지는 강투창 |
| | `die` (6) | `Falling Back Death` | `Dying` | 뒤로 크게 넘어지며 창을 놓치는 사망 |
| **`ogre`**<br>(오우거, **96칸**)<br>자세력 40 공성 거구 | `idle` (6) | `Mutant Breathing Idle` | `Mutant Idle` | 거대한 배와 어깨가 들썩이는 압도적 괴수 호흡 (`stoneSpirit` 공용) |
| | `walk` (8, In Place) | `Mutant Walking` | `Orc Walk` | 땅이 울릴 듯 좌우 체중 이동이 큰 거구 전용 보행 |
| | `run` (8, In Place) | `Mutant Run` | `Great Sword Run` | 상체를 숙이고 황소처럼 밀고 들어오는 중량감 있는 질주 |
| | `atkA` (8, `imp:4`) | `Mutant Punch` | `Standing Melee Attack Downward` | 통나무 대곤봉을 위에서 아래로 꽂아 성문과 땅을 부수는 강타 |
| | `atkB` (8, `imp:4`) | `Mutant Swiping` | `Standing Melee Attack Horizontal` | 긴 팔과 대곤봉으로 전방 반원을 쓸어버리는 거대 후려치기 |
| | **`guard` (1)** | **`Great Sword Blocking`** | **`Sword And Shield Block`** | 두꺼운 왼팔뚝과 대곤봉 자루를 몸 앞에 가로막아 충격을 버티는 1장 |
| | `die` (6) | `Mutant Dying` | `Falling Forward Death` | 거구가 앞으로(또는 옆뒤로) 산 무너지듯 무너져 내리는 사망 |

#### ③ 북쪽 언데드 군단 4종 (`skeleton`, `skelSoldier`, `skelarcher`, `ghoul`)

| 몬스터 | 게임 칸 (장수) | 1순위 Mixamo 동작 이름 (검색어 그대로) | 대체 1순위 Mixamo 동작 이름 | 선택 이유 및 도트 연출 포인트 (`[추정]`) |
| :--- | :--- | :--- | :--- | :--- |
| **`skeleton`**<br>(기본 해골, 64칸)<br>소환 법사 소환수 | `idle` (6) | `Zombie Idle` | `Sword And Shield Idle` | 뼈마디가 살짝 흔들리는 언데드 특유의 어수선한 대기 |
| | `walk` (8, In Place) | `Zombie Walk` | `Sword And Shield Walk` | 약간 삐걱거리며 걸어가는 해골 보행 |
| | `run` (8, In Place) | `Sword And Shield Run` | `Zombie Running` | 게임 내 이속(`3.85`)이 매우 빠르므로 시원하게 달려가 적을 무는 추격 |
| | `atkA` (8, `imp:4`) | `Sword And Shield Slash` | `Zombie Attack` | 청동 외날검으로 날카롭게 베어 내리는 기본 평타 및 `일제 내려치기` |
| | `atkB` (8, `imp:4`) | `Standing Melee Attack Downward` | `Sword And Shield Attack` | 두개골이 들릴 만큼 크게 찍어 내리는 강공격 |
| | `die` (6) | `Zombie Dying` | `Falling Back Death` | 실이 끊어진 꼭두각시처럼 무너져 내리는 백골 해체 느낌 |
| **`skelSoldier`**<br>(해골 병사, 64칸)<br>자세력 24 방패·단창 | `idle` (6) | `Sword And Shield Idle` | `Zombie Idle` | 투구·원형방패·단창을 갖춘 고대 묘지 정규 수비병 자세 |
| | `walk` (8, In Place) | `Sword And Shield Walk` | `Zombie Walk` | 방패를 들고 절도 있으면서도 묵직하게 전진(`spd: 1.9`) |
| | `run` (8, In Place) | `Sword And Shield Run` | `Run Forward` | 대열을 유지하며 방패를 앞세워 달려오는 추격 |
| | `atkA` (8, `imp:4`) | `Sword And Shield Attack` | `Sword And Shield Slash` | 오른팔을 앞으로 길게 뻗어 단창 끝으로 찌르는 직선 타격 |
| | `atkB` (8, `imp:4`) | `Standing Melee Attack Downward` | `Standing Melee Attack Horizontal` | 방패 너머로 단창을 크게 내려찍는 변주 타격 |
| | **`guard` (1)** | **`Sword And Shield Block`** | **`Sword And Shield Impact`** | 청동 원형 방패를 정면으로 바짝 세워 막아내는 1장 |
| | `die` (6) | `Sword And Shield Death` | `Zombie Death` | 무장을 걸친 채 뒤로 꺾여 쓰러지는 병사 사망 |
| **`skelarcher`**<br>(해골 궁수, 64칸)<br>사거리 4.8 활 사수 | `idle` (6) | `Standing Idle 01` | `Zombie Idle` | `Pro Longbow Pack` 기본 활 대기 자세 (`archer`와 동일 규격 검증됨) |
| | `walk` (8, In Place) | `Standing Walk Forward` | `Walking` | 왼손 활이 몸을 뚫지 않고 안정적으로 유지되는 궁수 보행 |
| | `run` (8, In Place) | `Standing Run Forward` | `Running` | 활을 쥔 채 달리는 궁수 전용 질주 |
| | `atkA` (8, `imp:4`) | `Standing Draw Arrow` | `Standing Aim Recoil` | 등 화살통에서 뽑아 시위를 당겼다 놓는 정석 활 사격 (`imp:4` 최대 당김/발사) |
| | `atkB` (8, `imp:4`) | `Standing Aim Overdraw` | `Standing Aim Recoil` | 예고 시간(`0.85s`)에 어울리게 시위를 끝까지 팽팽히 당겨 쏘는 강사격 |
| | `die` (6) | `Standing Death Backward 01` | `Dying` | 활을 쥔 채 뒤로 쓰러지는 궁수 사망 |
| **`ghoul`**<br>(구울, 64칸)<br>맨손 손톱 식인 망자 | `idle` (6) | `Zombie Agonizing` | `Zombie Idle` | 허리를 깊게 구부리고 양손 손톱을 늘어뜨린 기괴한 시체 대기 |
| | `walk` (8, In Place) | `Zombie Walk` | `Crouched Walking` | 다리를 끌며 비틀비틀 다가오는 정통 언데드 걸음 |
| | `run` (8, In Place) | `Zombie Running` | `Mutant Run` | 북쪽 범람 척후(`spd: 3.2`)답게 상체를 낮추고 미친 듯이 덮치는 질주 |
| | `atkA` (8, `imp:4`) | `Zombie Attack` | `Mutant Swiping` | 긴 검은 손톱으로 크게 할퀴어 찢는 주력 공격 |
| | `atkB` (8, `imp:4`) | `Zombie Neck Bite` | `Zombie Punching` | 앞으로 덮치며 물어뜯거나 양손으로 내려찍는 식인 망자 특수 변주 |
| | `die` (6) | `Zombie Dying` | `Zombie Death` | 경련하듯 꼬꾸라지며 바닥에 엎어지는 망자 사망 |

---

## 2. Mixamo 다운로드 체크리스트 및 동작 공유 규칙

### 2-1. "한 번만 받아도 되는지 vs 캐릭터마다 받아야 하는지" 검증 결과

Mixamo 공식 리타게팅 구조(`[확인(웹)]`)와 우리 프로젝트의 [render_anim.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/render_anim.py#L23-L31) 코드 및 기존 직업 FBX 4종 블렌더 실측(`[확인(내부)]`)을 결합한 정확한 결론은 다음과 같다.

1. **캐릭터마다 반드시 따로 받아야 하는 파일 (`With Skin` 11개 — 필수):**
   * Mixamo 자동 리거에 `새그림판/3D/<유닛>/mixamo/<유닛>_for_mixamo.fbx`를 올려 관절 점(턱·손목·팔꿈치·무릎·사타구니)을 찍고, **각 몬스터의 `idle` 1순위 동작을 `Skin: With Skin`, `Format: FBX Binary`, `30 fps`로 내려받아 `idle_skin.fbx`로 저장하는 작업은 11종마다 1번씩 반드시 해야 한다**(`[확인(웹)]`, 출처: `https://helpx.adobe.com/creative-cloud/help/mixamo-rigging-animation.html`). 이 파일이 그 몬스터의 스킨 웨이트와 `idle` 애니메이션을 동시에 담는다.
2. **나머지 동작(`Without Skin`) 공유 가능 조건 — `T-포즈 7종`과 `A-포즈 4종`을 분리해 공유한다:**
   * Mixamo에서 `Without Skin`으로 받은 FBX는 뼈 이름(`mixamorig:*`)이 모두 같지만, **다운로드 당시 화면에 띄워 둔 캐릭터의 초기 팔 각도(Rest Pose) 기준 상대 회전값**이 저장된다(`[확인(웹)]`).
   * [render_anim.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/render_anim.py#L27)는 별도 리타게팅 애드온 없이 `rig.animation_data.action = act`로 회전값을 직접 덮어씌운다. 실제로 기존 파일로 측정해 보니 A-포즈 모델(`knight`)에 T-포즈 모델(`berserker`)의 `slash.fbx`를 그대로 꽂으면 양팔 각도가 `33°~41°` 어긋난다(`[확인(내부)]`).
   * 현재 완성된 몬스터 11종 메쉬([_몬스터11_3면.png](file:///Volumes/Workspace/게임작업/rpg/붉은물약/새그림판/3D/_몬스터11_3면.png) 및 각 FBX 가로 폭 실측 `[확인(내부)]`)는 두 그룹으로 나뉜다.
     * **그룹 T (수평 T-포즈 7종):** `gobChief`, `orcSpear`, `rockGob`, `skeleton`, `skelSoldier`, `skelarcher`, `bomber` (양팔 수평 전개, 가로 폭 `1.43~1.64 m`).
     * **그룹 A (차렷 / 낮은 A-포즈 4종):** `goblin`, `orc`, `ogre`, `ghoul` (양팔이 허벅지 옆으로 내려옴, 가로 폭 `1.21~1.34 m`).
   * **실전 절약 원칙 (`[추정]`):**
     * **그룹 T 7종끼리**는 같은 동작을 **딱 한 번만**(`skeleton`이나 해당 대표 캐릭터가 화면에 떠 있을 때 `Without Skin`으로) 받아서 같이 써도 어깨 각도가 어긋나지 않는다. 특히 `skelarcher`의 활 동작·이동·피격·사망은 이미 받아 둔 [archer/mixamo/motions](file:///Volumes/Workspace/게임작업/rpg/붉은물약/새그림판/3D/archer/mixamo/motions) 파일들을 그대로 복사해 쓰면 된다!
     * **그룹 A 4종끼리**도 같은 동작을 공유할 수 있다. 단, 근육과 배가 두꺼운 **`orc`·`ogre`**는 Mixamo 오른쪽 슬라이더에서 **`Character Arm-Space`를 `+15 ~ +25`**로 벌려 받아야 팔이 몸통에 파묻히지 않으므로, `orc`에서 받아 `ogre`와 공유하고 마른 체형인 `goblin`·`ghoul`끼리 묶는 것이 가장 깔끔하다.

---

### 2-2. 파일 이름 및 폴더 저장 규칙

기존 [render_class.sh](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/render_class.sh#L6-L9)와 100% 호환되면서 다운로드 폴더에서 섞이지 않는 규칙이다.

1. **다운로드할 때 임시 저장 이름:** 브라우저 다운로드 폴더에서는 몬스터나 그룹 접두어를 붙여 **`<몬스터>_<칸이름>.fbx`** (예: `goblin_idle.fbx`, `goblin_walk.fbx`, `goblin_atkA.fbx`) 또는 공용 파일은 **`sharedT_<칸이름>.fbx` / `sharedA_<칸이름>.fbx`**로 저장한다.
2. **작업 폴더 배치 경로 ([render_class.sh](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/render_class.sh) 규격):**
   * `With Skin` 대기 파일: `새그림판/3D/<유닛>/mixamo/idle_skin.fbx` (`<유닛>_idle.fbx`를 이 이름으로 배치)
   * `Without Skin` 동작 파일: `새그림판/3D/<유닛>/mixamo/motions/<칸이름>.fbx` (`walk.fbx`, `run.fbx`, `atkA.fbx`, `atkB.fbx`, `die.fbx`, `hitM.fbx`, `hitH.fbx`, `down.fbx`, `fly.fbx`, 추가 칸 `guard.fbx` / `rage.fbx`)
   * **`hitL`은 별도 파일을 받지 않고** `render_class.sh` 호출 문자열에서 `hitL:hitM:8:0`(또는 중간 프레임 1장 지정)으로 `hitM.fbx`를 그대로 가리킨다.
   * 공용 파일은 `새그림판/3D/_shared_motions/`에 한 번만 넣어 두고 각 몬스터 `motions/` 폴더로 `ln -sf`(심볼릭 링크) 또는 `cp`로 연결한다.

---

### 2-3. 형이 Mixamo에서 받을 때 쓰는 실전 체크리스트 표

* **다운로드 공통 설정:** `Format = FBX Binary(.fbx)` · `Frames per Second = 30` · `Keyframe Reduction = none`
* **`idle` 줄만 `Skin = With Skin`**, 나머지 모든 줄은 **`Skin = Without Skin`**
* **`walk`, `run`, `down` 줄은 반드시 `In Place` 체크** (`atkA/B`, `die`, `fly`, `hit*`, `guard`, `rage`는 기본값 유지 또는 제자리 동작 사용)

#### [표 2-A] 공용으로 한 번만 받아서 여러 몬스터에 복사해 쓰는 파일 묶음 (총 15개 다운로드)

| 저장할 공용 파일 이름 | Mixamo에서 띄울 대표 캐릭터 | 검색할 Mixamo 동작 이름 (`Without Skin`) | 옵션 체크 | 이 파일 하나를 같이 쓰는 몬스터 목록 |
| :--- | :--- | :--- | :---: | :--- |
| `sharedT_hitM.fbx` | `skeleton` (그룹 T) | `Hit Reaction` | 기본 | `rockGob`, `bomber`, `orcSpear`, `skelSoldier`, `skelarcher`, `gobChief` (`hitL`·`hitM` 겸용 — *이미 있는 `archer/mixamo/motions/hit_reaction.fbx` 재사용 가능!*) |
| `sharedT_hitH.fbx` | `skeleton` (그룹 T) | `Standing React Large From Front` | 기본 | 그룹 T 7종 전체 (`skeleton`, `skelSoldier`, `skelarcher`, `rockGob`, `bomber`, `orcSpear`, `gobChief`) |
| `sharedT_down.fbx` | `skeleton` (그룹 T) | `Kneeling Idle` | `In Place` | 그룹 T 중 6종 (`gobChief`, `orcSpear`, `rockGob`, `skelSoldier`, `skelarcher`, `bomber`) |
| `sharedT_fly.fbx` | `skeleton` (그룹 T) | `Flying Back Death` | 기본 | 그룹 T 7종 전체 (`bomber`는 `die.fbx`로도 겸용) |
| `sharedT_throwA.fbx` | `orcSpear` (그룹 T) | `Throw Object` | 기본 | `orcSpear`(`atkA`), `rockGob`(`atkA`) |
| `sharedT_throwB.fbx` | `orcSpear` (그룹 T) | `Grenade Throw` | 기본 | `orcSpear`(`atkB`), `rockGob`(`atkB`) |
| `sharedT_slashDown.fbx` | `gobChief` (그룹 T) | `Standing Melee Attack Downward` | 기본 | `gobChief`(`atkA`), `skeleton`(`atkB`), `skelSoldier`(`atkB`) |
| `sharedT_orcWalk.fbx` | `gobChief` (그룹 T) | `Orc Walk` | `In Place` | `gobChief`(`walk`), `orcSpear`(`walk`) |
| `sharedA_hitM.fbx` | `orc` (그룹 A, `Arm-Space +20`) | `Hit Reaction` | 기본 | `goblin`, `orc`, `ogre` (`hitL`·`hitM` 겸용) |
| `sharedA_hitH.fbx` | `orc` (그룹 A, `Arm-Space +20`) | `Standing React Large From Front` | 기본 | `goblin`, `orc`, `ogre`, `ghoul` |
| `sharedA_down.fbx` | `orc` (그룹 A, `Arm-Space +20`) | `Kneeling Idle` | `In Place` | `goblin`, `orc`, `ogre` |
| `sharedA_fly.fbx` | `orc` (그룹 A, `Arm-Space +20`) | `Flying Back Death` | 기본 | `goblin`, `orc`, `ogre`, `ghoul` |
| `sharedA_zHit.fbx` | `ghoul` (그룹 A) | `Zombie Reaction Hit` | 기본 | `ghoul`(`hitL`·`hitM` 겸용) |
| `sharedA_ssRun.fbx` | `orc` (그룹 A, `Arm-Space +15`) | `Sword And Shield Run` | `In Place` | `goblin`(`run`), `orc`(`run`) |
| `sharedA_zRun.fbx` | `ghoul` (그룹 A) | `Zombie Running` | `In Place` | `ghoul`(`run`) |

#### [표 2-B] 몬스터별 개별 다운로드 체크리스트 (스킨 11개 + 전용 동작 38개 — 기존 보유분 제외 시 **실제 클릭 약 43개**)

아래 표에서 **`[공용 …]`** 표시 칸은 위 `[표 2-A]` 파일을 연결하면 되고, **`[기존 재사용]`** 표시 칸은 이미 프로젝트(`archer`·`berserker` 폴더)에 받아 둔 파일을 복사하면 되어 새로 받을 필요가 없다.

| 몬스터 (포즈 그룹) | 받을 파일 이름 (`motions/` 배치명) | 스킨 옵션 | Mixamo 검색어 및 조달 구분 (`[ ]`는 재사용) |
| :--- | :--- | :---: | :--- |
| **1. `goblin`**<br>(그룹 A) | `goblin_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Orc Idle`** (`goblin_for_mixamo.fbx` 업로드 후 다운로드) |
| | `goblin_walk.fbx` → `walk.fbx` | `Without Skin` | **`Sneaking Forward`** (`In Place` 체크) |
| | `goblin_run.fbx` → `run.fbx` | — | `[공용 sharedA_ssRun.fbx 연결]` |
| | `goblin_atkA.fbx` → `atkA.fbx` | `Without Skin` | **`Sword And Shield Slash`** |
| | `goblin_atkB.fbx` → `atkB.fbx` | `Without Skin` | **`Sword And Shield Attack`** |
| | `goblin_die.fbx` → `die.fbx` | `Without Skin` | **`Dying`** |
| | `hitM` / `hitH` / `down` / `fly` | — | `[공용 sharedA_hitM / hitH / down / fly 연결]` (`hitL`은 `hitM` 공유) |
| **2. `gobChief`**<br>(그룹 T, 96칸) | `gobChief_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Mutant Breathing Idle`** (`gobChief_for_mixamo.fbx` 업로드) |
| | `gobChief_walk.fbx` → `walk.fbx` | — | `[공용 sharedT_orcWalk.fbx 연결]` |
| | `gobChief_run.fbx` → `run.fbx` | `Without Skin` | **`Mutant Run`** (`In Place` 체크) |
| | `gobChief_atkA.fbx` → `atkA.fbx` | — | `[공용 sharedT_slashDown.fbx 연결]` |
| | `gobChief_atkB.fbx` → `atkB.fbx` | `Without Skin` | **`Mutant Jumping Attack`** *(또는 `[기존 berserker/motions/jump_attack.fbx 재사용]`)* |
| | **`gobChief_rage.fbx` → `rage.fbx`** | `Without Skin` | **`Mutant Roaring`** (대장 전용 광폭화 6장) |
| | `gobChief_die.fbx` → `die.fbx` | `Without Skin` | **`Mutant Dying`** |
| | `hitM` / `hitH` / `down` / `fly` | — | `[공용 sharedT_hitM / hitH / down / fly 연결]` |
| **3. `orc`**<br>(그룹 A, `Arm-Space +20`) | `orc_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Sword And Shield Idle`** (`orc_for_mixamo.fbx` 업로드, `Arm-Space +20`) |
| | `orc_walk.fbx` → `walk.fbx` | `Without Skin` | **`Orc Walk`** (`In Place` 체크, `Arm-Space +20`) |
| | `orc_run.fbx` → `run.fbx` | — | `[공용 sharedA_ssRun.fbx 연결]` |
| | `orc_atkA.fbx` → `atkA.fbx` | `Without Skin` | **`Standing Melee Attack Downward`** (`Arm-Space +20`) |
| | `orc_atkB.fbx` → `atkB.fbx` | `Without Skin` | **`Standing Melee Attack Horizontal`** (`Arm-Space +20`) |
| | **`orc_guard.fbx` → `guard.fbx`** | `Without Skin` | **`Sword And Shield Block`** (`Arm-Space +20`) |
| | `orc_die.fbx` → `die.fbx` | `Without Skin` | **`Sword And Shield Death`** |
| | `hitM` / `hitH` / `down` / `fly` | — | `[공용 sharedA_hitM / hitH / down / fly 연결]` |
| **4. `orcSpear`**<br>(그룹 T) | `orcSpear_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Orc Idle`** (`orcSpear_for_mixamo.fbx` 업로드) |
| | `orcSpear_walk.fbx` → `walk.fbx` | — | `[공용 sharedT_orcWalk.fbx 연결]` |
| | `orcSpear_run.fbx` → `run.fbx` | — | `[기존 archer/mixamo/motions/running.fbx 재사용]` |
| | `orcSpear_atkA.fbx` → `atkA.fbx` | — | `[공용 sharedT_throwA.fbx 연결]` |
| | `orcSpear_atkB.fbx` → `atkB.fbx` | — | `[공용 sharedT_throwB.fbx 연결]` |
| | `orcSpear_die.fbx` → `die.fbx` | — | `[기존 archer/mixamo/motions/dying.fbx 재사용]` |
| | `hitM` / `hitH` / `down` / `fly` | — | `[공용 sharedT_hitM / hitH / down / fly 연결]` |
| **5. `ogre`**<br>(그룹 A, 96칸, `Arm-Space +25`) | `ogre_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Mutant Breathing Idle`** (`ogre_for_mixamo.fbx` 업로드, `Arm-Space +25`) |
| | `ogre_walk.fbx` → `walk.fbx` | `Without Skin` | **`Mutant Walking`** (`In Place` 체크, `Arm-Space +25`) |
| | `ogre_run.fbx` → `run.fbx` | `Without Skin` | **`Mutant Run`** (`In Place` 체크, `Arm-Space +25`) |
| | `ogre_atkA.fbx` → `atkA.fbx` | `Without Skin` | **`Mutant Punch`** (`Arm-Space +25`) |
| | `ogre_atkB.fbx` → `atkB.fbx` | `Without Skin` | **`Mutant Swiping`** (`Arm-Space +25`) |
| | **`ogre_guard.fbx` → `guard.fbx`** | `Without Skin` | **`Great Sword Blocking`** (`Arm-Space +25`) |
| | `ogre_die.fbx` → `die.fbx` | `Without Skin` | **`Mutant Dying`** |
| | `hitM` / `hitH` / `down` / `fly` | — | `[공용 sharedA_hitM / hitH / down / fly 연결]` |
| **6. `rockGob`**<br>(그룹 T) | `rockGob_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Orc Idle`** (`rockGob_for_mixamo.fbx` 업로드) |
| | `rockGob_walk.fbx` → `walk.fbx` | `Without Skin` | **`Crouched Walking`** (`In Place` 체크) |
| | `rockGob_run.fbx` → `run.fbx` | — | `[기존 archer/mixamo/motions/running.fbx 재사용]` |
| | `rockGob_atkA.fbx` → `atkA.fbx` | — | `[공용 sharedT_throwA.fbx 연결]` |
| | `rockGob_atkB.fbx` → `atkB.fbx` | — | `[공용 sharedT_throwB.fbx 연결]` |
| | `rockGob_die.fbx` → `die.fbx` | — | `[기존 berserker/mixamo/motions/death.fbx 재사용]` |
| | `hitM` / `hitH` / `down` / `fly` | — | `[공용 sharedT_hitM / hitH / down / fly 연결]` |
| **7. `skeleton`**<br>(그룹 T) | `skeleton_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Zombie Idle`** (`skeleton_for_mixamo.fbx` 업로드) |
| | `skeleton_walk.fbx` → `walk.fbx` | `Without Skin` | **`Zombie Walk`** (`In Place` 체크) |
| | `skeleton_run.fbx` → `run.fbx` | — | `[기존 berserker/mixamo/motions/run.fbx 재사용]` |
| | `skeleton_atkA.fbx` → `atkA.fbx` | — | `[기존 dual/mixamo/motions/slash.fbx 재사용]` (`Sword And Shield Slash`) |
| | `skeleton_atkB.fbx` → `atkB.fbx` | — | `[공용 sharedT_slashDown.fbx 연결]` |
| | `skeleton_die.fbx` → `die.fbx` | `Without Skin` | **`Zombie Dying`** |
| | `skeleton_down.fbx` → `down.fbx` | `Without Skin` | **`Zombie Agonizing`** (`In Place` 체크 — `ghoul` 제외 T그룹 언데드용) |
| | `hitM` / `hitH` / `fly` | — | `[공용 sharedT_hitM / hitH / fly 연결]` |
| **8. `skelSoldier`**<br>(그룹 T) | `skelSoldier_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Sword And Shield Idle`** (`skelSoldier_for_mixamo.fbx` 업로드) |
| | `skelSoldier_walk.fbx` → `walk.fbx` | — | `[기존 dual/mixamo/motions/walk.fbx 재사용]` |
| | `skelSoldier_run.fbx` → `run.fbx` | — | `[기존 dual/mixamo/motions/run.fbx 재사용]` |
| | `skelSoldier_atkA.fbx` → `atkA.fbx` | — | `[기존 dual/mixamo/motions/attack.fbx 재사용]` (`Sword And Shield Attack`) |
| | `skelSoldier_atkB.fbx` → `atkB.fbx` | — | `[공용 sharedT_slashDown.fbx 연결]` |
| | **`skelSoldier_guard.fbx` → `guard.fbx`** | `Without Skin` | **`Sword And Shield Block`** |
| | `skelSoldier_die.fbx` → `die.fbx` | — | `[기존 dual/mixamo/motions/death.fbx 재사용]` |
| | `hitM` / `hitH` / `down` / `fly` | — | `[공용 sharedT_hitM / hitH / down / fly 연결]` |
| **9. `skelarcher`**<br>(그룹 T) | `skelarcher_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Standing Idle 01`** (`skelarcher_for_mixamo.fbx` 업로드, `Pro Longbow`) |
| | `walk` / `run` / `atkA` / `atkB` / `die` / `hitM` | — | **`[기존 archer/mixamo/motions/ 파일 6종 100% 그대로 복사 재사용!]`** (`walking`, `running`, `standing_draw_arrow`, `standing_aim_recoil`, `dying`, `hit_reaction`) |
| | `hitH` / `down` / `fly` | — | `[공용 sharedT_hitH / down / fly 연결]` *(새로 받을 동작은 `idle_skin.fbx` 딱 1개뿐!)* |
| **10. `ghoul`**<br>(그룹 A) | `ghoul_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Zombie Agonizing`** (`ghoul_for_mixamo.fbx` 업로드; `down`도 이 파일 2장으로 겸용 가능) |
| | `ghoul_walk.fbx` → `walk.fbx` | `Without Skin` | **`Zombie Walk`** (`In Place` 체크) |
| | `ghoul_run.fbx` → `run.fbx` | — | `[공용 sharedA_zRun.fbx 연결]` |
| | `ghoul_atkA.fbx` → `atkA.fbx` | `Without Skin` | **`Zombie Attack`** |
| | `ghoul_atkB.fbx` → `atkB.fbx` | `Without Skin` | **`Zombie Neck Bite`** |
| | `ghoul_die.fbx` → `die.fbx` | `Without Skin` | **`Zombie Dying`** |
| | `hitM` / `hitH` / `fly` | — | `[공용 sharedA_zHit / sharedA_hitH / sharedA_fly 연결]` |
| **11. `bomber`**<br>(그룹 T) | `bomber_idle.fbx` → `idle_skin.fbx` | **`With Skin`** | **`Zombie Scratch Idle`** (`bomber_for_mixamo.fbx` 업로드) |
| | `bomber_walk.fbx` → `walk.fbx` | `Without Skin` | **`Injured Walk`** (`In Place` 체크) |
| | `bomber_run.fbx` → `run.fbx` | `Without Skin` | **`Zombie Running`** (`In Place` 체크) |
| | `bomber_atkA.fbx` → `atkA.fbx` | `Without Skin` | **`Toss Grenade`** |
| | `bomber_atkB.fbx` → `atkB.fbx` | — | `[기존 berserker/mixamo/motions/jump_attack.fbx 재사용]` |
| | `bomber_die.fbx` → `die.fbx` | — | `[공용 sharedT_fly.fbx 연결]` (`Flying Back Death`) |
| | `hitM` / `hitH` / `down` / `fly` | — | `[공용 sharedT_hitM / hitH / down / fly 연결]` |

---

## 3. 몬스터 11종 렌더 설정표 및 `gear.py` 무기 도형 치수

### 3-1. 정면 각도(`FRONT`) · 크기(`ORTHO`) · 신체 비율(`HEAD` / `LEG`) 산출 근거

1. **`FRONT`(정면 보정 각도) 실측 결과 (`[확인(내부)]`):**
   * 11종 `${U}_for_mixamo.fbx` 메쉬의 어깨 좌우 주축(PCA)을 블렌더에서 직접 측정한 결과, `goblin`(`+0.1°`), `gobChief`(`0.0°`), `orc`(`+0.1°`), `orcSpear`(`0.0°`), `ogre`(`+0.1°`), `rockGob`(`0.0°`), `skeleton`(`+0.1°`), `skelSoldier`(`-0.8°`), `skelarcher`(`+2.5°`, 등 화살통 비대칭 영향), `ghoul`(`+0.2°`), `bomber`(`+0.1°`)로 **11종 모두 완벽히 `-Y` 정면을 보고 있다.** 따라서 기본값은 **전 종 `FRONT = 0`**이다.
2. **`ORTHO`(직교 카메라 배율) 계산 원리 — 반비례 주의 (`[확인(내부)]` + `[추정]`):**
   * [prep_mixamo.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/prep_mixamo.py#L45)는 작은 고블린이든 거대한 오우거든 모두 키를 `1.80 m`로 정규화해 내보낸다.
   * 블렌더 직교 카메라의 `ORTHO`(`ortho_scale`)는 카메라가 비추는 세로 월드 폭(m)이므로, **`ORTHO` 숫자를 키울수록 캐릭터가 작게 찍히고, `ORTHO` 숫자를 줄일수록 캐릭터가 크게 찍힌다** (`픽셀 키 ≈ 칸크기 × 투영키 / ORTHO`).
   * 기사 기준값인 **`ORTHO = 1.95`**(`CELL = 64`)일 때 서 있는 키는 약 **`49 px`**([새그림판/3D/시트SD2/knight_idle.png](file:///Volumes/Workspace/게임작업/rpg/붉은물약/새그림판/3D/시트SD2/knight_idle.png) 실측 `49px`)이다.
   * 따라서 기사보다 작은 고블린류(`37~40px`)는 `ORTHO`를 **`2.40~2.45`로 높여** 작게 찍고, 기사보다 떡대가 큰 오크(`50~52px`)는 **`1.85`로 낮춰** 크게 찍는다.
   * **96칸 큰 몬스터(`gobChief`, `ogre`) 주의점:** `CELL = 96`(렌더 해상도 `384×384` → `4×4` 평균 `96×96`)에서는 칸 자체가 64칸의 `1.5배`이므로, 같은 `ORTHO = 1.95`만 넣어도 픽셀 키가 `49 × 1.5 ≈ 73 px`가 된다! 기존 게임 시트 실측치([game/art/px/dir/gobChief_idle.png](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/art/px/dir/gobChief_idle.png) `64px`, [ogre_idle.png](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/art/px/dir/ogre_idle.png) `70px`)에 맞추려면 96칸 기준 **`gobChief`는 `ORTHO = 2.25`(약 `63px`)**, **`ogre`는 `ORTHO = 1.95`(약 `72px`)**가 최적이다.
3. **`HEAD` / `LEG` 비율 조절 (`[확인(내부)]` + `[추정]`):**
   * 7등신 원형에서 출발한 기사는 `HEAD = 1.8, LEG = 0.85`를 썼지만, 이미 완성된 몬스터 3D 모델([_몬스터11_3면.png](file:///Volumes/Workspace/게임작업/rpg/붉은물약/새그림판/3D/_몬스터11_3면.png)) 중 **고블린 4종은 이미 머리와 귀가 큰 3.5~4등신**이고 **오우거는 머리가 작아야 거구 느낌이 산다.** 여기에 `HEAD = 1.8`을 그대로 주면 고블린 귀가 칸 밖으로 잘리고 오우거가 아기 체형이 되므로 종별 원형 등신대에 맞춰 차등 적용한다.

---

### 3-2. 몬스터 11종 렌더 설정표 (`[추정]` 권장값, 기사 `ORTHO=1.95` 기준)

| 유닛 ID | 칸 규격<br>(`CELL` / 렌더해상도) | `FRONT`<br>(정면°) | **`ORTHO`**<br>(카메라 폭) | 예상 대기 키<br>(기존 시트 실측) | `HEAD`<br>(머리 배율) | `LEG`<br>(허벅지 배율) | `BR`<br>(밝기) | 무기 부착 여부 및 `GEARSET` 이름 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`goblin`** | `64` (`256px`) | `0` | **`2.45`** | `38 px` (`45px`) | **`1.20`** | `0.90` | `1.15` | **필요 (`GEAR=1`)** · `goblin` (작은 곤봉) |
| **`gobChief`** | **`96` (`384px`)** | `0` | **`2.25`** | **`63 px`** (`64px`) | **`1.15`** | `0.90` | `1.20` | **필요 (`GEAR=1`)** · `gobChief` (청동 큰 도끼) |
| **`orc`** | `64` (`256px`) | `0` | **`1.85`** | `51 px` (`48px`) | **`1.30`** | `0.88` | `1.15` | **필요 (`GEAR=1`)** · `orc` (흑철 도끼 + 원형방패) |
| **`orcSpear`** | `64` (`256px`) | `0` | **`1.95`** | `49 px` (`50px`) | **`1.30`** | `0.88` | `1.15` | **필요 (`GEAR=1`)** · `orcSpear` (투창 — 윗여백 확보) |
| **`ogre`** | **`96` (`384px`)** | `0` | **`1.95`** | **`72 px`** (`70px`) | **`1.08`** | `0.88` | `1.10` | **필요 (`GEAR=1`)** · `ogre` (철테 통나무 대곤봉) |
| **`rockGob`** | `64` (`256px`) | `0` | **`2.45`** | `38 px` (`44px`) | **`1.20`** | `0.90` | `1.15` | **필요 (`GEAR=1`)** · `rockGob` (투석용 짱돌) |
| **`skeleton`** | `64` (`256px`) | `0` | **`2.10`** | `45 px` (`45px`) | **`1.50`** | `0.85` | `1.00` | **필요 (`GEAR=1`)** · `skeleton` (녹슨 청동검, 뼈가 밝아 `BR=1.0`) |
| **`skelSoldier`** | `64` (`256px`) | `0` | **`1.95`** | `49 px` (`49px`) | **`1.45`** | `0.85` | `1.25` | **필요 (`GEAR=1`)** · `skelSoldier` (단창 + 청동 원형방패, 텍스처 어두워 `BR=1.25`) |
| **`skelarcher`** | `64` (`256px`) | `0` | **`2.10`** | `46 px` (`50px`) | **`1.45`** | `0.85` | `1.10` | **필요 (`GEAR=1`)** · `skelarcher` (뿔활, 등 화살통은 모델에 이미 있음) |
| **`ghoul`** | `64` (`256px`) | `0` | **`2.15`** | `43 px` (`43px`) | **`1.35`** | `0.88` | `1.05` | **불필요 (`GEAR=0`)** · 모델 손끝에 긴 손톱 조형 완료 |
| **`bomber`** | `64` (`256px`) | `0` | **`2.40`** | `39 px` (`46px`) | **`1.20`** | `0.90` | `1.15` | **필요 (`GEAR=1`)** · `bomber` (불붙은 둥근 무쇠 폭탄) |

> **96칸 큰 몬스터(`gobChief`, `ogre`) 시트 생성 시 도구 체크 포인트 (`[확인(내부)]`):**
> 현재 [render_anim.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/render_anim.py#L131)는 `256×256` 고정, [to64.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/to64.py#L46)는 `64×64` 고정이다. 96칸 시트(`ay = 92`)를 뽑을 때는 렌더 해상도를 `384×384`(`CELL * 4`), 카메라 수직 이동량을 `ORTHO * 0.40`(발끝이 `y = 90~92`에 안착), 축소 격자를 `(96, 4, 96, 4, 3)`으로 열면 `build_dir8.py`가 자동으로 `cell: 96, ax: 48, ay: 92`로 인식한다.

---

### 3-3. `gear.py` 기존 도형 주의점 및 추가할 몬스터 무기 도형 치수

1. **기존 `gear.py`를 몬스터에 그대로 쓰면 안 되는 이유 (`[확인(내부)]`):**
   * [gear.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/gear.py#L39)의 기존 `shield()`는 앞면 색이 **`wood = (0.62, 0.10, 0.13, 1)`인 선명한 진홍색**이고, `sword()`와 `axe()`는 주인공 전용인 **밝은 은회색 강철(`0.80, 0.84, 0.88`)**이다. 그대로 붙이면 적에게 빨강·은회색 판금색 금지 규칙([연구노트 13](file:///Volumes/Workspace/게임작업/rpg/붉은물약/연구노트_13_몬스터_생김새_설정서_안티그라비티.md#L152-L153))과 정면 충돌한다.
2. **64px / 96px 도트용 몬스터 무기 추가 치수표 (`[추정]`, `gear.py` 로컬 좌표계: 원점 `(0,0,0)` = 그립 중심, 길이 축 `+Z`, 날 앞쪽 `+X`):**

| 도형 함수명 | 사용 몬스터 (`scale`) | 전체 치수 (길이 × 폭 × 두께) | 부위별 세부 치수 (`cx, cy, cz` / `sx, sy, sz` m) | 정점 색 RGB (빨강·은회색 배제 팔레트) |
| :--- | :--- | :--- | :--- | :--- |
| **`club()`**<br>(철테 곤봉) | `ogre` (`1.25`)<br>`goblin` (`0.68`) | 길이 **`0.97 m`**<br>머리 폭 **`0.22 m`**<br>징 포함 `0.34 m` | • 손잡이: `(0,0,0.07)` / `0.07×0.07×0.24`<br>• 중간몸통: `(0,0,0.34)` / `0.13×0.13×0.32`<br>• 곤봉머리: `(0,0,0.70)` / `0.22×0.22×0.44`<br>• 무쇠철테: `(0,0,0.74)` / `0.25×0.25×0.07`<br>• 앞뒤대못: `(0,0,0.74)` / `0.34×0.07×0.07` | • 가죽손잡이 `(0.28, 0.20, 0.15)`<br>• 참나무 `(0.46, 0.32, 0.19)`<br>• 흑철테·징 `(0.24, 0.25, 0.27)` |
| **`monster_axe()`**<br>(외날 초퍼 도끼) | `orc` (`0.90`)<br>`gobChief` (`1.15`) | 길이 **`0.84 m`**<br>날 폭 **`0.30 m`**<br>날 두께 `0.06 m` | • 나무자루: `(0,0,0.32)` / `0.065×0.065×0.84`<br>• 도끼몸체: `(0.13,0,0.58)` / `0.24×0.06×0.32`<br>• 앞날명부: `(0.24,0,0.58)` / `0.06×0.04×0.34`<br>• 뒤통수턱: `(-0.07,0,0.60)` / `0.10×0.06×0.14` | • 탄나무 `(0.38, 0.25, 0.15)`<br>• 흑철·고동청동 `(0.42, 0.39, 0.34)`<br>• 날끝 황동명부 `(0.66, 0.58, 0.44)` |
| **`spear()`**<br>(창·투창 겸용) | `orcSpear` (`1.00`)<br>`skelSoldier` (`0.88`) | 총길이 **`1.62 m`**<br>자루 굵기 **`0.055 m`**<br>창날 폭 `0.15 m` | *(중심 그립: 뒤 `-0.55m` ~ 앞 `+1.07m`)*<br>• 창자루: `(0,0,0.12)` / `0.055×0.055×1.34`<br>• 목매듭: `(0,0,0.78)` / `0.08×0.08×0.08`<br>• 창날하단: `(0,0,0.89)` / `0.15×0.05×0.18`<br>• 창날끝단: `(0,0,1.02)` / `0.08×0.04×0.12` | • 자루 `(0.46, 0.32, 0.19)`<br>• 가죽매듭 `(0.26, 0.19, 0.14)`<br>• 황토철·뼈창날 `(0.70, 0.66, 0.55)` |
| **`horn_bow()`**<br>(어두운 뿔활) | `skelarcher` (`0.95`) | 높이 **`1.30 m`**<br>앞 휨 `0.16 m`<br>시위 굵기 `0.022 m` | • 상하활대: 기존 `bow()` 곡선(`±0.65m`, `0.055×0.05×0.13` 12조각) 동일<br>• 손잡이: `(0,0,0)` / `0.07×0.06×0.16`<br>• 시위줄: `(0.16,0,0)` / **`0.022×0.022×1.30`** (끊김 방지 보강) | • 어두운 뿔색 `(0.32, 0.25, 0.20)`<br>• 뼈 손잡이 `(0.74, 0.70, 0.58)`<br>• 바랜 삼줄 `(0.78, 0.76, 0.68)` |
| **`bomb()`**<br>(무쇠 폭탄+불꽃) | `bomber` (`1.00`) | 구체 지름 **`0.44 m`**<br>전체 높이 `0.59 m` | • 무쇠구체: 중심 `(0,0,0.18)`, `icosphere(sub=2, r=0.22)`<br>• 황동마개: `(0,0,0.39)` / `0.10×0.10×0.07`<br>• 심지줄: `(0.03,0,0.46)` / `0.04×0.04×0.10`<br>• 주황불꽃: `(0.05,0,0.53)` / `0.13×0.13×0.13`<br>• 노란불꽃핵: `(0.05,0,0.55)` / `0.08×0.08×0.08` | • 무쇠구체 `(0.18, 0.20, 0.23)`<br>• 황동마개 `(0.58, 0.45, 0.24)`<br>• **호박주황 `(0.95, 0.55, 0.16)`**<br>• **밝은노랑 `(1.00, 0.86, 0.36)`** *(빨강 금지)* |
| **`rock()`**<br>(투석용 짱돌) | `rockGob` (`1.00`) | 가로 **`0.36 m`**<br>세로 `0.28 m` | • 각진 바위: 중심 `(0,0,0.10)`, `icosphere(sub=1, r=0.16)` 정점에 `(1.15, 0.95, 0.88)` 비대칭 배율 적용 | • 밝은 황회색 바위 `(0.66, 0.63, 0.55)` *(64px에서 `4×4 px` 이상 선명히 보임)* |
| **`buckler()`**<br>(무적색 원형방패) | `orc` (`0.95`)<br>`skelSoldier` (`1.00`) | 지름 **`0.54 m`**<br>두께 `0.06 m` | • 8각 테두리판: 지름 `0.54`, 두께 `0.06`, `y=0.0`<br>• 안쪽 나무/청동판: 지름 `0.44`, 두께 `0.06`, `y=0.02`<br>• 중앙 황동징: `(0,0.06,0)` / `0.12×0.06×0.12` | • 청동녹 테두리 `(0.30, 0.38, 0.34)`<br>• 고동나무 판재 `(0.36, 0.25, 0.17)`<br>• 탁한 황동징 `(0.70, 0.56, 0.28)` |
| **`rust_sword()`**<br>(녹슨 청동검) | `skeleton` (`0.95`) | 길이 **`0.72 m`**<br>칼날 폭 `0.16 m` | • 기존 `sword()`와 손잡이·칼날 치수 동일하되 가드 폭만 `0.22 m`로 축소 | • 녹슨 고대 청동날 `(0.54, 0.58, 0.50)`<br>• 어두운 뼈·가죽자루 `(0.34, 0.28, 0.22)` |

* **`GEARSETS` 딕셔너리 등록 규격 (`gear.py` 부착 뼈·위치·회전각):**
  ```python
  'goblin':      [('club',        'RightHand',   (0, 0.07, 0.02),    (-90, 0, 0), 0.68)],
  'gobChief':    [('monster_axe', 'RightHand',   (0, 0.08, 0.02),    (-90, 0, 0), 1.15)],
  'orc':         [('monster_axe', 'RightHand',   (0, 0.08, 0.02),    (-90, 0, 0), 0.90),
                  ('buckler',     'LeftForeArm', (0, 0.14, 0.06),    (0, 0, 0),   0.95)],
  'orcSpear':    [('spear',       'RightHand',   (0, 0.06, 0.00),    (-90, 0, 0), 1.00)],
  'ogre':        [('club',        'RightHand',   (0, 0.09, 0.02),    (-90, 0, 0), 1.25)],
  'rockGob':     [('rock',        'RightHand',   (0, 0.08, 0.04),    (0, 0, 0),   1.00)],
  'skeleton':    [('rust_sword',  'RightHand',   (0, 0.07, 0.02),    (-90, 0, 0), 0.95)],
  'skelSoldier': [('spear',       'RightHand',   (0, 0.07, 0.00),    (-90, 0, 0), 0.88),
                  ('buckler',     'LeftForeArm', (0, 0.13, 0.05),    (0, 0, 0),   1.00)],
  'skelarcher':  [('horn_bow',    'LeftHand',    (0, 0.08, 0.00),    (90, 0, 90), 0.95)],
  'bomber':      [('bomb',        'RightHand',   (0.05, 0.12, 0.04), (0, 0, 0),   1.00)],
  # ghoul은 GEAR=0 환경변수로 실행하여 무기 미부착
  ```

---

## 4. 적에게 빨강 금지 규칙 — 모델에 남은 빨간 부분을 `TEX`로 바꾸는 방법

### 4-1. 11종 3D 모델 텍스처(`2048×2048` Base Color) 적색 전수 실측 진단 (`[확인(내부)]`)

블렌더로 11종의 `${U}_for_mixamo.fbx` 내장 `Image_0` 텍스처(`2048×2048`)를 읽어 UV 좌표와 3D 정점 높이(`z_rel = 0.00~1.00`)를 대조한 결과, **아래 4종에 금지된 빨간색·다홍색 부위가 실제로 남아 있음**을 확인했다.

| 진단 구분 | 몬스터 | 검출 적색 픽셀 수 (평균 sRGB) | 3D 높이(`z_rel`) 및 눈으로 확인한 실제 부위 ([_몬스터11_3면.png](file:///Volumes/Workspace/게임작업/rpg/붉은물약/새그림판/3D/_몬스터11_3면.png)) | 목표 대체 색 (`[추정]`, [연구노트 13](file:///Volumes/Workspace/게임작업/rpg/붉은물약/연구노트_13_몬스터_생김새_설정서_안티그라비티.md) 기준) |
| :---: | :--- | :--- | :--- | :--- |
| **교체 필수<br>(4종)** | **`goblin`** | 진홍 `15,317 px` `(188, 65, 43)`<br>주홍 `9,438 px` `(160, 87, 43)` | `z = 0.61~0.96` → **새빨간 두 눈 + 큰 귀 안쪽 선홍빛 내피 + 가슴 빨간 유두 2점** | • 밝은 눈 → **호박 노랑(`#E6B422`)**<br>• 귀 내피·유두 → **어두운 이끼 갈색(`#5B5E30`)** |
| | **`bomber`** | 진홍 `2,083 px` `(189, 90, 52)` | `z = 0.83~0.84` → **새빨간 두 눈 + 귀 안쪽 붉은기** | • 밝은 눈 → **호박 노랑(`#E6B422`)**<br>• 귀 내피 → **어두운 이끼 갈색(`#5B5E30`)** |
| | **`ghoul`** | 진홍 `3,053 px` `(201, 140, 111)`<br>다홍 `98,953 px` `(184, 132, 101)` | `z = 0.34~0.54` → **허리천을 묶은 선명한 주홍~빨간 띠와 앞매듭** | • 허리끈 전체 → **바랜 남보라 수의색(`#494566`)** |
| | **`skeleton`** | 진홍 `2,452 px` `(184, 138, 120)` | `z = 0.90~1.00`(및 정강이 일부) → **이마 한가운데 빨간 물방울 문양**과 붉은 녹 얼룩 | • 이마 문양·얼룩 → **무덤 상아뼈색(`#C8C0AE`)** 또는 **영혼 청록(`#53EEE0`)** |
| **정상 통과<br>(7종)** | `gobChief`, `ogre`, `skelSoldier`, `orcSpear`, `orc`, `rockGob`, `skelarcher` | 진홍 `0 px` *(단 `orc` 갈기·`skelarcher` 가죽끈에 어두운 밤갈색 소량)* | 눈이 이미 청록(`gobChief`)·노랑(`ogre`, `rockGob`)·빈 안와(`skel*`)이고 옷은 황토·갈색 가죽이라 적색 충돌 없음 | 교체 불필요 (그대로 렌더) |

---

### 4-2. 렌더 때 `TEX` 환경변수로 빨간 부분만 안전하게 갈아 끼우는 절차

[render_anim.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/render_anim.py#L116-L118)에는 이미 **`TEX` 환경변수가 지정되면 FBX 내장 텍스처 대신 외부 PNG를 불러와 `Closest` 보간으로 입히는 기능**이 구현되어 있다(`[확인(내부)]`). 따라서 3D 모델을 다시 만들거나 수동 페인팅할 필요 없이 아래 2단계로 끝낸다.

#### 1단계: 갈색 가죽은 보존하고 빨간 부위만 바꾸는 `tex_nored.png` 자동 생성 원리 (`[추정]`)
* **가죽 갈색 보호 조건식:** 갈색·황토색(`Hue 24°~45°`)은 초록(`G`)이 파랑(`B`)보다 충분히 크다(`(G - B) >= 0.50 * (R - B)`). 반면 금지 대상인 진홍·선홍색(`Hue 340°~20°`)은 `R > 0.22`, `R - G > 0.14`이면서 `(G - B) < 0.50 * (R - B)`(구울의 다홍 허리끈은 `< 0.70 * (R - B)`) 조건으로 가죽 손상 없이 정확히 분리된다.
* **4종 일괄 생성 명령어 (렌더 전 1회만 실행):**
  ```zsh
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-expr "
  import bpy, numpy as np
  base = '/Volumes/Workspace/게임작업/rpg/붉은물약/새그림판/3D'
  for u in ('goblin', 'bomber', 'ghoul', 'skeleton'):
      bpy.ops.wm.read_factory_settings(use_empty=True)
      bpy.ops.import_scene.fbx(filepath=f'{base}/{u}/mixamo/{u}_for_mixamo.fbx')
      me = next(o for o in bpy.context.scene.objects if o.type == 'MESH').data
      im = next(n.image for mt in me.materials if mt and mt.use_nodes for n in mt.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
      W, H = im.size
      px = np.array(im.pixels[:], dtype=np.float32).reshape(H, W, 4)   # 선형 색공간
      r, g, b = px[..., 0], px[..., 1], px[..., 2]
      k = 0.72 if u == 'ghoul' else 0.50
      red = (r > 0.05) & (r > g * 1.65) & ((g - b) < k * (r - b))
      if u in ('goblin', 'bomber'):
          eye = red & (r > 0.28)                        # 밝은 빨간 눈 -> 호박 노랑
          skin = red & ~eye                             # 붉은 귀 안쪽·유두 -> 어두운 이끼 갈색
          px[eye, 0], px[eye, 1], px[eye, 2] = r[eye] * 1.05, r[eye] * 0.62, b[eye] * 0.15
          px[skin, 0], px[skin, 1], px[skin, 2] = r[skin] * 0.36, r[skin] * 0.42, b[skin] * 0.30
      elif u == 'ghoul':                                # 다홍 허리끈 -> 바랜 남보라 수의색
          px[red, 0], px[red, 1], px[red, 2] = g[red] * 0.55, g[red] * 0.52, r[red] * 0.75
      elif u == 'skeleton':                             # 이마 빨간 문양·녹 -> 상아 뼈색
          px[red, 0], px[red, 1], px[red, 2] = r[red] * 0.85, r[red] * 0.78, r[red] * 0.62
      im.pixels[:] = px.ravel()
      im.filepath_raw = f'{base}/{u}/tex_nored.png'; im.file_format = 'PNG'; im.save()
      print('SAVED_TEX', u, int(red.sum()))
  "
  ```

#### 2단계: 렌더 시 `TEX` 전달 및 팔레트 2차 차단
1. **렌더 실행 예시 (`goblin`):** `render_class.sh`는 부모 셸의 환경변수를 자식 블렌더 프로세스로 그대로 물려주므로, 앞에 `TEX=...`와 표 3-2의 수치를 붙여 실행한다.
   ```zsh
   TEX=새그림판/3D/goblin/tex_nored.png HEAD=1.20 LEG=0.90 ORTHO=2.45 BR=1.15 \
   도구/render_class.sh goblin 0 \
   "idle:-:6:1 walk:walk:8:1 run:run:8:1 atkA:atkA:2,6,10,14,18,21,25,30:0 atkB:atkB:2,6,10,14,18,21,25,30:0 die:die:6:0 hitL:hitM:10:0 hitM:hitM:2:0 hitH:hitH:2:0 down:down:2:1 fly:fly:3:0"
   ```
2. **시트 축소(`to64.py`) 2차 안전망 (`[확인(내부)]` + `[추정]`):**
   * [to64.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/to64.py#L54-L59)는 팔레트 안에 `R > B + 25`인 색이 하나라도 섞이면 테두리를 어두운 붉은색 외곽선으로 칠한다.
   * 위 `tex_nored.png`를 쓰면 진홍색이 원천 제거되지만, 더욱 확실히 묶으려면 [연구노트 13](file:///Volumes/Workspace/게임작업/rpg/붉은물약/연구노트_13_몬스터_생김새_설정서_안티그라비티.md#L155)의 설계대로 종족별 마스터 팔레트 PNG(빨강 0색, 24~28색)를 `PAL=새그림판/기준/pal_goblin.png`처럼 넘겨 같은 종족(`goblin`·`rockGob`·`bomber`·`gobChief`)의 피부색 통일과 적색 차단을 동시에 달성한다.

---

## 5. 참고 자료 및 출처 주소 요약

1. **프로젝트 내부 확인 자료 (`[확인(내부)]`):**
   * 유닛별 시트 규격·장수·타격점(`imp: 4`)·파생 종 공유: [game/js/art_dir.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/art_dir.js)
   * 몬스터 전투 수치·사거리·자세력(`poiseMax`)·공성 역할: [game/js/data.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/data.js), [game/js/dungeon.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/dungeon.js)
   * `guard`·`down`(무릎 꿇기)·`fly`·`charge`(`atkB`) 실제 재생 분기 및 소환 해골 호출: [game/js/game.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/game.js)
   * 완성된 두 발 몬스터 11종 3D 모델 및 FBX: [새그림판/3D/_몬스터11_3면.png](file:///Volumes/Workspace/게임작업/rpg/붉은물약/새그림판/3D/_몬스터11_3면.png), `새그림판/3D/<유닛>/<유닛>_tex.glb`, `새그림판/3D/<유닛>/mixamo/<유닛>_for_mixamo.fbx`
   * 3D 렌더·무기 부착·시트화 도구: [도구/render_class.sh](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/render_class.sh), [도구/blender/render_anim.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/render_anim.py), [도구/blender/gear.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/gear.py), [도구/blender/prep_mixamo.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/prep_mixamo.py), [도구/blender/to64.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/blender/to64.py)
   * 선행 기준 문서: [연구노트_13_몬스터_생김새_설정서_안티그라비티.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/연구노트_13_몬스터_생김새_설정서_안티그라비티.md), [연구노트_25_3D도트_실전세팅_안티그라비티.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/연구노트_25_3D도트_실전세팅_안티그라비티.md), [연구노트_26_네발몬스터3D_안티그라비티.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/연구노트_26_네발몬스터3D_안티그라비티.md)
2. **웹 확인 출처 (`[확인(웹)]`):**
   * Adobe Mixamo 공식 모션 라이브러리 (`Zombie`, `Mutant`, `Orc`, `Pro Sword and Shield Pack`, `Pro Melee Axe Pack`, `Pro Longbow Pack`, `Throw` 계열 클립명 및 `Character Arm-Space`·`In Place`·`Without Skin` 옵션): `https://www.mixamo.com/`
   * Adobe Help Center — *Mixamo FAQ* (무료 상업 이용 범위 및 계정 조건): `https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html`
   * Adobe Help Center — *Upload and rig 3D characters with Mixamo* (`With Skin` 1회 기준 스킨 및 `Without Skin` 애니메이션 적용 절차): `https://helpx.adobe.com/creative-cloud/help/mixamo-rigging-animation.html`
