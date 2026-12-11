#!/usr/bin/env python3
"""Aplica una transcripció corregida per l'usuari als timestamps i al guió/storyboard.

    source /Users/team/Damia/.venv/bin/activate
    python scripts/apply_transcript.py --corrected public/audio/transcripcio_corregida.txt

Què fa:
  1. Re-alinea les paraules de la transcripció corregida amb els temps de Whisper
     (Needleman-Wunsch tolerant a accents/puntuació). Les paraules NOVES que no
     tenien temps s'interpolen entre veïns.
  2. Sobreescriu `public/audio/timestamps.json`: **les paraules corregides manen**.
  3. Reparteix el text corregit per escenes (rangs reals de `scripts/build_timing.ts`)
     i actualitza `guions/storyboard.json` (camp `voice`) i `guions/guio_actual.md`
     (línies `**VEU:**`), perquè tot coincideixi amb el que s'ha dit de veritat.

Si un SFX del storyboard apuntava a una paraula que ja no existeix, `validate:storyboard`
avisarà i caldrà ajustar aquell `keyword`.
"""
import argparse
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CORRECTED = ROOT / "public" / "audio" / "transcripcio_corregida.txt"
TIMESTAMPS = ROOT / "public" / "audio" / "timestamps.json"
STORYBOARD = ROOT / "guions" / "storyboard.json"
SCRIPT_MD = ROOT / "guions" / "guio_actual.md"


def strip_accents(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", strip_accents(s.lower()))


def levenshtein(a: str, b: str) -> int:
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def token_matches(spoken: str, wanted: str) -> bool:
    if not spoken or not wanted:
        return False
    if spoken == wanted:
        return True
    if min(len(spoken), len(wanted)) >= 4 and (spoken.endswith(wanted) or wanted.endswith(spoken)):
        return True
    tol = 2 if len(wanted) >= 8 else 1 if len(wanted) >= 4 else 0
    return levenshtein(spoken, wanted) <= tol


def merge_apostrophes(words):
    """Whisper de vegades separa `l 'ordre`; ho tornem a unir en una sola unitat."""
    merged = []
    for w in words:
        text = w["word"].strip()
        if merged and (text.startswith(("'", "’")) or merged[-1]["word"].endswith(("'", "’"))):
            merged[-1]["word"] = merged[-1]["word"] + text
            merged[-1]["end"] = w["end"]
        else:
            merged.append({"word": text, "start": w["start"], "end": w["end"]})
    return merged


def align(corrected, heard):
    """NW: retorna una llista `pairs` de (idx_corregit, idx_whisper) per als diagonals."""
    n, m = len(corrected), len(heard)
    MATCH, MISMATCH, GAP = 2, -1, -1
    score = [[0] * (m + 1) for _ in range(n + 1)]
    trace = [[0] * (m + 1) for _ in range(n + 1)]  # 1=diag 2=up 3=left
    for i in range(1, n + 1):
        score[i][0] = i * GAP
        trace[i][0] = 2
    for j in range(1, m + 1):
        score[0][j] = j * GAP
        trace[0][j] = 3
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            diag = score[i - 1][j - 1] + (MATCH if token_matches(heard[j - 1], corrected[i - 1]) else MISMATCH)
            up = score[i - 1][j] + GAP
            left = score[i][j - 1] + GAP
            best = max(diag, up, left)
            score[i][j] = best
            trace[i][j] = 1 if best == diag else 2 if best == up else 3
    pairs = []
    i, j = n, m
    while i > 0 or j > 0:
        t = trace[i][j]
        if i > 0 and j > 0 and t == 1:
            pairs.append((i - 1, j - 1))
            i -= 1
            j -= 1
        elif i > 0 and (j == 0 or t == 2):
            i -= 1
        else:
            j -= 1
    pairs.reverse()
    return pairs


def build_timeline(corrected, heard):
    pairs = align([norm(c) for c in corrected], [norm(w["word"]) for w in heard])
    times = [None] * len(corrected)
    for ci, wi in pairs:
        times[ci] = [heard[wi]["start"], heard[wi]["end"]]
    # Interpola els forats entre veïns mapejats
    i = 0
    while i < len(corrected):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(corrected) and times[j] is None:
            j += 1
        from_t = times[i - 1][1] if i > 0 else (heard[0]["start"] if heard else 0.0)
        to_t = times[j][0] if j < len(corrected) else (heard[-1]["end"] if heard else from_t + 0.3)
        count = j - i
        span = max(0.0, to_t - from_t)
        for q in range(count):
            times[i + q] = [from_t + span * q / count, from_t + span * (q + 1) / count]
        i = j
    # Monotonia i durada mínima
    out = []
    for idx, c in enumerate(corrected):
        st, en = times[idx]
        if en <= st:
            en = st + 0.03
        if out and st < out[-1]["end"]:
            st = out[-1]["end"]
            en = max(st + 0.03, en)
        out.append({"word": c, "start": round(st, 3), "end": round(en, 3)})
    return out


def scene_ranges(storyboard_path: Path, script_path: Path):
    """Rangs reals d'escena via build_timing.ts (reutiliza align.ts). [] si no es pot."""
    tmp = ROOT / "out" / ".scene-ranges.json"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["npx", "tsx", "scripts/build_timing.ts", "--out", str(tmp),
           "--storyboard", str(storyboard_path), "--script", str(script_path)]
    proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    if proc.returncode != 0 or not tmp.exists():
        print("AVÍS: no he pogut calcular rangs d'escena; només actualitzo timestamps.")
        return [], None
    data = json.loads(tmp.read_text(encoding="utf-8"))
    tmp.unlink(missing_ok=True)
    return data.get("scenes", []), data.get("source")


def replace_voice_lines(path: Path, voices):
    """Reemplaça la N-èsima línia `- **VEU:** "..."` per la veu nova, mantenint format."""
    if not path.exists():
        return 0
    lines = path.read_text(encoding="utf-8").splitlines()
    out = []
    idx = 0
    pattern = re.compile(r'^(\s*-\s*\*\*VEU:\*\*\s*)("[“]?).*("[”]?)\s*$')
    for line in lines:
        m = pattern.match(line)
        if m and idx < len(voices):
            quote = m.group(2) or ""
            end_q = m.group(3) or quote
            out.append(f"{m.group(1)}{quote}{voices[idx]}{end_q}")
            idx += 1
        else:
            out.append(line)
    path.write_text("\n".join(out) + "\n", encoding="utf-8")
    return idx


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--corrected", default=str(DEFAULT_CORRECTED), help="fitxer amb la transcripció corregida")
    ap.add_argument("--timestamps", default=str(TIMESTAMPS), help="timestamps.json a reescriure")
    ap.add_argument("--storyboard", default=str(STORYBOARD), help="storyboard.json a actualitzar")
    ap.add_argument("--script", default=str(SCRIPT_MD), help="guio_actual.md a actualitzar")
    ap.add_argument("--no-scenes", action="store_true", help="no tocar guió/storyboard; només timestamps")
    args = ap.parse_args()

    timestamps_path = Path(args.timestamps).expanduser().resolve()
    storyboard_path = Path(args.storyboard).expanduser().resolve()
    script_path = Path(args.script).expanduser().resolve()
    corrected_path = Path(args.corrected).expanduser().resolve()
    if not corrected_path.exists():
        sys.exit(f"ERROR: no existeix '{corrected_path}'. Desa-hi la transcripció corregida.")
    if not timestamps_path.exists():
        sys.exit(f"ERROR: no existeix '{timestamps_path}'. Executa scripts/transcribe.py primer.")

    raw = corrected_path.read_text(encoding="utf-8").strip()
    corrected = raw.split()
    if not corrected:
        sys.exit("ERROR: la transcripció corregida és buida.")

    ts = json.loads(timestamps_path.read_text(encoding="utf-8"))
    heard = merge_apostrophes(ts.get("words", []))
    if not heard:
        sys.exit("ERROR: timestamps.json no té paraules.")

    # Rangs d'escena ABANS de sobreescriure els timestamps (usa els temps originals de Whisper).
    ranges = [] if args.no_scenes else scene_ranges(storyboard_path, script_path)[0]

    words = build_timeline(corrected, heard)
    new_ts = {
        "duration": ts.get("duration"),
        "full_text": " ".join(corrected),
        "audio": ts.get("audio"),
        "words": words,
    }
    timestamps_path.write_text(json.dumps(new_ts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK {timestamps_path.name} -> {len(words)} paraules corregides (Whisper n'havia {len(heard)}).")

    if args.no_scenes:
        print("    (--no-scenes: no he tocat guió ni storyboard)")
        return

    if not ranges:
        print("    Escriu les veus al guió/storyboard manualment.")
        return

    voices = []
    for i, scene in enumerate(ranges):
        lo = scene["start"]
        hi = scene["end"]
        last = i == len(ranges) - 1
        chunk = [w["word"] for w in words if (lo - 0.05) <= w["start"] < (hi + (1 if last else 0))]
        voices.append(" ".join(chunk))

    changed = 0
    if storyboard_path.exists():
        sb = json.loads(storyboard_path.read_text(encoding="utf-8"))
        scenes = sb.get("scenes", [])
        for i, scene in enumerate(scenes):
            if i < len(voices) and voices[i]:
                scene["voice"] = voices[i]
                changed += 1
        storyboard_path.write_text(json.dumps(sb, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"OK storyboard.json -> {changed} veus actualitzades.")
    else:
        print("AVÍS: no hi ha storyboard.json; actualitzo només guio_actual.md.")

    n = replace_voice_lines(script_path, voices)
    print(f"OK guio_actual.md -> {n} blocs **VEU:** actualitzats.")
    print("Següent: npm run validate:storyboard && npm run validate:alignment && npm run timing")


if __name__ == "__main__":
    main()
