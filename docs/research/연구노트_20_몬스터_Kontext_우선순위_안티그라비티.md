픽셀 아트 그래픽 감독 시선에서 지금 만드신 **VACE(막대 인형 영상) → Flux Kontext 3번 겹쳐 칠하기** 공정에 딱 맞춰 정리했습니다.

일정을 짤 때 계산 기준은 다음과 같습니다.
* **기본 시간:** 한 칸당 3번 칠하기 약 66초. 앞·뒤 9동작 주인공(약 110칸) = **약 2시간** / 일반 두 발 몹(앞·뒤 5동작) = **약 1.2시간** / 네 발·기병(옆모습 1방향) = **약 0.8~1.2시간** / 마을 NPC(1방향 서기 위주) = **약 15분**.
* **안전 원칙:** 네 발 짐승의 새 색깔 뼈대는 아직 VACE 시험 전이므로 **밤 1~6에는 이미 검증된 두 발 캐릭터·NPC부터 돌리고**, 낮 시간에 `plainBoar`(평원 멧돼지) 하나로 네 발 VACE 시험을 끝낸 뒤 **밤 7~9에 네 발·기병을 몰아서** 찍습니다.

---

## 1) 1~53위 우선순위표 및 『밤 1 ~ 밤 9』 제작 일정

> **순위 기준:** ① 매 판 눈에 띄는 빈도(마을·직업창·성문 > 초반 던전 > 중후반 지역) + ② 현재 땜질의 어색함(남의 그림 색바꾸기·단순 확대로 도트 깨짐) + ③ Kontext 성공 가능성(두 발 > 네 발·기병 > 뼈대 없음·초대형).

### 전체 일정 요약 (하룻밤 약 8시간 기준, 총 9일 밤)
* **밤 1 (8.0h):** 마을 상주 NPC 6인 + 성문 경비병 + 구형 그림조차 없는 약장수(남·여)·원소법사(남) — *총 10종 단숨에 해결*
* **밤 2 (8.0h):** 원소법사(여) + 약장수 수레 + 원화 준비된 주력 원거리 영웅(장궁수 남·여, 소환법사 남)
* **밤 3 (8.0h):** 소환법사(여) + 쌍검사(남·여) + 광전사(남) *(낮에 석궁수 남·여 기준 원화 확정)*
* **밤 4 (8.0h):** 광전사(여) + 창술사(남·여) + 투척도적(남)
* **밤 5 (7.8h):** 투척도적(여) + 석궁수(남·여, *영웅 20인 전원 완성!*) + 고블린 왕 *(낮에 새 네 발 뼈대 VACE 시험)*
* **밤 6 (7.7h):** 초반 지역1 보스(늪의 왕·분열체) + 망령 + 두 발 던전 보스 3종(투석 대장·광산 오우거·오크 족장)
* **밤 7 (7.6h):** 북쪽 7층 두 발 보스 2종(기사단장·리치) + 보스 기물 2종 + 투창 약탈자 + 검증 끝난 네 발 1차(평원 멧돼지·사냥개·새끼 멧돼지)
* **밤 8 (7.5h):** 네 발·기병 보스 및 초원/고원 짐승 일괄 생산(늑대 어미·큰곰 왕·들소·기마 약탈자·대초원 족장·우두머리 멧돼지·잿빛 엄니왕)
* **밤 9 (5.2h + 재뽑기 여유 2.8h):** 탑 보스 2종 + 궁수탑 사수 + 수인 모험가(남·여 2시트) + 마부의 역마차 + 전체 불량 칸 씨앗 재작업

### 1~53위 상세 우선순위표

| 순위 | 식별자 (이름) | 자주 보임 / 지금 어색한 점 | 뼈대 종류 · 성공률 | 예상 시간 | 배정 |
| :---: | :--- | :--- | :--- | :---: | :---: |
| **1** | `peddler` (남 약장수) | 직업창·길드 보급 동료 상시 노출 / 옛 그림도 없어 땜질 중 | 두 발 (원화·영상 있음) · **상** | 2.0h | **밤 1** |
| **2** | `peddlerW` (여 약장수) | 남 약장수와 동일 / 임시 색칠 티가 가장 심함 | 두 발 (원화·영상 있음) · **상** | 2.0h | **밤 1** |
| **3** | `wizard` (남 원소 법사) | 직업창·성벽·동료 / 소환법사에 파란 필터 씌워 임시 사용 중 | 두 발 (원화·영상 있음) · **상** | 2.0h | **밤 1** |
| **4** | `merchant` (물약 상인) | 마을 한복판 매 판 방문 / 1방향 서기만 있으면 즉시 교체 | 두 발 정지 · **최상** | 0.25h | **밤 1** |
| **5** | `smith` (대장장이) | 마을 대장간 매 판 방문 / 서기 1동작으로 가성비 최고 | 두 발 정지 · **최상** | 0.25h | **밤 1** |
| **6** | `alchemist` (연금술사) | 마을 연금술 작업대 상주 / 서기 1동작 | 두 발 정지 · **최상** | 0.25h | **밤 1** |
| **7** | `guildmaster` (길드장) | 길드 동료 관리 때마다 대면 / 서기 1동작 | 두 발 정지 · **최상** | 0.25h | **밤 1** |
| **8** | `captain` (경비대장) | 북쪽 망루 상시 대기(습격 때도 잔류) / 서기 1동작 | 두 발 정지 · **최상** | 0.25h | **밤 1** |
| **9** | `coachman` (마부) | 사냥터·전초기지 이동 때마다 대면 / 서기 1동작 | 두 발 정지 · **최상** | 0.25h | **밤 1** |
| **10** | `gateGuard` (성문 경비병) | 4방위 성문 상시 보초·범람 교전 / 서기+찌르기 2동작만 필요 | 두 발 짧은 동작 · **최상** | 0.5h | **밤 1** |
| **11** | `wizardW` (여 원소 법사) | 파란 필터 임시 그림 완전 퇴출 마감 | 두 발 (원화·영상 있음) · **상** | 2.0h | **밤 2** |
| **12** | `peddlerCart` (약장수 수레) | 약장수 뒤 상시 추적 / 수레 없는 약장수는 어색함 | 무생물 (부위 분리 대안) · **상** | 0.4h | **밤 2** |
| **13** | `archer` (남 장궁수) | 길드 동료·성벽 발판 1순위 인기 직업 / 옛 화풍 이질감 | 두 발 (원화·영상 있음) · **상** | 1.9h | **밤 2** |
| **14** | `archerW` (여 장궁수) | 남 장궁수와 짝 / 성벽·훈련장 노출 높음 | 두 발 (원화·영상 있음) · **상** | 1.9h | **밤 2** |
| **15** | `mage` (남 소환 법사) | 완성된 소환 해골과 세트로 쓰여 화풍 차이 눈에 띔 | 두 발 (원화·영상 있음) · **상** | 1.8h | **밤 2** |
| **16** | `mageW` (여 소환 법사) | 소환 법사 남녀 완성 | 두 발 (원화·영상 있음) · **상** | 2.0h | **밤 3** |
| **17** | `dual` (남 쌍검사) | 주력 근접 직업·동료 / 양손 무기 흔들림만 잠그면 잘 됨 | 두 발 (원화·영상 있음) · **중상** | 2.0h | **밤 3** |
| **18** | `dualW` (여 쌍검사) | 쌍검사 남녀 완성 | 두 발 (원화·영상 있음) · **중상** | 2.0h | **밤 3** |
| **19** | `berserker` (남 광전사) | 성문 수비·근접 동료 / 덩치·대도끼 윤곽이 뚜렷해 잘 뽑힘 | 두 발 (원화·영상 있음) · **상** | 2.0h | **밤 3** |
| **20** | `berserkerW` (여 광전사) | 광전사 남녀 완성 | 두 발 (원화·영상 있음) · **상** | 2.0h | **밤 4** |
| **21** | `lancer` (남 창술사) | 성문 전열·길드 동료 노출 잦음 | 두 발 (원화·영상 있음) · **중상** | 2.0h | **밤 4** |
| **22** | `lancerW` (여 창술사) | 창술사 남녀 완성 | 두 발 (원화·영상 있음) · **중상** | 2.0h | **밤 4** |
| **23** | `thrower` (남 투척 도적) | 성벽 사수·원거리 동료로 자주 보임 | 두 발 (원화·영상 있음) · **중상** | 2.0h | **밤 4** |
| **24** | `throwerW` (여 투척 도적) | 기존 원화 확정 16인 전원 완료 | 두 발 (원화·영상 있음) · **중상** | 2.0h | **밤 5** |
| **25** | `crossbow` (남 석궁수) | 직업창·성벽 발판 핵심 사수 *(낮에 기준 원화 확정 후 투입)* | 두 발 (원화 선행) · **중상** | 2.0h | **밤 5** |
| **26** | `crossbowW` (여 석궁수) | **주인공·용병 10직업 20인 전원 새 화풍 완성** | 두 발 (원화 선행) · **중상** | 2.0h | **밤 5** |
| **27** | `gobKing` (고블린 왕) | 초반 동쪽 5층 첫 던전 보스 / 졸개 확대로 도트가 굵고 흐림 | 두 발 보스(128px) · **상** | 1.8h | **밤 5** |
| **28** | `gobSlingBoss` (고블린 투석 대장) | 초반 망루 5층 보스 / 고블린 족장 확대 재탕 탈피 | 두 발 보스(128px) · **중상** | 1.8h | **밤 6** |
| **29** | `wraith` (망령) | 지하 묘지 1~6층 내내 등장 / 해골병사 반투명 땜질이라 어색 | 두 발 부유형(다리 제거) · **중상** | 1.2h | **밤 6** |
| **30** | `bossSlime` (늪의 왕 슬라임) | 마을 들판 첫 지역 보스 / 노출 최상이나 막대 뼈대 부적합 | **뼈대 없음(분리+코드 대안)** | 0.6h | **밤 6** |
| **31** | `slimeMinion` (늪 분열체) | 늪의 왕 기믹 필수 졸개 / 작은 그림+코드 탄성으로 즉시 해결 | **뼈대 없음(코드 탄성 대안)** | 0.3h | **밤 6** |
| **32** | `mineOgre` (광산 오우거) | 서쪽 광산 7층 보스 / 일반 오우거 단순 확대 상태 | 두 발 보스(128px) · **상** | 1.9h | **밤 6** |
| **33** | `orcChief` (오크 족장) | 서쪽 요새 7층 보스 / 일반 오크 확대 상태(등 군기 분리 권장) | 두 발 보스(128px) · **중상** | 1.9h | **밤 6** |
| **34** | `skelCaptain` (해골 기사단장) | 북쪽 첨탑 7층 보스 / 기사와 갑옷·대검 구조가 같아 잘 나옴 | 두 발 보스(128px) · **상** | 1.9h | **밤 7** |
| **35** | `cryptLich` (묘지기 리치) | 북쪽 묘지 7층 보스 / 해골병사 색필터 땜질 교체 시급 | 두 발 부유 보스(128px) · **중상** | 1.8h | **밤 7** |
| **36** | `orePillar` (광석 기둥) | 광산 오우거 소환 폭발물 / 정지 그림+발광 변화만으로 충분 | 무생물 기물(정지 대안) · **최상** | 0.25h | **밤 7** |
| **37** | `standard` (족장의 깃발) | 오크 족장 군기 / **임시 빨간 깃발(규칙 위반) 황금색으로 교체** | 무생물 기물(깃발만 애니) · **최상** | 0.35h | **밤 7** |
| **38** | `raiderSpear` (투창 약탈자) | 대초원 주력 적 / 오크 창병 색바꾸기라 사람 대신 오크로 보임 | 두 발 · **상** | 1.2h | **밤 7** |
| **39** | `plainBoar` (평원 멧돼지) | 감시탑 1~4층·보스 증원 / **새 네 발 뼈대 첫 실전 투입** | 네 발(옆모습 1방향) · **중상** | 0.8h | **밤 7** |
| **40** | `hound` (초원 사냥개) | 대초원 전역 분포 / 들개 색변환 탈피 | 네 발(옆모습 1방향) · **중상** | 0.8h | **밤 7** |
| **41** | `boarMinion` (잿빛 새끼 멧돼지) | 엄니왕 기믹 소환수 / 작고 단순해 네 발 공정으로 금방 끝남 | 네 발 소형(옆모습) · **상** | 0.5h | **밤 7** |
| **42** | `wolfMother` (굶주린 늑대 어미) | 남쪽 늑대 굴 5층 보스 / 일반 늑대 확대 도트 깨짐 해소 | 네 발 보스(160px, 옆) · **중상** | 1.1h | **밤 8** |
| **43** | `bearKing` (폐허의 큰곰 왕) | 남쪽 감시탑 5층 보스 / 큰곰 확대 교체(일어서기 패턴 주의) | 네 발 초대형(160px, 옆) · **중** | 1.2h | **밤 8** |
| **44** | `bison` (초원 들소) | 대초원 거점·족장 증원 / 지금 멧돼지 색필터라 모양이 전혀 다름 | 네 발(옆모습 1방향) · **중상** | 0.8h | **밤 8** |
| **45** | `raider` (기마 약탈자) | 대초원 돌진 기병 / 늑대기수 색필터라 말 대신 늑대를 타고 있음 | 기병(옆모습 1방향) · **중** | 1.0h | **밤 8** |
| **46** | `chiefBison` (대초원의 족장) | 대초원 결투장 보스 / 기수 상체+갑주 들소 분리 합성 권장 | 기병 보스(160px, 옆) · **중** | 1.3h | **밤 8** |
| **47** | `boarElite` (우두머리 멧돼지) | 후반 잿빛 고원 중간 보스 / 겹엄니·박힌 화살로 차별화 | 네 발 중형(옆모습) · **중상** | 0.9h | **밤 8** |
| **48** | `bossBoar` (잿빛 엄니왕) | 후반 지역2 주 보스 / 거대 엄니·바위 등껍질 고정 주의 | 네 발 초대형(160px, 옆) · **중** | 1.2h | **밤 8** |
| **49** | `towerSlime` (정수 왕관 슬라임) | 후반 탑1 보스 / `bossSlime` 탄성 코드 그대로 재활용 가능 | **뼈대 없음(분리+코드 대안)** | 0.5h | **밤 9** |
| **50** | `towerBoar` (광석 엄니 멧돼지) | 후반 탑2 보스 / 앞선 멧돼지 보스 모션 영상 재활용 가능 | 네 발 보스(128px, 옆) · **중상** | 1.0h | **밤 9** |
| **51** | `towerArcher` (궁수탑 사수) | 방어 시설 설치 후 상단 작은 사수 / 1방향 2동작으로 간단 | 두 발 고정 · **상** | 0.3h | **밤 9** |
| **52** | `beastfolk` / `W` (수인 남·여) | 대초원 해금 후 길드·종족 스킨 *(남·여 2시트 합산 시간)* | 두 발 남녀(6동작×2) · **중상** | 3.0h | **밤 9** |
| **53** | `coachCart` (마부의 역마차) | 마을·전초기지 배경 장식 탈것 / 정지 그림+등불·말 숨쉬기만 | 탈것 정지(대안) · **상** | 0.4h | **밤 9** |

---

## 2) 유닛마다 Kontext용 `DESC` 한 줄 (전원 영어 묘사)

> **쓰는 법:** [build_unit_k.sh](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/comfy/build_unit_k.sh)의 `($DESC)` 자리에 바로 넣는 명사구입니다. Flux Kontext는 부정 프롬프트 칸이 꺼져 있으므로(**빈 조건 처리**), **뿔·깃털 유무, 어느 손에 무슨 무기인지, 무늬 개수, 빨강 금지 문구**를 이 한 줄 안에 직접 못 박았습니다.

### 2-1. 주인공 · 용병 · 수인 (진홍색 딱 1곳만 허용, 나머지 부위 빨강 번짐 차단)

* **`peddler`** (남 약장수)
  `male apothecary peddler in matte slate quilted coat and dark brown leather apron, round cap with brass goggles on forehead and NO horns, tall rectangular wooden backpack holding glowing crimson glass potion vials ONLY, wooden pestle mallet in right hand and dark iron mortar cup in left hand, no shield, no other red or scarlet on clothes`
* **`peddlerW`** (여 약장수)
  `female apothecary peddler in matte slate quilted coat and dark leather apron, plain cloth herbalist hood with NO horns or plumes, rectangular woven backpack holding glowing crimson glass potion vials ONLY, carved wooden pestle mallet in right hand and brass mortar cup in left hand, no other red or scarlet on clothes`
* **`wizard`** (남 원소 법사)
  `male elemental wizard in midnight-navy coat-robe with brass trim, pointed dark cloth hat with NO horns, single crimson shoulder-mantle ONLY, open brass-bound spellbook in left hand and golden-amber flame with pale ice in right hand, no staff, no red or orange-red fire, no other red on robe`
* **`wizardW`** (여 원소 법사)
  `female elemental wizard in midnight-navy coat-robe with brass trim, dark updo hair with thin flat brass circlet and NO horns or hat, single crimson waist-sash ONLY, open brass-bound spellbook in left hand and golden-amber flame with pale ice in right hand, no staff, no red fire, no other red on robe`
* **`archer`** (남 장궁수)
  `male longbowman in storm-slate leather jerkin, single crimson hooded cowl ONLY with NO horns or feathers, brown arrow quiver slung on back, tall curved ashwood longbow held vertically in left hand and arrow drawn by right hand, no shield, no sword, no other red or scarlet`
* **`archerW`** (여 장궁수)
  `female longbow archer in storm-slate leather tunic, braided dark hair with NO helmet or horns, single short crimson shoulder-cloak ONLY, arrow quiver on back, tall curved ashwood longbow held vertically in left hand and arrow drawn by right hand, no shield, no other red or scarlet`
* **`mage`** (남 소환 법사)
  `male summoner mage in ankle-length obsidian-charcoal robe with pewter-silver collar, bare head or flat dark hood with NO horns, single narrow crimson ritual stole on chest ONLY, thick silver-skull book in left hand and pale lavender-white spirit flame in right hand, no red magic, no other red`
* **`mageW`** (여 소환 법사)
  `female summoner mage in ankle-length obsidian-charcoal robe with silver chain trim, single crimson mourning veil-hood ONLY with NO horns, thick silver-skull book in left hand and pale lavender-white spirit flame in right hand, no staff, no red magic, no other red on robe`
* **`dual`** (남 쌍검사)
  `male dual-blade mercenary in dark slate studded brigandine, smooth iron nasal half-helm with NO horns and NO plumes, single trailing crimson neck-scarf ONLY, single-edged curved steel saber in right hand and short reverse-grip steel dagger in left hand, NO shield, no other red`
* **`dualW`** (여 쌍검사)
  `female twin-sword duelist in tailored slate brigandine coat with smooth steel shoulder pads, high dark ponytail with NO helmet and NO horns, single crimson waist-sash ONLY, straight slender steel sword in right hand and matching parrying sword in left hand, NO shield, no other red`
* **`berserker`** (남 광전사)
  `male heavy berserker in blackened iron half-plate with thick frost-grey fur shoulder mantle, angular iron jaw-helm with NO horns and NO wings, single tattered crimson left shoulder half-cape ONLY, gripping one massive double-bladed steel greataxe with both hands, no shield, no other red`
* **`berserkerW`** (여 광전사)
  `female heavy berserker in blackened chainmail cuirass with frost-grey fur collar, thick braided dark hair with NO helmet and NO horns, single ragged crimson waist-sash ONLY, gripping one huge crescent-bladed steel greataxe with both hands, no shield, no other red`
* **`lancer`** (남 창술사)
  `male lancer soldier in cold blue-steel plate armor, smooth visored sallet helmet with NO horns and NO plumes, single narrow crimson right-shoulder capelet ONLY, gripping one long straight steel winged-spear diagonally with both hands, NO shield, no sword, no other red`
* **`lancerW`** (여 창술사)
  `female lancer soldier in sleek silver-blue plate armor, open-face steel helm with small flat side-fins and NO curved horns, tied dark hair, single short crimson capelet ONLY, gripping one long straight silver war-spear with both hands, NO shield, no other red`
* **`thrower`** (남 투척 도적)
  `male knife-thrower in crouched stance wearing charcoal-plum leather vest and silver chest bandolier of small knives, dark hair with single crimson lower-face mask-scarf ONLY and NO helmet or horns, single steel throwing dagger in right hand and three small fanned silver knives in left hand, no long sword, no other red`
* **`throwerW`** (여 투척 도적)
  `female knife-thrower in crouched stance wearing charcoal-plum leather jacket and silver chest knife-bandolier, short dark hair with NO helmet or horns, single crimson shoulder-shawl ONLY, single steel throwing dagger in right hand and three small fanned silver knives in left hand, no other red`
* **`crossbow`** (남 석궁수)
  `male crossbowman in matte slate-steel breastplate with leather hip bolt-box, wide-brimmed smooth iron kettle-helm with NO horns and NO plumes, single crimson neck-scarf ONLY, holding one heavy horizontal T-shaped steel-and-walnut crossbow with both hands, no shield, no other red`
* **`crossbowW`** (여 석궁수)
  `female crossbow sharpshooter in brass-trimmed slate-steel cuirass, smooth round steel cap-helm with NO horns and tied dark hair, single short crimson back-cape ONLY, holding one heavy horizontal T-shaped steel-and-walnut crossbow with both hands, no shield, no other red`
* **`beastfolk`** (남 수인 모험가)
  `male upright beastfolk hunter with tawny-ash fur, two pointed wolf-lynx ears on head with NO horns and NO helmet, furry tail, dark slate-blue leather vest, single crimson left armband ONLY, steel claw-gauntlet on left hand and short steel-tipped hunting spear in right hand, no other red`
* **`beastfolkW`** (여 수인 모험가)
  `slender female upright beastfolk hunter with tawny-ash fur and braided mane, two pointed lynx ears on head with NO horns and NO helmet, furry tail, dark slate-blue leather vest, single crimson left armband ONLY, steel claw-gauntlet on left hand and short hunting spear in right hand, no other red`

### 2-2. 마을 NPC · 수비병 · 수레 · 마차

* **`merchant`** (물약 상인)
  `stout medieval potion merchant in muted teal-slate wool coat and plain beige linen apron, soft round dark beret cap with NO horns, holding a small wooden crate containing two glowing crimson glass potion bottles ONLY, no weapons, no armor, no red on clothes or hat`
* **`alchemist`** (연금술사)
  `lean medieval scholar alchemist in charcoal-slate robe and long dark brown leather apron, bare head with brass goggles pushed onto forehead and NO hat or horns, round glass flask of crimson liquid in left hand ONLY and dried green herbs with iron tongs in right hand, no red on clothes`
* **`smith`** (대장장이)
  `muscular medieval blacksmith in soot-grey rolled-sleeve shirt and heavy dark brown leather apron, bare head with short dark hair and NO helmet or horns, heavy square iron hammer in right hand and black iron tongs in left hand, strictly no red, no crimson, no scarlet, no glowing red metal`
* **`captain`** (경비대장)
  `veteran guard captain in dark slate-steel breastplate over navy-grey long coat with brass shoulder trim, bare head with short grey-streaked hair and NO helmet, left hand on sheathed hip sword hilt and rolled beige parchment in right hand, NO cape, strictly no red, no crimson, no scarlet`
* **`coachman`** (마부)
  `medieval coachman in weathered dark brown layered travel cape-coat and ochre wool scarf, wide-brimmed dark brown leather hat with NO horns or feathers, coiled brown leather reins and whip in right hand and warm yellow-brass lantern in left hand, strictly no red, no crimson, no scarlet`
* **`guildmaster`** (길드장)
  `seasoned bearded guildmaster in dark plum-charcoal tailored coat with grey fur shoulder trim and small brass medal, bare head with neat hair and NO helmet or crown, thick brown leather ledger book in left hand and feather quill in right hand, strictly no red, no crimson, no scarlet`
* **`gateGuard`** (성문 경비병)
  `castle gate guard in muted blue-slate chainmail and slate cloth surcoat, smooth round iron kettle-helm with NO horns and NO plumes, oval oak-and-brass shield in left hand and tall upright steel halberd in right hand, NO cape, strictly no red, no crimson, no scarlet`
* **`towerArcher`** (궁수탑 사수)
  `castle watchtower archer in muted blue-slate padded vest with brown leather quiver on back, smooth round iron cap-helm with NO horns, compact brown wooden shortbow held in left hand drawing arrow with right hand, NO cape, strictly no red, no crimson, no scarlet`
* **`peddlerCart`** (약장수 보급 수레)
  `two-wheeled weathered oak wooden handcart with round iron-rimmed spoked wheels, matte black iron cauldron pot in center and partitioned wooden rack holding small glowing crimson glass potion vials ONLY, brass corner brackets, no characters, no red paint on wood or wheels`
* **`coachCart`** (마부의 역마차)
  `chestnut-brown draft horse in dark leather harness hitched to a four-wheeled dark oak covered wagon with plain beige canvas canopy and warm yellow-brass front lantern, no driver, strictly no red, no crimson, no scarlet anywhere`

### 2-3. 몬스터 · 대초원 습격자 · 보스 · 기물 (빨강 계열 단어 원천 봉쇄)

* **`wraith`** (망령)
  `floating undead wraith with NO legs and NO feet, tattered faded-indigo hooded shroud tapering into ghostly grey-teal mist at bottom, NO horns on hood, glowing pale cyan eyes, skeletal hands gripping a corroded bronze chain-scythe, strictly no red, no crimson, no scarlet, no purple-red glow`
* **`plainBoar`** (평원 멧돼지)
  `stocky four-legged wild field boar in side view facing right, coarse dry earth-brown fur with short tan back bristles, NO armor and NO saddle, two short upward mud-stained ivory tusks on snout, strictly no red, no crimson, no blood, no red eyes`
* **`raiderSpear`** (투창 약탈자)
  `steppe nomad spearman with bronze-tan skin, black topknot hair with turquoise bead headband and NO helmet or horns, pale sheepskin fur trim over brown leather harness, brown quiver of three javelins on back, hurling one straight bone-tipped feathered javelin with right hand, strictly no red, no crimson, no scarlet`
* **`raider`** (기마 약탈자)
  `bronze-tan steppe nomad rider with black topknot hair, NO helmet, pale sheepskin trim and mustard-ochre sash, riding a shaggy tawny-brown horse in side view facing right, swinging one single-edged curved bone-hilted steel saber in right hand, strictly no red, no crimson, no scarlet`
* **`bison`** (초원 들소)
  `massive four-legged steppe bison in side view facing right, dark earth-brown body with shaggy black mane and tall rounded shoulder hump, NO armor, exactly two thick curved ivory horns pointing forward, strictly no red, no crimson, no scarlet, no red eyes`
* **`hound`** (초원 사냥개)
  `lean four-legged steppe hunting hound in side view facing right, pale golden-straw short coat with dark muzzle and half-folded ears, plain brown leather neck collar with NO spikes, white fangs, strictly no red, no crimson, no scarlet, no red collar`
* **`slimeMinion`** (늪 분열체)
  `small flat translucent toxic jade-teal gelatinous droplet ooze, smooth wet mint highlights and tiny pale bubbles inside, NO limbs, NO eyes, NO mouth, NO crown, NO bones inside, strictly no red, no pink, no crimson, no magenta`
* **`boarMinion`** (잿빛 새끼 멧돼지)
  `small compact four-legged young ash-brown wild boar piglet in side view facing right, three distinct pale grey horizontal stripes along back, oversized head with two tiny white tusks, NO armor, strictly no red, no crimson, no pink snout`
* **`boarElite`** (잿빛 우두머리 멧돼지)
  `large four-legged alpha basalt-grey wild boar in side view facing right, tall spiky silver-ash back bristles with two broken wooden arrow shafts stuck in shoulder hide, NO metal armor, heavy double-curved ivory tusks, strictly no red, no crimson, no blood, no red eyes`
* **`bossSlime`** (`BOSS1`, 늪의 왕 슬라임)
  `colossal bell-shaped translucent toxic jade-teal gelatinous ooze mound, NO limbs and NO face, one large crooked tarnished-gold crown and bleached ivory warrior skull with corroded bronze sword suspended inside jelly, strictly no red, no crimson, no pink, no ruby gems`
* **`gobKing`** (`cave.boss`, 고블린 왕)
  `bloated towering goblin boss with sickly khaki-moss olive skin and two long pointed ears, crooked tarnished-gold crown with NO horns, dark brown boar-pelt cloak, round green cloth poison sacks on belt, gripping one massive spiked black-iron mace with both hands, strictly no red, no crimson, no scarlet`
* **`gobSlingBoss`** (`lookout.boss`, 고블린 투석 대장)
  `stocky muscular goblin commander with khaki-moss olive skin and long pointed ears, round bronze helm with brass goggles and NO horns, large woven wooden basket of dark clay pots on back, swinging a braided leather sling holding a pot with bright yellow-amber flame ONLY, strictly no red, no crimson, no red-orange fire`
* **`wolfMother`** (`den.boss`, 굶주린 늑대 어미)
  `giant gaunt four-legged frost-grey alpha she-wolf in side view facing right, visible ribcage, jagged silver-white neck mane, three broken wooden spears stuck in shoulder, NO armor, bared ivory fangs, strictly no red, no crimson, no bloodstains, no red eyes`
* **`bearKing`** (`watch.boss`, 폐허의 큰곰 왕)
  `colossal four-legged dark umber ancient bear in side view facing right, mossy grey broken stone pillar slabs and broken wooden spear shafts tangled in silver-grizzled shoulder hump, NO metal armor, huge bone-white claws, strictly no red, no crimson, no blood, no red eyes`
* **`mineOgre`** (`mine.boss`, 광산 오우거)
  `towering wide-shouldered ogre boss with muddy ochre-brown skin, bald head with NO helmet and NO horns, round belly with dark brown leather kilt, broken black iron chains on wrists, glowing warm amber-yellow ore crystals jutting from both shoulders, gripping a huge rectangular grey stone quarry-hammer, strictly no red, no crimson, no magma-red glow`
* **`orcChief`** (`fort.boss`, 오크 족장)
  `towering muscular orc warlord with ashen olive-green skin and two lower ivory jaw-tusks, bare scarred head with black topknot and NO helmet, giant ivory boar-skull shoulder pauldrons, tall black-and-burnt-gold banner on back, gripping one huge double-headed black iron greataxe, strictly no red, no crimson, no scarlet on banner or armor`
* **`cryptLich`** (`crypt.boss`, 묘지기 리치)
  `tall floating undead skeletal lich in layered tattered faded-indigo robes with NO visible feet, aged ivory skull with glowing pale cyan eyes and tall spiked verdigris-bronze crown, holding a long dark staff topped with a cyan-glowing skull lantern, strictly no red, no crimson, no scarlet, no red gems`
* **`skelCaptain`** (`spire.boss`, 해골 기사단장)
  `towering undead skeleton knight commander in heavy tarnished verdigris-bronze plate armor and tattered faded-indigo cape, verdigris-bronze great-helm with exactly two curved bronze horns, glowing pale cyan eye-slits, gripping one colossal straight ancient-bronze greatsword with both hands, NO shield, strictly no red, no crimson, no scarlet`
* **`chiefBison`** (`STEPPE_CHIEF`, 대초원의 족장)
  `bronze-tan steppe warlord wearing an ivory bison-skull headdress with two horns and mustard-gold fur cloak, riding a colossal bronze-armored dark-brown bull bison in side view facing right, holding a long steel halberd in right hand and curved white ivory horn in left hand, strictly no red, no crimson, no scarlet`
* **`bossBoar`** (`BOSS2`, 잿빛 엄니왕)
  `colossal four-legged ash-black boar boss in side view facing right, jagged dark basalt rock plates along spine with warm golden-amber cracks on shoulders, two gigantic upward-curving pale silver-ivory tusks half as long as body, strictly no red, no crimson, no lava-red glow`
* **`towerSlime`** (`TOWERS[1].boss`, 정수 왕관 슬라임)
  `large dome-shaped translucent emerald-teal gelatinous ooze, NO limbs and NO face, sharp glowing pale-mint crystal crown embedded on top and bright cyan swirling core inside, strictly no red, no crimson, no pink, no magenta`
* **`towerBoar`** (`TOWERS[2].boss`, 광석 엄니 멧돼지)
  `large four-legged slate-grey boar mini-boss in side view facing right, sharp angular pale ice-blue crystal clusters growing along spine, two angular gleaming blue-white crystal tusks, NO metal armor, strictly no red, no crimson, no purple-red`
* **`orePillar`** (`ore`, 광석 기둥)
  `jagged hexagonal dark grey basalt rock pillar jutting diagonally from ground, glowing warm golden-amber cracks and veins along stone surface, no characters, no face, strictly no red, no crimson, no lava-red or orange-red glow`
* **`standard`** (`flag`, 족장의 깃발)
  `tall vertical blackened-iron war pole topped with a bleached ivory beast skull and two horns, tattered burnt-ochre and mustard-gold hide banner with black tribal markings blowing to the right, brass chains, no characters, strictly no red, no crimson, no scarlet`

---

## 3) 뼈대 없는 것(슬라임·기물)과 큰 보스 맞춤 대안

막대 인형 길잡이(VACE) + 768px Kontext 3번 칠하기는 **사람처럼 팔다리가 달린 중형 유닛**에 최적화되어 있습니다. 슬라임이나 거대 보스에 똑같이 쓰면 점액 속 왕관이 매 프레임 녹아내리거나, 큰 무기와 등 장식이 팔과 엉켜 뭉개집니다. 아래 **4가지 우회법**을 쓰면 시간은 절반 이하로 줄고 결과물은 훨씬 깔끔합니다.

### ① 슬라임 3종 (`slimeMinion`, `bossSlime`, `towerSlime`): 「속 알맹이 분리 + 늘이기·찌그러뜨리기」
* **왜 VACE가 안 맞나:** 관절이 없어 막대 인형을 넣으면 팔다리가 돋아나고, 반투명 점액 속 해골·금관(`bossSlime`)이나 마력 핵(`towerSlime`)을 매 프레임 다시 칠하면 속 내용물이 지글거리며 바뀝니다.
* **해결법 (2겹 분리 + 코드 탄성):**
  1. **겉 점액 몸통 1장**(필요하면 기본·납작·길쭉 3장만 Kontext로 생성)과 **속에 들어갈 금관·해골·수정 왕관 1장**을 따로 그립니다.
  2. 게임 코드(또는 시트 생성 파이썬 스크립트)에서 바닥 중심을 고정한 채 점액 몸통만 **숨쉬기·이동 시 가로 1.08배·세로 0.92배 ↔ 가로 0.93배·세로 1.08배**, **점프 찍기(`slam`) 시 공중에서 세로 1.25배 → 착지 순간 가로 1.35배·세로 0.65배**로 찌그러뜨립니다.
  3. **핵심 요령:** 속에 떠 있는 금관·해골은 찌그러뜨리지 않고 **원래 모양 그대로 0.1초쯤 늦게 위아래로만 까딱거리게** 겹쳐 그리면, 진짜 젤리 속에 단단한 유물이 들어 있는 느낌이 완벽하게 살아납니다. (도트 크기가 뭉개지지 않게 작은 캔버스에서 이웃 픽셀 방식으로 변형해 찍습니다.)

### ② 등 장식·기병·수레 (`orcChief`, `chiefBison`, `peddlerCart`, `coachCart`, 기물 2종): 「부위별 나눠 그리기」
* **오크 족장(`orcChief`):** 등 뒤의 긴 황금 군기를 몸통과 한 장에 그리면, 양손 대도끼를 크게 휘두를 때 Kontext가 도끼 자루와 깃대를 하나로 합쳐 버립니다. **몸통 시트에는 깃발을 빼고**, `standard`(족장의 깃발) 그림을 축소해 등 뒤 레이어에 살짝 흔들리게 붙이세요.
* **대초원의 족장(`chiefBison`):** 사람(창·뿔피리) + 거대 들소를 한 덩어리로 VACE에 넣으면 팔과 뿔이 엉킵니다. **아래쪽 갑주 들소(네 발 옆모습 달리기·서기)**와 **위쪽 족장 상체(창 찌르기·뿔피리 불기)** 두 조각으로 나눠 그린 뒤 안장 위치에 얹으면 단번에 해결됩니다.
* **약장수 수레(`peddlerCart`)·역마차(`coachCart`):** 바퀴를 Kontext로 매번 다시 칠하면 바퀴가 찌그러집니다. **수레 몸통 정지 그림 1장 + 둥근 나무 바퀴 회전 4장 + 약탕 솥 불꽃/등불 깜빡임 3장**을 겹치면 도트가 칼같이 유지됩니다.
* **광석 기둥(`orePillar`)·족장의 깃발(`standard`):** 돌기둥 본체와 쇠창대는 정지 1장으로 고정하고, 금 간 호박빛 밝기(`orePillar`)와 천 자락(`standard`) 부분만 3~4장 덧칠해 뽑습니다.

### ③ 큰 보스 공통: 「칸 크기 128px·160px 확장 + 특수 패턴은 핵심 2장만」
* **칸 넓히기:** 키가 1.5~2.0배인 보스를 기본 96px 칸에 구겨 넣으면 도트가 뭉개지거나 게임에서 억지 확대되어 흐릿해집니다. [art_dir.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/art_dir.js#L259)가 유닛별 칸 크기를 지원하므로 **중형 보스는 `128px`, 초대형 보스(`bossSlime`, `wolfMother`, `bearKing`, `chiefBison`, `bossBoar`)는 `160px`** 칸으로 잡고 도트 굵기는 일반 몬스터와 1:1로 맞춥니다.
* **특수 패턴 가성비화:** 보스 고유 기술 3~4가지를 전부 8장짜리 영상으로 뽑으려 하면 자세가 무너집니다. **서기·걷기·기본 공격·맞기·쓰러짐**만 정식 공정으로 뽑고, `포효`·`땅 찍기`·`독파동`·`기절` 같은 패턴은 **힘 모으는 자세 1장 + 터뜨리는 자세 1장**만 Kontext로 선명하게 뽑은 뒤 게임 안의 땅 울림·파편·충격파 연출([boss_parts.js](file:///Volumes/Workspace/게임작업/rpg/붉은물약/game/js/boss_parts.js))과 맞물리게 하는 편이 타격감도 훨씬 좋습니다.

### ④ 다리 없는 부유형 (`wraith`, `cryptLich`): 「막대 인형 하체 삭제 + 위아래 둥실거림」
* 막대 인형에 다리 두 짝을 그대로 두면 유령 옷자락 밑에 구두나 다리 뼈가 억지로 생깁니다. VACE 길잡이에서 **허리 아래 다리 선을 지우고 역삼각형 치마 도형**만 넣은 뒤, 시트를 조립할 때 프레임마다 세로 위치만 `0 → -2px → -4px → -2px`로 살짝 띄워 주면 자연스럽게 떠다니는 망령·리치가 됩니다.

---

## 4) 흔한 실패 4가지와 실전 대처법

지금 쓰시는 스크립트([build_unit_k.sh](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/comfy/build_unit_k.sh), [to_sprite.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/comfy/to_sprite.py)) 구조에 바로 적용할 수 있는 처방입니다.

### ① 무기가 사라지거나 엉뚱한 무기로 바뀔 때
* **기준 그림:** `<유닛>_a.png`와 `<유닛>_back.png`에서 무기가 몸통에 겹치지 않고 **회색 배경 위로 무기 전체 모양이 100% 또렷하게 빠져나와 있는 그림**을 써야 합니다. 강철 칼날이 회색 배경과 밝기가 비슷하면 잘 지워지므로, 기준 그림 무기 테두리에 짙은 외곽선과 밝은 반사광 한 줄을 꼭 넣어 주세요.
* **프롬프트:** 지금 뒷모습용 문장(`PB`)에 기사 시험 때 쓴 **`red cape`**와 **`longsword and shield`가 고정 문구로 박혀 있으면** 다른 직업·몬스터 뒷모습에서도 갑자기 칼·방패와 빨간 망토가 튀어나오거나 원래 무기가 지워집니다! 뒷모습 문장의 무기·망토 부분도 `$DESC` 내용과 일치하게 풀어 주고, 어느 손에 쥐었는지(`in right hand`)까지 적습니다.
* **denoise:** 빠르게 휘두르는 프레임에서 칼이 흐려져 날아가면 앞모습 1차 `denoise`를 **`0.65 → 0.56~0.58`**로 낮춰 입력 영상의 무기 흔적을 살립니다. 뒷모습(`0.8`)에서 무기가 증발하면 **`0.8 → 0.72~0.75`**로 한 단계 내리세요. (입력 프레임에 무기 위치 색 선을 한 줄 덧칠해 넣으면 거의 100% 살아납니다.)
* **씨앗(Seed):** 무기가 날아간 칸은 3번 다 돌리지 말고 **1차 결과물(`_k1.png`, 22초)**만 씨앗 `41, 43, 53` 등으로 먼저 뽑아 칼이 살아 있는 씨앗을 고른 뒤 2·3차를 이어서 돌리세요.

### ② 동작마다 몸 크기가 들쭉날쭉하거나 발이 뛸 때
* **기준 그림:** 앞모습(`_a.png`)과 뒷모습(`_back.png`) 기준 그림의 **정수리~발끝 픽셀 키를 똑같이** 맞춰 두세요. 뒷모습 기준 그림이 조금만 더 커도 `denoise 0.8`에서 뒷모습 전체가 부풀어 오릅니다.
* **프롬프트:** `full body from head to feet, compact 5-head-tall proportions`를 유지하고, 상반신 확대를 유도하는 단어(`portrait`, `upper body`)는 피합니다.
* **denoise · 변환 배율:** 팔을 높이 들거나 긴 창을 찌를 때 자동 크기 맞춤을 쓰면 몸통이 작아집니다. [to_sprite.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/comfy/to_sprite.py)에 넣는 **고정 배율(`SCALE`, 예: `0.20`)을 반드시 `idle`(서기) 기준으로 한 번 정해서 모든 동작에 똑같이 고정**하고, 뒷모습 몸집이 앞모습보다 커지면 뒷모습만 `SCALE`을 `0.185~0.19`처럼 살짝 줄여 맞춥니다.
* **씨앗:** 망토 자락이나 마법 연기가 옆으로 과하게 퍼져서 발 중심점이 한쪽으로 쏠린 칸만 다른 씨앗으로 교체합니다.

### ③ 색이 물 빠지듯 흐려지거나, 검은 옷에 구멍이 나거나, 적에게 빨강이 튈 때
* **기준 그림:** [to_sprite.py](file:///Volumes/Workspace/게임작업/rpg/붉은물약/도구/comfy/to_sprite.py#L28-L30)가 **채도가 낮은 어두운 회색(`sat < 26`)을 바닥 그림자로 보고 투명하게 지우기 때문에**, `mage`·`wraith`·`alchemist`·흑철 갑옷 보스를 순수 먹회색으로 그리면 몸통에 구멍이 뚫립니다. 기준 그림의 검은 옷·검은 쇠에는 반드시 **남보라·청회색·황토 빛깔을 살짝 섞어** 채도를 확보하세요.
* **프롬프트:** Flux Kontext는 부정 프롬프트가 안 먹히므로 막연히 `no red`만 쓰기보다 **`warm amber-yellow fire ONLY with no red or crimson`**처럼 **대체할 색 + 빨강 금지어**를 한 묶음으로 적어야 빨강 번짐이 막힙니다.
* **denoise · 후처리:** 3번 겹쳐 칠하면서 회색 배경 물이 들어 채도가 죽으면 마지막 3차 `denoise`를 **`0.55 → 0.45~0.48`**로 낮추고 `guidance`를 **`3.0 → 3.4`**로 살짝 올립니다. 몬스터는 완성된 같은 세력 팔레트(`goblin_pal.png`, `orc_pal.png` 등)로 마지막에 색을 한 번 묶어 주면 가장 확실합니다.
* **씨앗:** 적의 눈빛이나 폭발물에 빨간 점 하나가 튄 칸은 씨앗만 바꿔도 바로 황금색·청록색으로 돌아옵니다.

### ④ 없던 뿔·날개·어깨 가시가 갑자기 돋아날 때
* **왜 생기나:** 1차 칠하기(`0.65` 또는 `0.8`)에서 투구 모서리에 작은 삐침 하나만 생겨도, 2차(`0.6`)·3차(`0.55`)가 그걸 "뿔"로 오해해 점점 크고 선명한 뿔로 키워 버립니다.
* **기준 그림:** 기준 그림 머리·투구·어깨 바깥 테두리의 자잘한 돌기나 배경 얼룩을 깨끗한 회색으로 지워 매끈한 윤곽으로 만들어 둡니다. 반대로 원래 뿔이 있는 유닛(`bison`, `skelCaptain`, `chiefBison`)은 뿔 개수와 방향이 기준 그림에서 한눈에 보여야 여분 뿔이 안 생깁니다.
* **프롬프트:** 단순히 `helmet`이라고 쓰지 말고 **`smooth round iron helmet with NO horns, NO wings, and NO crest`**처럼 **매끈한 형태 단어(`smooth`, `round`, `flat`) + `NO horns`**를 같이 박아 넣습니다.
* **denoise · 씨앗:** 뿔이 솟는 원인은 90% 이상 **1차 패스 씨앗**입니다. 뿔이 자주 튀는 유닛은 1차 `denoise`를 `0.60`(뒷모습은 `0.75`)으로 살짝 낮추고, 뿔이 난 칸만 **1차 씨앗(`SD[1]`)을 다른 번호로 바꿔 `_k1.png`(22초)에서 투구가 둥글게 나온 것만 통과**시키면 시간 낭비 없이 깔끔하게 잡힙니다.
