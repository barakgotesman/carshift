// @vitest-environment node
/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  MIN_GAP_MS,
  MUSIC_FILE,
  MUSIC_MOODS,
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
    createBufferSource: vi.fn(() => ({
      buffer: null,
      playbackRate: { value: 1 },
      connect: vi.fn(),
      start: (at: number) => starts.push(at),
    })),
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

  it("applies a clamped playback rate and tolerates a source without one", async () => {
    const { service, fake } = setup();
    await service.unlock();
    await flush();
    const rates: number[] = [];
    fake.raw.createBufferSource.mockImplementation(() => ({
      buffer: null,
      playbackRate: {
        set value(next: number) {
          rates.push(next);
        },
      },
      connect: vi.fn(),
      start: vi.fn(),
    }) as never);
    service.play("vehicle-slide", { rate: 0.95 });
    service.play("ui-click", { rate: 9 });
    expect(rates).toEqual([0.95, 2]);
    // A source with no playbackRate (an odd browser or a fake) still plays without throwing.
    fake.raw.createBufferSource.mockImplementation(() => ({ buffer: null, connect: vi.fn(), start: vi.fn() }) as never);
    expect(() => service.play("hint", { rate: 1.1 })).not.toThrow();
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
      [...Object.values(SOUND_FILES), MUSIC_FILE].sort(),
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

/**
 * Returns a value that the test expects to exist, failing clearly if it does not.
 *
 * @param value - An array element or lookup result.
 * @returns The same value, narrowed to non-undefined.
 */
function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("expected a value but found undefined");
  return value;
}

describe("background music", () => {
  /** A fake context that records every looping source and gain node it creates. */
  function musicSetup() {
    const sources: { loop: boolean; started: boolean; stopped: boolean }[] = [];
    const gains: { gain: { value: number } }[] = [];
    const context = {
      state: "suspended" as AudioContextState,
      currentTime: 0,
      destination: {},
      resume: vi.fn(async () => {
        context.state = "running";
      }),
      close: vi.fn(async () => undefined),
      createGain: vi.fn(() => {
        const node = { gain: { value: 1 }, connect: vi.fn() };
        gains.push(node);
        return node;
      }),
      createBufferSource: vi.fn(() => {
        const source = {
          buffer: null as unknown,
          loop: false,
          started: false,
          stopped: false,
          connect: vi.fn(),
          start() {
            source.started = true;
          },
          stop() {
            source.stopped = true;
          },
        };
        sources.push(source);
        return source;
      }),
      decodeAudioData: vi.fn(async () => ({}) as AudioBuffer),
    };
    const loadBytes = vi.fn<(url: string) => Promise<ArrayBuffer>>(async () => new ArrayBuffer(8));
    const service = createSoundService({
      createContext: () => context as unknown as AudioContext,
      loadBytes,
      now: () => 0,
      baseUrl: "/",
    });
    return { service, context, sources, gains, loadBytes };
  }

  it("plays nothing until audio is unlocked, then starts a looping track", async () => {
    const { service, sources } = musicSetup();
    service.setMusicEnabled(true);
    await flush();
    expect(sources).toHaveLength(0);
    await service.unlock();
    await flush();
    expect(sources).toHaveLength(1);
    expect(must(sources[0])).toMatchObject({ loop: true, started: true });
  });

  it("does not load or play the music while it is switched off", async () => {
    const { service, sources, loadBytes } = musicSetup();
    await service.unlock();
    await flush();
    expect(sources).toHaveLength(0);
    expect(loadBytes.mock.calls.map(([url]) => url)).not.toContain(`/audio/${MUSIC_FILE}`);
  });

  it("stops when switched off and starts again when switched back on", async () => {
    const { service, sources } = musicSetup();
    await service.unlock();
    service.setMusicEnabled(true);
    await flush();
    service.setMusicEnabled(false);
    expect(must(sources[0]).stopped).toBe(true);
    service.setMusicEnabled(true);
    await flush();
    expect(sources).toHaveLength(2);
    expect(must(sources[1]).started).toBe(true);
  });

  it("does not start a second copy while the music is already playing", async () => {
    const { service, sources } = musicSetup();
    await service.unlock();
    service.setMusicEnabled(true);
    service.setMusicEnabled(true);
    await flush();
    expect(sources).toHaveLength(1);
  });

  it("applies the music volume live, clamped and curved", async () => {
    const { service, gains } = musicSetup();
    service.setMusicVolume(0.5);
    await service.unlock();
    service.setMusicEnabled(true);
    await flush();
    // gains[0] is the master; the music gain node is created last.
    const musicGain = must(gains[gains.length - 1]);
    expect(musicGain.gain.value).toBeCloseTo(0.25);
    service.setMusicVolume(1);
    expect(musicGain.gain.value).toBe(1);
    service.setMusicVolume(Number.NaN);
    expect(musicGain.gain.value).toBe(0);
  });

  it("stays silent, without throwing, when the music file is missing", async () => {
    const { service, sources } = musicSetup();
    const missing = createSoundService({
      createContext: () => undefined,
      loadBytes: async () => {
        throw new Error("404");
      },
      now: () => 0,
      baseUrl: "/",
    });
    missing.setMusicEnabled(true);
    await expect(missing.unlock()).resolves.toBeUndefined();
    expect(sources).toHaveLength(0);
    expect(service).toBeDefined();
  });

  it("stops the music on dispose", async () => {
    const { service, sources } = musicSetup();
    await service.unlock();
    service.setMusicEnabled(true);
    await flush();
    service.dispose();
    expect(must(sources[0]).stopped).toBe(true);
  });

  /** Music context whose loop has a filter and a ramped playback rate, to watch the mood. */
  function moodSetup() {
    const ramps: { target: string; value: number; at: number }[] = [];
    const param = (name: string, initial: number) => ({
      value: initial,
      cancelScheduledValues: vi.fn(),
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn((value: number, at: number) => ramps.push({ target: name, value, at })),
    });
    const filter = { type: "", frequency: param("cutoff", 12000), connect: vi.fn() };
    const context = {
      state: "suspended" as AudioContextState,
      currentTime: 5,
      destination: {},
      resume: vi.fn(async () => {
        context.state = "running";
      }),
      close: vi.fn(async () => undefined),
      createGain: vi.fn(() => ({ gain: { value: 1 }, connect: vi.fn() })),
      createBiquadFilter: vi.fn(() => filter),
      createBufferSource: vi.fn(() => ({
        buffer: null as unknown,
        loop: false,
        playbackRate: param("rate", 1),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      })),
      decodeAudioData: vi.fn(async () => ({}) as AudioBuffer),
    };
    const service = createSoundService({
      createContext: () => context as unknown as AudioContext,
      loadBytes: async () => new ArrayBuffer(8),
      now: () => 0,
      baseUrl: "/",
    });
    return { service, context, filter, ramps };
  }

  it("glides the music filter and speed to the new difficulty mood", async () => {
    const { service, filter, ramps } = moodSetup();
    service.setMusicEnabled(true);
    await service.unlock();
    await flush();
    expect(filter.type).toBe("lowpass");
    ramps.length = 0;
    service.setMusicMood("starter");
    // Softer and slower for the calmest band, reached over about a second rather than instantly.
    expect(ramps).toEqual([
      { target: "cutoff", value: MUSIC_MOODS.starter.cutoff, at: 5 + 1.2 },
      { target: "rate", value: MUSIC_MOODS.starter.rate, at: 5 + 1.2 },
    ]);
  });

  it("starts the music already in the mood chosen before it began", async () => {
    const { service, filter } = moodSetup();
    service.setMusicMood("challenge");
    service.setMusicEnabled(true);
    await service.unlock();
    await flush();
    expect(filter.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(MUSIC_MOODS.challenge.cutoff, 5);
  });

  it("still plays the music, without colour, when the filter cannot be built", async () => {
    const { service, context } = moodSetup();
    context.createBiquadFilter.mockImplementation(() => {
      throw new Error("no filter");
    });
    service.setMusicEnabled(true);
    await service.unlock();
    await flush();
    expect(context.createBufferSource).toHaveBeenCalledTimes(1);
    expect(() => service.setMusicMood("hard")).not.toThrow();
  });

  it("ships a quiet, seamless, mono 16-bit loop that is not tiny or huge", () => {
    const path = join(__dirname, "..", "..", "public", "audio", MUSIC_FILE);
    const bytes = readFileSync(path);
    expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
    expect(bytes.toString("ascii", 8, 12)).toBe("WAVE");
    const channels = bytes.readUInt16LE(22);
    const rate = bytes.readUInt32LE(24);
    const bits = bytes.readUInt16LE(34);
    expect([channels, bits]).toEqual([1, 16]);
    const seconds = (bytes.length - 44) / (rate * channels * (bits / 8));
    expect(seconds).toBeGreaterThan(15);
    expect(seconds).toBeLessThan(60);
    // "Keep audio files small."
    expect(statSync(path).size).toBeLessThan(2 * 1024 * 1024);
    let peak = 0;
    for (let i = 44; i + 1 < bytes.length; i += 2) peak = Math.max(peak, Math.abs(bytes.readInt16LE(i)));
    // Quieter than the effects (which peak near 0.55): it must stay underneath them.
    expect(peak / 32768).toBeLessThan(0.5);
    expect(peak / 32768).toBeGreaterThan(0.2);
    // The loop is rendered on a circle, so the last sample must flow into the first
    // without a jump (a jump would be an audible click every 24 seconds).
    const first = bytes.readInt16LE(44);
    const last = bytes.readInt16LE(bytes.length - 2);
    expect(Math.abs(first - last) / 32768).toBeLessThan(0.05);
  });
});
