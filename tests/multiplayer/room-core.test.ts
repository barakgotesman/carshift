// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import { solveLevelSync } from "../../src/game/solver";
import {
  COOP_NEXT_DELAY_MS,
  COUNTDOWN_MS,
  HOST_HANDOVER_MS,
  LOCK_IDLE_MS,
  LOBBY_IDLE_MS,
  Room,
  SEAT_GRACE_MS,
  type RoomDeps,
} from "../../src/game/multiplayer/room-core";
import { DEFAULT_SETTINGS, MAX_PLAYERS, VOTE_SECONDS, type RoomSettings } from "../../src/game/multiplayer/protocol";
import { rankPlayers } from "../../src/game/multiplayer/standings";
import type { LevelDefinition, Move } from "../../src/game/engine";

const LEVELS = BUILT_IN_LEVELS.slice(0, 3);

/**
 * Builds deterministic room dependencies.
 *
 * @returns Deps with counting ids and a fixed random source.
 */
function deps(): RoomDeps {
  let n = 0;
  return {
    newId: () => `p${++n}`,
    newToken: () => `t${n}`,
    random: () => 0.5,
    levels: LEVELS,
    optimals: LEVEL_OPTIMALS,
  };
}

/**
 * Makes a room with players already seated.
 *
 * @param names - Nicknames; the first is the host.
 * @returns The room and the player ids.
 */
function roomWith(...names: string[]) {
  const room = new Room("ABCDEF", deps(), 0);
  const ids = names.map((name, i) => {
    const joined = room.join(name, i);
    if (!joined.ok) throw new Error(joined.code);
    return joined.playerId;
  });
  return { room, ids };
}

/**
 * Picks the first two bundled levels, in order, as the playlist.
 *
 * @param mode - VS or co-op.
 * @param extra - Other settings.
 * @returns Settings.
 */
function picked(mode: "vs" | "coop", extra: Partial<RoomSettings> = {}): RoomSettings {
  return { ...DEFAULT_SETTINGS, mode, source: "pick", levelIds: [LEVELS[0]!.id, LEVELS[1]!.id], ...extra };
}

/**
 * Starts a match and lets the countdown run out.
 *
 * @param room - The room.
 * @param host - Host id.
 * @param settings - Settings to use.
 * @returns The time play began.
 */
function begin(room: Room, host: string, settings: RoomSettings): number {
  expect(room.updateSettings(host, settings, 10)).toEqual({ ok: true });
  expect(room.start(host, 10)).toEqual({ ok: true });
  room.tick(10 + COUNTDOWN_MS);
  return 10 + COUNTDOWN_MS;
}

/**
 * Shortest solution of a level.
 *
 * @param level - The level.
 * @returns Its moves.
 */
function solution(level: LevelDefinition): Move[] {
  return solveLevelSync(level).solution!;
}

describe("seats and host", () => {
  it("makes the first player host and keeps names unique", () => {
    const { room, ids } = roomWith("Dana", "dana", "Avi");
    const snap = room.snapshot(ids[0]!, 5);
    expect(snap.hostId).toBe(ids[0]);
    expect(snap.players.map((p) => p.name)).toEqual(["Dana", "dana 2", "Avi"]);
    expect(new Set(snap.players.map((p) => p.color)).size).toBe(3);
  });

  it("refuses empty names and a ninth player", () => {
    const { room } = roomWith(...Array.from({ length: MAX_PLAYERS }, (_, i) => `P${i}`));
    expect(room.join("   ", 9)).toEqual({ ok: false, code: "bad-name" });
    expect(room.join("Late", 9)).toEqual({ ok: false, code: "room-full" });
  });

  it("strips control characters and cuts long names", () => {
    const { room, ids } = roomWith("A‮bc\u0000 def ghijklmnopqrstuvwxyz");
    expect(room.snapshot(ids[0]!, 0).players[0]!.name).toBe("Abc def ghijklmn");
  });

  it("hands the host role to the longest-seated player when the host leaves", () => {
    const { room, ids } = roomWith("Host", "Second", "Third");
    room.leave(ids[0]!, 50);
    const snap = room.snapshot(ids[1]!, 50);
    expect(snap.hostId).toBe(ids[1]);
    expect(snap.players.map((p) => p.name)).toEqual(["Second", "Third"]);
    expect(snap.feed.at(-1)).toMatchObject({ kind: "host", player: "Second" });
  });

  it("keeps the host through a short drop, then hands over", () => {
    const { room, ids } = roomWith("Host", "Second");
    room.disconnect(ids[0]!, 100);
    room.tick(100 + HOST_HANDOVER_MS - 1);
    expect(room.snapshot(ids[1]!, 0).hostId).toBe(ids[0]);
    room.tick(100 + HOST_HANDOVER_MS);
    expect(room.snapshot(ids[1]!, 0).hostId).toBe(ids[1]);
  });

  it("gives a seat back with the right secret only, until the grace runs out", () => {
    const { room, ids } = roomWith("Host", "Second");
    room.disconnect(ids[1]!, 100);
    expect(room.resume(ids[1]!, "wrong", 200)).toEqual({ ok: false, code: "no-room" });
    expect(room.resume(ids[1]!, "t2", 200)).toEqual({ ok: true });
    room.disconnect(ids[1]!, 300);
    room.tick(300 + SEAT_GRACE_MS);
    expect(room.has(ids[1]!)).toBe(false);
  });

  it("lets only the host remove a player", () => {
    const { room, ids } = roomWith("Host", "Second", "Third");
    expect(room.kick(ids[1]!, ids[2]!, 5)).toEqual({ ok: false, code: "not-host" });
    expect(room.kick(ids[0]!, ids[2]!, 5)).toEqual({ ok: true });
    expect(room.has(ids[2]!)).toBe(false);
  });

  it("expires when empty or idle", () => {
    const { room, ids } = roomWith("Host", "Guest");
    // The last activity was the second join, at 1 ms.
    expect(room.isExpired(LOBBY_IDLE_MS)).toBe(false);
    expect(room.isExpired(LOBBY_IDLE_MS + 1)).toBe(true);
    room.leave(ids[0]!, 1);
    expect(room.isExpired(2)).toBe(false);
    room.leave(ids[1]!, 1);
    expect(room.isExpired(2)).toBe(true);
  });

  it("will not start a match with only one player here", () => {
    const { room, ids } = roomWith("Host", "Guest");
    room.updateSettings(ids[0]!, picked("vs"), 4);
    room.disconnect(ids[1]!, 5);
    expect(room.start(ids[0]!, 6)).toEqual({ ok: false, code: "need-players" });
    room.resume(ids[1]!, "t2", 7);
    expect(room.start(ids[0]!, 8)).toEqual({ ok: true });
  });
});

describe("settings and playlist", () => {
  it("only the host changes settings, only in the lobby", () => {
    const { room, ids } = roomWith("Host", "Second");
    expect(room.updateSettings(ids[1]!, picked("vs"), 1)).toEqual({ ok: false, code: "not-host" });
    expect(room.updateSettings(ids[0]!, { ...picked("vs"), levelIds: ["nope"] }, 1)).toEqual({
      ok: false,
      code: "bad-settings",
    });
    begin(room, ids[0]!, picked("vs"));
    expect(room.updateSettings(ids[0]!, picked("coop"), 1)).toEqual({ ok: false, code: "match-started" });
  });

  it("draws a random playlist from the chosen bands, easiest first", () => {
    const { room, ids } = roomWith("Host", "Guest");
    room.updateSettings(ids[0]!, { ...DEFAULT_SETTINGS, bands: ["starter"], randomCount: 3, order: "easy-first" }, 1);
    room.start(ids[0]!, 1);
    const playlist = room.snapshot(ids[0]!, 1).playlist;
    expect(playlist).toHaveLength(3);
    const moves = playlist.map((id) => LEVEL_OPTIMALS[id]!);
    expect([...moves].sort((a, b) => a - b)).toEqual(moves);
  });

  it("refuses VS newcomers once the match started, but co-op welcomes them", () => {
    const vs = roomWith("Host", "Guest");
    begin(vs.room, vs.ids[0]!, picked("vs"));
    expect(vs.room.join("Late", 1)).toEqual({ ok: false, code: "match-started" });
    const coop = roomWith("Host", "Guest");
    begin(coop.room, coop.ids[0]!, picked("coop"));
    expect(coop.room.join("Late", 1).ok).toBe(true);
  });
});

describe("VS", () => {
  it("validates moves, records levels and finishes the race", () => {
    const { room, ids } = roomWith("Host", "Second");
    const t0 = begin(room, ids[0]!, picked("vs", { hintsPerPlayer: 2 }));
    const host = ids[0]!;
    // Moves during the countdown are refused; an illegal move is acknowledged but changes nothing.
    const bad: Move = { vehicleId: "nope", fromRow: 0, fromCol: 0, toRow: 0, toCol: 1 };
    room.act(host, 1, { type: "move", move: bad }, t0);
    expect(room.snapshot(host, t0).self).toMatchObject({ ackSeq: 1, state: { moveCount: 0 } });

    let seq = 1;
    for (const level of [LEVELS[0]!, LEVELS[1]!]) {
      for (const move of solution(level)) room.act(host, ++seq, { type: "move", move }, t0 + seq * 100);
    }
    const snap = room.snapshot(host, t0 + 10_000);
    const me = snap.players.find((p) => p.id === host)!;
    expect(me.results.map((r) => r.levelId)).toEqual([LEVELS[0]!.id, LEVELS[1]!.id]);
    expect(me.finishMs).toBeGreaterThan(0);
    expect(snap.phase).toBe("playing");
    expect(snap.feed.some((e) => e.kind === "finished")).toBe(true);
    // The other racer leaving ends the race, because everyone still in has finished.
    room.leave(ids[1]!, t0 + 20_000);
    expect(room.snapshot(host, 0).phase).toBe("finished");
    expect(rankPlayers(room.snapshot(host, 0).players).map((r) => [r.player.name, r.place])).toEqual([
      ["Host", 1],
      ["Second", undefined],
    ]);
  });

  it("logs a retry and starts the level clock again", () => {
    const { room, ids } = roomWith("Host", "Guest");
    const t0 = begin(room, ids[0]!, picked("vs"));
    const move = solution(LEVELS[0]!)[0]!;
    room.act(ids[0]!, 1, { type: "move", move }, t0 + 1);
    room.act(ids[0]!, 2, { type: "restart" }, t0 + 2);
    const snap = room.snapshot(ids[0]!, t0 + 2);
    expect(snap.self).toMatchObject({ state: { moveCount: 0 }, canUndo: false });
    expect(snap.feed.at(-1)).toMatchObject({ kind: "restarted", player: "Host", level: 1 });
  });

  it("spends a match hint only when one is delivered, and never twice for one board", () => {
    const { room, ids } = roomWith("Host", "Guest");
    const t0 = begin(room, ids[0]!, picked("vs", { hintsPerPlayer: 1 }));
    expect(room.requestHint(ids[0]!, t0)).toEqual({ ok: true });
    // A second press while the first search runs starts nothing new.
    room.requestHint(ids[0]!, t0);
    const jobs = room.takeJobs();
    expect(jobs).toHaveLength(1);
    const move = solution(jobs[0]!.level)[0]!;
    expect(room.deliverHint(jobs[0]!, move, t0 + 1)).toBe(true);
    expect(room.snapshot(ids[0]!, 0).self?.hint?.move).toEqual(move);
    expect(room.requestHint(ids[0]!, t0 + 2)).toEqual({ ok: true });
    expect(room.takeJobs()).toHaveLength(0);
    room.act(ids[0]!, 1, { type: "move", move }, t0 + 3);
    expect(room.requestHint(ids[0]!, t0 + 4)).toEqual({ ok: false, code: "no-hints" });
  });

  it("ends on the time limit", () => {
    const { room, ids } = roomWith("Host", "Guest");
    const t0 = begin(room, ids[0]!, picked("vs", { timeLimitMin: 5 }));
    room.tick(t0 + 5 * 60_000);
    const snap = room.snapshot(ids[0]!, 0);
    expect(snap.phase).toBe("finished");
    expect(snap.feed.at(-1)?.kind).toBe("time-up");
  });
});

describe("co-op", () => {
  it("locks a held car against the other players", () => {
    const { room, ids } = roomWith("A", "B");
    const t0 = begin(room, ids[0]!, picked("coop"));
    const move = solution(LEVELS[0]!)[0]!;
    expect(room.grab(ids[0]!, move.vehicleId, t0)).toBe(true);
    expect(room.grab(ids[1]!, move.vehicleId, t0)).toBe(false);
    room.act(ids[1]!, 1, { type: "move", move }, t0);
    expect(room.snapshot(ids[1]!, 0).coop?.state.moveCount).toBe(0);
    // The holder's move goes through and lets go of the car.
    room.act(ids[0]!, 1, { type: "move", move }, t0);
    const coop = room.snapshot(ids[0]!, 0).coop!;
    expect(coop.state.moveCount).toBe(1);
    expect(coop.locks).toEqual({});
  });

  it("shares each player's selected car, and forgets it when they drop or the level changes", () => {
    const { room, ids } = roomWith("A", "B");
    const t0 = begin(room, ids[0]!, picked("coop"));
    const [first, second] = LEVELS[0]!.vehicles;
    expect(room.setFocus(ids[0]!, first!.id)).toBe(true);
    expect(room.setFocus(ids[0]!, first!.id)).toBe(false);
    expect(room.setFocus(ids[0]!, "no-such-car")).toBe(false);
    // Holding a car is looking at it too.
    room.grab(ids[1]!, second!.id, t0);
    expect(room.snapshot(ids[0]!, 0).coop?.focus).toEqual({ [ids[0]!]: first!.id, [ids[1]!]: second!.id });
    room.disconnect(ids[1]!, t0 + 1);
    expect(room.snapshot(ids[0]!, 0).coop?.focus).toEqual({ [ids[0]!]: first!.id });
    expect(room.setFocus(ids[0]!, null)).toBe(true);
    expect(room.snapshot(ids[0]!, 0).coop?.focus).toEqual({});
  });

  it("releases an idle lock and the locks of a player who drops", () => {
    const { room, ids } = roomWith("A", "B");
    const t0 = begin(room, ids[0]!, picked("coop"));
    const id = LEVELS[0]!.vehicles[0]!.id;
    room.grab(ids[0]!, id, t0);
    room.drag(ids[0]!, id, t0 + LOCK_IDLE_MS - 1);
    room.tick(t0 + LOCK_IDLE_MS);
    expect(room.snapshot(ids[0]!, 0).coop?.locks[id]).toBe(ids[0]);
    room.tick(t0 + 2 * LOCK_IDLE_MS);
    expect(room.snapshot(ids[0]!, 0).coop?.locks[id]).toBeUndefined();
    room.grab(ids[1]!, id, t0 + 1);
    room.disconnect(ids[1]!, t0 + 2);
    expect(room.snapshot(ids[0]!, 0).coop?.locks[id]).toBeUndefined();
  });

  it("asks the room before a hint: majority passes, silence fails", () => {
    const { room, ids } = roomWith("A", "B", "C");
    const t0 = begin(room, ids[0]!, picked("coop", { hintsPerPlayer: 7 }));
    expect(room.requestHint(ids[0]!, t0)).toEqual({ ok: true });
    expect(room.requestHint(ids[1]!, t0)).toEqual({ ok: false, code: "vote-open" });
    const vote = room.snapshot(ids[0]!, 0).coop!.vote!;
    expect(vote.yes).toEqual([ids[0]]);
    room.vote(ids[1]!, vote.id, true, t0 + 1);
    expect(room.snapshot(ids[0]!, 0).coop?.vote).toBeUndefined();
    const [job] = room.takeJobs();
    expect(room.deliverHint(job!, solution(job!.level)[0]!, t0 + 2)).toBe(true);
    expect(room.snapshot(ids[0]!, 0).coop?.hintsLeft).toBe(6);

    room.act(ids[0]!, 1, { type: "move", move: solution(job!.level)[0]! }, t0 + 3);
    room.requestHint(ids[2]!, t0 + 4);
    room.tick(t0 + 4 + VOTE_SECONDS * 1000);
    const snap = room.snapshot(ids[0]!, 0);
    expect(snap.coop?.vote).toBeUndefined();
    expect(snap.feed.at(-1)).toMatchObject({ kind: "vote-failed", vote: "hint" });
    expect(room.takeJobs()).toHaveLength(0);
  });

  it("fails a vote early once a majority is out of reach, and counts only connected players", () => {
    const { room, ids } = roomWith("A", "B", "C", "D");
    const t0 = begin(room, ids[0]!, picked("coop"));
    room.act(ids[0]!, 1, { type: "restart" }, t0);
    const vote = room.snapshot(ids[0]!, 0).coop!.vote!;
    room.vote(ids[1]!, vote.id, false, t0);
    room.vote(ids[2]!, vote.id, false, t0);
    expect(room.snapshot(ids[0]!, 0).feed.at(-1)).toMatchObject({ kind: "vote-failed", vote: "restart" });
    // With two of four players away, one more "yes" is a majority of those still here.
    room.disconnect(ids[2]!, t0 + 1);
    room.disconnect(ids[3]!, t0 + 1);
    room.act(ids[0]!, 2, { type: "restart" }, t0 + 2);
    room.vote(ids[1]!, room.snapshot(ids[0]!, 0).coop!.vote!.id, true, t0 + 2);
    expect(room.snapshot(ids[0]!, 0).feed.at(-1)).toMatchObject({ kind: "restarted" });
  });

  it("lets anyone undo, then moves on after a solved level and finishes the playlist", () => {
    const { room, ids } = roomWith("A", "B");
    const t0 = begin(room, ids[0]!, picked("coop"));
    const [first, ...rest] = solution(LEVELS[0]!);
    room.act(ids[0]!, 1, { type: "move", move: first! }, t0);
    room.act(ids[1]!, 1, { type: "undo" }, t0);
    expect(room.snapshot(ids[0]!, 0).coop?.state.moveCount).toBe(0);
    let seq = 1;
    for (const move of [first!, ...rest]) room.act(ids[seq % 2]!, ++seq, { type: "move", move }, t0 + seq);
    expect(room.snapshot(ids[0]!, 0).coop?.solvedAt).toBeDefined();
    room.tick(t0 + seq + COOP_NEXT_DELAY_MS);
    expect(room.snapshot(ids[0]!, 0).coop?.levelIndex).toBe(1);
    for (const move of solution(LEVELS[1]!)) room.act(ids[0]!, ++seq, { type: "move", move }, t0 + 9_000);
    room.tick(t0 + 9_000 + COOP_NEXT_DELAY_MS);
    const snap = room.snapshot(ids[0]!, 0);
    expect(snap.phase).toBe("finished");
    expect(snap.coop?.results).toHaveLength(2);
  });

  it("goes back to the lobby for another round without the players who left", () => {
    const { room, ids } = roomWith("A", "B");
    const t0 = begin(room, ids[0]!, picked("coop"));
    room.leave(ids[1]!, t0);
    room.end(ids[0]!, t0 + 1);
    expect(room.again(ids[0]!, t0 + 2)).toEqual({ ok: true });
    const snap = room.snapshot(ids[0]!, 0);
    expect(snap.phase).toBe("lobby");
    expect(snap.players).toHaveLength(1);
  });
});
