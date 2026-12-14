// 지역 1 던전 규칙과 결정적 층 배치
window.DUNGEON = (() => {
  'use strict';
  const size = 48;
  // A pattern is an ordered list of parts. Each part locks its tell when its turn starts.
  const pattern = (id, rest, ...parts) => ({ id, rest, parts });
  const slam = (rest, warn, power, cap) => pattern('slam', rest, { type: 'slam', warn, radius: 2.65, power, cap });
  const kingSlam = slam(.45, .84, 30, .12);
  const slingSlam = slam(.60, .58, 27);
  const sacks = count => pattern('sacks', .45, {
    type: 'impact', warn: .95, radius: 1.2, count, power: 30, cap: .12, linger: 5, tickPower: 5
  });
  const head = pattern('head', .94, { type: 'charge', warn: .73, length: 1, width: .85, power: 22 });
  const paws = (rock, beats) => pattern('paws', 1.38, {
    type: 'flurry', radius: 2.5, warn: .78, beats, power: 42,
    rock: rock && { type: 'impact', warn: .55, radius: 1.05, power: 19 }
  });
  const pace = [0, .32, .64, 1.02];
  const goblinPhases = [
    { patterns: [kingSlam, sacks(2)] },
    { patterns: [kingSlam, sacks(3)], summon: 0, after: 'sacks' },
    { patterns: [kingSlam, sacks(3)], refill: { kind: 'goblin', every: 4.8 } }
  ];
  const bearPhases = [
    { patterns: [head, paws(false, pace)] },
    { patterns: [head, paws(true, pace)], summon: 0 },
    { patterns: [head, paws(true, [0, .22, .72, 1.35])] }
  ];
  const shot = { type: 'impact', safe: 2.5, warn: .55, radius: 1.05, power: 35 };
  // Ignite the landing sites together when the crew stops firing to reload.
  const volley = fire => ({ ...pattern('volley', .95, shot, shot, shot),
    atHome: true, aftermath: fire && { life: 2.8, power: 2 } });
  const lookoutPhases = [
    { patterns: [volley(false), slingSlam] },
    { patterns: [volley(true), slingSlam] },
    { patterns: [volley(true), slingSlam] }
  ];
  const rush = { type: 'return', warn: .54, turnWarn: 1.02, length: 7.5, speed: 7.1, width: .78, power: 45 };
  const bite = { type: 'flurry', warn: .36, radius: 2.1, beats: [0, .32, .65, 1], power: 52 };
  const roundTrip = pattern('rush', 1.7, rush);
  const biteRain = pattern('bite', 1.95, bite);
  const wolfPhases = [
    { patterns: [roundTrip, pattern('bite', 1.36, { type: 'slam', warn: .40, radius: 1.9, power: 37 })] },
    { patterns: [roundTrip, biteRain], summon: 0 },
    { patterns: [pattern('rush', 2.04, { ...rush, power: 36 }, { ...bite, power: 42 }), biteRain],
      refill: { kind: 'wolf', every: 5 } }
  ];
  const sweep = (power, warn = .78) => ({ type: 'sweep', radius: 3, warn, power });
  const lines = (angles, power, warn, aimed = false, width = .49) =>
    ({ type: 'lines', angles, aimed, power, warn, width });

  const ogreSweep = pattern('sweep', .45, { ...sweep(48, .9), cap: .12 });
  const ogreFissure3 = pattern('fissure', .45, { ...lines([-27, 0, 27], 46, .68, true), cap: .12 });
  const orePillar = { kind: 'ore', name: '광석 기둥', hp: 90, life: 3.4, radius: 2.7, power: 48, cap: .12 };
  const ogreFissure5 = pattern('fissure', .45, { ...lines([-48, -24, 0, 24, 48], 46, .68, true), cap: .12 });
  const ogreRocks = pattern('rocks', .45,
    { type: 'impact', count: 2, radius: 1.2, warn: 1.03, power: 48, cap: .12, safe: 1.5 });
  const minePhases = [
    { patterns: [ogreSweep, ogreFissure3], basicPower: 48 },
    { patterns: [ogreSweep, ogreFissure3], summon: 0, prop: orePillar, first: 1 },
    { patterns: [ogreSweep, ogreFissure5, ogreRocks], first: .95, basicDelay: .92, basicPower: 48 }
  ];
  const chiefSweep = pattern('sweep', .85, sweep(28));
  const hollow = pattern('ring', .7, { type: 'ring', inner: 1.45, radius: 5.2, warn: .85, power: 45 });
  const standard = { kind: 'flag', name: '족장의 깃발', hp: 110, life: 9, atkBonus: 3 };
  const fortPhases = [
    { patterns: [chiefSweep, hollow] },
    { patterns: [chiefSweep, hollow], summon: 0, prop: standard },
    { patterns: [pattern('double', 1.1, { ...sweep(16, .5), light: true }, sweep(31, .9)), hollow], prop: standard }
  ];

  const sigils = { type: 'marks', warn: .94, power: 44, distances: [0, 2.8], radius: 1.2 };
  const lichMarks = pattern('marks', .72, sigils);
  const lichMist = pattern('marks', .72, { ...sigils, linger: 2.5, tickPower: 1 });
  const lichSoul = pattern('soul', .64,
    { type: 'soul', muzzle: 2.1, range: 3.25, warn: .64, speed: 2.8, radius: .52, power: 44 });
  const lichShield = pattern('shield', .55, {
    type: 'shield', warn: 3.5, hits: 5, pass: .55, down: 2.5,
    release: { type: 'flurry', radius: 6, warn: .35, beats: [0, .25, .5, .75], power: 61, cap: .09 }
  });
  const cryptPhases = [
    { patterns: [lichMarks, lichSoul], basicPower: 40 },
    { patterns: [lichMist, lichSoul, lichShield], opening: lichShield },
    { patterns: [lichMist, lichSoul], first: 1, basicDelay: 2.2, basicPower: 38 }
  ];

  const captainSweep = pattern('sweep', .85, sweep(20, .51));
  const captainCrossLines = lines([45, 135, 225, 315], 48, .81, false, .725);
  const captainCross = pattern('cross', .85, captainCrossLines);
  const captainCrossScissors = pattern('cross', 1, captainCrossLines, lines([0, 90, 180, 270], 32, .76, false, .725));
  const captainThrust = pattern('thrust', .85, { ...lines([0], 54, .52, true), guard: true });
  const spirePhases = [
    { patterns: [captainSweep, captainCross] },
    { patterns: [captainSweep, captainCrossScissors], summon: 0, first: 1 },
    { patterns: [captainSweep, captainCrossScissors, captainThrust], inheritGuard: true, first: 1.05 }
  ];
  const definitions = {
    cave: { art: 'cave', floors: 5, underground: true, mix: ['goblin', 'goblin', 'goblin', 'rockGob', 'rockGob', 'bomber', 'bomber', 'slime', 'slime', 'slime'],
      boss: { name: '고블린 왕', kind: 'gobChief', phases: goblinPhases, interval: 3.5, basicDelay: .95, basicScale: .48, addScale: 1.15, hp: 3550, atk: 59, def: 4, scale: 1.8,
        pattern: 'slam', every: 8, warn: 1, damage: 52, gold: 125, adds: [['rockGob', 'goblin'], ['goblin', 'goblin', 'goblin']] } },
    watch: { art: 'tower', floors: 5, underground: false, mix: ['plainBoar', 'plainBoar', 'plainBoar', 'wilddog', 'wilddog', 'bigbear', 'bigbear', 'wolf', 'wolf', 'wolf'],
      boss: { name: '폐허의 큰곰 왕', kind: 'bigbear', phases: bearPhases, first: 4.2, interval: 5.95, basicScale: .66, basicDelay: 1.55, addScale: 1.05, hp: 2790, atk: 56, def: 5, scale: 2,
        pattern: 'charge', every: 8, warn: 1.1, damage: 59, gold: 140, adds: [['wolf', 'wolf'], ['wolf', 'wolf', 'plainBoar']] } },
    fort: { art: 'fort', floors: 7, underground: false, mix: ['orc', 'orc', 'orc', 'orcSpear', 'orcSpear', 'orcrider', 'orcrider', 'ogre', 'ogre', 'ogre'],
      boss: { name: '오크 족장', kind: 'orc', phases: fortPhases, reach: 2.1, first: 3, interval: 2.5, basicDelay: .55, basicPower: 30, addScale: .3, hp: 3900, atk: 66, def: 7, scale: 1.8,
        gold: 135, adds: [['ogre']] } },
    crypt: { art: 'crypt', floors: 7, underground: true, mix: ['ghoul', 'ghoul', 'wraith', 'wraith', 'ghoul', 'ghoul', 'skelSoldier', 'skelarcher', 'skelarcher', 'skelarcher'],
      boss: { name: '묘지기 리치', kind: 'skelSoldier', phases: cryptPhases, hp: 4900, atk: 70, def: 2, scale: 1.8, gold: 150,
        first: 3, interval: 4.45, reach: 1.9, basicDelay: 1.8, basicWarn: .4, basicPower: 39,
        filter: 'sepia(1) saturate(3) hue-rotate(232deg)', adds: [] } },
    lookout: { art: 'tower', floors: 5, underground: false, mix: ['rockGob', 'rockGob', 'rockGob', 'bomber', 'bomber', 'goblin', 'goblin', 'wolfrider', 'wolfrider', 'wolfrider'],
      boss: { name: '고블린 투석 대장', kind: 'gobChief', phases: lookoutPhases, first: .65, interval: 4.05, basicScale: .65, basicDelay: 1.55, hp: 2170, atk: 52, def: 4, scale: 1.8,
        pattern: 'slam', every: 8, warn: 1, damage: 51, gold: 120, adds: [['rockGob', 'goblin'], ['rockGob', 'rockGob', 'goblin']] } },
    den: { art: 'cave', floors: 5, underground: true, mix: ['wolf', 'wolf', 'wolf', 'wolf', 'wilddog', 'wilddog', 'wilddog', 'bigbear', 'slime', 'slime'],
      boss: { name: '굶주린 늑대 어미', kind: 'wolf', phases: wolfPhases, brood: { name: '늑대 새끼', scale: .78 }, first: .05, interval: 3.73, basicDelay: 2.25, basicScale: .51, addScale: .80, hp: 2675, atk: 55, def: 5, scale: 1.9,
        pattern: 'charge', every: 8, warn: 1.1, damage: 58, gold: 135, adds: [['wolf', 'wolf'], ['wolf', 'wolf', 'plainBoar']] } },
    mine: { art: 'fort', floors: 7, underground: true, mix: ['orc', 'orc', 'orc', 'orc', 'ramcrew', 'ramcrew', 'ramcrew', 'bomber', 'bomber', 'ogre'],
      boss: { name: '광산 오우거', kind: 'ogre', phases: minePhases, hp: 7950, atk: 64, def: 5, scale: 1.8, gold: 130,
        first: 3.3, interval: 3.5, reach: 1.95, basicDelay: .92, spd: 1.7, basicFirst: .5, basicWarn: .65, basicPower: 48,
        addScale: 1.1, guardOffset: [1, -.5], guardHp: .4, adds: [['ogre']] } },
    spire: { art: 'crypt', floors: 7, underground: false, mix: ['skelSoldier', 'skelSoldier', 'skelSoldier', 'skelSoldier', 'skelarcher', 'skelarcher', 'skelarcher', 'ghoul', 'skelarcher', 'ghoul'],
      boss: { name: '해골 기사단장', kind: 'skelSoldier', phases: spirePhases, hp: 4475, atk: 68, def: 7, scale: 1.8, gold: 145,
        first: 3.3, interval: 6.05, reach: 1.1, basicDelay: 1.6, basicPower: 40,
        addScale: .3, guardOffset: [1, -.5], guardHp: 1.5, adds: [['skelSoldier']] } },
  };
  const legacyMix = {
    cave: ['goblin', 'goblin', 'rockGob'],
    watch: ['wolf'],
    fort: ['orc', 'orcSpear', 'orc', 'ogre'],
    crypt: ['skelSoldier'],
    lookout: ['goblin', 'rockGob', 'rockGob'],
    den: ['wolf', 'wolf', 'plainBoar'],
    mine: ['orc', 'orcSpear', 'orc', 'ogre'],
    spire: ['skelSoldier'],
  };
  const currentGeneration = 76;
  // Slot order is part of the save format. Both generators consume the same random draws.
  const northMix63 = {
    crypt: ['skelSoldier', 'skelSoldier', 'skelSoldier', 'skelSoldier', 'ghoul', 'ghoul', 'ghoul', 'skelarcher', 'skelarcher', 'skelarcher'],
    spire: ['skelSoldier', 'skelSoldier', 'skelSoldier', 'skelSoldier', 'skelarcher', 'skelarcher', 'skelarcher', 'ghoul', 'ghoul', 'ghoul'],
  };
  function mazeMix(key, generation) {
    return generation <= 63 && northMix63[key] ? northMix63[key] : definitions[key].mix;
  }
  const mazeBasicHit72 = {
    cave: .90, lookout: .90, den: .90, watch: .85,
    mine: .85, fort: .90, crypt: .90, spire: .88,
  };
  const mazeBasicHit75 = {
    cave: 1.03, lookout: 1.06, den: 1.12, watch: .98,
    mine: .98, fort: 1.08, crypt: 1.05, spire: 1.04,
  };
  const mazeBalance71 = {
    cave: { 1: { atk: 1.075 }, 2: { atk: 1.08 }, 4: { atk: 1.04 } },
    lookout: { 1: { hp: .78, atk: 1.025 }, 2: { hp: .93, atk: 1.03 }, 4: { hp: .79, atk: 1.09 } },
  };
  const bands = {
    cave:    { hp: 1.48, atk: 1.73, gold: 0.79 },
    lookout: { hp: 1.53, atk: 1.73, gold: 0.83 },
    den:     { hp: 1.38, atk: 1.13, gold: 0.55 },
    watch:   { hp: 1.42, atk: 1.13, gold: 0.52 },
    mine:    { hp: 1.40, atk: 1.72, gold: 0.76 },
    fort:    { hp: 1.42, atk: 1.72, gold: 0.76 },
    crypt:   { hp: 1.38, atk: 1.38, gold: 0.50 },
    spire:   { hp: 1.42, atk: 1.38, gold: 0.50 },
  };
  const combat = {
    1: { rooms: 2, count: 3, hp: 1.16, atk: 1, reward: 1 },
    2: { rooms: 3, count: 3, hp: 1.19, atk: 1.02, reward: 1.10, elite: true },
    4: { rooms: 3, count: 4, hp: 1.30, atk: 1.01, reward: 1.20 },
    5: { rooms: 4, count: 4, hp: 1.40, atk: 1.04, reward: 1.30, elite: true },
  };
  // 지급 골드 기준값은 각 층의 교전 시간과 물약 소비에 맞춰 보정한다.
  const floorGold = {
    cave: { 1: .84, 2: .75, 4: .74 },
    lookout: { 1: .70, 2: 1.90, 4: .50 },
    mine: { 1: .23, 2: .73, 4: 1.13, 5: 1.32 },
    fort: { 1: .24, 2: .22, 4: 1.75, 5: 1.69 },
    crypt: { 1: .28, 2: .56, 4: .53, 5: .74 },
    spire: { 1: .34, 2: .53, 4: .57, 5: .77 },
  };
  const mazeAtk = {
    fort: { 1: .68, 2: .70, 4: .70, 5: .68 },
    mine: { 1: .76, 2: .90, 4: .84, 5: .90 },
    lookout: { 1: .88, 2: .86, 4: .72 },
  };
  // Fixed encounter multipliers for the new generation, after the older floor adjustments.
  const mazeBalance70 = {
    cave: { 1: { hp: .98, atk: 1.03 } },
    fort: { 2: { hp: 1.04, atk: 1.04 }, 4: { hp: .90 } },
    crypt: { 1: { hp: 1.06 }, 2: { hp: .92 }, 4: { hp: 1.26, atk: 1.10 }, 5: { atk: .94 } },
    spire: { 1: { hp: .985 }, 4: { hp: 1.06 }, 5: { hp: 1.04, atk: .98 } },
  };
  // v0.64 미로층 전용 골드 보정: 걸어서 도는 시간 기준 분당 수입이 층마다 완만하게 오르도록.
  const mazeGold = {
    cave: { 1: 1.12, 2: 1.57, 4: 1.47 },
    crypt: { 1: 2.54, 2: 1.32, 4: 1.10, 5: 1.04 },
    den: { 1: 0.55, 2: 0.77, 4: 0.69 },
    fort: { 1: 1.66, 2: 2.07, 4: 0.30, 5: 0.33 },
    lookout: { 1: 1.49, 2: 0.59, 4: 1.72 },
    mine: { 1: 1.33, 2: 0.54, 4: 0.32, 5: 0.35 },
    spire: { 1: 2.02, 2: 1.39, 4: 1.43, 5: 1.05 },
    watch: { 1: 1.05, 2: 1.26, 4: 1.08 },
  };
  function rulesFor(key, floor) {
    const base = combat[floor], band = bands[key];
    return { ...base, hp: base.hp * band.hp, atk: base.atk * band.atk,
      gold: band.gold * (floorGold[key]?.[floor] ?? 1) };
  }
  function addRules(key, floor) {
    const base = combat[floor], band = bands[key];
    return { hp: base.hp * Math.sqrt(band.hp), atk: base.atk * Math.sqrt(band.atk) };
  }
  const quarter = [[1, 1], [27, 1], [27, 27], [1, 27]];
  const adjacent = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const xy = ([x, y]) => [x + 0.5, y + 0.5];
  const {randomFor} = GameRandom;
  function build(key, floor, rand, fixed) {
    const def = definitions[key], boss = floor === def.floors, rest = floor === 3 || floor === 6;
    const rules = boss || rest ? null : rulesFor(key, floor);
    const tiles = Array.from({ length: size }, () => Array(size).fill('wall'));
    const corridor = new Set();
    const hall = [23, 23];
    const paint = (x, y, w, h, inside) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        if (!inside || inside(i, j)) tiles[j][i] = 'tfloor';
      }
    };
    const passage = (a, b) => {
      let [x, y] = a;
      for (;;) {
        paint(x - 1, y - 1, 3, 3);
        for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) corridor.add(j * size + i);
        if (x === b[0] && y === b[1]) break;
        x += Math.sign(b[0] - x); y += Math.sign(b[1] - y);
      }
    };
    if (!rules) {
      const width = boss ? 16 : 14;
      const lo = 24 - width / 2;
      paint(lo, lo, width, width, boss ? (x, y) => Math.hypot(x - 23.5, y - 23.5) <= 8 : null);
      return { width:size, height:size, tiles, rooms: [], entry: xy([23, boss ? 29 : 28]), stairs: xy([23, 18]), center: [24, 24], boss, rest, fixed };
    }
    const pick = max => Math.floor(rand() * max);
    const rotation = fixed ? 0 : pick(4), direction = fixed || rand() < 0.5 ? 1 : -1;
    const rooms = Array.from({ length: rules.rooms }, (_, id) => {
      const [qx, qy] = quarter[(rotation + direction * id + 4) % 4];
      const w = fixed ? 16 : 14 + pick(7), h = fixed ? 16 : 14 + pick(7);
      const x = qx + (fixed ? 2 : pick(21 - w)), y = qy + (fixed ? 2 : pick(21 - h));
      paint(x, y, w, h);
      const center = [x + (w >> 1), y + (h >> 1)];
      const spawns = [[-3, -3], [3, -3], [-3, 3], [3, 3]].slice(0, rules.count).map(([dx, dy]) => ({
        at: xy([center[0] + dx, center[1] + dy]), kind: legacyMix[key][pick(legacyMix[key].length)],
      }));
      if (key === 'fort' || key === 'mine') {
        spawns[0].kind = 'orc';
        spawns[1].kind = 'orcSpear';
        if (rules.count === 4 && id === rules.rooms - 1) spawns[rules.count - 1].kind = 'ogre';
      }
      if (key === 'cave' || key === 'lookout') spawns[0].kind = 'goblin';
      const ranged = spawns.filter(s => s.kind === 'rockGob' || s.kind === 'orcSpear');
      ranged.forEach((s, i) => { s.at = xy([center[0] + 3 + (i % 2), center[1] + 2 + Math.floor(i / 2)]); });
      return { id, x, y, w, h, center, spawns };
    });
    const first = rooms[0], last = rooms[rooms.length - 1];
    const bend = (a, b) => {
      if (Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1])) {
        passage(a, [23, a[1]]); passage([23, a[1]], [23, b[1]]); passage([23, b[1]], b);
      } else {
        passage(a, [a[0], 23]); passage([a[0], 23], [b[0], 23]); passage([b[0], 23], b);
      }
    };
    if (def.underground) {
      for (let i = 1; i < rooms.length; i++) bend(rooms[i - 1].center, rooms[i].center);
      if (rooms.length === 4) bend(first.center, last.center);
    } else {
      paint(21, 21, 6, 6);
      for (const { center: a } of rooms) {
        passage(a, [a[0], a[1] < 23 ? 21 : 25]);
        const y = a[1] < 23 ? 21 : 25;
        passage([a[0], y], [23, y]);
      }
    }
    const entry = def.underground ? xy([first.x + 2, first.y + first.h - 3]) : xy([22, 24]);
    const stairs = def.underground ? xy([last.x + last.w - 3, last.y + 2]) : xy([24, 22]);
    if (!fixed) for (const r of rooms) {
      const protectedPoints = [entry, stairs, ...r.spawns.map(s => s.at), xy(r.center)];
      for (let y = r.y + 2; y < r.y + r.h - 2; y++) for (let x = r.x + 2; x < r.x + r.w - 2; x++) {
        if (rand() >= 0.15 || corridor.has(y * size + x) ||
            protectedPoints.some(p => Math.max(Math.abs(x + 0.5 - p[0]), Math.abs(y + 0.5 - p[1])) <= 2)) continue;
        tiles[y][x] = 'wall';
      }
      // 확률과 별개로 방 면적의 15%를 상한으로 둔다.
      let remaining = Math.floor(r.w * r.h * 0.15);
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
        if (tiles[y][x] === 'wall' && --remaining < 0) tiles[y][x] = 'tfloor';
      }
    }
    return { width:size, height:size, tiles, rooms, rules, entry, stairs, center: xy(hall), fixed };
  }
  function reachable(layout, blockedRoom) {
    const canWalk = (x, y) => layout.tiles[y]?.[x] === 'tfloor' &&
      !(blockedRoom && contains(blockedRoom, x + 0.5, y + 0.5));
    const queue = [layout.entry.map(Math.floor)], seen = new Set();
    if (!canWalk(...queue[0])) return seen;
    seen.add(queue[0][1] * layout.width + queue[0][0]);
    for (let i = 0; i < queue.length; i++) for (const [dx, dy] of adjacent) {
      const x = queue[i][0] + dx, y = queue[i][1] + dy, k = y * layout.width + x;
      if (canWalk(x, y) && !seen.has(k)) { seen.add(k); queue.push([x, y]); }
    }
    return seen;
  }
  function contains(room, x, y) {
    return x >= room.x && y >= room.y && x < room.x + room.w && y < room.y + room.h;
  }
  function connected(layout) {
    const has = (set, [x, y]) => set.has(Math.floor(y) * layout.width + Math.floor(x));
    const visited = reachable(layout);
    const points = r => [xy(r.center), ...r.spawns.map(s => s.at)];
    if (!has(visited, layout.stairs) || !layout.rooms.every(r => points(r).every(p => has(visited, p)))) return false;
    if (layout.rooms.length < 2) return true;
    const beforeLast = reachable(layout, layout.rooms[layout.rooms.length - 1]);
    return layout.rooms.slice(0, -1).every(r => points(r).every(p => has(beforeLast, p)));
  }
  function legacyFloor(key, run, floor) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const layout = build(key, floor, randomFor(`${key}:${run}:${floor}:${attempt}`), false);
      if (connected(layout)) return layout;
    }
    return build(key, floor, randomFor(`${key}:fixed:${floor}`), true);
  }
  const version = 61, mazeSize = 64;
  const styles = {
    cave: { loops: .28, small: .43 }, den: { loops: .28, small: .43, round: true },
    mine: { loops: .14, straight: .85 }, fort: { straight: .85 },
    lookout: { rim: .8 }, watch: { rim: .8 }, spire: { rim: .8 }, crypt: { mirror: .85 },
  };
  function graphSearch(links, start) {
    const parent = links.map(() => -1), depth = links.map(() => 0), queue = [start];
    depth[start] = 1;
    for (let i = 0; i < queue.length; i++) for (const b of links[queue[i]]) {
      if (depth[b]) continue;
      parent[b] = queue[i]; depth[b] = depth[queue[i]] + 1; queue.push(b);
    }
    return { parent, depth };
  }
  function treePlan(n, style, elite, rand) {
    const count = n * n, links = Array.from({length: count}, () => []);
    const rim = id => id % n === 0 || id % n === n-1 || id < n || id >= count-n;
    const mirror = id => id + n-1 - 2*(id % n);
    const neighbors = id => [id-n, id+n, ...(id % n ? [id-1] : []), ...(id % n < n-1 ? [id+1] : [])]
      .filter(b => b >= 0 && b < count);
    const edgeScore = (a,b,prev) => rand() + (rim(a) && rim(b) ? style.rim || 0 : 0)
      + (b-a === a-prev ? style.straight || 0 : 0)
      + (links[mirror(a)].includes(mirror(b)) ? style.mirror || 0 : 0);
    const ranked = (choices, score) => choices.map(value => ({value, weight: score(value)}))
      .sort((a,b) => b.weight-a.weight).map(item => item.value);
    const outer = links.map((_,i) => i).filter(rim);
    const start = outer[Math.floor(rand()*outer.length)], stack = [start], seen = new Set(stack);
    const join = (a,b) => { links[a].push(b); links[b].push(a); };
    while (stack.length) {
      const a = stack[stack.length-1], prev = stack[stack.length-2];
      const [b] = ranked(neighbors(a).filter(i => !seen.has(i)), b => edgeScore(a,b,prev));
      if (b == null) { stack.pop(); continue; }
      join(a,b); seen.add(b); stack.push(b);
    }
    const low = Math.ceil(.55*count), high = Math.floor(.70*count);
    const tree = graphSearch(links,start);
    const exits = ranked(links.map((_,i) => i).filter(i => tree.depth[i]>=low && tree.depth[i]<=high),
      i => tree.depth[i] + rand());
    const walls = [];
    links.forEach((ns,a) => neighbors(a).forEach(b => { if (a < b && !ns.includes(b)) walls.push([a,b]); }));
    const candidates = ranked(walls, ([a,b]) => edgeScore(a,b,NaN));
    const goal = Math.round(walls.length*(style.loops || .2));
    for (const end of exits) {
      const added = [];
      for (const [a,b] of candidates) {
        join(a,b);
        // Keep a reward branch even on floors which also need a separate key branch.
        const leaves = links.filter((ns,i) => ns.length === 1 && i !== start && i !== end);
        if (leaves.length >= (elite ? 2 : 1) && graphSearch(links,start).depth[end] >= low) added.push([a,b]);
        else { links[a].pop(); links[b].pop(); }
        if (added.length === goal) {
          const {parent} = graphSearch(links,start), path = [];
          for (let i=end; i!==-1; i=parent[i]) path.unshift(i);
          return {links,start,end,path};
        }
      }
      for (const [a,b] of added.reverse()) { links[a].pop(); links[b].pop(); }
    }
    return null;
  }
  function carveMaze(key, floor, plan, rand, generation) {
    const rules = rulesFor(key,floor), style = styles[key], {links,start,end,path} = plan;
    // v0.62b 미로층 전용 공격력 보정: 무리가 커진 만큼 교전 중 물약 압박을 50~85%에 맞춘다(기사 11레벨 걷기 측정).
    rules.atk *= generation >= 76 && key === 'fort' && floor === 1 ? .71 : (mazeAtk[key]?.[floor] ?? 1);
    rules.gold *= mazeGold[key]?.[floor] ?? 1;
    if (generation >= 70) {
      const adjustment = mazeBalance70[key]?.[floor];
      rules.hp *= adjustment?.hp ?? 1;
      rules.atk *= adjustment?.atk ?? 1;
    }
    if (generation >= 71) {
      const adjustment = mazeBalance71[key]?.[floor];
      rules.hp *= adjustment?.hp ?? 1;
      rules.atk *= adjustment?.atk ?? 1;
    }
    if (generation >= 75) rules.basicHitScale = mazeBasicHit75[key];
    else if (generation === 74 && key === 'den') rules.basicHitScale = 1;
    else if (generation >= 72) rules.basicHitScale = mazeBasicHit72[key];
    const mix = mazeMix(key, generation);
    const n = Math.sqrt(links.length), span = 60/n;
    const zones = links.map((_,i) => ({
      id: i, type: 'corridor', center: [i%n, Math.floor(i/n)].map(v => 2 + v*span + Math.floor(span/2)),
    }));
    const tiles = Array.from({length: mazeSize}, () => Array(mazeSize).fill('wall'));
    const paint = (x,y) => { tiles[y][x] = 'tfloor'; };
    const passage = ([x,y],[tx,ty]) => {
      for (;;) {
        for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) paint(x+dx,y+dy);
        if (x===tx && y===ty) break;
        x += Math.sign(tx-x); y += Math.sign(ty-y);
      }
    };
    const gates = [], torches = [], chests = [], rooms = [];
    const ends = zones.filter(z => links[z.id].length === 1 && z.id !== start && z.id !== end);
    if (rules.elite) {
      const distance = ends.map(z => {
        const {depth}=graphSearch(links,z.id);
        return Math.min(...path.map(i => depth[i]-1));
      });
      const weight = distance.map(d => (d === 2 || d === 3 ? 2 : 0) + rand());
      ends.splice(weight.indexOf(Math.max(...weight)),1)[0].type = 'elite';
    }
    let scroll = false;
    for (const z of ends) {
      z.type = 'treasure';
      const prize = ['gold','potions',...(scroll ? [] : ['scroll'])][Math.floor(rand()*(scroll ? 2 : 3))];
      if (prize === 'scroll') scroll = true;
      chests.push({id: z.id, at: xy(z.center), prize, slot: rand()<.5 ? 'weapon' : 'armor'});
    }
    const hallCount = n===5 ? 2 : 1;
    for (let i=1;i<=hallCount;i++) zones[path[Math.floor(i*path.length/(hallCount+1))]].type = 'hall';
    const pool = zones.filter(z => z.type==='corridor' && z.id!==start && z.id!==end);
    for (let i=0;i<Math.min(pool.length,Math.round(zones.length*(style.small || .25)));i++) {
      const j = i+Math.floor(rand()*(pool.length-i));
      [pool[i],pool[j]] = [pool[j],pool[i]]; pool[i].type = 'small';
    }
    for (const z of zones) {
      const [cx,cy] = z.center;
      for (const b of links[z.id]) {
        const [bx,by] = zones[b].center;
        if (b > z.id) {
          passage(z.center,[bx,by]);
          const at = [cx===bx ? cx : 2+Math.max(b % n,z.id % n)*span,
            cy===by ? cy : 2+Math.max(Math.floor(b/n), Math.floor(z.id/n))*span];
          gates.push({id: gates.length, at, a: z.id, b});
          torches.push({at: [at[0]+(cx===bx ? 1 : 0)+.5,at[1]+(cy===by ? 1 : 0)+.5]});
        }
        if (bx!==cx) for (const k of links[z.id]) {
          const dy = Math.sign(zones[k].center[1]-cy);
          if (dy) paint(cx+2*Math.sign(bx-cx),cy+2*dy);
        }
      }
      if (z.type==='corridor') continue;
      const wide = z.type==='hall' ? (n===4 ? 12 : 11) : style.small && z.type==='small' ? 6 : 7;
      let w=wide,h=wide,mx=cx,my=cy;
      if (n===5 && z.type==='hall') {
        // Extend the long side across an existing main-route threshold. Side walls retain a tile of stone.
        const next=zones[path[path.indexOf(z.id)+1]].center;
        const dx=Math.sign(next[0]-cx),dy=Math.sign(next[1]-cy);
        w+=2*Math.abs(dx); h+=2*Math.abs(dy); mx+=2*dx; my+=2*dy;
        z.hallEdge=path[path.indexOf(z.id)+1];
      }
      Object.assign(z,{x:mx-(w>>1), y:my-(h>>1), w, h});
      for (let y=z.y;y<z.y+h;y++) for (let x=z.x;x<z.x+w;x++) {
        if (!style.round || Math.hypot((x-z.x-(w-1)/2)/(w/2+.25),(y-z.y-(h-1)/2)/(h/2+.25))<=1) paint(x,y);
      }
      if (z.type==='treasure') continue;
      const offsets = z.type==='hall' ? [[-3,-2],[3,2],[-3,2],[3,-2],[0,3],[0,-3],[3,0],[-3,0]]
        : [[-1,-1],[1,1],[1,-1],[-1,1]];
      const count = z.type==='hall' ? 6+Math.floor(rand()*3) : 3+Math.floor(rand()*2);
      rooms.push({...z, id:'z'+z.id, spawns:offsets.slice(0,count).map(([dx,dy],i) => ({
        at:xy([cx+dx,cy+dy]), kind:mix[Math.floor(rand()*mix.length)], elite:z.type==='elite' && i===0,
      }))});
    }
    const entry = zones[start].center.slice();
    if (start%n===0) entry[0]=3;
    else if (start%n===n-1) entry[0]=60;
    else entry[1] = start<n ? 3 : 60;
    passage(entry,zones[start].center);
    // The locked stair sits beside the route so a 3×3 party can still pass its landing.
    const [ex,ey]=zones[end].center;
    for (let y=ey-3;y<=ey+3;y++) for (let x=ex-3;x<=ex+3;x++) paint(x,y);
    for (const z of zones) if (z.type==='corridor' && links[z.id].length>=3 && z.id!==end) {
      torches.push({at:xy([z.center[0]+1,z.center[1]-1])});
    }
    return {width:64,height:64,maze:true,version,tiles,zones,rooms,rules:{...rules,rooms:rooms.length},
      n,span,...plan,gates,chests,torches,entry:xy(entry),stairs:xy([ex+2,ey+2]),center:[32,32],
      required:rooms.filter(r=>r.type==='hall').map(r=>r.id)};
  }
  function stairsReady(L,state,victory=false) {
    if (L.boss) return victory;
    if (L.rest) return true;
    const halls = L.maze ? L.required.every(id => state.rooms[id]) : state.cleared;
    return !!(halls && (!L.rules.elite || state.key) &&
      !L.devices?.some(o=>(o.type==='ward' || o.type==='bars') && !MAZE_DEVICES.opened(o,state)));
  }
  // The stair tile is the only sealed tile in a new maze. Branches remain accessible.
  function sealed(L,state,x,y) {
    return L.maze && x===Math.floor(L.stairs[0]) && y===Math.floor(L.stairs[1]) && !stairsReady(L,state);
  }
  function validateMaze(L) {
    if (L.devices) return MAZE_DEVICES.validate(L);
    const {width:w,height:h,tiles,n,span,links,start,end} = L;
    const open = (x,y) => tiles[y]?.[x]==='tfloor';
    const stair=L.stairs.map(Math.floor);
    const flood = (wide,locked) => {
      const free=(x,y)=>open(x,y) && !(locked && x===stair[0] && y===stair[1]);
      const available = new Uint8Array(w*h), reached = new Uint8Array(w*h);
      let total=0;
      for (let y=1;y<h-1;y++) for (let x=1;x<w-1;x++) {
        if (!free(x,y)) continue;
        if (wide && (!free(x-1,y)||!free(x+1,y)||!free(x-1,y-1)||!free(x,y-1)||!free(x+1,y-1)||
            !free(x-1,y+1)||!free(x,y+1)||!free(x+1,y+1))) continue;
        available[y*w+x]=1; total++;
      }
      const first = Math.floor(L.entry[1])*w+Math.floor(L.entry[0]), queue=[];
      if (available[first]) { queue.push(first); reached[first]=1; }
      for (let i=0;i<queue.length;i++) for (const k of [queue[i]-1,queue[i]+1,queue[i]-w,queue[i]+w]) {
        if (available[k] && !reached[k]) { reached[k]=1; queue.push(k); }
      }
      return {all:queue.length===total, has:([x,y]) => !!reached[Math.floor(y)*w+Math.floor(x)]};
    };
    const connected = flood(false,false), wide = flood(true,false);
    if (!connected.all || !L.zones.every(z=>wide.has(z.center)) || !wide.has(L.stairs)) return false;
    for (const [id,ns] of links.entries()) {
      const col=id%n,row=Math.floor(id/n);
      for (const [dx,dy] of [[1,0],[0,1]]) {
        if (col+dx>=n || row+dy>=n) continue;
        const x=2+(col+dx)*span,y=2+(row+dy)*span,edge=ns.includes(id+dx+dy*n);
        if (edge) {
          const [cx,cy]=L.zones[id].center;
          for (let step=0;step<=span;step++) if (!wide.has([cx+dx*step,cy+dy*step])) return false;
        }
        let cross=0;
        for (let j=0;j<span;j++) {
          const u=x+dy*j,v=y+dx*j;
          if (open(u,v) && open(u-dx,v-dy)) cross++;
        }
        const other=id+dx+dy*n;
        const hallSeam=L.zones[id].hallEdge===other || L.zones[other].hallEdge===id;
        if (edge ? cross<3 || (!hallSeam && cross!==3) : cross!==0) return false;
      }
    }
    const elites=L.rooms.filter(r=>r.spawns.some(s=>s.elite));
    if (elites.length!==Number(!!L.rules.elite) || !elites.every(r=>{
      const zone=Number(r.id.slice(1));
      return links[zone].length===1 && !L.path.includes(zone) && r.spawns.filter(s=>s.elite).length===1;
    })) return false;
    const depth=graphSearch(links,start).depth[end];
    if (depth!==L.path.length || depth/links.length<.55 || depth/links.length>.70) return false;
    const state={rooms:{},key:false}, locked=flood(false,true), lockedWide=flood(true,true);
    if (!L.zones.every(z=>lockedWide.has(z.center))) return false;
    if (locked.has(L.stairs) || !L.rooms.every(r=>locked.has(r.center) && r.spawns.every(s=>locked.has(s.at)))
        || !L.chests.every(c=>locked.has(c.at))) return false;
    // Exhaust the small set of possible hall/key completion orders.
    for (let mask=0;mask<1<<L.required.length;mask++) for (const key of [false,true]) {
      state.key=key;
      L.required.forEach((id,i)=>{ state.rooms[id]=!!(mask & (1<<i)); });
      const expected = mask===(1<<L.required.length)-1 && (!L.rules.elite || key);
      if (stairsReady(L,state)!==expected || sealed(L,state,...L.stairs.map(Math.floor))===expected) return false;
    }
    return true;
  }
  function candidate(key,run,floor,attempt,generation) {
    const seed = [version,key,run,floor,attempt].join(':');
    const plan = treePlan(floor<=2 ? 4 : 5,styles[key],combat[floor].elite,randomFor(seed));
    if (!plan) return null;
    const L = carveMaze(key,floor,plan,randomFor(seed+':rooms'),generation);
    return validateMaze(L) ? L : null;
  }
  // Prevalidated graphs. Each digit stores its cell's east (1) and south (2) openings.
  const fixedPlans = {
    4: {
      1: [13,10,'3312222222320010'],
      2: [4,1,'1312222221321110'],
      3: [15,8,'3322231223320100'],
    },
    5: {
      2: [1,17,'2231222222223223210211110'],
      3: [4,14,'3111023312222222033211110'],
      4: [22,16,'3313011212330323302210110'],
    },
  };
  function fixed61(key,floor,generation=version) {
    if (generation<version || floor===definitions[key].floors || floor===3 || floor===6) {
      return {...build(key,floor,randomFor(key),true),width:size,height:size,version:generation};
    }
    const n=floor<=2 ? 4 : 5;
    const loops=Math.round((n-1)**2*(styles[key].loops || .2));
    const [start,end,edges]=fixedPlans[n][loops];
    const links=Array.from(edges,()=>[]);
    for (let a=0;a<edges.length;a++) {
      for (const [bit,offset] of [[1,1],[2,n]]) if (Number(edges[a]) & bit) {
        links[a].push(a+offset); links[a+offset].push(a);
      }
    }
    const {parent}=graphSearch(links,start), path=[];
    for (let i=end;i!==-1;i=parent[i]) path.unshift(i);
    const L=carveMaze(key,floor,{links,start,end,path},randomFor([version,key,'fixed',floor,0].join(':')),generation);
    L.fixed=true;
    return L;
  }
  function generate61(key,run,floor,generation=version) {
    if (generation<version || floor===definitions[key].floors || floor===3 || floor===6) {
      return {...legacyFloor(key,run,floor),width:size,height:size,version:generation};
    }
    for (let attempt=0;attempt<8;attempt++) {
      const L=candidate(key,run,floor,attempt,generation);
      if (L) { L.attempt=attempt; L.fixed=false; return L; }
    }
    return fixed61(key,floor,generation);
  }
  function encounters(L,key,run,floor,generation) {
    L.version=62;
    if (!L.maze) return L;
    const rand=randomFor([62,key,run,floor].join(':')), pick=n=>Math.floor(rand()*n);
    const mix=mazeMix(key,generation), kind=()=>mix[pick(mix.length)];
    const open=(x,y)=>L.tiles[y]?.[x]==='tfloor';
    const shuffle=list=>{
      for (let i=list.length-1;i>0;i--) {
        const j=pick(i+1); [list[i],list[j]]=[list[j],list[i]];
      }
      return list;
    };
    L.ambushes=[]; L.patrols=[];
    for (const r of L.rooms.filter(r=>r.type==='hall')) {
      r.threshold=[];
      const rim=[];
      for (let y=r.y;y<r.y+r.h;y++) for (let x=r.x;x<r.x+r.w;x++) {
        if (!open(x,y)) continue;
        if (adjacent.some(([dx,dy])=>open(x+dx,y+dy) && !contains(r,x+dx,y+dy))) {
          r.threshold.push(y*L.width+x);
        } else if (Math.min(x-r.x,y-r.y,r.x+r.w-1-x,r.y+r.h-1-y)<=1) rim.push([x,y]);
      }
      // Spread consecutive slots around the perimeter, including each wave on its own.
      const cx=r.x+r.w/2,cy=r.y+r.h/2;
      rim.sort((a,b)=>Math.atan2(a[1]+.5-cy,a[0]+.5-cx)-Math.atan2(b[1]+.5-cy,b[0]+.5-cx));
      const total=floor<=2 ? 10 : 11+pick(4);
      const low=Math.max(5,total-7),first=low+pick(Math.min(7,total-5)-low+1);
      r.waves=[first,total-first]; r.interval=2+rand(); r.spawns=[];
      r.waves.forEach((size,wave)=>{
        const offset=pick(rim.length);
        for (let i=0;i<size;i++) r.spawns.push({kind:kind(),wave,at:xy(rim[(offset+Math.floor(i*rim.length/size))%rim.length])});
      });
    }
    // A recess has a single open face. Keep the original region boundary widths.
    const candidates=[];
    for (let i=1;i<L.path.length;i++) {
      const a=L.zones[L.path[i-1]],b=L.zones[L.path[i]];
      const dx=Math.sign(b.center[0]-a.center[0]),dy=Math.sign(b.center[1]-a.center[1]);
      for (let step=3;step<=L.span-3;step++) {
        const x=a.center[0]+step*dx,y=a.center[1]+step*dy;
        const pockets=[-1,1].map(s=>[x+s*(2*dx-2*dy),y+s*(2*dy+2*dx)]);
        if (![-3,-2,-1,0,1,2,3].every(k=>[-1,0,1].every(j=>open(x+k*dx-j*dy,y+k*dy+j*dx)))) continue;
        if (!pockets.every(([px,py])=>!open(px,py) &&
          adjacent.filter(([u,v])=>open(px+u,py+v)).length===1 &&
          ![0,L.span-1].includes((px-2)%L.span) && ![0,L.span-1].includes((py-2)%L.span))) continue;
        candidates.push({at:xy([x,y]),pockets});
      }
    }
    const count=pick(3);
    for (const q of shuffle(candidates)) {
      if (L.ambushes.length===count) break;
      if (L.ambushes.some(g=>Math.hypot(g.at[0]-q.at[0],g.at[1]-q.at[1])<9)) continue;
      const g={type:'ambush',id:'a'+L.ambushes.length,at:q.at,tell:.6+rand()*.3,spawns:[],pockets:q.pockets.map(xy)};
      for (const [x,y] of q.pockets) {
        L.tiles[y][x]='tfloor';
        const side=3+pick(3);
        for (let j=0;j<side;j++) g.spawns.push({kind:kind(),at:[x+.3+(j%3)*.2,y+.35+Math.floor(j/3)*.3]});
      }
      L.ambushes.push(g);
    }
    // Each non-bridge edge and its alternate route form a real closed patrol circuit.
    const patrolCount=1+pick(2);
    for (const {a,b} of shuffle(L.gates.slice())) {
      const links=L.links.slice();
      links[a]=links[a].filter(n=>n!==b); links[b]=links[b].filter(n=>n!==a);
      const {parent}=graphSearch(links,a);
      if (parent[b]===-1) continue;
      const route=[];
      for (let id=b;id!==-1;id=parent[id]) route.push(xy(L.zones[id].center));
      const shift=pick(route.length); route.push(...route.splice(0,shift));
      const g={id:'p'+L.patrols.length,type:'patrol',route,spawns:[]};
      const size=3+pick(2);
      for (let i=0;i<size;i++) {
        const at=route[0].map((v,k)=>v+Math.sign(route[1][k]-v)*i*.8);
        g.spawns.push({kind:kind(),at});
      }
      L.patrols.push(g);
      if (L.patrols.length===patrolCount) break;
    }
    for (const r of L.rooms) {
      if (!['hall','small'].includes(r.type) || rand()>.55) continue;
      const neighbors=L.links[Number(r.id.slice(1))];
      const targets=L.rooms.filter(o=>o.type==='small' && neighbors.includes(Number(o.id.slice(1))));
      if (targets.length) r.call=targets[pick(targets.length)].id;
    }
    return L;
  }
  const hallRearSeats = {cave:2, lookout:1, watch:1, fort:1, crypt:1, spire:1};
  const hallFrontKind = {lookout:'goblin', fort:'orc'};
  function formHallRanks(L,key,seed,floor) {
    const seats = hallRearSeats[key];
    if (!seats) return;
    const mix = definitions[key].mix;
    const shooter = key === 'watch' ? 'skelarcher' :
      mix.find(kind => ['rockGob','orcSpear','skelarcher'].includes(kind));
    const melee = mix.filter(kind => kind !== shooter);
    const rand = randomFor([74,key,seed,floor,'ranks'].join(':'));
    if (floor>=4 && key==='spire') {
      for (const room of L.rooms.filter(r=>r.type==='small')) {
        const slot=room.spawns.find(s=>s.kind!==shooter);
        if (slot) { slot.kind=shooter; slot.deepShooter=true; }
      }
    }
    for (const room of L.rooms.filter(r => r.waves)) {
      for (let w=0; w<room.waves.length; w++) {
        const wave = room.spawns.filter(s => s.wave === w);
        const rear = wave.filter(s => s.kind === shooter).slice(0,seats);
        if (key==='fort' && !rear.length) {
          const swap=wave.find(s=>s.kind==='orc');
          if (swap) rear.push(swap);
        }
        for (let i=wave.length-1; rear.length<seats; i--) {
          if (!rear.includes(wave[i])) rear.push(wave[i]);
        }
        for (const slot of wave) {
          if (rear.includes(slot)) {
            slot.kind = shooter;
            slot.rear = true;
          } else if (slot.kind === shooter) {
            slot.kind = hallFrontKind[key] || melee[Math.floor(rand()*melee.length)];
          }
        }
      }
    }
  }
  function withDevices(key,run,floor,base,generation) {
    for (let attempt=0;attempt<128;attempt++) {
      const seed=attempt>=12 ? 'template:'+key+':'+(attempt-12) : attempt ? run+':devices:'+attempt : run;
      const L=encounters(attempt ? generate61(key,seed,floor,generation) : base,key,seed,floor,generation);
      L.version=generation;
      if (MAZE_DEVICES.build(L,key,randomFor([63,key,seed,floor].join(':'))) && (!L.maze || MAZE_DEVICES.validate(L))) {
        if (generation >= 71 && L.maze) {
          if (key === 'cave' && floor === 4) {
            const visitors = L.rooms.find(room => room.type === 'small') || L.patrols[0];
            visitors.spawns.at(-1).kind = 'wolf';
          }
          for (const room of L.rooms) for (const slot of room.spawns) {
            if (generation >= 73 && slot.elite && slot.kind === 'slime') slot.kind = key === 'den' ? 'wilddog' : 'goblin';
            if (slot.elite && slot.kind === 'bomber') slot.kind = key === 'mine' ? 'orc' : 'goblin';
          }
        }
        if (generation >= 74 && L.maze) formHallRanks(L,key,seed,floor);
        if (attempt>=12 || run==='fixed') L.fixed=true;
        return L;
      }
    }
    throw Error('장치 배치 실패 '+[key,run,floor]);
  }
  function generate(key,run,floor,generation=currentGeneration) {
    const L=generate61(key,run,floor,generation);
    if (generation>=63) return withDevices(key,run,floor,L,generation);
    return generation===62 ? encounters(L,key,run,floor,generation) : L;
  }
  function fixed(key,floor,generation=currentGeneration) {
    const L=fixed61(key,floor,generation);
    if (generation>=63) return withDevices(key,'fixed',floor,L,generation);
    return generation===62 ? encounters(L,key,'fixed',floor,generation) : L;
  }
  return {treePlan,graphSearch,styles,size,version:currentGeneration,definitions,combat,addRules,generate,contains,stairsReady,sealed,validateMaze,fixed,
    connected:L=>L.maze ? validateMaze(L) : connected(L)};
})();
