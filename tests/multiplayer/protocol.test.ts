// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  MAX_MESSAGE_BYTES,
  cleanName,
  parseClientMessage,
  parseServerMessage,
} from "../../src/game/multiplayer/protocol";

describe("protocol", () => {
  it("accepts known client messages", () => {
    expect(parseClientMessage(JSON.stringify({ type: "join", code: "ABCDEF", name: "Dana" }))).toEqual({
      type: "join",
      code: "ABCDEF",
      name: "Dana",
    });
    expect(parseClientMessage(JSON.stringify({ type: "settings", settings: DEFAULT_SETTINGS }))?.type).toBe("settings");
  });

  it("rejects junk, unknown types, bad codes and oversized frames", () => {
    expect(parseClientMessage("not json")).toBeUndefined();
    expect(parseClientMessage(JSON.stringify({ type: "explode" }))).toBeUndefined();
    // 0, O, 1, I and L are not in the room-code alphabet.
    expect(parseClientMessage(JSON.stringify({ type: "join", code: "ABCDE0", name: "x" }))).toBeUndefined();
    expect(parseClientMessage(JSON.stringify({ type: "settings", settings: { ...DEFAULT_SETTINGS, timeLimitMin: 7 } }))).toBeUndefined();
    expect(parseClientMessage(JSON.stringify({ type: "join", code: "ABCDEF", name: "x".repeat(MAX_MESSAGE_BYTES) }))).toBeUndefined();
  });

  it("drops server messages that do not match", () => {
    expect(parseServerMessage(JSON.stringify({ type: "pong" }))).toEqual({ type: "pong" });
    expect(parseServerMessage(JSON.stringify({ type: "room", room: { code: 1 } }))).toBeUndefined();
  });

  it("cleans nicknames", () => {
    expect(cleanName("  Dana\n\t Cohen  ")).toBe("Dana Cohen");
    expect(cleanName("‏‮")).toBe("");
    expect([...cleanName("😀".repeat(30))]).toHaveLength(16);
  });
});
