// @vitest-environment node
/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  MIN_GAP_MS,
  SOUND_FILES,
  createSoundService,
  type SoundName,
  type SoundServiceDeps,
} from "../../src/services/audio/sound-service";

/** Minimal stand-in for the parts of Web Audio the service touches. */
function fakeContext(initial: AudioContextState = "suspended") {
  const starts: number[] = [];
  const masterGain = { value: 1 };
  const context = {
    state: initial,
    currentTime: 10,
    destination: {},
    resume: vi.fn(async () => {
      context.state = "running";
    }),
    close: vi.fn(async () => undefined),
    createGain: vi.fn(() => ({ gain: { value: 1 }, connect: vi.fn() })),
    createBufferSource: vi.fn(() => ({ buffer: null, connect: vi.fn(), start: (at: number) => starts.push(at) })),
    decodeAudioData: vi.fn(async () => ({}) as AudioBuffer),
  };
  // The first gain node created is the master; expose it for assertions.
  context.createGain.mockImplementationOnce(() => ({ gain: masterGain, connect: vi.fn() }));
  return { context: context as unknown as AudioContext, raw: context, starts, masterGain };
}

/**
 * Builds a service over a fake context and a controllable clock.
 *
 * @param overrides - Dependencies to replace.
 */
function setup(overrides: Partial<SoundServiceDeps> = {}) {
  const fake = fakeContext();
  let time = 1_000;
  const loadBytes = vi.fn<(url: string) => Promise<ArrayBuffer>>(async () => new ArrayBuffer(8));
  const service = createSoundService({
    createContext: () => fake.context,
    loadBytes,
    now: () => time,
    baseUrl: "/",
    ...overrides,
  });
  return { service, fake, loadBytes, advance: (ms: number) => (time += ms) };
}

/** Lets the lazy file loads finish. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("sound service", () => {
  it("stays silent until a user gesture unlocks audio", async () => {
    const { service, fake } = setup();
    service.play("ui-click");
    expect(fake.raw.createBufferSource).not.toHaveBeenCalled();
    await service.unlock();
    await flush();
    service.play("ui-click");
    expect(fake.starts).toHaveLength(1);
  });

  it("loads every sound file from the audio folder", async () => {
    const { service, loadBytes } = setup();
    await service.unlock();
    await flush();
    const urls = loadBytes.mock.calls.map(([url]) => url).sort();
    expect(urls).toEqual(Object.values(SOUND_FILES).map((file) => `/audio/${file}`).sort());
  });

  it("does not play while muted and resumes when unmuted", async () => {
    const { service, fake } = setup();
    await service.unlock();
    await flush();
    service.setMuted(true);
    service.play("hint");
    expect(fake.starts).toHaveLength(0);
    expect(fake.masterGain.value).toBe(0);
    service.setMuted(false);
    service.play("hint");
    expect(fake.starts).toHaveLength(1);
  });

  it("applies volume to the master gain, clamped and curved", async () => {
    const { service, fake } = setup();
    service.setVolume(0.5); // set before unlock: applied once audio starts
    await service.unlock();
    expect(fake.masterGain.value).toBeCloseTo(0.25);
    service.setVolume(7);
    expect(fake.masterGain.value).toBe(1);
    service.setVolume(Number.NaN);
    expect(fake.masterGain.value).toBe(0);
  });

  it("throttles rapid repeats of the same sound but not different ones", async () => {
    const { service, fake, advance } = setup();
    await service.unlock();
    await flush();
    service.play("vehicle-slide");
    service.play("vehicle-slide");
    service.play("hint");
    expect(fake.starts).toHaveLength(2);
    advance(MIN_GAP_MS["vehicle-slide"]);
    service.play("vehicle-slide");
    expect(fake.starts).toHaveLength(3);
  });

  it("schedules a delayed sound on the audio clock", async () => {
    const { service, fake } = setup();
    await service.unlock();
    await flush();
    service.play("vehicle-snap", { delay: 0.14 });
    expect(fake.starts[0]).toBeCloseTo(10.14);
  });

  it("skips sounds whose files are missing without throwing", async () => {
    const { service, fake } = setup({
      loadBytes: async () => {
        throw new Error("404");
      },
    });
    await service.unlock();
    await flush();
    expect(() => service.play("level-complete")).not.toThrow();
    expect(fake.starts).toHaveLength(0);
  });

  it("is a silent no-op when Web Audio is unavailable", async () => {
    const { service } = setup({ createContext: () => undefined });
    await expect(service.unlock()).resolves.toBeUndefined();
    expect(() => service.play("ui-click")).not.toThrow();
  });

  it("closes the context on dispose and ignores later calls", async () => {
    const { service, fake } = setup();
    await service.unlock();
    service.dispose();
    expect(fake.raw.close).toHaveBeenCalled();
    service.play("ui-click");
    await service.unlock();
    expect(fake.starts).toHaveLength(0);
  });
});

describe("generated sound assets", () => {
  const dir = join(__dirname, "..", "..", "public", "audio");
  const names = Object.keys(SOUND_FILES) as SoundName[];

  it("ships a valid, short, small WAV for every sound name", () => {
    expect(readdirSync(dir).filter((f) => f.endsWith(".wav")).sort()).toEqual(
      Object.values(SOUND_FILES).sort(),
    );
    for (const name of names) {
      const path = join(dir, SOUND_FILES[name]);
      const bytes = readFileSync(path);
      expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
      expect(bytes.toString("ascii", 8, 12)).toBe("WAVE");
      const channels = bytes.readUInt16LE(22);
      const rate = bytes.readUInt32LE(24);
      const bits = bytes.readUInt16LE(34);
      expect([channels, bits]).toEqual([1, 16]);
      const seconds = (bytes.length - 44) / (rate * channels * (bits / 8));
      expect(seconds).toBeGreaterThan(0.03);
      expect(seconds).toBeLessThan(1.5);
      // "Keep audio files small."
      expect(statSync(path).size).toBeLessThan(64 * 1024);
    }
  });

  it("keeps every sound quiet (peak well below full scale)", () => {
    for (const name of names) {
      const bytes = readFileSync(join(dir, SOUND_FILES[name]));
      let peak = 0;
      for (let i = 44; i + 1 < bytes.length; i += 2) peak = Math.max(peak, Math.abs(bytes.readInt16LE(i)));
      expect(peak / 32768).toBeLessThan(0.6);
      expect(peak / 32768).toBeGreaterThan(0.3);
    }
  });
});
