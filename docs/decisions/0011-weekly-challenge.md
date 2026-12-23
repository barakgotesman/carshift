# 0011: Weekly challenge

Status: accepted (owner request, 2026-12-23).

## Decision

Home shows one **weekly challenge** under the daily puzzle: a hard bundled level, the same for every player,
that changes every Monday.

- **Chosen by the calendar, not by the player.** The week (Monday to Sunday, local time) selects a level from a
  fixed pool: bundled Challenge levels whose shortest solution is at least 36 moves (84 levels today, so more
  than a year and a half before any repeat). A stride coprime to the pool size scatters neighbouring weeks, and
  the pick is saved on first use (`carshift.weekly`) so adding levels never changes it mid-week.
- **Same for everyone, so it can be talked about.** Unlike the daily puzzle (0009), it ignores the player's
  history. It is meant as an optional stretch, never a requirement; a missed week has no penalty.
- **It is also a normal level.** Clearing it records progress, stars, gold and achievements as usual. The
  weekly result is extra: only the first clear of the week's level counts, so a worse replay cannot undo it.
  User-made maps never count.
- **Perfect.** A clear with the shortest solution is marked perfect (hints and undo do not matter; gold already
  covers the no-assist case).
- **Rewards are recognition, not hints.** No change to the hint economy. Achievements: ladder
  `challenge-accepted`, `month-of-mondays`, `season-ticket`, `half-year-hero` (1, 4, 12, 26 weeks, via the
  `weeklyClears` counter) and the feat `weekly-ace` (a perfect clear).

## Consequences

- Local only: `carshift.weekly` announces no change event, so cloud sync never sees it (no Firestore schema or
  rules change). The week's result does not follow a player to another device; the achievements and counter do.
- Device clock decides the week, like the daily puzzle and hints. Not anti-cheat.
- Tests: `tests/daily/weekly-challenge.test.ts`, `weekly-service.test.ts`, `weekly-card.test.tsx`,
  `tests/storage/weekly-repository.test.ts`, and the weekly case in `tests/achievements/evaluate.test.ts`.
