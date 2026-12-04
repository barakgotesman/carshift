# Sound generation

`generate_sounds.py` synthesises CarShift's sound effects and writes them to
`public/audio/` as small mono WAV files (22.05 kHz, 16-bit, a few KB each).

- **Offline only.** The app plays the committed files; players never need Python.
- **Original.** Every sound is built from sine tones, filtered noise and
  envelopes. No third-party samples are used.
- **Deterministic.** Noise uses a fixed seed, so re-running gives identical files.
- **Standard library only.** Python 3.9+; there is nothing to install
  (`requirements.txt` is intentionally empty of packages).

```
python tools/audio/generate_sounds.py            # writes public/audio/*.wav
python tools/audio/generate_sounds.py --out DIR  # write elsewhere
```

| File | Used for | Character |
| --- | --- | --- |
| `vehicle-slide.wav` | a committed move | soft low-mid swoosh, ~0.2 s |
| `vehicle-snap.wav` | the car settling into its cell | dull falling "tock", ~0.1 s |
| `move-invalid.wav` | a blocked move | two low, gentle pulses (not a buzzer) |
| `level-complete.wav` | solving a level | rising C-major arpeggio |
| `ui-click.wav` | buttons | tiny crisp blip |
| `hint.wav` | showing a hint | soft two-note chime |

Peak level is capped at 0.55 and the app applies the player's volume on top, so
sounds stay quiet by default. The names match `SoundName` in
`src/services/audio/sound-service.ts`; if you add a sound, add it in both places.

## Background music

`generate_music.py` composes the looping soundtrack and writes
`public/audio/music-loop.wav` (24 s, mono, 22.05 kHz, 16-bit, about 1 MB).

```
python tools/audio/generate_music.py             # writes public/audio/music-loop.wav
python tools/audio/generate_music.py --out FILE  # write elsewhere
```

- **Original and deterministic.** A soft pad, bass, a plucked arpeggio and a sparse bell
  melody over a calm C - Am - F - G progression at 80 BPM, built from sine tones in code.
  No randomness and no samples, so re-running gives an identical file.
- **Seamless loop.** Every note is written into a circular buffer, so tails that ring past
  the end wrap into the start. The file is kept as WAV on purpose: MP3/OGG encoders add
  silent padding that would put a gap in the loop.
- **Quiet.** Peak is capped at 0.40, below the effects. In the app it plays through its
  own volume (Settings, "Music volume") on top of the master volume, and the master
  "Sound effects" switch mutes it too.
- To change the mood, edit `BPM`, `CHORDS`, `MELODY` and the level constants at the top of
  the script, run it, and listen. Keep the loop length a whole number of bars.
