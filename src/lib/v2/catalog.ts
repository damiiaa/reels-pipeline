/**
 * CATÀLEG v2 — font única de veritat dels recursos visuals implementats al kit.
 * Pur (sense React/Remotion): el fan servir el kit (tipus) i els scripts de validació
 * (`npm run assets:check`, `npm run validate:storyboard`) per detectar personatges,
 * escenaris, props, expressions o gestos que un guió demana i que encara NO existeixen.
 *
 * Afegir un recurs nou = afegir l'id aquí + implementar-lo (TypeScript obliga: les taules
 * `OUTFITS`, `BACKDROPS` i `PROPS` són `Record<Id, …>` i no compilen si en falta un).
 */

export const CHARACTER_KINDS = [
  "estudiant", "obrer", "policia", "cientific", "enginyer", "metge", "xef",
  "avi", "avia", "nen", "nena", "esportista", "socorrista", "home", "dona",
  "militar", "pilot",
] as const;
export type CharacterKind = (typeof CHARACTER_KINDS)[number];

export const CHARACTER_INFO: Record<CharacterKind, string> = {
  estudiant: "jove amb dessuadora i cordons (estil IMG_7496)",
  obrer: "treballador: casc groc, armilla reflectant taronja, samarreta grisa",
  policia: "uniforme blau marí, gorra amb placa, corbata, estrella al pit",
  cientific: "bata blanca oberta, ulleres, bolígrafs a la butxaca",
  enginyer: "camisa blava, casc blanc, acreditació penjada",
  metge: "bata blanca, fonendoscopi al coll, uniforme verd",
  xef: "gorro de xef, jaqueta blanca de doble botonadura, mocador vermell",
  avi: "cabell blanc, ulleres, rebeca marró, bigoti",
  avia: "monyo gris, ulleres, rebeca lila, collaret",
  nen: "nen petit, samarreta groga",
  nena: "nena petita, cuetes, vestit rosa",
  esportista: "samarreta amb dorsal, cinta al cap, pantaló curt",
  socorrista: "gorra i samarreta vermella SOCORRISTA, xiulet",
  home: "home adult genèric, camisa",
  dona: "dona adulta genèrica, cabell llarg, jersei",
  militar: "operador/oficial de ràdar dels anys 40: uniforme verd oliva, gorra militar, auriculars",
  pilot: "pilot de caça de la Segona Guerra Mundial: jaqueta de cuir amb borreguet, casquet i ulleres d'aviador",
};

export const FRAMINGS = ["full", "bust", "face"] as const;
export type Framing = (typeof FRAMINGS)[number];

export const EXPRESSIONS = [
  "neutral", "happy", "smug", "laugh", "surprised", "shocked", "scared", "angry",
  "sad", "thinking", "confused", "skeptical", "wink", "determined", "proud", "mischief",
] as const;
export type Expression = (typeof EXPRESSIONS)[number];

export const BODY_STATES = [
  "idle", "speak", "walk", "point", "wave", "think", "shrug", "facepalm", "celebrate",
  "type", "sit", "lookPhone", "panic", "cross", "swim", "drown",
] as const;
export type BodyState = (typeof BODY_STATES)[number];

export const BACKDROP_KINDS = [
  "room-night", "city-night", "city-day", "office", "classroom", "kitchen", "beach", "pool",
  "sea", "sky", "street", "lab", "hospital", "construction", "mallorca", "space", "studio",
  "base-militar", "everglades",
] as const;
export type BackdropKind = (typeof BACKDROP_KINDS)[number];

export const BACKDROP_INFO: Record<BackdropKind, string> = {
  "room-night": "habitació de nit: finestra amb ciutat, prestatge amb llibres, llum càlida",
  "city-night": "skyline nocturn amb finestres que s'encenen, terrassa",
  "city-day": "skyline de dia, cel blau, núvols",
  office: "oficina: finestral, plantes, pantalles",
  classroom: "aula: pissarra verda, rellotge, pupitres",
  kitchen: "cuina: rajoles, fogons, prestatges amb pots",
  beach: "platja: sol, mar amb onades, sorra, para-sol",
  pool: "piscina: aigua amb càustiques, rajoles, cadira de socorrista",
  sea: "tall del mar: cel, superfície i fons amb partícules",
  sky: "cel obert amb núvols i sol",
  street: "carrer: façanes, fanals, vorera, semàfor",
  lab: "laboratori: prestatgeries amb flascons, taulell, pantalla",
  hospital: "hospital: paret verda clara, monitor, cortina",
  construction: "obra: grua, bastides, cons, tanca",
  mallorca: "Mallorca rural: marges de pedra en sec, ametllers, serra, cel (casa de la cabra)",
  space: "espai: estrelles, planeta, nebulosa",
  studio: "plató neutre: degradat amb focus (per presentar)",
  "base-militar": "aeròdrom militar nocturn dels anys 40: pista, hangars, reflectors antiaeris i ràdar",
  everglades: "aiguamolls dels Everglades (Florida/Vice City) al capvespre: cel ataronjat, manglars, canyissars i aigua amb reflexos",
};

export const PROP_KINDS = [
  "phone", "laptop", "desk", "glass", "pot", "calculator", "whiteboard", "clock", "car",
  "ball", "ladder", "sign", "money", "fire", "bulb", "book", "coffee", "microones", "forqueta", "cullera",
  "llauna", "bacteri", "antena-radar", "autobus", "avio-militar", "magnetro", "xocolatina", "crispetes",
  "aerolliscador", "consola", "examen",
] as const;
export type PropKind = (typeof PROP_KINDS)[number];

export const CABRA_GESTURES = [
  "idle", "explain", "point", "count", "thumbsUp", "facepalm", "shrug", "celebrate", "chalk", "wave", "think",
] as const;
export type CabraGesture = (typeof CABRA_GESTURES)[number];

export const SCENE_LOOKS = ["story", "math"] as const;
export type SceneLook = (typeof SCENE_LOOKS)[number];

/** Rols possibles de la mascota al storyboard. */
export const MASCOTA_ROLES = ["narradora", "explica", "hook", "cta", "cap"] as const;
export type MascotaRole = (typeof MASCOTA_ROLES)[number];

/** On s'implementa cada tipus de recurs nou (per a les ordres de la Fase 3). */
export const WHERE_TO_IMPLEMENT = {
  personatge: "src/lib/v2/characters.tsx (taula OUTFITS) + CHARACTER_KINDS a src/lib/v2/catalog.ts",
  escenari: "src/lib/v2/backdrops.tsx (taula BACKDROPS) + BACKDROP_KINDS a src/lib/v2/catalog.ts",
  prop: "src/lib/v2/props.tsx (taula PROPS) + PROP_KINDS a src/lib/v2/catalog.ts",
  expressio: "src/lib/v2/faces.tsx (taula FACE_PRESETS) + EXPRESSIONS a src/lib/v2/catalog.ts",
  estat: "src/lib/v2/characters.tsx (funció poseFor) + BODY_STATES a src/lib/v2/catalog.ts",
  gest: "src/lib/v2/cabra.tsx (funció gesturePose) + CABRA_GESTURES a src/lib/v2/catalog.ts",
} as const;
export type AssetType = keyof typeof WHERE_TO_IMPLEMENT;
