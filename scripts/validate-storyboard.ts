#!/usr/bin/env node
/**
 * Valida el storyboard del vídeo actual antes de tocar Remotion.
 *
 *   npx tsx scripts/validate-storyboard.ts
 *   npx tsx scripts/validate-storyboard.ts guions/storyboard.json guions/guio_actual.md
 *   npx tsx scripts/validate-storyboard.ts --allow-missing
 *
 * Comprueba:
 *  - esquema de `src/lib/types.ts` (Storyboard / StoryboardScene)
 *  - ids de escena únicos
 *  - nombres de SFX permitidos
 *  - que cada keyword de SFX aparezca en la voz de su escena
 *  - que las voces coincidan, en orden, con los bloques `**VEU:**` de guio_actual.md
 *  - (v2) campos look/backdrop/characters/props/cabra/nous y AVISA de los assets que faltan en el kit
 *    (detalle y orden de implementación: `npm run assets:check`)
 */
import {existsSync, readFileSync} from "node:fs";
import {resolve} from "node:path";
import {normalize} from "../src/lib/align";
import {checkAssets} from "./assets-core";
import {MASCOTA_ROLES} from "../src/lib/v2/catalog";

const SFX_FILES = ["pop", "whoosh", "click", "impact", "alert", "keyboard", "swipe"] as const;
const MAX_SECONDS = 80; // VIDEO.maxSeconds

const args = process.argv.slice(2);
const allowMissing = args.includes("--allow-missing");
const positional = args.filter((arg) => !arg.startsWith("--"));
const storyboardPath = resolve(positional[0] ?? "guions/storyboard.json");
const scriptPath = resolve(positional[1] ?? "guions/guio_actual.md");

const readText = (path: string): string => {
  try {
    return readFileSync(path, "utf8");
  } catch (err) {
    console.error(`ERROR: no puc llegir ${path}: ${(err as Error).message}`);
    process.exit(1);
  }
};

const readJson = (path: string): unknown => {
  try {
    return JSON.parse(readText(path)) as unknown;
  } catch (err) {
    console.error(`ERROR: JSON invàlid a ${path}: ${(err as Error).message}`);
    process.exit(1);
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === "string";

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString);

const normalizeVoice = (value: string): string =>
  value.replace(/[“”"]/g, "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();

const scriptVoices = (): string[] => {
  if (!existsSync(scriptPath)) {
    console.error(`ERROR: no existeix ${scriptPath}. Fase 1 ha de generar el guió.`);
    process.exit(1);
  }
  const md = readText(scriptPath);
  return [...md.matchAll(/^\s*-\s*\*\*VEU:\*\*\s*["“]?(.+?)["”]?\s*$/gm)]
    .map((match) => match[1].trim())
    .filter(Boolean);
};

if (!existsSync(storyboardPath)) {
  if (allowMissing) {
    console.log(`SKIP: no hi ha ${storyboardPath}.`);
    process.exit(0);
  }
  console.error(
    `ERROR: no existeix ${storyboardPath}. Fase 1 ha de generar guio_actual.md i storyboard.json junts.`,
  );
  console.error("Per validar només la veu d'un vídeo antic: npx tsx scripts/validate-alignment.ts --from-script");
  process.exit(1);
}

const data = readJson(storyboardPath);
const errors: string[] = [];

if (!isRecord(data)) {
  console.error(`ERROR: ${storyboardPath} ha de contenir un objecte JSON.`);
  process.exit(1);
}

if (!isString(data.title) || !data.title.trim()) errors.push("title ha de ser un string no buit");
if (!isNumber(data.width) || data.width <= 0) errors.push("width ha de ser un número positiu");
if (!isNumber(data.height) || data.height <= 0) errors.push("height ha de ser un número positiu");
if (!isNumber(data.fps) || data.fps <= 0) errors.push("fps ha de ser un número positiu");
if (!isNumber(data.durationTotal) || data.durationTotal <= 0) {
  errors.push("durationTotal ha de ser un número positiu");
} else if (data.durationTotal > MAX_SECONDS) {
  errors.push(`durationTotal ${data.durationTotal}s supera el límit de ${MAX_SECONDS}s`);
}
if (!isStringArray(data.transitions)) errors.push("transitions ha de ser un array de strings");
if (!isString(data.visualStyle) || !data.visualStyle.trim()) {
  errors.push("visualStyle ha de ser un string no buit");
}
if (!isStringArray(data.colorPalette)) errors.push("colorPalette ha de ser un array de strings");
if (data.mascota !== undefined) {
  if (!isRecord(data.mascota) || typeof data.mascota.apareix !== "boolean") {
    errors.push("mascota ha de ser {apareix: boolean, nota?: string}");
  } else if (data.mascota.nota !== undefined && !isString(data.mascota.nota)) {
    errors.push("mascota.nota ha de ser un string");
  } else if (data.mascota.rol !== undefined && !(isString(data.mascota.rol) && (MASCOTA_ROLES as readonly string[]).includes(data.mascota.rol))) {
    errors.push(`mascota.rol ha de ser un de: ${MASCOTA_ROLES.join(", ")}`);
  }
}
if (data.version !== undefined && data.version !== 2) errors.push("version ha de ser 2 (o absent per a storyboards antics)");
if (data.nous !== undefined) {
  if (!Array.isArray(data.nous)) errors.push("nous ha de ser un array de {tipus, id, descripcio}");
  else data.nous.forEach((n, i) => {
    if (!isRecord(n) || !isString(n.tipus) || !isString(n.id) || !isString(n.descripcio)) errors.push(`nous[${i}] ha de ser {tipus, id, descripcio}`);
  });
}

const rawScenes = data.scenes;
if (!Array.isArray(rawScenes) || rawScenes.length === 0) {
  errors.push("scenes ha de ser un array no buit");
}

type CheckedScene = {id: string; voice: string};
const checkedScenes: CheckedScene[] = [];
const ids = new Set<string>();

if (Array.isArray(rawScenes)) {
  rawScenes.forEach((raw, index) => {
    const where = `scenes[${index}]`;
    if (!isRecord(raw)) {
      errors.push(`${where} ha de ser un objecte`);
      return;
    }

    const id = isString(raw.id) ? raw.id.trim() : "";
    const voice = isString(raw.voice) ? raw.voice.trim() : "";
    if (!id) errors.push(`${where}.id ha de ser un string no buit`);
    if (id && ids.has(id)) errors.push(`${where}.id duplicat: "${id}"`);
    if (id) ids.add(id);
    if (!voice) errors.push(`${where}.voice ha de ser un string no buit`);
    if (!isNumber(raw.start) || raw.start < 0) errors.push(`${where}.start ha de ser un número >= 0`);
    if (!isNumber(raw.duration) || raw.duration <= 0) errors.push(`${where}.duration ha de ser un número > 0`);
    if (raw.visual !== undefined && !isString(raw.visual)) errors.push(`${where}.visual ha de ser un string`);
    if (raw.visuals !== undefined && !isStringArray(raw.visuals)) {
      errors.push(`${where}.visuals ha de ser un array de strings`);
    }
    if (raw.details !== undefined && !isString(raw.details)) errors.push(`${where}.details ha de ser un string`);
    if (raw.look !== undefined && raw.look !== "story" && raw.look !== "math") errors.push(`${where}.look ha de ser "story" o "math"`);
    if (raw.backdrop !== undefined && !isString(raw.backdrop)) errors.push(`${where}.backdrop ha de ser un string`);
    if (raw.props !== undefined && !isStringArray(raw.props)) errors.push(`${where}.props ha de ser un array de strings`);
    if (raw.characters !== undefined) {
      if (!Array.isArray(raw.characters)) errors.push(`${where}.characters ha de ser un array`);
      else raw.characters.forEach((ch, ci) => {
        if (!isRecord(ch) || !isString(ch.kind)) errors.push(`${where}.characters[${ci}] ha de tenir kind (string)`);
        else if (ch.expressions !== undefined && !isStringArray(ch.expressions)) errors.push(`${where}.characters[${ci}].expressions ha de ser array de strings`);
      });
    }
    if (raw.cabra !== undefined && !isRecord(raw.cabra)) errors.push(`${where}.cabra ha de ser un objecte {rol?, gestures?, expressions?}`);

    const sfx = raw.sfx;
    if (!Array.isArray(sfx)) {
      errors.push(`${where}.sfx ha de ser un array`);
    } else {
      sfx.forEach((cue, cueIndex) => {
        const cueWhere = `${where}.sfx[${cueIndex}]`;
        if (!isRecord(cue)) {
          errors.push(`${cueWhere} ha de ser un objecte`);
          return;
        }
        const keyword = isString(cue.keyword) ? cue.keyword.trim() : "";
        const file = cue.file;
        if (!keyword) errors.push(`${cueWhere}.keyword ha de ser un string no buit`);
        if (!isString(file) || !SFX_FILES.includes(file as (typeof SFX_FILES)[number])) {
          errors.push(`${cueWhere}.file ha de ser un de: ${SFX_FILES.join(", ")}`);
        }
        if (keyword && voice && !normalize(voice).includes(normalize(keyword))) {
          errors.push(`${cueWhere}.keyword "${keyword}" no apareix a la veu de ${id || where}`);
        }
      });
    }

    if (id && voice) checkedScenes.push({id, voice});
  });
}

const voices = scriptVoices();
if (voices.length !== checkedScenes.length) {
  errors.push(
    `storyboard té ${checkedScenes.length} escenes amb veu, però ${scriptPath} té ${voices.length} blocs **VEU:**`,
  );
} else {
  checkedScenes.forEach((scene, index) => {
    if (normalizeVoice(scene.voice) !== normalizeVoice(voices[index])) {
      errors.push(
        `scenes[${index}] (${scene.id}) no coincideix amb el bloc ${index + 1} de ${scriptPath}`,
      );
    }
  });
}

if (errors.length) {
  console.error(`ERROR: ${storyboardPath} no és vàlid (${errors.length} problema/es):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const assets = checkAssets(data);
for (const w of assets.warnings) console.log(`AVÍS (estètica v2): ${w}`);
if (assets.missing.length) {
  console.log(`AVÍS: falten ${assets.missing.length} asset(s) al kit: ${assets.missing.map((m) => `${m.tipus}:${m.id}`).join(", ")}`);
  console.log("      → executa `npm run assets:check` (genera guions/assets_pendents.md = ordre per a la Fase 3 · PAS 0).");
}
console.log(`OK: ${storyboardPath} vàlid (${checkedScenes.length} escenes, ${voices.length} veus${assets.isV2 ? ", v2" : ""}).`);
