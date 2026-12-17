# 0008: Rocks and broken cars (static obstacles) and the How to play screen

Date: 2026-12-17. Decided by the project owner.

## Decision

1. **Levels may have fixed blocks**: one-cell **rocks** and **broken cars** (2-3 cells, never move). They are
   one optional `obstacles` field on the level, not vehicles. `schemaVersion` stays 1: the field is additive and
   optional, and absent for every older level, so nothing needs migrating and old levels hash identically.
2. **Special levels** are the 10th and 20th new level of each band's new wave (120 new levels, 20 per band, 12 of
   them with blocks). They are ordinary levels in the normal order: no badge, no separate track. Old levels and
   ids never change.
3. **Not added**: slow vehicles (they only annoy and cost moves), one-way tiles, ice and teleports (they break the
   rule that every move can be undone, which the generator and the exact state-space labelling depend on).
4. **How to play** is a screen with animated lessons (the goal, moving, cars that block, rocks, broken cars, the
   tools, stars), also opened over the game from a "?" key. A test replays every lesson through the real engine.
5. **Later, not yet**: a button and gate mechanic (a gate cell is closed unless a vehicle stands on the button).

## Why

- Blocks give the puzzle a new kind of obstacle and a few memorable levels without a new product type.
- Keeping them out of `vehicles` leaves solver state, move counting, hints and stars untouched.

## Consequences

- The engine, the two solver copies (`solver.ts`, `state-space.ts`), difficulty metrics, duplicate keys, the
  renderer, thumbnails and the editor draft all understand blocks. The map creator cannot place them yet (it keeps
  them when a map that has them is opened).
- Each added level shifts the number of every level after it (progress is saved by id, so nothing is lost).
- The classifier was fitted to plain boards; special levels may rate one band easier than their move count, so they
  are accepted by move count within one band (see CLAUDE.md section 27).
