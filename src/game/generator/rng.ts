/**
 * Seeded pseudo-random numbers for the level generator.
 *
 * `Math.random` cannot be seeded, so generated levels could never be
 * reproduced. This tiny deterministic generator (mulberry32 on an FNV-1a
 * hashed seed) gives every seed the same sequence on every device.
 */

/** Deterministic random source with the helpers the generator needs. */
export interface Rng {
  /** Next float in `[0, 1)`. */
  next(): number;
  /** Integer in `[min, max]` (both inclusive). */
  int(min: number, max: number): number;
  /** Uniformly chosen item. Throws `RangeError` for an empty list. */
  pick<T>(items: readonly T[]): T;
  /** Fisher–Yates shuffled copy; the input is not mutated. */
  shuffle<T>(items: readonly T[]): T[];
  /** `true` with probability `p`. */
  chance(p: number): boolean;
}

/**
 * Hashes a seed (string or number) into an unsigned 32-bit integer.
 *
 * FNV-1a spreads similar seeds such as "a/1" and "a/2" far apart, so
 * consecutive attempt seeds do not produce correlated random streams.
 *
 * @param seed - Any string or number.
 * @returns Unsigned 32-bit hash.
 */
export function hashSeed(seed: string | number): number {
  const text = String(seed);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    // Math.imul keeps the multiplication in 32-bit integer arithmetic.
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Creates a deterministic random source.
 *
 * @param seed - Seed; equal seeds always yield identical sequences.
 * @returns A new {@link Rng}.
 */
export function createRng(seed: string | number): Rng {
  let state = hashSeed(seed);

  /** mulberry32: small, fast, and good enough for puzzle layout. */
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));

  const pick = <T>(items: readonly T[]): T => {
    const item = items[int(0, items.length - 1)];
    if (items.length === 0 || item === undefined) throw new RangeError("Cannot pick from an empty list.");
    return item;
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(0, i);
      const a = copy[i] as T;
      copy[i] = copy[j] as T;
      copy[j] = a;
    }
    return copy;
  };

  return { next, int, pick, shuffle, chance: (p) => next() < p };
}
