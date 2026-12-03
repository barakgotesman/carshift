#!/usr/bin/env python3
"""Generates CarShift's original sound effects as small mono WAV files.

Offline asset tool only: the app plays the prebuilt files in `public/audio/`
and never needs Python. Standard library only, so there is nothing to install.

Every sound is synthesised from scratch (sine tones, filtered noise and
envelopes), so no third-party samples are involved. Output is deterministic:
noise comes from a fixed-seed generator, so re-running produces identical files.

Usage:
    python tools/audio/generate_sounds.py            # writes public/audio/*.wav
    python tools/audio/generate_sounds.py --out DIR  # write somewhere else
"""

from __future__ import annotations

import argparse
import math
import random
import struct
import wave
from pathlib import Path

# 22.05 kHz mono 16-bit keeps each file to a few KB; these are short UI sounds.
SAMPLE_RATE = 22_050
# Peak level of every file before the app's volume control. Quiet by design:
# the sounds must never startle, and the default volume lowers them further.
PEAK = 0.55
# Fixed seed so noise-based sounds are identical on every run.
NOISE_SEED = 20240501

TAU = 2.0 * math.pi


def n_samples(seconds: float) -> int:
    """Returns the sample count for a duration."""
    return int(round(seconds * SAMPLE_RATE))


def envelope(i: int, total: int, attack: float, release: float) -> float:
    """Linear attack/release gain for sample `i` of `total`.

    Short ramps at both ends stop clicks: a waveform that starts or stops
    abruptly at a non-zero value produces an audible pop.
    """
    t = i / SAMPLE_RATE
    end = total / SAMPLE_RATE
    gain = 1.0
    if attack > 0:
        gain = min(gain, t / attack)
    if release > 0:
        gain = min(gain, (end - t) / release)
    return max(0.0, min(1.0, gain))


def tone(freq: float, seconds: float, decay: float, attack: float = 0.004, release: float = 0.01,
         start_freq: float | None = None) -> list[float]:
    """A sine tone with an exponential decay.

    `decay` is the time constant in seconds (smaller = shorter ring).
    `start_freq`, if given, glides to `freq` so the pitch can fall or rise.
    """
    total = n_samples(seconds)
    out: list[float] = []
    phase = 0.0
    for i in range(total):
        t = i / SAMPLE_RATE
        # Exponential glide from start_freq to freq over the whole tone.
        f = freq if start_freq is None else freq + (start_freq - freq) * math.exp(-t / (seconds / 4))
        phase += TAU * f / SAMPLE_RATE
        amp = math.exp(-t / decay) * envelope(i, total, attack, release)
        out.append(math.sin(phase) * amp)
    return out


def noise_sweep(seconds: float, low_cut: float, high_cut: float, rng: random.Random) -> list[float]:
    """Filtered noise whose brightness rises then falls, like a soft swoosh.

    A one-pole low-pass is swept from `low_cut` up to `high_cut` and back; the
    sweep shape and a raised-sine volume curve make a smooth "whoosh" with no
    harsh edges.
    """
    total = n_samples(seconds)
    out: list[float] = []
    state = 0.0
    for i in range(total):
        pos = i / max(1, total - 1)
        # Triangle-ish sweep: 0 -> 1 -> 0 across the sound.
        sweep = math.sin(math.pi * pos)
        cutoff = low_cut + (high_cut - low_cut) * sweep
        # One-pole low-pass coefficient from the cutoff frequency.
        alpha = 1.0 - math.exp(-TAU * cutoff / SAMPLE_RATE)
        state += alpha * (rng.uniform(-1.0, 1.0) - state)
        out.append(state * sweep)
    return out


def mix(*parts: list[float]) -> list[float]:
    """Sums sounds sample by sample, padding shorter ones with silence."""
    length = max(len(p) for p in parts)
    return [sum(p[i] for p in parts if i < len(p)) for i in range(length)]


def delay(samples: list[float], seconds: float) -> list[float]:
    """Prepends silence so a sound starts `seconds` later."""
    return [0.0] * n_samples(seconds) + samples


def scale(samples: list[float], gain: float) -> list[float]:
    """Multiplies every sample by `gain`."""
    return [s * gain for s in samples]


def normalise(samples: list[float]) -> list[float]:
    """Scales a sound so its loudest sample is exactly PEAK."""
    top = max((abs(s) for s in samples), default=0.0)
    return samples if top == 0 else [s * (PEAK / top) for s in samples]


def write_wav(path: Path, samples: list[float]) -> None:
    """Writes mono 16-bit PCM."""
    frames = b"".join(struct.pack("<h", int(max(-1.0, min(1.0, s)) * 32767)) for s in samples)
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SAMPLE_RATE)
        wav.writeframes(frames)


def build_sounds() -> dict[str, list[float]]:
    """Designs every sound. Names match `SoundName` in the app."""
    rng = random.Random(NOISE_SEED)

    # A soft rubbery swoosh: a car gliding along its lane. ~0.2 s, mostly low-mid noise.
    vehicle_slide = noise_sweep(0.2, low_cut=300, high_cut=1400, rng=rng)

    # A dull wooden "tock" as the car settles into its cell: a quick falling
    # low tone plus a very short noise tick for the click.
    snap_click = [s * math.exp(-i / (SAMPLE_RATE * 0.006))
                  for i, s in enumerate(rng.uniform(-1, 1) for _ in range(n_samples(0.03)))]
    vehicle_snap = mix(tone(150, 0.11, decay=0.03, start_freq=260), scale(snap_click, 0.25))

    # Blocked move: a low, gentle, short "mm-mm" (not a buzzer). Two soft
    # descending pulses, kept low so it informs without scolding.
    move_invalid = mix(
        tone(170, 0.09, decay=0.05, start_freq=210),
        delay(tone(150, 0.1, decay=0.05, start_freq=185), 0.08),
    )

    # Level complete: a bright rising arpeggio (C5 E5 G5 C6), each note a
    # decaying sine plus a quiet octave for sparkle. Major chord = positive.
    notes = [(523.25, 0.00), (659.25, 0.09), (783.99, 0.18), (1046.50, 0.28)]
    level_complete = mix(*[
        delay(mix(tone(f, 0.45, decay=0.14), scale(tone(f * 2, 0.3, decay=0.07), 0.25)), at)
        for f, at in notes
    ])

    # UI click: a tiny, crisp blip.
    ui_click = tone(880, 0.05, decay=0.012, attack=0.002, release=0.015)

    # Hint: a soft two-note chime (A5 then E6), friendly and unhurried.
    hint = mix(tone(880, 0.3, decay=0.1), delay(tone(1318.5, 0.32, decay=0.11), 0.11))

    return {
        "vehicle-slide": vehicle_slide,
        "vehicle-snap": vehicle_snap,
        "move-invalid": move_invalid,
        "level-complete": level_complete,
        "ui-click": ui_click,
        "hint": hint,
    }


def main() -> None:
    """Writes every sound to the output directory."""
    default_out = Path(__file__).resolve().parents[2] / "public" / "audio"
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--out", type=Path, default=default_out, help="output directory")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    for name, samples in build_sounds().items():
        path = args.out / f"{name}.wav"
        write_wav(path, normalise(samples))
        print(f"{path.name}: {len(samples) / SAMPLE_RATE:.2f}s, {path.stat().st_size} bytes")


if __name__ == "__main__":
    main()
