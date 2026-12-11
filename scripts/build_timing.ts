#!/usr/bin/env node
/**
 * Genera un `timing.json` a partir del guió/storyboard i els timestamps de Whisper.
 *
 *   npx tsx scripts/build_timing.ts
 *   npx tsx scripts/build_timing.ts --storyboard guions/storyboard.json --out src/generated/mi-video.timing.json
 *
 * Reutiliza `src/lib/align.ts` (Needleman-Wunsch) para alinear guion ↔ voz. Si falta
 * `storyboard.json`, cae a los bloques `**VEU:**` de `guio_actual.md`.
 * Salida: escenas con start/end reales, SFX anclados, `keys` (keyword → s),
 * `exactRatio` y `missingKeywords`. Es un artefacto de apoyo: Remotion no lo lee.
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {alignScript} from "../src/lib/align";
import type {Storyboard, StoryboardScene, Timestamps} from "../src/lib/types";

const args = process.argv.slice(2);
const getArg = (name: string, fallback: string): string => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const storyboardPath = resolve(getArg("--storyboard", "guions/storyboard.json"));
const timestampsPath = resolve(getArg("--timestamps", "public/audio/timestamps.json"));
const scriptPath = resolve(getArg("--script", "guions/guio_actual.md"));
const outPath = resolve(getArg("--out", "src/generated/timing.json"));

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

const scenesFromScript = (): StoryboardScene[] => {
  const md = readFileSync(scriptPath, "utf8");
  const voices = [...md.matchAll(/^\s*-\s*\*\*VEU:\*\*\s*["“]?(.+?)["”]?\s*$/gm)]
    .map((match) => match[1].trim())
    .filter(Boolean);
  return voices.map((voice, i) => ({id: `bloc-${i + 1}`, start: 0, duration: 0, voice, sfx: []}));
};

if (!existsSync(timestampsPath)) {
  console.error(`ERROR: no existeix ${timestampsPath}. Executa scripts/transcribe.py.`);
  process.exit(1);
}

const timestamps = readJson<Timestamps>(timestampsPath);

let scenes: StoryboardScene[];
let source: string;
if (existsSync(storyboardPath)) {
  const storyboard = readJson<Storyboard>(storyboardPath);
  scenes = storyboard.scenes ?? [];
  source = storyboardPath;
} else if (existsSync(scriptPath)) {
  scenes = scenesFromScript();
  source = scriptPath;
} else {
  console.error(`ERROR: no trobo ni ${storyboardPath} ni ${scriptPath}.`);
  process.exit(1);
}

if (!scenes.length) {
  console.error(`ERROR: ${source} no té escenes ni blocs **VEU:**.`);
  process.exit(1);
}

const result = alignScript(timestamps.words, scenes, timestamps.duration);

const keys: Record<string, number> = {};
for (const cue of result.sfx) keys[cue.keyword] = Number(cue.time.toFixed(3));

const payload = {
  generatedAt: new Date().toISOString(),
  source,
  audio: timestamps.audio ?? null,
  duration: Number(timestamps.duration.toFixed(3)),
  exactRatio: Number(result.exactRatio.toFixed(4)),
  missingKeywords: result.missingKeywords,
  scenes: result.scenes.map((s) => ({
    id: s.scene.id,
    start: Number(s.start.toFixed(3)),
    end: Number(s.end.toFixed(3)),
    voice: s.scene.voice,
  })),
  sfx: result.sfx.map((s) => ({keyword: s.keyword, file: s.file, time: Number(s.time.toFixed(3)), exact: s.exact})),
  keys,
};

mkdirSync(dirname(outPath), {recursive: true});
writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`OK -> ${outPath}`);
console.log(`   ${payload.scenes.length} escenes · ${payload.sfx.length} SFX · exactitud ${(payload.exactRatio * 100).toFixed(1)}%`);
if (result.missingKeywords.length) {
  console.warn(`   AVÍS: claus no trobades al guió: ${result.missingKeywords.join(", ")}`);
}
