// Seeded randomness. One small generator, written here, so a seed always builds the
// same mountain: the same quest, the same clue, the same pass.

/** mulberry32: a tiny seeded PRNG with a 32-bit state. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    seed,
    /** Next float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Next integer in [0, max). */
    int(max) {
      return Math.floor(this.next() * max);
    },
    /** Next integer in [min, max] inclusive. */
    range(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** Pick one element of an array. */
    pick(array) {
      return array[Math.floor(this.next() * array.length)];
    },
    /** True with probability p. */
    chance(p) {
      return this.next() < p;
    },
  };
}

/** Turn a seed string or number into a 32-bit seed. */
export function seedFrom(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value >>> 0;
  const text = String(value ?? '');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
