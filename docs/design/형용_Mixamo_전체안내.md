# Mixamo 동작 받기 — 형용 전체 안내 (2026-12-03)

모델 폴더: `게임작업/rpg/붉은물약/새그림판/3D/<이름>/mixamo/`
올릴 파일: 그 안의 `<이름>_for_mixamo.fbx`

## 0. 매번 똑같은 순서 (모델 1개당)
1. mixamo.com 로그인 → 오른쪽 **UPLOAD CHARACTER** → `<이름>_for_mixamo.fbx` 올리기.
2. 턱·손목·팔꿈치·무릎·사타구니 점 찍기 → NEXT. (좌우 대칭 체크 그대로)
3. 동작 검색해서 고르고 **DOWNLOAD**.
   - Format: **FBX Binary(.fbx)**
   - Frames per Second: **30**
   - Keyframe Reduction: **none**
   - Skin: **첫 번째 파일(대기 동작)만 "With Skin"**, 나머지는 전부 **"Without Skin"**
   - 걷기·달리기는 화면의 **In Place 체크** (제자리 걷기)
4. 저장 위치와 이름
   - With Skin으로 받은 대기 동작 → `mixamo/idle_skin.fbx`
   - 나머지 → `mixamo/motions/` 폴더 (없으면 만들기) 안에 아래 표의 "저장 이름"으로
5. 다음 모델로. 한 모델 끝날 때마다 "○○ 끝" 한마디 주면 내가 바로 그림 뽑아서 보여줄게.

이름을 틀리게 저장해도 괜찮아. 폴더만 맞으면 내가 알아서 맞춰.
검색어가 안 나오면 비슷한 걸로 골라도 돼(예: Idle, Walking, Running 아무거나).

## 1. 주민·촌장 14개 — 제일 쉬움 (모델당 2개만)
beast_villager_f, beast_villager_m, dwarf_villager_f, dwarf_villager_m, elf_villager_f, elf_villager_m, orc_villager_f, orc_villager_m, scale_villager_f, scale_villager_m, orc_elder, scale_elder, dwarf_smith, peddler(약장수는 아래 2번 표도)

| 저장 이름 | Mixamo 검색어 | 비고 |
|---|---|---|
| idle_skin.fbx (With Skin) | Breathing Idle | 촌장은 Old Man Idle |
| motions/walk.fbx | Walking (In Place) | 촌장은 Old Man Walk |

## 2. 직업·경비 8개 (모델당 7개)
| 모델 | idle_skin (With Skin) | walk | run | atkA | atkB | hit | death |
|---|---|---|---|---|---|---|---|
| lancer 창술사 | Sword And Shield Idle | Walking | Running | Standing Melee Attack Horizontal | Standing Melee Attack Downward | Hit Reaction | Dying |
| mage 마법사 | Standing Idle | Walking | Running | Standing 1H Magic Attack 01 | Standing 2H Magic Attack 01 | Hit Reaction | Dying |
| wizard | Standing Idle | Walking | Running | Standing 1H Magic Attack 01 | Standing 2H Cast Spell 01 | Hit Reaction | Dying |
| crossbow 석궁 | Rifle Idle | Rifle Walk | Rifle Run | Firing Rifle | Reloading | Hit Reaction | Dying |
| thrower 투척 | Standing Idle | Walking | Running | Throw Object | Grenade Throw | Hit Reaction | Dying |
| peddler 약장수 | Breathing Idle | Walking | Running | Throw Object | Drinking | Hit Reaction | Dying |
| beast_hunter 수인 사냥꾼 | Standing Idle | Walking | Running | Standing Draw Arrow | Standing Aim Recoil | Hit Reaction | Dying |
| elf_warden 엘프 수호자 | Sword And Shield Idle | Walking | Running | Sword And Shield Slash | Sword And Shield Attack | Hit Reaction | Dying |

저장 이름: `motions/walk.fbx, run.fbx, atkA.fbx, atkB.fbx, hit.fbx, death.fbx`

## 3. 새 지역 몬스터 3개 (모델당 7개, 위와 같은 저장 이름)
| 모델 | idle_skin | walk | run | atkA | atkB | hit | death |
|---|---|---|---|---|---|---|---|
| ironWarlord 무쇠 대족장(보스) | Mutant Breathing Idle | Orc Walk | Mutant Run | Standing Melee Attack Downward | Mutant Jumping Attack | Stomach Hit | Mutant Dying |
| ironShielder 무쇠 방패병 | Sword And Shield Idle | Sword And Shield Walk | Sword And Shield Run | Sword And Shield Slash | Sword And Shield Attack | Hit Reaction | Dying |
| powderRunner 화약 돌격병 | Zombie Scratch Idle | Injured Walk | Zombie Running | Toss Grenade | Mutant Jumping Attack | Hit Reaction | Flying Back Death |

보스는 하나 더: `motions/rage.fbx` = Mutant Roaring

## 4. 기존 몬스터 11개
goblin, gobChief, rockGob, bomber, orc, orcSpear, ogre, skeleton, skelSoldier, skelarcher, ghoul
아래는 안티그라비티가 전에 만든 체크리스트 그대로야(연구노트 28의 2절). 같은 동작을 여러 몬스터가 같이 쓰는 묶음이 있어서 그대로 따라 하면 클릭 수가 줄어.

## 5. 추천 순서
1번(주민 14개, 28번 클릭) → 2번 직업 → 3번 새 몬스터 → 4번 기존 몬스터.
하루에 다 안 해도 돼. 끝난 것부터 내가 그림으로 만들어.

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

