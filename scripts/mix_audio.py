#!/usr/bin/env python3
"""Mescla la música royalty-free sota la veu, fa ducking i normalitza a −14 LUFS.

    python scripts/mix_audio.py out/Reel.mp4 \
        --music public/music/curious.wav \
        --voice public/audio/veu.mp3 \
        --out out/Reel-FINAL.mp4

El vídeo no es re-renderitza: es copia el stream de vídeo (`-c:v copy`) i només es re-munta l'àudio.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_MUSIC = ROOT / "public" / "music" / "curious.wav"
DEFAULT_VOICE = ROOT / "public" / "audio" / "veu.mp3"


def run(cmd, description):
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        sys.exit(f"ERROR ({description}):\n{proc.stderr[-4000:]}")
    return proc


def ffprobe_duration(path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=nw=1:nk=1", str(path),
    ], text=True).strip()
    return float(out)


def has_audio(path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "a",
        "-show_entries", "stream=index", "-of", "csv=p=0", str(path),
    ], text=True).strip()
    return bool(out)


def measure_loudness(path, target, tp, lra):
    proc = run([
        "ffmpeg", "-hide_banner", "-nostats", "-i", str(path),
        "-af", f"loudnorm=I={target}:TP={tp}:LRA={lra}:print_format=json",
        "-f", "null", "-",
    ], "mesura loudnorm")
    blocks = re.findall(r"\{[\s\S]*?\}", proc.stderr)
    if not blocks:
        sys.exit("ERROR: no he pogut llegir la mesura de loudnorm.")
    return json.loads(blocks[-1])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("render", help="vídeo de Remotion amb veu i SFX")
    ap.add_argument("--music", default=str(DEFAULT_MUSIC), help="loop de música (per defecte public/music/curious.wav)")
    ap.add_argument("--voice", default=str(DEFAULT_VOICE), help="veu per al sidechain (per defecte public/audio/veu.mp3)")
    ap.add_argument("--out", default=None, help="fitxer de sortida (per defecte out/<nom>-FINAL.mp4)")
    ap.add_argument("--music-vol", type=float, default=0.06, help="volum de la música abans del ducking (0-1); per defecte 0.06, molt per sota de la veu")
    ap.add_argument("--target", type=float, default=-14.0, help="LUFS objectiu (per defecte -14)")
    ap.add_argument("--tp", type=float, default=-1.5, help="True Peak objectiu (per defecte -1.5 dBTP)")
    ap.add_argument("--lra", type=float, default=11.0, help="Loudness Range objectiu (per defecte 11)")
    ap.add_argument("--no-music", action="store_true", help="només normalitza l'àudio del render")
    args = ap.parse_args()

    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        sys.exit("ERROR: cal ffmpeg i ffprobe al PATH.")

    render = Path(args.render).expanduser().resolve()
    if not render.exists():
        sys.exit(f"ERROR: no existeix el render '{render}'.")
    if not has_audio(render):
        sys.exit("ERROR: el render no té pista d'àudio (grava la veu o afegeix SFX abans de mesclar).")

    out = Path(args.out).expanduser() if args.out else render.with_name(f"{render.stem}-FINAL.mp4")
    out.parent.mkdir(parents=True, exist_ok=True)
    duration = ffprobe_duration(render)

    mix_path = out.with_suffix(".mix.wav")
    if args.no_music:
        run([
            "ffmpeg", "-y", "-i", str(render), "-vn",
            "-af", f"atrim=0:{duration},asetpts=PTS-STARTPTS",
            "-ac", "2", "-ar", "48000", str(mix_path),
        ], "extracció d'àudio")
    else:
        music = Path(args.music).expanduser().resolve()
        if not music.exists():
            sys.exit(f"ERROR: no existeix la música '{music}'.")
        voice = Path(args.voice).expanduser().resolve()
        voice_ok = voice.exists()
        if not voice_ok:
            print(f"AVÍS: no trobo '{voice}'; mesclo sense sidechain.")

        if voice_ok:
            filter_complex = (
                f"[1:a]aresample=48000,aformat=channel_layouts=stereo,volume={args.music_vol},"
                f"atrim=0:{duration},asetpts=PTS-STARTPTS[music];"
                f"[2:a]aresample=48000,aformat=channel_layouts=stereo[key];"
                f"[music][key]sidechaincompress=threshold=0.03:ratio=10:attack=5:release=250[duck];"
                f"[0:a][duck]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[mix]"
            )
            cmd = [
                "ffmpeg", "-y", "-i", str(render), "-stream_loop", "-1", "-i", str(music), "-i", str(voice),
                "-filter_complex", filter_complex, "-map", "[mix]", "-ac", "2", "-ar", "48000", str(mix_path),
            ]
        else:
            filter_complex = (
                f"[1:a]aresample=48000,aformat=channel_layouts=stereo,volume={args.music_vol},"
                f"atrim=0:{duration},asetpts=PTS-STARTPTS[music];"
                f"[0:a][music]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[mix]"
            )
            cmd = [
                "ffmpeg", "-y", "-i", str(render), "-stream_loop", "-1", "-i", str(music),
                "-filter_complex", filter_complex, "-map", "[mix]", "-ac", "2", "-ar", "48000", str(mix_path),
            ]
        run(cmd, "mescla música + veu")

    measured = measure_loudness(mix_path, args.target, args.tp, args.lra)
    final_audio = out.with_suffix(".audio.wav")
    run([
        "ffmpeg", "-y", "-i", str(mix_path),
        "-af", (
            f"loudnorm=I={args.target}:TP={args.tp}:LRA={args.lra}:"
            f"measured_I={measured['input_i']}:measured_TP={measured['input_tp']}:"
            f"measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}:"
            f"offset={measured.get('target_offset', 0)}:linear=true"
        ),
        "-ac", "2", "-ar", "48000", str(final_audio),
    ], "normalització loudnorm")

    run([
        "ffmpeg", "-y", "-i", str(render), "-i", str(final_audio),
        "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k",
        "-movflags", "+faststart", "-shortest", str(out),
    ], "mux final")

    for tmp in (mix_path, final_audio):
        tmp.unlink(missing_ok=True)

    print(f"OK -> {out}")
    print(f"   {duration:.2f}s · {args.target} LUFS · {args.tp} dBTP · {args.lra} LRA")


if __name__ == "__main__":
    main()
