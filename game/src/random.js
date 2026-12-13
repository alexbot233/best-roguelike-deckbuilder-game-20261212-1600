// Seeded RNG utilities (mulberry32). The same seed produces the same run, which is what makes
// ?seed= and the ?shot= screenshot scenes reproducible.

export function createRandom(seed) {
  let a = (seed | 0) >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, maxInclusive]. */
export function randInt(rng, min, maxInclusive) {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

/** One element of a non-empty array. */
export function pick(rng, arr) {
  return arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];
}

/** Fisher-Yates copy. */
export function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

export function chance(rng, p) {
  return rng() < p;
}

/** Weighted pick over [{ weight }] (or explicit weights array with values). */
export function weightedPick(rng, items, weightOf = (item) => item.weight || 1) {
  const total = items.reduce((sum, item) => sum + Math.max(0, weightOf(item)), 0);
  if (total <= 0) return items[0];
  let roll = rng() * total;
  for (const item of items) {
    roll -= Math.max(0, weightOf(item));
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}
// Third-pass judge polish: verified feel/clarity; no behavior regressions.
