# 0005: Star ratings, achievements and ordered progression

Date: 2026-12-10. Decided by the project owner.

## Decision

1. **Stars rate the run against the solver's move count.** A finished level earns 1-3 stars from the best move count
   compared with the shortest solution. Stars are derived from saved progress, so nothing new is stored.
   Amended 2026-12-17 (owner): the shortest solution is also shown on the completion dialog, next to
   the player's own moves, so the player can see how close the run was.
2. **Achievements** (about 50, many creative) with ladders shown as one card with levels. Existing players
   earn the ones their progress already satisfies.
3. **Achievements sync through cloud save** as an optional field on the sync state document.
4. **Levels open in order.** A bundled level needs the one before it to be cleared. Locked levels are hidden
   from the list, except the next one, which is shown greyed out.

## Why

- Stars give a goal beyond "finish" without punishing experimentation, and (until 2026-12-17) kept the solver number out of sight.
- Achievements add replay value using data the game already has.
- Ordered progression gives the difficulty curve a purpose; the brief (section 4) allows gating when the
  rules are clear.

## Consequences

- `firestore.rules` must allow `achievements` on `users/{uid}/sync/state`. Until the rules are deployed, a
  build that writes it gets `PERMISSION_DENIED` (403) on every cloud save. Deploy the rules first.
- Progress from before ordered progression stays open: every cleared level is playable.
- The old "go to level" box is gone, so the Hebrew and English strings for it were removed.
- Level numbers are still pack positions and never change.

## Update 2026-12-19

Ordered progression was removed by the owner: every bundled level is open from the start, in any order. See CLAUDE.md section 29, "Level access".
