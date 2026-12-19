// v0.53 8방향 시트 (5줄: S, SW, W, NW, N — 오른쪽 세 방향은 좌우 반전). 자동 생성: 도구/build_dir8.py
// 가로 = 프레임, 세로 = 방향. 바닥 기준점 (ax, ay). imp = 임팩트 장(0부터), ms = 한 장 기본 시간.
window.DIR8 = (() => {
  'use strict';
  const UNITS = {"wolf": {"unit": "wolf", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 95}, "run": {"n": 8, "ms": 60}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "hit": {"n": 3, "ms": 80}, "die": {"n": 6, "ms": 120}, "hitL": {"n": 1, "ms": 80}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "goblin": {"unit": "goblin", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 85}, "run": {"n": 8, "ms": 65}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 55, "imp": 4}, "die": {"n": 6, "ms": 115}, "hitL": {"n": 1, "ms": 80}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "knight": {"unit": "knight", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "run": {"n": 12, "ms": 58}, "atkA": {"n": 12, "ms": 40, "imp": 6}, "atkB": {"n": 12, "ms": 45, "imp": 6}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkH": {"n": 8, "ms": 75, "imp": 3}, "atkC": {"n": 8, "ms": 55, "imp": 3}, "atkD": {"n": 8, "ms": 55, "imp": 3}}}, "archer": {"unit": "archer", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 8, "ms": 55, "imp": 4}, "atkD": {"n": 8, "ms": 55, "imp": 4}}}, "mage": {"unit": "mage", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 8, "ms": 55, "imp": 4}, "atkD": {"n": 8, "ms": 55, "imp": 4}}}, "skeleton": {"unit": "skeleton", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "orc": {"unit": "orc", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "guard": {"n": 1, "ms": 140}}}, "slime": {"unit": "slime", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "skelSoldier": {"unit": "skelSoldier", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "guard": {"n": 1, "ms": 140}}}, "boar": {"unit": "boar", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "rockGob": {"unit": "rockGob", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "orcSpear": {"unit": "orcSpear", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "berserker": {"unit": "berserker", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 8, "ms": 55, "imp": 4}, "atkD": {"n": 8, "ms": 55, "imp": 4}}}, "dual": {"unit": "dual", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 8, "ms": 55, "imp": 4}, "atkD": {"n": 8, "ms": 55, "imp": 4}}}, "lancer": {"unit": "lancer", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 8, "ms": 55, "imp": 4}, "atkD": {"n": 8, "ms": 55, "imp": 4}}}, "crossbow": {"unit": "crossbow", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "run": {"n": 12, "ms": 58}, "atkA": {"n": 10, "ms": 45, "imp": 4}, "atkB": {"n": 10, "ms": 45, "imp": 4}, "die": {"n": 6, "ms": 110}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 4, "ms": 45}, "hitH": {"n": 4, "ms": 45}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 10, "ms": 45, "imp": 4}, "atkD": {"n": 10, "ms": 45, "imp": 4}}}, "thrower": {"unit": "thrower", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 8, "ms": 55, "imp": 4}, "atkD": {"n": 8, "ms": 55, "imp": 4}}}, "wolfrider": {"unit": "wolfrider", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 95}, "run": {"n": 8, "ms": 60}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 120}, "hitL": {"n": 1, "ms": 80}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "ghoul": {"unit": "ghoul", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 85}, "run": {"n": 8, "ms": 65}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 55, "imp": 4}, "die": {"n": 6, "ms": 115}, "hitL": {"n": 1, "ms": 80}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "skelarcher": {"unit": "skelarcher", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "bomber": {"unit": "bomber", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 85}, "run": {"n": 8, "ms": 65}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 55, "imp": 4}, "die": {"n": 6, "ms": 115}, "hitL": {"n": 1, "ms": 80}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "wilddog": {"unit": "wilddog", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 95}, "run": {"n": 8, "ms": 60}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 120}, "hitL": {"n": 1, "ms": 80}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "orcrider": {"unit": "orcrider", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "ogre": {"unit": "ogre", "cell": 96, "ax": 48, "ay": 92, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "guard": {"n": 1, "ms": 140}}}, "gobChief": {"unit": "gobChief", "cell": 96, "ax": 48, "ay": 92, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "rage": {"n": 6, "ms": 110}}}, "bigbear": {"unit": "bigbear", "cell": 96, "ax": 48, "ay": 92, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}}}, "ramcrew": {"unit": "ramcrew", "cell": 96, "ax": 48, "ay": 92, "acts": {"idle": {"n": 6, "ms": 140}, "walk": {"n": 8, "ms": 100}, "run": {"n": 8, "ms": 70}, "atkA": {"n": 8, "ms": 55, "imp": 4}, "atkB": {"n": 8, "ms": 65, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 1, "ms": 85}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "guard": {"n": 1, "ms": 140}}}, "knightS": {"unit": "knightS", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "atkA": {"n": 12, "ms": 40, "imp": 6}, "atkB": {"n": 12, "ms": 45, "imp": 6}, "run": {"n": 12, "ms": 58}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "die": {"n": 6, "ms": 125}, "atkH": {"n": 12, "ms": 45, "imp": 6}, "atkC": {"n": 12, "ms": 40, "imp": 6}, "atkD": {"n": 12, "ms": 40, "imp": 6}}}, "knightP": {"unit": "knightP", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "atkA": {"n": 12, "ms": 40, "imp": 6}, "atkB": {"n": 12, "ms": 45, "imp": 6}, "run": {"n": 12, "ms": 58}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "die": {"n": 6, "ms": 125}, "atkH": {"n": 12, "ms": 40, "imp": 6}, "atkC": {"n": 12, "ms": 40, "imp": 6}, "atkD": {"n": 12, "ms": 45, "imp": 6}}}, "crossbowH": {"unit": "crossbowH", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "run": {"n": 12, "ms": 58}, "atkA": {"n": 10, "ms": 45, "imp": 4}, "atkB": {"n": 10, "ms": 45, "imp": 4}, "die": {"n": 6, "ms": 110}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 4, "ms": 45}, "hitH": {"n": 4, "ms": 45}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 10, "ms": 45, "imp": 4}, "atkD": {"n": 10, "ms": 45, "imp": 4}}}, "crossbowS": {"unit": "crossbowS", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "run": {"n": 12, "ms": 58}, "atkA": {"n": 10, "ms": 45, "imp": 4}, "atkB": {"n": 10, "ms": 45, "imp": 4}, "die": {"n": 6, "ms": 110}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 4, "ms": 45}, "hitH": {"n": 4, "ms": 45}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 10, "ms": 45, "imp": 4}, "atkD": {"n": 10, "ms": 45, "imp": 4}}}, "wizard": {"unit": "wizard", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "run": {"n": 12, "ms": 58}, "atkA": {"n": 10, "ms": 50, "imp": 4}, "atkB": {"n": 10, "ms": 50, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 10, "ms": 50, "imp": 4}, "atkD": {"n": 10, "ms": 50, "imp": 4}}}, "wizardB": {"unit": "wizardB", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "run": {"n": 12, "ms": 58}, "atkA": {"n": 10, "ms": 50, "imp": 4}, "atkB": {"n": 10, "ms": 50, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 10, "ms": 50, "imp": 4}, "atkD": {"n": 10, "ms": 50, "imp": 4}}}, "wizardS": {"unit": "wizardS", "cell": 64, "ax": 32, "ay": 60, "acts": {"idle": {"n": 8, "ms": 140}, "walk": {"n": 12, "ms": 84}, "run": {"n": 12, "ms": 58}, "atkA": {"n": 10, "ms": 50, "imp": 4}, "atkB": {"n": 10, "ms": 50, "imp": 4}, "die": {"n": 6, "ms": 125}, "hitL": {"n": 4, "ms": 45}, "hitM": {"n": 2, "ms": 90}, "hitH": {"n": 2, "ms": 105}, "down": {"n": 2, "ms": 200}, "fly": {"n": 3, "ms": 95}, "atkC": {"n": 10, "ms": 50, "imp": 4}, "atkD": {"n": 10, "ms": 50, "imp": 4}}}};
  if (window.NO_OWN_WIZARD) for (const k of ['wizard','wizardB','wizardS']) delete UNITS[k];   // 검사용: 전용 시트 없이 옛 물들이기 경로 확인
  function femaleUnit(cls) {
    const base = UNITS[cls], unit = cls + 'W';
    return UNITS[unit] ||= {unit, cell:base.cell, ax:base.ax, ay:base.ay,
      acts:Object.fromEntries(Object.entries(base.acts).map(([act, spec]) => [act, {...spec}]))};
  }
  femaleUnit('knight');
  // v2.06c 성별 그림: 석궁수 여성(crossbowW)은 위 규칙 그대로, 법사는 지금 그림이 소녀라 남성판(wizardM)을 따로 둔다.
  // 무기별 시트의 성별판: 석궁수는 여성(…W), 법사는 남성(…M). 동작·장수는 기준 유닛과 같다.
  const GENDER_UNITS = {female:{crossbowH:'crossbowHW', crossbowS:'crossbowSW', knightS:'knightSW', knightP:'knightPW'}, male:{wizard:'wizardM', wizardB:'wizardBM', wizardS:'wizardSM'}};
  for (const table of Object.values(GENDER_UNITS)) for (const [base, unit] of Object.entries(table)) if (UNITS[base])
    UNITS[unit] = {unit, cell:UNITS[base].cell, ax:UNITS[base].ax, ay:UNITS[base].ay,
      acts:Object.fromEntries(Object.entries(UNITS[base].acts).map(([act, spec]) => [act, {...spec}]))};
  // 모양 변형(투구·갑옷): 그림이 있는 유닛만 등록한다. 없는 무기는 기본 모양으로 그린다.
  const SHAPE_SUFFIX = ['', '_b', '_c'], SHAPE_BASES = ['knightS', 'knightSW', 'knight', 'knightW', 'knightP', 'knightPW', 'crossbowS', 'crossbowSW', 'wizardS', 'wizardSM', 'crossbow', 'crossbowW', 'crossbowH', 'crossbowHW', 'wizard', 'wizardM', 'wizardB', 'wizardBM'];
  for (const base of SHAPE_BASES) for (const suffix of SHAPE_SUFFIX.slice(1)) {
    const src = UNITS[base] || UNITS[base.replace(/W$/, '')];
    if (src) UNITS[base + suffix] = {unit:base + suffix, cell:src.cell, ax:src.ax, ay:src.ay,
      acts:Object.fromEntries(Object.entries(src.acts).map(([act, spec]) => [act, {...spec}]))};
  }
  // v2.08b 성문 문지기 등급 그림(돌 g2 · 강철 g3): 서 있기·내려베기·쓰러짐만 있다.
  for (const tier of [2, 3]) if (UNITS.knightS) UNITS['knightS_g' + tier] = {unit:'knightS_g' + tier, cell:UNITS.knightS.cell, ax:UNITS.knightS.ax, ay:UNITS.knightS.ay,
    acts:Object.fromEntries(['idle', 'atkA', 'down'].filter(act => UNITS.knightS.acts[act]).map(act => [act, {...UNITS.knightS.acts[act]}]))};
  function gradeUnit(unit, tier, act) {
    const variant = style !== '3d' && tier > 1 && 'knightS_g' + tier;
    if (!variant || !/^knightS/.test(unit) || !UNITS[variant]?.acts[act]) return unit;
    ensureOldSheet(variant, act);
    return has(variant, act) ? variant : unit;
  }
  function shapeUnit(unit, shape, act) {
    if (unit === 'archer' && shape > 0 && ASTRA.mode > 0 && astraMeta(shape === 1 ? 'archer_light' : 'archer_heavy')) return 'archer' + SHAPE_SUFFIX[shape];
    if ((unit === 'lancer' || unit === 'berserker') && shape > 0 && ASTRA.mode > 0 && astraMeta((unit === 'berserker' ? 'greatsword' : 'lancer') + (shape === 1 ? '_light' : '_heavy'))) return unit + SHAPE_SUFFIX[shape];   // v2.47n 창기사·대검 기사 경장·중갑
    if ((unit === 'peddler' || unit === 'mage') && shape > 0 && ASTRA.mode > 0 && astraMeta((unit === 'mage' ? 'summoner' : unit) + (shape === 1 ? '_light' : '_heavy'))) return unit + SHAPE_SUFFIX[shape];   // v2.47m   // v2.47l 새 화풍 장궁수 경장(_b)·중갑(_c) — 옛 모양 시트는 없다
    const variant = style !== '3d' && shape > 0 && unit + (SHAPE_SUFFIX[shape] || '');
    if (!variant || variant === unit || !UNITS[variant]?.acts[act]) return unit;
    ensureOldSheet(variant, act);
    return has(variant, act) ? variant : unit;
  }
  function genderUnit(unit, gender, act) {
    if (unit === 'knightP' && gender === 'female' && ASTRA.mode > 0 && astraMeta('lancer_female')) return 'knightPW';   // v2.47j 새 화풍 여성 창기사(옛 여자 창 시트는 없다)
    const variant = style !== '3d' && GENDER_UNITS[gender === 'female' ? 'female' : 'male'][unit];
    if (!variant || !UNITS[variant]?.acts[act]) return unit;
    ensureOldSheet(variant, act);
    return has(variant, act) ? variant : unit;
  }
  const images = {};
  const waitingPortraits = typeof IntersectionObserver === 'function' && new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) if (isIntersecting) {
      waitingPortraits.unobserve(target);
      target.paint();
    }
  });
  function paintVisible(icon) {
    if (style === '3d' && window.ART_PACK && waitingPortraits) {
      const r=icon.getBoundingClientRect();
      if (!r.width || !r.height || r.right<=0 || r.bottom<=0 || r.left>=innerWidth || r.top>=innerHeight) {
        waitingPortraits.observe(icon);
        return;
      }
    }
    icon.paint();
  }
  function repaintPortraits(act) {
    if (!window.customElements || (act && act !== 'idle' && act !== 'die')) return;
    const selector = act ? 'hero-portrait[data-act="'+act+'"]' : 'hero-portrait';
    for (const icon of document.querySelectorAll(selector)) paintVisible(icon);
    if (!act || act === 'idle') for (const icon of document.querySelectorAll('wizard-portrait, peddler-portrait')) paintVisible(icon);
  }
  const styleKey = 'rp_art_style';
  const optionalUnits=new Set(['snowWolf','iceStag','frostBear','frostTroll','frostAlpha',
    'giantMireSlime','marshJavelineer','shellGuard','carapaceCrab','swampMaw','marshSpawn']);
  // v1.21 (Claude): 그림 묶음 표. old는 art/px/dir 그대로, 나머지는 해당 폴더에 시트가 있는 유닛만 바꿔 그린다.
  const SETS = {
    new: {dir:'dir_new', pack:'dirnew_', metaJs:'js/art_dir_file_meta.js', metaVar:'DIR_NEW_FILE_META'},
    '3d': {dir:'dir_3d', pack:'dir3d_', metaJs:'js/art_dir3d_file_meta.js', metaVar:'DIR_3D_FILE_META'},
  };
  for (const set of Object.values(SETS)) Object.assign(set, {images:{}, packs:new Map(), units:undefined, asked:false});
  Object.assign(UNITS,{
    quillboar:{"unit":"quillboar","cell":64,"ax":32,"ay":60,"acts":{"idle":{"n":6,"ms":150},"walk":{"n":8,"ms":100},"run":{"n":8,"ms":70},"atkA":{"n":8,"ms":85,"imp":4},"atkB":{"n":8,"ms":90,"imp":4},"hitL":{"n":1,"ms":120},"hitM":{"n":2,"ms":100},"hitH":{"n":2,"ms":115},"die":{"n":6,"ms":130},"down":{"n":2,"ms":200},"fly":{"n":3,"ms":105}}},
    wraithCaster:{"unit":"wraithCaster","cell":64,"ax":32,"ay":60,"acts":{"idle":{"n":6,"ms":150},"walk":{"n":8,"ms":100},"run":{"n":8,"ms":70},"atkA":{"n":8,"ms":85,"imp":4},"atkB":{"n":8,"ms":90,"imp":4},"hitL":{"n":1,"ms":120},"hitM":{"n":2,"ms":100},"hitH":{"n":2,"ms":115},"die":{"n":6,"ms":130},"down":{"n":2,"ms":200},"fly":{"n":3,"ms":105}}},
    gobDrummer:{"unit":"gobDrummer","cell":64,"ax":32,"ay":60,"acts":{"idle":{"n":6,"ms":150},"walk":{"n":8,"ms":100},"run":{"n":8,"ms":70},"atkA":{"n":8,"ms":85,"imp":4},"atkB":{"n":8,"ms":90,"imp":4},"hitL":{"n":1,"ms":120},"hitM":{"n":2,"ms":100},"hitH":{"n":2,"ms":115},"die":{"n":6,"ms":130},"down":{"n":2,"ms":200},"fly":{"n":3,"ms":105}}},
    orcShield:{"unit":"orcShield","cell":64,"ax":32,"ay":60,"acts":{"idle":{"n":6,"ms":150},"walk":{"n":8,"ms":100},"run":{"n":8,"ms":70},"atkA":{"n":8,"ms":85,"imp":4},"atkB":{"n":8,"ms":90,"imp":4},"hitL":{"n":1,"ms":120},"hitM":{"n":2,"ms":100},"hitH":{"n":2,"ms":115},"die":{"n":6,"ms":130},"down":{"n":2,"ms":200},"fly":{"n":3,"ms":105}}},
    graveGiant:{"unit":"graveGiant","cell":96,"ax":48,"ay":92,"acts":{"idle":{"n":6,"ms":150},"walk":{"n":8,"ms":100},"run":{"n":8,"ms":70},"atkA":{"n":8,"ms":85,"imp":4},"atkB":{"n":8,"ms":90,"imp":4},"hitL":{"n":1,"ms":120},"hitM":{"n":2,"ms":100},"hitH":{"n":2,"ms":115},"die":{"n":6,"ms":130},"down":{"n":2,"ms":200},"fly":{"n":3,"ms":105}}},
    soulJar:{"unit":"soulJar","cell":64,"ax":32,"ay":60,"acts":{"idle":{"n":6,"ms":150},"walk":{"n":8,"ms":100},"run":{"n":8,"ms":70},"atkA":{"n":8,"ms":85,"imp":4},"atkB":{"n":8,"ms":90,"imp":4},"hitL":{"n":1,"ms":120},"hitM":{"n":2,"ms":100},"hitH":{"n":2,"ms":115},"die":{"n":6,"ms":130},"down":{"n":2,"ms":200},"fly":{"n":3,"ms":105}}},
    orcHorn:{"unit":"orcHorn","cell":64,"ax":32,"ay":60,"acts":{"idle":{"n":6,"ms":150},"walk":{"n":8,"ms":100},"run":{"n":8,"ms":70},"atkA":{"n":8,"ms":85,"imp":4},"atkB":{"n":8,"ms":90,"imp":4},"hitL":{"n":1,"ms":120},"hitM":{"n":2,"ms":100},"hitH":{"n":2,"ms":115},"die":{"n":6,"ms":130},"down":{"n":2,"ms":200},"fly":{"n":3,"ms":105}}}
  });
  // 방어구 차림 시트(2026-12-09): 바탕 종과 동작·장 수가 같은 B·C 그림. costume()이 개체 ID로 골라 섞는다.
  for(const base of ['goblin','orc','skeleton','rockGob','slime','ghoul','ogre','bigbear','bomber','wraithCaster','wolf','boar','orcSpear','orcShield','gobDrummer','orcHorn','skelSoldier','skelarcher','wolfrider','orcrider','wilddog','quillboar','ramcrew'])for(const s of ['B','C'])UNITS[base+s]={...UNITS[base],unit:base+s};
  // 세 번째 차림(D, 2026-12-12): 자주 나오는 종만. 시트가 설치된 종을 여기에 적는다.
  for(const base of ['skeleton','wolf','goblin','orc','slime','boar','rockGob','ghoul','bomber','orcSpear','wraithCaster','orcShield','skelSoldier','wilddog','ogre','bigbear','gobDrummer','orcHorn','skelarcher','quillboar','wolfrider','orcrider'])UNITS[base+'D']={...UNITS[base],unit:base+'D'};
  const fallbackTints={
    quillboar:['boar','#73edce',.55,'#ffe082'],wraithCaster:['skelarcher','#8e5ad6',.72,'#b8f5e6'],
    gobDrummer:['goblin','#e0a838',.65,'#fff0a8'],orcShield:['orc','#4e5a68',.8,'#aeb8c4'],
    graveGiant:['ogre','#6d838a',.82,'#9ef0de'],soulJar:['bomber','#48a89a',.78,'#a8fff0'],orcHorn:['orc','#c48b36',.68,'#ffe29a']
  };
  const oldPacks = new Map(), legacyKinds = new Set(Object.keys(UNITS));
  let hero;
  let style = 'old';
  try { const saved = localStorage.getItem(styleKey); if (Object.hasOwn(SETS,saved)) style = saved; } catch (_) {}
  function setStyle(value) {
    if (value !== 'old' && !Object.hasOwn(SETS,value)) return;
    style = value;
    try { localStorage.setItem(styleKey, value); } catch (_) {}
    if (style === '3d') {
      enforceBudget();
      if (hero) prepareHero(...hero);
    }
    repaintPortraits();
  }

  const DEFAULT_ACTS = {
    idle:{n:6,ms:140}, walk:{n:8,ms:100}, run:{n:8,ms:70},
    atkA:{n:8,ms:55,imp:4}, atkB:{n:8,ms:65,imp:4}, atkC:{n:8,ms:55,imp:4},
    atkD:{n:8,ms:55,imp:4}, atkH:{n:8,ms:75,imp:3}, hit:{n:2,ms:90},
    hitL:{n:1,ms:85}, hitM:{n:2,ms:90}, hitH:{n:2,ms:105}, down:{n:2,ms:200},
    guard:{n:1,ms:140}, rage:{n:6,ms:110}, die:{n:6,ms:125}, fly:{n:3,ms:95},
    work:{n:8,ms:110}, talk:{n:6,ms:130}
  };
  const ACT_FALLBACK = {
    run:['walk'], atkA:['atkB','walk'], atkB:['atkA','walk'], atkC:['atkA','atkB'],
    atkD:['atkB','atkA'], atkH:['atkB','atkA'], hit:['hitM','hitL'],
    hitL:['hitM','hit'], hitM:['hit','hitL'], hitH:['hitM','hit','hitL'],
    down:['hitH','hit','hitM'], guard:['hitL','hit'], rage:['atkB','atkA'],
    fly:['die','hitH'], die:['fly','down','hitH']
  };
  function resolveUnitAct(acts, act) {
    if (Object.hasOwn(acts,act)) return act;
    if (Object.hasOwn(ACT_FALLBACK,act)) {
      for (const key of ACT_FALLBACK[act]) if (Object.hasOwn(acts,key)) return key;
    }
    if (act.startsWith('atk') && acts.walk && Object.keys(acts).every(key => key === 'idle' || key === 'walk')) return 'walk';
    return acts.idle ? 'idle' : Object.keys(acts)[0];
  }
  const hasOwn = (name,kind) => Object.hasOwn(SETS[name]?.units || {},kind);
  function registerUnit(set,kind,u) {
    const legacy = UNITS[kind]?.acts;
    const declared = u.acts || legacy || ['idle','walk'];
    const keys = Array.isArray(declared) ? declared : Object.keys(declared);
    const acts = Object.fromEntries(keys.map(key => [key, {
      ...(DEFAULT_ACTS[key] || DEFAULT_ACTS.idle), ...legacy?.[key],
      ...(Array.isArray(declared) ? {} : declared[key])
    }]));
    const timings = {...acts};
    for (const key of Object.keys(DEFAULT_ACTS)) {
      if (acts[key]) continue;
      const source = resolveUnitAct(acts,key);
      if (!source) continue;
      timings[key] = {...acts[source]};
      if (key === 'run' && source === 'walk') timings.run.ms *= keys.length <= 2 ? .68 : 1/1.35;
      if (key === 'talk' && source === 'idle') timings.talk.ms = 115;
    }
    set.specs[kind] = {acts,timings};
    const scale = u.scale || 1;
    UNITS[kind] ||= {unit:kind, cell:Math.round(u.cell*scale), ax:Math.round(u.ax*scale),
      ay:Math.round(u.ay*scale), acts:timings};
  }
  function unitActs(kind) {
    const au = astraUnit(kind);
    if (au && astraSheet(au, 'idle')) return astraMeta(au).timings;
    const specs = SETS[style]?.specs;
    return (specs?.[kind] || specs?.[steppeColors[kind]?.[0]])?.timings || UNITS[kind]?.acts;
  }
  function loadUnits(name) {
    const set = SETS[name];
    if (set.asked) return;
    set.asked = true;
    function ready(units) {
      set.units = units || {};
      if (name === '3d' && window.DIR3D_HOLD) { set.units = {...set.units}; for (const kind of window.DIR3D_HOLD) delete set.units[kind]; }
      if (name === '3d') {
        set.specs = Object.create(null);
        set.lastReady = Object.create(null);
        for (const [kind,u] of Object.entries(set.units)) registerUnit(set,kind,u);
      }
      if (name === '3d' && style === name && hero) prepareHero(...hero);
      if (borrows(name)) repaintPortraits();
    }
    fetch('art/px/' + set.dir + '/units.json').then(response => {
      if (!response.ok) throw Error(response.status);
      return response.json();
    }).then(ready, () => {
      // 일부 브라우저는 index.html을 직접 열면 이웃 JSON 읽기를 막는다. 웹 묶음에는 units.json을 싣지 않는다(v2.38h 파일 수 한도 512) — 둘 다 같은 내용의 js 사본으로 읽는다.
      const script = document.createElement('script');
      script.src = set.metaJs;
      script.onload = () => ready(window[set.metaVar]);
      script.onerror = () => ready({});
      document.head.appendChild(script);
    });
  }
  function setUnits() {
    const set = SETS[style];
    if (!set) return;
    if (!set.units) loadUnits(style);
    return set.units;
  }
  // 3D 묶음에 없는 유닛(몬스터 등)은 새 그림 묶음에서 빌려 온다(형 2026-12-02 "3D 고르면 몬스터는 새 그림").
  const borrows = name => style === name || (style === '3d' && name === 'new');
  // A removed script can still execute after navigation. The generated pack checks rpDiscard.
  function requestPack(packs,kind,prefix,ready) {
    const previous=packs.get(kind);
    if (previous && (!previous.retryAt || performance.now()<previous.retryAt)) return;
    const script = document.createElement('script');
    packs.set(kind,script);
    script.src = 'js/'+prefix+kind+'.js';
    script.onload = () => { script.rpReady=true; if (packs.get(kind) === script) ready(); };
    script.onerror = () => {
      script.rpReady=true;
      script.retryAt=performance.now()+5000;
      script.remove?.();
    };
    document.head.appendChild(script);
  }
  function forgetPack(packs,kind) {
    const script = packs.get(kind);
    if (script) { script.rpDiscard = true; script.remove?.(); packs.delete(kind); }
  }
  // Track decoded sheets and their coloured canvases together in access order.
  const MAX_SHEET_BYTES = 112*1024*1024;
  let OLD_SHEET_BYTES = (window.RP_SHEET_BUDGET_MB || 160)*1024*1024;   // 검사 엔진은 모든 시트를 한꺼번에 미리 읽으므로 넓혀 쓴다(tools/gfx-engine.js)
  const resident = new Map();
  let partyKinds = new Set();
  let bitmapBytes = 0;
  let releases = 0;
  function release(image) {
    releases++;
    if(coatSheets.has(image)){coatBytes-=coatSheets.get(image);coatSheets.delete(image);}
    const item = resident.get(image);
    if (item) { resident.delete(image); bitmapBytes -= item.bytes; }
    window.RedPotionGfx?.releaseMasks?.(image);
    item?.remove();
    if (image?.getContext) image.width=image.height=0;
    else if (image) {
      image.onload = image.onerror = null;
      image.removeAttribute?.('src');
    }
  }
  function enforceBudget(current) {
    const cap = style === '3d' ? MAX_SHEET_BYTES : OLD_SHEET_BYTES;   // v2.51d 옛·새 도트 화풍도 상한(전엔 3D만 → 옛 화풍 920MB까지 쌓임)
    while (bitmapBytes > cap && resident.size > 1) {
      let oldest=resident.keys().next().value;
      for (const [image,item] of resident) {
        if (image !== current && !partyKinds.has(item.kind)) { oldest=image; break; }
      }
      release(oldest);
    }
  }
  function touch(image,kind,remove) {
    if (!image) return image;
    let item = resident.get(image);
    if (item) resident.delete(image);
    else {
      const bytes=(image.naturalWidth || image.width || 0)*(image.naturalHeight || image.height || 0)*4;
      if (!bytes) return image;
      item={kind,bytes,remove}; bitmapBytes += bytes;
    }
    resident.set(image,item);
    enforceBudget(image);
    return image;
  }
  function sheetFrom(name, kind, act) {
    const set = SETS[name];
    if (!set.units) { loadUnits(name); return; }
    const optional = name === 'new' && optionalUnits.has(kind) && style === 'new';
    if (!set.units[kind] && !optional) return;
    if (name === '3d') {
      act = resolveUnitAct(set.specs[kind].acts,act);
      if (!act) return;
    }
    const path = 'art/px/' + set.dir + '/' + kind + '_' + act + '.png';
    if (!(path in set.images) && !optional && window.ART_PACK && !window.ART_PACK[path]) {
      requestPack(set.packs,kind,set.pack,() => {
        for (const [key,image] of Object.entries(set.images))
          if (image.rpKind === kind && image.naturalWidth) delete window.ART_PACK[key];
        if (!borrows(name)) return;
        if (name === '3d' && hero && (kind === hero[0] || kind === hero[0]+'W')) prepareHero(...hero);
        repaintPortraits();
      });
      return;
    }
    function remove() {
      delete set.images[path];
      if (set.lastReady?.[kind]?.rpAct === act) delete set.lastReady[kind];
      forgetPack(set.packs,kind);
    }
    if (!(path in set.images)) {
      const im = set.images[path] = new Image();
      im.rpKind = kind; im.rpSet = name; im.rpAct = act;
      im.onload = () => {
        if (set.images[path] !== im) return;
        if (window.ART_PACK) delete window.ART_PACK[path];
        touch(im,kind,remove);
        if (name === '3d' && im.naturalWidth) {
          const spec = set.specs[kind];
          const n = Math.max(1,Math.round(im.naturalWidth/set.units[kind].cell));
          for (const key of Object.keys(spec.timings)) {
            if (resolveUnitAct(spec.acts,key) === act) spec.timings[key].n = n;
          }
        }
        if (borrows(name)) repaintPortraits(act);
      };
      im.onerror = () => { im.rpFailed=true; if (set.images[path] === im && borrows(name)) repaintPortraits(act); };
      im.src = path;
    }
    const im = set.images[path];
    if (!im?.naturalWidth) return;
    if (name === '3d') set.lastReady[kind] = im;
    return touch(im,kind,remove);
  }
  function newSheet(kind, act) {
    if (!SETS[style]) return;
    const base = steppeColors[kind]?.[0];
    for (const name of style === '3d' ? ['3d','new'] : ['new']) {
      if (name === 'new' && style === '3d' && !UNITS[kind]?.acts[act]) return;
      const set = SETS[name];
      const own = sheetFrom(name,kind,act);
      if (own) return own;
      if (!set.units) return;
      if (hasOwn(name,kind)) {
        if (name === '3d') break;
        return;
      }
      if (base && hasOwn(name,base)) {
        const source = sheetFrom(name,base,act);
        if (source) return steppePose(kind,source);
        if (name === '3d') return;
      }
    }
    if (!hasOwn('3d',kind) || style !== '3d') return;
    // 새 동작이 내려오는 동안에도 이미 준비된 같은 유닛의 3D 포즈를 그린다.
    const set = SETS['3d'];
    return set.lastReady[kind] || (act !== 'idle' && set.specs[kind].acts.idle && sheetFrom('3d',kind,'idle'));
  }
  // 여자 시트가 없거나 읽는 중이면 같은 동작의 기본 유닛을 그린다.
  function requestOldFemale(variant, act) {
    return ensureOldSheet(variant.unit,act);
  }
  function heroUnit(cls, gender, act) {
    if (gender === 'female' && (cls === 'peddler' || cls === 'mage' || cls === 'archer') && ASTRA.mode > 0 && astraMeta((cls === 'mage' ? 'summoner' : cls) + '_female')) return cls + 'W';   // v2.47i 장궁수도   // v2.47h 새 화풍 여성 행상·소환 법사
    if (cls === 'wizard' || cls === 'knightP') return genderUnit(cls, gender, act);   // v2.47j knightP
    if (gender !== 'female') return cls;
    // 3D 묶음에 남자 시트만 있으면 옛 여자 시트보다 3D 그림을 먼저 쓴다(단추를 눌렀는데 그대로면 헷갈림).
    const su = style === '3d' && setUnits();
    if (style === '3d' && !su) return cls;
    if (su?.[cls+'W']) return cls+'W';
    if (su?.[cls]) return cls;
    const variant = femaleUnit(cls);
    if (!variant.acts[act]) return cls;
    if (style !== '3d') requestOldFemale(variant, act);
    return has(variant.unit, act) ? variant.unit : cls;
  }
  function prepareHero(cls, gender) {
    hero = [cls,gender];
    if (style === '3d') {
      const units=setUnits();
      if (!units) return;
      const kind=gender==='female' && units[cls+'W'] ? cls+'W' : cls;
      if (units[kind]) for (const act of ['idle','walk','run','atkA','atkB','hitL','die']) sheetFrom('3d',kind,act);
      return;
    }
    if (gender !== 'female') return;
    const variant = femaleUnit(cls);
    for (const act in variant.acts) requestOldFemale(variant, act);
  }
  // Red cloth has much less yellow than the mage's skin, wood and gold.
  function blueRobe(source, legacy = false) {
    const cv = document.createElement('canvas');
    cv.width = source.naturalWidth || source.width;
    cv.height = source.naturalHeight || source.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, cv.width, cv.height), data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i+1], b = data[i+2];
      if (!data[i+3]) continue;
      if (legacy ? b > r && r > g : r > g + 24 && r > b + 24 && b >= g - 1) {
        const hi = Math.max(r,b), lo = Math.min(g,b);
        data[i] = lo;
        data[i+1] = lo + (hi-lo) * .53;
        data[i+2] = hi;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return cv;
  }
  // Local-file browsers may allow drawing a sheet but forbid reading its pixels.
  // Build the same palette mask with Canvas blend operations on that path.
  const clothColors = [[142,57,72],[119,51,50],[94,37,38],[134,54,64]];
  function blendRobe(source) {
    const w = source.naturalWidth, h = source.naturalHeight;
    function layer() {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      return canvas.getContext('2d');
    }
    const out = layer(), mask = layer();
    out.fillRect(0,0,w,h);
    out.drawImage(source,0,0);
    function fill(op, color) {
      mask.globalCompositeOperation = op;
      mask.fillStyle = color; mask.fillRect(0,0,w,h);
    }
    for (const [r,g,b] of clothColors) {
      fill('copy','#000');
      mask.globalCompositeOperation = 'source-over'; mask.drawImage(source,0,0);
      fill('difference',`rgb(${r},${g},${b})`);
      fill('color','#000'); // Black at a match, positive luminance everywhere else.
      mask.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) mask.drawImage(mask.canvas,0,0);
      out.globalCompositeOperation = 'multiply';
      out.drawImage(mask.canvas,0,0);
      fill('difference','#fff');
      const lo = Math.min(g,b);
      fill('multiply',`rgb(${lo},${Math.round(lo+(r-lo)*.53)},${r})`);
      out.globalCompositeOperation = 'lighter'; out.drawImage(mask.canvas,0,0);
    }
    out.globalCompositeOperation = 'destination-in';
    out.drawImage(source,0,0);
    return out.canvas;
  }
  function paintSelectedPortrait(icon, cv, kind) {
    const f = frameInfo(kind, 'idle', 2, 0);
    icon.toggleAttribute?.('data-scaled', !!f && f.scale !== 1);
    if (!f?.newArt) return false;
    cv.width = f.w; cv.height = f.h;
    cv.getContext('2d').drawImage(f.image,f.sx,f.sy,f.w,f.h,0,0,f.w,f.h);
    return true;
  }
  function bakeWizard(im, act) {
    if (UNITS.wizard?.unit === 'wizard') return;   // 전용 시트가 있으면 소환 법사 그림을 물들이지 않는다
    try { images['wizard/' + act] = blueRobe(im); }
    catch (error) {
      if (error.name !== 'SecurityError') throw error;
      images['wizard/' + act] = blendRobe(im);
    }
    touch(images['wizard/'+act],'wizard',() => { delete images['wizard/'+act]; });
    if (act === 'idle' && window.customElements) for (const icon of document.querySelectorAll('wizard-portrait')) paintVisible(icon);
  }
  // Use a baked ochre/olive palette even when a local-file canvas disallows pixel reads.
  function bakePeddler(im,act) {
    const cv=document.createElement('canvas');
    cv.width=im.naturalWidth; cv.height=im.naturalHeight;
    const ctx=cv.getContext('2d');
    ctx.drawImage(im,0,0);
    ctx.globalCompositeOperation='color';
    // v0.82b (Claude): 온몸이 풀빛이라 고블린처럼 보였다. 황토색을 반쯤만 입혀 살빛이 남게 한다.
    ctx.globalAlpha=.55; ctx.fillStyle='#b9873a'; ctx.fillRect(0,0,cv.width,cv.height); ctx.globalAlpha=1;
    ctx.globalCompositeOperation='destination-in'; ctx.drawImage(im,0,0);
    images['peddler/'+act]=cv;
    touch(cv,'peddler',() => { delete images['peddler/'+act]; });
    if (act==='idle' && window.customElements)
      for (const icon of document.querySelectorAll('peddler-portrait')) paintVisible(icon);
  }
  function ensureOldSheet(kind,act) {
    const key=kind+'/'+act, path='art/px/dir/'+kind+'_'+act+'.png';
    const remove=() => { delete images[key]; forgetPack(oldPacks,kind); };
    if (key in images) return touch(images[key],kind,remove);
    // v2.39v 웹 묶음은 새 화풍이 있는 종의 옛 색 변형(B~D) 그림을 싣지 않는다(256MB 한도). 옛 화풍에서는 바탕 종 그림으로 대신한다.
    if (window.DIR_OLD_PACKS && /[B-D]$/.test(kind) && !window.DIR_OLD_PACKS.includes(kind) && window.DIR_OLD_PACKS.includes(kind.slice(0,-1)) && !(window.ART_PACK && window.ART_PACK[path])) return ensureOldSheet(kind.slice(0,-1),act);
    if (ownTinted[kind] && !ownTinted[kind].includes(act)) return;
    if (!UNITS[kind]?.acts[act] || !(legacyKinds.has(kind) || kind.endsWith('W') && legacyKinds.has(kind.slice(0,-1)))) return;
    if (window.ART_PACK && !window.ART_PACK[path] && !fallbackTints[kind] && !/[BC]$/.test(kind)) {
      if (window.DIR_OLD_PACKS?.includes(kind)) requestPack(oldPacks,kind,'dir_',() => {
        if (style !== '3d' && !kind.endsWith('W')) for (const a in UNITS[kind].acts) ensureOldSheet(kind,a);
        repaintPortraits();
      });
      return;
    }
    const im = images[key] = new Image();
    const preBake = style !== '3d';
    im.onload = () => {
      if (images[key] !== im) return;
      if (window.ART_PACK) delete window.ART_PACK[path];
      touch(im,kind,remove);
      if (preBake && kind === 'berserker' && !images['peddler/'+act]) bakePeddler(im, act);
      if (preBake && kind === 'mage' && !images['wizard/'+act]) bakeWizard(im, act);
      repaintPortraits(act);
    };
    im.onerror=()=>{im.rpFailed=true;};
    im.src = path;
    return touch(im,kind,remove);
  }
  // 원본 시트가 준비된 뒤 첫 사용 때 한 번만 굽는다. 그림 파일과 픽셀 읽기가 필요 없다.
  const steppeColors = {
    venomSlime:['slime','#9ef048',.82,'#e6ff8a'],silverWolf:['wolf','#9ec5e8',.78,'#eaf6ff'],
    scrapGob:['goblin','#607385',.84,'#b8c7d4'],paleGhoul:['ghoul','#7cdbd0',.76,'#d9fff8'],
    snowWolf:['wolf','#9fb6c8',.78,'#dce6ee'],frostBear:['bigbear','#7d96ab',.82,'#c8d6e2'],
    frostTroll:['ogre','#477260',.86,'#b6d0c8'],iceStag:['boar','#6fa6b8',.84,'#d2ecf2'],frostAlpha:['bigbear','#88abc2',.85,'#e2edf5'],
    giantMireSlime:['slime','#3b7866',.82,'#9ed0be'],
    marshJavelineer:['orcSpear','#4a846c',.82,'#b8dcc8'],
    shellGuard:['ramcrew','#3e6e5c',.86,'#b5c89e'],
    carapaceCrab:['bigbear','#6f7548',.85,'#b8ccb4'],
    swampMaw:['bigbear','#386b5e',.88,'#c2d4a8'],
    marshSpawn:['slime','#4e8a74',.78,'#bce2d2'],
    ironOrc:['orc','#5c6670',.85,'#9ca490'],chainRider:['orcrider','#8c6d46',.82,'#b8a282'],
    ironShielder:['ramcrew','#4c5866',.88,'#aeb8c2'],powderRunner:['bomber','#9e7334',.86,'#d6b47c'],ironWarlord:['ogre','#464f59',.90,'#b89b62'],
    ashBoar:['boar','#737987',1,'#b1ad9f'], ashSlinger:['rockGob','#768493',1,null],
    stoneSpirit:['ogre','#6f7c89',1,'#a7b2be'], shellToad:['slime','#777951',1,'#b9b89c'],
    tuskKing:['boar','#596b83',1,'#bac5ce'],
    chiefBison: ['boar','#9c6040',.88,'#bb9a74'],
    bison: ['boar','#584032',.80,'#a89787'], raider: ['wolfrider','#ae743e',.80,null],
    hound: ['wilddog','#dfc087',.82,'#ffe1aa'], raiderSpear: ['orcSpear','#b57e47',.8,null],
    // v2.16 황금 대사막(새 그림이 오기 전 임시 물들이기)
    duneJackal: ['wilddog','#d4ad6a',.82,'#ffe2ad'], desertScorpion: ['quillboar','#c9a04a',.86,'#f0d898'],
    sandBandit: ['orc','#b88f5a',.8,'#e9d3a8'], mummy: ['ghoul','#cdbb8c',.86,'#f2e6c4'],
    canyonBoar: ['boar','#b08a5c',.8,'#f0dcb0'], cliffQuill: ['quillboar','#8a6f8e',.8,'#e2d2ea'],   // v2.16 붉은 협곡
    emberGhoul: ['ghoul','#8d8f96',.8,'#f3e7b0'], sulfurBomber: ['bomber','#c9c46a',.78,'#d8f6ee'],   // v2.17 불씨 화산지대(코덱스 그림 전 임시 물들임)
    cinderGiant: ['ogre','#4a4652',.86,'#f6eab8'],   // 보스: 검은 현무암에 백금빛
    obsidianShield: ['orcShield','#4d4160',.82,'#cfc4ea'], cinderCaster: ['wraithCaster','#8a8d96',.78,'#c9f2ec'],
    iceSlime: ['slime','#bfe6f2',.82,'#ffffff'], iceShard: ['slime','#9fe0ee',.8,'#ffffff'],   // v2.19 만년 빙원(코덱스 그림 전 임시 물들임)
    frostArcher: ['skelarcher','#c8dcef',.75,'#a8f0dc'], frostRider: ['orcrider','#5b78b8',.78,'#e2ecf4'],
    permafrostShield: ['orcShield','#2f3f6e',.82,'#d8f4ff'], glacierColossus: ['graveGiant','#7fa6c8',.84,'#eaf6ff'],
    canyonRider: ['wolfrider','#7f8a99',.78,'#dde4ee'], faultGiant: ['ogre','#8a6f78',.86,'#eadcd2'],
    // v2.20 깊은 밀림(새 그림 전 임시 물들임): 짙은 초록·이끼·연보라 독. 빨강 없음.
    vineSlime: ['slime','#4e9a3c',.82,'#c8f5b0'], vineSprout: ['slime','#7cc75a',.8,'#e6ffd0'],
    jungleStalker: ['wilddog','#b9a548',.8,'#3d4a2a'], blowgunner: ['skelarcher','#6f8f52',.78,'#cdb6ff'],
    thornBrute: ['ogre','#3f6a38',.86,'#a9d48a'], barkShield: ['orcShield','#5a4a32',.84,'#b9f0a8'],
    ancientTreant: ['graveGiant','#4a6a34',.86,'#cfe8a8'],
    // v2.35d 백염 소금벌: 흰 소금·청록(새 그림 전 임시 — docs/design 그릴 그림 목록)
    brineCrab: ['orcShield','#d8d2bc',.8,'#73edce'], saltHarpooner: ['skelarcher','#c9c2a8',.78,'#73edce'],
    brineHound: ['wilddog','#e2dccb',.8,'#5d7f86'], crystalCaller: ['wraithCaster','#e8e6dc',.78,'#73edce'],
    wreckBrute: ['ogre','#9a948a',.86,'#e8e2d0'], saltKingCrab: ['graveGiant','#ece6d4',.86,'#73edce'],
    // v2.35f 별빛 거석원(그림 전 임시): 황동·청회색 거석 + 청록·보라·황금 성좌빛
    bronzeSentinel: ['orcShield','#9c8a58',.82,'#73edce'], prismCaster: ['skelarcher','#7f86a8',.78,'#c77dff'],
    ruinPanther: ['wilddog','#748294',.82,'#c8f0e8'], lodestoneOrb: ['bomber','#5c6684',.82,'#73edce'],
    monolithGolem: ['ogre','#6e788c',.86,'#ffd166'], starColossus: ['graveGiant','#5d6780',.86,'#c77dff'],
    // v2.35g 구름마루 바람단구(그림 전 임시): 고산 은회·창공 청철 + 하늘·연두·황금 바람빛
    cragIbex: ['boar','#b8c4d0',.82,'#eaf6ff'], galeRider: ['orcrider','#5f87a8',.80,'#8be9fd'],
    stormJavelineer: ['orcSpear','#70899e',.80,'#ffd166'], bastionWard: ['ramcrew','#687a8c',.86,'#8be9fd'],
    tempestRoc: ['bigbear','#5e7e78',.84,'#9be37a'], skyridgeLord: ['graveGiant','#53738f',.86,'#ffd166'],
    // v2.41p 재의 철벽령 마왕군(새 화풍을 끈 옛 그림용 물들이기): 칠흑·재보라 + 청록·심연 보라
    obsidianGuard: ['orcShield','#2a2838',.84,'#48e5e0'], chainEnforcer: ['ogre','#302c3c',.86,'#48e5e0'],
    strandSkeleton: ['skelSoldier','#cfe3f2',.74,'#7fe0ff'], strandArcher: ['skelarcher','#d6e6f2',.74,'#8ad8ff'],   // v2.41u 해골 해협(청백 해골)
    boneArchduke: ['orcHorn','#d8e2ea',.84,'#9fd8ff'], blightBeast: ['bigbear','#3f4a3a',.84,'#b4ff6a'],
    // v2.43a 30부 소환 법사 아군 소환수(적 그림을 영혼색으로 물들임 · 빨강 없음)
    sum_t1_guard: ['skeleton','#73edce',0.65,'#d8fff4'], sum_t1_giant: ['skelSoldier','#73edce',0.72,'#ffffff'], sum_t2_guard: ['skelSoldier','#64d8f0',0.7,'#e6fbff'], sum_t2_archer: ['skelarcher','#64d8f0',0.7,'#e6fbff'], sum_t2_burst: ['bomber','#73edce',0.76,'#e8fff8'], sum_t2_giant: ['skelSoldier','#8be9fd',0.75,'#ffffff'], sum_t3_guard: ['orcSpear','#4de8c2',0.74,'#d4fff0'], sum_t3_archer: ['wraithCaster','#4de8c2',0.74,'#e0fff6'], sum_t3_burst: ['soulJar','#4de8c2',0.78,'#eafff8'], sum_t3_giant: ['graveGiant','#6ef2d6',0.76,'#f0fffb'], sum_t4_guard: ['ironShielder','#9ec8f2',0.76,'#f0f8ff'], sum_t4_archer: ['marshJavelineer','#9ec8f2',0.76,'#f0f8ff'], sum_t4_burst: ['mummy','#88d8ff',0.78,'#ffffff'], sum_t4_giant: ['frostTroll','#b8dcff',0.78,'#ffffff'], sum_t5_guard: ['bronzeSentinel','#d8e6f8',0.78,'#fff6cc'], sum_t5_archer: ['prismCaster','#d8e6f8',0.78,'#e2d4ff'], sum_t5_burst: ['lodestoneOrb','#73edce',0.8,'#fff8d6'], sum_t5_giant: ['wreckBrute','#e6f0ff',0.8,'#fff6cc'], sum_t6_guard: ['blightBeast','#b8c8ff',0.78,'#e8fbff'], sum_t6_archer: ['abyssMage','#b8c8ff',0.78,'#e4d4ff'], sum_t6_burst: ['hexBellringer','#73edce',0.8,'#e4d4ff'], sum_t6_giant: ['boneArchduke','#dce8ff',0.8,'#e4d4ff'],
    abyssMage: ['skelarcher','#3a2f58',.80,'#8c52ff'], outerGateLord: ['ogre','#4a2f7a',.88,'#48e5e0'],   // v2.42d 외성 수문장(29부 6-1: 사슬 집행자 보라 물들이기·확대)
    retalBellringer: ['ogre','#4a3a66',.84,'#48e5e0'], retalCaptainBlade: ['orcShield','#3a2a66',.88,'#9b58f5'], retalCaptainBreaker: ['ogre','#1c3a48',.88,'#28c3d2'],   // v2.48b 보복 역침공
    hexBellringer: ['ogre','#4a3a66',.84,'#48e5e0'], wingBellLord: ['ogre','#3a2f58',.88,'#8c52ff'], wingBoneLord: ['orcHorn','#c8d4e4',.88,'#48e5e0'], wingIronLord: ['graveGiant','#262434',.9,'#48e5e0'], abyssDevourer: ['bigbear','#241c38',.9,'#8c52ff'], ironBreaker: ['graveGiant','#262434',.88,'#48e5e0'], demonKing: ['graveGiant','#181924',.92,'#48e5e0'], demonKingP2: ['graveGiant','#241c38',.95,'#8c52ff'],   // v2.47b 옛 화풍 대체
   
  };
  for (const [id,[base]] of Object.entries(steppeColors)) UNITS[id] = UNITS[base];
  for (const [id,[base]] of Object.entries(steppeColors)) if (!UNITS[id]) UNITS[id] = UNITS[base];   // v2.43a 소환수: 바탕이 뒤에 적힌 물들이기 종이어도
  // v2.16 사막 종 전용 시트(코덱스 그림). 적힌 동작만 자기 시트를 쓰고, 나머지 동작은 물들인 바탕 종을 쓴다.
  const ownTinted = Object.fromEntries(['mummy','desertScorpion','sandBandit','duneJackal','canyonBoar','cliffQuill','canyonRider','faultGiant','emberGhoul','sulfurBomber','obsidianShield','cinderCaster','iceSlime','frostArcher','frostRider','permafrostShield'].map(id=>[id,['idle','walk','atkA','die']]));
  for (const id in ownTinted) legacyKinds.add(id);
  function oldSheet(kind,act) {
    const key = kind+'/'+act;
    if (style === '3d') {
      const set=SETS['3d'], base=steppeColors[kind]?.[0];
      if (!set.units || hasOwn('3d',kind) || hasOwn('3d',base) || !SETS.new.units) return;
      const fresh=SETS.new, borrowed=hasOwn('new',kind) ? kind : base;
      if (hasOwn('new',borrowed) && UNITS[kind]?.acts[act]) {
        const path='art/px/dir_new/'+borrowed+'_'+act+'.png';
        const pending=fresh.images[path];
        if (pending ? !pending.rpFailed : !fresh.packs.get(borrowed)?.rpReady) return;
      }
    }
    if (kind === 'wizard' && UNITS.wizard.unit === 'wizard') return ensureOldSheet(kind,act);   // 광역 법사 전용 시트
    if (kind === 'wizard' || kind === 'peddler') {
      if (!images[key]) {
        const wizard=kind==='wizard', im=ensureOldSheet(wizard?'mage':'berserker',act);
        if (im?.naturalWidth && !images[key]) (wizard ? bakeWizard : bakePeddler)(im,act);
      }
      return touch(images[key],kind,() => { delete images[key]; });
    }
    if (!steppeColors[kind]){
      const im=ensureOldSheet(kind,act),fallback=fallbackTints[kind];
      if(im?.rpFailed && fallback){
        const base=ensureOldSheet(fallback[0],act);
        if(base?.naturalWidth)return steppePose(kind,base,fallback);
      }
      return im;
    }
    if (ownTinted[kind]?.includes(act)) {
      const own=ensureOldSheet(kind,act);
      if (own && !own.rpFailed) return own;
    }
    const source=ensureOldSheet(steppeColors[kind][0],act);
    if (source?.naturalWidth) return steppePose(kind,source);
  }
  const steppePoses = new WeakMap();
  // Access-ordered budget for extra outfit sheets, including in old and new art modes.
  const coatSheets=new Map();
  let coatBytes=0;
  function retainCoat(canvas){
    const bytes=canvas.width*canvas.height*4;
    if(coatSheets.delete(canvas))coatBytes-=bytes;
    coatSheets.set(canvas,bytes);coatBytes+=bytes;
    while(coatSheets.size>1 && coatBytes>32*1024*1024)release(coatSheets.keys().next().value);
    return canvas;
  }
  function steppePose(kind,source,palette=steppeColors[kind]) {
    {const it=resident.get(source);if(it){resident.delete(source);resident.set(source,it);}}   // v2.51d 물들일 바탕 시트도 최근 쓴 것으로(상한에 밀려 놓였다 다시 굽는 것 막기)
    let poses = steppePoses.get(source);
    if (!poses) { poses = {}; steppePoses.set(source,poses); }
    const remove=() => { delete poses[kind]; };
    if (poses[kind]) return touch(poses[kind],kind,remove);
    const [,color,alpha,shade] = palette;
    const cv = document.createElement('canvas');
    cv.rpSet = source.rpSet; cv.rpKind = source.rpKind; cv.rpAct = source.rpAct;
    cv.width = source.naturalWidth || source.width; cv.height = source.naturalHeight || source.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(source,0,0);
    ctx.globalCompositeOperation = 'color'; ctx.fillStyle = color; ctx.globalAlpha = alpha;
    ctx.fillRect(0,0,cv.width,cv.height);
    if (shade) {
      const bright=['venomSlime','silverWolf','paleGhoul'].includes(kind);
      ctx.globalCompositeOperation = (bright || kind === 'hound' || optionalUnits.has(kind)) ? 'screen' : 'multiply';
      ctx.globalAlpha = bright ? .30 : (kind === 'hound' || optionalUnits.has(kind)) ? .24 : .75; ctx.fillStyle = shade;
      ctx.fillRect(0,0,cv.width,cv.height);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(source,0,0);
    poses[kind]=cv;
    return touch(cv,kind,remove);
  }
  const coats={
    fur:['#ab9775','#838c84'],skin:['#969757','#818f87'],bone:['#afa893','#8c9ba2'],
    steel:['#8c8992','#7b9692'],jelly:['#87a69c','#8a91aa']
  };
  const coatTable={};
  for(const [tone,kinds] of Object.entries({
    fur:'wolf wilddog boar bigbear quillboar silverWolf wolfrider orcrider',
    skin:'goblin gobChief orc gobDrummer rockGob ogre ghoul paleGhoul',
    bone:'skeleton skelSoldier skelarcher wraithCaster graveGiant soulJar',
    steel:'orcShield scrapGob bomber ramcrew orcSpear orcHorn ironOrc',jelly:'slime venomSlime'
  }))for(const k of kinds.split(' '))coatTable[k]=coats[tone];
  const costumes=new WeakMap();
  function costume(m,kind){
    if(!coatTable[kind] || m.elite || m.boss || m.midBoss || m.dungeonBoss || m.d?.tier==='elite' || m.ally || m.id==null)return;
    const saved=costumes.get(m);
    if(saved?.base===kind && saved.id===m.id)return saved;
    let seed=2166136261;
    for(const ch of String(m.id))seed=Math.imul(seed^ch.charCodeAt(0),16777619);
    seed>>>=0;
    const sheets=[kind,...['B','C','D'].map(s=>kind+s).filter(k=>UNITS[k])];
    const tone=seed%3,art=sheets[Math.floor(seed/3)%sheets.length];
    const result={base:kind,id:m.id,art,tone,scale:[.94,1,1.06][Math.floor(seed/17)%3],
      palette:tone?[null,coatTable[kind][tone-1],.20,null]:null};
    costumes.set(m,result);return result;
  }
  // v2.06c 사람 차림 색: 살·가죽·나무 빛(주황~갈색)은 두고, 채도 높은 옷은 색조를 돌리고, 무채색 쇠는 물들인다.
  const dyed=new WeakMap();
  function dyeSheet(image,dye){
    let set=dyed.get(image);
    if(!set){set={};dyed.set(image,set);}
    if(set[dye.key]?.width)return set[dye.key];
    const cv=document.createElement('canvas');
    cv.rpSet=image.rpSet;cv.rpKind=image.rpKind;cv.rpAct=image.rpAct;
    cv.width=image.naturalWidth||image.width;cv.height=image.naturalHeight||image.height;
    const ctx=cv.getContext('2d');ctx.drawImage(image,0,0);
    try{
      const data=ctx.getImageData(0,0,cv.width,cv.height),d=data.data,to=dye.hue,metal=dye.metal;
      for(let i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),span=max-min;
        let h=span?(max===r?((g-b)/span+6)%6:max===g?(b-r)/span+2:(r-g)/span+4)*60:0;
        const sat=max?span/max:0,warm=h>5 && h<65;
        // 쇠: 무채색, 또는 살짝 색이 도는 밝은 강철(살빛보다 흐림)
        if(span<.10 || span<.2 && max>.45 && !(warm && sat>.22)){
          if(!metal || max<.22)continue;
          const k=.85,lum=(max+min)/2+.14;
          d[i]=Math.min(255,Math.round(255*(r*(1-k)+lum*metal[0]/255*1.3*k)));d[i+1]=Math.min(255,Math.round(255*(g*(1-k)+lum*metal[1]/255*1.3*k)));d[i+2]=Math.min(255,Math.round(255*(b*(1-k)+lum*metal[2]/255*1.3*k)));
          continue;
        }
        if(to==null)continue;
        // 살·머리·가죽·나무(따뜻한 색인데 흐리거나 어두움)는 그대로 둔다. 선명한 옷만 목표 색으로 바꾼다.
        if(warm ? sat<.52 || max<.4 : span<.12)continue;
        h=to/360;
        const s6=h*6,c=span,x=c*(1-Math.abs(s6%2-1));
        const [R,G,B]=s6<1?[c,x,0]:s6<2?[x,c,0]:s6<3?[0,c,x]:s6<4?[0,x,c]:s6<5?[x,0,c]:[c,0,x];
        d[i]=Math.round(255*(R+min));d[i+1]=Math.round(255*(G+min));d[i+2]=Math.round(255*(B+min));
      }
      ctx.putImageData(data,0,0);
    }catch(error){
      if(error.name!=='SecurityError')throw error;
      // 픽셀을 읽을 수 없는 환경(로컬 파일): 색조 필터로 통째로 돌린다.
      ctx.clearRect(0,0,cv.width,cv.height);ctx.filter='hue-rotate('+(dye.hue==null?0:dye.hue-210)+'deg)';ctx.drawImage(image,0,0);ctx.filter='none';
    }
    return set[dye.key]=cv;
  }
  function heroDye(cloth,metal){
    const L=window.DATA?.HERO_LOOK;if(!L)return null;
    const c=L.cloth[cloth|0]||L.cloth[0],m=L.metal[metal|0]||L.metal[0];
    if(c.hue==null && !m.color)return null;
    return {dye:{key:(cloth|0)+'-'+(metal|0),hue:c.hue,metal:m.color}};
  }
  function coatImage(look,image){
    if(look?.dye)return retainCoat(dyeSheet(image,look.dye));
    return look?.palette?retainCoat(steppePose(look.art+look.tone,image,look.palette)):image;
  }
  UNITS.peddler=UNITS.berserker;
  UNITS.wizard ||= UNITS.mage;   // 전용 시트가 등록돼 있으면 그대로 쓴다(2026-12-08)
  const fallback = new WeakMap();
  function wizardPose(source) {
    if (!fallback.has(source)) fallback.set(source, blueRobe(source, true));
    return touch(fallback.get(source),'wizard',() => fallback.delete(source));
  }
  // 아스트라(리얼 화풍) 시험 그림(2026-12-16): 그림 묶음과 상관없이 정해진 유닛만 큰 칸 그림으로 바꿔 그린다.
  // 0 끔 · 1 크게(칸 그대로) · 2 같은 크기(절반으로 줄여 그림). 그림 정보는 js/art_dir_astra_file_meta.js(tools/astra_knight_build.py).
  // 유닛: 기사 전부(무기·성별·모양), 고블린·슬라임과 그 차림(B·C·D). 등급 문지기(knightS_g2 …)와 나머지는 제 그림 그대로.
  const astraKey = 'rp_astra_knight', ASTRA = {mode:0, images:{}, meta:{}};
  try { ASTRA.mode = Math.max(0, Math.min(2, Number(localStorage.getItem(astraKey)) || 0)); } catch (_) {}
  const ASTRA_FALLBACK = {run:['walk'], atkB:['atkA'], atkC:['atkA'], atkD:['atkB','atkA'], atkH:['atkB','atkA'], hit:['hitM'], hitL:['hitM'], hitH:['hitM'],
    down:['die'], fly:['die'], guard:['idle'], rage:['idle'], work:['idle'], talk:['idle']};
  const ASTRA_FOLK = new Set(['merchant', 'smith', 'alchemist', 'captain', 'coachman', 'sentry', 'villagerm', 'villagerf', 'adventurer']);   // 성 안 사람(15부): 서 있는 그림만, 연금술사·경비대장은 걷기도
  function astraMeta(unit) {
    if (unit in ASTRA.meta) return ASTRA.meta[unit];
    const u = window.DIR_ASTRA_META?.[unit];
    if (!u?.acts?.idle && !(unit === 'peddlerpull' && u?.acts?.walk)) return ASTRA.meta[unit] = null;   // v2.43e 수레 끌기 유닛은 걷기·달리기만 있다
    const source = key => u.acts[key] ? key : (ASTRA_FALLBACK[key] || []).find(k => u.acts[k]);
    const timings = {};
    for (const key of Object.keys(DEFAULT_ACTS)) { const src = source(key); if (src) timings[key] = {...u.acts[src]}; }
    if (timings.run && !u.acts.run) timings.run.ms = Math.round(timings.run.ms / 1.35);
    return ASTRA.meta[unit] = {unit, cell:u.cell, ax:u.ax, ay:u.ay, timings, source, acts:u.acts, file:u.file, ox:u.ox | 0, oy:u.oy | 0, rows:u.rows || null};   // file·ox·oy: 여러 유닛을 한 파일에 묶은 경우(tools/astra_knight_build.py PACKS)
  }
  // 이 유닛이 시험 그림을 쓰면 그 그림 이름(knight·goblin·slime), 아니면 null
  // v2.39i 들판 둘째 무리(게임 종 이름 → 새 화풍 유닛). 색 변형(B~D)은 같은 그림을 쓴다
  const FIELD2 = {demonKing:'fdemonKingP1', demonKingP2:'fdemonKingP2',   // v2.47b 35부 칠흑의 마왕
    retalBellringer:'fhexBellringer', retalCaptainBlade:'fobsidianGuard', retalCaptainBreaker:'fchainEnforcer',   // v2.48b 36부 보복 역침공
    innerCaptainBlade:'fobsidianGuard', innerCaptainWard:'fobsidianGuard', wingBoneLord:'fboneArchduke', wingBellLord:'fhexBellringer', wingIronLord:'fironBreaker', abyssDevourer:'fabyssDevourer',   // v2.44c 날개 군단장
    boneArchduke:'fboneArchduke', blightBeast:'fblightBeast', obsidianGuard:'fobsidianGuard', chainEnforcer:'fchainEnforcer', outerGateLord:'fchainEnforcer', abyssMage:'fabyssMage', hexBellringer:'fhexBellringer', ironBreaker:'fironBreaker', bronzeSentinel:'fbronzeSentinel', lodestoneOrb:'flodestoneOrb', cragIbex:'fcragIbex', galeRider:'fgaleRider', tempestRoc:'ftempestRoc', skelarcher:'fskelarcher', bomber:'fbomber', rockGob:'fslinger', wolfrider:'fwolfrider', ogre:'fogre', orc:'forc', orcSpear:'forcjav', bigbear:'fbear', wraithCaster:'fwraith', wilddog:'fwilddog', ghoul:'fghoul', gobChief:'fgobChief', gobDrummer:'fgobDrummer', orcShield:'forcShield', orcHorn:'forcHorn', orcrider:'forcrider', quillboar:'fquillboar', silverWolf:'fsilverWolf', scrapGob:'fscrapGob', graveGiant:'fgraveGiant', soulJar:'fsoulJar', venomSlime:'fvenomSlime', paleGhoul:'fghoul', ramcrew:'framcrew', bison:'fbison', raider:'fraider', hound:'fhound', raiderSpear:'fraiderSpear', desertScorpion:'fdesertScorpion', sandBandit:'fsandBandit', mummy:'fmummy', ironShielder:'fironShielder', ashBoar:'fashBoar', chainRider:'fchainRider', ironWarlord:'fironWarlord', tuskKing:'ftuskKing', swampMaw:'fswampMaw', frostAlpha:'ffrostAlpha', emberGhoul:'femberGhoul', cinderCaster:'fcinderCaster', obsidianShield:'fobsidianShield', cinderGiant:'fcinderGiant', iceSlime:'ficeSlime', frostArcher:'ffrostArcher', frostRider:'ffrostRider', permafrostShield:'fpermafrostShield', glacierColossus:'fglacierColossus', vineSlime:'fvineSlime', barkShield:'fbarkShield', ancientTreant:'fancientTreant', brineCrab:'fbrineCrab', saltHarpooner:'fsaltHarpooner', crystalCaller:'fcrystalCaller', saltKingCrab:'fsaltKingCrab', snowWolf:'fsnowWolf', frostBear:'ffrostBear', giantMireSlime:'fgiantMireSlime', shellGuard:'fshellGuard', ashSlinger:'fashSlinger', ironOrc:'fironOrc', powderRunner:'fpowderRunner', shellToad:'fshellToad', stoneSpirit:'fstoneSpirit', canyonRider:'fcanyonRider', iceStag:'ficeStag', frostTroll:'ffrostTroll', marshJavelineer:'fmarshJavelineer', carapaceCrab:'fcarapaceCrab', sulfurBomber:'fsulfurBomber', jungleStalker:'fjungleStalker', blowgunner:'fblowgunner', thornBrute:'fthornBrute', brineHound:'fbrineHound', wreckBrute:'fwreckBrute', prismCaster:'fprismCaster', ruinPanther:'fruinPanther', stormJavelineer:'fstormJavelineer', monolithGolem:'fmonolithGolem', bastionWard:'fbastionWard', starColossus:'fstarColossus', skyridgeLord:'fskyridgeLord', duneJackal:'fduneJackal', canyonBoar:'fcanyonBoar', cliffQuill:'fcliffQuill', faultGiant:'ffaultGiant', iceShard:'ficeShard', vineSprout:'fvineSprout', marshSpawn:'fmarshSpawn', strandSkeleton:'fstrandSkeleton', strandArcher:'fstrandArcher', tb_goblinKing:'ftb_goblinKing', tb_moonWolfKing:'ftb_moonWolfKing', tb_ironJaw:'ftb_ironJaw', tb_cryptLich:'ftb_cryptLich', tb_blackmaneChief:'ftb_blackmaneChief', tb_quarryColossus:'ftb_quarryColossus', tb_sunPharaoh:'ftb_sunPharaoh', tb_topazGiant:'ftb_topazGiant', tb_brineTitan:'ftb_brineTitan', tb_frostTrollKing:'ftb_frostTrollKing', tb_sluiceBehemoth:'ftb_sluiceBehemoth', tb_brassColossus:'ftb_brassColossus', tb_iceEmpress:'ftb_iceEmpress', tb_stormIronwing:'ftb_stormIronwing', tb_jungleGuardian:'ftb_jungleGuardian', mb_goblinCaptain:'fmb_goblinCaptain', mb_silverAlpha:'fmb_silverAlpha', mb_mineForeman:'fmb_mineForeman', mb_ossuaryKnight:'fmb_ossuaryKnight', mb_blackmaneCenturion:'fmb_blackmaneCenturion', mb_quarryGolem:'fmb_quarryGolem', mb_tombMummy:'fmb_tombMummy', mb_windShaman:'fmb_windShaman', mb_saltOverseer:'fmb_saltOverseer', mb_frostrootWarden:'fmb_frostrootWarden', mb_sluiceExecutor:'fmb_sluiceExecutor', mb_starWarden:'fmb_starWarden', mb_mirrorCaptain:'fmb_mirrorCaptain', mb_windmillCaptain:'fmb_windmillCaptain', mb_vinePriest:'fmb_vinePriest', mb_moltenForeman:'fmb_moltenForeman', mb_obsidianSentinel:'fmb_obsidianSentinel', mb_offeringPriest:'fmb_offeringPriest', mb_guardianAzure:'fmb_guardianAzure', mb_guardianWhite:'fmb_guardianWhite', mb_guardianGold:'fmb_guardianGold', mb_guardianBlack:'fmb_guardianBlack', chiefBison:'fchiefBison'};   // v2.54b 찐 보스   // v2.53b 코덱스 187
  // v2.47e 새 화풍 차림: 성별(…W)·모양 꼬리(_b 경장·두건, _c 중장·쇠모자)를 코덱스 132~138 차림 시트로. 여성이 먼저(모양 그림이 따로 없다).
  function astraLook(unit, kind) {
    const wz = unit === 'wizard' && /^wizard[SB]?(M)?(?:_([bc]))?$/.exec(kind), m = wz || /^(?:knight|crossbow)[SH]?(W)?(?:_([bc]))?$/.exec(kind);
    const ar = (unit === 'archer' || unit === 'peddler' || unit === 'summoner') && /^(?:archer|peddler|mage)_([bc])$/.exec(kind);
    if (ar) { const look = unit + (ar[1] === 'b' ? '_light' : '_heavy'); return astraMeta(look) ? look : null; }   // v2.47l 장궁수 · v2.47m 행상·소환 법사
    if (!m) return (unit === 'peddler' || unit === 'summoner' || unit === 'archer') && /^(?:peddler|mage|archer)W$/.test(kind) && astraMeta(unit + '_female') ? unit + '_female' : null;   // v2.47h
    const female = wz ? !m[1] : !!m[1];   // 법사는 거꾸로: 이름에 M이 없으면 여성(옛 그림이 소녀라 남성판이 wizardM)
    const look = female ? 'female' : m[2] === 'b' ? 'light' : m[2] === 'c' ? 'heavy' : null;
    return look && astraMeta(unit + '_' + look) ? unit + '_' + look : null;
  }
  function astraUnit(kind) {
    if (ASTRA.mode <= 0 || typeof kind !== 'string') return null;
    { const vm = /^(.+?)([BC])$/.exec(kind), fu = vm && FIELD2[vm[1]]; if (fu && astraMeta(fu + vm[2])) return fu + vm[2]; }   // v2.48n 바깥 땅 몹 차림(houndB → fhoundB)
    const unit = /^knightP/.test(kind) && astraMeta('lancer') ? 'lancer' : /^knight/.test(kind) ? (/_g\d/.test(kind) ? null : 'knight') : /^archer/.test(kind) ? 'archer' : /^crossbow/.test(kind) ? 'crossbow' : /^mage/.test(kind) && astraMeta('summoner') ? 'summoner' : /^peddler/.test(kind) && astraMeta('peddler') ? 'peddler' : /^(wizard|mage)/.test(kind) ? 'wizard' :   /* v2.43c 소환 법사·행상 전용 새 그림 */ /^lancer/.test(kind) ? 'lancer' : /^berserker/.test(kind) ? 'greatsword' : /^(goblin|slime)[B-D]?$/.test(kind) ? kind.replace(/[B-D]$/, '') : /^(wolf|boar)[B-D]?$/.test(kind) ? 'f' + kind.replace(/[B-D]$/, '') : /^(skeleton|skelSoldier)[B-D]?$/.test(kind) ? 'fskeleton' : FIELD2[kind.replace(/[B-D]$/, '')] ? FIELD2[kind.replace(/[B-D]$/, '')] : ASTRA_FOLK.has(kind) ? kind : null;
    if (unit === 'lancer' && (/^knightPW/.test(kind) || kind === 'lancer_female') && astraMeta('lancer_female')) return 'lancer_female';
    if (unit === 'greatsword' && kind === 'berserker_female' && astraMeta('greatsword_female')) return 'greatsword_female';
    { const lg = (unit === 'lancer' || unit === 'greatsword') && /^(?:lancer|berserker|knightP)_([bc])$/.exec(kind), look = lg && unit + (lg[1] === 'b' ? '_light' : '_heavy'); if (look && astraMeta(look)) return look; }   // v2.47n 창기사·대검 기사 경장·중갑   // v2.47k 여성 대검 기사   // v2.47j 여성 창기사
    if ((unit === 'knight' || unit === 'crossbow' || unit === 'wizard' && /^wizard/.test(kind) || unit === 'peddler' || unit === 'summoner' || unit === 'archer')) { const look = astraLook(unit, kind); if (look) return look; }   // v2.47e 새 화풍 차림(여성·경장/두건·중장/쇠모자)
    if (!unit && !ASTRA_OWN_OLD.has(kind)) { const base = (steppeColors[kind] || fallbackTints[kind])?.[0]; if (base && base !== kind && (!steppeColors[base] || /^sum_t/.test(kind))) return astraUnit(base); }   // v2.39u 다른 땅 종: 기본 종의 새 그림을 물들여 쓴다(astraTint)
    return unit && astraMeta(unit) ? unit : null;
  }
  // 물들일 종이면 [바탕 종, 색, 세기, 그늘색], 아니면 null. 자기 새 그림이 있는 종(FIELD2 등)은 물들이지 않는다.
  const ASTRA_OWN_OLD = new Set();
  const OVER_TINT = {retalCaptainBlade: ['obsidianGuard', '#9b58f5', .36, '#3a2a66'], retalCaptainBreaker: ['chainEnforcer', '#28c3d2', .34, '#1c3a48'], outerGateLord: ['chainEnforcer', '#b48cff', .2, '#4a3a7a'], innerCaptainBlade: ['obsidianGuard', '#28c3d2', .34, '#1c3a48'], innerCaptainWard: ['obsidianGuard', '#9b58f5', .36, '#3a2a66']};   // v2.46b 33부 6-1 친위 기사단장(창백 청록·심연 자수정)   // v2.42d 자기 새 그림 위에 다시 물들이는 종
  function astraTint(kind) {
    if (OVER_TINT[kind]) return OVER_TINT[kind];
    if (typeof kind !== 'string' || /^(knight|archer|crossbow|wizard|mage|lancer|berserker|peddler)/.test(kind) || FIELD2[kind.replace(/[B-D]$/, '')] || /^(goblin|slime|wolf|boar|skeleton|skelSoldier)[B-D]?$/.test(kind) || ASTRA_FOLK.has(kind)) return null;
    return steppeColors[kind] || fallbackTints[kind] || null;
  }
  const pullOf = (unit, act) => unit === 'peddler' && (act === 'walk' || act === 'run') && astraMeta('peddlerpull') ? 'peddlerpull' : unit;   // v2.43e 행상은 걷기·달리기를 수레 끌기로(주인 텔레그램 5634)
  function astraSheet(unit, act) {
    unit = pullOf(unit, act);
    // 시트 한 장에 동작 여러 개가 세로로 쌓여 있다(acts[동작].sheet = 파일, .at = 몇 번째 5줄 묶음).
    const meta = astraMeta(unit), src = meta?.source(act);
    if (!src) return;
    const name = meta.file ? meta.file.replace(/\.png$/, '') : unit + '_' + (meta.acts[src].sheet || src);
    let im = ASTRA.images[name];
    if (!im) {
      im = ASTRA.images[name] = new Image();      im.onload = () => repaintPortraits();
      im.onerror = () => { im.rpFailed = true; };
      im.src = 'art/px/dir_astra/' + name + '.png';
    }
    im.rpLast = Date.now();   // v2.48l 오래 안 그린 큰 장을 놓으려고
    return im.naturalWidth ? im : undefined;
  }
  function astraFrame(unit, act, sec, frame, tintKind) {
    unit = pullOf(unit, act);
    const im = astraSheet(unit, act);
    if (!im) return;
    const meta = astraMeta(unit), c = meta.cell, src = meta.source(act), spec = meta.acts[src], n = Math.max(1, spec.n | 0);
    let f = Math.max(0, Math.min(n - 1, frame | 0));
    if (act !== src) {
      if (act === 'guard') f = 0;
      if (act === 'down') f = n - 1;
      if (act === 'fly') f = [1, Math.floor(n / 2), n - 1][Math.max(0, Math.min(2, frame | 0))];
    }
    const [row, flip] = ROWS[sec];
    const sx = meta.ox + (spec.ox | 0) + f*c, sy = meta.oy + (meta.rows ? (spec.at | 0) * 3 + meta.rows[row] : (spec.at | 0) * 5 + row) * c;   // rows: 3방향만 그린 유닛은 줄 3개로 실려 있다
    const pal = tintKind && astraTint(tintKind);
    const cut = astraSlice(im, sx, sy, c, pal ? tintKind : null, pal);
    if (!cut && window.ASTRA_HALF) return;   // 절반 그림은 잘라서만 그린다
    return {image:cut || im, newArt:true, astra:true, sx:cut ? 0 : sx, sy:cut ? 0 : sy,
       w:c, h:c, ax:meta.ax, ay:meta.ay, face:flip ? -1 : 1, scale:ASTRA.mode === 2 ? .5 : 1};
  }
  // v2.39n 폰 렉(주인 폰 12-17: 한 장 그리기 20~27ms인데 초당 3~7장): 큰 그림(한 장 30~56MB로 풀림) 여러 장에서 매번 직접 그리면
  //   폰이 메모리가 모자라 풀어 둔 그림을 버렸다가 다시 푸는 일을 장마다 되풀이한다. 쓰는 칸만 작은 그림으로 잘라 두고 그걸 그린다.
  const SLICES = { map: new Map(), bytes: 0, cuts: 0, cap: ((typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ? 24 : 192) * 1048576 };   // v2.48l 폰 72→40MB(순회 꺼짐) · v2.48r 40→24MB(v2.48p 블랙박스: 잘라 둔 칸이 꺼질 때 31~38MB로 캔버스 1위)
  function astraSlice(im, sx, sy, c, tintKind, pal) {
    if (typeof HTMLImageElement === 'undefined' || !(im instanceof HTMLImageElement)) return null;   // 검사용 가짜 그림은 자르지 않는다
    let per = SLICES.map.get(im);
    if (!per) SLICES.map.set(im, per = new Map());
    const key = tintKind ? sx * 8192 + sy + '|' + tintKind : sx * 8192 + sy;
    let cv = per.get(key);
    if (cv) { cv.rpUse = ++SLICES.cuts; return cv; }
    try {
      cv = document.createElement('canvas'); cv.width = cv.height = c;
      const g = cv.getContext && cv.getContext('2d');
      if (!g || !g.drawImage) return null;
      const hf = window.ASTRA_HALF ? .5 : 1;   // v2.41l 웹판은 새 화풍 그림을 절반 크기로 싣는다(폰 메모리) → 원래 칸 크기로 펼쳐 자른다
      if (hf < 1) g.imageSmoothingEnabled = false;
      g.drawImage(im, sx * hf, sy * hf, c * hf, c * hf, 0, 0, c, c);
      if (pal) {   // steppePose와 같은 물들이기(색 → 그늘 → 원래 모양으로 오려내기)
        const [, color, alpha, shade] = pal, bright = ['hound'].includes(tintKind) || optionalUnits.has(tintKind);
        g.globalCompositeOperation = 'color'; g.fillStyle = color; g.globalAlpha = alpha; g.fillRect(0, 0, c, c);
        if (shade) { g.globalCompositeOperation = bright ? 'screen' : 'multiply'; g.globalAlpha = bright ? .24 : .75; g.fillStyle = shade; g.fillRect(0, 0, c, c); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(im, sx * hf, sy * hf, c * hf, c * hf, 0, 0, c, c); g.globalCompositeOperation = 'source-over';
      }
    } catch (_) { return null; }
    cv.rpUse = ++SLICES.cuts; cv.rpBytes = c * c * 4;
    per.set(key, cv); SLICES.bytes += cv.rpBytes;
    if (SLICES.bytes > SLICES.cap) {   // 오래 안 쓴 칸부터 4분의 1을 버린다
      const all = [];
      for (const [img, m] of SLICES.map) for (const [k, v] of m) all.push([v.rpUse, img, k, v]);
      all.sort((a, b) => a[0] - b[0]);
      for (const [, img, k, v] of all) { if (SLICES.bytes <= SLICES.cap * .75) break; SLICES.map.get(img).delete(k); SLICES.bytes -= v.rpBytes; v.width = v.height = 0; }
    }
    return cv;
  }
  // v2.48k 폰 꺼짐(주인 순회 보고 12-18): 땅을 옮겨도 새 화풍 큰 그림(웹판 한 장 풀면 약 14MB)을 놓지 않아
  //   분지→대초원→사막→고원→황무지에서 3장→13장, 그림 33→206MB로 쌓였다. 땅이 바뀔 때 지금 땅·파티가 쓰지 않는 장과 그 잘라 둔 칸을 놓는다.
  //   주인공 쪽 그림(직업·차림)은 놓지 않는다(다시 풀면 잠깐 옛 그림이 보임).
  const ASTRA_HERO = /^(?:knight|lancer|greatsword|berserker|archer|crossbow|wizard|summoner|peddler|mage)/;
  function astraSheetNames(unit) {
    const meta = astraMeta(unit);
    if (!meta) return [];
    if (meta.file) return [meta.file.replace(/\.png$/, '')];
    return [...new Set(Object.keys(meta.acts).map(a => unit + '_' + (meta.acts[a].sheet || a)))];
  }
  // v2.48l 같은 땅 안에서도 maxAge 동안 안 그린 큰 장(주인공 쪽 빼고)과 그 잘라 둔 칸을 놓는다. 폰은 큰 장 하나가 수십 MB.
  function trimIdleAstra(maxAge) {
    const now = Date.now(); let freed = 0;
    for (const [name, im] of Object.entries(ASTRA.images)) {
      if (ASTRA_HERO.test(name) || !im.rpLast || now - im.rpLast < maxAge) continue;
      const per = SLICES.map.get(im);
      if (per) { for (const cv of per.values()) { SLICES.bytes -= cv.rpBytes || 0; cv.width = cv.height = 0; } SLICES.map.delete(im); }
      im.onload = im.onerror = null; im.removeAttribute?.('src');
      delete ASTRA.images[name]; freed++;
    }
    return freed;
  }
  function trimAstra(keepKinds) {
    const keepNames = new Set();
    for (const kind of keepKinds) {
      if (typeof kind !== 'string') continue;
      for (const k of [kind, kind + 'B', kind + 'C']) { const au = astraUnit(k); if (au) for (const n of astraSheetNames(au)) keepNames.add(n); }   // v2.48n 차림 시트도 남긴다
    }
    let freed = 0;
    for (const [name, im] of Object.entries(ASTRA.images)) {
      if (keepNames.has(name) || ASTRA_HERO.test(name)) continue;
      const per = SLICES.map.get(im);
      if (per) { for (const cv of per.values()) { SLICES.bytes -= cv.rpBytes || 0; cv.width = cv.height = 0; } SLICES.map.delete(im); }
      im.onload = im.onerror = null; im.removeAttribute?.('src');
      delete ASTRA.images[name]; freed++;
    }
    return freed;
  }
  function astraPreload() {
    // v2.39b: 전부 미리 부르지 않는다. 그림 파일이 13개(한 장에 메모리 45~60MB)라 폰에서 한꺼번에 풀면 화면이 검게 멈춘다(주인 폰 12-16).
    //   주인공 기사만 미리 부르고, 나머지는 처음 그릴 때 astraSheet가 부른다(그동안은 옛 그림).
    for (const act of Object.keys(astraMeta('knight')?.timings || {})) astraSheet('knight', act);
  }
  function astraWarmAll() { for (const unit of Object.keys(window.DIR_ASTRA_META || {})) for (const act of Object.keys(astraMeta(unit)?.timings || {})) astraSheet(unit, act); }   // 검사·도구용: 전부 미리 부르기(게임은 안 쓴다)
  function setAstra(mode) {
    ASTRA.mode = Math.max(0, Math.min(2, mode | 0));
    window.PIXEL_ENV?.astraProps?.(ASTRA.mode > 0);   // v2.40a 들판 소품(나무·꽃)도 같이 바꾼다
    try { localStorage.setItem(astraKey, String(ASTRA.mode)); } catch (_) {}
    if (ASTRA.mode) astraPreload();
    repaintPortraits();
    return ASTRA.mode;
  }
  if (ASTRA.mode) astraPreload();
  // 화면 방향(픽셀 벡터) → [줄, 좌우 반전]. 줄: 0 S(아래) · 1 SW · 2 W · 3 NW · 4 N(위)
  const ROWS = [[2, true], [1, true], [0, false], [1, false], [2, false], [3, false], [4, false], [3, true]];   // E, SE, S, SW, W, NW, N, NE
  function sector(sx, sy) { return ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8; }
  function has(kind, act) {
    act ||= 'idle';
    const au = astraUnit(kind);
    if (au && astraSheet(au, act)) return true;
    const im = newSheet(kind,act) || oldSheet(kind,act);
    return !!(im && (im.naturalWidth || im.width));
  }
  function frameInfo(kind, act, sec, frame) {
    const au = astraUnit(kind), astra = au && astraFrame(au, act, sec, frame, kind);
    if (astra) return astra;
    const U = UNITS[kind];
    const selected = newSheet(kind,act), im = selected || oldSheet(kind,act);
    if (!U || !im || !(im.naturalWidth || im.width)) return false;
    // scale: 고해상도 시트(예: 128칸)를 화면에서는 줄여 그린다. ax·ay·w·h는 시트 픽셀 단위.
    const {cell:c, ax, ay, scale = 1} = selected ? SETS[selected.rpSet || style].units[selected.rpKind || kind] || {cell:selected.naturalHeight/5,ax:selected.naturalHeight/10,ay:selected.naturalHeight/5-4} : U;
    const source = selected?.rpAct;
    const n = Math.max(1, Math.round((im.naturalWidth || im.width) / c));
    let f = Math.max(0, Math.min(n - 1, frame | 0));
    if (selected?.rpSet === '3d' && act !== source) {
      if (act === 'guard' || source === 'idle' && (act.startsWith('hit') || act === 'down')) f = 0;
      if (act === 'down' && source.startsWith('hit') || source === 'idle' && (act === 'die' || act === 'fly')) f = n - 1;
      if (act === 'fly' && source === 'die') f = [0, Math.floor(n/2), n-1][Math.max(0,Math.min(2,frame|0))];
      if (act === 'work' && source === 'idle') sec = (sec + 1) % 8;
    }
    const [row, flip] = ROWS[sec];
    return {image:im, newArt:!!selected, sx:f*c, sy:row*c, w:c, h:c, ax, ay, face:flip ? -1 : 1, scale};
  }
  function draw(ctx, kind, act, sec, frame, x, y, tint = 0,look=null) {
    const f = frameInfo(kind, act, sec, frame);
    if (!f) return false;
    ctx.save(); ctx.translate(x, y); if (f.face < 0) ctx.scale(-1, 1);
    if (f.scale !== 1) ctx.scale(f.scale, f.scale);
    ctx.imageSmoothingEnabled = f.scale !== 1; if (f.scale !== 1) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(f.astra ? f.image : coatImage(look,f.image), f.sx, f.sy, f.w, f.h, -f.ax, -f.ay, f.w, f.h);
    if (tint) window.RedPotionGfx?.drawHitTint(ctx,f,-f.ax,-f.ay,tint);
    ctx.restore();
    return true;
  }
  if (window.customElements) customElements.define('peddler-portrait',class extends HTMLElement {
    connectedCallback() { paintVisible(this); }
    disconnectedCallback() { waitingPortraits?.unobserve?.(this); }
    paint() {
      const cv=this.firstElementChild || this.appendChild(document.createElement('canvas'));
      if (paintSelectedPortrait(this,cv,'peddler')) return;
      cv.width=cv.height=UNITS.berserker.cell;
      const sheet=images['peddler/idle'];
      if (sheet) cv.getContext('2d').drawImage(sheet,0,0);
    }
  });
  if (window.customElements) customElements.define('wizard-portrait', class extends HTMLElement {
    connectedCallback() { paintVisible(this); }
    disconnectedCallback() { waitingPortraits?.unobserve?.(this); }
    paint() {
      const cv = this.firstElementChild || this.appendChild(document.createElement('canvas'));
      if (paintSelectedPortrait(this,cv,'wizard')) return;
      cv.width = cv.height = UNITS.mage.cell;
      const sheet = images['wizard/idle'], ctx = cv.getContext('2d');
      if (sheet) ctx.drawImage(sheet, 0, 0);
      else {
        const pose = wizardPose(ART.SPRITES.mage.idle);
        ctx.drawImage(pose, (cv.width-pose.width)/2, cv.height-pose.height);
      }
    }
  });
  if (window.customElements) customElements.define('hero-portrait', class extends HTMLElement {
    connectedCallback() { paintVisible(this); }
    disconnectedCallback() { waitingPortraits?.unobserve?.(this); }
    paint() {
      const {cls, gender, act} = this.dataset;
      const [lc,lm,ls]=(this.dataset.look||'').split(',').map(Number);
      // 모양을 고른 기사는 그림이 있는 시작 무기(한손검+방패) 차림으로 보여 준다.
      const shapeCls = ls > 0 && !UNITS[cls + SHAPE_SUFFIX[ls]] && UNITS[cls + 'S' + SHAPE_SUFFIX[ls]] ? cls + 'S' : cls;
      const kind = shapeUnit(genderUnit(heroUnit(shapeCls, gender, act), gender, act), ls, act);
      const frame = act === 'die' ? (unitActs(kind)?.die?.n || 1) - 1 : 0;
      const f = frameInfo(kind, act, 2, frame);
      this.toggleAttribute('data-scaled', !!f && f.scale !== 1);
      this.toggleAttribute('data-variant', kind !== cls || !!f?.newArt);
      if (!f) { this.firstElementChild?.remove(); return; }
      const cv = this.firstElementChild || this.appendChild(document.createElement('canvas'));
      cv.width = f.w; cv.height = f.h;
      cv.getContext('2d').drawImage(coatImage(heroDye(lc,lm),f.image), f.sx, f.sy, f.w, f.h, 0, 0, f.w, f.h);
    }
  });
  function withBases(kinds) {
    const keep = new Set(kinds);
    for (const kind of kinds) {
      if (hasOwn('3d',kind)) continue;
      if (steppeColors[kind]) keep.add(steppeColors[kind][0]);
      if (kind==='wizard') keep.add('mage');
      if (kind==='peddler') keep.add('berserker');
    }
    return keep;
  }
  function trimCache(keepKinds,party = []) {
    partyKinds = withBases(party);
    const keep = withBases([...keepKinds,...partyKinds]);
    for (const [im,item] of resident) if (!keep.has(item.kind)) release(im);
    for (const [key,im] of Object.entries(images)) {
      const kind=key.split('/')[0];
      if (!keep.has(kind)) { release(im); delete images[key]; }
    }
    for (const set of Object.values(SETS)) {
      for (const [path,im] of Object.entries(set.images)) if (!keep.has(im.rpKind)) {
        release(im); delete set.images[path];
        if (set.lastReady) delete set.lastReady[im.rpKind];
      }
    }
    for (const packs of [oldPacks,SETS.new.packs,SETS['3d'].packs])
      for (const kind of packs.keys()) if (!keep.has(kind)) forgetPack(packs,kind);
    trimAstra(keep);
    for (const path of Object.keys(window.ART_PACK || {})) {
      const match=/^art\/px\/dir(?:_3d|_new)?\/(.+)_[^_]+\.png$/.exec(path);
      if (match && !keep.has(match[1])) delete window.ART_PACK[path];
    }
  }
  if (style !== '3d') for (const kind of legacyKinds) {
    if (ASTRA.mode > 0 && astraUnit(kind)) continue;   // v2.41l 새 화풍이 그리는 종은 옛 그림 묶음을 미리 부르지 않는다(폰 메모리: 옛 묶음 90개 약 67MB를 켜자마자 다 불렀다)
    if (!kind.endsWith('W') && !fallbackTints[kind]) for (const act in UNITS[kind].acts) ensureOldSheet(kind,act);
  }
  return { UNITS, costume, heroDye, coatImage, trimCache, get bitmapBytes() { return bitmapBytes; }, get releases() { return releases; }, sheetBudget(mb) { OLD_SHEET_BYTES = mb*1024*1024; }, residentTop(n=15) { const by={}; for (const [im,it] of resident) { const k=(im.rpSet||'?')+':'+it.kind; by[k]=(by[k]||0)+it.bytes; } return Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,b])=>k+' '+Math.round(b/1e6)); }, hasOwn, unitActs, get style() { return style; }, setStyle, get astra() { return ASTRA.mode; }, astraLoaded() { return Object.keys(ASTRA.images); }, astraLooks: kind => (FIELD2[kind] && ASTRA.mode > 0) ? ['B', 'C'].filter(s => astraMeta(FIELD2[kind] + s)) : [], astraUnitOf: k => astraUnit(k), astraImgs: () => Object.fromEntries(Object.entries(ASTRA.images).map(([k, i]) => [k, i.naturalWidth || (i.rpFailed ? 'ERR' : 0)])), trimAstra, trimIdleAstra, get astraSlices() { let n = 0; for (const m of SLICES.map.values()) n += m.size; return { n, mb: +(SLICES.bytes / 1048576).toFixed(1), sheets: Object.keys(ASTRA.images).length }; }, astraHas: kind => !!astraUnit(kind), setAstra, astraWarmAll, heroUnit, genderUnit, shapeUnit, gradeUnit, prepareHero, sector, has, draw, frameInfo, wizardPose, steppePose };
})();
