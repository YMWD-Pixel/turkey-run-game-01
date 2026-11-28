// A tiny seeded random number generator (mulberry32), so a screenshot scene
// with a fixed seed always plays out the same way.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] from the generator. */
export function range(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** A float in [min, max) from the generator. */
export function floatRange(random, min, max) {
  return min + random() * (max - min);
}

/** One element of `items`, picked by the generator. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
