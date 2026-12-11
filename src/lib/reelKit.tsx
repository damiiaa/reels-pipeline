/**
 * reelKit — Motor universal de primitives per a Reels científics (1080x1920, dark-neon 3B1B).
 * Extret i generalitzat de `src/ReelLimit10.tsx`. Agnòstic del tema: cap símbol de cap vídeo concret.
 * Un vídeo nou només ha de definir KEY_SPEC, KEYWORDS, modeAt, buildSfx i les escenes matemàtiques.
 */
import React, {useMemo} from "react";
import {AbsoluteFill, Audio, Sequence, random, spring, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {Trail} from "@remotion/motion-blur";
import {
  AlertTriangle, ArrowRight, Bell, Check, ChevronRight, Circle, Heart, Info,
  MessageCircle, MousePointer2, Pause, Play, Search, Settings, Sparkles, TrendingUp,
  User, Wifi, X, Zap,
} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {LAYOUT, PLATFORM_SAFE, type Platform} from "./safe";

// ───────────────────────────── TOKENS ─────────────────────────────
export const C = {
  bg: "#07090E",
  grid: "#141A29",
  cyan: "#00F5D4",
  violet: "#8B5CF6",
  amber: "#F59E0B",
  coral: "#FF2A85",
  gray: "#A3A8AD",
  white: "#F4F7FA",
} as const;
export const MONO = '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace';
export const SANS = 'Inter, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
export const W = 1080;
export const H = 1920;
export const SPRING = {damping: 20, stiffness: 150, mass: 1};
/** Àrea de plot cartesià (px del llenç). Tanca per sobre dels subtítols (1280-1480). */
export const PLOT = LAYOUT.plot;

// ───────────────────────────── TIPUS ─────────────────────────────
export type RawWord = {word: string; start: number; end: number};
export type TimestampsLike = {words?: ReadonlyArray<RawWord> | null};
export type Word = {text: string; norm: string; start: number; end: number; key: boolean};
export type Cue = {start: number; end: number; words: Word[]};
export type KeyMap = Record<string, number>;
export type KeySpec = Record<string, readonly [needle: string, afterSec: number, fallbackSec: number, occurrence?: number]>;
/** Rellotge mínim que necessiten helpers com `sp`. */
export type Clock = {t: number; fps: number};
/** Context de frame passat a totes les escenes. `K` = claus temporals (buildKeys). */
export type Ctx<K extends KeyMap = KeyMap> = {t: number; fps: number; frame: number; K: K; tEnd: number; words?: Word[]};
export type SfxFile = "pop" | "whoosh" | "click" | "impact" | "alert" | "keyboard" | "swipe" | "zap" | "ding";
export type Sfx = {file: SfxFile; at: number; vol?: number; rate?: number};
export type HudMode = {label: string; color: string; alert?: boolean; hidden?: boolean};
export type View = {x0: number; x1: number; y0: number; y1: number};

// ───────────────────────────── PARAULES / SUBTÍTOLS ─────────────────────────────
/** Correccions per defecte Whisper → català correcte. Les claus van en minúscules. */
export const SUBTITLE_FIXES: Record<string, string> = {
  tarjeta: "targeta",
  tergeta: "targeta",
  pixels: "píxels",
  gracis: "gràcies a",
  "l'hora": "alhora",
  votar: "botar",
  oposició: "posició",
};

const TAIL_PUNCT = /[.,?!…:;]+$/;

/** Minúscules, sense accents ni puntuació final, per comparar paraules de Whisper amb el guió. */
export const stripAccents = (s: string): string => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const normalize = (s: string): string =>
  stripAccents(s.toLowerCase().replace(/\*/g, "").replace(TAIL_PUNCT, "").replace(/^[a-z]'/, ""));

const applyFix = (cleaned: string, fixes: Map<string, string>): string => {
  const lower = cleaned.toLowerCase();
  const direct = fixes.get(lower);
  if (direct !== undefined) return direct;
  const tail = lower.match(TAIL_PUNCT);
  if (tail) {
    const base = fixes.get(lower.slice(0, -tail[0].length));
    if (base !== undefined) return base + tail[0];
  }
  return cleaned;
};

/**
 * Normalitza els timestamps de Whisper: aplica correccions, marca paraules clau (`**x**` o ∈ keywords)
 * i ajusta `end` perquè mai se solapi amb la paraula següent.
 */
export const prepareWords = (
  ts: TimestampsLike,
  customFixes: Record<string, string> = {},
  keywordsSet?: ReadonlySet<string> | readonly string[],
): Word[] => {
  const raw = ts.words ?? [];
  const fixes = new Map<string, string>(Object.entries(SUBTITLE_FIXES));
  Object.entries(customFixes).forEach(([k, v]) => fixes.set(k.toLowerCase(), v));
  const kw = new Set<string>(
    keywordsSet ? Array.from(keywordsSet as Iterable<string>).map((k) => stripAccents(k.toLowerCase())) : [],
  );
  return raw.map((w, i) => {
    const cleaned = w.word.replace(/\*\*/g, "").trim();
    const norm = normalize(w.word);
    const next = raw[i + 1];
    const end = Math.max(w.start + 0.05, Math.min(w.end, next ? Math.max(next.start, w.start + 0.05) : w.end));
    return {text: applyFix(cleaned, fixes), norm, start: w.start, end, key: w.word.includes("**") || kw.has(norm)};
  });
};

/** Agrupa paraules en subtítols curts (màx. 4 paraules / 24 caràcters; talla a pauses > 0,35 s i puntuació). */
export const buildCues = (words: Word[]): Cue[] => {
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
/** Primera paraula (prefix de `norm`) amb start ≥ after que cau a < 6 s del fallback; sinó `fallback`. */
export const findNthTime = (
  words: Word[], needle: string, after: number, fallback: number, occurrence = 1,
): number => {
  const n = stripAccents(needle.toLowerCase());
  const matches = words.filter((x) => x.start >= after - 0.05 && x.norm.startsWith(n));
  const w = matches[Math.max(0, occurrence - 1)];
  return w && Math.abs(w.start - fallback) < 6 ? w.start : fallback;
};

export const findTime = (words: Word[], needle: string, after: number, fallback: number): number =>
  findNthTime(words, needle, after, fallback, 1);

/**
 * Resol `keySpec` ({clau: [paraula, buscarAPartirDe(s), fallback(s), ocurrència?]}) a segons reals.
 * `ocurrència` (1 per defecte) permet distingir paraules repetides: `["zero", 20, 24, 2]`.
 * Resultat estrictament creixent segons l'ordre d'inserció (no usar claus numèriques). No falla si Whisper falla.
 */
export const buildKeys = <S extends KeySpec>(words: Word[], keySpec: S): Record<keyof S & string, number> => {
  const out = {} as Record<keyof S & string, number>;
  let prev = -1;
  (Object.keys(keySpec) as Array<keyof S & string>).forEach((k) => {
    const [needle, after, fb, occurrence] = keySpec[k];
    let v = words.length ? findNthTime(words, needle, after, fb, occurrence ?? 1) : fb;
    if (v <= prev) v = prev + 0.05;
    out[k] = v;
    prev = v;
  });
  return out;
};

// ───────────────────────────── MATEMÀTIQUES / INTERPOLACIÓ ─────────────────────────────
export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const easeOutCubic = (x: number): number => 1 - Math.pow(1 - clamp(x), 3);
export const easeInCubic = (x: number): number => Math.pow(clamp(x), 3);
export const easeInOutCubic = (x: number): number => {
  const k = clamp(x);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};
const linear = (x: number): number => clamp(x);
/** Progrés 0→1 de `t` entre a i b amb easing opcional (b ≤ a ⇒ esglaó). */
export const prog = (t: number, a: number, b: number, ease: (x: number) => number = linear): number =>
  b <= a ? (t >= a ? 1 : 0) : ease((t - a) / (b - a));
/** Interpolació lineal per trams, tolerant a xs no estrictament creixents. */
export const interp = (t: number, xs: number[], ys: number[]): number => {
  const x = xs.slice();
  for (let i = 1; i < x.length; i++) if (x[i] <= x[i - 1]) x[i] = x[i - 1] + 1e-3;
  if (t <= x[0]) return ys[0];
  for (let i = 1; i < x.length; i++) if (t <= x[i]) return lerp(ys[i - 1], ys[i], (t - x[i - 1]) / (x[i] - x[i - 1]));
  return ys[ys.length - 1];
};
/** Finestra d'opacitat [a, b) amb fade-in `fin` i fade-out `fout` (s). */
export const win = (t: number, a: number, b: number, fin = 0.2, fout = 0.2): number => {
  if (t < a || t >= b) return 0;
  const i = fin > 0 ? clamp((t - a) / fin) : 1;
  const o = fout > 0 ? clamp((b - t) / fout) : 1;
  return Math.min(i, o);
};
export const blink = (t: number, hz: number): boolean => Math.floor(t * hz) % 2 === 0;
/** Soroll determinista en [-amp, amp] (estable entre renders). */
export const jitter = (seed: string, amp: number): number => (random(seed) - 0.5) * 2 * amp;
/** Spring (SPRING) 0→1 que arrenca a `start` s. Pot sobrepassar 1: usar clamp si cal. */
export const sp = (c: Clock, start: number): number =>
  c.t < start ? 0 : spring({frame: (c.t - start) * c.fps, fps: c.fps, config: SPRING});
/** Nombre amb coma decimal (català). */
export const fmt = (v: number, dec: number): string => v.toFixed(dec).replace(".", ",");
export const fmtClock = (s: number): string => {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${String(m).padStart(2, "0")}:${r.toFixed(1).padStart(4, "0")}`;
};

// ───────────────────────────── PLA CARTESIÀ + CÀMERA ─────────────────────────────
export const mapX = (v: View, x: number): number => PLOT.left + ((x - v.x0) / (v.x1 - v.x0)) * (PLOT.right - PLOT.left);
export const mapY = (v: View, y: number): number => PLOT.bottom - ((y - v.y0) / (v.y1 - v.y0)) * (PLOT.bottom - PLOT.top);
const niceStep = (range: number, target = 5): number => {
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
};
/** Marques "boniques" d'un eix: `s` = pas, `out` = valors (màx. 30). */
export const ticks = (a: number, b: number): {s: number; out: number[]} => {
  const s = niceStep(b - a);
  const out: number[] = [];
  for (let v = Math.ceil(a / s) * s; v <= b && out.length < 30; v += s) out.push(Math.abs(v) < s * 1e-6 ? 0 : v);
  return {s, out};
};
export const decimalsFor = (step: number): number => Math.max(0, -Math.floor(Math.log10(step)));
/** Interpola vistes amb zoom geomètric (exponencial), mantenint l'origen ancorat. */
export const lerpView = (a: View, b: View, k: number): View => {
  const aw = a.x1 - a.x0, bw = b.x1 - b.x0, ah = a.y1 - a.y0, bh = b.y1 - b.y0;
  const w = aw * Math.pow(bw / aw, k);
  const h = ah * Math.pow(bh / ah, k);
  const rx = lerp(-a.x0 / aw, -b.x0 / bw, k);
  const ry = lerp(-a.y0 / ah, -b.y0 / bh, k);
  return {x0: -rx * w, x1: -rx * w + w, y0: -ry * h, y1: -ry * h + h};
};
/**
 * Camí SVG (`d`) de y = fn(x, t) per x ∈ [xMin, xMax]. Talla el traç a les asímptotes / valors no finits.
 * Ideal per a ones, paràboles, hipèrboles, interferències. `t` s'ofereix a fn per animar la funció.
 */
export const mathPath = (
  v: View, fn: (x: number, t: number) => number, xMin: number, xMax: number, samples = 200, t = 0,
): string => {
  const hp = PLOT.bottom - PLOT.top;
  const lo = PLOT.top - hp, hi = PLOT.bottom + hp;
  let d = "";
  let pen = false, prevY = 0, prevOut = false;
  for (let i = 0; i <= samples; i++) {
    const x = lerp(xMin, xMax, i / Math.max(1, samples));
    const y = fn(x, t);
    if (!Number.isFinite(y)) { pen = false; continue; }
    const Y = mapY(v, y);
    const out = Y < lo || Y > hi;
    const Yc = clamp(Y, lo, hi);
    if (pen && Math.abs(Yc - prevY) > hp * 1.5 && (out || prevOut)) pen = false;
    d += `${pen ? "L" : "M"}${mapX(v, x).toFixed(1)},${Yc.toFixed(1)}`;
    pen = true; prevY = Yc; prevOut = out;
  }
  return d;
};

// ───────────────────────────── FONS, GLOWS, KATEX ─────────────────────────────
export const Vignette: React.FC = () => (
  <AbsoluteFill style={{background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none"}} />
);

/** Fons #07090E + doble malla cartesiana (120px / 24px). `vignette` (per defecte true) hi afegeix la vinyeta. */
export const BackgroundGrid: React.FC<{vignette?: boolean}> = ({vignette = true}) => (
  <>
    <AbsoluteFill style={{background: C.bg}} />
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 22% 18%, rgba(139,92,246,0.10), transparent 42%), radial-gradient(circle at 78% 82%, rgba(0,245,212,0.08), transparent 45%)",
        pointerEvents: "none",
      }}
    />
    <AbsoluteFill
      style={{
        backgroundImage: `linear-gradient(${C.grid} 2px, transparent 2px), linear-gradient(90deg, ${C.grid} 2px, transparent 2px), linear-gradient(rgba(0,245,212,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,212,0.03) 1px, transparent 1px)`,
        backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
        opacity: 0.6,
      }}
    />
    {vignette && <Vignette />}
  </>
);

/** Referències `url(#…)` dels filtres de <Glows idPrefix>. */
export const fx = (idPrefix = "rk") => ({
  glow: `url(#${idPrefix}-glow)`,
  bloom: `url(#${idPrefix}-bloom)`,
  plot: `url(#${idPrefix}-plot)`,
  beam: `url(#${idPrefix}-beam)`,
});

/** <defs> SVG: filtres glow/bloom, clipPath del PLOT i gradient de feix. Cal posar-lo DINS de cada <svg>. */
export const Glows: React.FC<{idPrefix?: string}> = ({idPrefix = "rk"}) => (
  <defs>
    <filter id={`${idPrefix}-glow`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="6" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id={`${idPrefix}-bloom`} x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation="18" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <clipPath id={`${idPrefix}-plot`}>
      <rect x={PLOT.left} y={PLOT.top} width={PLOT.right - PLOT.left} height={PLOT.bottom - PLOT.top} />
    </clipPath>
    <linearGradient id={`${idPrefix}-beam`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor={C.cyan} stopOpacity="0.55" />
      <stop offset="1" stopColor={C.cyan} stopOpacity="0" />
    </linearGradient>
  </defs>
);

/** KaTeX en línia (o `display`) amb color i resplendor neó. */
export const Tex: React.FC<{tex: string; size: number; color?: string; glow?: string; display?: boolean}> = ({
  tex, size, color = C.white, glow, display = false,
}) => {
  const html = useMemo(() => katex.renderToString(tex, {throwOnError: false, displayMode: display}), [tex, display]);
  return (
    <span
      style={{fontSize: size, color, textShadow: glow ? `0 0 24px ${glow}` : undefined, whiteSpace: "nowrap"}}
      dangerouslySetInnerHTML={{__html: html}}
    />
  );
};

/** Caixa de fórmula centrada (fons rgba(0,0,0,.8), vora neó). `border` ha de ser hex de 6 dígits. */
export const FormulaBox: React.FC<{children: React.ReactNode; y?: number; opacity?: number; scale?: number; border?: string}> = ({
  children, y = LAYOUT.formulaTop, opacity = 1, scale = 1, border = C.violet,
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

// ───────────────────────────── HUD / SUBTÍTOLS / SFX ─────────────────────────────
/** HUD superior (top 240, dins la zona segura): ● estat, rellotge `mm:ss.d / total` i barra de progrés. */
export const Hud = <X extends Clock & {tEnd: number}>({c, modeAt}: {c: X; modeAt: (c: X) => HudMode}): React.ReactElement => {
  const m = modeAt(c);
  return (
    <div style={{position: "absolute", top: LAYOUT.hudTop, left: 81, width: W - 162, fontFamily: MONO}}>
      <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, letterSpacing: 2}}>
        <span style={{color: m.color, textShadow: `0 0 14px ${m.color}88`}}>● {m.hidden ? "" : m.label}</span>
        <span style={{color: C.cyan}}>{fmtClock(c.t)} / {fmtClock(c.tEnd)}</span>
      </div>
      <div style={{marginTop: 14, height: 4, background: C.grid, borderRadius: 2}}>
        <div style={{width: `${clamp(c.t / Math.max(0.01, c.tEnd)) * 100}%`, height: "100%", background: m.alert ? C.coral : C.cyan, borderRadius: 2}} />
      </div>
    </div>
  );
};

/** Paraula o etiqueta reutilitzable: karaoke, xip de clau, CTA, números. */
export const KeywordChip: React.FC<{
  text: string;
  size?: number;
  color?: string;
  pastColor?: string;
  active?: boolean;
  past?: boolean;
  chip?: boolean;
}> = ({text, size = 68, color = C.amber, pastColor, active = false, past = false, chip = false}) => {
  const on = chip && active;
  const fg = on ? C.bg : active ? color : past ? (pastColor ?? (chip ? color : C.white)) : C.gray;
  return (
    <span style={{
      fontFamily: SANS, fontWeight: 800, fontSize: size, lineHeight: 1.08, color: fg,
      opacity: active || past ? 1 : 0.55,
      transform: `scale(${active ? (on ? 1.06 : 1.12) : 1})`,
      display: "inline-block",
      padding: on ? "2px 14px" : undefined,
      borderRadius: on ? 16 : undefined,
      background: on ? color : undefined,
      boxShadow: on ? `0 0 30px ${color}66` : undefined,
      textShadow: on ? "none" : active ? `0 0 24px ${color}aa` : "0 3px 10px rgba(0,0,0,0.8)",
    }}>
      {text}
    </span>
  );
};

/** Subtítols karaoke: paraula activa cyan, clau amber amb xip, resta blanc/gris; fontSize 68.
 *  `position`: "bottom" (1280-1480, per defecte) o "top" (zona segura superior, 240-440). */
export const Subtitles: React.FC<{c: Clock; cues: Cue[]; position?: "bottom" | "top"}> = ({c, cues, position = "bottom"}) => {
  const {t} = c;
  const cue = cues.find((q) => t >= q.start && t < q.end);
  if (!cue) return null;
  const pop = 0.92 + 0.08 * sp(c, cue.start);
  const top = position === "top" ? LAYOUT.captionTopAlt : LAYOUT.captionTop;
  return (
    <div style={{
      position: "absolute", top, left: 0, width: W, height: LAYOUT.captionHeight,
      background: "rgba(0,0,0,0.68)",
      borderTop: position === "bottom" ? "1px solid rgba(255,255,255,0.06)" : undefined,
      borderBottom: position === "top" ? "1px solid rgba(255,255,255,0.06)" : undefined,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{width: W * 0.9, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "4px 18px", transform: `scale(${pop})`}}>
        {cue.words.map((w, i) => {
          const active = t >= w.start && t < w.end;
          const past = t >= w.end;
          return w.key ? (
            <KeywordChip key={i} text={w.text} color={C.amber} active={active} past={past} chip />
          ) : (
            <KeywordChip key={i} text={w.text} color={C.cyan} pastColor={C.white} active={active} past={past} />
          );
        })}
      </div>
    </div>
  );
};

/** Overlay de control (no surt al render final): zones segures de la plataforma i zona de subtítols. */
export const SafeOverlay: React.FC<{platform?: Platform}> = ({platform = "tiktok"}) => {
  const safe = PLATFORM_SAFE[platform];
  const zone = (style: React.CSSProperties, label: string): React.ReactElement => (
    <div style={{position: "absolute", background: "rgba(255,0,80,0.08)", border: "2px dashed rgba(255,0,80,0.55)", ...style}}>
      <span style={{position: "absolute", top: 6, left: 12, fontFamily: MONO, fontSize: 22, color: "#FF2A85", letterSpacing: 1}}>{label}</span>
    </div>
  );
  return (
    <AbsoluteFill style={{pointerEvents: "none", zIndex: 9999}}>
      {zone({top: 0, left: 0, right: 0, height: safe.top}, `TOP ${safe.top}`)}
      {zone({bottom: 0, left: 0, right: 0, height: safe.bottom}, `BOTTOM ${safe.bottom}`)}
      {zone({top: 0, bottom: 0, left: 0, width: safe.sides}, `SIDE ${safe.sides}`)}
      {zone({top: 0, bottom: 0, right: 0, width: safe.sides}, `SIDE ${safe.sides}`)}
      <div style={{position: "absolute", top: LAYOUT.captionTop, left: 0, width: W, height: LAYOUT.captionHeight, border: "2px solid #00F5D4", background: "rgba(0,245,212,0.06)"}}>
        <span style={{position: "absolute", top: 6, left: 12, fontFamily: MONO, fontSize: 22, color: C.cyan, letterSpacing: 1}}>CAPTIONS {LAYOUT.captionTop}-{LAYOUT.captionBottom}</span>
      </div>
    </AbsoluteFill>
  );
};

/** Dispara cada `Sfx` a `at` s. `dir` = carpeta dins `public/` (per defecte "sfx"). */
export const SfxTrack: React.FC<{sfxList: Sfx[]; fps: number; total: number; dir?: string}> = ({sfxList, fps, total, dir = "sfx"}) => (
  <>
    {sfxList.map((s, i) => {
      const from = Math.max(0, Math.round(s.at * fps));
      if (from >= total) return null;
      return (
        <Sequence key={i} from={from} durationInFrames={Math.max(1, total - from)} layout="none">
          <Audio src={staticFile(`${dir}/${s.file}.wav`)} volume={s.vol ?? 0.8} playbackRate={s.rate ?? 1} />
        </Sequence>
      );
    })}
  </>
);

/** Tensió acústica: whooshes ascendents (rate 0,8→2,2, vol 0,25→0,6 × gain) cada vegada més junts entre start i end. */
export const shepardRiser = (startSec: number, endSec: number, gain = 1): Sfx[] => {
  const out: Sfx[] = [];
  for (let x = startSec; x < endSec - 0.1;) {
    const k = (x - startSec) / Math.max(0.1, endSec - startSec);
    out.push({file: "whoosh", at: x, vol: (0.25 + 0.35 * k) * gain, rate: 0.8 + 1.4 * k});
    x += lerp(0.6, 0.25, k);
  }
  return out;
};

/** `count` clicks mecànics que s'acceleren (interval 0,16→0,04 s) i pugen de to (rate 1→). */
export const accelClicks = (startSec: number, count: number, gain = 1): Sfx[] => {
  const out: Sfx[] = [];
  let x = startSec;
  for (let i = 0; i < count; i++) {
    out.push({file: "click", at: x, vol: 0.6 * gain, rate: 1 + i * 0.08});
    x += lerp(0.16, 0.04, i / Math.max(1, count - 1));
  }
  return out;
};

// ───────────────────────────── DISPOSITIU (mòbil / calculadora / app) ─────────────────────────────
export const DEVICE = {w: 560, h: 1140, cx: 540, cy: 850, inset: 22};
export const SCREEN = {w: DEVICE.w - DEVICE.inset * 2, h: DEVICE.h - DEVICE.inset * 2};
/** Escala perquè un node de 1080x1920 cobreixi la pantalla del DeviceFrame. */
export const COVER_K = Math.max(SCREEN.w / W, SCREEN.h / H);

type DeviceFrameProps = {
  children?: React.ReactNode; error?: number; seed?: number; statusTime?: string | null;
  overlay?: React.ReactNode; overlayMix?: number; style?: React.CSSProperties;
};

/**
 * Smartphone (cx 540, cy 850, 560x1140). `children` = contingut de pantalla en coordenades SCREEN (516x1096).
 * `error` 0..1 → shake + glitch cromàtic; `overlay`+`overlayMix` fan el crossfade del bucle perfecte.
 */
export const DeviceFrame: React.FC<DeviceFrameProps> = ({
  children, error = 0, seed = 0, statusTime = "9:41", overlay, overlayMix = 0, style,
}) => (
  <div style={{position: "absolute", left: DEVICE.cx - DEVICE.w / 2, top: DEVICE.cy - DEVICE.h / 2, width: DEVICE.w, height: DEVICE.h, ...style}}>
    <div style={{position: "absolute", inset: 0, borderRadius: 88, background: "linear-gradient(145deg,#2B2F36,#0D0F13)", boxShadow: "0 0 0 3px #3A3F48, 0 40px 120px rgba(0,0,0,.7), 0 0 90px rgba(0,245,212,.10)"}} />
    <div style={{position: "absolute", left: -7, top: 240, width: 7, height: 90, borderRadius: 4, background: "#3A3F48"}} />
    <div style={{position: "absolute", right: -7, top: 300, width: 7, height: 150, borderRadius: 4, background: "#3A3F48"}} />
    <div style={{position: "absolute", inset: DEVICE.inset, borderRadius: 68, overflow: "hidden", background: "#000"}}>
      <div style={{position: "absolute", inset: 0, transform: error > 0 ? `translateX(${jitter(`dv${seed}x`, 18 * error)}px) skewX(${jitter(`dv${seed}k`, 4 * error)}deg)` : undefined}}>
        {statusTime !== null && (
          <div style={{position: "absolute", top: 26, left: 44, color: "#fff", fontFamily: SANS, fontSize: 26, fontWeight: 600}}>{statusTime}</div>
        )}
        {children}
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

const CALC_KEYS = [["AC", "±", "%", "÷"], ["7", "8", "9", "×"], ["4", "5", "6", "−"], ["1", "2", "3", "+"], ["0", ",", "⌫", "="]];
const keyColors = (k: string) =>
  ["÷", "×", "−", "+", "="].includes(k) ? {bg: C.amber, fg: "#fff"} : ["AC", "±", "%"].includes(k) ? {bg: "#A5A5A5", fg: "#111"} : {bg: "#2A2D33", fg: "#fff"};

/** Pantalla de calculadora per posar dins <DeviceFrame>. `display` amb "ERROR" → text coral parpellejant. */
export const CalculatorUI: React.FC<{display: string; error?: number; pressed?: string | null; pressProg?: number; seed?: number; t?: number}> = ({
  display, error = 0, pressed = null, pressProg = 0, seed = 0, t = 0,
}) => {
  const isErr = display.includes("ERROR");
  const fs = display.length <= 4 ? 170 : display.length <= 7 ? 120 : 84;
  const errVisible = !isErr || error < 0.9 || blink(t, 8);
  return (
    <>
      <div style={{position: "absolute", top: 0, left: 0, width: SCREEN.w, height: 470, display: "flex", alignItems: "flex-end", justifyContent: "flex-end", padding: "0 40px 24px"}}>
        <span
          style={{
            fontFamily: SANS, fontWeight: 300, fontSize: fs, lineHeight: 1, color: isErr ? C.coral : "#fff", opacity: errVisible ? 1 : 0.15,
            textShadow: error > 0 ? `${jitter(`cl${seed}r`, 12 * error)}px 0 ${C.cyan}, ${jitter(`cl${seed}b`, 12 * error)}px 0 ${C.coral}` : undefined,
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
    </>
  );
};

// ───────────────────────────── OBJECTES ISOMÈTRICS / TARGETES ─────────────────────────────
/** Bloc isomètric SVG (cara frontal + superior + lateral). Usar dins <svg>. `color` hex de 6 dígits. */
export const IsometricSlab: React.FC<{x: number; y: number; w: number; h: number; d?: number; color?: string; opacity?: number; stroke?: string}> = ({
  x, y, w, h, d = 30, color = C.violet, opacity = 1, stroke = "#C4B5FD",
}) => (
  <g opacity={opacity}>
    <polygon points={`${x},${y} ${x + d},${y - d} ${x + w + d},${y - d} ${x + w},${y}`} fill={color} opacity={0.55} />
    <polygon points={`${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}`} fill={color} opacity={0.32} />
    <rect x={x} y={y} width={Math.max(0.5, w)} height={h} fill={color} opacity={0.9} stroke={stroke} strokeWidth={w > 8 ? 2 : 0} />
  </g>
);

/**
 * Targeta tècnica hologràfica SVG (xip, barrera, panell). `children` en coordenades locals (0,0 = cantonada).
 * `scan` 0..1 dibuixa una línia d'escaneig. `color` hex de 6 dígits.
 */
export const NeonWireframeCard: React.FC<{
  x: number; y: number; w: number; h: number; color?: string; title?: string; subtitle?: string;
  opacity?: number; dash?: string; scan?: number; children?: React.ReactNode;
}> = ({x, y, w, h, color = C.cyan, title, subtitle, opacity = 1, dash, scan, children}) => {
  const b = 28;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={14} fill={`${color}14`} stroke={color} strokeWidth={3} strokeDasharray={dash} />
      <path d={`M0,${b} L0,0 L${b},0 M${w - b},0 L${w},0 L${w},${b} M${w},${h - b} L${w},${h} L${w - b},${h} M${b},${h} L0,${h} L0,${h - b}`} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" />
      {scan !== undefined && <line x1={8} x2={w - 8} y1={clamp(scan) * h} y2={clamp(scan) * h} stroke={color} strokeWidth={3} opacity={0.55} />}
      {title && <text x={24} y={46} fill={color} fontFamily={MONO} fontSize={30} fontWeight={700} letterSpacing={2}>{title}</text>}
      {subtitle && <text x={24} y={84} fill={C.gray} fontFamily={MONO} fontSize={24}>{subtitle}</text>}
      {children}
    </g>
  );
};

// ───────────────────────────── CTA + BUCLE PERFECTE ─────────────────────────────
const HEART_PATH = "M 0 60 C -10 50 -120 -10 -120 -80 C -120 -140 -60 -170 0 -110 C 60 -170 120 -140 120 -80 C 120 -10 10 50 0 60 Z";

/** Cor 3D rotatori amb batec (a `likeTime`) + botó neó `+ label` (a `followTime`). Posicions: cor top 640, botó top 1110. */
export const CtaHeartAndFollow: React.FC<{c: Clock; likeTime: number; followTime: number; label?: string}> = ({
  c, likeTime, followTime, label = "SEGUEIX-ME",
}) => {
  const {t} = c;
  const heartIn = sp(c, likeTime);
  const beat = 1 + 0.12 * Math.pow(Math.max(0, Math.sin((t - likeTime) * Math.PI * 2 * 1.4)), 6);
  const btnIn = sp(c, followTime);
  const press = t >= followTime + 0.35 && t < followTime + 0.6 ? 0.94 : 1;
  return (
    <>
      {heartIn > 0 && (
        <div style={{position: "absolute", left: 340, top: 640, width: 400, height: 400, transform: `perspective(900px) rotateY(${Math.sin(t * 2.2) * 22}deg) scale(${heartIn * beat})`}}>
          <svg width={400} height={400} viewBox="-200 -220 400 400">
            <defs>
              <radialGradient id="rk-heart" cx="35%" cy="30%" r="80%">
                <stop offset="0" stopColor="#FFB3D1" />
                <stop offset="0.35" stopColor={C.coral} />
                <stop offset="1" stopColor="#7A0B3A" />
              </radialGradient>
              <filter id="rk-hglow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="14" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <path d={HEART_PATH} transform="translate(8 14)" fill="#3A0019" opacity={0.8} />
            <path d={HEART_PATH} fill="url(#rk-heart)" filter="url(#rk-hglow)" />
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
            <span style={{fontSize: 72, lineHeight: 1}}>+</span> {label}
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Transició final → fotograma 0: l'últim bloc (`currentNode`, 1080x1920) queda dins la pantalla d'un DeviceFrame,
 * fa zoom-out vertiginós i fa crossfade al contingut de pantalla del fotograma 0 (`frameZeroNode`).
 * Retorna null abans de `triggerTime` (fins llavors renderitzeu `currentNode` normalment).
 * El DeviceFrame final ha de ser idèntic al del fotograma 0 (mateix contingut, sense shake) perquè el bucle sigui perfecte.
 */
export const SeamlessLoopZoom: React.FC<{
  c: Clock & {tEnd: number}; triggerTime: number; frameZeroNode: React.ReactNode; currentNode: React.ReactNode;
  fadeS?: number; startScale?: number; flash?: number;
}> = ({c, triggerTime, frameZeroNode, currentNode, fadeS = 0.28, startScale = 2.3, flash = 0.35}) => {
  const {t, tEnd} = c;
  if (t < triggerTime) return null;
  const zt = prog(t, triggerTime, tEnd - fadeS, easeInOutCubic);
  const s = lerp(startScale, 1, zt);
  const ty = lerp(H / 2 - DEVICE.cy, 0, zt);
  const mix = 1 - prog(t, tEnd - fadeS, tEnd);
  const fl = t < triggerTime + 0.25 ? flash * (1 - (t - triggerTime) / 0.25) : 0;
  return (
    <AbsoluteFill>
      <DeviceFrame
        overlayMix={mix}
        overlay={
          <div style={{position: "absolute", left: (SCREEN.w - W * COVER_K) / 2, top: (SCREEN.h - H * COVER_K) / 2, width: W, height: H, transform: `scale(${COVER_K})`, transformOrigin: "0 0"}}>
            {currentNode}
          </div>
        }
        style={{transform: mix <= 0 ? "translate(0px, 0px) scale(1)" : `translate(0px, ${ty}px) scale(${s})`}}
      >
        {frameZeroNode}
      </DeviceFrame>
      {fl > 0 && <AbsoluteFill style={{background: "#fff", opacity: fl}} />}
    </AbsoluteFill>
  );
};

// ───────────────────────────── ORQUESTRACIÓ (hook + estadi) ─────────────────────────────
/** Hook de composició: paraules, subtítols, claus temporals i Ctx del frame actual. */
export const useReel = <S extends KeySpec>(
  timestamps: TimestampsLike, keySpec: S, fixes?: Record<string, string>, keywords?: ReadonlySet<string> | readonly string[],
) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const words = useMemo(() => prepareWords(timestamps, fixes, keywords), [timestamps, fixes, keywords]);
  const cues = useMemo(() => buildCues(words), [words]);
  const K = useMemo(() => buildKeys(words, keySpec), [words, keySpec]);
  const tEnd = Math.max(0.01, (durationInFrames - 1) / fps);
  const c: Ctx<Record<keyof S & string, number>> = {t: frame / fps, fps, frame, K, tEnd, words};
  return {c, cues, words, K, total: durationInFrames};
};

/** Estadi complet: fons + children (blocs) + vinyeta + HUD + subtítols + veu + SFX.
 *  Amb `captionPosition: "top"` la barra superior ocupa la zona segura alta i s'oculta el HUD. */
export const ReelStage = <K extends KeyMap>({c, cues, modeAt, sfx, total, voiceFile, showSubtitles = true, captionPosition = "bottom", safeOverlay = false, children}: {
  c: Ctx<K>; cues: Cue[]; modeAt: (c: Ctx<K>) => HudMode; sfx: Sfx[]; total: number; voiceFile?: string | null;
  showSubtitles?: boolean; captionPosition?: "bottom" | "top"; safeOverlay?: boolean; children: React.ReactNode;
}): React.ReactElement => (
  <AbsoluteFill style={{background: C.bg, overflow: "hidden"}}>
    <BackgroundGrid vignette={false} />
    {children}
    <Vignette />
    {captionPosition === "bottom" ? <Hud c={c} modeAt={modeAt} /> : null}
    {showSubtitles ? <Subtitles c={c} cues={cues} position={captionPosition} /> : null}
    {safeOverlay ? <SafeOverlay /> : null}
    {voiceFile ? <Audio src={staticFile(voiceFile)} /> : null}
    <SfxTrack sfxList={sfx} fps={c.fps} total={total} />
  </AbsoluteFill>
);

// ───────────────────────────── ICONES (lucide-react) ─────────────────────────────
/** Mida mínima recomanada perquè una etiqueta sigui llegible en vertical. */
export const MIN_LABEL_PX = 46;

const ICONS = {
  AlertTriangle, ArrowRight, Bell, Check, ChevronRight, Circle, Heart, Info,
  MessageCircle, MousePointer2, Pause, Play, Search, Settings, Sparkles, TrendingUp,
  User, Wifi, X, Zap,
} as const;
export type IconName = keyof typeof ICONS;

/** Icona de lucide-react per nom. Mida per defecte = MIN_LABEL_PX. */
export const Icon: React.FC<{name: IconName; size?: number; color?: string; strokeWidth?: number; style?: React.CSSProperties}> = ({
  name, size = MIN_LABEL_PX, color = C.cyan, strokeWidth = 2, style,
}) => {
  const Cmp = ICONS[name];
  return <Cmp size={size} color={color} strokeWidth={strokeWidth} style={style} />;
};

// ───────────────────────────── CÀMERA DE MÓN ─────────────────────────────
export type Cam = {x: number; y: number; z: number};
export type CamKey = {at: number; cam: Cam};

/** Interpola una llista de keyframes de càmera (zoom geomètric exponencial). */
export const camAt = (t: number, keys: readonly CamKey[], ease: (x: number) => number = easeInOutCubic): Cam => {
  if (!keys.length) return {x: W / 2, y: H / 2, z: 1};
  if (t <= keys[0].at) return keys[0].cam;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.at && t <= b.at) {
      const k = prog(t, a.at, b.at, ease);
      return {
        x: lerp(a.cam.x, b.cam.x, k),
        y: lerp(a.cam.y, b.cam.y, k),
        z: Math.exp(lerp(Math.log(a.cam.z), Math.log(b.cam.z), k)),
      };
    }
  }
  return keys[keys.length - 1].cam;
};

/** Velocitat aproximada de la càmera (px/s + zoom/s): decideix si cal motion blur. */
export const camSpeed = (t: number, keys: readonly CamKey[]): number => {
  const dt = 0.05;
  const a = camAt(t - dt, keys);
  const b = camAt(t + dt, keys);
  return Math.hypot(b.x - a.x, b.y - a.y) / (2 * dt) + (Math.abs(Math.log(b.z / a.z)) / (2 * dt)) * 200;
};

/** Llenç de món gran amb una càmera `{x,y,z}` que el travessa. Els fills viuen en coordenades de món. */
export const WorldCamera: React.FC<{cam: Cam; children: React.ReactNode}> = ({cam, children}) => (
  <AbsoluteFill style={{overflow: "hidden"}}>
    <AbsoluteFill style={{
      transform: `translate(${W / 2 - cam.x * cam.z}px, ${H / 2 - cam.y * cam.z}px) scale(${cam.z})`,
      transformOrigin: "0 0",
      willChange: "transform",
    }}>
      {children}
    </AbsoluteFill>
  </AbsoluteFill>
);

/** Director de càmera: keyframes `{at, cam}` + motion blur automàtic en travelings ràpids. */
export const CameraDirector: React.FC<{
  t: number;
  keys: readonly CamKey[];
  children: React.ReactNode;
  ease?: (x: number) => number;
  blur?: boolean;
  blurThreshold?: number;
}> = ({t, keys, children, ease, blur = true, blurThreshold = 700}) => {
  const cam = camAt(t, keys, ease);
  const moving = blur && camSpeed(t, keys) > blurThreshold;
  return (
    <WorldCamera cam={cam}>
      {moving ? (
        <Trail lagInFrames={0.2} layers={5} trailOpacity={0.35}>{children}</Trail>
      ) : (
        children
      )}
    </WorldCamera>
  );
};

// ───────────────────────────── MORPH / TRANSICIONS ─────────────────────────────
/** Progrés de morph 0→1 entre dos instants. */
export const morphAt = (t: number, a: number, b: number, ease: (x: number) => number = easeInOutCubic): number =>
  prog(t, a, b, ease);

/** Pont entre dos nodes: crossfade amb escala i blur (transformar en el lloc, sense tallar). */
export const SceneBridge: React.FC<{c: Clock; from: React.ReactNode; to: React.ReactNode; start: number; duration?: number}> = ({
  c, from, to, start, duration = 0.8,
}) => {
  const k = prog(c.t, start, start + duration, easeInOutCubic);
  if (k <= 0) return <>{from}</>;
  if (k >= 1) return <>{to}</>;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{opacity: 1 - k, transform: `scale(${1 + 0.06 * k})`, filter: `blur(${10 * k}px)`}}>{from}</AbsoluteFill>
      <AbsoluteFill style={{opacity: k, transform: `scale(${0.94 + 0.06 * k})`, filter: `blur(${10 * (1 - k)}px)`}}>{to}</AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────────────────────────── MOVIMENT IDLE ─────────────────────────────
/** Oscil·lació vertical suau (px): res no queda mai congelat. */
export const idleFloat = (c: Clock, amp = 10, hz = 0.6, phase = 0): number =>
  Math.sin((c.t * hz + phase) * Math.PI * 2) * amp;

/** Escala de respiració al voltant d'1. */
export const breathe = (c: Clock, amp = 0.02, hz = 0.25, phase = 0): number =>
  1 + Math.sin((c.t * hz + phase) * Math.PI * 2) * amp;

/** Desplaçament de paralatge lleuger (profunditat 0..1). */
export const parallax = (c: Clock, depth = 1, amp = 20): {x: number; y: number} => ({
  x: Math.sin(c.t * 0.3) * amp * depth,
  y: Math.cos(c.t * 0.23) * amp * 0.6 * depth,
});

// ───────────────────────────── OBJECTES / UI ─────────────────────────────
/** Comptador que roda des de `from` fins a `value` amb spring. */
export const Odometer: React.FC<{c: Clock; start: number; value: number; from?: number; size?: number; color?: string; decimals?: number}> = ({
  c, start, value, from = 0, size = 64, color = C.cyan, decimals = 0,
}) => {
  const v = lerp(from, value, clamp(sp(c, start)));
  return <span style={{fontFamily: MONO, fontSize: size, fontWeight: 800, color, letterSpacing: 1}}>{fmt(v, decimals)}</span>;
};

export type ChatMessage = {from: "me" | "them"; text: string};

/** Fil de xat amb efecte màquina d'escriure. */
export const ChatThread: React.FC<{
  c: Clock; messages: ChatMessage[]; start: number; perChar?: number; gap?: number; width?: number; size?: number;
}> = ({c, messages, start, perChar = 0.035, gap = 0.45, width = 720, size = 32}) => {
  let cursor = start;
  const rows = messages.map((m, i) => {
    const begin = cursor;
    const dur = m.text.length * perChar;
    cursor = begin + dur + gap;
    return {m, begin, dur, i};
  });
  return (
    <div style={{width, display: "flex", flexDirection: "column", gap: 14}}>
      {rows.map(({m, begin, dur, i}) => {
        const k = clamp((c.t - begin) / Math.max(0.001, dur));
        if (k <= 0) return null;
        const shown = m.text.slice(0, Math.round(m.text.length * k));
        const me = m.from === "me";
        return (
          <div key={i} style={{alignSelf: me ? "flex-end" : "flex-start", maxWidth: "82%"}}>
            <div style={{
              padding: "14px 20px", borderRadius: 22, fontFamily: SANS, fontSize: size, lineHeight: 1.3,
              background: me ? "rgba(0,245,212,0.16)" : "rgba(255,255,255,0.08)",
              border: `1px solid ${me ? `${C.cyan}88` : "rgba(255,255,255,0.14)"}`,
              color: me ? C.white : C.gray,
            }}>{shown}</div>
          </div>
        );
      })}
    </div>
  );
};

export type Notification = {icon?: IconName; title: string; body?: string};

/** Pila de notificacions que entren escalonades. */
export const NotificationStack: React.FC<{c: Clock; items: Notification[]; start: number; every?: number; x?: number; y?: number; w?: number}> = ({
  c, items, start, every = 0.55, x = 60, y = LAYOUT.topSafe + 40, w = 620,
}) => (
  <div style={{position: "absolute", left: x, top: y, width: w, display: "flex", flexDirection: "column", gap: 16}}>
    {items.map((n, i) => {
      const at = start + i * every;
      const s = sp(c, at);
      const o = win(c.t, at, at + 2.4, 0.18, 0.35);
      if (o <= 0) return null;
      return (
        <div key={i} style={{
          display: "flex", gap: 16, alignItems: "center", padding: "18px 22px",
          borderRadius: 20, background: "rgba(10,14,24,0.92)", border: `1px solid ${C.cyan}55`,
          opacity: o, transform: `translateY(${(1 - clamp(s)) * -40}px) scale(${0.92 + 0.08 * clamp(s)})`,
          boxShadow: `0 0 26px ${C.cyan}22`,
        }}>
          <div style={{width: 54, height: 54, borderRadius: 14, background: `${C.violet}22`, border: `1px solid ${C.violet}77`, display: "flex", alignItems: "center", justifyContent: "center"}}>
            <Icon name={n.icon ?? "Bell"} size={30} color={C.violet} />
          </div>
          <div style={{flex: 1}}>
            <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 32, color: C.white}}>{n.title}</div>
            {n.body ? <div style={{fontFamily: SANS, fontSize: 26, color: C.gray, marginTop: 4}}>{n.body}</div> : null}
          </div>
        </div>
      );
    })}
  </div>
);

export type CursorKey = {t: number; x: number; y: number; click?: boolean};

/** Cursor amb trajectòria interpolada i ripple en els clics. */
export const Cursor: React.FC<{c: Clock; keys: CursorKey[]; size?: number; color?: string}> = ({c, keys, size = 44, color = C.white}) => {
  if (!keys.length) return null;
  const xs = keys.map((k) => k.t);
  const x = interp(c.t, xs, keys.map((k) => k.x));
  const y = interp(c.t, xs, keys.map((k) => k.y));
  const clickAt = [...keys].reverse().find((k) => k.click && k.t <= c.t)?.t;
  const ripple = clickAt !== undefined ? clamp(1 - (c.t - clickAt) / 0.5) : 0;
  return (
    <div style={{position: "absolute", left: x, top: y, pointerEvents: "none"}}>
      {ripple > 0 ? (
        <div style={{
          position: "absolute", left: -60 * (1 - ripple), top: -60 * (1 - ripple),
          width: 120 * (1 - ripple), height: 120 * (1 - ripple), borderRadius: "50%",
          border: `3px solid ${color}`, opacity: ripple * 0.7,
        }} />
      ) : null}
      <MousePointer2 size={size} color={color} fill={color} style={{filter: `drop-shadow(0 0 10px ${color}aa)`}} />
    </div>
  );
};

export type StatRow = {label: string; value: string; color?: string};

/** Panell d'estadístiques amb files que entren escalonades. */
export const StatsPanel: React.FC<{c: Clock; start: number; rows: StatRow[]; title?: string; x?: number; y?: number; w?: number}> = ({
  c, start, rows, title, x = 90, y = PLOT.top, w = 520,
}) => (
  <div style={{
    position: "absolute", left: x, top: y, width: w, padding: 26, borderRadius: 22,
    background: "rgba(8,11,18,0.88)", border: `1px solid ${C.cyan}55`, boxShadow: `0 0 30px ${C.cyan}22`, fontFamily: MONO,
  }}>
    {title ? <div style={{fontSize: 26, letterSpacing: 2, color: C.cyan, marginBottom: 18}}>{title}</div> : null}
    {rows.map((r, i) => {
      const s = sp(c, start + i * 0.12);
      return (
        <div key={i} style={{display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "10px 0", borderBottom: i < rows.length - 1 ? "1px solid rgba(255,255,255,0.06)" : undefined, opacity: clamp(s), transform: `translateX(${(1 - clamp(s)) * -18}px)`}}>
          <span style={{fontSize: 28, color: C.gray}}>{r.label}</span>
          <span style={{fontSize: 34, fontWeight: 800, color: r.color ?? C.amber}}>{r.value}</span>
        </div>
      );
    })}
  </div>
);

// ───────────────────────────── MASCOTA: CABRA MALLORQUINA ─────────────────────────────
export type MascotaState = "idle" | "speak" | "think" | "surprise" | "nod" | "deny";

/**
 * Cabra mallorquina procedimental (SVG, sense assets externs). És un recurs opcional:
 * surt quan el guió ho demana (hook/CTA) i pot no aparèixer mai. `state` canvia la reacció.
 */
export const Mascota: React.FC<{
  c: Clock; x?: number; y?: number; scale?: number; state?: MascotaState; delay?: number; color?: string; opacity?: number;
}> = ({c, x = W - 250, y = LAYOUT.topSafe + 130, scale = 1, state = "idle", delay = 0, color = C.cyan, opacity = 1}) => {
  const enter = clamp((c.t - delay) / 0.5);
  if (enter <= 0) return null;
  const scl = scale * (0.92 + 0.08 * clamp(sp(c, delay))) * breathe(c, 0.015, 0.4);
  const bob = idleFloat(c, 7, 0.5);
  const denyShift = state === "deny" ? Math.sin(c.t * 7) * 16 : 0;
  const nodTilt = state === "nod" ? Math.sin(c.t * 8) * 9 : state === "think" ? -12 : 0;
  const closed = state === "surprise" ? false : (c.t % 3.2) > 3.0;
  const eyeX = state === "think" ? -3 : Math.sin(c.t * 1.3) * 2;
  const eyeY = state === "surprise" ? -2 : 1;
  const mouth = state === "speak" ? 6 + 7 * Math.abs(Math.sin(c.t * 10)) : state === "surprise" ? 12 : 3;
  return (
    <div style={{position: "absolute", left: x, top: y + bob, transform: `translate(-50%, -50%) scale(${scl})`, opacity: opacity * enter, filter: `drop-shadow(0 0 20px ${color}55)`}}>
      <svg width={260} height={280} viewBox="-130 -140 260 280" style={{overflow: "visible"}}>
        <g transform={`translate(${denyShift}, 0) rotate(${nodTilt})`}>
          <path d="M -34 -44 C -60 -98 -32 -124 8 -106" fill="none" stroke={C.amber} strokeWidth={9} strokeLinecap="round" />
          <path d="M 34 -44 C 60 -98 32 -124 -8 -106" fill="none" stroke={C.amber} strokeWidth={9} strokeLinecap="round" />
          <ellipse cx={-60} cy={4} rx={27} ry={13} fill={`${C.violet}33`} stroke={color} strokeWidth={4} transform="rotate(-22 -60 4)" />
          <ellipse cx={60} cy={4} rx={27} ry={13} fill={`${C.violet}33`} stroke={color} strokeWidth={4} transform="rotate(22 60 4)" />
          <path d="M -52 -30 C -52 24 -30 50 0 50 C 30 50 52 24 52 -30 C 40 -58 -40 -58 -52 -30 Z" fill="#121826" stroke={color} strokeWidth={5} />
          <path d="M -25 8 C -25 36 -13 48 0 48 C 13 48 25 36 25 8 C 16 -3 -16 -3 -25 8 Z" fill="#1B2130" stroke={color} strokeWidth={3} />
          <circle cx={-30} cy={-16} r={9} fill={`${C.amber}66`} />
          <circle cx={34} cy={-8} r={6} fill={`${C.amber}55`} />
          <circle cx={-20} cy={-14} r={9} fill={closed ? "none" : C.white} />
          <circle cx={20} cy={-14} r={9} fill={closed ? "none" : C.white} />
          {closed ? (
            <>
              <path d="M -28 -14 L -12 -14" stroke={color} strokeWidth={3} strokeLinecap="round" />
              <path d="M 12 -14 L 28 -14" stroke={color} strokeWidth={3} strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx={-20 + eyeX} cy={-14 + eyeY} r={4.5} fill={C.bg} />
              <circle cx={20 + eyeX} cy={-14 + eyeY} r={4.5} fill={C.bg} />
            </>
          )}
          <ellipse cx={0} cy={36} rx={9} ry={mouth} fill={C.coral} opacity={0.85} />
          <path d="M -10 50 C -8 68 8 68 10 50 Z" fill={C.amber} opacity={0.8} />
        </g>
      </svg>
    </div>
  );
};

// ───────────────────────────── AVATARS 2D PROCEDIMENTALS ─────────────────────────────
export type AvatarKind = "home" | "dona" | "nen" | "nena" | "socorrista";
export type AvatarState =
  | "idle" | "walk" | "swim" | "drown" | "panic" | "point" | "wave" | "think" | "speak";

type AvatarProfile = {
  bodyW: number;
  headR: number;
  headY: number;
  hipY: number;
  hair: "short" | "long" | "cap" | "bald";
  hairColor: string;
  outfit: string;
  skirt: boolean;
};

/** Fisiognomia procedural per `kind`. Tot és forma neta: cap anatomia fotorrealista ni asset extern. */
const AVATAR_PROFILE: Record<AvatarKind, AvatarProfile> = {
  home:       {bodyW: 48, headR: 30, headY: -94, hipY: 20, hair: "short", hairColor: "#2B3240", outfit: C.cyan,   skirt: false},
  dona:       {bodyW: 42, headR: 29, headY: -94, hipY: 20, hair: "long",  hairColor: "#3B2A28", outfit: C.violet, skirt: true},
  nen:        {bodyW: 36, headR: 28, headY: -82, hipY: 16, hair: "short", hairColor: "#4A3626", outfit: C.amber,  skirt: false},
  nena:       {bodyW: 34, headR: 28, headY: -82, hipY: 16, hair: "long",  hairColor: "#5B3B28", outfit: C.coral,  skirt: true},
  socorrista: {bodyW: 50, headR: 30, headY: -94, hipY: 20, hair: "cap",   hairColor: C.coral,   outfit: C.coral,  skirt: false},
};

/** Peça de braç: espatlla → colze (màniga) → mà (pell). Angles en graus (SVG: positiu = horari). */
const AvatarArm: React.FC<{
  sx: number; sy: number; angle: number; elbow: number; upper: number; fore: number;
  w: number; color: string; skin: string; hand?: boolean;
}> = ({sx, sy, angle, elbow, upper, fore, w, color, skin, hand = true}) => (
  <g transform={`translate(${sx} ${sy}) rotate(${angle})`}>
    <line x1={0} y1={0} x2={0} y2={upper} stroke={color} strokeWidth={w} strokeLinecap="round" />
    <g transform={`translate(0 ${upper}) rotate(${elbow})`}>
      <line x1={0} y1={0} x2={0} y2={fore} stroke={skin} strokeWidth={w * 0.85} strokeLinecap="round" />
      {hand && <circle cx={0} cy={fore} r={11} fill={skin} />}
    </g>
  </g>
);

/** Peça de cama: maluc → turmell (pantaló) + peu nu (pell). */
const AvatarLeg: React.FC<{sx: number; sy: number; angle: number; len: number; w: number; color: string; skin: string}> = ({
  sx, sy, angle, len, w, color, skin,
}) => (
  <g transform={`translate(${sx} ${sy}) rotate(${angle})`}>
    <line x1={0} y1={0} x2={0} y2={len} stroke={color} strokeWidth={w} strokeLinecap="round" />
    <ellipse cx={0} cy={len + 3} rx={13} ry={7} fill={skin} />
  </g>
);

/**
 * Avatar 2D procedimental (SVG pur, cap asset). Animació SEMPRE funció determinista de `c.t`.
 * `state` controla la postura (cames/braços/cap/boca/bombolles). `facing` gira el dibuix.
 * Opcional: el guió decideix quan apareix. `color` = peça de roba; `skin` = to de pell.
 */
export const Avatar2D: React.FC<{
  c: Clock; kind?: AvatarKind; state?: AvatarState; facing?: "left" | "right";
  x?: number; y?: number; scale?: number; color?: string; skin?: string; opacity?: number; delay?: number;
}> = ({
  c, kind = "home", state = "idle", facing = "right",
  x = W / 2, y = H / 2, scale = 1, color, skin = "#F0C088", opacity = 1, delay = 0,
}) => {
  const p = AVATAR_PROFILE[kind];
  const cloth = color ?? p.outfit;
  const t = c.t;
  const enter = clamp((t - delay) / 0.5);
  if (enter <= 0) return null;

  const {headR, headY, bodyW, hipY, hair} = p;
  const scl = scale * (0.9 + 0.1 * clamp(sp(c, delay))) * (state === "drown" ? 1 : breathe(c, 0.012, 0.35));

  const shoulderY = headY + headR + 18;
  const torsoW = bodyW * 0.82;
  const hipHalf = bodyW * 0.42;
  const legLen = 132 - hipY;
  const armUpper = 38, armFore = 34, armW = 15, legW = 17;

  // ── postura per estat ──
  const legPh = t * 6.0;
  let legA = 7 * Math.sin(t * 1.2);
  let legB = -7 * Math.sin(t * 1.2);
  let armA = 9, armB = -9;
  let elbowA = 18, elbowB = 18;
  let lean = 0, headTilt = 0, headDy = 0, shake = 0, bobAmp = 3, bobHz = 0.5;
  switch (state) {
    case "walk":
      legA = 30 * Math.sin(legPh); legB = -30 * Math.sin(legPh);
      armA = -28 * Math.sin(legPh); armB = 28 * Math.sin(legPh);
      elbowA = 22; elbowB = 22; lean = 6; bobAmp = 5; bobHz = 1.5;
      break;
    case "swim":
      legA = 14 * Math.sin(t * 9); legB = 14 * Math.sin(t * 9 + 1.2);
      armA = -120 + 40 * Math.sin(t * 5); armB = 120 - 40 * Math.sin(t * 5);
      elbowA = 35; elbowB = 35; bobAmp = 6; bobHz = 0.9;
      break;
    case "drown":
      headDy = 28; headTilt = -16;
      armA = -155 + 18 * Math.sin(t * 7); armB = 155 - 18 * Math.sin(t * 7);
      elbowA = 25; elbowB = 25;
      legA = 12 * Math.sin(t * 3); legB = -12 * Math.sin(t * 3); bobAmp = 4; bobHz = 1.1;
      break;
    case "panic":
      armA = -150 + 22 * Math.sin(t * 15); armB = 150 - 22 * Math.sin(t * 15);
      elbowA = 20; elbowB = 20;
      legA = 14 * Math.sin(t * 15); legB = -14 * Math.sin(t * 15); shake = 5; bobAmp = 4; bobHz = 2;
      break;
    case "point":
      armA = 8; elbowA = 16; armB = -92; elbowB = -6; headTilt = -4;
      break;
    case "wave":
      armA = 8; elbowA = 16; armB = -150; elbowB = 20 + 18 * Math.sin(t * 10); headTilt = -3;
      break;
    case "think":
      armA = 8; elbowA = 16; armB = -48; elbowB = -78; headTilt = -14;
      break;
    case "speak":
      armA = 22 + 14 * Math.sin(t * 6); armB = -22 - 14 * Math.sin(t * 6);
      elbowA = 34; elbowB = 34; headTilt = Math.sin(t * 4) * 2;
      break;
    default:
      break;
  }

  const bob = Math.sin(t * bobHz * 2 * Math.PI) * bobAmp;
  const shakeX = shake !== 0 ? Math.sin(t * 17) * shake : 0;
  const closedEyes = state === "drown" || state === "panic";
  const mouthOpen = state === "drown" || state === "panic";

  return (
    <div style={{
      position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${scl})`,
      opacity: opacity * enter, filter: `drop-shadow(0 0 18px ${cloth}66)`, pointerEvents: "none",
    }}>
      <svg width={260} height={340} viewBox="-130 -170 260 340" style={{overflow: "visible"}}>
        {state === "drown" &&
          [0, 1, 2, 3].map((i) => {
            const ph = (t * 0.7 + i / 4) % 1;
            return (
              <circle
                key={i}
                cx={-34 + i * 24 + Math.sin(t * 2 + i) * 6}
                cy={headY + 34 - ph * 74}
                r={4 + ph * 5}
                fill="none"
                stroke={C.white}
                strokeWidth={2}
                opacity={(1 - ph) * 0.65}
              />
            );
          })}
        <g transform={`translate(${shakeX} ${bob}) rotate(${lean}) ${facing === "left" ? "scale(-1 1)" : ""}`}>
          {/* cames */}
          <AvatarLeg sx={-hipHalf} sy={hipY} angle={legA} len={legLen} w={legW} color={cloth} skin={skin} />
          <AvatarLeg sx={hipHalf} sy={hipY} angle={legB} len={legLen} w={legW} color={cloth} skin={skin} />
          {/* tors */}
          {p.skirt && (
            <path d={`M ${-hipHalf} ${hipY} L ${hipHalf} ${hipY} L ${hipHalf + 16} ${hipY + 36} L ${-hipHalf - 16} ${hipY + 36} Z`} fill={cloth} />
          )}
          <path
            d={`M ${-bodyW / 2} ${shoulderY} C ${-torsoW / 2} ${shoulderY + 30} ${-hipHalf - 4} ${hipY - 30} ${-hipHalf} ${hipY} L ${hipHalf} ${hipY} C ${hipHalf + 4} ${hipY - 30} ${torsoW / 2} ${shoulderY + 30} ${bodyW / 2} ${shoulderY} Z`}
            fill={cloth}
          />
          {/* braços (darrere del tors només el del costat oposat) */}
          <AvatarArm sx={-bodyW / 2 - 2} sy={shoulderY} angle={armA} elbow={elbowA} upper={armUpper} fore={armFore} w={armW} color={cloth} skin={skin} />
          {/* coll + cap */}
          <rect x={-9} y={headY + headR - 6} width={18} height={26} rx={8} fill={skin} />
          <g transform={`translate(0 ${headDy}) rotate(${headTilt})`}>
            {hair === "long" && (
              <path
                d={`M ${-headR - 4} ${headY - 6} Q ${-headR - 10} ${headY + 52} ${-headR + 6} ${headY + 58} L ${headR - 6} ${headY + 58} Q ${headR + 10} ${headY + 52} ${headR + 4} ${headY - 6} Z`}
                fill={p.hairColor}
              />
            )}
            <ellipse cx={0} cy={headY} rx={headR} ry={headR + 2} fill={skin} />
            {hair === "short" && <ellipse cx={0} cy={headY - 7} rx={headR + 1} ry={headR * 0.82} fill={p.hairColor} />}
            {hair === "long" && <ellipse cx={0} cy={headY - 6} rx={headR + 1} ry={headR * 0.8} fill={p.hairColor} />}
            {hair === "cap" && (
              <>
                <ellipse cx={0} cy={headY - 4} rx={headR + 3} ry={headR * 0.9} fill={p.hairColor} />
                <path
                  d={`M ${-headR - 7} ${headY - 2} Q 0 ${headY + 15} ${headR + 7} ${headY - 2} L ${headR + 2} ${headY - 11} Q 0 ${headY + 3} ${-headR - 2} ${headY - 11} Z`}
                  fill={p.hairColor}
                />
                <path d={`M ${-headR + 5} ${headY - 8} Q 0 ${headY - 16} ${headR - 5} ${headY - 8}`} stroke={skin} strokeWidth={3} fill="none" />
              </>
            )}
            {/* ulls */}
            {closedEyes ? (
              <>
                <path d={`M -18 ${headY - 2} L -4 ${headY - 2}`} stroke={C.bg} strokeWidth={3} strokeLinecap="round" />
                <path d={`M 4 ${headY - 2} L 18 ${headY - 2}`} stroke={C.bg} strokeWidth={3} strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx={-11} cy={headY - 2} r={4.5} fill={C.bg} />
                <circle cx={11} cy={headY - 2} r={4.5} fill={C.bg} />
              </>
            )}
            {/* boca */}
            {state === "speak" ? (
              <ellipse cx={0} cy={headY + 18} rx={9} ry={3 + 6 * Math.abs(Math.sin(t * 10))} fill={C.bg} opacity={0.8} />
            ) : mouthOpen ? (
              <ellipse cx={0} cy={headY + 18} rx={8} ry={10} fill={C.bg} opacity={0.75} />
            ) : (
              <path d={`M -8 ${headY + 16} Q 0 ${headY + 22} 8 ${headY + 16}`} stroke={C.bg} strokeWidth={3} fill="none" strokeLinecap="round" />
            )}
          </g>
          {/* braç frontal, per sobre del tors */}
          <AvatarArm sx={bodyW / 2 + 2} sy={shoulderY} angle={armB} elbow={elbowB} upper={armUpper} fore={armFore} w={armW} color={cloth} skin={skin} />
        </g>
      </svg>
    </div>
  );
};

// ───────────────────────────── CABRA MALLORQUINA (estil realista, sense neó) ─────────────────────────────
const GOAT = {
  fur: "#E6DECF",
  furLo: "#C7BCA4",
  furMid: "#B4A78B",
  furHi: "#F2ECDF",
  brown: "#6F4A2E",
  horn: "#31302C",
  hornHi: "#5A564E",
  hoof: "#211D19",
  inner: "#C98B80",
  eye: "#1E1B18",
  pupil: "#D9C46A",
} as const;

/** Cama de cabra: pota + peülla fosca. `far` = pota posterior (més fosca, darrere el cos). */
const GoatLeg: React.FC<{x: number; top: number; far?: boolean}> = ({x, top, far = false}) => (
  <g>
    <rect x={x - 9} y={top} width={18} height={152 - top} rx={7} fill={far ? GOAT.furMid : GOAT.furLo} />
    <rect x={x - 11} y={142} width={22} height={15} rx={4} fill={GOAT.hoof} />
  </g>
);

/**
 * Cabra mallorquina en **estil realista** (perfil lateral, SVG procedimental, sense assets ni neó).
 * Paleta natural (pell crema, pedaques marrons, banyes fosques, peülles) amb gradients i ombres suaus.
 * Animació SEMPRE determinista en funció de `c.t` (sense `Math.random`). `state` reutilitza els noms de
 * `<Mascota>`: `"idle" | "speak" | "think" | "surprise" | "nod" | "deny"`. `facing` gira el perfil.
 */
export const CabraMallorquina: React.FC<{
  c: Clock; x?: number; y?: number; scale?: number; state?: MascotaState; delay?: number;
  opacity?: number; facing?: "left" | "right";
}> = ({c, x = W - 250, y = LAYOUT.topSafe + 130, scale = 1, state = "idle", delay = 0, opacity = 1, facing = "right"}) => {
  const t = c.t;
  const enter = clamp((t - delay) / 0.6);
  if (enter <= 0) return null;
  const scl = scale * (0.92 + 0.08 * clamp(sp(c, delay))) * breathe(c, 0.012, 0.35);
  const bob = idleFloat(c, 4, 0.5);
  const chew = 0.5 + 0.5 * Math.sin(t * 3.4);
  const headNod = state === "nod" ? Math.sin(t * 8) * 7 : state === "speak" ? Math.sin(t * 9) * 3 : Math.sin(t * 1.1) * 2;
  const headShake = state === "deny" ? Math.sin(t * 8) * 9 : 0;
  const headTilt = state === "think" ? -11 : state === "surprise" ? -7 : 0;
  const earFlick = Math.sin(t * 1.9) * 7 + (state === "surprise" ? -16 : 0) + (state === "think" ? -5 : 0);
  const closed = state === "surprise" ? false : (t % 4.2) > 4.0;
  const jaw = state === "speak" ? 4 + 7 * Math.abs(Math.sin(t * 10)) : 2 + chew * 3;
  return (
    <div style={{
      position: "absolute", left: x, top: y + bob, transform: `translate(-50%,-50%) scale(${scl})`,
      opacity: opacity * enter, filter: "drop-shadow(0 12px 20px rgba(0,0,0,0.5))", pointerEvents: "none",
    }}>
      <svg width={380} height={360} viewBox="-190 -180 380 360" style={{overflow: "visible"}}>
        <defs>
          <radialGradient id="cabg-body" cx="42%" cy="28%" r="82%">
            <stop offset="0" stopColor={GOAT.furHi} />
            <stop offset="0.65" stopColor={GOAT.fur} />
            <stop offset="1" stopColor={GOAT.furLo} />
          </radialGradient>
          <linearGradient id="cabg-horn" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={GOAT.hornHi} />
            <stop offset="1" stopColor={GOAT.horn} />
          </linearGradient>
        </defs>
        <ellipse cx={-5} cy={156} rx={116} ry={13} fill="rgba(0,0,0,0.35)" />
        <g transform={facing === "left" ? "scale(-1 1)" : undefined}>
          <GoatLeg x={-64} top={26} far />
          <GoatLeg x={62} top={26} far />
          {/* cua */}
          <path d="M -112 -6 Q -134 -18 -132 -40 Q -120 -30 -108 -26 Z" fill={GOAT.furLo} />
          {/* cos */}
          <ellipse cx={-8} cy={8} rx={112} ry={68} fill="url(#cabg-body)" />
          <path d="M -114 30 Q -8 92 98 34 Q 60 84 -8 78 Q -76 72 -114 30 Z" fill={GOAT.furMid} opacity={0.35} />
          <ellipse cx={-44} cy={4} rx={64} ry={44} fill={GOAT.brown} opacity={0.5} />
          <ellipse cx={-70} cy={-18} rx={26} ry={16} fill={GOAT.brown} opacity={0.32} />
          {/* textura de pèl */}
          {[-30, 0, 30, 60].map((sx, i) => (
            <path key={i} d={`M ${sx} ${30 + (i % 2) * 6} Q ${sx + 6} ${44 + (i % 2) * 6} ${sx} ${58 + (i % 2) * 6}`} stroke={GOAT.furLo} strokeWidth={2} fill="none" opacity={0.4} />
          ))}
          {/* potes properes */}
          <GoatLeg x={-34} top={30} />
          <GoatLeg x={86} top={30} />
          {/* coll */}
          <path d="M 58 -34 Q 98 -66 128 -82 L 152 -44 Q 116 -26 86 -16 Z" fill={GOAT.furLo} />
          {/* cap */}
          <g transform={`translate(${130 + headShake} ${-70}) rotate(${headNod + headTilt})`}>
            <g transform={`rotate(${earFlick} -6 -24)`}>
              <ellipse cx={-6} cy={-24} rx={23} ry={12} fill={GOAT.furLo} transform="rotate(-22 -6 -24)" />
              <ellipse cx={-6} cy={-22} rx={13} ry={7} fill={GOAT.inner} opacity={0.7} transform="rotate(-22 -6 -22)" />
            </g>
            <path d="M 0 -30 C -8 -70 -48 -98 -100 -86" stroke="url(#cabg-horn)" strokeWidth={15} fill="none" strokeLinecap="round" />
            <path d="M -3 -34 C -10 -66 -45 -90 -90 -82" stroke={GOAT.hornHi} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.55} />
            <ellipse cx={0} cy={0} rx={45} ry={35} fill="url(#cabg-body)" />
            <ellipse cx={16} cy={-14} rx={26} ry={16} fill={GOAT.brown} opacity={0.28} />
            {/* musell */}
            <path d="M 22 -16 Q 68 -20 76 6 Q 80 28 60 36 Q 34 40 20 30 Z" fill={GOAT.furHi} />
            <path d="M 34 32 Q 62 36 72 22" stroke={GOAT.furLo} strokeWidth={3} fill="none" opacity={0.5} />
            <ellipse cx={63} cy={4} rx={4} ry={6.5} fill={GOAT.horn} opacity={0.8} />
            <ellipse cx={56} cy={15} rx={4} ry={6.5} fill={GOAT.horn} opacity={0.6} />
            <path d={`M 26 ${26 + jaw * 0.5} Q 46 ${34 + jaw} 62 ${26 + jaw}`} stroke={GOAT.horn} strokeWidth={3} fill="none" strokeLinecap="round" />
            <path d={`M 34 ${28 + jaw} Q 45 ${58 + jaw} 37 ${78} Q 28 ${56} 22 ${30 + jaw} Z`} fill={GOAT.furLo} />
            {closed ? (
              <path d="M -4 -10 Q 6 -4 16 -10" stroke={GOAT.horn} strokeWidth={3} fill="none" strokeLinecap="round" />
            ) : (
              <>
                <ellipse cx={6} cy={-9} rx={11} ry={9} fill={GOAT.eye} />
                <ellipse cx={6} cy={-9} rx={8} ry={3} fill={GOAT.pupil} />
                <circle cx={10} cy={-12} r={2.4} fill="#fff" opacity={0.8} />
              </>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};

// ═════════════════════════════ ESTÈTICA v2 (vídeos nous) ═════════════════════════════
// Mòduls a src/lib/v2/* (autònoms, sense importar aquest fitxer en runtime). Re-exportats aquí perquè
// tot vídeo importi d'un sol lloc: `import {…} from "./lib/reelKit"`.
export {
  CHARACTER_KINDS, CHARACTER_INFO, FRAMINGS, EXPRESSIONS, BODY_STATES, BACKDROP_KINDS, BACKDROP_INFO,
  PROP_KINDS, CABRA_GESTURES, SCENE_LOOKS, MASCOTA_ROLES, WHERE_TO_IMPLEMENT,
} from "./v2/catalog";
export type {CharacterKind, Framing, Expression, BodyState, BackdropKind, PropKind, CabraGesture, SceneLook, MascotaRole, AssetType} from "./v2/catalog";
export {S, OUTLINE, STORY_FONT, LAYOUT_V2, NEON, mixHex, shade, noise1, reactPulse} from "./v2/style";
export {mouthAt, talkAt, isSpeakingAt, voiceActivity} from "./v2/talk";
export type {MouthShape, TalkWord} from "./v2/talk";
export {Face, FACE_PRESETS, blendFace, exprAt, blinkAt, gazeAt} from "./v2/faces";
export type {FaceParams, ExprKey} from "./v2/faces";
export {Character, CharacterRow, OUTFITS, poseFor} from "./v2/characters";
export type {CharacterProps, Outfit, TopType, HatType, HairStyle, Accessory, Build, Holding, ClockW} from "./v2/characters";
export {Backdrop, BACKDROPS} from "./v2/backdrops";
export type {Mood} from "./v2/backdrops";
export {Prop, PROPS, LabelCard, StatBadge, PillButton, NameplateDesk} from "./v2/props";
export {Cabra, CabraExplica, CabraCTA, FollowCTA, CABRA_PAL, gesturePose, autoExpr} from "./v2/cabra";
export type {CabraProps, GestureKey} from "./v2/cabra";
export {
  ReelStageV2, StoryScene, MathScene, Captions, BigStatement, SpeechBubble, Flash, SfxTrackV2, SFX_MASTER, SFX_DUCK, punchAt,
} from "./v2/stage";
export type {SceneTransition, CamKeyV2} from "./v2/stage";
