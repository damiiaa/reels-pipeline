/**
 * Reel-ForquetaMicroones: per què una forqueta fa llamps al microones (i una cullera no).
 * Estètica v2: tot passa a la cuina (story) + zoom-through dins el microones (math neó).
 * Personatges: `avia` (hook + bucle) i `home` (fa totes les proves). Cabra explica (P13, P21). Bucle perfecte.
 */
import React, {useMemo} from "react";
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {Trail} from "@remotion/motion-blur";
import {evolvePath, getLength, getPointAtLength} from "@remotion/paths";
import type {MathReelProps} from "./lib/types";
import {
  useReel, C, MONO, W, H, clamp, lerp, prog, sp, win, easeOutCubic, easeInCubic, easeInOutCubic, mixHex, reactPulse, noise1,
  Glows, fx, Character, CabraExplica, Prop, PROPS, StoryScene, MathScene, Captions, BigStatement, Flash, ReelStageV2, STORY_FONT,
  type Ctx, type Sfx, type ExprKey, type Expression, type CharacterKind, type BodyState,
} from "./lib/reelKit";
import {FORK_OUTLINE, SPOON_OUTLINE, FORK_TINES_X, FORK_TIP_Y, MW, boltPath} from "./lib/v2/props";

// ───────────── claus temporals (paraules reals de timestamps.json) ─────────────
const KEY_SPEC = {
  fiquis: ["fiquis", 1, 1.46], metall: ["metall", 1.5, 1.88], cullera: ["cullera", 4, 4.74], res: ["res", 5, 5.58],
  forqueta: ["forqueta", 7, 7.36], tempesta: ["tempesta", 8, 8.48], llamps: ["llamps", 9, 9.16], especial: ["especial", 10.5, 10.9],
  ido: ["ido", 12, 12.48], puntes: ["puntes", 13.5, 13.8], foc: ["foc", 15.5, 15.78], forn: ["forn", 17, 17.1],
  llanca: ["llanca", 17.8, 18.06], electro: ["electromagnetiques", 18.5, 18.98], empenyer: ["empenyer", 22.3, 22.54],
  carregues: ["carregues", 22.8, 22.92], molecules: ["molecules", 25.4, 25.58], immuten: ["immuten", 28.7, 28.9],
  aigua: ["aigua", 29.6, 29.92], tot: ["tot", 31.6, 31.74], menjam: ["menjam", 32.1, 32.26], especial2: ["especial", 33.5, 33.8],
  positiu: ["positiu", 36.5, 36.7], negatiu: ["negatiu", 37.5, 37.7], imant: ["imant", 38.6, 38.74], ona: ["ona", 39.6, 39.78],
  amunt: ["amunt", 41.8, 41.94], avall: ["avall", 42.3, 42.44], milions: ["milions", 42.7, 42.86], segon: ["segon", 44, 44.22],
  ball: ["ball", 45.2, 45.32], freguin: ["freguin", 46.9, 47.04], xoquin: ["xoquin", 47.8, 47.9], friccio: ["friccio", 49.3, 49.46],
  menjar: ["menjar", 50.7, 50.88], aigua3: ["aigua", 51.8, 51.94], encalenteix: ["encalenteix", 52.5, 52.64],
  metalls: ["metalls", 55, 55.12], electrons: ["electrons", 56.5, 56.62], xoca: ["xoca", 58.1, 58.25], cop: ["cop", 59.4, 59.48],
  cullera2: ["cullera", 60.3, 60.46], llisquen: ["llisquen", 61, 61.16], pues: ["pues", 63.3, 63.44],
  amunteguen: ["amunteguen", 64.7, 64.8], tantissim: ["tantissim", 65.5, 65.6], puntes2: ["puntes", 66.3, 66.38],
  botant: ["botant", 67.2, 67.28], esquincant: ["esquincant", 68.1, 68.24], plasma: ["plasma", 70.1, 70.24],
  llamp: ["llamp", 71.7, 71.84], oblides: ["oblides", 73.7, 73.84],
} as const;
const KEYWORDS = new Set(["metall", "cullera", "forqueta", "llamps", "puntes", "foc", "electromagnètiques", "càrregues", "aigua",
  "imant", "positiu", "negatiu", "milions", "fricció", "metalls", "electrons", "llisa", "pues", "plasma", "llamp", "oblides"]);
type Keys = Record<keyof typeof KEY_SPEC & string, number>;
type Cx = Ctx<Keys>;

/** Inici de cada pla (s) = inici de la primera paraula − 0,05 (mateix tall que validate:alignment). */
const P = {p1: 0, p2: 2.87, p3: 6.07, p4: 9.61, p5: 12.43, p6: 14.53, p7: 18.01, p8: 21.71, p9: 24.59, p10: 29.29, p11: 31.39,
  p12: 32.65, p13: 35.17, p14: 39.25, p15: 42.81, p16: 44.79, p17: 48.89, p18: 51.27, p19: 53.39, p20: 55.35, p21: 59.81,
  p22: 62.93, p23: 66.79, p24: 71.27, end: 80} as const;

// SFX rics (banc sfx/soft + zap/ding, ducking automàtic sota la veu a ReelStageV2).
const buildSfx = (K: Keys): Sfx[] => [
  // Bloc 1: hook (microones + cullera + tempesta de llamps)
  {file: "zap", at: 0.1, vol: 0.75, rate: 1.05},
  {file: "whoosh", at: K.fiquis, vol: 0.7},
  {file: "impact", at: K.metall, vol: 0.95},
  {file: "zap", at: K.metall + 0.08, vol: 0.7, rate: 0.9},
  {file: "pop", at: K.cullera, vol: 0.8},
  {file: "ding", at: K.res, vol: 0.85},
  {file: "swipe", at: P.p3, vol: 0.75},
  {file: "pop", at: K.forqueta, vol: 0.75, rate: 1.1},
  {file: "whoosh", at: K.tempesta, vol: 0.85},
  {file: "zap", at: K.tempesta + 0.04, vol: 0.95, rate: 1.0},
  {file: "zap", at: K.tempesta + 0.38, vol: 0.8, rate: 1.25},
  {file: "impact", at: K.llamps, vol: 1.0},
  {file: "zap", at: K.llamps + 0.05, vol: 1.0, rate: 0.85},
  // Bloc 2: pregunta i puntes
  {file: "pop", at: P.p4 + 0.1, vol: 0.8},
  {file: "pop", at: K.especial, vol: 0.8, rate: 1.15},
  {file: "swipe", at: K.ido, vol: 0.7},
  {file: "pop", at: K.puntes, vol: 0.9},
  {file: "zap", at: K.puntes + 0.06, vol: 0.65, rate: 1.4},
  // Bloc 3: no és foc, són ones electromagnètiques
  {file: "alert", at: K.foc, vol: 0.65},
  {file: "swipe", at: K.forn, vol: 0.8},
  {file: "whoosh", at: P.p7 - 0.35, vol: 0.85, rate: 1.15},
  {file: "whoosh", at: K.electro, vol: 0.85, rate: 0.85},
  {file: "pop", at: K.empenyer, vol: 0.85},
  {file: "click", at: K.carregues, vol: 0.8},
  {file: "pop", at: K.molecules, vol: 0.75, rate: 1.1},
  {file: "click", at: K.immuten, vol: 0.85, rate: 0.8},
  // Bloc 4: l'aigua i el ball frenètic
  {file: "pop", at: K.aigua, vol: 0.9, rate: 1.05},
  {file: "pop", at: 31.45, vol: 0.65, rate: 0.95},
  {file: "swipe", at: K.tot, vol: 0.75},
  {file: "whoosh", at: P.p12 - 0.3, vol: 0.8, rate: 1.2},
  {file: "pop", at: K.especial2, vol: 0.9},
  {file: "pop", at: K.positiu, vol: 0.8, rate: 1.15},
  {file: "pop", at: K.negatiu, vol: 0.8, rate: 0.85},
  {file: "click", at: K.imant, vol: 0.9},
  {file: "whoosh", at: K.ona, vol: 0.7},
  {file: "pop", at: K.amunt, vol: 0.75, rate: 1.2},
  {file: "pop", at: K.avall, vol: 0.75, rate: 0.85},
  {file: "whoosh", at: K.milions, vol: 0.85, rate: 1.3},
  {file: "click", at: K.segon, vol: 0.85, rate: 1.2},
  {file: "whoosh", at: K.ball, vol: 0.75},
  {file: "click", at: K.freguin, vol: 0.75, rate: 1.1},
  {file: "pop", at: K.xoquin, vol: 0.85},
  {file: "pop", at: K.xoquin + 0.25, vol: 0.7, rate: 1.25},
  {file: "whoosh", at: K.friccio, vol: 0.75, rate: 0.9},
  {file: "ding", at: K.menjar, vol: 0.8, rate: 1.05},
  {file: "pop", at: K.aigua3, vol: 0.75},
  {file: "click", at: K.encalenteix, vol: 0.85, rate: 0.75},
  // Bloc 5: els metalls, cullera vs forqueta
  {file: "whoosh", at: K.metalls, vol: 0.85},
  {file: "whoosh", at: P.p20 - 0.35, vol: 0.8, rate: 1.2},
  {file: "zap", at: K.electrons, vol: 0.65, rate: 1.35},
  {file: "whoosh", at: K.xoca, vol: 0.85, rate: 1.2},
  {file: "impact", at: K.cop, vol: 0.95},
  {file: "swipe", at: K.llisquen, vol: 0.8, rate: 0.9},
  {file: "click", at: K.pues, vol: 0.8},
  {file: "zap", at: K.amunteguen, vol: 0.75, rate: 1.3},
  {file: "pop", at: K.tantissim, vol: 0.9},
  {file: "zap", at: K.tantissim + 0.08, vol: 0.85, rate: 1.1},
  {file: "zap", at: K.puntes2, vol: 0.9, rate: 1.2},
  // Bloc 6: plasma roent + bucle
  {file: "whoosh", at: K.botant, vol: 0.85},
  {file: "zap", at: K.botant + 0.04, vol: 0.95, rate: 1.05},
  {file: "zap", at: K.esquincant, vol: 0.95, rate: 0.9},
  {file: "impact", at: K.plasma, vol: 1.0},
  {file: "zap", at: K.plasma + 0.05, vol: 1.0, rate: 0.8},
  {file: "zap", at: K.plasma + 0.45, vol: 0.8, rate: 1.15},
  {file: "zap", at: K.llamp, vol: 0.85, rate: 0.95},
  {file: "whoosh", at: K.oblides, vol: 0.8, rate: 0.85},
];

// ───────────── helpers ─────────────
type Pt = {x: number; y: number};
const COUNTER = 1250; // superfície del taulell de la cuina (props hi recolzen)
const E = (...a: Array<[number, Expression]>): ExprKey[] => a.map(([at, e]) => ({at, e}));
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const RED = "#FF3B5C";
const WATER = "#3E9BFF";

const Live: React.FC<{c: Cx; children: (cc: Cx) => React.ReactNode}> = ({c, children}) => {
  const f = useCurrentFrame();
  return <>{children({...c, frame: f, t: f / c.fps})}</>;
};
const Streak: React.FC<{c: Cx; lag?: number; layers?: number; op?: number; children: (cc: Cx) => React.ReactNode}> = ({c, lag = 1.2, layers = 5, op = 0.4, children}) => (
  <Trail lagInFrames={lag} layers={layers} trailOpacity={op}><Live c={c}>{children}</Live></Trail>
);

/** Taulell de cuina dibuixat amb els personatges (així els props no "suren" amb el zoom de càmera). */
const Counter: React.FC = () => (
  <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
    <rect x={-700} y={COUNTER} width={W + 1400} height={56} fill="#3B3F46" stroke="#2A1A12" strokeWidth={5} />
    <rect x={-700} y={COUNTER + 56} width={W + 1400} height={900} fill="#6B4A33" />
    {Array.from({length: 8}, (_, i) => <rect key={i} x={-560 + i * 300} y={COUNTER + 100} width={260} height={600} rx={12} fill="#7A573D" stroke="#2A1A12" strokeWidth={4} />)}
    {Array.from({length: 8}, (_, i) => <rect key={`h${i}`} x={-450 + i * 300} y={COUNTER + 150} width={40} height={14} rx={7} fill="#C9B37E" />)}
  </svg>
);

/** Insígnia circular amb la cara de `home` (es veu a les escenes de física). */
const Badge: React.FC<{c: Cx; x?: number; y?: number; kind?: CharacterKind; expr: ExprKey[]; state?: BodyState; r?: number; ring?: string; from: number; until?: number}> = ({
  c, x = 120, y = 1700, kind = "home", expr, state = "idle", r = 84, ring = C.cyan, from, until = Infinity,
}) => {
  const e = clamp(sp(c, from)) * win(c.t, from, until, 0, 0.2);
  if (e <= 0.01) return null;
  return (
    <div style={{position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", overflow: "hidden", boxSizing: "border-box",
      border: `6px solid ${ring}`, background: "#10192B", transform: `scale(${e})`, boxShadow: `0 0 30px ${ring}AA`}}>
      <div style={{position: "absolute", left: -(x - r + 6), top: -(y - r + 6), width: W, height: H}}>
        <Character c={c} kind={kind} framing="face" x={x} y={y} scale={(r / 84) * 0.68} expr={expr} state={state} />
      </div>
    </div>
  );
};
const Chip: React.FC<{c: Cx; at: number; until?: number; x: number; y: number; text: string; color: string; size?: number}> = ({c, at: a, until = Infinity, x, y, text, color, size = 48}) => {
  const e = clamp(sp(c, a)) * win(c.t, a, until, 0, 0.2);
  if (e <= 0.01) return null;
  return (
    <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * e})`, opacity: e, padding: "10px 26px", borderRadius: 18,
      background: "rgba(0,0,0,0.72)", border: `3px solid ${color}`, color, fontFamily: MONO, fontWeight: 800, fontSize: size, whiteSpace: "nowrap", boxShadow: `0 0 24px ${color}66`}}>{text}</div>
  );
};
/** Targeta gran estil cartoon (PER QUÈ?, I ELS METALLS?, NO METALL…). */
const Card: React.FC<{c: Cx; at: number; until?: number; x: number; y: number; text: string; bg?: string; color?: string; size?: number; rot?: number}> = ({
  c, at: a, until = Infinity, x, y, text, bg = "#FFFFFF", color = "#1C130E", size = 92, rot = -4,
}) => {
  const e = clamp(sp(c, a)) * win(c.t, a, until, 0, 0.2);
  if (e <= 0.01) return null;
  const s = clamp(sp(c, a));
  return (
    <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.4 + 0.6 * s + 0.06 * reactPulse(c.t, [a], 0.5)})`, opacity: e,
      padding: "18px 40px", borderRadius: 34, background: bg, border: "7px solid #2A1A12", boxShadow: "0 14px 0 #2A1A12, 0 20px 40px rgba(0,0,0,0.35)",
      fontFamily: STORY_FONT, fontWeight: 900, fontSize: size, color, whiteSpace: "nowrap", letterSpacing: -1}}>{text}</div>
  );
};
const Burst: React.FC<{t: number; at: number; x: number; y: number; color?: string; r?: number}> = ({t, at: a, x, y, color = "#FFE066", r = 200}) => {
  const k = prog(t, a, a + 0.5, easeOutCubic); const o = win(t, a, a + 0.6, 0.03, 0.3);
  if (o <= 0) return null;
  return (
    <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
      {Array.from({length: 14}, (_, i) => {
        const an = (i / 14) * Math.PI * 2; const r0 = r + k * 60; const r1 = r0 + 70 + k * 120;
        return <line key={i} x1={x + Math.cos(an) * r0} y1={y + Math.sin(an) * r0} x2={x + Math.cos(an) * r1} y2={y + Math.sin(an) * r1} stroke={color} strokeWidth={10} strokeLinecap="round" opacity={o} />;
      })}
    </svg>
  );
};

/** Coberts dins del microones (coordenades del plat). */
const ForkIn: React.FC<{c: Cx; glow?: number; sparks?: boolean; from?: number}> = ({c, glow = 0, sparks, from = -1}) => {
  const e = from > 0 ? clamp(sp(c, from)) : 1;
  if (e <= 0.01) return null;
  const F = PROPS.forqueta;
  return <g transform={`translate(-150 0) rotate(90) scale(${0.42 * e})`}><F t={c.t} value={glow} variant={sparks ? "sparks" : undefined} color="#C9D1DA" ow={14} /></g>;
};
const SpoonIn: React.FC<{c: Cx; from?: number; glow?: number}> = ({c, from = -1, glow = 0}) => {
  const e = from > 0 ? clamp(sp(c, from)) : 1;
  if (e <= 0.01) return null;
  const Sp = PROPS.cullera;
  return <g transform={`translate(-150 0) rotate(90) scale(${0.42 * e})`}><Sp t={c.t} value={glow} color="#C9D1DA" ow={14} /></g>;
};
const BreadIn: React.FC = () => (
  <g>
    {[-90, 0, 90].map((x, i) => <rect key={i} x={x - 45} y={-50 - (i % 2) * 8} width={90} height={60} rx={18} fill="#E3B26A" stroke="#2A1A12" strokeWidth={6} />)}
  </g>
);
const FireIn: React.FC<{c: Cx; opacity?: number}> = ({c, opacity = 1}) => {
  if (opacity <= 0.01) return null;
  const F = PROPS.fire;
  return <g opacity={opacity} transform="translate(0 18) scale(0.62)"><F t={c.t} value={1} color="#FF5A2A" ow={10} /></g>;
};
/** Centre de la finestra del microones en pantalla (per fer zoom-through). */
const mwWindow = (x: number, y: number, s: number): Pt => ({x: x + (MW.winX + MW.winW / 2) * s, y: y + (MW.winY + MW.winH / 2) * s});

// ───────────── molècula d'aigua (O vermell, H blancs) ─────────────
const H2O: React.FC<{x: number; y: number; s?: number; rot?: number; glow?: string; charges?: number; o?: number}> = ({x, y, s = 1, rot = 0, glow, charges = 0, o = 1}) => {
  const hx = 213.5; const hy = 165.3;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      {glow ? <circle cx={0} cy={60} r={330} fill={glow} opacity={0.18} /> : null}
      <line x1={0} y1={0} x2={-hx} y2={hy} stroke="#E5E7EB" strokeWidth={34} strokeLinecap="round" />
      <line x1={0} y1={0} x2={hx} y2={hy} stroke="#E5E7EB" strokeWidth={34} strokeLinecap="round" />
      <circle cx={-hx} cy={hy} r={95} fill="#F4F7FA" stroke="#2A1A12" strokeWidth={8} />
      <circle cx={hx} cy={hy} r={95} fill="#F4F7FA" stroke="#2A1A12" strokeWidth={8} />
      <circle cx={0} cy={0} r={150} fill={RED} stroke="#2A1A12" strokeWidth={8} />
      <ellipse cx={-50} cy={-55} rx={40} ry={26} fill="#FFFFFF" opacity={0.45} />
      {charges > 0 ? (
        <g opacity={charges}>
          <text x={0} y={30} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={110} fill={C.cyan} stroke="#07090E" strokeWidth={6}>δ−</text>
          <text x={-hx} y={hy + 36} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={90} fill={C.amber} stroke="#07090E" strokeWidth={5}>δ+</text>
          <text x={hx} y={hy + 36} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={90} fill={C.amber} stroke="#07090E" strokeWidth={5}>δ+</text>
        </g>
      ) : null}
    </g>
  );
};
const MX = 540; const MY = 900; // centre de la molècula gran

/** Ona sinusoïdal horitzontal (camp elèctric) entre x0 i x1. */
const wavePath = (t: number, y: number, amp: number, x0 = 60, x1 = 1020, k = 0.018, w = 7, ph = 0) =>
  Array.from({length: 97}, (_, i) => { const x = x0 + ((x1 - x0) * i) / 96; return `${i ? "L" : "M"}${x.toFixed(1)} ${(y + amp * Math.sin(k * x - w * t + ph)).toFixed(1)}`; }).join(" ");

// ═════════════════ BLOC 1 · HOOK (cuina) ═════════════════
const P1: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p1} to={P.p2} backdrop="kitchen" zoom={[1.22, 1.02]} punch={[K.metall]} enter="cut" exit="cut">
      <Character c={c} kind="avia" framing="bust" x={290} y={830} scale={1.15} state="point" speaking lookAt={{x: 1000, y: 700}} expr={E([0, "smug"], [K.metall, "determined"])} reacts={[K.metall]} />
      <Counter />
      <Prop c={c} kind="microones" x={740} y={COUNTER} scale={0.62} value={0.9} variant="plasma" label="0:30">
        <ForkIn c={c} glow={1} sparks />
      </Prop>
      <Card c={c} at={K.metall} x={740} y={720} text="NO METALL ✕" bg={RED} color="#FFFFFF" size={78} rot={-7} />
    </StoryScene>
  );
};
const Kitchen23: React.FC<{c: Cx; from: number; to: number; spoon?: boolean; fork?: number; storm?: number; behind?: React.ReactNode; children?: React.ReactNode; enter?: "cut" | "whip"}> = ({c, from, to, spoon, fork, storm, behind, children, enter = "cut"}) => {
  const {t} = c;
  const on = storm !== undefined && t >= storm;
  const shake = on ? Math.sin(t * 70) * 10 : 0;
  return (
    <StoryScene c={c} from={from} to={to} backdrop="kitchen" mood={on ? "tense" : "day"} enter={enter} exit="cut"
      cam={[{at: from, x: 540, y: 1050, z: 1.0}, {at: to, x: 640, y: 1020, z: 1.18}]} punch={storm !== undefined ? [storm, c.K.llamps] : [c.K.res]}>
      {behind}
      <Counter />
      <div style={{position: "absolute", inset: 0, transform: `translateX(${shake}px)`}}>
        <Prop c={c} kind="microones" x={700} y={COUNTER} scale={0.72} value={1} color={spoon ? "#FFE9A8" : "#FFE9A8"} variant={on ? "plasma" : undefined} label={on ? "ERR" : "0:30"}>
          {spoon ? <SpoonIn c={c} from={c.K.cullera} /> : null}
          {fork !== undefined ? <ForkIn c={c} from={fork} glow={on ? 1 : 0} sparks={on} /> : null}
        </Prop>
      </div>
      {children}
    </StoryScene>
  );
};
const P2: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <Kitchen23 c={c} from={P.p2} to={P.p3} spoon behind={
      <Character c={c} kind="home" framing="bust" x={250} y={830} scale={1.15} state={c.t < K.res ? "point" : "shrug"} speaking lookAt={{x: 700, y: 1050}}
        expr={E([P.p2, "neutral"], [K.cullera, "skeptical"], [K.res, "smug"])} />
    }>
      <Card c={c} at={K.res} x={700} y={700} text="✓ RES" bg="#3FA66B" color="#FFFFFF" size={84} rot={4} />
    </Kitchen23>
  );
};
const P3: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const mw = mwWindow(700, COUNTER, 0.72);
  return (
    <>
      <Kitchen23 c={c} from={P.p3} to={P.p4} fork={K.forqueta - 0.1} storm={K.tempesta} enter="whip" behind={
        <Character c={c} kind="home" framing="bust" x={t < K.tempesta ? 250 : 205} y={830} scale={1.15} state={t < K.tempesta ? "point" : "panic"} speaking
          lookAt={{x: 700, y: 1050}} expr={E([P.p3, "mischief"], [K.forqueta, "smug"], [K.tempesta, "shocked"], [K.llamps, "scared"])} reacts={[K.tempesta, K.llamps]} />
      }>
        <Burst t={t} at={K.llamps} x={mw.x} y={mw.y} color="#E2D2FF" r={240} />
      </Kitchen23>
      <Flash c={c} at={K.tempesta} dur={0.2} color="#E2D2FF" max={0.6} />
      <Flash c={c} at={K.llamps} dur={0.3} max={0.75} />
    </>
  );
};

// ═════════════════ BLOC 2 · LA PREGUNTA ═════════════════
const P4: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const spot = 0.5 + 0.5 * Math.sin(t * 3);
  return (
    <StoryScene c={c} from={P.p4} to={P.p5} backdrop="kitchen" zoom={[1, 1.12]} punch={[K.especial]} enter="cut" exit="cut">
      <Character c={c} kind="home" framing="bust" x={310} y={845} scale={1.28} state="think" speaking lookAt={{x: 800, y: 900}}
        expr={E([P.p4, "thinking"], [10.6, "confused"], [K.especial, "mischief"])} />
      <Counter />
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <circle cx={800} cy={1000} r={300 + 20 * spot} fill="#FFF3B0" opacity={0.35} />
      </svg>
      <Prop c={c} kind="forqueta" x={800} y={1380} scale={0.95} rotate={12} value={prog(t, K.especial, K.especial + 0.5)} from={P.p4 + 0.15} />
      <Card c={c} at={P.p4 + 0.1} x={560} y={600} text="PER QUÈ?" bg="#F5C542" size={110} rot={-5} />
    </StoryScene>
  );
};
const FX = 540; const FY = 1500; const FS = 1.2; // transformació de forqueta/cullera neó
const tipScreen = (i: number): Pt => ({x: FX + FS * FORK_TINES_X[i], y: FY + FS * FORK_TIP_Y});
const P5: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const draw = prog(t, P.p5, P.p5 + 0.7, easeOutCubic);
  const lit = clamp(sp(c, K.puntes));
  return (
    <MathScene c={c} from={P.p5} to={P.p6} punch={[K.puntes]} enter="cut" exit="cut">
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <Glows idPrefix="p5" />
        <g transform={`translate(330 ${FY}) scale(${FS * 0.95})`}>
          <path d={FORK_OUTLINE} fill="none" stroke={C.cyan} strokeWidth={6} filter={fx("p5").glow} {...evolvePath(draw, FORK_OUTLINE)} />
        </g>
        <g transform={`translate(790 ${FY}) scale(${FS * 0.95})`}>
          <path d={SPOON_OUTLINE} fill="none" stroke={mixHex(C.cyan, "#4B5563", lit)} strokeWidth={6} filter={fx("p5").glow} {...evolvePath(draw, SPOON_OUTLINE)} />
        </g>
        {FORK_TINES_X.map((x, i) => {
          const px = 330 + FS * 0.95 * x; const py = FY + FS * 0.95 * FORK_TIP_Y;
          const ring = ((t - K.puntes - i * 0.08) % 0.8) / 0.8;
          return lit > 0.01 ? (
            <g key={i}>
              <circle cx={px} cy={py} r={18 * lit} fill={C.amber} filter={fx("p5").bloom} />
              {t > K.puntes ? <circle cx={px} cy={py} r={20 + 70 * ring} fill="none" stroke={C.amber} strokeWidth={5} opacity={1 - ring} /> : null}
            </g>
          ) : null;
        })}
      </svg>
      <Chip c={c} at={K.puntes} x={330} y={1580} text="PUNTES" color={C.amber} size={52} />
      <Chip c={c} at={K.puntes + 0.2} x={790} y={1580} text="LLISA" color={C.gray} size={52} />
    </MathScene>
  );
};

// ═════════════════ BLOC 3 · NO ÉS FOC: SÓN ONES ═════════════════
const P6: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const mwX = 720; const mwS = 0.72;
  const win0 = mwWindow(mwX, COUNTER, mwS);
  const fireFade = 1 - prog(t, P.p7 - 0.65, P.p7 - 0.35);
  const xk = clamp(sp(c, K.foc));
  const X1 = `M${win0.x - 135} ${win0.y - 115} L${win0.x + 135} ${win0.y + 115}`;
  const X2 = `M${win0.x + 135} ${win0.y - 115} L${win0.x - 135} ${win0.y + 115}`;
  return (
    <StoryScene c={c} from={P.p6} to={P.p7} backdrop="kitchen" enter="cut" exit="cut"
      cam={[{at: P.p6, x: 540, y: 1050, z: 1}, {at: K.forn, x: 600, y: 1050, z: 1.05}, {at: P.p7 - 0.45, x: 660, y: 1065, z: 1.15}, {at: P.p7, x: win0.x, y: win0.y, z: 4.2}]}>
      <Character c={c} kind="home" framing="bust" x={250} y={830} scale={1.15} state={t < K.forn ? "point" : "speak"} speaking lookAt={win0}
        expr={E([P.p6, "smug"], [K.foc, "skeptical"], [K.forn, "neutral"], [17.5, "mischief"])} turn={0.35} />
      <Counter />
      <Prop c={c} kind="microones" x={mwX} y={COUNTER} scale={mwS} value={0.55 + 0.45 * prog(t, P.p7 - 0.6, P.p7 - 0.2)} color={fireFade > 0.1 ? "#FFB36B" : "#FFE9A8"}>
        <FireIn c={c} opacity={fireFade} />
      </Prop>
      <svg width={W} height={H} style={{position: "absolute", inset: 0, opacity: fireFade}}>
        <path d={X1} stroke={RED} strokeWidth={30} strokeLinecap="round" fill="none" {...evolvePath(xk, X1)} />
        <path d={X2} stroke={RED} strokeWidth={30} strokeLinecap="round" fill="none" {...evolvePath(clamp(sp(c, K.foc + 0.12)), X2)} />
      </svg>
    </StoryScene>
  );
};
const CAV = {x0: 120, x1: 960, y0: 620, y1: 1500};
const Cavity: React.FC<{c: Cx; glowK?: number}> = ({glowK = 0}) => (
  <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
    <Glows idPrefix="cv" />
    <rect x={CAV.x0} y={CAV.y0} width={CAV.x1 - CAV.x0} height={CAV.y1 - CAV.y0} rx={30} fill={`rgba(139,92,246,${0.04 + 0.06 * glowK})`} stroke={C.violet} strokeWidth={6} filter={fx("cv").glow} />
    <rect x={50} y={980} width={110} height={170} rx={16} fill="#111827" stroke={C.amber} strokeWidth={6} />
    <text x={105} y={1185} textAnchor="middle" fontFamily={MONO} fontSize={26} fontWeight={800} fill={C.amber}>MAGNETRÓ</text>
  </svg>
);
const P7: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const k = prog(t, K.llanca, K.llanca + 1.2, easeOutCubic);
  return (
    <MathScene c={c} from={P.p7} to={P.p8} enter="zoom" exit="cut">
      <Cavity c={c} glowK={k} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        {[820, 1060, 1300].map((y, i) => {
          const d = wavePath(t, y, 70, 160, 960, 0.02, 7, i * 1.3);
          return <path key={i} d={d} fill="none" stroke={C.violet} strokeWidth={8} strokeLinecap="round" filter={fx("cv").glow} opacity={0.9} {...evolvePath(clamp(k * 1.1 - i * 0.05), d)} />;
        })}
      </svg>
      <Chip c={c} at={K.electro} x={540} y={540} text="ONES ELECTROMAGNÈTIQUES" color={C.violet} size={46} />
      <Chip c={c} at={19.8} x={760} y={1580} text="invisibles 👁̸" color={C.gray} size={42} />
      <Badge c={c} from={P.p7 + 0.2} expr={E([P.p7, "surprised"], [19.8, "thinking"])} />
    </MathScene>
  );
};
const P8: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const push = clamp(sp(c, K.empenyer - 0.2));
  const xs = [220, 340, 460, 580, 700, 820];
  return (
    <MathScene c={c} from={P.p8} to={P.p9} punch={[K.empenyer]} enter="cut" exit="cut">
      <Cavity c={c} glowK={1} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <path d={wavePath(t, 1060, 90, 160, 960, 0.02, 7)} fill="none" stroke={C.violet} strokeWidth={6} opacity={0.55} filter={fx("cv").glow} />
        {xs.map((x, i) => {
          const pos = i % 2 === 0;
          const f = Math.sin(0.02 * x - 7 * t);
          const dy = (pos ? -1 : 1) * 130 * f * push;
          const col = pos ? C.amber : C.cyan;
          return (
            <g key={i}>
              <line x1={x} y1={1060 + dy} x2={x} y2={1060 + dy + (pos ? -1 : 1) * 70 * f * push} stroke={col} strokeWidth={6} opacity={0.7} />
              <circle cx={x} cy={1060 + dy} r={42} fill="#0B1220" stroke={col} strokeWidth={7} filter={fx("cv").glow} />
              <text x={x} y={1060 + dy + 20} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={60} fill={col}>{pos ? "+" : "−"}</text>
            </g>
          );
        })}
      </svg>
      <Chip c={c} at={K.carregues} x={540} y={1580} text="EMPENYEN CÀRREGUES" color={C.amber} size={46} />
      <Badge c={c} from={P.p8} expr={E([P.p8, "surprised"], [K.carregues, "thinking"])} />
    </MathScene>
  );
};
const P9: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const pos = Array.from({length: 12}, (_, i) => ({x: 270 + (i % 3) * 270, y: 760 + Math.floor(i / 3) * 210}));
  return (
    <MathScene c={c} from={P.p9} to={P.p10} punch={[K.immuten]} enter="cut" exit="cut">
      <Cavity c={c} glowK={0.6} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <path d={wavePath(t, 1080, 380, 160, 960, 0.012, 6)} fill="none" stroke={C.violet} strokeWidth={6} opacity={0.4} />
        {pos.map((p, i) => {
          const e = clamp(sp(c, K.molecules - 0.3 + i * 0.04));
          return (
            <g key={i} transform={`translate(${p.x} ${p.y + Math.sin(t * 2 + i) * 3}) scale(${e})`}>
              <circle r={62} fill="#111827" stroke="#9CA3AF" strokeWidth={6} />
              <text x={-20} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={44} fill={C.amber}>+</text>
              <text x={22} y={14} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={44} fill={C.cyan}>−</text>
            </g>
          );
        })}
      </svg>
      <Chip c={c} at={26.9} x={540} y={540} text="CÀRREGUES REPARTIDES" color={C.gray} size={44} />
      <Card c={c} at={K.immuten} x={540} y={1580} text="NI SE MOUEN 😐" bg="#1F2937" color="#FFFFFF" size={70} rot={-3} />
      <Badge c={c} from={P.p9} expr={E([P.p9, "neutral"], [K.immuten, "skeptical"])} />
    </MathScene>
  );
};

// ═════════════════ BLOC 4 · L'AIGUA ═════════════════
const P10: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p10} to={P.p11} backdrop="kitchen" zoom={[1.05, 1.2]} punch={[K.aigua]} enter="cut" exit="cut">
      <Character c={c} kind="home" framing="bust" x={300} y={840} scale={1.25} state="point" speaking lookAt={{x: 770, y: 900}}
        expr={E([P.p10, "neutral"], [K.aigua, "surprised"], [30.6, "smug"])} />
      <Counter />
      <Prop c={c} kind="glass" x={770} y={COUNTER + 40} scale={1.45} value={0.75} color={WATER} from={P.p10 + 0.05} />
    </StoryScene>
  );
};
const Drop: React.FC<{c: Cx; at: number; x: number; y: number}> = ({c, at: a, x, y}) => {
  const e = clamp(sp(c, a));
  if (e <= 0.01) return null;
  return (
    <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
      <path transform={`translate(${x} ${y - 30 * e}) scale(${e})`} d="M0 -70 C 30 -30 50 0 50 25 A 50 50 0 0 1 -50 25 C -50 0 -30 -30 0 -70 Z" fill={WATER} stroke="#2A1A12" strokeWidth={6} />
    </svg>
  );
};
const P11: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  const glass = {x: 900, y: COUNTER};
  return (
    <StoryScene c={c} from={P.p11} to={P.p12} backdrop="kitchen" enter="cut" exit="cut"
      cam={[{at: P.p11, x: 540, y: 1050, z: 1}, {at: P.p12 - 0.35, x: 600, y: 1050, z: 1.05}, {at: P.p12, x: glass.x, y: glass.y - 200, z: 4}]}>
      <Character c={c} kind="home" framing="bust" x={190} y={845} scale={1.1} state="point" speaking lookAt={{x: 700, y: 1100}} expr={E([P.p11, "happy"], [K.menjam, "proud"])} />
      <Counter />
      <Prop c={c} kind="pot" x={420} y={COUNTER} scale={0.34} value={1} from={31.45} />
      <Prop c={c} kind="coffee" x={680} y={COUNTER} scale={0.6} from={31.7} />
      <Prop c={c} kind="glass" x={glass.x} y={COUNTER} scale={0.7} value={0.75} color={WATER} from={K.tot} />
      <Drop c={c} at={31.6} x={420} y={950} />
      <Drop c={c} at={31.85} x={680} y={950} />
      <Drop c={c} at={K.tot + 0.1} x={900} y={900} />
    </StoryScene>
  );
};
const P12: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const e = clamp(sp(c, P.p12 + 0.05));
  const ARC = "M 433 1065 A 270 270 0 0 0 647 1065";
  const arcK = clamp(sp(c, K.especial2 - 0.1));
  return (
    <MathScene c={c} from={P.p12} to={P.p13} enter="zoom" exit="cut">
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <Glows idPrefix="p12" />
        <circle cx={MX} cy={MY + 80} r={lerp(900, 460, e)} fill={WATER} opacity={0.08} />
        <H2O x={MX} y={MY} s={0.4 + 0.6 * e} rot={Math.sin(t * 1.2) * 4} glow={WATER} />
        <path d={ARC} fill="none" stroke={C.amber} strokeWidth={8} strokeLinecap="round" filter={fx("p12").glow} {...evolvePath(arcK, ARC)} />
      </svg>
      <Chip c={c} at={K.especial2 + 0.1} x={MX} y={1230} text="104,5°" color={C.amber} size={46} />
      <Card c={c} at={K.especial2} x={MX} y={1480} text="FORMA DE V" bg={C.amber} color="#1C130E" size={84} rot={-3} />
      <Chip c={c} at={P.p12 + 0.2} x={MX} y={560} text="H₂O" color={WATER} size={60} />
      <Badge c={c} from={P.p12 + 0.3} expr={E([P.p12, "surprised"], [K.especial2, "thinking"])} />
    </MathScene>
  );
};
const P13: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const ch = clamp(sp(c, K.positiu - 0.2));
  const mag = clamp(sp(c, K.imant));
  return (
    <MathScene c={c} from={P.p13} to={P.p14} punch={[K.imant]} enter="cut" exit="cut">
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <H2O x={420} y={MY - 40} s={0.85} rot={Math.sin(t * 1.2) * 3} charges={ch} />
        {mag > 0.01 ? (
          <g transform={`translate(420 ${MY + 330}) scale(${mag})`}>
            <rect x={-240} y={-50} width={240} height={100} rx={14} fill={C.amber} stroke="#2A1A12" strokeWidth={6} />
            <rect x={0} y={-50} width={240} height={100} rx={14} fill={C.cyan} stroke="#2A1A12" strokeWidth={6} />
            <text x={-120} y={24} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={70} fill="#1C130E">+</text>
            <text x={120} y={24} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={70} fill="#1C130E">−</text>
          </g>
        ) : null}
      </svg>
      <Chip c={c} at={K.positiu} x={200} y={560} text="POL +" color={C.amber} size={50} />
      <Chip c={c} at={K.negatiu} x={560} y={560} text="POL −" color={C.cyan} size={50} />
      <Card c={c} at={K.imant} x={420} y={1440} text="UN PETIT IMANT 🧲" bg="#FFFFFF" size={64} rot={-3} />
      <CabraExplica c={c} from={P.p13 + 0.2} until={P.p14 - 0.05} side="right" style="cartoon" scale={0.78} y={1420} pointAt={{x: 420, y: MY}}
        gestures={[{at: P.p13 + 0.2, g: "explain"}, {at: K.positiu, g: "point"}, {at: K.imant, g: "thumbsUp"}]} />
    </MathScene>
  );
};
/** Angle de la molècula seguint l'ona (amunt/avall). */
const flipAngle = (t: number, t0: number, f0: number, f1: number, t1: number): number => {
  const tt = Math.max(0, t - t0);
  const fr = f0 + (f1 - f0) * clamp(tt / Math.max(0.1, t1 - t0));
  const phase = 2 * Math.PI * (f0 * tt + 0.5 * (fr - f0) * tt);
  return 90 * Math.tanh(3 * Math.sin(phase));
};
const P14: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const ang = flipAngle(t, K.ona, 0.7, 1.6, P.p15);
  const up = ang > 0;
  return (
    <MathScene c={c} from={P.p14} to={P.p15} enter="cut" exit="cut">
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <Glows idPrefix="p14" />
        <path d={wavePath(t, 1430, 80, 60, 1020, 0.015, 2 * Math.PI * 1.2)} fill="none" stroke={C.violet} strokeWidth={7} filter={fx("p14").glow} {...evolvePath(prog(t, K.ona - 0.2, K.ona + 0.5), wavePath(t, 1430, 80, 60, 1020, 0.015, 2 * Math.PI * 1.2))} />
        <g transform={`rotate(${-ang + 180 * 0} ${MX} ${MY + 40})`}><H2O x={MX} y={MY - 40} s={0.7} charges={1} /></g>
        <path d={up ? "M960 1050 L960 780 M920 830 L960 780 L1000 830" : "M960 780 L960 1050 M920 1000 L960 1050 L1000 1000"} stroke={up ? C.amber : C.cyan} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={t > K.ona ? 1 : 0} />
      </svg>
      <Chip c={c} at={K.amunt} until={K.avall} x={MX} y={560} text="⬆ AMUNT" color={C.amber} size={54} />
      <Chip c={c} at={K.avall} x={MX} y={560} text="⬇ AVALL" color={C.cyan} size={54} />
      <Badge c={c} from={P.p14} expr={E([P.p14, "surprised"], [K.amunt, "determined"])} />
    </MathScene>
  );
};
const fmtBig = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const P15: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const n = 2450000000 * Math.pow(prog(t, K.milions, K.segon + 0.3, easeOutCubic), 3);
  return (
    <MathScene c={c} from={P.p15} to={P.p16} punch={[K.milions]} enter="cut" exit="cut">
      <Streak c={c} lag={1.5} layers={6} op={0.45}>
        {(cc) => (
          <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
            <g transform={`rotate(${(cc.t - P.p15) * 900} ${MX} ${MY + 40})`}><H2O x={MX} y={MY - 40} s={0.6} charges={1} glow={C.violet} /></g>
          </svg>
        )}
      </Streak>
      <div style={{position: "absolute", left: 0, width: W, top: 1300, textAlign: "center", opacity: clamp(sp(c, K.milions))}}>
        <div style={{fontFamily: MONO, fontSize: 96, fontWeight: 900, color: C.amber, textShadow: `0 0 30px ${C.amber}88`}}>{fmtBig(n)}</div>
        <div style={{fontFamily: MONO, fontSize: 46, fontWeight: 800, color: C.gray}}>girs per segon</div>
      </div>
      <Badge c={c} from={P.p15} expr={E([P.p15, "shocked"])} />
    </MathScene>
  );
};
const FIELD = Array.from({length: 30}, (_, i) => ({x: 150 + (i % 5) * 195 + (hash(i) - 0.5) * 60, y: 640 + Math.floor(i / 5) * 160 + (hash(i + 9) - 0.5) * 40}));
const MolField: React.FC<{c: Cx; heat: number; frenzy: number; collide?: readonly [number, number]}> = ({c, heat, frenzy, collide}) => {
  const {t} = c;
  const col = mixHex("#3E8BFF", RED, heat);
  const flashes: Pt[] = [];
  if (collide && t >= collide[0] && t < collide[1]) {
    const f = Math.floor(t * 12);
    for (let j = 0; j < 3; j++) { const h = hash(f * 3 + j); flashes.push({x: 150 + h * 780, y: 640 + hash(f * 7 + j) * 800}); }
  }
  return (
    <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
      <Glows idPrefix="mf" />
      {FIELD.map((p, i) => (
        <H2O key={i} x={p.x + noise1(t * 2.5 * frenzy + i, i) * 45 * frenzy} y={p.y + noise1(t * 2.5 * frenzy + i, i + 50) * 45 * frenzy}
          s={0.22} rot={noise1(t * 4 * frenzy + i * 3, i + 99) * 180 * frenzy} glow={col} />
      ))}
      {flashes.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={36} fill={C.amber} opacity={0.85} filter={fx("mf").bloom} />)}
    </svg>
  );
};
const P16: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  return (
    <MathScene c={c} from={P.p16} to={P.p17} punch={[K.xoquin]} enter="cut" exit="cut">
      <MolField c={c} heat={prog(t, K.freguin, P.p17, easeInOutCubic) * 0.4} frenzy={lerp(0.6, 1.6, prog(t, P.p16, K.freguin))} collide={[K.freguin - 0.2, P.p17]} />
      <Chip c={c} at={K.ball} x={540} y={540} text="BALL FRENÈTIC 💃" color={C.violet} size={50} />
      <Badge c={c} from={P.p16} expr={E([P.p16, "surprised"], [K.xoquin, "scared"])} />
    </MathScene>
  );
};
const Thermo: React.FC<{c: Cx; k: number; x?: number}> = ({k, x = 960}) => {
  const top = 700; const bot = 1360; const lvl = lerp(bot - 80, top + 20, k);
  return (
    <>
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <rect x={x - 32} y={top} width={64} height={bot - top} rx={32} fill="#111827" stroke="#F4F7FA" strokeWidth={6} />
        <rect x={x - 18} y={lvl} width={36} height={bot - lvl} rx={18} fill={mixHex("#3E8BFF", RED, k)} />
        <circle cx={x} cy={bot + 30} r={58} fill={mixHex("#3E8BFF", RED, k)} stroke="#F4F7FA" strokeWidth={6} />
      </svg>
      <div style={{position: "absolute", left: x - 120, width: 240, top: top - 90, textAlign: "center", fontFamily: MONO, fontSize: 56, fontWeight: 900, color: mixHex("#7CC8FF", RED, k)}}>{Math.round(lerp(20, 80, k))} °C</div>
    </>
  );
};
const P17: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const heat = lerp(0.4, 1, prog(t, P.p17, K.menjar + 0.3, easeInOutCubic));
  return (
    <MathScene c={c} from={P.p17} to={P.p18} punch={[K.menjar]} enter="cut" exit="cut">
      <div style={{position: "absolute", inset: 0, transform: "translateX(-60px)"}}>
        <MolField c={c} heat={heat} frenzy={1.6} collide={[P.p17, P.p18]} />
      </div>
      <Thermo c={c} k={prog(t, P.p17, K.menjar + 0.3, easeInOutCubic)} />
      <Card c={c} at={K.friccio} x={500} y={1580} text="FRICCIÓ = CALOR 🔥" bg={C.amber} size={66} rot={-3} />
      <Badge c={c} from={P.p17} expr={E([P.p17, "happy"], [K.menjar, "proud"])} />
    </MathScene>
  );
};
const P18: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p18} to={P.p19} backdrop="kitchen" zoom={[1, 1.1]} punch={[K.encalenteix]} enter="cut" exit="cut">
      <Character c={c} kind="home" framing="bust" x={260} y={830} scale={1.15} state="shrug" speaking lookAt={{x: 720, y: 1050}}
        expr={E([P.p18, "skeptical"], [K.aigua3, "confused"], [K.encalenteix, "sad"])} />
      <Counter />
      <Prop c={c} kind="microones" x={720} y={COUNTER} scale={0.7} value={1} label="2:00"><BreadIn /></Prop>
      <Chip c={c} at={P.p18 + 0.3} x={720} y={760} text="20 °C ❄" color="#7CC8FF" size={52} />
      <Card c={c} at={K.encalenteix} x={600} y={1560} text="0 AIGUA = 0 CALOR" bg="#FFFFFF" size={70} rot={-3} />
    </StoryScene>
  );
};

// ═════════════════ BLOC 5 · ELS METALLS ═════════════════
const P19: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const shine = 0.5 + 0.5 * Math.sin(t * 6);
  return (
    <StoryScene c={c} from={P.p19} to={P.p20} backdrop="kitchen" enter="cut" exit="cut"
      cam={[{at: P.p19, x: 540, y: 1000, z: 1.05}, {at: P.p20 - 0.4, x: 600, y: 1000, z: 1.15}, {at: P.p20, x: 760, y: 1000, z: 3.2}]}>
      <Character c={c} kind="home" framing="bust" x={280} y={835} scale={1.2} state="point" speaking lookAt={{x: 720, y: 900}}
        expr={E([P.p19, "thinking"], [K.metalls, "mischief"])} />
      <Counter />
      <Prop c={c} kind="cullera" x={620} y={COUNTER + 20} scale={0.6} rotate={-10} value={shine * 0.6} from={P.p19 + 0.05} />
      <Prop c={c} kind="forqueta" x={800} y={COUNTER + 20} scale={0.6} rotate={10} from={P.p19 + 0.15} />
      <Card c={c} at={K.metalls} x={560} y={600} text="I ELS METALLS?" bg="#C9D1DA" size={88} rot={-4} />
    </StoryScene>
  );
};
const BLOCK = {x0: 140, x1: 940, y0: 700, y1: 1300};
const P20: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const shove = clamp(sp(c, K.cop - 0.05));
  const front = prog(t, K.xoca - 0.6, K.xoca, easeInCubic);
  const ions = Array.from({length: 24}, (_, i) => ({x: BLOCK.x0 + 80 + (i % 6) * 128, y: BLOCK.y0 + 75 + Math.floor(i / 6) * 150}));
  return (
    <MathScene c={c} from={P.p20} to={P.p21} punch={[K.cop]} enter="zoom" exit="cut">
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <Glows idPrefix="p20" />
        <rect x={BLOCK.x0} y={BLOCK.y0} width={BLOCK.x1 - BLOCK.x0} height={BLOCK.y1 - BLOCK.y0} rx={24} fill="rgba(156,163,175,0.08)" stroke="#9CA3AF" strokeWidth={6} />
        {ions.map((p, i) => (
          <g key={i}><circle cx={p.x} cy={p.y} r={28} fill="#1F2937" stroke="#6B7280" strokeWidth={4} />
            <text x={p.x} y={p.y + 12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34} fill="#9CA3AF">+</text></g>
        ))}
        {front > 0 && t < K.cop + 0.6 ? <path d={wavePath(t, 1000, 120, 0, lerp(0, BLOCK.x0 + 60, front), 0.03, 10)} fill="none" stroke={C.violet} strokeWidth={9} filter={fx("p20").glow} /> : null}
      </svg>
      <Streak c={c} lag={1.4} layers={5} op={0.5}>
        {(cc) => (
          <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
            {Array.from({length: 36}, (_, i) => {
              const bx = BLOCK.x0 + 40 + hash(i) * (BLOCK.x1 - BLOCK.x0 - 80) + noise1(cc.t * 1.5 + i, i) * 40;
              const by = BLOCK.y0 + 40 + hash(i + 40) * (BLOCK.y1 - BLOCK.y0 - 80) + noise1(cc.t * 1.5 + i, i + 7) * 40;
              const tx = BLOCK.x1 - 40 - hash(i + 80) * 140;
              return <circle key={i} cx={lerp(bx, tx, shove)} cy={by} r={13} fill={C.cyan} filter={fx("p20").glow} />;
            })}
          </svg>
        )}
      </Streak>
      <Chip c={c} at={K.electrons} x={540} y={560} text="ELECTRONS LLIURES ⚡" color={C.cyan} size={46} />
      <Badge c={c} from={P.p20} expr={E([P.p20, "thinking"], [K.cop, "surprised"])} />
    </MathScene>
  );
};
const L_SPOON = getLength(SPOON_OUTLINE);
const L_FORK = getLength(FORK_OUTLINE);
const onPath = (d: string, s: number): Pt => { const p = getPointAtLength(d, s) ?? {x: 0, y: 0}; return {x: FX + FS * p.x, y: FY + FS * p.y}; };
const P21: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const draw = prog(t, P.p21, P.p21 + 0.7, easeOutCubic);
  return (
    <MathScene c={c} from={P.p21} to={P.p22} enter="cut" exit="cut">
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <Glows idPrefix="p21" />
        <g transform={`translate(${FX} ${FY}) scale(${FS})`}>
          <path d={SPOON_OUTLINE} fill="rgba(0,245,212,0.05)" stroke="#3FA66B" strokeWidth={6} filter={fx("p21").glow} {...evolvePath(draw, SPOON_OUTLINE)} />
        </g>
        {draw > 0.95 ? Array.from({length: 26}, (_, i) => {
          const p = onPath(SPOON_OUTLINE, ((i / 26 + (t - P.p21) * 0.05) % 1) * L_SPOON);
          return <circle key={i} cx={p.x} cy={p.y} r={13} fill={C.cyan} filter={fx("p21").glow} />;
        }) : null}
      </svg>
      <Chip c={c} at={K.llisquen} x={540} y={560} text="LLISA → TRANQUIL·LA ✓" color="#3FA66B" size={46} />
      <CabraExplica c={c} from={P.p21 + 0.2} until={P.p22 - 0.05} side="right" style="cartoon" scale={0.78} y={1420} pointAt={{x: FX, y: 900}}
        gestures={[{at: P.p21 + 0.2, g: "point"}, {at: K.llisquen, g: "explain"}]} />
    </MathScene>
  );
};
const P22: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const draw = prog(t, P.p22, P.p22 + 0.7, easeOutCubic);
  const tips = [0, 1, 2, 3].map(tipScreen);
  const hot = prog(t, K.amunteguen, K.puntes2, easeInOutCubic);
  return (
    <MathScene c={c} from={P.p22} to={P.p23} punch={[K.tantissim]} enter="cut" exit="cut">
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <Glows idPrefix="p22" />
        <g transform={`translate(${FX} ${FY}) scale(${FS})`}>
          <path d={FORK_OUTLINE} fill="rgba(255,59,92,0.04)" stroke={mixHex(C.cyan, RED, hot)} strokeWidth={6} filter={fx("p22").glow} {...evolvePath(draw, FORK_OUTLINE)} />
        </g>
        {tips.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={30 + 60 * hot + 8 * Math.sin(t * 30 + i) * hot} fill={RED} opacity={0.35 * hot} />
            <circle cx={p.x} cy={p.y} r={14 + 10 * hot} fill="#FFE1E6" opacity={hot} filter={fx("p22").bloom} />
          </g>
        ))}
        {draw > 0.95 ? Array.from({length: 44}, (_, i) => {
          const start = onPath(FORK_OUTLINE, (i / 44) * L_FORK);
          const tip = tips[i % 4];
          const k = clamp(sp(c, K.amunteguen - 0.3 + (i % 11) * 0.06));
          const j = 1 - k * 0.4;
          const x = lerp(start.x, tip.x + Math.sin(i * 2.1 + t * 25) * 22 * j, k);
          const y = lerp(start.y, tip.y + Math.cos(i * 1.7 + t * 25) * 22 * j, k);
          return <circle key={i} cx={x} cy={y} r={12} fill={C.cyan} filter={fx("p22").glow} />;
        }) : null}
      </svg>
      <Chip c={c} at={K.pues} x={540} y={1580} text="PUNTES = EMBUT DE CÀRREGA" color={RED} size={42} />
      <Card c={c} at={K.tantissim} x={540} y={1720} text="S'AMUNTEGUEN!" bg={RED} color="#FFFFFF" size={70} rot={-3} />
      <Badge c={c} x={120} y={1420} from={P.p22} expr={E([P.p22, "surprised"], [K.tantissim, "scared"], [K.puntes2, "shocked"])} />
    </MathScene>
  );
};

// ═════════════════ BLOC 6 · PLASMA + BUCLE ═════════════════
const Bolts: React.FC<{t: number; from: Pt; n: number; len: number; seed: number; o?: number}> = ({t, from, n, len, seed, o = 1}) => (
  <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
    {Array.from({length: n}, (_, i) => {
      const an = -Math.PI / 2 + (i - (n - 1) / 2) * 0.45 + Math.sin(Math.floor(t * 12) + i * 3 + seed) * 0.2;
      const d = boltPath(from.x, from.y, from.x + Math.cos(an) * len, from.y + Math.sin(an) * len, t, i + seed, 8, 60);
      return <path key={i} d={d} fill="none" stroke={i % 2 ? "#FFFFFF" : "#D9C2FF"} strokeWidth={i % 2 ? 8 : 16} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
    })}
  </svg>
);
const P23: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const mwX = 670; const mwS = 0.82;
  const win0 = mwWindow(mwX, COUNTER, mwS);
  const on = t >= K.botant;
  const shake = on ? Math.sin(t * 80) * 12 : 0;
  return (
    <>
      <StoryScene c={c} from={P.p23} to={P.p24} backdrop="kitchen" mood={on ? "tense" : "day"} zoom={[1, 1.15]} punch={[K.botant, K.esquincant, K.plasma]} enter="zoom" exit="cut">
        <Character c={c} kind="home" framing="bust" x={190} y={845} scale={1.08} state="panic" lookAt={win0} expr={E([P.p23, "scared"], [K.botant, "shocked"], [K.plasma, "scared"])} reacts={[K.botant, K.plasma]} />
        <Counter />
        <div style={{position: "absolute", inset: 0, transform: `translateX(${shake}px)`}}>
          <Prop c={c} kind="microones" x={mwX} y={COUNTER} scale={mwS} value={1} variant={on ? "plasma" : undefined} label={on ? "ERR" : "0:30"}>
            <ForkIn c={c} glow={1} sparks={on} />
          </Prop>
          {t >= K.plasma ? <Bolts t={t} from={win0} n={5} len={520} seed={4} o={0.9} /> : null}
        </div>
        <Burst t={t} at={K.plasma} x={win0.x} y={win0.y} color="#E2D2FF" r={260} />
      </StoryScene>
      <Flash c={c} at={K.botant} dur={0.2} color="#E2D2FF" max={0.55} />
      <Flash c={c} at={K.plasma} dur={0.35} max={0.8} />
      <BigStatement c={c} at={K.plasma} until={P.p24} lines={["PLASMA", "ROENT"]} accent="#C9A8FF" size={110} />
    </>
  );
};
const P24: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  return (
    <StoryScene c={c} from={P.p24} to={P.end} backdrop="kitchen" mood="tense" zoom={[1.05, 1.2]} punch={[K.llamp]} enter="cut" exit="cut">
      <Character c={c} kind="avia" framing="bust" x={290} y={830} scale={1.15} state={t < 72.3 ? "panic" : "point"} speaking lookAt={{x: 740, y: 1050}}
        expr={E([P.p24, "shocked"], [72.4, "skeptical"], [73.3, "mischief"])} />
      <Counter />
      <Prop c={c} kind="microones" x={740} y={COUNTER} scale={0.62} value={0.9} variant="plasma" label="ERR"><ForkIn c={c} glow={1} sparks /></Prop>
      <Prop c={c} kind="fire" x={740} y={COUNTER - 300} scale={0.35} value={0.6 + 0.4 * Math.abs(Math.sin(t * 3))} />
    </StoryScene>
  );
};

export const ReelForquetaMicroones: React.FC<MathReelProps> = ({timestamps, voiceFile, showSubtitles = true, sfxGain = 1.65}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, undefined, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K), [K]);
  const {t} = c;
  const q = K.oblides;
  const through = prog(t, q, q + 0.5, easeInCubic);
  const lp = prog(t, q + 0.25, q + 0.8, easeOutCubic);
  return (
    <ReelStageV2 c={c} cues={cues} sfx={sfx} total={total} voiceFile={voiceFile} showSubtitles={false} sfxGain={sfxGain} duck>
      <P1 c={c} /><P2 c={c} /><P3 c={c} /><P4 c={c} /><P5 c={c} /><P6 c={c} /><P7 c={c} /><P8 c={c} />
      <P9 c={c} /><P10 c={c} /><P11 c={c} /><P12 c={c} /><P13 c={c} /><P14 c={c} /><P15 c={c} /><P16 c={c} />
      <P17 c={c} /><P18 c={c} /><P19 c={c} /><P20 c={c} /><P21 c={c} /><P22 c={c} /><P23 c={c} />
      <AbsoluteFill style={{transform: `scale(${1 + 4.5 * through})`, transformOrigin: "740px 1040px", opacity: 1 - prog(t, q + 0.18, q + 0.45)}}>
        <P24 c={c} />
      </AbsoluteFill>
      {/* Bucle perfecte: zoom-through + flash cap al fotograma 0 (P1 congelat a t=0) */}
      <Flash c={c} at={q + 0.2} dur={0.4} />
      {t >= q + 0.25 ? (
        <AbsoluteFill style={{opacity: prog(t, q + 0.25, q + 0.5), transform: lp < 1 ? `scale(${lerp(0.55, 1, lp)})` : undefined}}>
          <P1 c={{...c, t: 0, frame: 0}} />
        </AbsoluteFill>
      ) : null}
      {showSubtitles && c.frame > 0 ? <Captions c={c} cues={cues} /> : null}
    </ReelStageV2>
  );
};
