#!/usr/bin/env python3
"""Elimina silencis de la veu amb FFmpeg i desa un WAV sense pèrdua.

    source /Users/team/Damia/.venv/bin/activate
    python scripts/eliminar_silencis.py
    python scripts/eliminar_silencis.py --input public/audio/veu.mp3 --output public/audio/veu.wav

Sense `--input`, busca `public/audio/veu.mp3`, `veu.wav` o `veu.m4a`.
No sobreescriu l'original: el fitxer net es desa a `public/audio/veu.wav`.
`transcribe.py` i Remotion prefereixen aquest WAV per evitar re-codificar MP3.
"""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
INPUT_NAMES = ("veu.mp3", "Veu.mp3", "veu.wav", "Veu.wav", "veu.m4a", "Veu.m4a")
DEFAULT_OUTPUT = AUDIO_DIR / "veu.wav"
SILENCE_FILTER = (
    "silenceremove=start_periods=1:start_silence=0.1:start_threshold=-42dB:"
    "stop_periods=-1:stop_silence=0.4:stop_threshold=-42dB"
)


def find_input() -> Path:
    """Prefereix veu.mp3, després veu.wav i finalment veu.m4a."""
    for name in INPUT_NAMES:
        candidate = AUDIO_DIR / name
        if candidate.exists():
            return candidate
    return AUDIO_DIR / "veu.mp3"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--input", default=None, help="àudio original (per defecte busca veu.mp3/wav/m4a)")
    ap.add_argument("--output", default=str(DEFAULT_OUTPUT), help="WAV net (per defecte public/audio/veu.wav)")
    args = ap.parse_args()

    if not shutil.which("ffmpeg"):
        sys.exit("ERROR: ffmpeg no està instal·lat (brew install ffmpeg).")

    src = Path(args.input).expanduser().resolve() if args.input else find_input().resolve()
    dst = Path(args.output).expanduser().resolve()
    if not src.exists():
        sys.exit(f"ERROR: no existeix '{src}'.")
    dst.parent.mkdir(parents=True, exist_ok=True)

    # Si netegem un WAV que ja és el destí, escrivim a un temporal i després substituïm.
    write_to = dst.with_name(f"{dst.stem}.tmp{dst.suffix}") if src == dst else dst
    proc = subprocess.run([
        "ffmpeg", "-y", "-i", str(src), "-af", SILENCE_FILTER,
        "-c:a", "pcm_s16le", str(write_to),
    ], capture_output=True, text=True)
    if proc.returncode != 0:
        write_to.unlink(missing_ok=True)
        sys.exit(f"ERROR d'FFmpeg:\n{proc.stderr[-3000:]}")

    if write_to != dst:
        write_to.replace(dst)

    print(f"OK -> {dst}")
    if src == dst:
        print("    El WAV s'ha substituït pel net.")
    else:
        print("    L'original no s'ha modificat.")


if __name__ == "__main__":
    main()
