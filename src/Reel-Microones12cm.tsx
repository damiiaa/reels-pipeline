/**
 * Reel-Microones12cm: per què en deim "micro-ones" si les seves ones fan 12 cm.
 * Estètica v2: cuina (`kitchen`), base militar WWII (`base-militar`), laboratori 1945 (`lab`)
 * + simulacions tècniques neó (`math`) amb `@remotion/paths`, `@remotion/motion-blur` i `Odometer`.
 * Personatges: `home`, `militar`, `pilot`, `cientific`, `enginyer` + `CabraExplica` i `FollowCTA`.
 * Bucle perfecte cap al fotograma 0 ("Cada cop que encalenteixes un tassó de llet...").
 */
import React, {useMemo} from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {Trail} from "@remotion/motion-blur";
import {evolvePath, getLength, getPointAtLength} from "@remotion/paths";
import type {MathReelProps} from "./lib/types";
import {
  useReel, C, MONO, W, H, clamp, lerp, prog, sp, win, easeOutCubic, easeInCubic, easeInOutCubic, mixHex, reactPulse,
  Glows, fx, Character, CabraExplica, FollowCTA, Prop, PROPS, StoryScene, MathScene, Captions, BigStatement, Flash,
  ReelStageV2, Odometer, STORY_FONT,
  type Ctx, type Sfx, type ExprKey, type Expression, type CharacterKind, type BodyState,
} from "./lib/reelKit";
import {MW} from "./lib/v2/props";

// ───────────── claus temporals (derivades de src/generated/timing.json) ─────────────
const KEY_SPEC = {
  encalenteixes: ["encalenteixes", 0.3, 0.58],
  tasso: ["tasso", 0.9, 1.2],
  microones: ["microones", 2.0, 2.4],
  mentint: ["mentint", 2.8, 3.2],
  obre: ["obre", 4.2, 4.48],
  reboten: ["reboten", 5.8, 6.2],
  micro1: ["micro", 7.2, 7.64],
  dotze: ["dotze", 8.2, 8.6],
  llauna: ["llauna", 11.2, 11.66],
  cent: ["cent", 12.8, 13.16],
  micrometre: ["micrometre", 14.8, 15.14],
  dimonis: ["dimonis", 17.0, 17.36],
  micro2: ["micro-ones", 18.2, 18.54],
  militar: ["militar", 21.3, 21.74],
  guerra: ["guerra", 22.4, 22.86],
  gegants: ["gegants", 26.0, 26.44],
  deu1: ["deu", 27.2, 27.58],
  autobus: ["autobus", 29.0, 29.4],
  immenses: ["immenses", 31.8, 32.12],
  avio: ["avio", 33.4, 33.84],
  fisics: ["fisics", 35.3, 35.62],
  comprimir: ["comprimir", 37.5, 37.94],
  centimetres: ["centimetres", 40.2, 40.6],
  monstres: ["monstres", 42.3, 42.66],
  petites: ["petites", 45.3, 45.7],
  batejar: ["batejar", 46.5, 46.94],
  y1945: ["1945", 50.5, 51.56],
  enginyer: ["enginyer", 52.3, 52.68],
  calenta: ["calenta", 54.7, 55.06],
  xocolatina: ["xocolatina", 57.0, 57.34],
  blat: ["blat", 61.2, 61.54],
  esclatar: ["esclatar", 63.1, 63.46],
  crispetes: ["crispetes", 63.4, 63.74],
  cremat: ["cremat", 66.3, 66.66],
  like: ["like", 67.6, 68.0],
  segueix: ["segueix-me", 68.1, 68.46],
  forn: ["forn", 71.2, 71.64],
  motiu: ["motiu", 72.2, 72.5],
} as const;

const KEYWORDS = new Set([
  "tassó", "microones", "mentint", "micro", "dotze", "centímetres", "llauna", "cent", "mil", "micròmetre",
  "micro-ones", "militar", "gegants", "autobús", "immenses", "avió", "comprimir", "monstres", "1945",
  "xocolatina", "crispetes", "like", "segueix-me", "forn",
]);
type Keys = Record<keyof typeof KEY_SPEC & string, number>;
type Cx = Ctx<Keys>;

/** Tall d'escenes (mateix tall que src/generated/timing.json). */
const P = {
  p1: 0, p2: 4.43, p3: 8.13, p4: 10.37, p5: 12.59, p6: 15.89, p7: 20.07, p8: 23.61,
  p9: 30.05, p10: 34.61, p11: 41.47, p12: 49.03, p13: 52.27, p14: 59.75, p15: 65.73, p16: 68.99, end: 80,
} as const;

const buildSfx = (K: Keys): Sfx[] => [
  // Bloc 1: Hook + 12 cm
  {file: "whoosh", at: K.microones, vol: 0.78},
  {file: "impact", at: K.mentint, vol: 0.95},
  {file: "swipe", at: K.obre, vol: 0.8},
  {file: "pop", at: K.reboten, vol: 0.85},
  {file: "impact", at: K.dotze, vol: 0.95},
  // Bloc 2: Escala llauna vs micròmetre
  {file: "pop", at: K.llauna, vol: 0.85},
  {file: "click", at: K.cent, vol: 0.85},
  {file: "pop", at: K.micrometre, vol: 0.9},
  {file: "alert", at: K.dimonis, vol: 0.8},
  // Bloc 3: WWII ràdars i magnetró
  {file: "whoosh", at: K.militar, vol: 0.85},
  {file: "impact", at: K.guerra, vol: 0.92},
  {file: "whoosh", at: K.gegants, vol: 0.85},
  {file: "pop", at: K.autobus, vol: 0.88},
  {file: "alert", at: K.immenses, vol: 0.85},
  {file: "whoosh", at: K.avio, vol: 0.8},
  {file: "whoosh", at: K.comprimir, vol: 0.88, rate: 1.15},
  {file: "pop", at: K.centimetres, vol: 0.9},
  {file: "swipe", at: K.monstres, vol: 0.8},
  {file: "pop", at: K.batejar, vol: 0.92},
  // Bloc 4: 1945 xocolatina + crispetes
  {file: "impact", at: K.y1945, vol: 0.95},
  {file: "alert", at: K.calenta, vol: 0.82},
  {file: "pop", at: K.xocolatina, vol: 0.9},
  {file: "impact", at: K.esclatar, vol: 0.95},
  {file: "pop", at: K.crispetes, vol: 0.9, rate: 1.15},
  {file: "pop", at: K.crispetes + 0.25, vol: 0.72, rate: 1.3},
  // Bloc 5: CTA + bucle
  {file: "pop", at: K.cremat, vol: 0.82},
  {file: "click", at: K.like, vol: 0.9, rate: 1.1},
  {file: "click", at: K.segueix, vol: 0.95, rate: 1.2},
  {file: "pop", at: K.forn, vol: 0.85},
  {file: "whoosh", at: K.motiu, vol: 0.85, rate: 0.9},
];

// ───────────── helpers visuals ─────────────
type Pt = {x: number; y: number};
const COUNTER = 1265;
const RED = "#FF3B5C";
const GREEN = "#5CFF9D";
const E = (...a: Array<[number, Expression]>): ExprKey[] => a.map(([at, e]) => ({at, e}));

const Live: React.FC<{c: Cx; children: (cc: Cx) => React.ReactNode}> = ({c, children}) => {
  const f = useCurrentFrame();
  return <>{children({...c, frame: f, t: f / c.fps})}</>;
};
const Streak: React.FC<{c: Cx; lag?: number; layers?: number; op?: number; children: (cc: Cx) => React.ReactNode}> = ({c, lag = 1.2, layers = 5, op = 0.4, children}) => (
  <Trail lagInFrames={lag} layers={layers} trailOpacity={op}><Live c={c}>{children}</Live></Trail>
);

const Counter: React.FC<{color?: string}> = ({color = "#6B4A33"}) => (
  <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
    <rect x={-700} y={COUNTER} width={W + 1400} height={54} fill="#3B3F46" stroke="#2A1A12" strokeWidth={5} />
    <rect x={-700} y={COUNTER + 54} width={W + 1400} height={900} fill={color} />
    {Array.from({length: 8}, (_, i) => <rect key={i} x={-560 + i * 300} y={COUNTER + 96} width={260} height={600} rx={12} fill="#7A573D" stroke="#2A1A12" strokeWidth={4} />)}
    {Array.from({length: 8}, (_, i) => <rect key={`h${i}`} x={-450 + i * 300} y={COUNTER + 146} width={40} height={14} rx={7} fill="#C9B37E" />)}
  </svg>
);

const LabBench: React.FC = () => (
  <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
    <rect x={-700} y={COUNTER} width={W + 1400} height={46} fill="#374151" stroke="#2A1A12" strokeWidth={5} />
    <rect x={-700} y={COUNTER + 46} width={W + 1400} height={900} fill="#4B5563" />
    {Array.from({length: 6}, (_, i) => <rect key={i} x={-400 + i * 340} y={COUNTER + 90} width={290} height={480} rx={10} fill="#64748B" stroke="#2A1A12" strokeWidth={4} />)}
  </svg>
);

const Badge: React.FC<{c: Cx; x?: number; y?: number; kind?: CharacterKind; expr: ExprKey[]; state?: BodyState; r?: number; ring?: string; from: number; until?: number}> = ({
  c, x = 128, y = 1660, kind = "home", expr, state = "idle", r = 86, ring = C.cyan, from, until = Infinity,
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

const Chip: React.FC<{c: Cx; at: number; until?: number; x: number; y: number; text: string; color: string; size?: number}> = ({c, at: a, until = Infinity, x, y, text, color, size = 44}) => {
  const e = clamp(sp(c, a)) * win(c.t, a, until, 0, 0.2);
  if (e <= 0.01) return null;
  return (
    <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * e})`, opacity: e, padding: "10px 26px", borderRadius: 18,
      background: "rgba(0,0,0,0.78)", border: `3px solid ${color}`, color, fontFamily: MONO, fontWeight: 800, fontSize: size, whiteSpace: "nowrap", boxShadow: `0 0 24px ${color}66`}}>{text}</div>
  );
};

const Card: React.FC<{c: Cx; at: number; until?: number; x: number; y: number; text: string; bg?: string; color?: string; size?: number; rot?: number}> = ({
  c, at: a, until = Infinity, x, y, text, bg = "#FFFFFF", color = "#1C130E", size = 82, rot = -3,
}) => {
  const e = clamp(sp(c, a)) * win(c.t, a, until, 0, 0.2);
  if (e <= 0.01) return null;
  const s = clamp(sp(c, a));
  return (
    <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.4 + 0.6 * s + 0.06 * reactPulse(c.t, [a], 0.5)})`, opacity: e,
      padding: "16px 36px", borderRadius: 32, background: bg, border: "7px solid #2A1A12", boxShadow: "0 14px 0 #2A1A12, 0 20px 40px rgba(0,0,0,0.35)",
      fontFamily: STORY_FONT, fontWeight: 900, fontSize: size, color, whiteSpace: "nowrap", letterSpacing: -1}}>{text}</div>
  );
};

const Burst: React.FC<{t: number; at: number; x: number; y: number; color?: string; r?: number}> = ({t, at: a, x, y, color = "#FFE066", r = 180}) => {
  const k = prog(t, a, a + 0.5, easeOutCubic);
  const o = win(t, a, a + 0.6, 0.03, 0.3);
  if (o <= 0) return null;
  return (
    <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
      {Array.from({length: 14}, (_, i) => {
        const an = (i / 14) * Math.PI * 2;
        const r0 = r + k * 60;
        const r1 = r0 + 70 + k * 120;
        return <line key={i} x1={x + Math.cos(an) * r0} y1={y + Math.sin(an) * r0} x2={x + Math.cos(an) * r1} y2={y + Math.sin(an) * r1} stroke={color} strokeWidth={10} strokeLinecap="round" opacity={o} />;
      })}
    </svg>
  );
};

const wavePath = (t: number, y: number, amp: number, x0 = 60, x1 = 1020, k = 0.018, w = 6, ph = 0) =>
  Array.from({length: 97}, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / 96;
    return `${i ? "L" : "M"}${x.toFixed(1)} ${(y + amp * Math.sin(k * x - w * t + ph)).toFixed(1)}`;
  }).join(" ");

const MilkIn: React.FC<{c: Cx}> = ({c}) => {
  const G = PROPS.glass;
  return <g transform="translate(0 18) scale(0.55)"><G t={c.t} value={0.78} color="#F7F9FC" ow={12} /></g>;
};

const mwWindow = (x: number, y: number, s: number): Pt => ({x: x + (MW.winX + MW.winW / 2) * s, y: y + (MW.winY + MW.winH / 2) * s});

// ═════════════════ BLOC 1 · HOOK QUOTIDIÀ + 12 CM ═════════════════
const P1: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const mwX = 685; const mwS = 0.78;
  const win0 = mwWindow(mwX, COUNTER, mwS);
  const lied = t >= K.mentint;
  return (
    <>
      <StoryScene c={c} from={P.p1} to={P.p2} backdrop="kitchen" mood={lied ? "tense" : "warm"} zoom={[1.0, 1.12]} punch={[K.microones, K.mentint]} enter="cut" exit="cut">
        <Character c={c} kind="home" framing="bust" x={230} y={845} scale={1.08} state={lied ? "panic" : "point"} speaking lookAt={win0}
          expr={E([P.p1, "happy"], [K.microones, "surprised"], [K.mentint, "shocked"])} reacts={[K.microones, K.mentint]} />
        <Counter />
        <Prop c={c} kind="microones" x={mwX} y={COUNTER} scale={mwS} value={0.95} label={lied ? "FAKE" : "1:00"} color={lied ? "#FF7B8E" : "#FFE9A8"}>
          <MilkIn c={c} />
        </Prop>
        <Card c={c} at={K.mentint} x={660} y={670} text="ET MENTEIX!" bg={RED} color="#FFFFFF" size={76} rot={-5} />
        <Burst t={t} at={K.mentint} x={win0.x} y={win0.y} color={RED} r={210} />
      </StoryScene>
      <Flash c={c} at={K.mentint} dur={0.22} color="#FFD6DE" max={0.5} />
    </>
  );
};

const P2: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const draw = prog(t, K.obre + 0.25, K.reboten + 0.7, easeOutCubic);
  return (
    <StoryScene c={c} from={P.p2} to={P.p3} backdrop="kitchen" mood="day" zoom={[1.04, 1.16]} punch={[K.obre, K.reboten]} enter="cut" exit="cut">
      <Character c={c} kind="home" framing="bust" x={215} y={860} scale={1.06} state="point" speaking lookAt={{x: 680, y: 980}}
        expr={E([P.p2, "surprised"], [K.reboten, "skeptical"], [K.micro1, "shocked"])} reacts={[K.reboten, K.micro1]} />
      <Counter />
      <Prop c={c} kind="microones" x={690} y={COUNTER} scale={0.82} value={1} label="2.45G" color="#9EFCEB">
        <MilkIn c={c} />
      </Prop>
      <Streak c={c} lag={1.0} layers={4} op={0.45}>
        {(cc) => {
          const d = wavePath(cc.t, 980, 95, 290, 960, 0.024, 9);
          const tip = getPointAtLength(d, Math.max(1, getLength(d) * Math.min(1, draw)));
          return (
            <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
              <Glows idPrefix="p2" />
              <path d={d} fill="none" stroke={C.cyan} strokeWidth={14} strokeLinecap="round" filter={fx("p2").glow} {...evolvePath(draw, d)} />
              {draw > 0.05 && tip ? <circle cx={tip.x} cy={tip.y} r={20} fill="#FFFFFF" stroke={C.cyan} strokeWidth={8} /> : null}
            </svg>
          );
        }}
      </Streak>
      <Card c={c} at={K.micro1} x={640} y={660} text='RES DE "MICRO"!' bg={C.amber} color="#1C130E" size={64} rot={3} />
    </StoryScene>
  );
};

const P3: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const draw = prog(t, P.p3 + 0.1, P.p3 + 1.0, easeOutCubic);
  const wp = wavePath(t, 940, 175, 90, 990, (Math.PI * 2) / 450, 5);
  const xA = 202; const xB = 652; // una longitud d'ona exacta (450 px = 12,2 cm)
  const meas = clamp(sp(c, K.dotze));
  return (
    <>
      <MathScene c={c} from={P.p3} to={P.p4} enter="zoom" exit="cut" punch={[K.dotze]}>
        <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
          <Glows idPrefix="p3" />
          <line x1={80} y1={940} x2={1000} y2={940} stroke={C.grid} strokeWidth={4} strokeDasharray="12 10" />
          <path d={wp} fill="none" stroke={C.cyan} strokeWidth={14} strokeLinecap="round" filter={fx("p3").glow} {...evolvePath(draw, wp)} />
          {meas > 0.01 ? (
            <g opacity={meas}>
              <line x1={xA} y1={680} x2={xA} y2={940} stroke={C.amber} strokeWidth={6} strokeDasharray="10 8" />
              <line x1={xB} y1={680} x2={xB} y2={940} stroke={C.amber} strokeWidth={6} strokeDasharray="10 8" />
              <line x1={xA} y1={700} x2={lerp(xA, xB, meas)} y2={700} stroke={C.amber} strokeWidth={12} strokeLinecap="round" filter={fx("p3").glow} />
              <circle cx={xA} cy={700} r={14} fill={C.amber} />
              <circle cx={lerp(xA, xB, meas)} cy={700} r={14} fill={C.amber} />
            </g>
          ) : null}
        </svg>
        <Chip c={c} at={K.dotze} x={(xA + xB) / 2} y={610} text="λ = 12,2 cm" color={C.amber} size={62} />
        <Chip c={c} at={K.dotze + 0.35} x={540} y={1240} text="FREQÜÈNCIA: 2,45 GHz" color={C.cyan} size={42} />
        <Badge c={c} from={P.p3} expr={E([P.p3, "surprised"], [K.dotze, "shocked"])} ring={C.amber} />
      </MathScene>
      <BigStatement c={c} at={K.dotze} until={P.p4} lines={["12 CM", "DE LLARG!"]} accent={C.amber} size={118} />
    </>
  );
};

// ═════════════════ BLOC 2 · LLAUNA VS MICRÒMETRE ═════════════════
const P4: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const wp = wavePath(t, 1055, 76, 470, 920, (Math.PI * 2) / 450, 7);
  const popCan = clamp(sp(c, K.llauna - 0.25));
  return (
    <StoryScene c={c} from={P.p4} to={P.p5} backdrop="kitchen" mood="day" zoom={[1.02, 1.12]} punch={[K.llauna]} enter="cut" exit="cut">
      <Character c={c} kind="home" framing="bust" x={230} y={850} scale={1.08} state="point" speaking lookAt={{x: 690, y: 1030}}
        expr={E([P.p4, "surprised"], [K.llauna, "smug"])} reacts={[K.llauna]} />
      <Counter />
      <Prop c={c} kind="llauna" x={695} y={COUNTER} scale={1.08 * (0.6 + 0.4 * popCan)} variant="measure" label="12 CM" />
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <Glows idPrefix="p4" />
        <path d={wp} fill="none" stroke={C.cyan} strokeWidth={12} strokeLinecap="round" filter={fx("p4").glow} opacity={popCan} />
      </svg>
      <Card c={c} at={K.llauna} x={680} y={660} text="COM UNA LLAUNA!" bg="#E03A3E" color="#FFFFFF" size={62} rot={-3} />
    </StoryScene>
  );
};

const P5: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  const zoomBact = clamp(sp(c, K.micrometre - 0.3));
  return (
    <MathScene c={c} from={P.p5} to={P.p6} enter="fade" exit="cut" punch={[K.cent, K.micrometre]}>
      {/* Llauna / 12 cm a l'esquerra */}
      <Prop c={c} kind="llauna" x={250} y={1140} scale={0.78} label="12 CM" />
      <Chip c={c} at={P.p5 + 0.15} x={250} y={1230} text="120.000 μm" color={C.cyan} size={38} />
      {/* Lupa + Bacteri a la dreta */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows idPrefix="p5" />
        <circle cx={750} cy={920} r={220 * (0.4 + 0.6 * zoomBact)} fill="#08241D" stroke={GREEN} strokeWidth={10} filter={fx("p5").glow} opacity={zoomBact} />
        <line x1={380} y1={920} x2={520} y2={920} stroke={C.amber} strokeWidth={6} strokeDasharray="10 8" opacity={zoomBact} />
      </svg>
      <Prop c={c} kind="bacteri" x={750} y={1080} scale={0.82 * zoomBact} label="1 μm" from={K.micrometre - 0.35} />
      {/* Odòmetre ×120.000 */}
      <div style={{position: "absolute", left: "50%", top: 520, transform: "translate(-50%,-50%)", display: "flex", alignItems: "center", gap: 12}}>
        <span style={{fontFamily: MONO, fontWeight: 900, fontSize: 78, color: C.amber}}>×</span>
        <Odometer c={c} start={K.cent} from={1} value={120000} size={86} color={C.amber} />
      </div>
      <Chip c={c} at={K.micrometre} x={540} y={1345} text="120.000× MÉS GRAN QUE 1 μm" color={GREEN} size={38} />
      <Badge c={c} from={P.p5} expr={E([P.p5, "shocked"], [K.micrometre, "thinking"])} ring={GREEN} />
      <CabraExplica c={c} from={P.p5 + 0.2} until={P.p6} side="right" y={1750} scale={0.85} pointAt={{x: 750, y: 920}}
        gestures={[{at: P.p5, g: "point"}, {at: K.micrometre, g: "explain"}]}
        expr={E([P.p5, "surprised"], [K.micrometre, "smug"])} />
    </MathScene>
  );
};

const P6: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  return (
    <StoryScene c={c} from={P.p6} to={P.p7} backdrop="kitchen" mood="day" zoom={[1.02, 1.14]} punch={[K.dimonis, K.micro2]} enter="cut" exit="cut">
      <Character c={c} kind="home" framing="bust" x={310} y={850} scale={1.12} state="shrug" speaking lookAt={{x: 540, y: 800}}
        expr={E([P.p6, "confused"], [K.dimonis, "skeptical"], [K.micro2, "confused"])} reacts={[K.dimonis, K.micro2]} />
      <Counter />
      <Prop c={c} kind="microones" x={760} y={COUNTER} scale={0.68} value={0.5} label="???" />
      <Prop c={c} kind="llauna" x={515} y={COUNTER} scale={0.54} label="12 CM" />
      <Card c={c} at={K.dimonis} x={540} y={620} text="PER QUÈ DIMONIS?" bg="#FFFFFF" color="#1C130E" size={72} rot={-3} />
      <Card c={c} at={K.micro2} x={540} y={760} text='"MICRO-ONES"?!' bg={C.violet} color="#FFFFFF" size={74} rot={3} />
      <Burst t={t} at={K.dimonis} x={540} y={620} color={C.violet} r={160} />
    </StoryScene>
  );
};

// ═════════════════ BLOC 3 · SEGONA GUERRA MUNDIAL I RÀDARS ═════════════════
const P7: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const flyX = lerp(-240, 1280, prog(t, P.p7, P.p8));
  return (
    <>
      <StoryScene c={c} from={P.p7} to={P.p8} backdrop="base-militar" mood="night" zoom={[1.0, 1.12]} punch={[K.militar, K.guerra]} enter="whip" exit="cut">
        <Prop c={c} kind="avio-militar" x={flyX} y={640 + Math.sin(t * 2.5) * 18} scale={0.52} rotate={-4} />
        <Prop c={c} kind="antena-radar" x={790} y={1390} scale={0.78} value={1} />
        <Character c={c} kind="militar" framing="full" x={310} y={1390} scale={1.06} state="point" speaking lookAt={{x: 780, y: 650}}
          expr={E([P.p7, "determined"], [K.guerra, "scared"])} reacts={[K.militar, K.guerra]} />
        <Card c={c} at={K.guerra} x={540} y={640} text="2a GUERRA MUNDIAL" bg="#E2C15A" color="#1C130E" size={64} rot={-2} />
      </StoryScene>
      <Flash c={c} at={K.guerra} dur={0.2} color="#FFF3C4" max={0.4} />
    </>
  );
};

const P8: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const draw = prog(t, P.p8 + 0.4, K.gegants + 1.4, easeOutCubic);
  const wp = wavePath(t, 860, 170, 180, 1020, (Math.PI * 2) / 760, 4);
  const busX = lerp(-360, 560, prog(t, K.deu1, K.autobus + 0.2, easeOutCubic));
  const flyX = lerp(980, 160, prog(t, P.p8, P.p9));
  return (
    <MathScene c={c} from={P.p8} to={P.p9} enter="fade" exit="cut" punch={[K.gegants, K.autobus]}>
      <Prop c={c} kind="avio-militar" x={flyX} y={580} scale={0.44} rotate={3} />
      <Prop c={c} kind="antena-radar" x={125} y={1250} scale={0.56} value={1} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows idPrefix="p8" />
        <path d={wp} fill="none" stroke={C.amber} strokeWidth={16} strokeLinecap="round" filter={fx("p8").glow} {...evolvePath(draw, wp)} />
      </svg>
      <Prop c={c} kind="autobus" x={busX} y={1390} scale={0.78} label="> 10 METRES" value={t < K.autobus ? 1 : 0} />
      <Chip c={c} at={K.gegants} x={580} y={640} text="ONES DE RÀDIO GEGANTS" color={C.amber} size={44} />
      <Chip c={c} at={K.autobus} x={560} y={1490} text="LLARGUES COM UN AUTOBÚS" color={C.cyan} size={42} />
      <Badge c={c} kind="militar" from={P.p8} expr={E([P.p8, "thinking"], [K.gegants, "surprised"], [K.autobus, "shocked"])} ring={C.amber} />
    </MathScene>
  );
};

const P9: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const tilt = lerp(0, 16, prog(t, K.immenses, K.avio, easeOutCubic));
  const shake = t >= K.immenses && t < K.immenses + 0.5 ? Math.sin(t * 70) * 10 : 0;
  return (
    <StoryScene c={c} from={P.p9} to={P.p10} backdrop="base-militar" mood="tense" zoom={[1.02, 1.12]} punch={[K.immenses, K.avio]} enter="cut" exit="cut">
      <div style={{position: "absolute", inset: 0, transform: `translateX(${shake}px)`}}>
        <Prop c={c} kind="avio-militar" x={660} y={1360} scale={0.76} rotate={tilt} />
        <Prop c={c} kind="antena-radar" x={810} y={1195 + tilt * 2} scale={0.62} rotate={tilt + 8} value={0.2} />
      </div>
      <Character c={c} kind="pilot" framing="full" x={235} y={1420} scale={1.04} state={t >= K.immenses ? "facepalm" : "shrug"} speaking lookAt={{x: 700, y: 1120}}
        expr={E([P.p9, "confused"], [K.immenses, "angry"], [K.avio, "sad"])} reacts={[K.immenses, K.avio]} />
      <Character c={c} kind="militar" framing="bust" x={450} y={1020} scale={0.68} state="shrug" lookAt={{x: 720, y: 1120}}
        expr={E([P.p9, "scared"], [K.immenses, "sad"])} />
      <Card c={c} at={K.immenses} x={560} y={640} text="✘ NO HI CAP!" bg={RED} color="#FFFFFF" size={82} rot={-4} />
    </StoryScene>
  );
};

const P10: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const comp = prog(t, K.comprimir, K.centimetres, easeInOutCubic);
  const inWave = wavePath(t, 920, 130, 40, 430, (Math.PI * 2) / 360, 5);
  const outWave = wavePath(t, 920, 44, 620, 990, (Math.PI * 2) / 72, 14);
  const fit = clamp(sp(c, K.centimetres));
  return (
    <MathScene c={c} from={P.p10} to={P.p11} enter="zoom" exit="cut" punch={[K.comprimir, K.centimetres]}>
      {/* Ona gegant entrant + ona comprimida sortint */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows idPrefix="p10" />
        <path d={inWave} fill="none" stroke={C.amber} strokeWidth={14} strokeLinecap="round" filter={fx("p10").glow} {...evolvePath(prog(t, P.p10 + 0.3, K.comprimir), inWave)} />
      </svg>
      <Streak c={c} lag={1.0} layers={4} op={0.45}>
        {(cc) => {
          const ow = wavePath(cc.t, 920, 44, 620, 990, (Math.PI * 2) / 72, 14);
          return (
            <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
              <Glows idPrefix="p10b" />
              <path d={ow} fill="none" stroke={C.cyan} strokeWidth={10} strokeLinecap="round" filter={fx("p10b").glow} {...evolvePath(comp, ow)} />
            </svg>
          );
        }}
      </Streak>
      {/* Magnetró al centre */}
      <Prop c={c} kind="magnetro" x={500} y={1150} scale={0.78} value={0.5 + 0.5 * comp} />
      {/* Avió amb ràdar encaixat */}
      <Prop c={c} kind="avio-militar" x={560} y={1500} scale={0.62 * (0.7 + 0.3 * fit)} variant={fit > 0.5 ? "radar" : undefined} from={K.comprimir} />
      <Chip c={c} at={K.fisics} x={540} y={560} text="MAGNETRÓ DE CAVITAT (1940)" color={C.amber} size={38} />
      <Chip c={c} at={K.centimetres} x={790} y={760} text="✓ 10 CM!" color={GREEN} size={52} />
      <Badge c={c} kind="cientific" from={P.p10} expr={E([P.p10, "thinking"], [K.comprimir, "determined"], [K.centimetres, "proud"])} ring={C.cyan} />
      <CabraExplica c={c} from={K.comprimir - 0.5} until={P.p11} side="right" y={1750} scale={0.85} pointAt={{x: 500, y: 920}}
        gestures={[{at: K.comprimir, g: "explain"}, {at: K.centimetres, g: "thumbsUp"}]}
        expr={E([K.comprimir, "happy"], [K.centimetres, "proud"])} />
    </MathScene>
  );
};

const P11: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const bigW = wavePath(t, 700, 96, 70, 1010, (Math.PI * 2) / 860, 4);
  const smallW = wavePath(t, 1210, 42, 310, 770, (Math.PI * 2) / 140, 11);
  return (
    <>
      <MathScene c={c} from={P.p11} to={P.p12} enter="fade" exit="cut" punch={[K.monstres, K.batejar]}>
        <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
          <Glows idPrefix="p11" />
          <line x1={60} y1={980} x2={1020} y2={980} stroke={C.grid} strokeWidth={4} />
          <path d={bigW} fill="none" stroke={C.amber} strokeWidth={14} strokeLinecap="round" filter={fx("p11").glow} />
          <path d={smallW} fill="none" stroke={C.cyan} strokeWidth={10} strokeLinecap="round" filter={fx("p11").glow} />
        </svg>
        <Prop c={c} kind="autobus" x={540} y={910} scale={0.62} label="10 METRES" />
        <Prop c={c} kind="llauna" x={540} y={1450} scale={0.56} label="10 CM" />
        <Chip c={c} at={K.monstres} x={540} y={520} text="ABANS: MONSTRES DE 10 m" color={C.amber} size={42} />
        <Chip c={c} at={K.petites} x={540} y={1060} text="ARA: NOMÉS 10 cm" color={C.cyan} size={42} />
        <Card c={c} at={K.batejar} x={540} y={1560} text='→ "MICRO-ONES"' bg={C.violet} color="#FFFFFF" size={76} rot={-3} />
        <Badge c={c} kind="cientific" from={P.p11} expr={E([P.p11, "smug"], [K.batejar, "laugh"])} ring={C.violet} />
      </MathScene>
      <Flash c={c} at={K.batejar} dur={0.22} color="#E2D2FF" max={0.45} />
    </>
  );
};

// ═════════════════ BLOC 4 · EL GIR DE 1945 (XOCOLATA I CRISPETES) ═════════════════
const P12: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const walkX = lerp(180, 340, prog(t, P.p12, P.p13, easeOutCubic));
  return (
    <>
      <StoryScene c={c} from={P.p12} to={P.p13} backdrop="lab" mood="warm" zoom={[1.0, 1.12]} punch={[K.y1945]} enter="whip" exit="cut">
        <Prop c={c} kind="clock" x={840} y={760} scale={0.52} value={t * 0.4} />
        <Character c={c} kind="enginyer" framing="full" x={walkX} y={1390} scale={1.06} state="walk" speaking lookAt={{x: 740, y: 1080}}
          expr={E([P.p12, "thinking"], [K.y1945, "surprised"])} reacts={[K.y1945]} />
        <LabBench />
        <Prop c={c} kind="magnetro" x={760} y={COUNTER} scale={0.68} value={1} />
        <Card c={c} at={K.y1945} x={540} y={620} text="ANY 1945" bg={C.amber} color="#1C130E" size={96} rot={-3} />
      </StoryScene>
      <Flash c={c} at={K.y1945} dur={0.22} color="#FFF3C4" max={0.45} />
    </>
  );
};

const P13: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const melt = prog(t, K.calenta, K.xocolatina + 1.2, easeOutCubic);
  const showChoco = t >= K.calenta - 0.2;
  return (
    <StoryScene c={c} from={P.p13} to={P.p14} backdrop="lab" mood={t >= K.calenta ? "warm" : "day"} zoom={[1.05, 1.18]} punch={[K.calenta, K.xocolatina]} enter="cut" exit="cut">
      <Character c={c} kind="enginyer" framing="bust" x={270} y={860} scale={1.08} state={t >= K.xocolatina ? "panic" : "think"} speaking lookAt={{x: 740, y: 1040}}
        expr={E([P.p13, "thinking"], [K.calenta, "surprised"], [K.xocolatina, "shocked"])} reacts={[K.calenta, K.xocolatina]} />
      <LabBench />
      <Prop c={c} kind="magnetro" x={860} y={COUNTER} scale={0.58} value={1} />
      {showChoco ? <Prop c={c} kind="xocolatina" x={600} y={COUNTER + 20} scale={1.02} value={0.25 + 0.75 * melt} from={K.calenta - 0.2} /> : null}
      <Card c={c} at={K.xocolatina} x={560} y={650} text="XOCOLATA FOSA!" bg="#5B3420" color="#FFE08A" size={68} rot={3} />
    </StoryScene>
  );
};

const P14: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const pop = t >= K.esclatar;
  return (
    <>
      <StoryScene c={c} from={P.p14} to={P.p15} backdrop="lab" mood="warm" zoom={[1.02, 1.15]} punch={[K.esclatar, K.crispetes]} enter="cut" exit="cut">
        <Character c={c} kind="enginyer" framing="full" x={260} y={1390} scale={1.06} state={pop ? "celebrate" : "point"} speaking lookAt={{x: 690, y: 1060}}
          expr={E([P.p14, "mischief"], [K.esclatar, "surprised"], [K.crispetes, "laugh"])} reacts={[K.esclatar, K.crispetes]} />
        <LabBench />
        <Prop c={c} kind="magnetro" x={860} y={COUNTER} scale={0.56} value={1} />
        <Prop c={c} kind="crispetes" x={610} y={COUNTER} scale={1.08} value={pop ? 1 : 0.15} from={P.p14 + 0.4} />
        <Burst t={t} at={K.esclatar} x={610} y={960} color="#FFE066" r={220} />
        <Card c={c} at={K.crispetes} x={540} y={640} text="POP! POP! CRISPETES!" bg="#F5C542" color="#1C130E" size={62} rot={-3} />
      </StoryScene>
      <Flash c={c} at={K.esclatar} dur={0.22} color="#FFF8DC" max={0.5} />
    </>
  );
};

// ═════════════════ BLOC 5 · CTA QUOTIDIÀ + BUCLE PERFECTE ═════════════════
const P15: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  return (
    <StoryScene c={c} from={P.p15} to={P.p16} backdrop="kitchen" mood="warm" zoom={[1.02, 1.1]} punch={[K.cremat, K.like, K.segueix]} enter="cut" exit="cut">
      <Character c={c} kind="home" framing="bust" x={250} y={850} scale={1.06} state="point" speaking lookAt={{x: 640, y: 1120}}
        expr={E([P.p15, "laugh"], [K.like, "wink"], [K.segueix, "happy"])} reacts={[K.like, K.segueix]} />
      <Counter />
      <Prop c={c} kind="microones" x={760} y={COUNTER} scale={0.68} value={0.6} label="0:00" />
      <Prop c={c} kind="crispetes" x={510} y={COUNTER} scale={0.86} variant="burnt" value={0.5} />
      <Prop c={c} kind="fire" x={510} y={COUNTER - 230} scale={0.28} value={0.5 + 0.3 * Math.sin(t * 7)} />
      <CabraExplica c={c} from={P.p15 + 0.1} until={P.p16} side="right" y={1740} scale={0.95} pointAt={{x: 540, y: 1420}}
        gestures={[{at: P.p15, g: "celebrate"}, {at: K.like, g: "thumbsUp"}, {at: K.segueix, g: "point"}]}
        expr={E([P.p15, "happy"], [K.like, "wink"], [K.segueix, "laugh"])} />
      <FollowCTA c={c} likeTime={K.like} followTime={K.segueix} label="SEGUEIX-ME" y={1420} />
    </StoryScene>
  );
};

const P16: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const mwX = 685; const mwS = 0.78;
  const win0 = mwWindow(mwX, COUNTER, mwS);
  const morph = prog(t, P.p16, K.forn, easeOutCubic);
  return (
    <StoryScene c={c} from={P.p16} to={P.end} backdrop="kitchen" mood="warm" zoom={[1.04, 1.16]} punch={[K.forn, K.motiu]} enter="cut" exit="cut">
      <Character c={c} kind="home" framing="bust" x={230} y={845} scale={1.08} state="point" speaking lookAt={win0}
        expr={E([P.p16, "surprised"], [K.forn, "happy"], [K.motiu, "mischief"])} reacts={[K.forn]} />
      <Counter />
      {morph < 0.9 ? <Prop c={c} kind="magnetro" x={mwX} y={COUNTER} scale={0.68 * (1 - morph * 0.4)} opacity={1 - morph} value={1} /> : null}
      <Prop c={c} kind="microones" x={mwX} y={COUNTER} scale={mwS * (0.7 + 0.3 * morph)} opacity={morph} value={0.95} label="1:00">
        <MilkIn c={c} />
      </Prop>
    </StoryScene>
  );
};

export const ReelMicroones12cm: React.FC<MathReelProps> = ({timestamps, voiceFile, showSubtitles = true, sfxGain = 1.65}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, undefined, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K), [K]);
  const {t} = c;
  const q = K.motiu + 0.45;
  const through = prog(t, q, q + 0.55, easeInCubic);
  const lp = prog(t, q + 0.25, q + 0.85, easeOutCubic);
  return (
    <ReelStageV2 c={c} cues={cues} sfx={sfx} total={total} voiceFile={voiceFile} showSubtitles={false} sfxGain={sfxGain} duck>
      <P1 c={c} /><P2 c={c} /><P3 c={c} /><P4 c={c} /><P5 c={c} /><P6 c={c} /><P7 c={c} /><P8 c={c} />
      <P9 c={c} /><P10 c={c} /><P11 c={c} /><P12 c={c} /><P13 c={c} /><P14 c={c} /><P15 c={c} />
      <AbsoluteFill style={{transform: `scale(${1 + 4.2 * through})`, transformOrigin: "610px 1040px", opacity: 1 - prog(t, q + 0.2, q + 0.48)}}>
        <P16 c={c} />
      </AbsoluteFill>
      {/* Bucle perfecte: zoom-through + flash cap al fotograma 0 (P1 congelat a t=0) */}
      <Flash c={c} at={q + 0.2} dur={0.38} />
      {t >= q + 0.25 ? (
        <AbsoluteFill style={{opacity: prog(t, q + 0.25, q + 0.52), transform: lp < 1 ? `scale(${lerp(0.6, 1, lp)})` : undefined}}>
          <P1 c={{...c, t: 0, frame: 0}} />
        </AbsoluteFill>
      ) : null}
      {showSubtitles && c.frame > 0 ? <Captions c={c} cues={cues} /> : null}
    </ReelStageV2>
  );
};
