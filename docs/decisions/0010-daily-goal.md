# 0010: Gentle daily goal with a hint reward

Status: accepted (owner decision, 2026-12-23).

## Decision

Each day has one small goal: **clear 3 different bundled levels**. Home's daily card shows three dots and a
sentence ("Today's goal: 1 of 3 levels"); the completion dialog shows the count after each clear.

- **Gentle.** There is no goal streak, no countdown and no penalty. An unfinished goal just starts again the
  next local day. (The daily puzzle's own streak is separate and unchanged; see 0009.)
- **Different levels only.** A level counts once per local day, so replaying one easy level cannot fill it.
  User-made and imported maps never count, in line with gold medals and achievement counters.
- **Reward: one hint, once per day.** Reaching the target adds one hint through `hintRepository` and `addHints`,
  so it is capped at 7 like every other source and syncs like any hint. This extends the hint rules of
  2026-12-04: hints still recharge every 2 hours and friends can still give up to 3 per rolling 24 hours; the
  goal is a third, small source.
- **Honest when hints are full.** The stock is usually full, so the goal still completes but the dialog says
  "your hints are already full" instead of promising a hint. Lasting value comes from the achievement ladder
  `goal-getter`, `good-habit`, `creature-of-habit`, `clockwork` (1, 7, 30, 100 days), driven by the
  `goalDays` counter and the `daily-goal` event.

## Consequences

- The goal state is local only (`carshift.daily-goal`, version 1). The repository announces no change event, so
  cloud sync never sees it: no Firestore schema or rules change. It does not follow a player to another device.
- The reward does reach the cloud, because the hint stock and the `goalDays` counter already sync. A new counter
  name needs no schema change (counters are a free-form record merged by the larger value).
- `useHints` now also follows local `hints` saves, so a mounted hint counter shows the reward immediately.
- Not anti-cheat: changing the device clock changes "today". That matches the hint allowance itself.
- Tests: `tests/daily/daily-goal.test.ts`, `tests/daily/goal-service.test.ts`, `tests/daily/daily-card.test.tsx`,
  `tests/storage/daily-goal-repository.test.ts`, and the daily-goal case in `tests/achievements/evaluate.test.ts`.
