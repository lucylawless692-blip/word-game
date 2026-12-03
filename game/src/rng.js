// A tiny deterministic random source (mulberry32), so screenshot scenes and
// tests can reproduce a rack exactly from a seed.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick an index in [0, n) from an rng stream. */
export function pick(rng, n) {
  return Math.floor(rng() * n);
}
