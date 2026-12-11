/**
 * Nucli compartit de detecció de recursos visuals (personatges, escenaris, props, expressions,
 * estats i gestos de la cabra) que el storyboard demana i que el kit encara NO implementa.
 * L'usen `scripts/check-assets.ts` (npm run assets:check) i `scripts/validate-storyboard.ts`.
 */
import {
  BACKDROP_KINDS, BODY_STATES, CABRA_GESTURES, CHARACTER_KINDS, EXPRESSIONS, FRAMINGS, PROP_KINDS, SCENE_LOOKS,
  WHERE_TO_IMPLEMENT, type AssetType,
} from "../src/lib/v2/catalog";

export type MissingAsset = {tipus: AssetType; id: string; escenes: string[]; descripcio?: string; declarat: boolean};
export type AssetReport = {missing: MissingAsset[]; warnings: string[]; isV2: boolean};

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : typeof v === "string" ? [v] : []);

const CATALOG: Record<AssetType, readonly string[]> = {
  personatge: CHARACTER_KINDS,
  escenari: BACKDROP_KINDS,
  prop: PROP_KINDS,
  expressio: EXPRESSIONS,
  estat: BODY_STATES,
  gest: CABRA_GESTURES,
};

export const checkAssets = (sb: unknown): AssetReport => {
  const warnings: string[] = [];
  const found = new Map<string, MissingAsset>();
  if (!isRec(sb)) return {missing: [], warnings: ["storyboard no és un objecte"], isV2: false};
  const isV2 = sb.version === 2;

  const declared = new Map<string, string>();
  for (const n of Array.isArray(sb.nous) ? sb.nous : []) {
    if (isRec(n) && typeof n.tipus === "string" && typeof n.id === "string") declared.set(`${n.tipus}:${n.id}`, typeof n.descripcio === "string" ? n.descripcio : "");
  }

  const need = (tipus: AssetType, id: string, scene: string) => {
    if (!id) return;
    if ((CATALOG[tipus] as readonly string[]).includes(id)) return;
    const key = `${tipus}:${id}`;
    const cur = found.get(key) ?? {tipus, id, escenes: [], declarat: declared.has(key), descripcio: declared.get(key) || undefined};
    if (!cur.escenes.includes(scene)) cur.escenes.push(scene);
    found.set(key, cur);
  };

  // declarats explícitament a `nous` (encara que cap escena els referenciï)
  declared.forEach((desc, key) => {
    const [tipus, id] = key.split(":") as [AssetType, string];
    if (!(tipus in CATALOG)) {
      warnings.push(`nous: tipus "${tipus}" desconegut (usa: ${Object.keys(CATALOG).join(", ")})`);
      return;
    }
    if ((CATALOG[tipus] as readonly string[]).includes(id)) {
      warnings.push(`nous: ${tipus} "${id}" ja existeix al kit; treu-lo de "nous"`);
      return;
    }
    found.set(key, {tipus, id, escenes: [], declarat: true, descripcio: desc || undefined});
  });

  const scenes = Array.isArray(sb.scenes) ? sb.scenes : [];
  let storyScenes = 0;
  let mathScenes = 0;
  scenes.forEach((raw, i) => {
    if (!isRec(raw)) return;
    const id = typeof raw.id === "string" ? raw.id : `scenes[${i}]`;
    const look = typeof raw.look === "string" ? raw.look : undefined;
    if (look && !(SCENE_LOOKS as readonly string[]).includes(look)) warnings.push(`${id}: look "${look}" no vàlid (story|math)`);
    if (isV2 && !look) warnings.push(`${id}: falta "look" ("story" per hook/història, "math" per simulació)`);
    if (look === "story") storyScenes++;
    if (look === "math") mathScenes++;

    if (typeof raw.backdrop === "string") need("escenari", raw.backdrop, id);
    else if (look === "story") warnings.push(`${id}: escena story sense "backdrop" (escenari a pantalla completa)`);

    const chars = Array.isArray(raw.characters) ? raw.characters : [];
    if (look === "story" && chars.length === 0 && !isRec(raw.cabra)) warnings.push(`${id}: escena story sense personatges ni cabra (han de sortir grans i en moviment)`);
    chars.forEach((ch) => {
      if (!isRec(ch)) return;
      if (typeof ch.kind === "string") need("personatge", ch.kind, id);
      if (typeof ch.framing === "string" && !(FRAMINGS as readonly string[]).includes(ch.framing)) warnings.push(`${id}: framing "${ch.framing}" no vàlid (full|bust|face)`);
      const ex = strs(ch.expressions);
      ex.forEach((e) => need("expressio", e, id));
      strs(ch.states).forEach((s) => need("estat", s, id));
      if (look === "story" && ex.length < 2) warnings.push(`${id}: personatge "${String(ch.kind)}" amb < 2 expressions; canvia-les cada 1-2 s per retenir`);
    });
    strs(raw.props).forEach((p) => need("prop", p, id));
    if (isRec(raw.cabra)) {
      strs(raw.cabra.gestures).forEach((g) => need("gest", g, id));
      strs(raw.cabra.expressions).forEach((e) => need("expressio", e, id));
    }
  });

  if (isV2) {
    if (storyScenes === 0) warnings.push("cap escena story: el hook ha de ser una escena story amb personatges grans");
    if (mathScenes === 0) warnings.push("cap escena math: la part matemàtica ha de tenir simulació (fons negre neó)");
    const first = scenes[0];
    if (isRec(first) && first.look !== "story") warnings.push(`la primera escena (${String(first.id)}) hauria de ser story (hook amb personatges)`);
  }
  return {missing: [...found.values()], warnings, isV2};
};

/** Ordre d'implementació per a la Fase 3 (PAS 0) en markdown. */
export const pendingMarkdown = (title: string, missing: MissingAsset[]): string => {
  if (!missing.length) return `# Assets pendents — ${title}\n\nCap. Tots els personatges, escenaris, props, expressions, estats i gestos ja existeixen al kit.\n`;
  const lines = [
    `# Assets pendents — ${title}`,
    "",
    "> Generat per `npm run assets:check`. **Fase 3 · PAS 0 (obligatori abans del PAS 1):** implementar al kit",
    "> cada recurs d'aquesta llista, afegir-lo al catàleg i comprovar `npx tsc --noEmit` + `npm run assets:check` (ha de donar 0).",
    "> Estil: cartoon pla, contorn gruixut `S.ink`, colors vius, SVG procedimental determinista en `t` (cap asset extern ni fotorealisme).",
    "",
  ];
  missing.forEach((m, i) => {
    lines.push(`## ${i + 1}. ${m.tipus}: \`${m.id}\``);
    lines.push(`- On: ${WHERE_TO_IMPLEMENT[m.tipus]}`);
    lines.push(`- Escenes: ${m.escenes.length ? m.escenes.join(", ") : "(declarat a nous)"}`);
    lines.push(`- Descripció: ${m.descripcio ?? "**FALTA** — afegeix-la a `nous` del storyboard"}`);
    if (m.tipus === "personatge") lines.push("- Pista: normalment n'hi ha prou amb una entrada nova a `OUTFITS` (top/hat/hair/acc/colors); si cal una peça nova (barret, roba, accessori), afegeix-la a `Hat`/`Top`/`Accessories`.");
    if (m.tipus === "escenari") lines.push("- Pista: component `React.FC<BP>` amb 2-4 capes `<Layer depth>` (paral·latge) + vida ambiental (núvols, llums, partícules); reutilitza `Buildings`, `Clouds`, `Waves`, `Planks`, `Shelf`, `Plant`.");
    lines.push("");
  });
  lines.push("Ordre per a l'agent (copiar a la Fase 3):");
  lines.push("```");
  lines.push(`Fase 3 · PAS 0: implementa al kit v2 els assets de guions/assets_pendents.md (${missing.map((m) => `${m.tipus}:${m.id}`).join(", ")}), afegeix-los a src/lib/v2/catalog.ts, i verifica amb npx tsc --noEmit i npm run assets:check.`);
  lines.push("```");
  return lines.join("\n") + "\n";
};
