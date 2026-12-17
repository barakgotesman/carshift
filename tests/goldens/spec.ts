/**
 * Which cases the goldens cover. Shared by the builder (`build.goldens.ts`) and the tests that read
 * `goldens.json`, so the two can never drift apart.
 */

/** A level and state budgets used to check that a cut-short search reports the same counts. */
export const GOLDEN_TRUNCATED = {
  levelId: "medium-01",
  budgets: [1, 2, 50, 700],
} as const;

/**
 * `pickStateByDistance` cases: a spread of boards (small and large spaces), several seeds and
 * targets, and a tiny cap so exploration is only partial.
 */
export const GOLDEN_PICKS = {
  // starter-38 and medium-44 are levels with rocks and broken cars: the fast explorer is checked against the reference with blocks too.
  levelIds: ["starter-01", "easy-02", "medium-01", "hard-07", "starter-38", "medium-44"],
  seeds: ["a", "b", "c"],
  targets: [
    { min: 3, max: 6 },
    { min: 12, max: 20 },
  ],
  caps: [200, 60_000],
} as const;
