import { soundService, type MusicMood, type PlayOptions, type SoundName } from "../services/audio/sound-service";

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

/**
 * Colours the background music for a difficulty band (or `default` away from a level).
 * Changes glide in, and nothing happens when music is off or audio is locked.
 *
 * @param mood - Difficulty band, or `default`.
 */
export function setMusicMood(mood: MusicMood): void {
  soundService.setMusicMood(mood);
}
