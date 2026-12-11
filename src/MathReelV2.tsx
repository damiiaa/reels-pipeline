import React, {useMemo} from "react";
import {
  AbsoluteFill,
  Html5Audio,
  Sequence,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import * as THREE from "three";
import {Background} from "./components/Background";
import {KaraokeSubtitles} from "./components/KaraokeSubtitles";
import {Katex} from "./components/Katex";
import {Sfx} from "./components/Sfx";
import {normalize} from "./lib/align";
import {COLORS, FONT_MONO, SAFE, VIDEO, easeInCubic, easeInOutCubic, easeOutCubic} from "./lib/tokens";
import type {MathReelProps, ResolvedSfx, SfxName, Word} from "./lib/types";

/* ════════════════════════════════════════════════════════════════════════════
 * LA TRAMPA DE LES MATRIUS AL MÒBIL — V2 (optimitzada)
 * Canvis respecte a MathReel.tsx (V1, intacta):
 *  · Frame 0: imatge real dins del mòbil vertical. En girar-se, la imatge es veu
 *    correcta en horitzontal (versió apaïsada amb reproductor de vídeo).
 *  · La imatge només es descompon en quadradets a "més de dos milions de píxels".
 *  · Final: la graella es recompon i torna exactament a la imatge del frame 0.
 *  · Ritme més frenètic: springs més ràpids, transicions curtes i micro-accions
 *    (cops de càmera, fórmules per etapes) als temps morts.
 *  · SFX de "trampa" just després que s'acabi la paraula (no tapa la veu).
 * ══════════════════════════════════════════════════════════════════════════ */

// ─── Constants de disseny ────────────────────────────────────────────────────
const CORAL = "#FF2A85";
const GRID_BG = "#141A29";
const HUD_FONT = `'JetBrains Mono', ${FONT_MONO}`;

/** Springs més ràpids que la V1 (ritme frenètic) */
const SNAP = {damping: 22, stiffness: 240} as const; // per defecte
const ROT_SPRING = {stiffness: 200, damping: 15} as const; // gir del mòbil (guió)
const ELASTIC = {stiffness: 230, damping: 13} as const; // obertures elàstiques
const FAST = {stiffness: 360, damping: 30} as const;

/** Retard de l'SFX respecte al final de la paraula "trampa" */
const TRAMPA_SFX_DELAY = 0.05;
/** Durada màxima real de "trampa" (Whisper allarga el final fins a la pausa) */
const TRAMPA_MAX_WORD = 0.55;

/** Càmera 3D: 1 unitat del món (a z=0) = PXU píxels de pantalla. */
const CAM_Z = 10;
const CAM_FOV = 40;
const PXU = VIDEO.height / (2 * CAM_Z * Math.tan(((CAM_FOV / 2) * Math.PI) / 180));
const pxToWorldY = (py: number) => (VIDEO.height / 2 - py) / PXU;
const pxToWorldX = (px: number) => (px - VIDEO.width / 2) / PXU;

/** Posicions verticals del guió */
const HUD_Y = 120;
const FORMULA_Y = 380;
const PHONE_PX_Y = 880;
const GRID_CX = VIDEO.width / 2;
const GRID_CY = 850;
const U = 70; // px per unitat de la quadrícula cartesiana

const PHONE_Y = pxToWorldY(PHONE_PX_Y);
const MAT_Y = pxToWorldY(GRID_CY);

/** Malla de píxels (cubs) a la pantalla del mòbil */
const COLS = 16;
const ROWS = 32;
const N = COLS * ROWS;
const SCREEN_STEP = 0.11;
const CUBE = 0.075;
const FILL = SCREEN_STEP / CUBE; // escala on els cubs tapen la imatge sense forats
const IMG_W = COLS * SCREEN_STEP; // 1.76
const IMG_H = ROWS * SCREEN_STEP; // 3.52
const MAT_COL = 0.1;
const MAT_ROW = 0.12;
const HERO = 16 * COLS + 8; // el píxel de prova del Bloc 4
const HERO_X = pxToWorldX(GRID_CX + 3 * U);
const HERO_Y = pxToWorldY(GRID_CY - 2 * U);
const CPU_Y = 2.5;
const BRUTE_RATE = 14; // píxels/segon "a mà": lentíssim

const SCREEN_PIXELS = 1080 * 1920; // 2,073,600
const SLOT_OUT = 0.14;

// ─── Utilitats ───────────────────────────────────────────────────────────────
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** spring() que comença exactament al frame del trigger (0 abans). */
const S = (
  frame: number,
  fps: number,
  startSec: number,
  config: {damping: number; stiffness: number} = SNAP,
): number => {
  const f = frame - Math.round(startSec * fps);
  return f < 0 ? 0 : spring({frame: f, fps, config});
};

const ramp = (t: number, a: number, b: number, easing: (x: number) => number = (x) => x): number =>
  interpolate(t, [a, Math.max(b, a + 1e-6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

const decay = (t: number, start: number, k = 5) => (t < start ? 0 : Math.exp(-(t - start) * k));

const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");
const fmtTime = (sec: number) => {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${(s - m * 60).toFixed(2).padStart(5, "0")}`;
};

// ─── Triggers: temps reals de la veu (timestamps.json) ──────────────────────
const SEARCH_WINDOW = 4;

/** Paraula (normalitzada) més propera al temps de referència dins de ±4 s. */
const findWord = (words: Word[], candidates: string[], approx: number): {start: number; end: number} => {
  const targets = candidates.map(normalize);
  let best: Word | null = null;
  let bestD = Infinity;
  for (const w of words) {
    if (!targets.includes(normalize(w.word))) continue;
    const d = Math.abs(w.start - approx);
    if (d <= SEARCH_WINDOW && d < bestD) {
      best = w;
      bestD = d;
    }
  }
  return best ? {start: best.start, end: best.end} : {start: approx, end: approx + 0.3};
};

const buildCues = (words: Word[]) => {
  const at = (c: string | string[], approx: number) => findWord(words, Array.isArray(c) ? c : [c], approx);
  const tr = at("trampa", 16.8);
  return {
    // BLOC 1
    tombes: at(["tot", "tombes"], 0.0).start,
    mes: at("més", 1.78).start,
    dos: at(["deu", "dos"], 2.16).start,
    pixels: at(["píxels", "pixels"], 2.92).start,
    canvien: at("canvien", 3.34).start,
    instant: at(["instant", "'instant."], 4.86).start,
    // BLOC 2
    processador: at("processador", 6.12).start,
    cadaPunt: at("cada", 7.94).start,
    cadaPuntEnd: at("segon", 10.58).end,
    congelada: at("congelada", 12.16).start,
    bateria: at("bateria", 13.14).start,
    perTant1: at("per", 15.12).start,
    // BLOC 3
    trampa: tr.start,
    /** l'instant just després de dir "trampa": aquí van l'impacte i l'ona */
    trampaHit: Math.min(tr.end, tr.start + TRAMPA_MAX_WORD) + TRAMPA_SFX_DELAY,
    moure: at("moure", 18.02).start,
    bruta: at("bruta", 18.98).start,
    agafa1: at("agafa", 19.74).start,
    espai: at(["espai", "'**espai**,"], 20.5).start,
    coordenades: at("totes", 21.42).start,
    matriu: at("matriu", 23.68).start,
    multiplica: at("multiplica", 24.64).start,
    alhora1: at("alhora", 25.76).start,
    imagina: at(["imagina't", "imagina"], 26.08).start,
    sols: at("sols", 27.18).start,
    // BLOC 4
    pixel1: at(["píxel", "pixel"], 28.0).start,
    p32: at("3", 29.12).start,
    girar: at("girar", 30.68).start,
    n90: at("90", 31.16).start,
    rotacio: at("matriu", 33.84).start,
    redueix: at("redueix", 35.2).start,
    quatre: at("4", 36.34).start,
    n0a: at("0", 37.98).start,
    nm1: at(["1", "-1", "-1,"], 38.32).start,
    n1: at("1", 39.3).start,
    n0b: at("0", 40.04).start,
    multipliques: at("multipliques", 40.98).start,
    punt2: at("punt", 42.02).start,
    caixa: at("caixa", 42.62).start,
    adreca: at("3", 43.46).start,
    transforma: at("transforma", 44.64).start,
    resultat: at(["2", "-2", "–2"], 46.68).start,
    botar: at(["botar", "saltar", "votar"], 49.34).start,
    landing: at("directe", 49.68).end,
    perTant2: at("per", 51.66).start,
    // BLOC 5
    targeta: at(["targeta", "tarjeta", "tergeta"], 52.48).start,
    agafa2: at(["agafa", "agafen"], 54.24).start,
    milions: at("tots", 55.9).start,
    multiplica2: at(["multiplica", "multipliquen"], 57.66).start,
    alhora2: at(["alhora", "hora", "'hora,"], 58.3).start,
    aquesta2: at("aquesta", 59.64).start,
    zeros: at("4", 62.0).start,
    imatge: at("imatge", 63.56).start,
    gira: at("gira", 64.0).start,
    cadaVegada: at("cada", 64.44).start,
    /** Cops de càmera curts per omplir els temps morts */
    beats: [
      at("però", 5.74).start,
      at("calcular", 7.1).start,
      at("seixanta", 9.62).start,
      at("pantalla", 11.5).start,
      at("minuts", 14.22).start,
      at("mòbil", 16.1).start,
      at(["píxels", "pixels"], 18.34).start,
      at("pantalla", 22.78).start,
      at(["imagina't", "imagina"], 26.08).start,
      at("girar", 30.68).start,
      at("suar", 32.16).start,
      at("matemàtica", 32.82).start,
      at("redueix", 35.2).start,
      at("4", 36.34).start,
      at("punt", 42.02).start,
      at("caixa", 42.62).start,
      at("transforma", 44.64).start,
      at("per", 51.66).start,
      at("pensa", 53.92).start,
      at(["agafa", "agafen"], 54.24).start,
      at(["paral·lel", "parallel"], 58.74).start,
      at("matriu", 60.28).start,
      at("i", 61.02).start,
    ],
  };
};
type Cues = ReturnType<typeof buildCues>;

/** Índex del píxel que el processador està movent "a mà" (−1 = encara no). */
const bruteIndex = (t: number, C: Cues): number => {
  if (t < C.cadaPunt) return -1;
  const dt = Math.min(t, C.congelada) - C.cadaPunt;
  return Math.min(N - 1, Math.max(0, Math.floor(BRUTE_RATE * dt - 0.8 * Math.sin(dt * 6))));
};

/** 0 → 1 durant l'últim tram: posició, gir i zoom tornen exactament al frame 0. */
const loopBlend = (t: number, C: Cues, end: number, fps: number) =>
  ramp(t, C.cadaVegada, end - 1 / fps, easeInOutCubic);

// ─── Subtítols: el que es diu, net ──────────────────────────────────────────
const SUBTITLE_FIXES: Record<string, string> = {
  tarjeta: "targeta",
  tergeta: "targeta",
  pixels: "píxels",
  "és gracis": "és gràcies a",
  gracis: "gràcies a",
  "l'hora": "alhora",
  votar: "botar",
  oposició: "posició",
  esgracis: "gràcies",
  "per ant": "per tant",
  agafen: "agafa",
  multipliquen: "multiplica",
};

const cleanSubtitleWords = (words: Word[]): Word[] => {
  const merged: Word[] = [];
  for (const w of words) {
    const text = w.word.replace(/[*"“”«»]/g, "").trim();
    if (!text) continue;
    const prev = merged.length > 0 ? merged[merged.length - 1] : null;
    if (prev && /^['’]/.test(text)) {
      prev.word = `${prev.word}'${text.slice(1)}`;
      prev.end = w.end;
      continue;
    }
    if (prev && /^-[a-zà-ÿ]/i.test(text)) {
      prev.word = `${prev.word}${text}`;
      prev.end = w.end;
      continue;
    }
    const coord = text.match(/^,\s*([−–-]?\d+)/);
    if (prev && coord && /^[−–-]?\d+$/.test(prev.word)) {
      prev.word = `(${prev.word}, ${coord[1]})`;
      prev.end = w.end;
      continue;
    }
    merged.push({word: text, start: w.start, end: w.end});
  }

  const out: Word[] = [];
  for (const w of merged) {
    let text = w.word
      .replace(/\.\.\.$/, "…")
      .replace(/[.,;:]+$/, "")
      .replace(/[–-](?=\d)/g, "−");
    const fix = SUBTITLE_FIXES[text.toLowerCase()];
    if (fix) text = fix;
    const parts = text.split(/\s+/).filter(Boolean);
    const span = (w.end - w.start) / Math.max(1, parts.length);
    parts.forEach((p, i) => out.push({word: p, start: w.start + span * i, end: w.start + span * (i + 1)}));
  }
  if (out.length > 0) out[0].word = out[0].word.charAt(0).toUpperCase() + out[0].word.slice(1);
  return out;
};

// ─── SFX ────────────────────────────────────────────────────────────────────
const sfxCue = (file: SfxName, keyword: string, time: number): ResolvedSfx => ({
  file,
  keyword,
  time: Math.max(0, time),
  exact: true,
});

const buildSfx = (C: Cues, fps: number) => {
  const main: ResolvedSfx[] = [
    sfxCue("whoosh", "tombes", C.tombes),
    sfxCue("pop", "píxels", C.pixels),
    sfxCue("pop", "píxels", C.pixels + 5 / fps),
    sfxCue("pop", "píxels", C.pixels + 10 / fps),
    sfxCue("alert", "congelada", C.congelada),
    sfxCue("whoosh", "matriu", C.matriu),
    sfxCue("pop", "menys dos, tres", C.resultat),
    sfxCue("whoosh", "botar", C.botar),
    sfxCue("impact", "aterratge", C.landing),
  ];
  // "trampa": la veu sona neta; l'impacte entra just quan s'acaba la paraula
  const trampaHit: ResolvedSfx[] = [sfxCue("impact", "trampa (després)", C.trampaHit)];
  const trampaAir: ResolvedSfx[] = [sfxCue("whoosh", "trampa (després)", C.trampaHit + 2 / fps)];
  const clicks: ResolvedSfx[] = [];
  const f0 = Math.round(C.cadaPunt * fps);
  const f1 = Math.round(C.cadaPuntEnd * fps);
  for (let f = f0; f < f1; f += 5) clicks.push(sfxCue("click", "cada punt", f / fps));
  return {main, trampaHit, trampaAir, clicks};
};

// ─── Imatge "normal" de la pantalla (canvas → textura + colors per píxel) ────
type SceneImages = {
  portrait: THREE.CanvasTexture;
  landscape: THREE.CanvasTexture;
  /** color de cada cub quan la imatge és vertical (frame 0 i final) */
  port: THREE.Color[];
  /** color de cada cub quan la imatge és horitzontal (descomposició) */
  land: THREE.Color[];
};

const IMG_RES = 352; // px del costat curt

/** Posta de sol sobre el mar: una imatge "normal i corrent" */
const drawScene = (ctx: CanvasRenderingContext2D, w: number, h: number, player: boolean) => {
  const m = Math.min(w, h);
  const horizon = h * 0.64;

  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#0B1240");
  sky.addColorStop(0.45, "#3B2A7A");
  sky.addColorStop(0.8, "#E0567A");
  sky.addColorStop(1, "#FFB347");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);

  for (let i = 0; i < 70; i++) {
    const x = random(`st-x-${i}`) * w;
    const y = random(`st-y-${i}`) * horizon * 0.45;
    const s = m * (0.004 + 0.006 * random(`st-s-${i}`));
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * random(`st-a-${i}`)})`;
    ctx.fillRect(x, y, s, s);
  }

  const sx = w * 0.62;
  const sy = horizon - m * 0.06;
  const sr = m * 0.16;
  const glow = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3.2);
  glow.addColorStop(0, "rgba(255,200,120,0.6)");
  glow.addColorStop(1, "rgba(255,120,120,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, horizon);
  const sun = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
  sun.addColorStop(0, "#FFF3B0");
  sun.addColorStop(1, "#FF7A3D");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  ctx.fill();

  const ridge = (amp: number, seed: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let x = 0; x <= w; x += 2) {
      const k = x / m;
      const n = 0.55 * Math.sin(k * 3.1 + seed) + 0.3 * Math.sin(k * 7.3 + seed * 2) + 0.15 * Math.sin(k * 15.7 + seed * 3);
      ctx.lineTo(x, horizon - amp * (n + 0.6));
    }
    ctx.lineTo(w, horizon);
    ctx.closePath();
    ctx.fill();
  };
  ridge(m * 0.22, 1.3, "#2A1B4F");
  ridge(m * 0.12, 4.1, "#160F2E");

  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, "#3A2466");
  sea.addColorStop(1, "#070A1F");
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, w, h - horizon);
  for (let i = 0; i < 14; i++) {
    const y = horizon + ((h - horizon) * (i + 0.5)) / 14;
    const half = sr * (1.1 - i * 0.05) * (0.7 + 0.3 * Math.sin(i * 1.7));
    ctx.fillStyle = `rgba(255,170,90,${0.75 - i * 0.045})`;
    ctx.fillRect(sx - half, y, half * 2, Math.max(2, (h - horizon) / 40));
  }

  if (player) {
    // reproductor de vídeo (versió horitzontal)
    const cx = w / 2;
    const cy = h * 0.42;
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.arc(cx, cy, m * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = m * 0.012;
    ctx.stroke();
    const s = m * 0.06;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.7, cy - s);
    ctx.lineTo(cx - s * 0.7, cy + s);
    ctx.lineTo(cx + s, cy);
    ctx.closePath();
    ctx.fill();
    const by = h - m * 0.09;
    const bx0 = w * 0.05;
    const bx1 = w * 0.95;
    const bh = m * 0.022;
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(bx0, by, bx1 - bx0, bh);
    ctx.fillStyle = "#FF3B5C";
    ctx.fillRect(bx0, by, (bx1 - bx0) * 0.38, bh);
    ctx.beginPath();
    ctx.arc(bx0 + (bx1 - bx0) * 0.38, by + bh / 2, bh * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** Color mitjà de cada cel·la (gw × gh) de la imatge, en ordre fila a fila des de dalt. */
const sampleGrid = (ctx: CanvasRenderingContext2D, w: number, h: number, gw: number, gh: number): THREE.Color[] => {
  const data = ctx.getImageData(0, 0, w, h).data;
  const out: THREE.Color[] = [];
  const K = 4;
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < K; sy++) {
        for (let sx = 0; sx < K; sx++) {
          const px = Math.min(w - 1, Math.floor(((gx + (sx + 0.5) / K) / gw) * w));
          const py = Math.min(h - 1, Math.floor(((gy + (sy + 0.5) / K) / gh) * h));
          const k = (py * w + px) * 4;
          r += data[k];
          g += data[k + 1];
          b += data[k + 2];
        }
      }
      const n = K * K * 255;
      out.push(new THREE.Color().setRGB(r / n, g / n, b / n, THREE.SRGBColorSpace));
    }
  }
  return out;
};

const makeImage = (w: number, h: number, player: boolean) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", {willReadFrequently: true});
  if (!ctx) throw new Error("No s'ha pogut crear el canvas 2D de la imatge del mòbil");
  drawScene(ctx, w, h, player);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return {ctx, texture};
};

let IMAGES_CACHE: SceneImages | null = null;
const getImages = (): SceneImages => {
  if (IMAGES_CACHE) return IMAGES_CACHE;
  const P = makeImage(IMG_RES, IMG_RES * 2, false);
  const L = makeImage(IMG_RES * 2, IMG_RES, true);
  const portGrid = sampleGrid(P.ctx, IMG_RES, IMG_RES * 2, COLS, ROWS);
  const landGrid = sampleGrid(L.ctx, IMG_RES * 2, IMG_RES, ROWS, COLS);
  const port: THREE.Color[] = [];
  const land: THREE.Color[] = [];
  for (let i = 0; i < N; i++) {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    // vertical: columna c, fila des de dalt = ROWS-1-r
    port.push(portGrid[(ROWS - 1 - r) * COLS + c]);
    // horitzontal (mòbil girat −90°): x de pantalla ∝ r, y des de dalt ∝ c
    land.push(landGrid[c * ROWS + r]);
  }
  IMAGES_CACHE = {portrait: P.texture, landscape: L.texture, port, land};
  return IMAGES_CACHE;
};

// ─── Escena 3D (Three.js) ───────────────────────────────────────────────────
const CUBE_GEO = new THREE.BoxGeometry(1, 1, 1);
const BEAM_GEO = new THREE.BoxGeometry(1, 1, 1);
const PHONE_EDGES = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.02, 4.02, 0.17));
const UP = new THREE.Vector3(0, 1, 0);
const CPU_POS = new THREE.Vector3(0, CPU_Y, 0.3);

const C_CYAN = new THREE.Color(COLORS.cyan);
const C_VIOLET = new THREE.Color(COLORS.violet);
const C_CORAL = new THREE.Color(CORAL);
const C_WHITE = new THREE.Color(1, 1, 1);

const CUBE_RND = Array.from({length: N}, (_, i) => random(`cube-${i}`));
/** Permutació per a "canvien de lloc": cada píxel salta a la posició d'un altre */
const PERM = (() => {
  const p = Array.from({length: N}, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(random(`perm-${i}`) * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  return p;
})();

const localOf = (i: number): [number, number] => [
  ((i % COLS) - (COLS - 1) / 2) * SCREEN_STEP,
  (Math.floor(i / COLS) - (ROWS - 1) / 2) * SCREEN_STEP,
];

type LayerProps = {frame: number; fps: number; t: number; C: Cues};

const Stage3D: React.FC<LayerProps & {end: number}> = ({frame, fps, t, C, end}) => {
  const images = useMemo(() => getImages(), []);
  const cubes = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false});
    const mesh = new THREE.InstancedMesh(CUBE_GEO, mat, N);
    mesh.frustumCulled = false;
    for (let i = 0; i < N; i++) mesh.setColorAt(i, C_WHITE);
    return mesh;
  }, []);
  const beams = useMemo(
    () =>
      [0, 1, 2].map(() => {
        const m = new THREE.Mesh(
          BEAM_GEO,
          new THREE.MeshBasicMaterial({color: CORAL, transparent: true, toneMapped: false}),
        );
        m.frustumCulled = false;
        return m;
      }),
    [],
  );
  const scratch = useMemo(
    () => ({dummy: new THREE.Object3D(), col: new THREE.Color(), tmp: new THREE.Color(), v: new THREE.Vector3()}),
    [],
  );

  // ── Paràmetres globals ──
  const lb = loopBlend(t, C, end, fps);
  const rotIn = S(frame, fps, C.tombes, ROT_SPRING);
  const rotBack = S(frame, fps, C.gira, ROT_SPRING);
  const angle = mix(THREE.MathUtils.degToRad(-90 * rotIn + 90 * rotBack), 0, lb);
  // en horitzontal el mòbil s'encongeix una mica per quedar dins la zona segura
  const zoom = mix(1 - 0.1 * rotIn + 0.1 * rotBack, 1, lb);

  // Imatge de la pantalla: vertical → (gir) → horitzontal → descomposició
  const swap = ramp(clamp01(rotIn), 0.35, 0.8, easeInOutCubic);
  const imgFade = ramp(t, C.mes, C.mes + 0.1);
  const imgIn = ramp(t, C.cadaVegada + 0.35, C.cadaVegada + 0.7, easeInOutCubic);
  const landOp = swap * (1 - imgFade);
  const portOp = Math.max((1 - swap) * (1 - imgFade), imgIn);

  const bru = clamp01(S(frame, fps, C.processador));
  const hitS = clamp01(S(frame, fps, C.trampaHit, FAST));
  const tilt = -0.55 * bru * (1 - hitS);
  const tiltY = 0.28 * bru * (1 - hitS);
  const cleanG = ramp(t, C.trampaHit, C.trampaHit + 0.25);
  const phoneOp = clamp01(1 - ramp(t, C.trampaHit, C.trampaHit + 0.3) + ramp(t, C.zeros + 0.2, C.zeros + 0.5));
  const cpuOp = bru * (1 - cleanG);
  const frozen = t >= C.congelada && t < C.trampaHit;

  const glitchOn = t >= C.cadaPunt && t < C.congelada;
  const gSeed = Math.floor(frame / 4);
  const jx = glitchOn && random(`gj-${gSeed}`) > 0.6 ? (random(`gx-${gSeed}`) - 0.5) * 0.22 : 0;
  // tremolor continu mentre està congelat (no hi ha cap frame quiet)
  const fzx = frozen ? (random(`fz-${Math.floor(frame / 3)}`) - 0.5) * 0.05 : 0;

  const kInt = bruteIndex(t, C);
  const rotM = (Math.PI / 2) * S(frame, fps, C.milions);
  const ms = 1 - 0.2 * clamp01(S(frame, fps, C.milions));
  const waveR = t >= C.trampaHit ? (t - C.trampaHit) * 16 : -1;
  const pulse = Math.min(
    1,
    decay(t, C.multiplica, 6) +
      decay(t, C.alhora1, 6) +
      decay(t, C.milions, 6) +
      decay(t, C.multiplica2, 6) +
      decay(t, C.alhora2, 6),
  );
  const heroP = t < C.targeta ? S(frame, fps, C.pixel1, FAST) : 0;
  const toCyan = ramp(t, C.processador, C.processador + 0.35);
  const recolor = ramp(t, C.imatge, C.imatge + 0.35);
  const fillEnd = ramp(t, C.cadaVegada, C.cadaVegada + 0.45, easeInOutCubic);
  const shrinkEnd = ramp(t, C.cadaVegada + 0.75, end - 1 / fps, easeInCubic);
  const scrambleOn = t >= C.canvien && t < C.instant + 1;
  const flashInstant = decay(t, C.instant, 8);

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const cosM = Math.cos(rotM);
  const sinM = Math.sin(rotM);
  const pos = new Float32Array(N * 3);
  const {dummy, col, tmp} = scratch;

  for (let i = 0; i < N; i++) {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    const o = (ROWS - 1 - r) * COLS + c; // ordre seqüencial del mètode brut
    const rnd = CUBE_RND[i];
    const [lx, ly] = localOf(i);

    // Pantalla del mòbil (segueix el gir i el zoom)
    let sx = (lx * cosA - ly * sinA) * zoom;
    let sy = (lx * sinA + ly * cosA) * zoom + PHONE_Y;
    let sz = 0.13 * zoom;

    // Descomposició a "dos milions": s'obren els forats i els píxels s'aixequen
    const dStart = C.dos + rnd * 0.2;
    const gap = S(frame, fps, dStart);
    const lift = Math.sin(Math.PI * ramp(t, dStart, dStart + 0.45, easeInOutCubic)) * (0.3 + 0.6 * rnd);
    sz += lift;

    // "canvien de lloc": cada píxel salta a la posició d'un altre i torna "a l'instant"
    if (scrambleOn) {
      const p = clamp01(S(frame, fps, C.canvien + rnd * 0.15)) * (1 - clamp01(S(frame, fps, C.instant + rnd * 0.05, FAST)));
      if (p > 0) {
        const [ox, oy] = localOf(PERM[i]);
        const tx = (ox * cosA - oy * sinA) * zoom;
        const ty = (ox * sinA + oy * cosA) * zoom + PHONE_Y;
        sx = mix(sx, tx, p);
        sy = mix(sy, ty, p);
        sz += 0.7 * Math.sin(Math.PI * p) * (0.4 + rnd);
      }
    }

    // Matriu de columnes de vectors (cada fila de la pantalla → una columna)
    const tcol = r;
    const trow = c;
    const mx0 = (tcol - (ROWS - 1) / 2) * MAT_COL * ms;
    const my0 = (trow - (COLS - 1) / 2) * MAT_ROW * ms;
    const mx = mx0 * cosM - my0 * sinM;
    const my = mx0 * sinM + my0 * cosM + MAT_Y;
    const m1 = S(frame, fps, C.coordenades + (tcol / (ROWS - 1)) * 0.2 + rnd * 0.06);
    const m2 = S(frame, fps, C.zeros + 0.25 + rnd * 0.15);
    const morph = m1 * (1 - m2);

    let x = mix(sx, mx, morph);
    let y = mix(sy, my, morph);
    let z = mix(sz, 0, morph);

    // Escala: abans de "més" els cubs no existeixen (es veu la imatge)
    let scale = t < C.mes ? 0 : mix(FILL, 1, gap);
    const popT = C.pixels + (Math.floor(rnd * 3) * 5) / fps; // 3 onades = 3 pops
    const pop = decay(t, popT, 12);
    scale *= 1 + 0.6 * pop;

    // Color: imatge horitzontal → cian (processador)
    col.copy(images.land[i]).lerp(C_CYAN, toCyan);
    col.lerp(C_WHITE, 0.6 * pop + 0.5 * flashInstant);

    // Mètode brut + ona de neteja
    if (bru > 0) {
      const dist = Math.hypot(x, y - PHONE_Y);
      const cl = waveR < 0 ? 0 : clamp01((waveR - dist) / 0.6);
      const amt = bru * (1 - cl);
      if (amt > 0) {
        let bz = 0;
        let bs = 1;
        if (kInt >= 0 && o < kInt) {
          tmp.copy(C_CORAL).multiplyScalar(0.7);
          bz = 0.2;
        } else if (kInt >= 0 && o === kInt) {
          tmp.copy(C_CORAL).lerp(C_WHITE, frozen ? 0.1 : 0.35);
          bz = 0.45;
          bs = 1.9;
        } else {
          tmp.copy(C_CYAN).multiplyScalar(0.45);
        }
        col.lerp(tmp, amt);
        z += bz * amt;
        scale *= mix(1, bs, amt);
      }
      if (waveR >= 0 && t < C.trampaHit + 1) {
        const front = Math.exp(-((waveR - dist) ** 2) / 0.12);
        col.lerp(C_WHITE, front * 0.8);
      }
    }

    if (tcol % 2 === 1) col.lerp(C_VIOLET, 0.35 * clamp01(morph));

    // Multiplicació "totes alhora"
    col.lerp(C_WHITE, pulse * 0.7);
    scale *= 1 + 0.45 * pulse;

    // Visibilitat (Bloc 4 només queda el píxel de prova)
    let vis: number;
    if (i === HERO) {
      x = mix(x, HERO_X, heroP);
      y = mix(y, HERO_Y, heroP);
      z = mix(z, 0, clamp01(heroP));
      scale *= 1 + 1.2 * clamp01(heroP);
      if (heroP > 0) col.lerp(C_WHITE, 0.3);
      vis = (t < C.p32 ? 1 : 1 - ramp(t, C.p32, C.p32 + 0.2)) + clamp01(S(frame, fps, C.targeta + rnd * 0.2));
    } else {
      vis = clamp01(1 - S(frame, fps, C.sols + rnd * 0.18, FAST)) + clamp01(S(frame, fps, C.targeta + rnd * 0.2));
    }
    scale *= Math.min(1, vis);

    // "tota la imatge": els píxels recuperen els colors de la imatge vertical
    if (recolor > 0) col.lerp(images.port[i], recolor);

    // Bucle perfecte: la graella es tanca (sense forats) i s'esvaeix sobre la imatge
    if (lb > 0) {
      x = mix(x, lx, lb);
      y = mix(y, ly + PHONE_Y, lb);
      z = mix(z, 0.13, lb);
      col.lerp(images.port[i], lb);
    }
    scale = mix(scale, FILL, fillEnd) * (1 - shrinkEnd);

    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, angle * (1 - clamp01(morph)));
    dummy.scale.setScalar(Math.max(0, CUBE * scale));
    dummy.updateMatrix();
    cubes.setMatrixAt(i, dummy.matrix);
    cubes.setColorAt(i, col);
  }
  cubes.instanceMatrix.needsUpdate = true;
  if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;

  // Feixos corall: el processador movent píxels un per un
  const beamOp = bru * (1 - cleanG) * (frozen ? (frame % 10 < 5 ? 1 : 0.25) : 1);
  beams.forEach((beam, j) => {
    const o = kInt - j;
    const show = t >= C.cadaPunt && o >= 0 && beamOp > 0.001;
    beam.visible = show;
    if (!show) return;
    const oc = Math.min(o, N - 1);
    const i = (ROWS - 1 - Math.floor(oc / COLS)) * COLS + (oc % COLS);
    const target = scratch.v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const dir = target.clone().sub(CPU_POS);
    const len = Math.max(0.001, dir.length());
    beam.position.copy(CPU_POS).addScaledVector(dir, 0.5);
    beam.quaternion.setFromUnitVectors(UP, dir.normalize());
    beam.scale.set(0.028, len, 0.028);
    beam.material.opacity = beamOp * [1, 0.5, 0.25][j];
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 4, 6]} intensity={1.6} />
      <group position={[jx + fzx, 0, 0]} rotation={[tilt, tiltY, 0]}>
        {/* Smartphone */}
        <group position={[0, PHONE_Y, 0]} rotation={[0, 0, angle]} scale={zoom} visible={phoneOp > 0.002}>
          <mesh>
            <boxGeometry args={[2.0, 4.0, 0.16]} />
            <meshStandardMaterial color="#10131c" metalness={0.6} roughness={0.35} transparent opacity={phoneOp} />
          </mesh>
          <mesh position={[0, 0, 0.081]}>
            <planeGeometry args={[1.84, 3.84]} />
            <meshBasicMaterial color="#03060c" transparent opacity={phoneOp} />
          </mesh>
          {/* Imatge vertical (frame 0 i final del bucle) */}
          <mesh position={[0, 0, 0.083]} visible={portOp * phoneOp > 0.002}>
            <planeGeometry args={[IMG_W, IMG_H]} />
            <meshBasicMaterial
              map={images.portrait}
              transparent
              opacity={portOp * phoneOp}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
          {/* Imatge horitzontal: girada +90° dins del mòbil → es veu dreta quan el mòbil està tombat */}
          <mesh position={[0, 0, 0.084]} rotation={[0, 0, Math.PI / 2]} visible={landOp * phoneOp > 0.002}>
            <planeGeometry args={[IMG_H, IMG_W]} />
            <meshBasicMaterial
              map={images.landscape}
              transparent
              opacity={landOp * phoneOp}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 1.8, 0.086]}>
            <planeGeometry args={[0.46, 0.09]} />
            <meshBasicMaterial color="#000000" transparent opacity={phoneOp} />
          </mesh>
          <lineSegments geometry={PHONE_EDGES}>
            <lineBasicMaterial color={COLORS.cyan} transparent opacity={phoneOp * 0.9} toneMapped={false} />
          </lineSegments>
        </group>

        {/* Píxels */}
        <primitive object={cubes} />

        {/* CPU + feixos */}
        {beams.map((b, j) => (
          <primitive key={j} object={b} />
        ))}
        <mesh position={[0, CPU_Y, 0.3]} visible={cpuOp > 0.002}>
          <boxGeometry args={[0.7, 0.4, 0.12]} />
          <meshBasicMaterial color={COLORS.amber} transparent opacity={cpuOp} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
};

// ─── Capes 2D ───────────────────────────────────────────────────────────────

const CartesianBackdrop: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundImage: `linear-gradient(${GRID_BG} 2px, transparent 2px), linear-gradient(90deg, ${GRID_BG} 2px, transparent 2px)`,
      backgroundSize: "120px 120px",
      backgroundPosition: `${GRID_CX % 120}px ${GRID_CY % 120}px`,
      opacity: 0.55,
    }}
  />
);

/** Quadrícula violeta (Bloc 3) + punt de prova, previsualització de 90° i salt (Bloc 4) */
const GridLayer: React.FC<LayerProps> = ({frame, fps, t, C}) => {
  if (t < C.espai) return null;
  const gIn = S(frame, fps, C.espai, ELASTIC);
  const fuse = ramp(t, C.zeros + 0.5, C.zeros + 1.0, easeInCubic);
  if (fuse >= 1) return null;

  const dt = t - C.espai;
  const skew = 7 * Math.exp(-dt * 4) * Math.sin(dt * 18);
  const sinceLand = t - C.landing;
  const shakeAmp = sinceLand >= 0 ? 18 * Math.exp(-sinceLand * 9) : 0;
  const shakeX = shakeAmp * Math.sin(sinceLand * 70);
  const shakeY = shakeAmp * Math.cos(sinceLand * 55);
  const scale = Math.max(0, gIn) * (1 - 0.88 * fuse);
  const focus = ramp(t, C.sols, C.sols + 0.3);
  const lineOp = 0.28 + 0.27 * focus;

  const vLines: React.ReactNode[] = [];
  for (let i = -6; i <= 6; i++) {
    const x = GRID_CX + i * U;
    vLines.push(
      <line
        key={`v${i}`}
        x1={x}
        y1={GRID_CY - 5 * U}
        x2={x}
        y2={GRID_CY + 5 * U}
        stroke={COLORS.violet}
        strokeWidth={i === 0 ? 4 : 2}
        opacity={i === 0 ? 1 : lineOp}
      />,
    );
  }
  const hLines: React.ReactNode[] = [];
  for (let j = -5; j <= 5; j++) {
    const y = GRID_CY - j * U;
    hLines.push(
      <line
        key={`h${j}`}
        x1={GRID_CX - 6 * U}
        y1={y}
        x2={GRID_CX + 6 * U}
        y2={y}
        stroke={COLORS.violet}
        strokeWidth={j === 0 ? 4 : 2}
        opacity={j === 0 ? 1 : lineOp}
      />,
    );
  }
  const ticks: React.ReactNode[] = [];
  for (let i = -5; i <= 5; i++) {
    if (i === 0) continue;
    ticks.push(
      <text
        key={`tx${i}`}
        x={GRID_CX + i * U}
        y={GRID_CY + 30}
        fill={COLORS.muted}
        fontSize={22}
        fontFamily={HUD_FONT}
        textAnchor="middle"
        opacity={0.4 + 0.4 * focus}
      >
        {i}
      </text>,
    );
  }
  for (let j = -4; j <= 4; j++) {
    if (j === 0) continue;
    ticks.push(
      <text
        key={`ty${j}`}
        x={GRID_CX - 14}
        y={GRID_CY - j * U + 8}
        fill={COLORS.muted}
        fontSize={22}
        fontFamily={HUD_FONT}
        textAnchor="end"
        opacity={0.4 + 0.4 * focus}
      >
        {j}
      </text>,
    );
  }

  const th0 = Math.atan2(2, 3);
  const rr = Math.sqrt(13) * U;
  const x0 = GRID_CX + 3 * U;
  const y0 = GRID_CY - 2 * U;

  // ── Previsualització "girar-lo 90 graus" (omple el temps mort fins a la matriu) ──
  let preview: React.ReactNode = null;
  if (t >= C.girar && t < C.rotacio + 0.25) {
    const pin = S(frame, fps, C.girar, ELASTIC);
    const out = ramp(t, C.rotacio, C.rotacio + 0.25);
    const draw = ramp(t, C.girar, C.girar + 0.45, easeOutCubic);
    const th1 = th0 + (draw * Math.PI) / 2;
    const x1 = GRID_CX + rr * Math.cos(th1);
    const y1 = GRID_CY - rr * Math.sin(th1);
    const lab = S(frame, fps, C.n90, ELASTIC);
    const mid = th0 + Math.PI / 4;
    const lx = GRID_CX + (rr + 58) * Math.cos(mid);
    const ly = GRID_CY - (rr + 58) * Math.sin(mid);
    preview = (
      <g opacity={clamp01(pin) * (1 - out)}>
        <path
          d={`M ${x0} ${y0} A ${rr} ${rr} 0 0 0 ${x1} ${y1}`}
          fill="none"
          stroke={COLORS.violet}
          strokeWidth={5}
          strokeDasharray="14 12"
          strokeLinecap="round"
        />
        <circle cx={x1} cy={y1} r={11} fill={COLORS.violet} />
        <text
          x={lx}
          y={ly}
          fill={COLORS.violet}
          fontSize={46}
          fontWeight={800}
          fontFamily={HUD_FONT}
          textAnchor="middle"
          transform={`translate(${lx} ${ly}) scale(${Math.max(0, lab)}) translate(${-lx} ${-ly})`}
        >
          90°
        </text>
      </g>
    );
  }

  // ── Punt de prova (3,2) → (−2,3) ──
  let point: React.ReactNode = null;
  const pointFade = 1 - ramp(t, C.targeta, C.targeta + 0.25);
  if (t >= C.p32 && pointFade > 0) {
    const pin = S(frame, fps, C.p32, ELASTIC);
    const jump = ramp(t, C.botar, C.landing, easeInCubic);
    const landed = t >= C.landing;
    const th = th0 + (jump * Math.PI) / 2;
    const px = GRID_CX + rr * Math.cos(th);
    const py = GRID_CY - rr * Math.sin(th);
    const tx = GRID_CX - 2 * U;
    const ty = GRID_CY - 3 * U;
    const accent = landed ? COLORS.amber : COLORS.cyan;
    const ring = sinceLand >= 0 && sinceLand < 0.5 ? sinceLand / 0.5 : -1;
    const markerOn = t >= C.resultat && !landed;
    const pulseM = 1 + 0.15 * Math.sin((t - C.resultat) * 12);
    const landBump = sinceLand >= 0 ? 1 + 0.6 * Math.exp(-sinceLand * 7) : 1;
    const showProj = jump === 0 || landed;
    // "l'adreça 3,2": el punt fa un pols
    const addrBump = 1 + 0.5 * decay(t, C.adreca, 7);

    point = (
      <g opacity={pointFade}>
        {showProj ? (
          <g opacity={0.55 * clamp01(pin)}>
            <line x1={px} y1={py} x2={px} y2={GRID_CY} stroke={accent} strokeWidth={3} strokeDasharray="10 10" />
            <line x1={px} y1={py} x2={GRID_CX} y2={py} stroke={accent} strokeWidth={3} strokeDasharray="10 10" />
          </g>
        ) : null}
        <line
          x1={GRID_CX}
          y1={GRID_CY}
          x2={px}
          y2={py}
          stroke={accent}
          strokeWidth={5}
          strokeLinecap="round"
          opacity={clamp01(pin)}
        />
        {jump > 0 ? (
          <>
            <circle cx={x0} cy={y0} r={14} fill="none" stroke={COLORS.cyan} strokeWidth={3} opacity={0.45} />
            <path
              d={`M ${x0} ${y0} A ${rr} ${rr} 0 0 0 ${px} ${py}`}
              fill="none"
              stroke={COLORS.amber}
              strokeWidth={10}
              strokeLinecap="round"
              filter="url(#glow2)"
            />
          </>
        ) : null}
        {markerOn ? (
          <circle
            cx={tx}
            cy={ty}
            r={28 * pulseM}
            fill="none"
            stroke={COLORS.amber}
            strokeWidth={4}
            strokeDasharray="8 8"
            opacity={0.85}
          />
        ) : null}
        {ring >= 0 ? (
          <circle
            cx={tx}
            cy={ty}
            r={24 + 170 * ring}
            fill="none"
            stroke={COLORS.amber}
            strokeWidth={8 * (1 - ring)}
            opacity={1 - ring}
          />
        ) : null}
        <circle
          cx={px}
          cy={py}
          r={Math.max(0, 18 * pin * landBump * addrBump)}
          fill={accent}
          filter="url(#glow2)"
        />
        {t < C.botar ? (
          <text
            x={x0 + 34}
            y={y0 - 26}
            fill={COLORS.cyan}
            fontSize={42}
            fontWeight={700}
            fontFamily={HUD_FONT}
            opacity={clamp01(pin)}
          >
            (3, 2)
          </text>
        ) : null}
        {landed ? (
          <text
            x={tx - 34}
            y={ty - 26}
            fill={COLORS.amber}
            fontSize={42}
            fontWeight={700}
            fontFamily={HUD_FONT}
            textAnchor="end"
          >
            (−2, 3)
          </text>
        ) : null}
      </g>
    );
  }

  return (
    <AbsoluteFill
      style={{
        opacity: clamp01(gIn * 1.5) * (1 - fuse),
        transform: `translate(${shakeX}px, ${shakeY + (PHONE_PX_Y - GRID_CY) * fuse}px) scale(${scale}) skewX(${skew}deg)`,
        transformOrigin: `${GRID_CX}px ${GRID_CY}px`,
      }}
    >
      <svg width={VIDEO.width} height={VIDEO.height} viewBox={`0 0 ${VIDEO.width} ${VIDEO.height}`}>
        <defs>
          <filter id="glow2" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {hLines}
        {vLines}
        {ticks}
        {preview}
        {point}
      </svg>
    </AbsoluteFill>
  );
};

/** Claudàtors que emmarquen la "matriu de columnes de vectors" */
const MatrixBrackets: React.FC<LayerProps> = ({frame, fps, t, C}) => {
  const a = clamp01(S(frame, fps, C.coordenades + 0.2)) * (1 - ramp(t, C.sols, C.sols + 0.2));
  const b = clamp01(S(frame, fps, C.agafa2, ELASTIC)) * (1 - ramp(t, C.zeros, C.zeros + 0.3));
  const op = Math.min(1, a + b);
  if (op <= 0.001) return null;
  const rot = 90 * S(frame, fps, C.milions);
  const ms = 1 - 0.2 * clamp01(S(frame, fps, C.milions));
  const W = ((ROWS - 1) * MAT_COL + CUBE) * PXU + 70;
  const H = ((COLS - 1) * MAT_ROW + CUBE) * PXU + 60;
  const side: React.CSSProperties = {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 34,
    borderTop: `6px solid ${COLORS.violet}`,
    borderBottom: `6px solid ${COLORS.violet}`,
    boxShadow: `0 0 18px ${COLORS.violet}88`,
  };
  return (
    <div
      style={{
        position: "absolute",
        left: GRID_CX,
        top: GRID_CY,
        width: W,
        height: H,
        opacity: op,
        transform: `translate(-50%, -50%) rotate(${-rot}deg) scale(${ms})`,
      }}
    >
      <div style={{...side, left: 0, borderLeft: `6px solid ${COLORS.violet}`}} />
      <div style={{...side, right: 0, borderRight: `6px solid ${COLORS.violet}`}} />
    </div>
  );
};

/** Fórmula KaTeX a Y=380 amb entrada elàstica */
const FormulaSlot: React.FC<
  LayerProps & {
    from: number;
    to: number;
    latex: string;
    size: number;
    border: string;
    elasticX?: boolean;
    bump?: number;
    fuse?: number;
    glow?: number;
  }
> = ({frame, fps, t, from, to, latex, size, border, elasticX = false, bump = 0, fuse = 0, glow = 0}) => {
  if (t < from || t >= to + SLOT_OUT) return null;
  const inP = S(frame, fps, from, ELASTIC);
  const out = ramp(t, to, to + SLOT_OUT, easeInCubic);
  const k = (1 + bump) * (1 - 0.9 * fuse);
  const sx = (elasticX ? inP : mix(0.4, 1, inP)) * k;
  const sy = (elasticX ? mix(0.6, 1, Math.min(1, inP)) : mix(0.4, 1, inP)) * k;
  const opacity = clamp01(inP * 2) * (1 - out) * (1 - fuse);
  return (
    <div
      style={{
        position: "absolute",
        left: VIDEO.width / 2,
        top: FORMULA_Y,
        opacity,
        transform: `translate(-50%, -50%) translateY(${fuse * (PHONE_PX_Y - FORMULA_Y)}px) scale(${sx}, ${sy})`,
      }}
    >
      <Katex
        latex={`\\displaystyle ${latex}`}
        size={size}
        color="#FFFFFF"
        inline
        panel
        style={{
          whiteSpace: "nowrap",
          border: `3px solid ${border}`,
          boxShadow: `0 0 ${30 + 70 * glow}px ${border}${glow > 0.05 ? "CC" : "55"}`,
        }}
      />
    </div>
  );
};

const txc = (hex: string, body: string) => `\\textcolor{${hex}}{${body}}`;
const Q = txc(COLORS.muted, "?");

const Formulas: React.FC<LayerProps> = (props) => {
  const {t, C} = props;
  const F1 =
    `\\begin{bmatrix} ${txc(COLORS.violet, "\\text{Matriu de}")} \\\\ ${txc(COLORS.violet, "\\text{Transformació}")} \\end{bmatrix}` +
    ` \\cdot \\begin{bmatrix} ${txc(COLORS.cyan, "\\text{Tots els}")} \\\\ ${txc(COLORS.cyan, "\\text{Píxels}")} \\end{bmatrix}`;
  const FP = `P = \\begin{bmatrix} ${txc(COLORS.cyan, "3")} \\\\ ${txc(COLORS.cyan, "2")} \\end{bmatrix}`;

  // Matriu de rotació en dues etapes: forma general → "redueix" a 4 números
  const FRT =
    `R_{90^\\circ} = \\begin{bmatrix} ${txc(COLORS.violet, "\\cos 90^\\circ")} & ${txc(CORAL, "-\\sin 90^\\circ")} \\\\ ` +
    `${txc(COLORS.violet, "\\sin 90^\\circ")} & ${txc(COLORS.violet, "\\cos 90^\\circ")} \\end{bmatrix}`;
  const a = t >= C.n0a ? txc(COLORS.violet, "0") : Q;
  const b = t >= C.nm1 ? txc(CORAL, "-1") : Q;
  const c = t >= C.n1 ? txc(COLORS.violet, "1") : Q;
  const d = t >= C.n0b ? txc(COLORS.violet, "0") : Q;
  const FR = `R_{90^\\circ} = \\begin{bmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{bmatrix}`;

  // Operació per etapes: punt → fila per columna → resultat
  const ROT = `\\begin{bmatrix} ${txc(COLORS.violet, "0")} & ${txc(CORAL, "-1")} \\\\ ${txc(COLORS.violet, "1")} & ${txc(COLORS.violet, "0")} \\end{bmatrix}`;
  const vec = t >= C.punt2 ? `\\begin{bmatrix} ${txc(COLORS.cyan, "3")} \\\\ ${txc(COLORS.cyan, "2")} \\end{bmatrix}` : `\\begin{bmatrix} ${Q} \\\\ ${Q} \\end{bmatrix}`;
  let rx = Q;
  let ry = Q;
  if (t >= C.resultat) {
    rx = txc(COLORS.amber, "-2");
    ry = txc(COLORS.amber, "3");
  } else if (t >= C.transforma) {
    rx = txc("#FFFFFF", "0{\\cdot}3-1{\\cdot}2");
    ry = txc("#FFFFFF", "1{\\cdot}3+0{\\cdot}2");
  }
  const FOP = `${ROT} \\cdot ${vec} = \\begin{bmatrix} ${rx} \\\\ ${ry} \\end{bmatrix}`;

  const glow1 = Math.min(1, decay(t, C.multiplica, 4) + decay(t, C.alhora1, 4));
  const bumpR =
    0.08 *
    Math.min(1, decay(t, C.quatre, 8) + decay(t, C.n0a, 9) + decay(t, C.nm1, 9) + decay(t, C.n1, 9) + decay(t, C.n0b, 9));
  const bumpOp =
    0.07 *
    Math.min(1, decay(t, C.punt2, 8) + decay(t, C.caixa, 8) + decay(t, C.transforma, 8) + decay(t, C.resultat, 7));
  const glowOp = Math.min(1, decay(t, C.caixa, 4) + decay(t, C.resultat, 3));
  const fuse = ramp(t, C.zeros + 0.5, C.zeros + 1.0, easeInCubic);

  return (
    <>
      <FormulaSlot {...props} from={C.matriu} to={C.imagina} latex={F1} size={50} border={COLORS.violet} elasticX glow={glow1} />
      <FormulaSlot {...props} from={C.p32} to={C.rotacio} latex={FP} size={84} border={COLORS.cyan} bump={0.08 * decay(t, C.girar, 8)} />
      <FormulaSlot {...props} from={C.rotacio} to={C.redueix} latex={FRT} size={56} border={COLORS.violet} />
      <FormulaSlot {...props} from={C.redueix} to={C.multipliques} latex={FR} size={84} border={COLORS.violet} bump={bumpR} />
      <FormulaSlot
        {...props}
        from={C.multipliques}
        to={C.targeta}
        latex={FOP}
        size={54}
        border={COLORS.amber}
        bump={bumpOp}
        glow={glowOp}
      />
      <FormulaSlot
        {...props}
        from={C.aquesta2}
        to={C.zeros + 1.0}
        latex={ROT}
        size={96}
        border={COLORS.violet}
        fuse={fuse}
        glow={decay(t, C.zeros, 3)}
        bump={0.1 * decay(t, C.zeros, 8)}
      />
    </>
  );
};

/** Avís de sobrecàrrega (Bloc 2, "congelada") */
const OverloadWarning: React.FC<LayerProps> = ({frame, fps, t, C}) => {
  if (t < C.congelada || t >= C.trampaHit) return null;
  const dt = t - C.congelada;
  const inS = S(frame, fps, C.congelada, {stiffness: 340, damping: 15});
  const shake = dt < 0.3 ? (random(`ow-${frame}`) - 0.5) * 26 : 0;
  const blink = dt > 0.5 && Math.floor(dt * 5) % 2 === 1 ? 0.55 : 1;
  const bat = 1 + 0.08 * decay(t, C.bateria, 9) + 0.08 * decay(t, C.perTant1, 9);
  return (
    <div
      style={{
        position: "absolute",
        left: VIDEO.width / 2,
        top: 480,
        transform: `translate(-50%, -50%) translateX(${shake}px) scale(${mix(0.6, 1, inS) * bat})`,
        opacity: clamp01(inS * 2) * blink,
        padding: "22px 34px",
        background: "rgba(255,42,133,0.14)",
        border: `4px solid ${CORAL}`,
        borderRadius: 16,
        boxShadow: `0 0 40px ${CORAL}AA`,
        fontFamily: HUD_FONT,
        textAlign: "center",
        whiteSpace: "nowrap",
      }}
    >
      <div style={{fontSize: 40, fontWeight: 800, color: CORAL, letterSpacing: 1}}>124,416,000 OPS/SEC - OVERLOAD</div>
      <div style={{fontSize: 26, color: "#FFFFFF", opacity: 0.8, marginTop: 8, letterSpacing: 4}}>SYSTEM FROZEN</div>
    </div>
  );
};

/** "En lloc de moure els píxels de manera bruta": BRUTE_FORCE ratllat */
const BruteStamp: React.FC<LayerProps> = ({frame, fps, t, C}) => {
  if (t < C.moure || t >= C.agafa1 + 0.15) return null;
  const inS = S(frame, fps, C.moure, {stiffness: 320, damping: 16});
  const out = ramp(t, C.agafa1, C.agafa1 + 0.15, easeInCubic);
  const strike = ramp(t, C.bruta, C.bruta + 0.15, easeOutCubic);
  const k = mix(0.5, 1, inS) * (1 + 0.12 * decay(t, C.bruta, 10));
  return (
    <div
      style={{
        position: "absolute",
        left: VIDEO.width / 2,
        top: 470,
        transform: `translate(-50%, -50%) scale(${k}) rotate(${-4 * strike}deg)`,
        opacity: clamp01(inS * 2) * (1 - out),
        fontFamily: HUD_FONT,
      }}
    >
      <div
        style={{
          position: "relative",
          fontSize: 58,
          fontWeight: 800,
          color: CORAL,
          letterSpacing: 4,
          padding: "10px 30px",
          border: `4px solid ${CORAL}`,
          borderRadius: 14,
          background: "rgba(255,42,133,0.12)",
          boxShadow: `0 0 30px ${CORAL}88`,
          whiteSpace: "nowrap",
          opacity: 1 - 0.45 * strike,
        }}
      >
        BRUTE_FORCE
        <div
          style={{
            position: "absolute",
            left: "4%",
            top: "50%",
            width: `${92 * strike}%`,
            height: 9,
            background: "#FFFFFF",
            borderRadius: 4,
            boxShadow: "0 0 16px #FFFFFF",
            transform: "translateY(-50%) rotate(-7deg)",
            transformOrigin: "left center",
          }}
        />
      </div>
    </div>
  );
};

const FreezeTint: React.FC<LayerProps> = ({t, C}) => {
  if (t < C.congelada || t >= C.trampaHit) return null;
  const op = 0.22 * ramp(t, C.congelada, C.congelada + 0.12);
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: op,
        background: `radial-gradient(ellipse at 50% 45%, transparent 30%, ${CORAL} 120%)`,
      }}
    />
  );
};

const GlitchBars: React.FC<LayerProps> = ({frame, t, C}) => {
  if (t < C.cadaPunt || t >= C.congelada + 0.12) return null;
  const heavy = t >= C.congelada;
  const seed = Math.floor(frame / 3);
  const count = heavy ? 8 : Math.floor(random(`gb-${seed}`) * 4);
  const bars: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const y = 200 + random(`gby-${seed}-${i}`) * 1250;
    const h = 4 + random(`gbh-${seed}-${i}`) * 26;
    const dx = (random(`gbx-${seed}-${i}`) - 0.5) * 80;
    bars.push(
      <div
        key={i}
        style={{
          position: "absolute",
          left: dx,
          top: y,
          width: VIDEO.width,
          height: h,
          background: i % 2 === 0 ? CORAL : COLORS.cyan,
          opacity: heavy ? 0.5 : 0.3,
          mixBlendMode: "screen",
        }}
      />,
    );
  }
  return <AbsoluteFill style={{pointerEvents: "none"}}>{bars}</AbsoluteFill>;
};

/** Ona expansiva de neteja: entra just després de dir "trampa" (sincronitzada amb l'impacte) */
const Shockwave: React.FC<LayerProps> = ({t, C}) => {
  const p = (t - C.trampaHit) / 0.6;
  if (p < 0 || p > 1) return null;
  const e = easeOutCubic(p);
  const r = 40 + 1500 * e;
  return (
    <AbsoluteFill style={{pointerEvents: "none"}}>
      <AbsoluteFill style={{background: "#FFFFFF", opacity: 0.35 * clamp01(1 - p * 4)}} />
      <div
        style={{
          position: "absolute",
          left: GRID_CX - r,
          top: PHONE_PX_Y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: "50%",
          border: `${2 + 12 * (1 - p)}px solid ${COLORS.cyan}`,
          boxShadow: `0 0 60px ${COLORS.cyan}, inset 0 0 60px ${COLORS.cyan}66`,
          opacity: 1 - p,
        }}
      />
    </AbsoluteFill>
  );
};

const Flashes: React.FC<LayerProps> = ({t, C}) => {
  const pix = 0.25 * decay(t, C.pixels, 7);
  const inst = 0.18 * decay(t, C.instant, 9);
  const land = 0.22 * decay(t, C.landing, 8);
  return (
    <>
      {pix > 0.002 ? <AbsoluteFill style={{background: COLORS.cyan, opacity: pix, pointerEvents: "none"}} /> : null}
      {inst > 0.002 ? <AbsoluteFill style={{background: "#FFFFFF", opacity: inst, pointerEvents: "none"}} /> : null}
      {land > 0.002 ? <AbsoluteFill style={{background: COLORS.amber, opacity: land, pointerEvents: "none"}} /> : null}
    </>
  );
};

// ─── HUD superior (Y=120) ───────────────────────────────────────────────────
type HudState = {label: string; color: string; blink?: boolean};

const hudStatus = (t: number, C: Cues): HudState => {
  if (t >= C.gira) {
    return t < C.gira + 0.4
      ? {label: "ORIENTATION: ROTATING", color: COLORS.amber, blink: true}
      : {label: "ORIENTATION: PORTRAIT", color: COLORS.cyan};
  }
  if (t >= C.targeta) return {label: "GPU: PARALLEL_MATMUL", color: COLORS.cyan};
  if (t >= C.trampaHit) return {label: "MODE: MATRIX_GPU_ACCEL", color: COLORS.cyan};
  if (t >= C.processador) return {label: "MODE: BRUTE_FORCE", color: COLORS.amber, blink: t >= C.congelada};
  if (t >= C.mes) return {label: "PIXEL_GRID: REMAP", color: COLORS.cyan};
  if (t >= C.tombes + 0.6) return {label: "ORIENTATION: LANDSCAPE", color: COLORS.cyan};
  if (t >= C.tombes) return {label: "ORIENTATION: ROTATING", color: COLORS.amber, blink: true};
  return {label: "ORIENTATION: PORTRAIT", color: COLORS.cyan};
};

const opsLine = (t: number, C: Cues): {text: string; color: string} => {
  if (t < C.pixels || t >= C.cadaVegada) return {text: "SCREEN 1080×1920 · 60 FPS", color: COLORS.muted};
  if (t < C.processador) {
    const n = SCREEN_PIXELS * ramp(t, C.pixels, C.pixels + 0.35, easeOutCubic);
    return {text: `PIXELS: ${fmtInt(n)}`, color: COLORS.cyan};
  }
  if (t < C.cadaPunt) return {text: "CPU: SEQUENTIAL · 1 PIXEL / STEP", color: COLORS.amber};
  if (t < C.congelada) {
    return {text: `OPS: ${fmtInt(bruteIndex(t, C) + 1)} / ${fmtInt(SCREEN_PIXELS)}`, color: COLORS.amber};
  }
  if (t < C.trampaHit) return {text: "124,416,000 OPS/SEC", color: CORAL};
  if (t < C.sols) return {text: `1 MATMUL × ${fmtInt(SCREEN_PIXELS)} PX`, color: COLORS.cyan};
  if (t < C.multipliques) return {text: "TEST PIXEL  P = (3, 2)", color: COLORS.cyan};
  if (t < C.landing) return {text: "OPS: 4 MUL + 2 ADD", color: COLORS.violet};
  if (t < C.targeta) return {text: "P' = (−2, 3)", color: COLORS.amber};
  return {text: `${fmtInt(SCREEN_PIXELS)} PX × 1 MATRIX · PARALLEL`, color: COLORS.cyan};
};

const batteryLevel = (t: number, C: Cues): number => {
  if (t < C.bateria) return 100;
  if (t < C.bateria + 0.2) return mix(100, 1, ramp(t, C.bateria, C.bateria + 0.2, easeInCubic));
  if (t < C.trampaHit) return 1;
  return mix(1, 100, ramp(t, C.trampaHit, C.trampaHit + 0.5, easeOutCubic));
};

const Hud: React.FC<LayerProps> = ({frame, t, C}) => {
  const status = hudStatus(t, C);
  const blinkOn = !status.blink || Math.floor(frame / 6) % 2 === 0;
  const ops = opsLine(t, C);
  const level = batteryLevel(t, C);
  const low = level < 20;
  const batColor = low ? CORAL : COLORS.cyan;
  const batOp = low && Math.floor(frame / 8) % 2 === 1 ? 0.25 : 1;

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: HUD_Y,
          left: SAFE.left,
          width: SAFE.width,
          transform: "translateY(-50%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: HUD_FONT,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div style={{width: 190, fontSize: 28, color: COLORS.muted, letterSpacing: 1}}>{fmtTime(t)}</div>
        <div
          style={{
            fontSize: 34,
            fontWeight: 700,
            color: status.color,
            opacity: blinkOn ? 1 : 0.35,
            letterSpacing: 1,
            padding: "6px 18px",
            border: `2px solid ${status.color}66`,
            borderRadius: 10,
            background: "rgba(7,9,14,0.75)",
            textShadow: `0 0 18px ${status.color}88`,
            whiteSpace: "nowrap",
          }}
        >
          {status.label}
        </div>
        <div style={{width: 190, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 12, opacity: batOp}}>
          <span style={{fontSize: 26, color: batColor}}>{Math.round(level)}%</span>
          <div
            style={{
              position: "relative",
              width: 70,
              height: 32,
              border: `3px solid ${batColor}`,
              borderRadius: 6,
              boxSizing: "border-box",
              padding: 3,
            }}
          >
            <div
              style={{
                width: `${level}%`,
                height: "100%",
                background: batColor,
                borderRadius: 2,
                boxShadow: `0 0 10px ${batColor}`,
              }}
            />
            <div
              style={{position: "absolute", right: -9, top: 8, width: 6, height: 10, background: batColor, borderRadius: 2}}
            />
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: HUD_Y + 62,
          left: SAFE.left,
          width: SAFE.width,
          textAlign: "center",
          fontFamily: HUD_FONT,
          fontVariantNumeric: "tabular-nums",
          fontSize: 28,
          letterSpacing: 2,
          color: ops.color,
          textShadow: `0 0 14px ${ops.color}66`,
          whiteSpace: "nowrap",
        }}
      >
        {ops.text}
      </div>
    </>
  );
};

// ─── Composició principal ───────────────────────────────────────────────────
export const MathReelV2: React.FC<MathReelProps> = ({timestamps, voiceFile}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const t = frame / fps;
  const end = durationInFrames / fps;

  const C = useMemo(() => buildCues(timestamps.words), [timestamps.words]);
  const subtitleWords = useMemo(() => cleanSubtitleWords(timestamps.words), [timestamps.words]);
  const sfx = useMemo(() => buildSfx(C, fps), [C, fps]);
  const layer: LayerProps = {frame, fps, t, C};

  // Càmera: cops curts als temps morts + empenta de tensió abans de "trampa"
  const punch = Math.min(1, C.beats.reduce((acc, b) => acc + decay(t, b, 9), 0));
  const pushIn = ramp(t, C.perTant1, C.trampaHit, easeInCubic) * (1 - ramp(t, C.trampaHit, C.trampaHit + 0.18, easeOutCubic));
  const camScale = 1 + 0.03 * pushIn;

  return (
    <AbsoluteFill style={{backgroundColor: COLORS.bg, overflow: "hidden"}}>
      <Background />
      <CartesianBackdrop />

      <AbsoluteFill style={{transform: `scale(${camScale})`, transformOrigin: `50% ${(PHONE_PX_Y / VIDEO.height) * 100}%`}}>
        {/* Capa 2D sota el 3D: quadrícula violeta, punt i claudàtors */}
        <GridLayer {...layer} />
        <MatrixBrackets {...layer} />

        {/* Escena 3D: mòbil, imatge, píxels, CPU */}
        <AbsoluteFill style={{filter: "drop-shadow(0 0 14px rgba(0,245,212,0.35))"}}>
          <ThreeCanvas width={width} height={height} camera={{position: [0, 0, CAM_Z], fov: CAM_FOV}}>
            <Stage3D {...layer} end={end} />
          </ThreeCanvas>
        </AbsoluteFill>

        <GlitchBars {...layer} />
        <FreezeTint {...layer} />
        <Formulas {...layer} />
        <OverloadWarning {...layer} />
        <BruteStamp {...layer} />
      </AbsoluteFill>

      <Shockwave {...layer} />
      <Flashes {...layer} />

      {/* HUD i subtítols (fora de la càmera: sempre estables) */}
      <Hud {...layer} />
      <KaraokeSubtitles words={subtitleWords} />

      {/* Àudio */}
      {voiceFile ? <Html5Audio src={staticFile(voiceFile)} /> : null}
      <Sfx cues={sfx.main} volume={0.85} />
      <Sfx cues={sfx.trampaHit} volume={0.6} />
      <Sfx cues={sfx.trampaAir} volume={0.4} />
      <Sfx cues={sfx.clicks} volume={0.3} />
      <Sequence
        from={Math.max(0, Math.round((end - 0.4) * fps))}
        durationInFrames={Math.round(0.4 * fps)}
        layout="none"
        name="loop-whoosh"
      >
        <Html5Audio
          src={staticFile("sfx/whoosh.wav")}
          volume={(f) => interpolate(f, [0, 18], [0.15, 0.9], {extrapolateLeft: "clamp", extrapolateRight: "clamp"})}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
