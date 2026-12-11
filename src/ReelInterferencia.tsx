/**
 * Reel-Interferencia — "Silenci absolut fabricant MÉS soroll: interferència destructiva"
 * Guió: guions/guio_actual.md · Temps reals: public/audio/timestamps.json
 * 1080x1920 · 60fps · Tot construït amb src/lib/reelKit (useReel + ReelStage).
 * Bucle perfecte: zoom-out + flash que revela l'escena del fotograma 0 (orella + auricular in-ear).
 */
import React, {useMemo} from "react";
import {AbsoluteFill} from "remotion";
import {evolvePath, getLength, getPointAtLength} from "@remotion/paths";
import type {MathReelProps} from "./lib/types";
import {
  C, MONO, W, H, PLOT,
  useReel, ReelStage, Glows, fx, Tex, FormulaBox,
  IsometricSlab, CtaHeartAndFollow,
  clamp, lerp, easeOutCubic, easeInCubic, easeInOutCubic, prog, interp, win, blink, jitter, sp, fmt,
  mapX, mapY, mathPath, shepardRiser, accelClicks,
  type Ctx, type HudMode, type Sfx, type View,
} from "./lib/reelKit";

// ───────────────────────────── CLAUS TEMPORALS (Whisper: public/audio/timestamps.json) ─────────────────────────────
const KEY_SPEC = {
  prems: ["prems", 0, 0.0],          // 0.00  "Prems un botó"
  boto: ["bot", 0.3, 0.48],          // 0.48  interruptor ANC
  desapareix: ["desapareix", 2.0, 2.24], // 2.24 el renou col·lapsa
  putes: ["putes", 4.0, 4.46],       // 4.46  bot elàstic de l'auricular
  esponja: ["esponja", 5.5, 5.9],    // 5.90  punta d'esponja de l'auricular
  motor: ["motor", 7.5, 7.86],       // 7.86  impacte del rugit
  contrari: ["contrari", 13.0, 13.72], // 13.72 escombrat visual
  soroll: ["soroll", 16.0, 16.68],   // 16.68 pols ANTI-NOISE cian
  final: ["final", 17.9, 18.12],     // 18.12 [ WAIT FOR IT ]
  ones: ["ones", 22.0, 22.6],        // 22.60 entra l'ona sin(x) vermella
  microfon: ["micròfon", 25.0, 25.48], // 25.48 node MIC blanc
  llegeix: ["llegeix", 26.0, 26.3],  // 26.30 làsers de mostreig
  actua: ["actua", 28.0, 28.44],     // 28.44 pols del xip
  xip: ["xip", 30.0, 30.36],         // 30.36 DSP isomètric
  bessona: ["bessona", 33.0, 33.78], // 33.78 ona bessona vermella
  invertida: ["invertida", 36.0, 36.48], // 36.48 flip scaleY → cian
  topen: ["topen", 38.0, 38.54],     // 38.54 superposició + riser
  muntanya: ["muntanya", 40.0, 40.72], // 40.72 pic +1
  encaixa: ["encaixa", 41.5, 41.82], // 41.82 línies d'encaix puntejades
  vall: ["vall", 43.0, 43.54],       // 43.54 vall −1
  aixafen: ["aixafen", 44.5, 44.78], // 44.78 xoc + flash + impact 1.0
  zero: ["zero", 46.9, 47.26],       // 47.26 línia plana violeta
  plana: ["plana", 49.0, 49.5],      // 49.50 "totalment plana"
  destructiva: ["destructiva", 52.8, 53.26], // 53.26 rètol + batec
  antireflectants: ["antireflectants", 57.5, 57.84], // 57.84 lent
  ulleres: ["ulleres", 59.0, 59.5],  // 59.50 diagrama ulleres
  silenciadors: ["silenciadors", 60.4, 60.77], // 60.77 tub d'escapament
  like: ["like", 63.5, 63.9],        // 63.90 cor CTA
  segueix: ["segueix", 64.0, 64.34], // 64.34 botó SEGUEIX-ME
  escut: ["escut", 66.3, 66.66],     // 66.66 arcs de l'escut
  foc: ["foc", 68.3, 68.54],         // 68.54 col·lisió d'arcs
  foc2: ["foc", 69.0, 69.24],        // 69.24 escut complet
  orella: ["orella", 70.2, 70.5],    // 70.50 zoom-out del bucle
  vegada: ["vegada", 70.9, 71.1],    // 71.10 tall final "que..."
} as const;
const KEYWORDS = new Set([
  "putes", "esponja", "motor", "contrari", "soroll", "ones", "micròfon", "bessona", "invertida",
  "topen", "encaixa", "vall", "aixafen", "zero", "plana", "interferència", "destructiva",
  "antireflectants", "ulleres", "silenciadors", "escut", "foc",
]);
type K = Record<keyof typeof KEY_SPEC, number>;
type Cx = Ctx<K>;

// ───────────────────────────── HUD + SFX ─────────────────────────────
const modeAt = (c: Cx): HudMode => {
  const {t, K} = c;
  if (t < K.boto) return {label: "ANC_MODE: STANDBY", color: C.gray};
  if (t < K.desapareix) return {label: "ANC_MODE: ACTIVE", color: C.cyan};
  if (t < K.putes) return {label: "OUTPUT: SILENCE", color: C.cyan};
  if (t < K.esponja) return {label: "QUERY: HOW?", color: C.amber};
  if (t < K.contrari) return {label: "PASSIVE ISOLATION: FAILED", color: C.coral, alert: true};
  if (t < K.soroll) return {label: "STRATEGY: INVERT", color: C.violet};
  if (t < K.final) return {label: "OUTPUT: ANTI-NOISE", color: C.cyan};
  if (t < K.ones) return {label: "[ WAIT FOR IT ]", color: C.amber, hidden: !blink(t, 3)};
  if (t < K.microfon) return {label: "INPUT: SOUND WAVE", color: C.coral};
  if (t < K.actua) return {label: "MIC: SAMPLING", color: C.cyan};
  if (t < K.bessona) return {label: "DSP: COMPUTING", color: C.violet};
  if (t < K.invertida) return {label: "DSP: TWIN WAVE", color: C.violet};
  if (t < K.topen) return {label: "PHASE: Δφ=π", color: C.cyan};
  if (t < K.aixafen) return {label: "COLLISION: IMMINENT", color: C.coral, alert: true};
  if (t < K.destructiva) return {label: "SUM: +A-A=0", color: C.violet};
  if (t < K.antireflectants) return {label: "INTERFERÈNCIA DESTRUCTIVA", color: C.violet};
  if (t < K.silenciadors) return {label: "EXAMPLE: OPTICS", color: C.gray};
  if (t < K.like) return {label: "EXAMPLE: EXHAUST", color: C.gray};
  if (t < K.escut) return {label: "MODE: CTA", color: C.amber};
  return {label: "SHIELD: ACTIVE", color: C.cyan};
};

const buildSfx = (K: K): Sfx[] => [
  {file: "click", at: K.prems, vol: 0.9, rate: 1.2},
  {file: "pop", at: K.boto, vol: 0.8},
  {file: "whoosh", at: K.desapareix, vol: 0.7, rate: 1.35},
  {file: "impact", at: K.putes, vol: 0.6},
  {file: "pop", at: K.esponja, vol: 0.6, rate: 0.9},
  {file: "impact", at: K.motor, vol: 0.8},
  {file: "whoosh", at: K.contrari, vol: 0.6, rate: 1.6},
  {file: "click", at: K.soroll, vol: 0.8, rate: 1.5},
  {file: "pop", at: K.soroll + 0.08, vol: 0.7},
  {file: "whoosh", at: K.final, vol: 0.6},
  {file: "whoosh", at: K.ones, vol: 0.7, rate: 0.7},
  ...accelClicks(K.microfon, 8),
  {file: "click", at: K.xip, vol: 0.7, rate: 1.3},
  {file: "pop", at: K.bessona, vol: 0.7, rate: 0.8},
  {file: "alert", at: K.invertida, vol: 0.7},
  {file: "whoosh", at: K.invertida + 0.1, vol: 0.6, rate: 0.6},
  ...shepardRiser(K.topen, K.aixafen),
  {file: "impact", at: K.aixafen, vol: 1.0},
  {file: "pop", at: K.zero, vol: 0.8, rate: 0.8},
  {file: "click", at: K.destructiva, vol: 0.7, rate: 0.9},
  {file: "pop", at: K.antireflectants, vol: 0.7},
  {file: "click", at: K.antireflectants + 0.12, vol: 0.6, rate: 1.8},
  {file: "whoosh", at: K.silenciadors, vol: 0.6, rate: 0.6},
  {file: "pop", at: K.like, vol: 0.9, rate: 1.1},
  {file: "click", at: K.segueix, vol: 0.8},
  {file: "impact", at: K.escut, vol: 0.5, rate: 1.2},
  {file: "whoosh", at: K.orella, vol: 0.7, rate: 0.8},
];

// ───────────────────────────── MATEMÀTIQUES DE L'ONA ─────────────────────────────
const V: View = {x0: -0.5, x1: Math.PI * 4 + 0.5, y0: -2.1, y1: 2.1};
const OMEGA = 2.4;
const fRed = (x: number, ph: number) => Math.sin(x - ph);
/** Temps de fase amb aturada suau (integral d'una ease-out quadràtica) entre t0 i tf. */
const phaseTime = (t: number, t0: number, tf: number): number => {
  if (t <= t0) return t;
  if (t >= tf) return t0 + (tf - t0) / 2;
  const s = (t - t0) / (tf - t0);
  return t0 + (tf - t0) * (s - (s * s) / 2);
};
const phaseAt = (t: number, K: K): number => OMEGA * phaseTime(t, K.topen + 1.0, K.encaixa + 0.2);
/** Separació vertical de l'ona bessona: neix a "bessona", torna a 0 a "topen". */
const sepAt = (t: number, K: K): number =>
  270 * prog(t, K.bessona, K.bessona + 0.9, easeOutCubic) * (1 - prog(t, K.topen + 0.3, K.topen + 1.2, easeInOutCubic));
const sineD = (t: number, K: K, ampK = 1): string =>
  mathPath(V, (x) => fRed(x, phaseAt(t, K)) * ampK, V.x0, V.x1, 220);
const arc = (cx: number, cy: number, r: number, a0: number, a1: number): string => {
  const p = (a: number) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  return `M${p(a0)} A${r},${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${a1 > a0 ? 1 : 0} ${p(a1)}`;
};

// ───────────────────────────── PRIMITIVES LOCALS ─────────────────────────────
const Tag: React.FC<{x: number; y: number; text: string; color?: string; size?: number; op?: number; scale?: number}> = ({
  x, y, text, color = C.cyan, size = 40, op = 1, scale = 1,
}) =>
  op <= 0.01 ? null : (
    <div style={{
      position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${scale})`,
      fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 2, color, opacity: op,
      textShadow: `0 0 18px ${color}99`, whiteSpace: "nowrap", pointerEvents: "none",
    }}>
      {text}
    </div>
  );

/** Corba amb naixement per traç (evolvePath) + puntilla brillant a la punta. */
const PlotWave: React.FC<{d: string; color: string; p?: number; op?: number; w?: number; bloom?: boolean; transform?: string}> = ({
  d, color, p = 1, op = 1, w = 8, bloom = false, transform,
}) => {
  if (op <= 0.01) return null;
  const evo = p < 1 ? evolvePath(clamp(p), d) : null;
  const tip = p < 1 ? getPointAtLength(d, getLength(d) * clamp(p)) : null;
  return (
    <g transform={transform} opacity={op}>
      <path
        d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round"
        filter={bloom ? fx().bloom : fx().glow}
        {...(evo ? {strokeDasharray: evo.strokeDasharray, strokeDashoffset: evo.strokeDashoffset} : {})}
      />
      {tip ? <circle cx={tip.x} cy={tip.y} r={w * 1.7} fill="#fff" filter={fx().glow} /> : null}
    </g>
  );
};

// ═══════════════════ BLOC 1 [0 – 5.9s] HOOK: ORELLA + AURICULAR IN-EAR + RENOU URBÀ ═══════════════════
/** Escena del fotograma 0: silueta lateral minimalista d'orella humana + auricular in-ear amb LED ANC.
 *  Renderitzada amb t=0 és exactament el frame 0 → node de destinació del bucle (LoopReveal del Bloc 5). */
const EarScene: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const dip = Math.sin(clamp(prog(t, K.prems + 0.02, K.boto + 0.25)) * Math.PI);
  const led = prog(t, K.boto + 0.1, K.boto + 0.4);
  const ampK = 1 - prog(t, K.desapareix, K.desapareix + 0.3, easeInCubic);
  const hop = sp(c, K.putes);
  const ring = t > K.boto && t < K.boto + 0.9 ? (t - K.boto) * 420 : 0;
  const VC: View = {x0: 0, x1: 10, y0: -1.6, y1: 1.6};
  const noiseOp = win(t, 0.15, K.desapareix + 0.45, 0.3, 0.3);
  const birth = prog(t, 0.15, 0.95);
  const chaosFn = (f: number, s: number) => (x: number, tt: number) =>
    (Math.sin(x * 2.1 * f - tt * 6 * s) * 0.5 + Math.sin(x * 5.7 * f + tt * 9.7 * s) * 0.3 + Math.sin(x * 11.3 * f - tt * 15 * s) * 0.2) * ampK;
  return (
    <>
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows />
        {/* Renou urbà caòtic (suma d'harmònics) que envolta l'orella → silenci instantani a "desapareix" */}
        <g clipPath={fx().plot} opacity={noiseOp}>
          <PlotWave d={mathPath(VC, chaosFn(1, 1), 0, 10, 160, t)} color={C.coral} p={birth} w={6} op={0.85} />
          <PlotWave d={mathPath(VC, chaosFn(1.7, -1.2), 0, 10, 160, t)} color={C.coral} p={birth} w={4} op={0.5} />
        </g>
        {/* Silueta minimalista de l'orella: helix, antihelix i tragus */}
        <g transform="translate(468 560) scale(2.35)">
          <path d="M118,14 C66,10 26,46 22,102 C18,152 38,196 78,228 C94,241 100,250 96,258" fill="none" stroke={C.gray} strokeWidth={5} strokeLinecap="round" />
          <path d="M96,52 C66,56 48,82 52,112 C56,140 76,158 92,166" fill="none" stroke={C.gray} strokeWidth={4} strokeLinecap="round" opacity={0.75} />
          <path d="M60,150 C52,160 52,176 62,184" fill="none" stroke={C.gray} strokeWidth={4} strokeLinecap="round" opacity={0.75} />
          {/* Auricular in-ear modern al canal auditiu: punta, cos, tija i LED ANC */}
          <g transform={`translate(88 166) scale(${(1 - 0.1 * dip) * (1 + 0.18 * hop)})`}>
            <rect x={-46} y={-13} width={34} height={26} rx={13} fill="#1A1D23" stroke={C.gray} strokeWidth={3.5} />
            <circle cx={4} cy={0} r={30} fill="#14171C" stroke={C.gray} strokeWidth={4} />
            <rect x={22} y={-8} width={15} height={64} rx={7.5} fill="#14171C" stroke={C.gray} strokeWidth={3.5} transform="rotate(14 22 -8)" />
            <circle cx={6} cy={-8} r={6.5} fill={led > 0.5 ? C.cyan : "#3A3F48"} filter={led > 0.5 ? fx().glow : undefined} />
          </g>
        </g>
        {/* Anell de pols cian en prémer el botó */}
        {ring > 0 ? <circle cx={684} cy={950} r={70 + ring} fill="none" stroke={C.cyan} strokeWidth={4} opacity={Math.max(0, 1 - ring / 380)} /> : null}
      </svg>
      <Tag x={540} y={470} text="RENOU URBÀ" color={C.coral} size={40} op={win(t, 0.4, K.desapareix - 0.1) * (blink(t, 4) ? 1 : 0.6)} />
      <Tag x={540} y={470} text="SILENCI" color={C.cyan} size={46} op={win(t, K.desapareix + 0.35, K.putes - 0.15)} scale={sp(c, K.desapareix + 0.35)} />
      <Tag x={684} y={1085} text="ANC ON" color={C.cyan} size={30} op={win(t, K.boto + 0.35, K.esponja - 0.3)} />
      <Tag x={540} y={1180} text="?" color={C.violet} size={150} op={win(t, K.putes - 0.15, K.putes + 0.95)} scale={sp(c, K.putes - 0.15)} />
    </>
  );
};

const Bloc1: React.FC<{c: Cx}> = ({c}) => {
  if (c.t >= c.K.esponja) return null;
  return <EarScene c={c} />;
};

// ═══════════════ BLOC 2 [5.9 – 22.4s] PERÒ: L'ESPONJA FALLA + FER MÉS SOROLL ═══════════════
const Bloc2: React.FC<{c: Cx}> = ({c}) => {
  const {t, K, frame} = c;
  if (t < K.esponja - 0.15 || t >= K.ones - 0.2) return null;
  const impact = K.motor - 0.5;
  const dt = Math.max(0, t - impact);
  // Auricular in-ear amb punta d'esponja (foam) acoblada a la boca de sortida del so
  const tipOp = win(t, K.esponja - 0.1, K.contrari - 1.0, 0.25, 0.5);
  const squash = dt > 0 ? 1 - 0.16 * Math.sin(dt * 26) * Math.exp(-dt * 2.6) : 1;
  const shake = dt > 0 && dt < 1.2 ? (1 - dt / 1.2) * 12 : 0;
  // Front d'ona massiu vermell del motor que xoca contra l'esponja…
  const frontX = interp(t, [K.esponja + 0.1, impact, impact + 0.95], [60, 560, 830]);
  const frontOp = win(t, K.esponja + 0.1, impact + 0.9, 0.2, 0.35);
  const frontAmp = interp(t, [K.esponja + 0.1, impact], [70, 105]) * (1 - 0.55 * prog(t, impact, impact + 0.4));
  const frontD = mathPath(V, (x, tt) => fRed(x * 2.6, tt * 7) * (frontAmp / 221), -0.5, 3.4, 90, t);
  // …i una part la travessa reduïda: l'aïllament passiu és insuficient
  const transX = interp(t, [impact + 0.05, impact + 1.45], [690, 1150]);
  const transOp = win(t, impact + 0.05, impact + 1.35, 0.15, 0.4);
  const transD = mathPath(V, (x, tt) => fRed(x * 2.6, tt * 7 - 0.9) * ((frontAmp * 0.45) / 221), -0.5, 3.4, 90, t);
  // Escena "contrari": auricular d'enginyeria emetent polsos concèntrics
  const antiOp = win(t, K.contrari - 0.7, K.final + 1.3, 0.3, 0.4);
  const ringR = (i: number) => (t - K.soroll) * 400 - i * 95;
  return (
    <>
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows />
        <defs>
          <clipPath id="if-foam"><ellipse cx={614} cy={860} rx={62} ry={92} /></clipPath>
        </defs>
        <g clipPath={fx().plot} opacity={frontOp}>
          <path d={frontD} fill="none" stroke={C.coral} strokeWidth={12} strokeLinecap="round" filter={fx().glow} transform={`translate(${frontX - 160} 0)`} />
        </g>
        <g clipPath={fx().plot} opacity={transOp}>
          <path d={transD} fill="none" stroke={C.coral} strokeWidth={8} strokeLinecap="round" filter={fx().glow} transform={`translate(${transX - 160} 0)`} />
        </g>
        {/* Auricular in-ear de perfil amb la punta d'esponja texturada */}
        <g opacity={tipOp} transform={`translate(${jitter(`tx${frame}`, shake)} ${jitter(`ty${frame}`, shake)})`}>
          <circle cx={760} cy={860} r={85} fill="#14171C" stroke={C.gray} strokeWidth={5} />
          <rect x={648} y={830} width={64} height={60} rx={14} fill="#1A1D23" stroke={C.gray} strokeWidth={4} />
          <g transform={`translate(614 860) scale(${squash} 1) translate(-614 -860)`}>
            <ellipse cx={614} cy={860} rx={62} ry={92} fill="#8D7B68" stroke="#5E5148" strokeWidth={4} />
            <g clipPath="url(#if-foam)">
              {Array.from({length: 26}).map((_, i) => (
                <circle key={i} cx={614 + jitter(`fx${i}`, 84)} cy={860 + jitter(`fy${i}`, 148)} r={2 + (i % 3) * 1.2} fill={i % 2 ? "#6E5F50" : "#A08D78"} opacity={0.85} />
              ))}
            </g>
            <ellipse cx={598} cy={828} rx={20} ry={32} fill="#B7A48E" opacity={0.35} />
          </g>
          {dt > 0 && dt < 0.8 ? <circle cx={614} cy={860} r={70 + dt * 300} fill="none" stroke={C.coral} strokeWidth={5} opacity={0.8 * (1 - dt / 0.8)} /> : null}
        </g>
        {/* Polsos concèntrics cian (anti-soroll) */}
        <g opacity={antiOp}>
          <circle cx={540} cy={930} r={16} fill={C.cyan} filter={fx().glow} />
          <circle cx={540} cy={930} r={30} fill="none" stroke={C.cyan} strokeWidth={4} />
          {[0, 1, 2].map((i) =>
            ringR(i) > 0 && ringR(i) < 560 ? (
              <circle key={i} cx={540} cy={930} r={ringR(i)} fill="none" stroke={C.cyan} strokeWidth={5} opacity={(1 - ringR(i) / 560) * 0.85} filter={fx().bloom} />
            ) : null,
          )}
        </g>
      </svg>
      <Tag x={540} y={1170} text="UNA ESPONJA NO FRENA UN MOTOR" color={C.gray} size={34} op={win(t, K.motor + 0.2, K.motor + 2.4)} scale={sp(c, K.motor + 0.2)} />
      <Tag x={540} y={820} text="…SILENCI ABSOLUT?" color={C.amber} size={64} op={win(t, 8.6, K.contrari - 0.6)} scale={sp(c, 8.66)} />
      <Tag x={540} y={700} text="EL CONTRARI DEL QUE ET PENSES" color={C.violet} size={44} op={win(t, K.contrari - 0.7, K.soroll - 0.2)} scale={sp(c, K.contrari - 0.7)} />
      <Tag x={540} y={760} text="FABRICANT MÉS SOROLL!" color={C.amber} size={58} op={win(t, K.soroll, K.final + 1.2)} scale={sp(c, K.soroll)} />
      <Tag x={540} y={850} text="[ WAIT FOR IT ]" color={C.amber} size={52} op={win(t, K.final - 0.2, K.ones - 0.3) * (blink(t, 3.2) ? 1 : 0.25)} scale={1 + 0.06 * Math.sin(t * 6)} />
    </>
  );
};

// ═══════════ BLOC 3 [21.8 – 39.9s] PER TANT: MIC + DSP + ONA BESSONA INVERTIDA ═══════════
const Bloc3: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  if (t < K.ones - 0.8 || t >= K.topen + 1.35) return null;
  const ph = phaseAt(t, K);
  const sep = sepAt(t, K);
  const flip = clamp(sp(c, K.invertida));
  const cy0 = mapY(V, 0);
  const cyT = cy0 + sep;
  const cyanK = prog(t, K.invertida + 0.1, K.invertida + 0.6);
  const d = sineD(t, K);
  const micX = mapX(V, 0.9);
  const micY = mapY(V, fRed(0.9, ph));
  const laserOp = win(t, K.llegeix, K.bessona + 0.2, 0.15, 0.3);
  const chipIn = sp(c, K.xip);
  return (
    <>
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows />
        <g clipPath={fx().plot}>
          {/* Partícules d'aire (pressió) */}
          {Array.from({length: 10}).map((_, i) => {
            const op = win(t, K.ones - 1.8, K.ones + 1.6, 0.3, 0.4);
            return op > 0 ? <circle key={i} cx={((i * 173 + t * 130) % 940) + 70} cy={520 + ((i * 211) % 820)} r={5} fill={C.cyan} opacity={op * 0.5} /> : null;
          })}
          {/* Ona de renou vermella pura sin(x−ωt) */}
          <PlotWave d={d} color={C.coral} p={prog(t, K.ones, K.ones + 1.8)} w={8} />
          {/* ONA BESSONA: còpia vermella → flip elàstic scaleY(−1) + pintat cian */}
          <g transform={`translate(0 ${cyT}) scale(1 ${1 - 2 * flip}) translate(0 ${-cyT})`}>
            <PlotWave d={d} color={C.coral} p={prog(t, K.bessona, K.bessona + 1.0)} w={8} op={1 - cyanK} />
            <PlotWave d={d} color={C.cyan} p={prog(t, K.bessona, K.bessona + 1.0)} w={8} op={cyanK} />
          </g>
          {/* Làsers verticals de mostreig cap al xip */}
          {[2.2, 3.6, 5.0, 6.4, 7.8, 9.2, 10.6].map((x, i) => {
            const o = laserOp * prog(t, K.llegeix + i * 0.12, K.llegeix + i * 0.12 + 0.1);
            const px = mapX(V, x), py = mapY(V, fRed(x, ph));
            return o > 0 ? (
              <g key={i} opacity={o}>
                <line x1={px} y1={py} x2={px} y2={566} stroke={C.cyan} strokeWidth={2.5} strokeDasharray="8 10" />
                <circle cx={px} cy={py} r={7} fill={C.cyan} filter={fx().glow} />
              </g>
            ) : null;
          })}
        </g>
        {/* Node MIC SENSOR blanc cavalcant l'ona */}
        <g opacity={win(t, K.microfon - 0.9, K.bessona + 0.4, 0.4, 0.4)}>
          <circle cx={micX} cy={micY} r={14} fill={C.white} filter={fx().glow} />
          <circle cx={micX} cy={micY} r={26 + 14 * ((t - K.microfon) % 0.6)} fill="none" stroke={C.white} strokeWidth={2.5} opacity={t > K.microfon ? 0.5 : 0} />
        </g>
        {/* Xip DSP isomètric */}
        <g transform={`translate(800 470) scale(${chipIn}) translate(-800 -470)`} opacity={chipIn > 0 ? win(t, K.xip, K.topen + 1.0, 0.2, 0.3) : 0}>
          <IsometricSlab x={800} y={470} w={150} h={90} d={26} color={C.violet} />
        </g>
      </svg>
      <Tag x={540} y={510} text="EL SO = PRESSIÓ D'AIRE" color={C.gray} size={38} op={win(t, K.ones - 1.7, K.ones + 1.2)} />
      <Tag x={micX} y={micY - 74} text="MIC" color={C.white} size={30} op={win(t, K.microfon - 0.9, K.bessona + 0.4, 0.4, 0.4)} />
      <Tag x={880} y={650} text="DSP" color={C.violet} size={34} op={win(t, K.xip, K.topen + 1.0, 0.2, 0.3)} scale={chipIn} />
      <Tag x={540} y={1170} text="Δφ = π" color={C.cyan} size={52} op={win(t, K.invertida + 0.2, K.topen + 1.0, 0.2, 0.3)} scale={sp(c, K.invertida + 0.2)} />
    </>
  );
};

// ───────────────────────────── CAPA DE FÓRMULA (evolució sin(x) → =0) ─────────────────────────────
const Formulae: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const op = win(t, K.bessona - 0.2, K.antireflectants - 0.3, 0.25, 0.4);
  if (op <= 0) return null;
  const stage = t >= K.aixafen + 0.55 ? 2 : t >= K.invertida ? 1 : 0;
  const tex =
    stage === 2
      ? "\\color{#FF2A85}{\\sin(x)}+\\color{#00F5D4}{\\sin(x+\\pi)}=\\color{#8B5CF6}{0}"
      : stage === 1
        ? "f(x)=\\color{#FF2A85}{\\sin(x)}+\\color{#00F5D4}{\\sin(x+\\pi)}"
        : "f(x)=\\color{#FF2A85}{\\sin(x)}";
  return (
    <FormulaBox y={340} opacity={op} scale={0.9 + 0.1 * sp(c, K.bessona)} border={stage === 2 ? C.violet : stage === 1 ? C.cyan : C.coral}>
      <Tex tex={tex} size={52} />
    </FormulaBox>
  );
};

/** Rètol central del clímax: caixa translúcida perfectament centrada en horitzontal (left:0, width:W, flex)
 *  i neta de les línies de l'oscil·loscopi (zona superior lliure) i dels subtítols inferiors. */
const CenterTitle: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const op = win(t, K.destructiva + 0.1, K.antireflectants - 0.2, 0.3, 0.3);
  if (op <= 0) return null;
  return (
    <div style={{position: "absolute", left: 0, top: 500, width: W, display: "flex", justifyContent: "center", opacity: op}}>
      <div style={{
        transform: `scale(${sp(c, K.destructiva + 0.1)})`, background: "rgba(0,0,0,0.66)",
        border: `2px solid ${C.violet}55`, borderRadius: 22, padding: "18px 46px", boxShadow: `0 0 44px ${C.violet}33`,
        textAlign: "center", fontFamily: MONO, fontSize: 58, fontWeight: 800, letterSpacing: 5, color: C.violet,
        textShadow: `0 0 26px ${C.violet}aa`, lineHeight: 1.25,
      }}>
        INTERFERÈNCIA<br />DESTRUCTIVA
      </div>
    </div>
  );
};

// ═══════════ BLOC 4 [39.9 – 63.4s] CLÍMAX: TOPEN → S'AIXAFEN → LÍNIA PLANA + EXEMPLES ═══════════
const Bloc4: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  if (t < K.topen + 1.25 || t >= K.like - 0.55) return null;
  const ampK = clamp(1 - sp(c, K.aixafen));
  const cy0 = mapY(V, 0);
  const d = () => sineD(t, K, ampK);
  const fitOp = win(t, K.muntanya + 0.3, K.aixafen - 0.05, 0.3, 0.15);
  // Pics de l'ona glaçada: x = P + π/2 + 2πk
  const P = phaseAt(t, K);
  const peaks: number[] = [];
  for (let x = P + Math.PI / 2 + Math.ceil((V.x0 - P - Math.PI / 2) / (2 * Math.PI)) * 2 * Math.PI; x <= V.x1; x += 2 * Math.PI) peaks.push(x);
  const flatOp = win(t, K.aixafen + 0.2, K.antireflectants - 0.3, 0.5, 0.4);
  const beat = t > K.destructiva ? 1 + 0.35 * Math.pow(Math.max(0, Math.sin((t - K.destructiva) * Math.PI * 2 * 1.1)), 3) : 1;
  const flash = win(t, K.aixafen, K.aixafen + 0.4, 0.02, 0.34) * 0.9;
  // ESCENA "U MENYS U, ZERO" (46.3–53s): escombrat de suma punt a punt amb escàner i lectura en viu
  const sw0 = K.zero - 0.35;
  const sw1 = K.plana + 0.4;
  const swP = prog(t, sw0, sw1); // lineal: els "=0" dels pics queden sincronitzats amb l'escàner
  const scanX = lerp(PLOT.left, PLOT.right, swP);
  const scanXm = lerp(V.x0, V.x1, swP);
  const yScan = fRed(scanXm, P);
  const ghostOp = win(t, K.zero - 0.9, K.destructiva - 0.7, 0.5, 0.6) * 0.4;
  const scanOp = win(t, sw0, sw1 + 0.35, 0.2, 0.35);
  // Mini-ones vectorials per als diagrames d'enginyeria
  const miniSine = (x0: number, x1: number, cy: number, amp: number, lambda: number, phase: number): string => {
    let dd = "";
    for (let i = 0; i <= 40; i++) {
      const x = lerp(x0, x1, i / 40);
      dd += `${i ? "L" : "M"}${x.toFixed(1)},${(cy - Math.sin(((x - x0) / lambda) * Math.PI * 2 + phase) * amp).toFixed(1)}`;
    }
    return dd;
  };
  const glassOp = win(t, K.antireflectants - 0.2, K.ulleres + 0.9, 0.3, 0.4);
  const tubeOp = win(t, K.silenciadors - 0.2, K.like - 0.6, 0.3, 0.4);
  return (
    <>
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows />
        <g clipPath={fx().plot}>
          {/* Ones superposades al mateix eix: vermella + cian (mirall) que s'aixafen */}
          <PlotWave d={d()} color={C.coral} w={8} op={ampK > 0.02 ? 1 : 0} />
          <g transform={`translate(0 ${cy0}) scale(1 -1) translate(0 ${-cy0})`}>
            <PlotWave d={d()} color={C.cyan} w={8} op={ampK > 0.02 ? 1 : 0} />
          </g>
          {/* Encaix pic↔vall: línies puntejades +1 / −1 */}
          <g opacity={fitOp}>
            {peaks.map((x) => (
              <g key={x}>
                <line x1={mapX(V, x)} y1={mapY(V, 1)} x2={mapX(V, x)} y2={mapY(V, -1)} stroke={C.gray} strokeWidth={3} strokeDasharray="10 12" />
                <circle cx={mapX(V, x)} cy={mapY(V, 1)} r={9} fill={C.coral} filter={fx().glow} />
                <circle cx={mapX(V, x)} cy={mapY(V, -1)} r={9} fill={C.cyan} filter={fx().glow} />
              </g>
            ))}
          </g>
          {/* Ones fantasma congelades: reapareixen tènues per demostrar la suma punt a punt */}
          <PlotWave d={sineD(t, K)} color={C.coral} w={6} op={ghostOp} />
          <g transform={`translate(0 ${cy0}) scale(1 -1) translate(0 ${-cy0})`}>
            <PlotWave d={sineD(t, K)} color={C.cyan} w={6} op={ghostOp} />
          </g>
          {/* Escàner de suma: zona escombrada + línia + connector + punts red/cyan */}
          {scanOp > 0 ? (
            <g opacity={scanOp}>
              <rect x={PLOT.left} y={PLOT.top + 30} width={Math.max(0, scanX - PLOT.left)} height={PLOT.bottom - PLOT.top - 60} fill={C.violet} opacity={0.06} />
              <line x1={scanX} y1={PLOT.top + 30} x2={scanX} y2={PLOT.bottom - 30} stroke={C.violet} strokeWidth={3} filter={fx().glow} />
              <line x1={scanX} y1={mapY(V, yScan)} x2={scanX} y2={mapY(V, -yScan)} stroke={C.white} strokeWidth={2.5} strokeDasharray="7 9" opacity={0.8} />
              <circle cx={scanX} cy={mapY(V, yScan)} r={10} fill={C.coral} filter={fx().glow} />
              <circle cx={scanX} cy={mapY(V, -yScan)} r={10} fill={C.cyan} filter={fx().glow} />
            </g>
          ) : null}
          {/* LÍNIA PLANA violeta resultant y=0: neix dibuixada per l'escàner (bloom + batec) */}
          <PlotWave d={`M${PLOT.left},${cy0} L${PLOT.right},${cy0}`} color={C.violet} p={swP} w={9 * beat} op={flatOp} bloom />
        </g>
        {/* Diana de l'orella */}
        <g opacity={win(t, K.topen + 1.2, K.encaixa + 0.4, 0.3, 0.3)}>
          <circle cx={mapX(V, 11)} cy={cy0} r={64} fill="none" stroke={C.cyan} strokeWidth={3.5} strokeDasharray="12 10" />
        </g>
        {/* DIAGRAMA 1: lent antireflectant (rajos reflectits desfasats s'anul·len) */}
        <g opacity={glassOp}>
          <ellipse cx={540} cy={900} rx={56} ry={230} fill="rgba(163,168,173,0.06)" stroke={C.gray} strokeWidth={5} />
          <line x1={484} y1={680} x2={484} y2={1120} stroke={C.violet} strokeWidth={3} opacity={0.7} />
          <line x1={596} y1={680} x2={596} y2={1120} stroke={C.violet} strokeWidth={3} opacity={0.7} />
          <path d={`M150,700 L470,860`} stroke={C.amber} strokeWidth={6} filter={fx().glow} />
          <path d={miniSine(180, 460, 700, 22, 95, -t * 5)} stroke={C.coral} strokeWidth={5} fill="none" transform="rotate(-24 320 780)" />
          <path d={miniSine(180, 460, 700, 22, 95, Math.PI - t * 5)} stroke={C.cyan} strokeWidth={5} fill="none" transform="rotate(-24 320 780)" opacity={0.9} />
          <path d={`M470,860 L300,640`} stroke={C.violet} strokeWidth={4} strokeDasharray="2 14" strokeLinecap="round" />
          <path d={`M596,900 L900,1010`} stroke={C.amber} strokeWidth={4} opacity={0.55} />
        </g>
        {/* DIAGRAMA 2: silenciador (dues rutes desfasades 180° → sortida plana) */}
        <g opacity={tubeOp}>
          <rect x={330} y={840} width={420} height={180} rx={90} fill="rgba(163,168,173,0.07)" stroke={C.gray} strokeWidth={5} />
          <path d={miniSine(120, 330, 930, 34, 90, -t * 6)} stroke={C.coral} strokeWidth={6} fill="none" filter={fx().glow} />
          <path d={`M330,930 C430,930 420,860 540,860 C660,860 650,930 750,930`} stroke={C.cyan} strokeWidth={4} fill="none" strokeDasharray="9 9" />
          <path d={miniSine(330, 750, 930, 26, 105, Math.PI - t * 6)} stroke={C.cyan} strokeWidth={5} fill="none" />
          <path d={`M750,930 L965,930`} stroke={C.violet} strokeWidth={7} strokeLinecap="round" filter={fx().bloom} />
        </g>
      </svg>
      <Tag x={mapX(V, 11)} y={cy0 + 108} text="ORELLA" color={C.cyan} size={28} op={win(t, K.topen + 1.2, K.encaixa + 0.4, 0.3, 0.3)} />
      <Tag x={peaks.length ? mapX(V, peaks[0]) : 540} y={mapY(V, 1) - 52} text="+1" color={C.coral} size={44} op={fitOp} />
      <Tag x={peaks.length ? mapX(V, peaks[0]) : 540} y={mapY(V, -1) + 52} text="−1" color={C.cyan} size={44} op={fitOp} />
      <Tag x={540} y={cy0 - 200} text="MUNTANYA" color={C.coral} size={36} op={win(t, K.muntanya, K.vall - 0.4)} scale={sp(c, K.muntanya)} />
      <Tag x={540} y={cy0 + 200} text="VALL" color={C.cyan} size={36} op={win(t, K.vall, K.aixafen - 0.1)} scale={sp(c, K.vall)} />
      {/* Lectura en viu de la suma sota l'escàner: A + (−A) = 0 */}
      {scanOp > 0 ? (
        <div style={{position: "absolute", left: clamp(scanX, 210, 870), top: mapY(V, 1) - 96, transform: "translate(-50%,-50%)", fontFamily: MONO, fontSize: 34, fontWeight: 700, background: "rgba(0,0,0,0.6)", padding: "8px 20px", borderRadius: 12, whiteSpace: "nowrap", pointerEvents: "none", opacity: scanOp}}>
          <span style={{color: C.coral}}>{fmt(yScan, 2)}</span>
          <span style={{color: C.gray}}> + </span>
          <span style={{color: C.cyan}}>({fmt(-yScan, 2)})</span>
          <span style={{color: C.violet}}> = 0</span>
        </div>
      ) : null}
      {/* Rètol "=0" a cada pic quan l'escàner hi passa */}
      {peaks.map((x) => {
        const px = mapX(V, x);
        const pz = sw0 + ((px - PLOT.left) / (PLOT.right - PLOT.left)) * (sw1 - sw0);
        const zo = win(t, pz, K.destructiva - 0.5, 0.15, 0.4);
        return <Tag key={`z${x}`} x={px} y={cy0 - 46} text="=0" color={C.violet} size={34} op={zo} scale={sp(c, pz)} />;
      })}
      <CenterTitle c={c} />
      <Tag x={540} y={1160} text="VIDRES ANTIREFLECTANTS" color={C.gray} size={34} op={glassOp} scale={sp(c, K.antireflectants)} />
      <Tag x={540} y={1160} text="SILENCIADOR Δφ=180°" color={C.gray} size={34} op={tubeOp} scale={sp(c, K.silenciadors)} />
      {flash > 0 ? <AbsoluteFill style={{background: "#fff", opacity: flash, pointerEvents: "none"}} /> : null}
    </>
  );
};

// ═══════════ BLOC 5 [62.8s – FI] CTA + ESCUT + BUCLE PERFECTE ═══════════
/** Escut d'energia: dos arcs (coral+cian) que col·lideixen formant un cercle violeta. Node 1080x1920 pel loop. */
const Shield: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const sweep = prog(t, K.escut, K.foc, easeOutCubic);
  const full = sp(c, K.foc2);
  const R = 250;
  const cy = 935;
  const leftD = arc(540, cy, R, -Math.PI / 2, Math.PI / 2);   // semicercle esquerre
  const rightD = arc(540, cy, R, Math.PI / 2, (Math.PI * 3) / 2); // semicercle dret
  const evoL = evolvePath(clamp(sweep), leftD);
  const evoR = evolvePath(clamp(sweep), rightD);
  return (
    <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
      <Glows />
      <path d={leftD} fill="none" stroke={C.coral} strokeWidth={10} strokeLinecap="round" filter={fx().glow} strokeDasharray={evoL.strokeDasharray} strokeDashoffset={evoL.strokeDashoffset} />
      <path d={rightD} fill="none" stroke={C.cyan} strokeWidth={10} strokeLinecap="round" filter={fx().glow} strokeDasharray={evoR.strokeDasharray} strokeDashoffset={evoR.strokeDashoffset} />
      {sweep > 0.15 ? (
        <>
          <circle cx={540 - R} cy={cy} r={16} fill={C.coral} filter={fx().bloom} />
          <circle cx={540 + R} cy={cy} r={16} fill={C.cyan} filter={fx().bloom} />
        </>
      ) : null}
      {full > 0 ? (
        <circle cx={540} cy={cy} r={R} fill="rgba(139,92,246,0.05)" stroke={C.violet} strokeWidth={7}
          filter={fx().bloom} opacity={clamp(full)} transform={`translate(540 ${cy}) scale(${0.6 + 0.4 * full}) translate(-540 ${-cy})`} />
      ) : null}
    </svg>
  );
};

/** Tancament del bucle sense mòbil: l'escena actual s'enfonsa (zoom-in + fade) amb flash blanc
 *  mentre l'escena del fotograma 0 (orella + auricular, t=0) emergeix del centre. Últim frame = frame 0. */
const LoopReveal: React.FC<{c: Cx; trigger: number; current: React.ReactNode; frameZero: React.ReactNode}> = ({c, trigger, current, frameZero}) => {
  if (c.t < trigger) return null;
  const zt = prog(c.t, trigger, c.tEnd - 0.28, easeInOutCubic);
  const mix = 1 - prog(c.t, c.tEnd - 0.28, c.tEnd);
  const fl = c.t < trigger + 0.25 ? 0.35 * (1 - (c.t - trigger) / 0.25) : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${lerp(0.55, 1, zt)})`, opacity: clamp(zt * 1.4)}}>
        {frameZero}
      </AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${lerp(1, 2.6, zt)})`, opacity: mix}}>
        {current}
      </AbsoluteFill>
      {fl > 0 ? <AbsoluteFill style={{background: "#fff", opacity: fl}} /> : null}
    </AbsoluteFill>
  );
};

const Bloc5: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  if (t < K.like - 0.6) return null;
  const cy0 = mapY(V, 0);
  const lineOp = win(t, K.like - 0.5, K.escut + 0.1, 0.3, 0.35);
  const ctaOp = win(t, K.like - 0.5, K.escut + 0.2, 0.3, 0.4);
  const shieldOp = win(t, K.escut - 0.3, c.tEnd, 0.3, 0.05);
  const c0: Cx = {...c, t: 0};
  return (
    <>
      {lineOp > 0 ? (
        <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
          <Glows />
          <path d={`M${PLOT.left},${cy0} L${PLOT.right},${cy0}`} stroke={C.violet} strokeWidth={9} strokeLinecap="round" filter={fx().bloom} opacity={lineOp} />
        </svg>
      ) : null}
      {ctaOp > 0 ? (
        <AbsoluteFill style={{opacity: ctaOp}}>
          <CtaHeartAndFollow c={c} likeTime={K.like} followTime={K.segueix} />
        </AbsoluteFill>
      ) : null}
      <Tag x={540} y={640} text="ESCUT INVISIBLE" color={C.cyan} size={46} op={win(t, K.escut + 0.3, K.orella, 0.3, 0.2)} scale={sp(c, K.escut + 0.3)} />
      {t < K.orella ? (
        <g opacity={shieldOp}>
          <Shield c={c} />
        </g>
      ) : (
        <LoopReveal c={c} trigger={K.orella} current={<Shield c={c} />} frameZero={<EarScene c={c0} />} />
      )}
    </>
  );
};

// ───────────────────────────── COMPONENT PRINCIPAL ─────────────────────────────
export const ReelInterferencia: React.FC<MathReelProps> = ({timestamps, voiceFile, showSubtitles, safeOverlay}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, undefined, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K), [K]);
  return (
    <ReelStage c={c} cues={cues} modeAt={modeAt} sfx={sfx} total={total} voiceFile={voiceFile} showSubtitles={showSubtitles} safeOverlay={safeOverlay}>
      <Bloc1 c={c} />
      <Bloc2 c={c} />
      <Bloc3 c={c} />
      <Formulae c={c} />
      <Bloc4 c={c} />
      <Bloc5 c={c} />
    </ReelStage>
  );
};
