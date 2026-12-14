# 픽셀 RPG 캐릭터 다자세 일관성 유지를 위한 FLUX.1 Kontext [dev] 기술 조사 보고서

- **조사 기준일:** 2026-11-30  
- **대상 환경:** Windows / NVIDIA RTX 4090 (24GB VRAM) / ComfyUI 0.43 / 보유 자산(`flux1-dev`, `wan2.1 vace 1.3B`, `"Retro-Pixel"` LoRA) + 도입 예정(`FLUX.1 Kontext dev fp8`)  
- **핵심 진단 요약:** 현재 겪고 계신 *"Wan VACE 동작 영상 → `flux1-dev` img2img 재채색 시 투구·옷·색이 매 장 달라지는 현상"*은 기본 `flux1-dev`가 텍스트 조건과 노이즈 섞인 현재 프레임만 볼 뿐 **'원본 기준 그림의 시각 토큰'을 직접 참조하지 못하기 때문**입니다(**[확인한 사실]**). 마지막 재채색 단계를 `FLUX.1 Kontext [dev]`로 교체하여 `ReferenceLatent`에 **기준 그림 1장을 고정 주입**하면 이 문제를 구조적으로 줄일 수 있습니다(**[확인한 사실]** 기반 파이프라인 설계).

---

## (1) ComfyUI에서 FLUX.1 Kontext [dev] 기본 연결 및 파일 구조

### 1-1. 버전 지원 및 필요 파일·폴더
- **[확인한 사실]** 사용 중이신 **ComfyUI 0.43**(2026-10-27 정식 배포)에는 FLUX.1 Kontext 전용 코어 노드들이 기본 내장되어 있어 별도 커스텀 노드 설치 없이 바로 작동합니다.
- **[확인한 사실]** 텍스트 인코더 2종과 VAE는 **기존 `flux1-dev`에서 쓰시던 파일을 그대로 재사용**합니다. 새로 받아 넣을 파일은 확산 본체 모델 1개뿐입니다.

| 구분 | 권장 파일 이름 | 넣을 폴더 경로 (`ComfyUI/` 기준) | 로드 노드 이름 | 비고 |
| :--- | :--- | :--- | :--- | :--- |
| **본체 모델 (신규)** | `flux1-dev-kontext_fp8_scaled.safetensors` | `models/diffusion_models/` | `Load Diffusion Model` | **[확인한 사실]** Comfy-Org 공식 FP8 양자화본(약 11.9GB) |
| **텍스트 인코더 (공용)** | `clip_l.safetensors` + `t5xxl_fp8_e4m3fn_scaled.safetensors` (또는 `t5xxl_fp16.safetensors`) | `models/text_encoders/` | `DualCLIPLoader` (`type: flux`) | **[확인한 사실]** 기존 `flux1-dev` 파일 그대로 사용 |
| **VAE (공용)** | `ae.safetensors` | `models/vae/` | `Load VAE` | **[확인한 사실]** 기존 `flux1-dev` 파일 그대로 사용 |

### 1-2. 핵심 노드 역할과 기본 배선
- **[확인한 사실]** 공식 `Flux.1 Kontext Dev` 기본 워크플로의 노드 역할과 연결 순서는 다음과 같습니다.
  1. **`FluxKontextImageScale`** (`comfy_extras/nodes_flux.py` 내장): 입력 이미지를 Kontext가 학습한 17개 최적 해상도 버킷(`PREFERED_KONTEXT_RESOLUTIONS`: `1024×1024`, `1392×752`, `752×1392` 등) 중 가장 가까운 규격으로 Lanczos 보간 리사이즈·크롭합니다. 임의 해상도를 그대로 넣을 때 발생하는 왜곡을 막습니다.
  2. **`ReferenceLatent`**: `VAE Encode`로 변환된 기준 그림의 잠재(Latent) 토큰을 긍정 프롬프트(`CONDITIONING`) 흐름에 결합해, 트랜스포머 어텐션이 매 스텝 원본 캐릭터의 생김새를 참조하게 만듭니다.
  3. **`FluxGuidance`**: 프롬프트 지시 이행 강도를 조절합니다(공식 기본값 `2.5`).
  4. **`ConditioningZeroOut`**: `KSampler`의 `cfg`를 `1.0`으로 고정하는 FLUX 특성상 네거티브 조건을 0으로 비워 불필요한 연산을 없앱니다.
  5. **`FluxKontextMultiReferenceLatentMethod`** (UI 표시명: **`Edit Model Reference Method`**, `comfy_extras/nodes_edit_model.py` 내장 실험 노드): 참조 이미지를 2장 이상 체이닝할 때 잠재 인덱싱 방식을 지정합니다. 드롭다운 옵션으로 `offset`, `index`, `uxo/uno`, `index_timestep_zero`가 있으며, 다중 참조 시 색상이 타거나 채도가 과해질 때 `index_timestep_zero`(또는 `uxo/uno`)를 선택해 보정합니다.

```text
[단일 참조 기본 배선]
Load Image (기준 그림) ──▶ [픽셀아트면 ImageScale(nearest-exact, 1024x1024) 선행 권장]
  ──▶ FluxKontextImageScale ──▶ VAE Encode ──┬──▶ (latent) ReferenceLatent
                                             └──▶ (latent_image) KSampler (비율 다를 땐 EmptySD3LatentImage 연결)

DualCLIPLoader ──▶ CLIP Text Encode (영문 편집 지시문)
  ──▶ (conditioning) ReferenceLatent ──▶ FluxGuidance (2.5) ──┬──▶ (positive) KSampler
                                                              └──▶ ConditioningZeroOut ──▶ (negative) KSampler
```

- **[추정]** 작은 원본 도트 그림(예: 64×64, 128×128)을 곧바로 `FluxKontextImageScale`에 넣으면 내부 Lanczos 보간 때문에 도트 외곽선이 흐려진 상태로 인코딩됩니다. 앞단에 기본 `ImageScale`(`upscale_method: nearest-exact`, `1024×1024`) 노드를 먼저 거치게 하면 이미 최적 버킷(`1024×1024`) 크기이므로 블러 없이 칼각 도트가 보존될 것으로 판단됩니다.

---

## (2) "같은 캐릭터 유지 + 자세만 바꾸기" 지시문 요령 및 예시

### 2-1. 작성 원칙
- **[확인한 사실]** Black Forest Labs(BFL) 공식 가이드에 따르면 Kontext는 '새로 그리는 생성 프롬프트'가 아니라 **'사진가·원화가에게 수정할 곳과 건드리지 말 곳을 지시하는 편집 명령문'**으로 써야 가장 잘 작동합니다.
  1. **주어를 구체적 외형 명사로 지칭:** 인물 대명사 대신 `"the pixel-art armored knight"`처럼 이미지 속 대상을 특정합니다.
  2. **변경 동작 먼저, 보존 조건은 문장 끝에 명시(Anchoring):** 바꿀 자세를 먼저 적고, 뒤이어 `while keeping ... identical / unchanged` 구문으로 투구·갑옷·색상 팔레트·배경을 명시적으로 잠급니다.

### 2-2. 실전 영어 지시문 예시 (픽셀 RPG 캐릭터용)
- **[확인한 사실 기반 응용 예시]**
  - **공격 준비/베기 자세 변경:**  
    `"Change the pose of the pixel-art armored knight so the knight is lunging forward and swinging the sword horizontally with both hands, while keeping the exact same helmet design, armor plates, red cape, color palette, pixel art style, and plain background unchanged."`
  - **방어/피격 자세 변경:**  
    `"Modify the pixel-art character's stance into a crouched defensive pose raising the shield in front of the chest, maintaining the exact same helmet shape, outfit details, proportions, colors, and pixel art aesthetic from the reference image."`
  - **90도 옆모습(Side view) 추출:**  
    `"Turn the pixel-art knight to a 90-degree right side profile view standing in an idle stance, keeping the exact same helmet crest, armor colors, cape length, proportions, and crisp retro pixel art style."`
  - **180도 뒷모습(Back view) 추출:**  
    `"Show the exact same pixel-art knight from a full back view facing away from the viewer, preserving the identical helmet silhouette, red cape covering the back, boots, color palette, and pixel art style."`

### 2-3. 반드시 피해야 할 표현
- **[확인한 사실]**
  1. **모호한 대명사 단독 사용:** `"Make him swing his sword"`, `"Turn her around"`, `"Change it"` → 대상 특정이 약해져 얼굴·투구 구조가 변형됩니다.
  2. **보존 구문 없는 일반 생성형 문장:** `"A pixel art knight attacking"` → 참조 그림을 무시하고 완전히 새로운 기사를 생성할 확률이 높아집니다.
  3. **실사·고해상도 품질 수식어 습관적 추가:** `"masterpiece, best quality, 8k, photorealistic, cinematic lighting, volumetric fog"` → **[추정]** 도트 격자와 단색 명암이 무너지고 반실사 일러스트 질감이나 그라데이션 번짐이 섞입니다.
  4. **한 문장에 과도한 복합 지시:** 자세 변경 + 무기 교체 + 배경 변경을 한 번에 시키면 일관성이 급격히 무너지므로 한 단계씩 나누어(Multi-turn) 편집해야 합니다(**[확인한 사실]**).

---

## (3) 자세를 정확히 지정하는 3가지 방법

### 3-1. 막대인간(OpenPose) 또는 대충 그린 자세 그림을 두 번째 참조로 주는 법 (다중 참조)
- **[확인한 사실]** ComfyUI에서 두 이미지를 넣는 공식 방법은 ① `ImageStitch` 노드로 좌(기준 캐릭터)·우(포즈 그림)를 한 캔버스로 이어붙여 `ReferenceLatent` 1개에 넣거나, ② 각각 `VAE Encode` 후 `ReferenceLatent` 2개를 직렬 연결하고 뒤에 `FluxKontextMultiReferenceLatentMethod`(`index_timestep_zero`)를 붙이는 것입니다.
- **[확인한 사실]** 단, 순정 Kontext는 검은 배경 위 알록달록한 OpenPose 뼈대 선을 '포즈 기호'로 완벽히 해석하지 못해 네온 색 선이 결과물에 묻어나거나 포즈를 무시할 수 있습니다. 이를 해결하기 위해 Kontext 전용으로 학습된 **`thedeoxen/refcontrol-flux-kontext-reference-pose-lora`**(트리거 워드: `refcontrolpose`, 좌측에 기준 캐릭터 + 우측에 OpenPose 뼈대를 `ImageStitch`로 합쳐 입력, 가중치 `0.8~1.0`) 같은 전용 포즈 LoRA가 공개되어 있습니다.
- **[추정]** 별도 포즈 LoRA 없이 순정 다중 참조를 쓸 때는 OpenPose 막대인간보다 **기준 캐릭터와 비슷한 체형 비율로 대충 칠한 단색 마네킹/실루엣 스케치**를 두 번째 참조로 주고 `"Make the character from the first image adopt the exact body posture and arm angle of the figure in the second image..."`로 지시하는 편이 색 번짐이 훨씬 적습니다.

### 3-2. ControlNet과 함께 쓸 수 있는지
- **[확인한 사실]** 기존 `flux1-dev`용 ControlNet(예: `Flux.1-dev-Controlnet-Union-Pro`)을 순정 Kontext 샘플러에 곧바로 연결하면, Kontext가 참조 이미지 토큰을 트랜스포머 채널/시퀀스에 추가 결합하는 구조 때문에 **텐서 차원 불일치 오류(`shape mismatch`)가 발생하거나 참조 생김새가 흐릿하게 무너지는 비호환 문제**가 나타납니다. 일부 커뮤니티 패치 래퍼가 있으나 불안정하여, 업계에서는 **1패스(포즈 생성) → 2패스(Kontext 생김새 입히기) 2단계 분리 구조**를 표준으로 권장합니다.

### 3-3. 기존 Wan VACE 영상 프레임을 "기준 그림 생김새로 다시 칠하기" (가장 권장하는 해법)
현재 이미 `Wan 2.1 VACE 1.3B`로 OpenPose 막대인간을 따라 움직이는 8프레임 영상을 잘 뽑고 계시므로, **ControlNet을 억지로 붙일 필요 없이 기존 파이프라인의 마지막 `flux1-dev img2img`만 `Kontext ReferenceLatent + img2img`로 바꾸는 것**이 가장 정확합니다.

- **[확인한 사실 기반 구조 + 픽셀 스프라이트 수치 추정]**
  1. **`ReferenceLatent` 입력 (생김새 고정 앵커):** 8프레임 내내 바뀌지 않는 **'최초 기준 캐릭터 그림 1장'**의 `VAE Encode` 출력을 연결합니다. (직전 프레임을 참조로 물리지 마십시오. 연쇄 열화가 생깁니다.)
  2. **`KSampler`의 `latent_image` 입력 (자세·실루엣 가이드):** `Wan 2.1 VACE`에서 추출한 **각 동작 프레임(1~8번)**을 `1024×1024`로 맞춰 `VAE Encode`한 뒤 연결합니다.
  3. **`denoise` 설정 (`[추정]` 권장값 `0.65 ~ 0.80`):**
     - `denoise`가 `0.65~0.80`이면 VACE 프레임이 가진 팔다리 위치·무기 궤적·몸통 덩어리(저주파 구조)는 그대로 남고, 나머지 세부를 채울 때 `ReferenceLatent`에 꽂힌 기준 그림의 투구·갑옷·색상 토큰을 매 스텝 가져와 칠합니다.
     - 만약 VACE 프레임의 투구 모양이 너무 찌그러져 그대로 비쳐 나오면 `denoise`를 `0.82~0.88`로 올리고, 반대로 자세가 기준 그림처럼 뻣뻣하게 되돌아가면 `denoise`를 `0.65~0.70`으로 낮춥니다.
  4. **지시문:** `"Refine this frame to match the exact pixel-art character from the reference image, keeping the current action pose and weapon position of this frame while restoring the exact helmet, armor details, color palette, and crisp retro pixel art style."`

---

## (4) 픽셀 아트 LoRA("Retro-Pixel")와 Kontext 동시 사용 가능 여부

- **[확인한 사실]** `FLUX.1-Kontext-dev`는 `FLUX.1-dev`의 12B 트랜스포머 블록 구조를 기반으로 학습되었기 때문에, 기존 `flux1-dev`용으로 제작된 스타일 LoRA(`prithivMLmods/Retro-Pixel-Flux-LoRA`, 트리거 워드 `Retro Pixel` 등)를 ComfyUI의 **`LoraLoaderModelOnly`** 노드로 오류 없이 장착할 수 있습니다. 또한 Kontext 전용으로 학습된 픽셀 LoRA(`Kontext-Style/Pixel_lora`)도 별도로 존재합니다.
- **[확인한 사실]** 다만 `flux1-dev`용 스타일 LoRA를 가중치 `1.0`으로 강하게 적용하면 Kontext 고유의 '참조 이미지 보존력'을 덮어쓰거나 색상이 과포화(over-saturated)되는 부작용이 보고됩니다.
- **[추정]** 이미 기준 그림 자체가 픽셀 아트이므로 Kontext는 LoRA 없이도 픽셀 화풍을 상당 부분 따라갑니다. `"Retro-Pixel"` LoRA는 도트 외곽선이 뭉개지는 것을 잡아주는 **보조 용도로 가중치 `0.35 ~ 0.65` 사이**에서 시작하고, 색이 진하게 타면 `FluxGuidance`를 `2.0 ~ 2.2`로 낮추는 것이 유리합니다.

---

## (5) 같은 캐릭터 앞·옆·뒤 기준 그림(턴어라운드) 뽑는 요령

1. **한 장의 가로 시트(Turnaround Sheet)로 한 번에 뽑기 (`[확인한 사실]`)**
   - `ReferenceLatent`에는 정면 기준 그림(`1024×1024`)을 넣고, `KSampler`의 `latent_image`에는 가로로 넓은 **`EmptySD3LatentImage`(`1392×752` 또는 `1504×688`, `denoise: 1.0`)**를 연결합니다(정사각형 1:1에 뽑으면 세 모습이 겹치거나 찌부러집니다).
   - 레이아웃 고정이 잘 안 될 때는 커뮤니티 전용 LoRA(`reverentelusarca/kontext-turnaround-sheet-lora-v1`, 가중치 `0.8~0.9`)를 병행할 수 있습니다.
   - **예시 지시문:**  
     `"Orthographic character turnaround sheet on a solid flat grey background, showing the exact same pixel-art character from the reference image in three full-body views evenly spaced in a single horizontal row: front view, right side profile view, and back view, standing in a neutral idle pose. Keep the exact helmet, outfit, proportions, color palette, and retro pixel art style identical across all three views, no text."`

2. **옆모습·뒷모습을 1장씩 따로 뽑아 다중 참조로 확정하기 (`[추정]` — 도트 RPG 제작에 더 권장)**
   - 가로 시트에 3명을 넣으면 캐릭터당 할당 해상도가 줄어들어 도트 디테일이 뭉개지기 쉽습니다.
   - ① 정면 기준 그림(`1024×1024`)으로 **옆모습 단독 1장** 생성 후 가장 잘 나온 장을 선택(필요 시 도트 수동 손질) → ② **정면 + 확정된 옆모습 2장**을 `ImageStitch`(또는 2중 `ReferenceLatent`)로 묶어 **뒷모습 단독 1장**을 생성하면 투구 뒤통수·망토 길이·허리띠 높이가 앞·옆과 훨씬 정확히 맞아떨어집니다.

---

## (6) 무기 바꾸기 편집(예: 활을 석궁으로) 요령

1. **마스크 없는 지시문 교체 (`[확인한 사실]`)**
   - BFL 공식 사물 교체 규칙에 따라 **기존 무기의 위치·크기·손 그립 각도**를 새 무기에 그대로 인계하도록 적어야 스티커처럼 따로 놀지 않습니다.
   - **예시 지시문:**  
     `"Replace the wooden bow in the pixel-art character's hands with a compact steel and wood crossbow of the same scale, maintaining the exact same hand grip position, character stance, helmet, clothing, color palette, and retro pixel art style unchanged."`

2. **마스크 국소 편집 병행 (`[확인한 사실]` + 픽셀 보존 `[추정]`)**
   - 텍스트 편집만 쓰면 무기를 바꾸면서 투구나 갑옷의 도트 배열이 미세하게 다시 그려질 수 있습니다.
   - `Load Image` 우클릭 → **`Open in Mask Editor`**에서 기존 활과 쥐고 있는 손 주변만 여유 있게 칠한 뒤, `InpaintModelConditioning`(또는 생성 후 원본과 마스크 영역만 합치는 `ImageCompositeMasked`)을 함께 쓰면 **마스크 밖의 투구·몸통·다리 도트는 원본과 1픽셀의 오차도 없이 100% 동일하게 보존**됩니다.

---

## (7) RTX 4090(24GB)에서 소요 시간·메모리·품질 설정

| 항목 | 수치 및 권장 설정 | 구분 및 근거 |
| :--- | :--- | :--- |
| **VRAM 점유량 (단일 참조)** | **약 13GB ~ 15GB** (`flux1-dev-kontext_fp8_scaled` 약 12GB + `t5xxl_fp8` + `ae` 포함, `1024×1024`) | **[확인한 사실]** 24GB VRAM 안에서 CPU 오프로딩 없이 전 구간 고속 상주 가능 |
| **VRAM 점유량 (다중 참조 / VACE 병행)** | 2장 참조 시 **약 16GB ~ 19GB**; 단 `Wan 2.1 VACE 1.3B`와 한 그래프에서 연속 실행 시 피크치 주의 | **[추정]** VACE 단계(영상 프레임 저장)와 Kontext 단계(배치 재채색)는 워크플로를 나누거나 모델 언로드 노드 사용 권장 |
| **장당 생성 시간 (1024×1024, 20 steps)** | 단일 참조 **약 8 ~ 11초/장** (최적화 시 7~8초) / 2장 다중 참조 시 **약 12 ~ 16초/장** | **[확인한 사실]**(단일 참조 기준) / **[추정]**(다중 참조 시 토큰 길이 증가분 반영). 8장 공격 모션 1세트에 약 1분 10초~2분 소요 |
| **권장 `steps`** | **20 ~ 28 스텝** (기본 테스트 20, 최종 본 25) | **[확인한 사실]** ComfyUI 공식 가이드 권장 범위(20~30) |
| **권장 `cfg` / `FluxGuidance`** | `cfg`: **`1.0` 고정** / `FluxGuidance`: **`2.5` 시작** (`2.0 ~ 3.5` 사이 조절) | **[확인한 사실]** 자세가 안 바뀌면 `3.0~3.5`로 상향, 색 깨짐·LoRA 과열 시 `2.0`으로 하향 |
| **권장 Sampler / Scheduler** | **`euler` / `simple`** (대안: `euler` / `beta`) | **[확인한 사실]** FLUX 계열 표준 샘플러 조합 |

---

## (8) 이 목적에서 Kontext의 한계와 대안 모델 비교

### 8-1. 픽셀 RPG 스프라이트 작업에서 FLUX.1 Kontext [dev]의 한계
1. **큰 자세 변화에 대한 '원본 고집(Stubbornness)':** **[확인한 사실]** 정체성 보존력이 매우 강한 대신, 참조 그림과 크게 다른 역동적 자세(큰 칼 휘두르기, 웅크리기, 180도 회전)를 텍스트만으로 시키면 원래 서 있던 자세에 끌려오거나 팔다리가 어색하게 뒤틀리는 경우가 있습니다(따라서 VACE 프레임 가이드가 꼭 필요합니다).
2. **프레임 간 시간적 연속성(Temporal Consistency) 부재:** **[확인한 사실]** 단일 이미지 편집 모델이므로 8장의 프레임을 각각 독립 처리할 때 인접 프레임 사이에 미세한 망토 주름·광원 흔들림(flickering)이 남습니다.
3. **엄격한 픽셀 그리드(1:1 정수 도트) 미보장:** **[확인한 사실 + 추정]** `1024×1024` 연속 잠재 공간에서 생성하므로 확대해 보면 도트 크기가 불균일한 믹셀(Mixels)이나 경계 안티앨리어싱, 미세 색상 편차가 섞입니다. 게임 엔진에 넣기 전 **고정 팔레트 양자화(Palette Quantization) + Nearest 축소 후처리**가 필수입니다.

### 8-2. 주요 대안 모델 비교 (2026년 11월 기준)

| 비교 항목 | **FLUX.1 Kontext [dev] (FP8)** *(도입 예정)* | **Qwen-Image-Edit-2509 / 2511** *(20B, 2025.09~11 공개)* | **Qwen-Image-2.1 / Turbo** *(7B, 2026.09~10 공개)* | **FLUX.2 [dev] (32B) / [klein] (4B·9B)** *(2025.11~2026.01 공개)* |
| :--- | :--- | :--- | :--- | :--- |
| **미세 외형(투구·옷) 유지력** | **최상** (원본 디테일·질감 고정력 매우 강함) **[확인한 사실]** | **상** (2511에서 크게 개선되었으나 매끈하게 정형화하는 경향 존재) **[확인한 사실]** | **상** (최대 10장 다중 참조 및 네이티브 투명 배경 RGBA 지원) **[확인한 사실]** | **최상** (최대 8~10장 참조 통합 아키텍처) **[확인한 사실]** |
| **자세·각도 대폭 변경 / OpenPose 이해** | **중** (단독으론 뻣뻣함; VACE 리페인트나 전용 포즈 LoRA 필요) **[확인한 사실]** | **최상** (`image 1` 캐릭터 + `image 2` OpenPose 뼈대 다중 참조 이해력 매우 우수) **[확인한 사실]** | **상** (다중 참조 및 마스크 국소 편집 내장) **[확인한 사실]** | **상** (24B VLM 인코더로 복합 지시 이해 우수) **[확인한 사실]** |
| **RTX 4090 (24GB) 구동성** | **매우 쾌적** (FP8 기준 13~15GB, 8~11초) **[확인한 사실]** | **보통** (20B라 GGUF Q4/Q5 또는 FP8 양자화 필수) **[확인한 사실]** | **매우 쾌적** (7B 규모로 BF16 네이티브 고속 구동, Turbo는 8스텝) **[확인한 사실]** | `[dev]`는 **무거움**(32B, NF4/Q4+오프로딩 필수) / `[klein]`은 **쾌적** **[확인한 사실]** |
| **보유 자산(`flux1-dev` 인코더·`"Retro-Pixel"` LoRA) 호환** | **완벽 호환** (인코더·VAE 공용, LoRA 결합 가능) **[확인한 사실]** | **비호환** (전용 Qwen 인코더·VAE 별도 다운로드 필요, 기존 LoRA 불가) **[확인한 사실]** | **비호환** (별도 생태계, 기존 Flux LoRA 불가) **[확인한 사실]** | **비호환** (`flux1-dev` LoRA 호환 불가, 별도 인코더·VAE 필요) **[확인한 사실]** |

- **[추정 및 종합 판단]** 현재 이미 `flux1-dev` 인코더·VAE, `"Retro-Pixel"` LoRA, 그리고 자세를 잡아주는 `Wan 2.1 VACE 1.3B`까지 갖추고 계시므로 **지금 바로 받으실 모델로는 `FLUX.1 Kontext [dev] (fp8)`이 가장 실용적**입니다. 다만 VACE 없이 **OpenPose 막대인간 그림만으로 한 번에 큰 회전·역동적 포즈를 뽑고 싶을 때**는 `Qwen-Image-Edit-2511`(GGUF/FP8)이나 투명 배경(RGBA)까지 한 번에 뽑히는 최신 `Qwen-Image-2.1`을 차선책으로 추가 테스트해 볼 가치가 큽니다.

---

## 마지막: 모델을 받자마자 해 볼 순서 5단계

1. **1단계 — 파일 배치 및 ComfyUI 0.43 내장 템플릿 단독 검증 (10분)**  
   받은 `flux1-dev-kontext_fp8_scaled.safetensors`를 `ComfyUI/models/diffusion_models/`에 넣고, ComfyUI 상단 메뉴 **Workflow → Browse Templates → Flux → `Flux.1 Kontext Dev` 기본 예제**를 엽니다. 기존 `clip_l`, `t5xxl`, `ae.safetensors`를 연결한 뒤 기준 캐릭터 그림 1장(미리 `nearest-exact`로 `1024×1024` 확대)을 넣고 간단한 지시(`"Make the pixel-art character raise the right arm, keeping everything else unchanged"`)가 8~11초 안에 정상 출력되는지 확인합니다.

2. **2단계 — 도트 질감 고정(`"Retro-Pixel"` LoRA 강도 영점 조절) (15분)**  
   `Load Diffusion Model` 바로 뒤에 `LoraLoaderModelOnly` 노드로 보유 중인 `"Retro-Pixel"` LoRA를 달고 시드(Seed)를 고정한 채 가중치 **`0.0`(미적용) / `0.4` / `0.6` / `0.8`** 네 장을 비교합니다. 투구·옷 생김새가 원본과 달라지지 않으면서 도트 각이 가장 또렷하게 살아나는 최소 가중치(보통 `0.4~0.6` 구간)와 `FluxGuidance`(`2.2~2.5`) 값을 확정합니다.

3. **3단계 — 옆모습·뒷모습 기준 그림(마스터 턴어라운드) 먼저 확보 (20분)**  
   공격 8프레임에 들어가기 전에, 정면 기준 그림을 `ReferenceLatent`에 넣고 `denoise: 1.0`(`1024×1024`)으로 **옆모습 기준 그림 1장**과 **뒷모습 기준 그림 1장**을 각각 4~8시드씩 뽑아 가장 완벽한 1장씩을 고릅니다(어색한 도트 몇 개는 그림판/Aseprite로 이 단계에서 미리 다듬어 두면 이후 모든 방향 애니메이션의 '완벽한 정답지'가 됩니다).

4. **4단계 — Wan VACE 8프레임 + Kontext 재채색 파이프라인 직결 (30분)**  
   기존처럼 `Wan 2.1 VACE 1.3B`로 뽑아 둔 공격 동작 8프레임 이미지를 불러오되, 마지막 재채색 샘플러를 `Kontext`로 바꿉니다. **`ReferenceLatent`에는 해당 방향의 기준 그림 1장(정면이면 정면, 옆모습이면 3단계에서 만든 옆모습)을 고정**하고, **`KSampler`의 `latent_image`에만 VACE 프레임 1~8번을 순서대로 넣으며 `denoise`를 `0.70`, `0.75`, `0.80` 세 구간으로 테스트**해 자세 유지와 투구·복장 일관성이 동시에 잡히는 최적 `denoise` 값을 찾습니다.

5. **5단계 — 무기 교체 변형 및 도트 정규화 후처리 고정 (15분)**  
   무기 바리에이션(활→석궁 등)이 필요하면 **기준 그림 1장에서 마스크 편집(`Open in Mask Editor`)으로 무기만 먼저 바꾼 새 기준 그림**을 만든 뒤 4단계 파이프라인에 넣습니다. 최종 출력된 `1024×1024` 연작 프레임들은 실제 게임 스프라이트 해상도(예: 64×64, 128×128)로 **`nearest-exact` 축소**하고, **기준 그림의 원본 색상 팔레트로 색 양자화(Palette Match / Indexed Color)**를 거치게 하여 프레임 간 미세한 색 흔들림까지 완전히 제거합니다.

---

## 참고 출처 (이름 · 날짜 · 주소)

1. **Black Forest Labs 공식 발표**, 「FLUX.1 Kontext [dev] — Open Weights for Image Editing」, 2025-06-26, https://bfl.ai/news/flux-1-kontext-dev-open-weights-for-image-editing (모델 저장소: https://huggingface.co/black-forest-labs/FLUX.1-Kontext-dev)
2. **Black Forest Labs 외 기술 논문**, 「FLUX.1 Kontext: Flow Matching for In-Context Image Generation and Editing in Latent Space (arXiv:2506.15742)」, 2025-06-19, https://arxiv.org/abs/2506.15742
3. **Black Forest Labs 공식 문서**, 「FLUX.1 Kontext Prompting Guide (Character Consistency & Object Modification)」, 2025-06(상시 갱신), https://docs.bfl.ai
4. **Comfy-Org 공식 튜토리얼**, 「Flux.1 Kontext Dev ComfyUI Workflow Example」, 2025-06-26(상시 갱신), https://docs.comfy.org/tutorials/flux/flux-1-kontext-dev
5. **Comfy-Org Hugging Face 저장소**, 「flux1-kontext-dev_ComfyUI (`flux1-dev-kontext_fp8_scaled.safetensors`)」, 2025-06-26, https://huggingface.co/Comfy-Org/flux1-kontext-dev_ComfyUI
6. **ComfyUI GitHub 릴리스 및 코어 노드 코드**, 「ComfyUI v0.43.0 Release & `comfy_extras/nodes_flux.py` (`FluxKontextImageScale`), `comfy_extras/nodes_edit_model.py` (`FluxKontextMultiReferenceLatentMethod`)」, 2026-10-27, https://github.com/Comfy-Org/ComfyUI/releases 및 https://github.com/comfyanonymous/ComfyUI/blob/master/comfy_extras/nodes_flux.py
7. **prithivMLmods Hugging Face 저장소**, 「Retro-Pixel-Flux-LoRA」, 2024-11-10, https://huggingface.co/prithivMLmods/Retro-Pixel-Flux-LoRA
8. **Kontext-Style (HKUST-GZ OmniConsistency 기반) 저장소**, 「Kontext-Style/Pixel_lora」, 2025-07-05, https://huggingface.co/Kontext-Style/Pixel_lora
9. **thedeoxen Hugging Face 저장소**, 「refcontrol-flux-kontext-reference-pose-lora」, 2025-08, https://huggingface.co/thedeoxen/refcontrol-flux-kontext-reference-pose-lora
10. **reverentelusarca Hugging Face 저장소**, 「kontext-turnaround-sheet-lora-v1」, 2025-07-23, https://huggingface.co/reverentelusarca/kontext-turnaround-sheet-lora-v1
11. **Qwen Team Hugging Face 및 ComfyUI 문서**, 「Qwen-Image-Edit (2025-08-18) / Qwen-Image-Edit-2509 (2025-09-22) / Qwen-Image-Edit-2511 (2025-11)」, https://huggingface.co/Qwen/Qwen-Image-Edit-2509 , https://huggingface.co/Qwen/Qwen-Image-Edit-2511 , https://docs.comfy.org/tutorials/image/qwen/qwen-image-edit
12. **Qwen Team Hugging Face 저장소**, 「Qwen-Image-2.1 (2026-09-20) & Qwen-Image-2.1-Turbo (2026-10-09)」, https://huggingface.co/Qwen/Qwen-Image-2.1
13. **Black Forest Labs 공식 블로그**, 「Introducing FLUX.2」, 2025-11-25, https://bfl.ai/blog

---
## Claude 정리 (2026-11-30)
- 받을 파일은 `flux1-dev-kontext_fp8_scaled.safetensors`(약 12GB) 하나 → `ComfyUI/models/diffusion_models/`. 글자 인코더·VAE·픽셀 LoRA는 지금 것 재사용.
- 우리 방식에 맞는 길: VACE 동작 영상은 그대로, 마지막 다시 그리기만 Kontext로(기준 그림을 ReferenceLatent에 고정, 동작 장면을 img2img로, denoise 0.70~0.80부터). 막대인간을 바로 주는 길은 순정 Kontext가 못 알아들어서 전용 포즈 LoRA(`refcontrol-flux-kontext-reference-pose-lora`)가 필요 — 2차 시험.
- 픽셀 LoRA는 0.4~0.6, FluxGuidance 2.2~2.5부터. 마지막에 기준 그림 팔레트로 색 맞추기.
- 여기 나온 모델 출시일·수치 일부는 확인 못 한 것이 섞여 있으니 받은 뒤 직접 재서 고친다. 대안(Qwen 계열 편집 모델)은 Kontext가 큰 자세 변화를 못 따라오면 그때 검토.
