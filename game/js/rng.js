// Shared deterministic dungeon layouts and simulation streams.
window.GameRandom = (() => {
  function randomFor(seed) {
    let n = 2166136261;
    for (const ch of seed) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
    return () => {
      n = (n + 0x6d2b79f5) | 0;
      let t = Math.imul(n ^ n >>> 15, 1 | n);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function next(seed) {
    return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  }
  function seeded(seed) {
    return () => (seed = next(seed)) / 4294967296;
  }
  return { randomFor, next, seeded, fxRng: () => Math.random() };
})();
