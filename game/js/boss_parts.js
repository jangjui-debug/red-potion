// Phase scripts for dungeon bosses. All mutable data belongs to the active fight.
window.BOSS_PARTS = (() => {
  'use strict';
  const inside = (shape, p) => Math.hypot(shape.x - p.x, shape.y - p.y) <= shape.r;
  const circle = (x, y, r) => ({ x, y, r });
  const phaseAt = m => m.hp <= (m.dungeonBoss.thresholds?.[1] ?? .35) * m.max ? 2 :
    m.hp <= (m.dungeonBoss.thresholds?.[0] ?? .70) * m.max ? 1 : 0;

  function lane(m, p, part, canWalk) {
    const distance = Math.hypot(p.x - m.x, p.y - m.y);
    const dx = distance ? (p.x - m.x) / distance : 0;
    const dy = distance ? (p.y - m.y) / distance : 1;
    const target = part.length;
    let length = 0;
    while (length < target) {
      const next = Math.min(target, length + .1);
      if (!canWalk(m.x + dx * next, m.y + dy * next)) break;
      length = next;
    }
    return { x: m.x, y: m.y, dx, dy, length, width: part.width };
  }

  // Walk tile boundaries to the first wall. Drawing and contact share the same endpoint.
  function ray(origin, angle, width, walk) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let x = Math.floor(origin.x), y = Math.floor(origin.y);
    const sx = Math.sign(dx), sy = Math.sign(dy);
    const tx = Math.abs(dx) < 1e-9 ? Infinity : 1 / Math.abs(dx);
    const ty = Math.abs(dy) < 1e-9 ? Infinity : 1 / Math.abs(dy);
    let nextX = Number.isFinite(tx) ? Math.abs(x + (sx > 0 ? 1 : 0) - origin.x) * tx : Infinity;
    let nextY = Number.isFinite(ty) ? Math.abs(y + (sy > 0 ? 1 : 0) - origin.y) * ty : Infinity;
    let length;
    do {
      length = Math.min(nextX, nextY);
      if (nextX <= length + 1e-9) { x += sx; nextX += tx; }
      if (nextY <= length + 1e-9) { y += sy; nextY += ty; }
    } while (length < 96 && walk(x + .5, y + .5));
    return { x: origin.x, y: origin.y, dx, dy, width, length };
  }

  function onRay(l, p) {
    const x = p.x - l.x, y = p.y - l.y, along = x*l.dx + y*l.dy;
    return along >= -1e-8 && along <= l.length + 1e-8 && Math.abs(x*l.dy-y*l.dx) <= l.width;
  }

  function impacts(m, p, part) {
    // One sack lands on the locked target. The others spread around it.
    const offsets = [[0, 0], [1.8, .7], [-1.6, 1]];
    return offsets.slice(0, part.count || 1).map(([ox, oy]) => {
      let x = p.x + ox, y = p.y + oy;
      if (part.safe) {
        const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy);
        const min = part.safe + part.radius + .01;
        if (d < min) {
          x = m.x + (d ? dx / d : 0) * min;
          y = m.y + (d ? dy / d : 1) * min;
        }
      }
      return circle(x, y, part.radius);
    });
  }

  function marks(p, count) {
    return [[0,0], [3,0], [-1.5,2.6], [-1.5,-2.6]].slice(0, count).map(([dx, dy]) => {
      const x = p.x + dx - 24, y = p.y + dy - 24;
      const clamp = Math.max(1, Math.hypot(x, y) / 6.2);
      return circle(24 + x / clamp, 24 + y / clamp, 1.5);
    });
  }

  function start(f, p, part, api) {
    const m = f.m;
    const a = { type: part.type, part, remaining: part.warn, warn: part.warn, index: 0 };
    api.face(m, p);
    m.state = 'windup'; m.windT = m.d?.wind ?? part.warn;
    if (part.type === 'charge' || part.type === 'return') {
      a.lane = lane(m, p, part, api.walk);
      a.travelled = 0;
      if (part.herd) api.horn(f,p,a.lane,part.herd);
      m.state = 'chargeWind'; m.chargeT = part.warn;
    } else if (part.type === 'lines' || part.type === 'soul') {
      const origin = part.guard ? api.guard() : m;
      if (part.guard) a.guard = origin;
      a.rays = [];
      if (origin) {
        const aim = part.aimed || part.type === 'soul' ? Math.atan2(p.y-origin.y,p.x-origin.x) : 0;
        a.rays = (part.angles || [0]).map(deg => ray(origin, aim + deg*Math.PI/180, part.width ?? part.radius, api.walk));
        if (part.muzzle) {
          const l = a.rays[0], offset = Math.min(part.muzzle, l.length);
          l.x += l.dx*offset; l.y += l.dy*offset; l.length = Math.min(l.length-offset, part.range);
        }
        if (part.guard) {
          api.face(origin, p);
          origin.state = 'windup'; origin.windT = part.warn;
        }
      }
      a.travelled = 0;
    } else if (part.type === 'shield') {
      a.hitsLeft = part.hits;
      m.state = 'idle';
    } else if (part.type === 'ring') {
      a.circles = [{ ...circle(m.x, m.y, part.radius), inner: part.inner }];
    } else if (part.type === 'marks') {
      if (part.distances) {
        const aim = Math.atan2(p.y-m.y,p.x-m.x);
        const l = ray(m, aim, 0, api.walk);
        a.circles = part.distances.map(d => {
          const along = Math.min(d,Math.max(0,l.length-.05));
          return circle(m.x+l.dx*along,m.y+l.dy*along,part.radius);
        });
      } else a.circles = marks(p, part.count ?? (f.phase === 2 ? 4 : 3));
    } else if (part.type === 'impact') {
      a.circles = impacts(m, p, part);
    } else if (['basic', 'slam', 'sweep', 'flurry'].includes(part.type)) {
      a.circles = [circle(m.x, m.y, part.radius ?? (part.type === 'sweep' ? 3 : 2.5))];
    } else throw Error('Unknown boss part: ' + part.type);
    if (part.type === 'flurry') {
      a.aimId=p.id;
      a.total = Math.max(1, Math.round(part.power - p.def));
      a.lastBeat = part.warn + part.beats[part.beats.length - 1];
    }
    f.action = a;
  }

  function capped(p, value, cap = .28) {
    return Math.min(Math.max(1, value), Math.floor(p.maxhp * cap));
  }

  function partDamage(f,p,power,part) {
    return f.m.dungeonBoss.deferDamageCap ? Math.max(1,power-p.def) : capped(p,power-p.def,part.cap);
  }

  function flagBonus(f) {
    return f?.prop && !f.prop.dead ? f.prop.bossProp.atkBonus || 0 : 0;
  }

  function shieldHit(f, damage, extra=0) {
    const a = f.action;
    if (a?.type !== 'shield') return damage;
    if ((a.hitsLeft=Math.max(0,a.hitsLeft-1-extra)) === 0) {
      f.action = f.pattern = null;
      f.down = a.part.down;
      f.m.state = 'idle';
      f.next = f.age + f.down + .5;
    }
    return Math.max(1, Math.round(damage * a.part.pass));
  }

  function hitActor(f, actor, part, amount, api, periodic=false) {
    if (f.m.dungeonBoss.swamp) api.mireHit(actor,api.world,amount,f.m,periodic,part);
    else api.hurt(amount,f.m,periodic,part,actor,api.world);
  }
  function pull(actor,world,m,distance,canStep) {
    const dx=m.x-actor.x,dy=m.y-actor.y,length=Math.hypot(dx,dy);
    let left=length-distance;
    while (left>1e-8) {
      const step=Math.min(.2,left),x=actor.x+dx/length*step,y=actor.y+dy/length*step;
      if (!canStep(actor,x,y)) break;
      actor.x=x; actor.y=y; left-=step;
    }
  }
  function strike(f, players, part, shapes, api) {
    api.impact(shapes, 0, part.type);
    const power = part.power + (f.m.dungeonBoss.swamp ? 0 : flagBonus(f));
    for (const actor of players) {
      if (!actor.dead && shapes.some(s=>inside(s,actor) && (!s.inner || Math.hypot(actor.x-s.x,actor.y-s.y)>=s.inner)))
        hitActor(f,actor,part,partDamage(f,actor,power,part),api);
    }
    if (f.pattern?.aftermath && players.some(actor=>!actor.dead)) f.landings.push(...shapes);
    if (part.linger && players.some(actor=>!actor.dead)) {
      for (const s of shapes) f.pools.push({ ...s, life: part.linger, power: part.tickPower });
    }
  }

  function stepCharge(f, players, a, dt, api) {
    const l = a.lane, prev = a.travelled;
    const next = Math.min(l.length, prev + (a.part.speed ?? 14) * dt);
    const m = f.m;
    m.state = 'charging'; a.travelled = next;
    m.x = l.x + next*l.dx; m.y = l.y + next*l.dy;
    const hits = a.hitIds ||= new Set();
    for (const actor of players) {
      const dx=actor.x-l.x, dy=actor.y-l.y, along=dx*l.dx+dy*l.dy;
      if (!actor.dead && next>prev && !hits.has(actor.id) && along>=prev-1e-9 && along<=next+1e-9 && Math.abs(dx*l.dy-dy*l.dx)<=l.width) {
        hits.add(actor.id);
        hitActor(f,actor,a.part,partDamage(f,actor,a.part.power,a.part),api);
      }
    }
    if (a.part.trail) {
      const gap=1.7;
      for (let n=Math.floor(prev/gap)+1;n<=Math.floor(next/gap);n++)
        api.ashShock(m,l.x+l.dx*n*gap,l.y+l.dy*n*gap,1);
    }
    if (next < l.length) return false;
    if (a.part.pillar && l.length < a.part.length && api.isPillar(m.x + .1*l.dx, m.y + .1*l.dy)) f.down=1.5;
    api.impact([circle(m.x, m.y, l.width)], 1);
    if (a.type === 'return' && !a.back && players.some(actor=>!actor.dead)) {
      a.back = true; a.travelled = 0; hits.clear();
      a.lane = { ...l, x: m.x, y: m.y, dx: -l.dx, dy: -l.dy };
      a.remaining = a.warn = a.part.turnWarn ?? .30; m.state = 'chargeWind'; m.chargeT = a.warn;
      api.face(m, l);
      return false;
    }
    return true;
  }

  function stepRays(f, players, a, dt, api) {
    const part = a.part;
    if (!a.rays.length) return true;
    if (a.guard) { a.guard.state = 'chase'; a.guard.atkCd = 1/a.guard.d.aspd; }
    if (a.type==='lines' && f.m.dungeonBoss.swamp) {
      for (const actor of players) if (a.rays.some(l=>onRay(l,actor))) {
        api.impact([circle(actor.x,actor.y,.6)],0,a.type);
        api.mireHit(actor,api.world,partDamage(f,actor,part.power,part),f.m,false,part);
        if (part.pullTo && !actor.dead) pull(actor,api.world,f.m,part.pullTo,api.canCombatStep);
      }
      return true;
    }
    let targets;
    if (a.type === 'soul') {
      const l = a.rays[0];
      if (!a.flying) { a.flying = true; return false; }
      f.m.state = 'idle';
      const from = a.travelled;
      a.travelled = Math.min(l.length, from + part.speed * dt);
      targets=players.filter(actor=>{
        const along=(actor.x-l.x)*l.dx+(actor.y-l.y)*l.dy;
        const nearest=Math.max(from,Math.min(a.travelled,along));
        return Math.hypot(actor.x-l.x-nearest*l.dx,actor.y-l.y-nearest*l.dy)<=part.radius;
      });
      if (!targets.length) return a.travelled>=l.length;
    } else {
      targets=players.filter(actor=>a.rays.some(l=>onRay(l,actor)));
      if (!targets.length) api.impact([circle(a.rays[0].x,a.rays[0].y,.6)],0,a.type);
    }
    for (const actor of targets) {
      api.impact([circle(actor.x,actor.y,.6)],0,a.type);
      hitActor(f,actor,part,partDamage(f,actor,part.power+flagBonus(f),part),api);
    }
    return true;
  }

  function stepAction(f, p, players, dt, api) {
    const a = f.action, part = a.part;
    a.remaining -= dt;
    if (a.type === 'shield') {
      if (a.remaining <= 1e-9) start(f, p, part.release, api);
      return false;
    }
    if (!a.lane) {
      const beat = a.index > 0 && part.beats;
      const until = beat ? beat[a.index] + a.remaining : a.remaining;
      const span = beat ? beat[a.index] - beat[a.index-1] : a.warn;
      f.m.windT = (f.m.d?.wind ?? span) * Math.min(1, Math.max(0, until / span));
      f.m.state = beat && until > span - .1 ? 'idle' : 'windup';
    }
    if (a.lane) f.m.chargeT = Math.max(0, a.remaining);
    if (part.rock && !a.rock && part.warn - a.remaining >= a.lastBeat - part.rock.warn) {
      a.rock = impacts(f.m, p, part.rock);
    }
    if (a.guard?.dead) return true;
    if (a.guard) a.guard.windT = Math.max(0,a.remaining);
    if (a.remaining > 1e-9) return false;
    if (a.lane) return stepCharge(f, players, a, dt, api);
    if (a.rays) return stepRays(f, players, a, dt, api);
    if (a.type !== 'flurry') {
      strike(f, players, part, a.circles, api);
      return true;
    }
    const n = part.beats.length;
    while (a.index < n && -a.remaining + 1e-9 >= part.beats[a.index] && players.some(actor=>!actor.dead)) {
      const i = a.index++;
      f.m.state = 'idle';
      api.impact(a.circles, i + 1);
      for (const actor of players) {
        if (actor.dead || !inside(a.circles[0],actor)) continue;
        const swamp=f.m.dungeonBoss.swamp;
        const total=actor.id===a.aimId && !swamp ? a.total : Math.max(1,Math.round(part.power-actor.def));
        const hit=Math.floor(total*(i+1)/n)-Math.floor(total*i/n);
        if (swamp || api.deferFlurryCap) hitActor(f,actor,part,hit,api);
        else if (hit>0) hitActor(f,actor,null,capped(actor,hit,part.cap ?? .12),api);
      }
      if (i===n-1 && part.aftershock) api.ashShock(f.m,f.m.x,f.m.y,1.5);
      if (i === n - 1 && a.rock && players.some(actor=>!actor.dead)) strike(f, players, part.rock, a.rock, api);
    }
    return a.index === n;
  }

  function tickPools(f, players, dt, api) {
    // Shared beat across every puddle, including overlapping impacts.
    if (!f.pools.length) { f.poolTick = 1; return; }
    f.poolTick -= dt;
    if (f.poolTick <= 1e-9) {
      f.poolTick += 1;
      for (const actor of players) {
        let damage=0, covered=false;
        for (const pool of f.pools) if (inside(pool,actor)) {
          covered=true;
          damage=Math.max(damage,pool.power);
        }
        if (f.m.dungeonBoss.swamp && covered) api.contaminate(actor,api.world,3);
        else if (damage) hitActor(f,actor,null,damage,api,true);
      }
    }
    for (const pool of f.pools) pool.life -= dt;
    f.pools = f.pools.filter(s => s.life > 1e-9);
  }

  function clear(f) {
    f.queue.length = f.pools.length = 0;
    f.action = f.pattern = null; f.pendingSummon = null; f.landings = [];
    f.reinforcements.length = 0;
    f.prop = f.opening = null; f.propUntil = 0; f.down = 0;
  }
  function init(f) {
    Object.assign(f, { reinforcements: [], poolTick: 1, next: f.m.dungeonBoss.first ?? f.next, basic: f.m.dungeonBoss.basicFirst ?? f.basic, refillAt: Infinity, roar: 0 });
  }
  function nextPattern(f, phase) {
    const patterns = phase.patterns;
    const last = patterns.findIndex(s => s.id === f.last);
    return patterns[(last + 1) % patterns.length];
  }
  function beginPattern(f, p, pattern, api) {
    f.pattern = pattern; f.landings = [];
    f.last = f.pattern.id; f.partIndex = 0;
    start(f, p, f.pattern.parts[0], api);
  }
  function update(f, players, dt, api) {
    if (!Array.isArray(players)) players=[players];
    players=players.filter(actor=>!actor.dead);
    if (!players.length) return;
    const m = f.m, b = m.dungeonBoss;
    const distance=actor=>Math.hypot(actor.x-m.x,actor.y-m.y);
    const taunted=api.tauntTarget?.(m,players);
    let p=taunted || (!b.swamp && players.includes(m.target) ? m.target :
      players.reduce((best,actor)=>distance(actor)<distance(best) ? actor : best));
    f.age += dt; f.basic -= dt; f.recovery -= dt;
    if (f.prop && (f.prop.dead || f.age >= f.propUntil)) {
      const prop = f.prop, spec = prop.bossProp;
      f.prop = null;
      if (!prop.dead) {
        api.removeProp(prop);
        if (spec.kind === 'ore') strike(f, players, spec, [circle(prop.x,prop.y,spec.radius)], api);
      }
    }
    players=players.filter(actor=>!actor.dead);
    tickPools(f, players, dt, api);
    players=players.filter(actor=>!actor.dead);
    if (!players.length) return;
    if (p.dead) p=players[0];
    if (f.down > 1e-9) { f.down -= dt; m.state = 'idle'; return; }
    if (b.halfProp && !f.halfProp && m.hp<=m.max*.5) {
      f.halfProp=true; f.prop=api.prop(m,p,b.halfProp); f.propUntil=f.age+b.halfProp.life;
      if (b.halfAdds) f.queue.push(...b.halfAdds);
    }
    let phase = b.phases[f.phase];
    if (f.roar > 1e-9) { f.roar -= dt; return; }
    // Finish committed combos (including the return trip) before changing phases.
    if (!f.pattern && phaseAt(m) > f.phase) {
      const previous = f.phase;
      f.phase = phaseAt(m); phase = b.phases[f.phase];
      f.action = null; f.roar = .6;
      if (phase.first != null) f.next = f.age + f.roar + phase.first;
      m.state = 'idle';
      if (phase.summon != null) {
        if (phase.after) f.pendingSummon = phase;
        else f.queue.push(...b.adds[phase.summon]);
      }
      if (phase.inheritGuard && previous === 0) f.queue.push(...b.adds[0]);
      if (b.clearAddsOnPhase3 && f.phase===2) {
        for (const add of f.adds) api.removeProp(add);
        f.queue.length=f.adds.length=0;
      }
      if (phase.purifyPot) api.cart(f,phase.purifyPot,true);
      if (phase.warmPot) api.cart(f,phase.warmPot);
      if (phase.supplyCart) api.cart(f,phase.supplyCart);
      if (phase.prop) {
        if (f.prop && !f.prop.dead) api.removeProp(f.prop);
        f.prop = api.prop(m, p, phase.prop);
        f.propUntil = f.age + phase.prop.life;
      }
      f.opening = phase.opening;
      if (phase.refill) f.refillAt = f.age + phase.refill.every;
      api.roar(m, f.phase);
      return;
    }
    if (f.queue.length && f.age >= f.addAt) {
      api.spawn(f.queue.shift()); f.addAt = f.age + (b.addGap ?? .9);
    }
    if (phase.refill && f.age >= f.refillAt) {
      f.reinforcements = f.reinforcements.filter(o => !o.dead);
      if (f.reinforcements.length < 4) f.reinforcements.push(api.spawn(phase.refill.kind));
      f.refillAt = f.age + phase.refill.every;
    }
    if (api.staggered(m)) return;
    if (f.opening) {
      const opening = f.opening; f.opening = null;
      beginPattern(f, p, opening, api); return;
    }
    if (f.action) {
      const basic = f.action.type === 'basic' && !f.pattern;
      if (!stepAction(f, p, players, dt, api) || players.every(actor=>actor.dead)) return;
      if (p.dead) p=players.find(actor=>!actor.dead);
      f.action = null; m.state = 'idle';
      if (basic) { f.basic = phase.basicDelay ?? b.basicDelay ?? 1.05; return; }
      if (++f.partIndex < f.pattern.parts.length) {
        start(f, p, f.pattern.parts[f.partIndex], api); return;
      }
      if (f.pendingSummon?.after === f.pattern.id) {
        f.queue.push(...b.adds[f.pendingSummon.summon]); f.pendingSummon = null;
        f.addAt = f.age + .35;
      }
      if (f.pattern.aftermath) {
        for (const s of f.landings) f.pools.push({ ...s, ...f.pattern.aftermath });
        f.landings.length = 0;
      }
      f.recovery = f.pattern.rest;
      f.next = f.age + b.interval * (f.phase === 2 ? .75 : 1);
      f.pattern = null;
      return;
    }
    if (f.recovery > 1e-9) return;
    let next = nextPattern(f, phase);
    if (next.parts[0].guard && !api.guard()) {
      next = phase.patterns[(phase.patterns.indexOf(next)+1) % phase.patterns.length];
    }
    if (next.atHome && Math.hypot(m.x - m.homeX, m.y - m.homeY) > .12) {
      m.state = 'chase'; api.chase(m, { x: m.homeX, y: m.homeY }, dt); return;
    }
    if (f.age >= f.next && f.prop?.bossProp.kind !== 'ore') { beginPattern(f, p, next, api); return; }
    if (Math.hypot(m.x - p.x, m.y - p.y) > (next.atHome ? 2.3 : b.reach ?? 1.0)) {
      if (next.atHome) { m.state = 'idle'; return; }
      m.state = 'chase'; api.chase(m, p, dt);
    } else if (f.basic <= 0) {
      start(f, p, { type: 'basic', cap:b.cap, warn: b.basicWarn ?? .55, radius: 2.3, power: phase.basicPower ?? b.basicPower ?? Math.round(b.atk * b.basicScale) }, api);
    }
  }
  return { init, update, clear, marks, shieldHit, flagBonus };
})();
