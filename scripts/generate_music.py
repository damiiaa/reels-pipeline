#!/usr/bin/env python3
"""Genera loops de música royalty-free (CC0) per als Reels.

    source /Users/team/Damia/.venv/bin/activate
    python scripts/generate_music.py

Sortida: public/music/curious.wav, tense.wav, triumphant.wav, intriga.wav (44,1 kHz, estèreo, 16-bit).
Són loops de 8 compassos pensats per anar sota la veu; la mescla final la fa scripts/mix_audio.py.
"""
import wave
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parent.parent / "public" / "music"
rng = np.random.default_rng(42)


def midi_hz(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


def envelope(n, attack=0.01, release=0.1, sustain=0.8):
    e = np.full(n, sustain, dtype=np.float64)
    a = min(n, max(1, int(SR * attack)))
    r = min(n, max(1, int(SR * release)))
    e[:a] = np.linspace(0, 1, a)
    e[-r:] *= np.linspace(1, 0, r)
    return e


def pad(freqs, dur, amp, attack=0.8, release=0.8):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for det in (-0.004, 0.0, 0.004):
            x += np.sin(2 * np.pi * f * (1 + det) * t + rng.uniform(0, 2 * np.pi))
    return x * envelope(n, attack, release, 0.55) * amp / max(1, len(freqs) * 3)


def pluck(freq, dur, amp, pan=0.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = (
        np.sin(2 * np.pi * freq * t)
        + 0.35 * np.sin(2 * np.pi * 2 * freq * t)
        + 0.18 * np.sin(2 * np.pi * 3 * freq * t)
    )
    x *= np.exp(-t * 5.5) * envelope(n, 0.005, 0.06, 1.0)
    return x * amp, pan


def kick(dur=0.32):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 52 + 74 * np.exp(-t * 22)
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * np.exp(-t * 9) * 0.5


def hat(dur=0.08):
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    hp = np.diff(np.concatenate([[0.0], noise]))
    return hp * np.exp(-t * 55) * 0.08


def add(buf, x, at):
    i = int(at * SR)
    if i >= len(buf):
        return
    n = min(len(x), len(buf) - i)
    buf[i : i + n] += x[:n]


def add_stereo(buf, x, at, pan=0.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    n = min(len(x), len(buf) - i)
    l = np.sqrt(0.5 * (1 - pan))
    r = np.sqrt(0.5 * (1 + pan))
    buf[i : i + n, 0] += x[:n] * l
    buf[i : i + n, 1] += x[:n] * r


def saw(freq, dur, detune=0.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = freq * (1 + detune)
    return 2.0 * (t * f - np.floor(t * f + 0.5))


def soft(x, k=7):
    """Suavitzat (lowpass barat i vectoritzat) per donar calor analògica."""
    if k <= 1 or len(x) < k:
        return x
    return np.convolve(x, np.ones(k) / k, mode="same")


def arp_voice(freq, dur):
    """Veu d'arpegi analògic: dos saw desafinats + sub, decay ràpid, estil Stranger Things."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = saw(freq, dur, -0.007) + saw(freq, dur, 0.007) + 0.5 * saw(freq / 2, dur)
    x = soft(x, 7)
    env = np.exp(-t * 6.5) * envelope(n, 0.004, 0.08, 1.0)
    return x * env * 0.16


def sub_bass(freq, dur):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * freq * t) * envelope(n, 0.012, 0.35, 0.7) * 0.5


def make_stranger(bpm, roots, bars=8):
    """Pista d'intriga estilo Stranger Things: arpegi menor pulsant, pad fosc, sub i eco."""
    beat = 60.0 / bpm
    bar = 4 * beat
    step = beat / 2.0  # corxeres
    dur = bars * bar
    buf = np.zeros((int(SR * dur), 2), dtype=np.float64)
    arp = [0, 12, 7, 12, 0, 12, 7, 12]
    for b in range(bars):
        root = roots[b % len(roots)]
        t0 = b * bar
        # Pad menor fosc (root, tercera menor, quinta) una octava avall
        chord = [root - 12, root - 12 + 3, root - 12 + 7]
        add_stereo(buf, pad([midi_hz(m) for m in chord], bar, 0.13, attack=1.0, release=1.0), t0, 0.0)
        # Arpegi pulsant amb slapback eco
        for s, off in enumerate(arp):
            x = arp_voice(midi_hz(root + off), step * 0.95)
            px = -0.3 if s % 2 else 0.3
            add_stereo(buf, x, t0 + s * step, px)
            add_stereo(buf, x * 0.35, t0 + s * step + step * 0.75, -px)
        # Sub-baix en els temps 1 i 3
        add_stereo(buf, sub_bass(midi_hz(root - 12), beat * 0.85), t0, 0.0)
        add_stereo(buf, sub_bass(midi_hz(root - 12), beat * 0.85), t0 + 2 * beat, 0.0)
        # Bombo analògic
        add_stereo(buf, kick(), t0, 0.0)
        add_stereo(buf, kick(), t0 + 2 * beat, 0.0)
        # Tics de noise subtils a les semicorxeres
        for s in range(8):
            add_stereo(buf, hat(0.05), t0 + s * step, 0.3)

    peak = np.max(np.abs(buf)) + 1e-9
    buf *= 0.82 / peak
    n = int(SR * 0.03)
    buf[:n] *= np.linspace(0, 1, n)[:, None]
    buf[-n:] *= np.linspace(1, 0, n)[:, None]
    return buf


def make_track(name, bpm, chords, bars=8, kick_beats=(1, 3), hats=True, drone=None):
    beat = 60.0 / bpm
    bar = 4 * beat
    dur = bars * bar
    buf = np.zeros((int(SR * dur), 2), dtype=np.float64)

    for b in range(bars):
        chord = chords[b % len(chords)]
        t0 = b * bar
        add_stereo(buf, pad([midi_hz(m) for m in chord], bar, 0.20), t0, 0.0)

        for step in range(8):
            note = chord[step % len(chord)] + (12 if step in (2, 6) else 0)
            x, pan = pluck(midi_hz(note), beat * 0.9, 0.085, pan=(-0.35 if step % 2 else 0.35))
            add_stereo(buf, x, t0 + step * beat / 2, pan)

        if b % 2 == 0:
            for k in kick_beats:
                add_stereo(buf, kick(), t0 + (k - 1) * beat, 0.0)
        if hats:
            for step in range(4):
                add_stereo(buf, hat(), t0 + step * beat + beat / 2, 0.25)

    if drone is not None:
        n = len(buf)
        t = np.arange(n) / SR
        d = np.sin(2 * np.pi * midi_hz(drone) * t) * 0.05
        buf[:, 0] += d
        buf[:, 1] += d

    peak = np.max(np.abs(buf)) + 1e-9
    buf *= 0.82 / peak
    n = int(SR * 0.03)
    buf[:n] *= np.linspace(0, 1, n)[:, None]
    buf[-n:] *= np.linspace(1, 0, n)[:, None]
    return buf


def write(name, buf):
    OUT.mkdir(parents=True, exist_ok=True)
    pcm = (np.clip(buf, -1, 1) * 32767).astype("<i2")
    with wave.open(str(OUT / name), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name:16s} {len(buf) / SR:6.2f}s  {len(pcm.tobytes()) / 1e6:5.1f} MB")


if __name__ == "__main__":
    write(
        "curious.wav",
        make_track(
            "curious", 90,
            [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]],
            kick_beats=(1,), hats=True,
        ),
    )
    write(
        "tense.wav",
        make_track(
            "tense", 120,
            [[60, 63, 67, 70], [55, 58, 62, 65], [56, 60, 63, 67], [58, 62, 65, 69]],
            kick_beats=(1, 3), hats=True, drone=36,
        ),
    )
    write(
        "triumphant.wav",
        make_track(
            "triumphant", 100,
            [[53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65], [57, 60, 64, 67]],
            kick_beats=(1, 3), hats=True,
        ),
    )
    write(
        "intriga.wav",
        make_stranger(
            114,
            [48, 44, 51, 46],  # Cm – A♭ – E♭ – B♭ (i – VI – III – VII)
        ),
    )
