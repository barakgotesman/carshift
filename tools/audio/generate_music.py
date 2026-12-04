#!/usr/bin/env python3
"""Generates CarShift's original background music loop as a mono WAV file.

Offline asset tool only: the app plays the committed file `public/audio/music-loop.wav`
and never needs Python. Standard library only, so there is nothing to install.

The track is composed from scratch in code (sine-based pad, bass, plucks and a sparse
bell melody over a calm four-chord progression), so no third-party samples are used.
Output is deterministic: there is no randomness, so re-running gives an identical file.

The loop is SEAMLESS: every note is written into a circular buffer, so a note that rings
past the end of the loop wraps around and fades into the start. That is why the file is
kept as WAV (MP3/OGG encoders add silent padding that would put a gap in the loop).

Usage:
    python tools/audio/generate_music.py              # writes public/audio/music-loop.wav
    python tools/audio/generate_music.py --out FILE   # write somewhere else
"""

from __future__ import annotations

import argparse
import math
import struct
import wave
from pathlib import Path

# 22.05 kHz mono 16-bit: the music is soft and low-passed by nature, and this keeps the
# 24 s loop near 1 MB.
SAMPLE_RATE = 22_050
TAU = 2.0 * math.pi

# Tempo: 80 BPM -> a beat is 0.75 s and a 4/4 bar is 3 s. Eight bars = a 24 s loop.
BPM = 80
BEAT = 60.0 / BPM
BAR = 4 * BEAT
BARS = 8
LOOP_SECONDS = BAR * BARS
LOOP_SAMPLES = int(round(LOOP_SECONDS * SAMPLE_RATE))

# Peak level of the finished file. Deliberately quiet: this is background music under the
# game's sound effects, and the app's volume control lowers it further.
PEAK = 0.40

# Relative levels of each layer before the final normalisation.
PAD_LEVEL = 0.55
BASS_LEVEL = 0.60
PLUCK_LEVEL = 0.45
BELL_LEVEL = 0.30

# Note names to frequencies (equal temperament, A4 = 440 Hz).
SEMITONES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(note: str) -> float:
    """Converts a note name such as "A3" or "F#4" to its frequency in Hz."""
    name, octave = note[0], int(note[-1])
    semitone = SEMITONES[name] + (1 if "#" in note else 0)
    midi = 12 * (octave + 1) + semitone
    return 440.0 * 2.0 ** ((midi - 69) / 12.0)


# Chord progression, two bars per chord: C - Am - F - G. Each entry is
# (bass note, pad voicing, arpeggio notes). Open, low voicings keep it warm and calm.
CHORDS = [
    ("C2", ["C3", "G3", "E4"], ["C4", "E4", "G4", "E4"]),
    ("A1", ["A2", "E3", "C4"], ["A3", "C4", "E4", "C4"]),
    ("F2", ["F2", "C3", "A3"], ["F3", "A3", "C4", "A3"]),
    ("G1", ["G2", "D3", "B3"], ["G3", "B3", "D4", "B3"]),
]

# A sparse, singable bell melody: (bar, beat, note, length in beats). It leaves a lot of
# silence so the music never competes with the puzzle for attention.
MELODY = [
    (0, 2.0, "G4", 2.0), (1, 0.0, "E5", 3.0),
    (2, 2.0, "E4", 1.0), (3, 0.0, "G4", 3.0),
    (4, 2.0, "A4", 2.0), (5, 0.0, "C5", 3.0),
    (6, 2.0, "B4", 1.0), (7, 0.0, "D5", 3.0),
]


def add_wrapped(buf: list[float], start: int, samples: list[float], gain: float) -> None:
    """Adds `samples` into the circular buffer starting at index `start`.

    The index wraps with a modulo so a note that rings past the end of the loop continues
    at the beginning. That wrap is what makes the loop seamless.
    """
    n = len(buf)
    for i, s in enumerate(samples):
        buf[(start + i) % n] += s * gain


def note_pad(freq: float, seconds: float) -> list[float]:
    """A soft pad tone: three slightly detuned sines with a slow swell in and out.

    The tiny detune between the voices makes a gentle chorus; the long attack and release
    stop the chord changes from sounding abrupt.
    """
    total = int(seconds * SAMPLE_RATE)
    attack, release = 0.9, 1.2
    out: list[float] = []
    for i in range(total):
        t = i / SAMPLE_RATE
        gain = min(1.0, t / attack, (seconds - t) / release)
        gain = max(0.0, gain)
        value = (
            math.sin(TAU * freq * 0.997 * t)
            + math.sin(TAU * freq * t)
            + math.sin(TAU * freq * 1.003 * t)
        ) / 3.0
        out.append(value * gain)
    return out


def note_bass(freq: float, seconds: float) -> list[float]:
    """A round bass note: a sine plus a quiet octave, with a soft attack and slow decay."""
    total = int(seconds * SAMPLE_RATE)
    out: list[float] = []
    for i in range(total):
        t = i / SAMPLE_RATE
        gain = min(1.0, t / 0.03) * math.exp(-t / (seconds * 0.7))
        gain *= min(1.0, (seconds - t) / 0.2)
        out.append((math.sin(TAU * freq * t) + 0.25 * math.sin(TAU * freq * 2 * t)) * max(0.0, gain))
    return out


def note_pluck(freq: float, seconds: float) -> list[float]:
    """A gentle plucked note: a sine and a faint second harmonic with a fast decay."""
    total = int(seconds * SAMPLE_RATE)
    out: list[float] = []
    for i in range(total):
        t = i / SAMPLE_RATE
        gain = min(1.0, t / 0.005) * math.exp(-t / 0.35)
        out.append((math.sin(TAU * freq * t) + 0.3 * math.sin(TAU * freq * 2 * t)) * gain)
    return out


def note_bell(freq: float, seconds: float) -> list[float]:
    """A soft bell: a sine plus an inharmonic partial that rings out slowly.

    The partial at 2.76x the base frequency is what gives a struck-bell colour rather than
    a plain sine.
    """
    total = int(seconds * SAMPLE_RATE)
    out: list[float] = []
    for i in range(total):
        t = i / SAMPLE_RATE
        gain = min(1.0, t / 0.01) * math.exp(-t / 0.9)
        out.append((math.sin(TAU * freq * t) + 0.18 * math.sin(TAU * freq * 2.76 * t)) * gain)
    return out


def add_echo(buf: list[float], delay_seconds: float, taps: int, feedback: float) -> None:
    """Adds a few decaying echoes of the whole mix, wrapping around the loop.

    A cheap stand-in for reverb: it softens the plucks and bells and glues the layers
    together. Working on the circular buffer keeps the loop seamless.
    """
    n = len(buf)
    delay = int(delay_seconds * SAMPLE_RATE)
    dry = list(buf)
    for tap in range(1, taps + 1):
        gain = feedback ** tap
        shift = (delay * tap) % n
        for i in range(n):
            buf[i] += dry[(i - shift) % n] * gain


def render() -> list[float]:
    """Renders the full 24 second loop into a list of float samples."""
    mix = [0.0] * LOOP_SAMPLES

    for bar in range(BARS):
        bass, pad_notes, arp = CHORDS[bar // 2]
        bar_start = int(bar * BAR * SAMPLE_RATE)

        # Pad: re-struck at the start of each chord (every two bars) and held through it.
        if bar % 2 == 0:
            for note in pad_notes:
                add_wrapped(mix, bar_start, note_pad(hz(note), BAR * 2 + 0.6), PAD_LEVEL / len(pad_notes))

        # Bass: one long note per bar on the root.
        add_wrapped(mix, bar_start, note_bass(hz(bass), BAR), BASS_LEVEL)

        # Arpeggio: one pluck per beat, walking up and back down the chord.
        for beat in range(4):
            start = bar_start + int(beat * BEAT * SAMPLE_RATE)
            add_wrapped(mix, start, note_pluck(hz(arp[beat]), 1.6), PLUCK_LEVEL)

    # Bell melody over the top.
    for bar, beat, note, length in MELODY:
        start = int((bar * BAR + beat * BEAT) * SAMPLE_RATE)
        add_wrapped(mix, start, note_bell(hz(note), length * BEAT + 1.5), BELL_LEVEL)

    # Echo: dotted-eighth delay, a classic ambient sound that stays in time with the beat.
    add_echo(mix, BEAT * 0.75, taps=4, feedback=0.42)

    # Normalise to the target peak so the loudest moment sits at PEAK.
    top = max(abs(s) for s in mix) or 1.0
    scale = PEAK / top
    return [s * scale for s in mix]


def write_wav(path: Path, samples: list[float]) -> None:
    """Writes mono 16-bit PCM samples to a WAV file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    frames = b"".join(struct.pack("<h", int(max(-1.0, min(1.0, s)) * 32767)) for s in samples)
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SAMPLE_RATE)
        wav.writeframes(frames)


def main() -> None:
    """Parses the command line, renders the loop and writes the file."""
    default_out = Path(__file__).resolve().parents[2] / "public" / "audio" / "music-loop.wav"
    parser = argparse.ArgumentParser(description="Generate the CarShift music loop.")
    parser.add_argument("--out", type=Path, default=default_out, help="output WAV path")
    args = parser.parse_args()
    samples = render()
    write_wav(args.out, samples)
    print(f"wrote {args.out} ({len(samples) / SAMPLE_RATE:.1f} s, {args.out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
