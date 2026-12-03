/** Names of every sound effect; each maps to a file in `public/audio/`. */
export type SoundName =
  | "vehicle-slide"
  | "vehicle-snap"
  | "move-invalid"
  | "level-complete"
  | "ui-click"
  | "hint";

/** Options for one {@link SoundService.play} call. */
export interface PlayOptions {
  /** Extra gain for this play only, 0 to 1 (multiplies the master volume). */
  volume?: number;
  /** Seconds to wait before the sound starts (scheduled on the audio clock, not a timer). */
  delay?: number;
}

/** Centralised, optional, non-blocking sound playback. */
export interface SoundService {
  /** Creates/resumes the audio context. Must be called from a user gesture. */
  unlock(): Promise<void>;
  /** Plays a sound; silently does nothing if audio is locked, muted or missing. */
  play(name: SoundName, options?: PlayOptions): void;
  /** Mutes or unmutes everything without losing the volume. */
  setMuted(muted: boolean): void;
  /** Sets the master volume from 0 to 1. */
  setVolume(volume: number): void;
  /** Releases the audio context and decoded buffers. */
  dispose(): void;
}

/** Things the service needs from the browser, replaceable in tests. */
export interface SoundServiceDeps {
  /** Creates the audio context, or returns `undefined` when Web Audio is unavailable. */
  createContext(): AudioContext | undefined;
  /** Downloads one audio file's bytes. */
  loadBytes(url: string): Promise<ArrayBuffer>;
  /** Milliseconds clock used for throttling. */
  now(): number;
  /** Base URL that audio files are served from, ending in a slash. */
  baseUrl: string;
}

/** File name for each sound under `<baseUrl>audio/`. */
export const SOUND_FILES: Record<SoundName, string> = {
  "vehicle-slide": "vehicle-slide.wav",
  "vehicle-snap": "vehicle-snap.wav",
  "move-invalid": "move-invalid.wav",
  "level-complete": "level-complete.wav",
  "ui-click": "ui-click.wav",
  hint: "hint.wav",
};

/**
 * Minimum gap in milliseconds between two plays of the same sound. Repeated
 * slides (holding an arrow key) would otherwise stack into a harsh buzz.
 */
export const MIN_GAP_MS: Record<SoundName, number> = {
  "vehicle-slide": 90,
  "vehicle-snap": 60,
  "move-invalid": 200,
  "level-complete": 500,
  "ui-click": 40,
  hint: 300,
};

/**
 * Builds a sound service. Web Audio starts only on `unlock()` (browsers block
 * audio before a user gesture), files load lazily, and every failure path ends
 * in silence: sound is never required to play or understand the game.
 *
 * @param deps - Browser access, injectable for tests.
 * @returns A new service.
 */
export function createSoundService(deps: SoundServiceDeps): SoundService {
  let context: AudioContext | undefined;
  let master: GainNode | undefined;
  let muted = false;
  let volume = 0.5;
  let disposed = false;
  /** Decoded sounds; `null` marks a file that failed so we do not retry forever. */
  const buffers = new Map<SoundName, AudioBuffer | null>();
  const loading = new Map<SoundName, Promise<void>>();
  const lastPlayed = new Map<SoundName, number>();

  /**
   * Computes the master gain. Squaring the slider makes it track perceived
   * loudness, so the lower half of the slider is usefully quiet.
   *
   * @returns Gain from 0 to 1.
   */
  const masterGain = (): number => (muted ? 0 : volume * volume);

  /** Pushes the current mute/volume to the live gain node, if any. */
  const applyGain = (): void => {
    if (master) master.gain.value = masterGain();
  };

  /**
   * Loads and decodes one sound once. A missing or broken file is recorded as
   * `null`, so the sound is simply skipped.
   *
   * @param name - Sound to load.
   * @returns A promise that always resolves.
   */
  const load = (name: SoundName): Promise<void> => {
    const existing = loading.get(name);
    if (existing) return existing;
    const task = (async () => {
      try {
        const bytes = await deps.loadBytes(`${deps.baseUrl}audio/${SOUND_FILES[name]}`);
        if (!context || disposed) return;
        buffers.set(name, await context.decodeAudioData(bytes));
      } catch {
        buffers.set(name, null);
      }
    })();
    loading.set(name, task);
    return task;
  };

  return {
    async unlock() {
      if (disposed) return;
      try {
        if (!context) {
          context = deps.createContext();
          if (!context) return;
          master = context.createGain();
          master.connect(context.destination);
          applyGain();
        }
        if (context.state === "suspended") await context.resume();
      } catch {
        // Audio cannot start here (blocked or unsupported): stay silent.
        return;
      }
      // Fetch everything now so the first move already has its sound ready.
      for (const name of Object.keys(SOUND_FILES) as SoundName[]) void load(name);
    },

    play(name, options = {}) {
      if (disposed || muted || !context || !master || context.state !== "running") return;
      const buffer = buffers.get(name);
      if (!buffer) {
        // Not loaded yet (or never will be): skip this one rather than delay it.
        if (buffer === undefined) void load(name);
        return;
      }
      const now = deps.now();
      const previous = lastPlayed.get(name);
      if (previous !== undefined && now - previous < MIN_GAP_MS[name]) return;
      lastPlayed.set(name, now);
      try {
        const source = context.createBufferSource();
        source.buffer = buffer;
        const gain = context.createGain();
        gain.gain.value = Math.max(0, Math.min(1, options.volume ?? 1));
        source.connect(gain);
        gain.connect(master);
        source.start(context.currentTime + Math.max(0, options.delay ?? 0));
      } catch {
        // A failed play must never affect gameplay.
      }
    },

    setMuted(next) {
      muted = next;
      applyGain();
    },

    setVolume(next) {
      volume = Math.max(0, Math.min(1, Number.isFinite(next) ? next : 0));
      applyGain();
    },

    dispose() {
      disposed = true;
      buffers.clear();
      loading.clear();
      void context?.close().catch(() => undefined);
      context = undefined;
      master = undefined;
    },
  };
}

/**
 * Creates the browser-backed service used by the app.
 *
 * @returns A service wired to `AudioContext` and `fetch`.
 */
export function createBrowserSoundService(): SoundService {
  return createSoundService({
    createContext: () => {
      const Ctor =
        typeof window === "undefined"
          ? undefined
          : (window.AudioContext ??
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
      return Ctor ? new Ctor() : undefined;
    },
    loadBytes: async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Audio file not found: ${url}`);
      return response.arrayBuffer();
    },
    now: () => performance.now(),
    baseUrl: import.meta.env.BASE_URL,
  });
}

/** The single shared service. Components reach it through `useSound`. */
export const soundService: SoundService = createBrowserSoundService();
