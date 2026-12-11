#!/usr/bin/env python3
"""Sintetitza el banc de SFX a public/sfx/ (numpy + wave, sense dependències externes).

    source .venv/bin/activate && python scripts/generate_sfx.py          # banc original (vídeos antics)
    source .venv/bin/activate && python scripts/generate_sfx.py --soft   # banc suau v2 -> public/sfx/soft/

El banc `--soft` (el que fa servir ReelStageV2) passa cada so per un passa-baixos (menys estrident),
allarga una mica la cua, treu l'harmònic agut de l'alerta i baixa el pic a 0,6 (≈ −3 dB).
Combinat amb SFX_MASTER=0,4 del kit queda ≈ −11 dB respecte la v1, i a sobre hi ha ducking sota la veu.
"""
import argparse
import wave
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parent.parent / "public" / "sfx"
rng = np.random.default_rng(7)


def t_axis(dur):
    return np.arange(int(SR * dur)) / SR


def fade(x, attack=0.002, release=0.005):
    n = len(x)
    a, r = max(1, int(SR * attack)), max(1, int(SR * release))
    env = np.ones(n)
    env[:a] = np.linspace(0, 1, a)
    env[-r:] = np.linspace(1, 0, r)
    return x * env


def lowpass(x, cutoff):
    """One-pole lowpass amb cutoff (Hz) escalar o vector."""
    cutoff = np.broadcast_to(cutoff, x.shape)
    y = np.zeros_like(x)
    prev = 0.0
    for i, c in enumerate(cutoff):
        a = 1 - np.exp(-2 * np.pi * c / SR)
        prev += a * (x[i] - prev)
        y[i] = prev
    return y


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def pop():
    t = t_axis(0.08)
    f = 700 * np.exp(-t * 18) + 180          # baixada ràpida de to
    phase = 2 * np.pi * np.cumsum(f) / SR
    return fade(np.sin(phase) * np.exp(-t * 38), 0.001, 0.01)


def whoosh():
    t = t_axis(0.25)
    noise = rng.standard_normal(len(t))
    sweep = 250 * (14 ** (t / 0.25))         # 250 Hz -> 3.5 kHz
    band = highpass(lowpass(noise, sweep), 180)
    env = np.sin(np.pi * np.clip(t / 0.25, 0, 1)) ** 1.6
    return fade(band * env, 0.01, 0.03)


def click():
    t = t_axis(0.04)
    tick = highpass(rng.standard_normal(len(t)), 1800) * np.exp(-t * 160)
    body = np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 220) * 0.7
    return fade(tick + body, 0.0005, 0.004)


def impact():
    t = t_axis(0.4)
    f = 38 + 70 * np.exp(-t * 14)            # sub-bass 108 -> 38 Hz
    phase = 2 * np.pi * np.cumsum(f) / SR
    sub = np.sin(phase) * np.exp(-t * 7)
    thump = lowpass(rng.standard_normal(len(t)), 500) * np.exp(-t * 45) * 0.8
    return fade(sub + thump, 0.001, 0.05)


def alert():
    def beep(freq, dur):
        t = t_axis(dur)
        w = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * 3 * freq * t)
        return fade(w, 0.004, 0.01)

    gap = np.zeros(int(SR * 0.05))
    return np.concatenate([beep(880, 0.1), gap, beep(660, 0.1)])  # 0.1 + 0.05 + 0.1 = 0.25 s


def keyboard():
    """Tecla mecànica: click agut + thock greu."""
    t = t_axis(0.06)
    tick = highpass(rng.standard_normal(len(t)), 2500) * np.exp(-t * 140)
    thock = np.sin(2 * np.pi * 180 * t) * np.exp(-t * 90) * 0.6
    return fade(tick + thock, 0.0005, 0.006)


def swipe():
    """Lliscament tàctil: soroll amb cutoff descendent (3,5 kHz -> 300 Hz)."""
    t = t_axis(0.22)
    noise = rng.standard_normal(len(t))
    sweep = 3200 * np.exp(-t * 10) + 300
    band = lowpass(noise, sweep)
    env = np.sin(np.pi * np.clip(t / 0.22, 0, 1))
    return fade(band * env, 0.005, 0.04)


def zap():
    """Arc elèctric / guspira de llamp: esclat de soroll + brunzit 120 Hz + micro-descàrregues."""
    t = t_axis(0.32)
    # Descàrregues (crackle) en 4 micro-polsos irregulars
    pulses = (
        np.exp(-((t - 0.015) / 0.012) ** 2)
        + 0.85 * np.exp(-((t - 0.075) / 0.018) ** 2)
        + 0.95 * np.exp(-((t - 0.145) / 0.015) ** 2)
        + 0.65 * np.exp(-((t - 0.225) / 0.025) ** 2)
    )
    noise = rng.standard_normal(len(t))
    crackle = highpass(lowpass(noise, 5500), 1100) * pulses
    # Escombrat agut inicial d'arc
    f_sweep = 2600 * np.exp(-t * 16) + 220
    arc = np.sin(2 * np.pi * np.cumsum(f_sweep) / SR) * np.exp(-t * 14) * 0.45
    # Brunzit elèctric (120 Hz + harmònics)
    buzz = (np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 240 * t) + 0.3 * np.sin(2 * np.pi * 360 * t))
    buzz = np.tanh(buzz * 1.8) * np.exp(-t * 8) * 0.35
    return fade(crackle + arc + buzz, 0.001, 0.03)


def ding():
    """Campaneta de microones: to metàl·lic net i càlid."""
    t = t_axis(0.45)
    body = (
        np.sin(2 * np.pi * 1980 * t) * np.exp(-t * 7.5)
        + 0.45 * np.sin(2 * np.pi * 3960 * t) * np.exp(-t * 14)
        + 0.2 * np.sin(2 * np.pi * 5940 * t) * np.exp(-t * 22)
    )
    strike = highpass(rng.standard_normal(len(t)), 3000) * np.exp(-t * 180) * 0.2
    return fade(body + strike, 0.0005, 0.04)


def write_wav(name, x, peak=0.85, out=None):
    out = out or OUT
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    pcm = (x * 32767).astype("<i2")
    with wave.open(str(out / name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name:12s} {len(pcm) / SR:.3f}s")


def alert_soft():
    """Alerta suau: dos tons sinusoidals purs, més greus i amb atac lent (sense harmònic agut)."""
    def beep(freq, dur):
        t = t_axis(dur)
        return fade(np.sin(2 * np.pi * freq * t), 0.015, 0.04)

    gap = np.zeros(int(SR * 0.05))
    return np.concatenate([beep(740, 0.1), gap, beep(554, 0.12)])


# cutoff (Hz) del passa-baixos per so al banc suau
SOFT_CUTOFF = {"pop": 3500, "whoosh": 2600, "click": 2800, "impact": 1400, "alert": 2400, "keyboard": 3200, "swipe": 2600, "zap": 4200, "ding": 4500}


def soften(name, x):
    y = lowpass(x, SOFT_CUTOFF[name])
    y = lowpass(y, SOFT_CUTOFF[name] * 1.4)        # 2n pol: pendent més suau dels aguts
    tail = np.zeros(int(SR * 0.03))
    return fade(np.concatenate([y, tail]), 0.003, 0.03)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--soft", action="store_true", help="genera el banc suau v2 a public/sfx/soft/")
    args = ap.parse_args()
    bank = [("pop", pop), ("whoosh", whoosh), ("click", click), ("impact", impact),
            ("alert", alert), ("keyboard", keyboard), ("swipe", swipe), ("zap", zap), ("ding", ding)]
    if args.soft:
        out = OUT / "soft"
        out.mkdir(parents=True, exist_ok=True)
        for name, fn in bank:
            src = alert_soft() if name == "alert" else fn()
            write_wav(f"{name}.wav", soften(name, src), peak=0.6, out=out)
    else:
        OUT.mkdir(parents=True, exist_ok=True)
        for name, fn in bank:
            write_wav(f"{name}.wav", fn())
