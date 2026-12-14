## 요약
1. '붉은 물약'의 상점 소개는 쿨타임 없는 물약 연타 전투, 붉은샘 우물과 99,999점 산더미 공용 창고, 4방위 성문 수성전의 삼중 순환을 전면에 내세워 한국어·영어 한 줄 소개(각 3안)·짧은 설명(한 300자·영 500자 및 스팀 300자 압축본)·긴 설명(특징 6개 글머리)으로 정리했다.
2. 영문 제목은 동명 게임·스튜디오 혼동이 있는 단독 일반명사를 피하고, 스팀·itch.io·미국 특허청(USPTO) 제9류·제41류 검색 충돌이 없는 `Red Potion: Crimson Well`(1순위), `Redflask Keep`(2순위), `Chug & Cleave`(3순위) 3개 후보를 검증했다(확인 및 추정).
3. 스크린샷 8장(16:9 가로 6장 + 휴대폰 세로·가로 실기 2장)과 GIF 3개는 시험판 개발자 창(`🛠`, `F9` / `#dev`)의 그림 전환·레벨·창고 6만 점·배율 범람 단추만으로 즉시 재현해 촬영할 수 있도록 단계별 조작법을 수록했다.
4. itch.io 웹 데모는 파일 1,000개·추출 500MB 제한을 통과하도록 `도구/build_web.py`로 묶어 올리고(원본 `game/` 폴더는 약 2,166개 파일로 제한 초과), `Mobile friendly` 활성화·`RP1:` 저장 백업 안내·국내 심의 면제를 위한 `No payments` 설정을 지켜야 한다(확인).
5. 스팀 상점은 $100 등록비와 신규 계정 대기 기간(21~30일)·검수 병목을 감안해 조기 개설하며, 개편된 고해상도 캡슐 규격(`920×430`, `1232×706` 등)과 상위 20개 태그(`Action RPG`, `Base Building`, `Tower Defense` 등)로 2027년 6월 넥스트 페스트 전까지 찜하기를 모은다(확인 및 전략 제안).

---

# '붉은 물약' itch.io 웹 데모 · 스팀 상점 페이지 준비 자료 (안티그라비티, 2026-12-02)

- **기준 내부 문서**: [기획서_v1_Claude.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/기획서_v1_Claude.md), [아이디어노트_31_종합_Claude.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/아이디어노트_31_종합_Claude.md), [연구노트_29_시장조사_픽셀액션RPG_안티그라비티.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/연구노트_29_시장조사_픽셀액션RPG_안티그라비티.md), [설계_첫15분길잡이_40분데모_안티그라비티.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/설계_첫15분길잡이_40분데모_안티그라비티.md), [v1.20_변경내역.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/v1.20_변경내역.md), [v1.22_변경내역.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/v1.22_변경내역.md), [v1.24_변경내역.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/v1.24_변경내역.md), [v1.26_변경내역.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/v1.26_변경내역.md), [v1.28_변경내역.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/v1.28_변경내역.md), [v1.29_변경내역.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/v1.29_변경내역.md), 시험판 개발자 창 [dev.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/작업_Claude_v130_3D그림/game/js/dev.js) 및 [v1.30_변경내역.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/작업_Claude_v130_3D그림/game/v1.30_변경내역.md).
- **사실·추정 구분 및 작성 원칙**:
  - **[확인]**: itch.io 공식 창작자 문서, Valve Steamworks 공식 문서, 대한민국 법령, 공개 상점·상표 데이터베이스 검색 결과, 프로젝트 내부 구현 수치에서 직접 확인한 사실이다.
  - **[추정]**: 검색 노출도 평가, 상표 심사 식별력 전망, 태그 배치 효과, 마케팅 전환 전략에 관한 분석 의견이다.
  - 다른 게임의 고유 이름·문구·그림은 일절 차용하지 않았으며, 스팀 상점 기술 규정에 맞춰 소개 문구 내 타 게임 언급과 외부 링크를 모두 배제했다. 웹 조회 기준일은 **2026년 12월 2일**이다.

---

## 1. 상점 소개 문구 초안 (한국어 · 영어)

### 1-1. 한 줄 소개 (Tagline · itch.io Short text / SNS 공유 문구 — 한·영 각 3안)

| 구분 | 초점 | 한국어 문안 (평서문) | 영문 문안 (English Tagline) |
|---|---|---|---|
| **1안** | **물약 연타 손맛** | 쿨타임 없는 붉은 물약 연타로 적진 한복판을 버텨 내는 싱글 쿼터뷰 픽셀 액션 RPG다. | A singleplayer isometric pixel action RPG where cooldown-free potion chugging lets you stand your ground against overwhelming hordes. |
| **2안** | **우물 · 산더미 창고 · 수성** | 붉은샘 우물에서 물약 산더미를 길어 올리고 4방위 성문을 지켜 내는 거점 수성 도트 액션 RPG다. | Pump mountains of potions from the Crimson Well, supply your guild, and defend four castle gates in a retro pixel action RPG. |
| **3안** | **무과금 싱글 압축 성장** | 과금도 파티 눈치도 없이 홀로 물약을 들이켜며 장비 강화와 공성전을 즐기는 클래식 싱글 액션 RPG다. | Classic loot, high-stakes smithing, and massive gate sieges—distilled into a pure singleplayer RPG fueled by endless red potions. |

---

### 1-2. 짧은 설명 (Short Description — 한 300자 기준 / 영 500자 기준 + 스팀 입력란용 300자 압축본)

- **작성 기준 [확인]**: 스팀 상점의 `Short Description` 입력란은 서식·줄바꿈·외부 링크·시점 의존 문구("지금 출시" 등)를 허용하지 않는 평문 전용이며, 글자 수 카운터 기준 **최대 300자(300 characters)** 상한이 적용된다(출처: https://partner.steamgames.com/doc/store/editing , 2026-12-02 조회). 아래에는 요청 규격인 **한국어 300자 이내 본안**과 **영어 500자 이내 본안**(itch.io 상단 요약·프레스킷용)을 제시하고, 스팀 영문 편집기에 바로 붙여넣을 수 있는 **영어 300자 이내 압축본**을 함께 수록했다.

#### ① 한국어 짧은 설명 (300자 기준 — 공백 포함 266자 / 공백 제외 201자)
> 사방의 마물 둥지가 생명의 원천인 붉은샘을 노린다. 구르기 대신 쿨타임 없는 붉은 물약을 연속으로 들이켜며 적진 한복판에서 검과 세 줄기 화살, 소환 군단을 휘두른다. 마을 우물에서 밤낮으로 길어 올린 물약을 99,999점 산더미 창고에 쌓아 두고, 모험가 길드원들과 나눠 마시며 4방위 성문으로 쏟아지는 대군을 막아 낸다. 파괴 위험을 감수하는 대장간 장비 강화와 미로 던전 보스 토벌까지, 사냥·거점 생산·수성전을 과금 없이 하나로 압축한 싱글 쿼터뷰 픽셀 액션 RPG다.

#### ② 영어 짧은 설명 — 500자 기준 본안 (itch.io 상단 · 보도자료용 — 공백 포함 486 characters)
> Monster nests across the basin are surging toward one prize: your keep's Crimson Well. Stand your ground in a singleplayer isometric pixel action RPG where cooldown-free potion chugging fuels relentless melee, rapid arrow volleys, and summoned legions. Upgrade the village well to pump thousands of flasks into a towering 99,999-point shared depot, supply your adventurer guild, risk high-stakes smithy upgrades, clear boss dungeons, and hold all four gates against massive siege waves.

#### ③ 영어 짧은 설명 — 스팀 편집기 전용 300자 압축본 (Steam Short Description용 — 공백 포함 297 characters)
> Defend the Crimson Well in a singleplayer pixel action RPG built around cooldown-free potion chugging. Stand your ground against monster hordes, pump thousands of flasks into a towering shared depot, arm your guild, risk high-stakes smithy upgrades, and hold four castle gates against siege waves.

---

### 1-3. 긴 설명 초안 (`About This Game` / itch.io 본문 — 핵심 특징 6개 글머리)

- **데모·본편 구분 표기 주의점 [확인/추정]**: 스팀 본편 상점 페이지에는 정식판 전체 스펙을 적고, itch.io 웹 데모 및 스팀 별도 데모 페이지 하단에는 [설계_첫15분길잡이_40분데모_안티그라비티.md](file:///Volumes/Workspace/게임작업/rpg/붉은물약/설계_첫15분길잡이_40분데모_안티그라비티.md)의 데모 범위(`인간 4직업 · 붉은샘 분지 · 오크 광산 7층 보스 광산 오우거 · 상한 Lv12 · 약 40분 분량`)를 명시해 구매자 혼선을 방지한다.

#### ① 한국어 긴 설명 초안

분지 한가운데 자리 잡은 성채에는 붉은 생명수가 솟아나는 **'붉은샘'**이 있다. 이 샘을 차지하기 위해 동·남·서·북의 마물 둥지가 압력을 키우며 성문을 향해 몰려든다.

**『붉은 물약』**은 복잡한 회피 조작이나 유료 확률형 상품 없이, 물약을 입에 달고 적진 한복판에서 정면 승부를 벌이는 고전 감성의 **싱글플레이 쿼터뷰 픽셀 액션 RPG**다. 들판과 미로 던전에서 전리품을 모아 성채를 증축하고, 밤낮으로 가동되는 우물과 공용 창고로 길드원을 먹여 살리며 대륙 너머로 영토를 넓혀 나간다.

**주요 특징**
- **쿨타임 없는 물약 연타와 수혈 반격 액션**: 물약 단추를 누르고 있는 동안 쉬지 않고 체력을 회복하며 제자리 공격 속도를 끌어올린다. 적의 강타에 밀려난 직후 주황 물약을 들이켜 사거리를 단숨에 좁히는 '수혈 전진 반격', 포위망 속에서 회복량을 쌓아 터뜨리는 '과다복용 열기 폭발', 거대 괴수의 일격을 맞받아치는 '받아넘기기'가 맞물려 묵직한 손맛을 만든다.
- **살아 움직이는 붉은샘 우물과 99,999점 산더미 창고**: 마을의 펌프꾼들이 쉼 없이 레버를 밟아 빨간 물약과 주황 물약을 공용 창고에 채운다(미접속 중에도 단계에 따라 최대 8~12시간 적립). 비축량에 따라 창고 외형이 빈 선반부터 6만 점 대산맥까지 10단계로 변하며, 출정 전 단추 한 번으로 가방 무게 한도까지 무료 보충한다.
- **4방위 성문 범람 수성과 우물 사수전**: 둥지 압력이 한계에 달하면 경보 나팔과 함께 성문으로 수십~수백 마리의 마물 대군이 쏟아진다. 성문이 뚫리면 침입자들이 붉은샘 우물을 멈춰 세우고 물약 창고를 직접 약탈하므로, 성벽 발판에 사수를 배치하고 성문 앞에 깃발을 꽂아 정면에서 대군을 막아 내야 한다.
- **개성 뚜렷한 10가지 무기 직업과 모험가 길드**: 검과 방패로 버티는 기사, 수레에서 뜨거운 약김을 뿜어내는 약장수, 세 줄기 화살을 속사하는 장궁수, 해골 병사 군단을 지휘하는 소환 법사 등 무기별 고유 전투 방식을 제공한다. 모험가 길드에서 대원을 고용해 동행 파티로 데려가거나 성문 수비대에 배치하며, 모든 식구가 하나의 공용 물약 창고를 나눠 쓴다.
- **안전 구간 없는 대장간 강화와 알짜 수지 경제**: '+1'부터 실패 시 장비가 산산조각 나는 긴장감 넘치는 대장간 강화('+4 발현' · '+7 각성')와 던전·탑에서만 떨어지는 귀한 주문서가 파밍의 목표가 된다. 매 원정이 끝날 때마다 '물약값을 빼고 얼마를 남겼는가'를 계산하며 더 깊은 사냥터와 거대 보스에 도전한다.
- **PC·휴대폰 엄지 조작 지원 및 데모 세이브 승계**: 키보드·마우스는 물론 스마트폰 세로·가로 한 손 엄지 패드에 최적화되어 있다. 무료 웹 데모에서는 핵심 4직업(기사·약장수·장궁수·소환 법사)과 고블린 굴~오크 광산 7층 보스 '광산 오우거'(Lv12 상한)까지의 압축된 40분 모험을 즐길 수 있으며, `RP1:` 백업 코드와 파일 저장으로 정식판에서 기록을 그대로 이어 간다.

#### ② 영어 긴 설명 초안 (English Long Description)

At the heart of the basin stands a lone keep built around the **Crimson Well**—a living spring that bubbles with restorative red elixir. Drawn by its scent, monster nests in all four directions are building pressure to breach your walls and drain the spring dry.

**Red Potion: Crimson Well** *(working title)* is a singleplayer isometric pixel action RPG built around classic stand-your-ground combat, base economy, and castle gate defense—with zero microtransactions or online chores. Chug potions without cooldowns in the middle of swarming enemies, haul loot back to upgrade your town, and sustain a growing guild from one massive shared potion depot.

**Key Features**
- **Cooldown-Free Potion Chugging & Transfusion Counters**: Hold the potion key to drink continuously while ramping up stationary attack speed. Turn knockbacks into instant gap-closers by gulping an Orange Potion within the split-second rebound window, build Overdose Heat while surrounded to unleash shockwaves, and parry telegraphed heavy blows from towering bosses.
- **The Living Crimson Well & 99,999-Point Mountain Depot**: Village pumpers work day and night to draw Red and Orange Potions into your shared warehouse, accumulating up to 8–12 hours of stock even while offline. Watch the depot visually grow across 10 distinct stages—from bare wooden shelves to a 60,000-point mountain of glass flasks—and refill your pack with a single tap before marching out.
- **Four-Gate Horde Sieges & Well Protection**: When nest pressure peaks, war horns sound and waves of monsters crash against your East, South, West, and North gates. Enemies that break through rush straight for the well and smash your potion shelves, challenging you to station ranged defenders on the ramparts, plant your war banner outside the gate, and hold the line yourself.
- **10 Distinct Weapon Classes & Adventurer Guild**: Fight as a shield-bearing Knight, a cart-pulling Potion Peddler billowing scalding herbal steam, a triple-volley Longbow Archer, a Skeleton-commanding Summoner Mage, and more. Recruit guild members to accompany your dungeon expeditions or guard castle gates—all drawing rations from your shared potion supply.
- **High-Stakes Smithing & Potion-Ledger Economy**: Every smithy upgrade from +1 onward carries the risk of shattering your gear—or awakening powerful +4 and +7 traits—using rare scrolls dropped only in dungeons and towers. Every hunt is a tangible balance sheet: carry as many flasks as your weight limit allows, survive the depths, and come home in the black.
- **Desktop & One-Thumb Mobile Controls with Save Carryover**: Play comfortably with keyboard and mouse or responsive portrait/landscape thumb pads on mobile web. The 40-minute playable demo features 4 core classes, town well upgrades, gate sieges, and dungeons up to the Floor 7 Mine Ogre boss (Lv12 cap), complete with `RP1:` text-code and file backups that carry straight into the full release.

---

## 2. 영문 제목 후보 3개 검토 (뜻 · 검색성 · 상표 충돌 확인)

### 2-1. 사전 배제 명칭 및 확인 방법

- **확인 일자 및 조회 방법 [확인]**: 2026년 12월 2일 기준 ① Steam 상점(`https://store.steampowered.com`) 타이틀·배급사 검색, ② itch.io(`https://itch.io`) 프로젝트·창작자·태그 검색, ③ 미국 특허청(USPTO, `https://www.uspto.gov` / Justia 공개 상표 색인) 전자게임 다운로드 소프트웨어(**니스 국제분류 제9류**) 및 온라인 게임 제공업(**제41류**) 등록·출원 조회, ④ 대한민국 특허정보검색서비스(KIPRIS, `https://www.kipris.or.kr`) 제9류·제41류 보통명칭 식별력 기준을 대조했다.
- **단독 일반명사를 배제한 이유 [확인]**:
  1. **`Red Potion` 단독**: 스팀과 검색엔진에서 수많은 기존 RPG의 체력 회복 아이템 패치노트·위키 문서에 묻히며, 해외 인디 팀명 *Red Potion Studios*(`redpotionstudios.net`)와 겹친다. 또한 한국(KIPRIS)과 미국(USPTO) 모두에서 장르 관용 표현(보통명칭·기술적 표장)으로 판단되어 단독 문자상표 등록이 거절될 가능성이 높다 [확인/추정].
  2. **`Redspring` / `Red Well` 단독**: 스팀 배급사·큐레이터 *热泉 RedSpring* 및 인디 개발팀 *Red Spring Studio*가 이미 활동 중이며, itch.io에는 2024년 공개된 동명 테이블탑 RPG *RED WELL*이 존재한다 [확인].
  3. **`Bastion` / `Crimson Draught` 포함 명칭**: 유명 기성 액션 RPG 상표 및 대형 판타지 RPG 내 고유 상점명과 겹쳐 표절 오해 및 상표 분쟁 예방 차원에서 제외했다 [확인].

### 2-2. 영문 제목 후보 3종 비교표

| 순위 · 후보명 | 뜻 · 어감 | 검색성 (SEO · 상점 노출) | 상표 · 동명 타이틀 충돌 확인 결과 | 종합 판정 [추정] |
|---|---|---|---|---|
| **1순위 (추천)**<br>**`Red Potion: Crimson Well`** | **"붉은 물약: 진홍빛 우물(붉은샘)"**<br>한국어 원제 『붉은 물약』을 정면으로 유지하고 핵심 거점인 '붉은샘'을 부제로 결합한 정통 판타지 제목이다. | **높음 [확인/추정]**<br>앞부분만 치면 일반 아이템 문서가 섞이나, 전체 제목이나 `Crimson Well` 결합 검색 시 스팀·itch.io 동명 게임이 **0건**이라 상점 페이지가 즉시 최상단에 노출된다. | **충돌 위험 낮음 [확인/추정]**<br>• Steam 동명 게임: **0건** [확인]<br>• itch.io 동명 게임: **0건** [확인]<br>• USPTO 제9류·제41류 `Red Potion: Crimson Well` 및 `Crimson Well` 단독 등록·출원: **0건** [확인]<br>• 부제·로고 결합으로 `'붉은 물약'` 단독의 식별력 부족을 보완한다 [추정]. | **한·영 브랜드 통일성 최우수**.<br>국내명 『붉은 물약』(또는 『붉은 물약: 붉은샘』)과 해외명을 자연스럽게 일치시킬 수 있는 최선안이다. |
| **2순위**<br>**`Redflask Keep`** | **"붉은 물약병의 성채"**<br>물약병을 뜻하는 조어 `Redflask`와 수성 거점인 `Keep`(아성)을 합친 2단어 타이틀이다. | **최상 [확인]**<br>`Redflask`가 띄어쓰기 없는 고유 합성어여서 스팀·itch.io·구글 전체에서 `"Redflask Keep"` 일치 건수가 **0건**이다. 13글자로 짧아 소형 캡슐(`462×174px`) 로고 가독성이 가장 뛰어나다. | **충돌 위험 매우 낮음 [확인/추정]**<br>• Steam 동명 게임: **0건** [확인]<br>• itch.io 동명 게임: **0건** [확인]<br>• USPTO 제9류·제41류 `Redflask` / `Redflask Keep` 등록·출원: **0건** [확인]<br>• 조어 결합이므로 문자상표 등록 식별력이 세 후보 중 가장 높다 [추정]. | **글로벌 검색 독점력·상표권 확보 최우수**.<br>단, 한국어 원제와 직역 어감이 달라 국내외 제목 병기가 필요하다. |
| **3순위**<br>**`Chug & Cleave`** | **"들이켜고 베어 넘겨라"**<br>물약을 벌컥벌컥 마시며(`Chug`) 적 무리를 베는(`Cleave`) 핵심 액션을 두운(C-C)으로 살린 제목이다. | **매우 높음 [확인]**<br>스팀·itch.io·구글에서 `"Chug & Cleave"`(및 `"Chug and Cleave"`) 동명 게임이 **0건**이며, 영어권 스트리머·플레이어가 제목만으로 핵심 규칙을 1초 안에 파악한다. | **충돌 위험 매우 낮음 [확인/추정]**<br>• Steam 동명 게임: **0건** [확인]<br>• itch.io 동명 게임: **0건** [확인]<br>• USPTO 제9류·제41류 등록·출원: **0건** [확인] | **즉각적인 손맛 전달력 우수**.<br>다만 정통 판타지 수성보다는 가벼운 아케이드 인상을 줄 수 있어 분위기 호불호가 갈린다 [추정]. |

> **실무 권고 [추정]**: 상점 개설 전 최종 확정 제목에 대해 미국 특허청 공식 검색 시스템(USPTO Trademark Search, https://tmsearch.uspto.gov )과 한국 특허청 KIPRIS( https://www.kipris.or.kr )에서 제9류·제41류 유사군 코드 정밀 검색을 1회 더 수행한 뒤 확정하는 것이 안전하다.

---

## 3. 스크린샷 8장 · GIF 3개 촬영 목록 및 개발자 창(`🛠`) 연출법

### 3-1. 시험판 개발자 창(`🛠`) 공통 사용법 및 클린샷 촬영 규칙 [확인]

시험판 빌드([작업_Claude_v130_3D그림/game](file:///Volumes/Workspace/게임작업/rpg/붉은물약/작업_Claude_v130_3D그림/game) 기준, [dev.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/작업_Claude_v130_3D그림/game/js/dev.js) 포함)를 활용하면 수십 시간 플레이해야 나오는 후반 거점·대군 범람 장면을 1분 안에 연출할 수 있다.

1. **개발자 창 여닫기 [확인]**:
   - **PC 브라우저**: 키보드 **`F9`** 또는 백틱(**`` ` ``**) 키를 눌러 우측 상단 `개발자 시험 창`(`#dev-panel`)을 열고 닫는다(주소 끝에 `?dev=1`을 붙이면 시작 즉시 열림).
   - **휴대폰 · 모바일 뷰포트**: 시험판(`<meta name="rp-dev">`)이거나 주소 끝에 **`#dev`**를 붙이면 화면 왼쪽 중앙에 **`🛠` 단추(`#dev-open`, 40×40px)**가 나타나며, 이를 눌러 창을 여닫는다.
2. **상점용 깨끗한 화면(Clean Shot) 확보 요령 [확인]**:
   - 상점 스크린샷에 `개발자 시험 창`이나 왼쪽 `🛠` 아이콘이 찍히면 안 된다. PC 촬영(`1920×1080`)은 `#dev` 해시 없이 열어 `F9`로 세팅한 뒤 찍기 직전 **`F9`로 닫고 촬영**한다.
   - 휴대폰 세로(`390×844` @3x = `1170×2532`)·가로(`844×390` @3x = `2532×1170`) 촬영 역시 데스크톱 브라우저 개발자 도구(기기 툴바)에서 모바일 해상도를 맞춘 뒤 `#dev` 없이 **`F9` 키로 세팅 후 닫고 찍으면** 모바일 가상 패드(`#v-red`, `#v-orange`)는 그대로 살아 있으면서 `🛠` 아이콘만 깔끔하게 빠진다.
   - **체력 고정 주의점**: `dev.js` 코드 구조상 개발자 창을 닫는 순간(`toggle(false)`) **`[체력 고정]` 체크박스가 자동으로 해제**된다([dev.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/작업_Claude_v130_3D그림/game/js/dev.js#L178)). 따라서 난전 촬영 전에는 반드시 **`레벨 [최고]`(또는 적정 고레벨) + `[물약 채우기]`**를 먼저 눌러 창을 닫은 뒤에도 버틸 체력과 물약을 확보해야 한다.
   - **화면 연출 사전 고정**: `전투 정보 → 화면·소리`에서 연출 품질 **`높음`**, `색감·빛·전투 빛·그림자·빛 번짐` **`켬`**, 새 판 상단 길잡이 배지(`#guide-pill`)가 보이면 **`[건너뛰기 ×]`**를 눌러 상단 UI를 정돈한다.

---

### 3-2. 스크린샷 8장 촬영 목록 (PC·스팀 16:9 6장 + 휴대폰 세로·가로 실기 2장)

- **배치 원칙 [확인/추정]**: 스팀 상점은 **16:9 가로(`1920×1080`) 최소 5장 이상**이 필수이며 첫 4장이 마우스 호버 미리보기에 노출된다(출처: https://partner.steamgames.com/doc/store/assets/standard ). 따라서 **#1~#6(16:9 가로 6장)**은 스팀과 itch.io 양쪽에 공통 등록하고, **#7(폰 세로)·#8(폰 가로)**은 itch.io 웹 데모 갤러리 및 모바일 커뮤니티 홍보에 배치한다.

| 번호 · 용도 | 촬영할 장면 (무엇을 보여 주는가) | 포착할 결정적 순간 (셔터 타이밍) | 화면 방향 · 해상도 | 시험판 개발자 창(`🛠`) 장면 제작 순서 |
|---|---|---|---|---|
| **#1**<br>대표 전투 훅<br>*(스팀·itch 1번)* | **동문 대군 범람과 기사의 붉은 물약 말뚝딜** | 동문 밖에서 고블린·오크 수십 마리에 포위된 기사가 `깃발 꽂기(V)` 아래서 빨간 물약을 들이켜 회복 숫자와 **과다복용 열기 폭발 파동**을 동시에 터뜨리는 찰나. | **가로 16:9**<br>`1920×1080`<br>*(폰 가로 겸용)* | ① 인간 기사로 시작 후 `[건너뛰기 ×]` 클릭<br>② `F9`(`🛠`) 열기 → `그림 [3D]` → `레벨 [12] [적용]` → `[전부 열기]` → `[물약 채우기]`<br>③ `동` 배율 슬라이더 `×1.75` 조정, `[10초 경보 건너뛰기]` 체크 후 `동 [지금]` 클릭<br>④ `F9`로 창 닫기 → 동문 밖 대군 한복판에서 `1`번 홀드로 열기 게이지(`#heat-meter`)를 채워 평타 폭발과 `V` 깃발이 겹칠 때 캡처. |
| **#2**<br>거점 경제 훅<br>*(스팀·itch 2번)* | **5단계 붉은샘 우물 펌프질과 6만 점 물약 대산맥 창고** | 수차·무쇠 우물 옆에서 펌프꾼들이 레버를 밟고, 바로 옆 공용 창고에 **60,000점 붉은·주황 물약 병이 산더미(`depot_9`)**처럼 쌓여 있으며 주인공 머리 옆에 `[🎒 쾌속 보충]`이 뜬 마을 풍경. | **가로 16:9**<br>`1920×1080` | ① 마을 안에서 `F9`(`🛠`) 열기 → `[10분 평화]`(침공 차단) → `[마을 완성]` → `[골드 +1만]`<br>② 상점 `물약 창고` 탭에서 우물을 5단계까지 승급 후 상점 닫기<br>③ 다시 `F9` 열기 → `창고 [6만]` 클릭 → `F9` 닫기<br>④ `화면 거리 [보통]` 상태에서 우물·창고 사이(`[89.6, 91.6]` 부근)에 서서 펌프꾼 동작과 `#well-quick` 단추가 선명할 때 캡처. |
| **#3**<br>군단·파티 훅<br>*(스팀·itch 3번)* | **소환 법사의 '무덤 군단'과 모험가 길드 동행 원정** | 푸른 초원 지형에서 소환 법사가 해골 병사 무리(`무덤 군단`)와 길드 동행 대원 2명을 지휘해 지역 몬스터 무리와 집단 난전을 벌이며 파란·빨간 물약 빛을 뿜는 순간. | **가로 16:9**<br>`1920×1080` | ① 소환 법사(`mage`)로 시작 → `F9`(`🛠`) 열기 → `레벨 [15] [적용]` → `[전부 열기]` → `[골드 +1만]` → `[10분 평화]`<br>② 마을 상점 `모험가 길드` 탭에서 대원 고용 후 동행 조 편성<br>③ `F9` 열기 → `이동 [대초원]` → `[물약 채우기]` → `F9` 닫기<br>④ 적 무리 앞에서 `Q`(`무덤 군단`)와 `X` 스킬을 펼쳐 아군 소환수·동행·적 투사체가 가득 맞부딪힐 때 캡처. |
| **#4**<br>보스전 패링<br>*(스팀·itch 4번)* | **오크 광산 7층 보스 '광산 오우거' 받아넘기기(`PARRY`)** | 어두운 광산 보스방 횃불 불빛 아래, 거대한 `광산 오우거`의 강타 예고 황금 고리가 맞물리는 순간 기사가 받아넘기기에 성공해 **금속 불꽃 파편과 `PARRY` 타격 반응**이 터지는 순간. | **가로 16:9**<br>`1920×1080` | ① 기사로 시작 → `F9`(`🛠`) 열기 → `그림 [3D]` → `레벨 [11] [적용]` → `[전부 열기]` → `[물약 채우기]`<br>② 서쪽 `오크 광산` 입장 → 1~6층 이동 중에는 `F9`의 `[체력 고정]`을 켜 빠르게 내려가고, 7층 보스방 진입 직전 `F9` 닫기<br>③ 오우거가 몽둥이를 치켜들고 수축 고리가 발밑에 맞물리는 마지막 순간 평타/주황 수혈로 패링 불꽃이 튈 때 캡처. |
| **#5**<br>고유 직업 개성<br>*(스팀·itch 5번)* | **약장수의 물약 수레와 붉은 약김 '달이기' 광역 사냥** | 잿빛 고원 돌길에서 약장수가 물약 수레를 끌며 `달이기(Q)`를 켜 진홍빛 약김 안개가 화면 중앙으로 퍼지고 주변 몬스터 다수의 체력바가 동시에 깎이는 순간. | **가로 16:9**<br>`1920×1080` | ① 약장수(`peddler`)로 시작 → `F9`(`🛠`) 열기 → `레벨 [14] [적용]` → `[전부 열기]` → `창고 [2만]` → `[물약 채우기]`<br>② HUD의 `보급`(`#s-cart`)을 눌러 창고에서 수레 물약 `모두 채우기` 실행<br>③ `F9` 열기 → `이동 [고원]` → `F9` 닫기 → 몬스터 무리 한가운데서 `Q`(`달이기`) 약김이 가장 짙게 피어오를 때 캡처. |
| **#6**<br>성채·장비 운영<br>*(스팀·itch 6번)* | **모험가 길드 성문 수비 배치 또는 대장간 각성 강화 창** | 마을 상점 UI에서 길드 대원들의 등급·장비·물약 지참량과 성문/발판 배치 현황이 한눈에 보이는 운영 화면(또는 `+4 발현 · +7 각성` 규칙이 보이는 대장간 강화 화면). | **가로 16:9**<br>`1920×1080` | ① 성 안에서 `F9`(`🛠`) 열기 → `[10분 평화]` → `[전부 열기]` → `[마을 완성]` → `[골드 +1만]` 3회 클릭 → `F9` 닫기<br>② 상점(`B`) → `모험가 길드` 탭에서 대원 4~6명을 고용해 동행·성문·성벽 발판에 골고루 배치한 뒤 목록과 상세 카드가 함께 열린 상태를 캡처. |
| **#7**<br>모바일 세로 실기<br>*(itch · 모바일 홍보)* | **스마트폰 세로 한 손 엄지 조작 & 물약 홀드 광채** | 휴대폰 세로 화면 하단에 좌측 조이스틱과 우측 엄지 단추 묶음(`빨강 86px`, `주황 56px`, `공격`, `🏠 귀환`)이 겹침 없이 정돈된 채, 오른손 엄지로 빨간 물약을 홀드해 단추가 붉게 빛나는 전투 순간. | **폰 세로 (9:19.5)**<br>`1170×2532`<br>*(논리 `390×844` @3x)* | ① 브라우저 기기 에뮬레이터를 `390×844`(DPR 3)로 설정하고 장궁수 또는 기사로 시작<br>② `F9` 열기(실기 폰에서는 `#dev`의 `🛠` 사용) → `그림 [3D]` → `레벨 [7] [적용]` → `[전부 열기]` → `가방 빨강 물약 15병 이하` 상황을 만들거나 일반 `[물약 채우기]` 실행 → `F9` 닫기<br>③ 동쪽 벌판 교전 중 `#v-red` 단추를 누른 채 박동 광채가 켜진 순간 캡처. |
| **#8**<br>모바일 가로 실기<br>*(itch · 모바일 홍보)* | **스마트폰 가로 4방위 성문 시점 전환(`#gate-nav`) 총력전** | 휴대폰 가로 넓은 시야에서 상단 성문 전환 바(`↘ 동문 / ↙ 남문 / ↖ 서문 / ↗ 북문`)에 적 숫자와 경보가 표시되고, 성벽 위 사수들의 화살 세례와 성문 앞 난전이 한 화면에 담기는 순간. | **폰 가로 (19.5:9)**<br>`2532×1170`<br>*(논리 `844×390` @3x)* | ① 뷰포트를 `844×390`(DPR 3)으로 전환 → `F9` 열기 → `레벨 [14] [적용]` → `[전부 열기]` → `[마을 완성]` → `[골드 +1만]`<br>② 길드에서 원거리 사수를 고용해 동문 성벽 발판(`#post-drawer`)에 배치<br>③ `F9` 열기 → `[4문 동시 범람]` 클릭(`[10초 경보 건너뛰기]` 체크) → `F9` 닫기 → 상단 `#gate-nav`와 성벽 화살비가 동시에 찍힐 때 캡처. |

---

### 3-3. 움짤(GIF / 스팀 WebM·MP4 겸용) 3개 촬영 목록

- **기술 규격 [확인]**: 스팀 `About This Game` 본문 칼럼 폭은 **`780px`**(고해상도 권장 폭 **`1170px`**), 애니메이션 허용 길이는 **최대 12초 이하**이며 `.gif`보다 화질 대비 용량이 훨씬 작은 **`.webm` / `.mp4` 직접 업로드를 공식 지원**한다(전체 본문 미디어 합계 15MB 이하 권장, 출처: https://partner.steamgames.com/doc/store/editing ). itch.io 설명란에는 동일 원본을 `780px~960px` 폭 최적화 `.gif`(3~5MB 이하)로 변환해 삽입한다.

1. **GIF #1 — [전투 손맛 5초] 강타 밀림 → 주황 수혈 전진 반격 → 빨강 홀드 열기 폭발**
   - **어떤 장면 · 어떤 순간**: 오크 부족 땅에서 거센 강타를 맞아 뒤로 밀려난 기사의 발밑에 `0.5초` 주황 반원 호가 뜨고, 즉시 주황 물약을 마셔 앞으로 파고들며(`0.35칸` 전진 평타) 빨간 물약을 연타해 체력바가 실시간으로 차오르다가 마지막 타격에 **과다복용 열기 폭발**로 주변 적 6~8마리를 한꺼번에 날려 버리는 5초 연속 클립이다.
   - **권장 화면**: 가로 16:9 (`1170×658`, 25~30fps, 길이 5.0초).
   - **`🛠` 연출 방법**: 기사 시작 → `F9` 열기 → `그림 [3D]`, `레벨 [10] [적용]`, `[전부 열기]`, `[10분 평화]`, `[물약 채우기]` → `F9` 닫기 → 오크 부족 땅 무리 앞에서 녹화 시작 → 강타로 밀리는 순간 `2`번(주황) 입력 후 평타 전진 → 곧바로 `1`번(빨강) 홀드 유지 → 열기 폭발 직후 녹화 종료.

2. **GIF #2 — [거점 순환 4.5초] 붉은샘 우물 펌프질 → 6만 점 물약 산더미 성장 → 원터치 쾌속 보충**
   - **어떤 장면 · 어떤 순간**: 우물 옆 펌프꾼 셋이 레버를 힘차게 밟는 동안 공용 창고의 물약 재고가 빈 선반(`0점`) → 상자(`600점`) → 수북한 더미(`6,000점`) → 거대한 붉은 물약 산맥(`60,000점`)으로 4단 점프 성장하고, 주인공이 다가서자 `[🎒 쾌속 보충]` 단추 한 번에 가방 물약 숫자가 순식간에 수백 병으로 차오르는 4.5초 클립이다.
   - **권장 화면**: 가로 16:9 (`1170×658`, 24fps, 길이 4.5초).
   - **`🛠` 연출 방법**: 마을 안에서 `F9` 열기 → `[10분 평화]`, `[마을 완성]`, 우물 5단계 달성 → 주인공을 우물과 창고 사이에 세우고 화면 좌측·중앙 영역(우측 `260px` 개발자 창 바깥 영역)만 잡히도록 카메라를 맞춘 뒤 녹화를 켜고 `창고 [0] → [600] → [6천] → [6만]`을 0.8초 간격으로 차례로 클릭한다 → 이어서 `F9`를 닫고 빈 가방 상태에서 `#well-quick`(`🎒 쾌속 보충`)을 클릭하는 1.3초 장면을 붙여 완성한다.

3. **GIF #3 — [수성 물량 6초] 성문 범람 돌격과 장궁수 '바람 세 줄기' + 성벽 화살비 (PC·폰 가로 겸용)**
   - **어떤 장면 · 어떤 순간**: 동문 밖 어둠에서 마물 대군 100여 마리가 붉은 경보와 함께 성문으로 밀려들고, 성벽 위 사수들과 성문 앞 주인공 장궁수(`바람 세 줄기` 3연발 관통 사격)가 쏟아지는 적 무리를 뚫어 내며 물약과 화살을 퍼붓는 6초 물량 클립이다(세로 중앙부를 크롭하면 모바일 숏폼 홍보 영상으로도 즉시 활용 가능).
   - **권장 화면**: 가로 16:9 (`1170×658`, 30fps, 길이 6.0초) + 보조 9:16 세로 크롭본.
   - **`🛠` 연출 방법**: 장궁수(`archer`) 시작 → `F9` 열기 → `그림 [3D]`, `레벨 [14] [적용]`, `[전부 열기]`, `[마을 완성]`, `[골드 +1만]`, `[물약 채우기]` → 길드에서 사수 고용 및 동문 발판 배치, 상점에서 화살 넉넉히 구매 → `F9` 열기 → `동` 배율 슬라이더 `×2.00`, `[10초 경보 건너뛰기]` 체크 → `동 [지금]` 클릭 직후 `F9` 닫고 성문 앞 `Q`(`바람 세 줄기`) 연속 사격 장면 6초 녹화.

---

## 4. itch.io 웹 게임 업로드 실무 가이드 (최신 공식 문서 기준)

- **주요 공식 출처 주소 [확인]**:
  - HTML5 게임 업로드 및 임베드·모바일·SharedArrayBuffer 규격: https://itch.io/docs/creators/html5 (2026-12-02 조회)
  - 가격 책정(`Paid` / `$0 or donate` / `No payments`): https://itch.io/docs/creators/pricing (2026-12-02 조회)
  - 오픈 수익 배분 및 정산: https://itch.io/docs/creators/payments (2026-12-02 조회)
  - 창작자 품질 가이드라인·커버 이미지·생성형 AI 공시: https://itch.io/docs/creators/quality-guidelines (2026-12-02 조회)

### 4-1. 파일 수 · 용량 · 경로 제한과 『붉은 물약』 패키징 주의점

1. **itch.io HTML5 공식 하드 캡 [확인]**:
   - **압축 해제 후 전체 용량 상한**: 최대 **`500 MB`**
   - **압축 해제된 단일 파일 최대 용량**: 최대 **`200 MB`**
   - **ZIP 내부 총 파일 개수 상한**: 최대 **`1,000개`**
   - **파일 경로 길이 및 문자 규칙**: 폴더 포함 전체 경로 최대 **`240자`**, 파일명 UTF-8 인코딩, **대소문자 엄격 구분**(Linux 서버 기준), 모든 리소스 참조는 **상대 경로** 필수, ZIP 최상위 루트에 **`index.html`** 위치 필수.
2. **『붉은 물약』 프로젝트 실측 진단 및 필수 빌드 절차 [확인]**:
   - 작업 폴더 내 현행 [game](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game) 폴더는 전체 용량이 약 **`167 MB`**로 500MB 제한 안쪽이지만, `tools/`를 제외한 **개별 파일 수가 약 `2,166개`**에 달한다 [확인]. 따라서 `game/` 폴더를 그대로 압축해 올리면 **1,000개 파일 수 제한에 걸려 브라우저 실행 전환이 거부된다.**
   - 반드시 [build_web.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/build_web.py)(`python3 도구/build_web.py game <출력폴더>`)를 거쳐 타일·소품·방향 시트 PNG들을 `js/art_pack.js` 및 유닛별 스크립트로 묶어 **총 파일 수를 1,000개 미만으로 압축**해야 한다.
   - 패키징 시 `tools/`, `*변경내역.md`, `preview_*.png`, 개발자 전용 `<meta name="rp-dev">` 및 `dev.js`는 배포본에서 제외하고, 생성된 `js/art_pack.js` 단일 파일이 `200 MB` 미만인지 확인한 뒤 ZIP 최상위에 `index.html`이 오도록 묶는다(`cd <출력폴더> && zip -r ../red_potion_web_demo.zip .`).

### 4-2. HTML5 대시보드 설정 및 커버 이미지 규격

| 설정 항목 | itch.io 대시보드 선택값 | 설정 이유 [확인 / 추정] |
|---|---|---|
| **Kind of project** | **`HTML`** (`This file will be played in the browser` 체크) | ZIP 내 `index.html`을 브라우저 iframe에서 즉시 구동하기 위한 필수 설정이다 [확인]. |
| **Embed options (데스크톱)** | **`Embed in page`** (`960 × 540` 또는 `1120 × 630`px) + **`Fullscreen button` 체크** | PC 방문자가 페이지 진입 직후 16:9 비율로 바로 플레이하고, 필요 시 우측 하단 전체화면 단추로 확장할 수 있다 [확인/추정]. |
| **Automatically start on page load** | **체크 해제 (`Click to Play` 기본값 유지)** | 브라우저 정책상 사용자의 첫 클릭(`Run game`)이 있어야 `v1.28`의 24채널 Web Audio 합성 효과음이 잠기지 않고 즉시 재생된다 [확인]. |
| **Scrollbars** | **체크 해제** | 캔버스 내부에서 모든 UI 스크롤을 자체 처리하므로 외부 iframe 스크롤바가 생기면 화면 가장자리가 잘린다 [확인]. |
| **SharedArrayBuffer support** | **체크 해제** | 멀티스레드 WebAssembly 엔진(일부 Godot·Unity 빌드) 전용 격리 헤더 옵션이며, 순수 HTML5/JS인 『붉은 물약』에는 불필요하다 [확인]. |
| **Cover Image (표지)** | **`630 × 500 px`** (비율 `315:250`, PNG/JPG **3 MB 이하**) | itch.io 검색 목록·추천 그리드 표준 규격이다. 스크린샷을 1장 이상 올리면 커버 이미지는 본문 갤러리에서 자동 제외된다 [확인]. |

### 4-3. 모바일 표시 옵션 (`Mobile friendly` & `Orientation`) [확인]

- **`Mobile friendly` 체크박스 필수 활성화**: 체크하지 않으면 스마트폰 브라우저로 접속한 플레이어에게 호환성 경고 배너가 표시된다. 체크하면 모바일·태블릿 접속 시 데스크톱 고정 해상도를 무시하고 **`Click to launch in fullscreen`(iOS Safari는 전체 뷰포트 최대화 모드)**으로 깔끔하게 열린다 [확인].
- **`Orientation`(화면 방향)**: **`Default` 권장** (`Default` / `Landscape` / `Portrait` 중 선택). 『붉은 물약』은 `v1.03`·`v1.29`에서 세로(`390×844`)와 가로(`844×390`) 반응형 터치 배치를 모두 지원하므로, 코드 내부에서 강제 회전 잠금을 걸지 않고 itch.io 컨테이너의 `Default` 설정에 맡겨 플레이어가 기기를 돌리는 대로 세로 한 손 사냥과 가로 성문 수성을 오가게 하는 편이 가장 쾌적하다 [확인/추정].

### 4-4. 저장(`localStorage`) 동작 특성과 유실 방어 [확인]

1. **iframe 샌드박스 도메인 구조**: itch.io는 보안을 위해 본 도메인(`itch.io`)과 분리된 별도 서브도메인 iframe(예: `html-classic.itch.zone`) 위에서 HTML5 게임을 호스팅하며, 브라우저의 `localStorage` 한도는 오리진당 약 **`5 MB`**다 [확인].
2. **서드파티 추적 방지 및 모바일 Safari 7일 삭제 위험**:
   - Safari(macOS·iOS)의 기본 설정인 **'크로스 사이트 추적 방지(Prevent Cross-Site Tracking)'**나 Brave 브라우저·시크릿 모드에서는 상위 페이지(`itch.io`)와 다른 도메인인 iframe 내부의 `localStorage`를 서드파티 저장소로 간주해 브라우저 종료 시 비우거나 차단할 수 있다 [확인].
   - 또한 일반 모바일 Safari 탭에서도 7일 이상 직접 상호작용이 없으면 스크립트 저장소가 초기화될 수 있으며(출처: https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ ), itch.io에 새 버전 ZIP을 덮어씌워 배포할 때 캐시·경로 갱신으로 이전 저장이 이어지지 않는 사례도 발생한다 [확인].
3. **실무 대응 (`v1.26` 백업 기능 전면 안내)**: itch.io 상점 설명란 첫 문단 바로 아래에 **`"모바일 브라우저나 업데이트 후에도 진행도를 지키려면 [전투 정보 → 화면·소리 → 저장 백업]에서 RP1: 백업 코드를 복사하거나 .txt 파일로 보관한다"`**는 한 줄 안내를 고정 배치한다 [추정].

### 4-5. 가격 · 후원 설정 및 국내 등급분류 법규 주의점 [확인]

- **itch.io 가격 모델 3종 [확인]**:
  1. **`$0 or donate`** (기본값): 무료 이용이 가능하되 자발적 후원 입력란을 띄운다. 단, 브라우저 임베드(HTML5) 실행 자체에는 유료 결제 장벽을 걸 수 없으며 유료 최소가 강제는 다운로드 전용 파일에서만 작동한다.
  2. **`Paid`**: 지정한 최소 가격 이상 결제해야 다운로드 및 소유권이 부여된다(결제망 수수료 `$0.30 + 2.9%`를 감안해 유료 판매 시 최소 `$2.00` 이상 권장).
  3. **`No payments`**: 모든 결제·후원 단추와 금액 입력창을 완전히 숨긴다.
- **오픈 수익 배분 [확인]**: 추후 유료 빌드를 올릴 경우 플랫폼 배분율은 기본 **`10%`**이며 개발자가 **`0%~100%`** 사이에서 직접 조절할 수 있다.
- **한국어 웹 데모 공개 시 필수 선택 = `No payments` [확인]**: 대한민국 「게임산업진흥에 관한 법률」 제21조상 한국어를 지원해 국내 이용자에게 제공되는 게임물에 결제·자발적 후원(`$0 or donate`)·광고가 하나라도 포함되면 영리 제공물로 분류되어 사전 등급분류 심의 의무가 발생한다(출처: https://www.law.go.kr/법령/게임산업진흥에관한법률 ). 따라서 심의 전 공개하는 itch.io 웹 데모는 반드시 **`No payments`**로 설정해야 비영리 순수 무료 체험판 면제 요건을 지킬 수 있다.
- **생성형 AI 공시(Generative AI Disclosure) [확인]**: 프로젝트 편집 페이지 하단의 AI 활용 설문에서 캐릭터·건물 도트 제작 공정에 사용된 AI 도구 여부를 사실대로 체크해야 검색 색인(Indexing) 누락을 피할 수 있다.

---

## 5. 스팀 상점 조기 개설 체크리스트 (최신 공식 문서 기준)

- **주요 공식 출처 주소 [확인]**:
  - Steam Direct 수수료 및 온보딩: https://partner.steamgames.com/doc/gettingstarted/fee , https://partner.steamgames.com/doc/gettingstarted/onboarding (2026-12-02 조회)
  - '출시 예정(Coming Soon)' 개설 및 심사 절차: https://partner.steamgames.com/doc/store/coming_soon , https://partner.steamgames.com/doc/store/review_process (2026-12-02 조회)
  - 상점·라이브러리 그래픽 자산 표준 규격: https://partner.steamgames.com/doc/store/assets/standard (2026-12-02 조회)
  - 상점 설명·태그·생성형 AI 공시: https://partner.steamgames.com/doc/store/editing , https://partner.steamgames.com/doc/store/tags (2026-12-02 조회)
  - 데모 별도 상점 페이지·위시리스트 알림·UTM 분석: https://partner.steamgames.com/doc/marketing/demos , https://partner.steamgames.com/doc/marketing/wishlist , https://partner.steamgames.com/doc/marketing/utm_analytics (2026-12-02 조회)

### 5-1. 앱 등록 비용 및 심사 기간 일정표 [확인]

1. **앱 비용 (`Steam Direct Fee`)**: 신규 App ID 1개당 **`$100 USD`**(현지 통화 환산 및 부가세 별도 가능). 해당 게임의 스팀 조정 총매출(Adjusted Gross Revenue)이 **`$1,000 USD`**를 달성하면 정산금과 함께 `$100`이 전액 환급된다 [확인]. (무료 데모용 별도 App ID는 본편 App ID 하위에서 추가 비용 `$0`으로 생성한다 [확인].)
2. **반드시 선반영해야 할 4가지 대기·심사 기간 [확인]**:
   - **파트너 계정 서류·세무·은행 검증**: 신원 확인, 외화/원화 계좌 등록, 미국 세무 인터뷰(W-8BEN) 완료까지 통상 수일~**최대 30일** 소요.
   - **신규 개발자 첫 결제 후 대기 기간**: 첫 `$100` 앱 등록비 결제 후 **의무 대기 기간 `21일`(통상 21~30일)**이 지나야 출시 권한이 활성화된다.
   - **상점 페이지('출시 예정') 검수 기간**: 공식 문서 기준 **3~5 영업일**(최소 **7 영업일 전** 제출 권장). 단, 밸브가 2026년 11월 30일 공지에서 파트너·빌드 검수 적체를 이유로 **2027년 2월 스팀 넥스트 페스트를 공식 취소**했으므로(출처: https://store.steampowered.com/news/group/4145017/view/696530069632320391 ), 실제 검수 기간은 **2~3주 이상** 여유를 잡아야 안전하다 [확인/추정].
   - **최소 '출시 예정' 공개 유지 의무(`2주 규칙`)**: 상점 페이지가 승인되어 **`Coming Soon` 상태로 최소 14일(2주) 이상 공개**된 뒤에만 게임을 출시할 수 있다.

### 5-2. 스팀 캡슐 이미지 및 필수 그래픽 자산 전체 규격표 [확인]

상점 페이지('출시 예정') 첫 심사를 통과하려면 **상점 캡슐 4종 + 스크린샷 5장 이상 + 스팀 클라이언트 라이브러리 자산 4종**이 모두 업로드되어 있어야 한다 [확인].

| 구분 | 자산 명칭 (Steamworks 영문명) | 필수 여부 | 정확한 픽셀 크기 | 제작 및 검수 통과 주의사항 [확인] |
|---|---|---|---|---|
| **상점 캡슐** | **헤더 캡슐** (`Header Capsule`) | **필수** | **`920 × 430 px`** | 상점 우측 상단·추천 피드 노출. 핵심 키아트 + 읽히기 쉬운 게임 로고 필수. |
| **상점 캡슐** | **소형 캡슐** (`Small Capsule`) | **필수** | **`462 × 174 px`** | 검색 결과·인기 목록·할인 리스트 노출. 가장 작게 축소되므로 **로고가 면적의 절반 이상을 차지할 만큼 큼직해야 한다.** |
| **상점 캡슐** | **메인 캡슐** (`Main Capsule`) | **필수** | **`1232 × 706 px`** | 스팀 전면 상단 대형 회전 배너 노출. 키아트 + 로고 구성. |
| **상점 캡슐** | **세로형 캡슐** (`Vertical Capsule`) | **필수** | **`748 × 896 px`** | 계절 할인·테마 축제 페이지 세로형 구좌 노출. 키아트 + 로고 구성. |
| **상점 배경** | **페이지 배경** (`Page Background`) | 선택 *(권장)* | **`1438 × 810 px`** | 상점 본문 좌우 배경. 본문 글씨를 방해하지 않도록 채도를 낮추고 가장자리를 어둡게 비네팅 처리한다. |
| **상점 미디어** | **스크린샷** (`Screenshots`) | **필수 (최소 5장+)** | **`1920 × 1080 px`** (16:9) | **반드시 실제 인게임 플레이 화면만 등록**해야 한다. 콘셉트 일러스트·홍보 텍스트 배너가 섞이면 심사에서 반려된다. |
| **상점 미디어** | **트레일러** (`Trailer`) | 강력 권장 | **`1920 × 1080 px`** (MP4, 30/60fps) | 소리 없이 봐도 첫 5초 안에 물약 연타·우물·성문 수성이 보이는 30~45초 인게임 플레이 영상 1편을 함께 준비한다 [추정]. |
| **라이브러리** | **라이브러리 캡슐** (`Library Capsule`) | **필수** | **`600 × 900 px`** | 유저 보관함 세로 포스터. **게임 타이틀 로고 필수 포함.** |
| **라이브러리** | **라이브러리 헤더** (`Library Header`) | **필수** | **`920 × 430 px`** | 보관함 최근 활동 카드용(상점 헤더 캡슐과 동일 규격 재사용 가능, 로고 필수). |
| **라이브러리** | **라이브러리 히어로** (`Library Hero`) | **필수** | **`3840 × 1240 px`** | 보관함 게임 상세 상단 와이드 배경. **이 이미지 안에는 게임 로고나 글자를 절대 넣지 않는다**(별도 로고가 위에 겹쳐짐). |
| **라이브러리** | **라이브러리 로고** (`Library Logo`) | **필수** | **`1280 × 720 px`** *(또는 `640×360`)* | **투명 배경 PNG**. `Library Hero` 위에 시차(Parallax) 효과로 얹히는 단독 타이틀 로고 파일이다. |

> **캡슐 공통 반려 사유 체크 [확인]**: 모든 표준 캡슐 이미지에는 리뷰 점수, 수상 내역, 할인율 표시, `"지금 데모 플레이"` 또는 `"찜하기 추가(Add to Wishlist)"` 같은 행동 유도 문구를 넣을 수 없다.

### 5-3. 출시 예정일 표기 규칙 (`Release Date Display`) [확인]

- 자유 텍스트 입력은 불가하며, Steamworks에서 **내부 기준 예정일(비공개 달력 날짜)**을 설정한 뒤 고객에게 보여 줄 **5가지 공개 정밀도 중 하나**를 고른다 [확인]:
  1. `정확한 연·월·일` (출시일 확정 직전에만 전환)
  2. `월 · 연도` (예: `July 2027`)
  3. `분기 · 연도` (예: **`Q3 2027`**)
  4. `연도` (예: `2027`)
  5. `미정 표기` (**`Coming Soon`** 또는 **`To Be Announced`**)
- **권장 설정 [추정]**: 2027년 2월 조기 개설 시점에는 **`Q3 2027`**(또는 **`Coming Soon`**)로 열어 두어 일정 변경 부담을 없애고, 2027년 6월 스팀 넥스트 페스트(`06-14 ~ 06-21`, 등록 마감 `04-25`) 참가 직후 정확한 출시일을 공개해 출시 임박 리스트 노출을 끌어올린다.

### 5-4. 찜하기(Wishlist) 모으기 및 조기 개설 실행 체크리스트 [확인 / 추정]

- [ ] **파트너 온보딩 및 `$100` 결제 완료**: 2027년 1월 말~2월 초까지 완료해 21~30일 대기 기간을 미리 소진한다 [확인/추정].
- [ ] **콘텐츠 설문 및 AI 공시(AI Disclosure) 작성**: 성인물 여부 설문과 함께 **사전 생성형 AI(Pre-Generated AI) 활용 내역**(캐릭터 3D→도트 공정 및 건물·창고 이미지 보조 생성 등)을 사실대로 기재한다 [확인].
- [ ] **다국어 상점 텍스트 분리 입력**: 최소 **한국어 + 영어** 상점 설명과 타이틀 로고를 먼저 완비하고, 여유에 따라 일본어·중국어 간체 설명을 추가한다 [추정].
- [ ] **UTM 추적 링크 생성 및 웹 데모 연결**: itch.io 웹 데모 끝 화면(`광산 오우거` 처치 후 영수증 오버레이)의 `[★ 스팀 찜하기]` 주 단추에 `https://store.steampowered.com/app/<APP_ID>/?utm_source=itch&utm_medium=web_demo&utm_campaign=alpha_slice` 형태의 UTM 주소를 넣어 Steamworks `UTM Analytics`에서 실제 찜하기 전환 수를 계측한다 [확인].
- [ ] **스팀 별도 데모 페이지 및 1회 알림 메일 활용(2027년 4월)**: 피드백 검증이 끝난 뒤 스팀 무료 데모를 별도 상점 페이지로 공개하고, 공개 후 **14일 이내에 1회 발송 가능한 '무료 데모 출시 위시리스트 이메일·모바일 푸시 알림'**을 발송한다(단, 본편 정식 출시일과는 최소 2주 이상 알림 쿨타임 간격을 띄운다) [확인].

---

## 6. 태그 · 장르 키워드 후보 (itch.io / 스팀 각각)

### 6-1. itch.io 장르 및 태그 설정안 [확인 / 추정]

itch.io는 **단일 주 장르(Genre) 1개**와 **최대 10개 내외의 기존 태그(Tags)** 조합으로 카테고리 교차 탐색(`itch.io/games/tag-pixel-art/tag-action-rpg` 등)이 이루어진다 [확인].

- **Classification**: `Games`
- **Genre (단일 선택)**: **`Role Playing`** *(거점 성장·장비 강화·길드 운영 비중이 크므로 주 장르는 `Role Playing`으로 두고, 액션성은 태그 1번으로 보완한다 [추정])*
- **권장 태그 10선 (입력 순서)**:
  1. `action-rpg` — 핵심 장르 정체성
  2. `pixel-art` — 도트 그래픽 선호층 유입 핵심 태그
  3. `hack-and-slash` — 물량 사냥 및 물약 말뚝딜 전투
  4. `tower-defense` — 4방위 성문 범람·성벽 사수 수성전
  5. `base-building` — 붉은샘 우물·산더미 창고·마을 시설 증축
  6. `dungeon-crawler` — 고블린 굴·오크 광산 등 다층 미로 던전
  7. `singleplayer` — 무과금·오프라인 1인 완결 구조
  8. `top-down` — 쿼터뷰/탑다운 시점 검색 대응
  9. `2d` — 2D 도트 렌더링 분류
  10. `fantasy` — 중세 판타지 세계관
  - *(보조 교체 후보: 모바일 웹 홍보 강조 시 `retro` 또는 `loot`와 교체 가능. 단, 생성형 AI 관련 태그는 수동 입력하지 않고 대시보드 설문으로 자동 부여되게 둔다 [확인].)*

### 6-2. 스팀 장르 및 Tag Wizard 상위 20개 배치안 [확인 / 추정]

스팀은 최소 5개 이상의 태그가 필수이며, **상위 20개 태그와 그 배치 순서(특히 최상위 5~8개)**가 스팀 추천 알고리즘이 어떤 기존 흥행작 플레이어에게 『붉은 물약』을 노출할지 결정한다(출처: https://partner.steamgames.com/doc/store/tags ) [확인]. `Indie`나 `Singleplayer`처럼 너무 범용적인 태그는 아래쪽(15~20위)으로 내리고, **'액션 RPG + 거점 건설 + 수성 디펜스 + 도트 파밍'**의 교집합을 최상단 1~8위에 집중 배치한다 [추정].

- **스팀 기본 장르 체크 (`Genres`)**: **`RPG` (주 장르 Primary)**, `Action`, `Strategy`, `Indie`

| 우선순위 구간 | 순번 | 한국어 태그명 | 스팀 공식 영문 태그 (`Tag Wizard`) | 배치 이유 및 타깃 알고리즘 연결 [추정] |
|---|---|---|---|---|
| **핵심 정체성**<br>*(최상위 1~5위 · 가중치 최고)* | **1** | 액션 RPG | **`Action RPG`** | 실시간 전투 + 캐릭터 레벨·장비 성장의 가장 정확한 주 장르다. |
| | **2** | 핵 앤 슬래시 | **`Hack and Slash`** | 수십 마리 몬스터 무리를 쓸어 담는 물량 전투와 말뚝딜 쾌감을 대변한다. |
| | **3** | 기지 건설 | **`Base Building`** | 붉은샘 우물·공용 창고·마을 시설 증축을 찾는 거점 하이브리드 팬층과 연결한다. |
| | **4** | 타워 디펜스 | **`Tower Defense`** | 성벽 사수 발판 배치와 4방위 성문 범람 수성 루프를 정확히 짚어 준다. |
| | **5** | 픽셀 그래픽 | **`Pixel Graphics`** | 시각 스타일을 즉시 명시해 도트 선호 구매층의 클릭률을 높인다. |
| **핵심 메카닉 · 시점**<br>*(상위 6~10위)* | **6** | 약탈 (전리품) | **`Loot`** | 사냥 전리품 정산, 주문서 파밍, 대장간 고강화 도전을 선호하는 유저를 겨냥한다. |
| | **7** | 던전 크롤러 | **`Dungeon Crawler`** | 8개 미로 던전 탐색과 계층 보스 토벌 구조를 반영한다. |
| | **8** | 자원 관리 | **`Resource Management`** | 물약 무게 한도, 사냥 수지 타산, 공용 창고 분배 경제의 핵심 재미를 담는다. |
| | **9** | 쿼터뷰 | **`Isometric`** | 36° 정사영 기반 대각선 시점과 성채 입체감을 설명한다. |
| | **10** | 탑다운 | **`Top-Down`** | 서구권에서 쿼터뷰·위쪽 시점 도트 ARPG를 찾을 때 함께 검색되는 필수 시점 태그다. |
| **시스템 깊이 · 분위기**<br>*(중위 11~15위)* | **11** | 파티 기반 RPG | **`Party-Based RPG`** | 모험가 길드 동행 파티 편성과 소환수 군단 지휘 요소를 반영한다. |
| | **12** | 관리 | **`Management`** | 우물 승급, 길드원 부양, 성벽 수리·외상 장부 등 영지 운영 측면을 보강한다. |
| | **13** | 클래스 기반 | **`Class-Based`** | 기사·약장수·장궁수·소환 법사 등 10가지 무기 직업 분화를 드러낸다. |
| | **14** | 2D | **`2D`** | 2D 스프라이트 기반 게임을 필터링하는 유저층을 포섭한다. |
| | **15** | 판타지 | **`Fantasy`** | 고블린·오크·오우거·해골 군단이 등장하는 고전 판타지 배경을 명시한다. |
| **보조 속성 · 플레이 형태**<br>*(하위 16~20위)* | **16** | 방치형 | **`Idler`** | 우물 오프라인 누적 생산과 연속 사냥 보조를 뜻하되, 순수 클리커 오해를 막기 위해 하위권에 둔다. |
| | **17** | 전투 | **`Combat`** | 수혈 반격·받아넘기기·보스 페이즈 등 전투 중심 구성을 보조한다. |
| | **18** | 레트로 | **`Retro`** | 고전 온라인 RPG의 물약 연타·강화 감성을 그리워하는 층에 신호를 준다. |
| | **19** | 싱글 플레이어 | **`Singleplayer`** | 대인 피로 없는 1인 전용 패키지임을 명시한다(범용 태그이므로 하위 배치). |
| | **20** | 인디 | **`Indie`** | 인디 카테고리 기본 분류용 태그다(가장 범용적이므로 20위에 배치). |
