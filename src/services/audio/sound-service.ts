import type { Difficulty } from "../../game/engine/types";

/** Names of every sound effect; each maps to a file in `public/audio/`. */
export type SoundName =
  | "vehicle-slide"
  | "vehicle-snap"
  | "move-invalid"
  | "level-complete"
  | "ui-click"
  | "hint";

/**
 * Which feel the background music takes on: one of the difficulty bands, or `default`
 * on screens that are not a level.
 */
export type MusicMood = Difficulty | "default";

/** Options for one {@link SoundService.play} call. */
export interface PlayOptions {
  /** Extra gain for this play only, 0 to 1 (multiplies the master volume). */
  volume?: number;
  /** Seconds to wait before the sound starts (scheduled on the audio clock, not a timer). */
  delay?: number;
  /** Playback speed, 1 = as recorded; pitch and length change together. Clamped to 0.5-2. */
  rate?: number;
}

/**
 * How each mood colours the music: a low-pass cut-off in Hz (lower is softer) and a playback
 * speed. Calm bands sound softer and slower; harder bands brighter and quicker.
 */
export const MUSIC_MOODS: Record<MusicMood, { cutoff: number; rate: number }> = {
  starter: { cutoff: 1800, rate: 0.96 },
  easy: { cutoff: 2600, rate: 0.98 },
  medium: { cutoff: 4000, rate: 1 },
  hard: { cutoff: 7000, rate: 1.02 },
  expert: { cutoff: 12000, rate: 1.04 },
  challenge: { cutoff: 20000, rate: 1.06 },
  default: { cutoff: 12000, rate: 1.04 },
};

/** Seconds a change of mood takes, so a new band glides in instead of jumping. */
const MOOD_RAMP_SECONDS = 1.2;

/** Centralised, optional, non-blocking sound playback. */
export interface SoundService {
  /** Creates/resumes the audio context. Must be called from a user gesture. */
  unlock(): Promise<void>;
  /** Plays a sound; silently does nothing if audio is locked, muted or missing. */
  play(name: SoundName, options?: PlayOptions): void;
  /** Mutes or unmutes everything (effects and music) without losing the volume. */
  setMuted(muted: boolean): void;
  /**
   * Turns the looping background music on or off. It starts once audio is unlocked
   * and the track has loaded; before that, or if the file is missing, it stays silent.
   */
  setMusicEnabled(enabled: boolean): void;
  /** Sets the music volume from 0 to 1, on top of the master volume. */
  setMusicVolume(volume: number): void;
  /** Colours the music for a difficulty band (or `default`); changes glide over about a second. */
  setMusicMood(mood: MusicMood): void;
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

/** File name of the background music loop under `<baseUrl>audio/`. */
export const MUSIC_FILE = "music-loop.wav";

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
  let musicEnabled = false;
  /** Decoded music loop; `null` marks a file that failed so we do not retry forever. */
  let musicBuffer: AudioBuffer | null | undefined;
  let musicLoading: Promise<void> | undefined;
  let musicSource: AudioBufferSourceNode | undefined;
  /** Gain node of the playing loop, kept so the volume slider can change it live. */
  let musicGain: GainNode | undefined;
  let musicVolume = 0.5;
  let musicMood: MusicMood = "default";
  /** Low-pass filter of the playing loop, kept so a mood change can ramp it live. */
  let musicFilter: BiquadFilterNode | undefined;

  /**
   * Moves the playing music toward the current mood: the cut-off and the speed ramp
   * smoothly. Does nothing when no loop is playing (the mood is applied when it starts).
   *
   * @param immediate - Jump straight there instead of gliding (used when the loop starts).
   */
  const applyMood = (immediate = false): void => {
    const target = MUSIC_MOODS[musicMood];
    const source = musicSource;
    if (!context || !source) return;
    try {
      const end = context.currentTime + (immediate ? 0 : MOOD_RAMP_SECONDS);
      if (musicFilter) {
        musicFilter.frequency.cancelScheduledValues(context.currentTime);
        musicFilter.frequency.setValueAtTime(musicFilter.frequency.value, context.currentTime);
        musicFilter.frequency.linearRampToValueAtTime(target.cutoff, end);
      }
      if (source.playbackRate) {
        source.playbackRate.cancelScheduledValues(context.currentTime);
        source.playbackRate.setValueAtTime(source.playbackRate.value, context.currentTime);
        source.playbackRate.linearRampToValueAtTime(target.rate, end);
      }
    } catch {
      // The mood is only colour: a failure here must never touch gameplay or the music itself.
    }
  };

  /**
   * Computes the master gain. Squaring the slider makes it track perceived
   * loudness, so the lower half of the slider is usefully quiet.
   *
   * @returns Gain from 0 to 1.
   */
  const masterGain = (): number => (muted ? 0 : volume * volume);

  /**
   * Computes the music gain. Squared like the master volume so the slider tracks
   * perceived loudness; the music sits under the effects at the default setting.
   *
   * @returns Gain from 0 to 1.
   */
  const musicGainValue = (): number => musicVolume * musicVolume;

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

  /**
   * Loads and decodes the music loop once. A missing or broken file is recorded as
   * `null`, so the game simply plays without music.
   *
   * @returns A promise that always resolves.
   */
  const loadMusic = (): Promise<void> => {
    if (musicLoading) return musicLoading;
    musicLoading = (async () => {
      try {
        const bytes = await deps.loadBytes(`${deps.baseUrl}audio/${MUSIC_FILE}`);
        if (!context || disposed) return;
        musicBuffer = await context.decodeAudioData(bytes);
      } catch {
        musicBuffer = null;
      }
    })();
    return musicLoading;
  };

  /** Stops the music loop if it is playing. Safe to call at any time. */
  const stopMusic = (): void => {
    const source = musicSource;
    musicSource = undefined;
    musicGain = undefined;
    musicFilter = undefined;
    try {
      source?.stop();
    } catch {
      // Already stopped: nothing to do.
    }
  };

  /**
   * Starts the looping music when everything is ready: audio unlocked and running, the
   * setting on, and the track decoded. Does nothing if it is already playing.
   */
  const startMusic = async (): Promise<void> => {
    if (disposed || !musicEnabled || musicSource || !context || !master) return;
    if (context.state !== "running") return;
    await loadMusic();
    // The player may have switched music off, or the service closed, while it loaded.
    if (disposed || !musicEnabled || musicSource || !context || !master || !musicBuffer) return;
    try {
      const source = context.createBufferSource();
      source.buffer = musicBuffer;
      // The file is written as a seamless loop, so the browser can repeat it forever.
      source.loop = true;
      const gain = context.createGain();
      gain.gain.value = musicGainValue();
      // A low-pass filter colours the track per difficulty. If it cannot be built, the music
      // still plays, just without the colouring.
      let filter: BiquadFilterNode | undefined;
      try {
        filter = context.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = MUSIC_MOODS[musicMood].cutoff;
        source.connect(filter);
        filter.connect(gain);
      } catch {
        filter = undefined;
        source.connect(gain);
      }
      gain.connect(master);
      source.start();
      musicSource = source;
      musicGain = gain;
      musicFilter = filter;
      applyMood(true);
    } catch {
      // Music failing must never affect gameplay.
    }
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
      void startMusic();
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
        // Optional speed change (a little variation per play). Skipped where the node has no rate.
        if (options.rate !== undefined && Number.isFinite(options.rate) && source.playbackRate) {
          source.playbackRate.value = Math.max(0.5, Math.min(2, options.rate));
        }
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

    setMusicEnabled(next) {
      musicEnabled = next;
      if (next) void startMusic();
      else stopMusic();
    },

    setMusicVolume(next) {
      musicVolume = Math.max(0, Math.min(1, Number.isFinite(next) ? next : 0));
      if (musicGain) musicGain.gain.value = musicGainValue();
    },

    setMusicMood(next) {
      if (musicMood === next) return;
      musicMood = next;
      applyMood();
    },

    setVolume(next) {
      volume = Math.max(0, Math.min(1, Number.isFinite(next) ? next : 0));
      applyGain();
    },

    dispose() {
      disposed = true;
      stopMusic();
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
