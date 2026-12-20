# 0009: Daily puzzle with a streak

Status: accepted (owner request, 2026-12-20).

## Decision

Home shows one "jam of the day": a bundled level chosen for the player, plus a day streak.

- **Chosen from the player's history, not from a schedule.** `src/game/daily/skill.ts` finds the hardest
  band with at least 3 clears, then looks at how close those clears are to the shortest solution
  (efficiency). Average efficiency of 0.85 or more over 6 or more clears offers the next band; below 0.55
  steps one band down; anything else stays. Unsolved levels come first; a fully cleared band replays.
- **Always a bundled level.** Every bundled level is solver-verified and has a known shortest solution, which
  stars, gold and hints rely on. A level generated on request would need live verification, and random
  construction cannot reach the harder bands (see CLAUDE.md section 27).
- **Stable all day.** The pick is saved the first time it is needed (`carshift.daily`) so clearing other
  levels never changes it. It is only made after progress has loaded.
- **It is also a normal level.** Clearing it records progress, stars, gold and achievements as usual; the streak
  is extra and counts once per local day.
- **Forgiving streak.** One missed day is forgiven by a saved skip day, earned at every 7th day of streak
  (never more than one). A device clock that moves backwards never costs the player anything.

## Consequences

- Local only. `carshift.daily` announces no change event, so cloud sync never sees it: no Firestore schema or
  rules change. The streak does not follow a player to another device.
- The picker needs enough history to say something (3 clears in a band); new players get a gentle level.
- Tests: `tests/daily/daily.test.ts`, `tests/storage/daily-repository.test.ts`.
