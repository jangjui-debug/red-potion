# 설계: 공성 AI 4회차 & 디펜스 D-2 수치표 (`v2.34f` 목표)

> **기준 원칙**: 폰 세로(`390×844`) · 대량 무리 전투 · 새 상시 단추 금지 · 새 그림 최소 · 빨강/진한 주황은 주인공·물약 전용 · 모든 수치는 첫 값(**`[추측]`**)이며 플레이 후 밸런스 조정.

---

## 1. 공성 AI 4회차: 방면 × 위협(★0~3) 편성표 `[추측]`

- **적용 조건**: 거점(`camps`) 인구 범람 침공 시 첫 무리 규모가 `minHorde`(`20 / 24 / 30 / 40`) 이상일 때 특수병 혼합. 미달 시 일반 무리만 출격.
- **가중치(`opBias`) 결합식**: 기존 v2.34b 분대 점수에 `score += (mix.opBias[op] || 0)` 합산 (유지 `+18`, 주인공 `-25`를 덮지 않도록 `-10 ~ +18` 범위로 제한).
- **방면 개성**: 동(고블린: 사다리·땅굴·양동 교란) / 서(오크: 충차·깃발 정면 파쇄) / 남(야수: 고속 측면 우회·연쇄 2파) / 북(해골: 투석기·독안개 소모전).

### 1-1. 방면 × ★0~3 요약표 `[추측]`

| 방면 (주력) | 위협 | 최소 무리 | 특수병 구성 (1회 침공 마릿수) | 분대 작전 가중치 (`opBias`) | 미끼 확률 | 2파 확률 (지연/비율) |
| :--- | :---: | :---: | :--- | :--- | :---: | :---: |
| **동 `E`** (고블린) | ★0 | 20기 | 사다리 2 | `WEAK_FLANK +6`, `DECOY_FEINT +6`, `GATE_RUSH -6` | 15% | 10% (18초 / 0.40) |
| **동 `E`** (고블린) | ★1 | 24기 | 사다리 2 · 땅굴 1 | `WEAK_FLANK +10`, `DECOY_FEINT +10`, `GATE_RUSH -8` | 30% | 25% (17초 / 0.45) |
| **동 `E`** (고블린) | ★2 | 30기 | 사다리 3 · 땅굴 2 · 깃발 1 | `WEAK_FLANK +14`, `DECOY_FEINT +14`, `TURRET_SNIPE +6`, `GATE_RUSH -10` | 48% | 45% (16초 / 0.50) |
| **동 `E`** (고블린) | ★3 | 40기 | 사다리 4 · 땅굴 3 · 깃발 1 · 투석기 1 | `WEAK_FLANK +16`, `DECOY_FEINT +18`, `TURRET_SNIPE +8`, `GATE_RUSH -10` | 65% | 65% (15초 / 0.55) |
| **서 `W`** (오크) | ★0 | 20기 | 충차 1 | `GATE_RUSH +8`, `WALL_BREAKER +6`, `WEAK_FLANK -6` | 0% | 10% (22초 / 0.45) |
| **서 `W`** (오크) | ★1 | 24기 | 충차 1 · 깃발 1 | `GATE_RUSH +12`, `WALL_BREAKER +10`, `WEAK_FLANK -8` | 5% | 25% (20초 / 0.50) |
| **서 `W`** (오크) | ★2 | 30기 | 충차 2 · 깃발 2 · 투석기 1 | `GATE_RUSH +15`, `WALL_BREAKER +14`, `SCORCH_CHOKE +4`, `WEAK_FLANK -10` | 10% | 45% (19초 / 0.55) |
| **서 `W`** (오크) | ★3 | 40기 | 충차 2 · 깃발 3 · 투석기 2 · 땅굴 1 | `GATE_RUSH +18`, `WALL_BREAKER +16`, `TURRET_SNIPE +6`, `WEAK_FLANK -10` | 15% | 60% (18초 / 0.65) |
| **남 `S`** (야수) | ★0 | 20기 | 사다리 2 | `WEAK_FLANK +8`, `TURRET_SNIPE +4`, `GATE_RUSH -4` | 10% | 15% (15초 / 0.45) |
| **남 `S`** (야수) | ★1 | 24기 | 사다리 3 · 땅굴 1 | `WEAK_FLANK +12`, `WALL_BREAKER +6`, `DECOY_FEINT +6` | 22% | 35% (14초 / 0.50) |
| **남 `S`** (야수) | ★2 | 30기 | 사다리 4 · 땅굴 2 · 깃발 1 | `WEAK_FLANK +15`, `WALL_BREAKER +10`, `DECOY_FEINT +10`, `TURRET_SNIPE +6` | 35% | 55% (13초 / 0.55) |
| **남 `S`** (야수) | ★3 | 40기 | 사다리 5 · 땅굴 3 · 깃발 1 · 충차 1 | `WEAK_FLANK +18`, `WALL_BREAKER +12`, `DECOY_FEINT +12`, `TURRET_SNIPE +8` | 45% | 75% (12초 / 0.60) |
| **북 `N`** (해골) | ★0 | 20기 | 깃발 1 | `SCORCH_CHOKE +6`, `TURRET_SNIPE +6`, `WEAK_FLANK -4` | 5% | 15% (20초 / 0.45) |
| **북 `N`** (해골) | ★1 | 24기 | 깃발 1 · 투석기 1 | `SCORCH_CHOKE +10`, `TURRET_SNIPE +10`, `WALL_BREAKER +6` | 15% | 30% (19초 / 0.50) |
| **북 `N`** (해골) | ★2 | 30기 | 깃발 2 · 투석기 2 · 땅굴 1 | `SCORCH_CHOKE +14`, `TURRET_SNIPE +14`, `WALL_BREAKER +10` | 25% | 50% (18초 / 0.60) |
| **북 `N`** (해골) | ★3 | 40기 | 투석기 3 · 깃발 2 · 충차 1 · 땅굴 2 | `SCORCH_CHOKE +18`, `TURRET_SNIPE +16`, `WALL_BREAKER +12`, `DECOY_FEINT +6` | 35% | 70% (16초 / 0.65) |

### 1-2. `D.SIEGE_MIX` 객체 리터럴 `[추측]`

```javascript
// 특수병 키: ram(충차), banner(방패깃발병), ladder(사다리), tunnel(땅굴), catapult(야전투석기)
// 방면 키: E(동·고블린), W(서·오크), S(남·야수), N(북·해골)
D.SIEGE_MIX = {
  E: {
    0: {
      minHorde: 20,
      specials: { ram: 0, banner: 0, ladder: 2, tunnel: 0, catapult: 0 },
      opBias: { GATE_RUSH: -6, WALL_BREAKER: 0, TURRET_SNIPE: 0, WEAK_FLANK: 6, SCORCH_CHOKE: 0, DECOY_FEINT: 6 },
      decoyChance: 0.15, wave2Chance: 0.10, wave2DelaySec: 18, wave2Ratio: 0.40
    },
    1: {
      minHorde: 24,
      specials: { ram: 0, banner: 0, ladder: 2, tunnel: 1, catapult: 0 },
      opBias: { GATE_RUSH: -8, WALL_BREAKER: 2, TURRET_SNIPE: 4, WEAK_FLANK: 10, SCORCH_CHOKE: 0, DECOY_FEINT: 10 },
      decoyChance: 0.30, wave2Chance: 0.25, wave2DelaySec: 17, wave2Ratio: 0.45
    },
    2: {
      minHorde: 30,
      specials: { ram: 0, banner: 1, ladder: 3, tunnel: 2, catapult: 0 },
      opBias: { GATE_RUSH: -10, WALL_BREAKER: 4, TURRET_SNIPE: 6, WEAK_FLANK: 14, SCORCH_CHOKE: 4, DECOY_FEINT: 14 },
      decoyChance: 0.48, wave2Chance: 0.45, wave2DelaySec: 16, wave2Ratio: 0.50
    },
    3: {
      minHorde: 40,
      specials: { ram: 0, banner: 1, ladder: 4, tunnel: 3, catapult: 1 },
      opBias: { GATE_RUSH: -10, WALL_BREAKER: 6, TURRET_SNIPE: 8, WEAK_FLANK: 16, SCORCH_CHOKE: 6, DECOY_FEINT: 18 },
      decoyChance: 0.65, wave2Chance: 0.65, wave2DelaySec: 15, wave2Ratio: 0.55
    }
  },
  W: {
    0: {
      minHorde: 20,
      specials: { ram: 1, banner: 0, ladder: 0, tunnel: 0, catapult: 0 },
      opBias: { GATE_RUSH: 8, WALL_BREAKER: 6, TURRET_SNIPE: 0, WEAK_FLANK: -6, SCORCH_CHOKE: 0, DECOY_FEINT: 0 },
      decoyChance: 0.00, wave2Chance: 0.10, wave2DelaySec: 22, wave2Ratio: 0.45
    },
    1: {
      minHorde: 24,
      specials: { ram: 1, banner: 1, ladder: 0, tunnel: 0, catapult: 0 },
      opBias: { GATE_RUSH: 12, WALL_BREAKER: 10, TURRET_SNIPE: 2, WEAK_FLANK: -8, SCORCH_CHOKE: 0, DECOY_FEINT: 0 },
      decoyChance: 0.05, wave2Chance: 0.25, wave2DelaySec: 20, wave2Ratio: 0.50
    },
    2: {
      minHorde: 30,
      specials: { ram: 2, banner: 2, ladder: 0, tunnel: 0, catapult: 1 },
      opBias: { GATE_RUSH: 15, WALL_BREAKER: 14, TURRET_SNIPE: 4, WEAK_FLANK: -10, SCORCH_CHOKE: 4, DECOY_FEINT: 2 },
      decoyChance: 0.10, wave2Chance: 0.45, wave2DelaySec: 19, wave2Ratio: 0.55
    },
    3: {
      minHorde: 40,
      specials: { ram: 2, banner: 3, ladder: 0, tunnel: 1, catapult: 2 },
      opBias: { GATE_RUSH: 18, WALL_BREAKER: 16, TURRET_SNIPE: 6, WEAK_FLANK: -10, SCORCH_CHOKE: 6, DECOY_FEINT: 4 },
      decoyChance: 0.15, wave2Chance: 0.60, wave2DelaySec: 18, wave2Ratio: 0.65
    }
  },
  S: {
    0: {
      minHorde: 20,
      specials: { ram: 0, banner: 0, ladder: 2, tunnel: 0, catapult: 0 },
      opBias: { GATE_RUSH: -4, WALL_BREAKER: 2, TURRET_SNIPE: 4, WEAK_FLANK: 8, SCORCH_CHOKE: 0, DECOY_FEINT: 2 },
      decoyChance: 0.10, wave2Chance: 0.15, wave2DelaySec: 15, wave2Ratio: 0.45
    },
    1: {
      minHorde: 24,
      specials: { ram: 0, banner: 0, ladder: 3, tunnel: 1, catapult: 0 },
      opBias: { GATE_RUSH: -4, WALL_BREAKER: 6, TURRET_SNIPE: 4, WEAK_FLANK: 12, SCORCH_CHOKE: 0, DECOY_FEINT: 6 },
      decoyChance: 0.22, wave2Chance: 0.35, wave2DelaySec: 14, wave2Ratio: 0.50
    },
    2: {
      minHorde: 30,
      specials: { ram: 0, banner: 1, ladder: 4, tunnel: 2, catapult: 0 },
      opBias: { GATE_RUSH: -2, WALL_BREAKER: 10, TURRET_SNIPE: 6, WEAK_FLANK: 15, SCORCH_CHOKE: 2, DECOY_FEINT: 10 },
      decoyChance: 0.35, wave2Chance: 0.55, wave2DelaySec: 13, wave2Ratio: 0.55
    },
    3: {
      minHorde: 40,
      specials: { ram: 1, banner: 1, ladder: 5, tunnel: 3, catapult: 0 },
      opBias: { GATE_RUSH: 2, WALL_BREAKER: 12, TURRET_SNIPE: 8, WEAK_FLANK: 18, SCORCH_CHOKE: 4, DECOY_FEINT: 12 },
      decoyChance: 0.45, wave2Chance: 0.75, wave2DelaySec: 12, wave2Ratio: 0.60
    }
  },
  N: {
    0: {
      minHorde: 20,
      specials: { ram: 0, banner: 1, ladder: 0, tunnel: 0, catapult: 0 },
      opBias: { GATE_RUSH: 0, WALL_BREAKER: 4, TURRET_SNIPE: 6, WEAK_FLANK: -4, SCORCH_CHOKE: 6, DECOY_FEINT: 0 },
      decoyChance: 0.05, wave2Chance: 0.15, wave2DelaySec: 20, wave2Ratio: 0.45
    },
    1: {
      minHorde: 24,
      specials: { ram: 0, banner: 1, ladder: 0, tunnel: 0, catapult: 1 },
      opBias: { GATE_RUSH: 2, WALL_BREAKER: 6, TURRET_SNIPE: 10, WEAK_FLANK: -4, SCORCH_CHOKE: 10, DECOY_FEINT: 2 },
      decoyChance: 0.15, wave2Chance: 0.30, wave2DelaySec: 19, wave2Ratio: 0.50
    },
    2: {
      minHorde: 30,
      specials: { ram: 0, banner: 2, ladder: 0, tunnel: 1, catapult: 2 },
      opBias: { GATE_RUSH: 4, WALL_BREAKER: 10, TURRET_SNIPE: 14, WEAK_FLANK: -2, SCORCH_CHOKE: 14, DECOY_FEINT: 4 },
      decoyChance: 0.25, wave2Chance: 0.50, wave2DelaySec: 18, wave2Ratio: 0.60
    },
    3: {
      minHorde: 40,
      specials: { ram: 1, banner: 2, ladder: 0, tunnel: 2, catapult: 3 },
      opBias: { GATE_RUSH: 6, WALL_BREAKER: 12, TURRET_SNIPE: 16, WEAK_FLANK: 0, SCORCH_CHOKE: 18, DECOY_FEINT: 6 },
      decoyChance: 0.35, wave2Chance: 0.70, wave2DelaySec: 16, wave2Ratio: 0.65
    }
  }
};
```

---

## 2. 디펜스 D-2: 7병과 상성표 & 자리 지형 보정 `[추측]`

- **포대 5종 `[추정]`**: 현재 포대 구성을 `crossbow`(석궁) · `magic`(마법) · `trebuchet`(투석) · `saw`(톱날) · `oil`(기름가마) 5종으로 기준 잡음(실제 키 이름이 `arrow`/`stone` 등이면 1:1 매핑).
- **적 병과 열**: 일반 4병과(`shield` 방패보병 · `archer` 사수 · `rush` 돌격 · `breaker` 파쇄병) + 공성 특수병(`ram` 충차 · `ladder` 사다리 · `tunnel` 땅굴 · `catapult` 야전 투석기). `banner`(방패깃발병)는 방패보병 계통으로 묶되 마법 저격 배율(`1.40`)만 별도 키로 함께 수록.
- **중복 감산 주의**: `crossbow → ram(0.50)`은 v2.34e의 `충차 화살 -50%` 규칙을 상성표로 일원화한 값이다. 기존 코드에 `×0.5`가 남아 있다면 한쪽만 적용해 최종 실효 배율을 `0.50`으로 유지한다.

### 2-1. 포대 × 적 병과 피해 배율표 `[추측]` `[포대 구성 추정]`

| 포대 종류 `[추정]` | 방패보병 `shield` | 사수 `archer` | 돌격 `rush` | 파쇄병 `breaker` | 충차 `ram` | 사다리 `ladder` | 땅굴 `tunnel` | 투석기 `catapult` | 핵심 역할 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **석궁 `crossbow`** | 0.65 | **1.35** | **1.25** | 1.00 | 0.50 | **1.45** | 0.40 | 0.75 | 사수·돌격·사다리 접근 저격 |
| **마법 `magic`** | **1.45** | 1.05 | 0.85 | **1.25** | 1.15 | 1.00 | 0.90 | 0.80 | 중장갑 방패·깃발병(`1.40`) 관통 |
| **투석 `trebuchet`** | 1.15 | **1.30** | 0.65 | 1.10 | **1.60** | 0.75 | 0.80 | **1.65** | 대포병(`catapult`)·충차 광역 파쇄 |
| **톱날 `saw`** | 0.95 | 0.50 | **1.40** | **1.35** | 0.85 | **1.70** | **1.30** | 0.30 | 성벽 직하방 사다리·돌격·출토 절단 |
| **기름가마 `oil`** | **1.30** | 0.40 | 0.95 | 1.20 | **1.75** | **1.35** | **1.60** | 0.25 | 성문 목재 충차 소각·땅굴 열탕 유입 |

### 2-2. 자리 지형 보정표 `[추측]`

| 자리 지형 키 | 한글명 (위치) | 사거리 보정 | 공속/재장전 | 피해/특수 보정 | 구간 붕괴 시 | 적합 포대 |
| :--- | :--- | :---: | :---: | :--- | :---: | :--- |
| `CORNER_TOWER` | 모서리 망루 고지 (4귀퉁이) | **+1.5칸** | ±0% | 인접 2방면 사격 · 대투석기 피해 **×1.15** · 근접포대(`saw`/`oil`) 효율 ×0.60 | 정지 (인접 양구간 동시 붕괴 시) | 투석 · 석궁 · 마법 |
| `GATE_OVERHANG` | 성문 상부 가마자리 | −0.5칸 | **+15%** | 직하방 광역(`oil`/`saw`) 피해 **×1.25** | 정지 (성문 완파 시) | 기름가마 · 톱날 |
| `WALL_PARAPET` | 성벽 정면 흉벽 (`_L`/`_R` 기본) | +0.0칸 | ±0% | 포대 피격 피해 **−15%** (흉벽 엄폐) | **즉시 정지** (v2.34a) | 전 포대 표준 |
| `FLANK_BASTION` | 측면 치성 돌출부 | **+0.5칸** | +5% | 성벽 접촉 적(`ladder`/`breaker`/`tunnel`) 피해 **×1.20** | 즉시 정지 | 석궁 · 톱날 · 마법 |
| `INNER_MOUND` | 내성 후방 언덕 | **+2.0칸** | −10% | 곡사(`trebuchet`/`magic`) 전용 · 최소 사거리 `2.5칸` 발생 | **유지** (성벽 독립) | 투석 · 마법 |
| `BREACH_BARRICADE` | 파열구 응급 목책 뒤 | −0.5칸 | **+10%** | 파열구 진입 적 피해 **×1.15** · 포대 피격 **×1.35** | 목책 파괴 시 정지 | 톱날 · 석궁 |

### 2-3. `D.DEFENSE.matchup` 및 `D.DEFENSE.terrainMod` 객체 리터럴 `[추측]`

```javascript
D.DEFENSE = D.DEFENSE || {};

// 포대(5종 추정) × 적 병과(8종 + 방패깃발병 banner) 피해 배율
// 주의: crossbow.ram(0.50) 적용 시 기존 v2.34e 충차 화살 -50% 하드코딩과 중복 곱셈 금지
D.DEFENSE.matchup = {
  crossbow:  { shield: 0.65, banner: 0.65, archer: 1.35, rush: 1.25, breaker: 1.00, ram: 0.50, ladder: 1.45, tunnel: 0.40, catapult: 0.75 },
  magic:     { shield: 1.45, banner: 1.40, archer: 1.05, rush: 0.85, breaker: 1.25, ram: 1.15, ladder: 1.00, tunnel: 0.90, catapult: 0.80 },
  trebuchet: { shield: 1.15, banner: 1.15, archer: 1.30, rush: 0.65, breaker: 1.10, ram: 1.60, ladder: 0.75, tunnel: 0.80, catapult: 1.65 },
  saw:       { shield: 0.95, banner: 0.95, archer: 0.50, rush: 1.40, breaker: 1.35, ram: 0.85, ladder: 1.70, tunnel: 1.30, catapult: 0.30 },
  oil:       { shield: 1.30, banner: 1.25, archer: 0.40, rush: 0.95, breaker: 1.20, ram: 1.75, ladder: 1.35, tunnel: 1.60, catapult: 0.25 }
};

// 포대 거치 자리별 지형 보정
D.DEFENSE.terrainMod = {
  CORNER_TOWER: {
    rangeAdd: 1.5, minRange: 0.0, rateMul: 1.00, dualSide: true,
    vsTargetMul: { catapult: 1.15 }, turretTypeMul: { saw: 0.60, oil: 0.60 },
    haltOnBreach: 'BOTH_ADJACENT'
  },
  GATE_OVERHANG: {
    rangeAdd: -0.5, minRange: 0.0, rateMul: 1.15, dualSide: false,
    vsTargetMul: {}, turretTypeMul: { oil: 1.25, saw: 1.25 },
    haltOnBreach: 'GATE_BROKEN'
  },
  WALL_PARAPET: {
    rangeAdd: 0.0, minRange: 0.0, rateMul: 1.00, dualSide: false,
    armorMul: 0.85, vsTargetMul: {}, turretTypeMul: {},
    haltOnBreach: 'SECTION'
  },
  FLANK_BASTION: {
    rangeAdd: 0.5, minRange: 0.0, rateMul: 1.05, dualSide: false,
    vsTargetMul: { ladder: 1.20, breaker: 1.20, tunnel: 1.20 }, turretTypeMul: {},
    haltOnBreach: 'SECTION'
  },
  INNER_MOUND: {
    rangeAdd: 2.0, minRange: 2.5, rateMul: 0.90, dualSide: false,
    allowedTypes: ['trebuchet', 'magic'], vsTargetMul: {}, turretTypeMul: {},
    haltOnBreach: 'NEVER'
  },
  BREACH_BARRICADE: {
    rangeAdd: -0.5, minRange: 0.0, rateMul: 1.10, dualSide: false,
    armorMul: 1.35, vsTargetMul: { rush: 1.15, breaker: 1.15 }, turretTypeMul: {},
    haltOnBreach: 'BARRICADE_BROKEN'
  }
};
```

---

## 3. 지휘소 경보 문구 및 색상표

- **길이 규칙**: 전 문구 공백 포함 **19~21자**(공백 제외 **16~17자**)로 작성하여 `15~22자` 기준을 양쪽 모두 충족(`{방면}`은 `'동쪽'`·`'서쪽'`·`'남쪽'`·`'북쪽'` 2자 치환 기준).
- **색상 규칙**: 주인공·물약 전용 색인 **빨강·진한 주황(`R > 200, G < 175, B < 120`) 전면 금지**. 어두운 배경의 `390×844` 상단 띠에서 시인성이 높은 금황·청록·하늘·연두·라벤더 팔레트만 사용.

| 상황 키 | 발동 조건 | 경보 문구 (15~22자) | 글자 수 (공백포함/제외) | 색상 HEX (색감) |
| :--- | :--- | :--- | :---: | :---: |
| `SIGN_65` | 거점 인구 65% 징후 | `{방면} 분지의 적군 무리들이 불어납니다` | 20 / 16 | `#FFE082` (연황금) |
| `LOCK_85` | 거점 인구 85% 확정 | `{방면} 거점이 넘쳐 공성군이 몰려옵니다` | 20 / 16 | `#FFD54F` (밝은 금황) |
| `DRUM_70` | 70%+ 전쟁 북 울리기 | `전쟁 북소리에 성난 적군이 달려듭니다` | 20 / 16 | `#4FC3F7` (청하늘) |
| `SCOUT_LV2` | 정찰 눈금 2단 달성 | `정찰대가 적 공성병 편성을 밝혀냈습니다` | 21 / 17 | `#FFF176` (레몬황) |
| `DECOY_FEINT` | 양동 미끼 작전 포착 | `양동 미끼입니다 반대편 성벽을 살피세요` | 21 / 17 | `#B39DDB` (안개보라) |
| `SCORCH_CHOKE` | 독안개 지대 살포 | `자욱한 독안개가 성벽 숨통을 조여옵니다` | 21 / 17 | `#A5D6A7` (비취연두) |
| `SPAWN_RAM` | 충차 출현 | `성문을 노린 중장갑 충차가 전진합니다` | 20 / 16 | `#90CAF9` (강철청색) |
| `SPAWN_BANNER` | 방패깃발병 출현 | `방패깃발병이 적군 대열을 북돋웁니다` | 19 / 16 | `#80DEEA` (옥빛청록) |
| `SPAWN_LADDER` | 사다리병 출현 | `사다리 부대가 성벽을 향해 내달립니다` | 20 / 16 | `#DCE775` (모래연두) |
| `SPAWN_TUNNEL` | 땅굴병 굴착 시작 | `성벽 아래 지반을 땅굴병이 파헤칩니다` | 20 / 16 | `#AED581` (올리브민트) |
| `SPAWN_CATAPULT` | 야전 투석기 포격 개시 | `야전 투석기가 성벽 너머로 포격합니다` | 20 / 16 | `#4DD0E1` (민트청록) |
| `TURRET_SNIPE` | 적 분대 포대 집중 사격 | `적군 사수들이 아군 포대를 저격합니다` | 20 / 16 | `#9575CD` (진라벤더) |
| `WAVE_2` | 침공 2파 후속대 진입 | `뒤이어 적군의 후속 본대가 몰려듭니다` | 20 / 16 | `#9FA8DA` (청보라) |
| `WALL_BREACH` | 성벽 파열 및 포대 정지 | `성벽이 뚫려 구간 상부 포대가 멈춥니다` | 21 / 16 | `#E1F5FE` (백청색) |

```javascript
D.DEFENSE.alerts = {
  SIGN_65:        { text: '{방면} 분지의 적군 무리들이 불어납니다', color: '#FFE082' },
  LOCK_85:        { text: '{방면} 거점이 넘쳐 공성군이 몰려옵니다', color: '#FFD54F' },
  DRUM_70:        { text: '전쟁 북소리에 성난 적군이 달려듭니다',   color: '#4FC3F7' },
  SCOUT_LV2:      { text: '정찰대가 적 공성병 편성을 밝혀냈습니다', color: '#FFF176' },
  DECOY_FEINT:    { text: '양동 미끼입니다 반대편 성벽을 살피세요', color: '#B39DDB' },
  SCORCH_CHOKE:   { text: '자욱한 독안개가 성벽 숨통을 조여옵니다', color: '#A5D6A7' },
  SPAWN_RAM:      { text: '성문을 노린 중장갑 충차가 전진합니다',   color: '#90CAF9' },
  SPAWN_BANNER:   { text: '방패깃발병이 적군 대열을 북돋웁니다',   color: '#80DEEA' },
  SPAWN_LADDER:   { text: '사다리 부대가 성벽을 향해 내달립니다',   color: '#DCE775' },
  SPAWN_TUNNEL:   { text: '성벽 아래 지반을 땅굴병이 파헤칩니다',   color: '#AED581' },
  SPAWN_CATAPULT: { text: '야전 투석기가 성벽 너머로 포격합니다',   color: '#4DD0E1' },
  TURRET_SNIPE:   { text: '적군 사수들이 아군 포대를 저격합니다',   color: '#9575CD' },
  WAVE_2:         { text: '뒤이어 적군의 후속 본대가 몰려듭니다',   color: '#9FA8DA' },
  WALL_BREACH:    { text: '성벽이 뚫려 구간 상부 포대가 멈춥니다',   color: '#E1F5FE' }
};
```

---

## 4. 회차별 JSC 헤드리스 검사 항목 (각 5개)

### 4-1. 공성 AI 4회차 (`D.SIEGE_MIX`) JSC 검사 5항목

| 번호 | 검사명 | JSC 단언(`assert`) 조건 |
| :---: | :--- | :--- |
| **1** | **방면×위협 16셀 전수 무결성** | `['E','W','S','N']` × `[0,1,2,3]` 16개 셀이 모두 존재하고, `minHorde`, `specials`(5종 키), `opBias`(6작전 키), `decoyChance`, `wave2Chance`에 `undefined`/`NaN`이 없을 것. |
| **2** | **위협도 단조 증가 및 과밀 상한** | 각 방면에서 `★0→★3` 순으로 `minHorde`가 `[20, 24, 30, 40]`과 일치하고, 특수병 총합(`sum(specials)`)이 단조 비감소(`t[k] <= t[k+1]`)이며 `sum(specials) <= minHorde * 0.30` 이하일 것. |
| **3** | **분대 작전 점수 결합 유한성** | v2.34b 기본 점수식에 `opBias` 합산 시 6개 작전 점수가 모두 `Number.isFinite`이고, `Math.abs(bias) <= 18` 범위여서 주인공 방어 페널티(`-25`)를 단독 역전하지 않을 것. |
| **4** | **미끼·2파 확률 및 고집 주기 정합성** | 모든 셀의 `decoyChance`, `wave2Chance`가 `0 <= p <= 1`이고, `wave2DelaySec >= 12`(분대 고집 9초 이후 도착) 및 `0.35 <= wave2Ratio <= 0.70` 범위를 만족할 것. |
| **5** | **소규모 무리 폴백 안전성** | 침공 첫 무리 수가 `minHorde` 미만(예: `19기`)일 때 특수병 스폰 함수가 빈 객체(`0기`)를 반환하고 일반 앞줄 병종만으로 정상 스폰될 것. |

### 4-2. 디펜스 D-2 (`D.DEFENSE`) JSC 검사 5항목

| 번호 | 검사명 | JSC 단언(`assert`) 조건 |
| :---: | :--- | :--- |
| **1** | **상성 행렬 완전성 및 배율 상하한** | `D.DEFENSE.matchup`의 모든 포대(5종) × 적 병과(9키: 8병과+`banner`) 조합이 존재하며, 모든 배율 `m`이 `0.20 <= m && m <= 2.00` 범위 내 양수일 것. |
| **2** | **만능 포대 방지(카운터·역상성 보장)** | 8개 적 병과 각각에 대해 배율 `>= 1.30`인 카운터 포대가 최소 1종, 배율 `<= 0.85`인 불리 포대가 최소 1종 이상 존재할 것. |
| **3** | **충차 화살 감산 중복 방지** | `crossbow` 포대가 `ram`을 타격하는 데미지 계산 함수 호출 시, 최종 실효 배율이 `0.25`(중복 감산 버그)가 아닌 `0.50`으로 정확히 산출될 것. |
| **4** | **지형 사거리 유효성 및 파열 정지 분리** | `D.DEFENSE.terrainMod` 적용 후 모든 허용 포대의 `최종 사거리 > minRange`かつ `>= 1.0`칸이며, 구간 파열 시 `WALL_PARAPET` 포대는 정지하고 `INNER_MOUND` 포대는 가동을 유지할 것. |
| **5** | **경보 문구 15~22자 및 금지색 차단** | `D.DEFENSE.alerts` 전 항목에 `{방면}→'동쪽'` 치환 후 `15 <= text.length <= 22`이고, HEX 색상 파싱 시 빨강·진한 주황 금지 영역(`r > 200 && g < 175 && b < 120`)에 속하는 색이 `0개`일 것. |
