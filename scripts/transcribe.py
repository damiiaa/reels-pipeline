#!/usr/bin/env python3
"""Transcripció amb faster-whisper (català) -> public/audio/timestamps.json

Ús (des de qualsevol directori):
    source /Users/team/Damia/.venv/bin/activate
    python scripts/transcribe.py                      # busca public/audio/veu.(wav|mp3|m4a)
    python scripts/transcribe.py ruta/a/audio.wav     # àudio concret
    python scripts/transcribe.py --model medium       # més ràpid en CPU
    python scripts/transcribe.py --output /tmp/t.json # no toca public/audio/timestamps.json

Estructura de sortida:
    {"duration": float, "full_text": str, "words": [{"word": str, "start": float, "end": float}]}
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
DEFAULT_OUTPUT = AUDIO_DIR / "timestamps.json"
SCRIPT_MD = ROOT / "guions" / "guio_actual.md"
AUDIO_NAMES = ("veu.wav", "Veu.wav", "veu.mp3", "Veu.mp3", "veu.m4a", "Veu.m4a")


def find_audio(explicit):
    if explicit:
        p = Path(explicit).expanduser()
        if not p.is_absolute():
            p = Path.cwd() / p
        if not p.exists():
            sys.exit(f"ERROR: no existeix l'àudio '{p}'")
        return p
    for name in AUDIO_NAMES:
        p = AUDIO_DIR / name
        if p.exists():
            return p
    sys.exit(
        "ERROR: no trobo public/audio/veu.wav (ni .mp3/.m4a). "
        "Deixa-hi la teva veu i torna-ho a provar."
    )


def decode_audio(path):
    """Decodifica qualsevol àudio a float32 mono 16 kHz amb ffmpeg.

    Evita faster_whisper.decode_audio (PyAV), que falla amb av>=19.
    """
    if not shutil.which("ffmpeg"):
        sys.exit("ERROR: ffmpeg no està instal·lat (brew install ffmpeg).")
    import numpy as np

    proc = subprocess.run(
        ["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(path),
         "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True,
    )
    if proc.returncode != 0 or not proc.stdout:
        sys.exit(f"ERROR: ffmpeg no ha pogut llegir '{path}':\n{proc.stderr.decode(errors='ignore')}")
    return np.frombuffer(proc.stdout, dtype=np.float32)


def script_prompt(max_words=120):
    """Vocabulari del guió (línies **VEU:**) per orientar Whisper amb paraules poc comunes."""
    if not SCRIPT_MD.exists():
        return None
    lines = re.findall(r"\*\*VEU:\*\*\s*(.+)", SCRIPT_MD.read_text(encoding="utf-8"))
    words = " ".join(lines).split()
    return " ".join(words[:max_words]) or None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("audio", nargs="?", help="ruta de l'àudio (per defecte public/audio/veu.*)")
    ap.add_argument("--model", default="large-v3", help="tiny|base|small|medium|large-v3 (defecte: large-v3; mitjana per anar ràpid)")
    ap.add_argument("--output", default=str(DEFAULT_OUTPUT), help="fitxer JSON de sortida")
    ap.add_argument("--no-prompt", action="store_true", help="no orientar Whisper amb el vocabulari del guió")
    args = ap.parse_args()

    audio = find_audio(args.audio)
    out = Path(args.output).expanduser()
    out.parent.mkdir(parents=True, exist_ok=True)

    from faster_whisper import WhisperModel  # import tardà: l'error d'àudio surt abans

    print(f"Àudio:  {audio}")
    print(f"Model:  {args.model} (cpu, int8)")
    model = WhisperModel(args.model, device="cpu", compute_type="int8")

    samples = decode_audio(audio)
    audio_duration = round(len(samples) / 16000, 3)

    segments, info = model.transcribe(
        samples,
        language="ca",
        word_timestamps=True,
        vad_filter=True,
        condition_on_previous_text=False,
        initial_prompt=None if args.no_prompt else script_prompt(),
    )

    words = []
    for seg in segments:
        for w in seg.words or []:
            text = w.word.strip()
            if not text:
                continue
            words.append({"word": text, "start": round(float(w.start), 3), "end": round(float(w.end), 3)})

    if not words:
        sys.exit("ERROR: Whisper no ha detectat cap paraula. Revisa l'àudio.")

    # Garanteix ordre cronològic sense solapaments (cada paraula comença quan acabi l'anterior com a molt)
    for prev, cur in zip(words, words[1:]):
        if cur["start"] < prev["end"]:
            prev["end"] = max(prev["start"], cur["start"])

    duration = audio_duration
    try:
        audio_rel = str(audio.resolve().relative_to((ROOT / "public").resolve())).replace("\\", "/")
    except ValueError:
        audio_rel = None
    result = {
        "duration": duration,
        "full_text": " ".join(w["word"] for w in words),
        "audio": audio_rel,
        "words": words,
    }
    out.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"OK -> {out}")
    print(f"Durada: {duration}s · Paraules: {len(words)}")
    print(f"Text: {result['full_text']}")
    if duration > 80:
        print("ERROR: l'àudio supera els 80 s (màxim de la composició).")
    elif duration > 60:
        print("AVÍS: l'àudio supera els 60 s (ideal 45-60 s per Reel).")


if __name__ == "__main__":
    main()
