#!/usr/bin/env node
/**
 * QC automàtic d'un render de Remotion.
 *
 *   node scripts/qc.mjs --video out/Reel-FINAL.mp4
 *   node scripts/qc.mjs --video out/Reel-FINAL.mp4 --out out/qc.json
 *   node scripts/qc.mjs --video out/Reel-FINAL.mp4 --stills
 *
 * Comprova durada vs. última paraula, resolució, fps, negres reals, silencis,
 * loudness integrat, existència dels SFX i que cada clau del storyboard estigui
 * ancorada a una paraula real de la veu. `--stills` extreu captures (ffmpeg) als
 * moments de les claus. Els avisos no fan fallar el procés; els errors greus sí (exit 1).
 */
import {execFileSync, spawnSync} from "node:child_process";
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const video = resolve(getArg("--video", "out/Reel-FINAL.mp4"));
const timestampsPath = resolve(getArg("--timestamps", "public/audio/timestamps.json"));
const outPath = getArg("--out", null);
const sfxDir = resolve(getArg("--sfx", "public/sfx"));
const storyboardPath = resolve(getArg("--storyboard", "guions/storyboard.json"));
const wantStills = args.includes("--stills");
const stillsDir = resolve(getArg("--stills-dir", "out/qc-stills"));
/** minúscules sense accents ni puntuació (mateixa lògica que src/lib/align.ts). */
const normalizeWord = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

if (!existsSync(video)) {
  console.error(`ERROR: no existeix el vídeo ${video}`);
  process.exit(1);
}

const run = (bin, argv) => {
  const proc = spawnSync(bin, argv, {encoding: "utf8"});
  return `${proc.stdout ?? ""}\n${proc.stderr ?? ""}`;
};

const probe = JSON.parse(
  execFileSync("ffprobe", [
    "-v", "error", "-print_format", "json", "-show_format", "-show_streams", video,
  ], {encoding: "utf8"}),
);

const videoStream = probe.streams?.find((s) => s.codec_type === "video");
const audioStream = probe.streams?.find((s) => s.codec_type === "audio");
if (!videoStream) {
  console.error("ERROR: el fitxer no té stream de vídeo.");
  process.exit(1);
}

const [num, den] = String(videoStream.r_frame_rate ?? "0/1").split("/").map(Number);
const fps = den ? num / den : 0;
const duration = Number(probe.format?.duration ?? videoStream.duration ?? 0);
const checks = [];
const errors = [];
const warnings = [];

const add = (name, ok, detail, fatal = false) => {
  checks.push({name, ok, detail});
  if (!ok) (fatal ? errors : warnings).push(`${name}: ${detail}`);
};

add("resolución", videoStream.width === 1080 && videoStream.height === 1920, `${videoStream.width}x${videoStream.height}`, true);
add("fps", Math.abs(fps - 60) < 0.01, `${fps.toFixed(3)} fps`, false);

let ts = null;
if (existsSync(timestampsPath)) {
  ts = JSON.parse(readFileSync(timestampsPath, "utf8"));
  const last = (ts.words ?? []).reduce((m, w) => Math.max(m, Number(w.end) || 0), 0);
  const diff = duration - last;
  add("duración vs. última palabra", diff >= -0.15 && diff <= 1.5, `${duration.toFixed(2)}s vs ${last.toFixed(2)}s (${diff >= 0 ? "+" : ""}${diff.toFixed(2)}s)`, Math.abs(diff) > 2);
} else {
  warnings.push(`no existeix ${timestampsPath}; no puc comprovar la durada contra la veu`);
}

const black = run("ffmpeg", [
  "-hide_banner", "-nostats", "-i", video,
  "-vf", "blackdetect=d=0.2:pix_th=0.02", "-an", "-f", "null", "-",
]);
const blackIntervals = [...black.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)]
  .map((m) => ({start: Number(m[1]), end: Number(m[2])}))
  .filter((x) => x.end - x.start >= 0.2);
add("negres reals", blackIntervals.length === 0, blackIntervals.length ? `${blackIntervals.length} tram(s) de negre pur` : "cap", true);

if (audioStream) {
  const silence = run("ffmpeg", [
    "-hide_banner", "-nostats", "-i", video,
    "-af", "silencedetect=noise=-50dB:d=0.5", "-f", "null", "-",
  ]);
  const silences = [...silence.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  add("silenci", silences.length === 0, silences.length ? `${silences.length} tram(s) de silenci` : "cap", false);

  const loud = run("ffmpeg", [
    "-hide_banner", "-nostats", "-i", video,
    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-",
  ]);
  const blocks = [...loud.matchAll(/\{[\s\S]*?\}/g)];
  if (blocks.length) {
    const measured = JSON.parse(blocks[blocks.length - 1][0]);
    const lufs = Number(measured.input_i);
    add("loudness", lufs >= -16 && lufs <= -12, `${lufs.toFixed(1)} LUFS (objetivo -14)`, false);
  } else {
    warnings.push("no he podido medir loudness");
  }
} else {
  warnings.push("el vídeo no tiene pista de audio");
}

const expectedSfx = ["pop", "whoosh", "click", "impact", "alert", "keyboard", "swipe"];
const missing = expectedSfx.filter((name) => !existsSync(resolve(sfxDir, `${name}.wav`)));
add("SFX", missing.length === 0, missing.length ? `faltan ${missing.join(", ")}` : "5/5 presentes", true);

const keywordCues = [];
if (existsSync(storyboardPath)) {
  const sb = JSON.parse(readFileSync(storyboardPath, "utf8"));
  for (const scene of sb.scenes ?? []) {
    for (const cue of scene.sfx ?? []) {
      const needle = normalizeWord(cue.keyword);
      const word = (ts?.words ?? []).find((x) => {
        const n = normalizeWord(x.word);
        return n && (n.startsWith(needle) || needle.startsWith(n));
      });
      keywordCues.push({keyword: cue.keyword, scene: scene.id, time: word ? Number(word.start) : null});
    }
  }
  const lost = keywordCues.filter((k) => k.time === null).map((k) => `${k.keyword} (${k.scene})`);
  add(
    "claves SFX vs. voz",
    lost.length === 0,
    lost.length ? `no encontradas en la voz: ${lost.join(", ")}` : `${keywordCues.length} clave(s) ancladas a una palabra real`,
    false,
  );
} else {
  warnings.push(`no existeix ${storyboardPath}; no comprobo les claus d'SFX`);
}

// Picos de SFX frente a la voz: avisar si un SFX salta > 6 dB sobre el nivel de voz de sus vecinos.
if (audioStream && ts !== null && keywordCues.length) {
  const parsePeakDb = (out) => {
    const max = out.match(/max_volume:\s*(-?[\d.]+)\s+dB/);
    if (max) {
      const v = Number(max[1]);
      if (Number.isFinite(v) && v !== -Infinity) return v;
    }
    const rms = out.match(/RMS level dB:\s*(-?[\d.]+)/);
    return rms ? Number(rms[1]) : null;
  };
  const peakAt = (t) => {
    const s = Math.max(0, t);
    if (s >= duration) return null;
    const w = Math.min(0.06, duration - s);
    const out = run("ffmpeg", [
      "-hide_banner", "-nostats", "-ss", s.toFixed(3), "-t", w.toFixed(3), "-i", video,
      "-af", "astats=metadata=0:reset=1", "-vn", "-f", "null", "-",
    ]);
    return parsePeakDb(out);
  };

  const jumpCues = [];
  for (const k of keywordCues) {
    if (k.time === null || k.time === undefined) continue;
    const sfxPeak = peakAt(k.time);
    if (sfxPeak === null) continue;
    const neigh = [k.time - 0.095, k.time + 0.08]
      .map((t) => peakAt(Math.max(0, t)))
      .filter((v) => v !== null);
    if (!neigh.length) continue;
    const voicePeak = neigh.reduce((a, b) => a + b, 0) / neigh.length;
    const delta = sfxPeak - voicePeak;
    if (delta > 6) jumpCues.push(`${k.keyword} (${k.scene}) @ ${k.time.toFixed(2)}s: +${delta.toFixed(1)} dB`);
  }
  add(
    "picos SFX vs. voz",
    jumpCues.length === 0,
    jumpCues.length ? `${jumpCues.length} SFX saltan > 6 dB: ${jumpCues.join("; ")}` : `${keywordCues.length} SFX revisadas, cap salt > 6 dB`,
    false,
  );
}

const stills = [];
if (wantStills) {
  mkdirSync(stillsDir, {recursive: true});
  const rawTimes = keywordCues.length
    ? keywordCues.map((k) => k.time).filter((x) => x !== null)
    : [0.5, duration * 0.25, duration * 0.5, duration * 0.75];
  const times = [...new Set(rawTimes.map((x) => Math.max(0, Math.min(duration - 0.05, x)).toFixed(2)))].slice(0, 8);
  times.forEach((time, i) => {
    const file = resolve(stillsDir, `still-${String(i).padStart(2, "0")}-${time}s.png`);
    try {
      execFileSync("ffmpeg", ["-y", "-ss", time, "-i", video, "-frames:v", "1", file], {stdio: "ignore"});
      stills.push(file);
    } catch {
      warnings.push(`no he podido extraer still en ${time}s`);
    }
  });
  warnings.push(`stills -> ${stillsDir} (${stills.length})`);
}

const result = {
  video,
  duration: Number(duration.toFixed(3)),
  width: videoStream.width,
  height: videoStream.height,
  fps: Number(fps.toFixed(3)),
  audio: Boolean(audioStream),
  storyboard: existsSync(storyboardPath) ? storyboardPath : null,
  keywordCues,
  stills,
  checks,
  warnings,
  errors,
};

console.log(JSON.stringify(result, null, 2));
if (outPath) {
  writeFileSync(resolve(outPath), `${JSON.stringify(result, null, 2)}\n`);
  console.log(`\nQC -> ${resolve(outPath)}`);
}
if (errors.length) {
  console.error("\nERRORES:\n" + errors.map((e) => ` - ${e}`).join("\n"));
  process.exit(1);
}
