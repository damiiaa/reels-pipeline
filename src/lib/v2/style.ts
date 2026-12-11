/**
 * Estil v2 ("story"): personatges cartoon plans amb contorn gruixut, escenaris a pantalla completa
 * i subtítols superiors sense barra. Les escenes matemàtiques continuen amb la paleta neó (NEON).
 * Mòdul autònom (no importa reelKit) per evitar dependències circulars.
 */
import {random, spring} from "remotion";

export const W2 = 1080;
export const H2 = 1920;

/** Paleta neó (mateixos valors que `C` de reelKit). */
export const NEON = {
  bg: "#07090E", grid: "#141A29", cyan: "#00F5D4", violet: "#8B5CF6",
  amber: "#F59E0B", coral: "#FF2A85", gray: "#A3A8AD", white: "#F4F7FA",
} as const;

/** Paleta de l'estil story. Colors hex de 6 dígits (admeten sufix alfa `${x}88`). */
export const S = {
  ink: "#2A1A12",
  inkSoft: "#4A3426",
  shadow: "#000000",
  white: "#FFFFFF",
  cream: "#FFF4E2",
  paper: "#F3EEE3",
  eye: "#FFFFFF",
  pupil: "#1C130E",
  mouth: "#5A1E1E",
  tongue: "#E86A6A",
  blush: "#FF8A80",
  sweat: "#7CC8FF",
  skin: {light: "#F8D5B5", medium: "#EDBB8E", tan: "#CF9467", brown: "#94603E", dark: "#5F3B27"},
  hair: {black: "#1F1A17", brown: "#4A2E1E", chestnut: "#7A4A2A", blond: "#E3BC62", red: "#B5522B", gray: "#B9BDC2", white: "#EFEFEA"},
  cloth: {
    navy: "#2E3F6E", blue: "#3E6FD8", sky: "#5BB4F0", red: "#E0474C", orange: "#F28C28",
    yellow: "#F5C542", green: "#3FA66B", teal: "#1FA7A0", purple: "#7B4FD6", lilac: "#B08AE0",
    pink: "#EE6FA8", gray: "#6B7280", lightGray: "#C9CDD3", white: "#F4F4F2", black: "#26282E",
    brown: "#8A5A3C", khaki: "#C9B37E", denim: "#3A5A8C",
  },
} as const;

/** Gruix del contorn (unitats locals del personatge, ~1 unitat ≈ 1 px a scale 1). */
export const OUTLINE = 7;

export const STORY_FONT = 'Poppins, Inter, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
export const MONO2 = '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace';

/** Zones de la v2 (px del llenç). Subtítols a dalt (220-440), frase gran a baix (1280-1480). */
export const LAYOUT_V2 = {
  captionTop: 250,
  captionHeight: 190,
  statementTop: 1270,
  statementHeight: 210,
  /** Línia de terra per personatges `framing="full"` (peus). */
  ground: 1480,
  /** Base inferior d'un bust que omple la pantalla. */
  bustBase: 1920,
  bottomSafe: 1500,
} as const;

// ───────────── utilitats compartides (no exportades des de reelKit per evitar col·lisions) ─────────────
export type Clk = {t: number; fps: number};
export const clamp2 = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const lerp2 = (a: number, b: number, k: number): number => a + (b - a) * k;
export const easeOut2 = (x: number): number => 1 - Math.pow(1 - clamp2(x), 3);
export const easeInOut2 = (x: number): number => {
  const k = clamp2(x);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};
export const prog2 = (t: number, a: number, b: number, ease: (x: number) => number = (x) => x): number =>
  b <= a ? (t >= a ? 1 : 0) : ease(clamp2((t - a) / (b - a)));
export const win2 = (t: number, a: number, b: number, fin = 0.2, fout = 0.2): number => {
  if (t < a || t >= b) return 0;
  return Math.min(fin > 0 ? clamp2((t - a) / fin) : 1, fout > 0 ? clamp2((b - t) / fout) : 1);
};
export const sp2 = (c: Clk, start: number, cfg: {damping?: number; stiffness?: number; mass?: number} = {}): number =>
  spring({frame: Math.round((c.t - start) * c.fps), fps: c.fps, config: {damping: 20, stiffness: 150, mass: 1, ...cfg}});
/** Soroll determinista ∈ [0,1). */
export const rnd = (seed: string | number): number => random(`v2-${seed}`);
/** Soroll suau 1D (value noise) ∈ [-1,1] per moviments orgànics deterministes. */
export const noise1 = (x: number, seed = 0): number => {
  const i = Math.floor(x);
  const f = x - i;
  const a = rnd(`${seed}:${i}`) * 2 - 1;
  const b = rnd(`${seed}:${i + 1}`) * 2 - 1;
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
};
/** Barreja dos colors hex. */
export const mixHex = (a: string, b: string, k: number): string => {
  const pa = parseInt(a.slice(1, 7), 16);
  const pb = parseInt(b.slice(1, 7), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const m = (s: number) => Math.round(lerp2(ch(pa, s), ch(pb, s), clamp2(k)));
  return `#${((m(16) << 16) | (m(8) << 8) | m(0)).toString(16).padStart(6, "0")}`;
};
/** Enfosqueix (k>0) o aclareix (k<0) un color hex. */
export const shade = (hex: string, k: number): string => (k >= 0 ? mixHex(hex, "#000000", k) : mixHex(hex, "#FFFFFF", -k));

/** Rebot de "reacció" (0 → pic → 0) després de cada instant de la llista. */
export const reactPulse = (t: number, times: readonly number[] | undefined, dur = 0.45): number => {
  if (!times) return 0;
  let v = 0;
  for (const at of times) {
    const d = t - at;
    if (d >= 0 && d < dur) v = Math.max(v, Math.sin((d / dur) * Math.PI) * (1 - d / dur));
  }
  return v;
};
