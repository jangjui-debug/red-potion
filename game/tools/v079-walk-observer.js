// Test-only probes. Count received damage after armor and before overkill.
function instrumentWalk(source) {
  function insert(marker, code) {
    if (source.split(marker).length !== 2) throw Error('측정 위치 확인: '+marker);
    source = source.replace(marker, code+'\n    '+marker);
  }
  insert('p.hp -= amount;', 'walkObserver.hit("body", p.hp, amount);');
  insert('s.hp -= amount;', 'walkObserver.hit("skel", s.hp, amount);');
  insert('ally.hp = Math.max(0, ally.hp-damage);',
    'if (ally.escortRed != null) walkObserver.hit("escort", ally.hp, damage);');
  insert('m.dead = true; m.deadAt = S.t; m.respawnT', 'walkObserver.kill(m);');
  return source;
}

function observeWalk(p) {
  const hits = {body:[0,0], skel:[0,0], escort:[0,0]};
  const bins = [0,0,0,0], battleBins = [0,0,0,0];
  const touched = new WeakSet(), killed = new WeakSet();
  let kills = 0, beforeTouch = 0, empty = 0;
  const distance = m => Math.hypot(m.x-p.x,m.y-p.y);
  return {
    hit(key, hp, damage) {
      if (hp <= 0 || damage <= 0) return;
      hits[key][0]++;
      hits[key][1] += Math.min(hp,damage);
    },
    kill(m) {
      if (killed.has(m)) return;
      killed.add(m); kills++;
      if (!touched.has(m) && distance(m)>1) beforeTouch++;
    },
    sample(mons, fighting, dt) {
      let nearest = Infinity;
      for (const m of mons) if (!m.dead) {
        const d = distance(m);
        if (d<=1) touched.add(m);
        nearest = Math.min(nearest,d);
      }
      if (nearest===Infinity) { empty+=dt; return; }
      const i = nearest<=1 ? 0 : nearest<=2 ? 1 : nearest<3.5 ? 2 : 3;
      bins[i]+=dt;
      if (fighting) battleBins[i]+=dt;
    },
    result() {
      const seconds = a => a.map(x=>+x.toFixed(2));
      return {hits,seconds:seconds(bins),battleSeconds:seconds(battleBins),empty:+empty.toFixed(2),kills,beforeTouch};
    }
  };
}
