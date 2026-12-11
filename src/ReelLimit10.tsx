/**
 * Reel-Limit10 — "El límit, l'error 1/0 i CTA"
 * Guió: guions/guio_actual.md · Temps: public/audio/timestamps.json
 * 1080x1920 · fps de VIDEO (tokens) · Bucle perfecte: l'últim fotograma = fotograma 0.
 */
import React, {useMemo} from "react";
import {AbsoluteFill, Audio, Sequence, random, spring, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import katex from "katex";
import "katex/dist/katex.min.css";
import type {MathReelProps, Timestamps} from "./lib/types";

// ───────────────────────────── TOKENS ─────────────────────────────
const C = {
  bg: "#07090E",
  grid: "#141A29",
  cyan: "#00F5D4",
  violet: "#8B5CF6",
  amber: "#F59E0B",
  coral: "#FF2A85",
  gray: "#A3A8AD",
  white: "#F4F7FA",
} as const;
const MONO = '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace';
const SANS = 'Inter, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
const W = 1080;
const H = 1920;
const SPRING = {damping: 20, stiffness: 150, mass: 1};

// ───────────────────────────── PARAULES / SUBTÍTOLS ─────────────────────────────
type RawWord = {word: string; start: number; end: number};
type Word = {text: string; norm: string; start: number; end: number; key: boolean};
type Cue = {start: number; end: number; words: Word[]};

/** Correccions de la transcripció perquè els subtítols coincideixin amb el guió. */
const SUBTITLE_FIXES: Record<string, string> = {
  "0,5,": "0,5,",
  "0,1,": "0,1...",
  "sentit.": "sentit!",
  "coet.": "coet!",
  "xip.": "xip:",
  "d'estampar-te.": "d'estampar-te.",
  "que...": "que…",
};

const KEYWORDS = new Set([
  "escrius", "pànic", "error", "fatal", "radars", "interès", "forats", "queda't", "repartir", "dues", "mig",
  "zero", "coma", "cinc", "sentit", "canviar", "xip", "trossos", "dos", "deu", "0,5", "0,1", "infinits",
  "satura", "límit", "radar", "exacte", "viatges", "estampar-te", "microscòpica", "coet", "pèl", "infinit",
  "like", "segueix-me", "pròxima", "vegada",
]);

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/\*/g, "")
    .replace(/[.,?!…:;]+$/g, "")
    .replace(/^[a-zà-ú]'/, "");

const prepareWords = (ts: Timestamps): Word[] => {
  const raw = (ts.words ?? []) as RawWord[];
  return raw.map((w, i) => {
    const cleaned = w.word.replace(/\*\*/g, "").trim();
    const norm = normalize(w.word);
    const next = raw[i + 1];
    const end = Math.max(w.start + 0.05, Math.min(w.end, next ? Math.max(next.start, w.start + 0.05) : w.end));
    return {
      text: SUBTITLE_FIXES[cleaned.toLowerCase()] ?? cleaned,
      norm,
      start: w.start,
      end,
      key: w.word.includes("**") || KEYWORDS.has(norm),
    };
  });
};

/** Agrupa paraules en subtítols curts (màx. 4 paraules / 24 caràcters, talla a pauses i punts). */
const buildCues = (words: Word[]): Cue[] => {
  const cues: Cue[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) cues.push({start: cur[0].start, end: cur[cur.length - 1].end, words: cur});
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const chars = cur.reduce((n, x) => n + x.text.length + 1, 0);
    const gap = prev ? w.start - prev.end : 0;
    const sentenceEnd = prev ? /[.?!…:]$/.test(prev.text) : false;
    if (cur.length && (cur.length >= 4 || chars + w.text.length > 24 || gap > 0.35 || sentenceEnd)) flush();
    cur.push(w);
  });
  flush();
  for (let i = 0; i < cues.length; i++) {
    const next = cues[i + 1];
    cues[i].end = next ? Math.min(cues[i].end + 0.6, next.start) : cues[i].end + 0.5;
  }
  return cues;
};

// ───────────────────────────── CLAUS TEMPORALS ─────────────────────────────
/** [paraula, buscar a partir de (s), valor per defecte (s)] — ordre cronològic obligatori. */
const KEY_SPEC = {
  un1: ["un", 0, 0.54],
  entre: ["entre", 0, 0.92],
  zero1: ["zero", 0, 1.1],
  panic: ["pànic", 2, 4.02],
  error: ["error", 4, 5.56],
  radars: ["radars", 8, 10.26],
  interes: ["interès", 10, 11.32],
  forats: ["forats", 12, 13.28],
  quedat: ["queda't", 13.5, 14.34],
  escola: ["escola", 16, 18.06],
  repartir: ["repartir", 18, 19.96],
  dues: ["dues", 20, 21.52],
  mig: ["mig", 21.5, 22.72],
  zcc: ["zero", 24, 25.56],
  sentit: ["sentit", 26, 27.82],
  canviar: ["canviar", 28, 28.78],
  trossos: ["trossos", 30, 31.14],
  m05: ["0,5", 33, 34.52],
  dos: ["dos", 35, 35.74],
  m01: ["0,1", 36, 36.84],
  deu: ["deu", 37, 37.86],
  pero2: ["però", 38, 38.86],
  zero2: ["zero", 40, 41.72],
  infinits: ["infinits", 42, 43.16],
  satura: ["satura", 45, 46.84],
  penja: ["penja", 47, 47.82],
  limit: ["límit", 50, 51.56],
  radar: ["radar", 51.7, 52.4],
  exacte: ["exacte", 53, 54.22],
  viatges: ["viatges", 55, 55.72],
  estampar: ["estampar", 57, 58.0],
  mira: ["mira", 58.5, 59.16],
  micro: ["microscòpica", 61, 62.0],
  coet: ["coet", 66, 67.02],
  pel: ["pèl", 68.5, 69.4],
  infinit: ["infinit", 71, 72.32],
  cta: ["si", 73, 73.38],
  like: ["like", 74.5, 75.42],
  segueix: ["segueix", 75.5, 75.84],
  proxima: ["pròxima", 79, 79.86],
} as const;
type KeyName = keyof typeof KEY_SPEC;
type Keys = Record<KeyName, number>;

const findTime = (words: Word[], needle: string, after: number, fallback: number) => {
  const w = words.find((x) => x.start >= after - 0.05 && x.norm.startsWith(needle));
  return w && Math.abs(w.start - fallback) < 6 ? w.start : fallback;
};

const buildKeys = (words: Word[]): Keys => {
  const out = {} as Keys;
  let prev = -1;
  (Object.keys(KEY_SPEC) as KeyName[]).forEach((k) => {
    const [needle, after, fb] = KEY_SPEC[k];
    let v = words.length ? findTime(words, needle, after, fb) : fb;
    if (v <= prev) v = prev + 0.05;
    out[k] = v;
    prev = v;
  });
  return out;
};

// ───────────────────────────── HELPERS MATEMÀTICS ─────────────────────────────
type Ctx = {t: number; fps: number; frame: number; K: Keys; tEnd: number};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const easeInCubic = (x: number) => Math.pow(clamp(x), 3);
const easeInOutCubic = (x: number) => {
  const k = clamp(x);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};
const linear = (x: number) => clamp(x);
const prog = (t: number, a: number, b: number, ease: (x: number) => number = linear) =>
  b <= a ? (t >= a ? 1 : 0) : ease((t - a) / (b - a));
/** Interpolació lineal per trams, tolerant a rangs no estrictament creixents. */
const interp = (t: number, xs: number[], ys: number[]): number => {
  const x = xs.slice();
  for (let i = 1; i < x.length; i++) if (x[i] <= x[i - 1]) x[i] = x[i - 1] + 1e-3;
  if (t <= x[0]) return ys[0];
  for (let i = 1; i < x.length; i++) if (t <= x[i]) return lerp(ys[i - 1], ys[i], (t - x[i - 1]) / (x[i] - x[i - 1]));
  return ys[ys.length - 1];
};
/** Finestra d'opacitat [a, b) amb fade in/out. */
const win = (t: number, a: number, b: number, fin = 0.2, fout = 0.2) => {
  if (t < a || t >= b) return 0;
  const i = fin > 0 ? clamp((t - a) / fin) : 1;
  const o = fout > 0 ? clamp((b - t) / fout) : 1;
  return Math.min(i, o);
};
const blink = (t: number, hz: number) => Math.floor(t * hz) % 2 === 0;
const jitter = (seed: string, amp: number) => (random(seed) - 0.5) * 2 * amp;
const sp = (c: Ctx, start: number) =>
  c.t < start ? 0 : spring({frame: (c.t - start) * c.fps, fps: c.fps, config: SPRING});
const fmt = (v: number, dec: number) => v.toFixed(dec).replace(".", ",");

// ── Pla cartesià ──
type View = {x0: number; x1: number; y0: number; y1: number};
const PLOT = {left: 70, right: 1010, top: 470, bottom: 1400};
const mapX = (v: View, x: number) => PLOT.left + ((x - v.x0) / (v.x1 - v.x0)) * (PLOT.right - PLOT.left);
const mapY = (v: View, y: number) => PLOT.bottom - ((y - v.y0) / (v.y1 - v.y0)) * (PLOT.bottom - PLOT.top);
const niceStep = (range: number, target = 5) => {
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
};
const ticks = (a: number, b: number) => {
  const s = niceStep(b - a);
  const out: number[] = [];
  for (let v = Math.ceil(a / s) * s; v <= b && out.length < 30; v += s) out.push(Math.abs(v) < s * 1e-6 ? 0 : v);
  return {s, out};
};
const decimalsFor = (step: number) => Math.max(0, -Math.floor(Math.log10(step)));
/** Interpola vistes de càmera amb zoom geomètric, mantenint l'origen ancorat. */
const lerpView = (a: View, b: View, k: number): View => {
  const aw = a.x1 - a.x0, bw = b.x1 - b.x0, ah = a.y1 - a.y0, bh = b.y1 - b.y0;
  const w = aw * Math.pow(bw / aw, k);
  const h = ah * Math.pow(bh / ah, k);
  const rx = lerp(-a.x0 / aw, -b.x0 / bw, k);
  const ry = lerp(-a.y0 / ah, -b.y0 / bh, k);
  return {x0: -rx * w, x1: -rx * w + w, y0: -ry * h, y1: -ry * h + h};
};
/** Camí SVG de y = 1/x per x ∈ [a, b] (sign = -1 per a la branca negativa). */
const hyperPath = (v: View, a: number, b: number, sign = 1, n = 180): string => {
  const yCap = Math.max(Math.abs(v.y1), Math.abs(v.y0)) + (v.y1 - v.y0);
  const lo = Math.max(a, 1 / yCap);
  if (b <= lo) return "";
  let d = "";
  for (let i = 0; i <= n; i++) {
    const x = lo * Math.pow(b / lo, i / n);
    d += `${i ? "L" : "M"}${mapX(v, sign * x).toFixed(1)},${mapY(v, sign / x).toFixed(1)}`;
  }
  return d;
};

// ───────────────────────────── PRIMITIVES VISUALS ─────────────────────────────
const Tex: React.FC<{tex: string; size: number; color?: string; glow?: string}> = ({tex, size, color = C.white, glow}) => {
  const html = useMemo(() => katex.renderToString(tex, {throwOnError: false, displayMode: false}), [tex]);
  return (
    <span
      style={{fontSize: size, color, textShadow: glow ? `0 0 24px ${glow}` : undefined, whiteSpace: "nowrap"}}
      dangerouslySetInnerHTML={{__html: html}}
    />
  );
};

const FormulaBox: React.FC<{children: React.ReactNode; y?: number; opacity?: number; scale?: number; border?: string}> = ({
  children, y = 230, opacity = 1, scale = 1, border = C.violet,
}) => (
  <div style={{position: "absolute", top: y, left: 0, width: W, display: "flex", justifyContent: "center", opacity}}>
    <div
      style={{
        background: "rgba(0,0,0,0.8)", border: `2px solid ${border}55`, borderRadius: 24, padding: "18px 44px",
        boxShadow: `0 0 40px ${border}33`, transform: `scale(${scale})`,
      }}
    >
      {children}
    </div>
  </div>
);

const Glows: React.FC = () => (
  <defs>
    <filter id="rl10-glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="6" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="rl10-bloom" x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation="18" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <clipPath id="rl10-plot"><rect x={PLOT.left} y={PLOT.top} width={PLOT.right - PLOT.left} height={PLOT.bottom - PLOT.top} /></clipPath>
    <linearGradient id="rl10-beam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor={C.cyan} stopOpacity="0.55" />
      <stop offset="1" stopColor={C.cyan} stopOpacity="0" />
    </linearGradient>
  </defs>
);

// ── Mòbil + calculadora (compartit amb el bucle final) ──
const PHONE = {w: 560, h: 1140, cx: 540, cy: 850, inset: 22};
const SCREEN = {w: PHONE.w - PHONE.inset * 2, h: PHONE.h - PHONE.inset * 2};
const CALC_KEYS = [["AC", "±", "%", "÷"], ["7", "8", "9", "×"], ["4", "5", "6", "−"], ["1", "2", "3", "+"], ["0", ",", "⌫", "="]];
const keyColors = (k: string) =>
  ["÷", "×", "−", "+", "="].includes(k) ? {bg: C.amber, fg: "#fff"} : ["AC", "±", "%"].includes(k) ? {bg: "#A5A5A5", fg: "#111"} : {bg: "#2A2D33", fg: "#fff"};

type PhoneProps = {
  display: string; error?: number; pressed?: string | null; pressProg?: number; seed?: number; t?: number;
  overlay?: React.ReactNode; overlayMix?: number; style?: React.CSSProperties;
};

const Phone: React.FC<PhoneProps> = ({display, error = 0, pressed = null, pressProg = 0, seed = 0, t = 0, overlay, overlayMix = 0, style}) => {
  const isErr = display.includes("ERROR");
  const fs = display.length <= 4 ? 170 : display.length <= 7 ? 120 : 84;
  const errVisible = !isErr || error < 0.9 || blink(t, 8);
  return (
    <div style={{position: "absolute", left: PHONE.cx - PHONE.w / 2, top: PHONE.cy - PHONE.h / 2, width: PHONE.w, height: PHONE.h, ...style}}>
      <div style={{position: "absolute", inset: 0, borderRadius: 88, background: "linear-gradient(145deg,#2B2F36,#0D0F13)", boxShadow: "0 0 0 3px #3A3F48, 0 40px 120px rgba(0,0,0,.7), 0 0 90px rgba(0,245,212,.10)"}} />
      <div style={{position: "absolute", left: -7, top: 240, width: 7, height: 90, borderRadius: 4, background: "#3A3F48"}} />
      <div style={{position: "absolute", right: -7, top: 300, width: 7, height: 150, borderRadius: 4, background: "#3A3F48"}} />
      <div style={{position: "absolute", inset: PHONE.inset, borderRadius: 68, overflow: "hidden", background: "#000"}}>
        <div style={{position: "absolute", inset: 0, transform: error > 0 ? `translateX(${jitter(`ph${seed}x`, 18 * error)}px) skewX(${jitter(`ph${seed}k`, 4 * error)}deg)` : undefined}}>
          <div style={{position: "absolute", top: 26, left: 44, color: "#fff", fontFamily: SANS, fontSize: 26, fontWeight: 600}}>9:41</div>
          <div style={{position: "absolute", top: 0, left: 0, width: SCREEN.w, height: 470, display: "flex", alignItems: "flex-end", justifyContent: "flex-end", padding: "0 40px 24px"}}>
            <span
              style={{
                fontFamily: SANS, fontWeight: 300, fontSize: fs, lineHeight: 1, color: isErr ? C.coral : "#fff", opacity: errVisible ? 1 : 0.15,
                textShadow: error > 0 ? `${jitter(`ph${seed}r`, 12 * error)}px 0 ${C.cyan}, ${jitter(`ph${seed}b`, 12 * error)}px 0 ${C.coral}` : undefined,
                whiteSpace: "nowrap",
              }}
            >
              {display}
            </span>
          </div>
          {CALC_KEYS.map((row, r) =>
            row.map((k, col) => {
              const kc = keyColors(k);
              const isP = pressed === k;
              return (
                <div
                  key={`${r}-${col}`}
                  style={{
                    position: "absolute", left: 30 + col * 114, top: 490 + r * 114, width: 100, height: 100, borderRadius: 50,
                    background: kc.bg, color: kc.fg, display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: SANS, fontSize: 44, fontWeight: 500, transform: `scale(${isP ? 0.9 + 0.1 * pressProg : 1})`,
                    filter: isP ? `brightness(${1.8 - 0.8 * pressProg})` : undefined,
                  }}
                >
                  {k}
                </div>
              );
            }),
          )}
          {error > 0 &&
            Array.from({length: 7}).map((_, i) => (
              <div
                key={i}
                style={{
                  position: "absolute", left: 0, width: SCREEN.w, top: random(`gb${seed}-${i}`) * SCREEN.h, height: 6 + random(`gh${seed}-${i}`) * 46,
                  transform: `translateX(${jitter(`gx${seed}-${i}`, 60 * error)}px)`, background: i % 2 ? `${C.coral}55` : `${C.cyan}44`,
                  opacity: random(`go${seed}-${i}`) < 0.3 + 0.6 * error ? 1 : 0, mixBlendMode: "screen",
                }}
              />
            ))}
        </div>
        {overlay !== undefined && overlayMix > 0 && (
          <div style={{position: "absolute", inset: 0, background: C.bg, opacity: overlayMix, overflow: "hidden"}}>{overlay}</div>
        )}
        <div style={{position: "absolute", top: 16, left: SCREEN.w / 2 - 70, width: 140, height: 40, borderRadius: 20, background: "#000"}} />
      </div>
    </div>
  );
};

// ───────────────────────────── BLOC 1: HOOK (0 → escola) ─────────────────────────────
const GravityWell: React.FC<{t: number; swallow: number}> = ({t, swallow}) => (
  <ThreeCanvas width={W} height={H} style={{position: "absolute", inset: 0}} camera={{position: [0, 0, 12], fov: 40}}>
    <group position={[0, 0.2, 0]} rotation={[-1.05, 0, 0]} scale={1 + swallow * 7}>
      {Array.from({length: 11}).map((_, i) => {
        const r = 0.5 + i * 0.32;
        return (
          <mesh key={i} position={[0, 0, -(10 - i) * 0.16]} rotation={[0, 0, t * (2.4 - i * 0.15)]}>
            <torusGeometry args={[r, 0.018 + i * 0.002, 8, 96, Math.PI * 1.6]} />
            <meshBasicMaterial color={i % 2 ? C.violet : C.cyan} transparent opacity={0.85 - i * 0.06} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, -1.7]} rotation={[0, 0, -t * 3]}>
        <torusGeometry args={[0.62, 0.08, 16, 120]} />
        <meshBasicMaterial color={C.amber} />
      </mesh>
      <mesh position={[0, 0, -1.7]}>
        <sphereGeometry args={[0.55, 32, 32]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
    </group>
  </ThreeCanvas>
);

const Bloc1: React.FC<{c: Ctx}> = ({c}) => {
  const {t, K, frame} = c;
  const alpha = t < K.escola - 0.3 ? 1 : clamp((K.escola - t) / 0.3);
  if (alpha <= 0) return null;

  // Calculadora
  const eqT = K.panic - 0.17;
  let display = "0";
  if (t >= K.un1) display = "1";
  if (t >= K.entre) display = "1÷";
  if (t >= K.zero1) display = "1÷0";
  if (t >= K.panic) display = "MATH ERROR";
  const presses: Array<[number, string]> = [[K.un1, "1"], [K.entre, "÷"], [K.zero1, "0"], [eqT, "="]];
  let pressed: string | null = null;
  let pressProg = 0;
  for (const [pt, key] of presses) {
    if (t >= pt && t < pt + 0.18) {
      pressed = key;
      pressProg = (t - pt) / 0.18;
    }
  }
  const errorAmt = t < K.panic ? 0 : interp(t, [K.panic, K.error, K.error + 0.5], [0.55, 1, 0.7]);
  const push = 1 + 0.05 * prog(t, 0, K.panic, easeInOutCubic);
  const shake = errorAmt * (t < K.error + 0.6 ? 14 : 5);
  const sweep = prog(t, K.radars, K.radars + 0.25, easeInCubic);
  const phoneOn = t < K.radars + 0.26;

  // Radar
  const flash = t >= K.radars && t < K.radars + 0.9 ? 1 - easeOutCubic((t - K.radars) / 0.9) : 0;
  const radarA = win(t, K.radars + 0.1, K.interes, 0.1, 0.2);
  const speed = Math.round(interp(t, [K.radars + 0.1, K.radars + 0.6], [0, 127]));

  // Interès compost
  const intA = win(t, K.interes, K.forats + 0.65, 0.15, 0.1);
  const pc = prog(t, K.interes, K.interes + 1.4, easeOutCubic);
  const pf = prog(t, K.forats, K.forats + 0.6, easeInCubic);
  const E3 = Math.exp(3) - 1;
  const ex = (u: number) => 150 + 780 * u;
  const ey = (u: number) => 1300 - 760 * (Math.exp(3 * u) - 1) / E3;
  let curve = "";
  for (let i = 0; i <= 60; i++) {
    const u = (i / 60) * pc;
    curve += `${i ? "L" : "M"}${ex(u).toFixed(1)},${ey(u).toFixed(1)}`;
  }

  // Forat negre + Queda't
  const wellA = win(t, K.forats, K.quedat + 0.5, 0.3, 0.05);
  const swallow = prog(t, K.quedat, K.quedat + 0.45, easeInCubic);
  const shock = prog(t, K.quedat + 0.3, K.quedat + 1.1, easeOutCubic);
  const countA = win(t, K.quedat + 0.55, K.escola, 0.2, 0.25);
  const countP = prog(t, K.quedat + 0.55, K.escola);
  const circ = 2 * Math.PI * 210;

  return (
    <AbsoluteFill style={{opacity: alpha}}>
      {phoneOn && (
        <Phone
          display={display} error={errorAmt} pressed={pressed} pressProg={pressProg} seed={frame} t={t}
          style={{
            transform: `translate(${jitter(`s1x${frame}`, shake)}px, ${jitter(`s1y${frame}`, shake)}px) scale(${push})`,
            clipPath: sweep > 0 ? `inset(0 0 0 ${sweep * 100}%)` : undefined,
          }}
        />
      )}

      {radarA > 0 && (
        <svg width={W} height={H} style={{position: "absolute", opacity: radarA}}>
          {[[240, 640, 1, 1], [840, 640, -1, 1], [240, 1160, 1, -1], [840, 1160, -1, -1]].map(([x, y, dx, dy], i) => (
            <path key={i} d={`M${x},${y + dy * 80} L${x},${y} L${x + dx * 80},${y}`} stroke={C.amber} strokeWidth={8} fill="none" />
          ))}
          <circle cx={290} cy={690} r={14} fill={C.coral} opacity={blink(t, 4) ? 1 : 0.2} />
          <text x={540} y={930} textAnchor="middle" fill={C.amber} fontFamily={MONO} fontSize={150} fontWeight={700} filter="url(#rl10-glow)">{speed}</text>
          <text x={540} y={1010} textAnchor="middle" fill={C.amber} fontFamily={MONO} fontSize={52}>km/h</text>
          <text x={540} y={1100} textAnchor="middle" fill={C.gray} fontFamily={MONO} fontSize={38}>RADAR · v = Δx / Δt</text>
          <Glows />
        </svg>
      )}

      {intA > 0 && (
        <svg width={W} height={H} style={{position: "absolute", opacity: intA}}>
          <Glows />
          <g transform={`translate(540 900) rotate(${pf * 260}) scale(${1 - pf * 0.95}) translate(-540 -900)`} opacity={1 - pf * 0.8}>
            <text x={540} y={560} textAnchor="middle" fill={C.cyan} fontFamily={MONO} fontSize={48} letterSpacing={6}>INTERÈS COMPOST</text>
            <line x1={150} y1={1300} x2={940} y2={1300} stroke={C.grid} strokeWidth={4} />
            {Array.from({length: 7}).map((_, s) => {
              const u = (s + 0.6) / 7.2;
              const n = Math.max(1, Math.round((1300 - ey(u)) / 18));
              const vis = Math.floor(n * clamp((pc - u) * 5));
              return Array.from({length: vis}).map((__, k) => (
                <ellipse key={`${s}-${k}`} cx={ex(u)} cy={1290 - k * 18} rx={34} ry={10} fill={`${C.amber}33`} stroke={k % 3 ? C.amber : C.cyan} strokeWidth={3} />
              ));
            })}
            <path d={curve} stroke={C.cyan} strokeWidth={10} fill="none" strokeLinecap="round" filter="url(#rl10-glow)" />
          </g>
        </svg>
      )}

      {wellA > 0 && (
        <AbsoluteFill style={{opacity: wellA}}>
          <GravityWell t={t} swallow={swallow} />
        </AbsoluteFill>
      )}
      {swallow > 0 && <AbsoluteFill style={{background: "#000", opacity: swallow}} />}
      {shock > 0 && shock < 1 && (
        <svg width={W} height={H} style={{position: "absolute"}}>
          <circle cx={540} cy={900} r={shock * 1300} fill="none" stroke={C.cyan} strokeWidth={34 * (1 - shock) + 2} opacity={1 - shock} />
        </svg>
      )}
      {countA > 0 && (
        <svg width={W} height={H} style={{position: "absolute", opacity: countA}}>
          <Glows />
          <circle cx={540} cy={880} r={210} fill="none" stroke={C.grid} strokeWidth={16} />
          <circle cx={540} cy={880} r={210} fill="none" stroke={C.cyan} strokeWidth={16} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * countP} transform="rotate(-90 540 880)" filter="url(#rl10-glow)" />
          <text x={540} y={940} textAnchor="middle" fill={C.white} fontFamily={MONO} fontSize={170} fontWeight={700}>60</text>
          <text x={540} y={1160} textAnchor="middle" fill={C.gray} fontFamily={MONO} fontSize={44} letterSpacing={10}>SEGONS</text>
        </svg>
      )}
      {flash > 0 && <AbsoluteFill style={{background: "#fff", opacity: flash}} />}
    </AbsoluteFill>
  );
};

// ───────────────────────────── BLOC 2: PERÒ… (escola → límit) ─────────────────────────────
const Slab: React.FC<{x: number; y: number; w: number; h: number; d?: number; color?: string; opacity?: number}> = ({
  x, y, w, h, d = 30, color = C.violet, opacity = 1,
}) => (
  <g opacity={opacity}>
    <polygon points={`${x},${y} ${x + d},${y - d} ${x + w + d},${y - d} ${x + w},${y}`} fill={color} opacity={0.55} />
    <polygon points={`${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}`} fill={color} opacity={0.32} />
    <rect x={x} y={y} width={Math.max(0.5, w)} height={h} fill={color} opacity={0.9} stroke="#C4B5FD" strokeWidth={w > 8 ? 2 : 0} />
  </g>
);

const PersonShape: React.FC<{color: string; dash?: string}> = ({color, dash}) => (
  <>
    <circle cx={0} cy={-95} r={38} fill="none" stroke={color} strokeWidth={6} strokeDasharray={dash} />
    <path d="M -62 70 L -62 0 Q -62 -42 -20 -42 L 20 -42 Q 62 -42 62 0 L 62 70 Z" fill={`${color}14`} stroke={color} strokeWidth={6} strokeLinejoin="round" strokeDasharray={dash} />
  </>
);

const Bloc2: React.FC<{c: Ctx}> = ({c}) => {
  const {t, K, frame} = c;
  const alpha = win(t, K.escola - 0.15, K.limit + 0.35, 0.25, 0.35);
  if (alpha <= 0) return null;

  // Temps efectiu: 3 fps a partir de "satura" i congelat a "penja"
  const tq = t < K.satura ? t : t < K.penja ? Math.floor(t * 3) / 3 : K.penja;
  const seedT = t < K.satura ? frame : Math.floor(tq * 3) * 1000;

  // Intro "÷"
  const introA = win(t, K.escola - 0.15, K.repartir + 0.3, 0.25, 0.3);
  const introS = 0.6 + 0.4 * sp(c, K.escola);

  // Bloc: geometria repartir → mode FIT_SIZE
  const blockIn = sp(c, K.repartir);
  const q = prog(t, K.canviar, K.canviar + 0.5, easeInOutCubic);
  const G = {x: lerp(280, 180, q), y: lerp(640, 720, q), w: lerp(520, 720, q), h: lerp(170, 190, q)};

  // Repartir entre persones
  const peopleA = clamp(sp(c, K.repartir + 0.15)) * (1 - prog(t, K.canviar, K.canviar + 0.3));
  const duesBump = 1 + 0.12 * Math.sin(Math.PI * prog(t, K.dues, K.dues + 0.35));
  const pm = easeOutCubic(prog(t, K.mig, K.mig + 0.6)) * (1 - prog(t, K.zcc, K.zcc + 0.5, easeInOutCubic));
  const split = prog(t, K.zcc + 0.2, K.zcc + 0.6, easeOutCubic);
  // A "zero coma cinc": sobra la persona de l'esquerra i la mitja persona es centra (meitat sòlida centrada a x = 540)
  const leftA = 1 - prog(t, K.zcc, K.zcc + 0.3);
  const pX = lerp(750, 540 + 31, prog(t, K.zcc, K.zcc + 0.4, easeInOutCubic));
  const errHolo = win(t, K.sentit, K.canviar + 0.3, 0.1, 0.3);
  const redFlash = t >= K.sentit && t < K.sentit + 0.4 ? 0.35 * (1 - (t - K.sentit) / 0.4) : 0;

  // Mida del tros i nombre de trossos
  const pp = prog(t, K.pero2, K.zero2);
  let d = 1;
  if (t >= K.m05) d = 0.5;
  if (t >= K.m01) d = 0.1;
  if (t >= K.pero2) d = Math.pow(10, -(1 + 3 * pp));
  if (t >= K.zero2) d = 0;
  const N = d > 0 ? Math.round(1 / d) : Infinity;
  let gap = 0;
  if (t >= K.dos && t < K.m01) gap = 22 * easeOutCubic(prog(t, K.dos, K.dos + 0.4));
  if (t >= K.m01 && t < K.deu) gap = 22 * (1 - prog(t, K.m01, K.m01 + 0.25));
  if (t >= K.deu && t < K.pero2) gap = 10 * easeOutCubic(prog(t, K.deu, K.deu + 0.4));
  if (t >= K.pero2) gap = 10 * (1 - pp);

  // Làsers
  type Beam = {x: number; p: number; o: number};
  const beams: Beam[] = [];
  if (t >= K.m05 && t < K.m01) beams.push({x: G.x + G.w / 2, p: prog(t, K.m05, K.m05 + 0.45), o: t < K.dos + 0.3 ? 1 : 0.25});
  if (t >= K.m01 && t < K.pero2) {
    for (let i = 1; i < 10; i++) {
      const s = K.m01 + (i - 1) * 0.07;
      beams.push({x: G.x + (G.w * i) / 10, p: prog(t, s, s + 0.3), o: t < K.deu + 0.3 ? 1 : 0.25});
    }
  }
  if (t >= K.pero2 && t < K.zero2) {
    const M = Math.min(N - 1, 180);
    for (let i = 1; i <= M; i++) beams.push({x: G.x + (G.w * i) / (M + 1) + jitter(`bm${frame}-${i}`, 2), p: 1, o: 0.55});
  }

  // Caos
  const chaos = t >= K.zero2;
  const rays = chaos ? Math.round(interp(tq, [K.zero2, K.infinits, K.satura], [14, 70, 150])) : 0;
  const fatal = t >= K.satura;
  const shakeAmp = chaos ? (fatal ? (t < K.penja ? 22 : 0) : interp(t, [K.zero2, K.satura], [3, 14])) : t >= K.sentit && t < K.sentit + 0.4 ? 12 : 0;
  const shX = jitter(`b2x${seedT}`, shakeAmp), shY = jitter(`b2y${seedT}`, shakeAmp);

  // Fórmula superior (KaTeX)
  const states: Array<[number, string, string]> = [
    [K.escola - 1, "\\text{DIVIDIR} = \\,?", C.white],
    [K.repartir, "\\text{DIVIDIR} = \\text{REPARTIR}", C.white],
    [K.dues, "1 \\div 2", C.white],
    [K.mig, "1 \\div 2 = 0{,}5", C.white],
    [K.zcc, "1 \\div 0{,}5 = \\color{#FF2A85}{?}", C.white],
    [K.canviar, "\\text{Quants trossos hi caben?}", C.cyan],
    [K.m05, "1 \\div 0{,}5", C.white],
    [K.dos, "1 \\div 0{,}5 = \\color{#00F5D4}{2}", C.white],
    [K.m01, "1 \\div 0{,}1", C.white],
    [K.deu, "1 \\div 0{,}1 = \\color{#00F5D4}{10}", C.white],
    [K.pero2, `1 \\div ${fmt(d, Math.min(4, Math.max(1, Math.round(-Math.log10(d)))))} = \\color{#00F5D4}{${Number.isFinite(N) ? N : 0}}`, C.white],
    [K.zero2, "1 \\div \\color{#FF2A85}{0} = \\color{#FF2A85}{?}", C.white],
  ];
  let fi = 0;
  states.forEach((s, i) => { if (t >= s[0]) fi = i; });
  const [fStart, fTex, fColor] = states[fi];
  const fPop = fi === 10 ? 1 : 0.85 + 0.15 * sp(c, fStart);

  // Comptador de trossos
  const counterA = win(t, K.m05, K.satura, 0.2, 0.1);
  const counterTxt = !chaos ? `TROSSOS: ${N}` : t < K.infinits ? `TROSSOS: 10^${Math.floor(interp(t, [K.zero2, K.infinits], [4, 40]))}` : `TROSSOS: ∞`;

  // Plantilla del tros
  const tplA = win(t, K.trossos, K.satura, 0.25, 0.1);
  const tplW = t < K.m05 ? G.w * 0.3 * (0.8 + 0.2 * Math.sin(t * 6)) : G.w * d;

  // Peces del bloc
  const pieces: React.ReactNode[] = [];
  if (t < K.canviar) {
    if (pm > 0.001) {
      pieces.push(<Slab key="hl" x={lerp(G.x, 330 - 130, pm)} y={lerp(G.y, 900, pm)} w={G.w / 2} h={G.h} />);
      pieces.push(<Slab key="hr" x={lerp(G.x + G.w / 2, 750 - 130, pm)} y={lerp(G.y, 900, pm)} w={G.w / 2} h={G.h} />);
    } else {
      pieces.push(<Slab key="b" x={G.x} y={G.y} w={G.w} h={G.h} />);
    }
  } else {
    const n = Number.isFinite(N) ? N : 400;
    if (n <= 60) {
      const totalGap = gap * (n - 1);
      const pw = (G.w - totalGap) / n;
      for (let i = 0; i < n; i++) pieces.push(<Slab key={i} x={G.x + i * (pw + gap) - totalGap / 2 + totalGap / 2} y={G.y} w={pw} h={G.h} d={n > 12 ? 10 : 30} />);
    } else {
      pieces.push(<Slab key="b" x={G.x + (chaos ? jitter(`sl${seedT}`, 10) : 0)} y={G.y} w={G.w} h={G.h} color={chaos ? C.coral : C.violet} />);
      const M = Math.min(n, 220);
      for (let i = 1; i < M; i++) pieces.push(<line key={`c${i}`} x1={G.x + (G.w * i) / M} y1={G.y} x2={G.x + (G.w * i) / M} y2={G.y + G.h} stroke={C.bg} strokeWidth={1.5} />);
    }
  }

  return (
    <AbsoluteFill style={{opacity: alpha}}>
      <svg width={W} height={H} style={{position: "absolute", transform: `translate(${shX}px, ${shY}px)`}}>
        <Glows />
        <defs>
          <clipPath id="rl10-pl"><rect x={pX - 150} y={900} width={150} height={400} /></clipPath>
          <clipPath id="rl10-pr"><rect x={pX} y={900} width={150} height={400} /></clipPath>
        </defs>

        {introA > 0 && (
          <text x={540} y={900} textAnchor="middle" fill={C.cyan} fontFamily={SANS} fontSize={380} fontWeight={300}
            opacity={introA} transform={`translate(540 780) scale(${introS}) translate(-540 -780)`} filter="url(#rl10-glow)">÷</text>
        )}

        {blockIn > 0 && <g opacity={clamp(blockIn)} transform={`translate(540 720) scale(${0.7 + 0.3 * blockIn}) translate(-540 -720)`}>{pieces}</g>}

        {pm > 0.5 && t < K.zcc + 0.3 && (
          <>
            <text x={330} y={890 - 40} textAnchor="middle" fill={C.white} fontFamily={MONO} fontSize={54} opacity={prog(t, K.mig + 0.3, K.mig + 0.5)}>½</text>
            <text x={750} y={890 - 40} textAnchor="middle" fill={C.white} fontFamily={MONO} fontSize={54} opacity={prog(t, K.mig + 0.3, K.mig + 0.5)}>½</text>
          </>
        )}

        {peopleA > 0 && (
          <g opacity={peopleA}>
            {leftA > 0 && <g opacity={leftA} transform={`translate(330 1180) scale(${duesBump})`}><PersonShape color={C.gray} /></g>}
            {split <= 0 ? (
              <g transform={`translate(${pX} 1180) scale(${duesBump})`}><PersonShape color={C.gray} /></g>
            ) : (
              <>
                <g clipPath="url(#rl10-pl)"><g transform={`translate(${pX} 1180)`}><PersonShape color={C.gray} /></g></g>
                <g clipPath="url(#rl10-pr)" opacity={0.5 + 0.5 * random(`hol${frame}`)}>
                  <g transform={`translate(${pX + 34 * split + jitter(`hx${frame}`, 6 * split)} ${1180 + jitter(`hy${frame}`, 4 * split)})`}>
                    <PersonShape color={C.coral} dash="10 8" />
                  </g>
                </g>
              </>
            )}
          </g>
        )}

        {errHolo > 0 && (
          <g opacity={errHolo * (blink(t, 6) ? 1 : 0.65)}>
            <rect x={540} y={920} width={460} height={110} rx={14} fill="rgba(255,42,133,0.12)" stroke={C.coral} strokeWidth={3} strokeDasharray="12 6" />
            <text x={770} y={968} textAnchor="middle" fill={C.coral} fontFamily={MONO} fontSize={36} fontWeight={700}>ERROR</text>
            <text x={770} y={1010} textAnchor="middle" fill={C.coral} fontFamily={MONO} fontSize={30}>0,5 PERSONES?!</text>
          </g>
        )}

        {tplA > 0 && (
          <g opacity={tplA}>
            {d > 0 ? (
              <rect x={G.x} y={560} width={Math.max(2, tplW)} height={44} fill={`${C.amber}22`} stroke={C.amber} strokeWidth={3} strokeDasharray="10 6" />
            ) : (
              <line x1={G.x} y1={550} x2={G.x} y2={614} stroke={C.coral} strokeWidth={5} />
            )}
            <text x={G.x} y={540} fill={d > 0 ? C.amber : C.coral} fontFamily={MONO} fontSize={36}>
              {t < K.m05 ? "mida = ?" : `mida = ${d > 0 ? fmt(d, Math.max(1, Math.round(-Math.log10(d)))) : "0"}`}
            </text>
            <line x1={G.x} y1={G.y + G.h + 50} x2={G.x + G.w} y2={G.y + G.h + 50} stroke={C.amber} strokeWidth={3} />
            <line x1={G.x} y1={G.y + G.h + 36} x2={G.x} y2={G.y + G.h + 64} stroke={C.amber} strokeWidth={3} />
            <line x1={G.x + G.w} y1={G.y + G.h + 36} x2={G.x + G.w} y2={G.y + G.h + 64} stroke={C.amber} strokeWidth={3} />
            <text x={540} y={G.y + G.h + 100} textAnchor="middle" fill={C.amber} fontFamily={MONO} fontSize={36}>1 bloc</text>
          </g>
        )}

        {beams.map((b, i) => {
          const yEnd = lerp(G.y - 40, G.y + G.h, b.p);
          return (
            <g key={i} opacity={b.o}>
              <line x1={b.x} y1={440} x2={b.x} y2={yEnd} stroke={C.cyan} strokeWidth={beams.length > 40 ? 1.5 : 4} filter={beams.length > 40 ? undefined : "url(#rl10-glow)"} />
              {b.p > 0 && b.p < 1 && <circle cx={b.x} cy={yEnd} r={10} fill="#fff" filter="url(#rl10-glow)" />}
            </g>
          );
        })}

        {rays > 0 &&
          Array.from({length: rays}).map((_, i) => (
            <line key={i}
              x1={random(`rx1${seedT}-${i}`) * W} y1={random(`ry1${seedT}-${i}`) * 1450}
              x2={random(`rx2${seedT}-${i}`) * W} y2={random(`ry2${seedT}-${i}`) * 1450}
              stroke={i % 3 === 0 ? C.coral : i % 3 === 1 ? C.cyan : C.white} strokeWidth={1 + random(`rw${seedT}-${i}`) * 4} opacity={0.65} />
          ))}

        {counterA > 0 && (
          <text x={540} y={1360} textAnchor="middle" fill={chaos ? C.coral : C.cyan} fontFamily={MONO} fontSize={56} fontWeight={700} opacity={counterA}>{counterTxt}</text>
        )}
      </svg>

      {!fatal && (
        <FormulaBox y={250} scale={fPop} border={chaos ? C.coral : C.violet}>
          <Tex tex={fTex} size={70} color={fColor} />
        </FormulaBox>
      )}

      {redFlash > 0 && <AbsoluteFill style={{background: C.coral, opacity: redFlash}} />}

      {fatal && (
        <>
          <AbsoluteFill style={{background: C.coral, opacity: t < K.penja ? (blink(tq, 3) ? 0.45 : 0.32) : 0.38, mixBlendMode: "multiply"}} />
          <AbsoluteFill style={{background: "rgba(80,0,20,0.35)"}} />
          <div style={{position: "absolute", top: 760, left: 90, width: 900, padding: "40px 0", textAlign: "center", background: "rgba(25,0,8,0.88)",
            border: `4px solid ${C.coral}`, borderRadius: 18, boxShadow: `0 0 60px ${C.coral}88`, opacity: blink(t < K.penja ? tq : t, t < K.penja ? 3 : 1.5) ? 1 : 0.55}}>
            <div style={{fontFamily: MONO, fontSize: 92, fontWeight: 800, color: C.coral, letterSpacing: 4}}>FATAL ERROR</div>
            <div style={{fontFamily: MONO, fontSize: 64, color: C.white, marginTop: 12}}>∞ OVERFLOW</div>
            {t >= K.penja && <div style={{fontFamily: MONO, fontSize: 32, color: C.gray, marginTop: 18}}>SYSTEM HALTED · 0 FPS</div>}
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

// ───────────────────────────── GRÀFICA DEL LÍMIT (Blocs 3-5) ─────────────────────────────
type GraphState = {
  view: View; xp: number | null; trailTo: number; predict: number; beam: number; inf: number; bloom: number;
  gap: number; wallFlash: number; enter: number; readout: number; dim: number; exact: number;
};

const LIM_TEX = "\\lim_{x \\to 0^{+}} \\frac{1}{x}";

/** ∞ que, després d'aparèixer, creix i s'envolta d'un halo celestial (raigs, aura daurada i espurnes). */
const AngelicInfinity: React.FC<{c: Ctx; inf: number}> = ({c, inf}) => {
  const {t, K} = c;
  const grow = prog(t, K.infinit + 0.5, K.infinit + 1.6, easeOutCubic);
  const halo = prog(t, K.infinit + 0.3, K.infinit + 1.4, easeOutCubic);
  const breathe = 1 + 0.04 * Math.sin((t - K.infinit) * 3.2) * grow;
  const scale = (0.6 + 0.4 * inf) * (1 + 0.85 * grow) * breathe;
  const sparkles = Array.from({length: 18}).map((_, i) => {
    const speed = 50 + random(`spk-v${i}`) * 70;
    const life = 2.2;
    const ph = ((t - K.infinit) * (speed / 100) + random(`spk-p${i}`) * life) % life;
    const k = ph / life;
    return {
      x: jitter(`spk-x${i}`, 150),
      y: 40 - k * 220,
      s: 4 + random(`spk-s${i}`) * 7,
      o: Math.sin(Math.PI * k) * halo * (0.6 + 0.4 * Math.sin(t * 9 + i)),
    };
  });
  return (
    <span style={{position: "relative", display: "inline-block", transform: `scale(${scale})`, transformOrigin: "left center"}}>
      {halo > 0 && (
        <>
          {/* Raigs celestials giratoris */}
          <span style={{
            position: "absolute", left: "50%", top: "50%", width: 520, height: 520, marginLeft: -260, marginTop: -260, borderRadius: "50%",
            background: "repeating-conic-gradient(from 0deg, rgba(255,246,213,0.55) 0deg 4deg, rgba(255,246,213,0) 4deg 18deg)",
            WebkitMaskImage: "radial-gradient(circle, #000 18%, transparent 68%)", maskImage: "radial-gradient(circle, #000 18%, transparent 68%)",
            transform: `rotate(${(t - K.infinit) * 18}deg) scale(${0.5 + 0.5 * halo})`, opacity: 0.75 * halo, pointerEvents: "none",
          }} />
          {/* Aura daurada i blanca */}
          <span style={{
            position: "absolute", left: "50%", top: "50%", width: 340, height: 340, marginLeft: -170, marginTop: -170, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,255,245,0.85) 0%, rgba(255,226,150,0.45) 28%, rgba(0,245,212,0.18) 52%, transparent 70%)",
            transform: `scale(${(0.6 + 0.4 * halo) * (1 + 0.08 * Math.sin(t * 4))})`, opacity: halo, pointerEvents: "none",
          }} />
          {/* Anell d'àngel */}
          <span style={{
            position: "absolute", left: "50%", top: -44, width: 150, height: 30, marginLeft: -75, borderRadius: "50%",
            border: "5px solid rgba(255,236,170,0.95)", boxShadow: "0 0 22px rgba(255,236,170,0.9), inset 0 0 12px rgba(255,236,170,0.7)",
            transform: `translateY(${-6 * Math.sin(t * 2.4)}px)`, opacity: halo, pointerEvents: "none",
          }} />
          {/* Espurnes ascendents */}
          {sparkles.map((s, i) => (
            <span key={i} style={{
              position: "absolute", left: `calc(50% + ${s.x}px)`, top: `calc(50% + ${s.y}px)`, width: s.s, height: s.s, borderRadius: "50%",
              background: i % 3 === 0 ? C.cyan : "#FFF6D5", boxShadow: `0 0 ${s.s * 2}px ${i % 3 === 0 ? C.cyan : "#FFE7A3"}`, opacity: s.o, pointerEvents: "none",
            }} />
          ))}
        </>
      )}
      <span style={{position: "relative", filter: halo > 0 ? `drop-shadow(0 0 ${14 * halo}px #FFF6D5) drop-shadow(0 0 ${30 * halo}px ${C.cyan})` : undefined}}>
        <Tex tex={"\\infty"} size={86} color={halo > 0.5 ? "#E9FFFB" : C.cyan} glow={C.cyan} />
      </span>
    </span>
  );
};

const GraphLayer: React.FC<{c: Ctx; g: GraphState; children?: React.ReactNode}> = ({c, g, children}) => {
  const {view: v} = g;
  const tx = ticks(v.x0, v.x1);
  const ty = ticks(v.y0, v.y1);
  const dx = decimalsFor(tx.s), dy = decimalsFor(ty.s);
  const wallX = mapX(v, 0);
  const x0Y = mapY(v, 0);
  const px = g.xp !== null ? mapX(v, g.xp) : 0;
  const py = g.xp !== null ? mapY(v, 1 / g.xp) : 0;
  // Direcció de viatge (cap a x més petit) en coordenades de pantalla
  let dirX = -1, dirY = 0;
  if (g.xp !== null) {
    const qx = mapX(v, g.xp * 0.85), qy = mapY(v, 1 / (g.xp * 0.85));
    const L = Math.hypot(qx - px, qy - py) || 1;
    dirX = (qx - px) / L;
    dirY = (qy - py) / L;
  }
  const ang = Math.atan2(dirY, dirX);
  const bl = 300, ha = 0.32;
  const xLow = g.xp !== null ? g.xp * Math.pow(Math.max(1e-6, (1 / (v.y1 * 1.6)) / g.xp), g.predict) : 0;

  return (
    <AbsoluteFill style={{opacity: g.enter * (1 - g.dim * 0.6), transform: `scale(${0.92 + 0.08 * g.enter})`}}>
      <svg width={W} height={H} style={{position: "absolute"}}>
        <Glows />
        <rect x={PLOT.left} y={PLOT.top} width={PLOT.right - PLOT.left} height={PLOT.bottom - PLOT.top} fill="rgba(7,9,14,0.7)" stroke={C.grid} strokeWidth={2} rx={12} />
        <g clipPath="url(#rl10-plot)">
          {tx.out.map((x) => <line key={`gx${x}`} x1={mapX(v, x)} y1={PLOT.top} x2={mapX(v, x)} y2={PLOT.bottom} stroke={C.grid} strokeWidth={2} />)}
          {ty.out.map((y) => <line key={`gy${y}`} x1={PLOT.left} y1={mapY(v, y)} x2={PLOT.right} y2={mapY(v, y)} stroke={C.grid} strokeWidth={2} />)}
          <line x1={PLOT.left} y1={x0Y} x2={PLOT.right} y2={x0Y} stroke={C.gray} strokeWidth={3} opacity={0.6} />
          {v.x0 < 0 && <path d={hyperPath(v, 1e-6, -v.x0, -1)} stroke={C.violet} strokeWidth={4} fill="none" opacity={0.3} />}
          <line x1={wallX} y1={PLOT.top} x2={wallX} y2={PLOT.bottom} stroke={C.coral} strokeWidth={8 + 10 * g.wallFlash} filter="url(#rl10-glow)" opacity={0.9} />
          <rect x={wallX - 40} y={PLOT.top} width={40} height={PLOT.bottom - PLOT.top} fill={C.coral} opacity={0.08 + 0.2 * g.wallFlash} />
          {g.xp !== null && <path d={hyperPath(v, g.xp, Math.max(g.trailTo, g.xp * 1.001))} stroke={C.cyan} strokeWidth={7} fill="none" filter="url(#rl10-glow)" />}
          {g.xp !== null && g.predict > 0 && (
            <path d={hyperPath(v, xLow, g.xp)} stroke={C.cyan} strokeWidth={5} fill="none" strokeDasharray="16 12" opacity={0.85} />
          )}
          {g.xp !== null && g.beam > 0 && (
            <polygon
              points={`${px},${py} ${px + bl * Math.cos(ang - ha)},${py + bl * Math.sin(ang - ha)} ${px + bl * Math.cos(ang + ha)},${py + bl * Math.sin(ang + ha)}`}
              fill="url(#rl10-beam)" opacity={g.beam} transform={`rotate(0)`}
              style={{transformOrigin: `${px}px ${py}px`}}
            />
          )}
          {g.exact > 0 && (
            <g opacity={g.exact}>
              <circle cx={wallX} cy={(PLOT.top + PLOT.bottom) / 2} r={46} fill="rgba(0,0,0,0.8)" stroke={C.amber} strokeWidth={4} />
              <text x={wallX} y={(PLOT.top + PLOT.bottom) / 2 + 20} textAnchor="middle" fill={C.amber} fontFamily={MONO} fontSize={56} fontWeight={700}>?</text>
            </g>
          )}
          {g.xp !== null && g.gap > 0 && (
            <g opacity={g.gap}>
              <line x1={wallX} y1={py + 60} x2={px} y2={py + 60} stroke={C.amber} strokeWidth={4} />
              <line x1={wallX} y1={py + 44} x2={wallX} y2={py + 76} stroke={C.amber} strokeWidth={4} />
              <line x1={px} y1={py + 44} x2={px} y2={py + 76} stroke={C.amber} strokeWidth={4} />
              <text x={Math.max(px, wallX) + 30} y={py + 74} fill={C.amber} fontFamily={MONO} fontSize={40}>Δx → 0⁺</text>
            </g>
          )}
          {g.xp !== null && (
            <g filter={g.bloom > 0 ? "url(#rl10-bloom)" : "url(#rl10-glow)"}>
              <circle cx={px} cy={py} r={34 + 30 * g.bloom + 6 * Math.sin(c.t * 10)} fill="none" stroke={C.cyan} strokeWidth={3} opacity={0.5} />
              <circle cx={px} cy={py} r={16 + 8 * g.bloom} fill={g.bloom > 0.5 ? "#fff" : C.cyan} />
            </g>
          )}
        </g>
        {tx.out.map((x) => {
          const X = mapX(v, x);
          return X > PLOT.left + 30 && X < PLOT.right - 30 ? (
            <text key={`lx${x}`} x={X} y={PLOT.bottom + 40} textAnchor="middle" fill={C.gray} fontFamily={MONO} fontSize={26}>{fmt(x, dx)}</text>
          ) : null;
        })}
        {ty.out.map((y) => {
          const Y = mapY(v, y);
          return Y > PLOT.top + 20 && Y < PLOT.bottom - 20 && y !== 0 ? (
            <text key={`ly${y}`} x={PLOT.left + 10} y={Y - 8} fill={C.gray} fontFamily={MONO} fontSize={24} opacity={0.7}>{fmt(y, dy)}</text>
          ) : null;
        })}
        <text x={Math.min(PLOT.right - 120, Math.max(PLOT.left + 10, wallX + 14))} y={PLOT.top + 40} fill={C.coral} fontFamily={MONO} fontSize={32} fontWeight={700}>x = 0</text>
      </svg>
      {g.xp !== null && g.readout > 0 && (
        <div style={{position: "absolute", left: clamp(px + 44, 90, 700), top: clamp(py - 110, PLOT.top + 20, PLOT.bottom - 120), opacity: g.readout,
          fontFamily: MONO, fontSize: 30, color: C.cyan, background: "rgba(0,0,0,0.7)", padding: "8px 16px", borderRadius: 10, border: `1px solid ${C.cyan}55`}}>
          <div>x = {fmt(g.xp, g.xp < 0.01 ? 4 : 3)}</div>
          <div>1/x = {fmt(1 / g.xp, 1)}</div>
        </div>
      )}
      <FormulaBox y={250} opacity={clamp(g.enter * 1.5)}>
        <span style={{display: "inline-flex", alignItems: "center", gap: 18}}>
          <Tex tex={LIM_TEX} size={78} color={C.violet} glow={`${C.violet}88`} />
          {g.inf > 0 && (
            <span style={{display: "inline-flex", alignItems: "center", gap: 14, opacity: clamp(g.inf)}}>
              <Tex tex={"="} size={86} color={C.white} />
              <AngelicInfinity c={c} inf={g.inf} />
            </span>
          )}
        </span>
      </FormulaBox>
      {children}
    </AbsoluteFill>
  );
};

// ───────────────────────────── BLOC 3: PER TANT… EL LÍMIT (límit → mira) ─────────────────────────────
const V3: View = {x0: -1, x1: 4, y0: -0.6, y1: 6};

const Bloc3: React.FC<{c: Ctx}> = ({c}) => {
  const {t, K} = c;
  if (t < K.limit - 0.05 || t >= K.mira) return null;
  const enter = clamp(sp(c, K.limit));
  const xp = t < K.radar ? null : interp(t, [K.radar, K.viatges, K.estampar, K.mira], [3.6, 1.2, 0.5, 0.32]);
  const pulse = prog(t, K.limit, K.limit + 0.7, easeOutCubic);
  const g: GraphState = {
    view: V3,
    xp,
    trailTo: 4.4,
    predict: prog(t, K.estampar, K.estampar + 0.7, easeOutCubic),
    beam: t < K.radar ? 0 : clamp(sp(c, K.radar)) * (t >= K.viatges ? 1 : 0.6) * (0.85 + 0.15 * Math.sin(t * 14)),
    inf: 0,
    bloom: 0,
    gap: 0,
    wallFlash: t >= K.estampar ? Math.max(0, 1 - (t - K.estampar) / 0.5) : 0,
    enter,
    readout: t < K.radar ? 0 : clamp(sp(c, K.radar + 0.2)),
    dim: 0,
    exact: win(t, K.exacte - 0.2, K.exacte + 1.3, 0.15, 0.3),
  };
  return (
    <>
      <GraphLayer c={c} g={g}>
        {g.predict > 0.85 && (
          <svg width={W} height={H} style={{position: "absolute"}}>
            <polygon points={`${mapX(V3, 0.17) - 22},${PLOT.top + 60} ${mapX(V3, 0.17) + 22},${PLOT.top + 60} ${mapX(V3, 0.17)},${PLOT.top + 18}`} fill={C.cyan} opacity={(g.predict - 0.85) / 0.15} />
          </svg>
        )}
      </GraphLayer>
      {pulse > 0 && pulse < 1 && (
        <svg width={W} height={H} style={{position: "absolute"}}>
          <circle cx={540} cy={900} r={pulse * 1400} fill="none" stroke={C.cyan} strokeWidth={60 * (1 - pulse) + 2} opacity={1 - pulse} />
        </svg>
      )}
    </>
  );
};

// ───────────────────────────── BLOC 4: CLÍMAX → ∞ (mira → cta) ─────────────────────────────
const V4A: View = {x0: -0.06, x1: 0.5, y0: -1, y1: 24};
const VPEL: View = {x0: -0.004, x1: 0.03, y0: -20, y1: 600};
const VEND: View = {x0: -0.008, x1: 0.05, y0: -40, y1: 560};
const X_FINAL = 0.0022;

/** Vista de càmera de la gràfica en funció del temps (Blocs 3-5). */
const viewAt = (c: Ctx): View => {
  const {t, K} = c;
  let v = V3;
  if (t >= K.micro) v = lerpView(V3, V4A, prog(t, K.micro, K.micro + 1.2, easeInOutCubic));
  if (t >= K.pel) v = lerpView(V4A, VPEL, prog(t, K.pel, K.pel + 0.8, easeInOutCubic));
  if (t >= K.infinit) v = lerpView(VPEL, VEND, prog(t, K.infinit, K.infinit + 0.9, easeInOutCubic));
  return v;
};

const graphStateLate = (c: Ctx): GraphState => {
  const {t, K} = c;
  const xp = interp(t, [K.mira, K.coet, K.coet + 0.9, K.pel, K.pel + 0.8], [0.32, 0.32, 0.045, 0.045, X_FINAL]);
  return {
    view: viewAt(c),
    xp,
    trailTo: 4.4,
    predict: 1 - prog(t, K.coet, K.coet + 0.6),
    beam: 1 - prog(t, K.micro, K.micro + 0.8),
    inf: clamp(sp(c, K.infinit)),
    bloom: t < K.coet ? 0 : clamp(sp(c, K.coet)) * (t < K.pel ? 1 : 0.6),
    gap: win(t, K.pel + 0.4, K.infinit + 0.9, 0.25, 0.4),
    wallFlash: t >= K.pel && t < K.pel + 0.5 ? 0.6 * (1 - (t - K.pel) / 0.5) : 0,
    enter: 1,
    readout: 1,
    dim: 0,
    exact: 0,
  };
};

const Bloc4: React.FC<{c: Ctx}> = ({c}) => {
  const {t, K} = c;
  if (t < K.mira || t >= K.cta) return null;
  const g = graphStateLate(c);
  const zoomFlash = t >= K.micro && t < K.micro + 0.3 ? 0.18 * (1 - (t - K.micro) / 0.3) : 0;
  const infBurst = prog(t, K.infinit, K.infinit + 0.8, easeOutCubic);
  return (
    <>
      <GraphLayer c={c} g={g}>
        {t >= K.coet && t < K.coet + 1.2 && (
          <svg width={W} height={H} style={{position: "absolute"}}>
            {Array.from({length: 14}).map((_, i) => {
              const k = prog(t, K.coet + i * 0.04, K.coet + 0.5 + i * 0.04);
              const x = 520 + jitter(`ck${i}`, 120);
              return k > 0 && k < 1 ? (
                <line key={i} x1={x} y1={1350 - k * 900} x2={x} y2={1350 - k * 900 + 140} stroke={C.cyan} strokeWidth={3} opacity={(1 - k) * 0.7} />
              ) : null;
            })}
          </svg>
        )}
      </GraphLayer>
      {zoomFlash > 0 && <AbsoluteFill style={{background: C.cyan, opacity: zoomFlash}} />}
      {infBurst > 0 && infBurst < 1 && (
        <svg width={W} height={H} style={{position: "absolute"}}>
          <circle cx={540} cy={330} r={80 + infBurst * 700} fill="none" stroke={C.cyan} strokeWidth={24 * (1 - infBurst) + 1} opacity={1 - infBurst} />
        </svg>
      )}
    </>
  );
};

// ───────────────────────────── BLOC 5: CTA + BUCLE PERFECTE (cta → final) ─────────────────────────────
const HEART_PATH = "M 0 60 C -10 50 -120 -10 -120 -80 C -120 -140 -60 -170 0 -110 C 60 -170 120 -140 120 -80 C 120 -10 10 50 0 60 Z";

const CtaContent: React.FC<{c: Ctx}> = ({c}) => {
  const {t, K} = c;
  const g: GraphState = {...graphStateLate(c), dim: clamp(sp(c, K.like)), readout: 1 - prog(t, K.like, K.like + 0.3)};
  const heartIn = sp(c, K.like);
  const beatPh = Math.max(0, Math.sin((t - K.like) * Math.PI * 2 * 1.4));
  const beat = 1 + 0.12 * Math.pow(beatPh, 6);
  const btnIn = sp(c, K.segueix);
  const press = t >= K.segueix + 0.35 && t < K.segueix + 0.6 ? 0.94 : 1;
  return (
    <AbsoluteFill>
      <GraphLayer c={c} g={g} />
      {heartIn > 0 && (
        <div style={{position: "absolute", left: 340, top: 640, width: 400, height: 400, transform: `perspective(900px) rotateY(${Math.sin(t * 2.2) * 22}deg) scale(${heartIn * beat})`}}>
          <svg width={400} height={400} viewBox="-200 -220 400 400">
            <defs>
              <radialGradient id="rl10-heart" cx="35%" cy="30%" r="80%">
                <stop offset="0" stopColor="#FFB3D1" />
                <stop offset="0.35" stopColor={C.coral} />
                <stop offset="1" stopColor="#7A0B3A" />
              </radialGradient>
              <filter id="rl10-hglow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="14" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <path d={HEART_PATH} transform="translate(8 14)" fill="#3A0019" opacity={0.8} />
            <path d={HEART_PATH} fill="url(#rl10-heart)" filter="url(#rl10-hglow)" />
            <ellipse cx={-55} cy={-100} rx={30} ry={18} fill="#fff" opacity={0.35} transform="rotate(-30 -55 -100)" />
          </svg>
        </div>
      )}
      {btnIn > 0 && (
        <div style={{position: "absolute", top: 1110, left: 0, width: W, display: "flex", justifyContent: "center", opacity: clamp(btnIn)}}>
          <div style={{
            transform: `scale(${(0.7 + 0.3 * btnIn) * press})`, padding: "26px 64px", borderRadius: 70, border: `4px solid ${C.cyan}`,
            background: "rgba(0,245,212,0.12)", boxShadow: `0 0 50px ${C.cyan}88, inset 0 0 30px ${C.cyan}33`,
            fontFamily: MONO, fontSize: 52, fontWeight: 800, color: C.cyan, letterSpacing: 4, display: "flex", alignItems: "center", gap: 24,
          }}>
            <span style={{fontSize: 72, lineHeight: 1}}>+</span> SEGUEIX-ME
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const LOOP_FADE_S = 0.28;
const COVER_K = Math.max(SCREEN.w / W, SCREEN.h / H);

const Bloc5: React.FC<{c: Ctx}> = ({c}) => {
  const {t, K, tEnd} = c;
  if (t < K.cta) return null;
  if (t < K.proxima) return <CtaContent c={c} />;

  // Zoom out vertiginós: la gràfica estava dins la pantalla de la calculadora
  const zt = prog(t, K.proxima, tEnd - LOOP_FADE_S, easeInOutCubic);
  const s = lerp(2.3, 1, zt);
  const ty = lerp(H / 2 - PHONE.cy, 0, zt);
  const mix = 1 - prog(t, tEnd - LOOP_FADE_S, tEnd);
  const flash = t < K.proxima + 0.25 ? 0.35 * (1 - (t - K.proxima) / 0.25) : 0;
  const atEnd = mix <= 0;
  return (
    <AbsoluteFill>
      <Phone
        display="0"
        t={t}
        overlayMix={mix}
        overlay={
          <div style={{position: "absolute", left: (SCREEN.w - W * COVER_K) / 2, top: (SCREEN.h - H * COVER_K) / 2, width: W, height: H, transform: `scale(${COVER_K})`, transformOrigin: "0 0"}}>
            <CtaContent c={c} />
          </div>
        }
        style={{transform: atEnd ? "translate(0px, 0px) scale(1)" : `translate(0px, ${ty}px) scale(${s})`}}
      />
      {flash > 0 && <AbsoluteFill style={{background: "#fff", opacity: flash}} />}
    </AbsoluteFill>
  );
};

// ───────────────────────────── HUD SUPERIOR ─────────────────────────────
const fmtClock = (s: number) => {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${String(m).padStart(2, "0")}:${r.toFixed(1).padStart(4, "0")}`;
};

const modeAt = (c: Ctx): {label: string; color: string} => {
  const {t, K} = c;
  if (t < K.panic) return {label: "INPUT: 1÷0", color: C.cyan};
  if (t < K.radars) return {label: "ERROR: DIV/0", color: C.coral};
  if (t < K.interes) return {label: "SCAN: RADAR", color: C.amber};
  if (t < K.forats) return {label: "MODE: EXP_GROWTH", color: C.cyan};
  if (t < K.escola) return {label: "MODE: GRAVITY_WELL", color: C.violet};
  if (t < K.canviar) return {label: "MODE: SHARE", color: C.cyan};
  if (t < K.satura) return {label: "MODE: FIT_SIZE", color: C.cyan};
  if (t < K.limit) return {label: "∞ OVERFLOW", color: C.coral};
  if (t < K.micro) return {label: "MODE: LIMIT x→0⁺", color: C.violet};
  if (t < K.cta) {
    const v = viewAt(c);
    return {label: `ZOOM ×${Math.round((V3.x1 - V3.x0) / (v.x1 - v.x0))}`, color: C.cyan};
  }
  if (t < K.proxima) return {label: "MODE: CTA", color: C.amber};
  return {label: "INPUT: 1÷0", color: C.cyan};
};

const Hud: React.FC<{c: Ctx}> = ({c}) => {
  const {t, K, tEnd} = c;
  const m = modeAt(c);
  const overflow = t >= K.zero2 && t < K.limit;
  return (
    <div style={{position: "absolute", top: 120, left: 81, width: W - 162, fontFamily: MONO}}>
      <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, letterSpacing: 2}}>
        <span style={{color: m.color, textShadow: `0 0 14px ${m.color}88`}}>
          ● {overflow && t >= K.satura && !blink(t, 3) ? "" : m.label}
        </span>
        <span style={{color: C.cyan}}>{fmtClock(t)} / {fmtClock(tEnd)}</span>
      </div>
      <div style={{marginTop: 14, height: 4, background: C.grid, borderRadius: 2}}>
        <div style={{width: `${clamp(t / Math.max(0.01, tEnd)) * 100}%`, height: "100%", background: overflow ? C.coral : C.cyan, borderRadius: 2}} />
      </div>
    </div>
  );
};

// ───────────────────────────── SUBTÍTOLS KARAOKE ─────────────────────────────
const Subtitles: React.FC<{c: Ctx; cues: Cue[]}> = ({c, cues}) => {
  const {t} = c;
  const cue = cues.find((q) => t >= q.start && t < q.end);
  if (!cue) return null;
  const pop = 0.92 + 0.08 * sp(c, cue.start);
  return (
    <div style={{position: "absolute", top: 1500, left: 0, width: W, height: 288, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center"}}>
      <div style={{width: W * 0.85, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 22px", transform: `scale(${pop})`}}>
        {cue.words.map((w, i) => {
          const active = t >= w.start && t < w.end;
          const past = t >= w.end;
          const hl = w.key ? C.amber : C.cyan;
          const color = active ? hl : past ? (w.key ? C.amber : C.white) : C.gray;
          return (
            <span key={i} style={{
              fontFamily: SANS, fontWeight: 800, fontSize: 68, lineHeight: 1.15, color, opacity: active || past ? 1 : 0.55,
              transform: `scale(${active ? 1.12 : 1})`, display: "inline-block", textShadow: active ? `0 0 24px ${hl}aa` : "0 3px 10px rgba(0,0,0,0.8)",
            }}>
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ───────────────────────────── SFX ─────────────────────────────
type Sfx = {file: "pop" | "whoosh" | "click" | "impact" | "alert"; at: number; vol?: number; rate?: number};

const buildSfx = (K: Keys): Sfx[] => {
  const s: Sfx[] = [
    // Bloc 1
    {file: "click", at: K.un1}, {file: "click", at: K.entre}, {file: "click", at: K.zero1}, {file: "click", at: K.panic - 0.17},
    {file: "impact", at: K.panic, vol: 0.5}, {file: "alert", at: K.error, vol: 0.9},
    {file: "impact", at: K.radars, vol: 0.7, rate: 1.4}, {file: "click", at: K.radars, rate: 0.6},
    ...Array.from({length: 6}).map((_, i): Sfx => ({file: "pop", at: K.interes + i * 0.09, vol: 0.55, rate: 1 + i * 0.15})),
    {file: "whoosh", at: K.forats, rate: 0.6}, {file: "impact", at: K.quedat, rate: 0.8},
    // Bloc 2
    {file: "pop", at: K.repartir}, {file: "pop", at: K.dues, rate: 1.2}, {file: "pop", at: K.mig, rate: 0.9},
    {file: "alert", at: K.sentit, vol: 0.8}, {file: "whoosh", at: K.canviar, rate: 1.1},
    {file: "click", at: K.m05}, {file: "pop", at: K.dos},
    ...Array.from({length: 9}).map((_, i): Sfx => ({file: "click", at: K.m01 + i * 0.07, vol: 0.6, rate: 1.2})),
    {file: "pop", at: K.deu, rate: 1.3},
    {file: "impact", at: K.zero2, vol: 0.7}, {file: "impact", at: K.satura, rate: 0.7}, {file: "alert", at: K.satura, rate: 0.85},
    // Bloc 3
    {file: "whoosh", at: K.limit, rate: 1.2},
    {file: "click", at: K.radar, rate: 1.5}, {file: "click", at: K.radar + 0.5, rate: 1.5, vol: 0.5}, {file: "click", at: K.radar + 1.0, rate: 1.5, vol: 0.3},
    {file: "pop", at: K.estampar, rate: 0.8},
    // Bloc 4
    {file: "whoosh", at: K.coet, rate: 1.3}, {file: "click", at: K.pel, rate: 0.8},
    {file: "impact", at: K.infinit, rate: 0.6}, {file: "whoosh", at: K.infinit, rate: 0.5, vol: 0.7},
    // Bloc 5
    {file: "pop", at: K.like, rate: 0.8}, {file: "click", at: K.segueix + 0.35, rate: 1.2}, {file: "whoosh", at: K.proxima, rate: 0.9},
  ];
  // Shepard ascendent (però → satura)
  for (let x = K.pero2, i = 0; x < K.satura - 0.1; i++) {
    const k = (x - K.pero2) / Math.max(0.1, K.satura - K.pero2);
    s.push({file: "whoosh", at: x, vol: 0.25 + 0.35 * k, rate: 0.8 + 1.4 * k});
    x += lerp(0.6, 0.25, k);
  }
  // Clicks mecànics accelerats (microscòpica)
  for (let i = 0, x = K.micro; i < 10; i++) {
    s.push({file: "click", at: x, vol: 0.6, rate: 1 + i * 0.08});
    x += lerp(0.16, 0.04, i / 9);
  }
  return s;
};

const SfxTrack: React.FC<{K: Keys; fps: number; total: number}> = ({K, fps, total}) => {
  const list = useMemo(() => buildSfx(K), [K]);
  return (
    <>
      {list.map((s, i) => {
        const from = Math.max(0, Math.round(s.at * fps));
        if (from >= total) return null;
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, total - from)} layout="none">
            <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.vol ?? 0.8} playbackRate={s.rate ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};

// ───────────────────────────── COMPOSICIÓ ─────────────────────────────
export const ReelLimit10: React.FC<MathReelProps> = ({timestamps, voiceFile}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const words = useMemo(() => prepareWords(timestamps), [timestamps]);
  const cues = useMemo(() => buildCues(words), [words]);
  const K = useMemo(() => buildKeys(words), [words]);
  const tEnd = Math.max(0.01, (durationInFrames - 1) / fps);
  const c: Ctx = {t: frame / fps, fps, frame, K, tEnd};

  return (
    <AbsoluteFill style={{background: C.bg, overflow: "hidden"}}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.grid} 2px, transparent 2px), linear-gradient(90deg, ${C.grid} 2px, transparent 2px), linear-gradient(rgba(0,245,212,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,212,0.03) 1px, transparent 1px)`,
          backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
          opacity: 0.6,
        }}
      />
      <Bloc1 c={c} />
      <Bloc2 c={c} />
      <Bloc3 c={c} />
      <Bloc4 c={c} />
      <Bloc5 c={c} />
      <AbsoluteFill style={{background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none"}} />
      <Hud c={c} />
      <Subtitles c={c} cues={cues} />
      {voiceFile && <Audio src={staticFile(voiceFile)} />}
      <SfxTrack K={K} fps={fps} total={durationInFrames} />
    </AbsoluteFill>
  );
};
