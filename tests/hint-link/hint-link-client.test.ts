// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { fetchHintLinkToken, giveHint, hintLinkUrl, type Fetcher } from "../../src/services/cloud/hint-link-client";

const TOKEN = "abcdefghijklmnopqrstuv";

/** A fetcher that answers with a fixed status and JSON body. */
const reply = (status: number, body: unknown): Fetcher => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("giveHint", () => {
  it("returns what the server says, and sends the token in the body", async () => {
    const fetcher = reply(200, { result: "sent" });
    expect(await giveHint(TOKEN, undefined, fetcher)).toBe("sent");
    const [url, init] = (fetcher as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/hint-gift");
    expect(JSON.parse(init.body as string)).toEqual({ token: TOKEN });
    expect((init.headers as Record<string, string>).authorization).toBeUndefined();
  });

  it("sends the visitor's sign-in token when there is one", async () => {
    const fetcher = reply(200, { result: "own-link" });
    expect(await giveHint(TOKEN, "id-token-123", fetcher)).toBe("own-link");
    const init = (fetcher as ReturnType<typeof vi.fn>).mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer id-token-123");
  });

  it.each(["already-helped", "limit-reached"] as const)("passes on %s", async (result) => {
    expect(await giveHint(TOKEN, undefined, reply(200, { result }))).toBe(result);
  });

  it("maps 404 and 429 to their own results", async () => {
    expect(await giveHint(TOKEN, undefined, reply(404, { error: "invalid-link" }))).toBe("invalid-link");
    expect(await giveHint(TOKEN, undefined, reply(429, { error: "rate-limited" }))).toBe("rate-limited");
  });

  it("fails safely on server errors, odd replies and network errors", async () => {
    expect(await giveHint(TOKEN, undefined, reply(500, { error: "server-error" }))).toBe("failed");
    expect(await giveHint(TOKEN, undefined, reply(200, { result: "<script>alert(1)</script>" }))).toBe("failed");
    expect(await giveHint(TOKEN, undefined, reply(200, "nope"))).toBe("failed");
    expect(await giveHint(TOKEN, undefined, vi.fn(async () => Promise.reject(new Error("offline"))))).toBe("failed");
  });
});

describe("fetchHintLinkToken", () => {
  it("returns a well-formed token and asks for a new one on rotate", async () => {
    const fetcher = reply(200, { token: TOKEN });
    expect(await fetchHintLinkToken("id", true, fetcher)).toBe(TOKEN);
    const init = (fetcher as ReturnType<typeof vi.fn>).mock.calls[0]![1] as RequestInit;
    expect(JSON.parse(init.body as string)).toEqual({ rotate: true });
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer id");
  });

  it("rejects refusals and tokens of the wrong shape", async () => {
    expect(await fetchHintLinkToken("id", false, reply(401, { error: "sign-in-required" }))).toBeUndefined();
    expect(await fetchHintLinkToken("id", false, reply(200, { token: "../x" }))).toBeUndefined();
    expect(await fetchHintLinkToken("id", false, vi.fn(async () => Promise.reject(new Error("offline"))))).toBeUndefined();
  });
});

describe("hintLinkUrl", () => {
  it("uses the hash route so the token never reaches a server log", () => {
    expect(hintLinkUrl({ origin: "https://carshift-roan.vercel.app", pathname: "/" }, TOKEN)).toBe(
      `https://carshift-roan.vercel.app/#/help/${TOKEN}`,
    );
  });
});
