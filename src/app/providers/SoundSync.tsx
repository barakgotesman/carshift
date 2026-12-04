import { useEffect } from "react";
import { useSettings } from "../../hooks/useSettings";
import { soundService } from "../../services/audio/sound-service";

/**
 * Keeps the sound service (effects and music) in step with Settings, unlocks audio on the first
 * user gesture (browsers refuse to play before one), and gives every button
 * and link a click sound. Renders nothing.
 *
 * @returns `null`.
 */
export function SoundSync() {
  const { settings } = useSettings();

  useEffect(() => {
    soundService.setMuted(!settings.soundEnabled);
    soundService.setVolume(settings.volume);
    soundService.setMusicEnabled(settings.musicEnabled);
    soundService.setMusicVolume(settings.musicVolume);
  }, [settings.soundEnabled, settings.volume, settings.musicEnabled, settings.musicVolume]);

  useEffect(() => {
    /**
     * Unlocks audio from the first real interaction, then plays a click for
     * buttons and links. The gameplay control deck is skipped: its keys have
     * their own sounds (slide, hint, invalid).
     *
     * @param event - The gesture that started the interaction.
     */
    const onGesture = (event: Event) => {
      void soundService.unlock();
      if (event.type !== "click") return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("button, a") && !target.closest(".deck")) soundService.play("ui-click");
    };
    // Capture phase so the unlock runs even if a handler stops propagation.
    const events = ["pointerdown", "keydown", "click"] as const;
    for (const name of events) document.addEventListener(name, onGesture, true);
    return () => {
      for (const name of events) document.removeEventListener(name, onGesture, true);
    };
  }, []);

  return null;
}
