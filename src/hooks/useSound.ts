import { soundService, type PlayOptions, type SoundName } from "../services/audio/sound-service";

/**
 * Plays a sound effect through the shared sound service. Playback honours the
 * Settings sound toggle and volume, and does nothing before the first user
 * gesture or when audio is unavailable.
 *
 * @param name - Sound to play.
 * @param options - Per-play volume or delay.
 */
export function playSound(name: SoundName, options?: PlayOptions): void {
  soundService.play(name, options);
}
