// Deterministic Mulberry32 PRNG for reproducible casts, fish behavior, and screenshot staging.

export class SeededRandom {
  constructor(seed = 1) {
    this.state = (seed >>> 0) || 1;
  }

  /** Returns a float in [0, 1). */
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns a float in [min, max). */
  range(min, max) {
    return min + (max - min) * this.next();
  }

  /** Returns an integer in [min, max] inclusive. */
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  /** Picks a random element from a non-empty array. */
  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }
}
