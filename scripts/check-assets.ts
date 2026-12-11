#!/usr/bin/env node
/**
 * Detecta recursos visuals que el storyboard demana i que el kit v2 encara no té.
 *
 *   npm run assets:check                       # guions/storyboard.json → guions/assets_pendents.md
 *   npx tsx scripts/check-assets.ts other.json --no-fail
 *
 * Sortida: llista per pantalla + `guions/assets_pendents.md` (ordre de la Fase 3 · PAS 0).
 * Codi de sortida 2 si falten assets (excepte amb --no-fail), perquè l'agent no passi a la Fase 3 sense resoldre-ho.
 */
import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {checkAssets, pendingMarkdown} from "./assets-core";

const args = process.argv.slice(2);
const noFail = args.includes("--no-fail");
const positional = args.filter((a) => !a.startsWith("--"));
const sbPath = resolve(positional[0] ?? "guions/storyboard.json");
const outPath = resolve(positional[1] ?? "guions/assets_pendents.md");

if (!existsSync(sbPath)) {
  console.error(`ERROR: no existeix ${sbPath}`);
  process.exit(1);
}
const sb = JSON.parse(readFileSync(sbPath, "utf8")) as {title?: string};
const report = checkAssets(sb);
writeFileSync(outPath, pendingMarkdown(sb.title ?? "vídeo", report.missing), "utf8");

for (const w of report.warnings) console.log(`AVÍS: ${w}`);
if (!report.missing.length) {
  console.log(`OK: cap asset pendent (${report.isV2 ? "storyboard v2" : "storyboard legacy"}). → ${outPath}`);
  process.exit(0);
}
console.log(`\nFALTEN ${report.missing.length} ASSET(S) AL KIT:`);
for (const m of report.missing) {
  console.log(`  - ${m.tipus}: ${m.id}  [${m.escenes.join(", ") || "nous"}]${m.descripcio ? `  — ${m.descripcio}` : "  — (sense descripció a nous)"}`);
}
console.log(`\nOrdre d'implementació escrita a ${outPath}.`);
console.log("Opcions: (a) implementar-los ara, abans de gravar; (b) deixar-los com a PAS 0 obligatori de la Fase 3.");
process.exit(noFail ? 0 : 2);
