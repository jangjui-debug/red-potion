"""들판 레벨 5 도달 시간과 레벨 3 사냥 수지의 산술 모델."""

from math import floor

CLASSES = ("기사", "요정 궁수", "소환 법사")
XP_TO_NEXT = (120, 180, 240, 300, 420, 560, 730, 930, 1160)
MONSTERS = ((58, 2, 12), (86, 4, 18))


def cycle_seconds(job, level, monster):
    hp, defense, _ = monster
    if job == "기사":
        attack = 14 + 2 * (level - 1)
        dps = (attack - defense) * 1.18 * 1.08
        overhead = 0
    elif job == "요정 궁수":
        attack = 13 + 2 * (level - 1)
        dps = (attack - defense) * 1.25 * (1 - 0.8 / 7)
        dps += 3 * (floor(attack * 0.85) - defense) / 7
        overhead = 0.4
    else:
        attack = 7 + level - 1
        summon_attack = 10 + level - 1
        dps = (attack - defense) * 0.9
        dps += 2 * (summon_attack - defense) * 0.95 * 0.8
        overhead = 0.4
    return 10 + hp / dps + overhead


def level_times(job):
    elapsed = xp = kills = 0
    times = []
    for level in range(1, 5):
        while xp < XP_TO_NEXT[level - 1]:
            monster = MONSTERS[kills % len(MONSTERS)]
            elapsed += cycle_seconds(job, level, monster)
            xp += monster[2]
            kills += 1
        xp -= XP_TO_NEXT[level - 1]
        times.append(elapsed)
    return times


if __name__ == "__main__":
    for job in CLASSES:
        times = " / ".join(f"{time:.1f}" for time in level_times(job))
        pairs = 300 / sum(cycle_seconds(job, 3, monster) for monster in MONSTERS)
        income = pairs * (8 + 0.65 * 2 + 12 + 0.55 * 4)
        print(f"{job}: Lv2–5 {times}초 | 5분 {2 * pairs:.1f}마리, {income:.0f}골드")
