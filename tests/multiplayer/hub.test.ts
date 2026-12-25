// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import { solveLevelSync } from "../../src/game/solver";
import { DEFAULT_SETTINGS, type ServerMessage } from "../../src/game/multiplayer/protocol";
import { SEAT_GRACE_MS } from "../../src/game/multiplayer/room-core";
import { Hub, type Peer } from "../../server/hub";
import { AddressCounter, TokenBucket } from "../../server/limits";

/** A fake connection that records what it was sent. */
interface FakePeer extends Peer {
  inbox: ServerMessage[];
  closed: boolean;
}

/**
 * Makes a fake connection.
 *
 * @param address - Its network address.
 * @returns The peer.
 */
function peer(address = "1.1.1.1"): FakePeer {
  const fake: FakePeer = {
    address,
    inbox: [],
    closed: false,
    send: (text) => fake.inbox.push(JSON.parse(text) as ServerMessage),
    close: () => {
      fake.closed = true;
    },
  };
  return fake;
}

/**
 * Makes a hub with a controllable clock.
 *
 * @returns The hub and a clock setter.
 */
function hub() {
  let now = 1_000;
  let n = 0;
  const instance = new Hub({
    now: () => now,
    random: () => (n++ % 10) / 10,
    roomDeps: () => ({
      newId: () => `p${++n}`,
      newToken: () => `t${n}`,
      random: () => 0.3,
      levels: BUILT_IN_LEVELS.slice(0, 3),
      optimals: LEVEL_OPTIMALS,
    }),
    solveHint: async (job) => solveLevelSync(job.level).solution?.[0] ?? null,
    maxRooms: 2,
    maxRoomsPerAddress: 1,
  });
  return { hub: instance, setNow: (value: number) => (now = value) };
}

/** Lets queued microtasks (snapshot flushes, hint answers) run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Finds the last message of a type a peer got.
 *
 * @param p - The peer.
 * @param type - Message type.
 * @returns The message.
 */
function last<T extends ServerMessage["type"]>(p: FakePeer, type: T): Extract<ServerMessage, { type: T }> | undefined {
  return p.inbox.filter((m): m is Extract<ServerMessage, { type: T }> => m.type === type).at(-1);
}

describe("hub", () => {
  it("creates, joins and broadcasts one snapshot per change", async () => {
    const { hub: h } = hub();
    const a = peer("a");
    const b = peer("b");
    h.open(a);
    h.open(b);
    h.message(a, JSON.stringify({ type: "create", name: "Dana" }));
    const code = last(a, "welcome")!.code;
    h.message(b, JSON.stringify({ type: "join", code, name: "Avi" }));
    await settle();
    expect(last(a, "room")?.room.players.map((p) => p.name)).toEqual(["Dana", "Avi"]);
    // Tokens go only to their owner, never inside a snapshot.
    expect(JSON.stringify(last(b, "room"))).not.toContain(last(a, "welcome")!.token);
  });

  it("refuses garbage, unknown rooms and too many rooms", () => {
    const { hub: h } = hub();
    const a = peer("same");
    h.open(a);
    h.message(a, "{nope");
    expect(last(a, "error")?.code).toBe("bad-message");
    h.message(a, JSON.stringify({ type: "join", code: "ZZZZZZ", name: "x" }));
    expect(last(a, "error")?.code).toBe("no-room");
    h.message(a, JSON.stringify({ type: "create", name: "One" }));
    const b = peer("same");
    h.open(b);
    h.message(b, JSON.stringify({ type: "create", name: "Two" }));
    expect(last(b, "error")?.code).toBe("too-many-rooms");
  });

  it("gives a seat back after a drop and lets the old connection go", async () => {
    const { hub: h } = hub();
    const a = peer();
    h.open(a);
    h.message(a, JSON.stringify({ type: "create", name: "Dana" }));
    const { code, playerId, token } = last(a, "welcome")!;
    const again = peer();
    h.open(again);
    h.message(again, JSON.stringify({ type: "resume", code, playerId, token }));
    expect(a.closed).toBe(true);
    expect(last(again, "welcome")?.playerId).toBe(playerId);
    // The old connection closing afterwards does not mark the player as gone.
    h.close(a);
    await settle();
    expect(last(again, "room")?.room.players[0]?.connected).toBe(true);
  });

  it("tells a removed player and closes rooms nobody returns to", async () => {
    const { hub: h, setNow } = hub();
    const a = peer("a");
    const b = peer("b");
    h.open(a);
    h.open(b);
    h.message(a, JSON.stringify({ type: "create", name: "Host" }));
    const code = last(a, "welcome")!.code;
    h.message(b, JSON.stringify({ type: "join", code, name: "Guest" }));
    h.message(a, JSON.stringify({ type: "kick", playerId: last(b, "welcome")!.playerId }));
    expect(last(b, "closed")?.reason).toBe("removed");
    h.close(a);
    setNow(1_000 + SEAT_GRACE_MS + 1);
    h.tick();
    expect(h.roomCount).toBe(0);
    await settle();
  });

  it("lets only the host close the room, and sends everyone out", async () => {
    const { hub: h } = hub();
    const a = peer("a");
    const b = peer("b");
    h.open(a);
    h.open(b);
    h.message(a, JSON.stringify({ type: "create", name: "Host" }));
    h.message(b, JSON.stringify({ type: "join", code: last(a, "welcome")!.code, name: "Guest" }));
    h.message(b, JSON.stringify({ type: "close" }));
    expect(last(b, "error")?.code).toBe("not-host");
    expect(h.roomCount).toBe(1);
    h.message(a, JSON.stringify({ type: "close" }));
    expect(last(a, "closed")?.reason).toBe("host-closed");
    expect(last(b, "closed")?.reason).toBe("host-closed");
    expect(h.roomCount).toBe(0);
    await settle();
  });

  it("solves a VS hint on the server and shows it to that player only", async () => {
    const { hub: h, setNow } = hub();
    const a = peer("a");
    h.open(a);
    h.message(a, JSON.stringify({ type: "create", name: "Solo" }));
    const b = peer("b");
    h.open(b);
    h.message(b, JSON.stringify({ type: "join", code: last(a, "welcome")!.code, name: "Guest" }));
    h.message(a, JSON.stringify({ type: "settings", settings: { ...DEFAULT_SETTINGS, bands: ["starter"] } }));
    h.message(a, JSON.stringify({ type: "start" }));
    setNow(10_000);
    h.tick();
    h.message(a, JSON.stringify({ type: "hint" }));
    await settle();
    await settle();
    const self = last(a, "room")?.room.self;
    expect(self?.hint?.move.vehicleId).toBeDefined();
    expect(last(a, "room")?.room.players[0]?.hintsLeft).toBe(2);
  });
});

describe("limits", () => {
  it("token bucket allows a burst, then refills over time", () => {
    const bucket = new TokenBucket(2, 1, 0);
    expect([bucket.take(0), bucket.take(0), bucket.take(0)]).toEqual([true, true, false]);
    expect(bucket.take(1_000)).toBe(true);
  });

  it("address counter caps and releases", () => {
    const counter = new AddressCounter(1);
    expect(counter.acquire("x")).toBe(true);
    expect(counter.acquire("x")).toBe(false);
    counter.release("x");
    expect(counter.acquire("x")).toBe(true);
  });
});
