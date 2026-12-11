#!/usr/bin/env node
/**
 * Valida l'alineació guió ↔ Whisper sense renderitzar.
 *
 *   npx tsx scripts/validate-alignment.ts
 *   npx tsx scripts/validate-alignment.ts guions/storyboard.json public/audio/timestamps.json
 *   npx tsx scripts/validate-alignment.ts --from-script
 *
 * Si no hi ha storyboard, valida només la veu contra guio_actual.md i avisa
 * que els SFX no s'han validat. Exit 1 si l'exactitud baixa de 0,85 o si falta
 * alguna paraula clau d'un SFX.
 */
import {existsSync, readFileSync} from "node:fs";
import {resolve} from "node:path";
import {alignScript} from "../src/lib/align";
import type {Storyboard, StoryboardScene, Timestamps} from "../src/lib/types";

const args = process.argv.slice(2);
const fromScript = args.includes("--from-script");
const positional = args.filter((arg) => !arg.startsWith("--"));
const storyboardPath = resolve(positional[0] ?? "guions/storyboard.json");
const timestampsPath = resolve(positional[1] ?? "public/audio/timestamps.json");
const scriptPath = resolve("guions/guio_actual.md");
const hasStoryboard = existsSync(storyboardPath);

const readJson = <T>(path: string): T => {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch (err) {
    console.error(`ERROR: no puc llegir ${path}: ${(err as Error).message}`);
    process.exit(1);
  }
};

const storyboard = !fromScript && hasStoryboard ? readJson<Storyboard>(storyboardPath) : null;
if (storyboard && (!Array.isArray(storyboard.scenes) || storyboard.scenes.length === 0)) {
  console.error(`ERROR: ${storyboardPath} no té escenes vàlides.`);
  process.exit(1);
}

const timestamps = readJson<Timestamps>(timestampsPath);

const scenesFromScript = (path: string): StoryboardScene[] => {
  if (!existsSync(path)) return [];
  const md = readFileSync(path, "utf8");
  const voices = [...md.matchAll(/^\s*-\s*\*\*VEU:\*\*\s*["“]?(.+?)["”]?\s*$/gm)]
    .map((m) => m[1].trim())
    .filter(Boolean);
  return voices.map((voice, i) => ({
    id: `bloc-${i + 1}`,
    start: 0,
    duration: 0,
    voice,
    sfx: [],
  }));
};

let scenes: StoryboardScene[];
let source: string;
if (fromScript || !storyboard) {
  scenes = scenesFromScript(scriptPath);
  source = scriptPath;
  if (!fromScript && !hasStoryboard) {
    console.warn(
      `AVISO: no hi ha ${storyboardPath}. Valido només la veu contra ${scriptPath}; els SFX no es validen.`,
    );
  }
} else {
  scenes = storyboard.scenes;
  source = storyboardPath;
}

if (!scenes.length) {
  console.error(`ERROR: no hi ha escenes per validar a ${source}.`);
  process.exit(1);
}

let result = alignScript(timestamps.words, scenes, timestamps.duration);

const scriptScenes = scenesFromScript(scriptPath);
if (!fromScript && result.exactRatio < 0.5 && scriptScenes.length) {
  const alt = alignScript(timestamps.words, scriptScenes, timestamps.duration);
  if (alt.exactRatio > result.exactRatio) {
    console.warn(`AVISO: storyboard desactualizado (${(result.exactRatio * 100).toFixed(1)}%). Valido contra ${scriptPath}.`);
    scenes = scriptScenes;
    source = scriptPath;
    result = alt;
  }
}

console.log(`Guió:     ${source}`);
console.log(`Veu:      ${timestampsPath} (${timestamps.duration.toFixed(2)}s)`);
console.log(`Exactitud: ${(result.exactRatio * 100).toFixed(1)}% de tokens reconeguts`);
console.log("");
console.log("Escenes:");
for (const item of result.scenes) {
  console.log(`  ${item.scene.id.padEnd(16)} ${item.start.toFixed(2).padStart(6)}s → ${item.end.toFixed(2).padStart(6)}s  ${item.scene.voice.slice(0, 52)}`);
}
console.log("");
console.log("SFX:");
if (!result.sfx.length) console.log("  (sin SFX definidos en el storyboard/guion)");
for (const item of result.sfx) {
  console.log(`  ${item.time.toFixed(2).padStart(6)}s  ${item.file.padEnd(7)}  ${item.keyword}${item.exact ? "" : "  (aproximat)"}`);
}

if (result.missingKeywords.length) {
  console.error("\nERROR: paraules clau no trobades al guió:");
  for (const key of result.missingKeywords) console.error(`  - ${key}`);
}
if (result.exactRatio < 0.85) {
  console.error(`\nERROR: exactitud ${(result.exactRatio * 100).toFixed(1)}% < 85%. Revisa la veu o el guió.`);
}
if (result.missingKeywords.length || result.exactRatio < 0.85) process.exit(1);

console.log("\nOK: alineació vàlida.");
