/** Source of numbers in [0, 1); replaceable in tests. */
export type RandomSource = () => number;

/**
 * Nudges a playback rate by a small random amount, so a sound that repeats every move
 * does not sound identical each time.
 *
 * @param base - Centre rate (1 = as recorded).
 * @param spread - Largest relative change, e.g. 0.06 for plus or minus 6%.
 * @param random - Random source in [0, 1).
 * @returns A rate within `base * (1 ± spread)`.
 */
export function varyRate(base: number, spread = 0.06, random: RandomSource = Math.random): number {
  return base * (1 + (random() * 2 - 1) * spread);
}

/**
 * Picks the playback rate for a vehicle's slide sound: trucks sound deeper than cars,
 * and a longer slide sounds a touch lower, with a little randomness on top.
 *
 * @param length - Vehicle length in cells (2 car, 3 truck).
 * @param distance - Number of cells the vehicle slides.
 * @param random - Random source in [0, 1).
 * @returns Playback rate for the slide sound.
 */
export function slideRate(length: 2 | 3, distance: number, random: RandomSource = Math.random): number {
  const base = length === 3 ? 0.88 : 1;
  // Longer slides sound slightly lower, but never by more than 4%, so they still read as one sound.
  const longer = Math.min(0.04, 0.01 * Math.max(0, distance - 1));
  return varyRate(base - longer, 0.06, random);
}
